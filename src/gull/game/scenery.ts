/**
 * handoff: (solids) The fixed scenery's solids that the height grids do not hold, as plain data: parked cars and
 * buses, moored boats and the vessels lying still, the arms of fingerposts and the crossarms of poles. DOM-free and
 * three.js-free: the shapes are read from the drawn models by src/gull/view/solidShapes.ts, listed by the bake
 * (collision.json) and placed here, so the game, the tests' real town and both presets meet the same things.
 *
 * A shape is in its model's own frame, as the scene draws it: x to starboard (the right), y up from its base (the
 * ground under a vehicle's middle, a boat's waterline), z aft (the bow towards −z). Placed at (e, n) with its bow on a
 * compass heading, it turns clockwise from above, as the scene turns its models (rotation.y = −heading).
 */
import type { ScenerySolid } from './world';

/** An upright box of a shape, in its frame (m): across x0…x1, along z0…z1 (bow at −z), from y0 up to y1. */
export interface ShapeBox {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
}

/** A thin upright of a shape (a mast, a staff): at (x, z), from y0 to y1, of radius r (m). */
export interface ShapePost {
  x: number;
  z: number;
  y0: number;
  y1: number;
  r: number;
}

export interface Shape {
  boxes: ShapeBox[];
  posts: ShapePost[];
}

/** Where a shape stands: (e, n), its bow's compass heading (rad), its base (m ODN), and how it is tipped and scaled. */
export interface ShapePose {
  e: number;
  n: number;
  heading: number;
  /** Base (m ODN): the ground under a vehicle's middle; for a thing afloat, its waterline when afloat (see `float`). */
  h: number;
  /** Nose up (rad), and right side up (rad), as src/render/period/street.ts restOn gives them. */
  pitch?: number;
  roll?: number;
  /** The model is drawn this much bigger than it was built (the berthed boats are built 10 m long). */
  scale?: number;
}

export interface PlaceOpts {
  tag: string;
  group?: string;
  /** Whether its boxes hide what is behind them from a guard. Posts hide by their thickness (World.POST_SIGHT_R). */
  sight: boolean;
  /** Afloat: the base follows the water, down to `bed` (m ODN) where she takes the ground (−Infinity: never). */
  float?: { bed: number };
}

/** The solids of a shape at a pose: a ScenerySolid box for each box and a post (a cyl tagged 'post') for each post. */
export function placeShape(shape: Shape, pose: ShapePose, o: PlaceOpts): ScenerySolid[] {
  const k = pose.scale ?? 1;
  const c = Math.cos(pose.heading);
  const s = Math.sin(pose.heading);
  const sp = Math.sin(pose.pitch ?? 0);
  const sr = Math.sin(pose.roll ?? 0);
  // A point of the model frame (x, z) in e and n: +x is (cos, −sin), +z is (−sin, −cos) for a bow on `heading`.
  const at = (x: number, z: number): [number, number] => [pose.e + k * (x * c - z * s), pose.n - k * (x * s + z * c)];
  // How much higher the shape's middle at (x, z) is drawn for its pitch and roll.
  const tip = (x: number, z: number) => k * (-z * sp + x * sr);
  const out: ScenerySolid[] = [];
  const put = (sd: ScenerySolid, y0: number, y1: number) => {
    if (o.float) sd.float = { d0: y0, d1: y1, bed: o.float.bed };
    if (o.group !== undefined) sd.group = o.group;
    out.push(sd);
  };
  for (const b of shape.boxes) {
    const xc = (b.x0 + b.x1) / 2;
    const zc = (b.z0 + b.z1) / 2;
    const [e, n] = at(xc, zc);
    const dy = tip(xc, zc);
    const y0 = k * b.y0 + dy;
    const y1 = k * b.y1 + dy;
    put({ kind: 'box', e, n, yaw: -pose.heading, hx: (k * (b.x1 - b.x0)) / 2, hy: (k * (b.z1 - b.z0)) / 2, h0: pose.h + y0, h1: pose.h + y1, sight: o.sight, tag: o.tag }, y0, y1);
  }
  for (const p of shape.posts) {
    const [e, n] = at(p.x, p.z);
    const dy = tip(p.x, p.z);
    const y0 = k * p.y0 + dy;
    const y1 = k * p.y1 + dy;
    put({ kind: 'cyl', e, n, r: k * p.r, h0: pose.h + y0, h1: pose.h + y1, sight: k * p.r >= 0.1, tag: 'post' }, y0, y1);
  }
  return out;
}

