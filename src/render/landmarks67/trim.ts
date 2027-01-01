import * as THREE from 'three';
import type { Kit } from '../landmarks';
import { Bits } from './close';
import type { Front } from './front';

/**
 * Gull Britannia: (fronts) the joiner's, the mason's and the smith's parts of a landmark's front, each drawn twice: flat
 * on the wall for the town's distances (into the fine kit, two triangles a piece, as oldHouses.ts has it), and as the
 * moulding it is for the near level (`kit.close`, ./close.ts). A builder calls one function for a window or a door and
 * need not think of either. Every piece takes the front's own frame: `u` along the wall, `y` m above datum, `v` out.
 */

export const GLASS = 0x1d2731;
export const LEADED = 0x2c3840;
export const IRON = 0x1b1c1e;
export const BRASS = 0x9a8a55;

export const frameOf = (F: Front): THREE.Matrix4 => F.m(0, 0, 0);

/** A flat piece on the front, its foot at `y`, centred at `u`. */
export function flat(K: Kit, F: Front, u: number, y: number, v: number, w: number, h: number, hex: number): void {
  if (w <= 0 || h <= 0) return;
  K.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), F.m(u, y, v), hex);
}

/** A flat many-sided piece in a frame (x along, y up): a gable's face, an arch's glass. */
export function sheet(K: Kit, M: THREE.Matrix4, pts: readonly (readonly [number, number])[], v: number, hex: number): void {
  K.add(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, v), M, hex);
}

/** The points of a segmental, round or pointed head over an opening `w` wide, from left springing to right. */
export function arc(u: number, spring: number, w: number, rise: number, n = 10): [number, number][] {
  const r = (w * w) / 4 / (2 * rise) + rise / 2;
  const half = Math.asin(Math.min(1, w / 2 / r));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = -half + (2 * half * i) / n;
    return [u + r * Math.sin(t), spring + rise - r + r * Math.cos(t)] as [number, number];
  });
}
/** The same for a two-centred (pointed) head or, with `rise` under half the width, a four-centred (Tudor) one. */
export function pointed(u: number, spring: number, w: number, rise: number, n = 6): [number, number][] {
  const side = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    // A quarter of an ellipse to a point: steep at the springing, near straight at the head.
    return [-(w / 2) * (1 - t), rise * (0.78 * Math.sqrt(1 - (1 - t) * (1 - t)) + 0.22 * t)] as const;
  });
  return [...side.map(([x, y]) => [u + x, spring + y] as [number, number]), ...side.slice(0, -1).reverse().map(([x, y]) => [u - x, spring + y] as [number, number])];
}

export interface Mullioned {
  /** Lights across. */
  n: number;
  /** A transom at this share of the height (0: none). */
  transom?: number;
  /** The joinery. */
  hex: number;
  /** How far the glass stands proud of the wall. */
  v?: number;
  /** Glazing bars in the lights over the transom: panes across and up in each. */
  top?: readonly [number, number];
  /** And in those under it. */
  low?: readonly [number, number];
  /** An architrave round it: its width and colour. */
  surround?: readonly [number, number];
  sill?: number;
  glass?: number;
  /** Sashes hung in the lower lights: a meeting rail. */
  sash?: boolean;
}

