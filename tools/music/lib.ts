/**
 * What the music tools share (agent maestro): writing a WAV (and an MP3 beside it by ffmpeg), the game's own gain from
 * the music's bus to the speaker at the default settings, and what can be read off a cue's notes (how many a second,
 * the compass, how long before a bar repeats).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { barSoundings, cueSeconds, partsAt, type Cue } from '../../src/gull/app/sound/music/arrange';
import { INSTRUMENTS } from '../../src/gull/app/sound/music/instruments';
import type { Stereo } from '../../src/gull/app/sound/music/mix';
import { SCORE_TRIM_DB } from '../../src/gull/app/sound/music/player';
import { PACK_NAMES, takePacks } from '../../src/gull/app/sound/music/recorded';

export const SR = 48000;

/** (score67) The recorded notes, from this checkout's public/music (the band plays on its models without them). */
export function takeNotes(): void {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '../../public/music');
  const n = takePacks(Object.fromEntries(PACK_NAMES.map((p) => [p, new Uint8Array(readFileSync(join(dir, `${p}.wav`)))])));
  if (n !== PACK_NAMES.length) throw new Error(`only ${n} of ${PACK_NAMES.length} packs of notes`);
}

/**
 * The gain from a cue's own samples to the output at the default settings: the score's trim (player.ts), the
 * music's volume 0.6 times the bus's share 0.5 (audio.ts), the master 0.8, and the master chain's 5 dB of headroom and
 * 2.5 dB trim (synth.ts masterChain), the limiter not acting at these levels.
 */
export const DEFAULT_GAIN_DB = SCORE_TRIM_DB + 20 * Math.log10(0.6 * 0.5 * 0.8) - 5 - 2.5;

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

/** Gain a stereo buffer in place. */
export function gain(s: Stereo, db: number): Stereo {
  const g = Math.pow(10, db / 20);
  for (const ch of [s.left, s.right]) for (let i = 0; i < ch.length; i++) ch[i] = ch[i]! * g;
  return s;
}

/** Facts from a cue's notes at a rung: lead notes a second, the highest and lowest pitch, and repeats. */
export function noteFacts(cue: Cue, rung = 0, bars = cue.bars): { leadPerSec: number; notesPerSec: number; lo: number; hi: number; firstRepeatS: number; twiceRunning: number } {
  let lead = 0;
  let all = 0;
  let lo = 200;
  let hi = 0;
  const seen = new Map<string, number>();
  let firstRepeatS = Infinity;
  let twiceRunning = 0;
  let t = 0;
  let prevKey = '';
  for (let b = 0; b < bars; b++) {
    const ss = barSoundings(cue, b, rung);
    const leadParts = new Set(partsAt(cue, b).filter((p) => p.role === 'lead').map((p) => p.inst));
    for (const s of ss) {
      all++;
      if (leadParts.has(s.inst)) lead++;
    }
    for (const s of ss) {
      if (INSTRUMENTS[s.inst].unpitched) continue;
      lo = Math.min(lo, s.midi);
      hi = Math.max(hi, s.midi);
    }
    const spb = (cue.spbAt ? cue.spbAt(b) : 60 / cue.tempo) || 1;
    // A bar is the same if the same instruments have the same notes at the same eighths of a beat.
    const key = ss
      .map((s) => `${s.inst}${s.midi}@${Math.round((s.t / spb) * 8)}`)
      .sort()
      .join(',');
    if (key && seen.has(key) && firstRepeatS === Infinity) firstRepeatS = t;
    if (key && key === prevKey) twiceRunning++;
    seen.set(key, b);
    prevKey = key;
    t += cueSeconds({ ...cue, bars: 1, spbAt: () => (cue.spbAt ? cue.spbAt(b) : 60 / cue.tempo) });
  }
  const secs = bars === cue.bars && !cue.loop ? cueSeconds(cue) : t;
  return { leadPerSec: lead / secs, notesPerSec: all / secs, lo, hi, firstRepeatS, twiceRunning };
}
