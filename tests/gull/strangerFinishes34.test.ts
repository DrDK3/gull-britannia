/**
 * (V-1, the fifth review) The literal stranger (stranger.ts) who has the file's thing delivers it. The review: Files 3
 * and 4, seven runs with the item, no delivery (it held {land} at the marker and came down on the perch beside the nest
 * or Mrs Wimbush, again and again). After agent finish's work, every run of the review's twenty starts that got the
 * item delivered it (reports/agents/finish.md); a few are kept here, inside the suite's time.
 */
import { describe, expect, it } from 'vitest';
import { REVIEW_SEEDS, wholeFile } from './stranger';

describe('the stranger who has the item delivers it (V-1)', () => {
  it('File 3: the tin home to the nest, on each start where it took the tin', () => {
    const runs = [REVIEW_SEEDS[0]!, REVIEW_SEEDS[5]!, REVIEW_SEEDS[19]!].map((seed) => wholeFile('m3', seed, { cap: 400, giveUp: 260, untilDelivered: true, deliver: 'home' }));
    const got = runs.filter((r) => r.got > 0);
    expect(got.length, JSON.stringify(runs)).toBeGreaterThanOrEqual(2);
    for (const r of got) expect(r.delivered, `seed ${r.seed}: the tin at ${r.got.toFixed(0)} s, never home`).toBeGreaterThan(r.got);
  }, 900_000);

  it('File 4: the wheel to Mrs Wimbush, on each start where it took the wheel', () => {
    const runs = [1, 2, 3, 5].map((k) => wholeFile('m4', REVIEW_SEEDS[k]!, { cap: 300, giveUp: 80, untilDelivered: true, deliver: 'deliver' }));
    const got = runs.filter((r) => r.got > 0);
    expect(got.length, JSON.stringify(runs)).toBeGreaterThanOrEqual(3);
    for (const r of got) expect(r.delivered, `seed ${r.seed}: the wheel at ${r.got.toFixed(0)} s, never delivered`).toBeGreaterThan(r.got);
  }, 900_000);
});
