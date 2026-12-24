/**
 * Gull Britannia: what the town's open ground was made of in June 1967 (docs/1967/ground.md), as a mask the terrain's
 * shader reads (src/render/ground67/paint.ts). Pure and deterministic: no three.js, no DOM.
 *
 * Four surfaces, one channel each (RGBA): tar and chippings (R), granite setts (G), pale stone or concrete, i.e. paving
 * flags on the level and a concrete slip on a slope (B), and loose ground, gravel or cinders (A). Each byte is a signed
 * distance (m) to the edge of that surface's region, negative inside: `byte = 128 + 32·d`, clamped to ±4 m. A signed
 * distance interpolates linearly between texels, so the shader can cut each edge where the distance crosses zero
 * with a line that follows the true outline to a fraction of a texel (no 2 m stair steps), and draw a kerb or a joint
 * along it. Regions are built from distances (to houses, quay walls, roads, hand-drawn outlines) and from smooth
 * fields (height, slope, the picture's greenness) by min (union) and max (intersection), which keep that property
 * along every edge except close to corners.
 *
 * What is painted where (a rule of thumb for a Devon harbour town in 1967, E; docs/1967/ground.md):
 *  - a strip of granite setts along the top of every quay wall (behind its coping);
 *  - tar and chippings over the level made ground behind the quays, and over the low, level old town by the river
 *    (all but the lawns), with a strip of paving flags along the house fronts there;
 *  - elsewhere in the towns, the yards within 4 m of a house (unless the picture shows a garden there): flags or tar
 *    by plot;
 *  - the hand-drawn places of ./areas.ts over all of that, in order (a later one wins);
 *  - last, a patch joined to no road, path, quay or hand-drawn place is grass again (grassLoosePatches).
 */

export type Pt = readonly [number, number];
export type Ring = readonly Pt[];

/** The surfaces, by channel. */
export type Surface = 'tar' | 'setts' | 'flags' | 'loose';
export const CHANNEL: Record<Surface, number> = { tar: 0, setts: 1, flags: 2, loose: 3 };

