/**
 * The two flight styles (game/gull.ts FlightStyle), held to their figures: 'steady', the default, flies itself at a
 * cruise and the player steers; 'natural' is the first releases' flight, every wingbeat the player's. The numbers are
 * the flight lab's (flightlab.ts; flightmetrics.ts prints them all, side by side).
 */
import { describe, expect, it } from 'vitest';
import { PAD_LOOK_RATE, TRACKPAD_RATE } from '../../src/gull/app/input';
import { DEFAULT_SETTINGS, cleanSettings } from '../../src/gull/app/settings';
import { G, dragAccel } from '../../src/gull/game/flight/aero';
import { DEFAULT_FLIGHT, Mode, STANDARD_PROFILE, STEADY_CRUISE } from '../../src/gull/game/gull';
import { v3 } from '../../src/gull/game/world';
import { brakeStall, cruise, flapSpeed, hold, lab, launch, stall, step, swoop, track, turn180, withFlight } from './flightlab';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const steady = (fn: () => void) => () => withFlight('steady', fn);
const natural = (fn: () => void) => () => withFlight('natural', fn);

/**
 * A half turn from cruise with the view turned at `rate` (rad/s) as a device turns it (keys, a stick, the trackpad's
 * edge, a mouse swept), hands off otherwise: the time to reverse the ground track, the height change, the lowest speed.
 */
function deviceTurn(rate: number): { time: number; height: number; minSpeed: number } {
  const l = lab();
  const g = l.g;
  launch(l, v3(0, 0, 500), 0, 0, STEADY_CRUISE);
  hold(l, 1);
  const h0 = g.pos.h;
  let turned = 0;
  let time = NaN;
  let minSpeed = g.airSpeed;
  for (let i = 0; i < 8 * 60; i++) {
    const d = Math.min(rate / 60, Math.PI - turned);
    turned += d;
    g.look(d, 0);
    step(l);
    minSpeed = Math.min(minSpeed, g.airSpeed);
    if (Math.abs(wrap(track(g) - Math.PI)) < 0.15) {
      time = (i + 1) / 60;
      break;
    }
  }
  return { time, height: g.pos.h - h0, minSpeed };
}

/**
 * The owner, December 2026: "the gull seems able to glide a bit longer than seems logical". Two things let it: the
 * swept wing took three quarters off the drag at speed, so that at 20 m/s it glided half as far again as at its best
 * speed (17 to 1 against 11.5), and the steady cruise beat its wings for a quarter of the time. These hold both right.
 */
describe('the glide, by the book', () => {
  const ratio = (v: number) => G / dragAccel(STANDARD_PROFILE, v, 1);

  it('glides furthest at its best speed, and less far the faster it goes', () => {
    const P = STANDARD_PROFILE;
    expect(ratio(P.bestGlideSpeed)).toBeCloseTo(P.glideRatio, 1);
    for (let v = P.bestGlideSpeed; v < P.maxSpeed; v += 0.5) expect(ratio(v + 0.5), `${v + 0.5} m/s`).toBeLessThan(ratio(v));
    // A herring gull's measured glide: about 7 to 1 at 20 m/s, 5 at 24.
    expect(ratio(20)).toBeGreaterThan(6);
    expect(ratio(20)).toBeLessThan(8);
    expect(ratio(24)).toBeLessThan(6);
  });

  it(
    'in a level cruise the wings beat for most of the time, in bouts, and it never glides level for two seconds',
    steady(() => {
      const l = lab();
      launch(l, v3(0, 0, 500), 0, 0, STEADY_CRUISE);
      hold(l, 5);
      const h0 = l.g.pos.h;
      const n = 60 * 60;
      let beat = 0;
      let bouts = 0;
      let run = 0;
      let longest = 0;
      let was = false;
      for (let i = 0; i < n; i++) {
        step(l);
        const b = l.g.wingbeat;
        if (b) {
          beat++;
          run = 0;
          if (!was) bouts++;
        } else longest = Math.max(longest, ++run);
        was = b;
      }
      expect(beat / n).toBeGreaterThan(0.45);
      expect(beat / n).toBeLessThan(0.75);
      expect(bouts).toBeGreaterThan(10);
      expect(bouts).toBeLessThan(30);
      expect(longest / 60).toBeLessThan(2);
      expect(Math.abs(l.g.pos.h - h0)).toBeLessThan(0.5);
    }),
  );

  it(
    'let go after flapping flat out, it sails on level for a few seconds, not for ever',
    steady(() => {
      const l = lab();
      launch(l, v3(0, 0, 500), 0, 0, STEADY_CRUISE);
      hold(l, 12, { forward: true });
      const from = { ...l.g.pos };
      let t = 0;
      step(l);
      step(l);
      while (!l.g.wingbeat && t < 30) {
        step(l);
        t += 1 / 60;
      }
      // (9.1 s and 135 m before; a gull at 18 m/s with its wings out sheds its speed in about seven seconds.)
      expect(t).toBeGreaterThan(4);
      expect(t).toBeLessThan(8);
      expect(Math.hypot(l.g.pos.e - from.e, l.g.pos.n - from.n)).toBeLessThan(115);
      expect(Math.abs(l.g.pos.h - from.h)).toBeLessThan(1);
    }),
  );
});

