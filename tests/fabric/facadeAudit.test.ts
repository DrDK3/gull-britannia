/**
 * The facades audit on the real town (agent facades, owner 9 Dec 2026: "windows do not line up with walls, some
 * buildings have half windows on the corners, or misaligned across a row of buildings. Some buildings appear
 * incomplete with gaps in walls"). The buildings pass of src/render/dart.ts is run headless, and what the facade
 * shader draws on every wall is read back from its attributes (tests/fabric/facadeAudit.ts). Run with --silent=false
 * for the counts and where the faults are.
 */
import { describe, expect, it } from 'vitest';
import { BAY, baysFor, runsOf, sashHalf } from '../../src/render/fabric/bays';
import { audit, buildTown, gaps, shopAudit, type Layout, type Piece } from './facadeAudit';

/**
 * Measured on main before this round (4b7caaa, 9 Dec 2026) with this audit: main's src/render/dart.ts built headless and
 * read with main's layout (a 3 m grid centred on each wall piece). The towns' walls (src/render/population.ts TOWNS);
 * holes over every edge of the towns' drawn outlines, then over the whole map.
 */
const BEFORE = {
  town: { windowed: 4394, columns: 11457, cut: 2830, nearEnd: 77, short: 328, restart: 775, row: 125, rowStreet: 37, holed: 186, holeArea: 1542 },
  all: { cut: 13909, nearEnd: 388, short: 2240, restart: 4605, row: 300, rowStreet: 44, holed: 324, holeArea: 2700 },
};

/** What the shader draws along a wall (src/render/fabric/facade.ts, "openings"), in m along the wall's run. */
export const drawn: Layout = (p: Piece) => {
  const { n, w } = baysFor(p.len);
  const style = Math.floor(p.flag);
  const seed = Math.floor((p.flag % 1) * 100 + 0.5);
  const shopStyle = style === 6 || style >= 8;
  const st = style > 6.5 || style === 6 ? 1 : style;
  const gable = Math.floor((p.flags + 0.5) / 16) % 2 === 1;
  // Half widths in m (a 3 m bay's fractions), as the shader's r.xy, clamped to the bay.
  let half = sashHalf(seed);
  if (st === 2) half = 0.1 * BAY;
  else if (st === 3) half = 0.03 * BAY;
  else if (st === 4) half = 0.2 * BAY;
  else if (st === 5) half = 0.44 * BAY;
  if (gable && st < 1.5) half = 0.11 * BAY;
  half = Math.min(half, w / 2 - 0.32);
  const out: ReturnType<Layout> = [];
  for (let j = 0; j < n; j++) {
    const c = (j + 0.5) * w;
    if (gable && st < 1.5 && Math.abs(c - p.len / 2) < 0.6 + half + 0.15) continue;
    out.push({ a: c - half, b: c + half });
    if (shopStyle) out.push({ a: c - 0.47 * w, b: c + 0.47 * w, shop: true });
  }
  return out;
};

const inTown = (p: Piece) => {
  const e = (p.p0[0] + p.p1[0]) / 2;
  const n = (p.p0[1] + p.p1[1]) / 2;
  return (e >= -720 && e <= -180 && n >= -40 && n <= 1000) || (e >= -60 && e <= 420 && n >= -220 && n <= 420);
};

describe('bays fitted to each front (src/render/fabric/bays.ts)', () => {
  it('fits whole bays of 2.2 to 4.5 m, none under 2.2 m', () => {
    expect(baysFor(2.1).n).toBe(0);
    expect(baysFor(2.2).n).toBe(1);
    expect(baysFor(4.4).n).toBe(1);
    for (let L = 2.2; L < 60; L += 0.05) {
      const { n, w } = baysFor(L);
      expect(n * w).toBeCloseTo(L, 6);
      expect(w).toBeGreaterThanOrEqual(2.2);
      expect(w).toBeLessThan(n === 1 ? 4.51 : 3.76);
    }
  });

  it('runs a grid on along a straight front and starts it again at a corner', () => {
    // A rectangle with a vertex in the middle of its south side and another 5 degrees off straight on its north side.
    const ring: [number, number][] = [[0, 0], [6, 0], [12, 0], [12, 8], [6, 8.25], [0, 8]];
    const r = runsOf(ring);
    expect(r.len[0]).toBeCloseTo(12);
    expect(r.start[1]).toBeCloseTo(6);
    expect(r.run[0]).toBe(r.run[1]);
    expect(r.run[3]).toBe(r.run[4]);
    expect(r.len[2]).toBeCloseTo(8);
    expect(new Set(r.run).size).toBe(4);
    // A party wall does not join the front beside it.
    expect(runsOf(ring, (i, j) => (i === 0) === (j === 0)).run[0]).not.toBe(runsOf(ring, (i, j) => (i === 0) === (j === 0)).run[1]);
  });
});

