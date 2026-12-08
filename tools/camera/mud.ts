// Which way from File 3's nest shows the most of the low tide: ground uncovered by the tide (between low water and
// File 1's water level) that an eye `up` metres over the nest can see, counted by compass bearing (10° bins).
//   npx tsx tools/camera/mud.ts [up]
import { realTown } from '../../tests/gull/realtown';
import { M3_WATER } from '../../src/gull/game/m3';
import { createMission } from '../../src/gull/game/operations';
import { seen } from '../../tests/gull/cameraFrame';
import { WATER } from '../../tests/gull/m1world';

const up = Number(process.argv[2] ?? 3);
const m = createMission('m3', realTown(M3_WATER), 1);
const w = m.world;
const g = m.gull.pos;
const eye = { e: g.e, n: g.n, h: g.h + 0.3 + up };
const bins = new Map<number, { n: number; near: number }>();
for (let de = -260; de <= 260; de += 4) {
  for (let dn = -260; dn <= 260; dn += 4) {
    const e = g.e + de;
    const n = g.n + dn;
    const top = w.cellTop(e, n);
    if (!(top > M3_WATER + 0.05 && top < WATER - 0.2)) continue;
    const p = { e, n, h: top + 0.1 };
    if (!seen(w, eye, p, 0.3)) continue;
    const b = Math.round(((Math.atan2(de, dn) * 180) / Math.PI + 360) % 360 / 10) * 10;
    if (process.env.LIST) console.log(`  ${e} ${n} ${top.toFixed(1)}`);
    const x = bins.get(b) ?? { n: 0, near: 1e9 };
    x.n++;
    x.near = Math.min(x.near, Math.hypot(de, dn));
    bins.set(b, x);
  }
}
for (const [b, x] of [...bins].sort((a, c) => a[0] - c[0])) console.log(`${String(b).padStart(3)}°  ${String(x.n).padStart(4)} cells seen, nearest ${x.near.toFixed(0)} m`);
