// Search for File 2's first sight from the church (agent parade2): a gate view with the gull in front and the parade
// beyond it (the stand, the column, the band), every subject in plain view and below the Ready card.
//   npx tsx tools/parade2/gate.ts
import { realTown } from '../../tests/gull/realtown';
import { createMission } from '../../src/gull/game/operations';
import { gateCamera } from '../../src/gull/view/chaseCam';
import { buried, inFrame, onScreen, seen } from '../../tests/gull/cameraFrame';
import type { GateView } from '../../src/gull/game/mission';
import { M2, paradeE } from '../../src/gull/game/m2';

const m = createMission('m2', realTown(), 1);
const w = m.world;
const g = m.gull.pos;
const gnd = (e: number, n: number) => w.groundAt(e, n);
const subjects = [
  { e: M2.stand.e, n: M2.stand.n, h: gnd(M2.stand.e, M2.stand.n) + 3.2 },
  { e: paradeE(300), n: 300, h: gnd(paradeE(300), 300) + 1.6 },
  { e: paradeE(316), n: 316, h: gnd(paradeE(316), 316) + 1.6 },
];
const target = { e: g.e, n: g.n, h: g.h + 0.1 };
console.log('gull', g, 'subjects', subjects);
const found: { v: GateView; gy: number; gx: number; sy: number[]; score: number }[] = [];
const towards = [
  { e: -280, n: 306 },
  { e: -285, n: 312 },
  { e: -290, n: 300 },
];
for (const toward of towards)
  for (const fov of [70, 60, 50, 45])
    for (const dist of [3, 4, 6, 8, 10, 14, 18])
      for (const up of [2, 4, 6, 8, 10, 12, 15, 18, 22, 26, 30])
        for (const side of [-4, -2, 0, 2, 4]) {
          const flat = gateCamera(g, { toward, dist, up, side, pitchDeg: 0 });
          const s0 = subjects[0]!;
          const down = (Math.atan2(flat.eye.h - s0.h, Math.hypot(s0.e - flat.eye.e, s0.n - flat.eye.n)) * 180) / Math.PI;
          for (const lift of [0.1, 0.25, 0.4]) {
            const pitchDeg = Math.round((down - (Math.atan(lift * Math.tan((fov * Math.PI) / 360)) * 180) / Math.PI) * 2) / 2;
            const v: GateView = { toward, dist, up, side, pitchDeg, ...(fov !== 70 ? { fov } : {}) };
            const c = gateCamera(g, v);
            if (buried(w, c.eye, 0.5)) continue;
            const sg = onScreen(c.eye, c.dir, target, fov);
            if (!inFrame(sg, 0.15) || !seen(w, c.eye, target, 0.3)) continue;
            const ss = subjects.map((s) => onScreen(c.eye, c.dir, s, fov));
            const underCard = (p: { x: number; y: number }) => Math.abs(p.x) < 0.56 && p.y > -0.08;
            if (underCard(sg)) continue;
            if (!ss.every((s, i) => inFrame(s, 0.05) && !underCard(s) && seen(w, c.eye, subjects[i]!))) continue;
            found.push({ v, gx: sg.x, gy: sg.y, sy: ss.map((s) => +s.y.toFixed(2)), score: up + dist * 0.5 + (fov === 70 ? 0 : 2) });
          }
        }
found.sort((a, b) => a.score - b.score);
for (const f of found.slice(0, Number(process.env.N ?? 25))) console.log(JSON.stringify(f.v), 'gull', f.gx.toFixed(2), f.gy.toFixed(2), 'subjects y', f.sy.join(' '));
if (!found.length) console.log('found nothing');
