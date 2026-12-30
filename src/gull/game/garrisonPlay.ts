/**
 * Round "garrison": what the garrison's tank does about the gull, carried out by the mission (the driver,
 * tankPatrol.ts, decides; this does it). DOM-free and deterministic.
 *
 * - **Seen**: the first time the tank is near the gull (the driver's 'seen', SEEN_M) and in the player's view (in front
 *   of the gull within VIEW_HALF, or within NEAR_M whichever way it faces, and nothing in the way), it is seen
 *   (`stats.seen`); Mother speaks once a file, after the lessons, into a quiet radio (Mission.radioQuiet), while it is
 *   in view or was within SEEN_FRESH_S (U-6). Everything else is the garrison's paperwork.
 * - **A whistle**: the commander blows his whistle at a gull standing in the road. It is only a whistle.
 * - **A shoo**: a gull riding it for a few seconds is waved off it (Gull.shove), never hurt.
 * - **A report**: the commander writes it down. A toast with the form's number; nothing else comes of it.
 * - **A splat**: the gull's droppings on the tank are an incident with a form number.
 * - **The gun** (owner, 14 Dec 2026: "Please have tanks attempt to fire at gulls if they are seen."). THE RULE, as a
 *   player can say it: **when its gun comes round to you, get out of its sight, or keep moving across it.** The
 *   commander sees a gull within GUN_SEES_M that is up off the street (GUN_OVER_M over the road: he does not fire along
 *   a pavement) with nothing between them, for GUN_NOTICE_S; the driver then halts and lays the gun (tankPatrol.ts) on
 *   where the gull was AIM_LAG_S ago, and this says so: his whistle, a cue on the HUD's watch plate, Mother once a
 *   file. Never sooner than LAY_MIN_S after that it fires one practice round, chalk. The round goes where the gun
 *   points until it meets something (`shots`, for the drawing: the flash, the smoke, a puff of chalk or a splash). A
 *   gull within CHALKED_M of its way is chalked: tumbled, what it carries dropped, its breath gone, and one incident
 *   on the alert ladder that stops short of the top, as an aircraft's strike does; within WHIZZ_M it is shoved aside
 *   and no more; further off it is a bang and a form. Never a death, never the end of a file. A gull behind a roof,
 *   over the gun's elevation, too near for it to bear, on the tank itself, or simply not where it was half a second
 *   ago is not hit: a gull that flies across the gun is missed, and one that sits still or flies straight down the
 *   barrel is not. Only in the files the jets fly in (GUN_POLICY), never in a file's lessons, not for GUN_QUIET_S
 *   after them, and not while an aircraft's warning is on the plate. Where the street is too narrow for the gun to
 *   come round (`sweepClear`), he whistles instead.
 * - **File 1's ranging shot** (agent pushback, D163): the one hazard of the first file, and it cannot cost the player
 *   anything. With the dispatch in the beak and the gull on its way home up the Embankment, the tank comes out of Duke
 *   Street's foot ahead of it, halts and lays its gun, with the whole warning; the round goes wide by rule (`ranging`:
 *   the first round of File 1, whoever it is fired at): a shove and a remark, never a tumble, never the beak emptied,
 *   no rung. After it the gun is as live as in free flight. (Left to its own timetable the tank is near a stranger only
 *   during the lessons, and laid on nobody in sixty starts.)
 */
import { ALERT_TOP, AlertLevel, HEAT } from './alert';
import { Mode } from './gull';
import type { Mission } from './mission';
import { isAlive, type GarrisonEvent } from './movers';
import { COMMON_REMARKS, fill } from './story';
import { BARREL_M, ELEVATE_RPS, TRAVERSE_RPS, type TankPatrol } from './tankPatrol';
import { v3, type ScenerySolid, type V3 } from './world';

/**
 * (pushback, D163) File 1's ranging shot. The tank begins a round again `lead` m short of its turn, when the gull is
 * `unseenM` or more from both places and sees neither; it stands `waitAt` m short of the turn, behind the houses, until
 * the gull is within `rollM` of the street's foot, then comes out to `mouthAt` m short of it, where its commander looks
 * down the Embankment; it lays on the gull from `layM`, once the player is looking its way, and `wideM` to the river's
 * side of it. Nobody comes by: it goes on its way after `patience` s.
 */
