/**
 * How the gull flies, as numbers with bands (the measurements are in flightlab.ts; `npx tsx tests/gull/flightmetrics.ts`
 * prints them all). Everything here is flown with the player's controls only: a view direction and held keys.
 */
import { describe, expect, it } from 'vitest';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, type GullControls } from '../../src/gull/game/gull';
import { Mission1 } from '../../src/gull/game/m1';
import { v3, type V3, type World } from '../../src/gull/game/world';
import { DT, KN, glide, glidePolar, gridWorld, hold, lab, launch, ridgeWorld, setWind, snapTurnRate, stall, step, swoop, turn180, type Lab } from './flightlab';
import { m1World } from './m1world';
import { Pilot } from './pilot';

const deg = (r: number) => (r * 180) / Math.PI;

describe('gliding and stalling', () => {
  it('glides about 10 to 1 and sinks about 0.7 m/s with the view level and no keys, like a herring gull', () => {
    const level = glide(0);
    expect(level.ratio).toBeGreaterThan(9);
    expect(level.ratio).toBeLessThan(12.5);
    expect(level.sink).toBeGreaterThan(0.6);
    expect(level.sink).toBeLessThan(0.85);
    expect(level.speed).toBeGreaterThan(6.5);
    expect(level.speed).toBeLessThan(8.5);
    const polar = glidePolar();
    expect(polar.best.ratio).toBeGreaterThan(10);
    expect(polar.best.ratio).toBeLessThan(13);
    expect(polar.best.speed).toBeGreaterThan(8.5);
    expect(polar.best.speed).toBeLessThan(12);
    expect(polar.minSink.sink).toBeLessThan(0.8);
  });

  it('stalls when pulled up hard without a wingbeat, and always recovers, within a couple of seconds', () => {
    const s = stall();
    expect(s.minSpeed).toBeLessThan(4);
    expect(s.recovered).toBe(true);
    expect(s.recoverTime).toBeLessThan(2);
    expect(s.heightLost).toBeLessThan(15);
    // A flutter, not a plunge.
    expect(s.maxSink).toBeLessThan(9);
  });

  it('does not stall itself with the view level, flapping or not', () => {
    for (const c of [{}, { flap: true }, { forward: true }] as Partial<GullControls>[]) {
      const l = lab();
      launch(l, v3(0, 0, 500), 0, 0, 7);
      let slowest = Infinity;
      for (let i = 0; i < 10 * 60; i++) {
        step(l, c);
        if (i > 60) slowest = Math.min(slowest, l.g.airSpeed);
      }
      expect(slowest, JSON.stringify(c)).toBeGreaterThan(l.g.profile.stallSpeed);
    }
  });
});

