/**
 * The effects engine (Web Audio): plays baked takes and textures from the store through the mix of mix.ts.
 *
 *   take ─ low-pass (distance, brightness) ─ gain ─ place ─┬─ bus (gull · near · world · people · mission)
 *                                                          └─ send ─ hall (two convolvers, crossfaded by room)
 *   world, people ─ duck (under mission cues) ─ air (mist, a hull) ─┐
 *   gull, near, mission, hall ─────────────────────────────────────┴─ glue (a gentle compressor) ─ out
 *
 * A bed is its textures looping from a random point, each through a filter and a gain that follow its tone (and an
 * engine's rate that follows its speed), the whole under one level, distance's low-pass and its place, with one-shots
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
import { BUS_DB, DUCK_DB, DUCK_S, FX_TRIM_DB, airAt, bandDuck, busOf, doppler, fallOff, sendAt, type Bus } from './mix';
import { rng, type Rng } from './rng';
import type { FxStore } from './store';
import { CALL_OF, type Callers } from '../callers';
import { SIZE_M, aboutEar, aboutHead, endsOf, placeFor, type About, type Ear, type Listening } from '../stage/ear';
import { Barriers, CLEAR, type Between } from '../stage/between';
import { ANSWERS, COMES_BACK, echoAfter, echoDb, type Face } from '../stage/place';
import { Placer, hasHrtf } from '../stage/placer';
import { TakeBag, firstGap, gapOf, heardAt, spellFrom, strew, type Spell, type Strewn } from './strew';

/** One-shots sounding at once, at most. */
export const VOICE_CAP = 24;
/** Beds at once, at most (the loudest win). */
export const BED_CAP = 12;
/** A sound asked for before it is baked waits this long (s) for it, then is dropped. */
const PEND_S = 0.3;

const dB = (g: number) => Math.pow(10, g / 20);

/** On headphones a take of two sides is one point: its sides are strangers to each other, and their half-sum is 3 dB down. */
const STEREO_IN_ONE_DB = 3;

/** (soundstage) A hall is not changed again until the last change is over (s: five of its time constants). */
const ROOM_S = 1.3;

/** (soundstage) A man behind a house is a guard still: no wall takes more than this off a voice (dB); and what a wall round a source itself takes. */
const PEOPLE_LEAST_DB = -6;
const OTHER_ROOM_DB = -6;
const OTHER_ROOM_HZ = 900;

/** How fast a thing at `at` going `vel` leaves the ear (m/s; under nought it comes). */
function closing(at: V3, vel: V3, ear: V3): number {
  const v = { e: at.e - ear.e, n: at.n - ear.n, h: at.h - ear.h };
  return (v.e * vel.e + v.n * vel.n + v.h * vel.h) / Math.max(1, Math.hypot(v.e, v.n, v.h));
}

/** A scattered sound's place, in metres from the ear. */
function fromOf(s: Strewn): V3 {
  const flat = Math.cos(s.up) * s.d;
  return { e: Math.sin(s.bearing) * flat, n: Math.cos(s.bearing) * flat, h: Math.sin(s.up) * s.d };
}

export interface BedWant {
  name: string;
  key: string;
  gain: number;
  tone?: number;
  at?: V3;
}

/** (soundstage) Something that moves, near where a sound began: where it is after `s` seconds of its own way. */
export interface Moving {
  vel: V3;
}

interface Voice {
  nodes: AudioNode[];
  out: GainNode;
  end: number;
  /** How well it is heard at the ear (dB): who gives way when all are taken. */
  worth: number;
  /** (soundstage) A placed one that lasts: followed as the head turns and as its thing moves on. */
  follow?: { at: V3; vel?: V3; t0: number; placer: Placer; src: AudioBufferSourceNode; rate: number; g: number; ref: number; bent: number };
}

