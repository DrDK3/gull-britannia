/**
 * A two-minute reel of the score as a player meets it (agent maestro): the title's theme, File 1's opening, a rise
 * through the trouble to the top rung and back down to its cadence, an order done, and the review's ending, each
 * at its level in the game (raised by LISTEN_DB alike), with the gaps the game leaves.
 *
 *   npx tsx tools/music/reel.ts <out.wav>        (an MP3 is written beside it)
 */

import { cueByName } from '../../src/gull/app/sound/music/catalogue';
import { lufs } from '../../src/gull/app/sound/music/meter';
import { NoteCache, joinAt, renderCue, type Stereo } from '../../src/gull/app/sound/music/mix';
import { inRoom } from '../../src/gull/app/sound/music/room';
import { DEFAULT_GAIN_DB, SR, writeWav } from './lib';
import { LISTEN_DB } from './render';

const out = process.argv[2];
if (!out) {
  console.error('usage: npx tsx tools/music/reel.ts <out.wav>');
  process.exit(2);
}
const cache = new NoteCache(SR, 128 << 20);
const pieces: { at: number; st: Stereo }[] = [];
let t = 0.5;
const lay = (name: string, o: { count?: number; rung?: number | ((bar: number) => number); gap?: number; from?: number } = {}) => {
  const c = cueByName(name)!;
  const st = renderCue(c, cache, { from: o.from, count: o.count ?? c.bars, rung: o.rung });
  pieces.push({ at: t, st });
  console.log(`${t.toFixed(1).padStart(6)} s  ${name}${o.count ? ` (${o.count} bars)` : ''}`);
  t += st.seconds + (o.gap ?? 0);
  return st.seconds;
};
lay('title', { count: 16, gap: 2 });
lay('m1', { count: 12, gap: 3 });
// Trouble: two bars at each rung up, the top for four, two down at rung 1, then calm and the cadence.
const rungs = [1, 1, 2, 2, 3, 3, 3, 3, 2, 1];
lay('tension:m1', { count: rungs.length, rung: (bar) => rungs[bar]! });
lay('cadence:m1', { gap: 4 });
// An order done, on its own in the quiet of a file.
lay('sting:objective:m1', { gap: 3 });
lay('sting:complete:m1', { gap: 0.5 });
lay('results', { gap: 0 });
const reel = inRoom(joinAt(pieces, SR, t + 2), SR);
const g = DEFAULT_GAIN_DB + LISTEN_DB;
writeWav(out, reel, SR, g);
console.log(`${out}: ${(reel.left.length / SR).toFixed(1)} s, ${(lufs(reel, SR) + g).toFixed(1)} LUFS`);
