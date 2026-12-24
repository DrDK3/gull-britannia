/**
 * Gull Britannia (kingswear3): the railway's formation beside Kingswear's island platform, as the picture and the
 * physics stand on it. Pure: no three.js, no DOM.
 *
 * Platform 2's road (the island's east face: on the 1961 diagram, lifted after 1968, relaid 1976) runs at the foot of
 * the retaining wall under Fore Street. The towns' 4 m ground grid smears that wall across the road, and Fore Street's
 * carved corridor (src/render/roads.ts carve) laid the street's level to within a metre of the track, so the road's
 * ground climbed from 4 m to 7.5 m ODN beside the platform and its track was drawn running up the bank, with the
 * island's east face buried. The cut is made after the roads' (src/render/dart.ts; tests/fabric/realData.ts). Here the grid is cut back to the formation (the level of the station's other roads, 3.7 to
 * 4.2 m ODN, E) for a strip each side of the road, and the wall that held the bank is drawn by
 * src/render/landmarks67/kingswear.ts from `retainingWall` (masonry, solid).
 *
 * Positions: metres east and north of the Royal Dart Yacht Club; heights m ODN.
 */
import { kingswearTrackPlan, type MapLine } from './kingswearTrack';
import type { Pt } from './plan';

/** The formation's level (m ODN): the station's other roads lie at 3.7 to 4.2 (E). */
export const FORMATION_ODN = 4.1;
/** The cut: from this far west of platform 2's road (under the platform) to this far east of it (m). */
const CUT = { west: 5, east: 7.5 } as const;
/** Only the station's length, where the bank stands over the road (n below this). */
export const N_MAX = 190;
/**
 * The wall's face east of the road's centre line (m), its thickness back into the bank (m), and how much further back
 * a fill under the street's edge runs (m): the 4 m grid ramps down to the cut over about one cell behind it, and the
 * fill holds the pavement up over that ramp (its top a little under the street's).
 */
export const WALL = { face: 3.3, back: 4.2, fill: 4.4 } as const;

/**
 * How far along platform 2's road (m) the bank stands over the back siding: beyond it the ground falls away to the yard
 * (the towns' grid: under 7 m ODN 8 m east of the road from about 152 m), the siding lies on it, and the wall ends.
 */
const BANK_END = 152;
/** The trains' envelope: nothing solid within this of a road's centre line (m; reports/agents/trains.md), with 0.1 spare. */
const ENVELOPE = 2.6;

/**
 * How far the wall and the cut stand back from their places beside platform 2's road (m), `s` m along it: the back
 * siding (kingswear2's plan, `back-siding`) leaves platform 2's road at about 99 m and draws away east under the bank,
 * so from there the wall keeps the trains' envelope from the siding instead. A table every half metre.
 */
function shiftAlong(lines: readonly MapLine[], road: readonly Pt[]): (s: number) => number {
  const back = kingswearTrackPlan(lines).roads.find((x) => x.id === 'back-siding');
  if (!back) return () => 0;
  const samples: { s: number; d: number }[] = [];
  const L = lineLength(back.line);
  for (let u = 0; u <= L; u += 0.5) {
    const p = pointAt(back.line, u);
    const a = along(road, p.e, p.n);
    if (!a.end) samples.push(a);
  }
  return (s: number) => {
    if (s > BANK_END) return 0;
    let m = 0;
    for (const x of samples) if (Math.abs(x.s - s) <= 1.5) m = Math.max(m, x.d + ENVELOPE - WALL.face);
    return m;
  };
}

/** Platform 2's road as far as the station runs (the map's line). */
export function platform2Road(lines: readonly MapLine[]): Pt[] | undefined {
  const r = kingswearTrackPlan(lines).roads.find((x) => x.id === 'platform-2');
  if (!r) return undefined;
  const out: Pt[] = [];
  for (const p of r.line) {
    out.push(p);
    if (p[1] > N_MAX) break;
  }
  return out.length > 1 ? out : undefined;
}

/** The distance along a line to the point nearest (e, n), and the offset from it (positive to the right, going along). */
export function along(line: readonly Pt[], e: number, n: number): { s: number; d: number; end: boolean } {
  let best = { s: 0, d: Infinity, abs: Infinity, end: false };
  let s0 = 0;
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const de = be - ae;
    const dn = bn - an;
    const L = Math.hypot(de, dn) || 1;
    const t = ((e - ae) * de + (n - an) * dn) / (L * L);
    const tt = Math.max(0, Math.min(1, t));
    const pe = ae + de * tt;
    const pn = an + dn * tt;
    const abs = Math.hypot(e - pe, n - pn);
    if (abs < best.abs) {
      // Right of the way along: (dn, -de).
      const side = (e - pe) * dn - (n - pn) * de >= 0 ? 1 : -1;
      best = { s: s0 + tt * L, d: side * abs, abs, end: (i === 1 && t < 0) || (i === line.length - 1 && t > 1) };
    }
    s0 += L;
  }
  return { s: best.s, d: best.d, end: best.end };
}

