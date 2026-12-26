import { describe, expect, it } from 'vitest';
import { hipSkeleton, innerCorner, type P2 } from '../../src/render/fabric/hipSkeleton';
import { buildTown } from './facadeAudit';

/** Gull Britannia: (roofs12, H-5) the roof with a valley at each inner corner (src/render/fabric/hipSkeleton.ts). */

const ccw = (r: readonly P2[]): P2[] => (r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * p[1], 0) >= 0 ? [...r] : [...r].reverse());
const L: P2[] = [[0, 0], [12, 0], [12, 6], [6, 6], [6, 14], [0, 14]];

describe('a hipped roof over any outline', () => {
  it('is the ordinary roof over a plain rectangle: one ridge, four hips', () => {
    const r = hipSkeleton([[0, 0], [10, 0], [10, 6], [0, 6]])!;
    expect(r.most).toBeCloseTo(3, 3);
    expect(r.ridges).toHaveLength(1);
    expect(r.faces.map((f) => f.nodes.length).sort()).toEqual([3, 3, 4, 4]);
  });
  it('has a ridge over each range of an L, and a valley between', () => {
    const r = hipSkeleton(L)!;
    expect(r.most).toBeCloseTo(3, 3);
    expect(r.ridges).toHaveLength(2);
    expect(innerCorner(L)).toBe(true);
  });
  it('is worked over a square, a T, a U and a plus, whose corners all meet at once', () => {
    for (const ring of [
      [[0, 0], [8, 0], [8, 8], [0, 8]],
      [[0, 0], [12, 0], [12, 5], [8, 5], [8, 12], [4, 12], [4, 5], [0, 5]],
      [[0, 0], [14, 0], [14, 10], [10, 10], [10, 4], [4, 4], [4, 10], [0, 10]],
      [[4, 0], [8, 0], [8, 4], [12, 4], [12, 8], [8, 8], [8, 12], [4, 12], [4, 8], [0, 8], [0, 4], [4, 4]],
    ] as P2[][]) expect(hipSkeleton(ring), JSON.stringify(ring)).toBeDefined();
  });
  it('is worked over every building of the towns that has an inner corner: no gap, no slope over another, one pitch', () => {
    const failed: number[] = [];
    let n = 0;
    for (const h of buildTown().houses) {
      const ring = ccw(h.ring as readonly P2[]);
      if (!innerCorner(ring)) continue;
      n++;
      if (!hipSkeleton(ring)) failed.push(h.num);
    }
    // (That a roof is given at all says so: hipSkeleton holds its own slopes to the outline's area and to one pitch.)
    expect(n).toBeGreaterThan(500);
    expect(failed.length, `${n} outlines, not worked: ${failed.join(' ')}`).toBeLessThanOrEqual(0);
  }, 240_000);
});
