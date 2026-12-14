/**
 * Gull Britannia: (the lead; owner, 14 Dec 2026: "The boat float is not drawn correctly - please ensure this is
 * historically accurate") the Boat Float's plan: its four walls, the slip, the steps and the bridge, where they stood
 * in 1967. Pure: no three.js, no DOM (the quay rule, the ground and the tests read it; src/render/boatfloat.ts draws it).
 *
 * The basin is a trapezoid, wider at its north end, and has been since it was enclosed: the 1:2,500 sheet of about
 * 1904 and the six-inch sheet of about 1960 draw the same four straight walls, the earlier lettering "Slip" inside
 * the north-east corner along the east wall and marking a flight of steps on the west wall. Its list entry (read for
 * what the thing is; no text copied): a trapezoidal enclosure of coursed limestone with some granite; steps down on
 * the west side and a ramp down the east side; the road crossing the channel to the river on a pair of cast-iron
 * girders with a flat segmental arch below.
 *
 * The corners are where each wall's bank in the survey's ground (the 4 m grid, read before the roads and the quays'
 * fill change it) is at half its height, fitted with four straight lines: they agree with the old sheet's corners to
 * a metre or two. The north wall is taken 1.3 m south of the footpath the map has along it, so that the walk lies on
 * the quay. The levels of the quays, the slip's width and gradient, the steps' size and which way they fall, and the
 * bridge's span are estimates (E): docs/1967/landmarks-audit.md.
 */
import type { QuayWall } from '../sim/env/quays';

type Pt = readonly [number, number];

/** The rim (local e, n): the walls' faces at the top, clockwise from the north-west corner, the water on the right. */
export const BOATFLOAT_RIM: readonly Pt[] = [
  [-347.3, 415.0],
  [-288.2, 425.8],
  [-292.9, 363.1],
  [-332.2, 360.1],
];
/** The walls in the rim's order, and the quay's level behind each (m ODN): the Embankment's is the highest (E). */
export const BOATFLOAT_SIDES = ['north', 'east', 'south', 'west'] as const;
export const BOATFLOAT_TOPS: readonly number[] = [2.9, 3.1, 2.9, 2.9];
/** The mud at the walls' feet (m ODN, E): the survey's floor is at -1.4 in the middle and rises to the walls. */
export const BOATFLOAT_FLOOR_ODN = -0.4;

export interface FloatWall {
  side: (typeof BOATFLOAT_SIDES)[number];
  a: Pt;
  b: Pt;
  len: number;
  /** Along the wall (unit), and into the basin (unit: the right of travel). */
  ue: number;
  un: number;
  re: number;
  rn: number;
  top: number;
}

export const BOATFLOAT_WALLS: readonly FloatWall[] = BOATFLOAT_RIM.map((a, k) => {
  const b = BOATFLOAT_RIM[(k + 1) % BOATFLOAT_RIM.length]!;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ue = (b[0] - a[0]) / len;
  const un = (b[1] - a[1]) / len;
  return { side: BOATFLOAT_SIDES[k]!, a, b, len, ue, un, re: un, rn: -ue, top: BOATFLOAT_TOPS[k]! };
});

export const floatWall = (side: FloatWall['side']): FloatWall => BOATFLOAT_WALLS.find((w) => w.side === side)!;

/** A point `s` m along a wall from its first corner and `out` m into the basin from its face. */
export function onFloatWall(w: FloatWall, s: number, out = 0): [number, number] {
  return [w.a[0] + w.ue * s + w.re * out, w.a[1] + w.un * s + w.rn * out];
}

/** How far inside the rim (e, n) is (m): negative outside it. */
export function boatfloatDepth(e: number, n: number): number {
  let d = Infinity;
  for (const w of BOATFLOAT_WALLS) d = Math.min(d, (e - w.a[0]) * w.re + (n - w.a[1]) * w.rn);
  return d;
}

