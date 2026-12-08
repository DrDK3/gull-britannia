// Try a Ready gate view for a file without a browser: where the gull and the subject fall on a 16:9 screen, and
// whether the camera can see them.
//   npx tsx tools/camera/gate.ts <m1..m6> <toward e> <toward n> <dist> <up> <pitchDeg> [side] [subject e,n,h ...]
// With only the file, it reports the file's own gateView against its subjects in tests/gull/camera.test.ts terms.
import { realTown } from '../../tests/gull/realtown';
import { createMission } from '../../src/gull/game/operations';
import { gateCamera } from '../../src/gull/view/chaseCam';
import { buried, inFrame, onScreen, seen } from '../../tests/gull/cameraFrame';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER } from '../../src/gull/game/m6';
import type { GateView } from '../../src/gull/game/mission';

const WATER: Record<string, number | undefined> = { m3: M3_WATER, m4: M4_WATER, m5: M5_WATER, m6: M6_WATER };
const [id = 'm1', ...rest] = process.argv.slice(2);
const wl = WATER[id];
const m = createMission(id, wl !== undefined ? realTown(wl) : realTown(), 1);
const w = m.world;
const nums = rest.filter((x) => !x.includes(',')).map(Number);
const v: GateView | undefined = nums.length >= 6 ? { toward: { e: nums[0]!, n: nums[1]! }, dist: nums[2]!, up: nums[3]!, pitchDeg: nums[4]!, side: nums[5] } : nums.length === 5 ? { toward: { e: nums[0]!, n: nums[1]! }, dist: nums[2]!, up: nums[3]!, pitchDeg: nums[4]! } : m.gateView;
if (!v) throw new Error('no view');
const subjects = rest.filter((x) => x.includes(',')).map((x) => {
  const [e, n, h] = x.split(',').map(Number);
  return { e: e!, n: n!, h: h! };
});
const LENS = Number(process.env.FOV ?? v.fov ?? 70);
const g = m.gull.pos;
const cam = gateCamera(g, v);
const r = (x: number) => Math.round(x * 100) / 100;
const target = { e: g.e, n: g.n, h: g.h + 0.1 };
const sg = onScreen(cam.eye, cam.dir, target, LENS);
console.log(`${id} view ${JSON.stringify(v)}`);
console.log(`eye (${r(cam.eye.e)}, ${r(cam.eye.n)}, ${r(cam.eye.h)}) top ${r(w.cellTop(cam.eye.e, cam.eye.n))} buried ${buried(w, cam.eye, 0.3)}`);
console.log(`gull screen (${r(sg.x)}, ${r(sg.y)}) inFrame ${inFrame(sg)} seen ${seen(w, cam.eye, target, 0.3)}`);
for (const s of subjects) {
  const ss = onScreen(cam.eye, cam.dir, s, LENS);
  console.log(`subject (${s.e}, ${s.n}, ${s.h}) screen (${r(ss.x)}, ${r(ss.y)}) inFrame ${inFrame(ss)} seen ${seen(w, cam.eye, s)} dist ${r(ss.ahead)}`);
}
// The first thing in the way of each subject.
for (const s of subjects) {
  const a = cam.eye;
  const d = Math.hypot(s.e - a.e, s.n - a.n, s.h - a.h);
  for (let i = 1; i < d / 0.2; i++) {
    const t = (i * 0.2) / d;
    const p = { e: a.e + (s.e - a.e) * t, n: a.n + (s.n - a.n) * t, h: a.h + (s.h - a.h) * t };
    if ((1 - t) * d > 0.5 && buried(w, p)) {
      console.log(`  blocked at (${r(p.e)}, ${r(p.n)}, ${r(p.h)}) top ${r(w.cellTop(p.e, p.n))} ${r(t * d)} m from the eye`);
      break;
    }
  }
}
// `SEARCH=1`: every view about the given one (dist, up, side), pitched to put the gull and the subjects in frame,
// that sees every subject; the gull nearest first.
if (process.env.SEARCH) {
  const found: { v: GateView; gy: number; sy: number; score: number }[] = [];
  for (const dist of [4, 5, 6, 7, 8, 10, 12]) {
    for (const up of [1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 10, 12]) {
      for (const side of [-4, -2, 0, 2, 4]) {
        // The pitch that centres the gull and the first subject between them.
        const flat = gateCamera(g, { ...v, dist, up, side, pitchDeg: 0 });
        const down = (p: { e: number; n: number; h: number }) => (Math.atan2(flat.eye.h - p.h, Math.hypot(p.e - flat.eye.e, p.n - flat.eye.n)) * 180) / Math.PI;
        const pitchDeg = Math.round((down(target) + down(subjects[0]!)) / 2);
        const vv = { ...v, dist, up, side, pitchDeg };
        const c = gateCamera(g, vv);
        if (buried(w, c.eye, 0.5)) continue;
        const s0 = onScreen(c.eye, c.dir, target, LENS);
        if (!inFrame(s0, 0.15) || !seen(w, c.eye, target, 0.3)) continue;
        if (!subjects.every((s) => inFrame(onScreen(c.eye, c.dir, s, LENS), 0.05) && seen(w, c.eye, s))) continue;
        const sy = onScreen(c.eye, c.dir, subjects[0]!, LENS).y;
        found.push({ v: vv, gy: s0.y, sy, score: Math.hypot(dist, up) });
      }
    }
  }
  found.sort((a, b) => a.score - b.score);
  for (const f of found.slice(0, 12)) console.log(`found ${JSON.stringify(f.v)} gull y ${r(f.gy)} subject y ${r(f.sy)}`);
  if (!found.length) console.log('found nothing');
}
