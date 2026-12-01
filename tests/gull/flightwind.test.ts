/**
 * The air (flight/wind.ts): a wind from the operation's day, slower near the ground and in the lee, rising up windward
 * slopes and walls, coming down in the lee; and drops that drift in it as the marker says they will.
 */
import { describe, expect, it } from 'vitest';
import { dropStep } from '../../src/gull/game/flight/drop';
import { KNOT, WindField, windOf } from '../../src/gull/game/flight/wind';
import { v3, type World } from '../../src/gull/game/world';
import { DT, KN, gridWorld, hold, lab, launch, openSky, ridgeWorld, setWind } from './flightlab';

/** A 12 m block, 12 m deep (e) and 20 m wide (n), on flat ground at 0 m. */
const blockWorld = (): World => gridWorld(300, (e, n) => (Math.abs(e) < 6 && Math.abs(n) < 10 ? 12 : 0));

/** Where a drop released from this state lands, stepped as the mission steps it (1/60 s). */
function fall(w: World, pos: { e: number; n: number; h: number }, vel: { e: number; n: number; h: number }): { e: number; n: number; h: number } {
  let p = { e: pos.e, n: pos.n, h: pos.h - 0.25 };
  let v = { e: vel.e, n: vel.n, h: vel.h - 1 };
  for (let i = 0; i < 6 * 60; i++) {
    w.tick(DT);
    const next = dropStep(w, p, v, DT);
    const hit = w.raycast(p, next.p);
    if (hit) return hit.point;
    p = next.p;
    v = next.v;
  }
  return p;
}

describe('the wind', () => {
  it('is still air until a wind is set', () => {
    const w = blockWorld();
    expect(w.wind(-20, 0, 5)).toEqual({ e: 0, n: 0, h: 0 });
    expect(w.windSpec).toBeUndefined();
    w.setWind({ speed: 0, fromDeg: 270 });
    expect(w.windSpec).toBeUndefined();
  });

  it('comes from the operation’s day: knots and the bearing it blows from', () => {
    const s = windOf({ windKn: 9, windFromDeg: 235 });
    expect(s.speed).toBeCloseTo(9 * KNOT, 6);
    const f = new WindField(() => 0, { ...s, gust: 0 });
    const v = f.at(0, 0, 10);
    // From 235° (south-west): it blows towards the north-east.
    expect(v.e).toBeGreaterThan(0);
    expect(v.n).toBeGreaterThan(0);
    expect(Math.atan2(v.e, v.n) * (180 / Math.PI)).toBeCloseTo(55, 0);
    expect(Math.hypot(v.e, v.n)).toBeCloseTo(9 * KNOT, 1);
  });

  it('is slower near the ground and in the lee of a building', () => {
    const w = blockWorld();
    setWind(w, 9 * KN, 270);
    const sp = (e: number, h: number) => Math.hypot(w.wind(e, 0, h).e, w.wind(e, 0, h).n);
    // Open ground upwind: faster with height.
    expect(sp(-60, 2)).toBeLessThan(sp(-60, 10));
    expect(sp(-60, 10)).toBeLessThan(sp(-60, 30));
    // Behind the block, below its roof: slack air, a fraction of the same height upwind.
    expect(sp(10, 6)).toBeLessThan(0.4 * sp(-60, 6));
    expect(sp(20, 6)).toBeLessThan(0.5 * sp(-60, 6));
    // Well downwind, it has recovered.
    expect(sp(150, 6)).toBeGreaterThan(0.85 * sp(-60, 6));
    // Above the roof the lee does not reach.
    expect(sp(10, 25)).toBeGreaterThan(0.9 * sp(-60, 25));
  });

  it('rises up a windward slope and a wall, and sinks in the lee of a ridge', () => {
    const r = ridgeWorld();
    setWind(r, 20 * KN, 270);
    const up = (e: number, dz: number) => r.wind(e, 0, r.cellTop(e, 0) + dz).h;
    // Ten metres above the windward slope: a strong updraft (a gull sinks about 0.8 m/s).
    expect(up(-30, 10)).toBeGreaterThan(2.5);
    expect(up(-40, 5)).toBeGreaterThan(2.5);
    // It fades with height above the slope.
    expect(up(-30, 60)).toBeLessThan(up(-30, 10));
    // In the lee: sinking air.
    expect(up(20, 10)).toBeLessThan(-0.8);
    // Flat open ground far upwind: next to nothing.
    expect(Math.abs(r.wind(-150, 0, 10).h)).toBeLessThan(1.5);
    // The block's windward wall lifts the air in front of it; its lee does not.
    const b = blockWorld();
    setWind(b, 9 * KN, 270);
    expect(b.wind(-8, 0, 10).h).toBeGreaterThan(1.2);
    expect(b.wind(-40, 0, 10).h).toBeCloseTo(0, 1);
  });

  it('gusts, the same way every time for the same seed', () => {
    const a = blockWorld();
    const b = blockWorld();
    a.setWind({ speed: 6, fromDeg: 250, gust: 0.2, seed: 5 });
    b.setWind({ speed: 6, fromDeg: 250, gust: 0.2, seed: 5 });
    const seen = new Set<string>();
    for (let i = 0; i < 600; i++) {
      a.tick(DT);
      b.tick(DT);
      const va = a.wind(-30, 7, 8);
      expect(b.wind(-30, 7, 8)).toEqual(va);
      if (i % 60 === 0) seen.add(va.e.toFixed(2));
    }
    // It does change over ten seconds, by no more than the gustiness says.
    expect(seen.size).toBeGreaterThan(3);
    // The prediction `ahead` is the field later.
    const c = blockWorld();
    c.setWind({ speed: 6, fromDeg: 250, gust: 0.2, seed: 5 });
    const ahead = c.wind(-30, 7, 8, 2);
    for (let i = 0; i < 120; i++) c.tick(DT);
    const now = c.wind(-30, 7, 8);
    expect(now.e).toBeCloseTo(ahead.e, 6);
    expect(now.n).toBeCloseTo(ahead.n, 6);
  });
});

