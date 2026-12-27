/**
 * (soundstage) The sound's stage on the bench: a scene of stage/scenes.ts rendered in an OfflineAudioContext by the
 * game's own engine and master chain, stepped every tenth of a second as the game steps it (OfflineAudioContext.suspend),
 * and measured. Loaded by the sound board only when asked for (tools/measure-stage.cjs).
 */
import { Jets } from '../../../game/jets';
import { airCutoff, bedsFor, placeOf, type SceneState } from '../../../game/soundscape';
import { cueSeconds } from '../music/arrange';
import { cueByName } from '../music/catalogue';
import { NoteCache, renderCue } from '../music/mix';
import { MUSIC_BUS_SHARE, SCORE_TRIM_DB } from '../music/player';
import { Synth, masterParts, seeded } from '../synth';
import { ONE_EAR_DB, evenPress } from '../../audio';
import { Engine } from '../fx/engine';
import { FX_TRIM_DB } from '../fx/mix';
import { FxStore } from '../fx/store';
import { fft, integrated, momentaryMax, samplePeak, truePeak } from '../fx/loudness';
import { aboutHead, placeFor, type Listening } from './ear';
import { Placer } from './placer';
import { MUST_HEAR, STAGE_SCENES, type StageScene } from './scenes';

export const RATE = 44100;
const VOL = { master: 0.8, music: 0.6, effects: 0.9 };
const MUSIC_HALL_DB = -14;
const dB = (x: number) => Math.pow(10, x / 20);
const toDb = (x: number) => (x > 1e-9 ? 20 * Math.log10(x) : -180);
const STEP_S = 0.1;

export interface Sheet {
  name: string;
  lufs: number;
  loudest: number;
  peak: number;
  crest: number;
  /** Left against right over the whole, and the worst of any 400 ms that can be heard. */
  corr: number;
  worst: number;
  /** The most the glue and the limiter take off (dB). */
  glue: number;
  limiter: number;
  /** Milliseconds of rendering for a second of sound. */
  cost: number;
}

export interface Take {
  L: Float32Array;
  R: Float32Array;
  glue: number;
  limiter: number;
  ms: number;
}

const musicCache = new Map<string, { left: Float32Array; right: Float32Array }>();
function musicOf(cue: string, rung: number, secs: number): { left: Float32Array; right: Float32Array } {
  const key = `${cue}:${rung}`;
  let st = musicCache.get(key);
  if (!st) {
    const c = cueByName(cue)!;
    const bars = Math.min(c.bars, Math.ceil(secs / (cueSeconds(c) / c.bars)) + 1);
    const x = renderCue(c, new NoteCache(RATE), { count: bars, rung });
    musicCache.set(key, (st = { left: Float32Array.from(x.left), right: Float32Array.from(x.right) }));
  }
  return st;
}

