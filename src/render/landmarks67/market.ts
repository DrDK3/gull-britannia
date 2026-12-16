import * as THREE from 'three';
import type { Kit, LandmarkSpec } from '../landmarks';
import { Front } from './front';
import type { Placed } from './signs';
import {
  MARKET_BEARING,
  MARKET_FOOT,
  MARKET_PLAN as P,
  OPEN_PARTS,
  RANGES,
  SOUTH_GATE,
  STALL,
  STALLS,
  WEIGHER,
  awningPoles,
  courtArches,
  courtRoofAt,
  marketAt,
  marketUV,
  marketSolids,
  rangeRidge,
  rangeRoofAt,
  stackBoxes,
  stackIsOpen,
  stallHalf,
  stallPoint,
  type MarketBox,
  type RangeRoof,
  type Stall,
} from '../../gull/game/market';

/**
 * Gull Britannia (market; the owner, 15 December 2026: "Please make the market in Dartmouth historically accurate and
 * accessible"): the Pannier Market of 1828 and its Market Court House as they stood on a market day of June 1967
 * (docs/1967/market.md), drawn from the plan in src/gull/game/market.ts:
 *
 *  - Four long, low ranges round the cobbled yard, square on plan, in brown local sandstone rubble under slate roofs
 *    hipped at the corners, their outer walls blind with rectangular panels, stone lateral stacks with tall diagonal
 *    red brick shafts (list entry 1297094). The south range on Victoria Road is the market's own (it was the town's
 *    shops by rule before): blind panels, the one window with its old mullioned and transomed frame east of the
 *    carriageway, and inside, open arcades of granite posts with the early stalls behind them, one with its butcher's
 *    rail. The north range is open over three bays east of its carriageway; the east and west arcades are blocked and
 *    let as lock-ups, and so is the west range's carriageway, under its gable.
 *  - The south carriageway onto Victoria Road: a segmental arch with a gable over it and the double gates, curving down
 *    to the middle with a spiked crest, folded back on a market day. The north carriageway onto the Market Square, an
 *    arch in the wall. The covered way at the south-east corner to Market Street.
 *  - The Market Court House in the middle of the yard (list entry 1197497): two storeys, its ground floor an open
 *    arcade of round arches on square columns (as built: it was enclosed with windows about 1975), the two eastern bays
 *    of its north side blocked, the court reached up a double flight of granite steps at the east end, a gable-ended
 *    roof on deep eaves with carved bargeboards and pendants, an axial stack, the painted board of 1839 about mules.
 *  - A market day: trestle stalls under striped awnings, their goods, crates and baskets, the garrison's table for the
 *    inspection of produce and a weighing machine, a notice in the Kommandatura's house style.
 *
 * What is closed (the lock-ups, the corner pavilions) is drawn in the landmarks' kit and solid by being drawn, as
 * before. What is open, and the Court House and the market day, is drawn in `open`, a kit of its own that the town
 * draws as the `market` mesh, which the bake leaves out: its solids are the plan's (sceneryLists 'market'). Sizes E.
 */

type P2 = [number, number];
/** The middle of the west range's blocked carriageway (v, m: A, the middle of the side). */
const WEST_GATE = 18.7;
type P3 = [number, number, number];
const DEG = Math.PI / 180;

const SANDSTONE = 0x7f6a56;
const GREEN_STONE = 0x6f6f5e;
const GRANITE = 0xaaa69c;
const SLATE = 0x41454b; // a little cooler than the spec colour: flat, without the town roofs' texture, 0x4a4743 read brown in the sun
const BRICK = 0x7d4a3c; // the stacks' shafts, a century of soot on them: 0x9a4d3c in the sun read as orange paint
const DARK = 0x16181a;
const IRON = 0x1b1c1e;
const PAINT = 0xe6e0d0;
const TIMBER = 0x4b3a2b;
const CEILING = 0x3a3129;
const LOCKUP = 0x3d4a3f;
const BAIZE = 0x2c4a32;
const CLOTH = 0xd9d2bf;

/** Points inside the footprints, and the ids (src/render/landmarks.ts LANDMARKS; ./index.ts MODELLED_67). */
export const MARKET = {
  ranges: { id: 'pannier-market', at: [-509.4, 405] as P2 },
  gate: { id: 'pannier-gate', at: [-487.8, 390.8] as P2 },
  court: { id: 'market-court-house', at: [-493, 405.6] as P2 },
  // Gull Britannia: (market) the south range either side of the carriageway, its corner pavilions and the covered way
  // at the south-east corner: the town's generator drew them as shops by rule; they are the market's own.
  southWest: { id: 'pannier-south-west', at: [-502.4, 385.5] as P2 },
  southArcadeW: { id: 'pannier-south-arcade-w', at: [-494.5, 388.3] as P2 },
  southArcadeE: { id: 'pannier-south-arcade-e', at: [-477.5, 394.4] as P2 },
  passage: { id: 'pannier-covered-way', at: [-473.9, 400.3] as P2 },
  /** The middle of the yard. */
  square: [-492.5, 405.5] as P2,
};

/** Landmark ids drawn by ./market.ts. */
export const MARKET_MODELLED: readonly string[] = [MARKET.ranges.id, MARKET.gate.id, MARKET.court.id, MARKET.southWest.id, MARKET.southArcadeW.id, MARKET.southArcadeE.id, MARKET.passage.id];

const W = { none: 0 } as const;
const LB = 'British Listed Buildings';

