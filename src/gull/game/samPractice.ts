/**
 * Round "volley" (the owner, 16 December 2026: "Please enable random testing of SAM missiles against gulls"; backlog
 * O-74; docs/1967/sam.md, "Practice firings"): the garrison's two missile batteries (battery.ts) test-fire a practice
 * round now and then, at a gull their guidance radar holds, or, for want of one, at an echo that is no gull at all.
 * One home with the road traffic, the aircraft and the tank: a MoverDriver, deterministic, DOM-free, three.js-free,
 * stepped at 60 Hz, every choice drawn from its own seeded Rng.
 *
 * - **The schedule.** A file's policy (SAM_POLICY) says when the first practice may open and how long between: drawn
 *   from the seed, on a clock that only runs while the mission allows it (`allowed`: in play, not in a file's lessons,
 *   no other warning on the plate). The site nearer the gull does the practising.
 * - **A practice** (`SamRun.state`): the site *watches* (WINDOW_S at most). A gull its radar holds for NOTICE_S is
 *   *tracked*: the warning (the siren, the plate, Mother once a file), the practice launcher comes round and lifts,
 *   and never sooner than TRACK_S after the warning, laid and with its rail's line clear, it fires. With no gull in
 *   the beam it finds an echo over the water after a while and fires at that: the town sees and hears what the battery
 *   is. The round is *away*: unguided through its boost, then steered at its target no faster than it can turn; it
 *   bursts in chalk on whatever it meets (the mission looks: SamPlay.follow), at its echo, or by itself when its
 *   motor is spent, so it never comes down anywhere. Then the smoke, the launcher stowed, and the rail *empty* until a
 *   new round is drawn from stores (RELOAD_S).
 * - **It stands down, and says why** (`standDown`): the gull out of the radar's sight for LOST_S ('lost': behind a roof,
 *   low over the water, or on its feet), inside the minimum range ('near'), over the launcher's lift ('high'), the
 *   rail's line fouled by something drawn ('blocked'), no lock in GIVE_UP_S ('restless'), or a gull at the launcher
 *   itself ('fouled'). A practice stood down is over: the next comes by the schedule.
 * - **What is solid.** The practice launcher's missiles are this driver's movers (a `tilt` mover each, where the
 *   launcher is laid), not the bake's (battery.ts pieceSolids leaves them out): the round that has gone leaves no
 *   solid on its rail. A round in the air is not solid; what it does to a gull is the mission's (SamPlay).
 *
 * - **A battery wakes as a gull goes by** (agent launchers; the owner, 22 December 2026: "I want SAM modules to come
 *   to life as the gull passes - with random test firing"). A site is *asleep*, *waking*, *awake* or *resting*
 *   (`SamRun.wake`). Its radar holding a flying gull inside WAKE_M for WAKE_NOTICE_S wakes it: the guidance radar's
 *   aerial turns to the gull and nods to follow it, the lamp on the control cabin comes on, a klaxon (the mission's), and
 *   every launcher of the site (`SamRun.lays`) comes round and lifts after the gull, each from its own start and a beat
 *   behind it (`SamLay.delay`, `lag`), at the practice launcher's rates, inside its stops and never along a way its rails
 *   would meet anything drawn (`SamLay.free`, worked out by the mission on the real town). Out of sight they hold, and
 *   after SLEEP_AFTER_S they go back to rest one by one. A launcher waits while a gull stands in its revetment
 *   (`SamLay.waits`); a gull on one is carried round with it, as on any mover. A proper waking draws, from the file's
 *   seed, whether this pass is a practice (WAKE_FIRE): it is then begun at once and runs as a scheduled one.
 *
 * The driver has no world to look through: each step the mission tells every site where its radar holds the gull
 * (`target`, for a practice; `seen`, for a waking), whether the rail's line is clear (`clear`), whether a gull is at the
 * practice launcher (`fouled`) and which launchers must wait (`SamLay.waits`).
 */
import { BATTERY_SITES, pieceBase, railAxis, railShape, siteLaunchers, sitePieces, type BatterySite, type LauncherSpec, type Piece } from './battery';
import { Mover, type MoverContext, type MoverDriver } from './movers';
import { Rng } from './rng';
import { shapeFromData } from './scenery';
import type { V3 } from './world';

const rad = (d: number) => (d * Math.PI) / 180;

export type SamSiteId = BatterySite['id'];

/** When a file's practices come: the first, `first` seconds (a range) into play; then one every `every` seconds. */
export interface SamPolicy {
  first: [number, number];
  every: [number, number];
  /** At most this many practices in the file. */
  most: number;
  /** The sites that practise in it. */
  sites: readonly SamSiteId[];
}

/**
 * The files' policies. Free flight has both sites, often. Files 1, 3 and 4 (the files the aircraft and the tank's gun
 * are in) have the park's, twice at most. Files 1 and 3 play beyond its reach (the Boat Float is 400 m and more from
 * its radar), so there it is seen and heard firing at its echo. File 4's way to Sandquay passes it, and the hotel's
 * roof is 340 m from its radar: a gull on that roof or at the berth is under its three degrees, and one that flies
 * high up the river past the park may be tracked (review 7's X-4: a hazard that is met). Its radar never holds a gull
 * that carries a thing of the file (SamPlay.radarSees), so no file's thing is ever shot out of the beak. File 2 has none (the battery is turned out for the parade), File 5
 * none (no practice firing before breakfast), File 6 none (nor after dark, when the forms cannot be read), File 7 none
 * (the Navy's practice has the range).
 */
export const SAM_POLICY: Readonly<Record<string, SamPolicy | undefined>> = {
  free: { first: [60, 140], every: [170, 290], most: 99, sites: ['s125', 's75'] },
  m1: { first: [80, 180], every: [220, 340], most: 2, sites: ['s125'] },
  m3: { first: [80, 180], every: [200, 320], most: 2, sites: ['s125'] },
  m4: { first: [80, 180], every: [200, 320], most: 2, sites: ['s125'] },
};

/** No practice for this long after a file's lessons end, or after the start of a file with none (s). */
export const SAM_QUIET_S: Readonly<Record<string, number>> = { free: 25, m1: 60, m3: 60, m4: 60 };

/**
 * A site's figures, the game's (docs/1967/sam.md says what the record has: a real round flew at three times the speed
 * of sound and could not be fired at anything nearer than several kilometres). How far its radar holds a gull and how
 * near it cannot (m, on the plan); the least angle over its horizon at which it tells a bird from the rooftops (rad);
 * the round's speed after its boost (m/s), how long the boost is (s: unguided), how fast it turns (rad/s) and how long
 * until it destroys itself (s); and the bearings its echoes are found on (deg: over water, or over open ground).
 */
