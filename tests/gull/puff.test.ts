// (agent trifles) One rule for what hangs in the air: smoke, steam, dust, spray, chalk (src/render/puff.ts).
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { MOON_THROUGH, PUFF, PUFF_LIGHT, Puffs, puffLit, puffMaterial, setPuffLight } from '../../src/render/puff';
import { skyLight } from '../../src/gull/view/skylight';
import { Effects } from '../../src/gull/view/effects';
import { GunneryView } from '../../src/gull/view/gunneryView';
import { SOURCES, puffAt } from '../../src/gull/view/additionsView';
import { Exhaust } from '../../src/render/railway';

const eye = new THREE.Vector3(0, 2, 20);
const grey = new THREE.Color(0x888888);

describe('the light on a puff', () => {
  it('is brightest on the side that faces the sun and goes round to nothing on the far side', () => {
    let last = Infinity;
    for (let c = 1; c >= -1; c -= 0.1) {
      const l = puffLit(c, 0, 0);
      expect(l).toBeLessThanOrEqual(last);
      last = l;
    }
    expect(puffLit(1, 0, 0)).toBeCloseTo(1 / Math.PI, 5);
    expect(puffLit(0, 0, 0)).toBeGreaterThan(0.05); // (light goes round it: no stone's edge)
    expect(puffLit(-1, 0, 0)).toBe(0);
  });
  it('comes through a thin edge only when the eye looks towards the sun', () => {
    expect(puffLit(-1, 1, 1)).toBeCloseTo(PUFF.through, 5);
    expect(puffLit(-1, 1, 1)).toBeGreaterThan(puffLit(1, 0, 0));
    expect(puffLit(-1, 0, 1)).toBe(0);
    expect(puffLit(-1, 1, -1)).toBe(0);
    expect(puffLit(-1, 1, 0.5)).toBeLessThan(0.05);
  });
  it('is the day’s own: the sun’s, warm when it is low, the moon’s at night, and nothing else', () => {
    const up = { x: 0, y: 1, z: 0 };
    const noon = skyLight(58, 0.2);
    setPuffLight(noon, up);
    const s = PUFF_LIGHT.uPuffSun.value;
    expect(s.x).toBeCloseTo(noon.sun * noon.sunCol[0], 6);
    expect(PUFF_LIGHT.uPuffSky.value.z).toBeCloseTo(noon.skyE[2], 6);
    const warm = s.x / s.z;
    setPuffLight(skyLight(4, 0.1), up);
    expect(s.x / s.z).toBeGreaterThan(warm * 1.5);
    expect(PUFF_LIGHT.uPuffThrough.value).toBe(1);
    setPuffLight(skyLight(-12, 0.1), up, { dir: { x: 1, y: 0, z: 0 }, light: 0.2, colour: { r: 0.5, g: 0.6, b: 1 } });
    expect(s.z).toBeCloseTo(0.2, 6);
    expect(PUFF_LIGHT.uPuffSunDir.value.x).toBe(1);
    // (D662) The moon lights a plume's body, but little of it comes on through a thin edge: a pale fan on a dark sky.
    expect(PUFF_LIGHT.uPuffThrough.value).toBe(MOON_THROUGH);
    expect(MOON_THROUGH).toBeLessThan(0.3);
    setPuffLight(noon, up);
    expect(PUFF_LIGHT.uPuffThrough.value).toBe(1);
  });
});

describe('how they are laid', () => {
  it('one material for all of them, that takes the haze and writes no depth', () => {
    const a = new Puffs(4, 'a');
    const fx = new Effects();
    const gun = new GunneryView();
    const m = puffMaterial();
    expect(a.mesh.material).toBe(m);
    expect(fx.puffs.mesh.material).toBe(m);
    expect((gun.group.getObjectByName('gunnery-puffs') as THREE.Mesh).material).toBe(m);
    expect((new Exhaust().group.children[0] as THREE.Mesh).material).toBe(m);
    expect([m.transparent, m.depthWrite, m.fog]).toEqual([true, false, true]);
  });
  it('the shader finds every place it is put into, and reads the noise once a pixel', () => {
    const lib = THREE.ShaderLib.basic;
    const s = { uniforms: {} as Record<string, unknown>, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
    puffMaterial().onBeforeCompile(s as never, undefined as never);
    expect(s.vertexShader).toContain('attribute vec4 aPuff');
    expect(s.vertexShader).toContain('vPuffInto =');
    expect(s.vertexShader).not.toContain('#include <project_vertex>');
    expect(s.fragmentShader.match(/texture2D\( uTile/g)).toHaveLength(1);
    expect(s.fragmentShader).toContain('diffuseColor = vec4( mix( puffC');
    expect(s.uniforms).toHaveProperty('uLampMap');
    expect(s.uniforms['uPuffSun']).toBe(PUFF_LIGHT.uPuffSun); // (by reference: one write a frame)
  });
  it('from the far side to the near, the thickness and the number with each', () => {
    const p = new Puffs(8, 'p');
    p.begin();
    for (const [z, t] of [[10, 0.3], [-5, 0.5], [0, 0.7]] as const) p.put(0, 0, z, 1, t, t, grey);
    p.put(0, 0, 3, 1, 0, 0.1, grey); // nothing of it: not laid
    p.end(eye);
    expect(p.mesh.count).toBe(3);
    const at = [0, 1, 2].map((i) => p.mesh.instanceMatrix.array[i * 16 + 14]);
    expect(at).toEqual([-5, 0, 10]);
    const look = p.mesh.geometry.getAttribute('aPuff');
    expect([0, 1, 2].map((i) => +look.getX(i).toFixed(2))).toEqual([0.5, 0.7, 0.3]);
    p.begin();
    p.end(eye);
    expect(p.mesh.visible).toBe(false);
  });
  it('never more than it has room for', () => {
    const p = new Puffs(3, 'p');
    p.begin();
    for (let i = 0; i < 9; i++) p.put(i, 0, 0, 1, 1, 0, grey);
    p.end(eye);
    expect(p.mesh.count).toBe(3);
  });
});

describe('a plume is one thing', () => {
  it('the yard’s plumes: each puff reaches the next, with fewer of them than there were', () => {
    // (24, 22 and 16 round ones before.)
    expect(SOURCES.map((s) => s.n)).toEqual([15, 14, 10]);
    for (const s of SOURCES) {
      for (let i = 1; i + 1 < s.n; i++) {
        const a = puffAt(s, i, 0, true, 1.5, 0);
        const b = puffAt(s, i + 1, 0, true, 1.5, 0);
        const age = a.u * s.life;
        const half = (0.62 * s.life) / s.n;
        const along = Math.hypot(1.5 * 0.7 * (1 - Math.exp(-age / 0.7)) * half, s.up * (Math.exp(-age / 1.6) + 0.16) * half);
        const gap = Math.hypot(b.e - a.e, b.n - a.n, b.h - a.h);
        expect(a.r + b.r + 2 * along, `${s.of} ${i}`).toBeGreaterThan(gap * 0.95);
      }
    }
  });
  it('an engine’s exhaust is the same whoever asks: no chance in it', () => {
    const run = () => {
      const e = new Exhaust();
      for (let i = 0; i < 200; i++) e.update(1 / 30, new THREE.Vector3(0, 4, 0), 4, true, new THREE.Vector3(1, 0.3, 0));
      const m = e.group.children[0] as THREE.InstancedMesh;
      return [m.count, ...m.instanceMatrix.array.slice(0, m.count * 16)];
    };
    const a = run();
    expect(a[0]).toBeGreaterThan(15);
    expect(run()).toEqual(a);
  });
});
