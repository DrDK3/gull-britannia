/**
 * The baked town's tops round a point, as a table (agent landmarks2): what a station stands on.
 *   npx tsx tools/landmarks2/grid.ts <e> <n> <radius m> <step m>
 */
import { realTown } from '../../tests/gull/realtown';

const w = realTown();
const [e, n, r, st] = process.argv.slice(2).map(Number) as [number, number, number, number];
console.log('   n \\ e', Array.from({ length: Math.round((2 * r) / st) + 1 }, (_, i) => (e - r + i * st).toFixed(1).padStart(6)).join(''));
for (let dn = r; dn >= -r - 1e-6; dn -= st) {
  let row = '';
  for (let de = -r; de <= r + 1e-6; de += st) row += w.cellTop(e + de, n + dn).toFixed(1).padStart(6);
  console.log((n + dn).toFixed(1).padStart(8), row);
}
