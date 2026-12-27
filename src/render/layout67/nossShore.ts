/**
 * Gull Britannia: (noss2) the shore at Noss as the six-inch sheet of about 1960 has it (docs/1967/noss.md). Pure: no
 * three.js, no DOM (the ground, the physics, the picture and the tests read it).
 *
 * The towns' ground is an air survey of the marina's day. Since 1967 the river front has been carried out by up to 25 m
 * and the south side of Noss Creek filled for 80 m. The sheet fits the ground here to 2 or 3 m (its railway lies on the
 * game's), so its lines are used as they stand (E):
 *  - the works' quay, a wall from the point south-east to the bay, with mud from its foot out to low water;
 *  - the wall of the reclaimed yard north of the works, and the building berth that runs out between the two walls;
 *  - Noss Creek's south bank and its mud, from the yard's east bank to the railway's embankment;
 *  - the bank round the bay south of the quay, on which the south shed stands.
 * The levels are estimates: the yard's as the survey has them, the mud's between the wall's foot and the bed as it is.
 *
 * Noss lies north of the towns' 4 m ground (which ends at n 1700), on the 8 m grid, too coarse for a wall. So the shore is
 * laid in two places from the one rule (`nossGroundAt`; laid over itself it moves only the eased strip behind a wall): into the 8 m grid as loaded, before anything reads it (the
 * physics, the water's bed; src/app/geoLoader.ts and the tests' towns), and into a patch of 4 m ground of its own
 * (`nossPatch`), drawn, stood on and snapped to the quay's face as the towns' ground is (src/render/dart.ts,
 * tests/fabric/realData.ts).
 */

import { drawnGround, snapToWalls } from '../fabric/groundFit';

type Pt = readonly [number, number];
type Grid = { e0: number; n0: number; cell: number; nx: number; ny: number };

/** The works' quay, from the point to the bay, and the north yard's river wall; the land on the left going along each. */
export const NOSS_QUAY: { line: readonly Pt[]; top: number } = {
  line: [[-266.5, 2121], [-265, 2088], [-247, 2069.5], [-215, 2033.5], [-200, 2018], [-178, 1995], [-160, 1979], [-150, 1974]],
  top: 3.8,
};
export const NOSS_NORTH_WALL: { line: readonly Pt[]; top: number } = { line: [[-222, 2181], [-249, 2130]], top: 3.4 };

/** Noss's own box: the shore's rule reaches no further. */
export const nossShoreBox = (e: number, n: number): boolean => e > -300 && e < -15 && n > 1850 && n < 2200;

/**
 * The building berth, between the two walls and out past the jetty's end: its head (e, n), the bearing down it, how far
 * its shallow part runs (`dry`, m) and where its toe is, its width, and the ways' top at its head (m ODN).
 */
export const NOSS_BERTH = { head: [-206, 2109] as [number, number], bearing: 288, dry: 60, toe: 92, width: 12, top: 4.7, fall: 1 / 24, wet: 1 / 9 } as const;
/** The hard under the berth's lower end begins this far down it (m: short of the north wall's end), and its banks fall one in this. */
const BERTH_HARD_FROM = 40;
const BERTH_BANK = 1.5;

/** The ways' top (m ODN) `s` metres down the berth from its head. */
export function berthTop(s: number): number {
  const B = NOSS_BERTH;
  return s <= B.dry ? B.top - s * B.fall : B.top - B.dry * B.fall - (s - B.dry) * B.wet;
}
/** A point of the berth: `s` m down it, `c` m to its right (upstream). */
export function berthAt(s: number, c: number): [number, number] {
  const t = (NOSS_BERTH.bearing * Math.PI) / 180;
  return [NOSS_BERTH.head[0] + Math.sin(t) * s + Math.cos(t) * c, NOSS_BERTH.head[1] + Math.cos(t) * s - Math.sin(t) * c];
}
/** And back: how far down the berth (e, n) is, and how far to its right. */
export function berthOf(e: number, n: number): [number, number] {
  const t = (NOSS_BERTH.bearing * Math.PI) / 180;
  const de = e - NOSS_BERTH.head[0];
  const dn = n - NOSS_BERTH.head[1];
  return [de * Math.sin(t) + dn * Math.cos(t), de * Math.cos(t) - dn * Math.sin(t)];
}

