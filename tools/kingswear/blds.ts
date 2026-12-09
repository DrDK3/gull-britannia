/** Today's buildings in a box, and whether the 1967 data keeps them: npx tsx tools/kingswear/blds.ts e0 n0 e1 n1 */
import { readFileSync } from 'node:fs';
import type { DartFeatures } from '../../src/app/geoLoader';
import { modernBuilding } from '../../src/gull/view/era1967';

const [e0, n0, e1, n1] = process.argv.slice(2, 6).map(Number) as [number, number, number, number];
const f = JSON.parse(readFileSync('public/geo/features.json', 'utf8')) as DartFeatures;
f.buildings.forEach((b, i) => {
  const c = b.r.reduce((a, p) => [a[0] + p[0] / b.r.length, a[1] + p[1] / b.r.length], [0, 0]);
  if (c[0]! < e0 || c[0]! > e1 || c[1]! < n0 || c[1]! > n1) return;
  console.log(i, modernBuilding(b) ? 'GONE' : 'kept', c.map((x) => x.toFixed(0)).join(','), b.b, b.e ?? '-', b.t, b.s, b.n ?? '', b.c ?? '');
});
