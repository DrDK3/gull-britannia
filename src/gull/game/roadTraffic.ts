/**
 * Round "movers": the town's moving road traffic, in the game (owner, 10 Dec 2026: "Moving traffic ... should be
 * solid"). The street's plan (src/render/population.ts StreetLife.trafficPlan: its roads, and each vehicle's kind,
 * road, place and speed) is the same on both presets; from it each vehicle drives on at 60 Hz, on its own seeded
 * stream, choosing its way at each junction, keeping its distance from the one ahead, and stopping for a gull in the
 * road: it brakes, waits, sounds its horn, and goes on when the road is clear. The view draws each vehicle where it is
 * here (Mover.drawn), so the gull meets it where it is drawn.
 *
 * Nobody runs a gull over: a driver sees a gull on its feet on the road ahead of it, out to LOOK_M along the way it is
 * going, and stops GULL_GAP_M short of it. A gull that comes down on the road right in front of a vehicle is met by
 * its bumper at walking pace at worst, and Mission.freeFromMovers puts a gull that would be pinned up into the air.
 *
 * Nobody runs a person over either (round "cars and people"; the owner, 16 Dec 2026: "Please ensure cars cannot go
 * through people"). Counted on the real town, a vehicle's body met someone on foot about once every two seconds
 * somewhere in it, nearly always a walker: a driver looked for the gull, the vehicle ahead, a gate and the tank, and
 * for nobody on foot. Now
 *  - a driver looks along its own way (its lane as smoothed: where its body will be) for a person in it, as far as it
 *    needs to stop, and stops PERSON_GAP_M short of them (`room`);
 *  - a body is never moved onto a person: the step that would bring it onto one is not taken (`step`, `onPerson`);
 *  - people are told where a vehicle's body and its way are and keep out of them (`wayAt`, `warn`; townsfolk.ts): a
 *    walker waits at the edge of its way, one in it goes on out of it or stands aside, one standing in it steps back.
 * The people are the town's (`people`: Townsfolk.within), the same on both presets.
 */
import { Mover, type MoverContext, type MoverDriver, type MoverPose } from './movers';
import { Rng } from './rng';
import { shapeFromData, type ShapeData } from './scenery';

/** The street's moving traffic as planned (StreetLife.trafficPlan): plain data, the same on both presets. */
export interface RoadPlan {
  /** Every road of the street's network, by index: its class ('p', 's', 't', 'u', 'r', 'l', ...) and line (e, n). */
  segs: readonly { c: string; pts: readonly (readonly [number, number])[] }[];
  /** The roads the traffic drives on. */
  drive: readonly number[];
  /** A town speed for each class the traffic drives (m/s). */
  speeds: Readonly<Record<string, number>>;
  /** A road's width by class (m): a vehicle keeps a quarter of it (at most 1.6 m) to the left of its line. */
  widths: Readonly<Record<string, number>>;
  /** Each vehicle: its kind (VehicleId), road, way along it (+1 from its first point), place along it (m), speed (m/s), half wheelbase (m). */
  vehicles: readonly { id: string; seg: number; dir: 1 | -1; s: number; v: number; halfBase: number }[];
}

export interface RoadTrafficInput {
  plan: RoadPlan;
  /** Each kind's shape (src/gull/game/moverShapes.json `vehicles`). */
  shapes: Readonly<Record<string, ShapeData>>;
  /** The road's surface at (e, n) (m ODN), as the street stands its vehicles on it; `going`: along it, where one road crosses over another. */
  roadAt: (e: number, n: number, going?: { de: number; dn: number }) => number;
  seed?: number;
}

/** How far ahead a driver looks for a gull in the road (m, from its bumper), and how far short of it it stops. */
export const LOOK_M = 22;
export const GULL_GAP_M = 1.6;
/** (cars and people) How far short of a person in its way a driver stops (m, from its bumper to their body). */
export const PERSON_GAP_M = 1.2;
/** A person's body (townsfolk.ts BODY_R), and the air a body is kept from one it is moved towards (m). */
const PERSON_R = 0.2;
const PERSON_CLEAR_M = 0.06;
/** For someone on foot a body is this much bigger than for its driver (m), so that whoever holds it off knows they are against it. */
const BODY_AIR_M = 0.1;
/**
 * Someone this far above or below the road under a vehicle (m), and as much again for every PERSON_LEVEL_RUN m they
 * are from it, is not on it (a bridge, a quay's foot). At 1.5 m and no more for the distance a walker on a bank
 * 1.6 m over a road in a cutting was nobody to the driver, and it nobody to them, until they stepped down into its side;
 * and on a hill of one in six the road 14 m ahead is 2.3 m up.
 */
const PERSON_LEVEL_M = 2.2;
const PERSON_LEVEL_RUN = 7;
/**
 * A vehicle's way, for people: from its nose on for WAY_S seconds of its speed and a metre (WAY_MIN_M at least,
 * WAY_MAX_M at most), WAY_SIDE_M wider than its body to each side; and no way at all once it has stood WAY_STOOD_S
 * for anything but a person (a queue at a gate is walked through, as people do).
 */
const WAY_S = 1.6;
const WAY_MIN_M = 2.5;
const WAY_MAX_M = 10;
const WAY_STOOD_S = 1.5;
const WAY_SIDE_M = 0.12;
/** How often a vehicle's way is worked along it (m), and the most places kept. */
const PATH_STEP_M = 1;
const PATH_MOST = 40;
/** Held by someone who does not get out of its way this long (s), a driver turns round, as at a dead end. */
const PERSON_TURN_S = 14;
/** The gap a driver keeps to the vehicle ahead when stopped (m). */
const FOLLOW_GAP_M = 2.5;
/** How far along its way a driver looks for a vehicle across it (m), and the room it leaves short of one (m). */
const CROSS_LOOK_M = 16;
const CROSS_GAP_M = 1.2;
/** How often the road's height is read along a lane (m). */
const HEIGHT_STEP_M = 0.5;
/** A junction is claimed this far ahead of it (m, beyond the room to stop), and held until the vehicle is this far past it (m, beyond its length). */
const CLAIM_AHEAD_M = 6;
const CLAIM_CLEAR_M = 4;
/** Braking a driver plans with, the most it can brake, and how briskly it gathers speed again (m/s²). */
const BRAKE = 4.5;
const BRAKE_MAX = 9;
const ACCEL = 2;
/** After this long stopped for a gull (s), the horn; then again every HORN_EVERY_S, HORN_TIMES in all. */
export const HORN_AFTER_S = 1.2;
const HORN_EVERY_S = 5;
const HORN_TIMES = 3;
/** handoff: (garrison) How far ahead of its front a driver looks for the garrison's tank's way (m). */
const TANK_LOOK_M = 14;
/** handoff: (garrison) A claim on a junction held this long while stopped short of it is given up (s). */
const CLAIM_HOLD_S = 3;
/** (cars and people) A ring of vehicles each stopped for the next is looked for this far round. */
const RING_MOST = 6;
/** handoff: (plots12) Seconds a ring of vehicles waiting across one another's ways stands before one of them goes. */
const RING_STOOD_S = 20;
/** handoff: (garrison) How long a driver waits nose to the tank before turning round (s). */
const TANK_TURN_S = 8;
/** handoff: (garrison) how fast a car backs away from the tank to turn round clear of it (m/s). */
const TANK_BACK_MPS = 1.2;
/**
 * (the lead) Held off the tank's hull this long without a step taken (s), a vehicle is let go on through its corner
 * until it is clear: the tank is waiting for it, and neither would move again. The last resort; counted in
 * `throughTank`.
 */
const TANK_YIELD_S = 30;
/** (the lead) Backing over a junction, a vehicle wants this much road clear astern of its tail (m). */
const ASTERN_M = 1.5;
/** The steepest a vehicle is tipped on the road (rad): as src/render/period/street.ts restOn. */
const PITCH_MAX = 0.28;
/**
 * Round "smooth" (the owner, 15 Dec 2026: "traffic should be smoother when changing direction"). A vehicle's lane is
 * straight pieces that do not meet: at a bend, a junction or a dead end the lane's point jumped sideways (3.2 m at the
 * worst) and its heading with it (a right angle, or right round, in one step). A vehicle now stands on the mean of its
 * lane over TURN_W m each way from each axle (`smoothAt`: exact, so it moves without steps), which rounds every
 * corner and makes a U of a dead end, and it points from its back axle to its front one.
 */
