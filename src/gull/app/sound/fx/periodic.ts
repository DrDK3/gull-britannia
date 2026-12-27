/**
 * (soundstage; the owner, 27 Dec 2026: "Avoid repetitive or obviously artificial sound loops") How much a sound comes
 * round again: the height of the strongest peak of the autocorrelation of its loudness from moment to moment, and of
 * its spectrum's movement, between half a second and thirty. Pure; tools/foley/loops.ts prints it for every bed and
 * tests/gull/loops.test.ts holds it.
 *
 * A peak's height is how far it stands over the lowest the curve has been before it: a slow swell is like itself a
 * second later without coming round. One minute of chance is like itself somewhere too, so several minutes, each
 * begun differently, are averaged lag by lag: a loop comes round at the same lag in all of them, and chance does not.
 */
import { Svf, type Buf } from './dsp';

const FRAME_S = 0.05;
const BANDS = [90, 180, 360, 720, 1440, 2880, 5760];
/** Moments quieter than this under the loudest are the same silence (dB). */
const FLOOR_DB = 45;

export interface Round {
  peak: number;
  lag: number;
}

/** A sound's course: its level in seven octaves and over all, every FRAME_S (dB). */
export function courseOf(ch: readonly Buf[], sr: number): Float64Array[] {
  const w = Math.round(FRAME_S * sr);
  const frames = Math.floor(ch[0]!.length / w);
  const bands = BANDS.filter((f) => f * 1.4 < sr / 2);
  const out = [...bands, 0].map(() => new Float64Array(frames));
  for (const c of ch) {
    const f = bands.map((hz) => new Svf(sr, hz, 1.2));
    for (let k = 0; k < frames; k++) {
      for (let i = k * w; i < (k + 1) * w; i++) {
        const x = c[i]!;
        for (let b = 0; b < f.length; b++) {
          f[b]!.tick(x);
          out[b]![k]! += f[b]!.bp ** 2;
        }
        out[bands.length]![k]! += x * x;
      }
    }
  }
  let top = 0;
  for (const o of out) for (const x of o) top = Math.max(top, x);
  if (!top) return out;
  const floor = top * Math.pow(10, -FLOOR_DB / 10);
  return out.map((o) => o.map((x) => 10 * Math.log10(x + floor)));
}

/** Pearson's r of a set of courses against themselves `lag` frames on. */
function likeAt(cs: readonly Float64Array[], lag: number): number {
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (const c of cs) {
    const n = c.length - lag;
    let ma = 0;
    let mb = 0;
    for (let i = 0; i < n; i++) {
      ma += c[i]!;
      mb += c[i + lag]!;
    }
    ma /= n;
    mb /= n;
    for (let i = 0; i < n; i++) {
      const a = c[i]! - ma;
      const b = c[i + lag]! - mb;
      ab += a * b;
      aa += a * a;
      bb += b * b;
    }
  }
  return aa > 1e-9 && bb > 1e-9 ? ab / Math.sqrt(aa * bb) : 0;
}

/** The strongest coming round of several takes of one sound: of its loudness, and of its spectrum's movement. */
export function comesRound(takes: readonly (readonly Buf[])[], sr: number, from = 0.5, to = 30): { loud: Round; colour: Round } {
  const cs = takes.map((t) => courseOf(t, sr));
  const l0 = Math.round(from / FRAME_S);
  const l1 = Math.round(to / FRAME_S);
  const curve = (pick: (c: Float64Array[]) => Float64Array[]) => Array.from({ length: l1 - l0 + 1 }, (_, i) => cs.reduce((s, c) => s + likeAt(pick(c), l0 + i), 0) / cs.length);
  const top = (r: number[]): Round => {
    let low = r[0]!;
    const best: Round = { peak: 0, lag: 0 };
    for (let i = 1; i < r.length; i++) {
      low = Math.min(low, r[i]!);
      // From the lowest it has been, or from nothing: a dip under nought is chance's.
      const rise = r[i]! - Math.max(0, low);
      if (rise > best.peak) Object.assign(best, { peak: rise, lag: (l0 + i) * FRAME_S });
    }
    return best;
  };
  return { loud: top(curve((c) => c.slice(-1))), colour: top(curve((c) => c.slice(0, -1).map((b) => b.map((x, k) => x - c[c.length - 1]![k]!)))) };
}
