/**
 * (the lead; owner, 15 December 2026: "traffic should be smoother when changing direction") Nothing that drives or
 * walks is turned or moved at once. A vehicle follows a rounded way through a bend, a junction and a dead end, slows
 * for the turn and comes round as its wheels would take it (src/gull/game/roadTraffic.ts: TURN_W and what follows);
 * a walker rounds a route's corners, turns as a person does, stands to turn about and walks to wherever their way
 * has put them (src/gull/game/townsfolk.ts: WALK_TURN and what follows; alongRounded in src/render/population.ts).
 * Before, in five minutes of the real town, vehicles turned more than 45 degrees in one step 991 times and were moved
 * up to 3.2 m sideways in one, and walkers 2,952 times and 1.8 m.
 */
import { describe, expect, it } from 'vitest';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { FreeFlight } from '../../src/gull/game/free';
import type { Mover, MoverContext } from '../../src/gull/game/movers';
import shapes from '../../src/gull/game/moverShapes.json';
import { RoadTraffic, type RoadPlan } from '../../src/gull/game/roadTraffic';
import { CATCH_UP, CATCH_UP_MIN, LOOK, RUN_TURN, Townsfolk, WALK_TURN, type WalkerPlan } from '../../src/gull/game/townsfolk';
import { addRoadTraffic, addTankPatrol, addTownsfolk } from './moverPlans';
import { realTown } from './realtown';

const DT = 1 / 60;
const DEG = Math.PI / 180;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The most a mover turns and steps sideways in one step, watched over a run. */
class Watch {
  private last = new Map<string, { e: number; n: number; heading: number; active: boolean }>();
  turn = 0;
  side = 0;
  step = 0;
  worst = '';
  see(movers: readonly Mover[], t: number): void {
    for (const x of movers) {
      const p = x.pose;
      const q = this.last.get(x.id);
      if (q && q.active && x.active) {
        const turn = Math.abs(wrap(p.heading - q.heading));
        const de = p.e - q.e;
        const dn = p.n - q.n;
        this.side = Math.max(this.side, Math.abs(de * Math.cos(p.heading) - dn * Math.sin(p.heading)));
        this.step = Math.max(this.step, Math.hypot(de, dn));
        if (turn > this.turn) {
          this.turn = turn;
          this.worst = `${x.id} at (${p.e.toFixed(0)}, ${p.n.toFixed(0)}) after ${t.toFixed(1)} s`;
        }
      }
      if (q) {
        q.e = p.e;
        q.n = p.n;
        q.heading = p.heading;
        q.active = x.active;
      } else this.last.set(x.id, { e: p.e, n: p.n, heading: p.heading, active: x.active });
    }
  }
}

const quiet = (t: number): MoverContext => ({ t, waterLevel: 0, emit: () => undefined });
/** With a gull high overhead: near enough that a walker is stepped every step (one far off is, every fourth). */
const overhead = (t: number): MoverContext => ({ ...quiet(t), gull: { pos: { e: -30, n: 20, h: 80 }, onFoot: false, afloat: false } });