export const TURN_W = 3;
/**
 * A driver slows for a turn: the sideways push it will take (m/s²) sets the speed through a turn of a given angle
 * (`turnSpeed`), and it brakes for one ahead this gently (m/s²).
 */
const TURN_LAT = 2;
const TURN_BRAKE = 2.5;
/** A turn of less than this (rad, over the length a vehicle turns in) is not slowed for. */
const TURN_MIN = 0.2;
/**
 * What smoothing cannot foresee (a driver turned round by the tank in the middle of a road, a way chosen at the far
 * end of a road shorter than a vehicle looks) is taken up, not shown: the jump is kept as an offset that goes as it
 * drives on (by 1/e every OFFSET_EASE_M m), and the body comes round to its heading no faster than TURN_STILL rad/s
 * standing, and its speed over TURN_RADIUS_M more when moving.
 */
const OFFSET_EASE_M = 2;
/**
 * Standing, the offset goes as if it drove at this (m/s): a car the tank has sent back comes across to its new lane
 * as its body swings round, in about three seconds. Kept while it stood, a Minx's body lay 1.8 m from where its driver
 * reckoned it for good: the tank waited for the body, the driver for the tank, and the tank never got home.
 */
const OFFSET_STILL_MPS = 1.5;
/** A body more than this off its lane's bearing (rad) is still swinging round: one behind it keeps behind what it sees. */
const SWING = 0.6;
const TURN_STILL = 0.9;
const TURN_RADIUS_M = 2.5;

interface Seg {
  c: string;
  pts: readonly (readonly [number, number])[];
  cum: number[];
  len: number;
  a: string;
  b: string;
}

/** A vehicle's own state (Mover.data). */
interface Drive {
  seg: number;
  dir: 1 | -1;
  s: number;
  /** Speed now and its cruising speed on this road (m/s). */
  v: number;
  cruise: number;
  bus: boolean;
  halfBase: number;
  halfLen: number;
  halfWid: number;
  /** The road it will take at the end of this one (chosen as it enters this one), or −1 to turn round. */
  next: number;
  /** Seconds stopped for a gull, and horns sounded. */
  waited: number;
  horns: number;
  /** Why it is slowing: the gull, a vehicle ahead, someone on foot, or nothing. */
  held: 'gull' | 'car' | 'person' | undefined;
  /**
   * (cars and people) Seconds stopped for a person and seconds stood still; its way ahead of its nose now (m), and
   * that way's places (e, n pairs from the middle of its nose's width on, every PATH_STEP_M) as last worked.
   */
  personWait: number;
  /** handoff: (plots12) The one it goes on past, as the first of a ring of waiting (RING_STOOD_S). */
  ringPast?: string;
  /** (cars and people) Its last step was not taken for someone on foot. */
  off: boolean;
  stood: number;
  way: number;
  path: Float64Array;
  pathN: number;
  pathTick: number;
  /** The vehicle it is keeping its distance from, if any. */
  by?: string;
  /** The junction it has claimed (its node), and how far past it it has gone (m) since it went over. */
  claim?: string;
  past: number;
  /** handoff: (garrison) Held by the garrison's tank now, and for how long (s). */
  forTank?: boolean;
  tankWait?: number;
  /** (the lead) Its last step was not taken because it led deeper into the tank's hull (onTank). */
  byTank?: boolean;
  /** (the lead) For how long no step of its own could be taken for the hull (s), and let through it (TANK_YIELD_S). */
  byTankFor?: number;
  through?: boolean;
  /** handoff: (garrison) backing away from the tank, to turn round clear of it. */
  backing?: boolean;
  /** (the lead) Backing, it has gone back over the junction behind it, onto the road it came off (backOver). */
  backedOver?: boolean;
  /** (smooth) The road it came off and the way it went along it (−1: none yet); the same road after turning round. */
  prev: number;
  prevDir: 1 | -1;
  /** (smooth) Where smoothing had its middle a step ago, the jump being taken up (m), and the heading shown (rad). */
  sm?: { e: number; n: number };
  offE: number;
  /**
   * (smooth) Where it is on its lane's own line, and the way that runs there: what every driver's decisions go by
   * (room, across, the tank), as they did when that was where a vehicle was drawn. Decided on the smoothed poses, three
   * at a junction each mid-turn took each other to be across their ways, and stood for good.
   */
  at: { e: number; n: number; heading: number };
  /** (smooth) Its body is still coming round (more than SWING rad off its lane's bearing): seen by one behind it. */
  swing: boolean;
  offN: number;
  yaw?: number;
}

const nodeKey = (p: readonly [number, number]) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;

function makeSeg(c: string, pts: readonly (readonly [number, number])[]): Seg {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return { c, pts, cum, len: cum[cum.length - 1]!, a: nodeKey(pts[0]!), b: nodeKey(pts[pts.length - 1]!) };
}

/** A point along a road and its direction (as src/render/population.ts `along`). */
function along(seg: Seg, s: number): { e: number; n: number; de: number; dn: number } {
  const x = Math.max(0, Math.min(seg.len, s));
  let i = 1;
  while (i < seg.cum.length - 1 && seg.cum[i]! < x) i++;
  const p0 = seg.pts[i - 1]!;
  const p1 = seg.pts[i]!;
  const l = seg.cum[i]! - seg.cum[i - 1]! || 1;
  const f = (x - seg.cum[i - 1]!) / l;
  return { e: p0[0] + (p1[0] - p0[0]) * f, n: p0[1] + (p1[1] - p0[1]) * f, de: (p1[0] - p0[0]) / l, dn: (p1[1] - p0[1]) / l };
}

export class RoadTraffic implements MoverDriver {
  readonly name = 'road';
  readonly movers: Mover[] = [];
  private readonly segs: Seg[];
  private readonly drivable: Set<number>;
  private byNode = new Map<string, number[]>();
  private closed = new Set<number>();
  /** The road's height along each lane (laneHeight), by road and way. */
  private readonly heights = new Map<number, Float64Array>();
  /** Who has each junction (its node), as Drive.claim. */
  private claims = new Map<string, string>();
  private rng: Rng;
  private readonly seed: number;
  /**
   * handoff: (garrison) The garrison's tank (tankPatrol.ts TankPatrol.keepOut): 2 where its body is now, 1 where it is
   * about to be, 0 elsewhere, `r` m round (e, n). The traffic gives way to it.
   */
  keepOut?: (e: number, n: number, r: number) => number;
  /** handoff: (garrison) Which way the tank is facing, while it is out. */
  tankHeading?: () => number | undefined;
  /**
   * (the lead) How deep (m) a place is in the tank's hull where it is now (TankPatrol.hullDeep: over 0 inside, under
   * 0 outside by how far off). With it a body never goes deeper into the hull; without it, only never into it.
   */
  tankDeep?: (e: number, n: number) => number;
  /**
   * handoff: (trains) Places a driver stops short of while they are shut: a level crossing's gates (src/gull/game/
   * trains.ts). A vehicle already within `r` of one when it shuts drives on off it.
   */
  readonly barriers: { e: number; n: number; r: number; shut: () => boolean }[] = [];
  /**
   * handoff: (cars and people) The people on their feet within `r` m of (e, n), as their movers (townsfolk.ts
   * Townsfolk.within; the list is the caller's until the next call). A driver stops short of one in its way.
   */
  people?: (e: number, n: number, r: number) => readonly Mover[];
  /** handoff: (cars and people) Told of each person a driver is stopping for, or (`hard`) its body is held off (Townsfolk.warned). */
  warn?: (person: Mover, hard: boolean) => void;
  /** (cars and people) Steps taken, the people near the vehicle in hand, and what a step that may not be taken is put back from. */
  private tick = 0;
  private readonly near: Mover[] = [];
  private readonly kept = { seg: 0, dir: 1 as 1 | -1, s: 0, next: 0, prev: 0, prevDir: 1 as 1 | -1, cruise: 0, past: 0, rng: 0 };
  /** How many steps were not taken for someone on foot (for the tests). */
  heldOff = 0;
  /** (the lead) How many times a vehicle backed over a junction to get out of the tank's way (backOver). */
  backedOver = 0;
  /** (the lead) How many times a vehicle was let through the tank's corner as the last resort (TANK_YIELD_S). */
  throughTank = 0;

