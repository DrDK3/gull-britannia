/**
 * Round "garrison" (owner, 10 Dec 2026: "I need to see occassional Russian tanks patrolling the streets."): the
 * garrison's tank, Tank 217, on its rounds. A driver of its own on the movers' home (movers.ts), not one more vehicle of
 * the road traffic: it keeps to a fixed round of the streets it fits, not a random walk of the town's roads; it has a
 * timetable (out every few minutes, and gone again); it stops at the junctions however clear they are; and everything
 * else gives way to it, which the road traffic does not do for its own. Deterministic and DOM-free: the round is built
 * once from the street's plan, and the timetable comes from the seed.
 *
 * The round, a loop: down from the hill on the main road (the A379 from Townstal), along College Way, by the back
 * streets of the 'p' and 's' classes (6 m and more: the tank is 3.27 m over its tracks) to the foot of Duke Street, and
 * home up the Embankment and the main road, each divided road on its own side. Nothing narrower; nowhere near the old
 * town's lanes, the Lower Ferry's slip or Kingswear's railway. It pulls out round the bus at its stop and the coal
 * lorry in Mayor's Avenue (PULL_OUT). About 2 km, and a quarter of an hour with its stops; then away for four to seven
 * minutes. In a file whose own ground the round would cross (the parade, the station, the Embankment's files), it
 * drives a short round instead (SHORT_TURNS: down College Way and the North Embankment, home the same way), so that it
 * is seen in every file.
 *
 * Who gives way: the road traffic keeps out of the tank's way ahead (RoadTraffic `keepOut`), walkers wait at its edge
 * (Townsfolk `keepOut`), and the tank waits for anyone already in its way, the gull on its feet included (its
 * commander blows his whistle). It is solid and a platform: a gull may ride it, turret, gun and engine deck; after a
 * few seconds the commander notices, shoos it, and reports it in writing.
 *
 * The gun (owner, 14 Dec 2026: "Please have tanks attempt to fire at gulls if they are seen."). The mission tells the
 * driver where the commander last saw the gull (`target`: garrisonPlay.ts, which has the world and so the sight
 * lines); the driver does the rest. It halts, the turret comes round and the gun is laid (TRAVERSE_RPS, ELEVATE_RPS,
 * within ELEVATION), it holds its aim HOLD_S and never fires sooner than LAY_MIN_S after the warning, and then it
 * fires one practice round (chalk: the garrison is not trusted with anything else in the town), waits for the smoke,
 * stows the gun and drives on. ROUNDS_A_ROUND rounds a round of the streets, GUN_COOL_S between shots. A target lost
 * for LOST_S, out of the gun's elevation for OUT_S, or not still for GIVE_UP_S, and it stands down without a shot.
 * The turret's dome is round and stays with the hull's solids; the gun is a mover of its own ('garrison:gun'), a bar
 * that turns and lifts as it is drawn, so a gull can still perch on it and is carried round.
 */
import { Mover, type GarrisonEvent, type MoverContext, type MoverDriver } from './movers';
import type { RoadPlan } from './roadTraffic';
import { Rng } from './rng';
import { shapeFromData, type Shape, type ShapeData } from './scenery';
import type { V3 } from './world';

/**
 * Where the round begins and ends (on the main road coming down from Townstal: the game's street has no road it fits
 * further up, so it begins here in the game whatever is asked; the tests' street has, so this is where both begin),
 * and where it turns (Duke Street's foot).
 */
export const PATROL_FROM = { e: -494, n: 731 };
export const TURN_AT = { e: -284.4, n: 359.5 };
/**
 * Where it pulls out across the crown of the road, round something standing at its kerb (e, n; r, m: how far either
 * way it keeps out; off, m: how far left of the road's line it drives there, negative to its right): the Western National single-decker at its stop on the North Embankment, and the coal lorry by
 * Hawke's warehouses in Mayor's Avenue (src/render/period/street.ts), which stand the same on both presets.
 */
export const PULL_OUT: readonly { e: number; n: number; r: number; off: number }[] = [
  { e: -258.6, n: 530, r: 9, off: -0.9 },
  { e: -337, n: 554.5, r: 7, off: -1.4 },
];
/**
 * Where a short round may turn for home, in order (junctions of the roads it fits), in a file whose own ground the
 * full round would cross (the parade, the station, Sandquay's yard): it does a smaller round of the upper town and the
 * back streets instead, rather than none.
 */
export const SHORT_TURNS: readonly { e: number; n: number }[] = [
  // Half way along the North Embankment, then home up the Embankment and College Way. (The back streets'
  // junctions were tried: the way back down a back street is on the side its cars park, and the turns there put a
  // track over the kerb.)
  { e: -251.0, n: 627.9 },
  { e: -261.9, n: 628.9 },
];
/** The shortest short round worth driving (m). */
const SHORT_MIN_M = 1200;
/** Over how far it eases out and back (m). */
const PULL_EASE = 10;
/** The roads it keeps to: their classes, and the narrowest it fits (m). */
const TANK_ROADS = new Set(['p', 's']);
const MIN_WIDTH = 6;
/** Half its width over the tracks (m), and the room it keeps from the kerb (m). */
export const HALF_WID = 1.64;
const KERB_ROOM = 0.12;
/** Its hull, from its middle: to the nose and to the tail (m); the gun reaches on past the nose, over head height. */
export const HULL_HALF = 3.3;
/** Speeds (m/s): on the main roads, on the Embankments and the back streets, round a corner. Walking pace to 12 mph. */
const SPEED: Readonly<Record<string, number>> = { p: 5.2, s: 4.0 };
const CORNER_MPS = 2.2;
const ACCEL = 0.6;
const BRAKE = 1.4;
/** Stopped at each junction (s). */
const JUNCTION_S = 1.6;
/** Held by a car or a walker this long (s): it backs off BACK_M m at BACK_MPS to let them by. */
const HELD_PATIENCE_S = 10;
const BACK_M = 3;
const BACK_MPS = 0.7;
/**
 * (the lead) Still held when it has backed (s): it backs again this soon, twice at most (HELD_AGAIN), then at its
 * first patience again. A bus turning round in the road before it wants more than three metres.
 */
const HELD_AGAIN_S = 3;
/**
 * (the lead) How near its side a vehicle may stand as it backs (m). By 0.4, a queue in the next lane (0.37 to 0.41 m
 * from its side on the wide streets) was "behind it", and it could not back off for the one turning before it.
 */
const BESIDE_BACKING_M = 0.15;
const HELD_AGAIN = 2;
/** The path's samples (m). */
const STEP = 0.25;
/** How far along its way it keeps clear of others (m), beyond the room it needs to stop. */
const CLAIM_M = 10;
/** The timetable (s): the first round after this, and the time away between rounds. */
export const FIRST_S: readonly [number, number] = [40, 90];
export const AWAY_S: readonly [number, number] = [240, 420];
/**
 * U-6 (the fourth review: nobody met the tank in the first three minutes of any file). In a file that asks for it
 * (`reset`'s `early`: File 1 and free flight, whose players begin by the foot of Duke Street), the first round begins
 * EARLY_LEAD_M short of where it turns there and sets out EARLY_S after the start, or as soon after as the file allows
 * (`allowed`: in File 1, when the gull first leaves the nest). It comes out of Duke Street across the player's view,
 * past the first perch and Dartmouth station and home along the Embankment. Later rounds are as ever, from the hill.
 * (The lead) At 110 m and after the lessons it turned north as a brisk player flew south, and passed behind them:
 * 50 m is the longest lead hidden from the nest and from the air between the nest and the perch, and it sets out as
 * the gull leaves the nest (a second into free flight, 180 m off behind the houses), so nobody sees it arrive.
 */
export const EARLY_LEAD_M = 50;
export const EARLY_S: readonly [number, number] = [0.5, 1.5];
/**
 * (the lead) How long a round's start waits for its place to be clear of whatever moves (s): it comes onto the road
 * from nowhere, and a car waiting at the junction there, or someone crossing, was under its hull as it came (the car
 * sat in it for eighteen seconds). After this long it sets out all the same, so no round is ever lost to it.
 */
