/**
 * Round "airnavy": paint on a skin. A marking (a star, a number, a window, a panel line) is not a shape hung before the
 * body: it is the body's own triangles, cut along the marking's edges and coloured, so it follows whatever curve is
 * under it, can neither float off it nor sink into it, and never fights it for the same depth at a distance (the
 * helicopters' belly stars were flat stars hung under a round belly: the owner, 23 December 2026, "the star beneath it
 * appears to be floating").
 *
 * A marking is drawn in a plane of its own (u right, v up: a `Decal`'s frame) and thrown onto the skin along the
 * plane's normal, as paint through a stencil held against it.
 */
import * as THREE from 'three';
import type { RGB } from './jetModels';

/** Triangles as three arrays: what jetModels' Builder has, and (if it has them) a normal and a gloss a vertex. */
export interface Skin {
  readonly pos: number[];
  readonly col: number[];
  readonly nor?: number[];
  readonly gloss?: number[];
}

/** The plane a marking is drawn in: its middle, its right and its up (unit vectors), looked at from the outside. */
export interface Frame {
  at: THREE.Vector3;
  u: THREE.Vector3;
  v: THREE.Vector3;
}

/** One convex piece of a marking (either way round), its paint, and how it shines (0 matt to 1 glass). */
export interface Patch {
  pts: readonly (readonly [number, number])[];
  rgb: RGB;
  gloss?: number;
  /** How thickly it is laid on (1, the default, covers; less lets the paint under it through: soot, dirt, a shadow); or that by the place in the frame, so that a stain thins to nothing at its edge. */
  mix?: number | ((u: number, v: number) => number);
  /**
   * Laid over the skin this thick (m) instead of cut into it: for a line or a stain, which needs no clean edge in the
   * skin under it and so costs only its own triangles. Its corners are on the skin, `over` proud of it.
   */
  over?: number;
  /**
   * Only on faces that look at the frame's front. A word is given this: laid on a thin board through both its faces, it
   * read backwards on the back of the board (the siren's notice, the ice-cream van's roof boards).
   */
  front?: boolean;
}

/** How thick a line laid over the skin is (m): under what the eye or the depth buffer can tell from paint near to. */
export const LAID = 0.004;

/** A vertex on its way through the knife: u, v, then position, colour, normal, gloss. */
type Vert = number[];
const U = 0;
const P = 2;
const C = 5;
const N = 8;
const G = 11;
const D = 12;

/** The part of a convex polygon on the left of the line a→b (`keep` 1) or on its right (−1). */
function half(poly: readonly Vert[], ax: number, ay: number, bx: number, by: number, keep: 1 | -1): Vert[] {
  const out: Vert[] = [];
  const side = (p: Vert) => keep * ((bx - ax) * (p[U + 1]! - ay) - (by - ay) * (p[U]! - ax));
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const [sp, sq] = [side(p), side(q)];
    if (sp >= 0) out.push(p);
    if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) {
      const t = sp / (sp - sq);
      out.push(p.map((x, k) => x + (q[k]! - x) * t));
    }
  }
  return out;
}

/** The part of a convex polygon in front of the paint's back plane (`keep` 1) or behind it (−1). */
function beyond(poly: readonly Vert[], keep: 1 | -1): Vert[] {
  if (poly.every((p) => keep * p[D]! >= 0)) return poly.slice();
  if (poly.every((p) => keep * p[D]! <= 0)) return [];
  const out: Vert[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    if (keep * p[D]! >= 0) out.push(p);
    if (p[D]! * q[D]! < 0) {
      const t = p[D]! / (p[D]! - q[D]!);
      out.push(p.map((x, k) => x + (q[k]! - x) * t));
    }
  }
  return out;
}

function area(poly: readonly Vert[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    a += p[0]! * q[1]! - q[0]! * p[1]!;
  }
  return a / 2;
}

/** A piece with a patch's paint on it. */
function coat(piece: readonly Vert[], c: Patch): Vert[] {
  return piece.map((p) => {
    const m = typeof c.mix === 'function' ? c.mix(p[U]!, p[U + 1]!) : (c.mix ?? 1);
    const q = p.slice();
    for (let k = 0; k < 3; k++) q[C + k] = p[C + k]! + (c.rgb[k]! - p[C + k]!) * m;
    q[G] = p[G]! + ((c.gloss ?? 0) - p[G]!) * m;
    return q;
  });
}

/** What of a convex piece lies inside a patch's outline (anticlockwise). */
function within(piece: Vert[], pts: Patch['pts']): Vert[] {
  let rest = piece;
  for (let e = 0; e < pts.length && rest.length > 2; e++) {
    const [a, b] = [pts[e]!, pts[(e + 1) % pts.length]!];
    rest = half(rest, a[0], a[1], b[0], b[1], 1);
  }
  return rest;
}

