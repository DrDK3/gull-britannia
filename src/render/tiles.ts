import * as THREE from 'three';

/**
 * Gull Britannia (agent budget): a mesh merged over the whole town (the roofscape's 400,000 triangles, the landmarks'
 * details, the street furniture, the 1967 layout, the quay walls…) is one object to three.js, so it is drawn whole
 * in every pass that sees any part of it: the view, each of the three shadow cascades and the water's reflection.
 * Cut into tiles (by each triangle's centre; small in the dense town, big outside it), each tile is culled on its own and only
 * the tiles a pass can see are drawn. The triangles, their order within a tile, the material and every flag are the
 * same, so the picture is the same; a pass that sees the whole town draws a few more calls.
 */

/**
 * Tiles: at most this many triangles each, unless already this small (m). Small enough for the shadow cascades and the
 * view to leave most of a town-wide mesh out, big enough to keep the calls few.
 */
export const MAX_TILE_TRIANGLES = 30000;
export const MIN_TILE_M = 150;
/** Meshes are cut if they reach further than this from their centre (m) and have more triangles than a tile holds. */
const MIN_RADIUS_M = 200;
const MIN_TRIANGLES = MAX_TILE_TRIANGLES;

/** Split `mesh` into tiles; returns the mesh itself when it is not worth it (or cannot be split safely). */
export function tileMesh(mesh: THREE.Mesh, maxTris = MAX_TILE_TRIANGLES, minSize = MIN_TILE_M): THREE.Object3D {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
  // Transparent surfaces are sorted by distance as whole objects: cutting them could change what blends over what.
  if (!pos || Array.isArray(mesh.material) || mesh.material.transparent || geo.groups.length > 1 || Object.keys(geo.morphAttributes).length) return mesh;
  for (const k of Object.keys(geo.attributes)) if ((geo.attributes[k] as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) return mesh;
  const index = geo.index;
  const tri = (index ? index.count : pos.count) / 3;
  const vert = (t: number, k: number) => (index ? index.getX(t * 3 + k) : t * 3 + k);
  // Each triangle's centre (local x and z: the scene's east and south).
  const cx = new Float32Array(tri);
  const cz = new Float32Array(tri);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let t = 0; t < tri; t++) {
    let x = 0;
    let z = 0;
    for (let k = 0; k < 3; k++) {
      const v = vert(t, k);
      x += pos.getX(v);
      z += pos.getZ(v);
    }
    cx[t] = x / 3;
    cz[t] = z / 3;
    x0 = Math.min(x0, cx[t]!);
    x1 = Math.max(x1, cx[t]!);
    z0 = Math.min(z0, cz[t]!);
    z1 = Math.max(z1, cz[t]!);
  }
  // A quadtree: a square is cut in four while it holds more than maxTris triangles and is bigger than minSize, so the
  // dense town is in small tiles and the sparse outskirts in big ones (few tiles, few calls). Order is kept.
  const buckets: number[][] = [];
  const all: number[] = [];
  for (let t = 0; t < tri; t++) all.push(t);
  const split = (list: number[], ax: number, az: number, side: number) => {
    if (list.length <= maxTris || side <= minSize) {
      if (list.length) buckets.push(list);
      return;
    }
    const h = side / 2;
    const q: number[][] = [[], [], [], []];
    for (const t of list) q[(cx[t]! >= ax + h ? 1 : 0) + (cz[t]! >= az + h ? 2 : 0)]!.push(t);
    split(q[0]!, ax, az, h);
    split(q[1]!, ax + h, az, h);
    split(q[2]!, ax, az + h, h);
    split(q[3]!, ax + h, az + h, h);
  };
  split(all, x0, z0, Math.max(x1 - x0, z1 - z0) * 1.0001 + 1e-3);
  if (buckets.length < 2) return mesh;
  const group = new THREE.Group();
  group.name = mesh.name;
  group.position.copy(mesh.position);
  group.quaternion.copy(mesh.quaternion);
  group.scale.copy(mesh.scale);
  group.visible = mesh.visible;
  group.userData = { ...mesh.userData, tiledFrom: mesh.name };
  const names = Object.keys(geo.attributes);
  for (const tris of buckets) {
    const g = new THREE.BufferGeometry();
    if (index) {
      // Keep the vertices the tile uses, in their first-use order, and an index into them.
      const remap = new Map<number, number>();
      const idx: number[] = [];
      for (const t of tris)
        for (let k = 0; k < 3; k++) {
          const v = vert(t, k);
          let j = remap.get(v);
          if (j === undefined) remap.set(v, (j = remap.size));
          idx.push(j);
        }
      const used = [...remap.keys()];
      for (const n of names) g.setAttribute(n, pick(geo.attributes[n] as THREE.BufferAttribute, used));
      g.setIndex(idx);
    } else {
      const used: number[] = [];
      for (const t of tris) used.push(t * 3, t * 3 + 1, t * 3 + 2);
      for (const n of names) g.setAttribute(n, pick(geo.attributes[n] as THREE.BufferAttribute, used));
    }
    g.computeBoundingSphere();
    g.computeBoundingBox();
    const m = new THREE.Mesh(g, mesh.material);
    m.name = mesh.name;
    m.castShadow = mesh.castShadow;
    m.receiveShadow = mesh.receiveShadow;
    m.renderOrder = mesh.renderOrder;
    m.frustumCulled = true;
    m.layers.mask = mesh.layers.mask;
    m.customDepthMaterial = mesh.customDepthMaterial;
    m.customDistanceMaterial = mesh.customDistanceMaterial;
    m.onBeforeRender = mesh.onBeforeRender;
    m.userData = mesh.userData;
    group.add(m);
  }
  return group;
}

