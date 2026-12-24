import { describe, expect, it } from 'vitest';
import { bandSdf, buildGroundMask, decode, encode, pictureGreen, ringSdf, surfaceAt, type GroundInput, type MaskGrid } from '../../src/render/ground67/mask';
import { GROUND_AREAS, GROUND_GRID, WHARF_RAILS } from '../../src/render/ground67/areas';
import { groundMaskFromData, townSampler } from '../../src/render/ground67/source';
import { inside, AREAS } from '../../src/render/layout67/plan';

const grid: MaskGrid = { e0: 0, n0: 0, cell: 2, nx: 60, ny: 60 };
const square = (e: number, n: number, w: number, h: number) =>
  [
    [e, n],
    [e + w, n],
    [e + w, n + h],
    [e, n + h],
  ] as [number, number][];

/** A stand-in harbour: a quay wall along e = 10 (water to the west), a house, a road and a path from it; level ground at 4 m. */
function harbour(over: Partial<GroundInput> = {}): GroundInput {
  return {
    grid,
    buildings: [square(60, 40, 10, 10)],
    quays: [{ line: [[10, 0], [10, 120]] }],
    roads: [{ l: [[90, 0], [90, 120]], half: 4 }],
    paths: [{ l: [[72, 45], [90, 45]], half: 0.6 }], // (ground10) what joins the house's yard to the road
    lawns: [],
    ground: (e) => (e < 10 ? -1 : 4),
    green: () => 0,
    towns: [{ eMin: 0, eMax: 120, nMin: 0, nMax: 120 }],
    areas: [],
    ...over,
  };
}

describe('signed distances', () => {
  it('are negative inside a ring and measure to its nearest edge', () => {
    const r = square(0, 0, 10, 10);
    expect(ringSdf(r, 5, 5)).toBeCloseTo(-5);
    expect(ringSdf(r, 13, 5)).toBeCloseTo(3);
    expect(bandSdf([[0, 0], [10, 0]], 4, 5, 1)).toBeCloseTo(-1);
  });
  it('round-trip through a byte to 1/32 m within the range', () => {
    for (const d of [-3.9, -1, -0.03, 0, 0.5, 3.9]) expect(decode(encode(d))).toBeCloseTo(d, 1);
    expect(decode(encode(-50))).toBeCloseTo(-4, 1);
  });
});

describe('the automatic rules', () => {
  const m = buildGroundMask(harbour());
  it('lay setts along the top of a quay wall, then tar behind it', () => {
    expect(surfaceAt(m, grid, 11, 60)).toBe('setts');
    expect(surfaceAt(m, grid, 20, 60)).toBe('tar');
  });
  it('do not pave the foreshore below the tide', () => {
    expect(surfaceAt(m, grid, 5, 60)).toBeUndefined();
  });
  it('lay flags along a house front in the low town, tar beyond', () => {
    expect(surfaceAt(m, grid, 71, 45)).toBe('flags');
    expect(surfaceAt(m, grid, 75, 45)).toBe('tar');
  });
  it('leave open ground away from quays, houses and roads', () => {
    expect(surfaceAt(m, grid, 40, 110)).toBeUndefined();
  });
  it('leave a lawn alone, and a garden the picture shows above the low town', () => {
    const lawn = buildGroundMask(harbour({ lawns: [square(14, 50, 20, 20)] }));
    expect(surfaceAt(lawn, grid, 24, 60)).toBeUndefined();
    const high = buildGroundMask(harbour({ ground: () => 30, quays: [], green: (e) => (e < 66 ? 1 : 0) }));
    expect(surfaceAt(high, grid, 58, 45)).toBeUndefined();
    expect(surfaceAt(high, grid, 72, 45)).toBeDefined();
  });
  it('leave steep ground alone', () => {
    const steep = buildGroundMask(harbour({ ground: (e) => 4 + e * 0.5, quays: [] }));
    expect(surfaceAt(steep, grid, 71, 45)).toBeUndefined();
  });
  it('grass a yard behind a house that no road, path or quay is joined to (B-10)', () => {
    let taken = { patches: 0, cells: 0 };
    const loose = (t: typeof taken) => (taken = t);
    const lost = buildGroundMask(harbour({ ground: () => 30, quays: [], paths: [], loose }));
    expect(surfaceAt(lost, grid, 72, 45)).toBeUndefined();
    expect(taken.patches).toBe(1);
    expect(taken.cells).toBeGreaterThan(20);
    // No edge is left where it lay: every channel is outside its surface.
    const k = (22 * grid.nx + 36) * 4;
    for (let c = 0; c < 4; c++) expect(decode(lost[k + c]!)).toBeGreaterThan(0.4);
    // A road, a path or a hand-drawn place at its edge keeps it.
    for (const over of [
      { roads: [{ l: [[78, 0], [78, 120]] as [number, number][], half: 4 }] },
      { paths: [{ l: [[72, 60], [72, 49]] as [number, number][], half: 0.6 }] },
      { areas: [{ id: 'a', surface: 'loose' as const, ring: square(72, 44, 6, 6), was: '', confidence: 'low' as const }] },
    ]) {
      const kept = buildGroundMask(harbour({ ground: () => 30, quays: [], paths: [], loose, ...over }));
      expect(surfaceAt(kept, grid, 58, 45)).toBeDefined();
      expect(taken.patches).toBe(0);
    }
  });
  it('cut each edge where the distance crosses zero, between texels (not on the texel grid)', () => {
    // The setts band ends 2.2 m from the wall at e = 10: between the texel centres at e = 11 and 13.
    const k = (i: number) => (30 * grid.nx + i) * 4 + 1;
    const a = decode(m[k(5)]!);
    const b = decode(m[k(6)]!);
    const zero = 11 + (2 * a) / (a - b);
    expect(zero).toBeCloseTo(12.2, 1);
  });
});

