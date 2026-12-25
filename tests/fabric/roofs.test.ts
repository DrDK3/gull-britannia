import { describe, expect, it } from 'vitest';
import { END, ROOF, inwardOf, roofEnds, roofKind, turns } from '../../src/render/fabric/roofs';

/** Gull Britannia: (houses) what a roof's triangles tell the shader (src/render/fabric/roofs.ts). */
describe('a roof’s covering and its ends', () => {
  const house = { tile: false, flat: false, shed: false, oldTown: true, listed: false };

  it('packs the two ends and the stacks so that the shader’s mod and floor take them apart', () => {
    for (const a of Object.values(END)) for (const b of Object.values(END)) for (const sa of [false, true]) for (const sb of [false, true]) {
      const x = roofEnds(a, b, sa, sb);
      expect([x % 8, Math.floor(x / 8) % 8, Math.floor(x / 64) % 2 === 1, Math.floor(x / 128) === 1]).toEqual([a, b, sa, sb]);
    }
  });

  it('measures in from an end’s line, whichever way the line is given', () => {
    for (const [p, q] of [[[0, 0], [0, 5]], [[0, 5], [0, 0]]] as const) {
      const d = inwardOf(p, q, [8, 2]);
      expect(d(8, 2)).toBeCloseTo(8);
      expect(d(-1, 9)).toBeCloseTo(-1);
    }
  });

  it('finds a hip at a corner and none at a vertex along a straight wall', () => {
    expect(turns([0, 0], [5, 0], [5, 5])).toBe(true);
    expect(turns([0, 0], [5, 0], [10, 0.4])).toBe(false);
  });

  it('keeps tile tile, and gives sheet to sheds only', () => {
    const kinds = (o: Partial<Parameters<typeof roofKind>[1]>) => Array.from({ length: 4000 }, (_, k) => roofKind(k, { ...house, ...o }));
    expect(new Set(kinds({ tile: true }))).toEqual(new Set([ROOF.tile]));
    const houses = kinds({});
    expect(houses.some((k) => k === ROOF.asbestos || k === ROOF.iron)).toBe(false);
    const share = (ks: number[], k: number) => ks.filter((x) => x === k).length / ks.length;
    expect(share(houses, ROOF.slurried)).toBeGreaterThan(0.05);
    expect(share(houses, ROOF.slurried)).toBeLessThan(0.1);
    const sheds = kinds({ shed: true, oldTown: false });
    expect(share(sheds, ROOF.asbestos) + share(sheds, ROOF.iron)).toBeGreaterThan(0.48);
  });
});
