import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { growthAt, swardColour, TUFT_CLEAR_M, Tufts, TUFTS, type TuftRules } from '../../src/render/green/tufts';
import { GREEN_BOX } from '../../src/render/green/greenMask';

const FIELD: [number, number, number] = [96, 118, 62];
/** A flat field outside the streets' mask, green by the picture, with a road down it at e -1300. */
const field = (over: Partial<TuftRules> = {}): TuftRules => ({
  groundAt: () => 40,
  pixel: () => FIELD,
  wood: () => 0,
  mask: new Uint8Array(GREEN_BOX.nx * GREEN_BOX.ny * 4).map((_, i) => (i % 4 === 3 ? 255 : 0)),
  onRoad: (e) => Math.abs(e + 1300) < 2,
  bare: () => false,
  ...over,
});
const tufts = (r: TuftRules, low = false) => new Tufts(r, new THREE.MeshStandardMaterial(), low, () => true);
const places = (t: Tufts) => Array.from({ length: t.drawn }, (_, k) => [t.mesh.instanceMatrix.array[k * 16 + 12]!, -t.mesh.instanceMatrix.array[k * 16 + 14]!] as const);

describe('grass that stands up (canopy)', () => {
  it('stands on a field about the eye, within its reach and its numbers, none on a road', () => {
    for (const low of [false, true]) {
      const t = tufts(field(), low);
      t.update(new THREE.Vector3(-1302, 41, 800), Infinity, []);
      expect(t.drawn).toBeGreaterThan(40);
      expect(t.drawn).toBeLessThan(low ? TUFTS.low.most : TUFTS.high.most);
      for (const [e, n] of places(t)) {
        expect(Math.hypot(e + 1302, n + 800)).toBeLessThan((low ? TUFTS.low : TUFTS.high).gone + 1);
        expect(Math.abs(e + 1300)).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('is the same grass whichever way the eye came', () => {
    const a = tufts(field());
    a.update(new THREE.Vector3(-1200, 41, 800), Infinity, []);
    const b = tufts(field());
    b.update(new THREE.Vector3(-1190, 41, 807), Infinity, []);
    b.update(new THREE.Vector3(-1200, 41, 800), Infinity, []);
    expect(places(b)).toEqual(places(a));
  });

  it('lies down about a thing the player must see, and goes when the eye is up in the air', () => {
    const t = tufts(field());
    t.update(new THREE.Vector3(-1200, 41, 800), Infinity, [[-1201, -801]]);
    expect(t.drawn).toBeGreaterThan(40);
    for (const [e, n] of places(t)) expect(Math.hypot(e + 1201, n + 801)).toBeGreaterThanOrEqual(TUFT_CLEAR_M - 1e-4);
    t.update(new THREE.Vector3(-1200, 60, 800), Infinity, []);
    expect(t.mesh.visible).toBe(false);
  });

  it('none on a mown lawn, a building, the foreshore or a bank too steep; bracken in a wood', () => {
    const lawn = field();
    lawn.mask.forEach((_, i) => { if (i % 4 === 0) lawn.mask[i] = 255; });
    expect(growthAt(lawn, -1200, -800)).toBeUndefined();
    expect(growthAt(field({ bare: () => true }), -1200, -800)).toBeUndefined();
    expect(growthAt(field({ groundAt: () => 3 }), -1200, -800)).toBeUndefined();
    expect(growthAt(field({ groundAt: (e) => 1300 + e }), -1200, -800)).toBeUndefined();
    const wood = Array.from({ length: 200 }, (_, k) => growthAt(field({ wood: () => 1 }), -1200 + k * 1.3, -800)).filter((x) => x);
    expect(wood.length).toBeGreaterThan(20);
    expect(wood.every((x) => x!.bracken)).toBe(true);
  });

  it('takes the colour of the turf under it: greener than it is red, and no darker than the ground is painted', () => {
    const [r, g, b] = swardColour(FIELD);
    expect(g).toBeGreaterThan(r);
    expect(r).toBeGreaterThan(b);
    expect(g).toBeGreaterThan(0.03);
  });
});
