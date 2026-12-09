// Where File 2 can start in sight of the parade (agent parade2): for candidate roofs, the roof's top, a clear line from
// the gull's eye to Voronova's head (to scout her), to the stand and to the column, and a search for a gate view.
//   npx tsx tools/parade2/spawn.ts [e,n ...]
import { realTown } from '../../tests/gull/realtown';
import { Mission2, M2, paradeE } from '../../src/gull/game/m2';
import { gateCamera } from '../../src/gull/view/chaseCam';
import { buried, inFrame, onScreen, seen } from '../../tests/gull/cameraFrame';
import type { GateView } from '../../src/gull/game/mission';
import { v3 } from '../../src/gull/game/world';

const w = realTown();
const m = new Mission2(w, 1).init();
const cands = process.argv.slice(2).map((x) => x.split(',').map(Number) as [number, number]);
if (!cands.length) cands.push([M2.stationRoof.e, M2.stationRoof.n]);
const head = m.voronova.headPosition();
const stand = v3(M2.stand.e, M2.stand.n, m.deckTop + 1.6);
const col = [300, 316].map((n) => v3(paradeE(n), n, w.groundAt(paradeE(n), n) + 1.6));
for (const [e, n] of cands) {
  const top = w.cellTop(e, n);
  const eye = v3(e, n, top + 0.45);
  console.log(`(${e}, ${n}) top ${top.toFixed(2)} ground ${w.groundAt(e, n).toFixed(2)} voronova ${w.lineOfSight(eye, head)} d ${Math.hypot(head.e - e, head.n - n).toFixed(1)} stand ${w.lineOfSight(eye, stand)} column ${col.map((c) => w.lineOfSight(eye, c)).join(',')}`);
  const g = v3(e, n, top + 0.35);
  const target = v3(g.e, g.n, g.h + 0.1);
  const subjects = [stand, ...col];
  const found: { v: GateView; gy: number; gx: number; sy: string; score: number }[] = [];
  for (const fov of [70, 60, 50])
    for (const dist of [3, 4, 5, 6, 8])
      for (const up of [1, 1.5, 2, 3, 4, 5, 6])
        for (const side of [-2, -1, 0, 1, 2])
          for (const pitchDeg of [4, 6, 8, 10, 12, 14, 16, 18]) {
            const v: GateView = { toward: { e: -282, n: 306 }, dist, up, side, pitchDeg, ...(fov !== 70 ? { fov } : {}) };
            const c = gateCamera(g, v);
            if (buried(w, c.eye, 0.5)) continue;
            const sg = onScreen(c.eye, c.dir, target, fov);
            const underCard = (p: { x: number; y: number }) => Math.abs(p.x) < 0.56 && p.y > -0.08;
            if (!inFrame(sg, 0.15) || underCard(sg) || !seen(w, c.eye, target, 0.3)) continue;
            const ss = subjects.map((s) => onScreen(c.eye, c.dir, s, fov));
            if (!ss.every((s, i) => inFrame(s, 0.05) && !underCard(s) && seen(w, c.eye, subjects[i]!))) continue;
            found.push({ v, gx: sg.x, gy: sg.y, sy: ss.map((s) => `${s.x.toFixed(2)},${s.y.toFixed(2)}`).join(' '), score: up + dist + (fov === 70 ? 0 : 1) });
          }
  found.sort((a, b) => a.score - b.score);
  for (const f of found.slice(0, 12)) console.log('  ', JSON.stringify(f.v), 'gull', f.gx.toFixed(2), f.gy.toFixed(2), 'subjects', f.sy);
  if (!found.length) console.log('   no gate view');
}
