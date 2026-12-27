import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ADAPT_MOST, CLEAR_SKY, skyAt, skyIrradiance, skyLight, type Rgb } from '../../src/gull/view/skylight';
import { AIR, AIR_CLEAREST, airLeft, installAir, mistDensity } from '../../src/gull/view/air';
import { cloudNoise } from '../../src/gull/view/skyDome';
import { toDisplay } from '../../src/render/water';

/** The light of the day, the sky and the air (agent cinema): a photographer's ratios, held. Drawing only. */
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
const srgb = (y: number) => 255 * (y <= 0.0031308 ? 12.92 * y : 1.055 * Math.pow(Math.min(1, y), 1 / 2.4) - 0.055);
const shown = (c: Rgb, exposure: number) => srgb(lum(toDisplay(c, exposure)));
const E = (a: number, e: readonly number[]): Rgb => [(a * e[0]!) / Math.PI, (a * e[1]!) / Math.PI, (a * e[2]!) / Math.PI];

describe('the light of the day (cinema)', () => {
  it('keeps a clear noon’s ratios: sun to sky five to nine, sunlit white paint brighter than any of the sky, and the sky never white', () => {
    const s = skyLight(60, 0.35, 0.25);
    const ratio = (s.sun * Math.sin(Math.PI / 3)) / lum(s.skyE);
    expect(ratio).toBeGreaterThan(3.5);
    expect(ratio).toBeLessThan(9);
    const white = E(0.8, [s.sun, s.sun, s.sun]);
    for (const up of [0, 0.1, 0.3, 0.6, 1]) {
      const c = skyAt(s, up, 0.5);
      expect(lum(white) / lum(c)).toBeGreaterThan(1.5);
      expect(shown(c, s.exposure)).toBeLessThan(225);
    }
    // Deep overhead, pale at the horizon, and blue all the way up.
    expect(lum(skyAt(s, 0, 0.5)) / lum(skyAt(s, 1, 0.5))).toBeGreaterThan(3);
    expect(skyAt(s, 0.7, 0.5)[2] / skyAt(s, 0.7, 0.5)[0]).toBeGreaterThan(2);
  });

  it('lights shade by the sky and the ground, two stops under the sun and never grey-blue', () => {
    const s = skyLight(55, 0.35, 0.25);
    const wall = [0, 1, 2].map((k) => 0.5 * s.skyE[k]! + 0.5 * s.groundE[k]!) as Rgb;
    const sunlit = 0.55 * s.sun + lum(wall);
    expect(sunlit / lum(wall)).toBeGreaterThan(3);
    expect(sunlit / lum(wall)).toBeLessThan(8);
    expect(wall[2] / wall[0]).toBeLessThan(1.35);
    expect(s.groundE[0]).toBeGreaterThan(s.groundE[2]);
  });

  it('falls smoothly as the sun goes down, and what the town shows falls with it', () => {
    let last = Infinity;
    let was = skyLight(60, 0.3);
    for (let el = 60; el >= -18; el -= 0.5) {
      const s = skyLight(el, 0.3);
      const pave = shown(E(0.2, [s.sun * Math.max(0, Math.sin((el * Math.PI) / 180)) + s.skyE[0], s.skyE[1], s.skyE[2]]), s.exposure);
      expect(pave).toBeLessThan(last + 3);
      last = Math.min(last, pave);
      expect(Math.abs(s.exposure - was.exposure)).toBeLessThan(0.16);
      expect(s.adapt).toBeLessThanOrEqual(ADAPT_MOST);
      was = s;
    }
    // The end of civil twilight, and File 6's last minutes: a pale wall and the tar can still be told apart.
    for (const el of [-6, -9]) {
      const s = skyLight(el, 0.35, 0.25);
      expect(shown(E(0.65, s.skyE.map((x, k) => 0.5 * (x + s.groundE[k]!))), s.exposure)).toBeGreaterThan(el === -6 ? 45 : 26);
      expect(shown(E(0.65, s.skyE), s.exposure) - shown(E(0.12, s.skyE), s.exposure)).toBeGreaterThan(18);
    }
  });

  it('has a table that rises, and a closed sky without a sun, brightest overhead', () => {
    for (let i = 1; i < CLEAR_SKY.length; i++) {
      expect(CLEAR_SKY[i]!.el).toBeGreaterThan(CLEAR_SKY[i - 1]!.el);
      expect(CLEAR_SKY[i]!.sun).toBeGreaterThanOrEqual(CLEAR_SKY[i - 1]!.sun);
      expect(lum(skyIrradiance(CLEAR_SKY[i]!))).toBeGreaterThan(lum(skyIrradiance(CLEAR_SKY[i - 1]!)));
    }
    const s = skyLight(50, 0.95, 0.8, 20000);
    expect(s.sun).toBeLessThan(0.35);
    expect(lum(skyAt(s, 1, 0.5))).toBeGreaterThan(lum(skyAt(s, 0, 0.5)));
  });
});

