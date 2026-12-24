/** (loadtime) What the title does not show is made after it (src/render/later.ts), and comes out the same. */
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { flushLater, holdBack, later, laterLeft, pumpLater } from '../../src/render/later';
import { Fleet } from '../../src/render/period/fleet';
import type { VehicleId } from '../../src/render/period/vehicles';

const IDS: VehicleId[] = ['bicycle', 'tank', 'combo'];

function fleet(): Fleet {
  const f = new Fleet(IDS, 8);
  for (const id of IDS) f.set(f.add(id, 0x336699), new THREE.Matrix4());
  return f;
}
const vertices = (f: Fleet) => f.mesh.geometry.getAttribute('position').count;
/** Which model each vehicle is drawn with from close to, by its number of vertices. */
const drawn = (f: Fleet) => {
  f.lod(new THREE.Vector3());
  return IDS.map((_, i) => f.mesh.getGeometryRangeAt(f.mesh.getGeometryIdAt(i))!.vertexCount);
};

afterEach(() => {
  flushLater();
  holdBack(false);
});

describe('what is made after the title', () => {
  it('is made at once for everyone but the game', () => {
    const made: string[] = [];
    later('a', function* () {
      made.push('a1');
      yield;
      made.push('a2');
    });
    expect(made).toEqual(['a1', 'a2']);
    expect(laterLeft()).toEqual([]);
  });

  it('is held back for the game, made a step at a time in order, and all of it when flushed', () => {
    holdBack(true);
    const made: string[] = [];
    for (const n of ['a', 'b', 'c']) {
      later(n, function* () {
        made.push(`${n}1`);
        yield;
        made.push(`${n}2`);
      });
    }
    expect(made).toEqual([]);
    expect(pumpLater(0)).toBe(true);
    expect(made).toEqual(['a1']);
    flushLater();
    expect(made).toEqual(['a1', 'a2', 'b1', 'b2', 'c1', 'c2']);
    expect(pumpLater(0)).toBe(false);
  });

  it('leaves a vehicle plain close to until its near model is made, and then the same as if made at once', () => {
    const whole = fleet();
    const near = drawn(whole);
    holdBack(true);
    const held = fleet();
    expect(vertices(held)).toBeLessThan(vertices(whole) / 2);
    const plain = drawn(held);
    plain.forEach((n, i) => expect(n, IDS[i]).toBeLessThan(near[i]!));
    flushLater();
    expect(vertices(held)).toBe(vertices(whole));
    expect(drawn(held)).toEqual(near);
    expect(held.mesh.geometry.getAttribute('position').array).toEqual(whole.mesh.geometry.getAttribute('position').array);
  });
});
