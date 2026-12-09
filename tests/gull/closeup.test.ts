import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { vehicleGeometry } from '../../src/render/period/vehicles';
import { fitViewBill, VIEW_BILL_TILT, VIEW_BILL_TIP } from '../../src/gull/view/gullModel';
import { VIEW_BILL_LENGTH } from '../../src/gull/view/gullRig';
import { cleanSettings, DEFAULT_SETTINGS } from '../../src/gull/app/settings';

/** Gull Britannia (agent closeup): the things seen close to, held to their budgets and places. */
const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

describe('the street close to', () => {
  it('small vehicles: a near form with spokes, a far form a fraction of it', () => {
    const out: Record<string, [number, number]> = {};
    for (const id of ['bicycle', 'pram', 'handcart'] as const) {
      const near = tris(vehicleGeometry(id, false));
      const far = tris(vehicleGeometry(id, true));
      out[id] = [near, far];
      expect(near).toBeLessThan(4200);
      expect(far).toBeLessThan(near / 2.5);
      expect(far).toBeLessThan(700);
    }
    console.log('triangles near/far', JSON.stringify(out));
  });
  it('a bicycle stands on its wheels and keeps its size', () => {
    const g = vehicleGeometry('bicycle', false);
    g.computeBoundingBox();
    const b = g.boundingBox!;
    expect(b.min.y).toBeGreaterThanOrEqual(-0.001);
    expect(b.max.y).toBeLessThan(1.15);
    expect(b.max.z - b.min.z).toBeLessThan(1.95);
    expect(b.max.x - b.min.x).toBeLessThan(0.62);
  });
});

describe('the first-person bill', () => {
  it('sits in the lowest part of the picture at any field of view, its base below the frame', () => {
    for (const fov of [55, 70, 95]) {
      const p = fitViewBill(new THREE.Vector3(), fov);
      const half = (fov * Math.PI) / 360;
      const base = Math.atan2(-p.y, -p.z);
      const tip = new THREE.Vector3(0, Math.sin(VIEW_BILL_TILT), -Math.cos(VIEW_BILL_TILT)).multiplyScalar(VIEW_BILL_LENGTH).add(p);
      const tipAngle = Math.atan2(-tip.y, -tip.z);
      expect(base).toBeGreaterThan(half);
      expect(tipAngle).toBeCloseTo(VIEW_BILL_TIP * half, 4);
      // In front of the near plane (0.05 m).
      expect(-p.z).toBeGreaterThan(0.06);
    }
  });
  it('can be hidden, and is shown by default', () => {
    expect(DEFAULT_SETTINGS.showBill).toBe(true);
    expect(cleanSettings({ showBill: false }).showBill).toBe(false);
    expect(cleanSettings({ showBill: 'no' }).showBill).toBe(true);
  });
});
