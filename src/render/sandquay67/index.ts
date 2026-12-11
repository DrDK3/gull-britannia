import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../landmarks';
import { VARIANTS_1967 } from '../afloat/fleet1967';
import { PARKED } from '../layout67/carparks'; // Gull Britannia (agent afloat2): the yard's lorry, a boat on her bed
import { hull, Kit as VesselKit } from '../vessels';
import {
  BOLLARDS,
  CHIMNEY,
  DINGHIES,
  GANGWAY,
  HOTEL,
  LAID_UP,
  APRON,
  APRON_BOATS,
  APRON_DINGHIES,
  APRON_DRUMS,
  APRON_SPARS,
  APRON_TIMBER,
  apron,
  NOSS_CRANES,
  NOSS_HULL,
  NOSS_JETTY,
  NOSS_SHEDS,
  NOSS_SLIPS,
  QUAY_LAMPS,
  SANDQUAY_BUILDINGS,
  SHEERLEGS,
  SLIPS,
  SQ_ALONG_DEG,
  SQ_OUT_DEG,
  SQ_QUAY_C,
  SQ_YARD,
  sq,
  type Pt,
} from './plan';

/**
 * Gull Britannia: Sandquay and Noss in June 1967 (./plan.ts, docs/1967/sandquay.md). The buildings with walls and
 * windows (the hotel and its wing, the sheds, the engine house) are drawn by the town's building code from
 * SANDQUAY_BUILDINGS (src/gull/view/era1967.ts appends them); this draws what that code cannot: the yard's level
 * ground behind its stone quay, the slipways, the chimney, the gangway to the marina's walkway, bollards, lamps,
 * dinghies, the sheds' doors, laid-up yachts on cradles; and at Noss the working yard seen from the river.
 *
 * Cost: at Sandquay one vertex-coloured mesh and the laid-up boats merged into one mesh per material (two or three);
 * at Noss the same again. Built once at load. Visual only: the gull meets what the collision bake reads from this
 * picture (Sandquay lies in the harbour grid; Noss lies outside the fine grids, so it is never solid).
 */

export interface Sandquay67Input {
  /** Ground (m ODN) at (e, n), as the picture draws it. */
  ground: (e: number, n: number) => number;
  detail?: 'high' | 'low';
}

export interface Sandquay67 {
  group: THREE.Group;
  stats: { triangles: number; meshes: number };
}

const C = {
  tar: 0x5f5d58,
  concrete: 0x7b776d,
  setts: 0x77736b,
  coping: 0x9c968a,
  quayStone: 0x6f6a60,
  weed: 0x3a3a2e,
  slip: 0x87837a,
  slipWet: 0x4b4a40,
  rail: 0x5e4334,
  timber: 0x6b5440,
  timberDark: 0x4a3b2e,
  bollard: 0x1f1f1f,
  lampPost: 0x2b2d2b,
  lantern: 0xe0dac4,
  door: 0x3d4a45,
  doorRed: 0x6e2f26,
  brick: 0x8a4c38,
  stone: 0x8a8174,
  soot: 0x2e2a27,
  cream: 0xe9dfc0,
  cradle: 0x4f4a42,
  ironGrey: 0x6d7275,
  rust: 0x7a3b26,
  redLead: 0x9a3a24,
  crane: 0x3b3f3e,
};

/** Three.js space from the game's frame. */
const V3 = (e: number, h: number, n: number) => new THREE.Vector3(e, h, -n);

/** A geometry of triangles from quads and triangles given in (e, h, n). */
class Tris {
  readonly pos: number[] = [];
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3): this {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    return this;
  }
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): this {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    return this;
  }
  /** A quad seen from both sides (the winding of a face is easy to get wrong across mirrored frames). */
  both(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3): this {
    return this.quad(a, b, c, d).quad(d, c, b, a);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    return g;
  }
}

const ID = new THREE.Matrix4();

/** The yaw (about three.js's y) that turns a vessel model's bow (its -z) towards (de, dn) in the game's frame. */
function yawToward(de: number, dn: number): number {
  return Math.atan2(-de, dn);
}

function put(kit: Kit, t: Tris, hex: number): void {
  if (t.pos.length) kit.add(t.geometry(), ID, hex);
}

/** A box between two points on the ground plan, its top sloping from h0 to h1 (a ramp, a gangway). */
function slab(kit: Kit, a: Pt, b: Pt, width: number, h0: number, h1: number, thick: number, hex: number): void {
  const de = b[0] - a[0];
  const dn = b[1] - a[1];
  const len = Math.hypot(de, dn);
  const pitch = Math.atan2(h1 - h0, len);
  const m = new THREE.Matrix4().compose(
    V3((a[0] + b[0]) / 2, (h0 + h1) / 2 - thick / 2, (a[1] + b[1]) / 2),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, -Math.atan2(de, dn), 0, 'YXZ')),
    new THREE.Vector3(1, 1, 1),
  );
  kit.add(new THREE.BoxGeometry(width, thick, Math.hypot(len, h1 - h0)), m, hex);
}

