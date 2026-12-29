/**
 * The effects' kit, in plain TypeScript: noise, filters, envelopes, resonators and a delay line, all on Float32Arrays.
 * No Web Audio and no DOM, so the same code bakes a sound in the browser (a worker), measures it in a unit test and
 * writes it to a WAV file in tools/foley/. Everything random takes an Rng (rng.ts).
 */
import type { Rng } from './rng';

export type Buf = Float32Array;
export const TAU = Math.PI * 2;

/** Decibels to a gain. */
export const dB = (x: number): number => Math.pow(10, x / 20);
export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

export function buf(sr: number, secs: number): Buf {
  return new Float32Array(Math.max(1, Math.ceil(sr * secs)));
}

// ------------------------------------------------------------------ noise

export function white(n: number, r: Rng): Buf {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) b[i] = r() * 2 - 1;
  return b;
}

/** Pink noise (−3 dB an octave), Paul Kellet's filter; about unit RMS of 0.3. */
export function pink(n: number, r: Rng): Buf {
  const b = new Float32Array(n);
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    b5 = 0,
    b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    b[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return b;
}

/** Brown noise (−6 dB an octave), leaky so it never wanders off; about 0.3 RMS. */
export function brown(n: number, r: Rng): Buf {
  const b = new Float32Array(n);
  let last = 0;
  for (let i = 0; i < n; i++) {
    last = (last + 0.02 * (r() * 2 - 1)) / 1.02;
    b[i] = last * 3.5;
  }
  return b;
}

/**
 * A slow random wander between −1 and 1 (smoothly joined random points, `hz` of them a second): gusts, flutter, the
 * swell, a hand that is never quite steady.
 */
export function wander(n: number, sr: number, hz: number, r: Rng): Buf {
  const b = new Float32Array(n);
  const step = sr / Math.max(1e-3, hz);
  let a = r() * 2 - 1;
  let c = r() * 2 - 1;
  let next = step;
  for (let i = 0; i < n; i++) {
    if (i >= next) {
      a = c;
      c = r() * 2 - 1;
      next += step;
    }
    const k = 1 - (next - i) / step;
    const s = k * k * (3 - 2 * k);
    b[i] = a + (c - a) * s;
  }
  return b;
}

// ------------------------------------------------------------------ filters

/**
 * A state-variable filter (the topology-preserving form of Simper and Zavalishin): stable however fast its frequency
 * moves, with low-, band- and high-pass at once. `bp` is normalised to unit gain at the centre.
 */
export class Svf {
  private g = 0;
  private k = 1;
  private a1 = 0;
  private a2 = 0;
  private a3 = 0;
  private s1 = 0;
  private s2 = 0;
  lp = 0;
  bp = 0;
  hp = 0;
  constructor(
    readonly sr: number,
    f = 1000,
    q = 0.707,
  ) {
    this.set(f, q);
  }
  set(f: number, q: number): void {
    const fc = clamp(f, 5, this.sr * 0.49);
    this.g = Math.tan((Math.PI * fc) / this.sr);
    this.k = 1 / Math.max(0.05, q);
    this.a1 = 1 / (1 + this.g * (this.g + this.k));
    this.a2 = this.g * this.a1;
    this.a3 = this.g * this.a2;
  }
  tick(x: number): void {
    const v3 = x - this.s2;
    const v1 = this.a1 * this.s1 + this.a2 * v3;
    const v2 = this.s2 + this.a2 * this.s1 + this.a3 * v3;
    this.s1 = 2 * v1 - this.s1;
    this.s2 = 2 * v2 - this.s2;
    this.lp = v2;
    this.bp = v1 * this.k;
    this.hp = x - this.k * v1 - v2;
  }
}

export type FilterKind = 'lp' | 'hp' | 'bp' | 'notch';
/** A frequency: fixed, or a function of time (s) from the buffer's start. */
export type Freq = number | ((t: number) => number);

/** Filter a buffer in place; a moving frequency is updated every 16 samples. */
export function filter(b: Buf, sr: number, kind: FilterKind, f: Freq, q = 0.707): Buf {
  const s = new Svf(sr, typeof f === 'number' ? f : f(0), q);
  const moving = typeof f !== 'number';
  for (let i = 0; i < b.length; i++) {
    if (moving && (i & 15) === 0) s.set((f as (t: number) => number)(i / sr), q);
    s.tick(b[i]!);
    b[i] = kind === 'lp' ? s.lp : kind === 'hp' ? s.hp : kind === 'bp' ? s.bp : s.lp + s.hp;
  }
  return b;
}

/** A biquad with fixed coefficients (Robert Bristow-Johnson's cookbook), for equalisers and the loudness meter. */
export class Biquad {
  private z1 = 0;
  private z2 = 0;
  constructor(
    readonly b0: number,
    readonly b1: number,
    readonly b2: number,
    readonly a1: number,
    readonly a2: number,
  ) {}
  static make(kind: 'lowpass' | 'highpass' | 'peak' | 'highshelf' | 'lowshelf', f: number, q: number, sr: number, gainDb = 0): Biquad {
    const w = (TAU * f) / sr;
    const cw = Math.cos(w);
    const sw = Math.sin(w);
    const alpha = sw / (2 * q);
    const A = Math.pow(10, gainDb / 40);
    let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
    switch (kind) {
      case 'lowpass':
        [b0, b1, b2, a0, a1, a2] = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2, 1 + alpha, -2 * cw, 1 - alpha];
        break;
      case 'highpass':
        [b0, b1, b2, a0, a1, a2] = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2, 1 + alpha, -2 * cw, 1 - alpha];
        break;
      case 'peak':
        [b0, b1, b2, a0, a1, a2] = [1 + alpha * A, -2 * cw, 1 - alpha * A, 1 + alpha / A, -2 * cw, 1 - alpha / A];
        break;
      case 'highshelf': {
        const sa = 2 * Math.sqrt(A) * alpha;
        [b0, b1, b2] = [A * (A + 1 + (A - 1) * cw + sa), -2 * A * (A - 1 + (A + 1) * cw), A * (A + 1 + (A - 1) * cw - sa)];
        [a0, a1, a2] = [A + 1 - (A - 1) * cw + sa, 2 * (A - 1 - (A + 1) * cw), A + 1 - (A - 1) * cw - sa];
        break;
      }
      case 'lowshelf': {
        const sa = 2 * Math.sqrt(A) * alpha;
        [b0, b1, b2] = [A * (A + 1 - (A - 1) * cw + sa), 2 * A * (A - 1 - (A + 1) * cw), A * (A + 1 - (A - 1) * cw - sa)];
        [a0, a1, a2] = [A + 1 + (A - 1) * cw + sa, -2 * (A - 1 + (A + 1) * cw), A + 1 + (A - 1) * cw - sa];
        break;
      }
    }
    return new Biquad(b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0);
  }
  tick(x: number): number {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
  run(b: Buf): Buf {
    for (let i = 0; i < b.length; i++) b[i] = this.tick(b[i]!);
    return b;
  }
}

