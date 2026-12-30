/**
 * (soundstage) The sound's stage on the bench: a scene of stage/scenes.ts rendered in an OfflineAudioContext by the
 * game's own engine and master chain, stepped every tenth of a second as the game steps it (OfflineAudioContext.suspend),
 * and measured. Loaded by the sound board only when asked for (tools/measure-stage.cjs).
 */
import { Jets } from '../../../game/jets';
import { airCutoff, bedsFor, type SceneState } from '../../../game/soundscape';
import type { V3 } from '../../../game/world';
import { cueSeconds } from '../music/arrange';
import { cueByName } from '../music/catalogue';
import { NoteCache, renderCue } from '../music/mix';
import { recorded } from '../music/offline'; // handoff: (overture) the score is recorded; only the scene's bands are cues
import { FOLK_DB, FOLK_KNEE, kneeCurve, MUSIC_BUS_SHARE, PARADE_DB, RADIO_DB, RADIO_SPEAKER, SCORE_TRIM_DB } from '../music/player';
import { fetchPacks } from '../music/renderer';
import { Synth, masterParts, seeded } from '../synth';
import { ONE_EAR_DB, evenPress } from '../../audio';
import { Engine } from '../fx/engine';
import { FxStore } from '../fx/store';
import { Biquad } from '../fx/dsp';
import { fft, integrated, momentaryMax, samplePeak, truePeak } from '../fx/loudness';
import { texturesOf } from '../fx/beds';
import { JET_TEX } from '../fx/jets';
import { SIZE_M, aboutHead, placeFor, type Listening } from './ear';
import { roomOf } from './place';
import { MIX, moveTime, type MixState } from './states';
import { RoomForCues, backFor } from './room';
import { beforehand } from '../limit/node';
import { Placer } from './placer';
import type { PlaceWalk } from './walk';
import { WIRELESSES, WIRELESS_EARSHOT, WIRELESS_NEAR } from '../scoreWatch';
import { MUST_HEAR, STAGE_SCENES, STILL, type StageScene } from './scenes';

export const RATE = 44100;
const VOL = { master: 0.8, music: 0.6, effects: 0.9 };
const dB = (x: number) => Math.pow(10, x / 20);
const toDb = (x: number) => (x > 1e-9 ? 20 * Math.log10(x) : -180);
const STEP_S = 0.1;
/** (earshot) The wireless in the cabin off the South Embankment. */
const CABIN = WIRELESSES.find((w) => w.id === 'cabin')!;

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

/** The band's recorded notes, fetched once as the game fetches them; without them it is measured on its models, and says so. */
let packs: Promise<boolean> | undefined;
export const bringPacks = (): Promise<boolean> =>
  (packs ??= fetchPacks(new URL(`${import.meta.env.BASE_URL}music/`, document.baseURI).href, new NoteCache(RATE)).then((ok) => {
    if (!ok) console.error('the recorded notes did not come: the band is on its models');
    return ok;
  }));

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

/**
 * (mixdown) A telephone's one small loudspeaker: two sides into one, nothing under 350 Hz or over 8 kHz (four poles
 * each way). Not a model of any telephone: what is left of the sound there.
 */
export function telephone(t: Take): Take {
  const n = t.L.length;
  const m = new Float32Array(n);
  for (let i = 0; i < n; i++) m[i] = 0.5 * (t.L[i]! + t.R[i]!);
  for (const q of [0.54, 1.31]) Biquad.make('highpass', 350, q, RATE).run(m);
  for (const q of [0.54, 1.31]) Biquad.make('lowpass', 8000, q, RATE).run(m);
  return { ...t, L: m, R: m };
}

/** handoff: (overture) Have a recorded track's sound ready for `musicOf`. */
async function bringTrack(cue: string, rung: number, secs: number): Promise<void> {
  const key = `${cue}:${rung}`;
  if (musicCache.has(key)) return;
  const st = await recorded(cue, rung, secs + 4, RATE);
  if (!st) throw new Error(`the music for ${cue} did not come`);
  musicCache.set(key, st);
}

interface Rig {
  ctx: OfflineAudioContext;
  engine: Engine;
  limiter: DynamicsCompressorNode;
  /** The music's bus, with the hall's share. */
  music: GainNode;
  /** The mix's state: the engine's, and the music's part of it. */
  mix(to: MixState, t: number): void;
  /** What the game does forty times a second: the engine's tick, and the music stepping back under a loud thing. */
  tick(t: number): void;
}