/** The river's mud below the quay: out to low water, which meets the jetty's end. */
const RIVER: readonly Pt[] = [...NOSS_QUAY.line, [-163, 1964], [-215, 1972], [-262, 1998], [-280, 2040], [-280, 2121]];
/** The mud west of the north yard's wall, where today's data had a shed's pad. */
const NORTH_WEST: readonly Pt[] = [...NOSS_NORTH_WALL.line, [-256, 2133], [-282, 2141], [-282, 2170], [-240, 2202]];
/** Noss Creek between the yard's bank and the railway's: its south bank first, west to east. */
const CREEK_BANK: readonly Pt[] = [[-126, 2152], [-110, 2138], [-107, 2130], [-107, 2080], [-68, 2081], [-56, 2087], [-34, 2093], [-28, 2100], [-31, 2135], [-43, 2166]];
const CREEK: readonly Pt[] = [...CREEK_BANK, [-60, 2182], [-122, 2172]];
/** The bank round the bay south of the quay, on which the south shed stands: its shore, north to south. */
const BAY_SHORE: readonly Pt[] = [[-150, 1974], [-142, 1942], [-140, 1906], [-134, 1900], [-118, 1891], [-113, 1872]];
const BAY: readonly Pt[] = [...BAY_SHORE, [-96, 1872], [-96, 1982]];

/**
 * The point and the reclaimed yard north of the works, level with the works' yard at the least: the marina's day has a dock
 * for its boat hoist cut into it here, which the survey has and the sheet has not.
 */
const POINT_YARD: readonly Pt[] = [[-266.5, 2121], [-265.5, 2098], [-200, 2097], [-150, 2097], [-150, 2146], [-190, 2160], [-222, 2181], [-249, 2130]];
const POINT_YARD_ODN = 3.4;

/**
 * The bridge that carries the way in over the railway (the sheet: from (-46, 1937) to (0, 1915)), from its east end (on
 * the bank, where the track from Bridge Road comes down) to its west: the abutments' faces `from` and `to` metres along,
 * 5 m either side of the running line's middle, and the deck's level (m ODN) at the ends and over the span. The railway
 * is in a shallow cutting here, its rails some 13 m up; the span clears them by 4.2 m. Place E; levels and make A.
 */
export const NOSS_BRIDGE = { east: [-20.5, 1923.6] as [number, number], west: [-46.2, 1937.1] as [number, number], from: 9.9, to: 19.9, width: 4.4, eastTop: 18.2, deck: 17.9, westTop: 16.9, thick: 0.5 } as const;
/** The bank thrown up under the track west of the bridge, down to the hillside (e, n, level): 4.2 m each way, then 1 in 1.5. */
export const NOSS_RAMP: readonly (readonly [number, number, number])[] = [[-44.5, 1936.2, 17], [-46.2, 1937.1, 16.9], [-52, 1948, 15], [-58.2, 1956.4, 12.7], [-63, 1967, 10.4]];
function rampAt(e: number, n: number): number {
  let best = -Infinity;
  for (let k = 1; k < NOSS_RAMP.length; k++) {
    const [ae, an, ah] = NOSS_RAMP[k - 1]!;
    const [be, bn, bh] = NOSS_RAMP[k]!;
    const f = Math.max(0, Math.min(1, ((e - ae) * (be - ae) + (n - an) * (bn - an)) / ((be - ae) ** 2 + (bn - an) ** 2)));
    const d = Math.hypot(e - ae - (be - ae) * f, n - an - (bn - an) * f);
    best = Math.max(best, ah + (bh - ah) * f - Math.max(0, d - 4.2) / 1.5);
  }
  return best;
}

function inRing(r: readonly Pt[], e: number, n: number): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ei, ni] = r[i]!;
    const [ej, nj] = r[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) c = !c;
  }
  return c;
}

