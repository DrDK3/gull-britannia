// Whether File 2 can start on a roof in sight of the parade (agent parade2): put the gull there, let the file run with
// no input for 60 s, and report whether anyone saw it, and the guards' states.
//   npx tsx tools/parade2/startcheck.ts e,n [e,n ...]
import { realTown } from '../../tests/gull/realtown';
import { Mission2 } from '../../src/gull/game/m2';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { v3 } from '../../src/gull/game/world';

const w = realTown();
for (const arg of process.argv.slice(2)) {
  const [e, n] = arg.split(',').map(Number) as [number, number];
  const m = new Mission2(w, 11).init();
  m.start();
  m.gull.spawn(v3(e, n, w.cellTop(e, n) + 0.35), Math.atan2(-280.3 - e, 306 - n));
  let worst = '';
  for (let i = 0; i < 60 * 60; i++) {
    m.step(1 / 60, NO_CONTROLS, false);
    for (const g of m.guards) if (String(g.state) !== 'Patrol' && !worst.includes(g.id)) worst += ` ${g.id}:${g.state}@${(i / 60).toFixed(1)}`;
  }
  const near = m.guards.map((g) => `${g.id} ${Math.hypot(g.pos.e - e, g.pos.n - n).toFixed(0)}m`).join(', ');
  console.log(`(${e}, ${n}) top ${w.cellTop(e, n).toFixed(2)}: spotted ${m.stats.spotted}; states${worst || ' none'}; ${near}`);
}
