/**
 * The hall: an impulse response made from noise for each kind of place, played through one convolver. Each is a
 * decaying stereo noise split in three bands that die at their own rates (low longest, high soonest, as air and soft
 * surfaces take the top), with a few early reflections in front: the quays across the water in the open, the house
 * fronts close either side in a street, ringing steel below decks, and the long dark of a stone casemate.
 */
import type { Baked } from './bake';
import { Svf, white, type Buf } from './dsp';
import { between, rng, seedOf } from './rng';

export type Room = 'open' | 'street' | 'hull' | 'stone' | 'quay' | 'water' | 'shed' | 'carriage' | 'high';

interface RoomSpec {
  /** Decay to −60 dB (s), low (< 400 Hz), mid, high (> 3 kHz). */
  rt: [number, number, number];
  /** Before the first reflection (s). */
  pre: number;
  /** Early reflections: when (s) and how strong. */
  early: [number, number][];
  /** A ring of the room's own (Hz), for steel; 0 for none. */
  ring: number;
  /** How much of a sound goes into the hall, near and far. */
  send: [number, number];
}

export const ROOMS: Record<Room, RoomSpec> = {
  open: { rt: [1.1, 0.8, 0.35], pre: 0.03, early: [[0.06, 0.25], [0.11, 0.18], [0.19, 0.12], [0.31, 0.08]], ring: 0, send: [0.05, 0.3] },
  street: { rt: [1.0, 0.8, 0.45], pre: 0.006, early: [[0.012, 0.5], [0.021, 0.4], [0.034, 0.3], [0.047, 0.25], [0.069, 0.2]], ring: 0, send: [0.14, 0.4] },
  hull: { rt: [1.3, 1.1, 0.4], pre: 0.004, early: [[0.007, 0.6], [0.013, 0.5], [0.019, 0.4], [0.026, 0.3]], ring: 92, send: [0.3, 0.55] },
  stone: { rt: [2.6, 1.9, 0.8], pre: 0.01, early: [[0.018, 0.5], [0.033, 0.4], [0.052, 0.3], [0.081, 0.25]], ring: 0, send: [0.3, 0.6] },
  // (soundstage, O-119) A quay: one long wall of fronts behind, the river before; one plain answer and not a slap from each side.
  quay: { rt: [1.1, 0.9, 0.45], pre: 0.016, early: [[0.032, 0.6], [0.058, 0.2], [0.13, 0.1]], ring: 0, send: [0.08, 0.32] },
  // Out on the river there is next to nothing to answer: what comes back comes late, from the far bank (stage/place.ts facesAbout).
  water: { rt: [0.6, 0.45, 0.25], pre: 0.03, early: [[0.09, 0.15]], ring: 0, send: [0.02, 0.12] },
  // Kingswear's train shed: iron, slate and glass over the platforms, open at the ends; bright and longish.
  shed: { rt: [1.7, 1.8, 1.0], pre: 0.012, early: [[0.024, 0.5], [0.037, 0.4], [0.061, 0.3], [0.093, 0.2]], ring: 0, send: [0.22, 0.5] },
  // A carriage: a small box of varnish and moquette.
  carriage: { rt: [0.35, 0.28, 0.18], pre: 0.002, early: [[0.005, 0.6], [0.009, 0.5], [0.013, 0.4]], ring: 0, send: [0.2, 0.35] },
  // High over everything: no answer at all (the engine plays no hall for it).
  high: { rt: [0.1, 0.1, 0.1], pre: 0, early: [], ring: 0, send: [0, 0] },
};

/** Make a room's impulse response at `sr`. */
export function impulse(room: Room, sr: number): Baked {
  const s = ROOMS[room];
  const r = rng(seedOf(`hall:${room}`, 1));
  const len = Math.max(...s.rt) * 1.1;
  const n = Math.ceil(len * sr);
  const chans: Buf[] = [];
  // An early answer is the same way up on both sides, or for one ear the two would take each other out.
  const up: number[] = [];
  for (let c = 0; c < 2; c++) {
    const out = new Float32Array(n);
    const w = white(n, r);
    const lo = new Svf(sr, 400, 0.6);
    // Two in a row: with one, the middle's long tail went on past 4 kHz, and no top died before it (measured, stagePlaces.test.ts).
    const mid = [new Svf(sr, 2300, 0.6), new Svf(sr, 2300, 0.9)];
    const k = s.rt.map((t) => 6.91 / (t * sr));
    const p0 = Math.round(s.pre * sr);
    for (let i = p0; i < n; i++) {
      const x = w[i]!;
      lo.tick(x);
      const l = lo.lp;
      mid[0]!.tick(x - l);
      mid[1]!.tick(mid[0]!.lp);
      const m = mid[1]!.lp;
      const h = x - l - m;
      const j = i - p0;
      const rise = Math.min(1, j / (0.02 * sr));
      out[i] = rise * (l * Math.exp(-k[0]! * j) + m * Math.exp(-k[1]! * j) + h * Math.exp(-k[2]! * j));
    }
    for (const [q, [t, g]] of s.early.entries()) {
      const at = Math.round(t * between(r, 0.9, 1.1) * sr);
      const sign = r() < 0.5 ? -1 : 1;
      up[q] ??= sign;
      if (at < n) out[at] = out[at]! + g * up[q] * 2;
    }
    if (s.ring) {
      const res = new Svf(sr, s.ring * (c ? 1.07 : 1), 12);
      for (let i = 0; i < n; i++) {
        res.tick(out[i]!);
        out[i] = out[i]! + 0.6 * res.bp;
      }
    }
    chans.push(out);
  }
  // Unit energy, so a send's level means the same in every room.
  let e = 0;
  for (const c of chans) for (let i = 0; i < c.length; i++) e += c[i]! * c[i]!;
  const g = 1 / Math.sqrt(e / 2);
  for (const c of chans) for (let i = 0; i < c.length; i++) c[i] = c[i]! * g;
  return { sr, chans };
}
