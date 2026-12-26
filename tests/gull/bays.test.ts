/**
 * What the building record had and the town did not (agent bays): the bays and gables hung on ordinary houses of the
 * South Embankment (src/render/fabric/listed.ts HUNG_HOUSES), and Mount Boone's wall, the summerhouse on Swannaton Road
 * and Warfleet's east quay and kiln (src/render/landmarks67/outworks.ts), on the real town.
 */
import { describe, expect, it } from 'vitest';
import { Kit, insideRing, landmarkFor } from '../../src/render/landmarks';
import { churchPosts } from '../../src/render/landmarks67/churchPosts';
import { Front, ccw } from '../../src/render/landmarks67/front';
import { facingDir } from '../../src/render/landmarks';
import { HUNG_HOUSES, hungHouse, listedHouse } from '../../src/render/fabric/listed';
import { BOONE_WALL, PUMP, SUMMERHOUSE, WARFLEET_QUAY, booneWall, petrolPump, pumpFoot, pumpFront, summerhouse, summerhouseFloor, summerhouseFront, warfleetQuay, warfleetQuayFront } from '../../src/render/landmarks67/outworks';
import { WARFLEET_QUAY_LINE, coastRocks } from '../../src/sim/env/coastRocks';
import { World } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { addTankPatrol, mooringList, street } from './moverPlans';
import { realTown } from './realtown';

const t = realTownData();
type P = [number, number];

const built = (f: (k: Kit, g: (e: number, n: number) => number) => void) => {
  const solid = new Kit();
  solid.fine = new Kit();
  f(solid, t.groundAt);
  return { solid, thin: solid.fine };
};
/** A plan's rectangle in a frame, every 0.4 m. */
const plan = (F: Front, u0: number, u1: number, v0: number, v1: number): P[] => {
  const out: P[] = [];
  const nu = Math.ceil((u1 - u0) / 0.4);
  const nv = Math.ceil((v1 - v0) / 0.4);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) out.push(F.en(u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv));
  return out;
};
const wall = new Front(BOONE_WALL.from, BOONE_WALL.to);
const house = summerhouseFront();
const quay = warfleetQuayFront();
const K = WARFLEET_QUAY.kiln;
const G = BOONE_WALL.gate;
/** Every new thing that stands on the ground, as points of its plan, and how near a walker's line may come. */
const THINGS: { name: string; at: P[]; clear: number }[] = [
  { name: 'wall, west', at: plan(wall, 0, G[0], -0.35, 0.35), clear: 0.8 },
  { name: 'wall, east', at: plan(wall, G[1], wall.length, -0.35, 0.35), clear: 0.8 },
  { name: 'summerhouse', at: plan(house, -0.3, house.length + 0.3, -SUMMERHOUSE.depth, SUMMERHOUSE.terrace), clear: 1 },
  { name: 'kiln', at: plan(quay, K.u - K.width / 2 - 0.12, K.u + K.width / 2 + 0.12, K.back - 0.12, K.front + 0.12), clear: 0.8 },
];
const nearest = (at: readonly P[], e: number, n: number) => at.reduce((b, p) => Math.min(b, Math.hypot(p[0] - e, p[1] - n)), Infinity);

describe('the South Embankment’s hung bays and gables', () => {
  it('hang on ordinary houses, each a point inside its own outline', () => {
    for (const h of HUNG_HOUSES) {
      const b = t.features.buildings.find((x) => x.k === h.k)!;
      expect(insideRing(b.r as P[], h.at[0], h.at[1]), h.name).toBe(true);
      expect(landmarkFor(b.r), h.name).toBeUndefined();
      expect(listedHouse(h.k), h.name).toBeUndefined();
      expect(hungHouse(h.k)).toBe(h);
    }
  });

  it('stand over nobody’s head and out over no road', () => {
    for (const h of HUNG_HOUSES) {
      const ring = ccw(t.features.buildings.find((x) => x.k === h.k)!.r as P[]);
      const F = new Front(...facingDir(ring, 90));
      for (let u = 0; u <= F.length; u += 0.5) {
        // 0.7 m out is the most any of it stands: still pavement (or no made ground), which is over the road beside it.
        const [e, n] = F.en(u, 0.7);
        const road = t.net.surfaceAt(e, n, true);
        if (road !== undefined) expect(road, h.name).toBeLessThan(3.2);
      }
    }
  });
});

