/**
 * Gull Britannia (agent sams, O-102: "please improve graphic fidelity of SAM sights"): what the missile batteries are
 * drawn with. The aircraft's kit (src/gull/view/heliKit.ts Airframe: lofts, turned parts, tubes, foils, a gloss a
 * vertex) and over it what a site wants of steel, earth and wire: bevelled boxes, plates cut to an outline with holes
 * in them, ribbons and heaps that follow the ground, and `put`, which sets a piece drawn in its own frame down in the
 * site's.
 *
 * A piece's own frame: metres, x to its right, y up, −z the way its bearing points, the ground (or its deck) at y = 0.
 */
import * as THREE from 'three';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';

export type V3 = THREE.Vector3;
export type P2 = readonly [number, number];
export const V = (x: number, y: number, z: number): V3 => new THREE.Vector3(x, y, z);

/** How much is drawn: 2 near to on the higher presets, 1 near to on the low one, 0 from the middle distance on. */
export type Fine = 0 | 1 | 2;

/** An sRGB colour as the site is painted (linear, let down as the town's kit lets its own down: src/render/landmarks.ts). */
export function ink(hex: number, k = 0.72): RGB {
  const c = new THREE.Color().setHex(hex, THREE.SRGBColorSpace);
  return [c.r * k, c.g * k, c.b * k];
}
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const dim = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];

