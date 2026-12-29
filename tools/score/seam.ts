/**
 * The seams, measured (agent overture): the game's own player run on the shipped files, decoded by ffmpeg, over ten
 * times round the theme and ten changes of section and more, and what comes out compared at every join with the masters'
 * own sound, or with what lies on either side of it.
 *
 *   npx tsx tools/score/seam.ts <masters dir> [opus|mp3] [report.json]
 *
 * For every join of two parts: the difference between what was heard and the master across the join, against the same
 * difference in the middle of a part (what the coder alone costs), overall and by band; and the level across the join
 * against the master's.
 *
 *   WALK=suite npx tsx tools/score/seam.ts <masters dir> opus <out.wav>     what the player makes of a file (WALKS), as a recording
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MusicPlayer, SCORE_TRIM_DB } from '../../src/gull/app/sound/music/player';
import { barOf, type Format, type ScoreManifest } from '../../src/gull/app/sound/music/manifest';
import { Shelf } from '../../src/gull/app/sound/music/shelf';
import { Sim, SimBuffer, settle } from '../../tests/gull/scoreSim';

const [, , masters, fmt = 'opus', out] = process.argv;
if (!masters) throw new Error('which directory are the masters in?');
const base = join(import.meta.dirname, '../../public/music/score');
const SR = 48000;

function pcm(args: string[], input?: Uint8Array): [Float32Array, Float32Array] {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...args, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { input, maxBuffer: 1 << 29 });
  if (r.status !== 0) throw new Error(String(r.stderr));
  const x = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 2);
  const L = new Float32Array(x.length >> 1);
  const R = new Float32Array(x.length >> 1);
  for (let i = 0; i < L.length; i++) [L[i], R[i]] = [x[2 * i]!, x[2 * i + 1]!];
  return [L, R];
}

export function realShelf(format: Format): Shelf {
  return new Shelf({
    base: '',
    format,
    decode: (b) => Promise.resolve(new SimBuffer(pcm(['-i', 'pipe:0'], new Uint8Array(b)), SR) as unknown as AudioBuffer),
    fetch: ((f: string) => Promise.resolve(new Response(new Uint8Array(readFileSync(join(base, f)))))) as unknown as typeof fetch,
  });
}

const man = JSON.parse(readFileSync(join(base, 'score.json'), 'utf8')) as ScoreManifest;
const dB = (x: number) => 20 * Math.log10(Math.max(1e-9, x));
const rms = (x: Float32Array, a: number, b: number) => {
  let e = 0;
  for (let i = a; i < b; i++) e += (x[i] ?? 0) ** 2;
  return Math.sqrt(e / (b - a));
};

/** One clip gone round `times`, each time from its own beginning on the bar line where the last ended. */
async function loops(piece: string, times: number): Promise<Seam> {
  const sim = new Sim(SR);
  const player = new MusicPlayer(7);
  const shelf = realShelf(fmt as Format);
  player.attach({ ctx: sim as unknown as BaseAudioContext, bus: sim.destination as unknown as AudioNode, shelf });
  const p = man.pieces[piece]!;
  const clip = Object.keys(p.clips)[0]!;
  const c = p.clips[clip]!;
  const secs = c.bars * barOf(p, c);
  player.music(`clip:${piece}/${clip}`);
  await settle();
  const total = Math.ceil((secs * times + c.tail + 2) * SR);
  const got = [new Float32Array(total), new Float32Array(total)];
  const step = 0.04;
  for (let i = 0; i < total; i += Math.round(step * SR)) {
    player.schedule(sim.currentTime);
    await settle();
    const [L, R] = sim.render(step);
    got[0]!.set(L.subarray(0, Math.max(0, Math.min(L.length, total - i))), i);
    got[1]!.set(R.subarray(0, Math.max(0, Math.min(R.length, total - i))), i);
  }
  const t0 = player.beganAt!;
  // What it should be: the master laid down on the audio clock as often, its tail over the next one's start.
  const m = pcm(['-i', join(masters!, `${clip === 'theme' ? piece : `${piece}-${clip}`}.wav`)]);
  const g = Math.pow(10, SCORE_TRIM_DB / 20);
  const lead = 0.25;
  const want = [new Float32Array(total), new Float32Array(total)];
  for (let k = 0; k < times; k++) {
    const x0 = (t0 + k * secs - lead) * SR;
    const i0 = Math.floor(x0);
    const f = x0 - i0;
    for (const h of [0, 1] as const) for (let i = 0; i < m[h].length; i++) if (i0 + i >= 0 && i0 + i + 1 < total) {
      want[h]![i0 + i]! += g * m[h][i]! * (1 - f);
      want[h]![i0 + i + 1]! += g * m[h][i]! * f;
    }
  }
  // By band (a coder keeps the shape of a wave only in its lower bands): under 1.5 kHz, to 6 kHz, and over.
  const low = got.map((x, h) => [x, want[h]!].map((y) => bands(y)));
  const w = Math.round(0.02 * SR);
  const r: Seam = { joins: 0, seam: -200, inside: -200, level: [0, 0, 0], levelInside: [0, 0, 0], lag: 0 };
  for (let k = 0; k < times; k++)
    for (const q of c.parts) {
      const at = Math.round((t0 + k * secs + q.bar * barOf(p, c)) * SR);
      if (at < 4800 || at + Math.round(2 * barOf(p, c) * SR) > total) continue;
      r.joins++;
      for (const h of [0, 1] as const) {
        const [g3, w3] = low[h]! as [Float32Array[], Float32Array[]];
        const err = (i: number) => {
          let e = 0;
          for (let n = i - w; n < i + w; n++) e += (g3[0]![n]! - w3[0]![n]!) ** 2;
          return dB(Math.sqrt(e / (2 * w))) - dB(rms(w3[0]!, i - w, i + w) + 1e-3);
        };
        r.seam = Math.max(r.seam, err(at));
        // Three places inside the part, off the bar lines and on them.
        const mids = [0.5, 1, 1.75].map((n) => at + Math.round(n * barOf(p, c) * SR));
        for (const i of mids) r.inside = Math.max(r.inside, err(i));
        for (const n of [0, 1, 2]) {
          const d = (i: number) => Math.abs(dB(rms(g3[n]!, i - w, i + w) + 3e-3) - dB(rms(w3[n]!, i - w, i + w) + 3e-3));
          r.level[n] = Math.max(r.level[n]!, d(at));
          for (const i of mids) r.levelInside[n] = Math.max(r.levelInside[n]!, d(i));
        }
      }
      // How far what is heard is off its place, in samples: where the two agree best.
      const [G, W] = [low[0]![0]![0]!, low[0]![1]![0]!];
      const e = [-2, -1, 0, 1, 2].map((n) => {
        let x = 0;
        for (let i = at; i < at + 24000; i++) x += (G[i + n]! - W[i]!) ** 2;
        return x;
      });
      const m0 = Math.min(3, Math.max(1, e.indexOf(Math.min(...e))));
      const [x, y, z] = [e[m0 - 1]!, e[m0]!, e[m0 + 1]!];
      const lag = m0 - 2 + (x - z) / (2 * (x - 2 * y + z) || 1);
      if (Math.abs(lag) > Math.abs(r.lag)) r.lag = lag;
    }
  return r;
}

