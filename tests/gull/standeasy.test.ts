/**
 * (beats, Y-18; the eighth review) Every file ended with 16 to 34 s of last words and no prompt, and the literal
 * stranger stood still not knowing whether something was still wanted. Now, once every order that is not optional is
 * done and the file is closing by itself, the HUD's debrief plate says so (Mission.standingEasy, STAND_EASY), and the
 * coach teaches nothing more over it. Never in a lost file, never while an order is open or still to come.
 */
import { describe, expect, it } from 'vitest';
import { STAND_EASY } from '../../src/gull/game/coach';
import { Mission1 } from '../../src/gull/game/m1';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';
import { m1World } from './m1world';

describe('the last words have a plate (Y-18)', () => {
  it('is one short line, with no key in it', () => {
    expect(STAND_EASY.length).toBeLessThan(60);
    expect(STAND_EASY).not.toMatch(/[{}!]/);
  });

  it('stands easy only when every order that is not optional is done, and never in a lost file', () => {
    const m = new Mission1(m1World(), 7).init();
    m.start();
    expect(m.standingEasy()).toBe(false);
    for (const o of m.objectives) if (!o.optional && o.id !== 'deliver') m.completeObjective(o.id);
    expect(m.standingEasy(), 'the delivery is still to come').toBe(false);
    m.completeObjective('deliver');
    expect(m.standingEasy()).toBe(true);
    const lost = new Mission1(m1World(), 7).init();
    lost.start();
    for (const o of lost.objectives) if (!o.optional) lost.completeObjective(o.id);
    lost.compromise();
    expect(lost.standingEasy()).toBe(false);
  });

  // The stranger's own ending, as the review measured it: from the last order done to the sheet. The plate is up from
  // that step to the end, and no lesson or reminder is shown over it.
  for (const id of ['m1', 'm3', 'm4']) {
    it(`${id}: from the last order to the sheet, the plate and nothing taught`, () => {
      const { m } = layFile(id, { seed: REVIEW_SEEDS[0]! });
      const s = new Stranger(m);
      let lastOrder = -1;
      let plateFrom = -1;
      let plateOff = -1;
      let taught = '';
      s.each = () => {
        const asked = m.objectives.filter((o) => !o.optional);
        const allDone = asked.every((o) => o.state === 'done');
        if (allDone && lastOrder < 0) lastOrder = m.elapsed;
        const easy = m.standingEasy();
        if (easy && plateFrom < 0) plateFrom = m.elapsed;
        if (!easy && plateFrom >= 0 && m.running && plateOff < 0) plateOff = m.elapsed;
        const p = s.coach.prompt();
        if (easy && p && p.kind !== 'action' && !taught) taught = `${m.elapsed.toFixed(1)} s: ${p.text}`;
      };
      m.start();
      while (m.running && m.elapsed < 300) s.play(Math.min(300, m.elapsed + 5));
      expect(m.outcome).toBe('complete');
      expect(m.finished).toBe(true);
      expect(lastOrder).toBeGreaterThan(0);
      expect(plateFrom - lastOrder, 'the plate comes with the last order').toBeLessThan(0.05);
      expect(plateOff, 'the plate stays up until the sheet').toBe(-1);
      expect(m.elapsed - plateFrom, 'the last words take some seconds').toBeGreaterThan(2);
      expect(taught, 'nothing taught over the plate').toBe('');
    }, 300_000);
  }
});
