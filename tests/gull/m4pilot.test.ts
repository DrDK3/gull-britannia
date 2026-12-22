/**
 * File 4's ways through, flown and walked by a pilot with the player's inputs only (m4pilot.ts), on the real, baked
 * town at Sandquay with S-197 alongside: with the stores, the samovar, down the conning tower; a loud run; and two
 * Compromised runs, by the clock and by Lockdown.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { downTheTower, fresh, homeWithTheWheel, inWithTheStores, loudRoute, noisyWalk, outByThePipe, outWithTheStores, review, takeTheWheel, theSamovar, type Flight } from './m4pilot';
import { REVIEW_SEEDS } from './stranger';

const line = (f: Flight, start: string) => f.p.results?.lines.find((l) => l[0].startsWith(start))?.[1];
const story = (f: Flight) => f.p.log.join('\n');

function fly(route: (f: Flight) => boolean): Flight {
  const f = fresh();
  const ok = route(f) && review(f);
  if (!ok) f.p.note('(the route did not finish)');
  return f;
}

const withTheStores = (f: Flight) => inWithTheStores(f) && takeTheWheel(f) && outWithTheStores(f) && homeWithTheWheel(f);

/** Home with the wheel, never seen, and the Marshal's question asked before the review. */
function expectHome(f: Flight): void {
  const { p, m } = f;
  const r = p.results;
  expect(r, story(f)).toBeDefined();
  expect(r!.outcome, story(f)).toBe('complete');
  expect(m.delivered, story(f)).toBe(true);
  expect(m.wheel.state).toBe(ItemState.Taken);
  expect(line(f, 'The wheel brought')).toBe(500);
  expect(m.watch.pieceDone()).toBe(true);
}

function expectUnseen(f: Flight): void {
  expectHome(f);
  expect(f.m.stats.spotted, story(f)).toBe(0);
  expect(f.m.admitted, story(f)).toBe(false);
  expect(line(f, 'Stealth: never spotted')).toBe(300);
  expect(line(f, 'No bird')).toBe(100);
}

describe('File 4, flown by a pilot with the player’s inputs only, on the real town', () => {
  const stores = fly(withTheStores);

  it('with the stores: in as Borovsky turns for a crate, overhead along the pipes, out up the ramp, a swim, home; a Ghost', () => {
    expectUnseen(stores);
    const { m, p } = stores;
    expect(m.stats.questions, story(stores)).toBe(0);
    expect(m.platesHeard, story(stores)).toBe(0);
    expect(p.results!.approach?.id).toBe('ghost');
    expect(p.results!.grade).toBe('A+');
    expect(m.earned()).toEqual(expect.arrayContaining(['m4.no_bird', 'm4.quiet_feet', 'm4.did_not_flap']));
    expect(m.deliveredEarly).toBe(true);
  });

  it('the samovar: tea across the plates takes everybody aft; up the conning tower while they mop; a Saboteur', () => {
    const f = fly(theSamovar);
    expectUnseen(f);
    expect(f.m.samovarKnocked).toBe(true);
    expect(f.p.results!.approach?.id).toBe('saboteur');
    // Out by the tower, on the wing: Mrs Wimbush does not approve.
    expect(f.m.earned()).not.toContain('m4.did_not_flap');
  });

  it('down the conning tower: the captain sees the gull and declines to; his men take his lead; a Shadow', () => {
    const f = fly(downTheTower);
    expectUnseen(f);
    expect(f.m.denials, story(f)).toBeGreaterThan(0);
    expect(f.m.hasPlayed('m4.chaikin')).toBe(true);
    expect(f.m.stats.questions, story(f)).toBeGreaterThan(0);
    expect(f.p.results!.approach?.id).toBe('shadow');
  });

  // (pushback, Y-7) The decision on the walk out, both ways, on all twenty of the review's starts.
  // (What a call saves is Ilyin's clock at the time: half a minute for the stranger, who comes as he starts a page;
  // nothing for this pilot, who comes as he finishes one and then has Borovsky's back to wait for either way.)
  it('out along the pipe run: waits for the seal, a Ghost; or calls, and he goes to ask the captain, a Shadow', () => {
    REVIEW_SEEDS.forEach((seed, i) => {
      const calls = i % 2 === 1;
      const f = fresh(seed);
      if (inWithTheStores(f) && takeTheWheel(f, true) && outByThePipe(f, calls) && homeWithTheWheel(f)) review(f);
      expectUnseen(f);
      expect(f.m.letterLooks, story(f)).toBe(0);
      expect(f.m.stats.questions, story(f)).toBe(calls ? 1 : 0);
      expect(f.p.results!.approach?.id, story(f)).toBe(calls ? 'shadow' : 'ghost');
    });
  }, 300_000);

  it('an unseen run outscores a loud one (seen leaving the hatch, flown off the casing)', () => {
    const loud = fly(loudRoute);
    expectHome(loud);
    expect(loud.m.stats.spotted, story(loud)).toBeGreaterThan(0);
    expect(loud.p.results!.approach?.id).toBe('hooligan');
    const quiet = [stores, fly(theSamovar), fly(downTheTower)];
    for (const q of quiet) expect(q.p.results!.total, story(q)).toBeGreaterThan(loud.p.results!.total);
    expect(stores.p.results!.total).toBeGreaterThanOrEqual(1800);
  });

  it('Compromised by the clock: the last crate goes down with the wheel aboard, and the gull goes out in a bucket', () => {
    const f = fresh();
    for (let i = 0; i < 600 * 60 && !f.p.results; i++) f.p.step(NO_CONTROLS);
    const r = f.p.results;
    expect(r).toBeDefined();
    expect(r!.outcome).toBe('compromised');
    expect(r!.gradeTitle).toBe('Compromised');
    expect(f.m.inBucket).toBe(true);
    expect(f.m.wheel.state).toBe(ItemState.Placed);
    // About eight minutes of stores: the crates, the Marshal's question, the hatch.
    expect(r!.time).toBeGreaterThan(440);
    expect(r!.time).toBeLessThan(520);
    expect(r!.debrief).toMatch(/potato bucket/);
  });

  it('Compromised by Lockdown: heard and seen over and over below decks, the hatches shut with the gull inside', () => {
    const f = fresh();
    expect(noisyWalk(f), story(f)).toBe(true);
    review(f, 30);
    const r = f.p.results;
    expect(r, story(f)).toBeDefined();
    expect(r!.outcome).toBe('compromised');
    expect(f.m.watch.lockdown).toBe(true);
    expect(f.m.alert.peak).toBe(3);
    expect(f.m.wheel.state).toBe(ItemState.Placed);
  });
});
