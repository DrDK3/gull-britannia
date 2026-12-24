/**
 * Round "movers": the game's movers on the real town without a browser, from the same plans the game builds them from
 * (src/gull/app/game.ts layMovers): the street's moving traffic (StreetLife.trafficPlan, the same on both presets),
 * the river's vessels on their timetables, and the boats on swinging moorings.
 */
import { ferryStates } from '../../src/app/ferrySchedule';
import { fixedPart, MooringMovers, moored, type StreamAt } from '../../src/gull/game/moorings';
import { RiverMovers } from '../../src/gull/game/riverTraffic';
import { RoadTraffic, type RoadPlan } from '../../src/gull/game/roadTraffic';
import { SteamerRun } from '../../src/gull/game/steamer';
import { TankPatrol } from '../../src/gull/game/tankPatrol';
import { Townsfolk, meetOnTheRoad } from '../../src/gull/game/townsfolk';
import { listSolids, type SceneryList } from '../../src/gull/game/scenery';
import type { World } from '../../src/gull/game/world';
import type { StreetLife } from '../../src/render/population';
import type { VehicleId } from '../../src/render/period/vehicles';
import type { VesselState } from '../../src/sim/env/traffic';
import shapes from '../../src/gull/game/moverShapes.json';
import { drawnFootInput, realTownData } from '../fabric/realData';
import { realScenery } from './realtown';
import { streetOf } from './sceneryPlans';

const streets = new Map<string, StreetLife>();
/** The street on a preset (built once). */
export function street(detail: 'high' | 'low' = 'high'): StreetLife {
  let s = streets.get(detail);
  if (!s) streets.set(detail, (s = streetOf(detail)));
  return s;
}

/** The moving traffic as planned. */
export function roadPlan(detail: 'high' | 'low' = 'high'): RoadPlan {
  return street(detail).trafficPlan();
}

/** The files' clocks (ms) at their start, as src/gull/game/m*.ts give them. */
export const FILE_START: Record<string, string> = {
  m1: '1967-06-03T12:20:00Z',
  m2: '1967-06-07T17:30:00Z',
  m3: '1967-06-10T12:05:00Z',
  m4: '1967-06-11T19:45:00Z',
  m5: '1967-06-13T05:40:00Z',
  m6: '1967-06-16T20:04:00Z',
};

/** Every vessel the river's timetables put about in the files' first hours, each once. */
export function vesselsSeen(): VesselState[] {
  const f = realTownData().features;
  const out = new Map<string, VesselState>();
  for (const st of Object.values(FILE_START)) {
    const t0 = Date.parse(st);
    for (let s = 0; s < 3600; s += 30) for (const v of ferryStates(f.ferries, t0 + s * 1000, f.piers)) if (!out.has(v.id)) out.set(v.id, v);
  }
  return [...out.values()];
}

/** What tools/movers-shapes.ts measures: every moving vehicle's kind, and every vessel. */
export function moverShapeInputs(): { vehicles: VehicleId[]; vessels: VesselState[] } {
  // (garrison) and the garrison's tank (src/gull/game/tankPatrol.ts).
  return { vehicles: [...new Set([...roadPlan('high').vehicles.map((v) => v.id as VehicleId), 'tank' as VehicleId])], vessels: vesselsSeen() };
}

/** The road traffic, driven by the game, on a world (with the file's own ground closed, as the game closes it). */
export function addRoadTraffic(w: World, closed: readonly { e: number; n: number; r: number }[] = []): RoadTraffic {
  const s = street('high');
  const road = new RoadTraffic({ plan: s.trafficPlan(), shapes: shapes.vehicles, roadAt: (e, n, going) => s.roadAt(e, n, going) });
  if (closed.length) road.reset(closed);
  w.movers.add(road);
  // (cars and people) As the game: drivers and people know of each other, whichever is added first.
  const folk = w.movers.driver<Townsfolk>('people');
  if (folk) meetOnTheRoad(road, folk);
  return road;
}

/** The river's timetabled vessels, driven by the game, on a world, from a file's clock (ms) at the movers' nought. */
export function addRiverTraffic(w: World, epoch0: number, rate = 1): RiverMovers {
  const f = realTownData().features;
  const river = new RiverMovers({ routes: f.ferries, piers: f.piers, shapes });
  river.reset(epoch0, rate, w.waterLevel, w.movers.t);
  w.movers.add(river);
  return river;
}

