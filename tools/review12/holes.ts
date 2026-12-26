/**
 * Hipped roofs that come apart (agent critic12): an outline with a re-entrant corner takes one straight ridge (hipRidge,
 * src/render/dart.ts), and where the corner reaches the ridge the slope on it stands nearly upright, seen through from one
 * side. Lists each ordinary building in play with roof triangles steeper than 75 degrees, and their area (m2) in `steep`;
 * `out` is the area of its slopes that rise away from their own house, over the yard: from the yard only the back
 * of such a slope faces the eye, and it is not drawn, so the sky shows through; from above it looks whole.
 *   npx tsx tools/review12/holes.ts [least area, default 2]
 */
import { buildTown } from '../../tests/fabric/facadeAudit';
import { inPlay } from '../../tests/fabric/wayAudit';
import { landmarkFor } from '../../src/render/landmarks';

const least = Number(process.argv[2] ?? 2);
const b = buildTown();
const cells = new Map<string, (typeof b.houses)[number][]>();
for (const h of b.houses) {
  const es = h.ring.map((p) => p[0]), ns = h.ring.map((p) => p[1]);
  for (let i = Math.floor(Math.min(...es) / 20); i <= Math.floor(Math.max(...es) / 20); i++) for (let j = Math.floor(Math.min(...ns) / 20); j <= Math.floor(Math.max(...ns) / 20); j++) (cells.get(`${i},${j}`) ?? cells.set(`${i},${j}`, []).get(`${i},${j}`)!).push(h);
}
const inside = (r: readonly (readonly [number, number])[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i]![1] > y !== r[j]![1] > y && x < ((r[j]![0] - r[i]![0]) * (y - r[i]![1])) / (r[j]![1] - r[i]![1]) + r[i]![0]) c = !c;
  return c;
};
const by = new Map<string, { k: number; e: number; n: number; steep: number; out: number; corners: number }>();
for (const r of b.roofs) {
  const u = [0, 1, 2].map((k) => r.b[k]! - r.a[k]!), v = [0, 1, 2].map((k) => r.c[k]! - r.a[k]!);
  const x = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  const l = Math.hypot(...x);
  const steep = Math.abs(x[2]!) / l <= Math.cos((75 * Math.PI) / 180);
  if (l < 0.5) continue;
  const at = (x: number, y: number) => (cells.get(`${Math.floor(x / 20)},${Math.floor(y / 20)}`) ?? []).find((q) => inside(q.ring, x, y));
  let h = at((r.a[0]! + r.b[0]! + r.c[0]!) / 3, (r.a[1]! + r.b[1]! + r.c[1]!) / 3);
  // The eaves edge is the pair of corners at one height below the third; the house is on one side of it, the slope on another.
  const c = [r.a, r.b, r.c], top = [0, 1, 2].find((i) => Math.abs(c[(i + 1) % 3]![2]! - c[(i + 2) % 3]![2]!) < 0.01 && c[i]![2]! > c[(i + 1) % 3]![2]! + 0.3);
  let out = false;
  if (top !== undefined) {
    const p = c[(top + 1) % 3]!, q = c[(top + 2) % 3]!, t = c[top]!, len = Math.hypot(q[0]! - p[0]!, q[1]! - p[1]!) || 1;
    const nx = -(q[1]! - p[1]!) / len, ny = (q[0]! - p[0]!) / len, d = (t[0]! - p[0]!) * nx + (t[1]! - p[1]!) * ny, w = Math.sign(d) * 0.05;
    const x = (p[0]! + q[0]!) / 2, y = (p[1]! + q[1]!) / 2, own = at(x - nx * w, y - ny * w);
    out = Math.abs(d) > 0.05 && own !== undefined && !at(x + nx * w, y + ny * w);
    if (out) h = own;
  }
  if (!h || landmarkFor(h.ring as [number, number][])) continue;
  if (!steep && !out) continue;
  const e = h.ring.reduce((a, p) => a + p[0], 0) / h.ring.length, n = h.ring.reduce((a, p) => a + p[1], 0) / h.ring.length;
  if (!inPlay(e, n)) continue;
  const key = `${h.num}`;
  const row = by.get(key) ?? { k: h.num, e: Math.round(e), n: Math.round(n), steep: 0, out: 0, corners: h.ring.length };
  if (steep) row.steep += l / 2;
  if (out) row.out += l / 2;
  by.set(key, row);
}
const rows = [...by.values()].filter((r) => r.steep >= least || r.out >= least).sort((a, c) => c.out - a.out);
for (const k of ['steep', 'out'] as const) console.log(k, rows.filter((r) => r[k] >= least).length, 'houses with', least, 'm2 or more;', rows.filter((r) => r[k] >= 10).length, 'with 10 m2');
for (const r of rows) console.log(JSON.stringify({ ...r, steep: Math.round(r.steep), out: Math.round(r.out) }));
