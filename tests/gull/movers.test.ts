/**
 * Round "movers": the framework (src/gull/game/movers.ts) on the stand-in town. A test driver runs a van-sized box
 * up and down the quay (e −10, 2 m ODN) at 6 m/s and turns a boat about a buoy on the river. The poses come from the
 * clock alone; the solids are where the pose says; the gull meets them as walls, stands on them, is carried, turned
 * round, and takes off with their speed; and nobody is pinned.
 */
import { describe, expect, it } from 'vitest';
import { Mode, NO_CONTROLS, RADIUS, type GullControls } from '../../src/gull/game/gull';
import { Mission } from '../../src/gull/game/mission';
import { Mover, type MoverContext, type MoverDriver } from '../../src/gull/game/movers';
import type { Shape } from '../../src/gull/game/scenery';
import { insideSolid2d, v3, type World } from '../../src/gull/game/world';
import { testWorld } from './helpers';

const DT = 1 / 60;
/** A van: 2 m wide, 5 m long (bow at −z), its body from 0.3 to 1.9 m, a cab roof. */
const VAN: Shape = {
  boxes: [
    { x0: -1, x1: 1, z0: -2.5, z1: 2.5, y0: 0.3, y1: 1.6 },
    { x0: -1, x1: 1, z0: -2.5, z1: -0.5, y0: 1.6, y1: 1.9 },
  ],
  posts: [],
};
const QUAY = 2;
const SPEED = 6;

/** Up and down the quay between n −40 and 40 (a pure function of the clock), unless `stopped`. */
class Shuttle implements MoverDriver {
  readonly name = 'shuttle';
  readonly van = new Mover({ id: 'van', kind: 'car', shape: VAN, tag: 'car', sight: true });
  readonly movers = [this.van];
  stopped = false;
  private s = 0;
  constructor(start = 0) {
    this.s = start;
    this.place();
  }
  step(dt: number, _ctx: MoverContext): void {
    if (!this.stopped) this.s += SPEED * dt;
    this.place();
  }
  private place(): void {
    const lap = this.s % 160;
    const north = lap < 80;
    const n = north ? -40 + lap : 40 - (lap - 80);
    this.van.place(-10, n, QUAY, north ? 0 : Math.PI);
  }
}

/** A boat swinging about a buoy at (20, 0): her heading turns at 0.2 rad/s, her middle 5 m from it. */
class Swing implements MoverDriver {
  readonly name = 'swing';
  readonly boat = new Mover({ id: 'boat', kind: 'boat', shape: { boxes: [{ x0: -1.5, x1: 1.5, z0: -4, z1: 4, y0: -0.5, y1: 0.8 }], posts: [] }, tag: 'boat', sight: true });
  readonly movers = [this.boat];
  private a = 0;
  constructor() {
    this.step(0, {} as MoverContext);
  }
  step(dt: number, ctx: MoverContext): void {
    this.a += 0.2 * dt;
    this.boat.place(20 - Math.sin(this.a) * 5, -Math.cos(this.a) * 5, ctx.waterLevel ?? 0.5, this.a);
  }
}

class Quay extends Mission {
  protected setup(): void {
    this.id = 'quay';
    this.spawnGull(v3(-20, 0, QUAY + RADIUS), 0);
  }
}

function mission(w: World = testWorld()): Quay {
  const m = new Quay(w).init();
  m.start();
  return m;
}

function run(m: Mission, seconds: number, c: Partial<GullControls> = {}, until?: () => boolean): void {
  for (let i = 0; i < seconds * 60; i++) {
    m.step(DT, { ...NO_CONTROLS, ...c });
    if (until?.()) return;
  }
}

