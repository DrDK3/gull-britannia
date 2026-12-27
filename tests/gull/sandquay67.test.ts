import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { M4 } from '../../src/gull/game/m4';
import { LATER_AT, features1967, laterAt, modernBuilding, roads1967 } from '../../src/gull/view/era1967';
import { landmarkFor } from '../../src/render/landmarks';
import { AREAS, KINGSWEAR_LATER, housePartRing, inside, kingswearLater, kingswearParts } from '../../src/render/layout67/plan';
import type { RoadsData } from '../../src/render/population';
import { buildSandquay67 } from '../../src/render/sandquay67';
import { CHIMNEY, GANGWAY, HOTEL, NOSS_PLANT, NOSS_SHEDS, NOSS_SLIPS, SANDQUAY_BLOCKS, SANDQUAY_BUILDINGS, SLIPS, SQ_QUAY_C, sq, sqOf, yardRing } from '../../src/render/sandquay67/plan';
import { realTownData } from '../fabric/realData';

const GEO = new URL('../../public/geo/', import.meta.url);
const today = JSON.parse(readFileSync(new URL('features.json', GEO), 'utf8')) as DartFeatures;
const roadsToday = JSON.parse(readFileSync(new URL('roads.json', GEO), 'utf8')) as RoadsData;
const centre = (r: readonly (readonly [number, number])[]) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length] as const;
const isNew = (b: DartFeatures['buildings'][number]) => SANDQUAY_BUILDINGS.some((x) => x.r[0]![0] === b.r[0]![0] && x.r[0]![1] === b.r[0]![1] && x.t === b.t);

/** Distance from (e, n) to the segment a-b. */
function toSegment(e: number, n: number, a: readonly [number, number], b: readonly [number, number]): number {
  const [ae, an] = a;
  const [be, bn] = b;
  const l2 = (be - ae) ** 2 + (bn - an) ** 2 || 1;
  const u = Math.max(0, Math.min(1, ((e - ae) * (be - ae) + (n - an) * (bn - an)) / l2));
  return Math.hypot(ae + (be - ae) * u - e, an + (bn - an) * u - n);
}

