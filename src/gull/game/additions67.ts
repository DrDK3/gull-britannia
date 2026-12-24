/**
 * Gull Britannia (agent enrich; owner, December 2026, O-98: "Please enrich the game with historically accurate additions
 * (British and Russian, civilian and military)"): what else would have been here in June 1967, on the river and at the
 * garrison's posts. Research, choice and every estimate: docs/1967/additions.md.
 *
 * One plan for each thing, from which its solid parts (the bake's lists `additions` and `additions-afloat`, through
 * src/gull/view/heightCapture.ts sceneryLists) and its drawing (src/render/additions67/) are both made, as the cruiser's
 * and the batteries' are. No cell of the grids knows of any of them, and no shared random stream is drawn on: they stand
 * where this file says, the same on both presets.
 *
 * Frames. A thing afloat: x starboard, y up from the waterline, z aft (her bow towards -z); a thing ashore: the same,
 * with y up from its own foot. Metres east and north of the Yacht Club; headings compass, in radians. Pure: no three.js.
 */
import type { SceneryList, ShapeData } from './scenery';

const rad = (d: number) => (d * Math.PI) / 180;
const cm = (v: number) => Math.round(v * 100) / 100;
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** A solid box in a thing's own frame: [x0, x1, z0, z1, y0, y1]. */
export type Box = [number, number, number, number, number, number];
/** A post: [x, z, y0, y1, r]. */
export type Post = [number, number, number, number, number];

export interface Place {
  e: number;
  n: number;
  heading: number;
  /** The level of its foot (m ODN), for a thing that does not take the ground's. */
  h?: number;
}

/** A point of a thing's own frame (x, z) on the map. */
export function placeAt(p: Place, x: number, z: number): [number, number] {
  return [p.e + x * Math.cos(p.heading) - z * Math.sin(p.heading), p.n - x * Math.sin(p.heading) - z * Math.cos(p.heading)];
}

// ------------------------------------------------------------------ 1. the flying boat

/**
 * The Navy's twin-turboprop flying boat (docs/1967/additions.md A1) at a buoy off the Kingswear shore, in the bay
 * across from Dartmouth station: 90 m of open water all round, clear of the moorings, the ferries, the aircraft and
 * S-197. Her nose lies to the south-west, where the wind comes from.
 */
export const FLYING_BOAT: Place & { length: number; span: number } = { e: 80, n: 335, heading: rad(228), length: 30.11, span: 29.84 };

/** Her hull by stations: z, half-width, top, the chine's height and half-width, the keel. */
export const FB_HULL: readonly { z: number; w: number; top: number; chine: number; cw: number; keel: number }[] = [
  { z: -13.7, w: 0.72, top: 1.62, chine: 0.5, cw: 0.55, keel: 0.02 },
  { z: -12.4, w: 1.05, top: 1.95, chine: 0.24, cw: 0.98, keel: -0.6 },
  { z: -10, w: 1.28, top: 2.28, chine: 0.04, cw: 1.3, keel: -1.0 },
  { z: -6, w: 1.36, top: 2.45, chine: -0.06, cw: 1.42, keel: -1.15 },
  { z: 0.9, w: 1.36, top: 2.45, chine: -0.06, cw: 1.42, keel: -1.15 },
  { z: 4, w: 1.28, top: 2.38, chine: 0.2, cw: 1.15, keel: -0.5 },
  { z: 7.5, w: 1.02, top: 2.26, chine: 0.72, cw: 0.82, keel: 0.2 },
  { z: 10.2, w: 0.62, top: 2.12, chine: 1.16, cw: 0.45, keel: 0.86 },
  { z: 12.4, w: 0.24, top: 1.98, chine: 1.62, cw: 0.16, keel: 1.52 },
];
/** Her wing from the middle to the tip (starboard): how far out, its height, leading and trailing edges, thickness. */
export const FB_WING: readonly { x: number; y: number; le: number; te: number; t: number }[] = [
  { x: 0, y: 2.38, le: -3.1, te: 1.7, t: 0.8 },
  { x: 1.3, y: 2.62, le: -3.1, te: 1.7, t: 0.78 },
  { x: 4.4, y: 3.98, le: -2.95, te: 1.4, t: 0.68 },
  { x: 5.6, y: 4.0, le: -2.85, te: 1.3, t: 0.62 },
  { x: 12.2, y: 3.52, le: -2.1, te: 0.62, t: 0.36 },
  { x: 14.92, y: 3.32, le: -1.5, te: 0.36, t: 0.16 },
];
/** Her engines: how far out, the axis's height, the spinner's nose, the propeller's plane and radius, the pipe's end. */
export const FB_ENGINE = { x: 4.4, y: 4.42, nose: -6.55, prop: -6.05, r: 2.42, tail: 2.5, girth: 0.6 } as const;
/** Her tail: the tailplane's reach and rise, the fins' middle, half-height and half-chord. */
export const FB_TAIL = { reach: 4.35, y0: 2.15, y1: 3.5, le: 8.9, te: 11.2, fin: { y: 3.75, z: 10.2, hh: 1.85, hc: 1.32 } } as const;
export const FB_FLOAT = { x: 12.3, y: 0.12, z0: -2.9, z1: 1.5, r: 0.4 } as const;
/** The refuelling launch alongside her port quarter (in the flying boat's frame), and the buoy ahead of her. */
export const FB_LAUNCH = { x: -3.05, z: 6.4, length: 8.6, beam: 2.5, deck: 0.18, rail: 0.72 } as const;
export const FB_BUOY = { z: -21.5, r: 0.85, top: 0.75 } as const;

