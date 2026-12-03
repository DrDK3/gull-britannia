import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { describe, expect, it } from 'vitest';
import { tileLargeMeshes, tileMesh } from '../../src/render/tiles';

/** Boxes spread over a square `span` metres a side, merged into one mesh. */
function town(span: number, n = 400, indexed = true): THREE.Mesh {
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(4, 6, 4);
    g.translate(((i * 37) % 100) / 100 * span - span / 2, 3, ((i * 61) % 100) / 100 * span - span / 2);
    geos.push(indexed ? g : g.toNonIndexed());
  }
  const m = new THREE.Mesh(mergeGeometries(geos)!, new THREE.MeshStandardMaterial());
  m.name = 'town';
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Every triangle as a sorted string of its corners (to compare the sets). */
function triangles(o: THREE.Object3D): string[] {
  const out: string[] = [];
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry;
    const p = g.getAttribute('position');
    const c = g.index ? g.index.count : p.count;
    for (let i = 0; i < c; i += 3) {
      const v = [0, 1, 2].map((k) => {
        const j = g.index ? g.index.getX(i + k) : i + k;
        return `${p.getX(j).toFixed(3)},${p.getY(j).toFixed(3)},${p.getZ(j).toFixed(3)}`;
      });
      out.push(v.join('|'));
    }
  });
  return out.sort();
}

describe('tiles (budget)', () => {
  for (const indexed of [true, false]) {
    it(`cuts a town-wide mesh into tiles with the same triangles and flags (${indexed ? 'indexed' : 'not indexed'})`, () => {
      const m = town(1200, 400, indexed);
      const before = triangles(m);
      const t = tileMesh(m, 600, 100);
      expect(t).not.toBe(m);
      expect(t.children.length).toBeGreaterThan(9);
      expect(triangles(t)).toEqual(before);
      for (const c of t.children as THREE.Mesh[]) {
        expect(c.material).toBe(m.material);
        expect(c.castShadow && c.receiveShadow).toBe(true);
        expect(c.name).toBe('town');
        expect(c.geometry.boundingSphere!.radius).toBeLessThan(500);
      }
    });
  }

  it('leaves small meshes, transparent ones and shared geometry alone, and keeps each in its place', () => {
    const root = new THREE.Group();
    const small = town(100, 400);
    const big = town(1500, 3000);
    const glass = town(1500, 3000);
    (glass.material as THREE.Material).transparent = true;
    const shared = town(1500, 3000);
    const twin = new THREE.Mesh(shared.geometry, shared.material);
    root.add(small, big, glass, shared, twin);
    const cut = tileLargeMeshes(root);
    expect(Object.keys(cut)).toEqual(['town']);
    expect(root.children[0]).toBe(small);
    expect(root.children[1]).not.toBe(big);
    expect(root.children[1]!.parent).toBe(root);
    expect(root.children[2]).toBe(glass);
    expect(root.children[3]).toBe(shared);
  });
});