/** Meshes of several models (vessels' kits: one mesh per shared material), placed, merged into one mesh per material. */
function mergeByMaterial(items: { root: THREE.Object3D; m: THREE.Matrix4 }[], name: string): THREE.Group {
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const { root, m } of items) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const g = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(m, mesh.matrixWorld));
      const list = byMat.get(mesh.material) ?? [];
      list.push(g);
      byMat.set(mesh.material, list);
    });
  }
  const out = new THREE.Group();
  out.name = name;
  for (const [mat, geos] of byMat) {
    const names = Object.keys(geos[0]!.attributes).filter((n) => geos.every((g) => g.getAttribute(n)));
    const clean = geos.map((g) => {
      for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n);
      return g;
    });
    const merged = mergeGeometries(clean, false);
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = `${name}-${out.children.length}`;
    mesh.castShadow = mesh.receiveShadow = true;
    out.add(mesh);
  }
  return out;
}

// ------------------------------------------------------------------ Sandquay

/** The yard's level: the road's beside it, never below 3.0 m or above 4.4 m (ODN). */
function yardLevel(ground: (e: number, n: number) => number): (s: number) => number {
  const cache = new Map<number, number>();
  const raw = (s: number) => {
    const k = Math.round(s);
    let v = cache.get(k);
    if (v === undefined) {
      const [e, n] = sq(k, -3.5);
      v = Math.min(4.4, Math.max(3.0, ground(e, n)));
      cache.set(k, v);
    }
    return v;
  };
  // Smoothed over ±6 m so the yard reads as one level surface falling gently north.
  return (s: number) => {
    let a = 0;
    let c = 0;
    for (let d = -6; d <= 6; d += 2) {
      a += raw(Math.min(SQ_YARD.north, Math.max(SQ_YARD.s0, s + d)));
      c++;
    }
    return a / c;
  };
}

/** The yard's ground, its quay face and coping, the forecourt and the hard. */
function yard(kit: Kit, level: (s: number) => number): void {
  const { s0, s1, c0, north } = SQ_YARD;
  const q = SQ_QUAY_C;
  const foot = -3.6;
  const top = new Tris();
  const hard = new Tris();
  const face = new Tris();
  const weed = new Tris();
  const P = (s: number, c: number, h: number) => {
    const [e, n] = sq(s, c);
    return V3(e, h, n);
  };
  const step = 2;
  for (let s = s0; s < s1 - 1e-6; s += step) {
    const sb = Math.min(s1, s + step);
    const ha = level(s);
    const hb = level(sb);
    // The forecourt before the hotel in concrete flags, the yard beyond it in tar; a band of setts along the quay.
    const t = sb <= HOTEL.wing ? top : hard;
    t.quad(P(s, c0, ha), P(s, q - 1.6, ha), P(sb, q - 1.6, hb), P(sb, c0, hb));
    face.quad(P(s, q, ha), P(s, q, 0.9), P(sb, q, 0.9), P(sb, q, hb));
    weed.quad(P(s, q, 0.9), P(s, q, foot), P(sb, q, foot), P(sb, q, 0.9));
    const mid = (s + sb) / 2;
    const [e, n] = sq(mid, q - 0.8);
    kit.box(e, (ha + hb) / 2 - 0.1, n, 1.6, 0.22, sb - s + 0.02, SQ_ALONG_DEG, C.coping);
  }
  // The north end: a rounded corner with a stone face, down to the shore.
  const hn = level(north);
  const h1 = level(s1);
  const corner: [number, number][] = [[s1, c0], [north, 4], [north, 16], [s1, q]];
  hard.tri(P(s1, c0, h1), P(north, 4, hn), P(north, 16, hn)).tri(P(s1, c0, h1), P(north, 16, hn), P(s1, q, h1));
  for (let i = 0; i < corner.length - 1; i++) {
    const [sa, ca] = corner[i + 1]!;
    const [sb, cb] = corner[i]!;
    const ha = level(sa);
    const hb = level(sb);
    face.quad(P(sa, ca, ha), P(sa, ca, 0.9), P(sb, cb, 0.9), P(sb, cb, hb));
    weed.quad(P(sa, ca, 0.9), P(sa, ca, foot), P(sb, cb, foot), P(sb, cb, 0.9));
  }
  // The south end: a face down to the ground, where the yard meets the older buildings by the ferry.
  const hs = level(s0);
  face.quad(P(s0, q, hs), P(s0, c0, hs), P(s0, c0, foot), P(s0, q, foot));
  put(kit, top, C.concrete);
  put(kit, hard, C.tar);
  put(kit, face, C.quayStone);
  put(kit, weed, C.weed);
  // The setts along the quay edge, behind the coping.
  const setts = new Tris();
  for (let s = s0; s < s1 - 1e-6; s += step) {
    const sb = Math.min(s1, s + step);
    setts.quad(P(s, q - 1.6, level(s) + 0.01), P(s, q - 0.2, level(s) + 0.01), P(sb, q - 0.2, level(sb) + 0.01), P(sb, q - 1.6, level(sb) + 0.01));
  }
  put(kit, setts, C.setts);
}

