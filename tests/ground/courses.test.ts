import { describe, expect, it } from 'vitest';
import { buildCourseField, courseAt, surfaceAt, type MaskGrid } from '../../src/render/ground67/mask';
import { GROUND_GRID } from '../../src/render/ground67/areas';
import { courseFieldFromData, groundMaskFromData } from '../../src/render/ground67/source';
import { COURSE_PANEL, FINE_TO, MID_FROM, MID_TO } from '../../src/render/ground67/paint';
import { ROAD_STYLE, roadWidth } from '../../src/render/roads';
import { realTownData } from '../fabric/realData';

/**
 * Gull Britannia (streets; backlog E-20): the setts' and flags' courses run along their own quay, street or house front,
 * not north-south everywhere.
 */
const grid: MaskGrid = { e0: 0, n0: 0, cell: 2, nx: 60, ny: 60 };
const square = (e: number, n: number, w: number, h: number) =>
  [
    [e, n],
    [e + w, n],
    [e + w, n + h],
    [e, n + h],
  ] as [number, number][];
/** The angle between two undirected courses (radians, 0 … π/2). */
const between = (a: number, b: number) => {
  const d = Math.abs(a - b) % Math.PI;
  return Math.min(d, Math.PI - d);
};

describe('the courses on a stand-in harbour', () => {
  const field = buildCourseField({
    grid,
    buildings: [square(60, 40, 10, 10)],
    quays: [{ line: [[10, 0], [10, 120]] }],
    roads: [{ l: [[90, 0], [110, 40]], half: 4 }],
    towns: [{ eMin: 0, eMax: 120, nMin: 0, nMax: 120 }],
  });
  it('run along a quay wall', () => {
    expect(between(courseAt(field, grid, 12, 60)!, Math.PI / 2)).toBeLessThan(0.05);
  });
  it('run along a house front', () => {
    expect(between(courseAt(field, grid, 65, 37)!, 0)).toBeLessThan(0.05);
  });
  it('run along a street that is not north-south', () => {
    expect(between(courseAt(field, grid, 97, 30)!, Math.atan2(40, 20))).toBeLessThan(0.08);
  });
  it('are not laid where there is nothing to lay them along', () => {
    expect(courseAt(field, grid, 38, 110)).toBeUndefined();
  });
  it('follow the quay where a house stands a little further behind its coping', () => {
    const f = buildCourseField({ grid, buildings: [square(13, 40, 10, 40)], quays: [{ line: [[10, 0], [10, 120]] }], roads: [], towns: [{ eMin: 0, eMax: 120, nMin: 0, nMax: 120 }] });
    expect(between(courseAt(f, grid, 11.2, 60)!, Math.PI / 2)).toBeLessThan(0.05);
  });
  it('turn a quarter at a wall\'s return and by no other angle (Foss Street\'s flags fanned to a point)', () => {
    // Round the house's south-west corner: its south wall runs east, its west wall north. Every cell is one or the other.
    let along = 0;
    let across = 0;
    for (let e = 51; e <= 67; e += 2) {
      for (let n = 31; n <= 51; n += 2) {
        const a = courseAt(field, grid, e, n);
        if (a === undefined) continue;
        expect(Math.min(between(a, 0), between(a, Math.PI / 2)), `${e},${n}`).toBeLessThan(0.02);
        if (between(a, 0) < 0.02) along++;
        else across++;
      }
    }
    expect(along).toBeGreaterThan(5);
    expect(across).toBeGreaterThan(5);
  });
  it('are snapped to panels in the shader, and the fine pattern stops within 30 m', () => {
    expect(COURSE_PANEL).toBeCloseTo(Math.PI / 24);
    expect(FINE_TO).toBeLessThanOrEqual(30);
    // The mid tier reaches well past the fine one, and is gone before the air views' distances (120 m and more).
    expect(MID_FROM).toBeGreaterThan(FINE_TO + 10);
    expect(MID_TO).toBeLessThanOrEqual(100);
  });
});

