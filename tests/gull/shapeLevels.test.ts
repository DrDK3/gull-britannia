import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shapeOf } from '../../src/gull/view/solidShapes';
import { FLOTILLA } from '../../src/gull/game/flotilla';
import { flotillaModel } from '../../src/render/afloat/patrol1967';

/**
 * A model with levels of detail is measured as it is drawn close to, wherever the camera last stood. The bake once
 * measured the patrol vessels with their plain far shape as well whenever the camera was far off, and without it when
 * a frame had been drawn from near by: the same source baked two different lists.
 */
const OPTS = { cell: 0.2, open: 0.5, slice: 1, floor: 0.1, bottom: -1, tol: 0.08, bin: 0.25 };

function extent(root: THREE.Object3D): number[] {
  const sh = shapeOf(root, OPTS);
  const all = [...sh.boxes.map((b) => [b.x0, b.x1, b.z0, b.z1, b.y1]), ...sh.posts.map((p) => [p.x - p.r, p.x + p.r, p.z - p.r, p.z + p.r, p.y1])];
  return [Math.min(...all.map((a) => a[0]!)), Math.max(...all.map((a) => a[1]!)), Math.min(...all.map((a) => a[2]!)), Math.max(...all.map((a) => a[3]!)), Math.max(...all.map((a) => a[4]!))];
}

describe('a shape measured from a model with levels of detail', () => {
  it('is the near level’s, whichever level is showing', () => {
    const near = new THREE.Group();
    near.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 6)));
    const far = new THREE.Mesh(new THREE.BoxGeometry(4, 5, 12));
    const lod = new THREE.LOD();
    lod.addLevel(near, 0);
    lod.addLevel(far, 100);
    const root = new THREE.Group();
    root.add(lod);
    const alone = new THREE.Group();
    alone.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 6)));
    const want = JSON.stringify(shapeOf(alone, OPTS));
    for (const [n, f] of [[true, true], [true, false], [false, true], [false, false]] as const) {
      near.visible = n;
      far.visible = f;
      expect(JSON.stringify(shapeOf(root, OPTS)), `near ${n}, far ${f}`).toBe(want);
    }
  });

  it('takes a near level that is itself one mesh, hidden or not', () => {
    const near = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 6));
    const lod = new THREE.LOD();
    lod.addLevel(near, 0);
    lod.addLevel(new THREE.Mesh(new THREE.BoxGeometry(4, 5, 12)), 100);
    const want = JSON.stringify(shapeOf(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 6)), OPTS));
    near.visible = false;
    expect(JSON.stringify(shapeOf(lod, OPTS))).toBe(want);
  });

  it('still leaves out a hidden mesh that is no level of detail', () => {
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 6)));
    const hidden = new THREE.Mesh(new THREE.BoxGeometry(4, 5, 12));
    hidden.visible = false;
    root.add(hidden);
    const e = extent(root);
    expect(e[1]! - e[0]!).toBeLessThan(3);
    expect(e[3]! - e[2]!).toBeLessThan(7);
    expect(e[4]!).toBeLessThan(1.5);
  });

  it('measures every vessel of the flotilla the same from near and from far', () => {
    for (const v of FLOTILLA) {
      const m = flotillaModel(v, v.land);
      const lod = m.children.find((c) => (c as THREE.LOD).isLOD) as THREE.LOD;
      expect(lod, v.id).toBeDefined();
      const shapes = [[true, false], [false, true], [true, true]].map(([n, f]) => {
        lod.levels[0]!.object.visible = n!;
        lod.levels[1]!.object.visible = f!;
        return JSON.stringify(shapeOf(m, OPTS));
      });
      expect(shapes[1], `${v.id}: far showing`).toBe(shapes[0]);
      expect(shapes[2], `${v.id}: both showing`).toBe(shapes[0]);
    }
  });
});
