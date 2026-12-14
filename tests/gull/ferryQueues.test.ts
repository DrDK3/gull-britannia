/**
 * (the owner, 14 December 2026: "Cars appear to be in the water while waiting for the upper ferry") The cars waiting
 * for the vehicle ferries stood in a line down each slip to the foot of it, where the ferry's ramp comes down at low
 * water: at high water four of the five at Dartmouth's Higher Ferry slip, and four of the six at Kingswear's, stood on
 * ground under the river. They now wait above high water whatever the tide: at Dartmouth along the north kerb of
 * Coombe Road's link to Sandquay Road, at Kingswear in Bridge Road short of Britannia Crossing's gates. Moving traffic
 * still keeps off the slips themselves, by the slips' own lines, so the roads driven are as they were.
 */
import { describe, expect, it } from 'vitest';
import { FERRY_QUEUES, FERRY_SLIPS, QUEUE_DRY_ODN, ferryQueue } from '../../src/render/period/street';
import { BRITANNIA_CROSSING } from '../../src/render/layout67/kingswearTrack';
import { M3_WATER } from '../../src/gull/game/m3';
import { M4_WATER } from '../../src/gull/game/m4boat';
import { M5_WATER } from '../../src/gull/game/m5';
import { M6_WATER } from '../../src/gull/game/m6';
import { PATROL_FROM } from '../../src/gull/game/tankPatrol';
import { realTownData } from '../fabric/realData';
import { WATER } from './m1world';
import { street } from './moverPlans';

const t = realTownData();
/** A car's four wheels (m ODN): 1.2 m ahead of and behind its middle, 0.7 m either side. */
function wheels(c: { e: number; n: number; yaw: number }): number[] {
  const fe = Math.sin(c.yaw);
  const fn = Math.cos(c.yaw);
  return [[1.2, 0.7], [1.2, -0.7], [-1.2, 0.7], [-1.2, -0.7]].map(([a, b]) => t.groundAt(c.e + fe * a! + fn * b!, c.n + fn * a! - fe * b!));
}

