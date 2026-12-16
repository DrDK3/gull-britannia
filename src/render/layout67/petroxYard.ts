/**
 * Gull Britannia (castleway; E-28, D98): St Petrox's church stands at the level of its doors, on a yard cut out of the
 * hillside behind it. Pure arithmetic on the towns' 4 m grid: no three.js, no DOM.
 *
 * The survey's ground (the 4 m grid) ran straight through the church: 13.5 m at the tower's north-west corner, 15.4 m
 * at its south-west, 15 to 17 m three metres off the south aisle, while the data's base for the whole church (7.6 m) is
 * the ground at its north-east corner over the castle. So the tower showed 8 to 10 m of its height on its west, the
 * main door was under the turf, the south aisle's windows were behind the bank and the footpath past the west end went
 * over a hump at the tower's south-west corner.
 *
 * The record (docs/1967/castleway.md): the survey's own ground puts the path at about 11.6 m both at the north aisle's
 * west door and beyond the chancel's south-east corner (A: the floor is there, at the doors); the list entry has raking
 * buttresses on the north side, where the ground falls away under the floor to the castle (E), and three windows in
 * the south side (E: so the yard is clear of them); the 25-inch sheet of about 1904 letters "Grave Yd" along the south
 * side and draws the bank above it hachured, with a wall along its foot (E). So: the yard is cut to the floor along the
 * west end and the south side, as far out as the path runs beside them, and its back is a retaining wall of rubble (the
 * shelves' paint, src/render/ground67/shelves.ts, which is told of it: drawn where the cut face is steep). Where the
 * ground is already lower (the north side, the east end over the castle) it is left alone.
 *
 * The cut is made before the roads read the ground (src/render/dart.ts and tests/fabric/realData.ts, beside
 * `layFortYard`), so that the footpath round the church is laid on it as cut. What the cut lowered is handed back for
 * the ground "as the roads left it" (`DartScene.streetGroundAt`): the trees' plan reads its slopes there, so no tree
 * comes or goes with the yard. The ground is solid: a change here is a bake, with File 6's flights in hand.
 *
 * Positions: metres east and north of the Royal Dart Yacht Club; heights m ODN. Every figure is an estimate (A).
 */

type P = readonly [number, number];

/** The church's floor, and the yard's level at its doors (m ODN; A, D98). */
export const PETROX_FLOOR = 11.6;
/** The church's eaves (m ODN): its nave's walls stand 4.4 m over the floor (E; src/render/landmarks.ts). */
export const PETROX_EAVES = PETROX_FLOOR + 4.4;

/**
 * The yard (e, n), counter-clockwise: the church's outline (building 3809) with 5.5 m beyond the tower's west face (a
 * grid cell beyond the footpath's strip, which runs 0.5 to 1.8 m off it), 6 to 9 m beyond the south aisle (the path
 * along it runs 1 to 7 m off), 3 m beyond the north aisle's west end (the main door), and nothing beyond the east end, which
 * stands over the castle.
 */
export const PETROX_YARD: readonly P[] = [
  [520.5, -633.5],
  [502.6, -638.6],
  [492.5, -645.0],
  [495.0, -660.5],
  [510.0, -665.0],
  [529.5, -661.0],
  [527.2, -650.6],
];

function inside(ring: readonly P[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
    const [xi, yi] = ring[i]!;
    const [xk, yk] = ring[k]!;
    if (yi > y !== yk > y && x < ((xk - xi) * (y - yi)) / (yk - yi) + xi) c = !c;
  }
  return c;
}

/** Whether (e, n) is in St Petrox's yard (or in the church). */
export const inPetroxYard = (e: number, n: number): boolean => inside(PETROX_YARD, e, n);

export interface YardGrid {
  e0: number;
  n0: number;
  cell: number;
  nx: number;
  ny: number;
}

/**
 * Cut the yard into `values` (in place): every grid point in it standing over the floor is lowered to it. Returns the
 * points lowered and what each stood at before (for the ground "as the roads left it", and the shelves' paint).
 */
export function layPetroxYard(g: YardGrid, values: Float32Array): { points: number[]; was: number[] } {
  const points: number[] = [];
  const was: number[] = [];
  let e0 = Infinity;
  let e1 = -Infinity;
  let n0 = Infinity;
  let n1 = -Infinity;
  for (const [e, n] of PETROX_YARD) {
    e0 = Math.min(e0, e);
    e1 = Math.max(e1, e);
    n0 = Math.min(n0, n);
    n1 = Math.max(n1, n);
  }
  const i0 = Math.max(0, Math.floor((e0 - g.e0) / g.cell - 0.5));
  const i1 = Math.min(g.nx - 1, Math.ceil((e1 - g.e0) / g.cell - 0.5));
  const j0 = Math.max(0, Math.floor((n0 - g.n0) / g.cell - 0.5));
  const j1 = Math.min(g.ny - 1, Math.ceil((n1 - g.n0) / g.cell - 0.5));
  for (let j = j0; j <= j1; j++) {
    const n = g.n0 + (j + 0.5) * g.cell;
    for (let i = i0; i <= i1; i++) {
      const e = g.e0 + (i + 0.5) * g.cell;
      if (!inside(PETROX_YARD, e, n)) continue;
      const v = j * g.nx + i;
      if (!(values[v]! > PETROX_FLOOR)) continue;
      points.push(v);
      was.push(values[v]!);
      values[v] = PETROX_FLOOR;
    }
  }
  return { points, was };
}

/** `values` with the yard's points put back as they stood before the cut (a copy). */
export function withoutPetroxYard(values: Float32Array, cut: { points: readonly number[]; was: readonly number[] }): Float32Array {
  const out = Float32Array.from(values);
  cut.points.forEach((v, k) => {
    out[v] = Math.max(out[v]!, cut.was[k]!);
  });
  return out;
}
