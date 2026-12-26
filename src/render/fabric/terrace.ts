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
  /** Gull Britannia: (storeys) how far its street's least storeys raised its eaves (m; src/render/fabric/streets67.ts). */
  up?: number;
  /** Per edge: a chimney stack where the ridge meets it. */
  stack: boolean[];
  /**
   * Per edge, on a cut: 'hidden' when the neighbour is as tall or taller (nobody can see this side of the wall), else
   * the neighbour, whose roof the visible part of the wall rises from.
   */
  next: (number | 'hidden' | undefined)[];
  /**
   * Gull Britannia (kingswear4): on a level street (TerraceOptions.level), the level every house counts its storeys
   * from, the same for all, so that each house's own street fit (which may find a road behind it) does not start its
   * windows apart from its neighbour's.
   */
  datum?: number;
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
  /** The highest the eaves were meant to reach (m ODN): the parent's eaves, less half a roof on a flat-topped one. */
  cap: number;
  /** Gull Britannia: (level12) drawn at its outline's own heights (TerraceOptions.stand). */
  stand: boolean;
}

// ------------------------------------------------------------------------------------------------- thresholds

/** An outline is a terrace candidate when at least this long (m) and this many times as long as wide. */
export const MIN_LENGTH_M = 14;
export const MIN_ASPECT = 1.8;
/** No deeper than this across (m): wider blocks are schools, hotels, sheds and flats, not terraces. */
export const MAX_DEPTH_M = 14;
/** The ground falls at least this much (m) end to end along it (the fitted slope times the length). */
export const MIN_FALL_M = 1.8;
/** Houses are this wide (m), aiming at the middle; a house steps down at most about MAX_STEP_M from its neighbour. */
export const HOUSE_MIN_M = 4.5;
export const HOUSE_MAX_M = 7;
export const HOUSE_AIM_M = 5.5;
export const MAX_STEP_M = 1.8;
/**
 * Gull Britannia: (level12) with `square`: an outline that turns less than SQUARE_TURN_DEG end to end is straight (what turns in it is
 * the steps of its ends); and one shorter than PLAIN_MOST_M of which a house would fill less than PLAIN_FILL of its own box is no
 * plain row: a bungalow or a stepped pair, whose party walls would not meet, left whole.
 */
export const SQUARE_TURN_DEG = 12;
export const PLAIN_MOST_M = 45;
export const PLAIN_FILL = 0.8;
/** Neighbours' streets never differ by this much (m): such a terrace is left whole. */
export const MAX_NEIGHBOUR_STEP_M = 2.8;
/**
 * Gull Britannia: (the lead, review 6 W-14) a level row let down below its street by more than LET_DOWN_MAX_M has no
 * whole ground-floor window there and no door (the wall's shader wants a sill 0.4 m clear of the ground, and a sill is
 * 0.48 m over its floor). Where the street's ground along it is within STREET_LEVEL_M of its level, it stands at the
 * street instead, with as many storeys as its front holds: none lower than LOW_STOREY_M (the builder's own least:
 * src/render/dart.ts `storeyScale`) nor taller than the row's own.
 */
export const LET_DOWN_MAX_M = 0.44;
export const STREET_LEVEL_M = 0.6;
export const LOW_STOREY_M = 2.4;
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

/** A centre line through a long, thin outline: from the middle of one end wall to the middle of the other. */
export interface Spine {
  pts: P2[];
  /** Arc length at each point (m). */
  s: number[];
  L: number;
  /** The point and unit tangent at arc length `at`. */
  at(at: number): { p: P2; t: P2 };
  /** Arc length of the nearest point on the spine. */
  param(p: P2): number;
  /** The two long sides of the ring (counter-clockwise), as runs of points: the first from end A to end B. */
  chains: [P2[], P2[]];
}

const lerp = (a: P2, b: P2, f: number): P2 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

function pathAt(pts: readonly P2[], f: number): P2 {
  const lens: number[] = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const want = f * lens[lens.length - 1]!;
  for (let i = 1; i < pts.length; i++) if (want <= lens[i]! || i === pts.length - 1) return lerp(pts[i - 1]!, pts[i]!, (want - lens[i - 1]!) / (lens[i]! - lens[i - 1]! || 1));
  return pts[0]!;
}

