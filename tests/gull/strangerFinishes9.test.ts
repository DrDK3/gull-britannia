/**
 * The literal stranger (stranger.ts) finishes File 9: it does what the screen says and nothing else, finds her, brings
 * her in past the lights, gets the watchman off, gives the mark, and brings her out before the ebb is done. The two
 * starts kept here are two it once lost, one to the flood and one to the ebb: she ran on by herself while it stood on
 * her, and stopped for a call it was too far off to give.
 */
import { describe, expect, it } from 'vitest';
import type { Mission9 } from '../../src/gull/game/m9';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

describe('the stranger finishes File 9', () => {
  it('in on the flood and out on the ebb, by what the screen says', () => {
    for (const seed of [REVIEW_SEEDS[0]!, REVIEW_SEEDS[2]!]) {
      const { m } = layFile('m9', { seed });
      const s = new Stranger(m);
      s.play(1100);
      const q = m as Mission9;
      expect(m.outcome, `seed ${seed}: ${q.lostTo ?? ''} ${JSON.stringify(q.times)} ${JSON.stringify(q.tally)}`).toBe('complete');
      expect(q.times.found, `seed ${seed}`).toBeLessThan(120);
    }
  }, 1_500_000);
});
