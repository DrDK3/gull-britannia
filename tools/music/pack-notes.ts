/**
 * The recorded notes made ready to ship (agent score67). The originals are not in the repository: they are fetched
 * by hand from the sets named in src/gull/app/sound/ledger.ts, one folder a set, and this trims, levels, fades,
 * tunes and packs them, one file an instrument, into public/music/, with their index (music/notes.json) and the
 * record of what each was made from (docs/sound/notes-origins.json: the original's name and its SHA-256).
 *
 *   npx tsx tools/music/pack-notes.ts <folder of the originals>
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PER_BLOCK, decode, encode, wav } from '../../src/gull/app/sound/music/adpcm';
import { fundamental } from '../../src/gull/app/sound/music/meter';

const src = process.argv[2];
if (!src) {
  console.error('usage: npx tsx tools/music/pack-notes.ts <folder of the originals>');
  process.exit(2);
}

interface Take {
  /** The voice it belongs to: an instrument, or a piece of the kit. */
  voice: string;
  file: string;
  /** Its pitch (MIDI), if it has one. */
  midi?: number;
  /** Seconds kept, from its start. */
  keep: number;
}
interface Pack {
  name: string;
  set: string;
  sr: number;
  /** Low-pass and high-pass on the way in (Hz). */
  hp: number;
  takes: Take[];
}

const V = 'virtuosity';
const n = (voice: string, files: string[], keep: number): Take[] => files.map((file) => ({ voice, file, keep }));
const pitched = (voice: string, keep: number, list: [string, number][]): Take[] => list.map(([file, midi]) => ({ voice, file, midi, keep: keep * (midi < 45 ? 1.15 : midi > 72 ? 0.75 : 1) }));