describe('Mount Boone’s wall, the summerhouse and Warfleet’s east quay', () => {
  it('stand on the ground as it is: every foot in it, no floor under it', () => {
    const w = built(booneWall);
    for (let i = 1; i < w.solid.pos.length; i += 3) expect(Number.isFinite(w.solid.pos[i]!)).toBe(true);
    for (let u = 0.2; u < wall.length; u += 0.5) {
      if (u > G[0] - 0.8 && u < G[1] + 0.8) continue;
      // The lane's side shows about 2 m of it, and nothing of the bank stands over its merlons there.
      expect(Math.abs(t.groundAt(...wall.en(u, 0.5)) - t.groundAt(...wall.en(u, 0.3)))).toBeLessThan(0.3);
    }
    const floor = summerhouseFloor(t.groundAt);
    for (const p of plan(house, 0, house.length, -SUMMERHOUSE.depth, 0)) expect(floor).toBeGreaterThan(t.groundAt(...p));
    // It looks out over the roofs across the road (building 3194's ridge is at 41.7 m).
    expect(floor + 1.2).toBeGreaterThan(41.7 + 1);
    // The quay's deck is over the highest water any file plays at, its edge stands in the creek's bed, the bank behind it.
    expect(WARFLEET_QUAY.deck).toBeGreaterThan(2.5 + 1);
    expect(quay.length).toBeGreaterThan(27);
    expect(quay.length).toBeLessThan(31);
    for (let u = 0; u <= quay.length; u += 1) expect(t.groundAt(...quay.en(u, 0.3))).toBeLessThan(WARFLEET_QUAY.deck - 0.8);
    // The kiln's platform is a step from the bank behind it.
    expect(Math.abs(t.groundAt(...quay.en(K.u, K.back - 0.3)) - K.platform)).toBeLessThan(1.3);
  });

  it('reach nothing in the air and draw little', () => {
    const all = [booneWall, summerhouse, warfleetQuay].map(built);
    const triangles = all.reduce((s, k) => s + (k.solid.pos.length + k.thin.pos.length) / 9, 0);
    expect(triangles).toBeLessThan(6000);
    for (const k of all) for (const v of [...k.solid.pos, ...k.thin.pos]) expect(Number.isFinite(v)).toBe(true);
    const what = churchPosts().map((p) => p.what);
    expect(what.filter((x) => x === "Mount Boone's gate pier")).toHaveLength(2);
    expect(what.filter((x) => x === "the summerhouse's column")).toHaveLength(4);
  });

  it('keep off every road, pavement, building and tree', () => {
    const w = realTown();
    [booneWall, summerhouse].map(built); // (the building registers its posts)
    const own = churchPosts().filter((p) => /Boone|summerhouse/.test(p.what));
    expect(own).toHaveLength(6);
    for (const x of THINGS) {
      for (const [e, n] of x.at) {
        expect(t.net.surfaceAt(e, n, true), `${x.name} on a road at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeUndefined();
        for (const b of t.features.buildings) if (Math.abs(b.r[0]![0] - e) < 60 && Math.abs(b.r[0]![1] - n) < 60) expect(insideRing(b.r as P[], e, n), `${x.name} in building ${b.k}`).toBe(false);
      }
      const [e, n] = x.at[Math.floor(x.at.length / 2)]!;
      // (the lead) Once baked, the pieces' own posts are in the world's list, and a baked post has no name: know them by place.
      for (const p of w.postsNear(e, n, 25)) if (!own.some((o) => Math.hypot(o.e - p.e, o.n - p.n) < 0.05)) expect(nearest(x.at, p.e, p.n), `${x.name}: a post`).toBeGreaterThan(0.3);
    }
  });

  it('have nobody standing in them and no walker within reach, on both presets', () => {
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail);
      for (const [e, n] of s.standingNow()) for (const x of THINGS) expect(nearest(x.at, e, n), `${detail}: someone at the ${x.name}`).toBeGreaterThan(x.clear);
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let d = 0; d <= len; d += 0.5) {
          const p = s.routeAt(k, d);
          for (const x of THINGS) {
            if (Math.abs(p.e - x.at[0]![0]) > 40 || Math.abs(p.n - x.at[0]![1]) > 40) continue;
            expect(nearest(x.at, p.e, p.n), `${detail}: route ${k} at the ${x.name}`).toBeGreaterThan(x.clear);
          }
          // On the quay's own path nobody is under its deck by more than a hand.
          const [u, v] = quay.uv(p.e, p.n);
          if (u > 0 && u < quay.length && v < 0 && v > -8) expect(t.net.pathTop(p.e, p.n) ?? t.groundAt(p.e, p.n)).toBeGreaterThan(WARFLEET_QUAY.deck - 0.6);
        }
      }
    }
  });

  it('are out of the tank’s way and the boats’', () => {
    const w: World = realTown();
    const swept = addTankPatrol(w).sweep();
    for (const x of THINGS) for (const [e, n] of x.at) expect(swept(e, n, 3), x.name).toBe(false);
    const edge = plan(quay, 0, quay.length, 0, 0.4);
    for (const m of mooringList().things as unknown as { at: number[]; buoy?: P }[]) {
      expect(nearest(edge, m.buoy?.[0] ?? m.at[0]!, m.buoy?.[1] ?? m.at[1]!)).toBeGreaterThan(30);
    }
  });

  it('leave the rest of the rocky coast as it was', () => {
    const r = coastRocks(t.geo, (n, e) => t.geo.bedElevation(n, e), t.features);
    expect(r.cleared!.length).toBeGreaterThan(8);
    expect(r.cleared!.length).toBeLessThan(18);
    const mid: P = [(WARFLEET_QUAY_LINE[0]![0] + WARFLEET_QUAY_LINE[1]![0]) / 2, (WARFLEET_QUAY_LINE[0]![1] + WARFLEET_QUAY_LINE[1]![1]) / 2];
    for (const s of r.cleared!) expect(Math.hypot(s.e - mid[0], s.n - mid[1])).toBeLessThan(22);
    // Nothing of the rock's face stands before the quay's edge.
    for (const run of r.runs) for (const s of run) expect(nearest(plan(quay, 3, quay.length - 3, 0, 0.4), s.e, s.n)).toBeGreaterThan(3);
  });
});

describe('the motor engineers’ petrol pump', () => {
  const F = pumpFront();
  const at = plan(F, PUMP.u - PUMP.w / 2 - 0.1, PUMP.u + PUMP.w / 2 + 0.1, PUMP.v - PUMP.d / 2, PUMP.v + PUMP.d / 2);
  const paving = (e: number, n: number) => t.net.surfaceAt(e, n, true) ?? t.groundAt(e, n);

  it('stands on the drawn pavement before building 2483, between its bays, and is a post', () => {
    const b = t.features.buildings.find((x) => x.k === 2483)!;
    for (const p of [PUMP.a, PUMP.b]) expect(Math.min(...(b.r as P[]).map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])))).toBeLessThan(0.05);
    const foot = pumpFoot(paving);
    for (const [e, n] of at) {
      expect(t.net.surfaceAt(e, n, true), 'a pavement drawn there').toBeDefined();
      expect(Math.abs(paving(e, n) - foot)).toBeLessThan(0.05);
    }
    // The front is two bays: a door or a window is in the middle of each, never at the front's own middle.
    expect(Math.abs(PUMP.u - F.length / 2)).toBeLessThan(0.05);
    // All of it is thin: no cell of the grids is raised, and the bake has it from the posts' list.
    const k = built(petrolPump);
    expect(k.solid.pos).toHaveLength(0);
    expect(k.thin.pos.length).toBeGreaterThan(0);
  });

  it('is clear of walkers, the crowd, parked and moving cars, the tank and every other post', () => {
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail);
      for (const [e, n] of s.standingNow()) expect(nearest(at, e, n)).toBeGreaterThan(1);
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let d = 0; d <= len; d += 0.4) {
          const p = s.routeAt(k, d);
          if (Math.abs(p.e - at[0]![0]) < 20 && Math.abs(p.n - at[0]![1]) < 20) expect(nearest(at, p.e, p.n), `${detail}: route ${k}`).toBeGreaterThan(1);
        }
      }
    }
    const w = realTown();
    const swept = addTankPatrol(w).sweep();
    for (const [e, n] of at) expect(swept(e, n, 3)).toBe(false);
    const [e, n] = F.en(PUMP.u, PUMP.v);
    // (Once it is baked the list has the pump itself, on this very spot.)
    const posts = w.postsNear(e, n, 12).map((q) => Math.hypot(q.e - e, q.n - n)).filter((d) => d > 0.05);
    expect(Math.min(99, ...posts)).toBeGreaterThan(1);
    expect(w.sceneryNear(e, n, 2).filter((q) => (q as { tag?: string }).tag === 'car')).toHaveLength(0);
    // The moving cars keep to the road: the pump stands behind the kerb, on the pavement's level.
    const kerb = t.net.surfaceAt(...F.en(PUMP.u, PUMP.v + PUMP.d / 2), true)!;
    expect(kerb - t.net.surfaceAt(...F.en(PUMP.u, 5), true)!).toBeGreaterThan(0.08);
  });
});
