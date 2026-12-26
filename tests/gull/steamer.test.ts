/**
 * PS Duke of Devonshire sails (the owner, 14 December 2026: "The paddlesteamer by the higer ferry doesn't seem to
 * move"; src/gull/game/steamer.ts; reports/backlog.md O-38 and decision D66).
 *
 * Her round is a plan, and here it is held to the real harbour: clear of every moored boat (at both lies, and right
 * round her buoy for one that swings), of every vessel lying still, of the land and the shoals, and of the Higher
 * Ferry's line. The driver backs her out, turns her and brings her home to her buoy, at a paddler's pace, and gives
 * way to the river's timetabled boats. She is solid, she carries a gull, and free flight's survey station rides her
 * saloon roof. She sails by day in free flight and Files 1 to 3 and nowhere else.
 */
import { describe, expect, it } from 'vitest';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode, NO_CONTROLS, RADIUS } from '../../src/gull/game/gull';
import type { MoverContext } from '../../src/gull/game/movers';
import { shapeFromData } from '../../src/gull/game/scenery';
import {
  STEAMER_BERTH, STEAMER_HULL, STEAMER_LYING, STEAMER_POLICY, STEAMER_ROOF, STEAMER_ROUND, STEAMER_SIZE, STEAMER_SPEED, SteamerRun, pathAt, roundedPath, steamerHalfBeam, steamerRound, steamerShape,
  steamerSolids, steamerWay,
  type PathPoint,
} from '../../src/gull/game/steamer';
import { STATIONS } from '../../src/gull/game/survey';
import { v3 } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { WATER } from './m1world';
import { addRiverTraffic, addSteamer, FILE_START } from './moverPlans';
import { realScenery, realTown } from './realtown';

const DT = 1 / 60;
const HALF = STEAMER_SIZE.length / 2;
const HALF_BEAM = STEAMER_SIZE.beam / 2;
const HALF_HULL = STEAMER_SIZE.hull / 2;
type P2 = [number, number];

const wrap = (a: number) => {
  let x = (a + Math.PI) % (Math.PI * 2);
  if (x < 0) x += Math.PI * 2;
  return x - Math.PI;
};
/** From a point to a piece of line. */
function toPiece(p: P2, a: P2, b: P2): number {
  const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l2)) : 0;
  return Math.hypot(a[0] + u * (b[0] - a[0]) - p[0], a[1] + u * (b[1] - a[1]) - p[1]);
}
/** Between two pieces of line, to within a few centimetres (sampled every half metre along the first). */
function between(a: P2, b: P2, c: P2, d: P2): number {
  let best = Infinity;
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
  for (let i = 0; i <= n; i++) best = Math.min(best, toPiece([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], c, d));
  return best;
}

/** Something afloat she must keep clear of: a middle line, half a beam, and what it is. */
interface Afloat {
  a: P2;
  b: P2;
  r: number;
  what: string;
}

/**
 * Everything afloat in the bake's lists but herself: each thing's middle line and half beam where it lies to the ebb
 * and to the flood, and for a boat on a swinging mooring the whole circle she can come round her buoy in.
 */
function afloat(): Afloat[] {
  const out: Afloat[] = [];
  for (const list of realScenery()) {
    if (!list.afloat) continue;
    const shapes = list.shapes.map(shapeFromData);
    for (const th of list.things) {
      if (th.group === STEAMER_LYING) continue;
      const sh = shapes[th.shape]!;
      let half = 0;
      let z0 = Infinity;
      let z1 = -Infinity;
      for (const b of sh.boxes) {
        half = Math.max(half, Math.abs(b.x0), Math.abs(b.x1));
        z0 = Math.min(z0, b.z0);
        z1 = Math.max(z1, b.z1);
      }
      for (const q of sh.posts) half = Math.max(half, Math.abs(q.x) + q.r);
      const scale = th.at[6] ?? 1;
      half *= scale;
      const what = `${th.group ?? list.kind} at (${Math.round(th.at[0])}, ${Math.round(th.at[1])})`;
      const poses: [number, number, number][] = [[th.at[0], th.at[1], th.at[2]]];
      if (th.flood) poses.push(th.flood);
      let far = 0;
      for (const [e, n, yaw] of poses) {
        // A shape's z is aft: her bow is at −z along her heading.
        const a: P2 = [e - Math.sin(yaw) * z0 * scale, n - Math.cos(yaw) * z0 * scale];
        const b: P2 = [e - Math.sin(yaw) * z1 * scale, n - Math.cos(yaw) * z1 * scale];
        out.push({ a, b, r: half, what });
        if (th.buoy) far = Math.max(far, Math.hypot(a[0] - th.buoy[0], a[1] - th.buoy[1]), Math.hypot(b[0] - th.buoy[0], b[1] - th.buoy[1]));
      }
      if (th.buoy && th.flood) out.push({ a: th.buoy, b: th.buoy, r: far + half, what: `${what}, her whole swing` });
    }
  }
  return out;
}

