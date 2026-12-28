import * as THREE from 'three';
import { Puffs } from './puff'; // Gull Britannia: (agent trifles) one rule for smoke
import { Railway, TRAIN, pathPoint, type RailPath, type RailwayFeatures, type TrainState } from '../sim/env/railway';
import { Kit, VMAT, place } from './vessels';
import { Kit as BlockKit } from './landmarks';
import { WHARF_ROAD } from './layout67/plan'; // Gull Britannia: (goods)

/**
 * The Dartmouth Steam Railway in the picture: track (ballast, sleepers, rails) on OpenStreetMap's lines at the
 * ground's level, the platforms, and at Kingswear the listed train shed - timber trusses with iron-rod bracing,
 * boarded sides, a roof with a glazed ridge, over the platform and the line beside it - and the platform canopy
 * on iron lattice piers beyond it (Historic England list entry 1308783). Their extents, heights and colours are
 * estimates (E). Then the trains: a GWR-style tank engine and seven chocolate-and-cream coaches, with smoke
 * when the engine works and steam when it stands. Visual only.
 */

const GAUGE = 1.435;
const RAIL_TOP = 0.32; // rail top above the formation (ballast and sleeper)
const PLATFORM_HEIGHT = 0.92; // above the rail top
/**
 * Train shed and canopy lengths along the platform from the buffer end. Gull Britannia (kingswear): the shed is "about
 * 100 feet (30 m)" (Wikipedia, Kingswear railway station: V); the canopy beyond it over the older part of the platform,
 * short of the 1929 extension, to about 100 m from the buffers (E). docs/1967/kingswear.md §2.
 */
export const SHED = { from: 0, to: 31 };
export const CANOPY = { from: 31, to: 100 };

/**
 * Gull Britannia: (the lead, O-45; owner, 14 Dec 2026: "Part of the platform at the station is blocked off - the gull
 * should be able to fly under the canopy and walk or fly across the platform") The shed's and the canopy's figures (m),
 * shared by the drawing (RailwayView.buildShed) and by what is solid of them (trainShedSolids). The collision's height
 * grids are heights and nothing else: baked into them, the shed was a block 31 m long from its ridge to the ground
 * and the canopy a slab 70 m long on a wall, and the platform under both could not be reached. So the mesh
 * 'train-shed' is left out of the grids (src/gull/view/heightCapture.ts SKIP) and its roof, boarded walls, gables,
 * posts and piers are given to the world as solids with the air under them (sceneryLists 'station', gatherPosts).
 */
export const SHED_FORM = {
  /** The outer (track side) wall, from the platform road's centre line. */
  wallW: -2.6,
  /** The platform side's screen and posts, beyond the platform's far edge. */
  sideOut: 0.3,
  /** The roof's overhang beyond both. */
  overhang: 0.4,
  /** Eaves above the rail, the ridge's capping above the eaves, the slopes' foot below them. */
  eaves: 5.2,
  ridge: 2.3,
  cap: 2.24,
  drip: 0.18,
  /** The platform side is boarded from this far over the platform up to the eaves. */
  screenFrom: 3.0,
  /** The north gable's boarded band below the eaves: over a train's roof and a gull riding on it (3.9 m and 0.6 m). */
  band: 0.5,
  /** Posts along both sides, from 1 m and every `postEvery`. */
  postEvery: 4.6,
  postR: 0.13,
} as const;
export const CANOPY_FORM = {
  /** Its edge over the platform road, from the road's centre line; the far edge is the shed's (sideOut). */
  nearW: 1.2,
  /** Its top over the platform at the near edge and at the far one. */
  nearUp: 3.55,
  farUp: 3.85,
  /** The valance's band below each edge. */
  valance: 0.26,
  /** Piers down the platform's middle, from 3 m and every `pierEvery`, to `pierUp` over the platform. */
  pierEvery: 6,
  pierUp: 3.4,
  pierR: 0.11,
} as const;

/** A level box of the shed's solids: its middle (e, n), the compass heading of its length (rad), half its width across and half its length, and its levels (m ODN). */
export interface ShedBox {
  e: number;
  n: number;
  heading: number;
  hx: number;
  hz: number;
  h0: number;
  h1: number;
}
/** A post or a pier: where, its foot (m ODN), height and radius. */
export interface ShedPost {
  e: number;
  n: number;
  ground: number;
  height: number;
  radius: number;
}

/** At `s` m along the platform road: the point, the heading, the unit vector to the platform's side and its far edge. */
export function shedFrame(main: RailPath, ring: readonly (readonly [number, number])[], s: number): { p: { e: number; n: number }; re: number; rn: number; far: number; h: number } {
  const a = pathPoint(main, s - 1);
  const b = pathPoint(main, s + 1);
  const h = Math.atan2(b.e - a.e, b.n - a.n);
  const re = Math.cos(h);
  const rn = -Math.sin(h);
  const p = pathPoint(main, s);
  let far = 0;
  let dir = 1;
  for (const sign of [1, -1]) {
    for (let w = 1; w < 14; w += 0.5) {
      const e = p.e + re * w * sign;
      const n = p.n + rn * w * sign;
      if (pointInRing(e, n, ring as [number, number][]) && w > far) {
        far = w;
        dir = sign;
      }
    }
  }
  return { p, re: re * dir, rn: rn * dir, far, h };
}

/**
 * The shed's own frame at `s`: `shedFrame`, but over its last 2 m the width it has before them. The platform widens
 * there for the canopy, and a shed that took its width from the platform flared and twisted its ridge at the north
 * gable (the roof was drawn so, to a gable 3 m wider than the shed).
 */
export function shedSide(main: RailPath, ring: readonly (readonly [number, number])[], s: number): ReturnType<typeof shedFrame> {
  const q = shedFrame(main, ring, s);
  return s > SHED.to - 2 && s <= SHED.to + 1e-6 ? { ...q, far: shedFrame(main, ring, SHED.to - 2).far } : q;
}

/** A platform's top (m ODN): the mean of the rail's level nearest each of its corners, and the platform's height. */
export function platformLevel(main: RailPath, prof: { at(s: number): number }, ring: readonly (readonly [number, number])[]): number {
  let top = 0;
  for (const [e, n] of ring) {
    let best = { s: 0, d: Infinity };
    for (let s = 0; s < Math.min(main.length, 400); s += 2) {
      const p = pathPoint(main, s);
      const d = Math.hypot(p.e - e, p.n - n);
      if (d < best.d) best = { s, d };
    }
    top += prof.at(best.s);
  }
  return top / Math.max(1, ring.length) + PLATFORM_HEIGHT;
}

/** The roof's level over the eaves' foot at `w` across the shed, where the platform's far edge is `far`. */
function shedRoofUp(w: number, far: number): number {
  const F = SHED_FORM;
  const mid = (far + F.sideOut + F.wallW) / 2;
  const half = far + F.sideOut + F.overhang - mid;
  return -F.drip + (F.cap + F.drip) * Math.max(0, 1 - Math.abs(w - mid) / half);
}

/**
 * What is solid of the train shed and the canopy, as level boxes and posts: the roof's two slopes and its ridge as
 * steps 0.4 m wide (under 0.2 m apart: a gull walks up them), the outer wall from the ballast to the eaves, the platform
 * side's screen from 3 m over the platform, the two gables (the north one's band stops over a train's roof), the
 * canopy's roof and the band of its valances; the shed's posts on the platform side and the canopy's piers. Ties,
 * trusses, bracing and the valances' teeth are drawing only. Every box is level, so the platform road's fall along the
 * shed is taken in 2 m lengths.
 */