/** The market's entries for src/render/landmarks.ts LANDMARKS, drawn here. */
export const MARKET_LANDMARKS: LandmarkSpec[] = [
  { id: MARKET.ranges.id, at: MARKET.ranges.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: `The Pannier Market Buildings (Grade II, list entry 1297094, read on ${LB}): drawn by src/render/landmarks67/market.ts.` },
  { id: MARKET.gate.id, at: MARKET.gate.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: `The Pannier Market: the carriageway onto Victoria Road (list entry 1297094), drawn by src/render/landmarks67/market.ts.` },
  { id: MARKET.court.id, at: MARKET.court.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: `The Market Court (Grade II, list entry 1197497, read on ${LB}): drawn by src/render/landmarks67/market.ts.` },
  { id: MARKET.southWest.id, at: MARKET.southWest.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: 'The Pannier Market: the south-west corner pavilion (list entry 1297094), drawn by src/render/landmarks67/market.ts.' },
  { id: MARKET.southArcadeW.id, at: MARKET.southArcadeW.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: 'The Pannier Market: the south range west of the carriageway, its arcade still open (list entry 1297094), drawn by src/render/landmarks67/market.ts.' },
  { id: MARKET.southArcadeE.id, at: MARKET.southArcadeE.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: 'The Pannier Market: the south range east of the carriageway and the south-east pavilion (list entry 1297094), drawn by src/render/landmarks67/market.ts.' },
  { id: MARKET.passage.id, at: MARKET.passage.at, walls: SANDSTONE, roof: SLATE, win: W.none, source: 'The Pannier Market: the covered way to Market Street at the south-east corner (A: a way through in the data), drawn by src/render/landmarks67/market.ts.' },
];