/** Where one of her crew stands to fish, on the hull's back abaft the wing, facing starboard: his rod is drawn with her. */
export const FB_FISHER = { x: 0, z: 5.2, y: 2.31 } as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** The wing `x` out. */
export function wingAt(x: number): { y: number; le: number; te: number; t: number } {
  const i = Math.max(0, FB_WING.findIndex((r, k) => k > 0 && x <= r.x) - 1);
  const [a, b] = [FB_WING[i]!, FB_WING[i + 1]!];
  const k = Math.min(1, (x - a.x) / (b.x - a.x));
  return { y: lerp(a.y, b.y, k), le: lerp(a.le, b.le, k), te: lerp(a.te, b.te, k), t: lerp(a.t, b.t, k) };
}

export function flyingBoatShape(): ShapeData {
  const b: Box[] = [];
  // The hull, a slab between each two stations; the canopy; the boom.
  for (let i = 0; i + 1 < FB_HULL.length; i++) {
    const [p, q] = [FB_HULL[i]!, FB_HULL[i + 1]!];
    const w = (p.w + q.w) / 2;
    b.push([-w, w, p.z, q.z, Math.min(p.keel, q.keel), (p.top + q.top) / 2 - 0.04]);
  }
  b.push([-0.62, 0.62, -15.0, -13.7, 0.5, 1.75], [-0.78, 0.78, -9.7, -6.6, 2.2, 3.05], [-0.18, 0.18, 12.4, 15.06, 1.6, 1.92]);
  for (const s of [-1, 1]) {
    const side = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): Box => (s > 0 ? [x0, x1, z0, z1, y0, y1] : [-x1, -x0, z0, z1, y0, y1]);
    // The wing in level steps, each as thick as the wing: narrow ones up the bend, wider ones out to the tip.
    const cuts = [1.3, 1.8, 2.3, 2.8, 3.3, 3.8, 4.4, 5.6, 7.3, 9, 10.7, 12.4, 13.7, 14.9];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const m = wingAt((cuts[i]! + cuts[i + 1]!) / 2);
      b.push(side(cuts[i]!, cuts[i + 1]!, m.le + 0.1, m.te - 0.35, m.y - m.t / 2, m.y + m.t / 2 - 0.03));
    }
    const E = FB_ENGINE;
    b.push(side(E.x - 0.5, E.x + 0.5, E.nose + 0.6, E.tail - 0.8, E.y - 0.55, E.y + 0.55));
    const T = FB_TAIL;
    for (let i = 0; i < 6; i++) {
      const y = lerp(T.y0, T.y1, (i + 0.5) / 6);
      b.push(side((T.reach * i) / 6, (T.reach * (i + 1)) / 6, T.le + 0.15, T.te - 0.2, y - 0.12, y + 0.12));
    }
    const F = T.fin;
    b.push(side(T.reach - 0.12, T.reach + 0.12, F.z - F.hc * 0.8, F.z + F.hc * 0.8, F.y - F.hh * 0.6, F.y + F.hh * 0.6));
    b.push(side(T.reach - 0.12, T.reach + 0.12, F.z - F.hc * 0.45, F.z + F.hc * 0.45, F.y - F.hh * 0.92, F.y + F.hh * 0.92));
    b.push(side(FB_FLOAT.x - 0.36, FB_FLOAT.x + 0.36, FB_FLOAT.z0 + 0.3, FB_FLOAT.z1 - 0.3, -0.3, FB_FLOAT.y + 0.36));
    b.push(side(FB_FLOAT.x - 0.1, FB_FLOAT.x + 0.1, -1.5, 0.1, 0.4, 3.4));
  }
  // The launch: her bottom, her sides, her stem and transom, the drums amidships.
  const L = FB_LAUNCH;
  const [z0, z1, h] = [L.z - L.length / 2, L.z + L.length / 2, L.beam / 2];
  b.push([L.x - h + 0.1, L.x + h - 0.1, z0 + 1.6, z1, -0.3, L.deck], [L.x - h, L.x - h + 0.16, z0 + 1.9, z1 - 0.1, -0.2, L.rail], [L.x + h - 0.16, L.x + h, z0 + 1.9, z1 - 0.1, -0.2, L.rail]);
  b.push([L.x - 0.75, L.x + 0.75, z0 + 0.5, z0 + 1.9, -0.2, L.rail + 0.1], [L.x - h + 0.1, L.x + h - 0.1, z1 - 0.2, z1, -0.2, L.rail]);
  b.push([L.x - 0.72, L.x + 0.72, L.z - 1.3, L.z + 0.6, L.deck, L.deck + 0.9]);
  b.push([-FB_BUOY.r, FB_BUOY.r, FB_BUOY.z - FB_BUOY.r, FB_BUOY.z + FB_BUOY.r, -0.5, FB_BUOY.top]);
  return { b: b.map((q) => q.map(cm)), p: [] };
}

