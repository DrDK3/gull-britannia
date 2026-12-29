/**
 * Every sound measured: each effect's takes as baked (peak, RMS and loudness, how long it sounds), each bed played by
 * the effects engine for six seconds offline (OfflineAudioContext), the music, and the worst the game can do at once
 * through the real master chain. Used by the sound board's "Measure" button and by tools/measure-sound.cjs. A row
 * fails on clipping (peak above −1 dBFS), on silence, or on a one-shot that sounds longer than its stated length.
 */
import { Jets, type JetFrom } from '../../game/jets';
import { bedsFor, type SceneState } from '../../game/soundscape';
import { LOOPS, RECIPES } from './recipes';
import { EVENING, PLACE_WISH, SUITE_OF, TRACKS } from './score';
import { cueByName } from './music/catalogue';
import { NoteCache, renderCue } from './music/mix';
import { recorded } from './music/offline'; // handoff: (overture) the score is recorded; only the scene's bands are cues
import { FOLK_DB, FOLK_KNEE, kneeCurve, PARADE_DB, SCORE_TRIM_DB, STING_CLIPS } from './music/player';
import { Synth, masterChain, seeded } from './synth';
import { bakeAll } from './fx/bake';
import { Engine } from './fx/engine';
import { FX } from './fx/index';
import { integrated, momentaryMax, truePeak } from './fx/loudness'; // handoff: (overture)
import { FxStore } from './fx/store';

export interface Measured {
  kind: 'one-shot' | 'bed' | 'music' | 'mix' | 'heard';
  name: string;
  peakDb: number;
  rmsDb: number;
  /** Integrated loudness (LUFS, BS.1770), where it is long enough to have one. */
  lufs?: number;
  /** Seconds it sounds (above −60 dBFS); for a one-shot, also its stated length. */
  dur: number;
  len?: number;
  fail?: string;
}

const RATE = 44100;
/** The default volumes (settings.ts). */
const DEFAULT_MASTER = 0.8;
const DEFAULT_EFFECTS = 0.9;
const DEFAULT_MUSIC = 0.6;
const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -200);

function stats(chans: Float32Array[], sr: number): { peak: number; rms: number; last: number } {
  let peak = 0;
  let sum = 0;
  let n = 0;
  let last = 0;
  for (const d of chans) {
    for (let i = 0; i < d.length; i++) {
      const a = Math.abs(d[i]!);
      if (a > peak) peak = a;
      if (a > 0.001) last = Math.max(last, i);
      sum += a * a;
      n++;
    }
  }
  // RMS over what sounds (to the last audible sample), not the silence after.
  const span = Math.min(n, Math.max(1, (last + 1) * chans.length));
  return { peak, rms: Math.sqrt(sum / span), last: last / sr };
}

function rowOf(kind: Measured['kind'], name: string, chans: Float32Array[], sr: number, len?: number): Measured {
  const s = stats(chans, sr);
  const lufs = chans[0]!.length / sr >= 0.4 ? integrated(chans, sr) : undefined;
  const m: Measured = { kind, name, peakDb: db(s.peak), rmsDb: db(s.rms), lufs: lufs !== undefined && Number.isFinite(lufs) ? lufs : undefined, dur: s.last, len };
  if (m.peakDb > -1) m.fail = 'clips';
  else if (m.peakDb < -60) m.fail = 'silent';
  else if (len !== undefined && s.last > len + 0.05) m.fail = `longer than ${len} s`;
  return m;
}

const chansOf = (b: AudioBuffer) => Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c));

/** One one-shot at its own level (0 dB): its loudest take, or its synthesised self (the stings, the band). */
async function oneShot(name: string): Promise<Measured> {
  const r = RECIPES[name]!;
  const def = FX[name];
  if (def) {
    const rows = bakeAll(name, def).map((t) => rowOf('one-shot', name, t.chans, t.sr, r.len));
    return rows.find((x) => x.fail) ?? rows.reduce((a, b) => (b.peakDb > a.peakDb ? b : a));
  }
  const ctx = new OfflineAudioContext(1, Math.ceil((r.len + 0.5) * RATE), RATE);
  const synth = new Synth(ctx, seeded(1));
  synth.play(r, ctx.destination, 0);
  const b = await ctx.startRendering();
  return rowOf('one-shot', name, chansOf(b), RATE, r.len);
}

