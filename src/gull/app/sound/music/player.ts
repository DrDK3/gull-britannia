/**
 * The music's player (agent maestro). The engine (audio.ts) hands it the context and the music's bus (`attach`),
 * tells it the levels and the pause, and calls `schedule(now)` from its clock about every 40 ms; the player hands back
 * what `stats()` needs. It decides what sounds (score.ts has the rule), asks for each bar a little ahead of time
 * (renderer.ts: in a worker), and starts each bar's buffer on its bar line. One AudioBufferSourceNode a bar, taken
 * apart when it ends.
 *
 * What it plays:
 * - the title's theme, once, then a rest (score.ts REST);
 * - a file's opening cue, once, as the file opens; then nothing but punctuation:
 *   - trouble: while the alert ladder is up, the file's tension figure (cues.ts `tension`), its rung read at each bar,
 *     coming in on a bar line (the opening cue, if it is still playing, finishes the bar it is in and stops there:
 *     no note is cut), and, once the ladder has been down two seconds, the cadence, on the next bar line;
 *   - stings: an order done, a delivery, an award, a file done or lost, in the key of the file (`sting`), on the
 *     next beat of whatever is playing; the engine's own recipe is played instead when the music is off;
 * - a band in the scene: File 2's parade (round and round, louder near it, silent but for the drum in a falter), the
 *   bandstand's balalaikas (their own clock, faster each round; the file's music gives way as they near);
 * - the end sheets' endings, once, after the sting; after the epilogue and a rest, the credits;
 * - (agent score67) an entry (`entry`): a file's turn or a place's own few bars, once, giving way on a bar line to
 *   trouble, a warning or a lesson; and a wireless in the scene (`setWireless`), on a programme of its own.
 *
 * Nothing is played the same twice running: a cue heard again in one sitting is another take of it (cues.ts `retake`),
 * and trouble comes in at another of its choruses each time, both by the music's own chance (`dice`).
 */
import { barSeconds, cueSeconds, type Cue } from './arrange';
import { cueByName } from './catalogue';
import { STING_NAMES, TAKES, TROUBLE, type StingName } from './cues';
import { PACK_BYTES } from './recorded';
import { makeRenderer, type BarJob, type Renderer } from './renderer';
import { rng, seedOf } from '../fx/rng';
import { END_TRACKS, ENTRY_REST_S, REST, TRACKS, folkPlace, isFileTrack, isTitle, radioPlace } from '../score';

/**
 * (the lead, O-43) The folk ensemble on the bandstand: its level beside it, how fast the file's own music gives way
 * as it nears, how near it must be for its caption, and the caption.
 *
 * (the lead, O-82; owner, 22 Dec 2026: "The music from the bandstand is not loud enough when you are next to it")
 * It was set as the score is, as music under the scene: the score's trim and three-quarters, which beside the stand
 * at the default volumes came out at about -45 LUFS, 10 to 20 dB under the park's own ambience. But a band twenty
 * paces off is the loudest thing in the park. `FOLK_DB` is its level beside the stand against the cue's own samples
 * with the music's volume at full: at the default volumes about -23 LUFS at the output, some 22 dB up, over the
 * ambience and under a jet. It still follows the music's volume and falls with the square of nearness.
 *
 * The cue is plucked strings, and its peaks stand 20 dB over its level: that much louder they would be at the master
 * limiter on every note. `FOLK_KNEE` is a soft knee on the band's own stream, before its gain: samples under it
 * (0.14 of full scale) pass untouched, and what is over is folded in under twice the knee (`kneeCurve`). The peaks
 * come down 6 dB and the loudness by a fifth of one; at the default volumes nothing of the band reaches the limiter.
 */
export const FOLK_DB = 13;
/** The music's volume as the settings ship it (../../settings.ts): the band's presence is counted against it. */
const DEFAULT_MUSIC_VOL = 0.6;
export const FOLK_KNEE = 0.14;
const FOLK_DUCK = 1.8;
const FOLK_CAPTION_NEAR = 0.3;
export const FOLK_CAPTION = 'A balalaika band, getting faster';
/** A caption for the same sound is not repeated within this many seconds. */
const CAPTION_GAP = 8;
/** The music bus's own gain for the music's volume (audio.ts applyVolumes): the folk bus is set against it. */
export const MUSIC_BUS_SHARE = 0.5;
/**
 * The score's level into the music's bus. The cues are written at about −22 LUFS of their own; this sets the music
 * about 11 dB under a typical effect at the default settings (docs/sound/music.md, the measured table).
 */
export const SCORE_TRIM_DB = -7;
/** Seconds the ladder must be down before the cadence. */
const CALM_S = 2;
/** Seconds ahead a bar is asked for (a tension figure less, so that a new rung is heard within about a bar). */
const AHEAD_S = 2.6;
const AHEAD_TROUBLE_S = 1.2;
/** (the lead) A bar that comes back late plays from where the clock is in it, eased in over this (s), if at least this much of it is left (s). */
const LATE_EASE_S = 0.03;
const LATE_LEAST_S = 0.4;
/**
 * (the lead, O-82) A soft knee as a wave shaper's curve over -1 to 1: itself up to `knee`, and above it bent over so
 * that nothing comes out over twice the knee. Odd, and its slope is 1 at the knee, so there is no corner to hear.
 */
