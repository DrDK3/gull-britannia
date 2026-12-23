/**
 * Gull Britannia: (agent waterside, O-41) Kingswear's small slips, as a plan. Pure: no three.js, no DOM (the ground,
 * the drawing and the tests read it).
 *
 * The record (docs/1967/rdyc.md): the 25-inch sheet of about 1904, resampled into the game's frame.
 *  - the boat house's: a band 2.7 m wide, 17 m long, a little west of due south from the gable's doors. The six-inch
 *    sheet of about 1960 still draws it.
 * Estimates (E): every height and gradient (1 in 4 or so).
 *
 * The lead, 23 December (O-83): the sheet of 1904 also letters "Slip" at the Yacht Club's north-west corner and before
 * the house north of it, and both were cut through the quay here (a slip and two flights of steps). The owner knows the
 * place: there is no slipway on that side of the club, the slipway is on its south side. Both cuts were taken out before
 * they were published.
 *
 * (kingswear7, O-83) The club's own slip, to the south: both sheets (about 1904 and about 1960) draw a notch of open
 * shore 7 m wide between the club's yard and the garden of the house south of it, running up to the end of Priory
 * Street, and the air photograph of 1928 (EPW024180) has the tide in it. The slip is that notch, wall to wall, from the
 * street's end down to under the lowest tide (docs/1967/kingswear-seventh.md). Its fall, 1 in 5, is an estimate (E).
 */

export interface SlipPlan {
  id: 'boathouse' | 'club';
  /** The head's middle (local e, n), the way down (unit), and half the width (m). */
  e: number;
  n: number;
  ue: number;
  un: number;
  half: number;
  /** [metres from the head, m ODN], downwards. */
  fall: readonly (readonly [number, number])[];
  /** Metres from the head to the quay wall's face. */
  wall: number;
}

/** The level of the boat house's hard (m ODN). */
export const BOATHOUSE_HARD_ODN = 3.72;

export const SHORE_SLIPS: readonly SlipPlan[] = [
  {
    // From the gable's doors, 0.4 m out from the wall, to the mud at the sheet's end.
    id: 'boathouse',
    e: 114.35,
    n: -100.1,
    ue: -0.0523,
    un: -0.9986,
    half: 1.4,
    fall: [
      [0, BOATHOUSE_HARD_ODN],
      [6.0, 2.3],
      [21.6, -1.45],
      [23, -1.9],
    ],
    wall: 6.0,
  },
  {
    // Gull Britannia: (kingswear7, O-83) the Yacht Club's, on its south side: square to the club (src/render/rdyc.ts
    // RDYC_FRAME), between its yard's south wall (frame y -12.5) and the next garden's (y -19.3).
    id: 'club',
    e: 10.96,
    n: -18.34,
    ue: -0.9875,
    un: -0.1576,
    half: 3.4,
    fall: [
      [0, 2.57],
      [25.5, -2.5],
      [26.6, -3.05],
    ],
    wall: 24.55,
  },
];

export const shoreSlip = (id: SlipPlan['id']): SlipPlan => SHORE_SLIPS.find((s) => s.id === id)!;

/** A point `s` m down a slip from its head and `v` m to the left of the way down. */
export const onSlip = (p: SlipPlan, s: number, v = 0): [number, number] => [p.e + p.ue * s - p.un * v, p.n + p.un * s + p.ue * v];

/** A slip's height (m ODN) `s` m down from its head. */
export function slipFall(p: SlipPlan, s: number): number {
  const f = p.fall;
  if (s <= f[0]![0]) return f[0]![1];
  for (let k = 1; k < f.length; k++) {
    const [s0, h0] = f[k - 1]!;
    const [s1, h1] = f[k]!;
    if (s <= s1) return h0 + ((h1 - h0) * (s - s0)) / (s1 - s0);
  }
  return f[f.length - 1]![1];
}

/** The top of a slip (m ODN) where (e, n) is on one, else undefined. */
export function shoreSlipAt(e: number, n: number): number | undefined {
  if (e < -45 || e > 120 || n < -125 || n > 30) return undefined;
  for (const p of SHORE_SLIPS) {
    const de = e - p.e;
    const dn = n - p.n;
    const s = de * p.ue + dn * p.un;
    const v = -de * p.un + dn * p.ue;
    if (Math.abs(v) <= p.half && s >= p.fall[0]![0] && s <= p.fall[p.fall.length - 1]![0]) return slipFall(p, s);
  }
  return undefined;
}

/** The boat house's hard: the made ground before its doors, paved over the grid's points the slip's cut lowers. */
export const BOATHOUSE_HARD: readonly (readonly [number, number])[] = [
  [109.4, -98.2],
  [109.4, -104.55],
  [109.9, -104.55],
  [118.15, -106.95],
  [118.4, -100.0],
];

type Grid = { e0: number; n0: number; cell: number; nx: number; ny: number };