/** An engine on an offline context, its store baking as it is asked, heard as the game hears it at the default volumes. */
function offline(secs: number): { ctx: OfflineAudioContext; engine: Engine; out: AudioNode } {
  const ctx = new OfflineAudioContext(2, Math.ceil(secs * RATE), RATE);
  const store = new FxStore(ctx, 'sync');
  const out = ctx.createGain();
  out.gain.value = DEFAULT_MASTER * DEFAULT_EFFECTS;
  out.connect(masterChain(ctx));
  const engine = new Engine(ctx, store, out, new Synth(ctx, seeded(2)), 7);
  return { ctx, engine, out };
}

/**
 * A bed at full level and a middling tone, its scattered one-shots placed as they come, through the master chain: for
 * six seconds, or (habitat) for as long as it takes to hear it. A bed of one creature that calls in spells (an owl)
 * may well be between them for six seconds; one that is silent for the longest of `HEAR_S` is broken, and fails.
 */
const HEAR_S = [6, 45, 240];

async function bed(name: string): Promise<Measured> {
  let row: Measured | undefined;
  for (const secs of HEAR_S) {
    row = await bedFor(name, secs);
    if (row.fail !== 'silent') break;
  }
  return row!;
}

async function bedFor(name: string, secs: number): Promise<Measured> {
  const { ctx, engine } = offline(secs);
  engine.setBeds([{ name, key: name, gain: 1, tone: 0.5 }]);
  for (let t = 0; t < secs - 1; t += 0.1) engine.tick(t);
  const b = await ctx.startRendering();
  // Skip the first half second (the level's rise).
  return rowOf('bed', name, chansOf(b).map((c) => c.subarray(Math.round(0.5 * RATE))), RATE);
}

/**
 * handoff: (overture) The music as it is heard, at the default volumes through the master chain: sixteen seconds and more of
 * a recorded track with the ladder's rungs over it, or eight bars of a band in the scene (File 2's, the bandstand's).
 */
async function scoreBuffer(ctx: BaseAudioContext, name: string, rung: number, secs = 40): Promise<AudioBuffer> {
  const cue = TRACKS[name]?.cue;
  const st = cue ? renderCue(cueByName(cue)!, new NoteCache(ctx.sampleRate), { count: 8 }) : await recorded(name, rung, secs, ctx.sampleRate);
  if (!st) throw new Error(`the music for ${name} did not come`);
  const g = Math.pow(10, (cue === 'folk' ? FOLK_DB : cue ? PARADE_DB : SCORE_TRIM_DB) / 20);
  const buf = ctx.createBuffer(2, st.left.length, ctx.sampleRate);
  buf.copyToChannel(Float32Array.from(st.left, (x) => x * g), 0);
  buf.copyToChannel(Float32Array.from(st.right, (x) => x * g), 1);
  return buf;
}

