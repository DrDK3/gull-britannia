/** (seventh, X-1) The literal stranger finishes File 7: the review's twenty starts, the second ten (stranger7.ts). */
import { describe, it } from 'vitest';
import { REVIEW_SEEDS } from './stranger';
import { strangerFile7 } from './stranger7';

describe('the literal stranger finishes File 7 (X-1)', () => {
  for (const seed of REVIEW_SEEDS.slice(10, 20))
    it(`seed ${seed}: the chips, the signal, the lane and one in the samovar before eleven`, () => {
      strangerFile7(seed);
    }, 300_000);
});
