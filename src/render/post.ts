import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OCCLUSION_LAYER, normalsOf } from './occlusion';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/**
 * Gull Britannia: (the lead, after cinema) where the occlusion ends, in metres from the eye. It is sized for what
 * meets within 2 m, and at half resolution a far tree or chimney is a pixel or two that reads as wholly shut in: the
 * pass darkened each one, and since the haze is laid in the scene's light before it, the far town on a hazy evening
 * was pale with a dark speck for every tree on it (Ultra only; Balanced has no such pass). Whole to `near`, none
 * beyond `far`.
 */
export const OCCLUSION_FADE_M = { near: 90, far: 260 };
/** The line of three.js's own shader the fade is put after: `tests/gull/finish.test.ts` holds that it is still there. */
export const OCCLUSION_LAST_LINE = 'ao = pow(ao, scale);';

/** The same shader with the occlusion faded out between the two distances (the eye looks down -z). */
export function fadedOcclusionShader(fragment: string): string {
  const fade = `ao = mix(ao, 1., smoothstep(${OCCLUSION_FADE_M.near.toFixed(1)}, ${OCCLUSION_FADE_M.far.toFixed(1)}, -viewPos.z));`;
  return fragment.replace(OCCLUSION_LAST_LINE, `${OCCLUSION_LAST_LINE}\n\t\t\t${fade}`);
}

function fadeOcclusion(material: THREE.ShaderMaterial): void {
  material.fragmentShader = fadedOcclusionShader(material.fragmentShader);
  material.needsUpdate = true;
}

/**
 * Gull Britannia: (the lead) the bloom takes no pixel that is not a number. Its blur goes down to a few pixels across the
 * whole picture and back, so one such pixel in the scene (a fault in some material: the coast's boulders had one) came out
 * as a blank screen. Read in the bloom's first step, such a pixel gives no glow and stays the one pixel it was. The line of
 * three.js's own shader the guard is put after: `tests/gull/finish.test.ts` holds that it is still there.
 */
export const BLOOM_FIRST_LINE = 'vec4 texel = texture2D( tDiffuse, vUv );';
/** Brighter than any light in the game by far: the brightest the lead read back was 36 times white (a low sun's glint on the river) and 12 at a lamp close to. */
export const BLOOM_NO_LIGHT = 1024;
/**
 * The guard. A bad pixel comes to the bloom in two shapes, by what the lead read back from the buffers on the software
 * renderer with bad numbers put into the rocks on purpose: as a number that is not one (every bit of the exponent set,
 * which is asked of the bits themselves: a first guard by `isnan` and `isinf` was not trusted to hold), and as the largest
 * number the half-float buffer holds (65,504), which read at half size between four pixels is still 16,376 or more. Both
 * give no glow. Nothing under `BLOOM_NO_LIGHT` is touched, so no picture without a fault changes.
 */
export const BLOOM_GUARD = `if ( any( equal( floatBitsToUint( texel ) & uvec4( 0x7F800000u ), uvec4( 0x7F800000u ) ) ) || max( texel.r, max( texel.g, texel.b ) ) > ${BLOOM_NO_LIGHT}.0 ) texel = vec4( 0.0 );`;

/** The bloom's first step (what is bright enough to glow) with the guard in it. */
export function guardedBloomShader(fragment: string): string {
  return fragment.replace(BLOOM_FIRST_LINE, `${BLOOM_FIRST_LINE}\n\t\t\t${BLOOM_GUARD}`);
}

/** The bloom's last line, and (proof3) the most light it may lay over anything: about a pale wall in shade. */
export const BLOOM_LAST_LINE = 'gl_FragColor = vec4( bloom, bloomAlpha );';
export const BLOOM_MOST = 0.35;
/**
 * (proof3) The glow levels off. A lamp's or the sun's face is small and its glow never comes near `BLOOM_MOST`; a low sun's
 * glitter on the river is thirty times white over a tenth of the picture, its glows add up to several times white, and the
 * gull in front of it was not there at all.
 */
export const BLOOM_LEVEL = `bloom /= 1.0 + bloomAlpha / ${BLOOM_MOST};`;
export function levelledBloomShader(fragment: string): string {
  return fragment.replace(BLOOM_LAST_LINE, `${BLOOM_LEVEL}\n\t\t\t\t\t${BLOOM_LAST_LINE}`);
}

/** The last pass's last line, and (oddments, item 17) the noise put after it. */
export const OUTPUT_LAST_LINE = 'gl_FragColor = sRGBTransferOETF( gl_FragColor );';
/**
 * Gull Britannia: (oddments, item 17) half a step of the screen's own scale either way, still, as the sky's own last line has where
 * it writes to the screen itself (src/gull/view/skyDome.ts). With finishing on the sky is written to a deep buffer and comes to
 * eight bits only here, and a plain sky came out in bands a hundred pixels wide.
 */
export const OUTPUT_NOISE = 'gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0;';
export function noisedOutputShader(fragment: string): string {
  return fragment.replace(OUTPUT_LAST_LINE, `${OUTPUT_LAST_LINE}\n\t\t\t\t${OUTPUT_NOISE}`);
}

/**
 * Finishing effects (review, 11 Nov 2026, step 2): ambient occlusion, the soft darkening where surfaces meet (under
 * eaves, between houses, round the crew in the cockpit, a hull at the water), from three.js's GTAO pass (ground-truth
 * ambient occlusion, Jimenez et al. 2016, as three.js implements it). The scene is drawn into a 4× multisampled
 * picture first, so the edge smoothing and the thin-wire coverage (materialFx.ts) are kept, then the occlusion is
 * computed at half resolution and blended in, and the last pass applies the tone mapping and colour space the
 * renderer would otherwise apply itself. It costs a second drawing of the scene (normals and depth) and two
 * full-screen passes: Ultra turns it on, Settings for the others. Visual only.
 */