/** The four walls as the town's quay walls (src/sim/env/quays.ts): drawn, filled behind, and solid. */
export function boatfloatQuays(): QuayWall[] {
  return BOATFLOAT_WALLS.map((w) => ({ line: [[w.a[0], w.a[1]], [w.b[0], w.b[1]]] as [number, number][], top: w.top }));
}

/** Are the plan's four walls among these quay walls? (A test's stand-in town has none, and so no Boat Float.) */
export function hasBoatFloat(quays: readonly QuayWall[] | undefined): boolean {
  if (!quays?.length) return false;
  return boatfloatQuays().every((w) => quays.some((q) => q.line.length === w.line.length && q.line.every((p, k) => p[0] === w.line[k]![0] && p[1] === w.line[k]![1])));
}

/** The quay rule (the waterline's contour where houses stand near) is kept this far off the rim (m): the plan has it. */
export const BOATFLOAT_RULE_OFF_M = 9;

/** Outside the rim, this far (m), ground more than BANK_LOW_M under the wall's top is the survey's bank: made up level. */
export const BOATFLOAT_QUAY_M = 8;
const BANK_LOW_M = 0.5;
/** Inside the rim, a cell whose centre is nearer a face than this (m) is not cut (see `layBoatFloat`). */
export const BOATFLOAT_FACE_KEEP_M = 0.75;

type Grid = { e0: number; n0: number; cell: number; nx: number; ny: number };

/** Every cell of the grid whose centre is inside the rim or within `reach` m outside it: its index, how far inside, the nearest wall's top. */
function floatCells(grid: Grid, reach: number, each: (k: number, depth: number, top: number) => void): void {
  const es = BOATFLOAT_RIM.map((p) => p[0]);
  const ns = BOATFLOAT_RIM.map((p) => p[1]);
  const i0 = Math.max(0, Math.floor((Math.min(...es) - reach - grid.e0) / grid.cell));
  const i1 = Math.min(grid.nx - 1, Math.ceil((Math.max(...es) + reach - grid.e0) / grid.cell));
  const j0 = Math.max(0, Math.floor((Math.min(...ns) - reach - grid.n0) / grid.cell));
  const j1 = Math.min(grid.ny - 1, Math.ceil((Math.max(...ns) + reach - grid.n0) / grid.cell));
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const e = grid.e0 + (i + 0.5) * grid.cell;
      const n = grid.n0 + (j + 0.5) * grid.cell;
      let depth = Infinity;
      let top = 0;
      for (const w of BOATFLOAT_WALLS) {
        const d = (e - w.a[0]) * w.re + (n - w.a[1]) * w.rn;
        if (d < depth) {
          depth = d;
          top = w.top;
        }
      }
      if (depth > -reach) each(j * grid.nx + i, depth, top);
    }
  }
}

/**
 * The quays round the basin made level, before the roads read the ground (in place; returns the ground as it was, for
 * `layBoatFloat` to take the bed from). The survey's 4 m ground runs each wall out into a bank, in the basin and on the
 * quay; a road or a path along the rim read its own level off that bank, half way down it (the walk along the north
 * wall dipped a metre), and the roads' corridors then stood on it. So the basin is filled to its walls' tops for the
 * roads to read, and what is left of the bank on the quays is made up to them; the basin is cut again after the roads.
 */
export function levelBoatFloat(grid: Grid, values: Float32Array): Float32Array {
  const before = Float32Array.from(values);
  floatCells(grid, BOATFLOAT_QUAY_M, (k, depth, top) => {
    if (depth >= 0 ? values[k]! < top : values[k]! < top - BANK_LOW_M) values[k] = top;
  });
  return before;
}

/**
 * The basin cut to its walls: every cell of the town's grid whose centre is inside the rim is brought down to the
 * mud, or to the bed as it was surveyed where that is lower (`bed`: what `levelBoatFloat` gave back; in place; returns
 * how many). Called after the roads have cut and filled the ground, by the renderer (the picture, and so the
 * collision's bake), the physics' ground and the tests' real town.
 */
