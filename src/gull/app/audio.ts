/**
 * Sound, made in the browser (Web Audio): every effect and every bed is synthesised from the table in
 * sound/recipes.ts, and the music is a little brass band with a Radiophonic workshop next door (sound/score.ts).
 * No audio files.
 *
 * The mix:   one-shots of the gull ──────────────┐
 *            the world (beds, placed one-shots) ─ air (a lowpass: mist, a hull) ─┴─ effects ─┐
 *            music ─────────────────────────────────────────────────────────────── music ───┴─ master ─ headroom ─ limiter ─ out
 *
 * Nothing exists until the first user gesture (unlock), so nothing can play on the loading screen. Voices are capped
 * (VOICE_CAP one-shots at once; BED_CAP beds), noise buffers are made once, and every graph is taken apart when it
 * ends (Synth counts the nodes alive: `stats()`).
 */
import type { V3 } from '../game/world';
import type { Bed } from '../game/soundscape';
import { LOOPS, RECIPES, distanceGain, type Recipe } from './sound/recipes';
import { TRACKS, barNotes, barSounds, beatSeconds, beatSecondsAt, folkPlace, noteRecipe, type Note } from './sound/score';
import { Synth, masterChain, type LoopHandle } from './sound/synth';

const dB = (g: number) => Math.pow(10, g / 20);

/** One-shots sounding at once, at most. */
export const VOICE_CAP = 24;
/** Beds at once, at most (the loudest win). */
export const BED_CAP = 12;
/**
 * (the lead, O-43) The folk ensemble on the bandstand: its level beside it (of the music's volume), how fast the
 * file's own bed gives way as it nears, how near it must be for its caption, and the caption.
 */
const FOLK_LEVEL = 0.75;
const FOLK_DUCK = 1.8;
const FOLK_CAPTION_NEAR = 0.3;
export const FOLK_CAPTION = 'A balalaika band, getting faster';
/** A caption for the same sound is not repeated within this many seconds. */
const CAPTION_GAP = 8;

interface Voice {
  out: GainNode;
  end: number;
  gain: number;
}

interface ActiveBed {
  handle: LoopHandle;
  /** The level last set, to skip automation that changes nothing. */
  level: number;
  pan: number;
}

/** The band's instruments in the bed (score.ts): the brass and the drums, not the Radiophonic workshop next door. */
const BAND_INSTS = new Set<Note['inst']>(['tuba', 'cornet', 'horn', 'brush', 'snare', 'drum']);

export class GameAudio {
  private ctx?: AudioContext;
  private synth?: Synth;
  private master?: GainNode;
  private fxBus?: GainNode;
  private worldBus?: GainNode;
  private air?: BiquadFilterNode;
  private musicBus?: GainNode;
  private vol = { master: 0.8, music: 0.6, effects: 0.9 };
  private voices: Voice[] = [];
  private beds = new Map<string, ActiveBed>();
  /** Beds a mission asked for itself (the 'loop' event), on top of the soundscape's. */
  private manual = new Map<string, { gain: number; tone?: number }>();
  private scene: Bed[] = [];
  private track = '';
  /** The operation now ('m1' …), for the music's bed. */
  private file = '';
  private tension = 0;
  private chase = false;
  private beat = 0;
  private nextBeat = 0;
  private barCache?: { key: string; notes: Note[] };
  /** (O-78) The bar up to which a file's bed plays on after the alert ladder was last up: the pass it was in (score.ts REST). */
  private playOn = 0;
  private timer?: ReturnType<typeof setInterval>;
  private pausedNow = false;
  private captioned = new Map<string, number>();
  /** File 2's band (setMusicSource): how near it is, and the beats [from, to) of a falter. */
  private bandNear: number | undefined;
  private falter: [number, number] = [-1, -1];
  /**
   * (the lead, O-43) The garrison's folk ensemble on the bandstand (setFolkBand): how near it is (0: out of earshot or
   * not playing), its own bus, and its own beat: it keeps its own time, faster each time round (score.ts FOLK).
   */
  private folkNear = 0;
  private folkBus?: GainNode;
  private folkBeat = 0;
  private folkNext = 0;
  private folkCache?: { bar: number; notes: Note[] };
  /** The listener (the camera), for distance, and which way it faces (compass yaw, rad), for left and right. */
  listener: V3 = { e: 0, n: 0, h: 0 };
  listenerYaw = 0;
  /** Called with a caption's text when a captioned sound is heard (sound captions on); unset, no captions. */
  onCaption?: (text: string) => void;

