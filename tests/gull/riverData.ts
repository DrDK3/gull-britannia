/**
 * The River Dart's data read from public/geo as the game reads it (src/app/geoLoader.ts), without a browser: the
 * 8 m bed with the towns' 4 m ground over it (quays filled behind their walls), today's features and the quay walls.
 * For tests of what lies on the water (tests/gull/afloat.test.ts).
 */
import { layNossShore } from '../../src/render/layout67/nossShore';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { DartGeo, type DartManifest } from '../../src/sim/geo/dart';
import { decodeGridPlanes } from '../../src/sim/geo/pack';
import { physicsGround, townQuays, townWithoutWater, type DartData, type DartFeatures } from '../../src/app/geoLoader';
import type { QuayWall, TownGrid } from '../../src/sim/env/quays';

const GEO = fileURLToPath(new URL('../../public/geo/', import.meta.url));

function grid(spec: { file: string; nx: number; ny: number }): ArrayBuffer {
  let bytes = new Uint8Array(readFileSync(GEO + spec.file));
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(gunzipSync(bytes));
  return decodeGridPlanes(bytes, spec.nx, spec.ny);
}

export interface RiverData {
  geo: DartGeo;
  features: DartFeatures;
  town: TownGrid;
  quays: QuayWall[];
  /** The whole set, as data1967 takes it. */
  data: DartData;
}

let cached: RiverData | undefined;

export function riverData(): RiverData {
  if (cached) return cached;
  const m = JSON.parse(readFileSync(GEO + 'manifest.json', 'utf8')) as DartManifest & { town: TownGrid['spec'] & { file: string; scale: number }; current: DartManifest['current'] };
  const geo = new DartGeo(m, grid(m.elevation), grid(m.current));
  layNossShore(geo.elevation); // As src/app/geoLoader.ts.
  const features = JSON.parse(readFileSync(GEO + 'features.json', 'utf8')) as DartFeatures;
  const raw = new Int16Array(grid(m.town));
  let town: TownGrid = { spec: m.town, values: Float32Array.from(raw, (v) => v * m.town.scale) };
  const quays = townQuays(town, features);
  town = { ...town, values: townWithoutWater(town, geo) };
  geo.setFinerGround(physicsGround(town, quays));
  cached = { geo, features, town, quays, data: { geo, features, town, quays, issues: [] } as unknown as DartData };
  return cached;
}