/** How far (e, n) is from a line (m). */
function toLine(line: readonly Pt[], e: number, n: number): number {
  let best = Infinity;
  for (let k = 1; k < line.length; k++) {
    const [ae, an] = line[k - 1]!;
    const [be, bn] = line[k]!;
    const l2 = (be - ae) ** 2 + (bn - an) ** 2;
    const f = Math.max(0, Math.min(1, ((e - ae) * (be - ae) + (n - an) * (bn - an)) / l2));
    best = Math.min(best, Math.hypot(e - ae - (be - ae) * f, n - an - (bn - an) * f));
  }
  return best;
}

/** How wide the level strip behind each wall's face is, and how far the yard then takes to come back to its own level (m). */
const QUAY_LEVEL_M = 7;
const QUAY_EASE_M = 6;

/** The ground of 1967 at (e, n), given the survey's there (m ODN); the same back where the sheet says nothing else. */
export function nossGroundAt(e: number, n: number, was: number): number {
  if (!nossShoreBox(e, n)) return was;
  let h = was;
  if (inRing(RIVER, e, n)) h = Math.min(h, -0.5 - 0.03 * toLine(NOSS_QUAY.line, e, n));
  else if (inRing(NORTH_WEST, e, n)) h = Math.min(h, -0.3 - 0.03 * toLine(NOSS_NORTH_WALL.line, e, n));
  else if (inRing(CREEK, e, n)) h = Math.min(h, Math.max(0.55 - 0.007 * (n - 2080), 2.4 - 0.4 * toLine(CREEK_BANK, e, n)));
  else {
    if (inRing(BAY, e, n)) h = Math.max(h, Math.min(3, 1.4 + 0.4 * toLine(BAY_SHORE, e, n)));
    if (inRing(POINT_YARD, e, n)) h = Math.max(h, POINT_YARD_ODN);
    // Behind each wall a strip level with its coping, whichever side of it the survey is on, and the yard eased back to
    // its own. (Behind only: the rings above are the walls' river sides, and past a wall's end there is no strip.)
    for (const w of [NOSS_QUAY, NOSS_NORTH_WALL]) {
      const d = behind(w.line, e, n);
      if (d >= QUAY_LEVEL_M + QUAY_EASE_M) continue;
      const k = Math.max(0, Math.min(1, (d - QUAY_LEVEL_M) / QUAY_EASE_M));
      h = w.top + (h - w.top) * k;
    }
  }
  if (e > -75 && e < -36 && n > 1926 && n < 1980) h = Math.max(h, rampAt(e, n));
  // The berth's cut: the ground kept under its groundway, and under the water beyond.
  const [s, c] = berthOf(e, n);
  if (s > -1 && s < NOSS_BERTH.toe + 2 && Math.abs(c) < NOSS_BERTH.width / 2 + 3) h = Math.min(h, berthTop(Math.max(0, s)) - 0.35);
  // And the hard it is built out on. Past the walls' ends the mud lay two to six metres under the groundway, which stood
  // out over the tide like a springboard: the ground is brought up under it to a metre outside each edge, and falls from
  // there, and from the toe, as a pitched bank.
  if (s > BERTH_HARD_FROM && s < NOSS_BERTH.toe + 14) {
    const out = Math.max(0, Math.abs(c) - NOSS_BERTH.width / 2 - 1) + Math.max(0, s - NOSS_BERTH.toe);
    h = Math.max(h, berthTop(Math.min(s, NOSS_BERTH.toe)) - 0.35 - out / BERTH_BANK);
  }
  return h;
}

/** How far (e, n) is behind a wall's face (m, on the land: the left of its line), or Infinity past its ends. */
function behind(line: readonly Pt[], e: number, n: number): number {
  let best = Infinity;
  for (let k = 1; k < line.length; k++) {
    const [ae, an] = line[k - 1]!;
    const [be, bn] = line[k]!;
    const l = Math.hypot(be - ae, bn - an);
    const s = ((e - ae) * (be - ae) + (n - an) * (bn - an)) / l;
    const left = ((be - ae) * (n - an) - (bn - an) * (e - ae)) / l;
    if (s < -2 || s > l + 2 || left < -2) continue;
    best = Math.min(best, Math.max(0, left));
  }
  return best;
}