function slipways(kit: Kit, level: (s: number) => number, low: boolean): void {
  for (const sl of SLIPS) {
    const h0 = level(sl.s);
    const h1 = -1.6;
    const a = sq(sl.s, sl.c0);
    const b = sq(sl.s, sl.c1);
    // The ramp, 0.6 m thick, its sides walled down to the bed.
    slab(kit, a, b, sl.width, h0 - 0.02, h1, 0.6, C.slip);
    // Weed below half tide.
    const f = (h0 - 0.9) / (h0 - h1);
    const wa = sq(sl.s, sl.c0 + (sl.c1 - sl.c0) * f);
    slab(kit, wa, b, sl.width + 0.04, 0.9 + 0.02, h1 + 0.02, 0.05, C.slipWet);
    for (const side of [-1, 1]) {
      const sa = sq(sl.s + side * (sl.width / 2 + 0.25), sl.c0);
      const sb2 = sq(sl.s + side * (sl.width / 2 + 0.25), sl.c1);
      slab(kit, sa, sb2, 0.5, h0 + 0.15, h1 + 0.4, 3.5, C.quayStone);
    }
    if (sl.rails) {
      for (const side of [-1, 1]) {
        const ra = sq(sl.s + side * 0.75, sl.c0 - 0.4);
        const rb = sq(sl.s + side * 0.75, sl.c1);
        slab(kit, ra, rb, 0.1, h0 + 0.1, h1 + 0.1, 0.14, C.rail);
      }
      // The winch at the head of the slip, under a little hood.
      const [we, wn] = sq(sl.s, sl.c0 - 3);
      kit.box(we, h0, wn, 1.4, 1.1, 1.0, SQ_OUT_DEG, 0x2f3533);
      kit.box(we, h0 + 1.1, wn, 1.6, 0.12, 1.2, SQ_OUT_DEG, 0x4a4f4c);
    }
    if (!low) {
      // A cradle's sleepers across the slip, where a boat would come up.
      for (let c = sl.c0 + 1.5; c < sl.c1 - 2; c += 3) {
        const [e, n] = sq(sl.s, c);
        const hh = h0 + ((c - sl.c0) / (sl.c1 - sl.c0)) * (h1 - h0);
        kit.box(e, hh, n, sl.width * 0.7, 0.12, 0.25, SQ_ALONG_DEG, C.timberDark);
      }
    }
  }
}

function gangway(kit: Kit, level: (s: number) => number): void {
  const g = GANGWAY;
  const h0 = level(g.s) + 0.05;
  const h1 = 3.05;
  const a = sq(g.s, g.c0);
  const b = sq(g.s, g.c1);
  slab(kit, a, b, g.width, h0, h1, 0.3, C.timber);
  // Handrails on posts, and two trestles of piles under it.
  for (const side of [-1, 1]) {
    const ra = sq(g.s + side * (g.width / 2 - 0.05), g.c0);
    const rb = sq(g.s + side * (g.width / 2 - 0.05), g.c1);
    slab(kit, ra, rb, 0.08, h0 + 1.0, h1 + 1.0, 0.08, 0xd8d4c8);
    for (let f = 0; f <= 1.001; f += 0.25) {
      const c = g.c0 + (g.c1 - g.c0) * f;
      const [e, n] = sq(g.s + side * (g.width / 2 - 0.05), c);
      kit.box(e, h0 + (h1 - h0) * f, n, 0.08, 1.0, 0.08, SQ_ALONG_DEG, 0xd8d4c8);
    }
  }
  for (const f of [0.35, 0.7]) {
    const c = g.c0 + (g.c1 - g.c0) * f;
    for (const side of [-1, 1]) {
      const [e, n] = sq(g.s + side * (g.width / 2 - 0.15), c);
      kit.box(e, -3, n, 0.3, h0 + (h1 - h0) * f + 2.7, 0.3, SQ_ALONG_DEG, C.timberDark);
    }
  }
}

function chimney(kit: Kit): void {
  const { at, base, top, foot, head } = CHIMNEY;
  const r = (a: number) => a / Math.SQRT2;
  const turn = ((45 - SQ_ALONG_DEG) * Math.PI) / 180;
  const add = (h0: number, h1: number, a0: number, a1: number, hex: number) => {
    const geo = new THREE.CylinderGeometry(r(a1), r(a0), h1 - h0, 4, 1, false).rotateY(turn);
    kit.add(geo, new THREE.Matrix4().makeTranslation(at[0], (h0 + h1) / 2, -at[1]), hex);
  };
  const lerp = (h: number) => foot + ((head - foot) * (h - base)) / (top - base);
  // A stone base, the brick shaft tapering, a projecting band and a sooty cap.
  add(base - 1, base + 4.2, foot + 0.3, foot + 0.25, C.stone);
  add(base + 4.2, top - 1.6, lerp(base + 4.2), lerp(top - 1.6), C.brick);
  add(top - 1.6, top - 1.1, head + 0.35, head + 0.35, C.stone);
  add(top - 1.1, top, head + 0.1, head + 0.05, C.soot);
}

