// Each perch's look point (Perch.look) and whether the perch can see it; where not, the first thing in the way.
//   npx tsx tools/camera/looks.ts [m1,m2,...]
import { realTown } from '../../tests/gull/realtown';
import { createMission } from '../../src/gull/game/operations';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER } from '../../src/gull/game/m6';
import { insideSolid2d } from '../../src/gull/game/world';

const WATER: Record<string, number | undefined> = { m3: M3_WATER, m4: M4_WATER, m5: M5_WATER, m6: M6_WATER };
const r = (x: number) => Math.round(x * 10) / 10;
for (const id of (process.argv[2] ?? 'm1,m2,m3,m4,m5,m6').split(',')) {
  const wl = WATER[id];
  const m = createMission(id, wl !== undefined ? realTown(wl) : realTown(), 1);
  const w = m.world;
  for (const p of m.perches) {
    if (!p.look) continue;
    const a = { e: p.pos.e, n: p.pos.n, h: p.pos.h + 1 };
    const b = p.look;
    const d = Math.hypot(b.e - a.e, b.n - a.n, b.h - a.h);
    let why = '';
    for (let i = 1; i < d / 0.2; i++) {
      const t = (i * 0.2) / d;
      if (t * d < 1 || (1 - t) * d < 0.5) continue;
      const q = { e: a.e + (b.e - a.e) * t, n: a.n + (b.n - a.n) * t, h: a.h + (b.h - a.h) * t };
      if (w.cellTop(q.e, q.n) > q.h + 0.05) {
        why = `grid at (${r(q.e)}, ${r(q.n)}, ${r(q.h)}) top ${r(w.cellTop(q.e, q.n))}, ${r(t * d)} m out`;
        break;
      }
      const s = w.solids.find((s) => s.sight !== false && q.h >= s.h0 && q.h <= s.h1 && insideSolid2d(s, q.e, q.n));
      if (s) {
        why = `solid ${s.tag ?? s.kind} at ${r(t * d)} m out`;
        break;
      }
    }
    console.log(`${id} ${p.id.padEnd(20)} d ${String(r(d)).padStart(6)}  ${why ? 'HIDDEN ' + why : 'seen'}`);
  }
}
