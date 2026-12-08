// Where each file opens, and what is around it: the gull, the Ready gate's view, perches, people and props.
//   npx tsx tools/camera/dump.ts [m1,m2,...]
import { realTown } from '../../tests/gull/realtown';
import { createMission } from '../../src/gull/game/operations';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER } from '../../src/gull/game/m6';

const WATER: Record<string, number | undefined> = { m3: M3_WATER, m4: M4_WATER, m5: M5_WATER, m6: M6_WATER };
const r = (x: number) => Math.round(x * 10) / 10;
type P = { e: number; n: number; h?: number };
const p = (v: P | undefined) => (v ? `(${r(v.e)}, ${r(v.n)}, ${r(v.h ?? 0)})` : '-');
/* eslint-disable @typescript-eslint/no-explicit-any -- a diagnostic dump of whatever each mission holds */
for (const id of (process.argv[2] ?? 'm1,m2,m3,m4,m5,m6').split(',')) {
  const wl = WATER[id];
  const m: any = createMission(id, wl !== undefined ? realTown(wl) : realTown(), 1);
  console.log(`== ${id} wl=${r(m.world.waterLevel)} gull ${p(m.gull.pos)} yaw ${r((m.gull.yaw * 180) / Math.PI)} gate ${JSON.stringify(m.gateView)}`);
  for (const q of m.perches) console.log(`  perch ${q.id} ${p(q.pos)} ${q.look ? 'look ' + p(q.look) : ''} ${q.name} :: ${q.hint}`);
  for (const g of m.guards) console.log(`  guard ${g.id} ${p(g.pos)}`);
  for (const g of m.npcs ?? []) console.log(`  npc ${g.id} ${p(g.pos)}`);
  for (const g of m.props ?? []) console.log(`  prop ${g.id} ${g.kind} ${p(g.pos)}`);
  for (const g of m.items ?? []) console.log(`  item ${g.id} ${p(g.pos)}`);
  console.log(`  target ${p(m.currentTarget?.())}`);
}