/** Doors on the sheds: wide doors in the river gables of the pink and yellow sheds, smaller ones on the long sheds. */
function doors(kit: Kit): void {
  for (const b of SANDQUAY_BUILDINGS) {
    const [p0, p1, p2, p3] = b.r as [number, number][];
    void p3;
    if (b.id === 'pink-shed' || b.id === 'yellow-shed') {
      // The gable end out towards the river: the ring's edge p1 → p2 is at c1 (sqRect's order: s0c0, s1c0, s1c1, s0c1).
      const mid: Pt = [(p2![0] + b.r[3]![0]) / 2, (p2![1] + b.r[3]![1]) / 2];
      const w = Math.hypot(p2![0] - b.r[3]![0], p2![1] - b.r[3]![1]);
      const o: Pt = [Math.sin((SQ_OUT_DEG * Math.PI) / 180) * 0.12, Math.cos((SQ_OUT_DEG * Math.PI) / 180) * 0.12];
      kit.box(mid[0] + o[0], b.b, mid[1] + o[1], w * 0.62, (b.e ?? b.t) - b.b - 0.6, 0.14, SQ_ALONG_DEG, b.id === 'pink-shed' ? C.door : C.doorRed);
    } else if (b.id === 'long-shed-grey' || b.id === 'long-shed-cream' || b.id === 'engine-house') {
      // On the yard side (c1): two doors along it.
      for (const f of b.id === 'engine-house' ? [0.5] : [0.25, 0.7]) {
        const e = p2![0] + (b.r[3]![0] - p2![0]) * f;
        const n = p2![1] + (b.r[3]![1] - p2![1]) * f;
        const o: Pt = [Math.sin((SQ_OUT_DEG * Math.PI) / 180) * 0.1, Math.cos((SQ_OUT_DEG * Math.PI) / 180) * 0.1];
        kit.box(e + o[0], b.b, n + o[1], 0.14, 2.6, 2.6, SQ_OUT_DEG, b.id === 'engine-house' ? C.doorRed : C.door);
      }
    }
    void p0;
    void p1;
  }
}

/** The hotel wing's parapet coping round its flat roof, and a lead flat's rooflights (kept off File 4's perch). */
function hotelDetails(kit: Kit): void {
  const h = HOTEL;
  const ring: [number, number][] = [sq(h.s1, h.c0), sq(h.wing, h.c0), sq(h.wing, h.c1), sq(h.s1, h.c1)];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % ring.length]!;
    if (i === 3) continue; // against the main block
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const bearing = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
    kit.box((a[0] + b[0]) / 2, h.wingTop - 0.05, (a[1] + b[1]) / 2, 0.35, 0.45, len + 0.35, bearing, C.cream);
  }
  // A canopy over the hotel's door on the forecourt (its river side), on two posts.
  const [e, n] = sq((h.s0 + h.s1) / 2, h.c1 + 1.2);
  kit.box(e, h.base + 3.0, n, 2.4, 0.18, 4.2, SQ_ALONG_DEG, 0xe2d8b8);
  for (const d of [-1.9, 1.9]) {
    const [pe, pn] = sq((h.s0 + h.s1) / 2 + d, h.c1 + 2.2);
    kit.box(pe, h.base, pn, 0.14, 3.0, 0.14, SQ_ALONG_DEG, 0xe2d8b8);
  }
}

function quayFurniture(kit: Kit, level: (s: number) => number, low: boolean): void {
  for (const s of BOLLARDS) {
    const [e, n] = sq(s, SQ_QUAY_C - 0.7);
    kit.add(new THREE.CylinderGeometry(0.2, 0.24, 0.6, low ? 6 : 10), new THREE.Matrix4().makeTranslation(e, level(s) + 0.3, -n), C.bollard);
    kit.add(new THREE.CylinderGeometry(0.28, 0.28, 0.1, low ? 6 : 10), new THREE.Matrix4().makeTranslation(e, level(s) + 0.62, -n), C.bollard);
  }
  for (const [s, c] of QUAY_LAMPS) {
    const [e, n] = sq(s, c);
    const g = level(s);
    kit.box(e, g, n, 0.16, 4.6, 0.16, 0, C.lampPost);
    kit.box(e, g + 4.3, n, 0.42, 0.55, 0.42, SQ_ALONG_DEG, C.lantern);
    kit.box(e, g + 4.85, n, 0.52, 0.12, 0.52, SQ_ALONG_DEG, C.lampPost);
  }
  for (const d of DINGHIES) {
    const [e, n] = sq(d.s, d.c);
    const g = level(d.s);
    // Upturned on two baulks: a hull's bottom is a long low wedge (a box and a narrower ridge for the keel).
    kit.box(e, g, n, 1.5, 0.12, 0.2, SQ_ALONG_DEG + d.turn, C.timberDark);
    kit.box(e, g + 0.12, n, 1.3, 0.42, d.length, SQ_ALONG_DEG + d.turn + 90, d.colour);
    kit.box(e, g + 0.54, n, 0.5, 0.1, d.length * 0.92, SQ_ALONG_DEG + d.turn + 90, d.colour === 0xe8e4d8 ? 0x7a2a20 : 0x8a5a32);
  }
}

