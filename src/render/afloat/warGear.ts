import * as THREE from 'three';
import { VMAT, place, type Hull, type Kit } from '../vessels';
import { shade } from './fitOut';

/**
 * Gull Britannia: (airnavy) a small warship's gear, seen from a gull's distance: her guns, depth charges and tubes,
 * the doors, scuttles, hatches, lockers and lamps on her houses, the marks on her sides. The owner, 23 December 2026:
 * "Please improve the fidelity of ... the Russian military ships on the river" (O-86). For the garrison's patrol
 * vessels (patrol1967.ts), its picket boat (lying1967.ts) and S-197's like; the merchant's gear is deckGear.ts.
 *
 * Most of it is for `Kit.drawing` and `nearOnly`: drawn close to, no part of the measured shape. What a function draws
 * as part of a vessel's bulk (a gun's shield, a raised deck) says so. Shapes are general, from memory of the types'
 * profiles (docs/1967/patrol.md): nothing here is a copy of a plan.
 * Model frame: x starboard, y up, bow towards −z. Every part takes the kit's own paint, so nothing adds a draw.
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const BLACK = 0x1a1b1c;
const GUN = 0x33373a;
const BRIGHT = 0xb9bdbd;
const WHITE = 0xe8e6dc;
const GLASS = 0x26313a;
const ROPE = 0xa8905f;
const FLOAT = 0x9a4a2e;
const X = V(1, 0, 0);
const Z = V(0, 0, 1);

/** A round part along an axis: `r0` at its foot to `r1` at its head, its middle at (x, y, z). */
export function drum(kit: Kit, r0: number, r1: number, h: number, seg: number, colour: number, x: number, y: number, z: number, axis?: THREE.Vector3): void {
  const g = new THREE.CylinderGeometry(r1, r0, h, seg);
  if (axis) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.clone().normalize()));
  kit.add(g, VMAT.paint, colour, place(x, y, z));
}

/** Flat faces (each a convex run of points), both sides seen where `two`. */
export function faces(kit: Kit, polys: readonly (readonly THREE.Vector3[])[], colour: number, two = false, material: THREE.Material = VMAT.paint): void {
  const pos: number[] = [];
  for (const p of polys) {
    for (let i = 1; i + 1 < p.length; i++) {
      for (const t of two ? [[p[0]!, p[i]!, p[i + 1]!], [p[0]!, p[i + 1]!, p[i]!]] : [[p[0]!, p[i]!, p[i + 1]!]]) for (const q of t) pos.push(q.x, q.y, q.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  kit.add(g, material, colour);
}

/** A thin round line between two points, its ends open: what a rail, a halyard or an aerial needs of a cylinder. */
export function wire(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r: number, colour: number, seg = 3): void {
  const d = b.clone().sub(a);
  const l = d.length();
  if (l < 1e-6) return;
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)), V(1, 1, 1));
  kit.add(new THREE.CylinderGeometry(r, r, l, seg, 1, true), VMAT.paint, colour, m);
}

/** Lines along each hull's shell, bow to stern, one for each step up her sections: read once for a hull and a side. */
const SHELLS = new WeakMap<Hull, Map<number, THREE.Vector3[][]>>();
const SHELL_ROWS = 28;

/** Where the shell is at height y (over the waterline) and station z on a side, and the way it faces there. */
export function onShell(h: Hull, side: number, y: number, z: number): { p: THREE.Vector3; n: THREE.Vector3 } | undefined {
  let of = SHELLS.get(h);
  if (!of) SHELLS.set(h, (of = new Map()));
  let rows = of.get(side);
  if (!rows) of.set(side, (rows = Array.from({ length: SHELL_ROWS + 1 }, (_, k) => h.along(k / SHELL_ROWS, side, 0, 0, 1, 60))));
  /** Each line's own point at this station, and the way it runs. */
  const at = (row: THREE.Vector3[]): { p: THREE.Vector3; t: THREE.Vector3 } | undefined => {
    for (let i = 0; i + 1 < row.length; i++) {
      const [a, b] = [row[i]!, row[i + 1]!];
      if (a.z <= z && b.z >= z) return { p: a.clone().lerp(b, (z - a.z) / (b.z - a.z || 1)), t: b.clone().sub(a).normalize() };
    }
    return undefined;
  };
  for (let k = 0; k < SHELL_ROWS; k++) {
    const [a, b] = [at(rows[k]!), at(rows[k + 1]!)];
    if (!a || !b || a.p.y > y || b.p.y < y) continue;
    const n = V(0, 0, 0).crossVectors(b.t, b.p.clone().sub(a.p)).normalize();
    return { p: a.p.clone().lerp(b.p, (y - a.p.y) / (b.p.y - a.p.y || 1)), n: n.x * side < 0 ? n.negate() : n };
  }
  return undefined;
}

