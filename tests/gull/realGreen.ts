/**
 * The scenery's green plan on the real town (src/render/green/townGreen.ts), from the picture of the ground as the game
 * reads it: the picture decoded in the test (a JPEG: a level or two may differ from the browser's own reading), repainted
 * for 1967, with the game's own rules for where nothing grows. The herds and the field hedges are read from it.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { rdycPlatformAt } from '../../src/render/rdyc';
import { nearRails, RAIL_TREES_M } from '../../src/render/layout67/kingswearTrack';
import { repaintDrape } from '../../src/render/layout67/ground';
import { onKingswearHill, treelessAt } from '../../src/render/layout67/plan';
import { TOWNS } from '../../src/render/population';
import { waysOf } from '../../src/render/green/hedgebank';
import type { TownGreen } from '../../src/render/green/townGreen';
import { Woodland } from '../../src/render/trees';
import { realTownData } from '../fabric/realData';

let green: TownGreen | undefined;
export function realGreen(): TownGreen {
  return (green ??= realWoodland(false).green);
}

/** handoff: (farwood) The woods themselves, as the Smooth preset has them (`blocks` false) or the others (true). */
export function realWoodland(blocks: boolean): Woodland {
  const t = realTownData();
  const require = createRequire(import.meta.url);
  const { jpegjs } = require('playwright-core/lib/utilsBundle') as { jpegjs: { decode(b: Buffer, o: object): { data: Uint8Array } } };
  const im = jpegjs.decode(readFileSync(new URL('../../public/geo/drape.jpg', import.meta.url)), { useTArray: true, formatAsRGBA: true });
  const pixels = new Uint8ClampedArray(im.data.buffer, im.data.byteOffset, im.data.byteLength);
  const { drape } = JSON.parse(readFileSync(new URL('../../public/geo/manifest.json', import.meta.url), 'utf8')) as { drape: { nx: number; ny: number; cell: number; e0: number; n0: number } };
  repaintDrape(pixels, drape);
  const onRails = nearRails((t.features.railway?.lines ?? []).filter((l) => !l.tunnel && (l as { id?: string }).id !== undefined).map((l) => l.line), RAIL_TREES_M);
  return new Woodland({
    pixels,
    drape,
    groundAt: t.groundAt,
    planGroundAt: t.streetGroundAt,
    buildings: t.features.buildings.map((b) => b.r as [number, number][]),
    onRoad: (e, n) => t.net.surfaceAt(e, n) !== undefined || t.net.stepsTop(e, n) !== undefined || rdycPlatformAt(e, n) !== undefined || treelessAt(e, n) || onRails(e, n),
    keepOff: (e, n) => onKingswearHill(e, n) && t.net.surfaceAt(e, n) !== undefined,
    ways: waysOf(t.net.profiles),
    towns: TOWNS,
    blocks,
  });
}