/** Laid-up yachts on cradles (the fleet's own period models), merged into one mesh per material. */
function laidUp(level: (s: number) => number, kit: Kit): THREE.Group {
  const yachts = VARIANTS_1967.filter((v) => v.kind === 'yacht' && v.berth); // Gull Britannia (agent afloat2): the ordinary yachts
  const items: { root: THREE.Object3D; m: THREE.Matrix4 }[] = [];
  for (const b of LAID_UP) {
    const root = yachts[b.variant % yachts.length]!.make();
    const box = new THREE.Box3().setFromObject(root);
    const k = b.length / 10;
    const [e, n] = sq(b.s, b.c);
    const onSlip = SLIPS.find((s) => Math.abs(s.s - b.s) < 1 && b.c > s.c0);
    const g = onSlip ? level(onSlip.s) + ((b.c - onSlip.c0) / (onSlip.c1 - onSlip.c0)) * (-1.6 - level(onSlip.s)) : level(b.s);
    const lift = 0.45;
    // The bow out towards the river (and down the slip).
    const a = ((SQ_OUT_DEG + b.turn) * Math.PI) / 180;
    const yaw = yawToward(Math.sin(a), Math.cos(a));
    const pitch = onSlip ? Math.atan2(level(onSlip.s) + 1.6, onSlip.c1 - onSlip.c0) : 0;
    const m = new THREE.Matrix4().compose(
      V3(e, g + lift - box.min.y * k, n),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ')),
      new THREE.Vector3(k, k, k),
    );
    items.push({ root, m });
    // The cradle: legs under the bilges and blocks under the keel.
    const bd = SQ_OUT_DEG + b.turn;
    for (const f of [-0.28, 0.22]) {
      const [ce, cn] = sq(b.s, b.c + f * b.length);
      kit.box(ce, g, cn, 2.5 * k * 1.2, 0.35, 0.3, bd + 90, C.cradle);
      kit.box(ce, g + 0.35, cn, 0.35, lift + 0.05, 0.4, bd, C.timberDark);
      for (const side of [-1, 1]) {
        const [le, ln] = sq(b.s + side * 1.25 * k, b.c + f * b.length);
        kit.box(le, g, ln, 0.12, lift + 1.3 * k, 0.12, bd, C.cradle);
      }
    }
  }
  return mergeByMaterial(items, 'sandquay67-boats');
}


// ------------------------------------------------------------------ the south apron as the marina's hard (agent afloat2)

/** A fleet type's model by id (src/render/afloat/fleet1967.ts), her place and her bow's bearing (deg), lifted `lift` m. */
function boatAt(id: string, length: number, e: number, n: number, ground: number, bearingDeg: number, lift: number, flip = false): { root: THREE.Object3D; m: THREE.Matrix4 } {
  const root = VARIANTS_1967.find((v) => v.id === id)!.make();
  const box = new THREE.Box3().setFromObject(root);
  const k = length / 10;
  const a = (bearingDeg * Math.PI) / 180;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yawToward(Math.sin(a), Math.cos(a)), flip ? Math.PI : 0, 'YXZ'));
  const y = flip ? ground + lift + box.max.y * k : ground + lift - box.min.y * k;
  return { root, m: new THREE.Matrix4().compose(V3(e, y, n), q, new THREE.Vector3(k, k, k)) };
}

/**
 * The masts of the boats on the hard, as posts for the bake (src/gull/view/heightCapture.ts gatherPosts): filled when
 * the yard is built, which is before any bake. Each: place, foot and top (m ODN), radius.
 */
export const HARD_POSTS: { e: number; n: number; h0: number; h1: number; r: number }[] = [];

/**
 * The apron south of the yard as the marina's hard (plan.ts APRON): boats on cradles, one under a tarpaulin, masts on
 * trestles, dinghies stacked keel up, oil drums and timber; the yard's lorry with a dinghy on her bed. Solid after a
 * bake, the same on both presets (nothing here reads the detail).
 */
