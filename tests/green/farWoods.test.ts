import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { crownShape, KIND_LEAF, STAND_LEAF, standOf } from '../../src/render/green/treeKinds';
import { broadleafShape, CLOSE_M, coniferShape } from '../../src/render/green/treeShapes';
import { realWoodland } from '../gull/realGreen';

/** Agent farwood: the woods beyond the near leaves are drawn better, and are the same woods. */
const tris = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3;
/** The far shapes' triangles: there are tens of thousands of far trees, and File 6's opening is close under its cap. */
const FAR_BROADLEAF_TRIS = 30;
const FAR_PINE_TRIS = 68;
const NEAR_BROADLEAF_TRIS = 155;

describe('the far woods (agent farwood)', () => {
  it('leaves the plan of the woods as it was, number for number, on both presets', () => {
    for (const blocks of [false, true]) {
      const trees = realWoodland(blocks).treesIn(-1600, -1200, 1200, 2000);
      let h = 0x811c9dc5;
      for (const t of trees) for (const v of [t.e, t.n, t.ground, t.crown, t.h, t.conifer ? 1 : 0]) h = Math.imul(h ^ Math.round(v * 1000), 0x01000193) >>> 0;
      expect([trees.length, h]).toEqual([26917, 1743909443]);
    }
  });

  it('spends no triangle on a far tree', () => {
    expect(tris(broadleafShape(false))).toBeLessThanOrEqual(FAR_BROADLEAF_TRIS);
    expect(tris(coniferShape(false))).toBeLessThanOrEqual(FAR_PINE_TRIS);
    expect(tris(broadleafShape(true))).toBeLessThanOrEqual(NEAR_BROADLEAF_TRIS);
  });

  it('gives a broadleaf dark places between its boughs, near and far, and the close form the same ones', () => {
    const lit = (g: THREE.BufferGeometry) => {
      const [c, part, card] = [g.getAttribute('color'), g.getAttribute('aPart'), g.getAttribute('aCard')];
      const v: number[] = [];
      for (let i = 0; i < c.count; i++) if (part.getX(i) > 0.5 && !(card && card.getZ(i) > 0)) v.push(c.getY(i));
      v.sort((a, b) => a - b);
      return { dark: v[Math.floor(v.length * 0.1)]!, bright: v[Math.floor(v.length * 0.9)]!, mean: v.reduce((a, b) => a + b, 0) / v.length };
    };
    const [near, far, close] = [lit(broadleafShape(true)), lit(broadleafShape(false)), lit(broadleafShape(true, true))];
    expect(near.bright / near.dark).toBeGreaterThan(2);
    // No line where one form gives way to the next: the same green within a sixth.
    expect(Math.abs(close.mean / near.mean - 1)).toBeLessThan(0.17);
    expect(Math.abs(far.mean / near.mean - 1)).toBeLessThan(0.17);
  });

  it('draws a tree in one green whichever side of the near leaves\u2019 end it stands', () => {
    const w = realWoodland(true);
    const at = w.treesIn(300, -900, 420, -760)[0]!;
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 5000);
    const eye = (d: number) => {
      cam.position.set(at.e + d, at.ground + 2, -at.n);
      cam.updateMatrixWorld();
      for (let i = 0; i < 9; i++) w.update(cam, 1000);
      const got: number[][] = [];
      w.group.traverse((o) => {
        const m = o as THREE.InstancedMesh;
        if (!m.isInstancedMesh || !m.visible || !m.geometry.getAttribute('aShape')) return;
        const mat = new THREE.Matrix4();
        const c = new THREE.Color();
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, mat);
          if (Math.hypot(mat.elements[12]! - at.e, mat.elements[14]! + at.n) > 0.01) continue;
          m.getColorAt(i, c);
          got.push([m.name === 'woodland-close' ? 1 : 0, c.r, c.g, c.b, ...[0, 1, 2, 3].map((k) => m.geometry.getAttribute('aShape').getComponent(i, k))]);
        }
      });
      return got;
    };
    const near = eye(CLOSE_M - 8);
    const far = eye(CLOSE_M + 12);
    expect(near.some((g) => g[0] === 1)).toBe(true);
    expect(far.some((g) => g[0] === 1)).toBe(false);
    for (const g of [...near, ...far]) expect(g.slice(1)).toEqual(far[0]!.slice(1));
  });

  it('gives a wood\u2019s stands their own greens, none of them a colour of autumn', () => {
    const leaf = new THREE.Color().setHex(KIND_LEAF[2]!, THREE.SRGBColorSpace);
    for (const s of ['sycamore', 'ash', 'beech'] as const) {
      const [r, g, b] = STAND_LEAF[s];
      expect(leaf.g * g).toBeGreaterThan(leaf.r * r * 1.5);
      expect(leaf.g * g).toBeGreaterThan(leaf.b * b * 1.5);
    }
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) seen.add(standOf(i * 40 + 5, i * 17));
    expect(seen.size).toBe(3);
    expect(standOf(1, 1)).toBe(standOf(39, 39));
    expect(crownShape(1, 2)).toEqual(crownShape(1, 2));
  });
});
