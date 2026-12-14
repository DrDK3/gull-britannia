/**
 * The real town, for tests that should hold on it and not only on the stand-in (m1world.ts): the baked collision
 * grids in public/geo, read as the game reads them (src/gull/view/collisionData.ts), without a browser.
 *
 * One thing differs from the game: people's ground. The game takes it from SailSim's terrain; here it is the top of
 * whatever is drawn, which is the same on open quays and pavements (where everyone in the missions stands) and wrong
 * under roofs and trees. Do not put a person indoors in a test on this world.
 *
 * And the ground beyond the grids: the game has SailSim's terrain there; here it carries on level from the widest
 * grid's edge (`levelBeyond`). Left at the World's default of −50 m, the hill behind Kingswear ended in a 150 m cliff
 * at the grid's east edge, 40 m inside the map, with dead air in its lee: a gull the gale had carried into that corner
 * fell down the cliff's face and out of the map, which cannot happen in the game.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { World, type Grid, type Post } from '../../src/gull/game/world';
import { decodeGridPlanes } from '../../src/sim/geo/pack';
import { WATER } from './m1world';
import { readInt16LE } from '../../src/gull/view/collisionData';
import { addSceneryLists, type Lie, type SceneryList } from '../../src/gull/game/scenery';
import { PLAY_BOUNDS } from '../../src/gull/game/playArea';

/** The grids' directory. `GULL_GEO_DIR` points the tests at another bake of the town (an older one, say): a route that
 * only holds on one bake is too finely balanced, since every change of roofs changes the wind's lee. */
const GEO = process.env.GULL_GEO_DIR ?? fileURLToPath(new URL('../../public/geo/', import.meta.url));

interface Manifest {
  scale: number;
  nodata: number;
  grids: { file: string; e0: number; n0: number; cell: number; nx: number; ny: number; ss?: number; cover?: string; drop?: string }[];
  posts?: [number, number, number, number, number][];
  scenery?: SceneryList[];
}

let cached: { grids: Grid[]; posts: Post[]; scenery: SceneryList[] } | undefined;

function plane(file: string, nx: number, ny: number, raw = false): Int16Array {
  let bytes = new Uint8Array(readFileSync(GEO + file));
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(gunzipSync(bytes));
  return raw ? readInt16LE(bytes) : new Int16Array(decodeGridPlanes(bytes, nx, ny));
}

function load(): { grids: Grid[]; posts: Post[]; scenery: SceneryList[] } {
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
  // handoff: (solids) The parked cars and what lies afloat, where the bake lists them (src/gull/game/scenery.ts).
  cached = { grids, posts, scenery: m.scenery ?? [] };
  return cached;
}

/**
 * The ground beyond every grid: level with the widest grid's edge at the nearest point, taken as the lowest cell
 * within 10 m of it so that one tree on the edge does not become a hedge that runs to the horizon.
 */
function levelBeyond(grids: readonly Grid[]): (e: number, n: number) => number {
  const g = grids.reduce((a, c) => (c.nx * c.cell * c.ny * c.cell > a.nx * a.cell * a.ny * a.cell ? c : a));
  const reach = Math.max(1, Math.round(10 / g.cell));
  return (e, n) => {
    const i = Math.max(0, Math.min(g.nx - 1, Math.floor((e - g.e0) / g.cell)));
    const j = Math.max(0, Math.min(g.ny - 1, Math.floor((n - g.n0) / g.cell)));
    let low = Infinity;
    for (let jj = Math.max(0, j - reach); jj <= Math.min(g.ny - 1, j + reach); jj++) {
      for (let ii = Math.max(0, i - reach); ii <= Math.min(g.nx - 1, i + reach); ii++) {
        const v = g.h[jj * g.nx + ii]!;
        if (v < low) low = v;
      }
    }
    return Number.isFinite(low) ? low : -50;
  };
}

/** The baked posts (World.posts). */
export function realPosts(): Post[] {
  return load().posts;
}

/** handoff: (solids) The baked scenery's solids (empty before a bake that lists them). */
export function realScenery(): SceneryList[] {
  return load().scenery;
}

/**
 * A fresh world on the baked town (missions add their own solids to it), at Mission 1's water level, with its posts
 * and the scenery's solids (the moored boats lying to `lie`), as the game builds it.
 */
export function realTown(waterLevel = WATER, lie: Lie = 'ebb'): World {
  const { grids, posts, scenery } = load();
  const w = new World({ grids, waterLevel, beyond: levelBeyond(grids), bounds: PLAY_BOUNDS, posts });
  addSceneryLists(w, scenery, lie);
  return w;
}
