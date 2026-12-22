/**
 * Writes the effects to files a person can listen to (WAV, and MP3 by ffmpeg beside each).
 *
 *   npx tsx tools/foley/render.ts <outdir> sound <name> [name…]      every take of each, one file a take
 *   npx tsx tools/foley/render.ts <outdir> reel <title> <name> […]   one file: each sound three times (three takes),
 *                                                                     with the spread a play has, a second apart
 *   npx tsx tools/foley/render.ts <outdir> group <group>             a reel of one family (recipes.ts groups)
 *   npx tsx tools/foley/render.ts <outdir> scene <quay|river|moorings|street|wood|below> [seconds]
 *                                                                     a scene: the beds and their scattered sounds
 *                                                                     mixed as the engine mixes them (scene.ts)
 *
 * Everything here is the game's own code (src/gull/app/sound/fx/), run in Node.
 */
import { bakeAll, type Baked } from '../../src/gull/app/sound/fx/bake';
import { FX } from '../../src/gull/app/sound/fx/index';
import { integrated, truePeak } from '../../src/gull/app/sound/fx/loudness';
import { rng } from '../../src/gull/app/sound/fx/rng';
import { RECIPES } from '../../src/gull/app/sound/recipes';
import { renderScene, SCENES, type Stem } from './scene';
import { mp3Beside, resample, writeWav } from './wav';

const OUT_SR = 48000;
const [outdir, mode, ...rest] = process.argv.slice(2);
if (!outdir || !mode) {
  console.error('usage: npx tsx tools/foley/render.ts <outdir> sound|reel|group|scene …');
  process.exit(2);
}

function toStereo48(b: Baked, rate = 1, gain = 1): [Float32Array, Float32Array] {
  const ch = b.chans.map((c) => resample(c, b.sr * rate, OUT_SR));
  const L = ch[0]!;
  const R = ch[1] ?? ch[0]!;
  for (let i = 0; i < L.length; i++) {
    L[i] = L[i]! * gain;
    if (R !== L) R[i] = R[i]! * gain;
  }
  return [L, R === L ? L.slice() : R];
}

function save(path: string, L: Float32Array, R: Float32Array): void {
  writeWav(path, [L, R], OUT_SR);
  const mp3 = mp3Beside(path);
  console.log(`${path}  ${(L.length / OUT_SR).toFixed(1)} s  ${integrated([L, R], OUT_SR).toFixed(1)} LUFS  ${truePeak([L, R]).toFixed(1)} dBTP${mp3 ? '  (+ mp3)' : ''}`);
}

/** A reel: each sound three times, a take each, with a play's spread, a gap between. */
function reel(title: string, names: string[]): void {
  const r = rng(1967);
  const parts: [Float32Array, Float32Array][] = [];
  const gap = new Float32Array(Math.round(0.6 * OUT_SR));
  for (const name of names) {
    const def = FX[name];
    if (!def) {
      console.warn(`no effect called ${name}`);
      continue;
    }
    const takes = bakeAll(name, def);
    for (let k = 0; k < 3; k++) {
      const s = def.spread ?? {};
      const rate = 1 + (s.rate ?? 0) * (2 * r() - 1);
      const g = Math.pow(10, ((s.gain ?? 0) * (2 * r() - 1)) / 20);
      parts.push(toStereo48(takes[k % takes.length]!, rate, g), [gap, gap]);
    }
    parts.push([gap, gap], [gap, gap]);
  }
  const n = parts.reduce((a, p) => a + p[0].length, 0);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let at = 0;
  for (const [a, b] of parts) {
    L.set(a, at);
    R.set(b, at);
    at += a.length;
  }
  save(`${outdir}/${title}.wav`, L, R);
}

if (mode === 'sound') {
  for (const name of rest) {
    const def = FX[name];
    if (!def) {
      console.warn(`no effect called ${name}`);
      continue;
    }
    bakeAll(name, def).forEach((t, i) => {
      const [L, R] = toStereo48(t);
      save(`${outdir}/${name}-take${i + 1}.wav`, L, R);
    });
  }
} else if (mode === 'reel') {
  const [title, ...names] = rest;
  reel(title!, names);
} else if (mode === 'group') {
  const g = rest[0]!;
  reel(`reel-${g}`, Object.keys(FX).filter((n) => (RECIPES[n]?.group ?? 'world') === g));
} else if (mode === 'scene') {
  const name = rest[0]!;
  if (!SCENES[name]) {
    console.error(`scenes: ${Object.keys(SCENES).join(', ')}`);
    process.exit(2);
  }
  const secs = +(rest[1] ?? 60);
  const stems: Stem[] = [];
  const { L, R } = renderScene(name, secs, OUT_SR, stems);
  save(`${outdir}/scene-${name}.wav`, L, R);
  // Which bed is how loud, and how busy (the lead, O-80): the loudest first.
  for (const st of stems.sort((a, b) => b.rmsDb - a.rmsDb)) console.log(`  ${st.bed.padEnd(16)} ${st.rmsDb.toFixed(1).padStart(6)} dB  ${String(st.events).padStart(3)} sounds in ${secs} s`);
} else {
  console.error(`unknown mode ${mode}`);
  process.exit(2);
}
