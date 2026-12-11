import * as THREE from 'three';
import type { Kit, LandmarkSpec } from '../landmarks';
import { Front, ccw } from './front';
import type { Placed } from './signs';

/**
 * Gull Britannia (landmarks3): the Pannier Market of 1828 and its Market Court House (docs/1967/landmarks3.md), drawn
 * on the data's footprints in place of a flat-topped block and a house:
 *
 *  - The market's long, low ranges round three sides of the cobbled square, in brown local sandstone rubble under
 *    slate roofs hipped at the corners, with blind panels on their outer walls, granite arcades of nine bays on
 *    tapering posts towards the square (blocked on the east and west, partly on the north), and stone lateral stacks
 *    with tall diagonal red brick shafts (BLB 1297094). The south range along Victoria Road keeps the town's roofs (the
 *    survey's station is on one of them) and takes the market's walling (`MARKET_LANDMARKS`).
 *  - The carriageway onto Victoria Road in the middle of the south side: a segmental arch with a gable above, and the
 *    double gates that curve down to the centre with an iron spiked crest, open on a market day.
 *  - The Market Court House in the middle of the square (BLB 1197497): two storeys, rectangular on an east-west axis, a
 *    ground floor of round-headed arches with keystones on square columns, a band with blind panels at the first floor,
 *    a doorway at the east end up a double flight of granite steps, a gable-ended roof with deep eaves on brackets and
 *    carved bargeboards with pendants, an axial stack, and the painted board of 1839 about mules.
 *
 * Solid in the landmarks' kit except the gates' ironwork (drawing only). Sizes E. Deterministic.
 */

type P = [number, number];
const DEG = Math.PI / 180;

const SANDSTONE = 0x7f6a56;
const GRANITE = 0xaaa69c;
const SLATE = 0x4a4743;
const BRICK = 0x9a4d3c;
const DARK = 0x16181a;
const IRON = 0x1b1c1e;
const PAINT = 0xe6e0d0;

/** Points inside the footprints, and the ids (src/render/landmarks.ts LANDMARKS; ./index.ts MODELLED_67). */
export const MARKET = {
  ranges: { id: 'pannier-market', at: [-509.4, 405] as P },
  gate: { id: 'pannier-gate', at: [-487.8, 390.8] as P },
  court: { id: 'market-court-house', at: [-493, 405.6] as P },
  /** The middle of the square. */
  square: [-492.5, 405.5] as P,
  /** The ranges' eaves and their roofs' pitch (E: "long, low ranges", single-storey stalls). */
  eaves: 4.0,
  pitch: 33,
  /** The court house's eaves and ridge (E). */
  courtEaves: 6.9,
  courtRidge: 9.6,
};

/** Landmark ids drawn by ./market.ts. */
export const MARKET_MODELLED: readonly string[] = [MARKET.ranges.id, MARKET.gate.id, MARKET.court.id];

const W = { none: 0 } as const;

/** The market's entries for src/render/landmarks.ts LANDMARKS: three drawn here, and the south range re-typed. */
export const MARKET_LANDMARKS: LandmarkSpec[] = [
  { id: MARKET.ranges.id, at: MARKET.ranges.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: 'The Pannier Market Buildings (Grade II, list entry 1297094, read on British Listed Buildings): drawn by src/render/landmarks67/market.ts.' },
  { id: MARKET.gate.id, at: MARKET.gate.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: 'The Pannier Market: the carriageway onto Victoria Road (BLB 1297094), drawn by src/render/landmarks67/market.ts.' },
  { id: MARKET.court.id, at: MARKET.court.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: 'The Market Court (Grade II, list entry 1197497, read on British Listed Buildings): drawn by src/render/landmarks67/market.ts.' },
  // The south range either side of the carriageway: the town's own roofs (the survey's station stands on the east one),
  // in the market's walling and with no shop windows: in 1967 these were the market's stalls and lock-ups (A).
  ...([[-502.4, 385.5], [-495, 388.2], [-477.2, 394.4]] as P[]).map((at, k) => ({
    id: `pannier-south-${k + 1}`,
    at,
    walls: SANDSTONE,
    roof: SLATE,
    win: W.none,
    source: 'The Pannier Market, its south range on Victoria Road (BLB 1297094): brown local sandstone rubble, long low ranges with blind panels, slate roofs. The roofs are the data\'s.',
  })),
];

