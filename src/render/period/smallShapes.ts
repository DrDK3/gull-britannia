/**
 * Gull Britannia (agent things): shapes for the small things a player sees from a metre: a sheet of paper that curls
 * and has its lines printed in its own triangles, a ribbon or a label laid on a curved face, a tube along a path, a
 * colour worked out at every corner, and a few capitals and figures made of strokes for things that have no picture to
 * print from. Nothing here is hung before the thing it is on: it is that thing's own surface, or lies on it.
 *
 * Every shape is an ordinary geometry, facing outwards, some with their own `color` attribute (linear).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = new THREE.Color();

/** The height of a surface over (x, z). */
export type Height = (x: number, z: number) => number;
export type P3 = readonly [number, number, number];

/** A geometry with a colour at every corner, worked from where it is and which way it faces (sRGB hex). */
export function tinted(g: THREE.BufferGeometry, f: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number): THREE.BufferGeometry {
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    C.setHex(f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)), THREE.SRGBColorSpace);
    c.set([C.r, C.g, C.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** The same a triangle at a time, from its middle: an edge between two colours is a clean one. The normals stay smooth. */
export function tintedFaces(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const t = g.index ? g.toNonIndexed() : g;
  if (t !== g) g.dispose();
  const p = t.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i + 2 < p.count; i += 3) {
    const mid = (k: 'getX' | 'getY' | 'getZ') => (p[k](i) + p[k](i + 1) + p[k](i + 2)) / 3;
    C.setHex(f(mid('getX'), mid('getY'), mid('getZ')), THREE.SRGBColorSpace);
    for (let q = 0; q < 3; q++) c.set([C.r, C.g, C.b], (i + q) * 3);
  }
  t.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return t;
}

/** Between two colours (sRGB hex), `t` of the way. */
export function mix(a: number, b: number, t: number): number {
  const u = Math.min(1, Math.max(0, t));
  const ch = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * u) << s;
  return ch(16) | ch(8) | ch(0);
}

