/**
 * The River Dart data as the game loads it (src/app/geoLoader.ts `loadDartData`, then src/gull/view/era1967.ts), read
 * from public/geo without a browser: the features, the roads, and the towns' ground with the quays, pads and road
 * cuts the picture draws. For tests of the town's fabric that need the real streets and buildings.
 */
import { layNossShore, nossPatch, type NossPatch } from '../../src/render/layout67/nossShore';
import { padBuildings } from '../../src/render/layout67/padsOf1967';
import { laySavioursApron } from '../../src/render/layout67/savioursApron';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { DartFeatures, ManifestFull } from '../../src/app/geoLoader';
import { townQuays, townWithoutWater } from '../../src/app/geoLoader';
import { layPads } from '../../src/app/pads';
import { features1967, roads1967 } from '../../src/gull/view/era1967';
import { layEmbankmentAprons } from '../../src/render/period/street';
import { RoadNetwork } from '../../src/render/roads';
import { railBedMask } from '../../src/render/layout67/railBed';
import { farGround } from '../../src/render/farGround';
import type { RoadsData } from '../../src/render/population';
import { rdycForeshore, rdycPlatformAt, rdycTerraceAt } from '../../src/render/rdyc';
import { layForeshore } from '../../src/render/layout67/foreshore';
import { cutShoreSlips, onBoathouseHard } from '../../src/render/shoreSlips';
import { drawnGround, snapToWalls } from '../../src/render/fabric/groundFit';
import { fixedDeckAt } from '../../src/render/dart';
import { notABuilding, overThePavement } from '../../src/render/landmarks';
import { MOORED_SHIPS, standingHouses } from '../../src/render/period/street';
import { layFortYard, withBayardsFort } from '../../src/render/bayards';
import { fillBehindQuays } from '../../src/sim/env/quays';
import { DartGeo } from '../../src/sim/geo/dart';
import { layKingswearFormation } from '../../src/render/layout67/kingswearFormation';
import { cutBehindHouses, roadPoints, withoutShelves } from '../../src/render/layout67/hillCut';
import { layPetroxYard, withoutPetroxYard } from '../../src/render/layout67/petroxYard';
import { housesToCut } from '../../src/render/layout67/hillCutSkips';
import { layBoatFloat, levelBoatFloat, squareBoatFloatCorners } from '../../src/render/boatfloatPlan';
import { decodeGridPlanes, isGzip } from '../../src/sim/geo/pack';

const GEO = new URL('../../public/geo/', import.meta.url);
const read = (f: string) => readFileSync(new URL(f, GEO));

function grid(spec: { file: string; packing?: string; nx: number; ny: number }): ArrayBuffer {
  let bytes = new Uint8Array(read(spec.file));
  if (!spec.packing) return bytes.slice().buffer;
  if (isGzip(bytes)) bytes = new Uint8Array(gunzipSync(bytes));
  return decodeGridPlanes(bytes, spec.nx, spec.ny);
}

export interface RealTown {
  features: DartFeatures;
  roads: RoadsData;
  net: RoadNetwork;
  /** The ground as the picture draws it (m ODN): the carved 4 m town grid, else the 8 m grid. */
  groundAt(e: number, n: number): number;
  /** The ground before a shelf was cut for any house (src/render/layout67/hillCut.ts): what the terrace rule reads. */
  streetGroundAt(e: number, n: number): number;
  /** The quay walls (src/sim/env/quays.ts), and the town grid after the quays' fill and the roads' cut. */
  quays: ReturnType<typeof townQuays>;
  town: { spec: { e0: number; n0: number; cell: number; nx: number; ny: number }; values: Float32Array };
  geo: DartGeo;
  noss: NossPatch;
  /** Where a hardstanding was laid (src/app/pads.ts): the game's own, under today's buildings. */
  pads: readonly { e: number; n: number }[];
}

let cached: RealTown | undefined;

