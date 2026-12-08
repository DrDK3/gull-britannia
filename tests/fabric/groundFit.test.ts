import { describe, expect, it } from 'vitest';
import { APRON_M, bedBehindQuays, snapToWalls } from '../../src/render/fabric/groundFit';
import { buildGroundMask, surfaceAt, type MaskGrid } from '../../src/render/ground67/mask';
import { realTownData } from './realData';

const spec = { e0: 0, n0: 0, cell: 4, nx: 20, ny: 20 };
const at = (i: number, j: number) => [spec.e0 + (i + 0.5) * spec.cell, spec.n0 + (j + 0.5) * spec.cell] as const;

describe('the ground drawn up to walls', () => {
  it('draws a road point beside a house on the hill at the foot of its wall, and leaves level ground alone', () => {
    // Ground 4 m, a road cut to 1 m along j = 5 (n = 22), a house from n = 23.5 to 33 over the hill.
    const v = new Float32Array(spec.nx * spec.ny).fill(4);
    for (let i = 0; i < spec.nx; i++) v[5 * spec.nx + i] = 1;
    const house = [[30, 23.5], [50, 23.5], [50, 33], [30, 33]] as const;
    const snap = snapToWalls(spec, v, [house], []);
    const k = 5 * spec.nx + 9; // the road point at (38, 22), 1.5 m from the wall
    const moved = snap.get(k);
    expect(moved).toBeDefined();
    expect(moved![1]).toBeCloseTo(23.44, 1);
    expect(moved![0]).toBeCloseTo(at(9, 5)[0], 5);
    // Ground behind the house, level with what is inside: not moved.
    expect(snap.get(9 * spec.nx + 9)).toBeUndefined();
  });
  it('draws the made ground at a quay\'s top just inside its face, and the bed\'s foot just behind that', () => {
    // Quay face along e = 41 going north (land on the left: west), top 3 m; bed at -2 m east of it.
    const v = new Float32Array(spec.nx * spec.ny);
    for (let j = 0; j < spec.ny; j++) for (let i = 0; i < spec.nx; i++) v[j * spec.nx + i] = at(i, j)[0] < 41 ? 3 : -2;
    const snap = snapToWalls(spec, v, [], [{ line: [[41, 0], [41, 80]], top: 3 }]);
    const inside = snap.get(10 * spec.nx + 9)!; // (38, 42): 3 m behind the face
    const outside = snap.get(10 * spec.nx + 10)!; // (42, 42): 1 m in front of it
    expect(inside[0]).toBeCloseTo(40.94, 2);
    // The steep sliver between them lies wholly behind the face.
    expect(outside[0]).toBeCloseTo(40.88, 2);
    expect(snap.get(10 * spec.nx + 8)).toBeUndefined(); // 7 m behind: a cell away, not moved
  });
  it('lowers a raised point at a quay\'s foot to an apron just over the bed further out, and leaves the top alone', () => {
    // As above, but the ground at the foot (42 m) stands at +1 m, a bank the bed 8 m out (-2 m) does not have.
    const v = new Float32Array(spec.nx * spec.ny);
    for (let j = 0; j < spec.ny; j++) for (let i = 0; i < spec.nx; i++) { const e = at(i, j)[0]; v[j * spec.nx + i] = e < 41 ? 3 : e < 44 ? 1 : -2; }
    const snap = snapToWalls(spec, v, [], [{ line: [[41, 0], [41, 80]], top: 3 }]);
    const outside = snap.get(10 * spec.nx + 10)!;
    expect(outside[2]).toBeCloseTo(-2 + APRON_M, 5);
    expect(snap.get(10 * spec.nx + 9)![2]).toBeUndefined(); // the top: not lowered
    // A foot already at the bed is not raised.
    const flat = new Float32Array(spec.nx * spec.ny);
    for (let j = 0; j < spec.ny; j++) for (let i = 0; i < spec.nx; i++) flat[j * spec.nx + i] = at(i, j)[0] < 41 ? 3 : -2;
    expect(snapToWalls(spec, flat, [], [{ line: [[41, 0], [41, 80]], top: 3 }]).get(10 * spec.nx + 10)![2]).toBeUndefined();
  });
  it('draws made ground that stands past the face, and a low point on the face\'s line, at the top just inside it', () => {
    // Face along e = 41 with the top running on to 44: the point at 42 stands past the face at the top (3 m). Then a
    // face along e = 42.3 with the point at 42 0.3 m behind it, on its line, at 1 m.
    const past = new Float32Array(spec.nx * spec.ny);
    for (let j = 0; j < spec.ny; j++) for (let i = 0; i < spec.nx; i++) past[j * spec.nx + i] = at(i, j)[0] < 44 ? 3 : -2;
    const a = snapToWalls(spec, past, [], [{ line: [[41, 0], [41, 80]], top: 3 }]).get(10 * spec.nx + 10)!;
    expect(a[0]).toBeCloseTo(40.94, 2);
    expect(a[2]).toBeUndefined();
    const low = new Float32Array(spec.nx * spec.ny);
    for (let j = 0; j < spec.ny; j++) for (let i = 0; i < spec.nx; i++) { const e = at(i, j)[0]; low[j * spec.nx + i] = e < 41 ? 3 : e < 44 ? 1 : -2; }
    const b = snapToWalls(spec, low, [], [{ line: [[42.3, 0], [42.3, 80]], top: 3 }]).get(10 * spec.nx + 10)!;
    expect(b[0]).toBeCloseTo(42.24, 2);
    expect(b[2]).toBe(3);
  });
  it('moves few of the real towns\' points, and none more than two cells (a corner of a quay)', () => {
    const t = realTownData();
    const snap = snapToWalls(t.town.spec, t.town.values, t.features.buildings.map((b) => b.r), t.quays);
    let far = 0;
    for (const [k, [e, n]] of snap) {
      const i = k % t.town.spec.nx;
      const j = Math.floor(k / t.town.spec.nx);
      const pe = t.town.spec.e0 + (i + 0.5) * t.town.spec.cell;
      const pn = t.town.spec.n0 + (j + 0.5) * t.town.spec.cell;
      if (Math.hypot(e - pe, n - pn) > t.town.spec.cell * 2 + 0.2) far++;
    }
    expect(far).toBe(0);
    expect(snap.size).toBeGreaterThan(500);
    expect(snap.size).toBeLessThan(0.08 * t.town.values.length); // 15,452 of 303,750 (5.1 %) on 8 Dec 2026
  });
});

