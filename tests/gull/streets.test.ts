import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { KERB_STONE_M, KERB_TOP_M, ROAD_STYLE } from '../../src/render/roads';
import { realTownData } from '../fabric/realData';

/**
 * Gull Britannia (streets): the kerbs a walking gull sees, at the size docs/1967/fabric.md gives them (0.3 m wide
 * granite, a 0.12 to 0.15 m upstand, 0.9 to 1.2 m stones), drawn on both presets; and the roads' surfaces the same
 * height on both (drawing only: nothing a gull stands on moves).
 */
describe('the kerbs', () => {
  it('are granite of their true size', () => {
    expect(KERB_TOP_M).toBeCloseTo(0.3);
    expect(ROAD_STYLE.kerb).toBeGreaterThanOrEqual(0.12);
    expect(ROAD_STYLE.kerb).toBeLessThanOrEqual(0.15);
    expect(KERB_STONE_M).toBeGreaterThanOrEqual(0.9);
    expect(KERB_STONE_M).toBeLessThanOrEqual(1.2);
  });

  it('have their faces drawn on the default preset too, and the street tops are the same on both', () => {
    const t = realTownData();
    const faces = (g: THREE.Group) => {
      let kerb = 0;
      const tops: number[] = [];
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        const kind = m.geometry?.getAttribute('aKind');
        const pos = m.geometry?.getAttribute('position');
        if (!kind || !pos) return;
        for (let i = 0; i < kind.count; i++) {
          const k = Math.round(kind.getX(i));
          if (k === 1) kerb++;
          if (k === 0 || k === 2) tops.push(Math.round(pos.getY(i) * 1000));
        }
      });
      return { kerb, tops };
    };
    const high = faces(t.net.mesh(t.groundAt, 'high'));
    const low = faces(t.net.mesh(t.groundAt, 'low'));
    expect(low.kerb).toBeGreaterThan(5000);
    expect(low.kerb).toBe(high.kerb);
    expect(low.tops).toEqual(high.tops);
  });
});
