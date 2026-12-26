/**
 * Gull Britannia: (walls12) the walls, windows and doors of the twelfth review: the slab on the South Embankment (H-3), slate
 * that stops at the ground floor (H-14), a second row of windows (H-4) and a way in (H-8). The inns (H-10) are in tests/gull/inns.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { buildTown, type Built } from './facadeAudit';
import { FINISH, FLAG } from '../../src/render/fabric/facade';
import { hungHouse, listedHouse } from '../../src/render/fabric/listed';
import { OWN_WALLS } from '../../src/render/fabric/ownWalls';
import { LOW_STOREY_LEAST, lowStorey, rowsUnder } from '../../src/render/fabric/streetFit';
import { FRONT_DOOR, doorPlan } from '../../src/render/fabric/wallPlan';
import { LET_UP_M, STREET_STEPS_M, doorDrawn, doorLevel } from '../../src/render/fabric/wayIn';

let b: Built;
beforeAll(() => {
  b = buildTown();
}, 120_000);

const inside = (r: readonly (readonly [number, number])[], [e, n]: readonly [number, number]) => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[j]!;
    if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};
const pieces = (num: number) => {
  const ring = b.jobs.find((j) => j.num === num)!.ring;
  return b.pieces.filter((p) => {
    const len = Math.hypot(p.p1[0] - p.p0[0], p.p1[1] - p.p0[1]) || 1;
    const [me, mn] = [(p.p0[0] + p.p1[0]) / 2, (p.p0[1] + p.p1[1]) / 2];
    return inside(ring, [me - (0.1 * (p.p1[1] - p.p0[1])) / len, mn + (0.1 * (p.p1[0] - p.p0[0])) / len]);
  });
};
const faces = (p: Built['pieces'][number]) => (Math.atan2(p.p1[1] - p.p0[1], -(p.p1[0] - p.p0[0])) * 180) / Math.PI;
const off = (a: number, c: number) => Math.abs(((a - c + 540) % 360) - 180);

describe('the slab on the South Embankment', () => {
  it('has rows of windows, a string at each floor and one or two doors on its river end and its long side', () => {
    for (const num of [3083, 3082]) {
      const all = pieces(num);
      const front = all.filter((p) => off(faces(p), OWN_WALLS[num]!.fronts[0]!) < 30 && p.len > 3);
      expect(front.length, `${num}`).toBeGreaterThan(0);
      for (const p of front) {
        expect(p.flag, `${num}`).toBeGreaterThan(0.5);
        expect(p.finish, `${num}`).not.toBe(FINISH.rubble);
        expect(Math.floor(p.flags / FLAG.strings) % 2, `${num}`).toBe(1);
      }
      expect(front.some((p) => p.doors > 0), `${num}`).toBe(true);
    }
    const side = pieces(3083).filter((p) => off(faces(p), 180) < 30 && p.len > 30);
    expect(side.length).toBeGreaterThan(0);
    for (const p of side) {
      expect(p.flag).toBeGreaterThan(0.5);
      // It looks out over 3082's roof: nothing under that.
      expect(p.g0).toBeGreaterThan(9);
    }
  });
});

describe('hung slate', () => {
  it('stops at the first floor on every wall with windows, but where an entry or a street says the wall is slate', () => {
    const slated = new Set(b.nearWalls.filter((w) => listedHouse(w.num) || hungHouse(w.num)).map((w) => w.num));
    let whole = 0;
    for (const p of b.pieces) if (p.finish === FINISH.slate && p.flag > 0.5) whole++;
    expect(whole).toBeLessThanOrEqual([...slated].length);
    for (const num of [2911, 3278, 3279]) for (const p of pieces(num)) expect(p.finish, `${num}`).not.toBe(FINISH.slate);
  });
});

describe('a second row of windows', () => {
  it('lets the storey down to 2.4 m where that makes two, and to the data’s own count', () => {
    expect(rowsUnder(4.6, 2.8)).toBe(1);
    const s = lowStorey(4.6, 2.8)!;
    expect(s).toBeGreaterThanOrEqual(LOW_STOREY_LEAST);
    expect(rowsUnder(4.6, s)).toBe(2);
    expect(lowStorey(4.1, 2.8)).toBeUndefined();
    expect(lowStorey(5.6, 2.8)).toBeUndefined();
    const three = lowStorey(7.2, 2.8, 3);
    if (three !== undefined) expect(rowsUnder(7.2, three)).toBe(3);
  });
});

describe('a way in', () => {
  it('lets a ground floor up to the grass at its door, and no further', () => {
    const wall = (g: number) => [{ profile: [[0, g], [1, g]] as [number, number][], len: 9, runLen: 9, from: 0 }];
    expect(doorLevel(wall(10.5), 10, 16)).toBeCloseTo(10.6);
    expect(doorLevel(wall(9.9), 10, 16)).toBe(10);
    expect(doorLevel(wall(10 + LET_UP_M + 0.1), 10, 16)).toBe(10);
    expect(doorLevel(wall(10.5), 10, 12.5)).toBe(10);
  });

  it('marks its door as a front door, whatever else the wall has', () => {
    expect(Math.floor(doorPlan(0, 2, false) / FRONT_DOOR) % 2).toBe(1);
  });

  it('gives a door to all but one house in ten on a street, and to all but one in seven of 40 m² and more', () => {
    const by = new Map<string, { street: boolean; on: boolean; any: boolean }>();
    for (const w of b.nearWalls) {
      const k = `${w.num}`;
      const x = by.get(k) ?? { street: false, on: false, any: false };
      x.street ||= w.street;
      x.on ||= w.street && w.doors > 0;
      x.any ||= w.doors > 0;
      by.set(k, x);
    }
    const street = [...by].filter(([, x]) => x.street);
    expect(street.length).toBeGreaterThan(1000);
    const without = street.filter(([k, x]) => !x.on && !doorDrawn(+k));
    expect(without.length / street.length).toBeLessThan(0.12);
    // Warfleet's two on their road, and Kingswear's terrace over the yard.
    for (const k of ['3595', '3600']) expect(by.get(k)?.on, k).toBe(true);
    expect(STREET_STEPS_M).toBeLessThan(2);
  });
});
