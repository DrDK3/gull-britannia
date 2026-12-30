import * as THREE from 'three';
import { DRESS } from '../landmarks67/surfaces'; // Gull Britannia: (fronts)
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../landmarks';
import { VARIANTS_1967 } from '../afloat/fleet1967';
import { PARKED } from '../layout67/carparks'; // Gull Britannia (agent afloat2): the yard's lorry, a boat on her bed
import { hull, Kit as VesselKit } from '../vessels';
import { NOSS_BRIDGE, NOSS_QUAY, berthOf } from '../layout67/nossShore'; // (noss2)
import { buildPlant, lattice } from '../plant'; // Gull Britannia (agent noss): the yard's plant as machines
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
  APRON_WORK,
  YARD_WORK,
  apron,
  LOWER_NOSS_SLIPS,
  NOSS_BERTH,
  NOSS_BRIDGE_LENGTH,
  NOSS_PARAPET,
  bridgeAt,
  NOSS_HULL,
  NOSS_JETTY,
  NOSS_PLANT,
  NOSS_PENS,
  NOSS_RAILS,
  NOSS_SHEDS,
  berthAt,
  berthTop,
  QUAY_LAMPS,
  SANDQUAY_BUILDINGS,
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
 * at Noss the same again (its shore and quay are the ground's: src/render/layout67/nossShore.ts). Built once at load. Visual only: the gull meets what the collision bake reads from this
 * picture (Sandquay lies in the harbour grid; Noss lies outside the fine grids, so it is never solid).
 */

export interface Sandquay67Input {
  /** Ground (m ODN) at (e, n), as the picture draws it. */
  ground: (e: number, n: number) => number;
  /** Gull Britannia: (noss2) the ground's drawn surface, triangles and all, for rails laid on it (else `ground`). */
  drawn?: (e: number, n: number) => number;
  detail?: 'high' | 'low';
  /** Gull Britannia: (fronts) the near level's kit (../landmarks67/close.ts). */
  close?: Kit;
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

/** Whether (e, n) is inside a ring (even-odd). */
function insideRing(r: readonly Pt[], e: number, n: number): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ei, ni] = r[i]!;
    const [ej, nj] = r[j]!;
    if (ni > n !== nj > n && e < ((ej - ei) * (n - ni)) / (nj - ni) + ei) inside = !inside;
  }
  return inside;
}

/** A square beam w thick from a to b (scene space). */
function beam(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, w: number, hex: number): void {
  const d = b.clone().sub(a);
  const m = new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1));
  kit.add(new THREE.BoxGeometry(w, d.length(), w), m, hex);
}

/**
 * A lattice jib from foot to head (scene space), `w` m wide across `side` (a unit vector). Gull Britannia (agent
 * noss): four chords and Warren bracing in every face, from the plant's kit (src/render/plant/), drawing only as before
 * (the kit given is the yard's fine work): the solid shapes and posts of Sandquay's cranes are unchanged.
 */
