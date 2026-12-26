/**
 * Kingswear's fifth round (agent kingswear5; reports/agents/kingswear5.md): the seven flat-topped houses drawn as the
 * ranges they had under slate, each house of a split terrace its own roof, nobody standing on the track, the terraced
 * gardens, on the real map data without a browser.
 */
import { describe, expect, it } from 'vitest';
import { GREEN_BOX, buildGreenMask, maskAt } from '../../src/render/green/greenMask';
import { kingswearTrackPlan } from '../../src/render/layout67/kingswearTrack';
import { SANDQUAY_BLOCKS } from '../../src/render/sandquay67/plan';
import { greenGround } from '../../src/render/green/ground';
import { HILL_LINES, KINGSWEAR_GARDENS, KINGSWEAR_HOUSES, KINGSWEAR_OLD_HOUSES, TOWN_BLOCKS, housePartRing, inKingswear, inside, kingswearParts } from '../../src/render/layout67/plan';
import { terraceRoof } from '../../src/render/fabric/facade';
import { ringArea } from '../../src/render/fabric/terrace';
import { street } from './moverPlans';
import { RECAST_1967 } from '../../src/render/layout67/was67';
import { realTownData } from '../fabric/realData';

const t = realTownData();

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

/** The share of a ring's area inside another ring, by sampling on a 0.5 m grid. */
function shareInside(ring: readonly (readonly [number, number])[], outer: readonly (readonly [number, number])[]): number {
  const es = ring.map((p) => p[0]);
  const ns = ring.map((p) => p[1]);
  let all = 0;
  let inn = 0;
  for (let e = Math.min(...es); e <= Math.max(...es); e += 0.5) {
    for (let n = Math.min(...ns); n <= Math.max(...ns); n += 0.5) {
      if (!inside(ring, e, n)) continue;
      all++;
      if (inside(outer, e, n)) inn++;
    }
  }
  return inn / Math.max(1, all);
}

describe('Kingswear 1967: the seven flat-topped houses (D44)', () => {
  it('finds each house by its point and its number, and draws it as pitched parts within its outline', () => {
    expect(KINGSWEAR_HOUSES.map((h) => h.k).sort()).toEqual([3470, 3510, 3531, 3684, 3738, 3762, 3776, 3789]);
    // (ground7, X-9) and the South Embankment's four outlines.
    // (blocks, D371) and four blocks of the old streets (tests/gull/blocks.test.ts); (plots12) and five more (plots12.test.ts).
    expect(TOWN_BLOCKS.map((h) => h.k).sort()).toEqual([2418, 2436, 2478, 2644, 2646, 2747, 2888, 2892, 2907, 3077, 3103, 3106, 3107, 3120, 3177]);
    for (const h of [...KINGSWEAR_HOUSES, ...TOWN_BLOCKS]) {
      const found = t.features.buildings.filter((b) => inside(b.r, h.at[0], h.at[1]));
      expect(found.map((b) => b.k), h.what).toEqual([h.k]);
      const b = found[0]!;
      expect(b.s, h.what).toBe('f');
      const parts = kingswearParts(b)!;
      expect(parts).toHaveLength(h.parts.length);
      let covered = 0;
      for (const p of parts) {
        // Each part lies in the outline (a few per cent over its edge, where the outline is not square).
        expect(shareInside(p.r, b.r), `${h.k}`).toBeGreaterThan(0.9);
        expect(p.t - p.e, `${h.k}: a roof, not a flat`).toBeGreaterThan(2);
        // A slate roof's pitch: between 25 and 45 degrees.
        // (plots12) Across the ridge: a cottage of a row may be deeper than it is wide.
        const half = h.parts[parts.indexOf(p)]!.w / 2;
        const pitch = (Math.atan2(p.t - p.e, half) * 180) / Math.PI;
        expect(pitch).toBeGreaterThan(25);
        expect(pitch).toBeLessThan(45);
        // Under the jets' line by a wide margin, and within a storey or so of the data's top.
        expect(p.t).toBeLessThan(b.t + 4.5);
        covered += Math.abs(ringArea(p.r as [number, number][]));
      }
      const area = Math.abs(ringArea(b.r as [number, number][]));
      console.log(`${h.k}: ${parts.length} parts, ${((100 * covered) / area).toFixed(0)} % of the outline, ridge ${Math.max(...parts.map((p) => p.t)).toFixed(1)} m (data top ${b.t.toFixed(1)} m)`);
    }
  });

  it('leaves every other building as it was', () => {
    let n = 0;
    for (const b of t.features.buildings) if (kingswearParts(b)) n++;
    // (And Dartmouth's two listed blocks: the Sail Loft with Broadstone House, the Floating Bridge Inn; and the College,
    // which tests/gull/college.test.ts holds.)
    // handoff: (sandquay-o49) and the two outlines on the bank west of Sandquay Road (SANDQUAY_BLOCKS: tests/gull/sandquay67.test.ts).
    // handoff: (fronts, R-1) and York House with No. 1 the Quay (src/render/landmarks67/embankmentPlan.ts).
    // handoff: (kingswear7, O-83) and the two old houses beside the Yacht Club's slip (tests/gull/kingswear7.test.ts).
    expect(n).toBe(KINGSWEAR_HOUSES.length + KINGSWEAR_OLD_HOUSES.length + TOWN_BLOCKS.length + SANDQUAY_BLOCKS.length + 2 + RECAST_1967.length); // (was67) tests/gull/was67.test.ts
  });

  it('gives each part a counter-clockwise rectangle about its line', () => {
    for (const h of [...KINGSWEAR_HOUSES, ...TOWN_BLOCKS]) {
      for (const p of h.parts) {
        const r = housePartRing(p);
        expect(ringArea(r as [number, number][])).toBeCloseTo(p.w * Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), 3);
      }
    }
  });
});

