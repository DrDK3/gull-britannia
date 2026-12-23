/**
 * Gull Britannia: (agent waterside, O-41) Kingswear's three small slips of 1904, as a plan: the two through the quay
 * wall before the Yacht Club and the house north of it, and the boat house's on the shore south of them. Pure: no
 * three.js, no DOM (the ground, the drawing and the tests read it).
 *
 * The record (docs/1967/rdyc.md): the 25-inch sheet of about 1904, resampled into the game's frame.
 *  - "Slip" at the club's north-west corner: a band 1.8 to 2 m wide across the foreshore, 8.4 m long, running out
 *    a little south of west in line with the passage between the club and its neighbour, which goes on as a double
 *    line 9.5 m inside the wall along the club's north side: the slip's head.
 *  - "Slip" before The Cottage: a band 1.8 m wide due west across the foreshore, 7 m long, from an opening in the wall;
 *    inside the wall a strip 1.1 m wide runs 5.7 m north and 4.9 m south of the opening, read here as two flights of
 *    steps down to a landing (A: the sheet draws the strip and not what it is).
 *  - the boat house's: a band 2.7 m wide, 17 m long, a little west of due south from the gable's doors. The six-inch
 *    sheet of about 1960 still draws it.
 * Estimates (E): every height and gradient (1 in 4 or so), the steps' risers, and the foot: the drawn bed off the club
 * is 3 m below datum (`rdycForeshore`), lower than the shore was, so each of those two ends in a steeper foot under
 * low water springs.
 */