/** A number in 0..1 from two others: the same every time (no random stream is read for a drawing). */
export function speck(i: number, j = 0): number {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Even steps from a to b, n of them (n + 1 figures). */
export const steps = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** Triangles being gathered with a normal and, if wanted, a colour a corner. */
class Tris {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];

  v(p: P3, n: P3, hex?: number): void {
    this.pos.push(...p);
    this.nor.push(...n);
    if (hex !== undefined) {
      C.setHex(hex, THREE.SRGBColorSpace);
      this.col.push(C.r, C.g, C.b);
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    if (this.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}

const EPS = 5e-4;
function upAt(h: Height, x: number, z: number, down: boolean): P3 {
  const dx = (h(x + EPS, z) - h(x - EPS, z)) / (2 * EPS);
  const dz = (h(x, z + EPS) - h(x, z - EPS)) / (2 * EPS);
  const l = Math.hypot(dx, 1, dz) * (down ? -1 : 1);
  return [-dx / l, 1 / l, -dz / l];
}

/**
 * A sheet over the grid `xs` × `zs` at the height `h`, seen from both sides: its top in `colour(i, j)` a cell (so a
 * line of print is a row of the sheet's own cells), its under side in `back` on every other line of the grid (no under
 * side if `back` is negative). It has no thickness: a side is drawn only from the side it is seen from, so the two
 * never fight.
 */
export function sheet(xs: readonly number[], zs: readonly number[], h: Height, colour: (i: number, j: number) => number, back: number): THREE.BufferGeometry {
  const t = new Tris();
  const side = (us: readonly number[], vs: readonly number[], down: boolean, hex: (i: number, j: number) => number) => {
    for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < us.length; i++) {
      const q: [number, number][] = [[us[i]!, vs[j]!], [us[i]!, vs[j + 1]!], [us[i + 1]!, vs[j + 1]!], [us[i + 1]!, vs[j]!]];
      for (const k of down ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) t.v([q[k]![0], h(...q[k]!), q[k]![1]], upAt(h, ...q[k]!, down), hex(i, j));
    }
  };
  side(xs, zs, false, colour);
  const half = (a: readonly number[]) => a.filter((_, i) => i % 2 === 0 || i === a.length - 1);
  if (back >= 0) side(half(xs), half(zs), true, () => back);
  return t.build();
}

/**
 * A typed page's cells: `rows` lines of print between margins, each a run of words of its own lengths. Gives the grid
 * and which cells are ink. `top` leaves a head clear.
 */
export function typed(x0: number, x1: number, z0: number, z1: number, rows: number, o: { cols?: number; margin?: number; top?: number; foot?: number; seed?: number; thick?: number } = {}): { xs: number[]; zs: number[]; ink: (i: number, j: number) => boolean } {
  const cols = o.cols ?? 6;
  const mx = o.margin ?? (x1 - x0) * 0.13;
  const top = o.top ?? (z1 - z0) * 0.18;
  const foot = o.foot ?? (z1 - z0) * 0.12;
  const xs = [x0, ...steps(x0 + mx, x1 - mx, cols), x1];
  const pitch = (z1 - z0 - top - foot) / rows;
  const zs = [z0];
  for (let r = 0; r < rows; r++) zs.push(z0 + top + r * pitch, z0 + top + (r + (o.thick ?? 0.34)) * pitch);
  zs.push(z1);
  const seed = o.seed ?? 1;
  return {
    xs,
    zs,
    ink: (i, j) => {
      if (j % 2 === 0 || i === 0 || i === cols + 1) return false;
      const r = (j - 1) / 2;
      // A paragraph's last line is short; a gap here and there is a space between words.
      const last = cols - ((r + seed) % 3 === 2 ? 1 + Math.floor(speck(r, seed) * (cols - 2)) : 0);
      return i <= last;
    },
  };
}

/**
 * Something thin laid on a surface: the four corners (x, z, in turn round it) are joined by an even grid, `t` thick
 * over the surface `h`, with sides down to it. A ribbon, a label, a flap, a printed band.
 */
export function laid(c: readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]], nu: number, nv: number, t: number, h: Height): THREE.BufferGeometry {
  const T = new Tris();
  const at = (u: number, v: number): [number, number] => [
    (c[0][0] * (1 - u) + c[1][0] * u) * (1 - v) + (c[3][0] * (1 - u) + c[2][0] * u) * v,
    (c[0][1] * (1 - u) + c[1][1] * u) * (1 - v) + (c[3][1] * (1 - u) + c[2][1] * u) * v,
  ];
  const [a, b, d] = [at(0, 0), at(1, 0), at(0, 1)];
  // Which way round the corners were given, so that the top is always up.
  const turn = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0;
  const quad = (p: readonly P3[], n: (q: P3) => P3) => {
    for (const k of turn ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) T.v(p[k]!, n(p[k]!));
  };
  const up = (u: number, v: number): P3 => {
    const [x, z] = at(u, v);
    return [x, h(x, z) + t, z];
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) quad([up(i / nu, j / nv), up((i + 1) / nu, j / nv), up((i + 1) / nu, (j + 1) / nv), up(i / nu, (j + 1) / nv)], (q) => upAt(h, q[0], q[2], false));
  const side = (u0: number, v0: number, u1: number, v1: number) => {
    const [p, q] = [up(u0, v0), up(u1, v1)];
    const s = turn ? -1 : 1;
    const l = Math.hypot(q[2] - p[2], q[0] - p[0]) || 1;
    const n: P3 = [(s * (q[2] - p[2])) / l, 0, (-s * (q[0] - p[0])) / l];
    quad([[p[0], p[1] - t, p[2]], [q[0], q[1] - t, q[2]], q, p], () => n);
  };
  for (let i = 0; i < nu; i++) {
    side(i / nu, 0, (i + 1) / nu, 0);
    side((nu - i) / nu, 1, (nu - i - 1) / nu, 1);
  }
  for (let j = 0; j < nv; j++) {
    side(1, j / nv, 1, (j + 1) / nv);
    side(0, (nv - j) / nv, 0, (nv - j - 1) / nv);
  }
  return T.build();
}