/** A frame lying on the shell: `u` aft along it, `v` up it. */
function shellFrame(n: THREE.Vector3): { u: THREE.Vector3; v: THREE.Vector3 } {
  const v = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
  return { v, u: V(0, 0, 0).crossVectors(v, n).normalize() };
}

/** Draught marks: white ticks up the stem and the stern on both sides, a longer one at every fifth (0.2 m apart). */
export function draughtMarks(kit: Kit, h: Hull, zs: readonly number[], y0: number, y1: number): void {
  const polys: THREE.Vector3[][] = [];
  for (const z of zs) for (const side of [-1, 1]) {
    for (let k = 0, y = y0; y <= y1; y += 0.2, k++) {
      const s = onShell(h, side, y, z);
      if (!s) continue;
      const { u, v } = shellFrame(s.n);
      const at = (a: number, b: number) => s.p.clone().addScaledVector(u, a).addScaledVector(v, b).addScaledVector(s.n, 0.012);
      const w = k % 5 === 0 ? 0.13 : 0.07;
      polys.push([at(-w, -0.03), at(w, -0.03), at(w, 0.03), at(-w, 0.03)]);
    }
  }
  faces(kit, polys, WHITE, true);
}

/** Rust and wet run down the shell from (y, z): a thin tongue, `l` m long. */
export function weep(kit: Kit, h: Hull, side: number, y: number, z: number, l: number, colour: number, w = 0.06): void {
  const [a, b] = [onShell(h, side, y, z), onShell(h, side, y - l, z)];
  if (!a || !b) return;
  const { u } = shellFrame(a.n);
  const p = (s: { p: THREE.Vector3; n: THREE.Vector3 }, k: number) => s.p.clone().addScaledVector(u, k).addScaledVector(s.n, 0.01);
  faces(kit, [[p(a, -w), p(a, w), p(b, w * 0.2), p(b, -w * 0.2)]], colour, true);
}

/** A stockless anchor in its hawse at (y, z) of the shell, lying to the plating: the pipe's lip, shank, crown and flukes. */
export function hawseAnchor(kit: Kit, h: Hull, side: number, y: number, z: number, size: number): void {
  const s = onShell(h, side, y, z);
  if (!s) return;
  const { u, v } = shellFrame(s.n);
  const m = new THREE.Matrix4().makeBasis(u, v, s.n).setPosition(s.p);
  const put = (g: THREE.BufferGeometry, x: number, yy: number, zz: number) => kit.add(g, VMAT.paint, BLACK, m.clone().multiply(place(x, yy, zz)));
  put(new THREE.TorusGeometry(size * 0.24, size * 0.07, 5, 12), 0, 0, 0.02);
  put(new THREE.CylinderGeometry(size * 0.23, size * 0.23, 0.02, 12).rotateX(Math.PI / 2), 0, 0, 0.012);
  put(new THREE.BoxGeometry(size * 0.13, size * 0.75, size * 0.12), 0, -size * 0.32, 0.06);
  put(new THREE.BoxGeometry(size * 0.62, size * 0.16, size * 0.18), 0, -size * 0.7, 0.07);
  for (const e of [-1, 1]) {
    put(new THREE.BoxGeometry(size * 0.15, size * 0.42, size * 0.07), e * size * 0.25, -size * 0.45, 0.09);
    put(new THREE.ConeGeometry(size * 0.12, size * 0.16, 4), e * size * 0.25, -size * 0.18, 0.09);
  }
  for (const dz of [-0.35, 0.1, 0.5]) weep(kit, h, side, y - size * 0.9, z + dz * size, 0.5 + 0.4 * Math.abs(dz), 0x6d4a34, 0.04);
}

/** Scuttles along the shell at height y: a rim, a dark glass and the eyebrow over it. */
export function shellScuttles(kit: Kit, h: Hull, y: (z: number) => number, zs: readonly number[], r = 0.13): void {
  for (const side of [-1, 1]) for (const z of zs) {
    const s = onShell(h, side, y(z), z);
    if (s) scuttle(kit, s.p, s.n, r);
  }
}

