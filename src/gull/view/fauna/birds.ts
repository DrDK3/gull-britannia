/**
 * The birds of the Dart, drawn (agent fauna, O-113): one jointed bird, built to each species' own measurements and
 * painted in its own plumage, near to and far off. The numbers and the colours are from docs/1967/wildlife.md.
 *
 * Model frame: forward −z, up +y, right +x (../rig.ts). The origin is the middle of the body; the bird is built level,
 * as it flies, and stood up on its legs by the pose.
 */
import * as THREE from 'three';
import type { Creature } from '../../game/wildlife';
import { RigBuilder, RigDef, RigPose, type RigGeometry } from '../rig';
import { ball, mirrorX, place, slab, tube, type Ring } from '../shapes';

export type Part = 'body' | 'neck' | 'head' | 'top' | 'under' | 'fold' | 'tail';
/**
 * A colour for a face of a part: `u` runs from the front (or the wing's root) to the back (its tip), 0 to 1; `v` from
 * the belly to the back, −1 to 1 (on the open wing, from its leading edge to its trailing one, 0 to 1).
 */
export type Plumage = (part: Part, u: number, v: number, look: number) => number;

export interface BirdSpec {
  /** Bill to tail, and wing tip to tip (m). */
  len: number;
  span: number;
  /** Of the length: the body without the neck, bill and tail; its greatest half-width and half-depth. */
  body: number;
  wide: number;
  deep: number;
  /** Of the length: the neck, the head's radius, the bill (and how thick at its root), the tail. */
  neck: number;
  head: number;
  bill: number;
  billR: number;
  tail: number;
  /** How wide the tail's end is, of its length, and how far it is forked (the swallow). */
  fan?: number;
  fork?: number;
  /** The legs from the belly to the ground, of the length; how the body stands (rad, up from level). */
  leg: number;
  upright: number;
  /** The wing: its chord at the root (of the span), how pointed (0 round and fingered, 1 a sickle), its droop in a glide. */
  chord: number;
  point: number;
  glide?: number;
  /** How the neck is carried standing (rad up from the body's line) and on the wing (the heron's is folded back). */
  carry?: number;
  foldNeck?: boolean;
  colour: Plumage;
  billC: number;
  legC: number;
  eye: number;
  /** A hooked bill (hawks, cormorants), a crest (the heron's plumes). */
  hook?: boolean;
  crest?: number;
}

/** A streaked bird: two tones in broken lines along it. */
const streak = (a: number, b: number, u: number, v: number, k = 9) => (Math.sin(u * k * 6.3 + Math.floor((v + 1) * 5) * 2.4) > 0.1 ? a : b);

