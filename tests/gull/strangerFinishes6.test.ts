/**
 * (W-1, the sixth review; the lead) The literal stranger (stranger.ts) finishes File 6. The review: 0 of 20 starts ever
 * reached the Colonel's window; it flew at the window's own marker, 72 m up and 700 m into the gale, was blown back over
 * the castle and out to sea, and the coach told it four times to hold {back}. With the way up marked low (M6_WAY), the
 * plan at his window on the screen (Mission6.planKey), the landing on the marker's own place and the hand-over said step
 * by step, it takes the warrant on the first doze that is clear, hands it over, and leaves the ring in the pot.
 * `reports/agents/night6.md` has the twenty starts. One is kept here to the end and one to the hand-over, inside the
 * suite's time.
 */
import { describe, expect, it } from 'vitest';
import { REVIEW_SEEDS, TAIL_S, wholeFile } from './stranger';

describe('the stranger finishes File 6 (W-1)', () => {
  it('up the wind low to the College, the warrant on a clear doze, and into Borovsky’s hand before the last ferry', () => {
    const r = wholeFile('m6', REVIEW_SEEDS[3]!, { cap: 600, untilDelivered: true, deliver: 'given' });
    expect(r.got, `seed ${r.seed}: ${JSON.stringify(r)}`).toBeGreaterThan(0);
    expect(r.got, `seed ${r.seed}: the warrant late`).toBeLessThan(330);
    expect(r.delivered, `seed ${r.seed}: ${JSON.stringify(r)}`).toBeGreaterThan(0);
  }, 600_000);

  it('and on to the end: the key at the castle, the chain, the ring in the Dorothy May’s pot', () => {
    const r = wholeFile('m6', REVIEW_SEEDS[0]!, { cap: 720, deliver: 'ring' });
    expect(r.delivered, `seed ${r.seed}: ${JSON.stringify(r)}`).toBeGreaterThan(0);
    expect(r.outcome, `seed ${r.seed}`).toBe('complete');
    // (ninth) The ferry, the train, the Marshal and Mr Widger inside the owner's 25 s of the ring.
    expect(r.tail, `seed ${r.seed}: the tail`).toBeGreaterThan(0);
    expect(r.tail, `seed ${r.seed}: the tail`).toBeLessThanOrEqual(TAIL_S);
    // (pushback, W-6) It met none in File 6 before; the town answers it on the way: none of a stranger's files goes by unremarked.
    expect(Object.values(r.answers).reduce((a, b) => a + b, 0), `seed ${r.seed}: ${JSON.stringify(r.answers)}`).toBeGreaterThanOrEqual(3);
  }, 900_000);
});
