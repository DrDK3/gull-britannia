// Each file's spawn and starting look, and the ground round the Boat Float (for the gate views):
//   npx tsx tools/frontdoor/spawns.ts
import { realTown } from '../../tests/gull/realtown';
import { createMission } from '../../src/gull/game/operations';
import { M3_WATER } from '../../src/gull/game/m3';

for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']) {
  const m = createMission(id, id === 'm3' ? realTown(M3_WATER) : realTown(), 1);
  const g = m.gull;
  console.log(id, Math.round(g.pos.e), Math.round(g.pos.n), g.pos.h.toFixed(1), 'yaw', ((g.yaw * 180) / Math.PI).toFixed(0), 'pitch', g.pitch.toFixed(2), 'water', m.world.waterLevel.toFixed(2));
  if (id === 'm3') {
    const w = m.world;
    for (let n = 370; n <= 430; n += 10) {
      const row: string[] = [];
      for (let e = -350; e <= -280; e += 10) row.push(w.cellTop(e, n).toFixed(1).padStart(5));
      console.log(`  n ${n}: ${row.join(' ')}`);
    }
  }
}