/** A window of `n` lights between mullions, `w` by `h` from its sill at `y`. */
export function mullioned(K: Kit, F: Front, u: number, y: number, w: number, h: number, o: Mullioned): void {
  const v = o.v ?? 0.03;
  const t = 0.075;
  const tr = o.transom ? y + h * o.transom : 0;
  if (o.surround) flat(K, F, u, y - 0.02, v - 0.01, w + 2 * o.surround[0], h + o.surround[0] + 0.02, o.surround[1]);
  flat(K, F, u, y, v, w, h, o.glass ?? GLASS);
  for (const s of [-1, 1]) flat(K, F, u + s * (w / 2 - t / 2), y, v + 0.02, t, h, o.hex);
  flat(K, F, u, y, v + 0.02, w, t, o.hex);
  flat(K, F, u, y + h - t, v + 0.02, w, t, o.hex);
  for (let i = 1; i < o.n; i++) flat(K, F, u - w / 2 + (w * i) / o.n, y, v + 0.02, t, h, o.hex);
  if (tr) flat(K, F, u, tr - t / 2, v + 0.02, w, t, o.hex);
  F.box(K, u, y - 0.13, v + 0.05, w + (o.surround ? 2 * o.surround[0] : 0) + 0.12, 0.12, 0.14, o.sill ?? o.surround?.[1] ?? o.hex);
  if (!K.close) return;
  const M = frameOf(F);
  const x0 = u - w / 2;
  const x1 = u + w / 2;
  const b = new Bits().box(x0, x0 + t, y, y + h, v, v + 0.1).box(x1 - t, x1, y, y + h, v, v + 0.1).box(x0, x1, y + h - t, y + h, v, v + 0.1, true).box(x0, x1, y, y + t, v, v + 0.1);
  if (tr) b.box(x0 + t, x1 - t, tr - t / 2, tr + t / 2, v, v + 0.1, true);
  for (let i = 1; i < o.n; i++) {
    const x = x0 + (w * i) / o.n;
    b.box(x - t / 2, x + t / 2, y + t, y + h - t, v, v + 0.115);
  }
  // Each light's own sash: a thin frame inside the mullions, and its bars.
  const lw = w / o.n;
  for (let i = 0; i < o.n; i++) {
    const a = x0 + lw * i + t * 0.7;
    const c = a + lw - t * 1.4;
    for (const [y0, y1, bars, low] of tr ? ([[y + t, tr - t / 2, o.low, true], [tr + t / 2, y + h - t, o.top, false]] as const) : ([[y + t, y + h - t, o.low, true]] as const)) {
      const f = 0.045;
      b.post(a, a + f, y0, y1, v, v + 0.05).post(c - f, c, y0, y1, v, v + 0.05).rail(a, c, y0, y0 + f + 0.02, v, v + 0.05).rail(a, c, y1 - f, y1, v, v + 0.05);
      if (low && o.sash) b.rail(a, c, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.025, v, v + 0.06);
      if (bars) b.bars(a, c, y0, y1, bars[0], bars[1], 0.024, v, v + 0.035);
    }
  }
  b.add(K.close, M, o.hex);
  if (o.surround) new Bits().frame(x0, x1, y, y + h, o.surround[0], v - 0.02, v + 0.12).add(K.close, M, o.surround[1]);
}

/** The near level of a sash already drawn flat: its architrave as a reveal, the sashes one behind the other, bars, sill. */
export function closeSash(K: Kit | undefined, F: Front, u: number, sill: number, w: number, h: number, across: number, down: number, o: { v?: number; frame?: number; surround?: number; t?: number; round?: boolean; sillHex?: number } = {}): void {
  if (!K) return;
  const M = frameOf(F);
  const v = o.v ?? 0.05;
  const joinery = o.frame ?? 0xf0ece0;
  const t = o.t ?? 0.13;
  const x0 = u - w / 2;
  const x1 = u + w / 2;
  const mid = sill + h / 2;
  const f = 0.055;
  const b = new Bits();
  // The upper sash stands forward of the lower.
  for (const [y0, y1, z, foot] of [[sill, mid + 0.02, 0.035, 0.09], [mid - 0.03, sill + h, 0.06, 0.05]] as const) {
    b.post(x0, x0 + f, y0, y1, v, v + z).post(x1 - f, x1, y0, y1, v, v + z).rail(x0, x1, y0, y0 + foot, v, v + z).rail(x0, x1, y1 - 0.05, y1, v, v + z);
    b.bars(x0 + f, x1 - f, y0 + foot, y1 - 0.05, across, Math.max(1, Math.round(down / 2)), 0.026, v, v + z - 0.012);
  }
  b.add(K, M, joinery);
  const s = new Bits();
  if (o.round) {
    s.box(x0 - t, x0, sill, sill + h, v - 0.03, v + 0.09).box(x1, x1 + t, sill, sill + h, v - 0.03, v + 0.09);
    s.run(arc(u, sill + h, w + t, (w + t) / 2 - 1e-3, 10), t, v - 0.03, v + 0.09);
    new Bits().rod([u, sill + h, v + 0.02], [u, sill + h + w / 2, v + 0.02], 0.015).add(K, M, joinery);
  } else s.frame(x0, x1, sill, sill + h, t, v - 0.03, v + 0.09);
  // The sill, with a drip under its nose.
  s.box(x0 - t - 0.05, x1 + t + 0.05, sill - 0.1, sill, v - 0.05, v + 0.13, true).box(x0 - t - 0.02, x1 + t + 0.02, sill - 0.15, sill - 0.1, v - 0.05, v + 0.06, true);
  s.add(K, M, o.surround ?? joinery);
}