export const BIRDS: Readonly<Record<string, BirdSpec>> = {
  pigeon: {
    len: 0.33, span: 0.66, body: 0.56, wide: 0.17, deep: 0.17, neck: 0.12, head: 0.068, bill: 0.055, billR: 0.018, tail: 0.3, fan: 0.4, leg: 0.12, upright: 0.42, chord: 0.2, point: 0.62, glide: 0.3, carry: 0.5,
    colour: (p, u, v, k) => {
      // Four kinds of town pigeon: the blue rock with its two bars, the chequer, the dark, and one mostly white.
      const kind = k < 0.45 ? 0 : k < 0.72 ? 1 : k < 0.9 ? 2 : 3;
      const base = [0x8d97a6, 0x747d8c, 0x4c515c, 0xd9d8d4][kind]!;
      if (p === 'neck') return kind === 3 ? 0xc9c6c0 : v > -0.2 ? 0x3f6a5a : 0x6b4a72;
      if (p === 'head') return kind === 3 ? 0xdcdad6 : 0x586072;
      if (p === 'tail') return u > 0.72 ? 0x2c2f37 : base;
      if (p === 'under') return kind === 2 ? 0x8a8f99 : 0xd2d5da;
      if (p === 'top') return u > 0.8 ? 0x3b3f49 : v > 0.52 && v < 0.75 && u < 0.6 ? 0x2b2e36 : base;
      if (p === 'fold') return (u > 0.5 && u < 0.58) || (u > 0.66 && u < 0.75) || u > 0.9 ? 0x2b2e36 : kind === 1 && Math.sin(u * 40) * Math.sin(v * 9) > 0.1 ? 0x3c404b : kind === 2 ? 0x5a5f6a : kind === 3 ? 0xe4e2dd : 0xa3acb8;
      return u < 0.24 ? (kind === 3 ? 0xd0cdc8 : 0x5d5f78) : u > 0.82 && v > 0 ? 0xe6e8ea : base;
    },
    billC: 0x3a3836, legC: 0xb2444a, eye: 0xd06a24,
  },
  jackdaw: {
    len: 0.33, span: 0.7, body: 0.56, wide: 0.16, deep: 0.17, neck: 0.1, head: 0.08, bill: 0.085, billR: 0.028, tail: 0.32, fan: 0.45, leg: 0.18, upright: 0.45, chord: 0.2, point: 0.35, carry: 0.35,
    colour: (p, u, v) => (p === 'neck' ? (v > -0.4 ? 0x868c96 : 0x33353c) : p === 'head' ? (u > 0.62 ? 0x868c96 : 0x1b1c21) : p === 'body' ? (v < 0 ? 0x34363d : 0x23252c) : p === 'under' ? 0x33353b : 0x1d1f28),
    billC: 0x1a1a1c, legC: 0x1a1a1c, eye: 0xd8dde0,
  },
  'house-sparrow': {
    len: 0.15, span: 0.23, body: 0.56, wide: 0.19, deep: 0.2, neck: 0.05, head: 0.11, bill: 0.08, billR: 0.04, tail: 0.34, fan: 0.4, leg: 0.16, upright: 0.5, chord: 0.24, point: 0.3, carry: 0.2,
    colour: (p, u, v, k) => {
      const cock = k < 0.55;
      if (p === 'head' || p === 'neck') return cock ? (v > 0.55 ? 0x76757a : v < -0.35 ? 0x201d1b : v > 0 ? 0x6e3a20 : 0xc9c5bd) : v > 0.3 ? 0x85705a : v > 0 ? 0xc9b494 : 0xb5a48c;
      if (p === 'body') return v < 0.1 ? (cock && u < 0.24 ? 0x201d1b : 0xb8afa2) : streak(0x86603f, 0x573f2b, u, v);
      if (p === 'fold') return u > 0.28 && u < 0.36 && v > -0.3 ? 0xc9b79c : streak(cock ? 0x85502f : 0x86694d, 0x573a26, u, v, 5);
      if (p === 'under') return 0xa49a8d;
      return streak(0x7a5a3c, 0x3d2d20, u, v, 6);
    },
    billC: 0x3a3632, legC: 0x9a7058, eye: 0x1a1412,
  },
  starling: {
    len: 0.21, span: 0.39, body: 0.6, wide: 0.17, deep: 0.17, neck: 0.06, head: 0.09, bill: 0.13, billR: 0.022, tail: 0.24, fan: 0.45, leg: 0.17, upright: 0.5, chord: 0.21, point: 0.75, carry: 0.3,
    colour: (p, u, v, k) => {
      // A third are the year's young, mouse brown.
      if (k > 0.68) return p === 'under' || (p === 'neck' && v < 0) ? 0x9c8f80 : p === 'body' && v < -0.2 ? 0x8d8072 : 0x6d6052;
      if (p === 'top' || p === 'fold' || p === 'tail') return u > 0.6 ? 0x2a2522 : 0x2f2a2a;
      if (p === 'under') return 0x5c5349;
      return Math.sin(u * 47 + v * 13) > 0.75 ? 0x4d4a3c : v > 0.1 ? 0x1f3a33 : p === 'neck' ? 0x38274a : 0x22252d;
    },
    billC: 0xd2ab3e, legC: 0x9c5142, eye: 0x17110e,
  },
  swift: { len: 0.17, span: 0.42, body: 0.62, wide: 0.13, deep: 0.13, neck: 0.03, head: 0.095, bill: 0.02, billR: 0.02, tail: 0.32, fan: 0.35, fork: 0.35, leg: 0.03, upright: 0.2, chord: 0.12, point: 1, glide: -0.12, colour: (p, _u, v) => (p === 'head' && v < -0.3 ? 0xa89f94 : p === 'under' ? 0x4a423c : 0x2c2622), billC: 0x15110f, legC: 0x15110f, eye: 0x0c0a09 },
  swallow: {
    len: 0.19, span: 0.33, body: 0.44, wide: 0.13, deep: 0.13, neck: 0.03, head: 0.085, bill: 0.03, billR: 0.018, tail: 0.5, fan: 0.42, fork: 0.72, leg: 0.05, upright: 0.35, chord: 0.17, point: 0.92,
    colour: (p, u, v) => (p === 'head' ? (v < -0.05 && u < 0.7 ? 0x8a3420 : 0x1c2a52) : p === 'neck' ? 0x1b2648 : p === 'body' ? (v < 0 ? 0xead9c4 : 0x1c2a52) : p === 'under' ? (v < 0.45 ? 0xe6d8c6 : 0x4a4a50) : p === 'tail' ? 0x1a2443 : 0x1b2647),
    billC: 0x15151a, legC: 0x15151a, eye: 0x0c0a09,
  },
  'house-martin': { len: 0.14, span: 0.28, body: 0.56, wide: 0.16, deep: 0.16, neck: 0.03, head: 0.1, bill: 0.03, billR: 0.02, tail: 0.3, fan: 0.45, fork: 0.35, leg: 0.05, upright: 0.35, chord: 0.19, point: 0.88, colour: (p, u, v) => (p === 'body' ? (v < 0.05 || u > 0.72 ? 0xf0efea : 0x1b2440) : p === 'head' || p === 'neck' ? (v < -0.1 ? 0xf0efea : 0x1b2440) : p === 'under' ? (v < 0.4 ? 0xdcdad4 : 0x55545a) : 0x1d2132), billC: 0x15151a, legC: 0xe8e6e0, eye: 0x0c0a09 },
  blackbird: {
    len: 0.25, span: 0.36, body: 0.5, wide: 0.17, deep: 0.17, neck: 0.06, head: 0.08, bill: 0.095, billR: 0.022, tail: 0.4, fan: 0.4, leg: 0.17, upright: 0.42, chord: 0.24, point: 0.35, carry: 0.35,
    colour: (p, u, v, k) => (k < 0.65 ? (p === 'under' ? 0x2a2a2d : 0x17171a) : p === 'head' || p === 'body' || p === 'neck' ? (v < 0 ? streak(0x6b4f38, 0x4f3a2a, u, v) : 0x4a382a) : 0x443428),
    billC: 0xe08a1c, legC: 0x4a3626, eye: 0xc88420,
  },
  robin: { len: 0.14, span: 0.21, body: 0.58, wide: 0.21, deep: 0.22, neck: 0.03, head: 0.115, bill: 0.075, billR: 0.02, tail: 0.34, fan: 0.35, leg: 0.22, upright: 0.6, chord: 0.24, point: 0.3, carry: 0.1, colour: (p, u, v) => (p === 'head' ? (v < 0.35 && u < 0.75 ? 0xcb5a1e : 0x7a6a4c) : p === 'neck' ? (v < 0.45 ? 0xcb5a1e : 0x7a6a4c) : p === 'body' ? (v < 0.25 ? (u < 0.42 ? 0xcb5a1e : 0xe2dccf) : 0x7a6a4c) : p === 'under' ? 0xb0a284 : 0x6f5f44), billC: 0x2a2420, legC: 0x6b4634, eye: 0x120d0b },
  cormorant: {
    len: 0.9, span: 1.4, body: 0.44, wide: 0.115, deep: 0.115, neck: 0.24, head: 0.042, bill: 0.085, billR: 0.014, tail: 0.2, fan: 0.55, leg: 0.09, upright: 0.95, chord: 0.17, point: 0.25, carry: 0.35, hook: true,
    colour: (p, u, v, k) => {
      const young = k > 0.72;
      if (p === 'head') return u < 0.35 && v < 0 ? 0xd9a62c : v < -0.05 && u < 0.8 ? 0xe6e2d8 : young ? 0x4a3f33 : 0x1b2228;
      if (young && (p === 'body' || p === 'neck') && v < -0.1) return u < 0.75 ? 0xcfc4b0 : 0x5a4d3e;
      if (p === 'body') return v < 0.1 ? 0x171d24 : Math.sin(u * 60 + v * 11) > 0.55 ? 0x1b1d20 : 0x4a4334;
      if (p === 'top' || p === 'fold') return u > 0.6 ? 0x1a1b1f : Math.sin(u * 50 + v * 14) > 0.5 ? 0x1c1d20 : 0x50483a;
      return young ? 0x3c342b : 0x191e25;
    },
    billC: 0xa9a48f, legC: 0x1c1b1b, eye: 0x2c8a63,
  },
  shag: { len: 0.72, span: 0.98, body: 0.45, wide: 0.11, deep: 0.11, neck: 0.22, head: 0.042, bill: 0.085, billR: 0.011, tail: 0.19, fan: 0.5, leg: 0.09, upright: 1.0, chord: 0.17, point: 0.3, carry: 0.35, hook: true, crest: 0.02, colour: (p, u, v) => (p === 'head' && u < 0.3 && v < -0.2 ? 0xe0b32c : v > 0.1 || p === 'top' ? (Math.sin(u * 50 + v * 12) > 0.6 ? 0x10241c : 0x1a3a2c) : 0x14271f), billC: 0x2b2a26, legC: 0x161616, eye: 0x1fa06a },
  'grey-heron': {
    len: 0.95, span: 1.85, body: 0.36, wide: 0.085, deep: 0.1, neck: 0.36, head: 0.036, bill: 0.135, billR: 0.015, tail: 0.13, fan: 0.6, leg: 0.42, upright: 0.5, chord: 0.2, point: 0.08, glide: -0.2, carry: 0.75, foldNeck: true, crest: 0.12,
    colour: (p, u, v) => (p === 'head' ? (v > 0.25 && u > 0.3 ? 0x1c1e24 : 0xe9e8e4) : p === 'neck' ? (v < -0.55 && Math.sin(u * 60) > 0 ? 0x2a2c32 : 0xd9d8d3) : p === 'body' ? (v < -0.2 ? 0xd8d8d4 : 0x8b95a0) : p === 'top' ? (u > 0.52 || v > 0.62 ? 0x262a33 : 0x919ca8) : p === 'under' ? 0x7b838d : p === 'fold' ? (u > 0.8 || v < -0.55 ? 0x262a33 : 0x909aa6) : 0x8c949d),
    billC: 0xd59a3a, legC: 0x8a7b52, eye: 0xe6c640,
  },
  'mute-swan': {
    len: 1.5, span: 2.2, body: 0.5, wide: 0.15, deep: 0.13, neck: 0.42, head: 0.034, bill: 0.055, billR: 0.017, tail: 0.13, fan: 0.6, leg: 0.1, upright: 0.05, chord: 0.17, point: 0.2, carry: 1.25,
    colour: (p, _u, v) => (p === 'neck' || p === 'head' ? 0xf3f0e6 : v < -0.4 ? 0xdedcd4 : 0xf5f4ef),
    billC: 0xdf6a2a, legC: 0x1c1c1e, eye: 0x120f0e,
  },
  mallard: {
    len: 0.56, span: 0.9, body: 0.58, wide: 0.155, deep: 0.13, neck: 0.13, head: 0.062, bill: 0.09, billR: 0.022, tail: 0.17, fan: 0.5, leg: 0.1, upright: 0.12, chord: 0.15, point: 0.55, carry: 0.85,
    colour: (p, u, v, k) => {
      const drake = k < 0.55;
      if (!drake) return p === 'under' ? 0xb3a892 : p === 'head' && v > 0.45 ? 0x4b3a2a : (p === 'top' || p === 'fold') && u > 0.55 && u < 0.66 ? 0x3d4f9a : streak(0x9b7c55, 0x57422d, u, v, 8);
      if (p === 'head') return v > -0.2 ? 0x12573c : 0x0f4a38;
      if (p === 'neck') return u > 0.72 ? 0x5a2f20 : u > 0.6 ? 0xefece4 : 0x12543a;
      if (p === 'body') return u < 0.27 ? 0x5a2f20 : u > 0.86 ? 0x15161a : v > 0.5 ? 0x7b746c : 0xb9b6b0;
      if (p === 'tail') return u < 0.4 ? 0x18191d : 0xe4e1da;
      if (p === 'under') return 0xd9d6cf;
      return u > 0.55 && u < 0.66 ? 0x3d4f9a : u > 0.7 ? 0x6c655c : 0x958f86;
    },
    billC: 0xc4b23c, legC: 0xd9772a, eye: 0x17110e,
  },
  oystercatcher: { len: 0.43, span: 0.83, body: 0.5, wide: 0.15, deep: 0.15, neck: 0.08, head: 0.066, bill: 0.175, billR: 0.015, tail: 0.2, fan: 0.5, leg: 0.2, upright: 0.15, chord: 0.17, point: 0.65, carry: 0.45, colour: (p, u, v) => (p === 'top' ? (v > 0.42 ? 0xf0eee8 : 0x1b1b1e) : p === 'under' ? 0xeceae4 : p === 'fold' ? (v < -0.55 ? 0xf0eee8 : 0x1b1b1e) : p === 'tail' ? (u > 0.55 ? 0x1b1b1e : 0xf0eee8) : p === 'body' ? (u > 0.26 && v < 0.05 ? 0xf0eee8 : 0x1b1b1e) : 0x1a1a1d), billC: 0xe2571f, legC: 0xd98a86, eye: 0xd0301e },
  'rock-pipit': { len: 0.17, span: 0.25, body: 0.52, wide: 0.16, deep: 0.16, neck: 0.05, head: 0.09, bill: 0.08, billR: 0.017, tail: 0.38, fan: 0.35, leg: 0.17, upright: 0.35, chord: 0.22, point: 0.4, carry: 0.3, colour: (p, u, v) => (p === 'under' ? 0x9c9580 : v < 0 && p !== 'top' && p !== 'tail' && p !== 'fold' ? streak(0xc6bea2, 0x5f5a48, u, v, 7) : streak(0x6c6952, 0x4e4c3c, u, v, 6)), billC: 0x3a332c, legC: 0x4d342a, eye: 0x120d0b },
  gannet: { len: 0.92, span: 1.75, body: 0.48, wide: 0.095, deep: 0.1, neck: 0.13, head: 0.05, bill: 0.11, billR: 0.021, tail: 0.24, fan: 0.22, leg: 0.06, upright: 0.4, chord: 0.12, point: 0.95, glide: -0.1, carry: 0.2, colour: (p, u) => (p === 'top' || p === 'under' ? (u > 0.66 ? 0x24211f : 0xf4f2ec) : p === 'fold' ? (u > 0.62 ? 0x24211f : 0xf4f2ec) : p === 'head' || (p === 'neck' && u > 0.4) ? 0xe7c98a : 0xf4f2ec), billC: 0xb9c6d2, legC: 0x2c2c2c, eye: 0xbcd4dc },
  buzzard: { len: 0.54, span: 1.25, body: 0.5, wide: 0.15, deep: 0.15, neck: 0.05, head: 0.075, bill: 0.05, billR: 0.022, tail: 0.32, fan: 0.95, leg: 0.12, upright: 0.9, chord: 0.21, point: 0, glide: 0.22, hook: true, carry: 0.1, colour: (p, u, v) => (p === 'under' ? (u > 0.86 || v > 0.86 ? 0x2c211a : u > 0.55 ? 0xd9cfbd : v < 0.42 ? 0x5a4030 : 0xb6a68e) : p === 'tail' ? (u > 0.86 ? 0x33261d : Math.sin(u * 40) > 0 ? 0x9b8a72 : 0x7d6a55) : p === 'body' && v < 0 ? (u > 0.3 && u < 0.55 ? 0xcdbfa6 : 0x5c4432) : 0x4b3627), billC: 0x3a3732, legC: 0xd6ab37, eye: 0x3a2516 },
  kestrel: { len: 0.34, span: 0.75, body: 0.44, wide: 0.13, deep: 0.13, neck: 0.04, head: 0.08, bill: 0.045, billR: 0.02, tail: 0.46, fan: 0.55, leg: 0.1, upright: 0.95, chord: 0.16, point: 0.78, hook: true, carry: 0.1, colour: (p, u, v, k) => { const cock = k < 0.6; if (p === 'tail') return u > 0.84 ? 0x1f1c1c : cock ? 0x8b95a2 : Math.sin(u * 45) > 0.2 ? 0x3a2a20 : 0xa4633a; if (p === 'head' || p === 'neck') return cock ? (v < -0.4 ? 0xd9cbb0 : 0x8791a0) : 0x9c6640; if (p === 'under') return u > 0.8 ? 0x8b8478 : 0xdfd4be; if (p === 'top' || p === 'fold') return u > 0.58 ? 0x2c2624 : Math.sin(u * 60 + v * 20) > 0.6 ? 0x2c201a : 0xa65a34; return v < 0 ? (Math.sin(u * 50 + v * 20) > 0.6 ? 0x4a3828 : 0xdcc8a4) : 0xa65a34; }, billC: 0x3b4048, legC: 0xdcae34, eye: 0x120d0b },
  rook: { len: 0.46, span: 0.9, body: 0.54, wide: 0.15, deep: 0.16, neck: 0.08, head: 0.068, bill: 0.125, billR: 0.026, tail: 0.32, fan: 0.55, leg: 0.17, upright: 0.4, chord: 0.21, point: 0.12, carry: 0.35, colour: (p, u, v) => (p === 'head' && u < 0.3 ? 0xb5b0a8 : p === 'under' ? 0x2c2b33 : v > 0.2 ? 0x24222e : 0x1a1a20), billC: 0x8f8b84, legC: 0x19191b, eye: 0x140f0e },
  'carrion-crow': { len: 0.47, span: 0.98, body: 0.54, wide: 0.15, deep: 0.16, neck: 0.08, head: 0.072, bill: 0.115, billR: 0.031, tail: 0.32, fan: 0.5, leg: 0.17, upright: 0.4, chord: 0.21, point: 0.12, carry: 0.35, colour: (p, _u, v) => (p === 'under' ? 0x2a2b30 : v > 0.2 ? 0x1e222a : 0x17181c), billC: 0x141416, legC: 0x161618, eye: 0x140f0e },
  kingfisher: { len: 0.165, span: 0.25, body: 0.5, wide: 0.19, deep: 0.19, neck: 0.03, head: 0.13, bill: 0.24, billR: 0.028, tail: 0.18, fan: 0.4, leg: 0.05, upright: 0.8, chord: 0.24, point: 0.35, carry: 0, colour: (p, u, v) => (p === 'head' ? (v > 0.25 ? 0x1d7f8e : u > 0.45 && v < -0.1 ? 0xf0ece2 : u > 0.3 ? 0xc8641e : 0x1d7f8e) : p === 'body' ? (v > 0.35 ? 0x35bfe0 : v > 0 ? 0x1b7f92 : 0xc9651f) : p === 'under' ? 0xc97234 : p === 'tail' ? 0x1b6fae : p === 'neck' ? (v < 0 ? 0xf0ece2 : 0x1d7f8e) : Math.sin(u * 50) > 0.7 ? 0x6ad4e6 : 0x166d7e), billC: 0x1a1a1c, legC: 0xd6451e, eye: 0x120d0b },
  peregrine: { len: 0.45, span: 1.02, body: 0.52, wide: 0.15, deep: 0.16, neck: 0.04, head: 0.08, bill: 0.045, billR: 0.024, tail: 0.32, fan: 0.42, leg: 0.1, upright: 1.0, chord: 0.17, point: 0.85, hook: true, carry: 0.05, colour: (p, u, v) => (p === 'head' ? (v > -0.05 || (u > 0.3 && u < 0.55 && v > -0.7) ? 0x23272f : 0xece8de) : p === 'neck' ? (v > 0 ? 0x2c313a : 0xece8de) : p === 'under' ? (Math.sin(u * 60) > 0.2 ? 0xc9c6be : 0x70757d) : p === 'tail' ? (Math.sin(u * 45) > 0.3 ? 0x3a4049 : 0x6b7480) : p === 'body' && v < 0.05 ? (u > 0.35 && Math.sin(u * 75) > 0.3 ? 0xc3bfb4 : 0xe6e0d2) : 0x535c69), billC: 0x4a5058, legC: 0xdfb232, eye: 0x120d0b },
  'cirl-bunting': { len: 0.16, span: 0.24, body: 0.53, wide: 0.17, deep: 0.17, neck: 0.04, head: 0.1, bill: 0.06, billR: 0.026, tail: 0.4, fan: 0.4, leg: 0.14, upright: 0.55, chord: 0.23, point: 0.35, carry: 0.2, colour: (p, u, v) => (p === 'head' ? (v > 0.6 ? 0x5a5c36 : v > 0.25 ? 0xe3c83a : v > 0 ? 0x26251c : v > -0.4 ? 0xe3c83a : 0x1e1e19) : p === 'neck' ? (v < -0.2 ? 0xe3c83a : 0x6a6d44) : p === 'body' ? (v < 0.1 ? (u < 0.3 ? 0x7b8052 : 0xe0cf76) : streak(0x85502f, 0x643f29, u, v)) : p === 'under' ? 0xcfc48c : streak(0x7a5036, 0x5c3e2b, u, v, 6)), billC: 0x5d6068, legC: 0xb98068, eye: 0x120d0b },
  'barn-owl': { len: 0.35, span: 0.89, body: 0.56, wide: 0.17, deep: 0.17, neck: 0.02, head: 0.13, bill: 0.02, billR: 0.018, tail: 0.24, fan: 0.55, leg: 0.12, upright: 1.1, chord: 0.22, point: 0.3, hook: true, carry: 0, colour: (p, u, v) => (p === 'head' ? (u < 0.55 ? 0xf5f1e8 : 0xcfa15c) : p === 'under' ? 0xf4f1ea : p === 'body' || p === 'neck' ? (v < 0.1 ? 0xf5f2ea : 0xcda05c) : Math.sin(u * 42 + v * 9) > 0.55 ? 0xa58658 : 0xd3a765), billC: 0xd8cdb8, legC: 0xe4dcc8, eye: 0x15100e },
  'greater-horseshoe-bat': { len: 0.09, span: 0.37, body: 0.66, wide: 0.2, deep: 0.2, neck: 0.02, head: 0.17, bill: 0.05, billR: 0.06, tail: 0.17, fan: 1.1, leg: 0.03, upright: 0, chord: 0.24, point: 0.45, colour: (p, _u, v) => (p === 'top' || p === 'under' || p === 'tail' || p === 'fold' ? 0x4a3b33 : v < 0 ? 0xb09a80 : 0x8a6c50), billC: 0x9c7f6a, legC: 0x4a3b33, eye: 0x0c0a09, crest: 0.12 },
};