export const START_WAIT_S = 40;
/** A gull riding it is noticed after this long (s); the report follows (s). */
export const NOTICE_RIDE_S = 2.5;
/** How far a standing gull's feet reach from its middle (m): the gull's own radius (gull.ts). */
const RIDER_FOOT_M = 0.3;
const REPORT_AFTER_S = 2.5;
/** A gull in the way on its feet: the whistle after this long (s), then again, three times at most. */
const WHISTLE_S = 2;
const WHISTLE_EVERY_S = 6;
/** How far off the gull first sees it (m), for Mother. */
const SEEN_M = 90;
/** How far the tank goes for its tracks to move on a phase (m): src/render/period/vehicles.ts TRACK_PHASE_M. */
export const TRACK_PHASE_M = (0.41 * 2 * Math.PI) / 15;

// ------------------------------------------------------------------ the gun (owner, 14 Dec 2026)

/** What the gun is doing: stowed, being laid on the gull, the smoke after a shot, coming back to its rest. */
export type GunState = 'rest' | 'laying' | 'smoke' | 'stow';
/** Why it stood down without a shot: the gull out of sight, over (or under) what the gun can be laid to, or never still. */
export type StandDown = 'lost' | 'high' | 'low' | 'restless';
/**
 * The turret ring's centre and the gun's trunnions in the tank's frame (m: bow at −z from the hull's middle, y from
 * the road), and from the trunnions to the muzzle: as the model has them (src/render/period/vehicles.ts TANK_GUN,
 * which tests/gull/tankGun.test.ts holds to these).
 */
export const TURRET_Z = -0.675;
export const TRUNNION = { z: -1.645, y: 1.88 } as const;
export const BARREL_M = 4.51;
/** The turret's traverse and the gun's elevation (rad/s), and the elevation's limits (rad: −3° to +18°). */
export const TRAVERSE_RPS = 0.4;
export const ELEVATE_RPS = 0.22;
export const ELEVATION: readonly [number, number] = [-0.052, 0.314];
/** Over the engine deck (the turret more than this far round, rad) the gun is not let below the level. */
const REAR_ARC = 2.0;
/** Laid: within this of the line to the target (rad), for HOLD_S, and never sooner than LAY_MIN_S after the warning. */
export const ALIGN_RAD = 0.035;
export const HOLD_S = 0.7;
export const LAY_MIN_S = 3.5;
/** It gives up: the target out of sight this long, out of the gun's elevation this long, or not laid on in this long (s). */
export const LOST_S = 2;
export const OUT_S = 3.5;
export const GIVE_UP_S = 10;
/** After a shot: the smoke clears (s); then the gun is stowed, and it drives on once the turret is within STOW_RAD. */
export const SMOKE_S = 2.2;
const STOW_RAD = 0.35;
/** Between engagements (s), and the practice rounds it carries on a round of the streets. */
export const GUN_COOL_S = 25;
export const ROUNDS_A_ROUND = 3;
/** The gun's recoil runs out in this long (s: for the drawing). */
const RECOIL_S = 0.6;
/** The barrel as a solid: half its width, and its under and upper sides from the road at rest (m). */
const BARREL = { half: 0.1, y0: 1.76, y1: 1.98 } as const;

/**
 * The tank's measured shape without its gun (the measured shape is a field of columns from the road up, so the gun at
 * rest was a wall 0.2 m thick ahead of the hull): the gun's columns are taken out, and the glacis under it put back at
 * the height of the hull beside it.
 */
export function hullWithoutGun(d: ShapeData): ShapeData {
  const isGun = (b: readonly number[]) => Math.abs(b[0]!) <= 0.16 && Math.abs(b[1]!) <= 0.16 && b[3]! <= TRUNNION.z - 0.3;
  const gun = d.b.filter(isGun);
  if (!gun.length) return d;
  const hull = d.b.filter((b) => !isGun(b));
  const half = Math.max(...gun.map((b) => Math.max(-b[0]!, b[1]!)));
  const fill: number[][] = [];
  // Each slice of the hull that ends at the gun's side: the same height across under the gun.
  for (const b of hull) {
    if (Math.abs(b[1]! + half) > 0.06 || b[0]! >= b[1]!) continue;
    if (!gun.some((g) => g[2]! <= b[2]! + 1e-6 && g[3]! >= b[3]! - 1e-6)) continue;
    fill.push([b[1]!, -b[1]!, b[2]!, b[3]!, b[4]!, b[5]!]);
  }
  return { b: [...hull, ...fill], p: d.p };
}

/**
 * The gun as a solid of its own: a bar from the mantlet to the muzzle, in the frame of the turret ring's centre, in
 * GUN_PIECES lengths (a mover's box stays level and is lifted by its middle: short lengths follow a gun that is
 * laid upwards to a hand's breadth).
 */
const GUN_PIECES = 6;
export function gunShape(): ShapeData {
  const z1 = TRUNNION.z - TURRET_Z - 0.3;
  const z0 = TRUNNION.z - TURRET_Z - BARREL_M;
  const b: number[][] = [];
  for (let k = 0; k < GUN_PIECES; k++) b.push([-BARREL.half, BARREL.half, z0 + ((z1 - z0) * k) / GUN_PIECES, z0 + ((z1 - z0) * (k + 1)) / GUN_PIECES, BARREL.y0, BARREL.y1]);
  return { b, p: [] };
}

export interface TankPatrolInput {
  plan: RoadPlan;
  /** The tank's shape (moverShapes.json `vehicles.tank`). */
  shape: ShapeData;
  /** The road's surface at (e, n) (m ODN). */
  roadAt: (e: number, n: number) => number;
  /** The movers it waits for when they are in its way: the road traffic, the people. */
  others?: readonly (readonly Mover[])[];
  seed?: number;
}

interface Sample {
  e: number;
  n: number;
  heading: number;
  /** The most it may do here (m/s). */
  vmax: number;
}

/** A round: its path, stops, where it turns, its length, and its heights on the road (cached as they are asked for). */
interface Round {
  path: Sample[];
  stops: number[];
  turnAt: number;
  length: number;
  heights: Map<number, { h: number; pitch: number }>;
  name: string;
}

const nodeKey = (p: readonly [number, number]) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A road as a line: its points, their running length, and its ends' nodes. */
interface Road {
  i: number;
  c: string;
  pts: readonly (readonly [number, number])[];
  cum: number[];
  len: number;
  a: string;
  b: string;
}

function roadOf(i: number, c: string, pts: readonly (readonly [number, number])[]): Road {
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1]! + Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]));
  return { i, c, pts, cum, len: cum[cum.length - 1]!, a: nodeKey(pts[0]!), b: nodeKey(pts[pts.length - 1]!) };
}

function pointOn(r: Road, s: number): { e: number; n: number; de: number; dn: number } {
  const x = Math.max(0, Math.min(r.len, s));
  let k = 1;
  while (k < r.cum.length - 1 && r.cum[k]! < x) k++;
  const p0 = r.pts[k - 1]!;
  const p1 = r.pts[k]!;
  const l = r.cum[k]! - r.cum[k - 1]! || 1;
  const f = (x - r.cum[k - 1]!) / l;
  return { e: p0[0] + (p1[0] - p0[0]) * f, n: p0[1] + (p1[1] - p0[1]) * f, de: (p1[0] - p0[0]) / l, dn: (p1[1] - p0[1]) / l };
}

/** The nearest point of a road to (e, n): how far along it, and how far off. */
function nearestOn(r: Road, e: number, n: number): { s: number; d: number } {
  let best = { s: 0, d: Infinity };
  for (let k = 1; k < r.pts.length; k++) {
    const [ae, an] = r.pts[k - 1]!;
    const [be, bn] = r.pts[k]!;
    const le = be - ae;
    const ln = bn - an;
    const l2 = le * le + ln * ln || 1;
    const t = Math.max(0, Math.min(1, ((e - ae) * le + (n - an) * ln) / l2));
    const d = Math.hypot(ae + le * t - e, an + ln * t - n);
    if (d < best.d) best = { s: r.cum[k - 1]! + t * Math.sqrt(l2), d };
  }
  return best;
}