// ------------------------------------------------------------------ 2. the salmon netsmen

/**
 * The Dart's salmon netsmen (docs/1967/additions.md B1) at the mouth of Old Mill Creek: their clinker rowing boat has
 * gone out from the beach with one end of the seine and is coming round with it, so she heads west with the net going
 * over her stern, and the rope's other end is in a man's hands on the shingle 32 m south of her.
 */
export const NET_BOAT: Place & { length: number; beam: number; floor: number; rail: number } = { e: -566, n: 1420, heading: rad(270), length: 4.9, beam: 1.7, floor: 0.02, rail: 0.5 };
/** The beach, in the same frame but on the ground as drawn: the hauling man's feet. */
export const NET_BEACH: Place = { e: -566, n: 1388, heading: rad(270) };
/** The seine's head rope from the boat's stern to the beach, in her frame: the corks float along it. */
export const NET_LINE: readonly (readonly [number, number])[] = [[0, 2.9], [-1.6, 6.2], [-5, 10], [-10, 12.4], [-16, 12], [-21.5, 9], [-27, 5.2], [-31.4, 0.7]];
/** `u` (0 the boat to 1 the beach) along the head rope: a curve through its points. */
export function netAt(u: number): [number, number] {
  const q = Math.max(0, Math.min(1, u)) * (NET_LINE.length - 1);
  const i = Math.min(NET_LINE.length - 2, Math.floor(q));
  const t = q - i;
  const p = (k: number) => NET_LINE[Math.max(0, Math.min(NET_LINE.length - 1, k))]!;
  const c = (k: 0 | 1) => {
    const [a, b, d, e] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]];
    return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3);
  };
  return [c(0), c(1)];
}
export const NET_BASKETS: readonly (readonly [number, number])[] = [[-1.4, 1.9], [-1.9, 2.5]];