/** The near level of a door leaf already drawn flat: raised panels in `rows` (from the foot, shares of its height), furniture, a step. */
export function closeDoor(K: Kit | undefined, F: Front, u: number, y: number, w: number, h: number, hex: number, o: { v?: number; cols?: number; rows?: readonly (readonly [number, number])[]; surround?: number; t?: number; overlight?: number; step?: number; hinge?: 1 | -1 } = {}): void {
  if (!K) return;
  const M = frameOf(F);
  const v = o.v ?? 0.05;
  const t = o.t ?? 0.14;
  const cols = o.cols ?? 2;
  const over = o.overlight ?? 0;
  const top = y + h + over;
  const leaf = new Bits();
  const edge = 0.1;
  const pw = (w - edge * (cols + 1)) / cols;
  for (const [a, b] of o.rows ?? [[0.07, 0.4], [0.47, 0.93]]) for (let i = 0; i < cols; i++) {
    const px = u - w / 2 + edge + i * (pw + edge) + pw / 2;
    leaf.frame(px - pw / 2 + 0.03, px + pw / 2 - 0.03, y + h * a + 0.03, y + h * b - 0.03, 0.03, v, v + 0.03, true);
    leaf.box(px - pw / 2 + 0.07, px + pw / 2 - 0.07, y + h * a + 0.07, y + h * b - 0.07, v, v + 0.022);
  }
  leaf.add(K, M, hex);
  if (o.surround !== undefined) {
    new Bits().frame(u - w / 2, u + w / 2, y, top, t, v - 0.03, v + 0.09).box(u - w / 2, u + w / 2, y + h, y + h + 0.07, v, v + (over ? 0.08 : 0)).add(K, M, o.surround);
  }
  const s = o.hinge ?? 1;
  // A knob, a knocker and a letter plate.
  new Bits().ball(u + s * (w / 2 - 0.07), y + 1.02, v + 0.06, 0.035).box(u - 0.12, u + 0.12, y + 0.98, y + 1.04, v, v + 0.035).box(u - 0.025, u + 0.025, y + h * 0.7, y + h * 0.7 + 0.13, v, v + 0.05).add(K, M, BRASS);
  if (o.step) new Bits().box(u - w / 2 - 0.2, u + w / 2 + 0.2, y - o.step, y, 0, 0.34).add(K, M, 0xa8a397);
}

