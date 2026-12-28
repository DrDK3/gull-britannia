/**
 * The four-footed, and what swims, scuttles or lies in the water (agent fauna, O-113): one jointed beast built to each
 * species' own shape and painted in its own coat, near to and far off (docs/1967/wildlife.md).
 *
 * Model frame: forward −z, up +y, right +x; the feet are at y 0 as it stands.
 */
import type * as THREE from 'three';
import type { Creature } from '../../game/wildlife';
import { RigBuilder, RigDef, RigPose, type RigGeometry } from '../rig';
import { mix } from '../../../render/period/smallShapes';
import { ball, mirrorX, place, tube, type Ring } from '../shapes';

type Coat = (part: 'body' | 'head' | 'leg' | 'tail', u: number, v: number, x: number) => number;

interface BeastSpec {
  /** Nose to rump (m); of it, the shoulder's height, the trunk's length, half-width and half-depth. */
  len: number;
  high: number;
  trunk: number;
  wide: number;
  deep: number;
  /** Neck length and radius, how it is carried (rad up), the head's length and half-width, the muzzle's share. */
  neck: number;
  neckR: number;
  carry: number;
  head: number;
  headR: number;
  muzzle: number;
  ear: number;
  /** Ears that stand (a cat's), lie out (a cow's) or are long (a rabbit's, a horse's). */
  ears: 'point' | 'side' | 'long' | 'round';
  tail: number;
  tailR: number;
  legR: number;
  /** A fleece, a haunch: how much fuller the hind end is. */
  haunch: number;
  coat: Coat;
  eye: number;
  nose: number;
  horns?: boolean;
  mane?: number;
}

// (trifles) Stripes as wide as its corners can carry: finer ones came out as triangles.
const tabby = (base: number, dark: number, pale: number): Coat => (part, u, v) => {
  if (part === 'body') return v < -0.55 ? pale : Math.sin(u * 27 + v * 0.9) > -0.1 ? dark : base;
  if (part === 'head') return v > 0.45 && Math.sin(u * 16) > 0.2 ? dark : u < 0.22 && v < 0.2 ? pale : base;
  if (part === 'leg') return u > 0.86 ? pale : Math.sin(u * 26) > 0.45 ? dark : base;
  return Math.sin(u * 21) > 0.1 || u > 0.86 ? dark : base;
};
const blotch = (cols: readonly number[], k: number): Coat => (part, u, v, x) => {
  const n = Math.sin(u * 9 + k) + Math.sin(v * 5 + x * 7 + k * 2) + Math.sin(u * 17 + x * 5);
  if (part === 'leg') return u > 0.72 ? cols[0]! : cols[Math.floor(Math.abs(u * 3 + k + (x > 0 ? 1 : 0))) % cols.length]!;
  return n > 0.7 ? cols[1]! : n < -0.6 ? cols[2 % cols.length]! : cols[0]!;
};
const socks = (dark: number, white: number, bib = true): Coat => (part, u, v) => {
  if (part === 'body') return (v < -0.5 || (bib && u < 0.12 && v < 0.35)) ? white : dark;
  if (part === 'head') return v < -0.1 && u < 0.5 ? white : dark;
  if (part === 'leg') return u > 0.62 ? white : dark;
  return u > 0.88 ? white : dark;
};

const CAT = { len: 0.5, high: 0.27, trunk: 0.36, wide: 0.066, deep: 0.075, neck: 0.075, neckR: 0.045, carry: 0.75, head: 0.084, headR: 0.049, muzzle: 0.24, ear: 0.042, ears: 'point' as const, tail: 0.3, tailR: 0.013, legR: 0.0165, haunch: 1.14, nose: 0x8d5a56 };

