/**
 * Gull Britannia (agent enrich, O-98): what the additions of docs/1967/additions.md are drawn with: the aircraft's kit
 * (src/gull/view/heliKit.ts Airframe: lofts, tubes, turned parts, painted skins, a gloss a vertex) and, over it, boats
 * of planks and the fittings several of them share. One material draws them all, and one mesh each of them.
 */
import * as THREE from 'three';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { jetMaterial } from '../../gull/view/jetsView';
import { later } from '../later';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** An sRGB colour as the kit takes it (linear). */
export function hex(c: number): RGB {
  const k = new THREE.Color(c);
  return [k.r, k.g, k.b];
}
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A steady speckle by place, -1 to 1: weathering without a random stream. */
export function speck(x: number, y: number, z: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return 2 * (s - Math.floor(s)) - 1;
}

/** Gloss by what a thing is made of (aGloss: under 0.2 matt, 0.5 bare metal, 1 glass). */
export const G = { matt: 0, paint: 0.12, varnish: 0.26, metal: 0.5, glass: 0.95 } as const;

let shared: THREE.MeshStandardMaterial | undefined;
/** The additions' one material. */
export const additionsMaterial = (): THREE.MeshStandardMaterial => (shared ??= jetMaterial());

/** The ground as drawn, in a thing's own frame (m above its foot); level where nobody asks. */
export type GroundIn = (x: number, z: number) => number;
export const LEVEL: GroundIn = () => 0;

/** A thing's drawing, near or far, made a part a step (src/render/later.ts): the finished skin is what it returns. */
export type Drawing = (near: boolean, ground: GroundIn) => Generator<unknown, Airframe>;

/** The whole of a drawing, now. */
export function made(d: Drawing, near: boolean, ground: GroundIn = LEVEL): Airframe {
  const steps = d(near, ground);
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
}

/**
 * A thing's two shapes as a level of detail: one draw, whichever is drawn. The close shape is made after the title is up
 * (CLAUDE.md, "What the title does not show is made after it"); until it comes the plain one is drawn in its place.
 */
export function levels(name: string, d: Drawing, farFrom: number, gone = 0, ground: GroundIn = LEVEL): THREE.LOD {
  const lod = new THREE.LOD();
  lod.name = name;
  const plain = made(d, false, ground).geometry();
  const near = new THREE.Mesh(plain, additionsMaterial());
  const far = new THREE.Mesh(plain, additionsMaterial());
  near.name = `${name}-near`;
  far.name = `${name}-far`;
  for (const m of [near, far]) m.castShadow = m.receiveShadow = true;
  lod.addLevel(near, 0, 0.05);
  lod.addLevel(far, farFrom, 0.05);
  if (gone) lod.addLevel(new THREE.Object3D(), gone, 0.05);
  later(`${name}, near`, function* () {
    const a = yield* d(true, ground);
    near.geometry = a.geometry();
    near.geometry.userData.pieces = piecesOf(a);
  });
  return lod;
}

/**
 * (enrich3) A part that can be moved, or put away, after the thing is made (alive.ts): its corners in the finished skin,
 * and where its own frame (its hinge, or the hand it is held in) stands in the thing's when nothing moves it. It stays in
 * the one mesh: moving it rewrites its own corners and costs no draw.
 */
export interface Piece {
  name: string;
  from: number;
  to: number;
  rest: THREE.Matrix4;
}
const PIECES = new WeakMap<Airframe, Piece[]>();
export const piecesOf = (a: Airframe): readonly Piece[] => PIECES.get(a) ?? [];

/** What of `b` could be moved can still be moved now that it is in `a` from corner `from`, its frame moved by `m`. */
function carry(a: Airframe, b: Airframe, from: number, m: THREE.Matrix4): void {
  const own = PIECES.get(b);
  if (!own) return;
  const all = PIECES.get(a) ?? [];
  for (const p of own) all.push({ name: p.name, from: p.from + from, to: p.to + from, rest: m.clone().multiply(p.rest) });
  PIECES.set(a, all);
}

/** `b`, drawn in a frame of its own, placed in `a` by `m` as a piece that can be moved. */
export function piece(a: Airframe, name: string, b: Airframe, m: THREE.Matrix4): void {
  const from = a.pos.length / 3;
  place(a, b, m);
  const all = PIECES.get(a) ?? [];
  all.push({ name, from, to: a.pos.length / 3, rest: m.clone() });
  PIECES.set(a, all);
}