/** A piece lifted `by` metres off the skin, along its normals. */
function lift(piece: Vert[], by: number): Vert[] {
  for (const q of piece) for (let k = 0; k < 3; k++) q[P + k] = q[P + k]! + q[N + k]! * by;
  return piece;
}

/** Slivers smaller than this (m²) are dropped: a third of a square millimetre. */
const SLIVER = 3e-7;

/**
 * Paint `patches` on the skin from outside, through the frame `f`: every triangle in front of the plane `depth` metres
 * behind the frame's (what is further back is the body's other side) is cut along the patches' edges. With `into`, the
 * pieces inside go there and are gone from the skin (a pane of glass set in its opening).
 */
export function paint(s: Skin, f: Frame, patches: readonly Patch[], depth = 1, into?: Skin): void {
  const n = new THREE.Vector3().crossVectors(f.u, f.v).normalize();
  // Each patch anticlockwise in (u, v), and its box.
  const cuts = patches.map((p) => {
    const poly = p.pts.map(([x, y]) => [x, y] as Vert);
    const pts = area(poly) < 0 ? [...p.pts].reverse() : p.pts;
    const xs = pts.map((q) => q[0]);
    const ys = pts.map((q) => q[1]);
    return { ...p, pts, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  const { pos, col, nor, gloss } = s;
  const [pos0, col0, nor0, gloss0] = [pos.slice(), col.slice(), nor?.slice(), gloss?.slice()];
  pos.length = 0;
  col.length = 0;
  if (nor) nor.length = 0;
  if (gloss) gloss.length = 0;
  const put = (to: Skin, poly: readonly Vert[], paintOf?: Patch) => {
    for (let i = 1; i < poly.length - 1; i++) {
      for (const p of [poly[0]!, poly[i]!, poly[i + 1]!]) {
        to.pos.push(p[P]!, p[P + 1]!, p[P + 2]!);
        if (paintOf) to.col.push(...paintOf.rgb);
        else to.col.push(p[C]!, p[C + 1]!, p[C + 2]!);
        to.nor?.push(p[N]!, p[N + 1]!, p[N + 2]!);
        to.gloss?.push(paintOf ? (paintOf.gloss ?? 0) : p[G]!);
      }
    }
  };
  for (let t = 0; t < pos0.length; t += 9) {
    const tri: Vert[] = [];
    let front = -Infinity;
    for (let k = 0; k < 3; k++) {
      const i = t + k * 3;
      const [x, y, z] = [pos0[i]! - f.at.x, pos0[i + 1]! - f.at.y, pos0[i + 2]! - f.at.z];
      front = Math.max(front, x * n.x + y * n.y + z * n.z);
      tri.push([
        x * f.u.x + y * f.u.y + z * f.u.z, x * f.v.x + y * f.v.y + z * f.v.z,
        pos0[i]!, pos0[i + 1]!, pos0[i + 2]!, col0[i]!, col0[i + 1]!, col0[i + 2]!,
        nor0?.[i] ?? 0, nor0?.[i + 1] ?? 0, nor0?.[i + 2] ?? 0, gloss0?.[i / 3] ?? 0, x * n.x + y * n.y + z * n.z + depth,
      ]);
    }
    // Which patches could touch it: a triangle none of them reaches stays whole.
    const [us, vs] = [tri.map((p) => p[U]!), tri.map((p) => p[U + 1]!)];
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    // Seen from the frame's front a face that looks at it is wound anticlockwise (u × v is the frame's normal).
    const facing = area(tri) > 0;
    const near = front > -depth && Math.abs(area(tri)) > SLIVER ? cuts.filter((c) => (facing || !c.front) && u1 > c.x0 && u0 < c.x1 && v1 > c.y0 && v0 < c.y1) : [];
    if (!near.length) {
      put(s, tri);
      continue;
    }
    // Nothing but lines laid over it: the triangle stays whole under them.
    if (near.every((c) => c.over)) {
      put(s, tri);
      const top = beyond(tri, 1);
      for (const c of near) {
        const rest = within(top, c.pts);
        if (rest.length > 2 && Math.abs(area(rest)) > SLIVER) put(s, lift(coat(rest, c), c.over!));
      }
      continue;
    }
    // What lies behind the plane is the body's other side: cut off at the plane, and left as it is.
    const behind = beyond(tri, -1);
    const laid: Vert[][] = [];
    let pieces: Vert[][] = behind.length > 2 ? [beyond(tri, 1)] : [tri];
    if (behind.length > 2) put(s, behind);
    if (pieces[0]!.length > 2) {
      for (const c of near) {
        const next: Vert[][] = [];
        for (const piece of pieces) {
          let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
          for (const p of piece) {
            x0 = Math.min(x0, p[0]!);
            x1 = Math.max(x1, p[0]!);
            y0 = Math.min(y0, p[1]!);
            y1 = Math.max(y1, p[1]!);
          }
          if (x1 <= c.x0 || x0 >= c.x1 || y1 <= c.y0 || y0 >= c.y1) {
            next.push(piece);
            continue;
          }
          // Cut round the patch, edge by edge: what falls outside an edge is skin still, what is left is the patch's.
          let rest: Vert[] = piece;
          const off: Vert[][] = [];
          for (let e = 0; e < c.pts.length && rest.length > 2; e++) {
            const [a, b] = [c.pts[e]!, c.pts[(e + 1) % c.pts.length]!];
            const out = half(rest, a[0], a[1], b[0], b[1], -1);
            if (out.length > 2 && Math.abs(area(out)) > SLIVER) off.push(out);
            rest = half(rest, a[0], a[1], b[0], b[1], 1);
          }
          if (rest.length < 3 || Math.abs(area(rest)) <= SLIVER) {
            next.push(piece); // missed it after all: left whole
            continue;
          }
          if (c.over) {
            next.push(piece);
            laid.push(lift(coat(rest, c), c.over));
            continue;
          }
          next.push(...off);
          if (into) put(into, rest, c);
          else next.push(coat(rest, c));
        }
        pieces = next;
      }
    }
    for (const p of [...pieces, ...laid]) if (p.length > 2) put(s, p);
  }
}

/** A frame on the machine's side (`side` +1 starboard, −1 port) at height y and station z: u runs to the reader's right. */
export function sideFrame(side: number, y: number, z: number): Frame {
  return { at: new THREE.Vector3(0, y, z), u: new THREE.Vector3(0, 0, -side), v: new THREE.Vector3(0, 1, 0) };
}

/** A frame under the belly at station z: looked at from below, the machine's nose up the page. */
export function bellyFrame(z: number, y = 0): Frame {
  return { at: new THREE.Vector3(0, y, z), u: new THREE.Vector3(-1, 0, 0), v: new THREE.Vector3(0, 0, -1) };
}

const RED: RGB = [0.78, 0.07, 0.06];
const WHITE: RGB = [0.94, 0.94, 0.92];
/** The paints a marking is known by (the tests look for them). */
export const MARK_RED = RED;
export const MARK_WHITE = WHITE;

/** A red star outlined in white, `r` m from its middle to a point (the outline a quarter more), point up. */
export function starPatches(r: number): Patch[] {
  const ring = (k: number) => Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    const q = (i % 2 === 0 ? 1 : 0.4) * k;
    return [Math.sin(a) * q, Math.cos(a) * q] as const;
  });
  // The white star first, then the red one over it: each a pentagon and its five points.
  return [[r * 1.25, WHITE] as const, [r, RED] as const].flatMap(([k, rgb]) => {
    const p = ring(k);
    const at = (i: number) => p[i % 10]!;
    return [{ pts: [at(1), at(3), at(5), at(7), at(9)], rgb }, ...[0, 2, 4, 6, 8].map((i) => ({ pts: [at(i + 9), at(i), at(i + 1)], rgb }))];
  });
}

/** Seven segments of a stencilled digit, in a cell 0.6 wide by 1 high (u right, v up). */
const SEGS: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abfgcd' };
const SEG_AT: Record<string, [number, number, number, number]> = {
  a: [0, 1, 0.6, 1],
  b: [0.6, 1, 0.6, 0.5],
  c: [0.6, 0.5, 0.6, 0],
  d: [0, 0, 0.6, 0],
  e: [0, 0.5, 0, 0],
  f: [0, 1, 0, 0.5],
  g: [0, 0.5, 0.6, 0.5],
};

/** A number stencilled `h` m high, its middle at the frame's: a stroke for every segment of each digit. */
export function numberPatches(num: string, h: number, rgb: RGB): Patch[] {
  const w = 0.055 * h;
  const out: Patch[] = [];
  num.split('').forEach((ch, i) => {
    const u0 = (i - num.length / 2) * 0.85 * h + 0.125 * h;
    for (const s of SEGS[ch] ?? '') {
      const [u1, v1, u2, v2] = SEG_AT[s]!;
      // A stroke stops short of the strokes it meets, as a stencil's does.
      const gap = 1.35 * w;
      const [xa, xb] = [u0 + Math.min(u1, u2) * h, u0 + Math.max(u1, u2) * h];
      const [ya, yb] = [(Math.min(v1, v2) - 0.5) * h, (Math.max(v1, v2) - 0.5) * h];
      const flat = ya === yb;
      const [x0, x1, y0, y1] = flat ? [xa + gap, xb - gap, ya - w, ya + w] : [xa - w, xa + w, ya + gap * 0.2, yb - gap * 0.2];
      out.push({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], rgb });
    }
  });
  return out;
}