export type BirdBone = 'body' | 'neck' | 'head' | 'tail' | 'humL' | 'handL' | 'foldL' | 'humR' | 'handR' | 'foldR' | 'legL' | 'legR' | 'neck2' | 'jaw';

/** The joints and lengths of a species in metres. */
function measure(s: BirdSpec) {
  const L = s.len;
  const B = s.body * L;
  const front = -B * 0.5;
  const root = { x: s.wide * L * 0.72, y: s.deep * L * 0.42, z: -B * 0.2 };
  const half = s.span / 2 - root.x;
  return { L, B, front, W: s.wide * L, D: s.deep * L, N: s.neck * L, H: s.head * L, bill: s.bill * L, T: s.tail * L, leg: s.leg * L, root, half, wrist: root.x + half * 0.42, chord: s.chord * s.span };
}

function rigOf(s: BirdSpec): RigDef<BirdBone> {
  const m = measure(s);
  const nz = m.front * 0.82;
  return new RigDef<BirdBone>([
    { name: 'body', at: [0, 0, 0] },
    { name: 'neck', parent: 'body', at: [0, m.D * 0.25, nz] },
    { name: 'neck2', parent: 'neck', at: [0, m.D * 0.25, nz - m.N * 0.5] },
    { name: 'head', parent: 'neck2', at: [0, m.D * 0.25, nz - m.N] },
    { name: 'tail', parent: 'body', at: [0, m.D * 0.15, m.B * 0.44] },
    { name: 'humL', parent: 'body', at: [-m.root.x, m.root.y, m.root.z] },
    { name: 'handL', parent: 'humL', at: [-m.wrist, m.root.y, m.root.z] },
    { name: 'foldL', parent: 'body', at: [-m.W * 0.8, m.D * 0.3, m.root.z] },
    { name: 'humR', parent: 'body', at: [m.root.x, m.root.y, m.root.z] },
    { name: 'handR', parent: 'humR', at: [m.wrist, m.root.y, m.root.z] },
    { name: 'foldR', parent: 'body', at: [m.W * 0.8, m.D * 0.3, m.root.z] },
    { name: 'legL', parent: 'body', at: [-m.W * 0.42, -m.D * 0.55, m.B * 0.06] },
    { name: 'legR', parent: 'body', at: [m.W * 0.42, -m.D * 0.55, m.B * 0.06] },
    { name: 'jaw', parent: 'head', at: [0, m.D * 0.25 - m.H * 0.01, nz - m.N - m.H * 0.85] },
  ]);
}

