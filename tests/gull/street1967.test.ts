import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAR_SIZE, CAR_TRIM, carParts } from '../../src/render/carShape';
import { LOOKS, optionOf, personPartsGeometry } from '../../src/render/people';
import { FURNITURE, furnitureGeometry } from '../../src/render/period/furniture';
import { FERRY_QUEUES, KEEP_CLEAR, LISTED, clearOfMissions, ferryQueue, planStreet } from '../../src/render/period/street';
import { VEHICLES, vehicleGeometry, vehicleParts } from '../../src/render/period/vehicles';
import { StreetLife, type RoadsData } from '../../src/render/population';
import { createRng } from '../../src/sim/math/rng';
import { realTown } from './realtown';

const roads = JSON.parse(readFileSync(fileURLToPath(new URL('../../public/geo/roads.json', import.meta.url)), 'utf8')) as RoadsData;
const cars = VEHICLES.filter((v) => v.kind === 'car').map((v) => ({ id: v.id, weight: v.weight }));

describe('1967 vehicles', () => {
  it('builds every model near and far at its published size', () => {
    expect(VEHICLES.length).toBeGreaterThanOrEqual(27);
    expect(VEHICLES.filter((v) => v.kind === 'car').length).toBeGreaterThanOrEqual(12);
    for (const v of VEHICLES) {
      const near = vehicleGeometry(v.id, false);
      const far = vehicleGeometry(v.id, true);
      // handoff: (craft) mirrors on their arms are 'loose' parts (src/render/period/geom.ts Part.use): the size is the rest's.
      const b = new THREE.Box3();
      for (const p of vehicleParts(v.id, false)) if (p.use !== 'loose') b.union(new THREE.Box3().setFromBufferAttribute(p.geo.getAttribute('position') as THREE.BufferAttribute));
      const size = b.getSize(new THREE.Vector3());
      // Length along z, width across x (mirrors and the sidecar aside), height up y: within 12% (bumpers, plates).
      // handoff: (garrison) the tank's published length and height are its hull's and its turret roof's; with the gun
      // forward it is 9.2 m long, and its wireless aerial stands 4.65 m from the road.
      const L = v.id === 'tank' ? 9.2 : v.L;
      const H = v.id === 'tank' ? 4.65 : v.H;
      expect(size.z / L, `${v.id} length`).toBeGreaterThan(0.88);
      expect(size.z / L, `${v.id} length`).toBeLessThan(1.12);
      expect(size.y / H, `${v.id} height`).toBeGreaterThan(0.85);
      expect(size.y / H, `${v.id} height`).toBeLessThan(1.15);
      if (v.kind !== 'small') expect(Math.abs(size.x / v.W - 1), `${v.id} width`).toBeLessThan(0.12);
      expect(far.getAttribute('position').count, `${v.id} far is plainer`).toBeLessThanOrEqual(near.getAttribute('position').count);
      expect(near.getAttribute('aPaint')).toBeDefined();
    }
  });

  it('keeps carShape working for the ferries: four kinds, every role coloured', () => {
    for (const t of [0, 1, 2, 3] as const) {
      const parts = carParts(t, true);
      expect(parts.length).toBeGreaterThan(5);
      for (const p of parts) if (p.role !== 'body') expect(CAR_TRIM[p.role], p.role).toBeTypeOf('number');
      expect(CAR_SIZE[t].length).toBeGreaterThan(3);
      expect(CAR_SIZE[t].length).toBeLessThan(4.5);
    }
  });
});

describe('1967 street furniture', () => {
  it('builds every piece; the K6 kiosk is 2.5 m high on a 0.91 m square', () => {
    for (const f of FURNITURE) expect(furnitureGeometry(f.id).getAttribute('position').count, f.id).toBeGreaterThan(12);
    const k6 = furnitureGeometry('k6').boundingBox!.getSize(new THREE.Vector3());
    expect(k6.y).toBeGreaterThan(2.4);
    expect(k6.y).toBeLessThan(2.6);
    expect(k6.x).toBeGreaterThan(0.9);
    expect(k6.x).toBeLessThan(1.1);
  });

  it('puts the five listed K6 sites (six kiosks) where the listings put them', () => {
    const k6 = LISTED.filter((f) => f.id === 'k6');
    expect(k6.length).toBe(6);
    const near = (e: number, n: number) => k6.some((k) => Math.hypot(k.e - e, k.n - n) < 2);
    expect(near(-333.7, 422.2)).toBe(true);
    expect(near(-745.1, 299.0)).toBe(true);
    expect(near(-277.1, 123.3)).toBe(true);
    expect(near(480.5, -663.1)).toBe(true);
    expect(near(13.8, 38.8)).toBe(true);
  });
});

