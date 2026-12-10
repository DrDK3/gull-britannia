/**
 * The baked collision world: the height grids that src/gull/view/heightCapture.ts reads from the picture, captured
 * once at build time (tools/bake-collision.ts) and shipped as packed files in public/geo/, so every player gets the
 * same solid town without surveying it on their own graphics card.
 *
 * Files: `collision.json` (this manifest) and one `.i16z` file per grid: Int16 centimetres above Ordnance Datum,
 * packed as SailSim packs its grids (src/sim/geo/pack.ts) and gzipped. −32768 marks a cell where nothing is drawn.
 *
 * handoff: (footing) A grid may also have a `cover` file (Grid.cover, the bits as an Int16) and a `drop` file
 * (Grid.drop, Int16 centimetres: to the centimetre within a metre, to 10 cm within 10 m, to 50 cm beyond), each plain
 * little-endian Int16 gzipped (`detail`: DETAIL_PACKING; bits do not suit the gradient packing); and the manifest lists
 * the posts (World.posts) as [e, n, foot, top, radius] in metres. An older manifest without them still loads.
 */
import { GRID_PACKING, decodeGridPlanes, isGzip } from '../../sim/geo/pack';
import type { Grid, Post } from '../game/world';
import type { SceneryList } from '../game/scenery';

export const COLLISION_MANIFEST = 'collision.json';
export const COLLISION_NODATA = -32768;
export const COLLISION_SCALE = 0.01;
/** handoff: (footing) How the cover and drop planes are packed: plain little-endian Int16, gzipped. */
export const DETAIL_PACKING = 'i16le-gzip/1';

export interface CollisionManifest {
  version: 1;
  generated: string;
  /** Metres per unit. */
  scale: number;
  nodata: number;
  packing: string;
  grids: { file: string; e0: number; n0: number; cell: number; nx: number; ny: number; ss?: number; cover?: string; drop?: string; detail?: string }[];
  posts?: [number, number, number, number, number][];
  /** handoff: (solids) The scenery's solids the grids do not hold: parked cars, what lies afloat (src/gull/game/scenery.ts). */
  scenery?: SceneryList[];
}

/** The baked world: the grids and the posts, and the scenery's solids where the bake lists them. */
export interface Collision {
  grids: Grid[];
  posts: Post[];
  scenery?: SceneryList[];
}

/** A grid's heights as Int16 centimetres (what the files hold). */
export function gridToInt16(g: Grid): Int16Array {
  const out = new Int16Array(g.h.length);
  for (let k = 0; k < out.length; k++) {
    const v = g.h[k]!;
    out[k] = v === v ? Math.max(-32767, Math.min(32767, Math.round(v / COLLISION_SCALE))) : COLLISION_NODATA;
  }
  return out;
}

/** handoff: (footing) A grid's drops as Int16 centimetres, and its cover bits as Int16. */
export function dropToInt16(g: Grid): Int16Array | undefined {
  if (!g.drop) return undefined;
  const out = new Int16Array(g.drop.length);
  for (let k = 0; k < out.length; k++) {
    const d = Math.max(0, Math.min(32767, Math.round(g.drop[k]! / COLLISION_SCALE)));
    out[k] = d <= 100 ? d : d <= 1000 ? Math.round(d / 10) * 10 : Math.min(32750, Math.round(d / 50) * 50);
  }
  return out;
}
export function coverToInt16(g: Grid): Int16Array | undefined {
  return g.cover ? new Int16Array(g.cover.buffer.slice(g.cover.byteOffset, g.cover.byteOffset + g.cover.byteLength)) : undefined;
}

export function int16ToHeights(v: Int16Array, scale = COLLISION_SCALE, nodata = COLLISION_NODATA): Float32Array {
  const h = new Float32Array(v.length);
  for (let k = 0; k < h.length; k++) h[k] = v[k] === nodata ? NaN : v[k]! * scale;
  return h;
}

/** handoff: (footing) The posts as the manifest lists them. */
export function postsFromManifest(m: Pick<CollisionManifest, 'posts'>): Post[] {
  return (m.posts ?? []).map(([e, n, h0, h1, r]) => ({ e, n, h0, h1, r }));
}

/** Plain little-endian Int16 (the cover and drop planes), whatever the machine's own order. */
export function readInt16LE(bytes: Uint8Array): Int16Array {
  const n = bytes.length >> 1;
  const out = new Int16Array(n);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, n * 2);
  for (let k = 0; k < n; k++) out[k] = dv.getInt16(k * 2, true);
  return out;
}

async function gunzip(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  // A server that sent the file with Content-Encoding: gzip has already undone the gzip layer.
  if (!isGzip(bytes)) return bytes;
  if (typeof DecompressionStream === 'undefined') throw new Error('this browser cannot unpack the data (no DecompressionStream)');
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

/** Load the baked grids and posts. Throws if any part is missing or malformed (the caller falls back to surveying). */
export async function loadCollision(base: string): Promise<Collision> {
  const res = await fetch(base + COLLISION_MANIFEST);
  if (!res.ok) throw new Error(`${COLLISION_MANIFEST}: ${res.status}`);
  const m = (await res.json()) as CollisionManifest;
  if (m.version !== 1 || m.packing !== GRID_PACKING || !Array.isArray(m.grids) || !m.grids.length) throw new Error(`${COLLISION_MANIFEST}: not a version this build reads`);
  const plane = async (file: string, nx: number, ny: number, raw = false): Promise<Int16Array> => {
    const r = await fetch(base + file);
    if (!r.ok) throw new Error(`${file}: ${r.status}`);
    const bytes = await gunzip(new Uint8Array(await r.arrayBuffer()));
    const v = raw ? readInt16LE(bytes) : new Int16Array(decodeGridPlanes(bytes, nx, ny));
    if (v.length !== nx * ny) throw new Error(`${file}: ${v.length} cells, expected ${nx * ny}`);
    return v;
  };
  const grids = await Promise.all(
    m.grids.map(async (g) => {
      const raw = g.detail === DETAIL_PACKING;
      if ((g.cover || g.drop) && !raw) throw new Error(`${g.file}: cover and drop packed as ${g.detail ?? '?'}, not a packing this build reads`);
      const [h, cover, drop] = await Promise.all([plane(g.file, g.nx, g.ny), g.cover ? plane(g.cover, g.nx, g.ny, true) : undefined, g.drop ? plane(g.drop, g.nx, g.ny, true) : undefined]);
      const grid: Grid = { e0: g.e0, n0: g.n0, cell: g.cell, nx: g.nx, ny: g.ny, h: int16ToHeights(h, m.scale, m.nodata) };
      if (cover && drop) {
        grid.ss = g.ss ?? 4;
        grid.cover = new Uint16Array(cover.buffer, cover.byteOffset, cover.length);
        grid.drop = int16ToHeights(drop, m.scale, m.nodata);
      }
      return grid;
    }),
  );
  return { grids, posts: postsFromManifest(m), scenery: Array.isArray(m.scenery) ? m.scenery : undefined };
}
