/** The 1967 removal list, against the real map data (public/geo/features.json). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DartFeatures } from '../../src/app/geoLoader';
import { features1967 } from '../../src/gull/view/era1967';
import { BUILDINGS_1967, KINGSWEAR_LATER, clearedAt } from '../../src/render/layout67/plan'; // handoff: (layout)

const today = JSON.parse(readFileSync(new URL('../../public/geo/features.json', import.meta.url), 'utf8')) as DartFeatures;
const then = features1967(today);
const named = (f: DartFeatures, n: string) => f.buildings.filter((b) => b.n === n);
const centre = (r: readonly (readonly number[])[]) => [r.reduce((s, p) => s + p[0]!, 0) / r.length, r.reduce((s, p) => s + p[1]!, 0) / r.length] as const;

describe('the River Dart taken back to 1967', () => {
  it('removes the filling station’s Spar at Townstal, and leaves the two Spar shops in town', () => {
    expect(named(today, 'Spar')).toHaveLength(3);
    const left = named(then, 'Spar');
    expect(left).toHaveLength(2);
    for (const b of left) expect(centre(b.r)[0]).toBeGreaterThan(-1600);
  });

  it('removes what was built later', () => {
    for (const n of ['Hindostan', 'Marks & Spencer', 'Dartmouth Tourist Information Centre', 'Hoodown Depot - Dart Harbour and Navigation Authority', 'BP', 'The Flavel', 'Dart Lifeboat Station']) {
      expect(named(today, n).length, n).toBeGreaterThan(0);
      expect(named(then, n), n).toHaveLength(0);
    }
    expect(then.marinas).toHaveLength(0);
    expect(then.ferries.some((f) => f.name.includes('Noss'))).toBe(false);
  });

  it('keeps no modern pontoon: only the railway’s station pontoons of 1928 float', () => {
    const floating = then.piers.filter((p) => p.floating);
    expect(floating.map((p) => p.name)).toEqual(['Dartmouth station pontoon', 'Kingswear station pontoon']);
    expect(today.piers.filter((p) => p.floating).length).toBeGreaterThan(40);
  });

  it('keeps the fixed jetties, steps and slips, less today’s (src/gull/view/river1967.ts)', () => {
    const fixed = (f: DartFeatures) => f.piers.filter((p) => !p.floating);
    // Dart Marina's front walkway and the pier File 4 uses stay; its other arms, the Low Water Landing on its legs,
    // Kingswear's T-head approach and passenger pier, Noss's modern pier, its marina's walkways and its access bridge
    // from the quay's corner (agent noss), and the walkway left in mid-river off the North Embankment go.
    expect(fixed(today).length - fixed(then).length).toBe(27);
    // (landmarks4, D85) Today's Town Jetty, its arm and its 108 m head, is of 1986: the station's own short jetty of
    // 1967 stands in its place (src/gull/game/stationPier.ts), so the count is the same.
    expect(fixed(then).some((p) => p.name === 'Town Jetty')).toBe(false);
    expect(fixed(then).some((p) => p.name === 'Dartmouth station jetty')).toBe(true);
  });

  it('thins the moorings and leaves everything else alone', () => {
    expect(then.moorings.length).toBeLessThan(today.moorings.length * 0.5);
    expect(then.moorings.length).toBeGreaterThan(today.moorings.length * 0.2);
    // handoff: (layout) removals by area (src/render/layout67/plan.ts AREAS, tested in layout67.test.ts) are counted apart.
    const byArea = today.buildings.filter((b) => clearedAt(...centre(b.r), 'buildings')).length;
    const added = BUILDINGS_1967.length;
    // Gull Britannia (kingswear2): Kingswear's later houses (KINGSWEAR_LATER, tested in kingswear2.test.ts) apart too.
    expect(today.buildings.length - (then.buildings.length - added) - byArea - KINGSWEAR_LATER.length).toBeLessThan(47); // (noss2) seven more by their places at Noss (LATER_AT, D517)
    expect(then.landmarks).toBe(today.landmarks);
  });
});
