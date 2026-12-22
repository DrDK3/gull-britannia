/**
 * The music's player (agent maestro): everything that decides what music sounds and when, moved out of the engine
 * (audio.ts) so that the engine keeps the effects, the beds and the mix, and the music keeps itself.
 *
 * The engine hands the player its context, a way to play a recipe, and the music's bus (`attach`), tells it the
 * levels and the pause (`setLevels`, `setPaused`), and calls `schedule(now)` from its own clock about every 40 ms.
 * The player hands back what `stats()` needs (`track`).
 *
 * The garrison's folk ensemble has its own bus, fed into the music's bus (it is music in the scene: it follows the
 * music's volume and is silent in the pause menu).
 */
import { RECIPES, type Recipe } from '../recipes';
import { TRACKS, barNotes, barSounds, beatSeconds, beatSecondsAt, folkPlace, noteRecipe, type Note } from '../score';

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
/** The music bus's own gain for the music's volume (audio.ts applyVolumes): the folk bus is set against it. */
export const MUSIC_BUS_SHARE = 0.5;

/** The band's instruments in the bed (score.ts): the brass and the drums, not the Radiophonic workshop next door. */
const BAND_INSTS = new Set<Note['inst']>(['tuba', 'cornet', 'horn', 'brush', 'snare', 'drum']);

/** What the engine gives the player at unlock. */
export interface MusicHost {
  ctx: BaseAudioContext;
  /** Play a recipe into `out` at time `t` with an extra `gain`; returns when it ends (synth.ts Synth.play). */
  play(r: Recipe, out: AudioNode, t: number, rate?: number, gain?: number): number;
  /** The music's bus: everything the player makes goes into it. */
  bus: AudioNode;
}

const END_TRACKS = ['title', 'results', 'results_lost', 'epilogue'];

export class MusicPlayer {
  private host?: MusicHost;
  private folkBus?: GainNode;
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
  private pausedNow = false;
  private vol = { master: 0.8, music: 0.6 };
  private captioned = new Map<string, number>();
  /** File 2's band (setMusicSource): how near it is, and the beats [from, to) of a falter. */
  private bandNear: number | undefined;
  private falter: [number, number] = [-1, -1];
  /**
   * (the lead, O-43) The garrison's folk ensemble on the bandstand (setFolkBand): how near it is (0: out of earshot or
   * not playing), and its own beat: it keeps its own time, faster each time round (score.ts FOLK).
   */
  private folkNear = 0;
  private folkBeat = 0;
  private folkNext = 0;
  private folkCache?: { bar: number; notes: Note[] };
  /** Called with a caption's text (the bandstand's); unset, no captions. */
  onCaption?: (text: string) => void;

  /** The engine is unlocked: start making sound, from whatever was asked for before. */
  attach(host: MusicHost): void {
    this.host = host;
    this.folkBus = host.ctx.createGain();
    this.folkBus.gain.value = 0;
    this.folkBus.connect(host.bus);
    const t = this.track;
    this.track = '';
    if (t) this.music(t);
  }

  setLevels(master: number, music: number): void {
    this.vol = { master, music };
  }

  setPaused(paused: boolean): void {
    this.pausedNow = paused;
  }

  /** The track playing now ('' for none). */
  get trackNow(): string {
    return this.track;
  }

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
    if (this.host) this.nextBeat = this.host.ctx.currentTime + 0.1;
  }

  /** The operation now (its music bed). */
  setFile(file: string): void {
    if (file === this.file) return;
    this.file = file;
    if (this.track && TRACKS[file] && !END_TRACKS.includes(this.track)) this.music(this.chase ? 'chase' : 'mission');
  }

  /** The alert ladder's rung (the tension layers). */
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
      const now = this.host?.ctx.currentTime ?? 0;
      if (now - (this.captioned.get('folk') ?? -1e9) >= CAPTION_GAP) {
        this.captioned.set('folk', now);
        this.onCaption(FOLK_CAPTION);
      }
    }
  }

  /** The band stops for two bars from the next bar line, all but the bass drum (the 'band_falter' sound, m2.ts). */
  bandFalter(): void {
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
   * the ferry gone), then the epilogue. (The engine stops its beds.)
   */
  finish(outcome: 'complete' | 'compromised', missionId: string): void {
    const last = missionId === 'm6' && outcome === 'complete';
    this.track = '';
    const h = this.host;
    if (h && this.vol.music > 0) {
      const sting = RECIPES[outcome === 'complete' ? 'sting_complete' : 'sting_lost']!;
      h.play(sting, h.bus, h.ctx.currentTime + (last ? 2.5 : 0.05), 1, 1.6);
    }
    const next = last ? 'epilogue' : outcome === 'complete' ? 'results' : 'results_lost';
    this.music(next);
    if (h) this.nextBeat = h.ctx.currentTime + (last ? 6 : 3);
  }

  /** The folk ensemble's notes for the next fifth of a second, at its level for how near it is. */
  private scheduleFolk(now: number): void {
    const h = this.host;
    if (!h || !this.folkBus) return;
    const heard = this.folkNear > 0 && !this.pausedNow && this.vol.music > 0 && this.vol.master > 0;
    // The folk bus feeds the music's bus (MUSIC_BUS_SHARE of the music's volume), so it is set against that share.
    this.folkBus.gain.setTargetAtTime(heard ? (FOLK_LEVEL * this.folkNear * this.folkNear) / MUSIC_BUS_SHARE : 0, now, 0.15);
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
      for (const n of this.folkCache.notes) if (n.beat >= b && n.beat < b + 1) h.play(noteRecipe(n, spb), this.folkBus, this.folkNext + (n.beat - b) * spb);
      this.folkNext += spb;
      this.folkBeat++;
    }
  }

  /** The engine's clock: schedule what sounds in the next fifth of a second. */
  schedule(now: number): void {
    const h = this.host;
    if (!h) return;
    this.scheduleFolk(now);
    if (!this.track) return;
    // After the tab was hidden (timers throttled) the schedule is far behind: start again from now, not with a burst.
    if (this.nextBeat < now - 0.25) this.nextBeat = now + 0.05;
    const spb = beatSeconds(this.track);
    const silent = this.vol.music <= 0 || this.vol.master <= 0;
    const file = !END_TRACKS.includes(this.track);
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
          if (n && duck > 0.05) h.play(noteRecipe(duck < 1 ? { ...n, vel: n.vel * duck } : n, spb), h.bus, this.nextBeat + (n.beat - b) * spb);
        }
      }
      this.nextBeat += spb;
      this.beat++;
    }
  }
}