/** A ring (or a disc, r0 = 0) laid on a surface, `t` over it, its outer edge brought down to it. */
export function laidRing(cx: number, cz: number, r0: number, r1: number, seg: number, t: number, h: Height, wobble = 0): THREE.BufferGeometry {
  const T = new Tris();
  const p = (r: number, k: number, up: number): P3 => {
    const a = (k / seg) * Math.PI * 2;
    const q = r * (1 + wobble * (r > r0 ? speck(k % seg, 3) - 0.5 : 0));
    const [x, z] = [cx + Math.cos(a) * q, cz + Math.sin(a) * q];
    return [x, h(x, z) + up, z];
  };
  const n = (q: P3) => upAt(h, q[0], q[2], false);
  for (let k = 0; k < seg; k++) {
    const [a, b, c, d] = [p(r0, k, t), p(r1, k, t), p(r1, k + 1, t), p(r0, k + 1, t)];
    if (r0 > 0) for (const q of [a, c, b, a, d, c]) T.v(q, n(q));
    else for (const q of [a, c, b]) T.v(q, n(q));
    if (t > 0.0012) {
      const [e, f] = [p(r1, k, 0), p(r1, k + 1, 0)];
      const out = (q: P3): P3 => {
        const l = Math.hypot(q[0] - cx, q[2] - cz) || 1;
        return [(q[0] - cx) / l, 0, (q[2] - cz) / l];
      };
      for (const q of [b, c, f, b, f, e]) T.v(q, out(q));
    }
  }
  return T.build();
}