function apronYard(kit: Kit, ground: (e: number, n: number) => number): THREE.Group {
  HARD_POSTS.length = 0;
  const items: { root: THREE.Object3D; m: THREE.Matrix4 }[] = [];
  const along = APRON.bearingDeg;
  for (const b of APRON_BOATS) {
    const [e, n] = apron(b.u, b.v);
    const g = ground(e, n);
    const k = b.length / 10;
    const lift = 0.5;
    const bd = along + b.turn;
    const it = boatAt(b.type, b.length, e, n, g, bd, lift);
    items.push(it);
    const v = VARIANTS_1967.find((x) => x.id === b.type);
    if (v?.top) {
      const foot = it.m.elements[13]!;
      const a0 = (bd * Math.PI) / 180;
      HARD_POSTS.push({ e: e - Math.sin(a0) * v.top.z * k, n: n - Math.cos(a0) * v.top.z * k, h0: foot, h1: foot + v.top.y * k, r: 0.1 });
    }
    // The cradle: legs under her bilges, blocks under her keel.
    const a = (bd * Math.PI) / 180;
    for (const f of [-0.28, 0.22]) {
      const ce = e + Math.sin(a) * f * b.length;
      const cn = n + Math.cos(a) * f * b.length;
      kit.box(ce, g, cn, 2.6 * k * 1.2, 0.3, 0.3, bd + 90, C.cradle);
      kit.box(ce, g + 0.3, cn, 0.35, lift - 0.1 + 0.1, 0.45, bd, C.timberDark);
      for (const side of [-1, 1]) kit.box(ce + Math.cos(a) * side * 1.3 * k, g, cn - Math.sin(a) * side * 1.3 * k, 0.12, lift + 1.25 * k, 0.12, bd, C.cradle);
    }
    if (b.tarp) {
      // A tarpaulin over her from the sheer up, roped down, a ridge pole under it.
      const h0 = g + lift + 1.55 * k;
      kit.box(e, h0, n, 3.3 * k, 1.1 * k, 0.86 * b.length, bd, 0x4b5a3d);
      kit.box(e, h0 + 1.1 * k, n, 0.6 * k, 0.25 * k, 0.8 * b.length, bd, 0x4b5a3d);
      for (const f of [-0.3, 0, 0.3]) kit.box(e + Math.sin(a) * f * b.length, h0 - 0.3, n + Math.cos(a) * f * b.length, 3.4 * k, 1.5 * k, 0.05, bd, 0xc9b98f);
    }
  }
  // Masts and spars on two trestles.
  {
    const s = APRON_SPARS;
    for (const u of [s.u0 + 1, s.u1 - 1]) {
      const [e, n] = apron(u, s.v);
      const g = ground(e, n);
      for (const side of [-1, 1]) kit.box(e + Math.cos((along * Math.PI) / 180) * side * 0.5, g, n - Math.sin((along * Math.PI) / 180) * side * 0.5, 0.1, 1.0, 0.1, along, C.timber);
      kit.box(e, g + 0.9, n, 1.3, 0.12, 0.15, along, C.timber);
    }
    for (let i = 0; i < s.count; i++) {
      const v = s.v + (i - (s.count - 1) / 2) * 0.28;
      const [e0, n0] = apron(s.u0 + i * 0.6, v);
      const [e1, n1] = apron(s.u1 - i * 0.4, v);
      const y = ground((e0 + e1) / 2, (n0 + n1) / 2) + 1.1;
      const a0 = V3(e0, y, n0);
      const a1 = V3(e1, y, n1);
      const m = new THREE.Matrix4().compose(a0.clone().lerp(a1, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), a1.clone().sub(a0).normalize()), new THREE.Vector3(1, 1, 1));
      kit.add(new THREE.CylinderGeometry(0.07 + 0.02 * i, 0.1 + 0.02 * i, a0.distanceTo(a1), 6), m, i === 1 ? 0x8a6a3e : 0xb08a55);
    }
  }
  // Dinghies stacked keel up on chocks.
  {
    const d = APRON_DINGHIES;
    const [e, n] = apron(d.u, d.v);
    const g = ground(e, n);
    kit.box(e, g, n, 2.0, 0.25, 0.25, along + 90, C.timberDark);
    for (let i = 0; i < d.count; i++) items.push(boatAt(i % 2 ? 'dinghy-white' : 'dinghy-varnish', 3.8 - i * 0.2, e, n, g, along + i * 8 - 8, 0.25 + i * 0.62, true));
  }
  // Oil drums: rust, black, faded blue.
  APRON_DRUMS.forEach(([u, v], i) => {
    const [e, n] = apron(u, v);
    kit.add(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 10), new THREE.Matrix4().makeTranslation(e, ground(e, n) + 0.44, -n), [C.rust, 0x232323, 0x34506b, C.rust, 0x4a4f2e, 0x232323][i % 6]!);
  });
  // Timber on bearers.
  {
    const t = APRON_TIMBER;
    const [e, n] = apron(t.u, t.v);
    const g = ground(e, n);
    for (const du of [-1.4, 1.4]) {
      const [be, bn] = apron(t.u + du, t.v);
      kit.box(be, g, bn, 1.4, 0.15, 0.15, along + 90, C.timberDark);
    }
    const b = ((along + 90) * Math.PI) / 180;
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4 - row; i++) {
        const v = (i - (3 - row) / 2) * 0.3;
        kit.box(e + Math.sin(b) * v, g + 0.15 + row * 0.16, n + Math.cos(b) * v, 0.28, 0.14, t.length - row * 0.3, along, row % 2 ? 0x8a6a48 : 0x9c7c58);
      }
    }
  }
  // The yard's lorry: a dinghy on chocks on her bed, aft of the cab.
  const lorry = PARKED.find((c) => c.id === 'flatbed');
  if (lorry) {
    const a = (lorry.facingDeg * Math.PI) / 180;
    const e = lorry.e - Math.sin(a) * 1.3;
    const n = lorry.n - Math.cos(a) * 1.3;
    items.push(boatAt('dinghy-varnish', 4.2, e, n, ground(lorry.e, lorry.n), lorry.facingDeg + 180, 1.35));
  }
  return mergeByMaterial(items, 'sandquay67-hard');
}

