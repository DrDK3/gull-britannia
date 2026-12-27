/**
 * (soundstage) How much every bed comes round again (src/gull/app/sound/fx/periodic.ts): sixty seconds of each, four
 * times over from different beginnings, at the middle of its tone, by the engine's own rules (textures and scattered
 * sounds). Worst first.
 *
 *   npx tsx tools/foley/loops.ts [bed …]
 */
import { BED_DEFS } from '../../src/gull/app/sound/fx/beds';
import { comesRound } from '../../src/gull/app/sound/fx/periodic';
import { renderBed } from './bedAlone';

const SR = 16000;
export const SECS = 60;
export const TAKES = 4;

export function roundOf(bed: string, takes = TAKES, secs = SECS) {
  return comesRound(Array.from({ length: takes }, (_, k) => renderBed(bed, secs, SR, 0.5, 101 + 37 * k)), SR);
}

if (process.argv[1]?.endsWith('foley/loops.ts')) {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(BED_DEFS);
  const rows = names.map((name) => ({ name, ...roundOf(name) }));
  rows.sort((a, b) => Math.max(b.loud.peak, b.colour.peak) - Math.max(a.loud.peak, a.colour.peak));
  console.log('| Bed | Loudness comes round | at (s) | Spectrum comes round | at (s) |\n| --- | ---: | ---: | ---: | ---: |');
  for (const r of rows) console.log(`| ${r.name} | ${r.loud.peak.toFixed(2)} | ${r.loud.lag.toFixed(1)} | ${r.colour.peak.toFixed(2)} | ${r.colour.lag.toFixed(1)} |`);
}
