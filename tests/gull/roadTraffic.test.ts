/**
 * Round "movers": the town's moving traffic, driven by the game (src/gull/game/roadTraffic.ts) on the real town. The
 * same on both presets; the same poses from the same clock; on the road as the street draws it; each vehicle solid
 * where it is; drivers keep their distance and stop for a gull in the road, sound the horn, and go on when it has gone.
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS, RADIUS } from '../../src/gull/game/gull';
import { FreeFlight } from '../../src/gull/game/free';
import { GULL_GAP_M, HORN_AFTER_S, RoadTraffic } from '../../src/gull/game/roadTraffic';
import { v3 } from '../../src/gull/game/world';
import { addRoadTraffic, roadPlan, street } from './moverPlans';
import { realTown } from './realtown';

const DT = 1 / 60;

function freeFlight(): { m: FreeFlight; road: RoadTraffic } {
  const w = realTown();
  const road = addRoadTraffic(w);
  const m = new FreeFlight(w).init();
  m.start();
  return { m, road };
}

describe('road traffic', () => {
  it('is the same plan on both presets: kinds, roads, places and speeds', () => {
    const hi = roadPlan('high');
    const lo = roadPlan('low');
    expect(hi.vehicles.length).toBe(58);
    expect(lo.vehicles).toEqual(hi.vehicles);
    expect(lo.drive).toEqual(hi.drive);
    expect(hi.vehicles.filter((v) => v.id === 'single' || v.id === 'decker')).toHaveLength(2);
  });

  it('gives the same poses from the same clock, and moves', () => {
    const a = freeFlight();
    const b = freeFlight();
    const start = a.road.movers.map((m) => ({ ...m.pose }));
    for (let i = 0; i < 600; i++) {
      a.m.step(DT, NO_CONTROLS);
      b.m.step(DT, NO_CONTROLS);
    }
    a.road.movers.forEach((m, i) => expect(m.pose).toEqual(b.road.movers[i]!.pose));
    const moved = a.road.movers.filter((m, i) => m.active && Math.hypot(m.pose.e - start[i]!.e, m.pose.n - start[i]!.n) > 20);
    expect(moved.length).toBeGreaterThan(30);
  });

  it('stands each vehicle on the road as the street does, solid where it is', () => {
    const { m, road } = freeFlight();
    for (let i = 0; i < 300; i++) m.step(DT, NO_CONTROLS);
    const s = street('high');
    for (const v of road.about) {
      const p = v.pose;
      const front = s.roadAt(p.e + Math.sin(p.heading) * 1.2, p.n + Math.cos(p.heading) * 1.2);
      expect(Number.isFinite(p.h)).toBe(true);
      expect(Math.abs(p.h - 0.02 - front)).toBeLessThan(1.2);
      // The world meets her roof over her middle.
      const top = v.topAt(p.e, p.n);
      expect(m.world.surfaceAt(p.e, p.n).h).toBeGreaterThanOrEqual(top - 1e-6);
      expect(top - p.h).toBeGreaterThan(1.1);
    }
  });

  it('keeps its distance: no two vehicles run into each other, and none is stuck', () => {
    const { m, road } = freeFlight();
    let worst = Infinity;
    // And nobody stuck: how long each has stood still, and the longest.
    const still = new Map<string, number>();
    let longest = 0;
    for (let i = 0; i < 180 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      for (const v of road.about) {
        const t = road.waiting(v).speed < 0.1 ? (still.get(v.id) ?? 0) + DT : 0;
        still.set(v.id, t);
        longest = Math.max(longest, t);
      }
      if (i % 30) continue;
      const about = road.about;
      for (const a of about) {
        for (const b of about) {
          if (a === b || Math.cos(a.pose.heading - b.pose.heading) < 0.9) continue;
          const d = Math.hypot(a.pose.e - b.pose.e, a.pose.n - b.pose.n);
          // Same lane: one behind the other, within a metre of its line.
          const across = Math.abs((b.pose.e - a.pose.e) * Math.cos(a.pose.heading) - (b.pose.n - a.pose.n) * Math.sin(a.pose.heading));
          if (across < 0.8 && d < worst) worst = d;
        }
      }
    }
    // Two of the shortest cars nose to tail are about 3 m apart centre to centre.
    expect(worst).toBeGreaterThan(3);
    // Waiting at a junction for one going by takes seconds, not minutes.
    expect(longest).toBeLessThan(30);
  });

  it('stops short of a gull standing in the road, sounds the horn, and goes on when it has gone', () => {
    const { m, road } = freeFlight();
    // A car with a long straight road ahead of her.
    const inTown = (v: { pose: { e: number; n: number } }) => Math.abs(v.pose.e + 300) < 450 && Math.abs(v.pose.n - 300) < 600;
    // ... and open road where the gull will stand: dry, and nothing drawn over it (no arch, no tree).
    const open = (v: Parameters<RoadTraffic['laneAhead']>[0]) => {
      const s = road.laneAhead(v, 30);
      // (and nobody else near it, to come between)
      const alone = road.about.every((o) => o === v || Math.hypot(o.pose.e - s.e, o.pose.n - s.n) > 50);
      return alone && s.h > m.world.waterLevel + 1.5 && Math.abs(m.world.footAt(s.e, s.n) - s.h) < 0.5;
    };
    const car = road.about.find((v) => v.kind === 'car' && inTown(v) && road.laneAhead(v, 0).left > 60 && open(v))!;
    expect(car).toBeDefined();
    const spot = road.laneAhead(car, 30);
    m.gull.spawn(v3(spot.e, spot.n, spot.h + RADIUS + 0.02), 0);
    let horns = 0;
    let closest = Infinity;
    // The longest she stood still for the gull (another may come across her way as well, at the end).
    let stood = 0;
    for (let i = 0; i < 15 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      horns += m.takeEvents().filter((e) => e.type === 'sfx' && e.name === 'car_horn').length;
      const ahead = (m.gull.pos.e - car.pose.e) * Math.sin(car.pose.heading) + (m.gull.pos.n - car.pose.n) * Math.cos(car.pose.heading);
      closest = Math.min(closest, ahead);
      const w = road.waiting(car);
      if (w.forGull && w.speed < 0.05) stood = Math.max(stood, w.waited);
    }
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(stood).toBeGreaterThan(HORN_AFTER_S);
    expect(horns).toBeGreaterThanOrEqual(1);
    // Stopped short: her front a metre and more from the gull, never touching it.
    const half = (car.data as { halfLen: number }).halfLen;
    expect(closest - half - RADIUS).toBeGreaterThan(GULL_GAP_M * 0.6);
    // The gull goes; she goes on (once any other has gone by).
    const at = { e: car.pose.e, n: car.pose.n };
    for (let i = 0; i < 60 && m.gull.mode !== Mode.Air; i++) m.step(DT, { ...NO_CONTROLS, flap: true });
    for (let i = 0; i < 20 * 60 && Math.hypot(car.pose.e - at.e, car.pose.n - at.n) < 5; i++) m.step(DT, { ...NO_CONTROLS, flap: i % 20 < 8 });
    expect(Math.hypot(car.pose.e - at.e, car.pose.n - at.n)).toBeGreaterThan(5);
  });
});
