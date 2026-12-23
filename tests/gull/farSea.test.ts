/**
 * (the ninth review, Z-5) The far sea is a ring round the eye, not a sheet under it. As a 40 km sheet of two triangles
 * whose shared edge ran under the eye, a software renderer drew it over the whole river in one flat colour when the eye
 * looked exactly along that edge. The ring begins inside the near mesh's rim, reaches past the camera's far plane, lies
 * flat and faces up, and no piece of it comes near the eye.
 */
import { describe, expect, it } from 'vitest';
import { FAR_SEA_FROM_M, FAR_SEA_SEGMENTS, FAR_SEA_TO_M, NEAR_SEA_RIM_M, NEAR_SEA_SEGMENTS, farSeaGeometry } from '../../src/render/water';

/** The camera's far plane (m): src/gull/view/gullScene.ts. */
const FAR_PLANE_M = 25000;

/** The least distance from the origin to the segment a-b, on the plan. */
function toSegment(ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, -(ax * dx + az * dz) / (dx * dx + dz * dz)));
  return Math.hypot(ax + t * dx, az + t * dz);
}

describe('the far sea', () => {
  const g = farSeaGeometry();
  const p = g.getAttribute('position');
  const idx = g.getIndex()!;

  it('begins inside the near mesh’s rim and reaches past the far plane', () => {
    // The near mesh's rim is a polygon: its flats are a little inside its corners.
    expect(FAR_SEA_FROM_M).toBeLessThan(NEAR_SEA_RIM_M * Math.cos(Math.PI / NEAR_SEA_SEGMENTS) - 50);
    // The ring's outer edge is a polygon too.
    expect(FAR_SEA_TO_M * Math.cos(Math.PI / FAR_SEA_SEGMENTS)).toBeGreaterThan(FAR_PLANE_M);
  });

  it('lies flat, faces up, and no piece of it comes near the eye', () => {
    let nearest = Infinity;
    for (let i = 0; i < p.count; i++) expect(Math.abs(p.getY(i))).toBeLessThan(1e-6);
    expect(idx.count).toBe(FAR_SEA_SEGMENTS * 3 * 2 * 3);
    for (let t = 0; t < idx.count; t += 3) {
      const [a, b, c] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
      const [ax, az, bx, bz, cx, cz] = [p.getX(a), p.getZ(a), p.getX(b), p.getZ(b), p.getX(c), p.getZ(c)];
      // Wound so that it faces up (y of the cross product of two edges).
      expect((bz - az) * (cx - ax) - (bx - ax) * (cz - az)).toBeGreaterThan(0);
      nearest = Math.min(nearest, toSegment(ax, az, bx, bz), toSegment(bx, bz, cx, cz), toSegment(cx, cz, ax, az));
    }
    expect(nearest).toBeGreaterThan(FAR_SEA_FROM_M * Math.cos(Math.PI / FAR_SEA_SEGMENTS) - 1);
    expect(nearest).toBeGreaterThan(1600);
  });

  it('has no edge on an axis or a diagonal, where an eye is most often turned', () => {
    for (let i = 0; i < p.count; i++) {
      const deg = (Math.atan2(p.getZ(i), p.getX(i)) * 180) / Math.PI;
      const off = Math.abs(((deg % 45) + 45) % 45);
      expect(Math.min(off, 45 - off)).toBeGreaterThan(1);
    }
  });
});