/** A hand-drawn place: a polygon, or a band of `width` m along a line. */
export interface GroundArea {
  id: string;
  surface: Surface;
  ring?: Ring;
  line?: readonly Pt[];
  width?: number;
  /** Painted below the tide as well (a slip); otherwise only above `AREA_ABOVE_ODN`. */
  wet?: boolean;
  /** What it was in 1967, and how sure (a note for docs/1967/ground.md). */
  was: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface MaskGrid {
  e0: number;
  n0: number;
  cell: number;
  nx: number;
  ny: number;
}

export interface GroundInput {
  grid: MaskGrid;
  /** Building footprints. */
  buildings: readonly Ring[];
  /** Quay walls: the line of the face (the land on its left), and its top (m ODN) where known. */
  quays: readonly { line: readonly Pt[]; top?: number }[];
  /** Roads (not footpaths): centre line and half the width over the pavements (m). */
  roads: readonly { l: readonly Pt[]; half: number }[];
  /** (ground10, B-10) Footpaths and steps: centre line and half the width (m), for what a yard is joined to. */
  paths?: readonly { l: readonly Pt[]; half: number }[];
  /** Mown lawns: never paved. */
  lawns: readonly Ring[];
  /** Ground (m ODN). */
  ground: (e: number, n: number) => number;
  /** How green the picture is here (0 … 1): 1 is a garden or a tree. */
  green: (e: number, n: number) => number;
  /** Boxes where the automatic rules apply (the two towns). */
  towns: readonly { eMin: number; eMax: number; nMin: number; nMax: number }[];
  /** Gull Britannia (the lead): the railway's lines, for the courses' field only: a yard's ground lies along its rails. */
  rails?: readonly (readonly Pt[])[];
  areas: readonly GroundArea[];
  /** (ground10) Told how many loose patches were grassed, and their cells (grassLoosePatches): for tests and reports. */
  loose?: (taken: { patches: number; cells: number }) => void;
}

/** Range of the stored distance (m). */
export const RANGE_M = 4;
/** Within this distance of a house, a yard (m). */
export const YARD_M = 4;
/** Setts along a quay wall's top, to this distance from its face (m; the coping covers the first 0.9 m). */
export const QUAY_SETTS_M = 2.2;
/** Behind a quay wall, ground up to about 1 in 3 is still paved (it falls to the coping or rises to a road). */
export const QUAY_SLOPE = 0.33;
/** The level made ground behind a quay wall, to this distance (m). */
export const QUAY_TAR_M = 16;
/** Behind a quay's face, the ground is drawn at its top this far in (m): one cell of the town's 4 m ground. */
export const QUAY_DRAWN_M = 4;
/** In front of a quay's face, this far out (m), no dry hand-drawn area is painted. */
export const QUAY_OUT_M = 8;
/** The low old town by the river, on the ground made from it: below this height (m ODN). */
export const LOW_TOWN_ODN = 8;
/** Above this (m ODN): not the foreshore. */
export const ABOVE_TIDE_ODN = 2.4;
/** A hand-drawn place is painted down to this (m ODN): its quay walls hide the bank below their tops. */
export const AREA_ABOVE_ODN = 1.0;
/** Paving flags along house fronts in the low town (m). */
export const FRONT_FLAGS_M = 2.2;
/** In the low town, ground within this far of a house or a road's edge is paved (m). */
export const LOW_NEAR_HOUSE_M = 6;
export const LOW_NEAR_ROAD_M = 4;
/** How far each distance is kept (m). */
const B_REACH = Math.max(YARD_M, LOW_NEAR_HOUSE_M) + 3;
const Q_REACH = QUAY_TAR_M + 3;
const R_REACH = LOW_NEAR_ROAD_M + 3;
/** Yards are flags or tar by plot, on this grid (m). */
export const PLOT_M = 12;

/** (ground10) A yard is joined to a road or a path whose edge is within this of it (m), and to a quay's face within the second. */
export const JOINED_M = 1;
export const JOINED_QUAY_M = 3;

/** Encode a signed distance (m) as a byte. */
export const encode = (d: number): number => Math.max(0, Math.min(255, Math.round(128 + d * 32)));
/** Decode a byte to a signed distance (m). */
export const decode = (b: number): number => (b - 128) / 32;

function segDist(e: number, n: number, ae: number, an: number, be: number, bn: number): number {
  const de = be - ae;
  const dn = bn - an;
  const l2 = de * de + dn * dn;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / l2)) : 0;
  return Math.hypot(e - ae - t * de, n - an - t * dn);
}

/** Signed distance to a polygon (negative inside, even-odd). */
export function ringSdf(ring: Ring, e: number, n: number): number {
  let d = Infinity;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ae, an] = ring[i]!;
    const [be, bn] = ring[j]!;
    d = Math.min(d, segDist(e, n, ae, an, be, bn));
    if (an > n !== bn > n && e < ((be - ae) * (n - an)) / (bn - an) + ae) inside = !inside;
  }
  return inside ? -d : d;
}

/** Signed distance to a band of width w along a line. */
export function bandSdf(line: readonly Pt[], w: number, e: number, n: number): number {
  let d = Infinity;
  for (let i = 1; i < line.length; i++) d = Math.min(d, segDist(e, n, line[i - 1]![0], line[i - 1]![1], line[i]![0], line[i]![1]));
  return d - w / 2;
}

export function areaSdf(a: GroundArea, e: number, n: number): number {
  if (a.ring) return ringSdf(a.ring, e, n);
  if (a.line) return bandSdf(a.line, a.width ?? 2, e, n);
  return Infinity;
}

function bounds(pts: readonly Pt[]): [number, number, number, number] {
  let e0 = Infinity;
  let n0 = Infinity;
  let e1 = -Infinity;
  let n1 = -Infinity;
  for (const [e, n] of pts) {
    e0 = Math.min(e0, e);
    n0 = Math.min(n0, n);
    e1 = Math.max(e1, e);
    n1 = Math.max(n1, n);
  }
  return [e0, n0, e1, n1];
}

