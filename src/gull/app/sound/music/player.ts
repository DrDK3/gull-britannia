/**
 * The music's player (agent overture). The engine (audio.ts) hands it the context and the music's bus (`attach`), tells
 * it the levels and the pause, and calls `schedule(now)` from its clock about every 40 ms; the player hands back what
 * `stats()` needs. The score is recorded (tools/score; public/music/score): the player decides what is heard next by the
 * rule in score.ts and starts each part of it on its bar line, on the audio clock.
 *
 * - **A line** is one clip on that clock: its first bar's time, and the part to be started next. A part is decoded a few
 *   seconds before it is due (shelf.ts) and started a hair before its bar line, where it joins the last one (they were
 *   cut from one recording and add up to it); a clip's last bars ring on under whatever comes next. So a loop, or one
 *   section after another, has no gap and no seam by construction: nothing waits for anything to end.
 * - **Play** has a suite: section, rest, section. The ladder's rungs are lines of their own over the section playing, on
 *   the same bars to the sample; each comes up over a bar and goes down over two. A run under fire (score.ts ACTION) has
 *   the action music, from a bar line and back at one, with a figure over the join.
 * - **A file's opening** is played as the file is entered, over the Ready slip, and makes way when something is to be said.
 *   Its own section, and a place's in free flight, are of the suite's own chords, tempo and length, and take their turn in it.
 * - **Stings** come on the next beat of whatever is playing.
 * - What has not come yet is not heard yet, and comes in on a bar when it has.
 * - The bands in the scene are scene.ts's, and have the floor.
 */
import { rng, seedOf } from '../fx/rng';
import { ACTION, END_TRACKS, EVENING, OPENING_NEWS_S, PLACE_WISH, REST, TRACKS, TURN_REST_BARS, AGAIN_S, chooseSection, isFileTrack, pieceOfFile, restBars, roundsOf, SUITE_OF, type SectionFacts } from '../score';
import { barOf, beatOf, type Clip, type Piece } from './manifest';
import { SceneBands } from './scene';
import { Shelf, decoderFor, isLean, likelyFormat, savesData } from './shelf';

export { FOLK_CAPTION, FOLK_DB, FOLK_KNEE, PARADE_DB, RADIO_CAPTIONS, RADIO_DB, RADIO_SPEAKER, kneeCurve } from './scene';

/** The music bus's own gain for the music's volume (audio.ts musicTo): the bands in the scene are set against it. */
export const MUSIC_BUS_SHARE = 1;
/**
 * The score's level into the music's bus. The masters are at fixed loudness (tools/score: the theme and the ends −16 LUFS,
 * a suite's bed −23, a sting's loudest 400 ms −14); this brings them, at the default volumes and through the master chain,
 * to −19, −26 and −17 at the output (docs/sound/music.md, the measured table).
 */
export const SCORE_TRIM_DB = 8.2;

/** Seconds ahead of its bar line that a part is asked for, and the least left of one that is worth joining late. */
const AHEAD_S = 2.5;
/** Once a part has come late the machine is slow, and every part is asked for this far ahead from then on (s). */
const AHEAD_SLOW_S = 6;
const LATE_LEAST_S = 0.6;
/** The ladder must be down this long before the rungs go (s); a rung comes up over a bar and goes over two. */
const CALM_S = 2;
const UP_BARS = 1;
const DOWN_BARS = 2;
/** How far the suite gives way as the bandstand nears, and a wireless (gone by 0.55 and 0.7 of the way in). */
const FOLK_DUCK = 1.8;
const RADIO_DUCK = 1.4;
/** What is playing steps back this far under a sting (dB), and comes back over this (s). */
const STING_DUCK_DB = -4;
const STING_BACK_S = 0.9;
/** A sting that could not begin within this long of being asked for is let go (s): it would be about something else by then. */
const STING_NEWS_S = 1.6;
/** A warning or a lesson holds the tune back for this long after the last word of it (s). */
const HELD_S = 1.5;
/** The least time between two of these figures (s): common finds come in handfuls. */
const FIGURE_GAP: Record<string, number> = { book: 300 };

/** The recorded sting for each effect the game asks for by name; with the music off, the effect is heard. */
const STING_FOR: Readonly<Record<string, string>> = {
  objective: 'objective', deliver: 'deliver', medal: 'medal', tag: 'tag', orderstamp: 'orderstamp', alert: 'alert', lost: 'lost', sting_complete: 'complete', sting_lost: 'compromised',
  rung_up_1: 'up1', rung_up_2: 'up2', rung_up_3: 'up3', rung_top: 'up3', rung_down_2: 'down', rung_down_1: 'down', rung_down_0: 'down',
};
/** The papers' figures, by the sting each is told with. */
const FIGURES: Readonly<Record<StingName, string>> = { objective: 'objective', deliver: 'deliver', medal: 'medal', orders: 'orderstamp', badge: 'medal', book: 'tag', keepsake: 'deliver', complete: 'complete', lost: 'compromised' };
export const STING_CLIPS: readonly string[] = [...new Set(Object.values(STING_FOR))];

/** The papers' figures by name (the sound board lists them). */
export const STING_NAMES = ['objective', 'deliver', 'medal', 'orders', 'badge', 'book', 'keepsake', 'complete', 'lost'] as const;
export type StingName = (typeof STING_NAMES)[number];
/** A short figure by name: a sting, or a grade given ('grade:7'). */
export type Figure = StingName | `grade:${number}`;

/** The files let go when nothing now playing or soon to be wanted is in them (the stings and the ends are kept). */
const LET_GO = ['theme', 'briefing', 'day', 'night', 'action', 'places', 'free', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'epilogue', 'credits'];

