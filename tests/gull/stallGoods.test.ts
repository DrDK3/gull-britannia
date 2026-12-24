/**
 * Gull Britannia (agent things): the market's stalls as drawn (src/render/landmarks67/stallGoods.ts) against the
 * plan's solids (src/gull/game/market.ts), which a gull lands on: the board's top and the canvas are where they are
 * solid, nothing stands outside the solid stall by more than a cloth's fold, and nothing hangs in the air.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STALL, STALLS, awningPoles } from '../../src/gull/game/market';
import { SAG, stallGeometry } from '../../src/render/landmarks67/stallGoods';
import { looseClusters } from './looseParts';

const topAt = (g: THREE.BufferGeometry, x: number, z: number, from: number): number | undefined => {
  const hit = new THREE.Raycaster(new THREE.Vector3(x, from, z), new THREE.Vector3(0, -1, 0)).intersectObject(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))[0];
  return hit?.point.y;
};

describe('the market stalls', () => {
  for (const s of STALLS) {
    const g = stallGeometry(s);
    it(`${s.id}: drawn inside what is solid of it, in one piece and within its count`, () => {
      expect(g.getAttribute('position').count / 3).toBeLessThan(4300);
      g.computeBoundingBox();
      const b = g.boundingBox!;
      const over = 0.05;
      const f = awningPoles().map((p) => p[1]);
      expect(b.max.y).toBeLessThanOrEqual(s.awning ? STALL.awnH : STALL.top + 0.2);
      expect(b.max.x).toBeLessThan((s.awning ? STALL.awnLen : STALL.len) / 2 + over);
      expect(b.max.z).toBeLessThan((s.awning ? Math.max(...f) + 0.1 : STALL.depth / 2) + over);
      expect(b.min.z).toBeGreaterThan((s.awning ? Math.min(...f) - 0.1 : -STALL.depth / 2) - over);
      expect(looseClusters([g], 0.02)).toEqual([]);
    });
    it(`${s.id}: a gull stands on the board, and on the canvas, where they are drawn`, () => {
      // The board between the goods: its highest bare place is the solid's top.
      expect(topAt(g, 0, STALL.depth / 2 - 0.01, 1.0)).toBeCloseTo(STALL.top, 2);
      if (!s.awning) return;
      for (let x = -1.4; x <= 1.4; x += 0.2) for (let z = -0.6; z <= 1.2; z += 0.15) {
        const y = topAt(g, x, z, 3);
        expect(y, `${x}, ${z}`).toBeDefined();
        expect(STALL.awnH - y!).toBeLessThan(SAG + 0.005);
      }
    });
  }
});
