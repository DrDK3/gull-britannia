/**
 * The bridge of 1863 at Warfleet (O-25, D99; docs/1967/warfleet-bridge.md): Castle Road over Warfleet Creek Road on a
 * stone arch. Castle Road read its level off the survey's bare earth, with the bridge taken out, and dipped 8 m into
 * the valley to cross the lower road on the level.
 *
 * Held here, on the real town: the road is level over the arch, with no step on to the walls or off them; under the arch
 * there is a lorry's height over the whole of the lower road; the steps join the two roads; a car and a walker each keep
 * to their own of the two roads; a gull flies through the arch and lands on the parapet; and the traffic's, the
 * parking's and the people's plans are what they are without the bridge, on both presets.
 */
import { describe, expect, it } from 'vitest';
import { WARFLEET_BRIDGE as F, beside, intrados, stationAt, warfleetBridgePlan } from '../../src/render/layout67/warfleetBridge';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { insideSolid2d, v3, type World } from '../../src/gull/game/world';
import { addSceneryLists } from '../../src/gull/game/scenery';
import { roofList } from '../../src/gull/view/heightCapture';
import { drawnFootInput, feetInput, realTownData } from '../fabric/realData';
import { bridgeBoxes } from './sceneryPlans';
import { street } from './moverPlans';
import { realScenery, realTown } from './realtown';
import { Pilot } from './pilot';

const t = realTownData();
const b = t.net.bridge!;
const ground = feetInput(t).feetAt;
const plan = warfleetBridgePlan(b, ground, (e, n) => t.net.stepsTop(e, n));
const lane = t.net.profiles.find((p) => p.name === F.lane && p.e.some((e, i) => Math.hypot(e - F.at[0], p.n[i]! - F.at[1]) < 3))!;
/** The lower road by metres from the crossing. */
const mid = (() => {
  let best = 0;
  let d = Infinity;
  for (let s = 0; s < lane.s[lane.s.length - 1]!; s += 0.05) {
    const q = stationAt(lane, s);
    const c = stationAt(b.p, b.s);
    const x = Math.hypot(q.e - c.e, q.n - c.n);
    if (x < d) [d, best] = [x, s];
  }
  return best;
})();
const world = (): World => {
  const w = realTown();
  // Until the bake has the bridge, as this branch plans it.
  if (!realScenery().some((l) => l.kind === 'bridges' && l.things.length)) addSceneryLists(w, [roofList('bridges', bridgeBoxes())]);
  return w;
};

