/**
 * Which buildings a hardstanding is laid under (src/render/layout67/padsOf1967.ts): the game lays its pads under
 * today's buildings, and one under a building 1967 does not draw, with nothing of 1967 on it, was a piece of quay
 * nobody built. This makes the ground as the game's loader does (src/app/geoLoader.ts), on today's features.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import type { DartFeatures, ManifestFull } from '../../src/app/geoLoader';
import { townQuays, townWithoutWater } from '../../src/app/geoLoader';
import { layPads } from '../../src/app/pads';
import { features1967 } from '../../src/gull/view/era1967';
import { withBayardsFort } from '../../src/render/bayards';
import { layNossShore, nossShoreBox } from '../../src/render/layout67/nossShore';
import { NO_PAD_AT, padBuildings } from '../../src/render/layout67/padsOf1967';
import { DartGeo } from '../../src/sim/geo/dart';
import { decodeGridPlanes, isGzip } from '../../src/sim/geo/pack';
import { realTownData } from './realData';

const GEO = new URL('../../public/geo/', import.meta.url);
const read = (f: string) => readFileSync(new URL(f, GEO));
function grid(spec: { file: string; packing?: string; nx: number; ny: number }): ArrayBuffer {
  let bytes = new Uint8Array(read(spec.file));
  if (!spec.packing) return bytes.slice().buffer;
  if (isGzip(bytes)) bytes = new Uint8Array(gunzipSync(bytes));
  return decodeGridPlanes(bytes, spec.nx, spec.ny);
}
const mid = (b: { r: readonly (readonly [number, number])[] }) => [b.r.reduce((s, p) => s + p[0], 0) / b.r.length, b.r.reduce((s, p) => s + p[1], 0) / b.r.length] as const;

/** The pads as the game's loader lays them, on today's features given through `through`. */
function gamePads(through: (f: DartFeatures) => DartFeatures) {
  const manifest = JSON.parse(read('manifest.json').toString()) as ManifestFull;
  const geo = new DartGeo(manifest, grid(manifest.elevation), grid(manifest.current));
  layNossShore(geo.elevation);
  const today = JSON.parse(read('features.json').toString()) as DartFeatures;
  const t = manifest.town!;
  let town: { spec: typeof t; values: Float32Array } = { spec: t, values: Float32Array.from(new Int16Array(grid(t)), (v) => v * t.scale) };
  const quays = townQuays(town, today);
  town = { ...town, values: townWithoutWater(town, geo) };
  const before = Float32Array.from(town.values);
  const pads = layPads(through(today), town, geo, quays);
  return { today, pads, before, after: pads.town!, spec: t };
}

describe('the hardstandings of 1967', () => {
  const was = gamePads((f) => f);
  const now = gamePads(padBuildings);
  const near = (list: { e: number; n: number }[], e: number, n: number, m: number) => list.filter((p) => Math.hypot(p.e - e, p.n - n) < m);

  it('names buildings of today’s data that 1967 does not draw', () => {
    const era = features1967(withBayardsFort(JSON.parse(read('features.json').toString()) as DartFeatures));
    for (const p of NO_PAD_AT) {
      expect(was.today.buildings.filter((b) => Math.hypot(mid(b)[0] - p.e, mid(b)[1] - p.n) < 4), p.why).toHaveLength(1);
      expect(era.buildings.filter((b) => Math.hypot(mid(b)[0] - p.e, mid(b)[1] - p.n) < 12), p.why).toHaveLength(0);
      expect(near(was.pads.padded, p.e, p.n, 6), `a pad was laid there: ${p.why}`).toHaveLength(1);
    }
  });

  it('lays no pad there, nor at Noss, and every other pad as before', () => {
    for (const p of NO_PAD_AT) expect(near(now.pads.padded, p.e, p.n, 12), p.why).toHaveLength(0);
    expect(now.pads.padded.filter((p) => nossShoreBox(p.e, p.n))).toHaveLength(0);
    const gone = was.pads.padded.filter((p) => !near(now.pads.padded, p.e, p.n, 0.5).length);
    expect(gone.length).toBe(NO_PAD_AT.length + was.pads.padded.filter((p) => nossShoreBox(p.e, p.n)).length);
    for (const p of gone) expect(nossShoreBox(p.e, p.n) || NO_PAD_AT.some((q) => Math.hypot(p.e - q.e, p.n - q.n) < 6), `(${p.e.toFixed(0)}, ${p.n.toFixed(0)})`).toBe(true);
    expect(now.pads.padded.length).toBe(was.pads.padded.length - gone.length);
  });

  it('leaves the towns’ ground as it was but within reach of the two', () => {
    const { spec } = now;
    let changed = 0;
    for (let i = 0; i < now.after.length; i++) {
      if (Math.abs(now.after[i]! - was.after[i]!) < 0.01) continue;
      changed++;
      const e = spec.e0 + ((i % spec.nx) + 0.5) * spec.cell;
      const n = spec.n0 + (Math.floor(i / spec.nx) + 0.5) * spec.cell;
      expect(NO_PAD_AT.some((p) => Math.hypot(e - p.e, n - p.n) < 30), `(${e}, ${n})`).toBe(true);
      // Where a pad is not laid the ground is the survey's, under the pad's level.
      expect(now.after[i]!).toBeCloseTo(now.before[i]!, 2);
      expect(now.after[i]!).toBeLessThan(was.after[i]!);
    }
    expect(changed).toBeGreaterThan(8);
    expect(changed).toBeLessThan(60);
  });
  it('is what the tests’ town stands on too', () => {
    // The tests' town (tests/fabric/realData.ts) laid its pads under 1967's buildings, and had seven at Sandquay and
    // two under the pontoons' huts that the game has not: a test of the people's feet there read ground no player sees.
    const town = realTownData().pads;
    expect(town.length).toBe(now.pads.padded.length);
    for (const p of now.pads.padded) expect(near([...town], p.e, p.n, 0.5), `(${p.e.toFixed(0)}, ${p.n.toFixed(0)})`).toHaveLength(1);
  });
});