/** Render a scene. `drop` leaves out its beds, or everything but `only`'s one-shot. */
export async function renderScene(sc: StageScene, o: { how?: Listening; even?: boolean; extra?: { name: string; gainDb: number; t: number }; bare?: boolean; seed?: number } = {}): Promise<Take> {
  const ctx = new OfflineAudioContext(2, Math.ceil(sc.secs * RATE), RATE);
  const { input, limiter } = masterParts(ctx);
  const last = ctx.createGain();
  if (o.how === 'one') {
    last.channelCount = 1;
    last.channelCountMode = 'explicit';
    last.gain.value = dB(ONE_EAR_DB);
  }
  if (o.even) last.connect(evenPress(ctx)).connect(input);
  else last.connect(input);
  const master = ctx.createGain();
  master.gain.value = VOL.master;
  master.connect(last);
  const fx = ctx.createGain();
  fx.gain.value = sc.gate === 'paused' ? 0 : VOL.effects;
  fx.connect(master);
  const music = ctx.createGain();
  music.gain.value = VOL.music * (sc.gate === 'paused' ? 0.2 : MUSIC_BUS_SHARE);
  music.connect(master);
  const engine = new Engine(ctx, new FxStore(ctx, 'sync'), fx, new Synth(ctx, seeded(2)), o.seed ?? 7);
  if (o.how) engine.setListening(o.how);
  const toHall = ctx.createGain();
  toHall.gain.value = dB(MUSIC_HALL_DB - FX_TRIM_DB);
  music.connect(toHall).connect(engine.hallIn);
  if (sc.music && !o.bare) {
    const st = musicOf(sc.music.cue, sc.music.rung, sc.secs);
    const buf = ctx.createBuffer(2, st.left.length, RATE);
    buf.copyToChannel(st.left as Float32Array<ArrayBuffer>, 0);
    buf.copyToChannel(st.right as Float32Array<ArrayBuffer>, 1);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = dB(SCORE_TRIM_DB);
    src.connect(g).connect(music);
    src.start(0.05);
  }
  const jets = sc.jets && !o.bare ? new Jets() : undefined;
  jets?.reset('free', 11);
  const flight = jets?.begin({ t: 0, emit: () => undefined }, { shape: sc.jets!.shape, from: sc.jets!.from });
  let jetT = 0;
  const shots = [...sc.shots, ...(o.extra ? [o.extra] : [])].sort((a, b) => a.t - b.t);
  let next = 0;
  let glue = 0;
  let limit = 0;
  const g0 = (engine as unknown as { glue: DynamicsCompressorNode }).glue;
  const step = (t: number) => {
    // (What the nodes say of themselves in the first moment is not yet of any sound.)
    if (t > 1) {
      glue = Math.min(glue, g0.reduction);
      limit = Math.min(limit, limiter.reduction);
    }
    engine.listener = sc.me;
    engine.listenerYaw = sc.yaw;
    const s = sc.state;
    if (s && !o.bare) {
      engine.air.frequency.setTargetAtTime(airCutoff(s), t, 0.4);
      engine.setRoom(placeOf(s));
      engine.setBeds(bedsFor(s).map((b) => ({ name: b.name, key: b.key ?? b.name, gain: b.gain, tone: b.tone, at: b.at && { e: sc.me.e + b.at.e, n: sc.me.n + b.at.n, h: b.at.h } })));
    }
    while (next < shots.length && shots[next]!.t <= t + 1e-6) {
      const x = shots[next++]!;
      engine.play(x.name, 'at' in x && x.at ? { e: sc.me.e + (x.at as { e: number }).e, n: sc.me.n + (x.at as { n: number }).n, h: (x.at as { h: number }).h } : undefined, x.gainDb ?? 0);
    }
    if (jets && flight) {
      while (jetT < t) {
        jetT += 1 / 60;
        for (const m of jets.movers) Object.assign(m.prev, m.pose);
        jets.step(1 / 60, { t: jetT, waterLevel: 2, emit: () => undefined });
      }
      engine.setAircraft(flight.aircraft.filter((a) => !a.gone && a.mover.active).map((a) => ({ key: a.mover.id, at: a.mover.pose, vel: a.mover.vel, type: a.type.id })), 1, 2, t);
    }
    engine.tick(t);
  };
  step(0);
  for (let k = 1; k * STEP_S < sc.secs - 0.05; k++) {
    const t = k * STEP_S;
    void ctx.suspend(t).then(() => {
      step(ctx.currentTime);
      void ctx.resume();
    });
  }
  const t0 = performance.now();
  const b = await ctx.startRendering();
  return { L: b.getChannelData(0), R: b.getChannelData(1), glue, limiter: limit, ms: performance.now() - t0 };
}

export function correlation(L: Float32Array, R: Float32Array, i0 = 0, i1 = L.length): number {
  let a = 0;
  let b = 0;
  let c = 0;
  for (let i = i0; i < i1; i++) {
    a += L[i]! * L[i]!;
    b += R[i]! * R[i]!;
    c += L[i]! * R[i]!;
  }
  return a > 0 && b > 0 ? c / Math.sqrt(a * b) : 1;
}

export function sheetOf(name: string, t: Take): Sheet {
  const ch = [t.L, t.R];
  const lufs = integrated(ch, RATE);
  let e = 0;
  for (const c of ch) for (let i = 0; i < c.length; i++) e += c[i]! * c[i]!;
  const rms = toDb(Math.sqrt(e / (2 * t.L.length)));
  let worst = 1;
  const w = Math.round(0.4 * RATE);
  for (let i = w; i + w <= t.L.length; i += w) {
    let p = 0;
    for (let j = i; j < i + w; j++) p += t.L[j]! ** 2 + t.R[j]! ** 2;
    if (toDb(Math.sqrt(p / (2 * w))) > -55) worst = Math.min(worst, correlation(t.L, t.R, i, i + w));
  }
  return { name, lufs, loudest: momentaryMax(ch, RATE), peak: truePeak(ch), crest: samplePeak(ch) - rms, corr: correlation(t.L, t.R), worst, glue: t.glue, limiter: t.limiter, cost: t.ms / (t.L.length / RATE) };
}

/** Every state of the mix, measured. */
export async function states(how?: Listening, only?: string[], even = false): Promise<Sheet[]> {
  const out: Sheet[] = [];
  for (const [name, sc] of Object.entries(STAGE_SCENES)) if (!only || only.includes(name)) out.push(sheetOf(name, await renderScene(sc, { how, even })));
  return out;
}