describe('Sandquay in 1967', () => {
  it('leaves every other building its number, so the town keeps its fronts, shops and chimneys', () => {
    // A building's look is seeded by its number (src/render/dart.ts). The two buildings taken out here leave a gap;
    // were the rest renumbered, 2,171 houses would change their chimneys and the baked roofs under the perches.
    const area = AREAS.find((a) => a.id === 'sandquay')!;
    const was = new Map<unknown, number>();
    let n = 0;
    for (const b of today.buildings) {
      // Gull Britannia (kingswear2): Kingswear's later houses keep their numbers too (KINGSWEAR_LATER).
      // (the lead, O-16) and so do the single buildings of LATER_AT (the Ferry Office in the river).
      // (roads) and so do the houses of every area marked keepNumbers (Townstal's later estates).
      const kept = AREAS.some((a) => a.keepNumbers && a.buildings !== false && inside(a.ring, ...centre(b.r)));
      if (modernBuilding(b) && !inside(area.ring, ...centre(b.r)) && !kept && !kingswearLater(b.r) && !laterAt(b.r)) continue;
      was.set(b.r, n++);
    }
    // The numbers were settled at this count. A new rule that removes a building must not lower it: mark the area
    // keepNumbers (src/render/layout67/plan.ts), or have modernBuilding(b, true) pass the building over.
    expect(n).toBe(5315);
    expect(today.buildings.filter((b) => !modernBuilding(b, true)).length).toBe(5315);
    const f = features1967(today);
    const seen = new Set<number>();
    let moved = 0;
    f.buildings.forEach((b, i) => {
      expect(b.k).toBeDefined();
      expect(seen.has(b.k!)).toBe(false);
      seen.add(b.k!);
      if (was.has(b.r)) expect(b.k).toBe(was.get(b.r));
      if (b.k !== i) moved++;
    });
    // Gull Britannia (kingswear2): less Kingswear's later houses, which keep their numbers but are not drawn.
    // (roads) and less Townstal's later estates, whose houses keep their numbers too (the areas townstal-* and two more).
    const estates = today.buildings.filter((b) => AREAS.some((a) => a.keepNumbers && a.id !== 'sandquay' && a.buildings !== false && inside(a.ring, ...centre(b.r)))).length;
    expect(estates).toBe(150);
    expect(f.buildings.length).toBe(5313 - KINGSWEAR_LATER.length - LATER_AT.length - estates + f.buildings.filter((b) => !was.has(b.r)).length);
    // (the lead, O-21) and the commercial building of 2023 on Noss Creek's mud (tests/gull/creek67.test.ts).
    // (roofs12) and thirteen of the 1970s at Townstal: the estate on Collingwood Road and the schools on Milton Lane.
    // (plots12) and the apartments midway along Victoria Road.
    expect(LATER_AT.length).toBe(24); // (noss2, D517) seven more at Noss
    expect(f.buildings.some((b) => b.n === 'Ferry Office')).toBe(false);
    // (the lead; owner, 14 Dec 2026: "a random building in the road running alongside coronation park") The sliver
    // of an outline along the middle of the road on the park's south-west side is not drawn, and nothing else is there.
    expect(f.buildings.some((b) => b.n === 'Fishermen\u2019s Store' || b.n === "Fishermen's Store")).toBe(false);
    expect(f.buildings.some((b) => Math.hypot(centre(b.r)[0] + 335.6, centre(b.r)[1] - 735.8) < 6)).toBe(false);
    // Every building listed after the two removed ones sits one or two places up the list, with its number unchanged.
    expect(moved).toBeGreaterThan(2000);
  });

  it('takes away today’s terrace and the block beside it, and nothing else', () => {
    const area = AREAS.find((a) => a.id === 'sandquay')!;
    const gone = today.buildings.filter((b) => inside(area.ring, ...centre(b.r)));
    // The terrace of 2003-06 (the long block by the road) and the block between it and the ferry's buildings.
    expect(gone.length).toBe(2);
    for (const b of gone) expect(modernBuilding(b)).toBe(true);
    // The buildings by the ferry, the house by the road and the college's boathouses stay.
    const kept = realTownData().features.buildings;
    for (const [e, n] of [[-279.8, 1088.3], [-290.0, 1033.0], [-340.3, 1164.8], [-386.0, 1261.6]] as const) {
      expect(kept.some((b) => inside(b.r, e, n)), `(${e}, ${n})`).toBe(true);
    }
  });

  it('adds the hotel, its wing, the sheds and the engine house, each with its 1967 look', () => {
    const f = realTownData().features.buildings;
    expect(f.filter(isNew).length).toBe(SANDQUAY_BUILDINGS.length);
    for (const b of SANDQUAY_BUILDINGS) {
      const spec = landmarkFor(b.r);
      expect(spec?.id, b.id).toBe(`sandquay67-${b.id}`);
      expect(spec?.walls).toBe(b.look.walls);
      expect(['verified', 'inferred', 'guessed']).toContain(b.confidence);
    }
    // The hotel is cream under a red roof, three storeys (3 m or more each) to its eaves.
    const hotel = SANDQUAY_BUILDINGS.find((b) => b.id === 'hotel')!;
    expect((hotel.e! - hotel.b) / 3).toBeGreaterThanOrEqual(2.9);
    expect(hotel.s).toBe('h');
  });

  it('overlaps no building it keeps, and stands off the roads it keeps', () => {
    const kept = realTownData().features.buildings.filter((b) => !isNew(b));
    const roads = roads1967(roadsToday).roads.filter((r) => r.c !== 'f' && r.c !== 'x');
    for (const nb of SANDQUAY_BUILDINGS) {
      const pts = [...nb.r, centre(nb.r)];
      for (const b of kept) {
        const [ce, cn] = centre(b.r);
        if (Math.hypot(ce - centre(nb.r)[0], cn - centre(nb.r)[1]) > 80) continue;
        for (const [e, n] of pts) expect(inside(b.r, e, n), `${nb.id}: (${e.toFixed(1)}, ${n.toFixed(1)}) inside (${ce.toFixed(0)}, ${cn.toFixed(0)})`).toBe(false);
        for (const [e, n] of b.r) expect(inside(nb.r, e, n), `${nb.id} holds a corner of (${ce.toFixed(0)}, ${cn.toFixed(0)})`).toBe(false);
      }
      for (const [e, n] of pts) {
        for (const r of roads) {
          for (let i = 1; i < r.l.length; i++) {
            expect(toSegment(e, n, r.l[i - 1]!, r.l[i]!), `${nb.id} on ${r.n ?? r.c}`).toBeGreaterThan(2.5);
          }
        }
      }
    }
  });

  it('keeps File 4’s roof: Mrs Wimbush’s point is on the flat wing, well in from its edges, at 10.5 m', () => {
    const wing = SANDQUAY_BUILDINGS.find((b) => b.id === 'hotel-wing')!;
    expect(inside(wing.r, M4.roof.e, M4.roof.n)).toBe(true);
    expect(wing.s).toBe('f');
    expect(wing.t).toBeCloseTo(10.5, 5);
    const [s, c] = sqOf(M4.roof.e, M4.roof.n);
    // More than 1.2 m (the roof's search radius) plus a parapet's width from every edge and from the taller block.
    expect(s - HOTEL.s1).toBeGreaterThan(5);
    expect(HOTEL.wing - s).toBeGreaterThan(5);
    expect(c - HOTEL.c0).toBeGreaterThan(3);
    expect(HOTEL.c1 - c).toBeGreaterThan(3);
    // The loafer "on the hotel's roof" is on the hotel.
    const hotel = SANDQUAY_BUILDINGS.find((b) => b.id === 'hotel')!;
    const onRoof = M4.loafers.filter((p) => inside(hotel.r, p.e, p.n) || inside(wing.r, p.e, p.n));
    expect(onRoof.length).toBe(1);
  });

  it('meets the marina’s walkway where the Marshal sets out, and keeps the slips short of it', () => {
    const [ge, gn] = sq(GANGWAY.s, GANGWAY.c1);
    expect(Math.hypot(ge - M4.pontoon[0]!.e, gn - M4.pontoon[0]!.n)).toBeLessThan(3);
    const walkway = today.piers.find((p) => 'line' in p && p.line.length > 6 && p.line.some(([e, n]) => Math.hypot(e + 282.1, n - 1168.5) < 0.5))!;
    expect(walkway).toBeDefined();
    const line = 'line' in walkway ? walkway.line : [];
    const near = (e: number, n: number) => Math.min(...line.slice(1).map((b, i) => toSegment(e, n, line[i]!, b)));
    for (const sl of SLIPS) {
      for (const side of [-1, 1]) {
        const [e, n] = sq(sl.s + (side * sl.width) / 2, sl.c1);
        expect(near(e, n), `slip at s ${sl.s}`).toBeGreaterThan(1.5);
      }
      expect(sl.c0).toBeLessThanOrEqual(SQ_QUAY_C);
    }
    // The yard's quay stands clear of the walkway along its length.
    for (const [e, n] of yardRing()) expect(near(e, n)).toBeGreaterThan(8);
    // The chimney stands on the yard.
    expect(inside(yardRing(), CHIMNEY.at[0], CHIMNEY.at[1])).toBe(true);
  });

  it('stays clear of the submarine’s berth', () => {
    // S-197 lies at about (-222, 1151..1188) with her jetty east of the walkway: nothing of the yard comes within 40 m.
    for (const [e, n] of yardRing()) expect(Math.hypot(e + 222, n - 1169.5)).toBeGreaterThan(40);
  });

  it('builds without a document, within its budget', () => {
    const y = buildSandquay67({ ground: () => 3.8, detail: 'high' });
    // (noss) Noss's plant is three meshes (near, fine, far: one LOD) and its fine work a fourth (drawing only).
    expect(y.stats.meshes).toBeLessThanOrEqual(14);
    expect(y.stats.triangles).toBeLessThan(120000);
    const low = buildSandquay67({ ground: () => 3.8, detail: 'low' });
    expect(low.stats.triangles).toBeLessThan(y.stats.triangles);
  });
});

