/**
 * The garrison's tank gets home from other starts than the one `tankPatrol.test.ts` drives (the lead, 24 December
 * 2026). That file's round begins at 0 s on one seed, and passed while two rounds of the lead's eight never ended:
 * begun 30 s late, a Morris Minor straightening up beside the tank's bow was refused every step ("never deeper into
 * the hull") with its tail in the tank's way, a queue in the next lane kept the tank from backing off, and it stood a
 * quarter of an hour; on another seed a car coming across to its lane held it the same way, time after time.
 *
 * Each start here drives one whole round among the town's traffic and people and holds what a player would see:
 * the tank is home, nobody is under it, it stands for nobody for long, and no vehicle had to be let through its
 * corner as the last resort (RoadTraffic.throughTank).
 */
import { describe, expect, it } from 'vitest';
import type { RoadTraffic } from '../../src/gull/game/roadTraffic';
import { HALF_WID, type TankPatrol } from '../../src/gull/game/tankPatrol';
import type { World } from '../../src/gull/game/world';
import { addRoadTraffic, addTankPatrol, addTownsfolk } from './moverPlans';
import { realTown } from './realtown';

const DT = 1 / 60;
/** The hull's footprint from its middle (m), as in tankPatrol.test.ts: a little inside its drawn edges. */
const FOOT_ALONG = 3.1;
const FOOT_ACROSS = HALF_WID - 0.05;

function footprint(p: { e: number; n: number; heading: number }, step: number): { e: number; n: number }[] {
  const fe = Math.sin(p.heading);
  const fn = Math.cos(p.heading);
  const out: { e: number; n: number }[] = [];
  for (let a = -FOOT_ALONG; a <= FOOT_ALONG + 1e-9; a += step) {
    for (let c = -FOOT_ACROSS; c <= FOOT_ACROSS + 1e-9; c += step) out.push({ e: p.e + fe * a + fn * c, n: p.n + fn * a - fe * c });
  }
  return out;
}

function town(seed?: number): { w: World; tank: TankPatrol; step: (dt: number) => void } {
  const w = realTown();
  addRoadTraffic(w);
  addTownsfolk(w);
  const tank = addTankPatrol(w, [], seed);
  return { w, tank, step: (dt) => w.movers.step(dt, { waterLevel: w.waterLevel }) };
}

describe('the tank gets home from other starts', () => {
  // [what, the seed (undefined: the tests' own), how long the town has been going when the round is begun (s)].
  // The second waits for the tank's own first round on that seed, and begins it at 202 s if it has not set out.
  const STARTS: [string, number | undefined, number][] = [
    ['thirty seconds late', undefined, 30],
    ['on another seed, at its own time', 2, 202],
  ];
  it.each(STARTS)('%s: home, nobody under it, no long wait', (_what, seed, late) => {
    const { w, tank, step } = town(seed);
    for (let i = 0; i < late * 60 && !tank.tank.active; i++) step(DT);
    if (!tank.tank.active) tank.setOut();
    const road = w.movers.driver<RoadTraffic>('road')!;
    const folk = w.movers.driver('people')!;
    let carHits = 0;
    let folkHits = 0;
    let longestHeld = 0;
    let held = 0;
    let steps = 0;
    while (tank.tank.active && steps < 20 * 60 * 60) {
      step(DT);
      steps++;
      held = tank.v < 0.05 && tank.held !== 'stop' ? held + DT : 0;
      longestHeld = Math.max(longestHeld, held);
      if (steps % 10) continue;
      const p = tank.tank.pose;
      const foot = footprint(p, 0.7);
      for (const m of road.movers) {
        if (!m.active || Math.abs(m.pose.e - p.e) > 12 || Math.abs(m.pose.n - p.n) > 12) continue;
        const d = m.data as { halfLen: number; halfWid: number };
        const fe = Math.sin(m.pose.heading);
        const fn = Math.cos(m.pose.heading);
        if (foot.some((q) => Math.abs((q.e - m.pose.e) * fe + (q.n - m.pose.n) * fn) < d.halfLen - 0.2 && Math.abs((q.e - m.pose.e) * fn - (q.n - m.pose.n) * fe) < d.halfWid - 0.2)) carHits++;
      }
      for (const m of folk.movers) {
        if (!m.active || m.hidden || Math.abs(m.pose.e - p.e) > 6 || Math.abs(m.pose.n - p.n) > 6) continue;
        if (Math.abs(m.pose.h - p.h) > 2) continue;
        if (foot.some((q) => Math.hypot(q.e - m.pose.e, q.n - m.pose.n) < 0.2)) folkHits++;
      }
    }
    const minutes = (steps * DT) / 60;
    console.log(`${_what}: round ${minutes.toFixed(2)} min, longest held ${longestHeld.toFixed(1)} s, backed ${tank.stats.backed}, car hits ${carHits}, folk hits ${folkHits}, let through ${road.throughTank}`);
    expect(tank.tank.active, 'home').toBe(false);
    expect(minutes).toBeLessThan(18);
    expect(carHits).toBe(0);
    expect(folkHits).toBe(0);
    expect(longestHeld).toBeLessThan(45);
    expect(road.throughTank).toBe(0);
  }, 300_000);
});