/** A hash of an integer cell, 0 … 1. */
export function cellHash(i: number, j: number, k: number): number {
  let x = (i | 0) * 374761393 + (j | 0) * 668265263 + (k | 0) * 1442695041;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/**
 * For every cell of the grid within `reach` of a shape, lower `field` to the shape's distance there. `dist(e, n)` is
 * the distance to the shape (≤ 0 inside); the shape's box is `b`.
 */
function stamp(field: Float32Array, g: MaskGrid, b: [number, number, number, number], reach: number, dist: (e: number, n: number) => number): void {
  const i0 = Math.max(0, Math.floor((b[0] - reach - g.e0) / g.cell));
  const i1 = Math.min(g.nx - 1, Math.ceil((b[2] + reach - g.e0) / g.cell));
  const j0 = Math.max(0, Math.floor((b[1] - reach - g.n0) / g.cell));
  const j1 = Math.min(g.ny - 1, Math.ceil((b[3] + reach - g.n0) / g.cell));
  for (let j = j0; j <= j1; j++) {
    const n = g.n0 + (j + 0.5) * g.cell;
    for (let i = i0; i <= i1; i++) {
      const e = g.e0 + (i + 0.5) * g.cell;
      const k = j * g.nx + i;
      if (field[k]! <= -reach) continue;
      const d = dist(e, n);
      if (d < field[k]!) field[k] = d;
    }
  }
}

/**
 * (ground10, B-10) The yards' rule paints whatever ground lies level within 4 m of a house, so behind houses on a
 * slope it left puddles of flags and tar in the grass, with no way to them. A patch (cells of any surface, joined edge to
 * edge) none of which is `joined` (at a road, a path or a quay, or of a place drawn by hand) is grass again. In place;
 * returns the patches taken and their cells.
 */
export function grassLoosePatches(mask: Uint8Array, g: MaskGrid, joined: (k: number) => boolean): { patches: number; cells: number } {
  const N = g.nx * g.ny;
  const paved = (k: number) => mask[k * 4]! < 128 || mask[k * 4 + 1]! < 128 || mask[k * 4 + 2]! < 128 || mask[k * 4 + 3]! < 128;
  const seen = new Uint8Array(N);
  let patches = 0;
  let cells = 0;
  for (let k0 = 0; k0 < N; k0++) {
    if (seen[k0] || !paved(k0)) continue;
    const patch = [k0];
    let held = false;
    seen[k0] = 1;
    for (let q = 0; q < patch.length; q++) {
      const k = patch[q]!;
      held ||= joined(k);
      const i = k % g.nx;
      for (const m of [i > 0 ? k - 1 : -1, i < g.nx - 1 ? k + 1 : -1, k - g.nx, k + g.nx]) {
        if (m < 0 || m >= N || seen[m] || !paved(m)) continue;
        seen[m] = 1;
        patch.push(m);
      }
    }
    if (held) continue;
    patches++;
    cells += patch.length;
    // Just outside every surface, so that no edge runs between these cells and the grass about them.
    for (const k of patch) for (let c = 0; c < 4; c++) mask[k * 4 + c] = Math.max(mask[k * 4 + c]!, encode(0.5));
  }
  return { patches, cells };
}

/** The mask: RGBA bytes, rows south to north (row 0 at n0), cell centres at e0 + (i + 0.5)·cell. */
export function buildGroundMask(inp: GroundInput): Uint8Array {
  const g = inp.grid;
  const N = g.nx * g.ny;
  const R = RANGE_M;
  // Distances to houses (0 inside), quay faces and road edges, kept only near them.
  // Each field is needed only a few metres past the distance a rule cuts it at (the edge's line comes from the
  // values either side of it), and only in the towns.
  const inTowns = (b: [number, number, number, number], m: number) => inp.towns.some((t) => b[2] + m >= t.eMin && b[0] - m <= t.eMax && b[3] + m >= t.nMin && b[1] - m <= t.nMax);
  const dB = new Float32Array(N).fill(B_REACH);
  for (const r of inp.buildings) {
    if (r.length < 3) continue;
    const b = bounds(r);
    if (inTowns(b, B_REACH)) stamp(dB, g, b, B_REACH, (e, n) => Math.max(0, ringSdf(r, e, n)));
  }
  const dQ = new Float32Array(N).fill(Q_REACH);
  for (const q of inp.quays) {
    for (let s = 1; s < q.line.length; s++) {
      const a = q.line[s - 1]!;
      const b = q.line[s]!;
      stamp(dQ, g, bounds([a, b]), Q_REACH, (e, n) => segDist(e, n, a[0], a[1], b[0], b[1]));
    }
  }
  const dR = new Float32Array(N).fill(R_REACH);
  for (const r of inp.roads) {
    for (let s = 1; s < r.l.length; s++) {
      const a = r.l[s - 1]!;
      const b = r.l[s]!;
      const bb = bounds([a, b]);
      if (inTowns(bb, R_REACH + r.half)) stamp(dR, g, bb, R_REACH + r.half, (e, n) => segDist(e, n, a[0], a[1], b[0], b[1]) - r.half);
    }
  }
  const dP = new Float32Array(N).fill(JOINED_M * 2);
  for (const r of inp.paths ?? []) {
    for (let s = 1; s < r.l.length; s++) {
      const a = r.l[s - 1]!;
      const b = r.l[s]!;
      const bb = bounds([a, b]);
      if (inTowns(bb, 2 + r.half)) stamp(dP, g, bb, 2 * JOINED_M + r.half, (e, n) => segDist(e, n, a[0], a[1], b[0], b[1]) - r.half);
    }
  }
  /** Cells of a place drawn by hand: never a loose patch. */
  const hand = new Uint8Array(N);
  // Gull Britannia: (surfaces) behind a quay's face, within a 4 m cell of the town's ground, the ground is drawn at the
  // quay's top right up to the face (src/render/fabric/groundFit.ts), though the grid's heights fall to the bed there:
  // read it at the top, so the setts along the coping are laid to the wall and not left as the picture's colours.
  const qTop = new Float32Array(N).fill(-Infinity);
  // Gull Britannia: (surfaces) how far out from a quay's face a cell lies on the river's side (m; -Infinity elsewhere):
  // a hand-drawn quay that reaches past its wall is not painted on the foreshore below it.
  const qOut = new Float32Array(N).fill(-Infinity);
  for (const q of inp.quays) {
    for (let s = 1; s < q.line.length; s++) {
      const [ae, an] = q.line[s - 1]!;
      const [be, bn] = q.line[s]!;
      const len = Math.hypot(be - ae, bn - an);
      if (len < 1e-3) continue;
      const ue = (be - ae) / len;
      const un = (bn - an) / len;
      const M = QUAY_OUT_M;
      const i0 = Math.max(0, Math.floor((Math.min(ae, be) - M - g.e0) / g.cell));
      const i1 = Math.min(g.nx - 1, Math.ceil((Math.max(ae, be) + M - g.e0) / g.cell));
      const j0 = Math.max(0, Math.floor((Math.min(an, bn) - M - g.n0) / g.cell));
      const j1 = Math.min(g.ny - 1, Math.ceil((Math.max(an, bn) + M - g.n0) / g.cell));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const x = g.e0 + (i + 0.5) * g.cell - ae;
          const y = g.n0 + (j + 0.5) * g.cell - an;
          const along = x * ue + y * un;
          const left = -x * un + y * ue;
          if (along < 0 || along > len || left > 0 || left < -M) continue;
          const k = j * g.nx + i;
          if (-left > qOut[k]!) qOut[k] = -left;
        }
      }
    }
  }
  for (const q of inp.quays) {
    if (q.top === undefined) continue;
    for (let s = 1; s < q.line.length; s++) {
      const [ae, an] = q.line[s - 1]!;
      const [be, bn] = q.line[s]!;
      const len = Math.hypot(be - ae, bn - an);
      if (len < 1e-3) continue;
      const ue = (be - ae) / len;
      const un = (bn - an) / len;
      const top = q.top;
      const i0 = Math.max(0, Math.floor((Math.min(ae, be) - QUAY_DRAWN_M - g.e0) / g.cell));
      const i1 = Math.min(g.nx - 1, Math.ceil((Math.max(ae, be) + QUAY_DRAWN_M - g.e0) / g.cell));
      const j0 = Math.max(0, Math.floor((Math.min(an, bn) - QUAY_DRAWN_M - g.n0) / g.cell));
      const j1 = Math.min(g.ny - 1, Math.ceil((Math.max(an, bn) + QUAY_DRAWN_M - g.n0) / g.cell));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const x = g.e0 + (i + 0.5) * g.cell - ae;
          const y = g.n0 + (j + 0.5) * g.cell - an;
          const along = x * ue + y * un;
          const left = -x * un + y * ue;
          if (along < -0.5 || along > len + 0.5 || left <= 0 || left > QUAY_DRAWN_M) continue;
          const k = j * g.nx + i;
          if (top > qTop[k]!) qTop[k] = top;
        }
      }
    }
  }
  // The ground at every cell centre in the towns (NaN elsewhere): the slope comes from the neighbours.
  const H = new Float32Array(N).fill(NaN);
  const auto = new Uint8Array(N);
  for (let j = 0; j < g.ny; j++) {
    const n = g.n0 + (j + 0.5) * g.cell;
    for (let i = 0; i < g.nx; i++) {
      const e = g.e0 + (i + 0.5) * g.cell;
      if (inp.towns.some((t) => e >= t.eMin && e <= t.eMax && n >= t.nMin && n <= t.nMax)) {
        auto[j * g.nx + i] = 1;
        H[j * g.nx + i] = Math.max(inp.ground(e, n), qTop[j * g.nx + i]!);
      }
    }
  }
  const hAt = (i: number, j: number, h: number) => {
    const v = H[Math.max(0, Math.min(g.ny - 1, j)) * g.nx + Math.max(0, Math.min(g.nx - 1, i))]!;
    // A neighbour below the tide (over a quay wall's edge) says nothing about the slope of the quay's top.
    return Number.isNaN(v) || v < ABOVE_TIDE_ODN ? h : v;
  };
  const lawnBoxes = inp.lawns.map((l) => bounds(l));
  const out = new Uint8Array(N * 4);
  const s = [0, 0, 0, 0];
  const areaBoxes = inp.areas.map((a) => {
    const b = bounds(a.ring ?? a.line ?? []);
    const m = (a.line ? (a.width ?? 2) / 2 : 0) + R;
    return [b[0] - m, b[1] - m, b[2] + m, b[3] + m] as const;
  });
  for (let j = 0; j < g.ny; j++) {
    const n = g.n0 + (j + 0.5) * g.cell;
    for (let i = 0; i < g.nx; i++) {
      const e = g.e0 + (i + 0.5) * g.cell;
      const k = j * g.nx + i;
      s[0] = s[1] = s[2] = s[3] = R;
      let hk = H[k]!;
      if (auto[k]) {
        const h = hk;
        const above = (ABOVE_TIDE_ODN - h) * 4;
        if (above < R) {
          // Slope from the neighbouring cells; level means under about 1 in 8.
          const gr = Math.hypot(hAt(i + 1, j, h) - hAt(i - 1, j, h), hAt(i, j + 1, h) - hAt(i, j - 1, h)) / (4 * g.cell);
          const level = (gr - 0.13) * 25;
          let lawn = -R;
          for (let q = 0; q < inp.lawns.length; q++) {
            const b = lawnBoxes[q]!;
            if (e > b[0] - R && e < b[2] + R && n > b[1] - R && n < b[3] + R) lawn = Math.max(lawn, -ringSdf(inp.lawns[q]!, e, n));
          }
          const base = Math.max(above, level, lawn);
          if (Math.max(above, lawn) < R) {
            const setts = Math.max(above, (gr - QUAY_SLOPE) * 25, lawn, dQ[k]! - QUAY_SETTS_M);
            // Behind a quay wall the made ground may fall a little to the coping (or to a raised road): paved too.
            const quayBase = Math.max(above, (gr - QUAY_SLOPE) * 25, lawn);
            const quay = Math.max(quayBase, dQ[k]! - QUAY_TAR_M);
            const low = Math.max(base, (h - LOW_TOWN_ODN) * 3, Math.min(dB[k]! - LOW_NEAR_HOUSE_M, dR[k]! - LOW_NEAR_ROAD_M));
            const town = Math.min(quay, low);
            const front = Math.max(town, dB[k]! - FRONT_FLAGS_M);
            // Yards elsewhere: not where the picture shows a garden; flags or tar by plot.
            const yard = Math.max(base, dB[k]! - YARD_M, (inp.green(e, n) - 0.5) * 8);
            const flagPlot = cellHash(Math.floor(e / PLOT_M), Math.floor(n / PLOT_M), 7) < 0.45;
            const yardFlags = Math.max(yard, flagPlot ? -1 : 1);
            const yardTar = Math.max(yard, flagPlot ? 1 : -1);
            s[1] = setts;
            s[2] = Math.max(Math.min(front, yardFlags), -setts);
            s[0] = Math.max(Math.min(town, yardTar), -s[2], -setts);
          }
        }
      }
      // The hand-drawn places, in order: each takes its ground from whatever lay there.
      for (let q = 0; q < inp.areas.length; q++) {
        const b = areaBoxes[q]!;
        if (e < b[0] || e > b[2] || n < b[1] || n > b[3]) continue;
        const a = inp.areas[q]!;
        let d = areaSdf(a, e, n);
        if (d >= R) continue;
        if (!a.wet) {
          if (Number.isNaN(hk)) hk = inp.ground(e, n);
          d = Math.max(d, (AREA_ABOVE_ODN - hk) * 4, qOut[k]!);
        }
        if (d < 0) hand[k] = 1;
        const c = CHANNEL[a.surface];
        for (let ch = 0; ch < 4; ch++) s[ch] = ch === c ? Math.min(s[ch]!, d) : Math.max(s[ch]!, -d);
      }
      for (let ch = 0; ch < 4; ch++) out[k * 4 + ch] = encode(s[ch]!);
    }
  }
  const taken = grassLoosePatches(out, g, (k) => hand[k] === 1 || dR[k]! <= JOINED_M || dP[k]! <= JOINED_M || dQ[k]! <= JOINED_QUAY_M);
  inp.loose?.(taken);
  return out;
}