/** Where a sound inside a bed goes, and from which way. */
interface Into {
  node: AudioNode;
  level: number;
  /** Metres from the ear, and the speakers' width for it (ear.ts placeFor). */
  from?: V3;
  wide?: number;
  lp?: number;
  /** An answer from a far face: this take, at this rate, and nothing said of it. */
  again?: { take: number; rate: number };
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
  /** (soundstage) One place, or the two ends of a large thing (ear.ts SIZE_M); none for a bed that is everywhere. */
  placers: Placer[];
  /** Some texture of it has two sides. */
  stereo: boolean;
  send: GainNode;
  layers: Layer[];
  nodes: AudioNode[];
  /** When each scattered one-shot is next due. */
  next: number[];
  /** (the lead, O-80) Each scattered sound's spell: calling or quiet, until when, and from where (strew.ts). */
  spell: Spell[];
  gain: number;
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
  placer: Placer;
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
  private roomAt = -Infinity;
  /** Which of the two halls are plugged in, and the hall's level (dB: the mix's state). */
  private readonly fed = [false, false];
  private hallDb = 0;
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
  /** (soundstage) Where the ear is and which way it faces (stage/ear.ts), and how the player listens. */
  ear: Ear = { at: { e: 0, n: 0, h: 0 }, yaw: 0, pitch: 0 };
  private how: Listening = 'speakers';
  /** At most this many things are placed by the head-related way at once, the first asked for; the rest by equal power (a phone's: audio.ts). */
  hrtfMost = Infinity;
  private hrtfNow = 0;
  /** (soundstage) What moves at a place, if anything there does (sound/driver.ts): its sounds go with it. */
  movingAt?: (at: V3) => Moving | undefined;
  private followed = -1;
  private looked = -1;
  /** (soundstage) What stands between a sound and the ear (stage/between.ts): the driver gives it the world. */
  readonly barriers = new Barriers();
  /** (soundstage) How a sound's room and the ear's stand to each other: in the ear's own room, in some other, or neither in any. */
  roomed?: (at: V3) => 'same' | 'other' | undefined;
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

  /**
   * The kind of place the listener is in: its hall crossfades in over most of a second. (soundstage) Two at most are
   * ever fed: one that has died away is unplugged, and none is given another place's answer while it can still be
   * heard. High in the air there is none.
   */
  setRoom(room: Room): void {
    this.roomWanted = room;
    const t = this.ctx.currentTime;
    if (room === this.room || (this.room !== undefined && t < this.roomAt + ROOM_S)) return;
    const ir = room === 'high' ? undefined : this.store.get('hall', room)?.[0];
    if (room !== 'high' && !ir) return;
    const next = this.room === undefined ? this.convOn : 1 - this.convOn;
    if (next !== this.convOn) this.convGain[this.convOn]!.gain.setTargetAtTime(0, t, 0.25);
    if (ir) {
      this.conv[next]!.buffer = ir;
      if (!this.fed[next]) this.revIn.connect(this.conv[next]!);
      this.fed[next] = true;
      this.convGain[next]!.gain.setTargetAtTime(dB(this.hallDb), t, 0.25);
    }
    this.convOn = next;
    this.room = room;
    this.roomAt = t;
  }

  /** The hall that has died away is unplugged; one that had to wait for it is let in. */
  private tendRoom(t: number): void {
    if (t < this.roomAt + ROOM_S) return;
    for (const k of [0, 1]) {
      if (!this.fed[k] || (k === this.convOn && this.room !== 'high')) continue;
      this.revIn.disconnect(this.conv[k]!);
      this.fed[k] = false;
    }
    if (this.roomWanted !== this.room) this.setRoom(this.roomWanted);
  }

  /** (the lead, O-78) The hall's way in, for what is not an effect: the score's tail (audio.ts MUSIC_HALL_DB). */
  get hallIn(): AudioNode {
    return this.revIn;
  }

  get roomNow(): Room {
    return this.roomWanted;
  }

