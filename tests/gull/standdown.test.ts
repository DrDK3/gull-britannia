/**
 * (the ninth review, Z-1 and Z-2) Two things a returning player met in the second sittings.
 *
 * Z-1: Mother says a carbon can be put down on a roof for a minute, and seventeen seconds after it was set down on the
 * Custom House gutter a soldier had taken it back, from nine metres under it. A man picks up what he can reach
 * (Guard.canReach): a thing on the quay, a table or a wall's top, and not a thing on a roof.
 *
 * Z-2: "The job is done. Stand easy while the file is closed." stood beside "ALERT: ALARMED" for 54 s, with caps being
 * thrown. Once every order that is not optional is done the garrison stands down with the player: the ladder falls to
 * the bottom and takes nothing more, and a roused man goes back to his post (Mission.updateStealth, AlertLadder.standDown,
 * Guard.standDown). The peak is kept for the sheet.
 */
import { describe, expect, it } from 'vitest';
import { AlertLevel } from '../../src/gull/game/alert';
import { GuardState, REACH_UP_M } from '../../src/gull/game/guard';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M1, Mission1 } from '../../src/gull/game/m1';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';

const DT = 1 / 60;

function mission(): Mission1 {
  const m = new Mission1(m1World(), 7).init();
  m.start();
  m.skipTutorial();
  return m;
}

function run(m: Mission1, seconds: number, until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, NO_CONTROLS, false);
    if (until?.()) return true;
  }
  return until ? until() : true;
}

/** The dispatch off the table and into the beak, the sentry at the far end of his beat. */
function withDispatch(): Mission1 {
  const m = mission();
  m.sentry.jumpToStep(2);
  m.gull.spawn(v3(M1.table.e + 0.9, M1.table.n + 0.1, 3.8), -Math.PI / 2);
  run(m, 0.2);
  m.interact();
  expect(m.beak).toBe(m.dispatch);
  return m;
}

describe('a soldier takes back only what he can reach (Z-1)', () => {
  it('leaves a paper on the Custom House gutter where it lies, and never leaves the quay for it', () => {
    const m = withDispatch();
    const g = m.gutterPerch.pos;
    m.gull.spawn(v3(g.e, g.n, g.h), 0);
    run(m, 0.9); // (landfall) longer than a second tap: miss.ts SET_DOWN_AFTER_S
    m.interact();
    expect(m.dispatch.state).toBe(ItemState.Loose);
    expect(m.dispatch.pos.h - m.sentry.pos.h, 'the gutter is well over his head').toBeGreaterThan(4);
    // The gull goes; he looks straight at it for a minute and a half.
    m.gull.spawn(v3(-396, 346, 14.35), 0);
    let highest = -Infinity;
    let recovering = 0;
    for (let i = 0; i < 90 * 60; i++) {
      m.step(DT, NO_CONTROLS, false);
      highest = Math.max(highest, m.sentry.pos.h);
      if (m.sentry.state === GuardState.Recover) recovering++;
    }
    expect(m.dispatch.state, 'still on the gutter').toBe(ItemState.Loose);
    expect(m.stats.recoveredByGuard).toBe(0);
    expect(recovering, 'he never sets out for it').toBe(0);
    expect(highest, 'and never stands on the roof').toBeLessThan(g.h - 4);
  });

  it('reaches a table and a wall’s top, and not a first-floor sill', () => {
    const m = mission();
    const s = m.sentry;
    const at = (dh: number, d = 0) => v3(s.pos.e + d, s.pos.n, s.pos.h + dh);
    expect(s.canReach(at(0))).toBe(true);
    expect(s.canReach(at(0.8)), 'a table').toBe(true);
    expect(s.canReach(at(REACH_UP_M))).toBe(true);
    expect(s.canReach(at(3.2)), 'a sill over his head').toBe(false);
    expect(s.canReach(at(3.2, 10)), 'the same height up a steep street').toBe(true);
    expect(s.canReach(at(9, 16)), 'a roof seen from across the quay').toBe(false);
  });
});

describe('the garrison stands down when the job is done (Z-2)', () => {
  it('drops the ladder, sends a roused man back to his post and takes no more incidents', () => {
    const m = mission();
    const s = m.sentry;
    m.alert.heat = 85;
    run(m, 0.05);
    expect(m.alert.level).toBe(AlertLevel.Alarmed);
    // The gull under his nose until he is roused.
    m.gull.spawn(v3(s.pos.e + 1.5, s.pos.n, s.pos.h), 0);
    expect(run(m, 20, () => s.state === GuardState.Alert || s.state === GuardState.Suspicious || s.state === GuardState.Investigate)).toBe(true);
    expect(m.standingEasy()).toBe(false);
    // Every order that is not optional done: the file is closing.
    for (const o of m.objectives) if (!o.optional) o.state = 'done';
    expect(m.standingEasy()).toBe(true);
    run(m, 0.1);
    expect(m.alert.level, 'the ladder is at the bottom').toBe(AlertLevel.Calm);
    expect(m.alert.peak, 'the peak is kept for the sheet').toBe(AlertLevel.Alarmed);
    expect(s.stoodDown).toBe(true);
    expect([GuardState.Return, GuardState.Routine]).toContain(s.state);
    // The gull still under his nose, and an incident on top: nothing.
    m.thrown.length = 0;
    m.raiseAlert('hit', 60);
    for (let i = 0; i < 20 * 60 && m.running; i++) {
      m.step(DT, NO_CONTROLS, false);
      expect(m.alert.level).toBe(AlertLevel.Calm);
      expect([GuardState.Return, GuardState.Routine, GuardState.Distracted]).toContain(s.state);
      expect(m.thrown.length, 'nothing is thrown').toBe(0);
    }
    expect(s.seesGull).toBe(false);
  });

  it('stands to again if an order opens', () => {
    const m = mission();
    const open = m.objectives.filter((o) => !o.optional);
    for (const o of open) o.state = 'done';
    run(m, 0.1);
    expect(m.alert.stood).toBe(true);
    expect(m.sentry.stoodDown).toBe(true);
    open[0]!.state = 'active';
    run(m, 0.1);
    expect(m.alert.stood).toBe(false);
    expect(m.sentry.stoodDown).toBe(false);
    m.raiseAlert('spotted', 30);
    expect(m.alert.level).toBeGreaterThan(AlertLevel.Calm);
  });
});