describe('traffic changing direction: a vehicle', () => {
  // One road north with a right-angle bend east in it, a junction, a road on north to a dead end.
  const plan: RoadPlan = {
    segs: [
      { c: 's', pts: [[0, 0], [0, 60], [60, 60]] },
      { c: 's', pts: [[60, 60], [60, 130]] },
    ],
    drive: [0, 1],
    speeds: { s: 8 },
    widths: { s: 6 },
    vehicles: [{ id: 'minor', seg: 0, dir: 1, s: 6, v: 8, halfBase: 1.1 }],
  };

  it('rounds a bend, a junction and a dead end, slower, and comes back the way it went', () => {
    const road = new RoadTraffic({ plan, shapes: shapes.vehicles, roadAt: () => 2 });
    const car = road.movers[0]!;
    const w = new Watch();
    let far = 0;
    let home = Infinity;
    let slowest = Infinity;
    let fastest = 0;
    let before = { e: car.pose.e, n: car.pose.n };
    let offLine = 0;
    for (let i = 0; i < 60 * 80; i++) {
      road.step(DT, quiet(i * DT));
      w.see(road.movers, i * DT);
      const p = car.pose;
      const v = Math.hypot(p.e - before.e, p.n - before.n) / DT;
      before = { e: p.e, n: p.n };
      far = Math.max(far, p.n);
      if (far > 120) home = Math.min(home, p.n);
      // Near the bend at (0, 60) and the junction at (60, 60): how slowly it takes them.
      if (i > 60 && (Math.hypot(p.e, p.n - 60) < 4 || Math.hypot(p.e - 60, p.n - 60) < 4)) slowest = Math.min(slowest, v);
      fastest = Math.max(fastest, v);
      // How far from its road's line (the lane is a quarter of the road's width to the left of it).
      const d = Math.min(p.n <= 60 ? Math.hypot(p.e, 0) : Infinity, p.e <= 60 && p.e >= 0 ? Math.abs(p.n - 60) : Infinity, p.n >= 60 ? Math.abs(p.e - 60) : Infinity, Math.hypot(p.e, p.n - 60), Math.hypot(p.e - 60, p.n - 60));
      offLine = Math.max(offLine, d);
    }
    // It reached the dead end at n = 130 and came back down through the junction and the bend.
    expect(far).toBeGreaterThan(120);
    expect(home).toBeLessThan(30);
    // Never turned more than a few degrees in a step, nor moved sideways, nor faster than it drives.
    expect(w.turn / DEG, w.worst).toBeLessThan(4.5);
    expect(w.side).toBeLessThan(0.12);
    expect(w.step).toBeLessThan(10 * DT);
    // It slows for a right angle, and gets back to its speed after.
    expect(slowest).toBeLessThan(5.5);
    expect(slowest).toBeGreaterThan(1);
    expect(fastest).toBeGreaterThan(7.5);
    // And keeps to its road: its lane is 1.5 m from the line, and a rounded corner is cut by under 2 m.
    expect(offLine).toBeLessThan(3.6);
  });
});