/** A railing along the front's direction at `v` out, from u0 to u1: rails, standards and balusters (four triangles each). */
export function railing(K: Kit, F: Front, u0: number, u1: number, y: number, v: number, h: number, hex: number, o: { pitch?: number; panel?: 'x'; post?: number; cap?: boolean } = {}): void {
  F.box(K, (u0 + u1) / 2, y + h - 0.06, v, u1 - u0 + 0.06, 0.07, 0.08, hex);
  F.box(K, (u0 + u1) / 2, y + 0.1, v, u1 - u0, 0.05, 0.05, hex);
  const L = u1 - u0;
  const posts = Math.max(1, Math.round(L / (o.post ?? 1.6)));
  for (let i = 0; i <= posts; i++) F.box(K, u0 + (L * i) / posts, y, v, 0.09, h + (o.cap ? 0.08 : 0), 0.09, hex);
  const pitch = o.pitch ?? 0.2;
  const b = new Bits();
  const c = K.close ? new Bits() : undefined;
  for (let i = 0; i < posts; i++) {
    const a = u0 + (L * i) / posts + 0.045;
    const e = u0 + (L * (i + 1)) / posts - 0.045;
    if (o.panel === 'x') {
      b.run([[a, y + 0.15], [e, y + h - 0.06]], 0.035, v, v).run([[a, y + h - 0.06], [e, y + 0.15]], 0.035, v, v);
      c?.run([[a, y + 0.15], [e, y + h - 0.06]], 0.045, v - 0.02, v + 0.025).run([[a, y + h - 0.06], [e, y + 0.15]], 0.045, v - 0.02, v + 0.02).ball((a + e) / 2, y + h / 2 + 0.04, v + 0.02, 0.06);
      continue;
    }
    const n = Math.max(1, Math.round((e - a) / pitch));
    for (let j = 0; j < n; j++) {
      const x = a + ((e - a) * (j + 0.5)) / n;
      b.quad([x - 0.018, y + 0.12, v], [x + 0.018, y + 0.12, v], [x + 0.018, y + h - 0.05, v], [x - 0.018, y + h - 0.05, v]).quad([x + 0.018, y + 0.12, v], [x - 0.018, y + 0.12, v], [x - 0.018, y + h - 0.05, v], [x + 0.018, y + h - 0.05, v]);
      c?.rod([x, y + 0.12, v], [x, y + h - 0.05, v], 0.028, 3).ball(x, y + h * 0.55, v, 0.045);
    }
  }
  b.add(K, frameOf(F), hex);
  c?.add(K.close, frameOf(F), hex);
}

/** Shaped brackets under a balcony or a jetty: a quarter-round web from the wall out, at each u. */
export function brackets(K: Kit, F: Front, us: readonly number[], y: number, depth: number, drop: number, hex: number, w = 0.1): void {
  for (const u of us) {
    // Far: a wedge. Near: its curve.
    const n = K.close ? 5 : 1;
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * (Math.PI / 2);
      return n === 1 ? ([i ? depth : 0.04, i ? -0.06 : -drop] as const) : ([depth - (depth - 0.04) * Math.cos(t), -drop + (drop - 0.06) * Math.sin(t)] as const);
    });
    const b = new Bits();
    for (let i = 0; i < n; i++) {
      const [z0, y0] = pts[i]!;
      const [z1, y1] = pts[i + 1]!;
      for (const s of [-1, 1]) {
        const x = u + (s * w) / 2;
        const q = [[x, y + y0, z0], [x, y + y1, z1], [x, y, z1], [x, y, z0]];
        if (s < 0) b.quad(q[0]!, q[1]!, q[2]!, q[3]!);
        else b.quad(q[3]!, q[2]!, q[1]!, q[0]!);
      }
      b.quad([u - w / 2, y + y0, z0], [u + w / 2, y + y0, z0], [u + w / 2, y + y1, z1], [u - w / 2, y + y1, z1]);
    }
    b.add(K.close ?? K, frameOf(F), hex);
  }
}

/**
 * A gable's bargeboards on its verge, `v` out: far, the two boards (in the solid roof's place they are the builder's own);
 * near, a trellis of small lozenges under them, a moulding on them and a turned finial at the apex.
 */
