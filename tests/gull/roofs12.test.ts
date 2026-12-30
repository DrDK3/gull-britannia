import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LATER_AT, LATER_GROUNDS } from '../../src/gull/view/era1967';
import { createMission, hasSecondSitting } from '../../src/gull/game/operations';
import { PASS_H, RIVER_PATH } from '../../src/gull/game/jets';
import { listedHouse } from '../../src/render/fabric/listed';
import { landmarkFor } from '../../src/render/landmarks';
import { KEEP_ONE, KEEP_ROOF, LISTED_WANT_STACK, LISTED_WITHOUT, noHearth } from '../../src/render/fabric/stacks';
import { buildTown } from '../fabric/facadeAudit';
import { realTownData } from '../fabric/realData';
import { inPlay } from '../fabric/wayAudit';
import { street } from './moverPlans';
import { realTown } from './realtown';

/**
 * Gull Britannia: (roofs12) the roofs and the stacks of the towns as built: no roof of an ordinary house stands on end or leans
 * out over the yard (H-5), every stack stands in its own roof and clear of every file's places (H-11), the works have none (H-9), and
 * nobody was standing where Townstal's 1970s were taken out (H-7).
 */

const built = buildTown();
type Tri = (typeof built.roofs)[number];
const inRing = (r: readonly (readonly [number, number])[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i]![1] > y !== r[j]![1] > y && x < ((r[j]![0] - r[i]![0]) * (y - r[i]![1])) / (r[j]![1] - r[i]![1]) + r[i]![0]) c = !c;
  return c;
};
const CELL = 10;
const key = (x: number, y: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
function grid<T>(all: readonly T[], box: (x: T) => readonly (readonly [number, number])[]): (x: number, y: number) => T[] {
  const m = new Map<string, T[]>();
  for (const t of all) {
    const p = box(t);
    const [xs, ys] = [p.map((q) => q[0]), p.map((q) => q[1])];
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++)
      for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.floor(Math.max(...ys) / CELL); j++) (m.get(`${i},${j}`) ?? m.set(`${i},${j}`, []).get(`${i},${j}`)!).push(t);
  }
  return (x, y) => m.get(key(x, y)) ?? [];
}
const houseAt = grid(built.houses, (h) => h.ring);
const plan = (t: Tri): [number, number][] => [t.a, t.b, t.c].map((p) => [p[0]!, p[1]!]);
const roofAt = grid(built.roofs, plan);

/** Every stack as drawn: its shaft's middle, foot and top (the marks of src/render/fabric/roofscape.ts). */
const stacks: { e: number; n: number; foot: number; top: number }[] = [];
built.fixed.traverse((o) => {
  if (o.name !== 'roofscape-stacks') return;
  const g = (o as THREE.Mesh).geometry;
  const m = g.getAttribute('aStack').array;
  const p = g.getAttribute('position').array;
  for (let i = 0; i < m.length / 3; ) {
    if (![1, 2, 6].includes(m[i * 3]!)) {
      i++;
      continue;
    }
    let [e, n] = [0, 0];
    for (let j = 0; j < 24; j++) [e, n] = [e + p[(i + j) * 3]! / 24, n - p[(i + j) * 3 + 2]! / 24];
    stacks.push({ e, n, top: m[i * 3 + 1]!, foot: m[i * 3 + 2]! });
    i += 24;
  }
});
const stacksOf = (k: number) => stacks.filter((s) => built.houses.some((h) => h.num === k && inRing(h.ring, s.e, s.n)));

