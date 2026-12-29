/**
 * An effect as code (`FxDef`): how to make one take of it from a seeded generator, how long it may be, the rate it is
 * made at, how loud a take is (its loudest 400 ms, by BS.1770), and how much each play varies. `bakeTake` makes the
 * take, trims it, ramps its edges and sets its level. Pure: the worker (worker.ts), the tests and tools/foley/ all
 * call it.
 */
import { dcBlock, fadeEdges, holdUnder, peakOf, scale, type Buf } from './dsp';
import { momentaryMax } from './loudness';
import { rng, seedOf, type Rng } from './rng';

export interface Spread {
  /** Play rate, ± this fraction (pitch and length together). */
  rate?: number;
  /** Level, ± this many dB. */
  gain?: number;
  /** Brightness: the cut-off of the voice's own low-pass, down by up to this fraction of an octave span (0 to 1). */
  bright?: number;
}

export interface FxDef {
  /** The longest a take may sound at rate 1 (s). */
  len: number;
  /** The rate it is made at (Hz): 24 kHz by default; 16 kHz or less for long dull things; 32 kHz or more for the brightest. */
  sr?: number;
  /** How many takes (3 or more). */
  takes?: number;
  /** Made in stereo (a flock, a bed's width). */
  stereo?: boolean;
  /** The loudest 400 ms of a take, LUFS: like things alike. */
  loud: number;
  /** (mixdown) How far its cracks may be held (dB) for the whole of it to be as loud as it is asked to be; none, and the peak has the last word. */
  hold?: number;
  /** How much each play varies. */
  spread?: Spread;
  /** Make one take (sound at the start of the buffer; its length is trimmed to `len`). */
  make(sr: number, r: Rng, take: number): Buf | [Buf, Buf];
}

export interface Baked {
  sr: number;
  chans: Float32Array[];
}

export const DEFAULT_SR = 24000;
export const DEFAULT_TAKES = 3;
/** No take's sample peak goes over this (dBFS): the master chain has a limiter, but it is never to be leaned on. */
export const TAKE_PEAK_DB = -3;

/** Make, trim, ramp and level one take of a sound. */
export function bakeTake(name: string, def: FxDef, take: number): Baked {
  const sr = def.sr ?? DEFAULT_SR;
  const made = def.make(sr, rng(seedOf(name, take)), take);
  const raw = Array.isArray(made) ? made : [made];
  let n = Math.min(Math.floor(def.len * sr), Math.max(...raw.map((c) => c.length)));
  // Trailing silence (60 dB under the peak) is cut, so a take holds only what sounds.
  const top = Math.max(...raw.map((c) => peakOf(c.subarray(0, n))));
  let last = 0;
  for (const c of raw) for (let i = Math.min(n, c.length) - 1; i > last; i--) if (Math.abs(c[i]!) > top * 1e-3) { last = i; break; }
  n = Math.min(n, last + Math.round(0.01 * sr));
  const chans = raw.map((c) => {
    const b = c.length === n ? c : c.slice(0, n);
    dcBlock(b, sr, 15);
    return fadeEdges(b, sr, 1.5, 6);
  });
  // The level: the loudest momentary loudness to the def's figure, then held under the take's peak.
  const m = momentaryMax(chans, sr);
  let g = Number.isFinite(m) ? Math.pow(10, (def.loud - m) / 20) : 1;
  const p = Math.max(...chans.map(peakOf)) * g;
  const cap = Math.pow(10, TAKE_PEAK_DB / 20);
  if (p > cap && !def.hold) g *= cap / p;
  for (const c of chans) scale(c, g);
  if (p > cap && def.hold) {
    // Held, and brought up by what the holding cost, as far as it is allowed.
    const most = Math.pow(10, def.hold / 20) * cap;
    if (p > most) for (const c of chans) scale(c, most / p);
    for (let pass = 0; pass < 3; pass++) {
      holdUnder(chans, sr, cap);
      const short = def.loud - momentaryMax(chans, sr);
      if (!(short > 0.2) || p > most) break;
      for (const c of chans) scale(c, Math.pow(10, Math.min(short, 2) / 20));
    }
    holdUnder(chans, sr, cap);
  }
  return { sr, chans };
}

/** Every take of a sound. */
export function bakeAll(name: string, def: FxDef): Baked[] {
  const out: Baked[] = [];
  for (let t = 0; t < (def.takes ?? DEFAULT_TAKES); t++) out.push(bakeTake(name, def, t));
  return out;
}

/** The bytes a baked sound holds. */
export function bytesOf(b: Baked): number {
  return b.chans.reduce((s, c) => s + c.byteLength, 0);
}