/**
 * The spine of a counter-clockwise ring: its end walls are the shorter edge at each end of its longest diagonal; the
 * long sides between them are walked together by fraction of their length, and the spine is the midpoints, smoothed.
 * It follows a terrace round a bend. Undefined when the ring does not look like that.
 */
export function spineOf(ring: readonly P2[]): Spine | undefined {
  const n = ring.length;
  let A = 0;
  let B = 0;
  let dmax = -1;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(ring[i]![0] - ring[j]![0], ring[i]![1] - ring[j]![1]);
      if (d > dmax) [dmax, A, B] = [d, i, j];
    }
  const len = (i: number) => Math.hypot(ring[(i + 1) % n]![0] - ring[i]![0], ring[(i + 1) % n]![1] - ring[i]![1]);
  // The end edge at a vertex: the shorter of its two edges (start index, in ring order).
  const endAt = (v: number) => (len((v + n - 1) % n) < len(v) ? (v + n - 1) % n : v);
  const ea = endAt(A);
  const eb = endAt(B);
  if (ea === eb) return undefined;
  const run = (from: number, to: number): P2[] => {
    const out: P2[] = [];
    for (let i = from; ; i = (i + 1) % n) {
      out.push(ring[i]!);
      if (i === to) break;
    }
    return out;
  };
  const c1 = run((ea + 1) % n, eb);
  const c2 = run((eb + 1) % n, ea);
  if (c1.length < 2 || c2.length < 2) return undefined;
  const K = 48;
  let pts: P2[] = [];
  for (let k = 0; k <= K; k++) pts.push(lerp(pathAt(c1, k / K), pathAt(c2, 1 - k / K), 0.5));
  for (let pass = 0; pass < 3; pass++) pts = pts.map((p, k) => (k === 0 || k === K ? p : lerp(lerp(pts[k - 1]!, pts[k + 1]!, 0.5), p, 0.5)));
  const s: number[] = [0];
  for (let k = 1; k < pts.length; k++) s.push(s[k - 1]! + Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]));
  const L = s[s.length - 1]!;
  if (L < 1) return undefined;
  const point = (at: number): P2 => {
    const q = Math.max(0, Math.min(L, at));
    for (let k = 1; k < pts.length; k++) if (q <= s[k]! || k === pts.length - 1) return lerp(pts[k - 1]!, pts[k]!, (q - s[k - 1]!) / (s[k]! - s[k - 1]! || 1));
    return pts[0]!;
  };
  return {
    pts,
    s,
    L,
    chains: [c1, c2],
    at(at) {
      const p = point(at);
      const a = point(at - 2);
      const b = point(at + 2);
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return { p, t: [(b[0] - a[0]) / d, (b[1] - a[1]) / d] };
    },
    param(p) {
      let best = 0;
      let bd = Infinity;
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1]!;
        const b = pts[k]!;
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        const d = Math.hypot(a[0] + dx * u - p[0], a[1] + dy * u - p[1]);
        if (d < bd) [bd, best] = [d, s[k - 1]! + u * (s[k]! - s[k - 1]!)];
      }
      return best;
    },
  };
}

/** A cut across the terrace: the line through `c` square to `t`; h(p) is the signed distance along t. */
interface Cut {
  c: P2;
  t: P2;
  s: number;
}
const side = (k: Cut, p: P2): number => (p[0] - k.c[0]) * k.t[0] + (p[1] - k.c[1]) * k.t[1];

/** Clip a ring to the half-plane keep(p) >= 0 (Sutherland–Hodgman). */
function clipHalf(pts: readonly P2[], keep: (p: P2) => number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const da = keep(a);
    const db = keep(b);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0) && da !== 0 && db !== 0) out.push(lerp(a, b, da / (da - db)));
  }
  return out;
}