/** The surface at a cell of a built mask (the most deeply inside), or undefined for unpaved ground. Tests use it. */
export function surfaceAt(mask: Uint8Array, g: MaskGrid, e: number, n: number): Surface | undefined {
  const i = Math.floor((e - g.e0) / g.cell);
  const j = Math.floor((n - g.n0) / g.cell);
  if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) return undefined;
  const k = (j * g.nx + i) * 4;
  let best: Surface | undefined;
  let bd = 0;
  for (const [name, ch] of Object.entries(CHANNEL) as [Surface, number][]) {
    const d = decode(mask[k + ch]!);
    if (d < bd) {
      bd = d;
      best = name;
    }
  }
  return best;
}

const toLinear = (c: number): number => {
  const x = c / 255;
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
};
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * How green the satellite picture is at (e, n), 0 … 1, as the terrain's shader judges a garden or a tree (its
 * `green`, on linear colour): bilinear between the picture's pixels (RGBA, rows north to south).
 */
export function pictureGreen(px: Uint8ClampedArray | Uint8Array, d: { nx: number; ny: number; cell: number; e0: number; n0: number }): (e: number, n: number) => number {
  const lut = new Float32Array(256);
  for (let i = 0; i < 256; i++) lut[i] = toLinear(i);
  const top = d.n0 + d.ny * d.cell;
  const at = (i: number, j: number, c: number) => lut[px[(Math.max(0, Math.min(d.ny - 1, j)) * d.nx + Math.max(0, Math.min(d.nx - 1, i))) * 4 + c]!]!;
  return (e, n) => {
    const fi = (e - d.e0) / d.cell - 0.5;
    const fj = (top - n) / d.cell - 0.5;
    const i = Math.floor(fi);
    const j = Math.floor(fj);
    const u = fi - i;
    const v = fj - j;
    const rgb = [0, 1, 2].map((c) => (at(i, j, c) * (1 - u) + at(i + 1, j, c) * u) * (1 - v) + (at(i, j + 1, c) * (1 - u) + at(i + 1, j + 1, c) * u) * v);
    const [r, g, b] = rgb as [number, number, number];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    return smooth(0.01, 0.05, g - Math.max(r, b)) * smooth(0.03, 0.08, sat);
  };
}

