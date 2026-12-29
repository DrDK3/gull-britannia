// (agent trifles) A cloud's shadow on the hills and the river (src/gull/view/cloudShade.ts), from the sky's own clouds.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../../src/gull/view/finish';
import { CLOUDS, CLOUD_PARS_GLSL, CLOUD_PER_M, CLOUD_SHADE, CLOUD_TURN, installCloudShade, moveCloudShade, setCloudShade, shadeCover, shadeTaken, sunLeft } from '../../src/gull/view/cloudShade';
import { installFinish } from '../../src/gull/view/finish';
import { SkyDome } from '../../src/gull/view/skyDome';
import { cloudNoise } from '../../src/render/noiseTile';
import { PATINA_PARS_GLSL } from '../../src/render/patina';
import { PRESETS } from '../../src/render/graphics';

describe('how much a cloud takes of the sun', () => {
  it('none under a lid, with the sun low, at night or in a clear sky; and never all of it', () => {
    expect(shadeTaken(58, 0.35, 0)).toBeCloseTo(CLOUD_SHADE, 5);
    expect(shadeTaken(58, 0.95, 1)).toBe(0);
    expect(shadeTaken(4, 0.35, 0)).toBe(0);
    expect(shadeTaken(-9, 0.35, 0)).toBe(0);
    expect(shadeTaken(58, 0, 0)).toBe(0);
    // The sky's own light is not touched, and over a third of the sun's is left: what is in the shade can be read.
    for (let n = 0; n <= 1; n += 0.05) expect(sunLeft(n, CLOUD_SHADE, 0.5)).toBeGreaterThan(0.15);
  });
  it('lies where the sky has a cloud, and nowhere else: a fair day is mostly in the sun', () => {
    const N = 256;
    const d = cloudNoise();
    for (const cover of [0.25, 0.4]) {
      let shaded = 0;
      for (let i = 0; i < N * N; i++) {
        const n = d[i * 4]! / 255;
        const left = sunLeft(n, CLOUD_SHADE, cover);
        if (n < 1 - cover) expect(left).toBe(1);
        if (left < 0.75) shaded++;
      }
      expect(shaded / N / N).toBeGreaterThan(cover * 0.45);
      expect(shaded / N / N).toBeLessThan(cover);
    }
  });
});

describe('where it lies', () => {
  const sun = new THREE.Vector3(0.3, 0.8, 0.5).normalize();
  const cam = (x: number, z: number) => {
    const c = new THREE.PerspectiveCamera();
    c.position.set(x, 10, z);
    return c;
  };
  const wrap = (x: number) => ((x % 1) + 1) % 1;
  /** Where the sky draws the cloud before the sun, for an eye at (x, z): the noise's place (skyDome.ts, its lowest level). */
  const before = (sky: SkyDome) => ({ x: (sun.x * CLOUD_TURN) / (sun.y + 0.055) + sky.drift.x, y: (sun.z * CLOUD_TURN) / (sun.y + 0.055) + sky.drift.y });
  it('is not worked on the Smooth setting, and is on the others (D531)', () => {
    expect(shadeCover('low', 0.35)).toBe(0);
    expect(shadeCover('high', 0.35)).toBe(0.35);
    setCloudShade(58, shadeCover('low', 0.35), 0, sun);
    expect(CLOUDS.uCloudShade.value.z).toBe(0);
    setCloudShade(58, shadeCover('high', 0.35), 0, sun);
    expect(CLOUDS.uCloudShade.value.z).toBeGreaterThan(0.1);
    // Smooth is the preset whose scenery is low, and the only one.
    expect(PRESETS.performance.scenery).toBe('low');
    expect(PRESETS.balanced.scenery).toBe('high');
    expect(PRESETS.ultra.scenery).toBe('high');
  });
  it('whoever stands in it sees the cloud before the sun, wherever they go, and it goes with the wind', () => {
    const sky = new SkyDome();
    setCloudShade(58, 0.35, 0, sun);
    for (const [x, z] of [[0, 0], [-900, 350], [1200, -80]] as const) {
      sky.update(cam(x, z), 60, 5, -3);
      moveCloudShade(sky.over);
      const u = CLOUDS.uCloudShade.value;
      const b = before(sky);
      expect(wrap(x * CLOUD_PER_M + u.x)).toBeCloseTo(wrap(b.x), 6);
      expect(wrap(z * CLOUD_PER_M + u.y)).toBeCloseTo(wrap(b.y), 6);
    }
    // Twice the wind, down the wind: after 180 s of 5 m/s the same noise is 1,800 m on.
    expect(sky.over.x).toBeCloseTo(-1800 * CLOUD_PER_M, 6);
  });
  it('stands still when the clouds do (reduced motion: no time goes by for them), and the ground’s shade does not go with the eye', () => {
    const sky = new SkyDome();
    sky.update(cam(500, 0), 0, 8, 8);
    expect(sky.over.length()).toBe(0);
    expect(sky.drift.x).toBeCloseTo(500 * CLOUD_PER_M, 8);
  });
});

describe('in the shaders', () => {
  it('every lit material reads it once, before the lamps, with the walls’ own tile', () => {
    installFinish();
    installCloudShade();
    const C = THREE.ShaderChunk as unknown as Record<string, string>;
    const end = C['lights_fragment_end']!;
    expect(end.match(/cloudLeft\(/g)).toHaveLength(1);
    expect(end.indexOf('cloudLeft(')).toBeLessThan(end.indexOf('uLampMap'));
    for (const k of ['physical', 'lambert', 'phong', 'toon']) expect(C[`lights_${k}_pars_fragment`]!.match(/uniform vec4 uCloudShade/g)).toHaveLength(1);
    // Declared once whichever comes first.
    for (const s of [CLOUD_PARS_GLSL, PATINA_PARS_GLSL]) expect(s).toMatch(/#ifndef TILE_DECLARED\s+#define TILE_DECLARED\s+uniform sampler2D uTile;/);
    // three.js must not make a copy of the tile for each material.
    expect((CLOUDS.uTile.value as THREE.Texture).isTexture).toBe(false);
    expect((CLOUDS.uTile.value as THREE.DataTexture).image.width).toBe(256);
  });
});
