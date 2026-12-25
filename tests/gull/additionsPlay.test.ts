/**
 * (D284) The Premier's bust in play (src/gull/game/additionsPlay.ts), on the real town: a dropping of the operative's
 * own on the bronze is a wash the timetable did not have, entered once a hit with the corporal's toast, one line of
 * Mother's the first time and the garrison's form; the plinth, its steps, the lawn beside it and the flock's droppings
 * are not, and a town with no bust has nothing to hit.
 */
import { describe, expect, it } from 'vitest';
import { BU, BUST, placeAt } from '../../src/gull/game/additions67';
import { FORM_WASH, ON_HIM_M } from '../../src/gull/game/additionsPlay';
import { FreeFlight } from '../../src/gull/game/free';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { MEDALS, MedalWatch, emptyCase } from '../../src/gull/game/medals';
import { Mission1 } from '../../src/gull/game/m1';
import type { Mission, MissionEvent } from '../../src/gull/game/mission';
import { COMMON_RADIO } from '../../src/gull/game/story/common';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';
import { realTown } from './realtown';

const DT = 1 / 60;
const LINE = COMMON_RADIO.find((b) => b.id === 'additions.bust_hit')!.lines[0]!.text;

/** Let a dropping go from 6 m over a point of the bust's own frame (x across him, z before him), and see it down. */
function drop(m: Mission, x: number, z: number, fromFlock = false): MissionEvent[] {
  const [e, n] = placeAt(BUST, x, z);
  const foot = m.additions.bustFoot() ?? m.world.footAt(e, n);
  m.spawnPoop(v3(e, n, foot + BU.hat + 6), v3(0, 0, 0), fromFlock);
  const seen: MissionEvent[] = [];
  for (let i = 0; i < 240 && m.poops.length; i++) {
    m.step(DT, NO_CONTROLS);
    seen.push(...m.takeEvents());
  }
  expect(m.poops.length, 'the dropping came down').toBe(0);
  return seen;
}
const toasts = (ev: MissionEvent[]) => ev.flatMap((x) => (x.type === 'toast' ? [x.text] : []));
const splats = (ev: MissionEvent[]) => ev.flatMap((x) => (x.type === 'splat' ? [x.at] : []));

/** A free flight over the real town in still air, the gull parked on the lawn well clear of the bust. */
function flight() {
  const m = new FreeFlight(realTown()).init();
  m.start();
  m.world.setWind(undefined);
  m.takeEvents();
  return m;
}

describe('the Premier’s bust in play', () => {
  it('stands in the real town with his hat 3.2 m up, and the form is the medals’ own', () => {
    const m = flight();
    const foot = m.additions.bustFoot();
    expect(foot).toBeDefined();
    expect(Math.abs(foot! - m.world.footAt(BUST.e + 4, BUST.n))).toBeLessThan(0.4);
    expect(MEDALS.find((x) => x.id === 'g.wash')?.form).toBe(FORM_WASH);
    expect(ON_HIM_M).toBeLessThan(BU.step[1]![0]);
  });

  it('enters a hit on his hat: one wash, the corporal’s toast with the form, the splat on the bronze', () => {
    const m = flight();
    const foot = m.additions.bustFoot()!;
    const ev = drop(m, 0, 0);
    expect(m.additions.stats.washes).toBe(1);
    expect(toasts(ev).filter((t) => t.includes(FORM_WASH))).toHaveLength(1);
    expect(toasts(ev)[0]).toMatch(/incident, gull, one/);
    const at = splats(ev)[0]!;
    expect(at.h).toBeCloseTo(foot + BU.hat, 1);
    // Mother says her line once, in her own time (the radio's rule may hold it a moment).
    let said = ev.some((x) => x.type === 'radio' && x.text === LINE);
    for (let i = 0; i < 60 * 20 && !said; i++) {
      m.step(DT, NO_CONTROLS);
      said = m.takeEvents().some((x) => x.type === 'radio' && x.text === LINE);
    }
    expect(said, 'Mother’s line').toBe(true);
  });

  it('counts each further hit by its number in the day, says Mother’s line once, and takes his shoulder too', () => {
    const m = flight();
    drop(m, 0, 0);
    const ev = drop(m, BU.shoulders.w - 0.12, 0);
    expect(m.additions.stats.washes).toBe(2);
    expect(toasts(ev)).toHaveLength(1);
    expect(toasts(ev)[0]).toMatch(/wash 4 of the day/);
    let lines = 0;
    for (let i = 0; i < 60 * 30; i++) {
      m.step(DT, NO_CONTROLS);
      lines += m.takeEvents().filter((x) => x.type === 'radio' && x.text === LINE).length;
    }
    expect(lines).toBeLessThanOrEqual(1);
  });

  it('enters nothing for the plinth’s top, its steps, the lawn, or a dropping of the flock’s', () => {
    const m = flight();
    // The plinth's top before his chest, a step, and the lawn a pace off.
    for (const [x, z] of [[0, BU.head - 0.06], [BU.step[1]![0] - 0.1, 0], [BU.step[0]![0] - 0.12, 0], [0, 2.6]] as const) {
      const ev = drop(m, x, z);
      expect(m.additions.stats.washes, `${x}, ${z}`).toBe(0);
      expect(toasts(ev).filter((t) => t.includes(FORM_WASH)), `${x}, ${z}`).toHaveLength(0);
    }
    const ev = drop(m, 0, 0, true);
    expect(splats(ev)).toHaveLength(1);
    expect(m.additions.stats.washes).toBe(0);
  });

  it('earns the garrison’s form through the medals’ watch, and nothing in a town with no bust', () => {
    const m = flight();
    const w = new MedalWatch(m, { filesDone: [], held: emptyCase() });
    w.step(DT);
    expect(w.take().map((a) => a.id)).not.toContain('g.wash');
    drop(m, 0, 0);
    w.step(DT);
    expect(w.take().map((a) => a.id)).toContain('g.wash');
    expect(w.tally.washes).toBe(1);

    const stand = new Mission1(m1World(), 3).init();
    stand.start();
    expect(stand.additions.bustFoot()).toBeUndefined();
    drop(stand, 0, 0);
    expect(stand.additions.stats.washes).toBe(0);
  });
});
