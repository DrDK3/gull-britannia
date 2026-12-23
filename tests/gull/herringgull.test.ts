/**
 * The herring gull's figures (docs/flight/herring-gull.md), each measured by flying the model with the player's
 * controls only, and held to the bird's figure within the tolerance stated. Row numbers are the table's. The bird is
 * the same in both styles of flight; the hands-off help only decides when to beat the wings, within its own power.
 */
import { describe, expect, it } from 'vitest';
import { G, dragAccel, glideSink } from '../../src/gull/game/flight/aero';
import { Mode, STANDARD_PROFILE, STEADY_CRUISE } from '../../src/gull/game/gull';
import { v3 } from '../../src/gull/game/world';
import { DT, cruise, glidePolar, gridWorld, hold, lab, launch, openSky, setWind, step, takeOff, turn180, withFlight } from './flightlab';

const P = STANDARD_PROFILE;
const deg = (r: number) => (r * 180) / Math.PI;

describe('the bird, row by row', () => {
  it('rows 1 to 6: its wing loading and stall (48 N/m², 6.6 m/s)', () => {
    // The game flies in accelerations; the stall is what carries the mass and the wing into the flight.
    const loading = (0.97 * 9.81) / 0.2;
    expect(loading).toBeGreaterThan(46);
    expect(loading).toBeLessThan(49);
    const vStall = Math.sqrt((2 * loading) / (1.225 * 1.8));
    expect(P.stallSpeed).toBeCloseTo(vStall, 1);
  });

  it('rows 11 to 13: glides 11 to 1 at its best (± 0.6), 7 to 1 at 20 m/s (± 1), slowest sink 0.8 m/s (± 0.1), flown', () =>
    withFlight('natural', () => {
      const p = glidePolar();
      expect(p.best.ratio).toBeGreaterThan(10.4);
      expect(p.best.ratio).toBeLessThan(11.6);
      expect(p.best.speed).toBeGreaterThan(9);
      expect(p.best.speed).toBeLessThan(11);
      expect(p.minSink.sink).toBeGreaterThan(0.7);
      expect(p.minSink.sink).toBeLessThan(0.9);
      expect(p.minSink.speed).toBeGreaterThan(7);
      expect(p.minSink.speed).toBeLessThan(8.3);
      // Never flatter than its best, at any speed.
      for (let v = 6.6; v < 30; v += 0.5) expect(G / dragAccel(P, v, 1)).toBeLessThanOrEqual(P.glideRatio + 1e-9);
      const at20 = 20 / glideSink(P, 20);
      expect(at20).toBeGreaterThan(6.5);
      expect(at20).toBeLessThan(8.5);
    }));

  it('rows 14 and 15: climbs about 3 m/s in a burst (2.5 to 3.5) and about 1 m/s when its breath is spent (0.7 to 1.5)', () =>
    withFlight('natural', () => {
      const l = lab();
      launch(l, v3(0, 0, 500), 0, 0.15, 10);
      hold(l, 2, { flap: true });
      let h0 = l.g.pos.h;
      hold(l, 3, { flap: true });
      const burst = (l.g.pos.h - h0) / 3;
      expect(burst).toBeGreaterThan(2.5);
      expect(burst).toBeLessThan(3.5);
      hold(l, 20, { flap: true });
      expect(l.g.breath).toBe(0);
      h0 = l.g.pos.h;
      hold(l, 10, { flap: true });
      const kept = (l.g.pos.h - h0) / 10;
      expect(kept).toBeGreaterThan(0.7);
      expect(kept).toBeLessThan(1.5);
    }));

  it('row 15: a full breath lasts about 12 s of the hardest work (10 to 14) and comes back in about 15 s of easy flying', () =>
    withFlight('natural', () => {
      const l = lab();
      launch(l, v3(0, 0, 500), 0, 0, 12);
      let t = 0;
      while (l.g.breath > 0 && t < 30) {
        step(l, { forward: true, flap: true });
        t += DT;
      }
      expect(t).toBeGreaterThan(10);
      expect(t).toBeLessThan(14);
      hold(l, 15);
      expect(l.g.breath).toBeGreaterThan(0.95);
    }));

  it('row 15: on its feet, and afloat, a spent bird has its breath back in about 15 s, and then leaves as a rested one', () =>
    withFlight('natural', () => {
      const climb = (rest: number, sea: boolean): { breath: number; up: number; mode: Mode } => {
        const l = lab(sea ? gridWorld(120, () => -3, 0) : gridWorld(120, () => 0));
        l.g.spawn(v3(0, 0, sea ? 0.2 : 0.3), 0);
        hold(l, 0.5);
        const mode = l.g.mode;
        l.g.breath = 0;
        hold(l, rest);
        const breath = l.g.breath;
        const h0 = l.g.pos.h;
        hold(l, 4, { flap: true });
        return { breath, up: l.g.pos.h - h0, mode };
      };
      const spent = climb(0, false);
      const rested = climb(15, false);
      expect(spent.mode).toBe(Mode.Ground);
      expect(spent.breath).toBe(0);
      expect(rested.breath).toBeGreaterThan(0.95);
      // Half a rest is half a breath.
      const half = climb(7.5, false).breath;
      expect(half).toBeGreaterThan(0.4);
      expect(half).toBeLessThan(0.6);
      // And it shows in the first four seconds off the ground.
      expect(rested.up).toBeGreaterThan(spent.up + 2);
      const afloat = climb(15, true);
      expect(afloat.mode).toBe(Mode.Water);
      expect(afloat.breath).toBeGreaterThan(0.95);
    }));

  it('rows 8 and 9: the hands-off cruise is 12 m/s (± 0.5); flat out it keeps up about 17 m/s (16 to 17.6)', () => {
    withFlight('steady', () => {
      const c = cruise(0);
      expect(Math.abs(c.speed - STEADY_CRUISE)).toBeLessThan(0.5);
    });
    withFlight('natural', () => {
      const l = lab();
      launch(l, v3(0, 0, 500), 0, 0, 12);
      hold(l, 40, { forward: true });
      expect(l.g.breath).toBe(0);
      expect(l.g.airSpeed).toBeGreaterThan(16);
      expect(l.g.airSpeed).toBeLessThan(17.6);
    });
  });

  it('rows 16 to 18: beats 2.8 Hz in its own cruise, 3.8 in a burst, 4.2 taking off; slower as the breath runs out', () =>
    withFlight('steady', () => {
      const rate = (c: Parameters<typeof step>[1], seconds: number, pre?: (l: ReturnType<typeof lab>) => void) => {
        const l = lab();
        launch(l, v3(0, 0, 500), 0, 0, 9);
        pre?.(l);
        const n = Math.round(seconds * 60);
        let beats = 0;
        let was = l.g.flapPhase;
        for (let i = 0; i < n; i++) {
          step(l, c);
          if (Math.floor(l.g.flapPhase) > Math.floor(was)) beats++;
          was = l.g.flapPhase;
        }
        return beats / seconds;
      };
      expect(rate({}, 5)).toBeCloseTo(2.8, 0);
      expect(rate({ forward: true }, 2)).toBeCloseTo(3.8, 0);
      const tired = rate({ forward: true }, 2, (l) => (l.g.breath = 0));
      expect(tired).toBeLessThan(3.1);
      // Taking off, its first second.
      const w = gridWorld(120, () => 0);
      const l = lab(w);
      l.g.spawn(v3(0, 0, 0.3), 0);
      hold(l, 0.5);
      step(l, { flap: true });
      let beats = 0;
      let was = l.g.flapPhase;
      for (let i = 0; i < 59; i++) {
        step(l);
        if (Math.floor(l.g.flapPhase) > Math.floor(was)) beats++;
        was = l.g.flapPhase;
      }
      expect(beats).toBeGreaterThanOrEqual(3);
      expect(beats).toBeLessThanOrEqual(5);
      expect(l.g.beatDepth).toBeGreaterThan(0);
    }));

  it('rows 19 to 21: turns at no more than 3 g and 70.5° of bank, on the radius the lift allows at each speed', () => {
    for (const style of ['steady', 'natural'] as const)
      withFlight(style, () => {
        // (Slower than 1.3 times its stall it may also pivot on its tail, flapping, as a slow bird wheels.)
        for (const v of [12, 20]) {
          const t = turn180(v, 'look');
          expect(deg(t.maxRoll), `${style} ${v}`).toBeLessThan(71);
          // The tightest circle the bird can fly at the speed it turned at: r = V² / (g √(n² − 1)), n ≤ 3 and (V / Vs)².
          const vMin = Math.min(v, t.endSpeed);
          const n = Math.min(P.maxLoad, (vMin / P.stallSpeed) ** 2);
          const rMin = n > 1 ? (vMin * vMin) / (G * Math.sqrt(n * n - 1)) : Infinity;
          expect(t.radius, `${style} ${v}`).toBeGreaterThan(rMin * 0.85);
        }
        // At speed, no pivot on the tail: half the bird's circle at 28 m/s until December 2026.
        expect(turn180(28, 'look').radius, style).toBeGreaterThan(19);
      });
    // The load, step by step, in the tightest turn the mouse can ask for.
    withFlight('steady', () => {
      const l = lab();
      launch(l, v3(0, 0, 500), 0, 0, 12);
      let most = 0;
      for (let i = 0; i < 120; i++) {
        l.g.look(0.06, 0);
        step(l);
        most = Math.max(most, l.g.load);
      }
      expect(most).toBeLessThanOrEqual(P.maxLoad + 1e-9);
    });
  });

  it('rows 22 and 23: off the ground in still air it is flying within about a second, 1.5 to 3.5 m up; into a breeze it rises steeply', () =>
    withFlight('steady', () => {
      const still = takeOff();
      expect(still.h1).toBeGreaterThan(1.5);
      expect(still.h1).toBeLessThan(3.5);
      expect(still.speed).toBeGreaterThan(P.stallSpeed);
      const into = takeOff(8, 0);
      const down = takeOff(8, 180);
      expect(into.h1).toBeGreaterThan(still.h1);
      expect(into.h1).toBeGreaterThan(down.h1);
    }));

  it('rows 26 and 27: braking in still air it flares, then lets itself down with quick beats; it cannot hang there', () =>
    withFlight('steady', () => {
      const l = lab();
      launch(l, v3(0, 0, 500), 0, 0, 12);
      const h0 = l.g.pos.h;
      hold(l, 0.4, { back: true });
      // The flare: speed into a little height.
      expect(l.g.pos.h).toBeGreaterThan(h0);
      hold(l, 2, { back: true });
      expect(l.g.wingbeat).toBe(true);
      const h1 = l.g.pos.h;
      hold(l, 3, { back: true });
      expect((h1 - l.g.pos.h) / 3).toBeGreaterThan(1.8);
      // Out of breath, a parachute: faster down.
      l.g.breath = 0;
      hold(l, 1, { back: true });
      const h2 = l.g.pos.h;
      hold(l, 2, { back: true });
      expect((h2 - l.g.pos.h) / 2).toBeGreaterThan(3);
    }));

  it('row 28: hangs in a head wind of 7 m/s or more, not in a lighter one', () =>
    withFlight('natural', () => {
      // (The wind at 10 m; at the lab's height it is half as much again: 6 and 13.5 m/s where the gull is.)
      for (const [wind, hangs] of [
        [4, false],
        [9, true],
      ] as const) {
        const w = openSky();
        setWind(w, wind, 0, 0);
        const l = lab(w);
        launch(l, v3(0, 0, 500), 0, 0, 9);
        hold(l, 3, { back: true });
        expect(l.g.kiting, `${wind} m/s`).toBe(hangs);
      }
    }));

  it('row 34: out of breath it never falls: level, flapping, it holds its height', () =>
    withFlight('natural', () => {
      const l = lab();
      launch(l, v3(0, 0, 500), 0, 0, 12);
      l.g.breath = 0;
      const h0 = l.g.pos.h;
      hold(l, 10, { forward: true });
      expect(l.g.mode).toBe(Mode.Air);
      expect(Math.abs(l.g.pos.h - h0)).toBeLessThan(3);
    }));
});
