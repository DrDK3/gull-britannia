import { notABuilding } from '../../sim/env/notBuildings';
import type { FurnitureId } from './furniture';
import type { VehicleId } from './vehicles';
import { floatWall, onFloatWall } from '../boatfloatPlan';

/**
 * Where the 1967 street's fixed things stand (docs/1967/wheels.md): the listed kiosks and lamp posts at their
 * listing positions, furniture beside named roads, the Embankments' nose-to-the-river parking, the Western National
 * bus park in Mayor's Avenue and a bus at a stop. Pure: positions from the road data and a ground function, so it
 * can be tested without drawing. Frame: metres east (e) and north (n) of the Royal Dart Yacht Club; yaw is a
 * compass bearing (0 north, clockwise) of the thing's front (a vehicle's nose).
 */

export interface Placement<T extends string> {
  id: T;
  e: number;
  n: number;
  yaw: number;
  /** A vehicle's paint (sRGB hex), where it is not the catalogue's. */
  paint?: number;
  /** Lean about the long axis (rad): a bicycle against a wall. */
  lean?: number;
  /**
   * Gull Britannia: a parked vehicle the lower preset may leave at home, with this chance (src/render/population.ts
   * draws it): the plan itself is the same on both presets, so what stands around the vehicles suits both.
   */
  spare?: number;
  /**
   * Gull Britannia: a car in one of the Embankments' bays, nose to the river. One that would stand in a house is left
   * out, not slid along its own length as a car at a kerb is: that is across the road, and it stood in the traffic.
   */
  bay?: true;
  /**
   * Gull Britannia: a car at a quay's rail (the Boat Float's bays). It stands on the ground as it is drawn: the grid's
   * own slope runs down through a quay wall from a cell behind its face, and a car a pace from the rail was stood nose
   * down on it, in the quay.
   */
  quay?: true;
}

export interface RoadLine {
  c: string;
  l: [number, number][];
  n?: string;
}

/**
 * Places the missions use (src/gull/game/m1.ts … m6route.ts, parade.ts), each with a radius (m) kept clear of
 * parked vehicles and furniture: the parade's road and stand, the fish quay and steps by the Boat Float, the
 * station pontoon, Bayard's Cove's tables and kitchen, Sandquay, the inn, the castle and Kingswear's slip and station.
 */
export const KEEP_CLEAR: readonly { e: number; n: number; r: number; why: string }[] = [
  { e: -286, n: 306, r: 58, why: 'File 2: the parade route (n 258-354), the stand and the chaos area' },
  { e: -268, n: 372, r: 30, why: 'File 3: fish quay, steps, station roof net, pontoon; File 6 pontoon' },
  { e: -314, n: 58, r: 28, why: "File 1: Bayard's Cove tables, kitchen, pump, barrel, fort end" },
  { e: -302, n: 187, r: 8, why: "File 6: the harbour office" },
  { e: -280, n: 1160, r: 40, why: 'File 4: Sandquay roof and boats' },
  { e: -270.5, n: 955.75, r: 12, why: 'File 5: the inn' },
  { e: 546, n: -691, r: 25, why: 'File 6: the castle and its winch' },
  { e: 513.4, n: -646.9, r: 12, why: "File 6: St Petrox" },
  { e: -23.6, n: 80, r: 14, why: 'File 6: Kingswear slip' },
  { e: 67, n: 92, r: 14, why: 'File 6: Kingswear station' },
];

/**
 * The Boat Float's bays on The Quay: along the west wall from `s0` m north of its south end, every `pitch` m, a car's
 * middle `back` m behind the wall's face (its nose a pace from the rail), ending short of the steps.
 */
export const FLOAT_BAYS = { s0: 2, pitch: 2.7, back: 2.9 };

export const clearOfMissions = (e: number, n: number, margin = 0): boolean => KEEP_CLEAR.every((k) => Math.hypot(e - k.e, n - k.n) > k.r + margin);

/** The steepest a resting vehicle is drawn (rad, about 1 in 3.5): beyond it something under a wheel is not a road. */
export const REST_MAX = 0.28;

/**
 * Gull Britannia: how a vehicle rests on ground that is not level. Dartmouth's streets climb at up to 1 in 5, and a
 * car drawn level at the height under its middle has one axle sunk in the road and the other in the air. The ground
 * is read under the four wheels (`halfBase` m ahead of and behind the middle, `halfTrack` m either side: 0 for a
 * two-wheeler, which then does not roll) and a plane is laid through them. Where the four do not lie in one plane
 * (a kerb under one wheel) the vehicle is raised by the twist, so that no wheel is under the ground.
 *
 * Returns the height of the middle (m, the same datum as `ground`), the pitch (rad, nose up) and the roll (rad,
 * right side up) for a vehicle whose nose is to -z and whose right side is +x: Euler(pitch, -yaw, roll, 'YXZ'); and
 * `off`, the most (m) that the ground under any wheel lies from that wheel as drawn. A large `off` is not a place to
 * park: a wheel is over a quay's edge or up a wall (REST_OFF).
 */
export function restOn(ground: (e: number, n: number) => number, e: number, n: number, yaw: number, halfBase: number, halfTrack = 0): { h: number; pitch: number; roll: number; off: number } {
  const fe = Math.sin(yaw);
  const fn = Math.cos(yaw);
  const at = (f: number, r: number) => ground(e + fe * f + fn * r, n + fn * f - fe * r);
  const clamp = (a: number) => Math.max(-REST_MAX, Math.min(REST_MAX, a));
  if (halfTrack <= 0) {
    const front = at(halfBase, 0);
    const rear = at(-halfBase, 0);
    const h = (front + rear) / 2;
    const pitch = clamp(Math.atan2(front - rear, 2 * halfBase));
    const rise = halfBase * Math.tan(pitch);
    return { h, pitch, roll: 0, off: Math.max(Math.abs(front - h - rise), Math.abs(rear - h + rise)) };
  }
  const wheels = [
    { f: 1, r: -1, g: at(halfBase, -halfTrack) },
    { f: 1, r: 1, g: at(halfBase, halfTrack) },
    { f: -1, r: -1, g: at(-halfBase, -halfTrack) },
    { f: -1, r: 1, g: at(-halfBase, halfTrack) },
  ];
  const [fl, fr, rl, rr] = wheels.map((w) => w.g) as [number, number, number, number];
  const twist = Math.abs(fl - fr - rl + rr) / 4;
  const h = (fl + fr + rl + rr) / 4 + twist;
  const pitch = clamp(Math.atan2(fl + fr - rl - rr, 4 * halfBase));
  const roll = clamp(Math.atan2(fr + rr - fl - rl, 4 * halfTrack));
  const off = Math.max(...wheels.map((w) => Math.abs(w.g - (h + w.f * halfBase * Math.tan(pitch) + w.r * halfTrack * Math.tan(roll)))));
  return { h, pitch, roll, off };
}

