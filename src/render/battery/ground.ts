/**
 * Gull Britannia (agent sams, O-102): the batteries' ground: the banks and the sandbag walls about the launchers, the
 * track with its ruts, the cables and the boards over them, the duckboards, the fire point, the camouflage net on the
 * hill, the wire, the gate and the sentry's box.
 *
 * Everything is in the site's own frame: x east and z south of its middle, y over the ground at its middle. The solid
 * under a bank and a wall is the plan's (src/gull/game/battery.ts): the drawing keeps within 0.15 m of it wherever a
 * gull can stand, which is why a bank has a step half way up it, as the plan's two boxes have. All the rest here is
 * drawing only: a gull goes through the net and the wire.
 */
import { REVET_SINK, revetmentArcs, revetmentFoot, type BatterySite, type Piece } from '../../gull/game/battery';
import type { RGB } from '../../gull/view/jetModels';
import { Body, V, dim, hash, ink, mix, placed, weather, type Fine, type P2, type V3 } from './kit';
import { drum } from './vans';

export const TURF = ink(0x4c5a30);
const TURF2 = ink(0x5d6636);
const DRY = ink(0x7d774c);
/** A bank from half a mile: its turf, its worn places and its dry crest in one. */
export const BANK_FAR = mix(mix(TURF, TURF2, 0.4), ink(0x6e5c40), 0.18);
export const EARTH = ink(0x6e5c40);
const TRACK = ink(0x8f8572);
const RUT = ink(0x5d5240);
const BAG = [ink(0xa69872), ink(0x968a66), ink(0xb0a37e), ink(0x8b8062)] as const;
const SAND = ink(0xc2b184);
const SHADE = ink(0x4c4534);
const BLACK = ink(0x232323);
const RUBBER = ink(0x1e1e1e);
const CONCRETE = ink(0x8a877e);
const WIRE = ink(0x55524e);
const WOOD = ink(0x8a7656);
const RED = ink(0xa8322a);
const WHITE = ink(0xe2ded2);
const DEEP = ink(0x3a4630);
const GREEN = ink(0x56664a);
const NET = [ink(0x4b5a34), ink(0x6b6a42), ink(0x39452b), ink(0x7a6d4a)] as const;
const ROPE = ink(0x6d6750);

/** The ground's height (y) at a place in the site's frame. */
export type Lie = (x: number, z: number) => number;

const rad = (d: number) => (d * Math.PI) / 180;
/** A place `r` out from (x, z) on a compass bearing. */
const out = (x: number, z: number, b: number, r: number): P2 => [x + Math.sin(rad(b)) * r, z - Math.cos(rad(b)) * r];

// ------------------------------------------------------------------ the banks and the walls

type Revet = Extract<Piece, { kind: 'revetment' }>;

/** A bank's section from its inner foot to its outer: radius, height over its foot, and how much earth shows. */
const BANK: readonly (readonly [number, number, number])[] = [[7.32, -0.3, 0.9], [7.6, 0.72, 0.8], [7.74, 1.06, 0.62], [7.98, 1.18, 0.5], [8.26, 1.3, 0.55], [8.42, 1.92, 0.6], [8.62, 2.3, 0.22], [9.0, 2.41, 0.06], [9.55, 2.46, 0], [10.1, 2.4, 0.03], [10.42, 2.25, 0.05], [10.66, 1.72, 0.12], [10.86, 1.3, 0.1], [11.25, 1.19, 0.03], [11.55, 1.0, 0.02], [11.95, 0.34, 0.04], [12.3, -0.3, 0.1]];
const pick = (fine: Fine): number[] => (fine === 2 ? BANK.map((_, i) => i) : fine === 1 ? [0, 1, 3, 4, 6, 8, 10, 12, 14, 16] : [0, 2, 4, 6, 9, 12, 14, 16]);

/** The foot along a revetment's arc as a smooth line: each segment's own at its middle, eased over the joints. */
function footLine(p: Revet, ground: (e: number, n: number) => number, y0: number): { from: number; to: number; at: (b: number) => number } {
  const arcs = revetmentArcs(p);
  const feet = arcs.map((a) => revetmentFoot(p, a.bearing, a.arc, ground)! + REVET_SINK - y0);
  const arc = arcs[0]!.arc;
  const from = arcs[0]!.bearing - arc / 2;
  return {
    from,
    to: from + arc * arcs.length,
    at: (b) => {
      const k = (b - from) / arc - 0.5;
      const i = Math.max(0, Math.min(arcs.length - 1, Math.floor(k)));
      const j = Math.min(arcs.length - 1, i + 1);
      const t = Math.max(0, Math.min(1, (k - i - 0.32) / 0.36));
      return feet[i]! + (feet[j]! - feet[i]!) * t * t * (3 - 2 * t);
    },
  };
}

