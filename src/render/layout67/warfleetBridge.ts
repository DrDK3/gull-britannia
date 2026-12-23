/**
 * Gull Britannia: (warfleet; O-25, D99, D182 to D184) the bridge of 1863 that carries Castle Road over Warfleet Creek
 * Road, as a plan: pure numbers (no three.js), from which the road network holds the road's level
 * (src/render/roads.ts), the model is drawn (src/render/landmarks67/warfleetBridge.ts) and the bake lists what is
 * solid (src/gull/view/heightCapture.ts, `bridges`).
 *
 * The survey's ground is bare earth with the bridge taken out, and Castle Road was laid on it: down 8 m into the
 * valley and across the lower road at its level. What the record has (docs/1967/warfleet-bridge.md):
 *  - list entry 1297074 (Grade II, read on British Listed Buildings): the road is embanked and ramps down a little to
 *    the south-east; coursed, roughly squared limestone; a single tall round-headed arch; on the outer, north-east
 *    side a plaque over the arch and pilaster buttresses up to a projecting drip course at the road's level, none on
 *    the other side; a parapet with a plain weathered coping; stone steps from the bridge's top down the south-west
 *    side to the lower road;
 *  - the 25-inch sheet of about 1904: walls down both sides of Castle Road from Weeke Hill's foot to the lime kiln,
 *    the steps along the south-west wall, a bench mark of 33.2 ft (10.1 m) on the road by the kiln, one of 48.9 ft
 *    (14.9 m) on Warfleet Road.
 * Everything else below is an estimate (E): the span, the springing, the crown's thickness, the parapet's height and
 * width, the buttresses' size and places, and the road's level over the arch, which follows from the two bench marks.
 */

export type Ground = (e: number, n: number) => number;

export const WARFLEET_BRIDGE = {
  road: 'Castle Road',
  lane: 'Warfleet Creek Road',
  /** Near where the two lines cross (m). */
  at: [-19.7, -620.7] as readonly [number, number],
  /** Castle Road's end at Weeke Hill's foot: it is held at the level of Warfleet Road's end there. */
  head: [-41.4, -586.4] as readonly [number, number],
  meets: 'Warfleet Road',
  /** Where the ramp ends, by the lime kiln, and its level there (m ODN): the bench mark of 33.2 ft, on a wall. */
  foot: [-12.2, -630.0] as readonly [number, number],
  footLevel: 10.2,
  /** Where the road is back on the survey's own ground, beyond the bend. */
  join: [5.5, -638.3] as readonly [number, number],
  /** The held profile's knees are eased over this (Gaussian sigma, m). */
  ease: 4,
  /** The road stands on walls, not on the ground cut to it, wherever it is this far (m) over the survey's ground. */
  walled: 1.0,
  /** On the uphill (south-west) side the wedge to Weeke Hill is made ground where it is no deeper than this (m). */
  wedge: 2.6,
  /** Between the parapets, half (m): the road's own half-width; the parapet's thickness and height over the road (E). */
  half: 2.25,
  parapet: 0.4,
  parapetH: 1.0,
  coping: 0.14,
  /** The arch: half its span, its springing's height over the lower road, the stone and fill over its crown (m; E). */
  radius: 2.6,
  crown: 0.55,
  /** The buttresses on the river side: width, how far proud, and where (m along from the arch's middle, + to Weeke Hill; E). */
  buttress: { w: 0.8, out: 0.35, at: [-12.6, 3.75, 8.4, 13.2, 18, 22.8, 27.6] },
  /** The lengths the solid deck and parapets are cut into (m): a step of a tenth of a metre at most on the ramp. */
  piece: 1,
} as const;

/** The samples of a road's profile that the plan reads (src/render/roads.ts `Profile`, a part). */
export interface BridgeProfile {
  e: ArrayLike<number>;
  n: ArrayLike<number>;
  de: ArrayLike<number>;
  dn: ArrayLike<number>;
  h: ArrayLike<number>;
  s: ArrayLike<number>;
}

/** The held road, as the network has it: Castle Road's profile, the samples on walls, the arch's place along it. */
export interface BridgeRoad {
  p: BridgeProfile;
  /** First and last sample of the length on walls. */
  k0: number;
  k1: number;
  /** Distance along Castle Road of the middle of the arch, and the lower road's level there (m ODN). */
  s: number;
  lane: number;
}

/** A point of the road's line: position, unit direction along, level. */
export interface Station {
  s: number;
  e: number;
  n: number;
  de: number;
  dn: number;
  h: number;
}

/** The road's line `s` m along it. */
export function stationAt(p: BridgeProfile, s: number): Station {
  const N = p.s.length;
  let k = 0;
  while (k < N - 2 && p.s[k + 1]! < s) k++;
  const f = Math.max(0, Math.min(1, (s - p.s[k]!) / (p.s[k + 1]! - p.s[k]! || 1)));
  const mix = (a: ArrayLike<number>) => a[k]! + (a[k + 1]! - a[k]!) * f;
  const de = mix(p.de);
  const dn = mix(p.dn);
  const l = Math.hypot(de, dn) || 1;
  return { s, e: mix(p.e), n: mix(p.n), de: de / l, dn: dn / l, h: mix(p.h) };
}

/** The point `off` m to the left of a station (left is the south-west side; the river side is negative). */
export const beside = (q: Station, off: number): [number, number] => [q.e - q.dn * off, q.n + q.de * off];

/** A level solid box: middle, compass heading, half-width across and half-length along it, and its two levels. */
export interface PlanBox {
  e: number;
  n: number;
  heading: number;
  hx: number;
  hz: number;
  h0: number;
  h1: number;
}