/**
 * The most (m) the ground under a wheel may lie from the wheel as drawn (restOn's `off`) for a vehicle to be parked
 * there: a kerb under one wheel is 0.06; a wheel over the Boat Float's wall is a metre and more.
 */
export const REST_OFF = 0.3;

/**
 * Gull Britannia: (the lead, O-109) the most (rad) the ground may lay a vehicle over on its side where it is parked:
 * 10 degrees. A street's fall runs along a parked car (its pitch: up to 16 degrees on these hills, and it looks
 * right); across one it means two wheels up a bank or a ramp. An Anglia by Kingswear Hall lay 14 degrees over both
 * ways with every wheel within REST_OFF of the ground.
 */
export const REST_TIP = 0.175;

/**
 * Whether a resting place (restOn) is no place to park, so that the vehicle is neither drawn nor solid: a wheel off
 * the ground (REST_OFF), or laid over on its side (REST_TIP). `tip` is the roll the ground alone gives it (rad): a
 * bicycle's lean against a wall is not a tip.
 */
export function notParked(rest: { off: number; tip?: number }): boolean {
  return rest.off > REST_OFF || Math.abs(rest.tip ?? 0) > REST_TIP;
}

/** Where a vehicle's wheels are, near enough, from its length and width (m): half the wheelbase and half the track. */
export const wheelsOf = (L: number, W: number, twoWheeled = false): { halfBase: number; halfTrack: number } => ({ halfBase: L * 0.3, halfTrack: twoWheeled ? 0 : Math.max(0, W / 2 - 0.19) });

/** Compass bearing of a direction (de, dn). */
const bearing = (de: number, dn: number) => Math.atan2(de, dn);

/** A point beside a road: at fraction `f` along the named road's longest line, `off` metres to its left (+) or right (-). */
export function besideRoad(roads: readonly RoadLine[], name: string, f: number, off: number, near?: { e: number; n: number }): { e: number; n: number; yaw: number } | undefined {
  let best: RoadLine | undefined;
  let bestScore = Infinity;
  for (const r of roads) {
    if (r.n !== name || r.l.length < 2) continue;
    let len = 0;
    for (let i = 1; i < r.l.length; i++) len += Math.hypot(r.l[i]![0] - r.l[i - 1]![0], r.l[i]![1] - r.l[i - 1]![1]);
    const score = near ? Math.min(...r.l.map((p) => Math.hypot(p[0] - near.e, p[1] - near.n))) : -len;
    if (score < bestScore) {
      bestScore = score;
      best = r;
    }
  }
  if (!best) return undefined;
  const pts = best.l;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const s = cum[cum.length - 1]! * Math.max(0, Math.min(1, f));
  let i = 1;
  while (i < pts.length - 1 && cum[i]! < s) i++;
  const a = pts[i - 1]!;
  const b = pts[i]!;
  const l = cum[i]! - cum[i - 1]! || 1;
  const t = (s - cum[i - 1]!) / l;
  const de = (b[0] - a[0]) / l;
  const dn = (b[1] - a[1]) / l;
  // Left of travel is (-dn, de).
  return { e: a[0] + (b[0] - a[0]) * t - dn * off, n: a[1] + (b[1] - a[1]) * t + de * off, yaw: bearing(de, dn) };
}

/** The listed street furniture, at the listing NGRs converted to the game's frame (docs/1967/wheels.md §6). */
export const LISTED: readonly Placement<FurnitureId>[] = [
  // Two adjacent K6 kiosks about 2 m north of the Boat Float (Royal Avenue Gardens), doors to the Float.
  { id: 'k6', e: -334.2, n: 423.2, yaw: Math.PI },
  { id: 'k6', e: -333.2, n: 423.2, yaw: Math.PI },
  { id: 'k6', e: -745.1, n: 299.0, yaw: Math.PI },
  { id: 'k6', e: -277.1, n: 123.3, yaw: -Math.PI / 2 },
  { id: 'k6', e: 480.5, n: -663.1, yaw: 0 },
  { id: 'k6', e: 13.8, n: 38.8, yaw: Math.PI },
  // The Boat Float's two lamp posts: 1 m west of its steps, and 1 m south of it.
  { id: 'lampFloat', e: -342.1, n: 391.0, yaw: 0 },
  { id: 'lampFloat', e: -305.4, n: 361.1, yaw: Math.PI / 2 },
  // The Bayard's type on Bayard's Hill, 0.4 m east of the Newcomen Road embankment (not the two "reset" on the Cove c. 1975).
  { id: 'lampBayard', e: -338.1, n: 78.0, yaw: 0 },
];

/**
 * The vehicle ferries' slips, which moving traffic keeps off (src/render/population.ts: a driver on one would go down
 * it into the river and turn round there): each a line along the road (from roads.json) ending at the foot of the
 * slip, where the ferry's ramp comes down at low water. Until 14 December 2026 the waiting cars stood on these lines
 * (the owner: "cars appear to be in the water while waiting for the upper ferry": four of the five at each of the
 * Higher Ferry's slips stood on ground under high water). The points moving traffic keeps off are unchanged.
 */