// ------------------------------------------------------------------ Noss

function gabled(kit: Kit, s: (typeof NOSS_SHEDS)[number], ground: (e: number, n: number) => number): void {
  const t = (s.bearing * Math.PI) / 180;
  const ue = Math.sin(t);
  const un = Math.cos(t);
  const at = (a: number, c: number): Pt => [s.at[0] + ue * a + un * c, s.at[1] + un * a - ue * c];
  // Walls down to the lowest ground under the shed.
  let lo = s.base;
  for (const [a, c] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) {
    const p = at(a * s.len, c * s.wid);
    lo = Math.min(lo, ground(p[0], p[1]) - 0.3);
  }
  kit.box(s.at[0], lo, s.at[1], s.wid, s.eaves - lo, s.len, s.bearing, s.walls);
  // The roof: two sloping planes and the gable triangles.
  const rise = s.ridge - s.eaves;
  const half = s.wid / 2 + 0.4;
  const slope = Math.hypot(half, rise);
  const ang = Math.atan2(rise, half);
  for (const side of [-1, 1]) {
    const [ce, cn] = at(0, (side * half) / 2);
    const m = new THREE.Matrix4().compose(
      V3(ce, s.eaves + rise / 2, cn),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -t, side * ang, 'YXZ')),
      new THREE.Vector3(1, 1, 1),
    );
    kit.add(new THREE.BoxGeometry(slope, 0.15, s.len + 0.6), m, s.roof);
  }
  const gab = new Tris();
  for (const end of [-1, 1]) {
    const a = (end * s.len) / 2;
    const l = at(a, -s.wid / 2);
    const r = at(a, s.wid / 2);
    const top = at(a, 0);
    gab.tri(V3(l[0], s.eaves, l[1]), V3(r[0], s.eaves, r[1]), V3(top[0], s.ridge, top[1]));
    gab.tri(V3(r[0], s.eaves, r[1]), V3(l[0], s.eaves, l[1]), V3(top[0], s.ridge, top[1]));
  }
  put(kit, gab, s.walls);
  // Corrugations read as vertical stripes on the long walls: dark bands every 2.5 m.
  for (let a = -s.len / 2 + 1.5; a < s.len / 2 - 1; a += 2.5) {
    for (const side of [-1, 1]) {
      const p = at(a, side * (s.wid / 2 + 0.03));
      kit.box(p[0], lo, p[1], 0.06, s.eaves - lo, 0.35, s.bearing + 90, 0x5a5e5e);
    }
  }
}

