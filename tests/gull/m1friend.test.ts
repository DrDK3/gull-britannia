/**
 * File 1's friend in the wheelhouse (beat m1.mackerel): the hand that takes the dispatch from the Dorothy May's pot and
 * leaves a mackerel. Rules on their own, then the whole thing flown with the player's inputs only (m1pilot.ts).
 */
import { describe, expect, it } from 'vitest';
import { fileRecord } from '../../src/gull/game/awards';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { ItemState } from '../../src/gull/game/items';
import { FRIEND, Mission1, friendPose } from '../../src/gull/game/m1';
import type { MissionEvent } from '../../src/gull/game/mission';
import { Narrator } from '../../src/gull/game/narrator';
import { line } from '../../src/gull/game/story';
import { v3 } from '../../src/gull/game/world';
import { deliverAndTakeTheFish, flightHooks, unseenRoute, type Flight } from './m1pilot';
import { m1World } from './m1world';
import { realTown } from './realtown';

const DT = 1 / 60;
const run = (m: Mission1, seconds: number, until?: () => boolean, out: MissionEvent[] = []) => {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, NO_CONTROLS);
    out.push(...m.takeEvents());
    if (until?.()) return true;
  }
  return until ? until() : true;
};
const radio = (ev: MissionEvent[]) => ev.flatMap((e) => (e.type === 'radio' ? [e.text] : []));

/** A mission with the dispatch in the gull's bill, the gull hovering over the pot facing the wheelhouse. */
function atThePot(lunch: boolean): Mission1 {
  const m = new Mission1(m1World()).init();
  m.start();
  m.skipTutorial();
  if (lunch) m.lunchDone = true;
  const pot = m.pot.pos;
  m.gull.spawn(v3(pot.e, pot.n - 1.2, pot.h + 0.2), 0);
  m.dispatch.hold();
  m.beak = m.dispatch;
  return m;
}

describe('the friend in the wheelhouse', () => {
  it('his arm: out to the pot and back twice, the dispatch in his hand going in, the mackerel coming out', () => {
    expect(friendPose(0)).toEqual({ door: 0, reach: 0, holds: '' });
    expect(friendPose(FRIEND.open).door).toBe(1);
    expect(friendPose(FRIEND.took).reach).toBeCloseTo(1, 5);
    expect(friendPose(FRIEND.took + 0.01).holds).toBe('dispatch');
    expect(friendPose(FRIEND.back[1]).reach).toBe(0);
    expect(friendPose(FRIEND.out2[0] + 0.3).holds).toBe('mackerel');
    expect(friendPose(FRIEND.laidAt).holds).toBe('');
    expect(friendPose(FRIEND.shut[1])).toEqual({ door: 0, reach: 0, holds: '' });
    // The pot is within an arm's reach of the doorway (about a metre), and the door is the wheelhouse's aft face.
    const d = Math.hypot(FRIEND.overPot.x - FRIEND.doorway.x, FRIEND.overPot.y - FRIEND.doorway.y, FRIEND.overPot.z - FRIEND.doorway.z);
    expect(d).toBeLessThan(1.15);
  });

  it('delivered with lunch done: the review waits for his hand and his mackerel, and Mother says whose it is', () => {
    const m = atThePot(true);
    const ev: MissionEvent[] = [];
    m.interact();
    expect(m.delivered).toBe(true);
    expect(m.mackerel.isGrabbable()).toBe(false);
    run(m, 0.2, undefined, ev);
    // Facing his door from beside the pot: he comes at once.
    expect(m.friendFrom).toBeDefined();
    expect(run(m, 2, () => (m.friend.data as { reach: number }).reach > 0.95, ev)).toBe(true);
    expect(m.elapsed - m.friendFrom!).toBeLessThan(FRIEND.took + 0.05);
    run(m, 1, undefined, ev);
    expect(m.dispatch.state).toBe(ItemState.Taken);
    expect(m.completed).toBe(false);
    run(m, 1.5, undefined, ev);
    expect(m.mackerel.state).toBe(ItemState.Placed);
    expect(m.objectiveState('mackerel')).toBe('active');
    // Left on the pot, the mackerel holds the review a while for the operative to take it, and then lets it go.
    run(m, FRIEND.holdForFish - 1, undefined, ev);
    expect(m.completed).toBe(false);
    // Mother says whose it is, when the radio has room for it (U-3: a line that teaches waits its turn in the mission).
    expect(radio(ev)).toContain(line('m1.mackerel'));
    expect(radio(ev)).not.toContain(line('m1.delivered_no_lunch'));
    run(m, 6, () => m.finished, ev);
    expect(m.finished).toBe(true);
    expect(radio(ev).indexOf(line('m1.complete'))).toBeGreaterThan(radio(ev).indexOf(line('m1.mackerel')));
  });

  it('delivered before lunch: the mackerel is lunch, and taking it is Fish, Received', () => {
    const m = atThePot(false);
    const n = new Narrator(m).attach();
    const ev: MissionEvent[] = [];
    m.interact();
    run(m, 5, () => m.mackerel.isGrabbable(), ev);
    // Not taken, it waits there as long as lunch is wanted: the review does not come.
    run(m, 20, undefined, ev);
    expect(m.completed).toBe(false);
    // (Lines that teach wait in the mission for room on the radio, U-3.)
    run(m, 30, () => m.radioHeld === 0, ev);
    // The fish first, then lunch: "Now lunch. Regulations." comes after "The mackerel is yours."
    const said = radio(ev);
    expect(said.indexOf(line('m1.mackerel'))).toBeGreaterThan(-1);
    expect(said.indexOf(line('m1.delivered_no_lunch'))).toBeGreaterThan(said.indexOf(line('m1.mackerel')));
    // The lunch order points at it.
    const t = m.currentTarget();
    expect(t && Math.hypot(t.e - m.mackerel.pos.e, t.n - m.mackerel.pos.n)).toBeLessThan(3.5);
    m.gull.spawn(v3(m.mackerel.pos.e + 0.4, m.mackerel.pos.n, m.mackerel.pos.h + 0.1), -Math.PI / 2);
    run(m, 0.1, undefined, ev);
    expect(m.prompt()).toMatch(/Snatch mackerel/);
    m.interact();
    expect(m.beak).toBe(m.mackerel);
    expect(m.objectiveState('mackerel')).toBe('done');
    run(m, 0.1, undefined, ev);
    expect(radio(ev)).toContain(line('m1.mackerel', 1));
    m.eat();
    run(m, 1.2, undefined, ev);
    expect(m.lunchDone).toBe(true);
    expect(m.stats.food.some((f) => f.kind === 'mackerel' && f.how === 'eaten')).toBe(true);
    run(m, 4, () => m.finished, ev);
    expect(m.finished).toBe(true);
    const rec = fileRecord(m, n.chronicle.facts, m.computeResults())!;
    expect(rec.awarded.map((a) => a.id)).toContain('m1.fish_received');
  });

  it('a gull far off when the dispatch goes in (a test that sets it so) does not hold him up', () => {
    const m = new Mission1(m1World()).init();
    m.start();
    m.skipTutorial();
    m.delivered = true;
    m.lunchDone = true;
    run(m, 10, () => m.finished);
    expect(m.finished).toBe(true);
    expect(m.elapsed).toBeLessThan(FRIEND.shut[1] + 3.2);
  });
});

