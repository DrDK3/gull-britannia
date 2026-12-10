/**
 * Round "movers": acceptance flights with the player's inputs only (tests/gull/pilot.ts: no teleports) in free flight
 * on the real town, with the game's movers about: down onto a moving bus's roof and a ride of 50 m on it; walked into
 * the road ahead of a car, which stops; down onto the Lower Ferry at her slip, and across the river on her.
 */
import { describe, expect, it } from 'vitest';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, type GullControls } from '../../src/gull/game/gull';
import type { Mover } from '../../src/gull/game/movers';
import type { RoadTraffic } from '../../src/gull/game/roadTraffic';
import type { V3 } from '../../src/gull/game/world';
import { ferryStates } from '../../src/app/ferrySchedule';
import { realTownData } from '../fabric/realData';
import { addRiverTraffic, addRoadTraffic, FILE_START } from './moverPlans';
import { Pilot } from './pilot';
import { realTown } from './realtown';

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** A pilot that can follow and come down on something moving (as tests/gull/m5pilot.ts FerryPilot does). */
class MoverPilot extends Pilot {
  /** Cruise towards a moving point at its height (plus `above`), until within `radius` in plan. */
  chase(to: () => V3, above: number, radius: number, seconds: number): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const t = to();
      const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
      if (flat < radius && g.mode === Mode.Air) return true;
      const dh = Math.max(t.h + above, this.clearance((t.e - g.pos.e) / Math.max(flat, 1e-3), (t.n - g.pos.n) / Math.max(flat, 1e-3), Math.min(flat, 30)) + 2.5) - g.pos.h;
      this.look(Math.atan2(t.e - g.pos.e, t.n - g.pos.n), clamp(Math.atan2(dh, Math.max(flat, 10)), -0.5, 0.45));
      const c: Partial<GullControls> = {};
      if (g.mode !== Mode.Air) c.flap = i % 20 < 10;
      else {
        c.forward = g.airSpeed < 12.5;
        c.flap = dh > 1 && g.airSpeed < 15;
      }
      this.step(c);
    }
    return false;
  }

  /** Come down onto a spot that moves: the landing assist (R) with the view on it. */
  settleAt(spot: () => V3, seconds = 40): boolean {
    const g = this.g;
    if (!this.chase(spot, 4, 4, seconds)) return false;
    for (let i = 0; i < 15 * 60; i++) {
      if (g.mode === Mode.Ground) return true;
      const t = spot();
      this.lookAt(t, false);
      // R only once the view is on it (a player looks, then presses), keeping up with it meanwhile.
      const eye = g.eye();
      const to = { e: t.e - eye.e, n: t.n - eye.n, h: t.h - eye.h };
      const d = Math.hypot(to.e, to.n, to.h) || 1;
      const look = g.lookDir();
      const on = (look.e * to.e + look.n * to.n + look.h * to.h) / d > Math.cos(0.08);
      const flat = Math.hypot(t.e - g.pos.e, t.n - g.pos.n);
      if (g.mode === Mode.Air) this.step({ land: on, back: flat < 3, forward: !on && flat > 3 });
      else this.step();
    }
    return g.mode === Mode.Ground;
  }
}

function flight(epoch?: number): { m: FreeFlight; road: RoadTraffic; p: MoverPilot } {
  const w = realTown();
  const road = addRoadTraffic(w);
  if (epoch !== undefined) addRiverTraffic(w, epoch);
  const m = new FreeFlight(w).init();
  m.start();
  return { m, road, p: new MoverPilot(m) };
}

const inPlay = (v: Mover) => v.pose.e > -900 && v.pose.e < 500 && v.pose.n > -500 && v.pose.n < 1200;

