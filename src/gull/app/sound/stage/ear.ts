/**
 * (soundstage, O-119) One listener, with an up: where the ear is, which way it faces, and where a sound is about it.
 * Pure; the engine (fx/engine.ts) places every sound by it, and tests/gull/stage.test.ts holds it.
 *
 * - The ear is half of the way from the camera's eye to the gull, and never more than EAR_MOST_M from the eye (the
 *   scout's glass and the scenic views have the gull a long way off): so the gull's own sounds are in the middle of the
 *   head, and a man seen to the left of her is heard to the left.
 * - It faces where the camera faces, up and down as well: in a dive the quay below is in front, as it is in the picture.
 * - It does not bank. The picture leans in a turn (cameraLean); a bird's head stays level in its own turn, and so does
 *   the player's before the screen, and an ear that leant would swing the whole harbour up and down at every turn.
 *
 * Everything is placed in the frame of the head (x to the right, y up, z behind, as Web Audio has it) and the context's
 * own listener is left where it is made, at nought and facing ahead: a browser whose AudioListener has no parameters
 * needs no way of its own, and a render for measurement is the same sum.
 */
import type { V3 } from '../../../game/world';

/** How the player listens: on headphones, on speakers, or with one ear (everything in both, nothing lost to a side). */
export type Listening = 'headphones' | 'speakers' | 'one';
export const LISTENINGS: readonly Listening[] = ['speakers', 'headphones', 'one'];

export interface Ear {
  at: V3;
  /** Compass yaw and pitch over the level (rad). */
  yaw: number;
  pitch: number;
}

export const EAR_TO_GULL = 0.5;
export const EAR_MOST_M = 4;

/** The ear from the camera's eye and the way it looks (e, n, h), and the gull, if there is one. Looking straight up or down it keeps the yaw it had. */
export function earOf(eye: V3, look: V3, gull?: V3, was = 0): Ear {
  const flat = Math.hypot(look.e, look.n);
  const yaw = flat > 0.02 ? Math.atan2(look.e, look.n) : was;
  const pitch = Math.atan2(look.h, Math.max(1e-9, flat));
  if (!gull) return { at: { ...eye }, yaw, pitch };
  const v = { e: gull.e - eye.e, n: gull.n - eye.n, h: gull.h - eye.h };
  const d = Math.hypot(v.e, v.n, v.h);
  const k = d > 0 ? Math.min(EAR_TO_GULL, EAR_MOST_M / d) : 0;
  return { at: { e: eye.e + v.e * k, n: eye.n + v.n * k, h: eye.h + v.h * k }, yaw, pitch };
}

/** Where a thing is about the head: a direction (x right, y up, z behind; of length 1) and how far (m). */
export interface About {
  x: number;
  y: number;
  z: number;
  d: number;
}

/** (e, n, h) from the ear, in metres, turned into the head's frame. */
export function aboutHead(e: number, n: number, h: number, yaw: number, pitch: number): About {
  const d = Math.hypot(e, n, h);
  if (d < 1e-6) return { x: 0, y: 0, z: -1, d: 0 };
  const ahead = e * Math.sin(yaw) + n * Math.cos(yaw);
  const x = (e * Math.cos(yaw) - n * Math.sin(yaw)) / d;
  const c = Math.cos(pitch);
  const s = Math.sin(pitch);
  return { x, y: (h * c - ahead * s) / d, z: -(ahead * c + h * s) / d, d };
}

export const aboutEar = (at: V3, ear: Ear): About => aboutHead(at.e - ear.at.e, at.n - ear.at.n, at.h - ear.at.h, ear.yaw, ear.pitch);

/** What a panner and the shelf before it are given. */
export interface Placed {
  /** The panner's position in the head's frame. */
  x: number;
  y: number;
  z: number;
  /** A gain, and a shelf over CUE_HZ (dB). */
  db: number;
  shelf: number;
}

