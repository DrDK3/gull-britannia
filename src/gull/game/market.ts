/**
 * The Pannier Market of 1828 on a market day of June 1967, open to the gull (the owner, 15 December 2026: "Please make
 * the market in Dartmouth historically accurate and accessible"; backlog O-65; docs/1967/market.md).
 *
 * The market is a square of long, low ranges round a cobbled yard with the Market Court House in its middle (list
 * entries 1297094 and 1197497). Single-storey stalls face into the yard behind open arcades on tapering granite posts,
 * backing onto blind outer walls. Carriageways run through the north and south ranges (the south one under a gable,
 * with its double gates); the west range's has been blocked and let as lock-ups, and so have its arcade and the east
 * range's. In 1967 the south range's arcades are open on both sides of its carriageway, three bays of the north
 * range's are open east of its carriageway, a covered way at the south-east corner leads to Market Street, and the
 * Court House stands on its ground-floor arcade of round arches, open, as it was built, with the court over it.
 *
 * What is open is a roof with air under it, which a height grid cannot hold (one height a cell: a roof baked into it
 * is a block to the ground). So, as Kingswear's train shed is (src/render/railway.ts trainShedSolids), what is solid
 * of the open parts is this plan: level boxes and posts with the air under them, listed by the bake as the scenery's
 * `market` solids (tag `roof`, seen from underneath as their undersides), and the drawing of those parts is the
 * `market` mesh, which the bake leaves out (src/gull/view/heightCapture.ts SKIP). The closed ranges (the lock-ups, the
 * corner pavilions) are solid by being drawn, as before: their roofs are cells of the fine grid. The stalls of the
 * market day, the garrison's inspection table and the weighing machine are solid by this plan too, the same on both
 * presets.
 *
 * One set of figures for each thing (the plant's way, ./plant.ts): the drawing (src/render/landmarks67/market.ts) is
 * made from the same constants and the same boxes. DOM-free and three.js-free.
 *
 * Frame: the market's own, `u` metres along its south wall from the south-west corner (bearing BEARING, east-north-
 * east), `v` metres from that wall into the market (north-north-west); heights are m ODN. `marketAt(u, v)` is (e, n).
 */
import type { PlantBox, PlantPost } from './plant';
import type { SceneryList, SceneryThing, ShapeData } from './scenery';

const rad = (d: number) => (d * Math.PI) / 180;
const cm = (v: number) => Math.round(v * 100) / 100;
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** The market's south-west corner (the outer corner of the corner pavilion on Victoria Road), from the data's outline. */
export const MARKET_ORIGIN: readonly [number, number] = [-504.3, 381.5];
/** The compass bearing of the south wall, west to east (deg): the outline's own, (36.2, 13.0) m over its length. */
export const MARKET_BEARING = (Math.atan2(36.2, 13.0) * 180) / Math.PI;
const UE = Math.sin(rad(MARKET_BEARING));
const UN = Math.cos(rad(MARKET_BEARING));

/** (e, n) of the market's (u, v). */
export function marketAt(u: number, v: number): [number, number] {
  return [MARKET_ORIGIN[0] + UE * u - UN * v, MARKET_ORIGIN[1] + UN * u + UE * v];
}

/** The market's (u, v) of (e, n). */
export function marketUV(e: number, n: number): [number, number] {
  const de = e - MARKET_ORIGIN[0];
  const dn = n - MARKET_ORIGIN[1];
  return [de * UE + dn * UN, -de * UN + dn * UE];
}

/**
 * The market's figures (docs/1967/market.md says which are measured and which estimated). The outer square and the
 * yard are the data's outline (E: square on plan, as the list entry says); the eaves and the pitch are estimated.
 */
export const MARKET_PLAN = {
  /** The outer square (m): along the south wall, and from it to the north wall's outer face. */
  W: 38.5,
  D: 37.6,
  /** The cobbled yard inside the ranges. */
  yard: { u0: 6.35, u1: 31.4, v0: 6.25, v1: 31.1 },
  /** The ranges' eaves (m ODN: about 3.2 m over the yard, which falls from 1.6 at its east side to 1.2 at its west). */
  eaves: 4.6,
  /** The slate roofs' pitch (deg) and how far their eaves are carried out past the walls (m). */
  pitch: 33,
  over: 0.35,
  /** The outer walls' thickness (m). */
  wall: 0.6,
  /** The arcades' granite posts: their radius at the foot, and the granite beam (lintel) they carry, under the eaves. */
  postR: 0.22,
  lintel: 0.45,
  /** The carriageways through the south and north ranges (u, m), on the one axis. */
  gate: { u0: 16.6, u1: 20.74 },
  /** The south carriageway's gable: its eaves over the ranges', its pitch (deg), its piers' thickness, the arch. */
  gable: { eaves: 5.2, pitch: 48, pier: 0.7, over: 0.25, spring: 3.9, crown: 4.65 },
  /** The north carriageway's arch in the outer wall (m ODN). */
  northArch: { spring: 3.7, crown: 4.35 },
  /** The covered way to Market Street at the south-east corner, between the corner pavilion and the east range (v). */
  passage: { v0: 6.25, v1: 8.58 },
  /** The Market Court House in the middle of the yard: its outline (u, v), first floor, eaves and ridge (m ODN). */
  court: { u0: 12.5, u1: 25.5, v0: 14.85, v1: 22.9, floor: 4.85, eaves: 6.9, ridge: 9.6, over: 0.7 },
  /** Where the outer walls carry a stack (`side`, and how far along it, m). */
  stacks: [
    { side: 's', at: 11.5 },
    { side: 's', at: 26.0 },
    { side: 'n', at: 10.0 },
    { side: 'n', at: 24.7 },
    { side: 'w', at: 12.0 },
    { side: 'w', at: 26.5 },
    { side: 'e', at: 16.0 },
    { side: 'e', at: 27.0 },
  ] as const,
} as const;

