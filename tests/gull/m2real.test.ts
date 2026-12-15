/**
 * (lastfiles, V-9) File 2 on the real town, flown by a competent pilot with the player's inputs only (m2real.ts): it
 * finishes (the review's twenty seeds: 20 of 20, 59 s on nineteen, 124 s on 135623, which took two passes; see
 * reports/agents/lastfiles.md). And when the strike is missed, Mother says how after the second pass, once, and after
 * the fourth the ring shows where a drop lands until the strike.
 */
import { describe, expect, it } from 'vitest';
import { LAP, STRIKE_HELP } from '../../src/gull/game/m2';
import { aPass, fresh, review, theOrder, theStrike, toTheRoost } from './m2real';

const HOW = 'From above and ahead of them';

describe('File 2 on the real town (V-9)', () => {
  for (const seed of [1000, 135623]) {
    it(`seed ${seed}: scouted, signalled, struck, the Order in the pot, complete`, () => {
      const f = fresh(seed);
      const ok = toTheRoost(f) && theStrike(f) && theOrder(f) && review(f);
      expect(ok, f.p.log.join('\n')).toBe(true);
      expect(f.p.results!.outcome).toBe('complete');
      // (W-11) With the flight home, which is not flying to be done: the radio's last words, then the sheet.
      expect(f.m.elapsed).toBeLessThan(140 + LAP.cap);
    });
  }

  it('after the second pass without a strike Mother says how, once; after the fourth the ring helps, until the strike', () => {
    const f = fresh(1000);
    const { m, p } = f;
    expect(toTheRoost(f)).toBe(true);
    const howSaid = () => p.said.filter((s) => s.text.startsWith(HOW)).length;
    for (let k = 1; k <= STRIKE_HELP.ring; k++) {
      expect(aPass(f, 9), p.log.join('\n')).toBe(true);
      expect(m.brokenCount).toBe(0);
      expect(m.passesMissed).toBe(k);
      // The line waits its turn on the radio: let it be said.
      p.wait(15, () => false);
      expect(howSaid(), `after pass ${k}`).toBe(k >= STRIKE_HELP.how ? 1 : 0);
      expect(m.dropHelp(), `after pass ${k}`).toBe(k >= STRIKE_HELP.ring);
    }
    expect(theStrike(f), p.log.join('\n')).toBe(true);
    expect(m.dropHelp()).toBe(false);
    expect(howSaid()).toBe(1);
    expect(theOrder(f) && review(f), p.log.join('\n')).toBe(true);
    expect(p.results!.outcome).toBe('complete');
  });
});
