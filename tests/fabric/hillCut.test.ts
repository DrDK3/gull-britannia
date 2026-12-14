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
    // A road along the back: every point north of n = 50 is within its reach, lowered by it or not.
    const after = hill(slope);
    const reached = new Uint8Array(after.length);
    for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) if ((j + 0.5) * G.cell > 50) reached[j * G.nx + i] = 1;
    const v = Float32Array.from(after);
    cutBehindHouses(G, v, [h], roadPoints(reached));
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

  it('never undermines the house above: the ground beside it stays at its ground floor', () => {
    const slope = 0.5;
    // A low house, and a house 6 m up the hill behind it whose ground floor is the ground at its own front (n = 56).
    const lower = house(slope, 10, 3);
    const datum = 10 + 56 * slope;
    const upper: CutBuilding = { r: [[50, 56], [58, 56], [58, 64], [50, 64]], b: datum, t: datum + 8, e: datum + 6, datum };
    const alone = hill(slope);
    cutBehindHouses(G, alone, [lower], none);
    // Alone, the low house's shelf takes the ground before the upper house's front down by 2 m and more.
    expect(at(hill(slope), 54, 55.2) - at(alone, 54, 55.2)).toBeGreaterThan(2);
    for (const order of [[lower, upper], [upper, lower]]) {
      const v = hill(slope);
      const was = Float32Array.from(v);
      cutBehindHouses(G, v, order, none);
      // With it there, the ground before its front is as the hill left it, whichever is asked first,
      for (let e = 51; e <= 57; e += 2) expect(at(v, e, 55.2), `e ${e}`).toBeCloseTo(at(was, e, 55.2), 5);
      // and the low house still has more of its back wall showing than the hill left it.
      expect(at(v, 54, 50.4)).toBeLessThan(at(was, 54, 50.4) - 0.5);
    }
  });

  it('stands a house on the ground its lowest walls stand on, not on one corner over a bank', () => {
    // A level quay at 3.4 m with the foreshore beyond e = 60, and a low house whose east corner overhangs the edge.
    const v = new Float32Array(G.nx * G.ny);
    for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) v[j * G.nx + i] = (i + 0.5) * G.cell > 60 ? 0.5 : 3.4;
    const was = Float32Array.from(v);
    const shed: CutBuilding = { r: [[30, 40], [59.5, 40], [59.5, 48], [30, 48]], b: 0.5, t: 6.5, e: 5 };
    // Its eaves less HILL_CUT.show is under the quay: on the lowest point of its outline the quay round it was dug away.
    expect(cutBehindHouses(G, v, [shed], none).points).toBe(0);
    expect(v).toEqual(was);
    // Nor is any shelf cut under the river walls' tops (HILL_CUT.floor).
    const w = hill(0.5);
    for (let k = 0; k < w.length; k++) w[k] = w[k]! - 28;
    const low = Float32Array.from(w);
    cutBehindHouses(G, w, [{ r: [[50, 40], [58, 40], [58, 50], [50, 50]], b: 2, t: 6, e: 4 }], none);
    for (let k = 0; k < w.length; k++) if (w[k]! < low[k]!) expect(w[k]!).toBeGreaterThanOrEqual(HILL_CUT.floor - 1e-6);
  });
});
