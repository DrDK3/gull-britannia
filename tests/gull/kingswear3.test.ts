/** Kingswear's third round (agent kingswear3; docs/1967/kingswear-third.md), on the real map data without a browser. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { swingReach } from '../../src/gull/game/fleet67';
import { PASS_H } from '../../src/gull/game/jets';
import { FORE_STREET_CORNER, FORMATION_ODN, N_MAX, along, layKingswearFormation, platform2Road, pointAt, rakeOf, retainingWall, WALL } from '../../src/render/layout67/kingswearFormation';
import { KEEP_CLEAR, kingswearTrackPlan } from '../../src/render/layout67/kingswearTrack';
import { MODERN_ROADS_AT, STATION_TREELESS, WHARF_JETTY, inside, jettyParts, modernByName, treelessAt } from '../../src/render/layout67/plan';
import { mooringTrot } from '../../src/sim/env/trots';
import { feetInput, realTownData } from '../fabric/realData';

const t = realTownData();
// handoff: (roads) today's roads: the tests' real town now reads the roads of 1967, which no longer have these lanes.
const todayRoads = (JSON.parse(readFileSync(new URL('../../public/geo/roads.json', import.meta.url), 'utf8')) as { roads: { n?: string; l: [number, number][] }[] }).roads;
const lines = t.features.railway!.lines;
const plan = kingswearTrackPlan(lines);

function dist(e: number, n: number, line: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const de = be - ae;
    const dn = bn - an;
    const s = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
    best = Math.min(best, Math.hypot(e - ae - de * s, n - an - dn * s));
  }
  return best;
}

/** Distance from a point to a ring's edge, 0 inside it. */
function toRing(e: number, n: number, ring: readonly (readonly [number, number])[]): number {
  if (inside(ring, e, n)) return 0;
  return dist(e, n, [...ring, ring[0]!]);
}

describe('Kingswear 1967: platform 2 on its formation', () => {
  const road = platform2Road(lines)!;

  it('finds platform 2\'s road, and lays it level with the rest of the station', () => {
    expect(road).toBeDefined();
    let n = 0;
    for (let s = 2; s < 100; s += 2) {
      const p = pointAt(road, s, 0);
      if (p.n > N_MAX - 4) break;
      expect(t.groundAt(p.e, p.n), `s ${s}`).toBeCloseTo(FORMATION_ODN, 0);
      n++;
    }
    expect(n).toBeGreaterThan(20);
  });

  it('lowers only the cells beside the road, and is idempotent', () => {
    const values = Float32Array.from(t.town.values);
    // The real town is already cut: a second cut lowers nothing.
    expect(layKingswearFormation({ ...t.town.spec, values }, lines)).toBe(0);
    expect(values).toEqual(t.town.values);
    // A cell well away from the line keeps its level.
    const { e0, n0, cell, nx } = t.town.spec;
    for (const [e, n] of [[0, 0], [300, 400], [-200, 200]] as const) {
      const k = Math.floor((n - n0) / cell) * nx + Math.floor((e - e0) / cell);
      const a = along(road, e, n);
      expect(Math.abs(a.d) > 10 || a.end).toBe(true);
      expect(values[k]).toBe(t.town.values[k]);
    }
  });

  it('holds the bank behind with a wall that keeps out of the trains\' envelope', () => {
    const wall = retainingWall(lines, t.groundAt);
    expect(wall.length).toBeGreaterThan(30);
    // The bank falls away to the yard north of the island: no wall stands on the low ground there.
    expect(Math.max(...wall.map((w) => w.s))).toBeLessThan(154);
    for (const w of wall) {
      expect(w.top).toBeGreaterThan(FORMATION_ODN + 1.2);
      for (const p of [w.a, w.b]) {
        const d = Math.min(...plan.roads.map((r) => dist(p[0], p[1], r.line)));
        expect(d, `${p}`).toBeGreaterThan(2.5);
      }
    }
  });
});

describe('Kingswear 1967: the corner at the foot of Fore Street (B-13)', () => {
  it('has no ground coming up through the pavement, nor standing as a bank behind it', () => {
    const feet = feetInput(t).feetAt;
    for (const c of FORE_STREET_CORNER) expect(t.groundAt(c.at[0], c.at[1])).toBeLessThanOrEqual(c.to + 0.01);
    // Along the strip of pavement, and in the corner behind it: within a step of Fore Street's own level.
    let seen = 0;
    for (let e = 41; e <= 46; e += 0.5) {
      for (let n = 58; n <= 62; n += 0.5) {
        const h = t.net.surfaceAt(e, n, true);
        if (h === undefined || h > 8) continue;
        seen++;
        expect(feet(e, n) - h, `the ground over the street at ${e}, ${n}`).toBeLessThan(0.06);
      }
    }
    expect(seen).toBeGreaterThan(20);
    for (const [e, n] of [[45.5, 58.5], [47, 58.5], [48.5, 60]] as const) expect(t.groundAt(e, n), `the corner at ${e}, ${n}`).toBeLessThan(7);
  });
});