describe('the roofs of the towns', () => {
  /** The steepest a roof may be: the lower slope of a mansard. */
  const MANSARD_DEG = 72;

  it('no roof of an ordinary house stands on end, nor leans out over its own yard', () => {
    const bad = new Map<number, { steep: number; out: number }>();
    for (const r of built.roofs) {
      const [u, v] = [[0, 1, 2].map((k) => r.b[k]! - r.a[k]!), [0, 1, 2].map((k) => r.c[k]! - r.a[k]!)];
      const x = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      const l = Math.hypot(...x);
      if (l < 0.2) continue;
      const steep = Math.abs(x[2]!) / l < Math.cos((MANSARD_DEG * Math.PI) / 180);
      const [e, n] = [(r.a[0]! + r.b[0]! + r.c[0]!) / 3, (r.a[1]! + r.b[1]! + r.c[1]!) / 3];
      let h = houseAt(e, n).find((q) => inRing(q.ring, e, n));
      // Its eave is the side whose two ends are level under the third: does the slope rise away from the house over that wall?
      const c = [r.a, r.b, r.c];
      const top = [0, 1, 2].find((i) => Math.abs(c[(i + 1) % 3]![2]! - c[(i + 2) % 3]![2]!) < 0.01 && c[i]![2]! > c[(i + 1) % 3]![2]! + 0.3);
      let out = false;
      if (top !== undefined) {
        const [p, q, t] = [c[(top + 1) % 3]!, c[(top + 2) % 3]!, c[top]!];
        const len = Math.hypot(q[0]! - p[0]!, q[1]! - p[1]!) || 1;
        const [nx, ny] = [-(q[1]! - p[1]!) / len, (q[0]! - p[0]!) / len];
        const d = (t[0]! - p[0]!) * nx + (t[1]! - p[1]!) * ny;
        const w = Math.sign(d) * 0.05;
        const [mx, my] = [(p[0]! + q[0]!) / 2, (p[1]! + q[1]!) / 2];
        const at = (a: number, b: number) => houseAt(a, b).find((z) => inRing(z.ring, a, b));
        const own = at(mx - nx * w, my - ny * w);
        out = Math.abs(d) > 0.05 && own !== undefined && !at(mx + nx * w, my + ny * w);
        if (out) h = own;
      }
      if (!h || (!steep && !out)) continue;
      const row = bad.get(h.num) ?? { steep: 0, out: 0 };
      if (steep) row.steep += l / 2;
      if (out) row.out += l / 2;
      bad.set(h.num, row);
    }
    const faults = [...bad].filter(([, r]) => r.steep >= 2 || r.out >= 2).map(([k]) => k);
    // (A listed line's roof and a landmark's are as their entries have them, and are named in reports/agents/roofs12.md.)
    const landmark = (k: number) => built.houses.some((h) => h.num === k && landmarkFor(h.ring as [number, number][]));
    const ordinary = faults.filter((k) => !listedHouse(k) && !landmark(k));
    expect(ordinary, ordinary.join(' ')).toEqual([]);
    const listed = faults.filter((k) => listedHouse(k) && built.houses.some((h) => h.num === k && inPlay(h.ring[0]![0], h.ring[0]![1])));
    expect(listed.length, listed.join(' ')).toBeLessThanOrEqual(13);
  });

  it('the two small houses under File 3 keep the roof they had, and their stacks', () => {
    for (const k of KEEP_ROOF) {
      expect(stacksOf(k), String(k)).toHaveLength(1);
    }
  });
});