export interface SlipPlan {
  id: 'club' | 'cottage' | 'boathouse';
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

/** The quay's level at the club and the house north of it, and on the boat house's hard (m ODN). */
export const CLUB_QUAY_ODN = 3.3;
export const BOATHOUSE_HARD_ODN = 3.72;

/** The club's frame (src/render/rdyc.ts RDYC_FRAME): the slip runs along the house's north wall in it. */
const TH = (9.07 * Math.PI) / 180;
const clubEN = (x: number, y: number): [number, number] => [-3.2 + x * Math.cos(TH) - y * Math.sin(TH), -4.5 + x * Math.sin(TH) + y * Math.cos(TH)];
/** In the club's frame: the slip's head (x), its middle line (y); the wall's face is at x = -15.8. */
export const CLUB_SLIP = { head: -6.0, y: 11.0, half: 0.9, wall: 9.8 };
const clubHead = clubEN(CLUB_SLIP.head, CLUB_SLIP.y);

/** The steps down to the landing before the house north of the club: along the wall's inner side, both ways. */
export const COTTAGE_STEPS = {
  /** The wall's corner the landing is at, and the wall's way on from it: north, and south (unit). */
  at: [-18.9, 20.0] as [number, number],
  ways: [
    [-0.02399, 0.99971],
    [-0.06652, -0.99779],
  ] as [number, number][],
  /** The strip, metres in from the wall's face. */
  in0: 0.28,
  in1: 1.5,
  /** The landing's half length, the treads and risers of each flight. */
  landing: 0.95,
  risers: 14,
  going: 0.29,
  rise: 0.18,
};
export const COTTAGE_LANDING_ODN = CLUB_QUAY_ODN - COTTAGE_STEPS.risers * COTTAGE_STEPS.rise;
/** How far along the wall each flight's top is from the landing's middle (m). */
export const COTTAGE_REACH = COTTAGE_STEPS.landing + (COTTAGE_STEPS.risers - 1) * COTTAGE_STEPS.going;

/** The foot of the club's two slips: the last gradient, down to the bed as drawn there. */
const BED = -3.05;

export const SHORE_SLIPS: readonly SlipPlan[] = [
  {
    id: 'club',
    e: clubHead[0],
    n: clubHead[1],
    ue: -Math.cos(TH),
    un: -Math.sin(TH),
    half: CLUB_SLIP.half,
    fall: [
      [0, CLUB_QUAY_ODN],
      [CLUB_SLIP.wall, 0.85],
      [19.6, -1.6],
      [22.5, BED],
    ],
    wall: CLUB_SLIP.wall,
  },
  {
    id: 'cottage',
    e: -18.9,
    n: 20.0,
    ue: -1,
    un: 0,
    half: 0.9,
    fall: [
      [-0.2, COTTAGE_LANDING_ODN],
      [0, COTTAGE_LANDING_ODN],
      [9.5, -1.6],
      [12.4, BED],
    ],
    wall: 0,
  },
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

/** The steps' or the landing's height at (e, n), or undefined off them. */
export function cottageStepsAt(e: number, n: number): number | undefined {
  const S = COTTAGE_STEPS;
  if (Math.abs(e - S.at[0]) > 3 || Math.abs(n - S.at[1]) > 6) return undefined;
  for (const [i, [ue, un]] of S.ways.entries()) {
    const de = e - S.at[0];
    const dn = n - S.at[1];
    const s = de * ue + dn * un;
    // In from the wall's face: east, whichever way the wall runs.
    const v = i === 0 ? de * un - dn * ue : -(de * un - dn * ue);
    if (s < -0.1 || s >= COTTAGE_REACH || v > S.in1) continue;
    if (s < S.landing) {
      if (v >= 0) return COTTAGE_LANDING_ODN;
      continue;
    }
    if (v < S.in0) continue;
    return COTTAGE_LANDING_ODN + S.rise * (Math.floor((s - S.landing) / S.going) + 1);
  }
  return undefined;
}

/** The top of a slip, its steps or its landing (m ODN) where (e, n) is on one, else undefined. */
export function shoreSlipAt(e: number, n: number): number | undefined {
  if (e < -45 || e > 120 || n < -125 || n > 30) return undefined;
  for (const p of SHORE_SLIPS) {
    const de = e - p.e;
    const dn = n - p.n;
    const s = de * p.ue + dn * p.un;
    const v = -de * p.un + dn * p.ue;
    if (Math.abs(v) <= p.half && s >= p.fall[0]![0] && s <= p.fall[p.fall.length - 1]![0]) return slipFall(p, s);
  }
  return cottageStepsAt(e, n);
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
 * the grid's points round each cut go under it, and the paving of the club's terrace and of the boat house's hard, which
 * is drawn over them with the cut left open, is the ground beside it. Called last of all, after the roads, by the
 * renderer (src/render/dart.ts), the physics' ground (src/app/geoLoader.ts) and the tests' real town
 * (tests/fabric/realData.ts).
 */
export function cutShoreSlips(grid: Grid, values: Float32Array, paved: (e: number, n: number) => boolean): number {
  const low = new Set<number>();
  const touch = (e: number, n: number, h: number, beside?: SlipPlan) => {
    // The four points of the cell (e, n) is in, where they are paved over.
    const x = Math.floor((e - grid.e0) / grid.cell - 0.5);
    const y = Math.floor((n - grid.n0) / grid.cell - 0.5);
    for (const [i, j] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]] as const) {
      if (i < 0 || j < 0 || i >= grid.nx || j >= grid.ny) continue;
      const pe = grid.e0 + (i + 0.5) * grid.cell;
      const pn = grid.n0 + (j + 0.5) * grid.cell;
      if (!paved(pe, pn)) continue;
      // The boat house's hard is 8 m wide: only the point in the cut itself, or the ground beyond the paving dips.
      if (beside && Math.abs(-(pe - beside.e) * beside.un + (pn - beside.n) * beside.ue) > beside.half + 0.5) continue;
      const k = j * grid.nx + i;
      const to = Math.min(values[k]!, h - 0.6, CUT_ODN);
      if (values[k]! > to) values[k] = to;
      low.add(k);
    }
  };
  for (const p of SHORE_SLIPS) {
    for (let s = p.fall[0]![0]; s <= p.wall + 0.6; s += 0.5) for (const v of [-p.half, 0, p.half]) touch(...onSlip(p, s, v), slipFall(p, s), p.id === 'boathouse' ? p : undefined);
  }
  const S = COTTAGE_STEPS;
  for (const [i, [ue, un]] of S.ways.entries()) {
    const side = i === 0 ? 1 : -1;
    for (let s = 0; s <= COTTAGE_REACH; s += 0.5) for (const v of [0, S.in1]) touch(S.at[0] + ue * s + side * un * v, S.at[1] + un * s - side * ue * v, COTTAGE_LANDING_ODN);
  }
  // And the points behind the club's wall between its two slips: left high, one stood through the wall's foot as a heap
  // of mud between them.
  for (let n = 2; n <= 26; n += grid.cell) for (let e = -19; e <= -15; e += grid.cell) touch(e, n, 0);
  return low.size;
}

/** The grid's points under a cut are at this level or lower (m ODN): under every slip's top inside its wall. */
const CUT_ODN = -1.5;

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
 * drawn up to it keep the whole line). Only the boat house's goes through one of the town's quay walls; the club's two
 * go through its own (src/render/rdyc.ts).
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