export function realTownData(): RealTown {
  if (cached) return cached;
  const manifest = JSON.parse(read('manifest.json').toString()) as ManifestFull;
  const geo = new DartGeo(manifest, grid(manifest.elevation), grid(manifest.current));
  layNossShore(geo.elevation); // As src/app/geoLoader.ts: the shore at Noss of 1967, before anything reads the ground.
  const features = features1967(withBayardsFort(JSON.parse(read('features.json').toString()) as DartFeatures));
  // Today's buildings, as the game's loader has them when it lays the hardstandings (src/app/geoLoader.ts, before
  // src/gull/view/era1967.ts makes them 1967's): the pads were laid here under 1967's buildings, and the tests' town
  // had seven at Sandquay and two under the pontoons' huts that the game has not (reports/backlog.md, E-32).
  const today = JSON.parse(read('features.json').toString()) as DartFeatures;
  // (roads) The roads of 1967, as the game has them (src/gull/view/era1967.ts data1967): today's were read here, so the
  // tests' town carved and planned College Way, Mount Boone Way and the other roads the game takes out.
  const roads = roads1967(JSON.parse(read('roads.json').toString()) as RoadsData);
  const t = manifest.town!;
  const raw = new Int16Array(grid(t));
  let town: { spec: typeof t; values: Float32Array } = { spec: t, values: Float32Array.from(raw, (v) => v * t.scale) };
  const quays = townQuays(town, features);
  town = { ...town, values: townWithoutWater(town, geo) };
  const pads = layPads(padBuildings(today), town, geo, quays); // As src/app/geoLoader.ts: under today's buildings, none at Noss or where 1967 leaves nothing.
  if (pads.town) town = { ...town, values: pads.town };
  // As src/render/dart.ts: the quays filled behind, then the roads cut and filled.
  const filled = quays.length ? fillBehindQuays(town, quays) : Float32Array.from(town.values);
  // As src/render/dart.ts: Bayard's Cove Fort's yard cut out of the cliff, before the roads read the ground.
  layFortYard(t, filled);
  // As src/render/dart.ts: St Petrox's yard cut to the church's floor, before the roads read the ground.
  const petroxCut = layPetroxYard(t, filled);
  // As src/render/dart.ts: the Boat Float's quays made level before the roads read the ground.
  const floatBed = levelBoatFloat(t, filled);
  const sample = (values: Float32Array, e: number, n: number): number | undefined => {
    const x = (e - t.e0) / t.cell - 0.5;
    const y = (n - t.n0) / t.cell - 0.5;
    if (!(x >= 0 && y >= 0 && x < t.nx - 1 && y < t.ny - 1)) return undefined;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const k = j * t.nx + i;
    const h = (values[k]! * (1 - fx) + values[k + 1]! * fx) * (1 - fy) + (values[k + t.nx]! * (1 - fx) + values[k + t.nx + 1]! * fx) * fy;
    return rdycForeshore(e, n, h);
  };
  const rawGround = (e: number, n: number) => rdycPlatformAt(e, n) ?? sample(filled, e, n) ?? geo.bedElevation(n, e);
  // (ways) As src/render/dart.ts: beyond the grid a road is draped on the terrain's own triangles.
  const farTri = farGround(geo.elevation);
  const noss = nossPatch((e, n) => geo.bedElevation(n, e)); // As src/render/dart.ts: Noss's own patch of 4 m ground.
  const net = new RoadNetwork(roads, rawGround, { e0: t.e0, n0: t.n0, cell: t.cell, nx: t.nx, ny: t.ny }, (e, n) => rdycPlatformAt(e, n) ?? sample(filled, e, n) ?? noss.drawnAt(e, n) ?? farTri(e, n));
  // As src/render/dart.ts: each road's kerbs and pavements kept out of the house fronts, before the cut.
  net.fitToBuildings(standingHouses(features.buildings.filter((b) => !overThePavement(b.r))));
  const reached = new Uint8Array(filled.length);
  // As src/render/dart.ts: no footpath's bench in the railway's bed (src/render/layout67/railBed.ts).
  const railBed = features.railway ? railBedMask(t, features.railway.lines) : undefined;
  const carved = net.carve(filled, reached, railBed);
  // As src/render/dart.ts: a shelf cut for every house on a hillside, after the roads (src/render/layout67/hillCut.ts).
  const uncut = Float32Array.from(carved);
  const asLeft = { surfaceAt: (e: number, n: number) => net.surfaceAt(e, n, false, 'ground'), groundAt: (e: number, n: number) => rdycPlatformAt(e, n) ?? sample(uncut, e, n) ?? geo.bedElevation(n, e) };
  cutBehindHouses(t, carved, housesToCut(features.buildings, asLeft), roadPoints(reached));
  // As src/render/dart.ts: no earth on the tar where two roads on different levels share a cell, after the shelves.
  net.clearTar(carved, railBed);
  // (hollows) As src/render/dart.ts: and no turf over the tar between the grid's points.
  net.clearStrips(carved, railBed);
  noss.clearLanes(roads.roads, (e, n) => net.surfaceAt(e, n, true)); // (noss2) As src/render/dart.ts.
  const cut = Float32Array.from(carved);
  // handoff: (ground11) as src/render/dart.ts: the apron at St Saviour's east end.
  laySavioursApron(t, carved);
  // handoff: (kingswear3) as src/render/dart.ts: Kingswear's platform 2 road on its formation, after the roads.
  if (features.railway) layKingswearFormation({ ...t, values: carved }, features.railway.lines);
  // As src/render/dart.ts: the Boat Float cut to its four walls, after the roads.
  // As src/render/dart.ts: the Embankment's foreshore and the station's berth.
  layForeshore(t, carved);
  layBoatFloat(t, carved, floatBed);
  // As src/render/dart.ts: the ground under Kingswear's three small slips, last of all.
  cutShoreSlips(t, carved, (e, n) => rdycTerraceAt(e, n) !== undefined || onBoathouseHard(e, n));
  const groundAt = (e: number, n: number) => rdycPlatformAt(e, n) ?? sample(carved, e, n) ?? noss.at(e, n) ?? geo.bedElevation(n, e);
  // As src/render/dart.ts: the Embankments' parking aprons, laid before anything is stood on the street.
  layEmbankmentAprons(net, roads.roads, groundAt, features.buildings);
  // As src/render/dart.ts (`streetGroundAt`): the ground without the houses' shelves, which the terrace rule reads.
  const street = withoutPetroxYard(withoutShelves(uncut, cut, carved), petroxCut);
  const streetGroundAt = (e: number, n: number) => rdycPlatformAt(e, n) ?? sample(street, e, n) ?? noss.at(e, n) ?? geo.bedElevation(n, e);
  cached = { features, roads, net, groundAt, streetGroundAt, quays, town: { spec: t, values: carved }, geo, noss, pads: pads.padded };
  return cached;
}

