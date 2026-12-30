/**
 * The player's gull close to (agent portrait; src/gull/view/plumage.ts): what each vertex is, the feathers it has, and that no
 * line is drawn round it. No renderer: the shader itself is looked at in pictures and by the browser suites' `watchShaders`.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GullModel, gullGeometry, type GullAnim } from '../../src/gull/view/gullModel';
import { PAL } from '../../src/gull/view/palette';
import { AGAINST_SKY, GULL_LIGHT, PLUME, againstSky, gullMaterial } from '../../src/gull/view/plumage';

const BASE: GullAnim = { time: 0, airborne: false, flapPhase: 0, flapping: false, braking: false, diving: false, tumbling: false, walk: 0, walkPhase: 0, floating: false, yawRate: 0, speed: 0 };
const hero = gullGeometry('hero');
const kindOf = (i: number) => hero.plume![i * 4 + 3]!;

describe("the player's gull close to", () => {
  it('knows what every part of it is, and the flock is as it was', () => {
    const seen = new Map<number, number>();
    for (let i = 0; i < hero.position.length / 3; i++) seen.set(kindOf(i), (seen.get(kindOf(i)) ?? 0) + 1);
    for (const [name, k] of Object.entries(PLUME)) if (name !== 'plain') expect(seen.get(k) ?? 0, name).toBeGreaterThan(50);
    expect(seen.get(PLUME.plain) ?? 0).toBe(0);
    expect(gullGeometry('flock').plume).toBeUndefined();
  });

  it('has no line round it: no second skin, and fewer vertices than when it had one', () => {
    // (With the hairline's shell: 15,422 vertices and 6,822 triangles.)
    expect(hero.position.length / 3).toBeLessThan(15422);
    expect(hero.index.length / 3).toBeLessThan(6822);
    expect('outline' in PAL).toBe(false);
  });

  it('has a tail of twelve feathers, and the same number of flight feathers on each wing', () => {
    const of = (kind: number, side?: number) => {
      const ids = new Set<number>();
      for (let i = 0; i < hero.position.length / 3; i++) if (kindOf(i) === kind && (side === undefined || Math.sign(hero.position[i * 3]!) === side)) ids.add(hero.plume![i * 4 + 2]!);
      return ids.size;
    };
    expect(of(PLUME.tail)).toBe(12);
    expect(of(PLUME.flight, 1)).toBe(27);
    expect(of(PLUME.flight, -1)).toBe(27);
  });

  it('measures each vane from its shaft to its edges, and the eye from its middle to its ring', () => {
    for (let i = 0; i < hero.position.length / 3; i++) {
      const [a, b] = [hero.plume![i * 4]!, hero.plume![i * 4 + 1]!];
      if (kindOf(i) === PLUME.flight || kindOf(i) === PLUME.tail) {
        expect(a).toBeGreaterThanOrEqual(-1e-6);
        expect(a).toBeLessThanOrEqual(1 + 1e-6);
        expect(Math.abs(b)).toBeLessThanOrEqual(1 + 1e-6);
      } else if (kindOf(i) === PLUME.eye) expect(Math.hypot(a, b)).toBeLessThan(1.01);
    }
  });

  it('blinks seldom, and not at all under reduced motion; its eye goes up when the player looks up', () => {
    const at = new THREE.Vector3();
    const run = (still: boolean, pitch: number) => {
      const m = new GullModel();
      m.still = still;
      m.watch({ pitch });
      let shut = 0;
      for (let i = 0; i < 60 * 60; i++) {
        m.pose(at, 0, 0, { ...BASE, time: i / 60 }, 1 / 60);
        if (GULL_LIGHT.blink.value > 0.5) shut++;
      }
      return shut;
    };
    const shut = run(false, 0.3);
    expect(shut).toBeGreaterThan(40); // (about thirteen in a minute, each shut for an eighth of a second)
    expect(shut).toBeLessThan(180);
    expect(run(true, 0.3)).toBeLessThan(shut);
    const up = new GullModel();
    up.watch({ pitch: 0.6 });
    up.pose(at, 0, 0, { ...BASE, airborne: true, speed: 12 }, 1 / 60);
    const high = GULL_LIGHT.gaze.value.y;
    up.watch({ pitch: -0.6 });
    up.pose(at, 0, 0, { ...BASE, airborne: true, speed: 12 }, 1 / 60);
    expect(high).toBeGreaterThan(GULL_LIGHT.gaze.value.y);
  });

  it('lays its soles on the slope it stands on', () => {
    const foot = (ahead: number) => {
      const m = new GullModel();
      for (let i = 0; i < 60; i++) m.pose(new THREE.Vector3(), 0, 0, { ...BASE, slopeAhead: ahead }, 1 / 60);
      const rig = (m as unknown as { rig: { def: { index: Record<string, number> }; world: THREE.Matrix4[] } }).rig;
      const e = rig.world[rig.def.index.footR!]!.elements;
      return Math.asin(-e[9]! / Math.hypot(e[8]!, e[9]!, e[10]!));
    };
    expect(foot(0.4) - foot(0)).toBeCloseTo(0.4, 1);
  });

  it('is one material for the page', () => {
    expect(gullMaterial(PAL)).toBe(gullMaterial(PAL));
  });

  it('is dark before a bright sky and nowhere else: what is behind her is read from the lens', () => {
    const flat = () => 0;
    const hill = (e: number) => (e > 200 ? 150 : 0);
    const gull = { e: 0, n: 0, h: 30 };
    // From behind and above, as the chase camera has her: the ground is behind her. From under her: the sky, or a hill.
    expect(againstSky({ e: -5, n: 0, h: 31.5 }, gull, flat)).toBe(0);
    expect(againstSky({ e: -5, n: 0, h: 28.5 }, gull, flat)).toBe(1);
    expect(againstSky({ e: -5, n: 0, h: 29.2 }, gull, hill)).toBe(0);
    // At the horizon a part of it.
    const part = againstSky({ e: -5, n: 0, h: 30 }, gull, flat);
    expect(part).toBeGreaterThan(0.2);
    expect(part).toBeLessThan(0.8);
    for (const v of AGAINST_SKY) expect(v).toBeLessThan(0.5);
  });
});