describe('steady flight, the default', () => {
  it('is the default, in the game and in a fresh or old save', () => {
    expect(DEFAULT_FLIGHT).toBe('steady');
    expect(DEFAULT_SETTINGS.flight).toBe('steady');
    // A save from before the choice existed, or with a word it does not know, flies steady; a chosen style is kept.
    expect(cleanSettings({ fov: 80 }).flight).toBe('steady');
    expect(cleanSettings({ flight: 'jet' }).flight).toBe('steady');
    expect(cleanSettings({ flight: 'natural' }).flight).toBe('natural');
  });

  it(
    'hands off, holds its height at a cruise of 11.5 to 12.5 m/s (a herring gull’s, 11.8 to 13.4 flown), with the view level or as spawned',
    steady(() => {
      for (const pitch of [0, -0.15]) {
        const c = cruise(pitch);
        expect(c.speed, `pitch ${pitch}`).toBeGreaterThan(11.5);
        expect(c.speed, `pitch ${pitch}`).toBeLessThan(12.5);
        expect(Math.abs(c.sink), `pitch ${pitch}`).toBeLessThan(0.1);
      }
    }),
  );

  it(
    'makes a half turn at cruise in under two seconds, and holds its height and most of its speed through it',
    steady(() => {
      for (const how of ['look', 'sweep', 'key'] as const) {
        const t = turn180(STEADY_CRUISE, how);
        expect(t.time, how).toBeGreaterThan(1.2);
        // (1.4 to 1.5 s until December 2026, at 72° and 3.4 g: past the bird. Now its own 70° and 3 g.)
        expect(t.time, how).toBeLessThan(1.8);
        expect(Math.abs(t.heightChange), how).toBeLessThan(1);
        expect(t.endSpeed, how).toBeGreaterThan(10);
      }
    }),
  );

  it(
    'climbs with the view up at the bird’s own rate, about a metre a second, and does not fall out of the sky however far up the view is',
    steady(() => {
      for (const pitch of [0.35, 0.9]) {
        const c = cruise(pitch);
        // (2.2 to 2.5 m/s, for ever, until December 2026: a herring gull's sustained climb is about 1 m/s.)
        expect(c.sink, `pitch ${pitch}`).toBeLessThan(-0.7);
        expect(c.sink, `pitch ${pitch}`).toBeGreaterThan(-1.6);
        expect(c.minSpeed, `pitch ${pitch}`).toBeGreaterThan(7);
      }
    }),
  );

  it(
    'is hard to stall, and a stall costs a few metres at most',
    steady(() => {
      const s = stall();
      expect(s.recovered).toBe(true);
      expect(s.heightLost).toBeLessThan(3.5);
      // On purpose, with the brake: still a few metres.
      const b = brakeStall();
      expect(b.heightLost).toBeLessThan(3.5);
      expect(b.time).toBeLessThan(1.5);
    }),
  );

  it(
    'keeps the dive and the swoop: 32 m/s at the bottom of a long dive, and more than half of the height back',
    steady(() => {
      // (0.72 until December 2026: aero.ts, SWEEP_SAVING.)
      expect(swoop().recovery).toBeGreaterThan(0.52);
      expect(swoop().recovery).toBeLessThan(0.7);
      expect(swoop(60, 3, 50).topSpeed).toBeCloseTo(32, 0);
    }),
  );

  it(
    'goes faster with {forward}, to the top speed it can keep up (about 17 m/s)',
    steady(() => {
      // (18.3 m/s for ever until December 2026; a burst still reaches 18, the sustained power about 17.)
      expect(flapSpeed().top).toBeGreaterThan(16);
      expect(flapSpeed().top).toBeLessThan(17.6);
    }),
  );

  it(
    'turns comfortably with every device: keys, a stick, the trackpad and a mouse',
    steady(() => {
      // (The rates at which each turns the view: game.ts and input.ts. A mouse swept briskly: 3.2 rad/s.)
      for (const [device, rate] of [
        ['keys', 1.6],
        ['pad', PAD_LOOK_RATE],
        ['trackpad', TRACKPAD_RATE],
        ['mouse', 3.2],
      ] as const) {
        const t = deviceTurn(rate);
        // The view's own half turn, and not much more: the gull keeps up with it.
        expect(t.time, device).toBeLessThan(Math.PI / rate + 0.8);
        expect(Math.abs(t.height), device).toBeLessThan(1.5);
        expect(t.minSpeed, device).toBeGreaterThan(9);
      }
    }),
  );

  it('in steady flight, a gull let fall drops as nature intended for a moment, then collects itself', () => {
    const l = lab();
    const g = l.g;
    g.flight = 'steady';
    launch(l, v3(0, 0, 500), 0, 0, 3);
    g.launched = false; // walked off an edge
    const h0 = g.pos.h;
    hold(l, 1);
    expect(g.mode).toBe(Mode.Air);
    expect(g.ownFlap).toBe(false);
    expect(h0 - g.pos.h).toBeGreaterThan(1);
    hold(l, 4);
    expect(g.airSpeed).toBeGreaterThan(10);
  });
});

