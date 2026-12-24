import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLAT_NORMAL_THREE, GROUND_MIRROR, MATT, PAINT_MIRROR, SHADE, acesFit, flatNormal, shadeIrradiance, displayMapGlsl, installFinish, skyAbove, skyMirror, toneCurve, toneMappingFor } from '../../src/gull/view/finish';
import { DEFAULT_SETTINGS, cleanSettings } from '../../src/gull/app/settings';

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
    // The haze is read from the sky through the same curve, graded or not.
    expect(displayMapGlsl(true)).toContain('periodGrade( color )');
    expect(displayMapGlsl(false)).not.toContain('color = periodGrade');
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

  it('mirrors the ground, not the sky, from under the horizon, on the cascades’ presets alone', () => {
    installFinish();
    const end = (THREE.ShaderChunk as unknown as Record<string, string>).lights_fragment_end!;
    // Once, before three.js works the mirror out, for standard materials under the cascades (Smooth has none).
    expect(end.split('is the ground, not the sky').length - 1).toBe(1);
    expect(end.indexOf('is the ground, not the sky')).toBeLessThan(end.indexOf('RE_IndirectSpecular('));
    expect(end).toContain('#if defined( STANDARD ) && defined( USE_ENVMAP ) && defined( USE_CSM )');
    // Straight up it is all sky, straight down none, level half; and never less for looking higher.
    for (const r of [0.05, 0.3, 0.55, 0.85]) {
      expect(skyAbove(1, r)).toBe(1);
      expect(skyAbove(-1, r)).toBe(0);
      expect(skyAbove(0, r)).toBeCloseTo(0.5, 9);
      for (let u = -1; u < 1; u += 0.05) expect(skyAbove(u + 0.05, r)).toBeGreaterThanOrEqual(skyAbove(u, r));
    }
    // Chrome has a horizon in it; satin paint has a soft one.
    expect(skyAbove(0.15, 0.1)).toBe(1);
    expect(skyAbove(0.15, 0.5)).toBeLessThan(0.9);
    // The ground is darker than the sky over it, and not black.
    expect(GROUND_MIRROR.share).toBeGreaterThan(0.05);
    expect(GROUND_MIRROR.share).toBeLessThan(0.5);
    // Paint takes a share of it; chrome (metal) and glass (clear) all of it. Paint's ramp ends where the finish calls a
    // surface glossy still, so varnish and enamel are in it and a windscreen (0.12 to 0.2) is not.
    expect(end).toContain('( 1.0 - material.metalness ) * smoothstep( 0.20000, 0.45000, material.roughness )');
    expect(PAINT_MIRROR.satin).toBeLessThan(MATT.gloss);
    expect(PAINT_MIRROR.share).toBeGreaterThan(GROUND_MIRROR.share);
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