/**
 * What the scene gives the dressing's plan (src/render/dart.ts, `buildDressing`): the ground with the roads' surfaces
 * and the aprons on it, and where the aprons are.
 */
export function dressingInput(t: RealTown) {
  return {
    buildings: t.features.buildings,
    roads: t.roads.roads,
    stand: (e: number, n: number) => Math.max(t.groundAt(e, n), t.net.apronAt(e, n) ?? -Infinity, t.net.surfaceAt(e, n) ?? -Infinity),
    apron: (e: number, n: number) => t.net.apronAt(e, n) !== undefined,
  };
}

/**
 * What the scene gives the street's people for their feet (src/render/dart.ts, where StreetLife is built): the ground
 * as drawn (the grid's points drawn up to the walls), the footway beside each road as drawn, the quay walls' faces and
 * the fixed jetties' decks. Spread into a test's StreetLife options, so that it plans what the game plans.
 */
export function feetInput(t: RealTown) {
  const spec = t.town.spec;
  const z = (i: number, j: number) => {
    const ii = Math.max(0, Math.min(i, spec.nx - 1));
    const jj = Math.max(0, Math.min(j, spec.ny - 1));
    return rdycForeshore(spec.e0 + (ii + 0.5) * spec.cell, spec.n0 + (jj + 0.5) * spec.cell, t.town.values[jj * spec.nx + ii]!);
  };
  const walls = t.features.buildings.filter((b) => b.r.length >= 3 && !notABuilding(b.r) && !MOORED_SHIPS.has(b.n ?? '')).map((b) => b.r);
  const snap = snapToWalls(spec, t.town.values, walls, t.quays);
  // As src/render/dart.ts: the Boat Float's corners drawn square.
  squareBoatFloatCorners(spec, t.town.values, snap);
  const drawn = drawnGround(spec, z, snap);
  return {
    feetAt: (e: number, n: number) => rdycPlatformAt(e, n) ?? drawn(e, n) ?? t.noss.drawnAt(e, n) ?? t.groundAt(e, n),
    footwayAt: (e: number, n: number, le: number, ln: number) => t.net.footway(e, n, le, ln),
    pathLaneAt: (e: number, n: number, reach?: number) => t.net.pathLane(e, n, reach),
    quays: t.quays,
    deckAt: fixedDeckAt(t.features),
  };
}

const drawnFeet = new WeakMap<RealTown, (e: number, n: number) => number>();

/**
 * (look3, review 4 U-14) What a walker's feet are on beyond the half-metre grids, as the game gives it
 * (src/render/dart.ts DartScene.drawnFootAt): the ground as drawn, or a drawn carriageway's, pavement's or apron's top.
 */
export function drawnFootInput(t: RealTown): (e: number, n: number) => number {
  let f = drawnFeet.get(t);
  if (!f) {
    const ground = feetInput(t).feetAt;
    f = (e, n) => {
      const g = ground(e, n);
      const road = t.net.surfaceAt(e, n, true);
      // (ends) as drawnFootAt: and a footpath's strip as drawn.
      // (roads) and a flight of steps' tread.
      return Math.max(g, road ?? -Infinity, t.net.pathTop(e, n) ?? -Infinity, t.net.stepsTop(e, n) ?? -Infinity);
    };
    drawnFeet.set(t, f);
  }
  return f;
}
