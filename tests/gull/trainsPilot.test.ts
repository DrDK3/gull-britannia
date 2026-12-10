/**
 * Round "trains", flown: with the player's inputs only (tests/gull/pilot.ts, no teleports) in free flight on the real
 * town, down onto a coach of the through train standing at Kingswear and a ride of 50 m on it when it leaves; and the road's
 * traffic held at Britannia Crossing's gates.
 */
import { describe, expect, it } from 'vitest';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, type GullControls } from '../../src/gull/game/gull';
import type { Mover } from '../../src/gull/game/movers';
import type { V3 } from '../../src/gull/game/world';
import { Trains } from '../../src/gull/game/trains';
import { addRoadTraffic } from './moverPlans';
import { Pilot } from './pilot';
import { realTown } from './realtown';
import { realTrainsInput } from './trainPlans';

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** The bus pilot of tests/gull/moversPilot.test.ts: follows a moving spot and comes down on it with the landing assist. */
class TrainPilot extends Pilot {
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

  settleAt(spot: () => V3, seconds = 40): boolean {
    const g = this.g;
    if (!this.chase(spot, 4, 4, seconds)) return false;
    for (let i = 0; i < 15 * 60; i++) {
      if (g.mode === Mode.Ground) return true;
      const t = spot();
      this.lookAt(t, false);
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

describe('trains, flown', () => {
  it('down onto a coach of the through train at the platform, and a ride of 50 m on it when it leaves', () => {
    const w = realTown();
    const tr = new Trains(realTrainsInput());
    // A morning whose through train has just come in: it stands while its engine runs round, five minutes and more.
    // (The unit stands under the station's overall roof; the through train's coaches reach out beyond it.)
    let seed = 1;
    for (; seed < 400; seed++) {
      tr.reset(seed);
      if (tr.leg === 'stand' && tr.through) break;
    }
    expect(tr.leg).toBe('stand');
    w.movers.add(tr);
    const m = new FreeFlight(w).init();
    m.start();
    const g = m.gull;
    const p = new TrainPilot(m);
    // The fifth vehicle's roof, a coach out in the open.
    const coach = tr.rake!.cars[4]!.mover;
    const car = (): Mover => coach;
    const roof = (): V3 => ({ e: car().pose.e, n: car().pose.n, h: car().topAt(car().pose.e, car().pose.n) });
    expect(p.takeOff()).toBe(true);
    expect(p.settleAt(roof, 120), 'down on the roof').toBe(true);
    for (let i = 0; i < 60 && g.riding !== car().platform; i++) p.step();
    expect(g.riding, `riding (leg ${tr.leg}) gull ${g.pos.e.toFixed(1)},${g.pos.n.toFixed(1)},${g.pos.h.toFixed(1)} roof ${roof().e.toFixed(1)},${roof().n.toFixed(1)},${roof().h.toFixed(1)} active ${car().active}`).toBe(car().platform);
    expect(Math.abs(g.pos.h - 0.3 - roof().h)).toBeLessThan(0.2);
    // Wait for the guard, then ride.
    const from = { e: car().pose.e, n: car().pose.n };
    let rode = 0;
    for (let i = 0; i < 10 * 60 * 60 && rode < 50; i++) {
      const was = { e: car().pose.e, n: car().pose.n };
      p.step();
      if (g.riding === car().platform) rode += Math.hypot(car().pose.e - was.e, car().pose.n - was.n);
      else break;
    }
    expect(rode, `rode from (${from.e.toFixed(0)}, ${from.n.toFixed(0)}), leg ${tr.leg}`).toBeGreaterThanOrEqual(50);
    expect(g.mode).toBe(Mode.Ground);
    // Riding on, hands off, to the edge of the file and past it: she is left at the edge, never carried into the
    // tunnel or the hill.
    const b = w.bounds;
    for (let i = 0; i < 5 * 60 * 60; i++) {
      p.step();
      expect(Number.isFinite(g.pos.h)).toBe(true);
    }
    expect(g.pos.n, `left at the edge (${g.pos.e.toFixed(0)}, ${g.pos.n.toFixed(0)}, ${g.pos.h.toFixed(1)}), leg ${tr.leg}`).toBeLessThanOrEqual(b.nMax + 1);
    expect(g.pos.h).toBeGreaterThan(w.footAt(g.pos.e, g.pos.n) - 0.5);
    expect(g.riding).not.toBe(car().platform);
  });

  it('holds the road’s traffic at the crossing’s gates while they are shut', () => {
    const w = realTown();
    const road = addRoadTraffic(w);
    // Bridge Road has no planned traffic at the crossing today: a barrier across a busy lane in the town stands in.
    const m = new FreeFlight(w).init();
    m.start();
    const p = new Pilot(m);
    for (let i = 0; i < 120; i++) p.step();
    const car = road.about.find((v) => Math.hypot(v.vel.e, v.vel.n) > 4 && v.pose.n > -500 && v.pose.n < 1200 && v.pose.e > -900 && v.pose.e < 500);
    expect(car).toBeDefined();
    const sp = Math.hypot(car!.vel.e, car!.vel.n);
    const at = { e: car!.pose.e + (car!.vel.e / sp) * 30, n: car!.pose.n + (car!.vel.n / sp) * 30 };
    let shut = true;
    road.barriers.push({ ...at, r: 4, shut: () => shut });
    let least = Infinity;
    for (let i = 0; i < 20 * 60; i++) {
      p.step();
      least = Math.min(least, Math.hypot(car!.pose.e - at.e, car!.pose.n - at.n));
    }
    expect(Math.hypot(car!.vel.e, car!.vel.n), 'stopped at the gates').toBeLessThan(0.2);
    expect(least, 'short of them (m from the middle)').toBeGreaterThan(4);
    // Open: it goes on.
    shut = false;
    const before = { ...car!.pose };
    for (let i = 0; i < 10 * 60; i++) p.step();
    expect(Math.hypot(car!.pose.e - before.e, car!.pose.n - before.n), 'on its way').toBeGreaterThan(10);
  });
});