/** One scuttle at p facing n. */
export function scuttle(kit: Kit, p: THREE.Vector3, n: THREE.Vector3, r = 0.14, rim = 0x565e63): void {
  const m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(Z, n.clone().normalize()), V(1, 1, 1));
  kit.add(new THREE.CylinderGeometry(r * 1.32, r * 1.4, 0.04, 10, 1, true).rotateX(Math.PI / 2), VMAT.paint, rim, m.clone().multiply(place(0, 0, 0.02)));
  kit.add(new THREE.RingGeometry(r, r * 1.32, 10), VMAT.paint, rim, m.clone().multiply(place(0, 0, 0.04)));
  kit.add(new THREE.CircleGeometry(r, 10), VMAT.paint, GLASS, m.clone().multiply(place(0, 0, 0.025)));
  // The rigol: a brow that throws the drips clear.
  kit.add(new THREE.TorusGeometry(r * 1.6, 0.012, 3, 4, Math.PI * 0.8).rotateZ(Math.PI * 0.1), VMAT.paint, rim, m.clone().multiply(place(0, 0, 0.02)));
}

/** Scuttles along a house's flat side (x, side ±1) at height y. */
export function houseScuttles(kit: Kit, x: number, y: number, zs: readonly number[], r = 0.14): void {
  for (const side of [-1, 1]) for (const z of zs) scuttle(kit, V(side * x, y, z), V(side, 0, 0), r);
}

/** A weather door in a wall: its foot at (x, y, z), facing `yaw` (0 aft, π/2 starboard): the frame, the leaf, six clips, the coaming. */
export function door(kit: Kit, x: number, y: number, z: number, yaw: number, colour: number, hh = 1.6): void {
  const m = place(x, y, z, yaw);
  const put = (w: number, h: number, d: number, c: number, a: number, b: number, k: number) => kit.add(new THREE.BoxGeometry(w, h, d), VMAT.paint, c, m.clone().multiply(place(a, b, k)));
  put(0.78, hh + 0.12, 0.05, shade(colour, 0.72), 0, hh / 2 + 0.22, 0.01);
  put(0.66, hh, 0.09, shade(colour, 0.93), 0, hh / 2 + 0.22, 0.02);
  for (const b of [0.16, 0.5, 0.84]) for (const s of [-1, 1]) put(0.14, 0.035, 0.05, GUN, s * 0.31, 0.22 + hh * b, 0.08);
  put(0.06, 0.06, 0.08, BRIGHT, 0.2, 0.22 + hh * 0.5, 0.09);
}

/** A deck hatch: coaming, lid, a clip at each corner, its wheel. */
export function hatch(kit: Kit, x: number, y: number, z: number, w: number, l: number, colour: number, h = 0.3): void {
  kit.box(w, h, l, VMAT.paint, shade(colour, 0.85), x, y + h / 2, z);
  kit.box(w + 0.1, 0.05, l + 0.1, VMAT.paint, colour, x, y + h + 0.02, z);
  for (const s of [-1, 1]) for (const e of [-1, 1]) kit.box(0.09, 0.07, 0.06, VMAT.paint, GUN, x + s * (w / 2 + 0.03), y + h, z + e * l * 0.32);
  kit.add(new THREE.TorusGeometry(0.11, 0.014, 4, 10).rotateX(Math.PI / 2), VMAT.paint, BRIGHT, place(x, y + h + 0.09, z));
}

/** A mushroom ventilator, or (`cowl`) one with its mouth turned to `yaw`. */
export function ventilator(kit: Kit, x: number, y: number, z: number, h: number, r: number, colour: number, cowl?: number): void {
  drum(kit, r, r, h, 8, colour, x, y + h / 2, z);
  if (cowl === undefined) {
    drum(kit, r * 1.9, r * 1.6, 0.05, 10, colour, x, y + h, z);
    drum(kit, r * 1.6, r * 0.5, 0.08, 10, colour, x, y + h + 0.06, z);
    return;
  }
  const dir = V(Math.sin(cowl), 0.12, Math.cos(cowl));
  kit.add(new THREE.SphereGeometry(r * 1.45, 8, 5), VMAT.paint, colour, place(x, y + h, z));
  drum(kit, r * 1.3, r * 1.75, r * 1.5, 10, colour, x + dir.x * r * 1.3, y + h + r * 0.2, z + dir.z * r * 1.3, dir);
  drum(kit, r * 1.5, r * 1.5, 0.01, 10, 0x5a2620, x + dir.x * r * 2.08, y + h + r * 0.3, z + dir.z * r * 2.08, dir);
}