function jib(kit: Kit, foot: THREE.Vector3, head: THREE.Vector3, side: THREE.Vector3, w: number, hex: number): void {
  lattice({ near: kit, fine: kit, low: false }, foot, head, w, w * 0.85, w * 0.45, w * 0.4, hex, { side, bay: 1.4, chord: 0.055, brace: 0.028 });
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
/**
 * Gull Britannia: (craft) a fleet type's model without her drawing-only fittings (src/render/vessels.ts Kit.fine: each
 * mesh's vertices after its userData.solidCount): the boats here are baked, and so are placed and drawn as they were.
 */
function solidOnly(root: THREE.Object3D): THREE.Object3D {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    const n = mesh.userData?.solidCount as number | undefined;
    if (!mesh.isMesh || n === undefined || mesh.geometry.index) return;
    const g = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(mesh.geometry.attributes)) {
      const b = a as THREE.BufferAttribute;
      g.setAttribute(k, new THREE.BufferAttribute(b.array.slice(0, n * b.itemSize), b.itemSize, b.normalized));
    }
    mesh.geometry.dispose();
    mesh.geometry = g;
    delete mesh.userData.solidCount;
  });
  return root;
}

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
      // The winch at the head of the slip, under a little hood (where a shed is not: look4).
      const [we, wn] = sq(sl.s, sl.c0 - 3);
      if (!SANDQUAY_BUILDINGS.some((b) => insideRing(b.r, we, wn))) {
        kit.box(we, h0, wn, 1.4, 1.1, 1.0, SQ_OUT_DEG, 0x2f3533);
        kit.box(we, h0 + 1.1, wn, 1.6, 0.12, 1.2, SQ_OUT_DEG, 0x4a4f4c);
      }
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
function doors(kit: Kit, fine: Kit): void {
  for (const b of SANDQUAY_BUILDINGS) {
    const [p0, p1, p2, p3] = b.r as [number, number][];
    void p3;
    if (b.id === 'pink-shed' || b.id === 'yellow-shed') {
      // The gable end out towards the river: the ring's edge p1 → p2 is at c1 (sqRect's order: s0c0, s1c0, s1c1, s0c1).
      const mid: Pt = [(p2![0] + b.r[3]![0]) / 2, (p2![1] + b.r[3]![1]) / 2];
      const w = Math.hypot(p2![0] - b.r[3]![0], p2![1] - b.r[3]![1]);
      const o: Pt = [Math.sin((SQ_OUT_DEG * Math.PI) / 180) * 0.12, Math.cos((SQ_OUT_DEG * Math.PI) / 180) * 0.12];
      // look4 (V-20): the doors stand open on a dark shed, their leaves swung out (drawing only, in `fine`).
      const dh = (b.e ?? b.t) - b.b - 0.6;
      const dw = w * 0.5;
      kit.box(mid[0] + o[0], b.b, mid[1] + o[1], dw, dh, 0.14, SQ_ALONG_DEG, 0x1d1b19);
      const along = (SQ_ALONG_DEG * Math.PI) / 180;
      for (const side of [-1, 1]) {
        // Hinged at the opening's edge, swung out 25 degrees off the wall (they stay on the quay and inside the gable's width).
        const he = mid[0] + Math.sin(along) * side * (dw / 2) + o[0];
        const hn = mid[1] + Math.cos(along) * side * (dw / 2) + o[1];
        const lw = dw / 2;
        const out = (SQ_OUT_DEG * Math.PI) / 180;
        const D25 = (25 * Math.PI) / 180;
        const de = Math.cos(D25) * side * Math.sin(along) + Math.sin(D25) * Math.sin(out);
        const dn = Math.cos(D25) * side * Math.cos(along) + Math.sin(D25) * Math.cos(out);
        const turn = (Math.atan2(de, dn) * 180) / Math.PI;
        const ce = he + de * (lw / 2);
        const cn = hn + dn * (lw / 2);
        fine.box(ce, b.b + 0.05, cn, 0.08, dh - 0.05, lw, turn, b.id === 'pink-shed' ? C.door : C.doorRed);
      }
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
    kit.surface = DRESS.coping; // Gull Britannia: (leads) in lengths, jointed and stained
    kit.box((a[0] + b[0]) / 2, h.wingTop - 0.05, (a[1] + b[1]) / 2, 0.35, 0.45, len + 0.35, bearing, C.cream);
    kit.surface = 0;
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
    const root = solidOnly(yachts[b.variant % yachts.length]!.make());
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
  const root = solidOnly(VARIANTS_1967.find((v) => v.id === id)!.make());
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
function apronYard(kit: Kit, ground: (e: number, n: number) => number, more: { root: THREE.Object3D; m: THREE.Matrix4 }[] = []): THREE.Group {
  const items: { root: THREE.Object3D; m: THREE.Matrix4 }[] = [...more]; // look4: the yard at work's boats merged here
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

/**
 * The yard at work (plan.ts APRON_WORK, YARD_WORK; agent look4, V-20): on the apron a boat under repair with staging,
 * planking and timber, a mobile crane over a yacht on her cradle, a dinghy on trestles; in the north yard a derrick,
 * drums and timber. Solid after a bake, the same on both presets; jibs, wires, guys and door leaves are drawn in `fine`
 * (drawing only), and the masts are posts (HARD_POSTS).
 */
function yardAtWork(kit: Kit, fine: Kit, level: (s: number) => number, ground: (e: number, n: number) => number): { root: THREE.Object3D; m: THREE.Matrix4 }[] {
  const items: { root: THREE.Object3D; m: THREE.Matrix4 }[] = [];
  const along = APRON.bearingDeg;
  const rad = (d: number) => (d * Math.PI) / 180;
  /** A point off (e, n): f m along bearing b and x m to its right. */
  const off = (e: number, n: number, b: number, f: number, x: number): [number, number] => [e + Math.sin(rad(b)) * f + Math.cos(rad(b)) * x, n + Math.cos(rad(b)) * f - Math.sin(rad(b)) * x];
  /** A boat's half beam at her model's scale (m). */
  const halfBeam = (id: string, length: number) => {
    const box = new THREE.Box3().setFromObject(solidOnly(VARIANTS_1967.find((v) => v.id === id)!.make()));
    return ((box.max.x - box.min.x) / 2) * (length / 10);
  };
  /** A trestle: two legs and a bar, across bearing b. */
  const trestle = (e: number, n: number, g: number, b: number, h: number, w: number) => {
    for (const x of [-w / 2, w / 2]) {
      const [le, ln] = off(e, n, b, 0, x);
      kit.box(le, g, ln, 0.09, h, 0.09, b, C.timber);
    }
    kit.box(e, g + h - 0.1, n, w + 0.2, 0.1, 0.12, b + 90, C.timber);
  };

  // A working boat under repair: on keel blocks, shored, staging along both sides.
  {
    const r = APRON_WORK.repair;
    const [e, n] = apron(r.u, r.v);
    const g = ground(e, n);
    const bd = along + r.turn;
    const lift = 0.6;
    items.push(boatAt(r.type, r.length, e, n, g, bd, lift));
    const hb = halfBeam(r.type, r.length);
    for (const f of [-0.32, 0, 0.3]) {
      const [be, bn] = off(e, n, bd, f * r.length, 0);
      kit.box(be, g, bn, 0.5, lift, 0.6, bd, C.timberDark);
    }
    for (const side of [-1, 1]) {
      for (const f of [-0.2, 0.15]) {
        // A shore from the ground to her bilge.
        const [fe, fn] = off(e, n, bd, f * r.length, side * (hb + 0.9));
        const [te, tn] = off(e, n, bd, f * r.length, side * (hb * 0.85));
        beam(kit, V3(fe, g, fn), V3(te, g + lift + 0.9, tn), 0.14, C.timber);
      }
      // The staging: trestles and two planks, a man's height below her sheer.
      const x = side * (hb + 0.75);
      for (const f of [-0.3, 0.05, 0.32]) {
        const [te, tn] = off(e, n, bd, f * r.length, x);
        trestle(te, tn, g, bd, 1.45, 0.7);
      }
      const [pe, pn] = off(e, n, bd, 0.01 * r.length, x);
      kit.box(pe, g + 1.45, pn, 0.55, 0.06, 0.7 * r.length, bd, 0x9c8a6a);
    }
    // A ladder up to her, against the staging (drawing only).
    const [le, ln] = off(e, n, bd, -0.1 * r.length, hb + 1.5);
    const [lt, lu] = off(e, n, bd, -0.1 * r.length, hb + 1.05);
    beam(fine, V3(le, g, ln), V3(lt, g + 1.5, lu), 0.08, C.timber);
  }
  // (sandquay-o49, D48) Sawn planking stacked on bearers, five boards to a layer, each layer a little askew: a yacht
  // yard's stock for a wooden boat's repair (it was steel plate, a shipyard's, which went to Noss in 1958).
  {
    const p = APRON_WORK.planking;
    const [e, n] = apron(p.u, p.v);
    const g = ground(e, n);
    for (const du of [-0.8, 0.8]) {
      const [be, bn] = apron(p.u + du, p.v);
      kit.box(be, g, bn, 1.5, 0.12, 0.15, along + 90, C.timberDark);
    }
    for (let i = 0; i < p.count; i++) {
      for (let j = 0; j < 5; j++) {
        const [pe, pn] = apron(p.u + Math.sin(i * 2.1) * 0.08, p.v + (j - 2) * 0.245 + Math.cos(i * 1.7) * 0.05);
        kit.box(pe, g + 0.12 + i * 0.045, pn, 0.23, 0.04, 2.4, along + Math.sin(i * 1.3 + j) * 1.5, [0xa38660, 0x9a7d58, 0xb09370, 0x8f7250][(i + j) % 4]!);
      }
    }
  }
  // Timber baulks on bearers.
  {
    const t = APRON_WORK.baulks;
    const [e, n] = apron(t.u, t.v);
    const g = ground(e, n);
    for (const du of [-1.8, 0, 1.8]) {
      const [be, bn] = apron(t.u + du, t.v);
      kit.box(be, g, bn, 1.7, 0.15, 0.15, along + 90, C.timberDark);
    }
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4 - row; i++) {
        const [be, bn] = apron(t.u + row * 0.2, t.v + (i - (3 - row) / 2) * 0.36);
        kit.box(be, g + 0.15 + row * 0.3, bn, 0.33, 0.3, t.length - row * 0.4, along, row % 2 ? 0x8f7250 : 0xa38660);
      }
    }
  }
  // A yacht on her cradle, waiting for the crane.
  {
    const b = APRON_WORK.waiting;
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
      HARD_POSTS.push({ e: e - Math.sin(rad(bd)) * v.top.z * k, n: n - Math.cos(rad(bd)) * v.top.z * k, h0: foot, h1: foot + v.top.y * k, r: 0.1 });
    }
    for (const f of [-0.28, 0.22]) {
      const [ce, cn] = off(e, n, bd, f * b.length, 0);
      kit.box(ce, g, cn, 2.6 * k * 1.2, 0.3, 0.3, bd + 90, C.cradle);
      kit.box(ce, g + 0.3, cn, 0.35, lift, 0.45, bd, C.timberDark);
      for (const side of [-1, 1]) {
        const [le, ln] = off(ce, cn, bd, 0, side * 1.3 * k);
        kit.box(le, g, ln, 0.12, lift + 1.25 * k, 0.12, bd, C.cradle);
      }
    }
    // Slings ready under her, their eyes on the ground (drawing only).
    for (const f of [-0.2, 0.18]) {
      const [se, sn] = off(e, n, bd, f * b.length, 1.6 * k);
      fine.box(se, g, sn, 1.2, 0.05, 0.12, bd + 90, 0x2a2a28);
    }
  }
  // A mobile crane: chassis, cab and house solid; her jib, fall and hook drawing only.
  {
    const c = APRON_WORK.crane;
    const [e, n] = apron(c.u, c.v);
    const g = ground(e, n);
    const bd = along + 180; // her cab towards the far end of the apron, her jib back over the yard
    const yellow = 0xb8922c;
    for (const f of [-2.6, -1.4, 1.6, 2.8]) {
      for (const side of [-1, 1]) {
        const [we, wn] = off(e, n, bd, f, side * 1.05);
        kit.add(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 10), new THREE.Matrix4().compose(V3(we, g + 0.48, wn), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -rad(bd), Math.PI / 2, 'YXZ')), new THREE.Vector3(1, 1, 1)), 0x1e1e1c);
      }
    }
    kit.box(e, g + 0.55, n, 2.3, 0.6, 7.6, bd, yellow);
    const [ce, cn] = off(e, n, bd, 3.0, 0);
    kit.box(ce, g + 1.15, cn, 2.2, 1.4, 1.5, bd, yellow);
    kit.box(ce, g + 1.75, cn, 2.25, 0.55, 1.2, bd, 0x2e3a40); // the cab's glass
    const [he, hn] = off(e, n, bd, -1.4, 0);
    kit.box(he, g + 1.15, hn, 2.3, 1.7, 3.2, bd, yellow);
    kit.box(he, g + 2.85, hn, 2.4, 0.12, 3.4, bd, 0x5a4a20);
    // The jib from the house's front, back over the yard (along u, towards the waiting yacht).
    const [fe, fn] = off(e, n, bd, 0.2, 0);
    const foot = V3(fe, g + 2.4, fn);
    const reach = c.jib * Math.cos(rad(c.rise));
    const [je, jn] = off(fe, fn, bd, -reach, 0);
    const head = V3(je, g + 2.4 + c.jib * Math.sin(rad(c.rise)), jn);
    const [sx, sz] = off(0, 0, bd, 0, 1);
    const side = V3(sx, 0, sz).normalize();
    jib(fine, foot, head, side, 0.6, yellow);
    // The fall: a wire to a hook block, hanging well clear of the yacht's mast.
    const block = head.clone().setY(g + 4.2);
    beam(fine, head, block, 0.04, 0x2a2a28);
    fine.add(new THREE.BoxGeometry(0.35, 0.5, 0.25), new THREE.Matrix4().makeTranslation(block.x, block.y - 0.25, block.z), 0x9a2a1e);
    // Her pendants, from the house's back to the jib's head.
    const [ae, an] = off(e, n, bd, -2.8, 0);
    beam(fine, V3(ae, g + 3.0, an), head, 0.04, 0x2a2a28);
  }
  // A hand cart, its handles down, a coil of rope in it.
  {
    const t = APRON_WORK.cart;
    const [e, n] = apron(t.u, t.v);
    const g = ground(e, n);
    const bd = along + 70;
    for (const side of [-1, 1]) {
      const [we, wn] = off(e, n, bd, 0.3, side * 0.62);
      kit.add(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 10), new THREE.Matrix4().compose(V3(we, g + 0.36, wn), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -rad(bd), Math.PI / 2, 'YXZ')), new THREE.Vector3(1, 1, 1)), C.timberDark);
    }
    kit.box(e, g + 0.45, n, 1.1, 0.3, 1.3, bd, 0x6e5a3a);
    for (const side of [-1, 1]) {
      const [he, hn] = off(e, n, bd, -1.0, side * 0.45);
      const [ke, kn] = off(e, n, bd, -0.4, side * 0.45);
      beam(kit, V3(ke, g + 0.55, kn), V3(he, g + 0.05, hn), 0.07, C.timberDark);
    }
    const [re, rn] = off(e, n, bd, 0.2, 0);
    kit.add(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 12), new THREE.Matrix4().makeTranslation(re, g + 0.86, -rn), 0xb9a57a);
  }
  // A dinghy the right way up on trestles, being painted.
  {
    const t = APRON_WORK.trestles;
    const [e, n] = apron(t.u, t.v);
    const g = ground(e, n);
    for (const du of [-0.9, 0.9]) {
      const [te, tn] = apron(t.u + du, t.v);
      trestle(te, tn, g, along, 0.75, 1.1);
    }
    // Her hull in the yard's own kit (a box drawn in to a stem; the fleet's model costs 800 triangles a pass), white,
    // her gunwale varnished.
    const hullGeo = (w: number, h: number, l: number) => {
      const geo = new THREE.BoxGeometry(w, h, l);
      const pos = geo.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i);
        const y = pos.getY(i);
        if (z < 0) pos.setX(i, pos.getX(i) * (y > 0 ? 0.08 : 0.04)); // the stem
        if (y < 0) pos.setX(i, pos.getX(i) * 0.55); // her bilges drawn in
      }
      return geo;
    };
    const m = new THREE.Matrix4().compose(V3(e, g + 0.75 + 0.27, n), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -rad(along + 4)), new THREE.Vector3(1, 1, 1));
    kit.add(hullGeo(1.45, 0.55, 3.5), m, 0xe8e4d8);
    kit.add(hullGeo(1.5, 0.06, 3.55), new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(0, 0.3, 0)), 0x8a5a32);
    const [pe, pn] = apron(t.u + 1.6, t.v + 0.9);
    kit.add(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 8), new THREE.Matrix4().makeTranslation(pe, g + 0.09, -pn), 0x2f4f6f);
  }
  // The north yard: a derrick by the engine house, its mast a post.
  {
    const d = YARD_WORK.derrick;
    const [e, n] = sq(d.s, d.c);
    const g = level(d.s);
    kit.box(e, g, n, 1.6, 0.5, 1.6, SQ_ALONG_DEG, C.concrete);
    fine.add(new THREE.CylinderGeometry(0.14, 0.2, d.mast, 8), new THREE.Matrix4().makeTranslation(e, g + 0.5 + d.mast / 2, -n), 0x3d4448);
    HARD_POSTS.push({ e, n, h0: g + 0.5, h1: g + 0.5 + d.mast, r: 0.2 });
    const [te, tn] = sq(d.toward[0], d.toward[1]);
    const len = Math.hypot(te - e, tn - n);
    const ue = (te - e) / len;
    const un = (tn - n) / len;
    const foot = V3(e + ue * 0.3, g + 1.4, n + un * 0.3);
    const reach = d.jib * Math.cos(rad(d.rise));
    const head = V3(e + ue * reach, g + 1.4 + d.jib * Math.sin(rad(d.rise)), n + un * reach);
    jib(fine, foot, head, new THREE.Vector3(un, 0, ue).normalize(), 0.5, 0x3d4448);
    const top = V3(e, g + 0.5 + d.mast, n);
    beam(fine, top, head, 0.04, 0x2a2a28);
    beam(fine, head, head.clone().setY(g + 5.5), 0.04, 0x2a2a28);
    fine.add(new THREE.BoxGeometry(0.3, 0.45, 0.25), new THREE.Matrix4().makeTranslation(head.x, g + 5.3, head.z), 0x9a2a1e);
    // Two guys back to the yard (the others run to the engine house's wall).
    for (const [gs, gc] of [[108.5, 14], [100.8, 21.6]] as const) {
      const [ge, gn] = sq(gs, gc);
      beam(fine, top, V3(ge, level(gs) + 0.2, gn), 0.035, 0x2a2a28);
      kit.box(ge, level(gs), gn, 0.5, 0.25, 0.5, SQ_ALONG_DEG, C.concrete);
    }
    // The winch beside the derrick's foot.
    const [we, wn] = sq(d.s - 1.9, d.c + 1.3);
    kit.box(we, g, wn, 1.3, 1.0, 1.0, SQ_ALONG_DEG, 0x2f3533);
  }
  YARD_WORK.drums.forEach(([s, c], i) => {
    const [e, n] = sq(s, c);
    kit.add(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 10), new THREE.Matrix4().makeTranslation(e, level(s) + 0.44, -n), [0x232323, C.rust, 0x34506b, 0x4a4f2e][i % 4]!);
  });
  {
    const t = YARD_WORK.timber;
    const g = level(t.s);
    for (const c of [t.c0 + 0.8, (t.c0 + t.c1) / 2, t.c1 - 0.8]) {
      const [be, bn] = sq(t.s, c);
      kit.box(be, g, bn, 1.3, 0.15, 0.15, SQ_ALONG_DEG, C.timberDark);
    }
    const [e, n] = sq(t.s, (t.c0 + t.c1) / 2);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 3; i++) {
        const [be, bn] = [e + Math.sin(rad(SQ_ALONG_DEG)) * (i - 1) * 0.34, n + Math.cos(rad(SQ_ALONG_DEG)) * (i - 1) * 0.34];
        kit.box(be, g + 0.15 + row * 0.26, bn, 0.3, 0.26, t.c1 - t.c0 - row * 0.5, SQ_OUT_DEG, row % 2 ? 0x8f7250 : 0xa38660);
      }
    }
  }
  return items;
}

