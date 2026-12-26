/**
 * The effects engine (Web Audio): plays baked takes and textures from the store through the mix of mix.ts.
 *
 *   take ─ low-pass (distance, brightness) ─ gain ─ pan ─┬─ bus (gull · near · world · people · mission)
 *                                                        └─ send ─ hall (two convolvers, crossfaded by room)
 *   world, people ─ duck (under mission cues) ─ air (mist, a hull) ─┐
 *   gull, near, mission, hall ─────────────────────────────────────┴─ glue (a gentle compressor) ─ out
 *
 * A bed is its textures looping from a random point, each through a filter and a gain that follow its tone (and an
 * engine's rate that follows its speed), the whole under one level, distance's low-pass and pan, with one-shots
 * scattered through it. A placed bed's pitch follows how fast its distance changes (Doppler). Works on any
 * BaseAudioContext: the game's, and an OfflineAudioContext for measurement (measure.ts).
 */
import type { V3 } from '../../../game/world';
import { LOOPS, RECIPES } from '../recipes';
import type { LoopHandle, Synth } from '../synth';
import { BED_DEFS, texturesOf, type BedDef, type BedEvent, type BedLayer } from './beds';
import type { Room } from './hall';
import { FX } from './index';
import { JET_LAYERS, JET_TEX, crowdGain, hearJet, type AirborneJet, type JetHeard, type JetLayer } from './jets';
import { BUS_DB, DUCK_DB, DUCK_S, FX_TRIM_DB, airAt, bandDuck, busOf, doppler, fallOff, panAt, sendAt, type Bus } from './mix';
import { rng, type Rng } from './rng';
import type { FxStore } from './store';
import { CALL_OF, type Callers } from '../callers';
import { TakeBag, firstGap, gapOf, heardAt, spellFrom, strew, type Spell } from './strew';

/** One-shots sounding at once, at most. */
export const VOICE_CAP = 24;
/** Beds at once, at most (the loudest win). */
export const BED_CAP = 12;
/** A sound asked for before it is baked waits this long (s) for it, then is dropped. */
const PEND_S = 0.3;

const dB = (g: number) => Math.pow(10, g / 20);

export interface BedWant {
  name: string;
  key: string;
  gain: number;
  tone?: number;
  at?: V3;
}

interface Voice {
  nodes: AudioNode[];
  out: GainNode;
  end: number;
  gain: number;
}

interface Layer {
  L: BedLayer;
  src: AudioBufferSourceNode;
  g: GainNode;
  f?: BiquadFilterNode;
}

interface PlayingBed {
  name: string;
  def?: BedDef;
  level: GainNode;
  lp: BiquadFilterNode;
  pan?: StereoPannerNode;
  send: GainNode;
  layers: Layer[];
  nodes: AudioNode[];
  /** When each scattered one-shot is next due. */
  next: number[];
  /** (the lead, O-80) Each scattered sound's spell: calling or quiet, until when, and from where (strew.ts). */
  spell: Spell[];
  gain: number;
  panNow: number;
  lpNow: number;
  tone: number;
  /** Doppler: the last distance, when, and the smoothed rate of change. */
  d?: number;
  t?: number;
  vr: number;
  rate: number;
  /** Played by the old synthesiser until its textures are baked. */
  old?: LoopHandle;
}

/** (jets5) An aircraft of a low pass: its three loops, the echo off the water, the air's low-pass, its place and its way to the hall. */
interface FlyingJet {
  layer: Record<JetLayer, { src: AudioBufferSourceNode; g: GainNode }>;
  lag: DelayNode;
  echo: GainNode;
  lp: BiquadFilterNode;
  pan: StereoPannerNode;
  out: GainNode;
  send: GainNode;
  nodes: AudioNode[];
  /** A little off the note of its type, so that two of a kind beat against each other. */
  tune: number;
  /** Its last level (setAircraft's outer gain). */
  level: number;
}

/** (jets5) How often an aircraft's path is laid ahead (s), how fast it is followed, and the furthest ahead (a page that draws a frame a second). */
const JET_STEP_S = 0.04;
const JET_FOLLOW_S = 0.03;
const JET_AHEAD_S = 1.2;

interface Pending {
  name: string;
  at?: V3;
  gainDb: number;
  rate: number;
  until: number;
}