/** The open wing's leading edge and chord at `t` (0 root, 1 tip), before the tip's own shape. */
function wingPlan(s: BirdSpec, t: number): { le: number; te: number } {
  const p = s.point;
  // Forward to the wrist, then swept back: a sickle sweeps the most.
  const le = t < 0.42 ? -0.24 * (t / 0.42) : -0.24 + ((t - 0.42) / 0.58) ** 1.5 * (0.35 + 1.15 * p);
  const c = 1 - 0.1 * t - (p > 0.5 ? 0.85 * t ** (2.4 - p) : 0.32 * t ** 3);
  return { le, te: le + Math.max(0.05, c) };
}

function build(s: BirdSpec, def: RigDef<BirdBone>, fine: boolean, look: number, open: boolean): RigGeometry<BirdBone> {
  const b = new RigBuilder(def);
  const m = measure(s);
  const seg = fine ? 10 : 5;
  const paint = s.colour;
  const L = m.L;
  // ---------------------------------------------------------------- body
  const body: Ring[] = [
    [-0.5, 0.16, 0.2, 0, 0.26],
    [-0.44, 0.52, 0.5, 0, 0.16],
    [-0.3, 0.86, 0.84, 0, 0.04],
    [-0.12, 1, 1, 0, 0],
    [0.1, 0.94, 0.94, 0, 0.02],
    [0.28, 0.72, 0.72, 0, 0.1],
    [0.42, 0.42, 0.42, 0, 0.17],
    [0.5, 0.16, 0.14, 0, 0.2],
  ].map(([z, rx, ry, cx, cy]) => [z! * m.B, rx! * m.W, ry! * m.D, cx!, cy! * m.D] as const);
  const tone = (part: Part, u: number, v: number) => paint(part, u, v, look);
  b.add(tube('z', body, { seg, smooth: fine ? 1 : 0 }), 0xffffff, 'body', { paint: (_x, y, z) => tone('body', z / m.B + 0.5, Math.max(-1, Math.min(1, y / m.D))) });
  // ---------------------------------------------------------------- neck and head
  const nz = m.front * 0.82;
  const ny = m.D * 0.25;
  const thin = s.neck > 0.2;
  const r0 = m.D * (thin ? 0.46 : 0.7);
  const r1 = m.H * (thin ? 0.72 : 0.86);
  const nk: Ring[] = [];
  const steps = fine ? 5 : 2;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const r = (r0 + (r1 - r0) * Math.min(1, u * (thin ? 2.2 : 1))) * (i === steps ? 0.55 : 1);
    nk.push([nz + m.B * 0.06 - (m.N + m.B * 0.06) * u, r, r, 0, ny]);
  }
  const lower = b.along('neck', 'neck2', 'z', nz - m.N * 0.3, nz - m.N * 0.7);
  const root = b.along('body', 'neck', 'z', nz + m.B * 0.06, nz - m.N * 0.12);
  const top = b.along('neck2', 'head', 'z', nz - m.N * 0.8, nz - m.N);
  b.add(tube('z', nk, { seg: fine ? 8 : 4, open: 'both' }), 0xffffff, (x, y, z, o) => (z > nz - m.N * 0.2 ? root(x, y, z, o) : z > nz - m.N * 0.75 ? lower(x, y, z, o) : top(x, y, z, o)), {
    paint: (_x, y, z) => tone('neck', 1 - Math.max(0, Math.min(1, (nz + m.B * 0.06 - z) / (m.N + m.B * 0.06))), Math.max(-1, Math.min(1, (y - ny) / r0))),
  });
  const hz = nz - m.N;
  const H = m.H;
  const hy = ny + H * 0.15;
  const HEAD: Ring[] = [
    [hz + H * 0.95, H * 0.3, H * 0.32, 0, hy - H * 0.05],
    [hz + H * 0.6, H * 0.78, H * 0.78, 0, hy],
    [hz, H * 0.96, H, 0, hy],
    [hz - H * 0.6, H * 0.8, H * 0.8, 0, hy - H * 0.04],
    [hz - H * 1.05, H * 0.42, H * 0.44, 0, hy - H * 0.14],
  ];
  b.add(tube('z', HEAD, { seg: fine ? 10 : 5, smooth: fine ? 1 : 0 }), 0xffffff, 'head', { paint: (_x, y, z) => tone('head', (z - (hz - H * 1.05)) / (2 * H), Math.max(-1, Math.min(1, (y - hy) / H))) });
  const bz = hz - H * 0.95;
  const by = hy - H * 0.16;
  const br = s.billR * L;
  const BILL: Ring[] = s.hook
    ? [[bz + br, br, br, 0, by], [bz - m.bill * 0.72, br * 0.62, br * 0.7, 0, by + br * 0.1], [bz - m.bill * 0.96, br * 0.4, br * 0.5, 0, by - br * 0.3], [bz - m.bill, br * 0.12, br * 0.16, 0, by - br * 0.95]]
    : [[bz + br, br, br, 0, by], [bz - m.bill * 0.5, br * 0.62, br * 0.62, 0, by], [bz - m.bill, br * 0.12, br * 0.12, 0, by - br * 0.15]];
  if (!fine) b.add(tube('z', BILL, { seg: 4 }), s.billC, 'head');
  else {
    // (fauna2) In two halves that meet along the gape, the lower hung on the jaw: it opens as the bird calls.
    const half = (up: 1 | -1, k: number): Ring[] => BILL.map(([z, rx, ry, , y], i) => [up < 0 && i ? bz + br + (z - bz - br) * 0.94 : z, rx * k, ry * 0.56, 0, up < 0 && s.hook ? by - ry * 0.4 : (y ?? by) + up * ry * 0.42] as const);
    b.add(tube('z', half(1, 1), { seg: 6 }), s.billC, 'head');
    b.add(tube('z', half(-1, 0.88), { seg: 5 }), s.billC, 'jaw');
  }
  // The swan's knob and black base; everyone's eyes (a bright ring and a dark middle, a little over life size).
  if (s === BIRDS['mute-swan']) b.add(ball(H * 0.42, 0, by + H * 0.3, bz, 1, 0.9, 1, fine ? 8 : 5), 0x17171a, 'head');
  if (fine) {
    for (const x of [-1, 1]) {
      const ex = x * H * 0.8;
      const ey = hy + H * 0.2;
      const ez = hz - H * 0.42;
      const er = Math.max(H * 0.19, 0.0022);
      b.add(ball(er, ex, ey, ez, 0.5, 1, 1, 7), s.eye, 'head');
      b.add(ball(er * 0.62, ex + x * er * 0.28, ey, ez, 0.5, 1, 1, 6), 0x0d0a09, 'head');
    }
  }
  if (s.crest) {
    // Two plumes back from the crown (the heron), a tuft (the shag), or two ears (the bat).
    for (const x of [-1, 1]) {
      const bat = s === BIRDS['greater-horseshoe-bat'];
      b.add(tube('z', [[hz + H * 0.3, H * 0.24, H * 0.2, x * H * (bat ? 0.55 : 0.12), hy + H * 0.75], [hz + H * 0.3 + s.crest * L, H * 0.03, H * 0.03, x * H * (bat ? 0.8 : 0.2), hy + H * (bat ? 1.9 : 0.5)]], { seg: 4 }), bat ? 0x6b5444 : 0x1c1e24, 'head');
    }
  }
  // ---------------------------------------------------------------- tail: feathers side by side, forked where it is
  const n = fine ? 5 : 2;
  const tz = m.B * 0.4;
  const wide = m.T * (s.fan ?? 0.45);
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1)) * 2 - 1;
    const len = m.T * (1.1 - (s.fork ? s.fork * (1 - Math.abs(k) ** 1.6) : 0.12 * k * k));
    const w0 = (m.W * 0.5) / n + 0.0005;
    const w1 = (s.fork ? 0.6 : 1) * (wide / n) + 0.0005;
    const x0 = k * m.W * 0.22;
    const x1 = k * wide * 0.5;
    const f = slab([[x0 - w0, tz], [x0 + w0, tz], [x1 + w1, tz + len * 0.92], [x1, tz + len], [x1 - w1, tz + len * 0.92]], 0.003);
    f.translate(0, m.D * 0.15 - Math.abs(k) * 0.002 + (i % 2) * 0.0012, 0);
    b.add(split(f, fine ? 3 : 1, tz, tz + len), 0xffffff, 'tail', { paint: (_x, _y, z) => tone('tail', Math.min(1, (z - tz) / (m.T * 1.05)), 0) });
  }
  // ---------------------------------------------------------------- wings
  for (const side of [-1, 1] as const) {
    const l = side < 0;
    const hum: BirdBone = l ? 'humL' : 'humR';
    const hand: BirdBone = l ? 'handL' : 'handR';
    if (open) {
      const w = openWing(s, m, fine, look);
      b.add(l ? mirrorX(w) : w, null, b.along(hum, hand, 'x', side * (m.wrist - m.half * 0.05), side * (m.wrist + m.half * 0.05)));
    }
    // Folded: along the flank, its tip over the tail's root (a sickle's tips cross beyond it).
    const reach = m.B * 0.42 + m.T * (0.25 + 0.75 * s.point);
    const z0 = m.root.z - m.B * 0.12;
    const FOLD: Ring[] = [
      [z0, 0.05 * m.W, 0.12 * m.D, 0.8 * m.W, 0.3 * m.D],
      [z0 + m.B * 0.1, 0.13 * m.W, 0.5 * m.D, 0.96 * m.W, 0.2 * m.D],
      [m.B * 0.06, 0.13 * m.W, 0.56 * m.D, 0.95 * m.W, 0.18 * m.D],
      [m.B * 0.3, 0.1 * m.W, 0.42 * m.D, 0.66 * m.W, 0.28 * m.D],
      [m.B * 0.42, 0.08 * m.W, 0.27 * m.D, 0.42 * m.W, 0.32 * m.D],
      [Math.max(m.B * 0.5, reach), 0.02 * m.W, 0.05 * m.D, 0.12 * m.W, 0.34 * m.D],
    ];
    const f = open ? undefined : tube('z', FOLD, { seg: fine ? 8 : 4, smooth: fine ? 1 : 0 });
    const zr = Math.max(m.B * 0.5, reach);
    if (f) b.add(l ? mirrorX(f) : f, 0xffffff, l ? 'foldL' : 'foldR', { paint: (_x, y, z) => tone('fold', (z - z0) / (zr - z0), Math.max(-1, Math.min(1, (y - 0.2 * m.D) / (0.56 * m.D)))) });
    // Legs: a feathered thigh, a shank, three toes and one behind (webbed on what swims).
    const lx = side * m.W * 0.42;
    const ly = -m.D * 0.55;
    const lz = m.B * 0.06;
    const lr = Math.max(0.0012, L * 0.011);
    const bone: BirdBone = l ? 'legL' : 'legR';
    const foot = ly - m.leg - m.D * 0.35;
    if (m.leg > L * 0.04) {
      b.add(tube('y', [[ly + m.D * 0.2, m.W * 0.3, m.B * 0.12, lx, lz], [ly - m.D * 0.3, lr * 1.6, lr * 1.8, lx, lz]], { seg: fine ? 6 : 4 }), tone('body', 0.6, -0.8), bone);
      b.add(tube('y', [[ly - m.D * 0.2, lr, lr, lx, lz], [foot + lr, lr * 0.8, lr * 0.8, lx, lz]], { seg: fine ? 5 : 3 }), s.legC, bone);
    }
    const toe = Math.max(L * 0.075, m.leg * 0.24);
    if (fine) for (const a of [-0.45, 0, 0.45, Math.PI]) {
      const tl = a === Math.PI ? toe * 0.5 : toe;
      b.add(place(tube('z', [[0, lr * 0.9, lr * 0.8, 0, 0], [-tl, lr * 0.4, lr * 0.3, 0, 0]], { seg: 4 }), lx, foot + lr * 0.8, lz, 0, a, 0), s.legC, bone);
    }
    else b.add(slab([[lx - toe * 0.4, lz - toe], [lx + toe * 0.4, lz - toe], [lx, lz + toe * 0.3]], 0.002).translate(0, foot + 0.001, 0), s.legC, bone);
  }
  return b.build();
}