/** A ready-use locker with its lid, clips and a stencilled band. */
export function locker(kit: Kit, x: number, y: number, z: number, w: number, h: number, l: number, colour: number): void {
  kit.box(w, h, l, VMAT.paint, colour, x, y + h / 2 + 0.05, z);
  kit.box(w + 0.05, 0.05, l + 0.05, VMAT.paint, shade(colour, 0.85), x, y + h + 0.06, z);
  for (const e of [-0.3, 0.3]) for (const s of [-1, 1]) kit.box(0.03, 0.12, 0.05, VMAT.paint, GUN, x + s * (w / 2 + 0.01), y + h - 0.02, z + e * l);
  for (const e of [-0.35, 0.35]) kit.box(w * 0.9, 0.06, 0.08, VMAT.paint, GUN, x, y + 0.03, z + e * l);
}

/** A signal lamp on its post, turned to `yaw`: the drum, its glass and shutter's slats, the yoke, the handles. */
export function signalLamp(kit: Kit, x: number, y: number, z: number, yaw: number, r = 0.18, post = 0.7): void {
  const d = V(Math.sin(yaw), 0, Math.cos(yaw));
  const c = V(d.z, 0, -d.x);
  drum(kit, 0.05, 0.035, post, 6, GUN, x, y + post / 2, z);
  const yy = y + post + r * 1.1;
  drum(kit, r, r, r * 1.5, 12, 0x4d5559, x, yy, z, d);
  drum(kit, r * 0.9, r * 0.9, 0.02, 12, 0xcfd6d2, x + d.x * r * 0.76, yy, z + d.z * r * 0.76, d);
  for (const k of [-0.5, 0, 0.5]) kit.add(new THREE.BoxGeometry(r * 1.6, 0.012, 0.02), VMAT.paint, GUN, place(x + d.x * r * 0.84, yy + k * r, z + d.z * r * 0.84, yaw));
  for (const s of [-1, 1]) wire(kit, V(x + c.x * s * r * 1.12, y + post, z + c.z * s * r * 1.12), V(x + c.x * s * r * 1.12, yy, z + c.z * s * r * 1.12), 0.016, GUN, 4);
  wire(kit, V(x - c.x * r * 1.12, y + post, z - c.z * r * 1.12), V(x + c.x * r * 1.12, y + post, z + c.z * r * 1.12), 0.016, GUN, 4);
}

/** A capstan: the drum with its whelps, the head pierced for bars. */
export function capstan(kit: Kit, x: number, y: number, z: number, r = 0.24): void {
  drum(kit, r * 1.5, r * 1.4, 0.06, 14, GUN, x, y + 0.03, z);
  drum(kit, r, r * 0.72, 0.3, 12, 0x565e63, x, y + 0.2, z);
  drum(kit, r * 0.72, r, 0.12, 12, 0x565e63, x, y + 0.4, z);
  drum(kit, r * 1.12, r * 1.05, 0.1, 12, GUN, x, y + 0.5, z);
  for (let k = 0; k < 6; k++) wire(kit, V(x + Math.cos(k) * r * 0.95, y + 0.07, z + Math.sin(k) * r * 0.95), V(x + Math.cos(k) * r * 0.78, y + 0.36, z + Math.sin(k) * r * 0.78), 0.02, GUN, 4);
}

/** A cable lying on deck from a to b: links as short bars turned a quarter from one to the next. */
export function chain(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, size = 0.07): void {
  const l = a.distanceTo(b);
  const n = Math.max(2, Math.round(l / (size * 2.6)));
  const d = b.clone().sub(a).normalize();
  const yaw = Math.atan2(d.x, d.z);
  for (let k = 0; k < n; k++) {
    const p = a.clone().lerp(b, (k + 0.5) / n);
    const flat = k % 2 === 0;
    kit.add(new THREE.BoxGeometry(flat ? size * 1.5 : size * 0.5, flat ? size * 0.5 : size * 1.3, size * 3), VMAT.paint, 0x2b2c2d, place(p.x, p.y, p.z, yaw, -Math.asin(d.y)));
  }
}

/** Guard rails of wire: round stanchions with a ball at each head, a top wire and `mid` below it. */
export function wireRail(kit: Kit, pts: readonly THREE.Vector3[], height: number, colour: number, o: { mid?: number; spacing?: number } = {}): void {
  const spacing = o.spacing ?? 1.5;
  const mid = o.mid ?? 2;
  const feet: THREE.Vector3[] = [];
  let due = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i + 1 === pts.length) {
      feet.push(pts[i]!);
      break;
    }
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const l = a.distanceTo(b);
    for (; due < l; due += spacing) feet.push(a.clone().lerp(b, due / l));
    due -= l;
  }
  if (feet.length > 2 && feet[feet.length - 1]!.distanceTo(feet[feet.length - 2]!) < spacing * 0.3) feet.splice(feet.length - 2, 1);
  const up = (p: THREE.Vector3, k: number) => p.clone().setY(p.y + k);
  for (const f of feet) {
    wire(kit, f, up(f, height), 0.022, colour, 5);
    kit.add(new THREE.OctahedronGeometry(0.036), VMAT.paint, colour, place(f.x, f.y + height, f.z));
  }
  for (let i = 0; i + 1 < feet.length; i++) {
    for (let k = 0; k <= mid; k++) wire(kit, up(feet[i]!, height * (1 - k / (mid + 1))), up(feet[i + 1]!, height * (1 - k / (mid + 1))), k ? 0.009 : 0.014, k ? 0x9aa1a3 : colour);
  }
}

