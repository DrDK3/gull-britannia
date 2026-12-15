/**
 * (W-19; the sixth review) The landing lesson's second try.
 *
 * `{land}` never climbs. A gull that came down short of the station's roof and took off again from the Embankment was
 * told "Hold {land} and look at the roof to land", sank, was told to take off, and so on: twelve times in half a minute
 * from five places in thirty-six round the station, and the review's trackpad stranger stood there for 860 s. A gull
 * that has been down with the lesson up, and is under the roof, is now told to climb over it first.
 *
 * The player here is literal: it does the first thing the prompt names, and looks at the roof at the trackpad's rate.
 */
import { describe, expect, it } from 'vitest';
import { Coach, LAND_CLIMB, LAND_CLIMB_S } from '../../src/gull/game/coach';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import type { Mission } from '../../src/gull/game/mission';
import type { V3 } from '../../src/gull/game/world';
import { layFile } from './stranger';

const DT = 1 / 60;
const LAND = 'Hold {land} and look at the roof to land.';

/** Turn the view towards the roof at the trackpad's rate. */
function lookAtRoof(m: Mission, at: V3): void {
  const g = m.gull;
  const eye = g.eye();
  const yaw = Math.atan2(at.e - eye.e, at.n - eye.n);
  const pitch = Math.atan2(at.h - eye.h, Math.max(Math.hypot(at.e - eye.e, at.n - eye.n), 0.1));
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  g.look(Math.max(-1.8 * DT, Math.min(1.8 * DT, wrap(yaw - g.yaw))), Math.max(-1.1 * DT, Math.min(1.1 * DT, pitch - g.pitch)));
}

function atTheStation() {
  const { m } = layFile('m1', { seed: 1000 });
  const coach = new Coach(m);
  m.start();
  const roof = m.perches.find((p) => p.id === 'station')!;
  const step = (c = NO_CONTROLS) => {
    m.step(DT, c, false);
    coach.step(DT);
  };
  // Take off as told and face the marker as told, so that the lesson on the screen is the landing.
  for (let i = 0; i < 150; i++) step({ ...NO_CONTROLS, flap: true });
  for (let i = 0; i < 600 && coach.prompt()?.id !== 'land'; i++) {
    lookAtRoof(m, roof.pos);
    step();
  }
  return { m, coach, roof, step };
}

/** Do the first thing the prompt names, looking at the roof, for `seconds` or until the lessons end. */
function literal(t: ReturnType<typeof atTheStation>, seconds: number): { took: number; prompts: Set<string> } {
  const { m, coach, roof, step } = t;
  const prompts = new Set<string>();
  let took = 0;
  while (took < seconds && m.inLessons()) {
    const p = coach.prompt()?.text ?? '';
    prompts.add(p);
    lookAtRoof(m, roof.pos);
    const c = { ...NO_CONTROLS };
    if (/^[^{]*\{flap\}/.test(p)) c.flap = true;
    else if (/^[^{]*\{land\}/.test(p)) c.land = true;
    step(c);
    took += DT;
  }
  return { took, prompts };
}

/** Stand the gull on what is drawn `de`, `dn` from the roof's point, as one that came down short. */
function putDown(t: ReturnType<typeof atTheStation>, de: number, dn: number): void {
  const { m, roof, step } = t;
  const g = m.gull;
  const e = roof.pos.e + de;
  const n = roof.pos.n + dn;
  g.pos = { e, n, h: m.world.footAt(e, n) };
  g.vel = { e: 0, n: 0, h: 0 };
  g.setMode(Mode.Ground);
  for (let i = 0; i < 90; i++) step();
}

describe('the landing lesson, for a gull under the roof (W-19)', () => {
  it('the first approach is told to look and land, as before', () => {
    const t = atTheStation();
    const { m, coach, roof } = t;
    expect(m.inLessons()).toBe(true);
    expect(coach.prompt()?.id).toBe('land');
    // In the air and never down: within reach of the roof the lesson is the landing, whatever its height.
    const g = m.gull;
    const was = { ...g.pos };
    g.pos = { e: roof.pos.e + 12, n: roof.pos.n, h: roof.pos.h - 3 };
    expect(coach.prompt()?.text).toBe(LAND);
    g.pos = was;
    const flown = literal(t, 30);
    expect(m.inLessons()).toBe(false);
    expect(flown.prompts.has(LAND_CLIMB)).toBe(false);
  });

  it('down on the Embankment it is told to take off, then to climb over the roof, then to land: and it lands', () => {
    // The five places that never got up, and the one under the canopy, where there is no climbing over anything.
    for (const [de, dn] of [[0, 10], [0, 14], [14, 0], [12, -7], [-6, 0], [9, 0]] as const) {
      const t = atTheStation();
      putDown(t, de, dn);
      const first = t.coach.prompt()?.text ?? '';
      expect(first, `(${de}, ${dn})`).toMatch(/^Hold \{flap\} to take off/);
      const flown = literal(t, 20);
      expect(t.m.inLessons(), `(${de}, ${dn}) after ${flown.took.toFixed(1)} s`).toBe(false);
      expect(flown.took, `(${de}, ${dn})`).toBeLessThan(15);
      // Under the canopy the gull stands level with the roof, and is over it at once: no climb is asked for there.
      if (de !== -6) expect(flown.prompts.has(LAND_CLIMB), `(${de}, ${dn})`).toBe(true);
      expect(t.m.gull.mode).toBe(Mode.Ground);
      expect(Math.hypot(t.m.gull.pos.e - t.roof.pos.e, t.m.gull.pos.n - t.roof.pos.n)).toBeLessThan(6);
    }
  });

  it('the climb is the first thing named, and it gives way after a few seconds in the air', () => {
    expect(LAND_CLIMB).toMatch(/^[^{]*\{flap\}/);
    expect(LAND_CLIMB).not.toMatch(/\{land\}/);
    expect(LAND_CLIMB).not.toContain('!');
    expect(LAND_CLIMB_S).toBeGreaterThanOrEqual(4);
    expect(LAND_CLIMB_S).toBeLessThanOrEqual(8);
    // Held under the roof in the air for longer than that, the lesson is the look and the landing again. (More than
    // 3 m under it, steady flight's own lesson, "Hold {flap} to climb.", comes first, once: the same action.)
    const t = atTheStation();
    putDown(t, 0, 10);
    const { m, coach, roof } = t;
    const g = m.gull;
    const hold = { e: roof.pos.e, n: roof.pos.n + 10, h: roof.pos.h - 1.5 };
    const held = (seconds: number) => {
      for (let s = 0; s < seconds; s += DT) {
        g.pos = { ...hold };
        g.vel = { e: 0, n: 0, h: 0 };
        g.setMode(Mode.Air);
        g.launched = true;
        coach.step(DT);
      }
    };
    held(1);
    expect(coach.prompt()?.text).toBe(LAND_CLIMB);
    held(LAND_CLIMB_S);
    expect(coach.prompt()?.text).toBe(LAND);
  });
});
