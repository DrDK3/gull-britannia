import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PlanarReflection } from '../../src/render/reflection';
import { SunLight } from '../../src/render/sunlight';

// E-30: the water's mirror is drawn before the view and leaves the shadow maps alone. On the first frame there is no
// shadow map yet, and the browser refused every draw of that mirror (255 warnings on the Balanced and Ultra presets,
// which no browser suite loads from the start). The mirror draws the maps itself on that one frame.

/** What the mirror asks of a renderer, and what the shadow maps were set to while it drew. */
function fakeRenderer() {
  const seen: boolean[] = [];
  const renderer = {
    shadowMap: { autoUpdate: true },
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(640, 360),
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getClearColor: (c: THREE.Color) => c,
    getClearAlpha: () => 1,
    setClearColor: () => undefined,
    clear: () => undefined,
    render: () => void seen.push(renderer.shadowMap.autoUpdate),
  };
  return { renderer: renderer as unknown as THREE.WebGLRenderer, seen, shadowMap: renderer.shadowMap };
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
    mirror.target.dispose();
  });
});
