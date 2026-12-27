/**
 * The music's worker (agent maestro): renders a bar asked for by name and hands back its two channels, transferred
 * (not copied). It keeps its own note cache (renderer.ts CACHE_BYTES), and fetches and keeps the
 * recorded notes when it is told where they are.
 */
import { NoteCache } from './mix';
import { CACHE_BYTES, fetchPacks, renderJob, type BarJob } from './renderer';

let cache: NoteCache | undefined;

self.onmessage = (e: MessageEvent<{ init?: number; id?: number; job?: BarJob; packs?: string }>) => {
  const d = e.data;
  if (d.init) {
    cache = new NoteCache(d.init, CACHE_BYTES, () => performance.now());
    return;
  }
  if (cache && d.packs !== undefined) {
    void fetchPacks(d.packs, cache).then((packs) => (self as unknown as Worker).postMessage({ packs }));
    return;
  }
  if (!cache || !d.job || d.id === undefined) return;
  const r = renderJob(d.job, cache);
  (self as unknown as Worker).postMessage({ id: d.id, left: r.left, right: r.right, ms: r.ms, cache: cache.size }, [r.left.buffer, r.right.buffer]);
};
