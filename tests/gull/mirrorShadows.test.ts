import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MIRROR_COPY_FRAGMENT, MIRROR_MAX, PlanarReflection, mirrorTexel } from '../../src/render/reflection';
import { SunLight } from '../../src/render/sunlight';

// E-30: the water's mirror is drawn before the view and leaves the shadow maps alone. On the first frame there is no
// shadow map yet, and the browser refused every draw of that mirror (255 warnings on the Balanced and Ultra presets,
// which no browser suite loads from the start). The mirror draws the maps itself on that one frame.

/**
 * What the mirror asks of a renderer. `seen` is what the shadow maps were set to while the scene was drawn; `draws`
 * is every draw: what was drawn, into what, and the shadow maps' setting then.
 */
function fakeRenderer() {
  const draws: { what: THREE.Object3D; into: THREE.WebGLRenderTarget | null; shadows: boolean }[] = [];
  const seen: boolean[] = [];
  let into: THREE.WebGLRenderTarget | null = null;
  const renderer = {
    shadowMap: { autoUpdate: true },
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(640, 360),
    getRenderTarget: () => into,
    setRenderTarget: (t: THREE.WebGLRenderTarget | null) => void (into = t),
    getClearColor: (c: THREE.Color) => c,
    getClearAlpha: () => 1,
    setClearColor: () => undefined,
    clear: () => undefined,
    render: (what: THREE.Object3D) => {
      draws.push({ what, into, shadows: renderer.shadowMap.autoUpdate });
      if ((what as THREE.Scene).isScene) seen.push(renderer.shadowMap.autoUpdate);
    },
  };
  return { renderer: renderer as unknown as THREE.WebGLRenderer, seen, draws, shadowMap: renderer.shadowMap, target: () => into };
}

function view() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.3, 4000);
  camera.position.set(0, 12, 0);
  camera.lookAt(0, 0, -100);
  camera.updateMatrixWorld();
  return { scene, camera };
}

describe('the water’s mirror and the shadow maps (E-30)', () => {
  it('the sun says no shadow map is drawn until each casting light has one', () => {
    const { scene, camera } = view();
    const sun = new SunLight(scene, camera, 'low');
    const lights = scene.children.filter((o): o is THREE.DirectionalLight => (o as THREE.DirectionalLight).isDirectionalLight === true);
    expect(lights.length).toBe(1);
    const light = lights[0]!;
    sun.set(new THREE.Vector3(0.4, 0.7, 0.3), 2.2, new THREE.Color(0xfff3e0));
    expect(light.castShadow).toBe(true);
    expect(light.shadow.map).toBeNull();
    expect(sun.shadowsDrawn).toBe(false);
    // The renderer makes the map when it first draws the shadows.
    light.shadow.map = new THREE.WebGLRenderTarget(4, 4);
    expect(sun.shadowsDrawn).toBe(true);
    light.shadow.map.dispose();
    light.shadow.map = null;
    // After dark the sun casts nothing, and no material samples a shadow map: nothing to wait for.
    sun.set(new THREE.Vector3(0.4, 0.1, 0.3), 0.1, new THREE.Color(0x8090b0));
    expect(light.castShadow).toBe(false);
    expect(sun.shadowsDrawn).toBe(true);
  });

  it('the mirror leaves the shadow maps alone once they are drawn, and draws them itself when none is', () => {
    const { scene, camera } = view();
    const mirror = new PlanarReflection();
    mirror.quality = 'low';
    const fog = new THREE.Color(0x99aabb);

    const a = fakeRenderer();
    expect(mirror.render(a.renderer, scene, camera, [], fog, true)).toBe(true);
    expect(a.seen).toEqual([false]);
    expect(a.shadowMap.autoUpdate).toBe(true);

    const b = fakeRenderer();
    expect(mirror.render(b.renderer, scene, camera, [], fog, false)).toBe(true);
    expect(b.seen).toEqual([true]);
    expect(b.shadowMap.autoUpdate).toBe(true);

    // A renderer whose shadows are held still by someone else stays held.
    const c = fakeRenderer();
    c.shadowMap.autoUpdate = false;
    expect(mirror.render(c.renderer, scene, camera, [], fog, false)).toBe(true);
    expect(c.seen).toEqual([false]);
    expect(c.shadowMap.autoUpdate).toBe(false);

    // The argument left out is the old behaviour.
    const d = fakeRenderer();
    expect(mirror.render(d.renderer, scene, camera, [], fog)).toBe(true);
    expect(d.seen).toEqual([false]);
    mirror.dispose();
  });
});

