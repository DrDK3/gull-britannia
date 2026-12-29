/**
 * Render the scene's bands (File 2's, the bandstand's, the wirelesses') to files a person can listen to, by the same code
 * the game plays: each bar mixed by src/gull/app/sound/music/mix.ts, put in a short room (room.ts), written as a WAV and
 * an MP3 beside it. (The recorded score is tools/score's: its masters and its walks are what to listen to there.)
 *
 *   npx tsx tools/music/render.ts <outdir> [cue ...] [--dry] [--gain dB]
 *
 * A cue is a name in cues.ts ('m2', 'folk', 'radio_beat'; 'radio_beat#2' for its third take); 'all' (the default) is
 * every one. Each file is raised by the same LISTEN_DB from the cue's own samples (--gain adds to it).
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CUES } from '../../src/gull/app/sound/music/cues';
import { lufs } from '../../src/gull/app/sound/music/meter';
import { NoteCache, renderCue } from '../../src/gull/app/sound/music/mix';
import { inRoom } from '../../src/gull/app/sound/music/room';
import { cueByName } from '../../src/gull/app/sound/music/catalogue';
import { SR, takeNotes, writeWav } from './lib';

/** About −20 LUFS for the bandstand. */
export const LISTEN_DB = 3;

export function renderOne(name: string, o: { dry?: boolean; count?: number } = {}) {
  const cue = cueByName(name);
  if (!cue) throw new Error(`no cue ${name}`);
  const cache = new NoteCache(SR, 64 * 1024 * 1024);
  const dry = renderCue(cue, cache, { count: o.count ?? (cue.loop ? cue.bars * (cue.again ? 2 : 1) : cue.bars) });
  return o.dry ? dry : inRoom(dry, SR);
}

function main(): void {
  const args = process.argv.slice(2);
  const out = args[0];
  if (!out || out.startsWith('--')) {
    console.error('usage: npx tsx tools/music/render.ts <outdir> [cue ...] [--dry] [--gain dB]');
    process.exit(2);
  }
  const flag = (f: string) => {
    const i = args.indexOf(f);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const extra = Number(flag('--gain') ?? 0);
  const dry = args.includes('--dry');
  const named = args.slice(1).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--gain');
  mkdirSync(out, { recursive: true });
  takeNotes();
  for (const n of named.length && !named.includes('all') ? named : Object.keys(CUES)) {
    const st = renderOne(n, { dry });
    const g = LISTEN_DB + extra;
    const file = join(out, `${n.replace(/[:#]/g, '-')}.wav`);
    writeWav(file, st, SR, g);
    console.log(`${file}  ${(st.left.length / SR).toFixed(1)} s  ${(lufs(st, SR) + g).toFixed(1)} LUFS`);
  }
}

if (process.argv[1] && /render\.ts$/.test(process.argv[1])) main();
