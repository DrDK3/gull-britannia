import { describe, expect, it } from 'vitest';
import { LAWNS, VERGES, inRing } from '../../src/render/green/greenMask';
import { GROUND_GRID } from '../../src/render/ground67/areas';
import { NEW_GROUND_LANES, openGroundGlsl, rubbleGlsl, stonesGlsl } from '../../src/render/ground67/grain';
import { buildCourseField, courseAt, decode, NO_EDGE, surfaceAt, type MaskGrid } from '../../src/render/ground67/mask';
import { GROUND_DAMP, GROUND_PAINT } from '../../src/render/ground67/paint';
import { groundMaskFromData } from '../../src/render/ground67/source';
import { openPaint, ROAD_STYLE, roadWidth } from '../../src/render/roads';
import { realTownData } from '../fabric/realData';

/** Gull Britannia (groundeye): the ground at a gull's eye (reports/agents/groundeye.md, docs/1967/groundeye.md). Drawing only. */

describe('the wall distance in the courses\' field', () => {
  const grid: MaskGrid = { e0: 0, n0: 0, cell: 2, nx: 60, ny: 60 };
  const field = buildCourseField({
    grid,
    buildings: [[[60, 40], [80, 40], [80, 60], [60, 60]]],
    quays: [],
    roads: [],
    towns: [{ eMin: 0, eMax: 120, nMin: 0, nMax: 120 }],
  });
  const at = (e: number, n: number) => (Math.floor(n / 2) * grid.nx + Math.floor(e / 2)) * 4;
  it('is metres to the nearest house, negative inside it', () => {
    expect(decode(field[at(70, 37) + 2]!)).toBeCloseTo(3, 1);
    expect(decode(field[at(70, 39) + 2]!)).toBeCloseTo(1, 1);
    expect(decode(field[at(70, 41) + 2]!)).toBeCloseTo(-1, 1);
    expect(decode(field[at(70, 20) + 2]!)).toBeGreaterThan(3.9);
  });
  it('says apart that no edge was in reach', () => {
    expect(field[at(10, 10) + 3]).toBe(NO_EDGE);
    expect(courseAt(field, grid, 10, 10)).toBeUndefined();
    expect(courseAt(field, grid, 70, 37)).toBeDefined();
  });
});

