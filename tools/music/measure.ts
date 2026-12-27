/**
 * Measure the music without ears (agent maestro). For each cue, rendered by the same code the game plays and put in a
 * short room (src/gull/app/sound/music/room.ts): integrated loudness (ITU-R BS.1770, K-weighted, gated) of the cue's
 * own samples and as heard at the default settings, true peak, crest factor, the long-term spectrum in octave bands
 * and its slope above 500 Hz, the share of energy between 2 and 5 kHz, notes a second (all, and in the tune), the
 * lowest and highest sounding pitch, how long before any bar repeats, and how long it took to compute.
 *
 *   npx tsx tools/music/measure.ts                 every cue, calm
 *   npx tsx tools/music/measure.ts m4 --rung 2     one cue (a file's tension figure at a rung: `tension:m4`)
 *   MD=1 npx tsx tools/music/measure.ts            a Markdown table, for the paper
 */
import { cueSeconds, type Cue } from '../../src/gull/app/sound/music/arrange';
import { CUES, STING_NAMES } from '../../src/gull/app/sound/music/cues';
import { lufs, rmsDb, spectrum, truePeak } from '../../src/gull/app/sound/music/meter';
import { NoteCache, renderCue } from '../../src/gull/app/sound/music/mix';
import { nameOf } from '../../src/gull/app/sound/music/notation';
import { inRoom } from '../../src/gull/app/sound/music/room';
import { cueByName as named } from '../../src/gull/app/sound/music/catalogue';
import { DEFAULT_GAIN_DB, SR, noteFacts, takeNotes } from './lib';

const args = process.argv.slice(2);
const rungArg = args.indexOf('--rung');
const rung = rungArg >= 0 ? Number(args[rungArg + 1]) : 0;
const names = args.filter((a, i) => !a.startsWith('--') && (rungArg < 0 || i !== rungArg + 1));

export function cueByName(n: string): Cue {
  const c = named(n);
  if (!c) throw new Error(`no cue ${n}`);
  return c;
}

export interface Row {
  name: string;
  rung: number;
  seconds: number;
  lufs: number;
  heard: number;
  tp: number;
  crest: number;
  slope: number;
  harsh: number;
  bands: number[];
  leadPerSec: number;
  notesPerSec: number;
  lo: string;
  hi: string;
  repeat: string;
  ms: number;
  longestNoteMs: number;
  cacheMB: number;
}

export function measure(name: string, r = 0): Row {
  const cue = cueByName(name);
  const cache = new NoteCache(SR, 64 * 1024 * 1024, () => performance.now());
  const t0 = performance.now();
  // A looping figure is measured over all its times round (a band; trouble's twelve choruses); a cue once through.
  const count = cue.loop ? cue.bars * (cue.again ? cue.again.length + 1 : 1) : cue.bars;
  const dry = renderCue(cue, cache, { count, rung: r });
  const ms = performance.now() - t0;
  const wet = inRoom(dry, SR);
  const L = lufs(wet, SR);
  const tp = truePeak(wet);
  const sp = spectrum(wet, SR);
  const f = noteFacts(cue, r, count);
  return {
    name,
    rung: r,
    seconds: cue.loop ? dry.seconds : cueSeconds(cue),
    lufs: L,
    heard: L + DEFAULT_GAIN_DB,
    tp,
    crest: tp - rmsDb(wet),
    slope: sp.slope,
    harsh: sp.harsh,
    bands: sp.bands,
    leadPerSec: f.leadPerSec,
    notesPerSec: f.notesPerSec,
    lo: nameOf(f.lo),
    hi: nameOf(f.hi),
    repeat: f.firstRepeatS === Infinity ? 'never' : `${f.firstRepeatS.toFixed(1)} s${f.twiceRunning ? ` (${f.twiceRunning} twice running)` : ''}`,
    ms,
    longestNoteMs: cache.longestMs,
    cacheMB: cache.size / 1048576,
  };
}

export function allNames(): string[] {
  return [...Object.keys(CUES), 'tension:m1', 'cadence:m1', ...STING_NAMES.map((s) => `sting:${s}:m1`), 'grade:1:m1', 'grade:6:m1', 'grade:11:m1'];
}

function main(): void {
  // (score67) On the recorded notes, unless MODELS=1.
  if (!process.env.MODELS) takeNotes();
  const list = names.length ? names : allNames();
  const md = !!process.env.MD;
  const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : '-inf');
  if (md) {
    console.log('| Cue | Rung | Length (s) | LUFS (own) | LUFS at default | True peak (dBTP) | Crest (dB) | Slope >500 Hz (dB/oct) | 2–5 kHz share | Tune notes/s | Notes/s | Compass | First repeat |');
    console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |');
  } else console.log(`${'cue'.padEnd(20)} rung  secs   LUFS  heard     TP  crest  slope harsh  tune/s  all/s  compass      repeat         ms`);
  for (const n of list) {
    const rungs = n.startsWith('tension') && rungArg < 0 ? [1, 2, 3] : [rung];
    for (const r of rungs) {
      const m = measure(n, r);
      if (md) console.log(`| ${m.name} | ${m.rung} | ${m.seconds.toFixed(1)} | ${f1(m.lufs)} | ${f1(m.heard)} | ${f1(m.tp)} | ${f1(m.crest)} | ${f1(m.slope)} | ${(m.harsh * 100).toFixed(1)} % | ${m.leadPerSec.toFixed(2)} | ${m.notesPerSec.toFixed(1)} | ${m.lo}–${m.hi} | ${m.repeat} |`);
      else
        console.log(
          `${m.name.padEnd(20)} ${String(m.rung).padStart(4)} ${m.seconds.toFixed(1).padStart(5)} ${f1(m.lufs).padStart(6)} ${f1(m.heard).padStart(6)} ${f1(m.tp).padStart(6)} ${f1(m.crest).padStart(6)} ${f1(m.slope).padStart(6)} ${(m.harsh * 100).toFixed(1).padStart(4)}% ${m.leadPerSec.toFixed(2).padStart(7)} ${m.notesPerSec.toFixed(1).padStart(6)}  ${`${m.lo}–${m.hi}`.padEnd(11)}  ${m.repeat.padEnd(12)} ${m.ms.toFixed(0).padStart(6)}  bands ${m.bands.map((b) => b.toFixed(0)).join(' ')}`,
        );
    }
  }
}

if (process.argv[1] && /measure\.ts$/.test(process.argv[1])) main();
