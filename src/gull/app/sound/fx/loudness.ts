/**
 * Measuring a sound without ears: loudness by ITU-R BS.1770 (K-weighted, gated), true peak (four times oversampled),
 * crest factor, the spectrum's centroid and its octave bands, and how alike two sounds are. Pure, so the unit tests
 * and tools/foley/measure.ts use the same meter.
 */
import { Biquad, type Buf } from './dsp';

const log10 = (x: number) => Math.log10(Math.max(1e-20, x));

/** The K-weighting of BS.1770 at any rate: a high shelf (+4 dB above ~1.7 kHz, the head) and a high-pass (~38 Hz). */
function kWeight(b: Buf, sr: number): Float32Array {
  const shelf = Biquad.make('highshelf', 1681.974450955533, 0.7071752369554196, sr, 3.999843853973347);
  const hp = Biquad.make('highpass', 38.13547087602444, 0.5003270373238773, sr);
  const out = new Float32Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = hp.tick(shelf.tick(b[i]!));
  return out;
}

/** Mean squares of the K-weighted channels over blocks of `win` s every `step` s (summed over channels). */
function blocks(chs: Buf[], sr: number, win: number, step: number): number[] {
  const k = chs.map((c) => kWeight(c, sr));
  const n = k[0]!.length;
  const w = Math.round(win * sr);
  const s = Math.round(step * sr);
  const out: number[] = [];
  // A sound shorter than a block is measured as one block (padded with silence, as the standard would).
  for (let i0 = 0; i0 + w <= Math.max(n, w); i0 += s) {
    let z = 0;
    for (const c of k) {
      let q = 0;
      const to = Math.min(n, i0 + w);
      for (let i = i0; i < to; i++) q += c[i]! * c[i]!;
      z += q / w;
    }
    out.push(z);
    if (i0 + w >= n) break;
  }
  return out;
}

const lufs = (z: number) => -0.691 + 10 * log10(z);

/** Integrated loudness (LUFS), gated at −70 LUFS and 10 LU under the ungated mean. */
export function integrated(chs: Buf[], sr: number): number {
  const z = blocks(chs, sr, 0.4, 0.1);
  const abs = z.filter((x) => lufs(x) > -70);
  if (!abs.length) return -Infinity;
  const mean = abs.reduce((a, b) => a + b, 0) / abs.length;
  const rel = abs.filter((x) => lufs(x) > lufs(mean) - 10);
  return lufs(rel.reduce((a, b) => a + b, 0) / Math.max(1, rel.length));
}

/** The loudest momentary loudness (400 ms windows), LUFS: the measure for a short sound. */
export function momentaryMax(chs: Buf[], sr: number): number {
  const z = blocks(chs, sr, 0.4, 0.05);
  return lufs(Math.max(0, ...z));
}

/** Short-term loudness (3 s windows, every second), LUFS. */
export function shortTerm(chs: Buf[], sr: number): number[] {
  return blocks(chs, sr, 3, 1).map(lufs);
}

/** Sample peak, dBFS. */
export function samplePeak(chs: Buf[]): number {
  let p = 0;
  for (const c of chs) for (let i = 0; i < c.length; i++) p = Math.max(p, Math.abs(c[i]!));
  return 20 * log10(p);
}

/** True peak, dBTP: four times oversampled through a windowed sinc (48 taps a phase). */
export function truePeak(chs: Buf[]): number {
  const taps = 12;
  const L = 4;
  const h: number[][] = [];
  for (let p = 0; p < L; p++) {
    const row: number[] = [];
    for (let j = -taps; j < taps; j++) {
      const x = j - p / L;
      const sinc = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
      const w = 0.5 + 0.5 * Math.cos((Math.PI * x) / (taps + 1));
      row.push(sinc * w);
    }
    h.push(row);
  }
  let peak = 0;
  for (const c of chs) {
    for (let i = 0; i < c.length; i++) {
      for (let p = 0; p < L; p++) {
        let y = 0;
        const row = h[p]!;
        for (let j = 0; j < row.length; j++) {
          const idx = i + j - taps;
          if (idx >= 0 && idx < c.length) y += c[idx]! * row[j]!;
        }
        peak = Math.max(peak, Math.abs(y));
      }
    }
  }
  return 20 * log10(peak);
}

/** RMS over the whole, dBFS. */
export function rmsDb(chs: Buf[]): number {
  let s = 0;
  let n = 0;
  for (const c of chs) for (let i = 0; i < c.length; i++) {
    s += c[i]! * c[i]!;
    n++;
  }
  return 10 * log10(s / Math.max(1, n));
}

// ------------------------------------------------------------------ the spectrum