/** Her hull at a point of a path: the middle line end to end (half the hull's beam) and across the paddle boxes. */
function hullAt(p: { e: number; n: number; dir: number }): { bow: P2; stern: P2; boxA: P2; boxB: P2 } {
  const f: P2 = [Math.sin(p.dir), Math.cos(p.dir)];
  return {
    bow: [p.e + f[0] * HALF, p.n + f[1] * HALF],
    stern: [p.e - f[0] * HALF, p.n - f[1] * HALF],
    boxA: [p.e - f[0] * 4, p.n - f[1] * 4],
    boxB: [p.e + f[0] * 4, p.n + f[1] * 4],
  };
}

/** The least water between her sides and anything afloat, along a path. */
function clearOfBoats(path: readonly PathPoint[], things: readonly Afloat[]): { clear: number; s: number; what: string } {
  let worst = { clear: Infinity, s: 0, what: '' };
  for (let i = 0; i < path.length; i += 2) {
    const p = path[i]!;
    const h = hullAt(p);
    for (const o of things) {
      if (Math.hypot(o.a[0] - p.e, o.a[1] - p.n) > 130 + o.r) continue;
      const c = Math.min(between(h.bow, h.stern, o.a, o.b) - o.r - HALF_HULL, between(h.boxA, h.boxB, o.a, o.b) - o.r - HALF_BEAM);
      if (c < worst.clear) worst = { clear: c, s: p.s, what: o.what };
    }
  }
  return worst;
}

