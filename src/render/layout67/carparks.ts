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
 * parked there is an assumption, E).
 */

/**
 * Gull Britannia (agent afloat2; the third review, T-9: "about twenty-five pale cars in neat rows on a large plain
 * apron: it reads as a modern car park"): the apron is the marina's hard (src/render/sandquay67/plan.ts APRON), and
 * only a few cars stand on it, against the buildings and the Ferry Office, each her own way: a guest's saloon or two, a
 * yard van, the yard's lorry (a boat on her bed, drawn with the hard). Places guessed (E).
 */
export const PARKED: readonly { e: number; n: number; facingDeg: number; id: VehicleId; paint: number }[] = [
  { e: -273.8, n: 1003.8, facingDeg: 262, id: 'minor', paint: 0 },
  { e: -275.6, n: 1010.8, facingDeg: 281, id: 'rover', paint: 1 },
  { e: -263.5, n: 1058.5, facingDeg: 203, id: 'bedford', paint: 1 },
  { e: -265.5, n: 1047.5, facingDeg: 118, id: 'flatbed', paint: 0 },
  { e: -283.5, n: 1022.5, facingDeg: 341, id: 'anglia', paint: 2 },
];

/** The cars: place, facing (deg), kind and paint. */
export function plannedCars(): { e: number; n: number; facingDeg: number; id: VehicleId; paint: number }[] {
  return PARKED.map((c) => {
    const paints = VEHICLE[c.id].paints;
    return { ...c, paint: paints[c.paint % paints.length]! };
  });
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