interface Seam {
  joins: number;
  seam: number;
  inside: number;
  level: number[];
  levelInside: number[];
  lag: number;
}

/** Three bands of a wave, by filters of no phase (windowed sincs), so that they add up to it. */
function bands(x: Float32Array): Float32Array[] {
  const lp = (hz: number): Float32Array => {
    const M = 96;
    const k = Array.from({ length: 2 * M + 1 }, (_, i) => {
      const n = i - M;
      const s = n ? Math.sin((2 * Math.PI * hz * n) / SR) / (Math.PI * n) : (2 * hz) / SR;
      return s * (0.5 + 0.5 * Math.cos((Math.PI * n) / (M + 1)));
    });
    const y = new Float32Array(x.length);
    for (let i = M; i < x.length - M; i++) {
      let s = 0;
      for (let j = 0; j <= 2 * M; j++) s += k[j]! * x[i + j - M]!;
      y[i] = s;
    }
    return y;
  };
  const a = lp(1500);
  const b = lp(6000);
  return [a, b.map((v, i) => v - a[i]!), x.map((v, i) => v - b[i]!)];
}

const f1 = (x: number) => x.toFixed(1);

/** The player's own doors, in the order a game would knock on them: [second, what]. */
const WALKS: Record<string, { file: string; secs: number; from?: string; do: [number, (p: MusicPlayer) => void][] }> = {
  // A suite with the ladder up and down, a sting on the way, a warning, a turn.
  suite: { file: 'm1', secs: 205, do: [[62, (p) => p.sting('objective')], [92, (p) => (p.sting('rung_up_1'), p.setTension(1))], [107, (p) => (p.sting('rung_up_2'), p.setTension(2))], [122, (p) => (p.sting('rung_up_3'), p.setTension(3))], [146, (p) => (p.sting('rung_down_0'), p.setTension(0))], [176, (p) => p.sting('medal')]] },
  // The night suite into the action music and back again.
  action: { file: 'm6', secs: 150, do: [[45, (p) => (p.sting('rung_up_2'), p.setTension(2))], [56, (p) => (p.sting('rung_up_3'), p.setTension(3))], [112, (p) => p.setTension(0)]] },
  // A file done, and one that is not.
  done: { file: 'm1', secs: 48, do: [[14, (p) => p.finish('complete', 'm1')]] },
  lost: { file: 'm1', secs: 48, do: [[14, (p) => p.finish('compromised', 'm1')]] },
  // From the title to File 1: the sheet, the opening over the Ready slip, and a lesson that it makes way for.
  opening: { file: 'm1', from: 'title', secs: 170, do: [[12, (p) => p.briefing('m1')], [42, (p) => p.opening('m1')], ...Array.from({ length: 150 }, (_, i): [number, (p: MusicPlayer) => void] => [54 + i * 0.1, (p) => p.giveWay()])] },
  // Free flight from its opening round three places and into the evening.
  free: { file: 'free', from: 'title', secs: 330, do: [[2, (p) => p.opening('free')], [40, (p) => void p.entry('place_castle')], [110, (p) => void p.entry('place_range')], [180, (p) => void p.entry('place_kingswear')], [225, (p) => void p.entry('hour:late')]] },
  // Eleven sections one straight after another (the ladder up, so no rests), for tools/score/changes.py.
  changes: { file: 'm1', secs: 420, do: [[0, (p) => p.setTension(1)]] },
  // A quarter of an hour with nothing asked of it: the rests.
  long: { file: 'm4', secs: 900, do: [] },
};