describe('energy and weight', () => {
  it('turns 180° at cruise in two to three seconds, banked, on a radius of 6 to 14 m', () => {
    for (const how of ['look', 'sweep', 'key'] as const) {
      const t = turn180(13, how, { forward: true });
      expect(t.time, how).toBeGreaterThan(1.6);
      expect(t.time, how).toBeLessThan(3);
      expect(t.radius, how).toBeGreaterThan(6);
      expect(t.radius, how).toBeLessThan(14);
      // A coordinated turn whether by the mouse or the bank keys: the gull banks into it, steeply.
      expect(deg(t.maxRoll), how).toBeGreaterThan(45);
      // (No more than the herring gull's steepest, 70.5° at 3 g: docs/flight/herring-gull.md, rows 19 and 20.)
      expect(deg(t.maxRoll), how).toBeLessThan(71);
    }
  });

  it('turns wider the faster it goes, and a hard turn costs speed', () => {
    const slow = turn180(13, 'look');
    const fast = turn180(24, 'look');
    expect(fast.radius).toBeGreaterThan(slow.radius * 1.6);
    expect(fast.endSpeed).toBeLessThan(24 - 1.5);
  });

  it('banks right wing down turning right, and the bank builds and unwinds', () => {
    const l = lab();
    launch(l, v3(0, 0, 500), 0, 0, 12);
    l.g.yaw = Math.PI / 2;
    step(l);
    const first = l.g.roll;
    hold(l, 0.6);
    const banked = l.g.roll;
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(0.2);
    expect(banked).toBeGreaterThan(0.8);
    // Rolled out once the turn is done.
    hold(l, 4);
    expect(Math.abs(l.g.roll)).toBeLessThan(0.1);
  });

  it('does not twitch at low speed: a flick of the view turns a slow gull no faster than a cruising one', () => {
    expect(snapTurnRate(3)).toBeLessThan(2.5);
    expect(snapTurnRate(13)).toBeLessThan(2.5);
  });

  // (At least 70% until December 2026, when the swept wing's drag at speed was put right: the owner had noticed that
  // "the gull seems able to glide a bit longer than seems logical", and at 20 m/s it glided half as far again as at
  // its best speed. A real gull's zoom gives back rather over half.)
  it('a dive and a zoom gives back more than half of the height, and never all of it', () => {
    const s = swoop(45, 2, 40);
    expect(s.topSpeed).toBeGreaterThan(22);
    expect(s.recovery).toBeGreaterThanOrEqual(0.52);
    expect(s.recovery).toBeLessThan(0.7);
  });

  it('is silent gliding and heard flapping', () => {
    const l = lab();
    launch(l, v3(0, 0, 500), 0, -0.05, 11);
    hold(l, 1);
    expect(l.g.noise).toBe(0);
    expect(l.g.airState).toBe('glide');
    hold(l, 0.5, { forward: true });
    expect(l.g.noise).toBe(1);
    expect(l.g.airState).toBe('flap');
  });
});

describe('the air', () => {
  /** On the windward slope of the ridge (flightlab.ridgeWorld), facing into a 20-knot westerly. */
  function onTheRidge(): Lab {
    const l = lab(ridgeWorld());
    setWind(l.w, 20 * KN, 270);
    const e = -25;
    launch(l, v3(e, 0, l.w.cellTop(e, 0) + 8), -Math.PI / 2, 0, 10);
    return l;
  }

  it('kites: braking head to wind over a ridge, it hangs still for 5 s, without a wingbeat', () => {
    const l = onTheRidge();
    // Settle into the hang (it finds the height where the rising air holds it).
    hold(l, 8, { back: true });
    expect(l.g.kiting).toBe(true);
    const at = { ...l.g.pos };
    let worst = 0;
    let flapped = false;
    for (let i = 0; i < 5 * 60; i++) {
      step(l, { back: true });
      worst = Math.max(worst, Math.hypot(l.g.pos.e - at.e, l.g.pos.n - at.n, l.g.pos.h - at.h));
      flapped ||= l.g.flapping || l.g.noise > 0;
    }
    expect(worst).toBeLessThan(2);
    expect(flapped).toBe(false);
    expect(l.g.airState).toBe('kite');
    expect(l.g.mode).toBe(Mode.Air);
  });

  it('climbs on the ridge lift on the windward side, and sinks faster in the lee', () => {
    // Gliding head to wind, no keys, ten metres over the windward slope: the air carries it up.
    const up = lab(ridgeWorld());
    setWind(up.w, 20 * KN, 270);
    launch(up, v3(-30, 0, up.w.cellTop(-30, 0) + 10), -Math.PI / 2, 0, 9);
    const h0 = up.g.pos.h;
    hold(up, 6);
    expect(up.g.pos.h - h0).toBeGreaterThan(6);
    expect(up.g.airState).toBe('soar');
    expect(up.g.noise).toBe(0);
    // The same over the lee slope: down, and faster than still air would take it.
    const lee = lab(ridgeWorld());
    setWind(lee.w, 20 * KN, 270);
    launch(lee, v3(25, 0, lee.w.cellTop(25, 0) + 14), -Math.PI / 2, 0, 9);
    const l0 = lee.g.pos.h;
    hold(lee, 4);
    const still = glide(0);
    expect(l0 - lee.g.pos.h).toBeGreaterThan(still.sink * 4 + 2);
  });

  it('a drop drifts with the wind and lands within 0.3 m of the marker (Mission 1’s breeze)', () => {
    const m = new Mission1(m1World(), 7).init();
    m.start();
    m.skipTutorial();
    expect(m.world.windSpec?.speed).toBeGreaterThan(4);
    // Over the open quay north of the cove, 15 m up, heading south (across the south-westerly).
    m.gull.spawn(v3(-312, 200, 18.5), Math.PI, 0);
    m.gull.setMode(Mode.Air);
    m.gull.flyDir = m.gull.lookDir();
    m.gull.airSpeed = 11;
    for (let i = 0; i < 30; i++) m.step(DT, { forward: false, back: false, left: false, right: false, flap: false, dive: false, land: false, scout: false });
    m.takeEvents();
    const pred = m.dropPrediction();
    expect(pred).toBeDefined();
    const none = { forward: false, back: false, left: false, right: false, flap: false, dive: false, land: false, scout: false };
    m.step(DT, none, true);
    let splat: V3 | undefined;
    for (let i = 0; i < 5 * 60 && !splat; i++) {
      m.step(DT, none);
      for (const e of m.takeEvents()) if (e.type === 'splat') splat = e.at;
    }
    expect(splat).toBeDefined();
    expect(Math.hypot(splat!.e - pred!.point.e, splat!.n - pred!.point.n)).toBeLessThan(0.3);
  });
});