describe('the planned street', () => {
  const world = realTown();
  const ground = (e: number, n: number) => world.groundAt(e, n);
  const plan = planStreet(roads.roads, ground, createRng(99), cars);

  it('is the same each time (seeded)', () => {
    const again = planStreet(roads.roads, ground, createRng(99), cars);
    expect(again).toEqual(plan);
  });

  it('keeps parked vehicles and furniture off the missions’ places (the parade, tables, kitchens, stands)', () => {
    const listed = new Set(LISTED);
    for (const f of plan.furniture) if (!listed.has(f)) expect(clearOfMissions(f.e, f.n), `${f.id} at ${f.e.toFixed(1)}, ${f.n.toFixed(1)}`).toBe(true);
    for (const p of [...plan.parked, ...plan.buses]) expect(clearOfMissions(p.e, p.n), `${p.id} at ${p.e.toFixed(1)}, ${p.n.toFixed(1)}`).toBe(true);
    // The parade's road on the South Embankment (n 258-354) has no parked car, bin or lamp column at all.
    for (const p of [...plan.parked, ...plan.furniture.filter((f) => !listed.has(f))]) expect(p.e > -300 && p.e < -270 && p.n > 250 && p.n < 362, `${p.id} at ${p.n.toFixed(1)}`).toBe(false);
    expect(KEEP_CLEAR.length).toBeGreaterThan(5);
  });

  it('parks cars nose to the river on the Embankments, buses on the bus park, and nothing on top of anything else', () => {
    const embankment = plan.parked.filter((p) => p.e > -300 && p.e < -240 && ((p.n > 120 && p.n < 250) || (p.n > 420 && p.n < 640)));
    expect(embankment.length).toBeGreaterThan(15);
    expect(plan.buses.filter((b) => b.id === 'decker').length).toBe(2);
    expect(plan.buses.length).toBe(6);
    const all = [...plan.parked.filter((p) => p.id !== 'bicycle'), ...plan.buses];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(Math.hypot(all[i]!.e - all[j]!.e, all[i]!.n - all[j]!.n), `${all[i]!.id} and ${all[j]!.id}`).toBeGreaterThan(1.9);
  });

  it('runs telegraph wires between poles up the hill streets', () => {
    expect(plan.furniture.filter((f) => f.id === 'pole').length).toBeGreaterThan(8);
    expect(plan.wires.length).toBeGreaterThan(20);
  });
});

describe('the ferries in 1967', () => {
  it('has cars waiting at the Higher Ferry both sides and the Lower Ferry in Dartmouth, noses to the slip', () => {
    expect(FERRY_QUEUES.length).toBe(3);
    const world = realTown();
    const plan = planStreet(roads.roads, (e, n) => world.groundAt(e, n), createRng(99), cars);
    for (const q of FERRY_QUEUES) {
      const spots = ferryQueue(q);
      expect(spots.length, q.why).toBeGreaterThanOrEqual(3);
      const waiting = spots.filter((s) => plan.parked.some((p) => Math.hypot(p.e - s.e, p.n - s.n) < 0.01));
      expect(waiting.length, q.why).toBeGreaterThanOrEqual(3);
      const end = q.line[q.line.length - 1]!;
      const s0 = spots[0]!;
      const to = Math.atan2(end[0] - s0.e, end[1] - s0.n);
      expect(Math.abs(Math.atan2(Math.sin(to - s0.yaw), Math.cos(to - s0.yaw))), q.why).toBeLessThan(0.6);
    }
  });
});

describe('the townspeople of 1967', () => {
  it('has four civilian looks and the garrison off duty, each with three options the shader can show one at a time', () => {
    expect(LOOKS.length).toBe(5);
    for (let v = 0; v < 9; v++) {
      const g = v === 8 ? personPartsGeometry(0, 4) : personPartsGeometry(v);
      // The option is the z of `aKind` (the part, the role, the option).
      const opt = g.getAttribute('aKind');
      const seen = new Set<number>();
      for (let i = 0; i < opt.count; i++) seen.add(opt.getZ(i));
      // (O-39) The garrison has a fourth: the rifle, sling and pouch of a man on patrol (`ARMED_SEED`), worn over any of the three.
      expect([...seen].sort(), `look ${v}`).toEqual(v === 8 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]);
    }
    expect([optionOf(0.1), optionOf(0.5), optionOf(0.9)]).toEqual([1, 2, 3]);
    expect([optionOf(1.1), optionOf(1.5), optionOf(1.9)]).toEqual([1, 2, 3]);
  });
});

describe('StreetLife in 1967', () => {
  it('builds the whole street, draws every vehicle in one batch and moves it on', () => {
    for (const detail of ['high', 'low'] as const) {
      const life = new StreetLife({ roads, groundAt: () => 3, era: '1967', detail });
      const c = life.counts;
      // (movers) the same moving traffic on both presets: it is solid, and driven by the game.
      expect(c.cars).toBe(58);
      expect(c.parked).toBeGreaterThan(detail === 'low' ? 40 : 120);
      expect(c.furniture).toBeGreaterThan(40);
      expect(c.buses).toBe(6);
      const batches = life.fixed.children.filter((o) => (o as THREE.BatchedMesh).isBatchedMesh);
      expect(batches.map((b) => b.name)).toEqual(['cars']);
      const cam = new THREE.PerspectiveCamera();
      cam.position.set(-300, 20, -400);
      life.update(0, cam);
      life.update(0.5, cam);
      expect(life.fixed.getObjectByName('parked-buses')).toBeDefined();
      expect(life.fixed.getObjectByName('street-furniture')).toBeDefined();
    }
  });
});
