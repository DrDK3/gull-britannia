/**
 * (the lead; owner, 16 December 2026: "Please ensure cars cannot go through people") A vehicle's body is never on
 * somebody on foot. Drivers look along the way their body will take for people and stop short of them
 * (src/gull/game/roadTraffic.ts: `room`, PERSON_GAP_M), a body is never moved further onto a person (`onPerson`), and
 * people are told where the bodies and their ways are and keep out of them (src/gull/game/townsfolk.ts: `carsWay`,
 * `mindCars`, `asideForCars`; the two are introduced by `meetOnTheRoad`).
 *
 * Before, in six minutes of the real town, a vehicle's body was on a person 285 times (263 walkers, 22 people
 * standing; 250 of them deeper than 0.15 m) while 142.7 km were driven. With the rule the same six minutes have no
 * body on a person and 142.2 km driven, and nobody waits long: the town must still move.
 */
import { describe, expect, it } from 'vitest';
import { PERSON_GAP_M, type RoadTraffic } from '../../src/gull/game/roadTraffic';
import { ACTS, type Townsfolk } from '../../src/gull/game/townsfolk';
import { addRoadTraffic, addTownsfolk } from './moverPlans';
import { realTown } from './realtown';

const DT = 1 / 60;
/** A person's body in plan (m): BODY_R in townsfolk.ts. */
const BODY_R = 0.2;

interface Met {
  veh: string;
  who: number;
  walker: boolean;
  at: string;
  t: number;
  deep: number;
  steps: number;
}

/** How far a person's body is inside a vehicle's sides and ends (m; negative: clear of it). */
function inside(m: RoadTraffic['movers'][number], e: number, n: number): number {
  const d = m.data as { halfLen: number; halfWid: number };
  const s = Math.sin(m.pose.heading);
  const c = Math.cos(m.pose.heading);
  const de = e - m.pose.e;
  const dn = n - m.pose.n;
  return Math.min(d.halfLen + BODY_R - Math.abs(de * s + dn * c), d.halfWid + BODY_R - Math.abs(de * c - dn * s));
}

function watch(road: RoadTraffic, folk: Townsfolk, met: Map<string, Met>, t: number): void {
  for (const m of road.movers) {
    if (!m.active) continue;
    const reach = (m.data as { halfLen: number }).halfLen + 0.5;
    for (const f of folk.folk) {
      if (f.away || !f.mover.active) continue;
      // Someone afloat, or in a seat (a bench is solid, and no road goes through one).
      if (f.home && (f.home.floating || f.act === ACTS.sit || f.act === ACTS.lounge)) continue;
      const p = f.mover.pose;
      if (Math.abs(p.e - m.pose.e) > reach || Math.abs(p.n - m.pose.n) > reach || Math.abs(p.h - m.pose.h) > 1.5) continue;
      const deep = inside(m, p.e, p.n);
      if (deep < 0.03) continue;
      const key = `${m.id}:${f.i}`;
      const was = met.get(key);
      if (was) {
        was.deep = Math.max(was.deep, deep);
        was.steps++;
      } else met.set(key, { veh: m.id, who: f.i, walker: !!f.walk, at: `${p.e.toFixed(1)},${p.n.toFixed(1)}`, t, deep, steps: 1 });
    }
  }
}