const P = MARKET_PLAN;
const T = Math.tan(rad(P.pitch));

/**
 * The four ranges' roofs, each a prism hipped at both ends (the list entry: "roofs hipped on the corners"); where two
 * meet at a corner the higher of the two is the roof (a hip outside, a valley towards the yard). `s` runs along the
 * range, `c` across it.
 */
export interface RangeRoof {
  side: 's' | 'n' | 'w' | 'e';
  /** Along: 'u' (south and north) or 'v' (west and east). */
  axis: 'u' | 'v';
  s0: number;
  s1: number;
  c0: number;
  c1: number;
}

export const RANGES: readonly RangeRoof[] = [
  { side: 's', axis: 'u', s0: 0, s1: P.W, c0: 0, c1: P.yard.v0 },
  { side: 'n', axis: 'u', s0: 0, s1: P.W, c0: P.yard.v1, c1: P.D },
  { side: 'w', axis: 'v', s0: 0, s1: P.D, c0: 0, c1: P.yard.u0 },
  { side: 'e', axis: 'v', s0: 0, s1: P.D, c0: P.yard.u1, c1: P.W },
];

/**
 * How far past a roof's edge a point is still on it (m). An eaves' corner is worked out by sums (a middle plus a half
 * width), and comes out a rounding error past the edge as often as on it: without this the north range's slates, the
 * east range's towards the yard and the Court House's north slope were given a corner at -Infinity and were not drawn
 * (the flat heads of the walls showed in their place, brown, and the bake took the walls' heads for the roofs).
 */
const ROOF_EDGE = 1e-6;

/** A range's roof over (s, c) in its own frame (m ODN), its eaves carried out by `over`; -Infinity off it. */
export function rangeRoofAt(r: RangeRoof, s: number, c: number): number {
  const H = (r.c1 - r.c0) / 2 + P.over;
  const cm0 = (r.c0 + r.c1) / 2;
  const d = Math.min(H - Math.abs(c - cm0), s - (r.s0 - P.over), r.s1 + P.over - s);
  if (d < -ROOF_EDGE) return -Infinity;
  return P.eaves - T * P.over + T * Math.max(0, d);
}

/** The roof of the ranges over (u, v) (m ODN), the higher where two meet; -Infinity off the ranges. */
export function marketRoofAt(u: number, v: number): number {
  let h = -Infinity;
  for (const r of RANGES) h = Math.max(h, r.axis === 'u' ? rangeRoofAt(r, u, v) : rangeRoofAt(r, v, u));
  return h;
}

/**
 * The open parts of the ranges (u0..u1 along an 'u' range, v0..v1 along a 'v' one), whose roofs have air under them:
 * the south range's arcades either side of its carriageway, the north range's carriageway and its three open bays,
 * and the covered way at the south-east corner. Everything else of the ranges is closed (lock-ups, the corner
 * pavilions) and solid by being drawn.
 */
export interface OpenPart {
  id: string;
  range: 's' | 'n' | 'e';
  s0: number;
  s1: number;
  /** Bays of open arcade towards the yard (posts between them), or a way through ('through'). */
  kind: 'arcade' | 'through';
  bays: number;
}

/** The north range's open bays: three of the four east of its carriageway (A: the list entry has it "partly blocked"). */
const NORTH_BAY = (P.yard.u1 - P.gate.u1) / 4;
export const OPEN_PARTS: readonly OpenPart[] = [
  { id: 'south-west arcade', range: 's', s0: P.yard.u0, s1: P.gate.u0, kind: 'arcade', bays: 4 },
  { id: 'south-east arcade', range: 's', s0: P.gate.u1, s1: P.yard.u1, kind: 'arcade', bays: 4 },
  { id: 'north carriageway', range: 'n', s0: P.gate.u0, s1: P.gate.u1, kind: 'through', bays: 1 },
  { id: 'north arcade', range: 'n', s0: P.gate.u1, s1: P.gate.u1 + 3 * NORTH_BAY, kind: 'arcade', bays: 3 },
  { id: 'covered way', range: 'e', s0: P.passage.v0, s1: P.passage.v1, kind: 'through', bays: 1 },
];