describe('the air (cinema)', () => {
  it('makes the far bank paler than the near and the hill behind paler still, and leaves a street alone', () => {
    expect(airLeft(40, 5, 30000)).toBeGreaterThan(0.98);
    const bank = airLeft(600, 20, 30000);
    const hill = airLeft(1800, 80, 30000);
    expect(bank).toBeLessThan(0.93);
    expect(bank).toBeGreaterThan(0.8);
    expect(hill).toBeLessThan(bank - 0.12);
    // Lowest and thickest over the water; a hazy day thicker than a fair one.
    expect(airLeft(1500, 0, 30000)).toBeLessThan(airLeft(1500, 300, 30000));
    expect(airLeft(1500, 0, 7000)).toBeLessThan(airLeft(1500, 0, AIR_CLEAREST));
  });

  it('leaves a mist exactly as it was: File 5’s square law and none of the haze', () => {
    for (const vis of [300, 900, 2000, 2500]) {
      expect(mistDensity(vis)).toBeCloseTo(1.978 / vis, 12);
      for (const d of [50, 200, 600]) expect(airLeft(d, 3, vis)).toBeCloseTo(Math.exp(-(((d * 1.978) / vis) ** 2)), 9);
    }
    expect(mistDensity(7000)).toBe(0);
  });

  it('is in every fogged material of three.js’s by one set of uniforms, and before the curve', () => {
    installAir();
    installAir();
    const C = THREE.ShaderChunk as unknown as Record<string, string>;
    expect(C.fog_pars_fragment!.split('vec3 airLight(').length).toBe(2);
    expect(C.tonemapping_fragment!.indexOf('airAdds')).toBeLessThan(C.tonemapping_fragment!.indexOf('toneMapping('));
    // three.js copies a material's uniforms when it is made: these must come through as the same objects.
    const u = THREE.UniformsUtils.clone(THREE.ShaderLib.standard.uniforms) as Record<string, { value: unknown }>;
    for (const k of Object.keys(AIR) as (keyof typeof AIR)[]) expect(u[k]!.value).toBe(AIR[k].value);
  });
});

describe('the clouds’ tile (cinema)', () => {
  it('is spread evenly, so that a cover of c leaves c of the sky in cloud, and repeats without a seam', () => {
    const n = 128;
    const d = cloudNoise(n);
    for (const c of [0.15, 0.35, 0.6]) {
      let k = 0;
      for (let i = 0; i < n * n; i++) if (d[i * 4]! / 255 > 1 - c) k++;
      expect(Math.abs(k / (n * n) - c)).toBeLessThan(0.02);
    }
    let inside = 0;
    let across = 0;
    for (let y = 0; y < n; y++) {
      inside += Math.abs(d[(y * n + 60) * 4]! - d[(y * n + 61) * 4]!);
      across += Math.abs(d[(y * n + n - 1) * 4]! - d[y * n * 4]!);
    }
    expect(across).toBeLessThan(inside * 2.5);
  });
});
