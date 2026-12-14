/**
 * Gull Britannia: (the lead; owner, 14 Dec 2026: "Houses on hills seem to appear buried into the hill at the rear of
 * the house.") a house on a hillside stands in a cut.
 *
 * The survey's ground is the bare hill, smoothed to the towns' 4 m grid: under and behind a house it runs straight
 * through, as if nobody had dug. A real house on these hills stands on a shelf cut for it, with a bank or a retaining
 * wall behind. Drawn on the smooth hill, a house two rooms deep on a slope of one in two had the turf at its back
 * eaves or over them: 3 per cent of all the wall drawn showed under a metre, and from above a roof ran into the grass.
 *
 * So, after the roads have cut and filled the ground: every grid point under a house or within HILL_CUT.reach of its
 * walls is lowered until HILL_CUT.show of wall stands above it, never below the ground its lowest walls stand on
 * (a house is not undermined, and a hardstanding at the water is not dug away) nor below the quays' level
 * (HILL_CUT.floor) nor below a step under any house's ground floor beside its walls (HILL_CUT.guard: no house is
 * undermined by its neighbour's shelf), never by more than HILL_CUT.deepest,
 * and never where a road, a pavement or a footpath has set the ground. What is left behind the house is a bank
 * from the old ground down to the shelf, a grid cell wide: a cutting. Heights of buildings are not changed.
 *
 * The ground is solid (the bake reads it), so a change here is a bake. Pure arithmetic on the grid: the renderer
 * (src/render/dart.ts) and the tests' real town (tests/fabric/realData.ts) both call it, after `RoadNetwork.carve`.
 * Every figure is an estimate (E).
 */

export interface CutGrid {
  e0: number;
  n0: number;
  cell: number;
  nx: number;
  ny: number;
}

export interface CutBuilding {
  /** Outline (e, n). */
  r: readonly (readonly [number, number])[];
  /** Base, top and (where given) eaves, m ODN. */
  b: number;
  t: number;
  e?: number;
  /**
   * Its ground floor (m ODN), where it has one to keep: the pavement at its street front, or its entry's own. No
   * shelf, its own or a neighbour's, is cut lower than a step under it within HILL_CUT.guard of its walls.
   */
  datum?: number;
}

export const HILL_CUT = {
  /** This much wall stands above the ground at a house's walls (m): a storey's window and its head. */
  show: 2.6,
  /**
   * The shelf reaches this far beyond the walls (m): a cell of the towns' grid, so that the first grid point outside
   * every wall is on the shelf, wherever the wall falls between two (at 3 m a third of the bank could stand at the wall).
   */
  reach: 4,
  /** Ground less than this above the shelf is left alone (m). */
  slack: 0.3,
  /** No grid point is lowered by more than this (m): deeper, the house is truly below its ground (E). */
  deepest: 7,
  /** The ground a house stands on is this share of the way up the ground along its walls, by length (see below). */
  lowest: 0.2,
  /** Outlines smaller than this (m²) are sheds and kiosks, left as they are. */
  minArea: 20,
  /**
   * A house is not undermined: within `guard` m of its walls (a cell of the grid) the ground is not cut lower than
   * `step` m under its ground floor (CutBuilding.datum). A lower neighbour's shelf left a listed house's garden
   * front 1.6 m in the air on Ridge Hill.
   */
  guard: 4,
  step: 0.3,
  /**
   * No shelf is cut lower than this (m ODN), the quays' own level: nobody digs a yard under the quay beside it, a
   * low house by the river gained a wall in the tide by it (under RIVER_WALL_ODN, src/render/fabric/streetFit.ts),
   * and no tree grows under 3.2 m (SHORE_ODN, src/render/trees.ts), so a tree would have gone with the ground.
   */
  floor: 3.4,
} as const;

function inside(ring: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
    const [xi, yi] = ring[i]!;
    const [xk, yk] = ring[k]!;
    if (yi > y !== yk > y && x < ((xk - xi) * (y - yi)) / (yk - yi) + xi) c = !c;
  }
  return c;
}

function toRing(ring: readonly (readonly [number, number])[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i]!;
    const [bx, by] = ring[(i + 1) % ring.length]!;
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), y - (ay + dy * t)));
  }
  return best;
}

function area(ring: readonly (readonly [number, number])[]): number {
  let a = 0;
  for (let i = 0; i < ring.length; i++) a += ring[i]![0] * ring[(i + 1) % ring.length]![1] - ring[(i + 1) % ring.length]![0] * ring[i]![1];
  return Math.abs(a) / 2;
}

/** The grid's ground at (e, n), bilinear between cell centres, or undefined off the grid. */
function sample(g: CutGrid, values: Float32Array, e: number, n: number): number | undefined {
  const x = (e - g.e0) / g.cell - 0.5;
  const y = (n - g.n0) / g.cell - 0.5;
  if (!(x >= 0 && y >= 0 && x < g.nx - 1 && y < g.ny - 1)) return undefined;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const k = j * g.nx + i;
  return (values[k]! * (1 - fx) + values[k + 1]! * fx) * (1 - fy) + (values[k + g.nx]! * (1 - fx) + values[k + g.nx + 1]! * fx) * fy;
}