describe('Kingswear 1967: a terrace\'s houses each have their own roof', () => {
  it('draws red tile on at most one house in several, and only where the outline drew it', () => {
    // 3646 over the yard drew red tile on every house: its houses are slate but for about one in five.
    let tile = 0;
    const N = 400;
    for (let k = 0; k < N; k++) {
      const r = terraceRoof(3646, 100000 + k);
      if (r[0] > r[2] * 1.5) tile++;
    }
    expect(tile / N).toBeGreaterThan(0.1);
    expect(tile / N).toBeLessThan(0.3);
    // A terrace drawn in slate has no tile.
    for (let k = 0; k < N; k++) {
      const r = terraceRoof(3473, 100000 + k);
      expect(r[0]).toBeLessThan(r[2] * 1.5);
    }
    // Neighbours differ.
    const shades = new Set<string>();
    for (let k = 0; k < 12; k++) shades.add(terraceRoof(3473, 100000 + k).join());
    expect(shades.size).toBeGreaterThan(3);
  });
});

describe('Kingswear 1967: nobody stands on the track', () => {
  it('keeps every standing person in Kingswear 2.6 m from each road\'s centre line, the same on both presets', () => {
    const roads = kingswearTrackPlan(t.features.railway!.lines).roads.map((r) => r.line);
    const near: string[] = [];
    const seen: Record<string, string> = {};
    for (const d of ['high', 'low'] as const) {
      const s = street(d);
      const plan = s.peoplePlan();
      const list: string[] = [];
      for (const p of plan.standing) {
        if (p.floating || !inKingswear(p.e, p.n)) continue;
        list.push(`${p.e.toFixed(2)},${p.n.toFixed(2)}`);
        const m = Math.min(...roads.map((l) => dist(p.e, p.n, l)));
        if (m < 2.6) near.push(`${d} (${p.e.toFixed(1)}, ${p.n.toFixed(1)}) ${m.toFixed(2)} m`);
      }
      seen[d] = list.join(' ');
      // A few are moved off the lines, as the man of the fourth round's note was off the release road's stub: who and
      // how many goes with the crowd's plan, which decides each place on its own stream (src/render/period/streams.ts).
      expect(s.arranged.offTracks, d).toBeLessThanOrEqual(6);
    }
    expect(near).toEqual([]);
    expect(seen.high).toBe(seen.low);
  }, 600_000);
});

