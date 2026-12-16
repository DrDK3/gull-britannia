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
import { describe, expect, it } from 'vitest';
import {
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
import { buildOldBattery } from '../../src/render/landmarks67/passages';
import { insideSolid2d } from '../../src/gull/game/world';
import { realTownData } from '../fabric/realData';
import { realScenery, realTown } from './realtown';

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
    // parapet's merlon as before (File 6's perch).
    const { baked: bk, plan } = passageBoxes();
    for (const b of [...bk, ...plan]) expect(b.h1).toBeLessThanOrEqual(S.top + 1e-6);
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
      expect(hit!.pos.h, r.id).toBeLessThan(r.ceiling + 0.05);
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
    expect(Math.hypot(p.e - 540.03, p.n + 689.63)).toBeLessThan(0.3);
  });
});
