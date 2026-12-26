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
import { FLAG } from '../../src/render/fabric/facade';
import { listedHouse } from '../../src/render/fabric/listed';
import { RIVER_WALL_ODN, TIDE_ODN, atRiver } from '../../src/render/fabric/streetFit';
import { M4_WATER } from '../../src/gull/game/m4boat';
import { M5_WATER } from '../../src/gull/game/m5';
import { rampDoorBayOn } from '../../src/render/fabric/bays';
import { realTownData } from './realData';
import { drawnGroundOf } from './wayAudit';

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
    // (The lead, O-44) 207 before the houses' shelves and 217 with them: behind a row the ground is now level where
    // the hill fell, so ten more pairs of back walls differ by more than the ground between them does. No floor moved
    // (the rows are lined up on the street's ground as before: `streetFit` in src/render/dart.ts).
    // (platforms) 201 with the houses raised onto their hill, a touching group together (hillLift.ts).
    // (The lead) 231 with a raised house on a street keeping its ground floor at its pavement: raised whole, 152
    // houses stood over their streets with no door. Such a house is the taller by its lift, so its storeys are divided
    // afresh and 30 more pairs (of 2,154) differ from a neighbour's; on the towns' street fronts 22 of 25, as before.
    // (The lead, O-73: `RoadNetwork.meetRoadEnds`) 241 with the pieces of a road meeting at one level: a house by a
    // mended joint reads a street up to 0.6 m higher or lower. Of the eleven more, six were within a hand of the
    // limit already (0.27 to 0.30 m, now 0.33 to 0.40: Mount Boone Hill, Crowther's Hill), two on Townstal Hill had no
    // storey line under their eaves to compare until the street lifted them, and three are one house in Kingswear at
    // (240, 180), whose floors moved 0.7 m to its other neighbour's.
    // (storeys) 254 with 322 houses given their street's storeys (src/render/fabric/streets67.ts): two houses of one
    // row of windows had no floors to compare, two of three have two. On the towns' street fronts 24 of 25.
    // (level12) 255: 249 on the base, and six ends of the long houses now drawn as rows (src/render/fabric/levelRows.ts). No
    // floor moved: the ground along the house at the end is nearer its neighbour's than the ground along the whole long front was.
    expect(all.counts.row).toBeLessThanOrEqual(255);
  });

  // Holes left: 3 edges in the towns (4 m² in all), 30 over the map (78 m²): mostly terrace houses where one house's
  // roof is drawn higher than its plan (each house is fitted to its street again in dart.ts), and overlapping outlines.
  it('leaves no hole in a wall', () => {
    // (The lead, O-44) 2 and 24 since a wall's foot is read along its whole length (fitBuilding), not at its ends alone.
    expect(holes.holed).toBeLessThanOrEqual(3);
    expect(holes.area).toBeLessThanOrEqual(10);
    expect(holesAll.holed).toBeLessThanOrEqual(26);
  });

  // Shopfronts (owner, 9 Dec: "All shop windows look the same"): on main (b04725f) 16 of 162 shops had no door drawn
  // (counted from their wall pieces: OUTFITTER and WOOL SHOP in Fairfax Place, ANTIQUES in Lower Street among them).
  // (market, O-65) 150 since the Pannier Market's south range is the market's own: its outer walls are blind (list entry
  // 1297094), and its two shops by rule (Home & Hardware, Greek Delight: today's names) went with them.
  // (hollows) A house whose street is a ramp too steep for a level doorstep has its door where the street comes nearest
  // its floor, with steps up to it (src/render/fabric/bays.ts rampDoorBayOn): 67 houses, of which 65 had no door at all.
  it('gives a house on a ramp a door with steps up to it', () => {
    console.log('doors on a ramp:', built.rampDoors.length, JSON.stringify(built.rampDoors.map((r) => [r.num, Math.round(r.e), Math.round(r.n), +r.steps.toFixed(2)])));
    expect(built.rampDoors.length).toBeGreaterThanOrEqual(60);
    for (const r of built.rampDoors) expect(r.steps).toBeLessThanOrEqual(1.5);
    // The house by the Warfleet arch lost its door when the lane beside it became a ramp; the ground as it is cut now
    // gives it a level bay again (it needs no steps).
    const job = built.jobs.find((j) => j.num === 3526)!;
    const onRing = (p: [number, number]) => job.ring.some((a, i) => {
      const b = job.ring[(i + 1) % job.ring.length]!;
      const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
      const f = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2));
      return Math.hypot(a[0] + (b[0] - a[0]) * f - p[0], a[1] + (b[1] - a[1]) * f - p[1]) < 0.03;
    });
    expect(built.pieces.some((p) => p.doors > 0 && onRing(p.p0) && onRing(p.p1))).toBe(true);
    // A front whose street climbs past its floor: the bay just under it; one all under its street: none.
    expect(rampDoorBayOn([[0, 10], [1, 13]], 0, 12, 12, 11.2, 18)).toEqual({ k: 1, steps: expect.closeTo(0.19, 2) as number });
    expect(rampDoorBayOn([[0, 13], [1, 16]], 0, 12, 12, 11.2, 18)).toBeUndefined();
  });

  it('gives every shop a door', () => {
    expect(shops.shops).toBeGreaterThanOrEqual(150);
    expect(shops.doorless).toBe(0);
  });

  // Houses at the tide (owner, 14 Dec 2026: "there are also areas where houses are in the water, for example towards
  // Dartmouth castle"): along Southtown, below Warfleet Road and on the way to the castle the outlines reach past the
  // bank, and the houses were drawn down to the foreshore, windows at the waterline. Each now stands on a river wall
  // (src/render/fabric/streetFit.ts, "at the tide").
  it('stands a house at the tide on a river wall', () => {
    const t = realTownData();
    const tidal = new Set(built.tidal);
    // Southtown's five, the two below Warfleet Road, the one by the Lower Ferry's old yard and the one towards the castle.
    for (const k of [3256, 3258, 3259, 3260, 3261, 3234, 3569, 3593, 3720]) expect(tidal.has(k), `building ${k}`).toBe(true);
    expect(tidal.size).toBeGreaterThanOrEqual(15);
    expect(tidal.size).toBeLessThanOrEqual(30);
    console.log('at the tide:', JSON.stringify([...tidal].sort((a, b) => a - b)));
    // No listed house is among them: the Quay's, Bayard's Cove's and the Lower Ferry's stand on their quays, and a low
    // street by the Boat Float is no tide. Nor is any shop: No. 3110 was, with a wall over the Boat Float's north-east
    // corner as the survey's bank had it, until the Float was given its own walls and a level quay behind them
    // (src/render/boatfloatPlan.ts).
    for (const k of tidal) expect(listedHouse(k), `listed ${k}`).toBeUndefined();
    expect(built.shops.filter((sh) => tidal.has(sh.num)).map((sh) => sh.num)).toEqual([]);
    // The river wall's top is clear of the highest water any file plays at.
    expect(RIVER_WALL_ODN).toBeGreaterThanOrEqual(Math.max(M4_WATER, M5_WATER) + 0.5);
    // Their walls: where a wall's foot is in the tide it believes the river wall's top (so no window is cut by it
    // and none is under it), carries no door, and still reaches down to the bed.
    const bit = (p: Piece) => Math.floor(p.flags / FLAG.riverWall) % 2 === 1;
    const flagged = built.pieces.filter(bit);
    expect(flagged.length).toBeGreaterThan(60);
    let inTide = 0;
    for (const p of flagged) {
      const len = Math.hypot(p.p1[0] - p.p0[0], p.p1[1] - p.p0[1]);
      if (len < 2.4) continue;
      const ue = (p.p1[0] - p.p0[0]) / len;
      const un = (p.p1[1] - p.p0[1]) / len;
      const wetAt = (q: number) => {
        const e = p.p0[0] + ue * q + un * 0.8;
        const n = p.p0[1] + un * q - ue * 0.8;
        return t.groundAt(e, n) < TIDE_ODN - 0.3 && t.net.surfaceAt(e, n) === undefined && atRiver(t.groundAt, e, n);
      };
      const wet0 = wetAt(0.4) && wetAt(1.0);
      const wet1 = wetAt(len - 0.4) && wetAt(len - 1.0);
      if (wet0) expect(p.g0, `wall at ${p.p0.map((x) => x.toFixed(1)).join(', ')}`).toBeGreaterThanOrEqual(RIVER_WALL_ODN - 0.05);
      if (wet1) expect(p.g1, `wall at ${p.p1.map((x) => x.toFixed(1)).join(', ')}`).toBeGreaterThanOrEqual(RIVER_WALL_ODN - 0.05);
      if (wet0 && wet1 && wetAt(len / 2)) {
        inTide++;
        expect(p.doors, `a door over the water at ${p.p0.map((x) => x.toFixed(1)).join(', ')}`).toBe(0);
        expect(Math.min(p.bot0, p.bot1)).toBeLessThan(TIDE_ODN);
      }
    }
    // Nine walls stand wholly in it (the rest only at one end, or along a slip).
    expect(inTide).toBeGreaterThanOrEqual(8);
  });

  // (O-44; owner, 14 Dec 2026: "Houses on hills seem to appear buried into the hill at the rear of the house.") A
  // house on a hillside stands on a shelf cut for it (src/render/layout67/hillCut.ts). Measured before the cut, inside
  // the towns' grid: 3,456 m of wall facing the hill showed under 1.8 m at its better end (645 m of it nothing at
  // all); after it 683 m (82 m). What is left is landmarks on their own ground (St Barnabas, in its hill as built),
  // houses under a road's bank, where the road has set the ground, houses whose eaves the data has low on a level
  // quay or yard, and the house below another, which is not undermined for it.
  it('shows a storey of a house above the hill behind it', () => {
    const t = realTownData();
    const g = t.town.spec;
    const drawn = drawnGroundOf(t);
    const inGrid = (e: number, n: number) => e > g.e0 + 8 && n > g.n0 + 8 && e < g.e0 + g.nx * g.cell - 8 && n < g.n0 + g.ny * g.cell - 8;
    let total = 0;
    let none = 0;
    let low = 0;
    for (const p of built.pieces) {
      if (p.len < 2.5) continue;
      const me = (p.p0[0] + p.p1[0]) / 2;
      const mn = (p.p0[1] + p.p1[1]) / 2;
      if (!inGrid(me, mn)) continue;
      const ue = (p.p1[0] - p.p0[0]) / p.len;
      const un = (p.p1[1] - p.p0[1]) / p.len;
      // A wall with a road or a pavement before it is the street's business (streetFit.ts), not the hill's.
      let road = false;
      for (const d of [0.8, 2.0, 3.2]) for (const f of [0.2, 0.5, 0.8]) if (t.net.surfaceAt(p.p0[0] + ue * p.len * f + un * d, p.p0[1] + un * p.len * f - ue * d) !== undefined) road = true;
      if (road) continue;
      total += p.len;
      // (platforms) The hill as it is drawn half a metre out at the wall's two ends (tests/fabric/wayAudit.ts
      // drawnGroundOf), not the ground the wall was drawn for: walls now keep their windows clear of the higher of the
      // grid's sample and the ground as drawn, and the wall's belief is no longer the hill. On the start of the second
      // round (d1837cd) 622 m read this way (78 m showing nothing), against 699 m (109 m) read the old way.
      const at = (f: number) => drawn(p.p0[0] + ue * (p.len * f) + un * 0.5, p.p0[1] + un * (p.len * f) - ue * 0.5);
      const ends = [0.4 / p.len, 1 - 0.4 / p.len];
      const show = Math.max(p.top0 - at(ends[0]!), p.top1 - at(ends[1]!));
      if (show < 0) none += p.len;
      if (show < 1.8) low += p.len;
    }
    console.log('walls facing the hill (m):', total.toFixed(0), 'showing under 1.8 m:', low.toFixed(0), 'nothing:', none.toFixed(0));
    expect(total).toBeGreaterThan(50000);
    // (agent ways) 717 m at the start of the round; 699 m once a road's corridor beyond its own reach may be cut.
    // (platforms) 143 m and 40 m once a house the shelf could not free is raised (src/render/layout67/hillLift.ts).
    expect(low).toBeLessThanOrEqual(143.5);
    expect(none).toBeLessThanOrEqual(40.5);
  });

  it('makes no two neighbouring shopfronts alike', () => {
    expect(shops.pairs).toBeGreaterThan(80);
    expect(shops.sameTrade).toBe(0);
    expect(shops.sameLook).toBe(0);
    // (review 11, C-21) Every trade but the post office, which chance no longer deals: it is for a named house.
    expect(shops.trades).toBe(37); // (trades2) and the eight new words; (trades) 29 with the 24 that chance deals and five of the record's own on shops by rule (src/render/fabric/trades67.ts)
  });
});
