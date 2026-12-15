/**
 * Kingswear station's figures as the game has them, for agent station67's record: npx tsx tools/station67/dump.ts
 * (run from the repository root).
 */
import { realTownData } from '../../tests/fabric/realData';
import { kingswearPlatform } from '../../src/render/landmarks67/kingswear';
import { platformLevel, shedFrame } from '../../src/render/railway';
import { FOOTBRIDGE } from '../../src/render/layout67/kingswearTrack';
import { Railway } from '../../src/sim/env/railway';

const t = realTownData();
const rw = t.features.railway!;
const kp = kingswearPlatform(rw, t.groundAt)!;
const top = platformLevel(kp.main, kp.prof, kp.platform);
console.log('platform top', top.toFixed(2));
const r = new Railway(rw);
const st = r.station!;
console.log('station', st.e, st.n, 'platforms', st.platforms.length);
for (const ring of st.platforms) console.log('ring', JSON.stringify(ring.map(([e, n]) => [+e.toFixed(1), +n.toFixed(1)])));
for (let s = -10; s <= 260; s += 10) {
  const q = shedFrame(kp.main, kp.platform, s);
  console.log('s', s, 'p', q.p.e.toFixed(1), q.p.n.toFixed(1), 'h°', ((q.h * 180) / Math.PI).toFixed(1), 'side', q.re.toFixed(2), q.rn.toFixed(2), 'far', q.far, 'rail', kp.prof.at(s).toFixed(2), 'ground', t.groundAt(q.p.e, q.p.n).toFixed(2));
}
for (const l of rw.lines) {
  const pts = l.line;
  console.log('line', (l as { id?: string }).id ?? '?', pts.length, JSON.stringify(pts.slice(0, 3).map(([e, n]) => [+e.toFixed(1), +n.toFixed(1)])), '...', JSON.stringify(pts.slice(-1).map(([e, n]) => [+e.toFixed(1), +n.toFixed(1)])));
}
const bs = t.features.buildings.map((b, i) => ({ b, i })).filter(({ b }) => {
  const c = b.r.reduce((a, p) => [a[0]! + p[0] / b.r.length, a[1]! + p[1] / b.r.length], [0, 0]);
  return c[0]! > -10 && c[0]! < 110 && c[1]! > 30 && c[1]! < 140;
});
for (const { b, i } of bs) console.log('bld', i, b.n ?? '', 'b', b.b, 't', b.t, JSON.stringify(b.r.map(([e, n]) => [+e.toFixed(1), +n.toFixed(1)])));
const { a, b } = FOOTBRIDGE;
for (let f = 0; f <= 1.0001; f += 0.05) {
  const e = a[0] + (b[0] - a[0]) * f;
  const n = a[1] + (b[1] - a[1]) * f;
  console.log('fb', f.toFixed(2), e.toFixed(1), n.toFixed(1), 'ground', t.groundAt(e, n).toFixed(2));
}