// ------------------------------------------------------------------ Noss

const NC = {
  doors: 0x3a4240,
  doorFrame: 0x2b2e2d,
  roofLight: 0xaab3b2,
  corrugation: 0x000000,
  quay: 0x77706a,
  coping: 0x9a948a,
  fender: 0x3e3226,
  ways: 0x4f4334,
  groundway: 0x8a867c,
  groundwayDamp: 0x66645a,
  groundwayWeed: 0x3a3a2a,
  waysWet: 0x2c2820,
  block: 0x5b4a38,
  staging: 0x7d6a52,
  plank: 0x9a8566,
  sash: 0xb9b5a6,
  pane: 0x26313c,
  bar: 0x4a4f4e,
  stone: 0x7a756a,
  cope: 0x8f897c,
  track: 0x7c7468,
};

/** A darker tone of a colour (k < 1). */
function shade(hex: number, k: number): number {
  const c = (sh: number) => Math.max(0, Math.min(255, Math.round(((hex >> sh) & 255) * k)));
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

/**
 * A shed of corrugated sheeting: walls down to the lowest ground under it, a ridged roof with roof lights, the
 * corrugations as shadowed ribs, a band of shop windows under the eaves of the long ones, and tall sliding doors under a
 * lintel in the gable its plan names (`doors`). (noss2) Or of brick with sash windows, or of tarred boards (`build`).
 * Solid as baked (the walls and the roof); the ribs, lights, windows and door frames are a hand proud.
 */
function gabled(kit: Kit, fine: Kit, s: (typeof NOSS_SHEDS)[number], ground: (e: number, n: number) => number): void {
  const t = (s.bearing * Math.PI) / 180;
  const ue = Math.sin(t);
  const un = Math.cos(t);
  const at = (a: number, c: number): Pt => [s.at[0] + ue * a + un * c, s.at[1] + un * a - ue * c];
  let lo = s.base;
  for (const [a, c] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) {
    const p = at(a * s.len, c * s.wid);
    lo = Math.min(lo, ground(p[0], p[1]) - 0.3);
  }
  const sheet = !s.build;
  const wallsOf = kit.dressed ? (s.build === 'brick' ? DRESS.brick : s.build === 'boards' ? DRESS.boards : DRESS.sheet) : 0;
  kit.surface = wallsOf;
  kit.box(s.at[0], lo, s.at[1], s.wid, s.eaves - lo, s.len, s.bearing, s.walls);
  kit.surface = kit.dressed && sheet ? DRESS.sheet : 0;
  const rise = s.ridge - s.eaves;
  const half = s.wid / 2 + 0.4;
  const slope = Math.hypot(half, rise);
  const ang = Math.atan2(rise, half);
  for (const side of [-1, 1]) {
    const [ce, cn] = at(0, (side * half) / 2);
    const m = new THREE.Matrix4().compose(V3(ce, s.eaves + rise / 2, cn), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -t, -side * ang, 'YXZ')), new THREE.Vector3(1, 1, 1));
    kit.add(new THREE.BoxGeometry(slope, 0.15, s.len + 0.6), m, s.roof);
    // Roof lights: a pale band of glazed sheets along each slope, a third of the way up.
    if (s.len > 20 && sheet) {
      const [le, ln] = at(0, (side * half) * 0.62);
      const lm = new THREE.Matrix4().compose(V3(le, s.eaves + rise * 0.38 + 0.1, ln), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -t, -side * ang, 'YXZ')), new THREE.Vector3(1, 1, 1));
      fine.add(new THREE.BoxGeometry(slope * 0.22, 0.04, s.len - 4), lm, NC.roofLight);
    }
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
  kit.surface = wallsOf;
  put(kit, gab, s.walls);
  kit.surface = 0;
  // Sash windows in a brick building: every 2.8 m along both sides, on each floor, with a stone sill.
  if (s.build === 'brick') {
    const floors = s.floors ?? 1;
    const rise = (s.eaves - s.base) / floors;
    for (let f = 0; f < floors; f++) {
      const sill = s.base + f * rise + 1.0;
      const k = Math.floor((s.len - 1.6) / 2.8);
      for (let i = 0; i < k; i++) {
        const a = (i - (k - 1) / 2) * 2.8;
        for (const side of [-1, 1]) {
          const p = at(a, side * (s.wid / 2 + 0.03));
          if (sill < ground(p[0], p[1]) + 0.4) continue; // the hill is over it
          fine.box(p[0], sill, p[1], 0.05, 1.5, 1.05, s.bearing, NC.sash);
          fine.box(p[0], sill + 0.05, p[1], 0.07, 1.4, 0.95, s.bearing, NC.pane);
          fine.box(p[0], sill + 0.72, p[1], 0.09, 0.06, 0.95, s.bearing, NC.sash);
          fine.box(p[0], sill + 0.05, p[1], 0.09, 1.4, 0.05, s.bearing, NC.sash);
          fine.box(p[0], sill - 0.12, p[1], 0.16, 0.12, 1.25, s.bearing, NC.coping);
        }
      }
    }
  }
  // Shop windows: a band of panes under the eaves of a long shed, in iron bars.
  if (sheet && s.len > 25) {
    const high = Math.min(1.7, (s.eaves - s.base) * 0.3);
    for (let a = -s.len / 2 + 3; a <= s.len / 2 - 3; a += 4.5) {
      for (const side of [-1, 1]) {
        const p = at(a, side * (s.wid / 2 + 0.03));
        const foot = s.eaves - 0.7 - high;
        if (foot < ground(p[0], p[1]) + 1) continue;
        fine.box(p[0], foot, p[1], 0.06, high, 3.0, s.bearing, NC.pane);
        for (const m of [-1.5, -0.75, 0, 0.75, 1.5]) {
          const q = at(a + m, side * (s.wid / 2 + 0.05));
          fine.box(q[0], foot, q[1], 0.06, high, 0.07, s.bearing, NC.bar);
        }
      }
    }
  }
  // Corrugations: shadowed ribs every 1.2 m along the long walls (every 2.4 m on the lower preset's far sheds).
  const rib = shade(s.walls, 0.72);
  // Gull Britannia: (fronts) and not where the sheet has its own (landmarks67/surfaces.ts).
  if (!kit.dressed && sheet) for (let a = -s.len / 2 + 0.8; a < s.len / 2 - 0.4; a += 1.2) {
    for (const side of [-1, 1]) {
      const p = at(a, side * (s.wid / 2 + 0.02));
      fine.box(p[0], lo, p[1], 0.04, s.eaves - lo, 0.22, s.bearing + 90, rib);
    }
  }
  // The doors' gable: tall sliding doors under a lintel and their runner.
  if (s.doors) {
    const end = s.doors * (s.len / 2);
    const g = at(end + s.doors * 0.05, 0);
    const foot = Math.max(s.base, ground(...at(end + s.doors * 0.6, 0)));
    const dw = Math.min(s.wid - 3, s.wid > 20 ? 14 : 9);
    const dh = Math.min(s.eaves - foot - 0.9, s.wid > 20 ? 9 : 6);
    kit.box(g[0], foot, g[1], dw, dh, 0.12, s.bearing, NC.doors);
    for (const c of [-dw / 2, 0, dw / 2]) {
      const p = at(end + s.doors * 0.12, c);
      fine.box(p[0], foot, p[1], 0.25, dh, 0.1, s.bearing, NC.doorFrame);
    }
    const lt = at(end + s.doors * 0.12, 0);
    fine.box(lt[0], foot + dh, lt[1], dw + 0.8, 0.35, 0.14, s.bearing, NC.doorFrame);
    // The runner rail above, carried past the opening as far as the wall goes.
    fine.box(lt[0], foot + dh + 0.45, lt[1], Math.min(dw * 2, s.wid - 0.6), 0.12, 0.12, s.bearing, NC.doorFrame);
  }
}

