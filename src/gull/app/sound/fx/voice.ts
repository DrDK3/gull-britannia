/**
 * Voices, for gulls and for people: a voiced source rich in harmonics (built harmonic by harmonic, so it never
 * aliases however high it goes), with jitter and shimmer so no two periods are alike, breath mixed in, and the lot
 * through a throat's (or a syrinx and beak's) formants, which move as the mouth does.
 */
import { Svf, TAU, type Buf } from './dsp';
import type { Rng } from './rng';

/** A formant: centre (Hz), bandwidth (Hz) and gain. */
export type Formant = [number, number, number];

export interface VoiceSpec {
  /** Length (s). */
  dur: number;
  /** Fundamental (Hz) through the note, k from 0 to 1. */
  f0: (k: number) => number;
  /** Loudness through the note (0 to 1). */
  amp: (k: number) => number;
  /** The source's tilt, dB an octave (6 bright, 12 a soft voice), through the note. */
  tilt?: (k: number) => number;
  /** The formants through the note (the same count throughout). */
  formants: (k: number) => Formant[];
  /** Breath through the note: noise into the same formants, as a share of the voiced level. */
  breath?: (k: number) => number;
  /** Cycle-to-cycle wobble of pitch and of level (fractions). */
  jitter?: number;
  shimmer?: number;
  /** Period doubling (0 to 1): the rough break at the top of a gull's call, a man's strain. */
  sub?: (k: number) => number;
  /** How much the odd harmonics stand out over the even (0 none, 1 odd only): hollow, like a whistle or a clarinet. */
  odd?: number;
}

const MAX_H = 160;

/** One voiced sound: the source through its formants, enveloped. */
export function voice(sr: number, s: VoiceSpec, r: Rng): Buf {
  const n = Math.max(1, Math.ceil(s.dur * sr));
  const out = new Float32Array(n);
  const nyq = sr / 2;
  const amps = new Float32Array(MAX_H + 1);
  const fm0 = s.formants(0);
  const filters = fm0.map(([f, bw]) => new Svf(sr, f, f / Math.max(10, bw)));
  let gains = fm0.map((x) => x[2]);
  let ph = 0;
  let jit = 0;
  let jitTarget = 0;
  let shim = 1;
  let tilt = -1;
  let lastPh = 0;
  // A small, slow drift too, so a held note is never a machine's.
  let drift = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    if ((i & 31) === 0) {
      const fm = s.formants(k);
      for (let j = 0; j < filters.length; j++) {
        const [f, bw] = fm[j]!;
        filters[j]!.set(f, f / Math.max(10, bw));
      }
      gains = fm.map((x) => x[2]);
      const tl = s.tilt ? s.tilt(k) : 9;
      if (Math.abs(tl - tilt) > 0.05) {
        tilt = tl;
        const p = tilt / 6.0206;
        for (let h = 1; h <= MAX_H; h++) amps[h] = Math.pow(h, -p) * (s.odd && h % 2 === 0 ? 1 - s.odd : 1);
      }
      drift += (r() * 2 - 1) * 0.0008 - drift * 0.01;
    }
    const f0 = Math.max(20, s.f0(k) * (1 + jit + drift));
    ph += (TAU * f0) / sr;
    if (ph - lastPh >= TAU) {
      // A new period: new jitter and shimmer.
      lastPh += TAU;
      jitTarget = (r() * 2 - 1) * (s.jitter ?? 0.004);
      shim = 1 + (r() * 2 - 1) * (s.shimmer ?? 0.03);
    }
    jit += (jitTarget - jit) * 0.05;
    // The harmonics, by the sine recurrence: sin(hφ) = 2cosφ·sin((h−1)φ) − sin((h−2)φ).
    const c2 = 2 * Math.cos(ph);
    let s0 = 0;
    let s1 = Math.sin(ph);
    let acc = 0;
    const top = Math.min(MAX_H, Math.floor((nyq * 0.92) / f0));
    const fadeFrom = top * 0.75;
    for (let h = 1; h <= top; h++) {
      const taper = h > fadeFrom ? (top - h + 1) / (top - fadeFrom + 1) : 1;
      acc += s1 * amps[h]! * taper;
      const s2 = c2 * s1 - s0;
      s0 = s1;
      s1 = s2;
    }
    const sub = s.sub ? s.sub(k) : 0;
    if (sub > 0) acc *= 1 + sub * Math.sin(ph / 2) * 0.9;
    const a = s.amp(k) * shim;
    const br = s.breath ? s.breath(k) : 0.05;
    const x = (acc * 0.5 + (r() * 2 - 1) * br) * a;
    let y = 0;
    for (let j = 0; j < filters.length; j++) {
      filters[j]!.tick(x);
      y += filters[j]!.bp * gains[j]!;
    }
    out[i] = y;
  }
  return out;
}