/** A leg of the round: along a road from s0 to s1 (either way). */
interface Leg {
  road: Road;
  s0: number;
  s1: number;
}

/** A point on a road: how far along it (m). */
interface Pt {
  road: Road;
  s: number;
}

/** What a road already on the way back costs on the way out: this many times its length, and this much more (m). */
const TWICE_X = 2.5;
const TWIN_COST = 40;

/** The shortest way along roads from one point to another (Dijkstra over the roads' ends), roads in `twice` dearer. */
function shortest(byNode: ReadonlyMap<string, readonly Road[]>, from: Pt, to: Pt, twice: ReadonlySet<Road>): Leg[] {
  const fr = from.road;
  const dist = new Map<string, number>([
    [fr.a, from.s],
    [fr.b, fr.len - from.s],
  ]);
  const via = new Map<string, { road: Road; from: string }>();
  const done = new Set<string>();
  const open = [fr.a, fr.b];
  while (open.length) {
    open.sort((x, y) => dist.get(x)! - dist.get(y)!);
    const k = open.shift()!;
    if (done.has(k)) continue;
    done.add(k);
    for (const r of byNode.get(k) ?? []) {
      const next = r.a === k ? r.b : r.a;
      const d = dist.get(k)! + (twice.has(r) ? r.len * TWICE_X + TWIN_COST : r.len);
      if (d < (dist.get(next) ?? Infinity)) {
        dist.set(next, d);
        via.set(next, { road: r, from: k });
        open.push(next);
      }
    }
  }
  // Onto the last road from either of its ends; or along the one road, if both points are on it.
  const tr = to.road;
  const viaA = (dist.get(tr.a) ?? Infinity) + to.s;
  const viaB = (dist.get(tr.b) ?? Infinity) + tr.len - to.s;
  const direct = fr === tr ? Math.abs(to.s - from.s) : Infinity;
  if (direct <= Math.min(viaA, viaB)) return [{ road: fr, s0: from.s, s1: to.s }];
  if (Math.min(viaA, viaB) === Infinity) throw new Error('tankPatrol: no way round on roads it fits');
  let k = viaA <= viaB ? tr.a : tr.b;
  const legs: Leg[] = [{ road: tr, s0: k === tr.a ? 0 : tr.len, s1: to.s }];
  while (via.has(k)) {
    const v = via.get(k)!;
    legs.unshift({ road: v.road, s0: v.road.a === v.from ? 0 : v.road.len, s1: v.road.a === v.from ? v.road.len : 0 });
    k = v.from;
  }
  legs.unshift({ road: fr, s0: from.s, s1: k === fr.a ? 0 : fr.len });
  return legs.filter((l, i) => i === 0 || Math.abs(l.s1 - l.s0) > 1e-6);
}

export class TankPatrol implements MoverDriver {
  readonly name = 'garrison';
  readonly tank: Mover;
  readonly movers: Mover[];
  /** The round, sampled every STEP m: its middle's path, out, the turn, and back. */
  path: Sample[] = [];
  /** Where it stops on the way (sample indices, in order): the junctions, and each change of direction in the turn. */
  stops: number[] = [];
  /** The sample where it turns for home (TURN_AT). */
  turnAt = 0;
  /** The length of the round (m). */
  length = 0;
  /** Which round it drives in this file: 'full' (to Duke Street's foot), or a short one (`short@e,n`, where it turns). */
  roundName = 'full';
  /** In this file: its round is clear of the file's own ground. */
  enabled = true;
  /** It may set out now (the mission says: not in a file's lessons). A round already out goes on. */
  allowed = true;
  /** This file's first round is brought forward (reset's `early`, on the full round). */
  early = false;
  /** (U-6) Where along the round the next round begins (m): part of the way along for an early first round. */
  private startAt = 0;
  /** Where it is along the round (m), how fast it is going (m/s), how far it has gone in all (m: the tracks' phase). */
  s = 0;
  v = 0;
  odometer = 0;
  /** Rounds begun, and seconds since the file began (the movers' clock as this driver has been stepped). */
  rounds = 0;
  t = 0;
  /** When the next round begins (s). */
  nextAt = 0;
  /** What it is waiting for now: a stop, someone in its way, its own gun, or nothing. */
  held: 'stop' | 'gull' | 'car' | 'person' | 'gun' | 'orders' | undefined;
  /** (pushback, D163) A file's own beat has it stand at this place along the round (m) until this is cleared. */
  holdAt: number | undefined;
  /** Who it is waiting for (a mover's id), if anyone. */
  heldBy: string | undefined;
  /** What the gull has done to it this file: rides noticed, and whether Mother has seen it yet. */
  readonly stats = { rides: 0, whistles: 0, seen: false, waitedS: 0, backed: 0, lays: 0, shots: 0, stoodDown: 0 };
  /** The gun as a solid: it turns with the turret and lifts with the elevation (placeGun). */
  readonly gunMover: Mover;
  /**
   * Where the commander last saw the gull (m ODN), from the mission each step (GarrisonPlay.gunnery): the gun is laid
   * on it. Nothing: no gull in his sight, or the mission will not have it (a file's lessons, a file with no gunnery).
   */
  target: V3 | undefined;
  /**
   * The gun now: its state; the turret's traverse from the bow (rad, clockwise from above) and the gun's elevation
   * over the hull's deck (rad); its recoil (1 at the shot, running out to 0); the rounds left this round of the
   * streets; how long it has been laying, laid, without its target and out of its elevation (s).
   */
  readonly gun = { state: 'rest' as GunState, traverse: 0, elevation: 0, recoil: 0, rounds: ROUNDS_A_ROUND, layT: 0, laid: 0, lostT: 0, outT: 0, smokeT: 0, coolUntil: 0 };
  private rng: Rng;
  private readonly seed: number;
  private nextStop = 0;
  private stopT = 0;
  private gullWait = 0;
  /** How long a car or a walker has held it, and how far it still has to back off to let them by (m). */
  private heldWait = 0;
  /** (the lead) How long this round's start has waited for its place to be clear (s; START_WAIT_S). */
  private startWait = 0;
  private backOff = 0;
  /** (the lead) How many times it has backed since it last drove on (HELD_AGAIN_S). */
  private backedHeld = 0;
  private whistles = 0;
  /** A gull is on it now (hull, turret or gun). */
  ridden = false;
  private rideT = 0;
  private shooed = -1;
  private heights = new Map<number, { h: number; pitch: number }>();
  /** The rounds built so far, by the roads they keep off (the full round under ''). */
  private readonly rounds_ = new Map<string, Round | null>();
  private roads: Road[] = [];
  private junctions = new Set<string>();
  private readonly halfLen: number;
  private readonly front: number;
  private closed: readonly { e: number; n: number; r: number }[] = [];

  constructor(private readonly o: TankPatrolInput) {
    this.seed = o.seed ?? 217;
    this.rng = new Rng(this.seed);
    const shape: Shape = shapeFromData(o.shape);
    let z0 = 0;
    let z1 = 0;
    for (const b of shape.boxes) {
      z0 = Math.min(z0, b.z0);
      z1 = Math.max(z1, b.z1);
    }
    this.front = -z0;
    this.halfLen = Math.max(HULL_HALF, z1);
    // The hull and turret are one solid; the gun is its own, so that it turns (hullWithoutGun, gunShape).
    this.tank = new Mover({ id: 'garrison:tank', kind: 'tank', shape: shapeFromData(hullWithoutGun(o.shape)), tag: 'car', sight: true });
    this.tank.data = { halfLen: this.halfLen, halfWid: HALF_WID };
    this.tank.active = false;
    this.gunMover = new Mover({ id: 'garrison:gun', kind: 'tank', shape: shapeFromData(gunShape()), tag: 'car', sight: false });
    this.gunMover.active = false;
    this.movers = [this.tank, this.gunMover];
    this.prepare();
    this.use(this.build(TURN_AT, new Set())!, 'full');
    this.rounds_.set('', { path: this.path, stops: this.stops, turnAt: this.turnAt, length: this.length, heights: this.heights, name: 'full' });
    this.reset([]);
  }

