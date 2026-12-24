/**
 * The Old Battery's passages (O-67; src/gull/game/passages.ts, drawn by src/render/landmarks67/passages.ts;
 * docs/1967/castle-passages.md). The battery is drawn hollow: what stands from the floor to the roof is baked, what is
 * over air is solid by the plan's list `passages` (tag `roof`).
 *
 * Held here, from the plan alone: the plan's walls, rooms, doorways, stair and embrasures fill the battery's block
 * once and only once; every room is inside the data's outline and over the ground under it (no ground is cut); File 6's
 * things on the battery keep their cells (Mrs Wimbush's stop, the perch on the parapet, nothing new above the top);
 * the list is the plan's over-air boxes; the drawing puts what is over air in the fine kit and the rest in the baked
 * one. Once the bake has the list: the grids hold walls where the plan has walls and the floor in every room, and a
 * gull is walked in at every embrasure, through every room and doorway, up the stair and out on the roof.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  CAMERA_LOW,
  EMBRASURES,
  OLD_BATTERY_ID,
  PASSAGES,
  PASSAGE_DOORS,
  PASSAGE_MOUTHS,
  PASSAGE_ROOMS,
  STAIR,
  STEP_RISE,
  inPassages,
  passageAt,
  passageBoxes,
  passagePerches,
  passageRooms,
  passageUI,
  passagesList,
} from '../../src/gull/game/passages';
import { listSolids } from '../../src/gull/game/scenery';
import { WIMBUSH_STOPS, M6 } from '../../src/gull/game/m6route';
import { Kit, landmarkFor } from '../../src/render/landmarks';
import { GUN_64, GUN_MESH, GUN_PIVOT, VAULT_SPRING, buildOldBattery, traverseGun } from '../../src/render/landmarks67/passages';
import { insideSolid2d } from '../../src/gull/game/world';
import { notSolid } from '../../src/gull/view/heightCapture';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';
import { FreeFlight } from '../../src/gull/game/free';
import { M8 } from '../../src/gull/game/m8';
import { Mode } from '../../src/gull/game/gull';
import { v3 } from '../../src/gull/game/world';
import { DT, Pilot } from './pilot';
import { line } from '../../src/gull/game/story';

const S = PASSAGES;
const t = realTownData();
const battery = t.features.buildings.find((b) => landmarkFor(b.r)?.id === OLD_BATTERY_ID)!;
const baked = realScenery().some((l) => l.kind === 'passages');

function inRing(r: readonly (readonly [number, number])[], e: number, n: number): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[j]!;
    if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) c = !c;
  }
  return c;
}

/** Air of the plan at (u, i) at height h: a room, a doorway, the stair's bay, an embrasure's opening. */
function airAt(u: number, i: number, h: number): string | undefined {
  for (const r of [...PASSAGE_ROOMS, ...PASSAGE_DOORS]) if (u > r.u0 && u < r.u1 && i > r.i0 && i < r.i1 && h > S.floor && h < r.ceiling) return r.id;
  if (u > STAIR.u0 && u < STAIR.u1 && i > STAIR.i0 && i < STAIR.landing) return 'stair';
  for (const x of EMBRASURES) if (u > x.u0 && u < x.u1 && i > 0 && i < S.front && h > S.sill && h < S.head) return x.id;
  return undefined;
}