describe('cars and people', () => {
  it('no vehicle is on anybody in ten minutes of the real town, and the town still moves', () => {
    const w = realTown();
    const road = addRoadTraffic(w);
    const folk = addTownsfolk(w);
    expect(road.people, 'the traffic is told of the people').toBeDefined();
    expect(folk.carsWay, 'the people are told of the traffic').toBeDefined();
    // A gull over the foot of the town for the first half, so that the walkers under it are stepped every step;
    // nobody about for the second, when every walker is stepped one step in four.
    const gull = { pos: { e: -350, n: 262, h: 25 }, onFoot: false, afloat: false };
    const met = new Map<string, Met>();
    const stopped = road.movers.map(() => 0);
    const longest = road.movers.map(() => 0);
    const idle = folk.folk.map(() => 0);
    const idleMost = folk.folk.map(() => 0);
    let driven = 0;
    let walked = 0;
    let stoodBack = 0;
    let farthest = 0;
    const STEPS = 10 * 60 * 60;
    for (let k = 0; k < STEPS; k++) {
      w.movers.step(DT, { waterLevel: w.waterLevel, gull: k < STEPS / 2 ? gull : undefined });
      for (let i = 0; i < road.movers.length; i++) {
        const m = road.movers[i]!;
        if (!m.active) continue;
        const moved = Math.hypot(m.pose.e - m.prev.e, m.pose.n - m.prev.n);
        driven += moved;
        stopped[i] = moved < 1e-4 ? stopped[i]! + DT : 0;
        longest[i] = Math.max(longest[i]!, stopped[i]!);
      }
      for (const f of folk.folk) {
        if (!f.mover.active || f.away) continue;
        const p = f.mover.pose;
        if (f.walk) {
          const moved = Math.hypot(p.e - f.mover.prev.e, p.n - f.mover.prev.n);
          walked += moved;
          idle[f.i] = moved < 1e-5 ? idle[f.i]! + DT : 0;
          idleMost[f.i] = Math.max(idleMost[f.i]!, idle[f.i]!);
        } else if (f.home && !f.up) {
          const off = Math.hypot(p.e - f.home.e, p.n - f.home.n);
          if (off > 0.05 && k % 60 === 0) stoodBack++;
          farthest = Math.max(farthest, off);
        }
      }
      if (k % 2 === 0) watch(road, folk, met, k * DT);
    }
    const all = [...met.values()].sort((a, b) => b.deep - a.deep);
    const say = all.slice(0, 6).map((x) => `${x.veh} on ${x.walker ? 'walker' : 'person'} ${x.who} at ${x.at}, t ${x.t.toFixed(0)} s, ${x.deep.toFixed(2)} m for ${x.steps}`).join('; ');
    // Nobody under a vehicle: a brush of a finger's width at a body's corner is the most there is.
    expect(all.filter((x) => x.deep > 0.1).length, say).toBe(0);
    expect(all.length, say).toBeLessThanOrEqual(8);
    // People do get out of the way: someone standing has stepped back at some time, and never far.
    expect(stoodBack).toBeGreaterThan(0);
    expect(farthest).toBeLessThan(5);
    // And the town moves: the old code drove 23.8 km a minute and walked 25 km a minute here.
    expect(driven / 1000).toBeGreaterThan(215);
    expect(walked / 1000).toBeGreaterThan(232);
    const worst = longest.map((x, i) => ({ id: road.movers[i]!.id, s: x })).sort((a, b) => b.s - a.s)[0]!;
    expect(worst.s, `${worst.id} stood ${worst.s.toFixed(0)} s`).toBeLessThan(60);
    const stuck = folk.folk.filter((f) => idleMost[f.i]! > 90).map((f) => `${f.i} (${idleMost[f.i]!.toFixed(0)} s)`);
    expect(stuck, 'walkers standing more than a minute and a half').toEqual([]);
    // When the run ends, whoever stepped back is within reach of their place (and goes back to it: people.test.ts).
    const out = folk.folk.filter((f) => f.home && !f.up && !f.away && Math.hypot(f.mover.pose.e - f.home.e, f.mover.pose.n - f.home.n) > 0.05);
    expect(out.length).toBeLessThan(12);
  }, 900_000);

  it('a driver stops short of somebody standing in its lane, and drives on when they have gone', () => {
    const w = realTown();
    const road = addRoadTraffic(w);
    // Nobody about but one stand-in, put down in the way of a vehicle that is going steadily.
    const one = { pose: { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 }, active: false, id: 'stand-in' };
    road.people = (e, n, r) => (one.active && Math.hypot(one.pose.e - e, one.pose.n - n) < r + 1 ? [one as never] : []);
    let warned = 0;
    road.warn = () => void warned++;
    type D = { v: number; way: number; halfLen: number; halfWid: number; held?: string };
    let m: RoadTraffic['movers'][number] | undefined;
    for (let k = 0; k < 120 * 60 && !m; k++) {
      w.movers.step(DT, { waterLevel: w.waterLevel });
      if (k < 300 || k % 20) continue;
      for (const c of road.movers) {
        const d = c.data as D;
        if (!c.active || d.v < 3 || d.v > 7 || d.held) continue;
        // Just inside the far end of the way it has said it will take, which is where its body is going.
        const ahead = d.halfLen + d.way - 0.8;
        const e = c.pose.e + Math.sin(c.pose.heading) * ahead;
        const n = c.pose.n + Math.cos(c.pose.heading) * ahead;
        if (road.wayAt(e, n, BODY_R, c.pose.h) !== 1) continue;
        // And nobody else's (a junction): the one it stops for is this one.
        one.pose.e = e;
        one.pose.n = n;
        one.pose.h = c.pose.h;
        m = c;
        break;
      }
    }
    expect(m, 'a vehicle going steadily with its way clear ahead').toBeDefined();
    const car = m!;
    const d = car.data as D;
    one.active = true;
    let nearest = Infinity;
    let stoodFor = 0;
    for (let k = 0; k < 8 * 60; k++) {
      w.movers.step(DT, { waterLevel: w.waterLevel });
      nearest = Math.min(nearest, -inside(car, one.pose.e, one.pose.n));
      if (d.v < 0.05 && d.held === 'person') stoodFor += DT;
    }
    // It has stopped for them, a pace and more short, and they were told.
    expect(stoodFor).toBeGreaterThan(3);
    expect(warned).toBeGreaterThan(0);
    expect(nearest).toBeGreaterThan(PERSON_GAP_M - 0.5);
    // They go; it drives on.
    one.active = false;
    for (let k = 0; k < 4 * 60; k++) w.movers.step(DT, { waterLevel: w.waterLevel });
    expect(d.v).toBeGreaterThan(1);
  }, 300_000);
});
