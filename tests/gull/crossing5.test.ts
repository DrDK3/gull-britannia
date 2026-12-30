/**
 * (ninth, Z-10) File 5's crossing has something to watch and one thing to do: the literal stranger held one prompt for
 * 139 s on the way to mid-river. Kulik folds his net, and a long call by the tower once it is folded makes him lose
 * count, so that at the circle it comes two seconds later. No order is harder: not called, the net comes when it did.
 */
import { describe, expect, it } from 'vitest';
import { CIRCLE_TIME, type Mission5 } from '../../src/gull/game/m5';
import { T_MID_OUT } from '../../src/gull/game/m5ferry';
import { NET_FOLD } from '../../src/gull/game/m5watch';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

describe('File 5: the way to mid-river (ninth, Z-10)', () => {
  it('the stranger: no prompt stands more than 75 s on the way over; it calls when told; nobody minds; the exchange is made', () => {
    const { m } = layFile('m5', { seed: REVIEW_SEEDS[0]! });
    const m5 = m as Mission5;
    const s = new Stranger(m);
    let same = '';
    let from = 0;
    let longest = { t: 0, text: '' };
    let calm = -1;
    let after = 0;
    let seenAtCall = 0;
    let seen = 0;
    s.each = () => {
      // The ladder at the call and for eight seconds after it.
      if (m5.watch.netSlow && calm < 0) {
        calm = m.elapsed;
        seenAtCall = m.stats.spotted;
      }
      if (calm >= 0 && m.elapsed < calm + 8) {
        after = Math.max(after, m.alert.level);
        seen = m.stats.spotted;
      }
      const p = s.coach.prompt()?.text ?? '';
      if (p !== same) {
        same = p;
        from = m.elapsed;
      } else if (p && m.elapsed - from > longest.t) longest = { t: m.elapsed - from, text: p };
    };
    s.play(T_MID_OUT + 45);
    expect(longest.t, longest.text).toBeLessThan(75);
    expect(m5.watch.netSlow, 'it called, and Kulik lost count').toBe(true);
    expect(m.stats.calls).toBeGreaterThanOrEqual(1);
    expect(after, 'the paddles are loud: a call to Kulik is no incident').toBe(0);
    expect(seen, 'nor does anybody spot the gull for it').toBe(seenAtCall);
    expect(m5.exchangeAt, 'and the exchange is made mid-river').toBeGreaterThan(T_MID_OUT);
    // Mother says what the call was worth.
    expect(s.said.some((x) => /two seconds more for you/.test(x.text))).toBe(true);
    // The net: later by two seconds for a gull that stands in the circle.
    expect(NET_FOLD.slow).toBeGreaterThan(0);
    expect(CIRCLE_TIME).toBe(4);
  }, 900_000);
});