export const RANGING = { lead: 50, waitAt: 20, mouthAt: 6, unseenM: 150, farM: 300, rollM: 260, layM: 130, wideM: 4, patience: 90, remarkS: 6 } as const;
/** The file whose first round goes wide by rule. */
const RANGING_FILE = 'm1';

/** The tank's number, painted on its turret (src/render/period/vehicles.ts). */
export const TANK_NUMBER = '217';
/** The garrison's form for a gull on a vehicle of the garrison, and for what a gull left on one. */
export const FORM_RIDE = 'Form 36-T';
export const FORM_SPLAT = 'Form 36-T(b)';
/** And for a round fired at one. */
export const FORM_SHOT = 'Form 36-T(c)';
/** (owner, 14 Dec 2026) The files in which the commander may call on his gun: the files the jets fly in (JET_POLICY). */
export const GUN_POLICY: Readonly<Record<string, boolean>> = { free: true, m1: true, m3: true, m4: true };
/** No gunnery for this long after a file's lessons end, or after the start of a file with none (s). */
export const GUN_QUIET_S: Readonly<Record<string, number>> = { free: 20, m1: 60, m3: 60, m4: 60 };
/** How far the commander sees a gull (m, on the plan); nearer than GUN_NEAR_M the gun cannot bear and he does not try. */
export const GUN_SEES_M = 80;
export const GUN_NEAR_M = 14;
/** He fires only at a gull this far over the road his tank stands on (m): over heads, never along a pavement. */
export const GUN_OVER_M = 3;
/** In his sight this long (s) before he calls on the gun. */
export const GUN_NOTICE_S = 1.2;
/** The gun is laid on where the gull was this long ago (s): a gull that keeps moving across it is missed. */
export const AIM_LAG_S = 0.5;
/** Within this of the round's way (m) the gull is chalked; within WHIZZ_M it is shoved aside by its passing. */
export const CHALKED_M = 1.6;
export const WHIZZ_M = 7;
/** How far the round is followed (m), and how fast it goes (m/s: the sound of where it lands comes after). */
export const SHOT_REACH_M = 400;
const SHELL_MPS = 300;
/** The gull's tumble from a round (m/s), and the shove of one that passes close. */
const CHALK_KNOCK = 8;
const WHIZZ_PUSH = 3.5;
/** A shot is kept for the drawing this long (s). */
export const SHOT_SHOWN_S = 5;
/** His sight is tried once in this many steps (a line through the town's grids: not every step). */
const SIGHT_EVERY = 6;
/** He blows his whistle at a gull he cannot bring the gun round to, this often at most (s). */
const BLOCKED_WHISTLE_S = 14;

/** A round fired, for the drawing: when (mission s), from the muzzle to where it met something, and what that was. */
export interface Shot {
  t: number;
  from: V3;
  to: V3;
  dir: V3;
  /** What it met: something solid (a wall, a roof, the ground), the water, or nothing within SHOT_REACH_M. */
  on: 'solid' | 'water' | 'sky';
  /** How long it took to get there (s). */
  flight: number;
}
/** (U-6) The files whose first round of the tank begins by the station, soon after the start (TankPatrol.reset `early`). */
export const TANK_EARLY: Readonly<Record<string, boolean>> = { m1: true, free: true };
/** In the player's view: within this of the way the gull faces (rad), and this near (m). */
export const VIEW_HALF = (65 * Math.PI) / 180;
export const VIEW_M = 110;
/** This near (m) it is met whichever way the gull faces: it is loud, and beside the player. */
export const NEAR_M = 25;
/** Mother may still speak of it this long after it was last in view (s): a radio that falls quiet late keeps the line. */
export const SEEN_FRESH_S = 45;

export class GarrisonPlay {
  readonly stats = { seen: 0, whistles: 0, shooed: 0, reports: 0, splats: 0, lays: 0, shots: 0, chalked: 0, near: 0, wide: 0, stoodDown: 0, blocked: 0 };
  /** The rounds fired lately (SHOT_SHOWN_S), for the drawing. */
  readonly shots: Shot[] = [];
  /** Where the gull has been over the last AIM_LAG_S (mission s and place), oldest first. */
  private readonly trail: { t: number; p: V3 }[] = [];
  /** The commander has the gull in his sight (as last tried), for how long (s), and whether the gun can come round. */
  private sees = false;
  private sawT = 0;
  private clear = true;
  private sightIn = 0;
  private lessonsOverAt: number | undefined;
  private blockedAt = -Infinity;
  /** The driver has said it is near: from now on it is looked for in the player's view. When it was first in view (s). */
  private near = false;
  seenAt: number | undefined;
  /** When it was last in view (s), and whether the gull has yet left the ground. */
  private lastSeenAt: number | undefined;
  private flown = false;
  /** (seventh, X-10) The introduction was said for the first lay, and the lay waits until it is read (mission s). */
  private introUntil = 0;

