import * as THREE from 'three';

/**
 * Gull Britannia (agent budget): casters are drawn into a shadow map only where their shadow can land on something
 * seen. three.js culls a caster against the shadow camera's box alone, and a cascade's box is a square, in the
 * sun's view, round the whole slice of the view it serves, reaching 400 m back towards the sun: most of what is in
 * it (behind the camera, off to the sides of the slice) casts where nobody looks. Here each caster's bounding sphere
 * is swept along the sunlight down to below the lowest ground (the volume its shadow can fall in), and drawn into a
 * map only if that volume reaches the part of the view the map is read in: between the cascade's near and far
 * depths (with the fade between cascades) and inside the view's sides. When the water mirrors the town, the mirrored
 * view's receivers count too. The test only removes casters whose shadow provably falls outside what is drawn, so the
 * picture is the same; it is generous (a sphere for the shape, a few degrees' slack on the sides) for the same
 * reason. The vehicles (one BatchedMesh) are culled one by one the same way. Visual only: the collision bake draws
 * without shadows (src/gull/view/heightCapture.ts).
 */

/** Lowest receiver (scene y, metres below the water's surface) a shadow is followed down to. */
const FLOOR_Y = -40;
/** Slack on the view's sides (as a share of depth, about 3.4°) and round each sphere (m). */
const SIDE_SLACK = 0.06;
const PAD_M = 1.5;

interface Slice {
  /** Which cascade (0 nearest; 0 for a single map). */
  index: number;
  /** View depth (m) the map is read between (Infinity for the last cascade). */
  near: number;
  far: number;
}

const slices = new WeakMap<THREE.Frustum, Slice>();
/** Objects that cast only into some cascades (bit i: cascade i), and whether they are drawn in the view at all. */
const only = new WeakMap<THREE.Object3D, { cascades: number; shadowOnly: boolean; whole?: boolean }>();
const byCamera = new WeakMap<THREE.Camera, Slice>();
const planes = [new THREE.Plane(), new THREE.Plane(), new THREE.Plane(), new THREE.Plane()];
const camPos = new THREE.Vector3();
const forward = new THREE.Vector3();
const light = new THREE.Vector3(0, -1, 0);
let mirrored = false;
let enabled = true;
let ready = false;

const sphere = new THREE.Sphere();
const viewFrustum = new THREE.Frustum();
const pv = new THREE.Matrix4();
const im4 = new THREE.Matrix4();

/** Whether the capsule a→b of radius r reaches the view between the slice's depths. */
function seen(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, s: Slice): boolean {
  const fx = forward.x, fy = forward.y, fz = forward.z;
  const dA = fx * (ax - camPos.x) + fy * (ay - camPos.y) + fz * (az - camPos.z);
  const dB = fx * (bx - camPos.x) + fy * (by - camPos.y) + fz * (bz - camPos.z);
  if (dA < s.near - r && dB < s.near - r) return false;
  if (dA > s.far + r && dB > s.far + r) return false;
  const slack = r + SIDE_SLACK * Math.max(0, dA, dB);
  for (const p of planes) {
    const n = p.normal;
    if (n.x * ax + n.y * ay + n.z * az + p.constant < -slack && n.x * bx + n.y * by + n.z * bz + p.constant < -slack) return false;
  }
  return true;
}

/** Whether a sphere (world, scene metres) casts where the slice's part of the view can see. */
function sphereReaches(c: THREE.Vector3, radius: number, s: Slice): boolean {
  const r = radius * 1.1 + PAD_M;
  // Down the sunlight until the sphere's top is below the floor.
  const len = Math.max(0, (c.y + r - FLOOR_Y) / -light.y);
  const bx = c.x + light.x * len, by = c.y + light.y * len, bz = c.z + light.z * len;
  if (seen(c.x, c.y, c.z, bx, by, bz, r, s)) return true;
  // In the water's mirror: the same view of the town reflected in y = 0.
  return mirrored && seen(c.x, -c.y, c.z, bx, -by, bz, r, s);
}

function reaches(o: THREE.Object3D, s: Slice): boolean {
  const im = o as THREE.InstancedMesh;
  let bs: THREE.Sphere | null | undefined;
  if (im.isInstancedMesh || (o as THREE.BatchedMesh).isBatchedMesh) {
    if (!im.boundingSphere) im.computeBoundingSphere();
    bs = im.boundingSphere;
  } else {
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    if (g && !g.boundingSphere) g.computeBoundingSphere();
    bs = g?.boundingSphere;
  }
  if (!bs) return true;
  sphere.copy(bs).applyMatrix4(o.matrixWorld);
  return sphereReaches(sphere.center, sphere.radius, s);
}

const tileBox = new THREE.Box3();

/**
 * (the lead) A tile of a town-wide mesh (tiles.ts) is flat and wide: 150 to 400 m across and a few storeys high.
 * three.js culls it by its sphere, which stands as far above and below the tile as the tile is wide, so a tile across
 * the river was drawn into the town's shadow map (Kingswear's new roofs took the lower preset over its cap that way)
 * and a tile beside the view was drawn in it. Its box is the triangles' own, so a tile whose box is outside a pass's
 * frustum has nothing in that pass: the picture is the same. Tiles only: their vertices are not moved by a shader.
 */