export class Engine {
  readonly buses = {} as Record<Bus, GainNode>;
  private readonly duck: GainNode;
  /** (the lead, O-82) The world and the people behind a band that is playing (mix.ts bandDuck). */
  private readonly behindBand: GainNode;
  private behind = 1;
  readonly air: BiquadFilterNode;
  readonly input: GainNode;
  private readonly glue: DynamicsCompressorNode;
  private readonly revIn: GainNode;
  private readonly conv: [ConvolverNode, ConvolverNode];
  private readonly convGain: [GainNode, GainNode];
  private convOn = 0;
  private room?: Room;
  private roomWanted: Room = 'open';
  private voices: Voice[] = [];
  private beds = new Map<string, PlayingBed>();
  private pending: Pending[] = [];
  private readonly jets = new Map<string, FlyingJet>();
  private jetsAt = -Infinity;
  private readonly bag = new TakeBag();
  private readonly r: Rng;
  /** Nodes made for voices and beds and not yet taken apart, and the most at once. */
  alive = 0;
  peakAlive = 0;
  listener: V3 = { e: 0, n: 0, h: 0 };
  listenerYaw = 0;
  /** Called when a sound is heard (for captions). */
  onPlayed?: (name: string) => void;

  constructor(
    readonly ctx: BaseAudioContext,
    readonly store: FxStore,
    out: AudioNode,
    readonly synth?: Synth,
    seed = 1,
  ) {
    this.r = rng(seed);
    this.input = ctx.createGain();
    this.input.gain.value = dB(FX_TRIM_DB);
    this.glue = ctx.createDynamicsCompressor();
    this.glue.threshold.value = -20;
    this.glue.knee.value = 10;
    this.glue.ratio.value = 2;
    this.glue.attack.value = 0.02;
    this.glue.release.value = 0.25;
    this.input.connect(this.glue).connect(out);
    this.air = ctx.createBiquadFilter();
    this.air.type = 'lowpass';
    this.air.frequency.value = 16000;
    this.air.Q.value = 0.5;
    this.air.connect(this.input);
    this.behindBand = ctx.createGain();
    this.behindBand.connect(this.air);
    this.duck = ctx.createGain();
    this.duck.connect(this.behindBand);
    for (const b of ['gull', 'near', 'world', 'people', 'mission'] as Bus[]) {
      const g = ctx.createGain();
      g.gain.value = dB(BUS_DB[b]);
      g.connect(b === 'world' || b === 'people' ? this.duck : this.input);
      this.buses[b] = g;
    }
    this.revIn = ctx.createGain();
    const mk = (): [ConvolverNode, GainNode] => {
      const c = ctx.createConvolver();
      c.normalize = false;
      const g = ctx.createGain();
      g.gain.value = 0;
      this.revIn.connect(c);
      c.connect(g).connect(this.input);
      return [c, g];
    };
    const [c0, g0] = mk();
    const [c1, g1] = mk();
    this.conv = [c0, c1];
    this.convGain = [g0, g1];
    store.onReady = (kind, name) => {
      if (kind === 'hall' && name === this.roomWanted) this.setRoom(this.roomWanted);
    };
    this.setRoom('open');
  }

  private count(n: number): void {
    this.alive += n;
    this.peakAlive = Math.max(this.peakAlive, this.alive);
  }

  // ------------------------------------------------------------------ the hall

  /** The kind of place the listener is in: its hall crossfades in over most of a second. */
  setRoom(room: Room): void {
    this.roomWanted = room;
    if (room === this.room) return;
    const ir = this.store.get('hall', room)?.[0];
    if (!ir) return;
    const t = this.ctx.currentTime;
    const next = this.room === undefined ? this.convOn : 1 - this.convOn;
    this.conv[next]!.buffer = ir;
    this.convGain[next]!.gain.setTargetAtTime(1, t, 0.25);
    if (next !== this.convOn) this.convGain[this.convOn]!.gain.setTargetAtTime(0, t, 0.25);
    this.convOn = next;
    this.room = room;
  }

  /** (the lead, O-78) The hall's way in, for what is not an effect: the score's tail (audio.ts MUSIC_HALL_DB). */
  get hallIn(): AudioNode {
    return this.revIn;
  }

  get roomNow(): Room {
    return this.roomWanted;
  }

  // ------------------------------------------------------------------ one-shots