function nossYard(kit: Kit, ground: (e: number, n: number) => number, low: boolean): THREE.Group {
  for (const s of NOSS_SHEDS) gabled(kit, s, ground);
  // The open end of the building shed faces down the slips: a dark opening.
  const bs = NOSS_SHEDS.find((s) => s.id === 'building-shed');
  if (bs) {
    const t = (bs.bearing * Math.PI) / 180;
    const e = bs.at[0] - Math.sin(t) * (bs.len / 2 + 0.05);
    const n = bs.at[1] - Math.cos(t) * (bs.len / 2 + 0.05);
    kit.box(e, bs.base, n, bs.wid * 0.8, bs.eaves - bs.base - 1, 0.2, bs.bearing, 0x1e2020);
  }
  // Slipways down into the river, with keel blocks; a hull on the first.
  const vessels: { root: THREE.Object3D; m: THREE.Matrix4 }[] = [];
  for (const sl of NOSS_SLIPS) {
    const h0 = ground(sl.from[0], sl.from[1]);
    const h1 = -2;
    slab(kit, sl.from, sl.to, sl.width, h0 + 0.05, h1, 0.8, C.slip);
    const len = Math.hypot(sl.to[0] - sl.from[0], sl.to[1] - sl.from[1]);
    const ue = (sl.to[0] - sl.from[0]) / len;
    const un = (sl.to[1] - sl.from[1]) / len;
    const bearing = (Math.atan2(ue, un) * 180) / Math.PI;
    for (let x = 3; x < len - 3; x += low ? 6 : 3) {
      const h = h0 + ((h1 - h0) * x) / len;
      kit.box(sl.from[0] + ue * x, h, sl.from[1] + un * x, 1.0, 0.6, 0.6, bearing, C.timberDark);
    }
    if (sl.hull) {
      const k = new VesselKit();
      const H = NOSS_HULL;
      hull(k, { length: H.length, beam: H.beam, freeboard: H.depth, draft: 2.6, sheerBow: 1.4, sheerStern: 0.8, stemRake: 1.4, entry: 0.34, transom: 0.6, transomRake: -0.6, colours: { bottom: C.redLead, boot: C.redLead, topsides: 0x5b5f60, deck: 0x6b5a48 }, stations: 24, sections: 10 });
      const root = k.build('noss-hull');
      // On the blocks, about a third of the way down, bow up the slip (model bow towards -z).
      const x = len * 0.38;
      const h = h0 + ((h1 - h0) * x) / len;
      const pitch = Math.atan2(h0 - h1, len);
      const m = new THREE.Matrix4().compose(
        V3(sl.from[0] + ue * x, h + 0.6 + 2.6, sl.from[1] + un * x),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yawToward(-ue, -un), 0, 'YXZ')),
        new THREE.Vector3(1, 1, 1),
      );
      vessels.push({ root, m });
      // Staging along her sides: poles and planks.
      for (let z = -H.length / 2 + 3; z < H.length / 2 - 2; z += 5) {
        for (const side of [-1, 1]) {
          const px = sl.from[0] + ue * (x + z) + un * side * (H.beam / 2 + 1.2);
          const pn = sl.from[1] + un * (x + z) - ue * side * (H.beam / 2 + 1.2);
          const ph = h0 + ((h1 - h0) * (x + z)) / len;
          kit.box(px, ph, pn, 0.15, 7.5, 0.15, bearing, C.timber);
        }
      }
    }
  }
  // The sheerlegs: two raking legs and a back stay, at the water's edge.
  const { foot, toward, height } = SHEERLEGS;
  const g0 = Math.max(2.5, ground(foot[0], foot[1]));
  const de = toward[0] - foot[0];
  const dn = toward[1] - foot[1];
  const dl = Math.hypot(de, dn);
  const head: Pt = [foot[0] + (de / dl) * 9, foot[1] + (dn / dl) * 9];
  const across: Pt = [dn / dl, -de / dl];
  const leg = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const len = a.distanceTo(b);
    const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1));
    kit.add(new THREE.CylinderGeometry(r, r * 1.2, len, 6), m, C.crane);
  };
  const top = V3(head[0], g0 + height, head[1]);
  for (const side of [-1, 1]) leg(V3(foot[0] + across[0] * side * 7, g0, foot[1] + across[1] * side * 7), top, 0.45);
  leg(V3(foot[0] - (de / dl) * 22, g0, foot[1] - (dn / dl) * 22), top, 0.25);
  // The cranes: a lattice tower read as a dark mast, a cab and a jib.
  for (const c of NOSS_CRANES) {
    const g = Math.max(2.5, ground(c.at[0], c.at[1]));
    kit.box(c.at[0], g, c.at[1], 3.2, 0.8, 3.2, c.bearing, C.crane);
    kit.box(c.at[0], g + 0.8, c.at[1], 1.2, c.height - 0.8, 1.2, c.bearing, C.crane);
    kit.box(c.at[0], g + c.height, c.at[1], 2.6, 2.4, 3.4, c.bearing, 0x8a8a7e);
    const t = (c.bearing * Math.PI) / 180;
    const je = c.at[0] + Math.sin(t) * (c.jib / 2);
    const jn = c.at[1] + Math.cos(t) * (c.jib / 2);
    slab(kit, [c.at[0], c.at[1]], [c.at[0] + Math.sin(t) * c.jib, c.at[1] + Math.cos(t) * c.jib], 0.8, g + c.height + 1.8, g + c.height + 7, 0.8, C.crane);
    // The hook's fall.
    kit.box(je + Math.sin(t) * (c.jib / 2 - 0.5), g + 6, jn + Math.cos(t) * (c.jib / 2 - 0.5), 0.06, c.height - 2, 0.06, 0, 0x222222);
  }
  // The jetty at Higher Noss Point: timber on piles.
  for (let i = 1; i < NOSS_JETTY.length; i++) {
    const a = NOSS_JETTY[i - 1]!;
    const b = NOSS_JETTY[i]!;
    slab(kit, a, b, 6, 3.4, 3.4, 0.5, C.timber);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let x = 0; x <= len; x += 5) {
      for (const side of [-1, 1]) {
        const ue = (b[0] - a[0]) / len;
        const un = (b[1] - a[1]) / len;
        kit.box(a[0] + ue * x + un * side * 2.7, -4, a[1] + un * x - ue * side * 2.7, 0.35, 7.0, 0.35, 0, C.timberDark);
      }
    }
  }
  // (A ship alongside for repair would rise and fall with the tide: it belongs with the boats afloat, not here.)
  return mergeByMaterial(vessels, 'noss67-vessels');
}

// ------------------------------------------------------------------ build

export function buildSandquay67(input: Sandquay67Input): Sandquay67 {
  const low = input.detail === 'low';
  const group = new THREE.Group();
  group.name = 'sandquay67';
  const level = yardLevel(input.ground);
  const kit = new Kit();
  yard(kit, level);
  slipways(kit, level, low);
  gangway(kit, level);
  chimney(kit);
  doors(kit);
  hotelDetails(kit);
  quayFurniture(kit, level, low);
  const boats = laidUp(level, kit);
  const hard = apronYard(kit, input.ground); // Gull Britannia (agent afloat2)
  group.add(kit.mesh('sandquay67'), boats, hard);
  const nkit = new Kit();
  const vessels = nossYard(nkit, input.ground, low);
  group.add(nkit.mesh('noss67'), vessels);
  let triangles = 0;
  let meshes = 0;
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    meshes++;
    triangles += m.geometry.getAttribute('position').count / 3;
  });
  return { group, stats: { triangles, meshes } };
}