/** Cut a flat piece's long faces across its length (z), so that its paint can change along it. */
function split(g: THREE.BufferGeometry, parts: number, from: number, to: number): THREE.BufferGeometry {
  if (parts < 2) return g;
  const src = g.index ? g.toNonIndexed() : g;
  const p = src.getAttribute('position');
  let tris: number[][][] = [];
  for (let i = 0; i < p.count; i += 3) tris.push([0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]));
  const ax = 2;
  for (let c = 1; c < parts; c++) {
    const at = from + ((to - from) * c) / parts;
    const out: number[][][] = [];
    for (const t of tris) {
      const up = t.filter((v) => v[ax]! > at);
      if (up.length === 0 || up.length === 3) {
        out.push(t);
        continue;
      }
      const lone = up.length === 1 ? t.findIndex((v) => v[ax]! > at) : t.findIndex((v) => v[ax]! <= at);
      const a = t[lone]!;
      const v1 = t[(lone + 1) % 3]!;
      const v2 = t[(lone + 2) % 3]!;
      const cut = (q: number[]) => {
        const u = (at - a[ax]!) / (q[ax]! - a[ax]!);
        return a.map((x, k) => x + (q[k]! - x) * u);
      };
      const c1 = cut(v1);
      const c2 = cut(v2);
      out.push([a, c1, c2], [c1, v1, v2], [c1, v2, c2]);
    }
    tris = out;
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3));
  o.computeVertexNormals();
  return o;
}