export function trainShedSolids(main: RailPath, prof: { at(s: number): number }, ring: readonly (readonly [number, number])[], platformTop: number): { boxes: ShedBox[]; posts: ShedPost[] } {
  const F = SHED_FORM;
  const C = CANOPY_FORM;
  const boxes: ShedBox[] = [];
  const posts: ShedPost[] = [];
  const STEP_W = 0.4;
  const THICK = 0.3;
  /** A box across the shed from w0 to w1, from s0 to s1 along it, in the frame at their middle. */
  const put = (s0: number, s1: number, w0: number, w1: number, h0: number, h1: number) => {
    const q = shedFrame(main, ring, (s0 + s1) / 2);
    const w = (w0 + w1) / 2;
    // A centimetre over along the shed, so that two lengths meet with no crack between them for a foot to find.
    boxes.push({ e: q.p.e + q.re * w, n: q.p.n + q.rn * w, heading: q.h, hx: Math.abs(w1 - w0) / 2, hz: Math.abs(s1 - s0) / 2 + 0.01, h0, h1 });
  };
  /** The roof's steps across at `far`: [w0, w1, the step's top over the eaves]. */
  const steps = (far: number): [number, number, number][] => {
    const wL = F.wallW - F.overhang;
    const wR = far + F.sideOut + F.overhang;
    const n = Math.max(2, Math.ceil((wR - wL) / STEP_W));
    const out: [number, number, number][] = [];
    for (let k = 0; k < n; k++) {
      const w0 = wL + ((wR - wL) * k) / n;
      const w1 = wL + ((wR - wL) * (k + 1)) / n;
      out.push([w0, w1, shedRoofUp((w0 + w1) / 2, far)]);
    }
    return out;
  };
  for (let s = SHED.from; s < SHED.to - 1e-6; s += 2) {
    const s1 = Math.min(SHED.to, s + 2);
    const sm = (s + s1) / 2;
    const q = shedSide(main, ring, sm);
    if (q.far < 2) continue;
    const rail = prof.at(sm);
    const eaves = rail + F.eaves;
    for (const [w0, w1, up] of steps(q.far)) put(s, s1, w0 - 0.005, w1 + 0.005, eaves + up - THICK, eaves + up);
    put(s, s1, F.wallW - 0.1, F.wallW + 0.1, rail - RAIL_TOP, eaves);
    put(s, s1, q.far + F.sideOut - 0.1, q.far + F.sideOut + 0.1, platformTop + F.screenFrom, eaves);
  }
  // The gables: the north end's from its band up, the buffer end's from the eaves up, each under the roof's steps.
  for (const [s, from] of [[SHED.to, -F.band], [SHED.from + 0.05, -F.drip]] as const) {
    const q = shedSide(main, ring, s);
    if (q.far < 2) continue;
    const eaves = prof.at(s) + F.eaves;
    for (const [w0, w1, up] of steps(q.far)) if (up > from + 0.05) put(s - 0.1, s + 0.1, w0, w1, eaves + from, eaves + up);
  }
  for (let s = SHED.from + 1; s <= SHED.to; s += F.postEvery) {
    const q = shedSide(main, ring, s);
    if (q.far < 2) continue;
    const w = q.far + F.sideOut;
    posts.push({ e: q.p.e + q.re * w, n: q.p.n + q.rn * w, ground: platformTop, height: prof.at(s) + F.eaves - platformTop, radius: F.postR });
  }
  // The canopy: its roof in two steps across, and the band of the valance at each edge.
  for (let s = CANOPY.from; s < CANOPY.to - 1e-6; s += 2) {
    const s1 = Math.min(CANOPY.to, s + 2);
    const q = shedFrame(main, ring, (s + s1) / 2);
    if (q.far < 2) continue;
    const wR = q.far + F.sideOut;
    const mid = (C.nearW + wR) / 2;
    const up = (w: number) => C.nearUp + ((C.farUp - C.nearUp) * (w - C.nearW)) / (wR - C.nearW);
    put(s, s1, C.nearW, mid, platformTop + up(C.nearW) - C.valance, platformTop + up((C.nearW + mid) / 2));
    put(s, s1, mid, wR, platformTop + up(mid) - 0.2, platformTop + up((mid + wR) / 2));
    put(s, s1, wR - 0.06, wR + 0.06, platformTop + C.farUp - C.valance, platformTop + C.farUp);
  }
  for (let s = CANOPY.from + 3; s <= CANOPY.to; s += C.pierEvery) {
    const q = shedFrame(main, ring, s);
    if (q.far < 2) continue;
    const w = (1.6 + q.far) / 2;
    posts.push({ e: q.p.e + q.re * w, n: q.p.n + q.rn * w, ground: platformTop, height: C.pierUp, radius: C.pierR });
  }
  return { boxes, posts };
}

/**
 * The shed's solids as last built (RailwayView.buildShed), for the collision bake (src/gull/view/heightCapture.ts):
 * filled when the railway is drawn, which is before any bake. Empty where no shed is drawn (today's railway is the same).
 */
export const SHED_SOLIDS: { boxes: ShedBox[]; posts: ShedPost[] } = { boxes: [], posts: [] };

/**
 * Gull Britannia (kingswear): the bridge over the mouth of Waterhead Creek (the "Waterhead Viaduct" of the c. 1960
 * six-inch sheet; the GWR's double-track steel structure of 1928: Wikipedia, Kingswear railway station). Its ends on
 * the shore at n 358 and n 396 (the sheet and today's ground), its middle on the line of today's two tracks (e 226.5 and
 * 230), its deck at the yard's level (E: 3.95 m ODN formation, the ground either side). Track over it lies on the deck
 * instead of sagging into the creek with the ground. docs/1967/kingswear.md §1.
 */
export const WATERHEAD_BRIDGE = { e: 228.3, n0: 358, n1: 396, width: 9.6, formation: 3.95 } as const;

/** The ground under a track: the bridge's deck over Waterhead Creek, the ground everywhere else. */
export function trackGround(ground: Ground): Ground {
  const b = WATERHEAD_BRIDGE;
  return (e, n) => (n > b.n0 && n < b.n1 && Math.abs(e - b.e) < b.width / 2 + 1 ? Math.max(ground(e, n), b.formation) : ground(e, n));
}

/** The bridge: stone abutments at each end, a pier in the channel, plate girders either side of each track (E: sizes). */
function waterheadBridge(ground: Ground, group: THREE.Group): void {
  const b = WATERHEAD_BRIDGE;
  const kit = new BlockKit();
  const deck = b.formation - 0.25;
  const len = b.n1 - b.n0;
  const mid = (b.n0 + b.n1) / 2;
  // Abutments: masonry from the creek's bed to the deck, wider than the deck, with wing walls.
  for (const [n, dir] of [[b.n0, 1], [b.n1, -1]] as const) {
    const g = Math.min(ground(b.e, n + dir * 4), ground(b.e, n));
    kit.box(b.e, g - 1, n + dir * 1.5, b.width + 2.4, deck - g + 1.15, 3, 0, 0x7a746a);
    kit.box(b.e, deck + 0.15, n + dir * 1.5, b.width + 2.4, 0.25, 3.1, 0, 0x8e887c);
  }
  // A pier in the channel (E: one, of stone).
  const gp = ground(b.e, mid);
  kit.box(b.e, gp - 1, mid, b.width + 0.6, deck - gp + 0.4, 2.4, 0, 0x6f695f);
  // Steel: the deck plate and, either side of each track, a plate girder standing 1.3 m above the rails (painted grey).
  kit.box(b.e, deck - 0.55, mid, b.width, 0.55, len, 0, 0x3a3c3e);
  for (const x of [-b.width / 2 + 0.25, -0.05, b.width / 2 - 0.25]) {
    kit.box(b.e + x, deck - 0.9, mid, 0.3, 2.6, len, 0, 0x55595c);
    kit.box(b.e + x, deck + 1.62, mid, 0.55, 0.08, len, 0, 0x45484b);
    // Stiffeners down the girder's face.
    for (let k = 1; k < len / 1.8; k++) kit.box(b.e + x, deck - 0.9, b.n0 + k * 1.8, 0.42, 2.6, 0.08, 0, 0x4a4d50);
  }
  const m = kit.mesh('waterhead-bridge');
  group.add(m);
}

type Ground = (e: number, n: number) => number;

