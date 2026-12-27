// (agent trifles) What the town puts in the air: a few chimneys, the tank, wheels on a wet road (src/gull/view/townAir.ts).
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DUSTY_UNDER, TownAir, isLit, type AirNow, type Goer, type Stack } from '../../src/gull/view/townAir';

const stacks: Stack[] = Array.from({ length: 900 }, (_, i) => ({ at: [(i % 30) * 9, Math.floor(i / 30) * 9] as const, top: 14 }));
const goer = (v: number, over: Partial<Goer> = {}): Goer => ({ active: true, kind: 'car', radius: 2.1, pose: { e: 0, n: 0, h: 4, heading: 0 }, vel: { e: 0, n: v }, ...over });
const now = (o: Partial<AirNow> = {}): AirNow => ({ t: 60, still: false, wind: { x: 3, z: -2 }, wet: 0, level: 0, eye: new THREE.Vector3(8, 6, 12), ...o });
/** Where the puffs lie: x, y, z, the radius. */
const laid = (a: TownAir) => {
  const m = a.puffs.mesh;
  const f = m.instanceMatrix.array as Float32Array;
  return Array.from({ length: m.count }, (_, i) => ({ r: f[i * 16]!, x: f[i * 16 + 12]!, y: f[i * 16 + 13]!, z: f[i * 16 + 14]! }));
};

describe('the town’s air', () => {
  it('a few chimneys smoke, chosen by their place, and the same few whatever the list’s order', () => {
    const a = new TownAir(stacks);
    expect(a.fires.length).toBeGreaterThan(stacks.length / 30);
    expect(a.fires.length).toBeLessThan(stacks.length / 8);
    const b = new TownAir([...stacks].reverse());
    expect(b.fires.map((s) => s.at.join()).sort()).toEqual(a.fires.map((s) => s.at.join()).sort());
    expect(a.fires.every(isLit)).toBe(true);
  });
  it('smoke leaves the pot, goes down the wind and never has a gap in it', () => {
    const s = stacks.find(isLit)!;
    const a = new TownAir([s]);
    a.sync(now({ eye: new THREE.Vector3(s.at[0] + 20, 14, -s.at[1]) }), []);
    const p = laid(a).sort((q, r) => q.r - r.r);
    expect(p.length).toBeGreaterThanOrEqual(5);
    expect(p[0]!.y).toBeGreaterThan(13.9);
    const last = p.at(-1)!;
    expect(last.x - s.at[0]).toBeGreaterThan(8);
    expect(-s.at[1] - last.z).toBeGreaterThan(4);
    expect(last.y).toBeGreaterThan(p[0]!.y);
    // Each is drawn out half way to the next at least.
    for (let i = 1; i < p.length; i++) {
      const gap = Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.y - p[i - 1]!.y, p[i]!.z - p[i - 1]!.z);
      expect(gap).toBeLessThan(2 * (p[i]!.r + p[i - 1]!.r) + 2 * 3.6 * 1.4 * 0.62);
    }
  });
  it('stands still under reduced motion', () => {
    const s = stacks.find(isLit)!;
    const a = new TownAir([s]);
    const eye = new THREE.Vector3(s.at[0] + 20, 14, -s.at[1]);
    a.sync(now({ still: true, t: 10, eye }), []);
    const one = laid(a);
    a.sync(now({ still: true, t: 19.3, eye }), []);
    expect(laid(a)).toEqual(one);
  });
  it('the tank’s tracks lift dust off a dry road and none off a wet one, and never to a man’s eye', () => {
    const a = new TownAir([]);
    const tank = goer(4, { radius: 3.5 });
    a.sync(now(), [], tank);
    const dry = laid(a);
    a.sync(now({ wet: 0.7 }), [], tank);
    const wet = laid(a);
    expect(dry.length).toBeGreaterThan(wet.length + 8);
    expect(DUSTY_UNDER).toBeGreaterThan(0);
    // The dust is what lies low; the exhaust is over the engine's deck.
    for (const p of dry.filter((q) => !wet.some((w) => w.x === q.x && w.z === q.z))) expect(p.y + p.r).toBeLessThan(4 + 1.45);
    // Standing, it has its engine running and no dust.
    a.sync(now(), [], goer(0, { radius: 3.5 }));
    expect(laid(a).length).toBe(wet.length);
  });
  it('a wheel throws water on a wet road only, and only of the nearest few', () => {
    const a = new TownAir([]);
    const road = Array.from({ length: 12 }, (_, i) => goer(8, { pose: { e: i * 5, n: 0, h: 4, heading: 0 } }));
    a.sync(now(), road);
    expect(a.puffs.count).toBe(0);
    a.sync(now({ wet: 1 }), road);
    expect(a.puffs.count).toBeGreaterThan(8);
    expect(a.puffs.count).toBeLessThanOrEqual(32);
    for (const p of laid(a)) expect(p.y).toBeLessThan(5);
  });
});
