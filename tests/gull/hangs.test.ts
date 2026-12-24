/**
 * Gull Britannia (agent things): nothing of the files' props and set pieces hangs in the air (the list in
 * reports/agents/briefs/loose.md). Each is made as the studio makes it; its pieces must all come within 5 cm of one
 * another, or stand on the ground.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { makeSubject } from '../../src/studio/subjects';
import { looseClusters } from './looseParts';

/** What is drawn of a subject, in its own frame. */
function shown(subject: string): THREE.BufferGeometry[] {
  const s = makeSubject(subject, 'x', 0);
  s.object.updateMatrixWorld(true);
  const out: THREE.BufferGeometry[] = [];
  s.object.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry.getAttribute('position') || (m.material as THREE.Material).transparent) return;
    out.push(m.geometry.clone().applyMatrix4(m.matrixWorld));
  });
  return out;
}

describe('the files’ props', () => {
  for (const id of ['prop:lectern', 'prop:ledge', 'boat:wendy', 'set:halt', 'set:pavilion', 'set:paddle_steamer', 'set:boat_boom', 'set:ship_ladder', 'set:paint_punt']) {
    it(`${id} is in one piece`, () => {
      const g = shown(id);
      expect(g.length).toBeGreaterThan(0);
      expect(looseClusters(g, 0.05)).toEqual([]);
    });
  }
});
