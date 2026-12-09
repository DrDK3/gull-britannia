/**
 * The baked harbour or town grid round a point, then (a git ref) and now, cell by cell: where a bake changed what a
 * scripted flight meets. Usage: npx tsx tools/grounds/area-diff.ts <e> <n> [radius m = 20] [ref = HEAD]
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { decodeGridPlanes } from '../../src/sim/geo/pack';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [e, n] = [Number(process.argv[2]), Number(process.argv[3])];
const r = Number(process.argv[4] ?? 20);
const ref = process.argv[5] ?? 'HEAD';

interface GridMeta { file: string; nx: number; ny: number; e0: number; n0: number; cell: number }
interface Meta { grids: GridMeta[]; nodata: number; scale: number }
const now = (name: string) => new Uint8Array(readFileSync(resolve(root, 'public/geo', name)));
const then = (name: string) => new Uint8Array(execFileSync('git', ['show', `${ref}:public/geo/${name}`], { cwd: root, maxBuffer: 1 << 28 }));
function heights(bytes: Uint8Array, g: GridMeta, m: Meta): Float32Array {
  const raw = bytes[0] === 0x1f && bytes[1] === 0x8b ? new Uint8Array(gunzipSync(bytes)) : bytes;
  const v = new Int16Array(decodeGridPlanes(raw, g.nx, g.ny));
  return Float32Array.from(v, (x) => (x === m.nodata ? NaN : x * m.scale));
}
const meta = JSON.parse(new TextDecoder().decode(now('collision.json'))) as Meta;
const metaThen = JSON.parse(new TextDecoder().decode(then('collision.json'))) as Meta;
for (const g of meta.grids) {
  const i0 = Math.floor((e - r - g.e0) / g.cell);
  const j0 = Math.floor((n - r - g.n0) / g.cell);
  if (i0 < 0 || j0 < 0 || i0 >= g.nx || j0 >= g.ny) continue;
  const a = heights(then(g.file), metaThen.grids.find((x) => x.file === g.file)!, metaThen);
  const b = heights(now(g.file), g, meta);
  const step = Math.max(1, Math.round(2 / g.cell));
  console.log(`${g.file} round (${e}, ${n}), north up, each cell "then/now" in m, every ${step * g.cell} m`);
  for (let j = Math.floor((n + r - g.n0) / g.cell); j >= j0; j -= step) {
    const row: string[] = [];
    for (let i = i0; i <= Math.floor((e + r - g.e0) / g.cell); i += step) {
      const k = j * g.nx + i;
      const d = b[k]! - a[k]!;
      row.push(Math.abs(d) > 0.05 ? `${a[k]!.toFixed(0)}/${b[k]!.toFixed(0)}` : `${b[k]!.toFixed(0)}`);
    }
    console.log(`${(g.n0 + j * g.cell).toFixed(0).padStart(5)} ${row.map((s) => s.padStart(5)).join(' ')}`);
  }
}
