/** What the music's tools share (agent maestro): the bands' recorded notes, and writing a WAV (and an MP3 beside it by ffmpeg). */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Stereo } from '../../src/gull/app/sound/music/mix';
import { PACK_NAMES, takePacks } from '../../src/gull/app/sound/music/recorded';

export const SR = 48000;

/** (score67) The recorded notes, from this checkout's public/music (the band plays on its models without them). */
export function takeNotes(): void {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '../../public/music');
  const n = takePacks(Object.fromEntries(PACK_NAMES.map((p) => [p, new Uint8Array(readFileSync(join(dir, `${p}.wav`)))])));
  if (n !== PACK_NAMES.length) throw new Error(`only ${n} of ${PACK_NAMES.length} packs of notes`);
}

/** Write a stereo 16-bit WAV, and an MP3 beside it (192 kbit/s) unless `mp3` is false. */
export function writeWav(path: string, s: Stereo, sr = SR, gainDb = 0, mp3 = true): void {
  const n = s.left.length;
  const g = Math.pow(10, gainDb / 20);
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, s.left[i]! * g));
    const r = Math.max(-1, Math.min(1, s.right[i]! * g));
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), 46 + i * 4);
  }
  writeFileSync(path, buf);
  if (mp3) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path, '-codec:a', 'libmp3lame', '-b:a', '192k', path.replace(/\.wav$/, '.mp3')]);
}
