import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { FINISH } from '../../src/render/fabric/facade';
import { STREETS_1967, STREET_HOUSES, streetLine, type WallKind } from '../../src/render/fabric/streets67';
import { buildTown } from './facadeAudit';
import { realTownData } from './realData';

/**
 * Gull Britannia: (storeys) the table of streets (src/render/fabric/streets67.ts) against the town as built: the ordinary
 * houses have their street's walling and storeys, and no building's number, shop or trade has moved by it.
 */
const town = buildTown();
const ordinary = town.houses.filter((h) => h.line && !h.listed && !h.landmark);

describe('the table', () => {
  it('names each street once and roads that are in the data', () => {
    expect(new Set(STREETS_1967.map((s) => s.id)).size).toBe(STREETS_1967.length);
    const names = new Set(realTownData().roads.roads.flatMap((r) => (r.n ? [r.n.replace(/['’]/g, '').toLowerCase()] : [])));
    expect(STREETS_1967.filter((s) => s.roads.length && !s.roads.some((r) => names.has(r.replace(/['’]/g, '').toLowerCase()))).map((s) => s.id)).toEqual([]);
    for (const x of Object.values(STREET_HOUSES)) expect(streetLine(x.street), x.street).toBeDefined();
    // Every line has houses of its own.
    for (const s of STREETS_1967) expect(ordinary.some((h) => h.line === s.id), s.id).toBe(true);
  });
});

describe('the walling of a street', () => {
  // One count an outline: a terrace is of one walling. A garage has the town's.
  const outlines = [...new Map(ordinary.filter((h) => h.kind !== 'garage').map((h) => [h.idx, h])).values()];
  const kindOf: Record<number, WallKind> = { [FINISH.paint]: 'paint', [FINISH.stucco]: 'stucco', [FINISH.roughcast]: 'roughcast', [FINISH.rubble]: 'rubble', [FINISH.slate]: 'slate', [FINISH.slateAbove]: 'slateAbove' };
  it('has its line’s shares within one house and eight points in the hundred', () => {
    const out: string[] = [];
    for (const s of STREETS_1967) {
      if (!s.walls) continue;
      const of = outlines.filter((h) => h.line === s.id);
      const sum = Object.values(s.walls).reduce((a, x) => a + x, 0);
      // (Brick bare and brick painted are one finish.)
      const want = new Map<string, number>();
      for (const [k, x] of Object.entries(s.walls)) want.set(k === 'painted' ? 'brick' : k, (want.get(k === 'painted' ? 'brick' : k) ?? 0) + x / sum);
      const got = (k: string) => of.filter((h) => (h.finish === FINISH.brick ? 'brick' : kindOf[h.finish!]) === k).length;
      for (const [k, share] of want) {
        const off = Math.abs(got(k) - share * of.length);
        if (off > 1.5 + 0.08 * of.length) out.push(`${s.id}: ${got(k)} of ${of.length} ${k}, for ${(share * of.length).toFixed(1)}`);
      }
    }
    expect(out).toEqual([]);
  });
});

describe('what the table must not move', () => {
  it('makes and unmakes no shop, and changes no trade, front or door', () => {
    const list = town.shops.map((s) => [s.num, s.trade, s.look, s.door?.edge, s.door?.k]);
    expect({ shops: list.length, sha: createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 16) }).toEqual({ shops: 150, sha: 'a26df1146363f3de' });
  });
  it('renumbers no building', () => {
    const list = town.houses.map((h) => [h.num, h.idx, h.house, h.part]);
    expect({ houses: list.length, sha: createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 16) }).toEqual({ houses: 5971, sha: 'c2cdd8bf51cd89de' });
  });
});
