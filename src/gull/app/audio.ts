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
import { Synth, masterChain, type LoopHandle } from './sound/synth';
import { MusicPlayer, MUSIC_BUS_SHARE, type MusicStats } from './sound/music/player';
export { FOLK_CAPTION } from './sound/music/player';

const dB = (g: number) => Math.pow(10, g / 20);

/** One-shots sounding at once, at most. */
export const VOICE_CAP = 24;
/** Beds at once, at most (the loudest win). */
export const BED_CAP = 12;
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
  /** The music (agent maestro: sound/music/player.ts): the engine gives it the context, the bus and the clock. */
  private readonly player = new MusicPlayer();
  private timer?: ReturnType<typeof setInterval>;
  private pausedNow = false;
  private captioned = new Map<string, number>();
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
      this.applyVolumes();
      this.player.attach({ ctx, bus: this.musicBus });
      this.timer = setInterval(() => this.schedule(), 40);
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
    this.player.setLevels(this.vol.master, this.vol.music);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master!.gain.setTargetAtTime(this.vol.master, t, 0.05);
    this.musicBus!.gain.setTargetAtTime(this.vol.music * (this.pausedNow ? 0.2 : MUSIC_BUS_SHARE), t, 0.05);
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
    if (name === 'band_falter') this.player.bandFalter();
    // (agent maestro) The score answers an order done, a delivery, an award with a sting of its own, in key and on
    // the beat, through the music's bus; with the music off the recipe below is heard instead.
    if (!at && this.player.sting(name, gainDb)) return;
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

  // ------------------------------------------------------------------ music (sound/music/player.ts)

  /** The music: 'title', 'results', 'epilogue', or 'mission' and 'chase' (the file's own bed). */
  music(name: string): void {
    this.player.music(name);
  }

  /** The operation now (its music bed). */
  setFile(file: string): void {
    this.player.setFile(file);
  }

  /** The alert ladder's rung (the music's tension). */
  setTension(rung: number): void {
    this.player.setTension(rung);
  }

  /** File 2's band: how near the listener is to it (0 to 1), or undefined for music everywhere. */
  setMusicSource(near: number | undefined): void {
    this.player.setMusicSource(near);
  }

  /** The garrison's folk ensemble on the bandstand: how near the listener is (0 to 1). */
  setFolkBand(near: number): void {
    this.player.onCaption = this.onCaption;
    this.player.setFolkBand(near);
  }

  /** The end of an operation: the beds stop, and the music has its sting and then the review's music. */
  finish(outcome: 'complete' | 'compromised', missionId: string): void {
    this.stopAll();
    this.player.finish(outcome, missionId);
  }

  /** In the pause menu: effects and beds fall silent; the music carries on quietly. */
  setPaused(paused: boolean): void {
    this.pausedNow = paused;
    this.player.setPaused(paused);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.fxBus!.gain.setTargetAtTime(paused ? 0 : this.vol.effects, t, 0.08);
    this.musicBus!.gain.setTargetAtTime(this.vol.music * (paused ? 0.2 : MUSIC_BUS_SHARE), t, 0.2);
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
    this.player.schedule(now);
  }

  /** Counts for tests and the sound board: one-shots sounding, beds playing, nodes alive and the most at once. */
  stats(): { voices: number; beds: number; nodes: number; peakNodes: number; bedNames: string[]; track: string; music: MusicStats } {
    const now = this.ctx?.currentTime ?? 0;
    const bedNames = [...this.beds].map(([k, a]) => `${k} ${a.level.toFixed(3)}`);
    const music = this.player.stats();
    return { voices: this.voices.filter((v) => v.end > now).length, beds: this.beds.size, nodes: (this.synth?.alive ?? 0) + music.nodes, peakNodes: this.synth?.peakAlive ?? 0, bedNames, track: this.player.trackNow, music };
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
    this.player.dispose();
    void this.ctx?.close();
  }
}