/** A one-pole low-pass in place (6 dB an octave): air, felt, distance. */
export function soften(b: Buf, sr: number, f: Freq): Buf {
  let y = 0;
  let a = 0;
  for (let i = 0; i < b.length; i++) {
    if ((i & 15) === 0) a = 1 - Math.exp((-TAU * (typeof f === 'number' ? f : f(i / sr))) / sr);
    y += a * (b[i]! - y);
    b[i] = y;
  }
  return b;
}

/** A one-pole high-pass in place (takes out the rumble and any offset). */
export function dcBlock(b: Buf, sr: number, f = 20): Buf {
  const a = Math.exp((-TAU * f) / sr);
  let x1 = 0;
  let y1 = 0;
  for (let i = 0; i < b.length; i++) {
    const x = b[i]!;
    const y = x - x1 + a * y1;
    x1 = x;
    y1 = y;
    b[i] = y;
  }
  return b;
}

// ------------------------------------------------------------------ envelopes and mixing

/**
 * Multiply by an envelope: a rise of `a` s (shaped), an optional hold, then an exponential fall with time constant
 * `tau` s, starting at `at` s; silent before `at`.
 */
export function shape(b: Buf, sr: number, a: number, tau: number, hold = 0, at = 0): Buf {
  const i0 = Math.floor(at * sr);
  for (let i = 0; i < b.length; i++) {
    const t = (i - i0) / sr;
    let g: number;
    if (t < 0) g = 0;
    else if (t < a) {
      const k = t / a;
      g = k * k * (3 - 2 * k);
    } else if (t < a + hold) g = 1;
    else g = Math.exp(-(t - a - hold) / tau);
    b[i] = b[i]! * g;
  }
  return b;
}