  constructor(private readonly o: RoadTrafficInput) {
    this.seed = o.seed ?? 1967;
    this.rng = new Rng(this.seed);
    this.segs = o.plan.segs.map((s) => makeSeg(s.c, s.pts));
    this.drivable = new Set(o.plan.drive);
    o.plan.vehicles.forEach((v, i) => {
      const data = o.shapes[v.id];
      if (!data) throw new Error(`roadTraffic: no shape for ${v.id} (run tools/movers-shapes.ts)`);
      const shape = shapeFromData(data);
      const bus = v.id === 'single' || v.id === 'decker';
      const m = new Mover({ id: `road:${i}:${v.id}`, kind: bus ? 'bus' : 'car', shape, tag: 'car', sight: true });
      let z0 = 0;
      let z1 = 0;
      let x1 = 0;
      for (const b of shape.boxes) {
        z0 = Math.min(z0, b.z0);
        z1 = Math.max(z1, b.z1);
        x1 = Math.max(x1, Math.abs(b.x0), Math.abs(b.x1));
      }
      m.data = { halfLen: Math.max(-z0, z1), halfWid: x1 };
      this.movers.push(m);
    });
    this.reset([]);
  }

  /** Each vehicle's own state. */
  private d(m: Mover): Drive {
    return m.data as unknown as Drive;
  }

  /**
   * Back to the plan, for a file: every vehicle where the plan has it, the stream from its seed, and the roads in
   * `closed` (a file's own ground: File 2's parade route, the guards' rounds) closed. A vehicle whose road is closed
   * is not about in that file; one that comes to a closed road turns round.
   */
  reset(closed: readonly { e: number; n: number; r: number }[]): void {
    this.rng = new Rng(this.seed);
    this.claims = new Map();
    this.closed = new Set();
    for (const i of this.drivable) {
      const s = this.segs[i]!;
      let shut = false;
      for (let x = 0; x <= s.len && !shut; x += 3) {
        const p = along(s, x);
        shut = closed.some((a) => (p.e - a.e) ** 2 + (p.n - a.n) ** 2 < (a.r + 2) ** 2);
      }
      if (shut) this.closed.add(i);
    }
    this.byNode = new Map();
    for (const i of this.drivable) {
      if (this.closed.has(i)) continue;
      const s = this.segs[i]!;
      for (const k of [s.a, s.b]) {
        const list = this.byNode.get(k) ?? [];
        list.push(i);
        this.byNode.set(k, list);
      }
    }
    this.o.plan.vehicles.forEach((v, i) => {
      const m = this.movers[i]!;
      const bus = m.kind === 'bus';
      const keep = m.data as { halfLen: number; halfWid: number };
      const seg = this.segs[v.seg]!;
      const d: Drive = { seg: v.seg, dir: v.dir, s: v.s, v: v.v, cruise: v.v, bus, halfBase: v.halfBase, halfLen: keep.halfLen, halfWid: keep.halfWid, next: -1, waited: 0, horns: 0, held: undefined, past: 0, prev: -1, prevDir: 1, offE: 0, offN: 0, at: { e: 0, n: 0, heading: 0 }, swing: false, personWait: 0, off: false, stood: 0, way: 0, path: new Float64Array(2 * PATH_MOST), pathN: 0, pathTick: -1 };
      m.data = d as unknown as Record<string, unknown>;
      m.active = !this.closed.has(v.seg) && seg.len > 0;
      d.next = this.choose(d);
      this.setAt(d);
      if (m.active) {
        const p = this.poseOf(d);
        d.sm = { e: p.e, n: p.n };
        d.yaw = p.heading;
        m.teleport(p.e, p.n, p.h, p.heading, p.pitch);
      }
    });
  }

  /** The vehicles about. */
  get about(): Mover[] {
    return this.movers.filter((m) => m.active);
  }

  /** Whether a vehicle is stopped for the gull now, and how long it has waited (s). */
  waiting(m: Mover): { forGull: boolean; waited: number; speed: number; by?: string } {
    const d = this.d(m);
    return { forGull: d.held === 'gull', waited: d.waited, speed: d.v, by: d.by };
  }

  /** A point of a vehicle's lane `x` m ahead of its front (on its way, its next road included), and how much road it has left before its next turn (m). */
  laneAhead(m: Mover, x: number): { e: number; n: number; h: number; left: number } {
    const d = this.d(m);
    const q = this.lane(d, d.halfLen + x);
    const seg = this.segs[d.seg]!;
    return { e: q.e, n: q.n, h: this.o.roadAt(q.e, q.n, q), left: d.dir > 0 ? seg.len - d.s : d.s };
  }

  /** The road to take at the end of this one: one joined to it, at random; −1 (turn round) at a dead end. */
  private choose(d: Drive): number {
    const seg = this.segs[d.seg]!;
    const end = d.dir > 0 ? seg.b : seg.a;
    const next = (this.byNode.get(end) ?? []).filter((j) => j !== d.seg);
    if (!next.length) return -1;
    return next[Math.floor(this.rng.next() * next.length)]!;
  }

  /** Lane point (its line, kept to the left of the way it goes) and heading, `ahead` m on along its way (its next road included). */
  private lane(d: Drive, ahead = 0): { e: number; n: number; de: number; dn: number } {
    let seg = this.segs[d.seg]!;
    let dir = d.dir;
    let s = d.s + dir * ahead;
    if ((s > seg.len || s < 0) && d.next >= 0) {
      const over = s > seg.len ? s - seg.len : -s;
      const end = s > seg.len ? seg.b : seg.a;
      seg = this.segs[d.next]!;
      dir = seg.a === end ? 1 : -1;
      s = dir > 0 ? Math.min(over, seg.len) : Math.max(0, seg.len - over);
    }
    return this.lanePoint(seg, dir, s);
  }

  /** A point of a road's lane for the way `dir`, `s` m along the road from its start, and the way there. */
  private lanePoint(seg: Seg, dir: 1 | -1, s: number): { e: number; n: number; de: number; dn: number } {
    const p = along(seg, s);
    const de = p.de * dir;
    const dn = p.dn * dir;
    const side = Math.min(1.6, (this.o.plan.widths[seg.c] ?? 4) / 4);
    return { e: p.e - dn * side, n: p.n + de * side, de, dn };
  }

  /**
   * The road's height under a vehicle's lane `ahead` m on from its middle (m ODN): from the street's road, sampled
   * every HEIGHT_STEP_M along each lane once and kept (the street's own reading is dear, and a step reads two a
   * vehicle). Past the end of its road, on its next (or, at a dead end, the end of this one).
   */
  private laneHeight(d: Drive, ahead: number): number {
    let i = d.seg;
    let seg = this.segs[i]!;
    let dir = d.dir;
    let s = d.s + dir * ahead;
    // handoff: (roads) on to its next road only past the end it is driving to: its rear, behind the end it came from,
    // was read on the next road's far end (a car just past a junction stood 1.6 m in the air when the roads changed).
    if ((dir > 0 ? s > seg.len : s < 0) && d.next >= 0) {
      // On to its next road, as lane() goes.
      const over = s > seg.len ? s - seg.len : -s;
      const end = s > seg.len ? seg.b : seg.a;
      i = d.next;
      seg = this.segs[i]!;
      dir = seg.a === end ? 1 : -1;
      s = dir > 0 ? over : seg.len - over;
    }
    s = Math.max(0, Math.min(seg.len, s));
    const key = i * 2 + (dir > 0 ? 1 : 0);
    let a = this.heights.get(key);
    if (!a) this.heights.set(key, (a = new Float64Array(Math.floor(seg.len / HEIGHT_STEP_M) + 2).fill(NaN)));
    const x = s / HEIGHT_STEP_M;
    const k = Math.floor(x);
    const at = (j: number) => {
      let h = a[j]!;
      if (Number.isNaN(h)) {
        const q = this.lanePoint(seg, dir, Math.min(j * HEIGHT_STEP_M, seg.len));
        a[j] = h = this.o.roadAt(q.e, q.n, q);
      }
      return h;
    };
    const h0 = at(k);
    return h0 + (at(k + 1) - h0) * (x - k);
  }

