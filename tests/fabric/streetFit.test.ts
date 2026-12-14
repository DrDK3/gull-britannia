/**
 * Houses and their streets, on the real town (public/geo, as the game loads it): how many street faces show a window
 * cut by the pavement, eaves at the pavement, or no door, drawn as before (storeys counted from each building's
 * lowest ground) and as now (from its street: src/render/fabric/streetFit.ts).
 */
import { describe, expect, it } from 'vitest';
import { landmarkFor } from '../../src/render/landmarks';
import { TOWNS } from '../../src/render/population';
import { doorBaysOn } from '../../src/render/fabric/bays';
import { RIVER_WALL_ODN, STOREY, TIDAL_MIN_M, atRiver, faceProfile, fitBuilding, measureFace, onRiverWall, perched, profileAt, wallInTide, type Drawn, type P2 } from '../../src/render/fabric/streetFit';
import { realTownData } from './realData';

interface Tally {
  faces: number;
  /** The lowest window row's sill is less than 0.3 m above the pavement (cut by it, or at kerb height). */
  sillLow: number;
  /** Eaves less than 2.2 m above the pavement. */
  eavesLow: number;
  /** No door can stand on the pavement. */
  noDoor: number;
}

function survey(): { before: Tally; after: Tally; lifted: { e: number; n: number; lift: number }[]; buildings: number } {
  const T = realTownData();
  const before: Tally = { faces: 0, sillLow: 0, eavesLow: 0, noDoor: 0 };
  const after: Tally = { faces: 0, sillLow: 0, eavesLow: 0, noDoor: 0 };
  const lifted: { e: number; n: number; lift: number }[] = [];
  let buildings = 0;
  for (const b of T.features.buildings) {
    if (b.r.length < 3) continue;
    const ce = b.r.reduce((a, p) => a + p[0], 0) / b.r.length;
    const cn = b.r.reduce((a, p) => a + p[1], 0) / b.r.length;
    if (!TOWNS.some((t) => ce >= t.eMin && ce <= t.eMax && cn >= t.nMin && cn <= t.nMax)) continue;
    if (landmarkFor(b.r)) continue;
    buildings++;
    let a = 0;
    for (let i = 0; i < b.r.length; i++) a += b.r[i]![0] * b.r[(i + 1) % b.r.length]![1] - b.r[(i + 1) % b.r.length]![0] * b.r[i]![1];
    const ccw = a >= 0;
    const ring: P2[] = ccw ? b.r : [...b.r].reverse();
    const flags = b.w ? (ccw ? [...b.w] : [...b.w].reverse().slice(1).concat([...b.w].reverse()[0]!)) : [];
    const party = (i: number) => flags[i] === '1';
    const eaves = b.s ? (b.e ?? b.t) : b.t;
    const storey = b.f ? Math.max(2.4, (eaves - b.b) / b.f) : STOREY;
    const fit = fitBuilding({ ring, b: b.b, eaves, t: b.t, party }, { surfaceAt: (e, n) => T.net.surfaceAt(e, n), groundAt: T.groundAt }, perched(ring));
    if (fit.lift > 0) lifted.push({ e: Math.round(ce), n: Math.round(cn), lift: +fit.lift.toFixed(2) });
    for (let i = 0; i < ring.length; i++) {
      const face = fit.faces[i]!;
      if (!face.street) continue;
      const p0 = ring[i]!;
      const p1 = ring[(i + 1) % ring.length]!;
      const S = { surfaceAt: (e: number, n: number) => T.net.surfaceAt(e, n), groundAt: T.groundAt };
      const g0 = Math.max(b.b, T.groundAt(p0[0], p0[1]));
      const g1 = Math.max(b.b, T.groundAt(p1[0], p1[1]));
      const old: Drawn = { datum: b.b, storey, eaves, ground: (f) => g0 + (g1 - g0) * f, checkF: 0.3 };
      const profile = faceProfile(S, p0, p1);
      const now: Drawn = { datum: fit.datum, storey, eaves: eaves + fit.lift, ground: (f) => profileAt(profile, f), wholeWindows: true, doors: doorBaysOn(profile, 0, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), fit.datum, eaves + fit.lift).length }; // facades: the bays fitted to the wall (bays.ts)
      for (const [d, t] of [[old, before], [now, after]] as const) {
        const m = measureFace(d, p0, p1, S);
        if (!Number.isFinite(m.eavesAbove)) continue;
        t.faces++;
        if (m.sillAbove < 0.3) t.sillLow++;
        if (m.eavesAbove < 2.2) t.eavesLow++;
        if (!m.door) t.noDoor++;
      }
    }
  }
  return { before, after, lifted, buildings };
}