describe('a gull in the wind', () => {
  it('flies in the air mass: over the ground, its velocity is its own plus the wind’s', () => {
    const l = lab(openSky());
    setWind(l.w, 6, 270);
    launch(l, v3(0, 0, 1000), 0, -0.05, 12);
    hold(l, 3);
    const w = l.g.wind;
    // Heading north, drifting east with the wind.
    expect(w.e).toBeGreaterThan(5);
    expect(l.g.vel.e).toBeCloseTo(w.e + l.g.flyDir.e * l.g.airSpeed, 6);
    expect(l.g.pos.e).toBeGreaterThan(12);
  });

  it('carries on over the ground for a moment when the wind changes about it', () => {
    // From the open into the slack air behind a building: the ground speed does not jump.
    const w = blockWorld();
    setWind(w, 9 * KN, 0);
    const l = lab(w);
    // South, from the lee of the block (below its roof) out into the open, with the wind.
    launch(l, v3(0, -11, 7), Math.PI, 0, 11);
    hold(l, DT);
    let worst = 0;
    let slack = Infinity;
    let prev = { ...l.g.vel };
    for (let i = 0; i < 8 * 60; i++) {
      l.g.pitch = 0;
      hold(l, DT, { forward: l.g.airSpeed < 11 });
      worst = Math.max(worst, Math.hypot(l.g.vel.e - prev.e, l.g.vel.n - prev.n));
      slack = Math.min(slack, Math.hypot(l.g.wind.e, l.g.wind.n));
      prev = { ...l.g.vel };
    }
    // It did fly through slack air (behind the block), and its ground velocity never jumped.
    expect(slack).toBeLessThan(1.5);
    expect(l.g.pos.n).toBeLessThan(-80);
    expect(Math.hypot(l.g.wind.e, l.g.wind.n)).toBeGreaterThan(3);
    expect(worst).toBeLessThan(0.25);
  });

  it('drops drift downwind, and land where the marker says', () => {
    const still = lab(gridWorld(300, () => 0));
    launch(still, v3(0, -40, 14), 0, 0, 12);
    hold(still, 0.2);
    const a = still.g.predictDrop(still.w)!.point;
    const windy = lab(gridWorld(300, () => 0));
    setWind(windy.w, 9 * KN, 270, 0.15, 3);
    launch(windy, v3(0, -40, 14), 0, 0, 12);
    hold(windy, 0.2);
    const pred = windy.g.predictDrop(windy.w)!.point;
    // Downwind (east) of where it falls in still air.
    expect(pred.e - a.e).toBeGreaterThan(0.6);
    const real = fall(windy.w, windy.g.pos, windy.g.vel);
    expect(Math.hypot(real.e - pred.e, real.n - pred.n)).toBeLessThan(0.3);
  });
});
