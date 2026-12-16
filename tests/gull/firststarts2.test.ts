/**
 * (U-1, U-6, U-7, the fourth review) Starts 11 to 20 of the review's twenty starts of File 1, flown by `pilot.ts`
 * (`m1starts.ts`; the other ten in firststarts1.test.ts). Before: 60 landings on a head in twenty starts, up to 11
 * deeds and 20 voices in 20 s, and the tank never seen.
 */
import { describe, expect, it } from 'vitest';
import { THIEF_GAP_S } from '../../src/gull/game/townsfolkPlay';
import { ANSWERS_STILL, STAND_BY, onFoot, flyFree, startsFigures } from './m1starts';

describe('File 1, the first three minutes: starts 11 to 20', () => {
  it('no gull on a head, one answer at a time, a thief a minute, and the tank met', () => {
    const { rows, given } = startsFigures(11, 20);
    for (const r of rows) {
      expect(r.perched, `seed ${r.seed}`).toBe(true);
      expect(r.assistHeads, `seed ${r.seed}`).toBe(0);
      expect(r.deeds20, `seed ${r.seed}`).toBeLessThanOrEqual(4);
      expect(r.voices20, `seed ${r.seed}`).toBeLessThanOrEqual(6);
      expect(r.people.stolen, `seed ${r.seed}`).toBeLessThanOrEqual(Math.ceil(180 / THIEF_GAP_S));
      expect(r.alarmed, `seed ${r.seed}`).toBe(false);
    }
    expect(rows.filter((r) => (r.tankSeenAt ?? Infinity) <= 150).length).toBeGreaterThanOrEqual(rows.length - 1);
    for (const k of ANSWERS_STILL) expect(given[k] ?? 0, k).toBeGreaterThan(0);
    // A kick and a chase want the gull on its feet beside the right person: one of them given, and both standing by
    // the clerk's bench by the plan (m1starts.ts ANSWERS_ON_FOOT).
    expect(onFoot(given), 'a kick or a chase').toBeGreaterThan(0);
    expect(rows[0]!.by.kick, 'who kick, by the bench').toBeGreaterThanOrEqual(STAND_BY.kick);
    expect(rows[0]!.by.chase, 'who chase, by the bench').toBeGreaterThanOrEqual(STAND_BY.chase);
    for (const k of ['fed', 'pelted', 'stolen', 'shooed'] as const) expect(rows.reduce((a, r) => a + r.people[k], 0), k).toBeGreaterThan(0);
  }, 600_000);

  it('free flight: the tank met within 150 s in eighteen starts of twenty at the least', () => {
    const seen: number[] = [];
    for (let seed = 1; seed <= 20; seed++) seen.push(flyFree(seed) ?? Infinity);
    expect(seen.filter((t) => t <= 150).length).toBeGreaterThanOrEqual(18);
  }, 600_000);
});