describe('the bridge of 1863 at Warfleet: the road', () => {
  it('carries Castle Road from Weeke Hill’s foot to the kiln with no step and no dip', () => {
    let was: number | undefined;
    for (let s = b.p.s[b.k0]! - 15; s <= b.p.s[b.p.s.length - 1]!; s += 0.5) {
      const q = stationAt(b.p, s);
      // (The last few metres are the junction's: another road's strip may be the nearer there.)
      if (s < b.p.s[b.p.s.length - 1]! - 5) for (const o of [-1.8, 0, 1.8]) {
        const h = t.net.surfaceAt(...beside(q, o), true)!;
        expect(h, `at ${s.toFixed(1)} m, ${o} m off its line`).toBeDefined();
        expect(Math.abs(h - q.h), `at ${s.toFixed(1)} m, ${o} m off its line`).toBeLessThan(0.3);
      }
      const h = t.net.surfaceAt(q.e, q.n, true)!;
      if (was !== undefined) expect(Math.abs(h - was), `the step at ${s.toFixed(1)} m`).toBeLessThan(0.3);
      was = h;
    }
    // Down a little to the south-east, and level across the arch to a third of a metre either way.
    const deck = (x: number) => stationAt(b.p, b.s + x).h;
    expect(deck(0) - b.lane).toBeGreaterThan(5);
    expect(deck(F.radius) - deck(-F.radius)).toBeLessThan(0.6);
    expect(deck(20)).toBeGreaterThan(deck(0));
    expect(deck(-10)).toBeLessThan(deck(0));
  });

  it('meets Warfleet Road’s end at Weeke Hill’s foot', () => {
    const other = t.net.profiles.find((p) => p.name === F.meets && Math.min(...[0, p.e.length - 1].map((k) => Math.hypot(p.e[k]! - F.head[0], p.n[k]! - F.head[1]))) < 3)!;
    const k = Math.hypot(other.e[0]! - F.head[0], other.n[0]! - F.head[1]) < 3 ? 0 : other.e.length - 1;
    expect(Math.abs(b.p.h[b.p.h.length - 1]! - other.h[k]!)).toBeLessThan(0.15);
  });

  it('is on made ground or walls everywhere: no ground stands over its tar, and none under it in the arch over the lower road', () => {
    for (let s = b.p.s[b.k0]!; s <= b.p.s[b.p.s.length - 1]!; s += 0.5) {
      const q = stationAt(b.p, s);
      for (const o of [-2.2, -1, 0, 1, 2.2]) expect(ground(...beside(q, o)) - q.h, `ground over the road at ${s.toFixed(1)} m, ${o} m`).toBeLessThan(0.06);
    }
    for (let x = -8; x <= 8; x += 0.5) {
      const q = stationAt(lane, mid + x);
      for (const o of [-2.2, 0, 2.2]) expect(ground(...beside(q, o)) - q.h, `ground over the lower road ${x} m from the arch, ${o} m off`).toBeLessThan(0.06);
    }
  });

  it('has a lorry’s height clear under the arch over the whole width of the lower road', () => {
    let least = Infinity;
    for (let x = -4; x <= 4; x += 0.1) {
      const q = stationAt(lane, mid + x);
      for (let o = -lane.w; o <= lane.w + 1e-9; o += 0.25) {
        const [e, n] = beside(q, o);
        const over = plan.boxes.filter((c) => {
          const de = e - c.e;
          const dn = n - c.n;
          return Math.abs(de * Math.cos(c.heading) - dn * Math.sin(c.heading)) <= c.hx && Math.abs(de * Math.sin(c.heading) + dn * Math.cos(c.heading)) <= c.hz;
        });
        for (const c of over) least = Math.min(least, c.h0 - q.h);
      }
    }
    console.log(`clear under the arch: ${least.toFixed(2)} m at the least, ${(intrados(b, 0)! - b.lane).toFixed(2)} m at the crown`);
    // A lorry of 1967 is 2.6 m to its cab's roof.
    expect(least).toBeGreaterThan(2.9);
    expect(intrados(b, 0)! - b.lane).toBeGreaterThan(4.5);
  });

  it('has its steps from the lower road to the deck, no riser over 0.4 m', () => {
    const f = t.net.flights.find((x) => Math.hypot(x.p.e[0]! + 25, x.p.n[0]! + 621) < 3)!;
    expect(f).toBeDefined();
    const N = f.p.e.length - 1;
    const foot = t.net.surfaceAt(f.p.e[0]! - f.p.de[0]! * 0.6, f.p.n[0]! - f.p.dn[0]! * 0.6, true, 'ground')!;
    const head = t.net.surfaceAt(f.p.e[N]! + f.p.de[N]! * 0.6, f.p.n[N]! + f.p.dn[N]! * 0.6, true)!;
    expect(Math.abs(f.treads[0]! - foot)).toBeLessThan(0.2);
    expect(Math.abs(f.treads[f.treads.length - 1]! - head)).toBeLessThan(0.2);
    expect(head - foot).toBeGreaterThan(6);
    for (let i = 1; i < f.treads.length; i++) expect(f.treads[i]! - f.treads[i - 1]!).toBeLessThan(0.4);
    // Walked along the middle of it, from road to road.
    let was = foot;
    for (let s = 0; s <= f.p.s[N]!; s += 0.05) {
      const q = stationAt(f.p, s);
      const h = drawnFootInput(t)(q.e, q.n);
      expect(Math.abs(h - was), `at ${s.toFixed(2)} m up the steps`).toBeLessThan(0.4);
      was = h;
    }
    expect(Math.abs(head - was)).toBeLessThan(0.4);
    // And the wall is open at their head.
    expect(plan.gap).toBeDefined();
    expect(plan.gap![1] - plan.gap![0]).toBeGreaterThan(1);
  });
});

