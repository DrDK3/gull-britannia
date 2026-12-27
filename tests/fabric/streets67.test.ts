import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { FINISH } from '../../src/render/fabric/facade';
import { KEEPS_HEIGHT, LEAST_AREA_M2, NOT_HOUSES, STREETS_1967, STREET_HOUSES, ringAreaOf, streetLine, type WallKind } from '../../src/render/fabric/streets67';
import { buildTown } from './facadeAudit';
import { rowsUnder } from '../../src/render/fabric/streetFit';
import { M1 } from '../../src/gull/game/m1';
import { M3 } from '../../src/gull/game/m3';
import { realTown } from '../gull/realtown';
import { realTownData } from './realData';

/**
 * Gull Britannia: (storeys) the table of streets (src/render/fabric/streets67.ts) against the town as built: the ordinary
 * houses have their street's walling and storeys, and no building's number, shop or trade has moved by it.
 */
const town = buildTown();
const ordinary = town.houses.filter((h) => h.line && !h.listed && !h.landmark);

const inside = (ring: readonly (readonly [number, number])[], e: number, n: number): boolean => {
  let on = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i]!, ring[j]!];
    if (a[1] > n !== b[1] > n && e < ((b[0] - a[0]) * (n - a[1])) / (b[1] - a[1]) + a[0]) on = !on;
  }
  return on;
};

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

describe('the storeys of a street', () => {
  it('are at least its line’s on every ordinary house, but the few with a reason', () => {
    const short: string[] = [];
    for (const h of ordinary) {
      const least = streetLine(h.line!)?.least;
      if (!least || h.main < 0 || h.kept || KEEPS_HEIGHT[h.num] || NOT_HOUSES.test(h.kind ?? '') || ringAreaOf(h.ring) < LEAST_AREA_M2) continue;
      const rows = rowsUnder(h.eaves - h.datum, h.storey);
      if (rows < least.storeys) short.push(`${h.num} (${h.line}): ${rows} of ${least.storeys}, ${(h.eaves - h.level!).toFixed(1)} m`);
    }
    // Two houses of a stepped terrace of eighteen on the hill, their ground floors let into it: one row to the lane.
    expect(short.filter((x) => !/^116507[23] /.test(x))).toEqual([]);
    for (const k of Object.keys(KEEPS_HEIGHT)) expect(town.houses.some((h) => h.num === +k), k).toBe(true);
  });
  it('never lower a house, and leave every listed house, landmark and perch as it was', () => {
    for (const h of town.houses) {
      expect(h.eaves - h.was, `${h.num}`).toBeGreaterThanOrEqual(-1e-6);
      if (h.listed || h.kept) expect(h.eaves, `${h.num}`).toBeCloseTo(h.was, 6);
    }
  });
});

describe('the sight lines the files play by', () => {
  const W = realTown();
  type V = readonly [number, number, number];
  const raised = town.houses.filter((h) => h.eaves > h.was + 0.01);
  /** The raised houses between two points: those whose roof, as a block to its ridge and half a metre over it, meets the line and as it was did not. */
  const between = (a: V, b: V): string[] => {
    const out: string[] = [];
    for (const h of raised) {
      let low = Infinity;
      for (let i = 0; i <= 400; i++) {
        const t = i / 400;
        if (inside(h.ring, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) low = Math.min(low, a[2] + (b[2] - a[2]) * t);
      }
      if (low < h.top + 0.5 && low >= h.top - (h.eaves - h.was)) out.push(`${h.num}: ridge ${h.top.toFixed(1)}, line ${low.toFixed(1)}`);
    }
    return out;
  };
  const foot = (p: { e: number; n: number }, up: number): V => [p.e, p.n, W.footAt(p.e, p.n) + up];
  // The Boat Float, its mud and the boats lying on it.
  const float: V[] = [];
  for (let e = M3.float.eMin + 2; e < M3.float.eMax; e += 5) for (let n = M3.float.nMin + 2; n < M3.float.nMax; n += 5) for (const h of [0.5, 2.5]) float.push([e, n, h]);
  const sorokin = foot(M3.tower, 1.8 + 1.65);
  it('are clear in File 3: the tower to the Boat Float and to the nest, and the nest to the float', () => {
    const nest = foot(M3.nest, 0.4);
    expect(float.flatMap((p) => between(sorokin, p))).toEqual([]);
    expect(between(sorokin, nest)).toEqual([]);
    expect(float.flatMap((p) => between(nest, p))).toEqual([]);
  });
  it('are clear in File 1: the nest to its first perch, and the fort’s wall to the table', () => {
    expect(between(foot(M1.nest, 0.4), foot(M1.stationRoof, 0.4))).toEqual([]);
    for (const up of [0.8, 1.6]) expect(between(foot(M1.fortParapet, 0.4), foot(M1.table, up))).toEqual([]);
  });
});

describe('what the table must not move', () => {
  it('makes and unmakes no shop, and changes no trade or front', () => {
    // (A raised house’s door is where its floors, agreed with its neighbours’, put it: a bay along on twelve or so.)
    for (const x of town.shops) expect(x.door, `shop ${x.num}`).toBeDefined();
    // (trades) What chance dealt: the record's own trades are laid over it (src/render/fabric/trades67.ts, trades67.test.ts).
    const list = town.shops.map((s) => [s.num, s.dealt?.trade ?? s.trade, s.dealt?.look ?? s.look]);
    expect({ shops: list.length, sha: createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 16) }).toEqual({ shops: 150, sha: 'fd53600bc6f78824' });
  });
  it('renumbers no building', () => {
    // (5,971 until the buildings that were something else in 1967 were drawn as what they were: docs/1967/was67.md)
    // handoff: (fronts, R-1) 5,962 until York House and No. 1 the Quay were drawn as the two houses they are: two parts of
    // building 3112, each under its number. Every other entry is as it was.
    // (blocks, D371) And 5,963 until four blocks were drawn as twelve ranges, each under its building's number.
    // (roofs12) And 5,971 until the thirteen of Townstal's 1970s were taken out (LATER_AT); every other entry keeps its number, its house
    // and its part, and only its place in the list (`idx`) closes up behind them.
    // (plots12) And 5,958 until one block on Victoria Road was taken out and five were drawn as fourteen ranges, under their numbers.
    // (noss2, D517) And 5,966 until seven of today's outlines at Noss were taken out (3172, 3173, 3190, 3605, 3606, 3619, 3622): the
    // others keep their numbers and close up.
    // (level12, H-1) A level row's houses (src/render/fabric/levelRows.ts) are read here as the one building they were: the list is
    // then as it was before any row was cut, number by number.
    const list = town.houses.filter((h) => !h.stand || h.house === 0).map((h) => [h.num, h.idx, h.stand ? undefined : h.house, h.part]);
    expect({ houses: list.length, sha: createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0, 16) }).toEqual({ houses: 5959, sha: '6349c3868b2416e5' });
  });
});
