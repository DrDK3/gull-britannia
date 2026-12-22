/**
 * Measuring the music without ears (agent maestro): loudness by ITU-R BS.1770-4 (K-weighted, gated), true peak (four
 * times over-sampled), crest factor, the long-term spectrum in octave bands, the share of energy between 2 and 5 kHz,
 * and a fundamental by autocorrelation. Pure; used by tools/music/measure.ts and the tests.
 */
import type { Stereo } from './mix';

/** A biquad's coefficients run over a whole buffer (direct form I). */
function biquad(x: Float32Array, b: [number, number, number], a: [number, number]): Float32Array {
  const y = new Float32Array(x.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b[0] * x[i]! + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2;
    x2 = x1;
    x1 = x[i]!;
    y2 = y1;
    y1 = v;
    y[i] = v;
  }
  return y;
}

/** The K-weighting filter (the standard's two stages, designed for any sample rate as pyloudnorm does). */
function kWeight(x: Float32Array, sr: number): Float32Array {
  // Stage 1: a high shelf, +4 dB above about 1.5 kHz (the head).
  {
    const G = 3.999843853973347;
    const f0 = 1681.974450955533;
    const Q = 0.7071752369554196;
    const K = Math.tan((Math.PI * f0) / sr);
    const Vh = Math.pow(10, G / 20);
    const Vb = Math.pow(Vh, 0.4996667741545416);
    const a0 = 1 + K / Q + K * K;
    x = biquad(x, [(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0], [(2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0]);
  }
  // Stage 2: a high pass at about 38 Hz.
  {
    const f0 = 38.13547087602444;
    const Q = 0.5003270373238773;
    const K = Math.tan((Math.PI * f0) / sr);
    const a0 = 1 + K / Q + K * K;
    x = biquad(x, [1, -2, 1], [(2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0]);
  }
  return x;
}

/** Integrated loudness (LUFS) of a stereo signal, gated as the standard says (−70 LUFS absolute, −10 LU relative). */
export function lufs(s: Stereo, sr: number): number {
  const l = kWeight(s.left, sr);
  const r = kWeight(s.right, sr);
  const block = Math.round(0.4 * sr);
  const hop = Math.round(0.1 * sr);
  const z: number[] = [];
  for (let i = 0; i + block <= l.length; i += hop) {
    let sum = 0;
    for (let k = i; k < i + block; k++) sum += l[k]! * l[k]! + r[k]! * r[k]!;
    z.push(sum / block);
  }
  const L = (p: number) => -0.691 + 10 * Math.log10(p);
  const abs = z.filter((p) => p > 0 && L(p) > -70);
  if (!abs.length) return -Infinity;
  const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const gated = abs.filter((p) => L(p) > rel);
  return L(gated.reduce((a, b) => a + b, 0) / gated.length);
}

/** True peak (dBTP): the signal over-sampled four times by a windowed sinc. */
export function truePeak(s: Stereo): number {
  const taps = 12;
  const os = 4;
  const h: number[][] = [];
  for (let p = 0; p < os; p++) {
    const row: number[] = [];
    for (let k = -taps; k <= taps; k++) {
      const x = k - p / os;
      const sinc = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
      const w = 0.5 + 0.5 * Math.cos((Math.PI * x) / (taps + 1));
      row.push(sinc * w);
    }
    h.push(row);
  }
  let peak = 0;
  for (const ch of [s.left, s.right]) {
    for (let i = 0; i < ch.length; i++) {
      const a = Math.abs(ch[i]!);
      if (a > peak) peak = a;
      // Only look between samples where the signal is near its peak (the rest cannot exceed it by much).
      if (a < peak * 0.7) continue;
      for (let p = 1; p < os; p++) {
        let v = 0;
        const row = h[p]!;
        for (let k = -taps; k <= taps; k++) {
          const j = i + k;
          if (j >= 0 && j < ch.length) v += ch[j]! * row[k + taps]!;
        }
        if (Math.abs(v) > peak) peak = Math.abs(v);
      }
    }
  }
  return 20 * Math.log10(peak || 1e-12);
}

/** RMS over the whole signal (both channels), dBFS. */
export function rmsDb(s: Stereo): number {
  let sum = 0;
  for (const ch of [s.left, s.right]) for (const x of ch) sum += x * x;
  return 10 * Math.log10(sum / (2 * s.left.length) || 1e-24);
}

/** An in-place radix-2 FFT. */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k + len / 2]! * cr - im[i + k + len / 2]! * ci;
        const ai = re[i + k + len / 2]! * ci + im[i + k + len / 2]! * cr;
        re[i + k + len / 2] = re[i + k]! - ar;
        im[i + k + len / 2] = im[i + k]! - ai;
        re[i + k] = re[i + k]! + ar;
        im[i + k] = im[i + k]! + ai;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}

/** The octave bands' centres (Hz). */
export const OCTAVES = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

/** The long-term spectrum (Welch, Hann windows of 4096): power in each octave band (dB, relative), and the 2–5 kHz share. */
export function spectrum(s: Stereo, sr: number): { bands: number[]; harsh: number; slope: number } {
  const N = 4096;
  const psd = new Float64Array(N / 2);
  const win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const mono = Float32Array.from(s.left, (x, i) => (x + s.right[i]!) / 2);
  let frames = 0;
  for (let at = 0; at + N <= mono.length; at += N / 2) {
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = mono[at + i]! * win[i]!;
    fft(re, im);
    for (let k = 0; k < N / 2; k++) psd[k] = psd[k]! + re[k]! * re[k]! + im[k]! * im[k]!;
    frames++;
  }
  const binHz = sr / N;
  const bands = OCTAVES.map((c) => {
    let p = 0;
    for (let k = 1; k < N / 2; k++) {
      const f = k * binHz;
      if (f >= c / Math.SQRT2 && f < c * Math.SQRT2) p += psd[k]!;
    }
    return p;
  });
  let total = 0;
  let harsh = 0;
  for (let k = 1; k < N / 2; k++) {
    total += psd[k]!;
    const f = k * binHz;
    if (f >= 2000 && f < 5000) harsh += psd[k]!;
  }
  const db = bands.map((p) => 10 * Math.log10((p || 1e-30) / (frames || 1)));
  const top = Math.max(...db);
  // The slope above 500 Hz: a least-squares line through the bands from 500 Hz to 8 kHz (dB an octave).
  const xs = [4, 5, 6, 7, 8];
  const ys = xs.map((i) => db[i]!);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i]! - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return { bands: db.map((d) => d - top), harsh: total ? harsh / total : 0, slope };
}

