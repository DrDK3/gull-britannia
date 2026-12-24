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
 * it, and the point in front of it just behind that, no higher than an apron over the bed further out. The slope then
 * falls inside the wall's thickness, where nobody sees it. Pure: no three.js, no DOM.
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
/** At a quay wall's foot, on the river's side: the drawn ground no higher than the bed this far out (m) ... */
export const APRON_OUT_M = 8;
/** ... plus this (m): a low apron of mud along the wall's foot. */
export const APRON_M = 0.3;
/** Gull Britannia: (ways) a point this much (m) higher than the house's own is not drawn at its wall. */
export const UPHILL_KEEP_M = 0.5;
/** How far outside (or inside) the wall's line a moved point is drawn (m). */
const OFF_M = 0.06;
/**
 * A quay's foot on the river's side is drawn this far behind the face (m), below the top point drawn just inside it:
 * the steep sliver between them then lies wholly behind the wall (drawn just outside, its lower half stood a few
 * centimetres proud of the face, pale and dark panels along the foot), and the ground in front meets the face at the
 * foot's height.
 */
const FOOT_BEHIND_M = 0.12;
/** Taken off a river-side point's distance to a quay face, so that the face wins it over any building's wall. */
const RIVER_FIRST_M = 100;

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
export function snapToWalls(spec: TownGridSpec, values: Float32Array, buildings: readonly Ring[], quays: readonly { line: Ring; top: number }[]): Map<number, [number, number, number?]> {
  const s = spec;
  const at = (i: number, j: number): [number, number] => [s.e0 + (i + 0.5) * s.cell, s.n0 + (j + 0.5) * s.cell];
  // For each point, the nearest wall it is moved to (its distance decides between two walls).
  const moves = new Map<number, [number, number, number, number?]>();
  const put = (k: number, e: number, n: number, d: number, h?: number) => {
    const m = moves.get(k);
    if (!m || d < m[2]) moves.set(k, [e, n, d, h]);
  };
  const aprons = new Map<number, number>();
  /** Quay-top points moved to a face, and river-side points a cell to two cells out (to move if beside one). */
  const tops = new Set<number>();
  const raised = new Map<number, number>();
  const far: [number, number, number, number][] = [];
  const sample = (e: number, n: number) => {
    const x = Math.max(0, Math.min(s.nx - 1.001, (e - s.e0) / s.cell - 0.5));
    const y = Math.max(0, Math.min(s.ny - 1.001, (n - s.n0) / s.cell - 0.5));
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, k = j * s.nx + i;
    return (values[k]! * (1 - fx) + values[k + 1]! * fx) * (1 - fy) + (values[k + s.nx]! * (1 - fx) + values[k + s.nx + 1]! * fx) * fy;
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
            // Gull Britannia: (ways; the owner, 16 Dec 2026: "Please check for 'sunken houses'") only a point lower than
            // the house is drawn at its wall (a house above a road). A point higher than it (a road's level, or the hill,
            // where the shelf could not be cut) drawn at the wall's foot laid that level against the wall and buried the
            // house to its eaves (Southtown's river side under the road); left where it is, its slope runs down into the
            // house, under the floor, and the wall shows.
            if (values[k]! > h + UPHILL_KEEP_M) continue;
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
          if (Math.abs(left) < 1e-3) continue;
          const land = left > 0;
          // Within a cell of the face: moved to it. On the river's side, out to two cells (the next point, across a
          // cell from one at the face, as at a corner or where the face recedes): held down to the apron too, and
          // moved to the face if it shares a cell with a point drawn at the top (below).
          const near = Math.abs(left) < s.cell;
          if (!near && (land || Math.abs(left) >= s.cell * 2)) continue;
          const k = j * s.nx + i;
          const h = values[k]!;
          // At the quay's top behind the face: drawn just inside it. At the top but in front of it (the grid's made
          // ground standing a metre or two past the face, as at Bayard's Cove): drawn just inside it too, or the
          // slope from it to the foot was a wedge in front of the wall. In front of it and below the top: just behind
          // it, a little further (FOOT_BEHIND_M).
          const high = h >= q.top - STEP_M;
          // Below the top but on the face's line (within half a cell behind it, as along Kingswear's front, where the
          // grid's points lie on the wall at 1.6 to 2.4 m under a 4 m top): drawn at the top, just inside it.
          const onLine = land && !high && Math.abs(left) < s.cell / 2;
          if (land && !high && !onLine) continue;
          if (!land && high && !near) continue;
          const top = land || high;
          const t = Math.max(0, Math.min(len, along));
          const side = top ? OFF_M : FOOT_BEHIND_M;
          const fe = ae + ue * t;
          const fn = an + un * t;
          // In front of the face, its foot is drawn no higher than the bed two cells out, plus a low apron: the grid
          // point at the face stood a metre or more above the bed beyond, a steep wedge of 4 m triangles along the wall.
          const foot = top ? undefined : Math.min(h, sample(fe + un * APRON_OUT_M, fn - ue * APRON_OUT_M) + APRON_M);
          // On the river's side the face wins over a building's wall (a building's outline can stand past the face,
          // as by the Boat Float's arch, and drew the bed's points out in front of it).
          const d = land ? Math.abs(left) : Math.abs(left) - RIVER_FIRST_M;
          if (near) put(k, fe - un * side, fn + ue * side, d);
          else far.push([k, fe - un * side, fn + ue * side, d]);
          if (near && top) tops.add(k);
          if (onLine) raised.set(k, Math.max(raised.get(k) ?? -Infinity, q.top));
          if (foot !== undefined && foot < (aprons.get(k) ?? Infinity)) aprons.set(k, foot);
        }
      }
    }
  }
  // A river-side point over a cell out, as by a corner, that shares a cell with a quay-top point: the
  // triangle between them rose from it to the top in front of the face (a wedge in the Boat Float's arch). It is drawn
  // behind the face as well.
  for (const [k, e, n, d] of far) {
    const i = k % s.nx;
    const j = Math.floor(k / s.nx);
    let by = false;
    for (let dj = -1; dj <= 1 && !by; dj++) for (let di = -1; di <= 1; di++) if (tops.has((j + dj) * s.nx + i + di)) by = true;
    if (by) put(k, e, n, d);
  }
  const out = new Map<number, [number, number, number?]>();
  for (const [k, [e, n]] of moves) {
    const h = aprons.get(k);
    const r = raised.get(k);
    if (r !== undefined && h === undefined) out.set(k, [e, n, r]);
    else out.set(k, h === undefined || h >= values[k]! ? [e, n] : [e, n, h]);
  }
  for (const [k, h] of aprons) if (!moves.has(k) && h < values[k]!) out.set(k, [...at(k % s.nx, Math.floor(k / s.nx)), h]);
  return out;
}

