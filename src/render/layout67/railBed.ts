/**
 * Gull Britannia (ways): the railway's bed, which a footpath's bench leaves as it is. Pure: no three.js, no DOM.
 *
 * A footpath lies on a level bench cut and filled across its slope (src/render/roads.ts `carve`, PATH_CLEAR). Beside
 * Kingswear's line north of the station a path runs 4 m from the release road, and a wider bench there let the rail's
 * ground down 0.5 m in a step (the drawn rail with it: tests/gull/trains.test.ts). The trains stand on the ground as
 * drawn, so no path's bench reaches within the trains' envelope of a running road's centre line.
 *
 * Positions: metres east and north of the Royal Dart Yacht Club.
 */
import { kingswearTrackPlan, type MapLine } from './kingswearTrack';

/** How far from a running road's centre line the bed is kept (m): the trains' envelope (reports/agents/trains.md). */
export const RAIL_BED_M = 2.6;

/** A mask over a grid of cell centres: 1 where a point lies within `within` of the railway's lines or roads. */
export function railBedMask(
  grid: { e0: number; n0: number; cell: number; nx: number; ny: number },
  lines: readonly MapLine[],
  within = RAIL_BED_M,
): Uint8Array {
  const out = new Uint8Array(grid.nx * grid.ny);
  const polys: (readonly (readonly [number, number])[])[] = lines.filter((l) => !l.tunnel).map((l) => l.line);
  for (const r of kingswearTrackPlan(lines).roads) polys.push(r.line);
  for (const line of polys) {
    for (let k = 1; k < line.length; k++) {
      const [ae, an] = line[k - 1]!;
      const [be, bn] = line[k]!;
      const de = be - ae;
      const dn = bn - an;
      const L2 = de * de + dn * dn || 1;
      const i0 = Math.max(0, Math.floor((Math.min(ae, be) - within - grid.e0) / grid.cell - 0.5));
      const i1 = Math.min(grid.nx - 1, Math.ceil((Math.max(ae, be) + within - grid.e0) / grid.cell - 0.5));
      const j0 = Math.max(0, Math.floor((Math.min(an, bn) - within - grid.n0) / grid.cell - 0.5));
      const j1 = Math.min(grid.ny - 1, Math.ceil((Math.max(an, bn) + within - grid.n0) / grid.cell - 0.5));
      for (let j = j0; j <= j1; j++) {
        const n = grid.n0 + (j + 0.5) * grid.cell;
        for (let i = i0; i <= i1; i++) {
          const e = grid.e0 + (i + 0.5) * grid.cell;
          const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / L2));
          if (Math.hypot(e - ae - de * t, n - an - dn * t) <= within) out[j * grid.nx + i] = 1;
        }
      }
    }
  }
  return out;
}
