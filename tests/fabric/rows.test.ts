import { describe, expect, it } from 'vitest';
import { MAX_DATUM_FIX, ROW_SLACK, Rows, windowRows } from '../../src/render/fabric/rows';

// Two houses on one level street front, the second going straight on from the first.
const first = { a: [0, 0] as const, b: [8, 0] as const, ground: 3.45, main: true };
const second = { a: [8, 0] as const, b: [16, 0] as const, ground: 3.45, main: true };

describe('storey lines along a row (src/render/fabric/rows.ts)', () => {
  it('counts the rows of windows a front shows', () => {
    // Datum at the pavement, eaves at 8.6 m: three storeys of 2.8 m, the top one's head under the eaves.
    expect(windowRows(0, 0, 2.8, 8.6)).toBe(3);
    // Eaves at 7.8 m: the top floor's window (its head 7.62 m up) is not 0.25 m under them.
    expect(windowRows(0, 0, 2.8, 7.9)).toBe(3);
    expect(windowRows(0, 0, 2.8, 7.8)).toBe(2);
    // The ground 1 m up the wall: the ground floor's sill would be in it.
    expect(windowRows(1, 0, 2.8, 8.6)).toBe(2);
  });

  it("takes the neighbour's datum and storey height when close to its own", () => {
    const rows = new Rows();
    rows.add([first], 0.3, 2.8);
    const r = rows.align([second], 0, 2.7, 9.5);
    expect(r.datum).toBeCloseTo(0.3);
    expect(r.storey).toBe(2.8);
  });

  it('keeps a house that stands apart', () => {
    const rows = new Rows();
    rows.add([first], MAX_DATUM_FIX + 0.5, 2.8);
    expect(rows.align([second], 0, 2.8, 9.5).datum).toBe(0);
  });

  // Southtown, a house with its eaves 7.9 m over its datum (owner's report: a front left blank): moving it 0.29 m
  // up to its neighbour's line pushed its top row of windows over the eaves and the front showed none.
  it('never costs a front a row of windows', () => {
    const rows = new Rows();
    rows.add([first], -0.91, 2.8);
    const own = -1.2;
    const eaves = own + 7.9;
    const r = rows.align([second], own, 2.8, eaves);
    expect(windowRows(second.ground, r.datum, r.storey, eaves)).toBe(windowRows(second.ground, own, 2.8, eaves));
    // As near the neighbour's line as the windows allow.
    expect(Math.abs(r.datum - -0.91)).toBeLessThanOrEqual(ROW_SLACK + 1e-9);
  });
});