describe('movers: the framework', () => {
  it('gives the same poses from the same start and clock', () => {
    const a = mission();
    const b = mission();
    const da = new Shuttle(17);
    const db = new Shuttle(17);
    a.world.movers.add(da);
    b.world.movers.add(db);
    run(a, 7.3);
    run(b, 7.3);
    expect(da.van.pose).toEqual(db.van.pose);
    expect(a.world.movers.t).toBeCloseTo(7.3, 6);
  });

  it('puts its solids where its pose says, and the world meets them there', () => {
    const m = mission();
    const d = new Shuttle(30);
    m.world.movers.add(d);
    run(m, 2);
    const p = d.van.pose;
    const near = m.world.sceneryNear(p.e, p.n, 0);
    expect(near.filter((s) => s.mover === d.van)).toHaveLength(2);
    for (const s of d.van.solids()) expect(insideSolid2d(s, p.e, p.n + (p.heading === 0 ? 1 : -1))).toBe(true);
    // Its roof is a floor; the cab's top is higher at the bow.
    const bow = p.heading === 0 ? 1.5 : -1.5;
    expect(m.world.surfaceAt(p.e, p.n + bow).h).toBeCloseTo(QUAY + 1.9, 6);
    expect(m.world.surfaceAt(p.e, p.n - bow).h).toBeCloseTo(QUAY + 1.6, 6);
    // Out of the way, nothing.
    expect(m.world.sceneryNear(p.e + 10, p.n, 0).some((s) => s.mover)).toBe(false);
    // A sight line through it is blocked; over it, clear.
    expect(m.world.lineOfSight(v3(p.e - 8, p.n, QUAY + 1), v3(p.e + 8, p.n, QUAY + 1))).toBe(false);
    expect(m.world.lineOfSight(v3(p.e - 8, p.n, QUAY + 3), v3(p.e + 8, p.n, QUAY + 3))).toBe(true);
  });

  it('stops a gull flown or walked into its side as a wall does', () => {
    const m = mission();
    const d = new Shuttle(40);
    d.stopped = true;
    m.world.movers.add(d);
    run(m, 0.5);
    // Walk east into her side (she lies north–south at e −10, 1 m either side).
    m.gull.yaw = Math.PI / 2;
    run(m, 8, { forward: true });
    expect(m.gull.pos.e).toBeLessThan(-11 - RADIUS + 0.05);
    expect(m.gull.pos.e).toBeGreaterThan(-11 - RADIUS - 0.3);
  });

  it('carries a gull standing on its roof, and it takes off with its speed', () => {
    const m = mission();
    const d = new Shuttle(5);
    m.world.movers.add(d);
    // On the roof, by the stern, as she heads north from n −35.
    const p = d.van.pose;
    // Facing east, across her way, so that the leap itself carries nothing north.
    m.gull.spawn(v3(p.e, p.n - 1.5, QUAY + 1.6 + RADIUS + 0.01), Math.PI / 2);
    run(m, 0.3);
    expect(m.gull.riding).toBe(d.van.platform);
    const rel = () => m.gull.pos.n - d.van.pose.n;
    const before = rel();
    run(m, 5);
    expect(m.gull.mode).toBe(Mode.Ground);
    expect(m.gull.riding).toBe(d.van.platform);
    expect(Math.abs(rel() - before)).toBeLessThan(0.05);
    expect(m.gull.pos.h - RADIUS).toBeCloseTo(QUAY + 1.6, 1);
    // Off: the gull leaves with her speed north as well as its own.
    run(m, 0.5, { flap: true }, () => m.gull.isAirborne());
    expect(m.gull.isAirborne()).toBe(true);
    expect(m.gull.vel.n).toBeGreaterThan(SPEED * 0.8);
    // And keeps it through the leap's first beats (flight2's take-off): it does not stop dead over the road.
    run(m, 0.3);
    expect(m.gull.isAirborne()).toBe(true);
    expect(m.gull.vel.n).toBeGreaterThan(SPEED * 0.5);
  });

  it('turns a gull on a swinging boat round with her', () => {
    const m = mission();
    const d = new Swing();
    m.world.movers.add(d);
    const p = d.boat.pose;
    m.gull.spawn(v3(p.e, p.n, m.world.waterLevel + 0.8 + RADIUS + 0.01), 0);
    run(m, 0.3);
    expect(m.gull.riding).toBe(d.boat.platform);
    const yaw0 = m.gull.yaw;
    const h0 = d.boat.pose.heading;
    run(m, 4);
    expect(m.gull.riding).toBe(d.boat.platform);
    // Still on her middle, and turned as far as she has.
    expect(Math.hypot(m.gull.pos.e - d.boat.pose.e, m.gull.pos.n - d.boat.pose.n)).toBeLessThan(0.1);
    expect(m.gull.yaw - yaw0).toBeCloseTo(d.boat.pose.heading - h0, 2);
  });

  it('never pins a gull: one caught against a wall is put up into the air above it', () => {
    const m = mission();
    const d = new Shuttle(20);
    m.world.movers.add(d);
    // Standing in her path, hard against a post she will come on to.
    const n = d.van.pose.n + 6;
    m.world.addSolid({ kind: 'box', e: -10, n: n + RADIUS + 0.4, yaw: 0, hx: 3, hy: 0.4, h0: 0, h1: 6, tag: 'wall' });
    m.gull.spawn(v3(-10, n, QUAY + RADIUS), Math.PI);
    let inside = 0;
    for (let i = 0; i < 120; i++) {
      run(m, DT);
      if (m.world.movers.caught(m.gull.pos, RADIUS)) inside++;
      if (d.van.pose.n > n) d.stopped = true;
    }
    expect(inside).toBe(0);
    expect(m.gull.pos.h).toBeGreaterThan(QUAY + 1.6);
  });

  it('draws between the step before and now', () => {
    const m = mission();
    const d = new Shuttle(5);
    m.world.movers.add(d);
    run(m, 1);
    const half = d.van.drawn(0.5);
    expect(half.n).toBeCloseTo((d.van.prev.n + d.van.pose.n) / 2, 9);
    expect(d.van.pose.n - d.van.prev.n).toBeCloseTo(SPEED * DT, 6);
  });

  it('leaves out a mover whose group a file draws itself', () => {
    const m = mission();
    const v = new Mover({ id: 'x', kind: 'ferry', shape: VAN, tag: 'vessel', sight: true, group: 'Higher Ferry' });
    m.world.movers.add({ name: 'one', movers: [v], step: () => v.place(-10, 0, QUAY, 0) });
    run(m, 0.1);
    expect(m.world.sceneryNear(-10, 0, 0).some((s) => s.mover === v)).toBe(true);
    m.hiddenVessels = ['Higher Ferry'];
    expect(m.world.sceneryNear(-10, 0, 0).some((s) => s.mover === v)).toBe(false);
    m.hiddenVessels = [];
    expect(m.world.sceneryNear(-10, 0, 0).some((s) => s.mover === v)).toBe(true);
  });
});
