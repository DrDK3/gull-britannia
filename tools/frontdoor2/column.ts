// What the grid holds at a few points: the cell's top (the camera's probe), what is drawn there, and the foot:
//   npx tsx tools/frontdoor2/column.ts <e,n> …
import { realTown } from '../../tests/gull/realtown';

const w = realTown();
for (const a of process.argv.slice(2)) {
  const [e, n] = a.split(',').map(Number) as [number, number];
  console.log(a, { cellTop: +w.cellTop(e, n).toFixed(2), drawnTop: +w.drawnTop(e, n).toFixed(2), footAt: +w.footAt(e, n).toFixed(2) });
}