  /** Where a vehicle stands: on its lane, on the road under its two axles, pitched to them. */
  private poseOf(d: Drive): { e: number; n: number; h: number; heading: number; pitch: number } {
    const hb = d.halfBase;
    // (smooth) Each axle on its lane as smoothed; the body between them, pointing from the back one to the front one.
    const f = this.smoothAt(d, hb, this.axF);
    const r = this.smoothAt(d, -hb, this.axR);
    const along = Math.hypot(f[0] - r[0], f[1] - r[1]);
    const heading = along > 0.05 ? Math.atan2(f[0] - r[0], f[1] - r[1]) : (d.yaw ?? Math.atan2(this.lane(d).de, this.lane(d).dn));
    const front = this.laneHeight(d, hb);
    const rear = this.laneHeight(d, -hb);
    const pitch = Math.max(-PITCH_MAX, Math.min(PITCH_MAX, Math.atan2(front - rear, 2 * hb)));
    // As the street draws a moving vehicle: 2 cm over the road (src/render/population.ts update).
    return { e: (f[0] + r[0]) / 2, n: (f[1] + r[1]) / 2, h: (front + rear) / 2 + 0.02, heading, pitch };
  }

  private readonly axF: [number, number] = [0, 0];
  private readonly axR: [number, number] = [0, 0];
  private readonly legs: { seg: Seg; dir: 1 | -1 }[] = [];

  /** (smooth) Where a vehicle is on its lane's own line, and the way the lane runs there (Drive.at). */
  private setAt(d: Drive): void {
    const p = this.lane(d);
    d.at.e = p.e;
    d.at.n = p.n;
    d.at.heading = Math.atan2(p.de, p.dn);
  }

  /** A road's lane is this far left of its line (m): a quarter of its width, 1.6 m at most. */
  private sideOf(seg: Seg): number {
    return Math.min(1.6, (this.o.plan.widths[seg.c] ?? 4) / 4);
  }

  /**
   * (smooth) A vehicle's way as legs, each a road and the way along it: the road it came off (if any), the one it is
   * on, and the one it will take (at a dead end, this one again the other way: it turns round). Returns how far along
   * the legs its middle is (m from the first leg's start).
   */
  private route(d: Drive): number {
    const legs = this.legs;
    legs.length = 0;
    const seg = this.segs[d.seg]!;
    let at = d.dir > 0 ? d.s : seg.len - d.s;
    if (d.prev >= 0) {
      const ps = this.segs[d.prev]!;
      legs.push({ seg: ps, dir: d.prevDir });
      at += ps.len;
    }
    legs.push({ seg, dir: d.dir });
    if (d.next >= 0) {
      const ns = this.segs[d.next]!;
      const end = d.dir > 0 ? seg.b : seg.a;
      legs.push({ seg: ns, dir: ns.a === end ? 1 : -1 });
    } else legs.push({ seg, dir: d.dir > 0 ? -1 : 1 });
    return at;
  }

  /** (smooth) The integral of a leg's lane point over the way from `a` to `b` m along it, added to `acc`. */
  private legSum(seg: Seg, dir: 1 | -1, a: number, b: number, acc: [number, number]): void {
    const side = this.sideOf(seg) * dir;
    const s0 = dir > 0 ? a : seg.len - b;
    const s1 = dir > 0 ? b : seg.len - a;
    let i = 1;
    while (i < seg.cum.length - 1 && seg.cum[i]! <= s0) i++;
    for (; i < seg.cum.length; i++) {
      const c0 = seg.cum[i - 1]!;
      const c1 = seg.cum[i]!;
      const lo = Math.max(s0, c0);
      const hi = Math.min(s1, c1);
      if (hi > lo) {
        const l = c1 - c0;
        const p0 = seg.pts[i - 1]!;
        const p1 = seg.pts[i]!;
        const ue = (p1[0] - p0[0]) / l;
        const un = (p1[1] - p0[1]) / l;
        const mid = (lo + hi) / 2 - c0;
        acc[0] += (hi - lo) * (p0[0] + ue * mid - un * side);
        acc[1] += (hi - lo) * (p0[1] + un * mid + ue * side);
      }
      if (c1 >= s1) break;
    }
  }

  /**
   * (smooth) The lane's point `x` m on from a vehicle's middle (behind it: negative), as the mean of the lane over
   * TURN_W m each way along its way: the legs' lanes as they are (in pieces, with gaps between them), and straight on
   * beyond what is known of its way. Worked exactly, piece by piece, so the point moves with no steps.
   */
  private smoothAt(d: Drive, x: number, out: [number, number]): [number, number] {
    const at = this.route(d) + x;
    let q0 = at - TURN_W;
    const q1 = at + TURN_W;
    out[0] = 0;
    out[1] = 0;
    const legs = this.legs;
    // Before the first leg: straight back from its start.
    if (q0 < 0) {
      const l = legs[0]!;
      const p = this.lanePoint(l.seg, l.dir, l.dir > 0 ? 0 : l.seg.len);
      const hi = Math.min(q1, 0);
      const mid = (q0 + hi) / 2;
      out[0] += (hi - q0) * (p.e + p.de * mid);
      out[1] += (hi - q0) * (p.n + p.dn * mid);
      q0 = hi;
    }
    let from = 0;
    for (const l of legs) {
      const to = from + l.seg.len;
      if (q1 > from && q0 < to) this.legSum(l.seg, l.dir, Math.max(q0, from) - from, Math.min(q1, to) - from, out);
      from = to;
    }
    // Past the last leg: straight on from its end.
    if (q1 > from) {
      const l = legs[legs.length - 1]!;
      const p = this.lanePoint(l.seg, l.dir, l.dir > 0 ? l.seg.len : 0);
      const lo = Math.max(q0, from);
      const mid = (lo + q1) / 2 - from;
      out[0] += (q1 - lo) * (p.e + p.de * mid);
      out[1] += (q1 - lo) * (p.n + p.dn * mid);
    }
    out[0] /= 2 * TURN_W;
    out[1] /= 2 * TURN_W;
    return out;
  }

  /** (smooth) The way a vehicle's lane goes `x` m on from its middle (a compass bearing, rad): straight on beyond what is known. */
  private bearingAt(d: Drive, at: number): number {
    const legs = this.legs;
    let from = 0;
    for (let i = 0; i < legs.length; i++) {
      const l = legs[i]!;
      const to = from + l.seg.len;
      if (at < to || i === legs.length - 1) {
        const t = Math.max(0, Math.min(l.seg.len, at - from));
        const p = along(l.seg, l.dir > 0 ? t : l.seg.len - t);
        return Math.atan2(p.de * l.dir, p.dn * l.dir);
      }
      from = to;
    }
    return 0;
  }

  /**
   * (smooth) The speed a driver may have now for the turns ahead (m/s; Infinity: none to slow for): each turn is
   * taken at the speed that pushes sideways by TURN_LAT, a right angle at about 3.3 m/s and a turn right round at
   * about 2.3, and braked for at TURN_BRAKE. A turn is what the lane's bearing changes by over the length a vehicle
   * turns in (its smoothing and its wheelbase), so a bend drawn as many small corners counts as one.
   */
  private turnSpeed(d: Drive): number {
    const c = TURN_W + d.halfBase;
    const at = this.route(d);
    const reach = (d.cruise * d.cruise) / (2 * TURN_BRAKE) + 2;
    let may = Infinity;
    for (let x = 0; x <= reach; x += 2) {
      const a = this.bearingAt(d, at + x - c);
      const b = this.bearingAt(d, at + x + c);
      const th = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
      if (th < TURN_MIN) continue;
      const vc2 = (TURN_LAT * 2 * c) / th;
      may = Math.min(may, Math.sqrt(vc2 + 2 * TURN_BRAKE * x));
    }
    return may;
  }