/** A fundamental by normalised autocorrelation (Hz), looked for between `lo` and `hi`, from `from` seconds in. */
export function fundamental(x: Float32Array, sr: number, lo: number, hi: number, from = 0.1): number {
  const start = Math.round(from * sr);
  const maxLag = Math.ceil(sr / lo);
  const minLag = Math.max(2, Math.floor(sr / hi));
  const N = Math.min(8192, x.length - start - maxLag - 1);
  if (N < 256) return 0;
  const c = new Float64Array(maxLag + 2);
  for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
    let s = 0;
    let e1 = 0;
    let e2 = 0;
    for (let i = 0; i < N; i++) {
      const a = x[start + i]!;
      const b = x[start + i + lag]!;
      s += a * b;
      e1 += a * a;
      e2 += b * b;
    }
    c[lag] = s / Math.sqrt(e1 * e2 + 1e-30);
  }
  let mx = 0;
  for (let lag = minLag; lag <= maxLag; lag++) mx = Math.max(mx, c[lag]!);
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (c[lag]! >= 0.92 * mx && c[lag]! >= c[lag - 1]! && c[lag]! >= c[lag + 1]!) {
      const a = c[lag - 1]!;
      const b = c[lag]!;
      const d = c[lag + 1]!;
      const den = a - 2 * b + d;
      return sr / (lag + (den ? (0.5 * (a - d)) / den : 0));
    }
  }
  return 0;
}
