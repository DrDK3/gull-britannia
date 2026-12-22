/**
 * Measures the effects without ears: for every take of each sound, its loudest 400 ms (LUFS, BS.1770), true peak,
 * crest factor, the spectrum's centroid and octave bands, and its length; then how alike its takes are (none should
 * be over 0.9). For the beds (with `--beds`), ten seconds against the next (under 0.5).
 *
 *   npx tsx tools/foley/measure.ts                     every sound
 *   npx tsx tools/foley/measure.ts squawk splash       some
 *   npx tsx tools/foley/measure.ts --group gull --md   a family, as a Markdown table
 */
import { bakeAll } from '../../src/gull/app/sound/fx/bake';
import { FX } from '../../src/gull/app/sound/fx/index';
import { OCTAVES, centroid, likeness, momentaryMax, octaveBands, truePeak } from '../../src/gull/app/sound/fx/loudness';
import { RECIPES } from '../../src/gull/app/sound/recipes';

const args = process.argv.slice(2);
const md = args.includes('--md');
const gi = args.indexOf('--group');
const group = gi >= 0 ? args[gi + 1] : undefined;
const named = args.filter((a, i) => !a.startsWith('--') && (gi < 0 || i !== gi + 1));
const names = Object.keys(FX).filter((n) => (named.length ? named.includes(n) : true) && (!group || RECIPES[n]?.group === group || (!RECIPES[n] && group === 'new')));

const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : '-inf');
if (md) {
  console.log(`| Sound | Takes | Loudest 400 ms (LUFS) | True peak (dBTP) | Crest (dB) | Centroid (Hz) | Octaves ${OCTAVES.join('/')} (dB) | Length (s) | Takes alike (max) | Bake (ms a take) |`);
  console.log('| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: |');
}
let worstSlice = 0;
for (const name of names) {
  const def = FX[name]!;
  const t0 = performance.now();
  const takes = bakeAll(name, def);
  const ms = (performance.now() - t0) / takes.length;
  worstSlice = Math.max(worstSlice, ms);
  const rows = takes.map((t) => {
    const mono = t.chans.length === 1 ? t.chans[0]! : t.chans[0]!.map((x, i) => 0.5 * (x + t.chans[1]![i]!));
    let p = 0;
    let s = 0;
    for (const x of mono) {
      p = Math.max(p, Math.abs(x));
      s += x * x;
    }
    const rms = Math.sqrt(s / mono.length);
    let last = 0;
    for (let i = 0; i < mono.length; i++) if (Math.abs(mono[i]!) > 0.001) last = i;
    return { lufs: momentaryMax(t.chans, t.sr), tp: truePeak(t.chans), crest: 20 * Math.log10(p / Math.max(1e-9, rms)), cent: centroid(mono, t.sr), oct: octaveBands(mono, t.sr), len: last / t.sr, mono, sr: t.sr };
  });
  let alike = 0;
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) alike = Math.max(alike, likeness(rows[i]!.mono, rows[j]!.mono, rows[i]!.sr));
  const avg = (f: (r: (typeof rows)[number]) => number) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
  const oct = OCTAVES.map((_, k) => Math.round(avg((r) => Math.max(-60, r.oct[k]!)))).join('/');
  const lufs = `${f1(Math.min(...rows.map((r) => r.lufs)))}..${f1(Math.max(...rows.map((r) => r.lufs)))}`;
  const tp = f1(Math.max(...rows.map((r) => r.tp)));
  if (md) console.log(`| ${name} | ${rows.length} | ${lufs} | ${tp} | ${f1(avg((r) => r.crest))} | ${Math.round(avg((r) => r.cent))} | ${oct} | ${avg((r) => r.len).toFixed(2)} | ${alike.toFixed(2)} | ${ms.toFixed(1)} |`);
  else console.log(`${name.padEnd(14)} takes ${rows.length}  M ${lufs.padEnd(12)} TP ${tp.padStart(5)}  crest ${f1(avg((r) => r.crest)).padStart(5)}  centroid ${String(Math.round(avg((r) => r.cent))).padStart(5)} Hz  oct ${oct.padEnd(28)} len ${avg((r) => r.len).toFixed(2)}  alike ${alike.toFixed(2)}  ${ms.toFixed(1)} ms/take`);
}
console.log(`\nLongest bake of one take: ${worstSlice.toFixed(1)} ms (Node, this machine).`);
