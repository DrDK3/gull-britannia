/**
 * (ninth, Z-10) File 6's wait beside Mrs Wimbush for half past ten was one prompt for 61 to 160 s, by the start. With
 * the gull settled there the evening runs on (RUN_ON, m6.ts), and at its own pace again when she is off her feet. The
 * broadcast, and all that follows it, is at the hour it was: nothing is lost by it.
 */
import { describe, expect, it } from 'vitest';
import { RUN_ON, type Mission6 } from '../../src/gull/game/m6';
import { T_BROADCAST } from '../../src/gull/game/m6route';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

describe('File 6: the wait for half past ten (ninth, Z-10)', () => {
  it('the stranger waits less than a minute by its own watch, and the broadcast is at half past ten', () => {
    for (const seed of [REVIEW_SEEDS[0]!, REVIEW_SEEDS[7]!]) {
      const { m } = layFile('m6', { seed });
      const m6 = m as Mission6;
      const s = new Stranger(m);
      let wait = 0;
      let longest = 0;
      let ran = 0;
      let ranLate = false;
      let last = m.elapsed;
      s.each = () => {
        const p = s.coach.prompt()?.text ?? '';
        wait = /^Wait here/.test(p) && m.elapsed < T_BROADCAST ? wait + 1 / 60 : 0;
        longest = Math.max(longest, wait);
        if (m6.clockRunsOn) {
          ran += m.elapsed - last;
          if (m.gull.isAirborne()) ranLate = true;
        }
        if (m.elapsed > T_BROADCAST - RUN_ON.stop + 0.2 && m6.clockRunsOn) ranLate = true;
        last = m.elapsed;
      };
      s.play(T_BROADCAST + 20);
      expect(m.stats.spotted, 'nobody minds').toBeLessThanOrEqual(3);
      expect(ran, `seed ${seed}: the clock ran on`).toBeGreaterThan(20);
      expect(ranLate, `seed ${seed}: only on her feet, and not into the broadcast`).toBe(false);
      expect(longest, `seed ${seed}: the wait by the player's own watch`).toBeLessThan(60);
      expect(m.objective('key')!.state, `seed ${seed}`).not.toBe('failed');
    }
  }, 900_000);
});
