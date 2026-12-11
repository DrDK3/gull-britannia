/**
 * U-4 (the fourth review): when File 1's lessons ended the HUD went from one plate to five in a step. The plates now
 * come in one at a time over about ten seconds, the orders first and the courier's clock last (src/gull/app/arrival.ts,
 * read by the controller and the HUD).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARRIVAL, ARRIVAL_S, arrived, type ArrivingPlate } from '../../src/gull/app/arrival';

describe('the plates after the lessons (U-4)', () => {
  it('come in one at a time, in the order a player needs them, over about ten seconds', () => {
    const order = (Object.keys(ARRIVAL) as ArrivingPlate[]).sort((a, b) => ARRIVAL[a] - ARRIVAL[b]);
    expect(order).toEqual(['orders', 'status', 'wind', 'clock']);
    // No two at once, and at least two seconds between each.
    for (let i = 1; i < order.length; i++) expect(ARRIVAL[order[i]!] - ARRIVAL[order[i - 1]!]).toBeGreaterThanOrEqual(2);
    // The clock last, inside about ten seconds.
    expect(ARRIVAL.clock).toBeGreaterThanOrEqual(8);
    expect(ARRIVAL_S).toBeLessThanOrEqual(12);
    // Stepped at 60 Hz from the lessons' end: never more than one plate arrives in a step.
    let was = arrived(0)!;
    expect(Object.values(was).filter(Boolean)).toHaveLength(1);
    for (let t = 1 / 60; t < ARRIVAL_S + 1; t += 1 / 60) {
      const now = arrived(t);
      const a = (p: ArrivingPlate) => (now ? now[p] : true);
      const newly = (Object.keys(ARRIVAL) as ArrivingPlate[]).filter((p) => a(p) && !was[p]);
      expect(newly.length).toBeLessThanOrEqual(1);
      if (now) was = now;
      else break;
    }
  });

  it('is everything at once when there were no lessons, and after the arrival', () => {
    expect(arrived(undefined)).toBeUndefined();
    expect(arrived(ARRIVAL_S)).toBeUndefined();
  });

  it('is what the HUD reads: the status, the wind and the clock each wait for their own arrival', () => {
    const hud = readFileSync(new URL('../../src/gull/ui/Hud.tsx', import.meta.url), 'utf8');
    expect(hud).toMatch(/statusIn && \(\s*<div className=\{`gb-plate gb-ruled gb-status/);
    expect(hud).toMatch(/windIn && <WindMark/);
    expect(hud).toMatch(/h\.deadline && !quiet && clockIn/);
    const game = readFileSync(new URL('../../src/gull/app/game.ts', import.meta.url), 'utf8');
    expect(game).toMatch(/arriving = arrived\(/);
  });
});
