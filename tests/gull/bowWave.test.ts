import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { FERRIES_1967, bridge1967, float1967, gilbert1967, tug1967 } from '../../src/render/afloat/ferries1967';
import { rds1967 } from '../../src/render/afloat/riverboats1967';
import { ownWash, runWash } from '../../src/render/afloat/bowWave';
import { setFlagMotionReduced } from '../../src/render/flagMotion';
import { shapeOf } from '../../src/gull/view/solidShapes';

/** Gull Britannia: (ships2) the wave a vessel under way puts up against her own side (src/render/afloat/bowWave.ts). */
const BOATS: [string, () => THREE.Group][] = [
  ['cardiff', () => rds1967(30.5, 6.4, 3)],
  ['greenway', () => rds1967(14, 5, 2)],
  ['gilbert', () => gilbert1967(17.6, 4.1, 0)],
  ['tug', () => tug1967(0)],
  ['float', () => float1967(25, 10)],
  ['bridge', () => bridge1967()],
];
const wave = (g: THREE.Object3D) => g.getObjectByName('wake') as THREE.Mesh;

afterEach(() => setFlagMotionReduced(false));

describe('a bow wave', () => {
  it('is one small mesh a vessel, and is not drawn until she moves', () => {
    for (const [id, make] of BOATS) {
      const g = make();
      const m = wave(g);
      expect(m, id).toBeTruthy();
      expect(m.visible, id).toBe(false);
      expect(m.geometry.index!.count / 3, id).toBeLessThan(260);
      runWash(m, 0, 0.1);
      expect(m.visible, id).toBe(false);
      runWash(m, 2, 0.1);
      expect(m.visible, id).toBe(true);
      expect(m.scale.y, id).toBeLessThanOrEqual(0.6);
    }
  });

  it('lies against her side: every vertex of its inner edge is on the hull as drawn, and none stands far from it', () => {
    for (const [id, make] of BOATS) {
      const g = make();
      const m = wave(g);
      runWash(m, 4, 0);
      g.updateMatrixWorld(true);
      const hull: THREE.Mesh[] = [];
      g.traverse((o) => {
        if (o instanceof THREE.Mesh && o !== m && typeof o.userData.solidCount === 'number') hull.push(o);
      });
      const ship = hull.sort((a, b) => b.geometry.getAttribute('position').count - a.geometry.getAttribute('position').count)[0]!;
      const u = ship.userData as { skip?: number; solidCount: number; farCount?: number };
      ship.geometry.setDrawRange(u.skip ?? 0, (u.farCount ?? u.solidCount) - (u.skip ?? 0));
      const mats = ship.material as THREE.Material;
      const was = mats.side;
      mats.side = THREE.DoubleSide;
      const p = m.geometry.getAttribute('position');
      let n = 0;
      // Rows of four a side: the first is her side. Amidships, where a ray across meets the plating square.
      for (let i = 0; i + 3 < p.count - 25; i += 4) {
        const [x, z] = [p.getX(i), p.getZ(i)];
        // Not where her end is square across the ray.
        if (Math.abs(x) < 0.8 || ((id === 'float' || id === 'bridge') && (i < 12 || Math.abs(z) > (id === 'float' ? 10.5 : 19)))) continue;
        const s = Math.sign(x);
        const y = 0.12;
        const ray = new THREE.Raycaster(new THREE.Vector3(s * 20, y, z), new THREE.Vector3(-s, 0, 0));
        const hits = ray.intersectObject(ship, false).map((q) => Math.abs(q.point.x));
        if (!hits.length) continue;
        n++;
        // A tyre may hang before it: some part of her is within 35 cm of the wave's edge.
        expect(Math.min(...hits.map((q) => Math.abs(q - Math.abs(x)))), `${id} ${x.toFixed(2)}, ${z.toFixed(2)}`).toBeLessThan(0.35);
      }
      mats.side = was;
      expect(n, id).toBeGreaterThan(8);
    }
  });

  it('goes with her speed, is at the end that goes first, and is not drawn for a boat backing off', () => {
    const m = wave(rds1967(30.5, 6.4, 3));
    runWash(m, 1.5, 0);
    const [low, faint] = [m.scale.y, (m.material as THREE.MeshLambertMaterial).opacity];
    runWash(m, 3.5, 0);
    expect(m.scale.y).toBeGreaterThan(low * 2);
    expect((m.material as THREE.MeshLambertMaterial).opacity).toBeGreaterThan(faint);
    runWash(m, 1, 0, true);
    expect(m.visible).toBe(false);
    const no7 = wave(bridge1967());
    runWash(no7, 1.1, 0, true);
    expect(no7.visible).toBe(true);
    expect(no7.rotation.y).toBeCloseTo(Math.PI);
  });

  it('keeps its foam on the water as she goes, and stands still under reduced motion', () => {
    const m = wave(rds1967(30.5, 6.4, 3));
    const mat = m.material as THREE.MeshLambertMaterial;
    mat.map ??= new THREE.Texture();
    ownWash(m);
    const own = (m.material as THREE.MeshLambertMaterial).map!;
    expect(own).not.toBe(mat.map);
    runWash(m, 3, 0.2);
    const at = own.offset.x;
    expect(at).toBeLessThan(0);
    setFlagMotionReduced(true);
    runWash(m, 3, 0.2);
    expect(own.offset.x).toBe(at);
    expect(m.visible).toBe(true);
  });

  it('is no part of what is solid', () => {
    const a = shapeOf(FERRIES_1967.model('river-cruiser', 30.5, 6.4, 0)!, { cell: 0.5, open: 0.5, slice: 1, floor: 0.1, bottom: -1, tol: 0.08, bin: 0.25 });
    const g = FERRIES_1967.model('river-cruiser', 30.5, 6.4, 0)!;
    wave(g).removeFromParent();
    expect(shapeOf(g, { cell: 0.5, open: 0.5, slice: 1, floor: 0.1, bottom: -1, tol: 0.08, bin: 0.25 })).toEqual(a);
  });
});
