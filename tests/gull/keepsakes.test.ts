/** What the service leaves at the nest (O-117): each thing on the ladder is drawn, small, and in its own place. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { M1 } from '../../src/gull/game/m1';
import { NEST } from '../../src/gull/game/nest';
import { KEEPSAKES } from '../../src/gull/game/service';
import { buildKeepsakes, DRAWN_KEEPSAKES } from '../../src/gull/view/keepsakes';
import { PropShop } from '../../src/gull/view/props';

const shop = new PropShop([]);
const tris = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((x) => {
    const g = (x as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    if (g) n += (g.index?.count ?? g.getAttribute('position').count) / 3;
  });
  return n;
};

describe('the nest’s keepsakes', () => {
  it('are all drawn, and the nest is File 1’s', () => {
    expect([...DRAWN_KEEPSAKES].sort()).toEqual(KEEPSAKES.map((k) => k.id).sort());
    expect(NEST).toEqual(M1.nest);
  });
  it('each adds something to the lid, on it and not under it, and all of them are light', () => {
    const bare = new THREE.Box3().setFromObject(buildKeepsakes([], shop));
    for (const k of KEEPSAKES) {
      const box = new THREE.Box3().setFromObject(buildKeepsakes([k.id], shop));
      expect(box.max.y, k.id).toBeGreaterThan(bare.max.y + 0.004);
      expect(box.max.y, k.id).toBeLessThan(0.2);
      expect(box.min.y, k.id).toBeGreaterThan(-0.001);
    }
    const all = buildKeepsakes(KEEPSAKES.map((k) => k.id), shop);
    const box = new THREE.Box3().setFromObject(all);
    expect(box.max.x - box.min.x).toBeLessThan(1.3);
    console.log(`keepsakes: ${tris(all)} triangles in ${all.children.length} draws`);
    expect(all.children.length).toBeLessThanOrEqual(3);
    expect(tris(all)).toBeLessThan(20000);
  });
});