/** Canvas laced to a rail between two points: a dodger with its eyelets' lacing. */
export function dodger(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, h: number, colour: number): void {
  const n = Math.max(1, Math.round(a.distanceTo(b) / 1.1));
  const up = (p: THREE.Vector3, k: number) => p.clone().setY(p.y + k);
  for (let i = 0; i < n; i++) {
    const [p, q] = [a.clone().lerp(b, i / n), a.clone().lerp(b, (i + 1) / n)];
    // Sagging a little between the stanchions, top and bottom.
    const m = p.clone().lerp(q, 0.5);
    faces(kit, [[p, m, up(m, h - 0.04), up(p, h)], [m, q, up(q, h), up(m, h - 0.04)]], i % 2 ? colour : shade(colour, 0.94), true);
    wire(kit, up(p, h), up(m, h + 0.02), 0.008, 0xd9d4c4);
    wire(kit, up(m, h + 0.02), up(q, h), 0.008, 0xd9d4c4);
  }
}

/** A Carley float on its rack: the oval float, its netting and its bands. `lean` (rad) tips it up against a wall. */
export function lifeFloat(kit: Kit, x: number, y: number, z: number, w: number, l: number, yaw = 0, lean = 0): void {
  const m = place(x, y, z, yaw, 0, lean);
  const ring = new THREE.TorusGeometry(0.5, 0.12, 6, 14).rotateX(Math.PI / 2);
  ring.scale(w * 0.85, 1.1, l * 0.85);
  kit.add(ring, VMAT.paint, FLOAT, m);
  for (const k of [-0.25, 0, 0.25]) kit.add(new THREE.BoxGeometry(w * 0.8, 0.025, 0.06), VMAT.paint, 0x8c7a55, m.clone().multiply(place(0, -0.05, k * l)));
  for (const s of [-1, 1]) kit.add(new THREE.BoxGeometry(0.06, 0.025, l * 0.75), VMAT.paint, 0x8c7a55, m.clone().multiply(place(s * w * 0.18, -0.04, 0)));
}

/**
 * The ship's boat on her chocks, her middle at (x, y, z), y her keel: clinker sides, a canvas cover laced over a ridge.
 * Part of the vessel's bulk.
 */
export function shipsBoat(kit: Kit, x: number, y: number, z: number, l: number, b: number, d: number, hull: number, cover: number): void {
  const N = 9;
  const S = 6;
  const wide = (t: number) => b / 2 * Math.max(0.03, Math.sin(Math.PI * Math.min(1, t * 1.16 + 0.0)) ** 0.62 * (t > 0.8 ? 1 : 1) + (t > 0.72 ? (t - 0.72) * 1.35 : 0));
  const pt = (i: number, k: number) => {
    const t = i / N;
    const a = (k / S) * Math.PI;
    const top = d * (0.82 + 0.5 * (t - 0.55) ** 2);
    return V(x - Math.cos(a) * wide(t), y + top - Math.sin(a) ** 0.7 * (top - (t < 0.1 ? 0.18 * d : 0)), z - l / 2 + l * t);
  };
  const polys: THREE.Vector3[][] = [];
  const lid: THREE.Vector3[][] = [];
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < S; k++) polys.push([pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k)]);
    const ridge = (j: number) => V(x, pt(j, 0).y + 0.05 + 0.2 * Math.sin((Math.PI * j) / N), pt(j, 0).z);
    lid.push([pt(i, 0), pt(i + 1, 0), ridge(i + 1), ridge(i)], [ridge(i), ridge(i + 1), pt(i + 1, S), pt(i, S)]);
  }
  polys.push([0, 1, 2, 3, 4, 5, 6].map((k) => pt(N, k)));
  faces(kit, polys, hull, true);
  faces(kit, lid, cover, true);
  for (const e of [-0.28, 0.24]) kit.box(b * 0.8, 0.16, 0.14, VMAT.paint, 0x6b5a3e, x, y + 0.06, z + e * l);
}