/**
 * Gull Britannia: (the lead; owner, 10 Dec 2026: "People are walking in mid-air at times") the town's ground as it is
 * drawn (m ODN) at (e, n): the grid's triangles with their points where snapToWalls puts them (`snap`), as
 * src/render/dart.ts builds them at full detail. The grid's own heights slope through a wall; the drawn ground stops at
 * it. Between houses on a stepped path, and at a quay's edge, the two differ by metres, and anyone stood on the grid's
 * slope stood in the air. People stand on this. Where two drawn triangles lie over a point (the sliver behind a quay's
 * face) the higher is given, as it is seen from above and as the collision bake reads it. Undefined off the grid.
 * `heightAt(i, j)` is the height the grid's point (i, j) is drawn at when snapToWalls gives it none.
 */
export function drawnGround(
  spec: TownGridSpec,
  heightAt: (i: number, j: number) => number,
  snap: ReadonlyMap<number, readonly [number, number, number?]>,
): (e: number, n: number) => number | undefined {
  const s = spec;
  // A snapped point is drawn within two cells of its place (snapToWalls): the triangles of the cells that far round.
  const REACH = 2;
  const v = (i: number, j: number): [number, number, number] => {
    const m = snap.get(j * s.nx + i);
    return m ? [m[0], m[1], m[2] ?? heightAt(i, j)] : [s.e0 + (i + 0.5) * s.cell, s.n0 + (j + 0.5) * s.cell, heightAt(i, j)];
  };
  const inTri = (e: number, n: number, a: readonly number[], b: readonly number[], c: readonly number[]): number | undefined => {
    const d = (b[1]! - c[1]!) * (a[0]! - c[0]!) + (c[0]! - b[0]!) * (a[1]! - c[1]!);
    if (Math.abs(d) < 1e-6) return undefined; // drawn edge on: nothing to stand on
    const wa = ((b[1]! - c[1]!) * (e - c[0]!) + (c[0]! - b[0]!) * (n - c[1]!)) / d;
    const wb = ((c[1]! - a[1]!) * (e - c[0]!) + (a[0]! - c[0]!) * (n - c[1]!)) / d;
    const wc = 1 - wa - wb;
    if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) return undefined;
    return wa * a[2]! + wb * b[2]! + wc * c[2]!;
  };
  // (loadtime) A cell with none of its corners drawn up to a wall lies over itself alone: looked at only from there
  // (a centimetre's grace, more than inTri's). Nine cells in ten, and this is asked for every edge of every road.
  const moved = new Uint8Array(s.nx * s.ny);
  for (const k of snap.keys()) moved[k] = 1;
  const EDGE = 0.01;
  return (e, n) => {
    const ci = Math.floor((e - s.e0) / s.cell - 0.5);
    const cj = Math.floor((n - s.n0) / s.cell - 0.5);
    const x = (e - s.e0) - 0.5 * s.cell;
    const y = (n - s.n0) - 0.5 * s.cell;
    let best: number | undefined;
    for (let j = Math.max(0, cj - REACH); j <= Math.min(s.ny - 2, cj + REACH); j++) {
      for (let i = Math.max(0, ci - REACH); i <= Math.min(s.nx - 2, ci + REACH); i++) {
        const k = j * s.nx + i;
        if (!(moved[k]! | moved[k + 1]! | moved[k + s.nx]! | moved[k + s.nx + 1]!) && (x < i * s.cell - EDGE || x > (i + 1) * s.cell + EDGE || y < j * s.cell - EDGE || y > (j + 1) * s.cell + EDGE)) continue;
        const a = v(i, j);
        const b = v(i + 1, j);
        const c = v(i, j + 1);
        const d = v(i + 1, j + 1);
        // The two triangles of the cell, as the mesh's index has them.
        for (const h of [inTri(e, n, a, b, c), inTri(e, n, b, d, c)]) if (h !== undefined && (best === undefined || h > best)) best = h;
      }
    }
    return best;
  };
}