export function bargeboards(K: Kit, F: Front, u: number, eaves: number, half: number, rise: number, v: number, hex: number, o: { deep?: number; finial?: number; zig?: boolean; iron?: boolean } = {}): void {
  const d = o.deep ?? 0.26;
  const M = frameOf(F);
  const apex: [number, number] = [u, eaves + rise];
  const len = Math.hypot(half, rise);
  const b = new Bits();
  for (const s of [-1, 1]) {
    const foot: [number, number] = [u + s * half, eaves];
    b.run(s < 0 ? [foot, apex] : [apex, foot], d, v - 0.04, v);
  }
  b.add(K, M, hex);
  const fh = o.finial ?? 0.9;
  if (fh) F.box(K, u, eaves + rise - 0.35, v, 0.09, fh + 0.35, 0.09, o.iron ? IRON : hex);
  const c = K.close;
  if (!c) return;
  const t = new Bits();
  const n = Math.max(3, Math.round(len / 0.3));
  for (const s of [-1, 1]) {
    // Along the rake from the foot: `r` its share, `k` metres square to it inwards.
    const at = (r: number, k: number): [number, number] => [u + s * half * (1 - r) - (s * k * rise) / len, eaves + rise * r - (k * half) / len];
    const line = s < 0 ? [at(0, -d * 0.36), at(1, -d * 0.36)] : [at(1, -d * 0.36), at(0, -d * 0.36)];
    t.run(line, 0.06, v, v + 0.045);
    for (let i = 0; i < n; i++) {
      const a = at((i + 0.05) / (n + 0.6), d * 0.4);
      const m = at((i + 0.5) / (n + 0.6), d * 0.4 + 0.2);
      const e = at((i + 0.95) / (n + 0.6), d * 0.4);
      t.run([a, m, e], 0.035, v - 0.03, v);
      if (o.zig) t.run([at((i + 0.05) / (n + 0.6), d * 0.3), at((i + 0.5) / (n + 0.6), -d * 0.15), at((i + 0.95) / (n + 0.6), d * 0.3)], 0.03, v, v + 0.03);
    }
  }
  if (fh && !o.iron) t.ball(u, eaves + rise + fh, v, 0.1).ball(u, eaves + rise + fh * 0.62, v, 0.075).ball(u, eaves + rise - 0.42, v, 0.09);
  t.add(c, M, hex);
  if (fh && o.iron) {
    // A flower in wrought iron: four petals and a point.
    const f = new Bits();
    const y = eaves + rise + fh;
    for (const s of [-1, 1]) f.run([[u, y - 0.32], [u + s * 0.17, y - 0.12], [u + s * 0.07, y + 0.02], [u, y - 0.1]], 0.028, v - 0.012, v + 0.012).run([[u, y - 0.55], [u + s * 0.12, y - 0.45], [u + s * 0.14, y - 0.33]], 0.022, v - 0.01, v + 0.01);
    f.rod([u, y, v], [u, y + 0.22, v], 0.02, 4, 0.004).add(c, M, IRON);
  }
}

