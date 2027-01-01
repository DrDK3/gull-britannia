import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLAT_NORMAL_THREE, MATT, PAINT_MIRROR, SHADE, acesFit, flatNormal, shadeIrradiance, installFinish, skyMirror, toneCurve, toneMappingFor } from '../../src/gull/view/finish';
import { DEFAULT_SETTINGS, cleanSettings } from '../../src/gull/app/settings';
import { GTAOShader } from 'three/examples/jsm/shaders/GTAOShader.js';
import { LuminosityHighPassShader } from 'three/examples/jsm/shaders/LuminosityHighPassShader.js';
import { OutputShader } from 'three/examples/jsm/shaders/OutputShader.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SkyDome } from '../../src/gull/view/skyDome';
import { BLOOM_FIRST_LINE, BLOOM_GUARD, BLOOM_LAST_LINE, BLOOM_LEVEL, BLOOM_MOST, OCCLUSION_FADE_M, OCCLUSION_LAST_LINE, fadedOcclusionShader, guardedBloomShader, levelledBloomShader, BLOOM_NO_LIGHT, OUTPUT_LAST_LINE, OUTPUT_NOISE, noisedOutputShader } from '../../src/render/post';

/** sRGB encoding of a display-linear value, as 0 … 255. */
const srgb = (y: number) => 255 * (y <= 0.0031308 ? 12.92 * y : 1.055 * Math.pow(Math.min(1, y), 1 / 2.4) - 0.055);

