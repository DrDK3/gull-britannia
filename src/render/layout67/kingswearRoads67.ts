/**
 * Gull Britannia (kingswear6; owner, 14 Dec 2026: "Train lines are not drawn or configured correctly."): Kingswear's
 * roads of track in June 1967, laid out as a railway is, from the record (docs/1967/kingswear6.md).
 *
 * The earlier passes kept today's map lines (the Dart Valley Railway's relaying of 1976 and later) and added the yard's
 * sidings as straight pieces. Laid side by side they were not a railway: the release road ran 3.1 m from platform 1's
 * road (the trains' bodies 0.2 m apart) and through the train shed's outer wall; the wharf-side road came within 1.6 m
 * of the release road without a point; a siding began in mid-air; roads met each other at angles of 10 to 25 degrees
 * with no turnout; three of today's roads north of Waterhead Creek lay 1.8 to 4 m beside the running line where the
 * sheet of about 1960 has one siding; and the wharf's lines joined nothing.
 *
 * Here every road but the running line (platform 1's road and the single line north, today's map: their course is the
 * list entry's and the 1960 sheet's) is made from rules a permanent way engineer would use:
 *   - parallel roads stand at 3.40 m between centres (11 ft 2 in: the standard gauge, two rail heads and a six-foot);
 *   - a road leaves another tangent to it, by a turnout whose curve is never sharper than about 1 in 6, and comes back
 *     the same way (the S of a crossover is the two curves of its turnouts);
 *   - a siding's line through its points is a smooth curve, not a chain of straights.
 * Pure: no three.js, no DOM. Frame: metres east (e) and north (n) of the Royal Dart Yacht Club.
 */

export type P2 = readonly [number, number];

/** Between the centres of two parallel roads (m): 1.435 gauge + 0.07 two rail heads... + the six-foot (1.829 m). */
export const TRACK_CENTRES = 3.4;

/** A polyline with distance along it, a smoothed tangent and a signed offset (positive to the left, going along). */
export class Spine {
  readonly pts: P2[];
  readonly cum: number[];
  readonly len: number;

  constructor(pts: readonly P2[]) {
    this.pts = pts.map((p) => [p[0], p[1]] as const);
    this.cum = [0];
    for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1]! + Math.hypot(this.pts[i]![0] - this.pts[i - 1]![0], this.pts[i]![1] - this.pts[i - 1]![1]));
    this.len = this.cum[this.cum.length - 1]!;
  }

  point(s: number): { e: number; n: number } {
    const x = Math.max(0, Math.min(this.len, s));
    let lo = 0;
    let hi = this.cum.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (this.cum[m]! <= x) lo = m;
      else hi = m;
    }
    const seg = this.cum[hi]! - this.cum[lo]! || 1;
    const f = (x - this.cum[lo]!) / seg;
    const a = this.pts[lo]!;
    const b = this.pts[hi]!;
    return { e: a[0] + (b[0] - a[0]) * f, n: a[1] + (b[1] - a[1]) * f };
  }

  /** The unit tangent at s, read over ±w m (a polyline's corner is a short curve to what is laid along it). */
  tangent(s: number, w = 4): { ue: number; un: number } {
    const a = this.point(s - w);
    const b = this.point(s + w);
    const l = Math.hypot(b.e - a.e, b.n - a.n) || 1;
    return { ue: (b.e - a.e) / l, un: (b.n - a.n) / l };
  }

  /** The nearest point: its s and the signed distance (positive to the left of the way along). */
  project(e: number, n: number): { s: number; d: number } {
    let best = { s: 0, d: Infinity, sd: 0 };
    for (let i = 1; i < this.pts.length; i++) {
      const [ae, an] = this.pts[i - 1]!;
      const [be, bn] = this.pts[i]!;
      const de = be - ae;
      const dn = bn - an;
      const L2 = de * de + dn * dn || 1;
      const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / L2));
      const pe = ae + de * t;
      const pn = an + dn * t;
      const d = Math.hypot(e - pe, n - pn);
      if (d < best.d) best = { s: this.cum[i - 1]! + t * Math.sqrt(L2), d, sd: Math.sign(de * (n - an) - dn * (e - ae)) || 1 };
    }
    return { s: best.s, d: best.d * best.sd };
  }

  /** The point `d` m to the left of s (the tangent read over ±w). */
  offset(s: number, d: number, w = 4): P2 {
    const p = this.point(s);
    const t = this.tangent(s, w);
    return [p.e - t.un * d, p.n + t.ue * d];
  }
}