// E-29: for one frame in a hundred or so a block of the far river went black. The water blurs the mirror through
// the picture's smaller copies, and one texel too bright for a half float (the sun's glint off something wet, seen at
// a glance) is infinity in every copy over it. The scene is drawn into one picture and copied into the one the water
// reads, every texel held to a ceiling and to a number.
describe('the picture the water reads (E-29)', () => {
  it('a texel is a number from nothing to the ceiling', () => {
    expect(mirrorTexel(0.4)).toBe(0.4);
    expect(mirrorTexel(MIRROR_MAX)).toBe(MIRROR_MAX);
    expect(mirrorTexel(70000)).toBe(MIRROR_MAX);
    expect(mirrorTexel(Infinity)).toBe(MIRROR_MAX);
    expect(mirrorTexel(NaN)).toBe(0);
    expect(mirrorTexel(-3)).toBe(0);
    expect(mirrorTexel(-Infinity)).toBe(0);
    // White on the screen is about 1 before the tone curve: the ceiling is well over it, and a lone glint spread over
    // the largest copy's texel (32 × 32 of the picture) adds nothing that shows.
    expect(MIRROR_MAX).toBeGreaterThanOrEqual(4);
    expect(MIRROR_MAX / 1024).toBeLessThan(0.01);
    expect(MIRROR_MAX / 64).toBeLessThanOrEqual(0.125);
    // The shader has the same ceiling and both tests for what is not a number.
    expect(MIRROR_COPY_FRAGMENT).toContain(`min( x, ${MIRROR_MAX.toFixed(1)} )`);
    expect(MIRROR_COPY_FRAGMENT).toContain('isnan( x )');
    expect(MIRROR_COPY_FRAGMENT).toContain('! ( x >= 0.0 )');
  });

  it('the scene is drawn into one picture and copied into the one with the smaller copies', () => {
    const { scene, camera } = view();
    const mirror = new PlanarReflection();
    mirror.quality = 'high';
    const r = fakeRenderer();
    expect(mirror.render(r.renderer, scene, camera, [], new THREE.Color(0x99aabb), true)).toBe(true);
    expect(r.draws.length).toBe(2);
    // The scene, into a picture with no smaller copies (they would carry a bad texel up).
    expect(r.draws[0]!.what).toBe(scene);
    expect(r.draws[0]!.into).toBe(mirror.target);
    expect(mirror.target.texture.generateMipmaps).toBe(false);
    // The copy: one triangle through the cleaning shader, into the picture the water is given, never touching the shadow maps.
    const copy = r.draws[1]!.what as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    expect(copy.isMesh).toBe(true);
    expect(copy.material.fragmentShader).toBe(MIRROR_COPY_FRAGMENT);
    expect(copy.material.uniforms.tScene!.value).toBe(mirror.target.texture);
    expect(copy.material.uniforms.uTexel!.value.x).toBeCloseTo(1 / 320, 9);
    expect(copy.material.uniforms.uTexel!.value.y).toBeCloseTo(1 / 180, 9);
    expect(copy.geometry.getAttribute('position').count).toBe(3);
    expect(r.draws[1]!.into).toBe(mirror.picture);
    expect(r.draws[1]!.shadows).toBe(false);
    expect(mirror.picture.texture.generateMipmaps).toBe(true);
    expect(mirror.picture.texture.minFilter).toBe(THREE.LinearMipmapLinearFilter);
    expect([mirror.target.width, mirror.target.height, mirror.picture.width, mirror.picture.height]).toEqual([320, 180, 320, 180]);
    // The renderer is given back as it was.
    expect(r.target()).toBeNull();
    expect(r.shadowMap.autoUpdate).toBe(true);
    // With no shadow map drawn yet the scene's draw makes them; the copy still does not.
    const first = fakeRenderer();
    expect(mirror.render(first.renderer, scene, camera, [], new THREE.Color(0x99aabb), false)).toBe(true);
    expect(first.draws.map((d) => d.shadows)).toEqual([true, false]);
    mirror.dispose();
  });
});