describe('the cars waiting for the ferries', () => {
  const high = Math.max(WATER, M3_WATER, M4_WATER, M5_WATER, M6_WATER);

  it('stand above the highest water of any file, every wheel of every car', () => {
    expect(QUEUE_DRY_ODN).toBeGreaterThanOrEqual(high + 0.2);
    for (const q of FERRY_QUEUES) {
      const cars = ferryQueue(q);
      expect(cars.length, q.why).toBe(q.count);
      for (const c of cars) expect(Math.min(...wheels(c)), `${q.why}: the car at ${c.e.toFixed(1)}, ${c.n.toFixed(1)}`).toBeGreaterThanOrEqual(QUEUE_DRY_ODN);
    }
    // As they stood until 14 December: on the slips' lines, most of them under the river at high water.
    const wet = FERRY_SLIPS.flatMap((q) => ferryQueue(q)).filter((c) => Math.min(...wheels(c)) < WATER);
    expect(wet.length).toBeGreaterThanOrEqual(8);
  });

  it('wait on a road, the Higher Ferry’s at the kerb in Coombe Road and short of the crossing’s gates in Bridge Road', () => {
    for (const q of FERRY_QUEUES) for (const c of ferryQueue(q)) expect(t.net.surfaceAt(c.e, c.n), `${q.why}: on a road at ${c.e.toFixed(1)}, ${c.n.toFixed(1)}`).toBeDefined();
    const dart = ferryQueue(FERRY_QUEUES.find((q) => /Higher Ferry, Dartmouth/.test(q.why))!);
    const kw = ferryQueue(FERRY_QUEUES.find((q) => /Higher Ferry, Kingswear/.test(q.why))!);
    // Dartmouth's: no car on the slip (which begins at -249, 941 and runs down north-east), and none in the main
    // road's lanes, where the garrison's tank drives (its track is 3.1 m left of the road's line at most).
    const main: [number, number][] = [[-291, 929], [-281, 930], [-256, 940], [-249, 941]];
    for (const c of dart) {
      expect(c.e, 'west of the head of the slip').toBeLessThan(-252);
      let d = Infinity;
      for (let i = 1; i < main.length; i++) {
        const [ae, an] = main[i - 1]!;
        const [be, bn] = main[i]!;
        const u = Math.max(0, Math.min(1, ((c.e - ae) * (be - ae) + (c.n - an) * (bn - an)) / ((be - ae) ** 2 + (bn - an) ** 2)));
        d = Math.min(d, Math.hypot(c.e - ae - (be - ae) * u, c.n - an - (bn - an) * u));
      }
      expect(d, `the car at ${c.e.toFixed(1)}, ${c.n.toFixed(1)} from the main road's line`).toBeGreaterThan(4.2);
    }
    expect(PATROL_FROM.n).toBeLessThan(dart[0]!.n); // (the tank's round passes here: tests/gull/tankPatrol.test.ts drives it)
    // Kingswear's: up the hill from the crossing, the first car's nose 12.5 m and more from the middle of the rails
    // (a gate's hinge is 3.2 m off the track, and nothing solid stands within 9.5 m of it: reports/agents/trains.md).
    for (const c of kw) {
      expect(c.n, 'landward of the crossing').toBeGreaterThan(BRITANNIA_CROSSING.n);
      expect(Math.hypot(c.e - BRITANNIA_CROSSING.e, c.n - BRITANNIA_CROSSING.n) - 2.2, `the car at ${c.e.toFixed(1)}, ${c.n.toFixed(1)}`).toBeGreaterThan(12.5);
    }
  });

  it('are parked by the street on both presets, each with its place to itself', () => {
    for (const detail of ['high', 'low'] as const) {
      const parked = street(detail).parkedRest.filter((p) => p.id !== 'bicycle' && p.id !== 'pram' && p.id !== 'handcart' && p.id !== 'scooter' && p.id !== 'combo');
      for (const q of FERRY_QUEUES) {
        for (const c of ferryQueue(q)) {
          // (Round the bend at the head of the Lower Ferry's slip two cars' middles are 4.1 m apart, as they were.)
          const here = parked.filter((p) => Math.hypot(p.e - c.e, p.n - c.n) < 3.6);
          expect(here.length, `${detail}: ${q.why}: one vehicle at ${c.e.toFixed(1)}, ${c.n.toFixed(1)}`).toBe(1);
          // Where the plan put it, or slid along its kerb clear of a house (at most 3 m).
          expect(Math.hypot(here[0]!.e - c.e, here[0]!.n - c.n)).toBeLessThan(3.1);
          expect(here[0]!.h, `${detail}: ${q.why}: its height`).toBeGreaterThanOrEqual(QUEUE_DRY_ODN - 0.05);
        }
      }
    }
  });

  it('moving traffic keeps off the slips, and still drives Coombe Road past the queue', () => {
    const plan = street('high').trafficPlan();
    const driven = plan.drive.map((i) => plan.segs[i]!);
    const near = (e: number, n: number, r: number) =>
      driven.some((s) => {
        for (let i = 1; i < s.pts.length; i++) {
          const [ae, an] = s.pts[i - 1]!;
          const [be, bn] = s.pts[i]!;
          const u = Math.max(0, Math.min(1, ((e - ae) * (be - ae) + (n - an) * (bn - an)) / ((be - ae) ** 2 + (bn - an) ** 2 || 1)));
          if (Math.hypot(e - ae - (be - ae) * u, n - an - (bn - an) * u) < r) return true;
        }
        return false;
      });
    // No driven road within 3 m of a point of a slip's line where a car once waited (down to the water).
    for (const q of FERRY_SLIPS) for (const c of ferryQueue(q)) expect(near(c.e, c.n, 2.9), `${q.why}: ${c.e.toFixed(1)}, ${c.n.toFixed(1)}`).toBe(false);
    // The main road at the Higher Ferry is driven still.
    expect(near(-268.5, 935, 1)).toBe(true);
  });
});
