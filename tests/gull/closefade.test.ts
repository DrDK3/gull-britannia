/**
 * (nearlens) Who stands beside the lens or before the gull is drawn thin (src/render/closeFade.ts): the rule by its own
 * figures, that every kind of person and soft thing has it, in the occlusion pass's normals too, and that nothing pops.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FADE, FADE_GLSL, LINE, fadeSoft, fadedNormals, keepAt, nearFade, plainCloseFade, setCloseFade } from '../../src/render/closeFade';
import { normalsOf } from '../../src/render/occlusion';
import { castMaterial, rigMaterial } from '../../src/gull/view/rig';

const lens = { x: 0, y: 1, z: 0 };
const gull = { x: 0, y: 0.6, z: -4 };

const compiled = (m: THREE.Material) => {
  const s = { uniforms: {}, vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '#include <common>\n#include <clipping_planes_fragment>\n#include <color_fragment>\n#include <lights_physical_fragment>' };
  m.onBeforeCompile(s as unknown as Parameters<THREE.Material['onBeforeCompile']>[0], undefined as unknown as THREE.WebGLRenderer);
  return s;
};

describe('who stands close to the lens', () => {
  it('is whole at a distance and gone against it, and comes in with the gull', () => {
    expect(keepAt({ x: 2.4, y: 1, z: -0.5 }, lens, gull)).toBe(1);
    expect(keepAt({ x: 0.9, y: 1, z: -0.2 }, lens, gull)).toBe(0);
    expect(nearFade(6)).toEqual({ gone: 1.2, whole: 2.2 });
    // In a submarine she is a metre and a half away, and so is the man beside her: he is whole.
    const n = nearFade(1.5);
    expect(n.whole).toBeLessThan(1.5);
    expect(keepAt({ x: 0.7, y: 1, z: -1.5 }, lens, { x: 0, y: 1, z: -1.5 })).toBe(1);
  });

  it('is a ghost squarely before her, and whole beside her, behind her and at her feet', () => {
    const y = (t: number) => lens.y + (gull.y - lens.y) * t;
    expect(keepAt({ x: 0, y: y(0.7), z: -2.8 }, lens, gull)).toBeCloseTo(LINE.ghost, 3);
    expect(keepAt({ x: 1, y: y(0.7), z: -2.8 }, lens, gull)).toBe(1);
    expect(keepAt({ x: 0.2, y: 0.6, z: -3.9 }, lens, gull)).toBe(1);
    expect(keepAt({ x: 0, y: 1, z: -5 }, lens, gull)).toBe(1);
    expect(keepAt({ x: 0, y: y(0.7) - 1, z: -2.8 }, lens, gull)).toBe(1);
  });

  it('never pops: a step of two centimetres changes no more than a sixth of what is drawn', () => {
    let most = 0;
    for (let z = -4.5; z <= 0.5; z += 0.25)
      for (let y = -0.2; y <= 1.8; y += 0.4) {
        let was = keepAt({ x: -3, y, z }, lens, gull);
        for (let x = -2.98; x <= 3; x += 0.02) {
          const k = keepAt({ x, y, z }, lens, gull);
          most = Math.max(most, Math.abs(k - was));
          was = k;
        }
      }
    expect(most).toBeLessThan(0.17);
  });

  it('is the same rule for a file\'s people, in the picture and in the occlusion pass', () => {
    const cast = compiled(castMaterial());
    expect(cast.fragmentShader).toContain('closeFade(vViewPosition)');
    expect(cast.uniforms).toMatchObject(FADE);
    expect(normalsOf(castMaterial())).toBe(fadedNormals());
    expect(compiled(fadedNormals()).fragmentShader).toContain(FADE_GLSL.trim().slice(0, 40));
    // The gull is of the rig's own material, and never thins.
    expect(compiled(rigMaterial()).fragmentShader).not.toContain('discard');
  });

  it('is only on while the chase camera follows her', () => {
    setCloseFade(new THREE.Vector3(1, 2, 3), new THREE.Vector3(1, 2, -3));
    expect(FADE.uFadeLens.value.w).toBe(1);
    plainCloseFade(true);
    expect(FADE.uFadeLens.value.w).toBe(0);
    expect(FADE.uFadeNear.value.y).toBeLessThan(1);
    plainCloseFade();
    expect(FADE.uFadeNear.value.toArray()).toEqual([1.2, 2.2]);
  });

  it('takes a flag out of a room\'s one mesh and leaves the walls', () => {
    const g = new THREE.BoxGeometry(4, 4, 4).toNonIndexed();
    const flag = new THREE.BoxGeometry(0.5, 0.5, 0.02).toNonIndexed();
    const all = new Float32Array([...g.getAttribute('position').array, ...flag.getAttribute('position').array]);
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(all, 3));
    const wall = new THREE.MeshStandardMaterial({ emissiveIntensity: 0.2 });
    const mesh = new THREE.Mesh(geo, wall);
    const soft = fadeSoft(mesh, [[-0.3, 0.3, -0.3, 0.3, -0.1, 0.1]])!;
    expect(mesh.geometry.index!.count).toBe(36);
    expect(soft.geometry.index!.count).toBe(36);
    expect(mesh.material).toBe(wall);
    expect(compiled(soft.material as THREE.Material).fragmentShader).toContain('closeFade');
    wall.emissiveIntensity = 0.7;
    soft.onBeforeRender(...([] as unknown as Parameters<THREE.Mesh['onBeforeRender']>));
    expect((soft.material as THREE.MeshStandardMaterial).emissiveIntensity).toBe(0.7);
    expect(fadeSoft(mesh, [[9, 10, 9, 10, 9, 10]])).toBeUndefined();
  });
});