export function layBoatFloat(grid: Grid, values: Float32Array, bed?: Float32Array): number {
  let lowered = 0;
  floatCells(grid, 0, (k, depth, top) => {
    if (depth < 0) return;
    // A cell whose centre is just inside a face stays at the quay's level: the picture draws such a point at the
    // wall's head (src/render/fabric/groundFit.ts). Cut to the mud, the triangle from it to a point of the quay a cell
    // and more behind the face (across the cell's diagonal, where a wall lies askew of the grid) was a pit in the quay.
    const to = depth < BOATFLOAT_FACE_KEEP_M ? top : Math.min(BOATFLOAT_FLOOR_ODN, bed?.[k] ?? values[k]!);
    if (values[k]! !== to) {
      values[k] = to;
      if (depth >= BOATFLOAT_FACE_KEEP_M) lowered++;
    }
  });
  return lowered;
}

/**
 * The basin's four corners drawn square. The ground is drawn as triangles between the grid's points, each point by a
 * wall drawn at that wall (`snap`: src/render/fabric/groundFit.ts `snapToWalls`, a point's index to where it is drawn
 * and, for a wall's foot, how high). At a corner the triangle between a point drawn at one wall and a point drawn at
 * the other cut the corner off: a bank of earth a metre and more out in front of both. The four points of the cell a
 * corner lies in are drawn at the corner itself instead, those at the quay's level at its head and the others at its
 * foot, so every triangle there lies on a wall, on the quay or on the bed. In place; drawing only (no height changes).
 */
export function squareBoatFloatCorners(grid: Grid, values: Float32Array, snap: Map<number, [number, number, number?]>): void {
  BOATFLOAT_RIM.forEach((c, k) => {
    const w = BOATFLOAT_WALLS[k]!;
    const v = BOATFLOAT_WALLS[(k + BOATFLOAT_WALLS.length - 1) % BOATFLOAT_WALLS.length]!;
    // Out of the basin, between the two walls.
    const oe = -(w.re + v.re);
    const on = -(w.rn + v.rn);
    const ol = Math.hypot(oe, on);
    const i0 = Math.floor((c[0] - grid.e0) / grid.cell - 0.5);
    const j0 = Math.floor((c[1] - grid.n0) / grid.cell - 0.5);
    for (let j = j0; j <= j0 + 1; j++) {
      for (let i = i0; i <= i0 + 1; i++) {
        if (i < 0 || j < 0 || i >= grid.nx || j >= grid.ny) continue;
        const idx = j * grid.nx + i;
        const h = values[idx]!;
        // As the walls' own points are drawn: the head 6 cm behind the face, the foot 12 cm behind it, under the head.
        if (h >= Math.min(w.top, v.top) - 0.5) snap.set(idx, [c[0] + (oe / ol) * 0.06, c[1] + (on / ol) * 0.06]);
        else snap.set(idx, [c[0] + (oe / ol) * 0.12, c[1] + (on / ol) * 0.12, Math.min(h, snap.get(idx)?.[2] ?? h)]);
      }
    }
  });
}

/**
 * The slip: a stone ramp inside the basin along the east wall, from the north-east corner down to the mud (the old
 * sheet's "Slip"; the list's "ramp down the east side"). `s0` and `s1` are metres along the east wall from the corner;
 * it is `width` wide out from the wall's face and falls from the north quay's level to the mud, about 1 in 6 (E).
 */
export const BOATFLOAT_SLIP = { s0: 0.4, s1: 20.4, width: 3.2, top: BOATFLOAT_TOPS[0]!, foot: BOATFLOAT_FLOOR_ODN };

/** The slip's height (m ODN) `s` m along the east wall from the corner (its top before s0, the mud after s1). */
export function slipHeight(s: number): number {
  const S = BOATFLOAT_SLIP;
  const t = Math.max(0, Math.min(1, (s - S.s0) / (S.s1 - S.s0)));
  return S.top + (S.foot - S.top) * t;
}