/** The south carriageway under its gable (u0..u1 across, the south range's depth through). */
export const SOUTH_GATE = { u0: P.gate.u0, u1: P.gate.u1, v0: 0, v1: P.yard.v0 };

// ------------------------------------------------------------------ the market day

/** A stall, a table or a machine in the yard: its middle (u, v), which way it runs, and which way it faces. */
export interface Stall {
  id: string;
  u: number;
  v: number;
  /** Its length runs along 'u' or 'v'. */
  along: 'u' | 'v';
  /** The side its customers stand (the stallholder stands on the other): +1 is towards +u or +v. */
  front: 1 | -1;
  /** What it sells, for the drawing (src/render/landmarks67/market.ts). */
  goods: 'greens' | 'flowers' | 'eggs' | 'fruit' | 'baskets' | 'inspection';
  /** A canvas awning on four poles over it (and the awning's two colours, for the drawing). */
  awning?: readonly [number, number];
}

/** The table's size (m: length, depth, height) and the awning's (length, depth, the canvas's height over the yard). */
export const STALL = { len: 2.4, depth: 0.9, top: 0.85, awnLen: 2.9, awnDepth: 1.9, awnH: 2.3, awnThick: 0.08, poleR: 0.035 } as const;

/**
 * The stalls of a market day (A: trestle stalls under striped awnings, as the town's market had them; docs/1967/
 * market.md), set clear of the walks the street's walkers take across the yard (round the Court House, about 1.5 m
 * off it, and from the carriageways), of the gateways and of the arcades.
 */
export const STALLS: readonly Stall[] = [
  { id: 'greens', u: 11.5, v: 28.6, along: 'u', front: -1, goods: 'greens', awning: [0x2f6b45, 0xe9e3d0] },
  // The lead, 16 December: the flowers stood at (24.0, 28.6), where the garrison's newspaper kiosk already stands
  // (KIOSKS, src/render/dressing/plan.ts: (-490.5, 417) is (25.0, 28.75) here), the kiosk through the awning. Now on
  // the east side beyond the eggs, clear of the kiosk, of the walk round the Court House and of the path to the corner.
  { id: 'flowers', u: 29.6, v: 23.6, along: 'v', front: -1, goods: 'flowers', awning: [0x9a3b33, 0xe9e3d0] },
  { id: 'eggs', u: 29.6, v: 18.0, along: 'v', front: -1, goods: 'eggs', awning: [0x2d4a72, 0xe9e3d0] },
  { id: 'fruit', u: 15.0, v: 12.6, along: 'u', front: -1, goods: 'fruit', awning: [0x9a3b33, 0xe9e3d0] },
  { id: 'baskets', u: 23.0, v: 12.6, along: 'u', front: -1, goods: 'baskets', awning: [0x2f6b45, 0xe9e3d0] },
  // The garrison's table for the inspection of produce, against the west range's lock-ups, no awning.
  { id: 'inspection', u: 8.0, v: 17.5, along: 'v', front: 1, goods: 'inspection' },
];

/** The weighing machine (a platform scale with its beam on a column), by the inspection table. */
export const WEIGHER = { u: 8.0, v: 21.4, w: 0.55, l: 0.7, h: 1.15 } as const;

/** Where a stall's table is: its corners' half sizes along u and v. */
export function stallHalf(s: Stall, len: number = STALL.len, depth: number = STALL.depth): [number, number] {
  return s.along === 'u' ? [len / 2, depth / 2] : [depth / 2, len / 2];
}

/** A point `a` m along a stall and `f` m towards its front, from its middle: (u, v). */
export function stallPoint(s: Stall, a: number, f: number): [number, number] {
  return s.along === 'u' ? [s.u + a, s.v + s.front * f] : [s.u + s.front * f, s.v + a];
}

// ------------------------------------------------------------------ the solids

/** A level box of the plan, in the market's frame, with what it is (the drawing colours it by that). */
export interface MarketBox extends PlantBox {
  what: string;
}

export interface MarketSolids {
  boxes: MarketBox[];
  posts: (PlantPost & { what: string })[];
}

/** The roof's steps (m wide) and the slab under each step's top (m): a gull walks up them (under 0.3 m apart). */
const STEP_W = 0.4;
const STEP_T = 0.3;
/** The yard's lowest ground (m ODN) less a margin: a wall's or a block's foot, under the ground everywhere. */
export const MARKET_FOOT = 0.6;

/** The box (u0..u1) × (v0..v1) × (h0..h1) in (e, n), its length along u. */
function uvBox(what: string, u0: number, u1: number, v0: number, v1: number, h0: number, h1: number): MarketBox {
  const [e, n] = marketAt((u0 + u1) / 2, (v0 + v1) / 2);
  return { what, e, n, heading: rad(MARKET_BEARING), hz: Math.abs(u1 - u0) / 2, hx: Math.abs(v1 - v0) / 2, h0, h1 };
}