/** Third-octave-ish power of a window (24 bands from 100 Hz to 10 kHz). */
function bandsOf(L: Float32Array, R: Float32Array, i0: number, n = 16384): number[] {
  const out = new Array<number>(20).fill(0);
  for (const c of [L, R]) {
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = (c[i0 + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    fft(re, im);
    for (let k = 1; k < n / 2; k++) {
      const f = (k * RATE) / n;
      const b = Math.floor(3 * Math.log2(f / 112));
      if (b >= 0 && b < 20) out[b]! += re[k]! ** 2 + im[k]! ** 2;
    }
  }
  return out;
}

/**
 * How far each thing that must be heard stands over a state's mix: the scene rendered with it and without it; over the
 * 370 ms after it begins, the most any third of an octave rises (dB), and what the loudness rises (LU).
 */
export async function overBed(scenes: string[], cues = MUST_HEAR): Promise<{ scene: string; cue: string; band: number; loud: number }[]> {
  const out: { scene: string; cue: string; band: number; loud: number }[] = [];
  for (const name of scenes) {
    const base = STAGE_SCENES[name]!;
    const sc = { ...base, secs: Math.min(9, base.secs), shots: base.shots.filter((x) => x.t < 1) };
    const T = 5;
    const without = await renderScene(sc);
    for (const c of cues) {
      const w = await renderScene(sc, { extra: { ...c, t: T } });
      let band = -99;
      let loud = -99;
      for (let j = 0; j < 3; j++) {
        const i0 = Math.round((T + 0.02 + 0.2 * j) * RATE);
        const a = bandsOf(w.L, w.R, i0);
        const b = bandsOf(without.L, without.R, i0);
        const tot = a.reduce((x, y) => x + y, 0);
        for (let k = 0; k < a.length; k++) if (a[k]! > tot * 0.01) band = Math.max(band, 10 * Math.log10(a[k]! / (b[k]! + 1e-12)));
        const m = Math.round(0.4 * RATE);
        loud = Math.max(loud, momentaryMax([w.L.subarray(i0, i0 + m), w.R.subarray(i0, i0 + m)], RATE) - momentaryMax([without.L.subarray(i0, i0 + m), without.R.subarray(i0, i0 + m)], RATE));
      }
      out.push({ scene: name, cue: c.name, band, loud });
    }
  }
  return out;
}

/** One place about the head as it is heard: the level of each ear, how much later the right hears it (µs), and the top against the rest (dB). */
export interface Heard {
  how: Listening;
  bearing: number;
  up: number;
  l: number;
  r: number;
  both: number;
  itd: number;
  top: number;
}

/** A second of noise from twelve bearings and three heights, by each way of listening. */
export async function walk(hows: Listening[] = ['speakers', 'headphones', 'one'], d = 30): Promise<Heard[]> {
  const out: Heard[] = [];
  const R = 48000;
  for (const how of hows) {
    for (const up of [0, 60, 90, -60]) {
      for (let b = 0; b < 360; b += up === 90 ? 360 : up ? 90 : 30) {
        const ctx = new OfflineAudioContext(2, R, R);
        const buf = ctx.createBuffer(1, R, R);
        const x = buf.getChannelData(0);
        const r = seeded(5);
        for (let i = 0; i < R; i++) x[i] = (r() * 2 - 1) * 0.3;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const p = new Placer(ctx, how);
        const y = (up * Math.PI) / 180;
        const z = (b * Math.PI) / 180;
        p.set(placeFor(how, aboutHead(Math.sin(z) * Math.cos(y) * d, Math.cos(z) * Math.cos(y) * d, Math.sin(y) * d, 0, 0)), 0, 0, 0);
        src.connect(p.input);
        p.out.connect(ctx.destination);
        src.start(0);
        const o = await ctx.startRendering();
        const L = o.getChannelData(0).slice(R / 4);
        const Q = o.getChannelData(1).slice(R / 4);
        const rms = (c: Float32Array) => c.reduce((s, v) => s + v * v, 0) / c.length;
        let best = -Infinity;
        let lag = 0;
        for (let k = -48; k <= 48; k++) {
          let s = 0;
          for (let i = 100; i < 20000; i++) s += L[i]! * Q[i + k]!;
          if (s > best) [best, lag] = [s, k];
        }
        const n = 16384;
        const sum = [0, 0];
        for (const c of [L, Q]) {
          const re = new Float64Array(n);
          const im = new Float64Array(n);
          for (let i = 0; i < n; i++) re[i] = c[i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
          fft(re, im);
          for (let k = 1; k < n / 2; k++) {
            const f = (k * R) / n;
            if (f > 200 && f < 14000) sum[f > 5000 ? 1 : 0]! += re[k]! ** 2 + im[k]! ** 2;
          }
        }
        const both = 10 * Math.log10((rms(L) + rms(Q)) / (2 * 0.03 * 0.5));
        out.push({ how, bearing: b, up, l: 10 * Math.log10(rms(L) / 0.03 + 1e-9), r: 10 * Math.log10(rms(Q) / 0.03 + 1e-9), both, itd: (lag / R) * 1e6, top: 10 * Math.log10(sum[1]! / sum[0]!) });
      }
    }
  }
  return out;
}

/** Two channels as 16-bit PCM in base64, for a page to hand to Node. */
export function pcm(L: Float32Array, R: Float32Array): string {
  const x = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) {
    x[2 * i] = Math.max(-32768, Math.min(32767, Math.round(L[i]! * 32767)));
    x[2 * i + 1] = Math.max(-32768, Math.min(32767, Math.round(R[i]! * 32767)));
  }
  const b = new Uint8Array(x.buffer);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

export type { SceneState };