/** Every grid point inside `r` or within `reach` m of it. */
function pointsNear(g: CutGrid, r: readonly (readonly [number, number])[], reach: number, fn: (v: number) => void): void {
  let e0 = Infinity;
  let e1 = -Infinity;
  let n0 = Infinity;
  let n1 = -Infinity;
  for (const [e, n] of r) {
    e0 = Math.min(e0, e);
    e1 = Math.max(e1, e);
    n0 = Math.min(n0, n);
    n1 = Math.max(n1, n);
  }
  const i0 = Math.max(0, Math.floor((e0 - reach - g.e0) / g.cell - 0.5));
  const i1 = Math.min(g.nx - 1, Math.ceil((e1 + reach - g.e0) / g.cell - 0.5));
  const j0 = Math.max(0, Math.floor((n0 - reach - g.n0) / g.cell - 0.5));
  const j1 = Math.min(g.ny - 1, Math.ceil((n1 + reach - g.n0) / g.cell - 0.5));
  for (let j = j0; j <= j1; j++) {
    const n = g.n0 + (j + 0.5) * g.cell;
    for (let i = i0; i <= i1; i++) {
      const e = g.e0 + (i + 0.5) * g.cell;
      if (inside(r, e, n) || toRing(r, e, n) <= reach) fn(j * g.nx + i);
    }
  }
}

/**
 * Cut the shelves into `values` (in place). `fixed(v)` is true for a grid point the roads have set (left alone);
 * `skip(b)` leaves a building out (a landmark on its own ground). Returns what was done.
 */
export function cutBehindHouses<B extends CutBuilding>(
  g: CutGrid,
  values: Float32Array,
  buildings: readonly B[],
  fixed: (v: number) => boolean,
  skip: (b: B) => boolean = () => false,
): { houses: number; points: number; deepest: number } {
  const was = Float32Array.from(values);
  const C = HILL_CUT;
  // No house is undermined by its neighbour's shelf: beside its walls the ground is not cut below its ground floor.
  const keep = new Float32Array(values.length).fill(-Infinity);
  for (const b of buildings) {
    if (b.datum === undefined || b.r.length < 3 || skip(b)) continue;
    const floor = b.datum - C.step;
    pointsNear(g, b.r, C.guard, (v) => {
      if (floor > keep[v]!) keep[v] = floor;
    });
  }
  let houses = 0;
  for (const b of buildings) {
    const r = b.r;
    if (r.length < 3 || area(r) < C.minArea || skip(b)) continue;
    const along: number[] = [];
    let high = -Infinity;
    let off = false;
    for (let i = 0; i < r.length && !off; i++) {
      const [ae, an] = r[i]!;
      const [be, bn] = r[(i + 1) % r.length]!;
      const steps = Math.max(1, Math.ceil(Math.hypot(be - ae, bn - an)));
      for (let s = 0; s < steps; s++) {
        const h = sample(g, was, ae + ((be - ae) * s) / steps, an + ((bn - an) * s) / steps);
        if (h === undefined) {
          off = true;
          break;
        }
        along.push(h);
        high = Math.max(high, h);
      }
    }
    if (off || !along.length) continue;
    // The ground its lowest walls stand on: a metre in every five of the outline is at or under it (not the very
    // lowest point: one corner over a quay's edge or a bank is not where the house stands).
    along.sort((a, c) => a - c);
    const low = along[Math.floor(C.lowest * (along.length - 1))]!;
    const shelf = Math.max(low, (b.e ?? b.t) - C.show, C.floor);
    if (high <= shelf + C.slack) continue;
    let cut = false;
    pointsNear(g, r, C.reach, (v) => {
      if (fixed(v) || was[v]! <= shelf + C.slack) return;
      const to = Math.min(was[v]!, Math.max(shelf, was[v]! - C.deepest, keep[v]!));
      if (to < values[v]!) {
        values[v] = to;
        cut = true;
      }
    });
    if (cut) houses++;
  }
  let points = 0;
  let deepest = 0;
  for (let v = 0; v < values.length; v++) {
    if (values[v]! < was[v]!) {
      points++;
      deepest = Math.max(deepest, was[v]! - values[v]!);
    }
  }
  return { houses, points, deepest };
}

/**
 * The grid points the roads keep (`reached` as `RoadNetwork.carve` marks it: within a road's corridor or a footpath's
 * edge, lowered or not), as `cutBehindHouses` wants them. A footpath lowers the ground only where it stood higher, so
 * a point already under a path is the roads' too: cut further, it left the path's strip in the air over the shelf.
 */
export function roadPoints(reached: Uint8Array): (v: number) => boolean {
  return (v) => reached[v] === 1;
}

/**
 * The ground as it would be without the shelves: the roads' ground (`uncut`) wherever a shelf was cut (`cut`) and no
 * later rule has set the point since (`final`), else the ground as it is. The terrace rule reads this (which long
 * outline steps down its street is the street's business: read on the cut ground, a shelf behind a block made it a
 * terrace, or unmade one, by flattening its uphill side); everything that is drawn or stood reads the cut ground.
 */
export function withoutShelves(uncut: Float32Array, cut: Float32Array, final: Float32Array): Float32Array {
  const out = Float32Array.from(final);
  for (let v = 0; v < out.length; v++) if (cut[v]! < uncut[v]! && final[v] === cut[v]) out[v] = uncut[v]!;
  return out;
}