/** A point `d` m to the right of the line at `s` m along it, and the line's unit direction there. */
export function pointAt(line: readonly Pt[], s: number, d = 0): { e: number; n: number; ue: number; un: number } {
  let s0 = 0;
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const L = Math.hypot(be - ae, bn - an) || 1;
    if (s <= s0 + L || i === line.length - 1) {
      const t = (s - s0) / L;
      const ue = (be - ae) / L;
      const un = (bn - an) / L;
      return { e: ae + (be - ae) * t + un * d, n: an + (bn - an) * t - ue * d, ue, un };
    }
    s0 += L;
  }
  return { e: line[0]![0], n: line[0]![1], ue: 0, un: 1 };
}

export function lineLength(line: readonly Pt[]): number {
  let L = 0;
  for (let i = 1; i < line.length; i++) L += Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]);
  return L;
}

/**
 * (ground10, B-13) The corner at the foot of Fore Street, between the house at the top of the Square and Church Hill,
 * which goes up beside Fore Street and 3 m over it. The four points of the 4 m grid there took Church Hill's level or
 * half of it, so the ground came up through Fore Street's pavement in shards and lay behind it as a black bank of turf.
 * They are brought down to the pavement (m ODN); Church Hill's own wall, which is drawn down to the ground, shows whole.
 */
export const FORE_STREET_CORNER: readonly { at: Pt; to: number }[] = [
  { at: [46, 54], to: 6.7 }, // (under the house's own corner: from here up the ground ran down over the pavement)
  { at: [46, 58], to: 6.45 },
  { at: [50, 58], to: 6.9 },
  { at: [50, 62], to: 6.85 },
];

/**
 * Cut the towns' grid (in place) down to the formation along platform 2's road, and the corner at the foot of Fore
 * Street to its pavement (FORE_STREET_CORNER). Returns how many cells were lowered.
 * Called after the roads are carved, by the renderer (the picture, and so the collision's bake) and the tests' real
 * town.
 */
export function layKingswearFormation(grid: { e0: number; n0: number; cell: number; nx: number; ny: number; values: Float32Array }, lines: readonly MapLine[]): number {
  const road = platform2Road(lines);
  if (!road) return 0;
  const es = road.map((p) => p[0]);
  const ns = road.map((p) => p[1]);
  const shift = shiftAlong(lines, road);
  const pad = CUT.east + 12 + grid.cell;
  const i0 = Math.max(0, Math.floor((Math.min(...es) - pad - grid.e0) / grid.cell));
  const i1 = Math.min(grid.nx - 1, Math.ceil((Math.max(...es) + pad - grid.e0) / grid.cell));
  const j0 = Math.max(0, Math.floor((Math.min(...ns) - pad - grid.n0) / grid.cell));
  const j1 = Math.min(grid.ny - 1, Math.ceil((Math.max(...ns) + pad - grid.n0) / grid.cell));
  let lowered = 0;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const e = grid.e0 + (i + 0.5) * grid.cell;
      const n = grid.n0 + (j + 0.5) * grid.cell;
      const a = along(road, e, n);
      if (a.end || a.d < -CUT.west || a.d > CUT.east + shift(a.s)) continue;
      const k = j * grid.nx + i;
      if (grid.values[k]! > FORMATION_ODN) {
        grid.values[k] = FORMATION_ODN;
        lowered++;
      }
    }
  }
  for (const c of FORE_STREET_CORNER) {
    const i = Math.floor((c.at[0] - grid.e0) / grid.cell);
    const j = Math.floor((c.at[1] - grid.n0) / grid.cell);
    if (i < 0 || j < 0 || i >= grid.nx || j >= grid.ny || grid.values[j * grid.nx + i]! <= Math.fround(c.to)) continue;
    grid.values[j * grid.nx + i] = c.to;
    lowered++;
  }
  return lowered;
}

/** A piece of the retaining wall, 2 m of platform 2's road long. */
export interface WallPiece {
  /** The face's two ends, and the back's. */
  a: Pt;
  b: Pt;
  ab: Pt;
  bb: Pt;
  /** The top at the piece's middle (m ODN), and at its two ends: one line with the pieces before and after it. */
  top: number;
  rake: [number, number];
  /** Metres along platform 2's road, and whether the wall begins or ends with this piece. */
  s: number;
  first: boolean;
  last: boolean;
  /** The piece's ends `d` m right of the road's line, stood back behind the back siding where it runs under the bank. */
  at: (d: number) => [Pt, Pt];
}