export const BEASTS: Readonly<Record<string, BeastSpec>> = {
  'cat-tabby': { ...CAT, coat: tabby(0x6d5e4a, 0x3b3128, 0xa99a82), eye: 0xb9b646 },
  'cat-black': { ...CAT, coat: () => 0x1b1a1c, eye: 0xc9b23a, nose: 0x141414 },
  'cat-ginger': { ...CAT, coat: tabby(0x9c6a40, 0x784a28, 0xcdb698), eye: 0xc7983a, wide: 0.074 },
  'cat-black-white': { ...CAT, coat: socks(0x1d1c1f, 0xeeebe4), eye: 0xb4b84a },
  'cat-tortoiseshell': { ...CAT, coat: blotch([0x231d1a, 0x95602f, 0x543a2a], 1.3), eye: 0xb8a63c, len: 0.47 },
  // Fares of the station, a great grey tabby; Bitters of the Dolphin, black with one white sock; Vaska of the cruiser.
  'cat-station': { ...CAT, coat: tabby(0x7a7d80, 0x45494e, 0xcfcdc7), eye: 0xc2a23a, wide: 0.08, deep: 0.084 },
  'cat-dolphin': { ...CAT, coat: (p, u, _v, x) => (p === 'leg' && u > 0.7 && x > 0 ? 0xeeebe4 : 0x201e20), eye: 0xd2a02e, nose: 0x141414 },
  'cat-ship': { ...CAT, coat: socks(0x6f7680, 0xf0eee8), eye: 0x86b0b4, wide: 0.076 },
  fox: { len: 0.72, high: 0.38, trunk: 0.46, wide: 0.075, deep: 0.09, neck: 0.13, neckR: 0.06, carry: 0.45, head: 0.17, headR: 0.055, muzzle: 0.55, ear: 0.07, ears: 'point', tail: 0.42, tailR: 0.05, legR: 0.019, haunch: 1.05, coat: (p, u, v) => (p === 'body' ? (v < -0.5 || (u < 0.12 && v < 0) ? 0xe2d8c8 : v > 0.7 ? 0x75452a : 0x94593a) : p === 'head' ? (v < -0.15 && u < 0.6 ? 0xeee6da : 0x98603c) : p === 'leg' ? (u > 0.4 ? 0x241c19 : 0x8c5434) : u > 0.82 ? 0xdedad0 : 0x885032), eye: 0xb98a34, nose: 0x151313 },
  rabbit: { len: 0.4, high: 0.17, trunk: 0.29, wide: 0.066, deep: 0.075, neck: 0.04, neckR: 0.045, carry: 0.6, head: 0.09, headR: 0.038, muzzle: 0.4, ear: 0.078, ears: 'long', tail: 0.05, tailR: 0.026, legR: 0.014, haunch: 1.4, coat: (p, u, v) => (p === 'tail' ? (v < 0.3 ? 0xf2efe8 : 0x6b5c49) : p === 'body' && v < -0.6 ? 0xd8cfc0 : p === 'body' && u < 0.16 ? 0x9a6f48 : Math.sin(u * 60 + v * 23) > 0.5 ? 0x574939 : 0x6e5d49), eye: 0x1c1310, nose: 0x5a4a40 },
  otter: { len: 0.72, high: 0.24, trunk: 0.52, wide: 0.075, deep: 0.075, neck: 0.1, neckR: 0.06, carry: 0.25, head: 0.12, headR: 0.055, muzzle: 0.4, ear: 0.018, ears: 'round', tail: 0.42, tailR: 0.032, legR: 0.022, haunch: 1, coat: (p, _u, v) => ((p === 'head' || p === 'body') && v < -0.35 ? 0xb8a489 : 0x51392a), eye: 0x120d0b, nose: 0x1a1512 },
  'south-devon-cattle': { len: 2.3, high: 1.38, trunk: 1.6, wide: 0.33, deep: 0.38, neck: 0.68, neckR: 0.2, carry: 0.5, head: 0.5, headR: 0.125, muzzle: 0.45, ear: 0.17, ears: 'side', tail: 0.95, tailR: 0.022, legR: 0.066, haunch: 1.02, coat: (p, u, v) => (p === 'leg' ? (u > 0.93 ? 0x2c2018 : u > 0.55 ? 0x6a4734 : 0x5e3b29) : p === 'tail' ? (u > 0.78 ? 0xa98a64 : 0x5e3b29) : p === 'head' && u < 0.16 ? 0xb08a6e : v < -0.6 ? 0x7a5640 : Math.sin(u * 13 + v * 5) > 0.82 ? 0x694332 : 0x603c2a), eye: 0x17100c, nose: 0xc39a88, horns: true },
  sheep: { len: 1.15, high: 0.72, trunk: 0.84, wide: 0.245, deep: 0.25, neck: 0.3, neckR: 0.13, carry: 0.85, head: 0.25, headR: 0.072, muzzle: 0.42, ear: 0.1, ears: 'side', tail: 0.2, tailR: 0.04, legR: 0.032, haunch: 1, coat: (p, u, v) => (p === 'head' ? (u < 0.7 ? 0xcbc0ab : 0xb3a88f) : p === 'leg' ? (u > 0.9 ? 0x3a322a : 0xb5aa94) : mix(0xbcb29b, 0x857963, 0.5 + 0.5 * Math.sin(u * 47 + v * 19) * Math.sin(u * 23 - v * 31))), eye: 0x2a2118, nose: 0x6b4a42 },
  horse: { len: 2.2, high: 1.5, trunk: 1.35, wide: 0.27, deep: 0.33, neck: 0.84, neckR: 0.17, carry: 0.75, head: 0.56, headR: 0.115, muzzle: 0.5, ear: 0.13, ears: 'long', tail: 0.8, tailR: 0.05, legR: 0.058, haunch: 1.08, coat: (p, u, v) => (p === 'leg' ? (u > 0.6 ? (u > 0.93 ? 0x2a221c : 0xb9b0a2) : 0x47301f) : p === 'tail' ? 0x241b16 : p === 'head' && v > 0.55 && u < 0.8 ? 0xe8e0d2 : v < -0.6 ? 0x5a3a28 : 0x4a2e20), eye: 0x120d0b, nose: 0x3a2c26, mane: 0x241b16 },
};

export type BeastBone = 'body' | 'chest' | 'neck' | 'head' | 'tail1' | 'tail2' | 'fl1' | 'fl2' | 'fr1' | 'fr2' | 'hl1' | 'hl2' | 'hr1' | 'hr2' | 'earL' | 'earR';

function measure(s: BeastSpec) {
  const mid = s.high - s.deep * 0.92;
  const f = -s.trunk * 0.5;
  return { mid, front: f, hind: s.trunk * 0.5, legTop: mid - s.deep * 0.2, knee: (mid - s.deep * 0.2) * 0.5 };
}

function rigOf(s: BeastSpec): RigDef<BeastBone> {
  const m = measure(s);
  const lx = s.wide * 0.62;
  const fz = m.front * 0.74;
  const hz = m.hind * 0.74;
  const nz = m.front * 0.86;
  const ny = m.mid + s.deep * 0.35;
  return new RigDef<BeastBone>([
    { name: 'body', at: [0, m.mid, m.hind * 0.6] },
    { name: 'chest', parent: 'body', at: [0, m.mid, 0] },
    { name: 'neck', parent: 'chest', at: [0, ny, nz] },
    { name: 'head', parent: 'neck', at: [0, ny, nz - s.neck] },
    { name: 'earL', parent: 'head', at: [-s.headR * 0.62, ny + s.headR * 0.6, nz - s.neck] },
    { name: 'earR', parent: 'head', at: [s.headR * 0.62, ny + s.headR * 0.6, nz - s.neck] },
    { name: 'tail1', parent: 'body', at: [0, m.mid + s.deep * 0.45, m.hind * 0.96] },
    { name: 'tail2', parent: 'tail1', at: [0, m.mid + s.deep * 0.45, m.hind * 0.96 + s.tail * 0.5] },
    { name: 'fl1', parent: 'chest', at: [-lx, m.legTop, fz] },
    { name: 'fl2', parent: 'fl1', at: [-lx, m.knee, fz] },
    { name: 'fr1', parent: 'chest', at: [lx, m.legTop, fz] },
    { name: 'fr2', parent: 'fr1', at: [lx, m.knee, fz] },
    { name: 'hl1', parent: 'body', at: [-lx, m.legTop, hz] },
    { name: 'hl2', parent: 'hl1', at: [-lx, m.knee, hz + s.legR * 1.2] },
    { name: 'hr1', parent: 'body', at: [lx, m.legTop, hz] },
    { name: 'hr2', parent: 'hr1', at: [lx, m.knee, hz + s.legR * 1.2] },
  ]);
}