/** A polyline (e, n) resampled to points no more than `step` m apart. */
function along2(line: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!;
    const b = line[i]!;
    const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 0; j < k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  }
  out.push(line[line.length - 1]!);
  return out;
}

/**
 * What the yard's quay has that a town's has not: timber fenders down its face every 4 m, clear of the ladders. The wall,
 * its coping, bollards, rings and ladders are the quays' own (src/render/quays.ts), as is the ground behind it.
 */
function nossFenders(fine: Kit): void {
  const { line, top } = NOSS_QUAY;
  let s = 0;
  for (let k = 1; k < line.length; k++) {
    const [ae, an] = line[k - 1]!;
    const [be, bn] = line[k]!;
    const len = Math.hypot(be - ae, bn - an);
    const ue = (be - ae) / len;
    const un = (bn - an) / len;
    for (let x = Math.ceil(s / 4) * 4; x < s + len; x += 4) {
      const d = x - s;
      if (Math.abs(((x - 20) % 48 + 48) % 48) < 1) continue;
      fine.box(ae + ue * d + un * 0.2, -1.2, an + un * d - ue * 0.2, 0.3, top + 1.1, 0.3, (Math.atan2(ue, un) * 180) / Math.PI, NC.fender);
    }
    s += len;
  }
}

/** The open bays beside the bank's shop: brick walls, with timber in one and plate in the next (solid). */
function nossPens(kit: Kit, ground: (e: number, n: number) => number): void {
  const P = NOSS_PENS;
  const t = (P.bearing * Math.PI) / 180;
  const at = (a: number, c: number): Pt => [P.at[0] + Math.sin(t) * a + Math.cos(t) * c, P.at[1] + Math.cos(t) * a - Math.sin(t) * c];
  const long = P.bays * P.bay;
  const wall = (a: number, c: number, along: number, across: number) => {
    const p = at(a, c);
    let lo = Infinity;
    for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) lo = Math.min(lo, ground(...at(a + x * along, c + y * across)));
    kit.surface = kit.dressed ? DRESS.brick : 0;
    kit.box(p[0], lo - 0.4, p[1], across, P.base + P.high - lo + 0.4, along, P.bearing, 0x7d5344);
    kit.surface = 0;
  };
  for (let i = 0; i <= P.bays; i++) wall((i - P.bays / 2) * P.bay, 0, 0.35, P.deep);
  wall(0, -P.deep / 2, long + 0.35, 0.35);
  for (let i = 0; i < P.bays; i++) {
    const a = (i + 0.5 - P.bays / 2) * P.bay;
    for (const c of i % 2 ? [-5.2, -2.6] : [-5, -1.4]) {
      const p = at(a, c);
      const g = ground(p[0], p[1]);
      if (i % 2) kit.box(p[0], g - 0.2, p[1], 2.1, 0.5 + 0.2 * i, 3.4, P.bearing, C.rust);
      else for (let row = 0; row < 4; row++) kit.box(p[0], g - 0.1 + row * 0.32, p[1], 3.0 - row * 0.15, 0.28, 3.8 - row * 0.3, P.bearing, row % 2 ? 0x8f7250 : 0xa38660);
    }
  }
}

