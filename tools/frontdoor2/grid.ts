// Print the drawn tops (m above the water) around a point on the real town, a number a cell (~ water, @ the point):
//   npx tsx tools/frontdoor2/grid.ts <m1..m6> <e> <n> [half-width m] [step m]
import { realTown } from '../../tests/gull/realtown';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';

const WATER: Record<string, number | undefined> = { m3: M3_WATER, m4: M4_WATER };
const [id = 'm1', se, sn, sr = '20', ss = '1'] = process.argv.slice(2);
const wl = WATER[id];
const w = wl !== undefined ? realTown(wl) : realTown();
const e0 = +se!;
const n0 = +sn!;
const r = +sr;
const s = +ss;
console.log('water', w.waterLevel.toFixed(2));
let head = '      ';
for (let e = e0 - r; e <= e0 + r; e += s) head += (Math.round(e) % 10 === 0 ? String(Math.round(e) % 1000) : '').padStart(3).slice(-3);
console.log(head);
for (let n = n0 + r; n >= n0 - r; n -= s) {
  let row = `${n.toFixed(0).padStart(5)} `;
  for (let e = e0 - r; e <= e0 + r; e += s) {
    const h = w.drawnTop(e, n) - w.waterLevel;
    row += Math.abs(e - e0) < s / 2 && Math.abs(n - n0) < s / 2 ? '  @' : h < 0.3 ? '  ~' : String(Math.round(h)).padStart(3);
  }
  console.log(row);
}
