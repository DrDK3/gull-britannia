/**
 * Round "craft" (O-68, the owner: "improve graphic fidelity of all boats, ships, cars and lorries"): the promises the
 * finer models keep. Every vehicle has a near and a plain far shape, its wheels stand on the ground, its near shape
 * keeps under a cap of triangles, and what it measures for its solid shape (vehicleShapeGeometry) is the old model's
 * set of parts, never the drawing's (src/render/period/geom.ts Part.use). Every moored boat's fittings are drawing
 * only (Kit.drawing: the measured shape reads a mesh's first userData.solidCount vertices), and every buoy's line runs
 * from the buoy to her stem head.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { VEHICLES, vehicleGeometry, vehicleParts, vehicleShapeGeometry, type VehicleId, type VehicleKind } from '../../src/render/period/vehicles';
import { VARIANTS_1967 } from '../../src/render/afloat/fleet1967';
import { FLOTILLA } from '../../src/gull/game/flotilla';
import { flotillaModel } from '../../src/render/afloat/patrol1967';
import { STEM_HEAD, STEM_HEADS_67, buoyLineMatrix, lineFast } from '../../src/render/afloat/mooringLines';
import { looseClusters } from './looseParts';

const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

/** Near triangles a vehicle may take, by kind (the street draws up to 58 of them within 45 m at most). */
const NEAR_CAP: Record<VehicleKind, number> = { car: 7000, van: 6000, lorry: 6000, bus: 5500, small: 4000, military: 5500 };
/** The tank; and (craft3) the town's one milk float, with its bottles, and its one combination, which is two vehicles. */
const NEAR_CAP_OF: Partial<Record<VehicleId, number>> = { tank: 6000, float: 6500, combo: 6500 };

describe('craft: vehicles', () => {
  it('each has a near shape under its cap and a plain far shape', () => {
    for (const v of VEHICLES) {
      const near = tris(vehicleGeometry(v.id, false));
      const far = tris(vehicleGeometry(v.id, true));
      expect(near, v.id).toBeLessThanOrEqual(NEAR_CAP_OF[v.id] ?? NEAR_CAP[v.kind]);
      expect(far, v.id).toBeGreaterThan(100);
      expect(far, v.id).toBeLessThan(near * 0.6);
    }
  });

  it('stands on its wheels: the lowest point of every shape is the ground', () => {
    for (const v of VEHICLES) {
      for (const g of [vehicleGeometry(v.id, false), vehicleGeometry(v.id, true), vehicleShapeGeometry(v.id)]) {
        g.computeBoundingBox();
        expect(Math.abs(g.boundingBox!.min.y), v.id).toBeLessThan(0.005);
      }
    }
  });

  it('measures its solid shape from the plain parts, never from the drawing', () => {
    for (const v of VEHICLES) {
      const measured = vehicleParts(v.id, false, false, 'measure');
      expect(measured.length, v.id).toBeGreaterThan(0);
      for (const p of measured) expect(p.use === undefined || p.use === 'measure', v.id).toBe(true);
      // The drawing stays within a hand of the measured shape across and along: mirrors and arms excepted (loose).
      const drawn = new THREE.Box3();
      for (const p of vehicleParts(v.id, false, false, 'draw')) if (p.use !== 'loose') drawn.union(new THREE.Box3().setFromBufferAttribute(p.geo.getAttribute('position') as THREE.BufferAttribute));
      const shape = vehicleShapeGeometry(v.id);
      shape.computeBoundingBox();
      const b = shape.boundingBox!;
      expect(drawn.min.x, v.id).toBeGreaterThan(b.min.x - 0.1);
      expect(drawn.max.x, v.id).toBeLessThan(b.max.x + 0.1);
      expect(drawn.min.z, v.id).toBeGreaterThan(b.min.z - 0.15);
      expect(drawn.max.z, v.id).toBeLessThan(b.max.z + 0.15);
    }
  });
});

