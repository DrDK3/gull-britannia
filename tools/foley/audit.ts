/**
 * (mixdown) The audit of the effects: what docs/sound/audit.md says of each sound, by measure. For every take: its
 * loudest 400 ms, true peak, length, attack, the thirds of an octave and their centre, and how it begins and ends;
 * for the sound: how alike its takes are and which of the audit's faults it has.
 *
 *   npx tsx tools/foley/audit.ts [name…]                    a line a sound, and its faults
 *   npx tsx tools/foley/audit.ts --md                       the same as a Markdown table
 *   npx tsx tools/foley/audit.ts --thirds [name…]           each sound's thirds of an octave, 50 Hz to 10 kHz
 *
 * (`--models`: without the recordings, as it is until they come.)
 *
 * The faults: THIN, a thing with weight and under 5 per cent of its power below 250 Hz; HARSH, a third between 2 and
 * 5 kHz more than 6 dB over the thirds about it and within 6 dB of the loudest third; DULL, a struck thing with its
 * centre under 500 Hz; SLOW, a struck thing not at nine-tenths of its peak within 10 ms of its first sound; CLICK, a
 * step of more than a tenth of the peak at the first or last sample; ALIKE, two takes over 0.8; FEW, under four takes;
 * SHORT, a take 3 dB or more under the loudness it was asked for (its peak met the bake's limit first, bake.ts); UNEVEN,
 * two takes 2 dB or more apart. A whistle, a bell, a horn or a small bird is one note and stands proud by nature: TONE.
 */
import { bakeAll, type Baked } from '../../src/gull/app/sound/fx/bake';
import { FX } from '../../src/gull/app/sound/fx/index';
import { BIRD_FX } from '../../src/gull/app/sound/fx/defs/birds';
import { likeness, momentaryMax, spectrum, truePeak } from '../../src/gull/app/sound/fx/loudness';
import { bringRecorded } from './rec';

/** The thirds of an octave, 50 Hz to 10 kHz (centres). */
export const THIRDS: readonly number[] = Array.from({ length: 24 }, (_, k) => 1000 * Math.pow(2, (k - 13) / 3));

/** What has weight: struck, stamped, landed on, driven or falling, and heavier than a beak. */
const WEIGHTY = new Set(['deliver', 'orderstamp', 'land', 'bonk', 'tumble', 'takeoff', 'splat', 'rung_up_3', 'rung_top', 'crate_land', 'tank_gun', 'splash', 'hatch', 'door', 'carriage_door', 'barrel', 'ferry_lip']);
/** What is struck: its attack is the point of it. */
const STRUCK = new Set(['deliver', 'objective', 'tag', 'orderstamp', 'grab', 'bonk', 'splat', 'rung_up_1', 'rung_up_2', 'rung_down_2', 'rung_down_1', 'rung_down_0', 'medal', 'step_roof', 'step_quay', 'step_wood', 'step_steel', 'band_resume', 'halyard', 'ui_press', 'ui_begin', 'ui_refuse', 'ui_pause', 'draughtsman', 'draughtsman_take', 'counter_stamp', 'bottle_crate']);

/** One note by nature. */
const TONE = new Set([...Object.keys(BIRD_FX), 'gull_beg', 'gull_mew', 'whistle', 'whistle_far', 'guard_whistle', 'samovar', 'kettle', 'tea', 'station_bell', 'train_brakes', 'track_squeal', 'medal', 'sam_klaxon', 'wireless', 'drip', 'kingfisher_whistle', 'peregrine_scold', 'owl_screech', 'clock_quarter', 'clock_hour', 'bugle_far', 'shop_bell', 'bosun_pipe']);

export interface Audited {
  name: string;
  takes: number;
  sr: number;
  /** The loudness its takes were asked for, and what the quietest and the loudest reached (LUFS). */
  asked: number;
  lufs: [number, number];
  tp: number;
  len: number;
  attackMs: number;
  centroid: number;
  /** Each third's power, dB under the loudest. */
  thirds: number[];
  /** Power under 250 Hz (per cent), and the proudest third between 2 and 5 kHz: how far it stands over those about it (dB) and where. */
  low: number;
  proud: number;
  proudHz: number;
  alike: number;
  bakeMs: number;
  faults: string[];
}

const mono = (b: Baked) => (b.chans.length === 1 ? b.chans[0]! : b.chans[0]!.map((x, i) => 0.5 * (x + b.chans[1]![i]!)));

export function thirdsOf(b: Float32Array, sr: number): number[] {
  // Half a frame of nothing before and after, so that the frames' windows sum to one over the strike it opens with.
  const x = new Float32Array(b.length + 8192);
  x.set(b, 2048);
  const s = spectrum(x, sr);
  const out = THIRDS.map(() => 1e-20);
  for (let i = 1; i < s.power.length; i++) {
    const k = Math.round(3 * Math.log2(s.hz * i / 1000)) + 13;
    if (k >= 0 && k < out.length) out[k]! += s.power[i]!;
  }
  return out;
}

/** From the first sound (a hundredth of the peak) to nine-tenths of the peak of the strike it opens with: the first 60 ms' (ms). */
export function attackOf(b: Float32Array, sr: number): number {
  let peak = 0;
  for (const x of b) peak = Math.max(peak, Math.abs(x));
  const i0 = b.findIndex((x) => Math.abs(x) > 0.02 * peak);
  let first = 0;
  for (let i = i0; i < Math.min(b.length, i0 + 0.06 * sr); i++) first = Math.max(first, Math.abs(b[i]!));
  let i1 = i0;
  while (Math.abs(b[i1]!) < 0.9 * first) i1++;
  return ((i1 - i0) / sr) * 1000;
}

