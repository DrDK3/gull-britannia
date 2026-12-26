/**
 * The last flat boxes of the old town (agent plots12, H-6; R-44, R-45): two that were not there in 1967, one of them but for
 * a row of cottages, and four that stood in another shape. docs/1967/plots12.md.
 */
import { describe, expect, it } from 'vitest';
import { insideRing, landmarkFor } from '../../src/render/landmarks';
import { listedHouse } from '../../src/render/fabric/listed';
import { TOWN_BLOCKS, kingswearParts } from '../../src/render/layout67/plan';
import { M1 } from '../../src/gull/game/m1';
import { M3 } from '../../src/gull/game/m3';
import { realTownData } from '../fabric/realData';
import { addTankPatrol, street } from './moverPlans';
import { realTown } from './realtown';

const t = realTownData();
type P = [number, number];
/** Each block, how many ranges it is, and its highest ridge less the flat top it replaces (m, at most). */
const BLOCKS = ([[2892, 4, 0.9], [2888, 4, 2.2], [2907, 2, 1.3], [2418, 2, -2.9], [2436, 2, 1.6]] as const).map(([k, count, rise]) => {
  const b = t.features.buildings.find((x) => x.k === k)!;
  return { k, count, rise, b, parts: kingswearParts(b)! };
});
const near = (r: readonly (readonly [number, number])[], e: number, n: number) => {
  let m = Infinity;
  r.forEach((a, i) => {
    const q = r[(i + 1) % r.length]!;
    const [dx, dy] = [q[0] - a[0], q[1] - a[1]];
    const f = Math.max(0, Math.min(1, ((e - a[0]) * dx + (n - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(e - a[0] - f * dx, n - a[1] - f * dy));
  });
  return m;
};

describe('the last flat boxes of the old town', () => {
  it('takes the apartments on Victoria Road out by their place, and nothing else', () => {
    expect(t.features.buildings.some((b) => b.k === 2502)).toBe(false);
    for (const k of [2501, 2503]) expect(t.features.buildings.some((b) => b.k === k), `${k}`).toBe(true);
    expect(t.features.buildings.some((b) => insideRing(b.r as P[], -575.9, 372.3))).toBe(false);
  });

  it('draws the rest as ranges, under their own numbers and in their own outlines', () => {
    for (const { k, count, b, parts } of BLOCKS) {
      expect(listedHouse(k), `${k}`).toBeUndefined();
      expect(landmarkFor(b.r), `${k}`).toBeUndefined();
      expect(parts).toHaveLength(count);
      expect(TOWN_BLOCKS.filter((x) => x.k === k)).toHaveLength(1);
      for (const p of parts) p.r.forEach((a, i) => {
        const q = p.r[(i + 1) % 4]!;
        for (let f = 0; f < 1; f += 0.05) {
          const [e, n] = [a[0] + (q[0] - a[0]) * f, a[1] + (q[1] - a[1]) * f];
          if (!insideRing(b.r as P[], e, n)) expect(near(b.r, e, n), `${k} at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeLessThan(0.75);
        }
      });
    }
  });

  it('has their eaves over their ground and their ridges no higher than said', () => {
    for (const { k, rise, b, parts } of BLOCKS) {
      const top = Math.max(...parts.map((p) => p.t));
      console.log(`${k}: flat at ${b.t}, now ${top.toFixed(2)}; eaves ${parts.map((p) => p.e.toFixed(1)).join(', ')}`);
      expect(top - b.t, `${k}`).toBeLessThanOrEqual(rise);
      for (const p of parts) {
        for (const [e, n] of p.r) expect(p.e - t.groundAt(e, n), `${k} at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeGreaterThan(2.5);
        expect(p.e - Math.min(...p.r.map(([e, n]) => t.groundAt(e, n))), `${k}`).toBeLessThan(9.4);
      }
    }
  });

  it('leaves what the sheets leave blank open', () => {
    const open: Record<number, P[]> = { 2892: [[-388, 737], [-380, 738]], 2907: [[-405, 193]], 2436: [[-618, 359.5]] };
    for (const { k, parts } of BLOCKS) for (const [e, n] of open[k] ?? []) for (const p of parts) expect(insideRing(p.r, e, n), `${k}`).toBe(false);
  });

  it('stands clear of the people, the tank, free flight’s station on the Guildhall and the files’ lines', () => {
    for (const detail of ['high', 'low'] as const) {
      const s = street(detail);
      for (const [e, n] of s.standingNow()) for (const x of BLOCKS) for (const p of x.parts) expect(insideRing(p.r, e, n), `${detail}: someone in ${x.k}`).toBe(false);
      for (let i = 0; i < 4000; i++) {
        const len = s.routeLength(i);
        if (!(len > 0)) continue;
        for (let d = 0; d <= len; d += 0.5) {
          const q = s.routeAt(i, d);
          for (const x of BLOCKS) {
            if (Math.abs(q.e - x.b.r[0]![0]) > 50 || Math.abs(q.n - x.b.r[0]![1]) > 50) continue;
            for (const p of x.parts) expect(insideRing(p.r, q.e, q.n), `${detail}: route ${i} in ${x.k}`).toBe(false);
          }
        }
      }
    }
    const swept = addTankPatrol(realTown()).sweep();
    for (const x of BLOCKS) for (const p of x.parts) for (const [e, n] of p.r) expect(swept(e, n, 1.5), `${x.k}`).toBe(false);
    // The station is on the stack of the Guildhall's east gable (16.4 m), which now stands clear of the house against it.
    for (const p of BLOCKS.find((x) => x.k === 2418)!.parts) expect(p.t).toBeLessThan(16.44 - 3);
    const lines: [{ e: number; n: number }, { e: number; n: number }][] = [[M1.nest, M1.table], [M1.nest, M1.stationRoof], [M3.nest, { e: -396, n: 346 }]];
    for (const [a, z] of lines) for (let f = 0; f <= 1; f += 0.02) for (const x of BLOCKS) expect(near(x.b.r, a.e + (z.e - a.e) * f, a.n + (z.n - a.n) * f), `${x.k}`).toBeGreaterThan(20);
  });
});