/** The slips at Lower Noss: two timber ways each on a strip of concrete laid down the foreshore (drawing only). */
function lowerNossSlips(fine: Kit, ground: (e: number, n: number) => number): void {
  for (const { from, to } of LOWER_NOSS_SLIPS) {
    const pts = along2([from, to], 4);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      const ha = ground(a[0], a[1]) + 0.18;
      const hb = ground(b[0], b[1]) + 0.18;
      slab(fine, a, b, 2.4, ha, hb, 0.4, NC.groundway);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const re = (b[1] - a[1]) / l;
      const rn = -(b[0] - a[0]) / l;
      for (const c of [-0.7, 0.7]) slab(fine, [a[0] + re * c, a[1] + rn * c], [b[0] + re * c, b[1] + rn * c], 0.28, ha + 0.16, hb + 0.16, 0.18, NC.ways);
    }
  }
}

/** Rails on sleepers along a polyline (drawing only): `gauge` m between the two rails. */
function rails(fine: Kit, line: readonly Pt[], gauge: number, ground: (e: number, n: number) => number, level?: number, skip?: (e: number, n: number) => boolean): void {
  const pts = along2(line, 3);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const de = b[0] - a[0];
    const dn = b[1] - a[1];
    const l = Math.hypot(de, dn);
    const bearing = (Math.atan2(de, dn) * 180) / Math.PI;
    const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (skip?.(m[0], m[1])) continue;
    // (noss2) Pitched with the ground, and lifted where it rises between: laid level, the rails sank in it by turns.
    const [ha, hb] = level === undefined ? [ground(a[0], a[1]), ground(b[0], b[1])] : [level, level];
    const over = level === undefined ? Math.max(0, ground(m[0], m[1]) - (ha + hb) / 2) : 0;
    for (const sgn of [-1, 1]) {
      const re = (dn / l) * (sgn * gauge) / 2;
      const rn = (-de / l) * (sgn * gauge) / 2;
      slab(fine, [a[0] + re, a[1] + rn], [b[0] + re, b[1] + rn], 0.09, ha + over + 0.15, hb + over + 0.15, 0.2, C.rail);
    }
    if (gauge < 3) fine.box(m[0], (ha + hb) / 2 + over - 0.02, m[1], gauge + 0.9, 0.08, 0.6, bearing, 0x3a332c);
  }
}

