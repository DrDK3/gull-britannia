/**
 * File 1's sugar (beats m1.sugar_seen and m1.sugar, Design C1.3): the bowl on the field kitchen. Taken, Borovsky
 * finds his tea unsweetened at his next sip and goes up the lane to complain: a second way past the sentry. Rules on
 * their own, then flown with the player's inputs only (m1pilot.ts).
 */
import { describe, expect, it } from 'vitest';
import { fileRecord } from '../../src/gull/game/awards';
import { GuardState } from '../../src/gull/game/guard';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { M1, Mission1 } from '../../src/gull/game/m1';
import type { MissionEvent } from '../../src/gull/game/mission';
import { Narrator } from '../../src/gull/game/narrator';
import { line, pool } from '../../src/gull/game/story';
import { v3, type World } from '../../src/gull/game/world';
import { alongTheQuay, awayRoundTheTown, begin, deliverAndLunch, flightHooks, type Flight } from './m1pilot';
import { m1World } from './m1world';
import { realTown } from './realtown';

const DT = 1 / 60;
const radio = (ev: MissionEvent[]) => ev.flatMap((e) => (e.type === 'radio' ? [e.text] : []));

function mission(world: World = m1World()): Mission1 {
  const m = new Mission1(world).init();
  m.start();
  m.skipTutorial();
  return m;
}

function run(m: Mission1, seconds: number, ev: MissionEvent[] = [], until?: () => boolean): boolean {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, NO_CONTROLS);
    ev.push(...m.takeEvents());
    if (until?.()) return true;
  }
  return until ? until() : true;
}

/** Take the sugar from the kitchen, as from the air beside it, and put it down out of the way. */
function takeTheSugar(m: Mission1): void {
  const s = m.sugar.pos;
  m.gull.spawn(v3(s.e + 0.5, s.n, s.h + 0.3), -Math.PI / 2);
  m.gull.setMode(Mode.Air);
  m.step(DT, NO_CONTROLS);
  expect(m.prompt()).toMatch(/Snatch sugar/);
  m.interact();
  expect(m.beak).toBe(m.sugar);
  m.gull.spawn(v3(-345, 95, m.world.groundAt(-345, 95) + 0.05), 0);
  m.gull.setMode(Mode.Ground);
  for (let i = 0; i < 54; i++) m.step(DT, NO_CONTROLS); // (landfall) longer than a second tap: miss.ts SET_DOWN_AFTER_S
  m.interact();
  expect(m.beak).toBeUndefined();
}

describe('the sugar on the field kitchen', () => {
  it('stands on the kitchen’s top, a thing to take (not food); left alone, Borovsky never goes for it', () => {
    const m = mission();
    const k = M1.kitchen;
    expect(Math.hypot(m.sugar.pos.e - k.e, m.sugar.pos.n - k.n)).toBeLessThan(0.6);
    expect(m.sugar.isFood).toBe(false);
    expect(m.sugar.isMission).toBe(false);
    expect(m.sugar.isGrabbable()).toBe(true);
    run(m, 60);
    expect(m.sugarSent).toBe(false);
    expect(m.sentry.distractionKind()).not.toBe('sugar');
  });

  it('Mother mentions it once, to an operative looking at it', () => {
    const m = mission();
    const ev: MissionEvent[] = [];
    run(m, 3, ev);
    const s = m.sugar.pos;
    const at = v3(s.e + 6, s.n - 6, s.h + 4);
    for (let i = 0; i < 60; i++) {
      m.gull.spawn(at, Math.atan2(s.e - at.e, s.n - at.n), Math.atan2(s.h - at.h, Math.hypot(s.e - at.e, s.n - at.n)));
      m.gull.setMode(Mode.Air);
      m.step(DT, NO_CONTROLS);
      ev.push(...m.takeEvents());
    }
    run(m, 6, ev);
    expect(radio(ev).filter((t) => t === line('m1.sugar_seen'))).toHaveLength(1);
  });

  it('taken: the cook says so; at his next sip Borovsky goes up the lane to complain, and the table is left', () => {
    const m = mission();
    const ev: MissionEvent[] = [];
    run(m, 2, ev);
    const level = m.alert.level;
    takeTheSugar(m);
    expect(m.cook.speech?.text).toBe(pool('m1', 'cook').alarmed[0]);
    expect(m.sugarSent).toBe(false);
    // His next tea step (whenever in his round that comes), and he goes.
    expect(run(m, 40, ev, () => m.sugarSent)).toBe(true);
    expect(m.sentry.state).toBe(GuardState.Distracted);
    expect(m.sentry.distractionKind()).toBe('sugar');
    run(m, 0.1, ev);
    expect(radio(ev)).toContain(line('m1.sugar'));
    // Nobody was hit, nothing was seen: no rung on the ladder for the sugar.
    expect(m.alert.level).toBe(level);
    // Up the lane, and busy at the kitchen; his back to the table for a good while.
    let busy = 0;
    let away = 0;
    const t = m.dispatch.pos;
    for (let i = 0; i < 40 * 60 && m.sentry.distractionKind() === 'sugar'; i++) {
      run(m, DT, ev);
      if (m.sentry.isBusy()) busy += DT;
      if (Math.hypot(m.sentry.pos.e - t.e, m.sentry.pos.n - t.n) > 9) away += DT;
    }
    expect(busy).toBeGreaterThan(9);
    expect(away).toBeGreaterThan(12);
    // Once only.
    run(m, 60, ev);
    expect(m.sentry.distractionKind()).not.toBe('sugar');
    expect(radio(ev).filter((x) => x === line('m1.sugar'))).toHaveLength(1);
  });

  it('the dispatch taken while he is up the lane: delivered, a Saboteur, and Without', () => {
    const m = mission();
    const n = new Narrator(m).attach();
    run(m, 2);
    takeTheSugar(m);
    run(m, 40, [], () => m.sentry.isBusy() && m.sentry.distractionKind() === 'sugar');
    const d = m.dispatch.pos;
    m.gull.spawn(v3(d.e + 0.5, d.n, d.h + 0.3), -Math.PI / 2);
    m.gull.setMode(Mode.Air);
    m.step(DT, NO_CONTROLS);
    m.interact();
    expect(m.beak).toBe(m.dispatch);
    m.gull.spawn(v3(m.pot.pos.e, m.pot.pos.n + 0.5, m.pot.pos.h + 2), 0);
    m.gull.setMode(Mode.Air);
    m.lunchDone = true;
    m.interact();
    expect(m.dispatch.state).not.toBe(ItemState.Placed);
    expect(m.delivered).toBe(true);
    run(m, 20, [], () => m.finished);
    expect(m.finished).toBe(true);
    const r = m.computeResults();
    if (m.stats.spotted === 0) expect(m.approach().id).toBe('saboteur');
    const rec = fileRecord(m, n.chronicle.facts, r)!;
    expect(rec.awarded.map((a) => a.id)).toContain('m1.without');
  });
});

