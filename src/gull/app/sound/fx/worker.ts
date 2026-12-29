/** The baker: a worker that makes effects, textures and impulses off the main thread (store.ts sends it jobs). */
import { runJob, type Done, type Job } from './jobs';
import { fetchRecorded } from './recorded';

/** (mixdown) A job, or where the recordings are (`bring`): they are fetched here, and the bakes go on meanwhile. */
const post = self as unknown as { postMessage(m: unknown, t: Transferable[]): void; onmessage: ((e: MessageEvent<Job | { bring: string }>) => void) | null };
post.onmessage = (e) => {
  if ('bring' in e.data) {
    void fetchRecorded(e.data.bring).then((came) => came && post.postMessage({ kind: 'rec', name: '', takes: [], ms: 0 } satisfies Done, []));
    return;
  }
  const done = runJob(e.data);
  post.postMessage(done, done.takes.flatMap((t) => t.chans.map((c) => c.buffer as ArrayBuffer)));
};