  // ------------------------------------------------------------------ one-shots

  get listener(): V3 {
    return this.ear.at;
  }
  set listener(at: V3) {
    this.ear = { ...this.ear, at };
  }
  get listenerYaw(): number {
    return this.ear.yaw;
  }
  set listenerYaw(yaw: number) {
    this.ear = { ...this.ear, yaw };
  }

  get listening(): Listening {
    return this.how;
  }

  /** How the player listens now: what is sounding is laid again in its new place (a bed fades and comes back within a third of a second). */
  setListening(how: Listening): void {
    const can = how === 'headphones' && !hasHrtf(this.ctx) ? 'speakers' : how;
    if (can === this.how) return;
    this.how = can;
    const t = this.ctx.currentTime;
    for (const a of this.beds.values()) this.stopBed(a, t);
    this.beds.clear();
    this.dropJets(t, () => false);
  }

  /** A place for one sound, by how the player listens and what is left of the dearer way. */
  private placer(): Placer {
    const dear = this.how === 'headphones' && this.hrtfNow < this.hrtfMost;
    const p = new Placer(this.ctx, this.how === 'headphones' && !dear ? 'speakers' : this.how);
    if (dear) this.hrtfNow++;
    return p;
  }

  private free(p: Placer | undefined): void {
    if (p?.how === 'headphones') this.hrtfNow--;
  }

  /** Where a sound inside a bed is heard from. */
  private aboutFrom(v: V3): About {
    return aboutHead(v.e, v.n, v.h, this.ear.yaw, this.ear.pitch);
  }

  /** Room for one more voice worth `g`: the least heard gives way to a better; otherwise the new one is dropped. */
  private voiceFree(g: number): boolean {
    const now = this.ctx.currentTime;
    this.voices = this.voices.filter((v) => v.end > now);
    if (this.voices.length < VOICE_CAP) return true;
    let q = this.voices[0]!;
    for (const v of this.voices) if (v.worth < q.worth) q = v;
    if (q.worth >= g) return false;
    q.out.gain.setTargetAtTime(0, now, 0.02);
    q.end = now;
    this.voices.splice(this.voices.indexOf(q), 1);
    return true;
  }