const PACKS: Pack[] = [
  {
    name: 'kit',
    set: V,
    sr: 32000,
    hp: 30,
    takes: [
      ...n('kick', ['lofi_kick_snon_vl3_rr1.flac', 'lofi_kick_snon_vl3_rr2.flac', 'lofi_kick_snon_vl3_rr3.flac'], 0.5),
      ...n('snr', ['lofi_snare_center_vl24.flac', 'lofi_snare_center_vl27.flac', 'lofi_snare_center_vl30.flac'], 0.5),
      ...n('ghost', ['lofi_snare_center_vl4.flac', 'lofi_snare_center_vl6.flac', 'lofi_snare_center_vl9.flac'], 0.28),
      ...n('xstick', ['lofi_snare_crossstick_vl9.flac', 'lofi_snare_crossstick_vl11.flac', 'lofi_snare_crossstick_vl13.flac'], 0.3),
      ...n('hat', ['lofi_hh_closed_vl3_rr1.flac', 'lofi_hh_closed_vl3_rr2.flac', 'lofi_hh_closed_vl3_rr3.flac', 'lofi_hh_closed_vl2_rr3.flac'], 0.25),
      ...n('hato', ['lofi_hh_open_vl3_rr1.flac', 'lofi_hh_open_vl2_rr1.flac'], 0.9),
      ...n('hatp', ['lofi_hh_pedal_vl2_rr1.flac', 'lofi_hh_pedal_vl2_rr2.flac'], 0.3),
      ...n('ride', ['lofi_ride_ride_vl2_rr1.flac', 'lofi_ride_ride_vl2_rr2.flac', 'lofi_ride_ride_vl2_rr3.flac'], 1.7),
      ...n('crash', ['lofi_crash_crash_vl2_rr1.flac', 'lofi_crash_crash_vl3_rr1.flac'], 2.6),
      ...n('tomhi', ['lofi_htom_center_vl11.flac', 'lofi_htom_center_vl14.flac'], 0.6),
      ...n('tomlo', ['lofi_ltom_center_vl11.flac', 'lofi_ltom_center_vl14.flac'], 0.8),
      ...n('bongohi', ['BongoH_Hit1_v2_rr1_Close.wav', 'BongoH_Hit1_v2_rr2_Close.wav', 'BongoH_Hit1_v2_rr3_Close.wav'], 0.3),
      ...n('bongolo', ['BongoL_Hit1_v2_rr1_Close.wav', 'BongoL_Hit1_v2_rr2_Close.wav', 'BongoL_Hit1_v2_rr3_Close.wav'], 0.4),
      ...n('jingle', ['Tamb1_Shake_rr1_Close.wav', 'Tamb1_Shake_rr2_Close.wav', 'Tamb1_Shake_rr3_Close.wav', 'Tamb1_Shake_rr4_Close.wav'], 0.32),
    ],
  },
  {
    name: 'guitar',
    set: 'greenguitar',
    sr: 24000,
    hp: 60,
    takes: pitched('egtr', 2.2, (['e3', 'g3', 'bb3', 'db4', 'e4', 'g4', 'bb4', 'db5', 'e5', 'g5', 'bb5', 'db6', 'e6'] as const).map((x, i) => [`twang_${x}_mf_rr1.wav`, 40 + 3 * i])),
  },
  {
    name: 'bass',
    set: 'pastabass',
    sr: 24000,
    hp: 30,
    takes: pitched('ebass', 1.4, (['e2', 'g2', 'bb2', 'db3', 'e3', 'g3', 'bb3', 'db4', 'e4'] as const).map((x, i) => [`${x}_vl2_rr1.wav`, 28 + 3 * i])),
  },
  {
    name: 'trumpet',
    set: 'vsco-trumpet',
    sr: 32000,
    hp: 120,
    takes: pitched('trumpet', 2.3, (['A2', 'C3', 'D#3', 'G3', 'A#3', 'D4', 'F4', 'A4', 'C5'] as const).map((x, i) => [`Sum_SHTrumpet_sus_${x}_v3_rr1.wav`, [57, 60, 63, 67, 70, 74, 77, 81, 84][i]!])),
  },
  {
    name: 'trombone',
    set: 'vsco-trombone',
    sr: 24000,
    hp: 50,
    takes: pitched('trombone', 2.2, [['tenortbn_sus_F1_v2_1.wav', 41], ['tenortbn_sus_A#1_v2_1.wav', 46], ['tenortbn_sus_D2_v2_1.wav', 50], ['tenortbn_sus_F2_v2_1.wav', 53], ['tenortbn_sus_C3_v2_1.wav', 60], ['tenortbn_sus_F3_v2_1.wav', 65]]),
  },
  {
    name: 'piano',
    set: 'vsco-piano',
    sr: 24000,
    hp: 60,
    takes: pitched('piano', 1.9, ['008', '010', '012', '014', '016', '018', '020', '022', '024', '026', '028', '030', '032'].map((x, i) => [`Player_dyn2_rr1_${x}.wav`, 37 + 4 * i])),
  },
];

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const read = (path: string, sr: number, hp: number): Float32Array => {
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', path, '-af', `highpass=f=${hp}`, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
};