/** The court house's roof over (u, v): gabled at its ends, deep eaves (m ODN); -Infinity off it. */
export function courtRoofAt(u: number, v: number): number {
  const C = P.court;
  const half = (C.v1 - C.v0) / 2 + C.over;
  const mid = (C.v0 + C.v1) / 2;
  if (u < C.u0 - 0.6 - ROOF_EDGE || u > C.u1 + 0.6 + ROOF_EDGE || Math.abs(v - mid) > half + ROOF_EDGE) return -Infinity;
  return C.eaves - 0.25 + ((C.ridge - C.eaves + 0.25) * Math.max(0, half - Math.abs(v - mid))) / half;
}

/** The south carriageway's gable roof over (u, v), its ridge along v (m ODN); -Infinity off it. */
export function gateRoofAt(u: number, v: number): number {
  const G = P.gable;
  const half = (SOUTH_GATE.u1 - SOUTH_GATE.u0) / 2 + G.over;
  const mid = (SOUTH_GATE.u0 + SOUTH_GATE.u1) / 2;
  if (v < SOUTH_GATE.v0 - 0.15 - ROOF_EDGE || v > SOUTH_GATE.v1 + 0.15 + ROOF_EDGE || Math.abs(u - mid) > half + ROOF_EDGE) return -Infinity;
  return G.eaves - G.over * Math.tan(rad(G.pitch)) + Math.tan(rad(G.pitch)) * Math.max(0, half - Math.abs(u - mid));
}

/** The court house's arches on a side: the bays, each arch's width and where it springs (m ODN). */
export function courtArches(side: 'long' | 'west' | 'east'): { bays: number; width: number; spring: number; crown: number } {
  const C = P.court;
  const len = side === 'long' ? C.u1 - C.u0 : C.v1 - C.v0;
  const bays = side === 'long' ? 4 : side === 'west' ? 2 : 3;
  const bw = len / bays;
  const width = bw - 0.7;
  const crown = C.floor - 0.45;
  return { bays, width, spring: crown - width / 2, crown };
}

/** The steps of the court house's east end: two flights up to a landing before the court's door. */
export const COURT_STEPS = { landingW: 2.6, landingD: 1.3, rise: 0.36, tread: 0.3, flightW: 1.1 } as const;

/**
 * What is solid of the market's open parts, its Court House and its market day, in (e, n): level boxes and posts. The
 * ground is the town's as drawn (m ODN): a stall stands on it, a post goes down to it.
 */
