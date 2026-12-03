import { describe, expect, it } from 'vitest';
import { KIND_LEAF, TREE_KINDS, TreeKind, kindTint, placeHash, treeKind } from '../../src/render/green/treeKinds';
import { broadleafShape, coniferShape } from '../../src/render/green/treeShapes';

describe('tree kinds', () => {
  it('hashes a place the same way every time, within 0…1', () => {
    for (let i = 0; i < 500; i++) {
      const v = placeHash(i * 13.7 - 3000, i * -7.1 + 900, 11);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      expect(placeHash(i * 13.7 - 3000, i * -7.1 + 900, 11)).toBe(v);
    }
  });

  it('gives hedgerow trees mostly elms, woods mostly oaks, gardens no elms or pines on broadleaf plans', () => {
    const count = (f: (i: number) => TreeKind) => {
      const c = new Array<number>(TREE_KINDS).fill(0);
      for (let i = 0; i < 2000; i++) c[f(i)]!++;
      return c;
    };
    const hedge = count((i) => treeKind({ e: i * 9.3, n: i * 4.1, crown: 9, h: 14, conifer: false }, 0.012));
    expect(hedge[TreeKind.Elm]!).toBeGreaterThan(1100);
    const wood = count((i) => treeKind({ e: i * 9.3, n: -i * 4.1, crown: 12, h: 14, conifer: false }, 0.9));
    expect(wood[TreeKind.Oak]!).toBeGreaterThan(1200);
    const garden = count((i) => treeKind({ e: -i * 9.3, n: i * 4.1, crown: 5, h: 7, conifer: false }, 0));
    expect(garden[TreeKind.Elm]! + garden[TreeKind.Pine]! + garden[TreeKind.Yew]!).toBe(0);
    expect(treeKind({ e: 1, n: 2, crown: 3, h: 2.5, conifer: false }, 0)).toBe(TreeKind.Shrub);
    const firs = count((i) => treeKind({ e: i * 3.3, n: i * 1.1, crown: 4, h: 15, conifer: true }, 0.9));
    expect(firs[TreeKind.Pine]).toBe(2000);
  });

  it('has a colour for every kind and keeps tints near the kind colour', () => {
    expect(KIND_LEAF.length).toBe(TREE_KINDS);
    for (let k = 0; k < TREE_KINDS; k++) {
      for (const t of [0, 0.5, 0.9]) for (const v of kindTint(k as TreeKind, t)) expect(Math.abs(v - 1)).toBeLessThan(0.3);
    }
  });

  it('builds shapes within the unit tree, near and far the same size', () => {
    for (const [near, far] of [[broadleafShape(true), broadleafShape(false)], [coniferShape(true), coniferShape(false)]]) {
      for (const g of [near!, far!]) {
        g.computeBoundingBox();
        const b = g.boundingBox!;
        expect(b.max.y).toBeLessThan(1.0);
        expect(b.max.x - b.min.x).toBeLessThan(1.1);
        expect(g.getAttribute('aPart').count).toBe(g.getAttribute('position').count);
      }
      near!.computeBoundingBox();
      far!.computeBoundingBox();
      expect(Math.abs(near!.boundingBox!.max.y - far!.boundingBox!.max.y)).toBeLessThan(0.12);
    }
  });
});