mkdirSync('public/music', { recursive: true });
const index: Record<string, unknown> = {};
const origins: Record<string, unknown> = {};
let total = 0;
for (const p of PACKS) {
  const pieces: Int16Array[] = [];
  const notes: [string, number, number, number][] = [];
  const from: Record<string, string> = {};
  let block = 0;
  for (const t of p.takes) {
    const path = join(src, p.set, t.file);
    from[t.file] = sha(readFileSync(path));
    const x = read(path, p.sr, p.hp);
    let peak = 0;
    for (const v of x) peak = Math.max(peak, Math.abs(v));
    // The start: the first sample over a fiftieth of the peak, and 3 ms before it.
    let on = x.findIndex((v) => Math.abs(v) > peak * 0.02);
    on = Math.max(0, on - Math.round(0.003 * p.sr));
    let y = x.slice(on, on + Math.round(t.keep * p.sr));
    // The end: where it has fallen 50 dB, if that is sooner.
    let end = y.length;
    while (end > 200 && Math.abs(y[end - 1]!) < peak * 0.003) end--;
    y = y.slice(0, end);
    // Levelled: a drum by its peak, a note by its first half second (its peak kept under full scale).
    let e = 0;
    const m = Math.min(y.length, Math.round(0.5 * p.sr));
    for (let i = 0; i < m; i++) e += y[i]! * y[i]!;
    const g = t.midi === undefined ? 0.9 / peak : Math.min(0.92 / peak, 0.2 / Math.sqrt(e / m));
    const a = Math.round(0.0015 * p.sr);
    const z = Math.min(Math.round(0.25 * y.length), Math.round((t.midi === undefined ? 0.12 : 0.3) * p.sr));
    const pcm = new Int16Array(Math.ceil(y.length / PER_BLOCK) * PER_BLOCK);
    for (let i = 0; i < y.length; i++) {
      const f = Math.min(i < a ? 0.5 - 0.5 * Math.cos((Math.PI * i) / a) : 1, i >= y.length - z ? 0.5 + 0.5 * Math.cos((Math.PI * (i - y.length + z)) / z) : 1);
      pcm[i] = Math.round(y[i]! * g * f * 32767);
    }
    // Its true pitch, so that it is played in tune whatever the player's was.
    let hz = 0;
    if (t.midi !== undefined) {
      const want = 440 * 2 ** ((t.midi - 69) / 12);
      hz = fundamental(Float32Array.from(pcm, (v) => v / 32768), p.sr, want / 1.13, want * 1.13, t.voice === 'ebass' ? 0.06 : 0.2);
      const cents = 1200 * Math.log2(hz / want);
      if (Math.abs(cents) > 45) throw new Error(`${t.file}: ${hz.toFixed(1)} Hz is ${cents.toFixed(0)} cents from ${t.midi}`);
    }
    const back = decode(encode(pcm), 0, y.length);
    let s = 0;
    let d = 0;
    for (let i = 0; i < y.length; i++) {
      s += (pcm[i]! / 32768) ** 2;
      d += (pcm[i]! / 32768 - back[i]!) ** 2;
    }
    console.log(`${p.name.padEnd(9)} ${t.voice.padEnd(8)} ${t.file.padEnd(36)} ${(y.length / p.sr).toFixed(2)} s  ${hz ? `${(1200 * Math.log2(hz / (440 * 2 ** ((t.midi! - 69) / 12)))).toFixed(0)} cents` : ''}  noise ${(10 * Math.log10(s / d)).toFixed(0)} dB down`);
    pieces.push(pcm);
    notes.push([t.voice, block, y.length, Number(hz.toFixed(3))]);
    block += pcm.length / PER_BLOCK;
  }
  const all = new Int16Array(block * PER_BLOCK);
  let at = 0;
  for (const q of pieces) {
    all.set(q, at);
    at += q.length;
  }
  // Each note is coded on its own, so that none begins in the last one's step.
  const blocks = new Uint8Array(block * 512);
  let bo = 0;
  for (const q of pieces) {
    const c = encode(q);
    blocks.set(c, bo);
    bo += c.length;
  }
  const file = wav(blocks, p.sr);
  writeFileSync(`public/music/${p.name}.wav`, file);
  total += file.length;
  index[p.name] = { sr: p.sr, bytes: file.length, sha256: sha(file), notes };
  origins[p.name] = { set: p.set, files: from };
}
const lines = (o: Record<string, unknown>) => `{\n${Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`;
writeFileSync('src/gull/app/sound/music/notes.json', lines(index));
writeFileSync('docs/sound/notes-origins.json', JSON.stringify(origins, null, 1) + '\n');
console.log(`${(total / 1e6).toFixed(2)} MB in ${PACKS.length} files`);