/**
 * (trifles) The light a round beast has on it beyond the sun's: shade under the belly, where the ground is close and the sky
 * is not, and up between the legs; and along the back the paler sheen of a coat that lies flat. In the coat's own colour,
 * a corner at a time, so it runs smoothly round the barrel.
 */
const SHADE = 0x120d0a;
const SHEEN = 0xfff0dc;
const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const round = (hex: number, v: number, sheen = 0.1): number => mix(mix(hex, SHADE, 0.52 * ease(0.1, -0.95, v)), SHEEN, sheen * ease(0.35, 0.95, v));

const clamp = (x: number) => Math.max(-1, Math.min(1, x));

function build(s: BeastSpec, def: RigDef<BeastBone>, fine: boolean): RigGeometry<BeastBone> {
  const b = new RigBuilder(def);
  const m = measure(s);
  const big = s.high > 0.6;
  const seg = fine ? (big ? 12 : 8) : big ? 6 : 5;
  const T = s.trunk;
  const Y = m.mid;
  // The trunk: chest, barrel, haunches.
  const h = s.haunch;
  const TR: Ring[] = [
    [-0.5, 0.3, 0.32, 0, 0.12],
    [-0.44, 0.72, 0.72, 0, 0.1],
    [-0.3, 0.92, 0.96, 0, 0.02],
    [-0.05, 1, 1, 0, 0],
    [0.2, 0.97 * h, 0.98 * h ** 0.5, 0, 0.02],
    [0.36, 0.9 * h, 0.94 * h, 0, 0.05 + (h - 1) * 0.1],
    [0.46, 0.62 * h, 0.66 * h, 0, 0.12],
    [0.5, 0.24, 0.26, 0, 0.2],
  ].map(([z, rx, ry, , cy]) => [z! * T, rx! * s.wide, ry! * s.deep, 0, Y + cy! * s.deep] as const);
  // Cattle are square: the line of the back level from the withers to the hooks, the flanks flat, the brisket hung low.
  const cow = !!s.horns;
  if (cow) TR.forEach(([z, rx, ry, , cy], i) => (TR[i] = [z, rx * (i === 5 ? 1.08 : 1), ry * (i > 0 && i < 7 ? 0.97 : 1), 0, cy!, ry * [0.6, 1.18, 1.12, 1.1, 1.05, 0.86, 0.6, 0.5][i]!] as const));
  b.add(tube('z', TR, { seg, smooth: fine ? (big ? 1 : 2) : 0, sq: cow ? 2.6 : 2 }), 0xffffff, b.along('chest', 'body', 'z', -T * 0.12, T * 0.2), { soft: true, paint: (x, y, z) => round(s.coat('body', z / T + 0.5, clamp((y - Y) / s.deep), x / s.wide), (y - Y) / s.deep, big ? 0.13 : 0.08) });
  // A cow's bag, between her hind legs.
  if (fine && s.horns) b.add(ball(s.wide * 0.42, 0, Y - s.deep * 0.98, m.hind * 0.5, 0.95, 0.8, 1.1, 6), 0xa97a68, 'body', { soft: true, paint: (_x, y) => mix(0xb98a76, SHADE, 0.45 * ease(Y - s.deep * 0.8, Y - s.deep * 1.3, y)) });
  // The neck, along its bone's line (the pose lifts it), from the chest to the head.
  const ny = Y + s.deep * 0.35;
  const nz = m.front * 0.86;
  const hz = nz - s.neck;
  const NK: Ring[] = [
    [nz + T * 0.12, s.neckR * 0.95, s.neckR * 0.95, 0, ny - s.deep * 0.22],
    [nz, s.neckR * 1.08, s.neckR * 1.15, 0, ny - s.deep * 0.08],
    [nz - s.neck * 0.5, s.neckR * 0.9, s.neckR * 1.05, 0, ny],
    [hz + s.headR * 0.1, s.headR * 0.68, s.headR * 0.68, 0, ny],
  ];
  const lo = b.along('chest', 'neck', 'z', nz + T * 0.1, nz - s.neck * 0.2);
  const hi = b.along('neck', 'head', 'z', nz - s.neck * 0.7, hz);
  b.add(tube('z', NK, { seg: fine ? 8 : 5, open: 'both' }), 0xffffff, (x, y, z, o) => (z > nz - s.neck * 0.4 ? lo(x, y, z, o) : hi(x, y, z, o)), { soft: true, paint: (x, y, z) => round(s.coat('body', 0.02 + 0.1 * Math.max(0, (z - hz) / s.neck), clamp((y - ny) / s.neckR), x / s.neckR), (y - ny) / s.neckR, 0.08) });
  if (s.mane !== undefined && fine) b.add(tube('z', [[nz + T * 0.06, 0.012, s.neckR * 0.3, 0.01, ny + s.neckR * 0.98], [nz - s.neck * 0.5, 0.02, s.neckR * 0.5, 0.02, ny + s.neckR * 0.72], [hz - s.headR * 0.3, 0.016, s.neckR * 0.3, 0.01, ny + s.headR * 0.6]], { seg: 5 }), s.mane, hi);
  // The head: a skull and a muzzle, the nose at its end.
  const H = s.head;
  const R = s.headR;
  const mz = s.muzzle;
  const HD: Ring[] = [
    [hz + R * 0.75, R * 0.35, R * 0.4, 0, ny + R * 0.05],
    [hz + R * 0.35, R * 0.86, R * 0.88, 0, ny + R * 0.08],
    [hz - R * 0.3, R, R, 0, ny + R * 0.06],
    [hz - H * (1 - mz) * 0.75, R * 0.78, R * 0.82, 0, ny - R * 0.06],
    [hz - H * (1 - mz * 0.45), R * 0.5, R * 0.54, 0, ny - R * 0.22],
    [hz - H * 0.96, R * 0.38, R * 0.42, 0, ny - R * 0.3],
    [hz - H, R * 0.16, R * 0.2, 0, ny - R * 0.28],
  ];
  b.add(tube('z', HD, { seg: fine ? (big ? 9 : 10) : 5, smooth: fine ? 1 : 0 }), 0xffffff, 'head', { soft: true, paint: (x, y, z) => mix(s.coat('head', (z - (hz - H)) / (H + R * 0.75), clamp((y - ny) / R), x / R), SHADE, 0.35 * ease(-0.1, -0.9, (y - ny) / R)) });
  b.add(ball(R * 0.2, 0, ny - R * 0.16, hz - H * 0.97, 1.3, 0.8, 0.8, fine ? 7 : 4), s.nose, 'head');
  for (const x of [-1, 1] as const) {
    if (fine) {
      const ez = hz - H * (1 - mz) * 0.62;
      const er = Math.max(R * 0.17, 0.006);
      b.add(ball(er, x * R * 0.72, ny + R * 0.26, ez, 0.55, 1, 1, 7), s.eye, 'head');
      b.add(ball(er * 0.62, x * (R * 0.72 + er * 0.34), ny + R * 0.26, ez - er * 0.15, 0.45, 1.15, 0.6, 6), 0x0d0a09, 'head');
    }
    const ex = x * R * 0.62;
    const ey = ny + R * 0.62;
    const E = s.ear;
    const er = s.ears === 'long' ? E * 0.2 : s.ears === 'side' ? E * 0.3 : E * 0.42;
    let ear: THREE.BufferGeometry = tube('y', [[-E * 0.12, er, er * 0.4, 0, 0], [E * 0.35, er * (s.ears === 'point' ? 0.72 : 1.05), er * 0.34, 0, 0], [E * 0.78, er * (s.ears === 'point' ? 0.3 : 0.75), er * 0.22, 0, 0], [E, er * 0.06, er * 0.06, 0, 0]], { seg: fine ? 7 : 4 });
    ear = place(ear, ex, ey, hz + R * 0.05, s.ears === 'long' ? 0.25 : 0.05, 0, s.ears === 'side' ? -x * 1.45 : -x * (s.ears === 'long' ? 0.16 : 0.28));
    b.add(ear, s.coat('head', 0.8, 0.4, x), x < 0 ? 'earL' : 'earR');
    if (fine && s.ears === 'point') b.add(place(tube('y', [[0, er * 0.6, er * 0.2, 0, 0], [E * 0.7, er * 0.12, er * 0.1, 0, 0]], { seg: 5 }), ex, ey, hz + R * 0.05 - er * 0.3, 0.05, 0, -x * 0.28), 0xb58478, x < 0 ? 'earL' : 'earR');
    if (s.horns) b.add(tube('x', [[x * R * 0.55, R * 0.2, R * 0.2, hz + R * 0.1, ny + R * 0.85], [x * R * 1.5, R * 0.14, R * 0.14, hz, ny + R * 1.05], [x * R * 1.9, R * 0.03, R * 0.03, hz - R * 0.45, ny + R * 1.2]], { seg: fine ? 5 : 4 }), 0xd8cbb0, 'head');
  }
  // The tail, along its bones.
  const ty = Y + s.deep * 0.45;
  const tz = m.hind * 0.94;
  const brush = s.tailR > 0.03 && s.tail > 0.3;
  const TL: Ring[] = [
    [tz, s.tailR * (brush ? 0.5 : 1.1), s.tailR * (brush ? 0.5 : 1.1), 0, ty],
    [tz + s.tail * 0.35, s.tailR * (brush ? 0.95 : 0.95), s.tailR * (brush ? 0.95 : 0.95), 0, ty],
    [tz + s.tail * 0.75, s.tailR * (brush ? 1 : 0.85), s.tailR * (brush ? 1 : 0.85), 0, ty],
    [tz + s.tail * 0.92, s.tailR * (s.tail > 0.9 ? 1.9 : 0.75), s.tailR * (s.tail > 0.9 ? 1.6 : 0.75), 0, ty],
    [tz + s.tail, s.tailR * 0.15, s.tailR * 0.15, 0, ty],
  ];
  b.add(tube('z', TL, { seg: fine ? 7 : 4, smooth: fine ? 1 : 0 }), 0xffffff, b.along('tail1', 'tail2', 'z', tz + s.tail * 0.35, tz + s.tail * 0.65), { soft: true, paint: (x, y, z) => s.coat('tail', (z - tz) / s.tail, clamp((y - ty) / s.tailR), x) });
  // Legs: an upper part into the trunk, a lower, and a paw or a hoof.
  const lx = s.wide * 0.62;
  for (const x of [-1, 1] as const) {
    for (const fore of [true, false]) {
      const z = (fore ? m.front : m.hind) * 0.74;
      const [u, d] = fore ? (x < 0 ? (['fl1', 'fl2'] as const) : (['fr1', 'fr2'] as const)) : x < 0 ? (['hl1', 'hl2'] as const) : (['hr1', 'hr2'] as const);
      const r = s.legR;
      const back = fore ? 0 : r * 1.2;
      const thick = fore ? 1.55 : 2.1 * h;
      const LG: Ring[] = [
        [m.legTop + s.deep * 0.3, r * thick * 0.7, r * thick * 1.2, lx * 0.92, z],
        [m.legTop - (m.legTop - m.knee) * 0.35, r * thick * 0.72, r * thick * 1.05, lx, z],
        [m.knee, r * 0.98, r * 1.1, lx, z + back],
        [m.knee * 0.45, r * 0.78, r * 0.82, lx, z + back * 0.4],
        [r * 0.9, r * 0.9, r * 1.0, lx, z],
        [r * 0.15, r * 1.02, r * 1.35, lx, z - r * 0.3],
        [0, r * 0.7, r, lx, z - r * 0.3],
      ];
      const g = tube('y', fine ? LG : LG.filter((_, i) => i !== 1 && i !== 4 && i !== 6), { seg: fine ? 7 : 3 });
      b.add(x < 0 ? mirrorX(g) : g, 0xffffff, b.along(d, u, 'y', m.knee * 0.9, m.knee * 1.12), { soft: true, paint: (px, y) => mix(s.coat('leg', 1 - y / m.legTop, 0, x * (fore ? 1 : 0.5)), SHADE, 0.5 * ease(m.legTop * 0.55, m.legTop * 1.05, y) * ease(lx + r, lx - r, px * x)) });
    }
  }
  return b.build();
}