function shade(hex: number, k: number): number {
  const c = (sh: number) => Math.max(0, Math.min(255, Math.round(((hex >> sh) & 255) * k)));
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

/** A polygon in (e, y, n), fanned into triangles, turned to face up (`up`), down, or both ways. */
function poly(kit: Kit, pts: readonly P3[], hex: number, face: 'up' | 'down' | 'both' = 'up'): void {
  if (pts.length < 3) return;
  const pos: number[] = [];
  const push = (a: P3, b: P3, c: P3) => pos.push(a[0], a[1], -a[2], b[0], b[1], -b[2], c[0], c[1], -c[2]);
  for (let i = 1; i + 1 < pts.length; i++) {
    const [a, b, c] = [pts[0]!, pts[i]!, pts[i + 1]!];
    // The normal's y in three.js space (x = e, y = up, z = −n).
    const ax = b[0] - a[0], az = -(b[2] - a[2]);
    const bx = c[0] - a[0], bz = -(c[2] - a[2]);
    const ny = az * bx - ax * bz;
    if (face === 'both') {
      push(a, b, c);
      push(a, c, b);
    } else if ((face === 'up') === ny >= 0) push(a, b, c);
    else push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  kit.add(g, new THREE.Matrix4(), hex);
}

/** A level box of the plan, drawn as it is solid. */
function drawBox(kit: Kit, b: MarketBox | { e: number; n: number; heading: number; hx: number; hz: number; h0: number; h1: number }, hex: number): void {
  kit.box(b.e, b.h0, b.n, 2 * b.hx, b.h1 - b.h0, 2 * b.hz, b.heading / DEG, hex);
}

/** A box in the market's frame: (u0..u1) × (v0..v1) × (y0..y1). */
function uvBox(kit: Kit, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, hex: number): void {
  if (u1 - u0 <= 0 || v1 - v0 <= 0 || y1 - y0 <= 0) return;
  const [e, n] = marketAt((u0 + u1) / 2, (v0 + v1) / 2);
  kit.box(e, y0, n, v1 - v0, y1 - y0, u1 - u0, MARKET_BEARING, hex);
}

/** A point of a range's frame (s along, c across) at height y, in (e, y, n). */
function rangePt(r: RangeRoof, s: number, c: number, y: number): P3 {
  const [e, n] = r.axis === 'u' ? marketAt(s, c) : marketAt(c, s);
  return [e, y, n];
}

/** Clip a polygon in (s, c) to a ≤ s ≤ b. */
function clipS(pts: readonly P2[], a: number, b: number): P2[] {
  const cut = (inp: P2[], keep: (p: P2) => boolean, at: number): P2[] => {
    const out: P2[] = [];
    for (let i = 0; i < inp.length; i++) {
      const p = inp[i]!;
      const q = inp[(i + 1) % inp.length]!;
      const kp = keep(p);
      const kq = keep(q);
      if (kp) out.push(p);
      if (kp !== kq) {
        const t = (at - p[0]) / (q[0] - p[0]);
        out.push([at, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  };
  return cut(cut([...pts], (p) => p[0] >= a, a), (p) => p[0] <= b, b);
}

/**
 * A range's slate roof between s = a and s = b (its hips where they fall inside), drawn in `kit`, with lead rolls on
 * the ridge and hips, and (`under`) a boarded ceiling under the slates for a range open beneath.
 */
function drawRangeRoof(kit: Kit, r: RangeRoof, a: number, b: number, under?: Kit): void {
  const H = (r.c1 - r.c0) / 2 + P.over;
  const m = (r.c0 + r.c1) / 2;
  const s0 = r.s0 - P.over;
  const s1 = r.s1 + P.over;
  const faces: P2[][] = [
    [
      [s0, m + H],
      [s1, m + H],
      [s1 - H, m],
      [s0 + H, m],
    ],
    [
      [s0, m - H],
      [s0 + H, m],
      [s1 - H, m],
      [s1, m - H],
    ],
    [
      [s0, m - H],
      [s0, m + H],
      [s0 + H, m],
    ],
    [
      [s1, m + H],
      [s1, m - H],
      [s1 - H, m],
    ],
  ];
  for (const f of faces) {
    const c = clipS(f, a, b);
    if (c.length < 3) continue;
    poly(kit, c.map(([s, cc]) => rangePt(r, s, cc, rangeRoofAt(r, s, cc))), SLATE, 'up');
    if (under) poly(under, c.map(([s, cc]) => rangePt(r, s, cc, rangeRoofAt(r, s, cc) - 0.22)), CEILING, 'down');
  }
  // The eaves' fascia along both sides, and the ends of a range cut off by something higher (the gate's gable).
  for (const side of [-1, 1]) {
    const p0 = rangePt(r, Math.max(a, s0), m + side * H, P.eaves - Math.tan(P.pitch * DEG) * P.over);
    const p1 = rangePt(r, Math.min(b, s1), m + side * H, P.eaves - Math.tan(P.pitch * DEG) * P.over);
    poly(kit, [p0, p1, [p1[0], p1[1] - 0.22, p1[2]], [p0[0], p0[1] - 0.22, p0[2]]], shade(SLATE, 0.8), 'both');
  }
  const ridge = (s: number) => rangePt(r, s, m, rangeRoofAt(r, s, m));
  for (const end of [a, b]) {
    if (end <= s0 + H + 1e-6 || end >= s1 - H - 1e-6) continue;
    const e0 = rangePt(r, end, m - H, rangeRoofAt(r, end, m - H));
    const e1 = rangePt(r, end, m + H, rangeRoofAt(r, end, m + H));
    poly(kit, [e0, e1, ridge(end)], SANDSTONE, 'both');
  }
  // Lead rolls on the ridge.
  const ra = Math.max(a, s0 + H);
  const rb = Math.min(b, s1 - H);
  if (rb > ra) roll(kit, ridge(ra), ridge(rb));
  if (a <= s0 + H) for (const side of [-1, 1]) roll(kit, rangePt(r, s0, m + side * H, rangeRoofAt(r, s0 + 1e-3, m + side * (H - 1e-3))), ridge(s0 + H));
  if (b >= s1 - H) for (const side of [-1, 1]) roll(kit, rangePt(r, s1, m + side * H, rangeRoofAt(r, s1 - 1e-3, m + side * (H - 1e-3))), ridge(s1 - H));
}

function roll(kit: Kit, a: P3, b: P3): void {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  if (d < 0.05) return;
  const g = new THREE.BoxGeometry(0.14, 0.12, d);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(a[0], a[1], -a[2]), new THREE.Vector3(b[0], b[1], -b[2]), new THREE.Vector3(0, 1, 0));
  m.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.05, -(a[2] + b[2]) / 2);
  kit.add(g, m, 0x6b6a66);
}

/** The closed lengths of a range, by the open parts in it (and, for the south range, its carriageway). */
function closedOf(r: RangeRoof): [number, number][] {
  const open = OPEN_PARTS.filter((o) => o.range === r.side).map((o) => [o.s0, o.s1] as [number, number]);
  if (r.side === 's') open.push([SOUTH_GATE.u0, SOUTH_GATE.u1]);
  open.sort((x, y) => x[0] - y[0]);
  // The south and north ranges run the whole square; the west and east ones between them (their corners are theirs).
  const from = r.axis === 'u' ? r.s0 : P.yard.v0;
  const to = r.axis === 'u' ? r.s1 : P.yard.v1;
  const out: [number, number][] = [];
  let at = from;
  for (const [a, b] of open) {
    if (a > at) out.push([at, a]);
    at = Math.max(at, b);
  }
  if (to > at) out.push([at, to]);
  return out;
}

/** The lengths of a range's roof that are over closed parts: everything but its open parts (and the south gate). */
function roofClosedOf(r: RangeRoof): [number, number][] {
  const open = OPEN_PARTS.filter((o) => o.range === r.side).map((o) => [o.s0, o.s1] as [number, number]);
  if (r.side === 's') open.push([SOUTH_GATE.u0, SOUTH_GATE.u1]);
  open.sort((x, y) => x[0] - y[0]);
  const out: [number, number][] = [];
  let at = r.s0 - P.over - 1;
  for (const [a, b] of open) {
    if (a > at) out.push([at, a]);
    at = Math.max(at, b);
  }
  out.push([at, r.s1 + P.over + 1]);
  return out;
}

/** The across extent (c, outer face first) of a range, and which way is in (towards the yard). */
function across(r: RangeRoof): { outer: number; inner: number; inward: number } {
  const outer = r.side === 's' || r.side === 'w' ? r.c0 : r.c1;
  const inner = r.side === 's' || r.side === 'w' ? r.c1 : r.c0;
  return { outer, inner, inward: Math.sign(inner - outer) };
}

/** A Front along a range's face: its outer face looking out, or its yard face looking into the yard. */
function faceOf(r: RangeRoof, s0: number, s1: number, which: 'outer' | 'inner'): Front {
  const { outer, inner, inward } = across(r);
  const c = which === 'outer' ? outer : inner;
  // Front's v is to the right of a→b: choose the direction of a→b so that its right is outward from the range.
  const outDir = which === 'outer' ? -inward : inward;
  const p = (s: number): P2 => {
    const q = rangePt(r, s, c, 0);
    return [q[0], q[2]];
  };
  // Right of a→b along +s: for axis 'u', +s is the bearing MARKET_BEARING and its right is −v; for axis 'v', +s is
  // MARKET_BEARING − 90 (north-north-west) and its right is +u.
  const rightIsPlusC = r.axis === 'v';
  const forward = rightIsPlusC === outDir > 0;
  return forward ? new Front(p(s0), p(s1)) : new Front(p(s1), p(s0));
}

/** A stone lateral stack with two tall red brick shafts set diagonally (the list entry). */
function drawStack(kit: Kit, st: (typeof P.stacks)[number]): void {
  const [breast, shafts] = stackBoxes(st);
  drawBox(kit, breast!, shade(SANDSTONE, 0.95));
  // Two shafts, set at 45 degrees, side by side along the wall.
  const along = (shafts!.heading / DEG + (st.side === 's' || st.side === 'n' ? 0 : 0)) % 360;
  for (const s of [-0.36, 0.36]) {
    const [e, n] = alongOff(shafts!, st.side === 's' || st.side === 'n' ? s : 0, st.side === 's' || st.side === 'n' ? 0 : s);
    kit.box(e, shafts!.h0, n, 0.46, shafts!.h1 - shafts!.h0, 0.46, along + 45, BRICK);
  }
}

/** A point `a` along a box's length and `c` across it from its middle. */
function alongOff(b: { e: number; n: number; heading: number }, a: number, c: number): P2 {
  const ue = Math.sin(b.heading);
  const un = Math.cos(b.heading);
  return [b.e + ue * a + un * c, b.n + un * a - ue * c];
}

/** Blind rectangular panels along an outer face, between s0 and s1, with a granite cornice at the eaves. */
function blindPanels(kit: Kit, F: Front, ground: (e: number, n: number) => number, skip: (u: number) => boolean = () => false): void {
  F.box(kit, F.length / 2, P.eaves - 0.25, 0.05, F.length + 0.1, 0.25, 0.3, GRANITE);
  const count = Math.floor(F.length / 4.5);
  for (let k = 0; k < count; k++) {
    const u = ((k + 0.5) / count) * F.length;
    if (skip(u)) continue;
    const g = ground(...F.en(u, 0.6));
    const top = P.eaves - 0.7;
    if (top - g < 1.6) continue;
    F.box(kit, u, g + 0.9, 0.01, 1.6, top - g - 1.0, 0.03, shade(SANDSTONE, 0.84));
  }
}

/** A blocked arcade on a yard face: the posts in the blocking, the beam, a lock-up's door in every other bay. */
function blockedArcade(kit: Kit, F: Front, ground: (e: number, n: number) => number, bays: number): void {
  const bw = F.length / bays;
  F.box(kit, F.length / 2, P.eaves - 0.25, 0.05, F.length + 0.1, 0.25, 0.3, GRANITE);
  F.box(kit, F.length / 2, P.eaves - P.lintel, 0.02, F.length, P.lintel - 0.25, 0.06, GRANITE);
  for (let k = 0; k <= bays; k++) {
    const u = k * bw;
    const g = ground(...F.en(u, 0.6));
    F.box(kit, u, g - 0.1, 0.03, 0.4, P.eaves - P.lintel - g + 0.1, 0.06, GRANITE);
  }
  for (let k = 0; k < bays; k++) {
    if (k % 2 === 0) continue;
    const u = (k + 0.5) * bw;
    const g = ground(...F.en(u, 0.6));
    F.box(kit, u, g, 0.02, Math.min(1.2, bw - 0.8), 2.1, 0.06, LOCKUP);
  }
}

/** A tapering granite post with its plinth and cap, from g to y1, in (e, n). */
function granitePost(kit: Kit, e: number, n: number, g: number, y1: number): void {
  const h = y1 - 0.22 - (g + 0.35);
  const shaft = new THREE.CylinderGeometry(0.17, 0.26, h + 0.45, 4, 1, true).rotateY(Math.PI / 4).translate(0, h / 2 - 0.45 / 2, 0);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(e, g + 0.35, -n), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -MARKET_BEARING * DEG), new THREE.Vector3(1, 1, 1));
  kit.add(shaft, m, GRANITE);
  kit.box(e, y1 - 0.22, n, 0.52, 0.22, 0.52, MARKET_BEARING, GRANITE);
}

/** A segmental arch's voussoirs on a face, from springing to crown across `span` about u. */
function segmentalArch(kit: Kit, F: Front, u: number, span: number, spring: number, crown: number, v = 0.05): void {
  for (let k = 0; k <= 6; k++) {
    const a = Math.PI * (0.12 + (0.76 * k) / 6);
    F.box(kit, u - Math.cos(a) * span * 0.56, spring + Math.sin(a) * (crown - spring) * 1.25 - 0.1, v, 0.62, 0.5, 0.3, GRANITE);
  }
}

export interface MarketBuilt {
  ranges: boolean;
  gate: boolean;
  court: boolean;
  /** Triangles drawn in the open kit (the `market` mesh). */
  open: number;
}

/**
 * Build the market (the studio and a test may leave it out). `kit` is the landmarks' kit (baked: the closed ranges),
 * `open` the market's own (not baked: the open parts, the Court House, the market day); `ground` is the town's ground.
 */
export function buildMarket(kit: Kit, open: Kit, ground: (e: number, n: number) => number, signs: Placed[]): MarketBuilt {
  const fine = open;
  const g = (u: number, v: number) => ground(...marketAt(u, v));
  const solids = marketSolids(ground);
  const Y = P.yard;

  // ---- The closed ranges: walls to the eaves (solid by being drawn), roofs, faces.
  for (const r of RANGES) {
    const { outer, inner, inward } = across(r);
    for (const [a, b] of closedOf(r)) {
      if (r.axis === 'u') uvBox(kit, a, b, Math.min(outer, inner), Math.max(outer, inner), MARKET_FOOT, P.eaves, SANDSTONE);
      else uvBox(kit, Math.min(outer, inner), Math.max(outer, inner), a, b, MARKET_FOOT, P.eaves, SANDSTONE);
      // The outer face (blind panels; the west range's blocked carriageway under its gable) and the yard face.
      const F = faceOf(r, a, b, 'outer');
      if (F.length > 1) blindPanels(kit, F, ground, r.side === 'w' ? (u) => Math.abs(F.uv(...marketAt(0, WEST_GATE))[0] - u) < 2.6 : undefined);
      const yardFrom = r.axis === 'u' ? Math.max(a, Y.u0) : a;
      const yardTo = r.axis === 'u' ? Math.min(b, Y.u1) : b;
      if (yardTo - yardFrom > 1.5) {
        const I = faceOf(r, yardFrom, yardTo, 'inner');
        blockedArcade(kit, I, ground, Math.max(1, Math.round(I.length / 2.7)));
      }
      void inward;
    }
    for (const [a, b] of roofClosedOf(r)) drawRangeRoof(kit, r, a, b);
  }
  // The west range's blocked carriageway: a coped gable over the outer wall, the arch's voussoirs, the blocking.
  {
    const r = RANGES.find((x) => x.side === 'w')!;
    const mid = WEST_GATE;
    const w = P.gate.u1 - P.gate.u0;
    const F = faceOf(r, mid - w / 2, mid + w / 2, 'outer');
    const gw = g(0.3, mid);
    const apex = 1.9;
    F.gable(kit, w / 2, P.eaves, -0.6, 0.05, w, apex, SANDSTONE);
    const ang = Math.atan2(apex, w / 2);
    const slope = Math.hypot(w / 2, apex);
    for (const s of [-1, 1]) F.box(kit, w / 2 + (s * w) / 4, P.eaves + apex / 2 - 0.12, -0.25, slope + 0.3, 0.24, 0.8, GRANITE, new THREE.Euler(0, 0, -s * ang));
    segmentalArch(kit, F, w / 2, w - 1.4, gw + 2.5, gw + 3.2, 0.06);
    F.box(kit, w / 2, gw, 0.04, w - 1.6, 2.6, 0.04, shade(SANDSTONE, 0.9));
    F.box(kit, w / 2, gw, 0.06, 1.2, 2.1, 0.06, LOCKUP);
  }
  // The closed ranges' stacks (the open parts' are drawn below, from the plan).
  for (const st of P.stacks) if (!stackIsOpen(st)) drawStack(kit, st);

  // ---- The open parts: their roofs over air, the walls, beams, posts and early stalls of the plan.
  for (const o of OPEN_PARTS) {
    const r = RANGES.find((x) => x.side === o.range)!;
    drawRangeRoof(open, r, o.s0, o.s1, open);
    const { outer, inner, inward } = across(r);
    const bw = (o.s1 - o.s0) / o.bays;
    // The truss over each post: the tie-beam (solid, from the plan) and its raking queen struts (drawing).
    for (let k = 1; k < o.bays; k++) {
      const s = o.s0 + k * bw;
      const mid = (r.c0 + r.c1) / 2;
      const half = (r.c1 - r.c0) / 2;
      for (const side of [-1, 1]) {
        const a = rangePt(r, s, mid + side * half * 0.45, P.eaves + 0.2);
        const b = rangePt(r, s, mid + side * half * 0.25, rangeRoofAt(r, s, mid + side * half * 0.25) - 0.35);
        roll(fine, a, b);
      }
    }
    if (o.kind === 'arcade') {
      // The outer face, blind (and on the south side the one window, with its mullions and transom: the list entry).
      const F = faceOf(r, o.s0, o.s1, 'outer');
      const window = o.id === 'south-east arcade' ? 2.6 : -99;
      blindPanels(open, F, ground, (u) => Math.abs(u - window) < 1.6);
      if (window > 0) {
        const gw = ground(...F.en(window, 0.6));
        F.box(open, window, gw + 1.0, 0.02, 1.7, 1.5, 0.06, DARK);
        F.box(open, window, gw + 1.0, 0.06, 0.1, 1.5, 0.1, TIMBER);
        F.box(open, window, gw + 1.95, 0.06, 1.7, 0.1, 0.1, TIMBER);
        F.box(open, window, gw + 0.92, 0.05, 2.0, 0.1, 0.16, GRANITE);
        F.box(open, window, gw + 2.5, 0.05, 2.0, 0.14, 0.16, GRANITE);
      }
      for (let k = 1; k < o.bays; k++) {
        const s = o.s0 + k * bw;
        const [u, v] = r.axis === 'u' ? [s, inner - inward * 0.25] : [inner - inward * 0.25, s];
        const [e, n] = marketAt(u, v);
        granitePost(open, e, n, g(u, v), P.eaves - P.lintel);
      }
      // The butcher's rail and its hooks in the first stall east of the carriageway (the list entry), and a vent.
      if (o.id === 'south-east arcade') {
        const s = o.s0 + bw / 2;
        const a = rangePt(r, s - bw / 2 + 0.4, outer + inward * (P.wall + 0.15), P.eaves - 1.4);
        const b = rangePt(r, s + bw / 2 - 0.4, outer + inward * (P.wall + 0.15), P.eaves - 1.4);
        roll(fine, a, b);
        for (let k = 0; k < 3; k++) {
          const f = (k + 0.5) / 3;
          fine.box(a[0] + (b[0] - a[0]) * f, P.eaves - 1.65, a[2] + (b[2] - a[2]) * f, 0.03, 0.25, 0.03, MARKET_BEARING, IRON);
        }
        const F2 = faceOf(r, o.s0, o.s1, 'outer');
        F2.box(open, F2.length - (bw / 2), P.eaves - 1.0, 0.05, 0.9, 0.45, 0.06, IRON);
      }
    } else if (o.id === 'north carriageway') {
      const F = faceOf(r, o.s0, o.s1, 'outer');
      const gw = ground(...F.en(F.length / 2, 0.6));
      segmentalArch(open, F, F.length / 2, F.length - 0.6, P.northArch.spring, P.northArch.crown, 0.05);
      void gw;
    }
  }
  for (const b of solids.boxes) {
    const hex =
      b.what === 'roof' ? -1 : b.what === 'wall' || b.what === 'pier' || b.what === 'attic' ? SANDSTONE : b.what === 'lintel' ? GRANITE : b.what === 'beam' ? TIMBER : b.what === 'counter' ? shade(GRANITE, 0.9) : -1;
    // A tie-beam at an open part's end lies against the cross wall there and is not drawn.
    if (hex >= 0 && !(b.what === 'beam' && beamAtEnd(b))) drawBox(open, b, hex);
  }
  for (const st of P.stacks) if (stackIsOpen(st)) drawStack(open, st);

  // ---- The south carriageway: piers, the arch, the gable over it, its roof and ceiling, the gates folded back.
  {
    const G = P.gable;
    const S = SOUTH_GATE;
    const road = new Front(toP2(marketAt(S.u0, S.v0)), toP2(marketAt(S.u1, S.v0)));
    // road's v is outward (−v of the market): towards Victoria Road. The yard face looks the other way.
    const yard = new Front(toP2(marketAt(S.u1, S.v1)), toP2(marketAt(S.u0, S.v1)));
    const w = S.u1 - S.u0;
    const depth = S.v1 - S.v0;
    const span = w - 2 * G.pier;
    const rise = (w / 2) * Math.tan(G.pitch * DEG);
    for (const F of [road, yard]) {
      segmentalArch(open, F, w / 2, span, G.spring, G.crown, 0.06);
      for (const s of [G.pier / 2, w - G.pier / 2]) F.box(open, s, MARKET_FOOT, 0.04, G.pier + 0.1, G.spring - MARKET_FOOT, 0.14, GRANITE);
      F.gable(open, w / 2, G.eaves, -0.7, 0, w, rise, SANDSTONE);
      const slope = Math.hypot(w / 2, rise);
      const ang = Math.atan2(rise, w / 2);
      for (const s of [-1, 1]) {
        F.box(open, w / 2 + (s * w) / 4, G.eaves + rise / 2 - 0.12, -0.3, slope + 0.3, 0.24, 0.8, GRANITE, new THREE.Euler(0, 0, -s * ang));
      }
    }
    road.roof(open, w / 2, G.eaves, -depth - 0.15, 0.15, w, rise, SLATE, G.over, 0.18);
    // The way through's ceiling, dark, under the attic.
    uvBox(open, S.u0 + G.pier, S.u1 - G.pier, S.v0 + 0.05, S.v1 - 0.05, G.crown - 0.06, G.crown, 0x2c2b29);
    // The gates, open: each leaf folded back against its pier inside the arch, planked diagonally, curving down to the
    // middle, with an iron spiked crest.
    for (const s of [-1, 1]) {
      const u = s < 0 ? G.pier + 0.08 : w - G.pier - 0.08;
      const leafW = span / 2;
      const gg = g(S.u0 + u, 1.0);
      for (let k = 0; k < 2; k++) {
        const f = (k + 0.5) / 2;
        const hgt = 2.5 - 0.5 * f;
        road.box(fine, u, gg, -0.9 - f * leafW, 0.06, hgt, leafW / 2 - 0.02, k % 2 ? 0x2f3a33 : 0x34403a);
      }
      road.box(fine, u, gg + 2.2, -0.9 - leafW / 2, 0.03, 0.3, leafW, IRON);
    }
  }

  // ---- The Court House.
  drawCourtHouse(open, fine, g, solids.boxes, signs);

  // ---- The market day.
  for (const s of STALLS) drawStall(open, fine, s, g);
  {
    const W2 = WEIGHER;
    const gw = g(W2.u, W2.v);
    uvBox(open, W2.u - W2.w / 2, W2.u + W2.w / 2, W2.v - W2.l / 2, W2.v + W2.l / 2, gw, gw + 0.16, 0x3b3f40);
    uvBox(open, W2.u - 0.06, W2.u + 0.06, W2.v + W2.l / 2 - 0.16, W2.v + W2.l / 2 - 0.04, gw + 0.16, gw + W2.h - 0.1, 0x8a2f25);
    uvBox(open, W2.u - 0.05, W2.u + 0.05, W2.v - W2.l / 2 + 0.05, W2.v + W2.l / 2, gw + W2.h - 0.12, gw + W2.h - 0.04, IRON);
  }
  // The garrison's notice on the west range's lock-ups over the inspection table, in the house style: the Russian
  // line first and larger.
  {
    const r = RANGES.find((x) => x.side === 'w')!;
    const insp = STALLS.find((x) => x.goods === 'inspection')!;
    const F = faceOf(r, insp.v - 2, insp.v + 2, 'inner');
    const u = F.uv(...marketAt(Y.u0, insp.v))[0];
    signs.push({
      spec: {
        lines: [
          { text: 'ИНСПЕКЦИЯ ПРОДУКТОВ', size: 1.25, font: 'sans' },
          { text: 'INSPECTION OF PRODUCE', size: 1.0, font: 'serif' },
          { text: 'ALL PRODUCE TO BE PRESENTED · GULLS ARE NOT PRODUCE', size: 0.55, font: 'serif', bold: false },
        ],
        fg: '#1d1f22',
        bg: '#efe9d6',
        edge: true,
        w: 1.9,
        h: 0.85,
      },
      m: F.m(u, P.eaves - 1.45, 0.12),
    });
  }
  const tris = open.pos.length / 9;
  return { ranges: true, gate: true, court: true, open: Math.round(tris) };
}

const toP2 = (p: [number, number]): P2 => [p[0], p[1]];

/** Whether a tie-beam is at either end of its open part. */
function beamAtEnd(b: MarketBox): boolean {
  const [u, v] = marketUV(b.e, b.n);
  return OPEN_PARTS.some((o) => {
    const s = RANGES.find((x) => x.side === o.range)!.axis === 'u' ? u : v;
    return Math.abs(s - o.s0) < 0.3 || Math.abs(s - o.s1) < 0.3;
  });
}

/** The Court House: columns and arches, the storey over them, the steps, the roof, the board of 1839. */
function drawCourtHouse(open: Kit, fine: Kit, g: (u: number, v: number) => number, boxes: MarketBox[], signs: Placed[]): void {
  const C = P.court;
  const cg = Math.min(g(C.u0, C.v0), g(C.u1, C.v0), g(C.u0, C.v1), g(C.u1, C.v1));
  for (const b of boxes) {
    if (b.what === 'column') drawBox(open, b, shade(SANDSTONE, 1.08));
    else if (b.what === 'court') drawBox(open, b, SANDSTONE);
    else if (b.what === 'blocked') drawBox(open, b, shade(SANDSTONE, 0.95));
    else if (b.what === 'landing' || b.what === 'steps') drawBox(open, b, GRANITE);
  }
  // A floor of flags under the arcade, a hand over the setts.
  uvBox(open, C.u0 + 0.05, C.u1 - 0.05, C.v0 + 0.05, C.v1 - 0.05, cg - 0.2, cg + 0.04, 0x8d887d);
  // The faces: south (along +u, looking −v), north, west, east, as Fronts looking out.
  const faces: { F: Front; side: 'long' | 'west' | 'east' }[] = [
    { F: new Front(toP2(marketAt(C.u0, C.v0)), toP2(marketAt(C.u1, C.v0))), side: 'long' },
    { F: new Front(toP2(marketAt(C.u1, C.v1)), toP2(marketAt(C.u0, C.v1))), side: 'long' },
    { F: new Front(toP2(marketAt(C.u0, C.v1)), toP2(marketAt(C.u0, C.v0))), side: 'west' },
    { F: new Front(toP2(marketAt(C.u1, C.v0)), toP2(marketAt(C.u1, C.v1))), side: 'east' },
  ];
  for (const { F, side } of faces) {
    const a = courtArches(side);
    const bw = F.length / a.bays;
    for (let k = 0; k < a.bays; k++) {
      const u = (k + 0.5) * bw;
      // The arch's head: the walling between the round head and the storey's foot, both sides of the wall.
      const aw = a.width;
      // A shape whose bottom edge is the arch: the rectangle less the half disc, drawn as a strip of triangles.
      const pts: THREE.Vector2[] = [];
      for (let j = 0; j <= 4; j++) {
        const t = Math.PI * (1 - j / 4);
        pts.push(new THREE.Vector2(Math.cos(t) * (aw / 2), Math.sin(t) * (aw / 2)));
      }
      const spandrel = new THREE.Shape([new THREE.Vector2(-bw / 2 + 0.31, 0), ...pts, new THREE.Vector2(bw / 2 - 0.31, 0), new THREE.Vector2(bw / 2 - 0.31, a.crown - a.spring + 0.02), new THREE.Vector2(-bw / 2 + 0.31, a.crown - a.spring + 0.02)]);
      open.add(new THREE.ExtrudeGeometry(spandrel, { depth: 0.6, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.6), F.m(u, a.spring, 0.02), SANDSTONE);
      F.box(open, u, a.spring + aw / 2 - 0.12, 0.05, 0.32, 0.42, 0.26, GRANITE);
    }
    // The band at the first floor in the green-grey stone of the dressings (the list entry), and the blind panels above.
    F.box(open, F.length / 2, C.floor - 0.15, 0.1, F.length + 0.2, 0.3, 0.24, GREEN_STONE);
    if (side === 'long') for (let k = 0; k < 4; k++) F.box(open, (k + 0.5) * bw, C.floor + 0.6, 0.02, bw - 1.2, C.eaves - C.floor - 1.2, 0.04, shade(SANDSTONE, 0.84));
    if (side === 'west') {
      F.box(open, F.length / 2, C.floor + 0.6, 0.05, 1.3, 1.4, 0.12, PAINT);
      F.box(open, F.length / 2, C.floor + 0.68, 0.08, 1.1, 1.24, 0.08, 0x1e252b);
    }
    if (side === 'east') {
      // The court's door at the first floor (part-glazed double doors with an overlight), and the market's doors under
      // the landing.
      F.box(open, F.length / 2, C.floor - 0.25, 0.05, 1.4, 2.5, 0.12, PAINT);
      F.box(open, F.length / 2, C.floor - 0.25, 0.08, 1.1, 2.2, 0.1, 0x3b2a1f);
      F.box(open, F.length / 2, cg, 0.04, 1.3, 2.0, 0.06, 0x3b2a1f);
    }
  }
  // The roof: two slopes over the long axis, gabled at the ends with carved bargeboards and pendants.
  const half = (C.v1 - C.v0) / 2 + C.over;
  const vm = (C.v0 + C.v1) / 2;
  const u0 = C.u0 - 0.6;
  const u1 = C.u1 + 0.6;
  for (const side of [-1, 1]) {
    const pts: P3[] = [
      [...marketAt(u0, vm + side * half), courtRoofAt(C.u0, vm + side * half)] as unknown as P3,
      [...marketAt(u1, vm + side * half), courtRoofAt(C.u0, vm + side * half)] as unknown as P3,
      [...marketAt(u1, vm), C.ridge] as unknown as P3,
      [...marketAt(u0, vm), C.ridge] as unknown as P3,
    ].map((p) => [p[0], p[2], p[1]] as P3);
    poly(open, pts, SLATE, 'up');
    poly(open, pts.map((p) => [p[0], p[1] - 0.2, p[2]] as P3), 0x5b4b3b, 'down');
  }
  for (const [u, sgn] of [
    [C.u0, -1],
    [C.u1, 1],
  ] as const) {
    // The gable wall, and the bargeboards a little out from it.
    const a: P3 = [...marketAt(u, vm - (C.v1 - C.v0) / 2), C.eaves] as unknown as P3;
    const b: P3 = [...marketAt(u, vm + (C.v1 - C.v0) / 2), C.eaves] as unknown as P3;
    const t: P3 = [...marketAt(u, vm), C.ridge - 0.05] as unknown as P3;
    poly(open, [a, b, t].map((p) => [p[0], p[2], p[1]] as P3), SANDSTONE, 'both');
    const uo = u + sgn * 0.5;
    for (const side of [-1, 1]) {
      const p0 = marketAt(uo, vm + side * half);
      const p1 = marketAt(uo, vm);
      const y0 = courtRoofAt(C.u0, vm + side * half) - 0.35;
      const y1 = C.ridge - 0.35;
      roll(open, [p0[0], y0, p0[1]], [p1[0], y1, p1[1]]);
      roll(open, [p0[0], y0 + 0.14, p0[1]], [p1[0], y1 + 0.14, p1[1]]);
      // The shaped brackets under the deep eaves.
      for (const du of [0.4, C.u1 - C.u0 - 0.4]) {
        const [e, n] = marketAt(C.u0 + du, vm + side * ((C.v1 - C.v0) / 2 + 0.3));
        open.box(e, C.eaves - 0.55, n, 0.6, 0.45, 0.16, MARKET_BEARING, PAINT);
      }
    }
    const [pe, pn] = marketAt(uo, vm);
    fine.box(pe, C.ridge - 1.3, pn, 0.14, 1.1, 0.14, MARKET_BEARING, PAINT);
  }
  // The axial stack, rendered.
  for (const b of boxes) if (b.what === 'stack' && Math.abs(b.h0 - (C.ridge - 1)) < 1e-6) drawBox(open, b, 0xc9c2b2);
  // The board of 1839 on the north side (the list entry; the mayor's name left off).
  const north = new Front(toP2(marketAt(C.u1, C.v1)), toP2(marketAt(C.u0, C.v1)));
  signs.push({
    spec: { lines: [{ text: 'NOTICE', size: 1.2, font: 'serif' }, { text: 'NO MULES TO BE LEFT ON ANY PUBLIC', size: 0.7, font: 'serif', bold: false }, { text: 'HIGHWAY, MARKET PLACE OR SLIP', size: 0.7, font: 'serif', bold: false }, { text: 'BY ORDER  ·  1839', size: 0.6, font: 'serif', bold: false }], fg: '#1d1f22', bg: '#e9e2cc', edge: true, w: 1.6, h: 0.9 },
    m: north.m(north.length * 0.62, C.floor + 1.0, 0.06),
  });
}

/** A trestle stall: its cloth-covered table, its goods, crates beneath, its awning in stripes on four poles. */
function drawStall(open: Kit, fine: Kit, s: Stall, g: (u: number, v: number) => number): void {
  const [hu, hv] = stallHalf(s);
  const gs = g(s.u, s.v);
  const inspection = s.goods === 'inspection';
  // The table top under its cloth, on trestles (the box down to the ground is what is solid: a cloth hangs to it).
  uvBox(open, s.u - hu, s.u + hu, s.v - hv, s.v + hv, gs + STALL.top - 0.06, gs + STALL.top, inspection ? BAIZE : CLOTH);
  const [cu, cv] = stallPoint(s, 0, STALL.depth / 2 - 0.01);
  const [fu, fv] = s.along === 'u' ? [hu, 0.01] : [0.01, hv];
  uvBox(open, cu - fu, cu + fu, cv - fv, cv + fv, gs + 0.05, gs + STALL.top - 0.06, inspection ? BAIZE : CLOTH);
  // The goods on it.
  const rng = (k: number) => {
    const x = Math.sin((s.u * 12.9898 + s.v * 78.233 + k * 37.719) * 43758.5453);
    return x - Math.floor(x);
  };
  const top = gs + STALL.top;
  const goodsColour: Record<string, number[]> = {
    greens: [0x4f7a34, 0x3d6b2b, 0x8a6a3a, 0xb7a05c],
    flowers: [0xc23b4c, 0xe3c94a, 0xe8e2d8, 0x8b4fa0],
    eggs: [0xe8dcc0, 0xd7c19a, 0xa07b50],
    fruit: [0xc8302a, 0x6aa036, 0xe0a83a, 0x7a2a3a],
    baskets: [0x9c7a46, 0x8a6638, 0xb49058],
    inspection: [0xd9d2bf, 0x1d1f22],
  };
  const cols = goodsColour[s.goods]!;
  if (inspection) {
    // Two forms in a tray, a rubber stamp, a ledger.
    const [lu, lv] = stallPoint(s, -0.5, 0);
    uvBox(open, lu - 0.2, lu + 0.2, lv - 0.15, lv + 0.15, top, top + 0.05, 0x5b2a24);
    const [tu, tv] = stallPoint(s, 0.4, 0.1);
    uvBox(open, tu - 0.16, tu + 0.16, tv - 0.12, tv + 0.12, top, top + 0.02, PAINT);
    const [su, sv] = stallPoint(s, 0.8, 0.05);
    uvBox(open, su - 0.03, su + 0.03, sv - 0.03, sv + 0.03, top, top + 0.1, TIMBER);
  } else {
    for (let k = 0; k < 3; k++) {
      const a = -STALL.len / 2 + 0.4 + (k * (STALL.len - 0.8)) / 2;
      const [bu, bv] = stallPoint(s, a, (rng(k) - 0.5) * 0.3);
      const hex = cols[k % cols.length]!;
      if (s.goods === 'flowers') {
        // A bucket of flowers.
        uvBox(open, bu - 0.16, bu + 0.16, bv - 0.16, bv + 0.16, top, top + 0.45, hex);
      } else if (s.goods === 'baskets') {
        uvBox(open, bu - 0.17, bu + 0.17, bv - 0.14, bv + 0.14, top, top + 0.22 + rng(k + 9) * 0.1, hex);
      } else if (s.goods === 'eggs') {
        uvBox(open, bu - 0.16, bu + 0.16, bv - 0.13, bv + 0.13, top, top + 0.1, hex);
      } else {
        // A tray heaped up.
        uvBox(open, bu - 0.2, bu + 0.2, bv - 0.16, bv + 0.16, top, top + 0.14, hex);
      }
    }
    // Crates under the table and a sack beside it.
    const [bu, bv] = stallPoint(s, -0.6, -0.1);
    uvBox(fine, bu - 0.25, bu + 0.25, bv - 0.18, bv + 0.18, gs, gs + 0.32, 0x8f6b43);
  }
  if (s.awning) {
    // The awning: a canvas in stripes along its length, a valance at the front, on four poles.
    const [c0, c1] = s.awning;
    const n = 4;
    for (let k = 0; k < n; k++) {
      const a0 = -STALL.awnLen / 2 + (k * STALL.awnLen) / n;
      const a1 = a0 + STALL.awnLen / n;
      const [p0u, p0v] = stallPoint(s, a0, 0.3 - STALL.awnDepth / 2);
      const [p1u, p1v] = stallPoint(s, a1, 0.3 + STALL.awnDepth / 2);
      uvBox(open, Math.min(p0u, p1u), Math.max(p0u, p1u), Math.min(p0v, p1v), Math.max(p0v, p1v), gs + STALL.awnH - STALL.awnThick, gs + STALL.awnH, k % 2 ? c1 : c0);
    }
    // The valance along the front, in the first stripe's colour.
    const [q0u, q0v] = stallPoint(s, -STALL.awnLen / 2, 0.3 + STALL.awnDepth / 2 - 0.02);
    const [q1u, q1v] = stallPoint(s, STALL.awnLen / 2, 0.3 + STALL.awnDepth / 2);
    uvBox(fine, Math.min(q0u, q1u), Math.max(q0u, q1u), Math.min(q0v, q1v), Math.max(q0v, q1v), gs + STALL.awnH - 0.32, gs + STALL.awnH - STALL.awnThick, c0);
    for (const [a, f] of awningPoles()) {
      const [u, v] = stallPoint(s, a, f);
      uvBox(open, u - STALL.poleR, u + STALL.poleR, v - STALL.poleR, v + STALL.poleR, g(u, v) - 0.05, gs + STALL.awnH - STALL.awnThick, TIMBER);
    }
  }
}

/** For tests and the report: the ridge of each range (m ODN). */
export const MARKET_RIDGES = { s: rangeRidge('s'), n: rangeRidge('n'), w: rangeRidge('w'), e: rangeRidge('e') };
