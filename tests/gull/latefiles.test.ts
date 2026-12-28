/**
 * (latefiles) What a first-time player met in Files 6, 7 and 8 and was mended: told to break the line of sight on the
 * one rail where waiting is right (File 6); a prompt that went to and fro as the gull skimmed the water, and a hit it
 * never saw (File 7); the half minute behind the gun with nothing to do (File 8). The river beside Mrs Wimbush is in
 * escort6.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS, RADIUS } from '../../src/gull/game/gull';
import { RULES } from '../../src/gull/game/awards';
import { ItemState } from '../../src/gull/game/items';
import { M7_WATER, Mission7, HOME_PROMPT } from '../../src/gull/game/m7';
import { M8, M8_WATER, Mission8, SECOND_SHOVE_S } from '../../src/gull/game/m8';
import { MOMENT_PRINTS, Photographer } from '../../src/gull/game/photographs';
import { beat } from '../../src/gull/game/story';
import { v3 } from '../../src/gull/game/world';
import { fresh as fresh6 } from './m6pilot';
import { ArchivePilot } from './m8pilot';
import { realTown } from './realtown';

const DT = 1 / 60;

describe('File 6: seen on the queue’s rail', () => {
  it('Mother says to stay on it, as the prompt does; elsewhere she says what she says', () => {
    for (const onRail of [true, false]) {
      const { m } = fresh6(1967);
      m.warrant.state = ItemState.Held;
      m.beak = m.warrant;
      const b = m.borovsky.pos;
      m.gull.spawn(onRail ? v3(b.e, b.n + 1.2, b.h + 1.0) : v3(b.e, b.n + 30, b.h + 12), 0);
      expect(m.onQueueRail()).toBe(onRail);
      m.takeEvents();
      m.sayLine('common.spotted', 0, { who: 'Cpl. Dunayev' });
      const said = m.takeEvents().flatMap((e) => (e.type === 'radio' ? [e.text] : [])).join(' ');
      expect(/Stay on the rail/.test(said), said).toBe(onRail);
      expect(/Break the line of sight/.test(said), said).toBe(!onRail);
    }
  });
});

describe('File 7: after the hit', () => {
  function hit(): Mission7 {
    const m = new Mission7(realTown(M7_WATER), 7).init().skipWalkIn();
    m.start();
    m.gull.controlsEnabled = true;
    (m as unknown as { onTargetHit(t: unknown, p: unknown): void }).onTargetHit((m as unknown as { ventTarget: unknown }).ventTarget, { fromFlock: false });
    return m;
  }

  it('a gull that touches the water for a second is not told to take off; one that sits on it is', () => {
    const m = hit();
    const wl = m.world.waterLevel;
    m.gull.spawn(v3(860, -880, wl + RADIUS), 0);
    for (let i = 0; i < 60; i++) m.step(DT, { ...NO_CONTROLS });
    expect(m.gull.isAirborne()).toBe(false);
    expect(m.prompt()).not.toBe(HOME_PROMPT.up);
    for (let i = 0; i < 60; i++) m.step(DT, { ...NO_CONTROLS });
    expect(m.prompt()).toBe(HOME_PROMPT.up);
  });

  it('the print of the ventilator is due on the way home, from a clear place, and is kept for the sheet', () => {
    const m = hit();
    const ph = new Photographer(m);
    expect(ph.moment).toBeTruthy();
    const s = ph.moment!.shot;
    expect(Math.hypot(s.eye.e - s.at.e, s.eye.n - s.at.n), 'not from straight overhead').toBeGreaterThan(5);
    expect(m.momentDue()).toBe(false);
    for (let i = 0; i < 6 * 60; i++) m.step(DT, { ...NO_CONTROLS });
    expect(m.momentDue()).toBe(true);
    expect(ph.endPrints('complete').map((p) => p.caption)).toContain(MOMENT_PRINTS.m7!.kept);
  });
});

describe('File 8: the archivist pointed out', () => {
  it('only from before his doorway, where he is on the screen: not a metre and a half short of it, along the passage', () => {
    const m = new Mission8(realTown(M8_WATER), 1967).init();
    m.start();
    for (const [u, seen] of [[4.0, false], [4.7, false], [5.6, true]] as const) {
      m.gull.spawn(v3(m.at([u, 7.35]).e, m.at([u, 7.35]).n, m.at([u, 7.35]).h + RADIUS + 0.03), 0);
      expect(m.place()).toBe('passage');
      expect(/^Look at him/.test(m.prompt()), `${u} m`).toBe(seen);
      // And then the marker is on the man, to say which way to look.
      const t = m.currentTarget()!;
      const h = m.archivist.pos;
      expect(Math.hypot(t.e - h.e, t.n - h.n) < 0.1, `the marker, ${u} m`).toBe(seen);
      expect(m.markerNear(), 'shown, though he is near').toBe(seen ? 1 : undefined);
    }
  });
});

describe('File 8: while he is gone for his pen', () => {
  function toTheGun(second: boolean): { away: number; m: Mission8; p: ArchivePilot } {
    const m = new Mission8(realTown(M8_WATER), 1967).init();
    m.start();
    const p = new ArchivePilot(m);
    expect(p.walkWay([[3.75, 3.95], M8.gunSpot])).toBe(true);
    m.interact();
    expect(p.wait(40, () => m.onPenTrip())).toBe(true);
    // Not under his hands: only once he is out of the casemate.
    expect(m.canShoveAgain()).toBe(false);
    expect(p.wait(20, () => m.canShoveAgain())).toBe(true);
    expect(m.prompt()).toMatch(/\{interact\}: the gun again/);
    if (second) {
      m.interact();
      p.step();
      expect(m.secondShove).toBe(true);
      expect(m.gunUses, 'the one errand still').toBe(1);
      expect(m.canShoveAgain()).toBe(false);
      expect(m.prompt()).toMatch(/^Wait\./);
      expect(p.wait(1, () => m.gunTurn === 1)).toBe(true);
    }
    expect(p.wait(60, () => m.atGun() && m.penFoundAt >= 0)).toBe(true);
    const at = m.elapsed;
    expect(p.wait(80, () => !m.away())).toBe(true);
    if (second) expect(p.said).toContain(beat('m8.again').lines[0]!.text);
    // The day book has the entries this player gave him.
    expect(RULES.m8!.intercept!(m, {} as never, { outcome: 'complete' } as never)).toBe(second ? 1 : undefined);
    return { away: m.elapsed - at, m, p };
  }

  it('the gun may be shoved again, once, and the window at his table is so much longer', () => {
    const once = toTheGun(false);
    const twice = toTheGun(true);
    expect(twice.away - once.away).toBeCloseTo(SECOND_SHOVE_S, 0);
  });
});
