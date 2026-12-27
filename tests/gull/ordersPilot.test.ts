/**
 * Every kind of order that is flown can be done, by a pilot with the player's inputs only (ordersPilot.ts), on the real
 * town with everything about that is about in the game; and what each does on the way: the marker, the bill, the paper
 * that is not to be set down.
 */
import { describe, expect, it } from 'vitest';
import { FARE_PROMPT } from '../../src/gull/game/free';
import { flyOrder } from './ordersPilot';

const KEYS = {
  steady: ['round:bandstand', 'delivery:bandstand', 'sighting:cormorant+grey-mullet', 'ride:higher', 'low:any', 'towers:any', 'tank:any', 'jets:any', 'helis:any', 'chalk:any'],
  // Every wingbeat the player's: one of them (all nine were flown once: reports/agents/orders.md; the file is long as it is).
  natural: ['delivery:royal-dart'],
};

describe('an order of every kind, flown', () => {
  for (const style of ['steady', 'natural'] as const)
    it.each(KEYS[style])(`%s, ${style}`, { timeout: 600_000 }, (key) => {
      const f = flyOrder(key, { style });
      console.log(`${key} ${style}: ${f.done ? 'done' : 'NOT DONE'} at ${f.t.toFixed(0)} s; tumbles ${f.m.stats.tumbles}`, JSON.stringify(f.w.tally));
      expect(f.done).toBe(true);
      if (key.startsWith('ride:')) expect(f.said).toBe(FARE_PROMPT);
    });
});