function netBoatShape(): ShapeData {
  const [h, l, f, r] = [NET_BOAT.beam / 2, NET_BOAT.length / 2, NET_BOAT.floor, NET_BOAT.rail];
  const b: Box[] = [
    [-h + 0.12, h - 0.12, -l + 1.0, l, -0.2, f],
    [-h, -h + 0.1, -l + 1.3, l - 0.1, -0.15, r],
    [h - 0.1, h, -l + 1.3, l - 0.1, -0.15, r],
    [-0.42, 0.42, -l + 0.2, -l + 1.0, -0.1, r + 0.08],
    [-h + 0.14, h - 0.14, l - 0.14, l, -0.1, r],
    // The net in her stern.
    [-0.5, 0.5, 1.45, 2.2, f, f + 0.42],
  ];
  return { b: b.map((q) => q.map(cm)), p: [] };
}
function netBeachShape(): ShapeData {
  return { b: NET_BASKETS.map(([x, z]) => [x - 0.24, x + 0.24, z - 0.24, z + 0.24, -0.3, 0.36].map(cm)), p: [] };
}

// ------------------------------------------------------------------ 3. the field kitchen

/**
 * The battery's field kitchen (docs/1967/additions.md A3) on the grass of Coronation Park, 55 m south of the battery's
 * middle and outside its wire: a one-axle trailer with its boilers lit, its chimney up, a table of bread, a pile of
 * logs, a bench to eat on, and the queue. Its towbar points up the park; the queue is on its river side.
 */
export const KITCHEN: Place = { e: -304, n: 757, heading: rad(8) };
/** The trailer: its body, the chimney's place and height, the wheels. */
export const KP = { half: 0.72, z0: -1.25, z1: 1.3, floor: 0.62, top: 1.5, chimney: { x: -0.42, z: -0.95, r: 0.105, h: 3.25 }, wheel: { x: 0.8, z: 0.12, r: 0.44, w: 0.22 }, bar: -2.45 } as const;
export const KITCHEN_TABLE = { x: 1.55, z: -1.55, w: 0.7, l: 1.5, h: 0.78 } as const;
export const KITCHEN_LOGS = { x: -2.1, z: -1.5, w: 0.5, l: 1.4, h: 0.62 } as const;
export const KITCHEN_BENCH = { x: -2.9, z: 1.5, w: 0.3, l: 2.0, h: 0.45 } as const;

function kitchenShape(): ShapeData {
  const T = KITCHEN_TABLE;
  const L = KITCHEN_LOGS;
  const S = KITCHEN_BENCH;
  const W = KP.wheel;
  const b: Box[] = [
    [-KP.half, KP.half, KP.z0, KP.z1, KP.floor - 0.12, KP.top],
    [-0.08, 0.08, KP.bar, KP.z0, 0.42, 0.56],
    [T.x - T.w / 2, T.x + T.w / 2, T.z - T.l / 2, T.z + T.l / 2, 0, T.h],
    [L.x - L.w / 2, L.x + L.w / 2, L.z - L.l / 2, L.z + L.l / 2, 0, L.h],
    [S.x - S.w / 2, S.x + S.w / 2, S.z - S.l / 2, S.z + S.l / 2, 0, S.h],
  ];
  for (const s of [-1, 1]) b.push([s > 0 ? W.x : -W.x - W.w, s > 0 ? W.x + W.w : -W.x, W.z - W.r * 0.85, W.z + W.r * 0.85, 0, W.r * 2]);
  return { b: b.map((q) => q.map(cm)), p: [[KP.chimney.x, KP.chimney.z, KP.top, KP.chimney.h, KP.chimney.r].map(cm)] };
}

// ------------------------------------------------------------------ 4. the houseboat

/**
 * A motor gun boat of the war, sold out of the service and lived in (docs/1967/additions.md B2), in a mud berth on the
 * south side of the mouth of Old Mill Creek: she takes the ground at every tide and has settled there, so she stands on
 * the bed like a building (`h`, the level of her old waterline, m ODN) and the water comes and goes about her. The bank
 * is to starboard, and a plank goes to it.
 */