describe('hand-drawn places', () => {
  it('override the rules, a later one over an earlier one, and only above the tide unless wet', () => {
    const m = buildGroundMask(
      harbour({
        areas: [
          { id: 'a', surface: 'loose', ring: square(14, 20, 30, 30), was: '', confidence: 'low' },
          { id: 'b', surface: 'setts', ring: square(30, 20, 10, 10), was: '', confidence: 'low' },
          { id: 'slip', surface: 'flags', line: [[0, 100], [20, 100]], width: 6, wet: true, was: '', confidence: 'low' },
        ],
      }),
    );
    expect(surfaceAt(m, grid, 20, 40)).toBe('loose');
    expect(surfaceAt(m, grid, 35, 25)).toBe('setts');
    expect(surfaceAt(m, grid, 5, 100)).toBe('flags');
  });
  it('the real places are well formed', () => {
    for (const a of GROUND_AREAS) {
      expect(a.ring || a.line, a.id).toBeTruthy();
      if (a.ring) expect(a.ring.length, a.id).toBeGreaterThanOrEqual(3);
      for (const [e, n] of a.ring ?? a.line ?? []) {
        expect(e).toBeGreaterThan(GROUND_GRID.e0);
        expect(n).toBeGreaterThan(GROUND_GRID.n0);
        expect(e).toBeLessThan(GROUND_GRID.e0 + GROUND_GRID.nx * GROUND_GRID.cell);
        expect(n).toBeLessThan(GROUND_GRID.n0 + GROUND_GRID.ny * GROUND_GRID.cell);
      }
    }
  });
  it("Kingswear's wharf rails lie on the layout's cleared wharf", () => {
    const wharf = AREAS.find((a) => a.id === 'kingswear-wharf')!;
    for (const [e, n] of WHARF_RAILS.flat()) expect(inside(wharf.ring, e, n) || e > 110).toBe(true);
  });
});

describe('the picture and the grid', () => {
  it('judges a green pixel green and a grey one not', () => {
    const px = new Uint8ClampedArray([60, 120, 40, 255, 120, 120, 120, 255, 60, 120, 40, 255, 120, 120, 120, 255]);
    const g = pictureGreen(px, { nx: 2, ny: 2, cell: 10, e0: 0, n0: 0 });
    expect(g(2, 18)).toBeGreaterThan(0.9);
    expect(g(18, 18)).toBeLessThan(0.1);
  });
  it('samples the town grid bilinearly', () => {
    const s = townSampler({ spec: { e0: 0, n0: 0, cell: 4, nx: 2, ny: 2 }, values: new Float32Array([0, 4, 0, 4]) });
    expect(s(4, 2)).toBeCloseTo(2);
  });
  it('builds the whole mask from plain data', () => {
    const m = groundMaskFromData({ buildings: [], quays: [], roads: [] });
    expect(m.length).toBe(GROUND_GRID.nx * GROUND_GRID.ny * 4);
    // Without the ground, only the wet slips are painted.
    expect(surfaceAt(m, GROUND_GRID, -294.8, 103.1)).toBe('flags');
    expect(surfaceAt(m, GROUND_GRID, -350, 400)).toBeUndefined();
  });
});
