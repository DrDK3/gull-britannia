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
  /**
   * Board a train and ride it, hands off, to the end of the ride: she is put off before the edge of the file into
   * clear air, turned for home, with Mother's word, never carried out of the file, into the tunnel or the hill.
   */
  function rideToTheEnd(board: (tr: Trains) => boolean, which: (tr: Trains) => Mover, lead: number): void {
    const w = realTown();
    const tr = new Trains(realTrainsInput());
    let seed = 1;
    for (; seed < 400 && !board(tr); seed++) tr.reset(seed);
    expect(board(tr), 'a morning to board').toBe(true);
    w.movers.add(tr);
    const m = new FreeFlight(w).init();
    m.start();
    const heard: string[] = [];
    const say = m.say.bind(m);
    m.say = (speaker, text, dur, priority) => {
      heard.push(text);
      say(speaker, text, dur, priority);
    };
    const g = m.gull;
    const p = new TrainPilot(m);
    const car = which(tr);
    const roof = (): V3 => ({ e: car.pose.e + car.vel.e * lead, n: car.pose.n + car.vel.n * lead, h: car.topAt(car.pose.e, car.pose.n) });
    expect(p.takeOff()).toBe(true);
    expect(p.settleAt(roof, 120), 'down on the roof').toBe(true);
    for (let i = 0; i < 60 && g.riding !== car.platform; i++) p.step();
    expect(g.riding, `riding (leg ${tr.leg}) at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)}`).toBe(car.platform);
    // Hands off, to the end of the ride.
    // (O-21) The file's edge is the play area's, which is more than one box: north of the Higher Ferry the line runs on
    // by Noss inside it, and the ride with it.
    const inside = () => w.edgeRoom(g.pos.e, g.pos.n);
    // (On any of its vehicles: passing under the footbridge she may be held back onto the next one.)
    const onTrain = () => g.mode === Mode.Ground && g.riding?.mover?.tag === 'train';
    // (And over a coupling, between two vehicles, for a moment on neither.)
    // Over the footbridge she hops up and over it; a player comes down on the train again (a car near her).
    let rode = 0;
    let hops = 0;
    const offs: string[] = [];
    for (;;) {
      let off = 0;
      for (let i = 0; i < 15 * 60 * 60 && off < 30; i++) {
        const was = { e: g.pos.e, n: g.pos.n };
        p.step();
        rode += Math.hypot(g.pos.e - was.e, g.pos.n - was.n);
        off = onTrain() ? 0 : off + 1;
      }
      offs.push(`${g.pos.e.toFixed(0)},${g.pos.n.toFixed(0)},${g.pos.h.toFixed(1)} top ${w.cellTop(g.pos.e, g.pos.n).toFixed(1)}`);
      if (heard.some((t) => t.startsWith('That train is going to Paignton')) || hops >= 3) break;
      hops++;
      const near = tr.cars.slice().sort((x, y) => Math.hypot(x.pose.e - g.pos.e, x.pose.n - g.pos.n) - Math.hypot(y.pose.e - g.pos.e, y.pose.n - g.pos.n))[0]!;
      const spot = (): V3 => ({ e: near.pose.e + near.vel.e * 0.25, n: near.pose.n + near.vel.n * 0.25, h: near.topAt(near.pose.e, near.pose.n) });
      expect(p.settleAt(spot, 60), `down on the train again (hop ${hops}) from ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)}`).toBe(true);
      for (let i = 0; i < 60 && !onTrain(); i++) p.step();
      expect(onTrain(), `on the train again (hop ${hops})`).toBe(true);
    }
    expect(rode, `offs ${offs.join(' | ')}; rode (m), leg ${tr.leg}, off at ${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)} mode ${g.mode} car top ${car.topAt(car.pose.e, car.pose.n).toFixed(1)} heard ${heard.join(' / ')}`).toBeGreaterThan(200);
    expect(g.mode, 'put off into the air').toBe(Mode.Air);
    expect(inside(), 'inside the file (m from its edge)').toBeGreaterThan(20);
    expect(heard, offs.join(' | ')).toContain('That train is going to Paignton, Scrumpy. You are not.');
    expect(heard.filter((t) => t.startsWith('That’s outside the operational area'))).toEqual([]);
    // And on, hands off: she flies (or comes down) inside the file, clear of the ground, never back on the train.
    for (let k = 0; k < 20 * 60; k++) {
      p.step();
      expect(Number.isFinite(g.pos.h)).toBe(true);
    }
    expect(inside()).toBeGreaterThan(-1);
    expect(g.pos.h).toBeGreaterThan(w.footAt(g.pos.e, g.pos.n) - 0.5);
    expect(onTrain()).toBe(false);
  }

  it('down onto a coach of the through train at the platform, and a ride on it to the edge of the file', () => {
    // A morning whose through train has just come in: it stands while its engine runs round, five minutes and more.
    // (The unit stands under the station's overall roof; the through train's coaches reach out beyond it.)
    let coach: Mover | undefined;
    rideToTheEnd(
      (tr) => {
        const ok = tr.leg === 'stand' && tr.through;
        if (ok) coach = tr.rake!.cars[4]!.mover;
        return ok;
      },
      () => coach!,
      0,
    );
  });

  it('down onto the unit as it leaves the platform, and on out to the edge of the file', () => {
    let trailer: Mover | undefined;
    rideToTheEnd(
      (tr) => {
        // On its way out, its trailer clear of the station's overall roof (which a gull on the roof would meet).
        if (tr.leg === 'stand' && !tr.through) {
          for (let i = 0; i < 400 * 60 && !((tr.leg as string) === 'out' && tr.rake!.head > 120); i++) tr.step(1 / 60, { t: i / 60, waterLevel: 0, emit: () => undefined });
        }
        const ok = tr.leg === 'out' && !tr.through && tr.rake!.head > 120 && tr.rake!.head < 140;
        if (ok) trailer = tr.rake!.cars[1]!.mover;
        return ok;
      },
      () => trailer!,
      0.25,
    );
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
