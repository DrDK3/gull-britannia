import * as THREE from 'three';
import { kitMaterial } from '../landmarks';
import { DRESS, paneColour } from './surfaces';

/**
 * Gull Britannia: (bays) the panes of a building that is built by its own builder (the Royal Dart Hotel, the Yacht Club:
 * src/render/royalDart.ts, rdyc.ts) in the landmarks' own glass (surfaces.ts `glass`): a room behind each, nets, a blind
 * or a curtain by its place, and lit at night one by one instead of all at once. Their glass was one dark sheet with the sky's
 * mirror on it. The mesh keeps its name and every vertex: only what it is painted with changes, and the program is the
 * landmarks' own, so none is added.
 */
export function dressGlass(group: THREE.Group, name: string): void {
  const mesh = group.children.find((o) => o.name === name) as THREE.Mesh | undefined;
  if (!mesh) return;
  const g = mesh.geometry;
  const p = g.getAttribute('position');
  if (g.index || p.count % 3) return;
  const at = new THREE.Matrix4();
  const colour = new Float32Array(p.count * 3);
  const v = (i: number) => new THREE.Vector3().fromBufferAttribute(p, i);
  const normal = (i: number) => new THREE.Vector3().crossVectors(v(i + 1).sub(v(i)), v(i + 2).sub(v(i))).normalize();
  for (let i = 0; i < p.count; ) {
    // The run of triangles in one plane, each touching the last: one pane.
    const n = normal(i);
    let end = i + 3;
    while (end + 3 <= p.count && normal(end).dot(n) > 0.999) {
      let touch = 0;
      for (let a = end - 3; a < end; a++) for (let b = end; b < end + 3; b++) if (v(a).distanceToSquared(v(b)) < 1e-6) touch++;
      if (touch < 2) break;
      end += 3;
    }
    // Turned so that the pane lies across x, whichever way its wall runs.
    const turn = new THREE.Matrix4().makeRotationY(-Math.atan2(n.x, n.z));
    const part = new THREE.Float32BufferAttribute(new Float32Array((end - i) * 3), 3);
    for (let k = i; k < end; k++) {
      const q = v(k).applyMatrix4(turn);
      part.setXYZ(k - i, q.x, q.y, q.z);
    }
    const c = paneColour(part, at);
    for (let k = i; k < end; k++) colour.set(c(k - i), k * 3);
    i = end;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.setAttribute('aFace', new THREE.BufferAttribute(new Float32Array(p.count).fill(DRESS.glass), 1));
  g.deleteAttribute('uv');
  mesh.material = kitMaterial();
}