export function marketSolids(ground: (e: number, n: number) => number): MarketSolids {
  const boxes: MarketBox[] = [];
  const posts: (PlantPost & { what: string })[] = [];
  const g = (u: number, v: number) => ground(...marketAt(u, v));
  const post = (what: string, u: number, v: number, h0: number, h1: number, r: number) => {
    const [e, n] = marketAt(u, v);
    posts.push({ what, e, n, h0, h1, r });
  };
  const E = P.eaves;
  const Y = P.yard;
  // The open parts of the ranges.
  for (const o of OPEN_PARTS) {
    const r = RANGES.find((x) => x.side === o.range)!;
    // Across the range: from its outer face to its yard face (cOut, cIn), each with the wall's thickness.
    const outer = r.side === 's' ? 0 : r.side === 'n' ? P.D : P.W;
    const inner = r.side === 's' ? Y.v0 : r.side === 'n' ? Y.v1 : Y.u1;
    const inward = Math.sign(inner - outer);
    const box = (what: string, s0: number, s1: number, c0: number, c1: number, h0: number, h1: number) =>
      r.axis === 'u' ? boxes.push(uvBox(what, s0, s1, Math.min(c0, c1), Math.max(c0, c1), h0, h1)) : boxes.push(uvBox(what, Math.min(c0, c1), Math.max(c0, c1), s0, s1, h0, h1));
    // The roof's steps across, over the part's length (no hip falls inside an open part).
    const H = (r.c1 - r.c0) / 2 + P.over;
    const mid = (r.c0 + r.c1) / 2;
    const n = Math.ceil((2 * H) / STEP_W);
    for (let k = 0; k < n; k++) {
      const c0 = mid - H + (2 * H * k) / n;
      const c1 = mid - H + (2 * H * (k + 1)) / n;
      const top = rangeRoofAt(r, (o.s0 + o.s1) / 2, (c0 + c1) / 2);
      box('roof', o.s0 - 0.01, o.s1 + 0.01, c0 - 0.005, c1 + 0.005, top - STEP_T, top);
    }
    // The tie-beams of the trusses, one over each post (and at each end), across the range under the roof.
    const bw = (o.s1 - o.s0) / o.bays;
    for (let k = 0; k <= o.bays; k++) {
      const s = o.s0 + k * bw + (k === 0 ? 0.15 : k === o.bays ? -0.15 : 0);
      box('beam', s - 0.1, s + 0.1, outer + inward * P.wall, inner - inward * 0.1, E - 0.05, E + 0.2);
    }
    if (o.kind === 'arcade') {
      // The outer wall, to the eaves; the granite beam over the arcade; its posts.
      box('wall', o.s0, o.s1, outer, outer + inward * P.wall, MARKET_FOOT, E);
      box('lintel', o.s0, o.s1, inner - inward * 0.5, inner, E - P.lintel, E);
      for (let k = 1; k < o.bays; k++) {
        const s = o.s0 + k * bw;
        const [u, v] = r.axis === 'u' ? [s, inner - inward * 0.25] : [inner - inward * 0.25, s];
        post('post', u, v, g(u, v) - 0.3, E - P.lintel, P.postR);
      }
      // The early stalls along the back wall, one a bay (the list entry: still there on the south side).
      if (r.side === 's') {
        for (let k = 0; k < o.bays; k++) {
          const s0 = o.s0 + k * bw + 0.2;
          const s1 = o.s0 + (k + 1) * bw - 0.2;
          box('counter', s0, s1, outer + inward * P.wall, outer + inward * (P.wall + 0.85), MARKET_FOOT, g((s0 + s1) / 2, 1.0) + 0.85);
        }
      }
    } else if (o.id === 'north carriageway') {
      // The way through: the arch's walling over it in the outer wall, the granite beam on the yard side.
      box('wall', o.s0, o.s1, outer, outer + inward * P.wall, P.northArch.crown, E);
      box('lintel', o.s0, o.s1, inner - inward * 0.5, inner, E - P.lintel, E);
      // A partition between it and the open bays east of it.
      box('wall', o.s1, o.s1 + 0.45, outer + inward * P.wall, inner - inward * 0.5, MARKET_FOOT, E);
    } else {
      // The covered way: a beam at each end under the eaves.
      box('lintel', o.s0, o.s1, P.W - 0.5, P.W, E - 0.3, E);
      box('lintel', o.s0, o.s1, Y.u1, Y.u1 + 0.5, E - 0.3, E);
    }
  }
  // The stacks on the outer walls over the open parts (the others are drawn in the closed ranges, and baked).
  for (const st of P.stacks) {
    if (!stackIsOpen(st)) continue;
    for (const b of stackBoxes(st)) boxes.push(b);
  }
  // The south carriageway: its piers, the walling over its arch on both faces, the attic over the way, its gable roof.
  const G = P.gable;
  const S = SOUTH_GATE;
  boxes.push(uvBox('pier', S.u0, S.u0 + G.pier, S.v0, S.v1, MARKET_FOOT, G.eaves));
  boxes.push(uvBox('pier', S.u1 - G.pier, S.u1, S.v0, S.v1, MARKET_FOOT, G.eaves));
  boxes.push(uvBox('attic', S.u0 + G.pier, S.u1 - G.pier, S.v0, S.v1, G.crown, G.eaves));
  {
    const half = (S.u1 - S.u0) / 2 + G.over;
    const mid = (S.u0 + S.u1) / 2;
    const n = Math.ceil((2 * half) / STEP_W);
    for (let k = 0; k < n; k++) {
      const u0 = mid - half + (2 * half * k) / n;
      const u1 = mid - half + (2 * half * (k + 1)) / n;
      const top = gateRoofAt((u0 + u1) / 2, (S.v0 + S.v1) / 2);
      boxes.push(uvBox('roof', u0 - 0.005, u1 + 0.005, S.v0 - 0.15, S.v1 + 0.15, Math.max(G.eaves - 0.4, top - STEP_T), top));
    }
  }
  // The Court House: its columns, the storey over the arches, the steps at its east end, its roof.
  const C = P.court;
  const cg = Math.min(g(C.u0, C.v0), g(C.u1, C.v0), g(C.u0, C.v1), g(C.u1, C.v1));
  for (const side of ['s', 'n', 'w', 'e'] as const) {
    const long = side === 's' || side === 'n';
    const a = courtArches(long ? 'long' : side === 'w' ? 'west' : 'east');
    const len = long ? C.u1 - C.u0 : C.v1 - C.v0;
    const bw = len / a.bays;
    for (let k = 0; k <= a.bays; k++) {
      const s = k * bw;
      const [u, v] = long ? [C.u0 + s, side === 's' ? C.v0 + 0.31 : C.v1 - 0.31] : [side === 'w' ? C.u0 + 0.31 : C.u1 - 0.31, C.v0 + s];
      boxes.push(uvBox('column', u - 0.31, u + 0.31, v - 0.31, v + 0.31, cg - 0.3, a.crown));
    }
  }
  boxes.push(uvBox('court', C.u0, C.u1, C.v0, C.v1, courtArches('long').crown, C.eaves));
  // The two eastern bays of the north side, blocked with masonry (the list entry), and the east end under its stairs.
  {
    const bw = (C.u1 - C.u0) / 4;
    boxes.push(uvBox('blocked', C.u1 - 2 * bw, C.u1, C.v1 - 0.6, C.v1, cg - 0.3, courtArches('long').crown));
    boxes.push(uvBox('blocked', C.u1 - 0.6, C.u1, C.v0, C.v1, cg - 0.3, courtArches('east').crown));
  }
  {
    const half = (C.v1 - C.v0) / 2 + C.over;
    const mid = (C.v0 + C.v1) / 2;
    const n = Math.ceil((2 * half) / STEP_W);
    for (let k = 0; k < n; k++) {
      const v0 = mid - half + (2 * half * k) / n;
      const v1 = mid - half + (2 * half * (k + 1)) / n;
      const top = courtRoofAt((C.u0 + C.u1) / 2, (v0 + v1) / 2);
      boxes.push(uvBox('roof', C.u0 - 0.6, C.u1 + 0.6, v0 - 0.005, v1 + 0.005, Math.max(C.eaves - 0.6, top - STEP_T), top));
    }
    // The axial stack.
    boxes.push(uvBox('stack', (C.u0 + C.u1) / 2 - 0.55, (C.u0 + C.u1) / 2 + 0.55, mid - 0.4, mid + 0.4, C.ridge - 1, C.ridge + 1.5));
  }
  for (const b of courtSteps(cg)) boxes.push(b);
  // The market day: the stalls' tables and awnings, the inspection table, the weighing machine.
  for (const s of STALLS) {
    const [hu, hv] = stallHalf(s);
    const gs = g(s.u, s.v);
    boxes.push(uvBox(s.goods === 'inspection' ? 'table' : 'stall', s.u - hu, s.u + hu, s.v - hv, s.v + hv, gs - 0.3, gs + STALL.top));
    if (s.awning) {
      const [au, av] = stallHalf(s, STALL.awnLen, STALL.awnDepth);
      // The awning stands a little towards the front, over the customers' heads.
      const [cu, cv] = stallPoint(s, 0, 0.3);
      boxes.push(uvBox('awning', cu - au, cu + au, cv - av, cv + av, gs + STALL.awnH - STALL.awnThick, gs + STALL.awnH));
      for (const [a, f] of awningPoles()) {
        const [u, v] = stallPoint(s, a, f);
        post('pole', u, v, g(u, v) - 0.2, gs + STALL.awnH - STALL.awnThick, STALL.poleR);
      }
    }
  }
  {
    const W = WEIGHER;
    const gw = g(W.u, W.v);
    boxes.push(uvBox('weigher', W.u - W.w / 2, W.u + W.w / 2, W.v - W.l / 2, W.v + W.l / 2, gw - 0.2, gw + W.h));
  }
  return { boxes, posts };
}

