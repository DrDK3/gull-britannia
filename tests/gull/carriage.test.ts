/**
 * Inside the train (the owner, 14 December 2026: "It should also be able to access the interior of the train. If it
 * leaves with the gull oil board, it should lead to an end game and the need for the player to start again", read as:
 * with the gull on board).
 *
 * A passenger vehicle is hollow by its plan (src/gull/game/carriage.ts): a floor, walls with a doorway at every door,
 * ends, a roof, seats. Its doors are two more movers, solid while shut; the platform side's open for a call at
 * Kingswear (src/gull/game/trains.ts). Held here: the plan (room for a gull, doorways clear, leaves that fill them);
 * on the real town, that the doorways which open are the platform's; that a gull walks in off the platform, is told,
 * and walks out again; and that one still inside when the guard shuts the doors is carried off, which loses the file.
 */
import { describe, expect, it } from 'vitest';
import { CAR, CARS, aboard, carSeats, carShape, doorShape, inCar, isCar, type CarKind } from '../../src/gull/game/carriage';
import { STOCK, TIMES, Trains } from '../../src/gull/game/trains';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import type { Mover } from '../../src/gull/game/movers';
import { COMMON_REMARKS } from '../../src/gull/game/story';
import { v3, wrapAngle, type V3 } from '../../src/gull/game/world';
import { realTown } from './realtown';
import { realTrainsInput } from './trainPlans';
import { Pilot } from './pilot';

const KINDS = Object.keys(CARS) as CarKind[];
const R = 0.3;

/** Whether a sphere of the gull's size at (x, y, zn) in a vehicle's frame touches any box of a shape. */
function touches(kind: CarKind, boxes: readonly { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }[], x: number, y: number, zn: number, r = R): boolean {
  const z = zn - CARS[kind].len / 2;
  return boxes.some((b) => {
    const dx = Math.max(b.x0 - x, 0, x - b.x1);
    const dy = Math.max(b.y0 - y, 0, y - b.y1);
    const dz = Math.max(b.z0 - z, 0, z - b.z1);
    return dx * dx + dy * dy + dz * dz < r * r - 1e-9;
  });
}