/** What a boat on her chocks has near to: gunwales, lands, gripes over her, the lashing. */
export function boatGear(kit: Kit, x: number, y: number, z: number, l: number, b: number, d: number): void {
  for (const e of [-0.28, 0.24]) {
    wire(kit, V(x - b * 0.52, y, z + e * l), V(x, y + d * 0.95 + 0.24, z + e * l), 0.018, ROPE);
    wire(kit, V(x + b * 0.52, y, z + e * l), V(x, y + d * 0.95 + 0.24, z + e * l), 0.018, ROPE);
  }
  for (const s of [-1, 1]) for (const k of [0.45, 0.7]) wire(kit, V(x + s * b * 0.46 * (k + 0.33), y + d * k, z - l * 0.2), V(x + s * b * 0.47 * (k + 0.33), y + d * k, z + l * 0.3), 0.01, 0xb8b4a6);
}

// ------------------------------------------------------------------ guns

/** Barrels with their cooling sleeves, flash cones and sights over a cradle whose trunnions are at (x, y, z), aimed `dir` (±1 along z), lifted `up` (rad). */
export function barrels(kit: Kit, y: number, z: number, xs: readonly number[], l: number, r: number, dir: number, up = 0.05): void {
  const at = (x: number, k: number) => V(x, y + Math.sin(up) * k, z + dir * Math.cos(up) * k);
  for (const x of xs) {
    kit.rod(at(x, l * 0.12), at(x, l * 0.55), r * 1.55, VMAT.paint, GUN, 8);
    for (let k = 0; k < 5; k++) kit.rod(at(x, l * (0.17 + k * 0.075)), at(x, l * (0.185 + k * 0.075)), r * 1.95, VMAT.paint, 0x272a2c, 8);
    kit.rod(at(x, l), at(x, l + r * 4), r * 1.7, VMAT.paint, 0x272a2c, 8);
    kit.rod(at(x, l + r * 4), at(x, l + r * 4 + 0.004), r * 0.9, VMAT.paint, 0x050505, 6);
  }
}

/** What an open mount has near to: training wheel, seats, the ring sight on its arm, magazines, the shoulder rests; its middle at (0, y, z) on deck. */
export function mountGear(kit: Kit, y: number, z: number, dir: number): void {
  for (const s of [-1, 1]) {
    kit.add(new THREE.TorusGeometry(0.15, 0.016, 4, 10).rotateY(Math.PI / 2), VMAT.paint, BRIGHT, place(s * 0.6, y + 1.0, z + dir * 0.1));
    wire(kit, V(s * 0.5, y + 1.0, z + dir * 0.1), V(s * 0.62, y + 1.0, z + dir * 0.1), 0.02, GUN, 4);
    kit.box(0.3, 0.05, 0.28, VMAT.paint, 0x3b2f26, s * 0.42, y + 0.78, z - dir * 0.62);
    kit.box(0.26, 0.3, 0.04, VMAT.paint, 0x3b2f26, s * 0.42, y + 0.96, z - dir * 0.78);
    kit.rod(V(s * 0.42, y + 0.75, z - dir * 0.6), V(s * 0.3, y + 0.5, z - dir * 0.3), 0.025, VMAT.paint, GUN, 5);
  }
  // The ring sight, forward of the layer's eye.
  wire(kit, V(-0.42, y + 1.05, z), V(-0.42, y + 1.42, z + dir * 0.08), 0.014, GUN, 4);
  for (const r of [0.13, 0.065]) kit.add(new THREE.TorusGeometry(r, 0.008, 3, 12), VMAT.paint, GUN, place(-0.42, y + 1.5, z + dir * 0.08));
  kit.box(0.26, 0.2, 0.34, VMAT.paint, 0x4a5054, 0, y + 1.22, z - dir * 0.12);
}

/**
 * A single 85 mm mount's shield (part of the vessel's bulk): a sloped face, cheeks that draw in to it, a flat roof, the
 * back open on the breech. Its ring on deck at (0, y, z).
 */
