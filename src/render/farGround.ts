/**
 * Gull Britannia: (ways) the ground as the terrain draws it beyond the towns' grid (m ODN): the 8 m elevation grid's own
 * triangles, split as `DartScene.chunkGeometry` splits each cell (corners (i, j), (i + 1, j), (i, j + 1), then (i + 1, j),
 * (i + 1, j + 1), (i, j + 1)). The grid's bilinear sample stands off the drawn triangles by up to a few decimetres on a
 * hill, and a strip draped on it (src/render/roads.ts) showed the gap. Pure: no three.js.
 */
import type { Grid } from '../sim/geo/grid';

export function farGround(g: Grid): (e: number, n: number) => number {
  const z = (i: number, j: number) => g.values[Math.max(0, Math.min(j, g.ny - 1)) * g.nx + Math.max(0, Math.min(i, g.nx - 1))]!;
  return (e, n) => {
    const x = (e - g.e0) / g.cell - 0.5;
    const y = (n - g.n0) / g.cell - 0.5;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    if (fx + fy <= 1) {
      const z00 = z(i, j);
      return z00 + fx * (z(i + 1, j) - z00) + fy * (z(i, j + 1) - z00);
    }
    const z11 = z(i + 1, j + 1);
    return z11 + (1 - fx) * (z(i, j + 1) - z11) + (1 - fy) * (z(i + 1, j) - z11);
  };
}
