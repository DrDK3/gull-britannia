import type * as THREE from 'three';

/**
 * Gull Britannia: (portrait; the fault of 27 December 2026) the occlusion pass (post.ts) draws the scene a second time with one
 * stock material, for its normals and depth. A material that moves its vertices in its own shader, or leaves some of its
 * pixels out, is not in that drawing where it is in the picture: the street's people stood in it as built, arms at their
 * sides, whatever they were doing, and one dissolved beside the camera was whole and darkened the road by a quarter. Such a
 * material names here the material that draws its normals; the pass draws those meshes with it, as many draws as before.
 */
const NORMALS = new WeakMap<THREE.Material, THREE.Material>();

export function drawNormalsWith(material: THREE.Material, normals: THREE.Material): void {
  NORMALS.set(material, normals);
}

export function normalsOf(material: THREE.Material | THREE.Material[]): THREE.Material | undefined {
  return Array.isArray(material) ? undefined : NORMALS.get(material);
}

/** The layer those meshes are drawn alone on, in that pass only. */
export const OCCLUSION_LAYER = 29;