/** An earth bank: turfed over, worn to the earth at its mouth, on its inner face and where the crew cross it. */
export function bank(k: Body, p: Revet, x: number, z: number, ground: (e: number, n: number) => number, y0: number, fine: Fine): void {
  const F = footLine(p, ground, y0);
  const rows = pick(fine);
  const n = Math.round(((F.to - F.from) / 280) * (fine === 2 ? 52 : fine === 1 ? 26 : 18));
  const nose = [[-5.2, 0.02], [-3.9, 0.42], [-2.2, 0.8], [-0.8, 0.97]] as const;
  const cols: { b: number; h: number }[] = [
    ...nose.map(([d, h]) => ({ b: F.from + d + 1.6, h })),
    ...Array.from({ length: n + 1 }, (_, i) => ({ b: F.from + 1.6 + ((F.to - F.from - 3.2) * i) / n, h: 1 })),
    ...nose.map(([d, h]) => ({ b: F.to - d - 1.6, h })).reverse(),
  ];
  const mid = (F.from + F.to) / 2 + 40 * (hash(x, z) - 0.5);
  const pts: V3[][] = [];
  const rgb: RGB[][] = [];
  for (const c of cols) {
    const foot = F.at(c.b);
    const row: V3[] = [];
    const paint: RGB[] = [];
    for (const i of rows) {
      const [r0, h0, bare] = BANK[i]!;
      const q = hash(Math.round(c.b * 3), i, Math.round(x));
      const r = r0 + (fine ? (q - 0.5) * 0.08 : 0);
      const [px, pz] = out(x, z, c.b, r);
      // Its ends run down to the turf; its foot goes in under it.
      const h = h0 < 0 ? h0 : h0 * c.h + (fine ? (hash(i, Math.round(c.b * 3)) - 0.5) * 0.07 : 0);
      row.push(V(px, foot + h, pz));
      const end = Math.max(0, 1 - Math.min(c.b - F.from, F.to - c.b) / 13);
      // One worn place over the back of it, where the crew go up to look.
      const path = Math.max(0, 1 - Math.abs(c.b - mid) / 3.4);
      const worn = Math.min(1, bare + end * 0.9 + path * 0.8 + (q - 0.6) * 0.3);
      const turf = mix(mix(TURF, TURF2, hash(i * 3, Math.round(c.b / 3))), DRY, h0 > 2.2 ? 0.3 * q : 0.12 * q);
      paint.push(mix(turf, dim(EARTH, 0.85 + 0.3 * q), Math.max(0, worn)));
    }
    pts.push(row);
    rgb.push(paint);
  }
  skin(k, pts, rgb, (i, j) => { const [ax, az] = out(x, z, cols[i]!.b, 9.7); const c = pts[i]![j]!; return V(c.x - ax, 0, c.z - az); });
}

/** A sheet of ground through rows of points, a colour a point, its light worked from the shape; faces turned up or out. */
function skin(k: Body, pts: readonly (readonly V3[])[], rgb: readonly (readonly RGB[])[], away?: (i: number, j: number) => V3): void {
  const [n, m] = [pts.length, pts[0]!.length];
  const nor = pts.map((row, i) => row.map((_, j) => {
    const a = V(0, 0, 0).subVectors(pts[Math.min(n - 1, i + 1)]![j]!, pts[Math.max(0, i - 1)]![j]!);
    const b = V(0, 0, 0).subVectors(pts[i]![Math.min(m - 1, j + 1)]!, pts[i]![Math.max(0, j - 1)]!);
    const c = a.cross(b).normalize();
    const w = away?.(i, j);
    if (c.y < -0.05 || (Math.abs(c.y) <= 0.05 && w && c.dot(w) < 0)) c.negate();
    return c;
  }));
  const face = (q: readonly (readonly [number, number])[]) => {
    const p = q.map(([i, j]) => pts[i]![j]!);
    const f = V(0, 0, 0).subVectors(p[1]!, p[0]!).cross(V(0, 0, 0).subVectors(p[2]!, p[0]!));
    const sum = q.reduce((s, [i, j]) => s.add(nor[i]![j]!), V(0, 0, 0));
    const o = f.dot(sum) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const t of o) {
      const [i, j] = q[t]!;
      const v = p[t]!;
      const u = nor[i]![j]!;
      k.pos.push(v.x, v.y, v.z);
      k.nor.push(u.x, u.y, u.z);
      k.col.push(...rgb[i]![j]!);
      k.gloss.push(0);
    }
  };
  for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) {
    face([[i - 1, j - 1], [i, j - 1], [i, j]]);
    face([[i - 1, j - 1], [i, j], [i - 1, j]]);
  }
}

/** One filled bag lying along `u`, its face out along `f`, `up` over it: a pillow of eight faces, its seam at one end. */
function bag(k: Body, c: V3, u: V3, f: V3, up: V3, l: number, h: number, d: number, rgb: RGB): void {
  const at = (i: number, j: number): V3 => {
    const a = [-0.5, 0.04, 0.5][i]!;
    const end = i === 1 ? 1 : 0.74;
    const v = [-0.5, 0, 0.5][j]! * end;
    const o = (j === 1 ? 1 : 0.62) * end;
    return c.clone().addScaledVector(u, a * l).addScaledVector(up, v * h).addScaledVector(f, o * d);
  };
  const n = (i: number, j: number): V3 => f.clone().addScaledVector(u, [-0.9, 0, 0.9][i]!).addScaledVector(up, [-0.75, 0, 0.75][j]!).normalize();
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const [a, b, e, g] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as [[number, number], [number, number], [number, number], [number, number]];
    const tone = j ? rgb : dim(rgb, 0.78);
    k.tri(at(...a), at(...b), at(...e), n(...a), n(...b), n(...e), tone);
    k.tri(at(...a), at(...e), at(...g), n(...a), n(...e), n(...g), tone);
  }
}