/** Crested ridge tiles from p to q (e, n) at `y`. */
export function cresting(K: Kit, p: readonly [number, number], q: readonly [number, number], y: number, hex: number): void {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const brg = (Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / Math.PI;
  // Gull Britannia: (oddments, item 13) fired clay that has stood in a coal town since about 1880: sooted, and no two tiles alike.
  // As new, two ridges of it were a red comb across File 1's first frame.
  const aged = (k: number) => {
    const t = 0.62 + 0.16 * (Math.abs(Math.sin(k * 12.9898 + L) * 43758.5453) % 1);
    const soot = [0x46, 0x41, 0x3a];
    return [16, 8, 0].reduce((v, b, i) => v | (Math.round(soot[i]! * t + ((hex >> b) & 255) * (1 - t)) << b), 0);
  };
  K.box((p[0] + q[0]) / 2, y - 0.02, (p[1] + q[1]) / 2, 0.16, 0.1, L, brg, aged(-1));
  for (let k = 0, n = Math.max(1, Math.round(L / 0.45)); k < n; k++) {
    const f = (k + 0.5) / n;
    K.box(p[0] + (q[0] - p[0]) * f, y + 0.07, p[1] + (q[1] - p[1]) * f, 0.05, 0.17, 0.27, brg, aged(k));
  }
}

/** A cast-iron rainwater pipe down a front from under its gutter, with a hopper and holderbats (near level only). */
export function downpipe(K: Kit, F: Front, u: number, y0: number, y1: number, hex: number, v = 0.03): void {
  const c = K.close;
  if (!c) return;
  const b = new Bits().rod([u, y0, v + 0.07], [u, y1 - 0.3, v + 0.07], 0.042, 6).box(u - 0.13, u + 0.13, y1 - 0.34, y1 - 0.08, v, v + 0.2, true).rod([u, y0 + 0.02, v + 0.07], [u, y0 - 0.02, v + 0.24], 0.045, 6);
  for (let y = y0 + 0.5; y < y1 - 0.5; y += 1.8) b.box(u - 0.075, u + 0.075, y, y + 0.07, v, v + 0.125, true);
  b.add(c, frameOf(F), hex);
}

/** A gutter along a front's eaves on its brackets (near level only: the far roof has its fascia). */
export function gutter(K: Kit, F: Front, u0: number, u1: number, y: number, v: number, hex: number): void {
  const c = K.close;
  if (!c) return;
  const b = new Bits();
  const pts = Array.from({ length: 5 }, (_, i) => {
    const t = Math.PI * (1 + i / 4);
    return [v + 0.07 + 0.07 * Math.cos(t), y + 0.08 + 0.08 * Math.sin(t)] as const;
  });
  for (let i = 0; i < 4; i++) b.quad([u0, pts[i]![1], pts[i]![0]], [u1, pts[i]![1], pts[i]![0]], [u1, pts[i + 1]![1], pts[i + 1]![0]], [u0, pts[i + 1]![1], pts[i + 1]![0]]);
  b.box(u0, u1, y + 0.07, y + 0.095, v + 0.12, v + 0.15);
  for (let u = u0 + 0.4; u < u1; u += 0.95) b.box(u - 0.015, u + 0.015, y - 0.05, y + 0.08, v - 0.02, v + 0.1, true);
  b.add(c, frameOf(F), hex);
}

/** Long and short dressed stones up a corner or a jamb, `side` 1 where the wall runs on to greater u. */
export function quoins(K: Kit, F: Front, u: number, side: 1 | -1, y0: number, y1: number, hex: number, long = 0.46, short = 0.28, h = 0.3, v = 0.02): void {
  const c = K.close ? new Bits() : undefined;
  let k = 0;
  for (let y = y0; y < y1 - 0.08; y += h, k++) {
    const w = k % 2 ? short : long;
    const top = Math.min(y + h - 0.02, y1);
    flat(K, F, u + (side * w) / 2, y, v, w, top - y, hex);
    c?.box(Math.min(u, u + side * w), Math.max(u, u + side * w), y, top, 0, v + 0.03);
  }
  c?.add(K.close, frameOf(F), hex);
}

/** A tall brick stack: a base with a moulded head, and `n` shafts of eight sides with their caps and pots. Solid. */
export function tallStack(kit: Kit, e: number, n: number, bearing: number, foot: number, shoulder: number, top: number, count: number, hex: number, star = false): void {
  const w = 0.62;
  const l = count * 0.66 + 0.1;
  kit.box(e, foot, n, w + 0.1, shoulder - foot, l, bearing, hex);
  kit.box(e, shoulder - 0.12, n, w + 0.24, 0.16, l + 0.14, bearing, hex);
  const t = (bearing * Math.PI) / 180;
  for (let i = 0; i < count; i++) {
    const o = (i - (count - 1) / 2) * 0.66;
    const at = (y: number) => new THREE.Matrix4().makeRotationY(-t).setPosition(e + Math.sin(t) * o, y, -(n + Math.cos(t) * o));
    if (star) for (const k of [0, 1]) kit.add(new THREE.BoxGeometry(0.44, top - shoulder, 0.44).rotateY((k * Math.PI) / 4), at((shoulder + top) / 2), hex);
    else kit.add(new THREE.CylinderGeometry(0.25, 0.25, top - shoulder, 8, 1, true), at((shoulder + top) / 2), hex);
    for (const [y, r, h] of [[top - 0.34, 0.31, 0.12], [top - 0.2, 0.36, 0.2]] as const) kit.add(new THREE.CylinderGeometry(r, r - 0.05, h, 8), at(y + h / 2), hex);
    kit.add(new THREE.CylinderGeometry(0.1, 0.13, 0.34, 6, 1, true), at(top + 0.17), 0xa45a3c);
  }
}
