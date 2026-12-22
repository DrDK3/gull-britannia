/**
 * Birdsong's kit. A songbird's syrinx makes a nearly pure tone that slides, trills and stops as no whistle does, so a
 * note here is a phase run along a pitch contour (points in Hz, joined smoothly on a log scale), with a trill on it,
 * a little of the second and third harmonic, breath in the band of the note, and an envelope of its own. The harsh
 * birds (crows, a heron, a gull) are not made here but as voices with a throat (voice.ts).
 */
import { Svf, TAU, type Buf } from './dsp';
import type { Rng } from './rng';
import { ease } from './voice';

export interface NoteSpec {
  /** Length (s). */
  dur: number;
  /** The pitch: points [share of the note, Hz], joined smoothly; or one pitch. */
  f: readonly (readonly [number, number])[] | number;
  /** Rise and fall, as shares of the note. */
  a?: number;
  d?: number;
  /** The second and third harmonics' levels against the first (0.03 is a clear fluted note, 0.4 a reedy one). */
  h2?: number;
  h3?: number;
  /** A trill on the pitch (Hz a second, depth as a share of the pitch) and on the level. */
  trill?: { hz: number; depth: number; am?: number };
  /** Breath: noise in the note's own band, as a share of it. */
  breath?: number;
}

/** The pitch at `k` of the way along a contour. */
export function contour(f: NoteSpec['f'], k: number): number {
  if (typeof f === 'number') return f;
  if (k <= f[0]![0]) return f[0]![1];
  for (let i = 1; i < f.length; i++) {
    const [k1, f1] = f[i]!;
    if (k > k1) continue;
    const [k0, f0] = f[i - 1]!;
    const u = (k - k0) / Math.max(1e-6, k1 - k0);
    return f0 * Math.pow(f1 / f0, u * u * (3 - 2 * u));
  }
  return f[f.length - 1]![1];
}

/** Sing one note into `out` at `at` s, `g` loud. Returns when it ends (s). */
export function note(out: Buf, sr: number, r: Rng, at: number, g: number, s: NoteSpec): number {
  const n = Math.ceil(s.dur * sr);
  const i0 = Math.round(at * sr);
  const a = s.a ?? 0.2;
  const d = s.d ?? 0.35;
  let ph = r() * TAU;
  const ph0 = r() * TAU;
  let wob = 0;
  const br = s.breath ?? 0.04;
  const band = new Svf(sr, contour(s.f, 0), 5);
  let f = contour(s.f, 0);
  for (let i = 0; i < n && i0 + i < out.length; i++) {
    const k = i / n;
    if ((i & 7) === 0) {
      f = contour(s.f, k);
      // No bird holds a pitch like a machine: a wander of a few cents.
      wob += (r() * 2 - 1) * 0.0012 - wob * 0.02;
      if ((i & 63) === 0) band.set(f, 5);
    }
    const tr = s.trill ? Math.sin(ph0 + (TAU * s.trill.hz * i) / sr) : 0;
    const ff = f * (1 + wob + (s.trill ? s.trill.depth * tr : 0));
    ph += (TAU * ff) / sr;
    let x = Math.sin(ph);
    if (s.h2 && ff * 2 < sr * 0.46) x += s.h2 * Math.sin(2 * ph + 0.7);
    if (s.h3 && ff * 3 < sr * 0.46) x += s.h3 * Math.sin(3 * ph + 1.9);
    if (br > 0) {
      band.tick(r() * 2 - 1);
      x += band.bp * br * 3;
    }
    const env = ease(k, 0, a) * (1 - ease(k, 1 - d, 1)) * (s.trill?.am ? 1 - s.trill.am * (0.5 - 0.5 * tr) : 1);
    if (i0 + i >= 0) out[i0 + i] = out[i0 + i]! + x * env * g;
  }
  return at + s.dur;
}