/** A sandbag wall: laid in bond, each course breaking joint with the one under it, sagging, a few of them split. */
export function bags(k: Body, p: Revet, x: number, z: number, ground: (e: number, n: number) => number, y0: number, fine: Fine): void {
  const R = p.spec;
  const F = footLine(p, ground, y0);
  const COURSES = 5;
  const ch = R.height / COURSES;
  const arcM = rad(F.to - F.from);
  // The wall's two faces lean in a hand from foot to top.
  const face = (side: number, t: number) => (side > 0 ? R.outer - 0.12 - 0.12 * t : R.inner + 0.08 + 0.1 * t);
  const sag = (b: number) => (hash(Math.round(b / 7), x) - 0.5) * 0.07;
  // The heart of it, dark, behind the bags' joints; plainly, the wall itself.
  const heart: V3[][] = [];
  const paint: RGB[][] = [];
  const cols = fine === 2 ? 40 : fine === 1 ? 26 : 20;
  const inset = fine === 2 ? 0.09 : 0;
  const steps = fine === 1 ? [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1] : [0, 0.5, 1];
  for (let i = 0; i <= cols; i++) {
    const b = F.from + ((F.to - F.from) * i) / cols;
    const f = F.at(b);
    const row: V3[] = [];
    const c: RGB[] = [];
    const add = (r: number, h: number, rgb: RGB) => { const [px, pz] = out(x, z, b, r); row.push(V(px, f + h, pz)); c.push(rgb); };
    const tone = (j: number): RGB => (fine === 2 ? SHADE : fine === 1 ? dim(BAG[(i + j * 2) % 4]!, j % 2 ? 0.8 : 1) : dim(BAG[i % 2]!, 0.88));
    const top = R.height - (fine === 2 ? 0.07 : 0) + sag(b);
    steps.forEach((t, j) => add(face(-1, t) + inset, t === 0 ? -0.25 : top * t, tone(j)));
    steps.slice().reverse().forEach((t, j) => add(face(1, t) - inset, t === 0 ? -0.25 : top * t, tone(j + 1)));
    heart.push(row);
    paint.push(c);
  }
  skin(k, heart, paint, (i, j) => { const b = F.from + ((F.to - F.from) * i) / cols; const [ax, az] = out(x, z, b, 5.4); const c = heart[i]![j]!; return V(c.x - ax, 0, c.z - az); });
  for (const i of [0, cols]) {
    const r = heart[i]!;
    const [e] = out(0, 0, F.from + ((F.to - F.from) * i) / cols + (i ? 90 : -90), 1);
    const [, ez] = out(0, 0, F.from + ((F.to - F.from) * i) / cols + (i ? 90 : -90), 1);
    k.flat([r[0]!, r[steps.length - 1]!, r[steps.length]!, r[r.length - 1]!], V(e, 0, ez), fine === 2 ? SHADE : BAG[1]);
  }
  if (fine < 2) return;
  const up = V(0, 1, 0);
  const lay = (b: number, r: number, h: number, f: 1 | -1 | 0, seed: number) => {
    const [px, pz] = out(x, z, b, r);
    const [ox, oz] = out(0, 0, b, 1);
    const u = V(-oz, 0, ox);
    const o = V(ox, 0, oz);
    const q = hash(seed, Math.round(b * 5), x);
    const tilt = (hash(seed + 7, Math.round(b * 5)) - 0.5) * 0.12;
    const v = u.clone().addScaledVector(up, tilt).normalize();
    const c = V(px, F.at(b) + h + sag(b) * (h / R.height) + (q - 0.5) * 0.02, pz);
    const rgb = dim(BAG[Math.floor(q * 4)]!, 0.86 + 0.2 * hash(seed, 3, b));
    if (f) bag(k, c, v, o.multiplyScalar(f), up, 0.8, ch * 1.14, 0.16, rgb);
    else bag(k, c, v, up, o, 0.8, 0.4, 0.09, rgb);
    // One in seventy has split and let its sand run down the face.
    if (f && q > 0.985 && h > 0.4) {
      const s = o.clone();
      const w = (a: number, y: number, e: number) => c.clone().addScaledVector(u, a).addScaledVector(up, y).addScaledVector(s, e);
      k.flat([w(-0.05, 0.02, 0.165), w(0.05, 0.02, 0.165), w(0.1, -h * 0.8, 0.2), w(-0.08, -h * 0.8, 0.2)], s, SAND);
    }
  };
  for (const side of [-1, 1] as const) for (let c = 0; c < COURSES; c++) {
    const t = (c + 0.5) / COURSES;
    const r = face(side, t) - side * 0.1;
    const n = Math.round((arcM * r) / 0.77);
    for (let i = 0; i < n; i++) lay(F.from + ((F.to - F.from) * (i + 0.5 + (c % 2 ? 0.25 : -0.25))) / n, r, ch * (c + 0.5), side, c * 11 + side);
  }
  // The top course, laid flat, three abreast; and the ends of the wall.
  for (let j = 0; j < 3; j++) {
    const r = R.inner + 0.36 + j * 0.38;
    const n = Math.round((arcM * r) / 0.77);
    for (let i = 0; i < n; i++) lay(F.from + ((F.to - F.from) * (i + 0.5 + (j % 2 ? 0.25 : -0.25))) / n, r, R.height - 0.07, 0, 90 + j);
  }
  for (const [b, s] of [[F.from, -1], [F.to, 1]] as const) for (let c = 0; c < COURSES; c++) for (let j = 0; j < 3; j++) {
    const r = R.inner + 0.36 + j * 0.42 - (c % 2 ? 0.12 : 0);
    const [px, pz] = out(x, z, b, r);
    const [ox, oz] = out(0, 0, b, 1);
    const n = V(-oz * s, 0, ox * s);
    bag(k, V(px, F.at(b) + ch * (c + 0.5), pz).addScaledVector(n, -0.04), V(ox, 0, oz), n, up, 0.46, ch * 1.12, 0.13, dim(BAG[(c + j) % 4]!, 0.95));
  }
}

