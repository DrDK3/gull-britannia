/**
 * (glass) The second sittings by thumb: the literal stranger with the glass's buttons and no others, its words, the stick's rate of
 * turn and one right thumb (thumb.ts) finishes, is never asked for a button that is not there, and takes less than half
 * as long again as the slowest keyboard's stranger on the review's twenty seeds (reports/agents/glass.md has both).
 * All twenty here with THUMBS_ALL=<a file for the runs>.
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REVIEW_SEEDS } from './stranger';
import { flyByThumb } from './thumb';

/** File, sitting, the slowest keyboard's stranger of the twenty (s), and how many starts are flown here. */
const FILES: readonly [string, 1 | 2, number, number][] = [
  ['m1', 2, 180, 4],
  ['m2', 2, 125, 4],
  ['m3', 2, 125, 4],
  ['m5', 2, 365, 2],
];

describe('by thumb', () => {
  for (const [id, sitting, keys, n] of FILES)
    it(`${id}, sitting ${sitting}, is finished with the buttons that are there`, () => {
      const runs = REVIEW_SEEDS.slice(0, process.env.THUMBS_ALL ? 20 : n).map((seed) => flyByThumb(id, seed, keys * 1.5, sitting));
      if (process.env.THUMBS_ALL) writeFileSync(`${process.env.THUMBS_ALL}.${id}.${sitting}.json`, JSON.stringify(runs));
      for (const r of runs) {
        expect(r.outcome, JSON.stringify(r)).toBe('complete');
        expect([r.asked, r.missing], JSON.stringify(r)).toEqual([[], []]);
      }
    }, 3_600_000);
});
