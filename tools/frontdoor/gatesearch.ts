// Search a file's Ready gate view with this round's rules (review 1210): the gull in the middle band of the screen,
// clear of the first second's plates at the foot (the prompt and the radio) and of the Ready slip at the top; every
// subject in the picture, in plain view and clear of the slip. Prints the best views, nearest subject first.
//   npx tsx tools/frontdoor/gatesearch.ts <m1..m6> <toward e> <toward n> <subject e,n,h> [subject …]
// LOW=1: a gate that is not held into the first second, so the gull may stand lower (y −0.85 … −0.3).
import { realTown } from '../../tests/gull/realtown';
import { createMission } from '../../src/gull/game/operations';
import { gateCamera } from '../../src/gull/view/chaseCam';
import { buried, inFrame, onScreen, seen } from '../../tests/gull/cameraFrame';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER } from '../../src/gull/game/m6';
import type { GateView } from '../../src/gull/game/mission';
import { GULL_BAND, underSlip } from '../../tests/gull/cameraFrame';

const WATER: Record<string, number | undefined> = { m3: M3_WATER, m4: M4_WATER, m5: M5_WATER, m6: M6_WATER };
const [id = 'm3', te, tn, ...rest] = process.argv.slice(2);
const wl = WATER[id];
const m = createMission(id, wl !== undefined ? realTown(wl) : realTown(), 1);
const w = m.world;
// A subject's height of "top" stands it 1.5 m over whatever is there (a roof, a quay, the water).
const subjects = rest.map((x) => {
  const [e, n, h] = x.split(',');
  const at = { e: +e!, n: +n! };
  return { ...at, h: h === 'top' ? Math.max(m.world.cellTop(at.e, at.n), m.world.waterLevel) + 1.5 : +h! };
});
const g = m.gull.pos;
const target = { e: g.e, n: g.n, h: g.h + 0.1 };
// CLEAR=<m>: the line to each subject must pass that far over the grid (the drawn houses stand a little proud of it:
// File 3's first search found a gate whose mud was behind a house in the picture).
const CLEAR = Number(process.env.CLEAR ?? 0);
const clearOf = (a: typeof target, b: typeof target) => {
  const d = Math.hypot(b.e - a.e, b.n - a.n, b.h - a.h);
  for (let i = 1; i < Math.ceil(d / 0.5); i++) {
    const t = (i * 0.5) / d;
    if ((1 - t) * d < 6) break;
    const p = { e: a.e + (b.e - a.e) * t, n: a.n + (b.n - a.n) * t, h: a.h + (b.h - a.h) * t };
    if (buried(w, p, CLEAR)) return false;
  }
  return true;
};
const UPS = process.env.HIGH ? [6, 8, 10, 12, 14, 16, 18, 20] : [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10];
const r = (x: number) => Math.round(x * 100) / 100;
const band: [number, number] = process.env.LOW ? [-0.85, -0.3] : GULL_BAND;
const found: { v: GateView; gx: number; gy: number; sy: number; d: number }[] = [];
for (const fov of [70, 60, 50, 42]) {
  for (const dist of [2.5, 3, 4, 5, 6, 8, 10, 12]) {
    for (const up of UPS) {
      for (const side of [-4, -3, -2, -1.5, -1, 0, 1, 1.5, 2, 3, 4]) {
        for (const pitchDeg of [-4, -2, 0, 2, 4, 6, 8, 10, 12, 15, 18, 22, 26]) {
          const v: GateView = { toward: { e: +te!, n: +tn! }, dist, up, side, pitchDeg, ...(fov !== 70 ? { fov } : {}) };
          const c = gateCamera(g, v);
          if (buried(w, c.eye, 0.5)) continue;
          const sg = onScreen(c.eye, c.dir, target, fov);
          if (!inFrame(sg, 0.15) || sg.y < band[0] || sg.y > band[1] || Math.abs(sg.x) > 0.7 || !seen(w, c.eye, target, 0.3)) continue;
          const ss = subjects.map((s) => onScreen(c.eye, c.dir, s, fov));
          if (!ss.every((s, i) => inFrame(s, 0.05) && !underSlip(s) && seen(w, c.eye, subjects[i]!) && (!CLEAR || clearOf(c.eye, subjects[i]!)))) continue;
          found.push({ v, gx: sg.x, gy: sg.y, sy: ss[0]!.y, d: ss[0]!.ahead * Math.tan((fov * Math.PI) / 360) });
        }
      }
    }
  }
}
// The subject drawn largest first (its distance times the lens's half-height), then the camera nearest the gull.
found.sort((a, b) => a.d - b.d || Math.hypot(a.v.dist, a.v.up) - Math.hypot(b.v.dist, b.v.up));
for (const f of found.slice(0, Number(process.env.N ?? 12))) console.log(`${JSON.stringify(f.v)} gull (${r(f.gx)}, ${r(f.gy)}) subject y ${r(f.sy)} size ${r(f.d)}`);
if (!found.length) console.log('found nothing');