/** Rail-top level along a path: the ground, smoothed (embankments and cuttings), never buried in it. */
export class TrackProfile {
  readonly step = 2;
  readonly h: Float32Array;
  constructor(readonly path: RailPath, ground: Ground) {
    const n = Math.max(2, Math.ceil(path.length / this.step) + 1);
    const raw = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = pathPoint(path, i * this.step);
      raw[i] = ground(p.e, p.n);
    }
    const smooth = (src: Float32Array, w: number) => {
      const out = new Float32Array(src.length);
      for (let i = 0; i < src.length; i++) {
        let a = 0;
        let c = 0;
        for (let k = Math.max(0, i - w); k <= Math.min(src.length - 1, i + w); k++) {
          a += src[k]!;
          c++;
        }
        out[i] = a / c;
      }
      return out;
    };
    let h = smooth(raw, 12);
    for (let i = 0; i < n; i++) h[i] = Math.max(h[i]!, raw[i]! - 0.25);
    h = smooth(h, 4);
    for (let i = 0; i < n; i++) h[i] = h[i]! + RAIL_TOP;
    this.h = h;
  }

  at(s: number): number {
    const x = Math.min(Math.max(s / this.step, 0), this.h.length - 1);
    const i = Math.min(this.h.length - 2, Math.floor(x));
    const f = x - i;
    return this.h[i]! * (1 - f) + this.h[i + 1]! * f;
  }
}

/** Gull Britannia: (goods) the rails in the wharf's setts stand this far proud of the ground (m). */
export const SETTS_TOP = 0.02;
/** And the wharf line comes up off them onto its ballast over this length (m). */
const SETTS_RAMP = 24;

/**
 * Gull Britannia: (goods) Kingswear's wharf line runs on from the rails set flush in the wharf's setts, whose top is the
 * ground's, and its own track stands 0.3 m higher: a step no wagon could take. Its first lengths are eased down to
 * them. Every other line is left as it is. Used wherever a line's rail top is wanted: the drawing, the trains, the yard.
 */
export function easeToSetts(prof: TrackProfile, ground: Ground): TrackProfile {
  const end = WHARF_ROAD[WHARF_ROAD.length - 1]!;
  const p0 = prof.path.pts[0];
  // The release road likewise comes up onto Waterhead bridge's deck, where the second road over it begins: their two
  // profiles met there with a step of 0.38 m.
  const b = WATERHEAD_BRIDGE;
  const p1 = prof.path.pts[prof.path.pts.length - 1];
  if (p0 && p1 && p1[1] > b.n0 && p1[1] < b.n0 + 10 && Math.abs(p1[0] - b.e) < b.width / 2 && p0[1] < b.n0 - 100) {
    const deck = b.formation + RAIL_TOP;
    for (let i = prof.h.length - 1; i >= 0; i--) {
      const f = (prof.path.length - i * prof.step) / SETTS_RAMP;
      if (f >= 1) break;
      const k = Math.max(0, f) ** 2 * (3 - 2 * Math.max(0, f));
      prof.h[i] = deck * (1 - k) + prof.h[i]! * k;
    }
  }
  if (!p0 || Math.hypot(p0[0] - end[0], p0[1] - end[1]) > 0.8) return prof;
  const foot = ground(end[0], end[1]) + SETTS_TOP;
  for (let i = 0; i * prof.step < SETTS_RAMP && i < prof.h.length; i++) {
    const f = (i * prof.step) / SETTS_RAMP;
    const k = f * f * (3 - 2 * f);
    prof.h[i] = foot * (1 - k) + prof.h[i]! * k;
  }
  return prof;
}

const MAT = {
  ballast: new THREE.MeshStandardMaterial({ color: 0x7c766c, roughness: 1 }),
  sleeper: new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.95 }),
  // Gull Britannia (kingswear): rails browned by rust on their sides, a little bright on top (they read white before),
  // and a tarred platform of 1967 rather than pale paving.
  rail: new THREE.MeshStandardMaterial({ color: 0x7a6a5d, roughness: 0.5, metalness: 0.45 }),
  platform: new THREE.MeshStandardMaterial({ color: 0x6e6961, roughness: 0.95 }),
  coping: new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.8 }),
  portal: new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 1 }),
  dark: new THREE.MeshBasicMaterial({ color: 0x050505 }),
};
// Gull Britannia (the lead): Kingswear's train shed: matt, two-sided, and taking the sky as the town's slates do.
const SHED_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.35 });

/**
 * Gull Britannia (kingswear6): what a turnout does to a road's sleepers and ballast at a point (`re`, `rn`: the unit
 * vector to the road's right). `skip`: the road leaving lies on its parent's timbers here; `length`, `shift`: the
 * sleeper is a long timber under both roads (m, and its centre m to the right); `drop`: the leaving road's ballast top
 * is let down a little under its parent's, so that the two do not fight for the same pixels.
 */
type TurnoutAt = (e: number, n: number, re: number, rn: number) => { skip: boolean; length: number; shift: number; drop: number };
const PLAIN: ReturnType<TurnoutAt> = { skip: false, length: 2.6, shift: 0, drop: 0 };

/** Ballast shoulder, sleepers and rails along a path (not in tunnels); sleepers only where `sleepersAt` allows. */
function buildTrack(path: RailPath, prof: TrackProfile, group: THREE.Group, sleepers: THREE.Matrix4[], sleepersAt: (e: number, n: number) => boolean = () => true, turnout: TurnoutAt = () => PLAIN): void {
  const pos: number[] = [];
  const idx: number[] = [];
  const railPos: number[] = [];
  const railIdx: number[] = [];
  const inTunnel = (s: number) => path.tunnels.some(([a, b]) => s > a && s < b);
  const step = 2;
  let prev: { l: number; r: number } | undefined;
  let prevRail: number[] | undefined;
  for (let s = 0; s <= path.length + 1e-6; s += step) {
    const x = Math.min(s, path.length);
    if (inTunnel(x)) {
      prev = undefined;
      prevRail = undefined;
      continue;
    }
    const a = pathPoint(path, Math.max(0, x - 1));
    const b = pathPoint(path, Math.min(path.length, x + 1));
    const p = pathPoint(path, x);
    const h = Math.atan2(b.e - a.e, b.n - a.n);
    // Right of the direction of travel.
    const re = Math.cos(h);
    const rn = -Math.sin(h);
    const top = prof.at(x) - RAIL_TOP;
    const here = turnout(p.e, p.n, re, rn);
    // Ballast: a trapezoid (top 2.6 m, foot 4 m, 0.45 m deep) - four vertices across.
    const base = pos.length / 3;
    for (const [off, dy] of [[-2.0, -0.45], [-1.3, 0.02], [1.3, 0.02], [2.0, -0.45]] as const) pos.push(p.e + re * off, top + dy - here.drop, -(p.n + rn * off));
    if (prev) for (let k = 0; k < 3; k++) idx.push(prev.l + k, base + k, prev.l + k + 1, prev.l + k + 1, base + k, base + k + 1);
    prev = { l: base, r: base + 3 };
    // Rails: head 0.07 wide, 0.16 deep, at half the gauge either side.
    const rb = railPos.length / 3;
    const verts: number[] = [];
    for (const side of [-1, 1]) {
      for (const [w, dy] of [[-0.035, 0], [-0.035, 0.16], [0.035, 0.16], [0.035, 0]] as const) {
        const off = side * (GAUGE / 2 + 0.035) + w;
        verts.push(p.e + re * off, top + 0.16 + dy, -(p.n + rn * off));
      }
    }
    railPos.push(...verts);
    if (prevRail) {
      for (let r = 0; r < 2; r++) {
        for (let k = 0; k < 3; k++) {
          const i0 = prevRail[0]! + r * 4 + k;
          const i1 = rb + r * 4 + k;
          railIdx.push(i0, i1, i0 + 1, i0 + 1, i1, i1 + 1);
        }
      }
    }
    prevRail = [rb];
    // Sleepers every 0.75 m (two to a step and a bit; drawn as instances).
    for (let k = 0; k < step && sleepersAt(p.e, p.n); k += 0.75) {
      const sp = pathPoint(path, Math.min(path.length, x + k));
      // Gull Britannia (kingswear6): at a turnout the parent's sleepers are long timbers under both roads, and the
      // road leaving has none of its own until it is clear of them.
      const t = turnout(sp.e, sp.n, re, rn);
      if (t.skip) continue;
      sleepers.push(new THREE.Matrix4().compose(new THREE.Vector3(sp.e + re * t.shift, top + 0.1, -(sp.n + rn * t.shift)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -h), new THREE.Vector3(t.length / 2.6, 1, 1)));
    }
  }
  const mk = (p: number[], i: number[], m: THREE.Material, name: string) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  mk(pos, idx, MAT.ballast, 'ballast');
  mk(railPos, railIdx, MAT.rail, 'rails');
}