describe('landings you can trust', () => {
  /** A 1 m wide parapet 8 m up, 30 m long (n), on open ground: a ledge with no perch marker anywhere. */
  const ledgeWorld = (): World => gridWorld(200, (e, n) => (e >= 0 && e < 1 && Math.abs(n) < 15 ? 8 : 0), -20, 0.5);

  for (const [name, yaw, from] of [
    ['head on', Math.PI / 2, v3(-14, 0, 11)],
    ['at 45°', Math.PI / 4, v3(-10, -10, 11)],
    ['along it', 0, v3(0.5, -16, 11)],
  ] as const) {
    it(`lands on an unmarked ledge with the landing assist, ${name}`, () => {
      const l = lab(ledgeWorld());
      launch(l, from, yaw, 0, 9);
      const target = v3(0.5, 0, 8);
      let ok = false;
      for (let i = 0; i < 8 * 60 && !ok; i++) {
        const g = l.g;
        const de = target.e - g.pos.e;
        const dn = target.n - g.pos.n;
        g.yaw = Math.atan2(de, dn);
        g.pitch = Math.atan2(target.h - g.eye().h, Math.max(Math.hypot(de, dn), 0.1));
        step(l, { land: true });
        ok = g.mode === Mode.Ground;
      }
      expect(ok).toBe(true);
      expect(l.g.pos.h).toBeGreaterThan(8);
      expect(l.g.pos.e).toBeGreaterThan(-0.2);
      expect(l.g.pos.e).toBeLessThan(1.2);
      expect(l.host.tumbles).toBe(0);
    });
  }

  it('lands on an unmarked ledge with the brake alone, and hops rather than tumbles when it arrives too fast', () => {
    const l = lab(ledgeWorld());
    launch(l, v3(-12, 0, 10), Math.PI / 2, -0.15, 8);
    let ok = false;
    for (let i = 0; i < 6 * 60 && !ok; i++) {
      step(l, { back: l.g.pos.e > -3 });
      ok = l.g.mode === Mode.Ground;
    }
    expect(ok).toBe(true);
    expect(l.g.pos.h).toBeGreaterThan(8);
    // Onto flat ground, too fast to settle and too shallow to crash: a hop, a flutter, and down.
    const f = lab(gridWorld(200, () => 0));
    launch(f, v3(0, 0, 3), 0, -0.4, 14);
    let hopped = false;
    for (let i = 0; i < 4 * 60 && f.g.mode !== Mode.Ground; i++) {
      step(f);
      hopped ||= !!f.g.events.hop;
    }
    expect(hopped).toBe(true);
    expect(f.host.tumbles).toBe(0);
    expect(f.g.mode).toBe(Mode.Ground);
  });

  it('never tunnels through a 0.5 m wall at top speed, and slides along it when it glances', () => {
    const wall = () => gridWorld(400, (e) => (e >= 0 && e < 0.5 ? 40 : 0), -20, 0.5);
    for (const a of [0, 30, 60, 80]) {
      const l = lab(wall());
      const ang = (a * Math.PI) / 180;
      launch(l, v3(-30, -30 * Math.tan(ang) * 0, 12), Math.PI / 2 - ang, 0, 32);
      let beyond = -Infinity;
      for (let i = 0; i < 4 * 60; i++) {
        step(l, { forward: true, dive: true });
        beyond = Math.max(beyond, l.g.pos.e);
      }
      expect(beyond, `${a}°`).toBeLessThan(-0.25);
      // Square on is a tumble; a glancing blow slides on along the face.
      if (a === 0) expect(l.host.tumbles).toBeGreaterThanOrEqual(1);
      if (a === 80) {
        expect(l.host.tumbles).toBe(0);
        expect(l.g.speed()).toBeGreaterThan(15);
      }
    }
  });
});

