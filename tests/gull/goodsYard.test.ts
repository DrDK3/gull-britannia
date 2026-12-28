/**
 * Kingswear's goods yard at work (the owner, 28 December 2026; docs/1967/kingswear-yard.md): the shunt and the goods
 * trains (src/gull/game/goodsYard.ts) beside the passenger timetable (trains.ts), on the real railway.
 *
 * Held here: no passenger train is a second late or early for it, in any file; in an hour on each of twenty seeds no
 * goods vehicle comes near a passenger one, nor two goods rakes near each other; every vehicle is on the rails as drawn,
 * coupled buffers meet, the crossing's gates are shut to the road under a goods train; the rake waits for a gull on the
 * rails; a gull rides a wagon and is put off where a train's rider is; the envelope is clear of what stands in the yard
 * and of every person; and the men and the lorry are the same on both presets.
 */
import { describe, expect, it } from 'vitest';
import { FreeFlight, GOODS_PLACE } from '../../src/gull/game/free';
import { GoodsYard, type GoodsKind, type GoodsRake } from '../../src/gull/game/goodsYard';
import { Mode } from '../../src/gull/game/gull';
import type { Mover, MoverContext } from '../../src/gull/game/movers';
import { machineSolids, plantList } from '../../src/gull/game/plant';
import { listSolids } from '../../src/gull/game/scenery';
import { RailPath, type Trains } from '../../src/gull/game/trains';
import { COAL_LORRY, GOODS_HANDS, GOODS_HANDS_GROUP, GOODS_PLANT, GOODS_THINGS, LOADING_GAUGE } from '../../src/render/layout67/goodsPlan';
import { kingswearTrackPlan } from '../../src/render/layout67/kingswearTrack';
import { realTownData } from '../fabric/realData';
import { street } from './moverPlans';
import { Pilot } from './pilot';
import { realScenery, realTown } from './realtown';
import { addGoods, addTrains } from './trainPlans';

const ctx = (t: number, emit: MoverContext['emit'] = () => {}): MoverContext => ({ t, waterLevel: 0, emit }) as unknown as MoverContext;
const solid = (d: { movers: Mover[] }) => d.movers.filter((m) => m.solid && m.kind !== 'gate' && !m.group?.includes('doors'));
/** The gap between two vehicles' ends on the plan: each as its centre line, less half a width each side (m). */
function apart(a: Mover, b: Mover, la: number, lb: number): number {
  const ends = (m: Mover, l: number) => [-0.5, -0.25, 0, 0.25, 0.5].map((f) => [m.pose.e + Math.sin(m.pose.heading) * l * f, m.pose.n + Math.cos(m.pose.heading) * l * f] as const);
  let d = Infinity;
  for (const p of ends(a, la)) for (const q of ends(b, lb)) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1]));
  return d;
}
const lengthOf = (m: Mover) => GoodsYard.len(m.kind as GoodsKind | 'loco');
const units = (r: GoodsRake) => r.cars.map((c) => c.mover);

describe('the goods yard and the timetable', () => {
  it('moves no passenger train by a step, in any file', () => {
    for (const id of ['free', 'm1', 'm2', 'm3', 'm6']) {
      for (const seed of [1, 5, 9]) {
        const run = (yard: boolean) => {
          const tr = addTrains(undefined, seed);
          const g = yard ? addGoods(undefined, tr, seed, id) : undefined;
          const legs: string[] = [];
          let leg = '';
          for (let i = 0; i < 3600 * 10; i++) {
            const c = ctx(i / 10);
            tr.step(0.1, c);
            g?.step(0.1, c);
            if (tr.leg !== leg) legs.push(`${i}:${(leg = tr.leg)}:${tr.rake?.head.toFixed(4)}`);
          }
          return legs;
        };
        expect(run(true), `${id} ${seed}`).toEqual(run(false));
      }
    }
  });

  it('keeps clear for an hour on twenty seeds: goods from passenger, rake from rake; and a train comes and goes', () => {
    let nearest = Infinity;
    let own = Infinity;
    let hand = Infinity;
    const phases = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const tr = addTrains(undefined, seed);
      const g = addGoods(undefined, tr, seed);
      for (let i = 0; i < 3600 * 5; i++) {
        const c = ctx(i / 5);
        tr.step(0.2, c);
        g.step(0.2, c);
        phases.add(g.phase);
        if (i % 3) continue;
        const gs = solid(g);
        for (const a of gs) for (const b of solid(tr)) if (Math.hypot(a.pose.e - b.pose.e, a.pose.n - b.pose.n) < 40 + nearest) nearest = Math.min(nearest, apart(a, b, lengthOf(a), 20));
        for (let x = 0; x < gs.length; x++) for (let y = x + 1; y < gs.length; y++) own = Math.min(own, Math.hypot(gs[x]!.pose.e - gs[y]!.pose.e, gs[x]!.pose.n - gs[y]!.pose.n) - (lengthOf(gs[x]!) + lengthOf(gs[y]!)) / 2);
      }
      hand = Math.min(hand, ...g.kept);
    }
    console.info(`goods yard: nearest a passenger train's centre line ${nearest.toFixed(2)} m, buffers of any two of its own ${own.toFixed(3)} m, least time in hand over the lead ${hand.toFixed(0)} s`);
    // Beside each other on neighbouring roads the centre lines are 3.2 m apart; nearer than 3 m is a collision.
    expect(nearest).toBeGreaterThan(3);
    // (Coupled on a curve, two middles are nearer than their lengths along it.)
    expect(own).toBeGreaterThan(-0.2);
    expect(hand).toBeGreaterThan(60);
    for (const p of ['arriving', 'work', 'ready', 'leaving']) expect(phases, p).toContain(p);
  });

  it('is still in the files whose own ground it is not', () => {
    for (const id of ['m2', 'm5', 'm6', 'm7', 'm8']) {
      const tr = addTrains(undefined, 3);
      const g = addGoods(undefined, tr, 3, id);
      const was = solid(g).map((m) => [m.pose.e, m.pose.n]);
      for (let i = 0; i < 6000; i++) {
        tr.step(0.1, ctx(i / 10));
        g.step(0.1, ctx(i / 10));
      }
      expect(solid(g).map((m) => [m.pose.e, m.pose.n]), id).toEqual(was);
    }
  });
});