function pick(a: THREE.BufferAttribute, used: readonly number[]): THREE.BufferAttribute {
  const s = a.itemSize;
  const Arr = a.array.constructor as new (n: number) => THREE.TypedArray;
  const out = new Arr(used.length * s);
  for (let i = 0; i < used.length; i++) for (let c = 0; c < s; c++) out[i * s + c] = a.array[used[i]! * s + c]!;
  const b = new THREE.BufferAttribute(out, s, a.normalized);
  b.name = a.name;
  return b;
}

/**
 * Cut every large merged mesh under `root` into tiles, in place (each keeps its place among its parent's children).
 * Left alone: instanced and batched meshes, skinned ones, levels of detail (already in pieces), geometry shared
 * with another mesh, and `keep` (meshes something else changes later). Returns what was cut (name → tiles).
 */
export function tileLargeMeshes(root: THREE.Object3D, keep: ReadonlySet<THREE.Object3D> = new Set()): Record<string, number> {
  const uses = new Map<THREE.BufferGeometry, number>();
  root.traverse((o) => {
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    if (g) uses.set(g, (uses.get(g) ?? 0) + 1);
  });
  const found: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => {
    if ((o as THREE.LOD).isLOD) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as unknown as THREE.BatchedMesh).isBatchedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !keep.has(m) && uses.get(m.geometry) === 1) {
      const g = m.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const tris = (g.index ? g.index.count : (g.getAttribute('position')?.count ?? 0)) / 3;
      if (g.boundingSphere && g.boundingSphere.radius * Math.max(m.scale.x, m.scale.z) > MIN_RADIUS_M && tris >= MIN_TRIANGLES) found.push(m);
    }
    for (const c of o.children) walk(c);
  };
  walk(root);
  const out: Record<string, number> = {};
  for (const m of found) {
    const parent = m.parent;
    if (!parent) continue;
    const t = tileMesh(m);
    if (t === m) continue;
    const at = parent.children.indexOf(m);
    parent.children[at] = t;
    t.parent = parent;
    m.parent = null;
    m.geometry.dispose();
    out[m.name || '(unnamed)'] = t.children.length;
  }
  return out;
}

/**
 * Gull Britannia: (proof) The order in which the opaque things are drawn where it matters what is drawn first. three.js draws
 * them nearest first by where each object's own origin lies, and the town's ground, streets, houses and sky all have theirs
 * at the scene's middle or the eye: so the sky and the ground, the dearest pixels there are, were worked out whole and then drawn over by
 * the houses, the woods and the boats. Now what stands is drawn first, then the roads, then the ground they lie on, then
 * the sky, each only where nothing hides it. The picture is the same; the water and its masks (1 and up) still come after.
 */
export const DRAW_ORDER = { roads: 0.5, ground: 0.6, sky: 0.7 } as const;
const GROUND = new Set(['terrain', 'terrain-town', 'terrain-noss']);
/** Put the roads and the ground under `root` after what stands on them. */
export function drawGroundLast(root: THREE.Object3D): void {
  const walk = (o: THREE.Object3D, order: number) => {
    const k = GROUND.has(o.name) ? DRAW_ORDER.ground : o.name === 'roads' ? DRAW_ORDER.roads : order;
    if (k && (o as THREE.Mesh).isMesh && o.renderOrder === 0) o.renderOrder = k; // (never on a group: three.js sorts by a group's before all else)
    for (const c of o.children) walk(c, k);
  };
  walk(root, 0);
}