/** The game's own graph (audio.ts) on an offline context, at the default volumes. */
async function rig(secs: number, how: Listening = 'speakers', even = false, seed = 7): Promise<Rig> {
  const ctx = new OfflineAudioContext(2, Math.ceil(secs * RATE), RATE);
  await beforehand(ctx);
  const { input, limiter } = masterParts(ctx);
  const last = ctx.createGain();
  if (how === 'one') {
    last.channelCount = 1;
    last.channelCountMode = 'explicit';
    last.gain.value = dB(ONE_EAR_DB);
  }
  if (even) last.connect(evenPress(ctx)).connect(input);
  else last.connect(input);
  const master = ctx.createGain();
  master.gain.value = VOL.master;
  master.connect(last);
  const fx = ctx.createGain();
  fx.gain.value = VOL.effects;
  fx.connect(master);
  const music = ctx.createGain();
  music.gain.value = VOL.music * MUSIC_BUS_SHARE;
  const room = new RoomForCues(ctx);
  music.connect(room.input);
  room.out.connect(master);
  const engine = new Engine(ctx, new FxStore(ctx, 'sync'), fx, new Synth(ctx, seeded(2)), seed);
  engine.setListening(how);
  engine.onTelling = (name, cue, t) => {
    const b = backFor(name, cue);
    if (b) room.back(b, t);
  };
  let state: MixState = 'calm';
  let shut = 0;
  const musicTo = (t: number, tc: number) => {
    const g = VOL.music * MUSIC_BUS_SHARE * dB(MIX[state].music + (shut = engine.closedDb / 2));
    music.gain.setTargetAtTime(g, t, tc);
    engine.setMusicGain(g, t, tc);
  };
  engine.setMusicGain(VOL.music * MUSIC_BUS_SHARE, 0, 0.001);
  return {
    ctx,
    engine,
    limiter,
    music,
    mix(to, t) {
      if (to === state) return;
      const tc = moveTime(state, to) / 3;
      state = to;
      fx.gain.setTargetAtTime(to === 'paused' ? 0 : VOL.effects, t, 0.08);
      engine.setMix(to, t);
      musicTo(t, tc);
    },
    tick(t) {
      engine.tick(t);
      if (Math.abs(engine.closedDb / 2 - shut) > 0.2) musicTo(t, 0.05);
    },
  };
}

/** Run a rig: `step` every STEP_S, and the tick between. */
async function run(r: Rig, secs: number, step: (t: number) => void): Promise<Take> {
  let glue = 0;
  let limit = 0;
  const glueOf = (r.engine as unknown as { glue: DynamicsCompressorNode }).glue;
  step(0);
  r.tick(0);
  const per = 2;
  for (let k = 1; (k * STEP_S) / per < secs - 0.05; k++) {
    void r.ctx.suspend((k * STEP_S) / per).then(() => {
      const t = r.ctx.currentTime;
      // (What the nodes say of themselves in the first moment is not yet of any sound.)
      if (t > 1) {
        glue = Math.min(glue, glueOf.reduction);
        limit = Math.min(limit, r.limiter.reduction);
      }
      if (k % per === 0) step(t);
      r.tick(t);
      void r.ctx.resume();
    });
  }
  const t0 = performance.now();
  const b = await r.ctx.startRendering();
  return { L: b.getChannelData(0), R: b.getChannelData(1), glue, limiter: limit, ms: performance.now() - t0 };
}

function playMusic(r: Rig, cue: string, rung: number, secs: number, into: AudioNode, db = SCORE_TRIM_DB, from = 0, knee?: number, box = false): void {
  const st = musicOf(cue, rung, secs + from);
  const buf = r.ctx.createBuffer(2, st.left.length, RATE);
  buf.copyToChannel(st.left as Float32Array<ArrayBuffer>, 0);
  buf.copyToChannel(st.right as Float32Array<ArrayBuffer>, 1);
  const src = r.ctx.createBufferSource();
  src.buffer = buf;
  const g = r.ctx.createGain();
  g.gain.value = dB(db);
  if (knee) {
    const w = r.ctx.createWaveShaper();
    w.curve = kneeCurve(knee);
    w.oversample = '2x';
    src.connect(w).connect(g).connect(into);
  } else if (box) {
    // The wireless's small loudspeaker (player.ts speaker).
    const f = (type: BiquadFilterType, hz: number, q: number, gain = 0) => {
      const n = r.ctx.createBiquadFilter();
      n.type = type;
      n.frequency.value = hz;
      n.Q.value = q;
      n.gain.value = gain;
      return n;
    };
    src.connect(g).connect(f('highpass', RADIO_SPEAKER[0], 0.8)).connect(f('peaking', 900, 1.1, 5)).connect(f('lowpass', RADIO_SPEAKER[1], 0.7)).connect(into);
  } else src.connect(g).connect(into);
  src.start(0.05, from);
}

