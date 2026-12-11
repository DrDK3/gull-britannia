import { describe, expect, it } from 'vitest';
import { KIND_LEAF, PINE_SHARE, TREE_KINDS, TreeKind, crownShape, isConiferKind, kindTint, placeHash, treeKind } from '../../src/render/green/treeKinds';
import { broadleafShape, coniferShape } from '../../src/render/green/treeShapes';
import { RDYC_PINES, buildRdycPines } from '../../src/render/rdyc';
import * as THREE from 'three';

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
    // Agent green3: of the woods' planned conifers about three in ten are pines; the rest drawn-up broadleaves in a wood
    // and tall elms in the hedges. A garden's conifer is a yew or cypress, or a small garden tree; never a pine.
    const firs = count((i) => treeKind({ e: i * 3.3, n: i * 1.1, crown: 4, h: 15, conifer: true }, 0.9));
    expect(firs[TreeKind.Pine]! / 2000).toBeGreaterThan(PINE_SHARE - 0.05);
    expect(firs[TreeKind.Pine]! / 2000).toBeLessThan(PINE_SHARE + 0.05);
    expect(firs[TreeKind.Pine]! + firs[TreeKind.Sycamore]!).toBe(2000);
    const hedgeFirs = count((i) => treeKind({ e: i * 3.3, n: -i * 1.1, crown: 4, h: 15, conifer: true }, 0.01));
    expect(hedgeFirs[TreeKind.Pine]! + hedgeFirs[TreeKind.Elm]!).toBe(2000);
    const gardenFirs = count((i) => treeKind({ e: -i * 3.3, n: i * 1.7, crown: 4, h: 7, conifer: true }, 0));
    expect(gardenFirs[TreeKind.Pine]!).toBe(0);
    expect(gardenFirs[TreeKind.Yew]!).toBeGreaterThan(1400);
    expect(isConiferKind(TreeKind.Pine) && !isConiferKind(TreeKind.Yew) && !isConiferKind(TreeKind.Elm)).toBe(true);
  });

  it('gives no two neighbouring trees the same crown', () => {
    // Every pair of neighbours on the woods' 8.5 m planting grid, jittered as the plan jitters them.
    let pairs = 0;
    for (let i = 0; i < 60; i++) {
      for (let j = 0; j < 60; j++) {
        const e = 200 + i * 8.5 + (placeHash(i, j, 1) - 0.5) * 7;
        const n = -300 + j * 8.5 + (placeHash(i, j, 2) - 0.5) * 7;
        const a = crownShape(e, n);
        expect(a[0]).toBeGreaterThanOrEqual(0.53);
        expect(a[0]).toBeLessThanOrEqual(0.65);
        expect(a[1]).toBeLessThanOrEqual(0.06);
        expect([0, 1, 2, 3]).toContain(a[3]);
        for (const [di, dj] of [[1, 0], [0, 1], [1, 1]] as const) {
          const b = crownShape(e + di * 8.5, n + dj * 8.5);
          const diff = Math.max(Math.abs(a[0] - b[0]) / 0.12, Math.abs(a[1] - b[1]) / 0.06, Math.abs(a[2] - b[2]) / 0.3, a[3] === b[3] ? 0 : 1);
          expect(diff).toBeGreaterThan(0.01);
          pairs++;
        }
      }
    }
    expect(pairs).toBe(10800);
  });

  it('draws the Yacht Club’s pines inside their old reach and height, the crown the top 35 to 47 per cent', () => {
    const g = buildRdycPines(() => 10.3);
    const m = g.children[0] as THREE.InstancedMesh;
    const pos = m.geometry.getAttribute('position');
    const part = m.geometry.getAttribute('aPart');
    for (const p of RDYC_PINES) {
      let lowLeaf = Infinity;
      let top = -Infinity;
      let reach = 0;
      for (let i = 0; i < pos.count; i++) {
        const e = pos.getX(i);
        const n = -pos.getZ(i);
        const d = Math.hypot(e - p.e, n - p.n);
        if (d > 6.5) continue;
        // The nearest trunk is this tree's.
        if (RDYC_PINES.some((q) => q !== p && Math.hypot(e - q.e, n - q.n) < d)) continue;
        reach = Math.max(reach, d);
        top = Math.max(top, pos.getY(i) - 10);
        if (part.getX(i) > 0.5) lowLeaf = Math.min(lowLeaf, pos.getY(i) - 10);
      }
      // The old crowns reached about 5 m out and to the tree's height.
      expect(reach).toBeLessThan(5.3);
      expect(top).toBeLessThan(p.h);
      const crown = (top - lowLeaf) / p.h;
      expect(crown).toBeGreaterThan(0.33);
      expect(crown).toBeLessThan(0.5);
    }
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