/** A tube along a path of points, its radius `r(u)` along it (0 to 1), `flat` narrowing it top to bottom. */
export function sweep(path: readonly P3[], r: (u: number) => number, seg = 6, o: { extra?: number; flat?: number; caps?: boolean } = {}): THREE.BufferGeometry {
  const curve = path.length > 2 ? new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, 'centripetal') : undefined;
  const n = (path.length - 1) * (1 + (o.extra ?? 0));
  const at = (u: number) => curve?.getPoint(u) ?? new THREE.Vector3(...path[0]!).lerp(new THREE.Vector3(...path[1]!), u);
  const pos: number[] = [];
  const idx: number[] = [];
  let side: THREE.Vector3 | undefined;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = at(u);
    const d = at(Math.min(1, u + 0.01)).sub(at(Math.max(0, u - 0.01))).normalize();
    // Carried along from ring to ring, so the tube does not twist.
    side = (side ?? new THREE.Vector3(0, Math.abs(d.y) > 0.9 ? 0 : 1, Math.abs(d.y) > 0.9 ? 1 : 0).cross(d)).clone();
    side.addScaledVector(d, -side.dot(d)).normalize();
    const up = d.clone().cross(side);
    const q = r(u);
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      const v = p.clone().addScaledVector(side, Math.cos(a) * q).addScaledVector(up, Math.sin(a) * q * (o.flat ?? 1));
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < n; i++) for (let s = 0; s < seg; s++) {
    const [a, b] = [i * seg + s, i * seg + ((s + 1) % seg)];
    idx.push(a, b, a + seg, b, b + seg, a + seg);
  }
  if (o.caps !== false) for (const e of [0, 1]) {
    const p = at(e);
    const c = pos.length / 3;
    pos.push(p.x, p.y, p.z);
    for (let s = 0; s < seg; s++) {
      const [a, b] = [e * n * seg + s, e * n * seg + ((s + 1) % seg)];
      idx.push(c, e ? a : b, e ? b : a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ strokes

/** Capitals and figures as strokes on a cell 4 wide and 6 high, x,y pairs, a stroke a word. */
const STROKES: Readonly<Record<string, string>> = {
  A: '0,0,2,6,4,0 1,2,3,2', B: '0,0,0,6,3,6,3.6,4.6,3,3.2,0,3.2 3,3.2,4,1.7,3,0,0,0', C: '4,5,3,6,1,6,0,5,0,1,1,0,3,0,4,1', D: '0,0,0,6,2.4,6,4,4.4,4,1.6,2.4,0,0,0',
  E: '4,6,0,6,0,0,4,0 0,3.1,3,3.1', F: '4,6,0,6,0,0 0,3.1,3,3.1', G: '4,5,3,6,1,6,0,5,0,1,1,0,3,0,4,1,4,2.8,2.4,2.8', H: '0,0,0,6 4,0,4,6 0,3.1,4,3.1', I: '2,0,2,6', J: '3,6,3,1,2,0,1,0,0,1',
  K: '0,0,0,6 4,6,0,2.6 1.4,3.8,4,0', L: '0,6,0,0,4,0', M: '0,0,0,6,2,2.6,4,6,4,0', N: '0,0,0,6,4,0,4,6', O: '1,0,0,1,0,5,1,6,3,6,4,5,4,1,3,0,1,0', P: '0,0,0,6,3,6,4,5,4,3.8,3,2.8,0,2.8',
  Q: '1,0,0,1,0,5,1,6,3,6,4,5,4,1,3,0,1,0 2.4,1.6,4.2,-0.4', R: '0,0,0,6,3,6,4,5,4,3.8,3,2.9,0,2.9 2,2.9,4,0', S: '4,5,3,6,1,6,0,5,0,4,1,3.2,3,2.8,4,2,4,1,3,0,1,0,0,1', T: '0,6,4,6 2,6,2,0', U: '0,6,0,1,1,0,3,0,4,1,4,6',
  V: '0,6,2,0,4,6', W: '0,6,1,0,2,4,3,0,4,6', X: '0,0,4,6 0,6,4,0', Y: '0,6,2,3,4,6 2,3,2,0', Z: '0,6,4,6,0,0,4,0',
  0: '1,0,0,1,0,5,1,6,3,6,4,5,4,1,3,0,1,0', 1: '1,5,2,6,2,0', 2: '0,5,1,6,3,6,4,5,4,4,0,0,4,0', 3: '0,6,4,6,2,3.4,3.4,3.2,4,2,4,1,3,0,1,0,0,1', 4: '3,0,3,6,0,2,4,2', 5: '4,6,0,6,0,3.4,3,3.4,4,2.4,4,1,3,0,1,0,0,1',
  6: '3.6,6,1.4,5,0,3,0,1,1,0,3,0,4,1,4,2.4,3,3.4,0.4,3.2', 7: '0,6,4,6,1.4,0', 8: '1,3.2,0,4.2,0,5,1,6,3,6,4,5,4,4.2,3,3.2,1,3.2,0,2.2,0,1,1,0,3,0,4,1,4,2.2,3,3.2', 9: '4,3.4,1,2.8,0,3.8,0,5,1,6,3,6,4,5,4,3,2.4,0',
  // The Russian letters that the English ones have not; А, В, К, О, С and Т are drawn as their likenesses.
  Г: '0,0,0,6,4,6', И: '0,6,0,0,4,6,4,0', Й: '0,6,0,0,4,6,4,0 1.2,7.4,2.8,7.4', Л: '0,0,1,1,1.4,6,4,6,4,0', П: '0,0,0,6,4,6,4,0', У: '0,6,2,2.8 4,6,1.6,0,0.4,0', Ч: '0,6,0,3.6,1,2.8,4,2.8 4,6,4,0',
  Ш: '0,6,0,0,4,0,4,6 2,6,2,0', Ф: '2,6,2,0 1.2,5,0.2,4,0.2,2.6,1.2,1.6,2.8,1.6,3.8,2.6,3.8,4,2.8,5,1.2,5', Ы: '0,6,0,0,1.6,0,2.4,0.8,2.4,2.2,1.6,3,0,3 4,6,4,0',
  '-': '0.6,3,3.4,3', '.': '1.8,0,2.2,0.3', '/': '0,0,4,6',
};

const LIKE: Readonly<Record<string, string>> = { А: 'A', В: 'B', К: 'K', О: 'O', Р: 'P', С: 'C', Т: 'T' };

/** Gull Britannia: (signs) whether every character of `text` has its strokes (one that has none is drawn as a gap). */
export const hasStrokes = (text: string): boolean => [...text].every((ch) => ch === ' ' || !!(STROKES[ch] ?? STROKES[LIKE[ch] ?? '']));

/**
 * Words in strokes: flat, facing +z, their middle at nothing, `h` high, a stroke `w` of the height wide. For a word a
 * player reads from a few metres on something that has only colours at its corners. Two triangles a stroke.
 */
export function lettering(text: string, h: number, w = 0.15, widest = Infinity): THREE.BufferGeometry {
  const s = h / 6;
  const pitch = 4 + w * 6 + 1.1;
  const long = (text.length * pitch - 1.1) * s;
  const sx = Math.min(1, widest / long);
  const half = (w * 6) / 2;
  const T = new Tris();
  const n: P3 = [0, 0, 1];
  [...text].forEach((ch, k) => {
    for (const run of (STROKES[ch] ?? STROKES[LIKE[ch] ?? ''] ?? '').split(' ')) {
      const q = run ? run.split(',').map(Number) : [];
      for (let i = 0; i + 3 < q.length; i += 2) {
        const [x0, y0, x1, y1] = [q[i]!, q[i + 1]!, q[i + 2]!, q[i + 3]!];
        const l = Math.hypot(x1 - x0, y1 - y0);
        const [dx, dy] = [(x1 - x0) / l, (y1 - y0) / l];
        // Run on by a little at each end so that the corners close.
        const e = half * 0.55;
        const put = (a: number, b: number): P3 => [((a + half + k * pitch) * s - long / 2) * sx, (b - 3) * s * (1 - w * 0.5), 0];
        const [a, b] = [[x0 - dx * e, y0 - dy * e], [x1 + dx * e, y1 + dy * e]] as const;
        const c = [put(a[0]! + dy * half, a[1]! - dx * half), put(b[0]! + dy * half, b[1]! - dx * half), put(b[0]! - dy * half, b[1]! + dx * half), put(a[0]! - dy * half, a[1]! + dx * half)];
        for (const j of [0, 1, 2, 0, 2, 3]) T.v(c[j]!, n);
      }
    }
  });
  return T.build();
}

/** Lay something flat that faces +z (lettering) on a surface: x stays, its up becomes −z about (x, z), `t` over it. */
export function layOn(g: THREE.BufferGeometry, x: number, z: number, t: number, h: Height, turn = 0): THREE.BufferGeometry {
  g.rotateX(-Math.PI / 2);
  if (turn) g.rotateY(turn);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [a, b] = [p.getX(i) + x, p.getZ(i) + z];
    p.setXYZ(i, a, h(a, b) + t, b);
  }
  return g;
}

// ------------------------------------------------------------------ many small things in one mesh

/** Small things gathered into one geometry with a `color` at every corner, so that a stall or a boat is one draw. */
export class Pile {
  readonly geos: THREE.BufferGeometry[] = [];
  /** The one the next things are varied by. */
  k = 0;
  add(g: THREE.BufferGeometry, hex: number | ((x: number, y: number, z: number) => number)): this {
    const c = g.getAttribute('color') ? g : tinted(g, typeof hex === 'number' ? () => hex : hex);
    const n = c.index ? c.toNonIndexed() : c;
    for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(a)) n.deleteAttribute(a);
    this.geos.push(n);
    return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, hex: number, turn = 0): this {
    return this.add(new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z), hex);
  }
  cyl(r1: number, r0: number, h: number, seg: number, x: number, y: number, z: number, hex: number, open = false): this {
    return this.add(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open).translate(x, y, z), hex);
  }
  /** A small round thing (8 triangles; `fine` a rounder one), its shade its own. */
  lump(r: number, x: number, y: number, z: number, a: number, b: number, s: P3 = [1, 1, 1], fine = false): this {
    const q = this.k++;
    const g: THREE.BufferGeometry = fine ? new THREE.SphereGeometry(r, 7, 5) : new THREE.OctahedronGeometry(r);
    // Eight faces lit as a ball is: its normals are the way out from its middle.
    if (!fine) {
      const p = g.getAttribute('position');
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) g.getAttribute('normal').setXYZ(i, ...v.fromBufferAttribute(p, i).normalize().toArray());
    }
    g.scale(...s).rotateY(q * 1.7).translate(x, y, z);
    return this.add(g, mix(a, b, speck(q, 3)));
  }
  /** All of it, merged. */
  build(): THREE.BufferGeometry {
    return mergeGeometries(this.geos)!;
  }
}
