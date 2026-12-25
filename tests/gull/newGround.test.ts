/**
 * The New Ground is a car park of 1967 (agent ground11, C-9): fifteen cars by a fixed plan (NEW_GROUND_CARS,
 * src/render/period/street.ts), clear of everything that stands or passes there, the same on both presets.
 */
import { describe, expect, it } from 'vitest';
import { ADDITION_PLACES, ADDITION_SHAPES, placeAt, type AdditionId } from '../../src/gull/game/additions67';
import { FILE_GROUND } from '../../src/render/period/crowd';
import { footprintsMeet, newGroundCars, REST_OFF } from '../../src/render/period/street';
import { VEHICLE } from '../../src/render/period/vehicles';
import { inRing } from '../../src/render/green/greenMask';
import { GROUND_AREAS } from '../../src/render/ground67/areas';
import { realTownData } from '../fabric/realData';
import { realTown } from './realtown';
import { streetOf } from './sceneryPlans';

const cars = newGroundCars().map((c) => ({ ...c, h: [VEHICLE[c.id].L / 2, VEHICLE[c.id].W / 2] as const }));

/** Points every 0.3 m over a car's plan and `room` round it. */
function over(c: (typeof cars)[number], room: number): [number, number][] {
  const [ue, un] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const steps = (half: number) => Array.from({ length: Math.ceil((2 * half) / 0.3) + 1 }, (_, i, ) => -half + (2 * half * i) / Math.ceil((2 * half) / 0.3));
  return steps(c.h[0] + room).flatMap((a) => steps(c.h[1] + room).map((b): [number, number] => [c.e + ue * a + un * b, c.n + un * a - ue * b]));
}

describe('the New Ground’s cars', () => {
  it('are fifteen of the town’s own, no two neighbours alike, on the gravel and off its lanes', () => {
    expect(cars.length).toBe(15);
    const w = realTown();
    const net = realTownData().net;
    const ring = GROUND_AREAS.find((a) => a.id === 'new-ground')!.ring!;
    cars.forEach((c, i) => {
      const where = `${c.id} at (${c.e.toFixed(1)}, ${c.n.toFixed(1)})`;
      expect(VEHICLE[c.id].kind, where).toBe('car');
      expect(VEHICLE[c.id].paints, `${where}: its paint`).toContain(c.paint);
      const base = w.footAt(c.e, c.n);
      for (const [e, n] of over(c, 0.1)) {
        expect(inRing(ring, e, n), `${where}: on the gravel`).toBe(true);
        expect(net.surfaceAt(e, n), `${where}: in a lane`).toBeUndefined();
        expect(net.pathTop(e, n), `${where}: on a path`).toBeUndefined();
        expect(Math.abs(w.cellTop(e, n) - base), `${where}: a tree or a wall over it`).toBeLessThan(0.5);
      }
      for (const d of cars.slice(0, i)) {
        // Room to open a door.
        expect(footprintsMeet({ ...c, h: [c.h[0] + 0.3, c.h[1] + 0.3] }, { ...d, h: [d.h[0] + 0.3, d.h[1] + 0.3] }), `${where}: against the ${d.id}`).toBe(false);
        if (Math.hypot(c.e - d.e, c.n - d.n) < 12) expect(c.id !== d.id || c.paint !== d.paint, `${where}: a twin`).toBe(true);
      }
    });
  });

  it('keep 2.5 m from the kvass, the road gang, the siren, Punch and Judy, the chess and the bust', () => {
    for (const id of Object.keys(ADDITION_PLACES) as AdditionId[]) {
      const p = ADDITION_PLACES[id];
      if (Math.hypot(p.e + 340, p.n - 515) > 120) continue;
      for (const [x0, x1, z0, z1] of ADDITION_SHAPES[id]().b) for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0! + x1!) / 2, (z0! + z1!) / 2]] as const) {
        const [e, n] = placeAt(p, x!, z!);
        for (const c of cars) for (const q of over(c, 0)) expect(Math.hypot(q[0] - e, q[1] - n), `${id} and the ${c.id}`).toBeGreaterThan(2.5);
      }
    }
  });

  it('are clear of everybody, every walker’s way, the tank, the street’s things, other cars and the files’ ground, the same on both presets', () => {
    const seen: string[] = [];
    for (const density of ['high', 'low'] as const) {
      const s = streetOf(density);
      expect(s.newGroundParked.length).toBe(15);
      const rests = s.parkedRest.filter((r) => cars.some((c) => c.e === r.e && c.n === r.n));
      expect(rests.length).toBe(15);
      for (const r of rests) expect(r.off, `${r.id}: level on its wheels`).toBeLessThan(REST_OFF / 5);
      seen.push(JSON.stringify(rests));
      const others = s.parkedRest.filter((r) => !rests.includes(r));
      const folk = s.peoplePlan().standing;
      const things = s.furnitureStanding();
      const ways = [...new Set(s.peoplePlan().walkers.map((x) => (x as unknown as { seg: unknown }).seg))];
      const routes = ways.flatMap((seg) => Array.from({ length: Math.floor(s.routeLength(seg as never) / 0.5) }, (_, i) => s.routeAt(seg as never, i * 0.5) as { e: number; n: number })).filter((q) => Math.hypot(q.e + 340, q.n - 515) < 100);
      for (const c of cars) for (const [e, n] of over(c, 0)) {
        const at = `${density}: the ${c.id} at (${e.toFixed(1)}, ${n.toFixed(1)})`;
        expect(s['tankSweep'](e, n, 0.6), `${at}: the tank`).toBe(false);
        for (const p of folk) if (Math.hypot(p.e - e, p.n - n) < 2.5) throw new Error(`${at}: someone within 2.5 m`);
        for (const p of things) if (Math.hypot(p.e - e, p.n - n) < 1.2) throw new Error(`${at}: a ${p.id}`);
        for (const p of others) if (Math.hypot(p.e - e, p.n - n) < 6) throw new Error(`${at}: a parked ${p.id}`);
        for (const q of routes) if (Math.hypot(q.e - e, q.n - n) < 1.5) throw new Error(`${at}: a walker's way`);
        for (const [file, areas] of Object.entries(FILE_GROUND)) for (const a of areas) expect(Math.hypot(a.e - e, a.n - n), `${at}: ${file}'s ground`).toBeGreaterThan(a.r);
      }
    }
    expect(seen[1]).toBe(seen[0]);
  }, 300_000);
});
