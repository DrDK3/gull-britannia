// Weigh a file's Ready gate view on the real town, without a renderer (review 3, T-1):
//   npx tsx tools/frontdoor2/gate.ts <m1|m3|m4> [nest e,n] [search]
// Prints, for the file's gateView as it is (or every view of a search), where the gull falls on a 16:9 screen and how
// large it is, where each subject falls, and how much of the picture is the near roof (rays that meet the scenery
// within NEAR metres of the eye): the review's "a plain flat roof, half the frame".
// A nest given on the command line moves the file's nest there first (M1.nest / M3.nest), as a trial.
import { realTown } from '../../tests/gull/realtown';
import { createMission } from '../../src/gull/game/operations';
import { gateCamera } from '../../src/gull/view/chaseCam';
import { buried, inFrame, onScreen, seen, underSlip } from '../../tests/gull/cameraFrame';
import { M1 } from '../../src/gull/game/m1';
import { M3, M3_WATER, ANNEX_A, DOROTHY } from '../../src/gull/game/m3';
import { M4, M4_WATER } from '../../src/gull/game/m4';
import type { GateView, Mission } from '../../src/gull/game/mission';
import type { V3, World } from '../../src/gull/game/world';

const [id = 'm1', nestArg, mode] = process.argv.slice(2);
if (nestArg && nestArg !== '-') {
  const [e, n] = nestArg.split(',').map(Number);
  const nest = id === 'm3' ? M3.nest : id === 'm4' ? M4.roof : M1.nest;
  nest.e = e!;
  nest.n = n!;
}
const wl = id === 'm3' ? M3_WATER : id === 'm4' ? M4_WATER : undefined;
const m: Mission = createMission(id, wl !== undefined ? realTown(wl) : realTown(), 1);
const w = m.world;
const NEAR = Number(process.env.NEAR ?? 10);

/** The file's subjects: what must be in the upper two thirds of the picture. */
const subjects: Record<string, [string, V3][]> = {
  m1: [
    ['station roof', { e: -277, n: 372, h: w.cellTop(-277, 372) + 0.5 }],
    ...(process.env.FLOAT ? [['Boat Float', { e: -310, n: 372, h: w.waterLevel + 0.5 }] as [string, V3]] : []),
  ],
  m3: [
    ['Dorothy May', { e: ANNEX_A[DOROTHY - 1]!.e, n: ANNEX_A[DOROTHY - 1]!.n, h: w.cellTop(ANNEX_A[DOROTHY - 1]!.e, ANNEX_A[DOROTHY - 1]!.n) + 1.5 }],
    ['the mud', ((e, n) => ({ e, n, h: w.cellTop(e, n) + 0.1 }))(...((process.env.MUD ?? '-315,410').split(',').map(Number) as [number, number]))],
  ],
  m4: [['S-197', { e: -222, n: 1165, h: w.waterLevel + 2.2 }]],
};
const subs = subjects[id] ?? [];

/** The first thing a ray from the eye meets (m), up to `max`. */
function hit(world: World, eye: V3, d: V3, max = 400): number {
  for (let t = 0.3; t < max; t += t < 20 ? 0.2 : 1) {
    const p = { e: eye.e + d.e * t, n: eye.n + d.n * t, h: eye.h + d.h * t };
    if (p.h < world.drawnTop(p.e, p.n) || p.h < world.waterLevel) return t;
  }
  return Infinity;
}

