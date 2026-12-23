/**
 * Kingswear's small shore of 1904 (O-41, src/render/shoreSlips.ts): the two slips through the quay wall before the
 * Yacht Club and the house north of it, the boat house on the shore south of them with its own, and the telephone
 * kiosk by the Square, on the real town. What is drawn is looked at from above with rays: a face turned the wrong way
 * is not drawn, and the ray goes through it.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { inShopStreets } from '../../src/render/fabric/facade';
import { Kit, landmarkFor } from '../../src/render/landmarks';
import { MODELLED_67 } from '../../src/render/landmarks67';
import { BOATHOUSE, buildBoathouse } from '../../src/render/landmarks67/boathouse';
import { LISTED } from '../../src/render/period/street';
import { FACES, faceById } from '../../src/render/dressing/texts';
import { RDYC_1967, buildRdycClub, rdycPlatformAt, rdycTerraceAt, rdycToEN } from '../../src/render/rdyc';
import { SHORE_SLIPS, cottageStepsAt, COTTAGE_REACH, COTTAGE_STEPS, onBoathouseHard, onSlip, shoreSlip, shoreSlipAt, slipFall, wallsOpened } from '../../src/render/shoreSlips';
import { KINGSWEAR_KIOSK } from '../../src/render/dressing/build';
import { drawnGround, snapToWalls } from '../../src/render/fabric/groundFit';
import { rdycForeshore } from '../../src/render/rdyc';
import { realTownData } from '../fabric/realData';
import { street } from './moverPlans';
import { realTown } from './realtown';

const t = realTownData();
const club = buildRdycClub(true);
const kit = new Kit();
kit.fine = new Kit();
const house = t.features.buildings.find((b) => landmarkFor(b.r)?.id === BOATHOUSE.id)!;
const ridge = buildBoathouse(kit, house.r as [number, number][]);
const solid = kit.mesh('boathouse');
const scene = new THREE.Group();
scene.add(club.group, solid);
scene.updateMatrixWorld(true);
const ray = new THREE.Raycaster();

/** The drawn top under (e, n), from `from` m ODN: the club, the boat house, the slips' tops. */
function top(e: number, n: number, from = 5): number {
  ray.set(new THREE.Vector3(e, from, -n), new THREE.Vector3(0, -1, 0));
  const y = ray.intersectObject(scene, true)[0]?.point.y ?? -Infinity;
  const slip = SHORE_SLIPS.some((p) => {
    const s = (e - p.e) * p.ue + (n - p.n) * p.un;
    return s >= p.fall[0]![0] && s <= p.fall[p.fall.length - 1]![0] && Math.abs(-(e - p.e) * p.un + (n - p.n) * p.ue) <= p.half;
  });
  return Math.max(y, slip ? shoreSlipAt(e, n)! : -Infinity);
}

/** The town's own ground as drawn, without what is built on it. */
const earth = (() => {
  const s = t.town.spec;
  const z = (i: number, j: number) => rdycForeshore(s.e0 + (i + 0.5) * s.cell, s.n0 + (j + 0.5) * s.cell, t.town.values[j * s.nx + i]!);
  return drawnGround(s, z, snapToWalls(s, t.town.values, t.features.buildings.filter((b) => b.r.length >= 3).map((b) => b.r), t.quays));
})();