/** A tunnel mouth: a stone face with a dark arch, across the track. */
function portal(path: RailPath, prof: TrackProfile, s: number, facing: 1 | -1, group: THREE.Group): void {
  const a = pathPoint(path, s - 1);
  const b = pathPoint(path, s + 1);
  const p = pathPoint(path, s);
  const h = Math.atan2(b.e - a.e, b.n - a.n) + (facing === 1 ? 0 : Math.PI);
  const y = prof.at(s) - RAIL_TOP;
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(11, 8, 1.2), MAT.portal);
  wall.position.set(0, 4, 0);
  const arch = new THREE.Shape();
  arch.moveTo(-2.4, 0);
  arch.lineTo(-2.4, 3.6);
  arch.absarc(0, 3.6, 2.4, Math.PI, 0, true);
  arch.lineTo(2.4, 0);
  arch.lineTo(-2.4, 0);
  const hole = new THREE.Mesh(new THREE.ShapeGeometry(arch, 12), MAT.dark);
  hole.position.set(0, 0, -0.62);
  hole.rotation.y = Math.PI;
  g.add(wall, hole);
  g.position.set(p.e, y, -p.n);
  g.rotation.y = -h;
  g.name = 'tunnel-portal';
  group.add(g);
}

// ------------------------------------------------------------------ rolling stock

const GWR_GREEN = 0x1d4a2a;
const BLACK = 0x161616;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A GWR-style 2-8-0 tank engine (E), chimney at −z, rail top at y = 0. */
function locoModel(): THREE.Group {
  const kit = new Kit();
  const L = TRAIN.locoLength - 0.6;
  const z0 = -L / 2;
  // Frames and running plate, buffer beams (red) with buffers, the boiler, smokebox, chimney (copper cap),
  // safety-valve bonnet (brass), side tanks, cab and bunker.
  kit.box(2.0, 0.55, L - 0.4, VMAT.paint, BLACK, 0, 1.0, 0);
  kit.box(2.7, 0.08, L - 0.5, VMAT.paint, BLACK, 0, 1.32, 0);
  for (const e of [-1, 1]) {
    kit.box(2.7, 0.5, 0.18, VMAT.paint, 0xa31f1f, 0, 1.05, e * (L / 2 - 0.1));
    for (const s of [-1, 1]) kit.add(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10), VMAT.steel, undefined, place(s * 0.88, 1.05, e * (L / 2 + 0.15), 0, Math.PI / 2));
  }
  const boilerR = 0.78;
  const by = 1.32 + boilerR + 0.1;
  kit.add(new THREE.CylinderGeometry(boilerR, boilerR, L * 0.52, 18), VMAT.paint, GWR_GREEN, place(0, by, z0 + 1.0 + L * 0.26, 0, Math.PI / 2));
  kit.add(new THREE.CylinderGeometry(boilerR + 0.06, boilerR + 0.06, 1.1, 18), VMAT.paint, BLACK, place(0, by, z0 + 0.95, 0, Math.PI / 2));
  kit.add(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 18), VMAT.paint, BLACK, place(0, by, z0 + 0.38, 0, Math.PI / 2));
  kit.add(new THREE.CylinderGeometry(0.26, 0.3, 0.75, 12), VMAT.paint, BLACK, place(0, by + boilerR + 0.3, z0 + 0.95));
  kit.add(new THREE.CylinderGeometry(0.33, 0.27, 0.16, 12), VMAT.paint, 0xb87333, place(0, by + boilerR + 0.72, z0 + 0.95));
  kit.add(new THREE.CylinderGeometry(0.22, 0.3, 0.5, 12), VMAT.paint, 0xc9a227, place(0, by + boilerR + 0.15, z0 + 3.1));
  for (const s of [-1, 1]) kit.box(0.62, 1.35, L * 0.36, VMAT.paint, GWR_GREEN, s * 1.05, 1.36 + 0.68, z0 + 1.6 + L * 0.18);
  const cabZ = z0 + L * 0.68;
  for (const s of [-1, 1]) kit.box(0.08, 1.8, 1.9, VMAT.paint, GWR_GREEN, s * 1.3, 1.36 + 0.9, cabZ);
  kit.box(2.68, 0.6, 0.08, VMAT.paint, GWR_GREEN, 0, 2.95, cabZ - 0.95);
  kit.add(new THREE.CylinderGeometry(2.0, 2.0, 2.0, 16, 1, false, -0.75, 1.5), VMAT.paint, BLACK, place(0, 3.16 - 2.0 * Math.cos(0.75), cabZ, 0, -Math.PI / 2));
  kit.box(2.6, 1.6, L * 0.17, VMAT.paint, GWR_GREEN, 0, 1.36 + 0.8, z0 + L * 0.88);
  for (const s of [-1, 1]) kit.add(new THREE.BoxGeometry(0.02, 0.5, 0.6), VMAT.glass, undefined, place(s * 1.35, 2.7, cabZ - 0.3));
  // Wheels: a pony truck and eight coupled wheels, coupling rods.
  for (const s of [-1, 1]) {
    kit.add(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 14), VMAT.paint, BLACK, place(s * 0.75, 0.45, z0 + 1.2, 0, 0, Math.PI / 2));
    for (let k = 0; k < 4; k++) kit.add(new THREE.CylinderGeometry(0.71, 0.71, 0.14, 18), VMAT.paint, GWR_GREEN, place(s * 0.75, 0.71, z0 + 2.9 + k * 1.55, 0, 0, Math.PI / 2));
    kit.rod(V(s * 0.86, 0.6, z0 + 2.9), V(s * 0.86, 0.6, z0 + 2.9 + 3 * 1.55), 0.06, VMAT.steel, undefined, 6);
    kit.add(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 12), VMAT.paint, BLACK, place(s * 0.75, 1.0, z0 + 1.6, 0, Math.PI / 2));
  }
  return kit.build('loco');
}

/** A BR Mark 1 coach in chocolate and cream (E), rail top at y = 0. */
function coachModel(): THREE.Group {
  const kit = new Kit();
  const L = TRAIN.coachLength - 0.8;
  const W = 2.85;
  // Body sides: chocolate below the waist, cream above; a window band; roof; ends with gangways; bogies.
  kit.box(W, 1.15, L, VMAT.paint, 0x5a3324, 0, 1.0 + 0.58, 0);
  kit.box(W, 1.05, L, VMAT.paint, 0xe8dcb5, 0, 1.0 + 1.15 + 0.52, 0);
  for (const s of [-1, 1]) kit.add(new THREE.BoxGeometry(0.02, 0.7, L - 1.6), VMAT.glass, undefined, place(s * (W / 2 + 0.01), 2.62, 0));
  // Roof: a shallow arc along the coach (the cylinder's axis turned to lie along it, its arc on top).
  const roof = new THREE.CylinderGeometry(2.4, 2.4, L, 20, 1, false, -0.62, 1.24);
  kit.add(roof, VMAT.paint, 0x55585b, place(0, 3.2 - 2.4 * Math.cos(0.62), 0, 0, -Math.PI / 2));
  for (const e of [-1, 1]) {
    kit.box(1.0, 2.0, 0.4, VMAT.paint, BLACK, 0, 2.0, e * (L / 2 + 0.2));
    for (const s of [-1, 1]) kit.add(new THREE.CylinderGeometry(0.17, 0.17, 0.4, 8), VMAT.steel, undefined, place(s * 0.88, 1.05, e * (L / 2 + 0.2), 0, Math.PI / 2));
    // Bogie: frame and two wheelsets each side.
    const bz = e * 7.1;
    kit.box(2.3, 0.45, 2.9, VMAT.paint, BLACK, 0, 0.62, bz);
    for (const s of [-1, 1]) for (const w of [-1, 1]) kit.add(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 12), VMAT.paint, BLACK, place(s * 0.75, 0.46, bz + w * 1.3, 0, 0, Math.PI / 2));
  }
  return kit.build('coach');
}