/** What the engine gives the player at unlock. */
export interface MusicHost {
  ctx: BaseAudioContext;
  /** The music's bus: everything the player makes goes into it. */
  bus: AudioNode;
  /** (soundstage) A place in the world for a band to be heard from (audio.ts musicStand); without it, everywhere. */
  stand?: (key: 'bandstand' | 'parade' | 'wireless') => AudioNode | undefined;
  /** Where the music's files are (public/music/), if they are to be fetched. */
  packs?: string;
  /** The tests' own shelf. */
  shelf?: Shelf;
}

export interface MusicStats {
  track: string;
  /** What is sounding: each line's clip and the bar it has reached. */
  playing: string[];
  /** Nodes the music has alive for what it is playing (sources and their gains). */
  nodes: number;
  /** Bytes of decoded sound held, and the most there has been. */
  bytes: number;
  peakBytes: number;
  /** Bytes of coded sound held, and the format it is in. */
  codedBytes: number;
  format: string;
  /** The longest piece of work on the main thread (ms), and the longest a band's bar took to render in the worker (ms). */
  longestSliceMs: number;
  longestBarMs: number;
  /** Parts and bars that came too late for their bar line. */
  late: number;
  /** Whether the bands in the scene are on their recorded notes yet (or on their models). */
  recorded: boolean;
}

const gainOf = (db: number): number => Math.pow(10, db / 20);

/** A gain that moves in straight lines, whose value at any moment is known. */
class Fader {
  readonly node: GainNode;
  private from = { t: 0, v: 0 };
  private till = { t: 0, v: 0 };
  constructor(ctx: BaseAudioContext, v: number) {
    this.node = ctx.createGain();
    this.node.gain.value = v;
    this.from.v = this.till.v = v;
  }
  at(t: number): number {
    const { from: a, till: b } = this;
    return t >= b.t ? b.v : t <= a.t ? a.v : a.v + ((b.v - a.v) * (t - a.t)) / (b.t - a.t);
  }
  get goal(): number {
    return this.till.v;
  }
  /** When it has got to where it is going. */
  get done(): number {
    return this.till.t;
  }
  to(v: number, now: number, start: number, secs: number): void {
    const g = this.node.gain;
    const a = this.at(now);
    const b = this.at(start);
    g.cancelScheduledValues(now);
    g.setValueAtTime(a, now);
    if (start > now) g.linearRampToValueAtTime(b, start);
    g.linearRampToValueAtTime(v, start + secs);
    this.from = { t: start, v: b };
    this.till = { t: start + secs, v };
  }
}

/** One clip on the audio clock. */
interface Line {
  piece: string;
  clip: string;
  c: Clip;
  bar: number;
  beat: number;
  /** When its first bar begins (context time). */
  t0: number;
  /** The next part to start. */
  i: number;
  out: Fader;
  /** It stops at this bar line and goes no further. */
  until?: number;
  /** A part of it has been started. */
  begun: boolean;
  sources: Map<AudioBufferSourceNode, number>;
  gone?: boolean;
}

const endOf = (l: Line): number => Math.min(l.until ?? Infinity, l.t0 + l.c.bars * l.bar);

export class MusicPlayer {
  private host?: MusicHost;
  private shelf?: Shelf;
  private lean = false;
  private readonly scene = new SceneBands(MUSIC_BUS_SHARE);
  private track = '';
  /** The operation now ('m1' …). */
  private file = '';
  private tension = 0;
  private chase = false;
  private pausedNow = false;
  private vol = { master: 0.8, music: 0.6 };
  /** What everything of the score's goes through: its trim, and its giving way to a band in the scene; and to a sting. */
  private out?: GainNode;
  private under?: Fader;
  private duckNow = 1;
  /** The line playing (a section, the theme, an end), lines ringing out, and the ladder's lines over a section. */
  private main?: Line;
  private old: Line[] = [];
  private rungs: (Line | undefined)[] = [];
  /** When the next clip may begin (context time). */
  private nextAt = 0;
  /** How many times round the theme has been; whether a track that plays once has; how many sections there have been. */
  private rounds = 0;
  private onceDone = false;
  private sections = 0;
  /** When each section was last begun; the one before this; the one a place would like. */
  private readonly heard = new Map<string, number>();
  private last?: string;
  private wish?: string;
  /** The file's opening: asked for at this time and not yet begun; and the evening, due at the next rest. */
  private openAt?: number;
  private evening = false;
  /** When the track was begun (context time). */
  private since = 0;
  /** A track that will take over from what is playing when it has come. */
  private after?: string;
  private late_: boolean | undefined;
  private action = false;
  private actionDone = false;
  private heldAt = -1e9;
  /** When the ladder came down, the rung held till it has been down long enough, and when a run under fire was last wanted. */
  private calmSince?: number;
  private up = 0;
  private actionCalm?: number;
  /** When the last sting is done, and what stepped back for it comes back. */
  private duckedTill = 0;
  private stings: { clip: string; at: number; asked: number; gain: number; step: number; then?: boolean }[] = [];
  private readonly figureAt = new Map<string, number>();
  private live = 0;
  private late = 0;
  private longestSliceMs = 0;
  /** The music's own chance. Nothing of the game's reads it, nor it the game's. */
  private readonly dice: () => number;

  constructor(seed = Date.now() % 100003) {
    this.dice = rng(seedOf('score', seed));
    this.scene.hushed = () => this.pausedNow || this.silent;
  }

  /** Called with a caption's text (the bandstand's, a wireless's); unset, no captions. */
  set onCaption(f: ((text: string) => void) | undefined) {
    this.scene.onCaption = f;
  }

