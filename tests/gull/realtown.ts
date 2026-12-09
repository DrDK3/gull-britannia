/**
 * The real town, for tests that should hold on it and not only on the stand-in (m1world.ts): the baked collision
 * grids in public/geo, read as the game reads them (src/gull/view/collisionData.ts), without a browser.
 *
 * One thing differs from the game: people's ground. The game takes it from SailSim's terrain; here it is the top of
 * whatever is drawn, which is the same on open quays and pavements (where everyone in the missions stands) and wrong
 * under roofs and trees. Do not put a person indoors in a test on this world.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { World, type Grid, type Post } from '../../src/gull/game/world';
import { decodeGridPlanes } from '../../src/sim/geo/pack';
import { WATER } from './m1world';
import { readInt16LE } from '../../src/gull/view/collisionData';

/** The grids' directory. `GULL_GEO_DIR` points the tests at another bake of the town (an older one, say): a route that
 * only holds on one bake is too finely balanced, since every change of roofs changes the wind's lee. */
const GEO = process.env.GULL_GEO_DIR ?? fileURLToPath(new URL('../../public/geo/', import.meta.url));

interface Manifest {
  scale: number;
  nodata: number;
  grids: { file: string; e0: number; n0: number; cell: number; nx: number; ny: number; ss?: number; cover?: string; drop?: string }[];
  posts?: [number, number, number, number, number][];
}

let cached: { grids: Grid[]; posts: Post[] } | undefined;

function plane(file: string, nx: number, ny: number, raw = false): Int16Array {
  let bytes = new Uint8Array(readFileSync(GEO + file));
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(gunzipSync(bytes));
  return raw ? readInt16LE(bytes) : new Int16Array(decodeGridPlanes(bytes, nx, ny));
}

function load(): { grids: Grid[]; posts: Post[] } {
  if (cached) return cached;
  const m = JSON.parse(readFileSync(GEO + 'collision.json', 'utf8')) as Manifest;
  const grids = m.grids.map((g) => {
    const v = plane(g.file, g.nx, g.ny);
    const h = new Float32Array(v.length);
    for (let k = 0; k < h.length; k++) h[k] = v[k] === m.nodata ? NaN : v[k]! * m.scale;
    const grid: Grid = { e0: g.e0, n0: g.n0, cell: g.cell, nx: g.nx, ny: g.ny, h };
    // handoff: (footing) What lies inside each cell (World.footAt), where the bake says.
    if (g.cover && g.drop) {
      const c = plane(g.cover, g.nx, g.ny, true);
      const d = plane(g.drop, g.nx, g.ny, true);
      grid.ss = g.ss ?? 4;
      grid.cover = new Uint16Array(c.buffer, c.byteOffset, c.length);
      grid.drop = new Float32Array(d.length);
      for (let k = 0; k < d.length; k++) grid.drop[k] = d[k]! * m.scale;
    }
    return grid;
  });
  const posts = (m.posts ?? []).map(([e, n, h0, h1, r]) => ({ e, n, h0, h1, r }));
  cached = { grids, posts };
  return cached;
}

/** The baked posts (World.posts). */
export function realPosts(): Post[] {
  return load().posts;
}

/** A fresh world on the baked town (missions add their own solids to it), at Mission 1's water level, with its posts. */
export function realTown(waterLevel = WATER): World {
  const { grids, posts } = load();
  return new World({ grids, waterLevel, bounds: { eMin: -1150, eMax: 640, nMin: -820, nMax: 1350 }, posts });
}