describe('the courses in the real towns', () => {
  const t = realTownData();
  const rails = (t.features.railway?.lines ?? []).filter((l) => !l.tunnel).map((l) => l.line);
  const field = courseFieldFromData({
    buildings: t.features.buildings.map((b) => b.r),
    quays: t.quays.map((q) => ({ line: q.line.map((p) => [p[0], p[1]] as [number, number]), top: q.top })),
    roads: t.roads.roads
      .filter((r) => r.c !== 'f' && r.c !== 'w' && r.c !== 'x' && r.l.length >= 2)
      .map((r) => ({ l: r.l.map((p) => [p[0], p[1]] as [number, number]), half: roadWidth(r.c, r.n, r.l[0]![0], r.l[0]![1]) / 2 + (ROAD_STYLE.pavement[r.c] ?? 0) })),
    rails,
  });
  it('run along every long straight stretch of quay wall, a metre behind its face', () => {
    let checked = 0;
    const bad: string[] = [];
    for (const q of t.quays) {
      for (let i = 1; i < q.line.length; i++) {
        const [ae, an] = q.line[i - 1]!;
        const [be, bn] = q.line[i]!;
        const L = Math.hypot(be - ae, bn - an);
        if (L < 12) continue;
        // Only where the wall runs straight on either side of the point (not near a corner).
        const ue = (be - ae) / L;
        const un = (bn - an) / L;
        const e = (ae + be) / 2 - un * 1.2;
        const n = (an + bn) / 2 + ue * 1.2;
        if (e < GROUND_GRID.e0 || n < GROUND_GRID.n0 || e > GROUND_GRID.e0 + GROUND_GRID.nx * GROUND_GRID.cell || n > GROUND_GRID.n0 + GROUND_GRID.ny * GROUND_GRID.cell) continue;
        const a = courseAt(field, GROUND_GRID, e, n);
        if (a === undefined) continue;
        checked++;
        if (between(a, Math.atan2(un, ue)) > 0.2) bad.push(`${e.toFixed(0)},${n.toFixed(0)}`);
      }
    }
    expect(checked).toBeGreaterThan(20);
    // A few short walls meet a house's corner or another wall within a few metres; nearly all run true.
    expect(bad.length / checked).toBeLessThan(0.1);
  });
  it("lie along the rails in Kingswear's yard, six metres out from them (the ghost sidings lay crosswise)", () => {
    // kingswear6: the yard's roads of 1967 are spokes of the turntable, 15 degrees apart, so a point 6 m off one is
    // as near the next: the ground lies along a rail within 8 m of it, not across them all.
    const railCourses = (e: number, n: number): number[] => {
      const out: number[] = [];
      for (const l of rails) {
        for (let i = 1; i < l.length; i++) {
          const [a, b] = [l[i - 1]!, l[i]!];
          const de = b[0] - a[0];
          const dn = b[1] - a[1];
          const L2 = de * de + dn * dn;
          if (L2 === 0) continue;
          const u = Math.max(0, Math.min(1, ((e - a[0]) * de + (n - a[1]) * dn) / L2));
          if (Math.hypot(a[0] + u * de - e, a[1] + u * dn - n) <= 8) out.push(Math.atan2(dn, de));
        }
      }
      return out;
    };
    let checked = 0;
    let off = 0;
    for (const line of rails) {
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 8) continue;
        const along = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (const side of [-6, 6]) {
          const e = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / L) * side;
          const n = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / L) * side;
          if (e < 150 || e > 300 || n < 180 || n > 300) continue;
          const c = courseAt(field, GROUND_GRID, e, n);
          if (c === undefined) continue;
          checked++;
          if (![along, ...railCourses(e, n)].some((r) => between(c, r) <= 0.2)) off++;
        }
      }
    }
    expect(checked).toBeGreaterThan(10);
    expect(off / checked).toBeLessThan(0.15);
  });
  it('lie in one frame along Foss Street: two panels at most, where a dozen directions met', () => {
    const frames = new Set<number>();
    for (let e = -455; e <= -425; e += 2) {
      for (let n = 447; n <= 489; n += 2) {
        const a = courseAt(field, GROUND_GRID, e, n);
        if (a !== undefined) frames.add(Math.round(a / COURSE_PANEL) % 12);
      }
    }
    expect(frames.size).toBeGreaterThan(0);
    expect(frames.size).toBeLessThanOrEqual(2);
  });
});

describe('the yards (review T-11; the brief: Sandquay a boatyard, not a car park)', () => {
  const t = realTownData();
  const mask = groundMaskFromData({
    buildings: t.features.buildings.map((b) => b.r),
    quays: t.quays.map((q) => ({ line: q.line.map((p) => [p[0], p[1]] as [number, number]), top: q.top })),
    roads: [],
    town: t.town,
  });
  it("lay Kingswear's goods yard in cinders, and Sandquay's hard in gravel", () => {
    expect(surfaceAt(mask, GROUND_GRID, 240, 262)).toBe('loose');
    expect(surfaceAt(mask, GROUND_GRID, 200, 230)).toBe('loose');
    expect(surfaceAt(mask, GROUND_GRID, -300, 1130)).toBe('loose');
  });
});
