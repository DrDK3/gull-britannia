/**
 * The roads audit on the real town (agent roads; the owner, 14 and 15 December 2026): every road and path of 1967 on
 * Dartmouth's side of the river that a gull can reach, as the game draws it. Run with --silent=false for the lists, by
 * place. What each count is: tests/fabric/roadAudit.ts. Each count is held at or under where this round left it.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { auditRoads, counts, describeFault } from './roadAudit';
import { realTownData } from './realData';
import type { RoadsData } from '../../src/render/population';

/**
 * Measured on main (171744d, 15 December 2026) with this audit, the tests' real town reading the roads of 1967 (it had
 * read today's: tests/fabric/realData.ts) and main's own rule for the faces drawn down a road's edge (only beside a road
 * with no pavement outside the town grid; none beside a footpath). Floating and buried are metres of a line's length.
 */
export const BEFORE: Readonly<Record<string, number>> = {
  'building:carriageway': 37,
  'building:pavement': 240,
  'end:gap': 52,
  'end:steps': 46,
  'end:stub': 3,
  'end:building': 1,
  'end:water': 8,
  'end:dead end': 111,
  'floating m': 7406,
  'floating over 1 m, m': 4816,
  'buried m': 794,
  'buried over 1 m, m': 187,
  'wall:footway in building': 269,
  'wall:path in building': 7,
  'wall:over a quay wall': 1,
  'wall:bank with no steps': 0,
  'growth:tree': 189,
  'growth:bush': 71,
  'growth:hedge': 15,
  'growth:bed': 0,
  'growth:palm': 0,
};

/** Where this round left them (agent roads, 15 December 2026): no count may rise above these. */
export const NOW: Readonly<Record<string, number>> = {
  'building:carriageway': 37,
  'building:pavement': 41,
  'end:gap': 33,
  // One flight lies wholly on a carriageway and is not drawn.
  'end:steps': 1,
  // Up from 3: the roads that led into Townstal's later estates (docs/1967/roads.md) now end where those went.
  // (the lead, D85) And one more: the 13 m of footway across the South Embankment's quay to Town Jetty now ends at the
  // river wall, where the jetty's arm (of 1986) went. It is kept because a walker is dealt to it
  // (src/render/layout67/plan.ts MODERN_ROADS_AT).
  'end:stub': 11,
  'end:building': 0,
  'end:water': 7,
  'end:dead end': 94,
  // (agent ways, 16 December) Down from 218, 9, 796, 178 and 37: the roads that leave the grid are draped on the ground
  // beyond it (src/render/roads.ts DRAPE_STEP_M), the paths' bench is wider (PATH_CLEAR) and Kingswear's paths take it,
  // and beyond the grid this audit reads the terrain as its triangles draw it (farGround).
  'floating m': 182,
  'floating over 1 m, m': 3,
  // About as on main: the paths' benches bury less, two levels in one 4 m cell still bury. (platforms) 546 with the
  // benched lanes beyond the grid (src/render/roads.ts DRAPE_CROSS_MAX).
  'buried m': 546,
  'buried over 1 m, m': 175,
  'wall:footway in building': 36,
  'wall:path in building': 7,
  'wall:over a quay wall': 1,
  'wall:bank with no steps': 0,
  'growth:tree': 0,
  'growth:bush': 0,
  'growth:hedge': 0,
  'growth:bed': 0,
  'growth:palm': 0,
};

describe('the roads and paths of Dartmouth (the roads audit)', () => {
  const t = realTownData();
  const today = JSON.parse(readFileSync(new URL('../../public/geo/roads.json', import.meta.url), 'utf8')) as RoadsData;
  const a = auditRoads(t, today);
  const c = counts(a);

  it('lists every fault by place', () => {
    for (const k of ['inBuilding', 'ends', 'floating', 'buried', 'walls', 'growth'] as const) {
      console.log(`${k}: ${a[k].length}`);
      for (const f of a[k]) if (f.kind !== 'dead end') console.log(`  ${describeFault(f)}`);
    }
    console.log('counts', JSON.stringify(c), 'before', JSON.stringify(BEFORE));
    expect(a.roads).toBeGreaterThan(500);
  });

  it('holds every count at or under where this round left it', () => {
    for (const [k, v] of Object.entries(c)) expect.soft(v, k).toBeLessThanOrEqual(NOW[k] ?? 0);
  });
});
