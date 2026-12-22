/**
 * Writes the effects to files a person can listen to (WAV, and MP3 by ffmpeg beside each).
 *
 *   npx tsx tools/foley/render.ts <outdir> sound <name> [name…]      every take of each, one file a take
 *   npx tsx tools/foley/render.ts <outdir> reel <title> <name> […]   one file: each sound three times (three takes),
 *                                                                     with the spread a play has, a second apart
 *   npx tsx tools/foley/render.ts <outdir> group <group>             a reel of one family (recipes.ts groups)
 *   npx tsx tools/foley/render.ts <outdir> scene <name|all> [seconds]         (names: scene.ts SCENES)
 *                                                                     a scene: the beds and their scattered sounds
 *                                                                     mixed as the engine mixes them (scene.ts)
 *   npx tsx tools/foley/render.ts <outdir> journey                    two minutes and a half on the wing through every
 *                                                                     kind of place, on the real town (journey.ts)
 *
 * Everything here is the game's own code (src/gull/app/sound/fx/), run in Node.
 */
import { bakeAll, type Baked } from '../../src/gull/app/sound/fx/bake';
import { FX } from '../../src/gull/app/sound/fx/index';
import { integrated, octaveBands, truePeak } from '../../src/gull/app/sound/fx/loudness';
import { rng } from '../../src/gull/app/sound/fx/rng';
import { RECIPES } from '../../src/gull/app/sound/recipes';
import { STRETCH_S, renderMoments, renderScene, SCENES, type Rendered } from './scene';
import { journey, WAYPOINTS } from './journey';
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
  if (name !== 'all' && !SCENES[name]) {
    console.error(`scenes: ${Object.keys(SCENES).join(', ')}`);
    process.exit(2);
  }
  const secs = +(rest[1] ?? 60);
  for (const nm of name === 'all' ? Object.keys(SCENES) : [name]) {
    const x = renderScene(nm, secs, OUT_SR);
    save(`${outdir}/scene-${nm}.wav`, x.L, x.R);
    // Which bed is how loud, and how busy (the lead, O-80): the loudest first.
    for (const st of x.stems.sort((a, b) => b.rmsDb - a.rmsDb)) console.log(`  ${st.bed.padEnd(16)} ${st.rmsDb.toFixed(1).padStart(6)} dB  ${String(st.events).padStart(3)} sounds in ${secs} s`);
    figures(x);
  }
} else if (mode === 'journey') {
  const j = journey();
  const x = renderMoments(j.moment, j.shots, j.secs, OUT_SR, 0x7017);
  save(`${outdir}/journey.wav`, x.L, x.R);
  figures(x);
  // The three loudest beds of each stretch, and where the gull is.
  for (let i = 0; i * STRETCH_S < j.secs; i++) {
    const at = WAYPOINTS.filter((w) => w.t <= (i + 0.5) * STRETCH_S).pop()!;
    const top = x.stems.filter((s) => s.by[i]! > -70).sort((a, b) => b.by[i]! - a.by[i]!).slice(0, 4);
    const lufs = integrated([x.L.subarray(i * STRETCH_S * OUT_SR, (i + 1) * STRETCH_S * OUT_SR), x.R.subarray(i * STRETCH_S * OUT_SR, (i + 1) * STRETCH_S * OUT_SR)], OUT_SR);
    console.log(`  ${String(i * STRETCH_S).padStart(3)} s  ${at.place.padEnd(34)} ${lufs.toFixed(1)} LUFS  ${top.map((s) => `${s.bed} ${s.by[i]!.toFixed(0)}`).join(', ')}`);
  }
} else {
  console.error(`unknown mode ${mode}`);
  process.exit(2);
}

/** A render's spectrum by octave (dB under the loudest) and how soon a take came round again. */
function figures(x: Rendered): void {
  const oct = octaveBands(x.L, OUT_SR);
  const top = Math.max(...oct);
  console.log(`  octaves from 63 Hz: ${oct.map((v) => (v - top).toFixed(0)).join(' / ')} dB;  soonest a take came again: ${x.again.name ? `${x.again.name}, ${x.again.s.toFixed(1)} s` : 'none'}`);
}