export interface SamFigures {
  reach: number;
  near: number;
  clutter: number;
  speed: number;
  boostS: number;
  turn: number;
  burnS: number;
  arc: readonly [number, number];
}
export const SAM_FIGURES: Readonly<Record<SamSiteId, SamFigures>> = {
  s125: { reach: 360, near: 60, clutter: rad(3), speed: 75, boostS: 0.9, turn: 0.55, burnS: 6.5, arc: [75, 150] },
  s75: { reach: 520, near: 90, clutter: rad(3), speed: 90, boostS: 1.3, turn: 0.4, burnS: 8, arc: [95, 185] },
};

/** Off the rail at this speed (m/s). */
export const LAUNCH_MPS = 14;
/** The launcher's traverse and lift (rad/s), the lift's limits (rad) and how far over the target it is laid (rad). */
export const TRAVERSE_RPS = 0.5;
export const ELEVATE_RPS = 0.3;
export const ELEVATION: readonly [number, number] = [rad(8), rad(58)];
export const LOFT = rad(3);
/** Laid: within this of the line to the target (rad), for HOLD_S. */
export const ALIGN_RAD = 0.04;
export const HOLD_S = 0.6;
/** In the radar's beam this long (s) before it is tracked; never fired on sooner than TRACK_S after the warning. */
export const NOTICE_S = 1.5;
export const TRACK_S = 7;
/** An echo wants less: nobody is waiting to get out of its way. */
export const ECHO_TRACK_S = 5;
/** It gives up: out of the radar's sight, inside the minimum range, over the lift, the rail's line fouled, no lock (s). */
export const LOST_S = 2.5;
export const NEAR_S = 3;
export const OUT_S = 4;
export const BLOCK_S = 4;
export const GIVE_UP_S = 24;
/** A gull at the launcher of a practice that has no target yet: put off after this long (s). */
export const FOULED_S = 3;
/** A practice stays open this long for want of a target (s); with no gull in the beam it finds an echo after this long. */
export const WINDOW_S = 80;
export const ECHO_AFTER_S: readonly [number, number] = [8, 20];
/** After a round: the smoke clears (s); then the launcher is stowed, and a new round is on the rail after RELOAD_S. */
export const SMOKE_S = 3;
export const RELOAD_S = 150;
/** The round bursts at its echo within this (m). */
export const ECHO_BURST_M = 5;

// ------------------------------------------------------------------ (launchers) a battery wakes as a gull goes by

/** A site wakes for a gull its radar holds within this (m, on the plan): the park's is passed by anyone on the river. */
export const WAKE_M: Readonly<Record<SamSiteId, number>> = { s125: 330, s75: 420 };
/** Held this long (s) and it wakes; lost this long (s) once awake and it goes back to rest. */
export const WAKE_NOTICE_S = 0.5;
export const SLEEP_AFTER_S = 5;
/** A waking sounds the klaxon, and may be a practice, only after the site has slept this long (s). */
export const KLAXON_GAP_S = 30;
/** Each launcher starts within this of the waking (s) and lays where the gull was this long ago (s). */
export const WAKE_DELAY_S: readonly [number, number] = [0.15, 1.4];
export const WAKE_LAG_S: readonly [number, number] = [0.3, 0.9];
/** Going back to rest: one launcher after another, about this far apart (s). */
export const STOW_EVERY_S: readonly [number, number] = [0.6, 1.3];
/** The guidance radar's aerial: its traverse and its nod (rad/s), and its nod's stops (rad). */
export const AERIAL_RPS = 1.1;
export const NOD_RPS = 0.7;
export const NOD: readonly [number, number] = [-0.05, 1.2];
/**
 * The files in which a battery wakes (D155). Every file but File 5 (nobody is at the radar before breakfast) and File 6
 * (after dark). A file in SAM_POLICY may also fire as it wakes; the rest only follow, which is harmless.
 */
export const WAKE_FILES: ReadonlySet<string> = new Set(['free', 'm1', 'm2', 'm3', 'm4', 'm7', 'm8']);
/**
 * The chance that a waking is a practice, by file (D154): in free flight about one in two, in Files 1, 3 and 4 one in
 * four (and it counts against the file's `most`, so the files' balance is what it was). A file not named never fires
 * as it wakes.
 */
export const WAKE_FIRE: Readonly<Record<string, number>> = { free: 0.5, m1: 0.25, m3: 0.25, m4: 0.25 };
/** Never a practice by waking within this long of the site's last practice (s), nor before its rail is reloaded. */
export const WAKE_GAP_S = 75;
/** A practice by waking looks for its gull this long (s) and never fires at an echo. */
export const WAKE_WINDOW_S = 10;
/** How much of the gull's way the driver keeps (s), for the launchers' lag. */
const TRAIL_S = 1.5;

export type SamWake = 'asleep' | 'waking' | 'awake' | 'resting';

/**
 * Where a launcher may be laid without its rails meeting anything drawn: for each of `bins` bearings (every 360/bins
 * degrees from north) and each lift of `lifts` (rad, rising), whether its missiles' lines are clear (1) or not (0),
 * `ok[t * lifts.length + e]`. Worked out by the mission on its world (SamPlay.freeTable); none: everywhere is free.
 */
export interface FreeTable {
  bins: number;
  lifts: readonly number[];
  ok: Uint8Array;
}

/** One launcher of a site and how it is laid. */
export interface SamLay {
  /** Its place in the site's ring (`BatterySite.at`), and the piece. */
  readonly index: number;
  readonly piece: Extract<Piece, { kind: 'launcher' }>;
  readonly base: number;
  readonly rest: { traverse: number; elevation: number };
  /** Its lift's stops (rad: LauncherSpec.lift). */
  readonly stops: readonly [number, number];
  /** Its missiles as solids, one a rail. */
  readonly rails: Mover[];
  traverse: number;
  elevation: number;
  prevTraverse: number;
  prevElevation: number;
  /** This waking's start (s after it), lag (s behind the gull) and turn to go back to rest (s after the resting began). */
  delay: number;
  lag: number;
  stowAfter: number;
  /** Which way it is going round (+1 clockwise, −1, 0 not); it keeps to it while that way is free. */
  way: number;
  /** A gull stands in its revetment, not on it: it does not move (the mission says, each step). */
  waits: boolean;
  free: FreeTable | undefined;
}

