/**
 * A house on a hillside stands on a shelf cut for it (src/render/layout67/hillCut.ts; owner, 14 Dec 2026: "Houses on
 * hills seem to appear buried into the hill at the rear of the house."). The rule on a hill made for the test; the
 * real town's walls are measured in tests/fabric/facadeAudit.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { HILL_CUT, cutBehindHouses, roadPoints, type CutBuilding } from '../../src/render/layout67/hillCut';

const G = { e0: 0, n0: 0, cell: 4, nx: 30, ny: 30 };
/** A hill rising to the north at `slope` (m a metre), from 10 m ODN at n = 0. */
const hill = (slope: number) => {
  const v = new Float32Array(G.nx * G.ny);
  for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) v[j * G.nx + i] = 10 + (j + 0.5) * G.cell * slope;
  return v;
};
const at = (v: Float32Array, e: number, n: number) => {
  const x = e / G.cell - 0.5;
  const y = n / G.cell - 0.5;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const k = j * G.nx + i;
  return (v[k]! * (1 - fx) + v[k + 1]! * fx) * (1 - fy) + (v[k + G.nx]! * (1 - fx) + v[k + G.nx + 1]! * fx) * fy;
};
/** A house 8 m wide and `deep` m deep with its front at n = 40, its base at the ground there. */
const house = (slope: number, deep: number, height: number, e = 50): CutBuilding => {
  const b = 10 + 40 * slope;
  return { r: [[e, 40], [e + 8, 40], [e + 8, 40 + deep], [e, 40 + deep]], b, t: b + height + 2, e: b + height };
};
const none = () => false;

describe('a shelf cut behind a house on a hill (hillCut)', () => {
  it('leaves a house on the level, and a house on a gentle slope, alone', () => {
    for (const slope of [0, 0.15]) {
      const v = hill(slope);
      const was = Float32Array.from(v);
      const done = cutBehindHouses(G, v, [house(slope, 9, 5.5)], none);
      expect(done.points, `slope ${slope}`).toBe(0);
      expect(v).toEqual(was);
    }
  });

  it('shows a storey of the back wall on a steep hill, and never digs under the front', () => {
    for (const slope of [0.4, 0.5, 0.7]) {
      const v = hill(slope);
      const was = Float32Array.from(v);
      const h = house(slope, 10, 5.5);
      // Before: the ground at the back wall is at the eaves or over them.
      expect(at(was, 54, 50.2) - (h.e! - HILL_CUT.show), `slope ${slope}`).toBeGreaterThan(1);
      const done = cutBehindHouses(G, v, [h], none);
      expect(done.houses).toBe(1);
      // After: along the back wall and both sides, the ground is a storey under the eaves (a grid cell's slack).
      for (let e = 50; e <= 58; e += 1) expect(h.e! - at(v, e, 50.4), `back wall at e ${e}, slope ${slope}`).toBeGreaterThan(HILL_CUT.show - 0.35);
      for (let n = 40; n <= 50; n += 1) for (const e of [49.6, 58.4]) expect(h.e! - at(v, e, n), `side at n ${n}`).toBeGreaterThan(HILL_CUT.show - 0.35);
      // Nothing is lowered below the lowest ground at its walls, nothing is raised, and the hill 8 m off is as it was.
      const low = Math.min(...[50, 54, 58].map((e) => at(was, e, 40)));
      for (let k = 0; k < v.length; k++) {
        expect(v[k]!).toBeLessThanOrEqual(was[k]!);
        if (v[k]! < was[k]!) expect(v[k]!).toBeGreaterThanOrEqual(low - 1e-6);
      }
      for (let e = 30; e <= 80; e += 5) expect(at(v, e, 62)).toBeCloseTo(at(was, e, 62), 6);
      for (let n = 20; n <= 70; n += 5) expect(at(v, 38, n)).toBeCloseTo(at(was, 38, n), 6);
    }
  });

  it('leaves the ground a road has set, a shed, and a house truly deep in its hill', () => {
    const slope = 0.6;
    const h = house(slope, 10, 5.5);
    // A road along the back: every point north of n = 50 was set by it.
    const before = hill(slope);
    const after = Float32Array.from(before);
    for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) if ((j + 0.5) * G.cell > 50) after[j * G.nx + i]! += 0.01;
    const v = Float32Array.from(after);
    cutBehindHouses(G, v, [h], roadPoints(before, after));
    for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) if ((j + 0.5) * G.cell > 50) expect(v[j * G.nx + i]).toBe(after[j * G.nx + i]);
    // A shed (under HILL_CUT.minArea) is no house.
    const w = hill(slope);
    const shed: CutBuilding = { r: [[50, 40], [54, 40], [54, 44], [50, 44]], b: 34, t: 36.5 };
    expect(cutBehindHouses(G, w, [shed], none).points).toBe(0);
    // A point is never lowered by more than HILL_CUT.deepest.
    const x = hill(1.2);
    const tall = house(1.2, 14, 4);
    const was = Float32Array.from(x);
    const done = cutBehindHouses(G, x, [tall], none);
    expect(done.deepest).toBeLessThanOrEqual(HILL_CUT.deepest + 1e-6);
    for (let k = 0; k < x.length; k++) expect(was[k]! - x[k]!).toBeLessThanOrEqual(HILL_CUT.deepest + 1e-4);
  });

  it('gives two houses side by side each its own shelf, whichever is asked first', () => {
    const slope = 0.5;
    const a = house(slope, 10, 5.5, 50);
    const b = house(slope, 10, 7.5, 58);
    const v1 = hill(slope);
    const v2 = hill(slope);
    cutBehindHouses(G, v1, [a, b], none);
    cutBehindHouses(G, v2, [b, a], none);
    expect(v1).toEqual(v2);
    expect(a.e! - at(v1, 54, 50.4)).toBeGreaterThan(HILL_CUT.show - 0.35);
  });
});