/** Gull Britannia (streets): how far the course field looks for an edge to lay its courses along (m). */
export const COURSE_REACH = 14;
/** Gull Britannia (the lead): how far beyond `COURSE_REACH` a railway line lays the ground along itself (m). */
export const RAIL_REACH = 10;
/** Gull Britannia (groundeye): the field's A where no edge was in reach (the shader reads it as 0). */
export const NO_EDGE = 1;
/** Gull Britannia (groundeye): the courses where there is nothing to lay them along: with the waterfront (radians). */
export const openCourse = (e: number): number => (e > -120 ? -0.62 : 0);
/** The course field is smoothed over this many cells either side (a bend over a few metres, not a seam). */
export const COURSE_BLUR = 2;

/**
 * Gull Britannia (streets; backlog E-20): which way the setts' and flags' courses run in each cell: along the nearest
 * quay face, road or house front within `COURSE_REACH` (a quay counts as nearer than it is, so the strip of setts along
 * a wall follows the wall even with a house close behind it). θ is measured from east towards north.
 *
 * Gull Britannia (the lead): stored as the angle **modulo a quarter turn** (cos 4θ, sin 4θ in bytes R and G, 128 ± 127),
 * with the quarter turn itself in A (255 where the courses run across that frame, not along it). A wall and its
 * return, a street and the house fronts square to it, are then one value: the field is smoothed and interpolated
 * only between frames that really differ, and the two ways of one frame meet in a clean seam, as paving does at a
 * corner. Stored as the doubled angle, the smoothing between a front and its own return swept through every angle
 * between them, and Foss Street's flags fanned to a point at each jog of its walls. Rows south to north, as the mask.
 * Pure and deterministic.
 *
 * Gull Britannia (groundeye): where no edge was found the field holds the old waterfront rule's own direction
 * (`openCourse`), and A is 1 (`NO_EDGE`) to say so. B, which said it, is the signed distance to the nearest house wall
 * (m, negative inside; 128 + 32 a metre, as the mask's), for the grime and the weed at a wall's foot.
 */