// ------------------------------------------------------------------ exhaust

/**
 * Smoke or steam from a chimney or funnel (the trains, the paddle steamer).
 * Gull Britannia: (agent trifles) laid by the one rule of puffs (puff.ts), in one draw where each puff was a sprite and a
 * material of its own, each drawn out towards the next; and by its own number, not by chance.
 */
export class Exhaust {
  readonly group = new THREE.Group();
  private readonly puffs = new Puffs(60, 'exhaust');
  private readonly air: { p: THREE.Vector3; age: number; life: number; v: THREE.Vector3; grow: number; own: number; smoke: boolean; gap: number }[] = [];
  private readonly look = { axis: new THREE.Vector3() };
  private acc = 0;
  private made = 0;
  constructor() {
    this.group.name = 'exhaust';
    this.group.add(this.puffs.mesh);
  }

  /** Emit at `rate` puffs a second from `at`, smoke (grey) when working, steam (white) otherwise; age the rest. */
  update(dt: number, at: THREE.Vector3 | undefined, rate: number, smoke: boolean, drift: THREE.Vector3): void {
    this.acc += at ? rate * dt : 0;
    while (this.acc >= 1 && at) {
      this.acc -= 1;
      const n = ++this.made;
      const own = (n * 0.618034) % 1;
      const own2 = (n * 0.754878) % 1;
      this.air.push({ p: at.clone(), age: 0, life: smoke ? 5 : 3, v: new THREE.Vector3((own - 0.5) * 0.3, smoke ? 2.2 : 1.4, (own2 - 0.5) * 0.3).add(drift), grow: smoke ? 0.8 : 0.55, own, smoke, gap: 1 / rate });
      if (this.air.length > this.puffs.max) this.air.shift();
    }
    this.puffs.begin();
    for (let i = this.air.length - 1; i >= 0; i--) {
      const p = this.air[i]!;
      p.age += dt;
      if (p.age > p.life) {
        this.air.splice(i, 1);
        continue;
      }
      p.p.addScaledVector(p.v, dt);
      p.v.y *= 1 - 0.3 * dt;
      this.look.axis.copy(p.v).multiplyScalar(0.6 * p.gap);
      this.puffs.put(p.p.x, p.p.y, p.p.z, 0.3 + p.grow * p.age, 0.8 * Math.min(1, p.age * 5) * (1 - p.age / p.life) ** 1.3, p.own + p.age * 0.01, p.smoke ? SMOKE_GREY : STEAM_WHITE, this.look);
    }
    this.puffs.end();
  }
}
const SMOKE_GREY = new THREE.Color(0x8a8a88);
const STEAM_WHITE = new THREE.Color(0xf4f4f2);

// ------------------------------------------------------------------ view

export class RailwayView {
  readonly group = new THREE.Group();
  readonly railway: Railway;
  private readonly mainProfile?: TrackProfile;
  private readonly loopProfile?: TrackProfile;
  private readonly loco?: THREE.Group;
  private readonly coaches: THREE.Group[] = [];
  private readonly exhaust = new Exhaust();
  private lastTime?: number;

