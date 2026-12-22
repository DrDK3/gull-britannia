/**
 * Small pieces of signal processing for the music's instruments (agent maestro). Pure: plain arrays and numbers, no
 * Web Audio, no DOM, a seeded generator for everything random, so that a note is the same every time and the same in
 * Node as in the browser.
 */

/** A seeded generator (mulberry32): numbers in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0 || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number from a few others, for seeding (the same inputs give the same seed). */
export function hash(...xs: number[]): number {
  let h = 2166136261 >>> 0;
  for (const x of xs) {
    h ^= Math.round(x * 1000) | 0;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export const hz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

/** Length of a single-cycle wavetable. */
export const TABLE = 2048;

/**
 * A single-cycle wavetable from harmonic amplitudes (`amps[k]` for harmonic k + 1), keeping only harmonics under
 * `maxHz` for a fundamental of `f` (band-limited, so nothing folds back), normalised to a peak of 1.
 */
export function wavetable(amps: number[], f: number, maxHz: number): Float32Array {
  const t = new Float32Array(TABLE + 1);
  for (let k = 0; k < amps.length; k++) {
    const a = amps[k]!;
    if (!a || (k + 1) * f > maxHz) continue;
    for (let i = 0; i < TABLE; i++) t[i] = t[i]! + a * Math.sin((2 * Math.PI * (k + 1) * i) / TABLE);
  }
  let peak = 0;
  for (let i = 0; i < TABLE; i++) peak = Math.max(peak, Math.abs(t[i]!));
  if (peak > 0) for (let i = 0; i < TABLE; i++) t[i] = t[i]! / peak;
  t[TABLE] = t[0]!;
  return t;
}

/** Read a wavetable at phase `p` (cycles; any real number), linearly interpolated. */
export function readTable(t: Float32Array, p: number): number {
  const x = (p - Math.floor(p)) * TABLE;
  const i = x | 0;
  const fr = x - i;
  return t[i]! + (t[i + 1]! - t[i]!) * fr;
}

/** A biquad band-pass (constant peak gain), as coefficients; `run` filters one sample. */
export class Biquad {
  private b0 = 0;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;

  constructor(type: 'bandpass' | 'lowpass' | 'highpass', f: number, q: number, sr: number) {
    const w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr;
    const alpha = Math.sin(w) / (2 * q);
    const c = Math.cos(w);
    const a0 = 1 + alpha;
    if (type === 'bandpass') {
      this.b0 = alpha / a0;
      this.b1 = 0;
      this.b2 = -alpha / a0;
    } else if (type === 'lowpass') {
      this.b0 = (1 - c) / 2 / a0;
      this.b1 = (1 - c) / a0;
      this.b2 = (1 - c) / 2 / a0;
    } else {
      this.b0 = (1 + c) / 2 / a0;
      this.b1 = -(1 + c) / a0;
      this.b2 = (1 + c) / 2 / a0;
    }
    this.a1 = (-2 * c) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  run(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/**
 * Make a note start and end at exactly zero: a raised-cosine fade over the first `inS` and the last `outS` seconds.
 * (Every instrument's own envelope already starts and ends near zero; this makes it certain.)
 */
export function edges(buf: Float32Array, sr: number, inS = 0.002, outS = 0.01): Float32Array {
  const a = Math.min(buf.length >> 1, Math.max(1, Math.round(inS * sr)));
  const b = Math.min(buf.length >> 1, Math.max(1, Math.round(outS * sr)));
  for (let i = 0; i < a; i++) buf[i] = buf[i]! * 0.5 * (1 - Math.cos((Math.PI * i) / a));
  for (let i = 0; i < b; i++) buf[buf.length - 1 - i] = buf[buf.length - 1 - i]! * 0.5 * (1 - Math.cos((Math.PI * i) / b));
  if (buf.length) {
    buf[0] = 0;
    buf[buf.length - 1] = 0;
  }
  return buf;
}

/** The level of a touch (0 to 1) as an amplitude: a soft touch is about 24 dB under a full one. */
export const touch = (vel: number): number => Math.pow(Math.max(0, Math.min(1, vel)), 1.6) * 0.94 + 0.06;
