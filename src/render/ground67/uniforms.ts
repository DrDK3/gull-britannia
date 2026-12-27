import * as THREE from 'three';

/** Six layers of one texel: level ground of a middling tone. */
function levelDetail(): THREE.DataArrayTexture {
  const t = new THREE.DataArrayTexture(new Uint8Array(Array.from({ length: 24 }, () => 128)), 1, 1, 6);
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
  /** Gull Britannia (paving): how wet the open ground is, 0 dry … 1 in the rain (`setGroundWet`, ./index.ts). */
  uWet: { value: 0 },
};
