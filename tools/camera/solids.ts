// The solids of a file near a point: npx tsx tools/camera/solids.ts <m1..m6> <e> <n> [r]
import { realTown } from '../../tests/gull/realtown';
import { createMission } from '../../src/gull/game/operations';

const [id = 'm2', e = '-280', n = '306', r = '8'] = process.argv.slice(2);
const m = createMission(id, realTown(), 1);
for (const s of m.world.solids) {
  if (Math.hypot(s.e - Number(e), s.n - Number(n)) > Number(r)) continue;
  console.log(JSON.stringify(s));
}
console.log((m as unknown as { deckTop: number }).deckTop);