/** An offset that eases from d0 at s0 to d1 at s1 along a half cosine: tangent to both, its sharpest slope π·Δd/(2L). */
export function ease(d0: number, d1: number, s0: number, s1: number): (s: number) => number {
  return (s) => {
    if (s <= s0) return d0;
    if (s >= s1) return d1;
    const t = (s - s0) / (s1 - s0);
    return d0 + ((d1 - d0) * (1 - Math.cos(Math.PI * t))) / 2;
  };
}

/** The length (m) an ease of Δd must have for its sharpest slope to be 1 in `k`. */
export function easeLength(dd: number, k: number): number {
  return (Math.PI * Math.abs(dd) * k) / 2;
}

/** A road laid at offset d(s) from the spine, from s0 to s1, a point every `step` m (and at both ends). */
export function offsetRoad(spine: Spine, s0: number, s1: number, d: (s: number) => number, step = 2, w = 4): P2[] {
  const out: P2[] = [];
  const dir = s1 >= s0 ? 1 : -1;
  const L = Math.abs(s1 - s0);
  const k = Math.max(1, Math.ceil(L / step));
  for (let i = 0; i <= k; i++) {
    const s = s0 + (dir * L * i) / k;
    out.push(spine.offset(s, d(s), w));
  }
  return out;
}

/**
 * A smooth curve (a cubic Hermite chain) through the given points, a point about every `step` m. `t0`, `t1`: unit
 * tangents at the ends where the road must be tangent to another (a turnout); elsewhere Catmull-Rom's.
 */
export function smoothRoad(via: readonly P2[], t0?: { ue: number; un: number }, t1?: { ue: number; un: number }, step = 2): P2[] {
  const n = via.length;
  const tan: { e: number; n: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = via[Math.max(0, i - 1)]!;
    const b = via[Math.min(n - 1, i + 1)]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    tan.push({ e: (b[0] - a[0]) / l, n: (b[1] - a[1]) / l });
  }
  if (t0) tan[0] = { e: t0.ue, n: t0.un };
  if (t1) tan[n - 1] = { e: t1.ue, n: t1.un };
  const out: P2[] = [[via[0]![0], via[0]![1]]];
  for (let i = 1; i < n; i++) {
    const a = via[i - 1]!;
    const b = via[i]!;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ta = tan[i - 1]!;
    const tb = tan[i]!;
    const k = Math.max(1, Math.ceil(L / step));
    for (let j = 1; j <= k; j++) {
      const t = j / k;
      const h00 = 2 * t ** 3 - 3 * t ** 2 + 1;
      const h10 = t ** 3 - 2 * t ** 2 + t;
      const h01 = -2 * t ** 3 + 3 * t ** 2;
      const h11 = t ** 3 - t ** 2;
      out.push([h00 * a[0] + h10 * L * ta.e + h01 * b[0] + h11 * L * tb.e, h00 * a[1] + h10 * L * ta.n + h01 * b[1] + h11 * L * tb.n]);
    }
  }
  return out;
}

/** The sharpest radius (m) along a line, read over chords of `span` m (a turnout's curve, a siding's bend). */
export function sharpestRadius(line: readonly P2[], span = 6): number {
  const sp = new Spine(line);
  let r = Infinity;
  for (let s = span; s <= sp.len - span; s += 1) {
    const a = sp.tangent(s - span / 2, span / 2);
    const b = sp.tangent(s + span / 2, span / 2);
    const da = Math.abs(Math.atan2(a.ue * b.un - a.un * b.ue, a.ue * b.ue + a.un * b.un));
    if (da > 1e-6) r = Math.min(r, span / da);
  }
  return r;
}

/** A pose: where, and the compass heading (rad, clockwise from north). */
export interface Pose {
  e: number;
  n: number;
  h: number;
}
/** A piece of a road laid from a pose: a straight of `L` m, or an arc of radius `R` turning `deg` (positive clockwise). */
export type Piece = { L: number } | { R: number; deg: number };

