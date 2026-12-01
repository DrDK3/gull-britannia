/**
 * A wind that changes during a level (File 5's swings through the morning; File 6's rises to a gale): world.shiftWind
 * turns and strengthens the wind smoothly over a time, and the gusts carry on from where they were. A steady wind is
 * exactly as it always was.
 */
import { describe, expect, it } from 'vitest';
import { KNOT, WindField } from '../../src/gull/game/flight/wind';
import { readWind } from '../../src/gull/game/weather';
import { v3 } from '../../src/gull/game/world';
import { testWorld } from './helpers';

const DT = 1 / 60;
const flat = () => -4;

describe('a wind that changes', () => {
  it('is, while steady, exactly the wind it always was', () => {
    const a = new WindField(flat, { speed: 5, fromDeg: 200, gust: 0.25, seed: 9 });
    const b = new WindField(flat, { speed: 5, fromDeg: 200, gust: 0.25, seed: 9 });
    for (let i = 0; i < 600; i++) a.advance(DT);
    b.time = a.time;
    // The steady formula, as it was written before winds could change.
    const U = 5;
    const old = (e: number, n: number, t: number) => e - b.toE * U * t;
    expect(old(10, 20, a.time)).toBe(10 - a.toE * U * a.time);
    for (const [e, n] of [[0, 0], [37, -12], [-150, 88]] as const) {
      expect(a.gustFactor(e, n)).toBe(b.gustFactor(e, n));
      expect(a.at(e, n, 10)).toEqual(b.at(e, n, 10));
    }
  });

  it('turns smoothly to the new quarter over the time given, the shorter way round', () => {
    const w = testWorld();
    w.setWind({ speed: 3.6, fromDeg: 350, gust: 0.15, seed: 3 });
    w.shiftWind({ fromDeg: 40 }, 30);
    const seen: number[] = [];
    for (let i = 0; i < 40 * 60; i++) {
      w.tick(DT);
      seen.push(w.windSpec!.fromDeg);
    }
    // Through north, not back through the south.
    expect(seen.every((d) => d >= 349.99 || d <= 40.01)).toBe(true);
    expect(seen.at(-1)).toBeCloseTo(40, 6);
    // Halfway in time is about halfway round.
    expect(seen[15 * 60]).toBeGreaterThan(5);
    expect(seen[15 * 60]).toBeLessThan(25);
    // No step turns it by more than a fraction of a degree.
    for (let i = 1; i < seen.length; i++) {
      const d = ((seen[i]! - seen[i - 1]! + 540) % 360) - 180;
      expect(Math.abs(d)).toBeLessThan(0.1);
    }
  });

  it('rises in speed when asked (File 6’s gale), the gusts going on without a jump', () => {
    const w = testWorld();
    w.setWind({ speed: 22 * KNOT, fromDeg: 230, gust: 0.3, seed: 5 });
    for (let i = 0; i < 120; i++) w.tick(DT);
    w.shiftWind({ speed: 34 * KNOT }, 60);
    let prev = w.gustFactor(-20, 10);
    let worst = 0;
    for (let i = 0; i < 70 * 60; i++) {
      w.tick(DT);
      const f = w.gustFactor(-20, 10);
      worst = Math.max(worst, Math.abs(f - prev));
      prev = f;
    }
    expect(w.windSpec!.speed / KNOT).toBeCloseTo(34, 6);
    // The pattern drifts on: from one step to the next the gust where the gull is changes only a little.
    expect(worst).toBeLessThan(0.02);
  });

  it('keeps the gusts where they were at the moment it changes', () => {
    const w = testWorld();
    w.setWind({ speed: 4, fromDeg: 160, gust: 0.25, seed: 11 });
    for (let i = 0; i < 300; i++) w.tick(DT);
    const before = [w.gustFactor(0, 0), w.gustFactor(-60, 40)];
    w.shiftWind({ fromDeg: 230, speed: 4.5 }, 0);
    expect(w.windSpec!.fromDeg).toBe(230);
    const after = [w.gustFactor(0, 0), w.gustFactor(-60, 40)];
    expect(after[0]).toBeCloseTo(before[0]!, 9);
    expect(after[1]).toBeCloseTo(before[1]!, 9);
  });

  it('is read by the HUD’s wind mark as it now blows', () => {
    const w = testWorld();
    w.setWind({ speed: 4, fromDeg: 160, gust: 0, seed: 1 });
    const at = v3(-20, 0, 30);
    expect(readWind(w, at, v3(), 0)!.fromDeg).toBeCloseTo(160, 0);
    w.shiftWind({ fromDeg: 230 }, 10);
    for (let i = 0; i < 11 * 60; i++) w.tick(DT);
    expect(readWind(w, at, v3(), 0)!.fromDeg).toBeCloseTo(230, 0);
  });
});
