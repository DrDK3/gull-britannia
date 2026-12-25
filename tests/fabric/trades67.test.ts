/**
 * (trades, O-104) The shops and offices whose trade the record names (src/render/fabric/trades67.ts): each has it, on the wall
 * its line gives, with a door; and nothing else in the town has changed by it. `shopsDealt.json` is every shop as built on
 * 3c22f9e, without the first of them: its number, trade, look, door and the length of its fronts.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLAG } from '../../src/render/fabric/facade';
import { TRADES, TRADE_LIST } from '../../src/render/fabric/shops';
import { SHUT, TRADES_1967, tradeCode, tradeOf } from '../../src/render/fabric/trades67';
import { buildTown } from './facadeAudit';
import dealt from './shopsDealt.json';

type Row = [number, number, number, [number, number], number];
const before = dealt as Row[];
const B = buildTown();
const fronts = B.tradeFronts!.fronts;
const shopOf = (k: number) => B.shops.find((s) => s.num === k);

const near = (a: readonly [number, number], p: readonly [number, number], q: readonly [number, number]) => {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const t = Math.max(0, Math.min(1, ((a[0] - p[0]) * dx + (a[1] - p[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a[0] - p[0] - t * dx, a[1] - p[1] - t * dy);
};

describe("the record's trades (src/render/fabric/trades67.ts)", () => {
  it('names each house once, by a trade there is, and says where it read it', () => {
    const seen = new Set<string>();
    for (const t of TRADES_1967) {
      const key = `${t.k}/${t.house ?? '-'}`;
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
      if (t.trade) expect(tradeCode(t.trade), t.trade).toBeGreaterThan(0);
      expect(t.where.length).toBeGreaterThan(10);
      expect(tradeOf(t.k, t.house)).toBe(t);
    }
  });

  it('changes no other shop: every one has the trade, look, door and fronts it had, and none is made or unmade', () => {
    expect(B.shops.map((s) => s.num)).toEqual(before.map((r) => r[0]));
    const changed: number[] = [];
    B.shops.forEach((s, i) => {
      const [num, trade, look, door, len] = before[i]!;
      const line = tradeOf(num);
      const own = line && (line.trade || line.faces);
      // What chance deals is as it was for every shop, named or not.
      expect([s.dealt?.trade ?? s.trade, s.dealt?.look ?? s.look], `dealt ${num}`).toEqual([trade, look]);
      if (s.trade !== trade || s.look !== look) changed.push(num);
      if (own) return;
      expect([s.trade, s.look, [s.door!.edge, s.door!.k]], `shop ${num}`).toEqual([trade, look, door]);
      expect(s.edges.reduce((a, [p, q]) => a + Math.hypot(q[0] - p[0], q[1] - p[1]), 0), `fronts of ${num}`).toBeCloseTo(len, 1);
    });
    const lines = TRADES_1967.filter((t) => t.trade && before.some((r) => r[0] === t.k)).map((t) => t.k);
    expect([...changed].sort((a, b) => a - b)).toEqual([...lines].sort((a, b) => a - b));
  });

  it('gives each named house its trade, on the walls its line gives, with a door', () => {
    for (const t of TRADES_1967) {
      if (t.on) {
        const own = fronts.filter((f) => f.k === t.k);
        expect(own.map((f) => TRADES[f.trade - 1])).toEqual(t.on.fronts.map((f) => f.trade));
        continue;
      }
      if (t.faces) {
        const f = fronts.find((x) => x.k === t.k && (t.house === undefined || x.house === t.house));
        expect(f, `${t.k}`).toBeDefined();
        expect(f!.trade).toBe(t.trade ? tradeCode(t.trade) : SHUT);
        expect(f!.edges.length).toBeGreaterThanOrEqual(t.faces.length); // (a wall may be in two pieces)
        expect(f!.door, `door of ${t.k}`).toBeDefined();
      } else if (t.trade) {
        expect(shopOf(t.k)?.trade, `${t.k}`).toBe(tradeCode(t.trade));
        expect(shopOf(t.k)?.door).toBeDefined();
      }
    }
  });

  it('makes no two neighbours alike, of all the fronts drawn, and keeps white tiles for meat and fish', () => {
    type F = { num: number; trade: number; look: number; edges: readonly (readonly [readonly [number, number], readonly [number, number]])[] };
    const all: F[] = [...B.shops.filter((s) => !fronts.some((f) => f.num === s.num)), ...fronts];
    const alike: string[] = [];
    all.forEach((a, i) => {
      const t = TRADE_LIST[a.trade - 1];
      if (t && a.look < 32) expect((a.look & 3) === 3, `${a.num} ${t.word}`).toBe('tiles' in t && !!t.tiles);
      for (const b of all.slice(i + 1)) {
        if (!a.edges.some(([p, q]) => b.edges.some(([r, s]) => near(p, r, s) < 2.5 || near(q, r, s) < 2.5 || near(r, p, q) < 2.5 || near(s, p, q) < 2.5))) continue;
        if (a.trade === b.trade) alike.push(`${a.num} and ${b.num} are both ${TRADES[a.trade - 1]}`);
        else if ((a.look & 31) === (b.look & 31)) alike.push(`${a.num} and ${b.num} have one look`);
      }
    });
    expect(alike).toEqual([]);
  });

  it('is drawing only: the sheets stand on their walls, and the rest is in meshes the bake leaves out', async () => {
    const { notSolid } = await import('../../src/gull/view/heightCapture');
    const names = ['trade-fronts', 'trade-lettering'];
    const meshes = B.fixed.children.filter((m) => names.includes(m.name)) as THREE.Mesh[];
    expect(meshes.map((m) => m.name).sort()).toEqual(names);
    for (const m of meshes) expect(notSolid(m.name)).toBe(true);
    // Each sheet is within a hand of the wall it is on.
    const wall = (e: number, n: number) => Math.min(...B.pieces.map((p) => near([e, n], p.p0, p.p1)));
    const P = meshes.find((m) => m.name === 'trade-fronts')!.geometry.getAttribute('position');
    for (let i = 0; i < P.count; i += 6) expect(wall(P.getX(i), -P.getZ(i))).toBeLessThan(0.08);
    // And the flags of a street's front, without a painted eaves board across its head.
    const F = meshes.find((m) => m.name === 'trade-fronts')!.geometry.getAttribute('aFace');
    for (let i = 0; i < F.count; i++) expect(F.getY(i)).toBe(FLAG.street | FLAG.noBoard);
  });
});
