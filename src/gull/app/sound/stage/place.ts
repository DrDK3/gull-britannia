/**
 * (soundstage, O-119) What the place answers: which of the hall's rooms (fx/hall.ts) the ear is in, from the
 * soundscape's own kinds of place and the height over what is under it, and what comes back off the far bank. Pure.
 */
import { placeOf, type SceneState } from '../../../game/soundscape';
import type { V3 } from '../../../game/world';
import { SOUND_MS } from '../fx/mix';
import type { Room } from '../fx/hall';

/** What the soundscape does not say of where the gull is: a roof with air under it (the train shed), a room with windows (a carriage). */
export interface Shelter {
  roof?: boolean;
  open?: boolean;
}

/** Over this height above what is under it a gull hears no answer at all; it has one again under the second (m). */
export const HIGH_M: readonly [number, number] = [48, 40];
const FRONTS_M = 14;

export function roomOf(s: SceneState, at: Shelter = {}, was?: Room): Room {
  if (s.indoors !== 'no') return at.open ? 'carriage' : placeOf(s);
  if (at.roof) return 'shed';
  const clear = s.clear ?? s.height;
  if (clear > (was === 'high' ? HIGH_M[1] : HIGH_M[0])) return 'high';
  // A scene made by hand with no count of its roofs keeps the soundscape's own rule.
  if (s.built === undefined ? placeOf(s) === 'street' : s.built > 0.3 && clear < FRONTS_M && s.waterNear < 0.35) return 'street';
  if ((s.quay ?? 0) > 0.4 && (s.shore ?? 0) > 0.35 && clear < 18) return 'quay';
  if (s.waterNear > 0.7) return 'water';
  return 'open';
}

/** A place a call comes back from: where it stands, how far, and how well it answers (0 to 1). */
export interface Face {
  at: V3;
  d: number;
  good: number;
}

/** Bearings looked along, and the distances between which a face answers (m): nearer is the hall's, further is lost. */
const BEARINGS = 16;
const FACE_M: readonly [number, number] = [50, 420];
const FACE_STEP_M = 14;
/** A face stands this far over the ear's own level (m), and is steep: it rises half as far as it goes back. */
const FACE_OVER_M = 5;
const FACE_STEEP = 0.45;

/** The two best faces about the ear, a third of a turn apart or more: cliffs, a hillside, a quay's row of fronts over the water. */
export function facesAbout(top: (e: number, n: number) => number, ear: V3): Face[] {
  const found: (Face & { a: number })[] = [];
  for (let i = 0; i < BEARINGS; i++) {
    const a = (i * 2 * Math.PI) / BEARINGS;
    const se = Math.sin(a);
    const sn = Math.cos(a);
    for (let d = FACE_STEP_M; d <= FACE_M[1]; d += FACE_STEP_M) {
      const h = top(ear.e + se * d, ear.n + sn * d);
      if (h < ear.h + FACE_OVER_M) continue;
      // The first thing that stands over the ear shuts out what is behind it, answer or no answer.
      if (d < FACE_M[0]) break;
      const h2 = top(ear.e + se * (d + 24), ear.n + sn * (d + 24));
      const h0 = top(ear.e + se * (d - 24), ear.n + sn * (d - 24));
      const steep = (Math.max(h, h2) - h0) / 48;
      if (steep > FACE_STEEP / 2) found.push({ at: { e: ear.e + se * d, n: ear.n + sn * d, h: ear.h + FACE_OVER_M }, d, good: Math.min(1, steep / FACE_STEEP) * Math.min(1, (Math.max(h, h2) - ear.h) / 25), a });
      break;
    }
  }
  found.sort((x, y) => echoDb(y.d, y.good) - echoDb(x.d, x.good));
  const out: typeof found = [];
  for (const f of found) if (out.length < 2 && out.every((o) => Math.cos(o.a - f.a) < 0.5)) out.push(f);
  return out.map(({ at, d, good }) => ({ at, d, good }));
}

/** How loud an answer is against the call at the ear (dB): a fifth of it from a hundred metres, less the further. */
export function echoDb(d: number, good: number): number {
  return -12 - 4 * Math.log2(Math.max(1, d / 100)) + 20 * Math.log10(Math.max(0.05, good));
}

/** How long after the call its answer comes (s), for a call from `src` heard at `ear`. */
export function echoAfter(face: V3, src: V3, ear: V3): number {
  const l = (a: V3, b: V3) => Math.hypot(a.e - b.e, a.n - b.n, a.h - b.h);
  return Math.max(0, l(src, face) + l(face, ear) - l(src, ear)) / SOUND_MS;
}

/** What is loud and short enough to come back: the gull's own calls, a shout, whistles and horns. The gun has its hills in it already. */
export const COMES_BACK: ReadonlySet<string> = new Set(['long_call', 'squawk', 'gull_alarm', 'flock', 'oi', 'whistle', 'guard_whistle', 'car_horn', 'train_horn', 'steamer_whistle', 'steamer_astern', 'ferry_signal', 'sam_klaxon', 'bugle_far']);
/** Where an answer is heard: out of doors, clear of the fronts. */
export const ANSWERS: ReadonlySet<Room> = new Set<Room>(['open', 'quay', 'water']);