describe('the plan', () => {
  it('is on the data outline of the battery, with the data top', () => {
    expect(battery).toBeTruthy();
    expect(battery.t).toBeCloseTo(S.top, 1);
    // The face's two ends are corners of the outline.
    for (const p of [S.origin, S.end]) expect(battery.r.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05)).toBe(true);
  });

  it('fills the block once: every point is wall, room, doorway, stair or embrasure, and no two', () => {
    const { baked: bk, plan } = passageBoxes();
    const walls = bk.filter((b) => b.what === 'wall');
    let holes = 0;
    let twice = 0;
    for (let u = S.W + 0.05; u < S.E; u += 0.1) {
      for (let i = 0.05; i < S.BACK; i += 0.1) {
        if (u < 0 && i < S.LOBE) continue;
        for (const h of [S.floor + 1.0, S.top - 0.3]) {
          const wall = walls.filter((b) => u > b.u0 && u < b.u1 && i > b.i0 && i < b.i1).length;
          const over = plan.filter((b) => b.what !== 'barrel' && u > b.u0 && u < b.u1 && i > b.i0 && i < b.i1 && h > b.h0 && h < b.h1).length;
          const sill = bk.filter((b) => b.what === 'sill' && u > b.u0 && u < b.u1 && i > b.i0 && i < b.i1 && h < b.h1).length;
          const step = u > STAIR.u0 && u < STAIR.u1 && i > STAIR.i0 && i < STAIR.i1 ? 1 : 0;
          const air = airAt(u, i, h) && !step ? 1 : 0;
          const n = wall + over + sill + air + step;
          if (n === 0) holes++;
          if (n > 1) twice++;
        }
      }
    }
    expect(holes).toBe(0);
    expect(twice).toBe(0);
  });

  it('keeps every room inside the outline and over the ground, which is not cut', () => {
    for (const r of [...PASSAGE_ROOMS, ...PASSAGE_DOORS, { id: 'stair', u0: STAIR.u0, u1: STAIR.u1, i0: STAIR.i0, i1: STAIR.landing }]) {
      for (let u = r.u0; u <= r.u1 + 1e-6; u += 0.25) {
        for (let i = r.i0; i <= r.i1 + 1e-6; i += 0.25) {
          const [e, n] = passageAt(u, i);
          expect(inRing(battery.r, e, n), `${r.id} (${u}, ${i})`).toBe(true);
          expect(t.groundAt(e, n), `${r.id} ground`).toBeLessThan(S.floor - 0.2);
        }
      }
    }
    // The block's corners are inside the outline too.
    for (const [u, i] of [[0, 0], [S.E, 0], [S.E, S.BACK], [S.W, S.BACK], [S.W, S.LOBE]] as const) {
      const [e, n] = passageAt(u + (u === S.E ? -0.01 : u === S.W ? 0.01 : 0.01), i + (i === 0 ? 0.01 : -0.01));
      expect(inRing(battery.r, e, n), `corner (${u}, ${i})`).toBe(true);
    }
  });

  it("leaves File 6's things on the battery where they were", () => {
    // Mrs Wimbush's last stop stands on the battery's top: no air of the plan within a cell's diagonal of it.
    const stop = WIMBUSH_STOPS[WIMBUSH_STOPS.length - 1]!;
    for (let a = 0; a < 360; a += 15) {
      for (const d of [0, 0.4, 0.75]) {
        const [u, i] = passageUI(stop.e + d * Math.sin((a * Math.PI) / 180), stop.n + d * Math.cos((a * Math.PI) / 180));
        expect(airAt(u, i, S.floor + 1), `Wimbush ${a}° ${d}`).toBeUndefined();
      }
    }
    // Nothing of the plan stands above the battery's top, so the highest thing within 6 m of the castle's point is the
    // parapet's merlon as before (File 6's perch). The seaward parapet is the town's, to its merlons' height.
    const { baked: bk, plan } = passageBoxes();
    for (const b of [...bk, ...plan]) expect(b.h1).toBeLessThanOrEqual(S.top + (b.what === 'parapet' || b.what === 'merlon' ? 1.55 : 0) + 1e-6);
    for (const b of plan) if (b.what === 'merlon') expect(b.i1).toBeLessThan(S.front);
    expect(Math.hypot(M6.castle.e - 540.03, M6.castle.n + 689.63)).toBeLessThan(6.5);
  });

  it('lists the over-air boxes as its solids, the same shapes', () => {
    const list = passagesList();
    expect(list.kind).toBe('passages');
    expect(list.tag).toBe('roof');
    const solids = listSolids(list);
    const { plan } = passageBoxes();
    expect(solids.length).toBe(plan.length);
    // Each box's middle is inside its solid at its middle height, and a point 5 cm beyond its end is not.
    for (const b of plan) {
      const [e, n] = passageAt((b.u0 + b.u1) / 2, (b.i0 + b.i1) / 2);
      const h = (b.h0 + b.h1) / 2;
      expect(solids.some((s) => h > s.h0 && h < s.h1 && insideSolid2d(s, e, n)), b.what).toBe(true);
      const [e1, n1] = passageAt(b.u1 + 0.05, (b.i0 + b.i1) / 2);
      const own = solids.filter((s) => Math.abs((s.h0 + s.h1) / 2 - h) < 0.01 && Math.abs(s.h1 - s.h0 - (b.h1 - b.h0)) < 0.02);
      expect(own.some((s) => insideSolid2d(s, e1, n1) && Math.hypot(s.e - e, s.n - n) < 0.05), `${b.what} end`).toBe(false);
    }
  });

  it('has rooms of the world for every room and doorway, and finds a point in each', () => {
    const rooms = passageRooms();
    expect(rooms.length).toBe(PASSAGE_ROOMS.length + PASSAGE_DOORS.length);
    for (const r of [...PASSAGE_ROOMS, ...PASSAGE_DOORS]) {
      const [e, n] = passageAt((r.u0 + r.u1) / 2, (r.i0 + r.i1) / 2);
      expect(inPassages(e, n, S.floor + 0.5)?.id).toBe(r.id);
    }
    // Outside the face, and on the roof, it is not in.
    const [e, n] = passageAt(6, -1);
    expect(inPassages(e, n, S.floor + 0.5)).toBeUndefined();
    const [e2, n2] = passageAt(6, 3);
    expect(inPassages(e2, n2, S.top + 0.4)).toBeUndefined();
  });

  it('keeps the chase camera, clamped to a room as the scene clamps it, out of every wall and thing in it', () => {
    // gullScene's clampToRoom: 0.3 m in from the walls, 0.5 m over the room's foot, 0.25 m under its head. Over the
    // floor the eye is at least CAMERA_LOW (a gull on the floor, the boom's 0.87 m up).
    const { baked: bk, plan } = passageBoxes();
    const all = [...bk, ...plan];
    let n = 0;
    for (const r of passageRooms()) {
      const lo = Math.max(r.h0 + 0.5, S.floor + CAMERA_LOW);
      const hi = r.h1 - 0.25;
      for (let a = -1; a <= 1; a += 0.25) {
        for (let c = -1; c <= 1; c += 0.25) {
          for (let h = lo; h <= hi + 1e-6; h += (hi - lo) / 4 || 1) {
            const al = a * (r.halfLen - 0.3);
            const ac = c * (r.halfWid - 0.3);
            const e = r.e + al * Math.sin(r.yaw) + ac * Math.cos(r.yaw);
            const nn = r.n + al * Math.cos(r.yaw) - ac * Math.sin(r.yaw);
            const [u, i] = passageUI(e, nn);
            const hit = all.find((b) => u > b.u0 - 0.15 && u < b.u1 + 0.15 && i > b.i0 - 0.15 && i < b.i1 + 0.15 && h > b.h0 - 0.15 && h < b.h1 + 0.15);
            expect(hit, `${r.id} eye at (${u.toFixed(2)}, ${i.toFixed(2)}, ${h.toFixed(2)})`).toBeUndefined();
            n++;
          }
        }
      }
    }
    expect(n).toBeGreaterThan(500);
  });

  it('has a mouth at each embrasure and the stair head, and a perch on each casemate floor', () => {
    expect(PASSAGE_MOUTHS.length).toBe(EMBRASURES.length + 1);
    expect(passagePerches().length).toBe(3);
    expect(STEP_RISE).toBeLessThan(0.4);
  });

  it('draws what is over air in the fine kit and the walls in the baked one', () => {
    const kit = new Kit();
    kit.fine = new Kit();
    const out = buildOldBattery(kit, battery.r, battery.b);
    // In the baked kit nothing is over a room between its ceiling and the top (it would be a block in the grid).
    const pos = kit.pos;
    let inRoomOver = 0;
    for (let k = 0; k < pos.length; k += 3) {
      const e = pos[k]!;
      const h = pos[k + 1]!;
      const n = -pos[k + 2]!;
      const [u, i] = passageUI(e, n);
      for (const r of PASSAGE_ROOMS) if (u > r.u0 + 0.05 && u < r.u1 - 0.05 && i > r.i0 + 0.05 && i < r.i1 - 0.05 && h > r.ceiling + 0.05 && h < S.top - 0.05) inRoomOver++;
    }
    expect(inRoomOver).toBe(0);
    expect(out.triangles.fine).toBeGreaterThan(0);
    expect(out.triangles.inside).toBeGreaterThan(0);
    // The cost (for the report): the shell (baked and fine) and the inside, which is drawn only near.
    console.log(`Old Battery triangles: baked ${out.triangles.baked}, fine ${out.triangles.fine}, inside ${out.triangles.inside}`);
    expect(out.triangles.baked + out.triangles.fine).toBeLessThan(9000);
    expect(out.triangles.inside).toBeLessThan(6000);
  });

  it("draws the 64-pounder about the plan's solid gun, low in its casemate, and each vault under the plan's ceiling", () => {
    const kit = new Kit();
    kit.fine = new Kit();
    const out = buildOldBattery(kit, battery.r, battery.b);
    out.inside.updateMatrixWorld(true);
    const pts: [number, number, number][] = [];
    const v = new THREE.Vector3();
    out.inside.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const p = m.geometry.getAttribute('position');
      for (let k = 0; k < p.count; k++) {
        v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld);
        const [u, i] = passageUI(v.x, -v.z);
        pts.push([u, i, v.y - S.floor]);
      }
    });
    expect(pts.length).toBeGreaterThan(3000);
    const casemates = PASSAGE_ROOMS.filter((r) => r.id.startsWith('casemate'));
    expect(casemates.length).toBe(3);
    for (const r of casemates) {
      const inRoom = pts.filter(([u, i]) => u > r.u0 - 0.001 && u < r.u1 + 0.001 && i > r.i0 - 0.001 && i < r.i1 + 0.001);
      // Nothing of the inside is under the floor or over the plan's ceiling, which is what is solid over the room.
      for (const [, , h] of inRoom) {
        expect(h).toBeGreaterThan(-0.001);
        expect(h).toBeLessThan(r.ceiling - S.floor + 0.001);
      }
      // The vault's lining: it springs from the side walls and its crown is at the ceiling.
      const lining = inRoom.filter(([, i, h]) => h > VAULT_SPRING - 0.001 && (Math.abs(i - r.i0) < 0.002 || Math.abs(i - r.i1) < 0.002));
      expect(lining.length, r.id).toBeGreaterThanOrEqual(72);
      expect(Math.max(...lining.map((q) => q[2])), r.id).toBeGreaterThan(r.ceiling - S.floor - 0.05);
      expect(Math.min(...lining.map((q) => q[2])), r.id).toBeCloseTo(VAULT_SPRING, 2);
      // Under the vault's spring the middle of the gun's room is clear above 1.1 m (the chase camera's room over the gun).
      if (r.id !== 'casemate-1') continue;
      const mid = inRoom.filter(([u, i, h]) => u > r.u0 + 0.5 && u < r.u1 - 0.5 && i < r.i1 - 0.4 && h < VAULT_SPRING - 0.1);
      expect(Math.max(...mid.map((q) => q[2])), r.id).toBeLessThan(1.1);
    }
    // The drawn gun is where the solid one is: its muzzle fills the plan's barrel box and ends at that box's end,
    // its breech is over the plan's carriage, and its trucks stand about the plan's racer.
    const { baked: boxes, plan } = passageBoxes();
    const barrel = plan.find((b) => b.what === 'barrel')!;
    const carriage = boxes.find((b) => b.what === 'carriage')!;
    const racer = boxes.find((b) => b.what === 'racer')!;
    expect(GUN_64.u).toBeCloseTo((barrel.u0 + barrel.u1) / 2, 6);
    expect(GUN_64.i - GUN_64.muzzle).toBeCloseTo(barrel.i0, 6);
    // (E-31) and it is solid to its breech, over the carriage and behind it.
    expect(GUN_64.i - GUN_64.breech).toBeCloseTo(barrel.i1, 6);
    expect(barrel.h0).toBeCloseTo(carriage.h1, 6);
    expect(S.floor + GUN_64.axis).toBeGreaterThan(barrel.h0);
    expect(S.floor + GUN_64.axis).toBeLessThan(barrel.h1);
    const band = pts.filter(([u, , h]) => u > barrel.u0 - 0.1 && u < barrel.u1 + 0.1 && h > 0.5 && h < 1.05);
    expect(Math.min(...band.map((q) => q[1]))).toBeGreaterThan(barrel.i0 - 0.07);
    const over = pts.filter(([u, i, h]) => u > carriage.u0 && u < carriage.u1 && i > carriage.i0 && i < carriage.i1 && h > 0.3 && h < 1.2);
    expect(over.length).toBeGreaterThan(100);
    expect(Math.max(...over.map((q) => q[2]))).toBeGreaterThan(barrel.h1 - S.floor - 0.05);
    // (The racers' arcs and the pivot's plate are flat in the floor, under 0.06 m, and go where the platform would swing.)
    const low = pts.filter(([u, i, h]) => u > 0.9 && u < 3.7 && i > 1.3 && i < 4.3 && h > 0.06 && h < 0.3);
    for (const [u, i] of low) {
      expect(u).toBeGreaterThan(racer.u0 - 0.12);
      expect(u).toBeLessThan(racer.u1 + 0.12);
      expect(i).toBeGreaterThan(racer.i0 - 0.12);
      expect(i).toBeLessThan(racer.i1 + 0.12);
    }
    // Where File 8's gull and its archivist stand at the gun, nothing is drawn in them: the rack of shells keeps to
    // the front corner (the gull once stood in its last shell), and the side arms hang over his shoulder.
    for (const [su, si, tall] of [[...M8.gunSpot, 0.6], [...M8.gunSide, 1.3]] as const) {
      const inIt = pts.filter(([u, i, h]) => Math.hypot(u - su, i - si) < 0.22 && h > 0.07 && h < tall);
      expect(inIt.length, `${su}, ${si}`).toBe(0);
    }
  });
});

