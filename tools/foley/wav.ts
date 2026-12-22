/**
 * Writing what the effects make to files a person can listen to: WAV (16-bit), an MP3 beside it by ffmpeg when it is
 * installed, and a resampler (a windowed sinc) so sounds made at different rates can share one reel.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/** Resample one channel from `from` Hz to `to` Hz through a windowed sinc (16 zero crossings each side). */
export function resample(x: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return x.slice();
  const ratio = to / from;
  const n = Math.round(x.length * ratio);
  const out = new Float32Array(n);
  const cut = Math.min(1, ratio);
  const Z = 16;
  for (let i = 0; i < n; i++) {
    const t = i / ratio;
    const c = Math.floor(t);
    let s = 0;
    const span = Math.ceil(Z / cut);
    for (let j = c - span + 1; j <= c + span; j++) {
      if (j < 0 || j >= x.length) continue;
      const d = (t - j) * cut;
      const sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
      const w = 0.5 + 0.5 * Math.cos((Math.PI * d) / Z);
      if (Math.abs(d) < Z) s += x[j]! * sinc * w * cut;
    }
    out[i] = s;
  }
  return out;
}

/** Write a 16-bit WAV of these channels (equal lengths) at `sr`. */
export function writeWav(path: string, chans: Float32Array[], sr: number): void {
  mkdirSync(dirname(path), { recursive: true });
  const ch = chans.length;
  const n = chans[0]!.length;
  const data = Buffer.alloc(n * ch * 2);
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, chans[c]![i]!)) * 32767), (i * ch + c) * 2);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(ch, 22);
  head.writeUInt32LE(sr, 24);
  head.writeUInt32LE(sr * ch * 2, 28);
  head.writeUInt16LE(ch * 2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  writeFileSync(path, Buffer.concat([head, data]));
}

/** An MP3 beside a WAV, if ffmpeg is here (quality 2: about 190 kb/s). Returns whether it was made. */
export function mp3Beside(wav: string): boolean {
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-q:a', '2', wav.replace(/\.wav$/, '.mp3')], { stdio: 'inherit' });
  return r.status === 0;
}
