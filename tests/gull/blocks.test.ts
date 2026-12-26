/**
 * The big flat-topped blocks of the old streets drawn as the ranges the old sheets hatch (agent blocks, D371:
 * src/render/layout67/plan.ts TOWN_BLOCKS), on the real town. docs/1967/blocks.md.
 */
import { describe, expect, it } from 'vitest';
import { LANDMARKS, insideRing, landmarkFor } from '../../src/render/landmarks';
import { listedHouse } from '../../src/render/fabric/listed';
import { TOWN_BLOCKS, kingswearParts } from '../../src/render/layout67/plan';
import { M1 } from '../../src/gull/game/m1';
import { M3 } from '../../src/gull/game/m3';
import { realTownData } from '../fabric/realData';
import { addTankPatrol, street } from './moverPlans';
import { realTown } from './realtown';

const t = realTownData();
type P = [number, number];
/** Each block, and the most its highest ridge stands over the flat top it replaces (m). */
const RISE: Record<number, number> = { 3077: 1.1, 2646: 2.2, 2644: 2.3, 2478: 2.4 };
const BLOCKS = Object.keys(RISE).map((k) => {
  const b = t.features.buildings.find((x) => x.k === +k)!;
  return { k: +k, b, parts: kingswearParts(b)! };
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

describe('the old streets’ big blocks, as their ranges', () => {
  it('are ordinary houses, under their own numbers, in their own outlines', () => {
    for (const { k, b, parts } of BLOCKS) {
      expect(listedHouse(k), `${k}`).toBeUndefined();
      expect(landmarkFor(b.r), `${k}`).toBeUndefined();
      expect(parts).toHaveLength(TOWN_BLOCKS.find((x) => x.k === k)!.parts.length);
      for (const p of parts) {
        for (let i = 0; i < 4; i++) {
          const [a, q] = [p.r[i]!, p.r[(i + 1) % 4]!];
          for (let f = 0; f < 1; f += 0.05) {
            const [e, n] = [a[0] + (q[0] - a[0]) * f, a[1] + (q[1] - a[1]) * f];
            // A corner may stand a hand or two over an outline that is not square.
            if (!insideRing(b.r as P[], e, n)) expect(near(b.r, e, n), `${k} at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeLessThan(0.75);
          }
        }
      }
    }
  });

  it('have their eaves over their ground, and their ridges no higher than said', () => {
    for (const { k, b, parts } of BLOCKS) {
      const top = Math.max(...parts.map((p) => p.t));
      console.log(`${k}: flat at ${b.t}, now ${top.toFixed(2)}`);
      expect(top - b.t, `${k}`).toBeLessThanOrEqual(RISE[k]!);
      expect(top - b.t, `${k}`).toBeGreaterThan(0);
      for (const p of parts) {
        for (const [e, n] of p.r) expect(p.e - t.groundAt(e, n), `${k} at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeGreaterThan(2.5);
        // From the lowest ground under a wall to the eaves: a house of these streets, not a block of flats.
        expect(p.e - Math.min(...p.r.map(([e, n]) => t.groundAt(e, n))), `${k}`).toBeLessThan(9.2);
      }
    }
  });

  it('leave the unhatched half of the block on Roseville Street open', () => {
    const { parts } = BLOCKS.find((x) => x.k === 2478)!;
    for (const [e, n] of [[-588, 394], [-580, 391], [-590, 383]] as P[]) for (const p of parts) expect(insideRing(p.r, e, n)).toBe(false);
  });

  it('stand clear of the people, the tank and the files’ ways', () => {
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
    // From File 1's nest to the table at the cove, and from the nest to the station: no block within 10 m of the line.
    // From File 3's nest on the bank to St Saviour's tower and over the Boat Float: none within 60 m.
    const lines: [string, { e: number; n: number }, { e: number; n: number }, number][] = [
      ['nest to table', M1.nest, M1.table, 10],
      ['nest to station', M1.nest, M1.stationRoof, 50],
      ['the bank to the tower', M3.nest, { e: -396, n: 346 }, 60],
    ];
    for (const [what, a, z, clear] of lines) for (let f = 0; f <= 1; f += 0.02) for (const x of BLOCKS) expect(near(x.b.r, a.e + (z.e - a.e) * f, a.n + (z.n - a.n) * f), `${what}: ${x.k}`).toBeGreaterThan(clear);
  });
});

describe('the brick shed at Noss (D372)', () => {
  const b = t.features.buildings.find((x) => x.k === 3173)!;
  const spec = LANDMARKS.find((x) => x.id === 'noss-shed')!;
  it('stands on its yard, under the works beside it', () => {
    expect(landmarkFor(b.r as P[])!.id).toBe('noss-shed');
    const h = spec.heights!;
    for (const [e, n] of b.r) expect(h.eaves! - t.groundAt(e, n), `${e}, ${n}`).toBeGreaterThan(3.5);
    // Its ridge is under a metre over the hall's flat top beside it, and under the works' highest bays (12.2 m).
    const hall = t.features.buildings.find((x) => x.k === 3190)!;
    expect(h.top! - hall.t).toBeLessThan(1);
    expect(h.top!).toBeLessThan(12.2);
  });
  it('has nobody and no path inside its walls', () => {
    for (const detail of ['high', 'low'] as const) for (const [e, n] of street(detail).standingNow()) expect(insideRing(b.r as P[], e, n)).toBe(false);
  });
});