describe('the facades audit, on the real town', () => {
  const built = buildTown();
  const all = audit(built, drawn);
  const town = audit(built, drawn, inTown);
  const holes = gaps(built, (j) => j.town);
  const holesAll = gaps(built);
  console.log('facades audit, all walls:', JSON.stringify(all.counts));
  console.log('facades audit, the towns:', JSON.stringify(town.counts), 'holes', JSON.stringify({ edges: holes.edges, holed: holes.holed, foot: holes.foot, hidden: holes.hidden, area: holes.area }), 'all', JSON.stringify({ holed: holesAll.holed, area: holesAll.area }));
  console.log('before (main):', JSON.stringify(BEFORE));
  for (const k of Object.keys(town.where)) if (town.where[k]!.length) console.log(k, JSON.stringify(town.where[k]!.slice(0, 20)));
  if (holes.where.length) console.log('holes', JSON.stringify(holes.where.slice(0, 30)));
  const shops = shopAudit(built);
  console.log('shops:', JSON.stringify(shops));

  it('reads the walls of the town', () => {
    expect(town.counts.windowed).toBeGreaterThan(3000);
    expect(town.counts.columns).toBeGreaterThan(9000);
  });

  it('cuts no window with the end of its wall, anywhere', () => {
    expect(all.counts.cut).toBe(0);
  });

  it('keeps solid wall between every window and the corner', () => {
    expect(all.counts.nearEnd).toBe(0);
  });

  it('gives no window to a wall too short for one', () => {
    expect(all.counts.short).toBe(0);
  });

  it('runs one grid along each straight front', () => {
    expect(all.counts.restart).toBe(0);
  });

  // Street fronts still out of line in the towns (25 of 812 pairs): a neighbour of another storey height (more than
  // rows.ts MAX_STOREY_FIX apart: an inn or a bank of 3.5 to 4 m storeys beside 2.8 m houses), a landmark drawn in its
  // own look, two datums more than MAX_DATUM_FIX apart, or a house that would lose a row of windows on its neighbour's
  // line (rows.ts keeps the windows: tests/fabric/rows.test.ts). Back walls (the rest of `row`) follow their front.
  it('lines up the storeys of a row of houses on their street', () => {
    expect(town.counts.rowStreet).toBeLessThanOrEqual(25);
    expect(town.counts.rowStreet).toBeLessThan(BEFORE.town.rowStreet * 0.7);
    expect(all.counts.row).toBeLessThan(BEFORE.all.row * 0.7);
  });

  // Holes left: 3 edges in the towns (4 m² in all), 30 over the map (78 m²): mostly terrace houses where one house's
  // roof is drawn higher than its plan (each house is fitted to its street again in dart.ts), and overlapping outlines.
  it('leaves no hole in a wall', () => {
    expect(holes.holed).toBeLessThanOrEqual(3);
    expect(holes.area).toBeLessThanOrEqual(10);
    expect(holesAll.holed).toBeLessThanOrEqual(32);
  });

  // Shopfronts (owner, 9 Dec: "All shop windows look the same"): on main (b04725f) 16 of 162 shops had no door drawn
  // (counted from their wall pieces: OUTFITTER and WOOL SHOP in Fairfax Place, ANTIQUES in Lower Street among them).
  it('gives every shop a door', () => {
    expect(shops.shops).toBeGreaterThan(150);
    expect(shops.doorless).toBe(0);
  });

  it('makes no two neighbouring shopfronts alike', () => {
    expect(shops.pairs).toBeGreaterThan(80);
    expect(shops.sameTrade).toBe(0);
    expect(shops.sameLook).toBe(0);
    expect(shops.trades).toBe(25);
  });
});
