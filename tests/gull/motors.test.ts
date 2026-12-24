/**
 * The street's motors (reports/agents/motors.md): every car of 1967 has its own outline from a gull's height, even
 * drawn far; the garrison's lorries are of their date and stand by a fixed plan, the same on both presets, clear of
 * the carriageway, the files' ground, the buildings and the tank's round; and no road vehicle's solid stands out past
 * its ends where a walking gull would catch on it.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GARRISON_GREEN, TWO_TONE, VEHICLE, VEHICLES, vehicleGeometry, type VehicleId } from '../../src/render/period/vehicles';
import { KEEP_CLEAR, KOMMANDATURA_HALF, REST_OFF, clearOfBuildings, footprintHalf } from '../../src/render/period/street';
import moverShapes from '../../src/gull/game/moverShapes.json';
import { realTownData } from '../fabric/realData';
import { realTown } from './realtown';
import { MATT } from '../../src/gull/view/finish';
import { streetOf } from './sceneryPlans';

/** The catalogue as it stood before the garrison's motors: the street's seeded draws read it by place. */
const BEFORE = ['ado16', 'minor', 'traveller', 'anglia', 'mini', 'cortina', 'farina', 'minx', 'imp', 'herald', 'victor', 'rover', 'landrover', 'minorvan', 'bedford', 'thames', 'flatbed', 'coal', 'float', 'decker', 'single', 'coach', 'combo', 'scooter', 'bicycle', 'pram', 'handcart', 'tank'];
const MIX_BEFORE: Record<string, number> = { ado16: 16, minor: 13, traveller: 4, anglia: 11, mini: 10, cortina: 7, farina: 7, minx: 5, imp: 4, herald: 6, victor: 6, rover: 3, landrover: 4 };

const C = 0.05;
/** Cells (5 cm) the drawn model covers, seen from the side or from above. */
function raster(id: VehicleId, view: 'side' | 'top'): Set<number> {
  const p = vehicleGeometry(id, true).getAttribute('position');
  const out = new Set<number>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < p.count; t += 3) {
    a.fromBufferAttribute(p, t); b.fromBufferAttribute(p, t + 1); c.fromBufferAttribute(p, t + 2);
    const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (C / 2)));
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const u = i / n, w = j / n, s = 1 - u - w;
      const x = a.x * s + b.x * u + c.x * w, y = a.y * s + b.y * u + c.y * w, z = a.z * s + b.z * u + c.z * w;
      out.add(Math.floor(z / C) * 10000 + Math.floor((view === 'side' ? y : x) / C));
    }
  }
  return out;
}
const apart = (A: Set<number>, B: Set<number>) => {
  let d = 0;
  for (const k of A) if (!B.has(k)) d++;
  for (const k of B) if (!A.has(k)) d++;
  return d * C * C;
};

