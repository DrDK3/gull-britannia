/**
 * (V-5, the fifth review) The story's turns wait to be read. "I've seen their list. It's in my handwriting." (File 3),
 * "Nobody sold us, Scrumpy. We were minuted." (File 5) and File 6's broadcast were said while the player steered home.
 * Now each waits (Mission.sayTurn) until the gull is on its feet or perched and the radio is quiet, or the file ends;
 * none is dropped.
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import type { Item } from '../../src/gull/game/items';
import { M3_WATER, Mission3 } from '../../src/gull/game/m3';
import type { Mission } from '../../src/gull/game/mission';
import { v3 } from '../../src/gull/game/world';
import { realTown } from './realtown';

const DT = 1 / 60;
const HANDWRITING = 'It’s in my handwriting';

/** Step, keeping every radio line said. */
function step(m: Mission, secs: number, said: string[]): void {
  for (let i = 0; i < Math.round(secs / DT); i++) {
    m.step(DT, NO_CONTROLS);
    for (const e of m.takeEvents()) if (e.type === 'radio') said.push(e.text);
  }
}

function file3(): Mission3 {
  const m = new Mission3(realTown(M3_WATER), 7).init();
  m.start();
  m.skipTutorial();
  m.lessonsSkipped = true;
  return m;
}

/** The tin home, as the nest takes it, with the gull in the air over the roofs. */
function tinHomeInFlight(m: Mission3): void {
  const g = m.gull;
  g.spawn(v3(-330, 290, 40), 0, 0);
  g.setMode(Mode.Air);
  g.launched = true;
  m.tin.take();
  (m as unknown as { onItemDelivered(i: Item): void }).onItemDelivered(m.tin);
}

/** Keep the gull up, as a player steering would. */
function keepFlying(m: Mission): void {
  const g = m.gull;
  g.spawn(v3(g.pos.e, g.pos.n, 40), g.yaw, 0);
  g.setMode(Mode.Air);
  g.launched = true;
}

describe('the story’s turns wait to be read (V-5)', () => {
  it('File 3: the list in Mother’s handwriting waits while the gull flies, and is said once it is down and the radio quiet', () => {
    const m = file3();
    const said: string[] = [];
    tinHomeInFlight(m);
    for (let s = 0; s < 20; s++) {
      keepFlying(m);
      step(m, 1, said);
    }
    expect(m.objectiveState('home')).toBe('done');
    expect(said.some((t) => t.includes(HANDWRITING))).toBe(false);
    expect(m.turnWaiting()).toBe(true);
    // Down on the nest.
    // Down on the nest: said once the radio is quiet, or as the file ends (the tin home and the gull on the nest).
    m.gull.spawn(v3(m.home.pos.e, m.home.pos.n, m.home.pos.h + 0.35), 0, 0);
    let at = -1;
    for (let s = 0; s < 30 && at < 0; s += 1 / 60) {
      step(m, 1 / 60, said);
      if (said.some((t) => t.includes(HANDWRITING))) at = s;
    }
    expect(at).toBeGreaterThanOrEqual(0);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(said.filter((t) => t.includes(HANDWRITING))).toHaveLength(1);
    expect(m.turnWaiting()).toBe(false);
  });

  it('a turn still waiting when the file ends is said then, not dropped', () => {
    const m = file3();
    const said: string[] = [];
    tinHomeInFlight(m);
    keepFlying(m);
    step(m, 1, said);
    expect(said.some((t) => t.includes(HANDWRITING))).toBe(false);
    m.compromise(1);
    step(m, 0.1, said);
    expect(said.filter((t) => t.includes(HANDWRITING))).toHaveLength(1);
  });

  it('a turn waits for a quiet radio even with the gull on its feet', () => {
    const m = file3();
    const said: string[] = [];
    m.gull.spawn(v3(m.home.pos.e, m.home.pos.n, m.home.pos.h + 0.35), 0, 0);
    step(m, 15, said);
    m.say('mother', 'A line that takes a while to read, said just now, so that the radio is not yet quiet when the turn comes.');
    m.sayTurn(() => m.say('mother', 'TURN'));
    step(m, 2, said);
    expect(said).not.toContain('TURN');
    step(m, 30, said);
    expect(said).toContain('TURN');
    expect(m.completed).toBe(false);
  });
});