async function music(name: string, tension: number, label = tension ? `${name} (tension ${tension})` : name, secs?: number): Promise<Measured> {
  const probe = new OfflineAudioContext(2, RATE, RATE);
  const buf = await scoreBuffer(probe, name, tension, secs);
  const ctx = new OfflineAudioContext(2, buf.length + RATE, RATE);
  const vol = ctx.createGain();
  vol.gain.value = DEFAULT_MUSIC * DEFAULT_MASTER;
  vol.connect(masterChain(ctx));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(vol);
  src.start(0.05);
  const out = chansOf(await ctx.startRendering());
  const row = rowOf('music', label, out, RATE);
  // handoff: (overture) the true peak, and a sting by its loudest 400 ms.
  row.peakDb = truePeak(out);
  if (name.startsWith('clip:stings/')) row.lufs = momentaryMax(out, RATE);
  return row;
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
  musicBus.connect(headroom);
  const store = new FxStore(ctx, 'sync');
  const fx = ctx.createGain();
  fx.gain.value = DEFAULT_EFFECTS;
  fx.connect(headroom);
  const engine = new Engine(ctx, store, fx, synth, 9);
  const scene: SceneState = { file: 'm6', airborne: true, airSpeed: 24, diving: true, height: 6, windKn: 34, waterNear: 0.8, indoors: 'no', mist: 0, dark: 1, alert: 3, walkers: 3, over: false, sources: [] };
  const at = { e: 0, n: 0, h: 0 };
  scene.sources = ['submarine', 'launch', 'searchlight', 'boom', 'dmu'].map((kind) => ({ kind, id: kind, pos: at, speed: 1, visible: true, data: { on: true, under_way: true } }));
  engine.setBeds(bedsFor(scene).map((b) => ({ name: b.name, key: b.key ?? b.name, gain: b.gain, tone: b.tone ?? 0.5, at: b.at })));
  const src = ctx.createBufferSource();
  src.buffer = await scoreBuffer(ctx, 'm6', 3, secs);
  src.connect(musicBus);
  src.start(0);
  // The loudest calls the game makes, all at once, at their call sites' gains.
  for (const [name, g] of [['rung_up_3', -4], ['alert', -4], ['splat', 2], ['squawk', -2], ['hatch', 0], ['train_horn', 0], ['whistle', 2], ['bonk', 2]] as const) engine.play(name, undefined, g, 1, undefined, 1);
  for (let t = 0; t < secs; t += 0.1) engine.tick(t);
  const nodes = synth.peakAlive + engine.peakAlive;
  return { row: rowOf('mix', 'worst case (File 6, gale, full tension, 8 at once)', chansOf(await ctx.startRendering()), RATE), nodes };
}

/**
 * (the lead, O-82; owner, 22 Dec 2026: "Jet noise needs to be louder. The music from the bandstand is not loud enough
 * when you are next to it.") Things as a player hears them: an effect called at `gainDb` through the engine (its bus,
 * its trim and its compressor) and the master chain at the default volumes. A take's own level says little of this:
 * the pass was 11 dB quieter in its take than it was asked to be, and nothing here showed it.
 */
async function heardShot(name: string, gainDb: number, label: string): Promise<Measured> {
  const secs = RECIPES[name]!.len + 1;
  const { ctx, engine } = offline(secs);
  engine.play(name, undefined, gainDb, 1, undefined, 0.1);
  for (let t = 0; t < secs; t += 0.1) engine.tick(t);
  return rowOf('heard', label, chansOf(await ctx.startRendering()), RATE);
}

/**
 * (jets5) A low pass as heard from the Embankment's rail at the default volumes: the game's own flight, each aircraft
 * by the engine's own rule (fx/jets.ts), laid out over the whole pass. The loudness is of the four seconds about the
 * first aircraft's nearest, as the pass's own recording was once measured.
 */
async function heardPass(shape: string, from: JetFrom, label: string): Promise<Measured> {
  const secs = 40;
  const { ctx, engine } = offline(secs);
  const jets = new Jets();
  jets.reset('free', 11);
  const flight = jets.begin({ t: 0, emit: () => undefined }, { shape, from });
  const me = { e: -262, n: 420, h: 5.5 };
  engine.listener = me;
  engine.listenerYaw = Math.PI / 2;
  let near = Infinity;
  let at = 0;
  for (let k = 1; k < secs * 60; k++) {
    for (const m of jets.movers) Object.assign(m.prev, m.pose);
    jets.step(1 / 60, { t: k / 60, waterLevel: 2, emit: () => undefined });
    const list = flight.aircraft.filter((a) => !a.gone && a.mover.active).map((a) => ({ key: a.mover.id, at: a.mover.pose, vel: a.mover.vel, type: a.type.id }));
    engine.setAircraft(list, 1, 2, k / 60);
    const lead = list[0];
    const d = lead ? Math.hypot(lead.at.e - me.e, lead.at.n - me.n) : Infinity;
    if (d < near) [near, at] = [d, k / 60];
  }
  const all = chansOf(await ctx.startRendering());
  const row = rowOf('heard', label, all.map((c) => c.subarray(Math.round((at - 2) * RATE), Math.round((at + 2) * RATE))), RATE);
  row.dur = stats(all, RATE).last;
  return row;
}