/** The road laid piece by piece from a pose, a point about every `step` m; and the pose it ends in. */
export function lay(from: Pose, pieces: readonly Piece[], step = 1): { line: P2[]; end: Pose } {
  const line: P2[] = [[from.e, from.n]];
  let { e, n, h } = from;
  for (const p of pieces) {
    const len = 'L' in p ? p.L : (p.R * Math.abs(p.deg) * Math.PI) / 180;
    const k = Math.max(1, Math.ceil(len / step));
    const dh = 'L' in p ? 0 : (((p.deg * Math.PI) / 180) / k);
    for (let i = 0; i < k; i++) {
      // Along the chord of each little arc: the heading at its middle.
      const hm = h + dh / 2;
      e += Math.sin(hm) * (len / k);
      n += Math.cos(hm) * (len / k);
      h += dh;
      line.push([e, n]);
    }
  }
  return { line, end: { e, n, h } };
}

/** Where a road stands on a spine at s: its pose going along (the tangent read over ±w m). */
export function poseOn(sp: Spine, s: number, w = 2): Pose {
  const p = sp.point(s);
  const t = sp.tangent(s, w);
  return { e: p.e, n: p.n, h: Math.atan2(t.ue, t.un) };
}

/** The angle from a to b (rad), in (-π, π]. */
function turn(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  return d;
}

/**
 * The run on into another road: from a pose, a straight then an arc of radius R that lands on `into` tangent to it
 * (a trailing turnout's curve). The straight's length is found so the road ends on `into`; returns the line, or
 * undefined when no straight of up to `maxL` m does it.
 */
export function runInto(from: Pose, into: Spine, R: number, maxL = 300): P2[] | undefined {
  const tryL = (L: number): { d: number; line: P2[] } => {
    // The arc turns the road to the heading `into` has where the straight ends, nearly: two passes settle it.
    let deg = 0;
    let res = lay(from, [{ L }, { R, deg: 0.001 }]);
    for (let k = 0; k < 4; k++) {
      const q = into.project(res.end.e, res.end.n);
      const t = into.tangent(q.s, 2);
      deg = (turn(from.h, Math.atan2(t.ue, t.un)) * 180) / Math.PI;
      res = lay(from, [{ L }, { R, deg }]);
    }
    return { d: into.project(res.end.e, res.end.n).d, line: res.line };
  };
  let lo = 0;
  let hi = maxL;
  const dl = tryL(lo).d;
  const dh = tryL(hi).d;
  if (Math.sign(dl) === Math.sign(dh)) return undefined;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (Math.sign(tryL(m).d) === Math.sign(dl)) lo = m;
    else hi = m;
  }
  return tryL((lo + hi) / 2).line;
}

/**
 * A branch out of a road by a turnout and a reverse curve to run parallel to a line (`axis`: a point and a heading),
 * `off` m to its right (negative: left), then straight on to `toLen` m along the axis from its point. Both curves have
 * radius R; the first's angle is found so the branch comes to the offset.
 */
export function branchTo(toe: Pose, R: number, axis: Pose, off: number, toLen: number): P2[] {
  const side = (p: { e: number; n: number }) => (p.e - axis.e) * Math.cos(axis.h) - (p.n - axis.n) * Math.sin(axis.h);
  const make = (a: number) => {
    const sgn = Math.sign(off) || 1;
    const b = a + (sgn * (turn(axis.h, toe.h) * 180)) / Math.PI;
    return lay(toe, [{ R, deg: sgn * a }, { R, deg: -sgn * b }]);
  };
  let lo = Math.max(0, (-(Math.sign(off) || 1) * turn(axis.h, toe.h) * 180) / Math.PI) + 0.01;
  let hi = 40;
  for (let k = 0; k < 50; k++) {
    const m = (lo + hi) / 2;
    if (Math.abs(side(make(m).end)) < Math.abs(off)) lo = m;
    else hi = m;
  }
  const r = make((lo + hi) / 2);
  const along = (r.end.e - axis.e) * Math.sin(axis.h) + (r.end.n - axis.n) * Math.cos(axis.h);
  const rest = Math.max(0.5, toLen - along);
  return [...r.line, ...lay({ ...r.end, h: axis.h }, [{ L: rest }]).line.slice(1)];
}

