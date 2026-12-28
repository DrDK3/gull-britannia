import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DECK_SHADOW_M, DeckLoad, type DeckLayout } from '../../src/render/deckLoad';

// (review 8, Y-11) A ferry's deck draws only the cars and people that are shown. Hidden, they were instances of no
// size, drawn all the same: half of every deck's cars (the set ashore) in the view and in the shadow map, wherever the
// ferry was, and the lower preset at the Lower Ferry stood at 99.9 per cent of its triangle cap.

const layout: DeckLayout = {
  deckY: 1,
  deckL: 39,
  lanes: [-2.0, 0.4, 2.8].map((x) => ({ x, z: [-17.5, -12.5, -7.5, 7.5, 12.5, 17.5] })),
  walks: [{ x: 4.3, y: 0 }, { x: -3.5, y: 0 }],
};

const meshes = (d: DeckLoad, prefix: string) => d.group.children.filter((c): c is THREE.InstancedMesh => c instanceof THREE.InstancedMesh && c.name.startsWith(prefix));
const drawn = (d: DeckLoad, prefix: string) => meshes(d, prefix).reduce((a, m) => a + m.count, 0);
const colourAt = (m: THREE.InstancedMesh, i: number) => {
  const c = new THREE.Color();
  m.getColorAt(i, c);
  return c.getHex();
};

describe('a ferry deck’s load', () => {
  it('under way draws the set aboard and nothing of the set ashore', () => {
    const d = new DeckLoad(layout, 11);
    for (const set of [0, 1] as const) {
      d.update({ set }, false, 1, 1, false);
      const want = d.count(set);
      expect(want.cars).toBeGreaterThan(8);
      // (trifles) One mesh a type, paint, chrome and panes: each draws every car of the set once.
      expect(drawn(d, 'deck-cars-')).toBe(want.cars);
      for (const m of meshes(d, 'deck-cars-')) expect(Object.keys(m.geometry.attributes)).toEqual(expect.arrayContaining(['aPaint', 'aFinish', 'color']));
      expect(drawn(d, 'deck-people-')).toBe(want.people);
    }
  });

  it('at a slip before the ramp is down draws nobody, and half way through the change some of each set', () => {
    const d = new DeckLoad(layout, 11);
    d.update({ set: 0 }, true, 1, 1, false);
    expect(drawn(d, 'deck-')).toBe(0);
    // Twelve seconds after she stops: the first lanes are driving off, nobody of the other set is aboard yet.
    d.update({ set: 0, since: 12, left: 200 }, true, 1, 1, false);
    const early = drawn(d, 'deck-cars-');
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThanOrEqual(d.count(0).cars);
    // Just before she leaves: the other set is in its places.
    d.update({ set: 0, since: 190, left: 10 }, true, 1, 1, false);
    expect(drawn(d, 'deck-cars-')).toBe(d.count(1).cars);
  });

  it('a car keeps its paint whichever place of the mesh it is drawn from', () => {
    const d = new DeckLoad(layout, 11);
    const paints = (set: 0 | 1) => {
      d.update({ set }, false, 1, 1, false);
      return meshes(d, 'deck-cars-')
        .map((m) => Array.from({ length: m.count }, (_, i) => colourAt(m, i)).join());
    };
    const a0 = paints(0);
    const b = paints(1);
    const a1 = paints(0);
    expect(a1).toEqual(a0);
    // The two sets are not the same cars (the seed gives them different paint somewhere).
    expect(b).not.toEqual(a0);
  });

  it('casts shadows only when told the camera is near', () => {
    const d = new DeckLoad(layout, 11);
    d.update({ set: 0 }, false, 1, 1, false);
    d.castShadows(false);
    expect(meshes(d, 'deck-cars-').every((m) => !m.castShadow)).toBe(true);
    d.castShadows(true);
    expect(meshes(d, 'deck-cars-').every((m) => m.castShadow)).toBe(true);
    expect(DECK_SHADOW_M).toBeGreaterThanOrEqual(100);
  });
});