describe('the open grounds of 1967', () => {
  const t = realTownData();
  let loose = { patches: 0, cells: 0 };
  const mask = groundMaskFromData({
    buildings: t.features.buildings.map((b) => b.r),
    quays: t.quays.map((q) => ({ line: q.line.map((p) => [p[0], p[1]] as [number, number]), top: q.top })),
    roads: t.roads.roads
      .filter((r) => r.c !== 'f' && r.c !== 'w' && r.c !== 'x' && r.l.length >= 2)
      .map((r) => ({ l: r.l.map((p) => [p[0], p[1]] as [number, number]), half: roadWidth(r.c, r.n, r.l[0]![0], r.l[0]![1]) / 2 + (ROAD_STYLE.pavement[r.c] ?? 0) })),
    // handoff: (ground10) the footpaths, as the game gives them, and how many patches joined to nothing were grassed.
    paths: t.roads.roads
      .filter((r) => (r.c === 'f' || r.c === 'w' || r.c === 'x') && r.l.length >= 2)
      .map((r) => ({ l: r.l.map((p) => [p[0], p[1]] as [number, number]), half: roadWidth(r.c, r.n, r.l[0]![0], r.l[0]![1]) / 2 })),
    town: { spec: t.town.spec, values: Float32Array.from(t.town.values) },
  }, (taken) => (loose = taken));
  it('has no paving in the grass behind houses, joined to nothing (B-10)', () => {
    // Crowther's Hill, Clarence Street and Church Hill at Kingswear (the tenth review's own eyes).
    for (const [e, n] of [[-507.5, 238], [-507, 251.5], [-545, 215], [-419, 703], [108, -2]] as const) {
      expect(surfaceAt(mask, GROUND_GRID, e, n), `${e},${n}`).toBeUndefined();
    }
    // A yard with a way to it is kept: the courts off Crowther's Hill and beside Clarence Street.
    for (const [e, n] of [[-471, 285], [-480, 275], [-366, 692]] as const) expect(surfaceAt(mask, GROUND_GRID, e, n), `${e},${n}`).toBeDefined();
    expect(loose.patches).toBeGreaterThan(100);
  });
  it("are gravel, not a car park's tar", () => {
    for (const [e, n] of [[-350, 520], [-380, 500], [-310, 545], [-250, 955], [-244, 930], [-250, 1007]] as const) {
      expect(surfaceAt(mask, GROUND_GRID, e, n), `${e},${n}`).toBe('loose');
    }
  });
  it('carry the New Ground\'s gravel to the Embankment, round the kvass, and no further into the lawn (ground11, C-9)', () => {
    for (const [e, n] of [[-281, 549], [-290, 560], [-268, 530], [-264, 560], [-275, 535]] as const) {
      expect(surfaceAt(mask, GROUND_GRID, e, n), `${e},${n}`).toBe('loose');
    }
    for (let e = -290; e < -262; e++) for (let n = 500; n < 530; n++) {
      if (LAWNS.some((l) => inRing(l.ring, e, n) && inRing(l.ring, e - 1.5, n) && inRing(l.ring, e, n + 2) && inRing(l.ring, e + 1.5, n + 1.5))) expect(surfaceAt(mask, GROUND_GRID, e, n), `${e},${n}`).toBeUndefined();
    }
  });
  it("wear the New Ground's lanes where the data has them (ground11)", () => {
    const lanes = t.roads.roads.filter((r) => r.c === 'v').map((r) => r.l);
    const off = (l: readonly (readonly number[])[], e: number, n: number) => Math.min(...l.slice(1).map((b, i) => {
      const a = l[i]!;
      const [x, y] = [b[0]! - a[0]!, b[1]! - a[1]!];
      const k = Math.max(0, Math.min(1, ((e - a[0]!) * x + (n - a[1]!) * y) / (x * x + y * y)));
      return Math.hypot(e - a[0]! - k * x, n - a[1]! - k * y);
    }));
    for (const l of NEW_GROUND_LANES) l.slice(1).forEach(([be, bn], i) => {
      const [ae, an] = l[i]!;
      for (let k = 0; k <= 1; k += 0.1) expect(Math.min(...lanes.map((r) => off(r, ae + (be - ae) * k, an + (bn - an) * k))), `${ae},${an} at ${k}`).toBeLessThan(1);
    });
  });
  it("leave the park's corner before the inn to grass, which no plan reads", () => {
    expect(surfaceAt(mask, GROUND_GRID, -275, 906)).toBeUndefined();
    expect(VERGES.some((v) => inRing(v.ring, -275, 906))).toBe(true);
    expect(LAWNS.some((l) => VERGES.some((v) => v.name === l.name))).toBe(false);
  });
  it('leave no sliver of tar between the Gardens\' lawn and the New Ground (shade, Z-20)', () => {
    for (let n = 456; n < 481; n++) {
      for (let e = -376; e < -350; e++) {
        const s = surfaceAt(mask, GROUND_GRID, e, n);
        expect(s === undefined || s === 'loose', `${e},${n}: ${s}`).toBe(true);
      }
    }
    expect(VERGES.some((v) => inRing(v.ring, -369, 474))).toBe(true);
  });
  it("paint the lanes across them as the ground and keep the named streets' tar (D97)", () => {
    const kinds = new Map<string, number>();
    for (const r of t.roads.roads) if (r.c !== 'x') kinds.set(`${r.n ?? ''}|${r.c}|${r.l[0]![0]}`, openPaint(r.n ?? '', r.c, r.l));
    const of = (f: (k: string) => boolean) => [...kinds].filter(([k]) => f(k)).map(([, v]) => v);
    expect(of((k) => k.startsWith("Mayor's Avenue|")).every((v) => v !== 2)).toBe(true);
    expect(of((k) => k.startsWith("Mayor's Avenue|"))).toContain(1);
    // The New Ground's five lanes and paths and the inn's: a handful, not the town.
    const gravel = of(() => true).filter((v) => v === 2).length;
    expect(gravel).toBeGreaterThanOrEqual(5);
    expect(gravel).toBeLessThan(20);
    // A main road is never gravel, named or not.
    for (const r of t.roads.roads) if (r.c === 'p') expect(openPaint(r.n ?? '', r.c, r.l)).not.toBe(2);
  });
});

describe('the paint', () => {
  it('has no mirror in a puddle: matt, whatever the sky (finish.ts)', () => {
    expect(GROUND_DAMP).toBeGreaterThanOrEqual(0.8);
  });
  it("uses none of GLSL ES 3's reserved words as a name (a shader that fails draws nothing)", () => {
    const all = [GROUND_PAINT, stonesGlsl('h'), openGroundGlsl('n'), rubbleGlsl('h', 'n')].join('\n');
    expect(all).not.toMatch(/\b(?:float|vec[234]|int|bool)\s+(?:patch|sample|filter|input|output|common|active|half|fixed|smooth|flat)\b/);
  });
});