// ------------------------------------------------------------------ the track, the cables, the boards

const spline = (pts: readonly P2[], step: number, closed = false): P2[] => {
  // Catmull-Rom through the points, `step` apart or so.
  const res: P2[] = [];
  const n = pts.length;
  const at = (i: number): P2 => (closed ? pts[((i % n) + n) % n]! : pts[Math.max(0, Math.min(n - 1, i))]!);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const k = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const f = (p: 0 | 1) => 0.5 * (2 * b[p] + (c[p] - a[p]) * t + (2 * a[p] - 5 * b[p] + 4 * c[p] - d[p]) * t * t + (3 * b[p] - a[p] - 3 * c[p] + d[p]) * t * t * t);
      res.push([f(0), f(1)]);
    }
  }
  res.push(closed ? res[0]! : at(n - 1));
  return res;
};

/** The track's section across (share of its half width), over the ground (m), and its paint. */
const LANE: readonly (readonly [number, number, RGB])[] = [[-1.18, -0.05, TURF], [-0.96, 0.05, mix(TURF, TRACK, 0.45)], [-0.72, 0.075, TRACK], [-0.55, 0.045, RUT], [-0.36, 0.08, TRACK], [0, 0.095, mix(TRACK, TURF2, 0.35)], [0.4, 0.075, TRACK], [0.55, 0.045, RUT], [0.72, 0.075, TRACK], [0.96, 0.05, mix(TURF, TRACK, 0.45)], [1.18, -0.05, TURF]];

/** The middle level's section: the colour the ruts, the crown and the ragged edge come to from there. */
const FAR_LANE: typeof LANE = [[-0.96, 0.05, mix(TRACK, TURF, 0.45)], [0, 0.095, mix(TRACK, RUT, 0.3)], [0.96, 0.05, mix(TRACK, TURF, 0.45)]];

function lane(k: Body, line: readonly P2[], w: number, lie: Lie, lift: number, fine: Fine): void {
  const sec = fine === 2 ? LANE : fine === 1 ? LANE.filter((_, i) => i % 2 === 1 || i === 5) : FAR_LANE;
  const pts: V3[][] = [];
  const rgb: RGB[][] = [];
  line.forEach(([x, z], i) => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    const q = (j: number) => hash(Math.round(x * 2), j, Math.round(z * 2));
    pts.push(sec.map(([s], j) => {
      const o = (s * w) / 2 + (fine && Math.abs(s) > 0.8 ? (q(j) - 0.5) * 0.5 : 0);
      const [px, pz] = [x + nx * o, z + nz * o];
      return V(px, lie(px, pz) + sec[j]![1] + lift, pz);
    }));
    rgb.push(sec.map(([, , c], j) => dim(c, 0.88 + 0.24 * q(j + 20))));
  });
  skin(k, pts, rgb);
}

/** The track as the far level has it: one flat ribbon, lifted clear of the ground's own triangles. */
export function trackFar(k: Body, s: BatterySite, lie: Lie): void {
  const hill = s.id === 's75';
  const inner = hill ? 30 : 13;
  const w = hill ? 3.2 : 2.4;
  const c = mix(mix(TRACK, RUT, 0.25), TURF, 0.2);
  const ribbon = (line: readonly P2[]) => {
    const pts = line.map(([x, z], i) => {
      const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-1, 1].map((o) => { const [px, pz] = [x - ((b[1] - a[1]) / l) * (o * w) / 2, z + ((b[0] - a[0]) / l) * (o * w) / 2]; return V(px, lie(px, pz) + 0.25, pz); });
    });
    skin(k, pts, pts.map(() => [c, c]));
  };
  const straight = (a: P2, b: P2, n: number): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  const n = hill ? 20 : 12;
  ribbon(Array.from({ length: n + 1 }, (_, i) => out(0, 0, (i * 360) / n, inner)));
  for (const b of s.at) for (const o of hill ? [-14, 14] : [-22, 22]) ribbon(straight(out(0, 0, b + o, inner), out(0, 0, b, s.ring - s.revetment.inner + 1.5), hill ? 3 : 1));
  ribbon(straight(out(0, 0, s.gate, s.wire + s.way), out(0, 0, s.gate, inner), hill ? 6 : 3));
}