const defs = new Map<string, RigDef<BeastBone>>();
export function beastRig(id: string): RigDef<BeastBone> {
  let d = defs.get(id);
  if (!d) defs.set(id, (d = rigOf(BEASTS[id]!)));
  return d;
}
export const buildBeast = (id: string, fine: boolean): RigGeometry<BeastBone> => build(BEASTS[id]!, beastRig(id), fine);

const TAU = Math.PI * 2;

/** Pose a four-footed beast: returns how high its feet's level is lifted (a sitting cat's rump is on the ground). */
export function poseBeast(p: RigPose<BeastBone>, id: string, c: Creature, t: number, still: boolean, say = 0): number {
  const lift = posed(p, id, c, t, still);
  if (say > 0) {
    // (fauna2) Calling: the head comes up and forward; a cat that hisses lays its ears back.
    if (c.state !== 'swimming') p.nudge('neck', say * (c.state === 'grazing' ? 0.75 : 0.12));
    p.nudge('head', say * (0.25 + 0.05 * Math.sin(t * 13)));
    if (id.startsWith('cat-')) for (const e of ['earL', 'earR'] as const) p.rot(e, 0.9 * say, 0, 0);
  }
  return lift;
}

function posed(p: RigPose<BeastBone>, id: string, c: Creature, t: number, still: boolean): number {
  const s = BEASTS[id]!;
  const m = measure(s);
  p.reset();
  const look = c.look ?? 0;
  const own = look * 40;
  const head = c.head ?? 0;
  const cat = id.startsWith('cat-');
  const wave = (rate: number, k = 0) => (still ? 0 : Math.sin(t * rate + own + k));
  const leg = (a: 'fl' | 'fr' | 'hl' | 'hr', up: number, down: number) => {
    p.rot(`${a}1` as BeastBone, up, 0, 0);
    p.rot(`${a}2` as BeastBone, down, 0, 0);
  };
  // The head level at the end of the neck, whatever the neck does.
  const neck = (carry: number, nod = 0, turn = head) => {
    p.rot('neck', carry, turn * 0.4, 0, 'YXZ');
    p.rot('head', -carry + nod, turn * 0.6, 0, 'YXZ');
  };
  const flick = Math.max(0, wave(1.3) - 0.93) * 8;
  p.rot('earL', 0, 0, flick * 0.5);
  p.rot('earR', 0, 0, -Math.max(0, wave(1.1, 2) - 0.93) * 4);
  let tail = cat ? -0.9 : s.tail > 0.7 ? 1.4 : s.tail > 0.3 ? 0.55 : 0.9;
  let swing = wave(s.tail > 0.9 ? 1.2 : 0.8) * 0.12 + (s.tail > 0.9 ? Math.max(0, wave(0.7, 1) - 0.6) * wave(5) * 0.9 : 0);
  let curl = cat ? 0.5 : 0;
  let drop = 0;
  const L = m.legTop;
  // The legs reach for the ground: each paw is put where it goes and the two bones above it bent to it, whatever the
  // trunk does (`tilt`: nose up; `low`: how far it is let down).
  let tilt = 0;
  const L1 = m.legTop - m.knee;
  const L2 = m.knee;
  const reach = (which: 'fl' | 'fr' | 'hl' | 'hr', step: number, up = 0) => {
    const fore = which[0] === 'f';
    const rz = (fore ? m.front : m.hind) * 0.74;
    const [dy, dz] = [m.legTop - m.mid, rz - m.hind * 0.6];
    const y = m.mid - drop + dy * Math.cos(tilt) - dz * Math.sin(tilt) - up;
    // Ahead of the hip by `step`.
    const d = Math.min(L1 + L2 - 0.0005, Math.max(Math.abs(L1 - L2) + 0.0005, Math.hypot(step, y)));
    const a0 = Math.atan2(step, Math.max(0.001, y));
    // Standing, the joint is behind the line to the paw; let right down, it is folded up ahead of it.
    const a = a0 + (y < L * 0.6 ? 1 : -1) * Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
    const lower = Math.atan2(Math.sin(a0) * d - Math.sin(a) * L1, Math.cos(a0) * d - Math.cos(a) * L1);
    leg(which, a - tilt, lower - a);
  };
  // Cattle, sheep and horses carry the face down from the poll.
  const hoofed = s.high > 0.6 ? -0.55 : 0;
  const down = m.mid - s.deep * 0.94;
  switch (c.state) {
    case 'walking':
    case 'stalking':
    case 'running':
    case 'bolting': {
      const low = c.state === 'stalking';
      const run = c.state === 'running' || c.state === 'bolting';
      const a = still && !run ? 0 : run ? 0.8 : low ? 0.32 : 0.42;
      const ph = c.phase * TAU * (run ? 0.6 : 1);
      // A walk is four beats; a run bounds, the hind legs together.
      const ks = run ? [0, 0.5, Math.PI, Math.PI + 0.4] : [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5];
      drop = low ? L * 0.3 : run ? L * (0.08 - 0.12 * Math.abs(Math.sin(ph))) : L * 0.03;
      if (run) tilt = Math.sin(ph) * 0.14;
      (['fl', 'fr', 'hl', 'hr'] as const).forEach((w, i) => {
        const u = ph + ks[i]!;
        reach(w, Math.sin(u) * a * L * 0.95, Math.max(0, Math.cos(u)) * a * L * 0.5);
      });
      if (run) p.rot('body', tilt, 0, 0);
      neck(low ? -0.15 : s.carry * (hoofed ? 0.5 : 0.75), low ? 0.1 : hoofed);
      tail = low ? 0.2 : cat ? (run ? -0.2 : tail) : tail * (run ? 0.2 : 0.8);
      curl = low ? 0.1 : curl;
      break;
    }
    case 'crouching':
      drop = down * 0.82;
      reach('fl', L * 0.5);
      reach('fr', L * 0.35);
      reach('hl', L * 0.35);
      reach('hr', L * 0.45);
      neck(-0.2, 0.15);
      p.rot('body', wave(7) * 0.012, wave(9) * 0.03, 0);
      tail = 0.2;
      swing = wave(6) * 0.35;
      curl = 0;
      break;
    case 'springing':
      leg('fl', 1.25, 0.15);
      leg('fr', 1.05, 0.15);
      leg('hl', -1.1, 0.1);
      leg('hr', -0.95, 0.1);
      p.rot('body', 0.22, 0, 0);
      neck(0.1, 0);
      tail = 0.1;
      curl = 0;
      break;
    case 'sleeping':
    case 'cowering': {
      // A loaf: its paws under it, its head down on them (or, frightened, flat).
      const flat = c.state === 'cowering';
      drop = down;
      reach('fl', L * 0.35, 0.01);
      reach('fr', L * 0.35, 0.01);
      reach('hl', L * 0.4, 0.01);
      reach('hr', L * 0.4, 0.01);
      p.scale('chest', 1, 1 + wave(1.4) * 0.012, 1);
      neck(flat ? -0.35 : cat ? -0.25 : 0.1, flat ? 0.1 : -0.1, flat ? head : 0.5);
      tail = cat ? 0.5 : -0.05;
      swing = 1.7;
      curl = cat ? 0.15 : -0.05;
      if (flat) for (const e of ['earL', 'earR'] as const) p.rot(e, 0.9, 0, 0);
      break;
    }
    case 'sitting':
    case 'washing':
      if (cat || id === 'fox' || id === 'rabbit') {
        // Up from the haunches: the rump on the ground, and the trunk raised until the fore legs are all but straight.
        const [fy, fz] = [m.legTop - m.mid, m.front * 0.74 - m.hind * 0.6];
        const rump = (u: number) => m.mid - s.deep * 0.62 * Math.cos(u) - m.hind * 0.3 * Math.sin(u);
        for (tilt = 0.1; tilt < 1.1; tilt += 0.02) if (m.mid - rump(tilt) + fy * Math.cos(tilt) - fz * Math.sin(tilt) > L * 0.95) break;
        drop = rump(tilt);
        const up = tilt;
        const wash = c.state === 'washing' && !still ? 0.5 + 0.5 * Math.sin(t * 5.5 + own) : 0;
        p.rot('body', up, 0, 0);
        reach('fl', -L * 0.08);
        if (c.state === 'washing') leg('fr', 0.75 - wash * 0.25 - up * 0.2, 1.6 + wash * 0.3);
        else reach('fr', -L * 0.05);
        reach('hl', L * 0.55);
        reach('hr', L * 0.6);
        neck(s.carry - up * 0.55 + (c.state === 'washing' ? -0.5 : 0) + 0.25, c.state === 'washing' ? -0.65 - wash * 0.3 : -up * 0.45 - 0.22, c.state === 'washing' ? 0.45 : head);
        tail = cat ? 0.62 - up : -up - 0.05;
        swing = cat ? 1.55 + wave(1.6) * 0.08 : 0.2;
        curl = cat ? 0.2 : 0;
      } else neck(s.carry);
      break;
    case 'grazing':
    case 'feeding': {
      // The nose to the grass: the neck down by the leg's length, a pull now and then.
      const reach = Math.min(1.45, Math.asin(Math.min(1, (m.mid + s.deep * 0.35 - s.headR * 0.9) / (s.neck + s.head * 0.75))));
      const bite = wave(1.9) * 0.03;
      p.rot('neck', -reach * 0.86 + bite, head * 0.1 + wave(0.23) * 0.2, 0, 'YXZ');
      p.rot('head', -0.2 - bite * 2, 0, 0);
      break;
    }
    case 'swimming':
      // The otter, low in the water: its legs trailed, its back awash.
      leg('fl', -1.3, 0);
      leg('fr', -1.3, 0);
      leg('hl', -1.4 + wave(7) * 0.2, 0);
      leg('hr', -1.4 + wave(7, 3) * 0.2, 0);
      p.rot('body', 0.1, wave(2.2) * 0.06, 0);
      neck(0.25);
      tail = 0.1;
      swing = wave(2.6) * 0.3;
      drop = m.mid + 0.01;
      break;
    default:
      neck(s.carry + wave(0.9) * 0.02, hoofed);
  }
  p.rot('tail1', tail, swing * 0.6, 0, 'YXZ');
  p.rot('tail2', curl, swing, 0, 'YXZ');
  return -drop;
}

