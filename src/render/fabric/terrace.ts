/**
 * Terraces that step down the hill (backlog E-25). On Dartmouth's and Kingswear's hills a row of houses is often
 * mapped as ONE long outline, and the renderer drew each outline as one building with one floor level and one roof
 * height: a terrace on a street falling 6 or 16 m along its length was a flat-topped slab, two storeys at its top end
 * and a cliff of wall at the other. The real town steps down with its streets, roofs and chimneys in a staircase.
 *
 * For drawing (src/render/dart.ts), such an outline is cut across its long axis into houses of an even width (real
 * terraces have equal fronts), each standing on its own piece of the street: the same number of storeys at its own
 * street face, so the eaves step down with the street; a gable roof with its ridge along the terrace, so the roofs
 * read as one stepped ridge; the cuts are party walls, of which only the part of the taller house's wall above its
 * lower neighbour's roof is built; one stack on each party wall, on the taller house. The list of buildings itself is
 * not changed (other systems use list positions and whole outlines).
 *
 * Conservative: landmarks, perches (with a margin), named buildings, churches, garages, the 1967 additions, anything
 * a dressing piece hangs on, blocks that are wide or not nearly rectangular, outlines that a cut would cross more
 * than twice, and anything on near-level ground are never split. A wrongly split hotel is worse than an unsplit
 * terrace.
 *
 * Pure geometry (no three.js, no DOM): measured by tests/fabric/terrace.test.ts on the real town.
 */
import { MIN_FRONT_M, PERCHED, STOREY, faceGround, perched, type P2, type Surfaces } from './streetFit';

/** A building as the data gives it (src/app/geoLoader.ts DartFeatures). */
export interface TerraceSource {
  r: readonly (readonly [number, number])[];
  b: number;
  t: number;
  e?: number;
  s?: 'g' | 'h' | 'f';
  d?: number;
  w?: string;
  f?: number;
  n: string | null;
  c: string | null;
  k?: number;
}

export interface House {
  /** Place in the terrace (0 at the lower end of the long axis). */
  i: number;
  /** The number that seeds its look: the parent's for the first house, else 1,000,000 + k·64 + i. */
  k: number;
  /** Outline, counter-clockwise in (e, n). */
  ring: P2[];
  /** Party-wall flags, one per edge of `ring`, as the data's `w` ('1' a party wall). */
  w: string;
  /** Per edge: a cut between two houses (else a wall of the parent's outline). */
  cut: boolean[];
  /** Base, eaves and top (m ODN), the ridge's bearing (deg; along the terrace) and the floors (for the window grid). */
  b: number;
  e: number;
  t: number;
  d: number;
  f: number;
  /** Per edge: a chimney stack where the ridge meets it. */
  stack: boolean[];
  /**
   * Per edge, on a cut: 'hidden' when the neighbour is as tall or taller (nobody can see this side of the wall), else
   * the neighbour, whose roof the visible part of the wall rises from.
   */
  next: (number | 'hidden' | undefined)[];
}

export interface Terrace {
  houses: House[];
  /** Storeys each house shows at its street face. */
  storeys: number;
  /** Fall of the ground along the terrace (m) and its length (m). */
  fall: number;
  length: number;
  /** How far the staircase was let down to keep its high end within the parent (m). */
  shift: number;
}

// ------------------------------------------------------------------------------------------------- thresholds

/** An outline is a terrace candidate when at least this long (m) and this many times as long as wide. */
export const MIN_LENGTH_M = 14;
export const MIN_ASPECT = 1.8;
/** No deeper than this across (m): wider blocks are schools, hotels, sheds and flats, not terraces. */
export const MAX_DEPTH_M = 16;
/** Its area at least this share of its bounding rectangle's (irregular blocks are not terraces). */
export const MIN_FILL = 0.7;
/** The ground falls at least this much (m) end to end along it (the fitted slope times the length). */
export const MIN_FALL_M = 1.8;
/** Houses are this wide (m), aiming at the middle; a house steps down at most about MAX_STEP_M from its neighbour. */
export const HOUSE_MIN_M = 4.5;
export const HOUSE_MAX_M = 7;
export const HOUSE_AIM_M = 5.5;
export const MAX_STEP_M = 1.8;
/** No perch within this of the outline (m). */
export const PERCH_MARGIN_M = 8;
/** No dressing anchor within this of the outline (m): a wall piece may be hung up to about 23 m from its anchor. */
export const ANCHOR_MARGIN_M = 25;
/** Classes that may be a terrace of houses (the data's `c`). */
const TERRACE_CLASSES = new Set<string | null>([null, 'house', 'terrace', 'residential', 'semidetached_house']);

