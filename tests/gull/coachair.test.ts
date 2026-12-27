/**
 * The coach's lessons about the air: kiting, offered where the wind is strong enough (face it, ease off, hang), and
 * the long call in free flight. Flown with the player's inputs only.
 */
import { describe, expect, it } from 'vitest';
import { Coach, KITE_LESSON } from '../../src/gull/game/coach';
import { FreeFlight } from '../../src/gull/game/free';
import type { GullControls } from '../../src/gull/game/gull';
import type { Mission } from '../../src/gull/game/mission';
import { WEATHERS, type WeatherId } from '../../src/gull/game/weather';
import { m1World } from './m1world';
import { DT, Pilot } from './pilot';
import { realTown } from './realtown';

class Pupil extends Pilot {
  readonly coach: Coach;
  readonly seen: string[] = [];
  readonly texts: string[] = [];

  constructor(m: Mission) {
    super(m);
    this.coach = new Coach(m);
  }

  override step(c: Partial<GullControls> = {}, poop = false): void {
    super.step(c, poop);
    this.coach.step(DT);
    const p = this.coach.prompt();
    if (p && this.seen[this.seen.length - 1] !== p.id) this.seen.push(p.id);
    if (p && this.texts[this.texts.length - 1] !== p.text) this.texts.push(p.text);
  }
}

const free = (w?: WeatherId, world = realTown()) => {
  const m = new FreeFlight(world, w).init();
  m.start();
  return new Pupil(m);
};

describe('the kiting lesson', () => {
  it('in a gale: face the wind, ease off, hang, and it is learnt', () => {
    const p = free('gale');
    const g = p.g;
    const up = (WEATHERS.gale.windFromDeg * Math.PI) / 180;
    // Fly downwind a moment: the lesson asks for the turn.
    for (let i = 0; i < 60; i++) {
      p.look(up + Math.PI, 0);
      p.step({ forward: g.pos.h - p.m.world.waterLevel < 15 });
    }
    expect(p.coach.prompt()?.id).toBe('kite');
    expect(p.coach.prompt()?.text).toMatch(/Turn to face it/);
    // Turn into it.
    for (let i = 0; i < 4 * 60; i++) {
      p.look(up, 0);
      p.step({ forward: g.pos.h - p.m.world.waterLevel < 15 });
    }
    expect(p.coach.prompt()?.text).toMatch(/Hold \{back\} to ease off/);
    // Ease off and hang.
    for (let i = 0; i < 60; i++) {
      p.look(up, 0);
      p.step({ back: true });
    }
    expect(g.kiting).toBe(true);
    expect(p.coach.prompt()?.text).toMatch(/^Hanging/);
    for (let i = 0; i < 3 * 60; i++) {
      p.look(up, 0);
      p.step({ back: true });
    }
    expect(p.coach.learned()).toContain('kite');
    expect(p.coach.prompt()?.id).not.toBe('kite');
  });

  it('is not offered in File 1’s gentle breeze, nor in the calm', () => {
    for (const p of [free(undefined, m1World()), free('calm')]) {
      for (let i = 0; i < 20 * 60; i++) p.step({ forward: p.g.airSpeed < 12 });
      expect(p.seen).not.toContain('kite');
    }
  });

  it('is said for a few seconds, then rests until the gull faces the wind (review S-12)', () => {
    const p = free('breeze');
    const g = p.g;
    const up = (WEATHERS.breeze.windFromDeg * Math.PI) / 180;
    let shown = 0;
    // Downwind and then across it for half a minute: the lesson is up for a few seconds, and then it is quiet.
    for (let i = 0; i < 32 * 60; i++) {
      p.look(up + (i < 12 * 60 ? Math.PI : Math.PI / 2), 0);
      p.step({ forward: g.pos.h - p.m.world.waterLevel < 15 });
      if (p.coach.prompt()?.id === 'kite') shown += DT;
    }
    expect(g.isAirborne()).toBe(true);
    expect(shown).toBeGreaterThan(5);
    expect(shown).toBeLessThan(10);
    expect(p.coach.prompt()?.id).not.toBe('kite');
    // Into the wind, where it can be tried: it is said again.
    let back = false;
    for (let i = 0; i < 12 * 60 && !back; i++) {
      p.look(up, 0);
      p.step({ forward: g.pos.h - p.m.world.waterLevel < 15 });
      back = p.coach.prompt()?.id === 'kite';
    }
    expect(back).toBe(true);
    expect(p.coach.prompt()?.text).toMatch(/Into the wind|Hanging/);
  });

  it('(firstweek) keeps to one set of words for a gull weaving about the edge of the wind', () => {
    const p = free('breeze');
    const g = p.g;
    const eye = (): number => Math.atan2(-g.wind.e, -g.wind.n);
    for (let i = 0; i < 12 * 60; i++) {
      p.look(eye() + 0.5 + (Math.floor(i / 12) % 2 ? 0.06 : -0.06), 0, false);
      p.step({ forward: g.pos.h - p.m.world.waterLevel < 15 });
    }
    expect(p.seen).toContain('kite');
    expect(p.texts.filter((t) => /kite|ease off/.test(t)).length).toBeLessThanOrEqual(2);
  });

  it('is taught on any operation once the wind allows it', () => {
    expect(new Coach(free().m).lessons.map((l) => l.id)).toContain('kite');
    expect(KITE_LESSON.optional).toBe(true);
  });
});

describe('the long call lesson', () => {
  it('comes up in free flight and goes once the call is given', () => {
    const p = free('calm');
    for (let i = 0; i < 25 * 60; i++) p.step({ forward: p.g.airSpeed < 12 });
    expect(p.coach.prompt()?.id).toBe('call');
    expect(p.coach.prompt()?.text).toContain('{call}');
    p.m.press('call');
    p.step();
    p.step();
    expect(p.coach.learned()).toContain('call');
    expect(p.coach.prompt()?.id).not.toBe('call');
  });

  it('is said once, for a few seconds, if the call is not given', () => {
    const p = free('calm');
    let shown = 0;
    for (let i = 0; i < 90 * 60; i++) {
      p.step({ forward: p.g.airSpeed < 12 });
      if (p.coach.prompt()?.id === 'call') shown += DT;
    }
    expect(shown).toBeGreaterThan(5);
    expect(shown).toBeLessThan(10);
  });
});
