/**
 * What the lamps light (agent cinema): the map a surface asks for its nearest lamp, and the light's fall. Drawing only.
 */
import * as THREE from 'three';
import { SunLight } from '../../src/render/sunlight';
import { describe, expect, it } from 'vitest';
import { installLamps, LAMPS, LAMP_MAP, lampAt, lampReach, layLamps, placeLamps, setLamps } from '../../src/gull/view/lamplight';

const read = (e: number, n: number) => {
  const { size, cell } = LAMP_MAP;
  const i = Math.floor((e - LAMP_MAP.e) / cell + size / 2);
  const j = Math.floor((LAMP_MAP.n - n) / cell + size / 2);
  const d = (LAMPS.uLampMap.value.image as { data: Uint16Array }).data;
  const at = (k: number) => THREE.DataUtils.fromHalfFloat(d[(j * size + i) * 4 + k]!);
  // The texel's middle, as the shader has it.
  const ce = (i + 0.5 - size / 2) * cell + LAMP_MAP.e;
  const cn = LAMP_MAP.n - (j + 0.5 - size / 2) * cell;
  return { e: ce + at(0), n: cn - at(2), h: at(1), power: at(3) };
};

describe('the lamps', () => {
  it('are found from under them and from their pool’s edge, each in its own place, to 3 cm', () => {
    const lamps = [
      { e: -300.3, n: 380.7, h: 11.2, power: 26 },
      { e: -300.3, n: 350.1, h: 11.1, power: 26 },
      { e: 57.4, n: 61.9, h: 8.4, power: 4 },
    ];
    layLamps(lamps);
    for (const l of lamps) {
      for (const [de, dn] of [[0, 0], [3, 2], [-6, 0]] as const) {
        const got = read(l.e + de, l.n + dn);
        expect(Math.hypot(got.e - l.e, got.n - l.n)).toBeLessThan(0.03);
        expect(got.h).toBeCloseTo(l.h, 1);
        expect(got.power).toBeCloseTo(l.power, 1);
      }
    }
    expect(read(-300, 800).power).toBe(0);
  });

  it('give the nearer of two lamps, and where they meet both are faint', () => {
    layLamps([{ e: 0, n: 300, h: 7, power: 26 }, { e: 30, n: 300, h: 7, power: 26 }]);
    expect(read(9, 300).e).toBeCloseTo(0, 1);
    expect(read(21, 300).e).toBeCloseTo(30, 1);
    const under = lampAt(26, 7);
    const between = lampAt(26, Math.hypot(7, 15)) * (7 / Math.hypot(7, 15));
    expect(between / under).toBeLessThan(0.12);
  });

  it('light nothing past their reach, and fall by the square of the distance within it', () => {
    expect(lampAt(26, lampReach(26))).toBe(0);
    expect(lampAt(26, 4) / lampAt(26, 8)).toBeGreaterThan(3.8);
    expect(lampReach(26)).toBeGreaterThan(20);
  });

  it('are each owner’s own: a file’s lamps do not put out the town’s', () => {
    placeLamps('town', [{ e: -300, n: 380, h: 11, power: 26 }]);
    placeLamps('file', [{ e: -200, n: 100, h: 8, power: 9 }]);
    expect(read(-300, 380).power).toBeCloseTo(26, 1);
    placeLamps('file', []);
    expect(read(-300, 380).power).toBeCloseTo(26, 1);
    expect(read(-200, 100).power).toBe(0);
  });

  it('cost nothing by day', () => {
    setLamps(0.005, 2);
    expect(LAMPS.uLamp.value.z).toBe(0);
  });

  it('are declared in every kind of lit shader, under the cascades too, whose own chunks take the place of three.js’s', () => {
    installLamps();
    void new SunLight(new THREE.Scene(), new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 4000), 'high');
    for (const k of ['meshstandard', 'lambert', 'phong', 'toon'] as const) {
      const key = k === 'meshstandard' ? 'physical' : k;
      const src = THREE.ShaderLib[key]!.fragmentShader.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_, c: string) => THREE.ShaderChunk[c as keyof typeof THREE.ShaderChunk]);
      const declared = src.indexOf('uniform vec4 uLamp;');
      expect(declared, key).toBeGreaterThan(0);
      expect(src.split('uniform vec4 uLamp;'), key).toHaveLength(2);
      expect(src.indexOf('if ( uLamp.z > 0.0 )'), key).toBeGreaterThan(declared);
    }
  });
});