/**
 * The sugar route: up the lane to the field kitchen, the sugar taken off its top and left on the Custom House gutter;
 * on the gutter among the loafers until Borovsky has found his tea wants it and gone up the lane; drop, snatch, out
 * along the quay, and home by the Dorothy May and lunch.
 */
function sugarRoute(world: World, seed = 7): Flight {
  const f = begin(world, seed);
  const { p, m } = f;
  const s = m.sentry;
  p.takeOff();
  const sg = m.sugar.pos;
  p.cruiseTo(v3(sg.e - 4, sg.n + 12, sg.h + 6), 6, 90, 30);
  const took = p.pressWhen(/Snatch sugar/, v3(sg.e, sg.n, sg.h + 0.4), 30);
  p.note(`sugar: ${took && m.beak === m.sugar}; cook: ${m.cook.speech?.text ?? '-'}; spotted ${m.stats.spotted}`);
  p.climbOut(0, sg.h + 14, 8);
  // Let go of it over the lane: it is gone from the kitchen, which is all that matters.
  p.note(`climbed out: ${m.prompt()}; beak ${m.beak?.name ?? 'empty'}`);
  if (m.beak === m.sugar) m.interact();
  const gp = m.gutterPerch.pos;
  p.cruiseTo(v3(gp.e + 1, gp.n + 40, gp.h + 8), 12, 90);
  const landed = p.landOn(m.gutterPerch, 30);
  p.note(`on the gutter: ${landed}; the sugar ${m.sugar.state}; beak ${m.beak?.name ?? 'empty'}`);
  for (let i = 0; i < 120 * 60 && !(s.distractionKind() === 'sugar' && s.isBusy()); i++) {
    p.lookAt(m.dispatch.pos);
    p.step();
  }
  p.note(`he is up the lane: ${s.distractionKind() === 'sugar'}; suspicion ${s.suspicion.toFixed(0)}`);
  const got = p.dropAndSnatch(() => m.dispatch.pos);
  p.note(`snatched: ${got}; spotted ${m.stats.spotted}`);
  p.climbOut(alongTheQuay(m), m.dispatch.home.pos.h + 18, 8);
  awayRoundTheTown(p);
  deliverAndLunch(f);
  return f;
}

describe('the sugar, flown with the player’s inputs only', () => {
  for (const [name, world] of [
    ['the stand-in town', m1World],
    ['the real town', realTown],
  ] as const) {
    it(`on ${name}: the sugar taken, Borovsky up the lane about it, the dispatch taken unseen and delivered; Without`, () => {
      let n: Narrator | undefined;
      flightHooks.onBegin = (m) => (n = new Narrator(m).attach());
      const f = sugarRoute(world());
      flightHooks.onBegin = undefined;
      const { p, m } = f;
      const story = p.log.join('\n');
      expect(m.sugarSent, story).toBe(true);
      expect(p.results, story).toBeDefined();
      expect(p.results!.outcome, story).toBe('complete');
      expect(m.delivered, story).toBe(true);
      expect(m.stats.spotted, story).toBe(0);
      expect(p.results!.lines.some((l) => l[0].startsWith('Approach: Saboteur')), story).toBe(true);
      const rec = fileRecord(m, n!.chronicle.facts, p.results!)!;
      expect(rec.awarded.map((a) => a.id)).toContain('m1.without');
    });
  }
});
