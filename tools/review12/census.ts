/**
 * The buildings' census (agent critic12): every building drawn in June 1967, built as the game builds it
 * (tests/fabric/facadeAudit.ts `buildTown`), with how its look was decided.
 *   npx tsx tools/review12/census.ts <out.json>
 * One row a house as built (a terrace's houses and a block's ranges apart). `by`, the first that is true:
 *   landmark   a landmark's own look, a church's, or a works' (housesBuilt `landmark`)
 *   listed     a line of src/render/fabric/listed.ts
 *   block      ranges drawn from a plan (TOWN_BLOCKS, KINGSWEAR_HOUSES, RECAST_1967, the College and Sandquay)
 *   added      a building put in for 1967 (BUILDINGS_1967, SANDQUAY_BUILDINGS)
 *   trade      its front is on the record's list of trades (TRADES_1967)
 *   street     a street's rule (STREETS_1967)
 *   shop       a shop by rule and nothing else
 *   number     nothing but the default by its number
 * `front` is metres of wall on a street by the builder's own test (streetFit.ts `wallFace`) with no house against it, the same
 * for a landmark as for a house; `open` metres of the builder's wall drawn.
 */
import { writeFileSync } from 'node:fs';
import { buildTown, gaps, type Piece } from '../../tests/fabric/facadeAudit';
import { realTownData } from '../../tests/fabric/realData';
import { sunkenHouses, sunkenCounts } from '../../tests/fabric/sunkenAudit';
import { drawnGroundOf, inPlay } from '../../tests/fabric/wayAudit';
import { FINISH, FLAG } from '../../src/render/fabric/facade';
import { listedHouse } from '../../src/render/fabric/listed';
import { landmarkFor } from '../../src/render/landmarks';
import { BUILDINGS_1967, kingswearParts } from '../../src/render/layout67/plan';
import { SANDQUAY_BUILDINGS } from '../../src/render/sandquay67/plan';
import { tradeOf } from '../../src/render/fabric/trades67';
import { Roofscape } from '../../src/render/fabric/roofscape';
import { rowsUnder, wallFace, type Surfaces } from '../../src/render/fabric/streetFit';

