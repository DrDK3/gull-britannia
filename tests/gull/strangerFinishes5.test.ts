/**
 * (D51, the lead) The literal stranger (stranger.ts) finishes File 5. Agent lastfiles: it made the exchange on five
 * starts of five and was then lost to the train on every one. It had stood beside the dog while he was held still (in
 * Krull's arms at the Padre's service, by Borovsky at the gate) with the collar's lesson on the screen over
 * "{interact} Take the film from the collar". With the lesson giving way to the action, it takes the film and brings
 * it home. Two of the review's twenty starts are kept here, inside the suite's time.
 */
import { describe, expect, it } from 'vitest';
import { REVIEW_SEEDS, wholeFile } from './stranger';

describe('the stranger finishes File 5 (D51)', () => {
  it('the exchange made, the film taken from the collar and left in the Dorothy May’s pot', () => {
    for (const k of [0, 7]) {
      // (`got` is the wheel here, in the beak from the first second; the film's delivery is the order "deliver".)
      const r = wholeFile('m5', REVIEW_SEEDS[k]!, { cap: 720, untilDelivered: true, deliver: 'deliver' });
      expect(r.delivered, `seed ${r.seed}: ${JSON.stringify(r)}`).toBeGreaterThan(0);
      expect(r.outcome, `seed ${r.seed}`).not.toBe('compromised');
      // (pushback, W-6) The town answers it on the way: none of a stranger's files goes by unremarked.
      expect(Object.values(r.answers).reduce((a, b) => a + b, 0), `seed ${r.seed}: ${JSON.stringify(r.answers)}`).toBeGreaterThanOrEqual(3);
    }
  }, 900_000);
});
