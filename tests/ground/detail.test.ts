import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PARKED_GRID, PARKED_IN, PARKED_OUT, parkedField, stoodDistance } from '../../src/render/ground67/parked';
import { GROUND_UNIFORMS } from '../../src/render/ground67/uniforms';
import { PATINA } from '../../src/render/patina';
import { buildDetail, DETAIL, DETAIL_LAYERS, skySeen, SLOPE_MOST } from '../../src/render/ground67/detail';

/** Gull Britannia (paving): the grounds' detail is level on the whole, tiles without a seam and is the same every time. */
describe('the grounds’ detail', () => {
  const N = 256;
  const px = buildDetail(N);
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

  it('the ground sees a third of the sky at a wall’s foot and all but all of it four metres out', () => {
    expect(skySeen(0)).toBeCloseTo(0.34, 2);
    expect(skySeen(4)).toBeGreaterThan(0.99);
    expect(skySeen(1)).toBeGreaterThan(skySeen(0.5));
  });
});

describe('the dark under what is parked', () => {
  it('lies under the vehicle and a hand or two about it, and nowhere else', () => {
    const car = { e: -274.7, n: 404.5, yaw: -4.622, half: [1.95, 0.75] as const };
    expect(stoodDistance(car, car.e, car.n)).toBeCloseTo(-0.75, 5);
    expect(stoodDistance(car, car.e + Math.sin(car.yaw) * 3, car.n + Math.cos(car.yaw) * 3)).toBeCloseTo(1.05, 5);
    const f = parkedField([car]);
    const g = PARKED_GRID;
    const at = (e: number, n: number) => (f[Math.floor((n - g.n0) / g.cell) * g.nx + Math.floor((e - g.e0) / g.cell)]! * (PARKED_IN + PARKED_OUT)) / 255 - PARKED_IN;
    expect(at(car.e, car.n)).toBeLessThan(0);
    expect(at(car.e + 9, car.n)).toBe(PARKED_OUT);
    expect(f.reduce((s, b) => s + (b < 255 ? 1 : 0), 0)).toBeLessThan(60);
  });
});

describe('the shaders’ words', () => {
  // A program with one of these is not drawn at all, and the page only warns of it.
  const RESERVED = /\b(?:float|vec[234]|int|bool)\s+(?:patch|sample|filter|input|output|common|active|cast|half|fixed|partition|using|template|union|resource|external|interface|goto|asm|class|enum|typedef|namespace|superp|smooth|flat|image2D)\b/;
  it('no variable of the ground’s has a name GLSL keeps to itself', () => {
    for (const file of ['src/gull/view/mud.ts', 'src/render/ground67/detail.ts', 'src/render/ground67/paint.ts', 'src/render/ground67/pack.ts', 'src/render/ground67/parked.ts', 'src/render/ground67/slips.ts', 'src/render/green/ground.ts', 'src/render/roads.ts']) {
      const bad = readFileSync(file, 'utf8').split('\n').filter((l) => RESERVED.test(l));
      expect(bad, file).toEqual([]);
    }
  });
});

it('the ground is wet by the town’s one number, the roofs’ and the walls’', () => {
  expect(GROUND_UNIFORMS.uWet).toBe(PATINA.uWet);
});