const COL = new THREE.Color();

/** The right wing spread, cambered, its trailing edge in feathers; the outer hand fingered on a broad-winged bird. */
function openWing(s: BirdSpec, m: ReturnType<typeof measure>, fine: boolean, look: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const nt = fine ? 9 : 4;
  const fingers = s.point < 0.3 && s !== BIRDS['mute-swan'] ? 5 : 0;
  const end = fingers ? 0.8 : 1;
  const c = m.chord;
  const at = (t: number, v: number, lift: number): number[] => {
    const w = wingPlan(s, t);
    const z = m.root.z + c * (w.le + 0.24 + (w.te - w.le) * v) - c * 0.12;
    const camber = Math.sin(Math.PI * Math.min(1, v * 1.3 + 0.12)) * c * 0.075 * (1 - 0.6 * t);
    return [m.root.x + m.half * t, m.root.y + camber + lift, z];
  };
  const tri = (a: number[], b: number[], d: number[], hex: number) => {
    pos.push(...a, ...b, ...d);
    COL.setHex(hex, THREE.SRGBColorSpace);
    for (let i = 0; i < 3; i++) col.push(COL.r, COL.g, COL.b);
  };
  const rows = fine ? [0, 0.28, 0.62, 1] : [0, 0.5, 1];
  const thick = c * 0.03;
  for (let i = 0; i < nt; i++) {
    const t0 = (end * i) / nt;
    const t1 = (end * (i + 1)) / nt;
    for (let j = 0; j < rows.length - 1; j++) {
      const v0 = rows[j]!;
      const v1 = rows[j + 1]!;
      const u = (t0 + t1) / 2;
      const v = (v0 + v1) / 2;
      const last = j === rows.length - 2;
      // Each stretch of the trailing edge ends in a feather's round tip: its outer corner is drawn in.
      const notch = last && fine ? 0.93 : 1;
      const lift = v0 === 0 ? 0 : thick * (1 - v0);
      const lift1 = thick * (1 - v1);
      const a = at(t0, v0, lift);
      const b = at(t1, v0, lift);
      const d = at(t0, v1, lift1);
      const e = at(t1, v1 * notch, lift1);
      const hex = s.colour('top', u, v, look);
      tri(a, d, b, hex);
      tri(b, d, e, hex);
      const lo = -thick * 0.4;
      const h2 = s.colour('under', u, v, look);
      const [ua, ub, ud, ue] = [a, b, d, e].map((p) => [p[0]!, p[1]! + lo - (p[1]! - m.root.y) * 0.12, p[2]!]) as [number[], number[], number[], number[]];
      tri(ua, ub, ud, h2);
      tri(ub, ue, ud, h2);
    }
  }
  for (let k = 0; k < fingers; k++) {
    // The outer primaries, apart at their ends.
    const f = k / (fingers - 1);
    const a = at(end - 0.02, f * 0.7, 0);
    const b = at(end - 0.02, f * 0.7 + 0.3, 0);
    const reach = m.half * (1 - end) * (1.12 - 0.5 * Math.abs(f - 0.25));
    const dir = -0.12 + f * 0.85;
    const w = c * 0.055;
    const q = [a[0]! + Math.cos(dir) * reach, a[1]! + reach * 0.12, a[2]! + c * 0.1 + Math.sin(dir) * reach];
    const p0 = [q[0]! + Math.sin(dir) * w, q[1]!, q[2]! - Math.cos(dir) * w];
    const p1 = [q[0]! - Math.sin(dir) * w, q[1]!, q[2]! + Math.cos(dir) * w];
    const hex = s.colour('top', 0.95, 0.5, look);
    const h2 = s.colour('under', 0.95, 0.5, look);
    tri(a, b, p0, hex);
    tri(p0, b, p1, hex);
    tri(a, p0, b, h2);
    tri(p0, p1, b, h2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** How many looks of a species are built (its cocks and hens, its colour kinds). */
const LOOKS: Readonly<Record<string, readonly number[]>> = {
  pigeon: [0.2, 0.6, 0.8, 0.95],
  'house-sparrow': [0.2, 0.8],
  starling: [0.2, 0.9],
  blackbird: [0.2, 0.9],
  cormorant: [0.2, 0.9],
  mallard: [0.2, 0.9],
  kestrel: [0.2, 0.9],
};
/** Which of them a bird has, by its own number. */
export function lookOf(id: string, look: number): number {
  const k = LOOKS[id];
  if (!k) return 0;
  const s = BIRDS[id]!;
  // The kind whose paint this number gets: the same plumage, whichever number of the kind is asked.
  const parts: Part[] = ['head', 'neck', 'body', 'fold'];
  let best = 0;
  k.forEach((x, i) => {
    if (parts.every((p) => s.colour(p, 0.2, 0.3, x) === s.colour(p, 0.2, 0.3, look) && s.colour(p, 0.4, -0.5, x) === s.colour(p, 0.4, -0.5, look))) best = i;
  });
  return best;
}

const defs = new Map<string, RigDef<BirdBone>>();
export function birdRig(id: string): RigDef<BirdBone> {
  let d = defs.get(id);
  if (!d) defs.set(id, (d = rigOf(BIRDS[id]!)));
  return d;
}
/** Whether a bird is drawn with its wings open (each of its two shapes has only the wings it shows). */
export const wingsOpen = (c: Creature): boolean => c.state === 'flying' || c.state === 'hovering' || c.state === 'diving' || c.state === 'drying';
export function buildBird(id: string, look: number, fine: boolean, open: boolean): RigGeometry<BirdBone> {
  return build(BIRDS[id]!, birdRig(id), fine, LOOKS[id]?.[look] ?? 0.2, open);
}

// ------------------------------------------------------------------ the pose

const TAU = Math.PI * 2;

/**
 * Pose a bird: returns how high its middle is over its feet (or over the water). `t` is the view's clock (it stands
 * still under reduced motion), `still` whether nothing may flap.
 */
export function poseBird(p: RigPose<BirdBone>, id: string, c: Creature, t: number, still: boolean, say = 0): number {
  const lift = posed(p, id, c, t, still);
  if (say > 0) {
    // Calling: the beak opens and shuts through the phrase, the head a little up (a bird on its feet).
    p.rot('jaw', -say * (0.2 + 0.16 * Math.sin(t * 17) + 0.08 * Math.sin(t * 41)), 0, 0);
    if (!wingsOpen(c)) p.nudge('head', say * 0.22);
  }
  return lift;
}

function posed(p: RigPose<BirdBone>, id: string, c: Creature, t: number, still: boolean): number {
  const s = BIRDS[id]!;
  const m = measure(s);
  p.reset();
  const look = c.look ?? 0;
  const head = c.head ?? 0;
  const air = c.state === 'flying' || c.state === 'hovering' || c.state === 'diving';
  if (air) {
    for (const l of ['legL', 'legR'] as const) p.rot(l, s.leg > 0.3 ? -1.5 : -1.3, 0, 0);
    if (s.leg <= 0.3) for (const l of ['legL', 'legR'] as const) p.scale(l, 0.6);
    const beat = still ? 0 : (c.beat ?? 0);
    const a = Math.sin(c.phase * TAU) * beat;
    const lag = Math.sin(c.phase * TAU - 1.1) * beat;
    const glide = (s.glide ?? 0.06) * (1 - 0.5 * beat);
    const deep = c.state === 'hovering' ? 0.55 : 0.85;
    const dive = c.state === 'diving' ? 1 : 0;
    const rise = glide + a * deep;
    p.rot('humR', 0, dive * -0.9, rise + 0.05);
    p.rot('humL', 0, dive * 0.9, -(rise + 0.05));
    p.rot('handR', 0, -dive * 0.6 - beat * Math.max(0, a) * 0.35, lag * 0.45 * deep - glide * 0.7);
    p.rot('handL', 0, dive * 0.6 + beat * Math.max(0, a) * 0.35, -(lag * 0.45 * deep - glide * 0.7));
    p.rot('body', c.state === 'hovering' ? 0.5 : 0, 0, 0);
    if (s.foldNeck) {
      // The heron flies with its neck laid back along its shoulders and doubled forward again, the head level before them.
      p.rot('neck', 2.75, 0, 0);
      p.rot('neck2', -2.95, 0, 0);
      p.rot('head', 0.2, 0, 0);
    } else p.rot('head', c.state === 'hovering' ? -0.75 : 0, 0, 0);
    p.rot('tail', c.state === 'hovering' ? -0.35 : 0, 0, 0);
    p.scale('tail', c.state === 'hovering' ? 1.7 : 1, 1, 1);
    return 0;
  }
  const breathe = still ? 0 : Math.sin(t * 2.1 + look * 40) * 0.012;
  const afloat = c.state === 'swimming' || c.state === 'dabbling' || c.state === 'busking';
  let lean = afloat ? 0.02 : s.upright;
  let dip = 0;
  if (c.state === 'feeding') dip = still ? 0.6 : Math.max(0, Math.sin(t * 2.3 + look * 30)) ** 0.5;
  if (c.state === 'dabbling') {
    // Up-ended, tail to the sky.
    lean = -1.25;
    p.rot('tail', still ? 0 : Math.sin(t * 9 + look * 9) * 0.12, 0, 0);
  }
  lean -= dip * (s.upright * 0.75 + 0.35);
  p.rot('body', lean, 0, 0);
  // An upright bird's tail is held off what it stands on.
  if (c.state !== 'dabbling') p.rot('tail', -Math.max(0, lean - 0.3), 0, 0);
  const stride = c.state === 'walking' && !still ? c.phase * TAU : undefined;
  for (const [l, k] of [['legL', 0], ['legR', Math.PI]] as const) p.rot(l, -lean + (stride === undefined ? 0 : Math.sin(stride + k) * 0.55), 0, 0);
  if (afloat) for (const l of ['legL', 'legR'] as const) p.scale(l, 0.001);
  // The neck up from the body's line, the head level whatever the body does, turned to what it watches.
  const nod = stride !== undefined && id === 'pigeon' ? Math.sin(stride * 2) * 0.18 : 0;
  const carry = (s.carry ?? 0.3) * (1 - dip) - dip * 0.7;
  if (id === 'mute-swan') {
    // An S: up and back from the breast, over, and the bill down.
    const b = c.state === 'busking' ? 0.45 : 0;
    p.rot('neck', 1.95 - b * 0.7 + breathe, 0, 0);
    p.rot('neck2', -0.8 - b, 0, 0);
    p.rot('head', -1.5 + b, head * 0.7, 0, 'YXZ');
    if (b) {
      p.rot('foldL', -0.5, 0.12, 0.5);
      p.rot('foldR', -0.5, -0.12, -0.5);
      p.scale('foldL', 1.5, 1.5, 1.15);
      p.scale('foldR', 1.5, 1.5, 1.15);
    }
  } else {
    const rest = 0.15;
    if (s.foldNeck && !dip) {
      // The heron stands with its neck in an S, or drawn down between its shoulders when it is left alone.
      const up = Math.abs(head) > 0.3 ? 1 : 0.55 + (still ? 0 : 0.25 * Math.sin(t * 0.21 + look * 30));
      p.rot('neck', 1.55 - lean * 0.6 + (1 - up) * 0.8 + breathe, head * 0.3, 0, 'YXZ');
      p.rot('neck2', -0.95 - (1 - up) * 1.5, 0, 0);
      p.rot('head', -lean - (0.6 - lean * 0.6) + (1 - up) * 0.7, head * 0.7, 0, 'YXZ');
    } else {
    p.rot('neck', carry * 0.7 + breathe + nod, head * 0.3, 0, 'YXZ');
    p.rot('neck2', s.neck > 0.2 ? -carry * 0.25 : carry * 0.3, head * 0.3, 0, 'YXZ');
    const line = lean + carry * (s.neck > 0.2 ? 0.45 : 1.0) + nod;
    p.rot('head', dip > 0 ? -line * (1 - dip) - dip * 0.5 : -line + rest * 0.2, head * 0.5, 0, 'YXZ');
    }
  }
  if (c.state === 'drying') {
    // Wings hung out, half open, and shaken now and then.
    const sh = still ? 0 : Math.max(0, Math.sin(t * 0.7 + look * 20) - 0.86) * 5 * Math.sin(t * 26) * 0.12;
    p.rot('humR', -lean * 0.45, -0.2, 0.3 + sh);
    p.rot('humL', -lean * 0.45, 0.2, -0.3 - sh);
    p.rot('handR', 0, -0.4, -0.3);
    p.rot('handL', 0, 0.4, 0.3);
  } else if (!afloat && !still) p.rot('tail', -Math.max(0, lean - 0.3) - Math.max(0, Math.sin(t * 1.7 + look * 50) - 0.9) * 2.5, 0, 0);
  if (afloat) return m.D * (c.state === 'dabbling' ? -0.1 : 0.38);
  // The hips' height over the feet, and the body's middle over the hips as it leans.
  return m.leg + m.D * 0.35 + m.D * 0.55 * Math.cos(lean) + m.B * 0.06 * Math.sin(lean);
}