/** The awning's four poles about a stall's middle: (along, towards the front), m. */
export function awningPoles(): [number, number][] {
  const a = STALL.awnLen / 2 - 0.1;
  const f0 = 0.3 - STALL.awnDepth / 2 + 0.1;
  const f1 = 0.3 + STALL.awnDepth / 2 - 0.1;
  return [
    [-a, f0],
    [a, f0],
    [-a, f1],
    [a, f1],
  ];
}

/** The court house's east steps: the landing and two flights that come down north and south along the end wall. */
export function courtSteps(cg: number): MarketBox[] {
  const C = P.court;
  const K = COURT_STEPS;
  const out: MarketBox[] = [];
  const mid = (C.v0 + C.v1) / 2;
  const top = C.floor - 0.25;
  // The landing before the door, out from the east end.
  out.push(uvBox('landing', C.u1, C.u1 + K.landingD, mid - K.landingW / 2, mid + K.landingW / 2, cg - 0.3, top));
  for (const sgn of [-1, 1]) {
    for (let k = 0; k < 12; k++) {
      const h = top - (k + 1) * K.rise;
      if (h <= cg + 0.05) break;
      const v0 = mid + sgn * (K.landingW / 2 + k * K.tread);
      const v1 = v0 + sgn * K.tread;
      out.push(uvBox('steps', C.u1, C.u1 + K.flightW, Math.min(v0, v1), Math.max(v0, v1), cg - 0.3, h));
    }
  }
  return out;
}

/** Whether a stack stands on an open part's outer wall (so that it is the plan's) or on a closed range (drawn, baked). */
export function stackIsOpen(st: (typeof MARKET_PLAN.stacks)[number]): boolean {
  const range = st.side === 's' ? 's' : st.side === 'n' ? 'n' : st.side === 'e' ? 'e' : 'w';
  return OPEN_PARTS.some((o) => o.range === range && o.kind === 'arcade' && st.at > o.s0 && st.at < o.s1);
}