/** Fade the first and last `ms` milliseconds (no sound starts or ends on a step). */
export function fadeEdges(b: Buf, sr: number, ms = 3, msEnd = ms): Buf {
  const n0 = Math.min(b.length >> 1, Math.ceil((sr * ms) / 1000));
  const n1 = Math.min(b.length >> 1, Math.ceil((sr * msEnd) / 1000));
  for (let i = 0; i < n0; i++) b[i] = b[i]! * Math.sin((0.5 * Math.PI * i) / n0) ** 2;
  for (let i = 0; i < n1; i++) b[b.length - 1 - i] = b[b.length - 1 - i]! * Math.sin((0.5 * Math.PI * i) / n1) ** 2;
  return b;
}

/** Add `src` into `dst` from sample `at`, times `g`. */
export function mixInto(dst: Buf, src: Buf, at = 0, g = 1): Buf {
  const i0 = Math.max(0, Math.floor(at));
  const n = Math.min(src.length, dst.length - i0);
  for (let i = 0; i < n; i++) dst[i0 + i] = dst[i0 + i]! + src[i]! * g;
  return dst;
}

export function scale(b: Buf, g: number): Buf {
  for (let i = 0; i < b.length; i++) b[i] = b[i]! * g;
  return b;
}

export function peakOf(b: Buf): number {
  let p = 0;
  for (let i = 0; i < b.length; i++) {
    const a = Math.abs(b[i]!);
    if (a > p) p = a;
  }
  return p;
}

/**
 * (mixdown) Hold these channels, together, under `cap`: the gain comes down over the 1.2 ms before a peak and is let go
 * over 12, so that a crack is held and what follows it is left as it was. In place.
 */
export function holdUnder(chans: readonly Buf[], sr: number, cap: number): void {
  const n = chans[0]!.length;
  const w = Math.max(1, Math.round(0.0012 * sr));
  const need = new Float32Array(n).fill(1);
  for (const c of chans) for (let i = 0; i < n; i++) need[i] = Math.min(need[i]!, cap / Math.max(cap, Math.abs(c[i]!)));
  // The least of the next `w` samples, let go slowly, then its mean over the last `w`: at the peak itself it is whole.
  const back = Math.exp(-1 / (0.012 * sr));
  const least = new Float32Array(n);
  let g = 1;
  for (let i = 0; i < n; i++) {
    let m = 1;
    for (let j = i; j < Math.min(n, i + w); j++) if (need[j]! < m) m = need[j]!;
    g = Math.min(m, 1 - (1 - g) * back);
    least[i] = g;
  }
  let sum = w * least[0]!;
  for (let i = 0; i < n; i++) {
    sum += least[i]! - least[Math.max(0, i - w)]!;
    const k = Math.min(need[i]!, sum / w);
    for (const c of chans) c[i]! *= k;
  }
}

export function rmsOf(b: Buf, from = 0, to = b.length): number {
  let s = 0;
  for (let i = from; i < to; i++) s += b[i]! * b[i]!;
  return Math.sqrt(s / Math.max(1, to - from));
}

/** Scale to a given peak. */
export function normalise(b: Buf, peak = 0.5): Buf {
  const p = peakOf(b);
  return p > 0 ? scale(b, peak / p) : b;
}

