/**
 * Every kind of order that is flown can be done, by a pilot with the player's inputs only (ordersPilot.ts), on the real
 * town with everything about that is about in the game; and what each does on the way: the marker, the bill, the paper
 * that is not to be set down.
 */
import { describe, expect, it } from 'vitest';
import { flyOrder } from './ordersPilot';

const KEYS = {
  steady: ['round:bandstand', 'delivery:bandstand', 'sighting:mute-swan', 'low:any', 'towers:any', 'tank:any', 'jets:any', 'helis:any', 'chalk:any'],
  // Every wingbeat the player's: the four that are flying more than waiting (all nine were flown once: reports/agents/orders.md).
  natural: ['round:custom-house', 'delivery:royal-dart', 'low:any', 'towers:any'],
};

describe('an order of every kind, flown', () => {
  for (const style of ['steady', 'natural'] as const)
    it.each(KEYS[style])(`%s, ${style}`, { timeout: 600_000 }, (key) => {
      const f = flyOrder(key, { style });
      console.log(`${key} ${style}: ${f.done ? 'done' : 'NOT DONE'} at ${f.t.toFixed(0)} s; tumbles ${f.m.stats.tumbles}`, JSON.stringify(f.w.tally));
      expect(f.done).toBe(true);
    });
});
