/**
 * Enclosed spaces (enclosure.ts, and what world.ts and gull.ts do for them): a hull lying in open water with its deck
 * below the waterline, two compartments with a door between them, a pipe overhead, and a hatch in the roof.
 */
import { describe, expect, it } from 'vitest';
import { Frame, buildEnclosure, type EnclosurePlan } from '../../src/gull/game/enclosure';
import { Gull, Mode, NO_CONTROLS, RADIUS, type GullControls, type GullHost } from '../../src/gull/game/gull';
import { World, v3, type V3 } from '../../src/gull/game/world';

const DT = 1 / 60;
const FLOOR = -0.8;
const CEIL = FLOOR + 2.6;
const ROOF = FLOOR + 2.9;

function water(): World {
  const n = 120;
  const h = new Float32Array(n * n).fill(-6);
  const w = new World({ grids: [{ e0: -60, n0: -60, cell: 1, nx: n, ny: n, h }], waterLevel: 0 });
  w.setWind({ speed: 9, fromDeg: 270, gust: 0 });
  return w;
}

/** Bow to the north, along +n: a 0..10 aft, 10..20 forward; a hatch in the forward roof. */
const FRAME = new Frame(0, 0, 0);
const PLAN: EnclosurePlan = {
  frame: FRAME,
  compartments: [
    { id: 'aft', name: 'aft', a0: 0, a1: 10 },
    { id: 'fwd', name: 'forward', a0: 10, a1: 20 },
  ],
  halfWidth: 1.6,
  wall: 0.15,
  bottom: FLOOR - 1,
  floor: FLOOR,
  ceiling: CEIL,
  roof: ROOF,
  hatches: [{ a0: 15, a1: 17, c0: -0.8, c1: 0.8 }],
  door: { c0: -0.45, c1: 0.45, sill: 0.3, lintel: 1.55 },
  gaps: [{ c0: -1.25, c1: -0.5, from: 1.75 }],
};

const host: GullHost = {
  findPerch: () => undefined,
  perchAt: () => undefined,
  spawnPoop: () => undefined,
  onLanded: () => undefined,
  onPerched: () => undefined,
  onTookOff: () => undefined,
  onTumbled: () => undefined,
  onPayloadEmpty: () => undefined,
  onOutOfBounds: () => undefined,
};

function boat(extra: (w: World) => void = () => undefined): World {
  const w = water();
  const enc = buildEnclosure(PLAN);
  for (const s of enc.solids) w.addSolid(s);
  for (const r of enc.rooms) w.addRoom(r);
  extra(w);
  return w;
}

function standAt(w: World, a: number, c: number, yaw = 0): Gull {
  const g = new Gull();
  const p = FRAME.at(a, c);
  g.spawn(v3(p.e, p.n, FLOOR + RADIUS + 0.02), yaw);
  for (let i = 0; i < 30; i++) g.step(DT, NO_CONTROLS, w, host);
  return g;
}

function hold(g: Gull, w: World, seconds: number, c: Partial<GullControls>): void {
  for (let i = 0; i < seconds * 60; i++) g.step(DT, { ...NO_CONTROLS, ...c }, w, host);
}

const local = (p: V3) => FRAME.local(p);