export type SamState = 'rest' | 'watch' | 'tracking' | 'away' | 'smoke' | 'stow' | 'empty';
export type SamStandDown = 'lost' | 'near' | 'high' | 'blocked' | 'restless' | 'fouled';

/** A round in the air: its nose at the step before and now, its way (unit), and how it is getting on. */
export interface SamRound {
  prev: V3;
  pos: V3;
  dir: V3;
  /** Seconds since it left the rail, and metres flown. */
  tau: number;
  flown: number;
  /** Still steered (after its boost): false once it has gone by its target or the radar has lost it. */
  guided: boolean;
  at: 'gull' | 'echo';
}

/** What a practice says to the mission (Mission.stepMovers passes it to SamPlay). */
export interface SamEvent {
  type: 'sam';
  /**
   * 'window': a practice opens. 'track': the radar has its target and the launcher comes round (the warning).
   * 'fire': the round leaves its rail (`at` its nose, `dir` its way). 'burst': it bursts (`on` what). 'standDown': it
   * gave up without a round (`why`). 'lapse': the practice closed with nothing seen. 'reload': a new round is on the
   * rail. (launchers) 'wake': the site has woken for a gull (`klaxon`: a proper waking, after a sleep; `byWake`: and
   * this pass is a practice). 'stand': it has lost the gull and its launchers go back to rest. 'sleep': all at rest.
   */
  what: 'window' | 'track' | 'fire' | 'burst' | 'standDown' | 'lapse' | 'reload' | 'wake' | 'stand' | 'sleep';
  site: SamSiteId;
  at: V3;
  mover: string;
  /** At an echo that is no gull. */
  echo?: boolean;
  dir?: V3;
  on?: 'solid' | 'water' | 'sky' | 'gull';
  why?: SamStandDown;
  klaxon?: boolean;
  byWake?: boolean;
}

/** One site at practice. */
export interface SamRun {
  readonly site: BatterySite;
  readonly fig: SamFigures;
  readonly launcher: Extract<Piece, { kind: 'launcher' }>;
  /** The launcher's base and the guidance radar's eye (m ODN). */
  readonly base: number;
  readonly eye: V3;
  /** Where the launcher is laid at rest (a compass bearing and a lift, rad). */
  readonly rest: { traverse: number; elevation: number };
  /** Its missiles as solids, one a rail: rail 0 carries the practice round. */
  readonly rails: Mover[];
  state: SamState;
  /** Seconds in this state. */
  t: number;
  /** Where the launcher is laid now and was a step ago (rad). */
  traverse: number;
  elevation: number;
  prevTraverse: number;
  prevElevation: number;
  /** From the mission, each step: where the radar holds the gull, the rail's line clear, a gull at the launcher. */
  target: V3 | undefined;
  clear: boolean;
  fouled: boolean;
  /** What this practice is at, and its echo's place. */
  engaging: 'gull' | 'echo' | undefined;
  echo: V3 | undefined;
  /** The practice round is on its rail. */
  onRail: boolean;
  /** Tracking: seconds since the warning, laid, out of sight, too near, over the lift, the line fouled; held before it. */
  trackT: number;
  laid: number;
  lostT: number;
  nearT: number;
  outT: number;
  blockT: number;
  seenT: number;
  /** When this practice finds its echo (s into it). */
  echoAt: number;
  round: SamRound | undefined;
  /** The movers' clock when its last round left the rail, and where and on what it burst (for the drawing). */
  firedAt: number;
  firedFrom: V3 | undefined;
  /** (launchers) Every launcher of the site, in its ring's order; `lays[site.practice]` is the practice launcher's. */
  readonly lays: SamLay[];
  /** How the site is (asleep, waking, awake, resting), seconds in it, the gull held while waking and lost while awake. */
  wake: SamWake;
  wakeT: number;
  heldT: number;
  goneT: number;
  /** From the mission, each step: where the radar holds the gull for a waking (within WAKE_M), or undefined. */
  seen: V3 | undefined;
  /** The gull's way lately as the radar held it (movers' clock), for the launchers' lag. */
  trail: { t: number; p: V3 }[];
  /** When it last went to sleep and last opened a practice (movers' clock); this practice was opened by a waking. */
  sleptAt: number;
  openedAt: number;
  byWake: boolean;
  /** The guidance radar's aerial: its bearing (rad, compass) and nod (rad, up), now and a step ago, and at rest. */
  aerial: { bearing: number; nod: number; prevBearing: number; prevNod: number; rest: number };
  /** Some launcher of the site moved in this step. */
  moving: boolean;
}

const unit = (e: number, n: number, h: number): V3 => {
  const l = Math.hypot(e, n, h) || 1;
  return { e: e / l, n: n / l, h: h / l };
};

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const stopsOf = (L: LauncherSpec): [number, number] => [rad(L.lift[0]), rad(L.lift[1])];

