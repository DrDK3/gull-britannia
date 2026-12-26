/**
 * Gull Britannia (agent things): what the street's people hold, carry and lead (src/render/period/handThings.ts,
 * streetDog.ts, crowdProps.ts): each in one piece, of a size with itself, clear of its holder, and light enough.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { propGeometry } from '../../src/render/period/crowdProps';
import type { PropId } from '../../src/render/period/crowd';
import { looseClusters } from './looseParts';

const ALL: PropId[] = ['rod', 'bucket', 'ball', 'dog', 'cup', 'cone', 'case', 'basket', 'crabline', 'glasses', 'balalaika', 'bayan', 'contrabass', 'tambourine', 'permit', 'clipboard', 'satchel', 'greatcoat', 'tickets', 'heavingline'];
/** The most triangles each may have, whole and plain: they are all over the town, in one merged mesh. */
const CAP: Record<PropId, [number, number]> = {
  rod: [450, 60], bucket: [420, 70], ball: [180, 90], dog: [1500, 460], cup: [260, 60], cone: [280, 60], case: [280, 30], basket: [900, 260], crabline: [120, 10],
  glasses: [400, 90], balalaika: [260, 90], bayan: [520, 150], contrabass: [280, 100], tambourine: [330, 120], permit: [190, 30], clipboard: [180, 40],
  satchel: [260, 70], greatcoat: [560, 90], tickets: [130, 70], heavingline: [780, 120],
};
const box = (g: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute);

describe('what the street’s people hold', () => {
  it('is each in one piece, and within its count on both presets', () => {
    for (const id of ALL) for (const [low, cap] of [[false, CAP[id][0]], [true, CAP[id][1]]] as const) for (const k of [0, 1, 2, 3]) {
      const g = propGeometry(id, low, k, true);
      expect(g.getAttribute('position').count / 3, `${id} ${low}`).toBeLessThanOrEqual(cap);
      const p = g.getAttribute('position').array;
      for (const v of p) if (!Number.isFinite(v)) throw new Error(`${id} has a corner nowhere`);
      expect(looseClusters([g], 0.012), `${id} ${low ? 'plain' : 'whole'} ${k}`).toEqual([]);
    }
  }, 60_000);

  it('is clear of whoever holds it: a basket before her or outside her skirt, a case and a bucket at the right foot', () => {
    for (const low of [false, true]) {
      const before = box(propGeometry('basket', low, 0, true));
      expect(before.max.z).toBeLessThan(-0.3);
      expect(before.min.y).toBeGreaterThan(0.6);
      // Given its own place, 0.32 m to her left (crowd.ts), it hangs from the hand there, 0.19 m out and 0.82 m up.
      const side = box(propGeometry('basket', low, 0));
      expect(side.max.x - 0.32).toBeLessThan(-0.15);
      expect(side.max.y).toBeGreaterThan(0.8);
      expect(side.max.y).toBeLessThan(0.87);
      for (const id of ['case', 'bucket'] as const) {
        const b = box(propGeometry(id, low, 0, true));
        expect(b.min.x, id).toBeGreaterThan(0.26);
        expect(Math.abs(b.min.y), id).toBeLessThan(0.01);
      }
      for (const id of ['cup', 'cone', 'clipboard', 'permit'] as const) expect(box(propGeometry(id, low, 0, true)).max.z, id).toBeLessThan(-0.3);
    }
  });

  it('leads a dog that stands on the ground on four feet, a terrier’s size, ahead on the right', () => {
    for (const low of [false, true]) for (const k of [0, 1, 2, 3]) {
      const g = propGeometry('dog', low, k);
      const p = g.getAttribute('position');
      const feet = new Set<string>();
      let top = 0;
      for (let i = 0; i < p.count; i++) {
        expect(p.getY(i)).toBeGreaterThan(-0.006);
        if (p.getY(i) < 0.03) feet.add(`${p.getX(i) > 0.55},${p.getZ(i) > -0.88}`);
        if (p.getX(i) > 0.5) top = Math.max(top, p.getY(i));
      }
      expect(feet.size).toBe(4);
      expect(top).toBeGreaterThan(0.5);
      expect(top).toBeLessThan(0.64);
    }
  });
});
