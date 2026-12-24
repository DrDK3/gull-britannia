import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { TrafficView } from '../../src/render/traffic';
import type { VesselState } from '../../src/sim/env/traffic';

/** A small boat with no label (a label is drawn on a canvas, which a test has not got). */
const boat = (id: string, e: number): VesselState => ({ id, name: id, label: id, unit: 0, kind: 'rib', n: 0, e, heading: 0, moving: false, ram: false, length: 6, beam: 2.2, sog: 0, phase: 'berthed', parts: [] });

describe('the river’s vessels as drawn (review 10, B-6)', () => {
  it('a vessel the file hides is gone at once, whatever the clock says', () => {
    const view = new TrafficView();
    const camera = new THREE.PerspectiveCamera();
    camera.updateMatrixWorld();
    const drawn = () => view.group.children.filter((c) => c.name.startsWith('vessel-')).length;
    view.update([boat('a', 0), boat('b', 20)], 2, camera, false);
    expect(drawn()).toBe(2);
    // A file's clock starts again from nought. The next file, at the same instant of its own clock, hides one of them:
    // she was once left in the picture, her cars with her, at the last file's tide (File 5 opened after File 3).
    view.update([boat('a', 0)], 2, camera, false);
    expect(drawn()).toBe(1);
    // And one that comes back is drawn again.
    view.update([boat('a', 0), boat('b', 20)], 2, camera, false);
    expect(drawn()).toBe(2);
  });
});