function writeWav(path: string, L: Float32Array, R: Float32Array): void {
  const b = Buffer.alloc(44 + L.length * 4);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + L.length * 4, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 4, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(L.length * 4, 40);
  for (let i = 0; i < L.length; i++) {
    b.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, L[i]!))), 44 + i * 4);
    b.writeInt16LE(Math.round(32767 * Math.max(-1, Math.min(1, R[i]!))), 46 + i * 4);
  }
  writeFileSync(path, b);
}

/** A walk through the music with the game's own player, as a recording: at its level at the output of the default volumes and up by `UP` dB. */
async function walk(name: string, to: string): Promise<void> {
  const w = WALKS[name]!;
  const sim = new Sim(SR);
  const player = new MusicPlayer(Number(process.env.SEED ?? 11));
  player.attach({ ctx: sim as unknown as BaseAudioContext, bus: sim.destination as unknown as AudioNode, shelf: realShelf(fmt as Format) });
  if (w.from) player.music(w.from);
  else {
    player.setFile(w.file);
    player.music('mission');
  }
  const total = Math.round(w.secs * SR);
  const L = new Float32Array(total);
  const R = new Float32Array(total);
  const step = 0.04;
  const n = Math.round(step * SR);
  let k = 0;
  let was = '';
  for (let i = 0; i + n <= total; i += n) {
    while (k < w.do.length && w.do[k]![0] <= sim.currentTime) w.do[k++]![1](player);
    player.schedule(sim.currentTime);
    if (i % (n * 25) === 0) await new Promise((r) => setTimeout(r, 0));
    await settle();
    const [l, r] = sim.render(step);
    const g = Number(process.env.GAIN ?? 0.3);
    L.set(l.map((x) => x * g), i);
    R.set(r.map((x) => x * g), i);
    const s = player.stats().playing.map((x) => x.replace(/ bar .*/, '')).join(', ');
    if (s !== was) console.log(sim.currentTime.toFixed(1).padStart(7), s || 'a rest');
    was = s;
  }
  const st = player.stats();
  console.log(`late ${st.late}; most held ${(st.peakBytes / 1048576).toFixed(1)} MB at 48 kHz; longest turn of the clock ${st.longestSliceMs.toFixed(1)} ms; most buffers at once ${sim.most}`);
  writeWav(to, L, R);
}

const rows: Record<string, unknown> = {};
void (async () => {
  if (process.env.WALK) return walk(process.env.WALK, out!);
  // PIECE=briefing: another piece that goes round.
  const piece = process.env.PIECE ?? 'theme';
  const r = (rows[piece] = await loops(piece, Number(process.env.TIMES ?? 10)));
  console.log(`${piece}, ${fmt}, ${r.joins} joins: difference from the master under 1.5 kHz ${f1(r.seam)} dB at the worst join, ${f1(r.inside)} dB at the worst place inside a part; level within ${r.level.map(f1).join(' / ')} dB of it by band at the joins, ${r.levelInside.map(f1).join(' / ')} inside; at most ${r.lag.toFixed(2)} samples off its place`);
  if (out) writeFileSync(out, JSON.stringify(rows, undefined, 1));
})();