/**
 * The berth's concrete is damp below the first level (m ODN: a spring tide's reach, over the highest water any file plays
 * at) and under weed and silt below the second, which is the quay walls' own weed line (src/render/quays.ts).
 */
const BERTH_DAMP_ODN = 2.6;
const BERTH_WEED_ODN = 2.0;

/**
 * The building berth: a concrete groundway with two timber ways down it to the quay's edge and on into the river, keel
 * blocks, a hull in red lead on them with shores along her bilges, and staging round her of timber uprights and
 * planks at three levels; beside her a plate rack, a timber stack, a hand winch and a capstan.
 */
function nossBerth(kit: Kit, fine: Kit, vessels: { root: THREE.Object3D; m: THREE.Matrix4 }[], ground: (e: number, n: number) => number, low: boolean): void {
  const B = NOSS_BERTH;
  const t = (B.bearing * Math.PI) / 180;
  const ue = Math.sin(t);
  const un = Math.cos(t);
  const P = (s: number, c: number, h: number) => {
    const [e, n] = berthAt(s, c);
    return V3(e, h, n);
  };
  // Below high water the concrete is damp, then under weed and silt, as the quay walls are at the same levels.
  const dry = { ground: new Tris(), ways: new Tris() };
  const damp = { ground: new Tris(), ways: new Tris() };
  const weedy = { ground: new Tris(), ways: new Tris() };
  const step = 2;
  for (let s = 0; s < B.toe - 1e-6; s += step) {
    const s1 = Math.min(B.toe, s + step);
    const h0 = berthTop(s);
    const h1 = berthTop(s1);
    const w = B.width / 2;
    const level = (h0 + h1) / 2;
    const { ground: ground2, ways } = level > BERTH_DAMP_ODN ? dry : level > BERTH_WEED_ODN ? damp : weedy;
    ground2.quad(P(s, -w, h0 - 0.12), P(s1, -w, h1 - 0.12), P(s1, w, h1 - 0.12), P(s, w, h0 - 0.12));
    // Its sides down to the ground or the mud.
    for (const c of [-w, w]) {
      const g0 = Math.min(h0 - 0.12, ground(...berthAt(s, c)) - 0.2);
      const g1 = Math.min(h1 - 0.12, ground(...berthAt(s1, c)) - 0.2);
      ground2.quad(P(s, c, h0 - 0.12), P(s, c, g0 - 0.5), P(s1, c, g1 - 0.5), P(s1, c, h1 - 0.12));
    }
    for (const c of [-2.2, 2.2]) {
      ways.quad(P(s, c - 0.45, h0 + 0.2), P(s1, c - 0.45, h1 + 0.2), P(s1, c + 0.45, h1 + 0.2), P(s, c + 0.45, h0 + 0.2));
      ways.quad(P(s, c - 0.45, h0 + 0.2), P(s, c - 0.45, h0 - 0.12), P(s1, c - 0.45, h1 - 0.12), P(s1, c - 0.45, h1 + 0.2));
      ways.quad(P(s, c + 0.45, h0 - 0.12), P(s, c + 0.45, h0 + 0.2), P(s1, c + 0.45, h1 + 0.2), P(s1, c + 0.45, h1 - 0.12));
    }
  }
  put(kit, dry.ground, NC.groundway);
  put(kit, dry.ways, NC.ways);
  put(kit, damp.ground, NC.groundwayDamp);
  put(kit, damp.ways, NC.waysWet);
  put(kit, weedy.ground, NC.groundwayWeed);
  put(kit, weedy.ways, NC.waysWet);
  const H = NOSS_HULL;
  const bearing = B.bearing;
  // Keel blocks every 1.5 m under her (every 3 m on the lower preset).
  for (let s = H.from + 1; s < H.from + H.length - 1; s += low ? 3 : 1.5) {
    const [e, n] = berthAt(s, 0);
    kit.box(e, berthTop(s) - 0.1, n, 1.2, H.blocks + 0.1, 0.5, bearing, NC.block);
  }
  // The hull: plated, all in red lead; bow up the berth, on the blocks.
  const k = new VesselKit();
  hull(k, { length: H.length, beam: H.beam, freeboard: H.depth, draft: 2.6, sheerBow: 1.4, sheerStern: 0.8, stemRake: 1.4, entry: 0.34, transom: 0.6, transomRake: -0.6, colours: { bottom: C.redLead, boot: C.redLead, topsides: 0x8a3d28, deck: 0x6b5a48 }, stations: 24, sections: 10 });
  const root = k.build('noss-hull');
  const mid = H.from + H.length / 2;
  const pitch = Math.atan2(1, 40);
  const [me, mn] = berthAt(mid, 0);
  const keel = berthTop(mid) + H.blocks;
  const m = new THREE.Matrix4().compose(V3(me, keel + 2.6, mn), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yawToward(-ue, -un), 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
  vessels.push({ root, m });
  // Shores from the groundway up to her bilges, and staging round her: uprights, ledgers and planks.
  for (let s = H.from + 3; s < H.from + H.length - 2; s += low ? 6 : 3) {
    const k0 = berthTop(s) + H.blocks;
    for (const sgn of [-1, 1]) {
      const a = P(s, sgn * (H.beam / 2 + 1.6), berthTop(s));
      const b = P(s, sgn * (H.beam / 2 - 0.6), k0 + 1.4);
      const d = b.clone().sub(a);
      const q = new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1));
      fine.add(new THREE.BoxGeometry(0.2, d.length(), 0.2), q, NC.block);
    }
  }
  const stagingOut = H.beam / 2 + 2.2;
  for (let s = H.from - 1; s <= H.from + H.length + 1; s += low ? 5 : 2.5) {
    const g = berthTop(s);
    for (const sgn of [-1, 1]) {
      const [e, n] = berthAt(s, sgn * stagingOut);
      fine.box(e, g - 0.1, n, 0.14, H.depth + H.blocks + 3.2, 0.14, bearing, NC.staging);
    }
  }
  for (const lift of [2.2, 4.4, 6.6]) {
    for (const sgn of [-1, 1]) {
      const a = H.from - 1;
      const b = H.from + H.length + 1;
      const ha = berthTop(a) + lift;
      const hb = berthTop(b) + lift;
      const [ea, na] = berthAt(a, sgn * (stagingOut - 0.5));
      const [eb, nb] = berthAt(b, sgn * (stagingOut - 0.5));
      // A run of planks a metre wide, sloping with the berth; the ledger under it.
      slab(fine, [ea, na], [eb, nb], 0.9, ha, hb, 0.06, NC.plank);
      const [la, lna] = berthAt(a, sgn * stagingOut);
      const [lb, lnb] = berthAt(b, sgn * stagingOut);
      slab(fine, [la, lna], [lb, lnb], 0.12, ha - 0.06, hb - 0.06, 0.16, NC.staging);
    }
  }
  // A plate rack, a timber stack, a hand winch and a capstan at the berth's head.
  const yard = (s: number, c: number) => {
    const [e, n] = berthAt(s, c);
    return { e, n, h: ground(e, n) };
  };
  const rk = yard(4, -9);
  for (const sgn of [-1, 1]) {
    const [e, n] = berthAt(4 + sgn * 1.6, -9);
    kit.box(e, rk.h, n, 0.15, 2.4, 0.15, bearing, C.ironGrey);
  }
  kit.box(rk.e, rk.h + 2.3, rk.n, 0.15, 0.15, 3.4, bearing, C.ironGrey);
  for (let i = 0; i < (low ? 3 : 6); i++) {
    const [e, n] = berthAt(4, -9.3 + i * 0.12);
    const pm = new THREE.Matrix4().compose(V3(e, rk.h + 1.1, n), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -t, 0.2, 'YXZ')), new THREE.Vector3(1, 1, 1));
    kit.add(new THREE.BoxGeometry(0.03, 2.2, 3.0), pm, i % 2 ? C.rust : NC.groundway);
  }
  const tb = yard(1, 10);
  for (let row = 0; row < 4; row++) kit.box(tb.e, tb.h + row * 0.3, tb.n, 2.4 - row * 0.2, 0.28, 5.0, bearing, row % 2 ? 0x8f7250 : 0xa38660);
  const wn = yard(-1, -4);
  kit.box(wn.e, wn.h, wn.n, 1.2, 0.9, 0.9, bearing + 90, C.ironGrey);
  kit.add(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 10), new THREE.Matrix4().compose(V3(wn.e, wn.h + 1.1, wn.n), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -t, Math.PI / 2, 'YXZ')), new THREE.Vector3(1, 1, 1)), C.soot);
  const cp = yard(-1, 4);
  kit.add(new THREE.CylinderGeometry(0.32, 0.45, 0.9, 12), new THREE.Matrix4().compose(V3(cp.e, cp.h + 0.45, cp.n), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)), C.soot);
  kit.add(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 12), new THREE.Matrix4().compose(V3(cp.e, cp.h + 0.95, cp.n), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)), C.soot);
}

