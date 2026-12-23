/**
 * Sunken houses on the real town, counted by house (agent ways; the owner, 16 December 2026: 'Please check for 'sunken
 * houses' and correct'). What each count is: tests/fabric/sunkenAudit.ts. Run with --silent=false for every house by
 * place, worst first.
 */
import { describe, expect, it } from 'vitest';
import { buildTown } from './facadeAudit';
import { realTownData } from './realData';
import { sunkenCounts, sunkenHouses } from './sunkenAudit';

/** On the start of this round (lead/castleway, c207cb1), with this audit. */
export const BEFORE: Readonly<Record<string, number>> = {
  houses: 1567,
  'a door under the ground': 54,
  'the turf over what is drawn clear of it': 1345,
  'under 1.8 m showing': 776,
  'the turf 1 m or more over it': 783
};

/**
 * (platforms) Where agent ways left them, read by the audit as it then was (992). The audit now reads a wall's own
 * ground quad by quad (a run's profile is not straight between its ends), takes turf against a blank wall as no sill
 * over, and reads a door's ground at the door's own bay: on the start of the second round (lead/round3-start, d1837cd)
 * that read as below.
 */
export const START: Readonly<Record<string, number>> = {
  houses: 763,
  'a door under the ground': 11,
  'the turf over what is drawn clear of it': 473,
  'under 1.8 m showing': 406,
  'the turf 1 m or more over it': 49
};

/**
 * Where agent platforms left them: no count may rise above these. (The lead) A door more: a raised house on a street
 * keeps its ground floor at its pavement (src/render/dart.ts), and at (-1206, 240), beyond the grid, the turf before
 * such a door stands 0.14 m over it.
 *
 * (The lead, O-73: `RoadNetwork.meetRoadEnds`) With the pieces of a road meeting at one level: one house fewer, two
 * fewer with the turf over what is drawn, and one more that shows under 1.8 m (it was among the two).
 */
export const NOW: Readonly<Record<string, number>> = {
  houses: 143,
  'a door under the ground': 5,
  'the turf over what is drawn clear of it': 52,
  'under 1.8 m showing': 91,
  'the turf 1 m or more over it': 2
};

describe('sunken houses, by house', () => {
  const t = realTownData();
  const list = sunkenHouses(buildTown(), t);
  const c = sunkenCounts(list);

  it('lists every one by place, worst first', () => {
    for (const s of list) console.log(`  ${s.num} (${s.e}, ${s.n}) ground over its wall's own ${s.over} m, shows ${s.shows} m${s.door ? ', a door' : ''}`);
    console.log('counts', JSON.stringify(c));
    expect(list.length).toBeGreaterThan(0);
  });

  it('holds every count at or under where this round left it', () => {
    for (const [k, v] of Object.entries(c)) expect.soft(v, k).toBeLessThanOrEqual(NOW[k] ?? 0);
  });
});
