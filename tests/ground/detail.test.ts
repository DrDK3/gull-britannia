import { describe, expect, it } from 'vitest';
import { buildDetail, DETAIL, DETAIL_LAYERS, skySeen, SLOPE_MOST } from '../../src/render/ground67/detail';

/** Gull Britannia (paving): the grounds' detail is level on the whole, tiles without a seam and is the same every time. */
describe('the grounds’ detail', () => {
  const N = 256;
  const t0 = Date.now();
  const px = buildDetail(N);
  const ms = Date.now() - t0;
  const at = (l: number, i: number, j: number, c: number) => px[(l * N * N + j * N + i) * 4 + c]!;

  it('has a layer for each ground, made the same every time', () => {
    expect(Object.keys(DETAIL).length).toBe(DETAIL_LAYERS);
    expect(new Set(Object.values(DETAIL).map((d) => d.layer)).size).toBe(DETAIL_LAYERS);
    expect(px.length).toBe(N * N * 4 * DETAIL_LAYERS);
    expect(Buffer.compare(Buffer.from(buildDetail(N)), Buffer.from(px))).toBe(0);
  });

  for (const [name, d] of Object.entries(DETAIL)) {
    it(`${name}: level on the whole, neither flat nor all cliffs, a middling tone, no seam`, () => {
      const sum = [0, 0, 0, 0];
      let steep = 0;
      let cut = 0;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          for (let c = 0; c < 4; c++) sum[c]! += at(d.layer, i, j, c);
          const r = at(d.layer, i, j, 0);
          const g = at(d.layer, i, j, 1);
          steep += Math.hypot(r - 128, g - 128) / 127;
          if (r <= 1 || r >= 254 || g <= 1 || g >= 254) cut++;
        }
      }
      const mean = sum.map((x) => x / (N * N));
      expect(Math.abs(mean[0]! - 128)).toBeLessThan(2);
      expect(Math.abs(mean[1]! - 128)).toBeLessThan(2);
      expect(Math.abs(mean[3]! - 127.5)).toBeLessThan(4);
      const slope = (steep / (N * N)) * SLOPE_MOST;
      expect(slope).toBeGreaterThan(0.04);
      expect(slope).toBeLessThan(0.5);
      expect(cut / (N * N)).toBeLessThan(0.03);
      // Across the tile's edge the height steps no more than it does between any two columns inside.
      const stepAt = (i: number) => {
        let s = 0;
        for (let j = 0; j < N; j++) s += Math.abs(at(d.layer, i, j, 2) - at(d.layer, (i + 1) % N, j, 2));
        return s / N;
      };
      const inside = Array.from({ length: 32 }, (_, k) => stepAt(k * 7 + 3));
      expect(stepAt(N - 1)).toBeLessThan(Math.max(...inside) * 1.25 + 1);
    });
  }

  it('the ground sees about half the sky at a wall’s foot and all but all of it four metres out', () => {
    expect(skySeen(0)).toBeCloseTo(0.45, 2);
    expect(skySeen(4)).toBeGreaterThan(0.99);
    expect(skySeen(1)).toBeGreaterThan(skySeen(0.5));
  });
});