  /** `detail` 'low' (a software renderer): sleepers only within 300 m of the station, where trains are seen up close. */
  // Gull Britannia: `trains` false leaves the track and stations without the train (the steam railway dates from 1973).
  constructor(features: RailwayFeatures, ground: Ground, detail: 'high' | 'low' = 'high', trains = true) {
    this.group.name = 'railway';
    this.railway = new Railway(features);
    const sleepers: THREE.Matrix4[] = [];
    const st = this.railway.station;
    const sleepersAt = detail === 'low' && st ? (e: number, n: number) => Math.hypot(e - st.e, n - st.n) < 300 : undefined;
    // Gull Britannia (kingswear): the track over Waterhead Creek lies on its bridge's deck.
    waterheadBridge(ground, this.group);
    ground = trackGround(ground);
    // Every line, as track; the main path and loop keep their profiles for the trains.
    const r = this.railway;
    if (r.main) this.mainProfile = new TrackProfile(r.main, ground);
    if (r.loop) this.loopProfile = new TrackProfile(r.loop, ground);
    const inMain = (l: { line: [number, number][] }) => r.main && l.line.every(([e, n]) => r.main!.pts.some(([pe, pn]) => Math.hypot(pe - e, pn - n) < 0.5));
    // Gull Britannia (kingswear6): every road first, then its turnouts (a road's end on another road's middle), then
    // the track, so that each turnout is drawn as one: long timbers, the roads' ballast one over the other, check rails.
    const roads: { path: RailPath; prof: TrackProfile }[] = [];
    for (const l of features.lines) {
      if (l.tunnel || inMain(l)) continue;
      const pts = l.line;
      const path: RailPath = (() => {
        const cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
        return { pts, cum, length: cum[cum.length - 1]!, tunnels: [] };
      })();
      if (path.length < 4) continue;
      roads.push({ path, prof: easeToSetts(new TrackProfile(path, ground), ground) });
    }
    const all = [...(r.main && this.mainProfile ? [{ path: r.main, prof: this.mainProfile }] : []), ...roads];
    const junctions = findTurnouts(all.map((x) => x.path));
    for (const x of roads) buildTrack(x.path, x.prof, this.group, sleepers, sleepersAt, turnoutAt(x.path, junctions));
    if (r.main && this.mainProfile) {
      buildTrack(r.main, this.mainProfile, this.group, sleepers, sleepersAt, turnoutAt(r.main, junctions));
      for (const [a, b] of r.main.tunnels) {
        portal(r.main, this.mainProfile, a, -1, this.group);
        portal(r.main, this.mainProfile, b, 1, this.group);
      }
    }
    checkRails(junctions, new Map(all.map((x) => [x.path, x.prof])), this.group);
    if (sleepers.length) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.14, 0.26), MAT.sleeper, sleepers.length);
      sleepers.forEach((m, i) => im.setMatrixAt(i, m));
      im.name = 'sleepers';
      im.receiveShadow = true;
      this.group.add(im);
    }
    for (const st of features.stations) this.buildStation(st, ground);
    if (trains && r.main && r.station) {
      this.loco = locoModel();
      this.group.add(this.loco);
      const c = coachModel();
      for (let i = 0; i < TRAIN.coaches; i++) {
        const g = i === 0 ? c : c.clone();
        this.coaches.push(g);
        this.group.add(g);
      }
      for (const o of [this.loco, ...this.coaches]) {
        o.visible = false;
        o.traverse((x) => {
          if ((x as THREE.Mesh).isMesh) {
            x.castShadow = true;
            x.receiveShadow = true;
          }
        });
      }
    }
    this.group.add(this.exhaust.group);
  }

  /** Platforms (raised to platform height above the nearest track) and, at Kingswear, the shed and canopy. */
  private buildStation(st: RailwayFeatures['stations'][number], ground: Ground): void {
    const r = this.railway;
    const prof = this.mainProfile;
    for (const ring of st.platforms) {
      // Platform top: the level of the nearest track's rail top plus the platform height.
      let top = 0;
      let c = 0;
      for (const [e, n] of ring) {
        if (prof && r.main && r.station === st) {
          let best = { s: 0, d: Infinity };
          for (let s = 0; s < Math.min(r.main.length, 400); s += 2) {
            const p = pathPoint(r.main, s);
            const d = Math.hypot(p.e - e, p.n - n);
            if (d < best.d) best = { s, d };
          }
          top += prof.at(best.s);
        } else top += ground(e, n) + RAIL_TOP;
        c++;
      }
      top = top / Math.max(1, c) + PLATFORM_HEIGHT;
      const low = Math.min(...ring.map(([e, n]) => ground(e, n))) - 0.5;
      const shape = new THREE.Shape(ring.map(([e, n]) => new THREE.Vector2(e, n)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: top - low, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, MAT.platform);
      m.position.y = low;
      m.name = 'platform';
      m.receiveShadow = true;
      this.group.add(m);
      // White coping along the edges. Gull Britannia (station67): Kingswear's island has its own faces, stone coping and
      // painted edge (src/render/landmarks67/kingswearPlatform.ts), and here none: they were a mesh an edge.
      const pts = r.station === st ? [] : [...ring, ring[0]!].map(([e, n]) => V(e, top + 0.02, -n));
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]!;
        const b = pts[i]!;
        const len = a.distanceTo(b);
        if (len < 0.3) continue;
        const cm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, len), MAT.coping);
        cm.position.copy(a).add(b).multiplyScalar(0.5);
        cm.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        this.group.add(cm);
      }
      if (r.station === st && r.main && prof) this.buildShed(ring, top);
    }
  }

  /**
   * Kingswear's train shed over the platform and the platform road (SHED, V: about 100 ft) and the canopy on
   * lattice piers beyond it over the platform alone (CANOPY, E).
   */
  private buildShed(ring: [number, number][], platformTop: number): void {
    const main = this.railway.main!;
    const prof = this.mainProfile!;
    const kit = new Kit();
    // Which side of the platform road the platform lies, and how wide it is there: the shed's own width under the
    // shed (shedSide), the platform's under the canopy, which is drawn last.
    let canopy = false;
    const side = (s: number) => (canopy ? shedFrame(main, ring, s) : shedSide(main, ring, s));
    // Gull Britannia: (the lead, O-45) what is solid of it, for the bake: once, for the platform the shed stands on.
    if (side(SHED.from + 1).far >= 2) {
      const solid = trainShedSolids(main, prof, ring, platformTop);
      SHED_SOLIDS.boxes = solid.boxes;
      SHED_SOLIDS.posts = solid.posts;
    }
    const rail = (s: number) => prof.at(s);
    const eaves = (s: number) => rail(s) + 5.2;
    const cross = (s: number, w: number, y: number) => {
      const q = side(s);
      return V(q.p.e + q.re * w, y, -(q.p.n + q.rn * w));
    };
    // Gull Britannia (kingswear2): the shed as the list entry has it and as a weathered timber shed of the Western
    // Region's last years would look (docs/1967/kingswear-audit.md §3): timber posts and trusses in dark brown with
    // black iron ties, roof slopes of matt grey corrugated asbestos with darker laps, a narrow glazed ridge of grimy
    // glass under a capping, the outer wall boarded from the ballast to the eaves (it read as tall open panes, and as
    // glass, before), the platform side boarded above head height, the north end closed below the roof by a boarded
    // gable. Boards light stone, framing dark brown (A: the region's colours of the 1960s; no photograph reached).
    // The sheets are a dark weathered grey: a paler grey took the sky's blue from above and read as glass again.
    // Everything is in the one matt, two-sided material, so the shed is one mesh where it was three.
    // Gull Britannia (the lead): its own material, not the boats' canvas: that one takes the sky at full strength,
    // which turned a grey roof pale blue from above; the town's slates take about a third (roofscape.ts), and so
    // does this.
    const M = SHED_MAT;
    // Gull Britannia (kingswear4): the sheets a weathered dark grey (asbestos sheet goes dark with lichen and soot), so that
    // from the river the roof reads as a dark ridge beside the goods shed's slate, as in the 1928 photographs (form only).
    const C = { post: 0x4a3526, truss: 0x56402c, iron: 0x26231f, sheet: 0x55524d, lap: 0x45423e, ridge: 0x3a403f, cap: 0x4d4c48, boards: 0xb9aa88, line: 0x8f8268, base: 0x5a4636 };
    for (let s = SHED.from + 1; s <= SHED.to; s += 4.6) {
      const q = side(s);
      if (q.far < 2) continue;
      const wL = -2.6;
      const wR = q.far + 0.3;
      const yb = rail(s) - RAIL_TOP;
      for (const w of [wL, wR]) kit.rod(cross(s, w, w === wL ? yb : platformTop), cross(s, w, eaves(s)), 0.13, M, C.post, 6);
      const mid = (wL + wR) / 2;
      const apex = cross(s, mid, eaves(s) + 2.3);
      kit.rod(cross(s, wL, eaves(s)), apex, 0.1, M, C.truss, 4);
      kit.rod(cross(s, wR, eaves(s)), apex, 0.1, M, C.truss, 4);
      kit.rod(cross(s, wL, eaves(s)), cross(s, wR, eaves(s)), 0.03, M, C.iron, 4);
      kit.rod(cross(s, mid, eaves(s)), apex, 0.025, M, C.iron, 4);
      // The iron-rod bracing: from the tie's middle to each rafter's middle.
      for (const w of [wL, wR]) kit.rod(cross(s, mid, eaves(s)), cross(s, (w + mid) / 2, eaves(s) + 1.15), 0.022, M, C.iron, 4);
    }
    // Gull Britannia: (the lead, O-45) every 2 m from s0 and at s1 itself: the sheets stopped a metre short of each end
    // (the shed's roof at 30 m of its 31, the canopy's at 99 of 100), a slot of sky before the north gable.
    const along = (s0: number, s1: number): number[] => {
      const out: number[] = [];
      for (let s = s0; s < s1 - 1e-6; s += 2) out.push(s);
      out.push(s1);
      return out;
    };
    /** A quad strip from a list of point pairs (each pair across the strip), in the shed's material. */
    const sheet = (pairs: number[][], colour: number) => {
      const pos = pairs.flat();
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const idx: number[] = [];
      for (let i = 0; i + 3 < pos.length / 3; i += 2) idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
      g.setIndex(idx);
      g.computeVertexNormals();
      kit.add(g.toNonIndexed(), M, colour);
    };
    /** A band between two lines along the shed (w, y at each s). */
    const strip = (s0: number, s1: number, w0: number, w1: number, y0: (s: number) => number, y1: (s: number) => number, colour: number) => {
      const pairs: number[][] = [];
      for (const s of along(s0, s1)) {
        const q = side(s);
        if (q.far < 2) continue;
        for (const [w, y] of [[w0, y0(s)], [w1, y1(s)]] as const) {
          const ww = w === Infinity ? q.far + 0.3 : w === -Infinity ? -2.6 : w;
          pairs.push([q.p.e + q.re * ww, y, -(q.p.n + q.rn * ww)]);
        }
      }
      sheet(pairs, colour);
    };
    const midW = (s: number) => (side(s).far + 0.3 - 2.6) / 2;
    const RIDGE = 2.3;
    // Roof slopes, each stopping short of the ridge for the glazing, with two darker laps across each.
    for (const sgn of [-1, 1]) {
      const edgeW = (s: number) => (sgn < 0 ? -2.6 - 0.4 : side(s).far + 0.3 + 0.4);
      const nearW = (s: number) => midW(s) + sgn * 0.7;
      const yAt = (s: number, f: number) => {
        const e0 = eaves(s) - 0.18;
        const e1 = eaves(s) + RIDGE - 0.7 * (RIDGE / Math.abs(edgeW(s) - midW(s)));
        return e0 + (e1 - e0) * f;
      };
      const band = (f0: number, f1: number, colour: number, lift = 0) => {
        const pairs: number[][] = [];
        for (const s of along(SHED.from, SHED.to)) {
          const q = side(s);
          if (q.far < 2) continue;
          for (const f of [f0, f1]) {
            const w = edgeW(s) + (nearW(s) - edgeW(s)) * f;
            pairs.push([q.p.e + q.re * w, yAt(s, f) + lift, -(q.p.n + q.rn * w)]);
          }
        }
        sheet(pairs, colour);
      };
      band(0, 1, C.sheet);
      for (const f of [0.34, 0.67]) band(f, f + 0.03, C.lap, 0.02);
    }
    // The glazed ridge (grimy glass) and its capping.
    for (const [half, y, colour] of [[0.75, 2.15, C.ridge], [0.18, 2.24, C.cap]] as const) {
      const pairs: number[][] = [];
      for (const s of along(SHED.from, SHED.to)) {
        const q = side(s);
        if (q.far < 2) continue;
        const m = midW(s);
        for (const w of [m - half, m + half]) pairs.push([q.p.e + q.re * w, eaves(s) + y, -(q.p.n + q.rn * w)]);
      }
      sheet(pairs, colour);
    }
    // Boarded sides: the outer (track) side from the ballast to the eaves on a dark sole, with board lines every
    // 0.3 m; the platform side above 3.2 m over a dark rail.
    strip(SHED.from, SHED.to, -2.6, -2.6, (s) => rail(s) - RAIL_TOP, (s) => rail(s) + 0.5, C.base);
    strip(SHED.from, SHED.to, -2.6, -2.6, (s) => rail(s) + 0.5, (s) => eaves(s), C.boards);
    for (let y = 0.8; y < 5.0; y += 0.3) strip(SHED.from, SHED.to, -2.63, -2.63, (s) => rail(s) + y, (s) => rail(s) + y + 0.035, C.line);
    strip(SHED.from, SHED.to, Infinity, Infinity, () => platformTop + 3.2, (s) => eaves(s), C.boards);
    strip(SHED.from, SHED.to, Infinity, Infinity, () => platformTop + 3.0, () => platformTop + 3.2, C.post);
    // The north end: a boarded gable under the roof, with a deep boarded band below the eaves on a beam.
    // Gull Britannia (kingswear5): the buffer end too, its gable only, over the concourse (the 1928 photograph EPW024180
    // shows the shed's roof ending in a gable towards the forecourt, E): from the river and the hill the shed was an
    // open-ended tunnel at that end.
    for (const s of [SHED.to, SHED.from + 0.05]) {
      const q = side(s);
      if (q.far >= 2) {
        const wL = -2.6 - 0.4;
        const wR = q.far + 0.3 + 0.4;
        const m = midW(s);
        // Gull Britannia: (the lead, O-45) the band was 0.92 m deep, down to 0.2 m over a unit's roof: it is solid now,
        // and stops 0.8 m over the roof, so a gull riding in on a train is not swept off at the door.
        const y0 = eaves(s) - SHED_FORM.band;
        const y1 = eaves(s) - 0.18;
        const ya = eaves(s) + RIDGE - 0.05;
        const P = (w: number, y: number) => [q.p.e + q.re * w, y, -(q.p.n + q.rn * w)] as [number, number, number];
        const north = s === SHED.to;
        const tri = [...P(wL, y1), ...P(wR, y1), ...P(m, ya), ...(north ? [...P(wL, y0), ...P(wR, y0), ...P(wR, y1), ...P(wL, y0), ...P(wR, y1), ...P(wL, y1)] : [])];
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
        g.computeVertexNormals();
        kit.add(g, M, C.boards);
        kit.rod(V(...P(wL, north ? y0 : y1)), V(...P(wR, north ? y0 : y1)), 0.09, M, C.post, 4);
      }
    }
    canopy = true;
    // Canopy beyond: lattice piers on the platform's middle, a shallow ridged roof over the platform, and a timber
    // valance with a sawtooth edge along both long sides (A: the Western Region's pattern; the list entry names only
    // the piers). Its lowest point over the platform road is 4.07 m above the rails, clear of a unit's 3.9 m.
    // Gull Britannia (station67): each pier a lattice of two flat bars laced between (1308783: "iron lattice piers", V),
    // on a cast base, with a capital; curved brackets each way under the beam that carries the roof (drawn as two
    // straight braces each side, E), and the beam itself. All within the pier's post (CANOPY_FORM.pierR) but the
    // brackets and beam, which are under the roof.
    const IRON = 0x2f4a3a;
    for (let s = CANOPY.from + 3; s <= CANOPY.to; s += CANOPY_FORM.pierEvery) {
      const q = side(s);
      if (q.far < 2) continue;
      const m = (1.6 + q.far) / 2;
      const top = platformTop + CANOPY_FORM.pierUp;
      // Across the platform (w) the pier's two flanges, 0.16 apart; along it the lacing between them.
      for (const dw of [-0.08, 0.08]) kit.rod(cross(s, m + dw, platformTop + 0.45), cross(s, m + dw, top - 0.25), 0.03, M, IRON, 4);
      for (let y = platformTop + 0.45, k = 0; y < top - 0.45; y += 0.22, k++) {
        const sg = k % 2 ? 1 : -1;
        kit.rod(cross(s, m - 0.08 * sg, y), cross(s, m + 0.08 * sg, y + 0.22), 0.012, M, IRON, 3);
      }
      kit.rod(cross(s, m, platformTop), cross(s, m, platformTop + 0.45), 0.1, M, IRON, 6);
      kit.rod(cross(s, m, top - 0.25), cross(s, m, top), 0.11, M, IRON, 6);
      // The beam across under the roof, and its brackets.
      kit.rod(cross(s, 1.4, top), cross(s, q.far + 0.2, top), 0.07, M, IRON, 4);
      for (const sg of [-1, 1]) {
        const reach = sg < 0 ? Math.min(1.6, m - 1.5) : Math.min(1.6, q.far + 0.1 - m);
        kit.rod(cross(s, m, top - 1.0), cross(s, m + sg * reach, top), 0.025, M, IRON, 4);
        kit.rod(cross(s, m, top - 0.55), cross(s, m + sg * reach * 0.55, top), 0.02, M, IRON, 4);
      }
    }
    // The canopy's boarded soffit: boards along, under the roof.
    // A paler boarding under the sheets, and its joints (A).
    strip(CANOPY.from, CANOPY.to, 1.2, Infinity, () => platformTop + 3.52, () => platformTop + 3.82, 0xb3a586);
    for (let w = 1.5; w < 7.2; w += 0.6) {
      const y = () => platformTop + 3.505 + (w - 1.2) * 0.04;
      strip(CANOPY.from, CANOPY.to, w, w + 0.04, y, y, 0x6d6250);
    }
    strip(CANOPY.from, CANOPY.to, 1.2, Infinity, () => platformTop + 3.55, () => platformTop + 3.85, C.lap);
    for (const [w, yTop] of [[1.2, 3.55], [Infinity, 3.85]] as const) {
      const pos: number[] = [];
      const at = (s: number, y: number) => {
        const q = side(s);
        const ww = w === Infinity ? q.far + 0.3 : w;
        return [q.p.e + q.re * ww, platformTop + y, -(q.p.n + q.rn * ww)];
      };
      for (let s = CANOPY.from; s < CANOPY.to - 1e-6; s += 0.6) {
        if (side(s).far < 2 || side(s + 0.6).far < 2) continue;
        const [a0, a1, b0, b1] = [at(s, yTop), at(s, yTop - 0.26), at(s + 0.6, yTop), at(s + 0.6, yTop - 0.26)];
        // A band 0.26 m deep, then a tooth 0.14 m below it.
        pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1, ...a1, ...b1, ...at(s + 0.3, yTop - 0.4));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      kit.add(g, M, 0xcfc09c);
    }
    const g = kit.build('train-shed');
    g.traverse((x) => {
      if ((x as THREE.Mesh).isMesh) {
        x.castShadow = true;
        x.receiveShadow = true;
      }
    });
    this.group.add(g);
  }

  /** Place the train (if one is about) and its exhaust. `time` is the picture's clock (s), for the exhaust. */
  update(epochMs: number, time: number, wind: { e: number; n: number }): void {
    const st: TrainState | undefined = this.railway.state(epochMs);
    const dt = this.lastTime === undefined ? 0 : Math.min(0.2, Math.max(0, time - this.lastTime));
    this.lastTime = time;
    if (!this.loco) return;
    const all = [this.loco, ...this.coaches];
    if (!st) {
      for (const o of all) o.visible = false;
      this.exhaust.update(dt, undefined, 0, false, new THREE.Vector3());
      return;
    }
    let chimney: THREE.Vector3 | undefined;
    this.group.updateWorldMatrix(true, false);
    st.vehicles.forEach((v, i) => {
      const o = i === 0 ? this.loco! : this.coaches[v.index]!;
      if (v.hidden) {
        o.visible = false;
        return;
      }
      o.visible = true;
      const prof = v.track === 'loop' && this.loopProfile ? this.loopProfile : this.mainProfile!;
      const half = v.kind === 'coach' ? 7.1 : 4;
      const sOn = v.track === 'loop' && this.railway.loop ? nearestOn(this.railway.loop, v.e, v.n) : v.s;
      const ya = prof.at(sOn - half);
      const yb = prof.at(sOn + half);
      const pitch = Math.atan2(yb - ya, 2 * half);
      o.position.set(v.e, (ya + yb) / 2, -v.n);
      o.rotation.set(0, -v.heading, 0, 'YXZ');
      // Facing the buffers (towards lower s), the nose dips when the ground rises with s.
      o.rotateX(-pitch);
      if (i === 0) {
        o.updateMatrixWorld(true);
        chimney = this.group.worldToLocal(o.localToWorld(V(0, 3.5, -TRAIN.locoLength / 2 + 1.25)));
      }
    });
    const smoke = st.working;
    const rate = st.speed > 0.3 ? Math.min(6, 0.9 * st.speed + 1) : st.working ? 4 : 0.7;
    this.exhaust.update(dt, this.loco.visible ? chimney : undefined, rate, smoke, new THREE.Vector3(wind.e * 0.25, 0, -wind.n * 0.25));
  }
}

