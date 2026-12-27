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
import { gunzipSync, inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { World, type Grid, type Post } from '../../src/gull/game/world';
import { decodeGridPlanes } from '../../src/sim/geo/pack';
import { WATER } from './m1world';
import { readInt16LE } from '../../src/gull/view/collisionData';
import { addSceneryLists, type Lie, type SceneryList } from '../../src/gull/game/scenery';
import { PLAY_BOUNDS } from '../../src/gull/game/playArea';
import { passageRooms } from '../../src/gull/game/passages';
import { nossMaskCells, nossTideGrey } from '../../src/render/layout67/nossShore';
import { tideDistance, tideReaches, type TideMaskSpec } from '../../src/gull/game/tideMask';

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

/**
 * An 8-bit greyscale PNG's pixels, rows top to bottom (the water mask is one: no palette, no alpha, not interlaced).
 * The game reads the same file through a canvas; the tests have none.
 */
function greyPng(bytes: Uint8Array): { w: number; h: number; px: Uint8Array } {
  const b = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
  let w = 0;
  let h = 0;
  const data: Buffer[] = [];
  for (let p = 8; p < b.length; ) {
    const len = b.readUInt32BE(p);
    const type = b.toString('latin1', p + 4, p + 8);
    if (type === 'IHDR') {
      w = b.readUInt32BE(p + 8);
      h = b.readUInt32BE(p + 12);
      if (b[p + 16] !== 8 || b[p + 17] !== 0 || b[p + 20] !== 0) throw new Error('the water mask is not an 8-bit greyscale PNG');
    } else if (type === 'IDAT') data.push(b.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(data));
  const px = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (w + 1)]!;
    for (let x = 0; x < w; x++) {
      const left = x ? px[y * w + x - 1]! : 0;
      const up = y ? px[(y - 1) * w + x]! : 0;
      const corner = x && y ? px[(y - 1) * w + x - 1]! : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const q = left + up - corner;
        const dl = Math.abs(q - left);
        const du = Math.abs(q - up);
        const dc = Math.abs(q - corner);
        predicted = dl <= du && dl <= dc ? left : du <= dc ? up : corner;
      }
      px[y * w + x] = (raw[y * (w + 1) + 1 + x]! + predicted) & 255;
    }
  }
  return { w, h, px };
}

let mask: { distance: (e: number, n: number) => number } | undefined;

/**
 * The signed distance (m) into the tidal water at (e, n), from the picture's own water mask: what the game's world
 * is given, so that the tests' town is dry and wet where the game's is (src/gull/game/tideMask.ts).
 */
export function realTideDistance(): (e: number, n: number) => number {
  if (!mask) {
    // The mask is the picture's, whichever bake the grids are read from (GULL_GEO_DIR).
    const dir = fileURLToPath(new URL('../../public/geo/', import.meta.url));
    const m = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8')) as { waterMask: TideMaskSpec & { file: string } };
    const img = greyPng(new Uint8Array(readFileSync(dir + m.waterMask.file)));
    if (img.w !== m.waterMask.nx || img.h !== m.waterMask.ny) throw new Error('the water mask is not the size the manifest gives');
    for (const c of nossMaskCells(m.waterMask)) img.px[c.k] = nossTideGrey(c.e, c.n, img.px[c.k]!); // As src/render/dart.ts (noss2).
    mask = { distance: tideDistance(m.waterMask, (k) => img.px[k]!) };
  }
  return mask.distance;
}

/** The baked posts (World.posts). */
export function realPosts(): Post[] {
  return load().posts;
}

/** handoff: (solids) The baked scenery's solids (empty before a bake that lists them). */
export function realScenery(): SceneryList[] {
  return load().scenery;
}

/** What of a planned list the bake has not got yet (an addition planned since the last bake), to be added by a test. */
export function notBaked(plan: SceneryList): SceneryList {
  const have = new Set(load().scenery.find((l) => l.kind === plan.kind)?.things.map((t) => t.group));
  return { ...plan, things: plan.things.filter((t) => !have.has(t.group)) };
}

/**
 * A fresh world on the baked town (missions add their own solids to it), at Mission 1's water level, with its posts
 * and the scenery's solids (the moored boats lying to `lie`), as the game builds it.
 */
export function realTown(waterLevel = WATER, lie: Lie = 'ebb'): World {
  const { grids, posts, scenery } = load();
  const w = new World({ grids, waterLevel, beyond: levelBeyond(grids), bounds: PLAY_BOUNDS, posts, tidal: tideReaches(realTideDistance()) });
  addSceneryLists(w, scenery, lie);
  // (passages) the Old Battery's rooms, as the game adds them once the bake has hollowed it.
  if (scenery.some((l) => l.kind === 'passages')) for (const r of passageRooms()) w.addRoom(r);
  return w;
}
