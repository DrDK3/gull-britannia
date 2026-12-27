/**
 * People close to (agent portrait; src/render/closeDetail.ts): one rule for the street and the cast, no attribute more, and in
 * Ultra's occlusion the people as they stand, not as they were built (src/render/occlusion.ts).
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LOOKS as CAST, figureGeometry } from '../../src/gull/view/figures';
import { castMaterial } from '../../src/gull/view/rig';
import { CLOTH } from '../../src/render/closeDetail';
import { normalsOf } from '../../src/render/occlusion';
import { LOOKS, dissolveBesideCamera, peopleMaterial, peopleMesh, personPartsGeometry } from '../../src/render/people';

/** A material's shaders as it hands them to three.js. */
function built(m: THREE.Material, from: { vertexShader: string; fragmentShader: string }): { vertexShader: string; fragmentShader: string } {
  const s = { uniforms: {}, vertexShader: from.vertexShader, fragmentShader: from.fragmentShader };
  m.onBeforeCompile(s as unknown as THREE.WebGLProgramParametersWithUniforms, undefined as unknown as THREE.WebGLRenderer);
  return s;
}

describe('people close to', () => {
  it('draw their cloth, their shine and their folds by the one rule, near to; far off nothing is added', () => {
    for (const m of [...LOOKS.map((_, i) => peopleMaterial(i)), castMaterial()]) {
      const f = built(m, THREE.ShaderLib.standard!).fragmentShader;
      for (const line of ['vec3 pdWeave(', 'roughnessFactor = pdRough;', 'normal = pdTilt(normal, vec2(dFdx(pdRise), dFdy(pdRise)));']) expect(f.split(line).length, line).toBe(2);
    }
    const far = built(peopleMaterial(0, true), THREE.ShaderLib.standard!).fragmentShader;
    expect(far).not.toContain('roughnessFactor = pdRough;');
    expect(far).not.toContain('normal = pdTilt(normal, vec2(dFdx(pdRise), dFdy(pdRise)));');
  });

  it('take no attribute more: fifteen of the sixteen, as before', () => {
    const names = Object.keys(peopleMesh(1, 0, 'x', personPartsGeometry(0, 0, true)).geometry.attributes);
    // (With the instance's matrix, four, and its colour.)
    expect(names.length + 4 + 1).toBeLessThanOrEqual(15);
  });

  it('know what each part of the cast is, and of what cloth', () => {
    const cloths = Object.values(CLOTH) as number[];
    const seen = new Set<number>();
    for (const look of Object.values(CAST)) {
      const g = figureGeometry(look);
      for (const v of g.cloth!) {
        const what = Math.floor(v + 0.05);
        const sort = Math.round((v - what) * 10);
        expect(what).toBeLessThanOrEqual(4);
        expect(sort).toBeGreaterThanOrEqual(0);
        if (what === 1 || what === 2) {
          expect(cloths).toContain(sort);
          seen.add(sort);
        }
      }
    }
    expect([...seen].sort()).toEqual(cloths);
  });

  it('stand in the occlusion as they stand in the picture, and are gone from it beside the camera', () => {
    for (const m of [...LOOKS.map((_, i) => peopleMaterial(i)), peopleMaterial(0, true)]) {
      const s = built(normalsOf(m)!, THREE.ShaderLib.normal!);
      expect(s.vertexShader).toContain('personPose(posedPos, objectNormal);');
      expect(s.vertexShader).toContain('vec3 transformed = posedPos;');
      expect(s.vertexShader).toContain('vBeside = -mvPosition.xyz;');
      expect(s.fragmentShader).toContain('discard;');
    }
    const held = normalsOf(dissolveBesideCamera(new THREE.MeshStandardMaterial()))!;
    expect(built(held, THREE.ShaderLib.normal!).fragmentShader).toContain('discard;');
    expect(normalsOf(new THREE.MeshStandardMaterial())).toBeUndefined();
  });
});