describe('setts along a quay\'s top', () => {
  it('are laid up to the face when the grid falls to the bed within a cell of it', () => {
    const grid: MaskGrid = { e0: 0, n0: 0, cell: 2, nx: 40, ny: 40 };
    // Face at e = 41 going north, land to the west at 3 m, but the 4 m grid's ground already falls from e = 38.
    const ground = (e: number) => (e < 38 ? 3 : 3 - (e - 38) * 1.5);
    const base = { grid, buildings: [], roads: [], lawns: [], ground, green: () => 0, towns: [{ eMin: 0, eMax: 80, nMin: 0, nMax: 80 }], areas: [] };
    const without = buildGroundMask({ ...base, quays: [{ line: [[41, 0], [41, 80]] }] });
    const withTop = buildGroundMask({ ...base, quays: [{ line: [[41, 0], [41, 80]], top: 3 }] });
    expect(surfaceAt(without, grid, 39, 40)).toBeUndefined();
    expect(surfaceAt(withTop, grid, 39, 40)).toBe('setts');
    expect(surfaceAt(withTop, grid, 43, 40)).toBeUndefined();
  });
  it('are not laid on the foreshore in front of the face, where a hand-drawn quay reaches past it', () => {
    const grid: MaskGrid = { e0: 0, n0: 0, cell: 2, nx: 40, ny: 40 };
    const area = { id: 'q', ring: [[20, 10], [60, 10], [60, 70], [20, 70]] as [number, number][], surface: 'setts' as const, was: '', confidence: 'low' as const };
    const base = { grid, buildings: [], roads: [], lawns: [], ground: () => 2.2, green: () => 0, towns: [], areas: [area] };
    const without = buildGroundMask({ ...base, quays: [] });
    const withQuay = buildGroundMask({ ...base, quays: [{ line: [[41, 0], [41, 80]], top: 3 }] });
    expect(surfaceAt(without, grid, 45, 40)).toBe('setts');
    expect(surfaceAt(withQuay, grid, 39, 40)).toBe('setts');
    expect(surfaceAt(withQuay, grid, 45, 40)).toBeUndefined();
  });
});

describe('the water\'s bed along a quay', () => {
  it('drops the made ground behind a wall to the bed in front, and leaves the rest', () => {
    const g = { e0: 0, n0: 0, cell: 8, nx: 12, ny: 12 };
    // Face at e = 44 going north (land west) at 3 m; the bed east of it at -3 m; a hill further west.
    const v = new Float32Array(g.nx * g.ny);
    for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) { const e = (i + 0.5) * 8; v[j * g.nx + i] = e < 44 ? (e < 20 ? 9 : 3) : -3; }
    const out = bedBehindQuays(g, v, [{ line: [[44, 0], [44, 96]] }]);
    const k = (i: number) => 6 * g.nx + i;
    expect(out[k(4)]).toBeCloseTo(-3, 3); // e = 36: 8 m behind the face
    expect(out[k(3)]).toBe(3); // e = 28, 16 m in: as it was
    expect(out[k(1)]).toBe(9);
    expect(out[k(7)]).toBe(-3);
    expect(v[k(4)]).toBe(3); // the input is not changed
  });
  it('changes few of the real 8 m bed\'s cells', () => {
    const t = realTownData();
    const g = t.geo.elevation;
    const out = bedBehindQuays(g, g.values, t.quays);
    let changed = 0;
    for (let k = 0; k < out.length; k++) if (out[k] !== g.values[k]) changed++;
    expect(changed).toBeGreaterThan(50);
    expect(changed).toBeLessThan(2000); // 469 of 1,037,000 on 8 Dec 2026
    console.log(`bed: ${changed} of ${out.length} cells dropped behind quays`);
  });
});