export function gunShield(kit: Kit, y: number, z: number, colour: number): void {
  // The profile from its foot forward, up the face, back over the roof; and how wide the shield is at each point.
  const prof: [number, number, number][] = [[-1.0, 0.42, 1.0], [-1.72, 1.12, 0.8], [-1.6, 1.62, 0.76], [-0.75, 2.0, 0.96], [1.2, 2.0, 1.1], [1.2, 0.42, 1.1]];
  const p = (i: number, s: number) => V(s * prof[i]![2], y + prof[i]![1], z + prof[i]![0]);
  const polys: THREE.Vector3[][] = [];
  for (let i = 0; i < 4; i++) polys.push([p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1)]);
  for (const s of [-1, 1]) polys.push([p(5, s), p(4, s), p(3, s), p(2, s), p(1, s), p(0, s)]);
  faces(kit, polys, colour, true);
  // Its floor and the dark of its inside, a hand's breadth in from the back.
  kit.box(2.1, 0.06, 2.1, VMAT.paint, shade(colour, 0.7), 0, y + 0.42, z + 0.12);
  faces(kit, [[V(-1.05, y + 0.45, z + 0.7), V(1.05, y + 0.45, z + 0.7), V(1.05, y + 1.96, z + 0.7), V(-1.05, y + 1.96, z + 0.7)]], 0x2a2e30, true);
}

/** The 85 mm mount near to: its barrel's jacket and muzzle, the canvas at the port, sights, rivets, breech and trays. */
export function shieldGear(kit: Kit, y: number, z: number, colour: number, muzzle: THREE.Vector3): void {
  const root = V(0, y + 1.42, z - 1.55);
  const d = muzzle.clone().sub(root);
  const at = (k: number) => root.clone().addScaledVector(d, k);
  kit.rod(at(-0.02), at(0.06), 0.24, VMAT.paint, 0x4b4f42, 10);
  kit.rod(at(0.04), at(0.42), 0.125, VMAT.paint, 0x565e63, 10);
  kit.rod(at(0.4), at(0.44), 0.14, VMAT.paint, 0x4a5155, 10);
  kit.rod(at(0.965), at(1.0), 0.11, VMAT.paint, 0x4a5155, 10);
  kit.rod(at(1.0), at(1.002), 0.05, VMAT.paint, 0x080808, 8);
  // The recuperator over the barrel, and the two sights' ports with their lids.
  kit.rod(at(0.02).setY(at(0.02).y + 0.22), at(0.2).setY(at(0.2).y + 0.2), 0.08, VMAT.paint, 0x565e63, 8);
  for (const s of [-1, 1]) {
    kit.box(0.24, 0.2, 0.03, VMAT.paint, 0x1b1e20, s * 0.5, y + 1.38, z - 1.67);
    kit.box(0.28, 0.03, 0.14, VMAT.paint, shade(colour, 0.85), s * 0.5, y + 1.52, z - 1.72);
    // Grab rungs up the cheeks, the edges' angle bar.
    for (const k of [0.75, 1.1, 1.45, 1.8]) wire(kit, V(s * 1.13, y + k, z + 0.6), V(s * 1.13, y + k, z + 0.95), 0.014, GUN, 4);
    kit.rod(V(s * 1.1, y + 0.44, z + 1.2), V(s * 1.1, y + 2.0, z + 1.2), 0.03, VMAT.paint, shade(colour, 0.8), 4);
    kit.box(0.4, 0.05, 0.36, VMAT.paint, 0x3b2f26, s * 0.62, y + 0.95, z + 0.92);
  }
  kit.rod(V(-1.1, y + 2.0, z + 1.2), V(1.1, y + 2.0, z + 1.2), 0.03, VMAT.paint, shade(colour, 0.8), 4);
  // The breech ring, its block and the loading tray, in the open back.
  kit.box(0.46, 0.5, 0.5, VMAT.paint, 0x4a5155, 0, y + 1.35, z + 0.85);
  kit.box(0.2, 0.22, 0.06, VMAT.paint, BRIGHT, 0, y + 1.38, z + 1.13);
  kit.box(0.24, 0.05, 0.6, VMAT.paint, GUN, 0, y + 1.1, z + 1.05);
  kit.add(new THREE.TorusGeometry(1.24, 0.035, 4, 20).rotateX(Math.PI / 2), VMAT.paint, GUN, place(0, y + 0.42, z));
}

/** A depth charge lying across the rack at (x, y, z): the drum, its hoops and the pistol in its end. */
export function depthCharge(kit: Kit, x: number, y: number, z: number, side: number): void {
  for (const dx of [-0.14, 0.14]) drum(kit, 0.232, 0.232, 0.03, 12, 0x2b2d2e, x + dx, y, z, X);
  drum(kit, 0.09, 0.09, 0.04, 8, 0x8a7a45, x + side * 0.24, y, z, X);
}

