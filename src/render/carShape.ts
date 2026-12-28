import type * as THREE from 'three';
import { ROLE_COLOUR, type Role } from './period/geom';
import { VEHICLE, vehicleParts, type VehicleId } from './period/vehicles';

/**
 * Gull Britannia: the cars are now those of June 1967 (src/render/period/vehicles.ts, docs/1967/wheels.md). This
 * module keeps SailSim's interface for the code that still asks for a car by its old kind (the ferries' decks,
 * src/render/vessels.ts and deckLoad.ts): the four kinds map to the commonest period shapes, so the ferries carry
 * 1967 cars without a change there. Local frame as before: x across (centred), y up, z along with the bow at -z.
 */

/** The old kinds: 0 hatchback → BMC 1100, 1 saloon → Morris Minor, 2 SUV → Anglia 105E, 3 van → Bedford CA. */
export type CarType = 0 | 1 | 2 | 3;
export type CarRole = Role;
export interface CarPart {
  geo: THREE.BufferGeometry;
  role: CarRole;
}

/** Which period vehicle each old kind now draws. */
export const CAR_TYPE_VEHICLE: Record<CarType, VehicleId> = { 0: 'ado16', 1: 'minor', 2: 'anglia', 3: 'bedford' };

/** Length, width and height by type (m). */
export const CAR_SIZE: Record<CarType, { length: number; width: number; height: number }> = Object.fromEntries(
  ([0, 1, 2, 3] as const).map((t) => {
    const v = VEHICLE[CAR_TYPE_VEHICLE[t]];
    return [t, { length: v.L, width: v.W, height: v.H }];
  }),
) as Record<CarType, { length: number; width: number; height: number }>;

/** Wheel centres along the car (from the nose). */
export function wheelBase(type: CarType): [number, number] {
  const axles: Record<CarType, [number, number]> = { 0: [0.62, 3.0], 1: [0.72, 2.9], 2: [0.72, 3.02], 3: [0.56, 2.85] };
  return axles[type];
}

/** The parts of a car of this type, in its own frame. `light`: the plain version (fewer segments, no plate letters). */
export function carParts(type: CarType, light = false): CarPart[] {
  // Gull Britannia: (coachwork) these parts are merged with three's mergeGeometries, which needs every geometry to
  // have the same attributes: the road dirt's `aTint` (loft.ts) is left out here.
  return vehicleParts(CAR_TYPE_VEHICLE[type], light).map((p) => {
    if (p.geo.getAttribute('aTint')) p.geo.deleteAttribute('aTint');
    if (p.geo.getAttribute('aPane')) p.geo.deleteAttribute('aPane'); // (windscreen) and a pane's marks: here it is a plain one
    return { geo: p.geo, role: p.role };
  });
}

/** Colours (sRGB hex) for the parts that do not take the body's colour. */
export const CAR_TRIM: Record<Exclude<CarRole, 'body'>, number> = ROLE_COLOUR;
