/**
 * The River Dart data as the game loads it (src/app/geoLoader.ts `loadDartData`, then src/gull/view/era1967.ts), read
 * from public/geo without a browser: the features, the roads, and the towns' ground with the quays, pads and road
 * cuts the picture draws. For tests of the town's fabric that need the real streets and buildings.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { DartFeatures, ManifestFull } from '../../src/app/geoLoader';
import { townQuays, townWithoutWater } from '../../src/app/geoLoader';
import { layPads } from '../../src/app/pads';
import { features1967 } from '../../src/gull/view/era1967';
import { layEmbankmentAprons } from '../../src/render/period/street';
import { RoadNetwork } from '../../src/render/roads';
import type { RoadsData } from '../../src/render/population';
import { rdycForeshore, rdycPlatformAt } from '../../src/render/rdyc';
import { withBayardsFort } from '../../src/render/bayards';
import { fillBehindQuays } from '../../src/sim/env/quays';
import { DartGeo } from '../../src/sim/geo/dart';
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
  /** The quay walls (src/sim/env/quays.ts), and the town grid after the quays' fill and the roads' cut. */
  quays: ReturnType<typeof townQuays>;
  town: { spec: { e0: number; n0: number; cell: number; nx: number; ny: number }; values: Float32Array };
  geo: DartGeo;
}

let cached: RealTown | undefined;

export function realTownData(): RealTown {
  if (cached) return cached;
  const manifest = JSON.parse(read('manifest.json').toString()) as ManifestFull;
  const geo = new DartGeo(manifest, grid(manifest.elevation), grid(manifest.current));
  const features = features1967(withBayardsFort(JSON.parse(read('features.json').toString()) as DartFeatures));
  const roads = JSON.parse(read('roads.json').toString()) as RoadsData;
  const t = manifest.town!;
  const raw = new Int16Array(grid(t));
  let town = { spec: t, values: Float32Array.from(raw, (v) => v * t.scale) };
  const quays = townQuays(town, features);
  town = { ...town, values: townWithoutWater(town, geo) };
  const pads = layPads(features, town, geo, quays);
  if (pads.town) town = { ...town, values: pads.town };
  // As src/render/dart.ts: the quays filled behind, then the roads cut and filled.
  const filled = quays.length ? fillBehindQuays(town, quays) : town.values;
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
  const net = new RoadNetwork(roads, rawGround, { e0: t.e0, n0: t.n0, cell: t.cell, nx: t.nx, ny: t.ny });
  const carved = net.carve(filled);
  const groundAt = (e: number, n: number) => rdycPlatformAt(e, n) ?? sample(carved, e, n) ?? geo.bedElevation(n, e);
  // As src/render/dart.ts: the Embankments' parking aprons, laid before anything is stood on the street.
  layEmbankmentAprons(net, roads.roads, groundAt, features.buildings);
  cached = { features, roads, net, groundAt, quays, town: { spec: t, values: carved }, geo };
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