export function kneeCurve(knee: number, n = 4097): Float32Array<ArrayBuffer> {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (2 * i) / (n - 1) - 1;
    const a = Math.abs(x);
    out[i] = Math.sign(x) * (a <= knee ? a : knee + knee * Math.tanh((a - knee) / knee));
  }
  return out;
}

/**
 * (agent score67) A wireless in the scene: its level beside it against the cues' own samples, how near it must be for
 * its caption, how fast the file's own music gives way to it, the band its small loudspeaker passes (Hz), what is
 * said of each number, and how often at most (s).
 */
export const RADIO_DB = 6;
const RADIO_CAPTION_NEAR = 0.35;
const RADIO_DUCK = 1.4;
export const RADIO_SPEAKER = [340, 3100] as const;
export const RADIO_CAPTIONS: Record<string, string> = {
  radio_beat: 'A wireless: a beat group, approved in error',
  radio_polka: 'A wireless: “Tractors of the Dart Valley”, by request of the garrison',
  radio_late: 'A wireless: an organ, for those at sea',
};
const RADIO_CAPTION_GAP = 90;
/** How long after the music starts the recorded notes are sent for (ms): after the first bars, which play on models. */
const PACKS_AFTER_MS = 1500;
/** The least time between two of these figures (s): common finds come in handfuls. */
const FIGURE_GAP: Partial<Record<StingName, number>> = { book: 300 };

/** The recipe names the score answers with a sting of its own. */
const STING_FOR: Record<string, StingName> = { objective: 'objective', deliver: 'deliver', medal: 'medal', sting_complete: 'complete', sting_lost: 'lost' };

/**
 * The stings kept rendered for the file's key, because they come in play and must be on the beat. A file done or lost
 * is rendered when it is asked for, and so are the paper awards (an order's stamp, a badge, a grade): they can wait a
 * quarter of a second, and memory is saved.
 */
const READY_STINGS: readonly StingName[] = STING_NAMES.filter((n) => n === 'objective' || n === 'deliver' || n === 'medal');
/** Below this a bar's ringing tail is not kept (about −90 dB). */
const TAIL_FLOOR = 3e-5;

/** A bar's two channels as an AudioBuffer, its silent tail cut off. */
function toBuffer(ctx: BaseAudioContext, left: Float32Array, right: Float32Array): AudioBuffer {
  let n = left.length;
  while (n > 1 && Math.abs(left[n - 1]!) < TAIL_FLOOR && Math.abs(right[n - 1]!) < TAIL_FLOOR) n--;
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  buf.copyToChannel(left.subarray(0, n) as Float32Array<ArrayBuffer>, 0);
  buf.copyToChannel(right.subarray(0, n) as Float32Array<ArrayBuffer>, 1);
  return buf;
}

/** Whether the player has asked the browser to spare their data: the band then keeps to its models. */
const savesData = (): boolean => !!(typeof navigator !== 'undefined' && (navigator as { connection?: { saveData?: boolean } }).connection?.saveData);

/** A short figure by name: a sting, a grade given ('grade:7'), or an instrument tried by itself (the sound board). */
export type Figure = StingName | `grade:${number}` | `inst:${string}`;

/** What the engine gives the player at unlock. */
export interface MusicHost {
  ctx: BaseAudioContext;
  /** The music's bus: everything the player makes goes into it. */
  bus: AudioNode;
  /** handoff: (soundstage) A place in the world for a band to be heard from (audio.ts musicStand); without it, everywhere. */
  stand?: (key: 'bandstand' | 'parade' | 'wireless') => AudioNode | undefined;
  /** (agent score67) Where the recorded notes are (public/music/), if they are to be fetched. */
  packs?: string;
}

/** A cue being played, bar by bar, on a time line. */
interface Stream {
  key: string;
  cue: Cue;
  out: GainNode;
  /** Where its buffers go in, if not straight to `out` (the folk ensemble's knee). */
  in?: AudioNode;
  /** The next bar to ask for, and when it begins (context time). */
  bar: number;
  at: number;
  /** The bar at which it stops (exclusive); undefined: the cue's end, or never for a loop. */
  end?: number;
  /** The rung for each bar asked for (a tension figure). */
  rung?: () => number;
  /** A filter for a bar (File 2's band in a falter). */
  filter?: (bar: number) => string | undefined;
  ahead: number;
  inFlight: number;
  sources: Set<AudioBufferSourceNode>;
  /** Set when its last bar has been asked for: the time it ends. */
  endsAt?: number;
  stopped?: boolean;
  /** Ended of itself: its gain is taken apart when its last buffer has rung out. */
  retired?: boolean;
  /** (soundstage) It comes from its place in the world, not from everywhere. */
  placed?: boolean;
}

export interface MusicStats {
  track: string;
  /** What is sounding: each stream's name and the bar it has reached. */
  playing: string[];
  /** Nodes the music has alive (sources and its gains). */
  nodes: number;
  /** Bytes of audio held (buffers scheduled or ringing, the stings kept ready, the worker's note cache). */
  bytes: number;
  peakBytes: number;
  /** The longest piece of work on the main thread (ms), and the longest a bar took to render (ms). */
  longestSliceMs: number;
  longestBarMs: number;
  /** Bars that came back too late to play. */
  late: number;
  /** Whether the band is on its recorded notes yet (or on its models). */
  recorded: boolean;
}

