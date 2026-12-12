/**
 * (V-1, the fifth review) The literal stranger (stranger.ts) who has the file's thing delivers it. The review: Files 3
 * and 4, seven runs with the item, no delivery (it held {land} at the marker and came down on the perch beside the nest
 * or Mrs Wimbush, again and again). After agent finish's work, every run of the review's twenty starts that got the
 * item delivered it (reports/agents/finish.md); a few are kept here, inside the suite's time.
 */
import { describe, expect, it } from 'vitest';
import type { Mission4 } from '../../src/gull/game/m4';
import { REVIEW_SEEDS, Stranger, layFile, wholeFile } from './stranger';

describe('the stranger who has the item delivers it (V-1)', () => {
  it('File 3: the tin home to the nest, on each start where it took the tin', () => {
    const runs = [REVIEW_SEEDS[0]!, REVIEW_SEEDS[5]!, REVIEW_SEEDS[19]!].map((seed) => wholeFile('m3', seed, { cap: 400, giveUp: 260, untilDelivered: true, deliver: 'home' }));
    const got = runs.filter((r) => r.got > 0);
    expect(got.length, JSON.stringify(runs)).toBeGreaterThanOrEqual(2);
    for (const r of got) expect(r.delivered, `seed ${r.seed}: the tin at ${r.got.toFixed(0)} s, never home`).toBeGreaterThan(r.got);
  }, 900_000);

  // (middles) Until agent middles, the stranger took the wheel on 13 of the twenty starts, every time standing on the
  // casing over the wireless office: the grab's reach went 2.2 m up through the steel. A thing in the boat is now
  // reached only from inside it, and the literal stranger, which flies at the hatch with Borovsky facing it, takes the
  // wheel on none of them (reports/agents/middles.md). What is held here: the wheel is never taken from outside, and
  // a start that takes it delivers it.
  it('File 4: the wheel is taken only from inside the boat, and a start that takes it delivers it', () => {
    for (const k of [1, 2, 3, 5]) {
      const { m } = layFile('m4', { seed: REVIEW_SEEDS[k]! });
      const s = new Stranger(m);
      let got = -1;
      let delivered = -1;
      s.each = () => {
        const m4 = m as Mission4;
        if (got < 0 && m.beak === m4.wheel) {
          got = m.elapsed;
          expect(m4.aboard(), `seed ${REVIEW_SEEDS[k]}: the wheel taken from outside the boat`).toBe(true);
        }
        if (delivered < 0 && m.objectiveState('deliver') === 'done') delivered = m.elapsed;
      };
      m.start();
      while (m.running && m.elapsed < 150 && !(got >= 0 && delivered >= 0)) s.play(Math.min(150, m.elapsed + 5));
      if (got >= 0) expect(delivered, `seed ${REVIEW_SEEDS[k]}: the wheel at ${got.toFixed(0)} s, never delivered`).toBeGreaterThan(got);
    }
  }, 900_000);
});
