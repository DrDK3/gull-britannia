import { describe, expect, it } from 'vitest';
import { buildGreenMask, cellHash, inRing, LAWNS, maskAt, type MaskBox } from '../../src/render/green/greenMask';
import { HEDGE_BENDS, hedgeFit, isField, nearLine, planAvenueGardens, planGardens, planHedges, planHerds, type Ground } from '../../src/render/green/placeGreen';
import { BANDSTAND } from '../../src/render/landmarks67/bandstand';

/** A stand-in landscape: green fields everywhere, a dark hedge along n = 105 and e = 205, one house at the origin. */
function landscape(over: Partial<Ground> = {}): Ground {
  return {
    groundAt: () => 30,
    pixel: (e, n) => {
      const hedge = Math.abs(n - 105) < 5 || Math.abs(e - 205) < 5;
      return hedge ? [50, 70, 40] : [110, 140, 80];
    },
    town: (e, n) => Math.hypot(e, n) < 40,
    built: (e, n) => Math.abs(e) < 6 && Math.abs(n) < 6,
    ...over,
  };
}

describe('green mask', () => {
  it('finds points inside a ring', () => {
    const sq: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
    expect(inRing(sq, 5, 5)).toBe(true);
    expect(inRing(sq, 15, 5)).toBe(false);
  });

  it('marks the lawns, the town round a house and some vegetable plots, and nothing on a house', () => {
    const box: MaskBox = { e0: -500, n0: 300, cell: 4, nx: 150, ny: 150 };
    const houses: [number, number][][] = [];
    for (let k = 0; k < 40; k++) {
      const e = -480 + (k % 8) * 30;
      const n = 620 + Math.floor(k / 8) * 30;
      houses.push([[e, n], [e + 8, n], [e + 8, n + 6], [e, n + 6]]);
    }
    const mask = buildGreenMask({ buildings: houses, groundAt: () => 20 }, box);
    expect(maskAt(mask, -320, 480, 0, box)).toBe(255); // Royal Avenue Gardens
    expect(maskAt(mask, -460, 360, 0, box)).toBe(0);
    expect(maskAt(mask, -476, 623, 2, box)).toBe(255); // a house: the town
    expect(maskAt(mask, -476, 623, 1, box)).toBe(0); // no plot on a house
    expect(maskAt(mask, -100, 350, 2, box)).toBe(0); // open country
    let plots = 0;
    for (let j = 0; j < box.ny; j++) for (let i = 0; i < box.nx; i++) if (mask[(j * box.nx + i) * 4 + 1]) plots++;
    expect(plots).toBeGreaterThan(0);
  });

  it('has a lawn ring for both parks', () => {
    // (grounds) and the College's lawns and its cricket field (src/render/green/grounds.ts).
    expect(LAWNS.map((l) => l.name)).toEqual(['Royal Avenue Gardens', 'Coronation Park', "The College's front lawns", "The College's terrace lawn", "The College's cricket field 1"]);
    expect(inRing(LAWNS[1]!.ring, -325, 800)).toBe(true);
  });

  it('hashes cells the same every time', () => {
    expect(cellHash(3, -7, 41)).toBe(cellHash(3, -7, 41));
    expect(cellHash(3, -7, 41)).not.toBe(cellHash(4, -7, 41));
  });
});