function hash(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function shade(hex: number, k: number): number {
  const c = (sh: number) => Math.max(0, Math.min(255, Math.round(((hex >> sh) & 255) * k)));
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

/** Triangles in (e, y, n), turned so that each faces up or out. */
function tris(kit: Kit, pts: readonly [number, number, number][], hex: number, up = true): void {
  const pos: number[] = [];
  for (let i = 0; i + 2 < pts.length; i += 3) {
    const [a, b, c] = [pts[i]!, pts[i + 1]!, pts[i + 2]!];
    // Normal's y (in e, y, -n space): flip the winding if it faces down.
    const ax = b[0] - a[0], ay = b[1] - a[1], az = -(b[2] - a[2]);
    const bx = c[0] - a[0], by = c[1] - a[1], bz = -(c[2] - a[2]);
    const ny = az * bx - ax * bz;
    const flip = up ? ny < 0 : false;
    for (const p of flip ? [a, c, b] : [a, b, c]) pos.push(p[0], p[1], -p[2]);
    void ay;
    void by;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  kit.add(g, new THREE.Matrix4(), hex);
}

/**
 * A slate roof over a rectangle: the ridge from p to q (e, n), `half` m either side of it to the eaves at `eaves`,
 * hipped at an end (`hip0`, `hip1`), else gabled there. `rise` is the ridge over the eaves.
 */
function rangeRoof(kit: Kit, p: P, q: P, half: number, eaves: number, rise: number, hip0: boolean, hip1: boolean, hex: number): void {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const u: P = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
  const v: P = [u[1], -u[0]];
  const at = (a: number, c: number, y: number): [number, number, number] => [p[0] + u[0] * a + v[0] * c, y, p[1] + u[1] * a + v[1] * c];
  const r0 = hip0 ? half : 0;
  const r1 = hip1 ? len - half : len;
  const top = eaves + rise;
  // The two long slopes.
  for (const s of [-1, 1]) {
    const e0 = at(0, s * half, eaves);
    const e1 = at(len, s * half, eaves);
    const k0 = at(r0, 0, top);
    const k1 = at(r1, 0, top);
    tris(kit, [e0, e1, k1, e0, k1, k0], hex);
  }
  // The ends: a hip (a sloping triangle), or a gable wall (drawn by the caller).
  if (hip0) tris(kit, [at(0, -half, eaves), at(0, half, eaves), at(r0, 0, top)], hex);
  if (hip1) tris(kit, [at(len, half, eaves), at(len, -half, eaves), at(r1, 0, top)], hex);
  // Lead rolls on the ridge and the hips.
  const roll = (a: [number, number, number], b: [number, number, number]) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const g = new THREE.BoxGeometry(0.14, 0.12, d);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(a[0], a[1], -a[2]), new THREE.Vector3(b[0], b[1], -b[2]), new THREE.Vector3(0, 1, 0));
    m.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.05, -(a[2] + b[2]) / 2);
    kit.add(g, m, 0x6b6a66);
  };
  roll(at(r0, 0, top), at(r1, 0, top));
  if (hip0) for (const s of [-1, 1]) roll(at(0, s * half, eaves), at(r0, 0, top));
  if (hip1) for (const s of [-1, 1]) roll(at(len, s * half, eaves), at(r1, 0, top));
}