/** `b` added to `a`, moved. */
export function shift(a: Airframe, b: Airframe, x: number, y: number, z: number): void {
  carry(a, b, a.pos.length / 3, new THREE.Matrix4().makeTranslation(x, y, z));
  for (let i = 0; i < b.pos.length; i += 3) {
    b.pos[i] = b.pos[i]! + x;
    b.pos[i + 1] = b.pos[i + 1]! + y;
    b.pos[i + 2] = b.pos[i + 2]! + z;
  }
  a.add(b);
}

/** `b` moved by `by`, then turned and set by `m`, and added to `a`. */
export function place(a: Airframe, b: Airframe, m: THREE.Matrix4, by: THREE.Vector3 = V(0, 0, 0)): void {
  carry(a, b, a.pos.length / 3, m.clone().multiply(new THREE.Matrix4().makeTranslation(by.x, by.y, by.z)));
  const n = new THREE.Matrix3().getNormalMatrix(m);
  const v = new THREE.Vector3();
  for (let i = 0; i < b.pos.length; i += 3) {
    v.fromArray(b.pos, i).add(by).applyMatrix4(m).toArray(b.pos, i);
    v.fromArray(b.nor, i).applyMatrix3(n).normalize().toArray(b.nor, i);
  }
  a.add(b);
}

/** A boat's lines: her length and beam, the sheer's height amidships and its rise at bow and stern, her draught. */
export interface Lines {
  L: number;
  B: number;
  sheer: number;
  bow: number;
  stern: number;
  draft: number;
  /** The transom's width as a share of the beam (0: a stern as sharp as the bow). */
  transom: number;
  /** How full she is forward (0.4 full to 0.9 fine) and amidships down below (0.3 flat to 0.8 vee). */
  fine?: number;
  bilge?: number;
  /** The stem's rake (m, the sheer ahead of the forefoot). */
  rake?: number;
}

export interface Hull {
  /** The outside of her at `t` (0 stem to 1 stern) and `s` (0 keel to 1 sheer), starboard; `z` from -L/2 to L/2. */
  at(t: number, s: number, inside?: number): THREE.Vector3;
  half(t: number): number;
  sheer(t: number): number;
}

export function lines(o: Lines): Hull {
  const fine = o.fine ?? 0.62;
  const bilge = o.bilge ?? 0.42;
  const half = (t: number) => {
    const mid = 0.55;
    if (t < mid) return (o.B / 2) * Math.sin((Math.PI / 2) * (t / mid)) ** fine;
    const k = (t - mid) / (1 - mid);
    return (o.B / 2) * (1 - (1 - o.transom) * k ** (o.transom > 0 ? 2 : 1.8));
  };
  const sheer = (t: number) => o.sheer + (t < 0.55 ? o.bow * (1 - t / 0.55) ** 2 : o.stern * ((t - 0.55) / 0.45) ** 2);
  const keel = (t: number) => -o.draft + (t < 0.16 ? (o.draft + 0.1) * (1 - t / 0.16) ** 2.2 : 0) + (t > 0.72 ? o.draft * 0.75 * ((t - 0.72) / 0.28) ** 1.6 : 0);
  return {
    half,
    sheer,
    at(t, s, inside = 0) {
      // Fuller amidships, a plain vee at the ends.
      const end = Math.max(0, 1 - t / 0.42) ** 1.2 + (o.transom > 0 ? 0.25 : 1) * Math.max(0, (t - 0.7) / 0.3) ** 1.5;
      const p = bilge + (1.05 - bilge) * Math.min(1, end);
      const w = Math.max(0, half(t) - inside);
      const y = keel(t) + (sheer(t) - keel(t)) * s + inside * (1 - s);
      const stem = (o.rake ?? 0.35) * Math.max(0, 1 - t / 0.3) * (1 - s);
      return V(w * s ** p, y, -o.L / 2 + t * o.L + stem);
    },
  };
}

/**
 * Planks laid on her lines, each lapping the one below (`lap` m; 0: carvel, smooth), both sides. `rgb` by the strake and
 * the place. `from`: the lowest strake drawn, as a share of the depth.
 */