function nearestOn(p: RailPath, e: number, n: number): number {
  let best = { s: 0, d: Infinity };
  for (let i = 1; i < p.pts.length; i++) {
    const [ae, an] = p.pts[i - 1]!;
    const [be, bn] = p.pts[i]!;
    const de = be - ae;
    const dn = bn - an;
    const L2 = de * de + dn * dn;
    const t = L2 > 0 ? Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / L2)) : 0;
    const d = Math.hypot(e - (ae + de * t), n - (an + dn * t));
    if (d < best.d) best = { s: p.cum[i - 1]! + t * Math.sqrt(L2), d };
  }
  return best.s;
}

function pointInRing(e: number, n: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ei, ni] = ring[i]!;
    const [ej, nj] = ring[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) inside = !inside;
  }
  return inside;
}

/**
 * Gull Britannia (kingswear6): turnouts. A road whose end lies on another road's line (within 0.6 m, and not at that
 * road's own end: two lines end to end are one road) leaves it there; `child` leaves `parent` at its start (`atStart`)
 * or its end.
 */
interface Turnout {
  child: RailPath;
  parent: RailPath;
  atStart: boolean;
}

/** The nearest point of a path's line to (e, n): its distance, and whether it is one of the line's two ends. */
function nearLine(p: RailPath, e: number, n: number): { d: number; s: number; end: boolean } {
  let best = { d: Infinity, s: 0, end: false };
  for (let i = 1; i < p.pts.length; i++) {
    const [ae, an] = p.pts[i - 1]!;
    const [be, bn] = p.pts[i]!;
    const de = be - ae;
    const dn = bn - an;
    const L2 = de * de + dn * dn || 1;
    const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / L2));
    const d = Math.hypot(e - (ae + de * t), n - (an + dn * t));
    if (d < best.d) best = { d, s: p.cum[i - 1]! + t * Math.sqrt(L2), end: (i === 1 && t === 0) || (i === p.pts.length - 1 && t === 1) };
  }
  return best;
}

