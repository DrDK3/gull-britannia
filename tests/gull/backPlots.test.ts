/**
 * Dartmouth's back gardens (the lead; review twelve, H-2): the green mask marks a back plot on the slopes behind the
 * town's houses, by rule inside the plan's ring, and nowhere else. On the real map data without a browser.
 */
import { describe, expect, it } from 'vitest';
import { GREEN_BOX, buildGreenMask, maskAt } from '../../src/render/green/greenMask';
import { BACK_PLOT, DARTMOUTH_GARDENS, KINGSWEAR_GARDENS, inside } from '../../src/render/layout67/plan';
import { realTownData } from '../fabric/realData';

const t = realTownData();
const rings = t.features.buildings.map((b) => b.r as [number, number][]);
const mask = buildGreenMask({ buildings: rings, onRoad: (e, n) => t.net.surfaceAt(e, n) !== undefined, groundAt: t.groundAt });

describe("Dartmouth 1967: the back plots on its slopes", () => {
  it('marks a plot only inside the ring, on a slope, near a building, off the roads and outside every outline', () => {
    let cells = 0;
    let kingswear = 0;
    for (let j = 0; j < GREEN_BOX.ny; j++) {
      for (let i = 0; i < GREEN_BOX.nx; i++) {
        const a = mask[(j * GREEN_BOX.nx + i) * 4 + 3]!;
        if (a === 255) continue;
        const e = GREEN_BOX.e0 + (i + 0.5) * GREEN_BOX.cell;
        const n = GREEN_BOX.n0 + (j + 0.5) * GREEN_BOX.cell;
        if (a === 0) {
          kingswear++;
          expect(KINGSWEAR_GARDENS.some((g) => inside(g.ring, e, n)), `full paint at ${e}, ${n}`).toBe(true);
          continue;
        }
        expect(a).toBe(BACK_PLOT.alpha);
        cells++;
        const at = `a back plot at ${e}, ${n}`;
        expect(DARTMOUTH_GARDENS.some((g) => inside(g.ring, e, n)), at).toBe(true);
        expect(t.net.surfaceAt(e, n), at).toBeUndefined();
        expect(mask[(j * GREEN_BOX.nx + i) * 4], `${at}: a lawn`).toBe(0);
        expect(mask[(j * GREEN_BOX.nx + i) * 4 + 2], `${at}: the town`).toBe(255);
        const slope = Math.hypot(t.groundAt(e + 4, n) - t.groundAt(e - 4, n), t.groundAt(e, n + 4) - t.groundAt(e, n - 4)) / 8;
        expect(slope, at).toBeGreaterThanOrEqual(BACK_PLOT.slope);
        expect(t.groundAt(e, n), at).toBeGreaterThanOrEqual(3.6);
      }
    }
    console.log(`back plots: ${cells} cells of 4 m (${((cells * 16) / 10000).toFixed(1)} ha); Kingswear's gardens ${kingswear} cells`);
    expect(kingswear).toBeGreaterThan(250);
    // Hectares of plots: enough to be seen from the river, and not the whole hill.
    expect(cells * 16).toBeGreaterThan(60_000);
    expect(cells * 16).toBeLessThan(400_000);
  }, 300_000);

  it('has no plot inside an outline', () => {
    let inOutline = 0;
    for (const r of rings) {
      let a = Infinity;
      let b = -Infinity;
      let c = Infinity;
      let d = -Infinity;
      for (const [e, n] of r) {
        a = Math.min(a, e);
        b = Math.max(b, e);
        c = Math.min(c, n);
        d = Math.max(d, n);
      }
      if (b < -900 || a > -180 || d < -350 || c > 800) continue;
      for (let e = GREEN_BOX.e0 + (Math.floor((a - GREEN_BOX.e0) / 4) + 0.5) * 4; e <= b; e += 4) {
        for (let n = GREEN_BOX.n0 + (Math.floor((c - GREEN_BOX.n0) / 4) + 0.5) * 4; n <= d; n += 4) {
          if (inside(r, e, n) && maskAt(mask, e, n, 3) !== 255) inOutline++;
        }
      }
    }
    expect(inOutline).toBe(0);
  }, 300_000);

  it('leaves the College, the Gardens, the old town on the level, the castle and Townstal as they were', () => {
    for (const [e, n, what] of [
      [-639, 1002, "the College's clock tower"],
      [-700, 950, "the College's ground"],
      [-363, 466, 'the Royal Avenue Gardens'],
      [-350, 400, 'the old town by St Saviour’s'],
      [-297, 303, 'the Embankment'],
      [522, -632, 'the castle'],
      [-1300, 400, 'Townstal'],
    ] as const) {
      expect(maskAt(mask, e, n, 3), what).toBe(255);
    }
  });

  it('paints the slopes the review looked at', () => {
    const plots = (e0: number, e1: number, n0: number, n1: number): number => {
      let c = 0;
      for (let e = e0; e < e1; e += 4) for (let n = n0; n < n1; n += 4) if (maskAt(mask, e, n, 3) === BACK_PLOT.alpha) c++;
      return c * 16;
    };
    expect(plots(-600, -440, 120, 320), 'the slope under Above Town, m²').toBeGreaterThan(3000);
    expect(plots(-560, -380, 520, 700), "Clarence Hill's backs, m²").toBeGreaterThan(3000);
  });
});
