/**
 * (loadtime) Getting the graphics side ready while the page is busy with something else.
 *
 * A material costs its renderer twice before it is first seen: its program is compiled and linked, and then, at the
 * first draw with it, the pipeline is built for the state it is drawn in. On a software renderer the second is by far
 * the dearer (some ten seconds for the title's fifty materials, where linking them took a tenth of one), and it is
 * done in the browser's graphics process, which had nothing to do for the eleven seconds the page spent raising the
 * town, and then kept the page waiting while it did it all.
 *
 * So each material is drawn once, on a single triangle, as soon as it exists: `stand` makes the triangle, a stand-in
 * with the object's own material and the same layout of attributes, which is all that program and pipeline depend on.
 * The page asks and goes on building; nothing is read back.
 */
import * as THREE from 'three';

export type Drawn = THREE.Mesh | THREE.Points | THREE.Line | THREE.Sprite;

const layoutOf = (g: THREE.BufferGeometry): string =>
  Object.entries(g.attributes)
    .map(([name, a]) => `${name}:${a.itemSize}${a.normalized ? 'n' : ''}${(a as THREE.BufferAttribute).array?.constructor.name ?? 'i'}${(a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute ? '*' : ''}`)
    .join() + (g.index ? '#' : '');

/** What decides an object's program and pipeline: two objects with one key need warming once. */
export function warmKey(o: THREE.Object3D): string {
  const m = o as THREE.Mesh;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  const kind = (o as THREE.InstancedMesh).isInstancedMesh ? `i${(o as THREE.InstancedMesh).instanceColor ? 'c' : ''}` : (o as THREE.BatchedMesh).isBatchedMesh ? 'b' : o.type;
  return `${mats.map((x) => x.uuid).join()}|${kind}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}|${m.geometry ? layoutOf(m.geometry) : ''}`;
}

/** The first `n` of an attribute's elements (fewer are repeated), as a buffer of its own. */
function firstOf(a: THREE.BufferAttribute, n: number): THREE.BufferAttribute {
  const array = new (a.array.constructor as new (n: number) => THREE.TypedArray)(n * a.itemSize);
  array.set(a.array.subarray(0, Math.min(array.length, a.array.length)));
  const per = a as THREE.InstancedBufferAttribute;
  return per.isInstancedBufferAttribute ? new THREE.InstancedBufferAttribute(array, a.itemSize, a.normalized, per.meshPerAttribute) : new THREE.BufferAttribute(array, a.itemSize, a.normalized);
}

/** The object's stand-in, or undefined for what has none to give (interleaved attributes, skins, morphs). */
export function stand(o: THREE.Object3D): Drawn | undefined {
  const src = o as THREE.Mesh;
  const g0 = src.geometry as THREE.BufferGeometry | undefined;
  if (!g0?.attributes.position || (o as THREE.SkinnedMesh).isSkinnedMesh || Object.keys(g0.morphAttributes).length || Array.isArray(src.material)) return undefined;
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g0.attributes)) {
    if ((a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return undefined;
    g.setAttribute(name, firstOf(a as THREE.BufferAttribute, (a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute ? 1 : 3));
  }
  if (g0.index) g.setIndex([0, 1, 2]);
  let s: Drawn;
  if ((o as THREE.InstancedMesh).isInstancedMesh) {
    const im = new THREE.InstancedMesh(g, src.material, 1);
    im.setMatrixAt(0, new THREE.Matrix4());
    const colour = (o as THREE.InstancedMesh).instanceColor;
    if (colour) im.instanceColor = firstOf(colour, 1) as THREE.InstancedBufferAttribute;
    s = im;
  } else if ((o as THREE.BatchedMesh).isBatchedMesh) {
    const bm = new THREE.BatchedMesh(1, 3, g.index ? 3 : 0, src.material as THREE.Material);
    bm.addInstance(bm.addGeometry(g));
    if ((o as unknown as { _colorsTexture: unknown })._colorsTexture) bm.setColorAt(0, new THREE.Color());
    bm.perObjectFrustumCulled = false;
    bm.sortObjects = false;
    s = bm;
  } else if ((o as THREE.Points).isPoints) s = new THREE.Points(g, src.material);
  else if ((o as THREE.LineSegments).isLineSegments) s = new THREE.LineSegments(g, src.material);
  else if ((o as THREE.Line).isLine) s = new THREE.Line(g, src.material);
  else if ((o as THREE.Mesh).isMesh) s = new THREE.Mesh(g, src.material);
  else return undefined;
  s.castShadow = o.castShadow;
  s.receiveShadow = o.receiveShadow;
  s.customDepthMaterial = o.customDepthMaterial;
  s.frustumCulled = false;
  return s;
}

/** Let a stand-in's buffers go (its material is the object's own, and stays). */
export function dismiss(s: Drawn): void {
  s.geometry.dispose();
  if ((s as THREE.InstancedMesh).isInstancedMesh || (s as THREE.BatchedMesh).isBatchedMesh) (s as THREE.InstancedMesh).dispose();
}

/** What a software renderer takes over one material's program and pipeline (ms, measured on four shared cores: 250 to 450). */
export const WARM_EACH_MS = 900;

/**
 * A picture of a few pixels that three.js and the graphics side both take for the screen: the same programs (tone
 * mapped and in the screen's colours: three.js does so for a target it takes for a headset's) and the same formats and
 * samples, which the pipelines are made for.
 */
export function likeScreen(r: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const gl = r.getContext();
  const t = new THREE.WebGLRenderTarget(4, 4, { samples: gl.getContextAttributes()?.antialias ? (gl.getParameter(gl.SAMPLES) as number) : 0, stencilBuffer: true, colorSpace: r.outputColorSpace as THREE.ColorSpace, internalFormat: 'RGBA8' as THREE.PixelFormatGPU });
  (t as THREE.WebGLRenderTarget & { isXRRenderTarget: boolean }).isXRRenderTarget = true;
  return t;
}
