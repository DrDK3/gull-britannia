/**
 * Clearances at Kingswear: for each post, trestle, the signal box's corners and the footbridge's stair foot, the
 * distance to the nearest track's middle (today's lines kept for 1967 and the yard's sidings).
 *   npx tsx tools/kingswear/check.ts   (from the repository root)
 */
import { readFileSync } from 'node:fs';
import type { DartFeatures } from '../../src/app/geoLoader';
import { features1967 } from '../../src/gull/view/era1967';
import { buildLandmarks67 } from '../../src/render/landmarks67';
import { FOOTBRIDGE, POSTS, SIGNAL_BOX } from '../../src/render/landmarks67/kingswearYard';
import { SIDINGS } from '../../src/render/layout67/plan';

const f = features1967(JSON.parse(readFileSync('public/geo/features.json', 'utf8')) as DartFeatures);
const lines: { id: string; l: readonly (readonly [number, number])[] }[] = [
  ...f.railway!.lines.map((l, i) => ({ id: `osm${i}`, l: l.line })),
  ...SIDINGS.map((s) => ({ id: s.id, l: s.line })),
];
const near = (e: number, n: number) => {
  let best = { id: '', d: Infinity };
  for (const { id, l } of lines) {
    for (let i = 1; i < l.length; i++) {
      const [ae, an] = l[i - 1]!;
      const [be, bn] = l[i]!;
      const de = be - ae;
      const dn = bn - an;
      const L2 = de * de + dn * dn || 1;
      const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / L2));
      const d = Math.hypot(e - ae - de * t, n - an - dn * t);
      if (d < best.d) best = { id, d };
    }
  }
  return `${best.id} ${best.d.toFixed(2)} m`;
};
const lm = buildLandmarks67({ buildings: f.buildings, railway: f.railway, ferries: f.ferries, ground: () => 3.8, train: true });
console.log('stats', lm.stats.triangles, lm.stats.signs, lm.stats.modelled.join(','));
for (const p of POSTS) console.log(p.what.padEnd(22), p.e.toFixed(1), p.n.toFixed(1), 'h', p.height, 'r', p.radius, '->', near(p.e, p.n));
const b = SIGNAL_BOX;
const t = (b.bearing * Math.PI) / 180;
for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
  const e = b.e + Math.sin(t) * u * (b.length / 2) + Math.cos(t) * v * (b.width / 2);
  const n = b.n + Math.cos(t) * u * (b.length / 2) - Math.sin(t) * v * (b.width / 2);
  console.log('box corner', e.toFixed(1), n.toFixed(1), '->', near(e, n));
}
const { a, b: fb } = FOOTBRIDGE;
const L = Math.hypot(fb[0] - a[0], fb[1] - a[1]);
for (const s of FOOTBRIDGE.trestles) {
  const e = a[0] + ((fb[0] - a[0]) * s) / L;
  const n = a[1] + ((fb[1] - a[1]) * s) / L;
  console.log('trestle', e.toFixed(1), n.toFixed(1), '->', near(e, n));
}
console.log('stair foot', FOOTBRIDGE.stairTo.join(','), '->', near(...FOOTBRIDGE.stairTo));
// Along the footbridge, a metre at a time: the nearest track and how far.
const prof: string[] = [];
for (let s = 0; s <= L; s += 1) prof.push(`${s}:${near(a[0] + ((fb[0] - a[0]) * s) / L, a[1] + ((fb[1] - a[1]) * s) / L).replace(' m', '')}`);
console.log(prof.join('  '));