export const HOUSEBOAT: Place & { h: number; length: number; beam: number } = { e: -700, n: 1332, heading: rad(80), h: 1.15, length: 21.87, beam: 6.27 };
/** Her sheer: the deck's half-width and height at `t` (0 the stem to 1 the transom), and the chine's and the keel's. */
export function gunboatAt(t: number): { w: number; deck: number; chine: number; cw: number; keel: number; z: number } {
  const w = 3.135 * Math.sin((Math.PI / 2) * Math.min(1, (t + 0.004) / 0.52)) ** 0.74 * (t > 0.6 ? 1 - 0.13 * ((t - 0.6) / 0.4) ** 2 : 1);
  const fore = Math.max(0, 1 - t / 0.62);
  return {
    w,
    deck: 1.36 + 0.95 * fore ** 1.9,
    chine: -0.12 + 1.15 * fore ** 2.1,
    cw: w * (0.9 - 0.42 * fore ** 1.2),
    keel: -1.05 + (t < 0.2 ? 1.5 * (1 - t / 0.2) ** 2.4 : 0) + 0.35 * Math.max(0, (t - 0.55) / 0.45),
    z: -HOUSEBOAT.length / 2 + t * HOUSEBOAT.length,
  };
}
const gunboatDeck = (z: number) => gunboatAt((z + HOUSEBOAT.length / 2) / HOUSEBOAT.length).deck;
/** What stands on her deck: the wheelhouse she was built with, the boarded cabin she was not, the old gun's ring, the stove. */
export const HB_WHEELHOUSE = { x: 1.15, z0: -3.4, z1: -0.7, h: 1.75 } as const;
export const HB_CABIN = { x: 1.95, z0: -0.7, z1: 5.9, h: 2.05, ridge: 0.55 } as const;
export const HB_TUB = { z: -5.7, r: 1.02, h: 0.72 } as const;
export const HB_AFT_TUB = { z: 8.3, r: 0.95, h: 0.6 } as const;
export const HB_STOVE = { x: -1.1, z: 4.4, r: 0.09, h: 3.55 } as const;
export const HB_MAST = { z: -1.05, r: 0.07, h: 5.6 } as const;
/** The washing's far post at her stern, and the plank: from her starboard rail to the bank. */
export const HB_POST = { x: 0, z: 10.3, h: 2.6 } as const;
export const HB_PLANK = { z: 7.0, x0: 2.75, x1: 10.6, w: 0.42 } as const;
/** The bank's level at the plank's foot over her waterline (m): the ground there is 2.68 m ODN. */
export const HB_BANK = 1.53;

function houseboatShape(): ShapeData {
  const b: Box[] = [];
  const cuts = [0.02, 0.07, 0.13, 0.2, 0.28, 0.38, 0.5, 0.7, 0.87, 1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [p, q, m] = [gunboatAt(cuts[i]!), gunboatAt(cuts[i + 1]!), gunboatAt((cuts[i]! + cuts[i + 1]!) / 2)];
    b.push([-m.w, m.w, p.z, q.z, -1.2, m.deck]);
  }
  const W = HB_WHEELHOUSE;
  const wy = gunboatDeck((W.z0 + W.z1) / 2);
  b.push([-W.x, W.x, W.z0 + 0.2, W.z1, wy, wy + W.h]);
  const C = HB_CABIN;
  const cy = gunboatDeck(C.z0);
  b.push([-C.x, C.x, C.z0, C.z1, cy - 0.1, cy + C.h]);
  // The roof's pitch in three steps a side.
  for (let k = 1; k <= 3; k++) b.push([-C.x * (1 - k / 3.6), C.x * (1 - k / 3.6), C.z0, C.z1, cy + C.h - 0.05, cy + C.h + C.ridge * (k / 3.6) * 0.98]);
  for (const T of [HB_TUB, HB_AFT_TUB]) {
    const y = gunboatDeck(T.z);
    b.push([-T.r * 0.92, T.r * 0.92, T.z - T.r * 0.92, T.z + T.r * 0.92, y - 0.1, y + T.h - 0.08]);
  }
  const P = HB_PLANK;
  const y0 = gunboatDeck(P.z) + 0.1;
  for (let i = 0; i < 8; i++) {
    const y = lerp(y0, HB_BANK + 0.08, (i + 0.5) / 8);
    b.push([lerp(P.x0, P.x1, i / 8), lerp(P.x0, P.x1, (i + 1) / 8), P.z - P.w / 2, P.z + P.w / 2, y - 0.08, y]);
  }
  const post = (x: number, z: number, y0b: number, y1: number, r: number): Post => [x, z, y0b, y1, r];
  return {
    b: b.map((q) => q.map(cm)),
    p: [post(HB_STOVE.x, HB_STOVE.z, cy + C.h, cy + HB_STOVE.h, HB_STOVE.r), post(0, HB_MAST.z, wy, wy + HB_MAST.h, HB_MAST.r), post(HB_POST.x, HB_POST.z, gunboatDeck(HB_POST.z), gunboatDeck(HB_POST.z) + HB_POST.h, 0.05)].map((q) => q.map(cm)),
  };
}