describe('Noss in 1967', () => {
  it('puts the sheds, the slip and the cranes on open ground, overlapping nothing kept', () => {
    const kept = realTownData().features.buildings;
    const pts: [number, number][] = [];
    for (const s of NOSS_SHEDS) {
      const t = (s.bearing * Math.PI) / 180;
      for (const [a, c] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0, 0]] as const) {
        pts.push([s.at[0] + Math.sin(t) * a * s.len + Math.cos(t) * c * s.wid, s.at[1] + Math.cos(t) * a * s.len - Math.sin(t) * c * s.wid]);
      }
    }
    for (const sl of NOSS_SLIPS) {
      for (let f = 0; f <= 1; f += 0.1) {
        const e = sl.from[0] + (sl.to[0] - sl.from[0]) * f;
        const n = sl.from[1] + (sl.to[1] - sl.from[1]) * f;
        pts.push([e, n + sl.width / 2], [e, n - sl.width / 2]);
      }
    }
    for (const c of NOSS_PLANT) pts.push([c.at[0], c.at[1]]);
    for (const [e, n] of pts) for (const b of kept) expect(inside(b.r, e, n), `(${e.toFixed(1)}, ${n.toFixed(1)})`).toBe(false);
  });
});

describe('The west side of Sandquay Road in 1967 (agent sandquay-o49)', () => {
  const ringArea = (r: readonly (readonly [number, number])[]) => r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * p[1], 0) / 2;
  it('draws the two flat-topped outlines on the bank as pitched ranges on the ground they stand on', () => {
    const t = realTownData();
    for (const h of SANDQUAY_BLOCKS) {
      const found = t.features.buildings.filter((b) => inside(b.r, h.at[0], h.at[1]));
      expect(found.map((b) => b.k), h.what).toEqual([h.k]);
      const b = found[0]!;
      expect(b.s).toBe('f');
      const parts = kingswearParts(b)!;
      expect(parts).toHaveLength(h.parts.length);
      for (const p of parts) {
        // In the outline, with a slate roof's pitch, never over the data's top.
        let inn = 0;
        for (const [e, n] of p.r) if (inside(b.r, e, n)) inn++;
        expect(inn, `${h.k}`).toBeGreaterThanOrEqual(3);
        expect(p.t - p.e).toBeGreaterThan(2);
        expect(p.t).toBeLessThan(b.t + 1);
        // Its base within a metre of the ground under its lowest corner; its back wall into the bank by no more than a
        // storey and a bit (the upper terrace's lane is behind it, 3 m above its front), with more than a storey clear above that.
        const g = p.r.map(([e, n]) => t.groundAt(e, n));
        expect(Math.abs(p.b - Math.min(...g)), `${h.k} base ${p.b.toFixed(1)} ground ${g.map((x) => x.toFixed(1)).join(' ')}`).toBeLessThan(1);
        expect(Math.max(...g) - p.b, `${h.k}`).toBeLessThan(3.5);
        expect(p.e - Math.max(...g), `${h.k}`).toBeGreaterThan(4);
        // At most three storeys over its own ground: no block of eight storeys facing the road.
        expect(p.e - p.b).toBeLessThanOrEqual(8.4);
        expect(Math.abs(ringArea(p.r))).toBeGreaterThan(100);
      }
    }
  });

  it('is nowhere near File 4: the yard is across the road', () => {
    for (const h of SANDQUAY_BLOCKS) for (const p of h.parts) for (const [e, n] of housePartRing(p)) {
      expect(sqOf(e, n)[1], `${h.k}`).toBeLessThan(-8);
      expect(Math.hypot(e - M4.roof.e, n - M4.roof.n)).toBeGreaterThan(30);
    }
  });
});