/** An in-place radix-2 FFT of re/im (length a power of two). */
export function fft(re: Float64Array, im: Float64Array): void {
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
      for (let j = 0; j < len / 2; j++) {
        const a = i + j;
        const b = a + len / 2;
        const xr = re[b]! * cr - im[b]! * ci;
        const xi = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - xr;
        im[b] = im[a]! - xi;
        re[a] = re[a]! + xr;
        im[a] = im[a]! + xi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}

/** The long-term power spectrum (Hann frames of 4096, half overlapped), and the frequency of each bin. */
export function spectrum(b: Buf, sr: number, size = 4096): { power: Float64Array; hz: number } {
  const power = new Float64Array(size / 2);
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  let frames = 0;
  for (let i0 = 0; i0 < Math.max(1, b.length - size / 2); i0 += size / 2) {
    re.fill(0);
    im.fill(0);
    for (let i = 0; i < size; i++) {
      const x = i0 + i < b.length ? b[i0 + i]! : 0;
      re[i] = x * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)));
    }
    fft(re, im);
    for (let k = 0; k < size / 2; k++) power[k] = power[k]! + re[k]! * re[k]! + im[k]! * im[k]!;
    frames++;
  }
  for (let k = 0; k < size / 2; k++) power[k] = power[k]! / Math.max(1, frames);
  return { power, hz: sr / size };
}

/** The spectrum's centroid (Hz): where its power balances. */
export function centroid(b: Buf, sr: number): number {
  const { power, hz } = spectrum(b, sr);
  let a = 0;
  let w = 0;
  for (let k = 1; k < power.length; k++) {
    a += power[k]! * k * hz;
    w += power[k]!;
  }
  return w > 0 ? a / w : 0;
}

/** The octave bands' centres (Hz), 63 Hz to 8 kHz. */
export const OCTAVES = [63, 125, 250, 500, 1000, 2000, 4000, 8000];

/** Power in each octave band, dB relative to the loudest band (bands above Nyquist are −∞). */
export function octaveBands(b: Buf, sr: number): number[] {
  const { power, hz } = spectrum(b, sr);
  const bands = OCTAVES.map((fc) => {
    let s = 0;
    const lo = fc / Math.SQRT2;
    const hi = fc * Math.SQRT2;
    for (let k = Math.max(1, Math.floor(lo / hz)); k <= Math.min(power.length - 1, Math.ceil(hi / hz)); k++) s += power[k]!;
    return s;
  });
  const top = Math.max(...bands);
  return bands.map((x) => 10 * log10(x / Math.max(1e-30, top)));
}

/** The share of the power between two frequencies. */
export function bandShare(b: Buf, sr: number, lo: number, hi: number): number {
  const { power, hz } = spectrum(b, sr);
  let s = 0;
  let all = 0;
  for (let k = 1; k < power.length; k++) {
    all += power[k]!;
    if (k * hz >= lo && k * hz < hi) s += power[k]!;
  }
  return all > 0 ? s / all : 0;
}

// ------------------------------------------------------------------ likeness

/** The largest normalised correlation of two sounds within ±`lagS` s of aligned starts (1: the same sound). */
export function likeness(a: Buf, b: Buf, sr: number, lagS = 0.005): number {
  const n = Math.min(a.length, b.length);
  const L = Math.round(lagS * sr);
  let ea = 0;
  let eb = 0;
  for (let i = 0; i < n; i++) {
    ea += a[i]! * a[i]!;
    eb += b[i]! * b[i]!;
  }
  const norm = Math.sqrt(ea * eb);
  if (norm <= 0) return 0;
  let best = 0;
  for (let lag = -L; lag <= L; lag++) {
    let s = 0;
    for (let i = Math.max(0, -lag); i < Math.min(n, n - lag); i++) s += a[i]! * b[i + lag]!;
    best = Math.max(best, Math.abs(s / norm));
  }
  return best;
}

/** How alike two stretches' loudness contours are (correlation of their 50 ms RMS envelopes, −1 to 1). */
export function contourLikeness(a: Buf, b: Buf, sr: number): number {
  const env = (x: Buf) => {
    const w = Math.round(0.05 * sr);
    const out: number[] = [];
    for (let i = 0; i + w <= x.length; i += w) {
      let s = 0;
      for (let j = i; j < i + w; j++) s += x[j]! * x[j]!;
      out.push(Math.sqrt(s / w));
    }
    return out;
  };
  const ea = env(a);
  const eb = env(b);
  const n = Math.min(ea.length, eb.length);
  const ma = ea.slice(0, n).reduce((s, x) => s + x, 0) / n;
  const mb = eb.slice(0, n).reduce((s, x) => s + x, 0) / n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    sab += (ea[i]! - ma) * (eb[i]! - mb);
    saa += (ea[i]! - ma) ** 2;
    sbb += (eb[i]! - mb) ** 2;
  }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}

/** The longest run (s) in which the 2–5 kHz band holds over half the power of 100 ms frames: a shrill thing that lingers. */
export function shrillRun(b: Buf, sr: number): number {
  const size = 2048;
  const hop = Math.round(0.1 * sr);
  let run = 0;
  let best = 0;
  for (let i0 = 0; i0 + size <= b.length; i0 += hop) {
    const seg = b.subarray(i0, i0 + size);
    const share = bandShareFrame(seg, sr, size);
    run = share > 0.5 ? run + 0.1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

function bandShareFrame(seg: Buf, sr: number, size: number): number {
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let i = 0; i < size; i++) re[i] = seg[i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)));
  fft(re, im);
  const hz = sr / size;
  let s = 0;
  let all = 0;
  for (let k = 1; k < size / 2; k++) {
    const p = re[k]! * re[k]! + im[k]! * im[k]!;
    all += p;
    if (k * hz >= 2000 && k * hz < 5000) s += p;
  }
  return all > 1e-12 ? s / all : 0;
}