/** The looped track to every pad, the cables from the middle to each launcher, and the boards where one crosses it. */
export function track(k: Body, d: Body, s: BatterySite, lie: Lie, fine: Fine): void {
  const hill = s.id === 's75';
  const w = hill ? 3.5 : 2.6;
  const inner = hill ? 30 : 13;
  const at = (b: number, r: number): P2 => out(0, 0, b, r);
  const step = fine === 2 ? 2.4 : fine === 1 ? 3.6 : 4;
  lane(k, spline(Array.from({ length: 24 }, (_, i) => at(i * 15, inner)), step, true), w, lie, 0, fine);
  const mouth = s.ring - s.revetment.inner + 1.5;
  for (const b of s.at) {
    const spread = hill ? 14 : 22;
    const half = (inner + mouth) / 2;
    lane(k, spline([at(b - spread, inner), at(b - spread * 0.45, half), at(b, mouth + 2), at(b + spread * 0.45, half), at(b + spread, inner)], step), w, lie, 0.012, fine);
    if (!fine) continue;
    // Two cables lie from under the radar's van to each launcher, with slack in them.
    const [r0, r1] = [0.4, s.ring - s.launcher.reach - 0.2];
    const n = Math.round((r1 - r0) / (fine === 2 ? 1.5 : 3.5));
    for (const c of fine === 2 ? [-1, 1] : [1]) {
      const line = Array.from({ length: n + 1 }, (_, i) => {
        const r = r0 + ((r1 - r0) * i) / n;
        const o = c * 0.09 + Math.sin(r * 0.55 + c + b) * 0.22 + Math.sin(r * 1.7 + c * 2) * 0.06;
        const [x, z] = at(b, r);
        const [ox, oz] = [Math.cos(rad(b)) * o, Math.sin(rad(b)) * o];
        const under = Math.abs(r - inner) < w / 2 + 0.6 ? 0.02 : 0.035;
        return V(x + ox, lie(x + ox, z + oz) + under, z + oz);
      });
      d.wire(line, 0.034, RUBBER);
    }
    // The boards over them where the ring track crosses: planks along the track's way, chamfered down to it each side.
    const [cx, cz] = at(b, inner);
    const planks = fine === 2 ? 6 : 1;
    for (let i = 0; i < planks; i++) {
      const o = new Body();
      const [x0, x1] = [-w / 2 - 0.35 + ((w + 0.7) * i) / planks, -w / 2 - 0.35 + ((w + 0.7) * (i + 1)) / planks - 0.015];
      const c = dim(WOOD, 0.75 + 0.35 * hash(i, b));
      o.plateX([[-0.62, 0.02], [-0.4, 0.15], [0.4, 0.15], [0.62, 0.02]], x0, x1, c);
      // Its length lies across the track (along the cable): turned to the launcher's bearing.
      const m = placed(cx, lie(cx, cz), cz, b + 90);
      d.put(o, m);
    }
  }
  const g = s.gate;
  lane(k, spline([at(g, s.wire + s.way), at(g, s.wire), at(g, (s.wire + inner) / 2), at(g, inner)], step), w, lie, 0.006, fine);
}

/** Duckboards from (x, z) on a bearing: `l` m of slats on two runners. */
function duckboard(d: Body, x: number, z: number, b: number, l: number, lie: Lie, fine: Fine): void {
  const o = new Body();
  const n = Math.round(l / (fine === 2 ? 0.13 : 0.26));
  for (const s of [-0.24, 0.24]) o.box(s - 0.03, s + 0.03, -0.12, 0.05, -l, 0, dim(WOOD, 0.6));
  for (let i = 0; i < n; i++) o.box(-0.32, 0.32, 0.05, 0.075, -(i + 0.8) * (l / n), -(i + 0.15) * (l / n), dim(WOOD, 0.75 + 0.35 * hash(i, x)));
  d.put(o, placed(x, Math.max(lie(x, z), lie(...out(x, z, b, l))) + 0.01, z, b));
}

/** The boards at the cabins' doors, joined along the row; the fire point; the hill's net over two of its cabins. */
export function camp(k: Body, d: Body, s: BatterySite, lie: Lie, fine: Fine): void {
  const hill = s.id === 's75';
  if (!fine) {
    if (hill) net(k, d, lie, fine);
    return;
  }
  const doors: readonly (readonly [number, number, number, number])[] = hill
    ? [[-13.7, -7 + 3.5 + 0.75, 180, 1.0], [-13.7, 2 + 3.5 + 0.75, 180, 1.0], [-13.7, 11 + 3.5 + 0.75, 180, 2.2], [-12.2, -8, 180, 5.4], [-12.2, 1.2, 180, 5.4], [0.3, -36 + 3.3 + 0.75, 180, 2.4]]
    : [[-10.7, 1 + 3.5 + 0.75, 180, 2.4], [11.3, 1 + 3.2 + 0.75, 180, 2.4], [-9.3, -1.6, 180, 5.6]];
  for (const [x, z, b, l] of doors) duckboard(d, x, z, b, l, lie, fine);
  // The fire point: a red rail on two posts, two buckets hung on it, a shovel and a hook, a box of sand below.
  const [fx, fz, fb] = hill ? [-9.2, 4.6, 90] : [-7.6, 6.6, 0];
  const o = new Body();
  const q = new Body();
  for (const x of [-0.95, 0.95]) o.box(x - 0.045, x + 0.045, -0.3, 1.45, -0.045, 0.045, RED);
  o.box(-1.05, 1.05, 1.18, 1.3, -0.075, -0.045, RED);
  o.box(-1.05, 1.05, 0.62, 0.7, -0.075, -0.045, RED);
  o.bevel(-0.55, 0.55, -0.1, 0.5, 0.12, 0.72, 0.02, RED);
  o.plateX([[0.09, 0.5], [0.75, 0.42], [0.75, 0.46], [0.09, 0.55]], -0.6, 0.6, dim(RED, 0.85));
  for (const x of [-0.7, -0.33]) {
    q.turn(V(x, 0.82, -0.2), V(0, 1, 0), [[0, 0.001], [0, 0.085], [0.24, 0.13]], fine === 2 ? 12 : 7, RED);
    q.turn(V(x, 0.82, -0.2), V(0, 1, 0), [[0.24, 0.13], [0.19, 0.118], [0.19, 0.001]], fine === 2 ? 12 : 7, SAND);
    q.wire([V(x - 0.12, 1.06, -0.2), V(x - 0.06, 1.2, -0.1), V(x + 0.06, 1.2, -0.1), V(x + 0.12, 1.06, -0.2)], 0.008, BLACK);
  }
  q.rod(V(0.2, 0.3, -0.1), V(0.2, 1.38, -0.1), 0.017, WOOD, 6);
  q.plateZ([[0.1, 0.3], [0.3, 0.3], [0.29, 0.06], [0.2, -0.0], [0.11, 0.06]], -0.11, -0.095, DEEP);
  q.rod(V(0.6, 0.12, -0.1), V(0.6, 1.62, -0.1), 0.017, RED, 6);
  q.tube([V(0.6, 1.62, -0.1), V(0.6, 1.72, -0.1), V(0.7, 1.68, -0.1)], 0.012, 5, BLACK);
  const m = placed(fx, lie(fx, fz), fz, fb);
  k.put(o, m, weather(EARTH, 0.4, 0.5));
  d.put(q, m);
  // Two drums of water by it, one with its lid off.
  for (const [a, b, c] of [[1.45, 0.3, GREEN], [1.5, 0.95, DEEP]] as const) {
    const p = V(a, 0, b).applyMatrix4(m);
    drum(k, p.x, p.z, c, fine, lie(p.x, p.z) - 0.02);
  }
  if (hill) net(k, d, lie, fine);
}