/** The arch's underside `x` m along the road from its middle (m ODN); undefined outside the span. */
export function intrados(b: BridgeRoad, x: number): number | undefined {
  const R = WARFLEET_BRIDGE.radius;
  if (Math.abs(x) >= R) return undefined;
  return springing(b) + Math.sqrt(R * R - x * x);
}

/** The springing's level (m ODN): the crown under the road, less the radius. */
export function springing(b: BridgeRoad): number {
  return stationAt(b.p, b.s).h - WARFLEET_BRIDGE.crown - WARFLEET_BRIDGE.radius;
}

/** What the plan needs of the flight of steps: its treads' tops. */
export type StepsTop = (e: number, n: number) => number | undefined;

/**
 * The lengths of the south-west wall that the steps come up through (m along): where the flight's treads stand just
 * outside it at the road's level.
 */
export function stepsGap(b: BridgeRoad, steps: StepsTop): [number, number] | undefined {
  const F = WARFLEET_BRIDGE;
  let a = Infinity;
  let z = -Infinity;
  for (let s = b.p.s[b.k0]!; s <= b.p.s[b.k1]!; s += 0.05) {
    const q = stationAt(b.p, s);
    const top = steps(...beside(q, F.half + F.parapet + 0.1));
    if (top === undefined || Math.abs(top - q.h) > 0.6) continue;
    a = Math.min(a, s);
    z = Math.max(z, s);
  }
  return z >= a ? [a - 0.2, z + 0.2] : undefined;
}

export interface BridgePlan {
  /** What is solid: the deck in lengths with the air under the arch, the parapets, the buttresses, the steps' fill. */
  boxes: PlanBox[];
  /** The road's line cut where the model and the solids are cut (m along), over the length on walls. */
  cuts: number[];
  gap?: [number, number];
  /** The rubble between the steps and the wall: along (from, to) and its top. */
  fill: { s0: number; s1: number; top: number }[];
}

/** The offsets (m, left) between which the steps' fill lies: from the wall's face to the flight's near edge. */
export const FILL_TO = 3.75;

/** What is solid of the bridge and its embankment's walls (m ODN), over `ground` as drawn. */
export function warfleetBridgePlan(b: BridgeRoad, ground: Ground, steps: StepsTop = () => undefined): BridgePlan {
  const F = WARFLEET_BRIDGE;
  const out = F.half + F.parapet;
  const s0 = b.p.s[b.k0]!;
  const s1 = b.p.s[b.k1]!;
  const cuts = new Set<number>([s0, s1]);
  const span = (from: number, to: number, piece: number) => {
    const m = Math.max(1, Math.ceil((to - from) / piece));
    for (let i = 0; i <= m; i++) cuts.add(from + ((to - from) * i) / m);
  };
  span(s0, b.s - F.radius, F.piece);
  span(b.s - F.radius, b.s + F.radius, 0.4);
  span(b.s + F.radius, s1, F.piece);
  const gap = stepsGap(b, steps);
  if (gap) for (const g of gap) cuts.add(g);
  const list = [...cuts].sort((x, y) => x - y).filter((v, i, a) => i === 0 || v - a[i - 1]! > 1e-6);
  const boxes: PlanBox[] = [];
  const fill: BridgePlan['fill'] = [];
  for (let i = 0; i + 1 < list.length; i++) {
    const a = list[i]!;
    const z = list[i + 1]!;
    const q = stationAt(b.p, (a + z) / 2);
    const heading = Math.atan2(q.de, q.dn);
    // A centimetre over at each end, so that two lengths meet with no crack between them (more on the bend).
    const hz = (z - a) / 2 + 0.02;
    let foot = Infinity;
    for (const o of [-out, 0, out]) foot = Math.min(foot, ground(...beside(q, o)));
    const under = intrados(b, q.s - b.s);
    boxes.push({ e: q.e, n: q.n, heading, hx: out, hz, h0: under ?? foot - 0.4, h1: q.h });
    for (const side of [-1, 1]) {
      if (side > 0 && gap && q.s > gap[0] && q.s < gap[1]) continue;
      const [e, n] = beside(q, side * (F.half + F.parapet / 2));
      boxes.push({ e, n, heading, hx: F.parapet / 2, hz, h0: q.h - 0.02, h1: q.h + F.parapetH });
    }
    // Between the steps and the wall: rubble up to the treads beside it.
    const top = steps(...beside(q, FILL_TO + 0.12));
    if (top !== undefined && top < q.h + 0.1) {
      const mid = (out + FILL_TO) / 2;
      const [e, n] = beside(q, mid);
      const g = Math.min(ground(e, n), top) - 0.4;
      boxes.push({ e, n, heading, hx: (FILL_TO - out) / 2, hz, h0: g, h1: top });
      fill.push({ s0: a, s1: z, top });
    }
  }
  for (const x of F.buttress.at) {
    const c = buttress(b, x, ground);
    if (c) boxes.push(c);
  }
  return { boxes, cuts: list, gap, fill };
}

/** The buttress `x` m along from the arch's middle on the river side, up to the drip course; undefined past the walls. */
export function buttress(b: BridgeRoad, x: number, ground: Ground): PlanBox | undefined {
  const F = WARFLEET_BRIDGE;
  const s = b.s + x;
  if (s < b.p.s[b.k0]! + 1 || s > b.p.s[b.k1]! - 1) return undefined;
  const q = stationAt(b.p, s);
  const [e, n] = beside(q, -(F.half + F.parapet + F.buttress.out / 2));
  const g = ground(e, n);
  if (q.h - g < 1.2) return undefined;
  return { e, n, heading: Math.atan2(q.de, q.dn), hx: F.buttress.out / 2, hz: F.buttress.w / 2, h0: g - 0.4, h1: q.h - 0.14 };
}