  /**
   * Play an effect: `at` places it (quieter, duller and wetter with distance, to the left or right); `into` plays it
   * inside a bed (its one-shots) instead of on its bus, from a side of its own; `when` is a time on the context's clock.
   * True if it sounded (or will, once baked).
   */
  play(name: string, at?: V3, gainDb = 0, rate = 1, into?: Into, when = 0): boolean {
    const ctx = this.ctx;
    const r = RECIPES[name];
    const def = FX[name];
    if (!r) return false;
    let g = dB(gainDb);
    let about: About | undefined = into?.from && this.aboutFrom(into.from);
    let vel: V3 | undefined;
    let lp = into?.lp ?? 20000;
    let d = 0;
    let wet = 1;
    if (at) {
      about = aboutEar(at, this.ear);
      d = about.d;
      g *= fallOff(d, r.ref ?? 8);
      const way = this.wayTo(at, busOf(r.group, name));
      g *= dB(way.db);
      lp = Math.min(airAt(d), way.lp);
      wet = way.hall;
      if (g < 0.01) return false;
    }
    const sp = def?.spread;
    if (into?.again) rate = into.again.rate;
    if (sp?.rate && !into?.again) rate *= 1 + (this.r() * 2 - 1) * sp.rate;
    if (sp?.gain && !into?.again) g *= dB((this.r() * 2 - 1) * sp.gain);
    if (sp?.bright) lp = Math.min(lp, 18000 * Math.pow(2, -4 * sp.bright * this.r()));
    let busName = busOf(r.group, name);
    // What is in the room the ear is in is close and clear, whatever the walls do to the world outside.
    if (at && (busName === 'world' || busName === 'people') && this.roomed?.(at) === 'same') busName = 'near';
    // How well it will be heard: its own loudness as baked, at its level here; a cue is worth more than it is loud.
    const worth = 20 * Math.log10(Math.max(1e-5, g * (into?.level ?? 1))) + (def?.loud ?? -20) + (busName === 'mission' ? 14 : 0);
    if (!this.voiceFree(worth)) return false;
    if (at) vel = this.movingAt?.(at)?.vel;
    const takes = def ? this.store.get('fx', name) : undefined;
    const bus = this.buses[busName];
    const dest = into?.node ?? bus;
    const t = Math.max(ctx.currentTime + 0.005, when);
    if (!takes) {
      // Not baked yet: its old self, if it has one; else it waits a moment.
      if (r.layers.length && this.synth) {
        const out = ctx.createGain();
        out.gain.value = g;
        out.connect(dest);
        const end = this.synth.play(r, out, t, rate);
        this.voices.push({ nodes: [out], out, end, worth });
        setTimeout(() => out.disconnect(), (end - ctx.currentTime) * 1000 + 250);
      } else if (def && !into) this.pending.push({ name, at, gainDb, rate, until: ctx.currentTime + PEND_S });
      else return false;
      this.onPlayed?.(name);
      return true;
    }
    // A take, never one of the last few.
    const take = into?.again?.take ?? this.bag.next(name, takes.length, this.r);
    const buf = takes[take]!;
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
    let placer: Placer | undefined;
    if (about && this.how !== 'one') {
      placer = this.placer();
      placer.set(placeFor(placer.how, about, into?.wide), 0, t, 0);
      out.connect(placer.input);
      tail = placer.out;
      nodes.push(...placer.nodes);
    }
    tail.connect(dest);
    if (!into && (at || bus === this.buses.gull)) {
      const s = ctx.createGain();
      s.gain.value = sendAt(this.roomWanted, d) * wet;
      tail.connect(s).connect(this.revIn);
      nodes.push(s);
    }
    this.count(nodes.length);
    const end = t + buf.duration / rate;
    const v: Voice = { nodes, out, end, worth };
    if (at && placer && (end - t > 0.4 || vel)) {
      const bent = vel ? doppler(closing(at, vel, this.ear.at)) : 1;
      v.follow = { at, vel, t0: t, placer, src, rate, g, ref: r.ref ?? 8, bent };
      if (bent !== 1) src.playbackRate.value = rate * bent;
    }
    this.voices.push(v);
    src.onended = () => {
      for (const n of nodes) n.disconnect();
      this.free(placer);
      this.count(-nodes.length);
    };
    src.start(t);
    if (bus === this.buses.mission && !into) this.duckFor(t);
    if (into?.again) return true;
    if (!into && COMES_BACK.has(name) && ANSWERS.has(this.roomWanted)) this.answer(name, at ?? this.ear.at, g, rate, take, t);
    this.onPlayed?.(name);
    return true;
  }

  /** What the way from `at` to the ear does to a sound beginning now. Cues always come whole; a man never falls so far that he is not heard. */
  private wayTo(at: V3, bus: Bus): Between {
    if (bus === 'mission' || bus === 'gull') return CLEAR;
    const room = this.roomed?.(at);
    if (room === 'same') return CLEAR;
    const b = this.barriers.once(at, this.ear.at);
    const least = bus === 'people' ? PEOPLE_LEAST_DB : -40;
    // From inside something else (a hull, a casemate): through its wall.
    if (room === 'other') return { db: Math.max(least, b.db + OTHER_ROOM_DB), lp: Math.min(b.lp, OTHER_ROOM_HZ), hall: b.hall };
    return b.db < least ? { ...b, db: least } : b;
  }

  /** (soundstage) The faces a call comes back from here (stage/place.ts facesAbout): cliffs, a hillside, the fronts over the water. */
  faces: readonly Face[] = [];