export function audit(name: string): Audited {
  const def = FX[name]!;
  const t0 = performance.now();
  const takes = bakeAll(name, def);
  const bakeMs = (performance.now() - t0) / takes.length;
  const m = takes.map(mono);
  const sr = takes[0]!.sr;
  const sum = THIRDS.map(() => 0);
  for (const b of m) thirdsOf(b, sr).forEach((x, i) => (sum[i]! += x / m.length));
  const top = Math.max(...sum);
  const thirds = sum.map((x) => 10 * Math.log10(x / top));
  const total = sum.reduce((a, b) => a + b, 0);
  const low = (100 * sum.filter((_, i) => THIRDS[i]! < 240).reduce((a, b) => a + b, 0)) / total;
  let proud = -99;
  let proudHz = 0;
  THIRDS.forEach((f, i) => {
    if (f < 1950 || f > 5100) return;
    const about = [i - 3, i - 2, i + 2, i + 3].filter((k) => k >= 0 && k < sum.length && THIRDS[k]! < sr * 0.45).map((k) => thirds[k]!);
    const over = thirds[i]! - about.reduce((a, b) => a + b, 0) / about.length;
    if (thirds[i]! > -6 && over > proud) [proud, proudHz] = [over, f];
  });
  const cent = THIRDS.reduce((a, f, i) => a + f * sum[i]!, 0) / total;
  const lufs = takes.map((t) => momentaryMax(t.chans, t.sr));
  const attack = m.map((b) => attackOf(b, sr)).sort((a, b) => a - b)[m.length >> 1]!;
  let alike = 0;
  for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) alike = Math.max(alike, likeness(m[i]!, m[j]!, sr));
  const click = m.some((b) => {
    const p = b.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
    return Math.abs(b[0]!) > 0.1 * p || Math.abs(b[b.length - 1]!) > 0.1 * p;
  });
  const faults: string[] = [];
  if (WEIGHTY.has(name) && low < 5) faults.push('thin');
  if (proud > 6) faults.push(TONE.has(name) ? 'tone' : 'harsh');
  if (STRUCK.has(name) && cent < 500) faults.push('dull');
  if (STRUCK.has(name) && attack > 10) faults.push('slow');
  if (click) faults.push('click');
  if (alike > 0.8) faults.push('alike');
  if (takes.length < 4) faults.push('few');
  if (def.loud - Math.min(...lufs) > 3) faults.push('short');
  if (Math.max(...lufs) - Math.min(...lufs) > 2) faults.push('uneven');
  return { name, takes: takes.length, sr, asked: def.loud, lufs: [Math.min(...lufs), Math.max(...lufs)], tp: Math.max(...takes.map((t) => truePeak(t.chans))), len: m.reduce((a, b) => a + b.length, 0) / m.length / sr, attackMs: attack, centroid: cent, thirds, low, proud, proudHz, alike, bakeMs, faults };
}

if (process.argv[1]?.endsWith('audit.ts')) {
  const args = process.argv.slice(2);
  if (!args.includes('--models')) bringRecorded();
  const named = args.filter((a) => !a.startsWith('--'));
  const rows = Object.keys(FX).filter((n) => !named.length || named.includes(n)).map(audit);
  const f1 = (x: number) => x.toFixed(1);
  if (args.includes('--json')) console.log(JSON.stringify(rows));
  else if (args.includes('--thirds')) {
    console.log('thirds'.padEnd(16) + THIRDS.map((f) => String(Math.round(f)).padStart(6)).join(''));
    for (const r of rows) console.log(r.name.padEnd(16) + r.thirds.map((x) => (x < -60 ? '-' : x.toFixed(0)).padStart(6)).join(''));
  } else if (args.includes('--md')) {
    console.log('| Sound | Takes | Asked (LUFS) | Reached (LUFS) | Peak (dBTP) | Length (s) | Attack (ms) | Centre (Hz) | Under 250 Hz | Proudest third, 2 to 5 kHz | Most alike | Faults |');
    console.log('| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |');
    for (const r of rows) console.log(`| ${r.name} | ${r.takes} | ${r.asked} | ${r.lufs[1] - r.lufs[0] < 0.1 ? f1(r.lufs[1]) : `${f1(r.lufs[0])} to ${f1(r.lufs[1])}`} | ${f1(r.tp)} | ${r.len.toFixed(2)} | ${f1(r.attackMs)} | ${Math.round(r.centroid)} | ${Math.round(r.low)}% | ${r.proud > 0 ? `${f1(r.proud)} dB at ${Math.round(r.proudHz)}` : ''} | ${r.alike.toFixed(2)} | ${r.faults.join(', ')} |`);
  } else for (const r of rows) console.log(`${r.name.padEnd(16)} takes ${String(r.takes).padStart(2)}  M ${f1(r.lufs[0])}..${f1(r.lufs[1])}  TP ${f1(r.tp).padStart(5)}  len ${r.len.toFixed(2)}  att ${f1(r.attackMs).padStart(5)} ms  cent ${String(Math.round(r.centroid)).padStart(5)}  <250 ${String(Math.round(r.low)).padStart(3)}%  proud ${f1(r.proud)}@${Math.round(r.proudHz)}  alike ${r.alike.toFixed(2)}  ${r.faults.join(' ')}`);
}