describe('placing the green', () => {
  it('tells fields from wood, roofs and water by the picture', () => {
    expect(isField([110, 140, 80])).toBe(true); // pasture
    expect(isField([150, 140, 95])).toBe(true); // hay
    expect(isField([40, 60, 35])).toBe(false); // wood
    expect(isField([150, 150, 152])).toBe(false); // slate or road
    expect(isField(undefined)).toBe(false);
  });

  it('puts herds on open fields, never in the town or on a steep bank', () => {
    const g = landscape();
    const herds = planHerds(g, { e0: -600, e1: 600, n0: -600, n1: 600 });
    expect(herds.length).toBeGreaterThan(3);
    for (const h of herds) for (const a of h.animals) expect(g.town(a.e, a.n)).toBe(false);
    const steep = planHerds(landscape({ groundAt: (e) => 30 + e * 0.5 }), { e0: -600, e1: 600, n0: -600, n1: 600 });
    expect(steep.length).toBe(0);
    // The same every time.
    expect(planHerds(g, { e0: -600, e1: 600, n0: -600, n1: 600 })).toEqual(herds);
  });

  it('puts sheds and washing lines beside houses, off them and off the roads', () => {
    const houses: [number, number][] = [];
    for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) houses.push([i * 24, j * 24]);
    const built = (e: number, n: number) => houses.some(([he, hn]) => Math.abs(e - he) < 5 && Math.abs(n - hn) < 4);
    const g = landscape({ town: () => true, built, onRoad: (e) => Math.abs(e - 250) < 4 });
    const { sheds, lines } = planGardens(g, { e0: 0, e1: 460, n0: 0, n1: 460 });
    expect(sheds.length + lines.length).toBeGreaterThan(10);
    for (const s of [...sheds, ...lines]) {
      expect(built(s.e, s.n)).toBe(false);
      expect(Math.abs(s.e - 250)).toBeGreaterThan(4);
    }
  });

  it('sets beds and palms on the Royal Avenue Gardens lawn, clear of the paths and the bandstand', () => {
    const { beds, palms } = planAvenueGardens(BANDSTAND.at);
    expect(beds.length).toBeGreaterThan(10);
    expect(palms.length).toBeGreaterThan(2);
    for (const b of [...beds, ...palms]) {
      expect(inRing(LAWNS[0]!.ring, b.e, b.n)).toBe(true);
      expect(Math.hypot(b.e - BANDSTAND.at[0], b.n - BANDSTAND.at[1])).toBeGreaterThan(6);
    }
  });

  it('draws hedgebanks along the dark lines of the picture, not across the fields or in the town', () => {
    const g = landscape();
    const segs = planHedges(g, { e0: -100, e1: 400, n0: -100, n1: 400 });
    expect(segs.length).toBeGreaterThan(40);
    for (const [e0, n0, e1, n1] of segs) {
      const onLine = (e: number, n: number) => Math.abs(n - 105) < 6 || Math.abs(e - 205) < 6;
      expect(onLine(e0, n0) && onLine(e1, n1)).toBe(true);
      expect(g.town(e0, n0)).toBe(false);
    }
    expect(nearLine([[0, 0], [10, 0]], 5, 3)).toBeCloseTo(3);
  });

  it('lays a hedgebank on the ground: ends on it, bent with it along, tilted with it across', () => {
    // A valley side falling to the south (1 in 2) with a hollow across it at e = 5.
    const ground = (e: number, n: number) => 20 + 0.5 * n - 1.5 * Math.exp(-((e - 5) ** 2) / 4);
    const f = hedgeFit([0, 0, 10, 0], ground);
    expect(f.h0).toBeCloseTo(ground(0, 0));
    expect(f.h1).toBeCloseTo(ground(10, 0));
    // The hollow is under the middle of the length: the bank dips into it instead of bridging it.
    expect(f.bend[1]).toBeCloseTo(ground(5, 0) - (f.h0 + f.h1) / 2);
    expect(f.bend[1]).toBeLessThan(-1);
    // Travelling east, the right is south, downhill: the ground falls to the right, 1 in 2.
    expect(f.cross).toBeCloseTo(-0.5, 2);
    // Two lengths meet at the same height at their shared end (no step), whatever the slope.
    const a = hedgeFit([0, 0, 10, 10], ground);
    const b = hedgeFit([10, 10, 20, 10], ground);
    expect(a.h1).toBeCloseTo(b.h0);
    expect(HEDGE_BENDS).toEqual([0.25, 0.5, 0.75]);
  });
});
