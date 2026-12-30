/**
 * (play10, B-23) File 1's second sitting when it goes wrong: a paper knocked out of the beak has the prompt and the marker
 * once nobody is looking, and never before; and a gull with both papers in and no lunch is told what is still wanted,
 * and the file ends when it has had it. (The tenth review: a stranger stood 502 s under "They have seen you" on start
 * 127704, and two pilots' files never ended: they had missed the pasty, which is an order.)
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { Mission1 } from '../../src/gull/game/m1';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';
import { theNoise } from './m1second';
import { DT } from './pilot';
import { realTown } from './realtown';
import { Stranger, TAIL_S, layFile } from './stranger';

describe('a paper lost from the beak, File 1 sat again', () => {
  it('has the prompt and the marker while nobody looks, and neither while somebody does', () => {
    const m = new Mission1(m1World(), 7, 2).init();
    m.start();
    const step = (s: number) => {
      for (let i = 0; i < s * 60; i++) m.step(DT, NO_CONTROLS, false);
    };
    // The dispatch taken, and dropped: on the nest's own flat roof, far from anybody, the gull eight metres off.
    const d = m.dispatch;
    d.covered = false;
    m.gull.pos = v3(d.pos.e, d.pos.n, d.pos.h + 0.8);
    m.gull.launched = true;
    step(0.1);
    m.interact();
    expect(m.beak).toBe(d);
    const nest = m.perches.find((p) => p.id === 'nest')!.pos;
    m.gull.pos = v3(nest.e, nest.n, nest.h + 0.35);
    m.gull.vel = v3();
    m.gull.mode = Mode.Ground;
    step(0.9); // (landfall) longer than a second tap: miss.ts SET_DOWN_AFTER_S
    m.interact();
    expect(m.beak).toBeUndefined();
    m.carbon!.take();
    m.completeObjective('carbon');
    m.gull.pos = v3(nest.e + 8, nest.n, m.world.footAt(nest.e + 8, nest.n) + 0.35);
    for (const x of [m.sentry, m.watch.corporal]) x.enter(0);
    step(0.5);
    expect(d.state).not.toBe(ItemState.Placed);
    expect(m.prompt()).toMatch(/^The dispatch is lying at the marker\./);
    expect(m.currentTarget()).toEqual(d.pos);
    // An eye on it: wait, or away to the fort's wall; the marker goes with the words.
    m.watch.corporal.watches = () => true;
    m.watch.corporal.isBusy = () => false;
    expect(m.prompt()).toMatch(/^One of them is looking at the dispatch/);
    if (!m.gull.isPerched()) expect(m.currentTarget()).toEqual(m['fortPerch'].pos);
  });

  it('is picked up again and brought home from start 127704, and no prompt stands a minute', () => {
    const { m } = layFile('m1', { seed: 127704, sitting: 2 });
    const s = new Stranger(m);
    let last = '';
    let since = 0;
    let longest = 0;
    s.each = () => {
      const p = s.coach.prompt()?.text ?? '';
      if (p !== last) since = m.elapsed;
      last = p;
      longest = Math.max(longest, m.elapsed - since);
    };
    m.start();
    s.play(400);
    expect(m.outcome).toBe('complete');
    expect(m.finished).toBe(true);
    expect(longest).toBeLessThan(60);
  }, 300_000);
});

describe('{flap} held from before the gull came to its feet', () => {
  it('does not take it off at once, and does within a second and a bit', () => {
    const m = new Mission1(m1World(), 7, 2).init();
    m.start();
    const nest = m.perches.find((p) => p.id === 'nest')!.pos;
    m.gull.pos = v3(nest.e, nest.n, nest.h + 0.6);
    m.gull.mode = Mode.Air;
    m.gull.launched = true;
    m.gull.vel = v3(0, 0, -1);
    const flap = { ...NO_CONTROLS, flap: true };
    m.step(DT, flap, false);
    m.gull.land(false);
    let on = 0;
    for (let i = 0; i < 120 && (m.gull.mode as number) === Mode.Ground; i++, on += DT) m.step(DT, flap, false);
    expect(m.gull.isAirborne()).toBe(true);
    expect(on).toBeGreaterThan(0.8);
    expect(on).toBeLessThan(1.3);
  });
});

describe('both papers in the pot, and no lunch', () => {
  it('says that lunch is still an order, and ends when it has been had', () => {
    const f = theNoise(realTown(), 16838, undefined, false);
    const m = f.m;
    expect(m.objectiveState('deliver')).toBe('done');
    expect(m.objectiveState('lunch')).toBe('active');
    expect(m.finished).toBe(false);
    const s = new Stranger(m);
    const said = new Set<string>();
    s.each = () => said.add(s.coach.prompt()?.text ?? '');
    s.play(m.elapsed + 200);
    expect(m.finished, [...said].join('\n')).toBe(true);
    expect(m.outcome).toBe('complete');
    expect(s.tail).toBeLessThanOrEqual(TAIL_S);
  }, 300_000);
});
