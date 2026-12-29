/**
 * The baking jobs, the same in the worker (worker.ts) and on the main thread when there is no worker: an effect's
 * takes, a bed's texture, a room's impulse response. Each returns its channels and how long it took.
 */
import { bakeAll } from './bake';
import { bakeTexture } from './beds';
import { impulse, type Room } from './hall';
import { FX } from './index';

export type JobKind = 'fx' | 'tex' | 'hall';
export interface Job {
  kind: JobKind;
  name: string;
  /** The context's rate, for a hall. */
  sr?: number;
}
export interface Done {
  /** (mixdown) 'rec': the recordings have come (recorded.ts). */
  kind: JobKind | 'rec';
  name: string;
  takes: { sr: number; chans: Float32Array[] }[];
  ms: number;
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function runJob(j: Job): Done {
  const t0 = now();
  let takes: Done['takes'] = [];
  if (j.kind === 'fx') {
    const def = FX[j.name];
    if (def) takes = bakeAll(j.name, def);
  } else if (j.kind === 'tex') takes = [bakeTexture(j.name)];
  else takes = [impulse(j.name as Room, j.sr ?? 48000)];
  return { kind: j.kind, name: j.name, takes, ms: now() - t0 };
}
