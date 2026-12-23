/**
 * A house keeps the floors the data counts for it when its street moves a hand (the lead, O-73:
 * src/render/fabric/streetFit.ts keepStoreys). Its storeys are counted from its street and must end under its eaves,
 * and both are read off the road: with the pieces of a road mended to meet at one level, the lane by Warfleet's new
 * arch rose half a metre along one house and its upper windows missed the eaves by 2 cm.
 */
import { describe, expect, it } from 'vitest';
import { HEAD_F, KEEP_SQUEEZE, TOP_HEAD_F, keepStoreys, rowsUnder } from '../../src/render/fabric/streetFit';

describe('the rows of windows a wall holds', () => {
  it('counts them by the wall shader’s rule: the head a quarter of a metre under the top, a top floor’s windows shorter', () => {
    // One storey: its head at 0.85 of 2.8 m, and 0.25 m over it.
    expect(rowsUnder(HEAD_F * 2.8 + 0.24, 2.8)).toBe(0);
    expect(rowsUnder(HEAD_F * 2.8 + 0.26, 2.8)).toBe(1);
    // Two: the upper one is the top floor, with its head at 0.72.
    expect(rowsUnder((1 + TOP_HEAD_F) * 2.8 + 0.24, 2.8)).toBe(1);
    expect(rowsUnder((1 + TOP_HEAD_F) * 2.8 + 0.26, 2.8)).toBe(2);
    // A plain two- and three-storey house.
    expect(rowsUnder(5.6, 2.8)).toBe(2);
    expect(rowsUnder(8.4, 2.8)).toBe(3);
    // Lower storeys hold more rows in the same wall.
    expect(rowsUnder(4.9, 2.8)).toBe(1);
    expect(rowsUnder(4.9, 2.4)).toBe(2);
  });
});

describe('a house whose street has moved a hand', () => {
  it('keeps its counted floors by storeys a little lower', () => {
    // The house by Warfleet's new arch: 2 floors of 2.4 m; its datum rose from 3.07 to 3.64 under eaves at 7.96 m.
    expect(rowsUnder(7.96 - 3.07, 2.4)).toBe(2);
    expect(rowsUnder(7.96 - 3.64, 2.4)).toBe(1);
    const s = keepStoreys(7.96 - 3.64, 2.4, 2)!;
    expect(s).toBeLessThan(2.4);
    expect(s).toBeGreaterThanOrEqual(2.4 * (1 - KEEP_SQUEEZE));
    expect(rowsUnder(7.96 - 3.64, s)).toBe(2);
    // The house in Lower Street: 3 floors of 2.9 m, its datum up 0.21 m under eaves at 11 m.
    const t = keepStoreys(11 - 3.06, 2.9, 3)!;
    expect(rowsUnder(11 - 3.06, t)).toBe(3);
    expect(t / 2.9).toBeGreaterThanOrEqual(1 - KEEP_SQUEEZE);
  });

  it('is left alone when its floors fit, and when no small change would hold them', () => {
    expect(keepStoreys(5.6, 2.8, 2)).toBeUndefined();
    // More rows than counted are nobody's business here.
    expect(keepStoreys(8.4, 2.8, 2)).toBeUndefined();
    // A house 4.2 m to its eaves with two floors counted wants storeys a tenth lower: too much.
    expect(rowsUnder(4.2, 2.4)).toBe(1);
    expect(keepStoreys(4.2, 2.4, 2)).toBeUndefined();
    expect(keepStoreys(3, 2.8, 0)).toBeUndefined();
  });
});