/** Flown: the unseen route, home by the pot, the friend watched and his mackerel taken and eaten. */
function expectFish(f: Flight): void {
  const { p, m } = f;
  const story = p.log.join('\n');
  expect(p.results, story).toBeDefined();
  expect(p.results!.outcome).toBe('complete');
  expect(m.delivered, story).toBe(true);
  expect(m.stats.food.map((x) => x.kind), story).toEqual(['mackerel']);
  expect(m.stats.spotted, story).toBe(0);
  expect(m.stats.tumbles, story).toBe(0);
}

describe('the friend, flown with the player’s inputs only', () => {
  for (const [name, world] of [
    ['the stand-in town', m1World],
    ['the real town', realTown],
  ] as const) {
    it(`on ${name}: delivered, his hand seen from beside the pot, his mackerel taken and eaten; Fish, Received`, () => {
      let seen = 0;
      let n: Narrator | undefined;
      flightHooks.onBegin = (m) => (n = new Narrator(m).attach());
      const f = unseenRoute(world(), 7, (fl) => {
        // What the operative could see while his arm was out: the doorway within 60° of the view, and near.
        fl.p.onStep = () => {
          const m = fl.m;
          const reach = (m.friend.data as { reach?: number }).reach ?? 0;
          if (reach < 0.5) return;
          const door = m.onDorothy(FRIEND.doorway);
          const eye = m.gull.eye();
          const look = m.gull.lookDir();
          const flat = Math.hypot(door.e - eye.e, door.n - eye.n);
          const cos = ((door.e - eye.e) * look.e + (door.n - eye.n) * look.n) / (flat * Math.hypot(look.e, look.n));
          if (flat < 25 && cos > Math.cos((60 * Math.PI) / 180)) seen++;
        };
        deliverAndTakeTheFish(fl);
      });
      flightHooks.onBegin = undefined;
      expectFish(f);
      expect(seen, f.p.log.join('\n')).toBeGreaterThan(30);
      const rec = fileRecord(f.m, n!.chronicle.facts, f.p.results!)!;
      expect(rec.awarded.map((a) => a.id)).toContain('m1.fish_received');
    });
  }
});