/** Drop repeated and collinear points. */
function tidy(pts: readonly P2[]): P2[] {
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

/** Where a cut's line crosses the ring: the crossing points. */
function crossingsOf(ring: readonly P2[], k: Cut): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    const da = side(k, a);
    const db = side(k, b);
    if ((da > 0) !== (db > 0)) out.push(lerp(a, b, da / (da - db || 1)));
  }
  return out;
}

const bearingOf = (t: P2): number => ((((Math.atan2(t[0], t[1]) * 180) / Math.PI) % 180) + 180) % 180;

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

/** Weighted isotonic regression (pool adjacent violators): the nearest sequence rising (dir 1) or falling (-1). */
export function monotone(ys: readonly number[], ws: readonly number[], dir: 1 | -1): number[] {
  const blocks: { v: number; w: number; n: number }[] = [];
  for (let i = 0; i < ys.length; i++) {
    blocks.push({ v: ys[i]! * dir, w: ws[i]!, n: 1 });
    while (blocks.length > 1 && blocks[blocks.length - 2]!.v > blocks[blocks.length - 1]!.v) {
      const b = blocks.pop()!;
      const a = blocks.pop()!;
      blocks.push({ v: (a.v * a.w + b.v * b.w) / (a.w + b.w), w: a.w + b.w, n: a.n + b.n });
    }
  }
  return blocks.flatMap((b) => Array<number>(b.n).fill(b.v * dir));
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
  /**
   * Gull Britannia (kingswear4): split a terrace on a level street too, its houses all at one level (one storey line,
   * one eaves): the same party walls, stacks and painted fronts as a stepped terrace, without the steps. Kingswear's
   * long outlines on its contour roads (Fore Street, Lower Contour Road) were drawn as single slabs with one window
   * grid and one paint, "the most modern-looking thing in Kingswear" (the fifth review, K-3). Off by default.
   */
  level?: boolean;
  /** No dressing anchor within this of the outline (m; default ANCHOR_MARGIN_M). */
  anchorMargin?: number;
  /**
   * Gull Britannia: (the lead, O-11) the storeys every house shows at its street, where a list entry counts them
   * (src/render/fabric/listed.ts `row`): in place of the count from the parent's eaves, and the staircase is not let
   * down to the parent's (the data's eaves on Ridge Hill held a storey and a half).
   */
  storeys?: number;
  /**
   * Gull Britannia: (the lead, O-11) the one level every house stands at (m above datum): a listed row on a level
   * street that the rule would step by the lane climbing behind it (Roseville Street), or would not cut at all (a
   * level street outside Kingswear: Newport Street's south-east side). The row is cut as `level` cuts one.
   */
  levelAt?: number;
  /**
   * Gull Britannia: (the lead, O-11) a house of a listed row that stands taller or lower than the rest: its own
   * storeys at its street, by its place in the row (Bay Tree Cottage, four storeys at the end of a row of two).
   */
  storeysOf?: (i: number) => number | undefined;
  /**
   * Gull Britannia: (level12) cut a straight level row square to its long walls. The spine runs from the middle of one end wall
   * to the middle of the other, so where an outline has a step at one end it runs askew, and the houses with it, by 15 degrees and more.
   */
  square?: boolean;
  /** Gull Britannia: (level12) the houses are pairs: one stack to two of them, on the wall between, and none on a free gable. */
  paired?: boolean;
  /**
   * Gull Britannia: (level12) a level row keeps its outline's base, eaves and floors: its houses stand exactly where the one long
   * house stood, whatever road is behind them, and whoever builds them gives each the outline's fit to its street (src/render/dart.ts).
   */
  stand?: boolean;
  /**
   * Gull Britannia: (level12) how wide the houses of a level row are where that is known better than HOUSE_AIM_M: the least, the
   * most and the usual (m), and what an odd number of houses costs beside a metre off the usual (pairs and rows of four:
   * src/render/fabric/levelRows.ts). Only for a row that is drawn level; one the hill steps is cut as it always was.
   */
  width?: { readonly min: number; readonly max: number; readonly aim: number; readonly odd: number };
}