  // ------------------------------------------------------------------ the round

  /**
   * The round on the roads it fits: the way back from where it turns for home (TURN_AT) to PATROL_FROM, the shortest;
   * and the way out, the shortest that keeps off the way back where there is another way (a divided road is driven on
   * its own side each way; Duke Street's foot is come to by the back streets and left by the Embankment).
   */
  private route(turn: { e: number; n: number }, shut: ReadonlySet<number>): { legs: Leg[]; backLegs: Leg[] } {
    const roads = this.roads.filter((r) => !shut.has(r.i));
    const byNode = new Map<string, Road[]>();
    for (const r of roads) for (const k of [r.a, r.b]) byNode.set(k, [...(byNode.get(k) ?? []), r]);
    // Where it starts: the nearest of its roads to PATROL_FROM.
    let start: Pt | undefined;
    let best = Infinity;
    for (const r of roads) {
      const q = nearestOn(r, PATROL_FROM.e, PATROL_FROM.n);
      if (q.d < best) {
        best = q.d;
        start = { road: r, s: q.s };
      }
    }
    const goal = nodeKey([turn.e, turn.n]);
    const at = byNode.get(goal)?.[0];
    if (!start || !at) throw new Error('tankPatrol: no round (the street plan has no roads it fits there)');
    // (A short round turns at a junction: come to by one road and left by another, never back up the road it came.)
    const turnPt: Pt = { road: at, s: at.a === goal ? 0 : at.len };
    const backLegs = shortest(byNode, turnPt, start, new Set());
    const legs = shortest(byNode, start, turnPt, new Set(backLegs.map((l) => l.road)));
    if (legs[legs.length - 1]!.road === backLegs[0]!.road && shut.size) throw new Error('tankPatrol: no turn there');
    return { legs, backLegs };
  }

  /** The lane's offset from a road's line (m, to the left): as far left as it fits, keeping off the kerb. */
  private offsetFor(c: string): number {
    const w = this.o.plan.widths[c] ?? MIN_WIDTH;
    return Math.max(0, Math.min(1.6, w / 2 - HALF_WID - KERB_ROOM));
  }

  /** The middle's path along legs, kept left of the way it goes; the junctions it stops at (sample indices). */
  private lane(legs: readonly Leg[], junctions: ReadonlySet<string>): { pts: { e: number; n: number; vmax: number }[]; stopAt: number[] } {
    const pts: { e: number; n: number; vmax: number }[] = [];
    const stopAt: number[] = [];
    for (const [li, leg] of legs.entries()) {
      const dir = leg.s1 >= leg.s0 ? 1 : -1;
      const len = Math.abs(leg.s1 - leg.s0);
      const off = this.offsetFor(leg.road.c);
      const vmax = SPEED[leg.road.c] ?? 4;
      for (let x = li === 0 ? 0 : STEP; x <= len + 1e-6; x += STEP) {
        const p = pointOn(leg.road, leg.s0 + dir * x);
        const de = p.de * dir;
        const dn = p.dn * dir;
        let o = off;
        for (const q of PULL_OUT) {
          const f = Math.min(1, Math.max(0, (Math.hypot(p.e - q.e, p.n - q.n) - q.r) / PULL_EASE));
          o = Math.min(o, q.off + (off - q.off) * f);
        }
        pts.push({ e: p.e - dn * o, n: p.n + de * o, vmax });
      }
      const endPt = leg.road.pts[dir > 0 ? leg.road.pts.length - 1 : 0]!;
      if (li < legs.length - 1 && junctions.has(nodeKey(endPt))) stopAt.push(pts.length - 1);
    }
    // Smooth the corners where the legs meet (each leg kept left of its own line).
    const sm = pts.map((p, i) => {
      let e = 0;
      let n = 0;
      let c = 0;
      for (let j = Math.max(0, i - 8); j <= Math.min(pts.length - 1, i + 8); j++) {
        e += pts[j]!.e;
        n += pts[j]!.n;
        c++;
      }
      return { e: e / c, n: n / c, vmax: p.vmax };
    });
    return { pts: sm, stopAt };
  }

  /** The roads it fits, and the junctions (where three or more of the town's driven roads meet). */
  private prepare(): void {
    const plan = this.o.plan;
    for (const i of plan.drive) {
      const sg = plan.segs[i]!;
      if (!TANK_ROADS.has(sg.c) || (plan.widths[sg.c] ?? 0) < MIN_WIDTH) continue;
      this.roads.push(roadOf(i, sg.c, sg.pts));
    }
    const count = new Map<string, number>();
    for (const i of plan.drive) {
      const sg = plan.segs[i]!;
      for (const p of [sg.pts[0]!, sg.pts[sg.pts.length - 1]!]) count.set(nodeKey(p), (count.get(nodeKey(p)) ?? 0) + 1);
    }
    this.junctions = new Set([...count].filter(([, c]) => c >= 3).map(([k]) => k));
  }

  /** A round that turns for home at `turn`, on the roads it fits less those `shut`; undefined if there is none. */
  private build(turn: { e: number; n: number }, shut: ReadonlySet<number>): Round | undefined {
    let route: { legs: Leg[]; backLegs: Leg[] };
    try {
      route = this.route(turn, shut);
    } catch {
      return undefined;
    }
    const { legs, backLegs } = route;
    const round = this.lane([...legs, ...backLegs], this.junctions);
    const path: Sample[] = round.pts.map((p) => ({ e: p.e, n: p.n, heading: 0, vmax: p.vmax }));
    // Headings from the path itself.
    for (let i = 0; i < path.length; i++) {
      const a = path[Math.max(0, i - 4)]!;
      const b = path[Math.min(path.length - 1, i + 4)]!;
      path[i]!.heading = Math.atan2(b.e - a.e, b.n - a.n);
    }
    const stops: number[] = [];
    for (const i of round.stopAt) if (!stops.length || i > stops[stops.length - 1]!) stops.push(i);
    // Where it turns for home: the end of the way out.
    let k = 0;
    for (const l of legs) k += Math.round(Math.abs(l.s1 - l.s0) / STEP);
    // Slow round the corners: where the way turns more than 0.35 rad within 8 m.
    for (let i = 0; i < path.length; i++) {
      const p = path[i]!;
      if (p.vmax <= CORNER_MPS) continue;
      const a = path[Math.max(0, i - 16)]!;
      const b = path[Math.min(path.length - 1, i + 16)]!;
      if (Math.abs(wrap(b.heading - a.heading)) > 0.35) p.vmax = Math.min(p.vmax, CORNER_MPS);
    }
    return { path, stops, turnAt: Math.min(path.length - 1, k), length: (path.length - 1) * STEP, heights: new Map(), name: '' };
  }

  private use(r: Round, name: string): void {
    this.path = r.path;
    this.stops = r.stops;
    this.turnAt = r.turnAt;
    this.length = r.length;
    this.heights = r.heights;
    this.roundName = name;
  }

  /** Whether a path keeps off the closed ground. */
  private static clear(path: readonly Sample[], closed: readonly { e: number; n: number; r: number }[]): boolean {
    return !path.some((p) => closed.some((a) => (p.e - a.e) ** 2 + (p.n - a.n) ** 2 < (a.r + HALF_WID + 2) ** 2));
  }

  /**
   * The round for a file: the full round if it keeps off the file's own ground; or else a short round, with the roads
   * that cross that ground shut, turning for home at the first of SHORT_TURNS it can reach and leave by another road
   * (at least SHORT_MIN_M long); or none.
   */
  private roundFor(closed: readonly { e: number; n: number; r: number }[]): { r: Round; name: string } | undefined {
    const full = this.rounds_.get('')!;
    if (TankPatrol.clear(full.path, closed)) return { r: full, name: 'full' };
    const near = (r: Road) => r.pts.some(([e, n]) => closed.some((a) => (e - a.e) ** 2 + (n - a.n) ** 2 < (a.r + HALF_WID + 2 + 3) ** 2));
    const shut = new Set(this.roads.filter(near).map((r) => r.i));
    for (const t of SHORT_TURNS) {
      const key = `${[...shut].sort((a, b) => a - b).join(',')}@${t.e},${t.n}`;
      let r = this.rounds_.get(key);
      if (r === undefined) {
        r = this.build(t, shut) ?? null;
        this.rounds_.set(key, r);
      }
      if (r && r.length >= SHORT_MIN_M && TankPatrol.clear(r.path, closed)) return { r, name: `short@${t.e},${t.n}` };
    }
    return undefined;
  }

