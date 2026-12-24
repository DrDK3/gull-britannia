import * as THREE from 'three';

/**
 * Gull Britannia: (vessels) a vessel's fine detail drawn only close to, at no cost in draw calls.
 *
 * A vessel kit puts its drawing-only fittings after its solid parts in each merged mesh and records how many vertices
 * are solid (`userData.solidCount`: `Kit.drawing` in src/render/vessels.ts; the measured shape reads only those). A
 * `NearMesh` draws all of it when the camera is within `userData.nearM` of the mesh's middle, and only its first
 * `solidCount` vertices beyond: the same mesh, the same draw, its far shape being the model as it was before the
 * detail. The water's mirror (its eye under the water) and the shadow maps draw only the solid part, except that a
 * shadow pass for a camera within `NEAR_SHADOW_M` takes the detail too (rails shading a deck at a gull's distance).
 *
 * (ships) A ship redrawn inside the outline she had when the grids were baked has that outline first in her mesh, for the
 * measured shape alone (`userData.skip` vertices, never drawn), and may have parts drawn at every distance that are
 * not measured: her far shape is then her vertices from `skip` to `userData.farCount` (`Kit.solid`, `Kit.always`).
 *
 * The range is set on the geometry just before each draw (`onBeforeRender`, `onBeforeShadow`), so copies that share
 * a geometry (traffic.ts `instance`) each draw at their own distance. A subclass, so that `clone()` keeps it.
 */
export const NEAR_DETAIL_M = 60;
/** Within this of the camera the detail casts too (m). */
export const NEAR_SHADOW_M = 25;

const C = new THREE.Vector3();

export class NearMesh extends THREE.Mesh {
  /** How far the camera is from this mesh's middle (m). */
  private distanceTo(camera: THREE.Camera, geometry: THREE.BufferGeometry): number {
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    C.copy(geometry.boundingSphere!.center).applyMatrix4(this.matrixWorld);
    const e = camera.matrixWorld.elements;
    return Math.hypot(C.x - e[12]!, C.y - e[13]!, C.z - e[14]!);
  }

  /** How many vertices her far shape draws, from the first one drawn. */
  private far(): number {
    return ((this.userData.farCount as number | undefined) ?? (this.userData.solidCount as number | undefined) ?? Infinity) - this.skip();
  }

  /** Vertices that are measured and never drawn, the first in the mesh. */
  private skip(): number {
    return (this.userData.skip as number | undefined) ?? 0;
  }

  override onBeforeRender(_r: THREE.WebGLRenderer, _s: THREE.Scene, camera: THREE.Camera, geometry: THREE.BufferGeometry): void {
    // The mirror's eye is under the water: the far shape there.
    const mirror = camera.matrixWorld.elements[13]! < 0;
    const near = !mirror && this.distanceTo(camera, geometry) < ((this.userData.nearM as number | undefined) ?? NEAR_DETAIL_M);
    geometry.drawRange.start = this.skip();
    geometry.drawRange.count = near ? Infinity : this.far();
  }

  override onBeforeShadow(_r: THREE.WebGLRenderer, _o: THREE.Object3D, camera: THREE.Camera, _sc: THREE.Camera, geometry: THREE.BufferGeometry): void {
    geometry.drawRange.start = this.skip();
    geometry.drawRange.count = this.distanceTo(camera, geometry) < NEAR_SHADOW_M ? Infinity : this.far();
  }
}

/**
 * Every mesh under `root` that has drawing-only detail after its solid part becomes a NearMesh (in place: same
 * geometry, material, name, transform and userData), drawn whole within `nearM`. Returns `root`.
 */
export function nearOnly<T extends THREE.Object3D>(root: T, nearM = NEAR_DETAIL_M): T {
  const swap: THREE.Mesh[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m instanceof NearMesh) && !(m as THREE.InstancedMesh).isInstancedMesh && typeof m.userData.solidCount === 'number') swap.push(m);
  });
  for (const m of swap) {
    const n = new NearMesh(m.geometry, m.material);
    n.name = m.name;
    n.position.copy(m.position);
    n.quaternion.copy(m.quaternion);
    n.scale.copy(m.scale);
    n.castShadow = m.castShadow;
    n.receiveShadow = m.receiveShadow;
    n.renderOrder = m.renderOrder;
    n.frustumCulled = m.frustumCulled;
    n.visible = m.visible;
    n.layers.mask = m.layers.mask;
    n.userData = { ...m.userData, nearM };
    for (const c of [...m.children]) n.add(c);
    const parent = m.parent;
    if (parent) {
      const i = parent.children.indexOf(m);
      parent.children[i] = n;
      n.parent = parent;
      m.parent = null;
    } else if ((root as THREE.Object3D) === m) throw new Error('nearOnly: the root itself is a mesh');
  }
  return root;
}

/**
 * Close a Mesher-style geometry's solid part: everything added after this many vertices is drawing only. For a
 * mesh built from one list of parts with the solid ones first (m5props.ts).
 */
export function markSolid(mesh: THREE.Mesh, solidVertices: number): THREE.Mesh {
  const n = mesh.geometry.getAttribute('position').count;
  if (solidVertices < n) mesh.userData.solidCount = solidVertices;
  return mesh;
}
