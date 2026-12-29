/**
 * Where baked sound is kept: AudioBuffers by kind and name, baked on demand by a worker (or, with no worker, one job a
 * slice on the main thread between frames), the oldest unused let go when the store holds more than CAP_BYTES. A
 * sound asked for that is not baked yet is queued at the front; the engine plays its old self meanwhile, or waits.
 */
import { runJob, type Done, type Job, type JobKind } from './jobs';
import { LAYERED, fetchRecorded } from './recorded';

/** The most the store holds (bytes of sample data); past it the least lately used go. (habitat) It was 36 MB, before there were birds. */
export const CAP_BYTES = 64e6;

export type StoreMode = 'worker' | 'idle' | 'sync';

export class FxStore {
  private readonly bufs = new Map<string, AudioBuffer[]>();
  private readonly sizes = new Map<string, number>();
  private readonly used = new Map<string, number>();
  private readonly queued = new Set<string>();
  private queue: Job[] = [];
  private inFlight?: Job;
  private worker?: Worker;
  private clock = 0;
  /** (habitat) Never let go: what must answer at once (the cues, the gull's own), however many birds have sung since. */
  private readonly held = new Set<string>();
  private timer?: ReturnType<typeof setTimeout>;
  /** Bytes held, the longest bake of one job (ms, wherever it ran), the longest the main thread spent on one (ms). */
  bytes = 0;
  longestBakeMs = 0;
  longestMainMs = 0;
  jobs = 0;
  mode: StoreMode;
  /** Called when something is baked. */
  onReady?: (kind: JobKind, name: string) => void;

  constructor(
    readonly ctx: BaseAudioContext,
    mode: StoreMode = 'worker',
  ) {
    this.mode = mode;
    if (mode === 'worker') {
      try {
        this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
        this.worker.onmessage = (e: MessageEvent<Done>) => this.receive(e.data);
        this.worker.onerror = () => this.fallBack();
      } catch {
        this.fallBack();
      }
    }
  }

  private recorded?: string;
  /** (mixdown) Whether the recordings some effects are layered with have come. */
  recordedHere = false;

  /** (mixdown) Fetch the recordings from this address, and make what is layered with them again when they come. */
  bring(base: string): void {
    this.recorded = base;
    if (this.worker) this.worker.postMessage({ bring: base });
    else void fetchRecorded(base).then((came) => came && this.receive({ kind: 'rec', name: '', takes: [], ms: 0 }));
  }

  /** (mixdown) They have come: what was baked on its model alone is baked again behind everything waiting, and played as it is till then. */
  private layeredAgain(): void {
    this.recordedHere = true;
    for (const name of LAYERED) {
      const k = this.key('fx', name);
      if (!this.bufs.has(k) || this.queued.has(k)) continue;
      this.queued.add(k);
      this.queue.push({ kind: 'fx', name, sr: this.ctx.sampleRate });
    }
    this.pump();
  }

  private fallBack(): void {
    this.worker?.terminate();
    this.worker = undefined;
    this.mode = 'idle';
    if (this.inFlight) this.queue.unshift(this.inFlight);
    this.inFlight = undefined;
    if (this.recorded !== undefined && !this.recordedHere) this.bring(this.recorded);
    this.pump();
  }

  private key(kind: JobKind, name: string): string {
    return `${kind}:${name}`;
  }

  /** The buffers of a baked thing, or undefined (and it is asked for, at the front of the queue). */
  get(kind: JobKind, name: string): AudioBuffer[] | undefined {
    const k = this.key(kind, name);
    const b = this.bufs.get(k);
    if (b) {
      this.used.set(k, ++this.clock);
      return b;
    }
    if (this.mode === 'sync') {
      this.receive(runJob({ kind, name, sr: this.ctx.sampleRate }));
      return this.bufs.get(k);
    }
    this.want(kind, name, true);
    return undefined;
  }

  has(kind: JobKind, name: string): boolean {
    return this.bufs.has(this.key(kind, name));
  }

  /** Ask for something to be baked: at the front of the queue if `urgent`, else at the back. */
  want(kind: JobKind, name: string, urgent = false): void {
    const k = this.key(kind, name);
    if (this.bufs.has(k)) return;
    const job: Job = { kind, name, sr: this.ctx.sampleRate };
    if (this.queued.has(k)) {
      if (!urgent) return;
      this.queue = this.queue.filter((j) => this.key(j.kind, j.name) !== k);
    }
    this.queued.add(k);
    if (urgent) this.queue.unshift(job);
    else this.queue.push(job);
    this.pump();
  }

  /** Bake these in the background, in order. */
  warm(kind: JobKind, names: readonly string[]): void {
    for (const n of names) this.want(kind, n);
  }

  /** (habitat) Keep these for good once they are baked. */
  hold(kind: JobKind, names: readonly string[]): void {
    for (const n of names) this.held.add(this.key(kind, n));
  }

  /** Waiting to be baked. */
  get waiting(): number {
    return this.queue.length + (this.inFlight ? 1 : 0);
  }

  private pump(): void {
    if (this.mode === 'sync' || this.inFlight || !this.queue.length) return;
    const job = this.queue.shift()!;
    this.inFlight = job;
    if (this.worker) {
      this.worker.postMessage(job);
      return;
    }
    // No worker: one job in a slice of its own, between frames.
    this.timer = setTimeout(() => {
      this.timer = undefined;
      const t0 = performance.now();
      const done = runJob(job);
      this.receive(done);
      this.longestMainMs = Math.max(this.longestMainMs, performance.now() - t0);
    }, 0);
  }

  private receive(d: Done): void {
    if (d.kind === 'rec') return this.layeredAgain();
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const k = this.key(d.kind, d.name);
    if (this.inFlight && this.key(this.inFlight.kind, this.inFlight.name) === k) this.inFlight = undefined;
    this.queued.delete(k);
    this.jobs++;
    this.longestBakeMs = Math.max(this.longestBakeMs, d.ms);
    if (d.takes.length) {
      const list = d.takes.map((t) => {
        const b = this.ctx.createBuffer(t.chans.length, t.chans[0]!.length, t.sr);
        t.chans.forEach((c, i) => b.copyToChannel(c as Float32Array<ArrayBuffer>, i));
        return b;
      });
      const size = d.takes.reduce((s, t) => s + t.chans.reduce((a, c) => a + c.byteLength, 0), 0);
      this.bytes -= this.sizes.get(k) ?? 0;
      this.bufs.set(k, list);
      this.sizes.set(k, size);
      this.used.set(k, ++this.clock);
      this.bytes += size;
      this.evict(k);
    }
    if (typeof performance !== 'undefined' && this.mode === 'worker') this.longestMainMs = Math.max(this.longestMainMs, performance.now() - t0);
    this.onReady?.(d.kind, d.name);
    this.pump();
  }

  private evict(keep: string): void {
    while (this.bytes > CAP_BYTES) {
      let oldest: string | undefined;
      let t = Infinity;
      for (const [k, u] of this.used) if (k !== keep && !this.held.has(k) && !k.startsWith('hall:') && u < t) [oldest, t] = [k, u];
      if (!oldest) return;
      this.bytes -= this.sizes.get(oldest) ?? 0;
      this.bufs.delete(oldest);
      this.sizes.delete(oldest);
      this.used.delete(oldest);
    }
  }

  dispose(): void {
    this.worker?.terminate();
    if (this.timer) clearTimeout(this.timer);
  }
}