/** Gull Britannia: (level12) the bearing most of a ring's wall runs on (a unit vector), the long walls counting for most. */
function wallAxis(ring: readonly P2[]): P2 {
  let c = 0;
  let s = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    const [e, n] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(e, n);
    const t = 2 * Math.atan2(n, e);
    c += l * l * Math.cos(t);
    s += l * l * Math.sin(t);
  });
  const t = Math.atan2(s, c) / 2;
  return [Math.cos(t), Math.sin(t)];
}

/** Gull Britannia: (level12) how much of its box, square to the row's walls, a house's ring fills. */
function fillOf(ring: readonly P2[], [c, s]: P2): number {
  const us = ring.map((p) => p[0] * c + p[1] * s);
  const vs = ring.map((p) => p[1] * c - p[0] * s);
  return ringArea(ring) / ((Math.max(...us) - Math.min(...us)) * (Math.max(...vs) - Math.min(...vs)) || 1);
}

/** Gull Britannia: (level12) how many houses a level row this long is, by its street's own widths; undefined where none fits. */
export function housesIn(L: number, w: NonNullable<TerraceOptions['width']>): number | undefined {
  let best: number | undefined;
  let least = Infinity;
  for (let n = Math.max(2, Math.ceil(L / w.max)); n <= Math.floor(L / w.min); n++) {
    const cost = Math.abs(L / n - w.aim) + (n % 2 ? w.odd : 0);
    if (cost < least) [least, best] = [cost, n];
  }
  return best;
}

/** Why an outline is not split (for the tests and the report), or undefined when it is. */
export type Refusal = 'small' | 'class' | 'named' | 'landmark' | 'perched' | 'anchor' | 'given' | 'shape' | 'deep' | 'irregular' | 'cuts' | 'level' | 'steep';

/** The ground along a long side of the outline, `out` m outside it, every 1.5 m: [arc length on the spine, ground, on a road]. */
function sideSamples(chain: readonly P2[], spine: Spine, s: Surfaces, out = 1.2): { u: number; g: number; road: boolean }[] {
  const res: { u: number; g: number; road: boolean }[] = [];
  for (let i = 1; i < chain.length; i++) {
    const a = chain[i - 1]!;
    const b = chain[i]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.5) continue;
    // Outward is to the right of a counter-clockwise ring's edge.
    const oe = (b[1] - a[1]) / len;
    const on = -(b[0] - a[0]) / len;
    for (let q = 0.75; q < len - 0.3; q += 1.5) {
      const p = lerp(a, b, q / len);
      const e = p[0] + oe * out;
      const n = p[1] + on * out;
      res.push({ u: spine.param(p), g: faceGround(s, e, n), road: s.surfaceAt(e, n) !== undefined });
    }
  }
  return res;
}

/** Most the spine may turn, end to end (deg): a terrace round a bend, not a block round a corner. */
export const MAX_TURN_DEG = 75;