function weigh(v: GateView, fovDefault = 70) {
  const fov = v.fov ?? fovDefault;
  const g = m.gull.pos;
  const c = gateCamera(g, v);
  const gull = { e: g.e, n: g.n, h: g.h + 0.1 };
  const sg = onScreen(c.eye, c.dir, gull, fov);
  // The gull's height on screen (a standing gull is about 0.45 m): a share of the picture's height.
  const size = 0.45 / sg.ahead / Math.tan((fov * Math.PI) / 360) / 2;
  // Rays over the picture: the share that meets the scenery within NEAR metres.
  const t = Math.tan((fov * Math.PI) / 360);
  const asp = 16 / 9;
  const fl = Math.hypot(c.dir.e, c.dir.n);
  const r = { e: c.dir.n / fl, n: -c.dir.e / fl, h: 0 };
  const u = { e: r.n * c.dir.h - r.h * c.dir.n, n: r.h * c.dir.e - r.e * c.dir.h, h: r.e * c.dir.n - r.n * c.dir.e };
  let near = 0;
  let all = 0;
  for (let yi = 0; yi < 18; yi++) {
    for (let xi = 0; xi < 32; xi++) {
      const x = ((xi + 0.5) / 32) * 2 - 1;
      const y = 1 - ((yi + 0.5) / 18) * 2;
      const d = { e: c.dir.e + r.e * x * t * asp + u.e * y * t, n: c.dir.n + r.n * x * t * asp + u.n * y * t, h: c.dir.h + r.h * x * t * asp + u.h * y * t };
      const l = Math.hypot(d.e, d.n, d.h);
      const dd = { e: d.e / l, n: d.n / l, h: d.h / l };
      all++;
      if (hit(w, c.eye, dd, NEAR) <= NEAR) near++;
    }
  }
  const ss = subs.map(([name, p]) => {
    const s = onScreen(c.eye, c.dir, p, fov);
    return { name, x: +s.x.toFixed(2), y: +s.y.toFixed(2), ok: inFrame(s, 0.05) && !underSlip(s) && seen(w, c.eye, p), seen: seen(w, c.eye, p) };
  });
  return { eyeBuried: buried(w, c.eye, 0.5), gull: { x: +sg.x.toFixed(2), y: +sg.y.toFixed(2), size: +size.toFixed(3), seen: seen(w, c.eye, gull, 0.3) }, nearRoof: +(near / all).toFixed(2), subjects: ss };
}

console.log('gull at', m.gull.pos, 'yaw', m.gull.yaw.toFixed(2), 'gate', JSON.stringify(m.gateView));
if (m.gateView) console.log('as it is:', JSON.stringify(weigh(m.gateView)));
if (mode === 'search') {
  const out: { v: GateView; s: number; w: ReturnType<typeof weigh> }[] = [];
  const toward = process.env.TOWARD ? (([e, n]) => ({ e: e!, n: n! }))(process.env.TOWARD.split(',').map(Number)) : m.gateView!.toward;
  for (const fov of [70, 60, 50]) {
    for (const dist of (process.env.DISTS ?? "1.6,2,2.5,3,4").split(",").map(Number)) {
      for (const up of (process.env.UPS ?? "0.3,0.6,1,1.5,2,3").split(",").map(Number)) {
        for (const side of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]) {
          for (const pitchDeg of (process.env.PITCHES ?? "-4,-2,0,2,4,6,8,10,12").split(",").map(Number)) {
            const v: GateView = { toward, dist, up, side, pitchDeg, ...(fov !== 70 ? { fov } : {}) };
            const r = weigh(v);
            if (r.eyeBuried || !r.gull.seen || !r.subjects.every((s) => s.ok)) continue;
            // The gull in the lower middle (y −0.55 … −0.15, |x| < 0.35), the subjects in the upper two thirds.
            if (r.gull.y < Number(process.env.GMIN ?? -0.55) || r.gull.y > -0.15 || Math.abs(r.gull.x) > 0.35) continue;
            if (!r.subjects.every((s) => s.y > -0.35 && s.y < Number(process.env.SMAX ?? 1))) continue;
            // Prefer a large gull and little near roof.
            out.push({ v, s: r.gull.size * 2 - r.nearRoof, w: r });
          }
        }
      }
    }
  }
  out.sort((a, b) => b.s - a.s);
  for (const o of out.slice(0, Number(process.env.N ?? 12))) console.log(JSON.stringify(o.v), JSON.stringify(o.w));
  if (!out.length) console.log('found nothing');
}
// VIEW='{"toward":…}' … view: weigh one view.
if (mode === 'view') for (const s of (process.env.VIEW ?? '').split(';').filter(Boolean)) console.log(s, JSON.stringify(weigh(JSON.parse(s) as GateView)));