/**
 * The ground under the slips' cuts brought down (in place; returns how many points). The towns' ground is a 4 m grid
 * and a slip is 1.8 to 2.8 m wide, so the cut itself is the plan's (`shoreSlipAt`, read by `rdycPlatformAt`): here only
 * the grid's points round each cut go under it, and the paving of the boat house's hard, which is drawn over them with
 * the cut left open, is the ground beside it. Called last of all, after the roads, by the
 * renderer (src/render/dart.ts), the physics' ground (src/app/geoLoader.ts) and the tests' real town
 * (tests/fabric/realData.ts).
 */
export function cutShoreSlips(grid: Grid, values: Float32Array, paved: (e: number, n: number) => boolean): number {
  const low = new Set<number>();
  const touch = (e: number, n: number, h: number, beside: SlipPlan) => {
    // The four points of the cell (e, n) is in, where they are paved over.
    const x = Math.floor((e - grid.e0) / grid.cell - 0.5);
    const y = Math.floor((n - grid.n0) / grid.cell - 0.5);
    for (const [i, j] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]] as const) {
      if (i < 0 || j < 0 || i >= grid.nx || j >= grid.ny) continue;
      const pe = grid.e0 + (i + 0.5) * grid.cell;
      const pn = grid.n0 + (j + 0.5) * grid.cell;
      if (beside.id === 'club') {
        // Gull Britannia: (kingswear7) the club's is wider than the grid's cell: the points in it go well down, and those
        // within CLUB_EDGE_M of its sides, which the yards' paving covers (src/render/rdyc.ts), so that no triangle
        // between a low point and a high one stands over its edge. At its head the street's level is kept.
        const s = (pe - beside.e) * beside.ue + (pn - beside.n) * beside.un;
        const v = Math.abs(-(pe - beside.e) * beside.un + (pn - beside.n) * beside.ue);
        if (s < -1 || (v > beside.half + CLUB_EDGE_M && !paved(pe, pn))) continue;
        const k = j * grid.nx + i;
        const to = Math.min(values[k]!, s < 0.3 ? 2.35 : s > 19 ? slipFall(beside, s) - 0.6 : CLUB_CUT_ODN);
        if (values[k]! > to) values[k] = to;
        low.add(k);
        continue;
      }
      if (!paved(pe, pn)) continue;
      // The boat house's hard is 8 m wide: only the point in the cut itself, or the ground beyond the paving dips.
      if (Math.abs(-(pe - beside.e) * beside.un + (pn - beside.n) * beside.ue) > beside.half + 0.5) continue;
      const k = j * grid.nx + i;
      const to = Math.min(values[k]!, h - 0.6, CUT_ODN);
      if (values[k]! > to) values[k] = to;
      low.add(k);
    }
  };
  for (const p of SHORE_SLIPS) {
    for (let s = p.fall[0]![0]; s <= p.wall + 0.6; s += 0.5) for (const v of [-p.half, 0, p.half]) touch(...onSlip(p, s, v), slipFall(p, s), p);
  }
  return low.size;
}

/** The grid's points under a cut are at this level or lower (m ODN): under every slip's top inside its wall. */
const CUT_ODN = -1.5;
/** Gull Britannia: (kingswear7) the same under the Yacht Club's slip, and how far beside it (m). */
const CLUB_CUT_ODN = -6;
const CLUB_EDGE_M = 1.6;

/** Is (e, n) on the boat house's hard? */
export function onBoathouseHard(e: number, n: number): boolean {
  let c = false;
  const P = BOATHOUSE_HARD;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ei, ni] = P[i]!;
    const [ej, nj] = P[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) c = !c;
  }
  return c;
}

/**
 * A quay wall's line with the slips' openings left out of it (the drawing's: the fill behind the wall and the points
 * drawn up to it keep the whole line). The boat house's goes through one of the town's quay walls.
 */
export function wallsOpened<T extends { line: [number, number][] }>(walls: readonly T[]): T[] {
  const p = shoreSlip('boathouse');
  const out: T[] = [];
  for (const w of walls) {
    let cut: [number, number, number][] | undefined;
    for (let k = 1; k < w.line.length && !cut; k++) {
      const a = w.line[k - 1]!;
      const b = w.line[k]!;
      // Where the wall's line crosses the slip's two sides.
      const hit = [-p.half, p.half].map((v) => {
        const d = (q: [number, number]) => -(q[0] - p.e) * p.un + (q[1] - p.n) * p.ue - v;
        const t = d(a) / (d(a) - d(b));
        const at: [number, number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, t];
        const s = (at[0] - p.e) * p.ue + (at[1] - p.n) * p.un;
        return t >= 0 && t <= 1 && s > 0 && s < 12 ? at : undefined;
      });
      if (hit[0] && hit[1]) {
        cut = hit.sort((x, y) => x![2] - y![2]) as [number, number, number][];
        out.push({ ...w, line: [...w.line.slice(0, k), [cut[0]![0], cut[0]![1]]] });
        out.push({ ...w, line: [[cut[1]![0], cut[1]![1]], ...w.line.slice(k)] });
      }
    }
    if (!cut) out.push(w);
  }
  return out;
}
