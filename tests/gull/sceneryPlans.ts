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
import { platformLevel, trainShedSolids } from '../../src/render/railway';
import { kingswearPlatform } from '../../src/render/landmarks67/kingswear';
import { footbridgePlan } from '../../src/render/landmarks67/kingswearYard';
import { nossSpanBoxes } from '../../src/render/sandquay67/plan';
import { warfleetBridgePlan, type PlanBox } from '../../src/render/layout67/warfleetBridge';
import { moorings1967 } from '../../src/gull/view/era1967';
import { sceneryLists } from '../../src/gull/view/heightCapture';
import { berthOccupancy } from '../../src/sim/env/marinas';
import { dartBerths } from '../../src/sim/env/traffic';
import type { SceneryList } from '../../src/gull/game/scenery';
import { tideReaches } from '../../src/gull/game/tideMask';
import { realTideDistance } from './realtown';
import { dressingInput, feetInput, realTownData } from '../fabric/realData';

export function streetOf(detail: 'high' | 'low'): StreetLife {
  const t = realTownData();
  const f = t.features;
  const deckAt = fixedDeckAt(f);
  return new StreetLife({
    roads: t.roads,
    groundAt: t.groundAt,
    surfaceAt: (e, n, level) => deckAt(e, n) ?? t.net.surfaceAt(e, n, false, level),
    standing: standingSpots(f),
    queues: ferryQueues(f),
    detail,
    era: '1967',
    buildings: f.buildings.filter((b) => b.r.length >= 3).map((b) => b.r),
    dressing: planDressing(dressingInput(t)).pieces,
    floatingAt: floatingDeckAt(f),
    railway: f.railway,
    apronAt: (e, n) => t.net.apronAt(e, n),
    ...feetInput(t),
    tidal: tideReaches(realTideDistance()),
    keepOut: walkKeepOut({ club: () => false, standAt: (e, n) => t.net.surfaceAt(e, n) ?? t.groundAt(e, n), deckAt }),
  });
}

/** (warfleet) What is solid of the bridge at Warfleet, over the ground as drawn (as src/render/dart.ts gives it). */
export function bridgeBoxes(): PlanBox[] {
  const t = realTownData();
  // (noss2) and the span over the railway at Noss, as src/render/dart.ts.
  return [...(t.net.bridge ? warfleetBridgePlan(t.net.bridge, feetInput(t).feetAt, (e, n) => t.net.stepsTop(e, n)).boxes : []), ...nossSpanBoxes()];
}

const cache = new Map<string, SceneryList[]>();

/** The lists for one preset: 'cars', 'moorings', 'arms' and 'station' (the Boat Float's and the vessels' empty). */
export function planScenery(detail: 'high' | 'low' = 'high'): SceneryList[] {
  const hit = cache.get(detail);
  if (hit) return hit;
  const t = realTownData();
  const f = t.features;
  const geo = t.geo;
  // (agent afloat2) the moored fleet as the game plans it: its boats, the harbour's swinging moorings, the clearance.
  const moorings = moorings1967(f, geo);
  const berths = dartBerths({ piers: f.piers, marinas: f.marinas ?? [], geo })
    .filter((b) => b.u < berthOccupancy(b.style, 5))
    .map((b) => ({ n: b.n, e: b.e, heading: b.heading, length: b.length, kind: b.kind, seed: b.id * 7 + 3, visible: true }));
  const street = streetOf(detail);
  // Kingswear's train shed and canopy, from the platform road's own frame (the game takes them from the drawn station).
  const kp = f.railway ? kingswearPlatform(f.railway, t.groundAt) : undefined;
  const station = kp?.platform ? trainShedSolids(kp.main, kp.prof, kp.platform, platformLevel(kp.main, kp.prof, kp.platform)).boxes : [];
  // handoff: (station67) and the footbridge's deck, girders, landing and stair, with the air under them.
  if (f.railway) station.push(...footbridgePlan(t.groundAt).boxes);
  const lists = sceneryLists({ parked: street.parkedRest, ground: t.groundAt, moorings, berths, boatfloat: [], lying: [], ships: [], ebbAt: (n, e) => geo.streamPattern(n, e).tidal, furniture: street.furnitureStanding(), station, bridges: bridgeBoxes() });
  cache.set(detail, lists);
  return lists;
}
