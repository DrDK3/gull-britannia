/**
 * (U-15, the fourth review) "Perched: …" is said once for a perch, and not again for that perch within PERCH_TOAST_S. A
 * stranger hopping between the Quay lamp and the Custom House gutter had forty-two of them in a minute and a half.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { PERCH_TOAST_S, type MissionEvent } from '../../src/gull/game/mission';
import { m1World } from './m1world';

describe('the perch toast', () => {
  it('once a perch, and again only after a minute', () => {
    const m = new Mission1(m1World(), 7).init();
    m.start();
    m.skipTutorial();
    const ev: MissionEvent[] = [];
    const toasts = () => ev.filter((e) => e.type === 'toast' && e.text.startsWith('Perched:')).map((e) => (e as { text: string }).text);
    // Between two perches every 2.6 s for ninety seconds.
    for (let i = 0; i < 90 * 60; i++) {
      if (i % 156 === 0) m.onPerched(i % 312 === 0 ? m.lampPerch : m.gutterPerch);
      m.step(1 / 60, NO_CONTROLS);
      ev.push(...m.takeEvents());
    }
    const said = toasts();
    expect(said.filter((t) => t === `Perched: ${m.lampPerch.name}`)).toHaveLength(Math.ceil(90 / PERCH_TOAST_S));
    expect(said.filter((t) => t === `Perched: ${m.gutterPerch.name}`)).toHaveLength(Math.ceil(90 / PERCH_TOAST_S));
  });
});