export class MusicPlayer {
  private host?: MusicHost;
  private renderer?: Renderer;
  private track = '';
  /** The operation now ('m1' …): its cue, the key of its stings. */
  private file = '';
  private tension = 0;
  private chase = false;
  private pausedNow = false;
  private vol = { master: 0.8, music: 0.6 };
  private captioned = new Map<string, number>();
  private main?: Stream;
  private trouble?: Stream;
  private cad?: Stream;
  private band?: Stream;
  private folk?: Stream;
  /** When the title's theme may come round again; when the ladder came down. */
  private titleAgain = 0;
  private calmSince?: number;
  /** A start asked for before the clock was known (music() before attach, or finish's pause). */
  private startAt = 0;
  /** File 2's band (setMusicSource): how near it is, and the bars [from, to) of its stream in a falter. */
  private bandNear: number | undefined;
  private falter: [number, number] = [-1, -1];
  /** (the lead, O-43) The folk ensemble: how near it is (0: out of earshot or not playing). */
  private folkNear = 0;
  /** Stings rendered ready for the file's key: name → its bars' buffers. */
  private stings = new Map<string, AudioBuffer[]>();
  private stingKey = '';
  private live = 0;
  private bytes = 0;
  private peakBytes = 0;
  private longestBarMs = 0;
  private longestSliceMs = 0;
  private late = 0;
  /** (agent score67) The wireless: its stream, how near it is, its speaker, and which set is heard. */
  private radio?: Stream;
  private radioNear = 0;
  private radioPan = 0;
  private radioNodes?: { head: BiquadFilterNode; all: AudioNode[]; pan: StereoPannerNode; placed?: boolean };
  /** An entry is what `main` is playing. */
  private isEntry = false;
  /** When any of the score's own music was last heard (the least rest before an entry). */
  private heardAt = -1e9;
  /** How many times each cue has been played this sitting (the take it is to be in), and the last chorus come in at. */
  private takes = new Map<string, number>();
  private chorus = -1;
  private figureAt = new Map<string, number>();
  private recorded = false;
  private packsTimer?: ReturnType<typeof setTimeout>;
  /** The music's own chance: which chorus trouble comes in at. Nothing of the game's reads it, nor it the game's. */
  private readonly dice = rng(seedOf('score', Date.now() % 100003));
  /** Called with a caption's text (the bandstand's); unset, no captions. */
  onCaption?: (text: string) => void;

  /** The engine is unlocked: start making sound, from whatever was asked for before. */
  attach(host: MusicHost): void {
    this.host = host;
    this.renderer = makeRenderer(host.ctx.sampleRate);
    const t = this.track;
    this.track = '';
    // The worker has to be raised first: a little longer than a change of tune takes, so the first notes are not lost.
    if (t) this.music(t, 0.4);
    if (host.packs && !savesData()) {
      const r = this.renderer;
      this.packsTimer = setTimeout(() => {
        void r.bring(host.packs!).then((ok) => {
          this.recorded = ok;
          // The stings kept ready were made on the models: make them again.
          if (ok) this.stingKey = '';
        });
      }, PACKS_AFTER_MS);
    }
  }