// ------------------------------------------------------------------ what is not on four legs

export type OddBone = 'body' | 'head' | 'tail' | 'finL' | 'finR' | 'legs';
const ODD = new RigDef<OddBone>([
  { name: 'body', at: [0, 0, 0] },
  { name: 'head', parent: 'body', at: [0, 0, 0] },
  { name: 'tail', parent: 'body', at: [0, 0, 0] },
  { name: 'finL', parent: 'body', at: [0, 0, 0] },
  { name: 'finR', parent: 'body', at: [0, 0, 0] },
  { name: 'legs', parent: 'body', at: [0, 0, 0] },
]);
export const oddRig = (): RigDef<OddBone> => ODD;
export const ODDS: ReadonlySet<string> = new Set(['grey-seal', 'porpoise', 'hedgehog', 'shore-crab', 'grey-mullet', 'mackerel']);

export function buildOdd(id: string, fine: boolean): RigGeometry<OddBone> {
  const b = new RigBuilder(ODD);
  const seg = fine ? 14 : 7;
  if (id === 'grey-seal') {
    // Bottling: upright in the water, its head and shoulders out, a long straight nose, spots.
    const spot = (x: number, y: number, z: number) => (Math.sin(x * 34 + y * 21) * Math.sin(z * 31 - y * 17) > 0.3 ? 0x3e4146 : y < 0.02 ? 0x6d7074 : 0x787b7e);
    b.add(tube('y', [[-0.6, 0.27, 0.3], [-0.2, 0.26, 0.28], [0.02, 0.205, 0.22], [0.16, 0.15, 0.165, 0, -0.01], [0.27, 0.13, 0.15, 0, -0.03], [0.36, 0.1, 0.115, 0, -0.03], [0.405, 0.035, 0.04, 0, -0.02]], { seg, smooth: fine ? 2 : 0 }), 0x75787b, 'body', { paint: spot });
    b.add(tube('z', [[-0.02, 0.105, 0.09, 0, 0.27], [-0.16, 0.085, 0.07, 0, 0.262], [-0.27, 0.062, 0.05, 0, 0.245], [-0.315, 0.045, 0.036, 0, 0.24], [-0.33, 0.012, 0.012, 0, 0.245]], { seg: fine ? 10 : 6, smooth: fine ? 1 : 0 }), 0x6f7275, 'head', { paint: (x, y, z) => (z < -0.312 ? 0x1c1c1e : y < 0.24 ? 0x9b9c9a : spot(x, y, z)) });
    for (const x of [-1, 1]) b.add(ball(0.019, x * 0.084, 0.302, -0.135, 0.7, 1, 1, fine ? 8 : 5), 0x0c0b0b, 'head');
  } else if (id === 'porpoise') {
    // The back and the small triangular fin, as it rolls: dark over, paler under.
    b.add(tube('z', [[-0.72, 0.03, 0.03, 0, -0.03], [-0.62, 0.1, 0.1, 0, -0.01], [-0.4, 0.165, 0.17], [-0.05, 0.19, 0.195], [0.3, 0.13, 0.15], [0.58, 0.045, 0.07], [0.72, 0.018, 0.03]], { seg, smooth: fine ? 2 : 0 }), 0x33383f, 'body', { paint: (_x, y) => (y < -0.06 ? 0xb9bcbc : y < 0 ? 0x6d7379 : 0x343a42) });
    b.add(tube('y', [[0.14, 0.014, 0.12, 0, 0.09], [0.22, 0.009, 0.066, 0, 0.12], [0.285, 0.003, 0.014, 0, 0.155]], { seg: fine ? 8 : 5 }), 0x2b3037, 'body');
    for (const x of [-1, 1]) b.add(tube('x', [[0, 0.06, 0.012, 0.7, 0], [x * 0.11, 0.05, 0.01, 0.75, 0], [x * 0.19, 0.012, 0.004, 0.84, 0]], { seg: 5 }), 0x2b3037, 'tail');
  } else if (id === 'hedgehog') {
    const spines = (x: number, y: number, z: number) => (Math.sin(x * 190) * Math.sin(z * 170 + y * 90) > 0.05 ? 0x5c4b38 : 0x2f2720);
    b.add(tube('z', [[-0.085, 0.03, 0.028, 0, 0.045], [-0.06, 0.056, 0.055, 0, 0.055], [0, 0.074, 0.073, 0, 0.066], [0.06, 0.066, 0.063, 0, 0.06], [0.1, 0.03, 0.03, 0, 0.045]], { seg: fine ? 16 : 7, smooth: fine ? 2 : 0 }), 0x4a3c2d, 'body', { paint: spines, flat: true });
    b.add(tube('z', [[-0.07, 0.034, 0.032, 0, 0.04], [-0.11, 0.02, 0.019, 0, 0.032], [-0.14, 0.007, 0.007, 0, 0.029]], { seg: fine ? 9 : 5 }), 0x9c8468, 'head');
    b.add(ball(0.006, 0, 0.03, -0.141, 1, 1, 1, 6), 0x171312, 'head');
    if (fine) for (const x of [-1, 1]) {
      b.add(ball(0.0045, x * 0.02, 0.047, -0.1, 1, 1, 1, 6), 0x0c0a09, 'head');
      b.add(ball(0.011, x * 0.028, 0.06, -0.074, 1, 1, 0.4, 7), 0x7c6650, 'head');
    }
    for (const x of [-1, 1]) for (const z of [-0.045, 0.05]) b.add(ball(0.013, x * 0.04, 0.009, z, 0.9, 0.7, 1.4, fine ? 6 : 4), 0x5c4a3a, 'legs');
  } else if (id === 'shore-crab') {
    b.add(tube('y', [[0.012, 0.022, 0.018], [0.02, 0.034, 0.027], [0.028, 0.03, 0.024, 0, 0.001], [0.033, 0.012, 0.01, 0, 0.002]], { seg: fine ? 10 : 6 }), 0x4c5a34, 'body', { paint: (x, _y, z) => (Math.sin(x * 300) * Math.sin(z * 260) > 0.4 ? 0x7d7a48 : 0x465230) });
    for (const x of [-1, 1] as const) {
      b.add(tube('x', [[x * 0.026, 0.005, 0.005, -0.018, 0.02], [x * 0.043, 0.006, 0.006, -0.034, 0.02], [x * 0.032, 0.009, 0.008, -0.05, 0.02], [x * 0.016, 0.002, 0.002, -0.056, 0.02]], { seg: fine ? 6 : 4 }), 0x5c6a3c, x < 0 ? 'finL' : 'finR');
      for (let i = 0; i < 4; i++) {
        const z = -0.008 + i * 0.01;
        b.add(tube('x', [[x * 0.026, 0.0035, 0.0035, z, 0.019], [x * 0.046, 0.003, 0.003, z * 1.7, 0.026], [x * 0.063, 0.0015, 0.0015, z * 2.2, 0.001]], { seg: 4 }), 0x5a5c36, 'legs');
      }
      if (fine) b.add(ball(0.003, x * 0.009, 0.034, -0.022, 1, 1.2, 1, 5), 0x14120f, 'body');
    }
  } else {
    // A shoal, seen from above: backs just under the surface, a fin or a tail through it.
    const mullet = id === 'grey-mullet';
    const L = mullet ? 0.5 : 0.36;
    const n = mullet ? 7 : 9;
    for (let i = 0; i < n; i++) {
      const a = i * 2.399;
      const r = (mullet ? 0.42 : 0.36) * Math.sqrt(i + 0.3);
      const [ox, oz] = [Math.sin(a) * r, Math.cos(a) * r * 1.25];
      const bone: OddBone = i % 3 === 0 ? 'body' : i % 3 === 1 ? 'finL' : 'finR';
      const y = -0.02 - (i % 4) * 0.012;
      b.add(tube('z', [[-0.5 * L, 0.008, 0.012, ox, y], [-0.32 * L, 0.055 * L * 1.5, 0.075 * L * 1.5, ox, y], [0, 0.075 * L * 1.5, 0.1 * L * 1.5, ox, y], [0.34 * L, 0.03 * L * 1.4, 0.05 * L * 1.4, ox, y], [0.42 * L, 0.006, 0.02, ox, y], [0.52 * L, 0.003, 0.055, ox, y + 0.006]], { seg: fine ? 7 : 3 }).translate(0, 0, oz), 0x5c6a6a, bone, { paint: (_x, yy, z) => (yy < y ? 0xc3cbca : mullet ? 0x4a5757 : Math.sin((z - oz) * 130) > 0 ? 0x1f4a4e : 0x2f7f7c) });
      b.add(tube('y', [[y + 0.03, 0.002, 0.05, ox, oz], [y + 0.075, 0.001, 0.02, ox, oz + 0.02]], { seg: 4 }), 0x39474a, bone);
    }
  }
  return b.build();
}