/**
 * (the lead, O-82) The folk ensemble as it is heard beside the bandstand: its third time round, through its knee and
 * at its level (music/player.ts scheduleFolk), the music's bus and the master chain, at the default volumes or with
 * every volume at full.
 */
async function heardBand(full: boolean): Promise<Measured> {
  const cue = cueByName('folk')!;
  const st = renderCue(cue, new NoteCache(RATE), { from: 16, count: 8 });
  const ctx = new OfflineAudioContext(2, st.left.length + RATE, RATE);
  const buf = ctx.createBuffer(2, st.left.length, RATE);
  buf.copyToChannel(Float32Array.from(st.left), 0);
  buf.copyToChannel(Float32Array.from(st.right), 1);
  const knee = ctx.createWaveShaper();
  knee.curve = kneeCurve(FOLK_KNEE);
  knee.oversample = '2x';
  const level = ctx.createGain();
  // The stream's own gain, the music's bus and the master's volume (audio.ts applyVolumes).
  level.gain.value = Math.pow(10, FOLK_DB / 20) * (full ? 1 : DEFAULT_MUSIC * DEFAULT_MASTER);
  knee.connect(level);
  level.connect(masterChain(ctx));
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(knee);
  src.start(0.05);
  return rowOf('heard', `the band beside the bandstand (${full ? 'every volume at full' : 'default volumes'})`, chansOf(await ctx.startRendering()), RATE);
}

/** Measure everything. */
export async function measureAll(): Promise<{ rows: Measured[]; mixNodes: number }> {
  const rows: Measured[] = [];
  for (const n of Object.keys(RECIPES)) rows.push(await oneShot(n));
  for (const n of Object.keys(LOOPS)) rows.push(await bed(n));
  for (const n of Object.keys(TRACKS)) rows.push(await music(n, 0));
  for (const n of ['m1', 'm4']) for (const rung of [1, 2, 3]) rows.push(await music(n, rung));
  // A file's opening whole, its own section, and that with all three rungs; the places; the evening.
  for (const f of [...Object.keys(SUITE_OF).filter((id) => id !== 'free'), 'free']) {
    rows.push(await music(`clip:${f}/open`, 0, `${f}, its opening`, 40));
    if (f !== 'free') for (const rung of [0, 3]) rows.push(await music(`clip:${f}/own`, rung, `${f}, its own section${rung ? ' (tension 3)' : ''}`));
  }
  for (const [place, w] of Object.entries(PLACE_WISH)) if (!place.endsWith(':late')) rows.push(await music(`clip:${w}`, 0, `free flight, ${w}`));
  rows.push(await music(`clip:${EVENING.piece}/${EVENING.clip}`, 0, 'free flight, the evening', 48));
  for (const [n, s] of [['title', 100], ['briefing', 84], ['epilogue', 76], ['credits', 202]] as const) rows.push(await music(n, 0, `${n}, the whole round`, s));
  for (const c of STING_CLIPS) rows.push(await music(`clip:stings/${c}`, 0, `sting ${c} (its loudest 400 ms)`, 6));
  const m = await mix();
  rows.push(m.row);
  // (the lead, O-82) As heard: whole passes of the jets, a helicopter for scale, the band.
  for (const [shape, from, what] of [['singleton', 'river', 'one jet'], ['vic', 'river', 'three jets'], ['vic of five', 'river', 'five jets'], ['vic of five', 'sea', 'five jets from the sea']] as const) rows.push(await heardPass(shape, from, `${what} passing the Embankment (default volumes)`));
  rows.push(await heardShot('prop_wash', 0, 'the courier seaplane’s wash (default volumes)')); // handoff: (floats)
  rows.push(await heardShot('heli_wash', 0, 'a helicopter’s wash, for scale (default volumes)'));
  rows.push(await heardBand(false));
  rows.push(await heardBand(true));
  return { rows, mixNodes: m.nodes };
}
