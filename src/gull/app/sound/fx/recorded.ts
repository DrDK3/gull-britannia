/**
 * (mixdown) The few recordings some effects are layered with: a typewriter's keys (public/sound/keys.wav), sheets of
 * paper and a camera's shutter (paper.wav), cut by tools/foley/desk.ts; ledger.ts says whose they are. They are fetched
 * after the first gesture, by the baker itself (worker.ts); until they come, and wherever they never do, an effect that
 * asks for a cut is given none and is made on its model alone, and is made again when they have come (store.ts).
 */
import type { Buf } from './dsp';
import type { Rng } from './rng';

export const REC_SR = 32000;
/** Each file by the SHA-256 it is asked for by, so that a new one is never the browser's old one. */
export const REC_FILES = {
  keys: '924b44f144d09225df792ce6d96c5ddf6209632f5225c5ae1dcb7ce2a0819756',
  paper: '05fae5d578dcab593924572ec543885ac628885cb08f73e61a7c413a0987d2b8',
};
export type RecKind = 'key' | 'paper' | 'shutter';
/** Where each cut is: its file, then the first sample and the length of each. */
export const REC_CUTS: Record<RecKind, { file: keyof typeof REC_FILES; at: readonly (readonly [number, number])[] }> = {
  key: { file: 'keys', at: [[0, 3200], [3200, 3200], [6400, 3200], [9600, 3200], [12800, 3200], [16000, 3200], [19200, 3200], [22400, 3200]] },
  paper: { file: 'paper', at: [[0, 7040], [7040, 4800], [11840, 5760], [17600, 4160], [21760, 4800], [26560, 5440], [32000, 6720], [38720, 10880]] },
  shutter: { file: 'paper', at: [[49600, 8640], [58240, 9280]] },
};
/** The effects that ask for a cut: made again when the recordings come. */
export const LAYERED: readonly string[] = ['ui_move', 'ui_press', 'ui_back', 'ui_open', 'ui_begin', 'tag', 'deliver', 'objective', 'orderstamp', 'slip', 'typed', 'photo', 'paper_crease'];

const pcm: Partial<Record<keyof typeof REC_FILES, Float32Array>> = {};

/** Take a file's bytes (a 16-bit mono WAV of 44 bytes' head). False if they are not it. */
export function takeRecorded(name: keyof typeof REC_FILES, bytes: Uint8Array): boolean {
  const end = Math.max(...Object.values(REC_CUTS).flatMap((c) => (c.file === name ? c.at.map(([i, n]) => i + n) : [])));
  if (bytes.length < 44 + 2 * end || String.fromCharCode(...bytes.subarray(0, 4)) !== 'RIFF') return false;
  const v = new DataView(bytes.buffer, bytes.byteOffset + 44, bytes.length - 44);
  pcm[name] = Float32Array.from({ length: v.byteLength >> 1 }, (_, k) => v.getInt16(2 * k, true) / 32768);
  return true;
}

/** Forget them (the tests, and an old reel). */
export function dropRecorded(): void {
  delete pcm.keys;
  delete pcm.paper;
}

/** Fetch them from `base` (public/sound/). Whether any came. */
export async function fetchRecorded(base: string): Promise<boolean> {
  let some = false;
  for (const name of Object.keys(REC_FILES) as (keyof typeof REC_FILES)[]) {
    try {
      const r = await fetch(`${base}${name}.wav?v=${REC_FILES[name].slice(0, 8)}`, { priority: 'low' } as RequestInit);
      if (r.ok && takeRecorded(name, new Uint8Array(await r.arrayBuffer()))) some = true;
    } catch {
      /* it did not come: the models play on */
    }
  }
  return some;
}

/**
 * A cut, at a play rate a little off its own (`spread`), or undefined while there are none. `k` chooses which (wrapped),
 * so an effect's takes go round them all. Only for an effect made at `REC_SR`.
 */
export function cut(kind: RecKind, k: number, r: Rng, spread = 0.05): Buf | undefined {
  const { file, at } = REC_CUTS[kind];
  const [i0, n] = at[k % at.length] ?? [0, 0];
  const rate = 1 + spread * (2 * r() - 1);
  const from = pcm[file];
  if (!from || !n) return undefined;
  const out = new Float32Array(Math.floor((n - 2) / rate));
  for (let i = 0; i < out.length; i++) {
    const t = i * rate;
    const j = Math.floor(t);
    out[i] = from[i0 + j]! + (from[i0 + j + 1]! - from[i0 + j]!) * (t - j);
  }
  return out;
}