/** Whether a launcher may stand laid at (traverse, elevation) by its table: the four nodes about the pose all clear. */
export function freeAt(f: FreeTable | undefined, traverse: number, elevation: number): boolean {
  if (!f) return true;
  const step = (2 * Math.PI) / f.bins;
  const u = (((traverse % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / step;
  const t0 = Math.floor(u) % f.bins;
  const t1 = (t0 + (u - Math.floor(u) > 1e-9 ? 1 : 0)) % f.bins;
  const L = f.lifts;
  let e0 = 0;
  while (e0 < L.length - 1 && L[e0 + 1]! <= elevation + 1e-9) e0++;
  const e1 = elevation > L[e0]! + 1e-9 && e0 < L.length - 1 ? e0 + 1 : e0;
  const k = L.length;
  return !!(f.ok[t0 * k + e0] && f.ok[t0 * k + e1] && f.ok[t1 * k + e0] && f.ok[t1 * k + e1]);
}

export class SamPractice implements MoverDriver {
  readonly name = 'sam';
  readonly movers: Mover[];
  readonly runs: SamRun[];
  /** The mission's say-so: a practice may open, and an open one may find its target. */
  allowed = false;
  /** (launchers) The mission's say-so for a waking: a file of WAKE_FILES, in play. */
  following = false;
  /**
   * (launchers) The launchers' ways are checked: a launcher with no table of free lays yet (SamLay.free) does not move
   * to follow. The mission sets it; a driver by itself (the tests) leaves it, and every way is free.
   */
  checked = false;
  /** The file's policy (undefined: no practice firing). */
  policy: SamPolicy | undefined;
  /** (launchers) The chance a waking is a practice in this file (0: never). */
  wakeFire = 0;
  /** The schedule's own clock (s): runs only while `allowed` and no practice is open. The next is due at `nextAt`. */
  clock = 0;
  nextAt = Infinity;
  /** Practices opened this file, and what came of them; (launchers) wakings, and practices opened by them. */
  readonly stats = { windows: 0, tracked: 0, echoes: 0, fired: 0, stoodDown: 0, lapsed: 0, reloads: 0, woke: 0, klaxons: 0, byWake: 0 };
  private rng = new Rng(1);
  /** (launchers) The wakings' own stream (each launcher's start and lag, whether a pass is a practice), apart from the schedule's. */
  private wakeRng = new Rng(2);
  /** What was said outside a step (a burst the mission found), to be passed on in the next. */
  private readonly pending: SamEvent[] = [];
  private placed = false;

  /** `ground`: the ground as drawn (m ODN), which every piece of a battery stands on (battery.ts pieceBase). */
  constructor(ground: (e: number, n: number) => number) {
    this.runs = BATTERY_SITES.map((site): SamRun => {
      const lays = siteLaunchers(site).map((piece, index): SamLay => {
        const base = pieceBase(piece, ground);
        const rest = { traverse: rad(piece.bearing), elevation: rad(piece.spec.elevation) };
        const shape = shapeFromData(railShape(piece.spec));
        const rails: Mover[] = [];
        // The practice launcher's rails keep the names they had (O-74); every other launcher's are named by its place.
        const name = (i: number) => (index === site.practice ? `sam:${site.id}:rail-${i + 1}` : `sam:${site.id}:launcher-${index + 1}:rail-${i + 1}`);
        // A missile has air under it (tag 'roof': seen from underneath as its underside, as the bake's are).
        for (let i = 0; i < piece.spec.rails; i++) rails.push(new Mover({ id: name(i), kind: 'missile', shape, tag: 'roof', sight: false, group: 'battery', tilt: true }));
        return { index, piece, base, rest, stops: stopsOf(piece.spec), rails, traverse: rest.traverse, elevation: rest.elevation, prevTraverse: rest.traverse, prevElevation: rest.elevation, delay: 0, lag: 0.5, stowAfter: 0, way: 0, waits: false, free: undefined };
      });
      const p = lays[site.practice]!;
      const cabin = sitePieces(site).find((q) => q.id === `${site.id}-antenna`)!;
      const eye = { e: cabin.at[0], n: cabin.at[1], h: pieceBase(cabin, ground) + site.eyeH };
      const aim = rad((cabin as { bearing: number }).bearing);
      return {
        site,
        fig: SAM_FIGURES[site.id],
        launcher: p.piece,
        base: p.base,
        eye,
        rest: p.rest,
        rails: p.rails,
        state: 'rest',
        t: 0,
        // The practice launcher's lay is its own lay among the site's (`lays`).
        get traverse() {
          return p.traverse;
        },
        set traverse(v: number) {
          p.traverse = v;
        },
        get elevation() {
          return p.elevation;
        },
        set elevation(v: number) {
          p.elevation = v;
        },
        get prevTraverse() {
          return p.prevTraverse;
        },
        set prevTraverse(v: number) {
          p.prevTraverse = v;
        },
        get prevElevation() {
          return p.prevElevation;
        },
        set prevElevation(v: number) {
          p.prevElevation = v;
        },
        target: undefined,
        clear: true,
        fouled: false,
        engaging: undefined,
        echo: undefined,
        onRail: true,
        trackT: 0,
        laid: 0,
        lostT: 0,
        nearT: 0,
        outT: 0,
        blockT: 0,
        seenT: 0,
        echoAt: Infinity,
        round: undefined,
        firedAt: -Infinity,
        firedFrom: undefined,
        lays,
        wake: 'asleep',
        wakeT: 0,
        heldT: 0,
        goneT: 0,
        seen: undefined,
        trail: [],
        sleptAt: -Infinity,
        openedAt: -Infinity,
        byWake: false,
        aerial: { bearing: aim, nod: 0, prevBearing: aim, prevNod: 0, rest: aim },
        moving: false,
      };
    });
    this.movers = this.runs.flatMap((r) => r.lays.flatMap((l) => l.rails));
    for (const r of this.runs) this.placeRails(r, true);
  }

  /** A new file: its policy (by id) and its seed decide every practice. Every launcher at rest, every rail full. */
  reset(fileId: string, seed: number): void {
    this.policy = SAM_POLICY[fileId];
    this.wakeFire = WAKE_FIRE[fileId] ?? 0;
    this.rng = new Rng(((seed >>> 0) ^ 0x5a3d17c9) >>> 0 || 1);
    this.wakeRng = new Rng(((seed >>> 0) ^ 0x2c1b3a95) >>> 0 || 1);
    this.clock = 0;
    this.pending.length = 0;
    for (const k of Object.keys(this.stats) as (keyof typeof this.stats)[]) this.stats[k] = 0;
    for (const r of this.runs) {
      r.state = 'rest';
      r.t = 0;
      for (const l of r.lays) {
        l.traverse = l.prevTraverse = l.rest.traverse;
        l.elevation = l.prevElevation = l.rest.elevation;
        l.way = 0;
        l.waits = false;
      }
      r.target = undefined;
      r.clear = true;
      r.fouled = false;
      r.engaging = undefined;
      r.echo = undefined;
      r.onRail = true;
      r.round = undefined;
      r.firedAt = -Infinity;
      r.firedFrom = undefined;
      r.wake = 'asleep';
      r.wakeT = r.heldT = r.goneT = 0;
      r.seen = undefined;
      r.trail.length = 0;
      r.sleptAt = r.openedAt = -Infinity;
      r.byWake = false;
      r.aerial.bearing = r.aerial.prevBearing = r.aerial.rest;
      r.aerial.nod = r.aerial.prevNod = 0;
      r.moving = false;
      this.placeRails(r, true);
    }
    this.nextAt = this.policy ? this.rng.range(this.policy.first[0], this.policy.first[1]) : Infinity;
  }

  run(id: SamSiteId): SamRun {
    return this.runs.find((r) => r.site.id === id)!;
  }

  /** A practice is open somewhere (watching, tracking, a round away, or the launcher not yet stowed). */
  get open(): SamRun | undefined {
    return this.runs.find((r) => r.state !== 'rest' && r.state !== 'empty');
  }

  /** Seconds until the next practice opens, on the schedule's clock (Infinity: none to come). */
  get dueIn(): number {
    return this.open ? 0 : this.nextAt - this.clock;
  }

  /** Seconds until a tracked target may be fired on (0: it may, once the launcher is laid). */
  lockIn(r: SamRun): number {
    return r.state === 'tracking' ? Math.max(0, (r.engaging === 'echo' ? ECHO_TRACK_S : TRACK_S) - r.trackT) : 0;
  }

  /** Open a practice at a site now (the schedule does; a waking may; a test may). Nothing happens at a site not at rest. */
  begin(id: SamSiteId, ctx: Pick<MoverContext, 'emit'> & { t?: number }, byWake = false): SamRun | undefined {
    const r = this.run(id);
    if (r.state !== 'rest' || !r.onRail) return undefined;
    r.state = 'watch';
    r.t = 0;
    r.seenT = 0;
    r.blockT = 0;
    r.engaging = undefined;
    r.echo = undefined;
    r.byWake = byWake;
    if (ctx.t !== undefined) r.openedAt = ctx.t;
    r.echoAt = byWake ? Infinity : this.rng.range(ECHO_AFTER_S[0], ECHO_AFTER_S[1]);
    this.stats.windows++;
    if (byWake) this.stats.byWake++;
    ctx.emit(this.says(r, 'window', { byWake }));
    return r;
  }

  private says(r: SamRun, what: SamEvent['what'], more: Partial<SamEvent> = {}): SamEvent {
    const at = more.at ?? { e: r.launcher.at[0], n: r.launcher.at[1], h: r.base + r.launcher.spec.pivotH };
    return { type: 'sam', what, site: r.site.id, mover: r.rails[0]!.id, ...more, at };
  }

  /** The practice is over: the next comes by the schedule. */
  private closed(soon = false): void {
    const pol = this.policy;
    this.nextAt = !pol ? Infinity : soon ? this.clock + this.rng.range(20, 40) : this.clock + this.rng.range(pol.every[0], pol.every[1]);
  }

  step(dt: number, ctx: MoverContext): void {
    for (const ev of this.pending) ctx.emit(ev);
    this.pending.length = 0;
    if (!this.open && this.allowed && this.policy) {
      this.clock += dt;
      if (this.clock >= this.nextAt && this.stats.windows < this.policy.most) {
        // The site nearer the gull does the practising, if its rail is full.
        const g = ctx.gull?.pos;
        const ready = this.policy.sites.map((id) => this.run(id)).filter((r) => r.state === 'rest' && r.onRail && !r.fouled);
        ready.sort((a, b) => (g ? Math.hypot(a.eye.e - g.e, a.eye.n - g.n) - Math.hypot(b.eye.e - g.e, b.eye.n - g.n) : 0));
        if (ready[0]) this.begin(ready[0].site.id, ctx);
        else this.closed(true);
      }
    }
    for (const r of this.runs) {
      for (const l of r.lays) {
        l.prevTraverse = l.traverse;
        l.prevElevation = l.elevation;
      }
      r.aerial.prevBearing = r.aerial.bearing;
      r.aerial.prevNod = r.aerial.nod;
      r.t += dt;
      this.stepWake(r, dt, ctx);
      this.stepRun(r, dt, ctx);
      this.stepLays(r, dt);
      this.stepAerial(r, dt);
      this.placeRails(r, !this.placed);
    }
    this.placed = true;
  }

  // ------------------------------------------------------------------ (launchers) waking and sleeping

  /** The gull as the launcher `lag` seconds behind it sees it: where the radar held it then (or the oldest it kept). */
  private aimFor(r: SamRun, lag: number, now: number): V3 | undefined {
    let at: V3 | undefined;
    for (const x of r.trail) {
      if (x.t <= now - lag || !at) at = x.p;
      else break;
    }
    return at;
  }

  private stepWake(r: SamRun, dt: number, ctx: MoverContext): void {
    r.wakeT += dt;
    const seen = this.following ? r.seen : undefined;
    if (seen) {
      r.trail.push({ t: ctx.t, p: { ...seen } });
      while (r.trail.length > 1 && r.trail[0]!.t < ctx.t - TRAIL_S) r.trail.shift();
    }
    switch (r.wake) {
      case 'asleep':
        if (seen) {
          r.wake = 'waking';
          r.wakeT = 0;
          r.heldT = 0;
        }
        return;
      case 'waking':
        if (!seen) {
          r.wake = 'asleep';
          r.wakeT = 0;
          return;
        }
        r.heldT += dt;
        if (r.heldT >= WAKE_NOTICE_S) this.wakeUp(r, ctx, ctx.t - r.sleptAt >= KLAXON_GAP_S);
        return;
      case 'awake':
        r.goneT = seen ? 0 : r.goneT + dt;
        if (!this.following || r.goneT >= SLEEP_AFTER_S) {
          r.wake = 'resting';
          r.wakeT = 0;
          ctx.emit(this.says(r, 'stand'));
        }
        return;
      case 'resting':
        if (seen) {
          // Back in its sight before it slept: awake again at once, with no klaxon and no draw.
          r.heldT += dt;
          if (r.heldT >= WAKE_NOTICE_S) this.wakeUp(r, ctx, false);
          return;
        }
        r.heldT = 0;
        if (r.lays.every((l) => l.traverse === l.rest.traverse && l.elevation === l.rest.elevation) && r.aerial.bearing === r.aerial.rest && r.aerial.nod === 0) {
          r.wake = 'asleep';
          r.wakeT = 0;
          r.sleptAt = ctx.t;
          r.trail.length = 0;
          ctx.emit(this.says(r, 'sleep'));
        }
        return;
    }
  }

  /** Awake: every launcher its own start, lag and turn to go back; a proper waking may be a practice. */
  private wakeUp(r: SamRun, ctx: MoverContext, klaxon: boolean): void {
    r.wake = 'awake';
    r.wakeT = 0;
    r.goneT = 0;
    r.heldT = 0;
    const order = r.lays.map((l) => l.index);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(this.wakeRng.next() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    let stow = 0;
    for (const k of order) {
      const l = r.lays[k]!;
      l.delay = this.wakeRng.range(WAKE_DELAY_S[0], WAKE_DELAY_S[1]);
      l.lag = this.wakeRng.range(WAKE_LAG_S[0], WAKE_LAG_S[1]);
      l.stowAfter = stow;
      stow += this.wakeRng.range(STOW_EVERY_S[0], STOW_EVERY_S[1]);
    }
    this.stats.woke++;
    let byWake = false;
    if (klaxon) {
      this.stats.klaxons++;
      const pol = this.policy;
      const may = this.allowed && this.wakeFire > 0 && !!pol && pol.sites.includes(r.site.id) && this.stats.windows < pol.most && !this.open && r.state === 'rest' && r.onRail && !r.fouled && ctx.t - r.openedAt >= WAKE_GAP_S;
      if (may && this.wakeRng.next() < this.wakeFire) byWake = true;
    }
    ctx.emit(this.says(r, 'wake', { klaxon, byWake }));
    if (byWake) this.begin(r.site.id, ctx, true);
  }

  /** The launchers by a step: each that the practice does not hold follows the gull, holds, or goes back to rest. */
  private stepLays(r: SamRun, dt: number): void {
    r.moving = false;
    const now = r.trail.length ? r.trail[r.trail.length - 1]!.t : 0;
    for (const l of r.lays) {
      const practice = l.index === r.site.practice;
      // The practice holds its launcher while it tracks, while its round is away and in the smoke after.
      if (practice && (r.state === 'tracking' || r.state === 'away' || r.state === 'smoke' || r.state === 'stow')) {
        if (l.traverse !== l.prevTraverse || l.elevation !== l.prevElevation) r.moving = true;
        continue;
      }
      let to: { traverse: number; elevation: number } | undefined;
      if (r.wake === 'awake') {
        if (r.wakeT >= l.delay) {
          const at = this.aimFor(r, l.lag, now);
          if (at) to = this.layFor(r, at, l);
        }
      } else if (r.wake === 'resting') {
        if (r.wakeT >= l.stowAfter) to = l.rest;
      } else if (r.wake === 'asleep') to = l.rest;
      if (!to || (this.checked && !l.free && to !== l.rest)) continue;
      if (this.slewLay(l, to, dt) && to === l.rest) {
        // Home: exactly at rest, so the solids are where the bake had them.
        l.traverse = l.rest.traverse;
        l.elevation = l.rest.elevation;
      }
      if (l.traverse !== l.prevTraverse || l.elevation !== l.prevElevation) r.moving = true;
    }
  }

  /** The guidance radar's aerial: on the practice's target, or the gull while awake; held while it is lost; home at rest. */
  private stepAerial(r: SamRun, dt: number): void {
    const a = r.aerial;
    const last = r.trail[r.trail.length - 1]?.p;
    const at = r.target ?? (r.wake === 'awake' || r.wake === 'waking' ? (r.seen ? last : undefined) : undefined);
    let tb: number;
    let tn: number;
    if (at) {
      tb = Math.atan2(at.e - r.eye.e, at.n - r.eye.n);
      tn = Math.max(NOD[0], Math.min(NOD[1], Math.atan2(at.h - r.eye.h, Math.hypot(at.e - r.eye.e, at.n - r.eye.n))));
    } else if (r.wake === 'resting' || r.wake === 'asleep') {
      tb = a.rest;
      tn = 0;
    } else return;
    const dB = wrap(tb - a.bearing);
    const dN = tn - a.nod;
    a.bearing += Math.sign(dB) * Math.min(Math.abs(dB), AERIAL_RPS * dt);
    a.nod += Math.sign(dN) * Math.min(Math.abs(dN), NOD_RPS * dt);
    if (Math.abs(dB) <= AERIAL_RPS * dt && Math.abs(dN) <= NOD_RPS * dt) {
      a.bearing = tb;
      a.nod = tn;
    }
  }

  // ------------------------------------------------------------------ a practice

  private stepRun(r: SamRun, dt: number, ctx: MoverContext): void {
    switch (r.state) {
      case 'rest':
        return;
      case 'empty':
        // A new round from stores, when nobody is sitting on the launcher.
        if (r.t >= RELOAD_S && !r.fouled) {
          r.onRail = true;
          r.state = 'rest';
          r.t = 0;
          this.stats.reloads++;
          ctx.emit(this.says(r, 'reload'));
        }
        return;
      case 'watch': {
        if (!this.allowed) {
          // Something else has the air (an aircraft's warning, the file's end): the practice is put off, quietly.
          r.state = 'rest';
          r.t = 0;
          this.stats.lapsed++;
          ctx.emit(this.says(r, 'lapse'));
          this.closed(true);
          return;
        }
        if (r.fouled) {
          // A gull at the launcher itself: nothing is taken up, and after a moment the practice is put off.
          r.seenT = 0;
          r.blockT += dt;
          if (r.blockT >= FOULED_S) return this.standDown(r, 'fouled', ctx);
        } else if (r.target) {
          r.seenT += dt;
          if (r.seenT >= NOTICE_S) return this.track(r, 'gull', ctx);
        } else {
          r.seenT = 0;
          if (r.t >= r.echoAt) {
            r.echo = this.echoPoint(r);
            return this.track(r, 'echo', ctx);
          }
        }
        // (launchers) A practice by waking looks for its gull a short while, and never fires at an echo.
        if (r.t >= (r.byWake ? WAKE_WINDOW_S : WINDOW_S)) {
          r.state = 'rest';
          r.t = 0;
          this.stats.lapsed++;
          ctx.emit(this.says(r, 'lapse'));
          this.closed();
        }
        return;
      }
      case 'tracking': {
        r.trackT += dt;
        if (r.fouled) return this.standDown(r, 'fouled', ctx);
        const at = r.engaging === 'echo' ? r.echo : r.target;
        if (!at) {
          r.laid = 0;
          r.lostT += dt;
          if (r.lostT >= LOST_S) this.standDown(r, 'lost', ctx);
          return;
        }
        r.lostT = 0;
        const far = Math.hypot(at.e - r.eye.e, at.n - r.eye.n);
        r.nearT = far < r.fig.near ? r.nearT + dt : 0;
        if (r.nearT >= NEAR_S) return this.standDown(r, 'near', ctx);
        const to = this.layFor(r, at);
        const there = this.slew(r, to, dt);
        r.outT = to.out ? r.outT + dt : 0;
        if (r.outT >= OUT_S) return this.standDown(r, 'high', ctx);
        r.laid = there && !to.out ? r.laid + dt : 0;
        const locked = this.lockIn(r) <= 0 && r.laid >= HOLD_S && far >= r.fig.near;
        r.blockT = locked && !r.clear ? r.blockT + dt : 0;
        if (r.blockT >= BLOCK_S) return this.standDown(r, 'blocked', ctx);
        if (locked && r.clear) this.fire(r, ctx);
        else if (r.trackT >= GIVE_UP_S) this.standDown(r, 'restless', ctx);
        return;
      }
      case 'away':
        this.fly(r, dt, ctx);
        return;
      case 'smoke':
        if (r.t >= SMOKE_S) {
          r.state = 'stow';
          r.t = 0;
        }
        return;
      case 'stow':
        // (launchers) Awake, the site's launchers are following the gull: this one goes back to following it.
        if (r.wake === 'awake' || this.slew(r, r.rest, dt)) {
          if (r.wake !== 'awake') {
            r.traverse = r.rest.traverse;
            r.elevation = r.rest.elevation;
          }
          r.state = r.onRail ? 'rest' : 'empty';
          r.t = 0;
        }
        return;
    }
  }

  private track(r: SamRun, at: 'gull' | 'echo', ctx: MoverContext): void {
    r.state = 'tracking';
    r.t = 0;
    r.engaging = at;
    r.trackT = r.laid = r.lostT = r.nearT = r.outT = r.blockT = 0;
    if (at === 'gull') this.stats.tracked++;
    else this.stats.echoes++;
    ctx.emit(this.says(r, 'track', { echo: at === 'echo', byWake: r.byWake }));
  }

  private standDown(r: SamRun, why: SamStandDown, ctx: MoverContext): void {
    const echo = r.engaging === 'echo';
    r.state = 'stow';
    r.t = 0;
    r.engaging = undefined;
    this.stats.stoodDown++;
    ctx.emit(this.says(r, 'standDown', { why, echo }));
    this.closed();
  }

  /** An echo for a site: a point over open water or open ground, well up, on a bearing of its arc. */
  private echoPoint(r: SamRun): V3 {
    const f = r.fig;
    const b = rad(this.rng.range(f.arc[0], f.arc[1]));
    const d = f.reach * this.rng.range(0.45, 0.7);
    const up = d * Math.tan(rad(this.rng.range(12, 22)));
    return { e: r.eye.e + Math.sin(b) * d, n: r.eye.n + Math.cos(b) * d, h: r.eye.h + up };
  }

  /** The practice launcher's lay among its site's. */
  practiceLay(r: SamRun): SamLay {
    return r.lays[r.site.practice]!;
  }

  /** The middle of a launcher's trunnions (m ODN), from which it is laid (the practice launcher's unless given). */
  trunnion(r: SamRun, l: SamLay = this.practiceLay(r)): V3 {
    const L = l.piece.spec;
    const b = l.traverse;
    return { e: l.piece.at[0] - Math.sin(b) * L.pivotBack, n: l.piece.at[1] - Math.cos(b) * L.pivotBack, h: l.base + L.pivotH };
  }

  /** How a launcher must be laid for `at`: a bearing and a lift (rad), and whether `at` is over what it can lift to. */
  layFor(r: SamRun, at: V3, l: SamLay = this.practiceLay(r)): { traverse: number; elevation: number; out?: 'high' } {
    const p = this.trunnion(r, l);
    const de = at.e - p.e;
    const dn = at.n - p.n;
    const raw = Math.atan2(at.h - p.h, Math.hypot(de, dn)) + LOFT;
    const elevation = Math.max(l.stops[0], Math.min(l.stops[1], raw));
    return { traverse: Math.atan2(de, dn), elevation, out: raw > l.stops[1] + 0.05 ? 'high' : undefined };
  }

  /** Turn and lift the practice launcher towards `to` by a step: whether it is there. */
  private slew(r: SamRun, to: { traverse: number; elevation: number }, dt: number): boolean {
    return this.slewLay(this.practiceLay(r), to, dt);
  }

  /**
   * Whether a launcher can go from where it is laid by `dT` of traverse and `dE` of lift (rad), the two together at
   * their rates as it does, without passing through a pose its table has fouled.
   */
  private wayFree(l: SamLay, dT: number, dE: number): boolean {
    if (!l.free) return true;
    const T = Math.abs(dT) / TRAVERSE_RPS;
    const E = Math.abs(dE) / ELEVATE_RPS;
    const most = Math.max(T, E);
    const n = Math.max(1, Math.ceil(Math.abs(dT) / rad(2.5)), Math.ceil(Math.abs(dE) / rad(2.5)));
    for (let k = 1; k <= n; k++) {
      const s = (most * k) / n;
      const t = l.traverse + Math.sign(dT) * Math.min(Math.abs(dT), TRAVERSE_RPS * s);
      const e = l.elevation + Math.sign(dE) * Math.min(Math.abs(dE), ELEVATE_RPS * s);
      if (!freeAt(l.free, t, e)) return false;
    }
    return true;
  }

  /**
   * Turn and lift a launcher towards `to` by a step, at its rates and inside its stops, by a way its rails meet nothing
   * drawn: the short way round, or the long way, or (both fouled) lifting only, or not at all. A launcher with a gull
   * standing in its revetment does not move. Whether it is there.
   */
  private slewLay(l: SamLay, to: { traverse: number; elevation: number }, dt: number): boolean {
    const goal = Math.max(l.stops[0], Math.min(l.stops[1], to.elevation));
    const short = wrap(to.traverse - l.traverse);
    const dE = goal - l.elevation;
    const there = Math.abs(short) <= ALIGN_RAD && Math.abs(dE) <= ALIGN_RAD;
    if (l.waits) return there;
    let dT = short;
    if (l.free && dE > 0 && !this.wayFree(l, short, dE) && !this.wayFree(l, short - Math.sign(short || 1) * 2 * Math.PI, dE)) {
      // Lifted no higher than its table lets it at the bearing it wants: the highest free lift between.
      const lifts = l.free.lifts;
      for (let i = lifts.length - 1; i >= 0; i--) {
        const x = lifts[i]!;
        if (x >= goal || x <= l.elevation) continue;
        if (freeAt(l.free, to.traverse, x)) return this.slewLay(l, { traverse: to.traverse, elevation: x }, dt) && false;
      }
    }
    if (l.free) {
      const long = short - Math.sign(short || 1) * 2 * Math.PI;
      // Keep to the way it is going while that is free (no dithering when the gull crosses the far side).
      const tries = l.way && Math.sign(long) === l.way ? [long, short] : [short, long];
      const ok = tries.find((x) => this.wayFree(l, x, dE));
      if (ok !== undefined) dT = ok;
      else if (this.wayFree(l, 0, dE)) dT = 0;
      else {
        // Neither way with the lift as it goes: round at the lift it has, if that is free, and lift after.
        const level = tries.find((x) => this.wayFree(l, x, 0));
        if (level === undefined) return there;
        dT = level;
        l.way = Math.sign(dT);
        l.traverse = wrap(l.traverse + Math.sign(dT) * Math.min(Math.abs(dT), TRAVERSE_RPS * dt));
        return false;
      }
    }
    l.way = Math.abs(dT) > ALIGN_RAD ? Math.sign(dT) : 0;
    l.traverse = wrap(l.traverse + Math.sign(dT) * Math.min(Math.abs(dT), TRAVERSE_RPS * dt));
    l.elevation += Math.sign(dE) * Math.min(Math.abs(dE), ELEVATE_RPS * dt);
    return Math.abs(wrap(to.traverse - l.traverse)) <= ALIGN_RAD && Math.abs(goal - l.elevation) <= ALIGN_RAD;
  }

  /** A rail's missile as a launcher is laid (or as given): its tail, its nose and its way (unit). */
  rail(r: SamRun, rail = 0, traverse?: number, elevation?: number, l: SamLay = this.practiceLay(r)): { tail: V3; nose: V3; over: V3; dir: V3 } {
    const a = railAxis(l.piece.at, l.base, l.piece.spec, ((traverse ?? l.traverse) * 180) / Math.PI, elevation ?? l.elevation, rail);
    return { tail: a.tail, nose: a.nose, over: a.over, dir: unit(a.nose.e - a.tail.e, a.nose.n - a.tail.n, a.nose.h - a.tail.h) };
  }

  /** Put every launcher's rails' solids where it is laid; the practice round's only while it is on its rail. */
  private placeRails(r: SamRun, jump: boolean): void {
    for (const l of r.lays) {
      const moved = jump || l.traverse !== l.prevTraverse || l.elevation !== l.prevElevation;
      const practice = l.index === r.site.practice;
      l.rails.forEach((m, i) => {
        const on = !practice || i > 0 || r.onRail;
        const flip = on !== m.active;
        m.active = on;
        if (!moved && !flip) return;
        // (A mover put back or taken away is placed again, so that the registry files it: movers.ts index.)
        const a = this.rail(r, i, undefined, undefined, l).over;
        if (jump || !moved) m.teleport(a.e, a.n, a.h, l.traverse, l.elevation);
        else m.place(a.e, a.n, a.h, l.traverse, l.elevation);
      });
    }
  }

  private fire(r: SamRun, ctx: MoverContext): void {
    const a = this.rail(r, 0);
    r.round = { prev: { ...a.nose }, pos: { ...a.nose }, dir: { ...a.dir }, tau: 0, flown: 0, guided: true, at: r.engaging ?? 'echo' };
    r.onRail = false;
    r.state = 'away';
    r.t = 0;
    r.firedAt = ctx.t;
    r.firedFrom = { ...a.tail };
    this.stats.fired++;
    ctx.emit(this.says(r, 'fire', { at: { ...a.nose }, dir: { ...a.dir }, echo: r.engaging === 'echo', byWake: r.byWake }));
  }

  /** The round's flight by a step: its boost straight off the rail, then steered at its target as fast as it can turn. */
  private fly(r: SamRun, dt: number, ctx: MoverContext): void {
    const R = r.round;
    if (!R) {
      r.state = 'smoke';
      r.t = 0;
      return;
    }
    const f = r.fig;
    R.tau += dt;
    const v = LAUNCH_MPS + (f.speed - LAUNCH_MPS) * Math.min(1, R.tau / f.boostS);
    const at = R.at === 'echo' ? r.echo : r.target;
    if (R.guided && R.tau >= f.boostS && at) {
      const w = unit(at.e - R.pos.e, at.n - R.pos.n, at.h - R.pos.h);
      const dot = Math.max(-1, Math.min(1, w.e * R.dir.e + w.n * R.dir.n + w.h * R.dir.h));
      // Gone by its target: it cannot come round again.
      if (dot < 0) R.guided = false;
      else {
        const ang = Math.acos(dot);
        const most = f.turn * dt;
        if (ang <= most) R.dir = w;
        else {
          const k = most / ang;
          const s = Math.sin(ang);
          const p = Math.sin((1 - k) * ang) / s;
          const q = Math.sin(k * ang) / s;
          R.dir = unit(R.dir.e * p + w.e * q, R.dir.n * p + w.n * q, R.dir.h * p + w.h * q);
        }
      }
    }
    R.prev = { ...R.pos };
    R.pos = { e: R.pos.e + R.dir.e * v * dt, n: R.pos.n + R.dir.n * v * dt, h: R.pos.h + R.dir.h * v * dt };
    R.flown += v * dt;
    if (R.at === 'echo' && r.echo) {
      // At its echo: the nearest it came to it in this step.
      const k = Math.max(0, Math.min(v * dt, (r.echo.e - R.prev.e) * R.dir.e + (r.echo.n - R.prev.n) * R.dir.n + (r.echo.h - R.prev.h) * R.dir.h));
      const c = { e: R.prev.e + R.dir.e * k, n: R.prev.n + R.dir.n * k, h: R.prev.h + R.dir.h * k };
      if (Math.hypot(c.e - r.echo.e, c.n - r.echo.n, c.h - r.echo.h) <= ECHO_BURST_M) return this.burst(r, c, 'sky', ctx);
    }
    // Its motor spent: it destroys itself where it is, in chalk, and comes down nowhere.
    if (R.tau >= f.burnS) this.burst(r, R.pos, 'sky', ctx);
  }

  /** The round bursts at `at` on something (the mission found it), or of itself: its flight is over. */
  burst(r: SamRun, at: V3, on: NonNullable<SamEvent['on']>, ctx?: Pick<MoverContext, 'emit'>): void {
    const R = r.round;
    if (!R) return;
    r.round = undefined;
    r.state = 'smoke';
    r.t = 0;
    r.engaging = undefined;
    const ev = this.says(r, 'burst', { at: { ...at }, on, dir: { ...R.dir }, echo: R.at === 'echo' });
    if (ctx) ctx.emit(ev);
    else this.pending.push(ev);
    this.closed();
  }

  /** The radar has lost the round's target for good: it flies on as it is going. */
  loseGuidance(r: SamRun): void {
    if (r.round) r.round.guided = false;
  }
}
