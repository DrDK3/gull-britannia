/**
 * (the lead, O-39; owner, 14 Dec 2026: "Russian patrols should be seen walking the streets.") The garrison's foot
 * patrols (src/render/period/patrols.ts, planned by the street, src/render/population.ts, and driven by
 * src/gull/game/townsfolk.ts): two soldiers in file on each beat, after the town's own walkers in the people's plan
 * and the same on both presets; they walk their street from end to end, turn about together, wait for each other,
 * answer a gull only by pointing or saluting, and keep off a file's own ground.
 */
import { describe, expect, it } from 'vitest';
import type { MoverContext } from '../../src/gull/game/movers';
import { ACTS, kindOf, LOOK, MATE_GAP_M, NATURES } from '../../src/gull/game/townsfolk';
import { optionOf } from '../../src/render/people';
import { ARMED_SEED, PATROL, PATROL_BEATS } from '../../src/render/period/patrols';
import { WALKERS } from '../../src/render/population';
import { addTownsfolk, street } from './moverPlans';
import { realTown } from './realtown';

const quiet = (w: { waterLevel: number }, t = 0): MoverContext => ({ t, waterLevel: w.waterLevel, emit: () => undefined });

describe('the garrison’s foot patrols', () => {
  const w = realTown();
  const folk = addTownsfolk(w);
  const s = street('high');
  const plan = s.peoplePlan();
  const men = folk.folk.filter((f) => f.kind === 'patrol');
  const pairs = PATROL_BEATS.map((b, k) => ({ beat: b, a: men[k * 2]!, b: men[k * 2 + 1]! }));

  it('are a pair to every beat, after the town’s own walkers, and the same on both presets', () => {
    expect(plan.walkers.length).toBe(WALKERS + PATROL_BEATS.length * 2);
    expect(plan.walkers.slice(0, WALKERS).every((x) => !x.patrol && x.mate === undefined)).toBe(true);
    const mine = plan.walkers.slice(WALKERS);
    expect(street('low').peoplePlan().walkers.slice(WALKERS)).toEqual(mine);
    for (const [k, beat] of PATROL_BEATS.entries()) {
      const [a, b] = [mine[k * 2]!, mine[k * 2 + 1]!];
      expect(a.patrol && b.patrol, beat.name).toBe(true);
      expect([a.mate, b.mate], beat.name).toEqual([WALKERS + k * 2 + 1, WALKERS + k * 2]);
      expect(a.seg, beat.name).toBe(b.seg);
      expect([a.look, b.look], beat.name).toEqual([LOOK.garrison, LOOK.garrison]);
      expect(a.child || b.child, beat.name).toBe(false);
      expect([a.dir, b.dir], beat.name).toEqual([beat.dir, beat.dir]);
      // On the street the beat names, the second behind the first, and a street long enough to be a beat.
      const at = s.routeAt(a.seg, a.s);
      expect(Math.hypot(at.e - beat.at[0], at.n - beat.at[1]), beat.name).toBeLessThan(PATROL.reach);
      expect((a.s - b.s) * a.dir, beat.name).toBeCloseTo(PATROL.gap, 6);
      expect(s.routeLength(a.seg), beat.name).toBeGreaterThanOrEqual(PATROL.shortest);
      console.log(`${beat.name}: street ${a.seg}, ${s.routeLength(a.seg).toFixed(0)} m`);
    }
    // No two patrols on one street.
    expect(new Set(pairs.map((p) => p.a.walk!.seg)).size).toBe(pairs.length);
    expect(PATROL.gap).toBe(MATE_GAP_M);
  });

  it('are armed, with the cap square on the head, and only ever point at a gull or salute it', () => {
    for (const k of [0, 1]) {
      const seed = ARMED_SEED + 0.1 + 0.2 * k;
      expect(seed).toBeGreaterThanOrEqual(ARMED_SEED);
      expect(optionOf(seed)).toBe(1);
    }
    // Nobody else's seed is an armed one: a seed is a draw in [0, 1), negative for a child.
    expect(optionOf(0.39)).toBe(1);
    expect(optionOf(0.5)).toBe(2);
    expect(optionOf(0.9)).toBe(3);
    expect(kindOf({ look: LOOK.garrison, child: false, act: ACTS.walk, patrol: true })).toBe('patrol');
    expect(kindOf({ look: LOOK.garrison, child: false, act: ACTS.walk })).toBe('garrison');
    expect(NATURES.patrol!.map(([a]) => a).sort()).toEqual(['point', 'salute']);
    expect(men.length).toBe(PATROL_BEATS.length * 2);
    for (const f of men) {
      expect(['point', 'salute']).toContain(f.nature);
      expect(['point', 'salute']).toContain(f.second);
    }
  });

  it('walk their street from end to end and back, in file, turning about together', () => {
    folk.reset([], undefined, w.waterLevel);
    const ctx = quiet(w);
    const seen = pairs.map((p) => ({ lo: p.a.walk!.s, hi: p.a.walk!.s, turns: 0, dir: p.a.walk!.dir, far: 0, near: Infinity, apart: 0 }));
    for (let i = 0; i < 300 * 60; i++) {
      ctx.t += 1 / 60;
      folk.step(1 / 60, ctx);
      for (const [k, p] of pairs.entries()) {
        const [a, b] = [p.a.walk!, p.b.walk!];
        const x = seen[k]!;
        x.lo = Math.min(x.lo, a.s, b.s);
        x.hi = Math.max(x.hi, a.s, b.s);
        if (a.dir !== x.dir) {
          x.turns++;
          x.dir = a.dir;
        }
        const gap = Math.abs(a.s - b.s);
        x.far = Math.max(x.far, gap);
        x.near = Math.min(x.near, gap);
        if (a.dir !== b.dir) x.apart++;
        expect(a.seg).toBe(b.seg);
      }
    }
    for (const [k, p] of pairs.entries()) {
      const x = seen[k]!;
      const len = s.routeLength(p.a.walk!.seg);
      console.log(`${p.beat.name}: ${len.toFixed(0)} m, walked ${x.lo.toFixed(1)} to ${x.hi.toFixed(1)}, ${x.turns} turns, ${x.near.toFixed(2)} to ${x.far.toFixed(2)} m apart, ${x.apart} steps facing different ways`);
      expect(x.lo, p.beat.name).toBeLessThan(1);
      expect(x.hi, p.beat.name).toBeGreaterThan(len - 1);
      expect(x.turns, p.beat.name).toBeGreaterThanOrEqual(2);
      // In file: never on top of each other, never strung out; and one never walks on alone for long after a turn
      // (a far walker is stepped every few ticks).
      expect(x.near, p.beat.name).toBeGreaterThan(0.9);
      expect(x.far, p.beat.name).toBeLessThan(2);
      expect(x.apart, p.beat.name).toBeLessThan(x.turns * 12 + 1);
      // Both about and solid.
      expect(p.a.mover.active && p.b.mover.active, p.beat.name).toBe(true);
    }
  });

  it('wait for each other: a gull on its feet in the first one’s way stops both, and both go on when it has gone', () => {
    folk.reset([], undefined, w.waterLevel);
    const p = pairs[0]!;
    const ctx = quiet(w);
    for (let i = 0; i < 5 * 60; i++) folk.step(1 / 60, ctx);
    const lead = (p.a.walk!.s - p.b.walk!.s) * p.a.walk!.dir > 0 ? p.a : p.b;
    const tail = lead === p.a ? p.b : p.a;
    const at = lead.mover.pose;
    const gull = { pos: { e: at.e + Math.sin(at.heading) * 0.8, n: at.n + Math.cos(at.heading) * 0.8, h: at.h + 0.1 }, onFoot: true, afloat: false, vel: { e: 0, n: 0, h: 0 } };
    const s0 = [lead.walk!.s, tail.walk!.s];
    const withGull: MoverContext = { ...ctx, gull };
    for (let i = 0; i < 20 * 60; i++) folk.step(1 / 60, withGull);
    // Neither has walked through it or on without the other (the one behind may close up a little).
    expect(Math.abs(lead.walk!.s - s0[0]!)).toBeLessThan(0.9);
    expect(Math.abs(tail.walk!.s - s0[1]!)).toBeLessThan(0.9);
    expect(Math.abs(lead.walk!.s - tail.walk!.s)).toBeGreaterThan(0.6);
    // The gull gone, they are calm again within the minute and walk on together.
    for (let i = 0; i < 60 * 60; i++) folk.step(1 / 60, ctx);
    const s1 = [lead.walk!.s, tail.walk!.s];
    for (let i = 0; i < 10 * 60; i++) folk.step(1 / 60, ctx);
    expect(Math.abs(lead.walk!.s - s1[0]!)).toBeGreaterThan(5);
    expect(Math.abs(tail.walk!.s - s1[1]!)).toBeGreaterThan(5);
    expect(Math.abs(lead.walk!.s - tail.walk!.s)).toBeLessThan(2);
  });

  it('turn back together short of a file’s own ground, and are not about on it', () => {
    // Ground closed across the first beat, 20 m on from where they set out.
    const p = pairs[0]!;
    folk.reset([], undefined, w.waterLevel);
    const a0 = p.a.walk!;
    const len = s.routeLength(a0.seg);
    const on = s.routeAt(a0.seg, Math.max(0, Math.min(len, a0.s + a0.dir * 20)));
    const closed = [{ e: on.e, n: on.n, r: 8 }];
    folk.reset(closed, undefined, w.waterLevel);
    const ctx = quiet(w);
    let nearest = Infinity;
    let far = 0;
    for (let i = 0; i < 120 * 60; i++) {
      folk.step(1 / 60, ctx);
      for (const f of [p.a, p.b]) nearest = Math.min(nearest, Math.hypot(f.mover.pose.e - on.e, f.mover.pose.n - on.n));
      far = Math.max(far, Math.abs(p.a.walk!.s - p.b.walk!.s));
    }
    console.log(`closed ground: nearest ${nearest.toFixed(1)} m to its middle (8 m round), ${far.toFixed(2)} m apart at most`);
    expect(nearest).toBeGreaterThan(8);
    expect(far).toBeLessThan(2);
    // A pair whose beat begins on a file's ground is not about at all until it has walked out of it.
    const start = s.routeAt(a0.seg, a0.s);
    folk.reset([{ e: start.e, n: start.n, r: 6 }], undefined, w.waterLevel);
    folk.step(1 / 60, ctx);
    expect(p.a.walk!.inside && p.b.walk!.inside).toBe(true);
    expect(p.a.mover.active || p.b.mover.active).toBe(false);
    folk.reset([], undefined, w.waterLevel);
  });
});