/** A stone lateral stack on an outer wall with two tall red brick shafts set diagonally (the listing). */
function stack(kit: Kit, F: Front, u: number, ground: number, top: number): void {
  F.box(kit, u, ground, 0.3, 1.5, top - 1.2 - ground, 0.7, shade(SANDSTONE, 0.95));
  F.box(kit, u, top - 1.2, 0.3, 1.6, 0.18, 0.8, GRANITE);
  for (const s of [-0.38, 0.38]) F.box(kit, u + s, top - 1.02, 0.3, 0.46, 2.3, 0.46, BRICK, new THREE.Euler(0, Math.PI / 4, 0));
  for (const s of [-0.38, 0.38]) F.box(kit, u + s, top + 1.28, 0.3, 0.56, 0.12, 0.56, shade(BRICK, 0.8), new THREE.Euler(0, Math.PI / 4, 0));
}

export interface MarketBuilt {
  ranges: boolean;
  gate: boolean;
  court: boolean;
}

/**
 * Build the market from its footprints (any may be missing: the studio, a test). `ground` is the town's ground.
 */
export function buildMarket(
  kit: Kit,
  fp: { ranges?: readonly (readonly [number, number])[]; gate?: readonly (readonly [number, number])[]; court?: readonly (readonly [number, number])[] },
  ground: (e: number, n: number) => number,
  signs: Placed[],
): MarketBuilt {
  const M = MARKET;
  if (fp.ranges) {
    const r = ccw(fp.ranges);
    const g0 = Math.min(...r.map(([e, n]) => ground(e, n)));
    const foot = g0 - 0.4;
    // The walls, to the eaves.
    const shape = new THREE.Shape(r.map(([e, n]) => new THREE.Vector2(e, n)));
    kit.add(new THREE.ExtrudeGeometry(shape, { depth: M.eaves - foot, bevelEnabled: false }).applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, foot, 0, -1, 0, 0, 0, 0, 0, 1)), new THREE.Matrix4(), SANDSTONE);
    const sq = M.square;
    const fronts = r.map((p, i) => new Front(p, r[(i + 1) % r.length]!));
    let inner = 0;
    for (const F of fronts) {
      if (F.length < 3) continue;
      const mid = F.en(F.length / 2, 0);
      const toSq = (sq[0] - mid[0]) * F.oe + (sq[1] - mid[1]) * F.on;
      const fg = ground(...F.en(F.length / 2, 1.5));
      // A cornice at the eaves on every wall.
      F.box(kit, F.length / 2, M.eaves - 0.25, 0.05, F.length + 0.2, 0.25, 0.3, GRANITE);
      if (toSq > 0 && toSq < 16) {
        // Towards the square: the arcade of nine bays on tapering granite posts, blocked (the listing: the east and
        // west sides fully, the north side partly: three bays left open there, dark under the roof).
        inner++;
        const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
        const northSide = Math.abs(((az - 160 + 540) % 360) - 180) < 40;
        const bays = 9;
        const bw = F.length / bays;
        for (let k = 0; k <= bays; k++) {
          const u = k * bw;
          const g = ground(...F.en(u, 0.6));
          F.box(kit, u, g - 0.1, 0.2, 0.58, 0.45, 0.58, GRANITE);
          F.box(kit, u, g + 0.35, 0.2, 0.42, 2.45, 0.42, GRANITE);
          F.box(kit, u, g + 2.8, 0.2, 0.56, 0.22, 0.56, GRANITE);
        }
        F.box(kit, F.length / 2, fg + 3.02, 0.22, F.length + 0.4, 0.42, 0.5, GRANITE);
        for (let k = 0; k < bays; k++) {
          const u = (k + 0.5) * bw;
          const g = ground(...F.en(u, 0.6));
          if (northSide && k >= 3 && k <= 5) F.box(kit, u, g, 0.01, bw - 0.45, 2.85, 0.04, DARK);
          else if (k % 3 === 1) {
            // A lock-up's door in the blocking.
            F.box(kit, u, g, 0.02, 1.1, 2.1, 0.06, 0x3d4a3f);
            F.box(kit, u, g + 2.1, 0.03, 1.3, 0.12, 0.1, GRANITE);
          }
        }
      } else {
        // The outer walls: blind rectangular panels (the listing), a little darker, in a dressed rim.
        const count = Math.floor(F.length / 3.4);
        for (let k = 0; k < count; k++) {
          const u = ((k + 0.5) / count) * F.length;
          const g = ground(...F.en(u, 0.6));
          const top = M.eaves - 0.7;
          if (top - g < 1.6) continue;
          F.box(kit, u, g + 0.9, 0.01, 1.6, top - g - 1.0, 0.03, shade(SANDSTONE, 0.84));
          F.box(kit, u, g + 0.75, 0.03, 1.9, 0.15, 0.1, GRANITE);
          F.box(kit, u, top - 0.1, 0.03, 1.9, 0.15, 0.1, GRANITE);
        }
      }
    }
    void inner;
    // The roofs: three ranges round the square, hipped at the corners (the listing) and at the free ends.
    // The ranges' centre lines run between the middles of the footprint's corner pairs (outer and inner).
    const near = (q: P) => r.reduce((best, p) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(best[0] - q[0], best[1] - q[1]) ? p : best), r[0]!);
    const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const A = near([-506.4, 387.4]);
    const B = near([-500.4, 389.5]);
    const C = near([-508.9, 412.9]);
    const D = near([-485.3, 421.4]);
    const E = near([-477.7, 400.2]);
    const Fp = near([-471, 402.6]);
    const G = near([-480.9, 429.9]);
    const H = near([-517.1, 416.9]);
    const half = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
    const rise = (h: number) => h * Math.tan(M.pitch * DEG);
    const over = 0.35;
    const ext = (p: P, q: P, d0: number, d1: number): [P, P] => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const u: P = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      return [[p[0] - u[0] * d0, p[1] - u[1] * d0], [q[0] + u[0] * d1, q[1] + u[1] * d1]];
    };
    const nw = mid(H, C);
    const ne = mid(G, D);
    const hw = half(H, C) * 0.92;
    const hn = half(G, D) * 0.92;
    const he = half(G, D) * 0.92;
    const hwS = half(A, B);
    const heS = half(E, Fp);
    // West range: from its south end (A, B) to the north-west corner, carried on to the corner's outer side.
    const [w0, w1] = ext(mid(A, B), nw, over, hn + over);
    rangeRoof(kit, w0, w1, Math.max(hw, hwS) + over, M.eaves, rise(Math.max(hw, hwS) + over), true, true, SLATE);
    // North range, corner to corner.
    const [n0, n1] = ext(nw, ne, hw + over, he + over);
    rangeRoof(kit, n0, n1, hn + over, M.eaves, rise(hn + over), true, true, SLATE);
    // East range: from the north-east corner to its south end (E, F).
    const [e0, e1] = ext(ne, mid(E, Fp), hn + over, over);
    rangeRoof(kit, e0, e1, Math.max(he, heS) + over, M.eaves, rise(Math.max(he, heS) + over), true, true, SLATE);
    // The stacks on the outer walls (E: where), their brick shafts over the ridges.
    const ridge = M.eaves + rise(hn + over);
    const outerW = new Front(H, A).length > 1 ? fronts.find((F) => F.a === H || F.b === H) : undefined;
    void outerW;
    for (const F of fronts) {
      if (F.length < 12) continue;
      const midp = F.en(F.length / 2, 0);
      const toSq = (sq[0] - midp[0]) * F.oe + (sq[1] - midp[1]) * F.on;
      if (toSq > 0) continue;
      for (const f of F.length > 30 ? [0.3, 0.7] : [0.5]) {
        const u = F.length * f;
        stack(kit, F, u, ground(...F.en(u, 0.8)) - 0.2, ridge + 0.2);
      }
    }
  }

  if (fp.gate) {
    // The carriageway: walls either side, a segmental arch onto Victoria Road with a coped gable over it, the gates
    // folded back inside (a market day), a slate roof over the way through.
    const r = ccw(fp.gate);
    const front = sideFacingRing(r, 160);
    const back = sideFacingRing(r, 340);
    const g = ground(...front.en(front.length / 2, 1));
    const w = front.length;
    const depth = Math.hypot(back.a[0] - front.b[0], back.a[1] - front.b[1]);
    const springing = g + 2.9;
    const crown = g + 3.6;
    const eaves = MARKET.eaves + 0.4;
    const apex = eaves + (w / 2) * Math.tan(42 * DEG);
    // Side walls (the piers), the arch's walling over the opening, the gable.
    for (const s of [0.35, w - 0.35]) front.box(kit, s, g - 0.3, -depth / 2, 0.7, eaves - g + 0.3, depth, SANDSTONE);
    front.box(kit, w / 2, crown, -0.35, w, eaves - crown, 0.7, SANDSTONE);
    front.box(kit, w / 2, crown, -depth + 0.35, w, eaves - crown, 0.7, SANDSTONE);
    // The segmental arch: granite voussoirs.
    const span = w - 1.4;
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI * (0.12 + (0.76 * k) / 10);
      front.box(kit, w / 2 - Math.cos(a) * span * 0.56, springing + Math.sin(a) * (crown - springing) * 1.25 - 0.1, 0.05, 0.46, 0.5, 0.3, GRANITE);
    }
    for (const s of [0.35, w - 0.35]) front.box(kit, s, g - 0.3, 0.05, 0.8, springing - g + 0.3, 0.2, GRANITE);
    // The ceiling of the way through (its underside dark), and the gable with its coping and kneelers.
    front.box(kit, w / 2, crown - 0.2, -depth / 2, w - 1.4, 0.2, depth, 0x2c2b29);
    front.gable(kit, w / 2, eaves, -0.7, 0, w, apex - eaves, SANDSTONE);
    const slope = Math.hypot(w / 2, apex - eaves);
    const ang = Math.atan2(apex - eaves, w / 2);
    for (const s of [-1, 1]) {
      front.box(kit, w / 2 + (s * w) / 4, (eaves + apex) / 2 - 0.12, -0.3, slope + 0.3, 0.24, 0.8, GRANITE, new THREE.Euler(0, 0, -s * ang));
      front.box(kit, w / 2 + s * (w / 2 + 0.05), eaves - 0.1, -0.3, 0.6, 0.35, 0.85, GRANITE);
    }
    front.roof(kit, w / 2, eaves, -depth, 0, w, apex - eaves, SLATE, 0.25, 0.18);
    // The gates, open: each leaf folded back against a pier, planked diagonally, curving down to the middle, spiked.
    for (const s of [-1, 1]) {
      const u = s < 0 ? 0.78 : w - 0.78;
      const leafW = span / 2;
      for (let k = 0; k < 5; k++) {
        const f = (k + 0.5) / 5;
        const hgt = 2.5 - 0.5 * f;
        front.box(kit.thin, u, g, -0.3 - f * leafW, 0.06, hgt, leafW / 5 - 0.02, k % 2 ? 0x2f3a33 : 0x34403a);
        front.box(kit.thin, u, g + hgt, -0.3 - f * leafW, 0.03, 0.22, 0.03, IRON);
      }
    }
  }

  if (fp.court) {
    const r = ccw(fp.court);
    const g0 = Math.min(...r.map(([e, n]) => ground(e, n)));
    const foot = g0 - 0.3;
    const E = MARKET.courtEaves;
    const shape = new THREE.Shape(r.map(([e, n]) => new THREE.Vector2(e, n)));
    kit.add(new THREE.ExtrudeGeometry(shape, { depth: E - foot, bevelEnabled: false }).applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, foot, 0, -1, 0, 0, 0, 0, 0, 1)), new THREE.Matrix4(), SANDSTONE);
    const fronts = r.map((p, i) => new Front(p, r[(i + 1) % r.length]!));
    const long = fronts.filter((F) => F.length > 10);
    const ends = fronts.filter((F) => F.length <= 10);
    const firstFloor = g0 + 3.6;
    for (const F of fronts) {
      const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
      const east = Math.abs(((az - 70 + 540) % 360) - 180) < 45;
      const bays = F.length > 10 ? 4 : east ? 3 : 2;
      const bw = F.length / bays;
      // The arcade: round-headed arches with keystones on square columns with imposts (in 1967 glazed or shadowed: A).
      for (let k = 0; k <= bays; k++) F.box(kit, k * bw, g0 - 0.2, 0.12, 0.62, firstFloor - g0 - 0.3, 0.3, shade(SANDSTONE, 1.08));
      for (let k = 0; k < bays; k++) {
        const u = (k + 0.5) * bw;
        const aw = bw - 0.7;
        const spring = firstFloor - 0.45 - aw / 2;
        F.box(kit, u, g0, 0.01, aw, spring - g0, 0.04, DARK);
        for (let j = 0; j <= 8; j++) {
          const a = Math.PI * (j / 8);
          F.box(kit, u - Math.cos(a) * (aw / 2), spring + Math.sin(a) * (aw / 2) - 0.08, 0.02, 0.22, 0.2, 0.04, DARK);
        }
        F.box(kit, u, spring, 0.01, aw * 0.72, aw / 2 - 0.05, 0.04, DARK);
        F.box(kit, u, spring + aw / 2 - 0.12, 0.1, 0.32, 0.42, 0.26, GRANITE);
        for (const s of [-1, 1]) F.box(kit, u + s * (aw / 2 + 0.05), spring - 0.12, 0.1, 0.5, 0.16, 0.26, GRANITE);
      }
      // The band at the first floor, and blind panels along the sides above it.
      F.box(kit, F.length / 2, firstFloor - 0.15, 0.1, F.length + 0.2, 0.3, 0.24, GRANITE);
      if (F.length > 10) {
        for (let k = 0; k < 4; k++) F.box(kit, (k + 0.5) * bw, firstFloor + 0.7, 0.02, bw - 1.2, E - firstFloor - 1.4, 0.04, shade(SANDSTONE, 0.84));
      }
      if (!east && F.length <= 10) {
        // The west end's first-floor casement (C20, glazing bars).
        F.box(kit, F.length / 2, firstFloor + 0.8, 0.05, 1.3, 1.4, 0.12, PAINT);
        F.box(kit, F.length / 2, firstFloor + 0.88, 0.08, 1.1, 1.24, 0.08, 0x1e252b);
      }
      if (east && F.length <= 10) {
        // The court's door at the first floor, up a double flight of granite steps; the market door under them.
        const u = F.length / 2;
        F.box(kit, u, firstFloor, 0.05, 1.4, 2.4, 0.12, PAINT);
        F.box(kit, u, firstFloor, 0.08, 1.1, 2.2, 0.1, 0x3b2a1f);
        F.box(kit, u, firstFloor - 0.25, 1.0, 2.6, 0.25, 2.0, GRANITE);
        for (const s of [-1, 1]) {
          for (let k = 0; k < 9; k++) {
            const top = firstFloor - 0.25 - (k + 1) * 0.36;
            if (top <= g0) break;
            F.box(kit, u + s * (1.3 + 0.3 + k * 0.3), g0 - 0.1, 0.55, 0.34, top - g0 + 0.1, 1.1, GRANITE);
          }
        }
      }
    }
    // The roof: gable-ended along the long axis, deep eaves; the gables with carved bargeboards and pendants.
    const [L1, L2] = long;
    if (L1 && L2 && ends.length >= 2) {
      const [ea, eb] = ends;
      const p = (F: Front): P => F.en(F.length / 2, 0);
      const pa = p(ea!);
      const pb = p(eb!);
      const half = (L1.length > 0 ? Math.abs((pa[0] - L1.a[0]) * L1.oe + (pa[1] - L1.a[1]) * L1.on) : 4) + 0.7;
      const [q0, q1] = ((): [P, P] => {
        const l = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
        const u: P = [(pb[0] - pa[0]) / l, (pb[1] - pa[1]) / l];
        return [[pa[0] - u[0] * 0.6, pa[1] - u[1] * 0.6], [pb[0] + u[0] * 0.6, pb[1] + u[1] * 0.6]];
      })();
      const R = MARKET.courtRidge;
      rangeRoof(kit, q0, q1, half, E - 0.25, R - E + 0.25, false, false, SLATE);
      for (const F of ends) {
        const w = F.length;
        F.gable(kit, w / 2, E, -0.3, 0, w, R - E, SANDSTONE);
        const ang = Math.atan2(R - E + 0.25, half);
        const sl = Math.hypot(half, R - E + 0.25);
        for (const s of [-1, 1]) {
          F.box(kit, w / 2 + (s * half) / 2, (E + R) / 2 - 0.3, 0.55, sl, 0.32, 0.06, PAINT, new THREE.Euler(0, 0, -s * ang));
          // The carving: a row of small drops under each board.
          for (let k = 1; k < 7; k++) {
            const f = k / 7;
            F.box(kit.thin, w / 2 + s * half * (1 - f), E - 0.25 + (R - E + 0.25) * f - 0.55, 0.55, 0.08, 0.28, 0.05, PAINT);
          }
          // The brackets under the deep eaves.
          for (let k = 0; k < 3; k++) F.box(kit, w / 2 + s * (w / 2 - 0.2), E - 0.55, 0.3 + k * 0.01, 0.16, 0.45, 0.6, PAINT);
        }
        F.box(kit.thin, w / 2, R - 1.3, 0.56, 0.14, 1.1, 0.14, PAINT);
      }
      // The axial stack, rendered.
      const c: P = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2];
      kit.box(c[0], R - 0.6, c[1], 0.8, 2.0, 1.1, L1.bearingDeg, 0xc9c2b2);
      kit.box(c[0], R + 1.4, c[1], 0.95, 0.12, 1.25, L1.bearingDeg, 0x8f8a80);
      // The board of 1839 on the north side (the listing; the mayor's name left off).
      const north = long.reduce((a, F) => (F.on > a.on ? F : a));
      signs.push({
        spec: { lines: [{ text: 'NOTICE', size: 1.2, font: 'serif' }, { text: 'NO MULES TO BE LEFT ON ANY PUBLIC', size: 0.7, font: 'serif', bold: false }, { text: 'HIGHWAY, MARKET PLACE OR SLIP', size: 0.7, font: 'serif', bold: false }, { text: 'BY ORDER  ·  1839', size: 0.6, font: 'serif', bold: false }], fg: '#1d1f22', bg: '#e9e2cc', edge: true, w: 1.6, h: 0.9 },
        m: north.m(north.length * 0.62, firstFloor + 1.4, 0.06),
      });
    }
    void hash;
  }
  return { ranges: !!fp.ranges, gate: !!fp.gate, court: !!fp.court };
}

function sideFacingRing(ring: readonly P[], deg: number): Front {
  let best = new Front(ring[0]!, ring[1]!);
  let off = 999;
  for (let i = 0; i < ring.length; i++) {
    const F = new Front(ring[i]!, ring[(i + 1) % ring.length]!);
    const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    const d = Math.abs(((az - deg + 540) % 360) - 180);
    if (d < off) {
      off = d;
      best = F;
    }
  }
  return best;
}