function findTurnouts(paths: readonly RailPath[]): Turnout[] {
  const out: Turnout[] = [];
  for (const child of paths) {
    for (const atStart of [true, false]) {
      const [e, n] = atStart ? child.pts[0]! : child.pts[child.pts.length - 1]!;
      for (const parent of paths) {
        if (parent === child) continue;
        const q = nearLine(parent, e, n);
        if (q.d < 0.6 && q.s > 1 && q.s < parent.length - 1) {
          out.push({ child, parent, atStart });
          break;
        }
      }
    }
  }
  return out;
}

/** Centres closer than this share timbers: a 2.6 m sleeper under each road no longer fits between them. */
const TIMBERED_M = 3.0;

function turnoutAt(path: RailPath, junctions: readonly Turnout[]): TurnoutAt {
  const asChild = junctions.filter((j) => j.child === path);
  const asParent = junctions.filter((j) => j.parent === path);
  if (!asChild.length && !asParent.length) return () => PLAIN;
  return (e, n, re, rn) => {
    for (const j of asChild) {
      const d = nearLine(j.parent, e, n).d;
      if (d < TIMBERED_M) return { skip: true, length: 2.6, shift: 0, drop: 0.015 };
    }
    let length = 2.6;
    let shift = 0;
    for (const j of asParent) {
      const q = nearLine(j.child, e, n);
      // Not before the toe: there the nearest of the child is its end, and the parent's sleepers are plain.
      if (q.d >= TIMBERED_M || q.end) continue;
      const c = pathPoint(j.child, q.s);
      const side = Math.sign((c.e - e) * re + (c.n - n) * rn) || 1;
      // From the far side of this road to the far side of the other: both roads' 2.6 m sleepers in one timber.
      const lo = Math.min(-1.3, side * q.d - 1.3, shift - length / 2);
      const hi = Math.max(1.3, side * q.d + 1.3, shift + length / 2);
      length = hi - lo;
      shift = (hi + lo) / 2;
    }
    return { skip: false, length, shift, drop: 0 };
  };
}

/**
 * Check rails: at the crossing, where the inner rails of the two roads cross (centres a gauge and a rail apart), a short
 * rail just inside each road's outer rail keeps the wheels to their side of the crossing's gap.
 */
function checkRails(junctions: readonly Turnout[], profiles: ReadonlyMap<RailPath, TrackProfile>, group: THREE.Group): void {
  const at: THREE.Matrix4[] = [];
  const crossing = GAUGE + 0.07;
  const lay = (path: RailPath, s: number, awayFrom: { e: number; n: number }) => {
    const prof = profiles.get(path);
    if (!prof) return;
    const a = pathPoint(path, Math.max(0, s - 1));
    const b = pathPoint(path, Math.min(path.length, s + 1));
    const p = pathPoint(path, s);
    const h = Math.atan2(b.e - a.e, b.n - a.n);
    const re = Math.cos(h);
    const rn = -Math.sin(h);
    const side = -(Math.sign((awayFrom.e - p.e) * re + (awayFrom.n - p.n) * rn) || 1);
    const off = side * (GAUGE / 2 - 0.045 - 0.035);
    const top = prof.at(s) - RAIL_TOP;
    at.push(new THREE.Matrix4().compose(new THREE.Vector3(p.e + re * off, top + 0.24, -(p.n + rn * off)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -h), new THREE.Vector3(1, 1, 1)));
  };
  for (const j of junctions) {
    // Walk out from the toe to where the centres are a crossing's width apart.
    const dir = j.atStart ? 1 : -1;
    const s0 = j.atStart ? 0 : j.child.length;
    for (let k = 0.5; k < Math.min(60, j.child.length); k += 0.25) {
      const c = pathPoint(j.child, s0 + dir * k);
      const q = nearLine(j.parent, c.e, c.n);
      if (q.d < crossing) continue;
      lay(j.child, s0 + dir * k, pathPoint(j.parent, q.s));
      lay(j.parent, q.s, c);
      break;
    }
  }
  if (!at.length) return;
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.14, 4.0), MAT.rail, at.length);
  at.forEach((m, i) => im.setMatrixAt(i, m));
  im.name = 'check-rails';
  im.receiveShadow = true;
  group.add(im);
}