describe('a carriage: the plan', () => {
  it('is each passenger kind, the length of its stock, and not the engine or the van', () => {
    expect(KINDS.sort()).toEqual(['coach-bg', 'coach-maroon', 'dmu-motor', 'dmu-trailer']);
    for (const k of KINDS) expect(CARS[k].len).toBe(STOCK[k].len);
    expect(isCar('loco')).toBe(false);
    expect(isCar('van')).toBe(false);
  });

  it.each(KINDS)('%s: a body 2.82 m wide and 3.8 m high with nothing outside it', (kind) => {
    const s = carShape(kind);
    const L = CARS[kind].len;
    expect(Math.min(...s.boxes.map((b) => b.x0))).toBeCloseTo(-CAR.width / 2, 6);
    expect(Math.max(...s.boxes.map((b) => b.x1))).toBeCloseTo(CAR.width / 2, 6);
    expect(Math.max(...s.boxes.map((b) => b.y1))).toBeCloseTo(CAR.roof, 6);
    expect(Math.min(...s.boxes.map((b) => b.y0))).toBe(0);
    expect(Math.min(...s.boxes.map((b) => b.z0))).toBeCloseTo(-L / 2, 6);
    expect(Math.max(...s.boxes.map((b) => b.z1))).toBeCloseTo(L / 2, 6);
    for (const b of s.boxes) {
      expect(b.x1).toBeGreaterThan(b.x0);
      expect(b.y1).toBeGreaterThan(b.y0);
      expect(b.z1).toBeGreaterThan(b.z0);
    }
  });

  it.each(KINDS)('%s: a gull has the gangway from end to end, on its feet and on the wing under the ceiling', (kind) => {
    const s = carShape(kind);
    const p = CARS[kind];
    for (let zn = p.from + R + 0.02; zn <= p.to - R - 0.02; zn += 0.1) {
      for (const y of [CAR.floor + R + 0.01, 2.2, CAR.ceiling - R - 0.12]) expect(touches(kind, s.boxes, 0, y, zn), `zn ${zn.toFixed(2)}, y ${y}`).toBe(false);
    }
    // And the floor is under it all the way, the roof over it.
    for (let zn = p.from + 0.1; zn <= p.to - 0.1; zn += 0.25) {
      expect(touches(kind, s.boxes, 0, CAR.floor - 0.05, zn, 0.01), `floor at ${zn.toFixed(2)}`).toBe(true);
      expect(touches(kind, s.boxes, 0, CAR.ceiling + 0.05, zn, 0.01), `roof at ${zn.toFixed(2)}`).toBe(true);
    }
  });

  it.each(KINDS)('%s: every doorway is clear from the platform to the gangway, and a wall stands between them', (kind) => {
    const s = carShape(kind);
    const p = CARS[kind];
    const hw = CAR.width / 2;
    expect(p.doors.length).toBeGreaterThanOrEqual(3);
    for (const side of [-1, 1] as const) {
      for (const d of p.doors) {
        // Through the doorway at a gull's height, from outside the body to the gangway.
        for (let x = hw + 0.5; x >= 0; x -= 0.1) expect(touches(kind, s.boxes, side * x, CAR.floor + R + 0.02, d), `door ${d}, x ${(side * x).toFixed(1)}`).toBe(false);
        // Its head is the wall again.
        expect(touches(kind, s.boxes, side * (hw - CAR.wall / 2), CAR.doorHead + 0.1, d, 0.01)).toBe(true);
      }
      // Between two doorways, and before the first, the side is wall.
      const mids = [(p.from + p.doors[0]! - CAR.door / 2) / 2, ...p.doors.slice(1).map((d, i) => (d + p.doors[i]!) / 2)];
      for (const zn of mids) expect(touches(kind, s.boxes, side * (hw - CAR.wall / 2), 2.0, zn, 0.01), `wall at ${zn.toFixed(2)}`).toBe(true);
    }
  });

  it.each(KINDS)('%s: the leaves fill the doorways of their own side and nothing else', (kind) => {
    const p = CARS[kind];
    const hw = CAR.width / 2;
    for (const side of [-1, 1] as const) {
      const leaves = doorShape(kind, side);
      expect(leaves.boxes.length).toBe(p.doors.length);
      for (const d of p.doors) {
        expect(touches(kind, leaves.boxes, side * (hw - CAR.wall / 2), 2.0, d, 0.01)).toBe(true);
        expect(touches(kind, leaves.boxes, -side * (hw - CAR.wall / 2), 2.0, d, 0.01)).toBe(false);
        // Shut, there is no way through at any height a gull has.
        for (const y of [CAR.floor + R, 2.0, CAR.doorHead - R]) expect(touches(kind, leaves.boxes, side * (hw - CAR.wall / 2), y, d)).toBe(true);
      }
      // A leaf and the body do not overlap: the doorway is the leaf's.
      const body = carShape(kind);
      for (const l of leaves.boxes) {
        for (const b of body.boxes) {
          const over = Math.min(l.x1, b.x1) - Math.max(l.x0, b.x0) > 1e-6 && Math.min(l.y1, b.y1) - Math.max(l.y0, b.y0) > 1e-6 && Math.min(l.z1, b.z1) - Math.max(l.z0, b.z0) > 1e-6;
          expect(over).toBe(false);
        }
      }
    }
  });

  it.each(KINDS)('%s: has seats in its bays, clear of the gangway and of every doorway', (kind) => {
    const seats = carSeats(kind);
    const p = CARS[kind];
    expect(seats.length).toBeGreaterThanOrEqual(8);
    for (const q of seats) {
      expect(Math.min(Math.abs(q.x0), Math.abs(q.x1))).toBeGreaterThanOrEqual(CAR.aisle / 2 - 1e-9);
      expect(q.deep).toBeGreaterThan(0.2);
      const z0 = q.zn - CAR.backThick / 2 - q.deep;
      const z1 = q.zn + CAR.backThick / 2 + q.deep;
      expect(z0).toBeGreaterThanOrEqual(p.from - 1e-9);
      expect(z1).toBeLessThanOrEqual(p.to + 1e-9);
      for (const d of p.doors) expect(z1 <= d - CAR.door / 2 || z0 >= d + CAR.door / 2, `seat at ${q.zn.toFixed(2)} and the door at ${d}`).toBe(true);
    }
  });

  it('knows who is aboard: on the floor or in the air inside, not on the roof, under the floor, outside or in the cab', () => {
    const pose = { e: 100, n: 200, h: 5, heading: 0.7 };
    const at = (kind: CarKind, x: number, y: number, zn: number) => {
      const z = zn - CARS[kind].len / 2;
      const c = Math.cos(pose.heading);
      const s = Math.sin(pose.heading);
      return { e: pose.e + x * c - z * s, n: pose.n - (x * s + z * c), h: pose.h + y };
    };
    for (const kind of KINDS) {
      const p = CARS[kind];
      const mid = (p.from + p.to) / 2;
      const q = inCar(kind, pose, at(kind, 0.4, 2, mid + 1));
      expect(q.x).toBeCloseTo(0.4, 6);
      expect(q.y).toBeCloseTo(2, 6);
      expect(q.zn).toBeCloseTo(mid + 1, 6);
      expect(aboard(kind, pose, at(kind, 0, CAR.floor + R, mid))).toBe(true);
      expect(aboard(kind, pose, at(kind, 1.0, 3.0, p.to - 0.5))).toBe(true);
      expect(aboard(kind, pose, at(kind, 0, CAR.roof + R, mid))).toBe(false);
      expect(aboard(kind, pose, at(kind, 0, 0.5, mid))).toBe(false);
      expect(aboard(kind, pose, at(kind, CAR.width / 2 + 0.4, 2, mid))).toBe(false);
      expect(aboard(kind, pose, at(kind, 0, 2, p.from - 0.5))).toBe(false);
    }
  });
});

