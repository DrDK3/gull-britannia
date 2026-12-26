/**
 * Eyes in the yards of houses whose outline has an inner corner (agent roofs12): 7 m out from the sharpest inner corner, 1.5 m
 * under the eaves, looking up at the roof over it; and one from 16 m out and 9 m over the eaves. As tools/houses/views.cjs has them.
 *   npx tsx tools/review12/yards.ts <number> [<number> ...]     (prints the VIEW for tools/houses/shots.cjs: y_<k>, a_<k>)
 */
import { buildTown } from '../../tests/fabric/facadeAudit';
import { realTownData } from '../../tests/fabric/realData';
import { drawnGroundOf } from '../../tests/fabric/wayAudit';

const want = process.argv.slice(2).map(Number);
const b = buildTown();
const g = drawnGroundOf(realTownData());
type P = readonly [number, number];
const inside = (r: readonly P[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i]![1] > y !== r[j]![1] > y && x < ((r[j]![0] - r[i]![0]) * (y - r[i]![1])) / (r[j]![1] - r[i]![1]) + r[i]![0]) c = !c;
  return c;
};
const r1 = (x: number) => Math.round(x * 10) / 10;
const out: Record<string, { cam: number[][] }> = {};
for (const k of want) {
  const h = b.houses.find((x) => x.num === k);
  if (!h) continue;
  const ring = h.ring as readonly P[];
  let best = 0, at: P | undefined, dir: P = [0, 0];
  ring.forEach((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length]!, c = ring[(i + 1) % ring.length]!;
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, lc = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    const s = (((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0])) / la / lc) * Math.min(la, lc);
    if (s > best || s > -0.3) return;
    best = s;
    at = p;
    // Out of an inner corner: along both walls away from it, the sum of the two directions.
    const x = (a[0] - p[0]) / la + (c[0] - p[0]) / lc, y = (a[1] - p[1]) / la + (c[1] - p[1]) / lc, l = Math.hypot(x, y) || 1;
    dir = [x / l, y / l];
  });
  if (!at) continue;
  for (const [name, far, up] of [['y', 7, -1.5], ['a', 16, 9]] as const) {
    let d: number = far;
    while (d > 2 && up < 0 && b.houses.some((q) => q !== h && inside(q.ring as readonly P[], at![0] + dir[0] * d, at![1] + dir[1] * d))) d -= 1;
    const eye = [at[0] + dir[0] * d, at[1] + dir[1] * d];
    out[`${name}_${k}`] = { cam: [[...eye.map(r1), r1(Math.max(h.eaves + up, g(eye[0]!, eye[1]!) + 1.6))], [r1(at[0] - dir[0] * 1.5), r1(at[1] - dir[1] * 1.5), r1(h.eaves + 0.6)]] };
  }
}
process.stdout.write(JSON.stringify(out));