export const FERRY_SLIPS: readonly FerryLine[] = [
  { why: 'Lower Ferry, Dartmouth (the float and tug)', line: [[-325, 107], [-318, 103], [-301, 104], [-295, 103]], gap: 8, count: 4 },
  { why: 'Higher Ferry, Dartmouth (Coombe Road)', line: [[-249, 941], [-246, 943], [-224, 975]], gap: 9, count: 5 },
  { why: 'Higher Ferry, Kingswear (Bridge Road)', line: [[16, 1392], [19, 1380], [23, 1364], [24, 1351], [24, 1342], [21, 1333], [-7, 1292]], gap: 9, count: 6 },
];

/**
 * Where cars wait for the vehicle ferries (docs/1967/wheels.md §5): each a line along the road (from roads.json)
 * ending where the first car stops, the gap left before that end, how many wait, and how far left of the line they
 * stand (`off`, m; 1.5 if not given). Every car stands above high water, whatever the tide (QUEUE_DRY_ODN;
 * tests/gull/ferryQueues.test.ts):
 * - the Lower Ferry's on its short slip, whose head is dry;
 * - the Higher Ferry's at Dartmouth along the north kerb of Coombe Road's link to Sandquay Road, at the head of the
 *   slip (Coombe Road was widened in 1969 to hold this queue: in 1967 it stood at the kerb), clear of the main
 *   road's lanes and of the garrison's tank;
 * - the Higher Ferry's at Kingswear in Bridge Road on the landward side of Britannia Crossing, short of its gates
 *   (nothing stands within 9.5 m of a gate's hinge: reports/agents/trains.md).
 */
export const FERRY_QUEUES: readonly FerryLine[] = [
  { why: 'Lower Ferry, Dartmouth (the float and tug)', line: [[-325, 107], [-318, 103], [-301, 104], [-295, 103]], gap: 8, count: 4 },
  { why: 'Higher Ferry, Dartmouth (Coombe Road, at the kerb)', line: [[-291, 929], [-260, 943], [-256, 945]], gap: 1, count: 5, off: 1.4 },
  { why: 'Higher Ferry, Kingswear (Bridge Road, short of the crossing)', line: [[16, 1392], [19, 1380], [23, 1364], [24, 1351], [24, 1342]], gap: 3.3, count: 6 },
];
/** The lowest ground under a waiting car's wheel (m ODN): the highest water of any file (File 4, 2.26) and a quarter of a metre. */
export const QUEUE_DRY_ODN = 2.5;

export interface FerryLine {
  why: string;
  line: readonly [number, number][];
  gap: number;
  count: number;
  off?: number;
}

/** Where the cars wait on a line: back from its end every 5.2 m, `off` m left of it (1.5), noses to the ferry. */
export function ferryQueue(q: FerryLine): { e: number; n: number; yaw: number }[] {
  const one = [{ c: 'p', l: q.line as [number, number][], n: 'x' }];
  let len = 0;
  for (let i = 1; i < q.line.length; i++) len += Math.hypot(q.line[i]![0] - q.line[i - 1]![0], q.line[i]![1] - q.line[i - 1]![1]);
  const out: { e: number; n: number; yaw: number }[] = [];
  for (let k = 0; k < q.count; k++) {
    const s = len - q.gap - 2.2 - k * 5.2;
    if (s < 2) break;
    out.push(besideRoad(one, 'x', s / len, q.off ?? 1.5)!);
  }
  return out;
}

export interface StreetPlan {
  furniture: Placement<FurnitureId>[];
  /** Parked vehicles (cars, vans, a lorry, bicycles, a pram, a hand cart), standing still. */
  parked: Placement<VehicleId>[];
  /** Buses standing on the bus park and at a stop: solid (the gull may land on their roofs). */
  buses: Placement<VehicleId>[];
  /** Telegraph wires: polylines (e, n, h in m ODN) between the poles. */
  wires: [number, number, number][][];
}

/** A seeded random source (the street's own rng). */
export interface Rand {
  next(): number;
}

const pickWeighted = <T extends string>(rng: Rand, items: readonly { id: T; weight: number }[]): T => {
  const total = items.reduce((a, b) => a + b.weight, 0);
  let r = rng.next() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it.id;
  }
  return items[items.length - 1]!.id;
};

/**
 * Gull Britannia: which side of a road the river lies: +1 the left of travel, -1 the right. Judged along the whole
 * road, 14 m out on either hand every few metres, by which side is lower more often. Judged bay by bay, a jetty's deck
 * 14 m out on the river side stood higher than a yard on the town side, and three cars were parked across the town
 * side's pavement with their noses to the houses.
 */
export function riverSide(road: RoadLine, ground: (e: number, n: number) => number): 1 | -1 {
  const one = [{ ...road, n: 'x' }];
  let len = 0;
  for (let i = 1; i < road.l.length; i++) len += Math.hypot(road.l[i]![0] - road.l[i - 1]![0], road.l[i]![1] - road.l[i - 1]![1]);
  let left = 0;
  let right = 0;
  for (let s = 0; s <= len; s += 3) {
    const l = besideRoad(one, 'x', s / (len || 1), 14)!;
    const r = besideRoad(one, 'x', s / (len || 1), -14)!;
    if (ground(l.e, l.n) < ground(r.e, r.n)) left++;
    else right++;
  }
  return left >= right ? 1 : -1;
}

/**
 * Nose-to-the-river bays along a road's river side (the Embankments, the Boat Float's south side): every `pitch` m
 * between fractions f0 and f1, where the quay is dry to the cars' noses (ground no lower than the road's by 0.8 m).
 * The river's side is judged along the whole road (`riverSide`).
 */
export function riverBays(road: RoadLine, f0: number, f1: number, pitch: number, depth: number, ground: (e: number, n: number) => number, halfWidth = 3): { e: number; n: number; yaw: number }[] {
  const out: { e: number; n: number; yaw: number }[] = [];
  const roads = [road];
  const name = road.n ?? '';
  const named = { ...road, n: name };
  roads[0] = named;
  let len = 0;
  for (let i = 1; i < road.l.length; i++) len += Math.hypot(road.l[i]![0] - road.l[i - 1]![0], road.l[i]![1] - road.l[i - 1]![1]);
  const side = riverSide(road, ground);
  for (let s = f0 * len; s <= f1 * len; s += pitch) {
    const c = besideRoad(roads, name, s / len, 0)!;
    const kerb = halfWidth + 0.5;
    const mid = besideRoad(roads, name, s / len, side * (kerb + depth / 2))!;
    const nose = besideRoad(roads, name, s / len, side * (kerb + depth))!;
    const road0 = ground(c.e, c.n);
    if (ground(nose.e, nose.n) < road0 - 0.8 || ground(mid.e, mid.n) < road0 - 0.8) continue;
    // Facing the river: the left of travel is bearing +90°.
    out.push({ e: mid.e, n: mid.n, yaw: c.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2) });
  }
  return out;
}