/** Where the hill's net is: over the equipment and the power cabins (site frame: x east, z south), and how high (m). */
export const NET_AT = { x0: -18.4, x1: -9.9, z0: -2.7, z1: 16.2, top: 4.5 } as const;

/** A camouflage net on poles: strips of scrim tied into it so that the sky shows between, ropes along its edges. */
function net(k: Body, d: Body, lie: Lie, fine: Fine): void {
  const { x0, x1, z0, z1, top } = NET_AT;
  const [nx, nz] = [2, 4];
  const base = lie((x0 + x1) / 2, (z0 + z1) / 2);
  // Hung from its poles, highest along the middle, sagging between them; its skirts pegged out.
  const at = (u: number, v: number): V3 => {
    const x = x0 + (x1 - x0) * u;
    const z = z0 + (z1 - z0) * v;
    const sag = 0.42 * (Math.abs(Math.sin(u * nx * Math.PI)) + Math.abs(Math.sin(v * nz * Math.PI))) * 0.5;
    const edge = Math.min(1, Math.min(u, 1 - u) * 7);
    return V(x, base + top - sag - 1.35 * (1 - edge) ** 2 - 0.02 * Math.sin(x * 5 + z * 3), z);
  };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const p = at(i / nx, j / nz);
    const foot = lie(p.x, p.z);
    k.rod(V(p.x, foot - 0.05, p.z), V(p.x, p.y + 0.1, p.z), 0.045, dim(WOOD, 0.7), fine === 2 ? 7 : 4);
    if (!fine) continue;
    d.turn(p, V(0, 1, 0), [[-0.03, 0.17], [0.03, 0.13], [0.05, 0.001]], 9, DEEP, true);
    // Guys from the outer poles to their pegs.
    const s = i === 0 ? -1 : i === nx ? 1 : 0;
    const t = j === 0 ? -1 : j === nz ? 1 : 0;
    if (s || t) {
      const [gx, gz] = [p.x + s * 1.5, p.z + t * 1.5];
      d.wire([p, V(gx, lie(gx, gz) + 0.03, gz)], 0.009, ROPE);
      d.rod(V(gx, lie(gx, gz) - 0.1, gz), V(gx + s * 0.03, lie(gx, gz) + 0.12, gz + t * 0.03), 0.018, WOOD, 4);
    }
  }
  // The scrim: strips each way in a scatter, thicker at the seams; both faces, as each is seen from above and below.
  const [cu, cv] = fine === 2 ? [15, 31] : fine === 1 ? [7, 14] : [6, 13];
  for (let i = 0; i < cu; i++) for (let j = 0; j < cv; j++) {
    const q = hash(i, j, 5);
    if (q < 0.2) continue;
    const u = (i + 0.15 + 0.7 * hash(i, j, 1)) / cu;
    const v = (j + 0.15 + 0.7 * hash(i, j, 2)) / cv;
    const a = hash(i, j, 3) * Math.PI;
    const long = ((fine === 2 ? 0.42 : fine === 1 ? 0.62 : 1.1) * (0.7 + 0.6 * q)) / 2;
    const wide = long * 0.42;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const p = (l: number, w: number) => at(Math.min(1, Math.max(0, u + (ca * l - sa * w) / (x1 - x0))), Math.min(1, Math.max(0, v + (sa * l + ca * w) / (z1 - z0))));
    const c = dim(NET[Math.floor(hash(i, j, 4) * 4)]!, 0.85 + 0.3 * q);
    const quad = [p(-long, -wide * 0.5), p(-long * 0.3, -wide), p(long, -wide * 0.3), p(long * 0.4, wide), p(-long * 0.8, wide * 0.7)];
    k.flat(quad, V(0, 1, 0), c);
    k.flat(quad.map((w) => w.clone().add(V(0, -0.012, 0))), V(0, -1, 0), dim(c, 0.55));
  }
  if (fine < 2) return;
  // The net's own cords: along its edges and over its poles.
  const run = (f: (t: number) => V3, n: number, r: number) => d.wire(Array.from({ length: n + 1 }, (_, i) => f(i / n)), r, ROPE);
  for (const u of [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1]) run((t) => at(u, t), 24, 0.011);
  for (let j = 0; j <= 8; j++) run((t) => at(t, j / 8), 12, 0.011);
}