const out = process.argv[2];
if (!out) throw new Error('an output file');
// The stacks as the builder asks for them.
const stacks: [number, number][] = [];
const was = Roofscape.prototype.stack;
Roofscape.prototype.stack = function (this: Roofscape, ...a: Parameters<typeof was>) { stacks.push([a[0][0], a[0][1]]); return was.apply(this, a); };
const t = realTownData();
const b = buildTown();
const ground = drawnGroundOf(t);
const finishName = Object.fromEntries(Object.entries(FINISH).map(([k, v]) => [v, k]));
const cells = new Map<string, Piece[]>();
const C = 6;
for (const p of b.pieces) {
  const m = [(p.p0[0] + p.p1[0]) / 2, (p.p0[1] + p.p1[1]) / 2];
  const k = `${Math.floor(m[0]! / C)},${Math.floor(m[1]! / C)}`;
  (cells.get(k) ?? cells.set(k, []).get(k)!).push(p);
}
const shops = new Set(b.shops.map((s) => s.num));
const added = [...BUILDINGS_1967, ...SANDQUAY_BUILDINGS].map((x) => x.r[0]!);
const used = new Set<Piece>();
const surfaces: Surfaces = { surfaceAt: (e, n) => t.net.surfaceAt(e, n, false, 'ground'), groundAt: t.groundAt };
const inside = (r: readonly (readonly [number, number])[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i]![1] > y !== r[j]![1] > y && x < ((r[j]![0] - r[i]![0]) * (y - r[i]![1])) / (r[j]![1] - r[i]![1]) + r[i]![0]) c = !c;
  return c;
};
const near = new Map<string, (typeof b.houses)[number][]>();
for (const h of b.houses) {
  const es = h.ring.map((p) => p[0]), ns = h.ring.map((p) => p[1]);
  for (let i = Math.floor(Math.min(...es) / 20); i <= Math.floor(Math.max(...es) / 20); i++) for (let k = Math.floor(Math.min(...ns) / 20); k <= Math.floor(Math.max(...ns) / 20); k++) (near.get(`${i},${k}`) ?? near.set(`${i},${k}`, []).get(`${i},${k}`)!).push(h);
}
const covered = (x: number, y: number) => (near.get(`${Math.floor(x / 20)},${Math.floor(y / 20)}`) ?? []).some((h) => inside(h.ring, x, y));
// The roofs' triangles by square, for whether a roof slopes and how many ways.
const tris = new Map<string, typeof b.roofs>();
for (const r of b.roofs) {
  const k = `${Math.floor((r.a[0]! + r.b[0]! + r.c[0]!) / 30)},${Math.floor((r.a[1]! + r.b[1]! + r.c[1]!) / 30)}`;
  (tris.get(k) ?? tris.set(k, []).get(k)!).push(r);
}
function roofOf(ring: readonly (readonly [number, number])[], e: number, n: number) {
  let flat = 0, sloped = 0;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const r of tris.get(`${Math.floor(e / 10) + i},${Math.floor(n / 10) + j}`) ?? []) {
    const cx = (r.a[0]! + r.b[0]! + r.c[0]!) / 3, cy = (r.a[1]! + r.b[1]! + r.c[1]!) / 3;
    if (!inside(ring, cx, cy)) continue;
    const u = [0, 1, 2].map((k) => r.b[k]! - r.a[k]!), v = [0, 1, 2].map((k) => r.c[k]! - r.a[k]!);
    const nz = u[0]! * v[1]! - u[1]! * v[0]!;
    const nx = u[1]! * v[2]! - u[2]! * v[1]!, ny = u[2]! * v[0]! - u[0]! * v[2]!;
    if (Math.hypot(nx, ny) > 0.08 * Math.abs(nz)) sloped += Math.abs(nz) / 2;
    else flat += Math.abs(nz) / 2;
  }
  return { flat: Math.round(flat), sloped: Math.round(sloped) };
}
const rows = b.houses.map((h) => {
  const r = h.ring;
  const e = r.reduce((a, p) => a + p[0], 0) / r.length;
  const n = r.reduce((a, p) => a + p[1], 0) / r.length;
  const area = Math.abs(r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * p[1], 0)) / 2;
  const f = t.features.buildings[h.idx]!;
  let front = 0, faces = 0, doors = 0, streetDoors = 0, foot = 0, over = 0, windowed = 0;
  const walls: Record<string, number> = {};
  for (let i = 0; i < r.length; i++) {
    const a = r[i]!, q = r[(i + 1) % r.length]!;
    const L = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (L < 0.3) continue;
    const ue = (q[0] - a[0]) / L, un = (q[1] - a[1]) / L;
    if (L > 1.5 && !covered(a[0] + (ue * L) / 2 + un * 0.5, a[1] + (un * L) / 2 - ue * 0.5) && wallFace(surfaces, a, q).street) front += L;
    const seen = new Set<Piece>();
    for (let s = 0; s <= L + 3; s += 3) {
      const x = a[0] + ue * Math.min(s, L), y = a[1] + un * Math.min(s, L);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const p of cells.get(`${Math.floor(x / C) + dx},${Math.floor(y / C) + dy}`) ?? []) {
        if (seen.has(p) || used.has(p)) continue;
        const me = (p.p0[0] + p.p1[0]) / 2 - a[0], mn = (p.p0[1] + p.p1[1]) / 2 - a[1];
        const al = me * ue + mn * un;
        if (Math.abs(me * un - mn * ue) > 0.06 || al < 0 || al > L || Math.abs(p.datum - h.datum) > 0.02) continue;
        seen.add(p);
      }
    }
    for (const p of seen) {
      used.add(p);
      const l = Math.hypot(p.p1[0] - p.p0[0], p.p1[1] - p.p0[1]);
      faces += l;
      const name = finishName[p.finish] ?? String(p.finish);
      walls[name] = (walls[name] ?? 0) + l;
      if (p.flag >= 0.5) windowed += l;
      if (p.doors > 0) doors++;
      if (p.flags & FLAG.street) { if (p.doors > 0) streetDoors++; }
      // The wall's foot against the ground as drawn, half a metre out: a gap under it (foot), or earth over the ground it was drawn for (over).
      if (l < 1.5) continue;
      for (const qd of p.quads) {
        const ql = Math.hypot(qd.b[0] - qd.a[0], qd.b[1] - qd.a[1]);
        if (ql < 0.4) continue;
        const x = (qd.a[0] + qd.b[0]) / 2 + un * 0.5, y = (qd.a[1] + qd.b[1]) / 2 - ue * 0.5;
        if (covered(x, y)) continue;
        const g = ground(x, y);
        foot = Math.max(foot, (qd.ba + qd.bb) / 2 - g);
        over = Math.max(over, g - ((qd.ga ?? p.g0) + (qd.gb ?? p.g1)) / 2);
      }
    }
  }
  const parts = kingswearParts(f);
  const trade = tradeOf(h.num, h.house);
  const isAdded = added.some((p) => f.r.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01));
  const by = h.landmark || landmarkFor(f.r) ? 'landmark' : h.listed || listedHouse(h.num) ? 'listed' : parts ? 'block' : isAdded ? 'added' : trade ? 'trade' : h.line ? 'street' : shops.has(h.num) ? 'shop' : 'number';
  const has = h.eaves - h.datum;
  return {
    k: h.num, house: h.house ?? null, part: h.part ?? null, e: +e.toFixed(1), n: +n.toFixed(1), by, line: h.line, shop: shops.has(h.num), trade: trade?.trade, kind: h.kind, name: h.name, area: Math.round(area),
    storeys: Math.max(1, rowsUnder(has, h.storey)), eaves: h.level === undefined ? undefined : +(h.eaves - h.level).toFixed(1), high: +has.toFixed(1), roof: h.shape, rise: +(h.top - h.eaves).toFixed(1),
    wall: h.finish === undefined ? undefined : finishName[h.finish], walls: Object.fromEntries(Object.entries(walls).map(([k, v]) => [k, Math.round(v)])), front: +front.toFixed(1), open: +faces.toFixed(1), windowed: +windowed.toFixed(1), doors, streetDoors, street: h.main >= 0, foot: +foot.toFixed(2), over: +over.toFixed(2), play: inPlay(e, n),
    drawn: roofOf(r, e, n), stacks: stacks.filter(([x, y]) => Math.abs(x - e) < 60 && Math.abs(y - n) < 60 && inside(r, x, y)).length, corners: r.length, ring: r.map((p) => [+p[0].toFixed(1), +p[1].toFixed(1)]), ridge: f.d,
    level: h.level ?? null, floors: f.f ?? null, datum: +h.datum.toFixed(2), storey: +h.storey.toFixed(2), data: { b: +f.b.toFixed(1), e: f.e, t: +f.t.toFixed(1) },
  };
});
const sunk = sunkenHouses(b, t);
const g = gaps(b);
writeFileSync(out, JSON.stringify({ rows, sunk, sunkCounts: sunkenCounts(sunk), holes: { holed: g.holed, area: g.area, where: g.where }, pieces: b.pieces.length, matched: used.size, jobs: b.jobs.length, roofs: b.roofs.length }));
console.log('houses', rows.length, 'jobs', b.jobs.length, 'pieces', b.pieces.length, 'matched', used.size, 'sunk', JSON.stringify(sunkenCounts(sunk)), 'holes', g.holed, g.area);
