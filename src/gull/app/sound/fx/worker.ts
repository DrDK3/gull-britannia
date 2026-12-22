/** The baker: a worker that makes effects, textures and impulses off the main thread (store.ts sends it jobs). */
import { runJob, type Job } from './jobs';

const post = self as unknown as { postMessage(m: unknown, t: Transferable[]): void; onmessage: ((e: MessageEvent<Job>) => void) | null };
post.onmessage = (e) => {
  const done = runJob(e.data);
  post.postMessage(done, done.takes.flatMap((t) => t.chans.map((c) => c.buffer as ArrayBuffer)));
};
