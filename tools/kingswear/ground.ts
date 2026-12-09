/**
 * The ground (m ODN) of the 4 m town grid at points: npx tsx tools/kingswear/ground.ts e,n [e,n ...]
 * (run from the repository root).
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeGridPlanes } from '../../src/sim/geo/pack';

const man = JSON.parse(readFileSync('public/geo/manifest.json', 'utf8')) as { town: { file: string; scale: number; cell: number; nx: number; ny: number; e0: number; n0: number } };
const t = man.town;
let bytes = new Uint8Array(readFileSync('public/geo/' + t.file));
if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(gunzipSync(bytes));
const v = new Int16Array(decodeGridPlanes(bytes, t.nx, t.ny));
const at = (e: number, n: number) => v[Math.floor((n - t.n0) / t.cell) * t.nx + Math.floor((e - t.e0) / t.cell)]! * t.scale;
for (const a of process.argv.slice(2)) {
  const [e, n] = a.split(',').map(Number) as [number, number];
  console.log(a, at(e, n).toFixed(2));
}