/** How far to a side speakers send a thing hard to that side (the law of the first mix, kept), and how near is "at the ear" (m). */
export const SPEAKER_WIDE = 0.75;
const AT_EAR_M = 6;
/** On headphones a thing within this of the ear has no side of its own yet (m). */
const IN_HEAD_M = 1.5;
/** The shelf's corner (Hz), what is over it for a thing right behind, right overhead and right underfoot (dB), and how much lower a thing behind is. */
export const CUE_HZ = 4500;
export const BEHIND_SHELF_DB = -6;
export const ABOVE_SHELF_DB = 4;
export const BELOW_SHELF_DB = -3;
export const BEHIND_DB = -1.5;
/** The head-related way's own level against the equal-power one's, over all bearings, as measured (tools/measure-stage.cjs walk): dB. */
export const HRTF_DB = -1.5;

const smooth = (x: number, a: number, b: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/**
 * Where to put a thing's panner, by how the player listens. `wide` narrows or widens the speakers' law for a sound that
 * a bed scatters (its `pan`); such a sound has no near rule.
 */
export function placeFor(how: Listening, a: About, wide?: number): Placed {
  if (how === 'one') return { x: 0, y: 0, z: -1, db: 0, shelf: 0 };
  if (how === 'headphones') {
    // Eased out of the middle of the head, so that a thing at the ear does not jump from one side to the other.
    const k = Math.min(1, a.d / IN_HEAD_M);
    const x = a.x * k;
    const y = a.y * k;
    const z = a.z * k - (1 - k);
    const l = Math.hypot(x, y, z) || 1;
    return { x: x / l, y: y / l, z: z / l, db: HRTF_DB, shelf: 0 };
  }
  // Speakers: left and right by equal power, and by rule what that cannot say. A thing overhead is in neither side.
  const side = a.x * (wide ?? SPEAKER_WIDE * Math.min(1, a.d / AT_EAR_M));
  const near = Math.min(1, a.d / AT_EAR_M);
  const back = smooth(a.z, 0.1, 0.9) * near;
  const up = smooth(a.y, 0.35, 0.95) * near;
  const down = smooth(-a.y, 0.35, 0.95) * near;
  const az = (side * Math.PI) / 2;
  return { x: Math.sin(az), y: 0, z: -Math.cos(az), db: BEHIND_DB * back, shelf: BEHIND_SHELF_DB * back + ABOVE_SHELF_DB * up + BELOW_SHELF_DB * down };
}

/**
 * A thing that is large and near is not a point: its two ends, `size` metres apart across the line to it, each given
 * half of it (fx/engine.ts). Right overhead or underfoot they lie to the head's own left and right.
 */
export function endsOf(at: V3, size: number, ear: Ear): [V3, V3] {
  const e = at.e - ear.at.e;
  const n = at.n - ear.at.n;
  const flat = Math.hypot(e, n);
  // Across the line of sight on the level; blended into the head's right as the line stands up.
  const k = Math.min(1, flat / Math.max(1, size / 2));
  let xe = (n / Math.max(1e-6, flat)) * k + Math.cos(ear.yaw) * (1 - k);
  let xn = (-e / Math.max(1e-6, flat)) * k - Math.sin(ear.yaw) * (1 - k);
  const l = Math.hypot(xe, xn) || 1;
  // Never wider than a third of the way round.
  const half = Math.min(size / 2, 1.73 * Math.max(1, Math.hypot(flat, at.h - ear.at.h)));
  xe *= half / l;
  xn *= half / l;
  return [
    { e: at.e - xe, n: at.n - xn, h: at.h },
    { e: at.e + xe, n: at.n + xn, h: at.h },
  ];
}

/** How large the placed beds are (m across): under this they are points. */
export const SIZE_M: Readonly<Record<string, number>> = {
  src_sub: 40,
  src_paddles: 26,
  src_diesel: 18,
  src_launch: 9,
  src_floats: 9, // handoff: (floats)
  src_boom: 40,
  bed_halyards: 36,
  bed_yard: 40,
  bed_station: 50,
};
/** Where a sound is, in a caption's words, or nothing for what is ahead: for a player who cannot hear which way (D498). */
export function whereSaid(a: About): string {
  if (a.d < 4) return '';
  if (a.y > 0.8) return 'overhead';
  if (a.y < -0.8) return 'below you';
  if (a.z > 0.6) return 'behind you';
  if (a.x < -0.55) return 'to your left';
  if (a.x > 0.55) return 'to your right';
  return '';
}