  /** The engine is unlocked: start making sound, from whatever was asked for before. */
  attach(host: MusicHost): void {
    this.host = host;
    this.scene.attach(savesData() ? { ...host, packs: undefined } : host);
    this.lean = isLean();
    this.shelf = host.shelf ?? (host.packs && !savesData() ? new Shelf({ base: `${host.packs}score/`, decode: decoderFor(host.ctx, this.lean), format: likelyFormat() }) : undefined);
    this.out = host.ctx.createGain();
    this.out.gain.value = gainOf(SCORE_TRIM_DB);
    this.out.connect(host.bus);
    this.under = new Fader(host.ctx, 1);
    this.under.node.connect(this.out);
    const t = this.track;
    this.track = '';
    if (t) this.music(t);
  }

  setLevels(master: number, music: number): void {
    const was = this.silent;
    this.vol = { master, music };
    // Turned off, it stops; turned on again it begins afresh, and not in the middle of a bar.
    if (!was && this.silent) this.stopAll(0.1);
    if (was && !this.silent) this.restart(0.3);
  }

  setPaused(paused: boolean): void {
    this.pausedNow = paused;
  }

  /** When the first time round of a track that plays through began (context time). */
  beganAt?: number;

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
   * The music: 'title', 'results', 'results_lost', 'epilogue', 'credits', or 'mission' (the file's own; `setFile`) and
   * 'chase' (the same with the tension up). Changing between 'mission' and 'chase' restarts nothing. '' stops.
   * `restS`: seconds of quiet before it begins. 'clip:day/errand' is one clip by itself, round and round, with the ladder
   * over it as it stands (the sound board, tools/score/seam.ts).
   */
  music(name: string, restS = 0): void {
    this.chase = name === 'chase';
    // A file's second track (File 9's way out) is still the file's: the ladder going up and down in it does not take it
    // back to the first.
    this.after = undefined;
    const own = isFileTrack(this.track) && !!this.file && this.track.startsWith(this.file);
    const resolved = name === 'mission' || name === 'chase' ? (own ? this.track : TRACKS[this.file] ? this.file : 'free') : name;
    if (resolved === this.track) return;
    const was = this.track;
    // The briefing's and the credits' music is brought when it is asked for: what is playing goes on till it is here.
    if ((resolved === 'briefing' || resolved === 'credits') && this.main && !this.here(resolved)) {
      this.after = resolved;
      this.bring();
      return;
    }
    this.track = resolved;
    // (The sound board's.)
    if (was === 'folk' || resolved === 'folk') this.scene.setFolk(resolved === 'folk' ? 1 : 0);
    // One track of a file to the next: the suite plays on, and what changes changes on a bar line.
    if (was && isFileTrack(was) && isFileTrack(resolved) && was.startsWith(this.file || '-') && resolved.startsWith(this.file || '-')) {
      this.actionDone = false;
      this.bring();
      return;
    }
    this.stopAll(0.5);
    if (!isFileTrack(resolved)) this.late_ = undefined;
    this.restart((resolved === 'briefing' || resolved === 'credits' ? 0.6 : 0.25) + restS);
    this.bring();
  }

  /** Whether a track's first bars have come. */
  private here(track: string): boolean {
    const t = TRACKS[track];
    const c = t?.piece && Object.values(this.shelf?.piece(t.piece)?.clips ?? {})[0];
    return !!c && this.shelf!.has(t.piece!, c.parts[0]!);
  }

  /** The briefing sheet of a file is up: its music, and what the file will want is brought meanwhile. */
  briefing(file: string): void {
    this.file = file;
    this.music('briefing');
    this.bring();
  }

  /** A file is entered, at the Ready slip: its opening, unless it was heard lately (a file taken again). */
  opening(file: string): void {
    this.file = file;
    this.late_ = undefined;
    // (Afresh, whatever it was at: File 9 entered again is on its way in.)
    this.track = '';
    this.music('mission');
    const at = this.heard.get(`${pieceOfFile(this.track)}/open`);
    this.openAt = this.host && (at === undefined || this.now - at > AGAIN_S) ? this.now : undefined;
  }

  /** The operation now. */
  setFile(file: string): void {
    if (file === this.file) return;
    this.file = file;
    this.late_ = undefined;
    if (this.track && TRACKS[file] && isFileTrack(this.track) && !this.track.startsWith(file)) this.music(this.chase ? 'chase' : 'mission');
  }

  /** The alert ladder's rung. */
  setTension(rung: number): void {
    this.tension = rung;
  }

  setMusicSource(near: number | undefined): void {
    this.scene.setParade(near);
  }

  setFolkBand(near: number): void {
    this.scene.setFolk(near);
  }

  folkPresent(): number {
    return this.scene.folkPresent(this.vol.music);
  }

  setWireless(near: number, pan = 0): void {
    this.scene.setWireless(near, pan);
  }

  bandFalter(): void {
    this.scene.bandFalter();
  }

  playsAt(key: 'bandstand' | 'parade' | 'wireless'): boolean {
    return this.scene.playsAt(key);
  }

  /**
   * What scoreWatch.ts has seen: a file's turn ('turn_m4': the music rests, so that the turn is heard), or a place of free
   * flight ('place_castle', ':late' after dark: the section played next is one that suits it, and the suite is the hour's),
   * or the hour itself ('hour', 'hour:late').
   * False if nothing came of it.
   */
  entry(name: string): boolean {
    if (!this.host || this.silent || !isFileTrack(this.track)) return false;
    if (name.startsWith('turn_')) {
      if (this.main && !this.action) this.leave(this.main, 2);
      this.nextAt = Math.max(this.nextAt, this.now + TURN_REST_BARS * this.barNow());
      return true;
    }
    const wish = PLACE_WISH[name];
    if ((!wish && !name.startsWith('hour')) || this.track !== 'free') return false;
    this.wish = wish ?? this.wish;
    const late = name.endsWith(':late');
    if (late && !this.late_ && this.now - this.since > EVENING.after) this.evening = true;
    if (!late) this.evening = false;
    this.late_ = late;
    this.bring();
    return true;
  }

  /** A warning, a lesson or its prompt is on: nothing with a tune until it has gone (the ladder's own trouble aside). */
  giveWay(): void {
    if (this.tension < 1 && !this.chase) this.heldAt = this.now;
  }

  private get held(): boolean {
    return this.now - this.heldAt < HELD_S;
  }

  /** A sting for an effect the game asks for by name, on the next beat. False when there is none, or it cannot be heard: then the engine plays the effect. */
  sting(recipe: string, gainDb = 0): boolean {
    const clip = STING_FOR[recipe];
    // The submarine's klaxon is three of the effect 'alert', louder and lower, and is a klaxon.
    if (!clip || (recipe === 'alert' && gainDb > 0)) return false;
    // The ladder's calls do not wait for a whole beat.
    return this.play(clip, gainDb < 0 && !recipe.startsWith('sting_') ? gainDb / 2 : gainDb, recipe.startsWith('rung') || recipe === 'alert' || recipe === 'tag' ? 0.5 : 1);
  }

  /** One of the papers' figures by its own name, or a grade given ('grade:7'). */
  figure(name: Figure, gainDb = 0): boolean {
    const gap = FIGURE_GAP[name];
    if (gap && this.now - (this.figureAt.get(name) ?? -1e9) < gap) return false;
    const clip = name.startsWith('grade:') ? 'medal' : FIGURES[name as StingName];
    if (!clip || !this.play(clip, gainDb, 1)) return false;
    if (gap) this.figureAt.set(name, this.now);
    return true;
  }

  private play(clip: string, gainDb: number, step: number): boolean {
    if (!this.host || !this.shelf || this.silent || this.pausedNow || !this.shelf.hasClip('stings', clip)) return false;
    // The same again before the last has been heard is the same news.
    if (this.stings.some((s) => s.clip === clip)) return true;
    this.shelf.part('stings', clip, 0);
    this.stings.push({ clip, at: this.nextBeat(this.now + 0.05, step), asked: this.now, gain: gainOf(gainDb), step });
    return true;
  }

  /**
   * The end of an operation: the sting, then the sheet's music. After the last file, a silence first (the river, the
   * ferry gone), then the epilogue. (The engine stops its beds.)
   */
  finish(outcome: 'complete' | 'compromised', missionId: string, carried = false): void {
    const last = missionId === 'm6' && outcome === 'complete';
    this.stopAll(0.5);
    this.track = '';
    this.tension = 0;
    this.chase = false;
    const said = outcome === 'complete' ? 'complete' : 'compromised';
    const sting = !last && this.play(said, 0, 1);
    this.track = last ? 'epilogue' : outcome === 'complete' ? (missionId === 'm9' ? 'results_m9' : 'results') : carried ? 'results_carried' : 'results_lost';
    this.restart(last ? 7 : 4.2);
    // The sheet's music has its first beat on the one after the sting's last bar (`startStings`).
    if (sting) Object.assign(this.stings.at(-1)!, { at: this.now + 0.2, step: 0, then: true });
    this.bring();
  }

  // ------------------------------------------------------------------ what is fetched

  /** The suite of the file now: by its hour, or in free flight by the hour it has got to. */
  private suite(): string {
    if (this.track === 'free' && this.late_ !== undefined) return this.late_ ? 'night' : 'day';
    return this.track === 'm9out' ? 'night' : (TRACKS[this.track]?.piece ?? 'day');
  }

  /** Have brought what the track needs, in the order it will be wanted, and let go what it does not. */
  private bring(): void {
    const s = this.shelf;
    if (!s || !this.track || this.silent) return;
    const want: string[] = [];
    // (Not while the sheet of another file is up and its music on the way: `after` below asks for what that wants.)
    if (isFileTrack(this.track) && !this.after) {
      if (this.track === 'm9out') want.push('action');
      else want.push(pieceOfFile(this.track));
      want.push(this.suite(), 'stings');
      if (this.track === 'free') want.push('places');
      if (ACTION[this.file]) want.push('action');
      want.push('ends');
      if (this.file === 'm6') want.push('epilogue');
    } else if (this.track === 'briefing') want.push('briefing', pieceOfFile(this.file), 'stings', SUITE_OF[this.file] ?? 'day');
    else if (this.track.startsWith('clip:')) want.push(this.track.slice(5).split('/')[0]!);
    else if (TRACKS[this.track]?.piece) want.push(TRACKS[this.track]!.piece!);
    if (this.track === 'title') want.push('stings');
    if (this.track === 'epilogue') want.push('credits');
    if (this.after === 'briefing') want.push('briefing', pieceOfFile(this.file), SUITE_OF[this.file] ?? 'day');
    else if (this.after) want.push(this.after);
    for (const p of LET_GO) if (!want.includes(p) && !this.uses(p)) s.drop(p);
    for (const p of want) s.want(p);
  }

  private uses(piece: string): boolean {
    return [this.main, ...this.old, ...this.rungs].some((l) => l?.piece === piece && !l.gone);
  }

  // ------------------------------------------------------------------ the clock

  /** The engine's clock: decide what plays, and start the parts of the next few seconds. */
  schedule(now: number): void {
    const h = this.host;
    if (!h) return;
    const began = performance.now();
    if (this.after && this.here(this.after)) this.music(this.after);
    const file = isFileTrack(this.track);
    // File 2's band has the floor from when the mission places it (on the board, it is beside the listener).
    const parade = !this.silent && ((file && this.scene.parading) || this.track === 'parade');
    if (parade && this.main) this.leave(this.main, 1);
    this.scene.schedule(now, parade, this.main ? endOf(this.main) : now);
    if (this.shelf && !this.silent) {
      // The score gives way near the bandstand and beside a wireless.
      const near = this.scene.nearest;
      const duck = file ? Math.max(0, 1 - Math.max(FOLK_DUCK * near.folk, RADIO_DUCK * near.radio)) : 1;
      if (Math.abs(duck - this.duckNow) > 0.005) {
        this.duckNow = duck;
        this.out!.gain.setTargetAtTime(gainOf(SCORE_TRIM_DB) * duck, now, 0.15);
      }
      if (this.track && !parade) {
        if (file) this.conduct(now);
        else this.playThrough(now);
      }
      for (const l of [this.main, ...this.old, ...this.rungs]) if (l) this.feed(l, now);
      this.old = this.old.filter((l) => !this.over(l, now));
      this.startStings(now);
    }
    this.longestSliceMs = Math.max(this.longestSliceMs, performance.now() - began);
  }

  /** The theme round and round with its rests; an end once; the credits after the epilogue. */
  private playThrough(now: number): void {
    const [, one, oneClip] = /^clip:(.+)\/(.+)$/.exec(this.track) ?? [];
    const t = one ? { piece: one, clip: oneClip } : TRACKS[this.track];
    if (!t?.piece) return;
    const m = this.main;
    if (m) {
      // The next time round is set up while this one's last part is still to come, so that it is ready on its bar.
      if (m.i < m.c.parts.length) return;
      const end = endOf(m);
      this.old.push(m);
      this.main = undefined;
      this.rounds++;
      if (END_TRACKS.includes(this.track)) {
        if (this.track === 'epilogue') {
          this.track = 'credits';
          this.nextAt = end + REST.credits;
          this.rounds = 0;
          this.bring();
        } else this.onceDone = true;
      } else this.nextAt = one || this.rounds % roundsOf(this.track) ? end : end + REST.title;
    }
    if (this.onceDone || this.nextAt - now > AHEAD_S) return;
    const piece = this.shelf!.piece(t.piece);
    const clip = t.clip ?? Object.keys(piece?.clips ?? {})[0];
    if (clip) this.main = this.line(t.piece, clip, Math.max(this.nextAt, now + 0.05));
    if (this.main && !this.rounds) this.beganAt = this.main.t0;
    if (one) this.ladder(now, this.tension);
  }

  /** A file: its suite, the ladder over it, and the run under fire. */
  private conduct(now: number): void {
    const rung = Math.min(3, Math.max(this.tension, this.chase ? 2 : 0));
    this.runUnderFire(now, rung);
    const m = this.main;
    if (this.action) {
      if (m && m.i >= m.c.parts.length && m.until === undefined) {
        // Round again; File 9's way out has it once through, and after that when the ladder is up.
        if (this.track === 'm9out') this.actionDone = true;
        const next = this.line('action', m.clip, endOf(m));
        this.old.push(m);
        this.main = next;
      }
      return;
    }
    const suite = this.suite();
    const front = !!m && !m.c.plan;
    if (m && !front && this.planOf(suite, m.c) !== m.c.plan) this.leave(m, 2);
    // What is in front (an opening, the evening) goes over the bars left of its phrase; a section's tune, over one.
    if (m && m.until === undefined && (front ? this.held || rung >= 1 : this.held && m.c.tune && rung < 1)) this.leave(m, front ? this.phraseLeft(m) : 1);
    if (this.main && (this.main.i >= this.main.c.parts.length || this.main.until !== undefined) && endOf(this.main) - now < AHEAD_S) {
      const x = this.main;
      if (x.until === undefined) this.nextAt = endOf(x) + (rung ? 0 : restBars(Math.max(1, this.sections), this.dice()) * x.bar);
      this.old.push(x);
      this.main = undefined;
    }
    // Trouble does not wait for the end of a rest: the section comes in on the next bar.
    if (!this.main && rung && this.nextAt > now + this.barNow()) this.nextAt = this.nextBar(now + 0.3);
    if (!this.main && this.nextAt - now <= AHEAD_S && !this.old.some((l) => (!l.c.plan || this.planOf(suite, l.c) !== l.c.plan) && !l.gone && endOf(l) > this.nextAt) && !this.inFront(now, rung)) this.nextSection(now, suite, rung);
    this.ladder(now, rung);
  }

  /** The plan a clip lies over, if the suite has it. */
  private planOf(suite: string, c: Clip): string | undefined {
    return Object.values(this.shelf!.piece(suite)?.clips ?? {}).some((x) => x.plan === c.plan) ? c.plan : undefined;
  }

  /** The bars left of the four it is in, but no fewer than two: from the next bar line. */
  private phraseLeft(m: Line): number {
    const bar = Math.ceil((this.now + 0.05 - m.t0) / m.bar);
    const left = 4 - (bar % 4);
    return left < 2 ? left + 4 : left;
  }

  /** The opening, or the evening, if one is due: it has the floor until it has been played or is no longer news. */
  private inFront(now: number, rung: number): boolean {
    const s = this.shelf!;
    const opening = this.openAt !== undefined;
    if (!opening && !this.evening) return false;
    const [piece, clip] = opening ? [pieceOfFile(this.track), 'open'] : [EVENING.piece, EVENING.clip];
    if (rung || (opening && (this.held || now - this.openAt! > OPENING_NEWS_S))) {
      this.openAt = undefined;
      this.evening = false;
      return false;
    }
    if (this.held) return false;
    const c = s.clip(piece, clip);
    if (!c || !s.has(piece, c.parts[0]!)) return opening;
    this.main = this.line(piece, clip, Math.max(this.nextAt, now + 0.1));
    if (!this.main) return false;
    this.heard.set(`${piece}/${clip}`, this.main.t0);
    if (opening) this.openAt = undefined;
    else this.evening = false;
    return true;
  }

  private nextSection(now: number, suite: string, rung: number): void {
    const p = this.shelf!.piece(suite);
    if (!p) return;
    const all: SectionFacts[] = Object.entries(p.clips)
      .filter(([, c]) => !c.rung)
      .map(([name, c]) => ({ name, tune: !!c.tune, plan: c.plan ?? '' }));
    // With them the file's own section, or the place's where the gull is.
    const more = this.track === 'free' ? this.wish : `${pieceOfFile(this.track)}/own`;
    const [where, which] = more?.includes('/') ? more.split('/') : [];
    const x = where ? this.shelf!.clip(where, which!) : undefined;
    // (Not the first of all: the opening has just said it.)
    if (x && (this.sections || this.track === 'free') && this.planOf(suite, x) && this.shelf!.hasClip(where!, which!)) all.push({ name: more!, tune: !!x.tune, plan: x.plan! });
    // The first section a file opens with is one without a tune: something is about to be said. (Not in a place that has
    // its own: nobody gives orders in free flight.)
    const plain = (this.held || (!this.sections && !all.some((s) => s.name === this.wish))) && !rung;
    const wish = this.track === 'free' ? this.wish : this.heard.has(more!) ? undefined : more;
    const name = chooseSection(all.filter((s) => s.name.includes('/') || this.shelf!.hasClip(suite, s.name)), this.heard, now, { plain, wish, last: this.last, chance: this.dice() });
    if (!name) return;
    const l = this.line(name.includes('/') ? where! : suite, name.includes('/') ? which! : name, Math.max(this.nextAt, now + 0.1));
    if (!l) return;
    if (name === this.wish) this.wish = undefined;
    this.main = l;
    this.sections++;
    this.last = name;
    this.heard.set(name, l.t0);
  }

  /** The rungs of the ladder over the section playing: each up over a bar, and down over two once it has been calm. */
  private ladder(now: number, rung: number): void {
    const m = this.main;
    let want = rung;
    if (rung >= 1) this.calmSince = undefined;
    else if (this.rungs.some((r) => r && !r.gone)) {
      this.calmSince ??= now;
      if (now - this.calmSince < CALM_S) want = this.up;
    }
    this.up = want;
    for (let k = 1; k <= 3; k++) {
      let l = this.rungs[k];
      // The section it lay over has done: it rings out with it, and there is another over the next.
      if (l && (!m || l.t0 !== m.t0 || l.gone)) {
        const over = !m || m.t0 - now < AHEAD_S;
        if (!l.gone && over && (l.i >= l.c.parts.length || l.until !== undefined)) this.old.push(l);
        else if (!l.gone && m) this.stopLine(l, 0.3);
        if (over) l = this.rungs[k] = undefined;
      }
      if (!m) continue;
      if (want >= k && !l) {
        // (The board plays a suite's section by itself, whatever the file.)
        const from = this.shelf!.piece(m.piece)?.clips && Object.values(this.shelf!.piece(m.piece)!.clips).some((c) => c.rung) ? m.piece : this.suite();
        const name = m.c.plan && Object.entries(this.shelf!.piece(from)?.clips ?? {}).find(([, c]) => c.rung === k && c.plan === m.c.plan)?.[0];
        if (!name || !this.shelf!.hasClip(from, name)) continue;
        l = this.line(from, name, m.t0);
        if (!l) continue;
        this.rungs[k] = l;
        l.until = m.until;
        // Already up when the section begins: it begins with it.
        const with_ = m.t0 > now;
        l.out.node.gain.value = 0;
        l.out.to(0, now, now, 0);
        if (with_) l.out.to(1, now, Math.max(now, m.t0 - 0.2), 0.05);
        // Not the parts that are past, nor one that there is no time to join.
        const per = l.c.parts[0]!.bars * l.bar;
        l.i = Math.min(l.c.parts.length - 1, Math.max(0, Math.floor((now + 0.3 - l.t0) / per)));
      }
      if (!l) continue;
      if (want >= k && l.out.goal < 1) l.out.to(1, now, this.nextBar(now + 0.05), UP_BARS * l.bar);
      else if (want < k && l.out.goal > 0) l.out.to(0, now, this.nextBar(now + 0.05), DOWN_BARS * l.bar);
      else if (want < k && now > l.out.done + 0.1) {
        this.stopLine(l, 0.05);
        this.rungs[k] = undefined;
      }
    }
  }

  /** Into the action music at a bar line, and out of it at the end of a phrase. */
  private runUnderFire(now: number, rung: number): void {
    const at = ACTION[this.file];
    const out = this.track === 'm9out';
    const wanted = at !== undefined && (rung >= at || (out && (!this.actionDone || rung >= 1)));
    if (wanted) this.actionCalm = undefined;
    const clip = Object.keys(this.shelf!.piece('action')?.clips ?? {})[0];
    if (!this.action) {
      if (!wanted || !clip || !this.shelf!.has('action', this.shelf!.clip('action', clip)!.parts[1]!)) return;
      const ready = this.shelf!.part('action', clip, 0);
      if (!ready) return;
      const t = this.main ? this.nextBar(now + 0.15) : now + 0.15;
      for (const l of [this.main, ...this.rungs, ...this.old]) if (l && !l.gone) this.cut(l, t);
      this.old.push(...[this.main, ...this.rungs].filter((l): l is Line => !!l));
      this.rungs = [];
      this.main = this.line('action', clip, t);
      this.action = !!this.main;
      return;
    }
    if (wanted || !this.main) return;
    this.actionCalm ??= now;
    if (now - this.actionCalm < CALM_S) return;
    // Out at the end of the four bars it is in, with the figure that says it is over.
    const m = this.main;
    const per = 4 * m.bar;
    const t = m.t0 + Math.ceil((now + 0.4 - m.t0) / per) * per;
    this.cut(m, t);
    this.old.push(m);
    this.main = undefined;
    this.action = false;
    this.actionCalm = undefined;
    if (this.shelf!.hasClip('stings', 'down')) this.stings.push({ clip: 'down', at: t, asked: t, gain: 1, step: 0 });
    this.nextAt = t + 2 * m.bar;
  }

  // ------------------------------------------------------------------ lines

  private line(piece: string, clip: string, t0: number): Line | undefined {
    const p = this.shelf!.piece(piece) as Piece | undefined;
    const c = p?.clips[clip];
    if (!p || !c || !this.shelf!.has(piece, c.parts[0]!)) return undefined;
    const out = new Fader(this.host!.ctx, 1);
    out.node.connect(this.under!.node);
    this.live++;
    return { piece, clip, c, bar: barOf(p, c), beat: beatOf(p, c), t0, i: 0, out, begun: false, sources: new Map() };
  }

  /** Start the parts of a line that are due within the next few seconds. */
  private feed(l: Line, now: number): void {
    const s = this.shelf!;
    while (!l.gone && l.i < l.c.parts.length) {
      const p = l.c.parts[l.i]!;
      let t = l.t0 + p.bar * l.bar;
      if (l.until !== undefined && t >= l.until - 0.01) return;
      if (t - now > (this.late ? AHEAD_SLOW_S : AHEAD_S)) return;
      const r = s.part(l.piece, l.clip, l.i);
      const t1 = t + p.bars * l.bar;
      if (!r) {
        // Not here yet. What has not begun waits a bar; what has is joined when it comes.
        if (!l.begun && l === this.main && t - now < 0.1) l.t0 += l.bar * Math.max(1, Math.ceil((now + 0.1 - t) / l.bar));
        else if (t1 < now + LATE_LEAST_S) l.i++;
        else return;
        continue;
      }
      let from = -p.pre;
      if (t - p.pre < now + 0.01) {
        // (A line's first time is a beat or two off at worst; the ladder's lines are meant to be joined on the way.)
        const beat = l.t0 + Math.ceil((now + 0.06 - l.t0) / l.beat) * l.beat;
        from = beat - t;
        if (l.begun) this.late++;
        if (t1 - beat < LATE_LEAST_S) {
          s.free(l.piece, l.clip, l.i++);
          continue;
        }
        t = beat;
      } else t -= p.pre;
      this.start(l, r.buffer, t, r.mark + p.at + from, l.i, from > 0);
      l.i++;
      l.begun = true;
    }
  }

  private start(l: Line, buffer: AudioBuffer, when: number, offset: number, i: number, ease: boolean): void {
    const ctx = this.host!.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    let into: AudioNode = l.out.node;
    let g: GainNode | undefined;
    if (ease) {
      // Joined on the way: its first hundredths come up from nothing.
      g = ctx.createGain();
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(1, when + 0.02);
      g.connect(into);
      into = g;
      this.live++;
    }
    src.connect(into);
    l.sources.set(src, i);
    this.live++;
    src.onended = () => {
      src.disconnect();
      if (g) {
        g.disconnect();
        this.live--;
      }
      l.sources.delete(src);
      this.live--;
      this.shelf?.free(l.piece, l.clip, i);
      if (l.gone && !l.sources.size) this.unhook(l);
    };
    src.start(when, offset);
    if (l.until !== undefined) src.stop(l.until + 0.1);
  }

  /** Whether an old line has nothing more to say; it is then taken apart. */
  private over(l: Line, now: number): boolean {
    if (l.gone) return true;
    if (now < endOf(l) || l.sources.size) return false;
    l.gone = true;
    this.unhook(l);
    return true;
  }

  private unhook(l: Line): void {
    if (l.piece === '') return;
    l.piece = '';
    l.out.node.disconnect();
    this.live--;
  }

  /** Have a line fade out over `bars` bars from its next bar line; it goes no further. */
  private leave(l: Line, bars: number): void {
    if (l.until !== undefined) return;
    const now = this.now;
    if (l.t0 > now + 0.1) {
      // It had not begun.
      this.stopLine(l, 0.02);
      if (l === this.main) this.main = undefined;
      return;
    }
    const t = l.t0 + Math.ceil((now + 0.05 - l.t0) / l.bar) * l.bar;
    const end = t + bars * l.bar;
    if (end >= endOf(l)) return;
    l.out.to(0, now, t, bars * l.bar);
    l.until = end;
    for (const src of l.sources.keys()) src.stop(end + 0.1);
    this.nextAt = Math.max(this.nextAt, end + restBars(1, this.dice()) * l.bar);
    for (const r of this.rungs) if (r && r.until === undefined) {
      r.until = end;
      r.out.to(0, now, t, bars * l.bar);
      for (const src of r.sources.keys()) src.stop(end + 0.1);
    }
  }

  /** End a line at a bar line, whatever takes over beginning there. */
  private cut(l: Line, t: number): void {
    if (endOf(l) <= t && l.i >= l.c.parts.length) return;
    l.until = t;
    l.out.to(0, this.now, t - 0.005, 0.06);
    for (const src of l.sources.keys()) src.stop(t + 0.1);
  }

  private stopLine(l: Line, fade: number): void {
    if (l.gone) return;
    l.gone = true;
    const now = this.now;
    l.out.to(0, now, now, fade);
    for (const src of l.sources.keys()) src.stop(now + fade + 0.02);
    if (!l.sources.size) this.unhook(l);
    // Parts decoded ahead for it are let go.
    for (let i = l.i; i < l.c.parts.length; i++) this.shelf?.free(l.piece, l.clip, i);
  }

  private stopAll(fade: number): void {
    for (const l of [this.main, ...this.old, ...this.rungs]) if (l) this.stopLine(l, fade);
    this.main = undefined;
    this.old = [];
    this.rungs = [];
    this.stings = [];
    this.action = this.actionDone = false;
    this.calmSince = this.actionCalm = undefined;
  }

  private restart(inS: number): void {
    this.nextAt = this.now + inS;
    this.rounds = 0;
    this.onceDone = false;
    this.sections = 0;
    this.wish = undefined;
    this.openAt = undefined;
    this.evening = false;
    this.since = this.now;
    this.bring();
  }

  // ------------------------------------------------------------------ the beat

  /** Whatever keeps the time now: the line playing, or the last that did. */
  private clock(): Line | undefined {
    const now = this.now;
    if (this.main && this.main.t0 <= now) return this.main;
    return this.old.filter((l) => !l.gone && l.t0 <= now && endOf(l) > now).at(-1) ?? this.main ?? this.old.at(-1);
  }

  private barNow(): number {
    return this.clock()?.bar ?? 2.4;
  }

  /** The first bar line no sooner than `t`. */
  private nextBar(t: number): number {
    const c = this.clock();
    return c ? c.t0 + Math.ceil((t - c.t0) / c.bar - 1e-6) * c.bar : t;
  }

  /** The first beat (or `step` of one) no sooner than `t`; `t` itself if nothing is playing. */
  private nextBeat(t: number, step = 1): number {
    const c = this.clock();
    if (!c || endOf(c) < t || c.t0 > t || !step) return t;
    const b = c.beat * step;
    return c.t0 + Math.ceil((t - c.t0) / b - 1e-6) * b;
  }

  private startStings(now: number): void {
    const s = this.shelf!;
    if (this.stings.length) this.stings = this.stings.filter((x) => {
      if (now - x.asked > STING_NEWS_S) return false;
      const c = s.clip('stings', x.clip);
      const r = c && s.part('stings', x.clip, 0);
      if (!c || !r) return true;
      const p = c.parts[0]!;
      if (x.at < now + 0.01) x.at = this.nextBeat(now + 0.02, x.step);
      if (x.at - now > 0.5) return true;
      const pre = Math.min(p.pre, x.at - now);
      const ctx = this.host!.ctx;
      const g = ctx.createGain();
      g.gain.value = x.gain;
      // Not through what steps back for it.
      g.connect(this.out!);
      const src = ctx.createBufferSource();
      src.buffer = r.buffer;
      src.connect(g);
      this.live += 2;
      src.onended = () => {
        src.disconnect();
        g.disconnect();
        this.live -= 2;
        s.free('stings', x.clip, 0);
      };
      src.start(x.at - pre, r.mark + p.at - pre);
      const long = p.bars * barOf(s.piece('stings')!, c);
      if (x.then) {
        this.nextAt = x.at + long;
        return false;
      }
      this.under!.to(gainOf(STING_DUCK_DB), now, x.at - 0.04 > now ? x.at - 0.04 : now, 0.04);
      this.duckedTill = Math.max(this.duckedTill, x.at + long);
      return false;
    });
    if (this.duckedTill && now > this.duckedTill - 0.1 && !this.stings.length) {
      this.under!.to(1, now, Math.max(now, this.duckedTill), STING_BACK_S);
      this.duckedTill = 0;
    }
  }

  /** Counts for the engine's stats() and the sound board. */
  stats(): MusicStats {
    const now = this.now;
    const say = (k: string, l?: Line) => (l && !l.gone ? [`${k} ${l.piece}/${l.clip} bar ${Math.max(0, Math.floor((now - l.t0) / l.bar)) + 1}`] : []);
    const s = this.shelf;
    return {
      track: this.track,
      playing: [...say('score', this.old.find((l) => !l.gone && !l.c.rung && l.t0 <= now && endOf(l) > now) ?? (this.main && this.main.t0 <= now ? this.main : undefined)), ...this.rungs.flatMap((l, k) => say(`rung ${k}`, l)), ...this.scene.playing()],
      nodes: this.live + this.scene.live,
      bytes: (s?.held ?? 0) + this.scene.heldBytes(),
      peakBytes: (s?.peak ?? 0) + this.scene.peakBytes,
      codedBytes: s?.coded ?? 0,
      format: s?.format ?? 'none',
      longestSliceMs: Math.max(this.longestSliceMs, s?.longestMs ?? 0, this.scene.longestSliceMs),
      longestBarMs: this.scene.longestBarMs,
      late: this.late + this.scene.late,
      recorded: this.scene.recorded,
    };
  }

  dispose(): void {
    this.scene.dispose();
    this.shelf?.dispose();
  }
}