// ------------------------------------------------------------------ 5. the armoured carrier

/**
 * A BTR-60PB (docs/1967/additions.md A2) on the grass at the park's north end, where the road comes down to the Higher
 * Ferry: parked with its nose to the river, two of its section on the roof and one with a bucket at the wheels.
 */
export const BTR: Place = { e: -290, n: 890, heading: rad(118) };
/** 7.56 m long, 2.83 m wide, 2.31 m to the turret's top; four axles, eight wheels alike. */
export const BT = { half: 1.415, z0: -3.78, z1: 3.78, belly: 0.5, waist: 1.12, deck: 1.86, axles: [-2.62, -1.27, 0.66, 2.01], wheel: { r: 0.56, w: 0.3 }, turret: { z: -1.62, r: 0.72, top: 2.31 }, gun: 2.09, muzzle: -3.62 } as const;
/** The hull's half-width at height y, and its nose and tail there: a boat's bow, sides leaning in above the waist. */
export function carrierAt(y: number): { w: number; z0: number; z1: number } {
  const up = Math.max(0, (y - BT.waist) / (BT.deck - BT.waist));
  const down = Math.max(0, (BT.waist - y) / (BT.waist - BT.belly));
  return { w: BT.half - 0.03 - 0.38 * up - 0.5 * down ** 2.2, z0: BT.z0 + 1.38 * up ** 1.05 + 1.0 * down ** 1.3, z1: BT.z1 - 0.34 * up - 0.42 * down };
}

function carrierShape(): ShapeData {
  const b: Box[] = [];
  const ys = [0.52, 0.8, 1.12, 1.32, 1.5, 1.68, 1.86];
  for (let i = 0; i + 1 < ys.length; i++) {
    const m = carrierAt((ys[i]! + ys[i + 1]!) / 2);
    b.push([-m.w, m.w, m.z0, m.z1, ys[i]!, ys[i + 1]!]);
  }
  for (const s of [-1, 1]) for (const z of BT.axles) {
    const [x0, x1] = [BT.half - BT.wheel.w - 0.02, BT.half - 0.02];
    b.push([s > 0 ? x0 : -x1, s > 0 ? x1 : -x0, z - BT.wheel.r * 0.86, z + BT.wheel.r * 0.86, 0, BT.wheel.r * 1.9]);
  }
  const T = BT.turret;
  b.push([-T.r * 0.85, T.r * 0.85, T.z - T.r * 0.85, T.z + T.r * 0.85, BT.deck, BT.deck + 0.24], [-0.42, 0.42, T.z - 0.42, T.z + 0.42, BT.deck + 0.24, T.top]);
  b.push([-0.07, 0.07, BT.muzzle, T.z - 0.5, BT.gun - 0.07, BT.gun + 0.07]);
  return { b: b.map((q) => q.map(cm)), p: [] };
}

// ------------------------------------------------------------------ people

/** Somebody of the additions, by a fixed plan (src/render/population.ts, the last of the street's standing people). */
export interface AdditionMan {
  /** Which addition they belong to: people of one are cleared together. */
  of: AdditionId;
  /** In the thing's own frame. */
  x: number;
  z: number;
  /** On a deck: feet above the thing's own datum (the water, afloat). Undefined: on the ground as drawn. */
  y?: number;
  /** Facing, in degrees from the thing's own bow (clockwise). */
  turn: number;
  look: 'man' | 'woman' | 'casual' | 'garrison';
  act: 'idle' | 'chat' | 'sit' | 'fish' | 'hold' | 'watch';
  prop?: 'cup' | 'clipboard' | 'glasses';
}

export type AdditionId = 'flying-boat' | 'net-boat' | 'net-beach' | 'kitchen' | 'houseboat' | 'carrier';