// ------------------------------------------------------------------ the wire and the gate

/** One post of the wire at the origin, its face to −z (outwards): concrete, tapering, its head cranked out. */
function post(fine: Fine, stay: boolean): Body {
  const k = new Body();
  if (fine < 2) {
    k.plateX([[-0.06, -0.15], [0.06, -0.15], [0.06, 1.9], [-0.32, 2.2]], -0.045, 0.045, dim(CONCRETE, 0.8));
    return k;
  }
  k.plateX([[-0.07, -0.2], [0.07, -0.2], [0.055, 1.86], [-0.3, 2.24], [-0.375, 2.17], [-0.055, 1.82]], -0.06, 0.06, CONCRETE);
  if (stay) for (const s of [-1, 1]) k.rod(V(s * 1.0, -0.1, 0), V(s * 0.05, 1.5, 0), 0.042, CONCRETE, 5);
  return k;
}

/** How far the coil lies along the wire's foot each side of the gate (m). */
const COIL_M: Readonly<Record<BatterySite['id'], number>> = { s75: 40, s125: 24 };

/** The wire round the site: its posts, three sagging strands, the top one at the cranked heads, a coil by the gate. */
export function wire(k: Body, d: Body, s: BatterySite, lie: Lie, fine: Fine): void {
  const gap = ((s.gateWidth / 2) * 180) / (Math.PI * s.wire);
  const span = 360 - 2 * gap;
  const count = Math.round((span * Math.PI * s.wire) / 180 / 3.5);
  const plain = post(fine, false);
  const stayed = post(fine, true);
  const at = (i: number, r = s.wire): P2 => out(0, 0, s.gate + gap + (i * span) / count, r);
  for (let i = fine ? 0 : 0; i <= count; i += 1) {
    const b = s.gate + gap + (i * span) / count;
    const [x, z] = at(i);
    d.put(i % 10 === 0 || i === count ? stayed : plain, placed(x, lie(x, z), z, b), fine === 2 ? weather(EARTH, 0.5, 0.45) : undefined);
  }
  const strands = fine === 2 ? [[0.6, 0.02], [1.4, 0.02], [2.17, 0.32]] : fine === 1 ? [[0.6, 0.02], [1.5, 0.02]] : [[1.1, 0.02]];
  for (let i = 1; i <= count; i++) for (const [h, o] of strands) {
    const [a, b] = [at(i - 1, s.wire + o!), at(i, s.wire + o!)];
    const p = V(a[0], lie(a[0], a[1]) + h!, a[1]);
    const q = V(b[0], lie(b[0], b[1]) + h!, b[1]);
    const m = p.clone().lerp(q, 0.5);
    m.y -= 0.05 + 0.05 * hash(i, h!);
    if (fine === 2) {
      // A strand is a ribbon of two faces leaning at 45 degrees: as wide from the side as from above.
      const lean = V(p.x, 0, p.z).normalize().multiplyScalar(0.008).setY(0.009);
      const face = V(p.x, 0, p.z).normalize().setY(-1).normalize();
      for (const [a0, b0] of [[p, m], [m, q]] as const) {
        const quad = [a0.clone().sub(lean), b0.clone().sub(lean), b0.clone().add(lean), a0.clone().add(lean)];
        d.flat(quad, face, WIRE);
        d.flat(quad, face.clone().negate(), WIRE);
      }
    } else for (const f of [-1, 1]) d.flat([p.clone().setY(p.y - 0.02), q.clone().setY(q.y - 0.02), q.clone().setY(q.y + 0.02), p.clone().setY(p.y + 0.02)], V(p.x, 0, p.z).normalize().multiplyScalar(f), WIRE);
  }
  if (fine === 2) {
    // The coil along its foot, outside, a stretch each side of the gate (COIL_M): loop after loop, each leaning across the
    // next, a ribbon of two faces. All round it could only be loops a yard apart, which read as shapes on the grass.
    const run = COIL_M[s.id];
    const loops = Math.round(run / 0.5);
    const N = 8;
    const deg = 180 / (Math.PI * s.wire);
    for (const side of [-1, 1]) {
      let last: V3 | undefined;
      for (let i = 0; i <= loops * N; i++) {
        const a = (i / N) * Math.PI * 2;
        const big = 0.36 + 0.04 * hash(Math.floor(i / N), 2 + side);
        const b = s.gate + side * (gap + (0.75 + (run * i) / (loops * N) + Math.cos(a) * 0.3) * deg);
        const [x, z] = out(0, 0, b, s.wire + 0.42 + Math.cos(a) * big * 0.75);
        const p = V(x, lie(x, z) + big + Math.sin(a) * big - 0.02, z);
        if (last) {
          const u = V(0, 0, 0).subVectors(p, last).cross(V(Math.sin(rad(b)), 0.4, -Math.cos(rad(b)))).normalize();
          const w = u.clone().multiplyScalar(0.009);
          const n = V(0, 0, 0).subVectors(p, last).cross(u).normalize();
          const quad = [last.clone().sub(w), p.clone().sub(w), p.clone().add(w), last.clone().add(w)];
          d.flat(quad, n, WIRE);
          d.flat(quad, n.clone().negate(), WIRE);
        }
        last = p;
      }
    }
  }
  gate(k, d, s, lie, fine);
}