/** Number of the i-th house of the building numbered k. */
export const houseNumber = (k: number, i: number): number => (i === 0 ? k : 1_000_000 + k * 64 + i);

// --------------------------------------------------------------------------------------------------- geometry

const area2 = (r: readonly (readonly [number, number])[]): number => {
  let a = 0;
  for (let i = 0; i < r.length; i++) a += r[i]![0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * r[i]![1];
  return a;
};

export const ringArea = (r: readonly (readonly [number, number])[]): number => Math.abs(area2(r)) / 2;

function distToRing(r: readonly P2[], e: number, n: number): number {
  let d = Infinity;
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[j]!;
    if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) inside = !inside;
    const dx = bx - ax;
    const dy = by - ay;
    const u = Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(ax + dx * u - e, ay + dy * u - n));
  }
  return inside ? 0 : d;
}

/**
 * The outline's minimum-area bounding rectangle, with its long axis: `ax` the unit vector along it (e, n), `bearing`
 * its compass bearing (deg, 0–180), the extents along it [u0, u1] and across it [v0, v1] (v = ax rotated a quarter
 * turn clockwise, so +v is to the right of +u).
 */
export function longBox(ring: readonly P2[]): { ax: P2; bearing: number; u0: number; u1: number; v0: number; v1: number } {
  let best = { ax: [1, 0] as P2, u0: 0, u1: 0, v0: 0, v1: 0, area: Infinity };
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]!;
    const q = ring[(i + 1) % ring.length]!;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 1e-6) continue;
    const ax: P2 = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [e, n] of ring) {
      const u = e * ax[0] + n * ax[1];
      const v = e * ax[1] - n * ax[0];
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const a = (u1 - u0) * (v1 - v0);
    if (a < best.area - 1e-9) best = { ax, u0, u1, v0, v1, area: a };
  }
  // Long axis along u.
  if (best.v1 - best.v0 > best.u1 - best.u0) {
    const ax: P2 = [-best.ax[1], best.ax[0]];
    // v of the old frame is e*ax1 - n*ax0 = -u_new ... recompute directly.
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [e, n] of ring) {
      const u = e * ax[0] + n * ax[1];
      const v = e * ax[1] - n * ax[0];
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    best = { ax, u0, u1, v0, v1, area: best.area };
  }
  const bearing = ((((Math.atan2(best.ax[0], best.ax[1]) * 180) / Math.PI) % 180) + 180) % 180;
  return { ax: best.ax, bearing, u0: best.u0, u1: best.u1, v0: best.v0, v1: best.v1 };
}

/** Clip a ring to u in [lo, hi] (Sutherland–Hodgman against the slab's two sides). */
function clipSlab(ring: readonly P2[], ax: P2, lo: number, hi: number): P2[] {
  const uOf = (p: P2) => p[0] * ax[0] + p[1] * ax[1];
  const half = (pts: P2[], keep: (u: number) => number): P2[] => {
    const out: P2[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      const da = keep(uOf(a));
      const db = keep(uOf(b));
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0) && da !== 0 && db !== 0) {
        const f = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      }
    }
    return out;
  };
  let pts = half([...ring], (u) => u - lo);
  if (pts.length) pts = half(pts, (u) => hi - u);
  // Drop repeated and collinear points.
  const clean: P2[] = [];
  for (const p of pts) {
    const q = clean[clean.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) clean.push(p);
  }
  if (clean.length > 1 && Math.hypot(clean[0]![0] - clean[clean.length - 1]![0], clean[0]![1] - clean[clean.length - 1]![1]) < 1e-4) clean.pop();
  const out: P2[] = [];
  for (let i = 0; i < clean.length; i++) {
    const a = clean[(i + clean.length - 1) % clean.length]!;
    const b = clean[i]!;
    const c = clean[(i + 1) % clean.length]!;
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cross) > 1e-6) out.push(b);
  }
  return out;
}

/** How many times the line u = c crosses the ring's edges. */
function crossings(ring: readonly P2[], ax: P2, c: number): number {
  let k = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]![0] * ax[0] + ring[i]![1] * ax[1] - c;
    const b = ring[(i + 1) % ring.length]![0] * ax[0] + ring[(i + 1) % ring.length]![1] * ax[1] - c;
    if ((a > 0) !== (b > 0)) k++;
  }
  return k;
}

