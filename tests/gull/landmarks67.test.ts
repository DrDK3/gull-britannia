/** The 1967 landmarks (src/render/landmarks67), built without a browser on the real map data. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { features1967 } from '../../src/gull/view/era1967';
import { Kit, landmarkFor } from '../../src/render/landmarks';
import { CUSTOM_CHIMNEY } from '../../src/render/landmarks67/details';
import { HIGHER_TOLL_BOARD, MODELLED_67, buildLandmarks67 } from '../../src/render/landmarks67';
import { FERRY_QUEUES, ferryQueue } from '../../src/render/period/street';
import { BERTH_D, ROUTE } from '../../src/gull/game/m5ferry';
import { realTownData } from '../fabric/realData';
import { packSlots } from '../../src/render/landmarks67/signs';

const f = features1967(JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as DartFeatures);
// The test has no terrain: the quays stand at 3.5 m, the river below 1 m.
const ground = (e: number, n: number) => (f.buildings.some((b) => Math.hypot(b.r[0]![0] - e, b.r[0]![1] - n) < 40) ? 3.5 : 0);

describe('the 1967 landmarks', () => {
  it('finds each modelled place on exactly one footprint', () => {
    for (const id of MODELLED_67.filter((x) => x !== 'kingswear-shed-roof')) {
      const hits = f.buildings.filter((b) => landmarkFor(b.r)?.id === id);
      expect(hits.length, id).toBe(1);
    }
  });

  it('builds without a document: the Butterwalk, the bandstand, Kingswear, and lettering', () => {
    const lm = buildLandmarks67({ buildings: f.buildings, railway: f.railway, ferries: f.ferries, ground, train: true, close: new Kit() });
    expect(lm.stats.modelled).toEqual(expect.arrayContaining(['butterwalk', 'bandstand', 'kingswear-booking-office', 'kingswear-railway']));
    expect(lm.stats.signs).toBeGreaterThanOrEqual(10);
    // Cheap: in a handful of meshes. Gull Britannia (landmarks3): 25 000 before Dartmouth Castle (about 10 000) and the
    // Pannier Market (about 6 500) were drawn here; the frame's budget is held by tests/e2e/budget.e2e.cjs.
    // handoff: (station67) 42,288 before Kingswear's booking office, platform and footbridge were drawn as built
    // (about 2,800 more, after their flat faces were made two triangles each); the frame's budget moved by under 1 per cent.
    // Gull Britannia: (the lead, O-69) 45,470 before the nine inns' hanging signs, lamps and blackboards and the two
    // fronts with drawn joinery (about 2,150 in all, src/render/landmarks67/inns.ts); the budget suite passed with them.
    // handoff: (kingswear7, O-83) about 48,250 before Kingswear's old garden walls, its two gateways and 850 m of walls along
    // its hill roads (6,440, src/render/landmarks67/kingswearWalls.ts).
    // handoff: (fronts) counted as the game builds it, with the near level drawn apart (tests/gull/fronts.test.ts holds that).
    expect(lm.stats.triangles).toBeLessThan(55000);
    let meshes = 0;
    lm.group.traverse((o) => {
      if ((o as { isMesh?: boolean }).isMesh) meshes += 1;
    });
    // (market) seven: the Pannier Market's open parts are a mesh of their own (`market`), which the bake leaves out by name.
    // handoff: (things) nine, of which eight are ever drawn at once: the market's stalls are whole near and plain far (`market-day`).
    expect(meshes).toBeLessThanOrEqual(9);
  });

  it('stands no ferry board inside a building', () => {
    const lm = buildLandmarks67({ buildings: f.buildings, railway: f.railway, ferries: f.ferries, ground, train: false });
    const inside = (r: readonly (readonly [number, number])[], e: number, n: number) => {
      let c = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ax, ay] = r[i]!;
        const [bx, by] = r[j]!;
        if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) c = !c;
      }
      return c;
    };
    expect(lm.stats.boards.length).toBeGreaterThanOrEqual(3);
    for (const b of lm.stats.boards) expect(f.buildings.some((x) => inside(x.r, b.e, b.n)), b.text).toBe(false);
  });

  it("stands the Higher Ferry's toll board clear of File 5's staff car, the slip, the queue and every road (B-16)", () => {
    const lm = buildLandmarks67({ buildings: f.buildings, railway: f.railway, ferries: f.ferries, ground, train: false });
    const b = lm.stats.boards.find((x) => x.text === 'DARTMOUTH FLOATING BRIDGE')!;
    expect([b.e, b.n]).toEqual([...HIGHER_TOLL_BOARD]);
    // The car as File 5 stands it (src/gull/game/m5.ts): 4.6 m long, 1.8 m wide; the board 2.6 m from post to post.
    const car = ROUTE.at(BERTH_D - 38, 3);
    expect(Math.hypot(b.e - car.e, b.n - car.n) - 2.5 - 1.3).toBeGreaterThan(3);
    // From the ferry at her berth the line to any part of the car passes the board by 3 m and more.
    const eye = ROUTE.at(BERTH_D, 0);
    const L = Math.hypot(car.e - eye.e, car.n - eye.n);
    const off = Math.abs((b.e - eye.e) * (car.n - eye.n) - (b.n - eye.n) * (car.e - eye.e)) / L;
    expect(off - 2.5 - 1.3).toBeGreaterThan(3);
    for (const q of FERRY_QUEUES) for (const c of ferryQueue(q)) expect(Math.hypot(b.e - c.e, b.n - c.n)).toBeGreaterThan(6);
    const net = realTownData().net;
    for (const u of [-1.3, 0, 1.3]) expect(net.surfaceAt(b.e + u * 0.83, b.n - u * 0.56), `${u} m along the board`).toBeUndefined();
  });

  it('keeps the Custom House chimney where File 1 perches on it', () => {
    expect(CUSTOM_CHIMNEY).toEqual([-325, 60]);
    const ch = f.buildings.find((b) => landmarkFor(b.r)?.id === 'custom-house');
    expect(ch).toBeDefined();
  });

  it('packs the lettering into the atlas without overlap', () => {
    // Sizes in metres (the atlas draws 96 px a metre, 2048 px wide).
    const sizes = Array.from({ length: 14 }, (_, i) => ({ w: 1 + i * 0.6, h: 0.4 + (i % 4) * 0.3 }));
    const { slots, height } = packSlots(sizes);
    for (let i = 0; i < slots.length; i += 1) {
      const a = slots[i]!;
      expect(a.x + a.w).toBeLessThanOrEqual(2048);
      expect(a.y + a.h).toBeLessThanOrEqual(height);
      for (let j = 0; j < i; j += 1) {
        const b = slots[j]!;
        const apart = a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h;
        expect(apart).toBe(true);
      }
    }
  });
});