  /** (pushback, D163) File 1's ranging shot: how far the beat has got, and since when (mission s). */
  beat: 'none' | 'asked' | 'waiting' | 'out' | 'laying' | 'done' = 'none';
  private beatAt = 0;
  private lookAgainAt = 0;
  private beatOver = false;

  constructor(private readonly m: Mission) {}

  /** (pushback) The next round is wide by rule: File 1's first (not in its second sitting: the tank has its range). */
  get ranging(): boolean {
    return this.m.id === RANGING_FILE && this.m.sitting !== 2 && this.stats.shots === 0;
  }

  /** (pushback) The gun is being laid, or File 1's tank has come out to lay it: no aircraft's pass begins meanwhile. */
  busy(): boolean {
    return this.driver?.gun.state === 'laying' || this.beat === 'waiting' || this.beat === 'out' || this.beat === 'laying';
  }

  /** (pushback, D163) The file would have its ranging shot now (File 1, as the dispatch is taken). Once a file. */
  callForRange(): void {
    // handoff: (sitting, D174) A second sitting has the beat as well, with a round that is laid and not wide.
    if (this.beat !== 'none' || this.m.id !== RANGING_FILE || this.stats.shots !== 0 || !this.driver) return;
    this.beat = 'asked';
    this.beatAt = this.m.elapsed;
  }

  /** (pushback) The file wants it no more (the dispatch is delivered): the tank goes on its way. */
  dropRange(): void {
    this.beatOver = true;
    if (this.beat === 'none' || this.beat === 'done' || this.beat === 'laying') return;
    this.beat = 'done';
    if (this.driver) this.driver.holdAt = undefined;
  }

  /** (pushback, D163) The beat's own step: what the tank is told, and whether the gun may be called on for it now. */
  private stepRange(d: TankPatrol): boolean {
    const m = this.m;
    const g = m.gull;
    const foot = d.shortOfTurn(RANGING.mouthAt);
    const away = (p: V3) => Math.hypot(p.e - g.pos.e, p.n - g.pos.n);
    if (!foot || m.elapsed - this.beatAt > RANGING.patience) {
      this.dropRange();
      return false;
    }
    if (this.beat === 'asked') {
      if (m.elapsed < this.lookAgainAt) return false;
      this.lookAgainAt = m.elapsed + 0.5;
      const from = d.shortOfTurn(RANGING.lead)!.at;
      const unseen = (p: V3) => away(p) > RANGING.farM || (away(p) > RANGING.unseenM && !m.world.lineOfSight(g.eye(), { e: p.e, n: p.n, h: p.h + 2.6 }));
      if (!unseen(from) || (d.tank.active && !unseen(d.tank.pose)) || !d.roundAgain(RANGING.lead)) return false;
      d.holdAt = d.shortOfTurn(RANGING.waitAt)!.s;
      this.beat = 'waiting';
      this.beatAt = m.elapsed;
      return false;
    }
    if (this.beat === 'waiting') {
      if (away(foot.at) > RANGING.rollM) return false;
      d.holdAt = foot.s;
      this.beat = 'out';
      this.beatAt = m.elapsed;
      // A tank the player has not been told of (its first round missed: 3 of 20 starts) is introduced as it comes out:
      // told only when the gun was called for, the lay was lost in the reading.
      if (!m.hasSaid('garrison_seen')) this.introUntil = m.elapsed + m.sayLineNow('garrison_seen', 'common.garrison_tank');
      return false;
    }
    const p = d.tank.pose;
    const off = Math.atan2(p.e - g.pos.e, p.n - g.pos.n) - g.yaw;
    return d.held === 'orders' && away(p) <= RANGING.layM && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < VIEW_HALF;
  }