describe('Kingswear 1967: the wall climbs Fore Street in one line (B-11)', () => {
  const wall = retainingWall(lines, t.groundAt, (e, n) => t.net.surfaceAt(e, n));
  const was = retainingWall(lines, t.groundAt);

  it('has no step where two pieces meet, and an end face only at its two ends', () => {
    expect(wall.length).toBeGreaterThan(70);
    expect(wall.filter((w) => w.first)).toHaveLength(1);
    expect(wall.filter((w) => w.last)).toHaveLength(1);
    for (let i = 1; i < wall.length; i++) expect(Math.abs(wall[i]!.rake[0] - wall[i - 1]!.rake[1]), `the joint at ${wall[i]!.s} m`).toBeLessThan(1e-9);
    // No piece steeper than the street, and none that bends by more than 1 in 12 from the last.
    const grade = wall.map((w) => (w.rake[1] - w.rake[0]) / 2);
    expect(Math.max(...grade.map(Math.abs))).toBeLessThan(0.15);
    for (let i = 1; i < grade.length; i++) expect(Math.abs(grade[i]! - grade[i - 1]!), `the bend at ${wall[i]!.s} m`).toBeLessThan(1 / 12);
  });

  it('is nowhere under the pavement beside it, and otherwise about as high as it was', () => {
    // The parapet stands on the raked line: its coping is a metre over it.
    let raised = 0;
    for (const w of wall) {
      for (let d = WALL.face + 0.6; d <= WALL.face + WALL.back; d += 0.4) {
        const p = w.at(d);
        const mid = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] as const;
        const h = t.net.surfaceAt(mid[0], mid[1]);
        if (h === undefined) continue;
        expect(h - w.top, `the pavement over the wall at ${w.s} m`).toBeLessThan(0.1);
        break;
      }
      const d = w.top - was.find((x) => x.s === w.s)!.top;
      if (Math.abs(d) > 0.2) raised++;
      expect(d, `the top at ${w.s} m`).toBeGreaterThan(-0.2);
    }
    expect(raised).toBeLessThanOrEqual(3);
  });

  it('leaves a level run level, and lifts a line to its floor', () => {
    expect(rakeOf([5, 5, 5, 5], () => undefined)).toEqual([5, 5, 5, 5, 5]);
    // A stair of 0.3 m comes out as one slope.
    const stair = rakeOf([5, 5.3, 5.6, 5.9, 6.2, 6.5, 6.8], () => undefined);
    for (let i = 1; i < stair.length; i++) expect(stair[i]! - stair[i - 1]!).toBeCloseTo(0.3, 6);
    expect(Math.min(...rakeOf([5, 5, 5, 5], () => 6))).toBeCloseTo(6, 9);
  });
});

describe('Kingswear 1967: the station\'s ground', () => {
  it('grows no garden tree on the platforms or the forecourt', () => {
    expect(treelessAt(108, 124)).toBe(true);
    for (const [e, n] of STATION_TREELESS) expect(Number.isFinite(e + n)).toBe(true);
    expect(treelessAt(-200, 300)).toBe(false);
  });

  it('takes out today\'s car-park lanes on the wharf, and nothing else of Kingswear\'s', () => {
    for (const m of MODERN_ROADS_AT) {
      const hits = todayRoads.filter((r) => r.l.some(([e, n]) => Math.hypot(e - m.at[0], n - m.at[1]) < 1.5));
      expect(hits.length, m.source).toBeGreaterThan(0);
      for (const r of hits) expect(modernByName(r.n, r.l)).toBe(true);
    }
  });
});

describe('Kingswear 1967: the wharf\'s jetty', () => {
  const parts = jettyParts();

  it('stands off the wharf into the water, low', () => {
    expect(parts.length).toBe(2);
    const head = parts[1]!;
    expect(t.geo.bedElevation(head.n, head.e)).toBeLessThan(-2);
    expect(WHARF_JETTY.deck).toBeLessThan(PASS_H - 30);
  });

  it('keeps clear of every mooring\'s swing and every trot', () => {
    for (const m of t.features.moorings) {
      // A boat on a trot lies along it within her own length of the buoys; one on a single buoy swings right round.
      const reach = mooringTrot(m) === undefined ? swingReach(m.l, m.v) : m.l + 2;
      const d = Math.min(...parts.map((p) => toRing(m.e, m.n, p.ring)));
      expect(d, `${m.e}, ${m.n}`).toBeGreaterThan(reach + 3);
    }
    expect(t.features.moorings.length).toBeGreaterThan(100);
  });

  it('keeps clear of the trains and the garrison\'s places', () => {
    for (const p of parts) {
      for (const [e, n] of p.ring) {
        expect(Math.min(...plan.roads.map((r) => dist(e, n, r.line)))).toBeGreaterThan(2.5);
        for (const k of KEEP_CLEAR) expect(Math.hypot(e - k.e, n - k.n), k.id).toBeGreaterThan(k.r);
      }
    }
  });
});