/** The ridge of a range over its middle (m ODN). */
export function rangeRidge(side: 's' | 'n' | 'w' | 'e'): number {
  const r = RANGES.find((x) => x.side === side)!;
  return rangeRoofAt(r, (r.s0 + r.s1) / 2, (r.c0 + r.c1) / 2);
}

/** A stack on an outer wall: the stone breast to over the ridge, and its two brick shafts as one box over that. */
export function stackBoxes(st: (typeof MARKET_PLAN.stacks)[number]): MarketBox[] {
  const ridge = rangeRidge(st.side);
  const top = ridge + 0.2;
  // (along, across): the breast 1.5 m along the wall, 0.7 m deep, half in it.
  const across = st.side === 's' ? 0 : st.side === 'n' ? P.D : st.side === 'w' ? 0 : P.W;
  const out = st.side === 's' || st.side === 'w' ? -1 : 1;
  const c0 = across + out * 0.35;
  const c1 = across - out * 0.35;
  const s0 = st.at - 0.75;
  const s1 = st.at + 0.75;
  const shaft0 = st.at - 0.6;
  const shaft1 = st.at + 0.6;
  const k0 = across - out * 0.4;
  const k1 = across + out * 0.4;
  if (st.side === 's' || st.side === 'n') {
    return [uvBox('stack', s0, s1, Math.min(c0, c1), Math.max(c0, c1), MARKET_FOOT, top), uvBox('stack', shaft0, shaft1, Math.min(k0, k1), Math.max(k0, k1), top, top + 2.3)];
  }
  return [uvBox('stack', Math.min(c0, c1), Math.max(c0, c1), s0, s1, MARKET_FOOT, top), uvBox('stack', Math.min(k0, k1), Math.max(k0, k1), shaft0, shaft1, top, top + 2.3)];
}

/** Whether (e, n) is inside the market's outer square (with `room` m to spare). */
export function insideMarket(e: number, n: number, room = 0): boolean {
  const [u, v] = marketUV(e, n);
  return u > -room && u < P.W + room && v > -room && v < P.D + room;
}

/** Whether (e, n) is in the market's yard (with `room` m in from its faces). */
export function inMarketYard(e: number, n: number, room = 0): boolean {
  const [u, v] = marketUV(e, n);
  const Y = P.yard;
  return u > Y.u0 + room && u < Y.u1 - room && v > Y.v0 + room && v < Y.v1 - room;
}

/** The scenery list of the market's solids (src/gull/view/heightCapture.ts sceneryLists): kind `market`, tag `roof`. */
export function marketList(ground: (e: number, n: number) => number): SceneryList {
  const shapes: ShapeData[] = [];
  const byKey = new Map<string, number>();
  const things: SceneryThing[] = [];
  const shapeFor = (key: string, d: ShapeData) => {
    let k = byKey.get(key);
    if (k === undefined) {
      k = shapes.length;
      byKey.set(key, k);
      shapes.push(d);
    }
    return k;
  };
  const s = marketSolids(ground);
  for (const b of s.boxes) {
    const dims = [cm(b.hx), cm(b.hz), cm(b.h1 - b.h0)] as const;
    const k = shapeFor(`b${dims.join(':')}`, { b: [[-dims[0], dims[0], -dims[1], dims[1], 0, dims[2]]], p: [] });
    things.push({ shape: k, at: [cm(b.e), cm(b.n), r4(b.heading), cm(b.h0)], group: 'market' });
  }
  for (const p of s.posts) {
    const dims = [cm(p.h1 - p.h0), cm(p.r)] as const;
    const k = shapeFor(`p${dims.join(':')}`, { b: [], p: [[0, 0, 0, dims[0], dims[1]]] });
    things.push({ shape: k, at: [cm(p.e), cm(p.n), 0, cm(p.h0)], group: 'market' });
  }
  return { kind: 'market', tag: 'roof', sight: true, afloat: false, shapes, things };
}

/** A perch of the market (m ODN): on the plan's solids, so the same before and after a bake. */
export interface MarketPerch {
  id: string;
  name: string;
  e: number;
  n: number;
  h: number;
}

/**
 * The market's perches: the top of the greengrocer's awning in the yard, the landing at the head of the Court House's
 * steps, and the ridge of the gable over the south carriageway onto Victoria Road.
 */
