/**
 * Gull Britannia (agent things): the street furniture as it is drawn (src/render/period/furnitureDrawn.ts) against
 * what the bake measures of it (`furnitureGeometry(id, false, 'solid')`, src/gull/view/heightCapture.ts): the same
 * outline and the same heights, so that the drawing can be made finer and the solid town stay as it is.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FURNITURE, furnitureGeometry, type FurnitureId } from '../../src/render/period/furniture';
import { DRAWN } from '../../src/render/period/furnitureDrawn';
import { looseClusters } from './looseParts';

const tris = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3;
const KEPT = Object.keys(DRAWN).concat('k6') as FurnitureId[];
const topAt = (g: THREE.BufferGeometry, x: number, z: number): number =>
  new THREE.Raycaster(new THREE.Vector3(x, 10, z), new THREE.Vector3(0, -1, 0)).intersectObject(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))[0]?.point.y ?? 0;

describe('the street furniture as drawn', () => {
  it('keeps to the outline and the height of what is solid, and stands in one piece', () => {
    for (const id of KEPT) {
      const [a, b] = [furnitureGeometry(id), furnitureGeometry(id, false, 'solid')].map((g) => g.boundingBox!) as [THREE.Box3, THREE.Box3];
      // (The bus stop's post has a foot; a bill's board its feet; a finger's end is a point.)
      for (const k of ['x', 'z'] as const) {
        expect(a.max[k] - b.max[k], `${id} ${k}`).toBeLessThan(0.045);
        expect(b.min[k] - a.min[k], `${id} ${k}`).toBeLessThan(0.045);
      }
      expect(Math.abs(a.max.y - b.max.y), id).toBeLessThan(0.02);
      expect(a.min.y, id).toBeGreaterThan(-0.01);
      expect(looseClusters([furnitureGeometry(id)], 0.015), id).toEqual([]);
    }
  });

  it('has the baked ones’ tops where the bake has them: a gull stands on what is drawn', () => {
    for (const id of ['k6', 'pillar'] as const) {
      const [a, b] = [furnitureGeometry(id), furnitureGeometry(id, false, 'solid')];
      for (let x = -0.24; x <= 0.24; x += 0.08) for (let z = -0.24; z <= 0.24; z += 0.08) if (Math.hypot(x, z) < 0.25) expect(Math.abs(topAt(a, x, z) - topAt(b, x, z)), `${id} ${x.toFixed(2)}, ${z.toFixed(2)}`).toBeLessThan(0.035);
    }
  });

  it('is the plain piece where the bake asks for it and on the lower preset, and is light enough to stay one mesh', () => {
    for (const f of FURNITURE) expect(tris(furnitureGeometry(f.id, true)), f.id).toBeLessThanOrEqual(tris(furnitureGeometry(f.id, false, 'solid')));
    // The town's own: 6 kiosks, 14 baskets, 3 pillar boxes and so on, and 11,500 for the lamps and poles that are as they were.
    // From 30,000 the merged mesh would be cut in tiles (src/render/tiles.ts), and the bake asks for it by name.
    const n: Partial<Record<FurnitureId, number>> = { k6: 6, lampFloat: 2, lampBayard: 1, column: 16, bin: 14, pillar: 3, lampbox: 2, belisha: 1, signNew: 2, signOld: 3, fingerpost: 2, placard: 3, busstop: 1, pole: 43 };
    expect(Object.entries(n).reduce((s, [id, k]) => s + k * tris(furnitureGeometry(id as FurnitureId)), 0)).toBeLessThan(29_500);
  });
});
