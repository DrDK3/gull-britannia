import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeParts } from '../period/geom';
import { restOn, wheelsOf } from '../period/street';
import { VEHICLE, vehicleParts, type VehicleId } from '../period/vehicles';

/**
 * Gull Britannia (agent grounds): cars parked in rows where a forecourt stood empty, drawn in one merged mesh named
 * `parked-cars`, which the collision bake leaves out by name (src/gull/view/heightCapture.ts), as it does the town's
 * own parked cars. Its own list, read by nothing else: the people's plan (src/render/population.ts) never sees it, so
 * no bench moves.
 *
 * Where: the forecourt by the Dart Marina's hotel at Sandquay, between the hotel's buildings and the river (the
 * marina and its 19-bedroom hotel opened in 1958 and 1961: docs/1967/sandquay.md; that guests and berth-holders
 * parked there is an assumption, E). Rows nose in, a car to every 2.6 m, a gap now and then.
 */

export interface CarRow {
  /** First car's place, the way the row runs (bearing, deg), how many places, and the way the cars face (deg). */
  e: number;
  n: number;
  alongDeg: number;
  places: number;
  facingDeg: number;
}

export const CAR_ROWS: readonly CarRow[] = [
  { e: -265, n: 1006, alongDeg: 8, places: 9, facingDeg: 278 },
  { e: -255.5, n: 1007, alongDeg: 8, places: 9, facingDeg: 98 },
];

const MIX: readonly VehicleId[] = ['minor', 'anglia', 'ado16', 'minor', 'bedford', 'anglia', 'ado16', 'minor'];

const hash = (i: number, k: number) => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** The cars: place, facing (deg) and kind; about one place in six empty. */
export function plannedCars(): { e: number; n: number; facingDeg: number; id: VehicleId; paint: number }[] {
  const out: { e: number; n: number; facingDeg: number; id: VehicleId; paint: number }[] = [];
  CAR_ROWS.forEach((r, ri) => {
    const a = (r.alongDeg * Math.PI) / 180;
    for (let k = 0; k < r.places; k++) {
      const i = ri * 100 + k;
      if (hash(i, 1) < 0.17) continue;
      const id = MIX[Math.floor(hash(i, 2) * MIX.length)]!;
      const paints = VEHICLE[id].paints;
      out.push({ e: r.e + Math.sin(a) * k * 2.6, n: r.n + Math.cos(a) * k * 2.6, facingDeg: r.facingDeg + (hash(i, 3) - 0.5) * 6, id, paint: paints[Math.floor(hash(i, 4) * paints.length)]! });
    }
  });
  return out;
}

/** The merged mesh (null if there are no cars). `low`: the plain versions of the cars. */
export function buildCarParks(ground: (e: number, n: number) => number, low: boolean): THREE.Mesh | null {
  const cars = plannedCars();
  if (!cars.length) return null;
  const geos = cars.map((c) => {
    const g = mergeParts(vehicleParts(c.id, low).map((p) => (p.role === 'body' ? { ...p, colour: c.paint } : p)));
    // The bow is to -z; a compass bearing turns it clockwise seen from above.
    // On the ground under its wheels (restOn), as the street's parked cars are.
    const yaw = (c.facingDeg * Math.PI) / 180;
    const w = wheelsOf(VEHICLE[c.id].L, VEHICLE[c.id].W);
    const rest = restOn(ground, c.e, c.n, yaw, w.halfBase, w.halfTrack);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(c.e, rest.h + 0.02, -c.n), new THREE.Quaternion().setFromEuler(new THREE.Euler(rest.pitch, -yaw, rest.roll, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    g.deleteAttribute('aPaint');
    return g;
  });
  const merged = mergeGeometries(geos);
  for (const g of geos) g.dispose();
  if (!merged) return null;
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 }));
  mesh.name = 'parked-cars';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