describe('the finish (light)', () => {
  it('keeps ACES from a quarter of white up, within three levels of 255', () => {
    for (let x = 0.25; x <= 16; x *= 1.25) expect(Math.abs(srgb(toneCurve(x)) - srgb(acesFit(x)))).toBeLessThan(3);
  });

  it('lifts the toe: a surface at 1% of white is readable, not black (F-11)', () => {
    expect(srgb(acesFit(0.01))).toBeLessThan(5);
    expect(srgb(toneCurve(0.01))).toBeGreaterThan(12);
    expect(srgb(toneCurve(0.02))).toBeGreaterThan(20);
    // Still a curve that starts at black and only rises.
    expect(toneCurve(0)).toBe(0);
    let last = 0;
    for (let x = 0.001; x < 20; x *= 1.1) {
      const y = toneCurve(x);
      expect(y).toBeGreaterThan(last);
      last = y;
    }
    expect(last).toBeLessThan(1.002);
  });

  it('patches three.js once: the softer toe in ACES, the grade in the custom tone mapping, the wet line in the standard material', () => {
    installFinish();
    installFinish();
    const C = THREE.ShaderChunk as unknown as Record<string, string>;
    expect(C.tonemapping_pars_fragment!.match(/vec3 RRTAndODTFit/g)).toHaveLength(1);
    expect(C.tonemapping_pars_fragment).toContain('periodGrade( ACESFilmicToneMapping( color ) )');
    expect(C.roughnessmap_fragment!.match(/wet line/g)).toHaveLength(1);
    expect(toneMappingFor(true)).toBe(THREE.CustomToneMapping);
    expect(toneMappingFor(false)).toBe(THREE.ACESFilmicToneMapping);
  });

  it('takes the mirror of the sky off matt surfaces and leaves it on glossy ones', () => {
    installFinish();
    const end = (THREE.ShaderChunk as unknown as Record<string, string>).lights_fragment_end!;
    // Once only, after three.js's own indirect light, and for standard materials alone (the others have no roughness).
    expect(end.split('no mirror of the sky').length - 1).toBe(1);
    expect(end.indexOf('RE_IndirectSpecular(')).toBeLessThan(end.indexOf('no mirror of the sky'));
    expect(end).toMatch(/#ifdef STANDARD\s+\/\/[^\n]*\n\s*reflectedLight\.indirectSpecular \*= 1\.0 - smoothstep\( 0\.55000, 0\.85000, material\.roughness \);\s+#endif/);
    // Slate, render, rubble and the ground (0.85 and rougher): none. Glass, the wet line, varnish (0.55 and under): all.
    for (const r of [0.85, 0.9, 0.92, 1]) expect(skyMirror(r)).toBe(0);
    for (const r of [0, 0.22, 0.35, 0.55]) expect(skyMirror(r)).toBe(1);
    expect(skyMirror(0.7)).toBeCloseTo(0.5, 5);
    expect(MATT.gloss).toBeLessThan(MATT.matt);
  });

  it('lets the sky tint shade once: the environment’s diffuse light keeps its brightness and loses most of its blue', () => {
    installFinish();
    const end = (THREE.ShaderChunk as unknown as Record<string, string>).lights_fragment_end!;
    // Once, before three.js hands the environment's irradiance to the indirect light, for standard materials alone.
    expect(end.split('lights shade once').length - 1).toBe(1);
    expect(end.indexOf('lights shade once')).toBeLessThan(end.indexOf('RE_IndirectSpecular('));
    expect(SHADE.skyTint).toBeGreaterThan(0);
    expect(SHADE.skyTint).toBeLessThan(0.5);
    // A clear sky's light (linear): the same brightness, a grey with a little of its blue.
    const sky: [number, number, number] = [0.32, 0.5, 0.95];
    const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    const out = shadeIrradiance(sky);
    expect(lum(out)).toBeCloseTo(lum(sky), 6);
    expect(out[2] - out[0]).toBeCloseTo((sky[2] - sky[0]) * SHADE.skyTint, 6);
    expect(out[2]).toBeGreaterThan(out[0]);
  });

  it('gives paint a share of the mirrored sky, and chrome and glass all of it, on the cascades’ presets alone', () => {
    installFinish();
    const end = (THREE.ShaderChunk as unknown as Record<string, string>).lights_fragment_end!;
    // Once, before three.js works the mirror out. Paint's ramp ends where the finish calls a surface glossy still, so
    // varnish and enamel are in it and a windscreen (0.12 to 0.2) is not.
    expect(end.split('paint takes less of the sky').length - 1).toBe(1);
    expect(end.indexOf('paint takes less of the sky')).toBeLessThan(end.indexOf('RE_IndirectSpecular('));
    expect(end).toContain('#if defined( STANDARD ) && defined( USE_ENVMAP ) && defined( USE_CSM )');
    expect(end).toContain('( 1.0 - material.metalness ) * smoothstep( 0.20000, 0.45000, material.roughness )');
    expect(PAINT_MIRROR.satin).toBeLessThan(MATT.gloss);
    expect(PAINT_MIRROR.share).toBeLessThan(1);
  });

  it('a flat face seen edge on has a normal all the same (E-29)', () => {
    installFinish();
    installFinish();
    const begin = (THREE.ShaderChunk as unknown as Record<string, string>).normal_fragment_begin!;
    // three.js's own line is gone, and the rule is there once.
    expect(begin).not.toContain(FLAT_NORMAL_THREE);
    expect(begin.match(/vec3 normal = flatL > 0\.0 \? flatN \* inversesqrt\( flatL \) : vec3\( 0\.0, 0\.0, 1\.0 \);/g)).toHaveLength(1);
    // The smooth normal is as three.js has it.
    expect(begin).toContain('vec3 normal = normalize( vNormal );');
    // A face in the open: the cross of its slopes, of length one.
    const up = flatNormal([1, 0, 0], [0, 0, -1]);
    expect(up[1]).toBe(1);
    expect(Math.abs(up[0]) + Math.abs(up[2])).toBe(0);
    const n = flatNormal([0.3, 0.01, -0.2], [0.02, 0.4, 0.1]);
    expect(Math.hypot(...n)).toBeCloseTo(1, 9);
    // Edge on (both slopes along one line), nothing at all, and not a number: it looks at the eye.
    expect(flatNormal([1, 2, 3], [2, 4, 6])).toEqual([0, 0, 1]);
    expect(flatNormal([0, 0, 0], [0, 0, 0])).toEqual([0, 0, 1]);
    expect(flatNormal([Number.NaN, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    for (const v of flatNormal([1e-12, 0, 0], [0, 1e-12, 0])) expect(Number.isFinite(v)).toBe(true);
  });

  it('the period colour is a setting, on unless turned off', () => {
    expect(DEFAULT_SETTINGS.periodColour).toBe(true);
    expect(cleanSettings({ periodColour: false }).periodColour).toBe(false);
    expect(cleanSettings({ periodColour: 'no' }).periodColour).toBe(true);
  });
});

describe('the occlusion ends before the far town (Ultra)', () => {
  it('is faded out by distance in three.js\u2019s own shader, after its last line, where the place of the pixel is known', () => {
    const src = GTAOShader.fragmentShader;
    // The line the fade is put after is there once: an upgrade of three.js that moves it fails here, not in a picture.
    expect(src.split(OCCLUSION_LAST_LINE).length - 1).toBe(1);
    expect(src.indexOf('vec3 viewPos = getViewPosition(vUv, depth);')).toBeGreaterThan(0);
    expect(src.indexOf('vec3 viewPos = getViewPosition(vUv, depth);')).toBeLessThan(src.indexOf(OCCLUSION_LAST_LINE));
    const out = fadedOcclusionShader(src);
    const fade = `ao = mix(ao, 1., smoothstep(${OCCLUSION_FADE_M.near.toFixed(1)}, ${OCCLUSION_FADE_M.far.toFixed(1)}, -viewPos.z));`;
    expect(out.split(fade).length - 1).toBe(1);
    expect(out.indexOf(fade)).toBeGreaterThan(out.indexOf(OCCLUSION_LAST_LINE));
    expect(out.indexOf(fade)).toBeLessThan(out.indexOf('gl_FragColor = FRAGMENT_OUTPUT;'));
    // Whole where things meet near the eye, gone before a tree is a pixel or two.
    expect(OCCLUSION_FADE_M.near).toBeGreaterThanOrEqual(60);
    expect(OCCLUSION_FADE_M.far).toBeGreaterThan(OCCLUSION_FADE_M.near + 100);
    expect(OCCLUSION_FADE_M.far).toBeLessThanOrEqual(300);
  });
});

describe('the last pass (Ultra)', () => {
  it('(oddments) breaks the bands of a plain sky with half a step of noise, after the screen\'s own scale', () => {
    const src = OutputShader.fragmentShader;
    expect(src.split(OUTPUT_LAST_LINE).length - 1).toBe(1);
    const out = noisedOutputShader(src);
    expect(out.indexOf(OUTPUT_NOISE)).toBeGreaterThan(out.indexOf(OUTPUT_LAST_LINE));
    // The same noise as the sky's own last line, where it writes to the screen itself.
    expect(new SkyDome().mesh.material.fragmentShader).toContain(OUTPUT_NOISE);
  });
});

describe('the bloom (Ultra)', () => {
  it('(proof3) the glow levels off, so that a glitter does not drown the gull in front of it', () => {
    const src = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.16, 0.55, 1.5).compositeMaterial.fragmentShader;
    expect(src.split(BLOOM_LAST_LINE).length - 1).toBe(1);
    const out = levelledBloomShader(src);
    expect(out.indexOf(BLOOM_LEVEL)).toBeGreaterThan(out.indexOf('float bloomAlpha'));
    expect(out.indexOf(BLOOM_LEVEL)).toBeLessThan(out.indexOf(BLOOM_LAST_LINE));
    expect(BLOOM_MOST).toBeLessThanOrEqual(0.4);
  });
  it('takes no pixel that is not a number: one in the scene stays one pixel and never blanks the picture', () => {
    const src = LuminosityHighPassShader.fragmentShader;
    // The line the guard is put after is there once: an upgrade of three.js that moves it fails here, not as a blank screen.
    expect(src.split(BLOOM_FIRST_LINE).length - 1).toBe(1);
    const out = guardedBloomShader(src);
    expect(out.split(BLOOM_GUARD).length - 1).toBe(1);
    expect(out.indexOf(BLOOM_GUARD)).toBeGreaterThan(out.indexOf(BLOOM_FIRST_LINE));
    // Before the pixel is weighed for its brightness.
    expect(out.indexOf(BLOOM_GUARD)).toBeLessThan(out.indexOf('float v = luminance( texel.xyz );'));
    // By the bits of the number, which no shortcut of a compiler's arithmetic can reason away.
    expect(out).toContain('floatBitsToUint( texel ) & uvec4( 0x7F800000u )');
    expect(out).not.toContain('isnan');
    // And nothing brighter than any light: a bad pixel also comes as the largest number the buffer holds.
    expect(out).toContain(`> ${BLOOM_NO_LIGHT}.0 ) texel = vec4( 0.0 );`);
    expect(BLOOM_NO_LIGHT).toBeGreaterThanOrEqual(256);
    expect(BLOOM_NO_LIGHT).toBeLessThan(16376);
  });
});