export function planks(a: Airframe, h: Hull, strakes: number, cuts: number, lap: number, rgb: (strake: number, p: THREE.Vector3) => RGB, inside = 0): void {
  for (const side of [1, -1]) {
    for (let k = 0; k < strakes; k++) {
      const [s0, s1] = [k / strakes, (k + 1) / strakes];
      const rows: THREE.Vector3[][] = [];
      for (let i = 0; i <= cuts; i++) {
        const t = i / cuts;
        const [p, q] = [h.at(t, s0, inside), h.at(t, s1, inside)];
        // The strake's lower edge stands proud over the one below.
        const grow = h.half(t) > 0.02 ? lap : 0;
        const lo = V((p.x + grow) * side, p.y, p.z);
        const hi = V(q.x * side, q.y, q.z);
        rows.push(lap ? [V(p.x * side, p.y, p.z), lo, hi] : [lo, hi]);
      }
      a.sheet(rows, false, (p) => rgb(k, p), (i) => (inside ? V(rows[i]![0]!.x + side * 9, rows[i]![0]!.y - 4, rows[i]![0]!.z) : V(0, h.sheer(i / cuts), rows[i]![0]!.z)));
    }
  }
}

/** Her transom: a flat board from side to side at the stern. */
export function transom(a: Airframe, h: Hull, rgb: RGB, inside = 0): void {
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= 8; k++) pts.push(h.at(1, k / 8, inside));
  const poly = [...pts.map((p) => V(-p.x, p.y, p.z)).reverse(), ...pts.slice(1)];
  const top = V(0, h.sheer(1), pts[8]!.z);
  for (let i = 0; i + 1 < poly.length; i++) a.tri(top, poly[i]!, poly[i + 1]!, V(0, 0, inside ? -1 : 1), V(0, 0, inside ? -1 : 1), V(0, 0, inside ? -1 : 1), rgb);
}

/** A rail along her sheer on both sides: a gunwale, a rubbing strake (`s` share of the depth). */
export function rail(a: Airframe, h: Hull, s: number, r: number, cuts: number, rgb: RGB, out = 0, t1 = 1): void {
  for (const side of [1, -1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= cuts; i++) {
      const p = h.at(0.003 + (i / cuts) * (t1 - 0.003), s);
      pts.push(V((p.x + out) * side, p.y, p.z));
    }
    a.tube(pts, r, 6, rgb);
  }
}

/** A level floor or deck inside her at height `y` between two places along her. */
export function floor(a: Airframe, h: Hull, y: number | ((t: number) => number), t0: number, t1: number, cuts: number, inset: number, rgb: (x: number, z: number) => RGB, boards = 6): void {
  const wide = (t: number, yy: number) => {
    // Out to where her side is at that height.
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 14; i++) {
      const m = (lo + hi) / 2;
      if (h.at(t, m).y < yy) lo = m;
      else hi = m;
    }
    return Math.max(0.01, h.at(t, hi).x - inset);
  };
  const up = V(0, 1, 0);
  for (let i = 0; i < cuts; i++) {
    const [ta, tb] = [t0 + ((t1 - t0) * i) / cuts, t0 + ((t1 - t0) * (i + 1)) / cuts];
    const [ya, yb] = typeof y === 'number' ? [y, y] : [y(ta), y(tb)];
    const [wa, wb] = [wide(ta, ya), wide(tb, yb)];
    const [za, zb] = [h.at(ta, 1).z, h.at(tb, 1).z];
    for (let b = 0; b < boards; b++) {
      const [u0, u1] = [-1 + (2 * b) / boards, -1 + (2 * (b + 1)) / boards];
      a.flat([V(u0 * wa, ya, za), V(u0 * wb, yb, zb), V(u1 * wb, yb, zb), V(u1 * wa, ya, za)], up, rgb(((u0 + u1) / 2) * wa, (za + zb) / 2));
    }
  }
}

/** A steel drum standing (`r`, `h`), its rolling hoops and bungs. */
export function oilDrum(a: Airframe, x: number, y: number, z: number, rgb: RGB, seg = 14, r = 0.29, h = 0.88): void {
  a.turn(V(x, y, z), V(0, 1, 0), [[0, r], [0.28 * h, r], [0.3 * h, r + 0.012], [0.33 * h, r], [0.64 * h, r], [0.67 * h, r + 0.012], [0.7 * h, r], [h, r], [h, r - 0.02], [h - 0.02, r - 0.03], [h - 0.02, 0.001]], seg, rgb);
}

/** A line hanging between two points, sagging `sag` m. */
export function hanging(p: THREE.Vector3, q: THREE.Vector3, sag: number, n = 10): THREE.Vector3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return p.clone().lerp(q, t).add(V(0, -4 * sag * t * (1 - t), 0));
  });
}