/**
 * Platform 1's road and the running line as one path from the buffers, its corners eased: the map's line is straight
 * pieces between nodes 10 to 20 m apart, with corners of up to 6 degrees, which laid as rail are kinks. Each point is
 * the mean of the line over ±`w` m (no further than to the buffers); the buffer stop does not move, the line moves by
 * at most about 0.2 m, and beyond `from` m it fades back to the map's own line by `to` m.
 */
export function easeMain(pts: readonly P2[], w = 8, from = 900, to = 1000): P2[] {
  const sp = new Spine(pts);
  const out: P2[] = [];
  const end = Math.min(to, sp.len);
  for (let s = 0; s <= end + 1e-6; s += 2) {
    const r = Math.min(w, s);
    let e = 0;
    let n = 0;
    let c = 0;
    for (let x = s - r; x <= s + r + 1e-6; x += 0.5) {
      const p = sp.point(x);
      e += p.e;
      n += p.n;
      c++;
    }
    const p = sp.point(s);
    const f = s <= from ? 1 : Math.max(0, (to - s) / (to - from));
    out.push([p.e + (e / c - p.e) * f, p.n + (n / c - p.n) * f]);
  }
  // On beyond: the map's own nodes.
  for (let i = 0; i < pts.length; i++) if (sp.cum[i]! > end + 1) out.push([pts[i]![0], pts[i]![1]]);
  return out;
}

/** A road of the plan as made: its id and its line from the buffer (or the station) end outwards. */
export interface Laid {
  id: string;
  line: P2[];
}

/**
 * What the record gives for each road, in the game's frame. `at` are points the road passes (positions read from the
 * 25-inch sheet of about 1904, the six-inch National Grid sheet of about 1960 and today's map, each registered to the
 * game's frame within 2 m; docs/1967/kingswear6.md §2), not lines to be copied.
 */
export const PLAN_1967 = {
  /** The release crossover's toe on platform 1's road: an engine stands short of it, its coaches beyond (E). */
  crossoverToe: [68.8, 104.4] as P2,
  /** The release road ends where it runs on as the second road over Waterhead bridge (V: the bridge of 1928 is double). */
  releaseEnd: [226.5, 361.8] as P2,
  /** The second road over the bridge becomes the Hoodown siding at the heel of the crossover north of the bridge (A: no
   * point on the bridge's deck, n 358 to 396). */
  hoodownHeel: [229.4, 452] as P2,
  /** The Hoodown siding: widest beside the running line here (E: the c. 1960 sheet's pair, about 8 to 12 m apart), and
   * back into it by a trailing point here (E: both sheets draw the roads closing in between n 560 and 600). */
  hoodownWide: 8.0,
  hoodownWideFrom: [228.0, 505] as P2,
  hoodownJoin: [233.0, 590] as P2,
  /** The wharf-side road: a dead end at its south end by the goods shed's yard (E: 1904), into the release road here. */
  wharfSideFrom: [82.0, 121.4] as P2,
  wharfSideJoin: [196, 230] as P2,
  /** Platform 2's road: as today's map at the island (E: a "Platform No. 2" on the 1961 diagram); north of the island it
   * runs back into the running line at the throat (today's map's junction). */
  platform2From: [54.7, 82.0] as P2,
  platform2EaseFrom: [218.5, 252] as P2,
  platform2Join: [229.8, 352.8] as P2,
  /** The back siding under Fore Street's wall, out of platform 2's road (A, as kingswear2 had it). */
  backSiding: [[136.0, 138.5], [156.4, 151.9], [168.4, 160.8], [183.5, 172.8], [199.3, 186.7]] as P2[],
  /** The turntable road, out of platform 2's road to the turntable's bridge (E: the 65 ft table of 1928 at (232, 244)). */
  turntableFrom: [198.0, 207.0] as P2,
  /** The carriage sidings and the yard's roads: a ladder off platform 2's road towards Waterhead (E: the fan on the
   * c. 1960 sheet, between the turntable and the creek; the number of roads and their stops are A). The first turns out
   * of platform 2's road here onto the fan's heading; each of the others leaves the road before it `toe` m from that
   * road's own toe and runs `gap` m to the right of it; `stop` is each buffer stop's distance along the fan. */
  fan: {
    from: [216.0, 244.0] as P2,
    heading: 27,
    radius: 120,
    gap: 3.6,
    roads: [
      { id: 'carriage-1', toe: 0, stop: 50 },
      { id: 'carriage-2', toe: 20, stop: 50 },
      { id: 'yard-1', toe: 23, stop: 46 },
    ],
  },
  /** The wharf's line along the river wall, from the flush rails in the wharf's setts (./plan.ts WHARF_ROAD) north into
   * the release road (E: on the 1904 sheet the roads along the wall run north and close in with the rest at about n 290):
   * a long curve from the setts' heading onto the wall's, a straight, then a trailing turnout's curve into the release
   * road. It takes over from the setts at their last bend (./plan.ts WHARF_ROAD ends there). */
  wharf: { from: [100.0, 153.0] as P2, heading: 59.7, bend: { R: 150, deg: -17 }, along: 55, into: 180 },
} as const;

