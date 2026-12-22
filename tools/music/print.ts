/**
 * The first bars of each cue in words (agent maestro): per bar, its chords and the tune's notes with their lengths in
 * beats, for docs/sound/music.md. `npx tsx tools/music/print.ts [bars=16] [cue ...]`
 */
import { CUES, tension } from '../../src/gull/app/sound/music/cues';
import { nameOf } from '../../src/gull/app/sound/music/notation';
import type { Cue } from '../../src/gull/app/sound/music/arrange';

const n = Number(process.argv[2] ?? 16);
const names = process.argv.slice(3);
const list: Cue[] = names.length ? names.map((x) => (x.startsWith('tension:') ? tension(x.slice(8)) : CUES[x]!)) : [...Object.values(CUES), tension('m1')];
const len = (d: number) => (Number.isInteger(d) ? String(d) : d.toFixed(2).replace(/0+$/, ''));
for (const c of list) {
  console.log(`\n#### ${c.label} (\`${c.name}\`): ${c.key}, ${c.tempo} a minute, ${c.beatsPerBar}/4\n`);
  console.log('```');
  const lead = c.parts.filter((p) => p.role === 'lead');
  for (let b = 0; b < Math.min(n, c.bars); b++) {
    const lo = b * c.beatsPerBar;
    const hi = lo + c.beatsPerBar;
    const ch = c.chords.filter((x) => x.beat >= lo && x.beat < hi).map((x) => x.name).join(' ') || '·';
    const ev = lead
      .flatMap((p) => p.evs.map((e) => ({ ...e, inst: p.inst })))
      .filter((e) => e.beat >= lo && e.beat < hi)
      .sort((a, z) => a.beat - z.beat || z.midi - a.midi);
    // A chord in the tune (notes at one beat) is shown as one.
    const words: string[] = [];
    for (let i = 0; i < ev.length; ) {
      const at = ev.filter((e) => Math.abs(e.beat - ev[i]!.beat) < 0.02);
      words.push((at.length > 1 ? `[${at.map((e) => nameOf(e.midi)).join(',')}]` : nameOf(at[0]!.midi)) + ':' + len(at[0]!.dur));
      i += at.length;
    }
    console.log(`${String(b + 1).padStart(2)} | ${ch.padEnd(14)} | ${words.join(' ') || 'rest'}`);
  }
  console.log('```');
}