// ------------------------------------------------------------------ the lists the bake writes (collision.json)

/** A shape as the manifest stores it: boxes [x0, x1, z0, z1, y0, y1], posts [x, z, y0, y1, r] (m, to the cm). */
export interface ShapeData {
  b: number[][];
  p: number[][];
}

/**
 * A thing of the scenery as the manifest lists it: which shape, where (e, n, heading rad, base m ODN, pitch, roll,
 * scale), and for one afloat the bed she takes the ground on (m ODN; omitted: she never does). A swinging mooring's
 * boat has two poses, `ebb` (lying to the ebb, her bow up-river) and `flood`; the file's stream picks one
 * (src/gull/app/game.ts). `group`: whose it is (a vessel's name, for a file that draws her itself: World.hideScenery).
 */
export interface SceneryThing {
  shape: number;
  at: [number, number, number, number, number?, number?, number?];
  flood?: [number, number, number];
  bed?: number;
  group?: string;
  /** For a mooring's boat: the mooring's buoy (e, n), by which the scene asks where she lies (DartUpdate.mooredPose). */
  buoy?: [number, number];
}

/** Every listed thing of one kind ('cars', 'boats', 'arms'), sharing its shapes. */
export interface SceneryList {
  kind: string;
  tag: string;
  sight: boolean;
  afloat: boolean;
  shapes: ShapeData[];
  things: SceneryThing[];
}

export const shapeFromData = (d: ShapeData): Shape => ({
  boxes: d.b.map(([x0, x1, z0, z1, y0, y1]) => ({ x0: x0!, x1: x1!, z0: z0!, z1: z1!, y0: y0!, y1: y1! })),
  posts: d.p.map(([x, z, y0, y1, r]) => ({ x: x!, z: z!, y0: y0!, y1: y1!, r: r! })),
});

const cm = (v: number) => Math.round(v * 100) / 100;
export const shapeToData = (s: Shape): ShapeData => ({
  b: s.boxes.map((b) => [b.x0, b.x1, b.z0, b.z1, b.y0, b.y1].map(cm)),
  p: s.posts.map((p) => [p.x, p.z, p.y0, p.y1, p.r].map(cm)),
});

/** Which way the moored boats on swinging moorings lie: to the ebb (bow up-river) or to the flood. */
export type Lie = 'ebb' | 'flood';

/** The pose a thing is drawn and met at, for the lie of the tide. */
export function poseOf(t: SceneryThing, lie: Lie = 'ebb'): ShapePose {
  const [e, n, heading, h, pitch, roll, scale] = t.at;
  if (lie === 'flood' && t.flood) return { e: t.flood[0], n: t.flood[1], heading: t.flood[2], h, pitch, roll, scale };
  return { e, n, heading, h, pitch, roll, scale };
}

/** The solids of a list, each thing at its pose for the lie of the tide. */
export function listSolids(l: SceneryList, lie: Lie = 'ebb'): ScenerySolid[] {
  const shapes = l.shapes.map(shapeFromData);
  const out: ScenerySolid[] = [];
  for (const t of l.things) {
    const shape = shapes[t.shape];
    if (!shape) continue;
    out.push(...placeShape(shape, poseOf(t, lie), { tag: l.tag, group: t.group ?? l.kind, sight: l.sight, float: l.afloat ? { bed: t.bed ?? -Infinity } : undefined }));
  }
  return out;
}

/** Give the world every list, the moored boats lying to `lie`. */
export function addSceneryLists(w: { addScenery(list: readonly ScenerySolid[]): void }, lists: readonly SceneryList[], lie: Lie = 'ebb'): void {
  for (const l of lists) w.addScenery(listSolids(l, lie));
}

/** The tide's period (ms): semi-diurnal, 12 h 25 min. */
const TIDE_MS = 12.42 * 3600 * 1000;

/**
 * Which way the moored boats lie for a file that starts at `startMs` with a high water at `hwMs` (both ms, UTC): to
 * the flood while the tide is rising (the high water within the next half period), else to the ebb. A moored boat
 * swings only at the turn of the tide, and a file is shorter than a tide, so she lies one way for the whole file.
 */
export function lieOf(startMs: number, hwMs: number): Lie {
  const ahead = (((hwMs - startMs) % TIDE_MS) + TIDE_MS) % TIDE_MS;
  return ahead > 0 && ahead < TIDE_MS / 2 ? 'flood' : 'ebb';
}