/** Render a scene: its beds, its music and its shots, with one shot more, or its shots alone (`bare`). */
export async function renderScene(sc: StageScene, o: { how?: Listening; even?: boolean; extra?: { name: string; gainDb: number; t: number }; bare?: boolean; seed?: number } = {}): Promise<Take> {
  await bringPacks();
  if (sc.music && !o.bare) await bringTrack(sc.music.cue, sc.music.rung, sc.secs);
  const r = await rig(sc.secs, o.how, o.even, o.seed);
  const { engine } = r;
  if (sc.music && !o.bare) playMusic(r, sc.music.cue, sc.music.rung, sc.secs, r.music);
  const jets = sc.jets && !o.bare ? new Jets() : undefined;
  jets?.reset('free', 11);
  const flight = jets?.begin({ t: 0, emit: () => undefined }, { shape: sc.jets!.shape, from: sc.jets!.from });
  let jetT = 0;
  const shots = [...sc.shots, ...(o.extra ? [o.extra] : [])].sort((a, b) => a.t - b.t);
  let next = 0;
  return run(r, sc.secs, (t) => {
    engine.ear = { at: sc.me, yaw: sc.yaw, pitch: 0 };
    const s = sc.state;
    if (s && !o.bare) {
      engine.setAir(airCutoff(s), t);
      engine.setRoom(roomOf(s, {}, engine.roomNow));
      engine.setBeds(bedsFor(s).map((b) => ({ name: b.name, key: b.key ?? b.name, gain: b.gain, tone: b.tone, at: b.at && { e: sc.me.e + b.at.e, n: sc.me.n + b.at.n, h: b.at.h } })));
    }
    let state: MixState = sc.mix[0]![1];
    for (const [from, m] of sc.mix) if (t >= from) state = m;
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
      const list = flight.aircraft.filter((a) => !a.gone && a.mover.active).map((a) => ({ key: a.mover.id, at: a.mover.pose, vel: a.mover.vel, type: a.type.id }));
      engine.setAircraft(list, 1, 2, t);
      if (list.some((a) => Math.hypot(a.at.e - sc.me.e, a.at.n - sc.me.n) < 500)) state = 'pass';
    }
    r.mix(state, t);
  });
}

