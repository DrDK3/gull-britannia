// (agent skies) The clouds: what a weather gives, that the sky, its shadows and the river read one place, and no number that is not one.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../../src/gull/view/finish';
import { cloudForm } from '../../src/gull/view/cloudForm';
import { CLOUDS, CLOUD_PER_M, CLOUD_TURN, moveCloudShade, setCloudShade } from '../../src/gull/view/cloudShade';
import { NEAREST_ROW_KM, SkyDome } from '../../src/gull/view/skyDome';
import { skyLight } from '../../src/gull/view/skylight';
import { cloudNoise } from '../../src/render/noiseTile';

const eye = (x: number, y: number, z: number) => {
  const c = new THREE.PerspectiveCamera();
  c.position.set(x, y, z);
  return c;
};
const moon = { dir: new THREE.Vector3(0.6, 0.4, 0.7).normalize(), light: 0.2, colour: new THREE.Color(0.72, 0.85, 1.12) };
const uniforms = (s: SkyDome) => s.mesh.material.uniforms as Record<string, { value: unknown }>;

describe('the cover a weather gives', () => {
  it('is the share of the tile that stands over the threshold, up to the most the sky draws', () => {
    const d = cloudNoise();
    const sky = new SkyDome();
    for (const cover of [0.05, 0.15, 0.35, 0.55, 0.95]) {
      sky.set(skyLight(50, cover), cover, 0, new THREE.Vector3(0, 1, 0));
      const c = (uniforms(sky)['uCloud']!.value as THREE.Vector4).x;
      expect(c).toBe(Math.min(cover, 0.75));
      let over = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i]! / 255 > 1 - c) over++;
      expect(over / (d.length / 4)).toBeCloseTo(c, 1);
    }
  });
  it('a closed sky has no mares’ tails, a fair one has', () => {
    const sky = new SkyDome();
    const tails = () => (uniforms(sky)['uCloud']!.value as THREE.Vector4).w;
    sky.set(skyLight(50, 0.95, 0.8), 0.95, 0, new THREE.Vector3(0, 1, 0));
    expect(tails()).toBeLessThan(0.01);
    sky.set(skyLight(50, 0.35, 0.25), 0.35, 0, new THREE.Vector3(0, 1, 0));
    expect(tails()).toBeGreaterThan(0.2);
  });
  it('under the moon the mares’ tails all but go: on a dark sky they stood as a fan of pale rays (D662)', () => {
    const sky = new SkyDome();
    const tails = () => (uniforms(sky)['uCloud']!.value as THREE.Vector4).w;
    const down = new THREE.Vector3(0.5, -0.2, 0.6).normalize();
    sky.set(skyLight(-10, 0.35, 0.25), 0.35, 0, down);
    const dark = tails();
    sky.set(skyLight(-10, 0.35, 0.25), 0.35, 0, down, moon);
    expect(tails()).toBeLessThan(0.2 * dark);
    // A faint moon at dusk takes only a part of them: the afterglow still has its streaks.
    sky.set(skyLight(-5, 0.35, 0.25), 0.35, 0, down, { ...moon, light: 0.05 });
    expect(tails()).toBeGreaterThan(0.7 * dark);
  });
});

describe('one place', () => {
  it('the sky, the shade on the ground and the river’s mirror read the noise at one scale', () => {
    const sky = new SkyDome();
    expect(sky.mesh.material.fragmentShader).toContain(`uNoise, p * ${CLOUD_TURN.toFixed(4)}`);
    expect(CLOUD_PER_M * 1000).toBeCloseTo(CLOUD_TURN, 9);
    expect(readFileSync('src/render/water.ts', 'utf8')).toMatch(/uTile, r\.xz \* \(inv \* \$\{glf\(CLOUD_TURN\)\}\) \+ uCloudAt/);
  });
  it('a cloud before the sun is over whoever stands in its shadow, as the gull goes and the wind blows', () => {
    const sun = new THREE.Vector3(0.4, 0.7, -0.3).normalize();
    const sky = new SkyDome();
    setCloudShade(45, 0.35, 0, sun);
    const wrap = (x: number) => ((x % 1) + 1) % 1;
    for (const [x, z] of [[0, 0], [700, -1200], [-900, 400]] as const) {
      sky.update(eye(x, 20, z), 30, 6, 4);
      moveCloudShade(sky.over);
      const k = CLOUD_TURN / (sun.y + 0.055);
      const u = CLOUDS.uCloudShade.value;
      expect(wrap(sun.x * k + sky.drift.x)).toBeCloseTo(wrap(x * CLOUD_PER_M + u.x), 6);
      expect(wrap(sun.z * k + sky.drift.y)).toBeCloseTo(wrap(z * CLOUD_PER_M + u.y), 6);
    }
  });
  it('the eye is always inside the nearest row, and nothing moves when no time goes by', () => {
    const sky = new SkyDome();
    sky.update(eye(9000, 300, -9000), 0, 10, 10);
    expect((uniforms(sky)['uEye']!.value as THREE.Vector3).length()).toBeLessThan(NEAREST_ROW_KM);
    expect(sky.over.length()).toBe(0);
  });
});

describe('numbers', () => {
  it('every one handed to the shader is one, in every light and weather, and the light on the clouds has a direction', () => {
    const sky = new SkyDome();
    expect(sky.mesh.material.fragmentShader).not.toMatch(/NaN|Infinity|undefined|\d,\d{3}/);
    for (let el = -18; el <= 62; el += 2.5) {
      for (const cover of [0, 0.05, 0.35, 0.6, 1]) {
        for (const m of [undefined, { ...moon, light: 0 }, { ...moon, light: 0.07 }, moon]) {
          const r = (el * Math.PI) / 180;
          sky.set(skyLight(el, cover, 0.5, 9000, 0.5), cover, 0.3, new THREE.Vector3(-0.6 * Math.cos(r), Math.sin(r), -0.8 * Math.cos(r)), m);
          sky.update(eye(300, 40, 200), 1 / 60, 0, 0);
          for (const [name, u] of Object.entries(uniforms(sky))) {
            const v = u.value as { toArray?: () => number[] } | number;
            const all = typeof v === 'number' ? [v] : (v.toArray?.() ?? []);
            for (const x of all) expect(Number.isFinite(x), `${name} at ${el}`).toBe(true);
          }
          expect((uniforms(sky)['uBy']!.value as THREE.Vector3).length()).toBeCloseTo(1, 6);
        }
      }
    }
  });
  it('the puffs fill their tile and meet at its edges', () => {
    const N = 128;
    const d = cloudForm(N);
    expect(d).toEqual(cloudForm(N));
    let lo = 255;
    let hi = 0;
    let sum = 0;
    let seam = 0;
    let inside = 0;
    const at = (x: number, y: number) => d[(y * N + x) * 4]!;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        lo = Math.min(lo, at(x, y));
        hi = Math.max(hi, at(x, y));
        sum += at(x, y);
      }
      seam += Math.abs(at(0, y) - at(N - 1, y));
      inside += Math.abs(at(64, y) - at(63, y));
    }
    expect(lo).toBe(0);
    expect(hi).toBe(255);
    expect(sum / N / N / 255).toBeGreaterThan(0.45);
    expect(sum / N / N / 255).toBeLessThan(0.75);
    expect(seam).toBeLessThan(inside * 2.5 + N);
  });
});
