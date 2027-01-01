import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import * as csmShader from 'three/addons/csm/CSMShader.js';
import { shadowCullFrame } from './shadowCull';

/**
 * The sun: its direct light and shadows. On a real graphics card, cascaded shadow maps (three cascades out to
 * about 1 km) give the boat a crisp shadow and the town and woods theirs (houses on the streets, trees on the
 * hillsides). Under software rendering (CI, or a machine without a GPU) or when asked (?quality=low), one
 * shadow map follows the boat, as before. Visual only.
 *
 * Cascades replace the lighting code of every lit material (three.js's CSM), so each one must be set up before
 * it is first drawn: `prepare` walks the scene each frame and sets up any new material, keeping its own shader
 * changes (the buildings', terrain's and trees') and giving it its own program cache key.
 */

export type ShadowQuality = 'high' | 'low';

const names = new WeakMap<THREE.WebGLRenderer, string>();

/**
 * The graphics renderer's name (e.g. "ANGLE (Apple, M2)", "SwiftShader"), read once per renderer: asking the
 * graphics driver waits for all the drawing queued before it, which under software rendering takes seconds.
 */
export function rendererName(renderer: THREE.WebGLRenderer): string {
  let name = names.get(renderer);
  if (name === undefined) {
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    names.set(renderer, name);
  }
  return name;
}

/**
 * The URL's choice (?quality=high|low) if any, else the graphics settings' (`preferred`), else high unless the
 * renderer is a software one.
 */
export function shadowQuality(renderer: THREE.WebGLRenderer, preferred?: ShadowQuality): ShadowQuality {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('quality') : null;
  if (q === 'high' || q === 'low') return q;
  if (preferred) return preferred;
  return /swiftshader|llvmpipe|software|basic render/i.test(rendererName(renderer)) ? 'low' : 'high';
}

const MAX_FAR = 1100;

/** Gull Britannia (agent shine): the line three.js's chunk and the cascades' copy of it share, just before the lights. */
const BEFORE_LIGHTS = 'IncidentLight directLight;';

/**
 * Gull Britannia (agent shine): what lets a surface shine, taken from three.js's own `lights_fragment_begin`. three.js
 * 0.186 works out there `material.dfg` (how much light a surface of this roughness mirrors at this angle) and
 * `material.multiScatteringCompensation`, and multiplies every mirror of the sky and every glint of the sun by them. The
 * CSM addon puts its own older copy of the chunk in its place, without those lines: left at nothing, they took the shine
 * off all the glass, chrome, varnish and wet stone of the town on Balanced and Ultra, while Smooth, which has no cascades,
 * had it. The lines are read from three.js and not written out here, so a new three.js brings its own; if they cannot be
 * found it says so at once (tests/gull/cascadeShine.test.ts), and does not leave the town dull.
 */