  /** Where the gun is laid: where the gull was AIM_LAG_S ago, or, for a ranging shot, RANGING.wideM to the river's side of it. */
  private aim(d: TankPatrol): V3 {
    const at = this.trail[0]!.p;
    if (!this.ranging) return at;
    const p = d.tank.pose;
    const de = at.e - p.e;
    const dn = at.n - p.n;
    const l = Math.hypot(de, dn) || 1;
    const side = dn < 0 ? -1 : 1;
    return v3(at.e + (side * dn * RANGING.wideM) / l, at.n - (side * de * RANGING.wideM) / l, at.h + 1);
  }

  /**
   * The tank may set out now: in play, and not in a file's lessons. (The lead) Where the first round is brought forward
   * (TankPatrol.early) it sets out as the gull first leaves the ground, lessons or no: it crosses the end of the street
   * while the player learns to land, which is the premise in one picture. Nothing is said of it during a lesson (step).
   */
  allowed(): boolean {
    const m = this.m;
    if (!m.running) return false;
    if (!m.inLessons()) return true;
    return this.flown && !!this.driver?.early;
  }

  /** Whether the tank is in the player's view: out, near, in front of the gull (or beside it), and nothing in the way. */
  inView(): boolean {
    const d = this.driver;
    if (!d || !d.tank.active || d.tank.hidden) return false;
    const g = this.m.gull;
    const p = d.tank.pose;
    const de = p.e - g.pos.e;
    const dn = p.n - g.pos.n;
    const far = Math.hypot(de, dn);
    if (far > VIEW_M) return false;
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(de, dn) - g.yaw), Math.cos(Math.atan2(de, dn) - g.yaw)));
    if (far > NEAR_M && off > VIEW_HALF) return false;
    const eye = g.eye();
    return this.m.world.lineOfSight(eye, { e: p.e, n: p.n, h: p.h + 2.2 }) || this.m.world.lineOfSight(eye, { e: p.e, n: p.n, h: p.h + 3.2 });
  }

  // ------------------------------------------------------------------ the gun

  /** May the commander call on his gun now? In a file that has gunnery, in play, after its lessons and a quiet spell. */
  gunAllowed(beat = false): boolean {
    const m = this.m;
    if (!m.running || m.completed || m.finished || !GUN_POLICY[m.id] || m.inLessons()) return false;
    if (!beat && (this.lessonsOverAt === undefined || m.elapsed - this.lessonsOverAt < (GUN_QUIET_S[m.id] ?? 60))) return false;
    // One thing at a time on the watch plate: an aircraft's warning comes first.
    // (O-74) Nor while a battery's radar has the gull: one warning at a time.
    return !m.jets.cue() && !m.helis.cue() && !m.sam.cue();
  }

  /** The commander's eye: over his helmet in the cupola (the tank's own frame: src/render/period/vehicles.ts). */
  private commanderEye(d: TankPatrol): V3 {
    const p = d.tank.pose;
    const x = 0.42;
    const z = -0.275;
    return { e: p.e + x * Math.cos(p.heading) - z * Math.sin(p.heading), n: p.n - x * Math.sin(p.heading) - z * Math.cos(p.heading), h: p.h + 3.35 };
  }

  /** Whether he has the gull in his sight: in range, up off the street, not aboard, and nothing in the way. */
  private commanderSees(d: TankPatrol, within = GUN_SEES_M): boolean {
    const g = this.m.gull;
    if (g.mode === Mode.Tumble || d.ridden) return false;
    const ring = d.ringAt();
    const far = Math.hypot(g.pos.e - ring.e, g.pos.n - ring.n);
    if (far > within || far < GUN_NEAR_M) return false;
    if (g.pos.h < ring.h + GUN_OVER_M) return false;
    return this.m.world.lineOfSight(this.commanderEye(d), { e: g.pos.e, n: g.pos.n, h: g.pos.h + 0.15 });
  }

  /** What a round, or the gun's barrel, passes as if it were not there: the tank itself and the town's people. */
  private through(d: TankPatrol): (s: ScenerySolid) => boolean {
    return (s) => s.mover === d.tank || s.mover === d.gunMover || isAlive(s);
  }

  /**
   * Whether the gun can come round to lay on `at` without its barrel meeting a wall, a lamp or a roof on the way: the
   * barrel's line at each 9° or so of the way round, at the elevation it will have by then.
   */
  private sweepClear(d: TankPatrol, at: V3): boolean {
    const to = d.layFor(at);
    const g = d.gun;
    const dT = Math.atan2(Math.sin(to.traverse - g.traverse), Math.cos(to.traverse - g.traverse));
    const dE = to.elevation - g.elevation;
    const n = Math.max(1, Math.ceil(Math.abs(dT) / 0.16));
    const through = this.through(d);
    for (let k = 0; k <= n; k++) {
      const part = (Math.abs(dT) * k) / n;
      const lift = Math.sign(dE) * Math.min(Math.abs(dE), (ELEVATE_RPS * part) / TRAVERSE_RPS);
      const a = d.gunPose(g.traverse + (dT * k) / n, g.elevation + lift);
      const from = { e: a.pivot.e + a.dir.e * 0.6, n: a.pivot.n + a.dir.n * 0.6, h: a.pivot.h + a.dir.h * 0.6 };
      const end = { e: a.pivot.e + a.dir.e * (BARREL_M + 0.4), n: a.pivot.n + a.dir.n * (BARREL_M + 0.4), h: a.pivot.h + a.dir.h * (BARREL_M + 0.4) };
      if (this.m.world.raycast(from, end, 0, through)) return false;
    }
    return true;
  }

  /**
   * Each step, before the movers': tell the tank's gun where the commander last saw the gull, or that he does not.
   * (The driver has no world to look through; this has.)
   */
  gunnery(dt: number): void {
    const d = this.driver;
    if (!d) return;
    d.target = undefined;
    const m = this.m;
    if (this.lessonsOverAt === undefined && m.running && !m.inLessons()) this.lessonsOverAt = m.elapsed;
    const g = m.gull;
    this.trail.push({ t: m.elapsed, p: { ...g.pos } });
    while (this.trail.length > 1 && this.trail[1]!.t <= m.elapsed - AIM_LAG_S) this.trail.shift();
    while (this.shots.length && m.elapsed - this.shots[0]!.t > SHOT_SHOWN_S) this.shots.shift();
    // (pushback, D163) File 1's ranging shot has the gun until it is fired, stood down or let go.
    const beat = this.beat !== 'none' && this.beat !== 'done' && m.running;
    if (beat && this.beat === 'laying' && d.gun.state !== 'laying') {
      this.beat = 'done';
      d.holdAt = undefined;
    } else if (beat && this.beat !== 'laying' && !this.stepRange(d)) {
      this.sees = false;
      this.sawT = 0;
      this.sightIn = 0;
      return;
    }
    if (!d.tank.active || d.tank.hidden || !this.gunAllowed(beat)) {
      this.sees = false;
      this.sawT = 0;
      this.sightIn = 0;
      return;
    }
    const engaged = d.gun.state === 'laying';
    if (!engaged && !d.gunReady) {
      this.sees = false;
      this.sawT = 0;
      return;
    }
    if (--this.sightIn <= 0) {
      this.sightIn = SIGHT_EVERY;
      this.sees = this.commanderSees(d, beat && this.beat !== 'done' ? RANGING.layM + 10 : GUN_SEES_M);
      this.clear = this.sees && this.sweepClear(d, this.aim(d));
    }
    this.sawT = this.sees ? this.sawT + dt : 0;
    if (!this.sees || (!engaged && this.sawT < GUN_NOTICE_S)) return;
    // (seventh, X-10) Not before the player has been told what it is: the tank's introduction comes before its first lay.
    // In free flight it fired at 33.4 s and was introduced at 87 s. Said now if it was not, at once (an urgent line:
    // waiting for a quiet radio, the lay was lost on a busy survey), and the lay waits while it is read.
    if (!m.hasSaid('garrison_seen')) this.introUntil = m.elapsed + m.sayLineNow('garrison_seen', 'common.garrison_tank');
    if (m.elapsed < this.introUntil) return;
    if (!this.clear) {
      // He has seen it and cannot bring the gun round: the street is too narrow. His whistle, and a note of it.
      if (!engaged && m.elapsed - this.blockedAt >= BLOCKED_WHISTLE_S) {
        this.blockedAt = m.elapsed;
        this.stats.blocked++;
        const p = d.tank.pose;
        m.sfx('whistle', { e: p.e, n: p.n, h: p.h + 2.6 }, -4, 1.1);
        if (this.stats.blocked === 1) m.toast(`Tank ${TANK_NUMBER} cannot bring its gun round in this street. This is being minuted`, 'info');
      }
      return;
    }
    d.target = this.aim(d);
    if (beat && this.beat === 'out') this.beat = 'laying';
  }

  /**
   * The cue on the HUD's watch plate while the gun is being laid: words and a sign, never colour alone.
   */
  cue(): { text: string; live: boolean } | undefined {
    const d = this.driver;
    if (!d || !this.m.running || d.gun.state !== 'laying') return undefined;
    if (d.gun.laid > 0) return { text: `Tank ${TANK_NUMBER}: gun laid on you · move`, live: true };
    return { text: `Tank ${TANK_NUMBER} is laying its gun · get out of its sight`, live: false };
  }

  /** The round has gone: where it meets something, and what it does to a gull near its way. */
  private shot(d: TankPatrol, from: V3, dir: V3): void {
    const m = this.m;
    const g = m.gull;
    const wide = this.ranging;
    const end = v3(from.e + dir.e * SHOT_REACH_M, from.n + dir.n * SHOT_REACH_M, from.h + dir.h * SHOT_REACH_M);
    const hit = m.world.raycast(from, end, 0, this.through(d));
    const to = hit ? hit.point : end;
    const len = Math.hypot(to.e - from.e, to.n - from.n, to.h - from.h);
    const flight = len / SHELL_MPS;
    this.shots.push({ t: m.elapsed, from: { ...from }, to: { ...to }, dir: { ...dir }, on: hit ? (hit.water ? 'water' : 'solid') : 'sky', flight });
    this.stats.shots++;
    m.sfx('tank_gun', from, 0);
    if (hit) m.after(flight, () => m.sfx(hit.water ? 'splash' : 'chalk_puff', to, hit.water ? 2 : 0));
    // How far the gull is from the round's way (from the muzzle to where it stopped), and which side of it.
    const along = Math.max(0, Math.min(len, (g.pos.e - from.e) * dir.e + (g.pos.n - from.n) * dir.n + (g.pos.h - from.h) * dir.h));
    const off = v3(g.pos.e - (from.e + dir.e * along), g.pos.n - (from.n + dir.n * along), g.pos.h - (from.h + dir.h * along));
    const miss = Math.hypot(off.e, off.n, off.h);
    if (g.mode === Mode.Tumble || d.ridden) return;
    // (pushback, D163) A ranging shot is wide by rule, wherever the gull has got to.
    if (miss <= CHALKED_M && !wide) {
      this.stats.chalked++;
      const inAir = g.mode === Mode.Air;
      m.knockGull(from, dir, CHALK_KNOCK, false);
      if (inAir) g.vel = v3(dir.e * CHALK_KNOCK, dir.n * CHALK_KNOCK, 2);
      g.breath = 0;
      m.jets.puffs.push({ at: { ...g.pos }, t: m.elapsed, dir: { ...dir }, big: false });
      m.sfx('feathers', g.pos, -2);
      // One incident, one rung (alert.ts), as an aircraft's strike: it stops short of the ladder's top.
      const a = m.alert;
      const add = a.level >= AlertLevel.Alarmed ? Math.min(HEAT.strike, ALERT_TOP - 1 - a.heat) : HEAT.strike;
      if (add > 0) m.raiseAlert('strike', add);
      m.toast(`CHALKED: Tank ${TANK_NUMBER} reports one gull, marked. ${FORM_SHOT}, with diagram`, 'bad');
      if (this.stats.chalked === 1) m.sayLine('common.garrison_chalked');
      return;
    }
    if (miss <= WHIZZ_M) {
      this.stats.near++;
      const l = miss || 1;
      if (g.mode === Mode.Air || g.mode === Mode.Ground) g.shove(v3((off.e / l) * WHIZZ_PUSH, (off.n / l) * WHIZZ_PUSH, 1.2));
      m.sfx('squawk', g.pos, -5, 1.3);
      m.toast(`Tank ${TANK_NUMBER} claims a near miss. The claim is under review`, 'warn');
    } else {
      this.stats.wide++;
      m.toast(`Tank ${TANK_NUMBER}: one round, practice, at a gull. Missed. ${FORM_SHOT}`, 'info');
    }
    // (pushback) After a ranging shot the file is nearly done, and its own last lines come first: soon, or not at all.
    const at = m.elapsed;
    m.sayLineOnce('garrison_missed', 'common.garrison_missed', 0, undefined, wide ? () => this.beatOver || m.elapsed > at + RANGING.remarkS : undefined);
  }

  /** The review's remark on the gunnery: one at most. */
  remarks(): string[] {
    const s = this.stats;
    const text = (k: 'tank_chalked' | 'tank_missed', n: number) => fill(COMMON_REMARKS[k].text, { n });
    if (s.chalked > 0) return [text('tank_chalked', s.chalked)];
    if (s.shots > 0) return [text('tank_missed', s.shots)];
    return [];
  }

  /** Each step in play: the tank first in view is seen; Mother's line after the lessons, into a quiet radio. */
  step(): void {
    const m = this.m;
    const g = m.gull;
    if (!this.flown && g.isAirborne() && g.timeInMode > 0.3) this.flown = true;
    if (!this.near || m.hasSaid('garrison_seen')) return;
    if (this.inView()) {
      if (this.seenAt === undefined) {
        this.seenAt = m.elapsed;
        this.stats.seen++;
        const p = this.driver!.tank.pose;
        m.sfx('whistle', { e: p.e, n: p.n, h: p.h + 2.6 }, -14, 0.8);
      }
      this.lastSeenAt = m.elapsed;
    }
    if (this.lastSeenAt === undefined || m.elapsed - this.lastSeenAt > SEEN_FRESH_S) return;
    // handoff: (secondlook) Nor while the file wants the player's ear (File 1's way home: its ranging shot says it there).
    if (!m.inLessons() && !m.quietSky() && m.radioQuiet()) m.sayLineOnce('garrison_seen', 'common.garrison_tank');
  }

  get driver(): TankPatrol | undefined {
    return this.m.world.movers.driver<TankPatrol>('garrison');
  }

  onEvent(ev: GarrisonEvent): void {
    const m = this.m;
    switch (ev.what) {
      case 'seen':
        // Near: from now on it is looked for in the player's view (step).
        this.near = true;
        return;
      case 'whistle':
        this.stats.whistles++;
        m.sfx('whistle', ev.at, -4, 1.1);
        if (this.stats.whistles === 1) m.toast(`Tank ${TANK_NUMBER} waits for a gull in the road`, 'info');
        return;
      case 'shoo': {
        const g = m.gull;
        if (g.mode !== Mode.Ground) return;
        if (ev.push) g.shove(ev.push);
        m.sfx('whistle', ev.at, -3, 1.2);
        m.sfx('squawk', g.pos, -6, 1.25);
        this.stats.shooed++;
        return;
      }
      case 'report':
        this.stats.reports++;
        m.toast(`Tank ${TANK_NUMBER} reports a gull aboard. ${FORM_RIDE}, in triplicate`, 'info');
        return;
      case 'lay':
        // The warning: his whistle, the turret's motor, the cue on the plate (cue), and Mother once a file.
        this.stats.lays++;
        m.sfx('whistle', ev.at, -3, 0.9);
        m.sfx('tank_turret', ev.at, 0);
        m.sayLineOnce('garrison_gun', 'common.garrison_gun');
        return;
      case 'shot': {
        const d = this.driver;
        if (d && ev.dir) this.shot(d, ev.at, ev.dir);
        return;
      }
      case 'standDown':
        this.stats.stoodDown++;
        if (ev.why === 'high') m.toast(`Tank ${TANK_NUMBER}: target above maximum elevation. It is not an anti-aircraft gun, and has said so`, 'info');
        else if (ev.why === 'restless') m.toast(`Tank ${TANK_NUMBER}: the target will not keep still. The gunner has complained in writing`, 'info');
        else if (this.stats.stoodDown === 1) m.toast(`Tank ${TANK_NUMBER} stands down: target lost. The round goes back to stores`, 'info');
        return;
    }
  }

  /** The gull's droppings came down on (e, n, h): on the tank? */
  splat(at: V3): boolean {
    const d = this.driver;
    if (!d?.splatAt(at)) return false;
    this.stats.splats++;
    if (this.stats.splats === 1) this.m.toast(`Tank ${TANK_NUMBER}: incident, gull, one. ${FORM_SPLAT}. The pigeons are blamed`, 'info');
    return true;
  }
}
