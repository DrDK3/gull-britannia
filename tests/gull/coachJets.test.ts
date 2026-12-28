/**
 * (V-16, the fifth review) In free flight, while the jets' warning was up ("Jets up-river: go low"), the coach's prompt
 * said "Wind enough to kite. Turn to face it". Every lesson and reminder is held while a warning or a pass is on
 * (Coach.jetsOn: the watch plate's cue), and comes back after. (encore, F-15) A file's own prompt, the one thing to do, is
 * held only while the warning is read (JETS_READ_S): held to the end of the pass it was away up to 44 s of File 9.
 */
import { describe, expect, it } from 'vitest';
import { JETS_READ_S } from '../../src/gull/game/coach';
import { Mode } from '../../src/gull/game/gull';
import type { Mission1 } from '../../src/gull/game/m1';
import { SAFE_LOW } from '../../src/gull/game/jets';
import { v3 } from '../../src/gull/game/world';
import { layFile, Stranger } from './stranger';

describe('the coach against the jets (V-16)', () => {
  it('free flight in a breeze, a pass forced: nothing taught while the warning or the pass is on, prompts before and after', () => {
    const { m, jets } = layFile('free', { weather: 'breeze' });
    // handoff (middles): the stranger now does {call} when a prompt names it, so by 25 s it had done every lesson free
    // flight has; at 15 s the call and walk lessons are still to come when the pass is over.
    jets.nextAt = 15;
    const s = new Stranger(m);
    let cueSteps = 0;
    let shownUnderCue: string[] = [];
    let before = 0;
    let after = 0;
    let cueEnded = -1;
    s.each = () => {
      const cue = m.jets.cue();
      const p = s.coach.prompt()?.text;
      if (cue) {
        cueSteps++;
        // (seventh, X-3) Held for a gull the aircraft could touch: in the air, or on its feet above SAFE_LOW.
        const q = s.coach.prompt();
        if (q && s.coach.jetsOn() && (q.kind !== 'action' || s.coach.jetsHold())) shownUnderCue.push(`${m.elapsed.toFixed(1)} ${p}`);
      } else if (p) {
        if (cueSteps === 0) before++;
        else after++;
      }
      if (!cue && cueSteps > 0 && cueEnded < 0) cueEnded = m.elapsed;
    };
    s.play(90);
    shownUnderCue = [...new Set(shownUnderCue)];
    expect(cueSteps, 'the pass was forced and its warning shown').toBeGreaterThan(10 * 60);
    expect(shownUnderCue).toEqual([]);
    expect(before).toBeGreaterThan(0);
    expect(after, `nothing shown after the pass (it ended at ${cueEnded.toFixed(1)} s)`).toBeGreaterThan(0);
  }, 300_000);

  // (seventh, X-3) The review: perched on the Dorothy May's quarter, under the warning, a stranger waited 12 to 25 s of
  // File 1 with no prompt, though nothing touches a gull on its feet low over the water. Its prompt now stays.
  it('File 1: on its feet low over the water under the warning, the prompt stays; up in the air it is held', () => {
    const { m, jets } = layFile('m1');
    const s = new Stranger(m);
    m.start();
    (m as Mission1).skipTutorial();
    const low = m.perches.find((p) => p.pos.h - m.world.waterLevel < SAFE_LOW - 3 && p.pos.h - m.world.waterLevel > 0.5)!;
    expect(low, 'a perch low over the water').toBeDefined();
    jets.nextAt = 0;
    let cue = false;
    for (let i = 0; i < 20 * 60 && !cue; i++) {
      m.gull.spawn(v3(low.pos.e, low.pos.n, low.pos.h + 0.3), m.gull.yaw);
      s.step();
      cue = !!m.jets.cue();
    }
    expect(cue, 'the warning came').toBe(true);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(s.coach.jetsOn()).toBe(false);
    // In the air, high, the same warning holds the prompt.
    m.gull.spawn(v3(low.pos.e, low.pos.n, m.world.waterLevel + SAFE_LOW + 10), m.gull.yaw);
    m.gull.setMode(Mode.Air);
    expect(!!m.jets.cue()).toBe(true);
    expect(s.coach.jetsOn()).toBe(true);
    expect(s.coach.prompt()).toBeUndefined();
    // (encore, F-15) Read, it stands aside for the one thing to do, and only for that; a new pass is read afresh.
    const own = m.prompt;
    m.prompt = () => 'Fly on, to the marker.';
    let held = 0;
    for (let i = 0; i < 9 * 60 && !s.coach.prompt(); i++) {
      s.coach.step(1 / 60);
      held += 1 / 60;
    }
    expect(m.jets.cue(), 'the warning is still on').toBeTruthy();
    expect(held).toBeCloseTo(JETS_READ_S, 0);
    expect(s.coach.prompt()).toMatchObject({ kind: 'action', text: 'Fly on, to the marker.' });
    m.prompt = () => '';
    expect(s.coach.prompt()).toBeUndefined();
    m.prompt = own;
  }, 300_000);

  // (the ninth review, Z-9) "Wind enough to kite" was on the screen with a battery's round two seconds off. Under any
  // hazard's plate (a battery, a helicopter, the tank's gun) no lesson and no reminder is shown; the mission's own
  // prompt, which names the thing to do, stays.
  it('free flight: no lesson or reminder under a battery’s warning, and they come back after it', () => {
    const { m } = layFile('free', { weather: 'breeze' });
    const s = new Stranger(m);
    m.start();
    let taught: string | undefined;
    for (let i = 0; i < 40 * 60 && !taught; i++) {
      s.step();
      const p = s.coach.prompt();
      if (p && p.kind !== 'action') taught = p.text;
    }
    expect(taught, 'a lesson or a reminder was on the screen').toBeDefined();
    const sam = m.sam as unknown as { cue: () => { text: string; live: boolean } | undefined };
    const was = sam.cue;
    sam.cue = () => ({ text: 'Battery awake', live: true });
    expect(s.coach.hazardOn()).toBe(true);
    const under = s.coach.prompt();
    expect(under === undefined || under.kind === 'action', under?.text).toBe(true);
    sam.cue = was;
    expect(s.coach.hazardOn()).toBe(false);
    const after = s.coach.prompt();
    expect(after && after.kind !== 'action', 'the coach speaks again').toBe(true);
  }, 300_000);
});
