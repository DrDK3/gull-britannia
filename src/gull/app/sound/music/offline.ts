/**
 * The recorded score laid down offline (agent overture), for what measures the game's sound (measure.ts, stage/bench.ts):
 * a track's first tuneful section with the ladder's rungs over it, straight from the shipped files. The game itself never
 * calls it.
 */
import { SUITE_OF, TRACKS } from '../score';
import { barOf } from './manifest';
import { Shelf, likelyFormat } from './shelf';

const shelves = new Map<number, Shelf>();

function shelfAt(rate: number): Shelf {
  let s = shelves.get(rate);
  if (!s) {
    const ctx = new OfflineAudioContext(2, 1, rate);
    s = new Shelf({ base: new URL(`${import.meta.env.BASE_URL}music/score/`, document.baseURI).href, decode: (b) => ctx.decodeAudioData(b), format: likelyFormat() });
    shelves.set(rate, s);
  }
  return s;
}

const until = async <T>(f: () => T | undefined | false): Promise<T | undefined> => {
  for (let i = 0; i < 1500; i++) {
    const x = f();
    if (x) return x;
    await new Promise((r) => setTimeout(r, 20));
  }
  return undefined;
};

/** `secs` of a track (a file's, the theme's, an end's) from its first beat, at the masters' own level; undefined if it is not a recorded one, or did not come. */
export async function recorded(track: string, rung: number, secs: number, rate: number): Promise<{ left: Float32Array; right: Float32Array } | undefined> {
  const [, one, name] = /^clip:(.+)\/(.+)$/.exec(track) ?? [];
  const piece = one ?? TRACKS[track]?.piece;
  if (!piece) return undefined;
  const shelf = shelfAt(rate);
  shelf.want(piece);
  const p = await until(() => shelf.piece(piece));
  if (!p) return undefined;
  const all = Object.entries(p.clips);
  const main = name ?? TRACKS[track]?.clip ?? (all.find(([, c]) => c.tune) ?? all[0]!)[0];
  const c = p.clips[main]!;
  // The rungs are the suite's: a file's own section and a place's have none of their own.
  const suite = !rung || all.some(([, x]) => x.rung) ? piece : (SUITE_OF[piece] ?? 'day');
  shelf.want(suite);
  const q = await until(() => shelf.piece(suite));
  if (!q) return undefined;
  const over = Object.entries(q.clips).filter(([, x]) => x.rung && x.rung <= rung && x.plan === c.plan).map(([n]) => [suite, q, n] as const);
  const ctx = new OfflineAudioContext(2, Math.ceil(secs * rate), rate);
  for (const [from, of, n] of [[piece, p, main] as const, ...over]) {
    const x = of.clips[n]!;
    if (!(await until(() => shelf.hasClip(from, n)))) return undefined;
    for (const [i, part] of x.parts.entries()) {
      const t = part.bar * barOf(of, x);
      if (t >= secs) break;
      const r = await until(() => shelf.part(from, n, i));
      if (!r) return undefined;
      const src = ctx.createBufferSource();
      src.buffer = r.buffer;
      src.connect(ctx.destination);
      const late = Math.max(0, part.pre - t);
      src.start(t - part.pre + late, r.mark + part.at - part.pre + late);
      shelf.free(from, n, i);
    }
  }
  const b = await ctx.startRendering();
  return { left: b.getChannelData(0), right: b.getChannelData(1) };
}
