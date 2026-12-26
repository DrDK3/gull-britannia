/**
 * Terraces that step down the hill (src/render/fabric/terrace.ts, backlog E-25): the cut on made-up outlines, then
 * the real town (public/geo, as the game loads it): how many outlines are split, into how many houses, and the steps
 * between neighbours.
 */
import { describe, expect, it } from 'vitest';
import { landmarkFor } from '../../src/render/landmarks';
import { BUILDINGS_1967 } from '../../src/render/layout67/plan';
import { SANDQUAY_BUILDINGS } from '../../src/render/sandquay67/plan';
import { WALL_ANCHORS, WALL_KINDS, planDressing, ringDistance } from '../../src/render/dressing/plan';
import { PERCHED, fitBuilding, type P2, type Surfaces } from '../../src/render/fabric/streetFit';
import { HOUSE_MAX_M, HOUSE_MIN_M, PERCH_MARGIN_M, planTerrace, ringArea, type Terrace, type TerraceSource } from '../../src/render/fabric/terrace';
import { dressingInput, realTownData } from './realData';
import { createMission } from '../../src/gull/game/operations';
import { realTown } from '../gull/realtown';

const GIVEN = [...BUILDINGS_1967, ...SANDQUAY_BUILDINGS];
const given = (b: TerraceSource) => GIVEN.some((x) => x.r[0]![0] === b.r[0]![0] && x.r[0]![1] === b.r[0]![1]);

/** A street falling `fall` m from west to east, with a road along the north side of y = 0 … 6 at y ∈ (6, 12). */
function slope(fall: number, length: number): Surfaces {
  const g = (e: number) => 20 - (fall * e) / length;
  return { groundAt: (e) => g(e), surfaceAt: (e, n) => (n > 6.5 && n < 12 ? g(e) : undefined) };
}
const rect = (l: number, w: number): [number, number][] => [[0, 0], [l, 0], [l, w], [0, w]];

describe('cutting a terrace', () => {
  const src: TerraceSource = { r: rect(40, 6), b: 12, t: 30, e: 26, s: 'g', d: 90, n: null, c: null, k: 77 };
  const t = planTerrace(src, slope(8, 40)) as Terrace;

  it('splits a terrace on a falling street into houses of an even width', () => {
    expect(typeof t).toBe('object');
    expect(t.houses.length).toBeGreaterThanOrEqual(6);
    for (const h of t.houses) {
      const us = h.ring.map((p) => p[0]);
      const w = Math.max(...us) - Math.min(...us);
      expect(w).toBeGreaterThanOrEqual(HOUSE_MIN_M - 1e-6);
      expect(w).toBeLessThanOrEqual(HOUSE_MAX_M + 1e-6);
    }
  });

  it('cuts exactly: the houses fill the outline', () => {
    const sum = t.houses.reduce((a, h) => a + ringArea(h.ring), 0);
    expect(Math.abs(sum - 240) / 240).toBeLessThan(0.01);
  });

  it('numbers the houses from the parent alone, uniquely', () => {
    const ks = t.houses.map((h) => h.k);
    expect(ks[0]).toBe(77);
    expect(new Set(ks).size).toBe(ks.length);
    expect(ks[1]).toBe(1_000_000 + 77 * 64 + 1);
    const again = planTerrace({ ...src }, slope(8, 40)) as Terrace;
    expect(again.houses.map((h) => h.k)).toEqual(ks);
  });

  it('steps the eaves down with the street, the same storeys at each front, never above the parent', () => {
    for (const h of t.houses) expect(h.e).toBeLessThanOrEqual(26 + 1e-6);
    for (let i = 1; i < t.houses.length; i++) {
      const step = t.houses[i - 1]!.e - t.houses[i]!.e;
      expect(step).toBeGreaterThan(0);
      expect(step).toBeLessThan(2.8);
    }
  });

  it('flags the cuts as party walls with one stack each, and hides the lower side', () => {
    let stacks = 0;
    let cuts = 0;
    for (const h of t.houses) {
      h.cut.forEach((c, j) => {
        if (!c) return;
        cuts++;
        expect(h.w[j]).toBe('1');
        if (h.stack[j]) stacks++;
      });
    }
    expect(stacks).toBe(cuts / 2);
  });

  it('leaves level ground, named buildings and wide blocks whole', () => {
    expect(planTerrace(src, slope(0.5, 40))).toBe('level');
    expect(planTerrace({ ...src, n: 'The Hotel' }, slope(8, 40))).toBe('named');
    expect(planTerrace({ ...src, r: rect(40, 18) }, slope(8, 40))).toBe('deep');
    expect(planTerrace({ ...src, c: 'church' }, slope(8, 40))).toBe('class');
  });
});