/** A gentle saturation (tanh), for things driven hard: a horn, an exhaust, a shout. */
export function saturate(b: Buf, drive: number): Buf {
  const k = Math.tanh(drive);
  for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i]! * drive) / k;
  return b;
}

// ------------------------------------------------------------------ resonance

/** A decaying sinusoid of a struck or ringing thing: its frequency (Hz), time constant (s) and amplitude. */
export interface Mode {
  f: number;
  tau: number;
  amp: number;
}

/** Add struck modes into `out` from `at` (s): sines from zero phase, each dying away. */
export function ring(out: Buf, sr: number, at: number, modes: readonly Mode[], g = 1, bend = 0): Buf {
  const i0 = Math.floor(at * sr);
  for (const m of modes) {
    if (m.f >= sr * 0.48) continue;
    const n = Math.min(out.length - i0, Math.ceil(m.tau * 7 * sr));
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      ph += (TAU * m.f * (1 + bend * Math.exp(-t * 30))) / sr;
      out[i0 + i] = out[i0 + i]! + Math.sin(ph) * Math.exp(-t / m.tau) * m.amp * g;
    }
  }
  return out;
}

/**
 * A two-pole resonator driven by its input: rings at `f` with time constant `tau`. Unit gain at the peak for a steady
 * input; with `impulse`, a unit impulse sets it ringing at unit amplitude (a struck mode).
 */
export class Reson {
  private y1 = 0;
  private y2 = 0;
  private c1 = 0;
  private c2 = 0;
  private gain = 0;
  constructor(
    readonly sr: number,
    f: number,
    tau: number,
    readonly impulse = false,
  ) {
    this.set(f, tau);
  }
  set(f: number, tau: number): void {
    const r = Math.exp(-1 / (Math.max(1e-4, tau) * this.sr));
    const th = (TAU * Math.min(f, this.sr * 0.48)) / this.sr;
    this.c1 = 2 * r * Math.cos(th);
    this.c2 = -r * r;
    this.gain = this.impulse ? Math.sin(th) : 1 - r;
  }
  tick(x: number): number {
    const y = this.gain * x + this.c1 * this.y1 + this.c2 * this.y2;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/** Drive a bank of resonators with an excitation: what a struck body does with the knock it is given. */
export function resonate(exc: Buf, sr: number, modes: readonly Mode[], dry = 0, impulse = false): Buf {
  const out = new Float32Array(exc.length);
  const bank = modes.filter((m) => m.f < sr * 0.48).map((m) => ({ r: new Reson(sr, m.f, m.tau, impulse), a: m.amp }));
  for (let i = 0; i < exc.length; i++) {
    const x = exc[i]!;
    let y = x * dry;
    for (const b of bank) y += b.r.tick(x) * b.a;
    out[i] = y;
  }
  return out;
}

/** A delay line with a fractional read. */
export class Delay {
  private readonly d: Float32Array;
  private w = 0;
  constructor(maxSamples: number) {
    this.d = new Float32Array(Math.max(4, Math.ceil(maxSamples) + 2));
  }
  write(x: number): void {
    this.d[this.w] = x;
    this.w = (this.w + 1) % this.d.length;
  }
  /** The sample written `samples` ago (fractional, linearly joined). */
  read(samples: number): number {
    const n = this.d.length;
    const s = Math.min(n - 2, Math.max(1, samples));
    const p = this.w - s;
    const i = Math.floor(p);
    const k = p - i;
    const a = this.d[((i % n) + n) % n]!;
    const b = this.d[(((i + 1) % n) + n) % n]!;
    return a + (b - a) * k;
  }
}

/** A feedback comb (a pipe, a hull, a tin): rings at sr / delay. */
export function comb(b: Buf, sr: number, f: number, feedback: number, mix = 0.5): Buf {
  const dl = new Delay(sr / Math.max(20, f) + 4);
  const d = sr / Math.max(20, f);
  for (let i = 0; i < b.length; i++) {
    const y = b[i]! + feedback * dl.read(d);
    dl.write(y);
    b[i] = b[i]! * (1 - mix) + y * mix;
  }
  return b;
}
