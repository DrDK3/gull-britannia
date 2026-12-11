/**
 * (ends; O-1's leftover) The people on Kingswear's island platform (src/render/period/platformFolk.ts, placed by the
 * street's plan, src/render/population.ts, and driven by src/gull/game/townsfolk.ts): eight to twelve of them, the
 * same on both presets, their feet on the platform as drawn, clear of every road of the station by the trains' own
 * table (reports/agents/trains.md), never inside a train for a whole timetable round, and out of File 5's ground while
 * File 5 is played.
 */
import { describe, expect, it } from 'vitest';
import type { MoverContext } from '../../src/gull/game/movers';
import { STOCK, type StockKind } from '../../src/gull/game/trains';
import { M5_WATER } from '../../src/gull/game/m5';
import { createMission } from '../../src/gull/game/operations';
import { missionGround } from '../../src/render/period/crowd';
import { PLATFORM_CLEAR } from '../../src/render/period/platformFolk';
import { kingswearTrackPlan } from '../../src/render/layout67/kingswearTrack';
import { Railway } from '../../src/sim/env/railway';
import { addTownsfolk, street } from './moverPlans';
import { addTrains } from './trainPlans';
import { realTown } from './realtown';
import { drawnFootInput, realTownData } from '../fabric/realData';

const PLATFORM = 3_000_000;

/** The platform's people as the plan gives them (after the feet are held to the baked town, as the game does). */
function platformPeople(detail: 'high' | 'low') {
  const w = realTown();
  const s = street(detail);
  s.setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : drawnFootInput(realTownData())(e, n)));
  const plan = s.peoplePlan();
  return { w, plan, people: plan.standing.map((x, i) => ({ ...x, i })).filter((x) => x.group >= PLATFORM && x.group < PLATFORM + 1000) };
}

function distToLine(e: number, n: number, line: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const de = be - ae;
    const dn = bn - an;
    const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
    best = Math.min(best, Math.hypot(e - ae - de * t, n - an - dn * t));
  }
  return best;
}