describe('terraces of the real town', () => {
  const T = realTownData();
  // As src/render/dart.ts: the terrace rule reads the ground as the roads left it, before the houses' shelves.
  const S: Surfaces = { surfaceAt: (e, n) => T.net.surfaceAt(e, n), groundAt: T.streetGroundAt };
  const split: { k: number; at: [number, number]; t: Terrace; ring: P2[] }[] = [];
  const why: Record<string, number> = {};
  const steps: number[] = [];
  const big: { k: number; at: number[]; st: number; w: number }[] = [];
  T.features.buildings.forEach((b, idx) => {
    const ccw = (() => {
      let a = 0;
      for (let i = 0; i < b.r.length; i++) a += b.r[i]![0] * b.r[(i + 1) % b.r.length]![1] - b.r[(i + 1) % b.r.length]![0] * b.r[i]![1];
      return a >= 0;
    })();
    const ring = (ccw ? b.r : [...b.r].reverse()) as P2[];
    const eaves0 = b.s ? (b.e ?? b.t) : b.t;
    const lift = b.r.length >= 4 ? fitBuilding({ ring, b: b.b, eaves: eaves0, t: b.t }, S).lift : 0;
    const r = planTerrace({ ...b, k: b.k ?? idx }, S, { landmark: (q) => !!landmarkFor(q), anchors: WALL_ANCHORS, given, eaves: eaves0 + lift });
    if (typeof r === 'string') {
      why[r] = (why[r] ?? 0) + 1;
      return;
    }
    const c = b.r.reduce((a, p) => [a[0] + p[0] / b.r.length, a[1] + p[1] / b.r.length], [0, 0]);
    split.push({ k: b.k ?? idx, at: [Math.round(c[0]!), Math.round(c[1]!)], t: r, ring });
    for (let i = 1; i < r.houses.length; i++) {
      const st = Math.abs(r.houses[i]!.e - r.houses[i - 1]!.e);
      steps.push(st);
      if (st >= 2.8) big.push({ k: b.k ?? idx, at: [Math.round(c[0]!), Math.round(c[1]!)], st: +st.toFixed(1), w: +(r.length / r.houses.length).toFixed(1) });
    }
  });
  const houses = split.reduce((a, s) => a + s.t.houses.length, 0);
  const hist = [0.5, 1, 1.5, 2, 2.8, 99].map((x, i, a) => [`<${x}`, steps.filter((s) => s < x && s >= (a[i - 1] ?? 0)).length]);
  console.log('terraces:', { split: split.length, houses, refusals: why, shifted: split.filter((s) => s.t.shift > 0.05).length, grownBy: split.map((s) => Math.max(...s.t.houses.map((h) => h.e)) - s.t.cap).filter((x) => x > 0.05).map((x) => +x.toFixed(1)).sort((a, b) => b - a).slice(0, 12), steps: Object.fromEntries(hist), worst: [...split].sort((a, b) => b.t.fall - a.t.fall).slice(0, 8).map((s) => ({ k: s.k, at: s.at, L: +s.t.length.toFixed(0), fall: +s.t.fall.toFixed(1), n: s.t.houses.length, storeys: s.t.storeys })) });
  const near = split.filter((s) => PERCHED.some(([e, n]) => Math.hypot(e - s.at[0], n - s.at[1]) < 40 + s.t.length / 2));
  console.log('steps of a storey or more:', big);
  console.log('split outlines near a perch:', near.map((s) => ({ k: s.k, at: s.at })));

  it('splits the hillside terraces', () => {
    expect(split.length).toBeGreaterThan(80);
  });

  // Gull Britannia (the lead, 15 December 2026): the later wall pieces (LATER_WALLS, the later banners) give the rule
  // no anchor, so that they change no roof and need no bake; they must then hang on outlines it leaves whole. (The
  // test further down plans the dressing on the bare town; this one plans what the game plans.)
  it('has no wall piece of the dressing, as the game plans it, on an outline drawn as houses', () => {
    const plan = planDressing(dressingInput(T));
    expect(plan.missed).toEqual([]);
    const walls = plan.pieces.filter((p) => WALL_KINDS.has(p.kind));
    expect(walls.length).toBeGreaterThan(60);
    for (const s of split) for (const p of walls) expect(ringDistance(s.ring, p.e, p.n), `${p.kind} ${p.face ?? ''} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)}) by ${s.k}`).toBeGreaterThan(0.6);
  });

  it('cuts each exactly, into houses of an even width in range, numbered uniquely', () => {
    const ks = new Set<number>();
    for (const s of split) {
      const sum = s.t.houses.reduce((a, h) => a + ringArea(h.ring), 0);
      expect(Math.abs(sum - ringArea(s.ring)) / ringArea(s.ring)).toBeLessThan(0.01);
      for (const h of s.t.houses) {
        expect(ks.has(h.k)).toBe(false);
        ks.add(h.k);
      }
    }
    for (const b of T.features.buildings) expect(b.k === undefined || !ks.has(b.k) || split.some((s) => s.k === b.k)).toBe(true);
  });

  it('never splits a landmark, a perch, a named building or a 1967 addition', () => {
    for (const s of split) {
      const b = T.features.buildings.find((x) => x.k === s.k)!;
      expect(b.n).toBeFalsy();
      expect(landmarkFor(b.r)).toBeUndefined();
      expect(given(b)).toBe(false);
      for (const [e, n] of PERCHED) for (const p of s.ring) expect(Math.hypot(p[0] - e, p[1] - n)).toBeGreaterThan(PERCH_MARGIN_M - 1e-6);
    }
  });

  it('steps under a storey between neighbours', () => {
    expect(steps.filter((s) => s < 2.8).length).toBe(steps.length);
  });

  it('splits nothing a mission perches on, and lists the split outlines within 40 m of a perch, item or round', () => {
    const near: string[] = [];
    for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'free']) {
      const m = createMission(id, realTown());
      const pts: { what: string; e: number; n: number; perch: boolean }[] = [];
      for (const p of m.perches) pts.push({ what: `${id} perch ${p.id}`, e: p.pos.e, n: p.pos.n, perch: true });
      for (const g of m.guards) for (const r of g.routine) if (r.e !== undefined && r.n !== undefined) pts.push({ what: `${id} ${g.name}'s round`, e: r.e, n: r.n, perch: false });
      for (const i of m.items) if (i.pos.e !== 0 || i.pos.n !== 0) pts.push({ what: `${id} item ${i.id}`, e: i.pos.e, n: i.pos.n, perch: false });
      for (const d of m.drops) pts.push({ what: `${id} drop ${d.id}`, e: d.pos.e, n: d.pos.n, perch: false });
      for (const s of split) {
        for (const p of pts) {
          const d = ringDistance(s.ring, p.e, p.n);
          if (p.perch) expect(d, `${p.what} on split k ${s.k}`).toBeGreaterThan(3);
          if (d < 40) near.push(`k ${s.k} at (${s.at.join(', ')}): ${p.what} ${d.toFixed(0)} m`);
        }
      }
    }
    console.log('split outlines near the files:', [...new Set(near)]);
  });

  it('hangs no dressing on a wall of a split outline (its windows and heights would have moved)', () => {
    const stand = (e: number, n: number) => Math.max(T.groundAt(e, n), T.net.surfaceAt(e, n) ?? -Infinity);
    const plan = planDressing({ buildings: T.features.buildings, roads: T.roads.roads, stand });
    const onWalls = plan.pieces.filter((p) => WALL_KINDS.has(p.kind));
    expect(onWalls.length).toBeGreaterThan(10);
    for (const p of onWalls) for (const s of split) expect(ringDistance(s.ring, p.e, p.n)).toBeGreaterThan(1);
  });
});

