/**
 * Rendering the music's bars without stalling the game (agent maestro). A bar is asked for by name (cue, bar, rung,
 * filter) and comes back as two Float32Arrays. In the browser the work is done in a worker (worker.ts), so the main
 * thread only copies the result into an AudioBuffer; where no worker can be made, the same work is done here in
 * slices of a few milliseconds, one note at a time, between frames.
 */
import { NoteCache, mixNotes } from './mix';
import { soundingsFor } from './catalogue';
import { PACKS, PACK_NAMES, takePacks } from './recorded';

export interface BarJob {
  name: string;
  bar: number;
  rung: number;
  filter?: string;
}

export interface BarResult {
  left: Float32Array;
  right: Float32Array;
  /** Milliseconds the work took where it was done. */
  ms: number;
}

/** The note cache's budget in the worker (bytes). */
export const CACHE_BYTES = 6 * 1024 * 1024;

/**
 * (agent score67) Fetch the recorded notes' packs from `base` (public/music/) and take them all at once; false if any
 * did not come, and then the band plays on its models. The notes made on the models are forgotten, so the next bar
 * worked out is on the recordings. Where it is called, the bytes stay: they are kept packed (recorded.ts).
 */
export async function fetchPacks(base: string, cache: NoteCache): Promise<boolean> {
  try {
    const files: Record<string, Uint8Array> = {};
    for (const name of PACK_NAMES) {
      const r = await fetch(`${base}${name}.wav?v=${PACKS[name]!.sha256.slice(0, 8)}`, { priority: 'low' } as RequestInit);
      if (!r.ok) return false;
      files[name] = new Uint8Array(await r.arrayBuffer());
    }
    if (takePacks(files) !== PACK_NAMES.length) return false;
    cache.clear();
    return true;
  } catch {
    return false;
  }
}

export interface Renderer {
  render(job: BarJob): Promise<BarResult>;
  /** Fetch the recorded notes from this address; whether they came. */
  bring(base: string): Promise<boolean>;
  /** The longest piece of work done on the main thread in one go (ms). */
  longestSliceMs: number;
  /** Bytes held by the note cache. */
  cacheBytes(): number;
  dispose(): void;
}

/** Work a bar out completely (the worker's way, and the tools'). */
export function renderJob(job: BarJob, cache: NoteCache): BarResult {
  const t0 = performance.now();
  const ss = soundingsFor(job.name, job.bar, job.rung, job.filter);
  const st = mixNotes(ss, cache, 0.05);
  return { left: st.left, right: st.right, ms: performance.now() - t0 };
}

/** In a worker: nothing heavy on the main thread. */
class WorkerRenderer implements Renderer {
  private next = 1;
  private waiting = new Map<number, (r: BarResult) => void>();
  private bytes = 0;
  private brought?: (ok: boolean) => void;
  longestSliceMs = 0;

  constructor(private readonly w: Worker, sr: number) {
    w.onmessage = (e: MessageEvent<{ id: number; left: Float32Array; right: Float32Array; ms: number; cache: number; packs?: boolean }>) => {
      const d = e.data;
      if (d.packs !== undefined) {
        this.brought?.(d.packs);
        return;
      }
      this.bytes = d.cache;
      const done = this.waiting.get(d.id);
      this.waiting.delete(d.id);
      done?.({ left: d.left, right: d.right, ms: d.ms });
    };
    w.postMessage({ init: sr });
  }

  render(job: BarJob): Promise<BarResult> {
    const id = this.next++;
    return new Promise((resolve) => {
      this.waiting.set(id, resolve);
      this.w.postMessage({ id, job });
    });
  }

  bring(base: string): Promise<boolean> {
    return new Promise((resolve) => {
      this.brought = resolve;
      this.w.postMessage({ packs: base });
    });
  }

  cacheBytes(): number {
    return this.bytes;
  }

  dispose(): void {
    this.w.terminate();
  }
}

/** Where there is no worker: one note at a time, a few milliseconds a slice, between frames. */
class SlicedRenderer implements Renderer {
  private readonly cache: NoteCache;
  private queue: { job: BarJob; resolve: (r: BarResult) => void }[] = [];
  private busy = false;
  longestSliceMs = 0;

  constructor(sr: number) {
    this.cache = new NoteCache(sr, CACHE_BYTES, () => performance.now());
  }

  render(job: BarJob): Promise<BarResult> {
    return new Promise((resolve) => {
      this.queue.push({ job, resolve });
      if (!this.busy) this.pump();
    });
  }

  bring(base: string): Promise<boolean> {
    return fetchPacks(base, this.cache);
  }

  private pump(): void {
    const item = this.queue[0];
    if (!item) {
      this.busy = false;
      return;
    }
    this.busy = true;
    const ss = soundingsFor(item.job.name, item.job.bar, item.job.rung, item.job.filter);
    let i = 0;
    let ms = 0;
    const slice = () => {
      const t0 = performance.now();
      // Render notes until 4 ms have gone (each note is one call; the longest is measured).
      while (i < ss.length && performance.now() - t0 < 4) this.cache.note(ss[i++]!);
      if (i >= ss.length) {
        const st = mixNotes(ss, this.cache, 0.05);
        const dt = performance.now() - t0;
        ms += dt;
        this.longestSliceMs = Math.max(this.longestSliceMs, dt);
        this.queue.shift();
        item.resolve({ left: st.left, right: st.right, ms });
        setTimeout(() => this.pump(), 0);
        return;
      }
      const dt = performance.now() - t0;
      ms += dt;
      this.longestSliceMs = Math.max(this.longestSliceMs, dt);
      setTimeout(slice, 0);
    };
    setTimeout(slice, 0);
  }

  cacheBytes(): number {
    return this.cache.size;
  }

  dispose(): void {
    this.queue = [];
  }
}

/** A renderer for a context's sample rate: a worker if one can be made, slices otherwise. */
export function makeRenderer(sr: number): Renderer {
  try {
    if (typeof Worker !== 'undefined') return new WorkerRenderer(new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), sr);
  } catch {
    // fall through
  }
  return new SlicedRenderer(sr);
}