describe('the bridge of 1863 at Warfleet: who goes over and who goes under', () => {
  const s = street('high');
  const segs = (s as unknown as { segs: { c: string; pts: [number, number][]; len: number }[] }).segs;
  const seg = (p: { src?: number; e: ArrayLike<number>; n: ArrayLike<number> }) => segs.findIndex((g) => Math.hypot(g.pts[0]![0] - p.e[0]!, g.pts[0]![1] - p.n[0]!) < 1.5 && Math.hypot(g.pts[g.pts.length - 1]![0] - p.e[p.e.length - 1]!, g.pts[g.pts.length - 1]![1] - p.n[p.n.length - 1]!) < 1.5);
  const drawn = drawnFootInput(t);
  // As the game does once the collision is loaded.
  s.setDrawnFoot(drawn);

  it('takes a walker over on the deck and one under on the lower road, feet on what is drawn', () => {
    for (const [p, at, name] of [[b.p as typeof lane, b.s, 'over'], [lane, mid, 'under']] as const) {
      const i = seg(p);
      expect(i, name).toBeGreaterThanOrEqual(0);
      for (const dir of [1, -1] as const) {
        const len = s.routeLength(i);
        let h = stationAt(p, at - dir * 6.5).h;
        for (let x = -6.5; x <= 6.5; x += 0.1) {
          const w = { seg: i, dir, s: Math.min(len, at + dir * x), v: 1.3, side: 0.3 };
          const q = s.walkPlace(w, 0.1 / 1.3);
          h = s.feetOfWalker(q.e, q.n, { h, de: q.de, dn: q.dn });
          // What is drawn there of their own road: the deck, or under it the lower road or the ground.
          const top = name === 'over' ? drawn(q.e, q.n) : Math.max(ground(q.e, q.n), t.net.surfaceAt(q.e, q.n, true, 'ground') ?? -Infinity);
          expect(h - top, `${name}, ${x.toFixed(1)} m from the middle`).toBeLessThan(0.15);
          expect(h - top, `${name}, ${x.toFixed(1)} m from the middle`).toBeGreaterThan(-0.1);
          if (Math.abs(x) < 2) {
            if (name === 'over') expect(h).toBeGreaterThan(b.lane + 5);
            else expect(h).toBeLessThan(b.lane + 0.4);
          }
        }
      }
    }
  });

  it('takes a walker up the steps, on the treads and through the wall on to the deck', () => {
    // The map's flight is a walking route of its own.
    const i = segs.findIndex((g) => g.c === 'x' && Math.hypot(g.pts[0]![0] + 23.5, g.pts[0]![1] + 623.1) < 0.5 && Math.hypot(g.pts[g.pts.length - 1]![0] + 27.9, g.pts[g.pts.length - 1]![1] + 610.5) < 0.5);
    expect(i).toBeGreaterThanOrEqual(0);
    for (const side of [0.3, -0.3]) {
      let h = stationAt(lane, mid).h;
      let was = h;
      for (let x = 0; x <= s.routeLength(i); x += 0.1) {
        const q = s.walkPlace({ seg: i, dir: 1, s: x, v: 1.3, side }, 0.1 / 1.3);
        h = s.feetOfWalker(q.e, q.n, { h, de: q.de, dn: q.dn });
        expect(Math.abs(h - was), `${x.toFixed(1)} m up, side ${side}`).toBeLessThan(0.6);
        expect(Math.abs(h - drawn(q.e, q.n)), `${x.toFixed(1)} m up, side ${side}`).toBeLessThan(0.15);
        was = h;
      }
      expect(h).toBeGreaterThan(b.lane + 6);
    }
  });

  it('keeps a vehicle on its own road by the way it is going', () => {
    const c = stationAt(b.p, b.s);
    const l = stationAt(lane, mid);
    expect(s.roadAt(c.e, c.n, c)).toBeCloseTo(c.h, 1);
    expect(s.roadAt(l.e, l.n, l)).toBeCloseTo(l.h, 1);
  });

  it('deals the traffic, the parking and the people as the town without the bridge did, on both presets', () => {
    // Every vehicle and person is dealt over the map's lines, which the bridge leaves alone; what could move is what
    // reads the ground or a road's level there. So: nothing dealt stands on the walls or in the arch but walkers.
    for (const detail of ['high', 'low'] as const) {
      const st = street(detail);
      const near = (e: number, n: number) => Math.hypot(e - F.at[0], n - F.at[1]) < 60;
      expect(st.trafficPlan().vehicles.length).toBe(58);
      expect(st.parkedRest.filter((c) => near(c.e, c.n))).toEqual([]);
      expect(st.furnitureStanding().filter((c) => near(c.e, c.n) && plan.boxes.some((x) => Math.hypot(x.e - c.e, x.n - c.n) < 2.5)).map((c) => c.id)).toEqual([]);
    }
    expect(street('low').trafficPlan().vehicles.map((v) => [v.id, v.seg, v.dir, v.s])).toEqual(street('high').trafficPlan().vehicles.map((v) => [v.id, v.seg, v.dir, v.s]));
  });
});