/** Gull Britannia: the roads with bays nose to the river along their whole length, where the quay is wide enough. */
export const BAY_ROADS: readonly string[] = ['South Embankment', 'North Embankment'];
/** Gull Britannia: a bay's width along the road and its depth (m). */
export const BAY = { pitch: 2.7, depth: 4.2 } as const;
/** Gull Britannia: how far from the road's middle a lamp column stands at the head of the bays (m): past the noses at 7.7, on the apron. */
export const BAY_HEAD = 7.95;

/** Ships moored for good that the data gives as buildings (the scene draws them as hulls, not houses). */
export const MOORED_SHIPS: ReadonlySet<string> = new Set(['Hindostan']);

/** The footprints that stand as houses: not the moored ships, nor the things the data calls buildings that are not. */
export function standingHouses(buildings: readonly { r: readonly (readonly [number, number])[]; n?: string | null }[]): (readonly (readonly [number, number])[])[] {
  return buildings.filter((b) => b.r.length >= 3 && !notABuilding(b.r) && !MOORED_SHIPS.has(b.n ?? '')).map((b) => b.r);
}

/**
 * Lay the Embankments' parking aprons on a road network (src/render/roads.ts `setAprons`): one call, so that the scene
 * (src/render/dart.ts) and the tests' real town (tests/fabric/realData.ts) have the same street. `groundAt` is the
 * ground as drawn (m ODN); `buildings` the features' footprints.
 */
export function layEmbankmentAprons(
  net: { setAprons(bays: readonly { e: number; n: number }[], names: ReadonlySet<string>): void; surfaceAt(e: number, n: number): number | undefined },
  roads: readonly RoadLine[],
  groundAt: (e: number, n: number) => number,
  buildings: readonly { r: readonly (readonly [number, number])[]; n?: string | null }[] | undefined,
): void {
  const houses = buildings ? standingHouses(buildings) : undefined;
  net.setAprons(embankmentBays(roads, (e, n) => Math.max(groundAt(e, n), net.surfaceAt(e, n) ?? -Infinity), houses), new Set(BAY_ROADS));
}

/**
 * Gull Britannia: every bay of the Embankments a car may take (their middles), clear of the files' ground: the
 * parking aprons are laid under these (src/render/roads.ts, `setAprons`), taken or empty, so the ground is the same
 * whoever parks. `ground` as for `planStreet`; `buildings` the outlines no vehicle stands in.
 */
export function embankmentBays(roads: readonly RoadLine[], ground: (e: number, n: number) => number, buildings?: readonly (readonly (readonly [number, number])[])[]): { e: number; n: number }[] {
  const out: { e: number; n: number }[] = [];
  // Not where a house stands on the quay (a car there is slid clear or left out, and no apron is laid under the house).
  const clear = buildings ? clearOfBuildings(buildings) : undefined;
  for (const name of BAY_ROADS)
    for (const r of roads) if (r.n === name && r.l.length >= 2) for (const b of riverBays(r, 0, 1, BAY.pitch, BAY.depth, ground)) if (clearOfMissions(b.e, b.n, 3) && (!clear || clear(b.e, b.n, b.yaw))) out.push({ e: b.e, n: b.n });
  return out;
}

/** The mix of parked cars and vans (weights from the reference; the vans fewer). */
export function parkedMix(cars: readonly { id: VehicleId; weight: number }[]): { id: VehicleId; weight: number }[] {
  return [...cars, { id: 'minorvan', weight: 2 }, { id: 'bedford', weight: 3 }, { id: 'thames', weight: 2 }];
}

/**
 * The fixed street: listed furniture, furniture beside named roads, the bus park and the stop, the Embankments'
 * parking and a few things leaning on walls. `ground` is the height (m ODN) where a thing stands.
 */
