import * as THREE from 'three';

/**
 * Reflections of the shore, the boats and the sky in calm water (review, 10 Nov 2026): the scene drawn again from a
 * camera mirrored in the water's mean surface (y = 0), into a smaller picture the water's shader samples, shifted
 * by the waves' slope so the reflection wobbles and breaks up as the surface does. The water fades it out as the
 * wind roughens the surface (water.ts), and the pass is skipped altogether when nothing would show.
 *
 * The mirror camera follows the method of three.js's Reflector (examples/jsm/objects/Reflector.js): the view
 * reflected in the plane, and the projection's near plane made oblique so it lies in the water, cutting off what
 * is below it (E. Lengyel, "Oblique View Frustum Depth Projection and Clipping", Journal of Game Development 1(2),
 * 2005; docs/SOURCES.md Q1, Q2). It costs a second drawing
 * of the scene at a fraction of the screen's resolution, so the graphics presets choose it: off for Performance,
 * a third of the resolution for Balanced, half for Ultra. Visual only.
 */
export type ReflectionQuality = 'off' | 'low' | 'high';

/** Share of the drawing buffer's width and height the reflection is drawn at. */
export const REFLECTION_SCALE: Record<Exclude<ReflectionQuality, 'off'>, number> = { low: 1 / 3, high: 0.5 };

/**
 * Gull Britannia (E-29): the most light a texel of the picture the water reads may hold (linear, before the tone
 * curve, where white paint in the sun is about 1). The water blurs the mirror through the picture's smaller copies,
 * each texel the mean of four below it, so one texel the scene drew too bright is spread over a block: the sun's
 * glint off a wet or polished surface seen at a glance (a pool on the mud, a hull's wet band, chrome) is tens of
 * thousands, more than a half float holds, which is written as infinity; the mean of anything and infinity is
 * infinity, and the tone curve of infinity is not a number, which a screen shows as black. For one frame in a hundred
 * or so a block of the far river went black. So the scene is drawn into `target` and copied into `picture` with
 * every texel held to this ceiling and to a number (`mirrorTexel`); the copies are made from the picture.
 * At 8 a lone glint adds an eighth of white to a block of 64 texels and nothing that shows to one of 1,024, and
 * anything over about 4 is white on the screen already.
 */
export const MIRROR_MAX = 8;

/** The copy's rule for one channel of one texel (the shader's, for tests): a number from 0 to MIRROR_MAX. */
export function mirrorTexel(x: number): number {
  if (!(x >= 0)) return 0;
  return Math.min(x, MIRROR_MAX);
}

/** The copy: a triangle over the whole picture. */
export const MIRROR_COPY_VERTEX = /* glsl */ `
void main() {
	gl_Position = vec4( position.xy, 0.0, 1.0 );
}
`;

export const MIRROR_COPY_FRAGMENT = /* glsl */ `
uniform sampler2D tScene;
uniform vec2 uTexel;
float texelLight( float x ) {
	// Not a number, or less than none: none. (Both tests: a compiler may take one of them for always false.)
	if ( isnan( x ) || ! ( x >= 0.0 ) ) return 0.0;
	return min( x, ${MIRROR_MAX.toFixed(1)} );
}
void main() {
	vec3 c = texture2D( tScene, gl_FragCoord.xy * uTexel ).rgb;
	gl_FragColor = vec4( texelLight( c.r ), texelLight( c.g ), texelLight( c.b ), 1.0 );
}
`;

export class PlanarReflection {
  /** What the mirrored scene is drawn into. Gull Britannia (E-29): the water reads `picture`, not this. */
  readonly target: THREE.WebGLRenderTarget;
  /** Gull Britannia (E-29): the picture the water's shader reads: `target` with no texel past MIRROR_MAX, and its smaller copies. */
  readonly picture: THREE.WebGLRenderTarget;
  private readonly copy: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly copyCam = new THREE.Camera();
  /** World position on the water → the reflection picture's projective texture coordinates. */
  readonly matrix = new THREE.Matrix4();
  quality: ReflectionQuality = 'off';
  /** Drawn this frame (false when skipped): the water shows it only then. */
  drawn = false;
  private readonly cam = new THREE.PerspectiveCamera();
  private readonly normal = new THREE.Vector3(0, 1, 0);
  private readonly plane = new THREE.Plane();
  private readonly clip = new THREE.Vector4();
  private readonly q = new THREE.Vector4();
  private readonly v = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly tgt = new THREE.Vector3();
  private readonly rot = new THREE.Matrix4();
  private readonly size = new THREE.Vector2();
  private readonly clear = new THREE.Color();

