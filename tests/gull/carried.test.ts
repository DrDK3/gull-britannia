/**
 * The marker and the highlighted order follow what is in the bill (fresh-eyes review, rank 6): with one of the
 * operation's own things carried, both lead to where it goes, in every file, whatever else is still on the list.
 */
import { describe, expect, it } from 'vitest';
import type { Item } from '../../src/gull/game/items';
import { Mission1 } from '../../src/gull/game/m1';
import { Mission2 } from '../../src/gull/game/m2';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import { M4_WATER, Mission4 } from '../../src/gull/game/m4';
import { M5_WATER, Mission5 } from '../../src/gull/game/m5';
import { M6_WATER, Mission6 } from '../../src/gull/game/m6';
import type { Mission } from '../../src/gull/game/mission';
import { m1World } from './m1world';
import { realTown } from './realtown';

/** Into the bill as the player's snatch would put it (the mission's own reaction included). */
function take(m: Mission, it: Item): void {
  const grab = (m as unknown as { grab(it: Item): void }).grab.bind(m);
  if (it.covered) grab(it);
  grab(it);
  expect(m.beak).toBe(it);
}

/** Where the marker is, against a drop's place. */
function onDrop(m: Mission, id: string): boolean {
  const t = m.currentTarget();
  const d = m.drops.find((x) => x.id === id)!;
  return !!t && Math.hypot(t.e - d.pos.e, t.n - d.pos.n, t.h - d.pos.h) < d.radius + 1;
}

describe('what is in the bill decides the marker and the order', () => {
  it('File 1: the dispatch goes to the pot, though lunch is still to do', () => {
    const m = new Mission1(m1World(), 3).init();
    m.start();
    m.skipTutorial();
    take(m, m.dispatch);
    expect(m.objectiveState('lunch')).toBe('active');
    expect(m.currentOrder()?.id).toBe('deliver');
    expect(onDrop(m, 'dorothy:pot')).toBe(true);
  });

  it('File 1: food in the bill is not the operation’s, and changes nothing', () => {
    const m = new Mission1(m1World(), 3).init();
    m.start();
    m.skipTutorial();
    take(m, m.chips[0]!);
    expect(m.carriedOrder()).toBeUndefined();
    expect(m.currentOrder()?.id).toBe('lunch');
  });

  it('File 2: the Inspection Order goes to the pot, though Voronova is not yet tagged', () => {
    const m = new Mission2(m1World(), 11).init();
    m.start();
    expect(m.objectiveState('scout')).toBe('active');
    take(m, m.document);
    // The scout order is still active and listed first: before, it kept the marker on the lectern.
    expect(m.objectiveState('scout')).toBe('active');
    expect(m.currentOrder()?.id).toBe('deliver');
    expect(onDrop(m, 'dorothy:pot')).toBe(true);
  });

  it('File 3: the tin goes home to the nest', () => {
    const m = new Mission3(realTown(M3_WATER), 7).init();
    m.start();
    m.skipTutorial();
    m.counted = true; // (play10) looked through already, under the wall
    take(m, m.tin);
    expect(m.currentOrder()?.id).toBe('home');
    expect(onDrop(m, 'home')).toBe(true);
  });

  it('File 4: the wheel goes to Mrs Wimbush’s roof', () => {
    const m = new Mission4(realTown(M4_WATER), 7).init();
    m.start();
    m.skipTutorial();
    take(m, m.wheel);
    expect(m.currentOrder()?.id).toBe('deliver');
    expect(onDrop(m, 'roof')).toBe(true);
  });

  it('File 5: the wheel to the chalk circle, and the film to the pot', () => {
    const m = new Mission5(realTown(M5_WATER), 7).init();
    m.start();
    m.skipTutorial();
    take(m, m.wheel);
    expect(m.currentOrder()?.id).toBe('circle');
    expect(onDrop(m, 'circle')).toBe(true);
    const f = new Mission5(realTown(M5_WATER), 7).init();
    f.start();
    f.skipTutorial();
    // After the exchange at the circle (before it, taking the film ends the operation).
    (f as unknown as { exchangeAt: number }).exchangeAt = f.elapsed;
    f.setObjective('circle', 'done');
    f.setObjective('released', 'active');
    take(f, f.film);
    // "Released" is still listed before the film and its delivery.
    expect(f.objectiveState('released')).toBe('active');
    expect(f.currentOrder()?.id).toBe('deliver');
    expect(onDrop(f, 'dorothy:pot')).toBe(true);
  });

  it('File 6: the warrant has no drop; the order after it (into Borovsky’s hand) leads, as listed', () => {
    const m = new Mission6(realTown(M6_WATER), 7).init();
    m.start();
    m.skipTutorial();
    take(m, m.warrant);
    expect(m.carriedOrder()).toBeUndefined();
    expect(m.currentOrder()?.id).toBe('given');
  });
});