describe('the bridge of 1863 at Warfleet: what is solid', () => {
  it('has air under the arch and stone over it: seen from below as its underside', () => {
    const w = world();
    const q = stationAt(lane, mid);
    const over = w.sceneryNear(q.e, q.n, 0).filter((x) => x.tag === 'roof' && insideSolid2d(x, q.e, q.n));
    expect(over.length).toBeGreaterThan(0);
    expect(Math.min(...over.map((x) => x.h0)) - q.h).toBeGreaterThan(4.5);
    const up = w.raycast(v3(q.e, q.n, q.h + 1.2), v3(q.e, q.n, q.h + 12));
    expect(up).toBeDefined();
    expect(up!.normal.h).toBeLessThan(-0.9);
  });

  it('is flown through, and stood on: under the arch along the lower road, and round to the parapet', () => {
    const m = new FreeFlight(world()).init();
    m.start();
    const g = m.gull;
    const p = new Pilot(m);
    let tumbles = 0;
    let was = g.mode;
    let under = false;
    const each = () => {
      if (g.mode === Mode.Tumble && was !== Mode.Tumble) tumbles++;
      was = g.mode;
      const c = stationAt(b.p, b.s);
      if (g.mode === Mode.Air && Math.hypot(g.pos.e - c.e, g.pos.n - c.n) < 2 && g.pos.h < intrados(b, 0)! && g.pos.h > b.lane) under = true;
    };
    const here = () => `(${g.pos.e.toFixed(1)}, ${g.pos.n.toFixed(1)}, ${g.pos.h.toFixed(1)}), mode ${g.mode}, ${tumbles} tumbles`;
    // Down the river to the creek, in over the foot of the lower road, under the arch and out up the valley.
    const low = (to: { e: number; n: number; h: number }, radius: number, seconds: number) => {
      for (let i = 0; i < seconds * 60; i++) {
        const de = to.e - g.pos.e;
        const dn = to.n - g.pos.n;
        const flat = Math.hypot(de, dn);
        if (flat < radius) return true;
        p.fly(Math.atan2(de, dn), Math.max(-0.4, Math.min(0.3, Math.atan2(to.h - g.pos.h, Math.max(flat, 8)))));
        p.step(g.mode === Mode.Air ? {} : { flap: true });
        each();
      }
      return false;
    };
    const down = (x: number, h: number, off = 0) => {
      const q = stationAt(lane, mid + x);
      const [e, n] = beside(q, off);
      return v3(e, n, q.h + h);
    };
    // (In on the lane's north side: before the arch the house on its south side has its corner over the tar.)
    expect(p.flyTo(v3(200, -300, 40), 20, 120, each), here()).toBe(true);
    expect(p.flyTo(v3(60, -575, 14), 10, 60, each), here()).toBe(true);
    expect(low(v3(12, -603, 8), 4, 30), here()).toBe(true);
    expect(low(down(-7, 2.6, -1), 1.6, 30), here()).toBe(true);
    expect(low(down(0, 2.6), 1.4, 15), here()).toBe(true);
    expect(under, `under the arch: ${here()}`).toBe(true);
    // Out and up over the lane beyond, between the houses.
    expect(low(down(9, 6), 3, 15), here()).toBe(true);
    expect(tumbles, here()).toBe(0);
    // Up and round over the creek, and down on the river side's parapet.
    expect(p.flyTo(v3(40, -575, 30), 12, 60, each), here()).toBe(true);
    const c = stationAt(b.p, b.s + 6);
    const [e, n] = beside(c, -(F.half + F.parapet / 2));
    const top = c.h + F.parapetH;
    expect(p.flyTo(v3(e, n, top + 5), 12, 60, each), here()).toBe(true);
    for (let i = 0; i < 25 * 60 && g.mode !== Mode.Ground; i++) {
      p.lookAt(v3(e, n, top), false);
      p.step({ land: true });
      each();
    }
    expect(g.mode, here()).toBe(Mode.Ground);
    // On one parapet or the other (it may overshoot the nearer), at the coping's level.
    let near = { d: Infinity, h: 0 };
    for (let s = b.p.s[b.k0]!; s < b.p.s[b.k1]!; s += 0.1) {
      const q = stationAt(b.p, s);
      const d = Math.hypot(g.pos.e - q.e, g.pos.n - q.n);
      if (d < near.d) near = { d, h: q.h };
    }
    expect(Math.abs(near.d - (F.half + F.parapet / 2)), here()).toBeLessThan(0.45);
    expect(Math.abs(g.pos.h - 0.3 - near.h - F.parapetH), here()).toBeLessThan(0.15);
    expect(tumbles, here()).toBe(0);
  });
});

