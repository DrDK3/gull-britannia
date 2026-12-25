import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crowdPropsGeometry } from '../../src/render/period/crowdProps';
import { GLASSES_HUNG, HELD, HeldProps, type HeldPlan } from '../../src/render/period/heldProps';
import type { CrowdProp } from '../../src/render/period/crowd';

/**
 * (the lead, O-79's last part) What is carried in the hand goes with whoever carries it: a clipboard, a permit, a cup,
 * a cornet and field glasses are set again where their holder is drawn, turned as he is turned, and are not left in
 * the air where he was facing.
 */

const material = new THREE.MeshBasicMaterial();
const plan: (HeldPlan & { group: number })[] = [
  { id: 'clipboard', e: 10, n: 20, y: 3, yaw: Math.PI / 2, scale: 1.05, group: 1 },
  { id: 'glasses', e: -40, n: 5, y: 12, yaw: 0, scale: 0.95, group: 2 },
  { id: 'cup', e: 0, n: 0, y: 2, yaw: Math.PI, scale: 1, group: 3 },
];

function box(g: THREE.BufferGeometry): THREE.Box3 {
  g.computeBoundingBox();
  return g.boundingBox!;
}

describe('things in the hand', () => {
  it('are what a hand carries, and nothing that stands on the ground', () => {
    // (standing) A basket on the arm and a fisherman's rod too, since people's hands move (src/render/idle.ts).
    expect([...HELD].sort()).toEqual(['basket', 'clipboard', 'cone', 'cup', 'glasses', 'permit', 'rod']);
    for (const id of ['bucket', 'case', 'dog', 'ball', 'crabline'] as const) expect(HELD.has(id)).toBe(false);
  });

  it('start exactly where the merged mesh had them', () => {
    const held = new HeldProps(plan, material, false);
    expect(held.count).toBe(3);
    expect(held.mesh.name).toBe('crowd-things'); // the bake leaves it out by this name
    plan.forEach((p, i) => {
      // The same thing alone in the old merged mesh (the `i`th of its list, so the same pick of colour and shape).
      const alone = crowdPropsGeometry([...plan.slice(0, i).map((q) => ({ ...q, id: 'ball' as const, e: 9000, n: 9000 })), p] as CrowdProp[], false)!;
      const b = new THREE.Box3();
      const pos = alone.getAttribute('position');
      for (let v = 0; v < pos.count; v++) if (Math.abs(pos.getX(v) - p.e) < 5) b.expandByPoint(new THREE.Vector3(pos.getX(v), pos.getY(v), pos.getZ(v)));
      const c = b.getCenter(new THREE.Vector3());
      const m = held.middle(i);
      expect(Math.hypot(m[0] - c.x, m[1] - c.y, m[2] - c.z)).toBeLessThan(1e-4);
    });
    expect(held.sets).toBe(0);
    const all = box(held.mesh.geometry);
    expect(all.min.x).toBeLessThan(-39);
    expect(all.max.x).toBeGreaterThan(9);
  });

  it('turn with their holder: the clipboard stays before him, at the same height and reach', () => {
    const held = new HeldProps(plan, material, false);
    const p = plan[0]!;
    const before = held.middle(0);
    // He faced east: the clipboard is east of him, in his right hand (south of his middle).
    expect(before[0] - p.e).toBeGreaterThan(0.3);
    expect(-before[2] - p.n).toBeLessThan(-0.1);
    const reach = Math.hypot(before[0] - p.e, -before[2] - p.n);
    // Turned right round to a gull in the west.
    held.place(0, p.e, p.y, -p.n, -Math.PI / 2, true);
    const after = held.middle(0);
    expect(after[0] - p.e).toBeLessThan(-0.3);
    expect(-after[2] - p.n).toBeGreaterThan(0.1);
    expect(Math.hypot(after[0] - p.e, -after[2] - p.n)).toBeCloseTo(reach, 4);
    expect(after[1]).toBeCloseTo(before[1], 4);
    expect(held.sets).toBe(1);
    // And the others have not moved.
    const fresh = new HeldProps(plan, material, false);
    expect(held.middle(1)).toEqual(fresh.middle(1));
    expect(held.middle(2)).toEqual(fresh.middle(2));
  });

  it('go with a holder who steps aside or stands up, and cost nothing while he keeps still', () => {
    const held = new HeldProps(plan, material, false);
    const p = plan[2]!;
    const before = held.middle(2);
    for (let k = 0; k < 50; k++) held.place(2, p.e, p.y, -p.n, p.yaw, true);
    expect(held.sets).toBe(0);
    held.place(2, p.e + 2, p.y + 0.4, -(p.n - 3), p.yaw, true);
    const after = held.middle(2);
    expect(after[0] - before[0]).toBeCloseTo(2, 5);
    expect(after[1] - before[1]).toBeCloseTo(0.4, 5);
    expect(after[2] - before[2]).toBeCloseTo(3, 5);
    expect(held.sets).toBe(1);
    // Letting go changes nothing for a cup: only field glasses have a strap.
    held.place(2, p.e + 2, p.y + 0.4, -(p.n - 3), p.yaw, false);
    expect(held.sets).toBe(1);
  });

  it('field glasses let go hang on their strap, and come back to the eyes', () => {
    const held = new HeldProps(plan, material, false);
    const p = plan[1]!;
    const eyes = held.middle(1);
    held.place(1, p.e, p.y, -p.n, p.yaw, false);
    const hung = held.middle(1);
    expect(eyes[1] - hung[1]).toBeCloseTo(GLASSES_HUNG.down * p.scale, 4);
    // He faces north (−z): in against the chest is towards +z.
    expect(hung[2] - eyes[2]).toBeCloseTo(GLASSES_HUNG.back * p.scale, 4);
    expect(hung[0]).toBeCloseTo(eyes[0], 4);
    // Still above the belt and before the body.
    expect(hung[1] - p.y).toBeGreaterThan(1.1 * p.scale);
    held.place(1, p.e, p.y, -p.n, p.yaw, true);
    expect(held.middle(1)[1]).toBeCloseTo(eyes[1], 5);
  });

  it('a thing whose holder is not drawn is not drawn, and is drawn again with him', () => {
    const held = new HeldProps(plan, material, false);
    const p = plan[0]!;
    const before = held.middle(0);
    held.hide(0);
    held.hide(0);
    expect(held.sets).toBe(1);
    // Every corner at one point: no triangle has any area.
    const a = held.mesh.geometry.getAttribute('position');
    const span = new THREE.Box3();
    // (the clipboard is the first range)
    const fresh = new HeldProps([plan[0]!], material, false);
    for (let v = 0; v < fresh.mesh.geometry.getAttribute('position').count; v++) span.expandByPoint(new THREE.Vector3(a.getX(v), a.getY(v), a.getZ(v)));
    expect(span.getSize(new THREE.Vector3()).length()).toBe(0);
    held.place(0, p.e, p.y, -p.n, p.yaw, true);
    const back = held.middle(0);
    for (let k = 0; k < 3; k++) expect(back[k]).toBeCloseTo(before[k]!, 5);
  });

  // (standing) What the hand does is done to the thing in it (src/render/idle.ts carryInto).
  it('go with the hand: nothing moved is where it was, a hand up is a thing up by the holder’s stature, and a rod stays laid', () => {
    const list: HeldPlan[] = [plan[0]!, { id: 'rod', e: 5, n: 5, y: 1, yaw: 1, scale: 1 }];
    const held = new HeldProps(list, material, false);
    const p = plan[0]!;
    const still = Float64Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
    const was = held.middle(0);
    held.place(0, p.e, p.y, -p.n, p.yaw, true, still);
    held.middle(0).forEach((v, k) => expect(v).toBeCloseTo(was[k]!, 5));
    const up = still.slice();
    up[10] = 0.2;
    held.place(0, p.e, p.y, -p.n, p.yaw, true, up);
    expect(held.middle(0)[1] - was[1]).toBeCloseTo(0.2 * p.scale, 5);
    const n = held.sets;
    held.place(0, p.e, p.y, -p.n, p.yaw, true, up.slice());
    expect(held.sets).toBe(n);
    held.place(0, p.e, p.y, -p.n, p.yaw, true);
    held.middle(0).forEach((v, k) => expect(v).toBeCloseTo(was[k]!, 5));
    // The fisherman turns to a gull: his rod is where it was.
    const rod = held.middle(1);
    held.place(1, 5, 1, -5, 2.5, false);
    expect(held.middle(1)).toEqual(rod);
    held.place(1, 5, 1, -5, 1, true, up);
    held.place(1, 5, 1, -5, 2.5, false);
    held.middle(1).forEach((v, k) => expect(v).toBeCloseTo(rod[k]!, 5));
  });

  it('normals turn with the thing', () => {
    const held = new HeldProps([plan[0]!], material, false);
    const p = plan[0]!;
    const n0 = Array.from(held.mesh.geometry.getAttribute('normal').array as Float32Array);
    held.place(0, p.e, p.y, -p.n, p.yaw + Math.PI, true);
    const n1 = held.mesh.geometry.getAttribute('normal').array as Float32Array;
    for (let v = 0; v < n0.length / 3; v++) {
      expect(n1[v * 3]).toBeCloseTo(-n0[v * 3]!, 5);
      expect(n1[v * 3 + 1]).toBeCloseTo(n0[v * 3 + 1]!, 5);
      expect(n1[v * 3 + 2]).toBeCloseTo(-n0[v * 3 + 2]!, 5);
      expect(Math.hypot(n1[v * 3]!, n1[v * 3 + 1]!, n1[v * 3 + 2]!)).toBeCloseTo(1, 4);
    }
  });
});