/** Milliseconds of rendering for a second of the worst there can be: every voice and every bed placed, and five jets. */
export async function cost(how: Listening, most = Infinity): Promise<{ how: Listening; most: number; ms: number; voices: number; beds: number }> {
  const secs = 6;
  const r = await rig(secs, how);
  r.engine.hrtfMost = most;
  // Everything is baked before the clock starts.
  const beds = Object.keys(SIZE_M).concat(['src_heli', 'src_tank', 'src_buoy', 'src_road']);
  for (const b of beds) for (const x of texturesOf(b)) r.engine.store.get('tex', x);
  for (const x of ['oi', 'whistle', 'huh', 'car_horn', 'long_call', 'halyard']) r.engine.store.get('fx', x);
  for (const x of Object.values(JET_TEX)) r.engine.store.get('tex', x);
  let voices = 0;
  let playing = 0;
  const take = await run(r, secs, (t) => {
    r.engine.ear = { at: { e: 0, n: 0, h: 4 }, yaw: t, pitch: 0 };
    r.engine.setRoom('street');
    r.engine.setBeds(beds.map((name, i) => ({ name, key: name, gain: 1, tone: 0.5, at: { e: 12 * Math.cos(i), n: 12 * Math.sin(i), h: 3 } })));
    r.engine.setAircraft([0, 1, 2, 3, 4].map((i) => ({ key: `j${i}`, at: { e: 20 * i, n: 300 - 110 * t, h: 44 }, vel: { e: 0, n: -110, h: 0 }, type: 'mig21' })), 1, 2, t);
    for (let i = 0; i < 6; i++) r.engine.play(['oi', 'whistle', 'huh', 'car_horn', 'long_call', 'halyard'][i]!, { e: 5 * Math.cos(i + t), n: 5 * Math.sin(i + t), h: 4 });
    voices = Math.max(voices, r.engine.voicesNow);
    playing = Math.max(playing, r.engine.bedCount);
  });
  return { how, most: Number.isFinite(most) ? most : -1, ms: take.ms / secs, voices, beds: playing };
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
export async function states(how?: Listening, only?: string[], even = false, phone = false): Promise<Sheet[]> {
  const out: Sheet[] = [];
  for (const [name, sc] of Object.entries(STAGE_SCENES)) if (!only || only.includes(name)) {
    const t = await renderScene(sc, { how, even });
    out.push(sheetOf(name, phone ? telephone(t) : t));
  }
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
 * 370 ms after it begins (a siren's first three seconds), the most any third of an octave rises (dB), and what the loudness rises (LU).
 */
export async function overBed(scenes: string[], cues = MUST_HEAR, phone = false, how?: Listening): Promise<{ scene: string; cue: string; band: number; loud: number }[]> {
  const out: { scene: string; cue: string; band: number; loud: number }[] = [];
  for (const name of scenes) {
    const base = STAGE_SCENES[name]!;
    const sc = { ...base, secs: Math.min(9, base.secs), shots: base.shots.filter((x) => x.t < 1) };
    const T = 5;
    const as = (t: Take) => (phone ? telephone(t) : t);
    const without = as(await renderScene(sc, { how }));
    for (const c of cues) {
      const w = as(await renderScene(sc, { how, extra: { ...c, t: T } }));
      let band = -99;
      let loud = -99;
      // (mixdown) A siren takes a second or two to wind up: a long sound is listened to for as long as that.
      for (let j = 0; j < (c.name === 'sam_siren' ? 14 : 3); j++) {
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
  const at: [number, number][] = [];
  for (const up of [0, 60, 90, -60]) for (let b = 0; b < 360; b += up === 90 ? 360 : up ? 90 : 30) at.push([up, b]);
  for (const how of hows) {
    // One context for the lot, a second to each place: fifty contexts one after another never came to an end.
    const ctx = new OfflineAudioContext(2, R * at.length, R);
    const buf = ctx.createBuffer(1, R, R);
    const x = buf.getChannelData(0);
    const r = seeded(5);
    for (let i = 0; i < R; i++) x[i] = (r() * 2 - 1) * 0.3;
    at.forEach(([up, b], k) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const p = new Placer(ctx, how);
      const y = (up * Math.PI) / 180;
      const z = (b * Math.PI) / 180;
      p.set(placeFor(how, aboutHead(Math.sin(z) * Math.cos(y) * d, Math.cos(z) * Math.cos(y) * d, Math.sin(y) * d, 0, 0)), 0, 0, 0);
      src.connect(p.input);
      p.out.connect(ctx.destination);
      src.start(k);
    });
    const o = await ctx.startRendering();
    for (const [k, [up, b]] of at.entries()) {
      const L = o.getChannelData(0).slice((k + 0.25) * R, (k + 1) * R);
      const Q = o.getChannelData(1).slice((k + 0.25) * R, (k + 1) * R);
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
  return out;
}

/**
 * The music in the world beside its source (4 m off, ahead and to the right): as loud as it was made to be when it was
 * placed nowhere? Its level straight into the music's bus, and through its stand (LUFS).
 */
export async function besideMusic(hows: Listening[] = ['speakers', 'headphones', 'one']): Promise<{ key: string; how: Listening; from: string; plain: number; placed: number; diff: number }[]> {
  await bringPacks();
  const out: { key: string; how: Listening; from: string; plain: number; placed: number; diff: number }[] = [];
  const secs = 14;
  const kinds = [
    { key: 'bandstand', cue: 'folk', db: FOLK_DB - toDb(MUSIC_BUS_SHARE), knee: FOLK_KNEE as number | undefined, box: false },
    { key: 'parade', cue: 'm2', db: PARADE_DB - toDb(MUSIC_BUS_SHARE), knee: undefined, box: false },
    { key: 'wireless', cue: 'radio_beat', db: RADIO_DB - toDb(MUSIC_BUS_SHARE), knee: undefined, box: true },
  ];
  const level = async (k: (typeof kinds)[number], how: Listening, yaw?: number): Promise<number> => {
    const r = await rig(secs, how);
    const ear = { at: { e: 0, n: 0, h: 4 }, yaw: yaw ?? 0, pitch: 0 };
    r.engine.ear = ear;
    r.engine.setRoom('open');
    playMusic(r, k.cue, 0, secs, yaw === undefined ? r.music : r.engine.stand(k.key, { e: 0, n: 4, h: 4 }, r.music, { falls: false }), k.db, 4, k.knee, k.box);
    const t = await run(r, secs, () => (r.engine.ear = ear));
    return integrated([t.L, t.R], RATE);
  };
  for (const k of kinds) for (const how of hows) {
    // Against speakers unplaced: that is the level it was approved at.
    const plain = await level(k, how === 'headphones' ? 'speakers' : how);
    for (const [from, yaw] of [['ahead', 0], ['right', -Math.PI / 2]] as const) {
      const placed = await level(k, how, yaw);
      out.push({ key: k.key, how, from, plain, placed, diff: placed - plain });
    }
  }
  return out;
}

/** The reel for the owner's ears: seven moments of play, for headphones or for speakers. */
export async function reel(how: Listening): Promise<{ pcm: string; rate: number; parts: { name: string; at: number; lufs: number; peak: number; corr: number }[] }> {
  await bringPacks();
  const parts: { name: string; t: Take }[] = [];
  const bedsOf = (e: Engine, me: V3, s: SceneState) => e.setBeds(bedsFor(s).map((b) => ({ name: b.name, key: b.key ?? b.name, gain: b.gain, tone: b.tone, at: b.at })));
  const quay: SceneState = { ...STAGE_SCENES['watched1']!.state!, alert: 0, walkers: 0, sources: [] };
  const jet = (key: string, e: number, n: number) => ({ key, at: { e, n, h: 44 }, vel: { e: 0, n: -110, h: 0 }, type: 'mig21' });
  {
    // A jet over the head, from ahead to behind.
    const r = await rig(17, how);
    const me = { e: 0, n: 0, h: 6 };
    parts.push({ name: 'a jet over the head, front to behind', t: await run(r, 17, (t) => {
      r.engine.ear = { at: me, yaw: 0, pitch: 0 };
      bedsOf(r.engine, me, { ...quay, height: 5 });
      r.engine.setRoom('quay');
      r.engine.setAircraft([jet('a', 6, 850 - 110 * t)], 1, 2, t);
      r.mix(Math.abs(850 - 110 * t) < 500 ? 'pass' : 'warning', t);
    }) });
  }
  {
    // A walk past the bandstand and round the corner of a row of houses, and back out of it.
    const secs = 30;
    const r = await rig(secs, how);
    const band = { e: 0, n: 0, h: 5.6 };
    const fronts = (e: number, n: number) => (e > 24 && e < 34 && n > -40 && n < 12 ? 13 : 3);
    r.engine.barriers.top = fronts;
    playMusic(r, 'folk', 0, secs, r.engine.stand('bandstand', band, r.music), FOLK_DB - 20 * Math.log10(MUSIC_BUS_SHARE), 20, FOLK_KNEE);
    parts.push({ name: 'past the bandstand, round a corner and back', t: await run(r, secs, (t) => {
      // Along in front of the stand to the corner of the row, behind it, and out again.
      const way: [number, number, number][] = [[0, -26, -7], [13, 19, -7], [18, 22, 16], [21, 38, 16], [24, 38, 2], [26, 38, 2], [30, 38, 18]];
      let k = 0;
      while (k < way.length - 2 && t > way[k + 1]![0]) k++;
      const [t0, e0, n0] = way[k]!;
      const [t1, e1, n1] = way[k + 1]!;
      const u = Math.min(1, (t - t0) / (t1 - t0));
      const me = { e: e0 + (e1 - e0) * u, n: n0 + (n1 - n0) * u, h: 4.5 };
      const yaw = Math.atan2(e1 - e0, n1 - n0);
      const was = r.engine.ear.yaw;
      r.engine.ear = { at: me, yaw: t ? was + Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)) * 0.15 : yaw, pitch: 0 };
      bedsOf(r.engine, me, { ...quay, people: 10, waterNear: 0.1, quay: 0 });
      r.engine.setRoom(me.e > 22 ? 'street' : 'open');
      r.engine.setBandPresent(Math.max(0, 1 - Math.hypot(me.e, me.n) / 40));
      if (Math.floor(t * 10) % 26 < 1) for (let i = 0; i < 4; i++) r.engine.play('step_quay', undefined, -10, 1, undefined, t + 0.02 + i * 0.27);
      r.mix(me.e > 22 ? 'street' : 'calm', t);
    }) });
  }
  {
    // The wireless at the inn's window: up the street, past it, and on round the corner of the house.
    const secs = 18;
    const r = await rig(secs, how);
    const set = { e: 0, n: 0, h: 4 };
    r.engine.barriers.top = (e, n) => (e > 1 && e < 14 && n > -10 && n < 9 ? 11 : 2.3);
    playMusic(r, 'radio_beat', 0, secs, r.engine.stand('wireless', set, r.music, { falls: false }), RADIO_DB - toDb(MUSIC_BUS_SHARE), 6, undefined, true);
    parts.push({ name: 'past the wireless at the inn, and round the corner', t: await run(r, secs, (t) => {
      const me = t < 12 ? { e: -4, n: -18 + 2.5 * t, h: 3.6 } : { e: -4 + 2.5 * (t - 12), n: 12, h: 3.6 };
      const was = r.engine.ear.yaw;
      r.engine.ear = { at: me, yaw: t ? was + ((t < 12 ? 0 : Math.PI / 2) - was) * 0.15 : 0, pitch: 0 };
      bedsOf(r.engine, me, { ...quay, people: 10, waterNear: 0, quay: 0 });
      r.engine.setRoom('street');
      if (Math.floor(t * 10) % 26 < 1) for (let i = 0; i < 4; i++) r.engine.play('step_quay', undefined, -10, 1, undefined, t + 0.02 + i * 0.27);
      r.mix('street', t);
    }) });
  }
  {
    // File 2's band on the lawn, from the air: over it and away.
    const secs = 16;
    const r = await rig(secs, how);
    playMusic(r, 'm2', 0, secs, r.engine.stand('parade', { e: 0, n: 0, h: 5 }, r.music, { falls: false }), PARADE_DB - toDb(MUSIC_BUS_SHARE), 4);
    parts.push({ name: 'over the parade’s band and away', t: await run(r, secs, (t) => {
      const me = { e: 5, n: -55 + 8 * t, h: 17 };
      r.engine.ear = { at: me, yaw: 0, pitch: 0 };
      bedsOf(r.engine, me, { ...STILL, airborne: true, airSpeed: 9, height: 14, clear: 14, people: 40, windKn: 6 });
      r.engine.setRoom('open');
      r.mix('calm', t);
    }) });
  }
  {
    // The long call between the castles.
    const secs = 13;
    const r = await rig(secs, how);
    const me = { e: 0, n: 0, h: 12 };
    r.engine.faces = [{ at: { e: -150, n: 34, h: 17 }, d: 154, good: 0.6 }, { at: { e: 330, n: -117, h: 17 }, d: 350, good: 0.8 }];
    parts.push({ name: 'the long call between the castles', t: await run(r, secs, (t) => {
      r.engine.ear = { at: me, yaw: 0, pitch: 0 };
      bedsOf(r.engine, me, { ...STILL, airborne: true, airSpeed: 9, height: 12, clear: 12, waterNear: 1, windKn: 5 });
      r.engine.setRoom('water');
      if (Math.abs(t - 2) < 0.01 || Math.abs(t - 8) < 0.01) r.engine.play('long_call', undefined, 0);
    }) });
  }
  {
    // Into the train shed and out.
    const secs = 18;
    const r = await rig(secs, how);
    parts.push({ name: 'into the train shed and out', t: await run(r, secs, (t) => {
      const me = { e: 0, n: -30 + (60 * t) / secs, h: 5 };
      const inside = Math.abs(me.n) < 16;
      r.engine.ear = { at: me, yaw: 0, pitch: 0 };
      r.engine.setBeds([{ name: 'src_diesel', key: 'dmu', gain: 0.8, tone: 0.2, at: { e: 5, n: 4, h: 5 } }, ...bedsFor({ ...STILL, people: 6, built: 0.2, height: 2 }).map((b) => ({ name: b.name, key: b.name, gain: b.gain, tone: b.tone }))]);
      r.engine.setAir(inside ? 7000 : 16000, t);
      r.engine.setRoom(inside ? 'shed' : 'open');
      if (Math.floor(t * 10) % 14 < 1) for (let i = 0; i < 3; i++) r.engine.play('step_quay', undefined, -6, 1, undefined, t + 0.02 + i * 0.3);
      for (const at of [2, 9, 16]) if (Math.abs(t - at) < 0.01) r.engine.play('squawk', undefined, -3);
      if (Math.abs(t - 11) < 0.01) r.engine.play('whistle', { e: -3, n: 12, h: 6 }, 0);
    }) });
  }
  {
    // A loud pass over the quay, and the ear coming back.
    const secs = 22;
    const r = await rig(secs, how);
    const me = { e: 0, n: 0, h: 6 };
    await bringTrack('m1', 0, secs);
    playMusic(r, 'm1', 0, secs, r.music);
    parts.push({ name: 'three jets over the quay, and the ear coming back', t: await run(r, secs, (t) => {
      const n = 900 - 110 * t;
      r.engine.ear = { at: me, yaw: Math.PI / 2, pitch: 0 };
      bedsOf(r.engine, me, { ...quay, people: 40 });
      r.engine.setRoom('quay');
      r.engine.setAircraft(n > -900 ? [jet('a', 10, n), jet('b', -20, n + 45), jet('c', 40, n + 45)] : [], 1, 2, t);
      r.mix(Math.abs(n) < 500 ? 'pass' : n > 0 ? 'warning' : 'calm', t);
    }) });
  }
  const gap = Math.round(0.7 * RATE);
  const n = parts.reduce((x, p) => x + p.t.L.length + gap, 0);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let at = 0;
  const table = parts.map(({ name, t }) => {
    const fade = Math.round(0.4 * RATE);
    for (let i = 0; i < t.L.length; i++) {
      const g = Math.min(1, i / fade, (t.L.length - i) / fade);
      L[at + i] = t.L[i]! * g;
      R[at + i] = t.R[i]! * g;
    }
    const row = { name, at: at / RATE, lufs: integrated([t.L, t.R], RATE), peak: truePeak([t.L, t.R]), corr: correlation(t.L, t.R) };
    at += t.L.length + gap;
    return row;
  });
  return { pcm: pcm(L, R), rate: RATE, parts: table };
}

/** (mixdown) Ten minutes of play as busy as the audit's log had it, from place to place: what is alive each minute, and the most there ever was. */
export async function tenMinutes(minutes = 10): Promise<{ minute: number; alive: number; voices: number; beds: number; peak: number }[]> {
  const secs = minutes * 60 + 20;
  const r = await rig(secs);
  const e = r.engine;
  const rand = seeded(3);
  const names = ['calm', 'street', 'afloat', 'carrying', 'watched2', 'warning'];
  const rows: { minute: number; alive: number; voices: number; beds: number; peak: number }[] = [];
  let voices = 0;
  let beds = 0;
  await run(r, secs, (t) => {
    const play = t < minutes * 60;
    const sc = STAGE_SCENES[names[Math.floor(t / 25) % names.length]!]!;
    e.ear = { at: sc.me, yaw: sc.yaw + t / 7, pitch: 0 };
    if (play) {
      e.setRoom(roomOf(sc.state!, {}, e.roomNow));
      e.setBeds(bedsFor(sc.state!).map((b) => ({ name: b.name, key: b.key ?? b.name, gain: b.gain, tone: b.tone, at: b.at })));
      r.mix(sc.mix[0]![1], t);
      if (rand() < 0.6) e.play('flap', undefined, -10);
      if (rand() < 0.04) e.play('boot', { e: 9 * rand(), n: 9 * rand(), h: 4 });
      if (rand() < 0.01) e.play(['objective', 'tag', 'deliver', 'squawk', 'long_call', 'land', 'whistle', 'oi'][Math.floor(rand() * 8)]!, undefined, 0);
    } else e.stopAll();
    voices = Math.max(voices, e.voicesNow);
    beds = Math.max(beds, e.bedCount);
    if (Math.abs(t % 60) < 0.05 || t > secs - 0.2) rows.push({ minute: Math.round(t / 6) / 10, alive: e.alive, voices, beds, peak: e.peakAlive });
  });
  return rows;
}

/** (earshot) A rig on a walk's ground, and what sets it to a moment of the walk. */
async function onTheWalk(w: PlaceWalk, secs: number, how?: Listening): Promise<{ r: Rig; at: (i: number, beds?: boolean) => void }> {
  const r = await rig(secs, how);
  const { e0, n0, w: wide, h, v, cell = 1 } = w.top;
  r.engine.barriers.top = (e, n) => v[Math.max(0, Math.min(h - 1, Math.floor((n - n0) / cell))) * wide + Math.max(0, Math.min(wide - 1, Math.floor((e - e0) / cell)))]!;
  return {
    r,
    at: (i, beds = true) => {
      const f = w.frames[Math.max(0, Math.min(w.frames.length - 1, i))]!;
      const t = r.ctx.currentTime;
      r.engine.ear = { at: f.me, yaw: f.yaw, pitch: 0 };
      r.engine.setRoom(f.room);
      if (!beds) return;
      r.engine.setAir(f.air, t);
      r.engine.setBeds(f.beds.map((b) => ({ ...b, key: b.key ?? b.name })));
    },
  };
}

/** (earshot) The walk past the places' own sounds, as the game's engine has it, the cabin's wireless at its place. No score: a file has it, and the owner is to hear the places. */
export async function placeWalk(w: PlaceWalk, how?: Listening): Promise<{ pcm: string; rate: number; lufs: number; loudest: number; peak: number }> {
  await bringPacks();
  const { r, at } = await onTheWalk(w, w.secs, how);
  const near = (me: V3) => 1 - Math.min(1, Math.max(0, (Math.hypot(CABIN.e - me.e, CABIN.n - me.n, CABIN.h - me.h) - WIRELESS_NEAR) / (WIRELESS_EARSHOT - WIRELESS_NEAR)));
  r.engine.ear = { at: w.frames[0]!.me, yaw: w.frames[0]!.yaw, pitch: 0 };
  const g = r.ctx.createGain();
  g.gain.value = 0;
  g.connect(r.engine.stand('wireless', CABIN, r.music, { falls: false }));
  playMusic(r, 'radio_beat', 0, w.secs, g, RADIO_DB - 20 * Math.log10(MUSIC_BUS_SHARE), 0, undefined, true);
  let next = 0;
  const t = await run(r, w.secs, (now) => {
    const i = Math.round(now / 0.1);
    at(i);
    g.gain.setTargetAtTime(near(w.frames[Math.min(i, w.frames.length - 1)]!.me), now, 0.1);
    for (; next < w.shots.length && w.shots[next]!.t <= now + 1e-6; next++) {
      const s = w.shots[next]!;
      r.engine.play(s.name, s.at, s.gain, s.rate, undefined, 0, s.teller);
    }
  });
  return { pcm: pcm(t.L, t.R), rate: RATE, lufs: integrated([t.L, t.R], RATE), loudest: momentaryMax([t.L, t.R], RATE), peak: truePeak([t.L, t.R]) };
}

/**
 * (earshot) What sounds at each place of the walk until the next, and how far each stands over the bed there: the bed
 * alone for ten seconds where the gull is as the sound comes, and the sound alone, both as the engine has them. `over`:
 * the sound's loudest 400 ms over the bed's loudness (LU); `band`: the third of an octave it stands furthest out in, over
 * the bed's average there (dB), which is how it is heard: a click is a fortieth of a second. `phone`: on a telephone's loudspeaker.
 */
export async function placeTable(w: PlaceWalk, how?: Listening, phone = false): Promise<{ place: string; sound: string; times: number; d: number; bed: number; over: number; band: number }[]> {
  const out: { place: string; sound: string; times: number; d: number; bed: number; over: number; band: number }[] = [];
  const as = (t: Take) => (phone ? telephone(t) : t);
  for (const [k, p] of w.places.entries()) {
    const until = w.places[k + 1]?.t ?? w.secs;
    const here = w.shots.filter((s) => s.teller && s.t >= p.t && s.t < until);
    for (const name of new Set(here.map((s) => s.name))) {
      const all = here.filter((s) => s.name === name);
      const far = (s: (typeof all)[number]) => {
        const me = w.frames[Math.round(s.t / 0.1)]!.me;
        return Math.hypot(s.at.e - me.e, s.at.n - me.n, s.at.h - me.h);
      };
      const best = all.reduce((a, b) => (b.gain - 0.15 * far(b) > a.gain - 0.15 * far(a) ? b : a));
      const i = Math.round(best.t / 0.1);
      const bed = await onTheWalk(w, 10, how);
      const b = as(await run(bed.r, 10, () => bed.at(i)));
      const one = await onTheWalk(w, 4, how);
      const s = as(await run(one.r, 4, (t) => {
        one.at(i, false);
        if (Math.abs(t - 0.5) < 0.05) one.r.engine.play(name, best.at, best.gain, best.rate, undefined, 0, true);
      }));
      const half = 2 * RATE;
      const loud = integrated([b.L.subarray(half), b.R.subarray(half)], RATE);
      const under = new Array<number>(20).fill(0);
      for (let j = 0; j < 20; j++) bandsOf(b.L, b.R, half + j * 16384).forEach((x, q) => (under[q]! += x / 20));
      let band = -99;
      for (let i0 = Math.round(0.4 * RATE); i0 < 1.6 * RATE; i0 += 4410) {
        const a = bandsOf(s.L, s.R, i0);
        const tot = a.reduce((x, y) => x + y, 0);
        a.forEach((x, q) => (band = x > 0.02 * tot ? Math.max(band, 10 * Math.log10(x / (under[q]! + 1e-12))) : band));
      }
      out.push({ place: p.name, sound: name, times: all.length, d: far(best), bed: loud, over: momentaryMax([s.L, s.R], RATE) - loud, band });
    }
  }
  return out;
}

/** (earshot) One sound of a place alone: three of its takes, a few metres off, for an ear. */
export async function placeAlone(name: string, gainDb = 0, secs = 12, d = 5): Promise<{ pcm: string; rate: number; loudest: number; peak: number }> {
  const r = await rig(secs, 'speakers');
  let n = 0;
  const t = await run(r, secs, (now) => {
    r.engine.ear = { at: { e: 0, n: 0, h: 4 }, yaw: 0, pitch: 0 };
    r.engine.setRoom('quay');
    if (now >= 0.3 + (n * (secs - 1)) / 3) {
      r.engine.play(name, { e: 0.2 * d * (n - 1), n: d, h: 4 }, gainDb, 1, undefined, 0, true);
      n++;
    }
  });
  return { pcm: pcm(t.L, t.R), rate: RATE, loudest: momentaryMax([t.L, t.R], RATE), peak: truePeak([t.L, t.R]) };
}

/** (earshot) How far the places' own sounds step back under a cue that matters, and how soon: the level of their share of the world's bus (dB), by twentieths of a second from the cue. */
export async function stepsBack(cue = 'tell'): Promise<{ t: number; db: number }[]> {
  const out: { t: number; db: number }[] = [];
  const r = await rig(8, 'speakers');
  const aside = (r.engine as unknown as { aside: GainNode }).aside.gain;
  const tick = r.tick;
  r.tick = (t) => {
    tick(t);
    if (t >= 1.95) out.push({ t: t - 2, db: toDb(aside.value) });
  };
  await run(r, 8, (t) => {
    r.engine.ear = { at: { e: 0, n: 0, h: 4 }, yaw: 0, pitch: 0 };
    if (Math.abs(t - 2) < 0.05) r.engine.play(cue, { e: 0, n: 9, h: 4 }, -8);
  });
  return out;
}

/** (mixdown) Some scenes one after another, for an ear (tools/measure-stage.cjs wav). */
export async function scenesInARow(names: string[], how?: Listening): Promise<{ pcm: string; rate: number; parts: { name: string; at: number }[] }> {
  const gap = Math.round(0.8 * RATE);
  const takes: Take[] = [];
  for (const n of names) takes.push(await renderScene(STAGE_SCENES[n]!, { how }));
  const n = takes.reduce((x, t) => x + t.L.length + gap, 0);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let at = 0;
  const parts = takes.map((t, k) => {
    const fade = Math.round(0.3 * RATE);
    for (let i = 0; i < t.L.length; i++) {
      const g = Math.min(1, i / fade, (t.L.length - i) / fade);
      L[at + i] = t.L[i]! * g;
      R[at + i] = t.R[i]! * g;
    }
    const row = { name: names[k]!, at: at / RATE };
    at += t.L.length + gap;
    return row;
  });
  return { pcm: pcm(L, R), rate: RATE, parts };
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