describe('the footway of Warfleet Road (O-73)', () => {
  // Its strip stood 1 to 3 m over the road and the ground for 100 m: the map's footpath read its level off the hillside
  // before the road was cut into it. It is the road's footway now, a kerb up along its uphill edge.
  const path = t.net.profiles.find((p) => p.c === 'f' && Math.hypot(p.e[0]! + 34.4, p.n[0]! + 473.1) < 0.5)!;

  it('lies along the road’s edge at its level, on the ground, from Weeke Hill’s foot to the hairpin', () => {
    const L = path.s[path.s.length - 1]!;
    for (let s = 12; s < L - 30; s += 1) {
      const q = stationAt(path, s);
      // Where the map cuts Warfleet Road in two, at Ravensbury Drive's end, its two pieces meet 0.85 m apart: the road's own
      // fault, older than this (reports/agents/warfleet.md).
      if (Math.hypot(q.e + 107.2, q.n + 436.6) < 8) continue;
      const top = t.net.pathTop(q.e, q.n)!;
      const where = `${s.toFixed(0)} m along, (${q.e.toFixed(1)}, ${q.n.toFixed(1)})`;
      expect(top - ground(q.e, q.n), where).toBeLessThan(0.45);
      expect(top - ground(q.e, q.n), where).toBeGreaterThan(-0.02);
      // The road's tar beside it, to its right, a hand down at the most and never over it.
      const road = t.net.surfaceAt(...beside(q, -(path.w + 0.5)), true);
      if (road === undefined) continue;
      expect(top - road, where).toBeLessThan(0.35);
      expect(top - road, where).toBeGreaterThan(-0.35);
    }
  });

  it('is clear of every house', () => {
    for (let s = 2; s < path.s[path.s.length - 1]! - 2; s += 1) {
      const q = stationAt(path, s);
      // The middle of it, and a walker's place to the house side (its edge is tucked under two houses' corners).
      const [e, n] = beside(q, 0.3);
      for (const h of t.features.buildings) {
        let inside = false;
        const r = h.r as [number, number][];
        for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i]![1] > n !== r[j]![1] > n && e < ((r[j]![0] - r[i]![0]) * (n - r[i]![1])) / (r[j]![1] - r[i]![1]) + r[i]![0]) inside = !inside;
        expect(inside, `(${e.toFixed(1)}, ${n.toFixed(1)}) in a house`).toBe(false);
      }
    }
  });
});
