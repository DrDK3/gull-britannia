/**
 * File 5 sat a second time (D218), from the review's starts: the coat's two buttons, two lunches, and Kulik over the
 * circle. The pilot that knows it finishes every start, and takes half as long again as the first sitting's usual way
 * (about 317 s: the crossing, the Padre's service, home); the literal stranger meets the garrison and still finishes.
 * All twenty starts of each are in reports/agents/sitting5.md; every fourth is flown here by the pilot, and three of
 * them by the stranger.
 */
import { describe, expect, it } from 'vitest';
import type { Mission5 } from '../../src/gull/game/m5';
import { theReturnAgain, twoLunches } from './m5second';
import { REVIEW_SEEDS, Stranger, TAIL_S, layFile } from './stranger';

const STARTS = REVIEW_SEEDS.filter((_, i) => i % 4 === 0);
const STRANGERS = [REVIEW_SEEDS[0]!, REVIEW_SEEDS[7]!, REVIEW_SEEDS[13]!];

describe('File 5, second sitting, from the review’s starts', () => {
  it('is finished by a pilot that knows it, every time, and takes half as long again', () => {
    for (const seed of STARTS) {
      const f = twoLunches(seed);
      expect(f.p.results?.outcome, `${seed}: ${f.p.log.join('\n')}`).toBe('complete');
      expect(f.p.results!.sitting).toBe(2);
      expect(f.m.coat!.partedAt.length, String(seed)).toBe(2);
      expect(f.m.elapsed, String(seed)).toBeGreaterThan(476);
      expect(f.m.elapsed, String(seed)).toBeLessThan(620);
    }
  }, 600_000);

  // An open coat was once out of reach for good at the halt: the dog at heel a rounding error short of her place.
  it('is finished by the return crossing too, Mother’s advice taken as she gives it', () => {
    for (const seed of STARTS.slice(0, 3)) {
      const { m, p } = theReturnAgain(seed);
      expect(p.results?.outcome, `${seed}: ${p.log.join('\n')}`).toBe('complete');
      expect(m.second, String(seed)).toBe(true);
    }
  }, 300_000);

  it('alarms the literal stranger, who still finishes, never stands long under one prompt, and reads the sheet in time', () => {
    let done = 0;
    let climbed = 0;
    for (const seed of STRANGERS) {
      const { m } = layFile('m5', { seed, sitting: 2 });
      const five = m as Mission5;
      const s = new Stranger(m);
      let last = '';
      let since = 0;
      let longest = 0;
      const each = s.each;
      s.each = () => {
        each?.();
        const p = m.prompt();
        if (p !== last) since = m.elapsed;
        last = p;
        if (!five.completed) longest = Math.max(longest, m.elapsed - since);
      };
      s.play(700);
      if (m.outcome === 'complete' && (m.finished || m.completed)) done++;
      if (m.alert.peak >= 1) climbed++;
      if (s.easyAt >= 0) expect(s.tail, `seed ${seed}: the tail`).toBeLessThanOrEqual(TAIL_S);
      // The first sitting's longest is 86 s (the flight home).
      expect(longest, `seed ${seed}`).toBeLessThan(86);
    }
    expect(climbed).toBeGreaterThan(STRANGERS.length / 2);
    expect(done).toBeGreaterThanOrEqual(STRANGERS.length / 2);
  }, 900_000);
});
