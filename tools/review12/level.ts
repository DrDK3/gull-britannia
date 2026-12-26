/**
 * What the terrace rule would do if a long outline on level ground were cut into houses everywhere, as it is at
 * Kingswear (`level`, src/render/dart.ts terraceOf): (agent critic12)
 *   npx tsx tools/review12/level.ts <census.json>
 * Reads the whole outlines the census says are drawn uncut, unlisted, in the play area, asks planTerrace with and without
 * `level`, and counts the outlines cut and the houses made. Changes nothing.
 */
import { readFileSync } from 'node:fs';
import { realTownData } from '../../tests/fabric/realData';
import { inPlay } from '../../tests/fabric/wayAudit';
import { WALL_ANCHORS } from '../../src/render/dressing/plan';
import { planTerrace } from '../../src/render/fabric/terrace';
import { fitBuilding, type Surfaces } from '../../src/render/fabric/streetFit';
import { landmarkFor } from '../../src/render/landmarks';

const path = process.argv[2];
if (!path) throw new Error('the census');
interface Row { k: number; e: number; n: number; by: string; house: number | null; part: number | null; kind: string | null; area: number; roof: string; storeys: number }
const rows = (JSON.parse(readFileSync(path, 'utf8')) as { rows: Row[] }).rows;
const whole = new Map(rows.filter((r) => r.house === null && r.part === null).map((r) => [r.k, r]));
const t = realTownData();
const s: Surfaces = { surfaceAt: (e, n) => t.net.surfaceAt(e, n, false, 'ground'), groundAt: t.groundAt };
const why: Record<string, number> = {};
const made: { k: number; e: number; n: number; by: string; houses: number; L: number; storeys: number; roof: string }[] = [];
t.features.buildings.forEach((b, i) => {
  const k = b.k ?? i;
  const r = whole.get(k);
  if (!r || !inPlay(r.e, r.n) || r.by === 'landmark' || r.by === 'listed' || r.by === 'block' || r.by === 'added') return;
  const eaves0 = b.s ? (b.e ?? b.t) : b.t;
  const lift = b.r.length >= 4 ? fitBuilding({ ring: b.r, b: b.b, eaves: eaves0, t: b.t }, s).lift : 0;
  const o = { landmark: (q: readonly (readonly [number, number])[]) => !!landmarkFor(q as [number, number][]), anchors: WALL_ANCHORS, eaves: eaves0 + lift };
  const now = planTerrace({ ...b, k }, s, o);
  const then = planTerrace({ ...b, k }, s, { ...o, level: true });
  const w = `${typeof now === 'string' ? now : 'cut'} > ${typeof then === 'string' ? then : 'cut'}`;
  why[w] = (why[w] ?? 0) + 1;
  if (typeof now === 'string' && typeof then !== 'string') made.push({ k, e: Math.round(r.e), n: Math.round(r.n), by: r.by, houses: then.houses.length, L: then.length, storeys: r.storeys, roof: r.roof });
});
console.log(why);
const sum = (l: typeof made) => `${l.length} outlines, ${Math.round(l.reduce((a, x) => a + x.L, 0))} m, ${l.reduce((a, x) => a + x.houses, 0)} houses`;
console.log('all', sum(made));
console.log('of one row of windows', sum(made.filter((x) => x.storeys === 1)), '| flat-topped', sum(made.filter((x) => x.roof === 'f')));
for (const [name, f] of [['Townstal, e < -1000', (x) => x.e < -1000], ['upper Dartmouth, -1000 to -720', (x) => x.e >= -1000 && x.e < -720], ['the rest', (x) => x.e >= -720]] as [string, (x: (typeof made)[number]) => boolean][]) console.log(name, sum(made.filter(f)));
console.log(JSON.stringify(made.filter((x) => x.e >= -720)));
