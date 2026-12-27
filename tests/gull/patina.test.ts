import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cloudNoise } from '../../src/render/noiseTile';
import { PANE_FACE, PATINA, paneFresnel, patinaUniforms, setPatina, wetOf } from '../../src/render/patina';
import { facadeMaterial } from '../../src/render/fabric/facade';
import { kitMaterial } from '../../src/render/landmarks';
import { skyLight } from '../../src/gull/view/skylight';

type Sh = { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string };
const compile = (mat: THREE.Material): Sh => {
  const s: Sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  mat.onBeforeCompile(s as unknown as Parameters<THREE.Material['onBeforeCompile']>[0], undefined as unknown as THREE.WebGLRenderer);
  return s;
};

describe('the town’s patina', () => {
  it('reads one tile whose four channels are spread evenly, the same every time', () => {
    const n = 256;
    const d = cloudNoise();
    expect(Buffer.from(cloudNoise()).equals(Buffer.from(d))).toBe(true);
    for (let c = 0; c < 4; c++) {
      for (const share of [0.1, 0.3, 0.6]) {
        let k = 0;
        for (let i = 0; i < n * n; i++) if (d[i * 4 + c]! / 255 > 1 - share) k++;
        expect(Math.abs(k / (n * n) - share), `channel ${c}`).toBeLessThan(0.03);
      }
    }
  });

  it('is wet in rain, in mist and under the dew, and dry on a fine day', () => {
    const fine = { cloud: 0.2, lowCloud: 0, visibilityM: 30000, rainMmH: 0 };
    expect(wetOf(fine, 50)).toBe(0);
    expect(wetOf({ ...fine, rainMmH: 2 }, 50)).toBe(1);
    expect(wetOf({ ...fine, visibilityM: 2000 }, 20)).toBeGreaterThan(0.6);
    expect(wetOf(fine, -12)).toBeCloseTo(0.6);
    expect(wetOf(fine, 2)).toBe(0);
  });

  it('mirrors little square on and all of it edge on', () => {
    expect(paneFresnel(1)).toBeCloseTo(PANE_FACE);
    expect(paneFresnel(0)).toBeCloseTo(1);
    expect(paneFresnel(0.3)).toBeGreaterThan(paneFresnel(0.6));
  });

  it('gives every wall and landmark the same sky, by reference, from the one table of light', () => {
    const low = compile(facadeMaterial({ uNight: { value: 0 } }, true));
    const high = compile(facadeMaterial({ uNight: { value: 0 } }, false));
    const kit = compile(kitMaterial());
    for (const s of [low, high, kit]) {
      expect(s.uniforms.uPane).toBe(PATINA.uPane);
      expect(s.uniforms.uWet).toBe(PATINA.uWet);
      expect(s.uniforms.uTile!.value).toBe(PATINA.uTile.value);
      // Each of the shared pieces once, and used.
      expect(s.fragmentShader.split('vec3 paneLight(').length).toBe(2);
      expect(s.fragmentShader.split('paneLight(').length).toBeGreaterThan(2);
      // Read by the tile outside every branch: three readings and no more.
      expect(s.fragmentShader.split('texture2D(uTile').length - 1).toBe(3);
    }
    const L = skyLight(40, 0.3);
    setPatina(L, 0.3, new THREE.Vector3(0, 1, 0), 0.25);
    expect((PATINA.uPane.value[0] as THREE.Vector3).toArray()).toEqual([...L.zen]);
    expect(PATINA.uWet.value).toBe(0.25);
  });

  it('lights the same windows as before, whatever the panes mirror', () => {
    const s = compile(facadeMaterial({ uNight: { value: 0 } }, false)).fragmentShader;
    expect(s).toContain('winLit = glass * step(0.6, wh);');
    expect(s).toContain('shopLit = step(fract(seed * 0.377 + 0.11), 0.27)');
    patinaUniforms({ uniforms: {} });
  });
});