/**
 * The features whose buildings are given hardstandings (src/app/pads.ts), without Noss's: the buildings the data has there
 * are the marina's of today, and their pads went into the 8 m ground after 1967's shore was laid in it. One stood a
 * hardstanding in the mud beside the berth, where the river then read its bed as dry land and was not drawn (a dark
 * hole with hard sides at the slip's foot), and one stood in the middle of Noss Creek.
 */
export function withoutNossPads<T extends { buildings: { r: readonly (readonly [number, number])[] }[] }>(f: T): T {
  const buildings = f.buildings.filter((b) => {
    const e = b.r.reduce((s, p) => s + p[0], 0) / Math.max(1, b.r.length);
    const n = b.r.reduce((s, p) => s + p[1], 0) / Math.max(1, b.r.length);
    return !nossShoreBox(e, n);
  });
  return { ...f, buildings };
}

/** Lays the shore of 1967 into a grid of ground (in place). */
export function layNossShore(grid: Grid & { values: Float32Array }): void {
  const at = (v: number, o: number) => Math.round((v - o) / grid.cell - 0.5);
  for (let j = Math.max(0, at(1850, grid.n0)); j <= Math.min(grid.ny - 1, at(2200, grid.n0)); j++) {
    const n = grid.n0 + (j + 0.5) * grid.cell;
    for (let i = Math.max(0, at(-300, grid.e0)); i <= Math.min(grid.nx - 1, at(-15, grid.e0)); i++) {
      const k = j * grid.nx + i;
      const e = grid.e0 + (i + 0.5) * grid.cell;
      // (Not beside the branch, whose levels are read from this grid: the patch has the way in's bank there.)
      if (e > -100 && nearestOn(NOSS_TRACK, e, n).d < 12) continue;
      grid.values[k] = nossGroundAt(e, n, grid.values[k]!);
    }
  }
}

/** Noss's own patch of 4 m ground: its grid, the ground on it, and the ground as drawn (snapped to the quay's face). */
export interface NossPatch {
  spec: Grid;
  values: Float32Array;
  snap: Map<number, [number, number, number?]>;
  /** The ground (m ODN) by the patch, or undefined off it. */
  at(e: number, n: number): number | undefined;
  drawnAt(e: number, n: number): number | undefined;
  /**
   * No turf over a lane between the patch's points: its drawn points lowered by the least that clears each lane's top
   * (what RoadNetwork.clearStrips does on the towns' grid), given the lanes' lines and their tops as drawn.
   */
  clearLanes(lines: readonly { l: readonly (readonly number[])[] }[], topAt: (e: number, n: number) => number | undefined): void;
}
/**
 * The branch's centre line past the bridge, as the data has it (src/sim/env/railway.ts), a point every 16 m. The ground
 * is DRAWN down to it for TRACK_DRAWN_M either side (the hill's side lay over the near rail, under the bridge above all);
 * under the track itself `at` gives the survey's own 8 m ground, which its levels were read from, so no rail moves.
 */
export const NOSS_TRACK: readonly Pt[] = [[-87.6, 1844.9], [-78.8, 1858.3], [-70.1, 1871.7], [-61.3, 1885.1], [-52.6, 1898.5], [-44.2, 1912.1], [-36.3, 1926], [-28.3, 1939.9], [-20.4, 1953.8], [-12.4, 1967.7], [-4.8, 1981.7], [-1.4, 1997.3], [2, 2013], [5.4, 2028.6], [7.7, 2044.4], [8.5, 2060.3], [9, 2076.3], [8.6, 2092.3], [7.4, 2108.2], [3.1, 2123.6], [-1.2, 2139.1], [-6.6, 2154.1], [-11.9, 2169.2], [-17.2, 2184.3], [-23.1, 2199.2], [-30.1, 2213.5], [-37.7, 2227.6]];
const TRACK_DRAWN_M = 6;
const TRACK_UNDER_M = 0.15;
const LANE_UNDER_M = 0.03;

export const NOSS_PATCH: Grid = { e0: -312, n0: 1840, cell: 4, nx: 78, ny: 93 };