/** Breath alone through formants (a gasp, a hiss, the "sh" of "shoo"). */
export function breathe(sr: number, dur: number, amp: (k: number) => number, formants: (k: number) => Formant[], r: Rng): Buf {
  const n = Math.max(1, Math.ceil(dur * sr));
  const out = new Float32Array(n);
  const fm0 = formants(0);
  const filters = fm0.map(([f, bw]) => new Svf(sr, f, f / Math.max(10, bw)));
  let gains = fm0.map((x) => x[2]);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    if ((i & 31) === 0) {
      const fm = formants(k);
      for (let j = 0; j < filters.length; j++) filters[j]!.set(fm[j]![0], fm[j]![0] / Math.max(10, fm[j]![1]));
      gains = fm.map((x) => x[2]);
    }
    const x = (r() * 2 - 1) * amp(k);
    let y = 0;
    for (let j = 0; j < filters.length; j++) {
      filters[j]!.tick(x);
      y += filters[j]!.bp * gains[j]!;
    }
    out[i] = y;
  }
  return out;
}

/** Join two sets of formants, k of the way from a to b. */
export function between(a: Formant[], b: Formant[], k: number): Formant[] {
  const q = Math.max(0, Math.min(1, k));
  return a.map((x, i) => {
    const y = b[i]!;
    return [x[0] + (y[0] - x[0]) * q, x[1] + (y[1] - x[1]) * q, x[2] + (y[2] - x[2]) * q];
  });
}

/** A smooth step from 0 to 1 between a and b. */
export function ease(k: number, a: number, b: number): number {
  const x = Math.max(0, Math.min(1, (k - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

/** An envelope through a note: rise over `a`, fall over the last `d` (fractions of the note). */
export function arc(a: number, d: number, curve = 1): (k: number) => number {
  return (k) => Math.pow(ease(k, 0, a) * (1 - ease(k, 1 - d, 1)), curve);
}

/**
 * Vowels of a man's voice (Peterson and Barney's averages, with bandwidths): F1, F2, F3, and a fourth for presence.
 * A shout lifts F1; a child's voice is all of them higher by about a quarter.
 */
export const VOWEL: Record<string, Formant[]> = {
  a: [[730, 90, 1], [1090, 110, 0.5], [2440, 160, 0.25], [3400, 250, 0.1]],
  o: [[570, 80, 1], [840, 100, 0.45], [2410, 160, 0.18], [3400, 250, 0.08]],
  u: [[300, 60, 1], [870, 100, 0.3], [2240, 150, 0.1], [3300, 250, 0.05]],
  i: [[270, 60, 1], [2290, 120, 0.4], [3010, 180, 0.3], [3600, 250, 0.15]],
  I: [[390, 70, 1], [1990, 120, 0.4], [2550, 170, 0.28], [3500, 250, 0.12]],
  e: [[530, 80, 1], [1840, 120, 0.42], [2480, 170, 0.25], [3500, 250, 0.1]],
  ae: [[660, 90, 1], [1720, 120, 0.45], [2410, 170, 0.25], [3400, 250, 0.1]],
  uh: [[640, 90, 1], [1190, 110, 0.5], [2390, 170, 0.22], [3400, 250, 0.08]],
  er: [[490, 80, 1], [1350, 110, 0.45], [1690, 150, 0.3], [3300, 250, 0.08]],
};

/** A vowel moved for a bigger or smaller throat (k > 1 smaller: a woman 1.15, a child 1.3), and F1 lifted for a shout. */
export function throat(v: Formant[], k = 1, shout = 0): Formant[] {
  return v.map(([f, bw, g], i) => [f * k * (i === 0 ? 1 + 0.25 * shout : 1), bw * (1 + 0.3 * shout), g * (i >= 2 ? 1 + 0.6 * shout : 1)]);
}
