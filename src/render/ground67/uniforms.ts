import * as THREE from 'three';
import { PATINA } from '../patina';

/** Six layers of one texel: level ground of a middling tone. */
function levelDetail(): THREE.DataArrayTexture {
  const t = new THREE.DataArrayTexture(new Uint8Array(Array.from({ length: 24 }, () => 128)), 1, 1, 6);
  t.needsUpdate = true;
  return t;
}

/** One texel, far from any vehicle. */
function noneParked(): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat, THREE.UnsignedByteType);
  t.needsUpdate = true;
  return t;
}

/**
 * Gull Britannia: the towns' open ground of 1967 (docs/1967/ground.md). The terrain's shader reads its mask through
 * these uniforms; until the mask is ready (built in a worker while the rest of the town loads, about half a second
 * of one core) the box is empty and nothing is painted.
 */
export const GROUND_UNIFORMS = {
  uGround: { value: null as THREE.Texture | null },
  uGroundBox: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** Gull Britannia (streets): the courses' direction field (mask.ts buildCourseField), on the same grid. */
  uCourse: { value: null as THREE.Texture | null },
  /** Gull Britannia (paving): the grounds' detail (./detail.ts), a level texel a layer until it is made. */
  uDetail: { value: levelDetail() },
  /** Gull Britannia (swatch): the metres a tile of each layer covers: a photograph's is not the made layer's (./detail.ts setDetail). */
  uDetailTile: { value: new Float32Array(6).fill(1) },
  /** Gull Britannia (paving): how wet the town stands, 0 dry … 1 in the rain: the one number the roofs and walls read (../patina.ts), by reference. */
  uWet: PATINA.uWet,
  /** Gull Britannia (paving): how far the nearest parked vehicle is (./parked.ts); nothing is parked until it is set. */
  uParked: { value: noneParked() as THREE.Texture | null },
};