/** (enrich2) A box of its own size about its middle, turned by `rx`, `ry`, `rz` (radians) and set at `at`. */
export function turnedBox(a: Airframe, at: THREE.Vector3, size: readonly [number, number, number], rx: number, ry: number, rz: number, rgb: RGB): void {
  const b = new Airframe();
  b.shine = a.shine;
  const [w, h, l] = [size[0] / 2, size[1] / 2, size[2] / 2];
  b.box(-w, w, -h, h, -l, l, rgb);
  place(a, b, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(at));
}

/** (enrich2) A road wheel on the side `s`, its middle at `at`: a tyre with its shoulders and tread, a pressed disc, nuts, a hub. */
export function roadWheel(a: Airframe, at: THREE.Vector3, s: number, r: number, w: number, disc: RGB, near: boolean): void {
  const [rubber, dark, iron] = [hex(0x222220), hex(0x151514), hex(0x4a4843)];
  const [h, ax, rim] = [w / 2, V(s, 0, 0), r * 0.62];
  a.shine = G.matt;
  a.turn(at, ax, near ? [[-h, 0.02], [-h, rim], [-h + 0.02, r * 0.88], [-h + 0.045, r], [h - 0.045, r], [h - 0.02, r * 0.88], [h, rim]] : [[-h, 0.02], [-h, r * 0.9], [-h + 0.03, r], [h - 0.03, r], [h, rim]], near ? 28 : 8, (t) => mix(rubber, dark, Math.abs(t) < h - 0.05 ? 0.5 : 0.1));
  a.shine = G.paint;
  a.turn(at, ax, near
    ? [[h, rim], [h + 0.008, rim - 0.012], [h - 0.012, rim - 0.03], [h - 0.05, rim - 0.05], [h - 0.03, rim * 0.5], [h - 0.002, rim * 0.42], [h + 0.004, rim * 0.24], [h + 0.03, rim * 0.2], [h + 0.036, 0.001]]
    : [[h, rim], [h - 0.04, rim * 0.5], [h + 0.02, 0.001]], near ? 24 : 8, disc);
  if (!near) return;
  a.shine = G.matt;
  for (let k = 0; k < 30; k++) {
    const t = (k / 30) * Math.PI * 2;
    const c = at.clone().add(V(0, Math.cos(t) * (r - 0.003), Math.sin(t) * (r - 0.003)));
    a.tube([c.clone().add(V(-w * 0.34, 0, 0)), c.clone().add(V(w * 0.34, 0, 0))], 0.009, 3, dark);
  }
  a.shine = G.metal;
  for (let k = 0; k < 6; k++) {
    const t = (k / 6) * Math.PI * 2;
    a.turn(at.clone().add(V(s * (h - 0.015), Math.cos(t) * rim * 0.36, Math.sin(t) * rim * 0.36)), ax, [[0, 0.013], [0.024, 0.013], [0.024, 0.001]], 6, iron);
  }
}

/** (enrich2) A mudguard: an arc of sheet over a wheel, drawn on both faces, from angle `t0` to `t1` (0 level ahead, a half turn level behind). */
export function mudguard(a: Airframe, x0: number, x1: number, y: number, z: number, r: number, t0: number, t1: number, cuts: number, rgb: RGB): void {
  const q = (t: number, x: number, k = 0) => V(x, y + Math.sin(t) * (r + k), z - Math.cos(t) * (r + k));
  for (let i = 0; i < cuts; i++) {
    const [a0, a1] = [t0 + ((t1 - t0) * i) / cuts, t0 + ((t1 - t0) * (i + 1)) / cuts];
    const m = (a0 + a1) / 2;
    const n = V(0, Math.sin(m), -Math.cos(m));
    a.flat([q(a0, x0, 0.012), q(a1, x0, 0.012), q(a1, x1, 0.012), q(a0, x1, 0.012)], n, rgb);
    a.flat([q(a0, x0), q(a1, x0), q(a1, x1), q(a0, x1)], n.clone().negate(), mix(rgb, [0.02, 0.02, 0.02], 0.6));
    for (const [x, s] of [[x0, -1], [x1, 1]] as const) a.flat([q(a0, x, -0.02), q(a1, x, -0.02), q(a1, x, 0.012), q(a0, x, 0.012)], V(Math.sign(x1 - x0) * s, 0, 0), rgb);
  }
}
