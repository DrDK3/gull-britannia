/**
 * Render the music to files a person can listen to (agent maestro), by the same code the game plays: each bar mixed
 * by src/gull/app/sound/music/mix.ts, put in a short room (room.ts), written as a WAV and an MP3 beside it.
 *
 *   npx tsx tools/music/render.ts <outdir> [cue ...] [--rung N] [--dry] [--gain dB]
 *
 * A cue is a name in the score ('title', 'm4', 'results'), a file's tension figure ('tension:m4', at --rung 1 to 3),
 * its cadence ('cadence:m4') or a sting in a file's key ('sting:objective:m4'); 'all' (the default) is every cue
 * calm and every file's tension figure at each rung. The level is the game's at the default settings raised by
 * LISTEN_DB, the same for every file, so that their balance is the game's (--gain adds to it).
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CUES } from '../../src/gull/app/sound/music/cues';
import { lufs } from '../../src/gull/app/sound/music/meter';
import { NoteCache, renderCue } from '../../src/gull/app/sound/music/mix';
import { inRoom } from '../../src/gull/app/sound/music/room';
import { cueByName } from '../../src/gull/app/sound/music/catalogue';
import { DEFAULT_GAIN_DB, SR, takeNotes, writeWav } from './lib';

/** Raised from the game's level at the default settings, so a file is comfortable to listen to (about −20 LUFS). */
export const LISTEN_DB = 27;

export function renderOne(name: string, rung: number, o: { dry?: boolean; count?: number } = {}) {
  const cue = cueByName(name);
  if (!cue) throw new Error(`no cue ${name}`);
  const cache = new NoteCache(SR, 64 * 1024 * 1024);
  const dry = renderCue(cue, cache, { count: o.count ?? (name.startsWith('tension') ? 32 : cue.loop ? cue.bars * (cue.again ? 2 : 1) : cue.bars), rung });
  return o.dry ? dry : inRoom(dry, SR);
}

function main(): void {
  const args = process.argv.slice(2);
  const out = args[0];
  if (!out || out.startsWith('--')) {
    console.error('usage: npx tsx tools/music/render.ts <outdir> [cue ...] [--rung N] [--dry] [--gain dB]');
    process.exit(2);
  }
  const flag = (f: string) => {
    const i = args.indexOf(f);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const rungArg = flag('--rung');
  const extra = Number(flag('--gain') ?? 0);
  const dry = args.includes('--dry');
  const named = args.slice(1).filter((a, i, all) => !a.startsWith('--') && !['--rung', '--gain'].includes(all[i - 1] ?? ''));
  mkdirSync(out, { recursive: true });
  takeNotes();
  const jobs: [string, number][] = [];
  const list = named.length && !named.includes('all') ? named : [...Object.keys(CUES), ...['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'free'].map((f) => `tension:${f}`)];
  for (const n of list) {
    if (n.startsWith('tension:') && rungArg === undefined) for (const r of [1, 2, 3]) jobs.push([n, r]);
    else jobs.push([n, Number(rungArg ?? 0)]);
  }
  for (const [n, r] of jobs) {
    const st = renderOne(n, r, { dry });
    const g = DEFAULT_GAIN_DB + LISTEN_DB + extra;
    const file = join(out, `${n.replace(/:/g, '-')}${r ? `-rung${r}` : ''}.wav`);
    writeWav(file, st, SR, g);
    console.log(`${file}  ${(st.left.length / SR).toFixed(1)} s  ${(lufs(st, SR) + g).toFixed(1)} LUFS`);
  }
}

if (process.argv[1] && /render\.ts$/.test(process.argv[1])) main();
