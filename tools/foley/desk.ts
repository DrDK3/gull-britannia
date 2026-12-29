/**
 * (mixdown) Cuts the recordings the effects are layered with (public/sound/keys.wav, paper.wav) out of the sets they come from, and
 * prints the tables src/gull/app/sound/fx/recorded.ts keeps of them. Run again only if a cut changes; the sets are not in
 * the repository (docs/sound/ledger.md says where they are and by what licence).
 *
 *   npx tsx tools/foley/desk.ts <dir of the sets>      typewriter/typewriter1.wav …, more202/x/Camera/Camera_01.wav …
 *
 * Each cut is made mono at 32 kHz, high-passed (the room's rumble and the microphone's), faded in over 1 ms and out over
 * 12, and brought to −3 dBFS. Nothing else is done to it: what it is layered with and how it is shaped is the effect's.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Biquad, fadeEdges, normalise } from '../../src/gull/app/sound/fx/dsp';
import { REC_SR } from '../../src/gull/app/sound/fx/recorded';
import { writeWav } from './wav';

const P = 'more202/x/Paper & Stationery/Stationery_';
const T = 'typewriter/typewriter';
/** File, from (ms), length (ms), high-pass (Hz): each by its envelope (a stroke or a sheet with nothing else in it). */
const CUTS: Record<string, [file: string, from: number, ms: number, hz: number][]> = {
  key: [
    [`${T}2.wav`, 104, 100, 300],
    [`${T}3.wav`, 112, 100, 300],
    [`${T}4.wav`, 94, 100, 300],
    [`${T}5.wav`, 194, 100, 300],
    [`${T}5.wav`, 446, 100, 300],
    [`${T}6.wav`, 92, 100, 300],
    [`${T}7.wav`, 166, 100, 300],
    [`${T}8.wav`, 296, 100, 300],
  ],
  paper: [
    [`${P}42.wav`, 100, 220, 250],
    [`${P}27.wav`, 255, 150, 250],
    [`${P}36.wav`, 272, 180, 250],
    [`${P}30.wav`, 18, 130, 250],
    [`${P}16.wav`, 34, 150, 250],
    [`${P}11.wav`, 296, 170, 250],
    [`${P}41.wav`, 325, 210, 250],
    [`${P}05.wav`, 180, 340, 250],
  ],
  shutter: [
    ['more202/x/Camera/Camera_01.wav', 118, 270, 200],
    ['more202/x/Camera/Camera_02.wav', 48, 290, 200],
  ],
};

const dir = process.argv[2];
if (!dir || !existsSync(dir)) {
  console.error('usage: npx tsx tools/foley/desk.ts <dir of the sets>');
  process.exit(2);
}
const FILES: Record<string, string[]> = { keys: ['key'], paper: ['paper', 'shutter'] };
for (const [name, kinds] of Object.entries(FILES)) {
  const all: number[] = [];
  const table: string[] = [];
  for (const kind of kinds) {
    const at: string[] = [];
    for (const [file, from, ms, hz] of CUTS[kind]!) {
      const r = spawnSync('ffmpeg', ['-v', 'error', '-i', join(dir, file), '-ac', '1', '-ar', String(REC_SR), '-f', 'f32le', '-'], { maxBuffer: 1e8 });
      const x = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.byteLength));
      Biquad.make('highpass', hz, 0.707, REC_SR).run(x);
      const n = Math.round((ms / 1000) * REC_SR);
      const i0 = Math.round((from / 1000) * REC_SR);
      const b = normalise(fadeEdges(x.slice(i0, i0 + n), REC_SR, 1, 12), 0.708);
      at.push(`[${all.length}, ${b.length}]`);
      for (const v of b) all.push(v);
    }
    table.push(`  ${kind}: [${at.join(', ')}],`);
  }
  const out = join(process.cwd(), `public/sound/${name}.wav`);
  writeWav(out, [Float32Array.from(all)], REC_SR);
  const bytes = readFileSync(out);
  console.log(`${out}: ${bytes.length} bytes, sha256 ${createHash('sha256').update(bytes).digest('hex')}\n${table.join('\n')}`);
}
