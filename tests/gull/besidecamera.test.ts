/**
 * People beside the camera (the lead, December 2026): the chase camera follows a gull on foot through the people on a
 * quay and is not kept out of them, so a person within a couple of metres of it dissolves through a screen door, and
 * what they hold goes with them. Held here: the near forms have the dissolve and the far form has not; the band is
 * short of where a person is simply a person in the picture; a patched material keeps its own patch and a key of its own.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PEOPLE_GONE_M, PEOPLE_WHOLE_M, dissolveBesideCamera, peopleMaterial } from '../../src/render/people';
import { paintMaterial } from '../../src/render/period/geom';

type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];
const stub = (): Shader =>
  ({
    uniforms: {},
    vertexShader: '#include <common>\n#include <color_vertex>\n#include <beginnormal_vertex>\n#include <begin_vertex>',
    fragmentShader: '#include <common>\n#include <color_fragment>\n#include <lights_physical_fragment>',
  }) as unknown as Shader;
const compiled = (m: THREE.Material): Shader => {
  const s = stub();
  m.onBeforeCompile(s, undefined as unknown as THREE.WebGLRenderer);
  return s;
};

describe('people beside the camera', () => {
  it('dissolves the near forms and leaves the far form alone', () => {
    for (let look = 0; look < 3; look++) {
      const f = compiled(peopleMaterial(look)).fragmentShader;
      expect(f).toContain('discard');
      expect(f).toContain('closeFade(vViewPosition)');
      // After the colour is set and before the lighting: nothing is lit that will not be drawn.
      expect(f.indexOf('closeFade(vViewPosition)')).toBeGreaterThan(f.indexOf('#include <color_fragment>'));
      expect(f.indexOf('closeFade(vViewPosition)')).toBeLessThan(f.indexOf('#include <lights_physical_fragment>'));
    }
    expect(compiled(peopleMaterial(0, true)).fragmentShader).not.toContain('discard');
    expect(peopleMaterial(0).customProgramCacheKey()).not.toBe(peopleMaterial(0, true).customProgramCacheKey());
  });

  it('begins short of where a person is simply in the picture, and is gone before a jacket fills it', () => {
    // At 2.2 m a standing person is about half the picture's height: whole. At 1.2 m, more than its height: gone.
    expect(PEOPLE_WHOLE_M).toBeLessThanOrEqual(2.5);
    expect(PEOPLE_WHOLE_M).toBeGreaterThanOrEqual(1.8);
    expect(PEOPLE_GONE_M).toBeGreaterThanOrEqual(1);
    expect(PEOPLE_WHOLE_M - PEOPLE_GONE_M).toBeGreaterThanOrEqual(0.8);
  });

  it('gives what people hold the same dissolve, keeping the material\'s own patch and a program key of its own', () => {
    const plain = paintMaterial();
    const things = dissolveBesideCamera(paintMaterial());
    const s = compiled(things);
    expect(s.vertexShader).toContain('aPaint'); // the paint material's own patch still runs
    expect(s.fragmentShader).toContain('discard');
    expect(compiled(plain).fragmentShader).not.toContain('discard');
    expect(things.customProgramCacheKey()).not.toBe(plain.customProgramCacheKey());
    expect(things.customProgramCacheKey()).toContain(plain.customProgramCacheKey());
  });
});