  /** The take a cue is to be in now: the first time as written, and never the same twice running (cues.ts retake). */
  private take(name: string): string {
    const k = this.takes.get(name) ?? 0;
    this.takes.set(name, k + 1);
    return k % TAKES ? `${name}#${k % TAKES}` : name;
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

  private get now(): number {
    return this.host?.ctx.currentTime ?? 0;
  }

  private get silent(): boolean {
    return this.vol.music <= 0 || this.vol.master <= 0;
  }

  // ------------------------------------------------------------------ what is asked for

  /**
   * The music: 'title', 'results', 'results_lost', 'epilogue', or 'mission' (the cue of the file now; `setFile`) and
   * 'chase' (the same with the tension up). Changing between 'mission' and 'chase' does not restart the cue. '' stops.
   * `restS`: seconds of quiet before it begins.
   */
  music(name: string, restS = 0): void {
    this.chase = name === 'chase';
    // (agent score67) A file's second track (File 9's way out) is still the file's: the ladder going up and down in it
    // does not take it back to the opening.
    const own = isFileTrack(this.track) && !!this.file && this.track.startsWith(this.file);
    const resolved = name === 'mission' || name === 'chase' ? (own ? this.track : TRACKS[this.file] ? this.file : 'free') : name;
    if (resolved === this.track) return;
    this.track = resolved;
    this.stopAll(0.4);
    this.titleAgain = 0;
    this.calmSince = undefined;
    this.onceDone = false;
    this.startAt = this.now + 0.35 + restS;
  }

  /** The operation now (its cue, and its stings' key). */
  setFile(file: string): void {
    if (file === this.file) return;
    this.file = file;
    if (this.track && TRACKS[file] && !END_TRACKS.includes(this.track) && !isTitle(this.track)) this.music(this.chase ? 'chase' : 'mission');
  }

  /** The alert ladder's rung (the tension figure). */
  setTension(rung: number): void {
    this.tension = rung;
  }

  /**
   * Gull Britannia (agent parade2): the file's music has a place in the scene (File 2's band, Mission.musicSource).
   * `near` is how close the listener is to it, 0 (far: the brass at less than half) to 1 (beside it); undefined, the
   * band is not in the scene.
   */
  setMusicSource(near: number | undefined): void {
    this.bandNear = near === undefined ? undefined : Math.max(0, Math.min(1, near));
  }

  /**
   * Gull Britannia: (the lead, O-43) the garrison's folk ensemble on the bandstand in Royal Avenue Gardens, heard by
   * how near the listener is: 0 (out of earshot, or no band in this file) to 1 (at the bandstand). It is music in the
   * scene, so it follows the music's volume and is silent in the pause menu; near it, the file's own music gives way.
   */
  setFolkBand(near: number): void {
    const was = this.folkNear;
    this.folkNear = Math.max(0, Math.min(1, near));
    if (was < FOLK_CAPTION_NEAR && this.folkNear >= FOLK_CAPTION_NEAR && this.onCaption) {
      const now = this.now;
      if (now - (this.captioned.get('folk') ?? -1e9) >= CAPTION_GAP) {
        this.captioned.set('folk', now);
        this.onCaption(FOLK_CAPTION);
      }
    }
  }

  /**
   * (the lead, O-82) How present the folk band is in what is heard, 0 to 1: its nearness squared (its level's law)
   * while its stream sounds, by the music's volume against its default (a band turned down is not stepped back for).
   */
  folkPresent(): number {
    if (!this.folk || this.pausedNow || this.silent) return 0;
    return this.folkNear * this.folkNear * Math.min(1, this.vol.music / DEFAULT_MUSIC_VOL);
  }

  /**
   * (agent score67) A wireless in the scene: the nearest set's nearness, 0 (out of earshot) to 1 (beside it), and which
   * side it is on (-1 left to 1 right). Music in the scene, as the folk band is: it follows the music's volume, goes
   * through a small loudspeaker, and the file's own music gives way to it.
   */
  setWireless(near: number, pan = 0): void {
    this.radioNear = Math.max(0, Math.min(1, near));
    this.radioPan = Math.max(-1, Math.min(1, pan));
  }

  /**
   * (agent score67) A few bars of the score's own at a turn or a place ('turn_m4', 'place_castle:late'), once. False,
   * and nothing is played, unless a file is on, its opening is over, nothing else is playing (the band in the scene and
   * a wireless included) and the score has been quiet for ENTRY_REST_S.
   */
  entry(name: string): boolean {
    const now = this.now;
    if (!this.host || this.silent || this.pausedNow || !TRACKS[name] || !isFileTrack(this.track) || !this.opened) return false;
    if (this.main || this.trouble || this.cad || this.band || this.tension > 0 || this.chase || this.folkNear > 0.05 || this.radioNear > 0.05) return false;
    if (now - this.heardAt < ENTRY_REST_S) return false;
    this.main = this.stream(this.take(name), now + 0.2);
    this.isEntry = !!this.main;
    return this.isEntry;
  }

  /** (agent score67) A warning or a lesson has come: an entry finishes the bar it is in and stops. */
  giveWay(): void {
    if (this.isEntry && this.main && this.main.end === undefined) this.endAtBar([this.main], this.now);
  }

  /** The band stops for two bars from the next bar line, all but the bass drum (the 'band_falter' sound, m2.ts). */
  bandFalter(): void {
    const s = this.band;
    if (!s) return;
    // The next bar not yet asked for is the first that can be changed.
    this.falter = [s.bar, s.bar + 2];
  }

  /**
   * A sting of the score's for a recipe the game asks for ('objective', 'deliver', 'medal', 'sting_complete',
   * 'sting_lost'), in the file's key, on the next beat of what is playing. False when the score has none for it or
   * the music is off: then the engine plays its own recipe.
   */
  sting(recipe: string, gainDb = 0): boolean {
    const name = STING_FOR[recipe];
    return !!name && this.figure(name, gainDb);
  }

  /** (agent score67) One of the score's short figures by its own name, or a grade given ('grade:7'), as `sting`. */
  figure(name: Figure, gainDb = 0): boolean {
    const h = this.host;
    if (!h || this.silent || this.pausedNow) return false;
    const gap = FIGURE_GAP[name as StingName];
    if (gap) {
      if (this.now - (this.figureAt.get(name) ?? -1e9) < gap) return false;
      this.figureAt.set(name, this.now);
    }
    const key = this.stingKeyNow();
    const plain = name.startsWith('grade:') ? `${name}:${key}` : name.startsWith('inst:') ? name : `sting:${name}:${key}`;
    const cueName = this.take(plain);
    const cue = cueByName(cueName);
    if (!cue) return false;
    const at = this.nextBeat(this.now + 0.03);
    const out = this.gainNode(Math.pow(10, gainDb / 20) * Math.pow(10, 3 / 20));
    const ready = this.stings.get(cueName);
    if (ready) {
      let t = at;
      ready.forEach((buf, bar) => {
        this.startBuffer(buf, out, t);
        t += barSeconds(cue, bar);
      });
      this.releaseLater(out, t + 6);
      // The next time is another take: have that one ready, and let this one go.
      this.stings.delete(cueName);
      this.prepareSting(plain);
      return true;
    }
    // Not ready: ask for it now (a fraction of a second late, but in key; a grade given may have the whole band in it).
    const s: Stream = { key: cueName, cue, out, bar: 0, at: Math.max(at, this.now + (name.startsWith('grade:') ? 0.6 : 0.25)), ahead: 10, inFlight: 0, sources: new Set() };
    this.feed(s);
    this.releaseLater(out, s.at + cueSeconds(cue) + 6);
    return true;
  }

  /**
   * The end of an operation: the sting, then the review's music. After the last file, a silence first (the river,
   * the ferry gone), then the epilogue. File 9 brought home, and a gull carried off by the train (`carried`), have
   * endings of their own. (The engine stops its beds.)
   */
  finish(outcome: 'complete' | 'compromised', missionId: string, carried = false): void {
    const last = missionId === 'm6' && outcome === 'complete';
    this.stopAll(0.6);
    this.track = '';
    if (this.host && !this.silent) {
      const name = outcome === 'complete' ? 'complete' : 'lost';
      const cueName = this.take(`sting:${name}:${this.stingKeyNow()}`);
      const cue = cueByName(cueName)!;
      const out = this.gainNode(Math.pow(10, 3 / 20));
      const s: Stream = { key: cueName, cue, out, bar: 0, at: this.now + (last ? 2.5 : 0.3), ahead: 10, inFlight: 0, sources: new Set() };
      this.feed(s);
      this.releaseLater(out, s.at + cueSeconds(cue) + 6);
    }
    this.track = last ? 'epilogue' : outcome === 'complete' ? (missionId === 'm9' ? 'results_m9' : 'results') : carried ? 'results_carried' : 'results_lost';
    this.startAt = this.now + (last ? 7 : 3.5);
  }

  // ------------------------------------------------------------------ the clock

  /** The engine's clock: decide what plays, and ask for and start the bars of the next few seconds. */
  schedule(now: number): void {
    const h = this.host;
    if (!h) return;
    this.scheduleFolk(now);
    this.scheduleRadio(now);
    if (this.main || this.trouble || this.cad || this.band) this.heardAt = now;
    const file = isFileTrack(this.track);
    // The file's music gives way near the bandstand (gone by 0.55 of the way in), and beside a wireless.
    const duck = file ? Math.max(0, 1 - Math.max(FOLK_DUCK * this.folkNear, RADIO_DUCK * this.radioNear)) : 1;
    for (const s of [this.main, this.trouble, this.cad, this.band]) if (s && !s.stopped) s.out.gain.setTargetAtTime(this.levelOf(s) * duck, now, 0.15);
    if (this.track && now >= this.startAt) {
      if (file) this.scheduleFile(now);
      else if (!this.main && !this.onceDone && (!isTitle(this.track) || now >= this.titleAgain)) {
        this.main = this.stream(this.take(this.track), Math.max(now + 0.1, this.startAt));
        if (!this.main) this.track = '';
      }
    }
    for (const s of [this.main, this.trouble, this.cad, this.band]) if (s) this.feed(s);
    // A cue that has run its course.
    if (this.main?.endsAt !== undefined && now > this.main.endsAt) {
      if (isTitle(this.track)) this.titleAgain = this.main.endsAt + REST.title;
      else if (this.track === 'epilogue') {
        // (agent score67) The names go by after the last word: a rest, and the credits.
        this.track = 'credits';
        this.startAt = this.main.endsAt + REST.credits;
      }
      else if (!this.main.cue.loop) this.onceDone = true;
      this.retire(this.main);
      this.main = undefined;
      this.isEntry = false;
    }
    if (this.cad?.endsAt !== undefined && now > this.cad.endsAt) this.cad = this.retire(this.cad);
    if (this.trouble?.endsAt !== undefined && now > this.trouble.endsAt) this.trouble = this.retire(this.trouble);
    if (this.band?.endsAt !== undefined && now > this.band.endsAt) this.band = this.retire(this.band);
    this.prepareStings();
  }

  /** A file: its cue once, the tension figure while the ladder is up and its cadence after, a band in the scene. */
  private scheduleFile(now: number): void {
    const rung = Math.min(3, Math.max(this.tension, this.chase ? 2 : 0));
    // File 2's music is its band: in the scene when the mission places it, beside the listener on the board.
    const bandOn = this.bandNear !== undefined || !!TRACKS[this.track]?.loop;
    // The opening cue, once, as the file opens (and not over trouble already under way).
    if (!this.opened && !bandOn) {
      this.opened = true;
      if (rung < 1) this.main = this.stream(this.take(this.track), Math.max(now + 0.1, this.startAt));
    }
    if (bandOn) {
      // The band is the music: anything else finishes its bar and stops.
      if (!this.band) {
        const after = this.endAtBar([this.main, this.trouble, this.cad], now);
        this.band = this.stream(this.track, after, { loop: true });
        if (this.band) this.band.filter = (bar) => (bar >= this.falter[0] && bar < this.falter[1] ? 'falter' : undefined);
      }
      if (this.band) this.toStand(this.band, 'parade');
      return;
    }
    if (this.band && this.band.end === undefined) this.endAtBar([this.band], now);
    if (rung >= 1) {
      this.calmSince = undefined;
      if (!this.trouble || this.trouble.end !== undefined) {
        const after = this.endAtBar([this.main, this.cad, this.trouble], now);
        this.trouble = this.stream(`tension:${this.track}`, after, { loop: true, ahead: AHEAD_TROUBLE_S });
        if (this.trouble) {
          // In at a chorus that is not the last one it came in at (TROUBLE: the cue is twelve of them).
          const n = TROUBLE.bars / TROUBLE.chorus;
          this.chorus = this.chorus < 0 ? Math.floor(this.dice() * n) : (this.chorus + 1 + Math.floor(this.dice() * (n - 1))) % n;
          this.trouble.bar = this.chorus * TROUBLE.chorus;
          this.trouble.rung = () => Math.max(1, Math.min(3, Math.max(this.tension, this.chase ? 2 : 0)));
        }
      }
    } else if (this.trouble && this.trouble.end === undefined) {
      this.calmSince ??= now;
      if (now - this.calmSince >= CALM_S) {
        const after = this.endAtBar([this.trouble], now);
        this.cad = this.stream(this.take(`cadence:${this.track}`), after);
      }
    }
  }

  /** Whether this file's opening cue has been played; whether a cue that plays once has. */
  private opened = false;
  private onceDone = false;

  /** A stream that ended of itself: its gain goes when its last buffer has rung out. */
  private retire(s: Stream): undefined {
    s.retired = true;
    if (!s.sources.size && !s.inFlight) this.releaseLater(s.out, this.now);
    return undefined;
  }

  /** Stop these streams at their next bar line not yet asked for; returns when the last of them ends (or soon). */
  private endAtBar(list: (Stream | undefined)[], now: number): number {
    let t = now + 0.15;
    for (const s of list) {
      if (!s || s.stopped) continue;
      if (s.end === undefined || s.end > s.bar) s.end = s.bar;
      s.endsAt = s.at;
      t = Math.max(t, s.at);
    }
    return t;
  }

  /** A new stream of a cue, starting at `at`. */
  private stream(name: string, at: number, o: { loop?: boolean; ahead?: number } = {}): Stream | undefined {
    const cue = cueByName(name);
    if (!cue) return undefined;
    const s: Stream = { key: name, cue, out: this.gainNode(0), bar: 0, at, ahead: o.ahead ?? AHEAD_S, inFlight: 0, sources: new Set() };
    s.out.gain.value = this.levelOf(s);
    return s;
  }

  /** A stream's level: the score's trim and the cue's own level; File 2's band louder near it. */
  private levelOf(s: Stream): number {
    let g = Math.pow(10, SCORE_TRIM_DB / 20);
    if (s === this.band) g *= 0.42 + 0.58 * (this.bandNear ?? 1);
    return g;
  }

  /** handoff: (soundstage) Music in the world comes from its place, from the moment the place is known (audio.ts placeMusic). */
  private toStand(s: Stream, key: 'bandstand' | 'parade'): void {
    if (s.placed) return;
    const stand = this.host?.stand?.(key);
    if (!stand) return;
    s.out.disconnect();
    s.out.connect(stand);
    s.placed = true;
  }

  /** handoff: (soundstage) Whether anything is being played from a place now. */
  playsAt(key: 'bandstand' | 'parade' | 'wireless'): boolean {
    return !!(key === 'bandstand' ? this.folk : key === 'parade' ? this.band : this.radio);
  }

  /** Ask for the bars of the next few seconds, and start each when it comes back. */
  private feed(s: Stream): void {
    const r = this.renderer;
    if (!r || s.stopped) return;
    const now = this.now;
    // After the tab was hidden (timers throttled) a stream is far behind: start again from now, not with a burst.
    if (s.at < now - 0.25 && s.endsAt === undefined) {
      const skip = Math.ceil((now - s.at) / barSeconds(s.cue, s.bar));
      for (let k = 0; k < skip; k++) s.at += barSeconds(s.cue, s.bar++);
    }
    while (s.at - now < s.ahead && s.inFlight < 3) {
      const last = s.end ?? (s.cue.loop ? Infinity : s.cue.bars);
      if (s.bar >= last) {
        s.endsAt ??= s.at;
        return;
      }
      const bar = s.bar;
      const at = s.at;
      s.bar++;
      s.at += barSeconds(s.cue, s.cue.loop ? bar % s.cue.bars : bar);
      if (this.silent) continue;
      const job: BarJob = { name: s.key, bar, rung: s.rung?.() ?? 0, filter: s.filter?.(bar) };
      s.inFlight++;
      void r.render(job).then((res) => {
        s.inFlight--;
        this.longestBarMs = Math.max(this.longestBarMs, res.ms);
        const h = this.host;
        if (!h || s.stopped) return;
        // (the lead) A bar that comes back after its bar line (the page was busy: a file loading, a slow machine) is
        // played from where the clock now is in it, eased in over LATE_EASE_S, so a hitch costs the bar's first
        // notes and not the bar; only one that would have nothing left to play is dropped.
        let from = 0;
        if (at < h.ctx.currentTime + 0.005) {
          this.late++;
          from = h.ctx.currentTime + 0.02 - at;
          const left = res.left.length / h.ctx.sampleRate - from;
          if (left < LATE_LEAST_S) return;
          const i0 = Math.floor(from * h.ctx.sampleRate);
          const n = Math.floor(LATE_EASE_S * h.ctx.sampleRate);
          for (const c of [res.left, res.right]) for (let i = 0; i < n && i0 + i < c.length; i++) c[i0 + i] = c[i0 + i]! * (i / n);
        }
        const t0 = performance.now();
        const buf = toBuffer(h.ctx, res.left, res.right);
        this.longestSliceMs = Math.max(this.longestSliceMs, performance.now() - t0, r.longestSliceMs);
        this.startBuffer(buf, s.in ?? s.out, at + from, s, from);
      });
    }
  }

  private startBuffer(buf: AudioBuffer, out: AudioNode, at: number, s?: Stream, from = 0): void {
    const h = this.host!;
    const src = h.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(out);
    const bytes = buf.length * buf.numberOfChannels * 4;
    this.live++;
    this.bytes += bytes;
    this.peakBytes = Math.max(this.peakBytes, this.bytes + (this.renderer?.cacheBytes() ?? 0) + this.stingBytes());
    s?.sources.add(src);
    src.onended = () => {
      src.disconnect();
      s?.sources.delete(src);
      this.live--;
      this.bytes -= bytes;
      if (s?.retired && !s.stopped && !s.sources.size && !s.inFlight) {
        s.stopped = true;
        this.releaseLater(s.out, this.now);
      }
    };
    src.start(at, from);
  }

  private gainNode(g: number): GainNode {
    const h = this.host!;
    const n = h.ctx.createGain();
    n.gain.value = g;
    n.connect(h.bus);
    this.live++;
    return n;
  }

  /** Take a gain node apart once nothing more can reach it. */
  private releaseLater(n: GainNode, until: number): void {
    setTimeout(
      () => {
        n.disconnect();
        this.live--;
      },
      Math.max(0, until - this.now) * 1000 + 250,
    );
  }

  /** Stop a stream: fade it over `fade` seconds and stop its buffers. */
  private stopStream(s: Stream | undefined, fade: number): void {
    if (!s || s.stopped) return;
    s.stopped = true;
    const now = this.now;
    s.out.gain.cancelScheduledValues(now);
    s.out.gain.setTargetAtTime(0, now, fade / 4);
    for (const src of s.sources) {
      try {
        src.stop(now + fade);
      } catch {
        // already stopped
      }
    }
    this.releaseLater(s.out, now + fade + 0.1);
    const head = s.in;
    if (head) setTimeout(() => head.disconnect(), (fade + 0.1) * 1000 + 250);
  }

  private stopAll(fade: number): void {
    for (const s of [this.main, this.trouble, this.cad, this.band]) this.stopStream(s, fade);
    this.main = this.trouble = this.cad = this.band = undefined;
    this.opened = false;
    this.isEntry = false;
  }

  /** The next beat of what is playing (or `t` itself if nothing is), no sooner than `t`. */
  private nextBeat(t: number): number {
    const s = [this.trouble, this.main, this.cad, this.band].find((x) => x && !x.stopped && (x.endsAt === undefined || x.endsAt > t));
    if (!s) return t;
    const bar = Math.max(0, s.bar - 1);
    const spb = barSeconds(s.cue, s.cue.loop ? bar % s.cue.bars : bar) / s.cue.beatsPerBar;
    // s.at is the start of the next bar not yet asked for; count back in beats.
    const k = Math.floor((s.at - t) / spb);
    return Math.max(t, s.at - k * spb);
  }

  private stingKeyNow(): string {
    return isFileTrack(this.file) ? this.file : 'title';
  }

  private stingBytes(): number {
    let b = 0;
    for (const bufs of this.stings.values()) for (const x of bufs) b += x.length * x.numberOfChannels * 4;
    return b;
  }

  /** Keep the file's stings rendered and ready, so an order done is heard on time. */
  private prepareStings(): void {
    const key = this.stingKeyNow();
    const r = this.renderer;
    const h = this.host;
    if (!r || !h || key === this.stingKey) return;
    this.stingKey = key;
    this.stings.clear();
    for (const name of READY_STINGS) this.prepareSting(`sting:${name}:${key}`);
  }

  /** Render the take a figure will next be played in, and keep it. */
  private prepareSting(plain: string): void {
    const r = this.renderer!;
    const h = this.host!;
    const key = this.stingKey;
    const k = (this.takes.get(plain) ?? 0) % TAKES;
    const cueName = k ? `${plain}#${k}` : plain;
    const cue = cueByName(cueName)!;
    const bufs: AudioBuffer[] = [];
    let left = cue.bars;
    for (let bar = 0; bar < cue.bars; bar++) {
      void r.render({ name: cueName, bar, rung: 0 }).then((res) => {
        if (this.stingKey !== key) return;
        bufs[bar] = toBuffer(h.ctx, res.left, res.right);
        if (--left === 0) this.stings.set(cueName, bufs);
      });
    }
  }

  // ------------------------------------------------------------------ the bandstand

  /** The folk ensemble: heard by nearness, on its own clock, silent when out of earshot, paused or muted. */
  private scheduleFolk(now: number): void {
    const heard = this.folkNear > 0 && !this.pausedNow && !this.silent;
    if (!heard) {
      if (this.folk) {
        this.stopStream(this.folk, 0.6);
        this.folk = undefined;
      }
      return;
    }
    if (!this.folk) {
      // Coming into earshot: where the performance has got to by the clock (its next bar line).
      const at = folkPlace(now + 0.4);
      this.folk = this.stream('folk', now + 0.4 + at.wait, { loop: true });
      if (!this.folk) return;
      this.folk.bar = at.bar;
      this.folk.out.gain.value = 0;
      // (the lead, O-82) Its plucks' peaks are folded in before its gain, so that the band can be as loud as a band.
      const knee = this.host!.ctx.createWaveShaper();
      knee.curve = kneeCurve(FOLK_KNEE);
      knee.oversample = '2x';
      knee.connect(this.folk.out);
      this.folk.in = knee;
    }
    this.toStand(this.folk, 'bandstand');
    // The folk stream feeds the music's bus (MUSIC_BUS_SHARE of the music's volume), so it is set against that share.
    this.folk.out.gain.setTargetAtTime((Math.pow(10, FOLK_DB / 20) * this.folkNear * this.folkNear) / MUSIC_BUS_SHARE, now, 0.15);
    this.feed(this.folk);
  }

  // ------------------------------------------------------------------ the wireless

  /** (agent score67) The wireless: heard by nearness, on its own programme, through its own small loudspeaker. */
  private scheduleRadio(now: number): void {
    if (!(this.radioNear > 0 && !this.pausedNow && !this.silent)) {
      if (this.radio) {
        this.stopStream(this.radio, 0.5);
        this.radio = undefined;
        this.dropSpeaker(0.7);
      }
      return;
    }
    if (this.radio?.endsAt !== undefined && now > this.radio.endsAt) this.radio = this.retire(this.radio);
    if (!this.radio) {
      const at = radioPlace(now + 0.4);
      const k = at.round % TAKES;
      this.radio = this.stream(k ? `${at.name}#${k}` : at.name, now + 0.4 + at.wait);
      if (!this.radio) return;
      this.radio.bar = at.bar;
      this.radio.out.disconnect();
      this.radio.out.connect(this.speaker());
      this.radio.out.gain.value = 0;
    }
    const name = this.radio.key.split('#')[0]!;
    // Said as the number is heard, not in the gap before it.
    if (this.radioNear >= RADIO_CAPTION_NEAR && this.onCaption && RADIO_CAPTIONS[name] && this.radio.sources.size && now - (this.captioned.get(name) ?? -1e9) >= RADIO_CAPTION_GAP) {
      this.captioned.set(name, now);
      this.onCaption(RADIO_CAPTIONS[name]!);
    }
    this.radio.out.gain.setTargetAtTime((Math.pow(10, RADIO_DB / 20) * this.radioNear * this.radioNear) / MUSIC_BUS_SHARE, now, 0.15);
    if (this.radioNodes) {
      // handoff: (soundstage) From where the set is, by the stage's rules; to a side only where nobody has said where that is (the board).
      const stand = this.radioNodes.placed ? undefined : this.host!.stand?.('wireless');
      if (stand) {
        this.radioNodes.pan.disconnect();
        this.radioNodes.pan.connect(stand);
        this.radioNodes.placed = true;
      }
      this.radioNodes.pan.pan.setTargetAtTime(this.radioNodes.placed ? 0 : this.radioPan * 0.8, now, 0.1);
    }
    this.feed(this.radio);
  }

  /** The set's loudspeaker: no bass, no top, a bump where the box rings, and where it stands. */
  private speaker(): AudioNode {
    if (this.radioNodes) return this.radioNodes.head;
    const { ctx, bus } = this.host!;
    const f = (type: BiquadFilterType, hz: number, q: number, gain = 0) => {
      const n = ctx.createBiquadFilter();
      n.type = type;
      n.frequency.value = hz;
      n.Q.value = q;
      n.gain.value = gain;
      return n;
    };
    const head = f('highpass', RADIO_SPEAKER[0], 0.8);
    const box = f('peaking', 900, 1.1, 5);
    const top = f('lowpass', RADIO_SPEAKER[1], 0.7);
    const pan = ctx.createStereoPanner();
    head.connect(box).connect(top).connect(pan).connect(bus);
    const all = [head, box, top, pan];
    this.live += all.length;
    this.radioNodes = { head, all, pan };
    return head;
  }

  /** Take the loudspeaker apart once what is in it has gone. */
  private dropSpeaker(after: number): void {
    const n = this.radioNodes;
    if (!n) return;
    this.radioNodes = undefined;
    setTimeout(() => {
      for (const x of n.all) x.disconnect();
      this.live -= n.all.length;
    }, after * 1000 + 300);
  }

  /** Counts for the engine's stats() and the sound board. */
  stats(): MusicStats {
    const playing = (
      [
        ['cue', this.main],
        ['trouble', this.trouble],
        ['cadence', this.cad],
        ['band', this.band],
        ['bandstand', this.folk],
        ['wireless', this.radio],
      ] as const
    )
      .filter(([, s]) => s && !s.stopped)
      .map(([k, s]) => `${k} ${s!.key} bar ${s!.bar}${s!.rung ? ` rung ${s!.rung()}` : ''}`);
    return { track: this.track, playing, nodes: this.live, bytes: this.bytes + (this.renderer?.cacheBytes() ?? 0) + this.stingBytes() + (this.recorded ? PACK_BYTES : 0), peakBytes: this.peakBytes + (this.recorded ? PACK_BYTES : 0), longestSliceMs: this.longestSliceMs, longestBarMs: this.longestBarMs, late: this.late, recorded: this.recorded };
  }

  dispose(): void {
    clearTimeout(this.packsTimer);
    this.renderer?.dispose();
  }
}
