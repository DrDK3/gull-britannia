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
    // (pushback, W-6) The town answers it on the way: none of a stranger's files goes by unremarked.
    for (const r of runs) expect(Object.values(r.answers).reduce((a, b) => a + b, 0), `seed ${r.seed}: ${JSON.stringify(r.answers)}`).toBeGreaterThanOrEqual(3);
  }, 900_000);

  // (middles) Until agent middles, the stranger took the wheel on 13 of the twenty starts, every time standing on the
  // casing over the wireless office: the grab's reach went 2.2 m up through the steel. A thing in the boat is now
  // reached only from inside it, and the literal stranger, which flew at the hatch with Borovsky facing it, took the
  // wheel on none of them (reports/agents/middles.md). (wayin) With the way in and out on screen (wait or go at the
  // hatch, the pipe run, out over her port side), it gets aboard without a rung, spoils the log, takes the wheel from
  // inside and delivers it, on all twenty (reports/agents/wayin.md). Held here on four, and the wheel is never taken
  // from outside.
  it('File 4: aboard without a rung, the wheel taken only from inside the boat, and delivered', () => {
    for (const k of [1, 2, 3, 5]) {
      const seed = REVIEW_SEEDS[k]!;
      const { m } = layFile('m4', { seed });
      const m4 = m as Mission4;
      const s = new Stranger(m);
      let aboard = -1;
      let got = -1;
      let delivered = -1;
      s.each = () => {
        if (aboard < 0 && m4.aboardEver) {
          aboard = m.elapsed;
          expect(m.alert.incidents, `seed ${seed}: a rung before it was aboard`).toBe(0);
        }
        if (got < 0 && m.beak === m4.wheel) {
          got = m.elapsed;
          expect(m4.aboard(), `seed ${seed}: the wheel taken from outside the boat`).toBe(true);
        }
        if (delivered < 0 && m.objectiveState('deliver') === 'done') delivered = m.elapsed;
      };
      m.start();
      while (m.running && m.elapsed < 160 && delivered < 0) s.play(Math.min(160, m.elapsed + 5));
      expect(aboard, `seed ${seed}: never aboard`).toBeGreaterThan(0);
      expect(got, `seed ${seed}: never took the wheel`).toBeGreaterThan(aboard);
      expect(delivered, `seed ${seed}: the wheel at ${got.toFixed(0)} s, never delivered`).toBeGreaterThan(got);
      expect(m.stats.spotted, `seed ${seed}: spotted`).toBe(0);
    }
  }, 300_000);
});
