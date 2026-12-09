/**
 * The ground (m ODN) of the 4 m town grid in a box, as a JSON array of rows (south to north), for tools/grounds/slope.py.
 *   npx tsx tools/grounds/ground.ts e0 n0 e1 n1 step out.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeGridPlanes } from '../../src/sim/geo/pack';

const [e0, n0, e1, n1, step] = process.argv.slice(2, 7).map(Number) as [number, number, number, number, number];
const out = process.argv[7]!;
const man = JSON.parse(readFileSync('public/geo/manifest.json', 'utf8')) as { town: { file: string; scale: number; cell: number; nx: number; ny: number; e0: number; n0: number } };
const t = man.town;
let bytes = new Uint8Array(readFileSync('public/geo/' + t.file));
if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(gunzipSync(bytes));
const v = new Int16Array(decodeGridPlanes(bytes, t.nx, t.ny));
const at = (e: number, n: number) => {
  const i = Math.min(t.nx - 1, Math.max(0, Math.floor((e - t.e0) / t.cell)));
  const j = Math.min(t.ny - 1, Math.max(0, Math.floor((n - t.n0) / t.cell)));
  return v[j * t.nx + i]! * t.scale;
};
const rows: number[][] = [];
for (let n = n0; n <= n1; n += step) {
  const r: number[] = [];
  for (let e = e0; e <= e1; e += step) r.push(Math.round(at(e, n) * 10) / 10);
  rows.push(r);
}
writeFileSync(out, JSON.stringify({ e0, n0, step, rows }));
