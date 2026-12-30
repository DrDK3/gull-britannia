/**
 * The score as it is shipped (agent overture): public/music/score/score.json, written by tools/score/studio/ship.py.
 * A piece is one file in each format, its clips laid end to end in it; a clip is cut on bar lines into parts of a few
 * bars, each coded by itself, so that no more of it need be decoded than is about to be heard.
 */

/** A few bars of a clip, coded by themselves. Times in seconds, counted from the mark at the head of the part. */
export interface ClipPart {
  /** The bar of the clip it begins at, and how many it holds. */
  bar: number;
  bars: number;
  /** From the mark to its first bar line; how much of it is heard before that line; its whole length. */
  at: number;
  pre: number;
  long: number;
  /** Where it lies in the piece's file, and how many bytes. */
  opus: [number, number];
  mp3: [number, number];
}

export interface Clip {
  bars: number;
  parts: ClipPart[];
  /** Seconds it rings on after its last bar. */
  tail: number;
  /** Loudness (LUFS) and true peak (dBTP) of the master it was cut from. */
  lufs: number;
  peak: number;
  /** A suite's: the set of chords it goes with, whether it has a tune, or which rung of the ladder it is. */
  plan?: string;
  tune?: boolean;
  rung?: number;
  bpm?: number;
  beats?: number;
  key?: string;
  mono?: boolean;
}

export type Format = 'opus' | 'mp3';

export interface Piece {
  bpm: number;
  beats: number;
  key: string;
  clips: Record<string, Clip>;
  files: Record<Format, string>;
}

export interface ScoreManifest {
  mark: { at: number; hz: number; ms: number };
  join: number;
  pieces: Record<string, Piece>;
  files: Record<string, { bytes: number; sha256: string }>;
}

export const barOf = (p: Piece, c?: Clip): number => ((c?.beats ?? p.beats) * 60) / (c?.bpm ?? p.bpm);
export const beatOf = (p: Piece, c?: Clip): number => 60 / (c?.bpm ?? p.bpm);

/** How much of the front of a part is searched for its mark (s): coders put up to 0.055 s before it, and the music begins at 0.1. */
export const SEARCH_S = 0.085;

/** The mark's own shape at a rate, made once. */
let made: { rate: number; hz: number; ms: number; shape: Float32Array } | undefined;
function shapeOf(rate: number, mark: ScoreManifest['mark']): Float32Array {
  if (made?.rate === rate && made.hz === mark.hz && made.ms === mark.ms) return made.shape;
  const len = Math.floor((mark.ms / 1000) * rate);
  const shape = new Float32Array(len);
  for (let i = 0; i < len; i++) shape[i] = (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (len - 1))) * Math.sin((2 * Math.PI * mark.hz * i) / rate);
  made = { rate, hz: mark.hz, ms: mark.ms, shape };
  return shape;
}

/** The front of a decoded part, copied out: only this much of its sound is ever read by the page. */
export function frontOf(buffer: AudioBuffer): Float32Array {
  const n = Math.min(buffer.length, Math.ceil((SEARCH_S + 0.01) * buffer.sampleRate));
  if (!buffer.copyFromChannel) return buffer.getChannelData(0).subarray(0, n);
  const x = new Float32Array(n);
  buffer.copyFromChannel(x, 0);
  return x;
}

/**
 * Where a part's mark is (s from the head of what was decoded). A coder adds some milliseconds of its own at the front
 * and decoders differ in how much they take off again, so nothing is taken on trust: the mark is found, to a fraction of
 * a sample, by laying its own shape over the sound where it is loudest.
 */
export function findMark(x: Float32Array, rate: number, mark: ScoreManifest['mark']): number {
  const n = Math.min(x.length, Math.floor(SEARCH_S * rate));
  let top = 0;
  for (let i = 1; i < n; i++) if (Math.abs(x[i]!) > Math.abs(x[top]!)) top = i;
  const shape = shapeOf(rate, mark);
  const len = shape.length;
  const fit = (at: number): number => {
    let s = 0;
    for (let i = 0; i < len; i++) s += (x[at + i] ?? 0) * shape[i]!;
    return s;
  };
  const about = top - (len >> 1);
  const reach = Math.ceil(rate / mark.hz);
  let best = about;
  let most = -Infinity;
  for (let k = about - reach; k <= about + reach; k++) {
    const f = fit(k);
    if (f > most) {
      most = f;
      best = k;
    }
  }
  const a = fit(best - 1);
  const b = fit(best + 1);
  const bend = a - 2 * most + b;
  return (best + (bend < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - b)) / bend)) : 0) + (len / 2)) / rate;
}
