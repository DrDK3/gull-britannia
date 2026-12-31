/**
 * The Examiner's raft (src/gull/view/examRaft.ts) against what is solid of it (src/gull/game/exercise.ts RAFT): a deck
 * and a seat drawn where a gull stands, the chair facing the ship, the flag over it, in one piece and within its weight.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RAFT } from '../../src/gull/game/exercise';
import type { Prop } from '../../src/gull/game/mission';
import { examRaft } from '../../src/gull/view/examRaft';
import { looseClusters } from './looseParts';

const g = examRaft({ data: { sternX: 3, sternY: 3.9, sternZ: -4, flagTo: 0 } } as unknown as Prop);
const [body, flag] = g.children as THREE.Mesh[];
const both = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
const topAt = (x: number, z: number): number =>
  new THREE.Raycaster(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0)).intersectObject(new THREE.Mesh(body!.geometry, both))[0]?.point.y ?? -9;

describe('the Examiner’s raft, as drawn', () => {
  it('is one mesh and a flag, in one piece, and light', () => {
    expect(g.children).toHaveLength(2);
    expect(looseClusters([body!.geometry], 0.03)).toEqual([]);
    expect(body!.geometry.getAttribute('position').count / 3).toBeLessThan(6000);
  });

  it('has its deck and its seat at their solids’ tops, and the back of the chair away from the ship', () => {
    for (const [x, z] of [[0, -1.2], [0.3, 0.9], [-1.1, 0.4], [1.1, -0.5]] as const) expect(Math.abs(topAt(x, z) - RAFT.top)).toBeLessThan(0.02);
    for (const [x, z] of [[0, 0], [0.2, -0.2], [-0.2, 0.1]] as const) expect(Math.abs(topAt(x, z) - RAFT.seat)).toBeLessThan(0.02);
    expect(RAFT.backZ).toBeGreaterThan(0); // (−z is towards her.)
    expect(Math.abs(topAt(0, RAFT.backZ) - RAFT.back)).toBeLessThan(0.04);
  });

  it('flies its flag at the staff’s head, down the wind', () => {
    const b = new THREE.Box3().setFromObject(flag!);
    expect(b.max.y).toBeLessThan(RAFT.flag.h + 0.01);
    expect(b.min.y).toBeGreaterThan(RAFT.back);
    // (To 0 is towards her bows: −z.)
    expect(b.min.z).toBeLessThan(RAFT.flag.z - 0.7);
    expect(b.max.z).toBeLessThan(RAFT.flag.z + 0.1);
  });
});