/** A seed and a time at which the yard is doing what `want` asks. */
function when(want: (g: GoodsYard, tr: Trains) => boolean, world?: Parameters<typeof addTrains>[0], seeds = 12): { tr: Trains; g: GoodsYard; seed: number } {
  for (let seed = 1; seed <= seeds; seed++) {
    const tr = addTrains(undefined, seed);
    const g = addGoods(undefined, tr, seed);
    for (let i = 0; i < 3000 * 10; i++) {
      if (want(g, tr)) {
        world?.movers.add(tr);
        world?.movers.add(g);
        return { tr, g, seed };
      }
      tr.step(0.1, ctx(i / 10));
      g.step(0.1, ctx(i / 10));
    }
  }
  throw new Error('no such time');
}
const speed = (r: { v: number }) => Math.abs(r.v);

describe('the stock on the rails', () => {
  it('stands every vehicle on the rails as drawn, its coupled buffers met, and shuts the gates under a goods train', () => {
    const t = realTownData();
    const roads = kingswearTrackPlan(t.features.railway!.lines).roads.map((r) => new RailPath(r.line, () => 0));
    const tr = addTrains(undefined, 1);
    const g = addGoods(undefined, tr, 1);
    let worst = 0;
    let gap = 0;
    let shut = true;
    for (let i = 0; i < 3300 * 5; i++) {
      tr.step(0.2, ctx(i / 5));
      g.step(0.2, ctx(i / 5));
      if (g.wantsGates()) shut = shut && tr.alsoShut!();
      if (i % 25) continue;
      for (const r of g.rakes) {
        for (const m of units(r)) if (m.solid && m.pose.n < 560) worst = Math.max(worst, Math.min(...roads.map((p) => p.project(m.pose.e, m.pose.n).d)));
        for (let k = 1; k < r.cars.length; k++) {
          const [a, b] = [units(r)[k - 1]!, units(r)[k]!];
          if (a.solid && b.solid) gap = Math.max(gap, Math.abs(Math.hypot(a.pose.e - b.pose.e, a.pose.n - b.pose.n) - (lengthOf(a) + lengthOf(b)) / 2));
        }
      }
    }
    expect(worst).toBeLessThan(0.25);
    expect(gap).toBeLessThan(0.2);
    expect(shut).toBe(true);
  });

  it('stops for a gull on its feet on the rails, and goes on when it has gone', () => {
    const w = realTown();
    const { g } = when((y) => y.doing === 'draw' && y.rakes.some((r) => speed(r) > 1), w);
    const rake = g.rakes.find((r) => speed(r) > 1)!;
    const m = new FreeFlight(w).init();
    m.start();
    const at = rake.path.at((rake.way > 0 ? g.hi(rake) : rake.lo) + rake.way * 16);
    const put = () => {
      m.gull.pos = { e: at.e, n: at.n, h: w.footAt(at.e, at.n) };
      m.gull.mode = Mode.Ground;
      m.gull.vel = { e: 0, n: 0, h: 0 };
    };
    const p = new Pilot(m);
    // It whistles, stands off, and after nine seconds comes on at a walk (as the trains do).
    let stood = 0;
    for (let i = 0; i < 13 * 60 && stood < 3 * 60; i++) {
      put();
      p.step();
      if (speed(rake) < 0.05) stood++;
    }
    expect(stood / 60).toBeGreaterThan(2.9);
    for (const u of units(rake)) expect(Math.hypot(u.pose.e - at.e, u.pose.n - at.n) - lengthOf(u) / 2).toBeGreaterThan(3);
    m.gull.pos = { e: at.e - 60, n: at.n + 40, h: 40 };
    m.gull.mode = Mode.Air;
    let moved = false;
    for (let i = 0; i < 40 * 60; i++) {
      m.gull.pos = { e: at.e - 60, n: at.n + 40, h: 40 };
      p.step();
      moved ||= speed(rake) > 0.5;
    }
    expect(moved).toBe(true);
  });

  it('carries a gull on a wagon of the train that leaves, and puts it off before the tunnel', () => {
    const w = realTown();
    const { g } = when((y) => y.phase === 'leaving', w);
    const m = new FreeFlight(w).init();
    m.start();
    const van = g.movers.find((x) => x.solid && x.kind === 'brake')!;
    const p = new Pilot(m);
    const top = van.topAt(van.pose.e, van.pose.n)!;
    m.gull.pos = { e: van.pose.e, n: van.pose.n, h: top };
    m.gull.vel = { e: 0, n: 0, h: 0 };
    m.gull.mode = Mode.Ground;
    let rode = 0;
    let off = 0;
    for (let i = 0; i < 12 * 60 * 60 && off < 120; i++) {
      const was = { ...m.gull.pos };
      p.step();
      if (m.gull.riding?.mover?.tag === 'train') rode += Math.hypot(m.gull.pos.e - was.e, m.gull.pos.n - was.n);
      off = m.gull.riding?.mover?.tag === 'train' ? 0 : off + 1;
    }
    console.info(`goods yard: rode ${rode.toFixed(0)} m, put off at (${m.gull.pos.e.toFixed(0)}, ${m.gull.pos.n.toFixed(0)})`);
    expect(rode).toBeGreaterThan(50);
    expect(w.edgeRoom(m.gull.pos.e, m.gull.pos.n)).toBeGreaterThan(0);
  });
});

