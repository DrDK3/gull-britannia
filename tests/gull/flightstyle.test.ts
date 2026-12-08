/**
 * The two flight styles (game/gull.ts FlightStyle), held to their figures: 'steady', the default, flies itself at a
 * cruise and the player steers; 'natural' is the first releases' flight, every wingbeat the player's. The numbers are
 * the flight lab's (flightlab.ts; flightmetrics.ts prints them all, side by side).
 */
import { describe, expect, it } from 'vitest';
import { PAD_LOOK_RATE, TRACKPAD_RATE } from '../../src/gull/app/input';
import { DEFAULT_SETTINGS, cleanSettings } from '../../src/gull/app/settings';
import { DEFAULT_FLIGHT, Mode, STEADY_CRUISE } from '../../src/gull/game/gull';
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
    'hands off, holds its height at a cruise of 11 to 12 m/s, with the view level or as spawned',
    steady(() => {
      for (const pitch of [0, -0.15]) {
        const c = cruise(pitch);
        expect(c.speed, `pitch ${pitch}`).toBeGreaterThan(11);
        expect(c.speed, `pitch ${pitch}`).toBeLessThan(12);
        expect(Math.abs(c.sink), `pitch ${pitch}`).toBeLessThan(0.1);
      }
    }),
  );

  it(
    'makes a half turn at cruise in about a second and a half, and holds its height and speed through it',
    steady(() => {
      for (const how of ['look', 'sweep', 'key'] as const) {
        const t = turn180(STEADY_CRUISE, how);
        expect(t.time, how).toBeGreaterThan(1.2);
        expect(t.time, how).toBeLessThan(1.65);
        expect(Math.abs(t.heightChange), how).toBeLessThan(1);
        expect(t.endSpeed, how).toBeGreaterThan(10);
      }
    }),
  );

  it(
    'climbs with the view up, and does not fall out of the sky however far up the view is',
    steady(() => {
      for (const pitch of [0.35, 0.9]) {
        const c = cruise(pitch);
        expect(c.sink, `pitch ${pitch}`).toBeLessThan(-1.5);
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
    'keeps the dive and the swoop: 32 m/s at the bottom of a long dive, and most of the height back',
    steady(() => {
      expect(swoop().recovery).toBeGreaterThan(0.65);
      expect(swoop(60, 3, 50).topSpeed).toBeCloseTo(32, 0);
    }),
  );

  it(
    'goes faster with {forward}, to the flapping top speed',
    steady(() => {
      expect(flapSpeed().top).toBeCloseTo(18.3, 0);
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
      expect(swoop().recovery).toBeGreaterThan(0.65);
      expect(swoop(60, 3, 50).topSpeed).toBeCloseTo(32, 0);
      expect(flapSpeed().top).toBeCloseTo(18.3, 0);
    }),
  );
});
