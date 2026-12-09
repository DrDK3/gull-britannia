/**
 * Survey stations: what the real town's baked grid has near each candidate. For each point given as name:e:n[:r],
 * prints the top there and its slope, then the three highest spots within r that a gull can stand on (floor normal
 * steeper than 0.8 upright, no wall within 0.5 m), at least 2 m apart.
 *   npx tsx tools/survey/probe.ts "Station:-277:372:3" ...
 */
import { realTown } from '../../tests/gull/realtown';

const w = realTown();
/** Whether a gull's feet fit at (e, n): no top within 0.5 m stands more than 0.35 m above it. */
function clear(e: number, n: number): boolean {
  const h = w.cellTop(e, n);
  for (let a = 0; a < 8; a++) {
    const t = w.cellTop(e + Math.cos((a * Math.PI) / 4) * 0.5, n + Math.sin((a * Math.PI) / 4) * 0.5);
    if (t > h + 0.35) return false;
  }
  return true;
}
for (const arg of process.argv.slice(2)) {
  const [name, es, ns, rs] = arg.split(':');
  const e = +es!;
  const n = +ns!;
  const r = rs ? +rs : 3;
  const spots: { e: number; n: number; h: number; up: number }[] = [];
  for (let de = -r; de <= r; de += 0.25)
    for (let dn = -r; dn <= r; dn += 0.25) {
      if (de * de + dn * dn > r * r) continue;
      const pe = e + de;
      const pn = n + dn;
      if (w.isWater(pe, pn)) continue;
      const up = w.floorNormal(pe, pn).h;
      if (up < 0.8 || !clear(pe, pn)) continue;
      spots.push({ e: pe, n: pn, h: w.cellTop(pe, pn), up });
    }
  spots.sort((a, b) => b.h - a.h);
  const pick: typeof spots = [];
  for (const s of spots) {
    if (pick.length >= 3) break;
    if (pick.some((p) => Math.hypot(p.e - s.e, p.n - s.n) < 2)) continue;
    pick.push(s);
  }
  const fmt = (s: (typeof spots)[number]) => `${s.h.toFixed(2)} @ ${s.e.toFixed(2)},${s.n.toFixed(2)} up ${s.up.toFixed(2)}`;
  console.log(`${name!.padEnd(14)} here ${w.cellTop(e, n).toFixed(2)} up ${w.floorNormal(e, n).h.toFixed(2)} wet ${w.isWater(e, n) ? 'Y' : 'n'} | ${pick.map(fmt).join(' | ')}`);
}