describe('what stands in the yard', () => {
  const t = realTownData();
  const roads = kingswearTrackPlan(t.features.railway!.lines).roads.map((r) => new RailPath(r.line, () => 0));
  roads.push(addGoods(undefined, addTrains(undefined, 1)).W);
  const off = (e: number, n: number) => Math.min(...roads.map((p) => p.project(e, n).d));

  it('keeps 2.5 m from every road to 4.2 m over the rail, and has ground under it', () => {
    for (const [id, x] of Object.entries(GOODS_THINGS)) {
      if (id === 'weighbridge') continue; // level with the setts
      const [s, c] = [Math.sin((x.bearing * Math.PI) / 180), Math.cos((x.bearing * Math.PI) / 180)];
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
        const [e, n] = [x.e + (c * a * x.w) / 2 + (s * b * x.l) / 2, x.n - (s * a * x.w) / 2 + (c * b * x.l) / 2];
        expect(off(e, n), id).toBeGreaterThan(2.5);
        expect(Math.abs(t.groundAt(e, n) - t.groundAt(x.e, x.n)), `${id}: level ground`).toBeLessThan(0.45);
      }
    }
    expect(off(LOADING_GAUGE.e, LOADING_GAUGE.n) - LOADING_GAUGE.radius).toBeGreaterThan(2.5);
    for (const b of GOODS_PLANT.flatMap((m) => machineSolids(m).boxes)) {
      if (b.h0 > t.groundAt(b.e, b.n) + 4.6) continue;
      for (const a of [-1, 1]) for (const d of [-1, 1]) {
        const [s, c] = [Math.sin(b.heading), Math.cos(b.heading)];
        expect(off(b.e + c * a * b.hx + s * d * b.hz, b.n - s * a * b.hx + c * d * b.hz), 'the crane').toBeGreaterThan(2.5);
      }
    }
    const [s, c] = [Math.sin((COAL_LORRY.bearing * Math.PI) / 180), Math.cos((COAL_LORRY.bearing * Math.PI) / 180)];
    for (const a of [-1.15, 1.15]) for (const b of [-3, 3]) expect(off(COAL_LORRY.e + c * a + s * b, COAL_LORRY.n - s * a + c * b), 'the lorry').toBeGreaterThan(2.5);
  });

  it('has its men the last of the street, the same on both presets, on open ground 2.6 m from every road', () => {
    const men = (d: 'high' | 'low') => street(d).peoplePlan().standing.slice(-GOODS_HANDS.length);
    expect(men('low')).toEqual(men('high'));
    men('high').forEach((m, i) => {
      const x = GOODS_HANDS[i]!;
      expect([m.e, m.n, m.group]).toEqual([x.e, x.n, GOODS_HANDS_GROUP + x.group]);
      for (const y of Object.values(GOODS_THINGS)) if (y.h > 0.1) expect(Math.hypot(y.e - m.e, y.n - m.n), x.role).toBeGreaterThan(Math.min(y.w, y.l) / 2 + 0.4);
      for (const b of GOODS_PLANT.flatMap((q) => machineSolids(q).boxes)) if (b.h0 < m.h + 2) expect(Math.hypot(b.e - m.e, b.n - m.n), x.role).toBeGreaterThan(Math.max(b.hx, b.hz) + 0.3);
      expect(Math.abs(realTown().footAt(m.e, m.n) - m.h), `${x.role}: feet`).toBeLessThan(0.15);
    });
    // Nobody of the whole street within 2.6 m of a road of the yard, or in what stands there.
    for (const m of street('high').peoplePlan().standing) {
      if (Math.hypot(m.e - 130, m.n - 180) > 170) continue;
      const d = Math.min(...roads.map((p) => p.project(m.e, m.n).d));
      expect(d, `${m.group} at (${m.e.toFixed(1)}, ${m.n.toFixed(1)})`).toBeGreaterThan(2.6);
    }
  });

  it('has nobody walking on the yard’s roads: every walker’s way keeps 2.4 m from them, on both presets', () => {
    let near = 0;
    for (const d of ['high', 'low'] as const) {
      const s = street(d);
      for (const w of s.peoplePlan().walkers) {
        for (let x = 0; x < 400; x += 1) {
          const p = s.routeAt(w.seg, x);
          // The yard and the wharf: south of the bridge, on the river's side of Fore Street and its footbridge.
          if (p.e < 60 || p.n < 90 || p.n > 400 || Math.hypot(p.e - 130, p.n - 180) > 260) continue;
          const goods = roads.at(-1)!.project(p.e, p.n);
          if (goods.s > 5 && goods.s < 290 && goods.d < 30) near++;
          if (goods.s > 5 && goods.s < 290) expect(goods.d, `at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`).toBeGreaterThan(2.4);
        }
      }
    }
    expect(near).toBeGreaterThan(0);
  });

  it('parks the coal merchant’s lorry by the bays on both presets', () => {
    for (const d of ['high', 'low'] as const) expect(street(d).parkedRest.filter((p) => p.id === 'coal' && Math.hypot(p.e - COAL_LORRY.e, p.n - COAL_LORRY.n) < 0.1).length, d).toBe(1);
  });

  it('is flown through low, among the wagons, and a gull stands on the crane’s house', () => {
    const w = realTown();
    if (!realScenery().some((l) => l.kind === 'goods-plant')) w.addScenery(listSolids(plantList(GOODS_PLANT, 'goods-plant')));
    const tr = addTrains(w, 2);
    addGoods(w, tr, 2);
    const m = new FreeFlight(w).init();
    m.start();
    const heard: string[] = [];
    const say = m.say.bind(m);
    m.say = (who, text, dur, pri) => {
      heard.push(text);
      say(who, text, dur, pri);
    };
    const p = new Pilot(m);
    expect(p.takeOff()).toBe(true);
    expect(p.flyTo({ e: 60, n: 150, h: 14 }, 12, 120)).toBe(true);
    expect(p.flyTo({ e: 118, n: 172, h: 9 }, 9, 40)).toBe(true);
    expect(p.flyTo({ e: 178, n: 236, h: 9 }, 9, 40)).toBe(true);
    for (let i = 0; i < 60 * 30 && !heard.includes(GOODS_PLACE.line); i++) p.step({ forward: true });
    expect(heard).toContain(GOODS_PLACE.line);
    expect(GOODS_PLACE.line.length).toBeLessThan(140);
    const c = GOODS_PLANT[0]!;
    const house = machineSolids(c).boxes.filter((b) => b.h0 < c.base + 3).sort((a, b) => b.h1 - a.h1)[0]!;
    m.gull.pos = { e: house.e, n: house.n, h: house.h1 + 0.3 };
    m.gull.vel = { e: 0, n: 0, h: 0 };
    m.gull.mode = Mode.Ground;
    for (let i = 0; i < 60; i++) p.step();
    expect(m.gull.pos.h).toBeGreaterThan(house.h1 - 0.1);
    expect(m.gull.pos.h).toBeLessThan(house.h1 + 0.5);
    expect(m.gull.mode).toBe(Mode.Ground);
  });
});