/**
 * The steps: a flight against the west wall, down to the mud (the old sheet's mark on the west wall; the list's
 * "flight of steps ... on the west side"). Metres along the west wall from its south end: a landing at the quay's
 * level from `landing` to `s1`, and the flight falling south from it to `s0`; `width` out from the face (E).
 */
export const BOATFLOAT_STEPS = { s0: 26.2, landing: 33.2, s1: 34.8, width: 1.6, risers: 17 };

/** The height (m ODN) of the steps `s` m along the west wall from its south end, or undefined off them. */
export function stepsHeight(s: number): number | undefined {
  const S = BOATFLOAT_STEPS;
  if (s < S.s0 || s > S.s1) return undefined;
  const top = floatWall('west').top;
  if (s >= S.landing) return top;
  // Tread k from the landing down: each one riser lower.
  const going = (S.landing - S.s0) / S.risers;
  const k = Math.min(S.risers, Math.floor((S.landing - s) / going) + 1);
  return top - (k * (top - BOATFLOAT_FLOOR_ODN)) / S.risers;
}

/** Is (e, n) on the slip's or the steps' stone (with a hand's breadth round them)? The mud is not laid over it. */
export function boatfloatStoneAt(e: number, n: number): boolean {
  const on = (w: FloatWall, s0: number, s1: number, width: number) => {
    const s = (e - w.a[0]) * w.ue + (n - w.a[1]) * w.un;
    const o = (e - w.a[0]) * w.re + (n - w.a[1]) * w.rn;
    return s >= s0 - 0.2 && s <= s1 + 0.2 && o >= -0.5 && o <= width + 0.2;
  };
  return on(floatWall('east'), 0, BOATFLOAT_SLIP.s1, BOATFLOAT_SLIP.width) || on(floatWall('west'), BOATFLOAT_STEPS.s0, BOATFLOAT_STEPS.s1, BOATFLOAT_STEPS.width);
}

/**
 * The bridge: the Embankment's road over the channel to the river. `s` is the opening's middle, metres along the east
 * wall from the north-east corner (the survey's river wall is notched at n 402, and the slip ends just short of it);
 * `span` its clear width; `river` where it opens on the river wall. The iron girder's soffit is a flat segmental arch:
 * `spring` below the road at the abutments, `rise` higher at the crown (E).
 */
export const BOATFLOAT_BRIDGE = { s: 23.9, span: 4.6, river: [-268, 402] as [number, number], spring: 1.25, rise: 0.45 };

/**
 * What keeps the small boats off: the slip and the water it is launched into, the steps and the water at their foot,
 * and the channel in from the bridge. Each a box (centre, bow bearing, length along it, beam), as a hull's outline.
 */
export function boatfloatKeepClear(): { id: string; e: number; n: number; heading: number; length: number; beam: number }[] {
  const E = floatWall('east');
  const W = floatWall('west');
  const brg = (w: FloatWall) => Math.atan2(w.ue, w.un);
  const S = BOATFLOAT_SLIP;
  const T = BOATFLOAT_STEPS;
  const B = BOATFLOAT_BRIDGE;
  const slip = onFloatWall(E, (S.s0 + S.s1) / 2 + 1.5, S.width / 2 + 0.5);
  const steps = onFloatWall(W, (T.s0 + T.s1) / 2 - 1.5, T.width / 2 + 1);
  const mouth = onFloatWall(E, B.s, 5);
  return [
    { id: 'slip', e: slip[0], n: slip[1], heading: brg(E), length: S.s1 - S.s0 + 5, beam: S.width + 2 },
    { id: 'steps', e: steps[0], n: steps[1], heading: brg(W), length: T.s1 - T.s0 + 4, beam: T.width + 3 },
    { id: 'bridge', e: mouth[0], n: mouth[1], heading: brg(E), length: B.span + 2, beam: 10 },
  ];
}
