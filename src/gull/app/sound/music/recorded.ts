/**
 * The recorded notes as the instruments read them (agent score67). Six packs in public/music/ (tools/music/
 * pack-notes.ts made them; ../ledger.ts says whose they are), fetched by the music's worker once the music has
 * started, never while a player waits, and kept packed: a note is unpacked when it is asked for. Until they are here,
 * or if they never come, `recorded` gives nothing and the instrument plays its model instead (instruments.ts); a bar
 * is worked out whole, so the change is made on a bar line. Pure but for what has been handed to it.
 */
import { blocksOf, decode } from './adpcm';
import { hz } from './dsp';
import INDEX from './notes.json';

export interface PackIndex {
  sr: number;
  bytes: number;
  sha256: string;
  /** [voice, first block, samples, its pitch in Hz (0: none)]. */
  notes: [string, number, number, number][];
}

export const PACKS = INDEX as unknown as Record<string, PackIndex>;
export const PACK_NAMES = Object.keys(PACKS);
/** What the set weighs, on the wire and in memory: it is kept as it came. */
export const PACK_BYTES = Object.values(PACKS).reduce((a, p) => a + p.bytes, 0);

const here = new Map<string, Uint8Array>();
const voices = new Map<string, { pack: string; sr: number; block: number; length: number; hz: number }[]>();
for (const [pack, p] of Object.entries(PACKS))
  for (const [voice, block, length, f] of p.notes) {
    const list = voices.get(voice) ?? [];
    list.push({ pack, sr: p.sr, block, length, hz: f });
    voices.set(voice, list);
  }

/** The packs that came (name → file). One that is not what the index says it is is left out; how many were taken. */
export function takePacks(files: Record<string, Uint8Array>): number {
  let n = 0;
  for (const [name, file] of Object.entries(files)) {
    const p = PACKS[name];
    const blocks = p && file.length === p.bytes ? blocksOf(file, p.sr) : undefined;
    if (!blocks) continue;
    here.set(name, blocks);
    n++;
  }
  return n;
}

/** Put them away again (the tests; the sound board's comparison). */
export const dropPacks = (): void => here.clear();
export const packsHere = (): number => here.size;

/** Whether a voice can be played from its recording now. */
export const hasVoice = (voice: string): boolean => here.has(voices.get(voice)?.[0]?.pack ?? '');

/**
 * A voice's note as recorded, at `sr`, moved to `midi` from the nearest note there is, for `seconds` (a held note is
 * carried on past the recording's end by going round its middle). A drum takes the `take`-th of its strokes. Undefined
 * if the recording is not here.
 */
export function recorded(voice: string, midi: number, seconds: number, sr: number, take = 0, hold = false): Float32Array | undefined {
  const list = voices.get(voice);
  const pack = list && here.get(list[0]!.pack);
  if (!list || !pack) return undefined;
  let s = list[take % list.length]!;
  let rate = s.sr / sr;
  if (s.hz) {
    const want = hz(midi);
    for (const x of list) if (Math.abs(Math.log(x.hz / want)) < Math.abs(Math.log(s.hz / want))) s = x;
    rate = (want / s.hz) * (s.sr / sr);
  }
  const need = Math.ceil(seconds * sr);
  let x = decode(pack, s.block, s.length);
  if (hold && need * rate > s.length - 0.35 * s.sr) x = carriedOn(x, Math.ceil(need * rate) + 8, s.sr);
  const len = Math.min(need, Math.floor((x.length - 3) / rate));
  const out = new Float32Array(Math.max(0, len));
  // Read between the samples by a cubic (Hermite), which leaves the top octave's images well down.
  for (let i = 0; i < out.length; i++) {
    const p = i * rate;
    const k = p | 0;
    const t = p - k;
    const a = k ? x[k - 1]! : 0;
    const b = x[k]!;
    const c = x[k + 1]!;
    const d = x[k + 2]!;
    out[i] = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  }
  return out;
}

/** A held note made longer: up to its last third of a second, then round and round its middle, each join crossfaded. */
function carriedOn(x: Float32Array, length: number, sr: number): Float32Array {
  const b = x.length - Math.round(0.34 * sr);
  const a = Math.round(b * 0.4);
  const fade = Math.round(0.14 * sr);
  const out = new Float32Array(length);
  out.set(x.subarray(0, Math.min(b, length)));
  let at = b;
  while (at < length) {
    // The join: the last `fade` samples laid give way to the middle's.
    for (let i = 0; i < fade; i++) {
      const u = (i / fade) * (Math.PI / 2);
      const k = at - fade + i;
      if (k < length) out[k] = out[k]! * Math.cos(u) + x[a + i]! * Math.sin(u);
    }
    for (let i = a + fade; i < b && at < length; i++) out[at++] = x[i]!;
  }
  return out;
}
