/**
 * Every sound rendered offline (OfflineAudioContext) and measured: peak and RMS in dBFS, and how long it sounds.
 * Used by the sound board's "Measure" button and by tools/measure-sound.cjs. A row fails on clipping (peak above
 * −1 dBFS), on silence, or on a one-shot that sounds longer than its stated length.
 */
import { bedsFor, type SceneState } from '../../game/soundscape';
import { LOOPS, RECIPES } from './recipes';
import { TRACKS } from './score';
import { cueByName } from './music/catalogue';
import { NoteCache, renderCue } from './music/mix';
import { SCORE_TRIM_DB } from './music/player';
import { Synth, masterChain, seeded } from './synth';

export interface Measured {
  kind: 'one-shot' | 'bed' | 'music' | 'mix';
  name: string;
  peakDb: number;
  rmsDb: number;
  /** Seconds it sounds (above −60 dBFS); for a one-shot, also its stated length. */
  dur: number;
  len?: number;
  fail?: string;
}

const RATE = 44100;
const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -200);

function stats(buf: AudioBuffer): { peak: number; rms: number; last: number } {
  let peak = 0;
  let sum = 0;
  let n = 0;
  let last = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) {
      const a = Math.abs(d[i]!);
      if (a > peak) peak = a;
      if (a > 0.001) last = Math.max(last, i);
      sum += a * a;
      n++;
    }
  }
  // RMS over what sounds (to the last audible sample), not the silence after.
  const span = Math.min(n, Math.max(1, (last + 1) * buf.numberOfChannels));
  return { peak, rms: Math.sqrt(sum / span), last: last / buf.sampleRate };
}

function row(kind: Measured['kind'], name: string, buf: AudioBuffer, len?: number): Measured {
  const s = stats(buf);
  const m: Measured = { kind, name, peakDb: db(s.peak), rmsDb: db(s.rms), dur: s.last, len };
  if (m.peakDb > -1) m.fail = 'clips';
  else if (m.peakDb < -60) m.fail = 'silent';
  else if (len !== undefined && s.last > len + 0.05) m.fail = `longer than ${len} s`;
  return m;
}

/** One one-shot, at its own level (0 dB). */
async function oneShot(name: string): Promise<Measured> {
  const r = RECIPES[name]!;
  const ctx = new OfflineAudioContext(1, Math.ceil((r.len + 0.5) * RATE), RATE);
  const synth = new Synth(ctx, seeded(1));
  synth.play(r, ctx.destination, 0);
  return row('one-shot', name, await ctx.startRendering(), r.len);
}

/** A bed at full level and a middling tone for six seconds, its scattered one-shots placed as they come. */
async function bed(name: string, secs = 6): Promise<Measured> {
  const ctx = new OfflineAudioContext(1, secs * RATE, RATE);
  const synth = new Synth(ctx, seeded(2));
  const h = synth.loop(name, ctx.destination, 0)!;
  h.level.gain.value = 1;
  h.setTone(0.5, 0);
  const r = LOOPS[name]!;
  const rand = seeded(3);
  for (const e of r.events ?? []) {
    const rec = RECIPES[e.name];
    if (!rec) continue;
    for (let t = e.every[0] * rand(); t < secs - rec.len; t += e.every[0] + rand() * (e.every[1] - e.every[0])) synth.play(rec, h.input, t, 1, Math.pow(10, e.gainDb / 20));
  }
  h.stop(secs - 0.5);
  return row('bed', name, await ctx.startRendering());
}

/**
 * (agent maestro) Four bars of a cue (a file's tension figure at a rung: 'tension:m4'), mixed by the score's own code
 * (music/mix.ts), at the score's trim and as the music bus plays it at full volume (0.5).
 */
function scoreBuffer(ctx: BaseAudioContext, name: string, rung: number, bars = 4): AudioBuffer {
  const cue = cueByName(name)!;
  const st = renderCue(cue, new NoteCache(ctx.sampleRate), { count: Math.min(bars, cue.bars), rung });
  const g = 0.5 * Math.pow(10, SCORE_TRIM_DB / 20);
  const buf = ctx.createBuffer(2, st.left.length, ctx.sampleRate);
  buf.copyToChannel(Float32Array.from(st.left, (x) => x * g), 0);
  buf.copyToChannel(Float32Array.from(st.right, (x) => x * g), 1);
  return buf;
}

async function music(name: string, tension: number): Promise<Measured> {
  const probe = new OfflineAudioContext(2, RATE, RATE);
  const buf = scoreBuffer(probe, tension ? `tension:${name}` : name, tension);
  const ctx = new OfflineAudioContext(2, buf.length + RATE, RATE);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  src.start(0.05);
  return row('music', tension ? `${name} (tension ${tension})` : name, await ctx.startRendering());
}

/**
 * The worst the game can do at once, through the real master chain at full volume: a gale over the river with every
 * bed of File 6 at the soundscape's levels, the music at full tension, and eight one-shots on top of each other.
 */
async function mix(): Promise<{ row: Measured; nodes: number }> {
  const secs = 5;
  const ctx = new OfflineAudioContext(2, secs * RATE, RATE);
  const synth = new Synth(ctx, seeded(5));
  const headroom = masterChain(ctx);
  const musicBus = ctx.createGain();
  musicBus.gain.value = 0.5;
  musicBus.connect(headroom);
  const scene: SceneState = { file: 'm6', airborne: true, airSpeed: 24, diving: true, height: 6, windKn: 34, waterNear: 0.8, indoors: 'no', mist: 0, dark: 1, alert: 3, walkers: 3, over: false, sources: [] };
  const at = { e: 0, n: 0, h: 0 };
  scene.sources = ['submarine', 'launch', 'searchlight', 'boom', 'dmu'].map((kind) => ({ kind, id: kind, pos: at, speed: 1, visible: true, data: { on: true, under_way: true } }));
  for (const b of bedsFor(scene)) {
    const h = synth.loop(b.name, headroom, 0);
    if (!h) continue;
    h.level.gain.value = b.gain;
    h.setTone(b.tone ?? 0.5, 0);
    h.stop(secs - 0.3);
  }
  const src = ctx.createBufferSource();
  src.buffer = scoreBuffer(ctx, 'tension:m6', 3, 2);
  src.connect(musicBus);
  src.start(0);
  musicBus.gain.value = 1;
  // The loudest calls the game makes, all at once, at their call sites' gains.
  for (const [name, g] of [['rung_up_3', -4], ['alert', -4], ['splat', 2], ['squawk', -2], ['hatch', 0], ['train_horn', 0], ['whistle', 2], ['bonk', 2]] as const) synth.play(RECIPES[name]!, headroom, 1, 1, Math.pow(10, g / 20));
  const nodes = synth.peakAlive;
  return { row: row('mix', 'worst case (File 6, gale, full tension, 8 at once)', await ctx.startRendering()), nodes };
}

/** Measure everything. */
export async function measureAll(): Promise<{ rows: Measured[]; mixNodes: number }> {
  const rows: Measured[] = [];
  for (const n of Object.keys(RECIPES)) rows.push(await oneShot(n));
  for (const n of Object.keys(LOOPS)) rows.push(await bed(n));
  for (const n of Object.keys(TRACKS)) rows.push(await music(n, 0));
  for (const n of ['m4', 'm6']) rows.push(await music(n, 3));
  const m = await mix();
  rows.push(m.row);
  return { rows, mixNodes: m.nodes };
}
