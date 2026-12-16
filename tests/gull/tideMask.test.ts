/**
 * The game's water is the picture's (src/gull/game/tideMask.ts).
 *
 * The river's picture draws water only inside the tidal outline and on 24 m of bank beyond it, so Victoria Road and
 * the Pannier Market's yard, on the old Mill Pool at 1.2 to 1.8 m above datum, are drawn dry at every tide. The
 * world took every cell under the water's level for water, so a gull that came down in the market paddled on the
 * cobbles in every file played near high water. These hold the world to the mask, on the real town.
 */
import { describe, expect, it } from 'vitest';
import { FreeFlight } from '../../src/gull/game/free';
import { Mode } from '../../src/gull/game/gull';
import { M4_WATER } from '../../src/gull/game/m4boat';
import { M5_WATER } from '../../src/gull/game/m5';
import { marketAt, MARKET_PLAN } from '../../src/gull/game/market';
import { TIDE_MARGIN_M, tideDistance, tideReaches } from '../../src/gull/game/tideMask';
import { v3, World } from '../../src/gull/game/world';
import { MASK_MARGIN_M } from '../../src/render/water';
import { Pilot } from './pilot';
import { realTideDistance, realTown } from './realtown';

/** Dry at every tide: low ground inland that the picture never floods. */
const DRY: [string, number, number][] = [
  ['Victoria Road before the market gate', -490, 378],
  ['Victoria Road west of the market', -520, 372],
  ['Victoria Road east of the market', -460, 392],
  ['Market Street', -455, 405],
];

/** Water at every tide the files play at. */
const WET: [string, number, number][] = [
  ['the river off the Embankment', -200, 400],
  ['the fairway off Kingswear', -40, 300],
  ['the river off Sandquay', -230, 1250],
  ['the Range, off the castle', 700, -900],
];

describe('the tide reaches where the picture draws water, and nowhere else', () => {
  it('has the picture’s own margin', () => {
    expect(TIDE_MARGIN_M).toBe(MASK_MARGIN_M);
  });

  it('reads the mask: deep in the river, far inland on Victoria Road, open sea off the mask', () => {
    const d = realTideDistance();
    expect(d(-200, 400)).toBeGreaterThan(30);
    expect(d(-490, 378)).toBeLessThan(-TIDE_MARGIN_M);
    expect(d(-9000, 0)).toBeGreaterThan(0);
    const spec = { cell: 8, nx: 2, ny: 2, e0: 0, n0: 0 };
    // Rows north to south: the first row is the northern one.
    const grey = [128 + 20, 128 - 60, 128 - 48, 128 - 50];
    const t = tideReaches(tideDistance(spec, (k) => grey[k]!));
    expect(t(4, 12)).toBe(true); // in the water
    expect(t(12, 12)).toBe(false); // 30 m inland
    expect(t(4, 4)).toBe(true); // 24 m inland: the margin's edge is drawn
    expect(t(12, 4)).toBe(false);
    expect(t(-50, 4)).toBe(true); // off the mask
  });

  it('leaves a world that was told nothing as it was: every cell under the level is water', () => {
    const h = new Float32Array(100).fill(1);
    const w = new World({ grids: [{ e0: 0, n0: 0, cell: 1, nx: 10, ny: 10, h }], waterLevel: 2 });
    expect(w.tideReaches(5, 5)).toBe(true);
    expect(w.isWater(5, 5)).toBe(true);
    const dry = new World({ grids: [{ e0: 0, n0: 0, cell: 1, nx: 10, ny: 10, h }], waterLevel: 2, tidal: (e) => e < 5 });
    expect(dry.isWater(2.5, 5)).toBe(true);
    expect(dry.isWater(7.5, 5)).toBe(false);
    expect(dry.surfaceAt(7.5, 5).h).toBeCloseTo(1, 5);
    expect(dry.raycast(v3(7.5, 5, 6), v3(7.5, 5, -2))?.water).toBe(false);
    expect(dry.raycast(v3(2.5, 5, 6), v3(2.5, 5, -2))?.water).toBe(true);
    expect(dry.supportUnder(v3(7.5, 5, 3), 0.3)).toEqual({ h: 1, water: false });
    expect(dry.supportUnder(v3(2.5, 5, 3), 0.3)).toEqual({ h: 2, water: true });
  });

  for (const water of [M5_WATER, M4_WATER]) {
    it(`keeps the low town dry and the river wet at ${water.toFixed(2)} m`, () => {
      const w = realTown(water);
      for (const [name, e, n] of DRY) {
        expect(w.isWater(e, n), name).toBe(false);
        expect(w.surfaceAt(e, n).h, name).toBeCloseTo(w.cellTop(e, n), 5);
      }
      for (const [name, e, n] of WET) {
        expect(w.isWater(e, n), name).toBe(true);
        expect(w.surfaceAt(e, n).h, name).toBeCloseTo(water, 5);
      }
      // The market's yard, a metre at a time: under the water's level, and ground.
      const y = MARKET_PLAN.yard;
      let under = 0;
      for (let u = y.u0 + 0.7; u < y.u1; u += 1) {
        for (let v = y.v0 + 0.7; v < y.v1; v += 1) {
          const [e, n] = marketAt(u, v);
          if (w.cellTop(e, n) < water) under++;
          expect(w.isWater(e, n), `yard (${u.toFixed(1)}, ${v.toFixed(1)})`).toBe(false);
        }
      }
      expect(under).toBeGreaterThan(300);
    });
  }

  it('stands a gull on the market’s cobbles at high water, and floats one in the river', () => {
    const m = new FreeFlight(realTown(M4_WATER)).init();
    m.start();
    const w = m.world;
    const g = m.gull;
    const p = new Pilot(m);
    const [e, n] = marketAt(19, 11);
    const foot = w.footAt(e, n);
    expect(foot).toBeLessThan(M4_WATER);
    g.spawn(v3(e, n, foot + 0.4), 0, -0.1);
    g.setMode(Mode.Ground);
    p.hold(3);
    expect(g.mode).toBe(Mode.Ground);
    expect(g.pos.h - foot).toBeLessThan(0.6);
    g.spawn(v3(-200, 400, M4_WATER + 0.4), 0, -0.1);
    g.setMode(Mode.Ground);
    p.hold(3);
    expect(g.mode).toBe(Mode.Water);
  }, 120_000);
});