  private answer(name: string, src: V3, g: number, rate: number, take: number, t: number): void {
    const ear = this.ear.at;
    for (const f of this.faces) {
      const level = 20 * Math.log10(g) + echoDb(f.d, f.good);
      if (level < -34) continue;
      const from = { e: f.at.e - ear.e, n: f.at.n - ear.n, h: f.at.h - ear.h };
      this.play(name, undefined, level, 1, { node: this.buses.world, level: 1, from, lp: 0.7 * airAt(2 * f.d), again: { take, rate } }, t + echoAfter(f.at, src, ear));
    }
  }

  /** (soundstage) The placed sounds that last, as the head turns and the thing that makes them goes on: twelve times a second. */
  private followVoices(now: number): void {
    if (now - this.followed < 0.08) return;
    this.followed = now;
    for (const v of this.voices) {
      const f = v.follow;
      if (!f || v.end < now + 0.05) continue;
      const s = Math.max(0, now - f.t0);
      const at = f.vel ? { e: f.at.e + f.vel.e * s, n: f.at.n + f.vel.n * s, h: f.at.h + f.vel.h * s } : f.at;
      const a = aboutEar(at, this.ear);
      f.placer.set(placeFor(f.placer.how, a), 20 * Math.log10(Math.max(1e-4, fallOff(a.d, f.ref) / fallOff(aboutEar(f.at, this.ear).d, f.ref))), now, 0.06);
      if (!f.vel) continue;
      const bent = doppler(closing(at, f.vel, this.ear.at));
      if (Math.abs(bent - f.bent) > 0.003) f.src.playbackRate.setTargetAtTime(f.rate * (f.bent = bent), now, 0.05);
    }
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
    const list: (BedWant & { g: number; d: number })[] = [];
    for (const b of want) {
      const r = LOOPS[b.name];
      if (!r) continue;
      let g = b.gain;
      let d = 0;
      if (b.at) {
        d = aboutEar(b.at, this.ear).d;
        g *= fallOff(d, r.ref ?? 20);
      }
      if (g < 0.006) continue;
      list.push({ ...b, g, d });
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
    const bus = this.buses[busOf(r.group, name)];
    const send = ctx.createGain();
    send.gain.value = 0;
    send.connect(this.revIn);
    nodes.push(send);
    const placers: Placer[] = [];
    if (placed) {
      if (SIZE_M[name] && this.how !== 'one') {
        // A large thing: its texture's two sides, which are strangers to each other, are its two ends.
        const split = ctx.createChannelSplitter(2);
        lp.connect(split);
        nodes.push(split);
        for (let c = 0; c < 2; c++) {
          const p = this.placer();
          split.connect(p.input, c);
          placers.push(p);
        }
      } else {
        const p = this.placer();
        lp.connect(p.input);
        placers.push(p);
      }
      for (const p of placers) {
        p.out.connect(bus);
        p.out.connect(send);
        nodes.push(...p.nodes);
      }
    } else {
      lp.connect(bus);
      lp.connect(send);
    }
    const bed: PlayingBed = { name, def, level, lp, placers, stereo: texs.some(([, b]) => (b?.numberOfChannels ?? 1) > 1), send, layers: [], nodes, next: [], spell: [], gain: 0, lpNow: 18000, tone: -1, vr: 0, rate: 1 };
    if (!ready) {
      if (!this.synth) {
        for (const n of nodes) n.disconnect();
        for (const p of placers) this.free(p);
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
      const placed = a.placers.length > 0;
      const by = s.by !== undefined && placed;
      const heard = this.play(s.name, undefined, s.gainDb + (by ? 20 * Math.log10(Math.max(1e-4, level)) : 0), s.rate, { node: by ? this.buses.world : a.level, from: placed && !by ? undefined : fromOf(s), wide: s.wide, level: by ? 1 : level, lp: s.lp }, at + s.dt);
      if (heard && s.by !== undefined) this.callers!.onCall?.(s.by, RECIPES[s.name]!.len);
    }
  }

  private steerBed(a: PlayingBed, w: BedWant & { g: number; d: number }, t: number): void {
    if (Math.abs(w.g - a.gain) > 0.02 * Math.max(a.gain, 0.05)) {
      a.level.gain.setTargetAtTime(w.g, t, 0.3);
      a.gain = w.g;
    }
    if (w.at) {
      const way = this.barriers.of(w.key, w.at, this.ear.at, t);
      this.placeBed(a, w.at, way.db, t);
      const f = Math.min(airAt(w.d), way.lp);
      if (Math.abs(f - a.lpNow) > 0.05 * a.lpNow) {
        a.lp.frequency.setTargetAtTime(f, t, 0.15);
        a.lpNow = f;
      }
      a.send.gain.setTargetAtTime(sendAt(this.roomWanted, w.d) * way.hall, t, 0.3);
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

  /** Put a placed bed where its thing is: at once if it has only begun, else over a fifth of a second. */
  private placeBed(a: PlayingBed, at: V3, db: number, t: number): void {
    const ends = a.placers.length === 2 ? endsOf(at, SIZE_M[a.name]!, this.ear) : [at];
    a.placers.forEach((p, i) => p.set(placeFor(p.how, aboutEar(ends[i]!, this.ear)), (p.how === 'headphones' && a.stereo && a.placers.length === 1 ? STEREO_IN_ONE_DB : 0) + db, t, a.d === undefined ? 0 : 0.12));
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
    const az = (pan * Math.PI) / 2;
    for (const p of a.placers) p.set({ x: Math.sin(az), y: 0, z: -Math.cos(az), db: 0, shelf: 0 }, 0, from, 0);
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
    this.dropJets(t, (key) => keys.has(key));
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

  private dropJets(t: number, keep: (key: string) => boolean): void {
    for (const [key, j] of this.jets) {
      if (keep(key)) continue;
      this.jets.delete(key);
      j.out.gain.cancelScheduledValues(t);
      j.out.gain.setTargetAtTime(0, t, 0.5);
      for (const k of JET_LAYERS) j.layer[k].src.stop(t + 3.5);
      j.layer.rumble.src.onended = () => {
        for (const n of j.nodes) n.disconnect();
        this.free(j.placer);
        this.count(-j.nodes.length);
      };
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
    const placer = this.placer();
    const send = ctx.createGain();
    const nodes: AudioNode[] = [lp, lag, echo, out, send, ...placer.nodes];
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
    out.connect(placer.input);
    placer.out.connect(this.buses.world);
    placer.out.connect(send).connect(this.revIn);
    this.count(nodes.length);
    return { layer, lag, echo, lp, placer, out, send, nodes, tune: 1 + (this.r() * 2 - 1) * 0.025, level: 0 };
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
    j.placer.lay(placeFor(j.placer.how, this.aboutFrom(h.from)), 0, t, first && afresh ? 0 : JET_FOLLOW_S, afresh);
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
    for (const p of a.placers) this.free(p);
    a.placers = [];
    const done = () => {
      for (const n of nodes) n.disconnect();
      this.count(-nodes.length);
    };
    if (a.layers.length) a.layers[0]!.src.onended = done;
    else setTimeout(done, a.old ? 1300 : 0);
  }

  /** The beds' scattered one-shots, and sounds waiting to be baked: called often (every 40 ms or so). */
  tick(now = this.ctx.currentTime): void {
    if (now - this.looked >= 0.1) {
      this.looked = now;
      this.barriers.look(this.ear.at, now);
    }
    this.followVoices(now);
    this.tendRoom(now);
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
    this.faces = [];
    const t = this.ctx.currentTime;
    for (const a of this.beds.values()) this.stopBed(a, t);
    this.beds.clear();
    this.setAircraft([]);
    this.pending = [];
  }
}