export function planStreet(
  roads: readonly RoadLine[],
  ground: (e: number, n: number) => number,
  rng: Rand,
  cars: readonly { id: VehicleId; weight: number }[],
  apronAt?: (e: number, n: number) => number | undefined,
): StreetPlan {
  const furniture: Placement<FurnitureId>[] = [...LISTED];
  const parked: Placement<VehicleId>[] = [];
  const buses: Placement<VehicleId>[] = [];
  const wires: [number, number, number][][] = [];
  // A vehicle goes where there is room (2.2 m from the next; a bicycle only needs its own spot).
  const park = (p: Placement<VehicleId>) => {
    if (p.id === 'bicycle' || parked.every((q) => q.id === 'bicycle' || Math.hypot(q.e - p.e, q.n - p.n) > 2.2)) parked.push(p);
  };
  const add = (id: FurnitureId, p: { e: number; n: number; yaw: number } | undefined, turn = 0) => {
    if (p && clearOfMissions(p.e, p.n, 1)) furniture.push({ id, e: p.e, n: p.n, yaw: p.yaw + turn });
  };
  const named = (n: string) => roads.filter((r) => r.n === n && r.l.length >= 2);

  // The Embankments' lamp columns on the river side, every 30 m, and litter baskets and benches between them.
  for (const r of [...named('South Embankment'), ...named('North Embankment')]) {
    let len = 0;
    for (let i = 1; i < r.l.length; i++) len += Math.hypot(r.l[i]![0] - r.l[i - 1]![0], r.l[i]![1] - r.l[i - 1]![1]);
    const one = [{ ...r, n: 'x' }];
    const towards = riverSide(r, ground);
    for (let s = 6; s < len - 4; s += 30) {
      const l = besideRoad(one, 'x', s / len, 3.6)!;
      const rr = besideRoad(one, 'x', s / len, -3.6)!;
      const river = towards > 0 ? l : rr;
      // The swan neck reaches over the road: its front (-z, the yaw) towards the road.
      const towardRoad = river === l ? Math.PI / 2 : -Math.PI / 2;
      // Gull Britannia: where the bays' apron lies, the column and the basket stand at the head of the bays, past the
      // cars' noses: by the kerb they stood in the tar behind the cars' tails, or in a boot.
      const atHead = (p: { e: number; n: number; yaw: number }, f: number) => (apronAt?.(p.e, p.n) !== undefined ? besideRoad(one, 'x', f, river === l ? BAY_HEAD : -BAY_HEAD)! : p);
      add('column', atHead(river, s / len), towardRoad);
      if (s + 15 < len - 4) {
        const b = besideRoad(one, 'x', (s + 15) / len, river === l ? 3.8 : -3.8)!;
        add('bin', atHead(b, (s + 15) / len), towardRoad);
      }
    }
  }

  // Pillar and lamp boxes, a Belisha crossing over The Quay by the Boat Float, signs of both generations,
  // fingerposts, a bus stop and newsagents' placards (positions assumed: docs/1967/wheels.md).
  add('pillar', { e: -322.0, n: 425.6, yaw: Math.PI });
  add('pillar', besideRoad(roads, 'Victoria Road', 0.5, 4.0, { e: -560, n: 352 }));
  add('pillar', besideRoad(roads, 'Fore Street', 0.5, 4.0, { e: 60, n: 75 }));
  add('lampbox', besideRoad(roads, 'Clarence Hill', 0.4, 3.4, { e: -560, n: 520 }));
  add('lampbox', besideRoad(roads, 'Higher Street', 0.5, 3.4, { e: 100, n: 100 }));
  add('belisha', { e: -322.0, n: 351.4, yaw: 0 });
  add('belisha', { e: -322.0, n: 359.6, yaw: Math.PI });
  add('signNew', besideRoad(roads, "Mayor's Avenue", 0.3, 4.0, { e: -340, n: 555 }));
  add('signNew', besideRoad(roads, 'Victoria Road', 0.2, 4.0, { e: -900, n: 260 }));
  add('signOld', besideRoad(roads, 'Duke Street', 0.6, -3.8, { e: -400, n: 412 }));
  add('signOld', besideRoad(roads, 'Clarence Hill', 0.8, -3.4, { e: -480, n: 560 }));
  add('signOld', besideRoad(roads, 'Fore Street', 0.2, -3.6, { e: 30, n: 50 }));
  add('fingerpost', besideRoad(roads, 'Victoria Road', 0.05, 4.2, { e: -1050, n: 175 }));
  add('fingerpost', besideRoad(roads, 'Fore Street', 0.9, 3.6, { e: 150, n: 134 }));
  add('placard', besideRoad(roads, 'Duke Street', 0.35, 3.6, { e: -400, n: 412 }));
  add('placard', besideRoad(roads, 'Fairfax Place', 0.5, -3.6, { e: -348, n: 300 }));
  add('placard', besideRoad(roads, 'Fore Street', 0.5, -3.6, { e: 60, n: 75 }));

  // A Western National single-decker at the stop on the North Embankment's town side, the flag beside it.
  const stop = besideRoad(roads, 'North Embankment', 0.36, -2.2, { e: -273, n: 450 });
  if (stop && clearOfMissions(stop.e, stop.n, 6)) {
    buses.push({ id: 'single', e: stop.e, n: stop.n, yaw: stop.yaw });
    const flag = besideRoad(roads, 'North Embankment', 0.36 - 7 / 260, -3.8, { e: -273, n: 450 });
    add('busstop', flag, Math.PI / 2);
  }

  // The bus park on Mayor's Avenue (the Marks & Spencer site, docs/1967/wheels.md §5): buses side by side, noses out
  // to the road. The plot's south-east edge runs from (-388.7, 537.9) to (-364.2, 547.1).
  const b0 = { e: -388.7, n: 537.9 };
  const ub = { e: 24.5 / 26.2, n: 9.2 / 26.2 };
  const inward = { e: -0.47, n: 0.88 };
  const busPark: VehicleId[] = ['decker', 'single', 'decker', 'single', 'coach'];
  busPark.forEach((id, i) => {
    const along = 3.5 + i * 4.2;
    const depth = id === 'decker' ? 5.2 : 5.6;
    buses.push({ id, e: b0.e + ub.e * along + inward.e * depth, n: b0.n + ub.n * along + inward.n * depth, yaw: bearing(-inward.e, -inward.n) });
  });

  // The Embankments' parking: nose to the river where the quay is wide enough; the Boat Float's south side.
  const mix = parkedMix(cars);
  for (const name of BAY_ROADS) {
    for (const r of named(name)) {
      for (const b of riverBays(r, 0, 1, BAY.pitch, BAY.depth, ground)) {
        // Gull Britannia: seven bays in ten taken; the lower preset spares three in seven of those (four in ten taken).
        if (!clearOfMissions(b.e, b.n, 3) || rng.next() < 0.3) continue;
        park({ id: pickWeighted(rng, mix), e: b.e, n: b.n, yaw: b.yaw, spare: 0.43, bay: true });
      }
    }
  }
  // The Boat Float's west side (The Quay): cars nose to the basin along its rail, south of the steps. (the lead, 14 Dec
  // 2026: they stood along the south side, on a bank the survey's ground ran out into the basin; the south quay as
  // built is a pavement's width, src/render/boatfloatPlan.ts. The draws are as they were, bay for bay, so that no
  // other car in the town changes.)
  const west = floatWall('west');
  let bay = 0;
  for (let e = -336; e <= -312; e += 2.7, bay++) {
    if (rng.next() < 0.25 || !clearOfMissions(e, 363.6, 3)) continue;
    const id = pickWeighted(rng, mix);
    const [pe, pn] = onFloatWall(west, FLOAT_BAYS.s0 + bay * FLOAT_BAYS.pitch, -FLOAT_BAYS.back);
    if (clearOfMissions(pe, pn, 3)) park({ id, e: pe, n: pn, yaw: Math.atan2(west.re, west.rn), spare: 0.33, bay: true, quay: true });
  }
  // Cars waiting for the ferries (a seeded mix; a van at the back of the longer queues).
  for (const q of FERRY_QUEUES) {
    ferryQueue(q).forEach((p, k) => {
      if (!clearOfMissions(p.e, p.n, 2)) return;
      const id: VehicleId = q.count > 4 && k === q.count - 1 ? 'bedford' : pickWeighted(rng, mix);
      park({ id, e: p.e, n: p.n, yaw: p.yaw });
    });
  }
  // A flatbed loading on the North Embankment, a coal lorry by Hawke's warehouses in Mayor's Avenue, a milk float.
  const lorry = besideRoad(roads, 'North Embankment', 0.8, 2.6, { e: -252, n: 560 });
  if (lorry && clearOfMissions(lorry.e, lorry.n, 4)) park({ id: 'flatbed', e: lorry.e, n: lorry.n, yaw: lorry.yaw });
  const coal = besideRoad(roads, "Mayor's Avenue", 0.55, 2.4, { e: -342, n: 554 });
  if (coal) park({ id: 'coal', e: coal.e, n: coal.n, yaw: coal.yaw });
  const float = besideRoad(roads, 'Clarence Street', 0.3, 1.9, { e: -350, n: 630 });
  if (float) park({ id: 'float', e: float.e, n: float.n, yaw: float.yaw });
  // Two-wheelers and a pram and a hand cart, on the pavements.
  const small: [VehicleId, string, number, number, { e: number; n: number }, number?][] = [
    ['bicycle', 'Duke Street', 0.2, 3.3, { e: -400, n: 412 }, 0.25],
    ['bicycle', 'Duke Street', 0.24, 3.3, { e: -400, n: 412 }, -0.25],
    ['bicycle', 'Fairfax Place', 0.3, -3.3, { e: -348, n: 300 }, 0.22],
    ['bicycle', 'Fore Street', 0.4, 3.3, { e: 60, n: 75 }, 0.22],
    ['bicycle', 'Victoria Road', 0.5, 3.3, { e: -560, n: 352 }, -0.22],
    ['combo', "Mayor's Avenue", 0.75, 2.2, { e: -300, n: 600 }],
    ['scooter', 'Victoria Road', 0.6, 2.2, { e: -470, n: 390 }],
    ['pram', 'Fairfax Place', 0.7, -3.0, { e: -348, n: 300 }],
    ['handcart', 'The Quay', 0.6, -3.4, { e: -350, n: 395 }],
  ];
  for (const [id, road, f, off, near, lean] of small) {
    const p = besideRoad(roads, road, f, off, near);
    if (p && clearOfMissions(p.e, p.n, 1)) park({ id, e: p.e, n: p.n, yaw: p.yaw, lean });
  }

  // Telegraph poles up the hill streets, every 35 m on one side, and the wires between them.
  for (const [name, near] of [
    ['Clarence Hill', { e: -560, n: 520 }],
    ['Ridge Hill', { e: -430, n: 680 }],
    ['Higher Street', { e: 100, n: 100 }],
    ['Church Hill', { e: 140, n: -10 }],
    ['Beacon Road', { e: 200, n: -50 }],
  ] as const) {
    const lines = roads.filter((r) => r.n === name && r.l.length >= 2);
    for (const r of lines) {
      if (Math.min(...r.l.map((p) => Math.hypot(p[0] - near.e, p[1] - near.n))) > 220) continue;
      const one = [{ ...r, n: 'x' }];
      let len = 0;
      for (let i = 1; i < r.l.length; i++) len += Math.hypot(r.l[i]![0] - r.l[i - 1]![0], r.l[i]![1] - r.l[i - 1]![1]);
      const poles: { e: number; n: number; yaw: number }[] = [];
      for (let s = 4; s <= len - 2; s += 35) {
        const p = besideRoad(one, 'x', s / len, 3.2);
        if (p && clearOfMissions(p.e, p.n, 2)) poles.push(p);
      }
      poles.forEach((p) => add('pole', p));
      for (let i = 1; i < poles.length; i++) {
        const a = poles[i - 1]!;
        const b = poles[i]!;
        if (Math.hypot(b.e - a.e, b.n - a.n) > 45) continue;
        // Two wires from the ends of the crossarm (8.6 m, 0.6 m out), sagging 0.5 m: more read as a plank at a distance.
        for (const [h, x] of [[8.6, -0.6], [8.6, 0.6]] as const) {
          const wire: [number, number, number][] = [];
          const ax = { e: a.e + Math.cos(a.yaw) * x, n: a.n - Math.sin(a.yaw) * x };
          const bx = { e: b.e + Math.cos(b.yaw) * x, n: b.n - Math.sin(b.yaw) * x };
          const ga = ground(a.e, a.n) + h;
          const gb = ground(b.e, b.n) + h;
          for (let k = 0; k <= 6; k++) {
            const t = k / 6;
            wire.push([ax.e + (bx.e - ax.e) * t, ax.n + (bx.n - ax.n) * t, ga + (gb - ga) * t - 0.5 * 4 * t * (1 - t)]);
          }
          wires.push(wire);
        }
      }
    }
  }
  return { furniture, parked, buses, wires };
}