describe('traffic changing direction: a walker', () => {
  const walker = (x: Partial<WalkerPlan>): WalkerPlan => ({ seg: 0, dir: 1, s: 70, v: 1.3, side: 0, scale: 1, look: LOOK.woman, child: false, nature: 'ignore', second: 'ignore', ...x });

  it('stands to turn about at their path\'s end, at a person\'s rate, then walks back', () => {
    const folk = new Townsfolk({
      standing: [],
      walkers: [walker({})],
      routeLength: () => 80,
      routeAt: (_seg, s) => ({ e: -30, n: -40 + s }),
      walkAt: (wk) => ({ e: -30 + wk.side, n: -40 + wk.s, de: 0, dn: wk.dir }),
      feet: () => 2,
    });
    const m = folk.movers[0]!;
    const w = new Watch();
    let stood = 0;
    let turnedAt = -1;
    let north = -Infinity;
    let before = { e: m.pose.e, n: m.pose.n };
    for (let i = 0; i < 60 * 30; i++) {
      folk.step(DT, overhead(i * DT));
      w.see(folk.movers, i * DT);
      const p = m.pose;
      const moved = Math.hypot(p.e - before.e, p.n - before.n);
      before = { e: p.e, n: p.n };
      north = Math.max(north, p.n);
      const facingSouth = Math.abs(wrap(p.heading - Math.PI)) < 0.2;
      if (north > 39 && !facingSouth && moved < 1e-6) stood++;
      if (facingSouth && turnedAt < 0) turnedAt = i * DT;
    }
    // To the end of the path (n = 40), about, and well on the way back.
    expect(north).toBeGreaterThan(39.5);
    expect(turnedAt).toBeGreaterThan(0);
    expect(m.pose.n).toBeLessThan(25);
    // The turn takes a person's time (half a turn at WALK_TURN is 0.8 s), most of it standing.
    expect(w.turn).toBeLessThanOrEqual(WALK_TURN * DT + 1e-9);
    expect(stood * DT).toBeGreaterThan(0.3);
    expect(stood * DT).toBeLessThan(0.9);
    expect(w.side).toBeLessThan(0.02);
    expect(w.step).toBeLessThanOrEqual(Math.max(CATCH_UP * 1.3, CATCH_UP_MIN) * DT + 1e-9);
  });

  it('is walked, not moved, to a way that has jumped aside', () => {
    // A path that steps 3 m east at n = 0 (a strip found, a pavement that changes sides at once).
    const folk = new Townsfolk({
      standing: [],
      walkers: [walker({ s: 30 })],
      routeLength: () => 80,
      routeAt: (_seg, s) => ({ e: -30, n: -40 + s }),
      walkAt: (wk) => ({ e: -30 + (wk.s > 40 ? 3 : 0), n: -40 + wk.s, de: 0, dn: wk.dir }),
      feet: (e) => (e > -28.5 ? 2.4 : 2),
    });
    const m = folk.movers[0]!;
    const w = new Watch();
    let across = -1;
    for (let i = 0; i < 60 * 20; i++) {
      folk.step(DT, overhead(i * DT));
      w.see(folk.movers, i * DT);
      if (across < 0 && m.pose.e > -27.05) across = i * DT;
      // Their feet are on what is under them all the way over (0.25 m is the ease up a kerb: FEET_LAG_M).
      const under = m.pose.e > -28.5 ? 2.4 : 2;
      expect(Math.abs(m.pose.h - under)).toBeLessThan(0.26);
    }
    expect(across).toBeGreaterThan(0);
    expect(m.pose.e).toBeCloseTo(-27, 5);
    expect(w.step).toBeLessThanOrEqual(Math.max(CATCH_UP * 1.3, CATCH_UP_MIN) * DT + 1e-9);
    expect(w.turn).toBeLessThanOrEqual(WALK_TURN * DT + 1e-9);
  });
});

describe('traffic changing direction: the real town', () => {
  it('turns nobody and nothing at once in a minute and a half of free flight', () => {
    const world = realTown();
    const road = addRoadTraffic(world);
    const folk = addTownsfolk(world);
    const tank = addTankPatrol(world);
    const m = new FreeFlight(world).init();
    m.start();
    const cars = new Watch();
    const walkers = new Watch();
    const armour = new Watch();
    const onFoot = folk.movers.filter((x) => x.id.startsWith('walker:'));
    const start = new Map(road.movers.map((x) => [x.id, x.pose.heading]));
    const turned = new Set<string>();
    for (let i = 0; i < 60 * 90; i++) {
      m.step(DT, NO_CONTROLS);
      cars.see(road.movers, i * DT);
      walkers.see(onFoot, i * DT);
      armour.see(tank.movers.slice(0, 1), i * DT);
      if (i % 30 === 0) for (const x of road.movers) if (Math.abs(wrap(x.pose.heading - start.get(x.id)!)) > 60 * DEG) turned.add(x.id);
    }
    expect(cars.turn / DEG, cars.worst).toBeLessThan(4.5);
    expect(cars.side).toBeLessThan(0.15);
    expect(armour.turn / DEG, armour.worst).toBeLessThan(4.5);
    expect(armour.side).toBeLessThan(0.05);
    // A walker far from the gull is stepped four steps at a time, one running off turns faster.
    expect(walkers.turn, walkers.worst).toBeLessThanOrEqual(Math.max(WALK_TURN * 4, RUN_TURN) * DT + 1e-9);
    expect(walkers.side).toBeLessThan(0.15);
    expect(walkers.step).toBeLessThan(0.2);
    // And the traffic did turn: a good part of it is on another bearing by now.
    expect(turned.size).toBeGreaterThan(15);
  }, 600_000);
});