/** A morning with the unit standing at the platform, its doors just open: the trains, stepped on their own to it. */
function unitAtThePlatform(): Trains {
  const tr = new Trains(realTrainsInput());
  for (let seed = 1; seed < 60; seed++) {
    tr.reset(seed);
    if (tr.through) continue;
    for (let i = 0; i < 12 * 60 * 60 && !(tr.leg === 'stand' && tr.doorsOpen); i++) tr.step(1 / 60, { t: i / 60, waterLevel: 0, emit: () => undefined });
    if (tr.leg === 'stand' && tr.doorsOpen && !tr.through) return tr;
  }
  throw new Error('no morning with the unit at the platform');
}

/** A point of a vehicle's frame in the world: `x` across, `y` above the rail, `zn` from its nose. */
function fromCar(m: Mover, x: number, y: number, zn: number): V3 {
  const z = zn - CARS[m.kind as CarKind].len / 2;
  const c = Math.cos(m.pose.heading);
  const s = Math.sin(m.pose.heading);
  return v3(m.pose.e + x * c - z * s, m.pose.n - (x * s + z * c), m.pose.h + y);
}

describe('a carriage at Kingswear', () => {
  it('opens the platform side’s doors for a call and no others, and shuts them for the off', () => {
    const w = realTown();
    const tr = unitAtThePlatform();
    w.movers.add(tr);
    const hw = CAR.width / 2;
    const cars = tr.cars.filter((m) => isCar(m.kind));
    expect(cars.length).toBe(3);
    const solidAt = (p: V3) => w.sceneryNear(p.e, p.n, 0.5).some((q) => q.tag === 'train' && Math.abs(q.e - p.e) < 3 && p.h > q.h0 && p.h < q.h1 && Math.hypot(q.e - p.e, q.n - p.n) < 0.6 && (q.kind !== 'box' || (q.hx < 0.1 || q.hy < 0.1)));
    for (const m of cars) {
      const side = tr.platformSide(m);
      const plan = CARS[m.kind as CarKind];
      for (const d of plan.doors) {
        // Outside the open doorway is the platform: the paving within a step of the carriage's floor, not the track.
        const out = fromCar(m, side * (hw + 0.7), CAR.floor, d);
        const floor = m.pose.h + CAR.floor;
        expect(w.footAt(out.e, out.n), `${m.id} door ${d}`).toBeGreaterThan(floor - 0.75);
        expect(w.footAt(out.e, out.n), `${m.id} door ${d}`).toBeLessThan(floor + 0.2);
        // Outside the other side is the track's ballast, a metre down.
        const off = fromCar(m, -side * (hw + 0.7), CAR.floor, d);
        expect(w.footAt(off.e, off.n)).toBeLessThan(floor - 0.9);
      }
      // The platform side's leaves are away and the other side's are there.
      const open = fromCar(m, side * (hw - CAR.wall / 2), 2.2, plan.doors[1]!);
      const shut = fromCar(m, -side * (hw - CAR.wall / 2), 2.2, plan.doors[1]!);
      expect(solidAt(open), `${m.id}: the platform's doorway is open`).toBe(false);
      expect(solidAt(shut), `${m.id}: the far side's door is shut`).toBe(true);
    }
    expect(tr.ajar).toBeGreaterThan(0);
    // Nine seconds before the off the guard shuts them, and they stay shut as she goes.
    const left = tr.doorsShutIn()!;
    expect(left).toBeGreaterThan(60);
    for (let i = 0; i < (left + 1) * 60; i++) tr.step(1 / 60, { t: i / 60, waterLevel: 0, emit: () => undefined });
    expect(tr.doorsOpen).toBe(false);
    expect(tr.doorsShutIn()).toBeUndefined();
    expect(tr.leg).toBe('stand');
    for (const m of cars) {
      const side = tr.platformSide(m);
      expect(solidAt(fromCar(m, side * (hw - CAR.wall / 2), 2.2, CARS[m.kind as CarKind].doors[1]!)), `${m.id}: shut for the off`).toBe(true);
    }
    for (let i = 0; i < (TIMES.doorsBefore + 6) * 60; i++) tr.step(1 / 60, { t: i / 60, waterLevel: 0, emit: () => undefined });
    expect(tr.leg).toBe('out');
    expect(tr.leaving).toBeGreaterThan(0.5);
    expect(tr.ajar).toBe(0);
  });

  /** Free flight with the unit at the platform and the gull standing on the platform beside its trailer's middle door. */
  function atTheDoor() {
    const w = realTown();
    const tr = unitAtThePlatform();
    w.movers.add(tr);
    const m = new FreeFlight(w).init();
    m.start();
    const heard: string[] = [];
    const say = m.say.bind(m);
    m.say = (speaker, text, dur, priority, moot) => {
      heard.push(text);
      say(speaker, text, dur, priority, moot);
    };
    const car = tr.rake!.cars[1]!.mover;
    expect(car.kind).toBe('dmu-trailer');
    const side = tr.platformSide(car);
    const plan = CARS['dmu-trailer'];
    const door = plan.doors[1]!;
    const hw = CAR.width / 2;
    const g = m.gull;
    const out = fromCar(car, side * (hw + 1.4), 0, door);
    const foot = w.footAt(out.e, out.n);
    g.spawn(v3(out.e, out.n, foot + R + 0.03), car.pose.heading, 0);
    g.setMode(Mode.Ground);
    const p = new Pilot(m);
    const walk = (to: { e: number; n: number }, seconds: number) => {
      // A player turns to face the way first: the mouse is no faster than a hand, and a turn on the move is an arc.
      for (let i = 0; i < 120 && Math.abs(wrapAngle(Math.atan2(to.e - g.pos.e, to.n - g.pos.n) - g.yaw)) > 0.05; i++) {
        p.lookAt({ e: to.e, n: to.n, h: g.pos.h }, false);
        p.step();
      }
      for (let i = 0; i < seconds * 60 && Math.hypot(to.e - g.pos.e, to.n - g.pos.n) > 0.3; i++) {
        p.lookAt({ e: to.e, n: to.n, h: g.pos.h }, false);
        p.step({ forward: true });
      }
      return Math.hypot(to.e - g.pos.e, to.n - g.pos.n) <= 0.3;
    };
    const inside = () => fromCar(car, 0, CAR.floor, door);
    const outside = () => fromCar(car, side * (hw + 1.4), CAR.floor, door);
    const where = () => {
      const q = inCar('dmu-trailer', car.pose, g.pos);
      return `x ${q.x.toFixed(2)}, y ${q.y.toFixed(2)}, zn ${q.zn.toFixed(2)}, mode ${g.mode}, leg ${tr.leg}`;
    };
    return { w, tr, m, g, p, car, heard, walk, inside, outside, where };
  }

  it('lets a gull walk in off the platform, tells her, and lets her walk out again in time', () => {
    const { tr, m, g, p, car, heard, walk, inside, outside, where } = atTheDoor();
    for (let i = 0; i < 30; i++) p.step();
    expect(g.mode, where()).toBe(Mode.Ground);
    expect(tr.carAt(g.pos)).toBeUndefined();
    // In through the doorway to the gangway: on the carriage's floor, under its roof, riding it.
    expect(walk(inside(), 12), where()).toBe(true);
    expect(tr.carAt(g.pos), where()).toBe(car);
    expect(g.mode, where()).toBe(Mode.Ground);
    expect(g.pos.h - R - (car.pose.h + CAR.floor), where()).toBeLessThan(0.15);
    expect(g.pos.h - R - (car.pose.h + CAR.floor), where()).toBeGreaterThan(-0.15);
    for (let i = 0; i < 30; i++) p.step();
    expect(g.riding, where()).toBe(car.platform);
    expect(heard).toContain('You are aboard the 10.15, Scrumpy. It leaves when the guard says. Be on the platform when he does.');
    // The carriage is a room of the world while she is in it: still air, windows on the river, the camera inside.
    const room = m.world.roomAt(g.pos.e, g.pos.n, g.pos.h);
    expect(room?.id).toBe('carriage');
    expect(room?.view && room.open).toBe(true);
    expect(m.world.wind(g.pos.e, g.pos.n, g.pos.h)).toEqual({ e: 0, n: 0, h: 0 });
    // {flap} under its roof is a hop, not a take-off: she is on its floor again after it.
    p.hold(0.15, { flap: true });
    let up = 0;
    for (let i = 0; i < 120; i++) {
      p.step();
      up = Math.max(up, g.pos.h - R - (car.pose.h + CAR.floor));
      expect(g.mode, where()).toBe(Mode.Ground);
      expect(tr.carAt(g.pos), where()).toBe(car);
    }
    expect(up, 'the hop (m)').toBeGreaterThan(0.2);
    expect(up).toBeLessThan(CAR.ceiling - CAR.floor - 2 * R);
    // Along the gangway and back: the floor all the way.
    const plan = CARS['dmu-trailer'];
    const q0 = inCar('dmu-trailer', car.pose, g.pos);
    const along = (zn: number) => {
      const c = Math.cos(car.pose.heading);
      const s = Math.sin(car.pose.heading);
      const z = zn - plan.len / 2;
      return { e: car.pose.e - z * s, n: car.pose.n - z * c };
    };
    expect(walk(along(q0.zn + 5), 10), where()).toBe(true);
    expect(tr.carAt(g.pos), where()).toBe(car);
    expect(walk(along(q0.zn), 10), where()).toBe(true);
    // Out again by the door she came in.
    expect(walk(outside(), 12), where()).toBe(true);
    expect(tr.carAt(g.pos), where()).toBeUndefined();
    expect(m.world.roomAt(g.pos.e, g.pos.n, g.pos.h)).toBeUndefined();
    // (The real town has rooms of its own: the Old Battery's.)
    expect(m.world.rooms.some((r) => r.id === 'carriage')).toBe(false);
    // The train goes without her, and the file goes on.
    const gone = () => tr.leg === 'away' || (tr.leg === 'out' && Math.hypot(car.pose.e - g.pos.e, car.pose.n - g.pos.n) > 250);
    for (let i = 0; i < 420 * 60 && !gone(); i++) p.step();
    expect(gone(), `${tr.leg}, ${Math.hypot(car.pose.e - g.pos.e, car.pose.n - g.pos.n).toFixed(0)} m off`).toBe(true);
    expect(m.carriedOff).toBe(false);
    expect(m.completed).toBe(false);
    expect(m.outcome).toBe('complete');
    expect(heard.some((t) => t.startsWith('The doors are shut'))).toBe(false);
  }, 240_000);

  it('carries off a gull still inside when the guard shuts the doors: warned, shut in, and the file lost', () => {
    const { tr, m, g, p, car, heard, walk, inside, outside, where } = atTheDoor();
    for (let i = 0; i < 30; i++) p.step();
    expect(walk(inside(), 12), where()).toBe(true);
    expect(tr.carAt(g.pos), where()).toBe(car);
    // Waiting inside: the warning comes fifteen seconds before the doors.
    for (let i = 0; i < 200 * 60 && tr.doorsOpen; i++) {
      p.step();
      if (tr.doorsOpen && (tr.doorsShutIn() ?? 99) > 16) expect(heard.some((t) => t.startsWith('The guard has his whistle out'))).toBe(false);
    }
    expect(tr.doorsOpen).toBe(false);
    expect(heard.filter((t) => t.startsWith('The guard has his whistle out')).length).toBe(1);
    for (let i = 0; i < 20; i++) p.step();
    expect(heard).toContain('The doors are shut. Section G does not operate in Paignton. Nobody does.');
    // The door is a door now: there is no walking out.
    expect(walk(outside(), 4), where()).toBe(false);
    expect(tr.carAt(g.pos), where()).toBe(car);
    expect(m.completed).toBe(false);
    // The off: she goes with it, inside, and the file is lost.
    let rode = 0;
    for (let i = 0; i < 40 * 60 && !m.carriedOff; i++) {
      const was = { ...g.pos };
      // Hopping about as it starts gets her nowhere: there is no way out through a wall, a seat or the roof.
      p.step({ flap: i % 80 < 8, forward: i % 160 < 60 });
      rode += Math.hypot(g.pos.e - was.e, g.pos.n - was.n);
      expect(tr.carAt(g.pos, 0.3), where()).toBe(car);
    }
    expect(m.carriedOff, where()).toBe(true);
    expect(rode).toBeGreaterThan(0.5);
    expect(heard).toContain('The 10.15 has left, and you with it. File closed. We start again from the top.');
    expect(m.completed).toBe(true);
    expect(m.outcome).toBe('compromised');
    for (let i = 0; i < 20 * 60 && !m.finished; i++) p.step();
    expect(m.finished).toBe(true);
    expect(m.computeResults().remarks).toContain(COMMON_REMARKS.carried.text);
    expect(m.computeResults().remarks).not.toContain(COMMON_REMARKS.compromised.text);
  }, 240_000);
});
