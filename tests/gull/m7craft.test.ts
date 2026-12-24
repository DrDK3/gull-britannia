/**
 * Gull Britannia (agent things; B-15): File 7's lighters, whaler and painting stage as drawn (src/gull/view/m7craft.ts)
 * against what is solid of them (src/gull/game/m7.ts): inside it but for ropes, fenders and fittings, with a deck where
 * a gull stands, and in one piece.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LIGHTER, LIGHTERS, STAGE, WHALER } from '../../src/gull/game/m7';
import type { Prop } from '../../src/gull/game/mission';
import { lighter, paintStage, whaler } from '../../src/gull/view/m7craft';
import { looseClusters } from './looseParts';

const prop = (data: Record<string, number>) => ({ data }) as unknown as Prop;
const geoOf = (g: THREE.Object3D) => (g.children[0] as THREE.Mesh).geometry;
const tris = (g: THREE.Object3D) => geoOf(g).getAttribute('position').count / 3;
const boats = LIGHTERS.map((L, n) => lighter(prop({ n, length: L.z1 - L.z0 })));
const both = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
/** The highest thing drawn under a point. */
const topAt = (g: THREE.Object3D, x: number, z: number): number =>
  new THREE.Raycaster(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0)).intersectObject(new THREE.Mesh(geoOf(g), both))[0]?.point.y ?? -9;

describe('the craft in the lane', () => {
  it('are each in one piece, one mesh, and within their weight', () => {
    for (const [i, g] of boats.entries()) {
      expect(looseClusters([geoOf(g)], 0.05), `lighter ${i + 1}`).toEqual([]);
      expect(tris(g), `lighter ${i + 1}`).toBeLessThan(13_000);
    }
    const [w, s] = [whaler(), paintStage(prop({ len: 4, y: 2.3, out: 0.75 }))];
    expect(looseClusters([geoOf(w)], 0.03)).toEqual([]);
    expect(looseClusters([geoOf(s)], 0.02)).toEqual([]);
    expect(tris(w)).toBeLessThan(5_000);
    expect(tris(s)).toBeLessThan(2_500);
  });

  it('a lighter is solid where it is drawn: its deck, its stores and its hut are at their solids’ tops', () => {
    for (const [i, g] of boats.entries()) {
      const hl = (LIGHTERS[i]!.z1 - LIGHTERS[i]!.z0) / 2;
      const b = new THREE.Box3().setFromObject(g);
      // Outside the hull's solid there are only strakes, fenders and tyres.
      expect(b.max.x).toBeLessThan(LIGHTER.beam / 2 + 0.4);
      expect(-b.min.x).toBeLessThan(LIGHTER.beam / 2 + 0.4);
      expect(Math.max(b.max.z, -b.min.z)).toBeLessThan(hl + 0.1);
      expect(topAt(g, -1.2, -hl + 0.9)).toBeCloseTo(LIGHTER.freeboard, 1);
      expect(topAt(g, 0.3, hl - 1.2)).toBeCloseTo(LIGHTER.freeboard, 1);
      expect(Math.abs(topAt(g, 0.3, hl - 3.4) - LIGHTER.house)).toBeLessThan(0.03);
      for (let z = -hl + LIGHTER.stackFore + 0.4; z < hl - LIGHTER.stackAft - 0.2; z += 0.7) for (const x of [-2.4, -1, 0.1, 1.3, 2.4]) {
        const y = topAt(g, x, z);
        expect(y, `lighter ${i + 1}: stores at ${x}, ${z.toFixed(1)}`).toBeGreaterThan(LIGHTER.stack - 0.12);
        expect(y, `lighter ${i + 1}: stores at ${x}, ${z.toFixed(1)}`).toBeLessThan(LIGHTER.stack + 0.05);
      }
    }
  });

  it('the whaler and the stage keep to their solids, and the stage has its planks where a gull stands', () => {
    const w = whaler();
    const pos = geoOf(w).getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      if (y > WHALER.top + 0.2) continue; // (Her painter.)
      expect(Math.abs(x)).toBeLessThan((WHALER.x1 - WHALER.x0) / 2 + 0.02);
      expect(Math.abs(z)).toBeLessThan(WHALER.half + 0.32); // (The rudder.)
    }
    const data = { len: STAGE.z1 - STAGE.z0, y: STAGE.y, out: STAGE.out };
    const s = paintStage(prop(data));
    for (const z of [-1.2, 0.15, 1.15]) for (const x of [-0.3, 0.05]) expect(Math.abs(topAt(s, x, z) - data.y), `${x}, ${z}`).toBeLessThan(0.045);
  });
});
