/**
 * (V-2, the fifth review) File 1's moment to steal. Twenty strangers of twenty sat on the Custom House gutter or the
 * lamp until the courier came back: the prompt said "The table is yours: go." and named no action, and {land} at the
 * marker came down on the gutter or the lamp, not at the table. Now the prompt says how ({flap} off, {land} on the
 * table, {interact}), {land} looking at the dispatch's marker comes down on the table beside it, and a dispatch
 * knocked out of the beak on the way has the marker back on it. The stranger's whole runs: strangerFinishes1.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { Coach } from '../../src/gull/game/coach';
import { Mode, NO_CONTROLS, type GullControls } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M1, Mission1 } from '../../src/gull/game/m1';
import { M1_STORY } from '../../src/gull/game/story/m1';
import { dist, v3, type V3 } from '../../src/gull/game/world';
import { m1World } from './m1world';

const DT = 1 / 60;
const GO = M1_STORY.toasts!.planGo!;
const GO_AIR = M1_STORY.toasts!.planGoAir!;

function step(m: Mission1, n: number, c: Partial<GullControls> = {}): void {
  for (let i = 0; i < n; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    m.takeEvents();
  }
}

function tagged(): Mission1 {
  const m = new Mission1(m1World(), 7).init();
  m.start();
  m.skipTutorial();
  m.lessonsSkipped = true;
  m.sentry.tagged = true;
  m.completeObjective('scout');
  return m;
}

function airborneAt(m: Mission1, from: V3, at: V3): void {
  const g = m.gull;
  const yaw = Math.atan2(at.e - from.e, at.n - from.n);
  g.spawn(from, yaw, Math.atan2(at.h - from.h, Math.hypot(at.e - from.e, at.n - from.n)));
  g.setMode(Mode.Air);
  g.launched = true;
  g.airSpeed = 8;
  g.flyDir = { e: Math.sin(yaw), n: Math.cos(yaw), h: 0 };
  g.vel = { e: g.flyDir.e * 8, n: g.flyDir.n * 8, h: 0 };
}

describe('File 1: the moment to steal (V-2)', () => {
  it('"go" names the actions that take the dispatch, on its feet and in the air, and never a key', () => {
    for (const t of [GO, GO_AIR]) {
      expect(t).toMatch(/\{land\}/);
      expect(t).toMatch(/\{interact\}/);
      expect(t).toMatch(/table/);
      expect(t).not.toMatch(/\[[A-Z]\]/);
    }
    expect(GO).toMatch(/^His back is turned\. \{flap\}/);
    const m = tagged();
    m.gull.spawn(m.gutterPerch.pos, Math.PI / 2, -0.5);
    m.gull.perch = m.gutterPerch;
    let seen = false;
    for (let i = 0; i < 60 * 60 && !seen; i++) {
      step(m, 1);
      seen = m.backTurned();
    }
    expect(seen).toBe(true);
    // (W-18) His back turned beside the table is not yet "go": the plate waits for his ears.
    expect(new Coach(m).prompt()?.text).toBe(M1_STORY.toasts!.planSoon);
    let gone = false;
    for (let i = 0; i < 20 * 60 && !gone; i++) {
      step(m, 1);
      gone = m.backTurned() && m.outOfEarshot();
    }
    expect(gone).toBe(true);
    expect(new Coach(m).prompt()?.text).toBe(GO);
  });

  it('{land} looking at the dispatch from the lamp’s side comes down on the table beside it, within a beak’s reach', () => {
    const m = tagged();
    const d = m.dispatch.pos;
    // From over the lamp: the lamp and the gutter are both near the line of sight.
    airborneAt(m, v3(M1.coveLamp.e, M1.coveLamp.n, d.h + 5), d);
    let down = false;
    for (let i = 0; i < 4 * 60 && !down; i++) {
      step(m, 1, { land: true });
      down = m.gull.mode === Mode.Ground;
    }
    expect(down).toBe(true);
    expect(m.gull.perch?.id).not.toBe('lamp');
    expect(m.gull.perch?.id).not.toBe('gutter');
    expect(dist(m.gull.pos, d)).toBeLessThan(1.5);
    expect(m.findGrabbable()).toBe(m.dispatch);
    m.interact();
    step(m, 1);
    expect(m.beak).toBe(m.dispatch);
  });

  it('the landing assist goes on choosing the lamp for a gull looking at the lamp', () => {
    const m = tagged();
    const lamp = m.lampPerch.pos;
    airborneAt(m, v3(lamp.e + 8, lamp.n + 6, lamp.h + 3), lamp);
    expect(m.findPerch(m.gull.pos, m.gull.lookDir(), 18, 42)?.id).toBe('lamp');
  });

  it('a dispatch knocked out of the beak has the marker back on it, not on the pot', () => {
    const m = tagged();
    m.gull.spawn(v3(M1.table.e + 0.9, M1.table.n + 0.1, 3.8), -Math.PI / 2);
    step(m, 12);
    m.interact();
    step(m, 1);
    expect(m.beak).toBe(m.dispatch);
    expect(m.objectiveState('deliver')).toBe('active');
    expect(dist(m.currentTarget()!, m.pot.pos)).toBeLessThan(0.01);
    // Knocked out of the beak: the marker goes back to it.
    m.knockGull(m.gull.pos, v3(1, 0, 0), 3);
    expect(m.beak).toBeUndefined();
    step(m, 30);
    expect(m.dispatch.state).toBe(ItemState.Loose);
    expect(dist(m.currentTarget()!, m.dispatch.pos)).toBeLessThan(0.01);
  });
});
