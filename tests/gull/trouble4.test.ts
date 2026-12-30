/**
 * (O-129) The permits (src/gull/game/permits.ts): free flight's chain, on the real town among its people, by a pilot
 * with the player's inputs only and nothing marked: a drop on a permit sentry's list sends the queue to its beginning
 * and brings out somebody's lunch; on the queue, the lunches go away; and the second time the list is inside his coat.
 */
import { describe, expect, it } from 'vitest';
import { CHECKPOINTS, checkpointSpots } from '../../src/gull/game/checkpoints';
import { FreeFlight } from '../../src/gull/game/free';
import { ItemState } from '../../src/gull/game/items';
import { v3 } from '../../src/gull/game/world';
import { CovePilot } from './m1pilot';
import { addTownsfolk } from './moverPlans';
import { realTown } from './realtown';
import { bombByEye } from './troublePilot';

const SOUTH = Math.PI;

function flight(seed = 7) {
  const world = realTown();
  addTownsfolk(world);
  const m = new FreeFlight(world, 'calm', seed).init();
  m.start();
  const p = new CovePilot(m as never);
  const said = (has: string) => p.events.some((x) => x.type === 'radio' && x.text.includes(has));
  p.takeOff();
  const spots = checkpointSpots(CHECKPOINTS.find((c) => c.id === 'station')!);
  const at = (k: number) => v3(spots[k]!.e, spots[k]!.n, world.footAt(spots[k]!.e, spots[k]!.n));
  p.cruiseTo(v3(spots[0]!.e + 60, spots[0]!.n + 10, 32), 15, 60, 40);
  const answers = () => m.people.log.map((x) => x.answer);
  return { m, p, at, said, answers, what: () => m.permits.log.entries.map((x) => x.what) };
}

describe('the permits, at Dartmouth station’s barrier', () => {
  it('on the list: he begins again, the front of the queue objects, and there is lunch for a quick gull', () => {
    const { m, p, at, said, answers, what } = flight();
    expect(bombByEye(p, at(0), SOUTH)).toBe(true);
    p.circle(15, 24, () => what().includes('permits.lunch'));
    expect(what()).toEqual(['permits.list', 'permits.lunch']);
    expect(answers()).toEqual(expect.arrayContaining(['splatted', 'note', 'shout']));
    const bun = m.items.find((i) => i.kind === 'bun' && i.state === ItemState.Placed)!;
    const b = bun.pos;
    p.cruiseTo(v3(b.e + 3, b.n - 12, b.h + 5), 5, 30, b.h + 8);
    const got = p.pressWhen(/Snatch .*bun/i, v3(b.e, b.n, b.h + 0.4), 14);
    expect(got, JSON.stringify([bun.pos, bun.state, p.g.pos, m.prompt()])).toBe(true);
    expect([ItemState.Held, ItemState.Consumed], `${bun.state} ${p.g.modeName()} ${JSON.stringify(m.people.log.slice(-4))}`).toContain(bun.state);
    p.climbOut(p.g.yaw, 24, 8);
    p.circle(20, 26);
    expect(said('Queue returned to the beginning')).toBe(true);
  }, 120_000);

  it('left lying, another gull has it', () => {
    const { m, p, at, what } = flight();
    expect(bombByEye(p, at(0), SOUTH)).toBe(true);
    p.circle(60, 30, () => m.people.stats.stolen > 0);
    expect(what()).toContain('permits.lunch');
    expect(m.people.stats.stolen).toBe(1);
  }, 120_000);

  it('goes wrong: on the queue, and the lunches are put away for the day', () => {
    const { m, p, at, said, answers, what } = flight();
    expect(bombByEye(p, at(1), SOUTH), JSON.stringify([p.g.pos, m.stats.drops])).toBe(true);
    p.circle(60, 30, () => said('put its lunch away'));
    expect(what()).toEqual(['permits.queue']);
    expect(answers()).toContain('guard');
    expect(said('put its lunch away')).toBe(true);
    expect(bombByEye(p, at(0), SOUTH)).toBe(true);
    p.circle(20, 30);
    expect(what()).toEqual(['permits.queue', 'permits.list']);
    expect(m.items.some((i) => i.kind === 'bun')).toBe(false);
  }, 120_000);

  it('wears out: the second time the list is inside his coat, and the third is only a dropping', () => {
    const { m, p, at, what } = flight();
    for (let i = 0; i < 3; i++) {
      expect(bombByEye(p, at(0), SOUTH)).toBe(true);
      p.circle(20, 30);
    }
    expect(what()).toEqual(['permits.list', 'permits.lunch', 'permits.coat']);
    expect(m.items.filter((i) => i.kind === 'bun')).toHaveLength(1);
  }, 120_000);

  it('plays the same way twice', () => {
    const run = () => {
      const { m, p, at } = flight(11);
      bombByEye(p, at(0), SOUTH);
      p.circle(20, 30);
      return [m.permits.log.entries, m.people.log];
    };
    expect(run()).toEqual(run());
  }, 120_000);
});