  /**
   * Where its hull ever goes: whether its body would come within `r` of (e, n) on the full round or on a short round
   * (each of SHORT_TURNS, with no road shut: a file's own short round is one of these, since the roads a file shuts
   * are about its own ground and the short rounds keep to the north of it). The street's plan stands nobody of the
   * crowd there (StreetLife.standAt, src/render/population.ts). A walker gets out of its way and a car drives on, but
   * a man talking at a kerb stands where he is: the tank waited for one on the Boat Float's quay, backed off, came on
   * again, and never got home.
   */
  sweep(): (e: number, n: number, r: number) => boolean {
    const CELL = 8;
    const cells = new Map<number, number[]>();
    const paths = [this.rounds_.get('')!.path, ...SHORT_TURNS.map((t) => this.build(t, new Set())?.path ?? [])];
    for (const path of paths) {
      // Every second sample: half a metre apart, which the test below allows for along the hull.
      for (let i = 0; i < path.length; i += 2) {
        const p = path[i]!;
        const k = Math.floor(p.e / CELL) * 100003 + Math.floor(p.n / CELL);
        let list = cells.get(k);
        if (!list) cells.set(k, (list = []));
        list.push(p.e, p.n, Math.sin(p.heading), Math.cos(p.heading));
      }
    }
    return (e, n, r) => {
      const ce = Math.floor(e / CELL);
      const cn = Math.floor(n / CELL);
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const list = cells.get((ce + i) * 100003 + cn + j);
          if (!list) continue;
          for (let q = 0; q < list.length; q += 4) {
            const de = e - list[q]!;
            const dn = n - list[q + 1]!;
            const fe = list[q + 2]!;
            const fn = list[q + 3]!;
            if (Math.abs(de * fe + dn * fn) <= HULL_HALF + r + 0.25 && Math.abs(de * fn - dn * fe) <= HALF_WID + r) return true;
          }
        }
      }
      return false;
    };
  }

  // ------------------------------------------------------------------ the timetable

  /**
   * Back to the start of a file: away, the first round from the seed, kept off the file's own ground. `early` (U-6):
   * the first round begins by the station, soon after the start (EARLY_LEAD_M, EARLY_S), if the file's round is the
   * full one.
   */
  reset(closed: readonly { e: number; n: number; r: number }[], early = false): void {
    this.rng = new Rng(this.seed);
    this.closed = closed;
    const round = this.roundFor(closed);
    this.enabled = !!round;
    if (round) this.use(round.r, round.name);
    this.t = 0;
    this.s = 0;
    this.v = 0;
    this.rounds = 0;
    this.held = undefined;
    this.tank.active = false;
    this.gunMover.active = false;
    this.target = undefined;
    this.holdAt = undefined;
    this.stowAtOnce();
    this.gun.coolUntil = 0;
    this.stats.lays = 0;
    this.stats.shots = 0;
    this.stats.stoodDown = 0;
    this.nextAt = this.rng.range(FIRST_S[0], FIRST_S[1]);
    this.startAt = 0;
    this.startWait = 0;
    this.allowed = true;
    this.early = early && this.roundName === 'full';
    if (this.early) {
      this.nextAt = EARLY_S[0] + (this.nextAt - FIRST_S[0]) * ((EARLY_S[1] - EARLY_S[0]) / (FIRST_S[1] - FIRST_S[0]));
      this.startAt = Math.max(0, this.turnAt * STEP - EARLY_LEAD_M);
    }
    this.stats.rides = 0;
    this.stats.whistles = 0;
    this.stats.seen = false;
    this.stats.waitedS = 0;
    this.stats.backed = 0;
  }

  /** Whether the file's own ground was closed to it (for the tests). */
  get closedTo(): readonly { e: number; n: number; r: number }[] {
    return this.closed;
  }

  /** Begin a round now (the tests, and a file that wants it on cue). */
  setOut(): void {
    if (!this.enabled) return;
    const from = this.startAt;
    this.startAt = 0;
    this.startWait = 0;
    this.s = from;
    this.v = 0;
    this.backOff = 0;
    this.backedHeld = 0;
    this.heldWait = 0;
    this.nextStop = 0;
    while (this.nextStop < this.stops.length && this.stops[this.nextStop]! * STEP < from) this.nextStop++;
    this.stopT = 0;
    this.rounds++;
    this.tank.active = true;
    const p = this.poseAt(from);
    this.tank.teleport(p.e, p.n, p.h, p.heading, p.pitch);
    this.stowAtOnce();
    this.gun.rounds = ROUNDS_A_ROUND;
    this.gunMover.active = true;
    this.placeGun(true);
  }

  /** (pushback, D163) Where it would be with this far to go to where it turns for home (m), on the full round only. */
  shortOfTurn(lead: number): { s: number; at: V3 } | undefined {
    if (!this.enabled || this.roundName !== 'full') return undefined;
    const s = Math.max(0, this.turnAt * STEP - lead);
    const p = this.poseAt(s);
    return { s, at: { e: p.e, n: p.n, h: p.h } };
  }

  /**
   * (pushback, D163) Round again: a new round begun `lead` m short of the turn, wherever it was (a file's own beat; the
   * caller sees to it that nobody is looking at either place). Not while anything stands or drives where it would be,
   * or within `room` m before and behind: false, and nothing has changed.
   */
  roundAgain(lead: number, room = 6): boolean {
    const to = this.shortOfTurn(lead);
    if (!to) return false;
    const p = this.poseAt(to.s);
    const fe = Math.sin(p.heading);
    const fn = Math.cos(p.heading);
    for (const list of this.o.others ?? []) {
      for (const m of list) {
        if (!m.active || m.hidden || m === this.tank) continue;
        const de = m.pose.e - p.e;
        const dn = m.pose.n - p.n;
        const half = m.kind === 'person' ? 0.3 : ((m.data as { halfLen?: number }).halfLen ?? m.radius);
        if (Math.abs(de * fe + dn * fn) < HULL_HALF + room + half && Math.abs(de * fn - dn * fe) < HALF_WID + (m.kind === 'person' ? 0.6 : 1.1)) return false;
      }
    }
    this.startAt = to.s;
    this.setOut();
    return true;
  }

  /** The tracks' phase now (0, 1, 2), for the drawing. */
  get phase(): number {
    const k = Math.floor(this.odometer / TRACK_PHASE_M) % 3;
    return k < 0 ? k + 3 : k;
  }

  // ------------------------------------------------------------------ where it is

  private sampleAt(s: number): { i: number; f: number } {
    const x = Math.max(0, Math.min(this.length, s)) / STEP;
    const i = Math.min(this.path.length - 2, Math.floor(x));
    return { i, f: x - i };
  }

  /** Its middle's place on the road at `s` along the round: on the road under its two axles, pitched to them. */
  poseAt(s: number): { e: number; n: number; h: number; heading: number; pitch: number } {
    const { i, f } = this.sampleAt(s);
    const a = this.path[i]!;
    const b = this.path[i + 1]!;
    const e = a.e + (b.e - a.e) * f;
    const n = a.n + (b.n - a.n) * f;
    const heading = a.heading + wrap(b.heading - a.heading) * f;
    const k = f < 0.5 ? i : i + 1;
    let hp = this.heights.get(k);
    if (!hp) {
      const p = this.path[k]!;
      const fe = Math.sin(p.heading) * 2.1;
      const fn = Math.cos(p.heading) * 2.1;
      const front = this.o.roadAt(p.e + fe, p.n + fn);
      const rear = this.o.roadAt(p.e - fe, p.n - fn);
      hp = { h: (front + rear) / 2 + 0.02, pitch: Math.max(-0.3, Math.min(0.3, Math.atan2(front - rear, 4.2))) };
      this.heights.set(k, hp);
    }
    return { e, n, h: hp.h, heading, pitch: hp.pitch };
  }

  /**
   * Whether (e, n) is in its way, `r` m round it: 2 under it now, 1 under it as it will be along the next CLAIM_M m of
   * its round and the room it needs to stop (all of the turn, once it is in it), 0 not. The road traffic and the
   * walkers keep out of this; what is in it already goes on out of it, but never into its body.
   */
  keepOut(e: number, n: number, r: number): number {
    const t = this.tank;
    if (!t.active || t.hidden) return 0;
    const p = t.pose;
    const reach = this.halfLen + CLAIM_M + (this.v * this.v) / (2 * BRAKE) + 4 + r;
    if (Math.abs(e - p.e) > reach || Math.abs(n - p.n) > reach) return 0;
    if (this.bodyHolds(this.s, e, n, r)) return 2;
    const to = this.s + CLAIM_M + (this.v * this.v) / (2 * BRAKE);
    // (cars and people) Every half metre, as `inTheWay` looks: in a tight turn its bow's corner swings 0.8 m for a
    // metre of its round, and at a metre a place it would sweep read as clear (one stood aside there, and it came on
    // and backed off for ten minutes).
    for (let s = this.s + 0.5; s <= Math.min(this.length, to); s += 0.5) {
      if (this.bodyHolds(s, e, n, r)) return 1;
    }
    return 0;
  }

  /** Whether its body at `s` along the round (hull, the gun not counted: it is over head height) is within r of (e, n). */
  /**
   * (the lead) Whether nothing that moves is where its hull would be at the start of the round to come: nobody on foot
   * within half a metre of it, and no part of a vehicle's length (taken at five places along it, whichever way it
   * faces: one waiting at the junction lies across) within 0.4 m.
   */
  private startClear(): boolean {
    const s = this.startAt;
    for (const list of this.o.others ?? []) {
      for (const m of list) {
        if (!m.active || m.hidden || m === this.tank || m === this.gunMover) continue;
        if (this.hullMeets(s, m, 0.5)) return false;
      }
    }
    return true;
  }

  /**
   * Whether another's body is in the hull as it would lie at `s`: someone on foot within `foot` m of it, a vehicle
   * along its whole length with 0.4 m of air at its sides and ends (read by its middle alone, a bus's nose was four
   * metres nearer than the bus).
   */
  private hullMeets(s: number, m: Mover, foot: number, beside = 0.4): boolean {
    const p = m.pose;
    if (m.kind === 'person') return this.bodyHolds(s, p.e, p.n, foot);
    const d = m.data as { halfLen?: number; halfWid?: number };
    const half = d.halfLen ?? m.radius;
    const r = (d.halfWid ?? Math.min(half, 1)) + beside;
    const fe = Math.sin(p.heading);
    const fn = Math.cos(p.heading);
    const k = Math.max(2, Math.ceil(half));
    for (let i = -k; i <= k; i++) {
      if (this.bodyHolds(s, p.e + (fe * half * i) / k, p.n + (fn * half * i) / k, r)) return true;
    }
    return false;
  }

  /**
   * (the lead) How deep (m) a place is in its hull where it is now: over 0 inside, by how far it is to the nearest
   * side or end; under 0 outside, by how far off (the greater of the two ways, as `bodyHolds` grows the hull by `r`).
   * -Infinity while it is away. For the traffic's "never deeper into it" (RoadTraffic.onTank).
   */
  hullDeep(e: number, n: number): number {
    const t = this.tank;
    if (!t.active || t.hidden) return -Infinity;
    const { i, f } = this.sampleAt(this.s);
    const a = this.path[i]!;
    const b = this.path[i + 1]!;
    const de = e - (a.e + (b.e - a.e) * f);
    const dn = n - (a.n + (b.n - a.n) * f);
    const fe = Math.sin(a.heading);
    const fn = Math.cos(a.heading);
    return Math.min(HULL_HALF - Math.abs(de * fe + dn * fn), HALF_WID - Math.abs(de * fn - dn * fe));
  }

  private bodyHolds(s: number, e: number, n: number, r: number): boolean {
    const { i, f } = this.sampleAt(s);
    const a = this.path[i]!;
    const b = this.path[i + 1]!;
    const pe = a.e + (b.e - a.e) * f;
    const pn = a.n + (b.n - a.n) * f;
    const h = a.heading;
    const fe = Math.sin(h);
    const fn = Math.cos(h);
    const de = e - pe;
    const dn = n - pn;
    const along = de * fe + dn * fn;
    const across = de * fn - dn * fe;
    return Math.abs(along) <= HULL_HALF + r && Math.abs(across) <= HALF_WID + r;
  }

  // ------------------------------------------------------------------ the step

  step(dt: number, ctx: MoverContext): void {
    if (dt <= 0) return;
    this.t += dt;
    const t = this.tank;
    if (!t.active) {
      if (this.enabled && this.allowed && this.t >= this.nextAt) {
        if (this.startWait >= START_WAIT_S || this.startClear()) this.setOut();
        else this.startWait += dt;
      }
      return;
    }
    // What is in its way along the next stretch, and the stop ahead.
    const way = this.inTheWay(ctx);
    const stopS = this.nextStop < this.stops.length ? this.stops[this.nextStop]! * STEP : Infinity;
    let may = Infinity;
    // Its own speed limits ahead (corners, the turn): what it can still slow down for.
    for (let x = 0; x <= 14; x += 1) {
      const { i } = this.sampleAt(this.s + x);
      may = Math.min(may, Math.sqrt(this.path[i]!.vmax ** 2 + 2 * BRAKE * x));
    }
    const toStop = stopS - this.s;
    if (toStop < Infinity) may = Math.min(may, Math.sqrt(2 * BRAKE * Math.max(0, toStop)));
    if (way.gap < Infinity) may = Math.min(may, Math.sqrt(2 * BRAKE * Math.max(0, way.gap)));
    const toHold = this.holdAt === undefined ? Infinity : Math.max(0, this.holdAt - this.s);
    if (toHold < Infinity) may = Math.min(may, Math.sqrt(2 * BRAKE * toHold));
    // The gun: it halts to lay and fire, and until the turret is nearly home again.
    const gunHalts = this.stepGun(dt, ctx);
    if (gunHalts) may = 0;
    this.held = way.gap <= 0.05 ? way.why : toStop <= 0.05 ? 'stop' : gunHalts && this.v < 0.05 ? 'gun' : toHold <= 0.05 ? 'orders' : undefined;
    // At a stop: wait there, then on when the way is clear.
    if (toStop <= 0.05) {
      this.v = 0;
      this.stopT += dt;
      if (this.stopT >= JUNCTION_S && way.gap > 2) {
        this.nextStop++;
        this.stopT = 0;
      }
    } else {
      this.v = may < this.v ? Math.max(may, this.v - 3 * BRAKE * dt) : Math.min(may, this.v + ACCEL * dt);
      if (way.gap <= 0.05) this.v = 0;
    }
    if (this.held && this.held !== 'stop' && this.held !== 'gun' && this.held !== 'orders') this.stats.waitedS += dt;
    this.gullInTheWay(dt, ctx, way.why === 'gull' && this.v < 0.2);
    // Nose to nose with a car in a junction, or a walker caught at a corner, neither able to go on: after a while it
    // backs off a few metres, slowly, to let them by, if nothing is behind it. The garrison is learning to drive.
    this.heldWait = (this.held === 'car' || this.held === 'person') && this.v < 0.05 && this.backOff <= 0 ? this.heldWait + dt : 0;
    if (this.v > 0.05) this.backedHeld = 0;
    const patience = this.backedHeld >= 1 && this.backedHeld <= HELD_AGAIN ? HELD_AGAIN_S : HELD_PATIENCE_S;
    if (this.heldWait > patience && this.clearBehind(BACK_M)) {
      this.backOff = BACK_M;
      this.heldWait = 0;
      this.backedHeld++;
      this.stats.backed++;
    }
    let ds = Math.min(this.v * dt, toHold);
    // (the lead) It looks behind it all the while it backs, not once before: a Mini pulled up behind it as it backed,
    // and it backed half a metre into her bonnet.
    if (this.backOff > 0 && !this.clearBehind(0)) this.backOff = 0;
    if (this.backOff > 0) {
      const back = Math.min(this.backOff, BACK_MPS * dt, this.s);
      this.backOff = back > 1e-9 ? this.backOff - back : 0;
      this.v = 0;
      ds = -back;
    }
    this.s += ds;
    this.odometer += ds;
    if (this.s >= this.length - 1e-6) {
      // Over the hill and away.
      t.active = false;
      this.gunMover.active = false;
      this.stowAtOnce();
      this.nextAt = this.t + this.rng.range(AWAY_S[0], AWAY_S[1]);
      this.v = 0;
      return;
    }
    const p = this.poseAt(this.s);
    t.place(p.e, p.n, p.h, p.heading, p.pitch);
    this.placeGun();
    this.riders(dt, ctx);
    if (!this.stats.seen && ctx.gull && Math.hypot(ctx.gull.pos.e - p.e, ctx.gull.pos.n - p.n) < SEEN_M) {
      this.stats.seen = true;
      this.emit(ctx, 'seen');
    }
  }

  private emit(ctx: MoverContext, what: GarrisonEvent['what'], push?: V3): void {
    const p = this.tank.pose;
    ctx.emit({ type: 'garrison', what, at: { e: p.e, n: p.n, h: p.h + 2.6 }, mover: this.tank.id, push });
  }

  // ------------------------------------------------------------------ the gun

  /** The gun home at once (a new round, a reset): no turning seen. */
  private stowAtOnce(): void {
    const g = this.gun;
    g.state = 'rest';
    g.traverse = 0;
    g.elevation = 0;
    g.recoil = 0;
    g.layT = 0;
    g.laid = 0;
    g.lostT = 0;
    g.outT = 0;
    g.smokeT = 0;
  }

  /** It may be called on now: out, at rest, cooled, with a round left. */
  get gunReady(): boolean {
    const g = this.gun;
    return this.tank.active && !this.tank.hidden && g.state === 'rest' && g.rounds > 0 && this.t >= g.coolUntil;
  }

  /** The turret ring's centre on the ground plan and its level on the road (m ODN), from the hull's pose. */
  ringAt(): V3 {
    const p = this.tank.pose;
    return { e: p.e - TURRET_Z * Math.sin(p.heading), n: p.n - TURRET_Z * Math.cos(p.heading), h: p.h - TURRET_Z * Math.sin(p.pitch) };
  }

  /**
   * Where the gun is and points now, at a traverse and an elevation (its own, unless given): the trunnions, the
   * muzzle, the way it points (a unit vector), its compass heading and its elevation over the level (rad).
   */
  gunPose(traverse = this.gun.traverse, elevation = this.gun.elevation): { pivot: V3; muzzle: V3; dir: V3; heading: number; up: number } {
    const p = this.tank.pose;
    const ring = this.ringAt();
    const heading = p.heading + traverse;
    const arm = TURRET_Z - TRUNNION.z;
    // The hull's pitch lifts a gun that points along it, and not one laid across it.
    const up = elevation + p.pitch * Math.cos(traverse);
    const pivot = { e: ring.e + Math.sin(heading) * arm, n: ring.n + Math.cos(heading) * arm, h: ring.h + TRUNNION.y + arm * Math.sin(p.pitch) * Math.cos(traverse) };
    const dir = { e: Math.sin(heading) * Math.cos(up), n: Math.cos(heading) * Math.cos(up), h: Math.sin(up) };
    return { pivot, muzzle: { e: pivot.e + dir.e * BARREL_M, n: pivot.n + dir.n * BARREL_M, h: pivot.h + dir.h * BARREL_M }, dir, heading, up };
  }

  /**
   * The traverse and elevation that would lay the gun on a point, and whether the gun can be laid so: 'high' or 'low'
   * when the point is over or under what its elevation reaches (it is then laid as near as it goes).
   */
  layFor(at: V3): { traverse: number; elevation: number; out?: 'high' | 'low' } {
    const p = this.tank.pose;
    const ring = this.ringAt();
    const traverse = wrap(Math.atan2(at.e - ring.e, at.n - ring.n) - p.heading);
    const arm = TURRET_Z - TRUNNION.z;
    const far = Math.max(0.5, Math.hypot(at.e - ring.e, at.n - ring.n) - arm);
    const want = Math.atan2(at.h - (ring.h + TRUNNION.y), far) - p.pitch * Math.cos(traverse);
    const lo = Math.abs(traverse) > REAR_ARC ? Math.max(0, ELEVATION[0]) : ELEVATION[0];
    const elevation = Math.max(lo, Math.min(ELEVATION[1], want));
    return { traverse, elevation, out: want > ELEVATION[1] + 0.01 ? 'high' : want < lo - 0.01 ? 'low' : undefined };
  }

  /** Bring the turret and the gun towards a traverse and an elevation at their rates: are they there (ALIGN_RAD)? */
  private slew(to: { traverse: number; elevation: number }, dt: number): boolean {
    const g = this.gun;
    const dT = wrap(to.traverse - g.traverse);
    g.traverse = wrap(g.traverse + Math.max(-TRAVERSE_RPS * dt, Math.min(TRAVERSE_RPS * dt, dT)));
    // Coming round over the engine deck the gun is brought up to the level first.
    const floor = Math.abs(g.traverse) > REAR_ARC ? Math.max(0, ELEVATION[0]) : ELEVATION[0];
    const wantE = Math.max(floor, to.elevation);
    const dE = wantE - g.elevation;
    g.elevation += Math.max(-ELEVATE_RPS * dt, Math.min(ELEVATE_RPS * dt, dE));
    return Math.abs(wrap(to.traverse - g.traverse)) <= ALIGN_RAD && Math.abs(to.elevation - g.elevation) <= ALIGN_RAD;
  }

  private gunSays(ctx: MoverContext, what: 'lay' | 'shot' | 'standDown', why?: StandDown): void {
    const a = this.gunPose();
    ctx.emit({ type: 'garrison', what, at: a.muzzle, mover: this.tank.id, dir: a.dir, why });
  }

  private standDown(ctx: MoverContext, why: StandDown): void {
    this.gun.state = 'stow';
    this.stats.stoodDown++;
    this.gunSays(ctx, 'standDown', why);
  }

  /**
   * The gun's step: whether the tank must stand still for it. At rest it is called on by a target (the warning: 'lay');
   * laying, it follows the target and fires when it has been laid HOLD_S, the tank is still and LAY_MIN_S have gone
   * since the warning ('shot': the mission finds where the round goes); then the smoke, then home.
   */
  private stepGun(dt: number, ctx: MoverContext): boolean {
    const g = this.gun;
    g.recoil = Math.max(0, g.recoil - dt / RECOIL_S);
    const tgt = this.target;
    switch (g.state) {
      case 'rest':
        if (!tgt || !this.gunReady) return false;
        g.state = 'laying';
        g.layT = 0;
        g.laid = 0;
        g.lostT = 0;
        g.outT = 0;
        this.stats.lays++;
        this.gunSays(ctx, 'lay');
        return true;
      case 'laying': {
        g.layT += dt;
        if (!tgt) {
          g.laid = 0;
          g.lostT += dt;
          if (g.lostT >= LOST_S) this.standDown(ctx, 'lost');
          return true;
        }
        g.lostT = 0;
        const to = this.layFor(tgt);
        const there = this.slew(to, dt);
        g.outT = to.out ? g.outT + dt : 0;
        g.laid = there && !to.out && this.v < 0.05 ? g.laid + dt : 0;
        if (to.out && g.outT >= OUT_S) this.standDown(ctx, to.out);
        else if (g.laid >= HOLD_S && g.layT >= LAY_MIN_S) {
          g.rounds--;
          g.recoil = 1;
          g.state = 'smoke';
          g.smokeT = 0;
          this.stats.shots++;
          this.gunSays(ctx, 'shot');
        } else if (g.layT >= GIVE_UP_S) this.standDown(ctx, 'restless');
        return true;
      }
      case 'smoke':
        g.smokeT += dt;
        if (g.smokeT >= SMOKE_S) g.state = 'stow';
        return true;
      case 'stow':
        if (this.slew({ traverse: 0, elevation: 0 }, dt)) {
          g.traverse = 0;
          g.elevation = 0;
          g.state = 'rest';
          g.coolUntil = this.t + GUN_COOL_S;
        }
        return Math.abs(g.traverse) > STOW_RAD;
    }
  }

  /** Put the gun's solid where the gun is drawn: at the ring's centre, turned with the turret, tipped with the gun. */
  private placeGun(jump = false): void {
    const a = this.gunPose();
    const ring = this.ringAt();
    const arm = TURRET_Z - TRUNNION.z;
    // A mover tips about its own middle; the gun tips about its trunnions, `arm` ahead of the ring's centre (which
    // the hull's own pitch has already lifted: gunPose).
    const h = a.pivot.h - TRUNNION.y - arm * Math.sin(a.up);
    if (jump) this.gunMover.teleport(ring.e, ring.n, h, a.heading, a.up);
    else this.gunMover.place(ring.e, ring.n, h, a.heading, a.up);
  }

  /** The top of the tank, gun and all, at (e, n) (m ODN), or −Infinity. */
  private topOf(e: number, n: number): number {
    return Math.max(this.tank.topAt(e, n), this.gunMover.active ? this.gunMover.topAt(e, n) : -Infinity);
  }

  /**
   * How far it can go before it meets something in its way (m, along the round), and what: the gull on its feet, a
   * person, a vehicle. What is under it now is not counted (it is going out of the way, or riding).
   */
  private inTheWay(ctx: MoverContext): { gap: number; why: 'gull' | 'car' | 'person' | undefined } {
    this.heldBy = undefined;
    const look = 3 + this.v * this.v / (2 * BRAKE) + 3;
    const p = this.tank.pose;
    let gap = Infinity;
    let why: 'gull' | 'car' | 'person' | undefined;
    const meet = (e: number, n: number, r: number, what: 'gull' | 'car' | 'person', by?: string) => {
      if (Math.abs(e - p.e) > 24 || Math.abs(n - p.n) > 24) return;
      // A gull already under its hull's edge: not waited for (Mission.freeFromMovers puts it up into the air).
      if (what === 'gull' && this.bodyHolds(this.s, e, n, r * 0.5)) return;
      // Nor anything behind its middle: going on takes it away from that (one waiting at its tail is not in its way).
      // (the lead) Except someone on foot beside its tail and not yet under its hull's edge, whom its tail will swing
      // over as it turns: one who had stepped aside for it and come back along its side was swept by its tail as it
      // turned in to a stop in the town. It waits; they walk on, out of its way.
      const behind = (e - p.e) * Math.sin(p.heading) + (n - p.n) * Math.cos(p.heading) < 0;
      if (behind && (what !== 'person' || this.bodyHolds(this.s, e, n, r))) return;
      for (let x = behind ? 0.5 : 0; x <= look && x < gap; x += 0.5) {
        if (this.bodyHolds(this.s + x, e, n, r)) {
          gap = x - 0.6;
          why = what;
          this.heldBy = by;
          return;
        }
      }
    };
    const g = ctx.gull;
    if (g && g.onFoot && g.pos.h < p.h + 0.6 && g.pos.h > p.h - 1.2) meet(g.pos.e, g.pos.n, 0.4, 'gull');
    for (const list of this.o.others ?? []) {
      for (const m of list) {
        if (!m.active || m.hidden || m === this.tank) continue;
        const q = m.pose;
        if (Math.abs(q.e - p.e) > 30 || Math.abs(q.n - p.n) > 30) continue;
        if (m.kind === 'person') meet(q.e, q.n, 0.3, 'person', m.id);
        else {
          // A vehicle: along its middle line, bumper to bumper, its half width round.
          const dd = m.data as { halfLen?: number; halfWid?: number };
          const hl = dd.halfLen ?? m.radius * 0.8;
          const hw = Math.max(0.5, (dd.halfWid ?? 0.9) - 0.1);
          const fe = Math.sin(q.heading);
          const fn = Math.cos(q.heading);
          const k = Math.max(1, Math.ceil((2 * (hl - hw)) / 1));
          for (let j = 0; j <= k; j++) {
            const a = -(hl - hw) + ((2 * (hl - hw)) * j) / k;
            meet(q.e + fe * a, q.n + fn * a, hw, 'car', m.id);
          }
        }
      }
    }
    return { gap, why };
  }

  /** Whether nothing of the traffic, the people or the gull is behind it, in the way of its backing `m` metres. */
  private clearBehind(m: number): boolean {
    const p = this.tank.pose;
    for (const list of this.o.others ?? []) {
      for (const o of list) {
        if (!o.active || o.hidden || o === this.tank) continue;
        const q = o.pose;
        if (Math.abs(q.e - p.e) > 20 || Math.abs(q.n - p.n) > 20) continue;
        if ((q.e - p.e) * Math.sin(p.heading) + (q.n - p.n) * Math.cos(p.heading) > 0) continue;
        for (let x = 0.5; x <= m + 1; x += 0.5) if (this.hullMeets(this.s - x, o, 0.3, BESIDE_BACKING_M)) return false;
      }
    }
    return true;
  }

  /** The gull standing in its way: the commander's whistle after a moment, then again. */
  private gullInTheWay(dt: number, ctx: MoverContext, waiting: boolean): void {
    if (!waiting) {
      this.gullWait = 0;
      this.whistles = 0;
      return;
    }
    this.gullWait += dt;
    if (this.whistles < 3 && this.gullWait >= WHISTLE_S + this.whistles * WHISTLE_EVERY_S) {
      this.whistles++;
      this.stats.whistles++;
      this.emit(ctx, 'whistle');
    }
  }

  /**
   * The highest of it under a gull standing at (e, n): a gull stands on whatever its feet reach (its own radius), so
   * one beside the cupola is on the commander's shoulder, or his helmet, and is as much aboard as one on the turret.
   */
  private topUnderFeet(e: number, n: number): number {
    let top = this.topOf(e, n);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      top = Math.max(top, this.topOf(e + Math.cos(a) * RIDER_FOOT_M, n + Math.sin(a) * RIDER_FOOT_M));
    }
    return top;
  }

  /** A gull riding it: the commander notices, shoos it off, and reports it. */
  private riders(dt: number, ctx: MoverContext): void {
    const g = ctx.gull;
    const p = this.tank.pose;
    const top = g ? this.topUnderFeet(g.pos.e, g.pos.n) : -Infinity;
    const on = !!g && g.onFoot && g.pos.h > p.h + 0.8 && top > -Infinity && g.pos.h < top + 0.6;
    this.ridden = on;
    // The report follows the shoo, whether the gull went or came straight back aboard.
    if (this.shooed >= 0) {
      this.shooed += dt;
      if (this.shooed >= REPORT_AFTER_S) {
        this.shooed = -1;
        this.emit(ctx, 'report');
      }
    }
    if (!on) {
      this.rideT = 0;
      return;
    }
    this.rideT += dt;
    if (this.rideT >= NOTICE_RIDE_S && this.shooed < 0) {
      this.rideT = -Infinity;
      this.stats.rides++;
      this.shooed = 0;
      // Off to the side away from the cupola, and up.
      const side = Math.sign((g!.pos.e - p.e) * Math.cos(p.heading) - (g!.pos.n - p.n) * Math.sin(p.heading)) || 1;
      const push = { e: Math.cos(p.heading) * side * 2.2 + this.tank.vel.e, n: -Math.sin(p.heading) * side * 2.2 + this.tank.vel.n, h: 2.2 };
      this.emit(ctx, 'shoo', push);
    }
  }

  /** The gull's droppings came down on (e, n, h): on the tank? */
  splatAt(at: V3): boolean {
    const t = this.tank;
    if (!t.active || t.hidden) return false;
    const top = this.topOf(at.e, at.n);
    return top > -Infinity && at.h <= top + 0.3 && at.h >= t.pose.h - 0.1;
  }
}