/** Decide whether a building is a terrace on a slope; if so, its houses. */
export function planTerrace(bd: TerraceSource, s: Surfaces, opt: TerraceOptions = {}): Terrace | Refusal {
  if (bd.r.length < 4) return 'small';
  if (!TERRACE_CLASSES.has(bd.c)) return 'class';
  if (bd.n) return 'named';
  const ccw = area2(bd.r) >= 0;
  const ring: P2[] = (ccw ? [...bd.r] : [...bd.r].reverse()) as P2[];
  const flags = bd.w ? (ccw ? [...bd.w] : [...bd.w].reverse().slice(1).concat([...bd.w].reverse()[0]!)) : [];
  const spine = spineOf(ring);
  if (!spine) return 'shape';
  const L = spine.L;
  const A = ringArea(ring);
  // Mean depth across.
  const W = A / L;
  if (L < MIN_LENGTH_M) return 'small';
  if (L < MIN_ASPECT * W) return 'shape';
  if (W > MAX_DEPTH_M) return 'deep';
  // How far it turns: the tangents at 15% and 85% of its length (the ends' jogs left out).
  const t0 = spine.at(0.15 * spine.L).t;
  const t1 = spine.at(0.85 * spine.L).t;
  const turn = Math.acos(Math.max(-1, Math.min(1, t0[0] * t1[0] + t0[1] * t1[1])));
  if ((turn * 180) / Math.PI > MAX_TURN_DEG) return 'irregular';
  if (opt.landmark?.(ring)) return 'landmark';
  if (opt.given?.(bd)) return 'given';
  if (perched(ring) || perchNear(ring)) return 'perched';
  if (opt.anchors?.some(([e, n]) => distToRing(ring, e, n) < (opt.anchorMargin ?? ANCHOR_MARGIN_M))) return 'anchor';
  // Gull Britannia (kingswear4): a terrace let in only by the nearer anchor margin is drawn level too (below).
  const nearAnchor = opt.anchors?.some(([e, n]) => distToRing(ring, e, n) < ANCHOR_MARGIN_M) ?? false;

  // The fall: the ground along each long side fitted with a line; the street side (more road along it) leads.
  const sides = spine.chains.map((c) => sideSamples(c, spine, s));
  if (sides.some((ss) => ss.length < 3)) return 'shape';
  const roadShare = sides.map((ss) => ss.filter((x) => x.road).length / ss.length);
  const slopes = sides.map((ss) => slopeOf(ss.map((x) => x.u), ss.map((x) => x.g)));
  const street = roadShare[0]! >= 0.3 || roadShare[1]! >= 0.3 ? (roadShare[1]! > roadShare[0]! ? 1 : 0) : -1;
  const slope = street >= 0 ? slopes[street]! : (slopes[0]! + slopes[1]!) / 2;
  // Both sides must agree on the direction (a terrace across a hill has one side cut into it, but both fall along it).
  // Gull Britannia (kingswear4): with `level`, a terrace that does not fall is split all the same, at one level.
  // (A listed row given its level is level whatever the ground about it does.)
  const level = !!opt.level || opt.levelAt !== undefined;
  let flat = (!!opt.level && nearAnchor) || opt.levelAt !== undefined;
  if (Math.sign(slopes[0]!) !== Math.sign(slopes[1]!)) {
    if (!level) return 'level';
    flat = true;
  }
  const fall = Math.abs(slope) * L;
  if (fall < MIN_FALL_M) {
    if (!level) return 'level';
    flat = true;
  }

  // How many houses: about HOUSE_AIM_M wide, more where the street is steep, all within the width range.
  const nMin = Math.ceil(L / HOUSE_MAX_M);
  const nMax = Math.floor(L / HOUSE_MIN_M);
  if (nMax < 2) return 'small';
  let N = Math.max(Math.round(L / HOUSE_AIM_M), Math.ceil(fall / MAX_STEP_M));
  N = Math.min(nMax, Math.max(nMin, N, 2));
  if (flat && opt.width) N = housesIn(L, opt.width) ?? N; // Gull Britannia: (level12)

  // The cuts, even along the spine and square to it; each must cross the outline exactly twice, not much deeper or
  // shallower than the outline is on average. A piece much smaller than the others (the outline tapers or jogs at an
  // end) is merged into its neighbour. The pieces must fill the outline exactly (no cut crosses another inside it).
  // A cut that would cross a jog or a passage in the outline moves along by up to 1.5 m to clear it.
  const fits = (k: Cut) => {
    const x = crossingsOf(ring, k);
    if (x.length !== 2) return false;
    const across = Math.hypot(x[1]![0] - x[0]![0], x[1]![1] - x[0]![1]);
    // Gull Britannia (kingswear4): a level terrace may taper further (Kingswear's terrace over the yard narrows to a point).
    return across <= 1.6 * W + 1 && across >= (flat ? 0.25 : 0.5) * W;
  };
  let cuts: Cut[] = [];
  // Gull Britannia: (level12) the row's own axis, the way the spine runs, and the outline's two ends along it (`square`).
  let axis: { t: P2; lo: number; hi: number } | undefined;
  if (flat && opt.square && ((turn * 180) / Math.PI < SQUARE_TURN_DEG || L < PLAIN_MOST_M)) {
    let t = wallAxis(ring);
    const [a, b] = [spine.pts[0]!, spine.pts[spine.pts.length - 1]!];
    if ((b[0] - a[0]) * t[0] + (b[1] - a[1]) * t[1] < 0) t = [-t[0], -t[1]];
    const on = ring.map((p) => p[0] * t[0] + p[1] * t[1]);
    axis = { t, lo: Math.min(...on), hi: Math.max(...on) };
  }
  for (let i = 1; i < N; i++) {
    let found: Cut | undefined;
    for (const off of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const at = (L * i) / N + off;
      let { p, t } = spine.at(at);
      if (axis) {
        const d = axis.lo + ((axis.hi - axis.lo) * i) / N + off - (p[0] * axis.t[0] + p[1] * axis.t[1]);
        t = axis.t;
        p = [p[0] + t[0] * d, p[1] + t[1] * d];
      }
      const k = { c: p, t, s: at };
      if (fits(k)) {
        found = k;
        break;
      }
    }
    if (!found) return 'cuts';
    cuts.push(found);
  }
  const pieces = (cs: Cut[]) => {
    const out: P2[][] = [];
    for (let i = 0; i <= cs.length; i++) {
      let r: P2[] = [...ring];
      if (i > 0) r = clipHalf(r, (p) => side(cs[i - 1]!, p));
      if (i < cs.length && r.length) r = clipHalf(r, (p) => -side(cs[i]!, p));
      out.push(tidy(r));
    }
    return out;
  };
  let rings = pieces(cuts);
  for (;;) {
    const areas = rings.map(ringArea);
    const med = median(areas);
    const small = areas.findIndex((a) => a < 0.45 * med);
    if (small < 0 || cuts.length === 0) break;
    const left = small > 0 ? areas[small - 1]! : Infinity;
    const right = small < areas.length - 1 ? areas[small + 1]! : Infinity;
    const drop = left <= right ? small - 1 : small;
    cuts = cuts.filter((_, j) => j !== drop);
    rings = pieces(cuts);
  }
  if (rings.length < 2 || rings.some((r) => r.length < 3)) return 'cuts';
  if (Math.abs(rings.reduce((a, r) => a + ringArea(r), 0) - A) > 0.005 * A) return 'cuts';

  if (flat && opt.square && L < PLAIN_MOST_M && rings.some((r) => fillOf(r, wallAxis(ring)) < PLAIN_FILL)) return 'irregular'; // Gull Britannia: (level12)

  // Each house's edges: on a cut (a party wall between houses), else on one of the parent's edges (its flag kept).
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
      if (d < bd2) [bd2, best] = [d, i];
    }
    return best;
  };

  // Heights. The storey height of the parent's window grid; its eaves as drawn.
  const eaves0 = bd.s ? (bd.e ?? bd.t) : bd.t;
  const eavesP = opt.eaves ?? eaves0;
  const storeyH = bd.f ? Math.max(2.4, (eaves0 - bd.b) / bd.f) : STOREY;
  const bounds = [0, ...cuts.map((k) => k.s), L];
  const houses = rings.map((r, i) => {
    const cut: number[] = [];
    const w: string[] = [];
    for (let j = 0; j < r.length; j++) {
      const a = r[j]!;
      const b = r[(j + 1) % r.length]!;
      const on = cuts.findIndex((k) => Math.abs(side(k, a)) < 1e-5 && Math.abs(side(k, b)) < 1e-5);
      cut.push(on);
      w.push(on >= 0 ? '1' : flags[parentEdge(a, b)] === '1' ? '1' : '0');
    }
    // The street level of this house: the ground at its street side (else both sides), 1.2 m out, median.
    const lo = bounds[i]!;
    const hi = bounds[i + 1]!;
    // On the street side, the road's own surface where the samples find it (not a garden below a wall).
    const pick = sides.flatMap((ss, k) => (street < 0 || k === street ? ss : [])).filter((x) => x.u >= lo - 0.2 && x.u <= hi + 0.2);
    const onRoad = pick.filter((x) => x.road);
    const use = street >= 0 && onRoad.length ? onRoad : pick;
    const raw = use.length ? median(use.map((x) => x.g)) : median(r.map(([e, n]) => s.groundAt(e, n)));
    let b = Infinity;
    for (let j = 0; j < r.length; j++) {
      const a = r[j]!;
      const c = r[(j + 1) % r.length]!;
      b = Math.min(b, s.groundAt(a[0], a[1]), s.groundAt((a[0] + c[0]) / 2, (a[1] + c[1]) / 2));
    }
    return { i, ring: r, cut, w: w.join(''), raw, high: use.length ? Math.max(...use.map((x) => x.g)) : raw, weight: Math.max(1, use.length), level: raw, b, d: bearingOf(spine.at((lo + hi) / 2).t) };
  });
  // The street steps one way along a terrace: the houses' levels made monotone in the direction of the fall (pooled
  // where a sample disagrees with its neighbours), so no house stands above the one uphill of it.
  const mono = flat ? houses.map(() => opt.levelAt ?? median(houses.map((h) => h.raw))) : monotone(houses.map((h) => h.raw), houses.map((h) => h.weight), slope >= 0 ? 1 : -1);
  for (const h of houses) {
    h.level = mono[h.i]!;
    h.b = Math.max(bd.b, Math.min(h.b, h.level));
  }
  // A step of a storey or more between neighbours: the street jumps (a wall, a flight of steps), or the houses would
  // have to be narrower than houses are. Left whole.
  for (let i = 1; i < houses.length; i++) if (Math.abs(houses[i]!.level - houses[i - 1]!.level) >= MAX_NEIGHBOUR_STEP_M) return 'steep';
  // The roof: the parent's rise when its ridge already runs along the terrace, else about 35° over half the depth (at
  // most the parent's own rise, when it has a pitched roof).
  const last = spine.pts[spine.pts.length - 1]!;
  const overall = bearingOf([last[0] - spine.pts[0]![0], last[1] - spine.pts[0]![1]]);
  const along = bd.s === 'g' && bd.d !== undefined && Math.abs(((((bd.d - overall) % 180) + 270) % 180) - 90) < 20;
  const pitched = (bd.s === 'g' || bd.s === 'h') && bd.t > eaves0;
  const natural = Math.min(4, Math.max(1.5, 0.7 * (W / 2)));
  const rise = along && pitched ? Math.min(bd.t - eaves0, 0.9 * W) : pitched ? Math.min(natural, Math.max(1.5, bd.t - eaves0)) : natural;
  // No house's eaves above the parent's; on a flat-topped parent (the data's top is the roofs' mean), no ridge more
  // than half a roof above that top.
  const cap = pitched ? eavesP : eavesP - rise / 2;
  // Every house shows the same storeys at its street: counted at the highest house, at least two.
  const top = Math.max(...houses.map((h) => h.level));
  const storeys = opt.storeys ?? Math.max(2, Math.round((cap - top) / storeyH));
  // Where the parent is lower than that at its high end, the whole staircase is let down together (so the steps
  // stay) until the highest house's eaves meet the cap; never so far that a front's eaves come within MIN_FRONT_M +
  // 0.3 m of its pavement (streetFit would raise it again).
  const shift = opt.storeys ? 0 : Math.max(0, Math.min(top + storeys * storeyH - cap, storeys * storeyH - MIN_FRONT_M - 0.3));
  // Gull Britannia: (the lead, review 6 W-14) a level row let down so far that its ground floor is in the ground at
  // its street shows no door there, and where the parent's base stops the floors short the floor above has no room
  // under the eaves either: a blank wall (the cottages on Kingswear's Square). Where the street is level along the
  // row, the row stands at it, on the street's highest ground (a step up to a door where it is lower), with the
  // storeys its front holds. Drawing only: no eaves, roof or base changes.
  const streetHigh = Math.max(...houses.map((h) => h.high));
  // Gull Britannia: (level12) with `stand` the row has the heights of the long house it was: the builder fits that to its street
  // (src/render/dart.ts) and every house takes its lift and its floors. So no eaves moves, and no ridge but over a flat top.
  const stand = flat && !!opt.stand;
  const standE = pitched ? eaves0 : eaves0 - rise / 2;
  const atStreet = flat && !opt.storeys && shift > LET_DOWN_MAX_M && streetHigh - top <= STREET_LEVEL_M;
  const out: House[] = houses.map((h) => {
    const same = { i: h.i, k: houseNumber(bd.k ?? 0, h.i), ring: h.ring, w: h.w, cut: h.cut.map((c) => c >= 0), d: h.d, stack: h.ring.map(() => false), next: h.ring.map(() => undefined) };
    if (stand) return { ...same, b: bd.b, e: standE, t: standE + rise, f: bd.f ?? 0 };
    const own = opt.storeysOf?.(h.i);
    const e = own ? h.level + own * storeyH : h.level + storeys * storeyH - shift;
    let f = Math.max(1, (e - h.b) / storeyH);
    let datum = Math.max(bd.b, h.level - (own ? 0 : shift));
    if (atStreet && !own) {
      datum = Math.max(bd.b, streetHigh);
      const front = e - datum;
      // A top floor's window wants 0.81 of a storey under the eaves, a ground floor's 0.94.
      const room = (n: number) => (n === 1 ? 0.94 : n - 0.19);
      let n = storeys;
      while (n > 1 && room(n) * LOW_STOREY_M > front) n--;
      const each = Math.min(Math.max(front / n, LOW_STOREY_M), storeyH, front / room(n));
      f = Math.max(1, (e - h.b) / each);
    }
    return { ...same, b: h.b, e, t: e + rise, f, ...(flat ? { datum } : {}) };
  });
  // Party walls and stacks: on a cut, the taller house (the first on a tie) builds the wall above its neighbour's roof
  // and carries the stack; at the terrace's ends a gable on the parent's party wall has a stack, as has one end of a
  // terrace standing alone. Cut j lies between houses j and j + 1.
  const anyParty = flags.includes('1');
  for (const h of out) {
    const src = houses[h.i]!;
    for (let j = 0; j < h.ring.length; j++) {
      const a = h.ring[j]!;
      const b = h.ring[(j + 1) % h.ring.length]!;
      const on = src.cut[j]!;
      if (on >= 0) {
        const nb = out[on === h.i ? h.i + 1 : on]!;
        const taller = h.e > nb.e + 0.05 || (Math.abs(h.e - nb.e) <= 0.05 && h.i < nb.i);
        h.next[j] = h.e > nb.e + 0.05 ? nb.i : 'hidden';
        // (level12) A pair's stack is on the wall its two houses share; an odd house at the end shares the last.
        h.stack[j] = taller && (!opt.paired || on % 2 === 0 || on === out.length - 2);
      } else if (h.i === 0 || h.i === out.length - 1) {
        // An end wall: across the terrace (square to the spine where it meets it).
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const t = spine.at(spine.param(lerp(a, b, 0.5))).t;
        const across = len > 0 && Math.abs(((b[0] - a[0]) * t[0] + (b[1] - a[1]) * t[1]) / len) < 0.5;
        if (across && len > 2 && (h.w[j] === '1' || (!anyParty && h.i === 0 && !opt.paired))) h.stack[j] = true;
      }
    }
  }
  return { houses: out, storeys, fall, length: L, shift, cap, stand };
}

/** Within PERCH_MARGIN_M of a mission perch (src/render/fabric/streetFit.ts PERCHED). */
function perchNear(ring: readonly P2[]): boolean {
  return PERCHED.some(([e, n]) => distToRing(ring, e, n) < PERCH_MARGIN_M);
}

/**
 * Gull Britannia: (facades) the house on the other side of a cut (edge `edge` of `h`): the one whose ring has the same
 * edge the other way round. A wall marked 'hidden' is drawn from that house's roof up all the same: the plan compares
 * eaves, but a deeper neighbour has a higher ridge and a shallower one a lower, so the gable above a lower roof showed a
 * hole where the wall was left out (tests/fabric/facadeAudit.test.ts, holes).
 */
export function acrossCut(houses: readonly House[], h: House, edge: number): House | undefined {
  const a = h.ring[edge]!;
  const b = h.ring[(edge + 1) % h.ring.length]!;
  const near = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
  return houses.find((o) => o !== h && o.ring.some((p, j) => near(p, b) && near(o.ring[(j + 1) % o.ring.length]!, a)));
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