describe('Kingswear 1967: the terraced gardens', () => {
  it('marks the gardens in the green mask, off the houses and the roads', () => {
    const mask = buildGreenMask({ buildings: t.features.buildings.map((b) => b.r as [number, number][]), onRoad: (e, n) => t.net.surfaceAt(e, n) !== undefined, groundAt: t.groundAt });
    let cells = 0;
    let off = 0;
    for (let j = 0; j < GREEN_BOX.ny; j++) {
      for (let i = 0; i < GREEN_BOX.nx; i++) {
        // (Alpha 0 is Kingswear's full paint; Dartmouth's back plots are part strength: tests/gull/backPlots.test.ts.)
        if (mask[(j * GREEN_BOX.nx + i) * 4 + 3] !== 0) continue;
        cells++;
        const e = GREEN_BOX.e0 + (i + 0.5) * GREEN_BOX.cell;
        const n = GREEN_BOX.n0 + (j + 0.5) * GREEN_BOX.cell;
        if (!KINGSWEAR_GARDENS.some((g) => inside(g.ring, e, n))) off++;
        expect(t.net.surfaceAt(e, n)).toBeUndefined();
      }
    }
    console.log(`terraced gardens: ${cells} cells of 4 m (${(cells * 16).toFixed(0)} m²)`);
    expect(off).toBe(0);
    expect(cells * 16).toBeGreaterThan(4000);
    // Nothing of Dartmouth's level streets.
    expect(maskAt(mask, -350, 400, 3)).toBe(255);
  }, 300_000);

  it('draws the hill behind the Yacht Club as gardens, with two ways and a hedge clear of every house (B-12)', () => {
    const mask = buildGreenMask({ buildings: t.features.buildings.map((b) => b.r as [number, number][]), onRoad: (e, n) => t.net.surfaceAt(e, n) !== undefined, groundAt: t.groundAt });
    let cells = 0;
    for (let e = 20; e < 110; e += 4) for (let n = -88; n < -12; n += 4) if (maskAt(mask, e, n, 3) === 0) cells++;
    expect(cells * 16, 'square metres of garden there').toBeGreaterThan(1200);
    expect(HILL_LINES.filter((l) => l.kind === 'path')).toHaveLength(2);
    expect(HILL_LINES.filter((l) => l.kind === 'hedge')).toHaveLength(1);
    for (const l of HILL_LINES) {
      for (let i = 1; i < l.line.length; i++) {
        const [a, b] = [l.line[i - 1]!, l.line[i]!];
        for (let u = 0; u <= 1; u += 0.1) {
          const p: [number, number] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
          expect(t.features.buildings.filter((x) => inside(x.r as [number, number][], p[0], p[1])).map((x) => x.k), `${l.what} at ${p[0].toFixed(0)}, ${p[1].toFixed(0)}`).toEqual([]);
          if (l.kind === 'hedge') expect(t.net.surfaceAt(p[0], p[1])).toBeUndefined();
        }
      }
    }
    // The shader's text has them (a word of GLSL's own as a name, or a whole number where a float is wanted, draws nothing).
    const shader = { uniforms: {}, fragmentShader: '#include <common>\n#include <color_fragment>' };
    greenGround(shader);
    expect(shader.fragmentShader.match(/lineOff\(gp, vec2\(-?\d+\.\d+, -?\d+\.\d+\)/g)).toHaveLength(HILL_LINES.reduce((s, l) => s + l.line.length - 1, 0));
  }, 300_000);
});
