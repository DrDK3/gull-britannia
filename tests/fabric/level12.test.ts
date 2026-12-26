/**
 * Rows on level ground are drawn as their houses (level12, H-1: src/render/fabric/levelRows.ts), on the real town: which are
 * cut and how many houses each place has, that a house is inside the outline it is cut from and carries its number, and that
 * a row stands at one level, where the long house stood.
 */
import { describe, expect, it } from 'vitest';
import { ESTATE_WIDTH, KEPT_WHOLE, STREET_WIDTH, TOWNSTAL_E, UPPER_E } from '../../src/render/fabric/levelRows';
import { listedHouse } from '../../src/render/fabric/listed';
import { houseNumber, housesIn, planTerrace } from '../../src/render/fabric/terrace';
import { inKingswear } from '../../src/render/layout67/plan';
import { landmarkFor } from '../../src/render/landmarks';
import { buildTown } from './facadeAudit';
import { realTownData } from './realData';

type P = readonly [number, number];
const areaOf = (r: readonly P[]) => Math.abs(r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * p[1], 0)) / 2;
const awayFrom = (r: readonly P[], [e, n]: P): number => {
  let inside = false;
  let d = Infinity;
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length]!;
    if (a[1] > n !== b[1] > n && e < ((b[0] - a[0]) * (n - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const u = Math.max(0, Math.min(1, ((e - a[0]) * dx + (n - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(a[0] + dx * u - e, a[1] + dy * u - n));
  });
  return inside ? 0 : d;
};

describe('how many houses a level row is', () => {
  it('makes pairs and fours of an estate, and any number of a street', () => {
    expect(housesIn(14, ESTATE_WIDTH)).toBe(2);
    expect(housesIn(16.5, ESTATE_WIDTH)).toBe(2);
    expect(housesIn(24, ESTATE_WIDTH)).toBe(4);
    expect(housesIn(32, ESTATE_WIDTH)).toBe(6);
    expect(housesIn(9, ESTATE_WIDTH)).toBeUndefined();
    expect(housesIn(16.8, STREET_WIDTH)).toBe(3);
  });

  it('cuts a straight row square to its long walls though one end is stepped', () => {
    const ring: [number, number][] = [[0, 0], [30, 0], [30, 6], [27, 6], [27, 8], [0, 8]];
    const flat = { surfaceAt: () => undefined, groundAt: () => 10 };
    const t = planTerrace({ k: 5, r: ring, b: 10, t: 18, e: 15.6, s: 'g', d: 90, n: null, c: null, w: '000000' } as never, flat, { level: true, square: true, stand: true, width: ESTATE_WIDTH });
    if (typeof t === 'string') throw new Error(t);
    for (const h of t.houses) {
      h.ring.forEach((p, i) => {
        const q = h.ring[(i + 1) % h.ring.length]!;
        expect(Math.min(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]))).toBeLessThan(0.01);
      });
      expect([h.b, h.e]).toEqual([10, 15.6]);
    }
  });

  it('gives two houses of an estate one stack, on the wall between them', () => {
    const flat = { surfaceAt: () => undefined, groundAt: () => 10 };
    const stacks = (len: number, paired: boolean) => {
      const ring: [number, number][] = [[0, 0], [len, 0], [len, 6.5], [0, 6.5]];
      const t = planTerrace({ k: 5, r: ring, b: 10, t: 18, e: 15.6, s: 'g', d: 90, n: null, c: null, w: '0000' } as never, flat, { level: true, square: true, stand: true, width: ESTATE_WIDTH, paired });
      if (typeof t === 'string') throw new Error(t);
      return t.houses.map((h) => h.stack.filter(Boolean).length).join('');
    };
    expect(stacks(14, true)).toBe('10');
    expect(stacks(24, true)).toBe('1010');
    expect(stacks(24, false)).toBe('2110');
  });
});

describe('the rows of the real town', () => {
  const { features } = realTownData();
  const built = buildTown();
  const rows = new Map<number, typeof built.houses>();
  for (const h of built.houses) if (h.stand) rows.set(h.idx, [...(rows.get(h.idx) ?? []), h]);
  const level = [...rows];
  const east = (idx: number) => features.buildings[idx]!.r.reduce((a, p) => a + p[0], 0) / features.buildings[idx]!.r.length;

  it('has these many, by place', () => {
    const count = (from: number, to: number) => {
      const here = level.filter(([idx]) => east(idx) >= from && east(idx) < to);
      return [here.length, here.reduce((a, [, hs]) => a + hs.length, 0)];
    };
    const got = { townstal: count(-Infinity, TOWNSTAL_E), upper: count(TOWNSTAL_E, UPPER_E), rest: count(UPPER_E, Infinity) };
    console.log('level rows', JSON.stringify(got));
    expect(got).toEqual({ townstal: [161, 618], upper: [12, 41], rest: [40, 151] });
  });

  it('keeps every house inside its outline and under its number, and the outline whole between them', () => {
    for (const [idx, hs] of level) {
      const o = features.buildings[idx]!;
      expect(hs.map((h) => h.num)).toEqual(hs.map((_, i) => houseNumber(o.k ?? idx, i)));
      expect(Math.max(...hs.flatMap((h) => h.ring.map((p) => awayFrom(o.r, p as P))))).toBeLessThan(0.02);
      expect(hs.reduce((a, h) => a + areaOf(h.ring as P[]), 0) / areaOf(o.r)).toBeCloseTo(1, 2);
    }
  });

  it('stands a row at one level with one eaves, one ridge and one line of storeys', () => {
    for (const [idx, hs] of level) for (const h of hs) for (const k of ['datum', 'storey', 'eaves', 'top'] as const) expect(h[k], `${idx} ${k}`).toBeCloseTo(hs[0]![k], 6);
  });

  it('has no ridge higher over its eaves than its long house had, and half a roof over a flat top at most', () => {
    // (So nothing new stands in the jets' way: the rows over 26 m, 3019's ridge at 27.4 m the nearest the river, were so high before.)
    const flats: number[] = [];
    for (const [idx, hs] of level) {
      const o = features.buildings[idx]!;
      const rise = hs[0]!.top - hs[0]!.eaves;
      if (o.s === 'g' || o.s === 'h') expect(rise, `${idx}`).toBeLessThan(o.t - o.e! + 0.01);
      else {
        flats.push(o.k ?? idx);
        expect(rise / 2, `${idx}`).toBeLessThan(1.7);
      }
    }
    expect(flats.sort((x, y) => x - y)).toEqual([1086, 1088, 1110, 1432, 1944, 1971, 2025]);
  });

  it('makes no house too thin to be one', () => {
    for (const [idx, hs] of level) for (const h of hs) expect(areaOf(h.ring as P[]), `${idx}`).toBeGreaterThan(17);
  });

  it('keeps whole what it names, with a reason, and never a landmark or a listed house', () => {
    const cut = new Set(built.houses.filter((h) => h.house !== undefined).map((h) => features.buildings[h.idx]!.k ?? h.idx));
    for (const [k, why] of KEPT_WHOLE) {
      expect(cut.has(k), `${k}: ${why}`).toBe(false);
      expect(why.length).toBeGreaterThan(8);
    }
    for (const [idx] of level) {
      const o = features.buildings[idx]!;
      expect(landmarkFor(o.r)).toBeUndefined();
      expect(listedHouse(o.k ?? idx)).toBeUndefined();
      expect(o.r.every(([e, n]) => inKingswear(e, n))).toBe(false);
    }
  });
});
