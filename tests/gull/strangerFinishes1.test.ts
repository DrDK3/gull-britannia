/**
 * (V-2, the fifth review) The literal stranger (stranger.ts) plays File 1 whole and finishes. The review's twenty starts
 * gave 0 of 20: it never took the dispatch. After agent finish’s work, 20 of the twenty, each in about 95 s; six
 * of them are kept here, inside the suite's time.
 */
import { describe, expect, it } from 'vitest';
import { REVIEW_SEEDS, TAIL_S, wholeFile } from './stranger';

/** The courier is back from lunch at 13.30: about 613 s of the file's clock. */
const CAP = 620;

describe('the stranger finishes File 1 (V-2)', () => {
  it('takes the dispatch, delivers it and finishes on at least five of six of the review’s starts, well inside the courier’s clock', () => {
    const runs = REVIEW_SEEDS.slice(0, 6).map((seed) => wholeFile('m1', seed, { cap: CAP, deliver: 'deliver' }));
    const won = runs.filter((r) => r.outcome === 'complete');
    expect(won.length, JSON.stringify(runs)).toBeGreaterThanOrEqual(5);
    for (const r of runs) expect(r.got, `seed ${r.seed} never took the dispatch`).toBeGreaterThan(0);
    // Time in hand before the courier: a minute and more on every finish.
    for (const r of won) expect(r.t).toBeLessThan(CAP - 60);
    for (const r of won) expect(r.tail, `seed ${r.seed}: the tail`).toBeLessThanOrEqual(TAIL_S);
  }, 900_000);
});