export class PostPipeline {
  private readonly composer: EffectComposer;
  private readonly gtao: GTAOPass;
  private readonly size = new THREE.Vector2();
  /**
   * Gull Britannia: (cinema) a quiet glow round what is brighter than sunlit white paint (the sun's face, its glitter on the
   * river, chrome, a lamp, a lit window at night) and nothing else. The threshold is in the picture's own light, so it
   * moves with the exposure (render); worked at half size and down, so no more of it than a lens gives.
   */
  private readonly bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.16, 0.55, 1.5);

  constructor(private readonly renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    renderer.getDrawingBufferSize(this.size);
    // Stencil: the boats mark their decks so the sea is not drawn inside the hulls (squibModel.ts, water.ts).
    const target = new THREE.WebGLRenderTarget(this.size.x, this.size.y, { type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: true, samples: 4 });
    target.texture.name = 'post-scene';
    this.composer = new EffectComposer(renderer, target);
    this.composer.addPass(new RenderPass(scene, camera));
    this.gtao = new GTAOPass(scene, camera, Math.max(1, this.size.x >> 1), Math.max(1, this.size.y >> 1));
    // Sized for buildings, boats and the crew: occlusion within about 2 m (E, for the eye).
    this.gtao.updateGtaoMaterial({ radius: 2, distanceExponent: 1.5, thickness: 2, scale: 1, samples: 12 });
    this.gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    this.gtao.blendIntensity = 0.85;
    fadeOcclusion(this.gtao.gtaoMaterial);
    // The occlusion's own drawing of the scene (normals and depth) leaves out what lies on or over the water (wake,
    // foam, spray, cloud, the ghost) and anything without normals: the stock material it uses would read a missing
    // normal as fully occluded and darken whatever is behind.
    const pass = this.gtao as unknown as { _overrideVisibility(): void; _visibilityCache: THREE.Object3D[] };
    const hideBase = pass._overrideVisibility.bind(this.gtao);
    pass._overrideVisibility = () => {
      hideBase();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !m.visible) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        if (o.userData.noAO || !m.geometry.getAttribute('normal') || mats.some((x) => x.transparent)) {
          m.visible = false;
          pass._visibilityCache.push(m);
        }
      });
    };
    // Gull Britannia: (portrait) and draws what has normals of its own (occlusion.ts) in a second drawing of only those.
    const over = this.gtao as unknown as { _renderOverride(r: THREE.WebGLRenderer, m: THREE.Material, t: THREE.WebGLRenderTarget, c: number, a: number): void };
    const renderBase = over._renderOverride.bind(this.gtao);
    const own: { mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }[] = [];
    over._renderOverride = (r, material, target, colour, alpha) => {
      own.length = 0;
      scene.traverseVisible((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && normalsOf(mesh.material)) own.push({ mesh, material: mesh.material });
      });
      for (const { mesh } of own) mesh.visible = false;
      renderBase(r, material, target, colour, alpha);
      if (!own.length) return;
      const [mask, clear, shadows] = [camera.layers.mask, r.autoClear, r.shadowMap.autoUpdate];
      for (const o of own) {
        o.mesh.visible = true;
        o.mesh.layers.enable(OCCLUSION_LAYER);
        o.mesh.material = normalsOf(o.material)!;
      }
      camera.layers.set(OCCLUSION_LAYER);
      r.autoClear = false;
      r.shadowMap.autoUpdate = false;
      const background = scene.background;
      scene.background = null;
      r.setRenderTarget(target);
      r.render(scene, camera);
      scene.background = background;
      r.shadowMap.autoUpdate = shadows;
      r.autoClear = clear;
      camera.layers.mask = mask;
      for (const o of own) {
        o.mesh.layers.disable(OCCLUSION_LAYER);
        o.mesh.material = o.material;
      }
    };
    this.composer.addPass(this.gtao);
    (this.bloom.highPassUniforms as Record<string, THREE.IUniform>).smoothWidth!.value = 0.8; // (no step at the threshold: a glint crossing it would blink)
    this.bloom.materialHighPassFilter.fragmentShader = guardedBloomShader(this.bloom.materialHighPassFilter.fragmentShader);
    this.bloom.materialHighPassFilter.needsUpdate = true;
    this.bloom.compositeMaterial.fragmentShader = levelledBloomShader(this.bloom.compositeMaterial.fragmentShader);
    this.bloom.compositeMaterial.needsUpdate = true;
    this.composer.addPass(this.bloom);
    const last = new OutputPass();
    last.material.fragmentShader = noisedOutputShader(last.material.fragmentShader);
    last.material.needsUpdate = true;
    this.composer.addPass(last);
    this.resize();
  }

  /** The drawing buffer changed (window size or pixel ratio). */
  resize(): void {
    this.renderer.getDrawingBufferSize(this.size);
    this.composer.setPixelRatio(1);
    this.composer.setSize(this.size.x, this.size.y);
    // The occlusion at half resolution: soft by nature, and a quarter of the cost.
    this.gtao.setSize(Math.max(1, this.size.x >> 1), Math.max(1, this.size.y >> 1));
  }

  render(dt: number): void {
    this.bloom.threshold = 1.5 / Math.max(0.5, this.renderer.toneMappingExposure);
    this.composer.render(dt);
  }

  dispose(): void {
    this.gtao.dispose();
    this.bloom.dispose();
    this.composer.dispose();
  }
}