/** Behind a quay's face, this far (m), the water's bed grid takes the bed's height from in front of it. */
export const BED_BEHIND_M = 12;
/** ... read this far out from the face (m): past the next 8 m cell, clear of the wall. */
const BED_OUT_M = 10;

/**
 * The bed grid as the water shader reads it (src/render/water.ts: depth, and so how much bed shows through), with the
 * made ground behind each quay wall dropped to the bed in front of it. The grid is 8 m and filtered, so within a cell
 * of a wall the water read the quay's top as a shallow bed and showed pale sand through it along every wall. Only
 * the water's colour reads this; nothing stands on it. `values` rows south to north, cell-centred; a new array.
 */
export function bedBehindQuays(spec: TownGridSpec, values: Float32Array, quays: readonly { line: readonly (readonly [number, number])[] }[]): Float32Array {
  const out = new Float32Array(values);
  const sample = (e: number, n: number) => {
    const x = Math.max(0, Math.min(spec.nx - 1.001, (e - spec.e0) / spec.cell - 0.5));
    const y = Math.max(0, Math.min(spec.ny - 1.001, (n - spec.n0) / spec.cell - 0.5));
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, k = j * spec.nx + i;
    return (values[k]! * (1 - fx) + values[k + 1]! * fx) * (1 - fy) + (values[k + spec.nx]! * (1 - fx) + values[k + spec.nx + 1]! * fx) * fy;
  };
  const best = new Float32Array(values.length).fill(Infinity);
  for (const q of quays) {
    for (let s = 1; s < q.line.length; s++) {
      const [ae, an] = q.line[s - 1]!;
      const [be, bn] = q.line[s]!;
      const len = Math.hypot(be - ae, bn - an);
      if (len < 0.5) continue;
      const ue = (be - ae) / len, un = (bn - an) / len;
      // Land on the left going along the wall; the river on the right (src/sim/env/quays.ts).
      const re = un, rn = -ue;
      const i0 = Math.max(0, Math.floor((Math.min(ae, be) - BED_BEHIND_M - spec.e0) / spec.cell));
      const i1 = Math.min(spec.nx - 1, Math.ceil((Math.max(ae, be) + BED_BEHIND_M - spec.e0) / spec.cell));
      const j0 = Math.max(0, Math.floor((Math.min(an, bn) - BED_BEHIND_M - spec.n0) / spec.cell));
      const j1 = Math.min(spec.ny - 1, Math.ceil((Math.max(an, bn) + BED_BEHIND_M - spec.n0) / spec.cell));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const e = spec.e0 + (i + 0.5) * spec.cell, n = spec.n0 + (j + 0.5) * spec.cell;
          const along = (e - ae) * ue + (n - an) * un;
          const left = -((e - ae) * re + (n - an) * rn);
          if (along < -2 || along > len + 2 || left < 0 || left > BED_BEHIND_M) continue;
          const f = Math.max(0, Math.min(len, along));
          const bed = sample(ae + ue * f + re * BED_OUT_M, an + un * f + rn * BED_OUT_M);
          const k = j * spec.nx + i;
          if (bed < values[k]! && bed < best[k]!) best[k] = bed;
        }
    }
  }
  for (let k = 0; k < out.length; k++) if (best[k]! < Infinity) out[k] = best[k]!;
  return out;
}