describe('craft: nothing of a vehicle hangs in the air (review 10)', () => {
  it('as drawn, every piece of every vehicle is within 5 cm of the rest of it or stands on the ground', () => {
    const hanging: string[] = [];
    for (const v of VEHICLES) {
      const loose = looseClusters(vehicleParts(v.id, false, false, 'draw').map((q) => q.geo), 0.05);
      for (const l of loose) hanging.push(`${v.id}: ${l.tris} triangles at (${l.at.join()}), ${l.size.join(' x ')} m`);
    }
    // Before: mirrors 5 to 12 cm off the cabs of the garrison's lorries and all three buses, the lorries' cab steps,
    // exhausts, towing hooks and rear plates, the wireless lorry's ladder, the float's plate, the double-decker's.
    expect(hanging).toEqual([]);
  });

  it('the measure knows a piece in the air when it sees one', () => {
    const body = new THREE.BoxGeometry(1, 1, 2).translate(0, 0.5, 0);
    const on = new THREE.BoxGeometry(0.1, 0.1, 0.1).translate(0.56, 0.8, 0);
    const off = new THREE.BoxGeometry(0.1, 0.1, 0.1).translate(0.75, 0.8, 0);
    expect(looseClusters([body, on])).toEqual([]);
    const loose = looseClusters([body, off]);
    expect(loose.length).toBe(1);
    expect(loose[0]!.at[0]).toBeCloseTo(0.75, 2);
  });
});

describe('craft: a rear lamp is on something (review 10, B-7)', () => {
  const probe = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const boxOf = (geo: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(geo.getAttribute('position') as THREE.BufferAttribute);

  it('as drawn, no lamp hangs behind the bodywork: each is on the skin ahead of it or on a bracket', () => {
    const ray = new THREE.Raycaster();
    let lamps = 0;
    for (const v of VEHICLES) {
      const parts = vehicleParts(v.id, false, false, 'draw');
      const skin = parts.filter((q) => q.role !== 'tail' && q.role !== 'light' && q.role !== 'chrome' && q.role !== 'plate').map((q) => new THREE.Mesh(q.geo, probe));
      for (const lamp of parts.filter((q) => q.role === 'tail')) {
        lamps++;
        const b = boxOf(lamp.geo);
        const c = b.getCenter(new THREE.Vector3());
        ray.set(new THREE.Vector3(c.x, c.y, b.max.z + 3), new THREE.Vector3(0, 0, -1));
        const hit = ray.intersectObjects(skin)[0];
        // Its forward face is in the skin, or within 4 mm of it (it stood 3 to 29 cm behind on fourteen models).
        expect(hit, `${v.id}: something ahead of the lamp`).toBeDefined();
        expect(b.min.z - hit!.point.z, v.id).toBeLessThan(0.02);
      }
    }
    expect(lamps).toBeGreaterThan(30);
  });

  it('as measured, every lamp is where it was: no solid shape moves', () => {
    for (const v of VEHICLES) {
      const L = v.L;
      for (const lamp of vehicleParts(v.id, false, false, 'measure').filter((q) => q.role === 'tail')) {
        // The builders put a measured lamp at the vehicle's tail (a hand either way).
        expect(Math.abs(boxOf(lamp.geo).max.z - L / 2), v.id).toBeLessThan(0.12);
      }
    }
  });
});

/** A model's meshes with drawing-only parts, and every mesh's solid vertex count. */
function solidAndFine(o: THREE.Object3D): { fine: number; meshes: number } {
  let fine = 0;
  let meshes = 0;
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (!m.isMesh) return;
    meshes++;
    const n = m.geometry.getAttribute('position').count;
    const s = m.userData.solidCount as number | undefined;
    if (s !== undefined) {
      expect(s).toBeLessThanOrEqual(n);
      fine += n - s;
    }
  });
  return { fine, meshes };
}

