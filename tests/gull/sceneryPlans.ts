/**
 * Round "solids": the scenery's solids as the game gathers them (src/gull/view/heightCapture.ts sceneryLists), built
 * from the same plans on the real town without a browser: the street's parked vehicles (StreetLife on either preset,
 * as tests/gull/townsfolk.test.ts builds it) and the moored boats and the berths taken (as src/gull/view/era1967.ts
 * and src/render/dart.ts lay them). The Boat Float's boats and the vessels lying still need the scene's own models, so
 * they are left to the bake (collision.json); everything a test here flies at is in these lists.
 */
import { ferryQueues, fixedDeckAt, floatingDeckAt, standingSpots, walkKeepOut } from '../../src/render/dart';
import { planDressing } from '../../src/render/dressing/plan';
import { StreetLife } from '../../src/render/population';
import { FIXED_AFLOAT_1967, STRUCTURES_1967, clearMoorings } from '../../src/gull/view/river1967';
import { sceneryLists } from '../../src/gull/view/heightCapture';
import { berthOccupancy } from '../../src/sim/env/marinas';
import { dartBerths } from '../../src/sim/env/traffic';
import type { SceneryList } from '../../src/gull/game/scenery';
import { dressingInput, feetInput, realTownData } from '../fabric/realData';

export function streetOf(detail: 'high' | 'low'): StreetLife {
  const t = realTownData();
  const f = t.features;
  const deckAt = fixedDeckAt(f);
  return new StreetLife({
    roads: t.roads,
    groundAt: t.groundAt,
    surfaceAt: (e, n) => deckAt(e, n) ?? t.net.surfaceAt(e, n),
    standing: standingSpots(f),
    queues: ferryQueues(f),
    detail,
    era: '1967',
    buildings: f.buildings.filter((b) => b.r.length >= 3).map((b) => b.r),
    dressing: planDressing(dressingInput(t)).pieces,
    floatingAt: floatingDeckAt(f),
    apronAt: (e, n) => t.net.apronAt(e, n),
    ...feetInput(t),
    keepOut: walkKeepOut({ club: () => false, standAt: (e, n) => t.net.surfaceAt(e, n) ?? t.groundAt(e, n), deckAt }),
  });
}

const cache = new Map<string, SceneryList[]>();

/** The lists for one preset: 'cars', 'moorings' and 'arms' (the Boat Float's and the vessels' empty). */
export function planScenery(detail: 'high' | 'low' = 'high'): SceneryList[] {
  const hit = cache.get(detail);
  if (hit) return hit;
  const t = realTownData();
  const f = t.features;
  const geo = t.geo;
  const moorings = clearMoorings(f.moorings, { piers: f.piers, ground: (e, n) => geo.bedElevation(n, e), rings: STRUCTURES_1967.map((s) => s.ring) }, (n, e) => geo.streamPattern(n, e).tidal, FIXED_AFLOAT_1967);
  const berths = dartBerths({ piers: f.piers, marinas: f.marinas ?? [], geo })
    .filter((b) => b.u < berthOccupancy(b.style, 5))
    .map((b) => ({ n: b.n, e: b.e, heading: b.heading, length: b.length, kind: b.kind, seed: b.id * 7 + 3, visible: true }));
  const street = streetOf(detail);
  const lists = sceneryLists({ parked: street.parkedRest, ground: t.groundAt, moorings, berths, boatfloat: [], lying: [], ships: [], ebbAt: (n, e) => geo.streamPattern(n, e).tidal, furniture: street.furnitureStanding() });
  cache.set(detail, lists);
  return lists;
}