/**
 * The way in: the bridge over the railway, two stone abutments with solid ramps behind them and a flat span of iron
 * girders between stone parapets, and a field gate standing open at its west end. The stone is solid by being drawn; the
 * span is drawn in the fine work and is solid by its plan, with the air under it (`nossSpanBoxes`).
 */
function nossBridge(kit: Kit, fine: Kit, ground: (e: number, n: number) => number): void {
  const B = NOSS_BRIDGE;
  const L = NOSS_BRIDGE_LENGTH;
  const bearing = (Math.atan2(B.west[0] - B.east[0], B.west[1] - B.east[1]) * 180) / Math.PI;
  const topAt = (s: number) => (s <= B.from ? B.eastTop + ((B.deck - B.eastTop) * s) / B.from : s <= B.to ? B.deck : B.deck + ((B.westTop - B.deck) * (s - B.to)) / (L - B.to));
  const o = B.width / 2 - NOSS_PARAPET.thick / 2;
  const stone = kit.dressed ? DRESS.ashlar : 0;
  for (const [s0, s1] of [[0, B.from], [B.to, L]] as const) {
    const n = Math.max(2, Math.round((s1 - s0) / 3));
    for (let i = 0; i < n; i++) {
      const a = s0 + ((s1 - s0) * i) / n;
      const b = s0 + ((s1 - s0) * (i + 1)) / n;
      const m = bridgeAt((a + b) / 2);
      const top = topAt((a + b) / 2);
      let lo = Infinity;
      for (const s of [a, b]) for (const c of [-1, 1]) lo = Math.min(lo, ground(...bridgeAt(s, (c * B.width) / 2)));
      kit.surface = stone;
      kit.box(m[0], lo - 0.5, m[1], B.width, top - 0.25 - lo + 0.5, b - a, bearing, NC.stone);
      kit.surface = 0;
      slab(kit, bridgeAt(a), bridgeAt(b), B.width - 2 * NOSS_PARAPET.thick, topAt(a), topAt(b), 0.4, NC.track);
      kit.surface = stone;
      for (const k of [-1, 1]) {
        slab(kit, bridgeAt(a, k * o), bridgeAt(b, k * o), NOSS_PARAPET.thick, topAt(a) + NOSS_PARAPET.high, topAt(b) + NOSS_PARAPET.high, NOSS_PARAPET.high + 0.4, NC.stone);
        slab(fine, bridgeAt(a, k * o), bridgeAt(b, k * o), NOSS_PARAPET.thick + 0.14, topAt(a) + NOSS_PARAPET.high + 0.1, topAt(b) + NOSS_PARAPET.high + 0.1, 0.12, NC.cope);
      }
      kit.surface = 0;
    }
  }
  const [a, b] = [bridgeAt(B.from - 0.3), bridgeAt(B.to + 0.3)];
  slab(fine, a, b, B.width - 0.1, B.deck, B.deck, 0.2, NC.track);
  for (const c of [-1.7, -0.6, 0.6, 1.7]) slab(fine, bridgeAt(B.from - 0.3, c), bridgeAt(B.to + 0.3, c), 0.22, B.deck - 0.2, B.deck - 0.2, B.thick - 0.2, C.ironGrey);
  for (const k of [-1, 1]) slab(fine, bridgeAt(B.from, k * o), bridgeAt(B.to, k * o), 0.08, B.deck + NOSS_PARAPET.high, B.deck + NOSS_PARAPET.high, NOSS_PARAPET.high + 0.1, C.ironGrey);
  // The gate: two oak posts and five white bars, swung back against the bank.
  const gate: Pt = [-49.2, 1942.6];
  for (const k of [-1, 1]) {
    const p: Pt = [gate[0] + k * 2.1 * 0.88, gate[1] + k * 2.1 * 0.47];
    fine.box(p[0], ground(p[0], p[1]) - 0.4, p[1], 0.22, 1.9, 0.22, 28, C.timberDark);
  }
  const hinge: Pt = [gate[0] - 2.1 * 0.88, gate[1] - 2.1 * 0.47];
  const end: Pt = [hinge[0] - 1.9, hinge[1] + 3];
  for (let i = 0; i < 5; i++) slab(fine, hinge, end, 0.05, ground(...hinge) + 0.4 + i * 0.23, ground(...hinge) + 0.4 + i * 0.23, 0.09, 0xd8d5ca);
}

