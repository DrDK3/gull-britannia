/**
 * Is each of the review's eyes in the open? `npx tsx tools/review12/eyes.ts`: for each free eye (tools/review12/places.cjs), its
 * height over the drawn ground, and the building it is in or over.
 */
import { createRequire } from 'node:module';
import { buildTown } from '../../tests/fabric/facadeAudit';
import { realTownData } from '../../tests/fabric/realData';
import { drawnGroundOf } from '../../tests/fabric/wayAudit';

const { V } = createRequire(import.meta.url)('./places.cjs') as { V: Record<string, { cam?: number[][]; road?: number[][] }> };
const b = buildTown();
const g = drawnGroundOf(realTownData());
const inside = (r: readonly (readonly [number, number])[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i]![1] > y !== r[j]![1] > y && x < ((r[j]![0] - r[i]![0]) * (y - r[i]![1])) / (r[j]![1] - r[i]![1]) + r[i]![0]) c = !c;
  return c;
};
for (const [k, v] of Object.entries(V)) {
  const [a, q] = (v.cam ?? v.road)!;
  const h = b.houses.find((x) => inside(x.ring, a![0]!, a![1]!));
  console.log(k.padEnd(20), v.cam ? `eye ${(a![2]! - g(a![0]!, a![1]!)).toFixed(1)} m over the ground` : 'road', `aim's ground ${g(q![0]!, q![1]!).toFixed(1)}`, h ? `IN building ${h.num}, top ${h.top.toFixed(1)}` : '');
}