export function shineLines(chunk: string): string {
  const end = chunk.indexOf(BEFORE_LIGHTS);
  const start = chunk.lastIndexOf('#ifdef STANDARD', end);
  const lines = start < 0 ? '' : chunk.slice(start, end);
  const opened = lines.match(/^\s*#if/gm)?.length ?? 0;
  const closed = lines.match(/^\s*#endif/gm)?.length ?? 0;
  if (!lines.includes('material.dfg =') || !lines.includes('material.multiScatteringCompensation =') || opened !== closed) {
    throw new Error('sunlight.ts: three.js lights_fragment_begin chunk changed');
  }
  return lines;
}

/** Gull Britannia (agent shine): the cascades' chunk with those lines in it, once (as it is, if it has its own). */
export function withShine(cascades: string, lines: string): string {
  if (cascades.includes('material.dfg =')) return cascades;
  if (cascades.split(BEFORE_LIGHTS).length !== 2) throw new Error('sunlight.ts: the CSM addon’s lights_fragment_begin chunk changed');
  return cascades.replace(BEFORE_LIGHTS, () => `${lines}${BEFORE_LIGHTS}`);
}

// (Before any CSM is made: making one puts CSMShader's chunk in ShaderChunk, where three.js's own is read from.)
// (@types/three declares CSMShader as a type only; it is the object the addon takes its chunks from.)
const { CSMShader } = csmShader as unknown as { CSMShader: { lights_fragment_begin: string } };
CSMShader.lights_fragment_begin = withShine(CSMShader.lights_fragment_begin, shineLines(THREE.ShaderChunk.lights_fragment_begin));

/**
 * Gull Britannia (cinema): the three maps' places. The addon's own ("practical") split gave the nearest map the first 185 m,
 * which is 21 cm to a texel on Balanced, and every map a bias of 0.8 m along the sunlight: a man's shadow began a stride
 * away from his shoes, and a phone box floated beside its own. The nearest map now serves the first 45 m (5 cm a texel;
 * 2.5 on Ultra), and each map's bias is of its own texel's size.
 */
export const CASCADE_ENDS_M = [45, 250, MAX_FAR] as const;
/** The bias along the sunlight (m), and the push along the surface's own normal in texels and at most (m), for each map. */
export const CASCADE_BIAS = [
  { light: 0.03, texels: 1.6, most: 0.12 },
  { light: 0.15, texels: 1.3, most: 0.35 },
  { light: 0.8, texels: 0.7, most: 0.8 },
] as const;
const LIGHT_NEAR = 1;
const LIGHT_FAR = 4000;
/** What casts from more than this (m, along the sunlight) throws a soft edge, and how wide in the nearest map's texels. */
const SOFT_FROM_M = 2.5;
const SOFT_TEXELS = 2.4;
/** (oddments) How many times the share of wide readings that see the sun at all the light may be. */
const SOFT_DEEP = 2.5;

/**
 * Gull Britannia (cinema): a shadow is sharp where the thing stands and soft where it comes from a height. Where a map's
 * radius is over 1.5 (the cascades' nearest alone) two shadows are read: that of whatever stands more than SOFT_FROM_M off
 * towards the sun, wide; and that of what is nearer than that, tight. Nine readings for five, in the first 45 m only.
 *
 * (oddments, item 21) A wall is both: near at its foot and far over SOFT_FROM_M, and where the one turned into the other the wide
 * readings that met its near part counted as sun: a thin line of light ran along inside the shade of every tall wall, which the
 * third review saw in the fort's yard. So where the answer is neither sun nor shade, the wide readings are asked again
 * for whatever stands in the way, near or far: none of them lit is deep shade, and two of five are enough for an edge.
 */
export function softHeads(chunk: string): string {
  const from = 'shadow = (';
  const at = chunk.indexOf(from);
  const end = chunk.indexOf(') * 0.2;', at);
  if (at < 0 || end < 0) throw new Error('sunlight.ts: three.js shadowmap_pars_fragment chunk changed');
  const own = chunk.slice(at, end + 8);
  const tap = (i: number, n: number, r: string, z: string) => `texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ${i}, ${n}, phi ) * ${r}, ${z} ) )`;
  return chunk.replace(own, () => `if ( shadowRadius > 1.5 ) {
					float farZ = shadowCoord.z + shadowBias * ${(SOFT_FROM_M / CASCADE_BIAS[0].light).toFixed(2)};
					float tight = texelSize.x;
					phi = 0.7; // (turned pixel by pixel, a wide edge was a stipple; at this width the map's own filter closes the gaps)
					float farLit = ( ${[0, 1, 2, 3, 4].map((i) => tap(i, 5, 'radius', 'farZ')).join(' + ')} ) * 0.2;
					float nearDark = max( ( ${[0, 1].map((i) => `${tap(i, 2, 'tight', 'farZ')} - ${tap(i, 2, 'tight', 'shadowCoord.z')}`).join(' + ')} ) * 0.5, 0.0 );
					shadow = max( farLit - nearDark, 0.0 );
					if ( shadow > 0.0 && shadow < 1.0 ) shadow = min( shadow, ( ${[0, 1, 2, 3, 4].map((i) => tap(i, 5, 'radius', 'shadowCoord.z')).join(' + ')} ) * ${(0.2 * SOFT_DEEP).toFixed(2)} );
				} else ${own}`);
}
{
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  C.shadowmap_pars_fragment = softHeads(C.shadowmap_pars_fragment!);
}

type Hook = THREE.Material['onBeforeCompile'];

export class SunLight {
  readonly quality: ShadowQuality;
  private readonly single?: THREE.DirectionalLight;
  private readonly csm?: CSM;
  private readonly done = new WeakSet<THREE.Material>();
  private readonly bases = new WeakMap<Hook, Hook>();
  /** The program key each of our hooks was made from (the material's own key before the cascades). */
  private readonly keys = new WeakMap<Hook, string>();
  /** Shared by every set-up material's shader: updated once a frame. */
  private readonly uniforms = { CSM_cascades: { value: [] as THREE.Vector2[] }, cameraNear: { value: 0.1 }, shadowFar: { value: MAX_FAR } };
  private readonly direction = new THREE.Vector3(0, 1, 0);
  // Gull Britannia: the single shadow map's half-size (m) and lead along the view.
  private shadowHalf = 10;
  private readonly ahead = new THREE.Vector3();
  /**
   * Gull Britannia (agent budget): whether the water mirrors the town (reflection.ts), so that casters seen only in the
   * mirror keep their shadows (shadowCull.ts). On unless the view says the reflections are off.
   */
  mirrored = true;
  private readonly lightDir = new THREE.Vector3();
  private readonly cullMaps: { shadow: THREE.LightShadow; near: number; far: number }[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
    quality: ShadowQuality,
    /** Shadow map size (pixels a side): 2048, or 4096 for the Ultra preset's finer shadows. */
    mapSize = 2048,
  ) {
    this.quality = quality;
    if (quality === 'high') {
      // Gull Britannia (cinema): where each map ends is the game's own (CASCADE_ENDS_M), and so is each one's bias (biasMaps).
      this.csm = new CSM({
        camera,
        parent: scene,
        cascades: CASCADE_ENDS_M.length,
        maxFar: MAX_FAR,
        mode: 'custom',
        customSplitsCallback: (_n: number, _near: number, far: number, target: number[]) => target.push(...CASCADE_ENDS_M.map((x) => Math.min(1, x / far))),
        shadowMapSize: mapSize,
        lightIntensity: 3,
        lightNear: LIGHT_NEAR,
        lightFar: LIGHT_FAR,
        lightMargin: 400,
      });
      this.csm.fade = true;
      this.csm.updateFrustums(); // (made without the fade's margin)
      this.biasMaps();
    } else {
      const sun = new THREE.DirectionalLight(0xfff3e0, 2.2);
      sun.castShadow = true;
      sun.shadow.mapSize.set(mapSize, mapSize);
      sun.shadow.normalBias = 0.02;
      const sc = sun.shadow.camera;
      sc.left = -10;
      sc.right = 10;
      sc.top = 12;
      sc.bottom = -4;
      sc.near = 1;
      sc.far = 150;
      scene.add(sun, sun.target);
      this.single = sun;
    }
  }

  /** Gull Britannia (cinema): each map's bias from the size of its texel, which goes with the view's shape. */
  private biasMaps(): void {
    this.csm!.lights.forEach((l, i) => {
      const b = CASCADE_BIAS[i]!;
      const sc = l.shadow.camera;
      const texel = (sc.right - sc.left) / l.shadow.mapSize.width;
      l.shadow.bias = -b.light / (LIGHT_FAR - LIGHT_NEAR);
      l.shadow.normalBias = Math.min(b.most, b.texels * texel);
      l.shadow.radius = i === 0 ? SOFT_TEXELS : 1;
    });
  }

  private get lights(): THREE.DirectionalLight[] {
    return this.csm ? this.csm.lights : [this.single!];
  }

  /**
   * Gull Britannia (E-30): whether every shadow map a material will sample has been drawn at least once. The water's
   * mirror is drawn before the view and leaves the shadow maps as they are (reflection.ts). On the first frame, and on
   * the frame the sun first casts, there is no map yet, and three.js 0.186 gives a sampler in an array of shadow maps
   * its empty depth texture with no compare mode set (setValueT1Array, WebGLUniforms.js; the single sampler's path
   * does set it): the browser then refuses every draw of that mirror, "Mismatch between texture format and sampler
   * type", 255 warnings and the limit on the Balanced and Ultra presets. The mirror asks this and draws the shadow
   * maps itself for that one frame.
   */
  get shadowsDrawn(): boolean {
    for (const l of this.lights) if (l.castShadow && !l.shadow.map) return false;
    return true;
  }

  /** Direction towards the sun (unit), its intensity and colour; shadows only when it is bright enough. */
  set(dir: THREE.Vector3, intensity: number, colour: THREE.Color): void {
    this.direction.copy(dir).normalize();
    if (this.csm) this.csm.lightDirection.copy(this.direction).negate();
    const casts = intensity > 0.3;
    this.lights.forEach((l, i) => {
      // Gull Britannia (agent shine): the cascades are one sun in three shadow maps, and their chunk gives each depth its
      // own cascade's light only while they cast. With no shadow it adds up every light there is, so the last of a setting
      // sun lit Balanced and Ultra three times over (and leapt up as it sank past 0.3), glints and all: then the first
      // light is the sun and the others are out.
      l.intensity = casts || i === 0 ? intensity : 0;
      l.color.copy(colour);
      l.castShadow = casts;
    });
  }

  /** Each frame, before drawing: move the shadows with the view (and the boat). */
  update(focus: THREE.Vector3): void {
    if (this.single) {
      // Gull Britannia (agent light): the one shadow map grows with the camera's height, so from a roof or a street the
      // gull and the people, lamps and walls round it are grounded, and from the air the houses below still cast
      // (10 m a side's half at the ground, up to 40 m from 85 m up), led a little ahead along the view.
      const half = Math.min(40, 10 + 0.35 * Math.max(0, this.camera.position.y));
      const sc = this.single.shadow.camera;
      if (Math.abs(half / this.shadowHalf - 1) > 0.06) {
        this.shadowHalf = half;
        sc.left = -half;
        sc.right = half;
        sc.top = half * 1.2;
        sc.bottom = -half * 0.4;
        sc.far = 150 + 6 * half;
        sc.updateProjectionMatrix();
        // Shadow acne scales with the texel: 1 cm at the smallest map, 4 cm at the largest.
        this.single.shadow.normalBias = 0.02 * (half / 10);
      }
      this.camera.getWorldDirection(this.ahead);
      this.ahead.y = 0;
      if (this.ahead.lengthSq() > 1e-6) this.ahead.normalize().multiplyScalar(half * 0.35);
      this.single.target.position.copy(focus).add(this.ahead);
      this.single.position.copy(this.single.target.position).addScaledVector(this.direction, 60 + 2 * half);
      // Gull Britannia (agent budget): only casters whose shadow can fall in the view (shadowCull.ts).
      this.camera.updateMatrixWorld();
      if (!this.cullMaps.length) this.cullMaps.push({ shadow: this.single.shadow, near: 0, far: Infinity });
      shadowCullFrame(this.camera, this.lightDir.copy(this.direction).negate(), this.cullMaps, this.mirrored);
      return;
    }
    this.camera.updateMatrixWorld();
    this.csm!.update();
    (this.csm as unknown as { _getExtendedBreaks(t: THREE.Vector2[]): void })._getExtendedBreaks(this.uniforms.CSM_cascades.value);
    this.uniforms.cameraNear.value = this.camera.near;
    this.uniforms.shadowFar.value = Math.min(this.camera.far, MAX_FAR);
    this.cullCascades();
    this.prepare(this.scene);
  }

  /**
   * Gull Britannia (agent budget): the depths each cascade's map is read between, as CSMShader reads them (the cascade's
   * breaks widened by its fade margin, 0.25 × edge² of the shadow distance either side halved; the last reads on to the
   * end), with 3% more either way, for the caster culling (shadowCull.ts).
   */
  private cullCascades(): void {
    const csm = this.csm!;
    const span = this.uniforms.shadowFar.value - this.uniforms.cameraNear.value;
    const breaks = this.uniforms.CSM_cascades.value;
    for (let i = 0; i < csm.lights.length; i++) {
      const x = breaks[i]?.x ?? 0;
      const y = breaks[i]?.y ?? 1;
      const m = (this.cullMaps[i] ??= { shadow: csm.lights[i]!.shadow, near: 0, far: Infinity });
      m.shadow = csm.lights[i]!.shadow;
      m.near = Math.max(0, (x - 0.125 * x * x) * span * 0.97);
      m.far = i === csm.lights.length - 1 ? Infinity : (y + 0.125 * y * y) * span * 1.03;
    }
    shadowCullFrame(this.camera, this.lightDir.copy(csm.lightDirection).normalize(), this.cullMaps, this.mirrored);
  }

  /** Set up any new lit material in `root` for the cascades now (the graphics check's probes, before drawing). */
  prepareNow(root: THREE.Object3D): void {
    if (this.csm) this.prepare(root);
  }

  /**
   * Whether a material has none of the simulator's own shader additions (buildings, terrain, trees, sails…), only
   * possibly the cascades' set-up: such a material can be redrawn with a simpler lighting model.
   */
  isPlain(m: THREE.Material): boolean {
    const base = this.bases.get(m.onBeforeCompile) ?? m.onBeforeCompile;
    return base === THREE.Material.prototype.onBeforeCompile;
  }

  /** The camera's projection changed (resize): re-split the cascades. */
  resize(): void {
    if (!this.csm) return;
    this.csm.updateFrustums();
    this.biasMaps();
  }

  /** Set up every lit material in the scene for the cascades (once each). */
  private prepare(root: THREE.Object3D): void {
    root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!m) return;
      if (Array.isArray(m)) m.forEach((x) => this.setup(x));
      else this.setup(m);
    });
  }

  private setup(m: THREE.Material): void {
    if (this.done.has(m)) return;
    this.done.add(m);
    if (!(m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshPhongMaterial)) return;
    // A clone of a set-up material carries our hook: start again from the original shader changes.
    const current = m.onBeforeCompile;
    const base = this.bases.get(current) ?? current;
    // The material's own key (its shader additions' keys, chained in materialFx.ts) and not only the hook's source:
    // two chained hooks have the same source text, and a shared key would give them the same program.
    const own = this.keys.get(current) ?? m.customProgramCacheKey();
    const key = `${own}|csm`;
    m.defines = { ...(m.defines ?? {}), USE_CSM: 1, CSM_CASCADES: this.csm!.cascades, CSM_FADE: '' };
    const uniforms = this.uniforms;
    const hook: Hook = function (this: THREE.Material, shader, renderer) {
      shader.uniforms.CSM_cascades = uniforms.CSM_cascades;
      shader.uniforms.cameraNear = uniforms.cameraNear;
      shader.uniforms.shadowFar = uniforms.shadowFar;
      base.call(this, shader, renderer);
    };
    this.bases.set(hook, base);
    this.keys.set(hook, own);
    m.onBeforeCompile = hook;
    m.customProgramCacheKey = () => key;
    m.needsUpdate = true;
  }
}