describe('enclosed spaces', () => {
  it('a frame turns along-and-across into the town and back', () => {
    const f = new Frame(-222, 1169.5, Math.PI);
    const p = f.at(10, 2);
    // Bow south: ten metres along is ten metres south; two to starboard (the right of south) is two west.
    expect(p.e).toBeCloseTo(-224, 6);
    expect(p.n).toBeCloseTo(1159.5, 6);
    const q = f.local(p);
    expect(q.a).toBeCloseTo(10, 6);
    expect(q.c).toBeCloseTo(2, 6);
    expect(f.heading(1, 0)).toBeCloseTo(Math.PI, 6);
  });

  it('inside a room the air is still and it is dry, though the floor is under the waterline', () => {
    const w = boat();
    const p = FRAME.at(5, 0);
    expect(w.roomAt(p.e, p.n, FLOOR + 1)?.id).toBe('aft');
    expect(w.wind(p.e, p.n, FLOOR + 1)).toEqual({ e: 0, n: 0, h: 0 });
    expect(Math.hypot(w.wind(p.e + 10, p.n, 1).e, w.wind(p.e + 10, p.n, 1).n)).toBeGreaterThan(3);
    const g = standAt(w, 5, 0);
    expect(g.mode).toBe(Mode.Ground);
    expect(g.pos.h - RADIUS).toBeCloseTo(FLOOR, 1);
    // Outside the hull at the same height, the river.
    expect(w.supportUnder(v3(p.e + 10, p.n, 0.3), RADIUS).water).toBe(true);
  });

  it('a gull walks through the door, but not through the bulkhead beside it', () => {
    const w = boat();
    const g = standAt(w, 7, 0);
    hold(g, w, 3, { forward: true });
    expect(local(g.pos).a).toBeGreaterThan(11);
    const h = standAt(w, 7, 1.1);
    hold(h, w, 3, { forward: true });
    expect(local(h.pos).a).toBeLessThan(10);
  });

  it('under the deckhead {flap} is a hop, which lands on a ledge ahead; under the hatch it is a take-off', () => {
    const w = boat((x) => x.addSolid(FRAME.box(4, 6, -1.6, -0.2, FLOOR, FLOOR + 1.2)));
    const g = standAt(w, 3.3, -0.9);
    expect(g.roofed(w)).toBe(true);
    g.step(DT, { ...NO_CONTROLS, flap: true, forward: true }, w, host);
    expect(g.mode).toBe(Mode.Ground);
    expect(g.hopping).toBe(true);
    for (let i = 0; i < 120 && g.hopping; i++) g.step(DT, { ...NO_CONTROLS, forward: true }, w, host);
    hold(g, w, 0.3, {});
    expect(g.hopping).toBe(false);
    expect(g.pos.h - RADIUS).toBeCloseTo(FLOOR + 1.2, 1);
    // The deckhead stops it: nothing rises through the roof.
    let top = -Infinity;
    const k = standAt(w, 8, 0);
    k.step(DT, { ...NO_CONTROLS, flap: true }, w, host);
    for (let i = 0; i < 90; i++) {
      k.step(DT, NO_CONTROLS, w, host);
      top = Math.max(top, k.pos.h);
    }
    expect(top + RADIUS).toBeLessThanOrEqual(CEIL + 0.01);
    // Under the hatch there is sky overhead: it takes off, and goes up through it.
    const u = standAt(w, 16, 0);
    expect(u.roofed(w)).toBe(false);
    hold(u, w, 2.5, { flap: true });
    expect(u.pos.h).toBeGreaterThan(ROOF);
  });

  it('a sphere that meets a roof from underneath is pushed back down, not out through the wall', () => {
    const w = boat();
    const p = FRAME.at(5, 0);
    const r = w.collideSphere(v3(p.e, p.n, CEIL - 0.1), RADIUS);
    expect(r.pos.h).toBeLessThan(CEIL - RADIUS + 0.01);
    expect(Math.hypot(r.pos.e - p.e, r.pos.n - p.n)).toBeLessThan(0.01);
    expect(r.contacts.some((c) => c.normal.h < -0.9)).toBe(true);
  });

  it('a pipe gap in the bulkhead lets a gull walk along the pipe from one compartment to the next', () => {
    const w = boat((x) => x.addSolid(FRAME.box(0.2, 19.8, -1.2, -0.55, FLOOR + 1.75, FLOOR + 1.9)));
    const g = new Gull();
    const p = FRAME.at(8, -0.875);
    g.spawn(v3(p.e, p.n, FLOOR + 1.9 + RADIUS + 0.02), 0);
    hold(g, w, 2.5, { forward: true });
    expect(local(g.pos).a).toBeGreaterThan(12);
    expect(g.pos.h - RADIUS).toBeCloseTo(FLOOR + 1.9, 1);
  });

  it('on tiptoe the gull walks at under half its pace', () => {
    const w = boat();
    const g = standAt(w, 2, 0);
    hold(g, w, 1, { forward: true, land: true });
    expect(g.tiptoe).toBe(true);
    expect(Math.hypot(g.vel.e, g.vel.n)).toBeLessThan(1.2);
  });
});