/** The rack's own ironwork about a row of charges from z0 to z1: rails, hoops over, the release at its after end. */
export function chargeRack(kit: Kit, x: number, y: number, z0: number, z1: number, colour: number): void {
  for (const dx of [-0.3, 0.3]) for (const dy of [0, 0.5]) wire(kit, V(x + dx, y + dy, z0), V(x + dx, y + dy, z1), 0.025, colour, 4);
  const n = Math.round((z1 - z0) / 0.7);
  for (let k = 0; k <= n; k++) {
    const z = z0 + ((z1 - z0) * k) / n;
    for (const dx of [-0.3, 0.3]) wire(kit, V(x + dx, y - 0.25, z), V(x + dx, y + 0.5, z), 0.022, colour, 4);
    wire(kit, V(x - 0.3, y + 0.5, z), V(x + 0.3, y + 0.5, z), 0.018, colour, 4);
  }
  kit.rod(V(x + 0.38, y - 0.2, z0 + 0.2), V(x + 0.38, y + 0.62, z0 + 0.32), 0.02, VMAT.paint, 0x9a2a22, 5);
}

/** A radar's lattice aerial: a bowed reflector of bars before its horn, facing −z, w across, h high, at (x, y, z). */
export function latticeAerial(kit: Kit, x: number, y: number, z: number, w: number, h: number, colour = BRIGHT): void {
  const n = 8;
  const bow = (k: number) => 0.28 * w * (2 * k - 1) ** 2;
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    for (let k = 0; k < n; k++) wire(kit, V(x - w / 2 + (w * k) / n, y + h * f, z - bow(k / n)), V(x - w / 2 + (w * (k + 1)) / n, y + h * f, z - bow((k + 1) / n)), 0.012, colour);
  }
  for (let k = 0; k <= n; k += 2) wire(kit, V(x - w / 2 + (w * k) / n, y, z - bow(k / n)), V(x - w / 2 + (w * k) / n, y + h, z - bow(k / n)), 0.014, colour);
  wire(kit, V(x, y + h * 0.2, z + 0.05), V(x, y + h * 0.5, z - 0.42 * w), 0.02, GUN, 4);
  kit.box(0.14, 0.1, 0.1, VMAT.paint, GUN, x, y + h * 0.5, z - 0.42 * w);
}

/** Signal halyards from a yard's arm at `a` to the rail at `b`: a doubled line, its block at the head. */
export function halyard(kit: Kit, a: THREE.Vector3, b: THREE.Vector3): void {
  for (const d of [-0.05, 0.05]) wire(kit, V(a.x, a.y, a.z + d), V(b.x, b.y, b.z + d), 0.006, 0xcfcabb);
  kit.box(0.05, 0.09, 0.05, VMAT.paint, 0x5a4632, a.x, a.y - 0.03, a.z);
}

/**
 * A raised deck (a forecastle) over the main deck from the stem to z1, `up` m over the deck's edge (part of the
 * vessel's bulk): plumb sides from the sheer, which makes the knuckle along her bow, a deck with a little camber, the
 * bulkhead at its after end. Returns its edge at z: half-breadth and height.
 */
export function raisedDeck(kit: Kit, h: Hull, z1: number, up: number, side: number, deck: number): { half(z: number): number; y(z: number): number } {
  const L = h.length;
  const y = (z: number) => h.deck(z) + up;
  const to = (z1 + L / 2) / L;
  const n = 24;
  const line = (s: number) => h.sheerLine(s, 0.012, 0, to);
  const [port, stbd] = [line(-1), line(1)];
  const [walls, tops]: [THREE.Vector3[][], THREE.Vector3[][]] = [[], []];
  const lift = (p: THREE.Vector3) => V(p.x, y(p.z) - 0.05, p.z);
  for (let i = 0; i < n; i++) {
    for (const [r, s] of [[port, -1], [stbd, 1]] as const) {
      const [a, b] = [r[i]!, r[i + 1]!];
      walls.push(s > 0 ? [a, b, lift(b), lift(a)].reverse() : [a, b, lift(b), lift(a)]);
    }
    const mid = (p: THREE.Vector3) => V(0, y(p.z), p.z);
    tops.push([lift(port[i]!), lift(port[i + 1]!), mid(port[i + 1]!), mid(port[i]!)], [mid(port[i]!), mid(port[i + 1]!), lift(stbd[i + 1]!), lift(stbd[i]!)]);
  }
  const [a, b] = [port[n]!, stbd[n]!];
  walls.push([V(a.x, h.deck(a.z) - 0.2, a.z), V(b.x, h.deck(b.z) - 0.2, b.z), lift(b), V(0, y(b.z), b.z), lift(a)]);
  faces(kit, walls, side, true);
  faces(kit, tops, deck, true);
  return { half: (z) => Math.max(0, h.half(z) - 0.012), y: (z) => y(z) - 0.05 };
}