function nossYard(kit: Kit, fine: Kit, ground: (e: number, n: number) => number, low: boolean, drawn = ground): { vessels: THREE.Group; plant: THREE.Object3D } {
  for (const s of NOSS_SHEDS) {
    gabled(kit, fine, s, ground);
  }
  const vessels: { root: THREE.Object3D; m: THREE.Matrix4 }[] = [];
  nossBerth(kit, fine, vessels, ground, low);
  nossFenders(fine);
  nossBridge(kit, fine, ground);
  nossPens(kit, ground);
  lowerNossSlips(fine, ground);
  for (const r of NOSS_RAILS) rails(fine, r.line, r.gauge, drawn, r.gauge > 3 ? NOSS_PLANT.find((m) => m.id === 'noss-portal-crane')?.base : undefined, (e, n) => { const [a, c] = berthOf(e, n); return a > -2 && Math.abs(c) < NOSS_BERTH.width / 2 + 0.5; });
  // The plant: cranes, the derrick and the sheerlegs as machines (src/render/plant/), solid by their plan.
  const plant = buildPlant(NOSS_PLANT, { low, ground, name: 'plant' });
  // The jetty on the point's river face: a timber deck on piles braced in pairs, a kerb along its edges and fenders.
  {
    const [a, b] = [NOSS_JETTY.line[0]!, NOSS_JETTY.line[1]!];
    const { width, deck } = NOSS_JETTY;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ue = (b[0] - a[0]) / len;
    const un = (b[1] - a[1]) / len;
    const bearing = (Math.atan2(ue, un) * 180) / Math.PI;
    slab(kit, a, b, width, deck, deck, 0.35, 0x5c5247);
    // (noss2) Its planks across it, weathered, no two beside each other the same (drawing only, a hand proud).
    const board = low ? 2.4 : 1.2;
    for (let x = board / 2, i = 0; x < len; x += board, i++) {
      fine.box(a[0] + ue * x, deck, a[1] + un * x, width - 0.6, 0.03, board - 0.07, bearing, [0x857a6b, 0x786d60, 0x8d8272, 0x7f7466, 0x73695c][(i * 7 + (i >> 2)) % 5]!);
    }
    for (const side of [-1, 1]) {
      const o = side * (width / 2 - 0.15);
      kit.box((a[0] + b[0]) / 2 + un * o, deck, (a[1] + b[1]) / 2 - ue * o, 0.3, 0.25, len, bearing, C.timberDark);
    }
    for (let x = 1; x <= len; x += 4.5) {
      const c: Pt = [a[0] + ue * x, a[1] + un * x];
      fine.box(c[0], deck - 0.75, c[1], 0.3, 0.4, width, bearing + 90, C.timberDark);
      for (const side of [-1, 0, 1]) kit.box(c[0] + un * side * (width / 2 - 0.5), -7, c[1] - ue * side * (width / 2 - 0.5), 0.35, 7 + deck - 0.35, 0.35, 0, C.timberDark);
      if (!low) for (const side of [-1, 1]) {
        const p = (o: number, h: number) => V3(c[0] + un * o, h, c[1] - ue * o);
        beam(fine, p(side * (width / 2 - 0.5), -1), p(0, deck - 0.8), 0.18, C.timberDark);
      }
      fine.box(c[0] - un * (width / 2 + 0.15), -1.5, c[1] + ue * (width / 2 + 0.15), 0.3, deck + 1.9, 0.3, bearing, NC.fender);
    }
  }
  return { vessels: mergeByMaterial(vessels, 'noss67-vessels'), plant: plant.group };
}

// ------------------------------------------------------------------ build

export function buildSandquay67(input: Sandquay67Input): Sandquay67 {
  const low = input.detail === 'low';
  const group = new THREE.Group();
  group.name = 'sandquay67';
  const level = yardLevel(input.ground);
  const kit = new Kit();
  kit.dress(input.close); // Gull Britannia: (fronts) glass, stone, brick and sheet by the builder's own colours
  yard(kit, level);
  slipways(kit, level, low);
  gangway(kit, level);
  chimney(kit);
  const fine = new Kit(); // look4: drawing only (named so that the bake leaves it out: heightCapture.ts SKIP)
  fine.dress(input.close); // Gull Britannia: (fronts)
  doors(kit, fine);
  hotelDetails(kit);
  quayFurniture(kit, level, low);
  const boats = laidUp(level, kit);
  HARD_POSTS.length = 0;
  const work = yardAtWork(kit, fine, level, input.ground); // Gull Britannia (agent look4)
  const hard = apronYard(kit, input.ground, work); // Gull Britannia (agent afloat2)
  const fineMesh = fine.mesh('landmark-fine');
  fineMesh.castShadow = false; // look4: wires, jibs and door leaves cost the shadow passes more than they give
  group.add(kit.mesh('sandquay67'), boats, hard, fineMesh);
  const nkit = new Kit();
  const nfine = new Kit(); // (noss) drawing only: ribs, door frames, fenders, ladders, rails, shores and staging
  nkit.dress(input.close); // Gull Britannia: (fronts)
  nfine.dress(input.close);
  const noss = nossYard(nkit, nfine, input.ground, low, input.drawn);
  const nfineMesh = nfine.mesh('landmark-fine');
  nfineMesh.castShadow = false;
  group.add(nkit.mesh('noss67'), noss.vessels, nfineMesh, noss.plant);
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