/** Half the footprint of a parked car or van, along and across (m), with a hand's width spare: a Bedford van is 4.3 × 1.8 m. */
export const PARKED_HALF: readonly [number, number] = [2.25, 0.95];

const insideRing = (ring: readonly (readonly [number, number])[], e: number, n: number): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ei, ni] = ring[i]!;
    const [ej, nj] = ring[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) inside = !inside;
  }
  return inside;
};

/**
 * Whether a parked vehicle's footprint (`PARKED_HALF` about (e, n), its nose at compass bearing `yaw`) is clear of every
 * building. The kerb parking is laid along road centre lines, and where the map's road runs close under a house the
 * kerb was inside it: a van in the eaves by St Saviour's. Tests the footprint's corners, edge middles and centre
 * against each outline, and each outline's corners against the footprint.
 */
export function clearOfBuildings(rings: readonly (readonly (readonly [number, number])[])[], half: readonly [number, number] = PARKED_HALF): (e: number, n: number, yaw: number) => boolean {
  const CELL = 25;
  const hash = new Map<number, number[]>();
  const key = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
  rings.forEach((r, k) => {
    if (r.length < 3) return;
    let e0 = Infinity, n0 = Infinity, e1 = -Infinity, n1 = -Infinity;
    for (const [e, n] of r) {
      e0 = Math.min(e0, e); e1 = Math.max(e1, e); n0 = Math.min(n0, n); n1 = Math.max(n1, n);
    }
    for (let i = Math.floor(e0 / CELL); i <= Math.floor(e1 / CELL); i++)
      for (let j = Math.floor(n0 / CELL); j <= Math.floor(n1 / CELL); j++) {
        const list = hash.get(key(i, j)) ?? [];
        list.push(k);
        hash.set(key(i, j), list);
      }
  });
  return (e, n, yaw) => {
    const [a, b] = half;
    const ue = Math.sin(yaw), un = Math.cos(yaw); // along
    const pts: [number, number][] = [];
    for (const s of [-1, 0, 1]) for (const t of [-1, 0, 1]) pts.push([e + ue * a * s + un * b * t, n + un * a * s - ue * b * t]);
    const near = new Set<number>();
    for (const [pe, pn] of pts) for (const k of hash.get(key(Math.floor(pe / CELL), Math.floor(pn / CELL))) ?? []) near.add(k);
    for (const k of near) {
      const r = rings[k]!;
      if (pts.some(([pe, pn]) => insideRing(r, pe, pn))) return false;
      for (const [re, rn] of r) {
        const de = re - e, dn = rn - n;
        if (Math.abs(de * ue + dn * un) < a && Math.abs(de * un - dn * ue) < b) return false;
      }
    }
    return true;
  };
}