describe('houses meet their streets', () => {
  const s = survey();
  const pct = (t: Tally, k: keyof Tally) => +((100 * t[k]) / t.faces).toFixed(1);
  const report = (t: Tally) => ({ faces: t.faces, sillLow: pct(t, 'sillLow'), eavesLow: pct(t, 'eavesLow'), noDoor: pct(t, 'noDoor') });
  console.log('street fit, % of street faces:', { before: report(s.before), after: report(s.after), buildings: s.buildings, lifted: s.lifted.length, maxLift: Math.max(0, ...s.lifted.map((x) => x.lift)) });

  it('finds the street faces of the towns', () => {
    expect(s.before.faces).toBeGreaterThan(600);
  });

  it('cuts almost no window with the pavement, and leaves almost no window at kerb height', () => {
    expect(pct(s.after, 'sillLow')).toBeLessThan(2);
    expect(pct(s.after, 'sillLow')).toBeLessThan(pct(s.before, 'sillLow') / 4);
  });

  it('keeps the eaves a storey above the pavement, but for buildings truly below their road', () => {
    expect(pct(s.after, 'eavesLow')).toBeLessThan(3);
  });

  it('lets a door stand on the pavement on most street faces', () => {
    expect(pct(s.after, 'noDoor')).toBeLessThan(25);
  });

  it('raises few buildings, and by little', () => {
    expect(s.lifted.length).toBeLessThan(s.buildings * 0.3);
    for (const x of s.lifted) expect(x.lift).toBeLessThanOrEqual(3.5);
  });
});

// Gull Britannia: (the lead; owner, 14 Dec 2026: "there are also areas where houses are in the water")
describe('a house at the tide', () => {
  // A bank at e = 0: the river's bed (-1 m) to the west, a garden at +4 m to the east.
  const bank = (e: number) => (e < 0 ? -1 : 4);
  const house: P2[] = [[-2, 0], [6, 0], [6, 8], [-2, 8]];
  const shore = { surfaceAt: () => undefined, groundAt: (e: number) => bank(e) };

  it('knows the wall that stands in it', () => {
    // The west wall (8 m) and the two metres of each side wall beyond the bank.
    expect(wallInTide(house, shore)).toBeGreaterThanOrEqual(10);
    expect(wallInTide(house, shore)).toBeLessThanOrEqual(14);
    // A party wall is no wall of its own (the ring is counter-clockwise: edge 3 is the west wall).
    expect(wallInTide(house, shore, (i) => i === 3)).toBeLessThanOrEqual(6);
    // A house up the garden is dry.
    expect(wallInTide(house.map(([e, n]) => [e + 12, n] as P2), shore)).toBe(0);
    // A slip or a quayside road outside the wall is no tide, however low it lies.
    expect(wallInTide(house, { surfaceAt: () => 1.2, groundAt: (e: number) => bank(e) })).toBe(0);
    expect(TIDAL_MIN_M).toBeGreaterThanOrEqual(2);
  });

  it('is not misled by low ground away from the river', () => {
    // The low town: streets at +1.5 m, no river bed in reach.
    const low = () => 1.5;
    expect(atRiver(low, 0, 0)).toBe(false);
    expect(wallInTide(house, { surfaceAt: () => undefined, groundAt: low })).toBe(0);
    expect(onRiverWall({ surfaceAt: () => undefined, groundAt: low }).groundAt(0, 0)).toBe(1.5);
  });

  it('believes the river wall at the river and the ground everywhere else', () => {
    const s = onRiverWall({ surfaceAt: () => undefined, groundAt: (e) => bank(e) });
    expect(s.groundAt(-1, 4)).toBe(RIVER_WALL_ODN);
    expect(s.groundAt(-20, 4)).toBe(RIVER_WALL_ODN);
    expect(s.groundAt(3, 4)).toBe(4);
    expect(s.groundAt(30, 4)).toBe(4);
    // A slip's or a road's surface is left as it is.
    expect(onRiverWall({ surfaceAt: () => 1.2, groundAt: (e) => bank(e) }).surfaceAt(-1, 4)).toBe(1.2);
  });
});
