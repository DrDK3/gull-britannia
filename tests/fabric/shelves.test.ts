/**
 * (ground7, X-6) The shelves' faces that the terrain's shader draws as rubble walls (src/render/ground67/shelves.ts):
 * which grid points are on or beside a face, and the face's head and foot there.
 */
import { describe, expect, it } from 'vitest';
import { shelfFaces, SHELF_MIN_M } from '../../src/render/ground67/shelves';

const g = { e0: 0, n0: 0, cell: 4, nx: 5, ny: 5 };

describe('the shelves\' faces (ground7, X-6)', () => {
  it('marks a cut point and its neighbours, with the face\'s head and foot', () => {
    const uncut = new Float32Array(25).fill(10);
    const cut = Float32Array.from(uncut);
    cut[12] = 6; // the middle point, cut 4 m
    const f = shelfFaces(g, uncut, cut, cut);
    // The middle and its eight neighbours; nothing two points away.
    expect([...f.on].reduce((a, b) => a + b, 0)).toBe(9);
    expect(f.on[0]).toBe(0);
    expect(f.foot[12]).toBe(6);
    expect(f.head[12]).toBe(10);
    // A neighbour left standing is the head of the face below it, its foot the shelf.
    expect(f.head[13]).toBe(10);
    expect(f.foot[13]).toBe(6);
    expect([f.i0, f.j0, f.i1, f.j1]).toEqual([1, 1, 3, 3]);
  });

  it('leaves a shallow shelf as turf, and a point a later rule set again', () => {
    const uncut = new Float32Array(25).fill(10);
    const cut = Float32Array.from(uncut);
    cut[12] = 10 - SHELF_MIN_M / 2;
    expect([...shelfFaces(g, uncut, cut, cut).on].some((x) => x)).toBe(false);
    cut[12] = 6;
    const final = Float32Array.from(cut);
    final[12] = 3; // the Boat Float's basin, say: no longer the shelf
    expect([...shelfFaces(g, uncut, cut, final).on].some((x) => x)).toBe(false);
  });
});