/** A turnout's sharpest slope on an ease: 1 in this (a yard's short turnouts are 1 in 6 to 1 in 8). */
const TURNOUT_K = 7;

/**
 * The roads of 1967, given platform 1's road and the running line as one path from platform 1's buffers north (the
 * map's lines, kept). `p2map` is today's platform 2 road (its offset from platform 1's road is kept along the island,
 * whose east face it serves).
 */
export function roads1967(mainLine: readonly P2[], p2map?: readonly P2[]): Laid[] {
  const P = PLAN_1967;
  const main = new Spine(mainLine);
  const sAt = (p: P2) => main.project(p[0], p[1]).s;
  const out: Laid[] = [];
  const C = TRACK_CENTRES;

  // The crossover and the release road (river side, left of the way out): one road eased out to 3.4 m.
  const sCx = sAt(P.crossoverToe);
  const cxLen = easeLength(C, TURNOUT_K) + 6;
  const release = ease(0, C, sCx, sCx + cxLen);
  out.push({ id: 'crossover', line: offsetRoad(main, sCx, sCx + cxLen, release) });
  const sRelEnd = sAt(P.releaseEnd);
  out.push({ id: 'release', line: offsetRoad(main, sCx + cxLen, sRelEnd, () => C) });

  // The second road over the bridge, then the crossover back to the running line north of the bridge, and the siding.
  const sHeel = sAt(P.hoodownHeel);
  out.push({ id: 'over-bridge', line: offsetRoad(main, sRelEnd, sHeel, () => C) });
  const sToe = sHeel - cxLen;
  const sWide = sAt(P.hoodownWideFrom);
  const sJoin = sAt(P.hoodownJoin);
  const outLen = easeLength(P.hoodownWide - C, TURNOUT_K);
  const backLen = easeLength(P.hoodownWide, TURNOUT_K);
  const hood = (s: number): number => (s <= sHeel ? ease(0, C, sToe, sHeel)(s) : s <= sWide ? ease(C, P.hoodownWide, sHeel, sHeel + outLen)(s) : ease(P.hoodownWide, 0, Math.max(sWide, sJoin - backLen), sJoin)(s));
  out.push({ id: 'hoodown', line: offsetRoad(main, sToe, sJoin, hood) });

  // The wharf-side road at two road widths out, easing into the release road.
  const sWs = sAt(P.wharfSideFrom);
  const sWj = sAt(P.wharfSideJoin);
  const wsLen = easeLength(C, TURNOUT_K) + 6;
  out.push({ id: 'wharf-side', line: offsetRoad(main, sWs, sWj, ease(2 * C, C, sWj - wsLen, sWj)) });

  // Platform 2's road (land side, right of the way out: a negative offset).
  let p2d: (s: number) => number;
  if (p2map && p2map.length > 1) {
    const samples = p2map.map((p) => main.project(p[0], p[1])).sort((a, b) => a.s - b.s);
    p2d = (s) => {
      if (s <= samples[0]!.s) return samples[0]!.d;
      for (let i = 1; i < samples.length; i++) {
        const a = samples[i - 1]!;
        const b = samples[i]!;
        if (s <= b.s) return a.d + ((b.d - a.d) * (s - a.s)) / (b.s - a.s || 1);
      }
      return samples[samples.length - 1]!.d;
    };
  } else p2d = () => -9.0;
  const sP2a = sAt(P.platform2From);
  const sP2e = sAt(P.platform2EaseFrom);
  const sP2j = sAt(P.platform2Join);
  const dEase = p2d(sP2e);
  const p2 = (s: number) => (s <= sP2e ? p2d(s) : ease(dEase, 0, sP2e, sP2j)(s));
  out.push({ id: 'platform-2', line: offsetRoad(main, sP2a, sP2j, p2, 2, 2) });

  // The yard's roads: each leaves its parent tangent to it, on curves of a yard's radius.
  const lines = new Map(out.map((r) => [r.id, new Spine(r.line)]));
  const add = (id: string, line: P2[]) => {
    out.push({ id, line });
    lines.set(id, new Spine(line));
    return lines.get(id)!;
  };
  const p2s = lines.get('platform-2')!;
  const back = P.backSiding;
  const qb = p2s.project(back[0]![0], back[0]![1]);
  const pb = p2s.point(qb.s);
  add('back-siding', smoothRoad([[pb.e, pb.n], ...back.slice(1)], p2s.tangent(qb.s, 2)));
  // The turntable road: out of platform 2's road on a curve onto its bridge's line, which passes the table's centre at
  // 42 degrees (./plan.ts TURNTABLE; layout67's turntable lies so); it ends at the pit's edge. The toe is found where a
  // curve of R from it comes onto that line.
  const TT = { e: 232, n: 244, r: 9.9, bearing: 42 };
  const tb = (TT.bearing * Math.PI) / 180;
  const ttAxis: Pose = { e: TT.e, n: TT.n, h: tb };
  const ttSide = (pt: { e: number; n: number }) => (pt.e - TT.e) * Math.cos(tb) - (pt.n - TT.n) * Math.sin(tb);
  const s0 = p2s.project(P.turntableFrom[0], P.turntableFrom[1]).s;
  const ttRoad = (s: number) => {
    const toe = poseOn(p2s, s);
    const deg = (turn(toe.h, tb) * 180) / Math.PI;
    return lay(toe, [{ R: 130, deg }]);
  };
  let lo = s0 - 30;
  let hi = s0 + 30;
  const sgn0 = Math.sign(ttSide(ttRoad(lo).end));
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (Math.sign(ttSide(ttRoad(m).end)) === sgn0) lo = m;
    else hi = m;
  }
  const tt = ttRoad((lo + hi) / 2);
  const ttEnd = { e: TT.e - Math.sin(tb) * TT.r, n: TT.n - Math.cos(tb) * TT.r };
  const toPit = Math.max(0.5, (ttEnd.e - tt.end.e) * Math.sin(tb) + (ttEnd.n - tt.end.n) * Math.cos(tb));
  add('turntable-road', [...tt.line, ...lay({ ...tt.end, h: ttAxis.h }, [{ L: toPit }]).line.slice(1)]);
  // The fan: the first road turns out of platform 2's road onto the fan's heading; the rest each out of the one before.
  const F = P.fan;
  const fh = (F.heading * Math.PI) / 180;
  const qf = p2s.project(F.from[0], F.from[1]);
  const toe0 = poseOn(p2s, qf.s);
  const first = lay(toe0, [{ R: F.radius, deg: (turn(toe0.h, fh) * 180) / Math.PI }]);
  const axis: Pose = { ...first.end, h: fh };
  let parent = add(F.roads[0]!.id, [...first.line, ...lay(axis, [{ L: F.roads[0]!.stop }]).line.slice(1)]);
  let toeS = 0;
  F.roads.slice(1).forEach((r, i) => {
    toeS += r.toe;
    const toe = poseOn(parent, toeS);
    parent = add(r.id, branchTo(toe, F.radius - 20, axis, F.gap * (i + 1), r.stop));
    toeS = 0;
  });
  // The wharf's line: the setts' heading, a long bend onto the wall's, and on into the release road.
  const W = P.wharf;
  const bent = lay({ e: W.from[0], n: W.from[1], h: (W.heading * Math.PI) / 180 }, [W.bend, { L: W.along }]);
  const into = runInto(bent.end, lines.get('release')!, W.into);
  add('wharf', into ? [...bent.line, ...into.slice(1)] : bent.line);
  return out;
}
