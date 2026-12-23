/**
 * File 3 sat a second time (D174), from the review's starts: harder than the first, and still finishable. The pilot
 * that knows it finishes every start; the literal stranger (stranger.ts), who finished the first sitting on every start
 * without once raising the ladder past a glance, climbs it now, and finishes half the time at least. All twenty starts
 * of each are in reports/agents/sitting.md; every fourth of them is kept here.
 */
import { describe, expect, it } from 'vitest';
import { theLid } from './m3second';
import { REVIEW_SEEDS, Stranger, TAIL_S, layFile } from './stranger';

const STARTS = REVIEW_SEEDS.filter((_, i) => i % 4 === 0);

describe('File 3, second sitting, from the review’s starts', () => {
  it('is finished by a pilot that knows it, every time, and takes half as long again', () => {
    for (const seed of STARTS) {
      const f = theLid(seed);
      expect(f.p.results?.outcome, `${seed}: ${f.p.log.join('\n')}`).toBe('complete');
      expect(f.p.results!.sitting).toBe(2);
      expect(f.m.elapsed, String(seed)).toBeGreaterThan(138);
      expect(f.m.elapsed, String(seed)).toBeLessThan(230);
    }
  }, 600_000);

  it('alarms the literal stranger, who still finishes it on half the starts or more', () => {
    let done = 0;
    let climbed = 0;
    for (const seed of STARTS) {
      const { m } = layFile('m3', { seed, sitting: 2 });
      const s = new Stranger(m);
      s.play(640);
      if (s.easyAt >= 0) expect(s.tail, `seed ${seed}: the tail`).toBeLessThanOrEqual(TAIL_S);
      if (m.outcome === 'complete' && (m.finished || m.completed)) done++;
      if (m.alert.peak >= 1) climbed++;
    }
    expect(climbed).toBeGreaterThan(STARTS.length / 2);
    expect(done).toBeGreaterThanOrEqual(STARTS.length / 2);
  }, 600_000);
});