export const ADDITION_PLACES: Readonly<Record<AdditionId, Place>> = { 'flying-boat': FLYING_BOAT, 'net-boat': NET_BOAT, 'net-beach': NET_BEACH, kitchen: KITCHEN, houseboat: HOUSEBOAT, carrier: BTR };

export const ADDITION_FOLK: readonly AdditionMan[] = [
  // One of the crew fishing off the hull abaft the wing; the launch's man at her drums with his list; her helmsman.
  { of: 'flying-boat', ...FB_FISHER, turn: 90, look: 'garrison', act: 'fish' },
  { of: 'flying-boat', x: FB_LAUNCH.x - 0.1, z: FB_LAUNCH.z + 1.35, y: FB_LAUNCH.deck, turn: 20, look: 'garrison', act: 'hold', prop: 'clipboard' },
  { of: 'flying-boat', x: FB_LAUNCH.x, z: FB_LAUNCH.z + 3.0, y: FB_LAUNCH.deck, turn: 0, look: 'garrison', act: 'idle' },
  // The netsmen: one at the oars, his back to where they are going; one shooting the net over the stern; the man on the
  // beach with the rope; and the fourth, who has the baskets and an opinion.
  { of: 'net-boat', x: 0, z: 0.0, y: NET_BOAT.floor, turn: 180, look: 'casual', act: 'sit' },
  { of: 'net-boat', x: 0.05, z: 1.1, y: NET_BOAT.floor, turn: 180, look: 'casual', act: 'hold' },
  { of: 'net-beach', x: 0, z: 0, turn: 62, look: 'casual', act: 'hold' },
  { of: 'net-beach', x: -1.9, z: 0.9, turn: 78, look: 'man', act: 'idle' },
  // The kitchen: the cook at his boilers with a mug to taste from; the queue on the river side, tins out, the fifth
  // not a soldier at all; two eating on the bench.
  { of: 'kitchen', x: 1.42, z: 0.35, turn: 90, look: 'garrison', act: 'hold', prop: 'cup' },
  { of: 'kitchen', x: 2.5, z: 0.4, turn: 272, look: 'garrison', act: 'hold', prop: 'cup' },
  { of: 'kitchen', x: 3.35, z: 0.5, turn: 266, look: 'garrison', act: 'hold', prop: 'cup' },
  { of: 'kitchen', x: 4.2, z: 0.34, turn: 280, look: 'garrison', act: 'chat' },
  { of: 'kitchen', x: 5.0, z: 0.55, turn: 100, look: 'garrison', act: 'chat' },
  { of: 'kitchen', x: 5.95, z: 0.4, turn: 268, look: 'man', act: 'hold', prop: 'cup' },
  { of: 'kitchen', x: 6.8, z: 0.52, turn: 262, look: 'garrison', act: 'idle' },
  { of: 'kitchen', x: KITCHEN_BENCH.x, z: KITCHEN_BENCH.z - 0.45, turn: 90, look: 'garrison', act: 'sit' },
  { of: 'kitchen', x: KITCHEN_BENCH.x, z: KITCHEN_BENCH.z + 0.45, turn: 84, look: 'garrison', act: 'sit' },
  // The houseboat: her owner on the fore deck by the gun's geraniums, with a mug; his wife at the washing.
  { of: 'houseboat', x: 0.9, z: -7.6, y: 1.8, turn: 200, look: 'casual', act: 'hold', prop: 'cup' },
  { of: 'houseboat', x: -1.5, z: 7.1, y: 1.36, turn: 60, look: 'woman', act: 'idle' },
  // The carrier: one on the roof with glasses on the ferry, one beside him with tea; the driver looking at a wheel; a
  // boy's father being told he may look but not climb.
  { of: 'carrier', x: 0.2, z: 0.6, y: BT.deck, turn: 350, look: 'garrison', act: 'watch', prop: 'glasses' },
  { of: 'carrier', x: -0.4, z: 1.75, y: BT.deck, turn: 40, look: 'garrison', act: 'hold', prop: 'cup' },
  { of: 'carrier', x: 2.15, z: -1.2, turn: 268, look: 'garrison', act: 'idle' },
  { of: 'carrier', x: -2.6, z: -0.9, turn: 200, look: 'garrison', act: 'chat' },
  { of: 'carrier', x: -2.75, z: 0.35, turn: 12, look: 'casual', act: 'chat' },
];
export const ADDITION_GROUP = 10_000_000;