export function buildCourseField(inp: Pick<GroundInput, 'grid' | 'buildings' | 'quays' | 'roads' | 'towns' | 'rails'>): Uint8Array {
  const g = inp.grid;
  const N = g.nx * g.ny;
  const best = new Float32Array(N).fill(COURSE_REACH);
  const cx = new Float32Array(N);
  const sy = new Float32Array(N);
  const raw = new Float32Array(N);
  const seen = new Uint8Array(N);
  const R = COURSE_REACH;
  const near = (b: [number, number, number, number]) => inp.towns.some((t) => b[2] + R >= t.eMin && b[0] - R <= t.eMax && b[3] + R >= t.nMin && b[1] - R <= t.nMax);
  const seg = (a: Pt, b: Pt, bias: number, off: number) => {
    const de = b[0] - a[0];
    const dn = b[1] - a[1];
    const L = Math.hypot(de, dn);
    if (L < 0.5) return;
    const bb = bounds([a, b]);
    if (!near(bb)) return;
    const th = Math.atan2(dn, de);
    const c = Math.cos(4 * th);
    const s = Math.sin(4 * th);
    const reach = R + off;
    const i0 = Math.max(0, Math.floor((bb[0] - reach - g.e0) / g.cell));
    const i1 = Math.min(g.nx - 1, Math.ceil((bb[2] + reach - g.e0) / g.cell));
    const j0 = Math.max(0, Math.floor((bb[1] - reach - g.n0) / g.cell));
    const j1 = Math.min(g.ny - 1, Math.ceil((bb[3] + reach - g.n0) / g.cell));
    for (let j = j0; j <= j1; j++) {
      const n = g.n0 + (j + 0.5) * g.cell;
      for (let i = i0; i <= i1; i++) {
        const e = g.e0 + (i + 0.5) * g.cell;
        const d = Math.max(0, segDist(e, n, a[0], a[1], b[0], b[1]) - off) * bias;
        const k = j * g.nx + i;
        if (d >= best[k]!) continue;
        best[k] = d;
        cx[k] = c;
        sy[k] = s;
        raw[k] = th;
        seen[k] = 1;
      }
    }
  };
  for (const r of inp.buildings) for (let i = 0; i < r.length; i++) seg(r[i]!, r[(i + 1) % r.length]!, 1, 0);
  for (const r of inp.roads) for (let i = 1; i < r.l.length; i++) seg(r.l[i - 1]!, r.l[i]!, 1, r.half);
  for (const q of inp.quays) for (let i = 1; i < q.line.length; i++) seg(q.line[i - 1]!, q.line[i]!, 0.5, 0);
  // Gull Britannia (the lead): a railway yard lies along its rails, well out from them (RAIL_REACH), and they count
  // as nearer than a wall or a road does: the ghosts of lifted sidings lay crosswise in patches, each along whatever
  // wall or lane was nearest.
  for (const r of inp.rails ?? []) for (let i = 1; i < r.length; i++) seg(r[i - 1]!, r[i]!, 0.35, RAIL_REACH);
  const wall = new Float32Array(N).fill(RANGE_M);
  for (const r of inp.buildings) {
    if (r.length < 3) continue;
    const b = bounds(r);
    if (near(b)) stamp(wall, g, b, RANGE_M, (e, n) => ringSdf(r, e, n));
  }
  // Smooth (a separable box over the angle times four), then store.
  const blur = (src: Float32Array, horiz: boolean) => {
    const out = new Float32Array(N);
    const B = COURSE_BLUR;
    for (let j = 0; j < g.ny; j++) {
      for (let i = 0; i < g.nx; i++) {
        let sum = 0;
        for (let o = -B; o <= B; o++) {
          const ii = horiz ? Math.max(0, Math.min(g.nx - 1, i + o)) : i;
          const jj = horiz ? j : Math.max(0, Math.min(g.ny - 1, j + o));
          sum += src[jj * g.nx + ii]!;
        }
        out[j * g.nx + i] = sum / (2 * B + 1);
      }
    }
    return out;
  };
  const C = blur(blur(cx, true), false);
  const S = blur(blur(sy, true), false);
  const out = new Uint8Array(N * 4);
  for (let k = 0; k < N; k++) {
    const l = Math.hypot(C[k]!, S[k]!);
    const c = l > 1e-4 ? C[k]! / l : 1;
    const s = l > 1e-4 ? S[k]! / l : 0;
    out[k * 4] = Math.round(128 + 127 * c);
    out[k * 4 + 1] = Math.round(128 + 127 * s);
    out[k * 4 + 2] = encode(wall[k]!);
    // The quarter turn: whether this cell's own edge runs along the smoothed frame or across it.
    const d = Math.abs(raw[k]! - Math.atan2(s, c) / 4) % Math.PI;
    out[k * 4 + 3] = seen[k] && Math.min(d, Math.PI - d) > Math.PI / 4 ? 255 : 0;
    if (!seen[k]) {
      const th = openCourse(g.e0 + ((k % g.nx) + 0.5) * g.cell);
      out[k * 4] = Math.round(128 + 127 * Math.cos(4 * th));
      out[k * 4 + 1] = Math.round(128 + 127 * Math.sin(4 * th));
      out[k * 4 + 3] = NO_EDGE;
    }
  }
  return out;
}

/** Gull Britannia (streets): the courses' direction (radians from east towards north, 0 … π) at a cell of a built field. */
export function courseAt(field: Uint8Array, g: MaskGrid, e: number, n: number): number | undefined {
  const i = Math.floor((e - g.e0) / g.cell);
  const j = Math.floor((n - g.n0) / g.cell);
  if (i < 0 || j < 0 || i >= g.nx || j >= g.ny) return undefined;
  const k = (j * g.nx + i) * 4;
  if (field[k + 3] === NO_EDGE) return undefined;
  const a = Math.atan2((field[k + 1]! - 128) / 127, (field[k]! - 128) / 127) / 4 + (field[k + 3]! > 127 ? Math.PI / 2 : 0);
  return a < 0 ? a + Math.PI : a;
}
