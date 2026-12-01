/**
 * The assists (game/assists.ts): game speed changes nothing but how long a simulated second takes; auto-land lands a
 * braking gull on what is ahead; sticky scout holds the view on the person nearest the middle of it.
 */
import { describe, expect, it } from 'vitest';
import { FixedClock, NO_ASSISTS, STEP, assistControls, stickyScout } from '../../src/gull/game/assists';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS, type GullControls } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { v3 } from '../../src/gull/game/world';
import { m1World } from './m1world';
import { Pilot } from './pilot';

/** Inputs by simulated step: what a player does in each 1/60 s of the game's own time. */
function inputAt(i: number): Partial<GullControls> {
  return { forward: i % 240 < 120, flap: i % 400 < 30, back: i % 500 > 470, left: i % 300 < 20 };
}

/** Fly free flight for `steps` fixed steps, fed by frames of uneven real length at a game speed. */
function flyAt(speed: number, steps: number) {
  const m = new FreeFlight(m1World()).init();
  m.start();
  const clock = new FixedClock();
  let done = 0;
  let frame = 0;
  while (done < steps) {
    // Uneven frames: 10 to 40 ms.
    const real = 0.01 + 0.03 * ((frame++ * 7919) % 97) / 97;
    const n = clock.advance(real, speed);
    for (let k = 0; k < n && done < steps; k++) {
      m.gull.look(Math.sin(done / 90) * 0.01, 0);
      m.step(STEP, { ...NO_CONTROLS, ...inputAt(done) }, done % 200 === 0);
      done++;
    }
  }
  return { frames: frame, state: [m.gull.pos, m.gull.vel, m.gull.mode, m.gull.airSpeed, m.stats.drops, m.elapsed] };
}

describe('game speed', () => {
  it('takes fewer steps per real second, and the same inputs per simulated second give the same flight', () => {
    const full = flyAt(1, 1200);
    const slow = flyAt(0.7, 1200);
    expect(slow.state).toEqual(full.state);
    // It took longer in real time.
    expect(slow.frames).toBeGreaterThan(full.frames * 1.3);
  });

  it('never runs faster than real time, and lets time go after a stall rather than racing', () => {
    const c = new FixedClock();
    expect(c.advance(1, 3)).toBeLessThanOrEqual(6);
    expect(c.acc).toBe(0);
    c.reset();
    let n = 0;
    for (let i = 0; i < 100; i++) n += c.advance(1 / 60, 0.7);
    expect(n).toBeGreaterThanOrEqual(69);
    expect(n).toBeLessThanOrEqual(70);
  });
});

describe('auto-land', () => {
  it('lands a braking gull on the roof ahead; without it, the brake only brakes', () => {
    const run = (autoLand: boolean) => {
      const m = new FreeFlight(m1World()).init();
      m.start();
      const p = new Pilot(m);
      const st = m.perches.find((x) => x.id === 'station')!;
      // Come in towards the roof, a few metres up and short of it.
      p.flyTo(v3(st.pos.e, st.pos.n, st.pos.h + 4), 12, 40);
      let landed = false;
      for (let i = 0; i < 6 * 60 && !landed; i++) {
        p.lookAt(st.pos);
        const c = assistControls(m, { ...NO_CONTROLS, back: m.gull.mode === Mode.Air }, { ...NO_ASSISTS, autoLand });
        m.step(STEP, c, false);
        landed = m.gull.perch === st;
      }
      return { landed, land: assistControls(m, { ...NO_CONTROLS, back: true }, { ...NO_ASSISTS, autoLand }).land };
    };
    expect(run(true).landed).toBe(true);
    const plain = assistControls(new FreeFlight(m1World()).init(), { ...NO_CONTROLS, back: true }, NO_ASSISTS);
    expect(plain.land).toBe(false);
  });
});

describe('sticky scout', () => {
  it('turns the view onto the person near the middle of it, only while scouting and only when asked', () => {
    const setup = () => {
      const m = new Mission1(m1World(), 7).init();
      m.start();
      const g = m.gull;
      // On the Custom House gutter, the sentry in view below (a test's starting place, not a flight).
      const gp = m.gutterPerch.pos;
      g.spawn(v3(gp.e, gp.n, gp.h + 0.35), 0, 0);
      const head = m.sentry.headPosition();
      const eye = g.eye();
      // Aim a little to the side of the sentry's head.
      const yaw = Math.atan2(head.e - eye.e, head.n - eye.n) + 0.1;
      const pitch = Math.atan2(head.h - eye.h, Math.hypot(head.e - eye.e, head.n - eye.n));
      g.look(yaw - g.yaw, pitch - g.pitch);
      g.scouting = true;
      return { m, g, off: () => Math.abs(Math.atan2(Math.sin(Math.atan2(m.sentry.headPosition().e - g.eye().e, m.sentry.headPosition().n - g.eye().n) - g.yaw), Math.cos(Math.atan2(m.sentry.headPosition().e - g.eye().e, m.sentry.headPosition().n - g.eye().n) - g.yaw))) };
    };
    const a = setup();
    expect(a.m.lineOfSight(a.g.eye(), a.m.sentry.headPosition())).toBe(true);
    const before = a.off();
    for (let i = 0; i < 30; i++) stickyScout(a.m, STEP, { autoLand: false, stickyScout: true });
    expect(a.off()).toBeLessThan(before * 0.5);
    const b = setup();
    for (let i = 0; i < 30; i++) stickyScout(b.m, STEP, NO_ASSISTS);
    expect(b.off()).toBeCloseTo(before, 6);
    const c = setup();
    c.g.scouting = false;
    for (let i = 0; i < 30; i++) stickyScout(c.m, STEP, { autoLand: false, stickyScout: true });
    expect(c.off()).toBeCloseTo(before, 6);
  });
});
