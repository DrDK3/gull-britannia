/**
 * The roads agent's plan view: draws the road meshes of a box from above (carriageway dark, pavements pale, paths
 * brown, zebra white) into a PPM picture, to see what the road builder makes of today's lines at a junction without a
 * browser.
 *
 *   npx tsx tools/roads/plan.ts <e0> <n0> <e1> <n1> <out.ppm> [px per m]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { roads1967 } from '../../src/gull/view/era1967';
import type { RoadsData } from '../../src/render/population';
import { RoadNetwork } from '../../src/render/roads';

const [e0, n0, e1, n1] = process.argv.slice(2, 6).map(Number) as [number, number, number, number];
const out = process.argv[6]!;
const ppm = Number(process.argv[7] ?? 4);
const data = roads1967(JSON.parse(readFileSync('public/geo/roads.json', 'utf8')) as RoadsData);
const net = new RoadNetwork(data, () => 10);
const group = net.mesh(() => 10, 'low');
const W = Math.round((e1 - e0) * ppm);
const H = Math.round((n1 - n0) * ppm);
const img = new Uint8Array(W * H * 3).fill(60);
const COL: Record<number, [number, number, number]> = { 0: [90, 88, 80], 2: [200, 195, 185], 4: [150, 120, 80], 6: [255, 255, 255] };
for (const mesh of group.children) {
  const g = (mesh as unknown as { geometry: { index: { array: ArrayLike<number> }; attributes: Record<string, { array: ArrayLike<number> }> } }).geometry;
  const pos = g.attributes.position!.array;
  const kind = g.attributes.aKind!.array;
  const idx = g.index.array;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!];
    const k = Math.round(kind[a * 3]!);
    const col = COL[k];
    if (!col) continue;
    const P = [a, b, c].map((i) => [(pos[i * 3]! - e0) * ppm, (n1 + pos[i * 3 + 2]!) * ppm] as const);
    const xs = P.map((p) => p[0]);
    const ys = P.map((p) => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.ceil(Math.max(...ys))); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(W - 1, Math.ceil(Math.max(...xs))); x++) {
        const s = (i: number, j: number) => (P[j]![0] - P[i]![0]) * (y + 0.5 - P[i]![1]) - (P[j]![1] - P[i]![1]) * (x + 0.5 - P[i]![0]);
        const d0 = s(0, 1);
        const d1 = s(1, 2);
        const d2 = s(2, 0);
        if ((d0 >= 0 && d1 >= 0 && d2 >= 0) || (d0 <= 0 && d1 <= 0 && d2 <= 0)) img.set(col, (y * W + x) * 3);
      }
    }
  }
}
writeFileSync(out, Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), Buffer.from(img)]));
console.log(out, W, H);