/** The gate: two stout posts, the striped pole on its pivot with its counterweight, and the sentry's box inside it. */
function gate(k: Body, d: Body, s: BatterySite, lie: Lie, fine: Fine): void {
  const [cx, cz] = out(0, 0, s.gate, s.wire);
  const half = s.gateWidth / 2;
  const o = new Body();
  const y = lie(cx, cz);
  const side = (x: number) => lie(...((): P2 => { const p = V(x, 0, 0).applyMatrix4(placed(cx, 0, cz, s.gate)); return [p.x, p.z]; })()) - y;
  for (const x of [-half, half]) {
    const f = side(x);
    if (fine) o.bevel(x - 0.13, x + 0.13, f - 0.2, f + 2.1, -0.13, 0.13, 0.03, CONCRETE);
    else o.box(x - 0.13, x + 0.13, f - 0.2, f + 2.1, -0.13, 0.13, CONCRETE);
  }
  // The pole: red and white in turn, from beyond its pivot to its rest, a lamp hung at its middle.
  const [a, b] = [V(-half, side(-half) + 1.02, 0.2), V(half + 0.25, side(half) + 1.02, 0.2)];
  const bands = Math.round((s.gateWidth + 0.25) / 0.6);
  for (let i = 0; i < bands; i++) {
    const [p, q] = [a.clone().lerp(b, i / bands), a.clone().lerp(b, (i + 1) / bands)];
    o.tube([p, q], [0.062 - (0.02 * i) / bands, 0.062 - (0.02 * (i + 1)) / bands], fine === 2 ? 10 : 6, i % 2 ? WHITE : RED);
  }
  o.rod(a, a.clone().add(V(-0.95, 0, 0)), 0.045, DEEP, fine ? 8 : 5);
  o.box(a.x - 1.1, a.x - 0.62, a.y - 0.3, a.y + 0.16, 0.06, 0.34, fine ? CONCRETE : DEEP);
  if (fine) {
    o.rod(a.clone().add(V(0, 0, -0.2)), a.clone().add(V(0, 0, 0.12)), 0.05, BLACK, 8);
    o.box(b.x - 0.42, b.x - 0.16, b.y - 0.09, b.y - 0.05, -0.12, 0.3, BLACK);
    d.wire([a.clone().add(V(-0.86, -0.3, 0)), a.clone().add(V(-0.8, -0.9, 0.06))], 0.01, ROPE);
  }
  k.put(o, placed(cx, y, cz, s.gate));
  // The sentry's box, striped, its roof pitched, open to the gate: clear of where he stands (BATTERY_CREW).
  const [r, l] = s.id === 's75' ? [s.wire - 2.6, -4.2] : [s.wire - 2.4, 3.6];
  const [bx, bz] = out(...out(0, 0, s.gate, r), s.gate + 90, l);
  const h = new Body();
  const [w, t] = [0.55, 2.15];
  const stripes = fine ? 7 : 4;
  const tone = (i: number) => (i % 2 ? WHITE : GREEN);
  for (let i = 0; i < stripes; i++) {
    const [y0, y1] = [0.08 + ((t - 0.08) * i) / stripes, 0.08 + ((t - 0.08) * (i + 1)) / stripes];
    for (const x of [-1, 1]) h.box(Math.min(x * w, x * (w - 0.04)), Math.max(x * w, x * (w - 0.04)), y0, y1, -0.5, 0.5, tone(i));
    h.box(-w + 0.04, w - 0.04, y0, y1, 0.46, 0.5, tone(i));
    for (const x of [-1, 1]) h.box(Math.min(x * (w - 0.04), x * 0.36), Math.max(x * (w - 0.04), x * 0.36), y0, y1, -0.5, -0.46, tone(i));
  }
  h.box(-w, w, -0.15, 0.08, -0.5, 0.5, dim(WOOD, 0.6));
  h.box(-0.36, 0.36, t - 0.25, t, -0.5, -0.46, GREEN);
  h.plateZ([[-w - 0.1, t - 0.02], [w + 0.1, t - 0.02], [0, t + 0.42]], -0.6, 0.6, DEEP);
  if (fine) {
    h.box(-w + 0.04, w - 0.04, 0.75, 0.79, 0.2, 0.46, WOOD);
    // His telephone on its shelf.
    h.box(0.1, 0.32, 1.25, 1.45, 0.38, 0.46, BLACK);
    h.box(0.07, 0.35, 1.45, 1.49, 0.39, 0.45, BLACK);
  }
  k.put(h, placed(bx, lie(bx, bz), bz, s.gate), fine ? weather(EARTH, 0.6, 0.4) : undefined);
}