describe('the paddle steamer: her plan', () => {
  const way = steamerWay();
  const round = steamerRound();

  it('is one unbroken line of straight pieces and arcs no tighter than her turning circle', () => {
    for (const [name, path] of [['way', way], ['round', round]] as const) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1]!;
        const b = path[i]!;
        const step = Math.hypot(b.e - a.e, b.n - a.n);
        expect(step, `${name} at ${b.s.toFixed(0)} m`).toBeLessThan(1.01);
        expect(b.s - a.s, `${name} at ${b.s.toFixed(0)} m`).toBeGreaterThan(0);
        // Her heading never jumps: no more in a metre than her tightest circle turns her.
        expect(Math.abs(wrap(b.dir - a.dir)), `${name} at ${b.s.toFixed(0)} m`).toBeLessThan(1.02 / STEAMER_ROUND.turn + 1e-6);
        expect(Math.abs(b.k), `${name} at ${b.s.toFixed(0)} m`).toBeLessThanOrEqual(1 / STEAMER_ROUND.turn + 1e-9);
      }
    }
  });

  it('leaves her buoy and comes back to it on her berth’s own heading, and the round begins and ends in the pool', () => {
    const end = way[way.length - 1]!;
    expect(end.e).toBeCloseTo(STEAMER_BERTH.e, 6);
    expect(end.n).toBeCloseTo(STEAMER_BERTH.n, 6);
    expect(wrap(end.dir - STEAMER_BERTH.yaw)).toBeCloseTo(0, 6);
    // She comes on to her berth's heading before she is there.
    expect(end.k).toBe(0);
    const [pe, pn] = STEAMER_ROUND.pool;
    for (const p of [way[0]!, round[0]!, round[round.length - 1]!]) {
      expect(p.e).toBeCloseTo(pe, 6);
      expect(p.n).toBeCloseTo(pn, 6);
      // Through the pool she heads due north: astern down the way, ahead into the round, and home out of it.
      expect(wrap(p.dir)).toBeCloseTo(0, 6);
    }
    // A way of under 300 m and a round of about three-quarters of a mile.
    expect(end.s).toBeGreaterThan(250);
    expect(end.s).toBeLessThan(300);
    expect(round[round.length - 1]!.s).toBeGreaterThan(1200);
    expect(round[round.length - 1]!.s).toBeLessThan(1400);
  });

  it('a corner whose arc does not fit its pieces is an error in the plan', () => {
    expect(() => roundedPath([[0, 0], [0, 20], [20, 20]], [0, 40, 0])).toThrow(/corner 1/);
    const ok = roundedPath([[0, 0], [0, 60], [60, 60]], [0, 40, 0]);
    expect(ok[ok.length - 1]!.s).toBeCloseTo(20 + (Math.PI / 2) * 40 + 20, 1);
    const mid = pathAt(ok, 20 + (Math.PI / 4) * 40);
    expect(wrap(mid.dir - Math.PI / 4)).toBeCloseTo(0, 1);
  });

  it('her shape as a mover is her solids as File 5 lays them: hull, paddle boxes, saloon, funnel and mast', () => {
    const shape = steamerShape();
    const laid = steamerSolids(
      (a, c, hx, hy, h0, h1, tag) => ({ a, c, hx, hy, h0, h1, tag, round: false }),
      (a, c, r, h0, h1, tag) => ({ a, c, hx: r, hy: r, h0, h1, tag, round: true }),
    );
    expect(shape.boxes).toHaveLength(laid.filter((s) => !s.round).length);
    expect(shape.posts).toHaveLength(laid.filter((s) => s.round).length);
    // Her bow is at −z: the mast forward of her middle, the saloon aft of it.
    const mast = shape.posts.find((q) => q.y1 > 13)!;
    expect(mast.z).toBeLessThan(-10);
    const saloon = shape.boxes.find((b) => b.y1 === STEAMER_ROOF.up && b.y0 > 1)!;
    expect((saloon.z0 + saloon.z1) / 2).toBeCloseTo(STEAMER_ROOF.aft, 6);
    // The station's spot is on the saloon's roof.
    expect(-STEAMER_ROOF.port).toBeGreaterThan(saloon.x0);
    expect(-STEAMER_ROOF.port).toBeLessThan(saloon.x1);
    expect(Math.max(...shape.boxes.map((b) => b.x1))).toBeCloseTo(HALF_BEAM, 6);
    expect(Math.max(...shape.boxes.map((b) => b.z1))).toBeCloseTo(HALF, 6);
  });
});

