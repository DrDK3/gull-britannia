/**
 * Gull Britannia: (strakes) the rule her side is painted by (src/render/afloat/cruiserWear.ts): the same wear at the same
 * place every time and no two lengths alike, paint and not a thing (nothing stands proud of the plan's shell but her
 * anchors), and the wet line at the water in every file.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CRUISER, FOCSLE_Y, HALF_LENGTH, QUARTER_Y, deckAt, deckHalfAt } from '../../src/gull/game/cruiser';
import { cruiser1967 } from '../../src/render/afloat/cruiser1967';
import { HULL_KIND, WEAR, craftPaint, deadlight, hullPaint, plateTone, scupperRun, wetLine } from '../../src/render/afloat/cruiserWear';
import { Lying1967 } from '../../src/render/afloat/lying1967';

const ship = cruiser1967();
const lod = ship.getObjectByName('cruiser-lod') as THREE.LOD;
const mesh = (() => {
  let found: THREE.Mesh | undefined;
  lod.levels[0]!.object.traverse((o) => {
    if (o instanceof THREE.Mesh && o.geometry.getAttribute('aHull')) found = o;
  });
  return found!;
})();
const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
const hull = mesh.geometry.getAttribute('aHull') as THREE.BufferAttribute;
const SIDES = [1, 2] as const;
const bays = Array.from({ length: Math.floor((2 * HALF_LENGTH) / WEAR.bay) }, (_, i) => i - Math.floor(HALF_LENGTH / WEAR.bay));

describe('the cruiser’s side', () => {
  it('wears the same at the same place, and no two lengths of it are alike', () => {
    const all = SIDES.flatMap((s) => bays.map((b) => scupperRun(b, s)));
    expect(SIDES.flatMap((s) => bays.map((b) => scupperRun(b, s)))).toEqual(all);
    expect(new Set(all.map((r) => `${r.strength.toFixed(3)} ${r.length.toFixed(3)} ${r.width.toFixed(4)}`)).size).toBeGreaterThan(all.length * 0.9);
    // Some scuppers are clean and some weep; each keeps to its own bay, stain and all.
    expect(all.filter((r) => r.strength === 0).length).toBeGreaterThan(5);
    expect(all.filter((r) => r.strength > 0.5).length).toBeGreaterThan(10);
    for (const s of SIDES) for (const b of bays) {
      const r = scupperRun(b, s);
      expect(r.along - 2 * r.width).toBeGreaterThan(b * WEAR.bay);
      expect(r.along + 2 * r.width).toBeLessThan((b + 1) * WEAR.bay);
    }
    // Neighbouring plates differ; the two sides differ.
    let same = 0;
    for (let i = -16; i < 16; i++) for (let k = 0; k < 3; k++) if (Math.abs(plateTone(i, k, 1) - plateTone(i + 1, k, 1)) < 0.05) same++;
    expect(same).toBe(0);
    expect(plateTone(3, 1, 1)).not.toBeCloseTo(plateTone(3, 1, 2), 2);
  });

  it('has a deadlight or two shut on each side, in no pattern the eye finds', () => {
    for (const s of SIDES) {
      const shut = Array.from({ length: 59 }, (_, i) => deadlight(i, 0, s));
      const n = shut.filter(Boolean).length;
      expect(n).toBeGreaterThan(4);
      expect(n).toBeLessThan(16);
    }
  });

  it('is paint on the shell: every plate vertex knows its place, and nothing but the anchors stands a hand proud', () => {
    let plates = 0;
    let far = 0;
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const kind = hull.getX(i);
      if (kind === HULL_KIND.port || kind === HULL_KIND.starboard) {
        plates++;
        expect(hull.getZ(i)).toBeGreaterThan(-1e-3);
        // Height and depth under the edge make the deck's height there (the wear's strakes hang on it).
        const edge = y + hull.getZ(i);
        expect(edge).toBeGreaterThan(QUARTER_Y - 1e-3);
        expect(edge).toBeLessThan(deckAt(-HALF_LENGTH) + 1e-3);
      }
      // Below her deck's edge, forward of the ladder on her quarter: no fitting more than 10 cm off the plan's edge.
      if (y > 0 && y < Math.min(FOCSLE_Y, deckAt(z)) - 0.35 && Math.abs(z) < HALF_LENGTH - 1 && !(x > 0 && z > 78 && z < 90) && Math.abs(z - WEAR.hawse) > 3)
        far = Math.max(far, Math.abs(x) - Math.max(deckHalfAt(z), deckHalfAt(z - 4), deckHalfAt(z + 4)));
    }
    expect(plates).toBeGreaterThan(500);
    expect(far).toBeLessThan(0.1);
  });

  it('is closed at her stem and her stern: the faces share the plating’s own edges', () => {
    const at = new Map<string, number>();
    for (let i = 0; i < pos.count; i++) {
      if (hull.getX(i) !== HULL_KIND.port && hull.getX(i) !== HULL_KIND.starboard) continue;
      const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => v.toFixed(3)).join(' ');
      at.set(key, (at.get(key) ?? 0) | (Math.abs(hull.getY(i)) > HALF_LENGTH + 0.3 || hull.getY(i) < -HALF_LENGTH ? 1 : 2));
    }
    // Every corner of an end's face is a corner of the plating beside it.
    const ends = [...at.values()].filter((v) => v & 1);
    expect(ends.length).toBeGreaterThanOrEqual(12);
    expect(ends.every((v) => v === 3)).toBe(true);
  });

  it('is wet at the water whatever the tide: she floats, and the line is a height in her own frame', () => {
    const lying = new Lying1967();
    const her = lying.vessels.find((v) => v.name === CRUISER.name)!;
    expect(her.bed).toBeUndefined();
    for (const level of [-1.9, -0.4, 1.2, 2.5]) {
      lying.update({ fromDir: 0, speed: 3 } as never, undefined, 0, level);
      expect(her.obj.position.y).toBe(0);
    }
    for (const t of [0, 0.5, 1]) {
      expect(wetLine(t)).toBeGreaterThan(0.05);
      expect(wetLine(t)).toBeLessThan(WEAR.boot);
    }
    let boot = 0;
    for (let i = 0; i < pos.count; i++) if (hull.getX(i) === HULL_KIND.port && Math.abs(pos.getY(i)) < 1e-6) boot++;
    expect(boot).toBeGreaterThan(40);
  });

  it('is plain beyond 900 m: her far model has none of it', () => {
    const plain = lod.levels[1]!;
    plain.object.traverse((o) => {
      if (o instanceof THREE.Mesh) expect((o.material as THREE.Material).customProgramCacheKey()).not.toContain('cruiser-wear');
    });
  });

  it('writes its numbers so that a shader takes them: no whole number where a fraction is due, no reserved word', () => {
    for (const m of [hullPaint({}), craftPaint({})]) {
      const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>' };
      m.onBeforeCompile(shader as never, undefined as never);
      expect(shader.fragmentShader).not.toMatch(/undefined|NaN|discard/);
      expect(shader.fragmentShader).not.toMatch(/\b(float|vec[234])\s+(patch|sample|filter|input|output|common|active|cast)\b/);
      expect(shader.fragmentShader).toMatch(/hullRough|craftWet/);
    }
  });
});
