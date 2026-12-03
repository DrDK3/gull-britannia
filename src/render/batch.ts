import * as THREE from 'three';

/**
 * Gull Britannia (agent budget): many small objects built from the same few materials (the Boatfloat's ninety small
 * boats, each one or two meshes) drawn as one BatchedMesh per material: one draw call each instead of one per mesh,
 * with each object still placed (and culled against the view) on its own. The geometry and materials are the same
 * ones, so the picture is the same.
 */
export class Batches {
  readonly group = new THREE.Group();
  /** Per object: [batch, instance id, the mesh's matrix within its object]. */
  private readonly slots: [THREE.BatchedMesh, number, THREE.Matrix4][][] = [];
  private readonly m = new THREE.Matrix4();

  /**
   * `items` are object roots (not added to the scene): their meshes, with their transforms relative to the root,
   * are drawn where `place` puts each root. Meshes on the same material share a batch. Flags are taken from the first
   * mesh on each material (`castShadow`, `receiveShadow`).
   */
  constructor(items: readonly THREE.Object3D[], name: string) {
    this.group.name = name;
    const byMat = new Map<THREE.Material, { geo: THREE.BufferGeometry; item: number; local: THREE.Matrix4; mesh: THREE.Mesh }[]>();
    items.forEach((root, item) => {
      root.updateMatrixWorld(true);
      const inv = root.matrixWorld.clone().invert();
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || Array.isArray(mesh.material)) return;
        const local = inv.clone().multiply(mesh.matrixWorld);
        let list = byMat.get(mesh.material);
        if (!list) byMat.set(mesh.material, (list = []));
        list.push({ geo: mesh.geometry, item, local, mesh });
      });
      this.slots[item] = [];
    });
    for (const [mat, list] of byMat) {
      // A batch's geometries must agree: all indexed or none, the same attributes.
      const indexed = list.every((x) => x.geo.index);
      const names = Object.keys(list[0]!.geo.attributes).filter((n) => list.every((x) => x.geo.getAttribute(n)));
      const geos = list.map((x) => {
        let g = indexed ? x.geo : x.geo.index ? x.geo.toNonIndexed() : x.geo;
        if (Object.keys(g.attributes).some((n) => !names.includes(n))) {
          g = g.clone();
          for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n);
        }
        return g;
      });
      const verts = geos.reduce((s, g) => s + g.getAttribute('position').count, 0);
      const idx = indexed ? geos.reduce((s, g) => s + g.index!.count, 0) : 0;
      const batch = new THREE.BatchedMesh(list.length, verts, idx, mat);
      batch.name = name;
      batch.castShadow = list[0]!.mesh.castShadow;
      batch.receiveShadow = list[0]!.mesh.receiveShadow;
      batch.sortObjects = false;
      geos.forEach((g, k) => {
        const id = batch.addInstance(batch.addGeometry(g));
        this.slots[list[k]!.item]!.push([batch, id, list[k]!.local]);
      });
      this.group.add(batch);
    }
  }

  private moved = false;

  /** Place object `i` (its root's matrix, relative to this group). Call `finish` after placing. */
  place(i: number, matrix: THREE.Matrix4): void {
    for (const [batch, id, local] of this.slots[i] ?? []) batch.setMatrixAt(id, this.m.multiplyMatrices(matrix, local));
    this.moved = true;
  }

  /** After placing: the batches' bounds (for culling) follow the objects. */
  finish(): void {
    if (!this.moved) return;
    this.moved = false;
    for (const b of this.group.children as THREE.BatchedMesh[]) b.computeBoundingSphere();
  }
}
