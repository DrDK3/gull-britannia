/**
 * Where a bake changed the collision grids: compares public/geo/collision-* with the copies at a git ref and lists
 * the changed cells by 20 m square, most changed first.
 *
 *   npm run bake:diff            against HEAD (run it after a bake, before committing)
 *   npm run bake:diff -- main    against another ref
 *
 * Expect changes only where the scenery was worked on. Changes scattered across the town mean something renumbered
 * or reseeded the houses (CLAUDE.md, "A building's look is seeded by its number").
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { decodeGridPlanes } from '../src/sim/geo/pack';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ref = process.argv[2] ?? 'HEAD';
const SQUARE = 20;
/** Smaller differences than this (m) are rounding. */
const EPS = 0.05;

interface GridMeta { file: string; nx: number; ny: number; e0: number; n0: number; cell: number }
interface Meta { grids: GridMeta[]; nodata: number; scale: number }

function heights(bytes: Uint8Array, g: GridMeta, m: Meta): Float32Array {
  const raw = bytes[0] === 0x1f && bytes[1] === 0x8b ? new Uint8Array(gunzipSync(bytes)) : bytes;
  const v = new Int16Array(decodeGridPlanes(raw, g.nx, g.ny));
  const h = new Float32Array(v.length);
  for (let k = 0; k < h.length; k++) h[k] = v[k] === m.nodata ? NaN : v[k]! * m.scale;
  return h;
}

const now = (name: string) => new Uint8Array(readFileSync(resolve(root, 'public/geo', name)));
const then = (name: string) => new Uint8Array(execFileSync('git', ['show', `${ref}:public/geo/${name}`], { cwd: root, maxBuffer: 1 << 28 }));

const metaNow = JSON.parse(new TextDecoder().decode(now('collision.json'))) as Meta;
const metaThen = JSON.parse(new TextDecoder().decode(then('collision.json'))) as Meta;
let total = 0;
for (const g of metaNow.grids) {
  const old = metaThen.grids.find((x) => x.file === g.file);
  if (!old || old.nx !== g.nx || old.ny !== g.ny || old.e0 !== g.e0 || old.n0 !== g.n0 || old.cell !== g.cell) {
    console.log(`${g.file}: the grid's frame changed since ${ref}; nothing to compare cell by cell`);
    continue;
  }
  const a = heights(then(g.file), old, metaThen);
  const b = heights(now(g.file), g, metaNow);
  const squares = new Map<string, { cells: number; up: number; down: number }>();
  let changed = 0;
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const d = b[j * g.nx + i]! - a[j * g.nx + i]!;
      if (!(Math.abs(d) > EPS)) continue;
      changed++;
      const key = `${Math.floor((g.e0 + i * g.cell) / SQUARE) * SQUARE}, ${Math.floor((g.n0 + j * g.cell) / SQUARE) * SQUARE}`;
      const o = squares.get(key) ?? { cells: 0, up: 0, down: 0 };
      o.cells++;
      o.up = Math.max(o.up, d);
      o.down = Math.min(o.down, d);
      squares.set(key, o);
    }
  }
  total += changed;
  console.log(`${g.file}: ${changed} cells of ${g.cell} m changed since ${ref}, in ${squares.size} squares of ${SQUARE} m`);
  for (const [k, o] of [...squares].sort((x, y) => y[1].cells - x[1].cells).slice(0, 40)) {
    console.log(`  (${k})  ${o.cells} cells, up ${o.up.toFixed(2)} m, down ${o.down.toFixed(2)} m`);
  }
}
console.log(total ? `${total} cells changed in all.` : 'No cell changed.');