  private placeOf(at: V3): { d: number; pan: number } {
    const de = at.e - this.listener.e;
    const dn = at.n - this.listener.n;
    const d = Math.hypot(de, dn, at.h - this.listener.h);
    return { d, pan: panAt(Math.atan2(de, dn), this.listenerYaw, d) };
  }

  /** Room for one more voice of gain `g`: the quietest gives way to a louder one; otherwise the new one is dropped. */
  private voiceFree(g: number): boolean {
    const now = this.ctx.currentTime;
    this.voices = this.voices.filter((v) => v.end > now);
    if (this.voices.length < VOICE_CAP) return true;
    let q = this.voices[0]!;
    for (const v of this.voices) if (v.gain < q.gain) q = v;
    if (q.gain >= g) return false;
    q.out.gain.setTargetAtTime(0, now, 0.02);
    q.end = now;
    this.voices.splice(this.voices.indexOf(q), 1);
    return true;
  }

  /**
   * Play an effect: `at` places it (quieter, duller and wetter with distance, to the left or right); `into` plays it
   * inside a bed (its one-shots) instead of on its bus, with a pan of its own; `when` is a time on the context's clock.
   * True if it sounded (or will, once baked).
   */
  play(name: string, at?: V3, gainDb = 0, rate = 1, into?: { node: AudioNode; pan: number; level: number; lp?: number }, when = 0): boolean {
    const ctx = this.ctx;
    const r = RECIPES[name];
    const def = FX[name];
    if (!r) return false;
    let g = dB(gainDb);
    let pan = into?.pan ?? 0;
    let lp = into?.lp ?? 20000;
    let d = 0;
    if (at) {
      const p = this.placeOf(at);
      d = p.d;
      g *= fallOff(d, r.ref ?? 8);
      pan = p.pan;
      lp = airAt(d);
      if (g < 0.01) return false;
    }
    const sp = def?.spread;
    if (sp?.rate) rate *= 1 + (this.r() * 2 - 1) * sp.rate;
    if (sp?.gain) g *= dB((this.r() * 2 - 1) * sp.gain);
    if (sp?.bright) lp = Math.min(lp, 18000 * Math.pow(2, -4 * sp.bright * this.r()));
    if (!this.voiceFree(g * (into?.level ?? 1))) return false;
    const takes = def ? this.store.get('fx', name) : undefined;
    const bus = this.buses[busOf(r.group, name)];
    const dest = into?.node ?? bus;
    const t = Math.max(ctx.currentTime + 0.005, when);
    if (!takes) {
      // Not baked yet: its old self, if it has one; else it waits a moment.
      if (r.layers.length && this.synth) {
        const out = ctx.createGain();
        out.gain.value = g;
        out.connect(dest);
        const end = this.synth.play(r, out, t, rate);
        this.voices.push({ nodes: [out], out, end, gain: g });
        setTimeout(() => out.disconnect(), (end - ctx.currentTime) * 1000 + 250);
      } else if (def && !into) this.pending.push({ name, at, gainDb, rate, until: ctx.currentTime + PEND_S });
      else return false;
      this.onPlayed?.(name);
      return true;
    }
    // A take, never one of the last few.
    const buf = takes[this.bag.next(name, takes.length, this.r)]!;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const out = ctx.createGain();
    out.gain.value = g;
    const nodes: AudioNode[] = [src, out];
    let head: AudioNode = src;
    if (lp < 17000) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lp;
      f.Q.value = 0.6;
      head.connect(f);
      head = f;
      nodes.push(f);
    }
    head.connect(out);
    let tail: AudioNode = out;
    if (pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      out.connect(p);
      tail = p;
      nodes.push(p);
    }
    tail.connect(dest);
    if (!into && (at || bus === this.buses.gull)) {
      const s = ctx.createGain();
      s.gain.value = sendAt(this.roomWanted, d);
      tail.connect(s).connect(this.revIn);
      nodes.push(s);
    }
    this.count(nodes.length);
    const end = t + buf.duration / rate;
    const v: Voice = { nodes, out, end, gain: g * (into?.level ?? 1) };
    this.voices.push(v);
    src.onended = () => {
      for (const n of nodes) n.disconnect();
      this.count(-nodes.length);
    };
    src.start(t);
    if (bus === this.buses.mission && !into) this.duckFor(t);
    this.onPlayed?.(name);
    return true;
  }

  /** How present a band in the scene is (0 to 1): the world and the people step back behind it, slowly. */
  setBandPresent(present: number): void {
    // Asked every frame, and in most files the answer never changes: nothing is scheduled then.
    const g = bandDuck(present);
    if (Math.abs(g - this.behind) < 0.002) return;
    this.behind = g;
    this.behindBand.gain.setTargetAtTime(g, this.ctx.currentTime, 0.5);
  }

  private duckFor(t: number): void {
    const g = this.duck.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(dB(DUCK_DB), t, 0.03);
    g.setTargetAtTime(1, t + DUCK_S, 0.3);
  }

  // ------------------------------------------------------------------ beds

  /** (fauna2) Who is about to give a bed's calls (sound/callers.ts); unset, the beds scatter them from anywhere. */
  callers?: Callers;

  /** The beds wanted now; the loudest BED_CAP play. */
  setBeds(want: BedWant[]): void {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const list: (BedWant & { g: number; pan: number; d: number })[] = [];
    for (const b of want) {
      const r = LOOPS[b.name];
      if (!r) continue;
      let g = b.gain;
      let pan = 0;
      let d = 0;
      if (b.at) {
        const p = this.placeOf(b.at);
        d = p.d;
        g *= fallOff(d, r.ref ?? 20);
        pan = p.pan;
      }
      if (g < 0.006) continue;
      list.push({ ...b, g, pan, d });
    }
    list.sort((a, b) => b.g - a.g);
    const keep = new Set(list.slice(0, BED_CAP).map((w) => w.key));
    for (const [key, a] of this.beds) {
      if (!keep.has(key)) {
        this.stopBed(a, t);
        this.beds.delete(key);
      }
    }
    for (const w of list) {
      if (!keep.has(w.key)) continue;
      let a = this.beds.get(w.key);
      // A bed still on its old self whose textures are now baked: change over.
      if (a?.old && texturesOf(w.name).every((x) => this.store.has('tex', x))) {
        this.stopBed(a, t);
        this.beds.delete(w.key);
        a = undefined;
      }
      if (!a) {
        a = this.startBed(w.name, !!w.at);
        if (!a) continue;
        this.beds.set(w.key, a);
      }
      this.steerBed(a, w, t);
    }
  }

  private startBed(name: string, placed: boolean, t = this.ctx.currentTime): PlayingBed | undefined {
    const ctx = this.ctx;
    const r = LOOPS[name]!;
    const def = BED_DEFS[name];
    const texs = def ? texturesOf(name).map((x) => [x, this.store.get('tex', x)?.[0]] as const) : [];
    const ready = def && texs.every(([, b]) => !!b);
    const level = ctx.createGain();
    level.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 18000;
    lp.Q.value = 0.6;
    level.connect(lp);
    const nodes: AudioNode[] = [level, lp];
    let tail: AudioNode = lp;
    let pan: StereoPannerNode | undefined;
    if (placed) {
      pan = ctx.createStereoPanner();
      lp.connect(pan);
      tail = pan;
      nodes.push(pan);
    }
    const bus = this.buses[busOf(r.group, name)];
    tail.connect(bus);
    const send = ctx.createGain();
    send.gain.value = 0;
    tail.connect(send).connect(this.revIn);
    nodes.push(send);
    const bed: PlayingBed = { name, def, level, lp, pan, send, layers: [], nodes, next: [], spell: [], gain: 0, panNow: 0, lpNow: 18000, tone: -1, vr: 0, rate: 1 };
    if (!ready) {
      if (!this.synth) {
        for (const n of nodes) n.disconnect();
        return undefined;
      }
      // Its old self until its textures are baked (they have been asked for).
      const old = this.synth.loop(name, level, t, false);
      if (old) {
        old.level.gain.value = 1;
        bed.old = old;
      }
    } else {
      const map = new Map(texs);
      for (const L of def.layers) {
        const b = map.get(L.tex)!;
        const src = ctx.createBufferSource();
        src.buffer = b;
        src.loop = true;
        const g = ctx.createGain();
        g.gain.value = dB(L.db);
        let head: AudioNode = src;
        let f: BiquadFilterNode | undefined;
        if (L.filter) {
          f = ctx.createBiquadFilter();
          f.type = L.filter.type;
          f.frequency.value = L.filter.f;
          f.Q.value = L.filter.q ?? 0.7;
          src.connect(f);
          head = f;
          nodes.push(f);
        }
        head.connect(g).connect(level);
        nodes.push(src, g);
        // From a different point of the loop each time.
        src.start(t, this.r() * b.duration);
        bed.layers.push({ L, src, g, f });
      }
      bed.next = (def.events ?? []).map((e) => t + firstGap(e, this.r));
      // A spell begins part of the way through, on or off by how long each lasts.
      bed.spell = (def.events ?? []).map((e) => spellFrom(e, t, this.r, true));
    }
    // Every effect the bed scatters, baked ahead.
    for (const e of def?.events ?? []) this.store.want('fx', e.name);
    this.count(nodes.length);
    return bed;
  }

  /** One of a bed's scattered sounds (or a burst of them), at `at` on the clock, by the rules of strew.ts. */
  private scatter(a: PlayingBed, e: BedEvent, sp: Spell, at: number, level: number): void {
    const from = this.callers && CALL_OF[e.name] ? () => this.callers!.find(e, sp, this.listener, this.r()) : undefined;
    for (const s of strew(e, sp, this.listenerYaw, this.r, from)) {
      // (fauna2) A placed bed's own bird (a tower's jackdaw) is heard from the bird and not from the tower: past the
      // bed's pan, at the bed's level.
      const by = s.by !== undefined && a.pan;
      const heard = this.play(s.name, undefined, s.gainDb + (by ? 20 * Math.log10(Math.max(1e-4, level)) : 0), s.rate, { node: by ? this.buses.world : a.level, pan: a.pan && !by ? 0 : s.pan, level: by ? 1 : level, lp: s.lp }, at + s.dt);
      if (heard && s.by !== undefined) this.callers!.onCall?.(s.by, RECIPES[s.name]!.len);
    }
  }

  private steerBed(a: PlayingBed, w: BedWant & { g: number; pan: number; d: number }, t: number): void {
    if (Math.abs(w.g - a.gain) > 0.02 * Math.max(a.gain, 0.05)) {
      a.level.gain.setTargetAtTime(w.g, t, 0.3);
      a.gain = w.g;
    }
    if (a.pan && Math.abs(w.pan - a.panNow) > 0.03) {
      a.pan.pan.setTargetAtTime(w.pan, t, 0.2);
      a.panNow = w.pan;
    }
    if (w.at) {
      const f = airAt(w.d);
      if (Math.abs(f - a.lpNow) > 0.05 * a.lpNow) {
        a.lp.frequency.setTargetAtTime(f, t, 0.3);
        a.lpNow = f;
      }
      a.send.gain.setTargetAtTime(sendAt(this.roomWanted, w.d), t, 0.3);
      // Doppler: how fast the distance is changing.
      if (a.d !== undefined && a.t !== undefined && t > a.t) a.vr = 0.6 * a.vr + 0.4 * ((w.d - a.d) / (t - a.t));
      a.d = w.d;
      a.t = t;
    } else a.send.gain.setTargetAtTime(sendAt(this.roomWanted, 20), t, 0.3);
    const tone = Math.max(0, Math.min(1, w.tone ?? 0));
    const rate = w.at ? doppler(a.vr) : 1;
    if (a.old) {
      if (w.tone !== undefined) a.old.setTone(tone, t);
      return;
    }
    if (Math.abs(tone - a.tone) < 0.01 && Math.abs(rate - a.rate) < 0.004) return;
    this.applyTone(a, tone, rate, t, !!w.at);
  }

  private applyTone(a: PlayingBed, tone: number, rate: number, t: number, placed: boolean): void {
    a.tone = tone;
    a.rate = rate;
    for (const l of a.layers) {
      const L = l.L;
      if (L.dbTone !== undefined) l.g.gain.setTargetAtTime(dB(L.db + (L.dbTone - L.db) * tone), t, 0.25);
      if (l.f && L.filter?.fTone !== undefined) l.f.frequency.setTargetAtTime(L.filter.f + (L.filter.fTone - L.filter.f) * tone, t, 0.25);
      const base = L.rateTone ? 1 + (L.rateTone - 1) * tone : 1;
      if (L.rateTone || placed) l.src.playbackRate.setTargetAtTime(base * rate, t, 0.2);
    }
  }

  /**
   * For an offline render (tools/promo/sound.cjs): a bed from `from` to `to` (s), rising to `gain`, at a tone, with
   * keys [time, gain, tone?] it moves through, its one-shots scheduled ahead.
   */
  scheduleBed(name: string, from: number, to: number, gain: number, tone = 0.5, keys: [number, number, number?][] = [], pan = 0, fade = 0.6): boolean {
    const a = this.startBed(name, pan !== 0, from);
    if (!a) return false;
    if (a.pan) a.pan.pan.value = pan;
    a.level.gain.setValueAtTime(0, from);
    a.level.gain.linearRampToValueAtTime(gain, from + fade);
    a.gain = gain;
    this.applyTone(a, tone, 1, from, false);
    a.old?.setTone(tone, from);
    for (const [t, g, k] of keys) {
      a.level.gain.linearRampToValueAtTime(g, t);
      if (k !== undefined) this.applyTone(a, k, 1, t, false);
    }
    for (const e of a.def?.events ?? []) {
      let sp = spellFrom(e, from, this.r, true);
      for (let t = from + firstGap(e, this.r); t < to - 0.5; t += gapOf(e, this.r)) {
        while (t >= sp.until) sp = spellFrom(e, sp.until, this.r, false, sp.on);
        if (sp.on && heardAt(e, tone)) this.scatter(a, e, sp, t, gain);
      }
    }
    this.stopBed(a, to - 0.4);
    return true;
  }

  // ------------------------------------------------------------------ the low passes

  /**
   * (jets5) The aircraft in the air now, each heard from where it is and how it moves (jets.ts). Called every frame; an
   * aircraft goes 110 m in a second, so what it will be is laid ahead by its own way until the next call is due, and
   * laid again then. `level` is how much of the world outside is heard where the gull is; `water` the river (m ODN).
   * `t` is given by an offline render, which lays a whole pass from its beginning.
   */
  setAircraft(list: readonly AirborneJet[], level = 1, water = 2, t = this.ctx.currentTime): void {
    if (!list.length && !this.jets.size) return;
    const since = t - this.jetsAt;
    if (list.length && since >= 0 && since < JET_STEP_S * 0.75) return;
    this.jetsAt = t;
    const keys = new Set(list.map((j) => j.key));
    for (const [key, j] of this.jets) {
      if (keys.has(key)) continue;
      this.jets.delete(key);
      j.out.gain.cancelScheduledValues(t);
      j.out.gain.setTargetAtTime(0, t, 0.5);
      for (const k of JET_LAYERS) j.layer[k].src.stop(t + 3.5);
      j.layer.rumble.src.onended = () => {
        for (const n of j.nodes) n.disconnect();
        this.count(-j.nodes.length);
      };
    }
    const ahead = Math.min(JET_AHEAD_S, Math.max(JET_STEP_S * 2, (Number.isFinite(since) ? since : 0) * 1.6));
    const crowd = crowdGain(list.length);
    for (const a of list) {
      let j = this.jets.get(a.key);
      const first = !j;
      if (!j) {
        j = this.startJet(t);
        if (!j) continue;
        this.jets.set(a.key, j);
      }
      if (first || Math.abs(level * crowd - j.level) > 0.004) {
        // Far off it comes up out of nothing; begun close by (the pause menu shut), it is there.
        const d = Math.hypot(a.at.e - this.listener.e, a.at.n - this.listener.n);
        j.out.gain.setTargetAtTime(level * crowd, t, first ? (d > 700 ? 0.8 : 0.12) : 0.3);
        j.level = level * crowd;
      }
      for (let s = 0; s < ahead; s += JET_STEP_S) this.steerJet(j, hearJet(a, this.listener, this.listenerYaw, s + JET_FOLLOW_S, water), t + s, s === 0, first);
    }
  }

  private startJet(t: number): FlyingJet | undefined {
    const ctx = this.ctx;
    const bufs = JET_LAYERS.map((k) => this.store.get('tex', JET_TEX[k])?.[0]);
    if (bufs.some((b) => !b)) return undefined;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.55;
    const lag = ctx.createDelay(0.05);
    const echo = ctx.createGain();
    const out = ctx.createGain();
    out.gain.value = 0;
    const pan = ctx.createStereoPanner();
    const send = ctx.createGain();
    const nodes: AudioNode[] = [lp, lag, echo, out, pan, send];
    const layer = {} as FlyingJet['layer'];
    JET_LAYERS.forEach((k, i) => {
      const src = ctx.createBufferSource();
      src.buffer = bufs[i]!;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(g).connect(lp);
      src.start(t, this.r() * bufs[i]!.duration);
      nodes.push(src, g);
      layer[k] = { src, g };
    });
    lp.connect(out);
    lp.connect(lag).connect(echo).connect(out);
    out.connect(pan).connect(this.buses.world);
    pan.connect(send).connect(this.revIn);
    this.count(nodes.length);
    return { layer, lag, echo, lp, pan, out, send, nodes, tune: 1 + (this.r() * 2 - 1) * 0.025, level: 0 };
  }

  /** Follow what is heard of an aircraft from `t` on: the first point of a laying takes the place of what was laid before. */
  private steerJet(j: FlyingJet, h: JetHeard, t: number, afresh: boolean, first: boolean): void {
    const to = (p: AudioParam, v: number) => {
      if (afresh) p.cancelScheduledValues(t);
      if (first && afresh) p.setValueAtTime(v, t);
      else p.setTargetAtTime(v, t, JET_FOLLOW_S);
    };
    for (const k of JET_LAYERS) {
      to(j.layer[k].g.gain, h[k]);
      to(j.layer[k].src.playbackRate, h.rate * j.tune);
    }
    to(j.lp.frequency, h.lp);
    to(j.pan.pan, h.pan);
    to(j.lag.delayTime, h.lag);
    to(j.echo.gain, h.echo);
    to(j.send.gain, sendAt(this.roomWanted, h.d));
  }

  /** Aircraft heard now. */
  get jetCount(): number {
    return this.jets.size;
  }

  private stopBed(a: PlayingBed, t: number): void {
    a.level.gain.cancelScheduledValues(t);
    a.level.gain.setTargetAtTime(0, t, 0.15);
    a.old?.stop(t);
    for (const l of a.layers) l.src.stop(t + 1);
    const nodes = a.nodes;
    const done = () => {
      for (const n of nodes) n.disconnect();
      this.count(-nodes.length);
    };
    if (a.layers.length) a.layers[0]!.src.onended = done;
    else setTimeout(done, a.old ? 1300 : 0);
  }

  /** The beds' scattered one-shots, and sounds waiting to be baked: called often (every 40 ms or so). */
  tick(now = this.ctx.currentTime): void {
    if (this.pending.length) {
      const wait = this.pending;
      this.pending = [];
      for (const p of wait) {
        if (p.until < now) continue;
        if (this.store.has('fx', p.name)) this.play(p.name, p.at, p.gainDb, p.rate);
        else this.pending.push(p);
      }
    }
    for (const a of this.beds.values()) {
      const ev = a.def?.events;
      if (!ev || a.old) continue;
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i]!;
        // The spell turns: calling, then quiet, then calling from somewhere else.
        let sp = a.spell[i]!;
        if (now >= sp.until) {
          sp = a.spell[i] = spellFrom(e, now, this.r, false, sp.on);
          if (sp.on) a.next[i] = now + firstGap(e, this.r);
        }
        const due = a.next[i]!;
        if (due > now + 0.1) continue;
        const at = Math.max(due, now + 0.01);
        a.next[i] = at + gapOf(e, this.r);
        if (!sp.on || a.gain < 0.02 || !heardAt(e, a.tone)) continue;
        this.scatter(a, e, sp, at, a.gain);
      }
    }
  }

  /** One-shots sounding, beds playing and what each is. */
  get voicesNow(): number {
    const now = this.ctx.currentTime;
    return this.voices.filter((v) => v.end > now).length;
  }

  get bedList(): string[] {
    return [...this.beds].map(([k, a]) => `${k} ${a.gain.toFixed(3)}${a.old ? ' (old)' : ''}`);
  }

  get bedCount(): number {
    return this.beds.size;
  }

  stopAll(): void {
    const t = this.ctx.currentTime;
    for (const a of this.beds.values()) this.stopBed(a, t);
    this.beds.clear();
    this.setAircraft([]);
    this.pending = [];
  }
}
