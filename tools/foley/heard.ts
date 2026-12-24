/**
 * (jets5) What reaches the ears from the effects' buses, in Node: the glue compressor (fx/engine.ts), the volumes at their
 * defaults, and the master chain with its limiter (synth.ts), each compressor by the Web Audio standard's curve and its
 * own make-up gain. scene.ts leaves the two compressors out; a jet's pass leans on both, so a level said of one must
 * have them in. And how a sound is over time: its loudness, its spectrum's centre and which side it is on.
 */
import { integrated, momentaryMax, centroid, truePeak } from '../../src/gull/app/sound/fx/loudness';
import { FX_TRIM_DB } from '../../src/gull/app/sound/fx/mix';

const dB = (x: number) => Math.pow(10, x / 20);
const toDb = (x: number) => 20 * Math.log10(Math.max(1e-9, x));

/** A DynamicsCompressorNode: the static curve with its soft knee, attack and release, and the make-up it adds itself. */
export function compress(ch: Float32Array[], sr: number, thr: number, knee: number, ratio: number, attack: number, release: number): void {
  const curve = (x: number) => {
    const over = x - thr;
    if (over <= 0) return x;
    if (over < knee) return x + ((1 / ratio - 1) * over * over) / (2 * knee);
    return thr + knee + ((1 / ratio - 1) * knee) / 2 + (over - knee) / ratio;
  };
  const makeUp = dB(-curve(0) * 0.6);
  const ka = 1 - Math.exp(-1 / (attack * sr));
  const kr = 1 - Math.exp(-1 / (release * sr));
  let g = 0;
  const n = ch[0]!.length;
  for (let i = 0; i < n; i++) {
    let p = 0;
    for (const c of ch) p = Math.max(p, Math.abs(c[i]!));
    const x = toDb(p);
    const want = curve(x) - x;
    g += (want - g) * (want < g ? ka : kr);
    const k = dB(g) * makeUp;
    for (const c of ch) c[i] = c[i]! * k;
  }
}

/** The buses' sum to the ears, in place: the trim and the glue, effects 0.9 and master 0.8, the headroom and the limiter. */
export function toEars(ch: Float32Array[], sr: number): void {
  const gain = (g: number) => ch.forEach((c) => c.forEach((x, i) => (c[i] = x * g)));
  gain(dB(FX_TRIM_DB));
  compress(ch, sr, -20, 10, 2, 0.02, 0.25);
  gain(0.9 * 0.8 * dB(-5));
  compress(ch, sr, -6, 3, 20, 0.002, 0.2);
  gain(dB(-2.5));
}

export interface Second {
  /** From (s), loudness (LUFS over the second), the spectrum's centre (Hz), right over left (dB). */
  t: number;
  lufs: number;
  hz: number;
  side: number;
}

/** A sound a step at a time (1 s). */
export function overTime(ch: Float32Array[], sr: number, step = 1): Second[] {
  const out: Second[] = [];
  const w = Math.round(step * sr);
  const rms = (b: Float32Array) => Math.sqrt(b.reduce((s, x) => s + x * x, 0) / Math.max(1, b.length));
  for (let i = 0; i + w <= ch[0]!.length; i += w) {
    const part = ch.map((c) => c.subarray(i, i + w));
    const lufs = integrated(part, sr);
    const mono = part[0]!.map((x, k) => x + part[1]![k]!) as Float32Array;
    out.push({ t: i / sr, lufs, hz: Number.isFinite(lufs) ? centroid(mono, sr) : 0, side: toDb(rms(part[1]!)) - toDb(rms(part[0]!)) });
  }
  return out;
}

export const loudest = (ch: Float32Array[], sr: number): number => momentaryMax(ch, sr);
export const peak = (ch: Float32Array[]): number => truePeak(ch);