/** The point of a line nearest (e, n), and how far off it is. */
function nearestOn(line: readonly Pt[], e: number, n: number): { e: number; n: number; d: number } {
  let best = { e, n, d: Infinity };
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1]!, line[k]!];
    const [de, dn] = [b[0] - a[0], b[1] - a[1]];
    const f = Math.max(0, Math.min(1, ((e - a[0]) * de + (n - a[1]) * dn) / (de * de + dn * dn)));
    const [pe, pn] = [a[0] + de * f, a[1] + dn * f];
    const d = Math.hypot(e - pe, n - pn);
    if (d < best.d) best = { e: pe, n: pn, d };
  }
  return best;
}

/** The patch over the ground given (the 8 m grid's, with the shore already laid in it). */
export function nossPatch(base: (e: number, n: number) => number): NossPatch {
  const s = NOSS_PATCH;
  const values = new Float32Array(s.nx * s.ny);
  for (let j = 0; j < s.ny; j++) {
    for (let i = 0; i < s.nx; i++) {
      const e = s.e0 + (i + 0.5) * s.cell;
      const n = s.n0 + (j + 0.5) * s.cell;
      values[j * s.nx + i] = nossGroundAt(e, n, base(e, n));
    }
  }
  const snap = snapToWalls(s, values, [], [NOSS_QUAY, NOSS_NORTH_WALL].map((w) => ({ line: w.line, top: w.top })));
  const patched = (e: number, n: number): number => {
    const x = Math.max(0, Math.min(s.nx - 1.001, (e - s.e0) / s.cell - 0.5));
    const y = Math.max(0, Math.min(s.ny - 1.001, (n - s.n0) / s.cell - 0.5));
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const k = j * s.nx + i;
    return (values[k]! * (1 - fx) + values[k + 1]! * fx) * (1 - fy) + (values[k + s.nx]! * (1 - fx) + values[k + s.nx + 1]! * fx) * fy;
  };
  const at = (e: number, n: number): number => {
    const { d } = e > -100 ? nearestOn(NOSS_TRACK, e, n) : { d: Infinity };
    if (d >= TRACK_DRAWN_M) return patched(e, n);
    const f = Math.max(0, d / TRACK_DRAWN_M - 0.5) * 2;
    return base(e, n) * (1 - f) + patched(e, n) * f;
  };
  for (let k = 0; k < values.length; k++) {
    const [e, n] = [s.e0 + ((k % s.nx) + 0.5) * s.cell, s.n0 + (Math.floor(k / s.nx) + 0.5) * s.cell];
    const c = nearestOn(NOSS_TRACK, e, n);
    if (c.d > TRACK_DRAWN_M || snap.has(k)) continue;
    const cap = at(c.e, c.n) - TRACK_UNDER_M;
    if (values[k]! > cap) snap.set(k, [e, n, cap]);
  }
  const drawn = drawnGround(s, (i, j) => values[Math.max(0, Math.min(j, s.ny - 1)) * s.nx + Math.max(0, Math.min(i, s.nx - 1))]!, snap);
  const on = (e: number, n: number) => e >= s.e0 + s.cell / 2 && n >= s.n0 + s.cell / 2 && e < s.e0 + (s.nx - 0.5) * s.cell && n < s.n0 + (s.ny - 0.5) * s.cell;
  return {
    spec: s,
    values,
    snap,
    at: (e, n) => (on(e, n) ? at(e, n) : undefined),
    drawnAt: (e, n) => (on(e, n) ? drawn(e, n) : undefined),
    clearLanes: (lines, topAt) => {
      const drawnZ = (k: number) => snap.get(k)?.[2] ?? values[k]!;
      const clear = (e: number, n: number) => {
        const top = on(e, n) ? topAt(e, n) : undefined;
        if (top === undefined) return;
        const x = (e - s.e0) / s.cell - 0.5;
        const y = (n - s.n0) / s.cell - 0.5;
        const [i, j] = [Math.floor(x), Math.floor(y)];
        const [fx, fy] = [x - i, y - j];
        const v = j * s.nx + i;
        const c: [number, number][] = fx + fy <= 1 ? [[v, 1 - fx - fy], [v + 1, fx], [v + s.nx, fy]] : [[v + 1, 1 - fy], [v + s.nx + 1, fx + fy - 1], [v + s.nx, 1 - fx]];
        const over = c.reduce((h, [k, w]) => h + drawnZ(k) * w, 0) - (top - LANE_UNDER_M);
        if (over <= 0) return;
        const sum = c.reduce((h, [, w]) => h + w * w, 0);
        for (const [k, w] of c) {
          const m = snap.get(k);
          const [ke, kn] = [s.e0 + ((k % s.nx) + 0.5) * s.cell, s.n0 + (Math.floor(k / s.nx) + 0.5) * s.cell];
          if (m && (m[0] !== ke || m[1] !== kn)) continue; // drawn up to a wall: left there
          snap.set(k, [ke, kn, drawnZ(k) - (over * w) / sum]);
        }
      };
      for (const { l } of lines) {
        for (let q = 1; q < l.length; q++) {
          const [ae, an] = [l[q - 1]![0]!, l[q - 1]![1]!];
          const [be, bn] = [l[q]![0]!, l[q]![1]!];
          if (Math.max(ae, be) < s.e0 || Math.min(ae, be) > s.e0 + s.nx * s.cell || Math.max(an, bn) < s.n0 || Math.min(an, bn) > s.n0 + s.ny * s.cell) continue;
          const len = Math.hypot(be - ae, bn - an);
          const [ue, un] = [(be - ae) / len, (bn - an) / len];
          for (let d = 0; d <= len; d += 0.6) for (let o = -3; o <= 3; o += 0.5) clear(ae + ue * d - un * o, an + un * d + ue * o);
        }
      }
    },
  };
}