describe("Kingswear's three small slips", () => {
  it('fall from the quay to the foreshore with no step a walker could not take', () => {
    for (const p of SHORE_SLIPS) {
      const end = p.fall[p.fall.length - 1]![0];
      let last = p.id === 'cottage' ? slipFall(p, 0) : top(...onSlip(p, -0.3));
      if (p.id !== 'cottage') expect(last, p.id).toBeGreaterThan(3.2);
      for (let s = 0.02; s < end - 0.01; s += 0.25) {
        for (const v of [-p.half + 0.1, 0, p.half - 0.1]) {
          const h = t.groundAt(...onSlip(p, s, v));
          expect(h, `${p.id} at ${s} m: the ground is the slip`).toBeCloseTo(slipFall(p, s), 1);
          // Nothing over it: no earth, no paving, no coping, no rail.
          // (its last half metre goes into the mud).
          if (s < end - 0.6) expect(earth(...onSlip(p, s, v))!, `${p.id} at ${s} m: earth over it`).toBeLessThan(h - 0.05);
          expect(top(...onSlip(p, s, v)), `${p.id} at ${s} m: something over it`).toBeLessThan(h + 0.05);
        }
        const h = slipFall(p, s);
        expect(h, `${p.id} at ${s} m`).toBeLessThanOrEqual(last + 1e-6);
        expect(last - h, `${p.id} at ${s} m`).toBeLessThan(0.4);
        last = h;
      }
      // Its foot is at the bed as drawn there, not in the air.
      const foot = onSlip(p, end - 0.05);
      expect(slipFall(p, end) - earth(...foot)!, `${p.id}'s foot`).toBeLessThan(0.7);
      // Under low water springs at the foot (the lowest any file plays at: -2.42).
      if (p.id !== 'boathouse') expect(slipFall(p, end)).toBeLessThan(-2.42);
    }
  });

  it('are where the sheet of about 1904 has them, to a metre or two', () => {
    const club = shoreSlip('club');
    const [e, n] = onSlip(club, club.wall);
    expect(Math.hypot(e + 20.5, n - 3.9)).toBeLessThan(3);
    const c = shoreSlip('cottage');
    expect(c.n).toBeCloseTo(20.1, 0);
    expect(c.half * 2).toBeCloseTo(1.8, 5);
    const b = shoreSlip('boathouse');
    const [fe, fn] = onSlip(b, 21);
    expect(Math.hypot(fe - 113, fn + 120.6)).toBeLessThan(1.5);
  });

  it("goes down to the northern one's landing by two flights of steps along the wall", () => {
    const S = COTTAGE_STEPS;
    for (const [i, [ue, un]] of S.ways.entries()) {
      const side = i === 0 ? 1 : -1;
      const mid = (S.in0 + S.in1) / 2;
      const at = (s: number): [number, number] => [S.at[0] + ue * s + side * un * mid, S.at[1] + un * s - side * ue * mid];
      let last = top(...at(COTTAGE_REACH + 0.25));
      expect(last).toBeGreaterThan(3.2);
      for (let s = COTTAGE_REACH - 0.03; s > 0; s -= 0.0483) {
        const h = top(...at(s));
        expect(h, `flight ${i} at ${s.toFixed(2)}`).toBeCloseTo(cottageStepsAt(...at(s))!, 1);
        expect(last - h).toBeLessThan(0.25);
        expect(last - h).toBeGreaterThan(-0.01);
        last = h;
      }
      expect(last).toBeCloseTo(slipFall(shoreSlip('cottage'), 0), 2);
    }
  });

  it('leave no hole beside them: the paving covers the ground that was cut', () => {
    for (let e = -20; e < -1; e += 0.5) {
      for (let n = -6; n < 33; n += 0.5) {
        if (rdycTerraceAt(e, n) === undefined || shoreSlipAt(e, n) !== undefined) continue;
        expect(top(e, n, 30), `the terrace at (${e}, ${n})`).toBeGreaterThan(3.25);
      }
    }
    for (let e = 108; e < 120; e += 0.5) {
      for (let n = -108; n < -97; n += 0.5) {
        const wasLevel = Math.max(earth(e, n)!, onBoathouseHard(e, n) && shoreSlipAt(e, n) === undefined ? top(e, n) : -Infinity);
        if (onBoathouseHard(e, n) && shoreSlipAt(e, n) === undefined) expect(wasLevel, `the hard at (${e}, ${n})`).toBeGreaterThan(3.6);
      }
    }
    // The quay wall is open at the boat house's slip, by its width and no more, and nowhere else.
    const len = (ws: readonly { line: [number, number][] }[]) => ws.reduce((a, w) => a + w.line.slice(1).reduce((x, q, i) => x + Math.hypot(q[0] - w.line[i]![0], q[1] - w.line[i]![1]), 0), 0);
    const open = wallsOpened(t.quays);
    expect(open.length).toBe(t.quays.length + 1);
    expect(len(t.quays) - len(open)).toBeGreaterThan(2.7);
    expect(len(t.quays) - len(open)).toBeLessThan(3.1);
  });

  it("leave the terrace's furniture on the level", () => {
    const spots: [number, number][] = [[-15.4, 1.3], ...RDYC_1967.tables];
    for (const [x, y] of spots) expect(rdycPlatformAt(...rdycToEN(x, y))).toBe(3.3);
  });
});

