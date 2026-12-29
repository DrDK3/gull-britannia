/**
 * (mixdown) The interface's sounds one after another, for an ear: each three times, a take apart, then a run through a
 * list, a slider pushed up, and a file chosen from the title to the first pause. The times go to the console.
 *
 *   npx tsx tools/foley/family.ts <out.wav> [dB over the level in the game, 12 by default]
 */
import { bakeAll, type Baked } from '../../src/gull/app/sound/fx/bake';
import { DESK_FX } from '../../src/gull/app/sound/fx/defs/desk';
import { mixInto, scale } from '../../src/gull/app/sound/fx/dsp';
import { rng } from '../../src/gull/app/sound/fx/rng';
import { bringRecorded } from './rec';
import { mp3Beside, resample, writeWav } from './wav';

const out = process.argv[2];
if (!out?.endsWith('.wav')) throw new Error('usage: npx tsx tools/foley/family.ts <out.wav> [dB]');
const SR = 44100;
/** From a take to the ear at the default volumes (dB): engine.ts AS_HEARD_DB. */
const over = 1.7 + Number(process.argv[3] ?? 12);
bringRecorded();
const r = rng(5);
const takes = Object.fromEntries(Object.entries(DESK_FX).map(([n, d]) => [n, bakeAll(n, d)])) as Record<string, Baked[]>;
const NOTE: Record<string, string> = { ui_move: 'the focus moves: a card’s edge', ui_press: 'a button: a typewriter’s key', ui_back: 'back, or a sheet shut: paper laid down', ui_open: 'a sheet or a briefing: a folder opened', ui_begin: 'a file begun: the stamp, then its drawer', ui_tick: 'a switch, or a slider’s step: a pencil’s tick', ui_refuse: 'a locked file: a knock, and no answer', ui_pause: 'paused: the teacup down', ui_resume: 'flying again: the teacup up' };
const at: [number, string, number, number][] = [];
let t = 0.5;
const said: string[] = [];
const say = (what: string) => said.push(`${t.toFixed(1)} s  ${what}`);
for (const n of Object.keys(DESK_FX)) {
  say(NOTE[n]!);
  for (let k = 0; k < 3; k++) at.push([t + k * 0.75, n, k, 1]);
  t += 3.2;
}
say('a run down a list, thinned');
for (let k = 0; k < 9; k++) at.push([(t += 0.11), 'ui_move', k, 1]);
t += 1;
say('a slider pushed up');
for (let k = 0; k <= 12; k++) at.push([(t += 0.09), 'ui_tick', k, 0.9 + (0.22 * k) / 12]);
t += 1;
say('two moves, a briefing opened, a file begun, taken control, paused, back in the air');
for (const [gap, n] of [[0.3, 'ui_move'], [0.35, 'ui_move'], [0.5, 'ui_open'], [1.4, 'ui_begin'], [1.6, 'ui_press'], [1.6, 'ui_pause'], [1.4, 'ui_resume']] as [number, string][]) at.push([(t += gap), n, Math.floor(r() * 4), 1]);
const mix = new Float32Array(Math.ceil((t + 1.2) * SR));
for (const [when, n, k, rate] of at) {
  const b = takes[n]![k % takes[n]!.length]!;
  mixInto(mix, resample(b.chans[0]!, b.sr * rate, SR), when * SR);
}
scale(mix, Math.pow(10, over / 20));
let top = 0;
for (const x of mix) top = Math.max(top, Math.abs(x));
if (top > 0.98) scale(mix, 0.98 / top);
writeWav(out, [mix], SR);
mp3Beside(out);
console.log(said.join('\n'), `\npeak ${(20 * Math.log10(top)).toFixed(1)} dBFS, ${(t + 1.2).toFixed(1)} s`);
