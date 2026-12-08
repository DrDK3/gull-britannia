// The height grid around a point, as text: npx tsx tools/camera/grid.ts <e> <n> [half-width m] [step m]
import { realTown } from '../../tests/gull/realtown';

const [e, n, half = 4, step = 0.5] = process.argv.slice(2).map(Number) as number[];
const w = realTown();
for (let dn = half; dn >= -half - 1e-9; dn -= step) {
  const row: string[] = [];
  for (let de = -half; de <= half + 1e-9; de += step) row.push(w.cellTop(e! + de, n! + dn).toFixed(1).padStart(5));
  console.log((n! + dn).toFixed(1).padStart(7), row.join(''));
}