/** The wall's top is one raking line: the bank's level taken over this far each way (m), a nearer reading counting more. */
const RAKE_REACH = 5;

/**
 * The heights of a run's joints (one more than its pieces) from each piece's own level: smoothed over RAKE_REACH, and
 * nowhere under the pavement beside the wall (`floor`, undefined where none is drawn).
 */
export function rakeOf(tops: readonly number[], floor: (joint: number) => number | undefined): number[] {
  const n = tops.length;
  const raw = Array.from({ length: n + 1 }, (_, j) => {
    // At the run's two ends the line goes on at the slope it had.
    if (j === 0) return tops[0]! * 1.5 - (tops[1] ?? tops[0]!) * 0.5;
    if (j === n) return tops[n - 1]! * 1.5 - (tops[n - 2] ?? tops[n - 1]!) * 0.5;
    return (tops[j - 1]! + tops[j]!) / 2;
  });
  const need = raw.map((h, j) => Math.max(h, floor(j) ?? -Infinity));
  const out = need.map((_, j) => {
    // As many joints each way as both sides have, so that an end is not drawn towards its neighbours.
    const m = Math.min(Math.floor(RAKE_REACH / 2), j, n - j);
    let sum = 0;
    let w = 0;
    for (let k = -m; k <= m; k++) {
      const q = m + 1 - Math.abs(k);
      sum += q * need[j + k]!;
      w += q;
    }
    return sum / w;
  });
  return out.map((h, j) => Math.max(h, floor(j) ?? -Infinity));
}

/**
 * The retaining wall behind platform 2's road: pieces 2 m long along the road, each with its face, its back and its top
 * (the bank's own level behind the cut, read where the cut does not reach). Only where the bank stands over the formation
 * (by 1.2 m and more). (ground10, B-11) The tops of a run are one raking line (`rakeOf`), never under the pavement
 * beside the wall as drawn (`street`): each piece had its own level top, and the wall climbed Fore Street as a staircase.
 */
export function retainingWall(lines: readonly MapLine[], ground: (e: number, n: number) => number, street?: (e: number, n: number) => number | undefined): WallPiece[] {
  const road = platform2Road(lines);
  if (!road) return [];
  const L = lineLength(road);
  const out: WallPiece[] = [];
  const shift = shiftAlong(lines, road);
  const bank = (s: number) => {
    let h = -Infinity;
    for (const d of [CUT.east + shift(s) + 3.2, CUT.east + shift(s) + 4.4]) {
      const p = pointAt(road, s, d);
      h = Math.max(h, ground(p.e, p.n));
    }
    return h;
  };
  // The pavement's edge at `s`: the first street met going out from the wall's face.
  const pavement = (s: number): number | undefined => {
    for (let d = WALL.face + 0.6; street && d <= WALL.face + WALL.back + WALL.fill; d += 0.4) {
      const p = pointAt(road, s, d + shift(s));
      const h = street(p.e, p.n);
      if (h !== undefined) return h;
    }
    return undefined;
  };
  for (let s = 0; s + 2 <= Math.min(L, BANK_END); s += 2) {
    const top = Math.max(bank(s), bank(s + 2));
    if (top < FORMATION_ODN + 1.2) continue;
    const h0 = shift(s);
    const h1 = shift(s + 2);
    const at = (d: number): [Pt, Pt] => {
      const p = pointAt(road, s, d + h0);
      const q = pointAt(road, s + 2, d + h1);
      return [[p.e, p.n], [q.e, q.n]];
    };
    const [a, b] = at(WALL.face);
    const [ab, bb] = at(WALL.face + WALL.back);
    out.push({ a, b, ab, bb, top: top + 0.15, rake: [top + 0.15, top + 0.15], s, first: out[out.length - 1]?.s !== s - 2, last: true, at });
    if (out.length > 1 && !out[out.length - 1]!.first) out[out.length - 2]!.last = false;
  }
  for (let i = 0; i < out.length; ) {
    let j = i;
    while (!out[j]!.last) j++;
    const run = out.slice(i, j + 1);
    const line = rakeOf(run.map((w) => w.top), (k) => pavement(run[0]!.s + 2 * k));
    run.forEach((w, k) => {
      w.rake = [line[k]!, line[k + 1]!];
      w.top = (line[k]! + line[k + 1]!) / 2;
    });
    i = j + 1;
  }
  return out;
}
