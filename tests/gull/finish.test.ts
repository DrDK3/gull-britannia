import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { acesFit, displayMapGlsl, installFinish, toneCurve, toneMappingFor } from '../../src/gull/view/finish';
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

  it('the period colour is a setting, on unless turned off', () => {
    expect(DEFAULT_SETTINGS.periodColour).toBe(true);
    expect(cleanSettings({ periodColour: false }).periodColour).toBe(false);
    expect(cleanSettings({ periodColour: 'no' }).periodColour).toBe(true);
  });
});