  /**
   * How far a vehicle can go before it must stop (m, from its bumper), and for what: the gull on its feet in the road
   * ahead (looked for along its way), or the vehicle ahead going its way.
   */
  private room(m: Mover, ctx: MoverContext): { gap: number; why: 'gull' | 'car' | 'person' | undefined; by?: Mover } {
    const d = this.d(m);
    // (smooth) By where it is on its lane, not by where its body is shown coming round: Drive.at.
    const p = d.at;
    const ph = m.pose.h;
    let gap = Infinity;
    let why: 'gull' | 'car' | 'person' | undefined;
    let by: Mover | undefined;
    const g = ctx.gull;
    // The gull, on its feet, about the road's level (not on a wall, a roof, or this vehicle's own roof).
    if (g && g.onFoot && Math.hypot(g.pos.e - p.e, g.pos.n - p.n) < LOOK_M + d.halfLen + 3 && g.pos.h - 0.3 < ph + 0.9 && g.pos.h > ph - 1.5) {
      const reach = d.halfWid + 0.55;
      for (let x = 0; x <= LOOK_M + 1e-9; x += 0.5) {
        const q = this.lane(d, d.halfLen + x);
        if (Math.hypot(g.pos.e - q.e, g.pos.n - q.n) < reach) {
          gap = x - 0.3 - GULL_GAP_M;
          why = 'gull';
          break;
        }
      }
    }
    // (cars and people) Someone on foot in its way: looked for along its lane as smoothed, which is where its body
    // will be, as far as it needs to stop in. Whoever is found is told (they get out of its way).
    const near = this.near;
    near.length = 0;
    d.way = d.stood > WAY_STOOD_S && d.held !== 'person' ? 0 : Math.max(WAY_MIN_M, Math.min(WAY_MAX_M, d.v * WAY_S + 1));
    if (this.people) {
      const look = Math.min(LOOK_M, (d.v * d.v) / (2 * BRAKE) + PERSON_GAP_M + 2.5);
      const sp = m.pose;
      for (const o of this.people(sp.e, sp.n, d.halfLen + Math.max(look, d.way) + 3)) if (Math.abs(o.pose.h - sp.h) < PERSON_LEVEL_M * (1 + Math.hypot(o.pose.e - sp.e, o.pose.n - sp.n) / PERSON_LEVEL_RUN)) near.push(o);
      if (near.length) {
        this.pathOf(d, Math.max(look, d.way));
        const reach = d.halfWid + PERSON_R + WAY_SIDE_M;
        for (const o of near) {
          const y = this.onPath(d, o.pose.e, o.pose.n, reach);
          if (y < 0 || y - d.halfLen > look) continue;
          this.warn?.(o, false);
          const x = y - d.halfLen - PERSON_R - PERSON_GAP_M;
          if (x < gap) {
            gap = x;
            why = 'person';
          }
        }
      }
    }
    // handoff: (trains) A level crossing's gates, shut across the road ahead.
    for (const b of this.barriers) {
      if (!b.shut() || Math.hypot(b.e - p.e, b.n - p.n) > LOOK_M + d.halfLen + b.r) continue;
      const nose = this.lane(d, d.halfLen);
      if (Math.hypot(nose.e - b.e, nose.n - b.n) < b.r) continue;
      for (let x = 0; x <= LOOK_M + 1e-9; x += 0.5) {
        const q = this.lane(d, d.halfLen + x);
        if (Math.hypot(q.e - b.e, q.n - b.n) < b.r) {
          if (x - 0.5 < gap) {
            gap = x - 0.5;
            why = 'car';
            by = undefined;
          }
          break;
        }
      }
    }
    // The vehicle ahead, going this way, in this lane.
    const fe = Math.sin(p.heading);
    const fn = Math.cos(p.heading);
    for (const o of this.movers) {
      if (o === m || !o.active) continue;
      const od = this.d(o);
      const q = od.at;
      const re = q.e - p.e;
      const rn = q.n - p.n;
      if (Math.abs(re) > 30 || Math.abs(rn) > 30) continue;
      // (smooth) One whose body is still swinging round ahead (turning about at a road's end, on its way back by
      // its lane's reckoning): this one keeps behind what is seen of it, while it moves. It waits for nobody on this
      // account, so no ring of waiting comes of it.
      if (od.swing && od.v > 0.05) {
        const sp = o.pose;
        const ae = sp.e - p.e;
        const an = sp.n - p.n;
        const ahead = ae * fe + an * fn;
        if (ahead > 0 && Math.abs(ae * fn - an * fe) < d.halfWid + od.halfLen) {
          const x = ahead - d.halfLen - od.halfLen - 1;
          if (x < gap) {
            gap = x;
            why = 'car';
            by = o;
          }
        }
      }
      const same = Math.cos(q.heading - p.heading);
      if (same >= 0.5) {
        const ahead = re * fe + rn * fn;
        if (ahead <= 0) continue;
        if (Math.abs(re * fn - rn * fe) > 1.4) continue;
        const x = ahead - d.halfLen - od.halfLen - FOLLOW_GAP_M;
        if (x < gap) {
          gap = x;
          why = 'car';
          by = o;
        }
        continue;
      }
      // Coming the other way in the other lane: passes.
      if (same < -0.7) continue;
      // Across the way ahead (at a junction, or turning in from a side road): wait until it has gone by. Two that
      // each wait for the other (both nosed into the same corner) would wait for ever: the first by its name goes.
      if (od.by === m.id && m.id < o.id) continue;
      // handoff: (plots12) And three or more in a ring of it, for good (at the head of a dead end, one turning, one
      // coming in and one going out: 255 s and no end in File 3's half hour, once somebody's step fell a moment later):
      // after RING_STOOD_S the first by its name of those in the ring goes, by the same rule.
      const x = this.across(d, o, od);
      if (x < Infinity && d.stood > RING_STOOD_S && od.by !== m.id && this.firstOfRing(o.id, m.id)) d.ringPast = o.id;
      // (It goes on until it is by.)
      if (d.ringPast === o.id) {
        if (x < Infinity) continue;
        d.ringPast = undefined;
      }
      if (x < gap) {
        gap = x;
        why = 'car';
        by = o;
      }
    }
    // handoff: (garrison) The garrison's tank: never into its body; and out of its way ahead, unless already in it
    // (then on, out of it). It goes by where its lane meets the tank's way (TankPatrol.keepOut).
    const ko = this.keepOut;
    d.forTank = false;
    if (ko) {
      const r = d.halfWid - 0.1;
      const front = this.lane(d, d.halfLen);
      const back = this.lane(d, -d.halfLen);
      // (smooth) In its way by its lane, or by its body as shown (which is what the tank waits for): either is in
      // it, and goes on out of it.
      const sp = m.pose;
      const se = Math.sin(sp.heading) * (d.halfLen - d.halfWid);
      const sn = Math.cos(sp.heading) * (d.halfLen - d.halfWid);
      const inside =
        ko(p.e, p.n, r) > 0 ||
        ko(front.e, front.n, r) > 0 ||
        ko(back.e, back.n, r) > 0 ||
        ko(sp.e, sp.n, r) > 0 ||
        ko(sp.e + se, sp.n + sn, r) > 0 ||
        ko(sp.e - se, sp.n - sn, r) > 0;
      for (let x = 0; x <= TANK_LOOK_M && x - 1 < gap; x += 1) {
        const q = this.lane(d, d.halfLen + x);
        const k = ko(q.e, q.n, r);
        if (k === 2 || (k === 1 && !inside)) {
          gap = x - 1;
          why = 'car';
          by = undefined;
          d.forTank = true;
          break;
        }
      }
    }
    return { gap, why, by };
  }

  /**
   * (cars and people) A vehicle's way as places: its lane as smoothed (where its body will be shown), every
   * PATH_STEP_M from the middle of its nose's width on to `ahead` m past its nose, each with what is left by then of
   * a jump being taken up. Worked once a step at most, and afresh once it has moved.
   */
  private pathOf(d: Drive, ahead: number): void {
    const y0 = Math.max(0, d.halfLen - d.halfWid);
    const n = Math.min(PATH_MOST, Math.ceil((d.halfLen + ahead - y0) / PATH_STEP_M) + 1);
    if (d.pathTick === this.tick && d.pathN >= n) return;
    const q = this.axF;
    for (let i = 0; i < n; i++) {
      const y = y0 + i * PATH_STEP_M;
      this.smoothAt(d, y, q);
      const k = Math.exp(-Math.max(0, y - d.halfLen) / OFFSET_EASE_M);
      d.path[i * 2] = q[0] + d.offE * k;
      d.path[i * 2 + 1] = q[1] + d.offN * k;
    }
    d.pathN = n;
    d.pathTick = this.tick;
  }