  /** Start (or resume) on a user gesture: browsers keep sound off until then. */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      this.synth = new Synth(ctx, Math.random);
      // Headroom and a limiter (synth.ts masterChain), so nothing can clip.
      const headroom = masterChain(ctx);
      this.master = ctx.createGain();
      this.master.connect(headroom);
      this.fxBus = ctx.createGain();
      this.fxBus.connect(this.master);
      this.air = ctx.createBiquadFilter();
      this.air.type = 'lowpass';
      this.air.frequency.value = 16000;
      this.air.Q.value = 0.5;
      this.air.connect(this.fxBus);
      this.worldBus = ctx.createGain();
      this.worldBus.connect(this.air);
      this.musicBus = ctx.createGain();
      this.musicBus.connect(this.master);
      this.folkBus = ctx.createGain();
      this.folkBus.gain.value = 0;
      this.folkBus.connect(this.master);
      this.applyVolumes();
      this.timer = setInterval(() => this.schedule(), 40);
      const t = this.track;
      this.track = '';
      if (t) this.music(t);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** Sound is running (unlocked, and the browser let it start). */
  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  setVolumes(master: number, music: number, effects: number): void {
    this.vol = { master, music, effects };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master!.gain.setTargetAtTime(this.vol.master, t, 0.05);
    this.musicBus!.gain.setTargetAtTime(this.vol.music * (this.pausedNow ? 0.2 : 0.5), t, 0.05);
    this.fxBus!.gain.setTargetAtTime(this.pausedNow ? 0 : this.vol.effects, t, 0.05);
  }

  /** The gain and pan of a sound at `at` (game position) for the listener now. */
  private place(at: V3, ref: number): { g: number; pan: number } {
    const de = at.e - this.listener.e;
    const dn = at.n - this.listener.n;
    const d = Math.hypot(de, dn, at.h - this.listener.h);
    const bearing = Math.atan2(de, dn);
    return { g: distanceGain(d, ref), pan: Math.sin(bearing - this.listenerYaw) * 0.75 * Math.min(1, d / 6) };
  }

  /** Play an effect; `at` (game position) places it: quieter with distance, to the left or right. */
  play(name: string, at?: V3, gainDb = 0, rate = 1): void {
    const ctx = this.ctx;
    const r = RECIPES[name];
    if (!ctx || !r || ctx.state !== 'running' || this.pausedNow) return;
    if (name === 'band_falter') this.bandFalter();
    let g = dB(gainDb);
    let pan = 0;
    if (at) {
      const p = this.place(at, r.ref ?? 8);
      g *= p.g;
      pan = p.pan;
      if (g < 0.01) return;
    }
    if (!this.voiceFree(g)) return;
    const out = ctx.createGain();
    out.gain.value = g;
    if (at && pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      out.connect(p).connect(this.worldBus!);
      this.start(r, out, rate, g, [p]);
    } else {
      out.connect(at ? this.worldBus! : this.fxBus!);
      this.start(r, out, rate, g, []);
    }
    this.caption(name, r);
  }

