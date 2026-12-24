/**
 * (U-1, the fourth review) One fuss, one incident. A street that cries out at a gull every two seconds beside a
 * soldier on duty is heard every time (he looks), but it is one incident on the alert ladder each FUSS_S (his question,
 * or the shout), not one a cry: the reviewer's File 2 went to ALARMED in 40 s from the people alone. A street kept in
 * uproar beside him for minutes on end still climbs the ladder, a rung a fuss.
 */
import { describe, expect, it } from 'vitest';
import { AlertLevel } from '../../src/gull/game/alert';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { FUSS_S } from '../../src/gull/game/townsfolkPlay';
import { m1World } from './m1world';

const DT = 1 / 60;
/** About as long as the reviewer's File 2 took to reach ALARMED, with the street crying out every two seconds. */
const SECS = 60;

describe('one fuss, one incident', () => {
  it('a minute of cries beside the sentry: each heard, one incident each FUSS_S, and not ALARMED', () => {
    const m = new Mission1(m1World(), 7).init();
    m.start();
    m.skipTutorial();
    const s = m.sentry;
    let cries = 0;
    for (let i = 0; i < SECS * 60; i++) {
      if (i % 120 === 0) {
        m.people.onEvent({ type: 'voice', at: { e: s.pos.e + 2, n: s.pos.n, h: s.pos.h + 1.6 }, sound: 'shoo', carry: 15, fuss: true, mover: '0' });
        cries++;
      }
      m.step(DT, NO_CONTROLS);
    }
    const st = m.people.stats;
    expect(st.heard).toBe(cries);
    expect(st.fusses).toBe(Math.ceil(SECS / FUSS_S));
    expect(m.alert.log.filter((r) => r.kind === 'shout' || r.kind === 'question')).toHaveLength(st.fusses);
    expect(m.alert.peak).toBeLessThan(AlertLevel.Alarmed);
  });
});
