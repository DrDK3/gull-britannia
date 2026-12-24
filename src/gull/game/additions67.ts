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

// ------------------------------------------------------------------ people

/** Somebody of the additions, by a fixed plan (src/render/population.ts, the last of the street's standing people). */
export interface AdditionMan {
  /** Which addition they belong to: people of one are cleared together. */
  of: AdditionId;
  /** In the thing's own frame. */
  x: number;
  z: number;
  /** Afloat: feet above the water (m). Ashore: undefined, on the ground as drawn. */
  y?: number;
  /** Facing, in degrees from the thing's own bow (clockwise). */
  turn: number;
  look: 'man' | 'casual' | 'garrison';
  act: 'idle' | 'chat' | 'sit' | 'fish' | 'hold' | 'watch';
  prop?: 'cup' | 'clipboard' | 'glasses';
}

export type AdditionId = 'flying-boat';

export const ADDITION_PLACES: Readonly<Record<AdditionId, Place>> = { 'flying-boat': FLYING_BOAT };

export const ADDITION_FOLK: readonly AdditionMan[] = [
  // One of the crew fishing off the hull abaft the wing; the launch's man at her drums with his list; her helmsman.
  { of: 'flying-boat', ...FB_FISHER, turn: 90, look: 'garrison', act: 'fish' },
  { of: 'flying-boat', x: FB_LAUNCH.x - 0.1, z: FB_LAUNCH.z + 1.35, y: FB_LAUNCH.deck, turn: 20, look: 'garrison', act: 'hold', prop: 'clipboard' },
  { of: 'flying-boat', x: FB_LAUNCH.x, z: FB_LAUNCH.z + 3.0, y: FB_LAUNCH.deck, turn: 0, look: 'garrison', act: 'idle' },
];
export const ADDITION_GROUP = 10_000_000;

/** Where somebody of the plan stands (m east, north) and faces (compass, rad). */
export function additionFolkAt(m: AdditionMan): { e: number; n: number; facing: number } {
  const p = ADDITION_PLACES[m.of];
  const [e, n] = placeAt(p, m.x, m.z);
  return { e, n, facing: p.heading + rad(m.turn) };
}

// ------------------------------------------------------------------ the bake's lists

/** What is solid of each, in its own frame. */
export const ADDITION_SHAPES: Readonly<Record<AdditionId, () => ShapeData>> = { 'flying-boat': flyingBoatShape };

/** What is solid of the things afloat: they ride with the tide. */
export function additionsAfloatList(): SceneryList {
  const at = (p: Place): [number, number, number, number] => [cm(p.e), cm(p.n), r4(p.heading), 0];
  return { kind: 'additions-afloat', tag: 'vessel', sight: true, afloat: true, shapes: [flyingBoatShape()], things: [{ shape: 0, at: at(FLYING_BOAT), group: 'flying-boat' }] };
}

// ------------------------------------------------------------------ Mother

/** In free flight, the first time the gull comes within `r` of each: once a flight. */
export const ADDITION_LINES: readonly { id: string; at: readonly (readonly [number, number])[]; r: number; line: string }[] = [
  { id: 'flying-boat', at: [[FLYING_BOAT.e, FLYING_BOAT.n]], r: 130, line: 'Their Navy’s flying boat. The Russian name for it means Gull. We have written to complain.' },
];