  /** (cars and people) How far along a vehicle's way (m from its middle) a point first comes within `reach` of it; −1: nowhere. */
  private onPath(d: Drive, e: number, n: number, reach: number): number {
    const y0 = Math.max(0, d.halfLen - d.halfWid);
    const r2 = reach * reach;
    const path = d.path;
    for (let i = 0; i < d.pathN; i++) {
      const ae = path[i * 2]!;
      const an = path[i * 2 + 1]!;
      if (i === d.pathN - 1) return (e - ae) ** 2 + (n - an) ** 2 < r2 ? y0 + i * PATH_STEP_M : -1;
      const be = path[i * 2 + 2]! - ae;
      const bn = path[i * 2 + 3]! - an;
      const t = Math.max(0, Math.min(1, ((e - ae) * be + (n - an) * bn) / (be * be + bn * bn || 1)));
      if ((e - ae - be * t) ** 2 + (n - an - bn * t) ** 2 < r2) return y0 + (i + t) * PATH_STEP_M;
    }
    return -1;
  }

  /**
   * handoff: (cars and people) For someone on foot at (e, n), `r` m round, feet at `h`: 2 where a vehicle's body is,
   * 1 where one is coming (its way), 0 elsewhere. The people keep out of both (townsfolk.ts).
   */
  /**
   * (the lead) How far a body of radius `r` at (e, n) is inside the nearest vehicle's own sides and ends (m; nought or
   * less: clear of every body, and from -BODY_AIR_M to nought in the air kept about one, where `wayAt` is 2 already),
   * for feet at `h`. A vehicle turning at a corner can bring its nose's air onto someone standing by; from then
   * every step of theirs was allowed, and one walked on through its front corner. In that air they may move as
   * they like, but not on into the body (Townsfolk.intoBody).
   */
  bodyDeep(e: number, n: number, r: number, h?: number): number {
    let deep = -Infinity;
    for (const m of this.movers) {
      if (!m.active) continue;
      const d = this.d(m);
      const sp = m.pose;
      const far = d.halfLen + r + 2;
      const de = e - sp.e;
      const dn = n - sp.n;
      if (Math.abs(de) > far || Math.abs(dn) > far) continue;
      if (h !== undefined && Math.abs(h - sp.h) > PERSON_LEVEL_M * (1 + Math.hypot(de, dn) / PERSON_LEVEL_RUN)) continue;
      const s = Math.sin(sp.heading);
      const c = Math.cos(sp.heading);
      deep = Math.max(deep, Math.min(d.halfLen + r - Math.abs(de * s + dn * c), d.halfWid + r - Math.abs(de * c - dn * s)));
    }
    return deep;
  }

  wayAt(e: number, n: number, r: number, h?: number): number {
    let out = 0;
    for (const m of this.movers) {
      if (!m.active) continue;
      const d = this.d(m);
      const sp = m.pose;
      const far = d.halfLen + d.way + r + 2;
      const de = e - sp.e;
      const dn = n - sp.n;
      if (Math.abs(de) > far || Math.abs(dn) > far) continue;
      if (h !== undefined && Math.abs(h - sp.h) > PERSON_LEVEL_M * (1 + Math.hypot(de, dn) / PERSON_LEVEL_RUN)) continue;
      const s = Math.sin(sp.heading);
      const c = Math.cos(sp.heading);
      if (Math.abs(de * s + dn * c) < d.halfLen + r + BODY_AIR_M && Math.abs(de * c - dn * s) < d.halfWid + r + BODY_AIR_M) return 2;
      if (out === 0 && d.way > 0) {
        this.pathOf(d, d.way);
        const y = this.onPath(d, e, n, d.halfWid + r + WAY_SIDE_M);
        if (y >= 0 && y - d.halfLen <= d.way) out = 1;
      }
    }
    return out;
  }

  /**
   * (cars and people) Whether a body put at (e, n, yaw) would be further onto someone than it is at `now`: how far
   * inside its sides and ends (and their body, and a little air) they would be. One it is passing, or drawing away
   * from, does not hold it; one it would be moved onto does, and is told.
   */
  private onPerson(d: Drive, e: number, n: number, yaw: number, now: MoverPose, near: readonly Mover[]): boolean {
    const hx = d.halfWid + PERSON_R + PERSON_CLEAR_M;
    const hz = d.halfLen + PERSON_R + PERSON_CLEAR_M;
    const s = Math.sin(yaw);
    const c = Math.cos(yaw);
    const s0 = Math.sin(now.heading);
    const c0 = Math.cos(now.heading);
    let hit = false;
    for (const o of near) {
      const de = o.pose.e - e;
      const dn = o.pose.n - n;
      const depth = Math.min(hz - Math.abs(de * s + dn * c), hx - Math.abs(de * c - dn * s));
      if (depth <= 0) continue;
      const de0 = o.pose.e - now.e;
      const dn0 = o.pose.n - now.n;
      const depth0 = Math.min(hz - Math.abs(de0 * s0 + dn0 * c0), hx - Math.abs(de0 * c0 - dn0 * s0));
      if (depth <= Math.max(0, depth0) + 1e-4) continue;
      this.warn?.(o, true);
      hit = true;
    }
    return hit;
  }

  /**
   * (the lead) Whether a body put at (e, n, yaw) would be in the tank's hull (TankPatrol.keepOut: 2) where its body
   * at `now` is not: by its nose's and its tail's width, its middle and its four corners. One the tank's hull is over
   * already goes on, out of it, and never deeper into it (`tankDeep`): a Cortina the tank had passed a hand's
   * breadth from, eased back to its lane through the tank's bow, and a van through its tail, each "in it already" by
   * these fat corners.
   */
  /**
   * (the lead) How far (m) a body put at (e, n, yaw) is into the tank's hull: 0 touching, under 0 clear by that much
   * (`tankDeep`), by the same three widths and four corners as `onTank`. -Infinity with no tank.
   */
  private intoTank(d: Drive, e: number, n: number, yaw: number): number {
    const deep = this.tankDeep;
    if (!deep) return -Infinity;
    const r = d.halfWid - 0.1;
    const y = d.halfLen - d.halfWid;
    const cy = d.halfLen - 0.3;
    const cx = d.halfWid - 0.3;
    const s = Math.sin(yaw);
    const c = Math.cos(yaw);
    const pt = (a: number, x: number, rr: number) => deep(e + s * a + c * x, n + c * a - s * x) + rr;
    return Math.max(pt(y, 0, r), pt(0, 0, r), pt(-y, 0, r), pt(cy, cx, 0.3), pt(cy, -cx, 0.3), pt(-cy, cx, 0.3), pt(-cy, -cx, 0.3));
  }

  private onTank(d: Drive, e: number, n: number, yaw: number, now: MoverPose): boolean {
    const ko = this.keepOut!;
    const r = d.halfWid - 0.1;
    const y = d.halfLen - d.halfWid;
    const cy = d.halfLen - 0.3;
    const cx = d.halfWid - 0.3;
    if (this.tankDeep) {
      const to = this.intoTank(d, e, n, yaw);
      return to >= 0 && to > Math.max(0, this.intoTank(d, now.e, now.n, now.heading)) + 1e-6;
    }
    const at = (pe: number, pn: number, h: number): boolean => {
      const s = Math.sin(h);
      const c = Math.cos(h);
      const hit = (a: number, x: number, rr: number) => ko(pe + s * a + c * x, pn + c * a - s * x, rr) === 2;
      return hit(y, 0, r) || hit(0, 0, r) || hit(-y, 0, r) || hit(cy, cx, 0.3) || hit(cy, -cx, 0.3) || hit(-cy, cx, 0.3) || hit(-cy, -cx, 0.3);
    };
    return !at(now.e, now.n, now.heading) && at(e, n, yaw);
  }

  /** How far ahead of its front (m) a vehicle can go before its way meets another's body (Infinity: it does not, within CROSS_LOOK_M). */
  private across(d: Drive, o: Mover, od: Drive): number {
    const q = od.at;
    const ue = Math.sin(q.heading);
    const un = Math.cos(q.heading);
    const reach = d.halfWid + od.halfWid + 0.2;
    for (let x = 0; x <= CROSS_LOOK_M; x += 1) {
      const c = this.lane(d, d.halfLen + x);
      // Distance from the lane point to the other's middle line (bow to stern).
      const re = c.e - q.e;
      const rn = c.n - q.n;
      const t = Math.max(-od.halfLen, Math.min(od.halfLen, re * ue + rn * un));
      if (Math.hypot(re - ue * t, rn - un * t) < reach) return x - CROSS_GAP_M;
    }
    return Infinity;
  }