export function tileInFrustum(o: THREE.Object3D, f: THREE.Frustum): boolean {
  if ((o.parent?.userData as { tiledFrom?: string } | undefined)?.tiledFrom === undefined) return true;
  const bb = ((o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined)?.boundingBox;
  if (!bb) return true;
  tileBox.copy(bb).applyMatrix4(o.matrixWorld).expandByScalar(PAD_M);
  return f.intersectsBox(tileBox);
}

type Culls = { intersectsFrustum(f: THREE.Frustum): boolean };

function patch(proto: Culls): void {
  const base = proto.intersectsFrustum;
  proto.intersectsFrustum = function (this: THREE.Object3D, f: THREE.Frustum): boolean {
    const o = only.get(this);
    const s = slices.get(f);
    // (the lead) Something never culled by its bounds (castWholeOnlyInto): in every view, and whole in its maps.
    if (o?.whole) return !s || !enabled || (o.cascades & (1 << s.index)) !== 0;
    if (!base.call(this, f)) return false;
    if (enabled && !tileInFrustum(this, f)) return false;
    if (o) {
      // Turned off, or not a shadow map (the view, the reflection): drawn as before, the stand-ins not at all.
      if (!s || !enabled) return !o.shadowOnly;
      if (!(o.cascades & (1 << s.index))) return false;
    }
    if (!enabled || !ready) return true;
    return s === undefined || reaches(this, s);
  };
}

/** three.js's BatchedMesh internals read here (three 0.186.1): the draw list its own culling leaves. */
interface BatchedInternals {
  _multiDrawStarts: Int32Array;
  _multiDrawCounts: Int32Array;
  _multiDrawCount: number;
  _indirectTexture: THREE.DataTexture;
  _instanceInfo: { geometryIndex: number }[];
}

/**
 * A BatchedMesh culls each of its instances against the shadow camera's box (in onBeforeShadow); this then drops,
 * from the list it leaves, those whose shadow cannot fall in view.
 */
function patchBatched(): void {
  const proto = THREE.BatchedMesh.prototype;
  const base = proto.onBeforeShadow;
  proto.onBeforeShadow = function (this: THREE.BatchedMesh, renderer, object, camera, shadowCamera, geometry, depthMaterial, group) {
    base.call(this, renderer, object, camera, shadowCamera, geometry, depthMaterial, group);
    if (!enabled || !ready) return;
    const s = byCamera.get(shadowCamera);
    if (!s) return;
    const b = this as unknown as BatchedInternals;
    const starts = b._multiDrawStarts;
    const counts = b._multiDrawCounts;
    const ids = b._indirectTexture.image.data as unknown as Uint32Array;
    let out = 0;
    for (let k = 0; k < b._multiDrawCount; k++) {
      const i = ids[k]!;
      this.getMatrixAt(i, im4).premultiply(this.matrixWorld);
      if (this.getBoundingSphereAt(b._instanceInfo[i]!.geometryIndex, sphere) && !sphereReaches(sphere.applyMatrix4(im4).center, sphere.radius, s)) continue;
      starts[out] = starts[k]!;
      counts[out] = counts[k]!;
      ids[out] = i;
      out++;
    }
    if (out !== b._multiDrawCount) {
      b._multiDrawCount = out;
      b._indirectTexture.needsUpdate = true;
    }
  };
}

let installed = false;

function install(): void {
  if (installed) return;
  installed = true;
  patch(THREE.Mesh.prototype as unknown as Culls);
  patch(THREE.Line.prototype as unknown as Culls);
  patch(THREE.Points.prototype as unknown as Culls);
  patchBatched();
}

/**
 * Before the frame's shadow maps are drawn: the view they serve (`camera`, matrices up to date), the direction the
 * sunlight travels (unit, downwards), and for each shadow-casting light the depths its map is read between.
 */
export function shadowCullFrame(camera: THREE.PerspectiveCamera, lightDir: THREE.Vector3, maps: { shadow: THREE.LightShadow; near: number; far: number }[], mirror: boolean): void {
  install();
  light.copy(lightDir);
  mirrored = mirror;
  camPos.setFromMatrixPosition(camera.matrixWorld);
  camera.getWorldDirection(forward);
  pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  viewFrustum.setFromProjectionMatrix(pv);
  // The first four of three.js's frustum planes are the sides (then far and near).
  for (let i = 0; i < 4; i++) planes[i]!.copy(viewFrustum.planes[i]!);
  maps.forEach((m, index) => {
    const f = m.shadow.getFrustum();
    let s = slices.get(f);
    if (!s) {
      s = { index, near: 0, far: Infinity };
      slices.set(f, s);
    }
    s.index = index;
    s.near = m.near;
    s.far = m.far;
    byCamera.set(m.shadow.camera, s);
  });
  ready = lightDir.y < -0.05;
}

/**
 * Cast `o` only into the cascades in `cascades` (bit i: cascade i; a single shadow map is cascade 0). `shadowOnly`:
 * not drawn in the view or the reflection at all, only into those maps (a coarser stand-in for a detailed mesh's
 * shadow far off). Needs `frustumCulled` (the default).
 */
export function castOnlyInto(o: THREE.Object3D, cascades: number, shadowOnly = false): void {
  install();
  only.set(o, { cascades, shadowOnly });
}

/**
 * (the lead, 16 December 2026) As `castOnlyInto`, for something that is never culled by its bounds (`frustumCulled`
 * false: a skinned batch whose models move far from where their vertices are stored). It is still drawn in every
 * view and whole in the maps named; three.js asks nothing of an object that is not culled, so it is marked culled
 * here and answered for without its bounds. The gull flock and a file's own people cast into the two nearer maps:
 * in the far one, read beyond some 400 m at a texel wider than a person, they were 127,000 triangles at File 6's
 * opening for shadows under a texel.
 */
export function castWholeOnlyInto(o: THREE.Object3D, cascades: number): void {
  install();
  o.frustumCulled = true;
  only.set(o, { cascades, shadowOnly: false, whole: true });
}

/** Off: every caster in a shadow camera's box is drawn (for comparing pictures). */
export function setShadowCull(on: boolean): void {
  enabled = on;
}
