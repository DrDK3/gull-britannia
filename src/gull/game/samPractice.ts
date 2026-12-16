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
 * The driver has no world to look through: each step the mission tells every site where its radar holds the gull
 * (`target`), whether the rail's line is clear (`clear`) and whether a gull is at the launcher (`fouled`).
 */
import { BATTERY_SITES, pieceBase, practiceLauncher, railAxis, railShape, sitePieces, type BatterySite, type Piece } from './battery';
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
   * rail.
   */
  what: 'window' | 'track' | 'fire' | 'burst' | 'standDown' | 'lapse' | 'reload';
  site: SamSiteId;
  at: V3;
  mover: string;
  /** At an echo that is no gull. */
  echo?: boolean;
  dir?: V3;
  on?: 'solid' | 'water' | 'sky' | 'gull';
  why?: SamStandDown;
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
}

const unit = (e: number, n: number, h: number): V3 => {
  const l = Math.hypot(e, n, h) || 1;
  return { e: e / l, n: n / l, h: h / l };
};

export class SamPractice implements MoverDriver {
  readonly name = 'sam';
  readonly movers: Mover[];
  readonly runs: SamRun[];
  /** The mission's say-so: a practice may open, and an open one may find its target. */
  allowed = false;
  /** The file's policy (undefined: no practice firing). */
  policy: SamPolicy | undefined;
  /** The schedule's own clock (s): runs only while `allowed` and no practice is open. The next is due at `nextAt`. */
  clock = 0;
  nextAt = Infinity;
  /** Practices opened this file, and what came of them. */
  readonly stats = { windows: 0, tracked: 0, echoes: 0, fired: 0, stoodDown: 0, lapsed: 0, reloads: 0 };
  private rng = new Rng(1);
  /** What was said outside a step (a burst the mission found), to be passed on in the next. */
  private readonly pending: SamEvent[] = [];
  private placed = false;

  /** `ground`: the ground as drawn (m ODN), which every piece of a battery stands on (battery.ts pieceBase). */
  constructor(ground: (e: number, n: number) => number) {
    this.runs = BATTERY_SITES.map((site): SamRun => {
      const launcher = practiceLauncher(site);
      const base = pieceBase(launcher, ground);
      const cabin = sitePieces(site).find((p) => p.id === `${site.id}-antenna`)!;
      const eye = { e: cabin.at[0], n: cabin.at[1], h: pieceBase(cabin, ground) + site.eyeH };
      const rest = { traverse: rad(launcher.bearing), elevation: rad(launcher.spec.elevation) };
      const shape = shapeFromData(railShape(launcher.spec));
      const rails: Mover[] = [];
      // A missile has air under it (tag 'roof': seen from underneath as its underside, as the bake's are).
      for (let i = 0; i < launcher.spec.rails; i++) rails.push(new Mover({ id: `sam:${site.id}:rail-${i + 1}`, kind: 'missile', shape, tag: 'roof', sight: false, group: 'battery', tilt: true }));
      return {
        site,
        fig: SAM_FIGURES[site.id],
        launcher,
        base,
        eye,
        rest,
        rails,
        state: 'rest',
        t: 0,
        traverse: rest.traverse,
        elevation: rest.elevation,
        prevTraverse: rest.traverse,
        prevElevation: rest.elevation,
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
      };
    });
    this.movers = this.runs.flatMap((r) => r.rails);
    for (const r of this.runs) this.placeRails(r, true);
  }

