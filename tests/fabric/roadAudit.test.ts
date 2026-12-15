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
 * Measured on main (171744d, 15 December 2026) with this audit and the tests' real town reading the roads of 1967 (it
 * had read today's: tests/fabric/realData.ts).
 */
export const BEFORE: Readonly<Record<string, number>> = {
  'building:carriageway': 37,
  'building:pavement': 241,
  'end:gap': 52,
  'end:steps': 46,
  'end:stub': 3,
  'end:building': 1,
  'end:water': 8,
  'end:dead end': 111,
  floating: 283,
  buried: 86,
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

/** Where this round left them: no count may rise above these. */
export const NOW: Readonly<Record<string, number>> = { ...BEFORE };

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