describe('the paddle steamer: her solid hull is the hull that is drawn', () => {
  // (the lead, O-93) The ship lying still is solid by what is drawn of her: the bake measures her model in slices
  // (the scenery's vessels list). Where a file or the driver lays her solids itself, her hull was one box 7.2 m wide
  // to both ends, and a gull stood on air beside her bow and under her counter.
  const lying = (() => {
    for (const list of realScenery()) {
      const th = list.things.find((x) => x.group === STEAMER_LYING);
      if (th) return shapeFromData(list.shapes[th.shape]!);
    }
    throw new Error('the bake has no lying Duke');
  })();
  /** Her drawn half beam at the deck, `z` m aft of her middle: the widest hull slice there that stands in the water. */
  const drawn = (z: number) => {
    let half = 0;
    for (const b of lying.boxes) if (b.z0 <= z && z <= b.z1 && b.y0 < -0.5 && b.y1 > 1 && b.y1 < 3.6) half = Math.max(half, Math.abs(b.x0), Math.abs(b.x1));
    return half;
  };
  const hull = steamerShape().boxes.filter((b) => b.y0 < 0 && b.y1 === 1.6);

  it('the lying ship is fined to her ends, and the table says so', () => {
    expect(drawn(-25.5)).toBeLessThan(1.2);
    expect(drawn(25.5)).toBeLessThan(1.8);
    for (const [a, half] of STEAMER_HULL) {
      // A station of the table against the measured slice there (slices of 0.4 m, so within one of them).
      const at = Math.max(-25.8, Math.min(25.8, -a));
      expect(Math.abs(drawn(at) - half), `station ${a}`).toBeLessThan(0.45);
    }
  });

  it('no slice of her solid hull stands more than 0.35 m outside what is drawn, nor leaves 0.6 m of deck unsolid', () => {
    expect(hull.length).toBeGreaterThan(12);
    // End to end with no gap and no overlap along her.
    const along = [...hull].sort((p, q) => p.z0 - q.z0);
    expect(along[0]!.z0).toBeCloseTo(-HALF, 6);
    expect(along[along.length - 1]!.z1).toBeCloseTo(HALF, 6);
    for (let i = 1; i < along.length; i++) expect(along[i]!.z0).toBeCloseTo(along[i - 1]!.z1, 6);
    let worstOut = 0;
    let worstIn = 0;
    for (const b of hull) {
      expect(b.x1).toBeCloseTo(-b.x0, 6);
      for (let z = b.z0 + 0.1; z < b.z1; z += 0.2) {
        // Beside the paddle boxes and sponsons, and under the boats swung out on their davits aft of them, the measured
        // slices are theirs: her hull is not read there.
        if (z > -8 && z < 11.5) continue;
        // The last 0.3 m of her is the round of her stem and of her counter, which a slice of a metre does not follow.
        if (Math.abs(z) > 25.7) continue;
        const d = drawn(z);
        worstOut = Math.max(worstOut, b.x1 - d);
        worstIn = Math.max(worstIn, d - b.x1);
      }
    }
    expect(worstOut).toBeLessThan(0.35);
    expect(worstIn).toBeLessThan(0.6);
    // Amidships she is as wide as she ever was, and the table reads straight between its stations.
    expect(steamerHalfBeam(0)).toBeCloseTo(HALF_HULL, 6);
    expect(steamerHalfBeam(19)).toBeCloseTo(2.925, 6);
    expect(steamerHalfBeam(-40)).toBeCloseTo(STEAMER_HULL[0]![1], 6);
    expect(steamerHalfBeam(40)).toBeCloseTo(STEAMER_HULL[STEAMER_HULL.length - 1]![1], 6);
  });
});

describe('the paddle steamer: her round on the real harbour', () => {
  const way = steamerWay();
  const round = steamerRound();
  const t = realTownData();
  const routes = t.features.ferries as { name: string; route: P2[] }[];

  it('keeps 10 m of water between her sides and every moored boat, on both tides and right round a swinging buoy, and every vessel lying still', () => {
    const things = afloat();
    // The bake's lists: the moored fleet, the Boat Float's boats and the lying vessels.
    expect(things.length).toBeGreaterThan(250);
    const w = clearOfBoats(way, things);
    const r = clearOfBoats(round, things);
    expect(w.clear, `way at ${w.s.toFixed(0)} m: ${w.what}`).toBeGreaterThan(10);
    expect(r.clear, `round at ${r.s.toFixed(0)} m: ${r.what}`).toBeGreaterThan(10);
  });

  it('has the fairway’s depth under her all the way round, and floats at her buoy', () => {
    const under = (p: PathPoint) => {
      const f: P2 = [Math.sin(p.dir), Math.cos(p.dir)];
      const r: P2 = [Math.cos(p.dir), -Math.sin(p.dir)];
      let bed = -Infinity;
      for (let a = -HALF; a <= HALF; a += 4) for (const c of [-HALF_HULL, 0, HALF_HULL]) bed = Math.max(bed, t.geo.bedElevation(p.n + f[1] * a + r[1] * c, p.e + f[0] * a + r[0] * c));
      for (const c of [-HALF_BEAM, HALF_BEAM]) bed = Math.max(bed, t.geo.bedElevation(p.n + r[1] * c, p.e + r[0] * c));
      return bed;
    };
    for (const p of round) expect(under(p), `round at ${p.s.toFixed(0)} m`).toBeLessThan(-7);
    const end = way[way.length - 1]!.s;
    // She lies on the shoal's edge where the scenery has always had her: the last 50 m shelve to her buoy.
    for (const p of way) if (p.s < end - 50) expect(under(p), `way at ${p.s.toFixed(0)} m`).toBeLessThan(-6);
    // At her buoy she draws a metre and a half, and has that and a metre more at the water the files play at.
    expect(WATER - under(way[way.length - 1]!)).toBeGreaterThan(2.5);
  });

  it('keeps 25 m off the land all the way, and 60 m off it on the round', () => {
    const w = realTown();
    const land = (path: readonly PathPoint[], within: number) => {
      let worst = { d: Infinity, s: 0 };
      for (let i = 0; i < path.length; i += 3) {
        const p = path[i]!;
        const h = hullAt(p);
        for (let de = -within; de <= within; de += 2) for (let dn = -within; dn <= within; dn += 2) {
          const q: P2 = [p.e + de, p.n + dn];
          if (w.cellTop(q[0], q[1]) <= w.waterLevel + 0.4) continue;
          const d = toPiece(q, h.stern, h.bow);
          if (d < worst.d) worst = { d, s: p.s };
        }
      }
      return worst;
    };
    const a = land(way, 30);
    expect(a.d, `way at ${a.s.toFixed(0)} m`).toBeGreaterThan(25);
    const b = land(round, 62);
    expect(b.d, `round at ${b.s.toFixed(0)} m`).toBeGreaterThan(60);
  });

  it('never fouls the Higher Ferry’s line: her middle line stays 25 m and more from it', () => {
    const higher = routes.find((f) => /Higher/.test(f.name))!.route;
    expect(higher).toHaveLength(2);
    for (const [name, path] of [['way', way], ['round', round]] as const) {
      let worst = { d: Infinity, s: 0 };
      for (const p of path) {
        const h = hullAt(p);
        const d = between(h.stern, h.bow, higher[0]!, higher[1]!);
        if (d < worst.d) worst = { d, s: p.s };
      }
      expect(worst.d, `${name} at ${worst.s.toFixed(0)} m`).toBeGreaterThan(25);
    }
  });

  it('turns off the town well north of the passenger ferry’s and the Lower Ferry’s crossings', () => {
    // Her southern turn's lowest point, less her half beam.
    const south = Math.min(...round.map((p) => p.n)) - HALF_BEAM;
    const crossings = routes.filter((f) => /Lower|Pedestrian/.test(f.name));
    expect(crossings).toHaveLength(2);
    for (const f of crossings) for (const q of f.route) expect(q[1], f.name).toBeLessThan(south - 50);
  });
});

