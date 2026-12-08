/**
 * Gull Britannia: the town ground drawn up to the walls that stand in it (review 4 Dec 2026, rank 7).
 *
 * The towns' ground is a 4 m grid of heights, drawn as triangles between its points. A wall that stands between two
 * points at different heights (a house above a road cut into the hill; a quay wall with the made ground behind it at
 * its top and the river bed in front) has the ground's slope between those points running through it, and the part
 * of the slope on the open side shows:
 *
 *  - at Kingswear, the hill under the long white block above the station rose out of its wall over the pavement and
 *    the road as large dark triangles (3.6 m at its west end);
 *  - along the quay walls, the made ground fell away inside the coping (the lumpy pale ground on the North
 *    Embankment by the Boat Float's arch), and outside the wall the ground stood above the water as a pale skirt.
 *
 * The heights are not changed (the town's ground, the roads and everything placed on them read the grid as it is).
 * Only where the ground is drawn moves: a grid point on the open side of such a wall, within a cell of it, is drawn
 * at the wall's foot, just outside it, and on a quay the point behind the wall at the quay's top is drawn just inside
 * it. The slope then falls inside the wall's thickness, where nobody sees it. Pure: no three.js, no DOM.
 */

export interface TownGridSpec {
  e0: number;
  n0: number;
  cell: number;
  nx: number;
  ny: number;
}

/** Two points this far apart in height (m) across a wall: the outer one is drawn at the wall. */
export const STEP_M = 0.5;
/** How far outside (or inside) the wall's line a moved point is drawn (m). */
const OFF_M = 0.06;

type Ring = readonly (readonly [number, number])[];

function inRing(ring: Ring, e: number, n: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ae, an] = ring[i]!;
    const [be, bn] = ring[j]!;
    if (an > n !== bn > n && e < ((be - ae) * (n - an)) / (bn - an) + ae) inside = !inside;
  }
  return inside;
}

/** The nearest point of a ring's outline to (e, n). */
function nearestOnRing(ring: Ring, e: number, n: number): [number, number, number] {
  let best: [number, number, number] = [e, n, Infinity];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ae, an] = ring[j]!;
    const [be, bn] = ring[i]!;
    const de = be - ae;
    const dn = bn - an;
    const l2 = de * de + dn * dn;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / l2)) : 0;
    const qe = ae + t * de;
    const qn = an + t * dn;
    const d = Math.hypot(e - qe, n - qn);
    if (d < best[2]) best = [qe, qn, d];
  }
  return best;
}

/**
 * Where the town grid's points are to be drawn, moved up to walls (see above): a map from the point's index
 * (j·nx + i) to its drawn (e, n). `values` are the grid's heights (m ODN); `buildings` the outlines drawn as
 * buildings; `quays` the quay faces with the land on the left going along each line and their tops (m ODN).
 */
export function snapToWalls(spec: TownGridSpec, values: Float32Array, buildings: readonly Ring[], quays: readonly { line: Ring; top: number }[]): Map<number, [number, number]> {
  const s = spec;
  const at = (i: number, j: number): [number, number] => [s.e0 + (i + 0.5) * s.cell, s.n0 + (j + 0.5) * s.cell];
  // For each point, the nearest wall it is moved to (its distance decides between two walls).
  const moves = new Map<number, [number, number, number]>();
  const put = (k: number, e: number, n: number, d: number) => {
    const m = moves.get(k);
    if (!m || d < m[2]) moves.set(k, [e, n, d]);
  };
  for (const r of buildings) {
    if (r.length < 3) continue;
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
    const i0 = Math.max(1, Math.floor((e0 - s.e0) / s.cell - 0.5));
    const i1 = Math.min(s.nx - 2, Math.ceil((e1 - s.e0) / s.cell - 0.5));
    const j0 = Math.max(1, Math.floor((n0 - s.n0) / s.cell - 0.5));
    const j1 = Math.min(s.ny - 2, Math.ceil((n1 - s.n0) / s.cell - 0.5));
    if (i1 < i0 || j1 < j0) continue;
    const w = i1 - i0 + 3;
    const inside = new Uint8Array(w * (j1 - j0 + 3));
    for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) if (inRing(r, ...at(i, j))) inside[(j - j0 + 1) * w + i - i0 + 1] = 1;
    const isIn = (i: number, j: number) => i >= i0 - 1 && i <= i1 + 1 && j >= j0 - 1 && j <= j1 + 1 && inside[(j - j0 + 1) * w + i - i0 + 1] === 1;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (!isIn(i, j)) continue;
        const h = values[j * s.nx + i]!;
        for (let dj = -1; dj <= 1; dj++) {
          for (let di = -1; di <= 1; di++) {
            const pi = i + di;
            const pj = j + dj;
            if ((!di && !dj) || isIn(pi, pj) || pi < 0 || pj < 0 || pi >= s.nx || pj >= s.ny) continue;
            const k = pj * s.nx + pi;
            if (Math.abs(h - values[k]!) <= STEP_M) continue;
            const [pe, pn] = at(pi, pj);
            const [qe, qn, d] = nearestOnRing(r, pe, pn);
            if (d < 1e-3 || d > s.cell * 1.5) continue;
            put(k, qe + ((pe - qe) / d) * OFF_M, qn + ((pn - qn) / d) * OFF_M, d);
          }
        }
      }
    }
  }
  for (const q of quays) {
    for (let a = 1; a < q.line.length; a++) {
      const [ae, an] = q.line[a - 1]!;
      const [be, bn] = q.line[a]!;
      const len = Math.hypot(be - ae, bn - an);
      if (len < 1e-3) continue;
      const ue = (be - ae) / len;
      const un = (bn - an) / len;
      const i0 = Math.max(0, Math.floor((Math.min(ae, be) - s.cell - s.e0) / s.cell - 0.5));
      const i1 = Math.min(s.nx - 1, Math.ceil((Math.max(ae, be) + s.cell - s.e0) / s.cell - 0.5));
      const j0 = Math.max(0, Math.floor((Math.min(an, bn) - s.cell - s.n0) / s.cell - 0.5));
      const j1 = Math.min(s.ny - 1, Math.ceil((Math.max(an, bn) + s.cell - s.n0) / s.cell - 0.5));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const [pe, pn] = at(i, j);
          const along = (pe - ae) * ue + (pn - an) * un;
          if (along < -0.5 || along > len + 0.5) continue;
          // + on the land (left of the line's direction).
          const left = -(pe - ae) * un + (pn - an) * ue;
          if (Math.abs(left) >= s.cell || Math.abs(left) < 1e-3) continue;
          const k = j * s.nx + i;
          const h = values[k]!;
          const land = left > 0;
          // Behind the face at the quay's top: drawn just inside it. In front of it and below the top: just outside.
          if (land ? h < q.top - STEP_M : h > q.top - STEP_M) continue;
          const t = Math.max(0, Math.min(len, along));
          const side = land ? OFF_M : -OFF_M;
          put(k, ae + ue * t - un * side, an + un * t + ue * side, Math.abs(left));
        }
      }
    }
  }
  const out = new Map<number, [number, number]>();
  for (const [k, [e, n]] of moves) out.set(k, [e, n]);
  return out;
}