describe('the boat house', () => {
  it('is one storey under a gable to the water, on its own outline and number, and no shop', () => {
    expect(house.k).toBe(3487);
    expect(MODELLED_67).toContain(BOATHOUSE.id);
    expect(BOATHOUSE.eaves - BOATHOUSE.floor).toBeLessThan(4);
    expect(ridge).toBeGreaterThan(BOATHOUSE.eaves + 2);
    expect(ridge).toBeLessThan(BOATHOUSE.eaves + 3.2);
    expect(inShopStreets(...BOATHOUSE.at)).toBe(false);
    // Doors as wide as a boat, at the head of the slip.
    expect(BOATHOUSE.door.w).toBeGreaterThan(shoreSlip('boathouse').half * 2);
    // Nobody stands in it or on its slip.
    for (const d of ['high', 'low'] as const) for (const [e, n] of street(d).standingNow()) expect(Math.hypot(e - 114.5, n + 106)).toBeGreaterThan(9);
  });
});

describe("the telephone kiosk by the Square", () => {
  const K = KINGSWEAR_KIOSK;
  it('is the one the list has, clear of the road, the people and the tank', () => {
    expect(LISTED.filter((k) => k.id === 'k6' && Math.hypot(k.e - K[0], k.n - K[1]) < 1)).toHaveLength(1);
    // At the back of Priory Street's corner with Fore Street, on the pavement: 3.2 m from the one's middle line.
    const road = t.roads.roads.find((r) => r.n === 'Priory Street' && r.l.some((q) => Math.hypot(q[0] - 12.2, q[1] - 35.1) < 0.5))!;
    const [a, b] = [road.l[0]!, road.l[1]!];
    const off = Math.abs((b[0] - a[0]) * (K[1] - a[1]) - (b[1] - a[1]) * (K[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    expect(off).toBeGreaterThan(3);
    for (const d of ['high', 'low'] as const) {
      const s = street(d);
      expect(s.tankSweep(K[0], K[1], 1.5), 'the tank').toBe(false);
      for (const [e, n] of s.standingNow()) expect(Math.hypot(e - K[0], n - K[1]), d).toBeGreaterThan(0.9);
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let x = 0; x <= len; x += 0.5) {
          const p = s.routeAt(k, x);
          expect(Math.hypot(p.e - K[0], p.n - K[1]), `${d}: route ${k}`).toBeGreaterThan(0.85);
        }
      }
    }
  });

  it('is solid in the grid, a box and not a post', () => {
    const w = realTown();
    expect(w.cellTop(...K) - t.groundAt(...K)).toBeGreaterThan(2);
    expect(w.cellTop(...K) - t.groundAt(...K)).toBeLessThan(3);
  });

  it("has a word on its head, and the garrison's card says no more than it must", () => {
    expect(faceById('kiosk-head').lines.map((l) => l.text)).toEqual(['TELEPHONE']);
    const card = faceById('kiosk-card');
    expect(card.w * card.h).toBeLessThan(0.2);
    expect(card.flight).toBeFalsy();
    expect(FACES.filter((f) => f.id.startsWith('kiosk-c'))).toHaveLength(1);
  });
});