describe('as nature intended, the first releases’ flight', () => {
  it(
    'hands off, glides down at its slowest sink',
    natural(() => {
      const c = cruise(0);
      expect(c.speed).toBeGreaterThan(6.5);
      expect(c.speed).toBeLessThan(8);
      expect(c.sink).toBeGreaterThan(0.5);
      expect(c.sink).toBeLessThan(1);
    }),
  );

  it(
    'turns as it did: a half turn at 11.5 m/s in about two seconds',
    natural(() => {
      const t = turn180(11.5, 'look');
      expect(t.time).toBeGreaterThan(1.7);
      expect(t.time).toBeLessThan(2.3);
    }),
  );

  it(
    'stalls hard when pulled up, and loses height for it',
    natural(() => {
      const s = stall();
      expect(s.recovered).toBe(true);
      expect(s.heightLost).toBeGreaterThan(6);
      expect(brakeStall().heightLost).toBeGreaterThan(3);
    }),
  );

  it(
    'keeps the swoop and the dive',
    natural(() => {
      expect(swoop().recovery).toBeGreaterThan(0.52);
      expect(swoop(60, 3, 50).topSpeed).toBeCloseTo(32, 0);
      expect(flapSpeed().top).toBeGreaterThan(16);
      expect(flapSpeed().top).toBeLessThan(17.6);
    }),
  );
});
