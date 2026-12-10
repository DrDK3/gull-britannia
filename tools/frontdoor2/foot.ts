// What a gull stands on around a point (World.footAt, m ODN), in half-metre steps:
//   npx tsx tools/frontdoor2/foot.ts <m1..m6> <e> <n> [half-width m]
import { realTown } from '../../tests/gull/realtown';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';

const WATER: Record<string, number | undefined> = { m3: M3_WATER, m4: M4_WATER };
const [id = 'm1', se, sn, sr = '2'] = process.argv.slice(2);
const wl = WATER[id];
const w = wl !== undefined ? realTown(wl) : realTown();
const e0 = +se!;
const n0 = +sn!;
const r = +sr;
console.log('      ' + Array.from({ length: 4 * r + 1 }, (_, i) => (e0 - r + i * 0.5).toFixed(1).padStart(6)).join(''));
for (let n = n0 + r; n >= n0 - r - 1e-9; n -= 0.5) {
  const row: string[] = [];
  for (let e = e0 - r; e <= e0 + r + 1e-9; e += 0.5) row.push(w.footAt(e, n).toFixed(1).padStart(6));
  console.log(n.toFixed(1).padStart(6) + row.join(''));
}
