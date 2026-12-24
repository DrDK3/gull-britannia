/**
 * File 5 sat a second time (D218), from the review's starts: the coat's two buttons, two lunches, and Kulik over the
 * circle. (play10, B-9) The river is flown three times: down for the second lunch and back while she crosses, and home.
 * The pilot that knows it finishes every start in about 390 s (550 before; the first sitting's usual way is 317), the
 * literal stranger in about 357 (477 before). A gull slow with the first lunch has the second at Borovsky's gate, as
 * before. All twenty starts of each are in reports/agents/play10.md; every fourth is flown here by the pilot, and two
 * by the stranger.
 */
import { describe, expect, it } from 'vitest';
import type { Mission5 } from '../../src/gull/game/m5';
import { lunchAtTheGate, theReturnAgain, twoLunches } from './m5second';
import { REVIEW_SEEDS, Stranger, TAIL_S, layFile } from './stranger';

const STARTS = REVIEW_SEEDS.filter((_, i) => i % 4 === 0);
const STRANGERS = [REVIEW_SEEDS[0]!, REVIEW_SEEDS[13]!];

describe('File 5, second sitting, from the review’s starts', () => {
  it('is finished by a pilot that knows it, every time, on three lengths of the river', () => {
    for (const seed of STARTS) {
      const f = twoLunches(seed);
      expect(f.p.results?.outcome, `${seed}: ${f.p.log.join('\n')}`).toBe('complete');
      expect(f.p.results!.sitting).toBe(2);
      expect(f.m.coat!.partedAt.length, String(seed)).toBe(2);
      expect(f.m.elapsed, String(seed)).toBeGreaterThan(330);
      expect(f.m.elapsed, String(seed)).toBeLessThan(470);
      // Both buttons were parted before the exchange, aboard.
      expect(f.m.coat!.partedAt[1]!, String(seed)).toBeLessThan(f.m.exchangeAt);
    }
  }, 600_000);

  it('is finished the long way too: the wheel after the first lunch, and the second at the gate', () => {
    for (const seed of STARTS.slice(0, 2)) {
      const f = lunchAtTheGate(seed);
      expect(f.p.results?.outcome, `${seed}: ${f.p.log.join('\n')}`).toBe('complete');
      expect(f.m.coat!.partedAt[1]!, String(seed)).toBeGreaterThan(f.m.exchangeAt);
    }
  }, 300_000);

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
      // (play10) The review's longest was 64 s.
      expect(longest, `seed ${seed}`).toBeLessThan(64);
    }
    expect(climbed).toBeGreaterThan(STRANGERS.length / 2);
    expect(done).toBeGreaterThanOrEqual(STRANGERS.length / 2);
  }, 900_000);
});
