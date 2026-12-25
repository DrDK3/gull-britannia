/**
 * The landmarks' eyes (agent fronts): for every landmark the game draws, three places to look at it from, by its own
 * outline: `near`, 6 m before the wall that is most in the open at a gull's standing height; `up`, 22 m before it and
 * 12 m up; `wide`, 75 m off towards the river. Heights are over what is drawn (the page adds them: shots.cjs).
 *   npx tsx tools/fronts/eyes.ts > <file>.json
 */
import { readFileSync } from 'node:fs';
import type { DartFeatures } from '../../src/app/geoLoader';
import { features1967 } from '../../src/gull/view/era1967';
import { LANDMARKS, insideRing, landmarkFor } from '../../src/render/landmarks';
import { INN_BOARDS } from '../../src/render/landmarks67/oldtownPlan';

type P = [number, number];
const f = features1967(JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as DartFeatures);
const rings = f.buildings.map((b) => b.r as P[]);
const area = (r: P[]) => r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * p[1], 0);
const NOT = /^(butterwalk|pannier|market-|kingswear-(shed|canopy)-roof|royal-castle|creek-yard|noss-works|sandquay67-hotel-wing)/;
/** Which face to look at where the open one is not the front (a bearing). */
const FACE: Record<string, number> = {
  'york-house': 350, 'south-embankment-yellow': 90, 'south-embankment-pink-1': 90, 'south-embankment-pink-2': 90, 'south-embankment-pink-3': 90,
  'old-custom-house': 90, 'custom-house': 90, guildhall: 340, 'dartmouth-yacht-club': 90, 'st-petrox': 255, 'dartmouth-station': 270, 'royal-dart-hotel': 270,
  brnc: 141, 'mansion-house': 180, 'old-post-office': 90, 'tudor-house': 270, shambles: 270, 'agincourt-house': 90, 'st-saviours': 180, 'castle-tea-room': 319,
  'cottage-hospital-1': 90, 'cottage-hospital-2': 90, 'cottage-hospital-3': 90, 'cottage-hospital-annexe': 90, 'dart-marina-hotel': 90, rdyc: 270, 'rdyc-north': 270,
  'kingswear-booking-office': 320, 'kingswear-square-north': 270, 'kingswear-square-stone': 270, 'newcomen-engine': 147, 'st-thomas-kingswear': 200, 'embankment-store': 90,
};
const EXTRA: Record<string, { at: P; face: number; d?: number }> = {
  'war-memorial': { at: [-341.5, 450.5], face: 180 }, lychgate: { at: [61.6, 28.2], face: 193 }, 'kingswear-signal-box': { at: [216.6, 257.1], face: 292 },
  'kingswear-hall': { at: [72, 73], face: 300 }, 'bayards-fort': { at: [-287, -8], face: 20 }, 'bayards-conduit': { at: [-327, 77], face: 90 }, clinic: { at: [-271, 583], face: 90 },
  'speedwell-arch': { at: [-348, 204], face: 90 }, 'train-shed': { at: [30, 80], face: 300 },
};
const out: Record<string, { near: number[][]; up: number[][]; wide: number[][] }> = {};
/** `at` a point on the wall's foot, `o` outward. Heights: [e, n, over the drawn ground]. */
function eyes(id: string, at: P, o: P, size: number): void {
  const s: P = [o[1], -o[0]];
  const p = (d: number, a: number, h: number) => [at[0] + o[0] * d + s[0] * a, at[1] + o[1] * d + s[1] * a, h];
  const river = at[0] < -150 ? 1 : -1;
  const up = Math.max(20, Math.min(45, size * 1.1));
  out[id] = {
    near: [p(6, 1.5, 0.75), p(0, 0, 2.6)],
    up: [p(up, up * 0.35, up * 0.5), p(0, 0, 4)],
    wide: [[at[0] + river * 75, at[1] - 18, 22], p(0, 0, 4)],
  };
}
function front(r0: P[], want?: number): { at: P; o: P; size: number } {
  const r = area(r0) >= 0 ? r0 : [...r0].reverse();
  let best = { score: -1, at: r[0]!, o: [1, 0] as P, size: 10 };
  for (let i = 0; i < r.length; i++) {
    const a = r[i]!;
    const b = r[(i + 1) % r.length]!;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 2.5) continue;
    const o: P = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
    const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let free = 0;
    while (free < 25 && !rings.some((q) => insideRing(q, m[0] + o[0] * (free + 0.8), m[1] + o[1] * (free + 0.8)))) free += 0.8;
    const az = (Math.atan2(o[0], o[1]) * 180) / Math.PI;
    const off = want === undefined ? 0 : Math.abs(((az - want + 540) % 360) - 180);
    const score = want === undefined ? Math.min(L, 14) * free : (off < 50 ? 1000 - off + Math.min(L, 40) : 0) * (free > 3 ? 1 : 0.2);
    if (score > best.score) best = { score, at: m, o, size: Math.max(L, 12) };
  }
  return best;
}
for (const spec of LANDMARKS) {
  if (NOT.test(spec.id) || out[spec.id]) continue;
  const b = f.buildings.find((x) => landmarkFor(x.r)?.id === spec.id);
  if (!b) { console.error('no outline', spec.id); continue; }
  const F = front(b.r as P[], FACE[spec.id]);
  eyes(spec.id, F.at, F.o, F.size);
}
for (const inn of [...INN_BOARDS, { at: [76.1, 56.2] as P, face: 315, text: 'SHIP INN' }, { at: [95.6, 91] as P, face: 325, text: 'STEAM PACKET INN' }]) {
  const b = f.buildings.find((x) => insideRing(x.r as P[], inn.at[0], inn.at[1]));
  if (!b) continue;
  const F = front(b.r as P[], inn.face);
  eyes('inn-' + inn.text.toLowerCase().replace(/^the /, '').replace(/[^a-z]+/g, '-'), F.at, F.o, F.size);
}
for (const [id, x] of Object.entries(EXTRA)) {
  const t = (x.face * Math.PI) / 180;
  const b = f.buildings.find((q) => insideRing(q.r as P[], x.at[0], x.at[1]));
  if (b) { const F = front(b.r as P[], x.face); eyes(id, F.at, F.o, F.size); } else eyes(id, x.at, [Math.sin(t), Math.cos(t)], 12);
}
console.log(JSON.stringify(out));