  /** A new file: its policy (by id) and its seed decide every practice. Every launcher at rest, every rail full. */
  reset(fileId: string, seed: number): void {
    this.policy = SAM_POLICY[fileId];
    this.rng = new Rng(((seed >>> 0) ^ 0x5a3d17c9) >>> 0 || 1);
    this.clock = 0;
    this.pending.length = 0;
    for (const k of Object.keys(this.stats) as (keyof typeof this.stats)[]) this.stats[k] = 0;
    for (const r of this.runs) {
      r.state = 'rest';
      r.t = 0;
      r.traverse = r.prevTraverse = r.rest.traverse;
      r.elevation = r.prevElevation = r.rest.elevation;
      r.target = undefined;
      r.clear = true;
      r.fouled = false;
      r.engaging = undefined;
      r.echo = undefined;
      r.onRail = true;
      r.round = undefined;
      r.firedAt = -Infinity;
      r.firedFrom = undefined;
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

  /** Open a practice at a site now (the schedule does; a test may). Nothing happens at a site that is not at rest. */
  begin(id: SamSiteId, ctx: Pick<MoverContext, 'emit'>): SamRun | undefined {
    const r = this.run(id);
    if (r.state !== 'rest' || !r.onRail) return undefined;
    r.state = 'watch';
    r.t = 0;
    r.seenT = 0;
    r.blockT = 0;
    r.engaging = undefined;
    r.echo = undefined;
    r.echoAt = this.rng.range(ECHO_AFTER_S[0], ECHO_AFTER_S[1]);
    this.stats.windows++;
    ctx.emit(this.says(r, 'window'));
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
      r.prevTraverse = r.traverse;
      r.prevElevation = r.elevation;
      r.t += dt;
      this.stepRun(r, dt, ctx);
      this.placeRails(r, !this.placed);
    }
    this.placed = true;
  }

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
        if (r.t >= WINDOW_S) {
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
        if (this.slew(r, r.rest, dt)) {
          r.traverse = r.rest.traverse;
          r.elevation = r.rest.elevation;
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
    ctx.emit(this.says(r, 'track', { echo: at === 'echo' }));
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

  /** The middle of the launcher's trunnions (m ODN), from which it is laid. */
  trunnion(r: SamRun): V3 {
    const L = r.launcher.spec;
    const b = r.traverse;
    return { e: r.launcher.at[0] - Math.sin(b) * L.pivotBack, n: r.launcher.at[1] - Math.cos(b) * L.pivotBack, h: r.base + L.pivotH };
  }

  /** How the launcher must be laid for `at`: a bearing and a lift (rad), and whether `at` is over what it can lift to. */
  layFor(r: SamRun, at: V3): { traverse: number; elevation: number; out?: 'high' } {
    const p = this.trunnion(r);
    const de = at.e - p.e;
    const dn = at.n - p.n;
    const raw = Math.atan2(at.h - p.h, Math.hypot(de, dn)) + LOFT;
    const elevation = Math.max(ELEVATION[0], Math.min(ELEVATION[1], raw));
    return { traverse: Math.atan2(de, dn), elevation, out: raw > ELEVATION[1] + 0.05 ? 'high' : undefined };
  }

  /** Turn and lift the launcher towards `to` by a step: whether it is there. */
  private slew(r: SamRun, to: { traverse: number; elevation: number }, dt: number): boolean {
    const dT = Math.atan2(Math.sin(to.traverse - r.traverse), Math.cos(to.traverse - r.traverse));
    const dE = to.elevation - r.elevation;
    r.traverse += Math.sign(dT) * Math.min(Math.abs(dT), TRAVERSE_RPS * dt);
    r.elevation += Math.sign(dE) * Math.min(Math.abs(dE), ELEVATE_RPS * dt);
    return Math.abs(dT) <= ALIGN_RAD && Math.abs(dE) <= ALIGN_RAD;
  }

  /** A rail's missile as the launcher is laid (or as given): its tail, its nose and its way (unit). */
  rail(r: SamRun, rail = 0, traverse = r.traverse, elevation = r.elevation): { tail: V3; nose: V3; over: V3; dir: V3 } {
    const a = railAxis(r.launcher.at, r.base, r.launcher.spec, (traverse * 180) / Math.PI, elevation, rail);
    return { tail: a.tail, nose: a.nose, over: a.over, dir: unit(a.nose.e - a.tail.e, a.nose.n - a.tail.n, a.nose.h - a.tail.h) };
  }

  /** Put the rails' solids where the launcher is laid; the practice round's only while it is on its rail. */
  private placeRails(r: SamRun, jump: boolean): void {
    const moved = jump || r.traverse !== r.prevTraverse || r.elevation !== r.prevElevation;
    r.rails.forEach((m, i) => {
      const on = i > 0 || r.onRail;
      const flip = on !== m.active;
      m.active = on;
      if (!moved && !flip) return;
      // (A mover put back or taken away is placed again, so that the registry files it: movers.ts index.)
      const a = this.rail(r, i).over;
      if (jump || !moved) m.teleport(a.e, a.n, a.h, r.traverse, r.elevation);
      else m.place(a.e, a.n, a.h, r.traverse, r.elevation);
    });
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
    ctx.emit(this.says(r, 'fire', { at: { ...a.nose }, dir: { ...a.dir }, echo: r.engaging === 'echo' }));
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