describe('craft: vessels', () => {
  it('every moored boat and patrol vessel carries fittings that are drawing only', () => {
    for (const v of VARIANTS_1967) expect(solidAndFine(v.make()).fine, v.id).toBeGreaterThan(0);
    for (const v of FLOTILLA) if (v.kind !== 'crabber') expect(solidAndFine(flotillaModel(v, v.land)).fine, v.id).toBeGreaterThan(0);
  });

  it('every buoy’s line runs from the buoy to her stem head', () => {
    const m = new THREE.Matrix4();
    for (const l of [5, 8, 10, 14]) {
      for (const heading of [0, 0.7, 2.4, -1.9]) {
        // A swinging boat lies with her stem towards the buoy, l/2 + 2 m from it.
        const be = 12;
        const bn = -30;
        const back = l / 2 + 2;
        const e = be - Math.sin(heading) * back;
        const n = bn - Math.cos(heading) * back;
        const to = lineFast(e, n, heading, l, 1);
        // Her stem head: on her centre line, a hand inside the stem, at the sheer's height.
        const along = (to.x - e) * Math.sin(heading) + (-to.z - n) * Math.cos(heading);
        expect(Math.abs(along - l / 2)).toBeLessThan(0.3);
        expect(to.y).toBeCloseTo(STEM_HEAD * l, 6);
        buoyLineMatrix(m, be, bn, to);
        const end = new THREE.Vector3(0, 0, 1).applyMatrix4(m);
        const start = new THREE.Vector3(0, 0, 0).applyMatrix4(m);
        expect(end.distanceTo(to)).toBeLessThan(1e-3);
        expect(start.distanceTo(new THREE.Vector3(be, 0.05, -bn))).toBeLessThan(1e-3);
      }
    }
  });

  it('(craft3) every moored boat’s deck gear stands on her, near to only and in no measured shape', () => {
    for (const v of VARIANTS_1967) {
      const drawn = v.make(true);
      const make = drawn.userData.deck as (() => THREE.BufferGeometry) | undefined;
      expect(make, v.id).toBeDefined();
      const deck = make!();
      const p = deck.getAttribute('position');
      // Drawn within 45 m, where ten boats lie at the most: four thousand triangles each.
      expect(p.count / 3, v.id).toBeGreaterThan(1500);
      expect(p.count / 3, v.id).toBeLessThanOrEqual(4000);
      // Nothing of it hangs in the air or stands over her side, and nothing of the drawn boat is loose with it aboard.
      const geos: THREE.BufferGeometry[] = [deck];
      drawn.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) geos.push(m.geometry);
      });
      expect(looseClusters(geos), v.id).toEqual([]);
      const box = new THREE.Box3().setFromObject(drawn);
      deck.computeBoundingBox();
      expect(box.containsBox(deck.boundingBox!), v.id).toBe(true);
      expect(deck.boundingBox!.min.y, v.id).toBeGreaterThan(0.3);
      // It is no part of the model she is measured by.
      let names = 0;
      v.make().traverse((o) => { if (o.name.startsWith('moored-deck')) names++; });
      expect(names, v.id).toBe(0);
    }
  });

  it('the stem head is at each moored boat’s sheer at the bow', () => {
    // Built 10 m long: the line is made fast STEM_HEADS_67 × 10 m over the water, at the top of her stem.
    expect(STEM_HEADS_67.length).toBe(VARIANTS_1967.length);
    VARIANTS_1967.forEach((v, k) => {
      let top = -Infinity;
      v.make().traverse((x) => {
        const m = x as THREE.Mesh;
        if (!m.isMesh) return;
        m.updateWorldMatrix(true, false);
        const p = m.geometry.getAttribute('position');
        const q = new THREE.Vector3();
        const n = (m.userData.solidCount as number | undefined) ?? p.count;
        for (let i = 0; i < n; i++) {
          q.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
          if (q.z < -4.6 && q.z > -5.1 && Math.abs(q.x) < 0.3) top = Math.max(top, q.y);
        }
      });
      expect(Math.abs(top - STEM_HEADS_67[k]! * 10), v.id).toBeLessThan(0.06);
    });
  });
});

// Round "coachwork": the road dirt is a vertex attribute (`aTint`) that mergeParts reads; the deck loads and the
// vessels merge a car's parts with three's mergeGeometries, which fails (and drew nothing) when only some had it.
describe('the parts of a car merge for the decks and the vessels', () => {
  it('every car type merges', async () => {
    const { carParts } = await import('../../src/render/carShape');
    const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
    for (const t of [0, 1, 2, 3] as const) {
      for (const light of [false, true]) {
        const parts = carParts(t, light).map((p) => (p.geo.index ? p.geo.toNonIndexed() : p.geo));
        for (const g of parts) if (!g.getAttribute('normal')) g.computeVertexNormals();
        const names = (g: THREE.BufferGeometry) => Object.keys(g.attributes).filter((n) => n !== 'uv').sort().join(',');
        expect(new Set(parts.map(names)).size, `type ${t}`).toBe(1);
        expect(mergeGeometries(parts.map((g) => { const c = g.clone(); c.deleteAttribute('uv'); return c; }))).not.toBeNull();
      }
    }
  });
});
