/**
 * The houses' small real things about the camera (src/render/fabric/nearPlan.ts, nearThings.ts), planned on the real town as
 * the scene plans them: each stands where the wall is painted with it, clear of its windows, doors and lettering, on the
 * ground as drawn, in nobody's way, and the pool keeps to its triangles.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { M1 } from '../../src/gull/game/m1';
import { planDressing } from '../../src/render/dressing/plan';
import { baysFor } from '../../src/render/fabric/bays';
import { NEAR, NEAR_RANGE, clearEaves, footprintOf, hooded, planNear, type NearKind, type NearWall, type NearWorld, type Thing } from '../../src/render/fabric/nearPlan';
import { NEAR_CAP, NearThings } from '../../src/render/fabric/nearThings';
import { nearWorld } from '../../src/render/fabric/nearWorld';
import { streetOf } from '../gull/sceneryPlans';
import { realTown } from '../gull/realtown';
import { buildTown } from './facadeAudit';
import { dressingInput, drawnFootInput, realTownData } from './realData';

const town = buildTown();
const t = realTownData();
const street = streetOf('high');
const rw = realTown();
const drawn = drawnFootInput(t);
const wasAt = street.peoplePlan().standing.map((p) => [p.e, p.n] as const);
street.setDrawnFoot((e, n) => (rw.cellSizeAt(e, n) <= 0.5 ? rw.footAt(e, n) : drawn(e, n)));
const world = nearWorld({
  foot: drawnFootInput(t),
  net: t.net,
  rings: t.features.buildings.map((b) => b.r),
  dressing: planDressing(dressingInput(t)).pieces,
  furniture: street.furnitureStanding(),
  standing: () => street.peoplePlan().standing,
});
const eye = { value: new THREE.Vector4() };
const pool = new NearThings(town.nearWalls, world, { uNearEye: eye }, false);
/** Everything inside the fine grids over the town. */
const all: { w: NearWall; t: Thing; at: [number, number] }[] = [];
const count: Partial<Record<NearKind, number>> = {};
town.nearWalls.forEach((w, i) => {
  for (const x of pool.things(i)) {
    count[x.kind] = (count[x.kind] ?? 0) + 1;
    const f = footprintOf(w, x);
    const at: [number, number] = [(f[0]![0] + f[2]![0]) / 2, (f[0]![1] + f[2]![1]) / 2];
    if (at[0] > -640 && at[0] < 230 && at[1] > -120 && at[1] < 760) all.push({ w, t: x, at });
  }
});
const of = (...k: NearKind[]) => all.filter((x) => k.includes(x.t.kind));
const name = (x: (typeof all)[number]) => `${x.t.kind} on ${x.w.num} at ${x.at.map((c) => c.toFixed(1))}`;
/** How far (e, n) is from a thing's box on the map (0 inside it). */
const off = (x: (typeof all)[number], e: number, n: number) => {
  const { p0, p1 } = x.w;
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const u = ((e - p0[0]) * (p1[0] - p0[0]) + (n - p0[1]) * (p1[1] - p0[1])) / L;
  const v = ((e - p0[0]) * (p1[1] - p0[1]) - (n - p0[1]) * (p1[0] - p0[0])) / L;
  return Math.hypot(Math.max(0, x.t.u0 - u, u - x.t.u1), Math.max(0, x.t.v0 - v, v - x.t.v1));
};