/**
 * Where somebody of the plan stands (m east, north), faces (compass, rad) and has their feet: over the water (`floating`),
 * on a deck that stands on the bed, or on the ground as drawn.
 */
export function additionFolkAt(m: AdditionMan, ground: (e: number, n: number) => number): { e: number; n: number; facing: number; y: number; floating: boolean } {
  const p = ADDITION_PLACES[m.of];
  const [e, n] = placeAt(p, m.x, m.z);
  const floating = m.y !== undefined && ADDITIONS_AFLOAT.includes(m.of);
  return { e, n, facing: p.heading + rad(m.turn), floating, y: m.y === undefined ? ground(e, n) : floating ? m.y : additionFoot(m.of, ground) + m.y };
}

// ------------------------------------------------------------------ the bake's lists

/** What is solid of each, in its own frame. */
export const ADDITION_SHAPES: Readonly<Record<AdditionId, () => ShapeData>> = { 'flying-boat': flyingBoatShape, 'net-boat': netBoatShape, 'net-beach': netBeachShape, kitchen: kitchenShape, houseboat: houseboatShape, carrier: carrierShape };

/** Which ride with the tide. */
export const ADDITIONS_AFLOAT: readonly AdditionId[] = ['flying-boat', 'net-boat'];
const IDS = Object.keys(ADDITION_PLACES) as AdditionId[];

/** A thing ashore stands with its foot on the ground as drawn at its place: every one is on level ground, or a beach whose things ask for their own. */
export const additionFoot = (id: AdditionId, ground: (e: number, n: number) => number): number => ADDITION_PLACES[id].h ?? ground(ADDITION_PLACES[id].e, ADDITION_PLACES[id].n);

function list(kind: string, tag: string, afloat: boolean, ids: readonly AdditionId[], foot: (id: AdditionId) => number): SceneryList {
  return {
    kind,
    tag,
    sight: true,
    afloat,
    shapes: ids.map((id) => ADDITION_SHAPES[id]()),
    things: ids.map((id, shape) => {
      const p = ADDITION_PLACES[id];
      return { shape, at: [cm(p.e), cm(p.n), r4(p.heading), cm(foot(id))], group: id };
    }),
  };
}

/** What is solid of the things afloat: they ride with the tide. */
export const additionsAfloatList = (): SceneryList => list('additions-afloat', 'vessel', true, ADDITIONS_AFLOAT, () => 0);
/** What is solid of the things ashore, on the ground as drawn. */
export const additionsList = (ground: (e: number, n: number) => number): SceneryList => list('additions', 'roof', false, IDS.filter((id) => !ADDITIONS_AFLOAT.includes(id)), (id) => additionFoot(id, ground));

// ------------------------------------------------------------------ Mother

/** In free flight, the first time the gull comes within `r` of each: once a flight. */
export const ADDITION_LINES: readonly { id: string; at: readonly (readonly [number, number])[]; r: number; line: string }[] = [
  { id: 'flying-boat', at: [[FLYING_BOAT.e, FLYING_BOAT.n]], r: 130, line: 'Their Navy’s flying boat. The Russian name for it means Gull. We have written to complain.' },
  { id: 'netsmen', at: [[NET_BOAT.e, NET_BOAT.n - 15]], r: 80, line: 'Salmon netsmen, four of them, licensed. The fish is theirs until it is ashore. After that it is a matter of timing.' },
  { id: 'kitchen', at: [[KITCHEN.e, KITCHEN.n]], r: 28, line: 'A field kitchen. Buckwheat, for 125. The fifth in the queue is not one of theirs. He has brought his own mug.' },
  { id: 'houseboat', at: [[HOUSEBOAT.e, HOUSEBOAT.n]], r: 70, line: 'One of our motor gun boats, retired. She did forty knots. She now does geraniums.' },
  { id: 'carrier', at: [[BTR.e, BTR.n]], r: 32, line: 'An armoured carrier. Eight wheels, two guns, and it floats. It has been told to wait for the ferry like everybody else.' },
];