/** The driver alone, stepped at the game's rate; `each` is called after every step. */
function run(d: SteamerRun, seconds: number, each?: (t: number) => void): { events: { t: number; sound: string }[] } {
  const events: { t: number; sound: string }[] = [];
  const ctx: MoverContext = { t: 0, waterLevel: WATER, emit: (e) => events.push({ t: ctx.t, sound: String((e as { sound?: string }).sound) }) };
  for (let i = 0; i < seconds * 60; i++) {
    ctx.t = i * DT;
    d.step(DT, ctx);
    each?.(ctx.t);
  }
  return { events };
}

describe('the paddle steamer: the driver', () => {
  it('backs out, stops in the pool, goes round ahead and comes home to her buoy, twice in half an hour, with her whistle', () => {
    const d = new SteamerRun();
    d.reset('free', 7, WATER);
    expect(d.sails).toBe(true);
    expect(d.dueIn).toBeGreaterThanOrEqual(STEAMER_POLICY.free!.first[0]);
    expect(d.dueIn).toBeLessThanOrEqual(STEAMER_POLICY.free!.first[1]);
    const phases: { t: number; phase: string }[] = [{ t: 0, phase: d.phase }];
    let prev = { ...d.ship.pose };
    let maxYaw = 0;
    let maxStep = 0;
    let maxV = 0;
    let sternFirst = 0;
    const { events } = run(d, 32 * 60, (t) => {
      const p = d.ship.pose;
      maxYaw = Math.max(maxYaw, Math.abs(wrap(p.heading - prev.heading)) / DT);
      const step = Math.hypot(p.e - prev.e, p.n - prev.n);
      maxStep = Math.max(maxStep, step);
      maxV = Math.max(maxV, d.v);
      // Going astern she moves against her own bow.
      if (d.astern && step > 1e-4 && (p.e - prev.e) * Math.sin(p.heading) + (p.n - prev.n) * Math.cos(p.heading) < 0) sternFirst++;
      if (d.phase !== phases[phases.length - 1]!.phase) phases.push({ t, phase: d.phase });
      prev = { ...p };
    });
    expect(phases.map((x) => x.phase).slice(0, 11)).toEqual(['lying', 'astern', 'checked', 'round', 'in', 'lying', 'astern', 'checked', 'round', 'in', 'lying']);
    expect(d.rounds).toBe(2);
    // A round is a quarter of an hour, give or take: she is a sight, not a wait.
    const away = phases[5]!.t - phases[1]!.t;
    expect(away).toBeGreaterThan(11 * 60);
    expect(away).toBeLessThan(16 * 60);
    // Between rounds she lies at her buoy as the policy says.
    const lay = phases[6]!.t - phases[5]!.t;
    expect(lay).toBeGreaterThanOrEqual(STEAMER_POLICY.free!.lie[0] - 1);
    expect(lay).toBeLessThanOrEqual(STEAMER_POLICY.free!.lie[1] + 1);
    // Three short blasts as she goes astern, one long as she goes ahead, each round.
    expect(events.map((e) => e.sound)).toEqual(['steamer_astern', 'steamer_whistle', 'steamer_astern', 'steamer_whistle']);
    expect(sternFirst).toBeGreaterThan(60 * 60);
    // A paddler's pace: under the harbour's six knots, turning no faster than her circle, and never a jump.
    expect(maxV).toBeLessThanOrEqual(STEAMER_SPEED.ahead + 1e-9);
    expect(maxV).toBeGreaterThan(STEAMER_SPEED.ahead - 0.05);
    expect(maxYaw).toBeLessThan(STEAMER_SPEED.yaw * 1.1);
    expect(maxStep).toBeLessThan(STEAMER_SPEED.ahead * DT + 1e-6);
    // Home exactly, on her berth's heading.
    expect(d.phase).toBe('lying');
    expect(d.ship.pose.e).toBeCloseTo(STEAMER_BERTH.e, 6);
    expect(d.ship.pose.n).toBeCloseTo(STEAMER_BERTH.n, 6);
    expect(wrap(d.ship.pose.heading - STEAMER_BERTH.yaw)).toBeCloseTo(0, 6);
    expect(d.ship.pose.h).toBeCloseTo(WATER, 6);
  });

  it('sails by day in free flight and Files 1 to 3, and lies still in every other file', () => {
    expect(Object.keys(STEAMER_POLICY).sort()).toEqual(['free', 'm1', 'm2', 'm3']);
    const d = new SteamerRun();
    for (const id of ['m4', 'm5', 'm6', 'm7', 'nothing']) {
      d.reset(id, 3, WATER);
      expect(d.sails, id).toBe(false);
      expect(d.ship.active, id).toBe(false);
      const { events } = run(d, 120);
      expect(d.phase, id).toBe('lying');
      expect(d.ship.solid, id).toBe(false);
      expect(events, id).toHaveLength(0);
    }
    for (const id of ['free', 'm1', 'm2', 'm3']) {
      d.reset(id, 3, WATER);
      expect(d.sails, id).toBe(true);
      expect(d.ship.active, id).toBe(true);
      expect(d.dueIn, id).toBeGreaterThanOrEqual(STEAMER_POLICY[id]!.first[0]);
      expect(d.dueIn, id).toBeLessThanOrEqual(STEAMER_POLICY[id]!.first[1]);
    }
  });

  it('is the same on the same seed, and casts off at another time on another', () => {
    const times = (seed: number) => {
      const d = new SteamerRun();
      d.reset('m1', seed, WATER);
      const out: number[] = [];
      let was = d.phase;
      run(d, 20 * 60, (t) => {
        if (d.phase !== was) out.push(t);
        was = d.phase;
      });
      return out;
    };
    const a = times(11);
    expect(times(11)).toEqual(a);
    expect(a.length).toBeGreaterThanOrEqual(5);
    const firsts = new Set([11, 12, 13, 14, 15, 16].map((s) => Math.round(times(s)[0]! * 10)));
    expect(firsts.size).toBeGreaterThan(3);
  });

  it('holds back for a vessel that would meet her, goes on when stopping would not help, and waits at her buoy rather than blow and sit', () => {
    const d = new SteamerRun();
    d.reset('free', 7, WATER);
    // Nothing about: clear.
    expect(d.clearAhead()).toBe(true);
    // Get her going down the way astern.
    d.castOff({ emit: () => undefined });
    run(d, 40);
    expect(d.phase).toBe('astern');
    expect(d.v).toBeGreaterThan(1);
    const here = { ...d.ship.pose };
    // A boat lying across her way 50 m on along it (her way out is the way in, backwards).
    const way = steamerWay();
    const end = way[way.length - 1]!.s;
    const on = pathAt(way, end - d.s - 50);
    const other = { active: true, hidden: false, radius: 8, pose: { e: on.e, n: on.n }, vel: { e: 0, n: 0 } };
    d.others = () => [other];
    expect(d.clearAhead()).toBe(false);
    run(d, 30);
    expect(d.waiting).toBe(true);
    expect(d.v).toBe(0);
    // She stopped short of it, with way off in a ship's length.
    expect(Math.hypot(d.ship.pose.e - here.e, d.ship.pose.n - here.n)).toBeLessThan(26);
    expect(Math.hypot(d.ship.pose.e - other.pose.e, d.ship.pose.n - other.pose.n)).toBeGreaterThan(HALF + other.radius);
    // It goes: she gathers way again.
    other.active = false;
    run(d, 20);
    expect(d.waiting).toBe(false);
    expect(d.v).toBeGreaterThan(0.8);
    // One hidden by a file is not there; one coming down on her where she is is no reason to stop.
    other.active = true;
    other.hidden = true;
    expect(d.clearAhead()).toBe(true);
    other.hidden = false;
    const p = d.ship.pose;
    other.pose = { e: p.e + 70, n: p.n };
    other.vel = { e: -2, n: 0 };
    expect(d.clearAhead()).toBe(true);
    // At her buoy with a boat about to cross her way out: no whistle, no start.
    const e = new SteamerRun();
    e.reset('free', 7, WATER);
    const out = pathAt(way, end - 40);
    e.others = () => [{ active: true, hidden: false, radius: 8, pose: { e: out.e, n: out.n }, vel: { e: 0, n: 0 } }];
    const held = run(e, 90);
    expect(e.phase).toBe('lying');
    expect(held.events).toHaveLength(0);
    e.others = () => [];
    const goes = run(e, 10);
    expect(e.phase).toBe('astern');
    expect(goes.events.map((x) => x.sound)).toEqual(['steamer_astern']);
  });
});