/** A least-squares line through (x, y) samples: its slope. */
function slopeOf(xs: number[], ys: number[]): number {
  const n = xs.length;
  const mx = xs.reduce((a, x) => a + x, 0) / n;
  const my = ys.reduce((a, y) => a + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i]! - mx) * (ys[i]! - my);
    sxx += (xs[i]! - mx) ** 2;
  }
  return sxx > 0 ? sxy / sxx : 0;
}

const median = (a: number[]): number => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[s.length >> 1]! : NaN;
};

// ------------------------------------------------------------------------------------------------ the decision

export interface TerraceOptions {
  /** A landmark here (src/render/landmarks.ts landmarkFor): never split. */
  landmark?: (ring: readonly P2[]) => boolean;
  /** Points a dressing piece is anchored to (src/render/dressing/plan.ts WALL_ANCHORS): never split near them. */
  anchors?: readonly (readonly [number, number])[];
  /** The 1967 additions with given forms, by number or outline: never split. */
  given?: (b: TerraceSource) => boolean;
  /** The parent's eaves as drawn after src/render/fabric/streetFit.ts fitBuilding's lift (default: the data's). */
  eaves?: number;
}

/** Why an outline is not split (for the tests and the report), or undefined when it is. */
export type Refusal = 'small' | 'class' | 'named' | 'landmark' | 'perched' | 'anchor' | 'given' | 'shape' | 'deep' | 'irregular' | 'cuts' | 'level';

/** The ground along a long side of the outline, `out` m outside it: samples [u, ground, on a road]. */
function sideSamples(ring: readonly P2[], ax: P2, box: ReturnType<typeof longBox>, side: -1 | 1, s: Surfaces, out = 1.2): { u: number; g: number; road: boolean }[] {
  const res: { u: number; g: number; road: boolean }[] = [];
  const vEdge = side > 0 ? box.v1 : box.v0;
  // Sample on the rectangle's side (outline within MIN_FILL of it), moved out.
  const vv = vEdge + side * out;
  const step = 1.5;
  for (let u = box.u0 + 0.75; u < box.u1 - 0.3; u += step) {
    // Point from (u, v): e = u*ax0 + v*ax1, n = u*ax1 - v*ax0.
    const e = u * ax[0] + vv * ax[1];
    const n = u * ax[1] - vv * ax[0];
    const road = s.surfaceAt(e, n) !== undefined;
    res.push({ u, g: faceGround(s, e, n), road });
  }
  void ring;
  return res;
}