// ------------------------------------------------------------------ the garrison's motor transport (Gull Britannia: motors)

/**
 * Where the garrison leaves its lorries and field cars (docs/1967/wheels.md §11): a fixed plan on no stream, the same
 * on both presets, laid after the street's draws so that no British car moves but those whose place a lorry takes.
 * `bay`: in the Embankment's nose-in bay nearest (e, n); `across`: a lorry parked along the quay across the three bays
 * about the one nearest (e, n), as a lorry that does not fit a bay is left; `here`: at (e, n), its nose to `yawDeg`.
 */
export interface MotorAsk {
  id: VehicleId;
  at: 'bay' | 'across' | 'here';
  e: number;
  n: number;
  yawDeg?: number;
  why: string;
}

/** The parade ground's frame (src/render/green/grounds.ts PARADE): along the range at 50.7°, across towards the river. */
const PARADE_AT = (a: number, c: number): [number, number] => {
  const u = (50.7 * Math.PI) / 180;
  return [-615 + Math.sin(u) * a + Math.cos(u) * c, 973 + Math.cos(u) * a - Math.sin(u) * c];
};
const KOMMANDATURA_LINE: readonly VehicleId[] = ['zil6', 'zilbox', 'gaz66', 'zil6', 'gaz69'];
/**
 * The line is dressed by its noses, on the tar before the College's terrace: the terrace's wall (a filled deck of the
 * landmark, in no building's outline) has its face 10.5 m to the range side of the parade ground's middle line, and the
 * longest lorry's tail stands 1.5 m off it. Each type's half length (m; tests/gull/motors.test.ts holds them to the
 * catalogue). At 11 m to the range side, as first planned, the five stood inside the terrace with their noses out of
 * its arches.
 */
export const KOMMANDATURA_NOSES_C = -2;
export const KOMMANDATURA_HALF: Readonly<Partial<Record<VehicleId, number>>> = { zil6: 3.465, zilbox: 3.465, gaz66: 2.9, gaz69: 1.925 };

export const GARRISON_MOTORS: readonly MotorAsk[] = [
  { id: 'zil6', at: 'across', e: -284.5, n: 168, why: 'the South Embankment: a lorry across three bays among the town’s cars' },
  { id: 'gaz69', at: 'bay', e: -286, n: 208, why: 'the South Embankment: a field car nose to the river by the Harbour Master’s boards' },
  { id: 'gaz69', at: 'bay', e: -270, n: 427, why: 'Dartmouth station’s post: the officer’s car in the bay beside the sandbags' },
  { id: 'gaz66', at: 'across', e: -262, n: 520, why: 'the North Embankment, by the mackerel trips: a lorry across the bays among the cars' },
  ...KOMMANDATURA_LINE.map((id, i): MotorAsk => {
    const [e, n] = PARADE_AT(-52 + i * 4.2, KOMMANDATURA_NOSES_C - KOMMANDATURA_HALF[id]!);
    return { id, at: 'here', e, n, yawDeg: 140.7, why: 'the Kommandatura: a line on the parade ground before the terrace, backs to its wall, noses dressed and to the river' };
  }),
  { id: 'gaz66', at: 'here', e: -351.5, n: 1192, yawDeg: 120, why: 'Sandquay’s post: on the yard’s hard, inside the gate and clear of the road' },
  // Gull Britannia: (the lead, 24 Dec 2026) Kingswear's post has no field car for now. It stood at (55.25, 55) before
  // the church's west door, in a hollow between the lane and the church's wall; when the corner at the foot of Fore
  // Street was cut to its pavement (FORE_STREET_CORNER, src/render/layout67/kingswearFormation.ts) the hollow fell a
  // metre under its nose. No level open ground is nearer than the station's yard (a search of the baked ground: the
  // Square is road and queue, Fore Street's pavement is the walkers'). It wants a made hardstanding: reports/backlog.md, O-91.
  // Gull Britannia: (battery, O-54) the missile battery on the hill (src/gull/game/battery.ts S75_SITE, 22 m east and
  // 26 m west of its middle): the lorry that draws the transloaders, by the track beside the generators, and a box
  // body by the control cabins. Each on the open field inside the wire, clear of every piece of the battery.
  { id: 'zil6', at: 'here', e: -1193, n: -358, yawDeg: 0, why: 'the missile battery on the hill: the transloaders’ lorry, by the generators' },
  { id: 'zilbox', at: 'here', e: -1241, n: -342, yawDeg: 180, why: 'the missile battery on the hill: a box body by the control cabins' },
];