describe('the gun out of true', () => {
  it('turns about its pivot under the sill, its breech towards the south-west wall, and nothing else of the inside moves', () => {
    const kit = new Kit();
    kit.fine = new Kit();
    const out = buildOldBattery(kit, battery.r, battery.b);
    const gun = out.inside.getObjectByName(GUN_MESH) as THREE.Mesh;
    const pivot = out.inside.getObjectByName(GUN_PIVOT)!;
    expect(gun.isMesh).toBe(true);
    // The bake leaves the gun out by its name, as it leaves the rest of the inside.
    expect(notSolid(GUN_MESH)).toBe(true);
    expect(notSolid('passages-inside')).toBe(true);
    const read = (m: THREE.Mesh): [number, number, number][] => {
      out.inside.updateMatrixWorld(true);
      const p = m.geometry.getAttribute('position');
      const v = new THREE.Vector3();
      const pts: [number, number, number][] = [];
      for (let k = 0; k < p.count; k++) {
        v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld);
        const [u, i] = passageUI(v.x, -v.z);
        pts.push([u, i, v.y - S.floor]);
      }
      return pts;
    };
    const rest = out.inside.getObjectByName('passages-inside') as THREE.Mesh;
    const square = read(gun);
    const restSquare = read(rest);
    // Square: the gun's mesh is the barrel and the carriage, about the plan's gun, and the pivot is under the sill.
    const mid = (k: 0 | 1) => (Math.min(...square.map((q) => q[k])) + Math.max(...square.map((q) => q[k]))) / 2;
    expect(mid(0)).toBeCloseTo(GUN_64.u, 1);
    out.inside.updateMatrixWorld(true);
    const pw = new THREE.Vector3().setFromMatrixPosition(pivot.matrixWorld);
    const [pu, pi] = passageUI(pw.x, -pw.z);
    expect(pu).toBeCloseTo(GUN_64.u, 3);
    expect(pi).toBeCloseTo(S.front, 3);
    expect(pw.y).toBeCloseTo(S.floor, 3);
    // Out of true: every point turns about the pivot by the gun's angle; the breech goes south-west by about 0.3 m.
    traverseGun(out.inside, 1);
    const turned = read(gun);
    let breech = 0;
    for (let k = 0; k < square.length; k++) {
      const a = square[k]!;
      const b = turned[k]!;
      expect(b[2]).toBeCloseTo(a[2], 4);
      expect(Math.hypot(b[0] - pu, b[1] - pi)).toBeCloseTo(Math.hypot(a[0] - pu, a[1] - pi), 3);
      // Behind the pivot everything goes towards the south-west wall (u falling), further the further back.
      if (a[1] > pi + 0.2) expect(b[0]).toBeLessThan(a[0]);
      breech = Math.max(breech, a[0] - b[0]);
    }
    expect(breech).toBeGreaterThan(0.26);
    expect(breech).toBeLessThan(0.36);
    // Clear of the south-west wall and of the side arms on it, and of the other wall.
    const room = PASSAGE_ROOMS.find((r) => r.id === 'casemate-1')!;
    expect(Math.min(...turned.map((q) => q[0]))).toBeGreaterThan(room.u0 + 0.2);
    expect(Math.max(...turned.map((q) => q[0]))).toBeLessThan(room.u1 - 0.2);
    expect(Math.max(...turned.map((q) => q[1]))).toBeLessThan(room.i1 - 0.1);
    const restTurned = read(rest);
    for (let k = 0; k < restSquare.length; k += 7) expect(restTurned[k]).toEqual(restSquare[k]);
    // Half way, and beyond the ends, which are held.
    traverseGun(out.inside, 0.5);
    expect(pivot.rotation.y).toBeCloseTo(GUN_64.out / 2, 6);
    traverseGun(out.inside, 3);
    expect(pivot.rotation.y).toBeCloseTo(GUN_64.out, 6);
    traverseGun(out.inside, -1);
    expect(pivot.rotation.y).toBe(0);
    expect(read(gun)[0]).toEqual(square[0]);
  });
});

