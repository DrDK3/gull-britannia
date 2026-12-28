import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PANE, SOLID_TONE, mergeParts } from '../../src/render/period/geom';
import { Fleet } from '../../src/render/period/fleet';
import { SITTERS, aboard, seatsOf } from '../../src/render/period/inside';
import { busAboard } from '../../src/render/period/busGlass';
import { VEHICLE, VEHICLES, cabOf, insideGeometry, sitterGeometry, vehicleGeometry, vehicleInside, vehicleParts, vehicleShapeGeometry, type VehicleId } from '../../src/render/period/vehicles';

/** Gull Britannia: (windscreen; the owner: "Please improve graphics for car windows") what is behind a road vehicle's glass. */
const tris = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3;
const CABS = VEHICLES.filter((v) => cabOf(v.id));
/** An inside, and a sitter, may take this many triangles; a street has some twenty near vehicles at most in a frame. */
const INSIDE_CAP = 1500;
const SITTER_CAP = 1300;
/** What has an inside. The rest have a solid pane by the same law of light. */
const SEEN_INTO: readonly VehicleId[] = ['ado16', 'minor', 'traveller', 'anglia', 'mini', 'cortina', 'farina', 'minx', 'imp', 'herald', 'victor', 'rover', 'minorvan', 'bedford', 'thames', 'flatbed', 'coal', 'landrover', 'zil6', 'zilbox', 'gaz66', 'gaz69'];