describe('the motors of 1967', () => {
  it('keeps the catalogue the street draws from, and adds the garrison at its end', () => {
    expect(VEHICLES.slice(0, BEFORE.length).map((v) => v.id)).toEqual(BEFORE);
    expect(Object.fromEntries(VEHICLES.filter((v) => v.kind === 'car').map((v) => [v.id, v.weight]))).toEqual(MIX_BEFORE); // the street's CAR_MIX
    const army = VEHICLES.slice(BEFORE.length);
    expect(army.map((v) => v.id)).toEqual(['zil6', 'zilbox', 'gaz66', 'gaz69']);
    for (const v of army) {
      expect(v.kind).toBe('military');
      expect(v.weight).toBe(0);
      expect(v.since).toBeDefined();
      expect(v.since!).toBeLessThanOrEqual(1967); // in service by June 1967 (docs/1967/wheels.md §11)
      expect(v.paints).toEqual([GARRISON_GREEN]);
    }
  });

  it('gives every car its own outline drawn far, from the side and from above', () => {
    const cars = VEHICLES.filter((v) => v.kind === 'car');
    const side = new Map(cars.map((v) => [v.id, raster(v.id, 'side')]));
    const top = new Map(cars.map((v) => [v.id, raster(v.id, 'top')]));
    let least = Infinity, pair = '';
    for (const a of cars) for (const b of cars) {
      if (a.id >= b.id) continue;
      const d = apart(side.get(a.id)!, side.get(b.id)!) + apart(top.get(a.id)!, top.get(b.id)!);
      if (d < least) { least = d; pair = `${a.id}/${b.id}`; }
    }
    // 0.60 m² (the Farina and the Victor) on 15 Dec 2026; 0.50 on main before.
    expect(least, pair).toBeGreaterThanOrEqual(0.55);
  }, 120_000);

  it('has a second tone only where the model had one', () => {
    for (const v of VEHICLES) {
      const two = v.paints.filter((p) => p & TWO_TONE).length;
      if (!v.second) { expect(two, v.id).toBe(0); continue; }
      expect(two, v.id).toBeGreaterThan(0);
      expect(vehicleGeometry(v.id, true, true).getAttribute('position').count, v.id).toBeGreaterThan(0);
    }
  });

  it('paints the garrison matt and the town’s cars glossy', () => {
    // The paint material's own roughness is 0.5 (paintMaterial, geom.ts) and a vertex's `aFinish` is added to it. A
    // surface at MATT.matt and over takes no mirror of the sky (finish.ts); one at MATT.gloss and under takes it
    // whole. In a car's gloss the garrison's lorries were a pale blue green on the performance preset.
    const ROUGH = 0.5;
    const bodyRoughness = (id: VehicleId, far: boolean): number[] => {
      const g = vehicleGeometry(id, far);
      const paint = g.getAttribute('aPaint');
      const fin = g.getAttribute('aFinish');
      const out: number[] = [];
      for (let i = 0; i < paint.count; i++) if (paint.getX(i) === 1) out.push(ROUGH + fin.getX(i));
      return out;
    };
    for (const v of VEHICLES) {
      for (const far of [false, true]) {
        const r = bodyRoughness(v.id, far);
        const service = v.kind === 'military' || v.id === 'tank';
        if (service) expect(r.length, `${v.id}: a painted body`).toBeGreaterThan(0);
        if (r.length === 0) continue; // a handcart has no paint
        if (service) expect(Math.min(...r), `${v.id}${far ? ' far' : ''}: matt`).toBeGreaterThanOrEqual(MATT.matt);
        else expect(Math.max(...r), `${v.id}${far ? ' far' : ''}: gloss`).toBeLessThanOrEqual(MATT.gloss);
      }
    }
  });

  it('stands no road vehicle’s solid out past its ends', () => {
    const shapes = moverShapes.vehicles as Record<string, { b: number[][] }>;
    for (const [id, s] of Object.entries(shapes)) {
      if (id === 'tank' || VEHICLE[id as VehicleId].kind === 'small') continue;
      const cuts = [...new Set(s.b.flatMap((b) => [b[2]!, b[3]!]))].sort((x, y) => x - y);
      const across = (z: number) => {
        const spans = s.b.filter((b) => b[2]! <= z && b[3]! >= z).map((b) => [b[0]!, b[1]!]).sort((x, y) => x[0]! - y[0]!);
        let w = 0, from = 0, to = -Infinity;
        for (const [a, b] of spans) {
          if (a! > to) { if (to > -Infinity) w += to - from; from = a!; to = b!; } else to = Math.max(to, b!);
        }
        return to > -Infinity ? w + to - from : 0;
      };
      expect(across((cuts[0]! + cuts[1]!) / 2), `${id} bow`).toBeGreaterThanOrEqual(1.2);
      expect(across((cuts.at(-2)! + cuts.at(-1)!) / 2), `${id} stern`).toBeGreaterThanOrEqual(1.2);
    }
  });

  it('parks the garrison by its plan, the same on both presets, clear of the road, the files and the tank', () => {
    const t = realTownData();
    const clear = clearOfBuildings(t.features.buildings.filter((b) => b.r.length >= 3).map((b) => b.r), [0.3, 0.3]);
    const plans: string[] = [];
    // The town as baked: a terrace, a bank or a wall that is in no building's outline is in its grids.
    const w = realTown();
    for (const [id, half] of Object.entries(KOMMANDATURA_HALF)) expect(half, id).toBeCloseTo(VEHICLE[id as VehicleId].L / 2, 2);
    for (const detail of ['high', 'low'] as const) {
      const s = streetOf(detail) as unknown as {
        garrisonParked: { id: VehicleId; e: number; n: number; yaw: number }[];
        parkedRest: { id: string; e: number; n: number; off: number }[];
        garrisonDisplaced: { id: VehicleId; e: number; n: number }[];
        tankSweep: (e: number, n: number, r: number) => boolean;
        standingNow: () => [number, number][];
        furnitureStanding: () => { id: string; e: number; n: number }[];
      };
      // Ten, and the two at the missile battery on the hill (O-54). Kingswear's field car is out until it has a level
      // place to stand (24 Dec 2026: the corner cut at the foot of Fore Street left its nose a metre in the air).
      expect(s.garrisonParked.length).toBe(12);
      // The town's cars that gave way: six on 15 Dec 2026 (three under the lorry across the South Embankment's bays).
      expect(s.garrisonDisplaced.length).toBeLessThanOrEqual(8);
      plans.push(JSON.stringify(s.garrisonDisplaced) + JSON.stringify(s.garrisonParked.map((m) => [m.id, m.e.toFixed(2), m.n.toFixed(2), m.yaw.toFixed(3)])));
      const crowd = s.standingNow();
      const things = s.furnitureStanding();
      for (const m of s.garrisonParked) {
        const v = VEHICLE[m.id];
        const h = footprintHalf(v.L, v.W, true);
        const where = `${m.id} at (${m.e.toFixed(1)}, ${m.n.toFixed(1)})`;
        const rest = s.parkedRest.find((p) => p.id === m.id && Math.hypot(p.e - m.e, p.n - m.n) < 0.01);
        expect(rest, where).toBeDefined();
        expect(rest!.off, `${where}: drawn on its ground`).toBeLessThanOrEqual(REST_OFF);
        expect(clear(m.e, m.n, m.yaw), where).toBe(true);
        expect(KEEP_CLEAR.every((k) => Math.hypot(k.e - m.e, k.n - m.n) > k.r + h[0]), where).toBe(true);
        const near = t.roads.roads.filter((r) => ['p', 's', 't', 'u', 'r', 'l'].includes(r.c) && r.l.some(([x, y]) => Math.hypot(x - m.e, y - m.n) < 200));
        const ue = Math.sin(m.yaw), un = Math.cos(m.yaw);
        // On the ground as baked under the whole of it: nothing in the grids stands 0.5 m over its middle or falls
        // 0.5 m under it anywhere in its footprint (the Kommandatura's five first stood inside the College's terrace,
        // 4.9 m of air under their noses: the terrace is in no building's outline).
        // Nobody of the standing crowd and nothing of the street's furniture stands in it (its footprint has a hand to
        // spare all round: a bin at the rail before a bay car's nose is where a bin is).
        const inIt = (e: number, n: number) => Math.abs((e - m.e) * ue + (n - m.n) * un) < h[0] && Math.abs((e - m.e) * un - (n - m.n) * ue) < h[1];
        expect(crowd.filter(([e, n]) => inIt(e, n)), `${where}: somebody stands in it`).toEqual([]);
        expect(things.filter((f) => inIt(f.e, f.n)).map((f) => f.id), `${where}: furniture stands in it`).toEqual([]);
        const base = w.footAt(m.e, m.n);
        for (let a = -h[0]; a <= h[0] + 1e-6; a += 0.25) for (let b = -h[1]; b <= h[1] + 1e-6; b += 0.25) {
          const top = w.cellTop(m.e + ue * a + un * b, m.n + un * a - ue * b);
          expect(Math.abs(top - base), `${where}: the baked ground ${a.toFixed(2)} m along, ${b.toFixed(2)} m across`).toBeLessThan(0.5);
        }
        // Every quarter-metre of it, its corners among them (in steps of half a metre from one corner the far
        // corner was never looked at, and Kingswear's stood 2.8 m from the lane's middle, not 3.3).
        const steps = (half: number) => {
          const count = Math.ceil((2 * half) / 0.25);
          return Array.from({ length: count + 1 }, (_, i) => -half + (2 * half * i) / count);
        };
        for (const a of steps(h[0])) for (const b of steps(h[1])) {
          const e = m.e + ue * a + un * b, n = m.n + un * a - ue * b;
          expect(s.tankSweep(e, n, 0.6), `${where}: in the tank's sweep`).toBe(false);
          for (const r of near) for (let i = 1; i < r.l.length; i++) {
            const [ax, ay] = r.l[i - 1]!, [bx, by] = r.l[i]!;
            const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
            const k = L ? Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / L)) : 0;
            // Every part of it 2.6 m or more from a road's middle line: a kerb's car stands 1.4 m from it and is 1.6 m
            // wide, so what drives past reaches 2.2 m (2.82 m the nearest, Kingswear's, on 15 Dec 2026).
            expect(Math.hypot(e - ax - k * dx, n - ay - k * dy), `${where}: on a road's middle`).toBeGreaterThan(2.6);
          }
        }
      }
    }
    expect(plans[1]).toBe(plans[0]);
  }, 600_000);
});