/** Decide whether a building is a terrace on a slope; if so, its houses. */
export function planTerrace(bd: TerraceSource, s: Surfaces, opt: TerraceOptions = {}): Terrace | Refusal {
  if (bd.r.length < 4) return 'small';
  if (!TERRACE_CLASSES.has(bd.c)) return 'class';
  if (bd.n) return 'named';
  const ccw = area2(bd.r) >= 0;
  const ring: P2[] = (ccw ? [...bd.r] : [...bd.r].reverse()) as P2[];
  const flags = bd.w ? (ccw ? [...bd.w] : [...bd.w].reverse().slice(1).concat([...bd.w].reverse()[0]!)) : [];
  const box = longBox(ring);
  const L = box.u1 - box.u0;
  const W = box.v1 - box.v0;
  if (L < MIN_LENGTH_M) return 'small';
  if (L < MIN_ASPECT * W) return 'shape';
  if (W > MAX_DEPTH_M) return 'deep';
  if (ringArea(ring) < MIN_FILL * L * W) return 'irregular';
  if (opt.landmark?.(ring)) return 'landmark';
  if (opt.given?.(bd)) return 'given';
  if (perched(ring) || perchNear(ring)) return 'perched';
  if (opt.anchors?.some(([e, n]) => distToRing(ring, e, n) < ANCHOR_MARGIN_M)) return 'anchor';

  // The fall: the ground along each long side fitted with a line; the street side (more road along it) leads.
  const sides = ([-1, 1] as const).map((side) => sideSamples(ring, box.ax, box, side, s));
  const roadShare = sides.map((ss) => ss.filter((x) => x.road).length / Math.max(1, ss.length));
  const slopes = sides.map((ss) => slopeOf(ss.map((x) => x.u), ss.map((x) => x.g)));
  const street = roadShare[0]! >= 0.3 || roadShare[1]! >= 0.3 ? (roadShare[1]! > roadShare[0]! ? 1 : 0) : -1;
  const slope = street >= 0 ? slopes[street]! : (slopes[0]! + slopes[1]!) / 2;
  // Both sides must agree on the direction (a terrace across a hill has one side cut into it, but both fall along it).
  if (Math.sign(slopes[0]!) !== Math.sign(slopes[1]!)) return 'level';
  const fall = Math.abs(slope) * L;
  if (fall < MIN_FALL_M) return 'level';

  // How many houses: about HOUSE_AIM_M wide, more where the street is steep, all within the width range.
  const nMin = Math.ceil(L / HOUSE_MAX_M);
  const nMax = Math.floor(L / HOUSE_MIN_M);
  if (nMax < 2) return 'small';
  let N = Math.max(Math.round(L / HOUSE_AIM_M), Math.ceil(fall / MAX_STEP_M));
  N = Math.min(nMax, Math.max(nMin, N, 2));

  // The cuts, even along the rectangle; each must cross the outline exactly twice. A piece much smaller than the
  // others (the outline tapers or jogs at an end) is merged into its neighbour.
  let cuts: number[] = [];
  for (let i = 1; i < N; i++) cuts.push(box.u0 + (L * i) / N);
  if (cuts.some((c) => crossings(ring, box.ax, c) !== 2)) return 'cuts';
  const pieces = (cs: number[]) => {
    const bounds = [box.u0 - 1, ...cs, box.u1 + 1];
    const out: P2[][] = [];
    for (let i = 1; i < bounds.length; i++) out.push(clipSlab(ring, box.ax, bounds[i - 1]!, bounds[i]!));
    return out;
  };
  let rings = pieces(cuts);
  for (;;) {
    const areas = rings.map(ringArea);
    const med = median(areas);
    const small = areas.findIndex((a) => a < 0.45 * med);
    if (small < 0 || cuts.length === 0) break;
    // Merge with the smaller neighbour.
    const left = small > 0 ? areas[small - 1]! : Infinity;
    const right = small < areas.length - 1 ? areas[small + 1]! : Infinity;
    cuts.splice(left <= right ? small - 1 : small, 1);
    rings = pieces(cuts);
  }
  if (rings.length < 2 || rings.some((r) => r.length < 3)) return 'cuts';
  cuts = [...cuts];

  // Each house's edges: on a cut (a party wall between houses), else on one of the parent's edges (its flag kept).
  const uOf = (p: P2) => p[0] * box.ax[0] + p[1] * box.ax[1];
  const parentEdge = (a: P2, b: P2): number => {
    const m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let best = -1;
    let bd2 = Infinity;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i]!;
      const q = ring[(i + 1) % ring.length]!;
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const u = Math.max(0, Math.min(1, ((m[0] - p[0]) * dx + (m[1] - p[1]) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(p[0] + dx * u - m[0], p[1] + dy * u - m[1]);
      if (d < bd2) {
        bd2 = d;
        best = i;
      }
    }
    return best;
  };

  // Heights. The storey height of the parent's window grid; its eaves as drawn.
  const eaves0 = bd.s ? (bd.e ?? bd.t) : bd.t;
  const eavesP = opt.eaves ?? eaves0;
  const storeyH = bd.f ? Math.max(2.4, (eaves0 - bd.b) / bd.f) : STOREY;
  const streetSide = street >= 0 ? (street === 1 ? 1 : -1) : 0;
  const houses = rings.map((r, i) => {
    const cut: boolean[] = [];
    const w: string[] = [];
    for (let j = 0; j < r.length; j++) {
      const a = r[j]!;
      const b = r[(j + 1) % r.length]!;
      const ua = uOf(a);
      const ub = uOf(b);
      const onCut = cuts.some((c) => Math.abs(ua - c) < 1e-5 && Math.abs(ub - c) < 1e-5);
      cut.push(onCut);
      w.push(onCut ? '1' : flags[parentEdge(a, b)] === '1' ? '1' : '0');
    }
    // The street level of this house: the ground at its street side (else both sides), 1.2 m out, median.
    const lo = Math.min(...r.map(uOf));
    const hi = Math.max(...r.map(uOf));
    const pick = sides.flatMap((ss, k) => (streetSide === 0 || (k === 1 ? 1 : -1) === streetSide ? ss : [])).filter((x) => x.u >= lo - 0.2 && x.u <= hi + 0.2);
    const level = pick.length ? median(pick.map((x) => x.g)) : median(r.map(([e, n]) => s.groundAt(e, n)));
    let b = Infinity;
    for (let j = 0; j < r.length; j++) {
      const a = r[j]!;
      const c = r[(j + 1) % r.length]!;
      b = Math.min(b, s.groundAt(a[0], a[1]), s.groundAt((a[0] + c[0]) / 2, (a[1] + c[1]) / 2));
    }
    return { i, ring: r, cut, w: w.join(''), level, b: Math.max(bd.b, Math.min(b, level)) };
  });
  // The roof: the parent's rise when its ridge already runs along the terrace, else about 35° over half the depth (at
  // most the parent's own rise, when it has a pitched roof).
  const along = bd.s === 'g' && bd.d !== undefined && Math.abs((((bd.d - box.bearing) % 180) + 270) % 180 - 90) < 20;
  const pitched = (bd.s === 'g' || bd.s === 'h') && bd.t > eaves0;
  const natural = Math.min(4, Math.max(1.5, 0.7 * (W / 2)));
  const rise = along && pitched ? Math.min(bd.t - eaves0, 0.9 * W) : pitched ? Math.min(natural, Math.max(1.5, bd.t - eaves0)) : natural;
  // No house's eaves above the parent's; on a flat-topped parent (the data's top is the roofs' mean), no ridge more
  // than half a roof above that top.
  const cap = pitched ? eavesP : eavesP - rise / 2;
  // Every house shows the same storeys at its street: counted at the highest house, at least two, never taller there.
  const top = Math.max(...houses.map((h) => h.level));
  const storeys = Math.max(2, Math.round((cap - top) / storeyH));
  // Where the parent is lower than that at its high end, the whole staircase is let down together (so the steps
  // stay) until the highest house's eaves meet the parent's: a front may then show a little under its storeys.
  // Never so far that a front's eaves come within MIN_FRONT_M + 0.3 m of its pavement (streetFit would raise it).
  const shift = Math.max(0, Math.min(top + storeys * storeyH - cap, storeys * storeyH - MIN_FRONT_M - 0.3));
  const out: House[] = houses.map((h) => {
    const e = h.level + storeys * storeyH - shift;
    const f = Math.max(1, (e - h.b) / storeyH);
    return { i: h.i, k: houseNumber(bd.k ?? 0, h.i), ring: h.ring, w: h.w, cut: h.cut, b: h.b, e, t: e + rise, d: box.bearing, f, stack: h.ring.map(() => false), next: h.ring.map(() => undefined) };
  });
  // Party walls and stacks: on a cut, the taller house (the first on a tie) builds the wall above its neighbour's roof
  // and carries the stack; at the terrace's ends a gable on the parent's party wall has a stack, as has one end of a
  // terrace standing alone.
  const anyParty = flags.includes('1');
  for (const h of out) {
    for (let j = 0; j < h.ring.length; j++) {
      const a = h.ring[j]!;
      const b = h.ring[(j + 1) % h.ring.length]!;
      if (h.cut[j]) {
        const c = uOf(a);
        const nb = out.find((o) => o !== h && Math.abs(Math.min(...o.ring.map(uOf)) - c) < 1e-5) ?? out.find((o) => o !== h && Math.abs(Math.max(...o.ring.map(uOf)) - c) < 1e-5);
        if (!nb) continue;
        const taller = h.e > nb.e + 0.05 || (Math.abs(h.e - nb.e) <= 0.05 && h.i < nb.i);
        h.next[j] = taller && h.e > nb.e + 0.05 ? nb.i : 'hidden';
        h.stack[j] = taller;
      } else if (Math.abs(uOf(a) - uOf(b)) < 0.25 * Math.hypot(a[0] - b[0], a[1] - b[1])) {
        // An end wall (across the terrace).
        const end = h.i === 0 || h.i === out.length - 1;
        if (end && (h.w[j] === '1' || (!anyParty && h.i === 0))) h.stack[j] = true;
      }
    }
  }
  return { houses: out, storeys, fall, length: L, shift };
}

/** Within PERCH_MARGIN_M of a mission perch (src/render/fabric/streetFit.ts PERCHED). */
function perchNear(ring: readonly P2[]): boolean {
  return PERCHED.some(([e, n]) => distToRing(ring, e, n) < PERCH_MARGIN_M);
}

/** The roof height of a house at a point (its gable: the ridge along the middle of its depth). */
export function roofAt(h: House, p: P2): number {
  const d = (h.d * Math.PI) / 180;
  const vOf = (q: P2) => q[0] * Math.cos(d) - q[1] * Math.sin(d);
  const vs = h.ring.map(vOf);
  const vMid = (Math.min(...vs) + Math.max(...vs)) / 2;
  const half = (Math.max(...vs) - Math.min(...vs)) / 2 || 1;
  return h.e + (h.t - h.e) * Math.max(0, 1 - Math.abs(vOf(p) - vMid) / half);
}