  step(dt: number, ctx: MoverContext): void {
    if (dt <= 0) return;
    this.tick++;
    for (const m of this.movers) {
      if (!m.active) continue;
      const d = this.d(m);
      const r = this.room(m, ctx);
      let { gap, why } = r;
      let by = r.by?.id;
      // handoff: (garrison) A claim on a junction not yet reached, held while stopped for something else a while: given
      // up (and made again when it moves), or a ring of them, each waiting on the next, waits for ever.
      const dd = d as Drive & { claimWait?: number };
      dd.claimWait = d.claim !== undefined && d.past < 0 && d.v < 0.1 ? (dd.claimWait ?? 0) + dt : 0;
      if (dd.claimWait > CLAIM_HOLD_S && d.claim !== undefined) {
        if (this.claims.get(d.claim) === m.id) this.claims.delete(d.claim);
        d.claim = undefined;
        dd.claimWait = 0;
      }
      // A junction ahead: claim it, or wait short of it while another has it.
      const j = this.junction(m, d, gap);
      if (j && j.gap < gap) {
        gap = j.gap;
        why = 'car';
        by = j.by;
      }
      d.by = why === 'car' ? by : undefined;
      // The speed it may have and still stop in the room it has.
      const room = gap === Infinity ? d.cruise : Math.max(0, Math.min(d.cruise, Math.sqrt(2 * BRAKE * Math.max(0, gap))));
      // (smooth) And for the turns ahead: slower into a corner, a junction's turn or the turn round at a dead end.
      const may = Math.min(room, this.turnSpeed(d));
      d.v = may < d.v ? Math.max(may, d.v - BRAKE_MAX * dt) : Math.min(may, d.v + ACCEL * dt);
      if (gap <= 0) d.v = 0;
      d.held = room < d.cruise ? why : undefined;
      // Stopped for the gull: wait, and then the horn.
      if (d.held === 'gull' && d.v < 0.3) {
        d.waited += dt;
        const due = HORN_AFTER_S + d.horns * HORN_EVERY_S;
        if (d.horns < HORN_TIMES && d.waited >= due) {
          d.horns++;
          ctx.emit({ type: 'horn', at: { e: m.pose.e, n: m.pose.n, h: m.pose.h + 1 }, mover: m.id });
        }
      } else if (d.held !== 'gull') {
        d.waited = 0;
        d.horns = 0;
      }
      // (cars and people) Held by someone who does not get out of its way: after a while the driver turns round, as
      // at a dead end.
      d.personWait = (d.held === 'person' || d.off) && d.v < 0.1 ? d.personWait + dt : 0;
      d.off = false;
      if (d.personWait > PERSON_TURN_S && !d.backing) {
        d.personWait = 0;
        d.dir = d.dir === 1 ? -1 : 1;
        d.next = this.choose(d);
        if (d.claim !== undefined && this.claims.get(d.claim) === m.id) this.claims.delete(d.claim);
        d.claim = undefined;
      }
      d.stood = d.v < 0.05 ? d.stood + dt : 0;
      // handoff: (garrison) Stopped for the tank a while (nose to it, or behind it in its turn): the driver turns round
      // (as at a dead end), sooner if it is coming at them.
      const th = this.tankHeading?.();
      const facing = th !== undefined && Math.cos(th - d.at.heading) < 0;
      // (the lead) ... or held off its hull's side by `onTank`: the same wait, and the same way out of it.
      d.tankWait = ((d.forTank && gap <= 0.5) || d.byTank) && d.v < 0.1 ? (d.tankWait ?? 0) + dt : 0;
      if (d.backing || d.tankWait > (facing ? TANK_TURN_S : 2 * TANK_TURN_S)) {
        d.tankWait = 0;
        d.dir = d.dir === 1 ? -1 : 1;
        // Turned round, it is in the other lane: not if that puts it under the tank. Then it backs away up its own
        // lane, slowly, until it can turn there (the tank waits for it).
        const r = d.halfWid - 0.1;
        const under = [-d.halfLen + d.halfWid, 0, d.halfLen - d.halfWid].some((x) => {
          const q = this.lane(d, x);
          return this.keepOut!(q.e, q.n, r) === 2;
        });
        if (under) {
          d.dir = d.dir === 1 ? -1 : 1;
          const behind = d.dir > 0 ? d.s : this.segs[d.seg]!.len - d.s;
          let room = behind - d.halfLen;
          // (the lead) No road left behind it (it has just come over a junction, and the tank is turning in across
          // its nose): it backs to the junction and over it, onto the road it came off. Before, it stood there; the
          // tank backed off, came on again and stood, and neither moved again (a bus at the foot of Duke Street with
          // a Mini waiting on it, for as long as anyone watched).
          if (room <= 0.1 || d.backedOver) room = this.backOver(m, d, behind, room);
          d.backing = room > 0.1;
          if (d.backing) {
            d.v = 0;
            d.s -= d.dir * Math.min(room, TANK_BACK_MPS * dt);
          }
        } else {
          d.backing = false;
          d.backedOver = false;
          d.next = this.choose(d);
          if (d.claim !== undefined && this.claims.get(d.claim) === m.id) this.claims.delete(d.claim);
          d.claim = undefined;
        }
      }
      // (cars and people) With someone on foot near, the step is tried: its route and the stream are kept, to be put
      // back if it may not be taken.
      const near = this.near;
      const kept = this.kept;
      // (the lead) ... and with the tank's hull within its length: the same.
      const tankBy = this.keepOut !== undefined && this.keepOut(m.pose.e, m.pose.n, d.halfLen + 1.5) === 2;
      if (near.length || tankBy) {
        kept.seg = d.seg;
        kept.dir = d.dir;
        kept.s = d.s;
        kept.next = d.next;
        kept.prev = d.prev;
        kept.prevDir = d.prevDir;
        kept.cruise = d.cruise;
        kept.past = d.past;
        kept.rng = this.rng.state;
      }
      this.advance(d, d.v * dt);
      this.setAt(d);
      const p = this.poseOf(d);
      // (smooth) A jump smoothing did not foresee is taken up and let go as it drives on; the body comes round to
      // its heading at a rate a vehicle can turn at.
      const ds = Math.abs(d.v) * dt;
      let offE = d.offE;
      let offN = d.offN;
      if (d.sm && Math.hypot(p.e - d.sm.e, p.n - d.sm.n) > 1.8 * ds + 0.04) {
        offE += d.sm.e - p.e;
        offN += d.sm.n - p.n;
      }
      const rawE = offE;
      const rawN = offN;
      const k = Math.exp(-Math.max(ds, OFFSET_STILL_MPS * dt) / OFFSET_EASE_M);
      offE = Math.abs(offE) < 1e-4 ? 0 : offE * k;
      offN = Math.abs(offN) < 1e-4 ? 0 : offN * k;
      const yaw0 = d.yaw ?? p.heading;
      const turn = Math.atan2(Math.sin(p.heading - yaw0), Math.cos(p.heading - yaw0));
      const most = (TURN_STILL + Math.abs(d.v) / TURN_RADIUS_M) * dt;
      const yawTo = yaw0 + Math.max(-most, Math.min(most, turn));
      let yaw = Math.atan2(Math.sin(yawTo), Math.cos(yawTo));
      // (cars and people) Never onto a person: the step that would bring its body onto one (driven on, swung round,
      // or brought across to its lane) is not taken. It stands as it was; they are told, and get out of its way.
      const ontoPerson = near.length > 0 && this.onPerson(d, p.e + offE, p.n + offN, yaw, m.pose, near);
      // (the lead) Nor into the tank's hull: its lane may be clear of it while its body, still coming round to that
      // lane, is not (a bus turning about behind the tank swung its nose through the tank's tail).
      if (d.through && (!tankBy || this.intoTank(d, m.pose.e, m.pose.n, m.pose.heading) < 0)) d.through = false;
      let ontoTank = !ontoPerson && tankBy && !d.through && this.onTank(d, p.e + offE, p.n + offN, yaw, m.pose);
      // (the lead) Held off the hull by its coming round to its lane, or across to it (a standing vehicle turns on
      // the spot and slides to its lane, and beside the tank's bow that sweep clips the hull's corner): it drives on
      // along its lane as it stands, and comes round when it is clear. Frozen there instead, its tail in the tank's
      // way, it held the tank for a quarter of an hour.
      if (ontoTank) {
        const yawNow = Math.atan2(Math.sin(yaw0), Math.cos(yaw0));
        if (!this.onTank(d, p.e + rawE, p.n + rawN, yawNow, m.pose) && !(near.length > 0 && this.onPerson(d, p.e + rawE, p.n + rawN, yawNow, m.pose, near))) {
          offE = rawE;
          offN = rawN;
          yaw = yawNow;
          ontoTank = false;
        } else if ((d.byTankFor ?? 0) > TANK_YIELD_S) {
          // The last resort: the tank waits for it and it for the tank. It goes on, through the corner.
          d.through = true;
          d.byTankFor = 0;
          this.throughTank++;
          ontoTank = false;
        }
      } else if (!ontoPerson) d.byTankFor = 0;
      if (ontoPerson || ontoTank) {
        d.seg = kept.seg;
        d.dir = kept.dir;
        d.s = kept.s;
        d.next = kept.next;
        d.prev = kept.prev;
        d.prevDir = kept.prevDir;
        d.cruise = kept.cruise;
        d.past = kept.past;
        this.rng.state = kept.rng;
        this.setAt(d);
        d.v = 0;
        d.held = ontoTank ? 'car' : 'person';
        d.off = true;
        d.byTank = ontoTank;
        if (ontoTank) d.byTankFor = (d.byTankFor ?? 0) + dt;
        if (ontoPerson) this.heldOff++;
        continue;
      }
      d.byTank = false;
      if (d.sm) {
        d.sm.e = p.e;
        d.sm.n = p.n;
      } else d.sm = { e: p.e, n: p.n };
      d.offE = offE;
      d.offN = offN;
      d.yaw = yaw;
      d.swing = Math.cos(d.yaw - d.at.heading) < Math.cos(SWING);
      d.pathTick = -1;
      m.place(p.e + d.offE, p.n + d.offN, p.h, d.yaw, p.pitch);
    }
  }