describe('the houses of one terrace', () => {
  // Gull Britannia: (blocks, O-104) a row up the hill read as one long pale wall.
  it('no two neighbours of a row in one paint, nor in two of one kind where the finish has other kinds', async () => {
    const { rowPaint, FINISH } = await import('../../src/render/fabric/facade');
    const white = [0xe6e1d3, 0xddd6c4, 0xd9d3c6];
    const seen = new Set<number>();
    for (let p = 100; p < 160; p++) {
      const row = Array.from({ length: 16 }, (_, i) => (i ? 1_000_000 + p * 64 + i : p));
      for (const finish of [FINISH.paint, FINISH.stucco, FINISH.roughcast]) {
        const paints = row.map((_, i) => rowPaint(row, i, finish)!);
        paints.forEach((x) => seen.add(x));
        for (let i = 1; i < row.length; i++) expect(paints[i], `${p}, house ${i}`).not.toBe(paints[i - 1]);
        if (finish === FINISH.paint) for (let i = 1; i < row.length; i++) expect(white.includes(paints[i]!) && white.includes(paints[i - 1]!)).toBe(false);
      }
    }
    expect(seen.size).toBe(14);
    expect(rowPaint([1, 2], 1, FINISH.slateAbove)).toBeUndefined();
  });

  it('share the terrace\'s walling and roof; only a painted front\'s colour is a house\'s own', async () => {
    const { facadeFor, terraceFacadeFor, terraceRoof, FINISH } = await import('../../src/render/fabric/facade');
    const o = { storeys: 2, shop: false, garage: false };
    let painted = 0;
    let varied = 0;
    for (let parent = 0; parent < 400; parent++) {
      const base = facadeFor(parent, o);
      // handoff: (kingswear5) each house's roof is its own slate (terraceRoof), not the outline's: one roof of red tile
      // had run over every house of 3646 at Kingswear.
      expect(terraceFacadeFor(parent, parent, o)).toEqual({ ...base, roof: terraceRoof(parent, parent) });
      const colours = new Set<string>();
      for (let i = 1; i < 8; i++) {
        const own = 1_000_000 + parent * 64 + i;
        const h = terraceFacadeFor(parent, own, o);
        expect(h.finish).toBe(base.finish);
        expect(h.roof).toEqual(terraceRoof(parent, own));
        expect(h.flags).toBe(base.flags);
        if (base.finish === FINISH.rubble || base.finish === FINISH.brick || base.finish === FINISH.slateAbove) expect(h.wall).toEqual(base.wall);
        colours.add(h.wall.join());
      }
      if (base.finish === FINISH.paint) {
        painted++;
        if (colours.size > 1) varied++;
      }
    }
    expect(painted).toBeGreaterThan(100);
    expect(varied / painted).toBeGreaterThan(0.9);
  });
});