describe('the paddle steamer: in the game', () => {
  it('is solid where she is, carries a gull on her saloon roof right round, and the lying ship is left out while she sails', () => {
    const w = realTown();
    const duke = addSteamer(w, 'free', 5);
    const m = new FreeFlight(w).init();
    m.start();
    expect(duke.sails).toBe(true);
    // Free flight no longer lays her as a prop: the mover is the ship.
    expect(m.props.some((p) => p.id === 'duke')).toBe(false);
    expect(m.hiddenVessels).toContain(STEAMER_LYING);
    const lying = () => w.sceneryNear(STEAMER_BERTH.e, STEAMER_BERTH.n, 30).filter((s) => !s.mover && s.group === STEAMER_LYING);
    expect(lying()).toHaveLength(0);
    const ship = duke.ship;
    expect(ship.solid).toBe(true);
    const roof = () => {
      const q = ship.pose;
      return { e: q.e - STEAMER_ROOF.aft * Math.sin(q.heading) - STEAMER_ROOF.port * Math.cos(q.heading), n: q.n - STEAMER_ROOF.aft * Math.cos(q.heading) + STEAMER_ROOF.port * Math.sin(q.heading) };
    };
    const r0 = roof();
    expect(ship.topAt(r0.e, r0.n)).toBeCloseTo(w.waterLevel + STEAMER_ROOF.up, 2);
    // A look straight down from over her funnel's side meets her, not the water.
    const hit = w.raycast(v3(r0.e, r0.n, w.waterLevel + 30), v3(r0.e, r0.n, w.waterLevel - 1));
    expect(hit?.water).toBe(false);
    expect(hit!.point.h).toBeCloseTo(w.waterLevel + STEAMER_ROOF.up, 1);
    m.gull.spawn(v3(r0.e, r0.n, w.waterLevel + STEAMER_ROOF.up + RADIUS + 0.05), 0);
    let off = 0;
    let far = 0;
    let moved = 0;
    let round = false;
    const station = STATIONS.find((s) => s.afloat?.prop === 'duke')!;
    const perch = m.perches.find((p) => p.id === 'duke:survey')!;
    for (let i = 0; i < 17 * 60 * 60; i++) {
      m.step(DT, NO_CONTROLS);
      const r = roof();
      if (m.gull.mode !== Mode.Ground || m.gull.riding !== ship.platform) off++;
      far = Math.max(far, Math.hypot(m.gull.pos.e - r.e, m.gull.pos.n - r.n));
      // The survey's station is on her roof wherever she is.
      if (i % 600 === 0) {
        expect(Math.hypot(perch.pos.e - r.e, perch.pos.n - r.n)).toBeLessThan(0.1);
        expect(perch.pos.h).toBeCloseTo(w.waterLevel + STEAMER_ROOF.up, 2);
      }
      moved = Math.max(moved, Math.hypot(ship.pose.e - STEAMER_BERTH.e, ship.pose.n - STEAMER_BERTH.n));
      if (duke.phase === 'round') round = true;
      if (round && duke.phase === 'lying') break;
    }
    expect(round).toBe(true);
    expect(duke.phase).toBe('lying');
    // She went down off the town and back: three-quarters of a kilometre from her buoy at the far turn.
    expect(moved).toBeGreaterThan(700);
    // The gull stood where it was put, on her, the whole way.
    expect(off).toBe(0);
    expect(far).toBeLessThan(0.6);
    expect(m.gull.pos.h).toBeCloseTo(w.waterLevel + STEAMER_ROOF.up + RADIUS, 1);
    expect(station.name).toMatch(/Duke of Devonshire/);
    expect(lying()).toHaveLength(0);
  });

  it('Mother remarks on her once, when she is under way, and she never comes within 20 m of a timetabled boat in Files 1 to 3', () => {
    for (const id of ['m1', 'm2', 'm3'] as const) {
      const w = realTown();
      const river = addRiverTraffic(w, Date.parse(FILE_START[id]!));
      const duke = addSteamer(w, id, 9);
      const m = new FreeFlight(w).init();
      m.start();
      // A gull on her saloon roof goes with her, so she is always in sight of it.
      const q = duke.ship.pose;
      m.gull.spawn(v3(q.e - STEAMER_ROOF.aft * Math.sin(q.heading) - STEAMER_ROOF.port * Math.cos(q.heading), q.n - STEAMER_ROOF.aft * Math.cos(q.heading) + STEAMER_ROOF.port * Math.sin(q.heading), w.waterLevel + STEAMER_ROOF.up + RADIUS + 0.05), 0);
      let near = Infinity;
      let who = '';
      let saidAt = -1;
      let castOffAt = -1;
      for (let i = 0; i < 18 * 60 * 60; i++) {
        m.step(DT, NO_CONTROLS);
        if (castOffAt < 0 && duke.underWay) castOffAt = i * DT;
        if (saidAt < 0 && m.hasSaid('steamer_off')) saidAt = i * DT;
        if (i % 30 || !duke.underWay) continue;
        const p = duke.ship.pose;
        const h = hullAt({ e: p.e, n: p.n, dir: p.heading });
        for (const o of river.movers) {
          if (!o.active || o.hidden) continue;
          const d = toPiece([o.pose.e, o.pose.n], h.stern, h.bow) - HALF_HULL - o.radius;
          if (d < near) {
            near = d;
            who = `${o.id} at ${(i * DT).toFixed(0)} s`;
          }
        }
      }
      expect(duke.rounds, id).toBeGreaterThanOrEqual(1);
      expect(near, `${id}: ${who}`).toBeGreaterThan(20);
      // Not before she is off her buoy, and soon after.
      expect(castOffAt, id).toBeGreaterThan(0);
      expect(saidAt, id).toBeGreaterThanOrEqual(castOffAt);
      expect(saidAt, id).toBeLessThan(castOffAt + 120);
    }
    // handoff: (fauna2) 47 to 60 s alone here and 52 on CI, against the usual limit of 60: a longer one, as it does no more than it did.
  }, 150_000);
});