describe('the long call', () => {
  it('is a press that the gull gives and the mission answers', () => {
    const m = new FreeFlight(m1World()).init();
    m.start();
    m.press('call');
    expect(m.gull.calling).toBe(true);
    m.step(DT, { forward: false, back: false, left: false, right: false, flap: false, dive: false, land: false, scout: false });
    expect(m.gull.events.call).toBe(true);
    expect(m.stats.calls).toBe(1);
    // Not again until it is done.
    m.press('call');
    m.step(DT, { forward: false, back: false, left: false, right: false, flap: false, dive: false, land: false, scout: false });
    expect(m.stats.calls).toBe(1);
  });
});

describe('determinism', () => {
  it('two identical flights in gusty wind end in identical states', () => {
    const fly = () => {
      const l = lab(ridgeWorld());
      setWind(l.w, 14 * KN, 260, 0.25, 9);
      launch(l, v3(-60, -40, 30), 0.3, 0, 12);
      for (let i = 0; i < 20 * 60; i++) {
        l.g.look(Math.sin(i / 50) * 0.03, Math.cos(i / 70) * 0.004);
        step(l, { forward: i % 300 < 90, flap: i % 500 < 40, back: i % 700 > 650, dive: i % 900 > 860 });
      }
      const g = l.g;
      return [g.pos, g.vel, g.airSpeed, g.roll, g.mode, g.noise, g.airState];
    };
    expect(fly()).toEqual(fly());
  });
});

describe('a lap, flown with the player’s inputs only', () => {
  it('rounds four marks over the harbour and comes home, in Mission 1’s breeze', () => {
    const m = new FreeFlight(m1World()).init();
    m.start();
    const p = new Pilot(m);
    const start = { ...m.gull.pos };
    // A box about 80 m on a side over the river, 25 m up (free flight starts over the river, heading west).
    const marks = [v3(start.e - 60, start.n + 10, 25), v3(start.e - 60, start.n + 90, 25), v3(start.e + 20, start.n + 90, 25), v3(start.e + 20, start.n + 10, 25)];
    for (const mk of marks) expect(p.flyTo(mk, 8, 30), `mark ${mk.e.toFixed(0)},${mk.n.toFixed(0)}`).toBe(true);
    expect(p.flyTo(v3(start.e, start.n, 25), 8, 30)).toBe(true);
    expect(m.stats.tumbles).toBe(0);
    expect(m.gull.mode).toBe(Mode.Air);
    expect(p.t).toBeLessThan(80);
  });
});