  /**
   * Junctions are taken one at a time (where three roads and more meet): a vehicle claims the one at the end of its
   * road when it is within stopping distance of it and nothing ahead holds it short; while another has it, it waits
   * short of it. The claim goes when it is clear on the far side. Undefined: nothing to wait for.
   */
  private junction(m: Mover, d: Drive, room: number): { gap: number; by: string } | undefined {
    if (d.claim !== undefined) {
      if (d.past > d.halfLen * 2 + CLAIM_CLEAR_M) {
        if (this.claims.get(d.claim) === m.id) this.claims.delete(d.claim);
        d.claim = undefined;
      } else return undefined;
    }
    if (d.next < 0) return undefined;
    const seg = this.segs[d.seg]!;
    const node = d.dir > 0 ? seg.b : seg.a;
    if ((this.byNode.get(node)?.length ?? 0) < 3) return undefined;
    const left = (d.dir > 0 ? seg.len - d.s : d.s) - d.halfLen;
    if (left > (d.v * d.v) / (2 * BRAKE) + CLAIM_AHEAD_M) return undefined;
    const holder = this.claims.get(node);
    if (holder !== undefined && holder !== m.id) {
      // handoff: (garrison) Unless the one that has it has stopped for this one (it claimed it, and then this one came
      // across its way): then this one goes, its own way being clear of it (room), or the two would wait for ever, and
      // the tank behind them.
      // (cars and people) Or it has stopped for one that has stopped for this one, and so on round (three at the two
      // ends of a short road, each waiting for the next, once one of them had slowed for somebody on foot).
      if (!this.waitsFor(holder, m.id)) return { gap: left - CROSS_GAP_M - 2, by: holder };
    }
    // Held short of it by something else: no claim yet (the junction stays free for those who can use it).
    if (room < left + d.halfLen * 2) return undefined;
    this.claims.set(node, m.id);
    d.claim = node;
    d.past = -left;
    return undefined;
  }

  /**
   * Whether the vehicle named has stopped for `id`, or for one that has stopped for it, and so on (RING_MOST
   * vehicles at most): a ring of waiting, which whoever asks may break.
   */
  private waitsFor(from: string, id: string): boolean {
    let at = from;
    for (let k = 0; k < RING_MOST; k++) {
      const o = this.movers.find((x) => x.id === at);
      if (!o) return false;
      const od = this.d(o);
      if (od.v >= 0.1 || od.by === undefined) return false;
      if (od.by === id) return true;
      at = od.by;
    }
    return false;
  }

  /** handoff: (plots12) Whether the vehicle named waits, one after another, for `id`, and `id` is the first by its name of them all. */
  private firstOfRing(from: string, id: string): boolean {
    if (!this.waitsFor(from, id)) return false;
    for (let at: string | undefined = from; at !== undefined && at !== id; at = this.d(this.movers.find((x) => x.id === at)!).by) if (at < id) return false;
    return true;
  }

  /**
   * (the lead) The room (m) a vehicle backing away from the tank has when its own road has run out behind it: to the
   * junction it came over, and then, over it, along the road it came off (it is put on that road, to come back the
   * way it was going). None with another vehicle astern of it, or with no such road.
   */
  private backOver(m: Mover, d: Drive, behind: number, room: number): number {
    if (!this.clearAstern(m, d, ASTERN_M)) return 0;
    // On the road it came off already.
    if (room > 0.1) return room;
    const seg = this.segs[d.seg]!;
    const node = d.dir > 0 ? seg.a : seg.b;
    const ps = d.prev >= 0 && d.prev !== d.seg ? this.segs[d.prev] : undefined;
    if (!ps || (d.prevDir > 0 ? ps.b : ps.a) !== node) return 0;
    // To the junction itself, its middle on it (within what the caller takes for no room at all).
    if (behind > 0.12) return behind;
    // And over it.
    if (d.claim !== undefined && this.claims.get(d.claim) === m.id) this.claims.delete(d.claim);
    d.claim = undefined;
    d.next = d.seg;
    d.seg = d.prev;
    d.dir = d.prevDir;
    d.s = d.dir > 0 ? ps.len : 0;
    d.prev = -1;
    d.backedOver = true;
    this.backedOver++;
    return Math.max(0, ps.len - d.halfLen);
  }

  /** (the lead) Whether no other vehicle's body is within `reach` m astern of this one's tail, in its width. */
  private clearAstern(m: Mover, d: Drive, reach: number): boolean {
    const p = m.pose;
    const fe = Math.sin(p.heading);
    const fn = Math.cos(p.heading);
    for (const o of this.movers) {
      if (o === m || !o.active) continue;
      const q = o.pose;
      const re = q.e - p.e;
      const rn = q.n - p.n;
      if (Math.abs(re) > 24 || Math.abs(rn) > 24) continue;
      const od = this.d(o);
      const oe = Math.sin(q.heading) * od.halfLen;
      const on = Math.cos(q.heading) * od.halfLen;
      // The other's length at five places, whichever way it faces.
      for (let k = -2; k <= 2; k++) {
        const xe = re + (oe * k) / 2;
        const xn = rn + (on * k) / 2;
        const along = xe * fe + xn * fn;
        if (along < 0 && -along < d.halfLen + reach + od.halfWid && Math.abs(xe * fn - xn * fe) < d.halfWid + od.halfWid + 0.2) return false;
      }
    }
    return true;
  }

  /** On along its road; at its end, on to the next (chosen as it entered this one), or round at a dead end. */
  private advance(d: Drive, ds: number): void {
    if (d.claim !== undefined) d.past += ds;
    d.s += d.dir * ds;
    const seg = this.segs[d.seg]!;
    if (d.s >= 0 && d.s <= seg.len) return;
    const end = d.s > seg.len ? seg.b : seg.a;
    const over = d.s > seg.len ? d.s - seg.len : -d.s;
    if (d.next < 0) {
      // (smooth) Round at the dead end: the way behind it is this road, the way it came.
      d.prev = d.seg;
      d.prevDir = d.dir;
      d.dir = d.dir === 1 ? -1 : 1;
      d.s = d.s > seg.len ? seg.len - over : over;
      d.next = this.choose(d);
      return;
    }
    const ns = this.segs[d.next]!;
    d.prev = d.seg;
    d.prevDir = d.dir;
    d.seg = d.next;
    if (ns.a === end) {
      d.dir = 1;
      d.s = Math.min(over, ns.len);
    } else {
      d.dir = -1;
      d.s = Math.max(0, ns.len - over);
    }
    d.cruise = (this.o.plan.speeds[ns.c] ?? 7) * (0.8 + 0.3 * this.rng.next()) * (d.bus ? 0.7 : 1);
    d.next = this.choose(d);
  }
}