/**
 * Gull Britannia: (ground11, C-9) the New Ground is the town's car park of 1967: fifteen cars in three loose rows between
 * the lanes across it, by a fixed plan as GARRISON_MOTORS is (on no stream, the same on both presets, after every draw).
 * Each is `s` metres along the middle lane from its south-west end and `off` to its left (north-west), nose to that side
 * or away from it (`out`), turned by `skew` degrees, as drivers leave them where no bay is painted. That the town parked
 * here in 1967 is assumed (docs/1967/groundeye.md has it open ground, and no more); the rows are ours.
 */
export const NEW_GROUND_FRAME = { e: -375.7, n: 490.3, deg: 56.49 } as const;
export const NEW_GROUND_CARS: readonly { id: VehicleId; s: number; off: number; skew: number; out?: true; paint: number }[] = [
  // Along the south side of the middle lane.
  { id: 'minor', s: 13.6, off: -4.1, skew: 3, paint: 0x9db39a },
  { id: 'ado16', s: 16.7, off: -4.4, skew: -4, paint: 0xebe3cc, out: true },
  { id: 'victor', s: 19.9, off: -4.3, skew: 2, paint: 0x41608a },
  { id: 'anglia', s: 25.8, off: -4.0, skew: -6, paint: 0xe8d77e },
  { id: 'traveller', s: 28.8, off: -4.2, skew: 1, paint: 0x7a817e },
  { id: 'mini', s: 31.7, off: -3.8, skew: 5, paint: 0x9a2420, out: true },
  // Facing them across the bay, along the north side of the lower lane.
  { id: 'farina', s: 39.8, off: -10.7, skew: 2, paint: 0x2d3c58 },
  { id: 'herald', s: 43.1, off: -10.5, skew: -5, paint: 0x9dbad6, out: true },
  { id: 'landrover', s: 46.3, off: -10.8, skew: 4, paint: 0x93a38c },
  { id: 'minor', s: 52.4, off: -11.0, skew: -2, paint: 0x1d1f22 },
  { id: 'cortina', s: 55.6, off: -10.9, skew: 3, paint: 0xeeebe1 },
  // And under the upper lane, past the siren and the tree.
  { id: 'minx', s: 64.6, off: 11.8, skew: -3, paint: 0xb8bfc2, out: true },
  { id: 'imp', s: 67.6, off: 12.1, skew: 6, paint: 0x4f2226 },
  { id: 'rover', s: 73.4, off: 11.7, skew: 0, paint: 0x1d1f22 },
  { id: 'ado16', s: 76.6, off: 11.9, skew: -4, paint: 0x6a2a2e, out: true },
];

/** The New Ground's cars placed (NEW_GROUND_CARS): each on the ground as drawn, as a car at a quay's rail is (`quay`). */
export function newGroundCars(): (Placement<VehicleId> & { paint: number })[] {
  const u = (NEW_GROUND_FRAME.deg * Math.PI) / 180;
  const [ue, un] = [Math.sin(u), Math.cos(u)];
  return NEW_GROUND_CARS.map((c) => ({
    id: c.id,
    e: NEW_GROUND_FRAME.e + ue * c.s - un * c.off,
    n: NEW_GROUND_FRAME.n + un * c.s + ue * c.off,
    yaw: u - Math.PI / 2 + (c.out ? Math.PI : 0) + (c.skew * Math.PI) / 180,
    paint: c.paint,
    quay: true,
  }));
}

/** Half a parked thing's footprint along and across (m): a military type's own, with a hand spare; else PARKED_HALF. */
export function footprintHalf(L: number, W: number, military: boolean): readonly [number, number] {
  return military ? [L / 2 + 0.15, W / 2 + 0.1] : PARKED_HALF;
}

/** Whether two parked footprints (centre, compass yaw of the nose, half along and across) meet: separating axes. */
export function footprintsMeet(a: { e: number; n: number; yaw: number; h: readonly [number, number] }, b: { e: number; n: number; yaw: number; h: readonly [number, number] }): boolean {
  const axes = [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2];
  const corners = (p: typeof a) => {
    const ue = Math.sin(p.yaw), un = Math.cos(p.yaw);
    return ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([s, t]) => [p.e + ue * p.h[0] * s + un * p.h[1] * t, p.n + un * p.h[0] * s - ue * p.h[1] * t] as const);
  };
  const ca = corners(a);
  const cb = corners(b);
  for (const ax of axes) {
    const ue = Math.sin(ax), un = Math.cos(ax);
    const pa = ca.map(([e, n]) => e * ue + n * un);
    const pb = cb.map(([e, n]) => e * ue + n * un);
    if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
  }
  return true;
}

/** The garrison's vehicles placed (GARRISON_MOTORS), each a parked placement with its own paint and `military` set. */
export function garrisonMotors(roads: readonly RoadLine[], ground: (e: number, n: number) => number, paint: number): (Placement<VehicleId> & { military: true; why: string })[] {
  const bays: { e: number; n: number; yaw: number }[] = [];
  for (const name of BAY_ROADS) for (const r of roads) if (r.n === name && r.l.length >= 2) bays.push(...riverBays(r, 0, 1, BAY.pitch, BAY.depth, ground));
  const nearest = (e: number, n: number) => bays.reduce((a, b) => (Math.hypot(b.e - e, b.n - n) < Math.hypot(a.e - e, a.n - n) ? b : a));
  const out: (Placement<VehicleId> & { military: true; why: string })[] = [];
  for (const m of GARRISON_MOTORS) {
    if (m.at === 'here') {
      out.push({ id: m.id, e: m.e, n: m.n, yaw: ((m.yawDeg ?? 0) * Math.PI) / 180, paint, military: true, why: m.why });
      continue;
    }
    if (!bays.length) continue;
    const b = nearest(m.e, m.n);
    // Across the bays: along the quay, its nose the way the traffic beside it runs (the bay's yaw is to the river).
    const yaw = m.at === 'bay' ? b.yaw : b.yaw + Math.PI / 2;
    out.push({ id: m.id, e: b.e, n: b.n, yaw, paint, bay: true, military: true, why: m.why });
  }
  return out;
}