describe('the people on Kingswear’s platform', () => {
  const { w, people } = platformPeople('high');

  it('are eight to twelve, the same on both presets, on the platform as drawn', () => {
    console.log(`platform: ${people.length} people at ${people.map((p) => `(${p.e.toFixed(1)}, ${p.n.toFixed(1)}, ${p.h.toFixed(2)})`).join(' ')}`);
    expect(people.length).toBeGreaterThanOrEqual(8);
    expect(people.length).toBeLessThanOrEqual(12);
    const lo = platformPeople('low').people;
    expect(lo).toEqual(people);
    // Feet on what is drawn under them (peopleTown.test.ts's rule: within 0.15 m above and 0.1 m below). Under the
    // train shed's roof the bake's top is the roof (as under an arcade): there they stand on the platform's own top
    // (rail top + 0.92 m, as kingswear.ts draws it), which the plan gives them.
    let roofed = 0;
    for (const p of people) {
      const under = w.footAt(p.e, p.n);
      if (under - p.h > 2) {
        roofed++;
        continue;
      }
      expect(p.h - under, `(${p.e.toFixed(1)}, ${p.n.toFixed(1)})`).toBeLessThanOrEqual(0.15);
      expect(under - p.h, `(${p.e.toFixed(1)}, ${p.n.toFixed(1)})`).toBeLessThanOrEqual(0.1);
      // And nobody in a lamp's column or a sign's post.
      for (const q of w.postsNear(p.e, p.n, 1)) expect(Math.hypot(q.e - p.e, q.n - p.n) - q.r, `post at (${q.e.toFixed(1)}, ${q.n.toFixed(1)})`).toBeGreaterThan(0.35);
    }
    console.log(`platform: ${roofed} under the shed's roof`);
    expect(roofed).toBeLessThan(people.length);
    // Who: a porter and a ticket collector (railway uniform), and passengers, one or two with a case.
    expect(people.filter((p) => p.look === 3).length).toBe(2);
    expect(people.filter((p) => p.prop === 'case').length).toBeGreaterThanOrEqual(1);
  });

  it('keep 2.5 m from the centre line of every road of the station and 0.6 m from platform 1’s face', () => {
    const f = realTownData().features;
    const st = new Railway(f.railway!).station!;
    const plan = kingswearTrackPlan(f.railway!.lines);
    let least = Infinity;
    for (const p of people) {
      for (const r of plan.roads) least = Math.min(least, distToLine(p.e, p.n, r.line));
    }
    console.log(`platform: nearest road's centre line ${least.toFixed(2)} m`);
    expect(least).toBeGreaterThanOrEqual(PLATFORM_CLEAR.road - 0.01);
    // The face: the platform's outline runs beside platform 1's road.
    const ring = st.platforms.find((r) => people.every((p) => distToLine(p.e, p.n, [...r, r[0]!]) < 15))!;
    expect(ring).toBeDefined();
    for (const p of people) expect(distToLine(p.e, p.n, [...ring, ring[0]!])).toBeGreaterThanOrEqual(0.6);
  });

  it('are never inside a train, for a whole timetable round', () => {
    // Each vehicle as a box: its length, and 1.47 m each side of its middle line (the body); a person 0.3 m round.
    const tr = addTrains(undefined, 2);
    let t = 0;
    let least = Infinity;
    let steps = 0;
    const DT = 1 / 10;
    const ctx = (time: number): MoverContext => ({ t: time, waterLevel: 0, emit: () => {} });
    for (let i = 0; i < 75 * 60 / DT; i++) {
      t += DT;
      tr.step(DT, ctx(t));
      for (const m of tr.cars) {
        if (!m.active || m.pose.n > 400) continue;
        const half = STOCK[m.kind as StockKind]?.len ?? 20.4;
        const ue = Math.sin(m.pose.heading);
        const un = Math.cos(m.pose.heading);
        for (const p of people) {
          const de = p.e - m.pose.e;
          const dn = p.n - m.pose.n;
          const a = Math.abs(de * ue + dn * un) - half / 2;
          const c = Math.abs(de * un - dn * ue) - 1.47;
          const d = Math.hypot(Math.max(a, 0), Math.max(c, 0)) - 0.3;
          least = Math.min(least, d);
          steps++;
        }
      }
    }
    console.log(`platform: ${steps} person-car looks over 75 min, the closest ${least.toFixed(2)} m clear`);
    expect(steps).toBeGreaterThan(10000);
    expect(least).toBeGreaterThan(0.3);
  });

  it('are out of File 5’s ground while File 5 is played, and stand where planned in free flight', () => {
    const m5 = createMission('m5', realTown(M5_WATER), 1);
    const closed = missionGround('m5', m5);
    const free = addTownsfolk(realTown(), 'high');
    const town = addTownsfolk(realTown(), 'high', closed);
    const plan = street('high').peoplePlan();
    const base = plan.walkers.length;
    const ctx: MoverContext = { t: 0, waterLevel: 0, emit: () => {} };
    town.step(1 / 60, ctx);
    free.step(1 / 60, ctx);
    let inside = 0;
    let about = 0;
    for (const p of people) {
      const f = town.folk[base + p.i]!;
      const g = free.folk[base + p.i]!;
      expect(Math.hypot(g.mover.pose.e - p.e, g.mover.pose.n - p.n)).toBeLessThan(0.05);
      if (!f.mover.active || f.away) continue;
      about++;
      if (closed.some((a) => Math.hypot(f.mover.pose.e - a.e, f.mover.pose.n - a.n) < a.r)) inside++;
    }
    console.log(`platform: in File 5, ${about} of ${people.length} about, ${inside} inside its ground`);
    expect(inside).toBe(0);
  });
});
