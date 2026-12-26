import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SPECIES, type Creature } from '../../src/gull/game/wildlife';
import { BIRDS } from '../../src/gull/view/fauna/birds';
import { FaunaBatch, MAX_BONES } from '../../src/gull/view/fauna/faunaBatch';
import { FAUNA_MESH, FAUNA_POOLS, faunaRange, isDrawnHere, shapeOf } from '../../src/gull/view/fauna/faunaView';
import { GULL_SIZE, plumage } from '../../src/gull/view/fauna/flockPlumage';
import { gullGeometry } from '../../src/gull/view/gullModel';
import { rigMaterial } from '../../src/gull/view/rig';
import { BREEDS, DogTails, streetDog } from '../../src/render/period/streetDog';
import { crowdPropsGeometry, DOG_AT } from '../../src/render/period/crowdProps';

const like = (species: string, state: string, look = 0.2): Creature => ({ id: species, species, pos: { e: 0, n: 0, h: 0 }, yaw: 0, state, phase: 0, size: 1, look });

describe('the wildlife as drawn (O-113)', () => {
  it('draws every species of the registry, here or in the flock, near and far, whatever the preset', () => {
    for (const s of SPECIES) {
      if (s.id in GULL_SIZE) continue;
      expect(isDrawnHere(s.id), s.id).toBe(true);
      for (const look of [0.2, 0.5, 0.8, 0.95]) for (const state of s.id in BIRDS ? ['perched', 'flying'] : ['walking']) {
        const near = shapeOf(like(s.id, state, look), true).geo!;
        const far = shapeOf(like(s.id, state, look), false).geo!;
        const [pn, pf] = FAUNA_POOLS;
        expect(near.position.length / 3, s.id).toBeLessThanOrEqual(pn.verts);
        expect(near.index.length / 3, s.id).toBeLessThanOrEqual(pn.tris);
        expect(far.position.length / 3, s.id).toBeLessThanOrEqual(pf.verts);
        expect(far.index.length / 3, s.id).toBeLessThanOrEqual(pf.tris);
        expect(near.def.count).toBeLessThanOrEqual(MAX_BONES);
        for (const x of near.position) expect(Number.isFinite(x)).toBe(true);
      }
      expect(faunaRange(s.size)).toBeGreaterThanOrEqual(110);
    }
  });

  it('is one mesh in the rigs’ own material, and only what is shown is in its index', () => {
    const b = new FaunaBatch(FAUNA_POOLS, FAUNA_MESH);
    expect(b.mesh.material).toBe(rigMaterial());
    const far = shapeOf(like('pigeon', 'perched'), false).geo!;
    const near = shapeOf(like('pigeon', 'perched'), true).geo!;
    // The far shapes leave the near slots alone.
    const small = Array.from({ length: FAUNA_POOLS[1].slots }, () => b.take(far)!);
    expect(small.every((s) => s.pool === 1)).toBe(true);
    const s = b.take(near)!;
    expect(s.pool).toBe(0);
    b.commit();
    expect(b.mesh.visible).toBe(false);
    expect(b.triangles).toBe(0);
    s.on = s.cast = true;
    (b as unknown as { dirty: boolean }).dirty = true;
    b.commit();
    expect(b.triangles).toBe(near.index.length / 3);
    b.dispose();
  });

  it('gives each gull of the flock its plumage: a black back, a chocolate hood, a brown young bird', () => {
    const g = gullGeometry('flock') as unknown as Parameters<typeof plumage>[0];
    const adult = plumage(g, { species: 'herring-gull', age: 'adult' });
    expect(Array.from(adult)).toEqual(Array.from(g.color));
    const share = (c: Float32Array, hex: number) => {
      const w = new THREE.Color(hex);
      let n = 0;
      for (let i = 0; i < c.length; i += 3) if (Math.abs(c[i]! - w.r) + Math.abs(c[i + 1]! - w.g) + Math.abs(c[i + 2]! - w.b) < 0.01) n++;
      return n;
    };
    expect(share(plumage(g, { species: 'great-black-backed-gull', age: 'adult' }), 0x22242a)).toBeGreaterThan(500);
    expect(share(plumage(g, { species: 'black-headed-gull', age: 'adult' }), 0x46281c)).toBeGreaterThan(20);
    expect(share(plumage(g, { species: 'herring-gull', age: 'first' }), 0x8a95a4)).toBe(0);
  });

  it('has four kinds of dog, and their tails wag about the root and nothing else moves', () => {
    expect(new Set(BREEDS.map((b) => b.kind)).size).toBe(4);
    for (const low of [false, true]) for (let k = 0; k < 8; k++) expect(streetDog(k, low).length).toBeGreaterThan(8);
    for (let k = 0; k < 4; k++) {
      // The dogs are dealt in turn: the last of k + 1 is the k-th kind.
      const all = Array.from({ length: k + 1 }, (_, i) => ({ id: 'dog' as const, e: i * 20, n: 0, y: 3, yaw: 0.8, scale: 1.02, group: 1 }));
      const geo = crowdPropsGeometry(all, false)!;
      const at = geo.getAttribute('position').array.slice() as Float32Array;
      const tails = new DogTails(geo, all.slice(k), DOG_AT);
      expect(tails.count).toBe(1);
      let most = 0;
      let moved = 0;
      for (let t = 0; t < 6; t += 0.05) {
        tails.wag(t, k * 20, 0);
        const now = geo.getAttribute('position').array as Float32Array;
        moved = 0;
        for (let i = 0; i < now.length; i += 3) {
          const d = Math.hypot(now[i]! - at[i]!, now[i + 1]! - at[i + 1]!, now[i + 2]! - at[i + 2]!);
          if (d > 0.002) moved++;
          most = Math.max(most, d);
        }
      }
      expect(most, `${k}`).toBeGreaterThan(0.02);
      expect(most, `${k}`).toBeLessThan(0.2);
      expect(moved).toBeLessThan(400);
    }
  });
});