describe.skipIf(!baked)('once baked', () => {
  const w = realTown();

  it('holds the floor in every room and the wall where the plan has a wall', () => {
    let bad = 0;
    const where: string[] = [];
    for (const r of [...PASSAGE_ROOMS, ...PASSAGE_DOORS]) {
      for (let u = r.u0 + 0.3; u < r.u1 - 0.3; u += 0.3) {
        for (let i = r.i0 + 0.3; i < r.i1 - 0.3; i += 0.3) {
          const [e, n] = passageAt(u, i);
          const f = w.footAt(e, n);
          // The floor, or something standing on it (the furniture), never the top.
          if (!(f > S.floor - 0.15 && f < S.floor + 2.1)) {
            bad++;
            if (where.length < 8) where.push(`${r.id} (${u.toFixed(1)}, ${i.toFixed(1)}): ${f.toFixed(2)}`);
          }
        }
      }
    }
    expect(bad, where.join('; ')).toBe(0);
    const { baked: bk } = passageBoxes();
    for (const b of bk.filter((x) => x.what === 'wall' && x.u1 - x.u0 > 0.9 && x.i1 - x.i0 > 0.9)) {
      const [e, n] = passageAt((b.u0 + b.u1) / 2, (b.i0 + b.i1) / 2);
      expect(w.footAt(e, n), `wall (${b.u0}, ${b.i0})`).toBeGreaterThan(S.top - 0.2);
    }
  });

  it('has a roof over each room, seen from under it', () => {
    for (const r of PASSAGE_ROOMS) {
      const [e, n] = passageAt((r.u0 + r.u1) / 2, (r.i0 + r.i1) / 2);
      const hit = w.raycast({ e, n, h: S.floor + 0.6 }, { e, n, h: S.top + 5 });
      expect(hit, r.id).toBeTruthy();
      expect(hit!.point.h, r.id).toBeLessThan(r.ceiling + 0.05);
    }
    // The stair's well is open to the sky.
    const [e, n] = passageAt((STAIR.u0 + STAIR.u1) / 2, (STAIR.i1 + STAIR.landing) / 2);
    expect(w.raycast({ e, n, h: S.floor + 0.6 }, { e, n, h: S.top + 5 })).toBeUndefined();
  });

  it('keeps the Wimbush stop and the castle perch where they were', () => {
    const stop = WIMBUSH_STOPS[WIMBUSH_STOPS.length - 1]!;
    expect(w.cellTop(stop.e, stop.n)).toBeGreaterThan(S.top - 0.1);
    const p = w.highestNear(M6.castle.e, M6.castle.n, 6);
    expect(p.h).toBeCloseTo(21.45, 1);
    expect(Math.hypot(p.e - 540.35, p.n + 689.95)).toBeLessThan(0.1);
  });

  /** A free flight on the real town, the gull put down at (u, i) on the battery's floor (or in the air before it). */
  function flight(): { m: FreeFlight; p: Pilot } {
    const m = new FreeFlight(realTown()).init();
    m.start();
    return { m, p: new Pilot(m) };
  }

  /** Walk to (u, i) by the player's inputs: the view on it, forward when facing it. */
  /** The rooms and doorways a walk has been in. */
  const walked = new Set<string>();
  function walk(p: Pilot, u: number, i: number, seconds = 30): boolean {
    const g = p.g;
    const [e, n] = passageAt(u, i);
    for (let k = 0; k < seconds / DT; k++) {
      if (Math.hypot(e - g.pos.e, n - g.pos.n) < 0.35) return true;
      const want = Math.atan2(e - g.pos.e, n - g.pos.n);
      p.look(want, -0.15, false);
      const off = Math.abs(Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw)));
      p.step({ forward: off < 0.4 });
      if (g.mode !== Mode.Ground) return false;
      const r = inPassages(g.pos.e, g.pos.n, g.pos.h);
      if (r) walked.add(r.id);
    }
    return false;
  }

  const where = (p: Pilot) => {
    const g = p.g;
    const [u, i] = passageUI(g.pos.e, g.pos.n);
    return `at (${u.toFixed(2)}, ${i.toFixed(2)}), h ${g.pos.h.toFixed(2)}, ${Object.keys(Mode)[g.mode]}`;
  };

  it('lands a gull through each embrasure, by the landing assist, and walks her out of it and away', () => {
    for (const [k, x] of EMBRASURES.entries()) {
      const { m, p } = flight();
      const g = m.gull;
      const uc = (x.u0 + x.u1) / 2;
      // 15 m out to sea from the embrasure (inside the assist's reach), level with its opening, flying in.
      const [e0, n0] = passageAt(uc, -15);
      g.spawn(v3(e0, n0, S.sill + 1.2), PASSAGE_MOUTHS[k]!.inward, -0.05);
      g.setMode(Mode.Air);
      g.launched = true;
      g.flight = 'steady';
      g.flyDir = g.lookDir();
      g.airSpeed = 10;
      const perch = m.perches.find((q) => q.id === `passages:casemate-${k + 1}`)!;
      expect(perch, x.id).toBeDefined();
      let landed = false;
      for (let s = 0; s < 25 / DT && !landed; s++) {
        p.lookAt(perch.pos);
        p.step(g.mode === Mode.Air ? { land: true } : {});
        landed = g.mode === Mode.Ground;
      }
      expect(landed, `${x.id}: ${where(p)}`).toBe(true);
      expect(inPassages(g.pos.e, g.pos.n, g.pos.h)?.id, `${x.id} inside: ${where(p)}`).toBe(`casemate-${k + 1}`);
      // In a room: {flap} is a hop, not a take-off.
      p.hold(0.6);
      // Out: to the embrasure's back, onto its sill, and off.
      expect(walk(p, uc, S.front + 0.35), `${x.id} to the sill: ${where(p)}`).toBe(true);
      expect(walk(p, uc, 0.45), `${x.id} on the sill: ${where(p)}`).toBe(true);
      expect(g.pos.h - 0.3, `${x.id} on the sill`).toBeGreaterThan(S.sill - 0.15);
      p.look(PASSAGE_MOUTHS[k]!.inward + Math.PI, 0, false);
      p.hold(1);
      expect(p.hold(3, { flap: true, forward: true }, () => g.mode === Mode.Air && passageUI(g.pos.e, g.pos.n)[1] < -3), `${x.id} away: ${where(p)}`).toBe(true);
    }
  }, 300_000);

  it('walks a gull through every room and doorway, and up the stair onto the roof', () => {
    const { m, p } = flight();
    const g = m.gull;
    const [e0, n0] = passageAt(2.4, 2.0);
    g.spawn(v3(e0, n0, S.floor + 0.35), PASSAGE_MOUTHS[0]!.inward, -0.1);
    g.setMode(Mode.Ground);
    p.hold(1);
    walked.clear();
    const route: [number, number][] = [
      [3.5, 2.0], [3.5, 3.9], [2.5, 4.0], [2.4, 5.5], [2.4, 7.45], // casemate 1 round the gun, its doorway, the passage
      [-2.2, 7.45], [-2.2, 6.3], [-2.2, 4.5], [-3.0, 3.6], [-2.2, 6.3], [-2.2, 7.45], // the magazine and back
      [5.6, 7.45], [5.6, 5.5], [6.4, 3.8], [6.4, 2.0], [6.4, 3.8], [5.6, 5.5], [5.6, 7.45], // casemate 2 and back
      [10.4, 7.45], [10.4, 5.5], [10.4, 2.4], [10.4, 5.5], [10.4, 7.45], // casemate 3 and back
      [13.7, 7.45], [13.7, 6.4], [13.7, 1.5], // the landing, up the stair
    ];
    for (const [u, i] of route) {
      expect(walk(p, u, i, 40), `to (${u}, ${i}): ${where(p)}`).toBe(true);
    }
    expect([...walked].sort()).toEqual([...PASSAGE_ROOMS, ...PASSAGE_DOORS].map((r) => r.id).sort());
    // At the stair's head, on the roof's level; then off the roof.
    expect(walk(p, 13.7, 0.6, 10), `onto the front: ${where(p)}`).toBe(true);
    expect(g.pos.h - 0.3, where(p)).toBeGreaterThan(S.top - 0.2);
    expect(p.hold(4, { flap: true, forward: true }, () => g.mode === Mode.Air && g.pos.h > S.top + 2), `off the roof: ${where(p)}`).toBe(true);
  }, 300_000);

  it('is found in free flight on twenty seeds, flown from the start to an embrasure by inputs alone, the line said once', () => {
    const x = EMBRASURES[1]!;
    const uc = (x.u0 + x.u1) / 2;
    const out = (i: number, h: number) => {
      const [e, n] = passageAt(uc, i);
      return v3(e, n, h);
    };
    const failed: string[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const m = new FreeFlight(realTown(), undefined, seed).init();
      m.start();
      const p = new Pilot(m);
      const g = m.gull;
      let said = 0;
      const count = () => {
        said += m.events.filter((ev) => ev.type === 'radio' && ev.text === line('m8.found')).length;
        m.events.length = 0;
      };
      p.takeOff();
      // Out to sea before the battery, then in level with the embrasure, and down by the landing assist.
      let ok = p.flyTo(out(-45, S.sill + 4), 4, 240, count);
      ok &&= p.flyTo(out(-24, S.sill + 1.5), 2.5, 30, count);
      const perch = m.perches.find((q) => q.id === 'passages:casemate-2')!;
      for (let k = 0; ok && k < 20 / DT && !m.passagesFound; k++) {
        p.lookAt(perch.pos);
        const near = Math.hypot(perch.pos.e - g.pos.e, perch.pos.n - g.pos.n) < 17;
        p.step(g.mode === Mode.Air ? (near ? { land: true } : { forward: g.airSpeed < 11 }) : {});
        count();
      }
      p.hold(8, {}, () => {
        count();
        return false;
      });
      if (!m.passagesFound || said !== 1) failed.push(`seed ${seed}: found ${m.passagesFound}, said ${said}, ${where(p)}`);
    }
    expect(failed).toEqual([]);
  }, 900_000);

  it('says the line once in free flight and gives the find, and no air moves in a casemate', () => {
    const { m, p } = flight();
    const g = m.gull;
    const [e0, n0] = passageAt(6.4, 2.6);
    expect(m.world.wind(e0, n0, S.floor + 1)).toEqual({ e: 0, n: 0, h: 0 });
    g.spawn(v3(e0, n0, S.floor + 0.35), 0, -0.1);
    g.setMode(Mode.Ground);
    p.hold(1);
    expect(m.passagesFound).toBe(true);
  });
});