  constructor() {
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: false });
    this.target.texture.name = 'water-reflection-scene';
    this.target.texture.generateMipmaps = false;
    this.target.texture.minFilter = THREE.NearestFilter;
    this.target.texture.magFilter = THREE.NearestFilter;
    this.picture = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false });
    this.picture.texture.name = 'water-reflection';
    // Gull Britannia (agent water): mipmapped, so the water can blur the reflection by its roughness (water.ts).
    this.picture.texture.generateMipmaps = true;
    this.picture.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.picture.texture.magFilter = THREE.LinearFilter;
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const material = new THREE.ShaderMaterial({
      uniforms: { tScene: { value: this.target.texture }, uTexel: { value: new THREE.Vector2(1, 1) } },
      vertexShader: MIRROR_COPY_VERTEX,
      fragmentShader: MIRROR_COPY_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.copy = new THREE.Mesh(tri, material);
    this.copy.frustumCulled = false;
  }

  /**
   * Draw the mirrored scene. `hide` are drawn only in the main view (the water itself, foam, spray, rain). Returns
   * false when nothing was drawn (off, or the camera at or below the water). `shadowsDrawn` false: the shadow maps
   * have never been drawn, and this pass draws them (Gull Britannia, E-30).
   */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, hide: readonly THREE.Object3D[], clearColour: THREE.Color, shadowsDrawn = true): boolean {
    this.drawn = false;
    if (this.quality === 'off') return false;
    const cameraPos = this.v.setFromMatrixPosition(camera.matrixWorld);
    if (cameraPos.y <= 0.05) return false;
    const scale = REFLECTION_SCALE[this.quality];
    renderer.getDrawingBufferSize(this.size);
    const w = Math.max(64, Math.round(this.size.x * scale));
    const h = Math.max(64, Math.round(this.size.y * scale));
    if (this.target.width !== w || this.target.height !== h) {
      this.target.setSize(w, h);
      this.picture.setSize(w, h);
    }

    // The camera's position and where it looks, reflected in the plane y = 0.
    const cam = this.cam;
    cam.position.set(cameraPos.x, -cameraPos.y, cameraPos.z);
    this.rot.extractRotation(camera.matrixWorld);
    this.look.set(0, 0, -1).applyMatrix4(this.rot).add(cameraPos);
    this.tgt.set(this.look.x, -this.look.y, this.look.z);
    cam.up.set(0, 1, 0).applyMatrix4(this.rot).reflect(this.normal);
    cam.lookAt(this.tgt);
    cam.near = camera.near;
    cam.far = camera.far;
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(camera.projectionMatrix);
    cam.layers.mask = camera.layers.mask;

    // World → texture: bias and scale [-1, 1] to [0, 1] after the mirror camera's projection.
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.matrix.multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);

    // The oblique near plane in the water: nothing below the surface is reflected.
    this.plane.setFromNormalAndCoplanarPoint(this.normal, this.tgt.set(0, 0, 0)).applyMatrix4(cam.matrixWorldInverse);
    this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant);
    const p = cam.projectionMatrix.elements;
    this.q.set((Math.sign(this.clip.x) + p[8]!) / p[0]!, (Math.sign(this.clip.y) + p[9]!) / p[5]!, -1, (1 + p[10]!) / p[14]!);
    this.clip.multiplyScalar(2 / this.clip.dot(this.q));
    p[2] = this.clip.x;
    p[6] = this.clip.y;
    p[10] = this.clip.z + 1;
    p[14] = this.clip.w;

    const was = hide.map((o) => o.visible);
    for (const o of hide) o.visible = false;
    const target = renderer.getRenderTarget();
    const shadows = renderer.shadowMap.autoUpdate;
    const oldClear = renderer.getClearColor(this.clear.clone());
    const oldAlpha = renderer.getClearAlpha();
    // Gull Britannia (E-30): with no shadow map drawn yet (SunLight.shadowsDrawn) this pass draws them, once.
    renderer.shadowMap.autoUpdate = shadowsDrawn ? false : shadows;
    renderer.setRenderTarget(this.target);
    // Anything the oblique frustum loses far off reads as haze, not black.
    renderer.setClearColor(clearColour, 1);
    renderer.clear(true, true, false);
    renderer.render(scene, cam);
    // Gull Britannia (E-29): the picture the water reads, every texel a number no greater than MIRROR_MAX; the
    // renderer makes its smaller copies when this draw ends.
    renderer.shadowMap.autoUpdate = false;
    this.copy.material.uniforms.uTexel!.value.set(1 / w, 1 / h);
    renderer.setRenderTarget(this.picture);
    renderer.render(this.copy, this.copyCam);
    renderer.setRenderTarget(target);
    renderer.setClearColor(oldClear, oldAlpha);
    renderer.shadowMap.autoUpdate = shadows;
    hide.forEach((o, i) => (o.visible = was[i]!));
    this.drawn = true;
    return true;
  }

  dispose(): void {
    this.target.dispose();
    this.picture.dispose();
    this.copy.geometry.dispose();
    this.copy.material.dispose();
  }
}