/**
 * The berth's own shore, between the two walls' ends: down the ways' north side and across them where a spring tide
 * stands, and the river off it. Today's mask has the marina's made ground here, a few metres from its own shore, and the
 * rings on either side begin twenty metres into the water: the river was drawn in a wall's shade over the ways' foot and no
 * further, a dark wedge with hard sides.
 */
const BERTH_SHORE: readonly Pt[] = [NOSS_NORTH_WALL.line[NOSS_NORTH_WALL.line.length - 1]!, berthAt(57, 7), berthAt(57, -7), NOSS_QUAY.line[0]!];
const BERTH_WATER: readonly Pt[] = [...BERTH_SHORE, [-300, 2121], [-300, 2160], [-262, 2140]];

/** The tide's mask (src/gull/game/tideMask.ts) is today's shoreline too: how much of it the sheet's shore opens. */
const TIDAL: readonly { ring: readonly Pt[]; edge: readonly Pt[] }[] = [
  { ring: RIVER, edge: NOSS_QUAY.line },
  { ring: NORTH_WEST, edge: NOSS_NORTH_WALL.line },
  { ring: CREEK, edge: CREEK_BANK },
  { ring: BERTH_WATER, edge: BERTH_SHORE },
];

/** The mask's grey level at (e, n) with 1967's tidal water at Noss in it: (v − 128) / 2 is metres into the water. */
export function nossTideGrey(e: number, n: number, grey: number): number {
  if (!nossShoreBox(e, n)) return grey;
  for (const t of TIDAL) if (inRing(t.ring, e, n)) return Math.max(grey, 128 + 2 * Math.min(20, toLine(t.edge, e, n)));
  return grey;
}

/** The mask's cells at Noss (index into its rows, north to south; e, n of the middle). */
export function nossMaskCells(spec: Grid): { k: number; e: number; n: number }[] {
  const out: { k: number; e: number; n: number }[] = [];
  for (let j = 0; j < spec.ny; j++) {
    const n = spec.n0 + (spec.ny - 1 - j + 0.5) * spec.cell;
    if (n < 1850 || n > 2200) continue;
    for (let i = 0; i < spec.nx; i++) {
      const e = spec.e0 + (i + 0.5) * spec.cell;
      if (nossShoreBox(e, n)) out.push({ k: j * spec.nx + i, e, n });
    }
  }
  return out;
}