describe('the stacks', () => {
  const near = (list: readonly (readonly [number, number])[], s: { e: number; n: number }) => list.some((b) => Math.hypot(b[0] - s.e, b[1] - s.n) < 0.3);
  /** Four listed houses' own stacks stand beside their roofs or past their walls, and did before: their one ridge runs out over an inner corner. */
  const ASTRAY = [[-342.9, 595.9], [-287.3, -231.1], [-330.3, 89.4], [12.5, -494.7]] as const;

  it('each stands in a roof, from inside it to clear of it, and on a house', () => {
    const wrong: string[] = [];
    for (const s of stacks) {
      if (near(ASTRAY, s)) continue;
      const on = roofAt(s.e, s.n).filter((t) => inRing(plan(t), s.e, s.n)).map((t) => {
        const d = (t.b[1]! - t.c[1]!) * (t.a[0]! - t.c[0]!) + (t.c[0]! - t.b[0]!) * (t.a[1]! - t.c[1]!);
        const f = ((t.b[1]! - t.c[1]!) * (s.e - t.c[0]!) + (t.c[0]! - t.b[0]!) * (s.n - t.c[1]!)) / d;
        const g = ((t.c[1]! - t.a[1]!) * (s.e - t.c[0]!) + (t.a[0]! - t.c[0]!) * (s.n - t.c[1]!)) / d;
        return f * t.a[2]! + g * t.b[2]! + (1 - f - g) * t.c[2]!;
      });
      if (!on.length || !on.some((h) => h > s.foot - 0.05 && h < s.top - 0.4)) wrong.push(`${s.e.toFixed(1)}, ${s.n.toFixed(1)}: ${s.foot.toFixed(1)} to ${s.top.toFixed(1)}, roof ${on.map((h) => h.toFixed(1)).join(' ')}`);
      else if (!houseAt(s.e, s.n).some((h) => inRing(h.ring, s.e, s.n))) wrong.push(`${s.e.toFixed(1)}, ${s.n.toFixed(1)}: on no house`);
    }
    expect(stacks.length).toBeGreaterThan(7500);
    expect(wrong.slice(0, 12), `${wrong.length} of ${stacks.length}`).toEqual([]);
  });

  it('those within 60 m of the jets\' line are under 26 m, or 10 m and more under the pass', () => {
    for (let i = 1; i < RIVER_PATH.length; i++) {
      const [p, q] = [RIVER_PATH[i - 1]!, RIVER_PATH[i]!];
      const l2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
      for (const s of stacks) {
        const f = Math.max(0, Math.min(1, ((s.e - p[0]) * (q[0] - p[0]) + (s.n - p[1]) * (q[1] - p[1])) / l2));
        if (Math.hypot(p[0] + f * (q[0] - p[0]) - s.e, p[1] + f * (q[1] - p[1]) - s.n) > 60) continue;
        expect(s.top, `${s.e}, ${s.n}`).toBeLessThan(Math.max(26, Math.max(PASS_H, p[2] + f * (q[2] - p[2])) - 10));
      }
    }
  });

  it('none on a shed, a garage or the works; one on each listed house that wanted one, none on those that are left', () => {
    const t = realTownData();
    for (const b of t.features.buildings) {
      if (!noHearth(b.c) || b.k === undefined) continue;
      const h = built.houses.filter((x) => x.num === b.k);
      if (h.length !== 1 || listedHouse(b.k)?.row || (h[0] as { house?: number | null }).house != null) continue;
      expect(stacksOf(b.k).length, `${b.k} ${b.c}`).toBe(0);
    }
    for (const k of LISTED_WANT_STACK) expect(stacksOf(k).length, `listed ${k}`).toBeGreaterThan(0);
    for (const k of LISTED_WITHOUT.keys()) expect(stacksOf(k).length, `listed ${k}`).toBe(0);
    for (const k of KEEP_ONE) expect(stacksOf(k).length, String(k)).toBe(1);
  });

  it('none was put within 6 m of a place of any file', () => {
    /** Those that stood there before: the bank's, the Harbour Office's, the inn's and the houses' on Bayard's Cove. */
    // handoff: (cove) The last stood there first too: the old nest was built against it (game/cove.ts, COVE.nest).
    const BEFORE = [[-317.4, 346.6], [-301, 181.7], [-300.5, 181.1], [-299.9, 178.6], [-273.7, 953.5], [-317.6, 40.6], [-326, 63.7], [-330.2, 58.7], [-311.6, 24.8]] as const;
    const close: string[] = [];
    type At = { e: number; n: number; h: number };
    for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'free']) {
      for (const sitting of [1, 2] as const) {
        if (sitting === 2 && !hasSecondSitting(id)) continue;
        const m = createMission(id, realTown(), undefined, undefined, sitting) as unknown as { gull: { pos: At }; perches: { pos: At }[]; props: { pos: At }[]; guards: { pos: At }[]; items: { pos: At }[] };
        for (const p of [m.gull.pos, ...[...m.perches, ...m.props, ...m.guards, ...m.items].map((x) => x.pos)]) {
          for (const s of stacks) {
            if (Math.hypot(s.e - p.e, s.n - p.n) >= 6 || s.top < p.h - 3 || near(BEFORE, s)) continue;
            close.push(`${id}.${sitting} (${p.e}, ${p.n}): ${s.e.toFixed(1)}, ${s.n.toFixed(1)}`);
          }
        }
      }
    }
    expect(close).toEqual([]);
  }, 240_000);

  it("none stands in File 3's looks: from St Saviour's tower to the Boat Float, and from the nest to the tower", () => {
    const from = [-413.6, 346.3, 30.6] as const;
    const looks: (readonly [readonly [number, number, number], readonly [number, number, number]])[] = [[[-320.89, 346, 15.4], [-413.6, 346.3, 29]]];
    for (let e = -346; e <= -292; e += 3) for (let n = 361; n <= 424; n += 3) looks.push([from, [e, n, 2.5]]);
    // What stood in the looks over the churchyard's corner before, every one to the inch where it was: the two small houses' and four more.
    const BEFORE = [[-362.3, 361.9], [-362.7, 361.1], [-363.5, 366.9], [-363.3, 383.1], [-374.4, 374.6], [-368.9, 369.2]] as const;
    const hit = new Set<string>();
    for (const [p, q] of looks) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (const s of stacks) {
        const f = ((s.e - p[0]) * (q[0] - p[0]) + (s.n - p[1]) * (q[1] - p[1])) / l / l;
        if (f < 0.01 || f > 0.99 || near(BEFORE, s)) continue;
        if (Math.hypot(p[0] + f * (q[0] - p[0]) - s.e, p[1] + f * (q[1] - p[1]) - s.n) < 0.7 && p[2] + f * (q[2] - p[2]) < s.top + 0.75) hit.add(`${s.e.toFixed(1)}, ${s.n.toFixed(1)} top ${s.top.toFixed(1)}`);
      }
    }
    expect([...hit]).toEqual([]);
  });
});

describe('Townstal without its 1970s', () => {
  it('thirteen buildings are out, each by its own place, and nobody of the street stood or sat on one', () => {
    const t = realTownData();
    const out = LATER_AT.filter((x) => x.e < -1500);
    expect(out).toHaveLength(13);
    for (const x of out) {
      expect(t.features.buildings.some((b) => Math.hypot(b.r.reduce((a, p) => a + p[0]!, 0) / b.r.length - x.e, b.r.reduce((a, p) => a + p[1]!, 0) / b.r.length - x.n) < 4), x.why).toBe(false);
      // And its yard is grassed over with it.
      expect(LATER_GROUNDS.some((r) => inRing(r, x.e, x.n)), x.why).toBe(true);
    }
    for (const q of ['high', 'low'] as const) for (const p of street(q).peoplePlan().standing) expect(LATER_GROUNDS.some((r) => inRing(r, p.e, p.n)), `${q} ${p.e}, ${p.n}`).toBe(false);
  }, 240_000);
});