export function marketPerches(ground: (e: number, n: number) => number): MarketPerch[] {
  const { boxes } = marketSolids(ground);
  const near = (b: MarketBox, e: number, n: number) => Math.hypot(b.e - e, b.n - n) < 0.6;
  const greens = STALLS.find((s) => s.id === 'greens')!;
  const [au, av] = stallPoint(greens, 0, 0.3);
  const [ae, an] = marketAt(au, av);
  const awning = boxes.find((b) => b.what === 'awning' && near(b, ae, an))!;
  const landing = boxes.find((b) => b.what === 'landing')!;
  const gu = (SOUTH_GATE.u0 + SOUTH_GATE.u1) / 2;
  const [ge, gn] = marketAt(gu, (SOUTH_GATE.v0 + SOUTH_GATE.v1) / 2);
  const ridge = Math.max(...boxes.filter((b) => b.what === 'roof' && Math.hypot(b.e - ge, b.n - gn) < 0.4).map((b) => b.h1));
  const [le, ln] = [landing.e, landing.n];
  return [
    { id: 'market:awning', name: 'Market stall awning', e: awning.e, n: awning.n, h: awning.h1 },
    { id: 'market:steps', name: 'Court House steps', e: le, n: ln, h: landing.h1 },
    { id: 'market:gate', name: 'Market gate', e: ge, n: gn, h: ridge },
  ];
}

// ------------------------------------------------------------------ the people of the market day

/** The market day's people's groups in the street (src/render/population.ts): one each, after the batteries' crews. */
export const MARKET_FOLK_GROUP = 8_000_000;

/** Who stands at the market (the street's looks: src/render/period/crowd.ts LOOK; acts: DO). */
export interface MarketPerson {
  role: string;
  /** Where (u, v) and which way they face (compass, deg). */
  u: number;
  v: number;
  facing: number;
  look: 'man' | 'woman' | 'casual' | 'garrison';
  act: 'idle' | 'chat' | 'hold' | 'watch';
  prop?: 'basket' | 'clipboard' | 'cup';
  /** The group they are one of (a stall's people are one: a file that clears one clears them all). */
  group: string;
}

/** The compass bearing (deg) of a stall's front, seen from behind it: the way its stallholder faces. */
function frontBearing(s: Stall): number {
  // In the market's frame +u is the bearing MARKET_BEARING and +v is MARKET_BEARING − 90.
  const b = s.along === 'u' ? (s.front > 0 ? MARKET_BEARING - 90 : MARKET_BEARING + 90) : s.front > 0 ? MARKET_BEARING : MARKET_BEARING + 180;
  return ((b % 360) + 360) % 360;
}

/** Facing a stall's front from behind it (the stallholder), or the stall from before it (a customer): compass deg. */
function faceOf(s: Stall, towardsFront: boolean): number {
  return towardsFront ? frontBearing(s) : (frontBearing(s) + 180) % 360;
}

/**
 * The market day's people: a stallholder behind each stall, a customer or two before most, the garrison's inspector
 * at his table with his clipboard and a townswoman with her basket before it, and a man under the south arcade. A fixed
 * plan (no draw of any stream: src/render/population.ts puts them last of all the street's standing people, so that
 * nobody's index moves; who they look like is on a stream of their own).
 */
export function marketFolk(): MarketPerson[] {
  const out: MarketPerson[] = [];
  const at = (s: Stall, a: number, f: number) => stallPoint(s, a, f);
  for (const s of STALLS) {
    if (s.goods === 'inspection') {
      const [u0, v0] = at(s, 0.3, -0.95);
      out.push({ role: 'the garrison’s inspector of produce', u: u0, v: v0, facing: faceOf(s, true), look: 'garrison', act: 'hold', prop: 'clipboard', group: s.id });
      const [u1, v1] = at(s, -0.4, 0.95);
      out.push({ role: 'a townswoman with her basket, for inspection', u: u1, v: v1, facing: faceOf(s, false), look: 'woman', act: 'hold', prop: 'basket', group: s.id });
      continue;
    }
    const [hu, hv] = at(s, 0.2, -0.95);
    out.push({ role: `the ${s.goods} stallholder`, u: hu, v: hv, facing: faceOf(s, true), look: s.goods === 'flowers' || s.goods === 'eggs' ? 'woman' : 'man', act: 'idle', group: s.id });
    if (s.goods === 'baskets') continue;
    if (s.goods === 'flowers') {
      for (const [a, look] of [[-0.45, 'woman'], [0.45, 'woman']] as const) {
        const [u, v] = at(s, a, 1.0);
        out.push({ role: 'a customer', u, v, facing: faceOf(s, false), look, act: a < 0 ? 'chat' : 'idle', group: s.id });
      }
      continue;
    }
    const [u, v] = at(s, -0.3, 1.0);
    out.push({ role: 'a customer', u, v, facing: faceOf(s, false), look: s.goods === 'greens' ? 'woman' : 'man', act: 'hold', prop: 'basket', group: s.id });
  }
  // A man under the south-west arcade, at one of the early stalls.
  out.push({ role: 'a man at the early stalls', u: 11.2, v: 2.4, facing: (MARKET_BEARING + 90) % 360, look: 'man', act: 'idle', group: 'arcade' });
  return out;
}

// ------------------------------------------------------------------ Mother

/** Mother's line the first time, in free flight, the gull stands in the market's yard. */
export const MARKET_LINE = 'The Pannier Market. Market day. The garrison weighs every cabbage. Do not get onto the scales, Scrumpy.';