describe('movers, flown', () => {
  it('down onto a moving bus’s roof, and a ride of 50 m on it', () => {
    const { m, road, p } = flight();
    const g = m.gull;
    const bus = road.about.find((v) => v.kind === 'bus' && inPlay(v));
    expect(bus, 'a bus in play').toBeDefined();
    const roof = (): V3 => ({ e: bus!.pose.e, n: bus!.pose.n, h: bus!.topAt(bus!.pose.e, bus!.pose.n) });
    expect(p.takeOff()).toBe(true);
    // Where her roof will be in a moment: a player leads a moving target.
    const lead = (): V3 => {
      const r = roof();
      return { e: r.e + bus!.vel.e * 0.25, n: r.n + bus!.vel.n * 0.25, h: r.h };
    };
    expect(p.settleAt(lead, 90), 'down on her roof').toBe(true);
    for (let i = 0; i < 60 && g.riding !== bus!.platform; i++) p.step();
    expect(g.riding).toBe(bus!.platform);
    // Feet on her roof as drawn.
    expect(Math.abs(g.pos.h - 0.3 - roof().h)).toBeLessThan(0.15);
    // Ride her 50 m (along her way), standing.
    const from = { e: bus!.pose.e, n: bus!.pose.n };
    let rode = 0;
    for (let i = 0; i < 90 * 60 && rode < 50; i++) {
      const was = { e: bus!.pose.e, n: bus!.pose.n };
      p.step();
      if (g.riding === bus!.platform) rode += Math.hypot(bus!.pose.e - was.e, bus!.pose.n - was.n);
      else break;
    }
    expect(rode, `rode from (${from.e.toFixed(0)}, ${from.n.toFixed(0)})`).toBeGreaterThanOrEqual(50);
    expect(g.mode).toBe(Mode.Ground);
  });

  it('walked out into the road ahead of a car: she stops short, sounds her horn, and goes on when it has gone', () => {
    const { m, road, p } = flight();
    const g = m.gull;
    const horns: number[] = [];
    const step = (c: Partial<GullControls> = {}) => {
      p.step(c);
      for (const e of m.takeEvents()) if (e.type === 'sfx' && e.name === 'car_horn') horns.push(p.t);
    };
    // Over the South Embankment, then the first car that will come along a long stretch of road.
    expect(p.takeOff()).toBe(true);
    expect(p.flyTo({ e: -300, n: 150, h: 20 }, 25, 60)).toBe(true);
    const from = (v: Mover) => Math.hypot(v.pose.e - g.pos.e, v.pose.n - g.pos.n);
    let car: Mover | undefined;
    p.hold(120, {}, () => {
      p.circle();
      car = road.about.find((v) => v.kind === 'car' && from(v) < 150 && road.laneAhead(v, 0).left > 150);
      return !!car;
    });
    expect(car, 'a car on a long road').toBeDefined();
    // Down at the roadside 110 m ahead of her (3 m to her right of her lane), then into her lane on foot.
    const lane = road.laneAhead(car!, 110);
    const q = car!.pose;
    const kerb: V3 = { e: lane.e + Math.cos(q.heading) * 3, n: lane.n - Math.sin(q.heading) * 3, h: lane.h };
    expect(p.settleAt(() => kerb, 30), 'down at the roadside').toBe(true);
    let walked = false;
    for (let i = 0; i < 6 * 60 && !walked; i++) {
      const want = Math.atan2(lane.e - g.pos.e, lane.n - g.pos.n);
      p.look(want, -0.2);
      step({ forward: true });
      walked = Math.hypot(lane.e - g.pos.e, lane.n - g.pos.n) < 0.5;
    }
    expect(walked, 'in her lane').toBe(true);
    // Stand there: whatever comes along this lane stops short of the gull, and after a while sounds the horn.
    let stopped: Mover | undefined;
    let closest = Infinity;
    for (let i = 0; i < 90 * 60; i++) {
      step();
      stopped ??= road.about.find((v) => road.waiting(v).forGull && road.waiting(v).speed < 0.05);
      for (const v of road.about) {
        // From the gull's middle to her outline (in plan).
        const k = v.data as { halfLen: number; halfWid: number };
        const de = g.pos.e - v.pose.e;
        const dn = g.pos.n - v.pose.n;
        const along = Math.abs(de * Math.sin(v.pose.heading) + dn * Math.cos(v.pose.heading)) - k.halfLen;
        const across = Math.abs(de * Math.cos(v.pose.heading) - dn * Math.sin(v.pose.heading)) - k.halfWid;
        const d = Math.hypot(Math.max(0, along), Math.max(0, across));
        if (d < closest) closest = d;
      }
      if (stopped && horns.length && road.waiting(stopped).waited > 3) break;
    }
    expect(g.mode).toBe(Mode.Ground);
    expect(stopped, 'a vehicle stopped for the gull').toBeDefined();
    car = stopped!;
    expect(road.waiting(car).forGull).toBe(true);
    expect(road.waiting(car).speed).toBeLessThan(0.05);
    expect(horns.length).toBeGreaterThanOrEqual(1);
    // Nothing came within half a metre of the gull (its outline to the gull's body); the one that stopped, a metre.
    expect(closest - 0.3).toBeGreaterThan(0.5);
    // Off, and she goes on.
    expect(p.takeOff()).toBe(true);
    p.hold(3, { flap: true });
    expect(road.waiting(car!).speed).toBeGreaterThan(1);
  });

  it('down onto the Lower Ferry at her slip, and across the river on her', () => {
    // A minute and a half before she leaves the Dartmouth slip (File 1's afternoon).
    const f = realTownData().features;
    const t0 = Date.parse(FILE_START.m1!);
    let leaves: number | undefined;
    let was = '';
    for (let s = 0; s < 3600 && leaves === undefined; s++) {
      const v = ferryStates(f.ferries, t0 + s * 1000, f.piers).find((x) => x.id === 'Dartmouth Lower Ferry#0')!;
      // Leaving the Dartmouth side (west of the river's middle).
      if (was === 'berthed' && v.phase !== 'berthed' && v.e < -150) leaves = t0 + s * 1000;
      was = v.phase;
    }
    expect(leaves).toBeDefined();
    const { m, p } = flight(leaves! - 90_000);
    const g = m.gull;
    const river = m.world.movers.driver<import('../../src/gull/game/riverTraffic').RiverMovers>('river')!;
    const float = river.hull('Dartmouth Lower Ferry#0')!.body;
    // Her deck, a little aft of her middle (clear of her ramps).
    const deck = (): V3 => {
      const c = Math.cos(float.pose.heading);
      const sn = Math.sin(float.pose.heading);
      const e = float.pose.e - sn * 3 + c * 1;
      const n = float.pose.n - c * 3 - sn * 1;
      return { e, n, h: float.topAt(e, n) };
    };
    expect(p.takeOff()).toBe(true);
    expect(p.settleAt(deck, 80), 'down on her deck').toBe(true);
    for (let i = 0; i < 60 && g.riding !== float.platform; i++) p.step();
    expect(g.riding).toBe(float.platform);
    // Stand on her while she crosses: from the Dartmouth side to the Kingswear side.
    const start = { e: g.pos.e, n: g.pos.n };
    for (let i = 0; i < 8 * 60 * 60 && !(float.pose.e > -60 && float.vel.e === 0 && float.vel.n === 0); i++) {
      p.step();
      if (g.riding !== float.platform) break;
    }
    expect(g.riding).toBe(float.platform);
    expect(g.mode).toBe(Mode.Ground);
    expect(g.pos.e - start.e, 'carried east across the river').toBeGreaterThan(180);
    expect(g.pos.h).toBeGreaterThan(m.world.waterLevel);
  });
});