  private start(r: Recipe, out: GainNode, rate: number, g: number, extra: AudioNode[]): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + 0.005;
    const end = this.synth!.play(r, out, t, rate);
    const v: Voice = { out, end, gain: g };
    this.voices.push(v);
    setTimeout(
      () => {
        out.disconnect();
        for (const n of extra) n.disconnect();
        const i = this.voices.indexOf(v);
        if (i >= 0) this.voices.splice(i, 1);
      },
      (end - ctx.currentTime) * 1000 + 250,
    );
  }

  /** Room for one more voice of gain `g`: the quietest gives way to a louder one; otherwise the new one is dropped. */
  private voiceFree(g: number): boolean {
    const now = this.ctx!.currentTime;
    this.voices = this.voices.filter((v) => v.end > now);
    if (this.voices.length < VOICE_CAP) return true;
    let q = this.voices[0]!;
    for (const v of this.voices) if (v.gain < q.gain) q = v;
    if (q.gain >= g) return false;
    q.out.gain.setTargetAtTime(0, now, 0.02);
    q.end = now;
    this.voices.splice(this.voices.indexOf(q), 1);
    return true;
  }

  private caption(name: string, r: Recipe): void {
    if (!this.onCaption || !r.caption) return;
    const now = this.ctx!.currentTime;
    if (now - (this.captioned.get(name) ?? -1e9) < CAPTION_GAP) return;
    this.captioned.set(name, now);
    this.onCaption(r.caption);
  }

  // ------------------------------------------------------------------ beds

  /** A bed a mission (the 'loop' event) or the sound board asks for itself: on or off, at a level in dB, a tone. */
  loop(name: string, on: boolean, gainDb = 0, tone?: number): void {
    if (on) this.manual.set(name, { gain: dB(gainDb), tone });
    else this.manual.delete(name);
    this.applyBeds();
  }

  /** The soundscape's beds now (soundscape.ts bedsFor), and how muffled the world is (Hz). */
  setScene(beds: Bed[], airHz = 16000): void {
    this.scene = beds;
    if (this.air && this.ctx) this.air.frequency.setTargetAtTime(airHz, this.ctx.currentTime, 0.4);
    this.applyBeds();
  }

  private applyBeds(): void {
    const ctx = this.ctx;
    if (!ctx || !this.synth) return;
    const t = ctx.currentTime;
    const want: { key: string; bed: Bed; g: number; pan: number }[] = [];
    for (const b of [...this.scene, ...[...this.manual].map(([name, b]) => ({ name, ...b }) as Bed)]) {
      const r = LOOPS[b.name];
      if (!r) continue;
      let g = b.gain;
      let pan = 0;
      if (b.at) {
        const p = this.place(b.at, r.ref ?? 20);
        g *= p.g;
        pan = p.pan;
      }
      if (g < 0.006) continue;
      want.push({ key: b.key ?? b.name, bed: b, g, pan });
    }
    want.sort((a, b) => b.g - a.g);
    const keep = new Set(want.slice(0, BED_CAP).map((w) => w.key));
    for (const [key, a] of this.beds) {
      if (!keep.has(key)) {
        a.handle.stop(t);
        this.beds.delete(key);
      }
    }
    for (const w of want) {
      if (!keep.has(w.key)) continue;
      let a = this.beds.get(w.key);
      if (!a) {
        const h = this.synth.loop(w.bed.name, this.bedBus(w.bed.name), t, !!w.bed.at);
        if (!h) continue;
        a = { handle: h, level: 0, pan: 0 };
        this.beds.set(w.key, a);
      }
      if (Math.abs(w.g - a.level) > 0.02 * Math.max(a.level, 0.05)) {
        a.handle.level.gain.setTargetAtTime(w.g, t, 0.3);
        a.level = w.g;
      }
      if (a.handle.pan && Math.abs(w.pan - a.pan) > 0.03) {
        a.handle.pan.pan.setTargetAtTime(w.pan, t, 0.2);
        a.pan = w.pan;
      }
      if (w.bed.tone !== undefined) a.handle.setTone(w.bed.tone, t);
    }
  }

  /** The gull's own rush of air is near (not muffled by the mist); everything else is the world. */
  private bedBus(name: string): AudioNode {
    return name === 'bed_air' ? this.fxBus! : this.worldBus!;
  }

  /** Earlier versions took the rush of air from here; the soundscape drives it now. Kept so callers still work. */
  setWind(_speed: number): void {}

  // ------------------------------------------------------------------ music

  /**
   * The music: 'title', 'results', 'epilogue', or 'mission' (the bed of the file now; `setFile`) and 'chase' (the
   * same bed with the tension up). Changing between 'mission' and 'chase' does not restart the bed.
   */
  music(name: string): void {
    this.chase = name === 'chase';
    const resolved = name === 'mission' || name === 'chase' ? (TRACKS[this.file] ? this.file : 'free') : name;
    if (resolved === this.track) return;
    this.track = resolved;
    this.beat = 0;
    this.playOn = 0;
    this.barCache = undefined;
    if (this.ctx) this.nextBeat = this.ctx.currentTime + 0.1;
  }

  /** The operation now (its music bed), and the alert ladder's rung (the tension layers). */
  setFile(file: string): void {
    if (file === this.file) return;
    this.file = file;
    if (this.track && TRACKS[file] && !['title', 'results', 'results_lost', 'epilogue'].includes(this.track)) this.music(this.chase ? 'chase' : 'mission');
  }

  setTension(rung: number): void {
    this.tension = rung;
  }

  /**
   * Gull Britannia (agent parade2): the file's music has a place in the scene (File 2's band, Mission.musicSource).
   * `near` is how close the listener is to it, 0 (far: the brass at less than half) to 1 (beside it); undefined, the
   * music is everywhere as before. With a band, a bass drum keeps the beat on one and three.
   */
  setMusicSource(near: number | undefined): void {
    this.bandNear = near === undefined ? undefined : Math.max(0, Math.min(1, near));
  }

  /**
   * Gull Britannia: (the lead, O-43) the garrison's folk ensemble on the bandstand in Royal Avenue Gardens, heard by
   * how near the listener is: 0 (out of earshot, or no band in this file) to 1 (at the bandstand). It is music in the
   * scene, so it follows the music's volume and is silent in the pause menu; near it, the file's own bed gives way.
   */
  setFolkBand(near: number): void {
    const was = this.folkNear;
    this.folkNear = Math.max(0, Math.min(1, near));
    if (was < FOLK_CAPTION_NEAR && this.folkNear >= FOLK_CAPTION_NEAR && this.onCaption) {
      const now = this.ctx?.currentTime ?? 0;
      if (now - (this.captioned.get('folk') ?? -1e9) >= CAPTION_GAP) {
        this.captioned.set('folk', now);
        this.onCaption(FOLK_CAPTION);
      }
    }
  }

  /** The folk ensemble's notes for the next fifth of a second, at its level for how near it is. */
  private scheduleFolk(now: number): void {
    if (!this.folkBus) return;
    const heard = this.folkNear > 0 && !this.pausedNow && this.vol.music > 0 && this.vol.master > 0;
    this.folkBus.gain.setTargetAtTime(heard ? this.vol.music * FOLK_LEVEL * this.folkNear * this.folkNear : 0, now, 0.15);
    if (!heard) {
      this.folkNext = 0;
      return;
    }
    // Coming into earshot (or after the tab was hidden): where the performance has got to by the clock.
    if (this.folkNext < now - 0.25) {
      const at = folkPlace(now + 0.05);
      this.folkBeat = at.beat;
      this.folkNext = now + 0.05 + at.wait;
    }
    const bars = TRACKS.folk!.bars;
    while (this.folkNext < now + 0.2) {
      const bar = Math.floor(this.folkBeat / 4) % bars;
      const spb = beatSecondsAt('folk', bar);
      if (this.folkCache?.bar !== bar) this.folkCache = { bar, notes: barNotes('folk', bar) };
      const b = this.folkBeat % 4;
      for (const n of this.folkCache.notes) if (n.beat >= b && n.beat < b + 1) this.synth!.play(noteRecipe(n, spb), this.folkBus, this.folkNext + (n.beat - b) * spb);
      this.folkNext += spb;
      this.folkBeat++;
    }
  }

  /** The band stops for two bars from the next bar line, all but the bass drum (the 'band_falter' sound, m2.ts). */
  private bandFalter(): void {
    const from = Math.ceil(this.beat / 4) * 4;
    this.falter = [from, from + 8];
  }

  /** A note of the bed as the band plays it now: louder near the band, silent in a falter but for the drum. */
  private asBand(n: Note, beat: number): Note | undefined {
    if (this.bandNear === undefined || !BAND_INSTS.has(n.inst)) return n;
    if (beat >= this.falter[0] && beat < this.falter[1] && n.inst !== 'drum') return undefined;
    return { ...n, vel: n.vel * (0.42 + 0.58 * this.bandNear) };
  }

  /**
   * The end of an operation: a sting, then the review's music. After the last file, a silence first (the river,
   * the ferry gone), then the epilogue.
   */
  finish(outcome: 'complete' | 'compromised', missionId: string): void {
    const last = missionId === 'm6' && outcome === 'complete';
    this.track = '';
    this.stopAll();
    const ctx = this.ctx;
    if (ctx && this.synth && this.vol.music > 0) {
      const sting = RECIPES[outcome === 'complete' ? 'sting_complete' : 'sting_lost']!;
      this.synth.play(sting, this.musicBus!, ctx.currentTime + (last ? 2.5 : 0.05), 1, 1.6);
    }
    const next = last ? 'epilogue' : outcome === 'complete' ? 'results' : 'results_lost';
    this.music(next);
    if (ctx) this.nextBeat = ctx.currentTime + (last ? 6 : 3);
  }

  /** In the pause menu: effects and beds fall silent; the music carries on quietly. */
  setPaused(paused: boolean): void {
    this.pausedNow = paused;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.fxBus!.gain.setTargetAtTime(paused ? 0 : this.vol.effects, t, 0.08);
    this.musicBus!.gain.setTargetAtTime(this.vol.music * (paused ? 0.2 : 0.5), t, 0.2);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    // The beds' scattered one-shots (drips, halyards, distant gulls).
    if (!this.pausedNow) {
      for (const a of this.beds.values()) {
        const ev = a.handle.recipe.events;
        if (!ev) continue;
        for (let i = 0; i < ev.length; i++) {
          const due = a.handle.next[i]!;
          if (due > now + 0.1) continue;
          const e = ev[i]!;
          const at = Math.max(due, now + 0.01);
          a.handle.next[i] = at + e.every[0] + Math.random() * (e.every[1] - e.every[0]);
          const r = RECIPES[e.name];
          if (!r || a.level < 0.02 || !this.voiceFree(a.level * dB(e.gainDb))) continue;
          const out = ctx.createGain();
          out.gain.value = dB(e.gainDb);
          out.connect(a.handle.input);
          const rate = e.rate ? e.rate[0] + Math.random() * (e.rate[1] - e.rate[0]) : 1;
          const end = this.synth!.play(r, out, at, rate);
          const v: Voice = { out, end, gain: a.level * dB(e.gainDb) };
          this.voices.push(v);
          setTimeout(() => out.disconnect(), (end - now) * 1000 + 250);
        }
      }
    }
    this.scheduleFolk(now);
    if (!this.track) return;
    // After the tab was hidden (timers throttled) the schedule is far behind: start again from now, not with a burst.
    if (this.nextBeat < now - 0.25) this.nextBeat = now + 0.05;
    const spb = beatSeconds(this.track);
    const silent = this.vol.music <= 0 || this.vol.master <= 0;
    const file = !['title', 'results', 'results_lost', 'epilogue'].includes(this.track);
    const tension = file ? Math.max(this.tension, this.chase ? 2 : 0) : 0;
    const passBars = TRACKS[this.track]?.bars ?? 8;
    while (this.nextBeat < now + 0.2) {
      // (O-78) Music is punctuation: a file's bed rests between passes unless the ladder is up or a band stands in the
      // scene, and the title's tune rests after two (score.ts barSounds). A pass begun in trouble is played out.
      const barNow = Math.floor(this.beat / 4);
      if (file && tension >= 1) this.playOn = (Math.floor(barNow / passBars) + 1) * passBars;
      if (!silent && (barNow < this.playOn || barSounds(this.track, barNow, tension, file && this.bandNear !== undefined))) {
        const bar = Math.floor(this.beat / 4);
        const key = `${this.track}:${bar}:${tension}`;
        if (this.barCache?.key !== key) this.barCache = { key, notes: barNotes(this.track, bar, tension) };
        const b = this.beat % 4;
        // A band in the scene keeps time on a bass drum (and it is the drum that carries on when the band stops).
        const notes = file && this.bandNear !== undefined && b % 2 === 0 ? [...this.barCache.notes, { beat: b, inst: 'drum' as const, midi: 0, dur: 0.5, vel: 0.3 }] : this.barCache.notes;
        for (const n0 of notes) {
          if (n0.beat < b || n0.beat >= b + 1) continue;
          const n = file ? this.asBand(n0, this.beat) : n0;
          // (the lead, O-43) Near the bandstand the file's own bed gives way to the band there.
          // The band's own loudness goes by the square of its nearness; the file's bed gives way sooner (gone by
          // 0.55 of the way in), so that two tunes in two keys are never heard at one strength.
          const duck = file ? Math.max(0, 1 - FOLK_DUCK * this.folkNear) : 1;
          if (n && duck > 0.05) this.synth!.play(noteRecipe(duck < 1 ? { ...n, vel: n.vel * duck } : n, spb), this.musicBus!, this.nextBeat + (n.beat - b) * spb);
        }
      }
      this.nextBeat += spb;
      this.beat++;
    }
  }

  /** Counts for tests and the sound board: one-shots sounding, beds playing, nodes alive and the most at once. */
  stats(): { voices: number; beds: number; nodes: number; peakNodes: number; bedNames: string[]; track: string } {
    const now = this.ctx?.currentTime ?? 0;
    const bedNames = [...this.beds].map(([k, a]) => `${k} ${a.level.toFixed(3)}`);
    return { voices: this.voices.filter((v) => v.end > now).length, beds: this.beds.size, nodes: this.synth?.alive ?? 0, peakNodes: this.synth?.peakAlive ?? 0, bedNames, track: this.track };
  }

  stopAll(): void {
    this.manual.clear();
    this.scene = [];
    if (!this.ctx) return;
    for (const a of this.beds.values()) a.handle.stop(this.ctx.currentTime);
    this.beds.clear();
  }

  dispose(): void {
    if (this.timer) clearInterval(this.timer);
    void this.ctx?.close();
  }
}
