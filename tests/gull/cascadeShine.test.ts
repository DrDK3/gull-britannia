/**
 * Glass, chrome and wet things shine under the cascaded shadows (Balanced, Ultra) as they do under the one map (Smooth):
 * the CSM addon's copy of three.js's lighting chunk lacks two lines every glint is multiplied by, and sunlight.ts puts
 * three.js's own back (agent shine, D224). Held here: the game's chunk has them whatever three.js ships; everything they
 * need is there; and the sun is one sun when it casts no shadow, not one for each cascade.
 */
import * as THREE from 'three';
import * as csmShader from 'three/addons/csm/CSMShader.js';
import { describe, expect, it } from 'vitest';

// (@types/three has it as a type only.)
const { CSMShader } = csmShader as unknown as { CSMShader: { lights_fragment_begin: string } };
// three.js's own chunk, before the game's module is loaded.
const own = THREE.ShaderChunk.lights_fragment_begin;
const { SunLight, shineLines, withShine } = await import('../../src/render/sunlight');

const has = (chunk: string) => {
  expect(chunk.match(/material\.dfg = texture2D\( dfgLUT, /g)).toHaveLength(1);
  expect(chunk.match(/material\.multiScatteringCompensation = /g)).toHaveLength(1);
  // Before the first light, and after the normal and the way to the eye that they read.
  for (const line of ['material.dfg =', 'material.multiScatteringCompensation =']) {
    expect(chunk.indexOf(line)).toBeLessThan(chunk.indexOf('IncidentLight directLight;'));
    expect(chunk.indexOf(line)).toBeGreaterThan(chunk.indexOf('vec3 geometryViewDir ='));
  }
};

describe('the shine under the cascades', () => {
  it('has three.js’s own lines in the chunk the cascades put in its place', () => {
    has(own);
    has(CSMShader.lights_fragment_begin);
    const lines = shineLines(own);
    expect(CSMShader.lights_fragment_begin).toContain(lines);
    // Only for the materials that have them: a Lambert or Phong material has no `material.dfg`.
    expect(lines.startsWith('#ifdef STANDARD')).toBe(true);
    expect(lines.trimEnd().endsWith('#endif')).toBe(true);
    // The rest of the chunk is the addon's.
    expect(CSMShader.lights_fragment_begin.replace(lines, '')).toContain('vec2 cascade;');
    // What the lines read and write is still in three.js's standard material.
    expect(THREE.ShaderChunk.lights_physical_pars_fragment).toContain('uniform sampler2D dfgLUT;');
    expect(THREE.ShaderChunk.lights_physical_pars_fragment).toContain('vec2 dfg;');
    expect(THREE.ShaderChunk.lights_physical_pars_fragment).toContain('* material.multiScatteringCompensation');
  });

  it('is the chunk every material is compiled with once the cascades are made, and making them again adds nothing', () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 4000);
    void new SunLight(scene, camera, 'high');
    has(THREE.ShaderChunk.lights_fragment_begin);
    void new SunLight(scene, camera, 'high');
    has(THREE.ShaderChunk.lights_fragment_begin);
  });

  it('leaves a chunk that has its own lines alone, and says so when three.js’s cannot be found', () => {
    expect(withShine(own, shineLines(own))).toBe(own);
    expect(() => shineLines('IncidentLight directLight;')).toThrow(/chunk changed/);
    expect(() => withShine('void main() {}', 'x')).toThrow(/chunk changed/);
  });

  it('is one sun when it casts no shadow, not one for each cascade', () => {
    for (const quality of ['high', 'low'] as const) {
      const scene = new THREE.Scene();
      const sun = new SunLight(scene, new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 4000), quality);
      const lights = scene.children.filter((o): o is THREE.DirectionalLight => (o as THREE.DirectionalLight).isDirectionalLight);
      expect(lights.length).toBe(quality === 'high' ? 3 : 1);
      const set = (x: number) => {
        sun.set(new THREE.Vector3(0.6, 0.2, 0), x, new THREE.Color(0xffffff));
        return { all: lights.reduce((a, l) => a + l.intensity, 0), casting: lights.filter((l) => l.castShadow).length };
      };
      // Casting, the chunk takes each depth's own cascade: every light is the whole sun.
      expect(set(2.2)).toEqual({ all: 2.2 * lights.length, casting: lights.length });
      // Not casting, it adds them up: together they are the sun.
      expect(set(0.3)).toEqual({ all: 0.3, casting: 0 });
      expect(set(0)).toEqual({ all: 0, casting: 0 });
      expect(set(2.2).casting).toBe(lights.length);
    }
  });
});
