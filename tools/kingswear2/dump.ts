/**
 * Today's buildings in the Kingswear box (e -60..420, n -220..420), with whether the 1967 data takes them out, as JSON
 * for tools/kingswear2/score.py: npx tsx tools/kingswear2/dump.ts <scratch>/blds.json (run from the repository root).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { DartFeatures } from '../../src/app/geoLoader';
import { modernBuilding } from '../../src/gull/view/era1967';
const f = JSON.parse(readFileSync('public/geo/features.json', 'utf8')) as DartFeatures;
const out: unknown[] = [];
f.buildings.forEach((b, i) => {
  const c = b.r.reduce((a, p) => [a[0]! + p[0] / b.r.length, a[1]! + p[1] / b.r.length], [0, 0]);
  if (c[0]! < -60 || c[0]! > 420 || c[1]! < -220 || c[1]! > 420) return;
  out.push({ i, c, r: b.r, gone: modernBuilding(b), b: b.b, e: b.e, t: b.t, s: b.s, n: b.n, cl: b.c });
});
writeFileSync(process.argv[2]!, JSON.stringify(out));