/** A number from 0 to 1 by place: the same every time it is asked (no random stream). */
export function hash(x: number, y = 0, z = 0): number {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** Gloss: 0 matt paint; a polished ram and glass alone shine (CLAUDE.md, "A matt surface takes no mirror of the sky"). */
export const SHINE = { matt: 0, rod: 0.5, glass: 0.95, brass: 0.42 } as const;

/** What `put` does to a vertex's colour by where it lies in the piece's own frame. */
export type Shade = (rgb: RGB, x: number, y: number, z: number, ny: number) => RGB;

/** Dust and mud thrown up from the ground, and less light under a thing: laid on as a piece is set down. */
export function weather(mud: RGB, top = 1.1, most = 0.5): Shade {
  return (c, x, y, z, ny) => {
    const low = Math.max(0, 1 - y / top);
    const patch = 0.7 + 0.6 * hash(Math.round(x * 2.3), Math.round(y * 3.1), Math.round(z * 2.1));
    const k = Math.min(0.85, most * low * low * patch);
    const under = ny < -0.4 ? 0.62 : 1;
    return dim(mix(c, mud, k), under);
  };
}

let plainly = false;
/** The low preset's near level (`Fine` 1): cases without their bevels, bars and turned parts with fewer faces. */
export function plainWork(on: boolean): void {
  plainly = on;
}

export class Body extends Airframe {
  override tube(pts: readonly V3[], r: number | readonly number[], round: number, rgb: RGB): void {
    super.tube(pts, r, plainly ? Math.min(round, 4) : round, rgb);
  }

  override turn(...a: Parameters<Airframe['turn']>): void {
    if (plainly) a[3] = Math.min(a[3], 9);
    super.turn(...a);
  }

  /** A triangle with a colour a corner: ground worn from one thing to another. */
  triC(p: readonly V3[], n: V3, c: readonly RGB[]): void {
    const [a, b, d] = [p[0]!, p[1]!, p[2]!];
    const [ux, uy, uz, vx, vy, vz] = [b.x - a.x, b.y - a.y, b.z - a.z, d.x - a.x, d.y - a.y, d.z - a.z];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (x * x + y * y + z * z < 1e-14) return;
    for (const i of x * n.x + y * n.y + z * n.z < 0 ? [0, 2, 1] : [0, 1, 2]) {
      this.pos.push(p[i]!.x, p[i]!.y, p[i]!.z);
      this.nor.push(n.x, n.y, n.z);
      this.col.push(...c[i]!);
      this.gloss.push(this.shine);
    }
  }

  /** Set another skin down in this one, through a matrix (turned and moved, not sheared). */
  put(o: Airframe, m: THREE.Matrix4, shade?: Shade): void {
    const e = m.elements;
    const k = 1 / Math.cbrt(Math.abs(m.determinant()));
    for (let i = 0; i < o.pos.length; i += 3) {
      const [x, y, z] = [o.pos[i]!, o.pos[i + 1]!, o.pos[i + 2]!];
      this.pos.push(e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, e[2]! * x + e[6]! * y + e[10]! * z + e[14]!);
      const [a, b, c] = [o.nor[i]!, o.nor[i + 1]!, o.nor[i + 2]!];
      this.nor.push((e[0]! * a + e[4]! * b + e[8]! * c) * k, (e[1]! * a + e[5]! * b + e[9]! * c) * k, (e[2]! * a + e[6]! * b + e[10]! * c) * k);
      const rgb: RGB = [o.col[i]!, o.col[i + 1]!, o.col[i + 2]!];
      this.col.push(...(shade ? shade(rgb, x, y, z, b) : rgb));
      this.gloss.push(o.gloss[i / 3]!);
    }
  }

  /** Everything added from here on by `draw`, at this gloss. */
  shiny(g: number, draw: () => void): void {
    const was = this.shine;
    this.shine = g;
    draw();
    this.shine = was;
  }

  /** A box by its middle and full sizes. */
  cube(x: number, y: number, z: number, w: number, h: number, l: number, rgb: RGB): void {
    this.box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - l / 2, z + l / 2, rgb);
  }

  /** A box whose edges are taken off by `b` (m): a pressed or welded case catches the light along them. */
  bevel(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, b: number, rgb: RGB, bottom = true): void {
    if (plainly) return this.box(x0, x1, y0, y1, z0, z1, rgb);
    const c = V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] as const;
    // The corner nearest (sx, sy, sz) on the face of axis `a`.
    const pt = (s: readonly number[], a: number) => V(c.x + s[0]! * (h[0] - (a === 0 ? 0 : b)), c.y + s[1]! * (h[1] - (a === 1 ? 0 : b)), c.z + s[2]! * (h[2] - (a === 2 ? 0 : b)));
    const unit = (s: readonly number[]) => V(s[0]!, s[1]!, s[2]!).normalize();
    for (let a = 0; a < 3; a++) {
      const [p, q] = [(a + 1) % 3, (a + 2) % 3];
      for (const s of [-1, 1]) {
        if (a === 1 && s < 0 && !bottom) continue;
        const at = (i: number, j: number) => {
          const v = [0, 0, 0];
          v[a] = s;
          v[p] = i;
          v[q] = j;
          return pt(v, a);
        };
        const n = [0, 0, 0];
        n[a] = s;
        this.flat([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], unit(n), rgb);
      }
      // The edge along axis a, between the faces of p and q.
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        const v = (k: number) => {
          const x = [0, 0, 0];
          x[a] = k;
          x[p] = s;
          x[q] = t;
          return x;
        };
        const n = v(0);
        this.flat([pt(v(-1), p), pt(v(1), p), pt(v(1), q), pt(v(-1), q)], unit(n), rgb);
      }
    }
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) {
      const s = [i, j, k];
      this.flat([pt(s, 0), pt(s, 1), pt(s, 2)], unit(s), rgb);
    }
  }

  /**
   * A plate cut to an outline, from `a` to `b` through its thickness, with holes in it. `at` turns the outline's two
   * axes and the thickness into the frame: an outline in (z, y) through x is `plateX`.
   */
  plate(outline: readonly P2[], a: number, b: number, at: (u: number, v: number, t: number) => V3, rgb: RGB, holes: readonly (readonly P2[])[] = [], edge = true): void {
    const v2 = (r: readonly P2[]) => r.map(([x, y]) => new THREE.Vector2(x, y));
    const [out, hs] = [v2(outline), holes.map(v2)];
    const ccw = (r: THREE.Vector2[], on: boolean) => (THREE.ShapeUtils.isClockWise(r) === on ? r.reverse() : r);
    ccw(out, true);
    hs.forEach((h) => ccw(h, false));
    const all = [...out, ...hs.flat()];
    const tris = THREE.ShapeUtils.triangulateShape(out, hs);
    const o = at(0, 0, 0);
    const n = at(0, 0, 1).sub(o);
    for (const t of tris) for (const [w, s] of [[b, 1], [a, -1]] as const) {
      const d = n.clone().multiplyScalar(s * Math.sign(b - a));
      const [p, q, r] = t.map((k) => at(all[k!]!.x, all[k!]!.y, w)) as [V3, V3, V3];
      this.tri(p, q, r, d, d, d, rgb);
    }
    if (!edge) return;
    for (const r of [out, ...hs]) for (let i = 0; i < r.length; i++) {
      const [p, q] = [r[i]!, r[(i + 1) % r.length]!];
      const m = at(q.y - p.y, -(q.x - p.x), 0).sub(o).normalize();
      this.flat([at(p.x, p.y, a), at(q.x, q.y, a), at(q.x, q.y, b), at(p.x, p.y, b)], m, rgb);
    }
  }
  /** A plate in (z, y), its thickness from x0 to x1. */
  plateX(outline: readonly P2[], x0: number, x1: number, rgb: RGB, holes: readonly (readonly P2[])[] = []): void {
    this.plate(outline, x0, x1, (z, y, x) => V(x, y, z), rgb, holes);
  }
  /** A plate in (x, y), its thickness from z0 to z1. */
  plateZ(outline: readonly P2[], z0: number, z1: number, rgb: RGB, holes: readonly (readonly P2[])[] = []): void {
    this.plate(outline, z0, z1, (x, y, z) => V(x, y, z), rgb, holes);
  }
  /** A plate in plan (x, z), its thickness from y0 to y1. */
  plateY(outline: readonly P2[], y0: number, y1: number, rgb: RGB, holes: readonly (readonly P2[])[] = []): void {
    this.plate(outline, y0, y1, (x, z, y) => V(x, y, z), rgb, holes);
  }

  /** A straight round bar. */
  rod(a: V3, b: V3, r: number, rgb: RGB, round = 8): void {
    this.tube([a, b], r, round, rgb);
  }

  /** A wire of three thin faces through points: no ends. */
  wire(pts: readonly V3[], r: number, rgb: RGB): void {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!];
      const d = V(0, 0, 0).subVectors(b, a).normalize();
      const u = V(0, 0, 0).crossVectors(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize();
      const w = V(0, 0, 0).crossVectors(d, u);
      const k = [0, 1, 2].map((j) => u.clone().multiplyScalar(Math.cos((j * 2 * Math.PI) / 3 + 0.5)).addScaledVector(w, Math.sin((j * 2 * Math.PI) / 3 + 0.5)));
      for (let j = 0; j < 3; j++) {
        const [p, q] = [k[j]!, k[(j + 1) % 3]!];
        const at = (o: V3, x: V3) => o.clone().addScaledVector(x, r);
        this.tri(at(a, p), at(b, p), at(b, q), p, p, q, rgb);
        this.tri(at(a, p), at(b, q), at(a, q), p, q, q, rgb);
      }
    }
  }

  /**
   * A dished reflector about the axis that points `face` from `at` (its lip's middle): lip radius r, `deep` m deep, the
   * inside and the back each its own colour.
   */
  dish(at: V3, face: V3, r: number, deep: number, seg: number, inside: RGB, back: RGB, rings = 4): void {
    const f = face.clone().normalize();
    const prof: P2[] = Array.from({ length: rings + 1 }, (_, i) => [-deep * (1 - (i / rings) ** 2), Math.max(1e-4, (r * i) / rings)]);
    // The hollow is seen from ahead: its profile taken from the lip inwards.
    this.turn(at, f, prof.slice().reverse(), seg, inside);
    this.turn(at, f, [...prof.map(([a, q]): P2 => [a - 0.03, q]), [0.012, r + 0.012], [0.0, r]], seg, back);
  }

  /** A row of bolt heads round a ring about y. */
  bolts(y: number, r: number, count: number, size: number, rgb: RGB): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      const s = size / 2;
      const top = [V(x - s, y + s, z - s), V(x - s, y + s, z + s), V(x + s, y + s, z + s), V(x + s, y + s, z - s)];
      this.flat(top, V(0, 1, 0), rgb);
      const [ox, oz] = [Math.sign(x) || 1, Math.sign(z) || 1];
      this.flat([V(x + ox * s, y, z - s), V(x + ox * s, y, z + s), V(x + ox * s, y + s, z + s), V(x + ox * s, y + s, z - s)], V(ox, 0, 0), rgb);
      this.flat([V(x - s, y, z + oz * s), V(x + s, y, z + oz * s), V(x + s, y + s, z + oz * s), V(x - s, y + s, z + oz * s)], V(0, 0, oz), rgb);
    }
  }
}

/** A round outline of `n` points: a lightening hole, a drum's end. */
export const circle = (x: number, y: number, r: number, n = 8): P2[] => Array.from({ length: n }, (_, i): P2 => [x + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r]);

/** A piece's place in its site: `at` (x east, z south of the site's middle), its base's height, its bearing (deg). */
export function placed(x: number, y: number, z: number, bearing: number): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(x, y, z);
}
