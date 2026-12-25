import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { notParked, REST_MAX, REST_OFF, REST_TIP, restOn, wheelsOf } from '../../src/render/period/street';

/**
 * A parked car rests on the road under its wheels (the owner, 9 December: "cars seem to have tyres embedded in
 * parking spaces"). Drawn level at the height under its middle, a car on one of Dartmouth's hills had one axle in
 * the tar and the other in the air.
 */

/** Where the four wheels touch (east, north, height), for a vehicle posed as the street poses it. */
function contacts(e: number, n: number, yaw: number, rest: { h: number; pitch: number; roll: number }, halfBase: number, halfTrack: number): { e: number; n: number; h: number }[] {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(e, rest.h, -n), new THREE.Quaternion().setFromEuler(new THREE.Euler(rest.pitch, -yaw, rest.roll, 'YXZ')), new THREE.Vector3(1, 1, 1));
  const out: { e: number; n: number; h: number }[] = [];
  // The nose is to -z and the right side is +x (src/render/period/geom.ts).
  for (const f of [1, -1]) for (const r of [1, -1]) {
    const v = new THREE.Vector3(r * halfTrack, 0, -f * halfBase).applyMatrix4(m);
    out.push({ e: v.x, n: -v.z, h: v.y });
  }
  return out;
}

describe('a vehicle at rest on the street', () => {
  const { halfBase, halfTrack } = wheelsOf(3.76, 1.55);

  it('stands level on level ground, at the ground', () => {
    const rest = restOn(() => 4.2, -300, 400, 1.1, halfBase, halfTrack);
    expect(rest.h).toBeCloseTo(4.2, 6);
    expect(rest.pitch).toBeCloseTo(0, 6);
    expect(rest.roll).toBeCloseTo(0, 6);
  });

  it('has all four wheels on a hill, whichever way it faces', () => {
    // A street climbing 1 in 5 to the north-east, with a crossfall.
    const hill = (e: number, n: number) => 10 + 0.14 * e + 0.14 * n + 0.03 * (e - n);
    for (const yaw of [0, 0.7, 1.9, 3.3, 4.6, 5.9]) {
      const rest = restOn(hill, 12, -7, yaw, halfBase, halfTrack);
      for (const c of contacts(12, -7, yaw, rest, halfBase, halfTrack)) expect(Math.abs(c.h - hill(c.e, c.n))).toBeLessThan(0.012);
    }
    // Drawn level at the height under its middle, as it was, an axle was 0.2 m out.
    const yaw = Math.PI / 4;
    const level = { h: hill(12, -7), pitch: 0, roll: 0 };
    const worst = Math.max(...contacts(12, -7, yaw, level, halfBase, halfTrack).map((c) => Math.abs(c.h - hill(c.e, c.n))));
    expect(worst).toBeGreaterThan(0.2);
  });

  it('points its nose up the hill and its high side up the crossfall', () => {
    const north = restOn((_e, n) => 0.1 * n, 0, 0, 0, halfBase, halfTrack);
    expect(north.pitch).toBeCloseTo(Math.atan(0.1), 6);
    expect(north.roll).toBeCloseTo(0, 6);
    const across = restOn((e) => 0.05 * e, 0, 0, 0, halfBase, halfTrack);
    expect(across.pitch).toBeCloseTo(0, 6);
    expect(across.roll).toBeCloseTo(Math.atan(0.05), 6);
    const down = restOn((_e, n) => 0.1 * n, 0, 0, Math.PI, halfBase, halfTrack);
    expect(down.pitch).toBeCloseTo(-Math.atan(0.1), 6);
  });

  it('has no wheel under the ground with a kerb under one of them', () => {
    // A 0.12 m kerb under the front right wheel only.
    const yaw = 0;
    const kerb = (e: number, n: number) => (e > 0.4 && n > 0.5 ? 0.12 : 0);
    const rest = restOn(kerb, 0, 0, yaw, halfBase, halfTrack);
    for (const c of contacts(0, 0, yaw, rest, halfBase, halfTrack)) expect(c.h - kerb(c.e, c.n)).toBeGreaterThan(-0.005);
    expect(rest.h).toBeLessThan(0.08);
  });

  it('is never drawn on its nose: a wall under a wheel does not stand it up', () => {
    const wall = (_e: number, n: number) => (n > 0.5 ? 6 : 0);
    const rest = restOn(wall, 0, 0, 0, halfBase, halfTrack);
    expect(rest.pitch).toBeLessThanOrEqual(REST_MAX);
  });

  it('knows a place that is not one to park: a wheel over the quay\'s edge', () => {
    // On a hill and with a kerb under a wheel, every wheel is where the road is.
    const hill = (e: number, n: number) => 10 + 0.2 * n + 0.04 * e;
    expect(restOn(hill, 3, 4, 0.4, halfBase, halfTrack).off).toBeLessThan(0.01);
    const kerb = (e: number, n: number) => (e > 0.4 && n > 0.5 ? 0.12 : 0);
    expect(restOn(kerb, 0, 0, 0, halfBase, halfTrack).off).toBeLessThan(0.1);
    // The Boat Float's wall runs under the van: its back wheels are over the basin, 2.4 m down.
    const quay = (_e: number, n: number) => (n < -0.6 ? 0.2 : 2.6);
    expect(restOn(quay, 0, 0, 0, halfBase, halfTrack).off).toBeGreaterThan(REST_OFF);
    // One wheel only over the edge.
    const corner = (e: number, n: number) => (e > 0.3 && n < -0.6 ? 0.2 : 2.6);
    expect(restOn(corner, 0, 0, 0, halfBase, halfTrack).off).toBeGreaterThan(REST_OFF);
  });

  it('knows a car laid over on its side is not parked, and a street\'s fall along it is', () => {
    // (the lead, O-109) Two wheels up a bank: every wheel on the ground, and the car 14 degrees over.
    const bank = (e: number) => 0.25 * e;
    const over = restOn(bank, 0, 0, 0, halfBase, halfTrack);
    expect(over.off).toBeLessThan(0.01);
    expect(Math.abs(over.roll)).toBeGreaterThan(REST_TIP);
    expect(notParked({ off: over.off, tip: over.roll })).toBe(true);
    // The same fall along the car is a hill, and Dartmouth parks on those.
    const hill = (_e: number, n: number) => 0.25 * n;
    const up = restOn(hill, 0, 0, 0, halfBase, halfTrack);
    expect(Math.abs(up.pitch)).toBeGreaterThan(REST_TIP);
    expect(notParked({ off: up.off, tip: up.roll })).toBe(false);
    // A camber is no tip, a wheel over the quay still is no place, and a bicycle's lean on a wall is not the ground's.
    expect(notParked({ off: 0, tip: 0.08 })).toBe(false);
    expect(notParked({ off: REST_OFF + 0.01, tip: 0 })).toBe(true);
    expect(notParked({ off: 0 })).toBe(false);
  });

  it('a two-wheeler takes the pitch of the street and no roll', () => {
    const w = wheelsOf(1.8, 0.6, true);
    expect(w.halfTrack).toBe(0);
    const rest = restOn((e, n) => 0.1 * n + 0.3 * e, 0, 0, 0, w.halfBase, w.halfTrack);
    expect(rest.pitch).toBeCloseTo(Math.atan(0.1), 6);
    expect(rest.roll).toBe(0);
  });
});