describe('a car is seen into', () => {
  it('every one of these has an inside, under its cap', () => {
    expect(CABS.map((v) => v.id)).toEqual(expect.arrayContaining([...SEEN_INTO]));
    for (const v of CABS) expect(tris(insideGeometry(v.id)), v.id).toBeLessThan(INSIDE_CAP);
    for (const s of SITTERS) expect(tris(sitterGeometry(s)), s).toBeLessThan(SITTER_CAP);
  });

  it('the inside, and whoever sits in it, is within the measured shape', () => {
    for (const v of CABS) {
      const b = vehicleShapeGeometry(v.id).boundingBox!;
      const g = insideGeometry(v.id).boundingBox!;
      expect(b.clone().expandByScalar(0.002).containsBox(g), v.id).toBe(true);
      const c = cabOf(v.id)!;
      for (const who of SITTERS) {
        const s = seatsOf(c).driver;
        const at = sitterGeometry(who).boundingBox!.clone().translate(new THREE.Vector3(s.x, s.y, s.z - v.L / 2));
        // Under the roof (a hat's crown may touch the headlining) and between the doors.
        expect(at.max.y, `${v.id} ${who}`).toBeLessThan(c.roof + 0.035);
        expect(Math.max(at.max.x, -at.min.x), `${v.id} ${who}`).toBeLessThan(v.W / 2 - 0.03);
      }
    }
  });

  it('nothing of the inside stands out through the roof or the screen: seen from over the car, the skin comes first', () => {
    for (const id of ['ado16', 'minor', 'anglia', 'mini', 'cortina', 'farina', 'minx', 'imp', 'herald', 'victor', 'rover'] as const) {
      const skin = vehicleParts(id).map((p) => new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
      for (const p of vehicleInside(id)) {
        const g = p.geo.getAttribute('position');
        for (let i = 0; i < g.count; i += 7) {
          const at = new THREE.Vector3().fromBufferAttribute(g, i);
          if (at.y < cabOf(id)!.head[1] - 0.2) continue;
          const ray = new THREE.Raycaster(new THREE.Vector3(at.x, 5, at.z), new THREE.Vector3(0, -1, 0));
          expect(ray.intersectObjects(skin)[0]?.point.y ?? 0, `${id} ${p.role} ${at.toArray().map((v) => v.toFixed(2)).join()}`).toBeGreaterThan(at.y - 0.002);
        }
      }
    }
  });

  it('a look in at the screen meets the pane, and nothing painted before the seats', () => {
    for (const v of CABS) {
      const c = cabOf(v.id)!;
      const s = seatsOf(c).driver;
      const ray = new THREE.Raycaster(new THREE.Vector3(-s.x * 0.55, c.head[1] - 0.17, c.z0 - v.L / 2 - 0.4), new THREE.Vector3(0, 0, 1));
      const hits = [...vehicleParts(v.id), ...vehicleInside(v.id)].flatMap((p) => ray.intersectObject(new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial())).map((h) => ({ h, p }))).sort((a, b) => a.h.distance - b.h.distance);
      expect(hits[0]?.p.role, v.id).toBe('glass');
      const next = hits.find((x) => x.p.role !== 'glass' && !x.p.inside);
      expect(!next || next.h.point.z > s.z - v.L / 2, `${v.id} ${next?.p.role} at ${next?.h.point.z}`).toBe(true);
    }
  });

  it('the wheel is on the side its country drives from', () => {
    for (const v of CABS) {
      const wheel = vehicleInside(v.id).filter((p) => p.geo.type === 'TorusGeometry');
      expect(wheel.length, v.id).toBe(1);
      wheel[0]!.geo.computeBoundingBox();
      const x = wheel[0]!.geo.boundingBox!.getCenter(new THREE.Vector3()).x;
      expect(Math.sign(x), v.id).toBe(v.kind === 'military' ? -1 : 1);
    }
  });

  it('none of it is ever measured or baked: no solid shape moves', () => {
    for (const v of CABS) for (const p of vehicleInside(v.id)) expect(p.use, v.id).toBe('draw');
    for (const v of VEHICLES) for (const p of vehicleParts(v.id, false, false, 'measure')) expect(p.geo.getAttribute('aPane'), v.id).toBeUndefined();
  });

  it('far off, its solid pane is within a tone of what is seen through the near one', () => {
    const lum = (hex: number) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
    const means: number[] = [];
    for (const id of ['ado16', 'minor', 'cortina', 'victor', 'rover'] as const) {
      const v = VEHICLE[id];
      const inside = mergeParts(vehicleInside(id), true, true);
      const col = inside.getAttribute('color');
      const mesh = new THREE.Mesh(inside, new THREE.MeshBasicMaterial());
      let sum = 0;
      let n = 0;
      // A gull's look down at the side windows; what gets through to the road is the road.
      for (let z = 1.6; z < v.L - 1.2; z += 0.1) for (let y = cabOf(id)!.roof - 0.32; y < cabOf(id)!.roof - 0.1; y += 0.05) {
        const ray = new THREE.Raycaster(new THREE.Vector3(v.W / 2, y, z - v.L / 2), new THREE.Vector3(-1, -0.45, 0).normalize());
        const h = ray.intersectObject(mesh)[0];
        const i = h?.face?.a;
        const trim = lum(0x6d6c68);
        const at = i === undefined ? 0.2 : 0.62 * (inside.getAttribute('aPaint').getX(i) ? trim : 0.2126 * col.getX(i) + 0.7152 * col.getY(i) + 0.0722 * col.getZ(i));
        sum += at;
        n++;
      }
      means.push(sum / n);
    }
    const mean = means.reduce((p, q) => p + q, 0) / means.length;
    // A tone: within a factor of two, in light.
    expect(lum(SOLID_TONE) / mean).toBeGreaterThan(0.5);
    expect(lum(SOLID_TONE) / mean).toBeLessThan(2);
  });

  it('near, its panes are let through; far, they are solid; and nothing under a pane is the car’s own paint', () => {
    for (const v of CABS) {
      const flags = (far: boolean) => new Set([...(vehicleGeometry(v.id, far).getAttribute('aFinish').array as Float32Array)].filter((x, i) => i % 2 === 0 && x < -1.5));
      expect(flags(false).has(PANE.through), v.id).toBe(true);
      expect([...flags(true)], v.id).toEqual([PANE.solid]);
      // A look straight down through the roof at the driver's seat meets no deck of the body's.
      const c = cabOf(v.id)!;
      const s = seatsOf(c).driver;
      const ray = new THREE.Raycaster(new THREE.Vector3(s.x, c.roof - 0.02, s.z - v.L / 2), new THREE.Vector3(0, -1, 0));
      const body = vehicleParts(v.id).filter((p) => p.role === 'body' && !p.geo.getAttribute('aPane')).map((p) => new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
      const hit = ray.intersectObjects(body)[0];
      expect(hit === undefined || hit.point.y < c.floor + 0.05, v.id).toBe(true);
    }
  });
});

describe('a moving bus is seen into', () => {
  it('its windows are cut out of its own skin, with seats, a wheel on the right and people behind them, all inside it', () => {
    for (const id of ['single', 'decker'] as const) {
      const v = VEHICLE[id];
      const near = vehicleGeometry(id, false);
      expect([...(near.getAttribute('aFinish').array as Float32Array)].some((x) => x === PANE.through), id).toBe(true);
      expect(tris(near), id).toBeLessThan(5500);
      expect(tris(insideGeometry(id)), id).toBeLessThan(4500);
      const b = vehicleShapeGeometry(id).boundingBox!.clone().expandByScalar(0.002);
      expect(b.containsBox(insideGeometry(id).boundingBox!), id).toBe(true);
      const wheel = vehicleInside(id).find((p) => p.geo.type === 'TorusGeometry')!.geo;
      wheel.computeBoundingBox();
      expect(wheel.boundingBox!.min.x, id).toBeGreaterThan(0);
      for (let n = 0; n < 20; n++) {
        const all = busAboard(id, n, v.L, v.W);
        expect(all[0]!.who).toBe('capDrives');
        expect(new Set(all.map((p) => `${p.at.x},${p.at.y},${p.at.z}`)).size).toBe(7);
        for (const p of all) expect(b.containsBox(sitterGeometry(p.who).boundingBox!.clone().translate(new THREE.Vector3(p.at.x, p.at.y, p.at.z - v.L / 2))), `${id} ${p.who}`).toBe(true);
      }
      // A parked one is baked as it is drawn: it keeps its closed body.
      expect(vehicleParts(id, false, false, 'fixed').some((p) => p.geo.getAttribute('aPane')), id).toBe(false);
    }
  });
});

describe('somebody drives what drives', () => {
  const at = (e: number) => new THREE.Matrix4().makeTranslation(e, 0, 0);
  it('a driver in every one that is driven, nobody in a parked one, all of it only near to, in the one draw', () => {
    const ids = CABS.map((v) => v.id);
    const f = new Fleet(ids, ids.length * 2);
    for (const id of ids) f.add(id, 0xffffff, undefined, 'driven');
    for (const id of ids) f.add(id, 0xffffff);
    ids.forEach((_, i) => { f.set(i, at(i * 3)); f.set(i + ids.length, at(1000 + i * 3)); });
    f.lod(new THREE.Vector3(1000, 1, 0));
    expect(f.aboard.insides).toBe(ids.length * 2);
    expect(f.aboard.sitters).toBeGreaterThanOrEqual(ids.length);
    expect(f.aboard.shown).toBe(ids.filter((_, i) => i * 3 < f.nearRange).length); // the parked ones' insides, no sitter
    f.lod(new THREE.Vector3(-1000, 1, 0));
    expect(f.aboard.shown).toBe(0);
  });
  it('the same people every time, and all sorts', () => {
    const lots = Array.from({ length: 58 }, (_, n) => aboard(n, 'driven', false, true));
    expect(lots).toEqual(Array.from({ length: 58 }, (_, n) => aboard(n, 'driven', false, true)));
    for (const l of lots) expect(l[0]!.seat === 'driver' && l[0]!.who.endsWith('Drives')).toBe(true);
    expect(new Set(lots.map((l) => l[0]!.who)).size).toBe(4);
    const beside = lots.filter((l) => l.some((p) => p.seat === 'front')).length;
    expect(beside).toBeGreaterThan(10);
    expect(beside).toBeLessThan(30);
  });
});
