import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MATT, acesFit, displayMapGlsl, installFinish, skyMirror, toneCurve, toneMappingFor } from '../../src/gull/view/finish';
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

  it('the period colour is a setting, on unless turned off', () => {
    expect(DEFAULT_SETTINGS.periodColour).toBe(true);
    expect(cleanSettings({ periodColour: false }).periodColour).toBe(false);
    expect(cleanSettings({ periodColour: 'no' }).periodColour).toBe(true);
  });
});