/** The baked list of the moored boats (collision.json `scenery`, kind 'moorings'). */
export function mooringList(): SceneryList {
  const l = realScenery().find((x) => x.kind === 'moorings');
  if (!l) throw new Error('no moorings in the bake');
  return l;
}

/**
 * A stream for tests: at each mooring, along the line her boat lies on (her ebb pose's), `ebb(t)` m/s of ebb (less
 * than nought: flood). Elsewhere none.
 */
export function testStream(ebb: (t: number) => number): StreamAt {
  const dir = new Map<string, { e: number; n: number }>();
  for (const t of mooringList().things) if (moored(t)) dir.set(`${t.buoy![0]},${t.buoy![1]}`, { e: -Math.sin(t.at[2]), n: -Math.cos(t.at[2]) });
  return (t, e, n) => {
    const d = dir.get(`${e},${n}`);
    const s = ebb(t);
    return d ? { e: d.e * s, n: d.n * s } : { e: 0, n: 0 };
  };
}

/** The boats on swinging moorings as movers on a world (the rest of the list stays fixed scenery), settled at `t`. */
export function addMoorings(w: World, stream: StreamAt, t = 0): MooringMovers {
  const l = mooringList();
  w.setScenery('moorings', listSolids(fixedPart(l)));
  const d = new MooringMovers(l, stream);
  d.reset(t, w.waterLevel);
  w.movers.add(d);
  return d;
}

/**
 * Round "people": the street's people, driven by the game (src/gull/game/townsfolk.ts), on a world, as the game builds
 * them (src/gull/app/game.ts addMovers): from the street's plan once its feet are held to the world's baked town.
 */
export function addTownsfolk(w: World, detail: 'high' | 'low' = 'high', closed: readonly { e: number; n: number; r: number }[] = [], occasion?: string): Townsfolk {
  const s = street(detail);
  s.setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : drawnFootInput(realTownData())(e, n)));
  const plan = s.peoplePlan();
  const folk = new Townsfolk({
    standing: plan.standing,
    walkers: plan.walkers,
    routeLength: (seg) => s.routeLength(seg),
    routeAt: (seg, x) => s.routeAt(seg, x),
    walkAt: (wk, dt) => s.walkPlace(wk, dt),
    feet: (e, n, level) => s.feetOfWalker(e, n, level),
  });
  if (closed.length || occasion) folk.reset(closed, occasion, w.waterLevel);
  w.movers.add(folk);
  const road = w.movers.driver<RoadTraffic>('road');
  if (road) meetOnTheRoad(road, folk);
  return folk;
}

/**
 * Round "garrison": the garrison's tank on its rounds (src/gull/game/tankPatrol.ts), as the game builds it
 * (src/gull/app/game.ts addMovers): the street's plan, waiting for the road traffic and the people already on the world.
 */
export function addTankPatrol(w: World, closed: readonly { e: number; n: number; r: number }[] = [], seed?: number): TankPatrol {
  const s = street('high');
  const others = (['road', 'people'] as const).flatMap((n) => { const d = w.movers.driver(n); return d ? [d.movers] : []; });
  const tank = new TankPatrol({ plan: s.trafficPlan(), shape: shapes.vehicles.tank, roadAt: (e, n) => s.roadAt(e, n), others, seed });
  if (closed.length) tank.reset(closed);
  w.movers.add(tank);
  const keepOut = (e: number, n: number, r: number) => tank.keepOut(e, n, r);
  const road = w.movers.driver<RoadTraffic>('road');
  if (road) {
    road.keepOut = keepOut;
    road.tankHeading = () => (tank.tank.active ? tank.tank.pose.heading : undefined);
    road.tankDeep = (e, n) => tank.hullDeep(e, n);
  }
  const folk = w.movers.driver<Townsfolk>('people');
  if (folk) folk.keepOut = keepOut;
  return tank;
}

/**
 * Round "steamer": PS Duke of Devonshire on her round (src/gull/game/steamer.ts), as the game builds her
 * (src/gull/app/game.ts addMovers): giving way to the river's timetabled boats where the world has them. She sails
 * as the file `fileId` has her (STEAMER_POLICY), on `seed`.
 */
export function addSteamer(w: World, fileId = 'free', seed = 1): SteamerRun {
  const steamer = new SteamerRun();
  const river = w.movers.driver<RiverMovers>('river');
  if (river) steamer.others = () => river.movers;
  steamer.reset(fileId, seed, w.waterLevel);
  w.movers.add(steamer);
  return steamer;
}