/** Pose one of these: returns how high its origin is over its place. */
export function poseOdd(p: RigPose<OddBone>, id: string, c: Creature, t: number, still: boolean): number {
  p.reset();
  const own = (c.look ?? 0) * 30;
  const w = (rate: number, k = 0) => (still ? 0 : Math.sin(t * rate + own + k));
  if (id === 'grey-seal') {
    const u = Math.min(1, Math.min(c.phase, 1 - c.phase) * 14);
    p.rot('body', 0.05 + w(0.8) * 0.03, (c.head ?? 0) * 0.8, w(0.6, 1) * 0.03, 'YXZ');
    return -0.42 * (1 - u) - 0.05 + w(1.1) * 0.025;
  }
  if (id === 'porpoise') {
    // One roll: the head up, the fin over, the tail after it.
    const u = c.phase;
    p.rot('body', 0.55 - 1.15 * u, 0, 0);
    p.rot('tail', w(6) * 0.03, 0, 0);
    return -0.3 + 0.36 * Math.sin(Math.PI * u);
  }
  if (id === 'hedgehog') {
    const curled = c.state === 'curled';
    if (curled) {
      p.scale('head', 0.001);
      p.scale('legs', 0.001);
      p.scale('body', 1.05, 1.15, 0.88);
      return -0.004;
    }
    p.rot('head', c.state === 'feeding' ? -0.25 + w(3) * 0.12 : 0, (c.head ?? 0) * 0.3, 0);
    p.rot('body', 0, c.state === 'walking' ? w(7) * 0.06 : 0, 0);
    return 0;
  }
  if (id === 'shore-crab') {
    p.rot('finL', w(1.3) * 0.12, 0, 0);
    p.rot('finR', w(1.1, 2) * 0.12, 0, 0);
    p.move('legs', 0, c.state === 'walking' || c.state === 'bolting' ? Math.abs(w(22)) * 0.004 : 0, 0);
    // It goes sideways.
    p.rot('body', 0, Math.PI / 2, 0);
    return 0;
  }
  p.rot('body', 0, w(0.9) * 0.05, 0);
  p.rot('finL', 0, w(1.3, 1) * 0.12, 0);
  p.rot('finR', 0, w(1.1, 3) * 0.12, 0);
  p.move('finL', 0, w(0.7) * 0.02, 0);
  p.move('finR', 0, w(0.8, 2) * 0.02, 0);
  return 0.012 + w(0.5) * 0.012;
}