describe('the small real things on the houses', () => {
  it('has nothing standing through those who were moved up out of the tide', () => {
    const moved = street.peoplePlan().standing.filter((p, i) => p.e !== wasAt[i]![0] || p.n !== wasAt[i]![1]);
    expect(moved.length).toBeGreaterThan(20);
    const met: string[] = [];
    town.nearWalls.forEach((w, i) => {
      const about = moved.filter((p) => Math.hypot(p.e - w.p0[0], p.n - w.p0[1]) < 40);
      if (!about.length) return;
      for (const x of pool.things(i)) if (['step', 'scraper', 'milk', 'railing', 'bin', 'bunker', 'washing'].includes(x.kind)) for (const p of about) if (off({ w, t: x, at: [0, 0] }, p.e, p.n) < 0.12) met.push(`${x.kind} on ${w.num}: ${p.e.toFixed(1)}, ${p.n.toFixed(1)}`);
    });
    expect(met).toEqual([]);
  });

  it('has every kind, and few enough of each', () => {
    for (const k of ['gutter', 'pipe', 'soil', 'hood', 'step', 'scraper', 'milk', 'railing', 'bin', 'bunker', 'washing'] as const) expect(count[k] ?? 0, k).toBeGreaterThan(40);
    // One step in five has its milk.
    expect(count.milk! / count.step!).toBeLessThan(0.2);
  });

  it('hangs pipes and hoods where the wall is painted with them, and never twice', () => {
    for (const x of of('pipe', 'soil')) {
      const mid = x.t.parts[0]!.at[0] + x.w.u0;
      const { w: bw } = baysFor(x.w.runLen);
      const p = x.w.plan!;
      const spots = [...(p.pipe % 2 === 1 ? [NEAR.pipeAt] : []), ...(p.pipe >= 2 ? [x.w.runLen - NEAR.pipeAt] : []), ...(p.soil > 0 ? [p.soil * bw] : [])];
      expect(Math.min(...spots.map((s) => Math.abs(s - mid))), name(x)).toBeLessThan(0.01);
    }
    for (const x of of('hood')) {
      const { w: bw } = baysFor(x.w.runLen);
      const bay = Math.floor((x.t.parts[0]!.at[0] + x.w.u0) / bw);
      expect(Math.floor(x.w.doors / 2 ** bay) % 2, name(x)).toBe(1);
      expect(hooded(x.w, bay), name(x)).toBe(true);
    }
  });

  it('leaves few walls with a painted pipe that goes and no real one that comes', () => {
    // The painting fades near to on every wall but an end wall; what the plan leaves out there (a wall too low for one) is rare.
    let spots = 0;
    let bare = 0;
    town.nearWalls.forEach((w, i) => {
      const p = w.plan;
      if (!p || w.end) return;
      const L = Math.hypot(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1]);
      const { w: bw } = baysFor(w.runLen);
      const want = [...(p.pipe % 2 === 1 ? [NEAR.pipeAt] : []), ...(p.pipe >= 2 ? [w.runLen - NEAR.pipeAt] : []), ...(p.soil > 0 ? [p.soil * bw] : [])].filter((u) => u - w.u0 > 0 && u - w.u0 <= L);
      if (!want.length) return;
      const have = pool.things(i).filter((x) => x.kind === 'pipe' || x.kind === 'soil').length;
      spots += want.length;
      bare += Math.max(0, want.length - have);
    });
    expect(spots).toBeGreaterThan(5000);
    expect(bare / spots, `${bare} of ${spots}`).toBeLessThan(0.01);
  });

  it('crosses no window and no doorway', () => {
    for (const x of of('pipe', 'scraper', 'bin')) {
      const { n, w: bw } = baysFor(x.w.runLen);
      for (let k = 0; k < n; k++) {
        const c = (k + 0.5) * bw - x.w.u0;
        const door = k < 23 && Math.floor(x.w.doors / 2 ** k) % 2 === 1;
        if (x.t.kind !== 'pipe' && !door) continue;
        expect(x.t.u1 < c - 0.5 || x.t.u0 > c + 0.5, name(x)).toBe(true);
      }
    }
    // Railings leave the way to every door.
    for (const x of of('railing')) for (const p of x.t.parts) {
      const { n, w: bw } = baysFor(x.w.runLen);
      for (let k = 0; k < Math.min(n, 23); k++) if (Math.floor(x.w.doors / 2 ** k) % 2 === 1) {
        const c = (k + 0.5) * bw - x.w.u0;
        const half = Math.abs(p.x[0]) / 2;
        expect(p.at[0] + half < c - 0.55 || p.at[0] - half > c + 0.55, name(x)).toBe(true);
      }
    }
  });

  it('leaves the gutter off where a bay, a dormer or a gable of the kit stands through the eaves', () => {
    const w = { p0: [0, 0], p1: [10, 0], eaves: 6, hung: new Float32Array([4, 5, 0, 5, 5, 0.2, 5, 7, 0.2]) } as unknown as NearWall;
    const s = clearEaves(w, 10, 0, 10);
    expect(s.length).toBe(2);
    expect(s[0]![1]).toBeCloseTo(3.97);
    expect(s[1]![0]).toBeCloseTo(5.03);
    for (const x of of('gutter')) expect(Math.abs(x.t.h1 - x.w.eaves), name(x)).toBeLessThan(0.01);
  });

  it('stands on what is drawn: nothing in the air, nothing sunk', () => {
    for (const x of of('bin', 'bunker', 'scraper', 'railing', 'step')) {
      const f = footprintOf(x.w, x.t);
      const g = f.map(([e, n]) => world.foot(e, n));
      expect(x.t.h0 - Math.min(...g), name(x)).toBeLessThan(0.05);
      expect(x.t.h1 - Math.max(...g), name(x)).toBeGreaterThan(0.03);
    }
  });

  it('keeps out of the road, off the ways, and clear of what is solid', () => {
    const solid = realTown();
    for (const x of of('step', 'scraper', 'railing', 'bin', 'bunker', 'washing')) {
      for (const [e, n] of [...footprintOf(x.w, x.t), x.at]) expect(world.carriageway(e, n), name(x)).toBe(false);
      if (x.t.kind === 'step' || x.t.kind === 'scraper') continue;
      const { p0, p1 } = x.w;
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const out = (u: number, v: number): [number, number] => [p0[0] + ((p1[0] - p0[0]) * u + (p1[1] - p0[1]) * v) / L, p0[1] + ((p1[1] - p0[1]) * u - (p1[0] - p0[0]) * v) / L];
      for (const f of [0.1, 0.5, 0.9]) for (const [e, n] of x.t.kind === 'railing' ? [out(x.t.u0 + (x.t.u1 - x.t.u0) * f, x.t.v1 - 0.09)] : [out(x.t.u0 + (x.t.u1 - x.t.u0) * f, (x.t.v0 + x.t.v1) / 2), out((x.t.u0 + x.t.u1) / 2, Math.max(0.3, x.t.v0 + (x.t.v1 - x.t.v0) * f))]) {
        expect(world.way(e, n), name(x)).toBe(false);
        // What is drawn there, as baked, is the ground (a cell that holds the house's own wall is not read: the middle of a yard is).
        const g = world.foot(e, n);
        if (x.t.kind === 'washing') expect(solid.sceneryNear(e, n, 0.3).filter((s) => s.h1 > g + 0.4 && s.h0 < x.t.h1), name(x)).toEqual([]);
        else expect(solid.sceneryNear(e, n, 0.15).filter((s) => s.h1 > g + 0.3 && s.h0 < x.t.h1), name(x)).toEqual([]);
      }
    }
  });

  for (const detail of ['high', 'low'] as const) it(`is in nobody's way (${detail})`, () => {
    const s = detail === 'high' ? street : streetOf('low');
    const things = of('step', 'scraper', 'milk', 'railing', 'bin', 'bunker', 'washing');
    const cells = new Map<string, typeof things>();
    for (const x of things) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const k = `${Math.floor(x.at[0] / 8) + a},${Math.floor(x.at[1] / 8) + b}`;
      (cells.get(k) ?? cells.set(k, []).get(k)!).push(x);
    }
    const near = (e: number, n: number, r: number) => (cells.get(`${Math.floor(e / 8)},${Math.floor(n / 8)}`) ?? []).filter((x) => off(x, e, n) < r).map((x) => `${name(x)}: ${e.toFixed(1)}, ${n.toFixed(1)}`);
    const met: string[] = [];
    for (const p of s.peoplePlan().standing) met.push(...near(p.e, p.n, 0.12));
    for (const a of new Set(s.peoplePlan().walkers.map((x) => x.seg))) for (let q = 0; q <= s.routeLength(a); q += 1) {
      const at = s.routeAt(a, q);
      met.push(...near(at.e, at.n, 0.15));
    }
    expect([...new Set(met.map((x) => x.split(':')[0]))]).toEqual([]);
  });

  it("puts nothing on the sentry's round in Bayard's Cove", () => {
    for (const x of of('scraper', 'milk', 'railing', 'bin', 'bunker', 'washing')) for (const at of [M1.table, M1.barrel, M1.corner, M1.sill]) expect(off(x, at.e, at.n), name(x)).toBeGreaterThan(5);
  });

  it('keeps to its triangles on both presets, and to the painting where they run out', () => {
    for (const low of [false, true]) {
      const e = { value: new THREE.Vector4() };
      const p = new NearThings(town.nearWalls, world, { uNearEye: e }, low);
      const wind = { speed: 6, fromDir: 4 };
      let most = 0;
      let at = '';
      for (let a = -640; a < 230; a += 24) for (let b = -120; b < 760; b += 24) {
        const g = world.foot(a, b);
        p.update(new THREE.Vector3(a, g + 6, -b), 0, wind, false);
        if (p.drawn.triangles > most) {
          most = p.drawn.triangles;
          at = `${a}, ${b}`;
        }
        expect(e.value.w).toBeLessThanOrEqual(NEAR_RANGE.wide + 4);
        expect(e.value.w).toBeLessThanOrEqual(p.drawn.reach + 0.01);
      }
      expect(most, at).toBeLessThanOrEqual(low ? NEAR_CAP.low : NEAR_CAP.high);
      expect(most).toBeGreaterThan(4000);
      if (process.env.NEAR_OUT) console.warn(low ? 'low' : 'high', most, at);
    }
  }, 120_000);

  it('hangs the washing still under reduced motion', () => {
    const uniforms = pool as unknown as { wind: { value: THREE.Vector4 } };
    pool.update(new THREE.Vector3(-410, 12, -757), 3, { speed: 8, fromDir: 1 }, true);
    expect([uniforms.wind.value.x, uniforms.wind.value.y, uniforms.wind.value.z].every((v) => Math.abs(v) < 1e-9)).toBe(true);
    pool.update(new THREE.Vector3(-410, 12, -757), 3.1, { speed: 8, fromDir: 1 }, false);
    expect(Math.hypot(uniforms.wind.value.x, uniforms.wind.value.y)).toBeGreaterThan(0.1);
  });

  it('plans the same house the same way, whatever else is in the list', () => {
    const w = town.nearWalls.find((x) => x.plan?.pipe === 1 && x.street && x.doors && x.gutter)!;
    const none: NearWorld = { foot: () => w.datum - 0.2, way: () => false, carriageway: () => false, built: () => false, clear: () => true };
    expect(planNear({ ...w }, none)).toEqual(planNear({ ...w }, none));
    expect(planNear(w, none).length).toBeGreaterThan(0);
  });
});
