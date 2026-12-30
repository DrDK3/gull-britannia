/**
 * Sound, made in the browser (Web Audio). Every effect and every bed is a model of the thing that makes it, written as
 * code in sound/fx/ and baked into buffers by a worker after the first gesture (never on the loading screen), then
 * played by the effects engine (sound/fx/engine.ts) through a mix of buses, a hall and a glue compressor; the music is
 * recorded (public/music/score, made by tools/score) and scheduled by sound/music/player.ts, which fetches it once
 * sound is on. handoff: (overture) this paragraph.
 *
 * The mix:   effects engine (gull · near · world · people · mission, the hall) ─ effects ─┐
 *            the desk's own (the interface) ─────────────────────────────────────────────┤
 *            music ─ music ─ room for the cues (stage/room.ts) ──────────────────────────┴─ master ─ headroom ─ compressor ─ limiter ─ out
 *
 * Nothing exists until the first user gesture (unlock), so nothing can play on the loading screen. Voices are capped
 * (VOICE_CAP one-shots at once; BED_CAP beds), and every graph is taken apart when it ends (`stats()` counts the nodes
 * alive). A sound asked for before it is baked plays its old synthesised self (sound/recipes.ts) or waits a moment.
 */
import type { V3 } from '../game/world';
import type { Bed } from '../game/soundscape';
import { LOOPS, RECIPES, type Recipe } from './sound/recipes';
import { Synth, masterChain } from './sound/synth';
import { MusicPlayer, MUSIC_BUS_SHARE, type MusicStats } from './sound/music/player';
import { Engine } from './sound/fx/engine';
import { FxStore } from './sound/fx/store';
import { FX } from './sound/fx/index';
import { BED_DEFS, texturesOf } from './sound/fx/beds';
import { JET_TEX, type AirborneJet } from './sound/fx/jets';
import type { Room } from './sound/fx/hall';
import { Callers } from './sound/callers';
import { FX_TRIM_DB, LOUD } from './sound/fx/mix';
import type { Moving, StandOptions } from './sound/fx/engine';
import { whereSaid, type About, type Ear, type Listening } from './sound/stage/ear';
import { MIX, moveTime, type MixState } from './sound/stage/states';
import type { Face } from './sound/stage/place';
import { RoomForCues, backFor } from './sound/stage/room';
import { fingerOnly, readDevice } from './device';
export { FOLK_CAPTION } from './sound/music/player';
export { VOICE_CAP, BED_CAP } from './sound/fx/engine';

/** A caption for the same sound is not repeated within this many seconds. */
const CAPTION_GAP = 8;


/** (soundstage) Half the sum of two sides that are partly strangers is this much under the pair (measured, docs/sound/effects.md): put back (dB). */
export const ONE_EAR_DB = 0.5;
/** (soundstage, D497) The even setting's compressor: a slow, soft three to one from low down; the node makes up its own gain. */
export function evenPress(ctx: BaseAudioContext): DynamicsCompressorNode {
  const c = ctx.createDynamicsCompressor();
  c.threshold.value = -34;
  c.knee.value = 14;
  c.ratio.value = 3;
  c.attack.value = 0.02;
  c.release.value = 0.6;
  return c;
}
/** (soundstage) Things placed by the head-related way at once on a telephone. */
const PHONE_HRTF = 6;

/** Baked first, in this order, as soon as sound starts: the gull, the cues, the commonest beds' textures and calls. */
// handoff: (landfall) `snap` is among them: a miss is answered at once.
const WARM_FX = ['flap', 'land', 'takeoff', 'squawk', 'long_call', 'splash', 'paddle', 'skim', 'step_roof', 'step_quay', 'step_wood', 'grab', 'snap', 'gulp', 'poop', 'splat', 'bonk', 'tumble', 'deliver', 'objective', 'tag', 'alert', 'lost', 'rung_up_1', 'rung_up_2', 'rung_up_3', 'rung_top', 'rung_down_2', 'rung_down_1', 'rung_down_0', 'orderstamp', 'medal', 'gull_far', 'boot', 'halyard', 'oi', 'shoo', 'huh', 'whistle', 'gust'];
/** (mixdown) The interface's sounds: before anything else, since the first press asks for one. */
const DESK_NAMES = Object.keys(RECIPES).filter((n) => RECIPES[n]!.group === 'interface');
const DESK_WAIT_MS = 500;
/** (mixdown) A volume put to nought is silent within a tenth of a second, without a click (s: the time constant). */
const MUTE_TC = 0.012;
const WARM_BEDS = ['bed_wind', 'bed_air', 'bed_water', 'bed_town', 'bed_gulls'];

/** (soundstage) The places of the score's own that are in the world, and how long one is kept with nothing playing from it (s): a last note's ringing. */
export type MusicPlace = 'bandstand' | 'parade' | 'wireless';
const PLACE_IDLE_S = 8;

export class GameAudio {
  private ctx?: AudioContext;
  private synth?: Synth;
  private engine?: Engine;
  private store?: FxStore;
  private master?: GainNode;
  private fxBus?: GainNode;
  private musicBus?: GainNode;
  /** (mixdown) The music's way out, which makes room for what tells the player something (stage/room.ts). */
  private room?: RoomForCues;
  /** (mixdown) The interface's own sounds: the effects' volume, and heard in the pause menu, where the effects are not. */
  private deskBus?: GainNode;
  /** (mixdown) The last sound asked of the desk while it could not answer yet (the press that turns the sound on), until when (ms). */
  private deskWaits?: { name: string; gainDb: number; rate: number; until: number };
  private vol = { master: 0.8, music: 0.6, effects: 0.9 };
  /** Beds a mission asked for itself (the 'loop' event), on top of the soundscape's. */
  private manual = new Map<string, { gain: number; tone?: number }>();
  private scene: Bed[] = [];
  /** The music (agent maestro: sound/music/player.ts): the engine gives it the context, the bus and the clock. */
  private readonly player = new MusicPlayer();
  private timer?: ReturnType<typeof setInterval>;
  private pausedNow = false;
  /** (soundstage) The mix's state, the one to go back to from the pause menu, and how far the music has stepped back under a loud thing (dB). */
  private state: MixState = 'title';
  private before: MixState = 'title';
  private musicShut = 0;
  /** (soundstage) Where the music in the world is now, and when each place was last wanted (placeMusic). */
  private readonly places = new Map<MusicPlace, { at: V3; up: number }>();
  private loudAt = -Infinity;
  /** (fauna2) The creatures that give the beds' calls (sound/callers.ts). */
  readonly callers = new Callers();
  private captioned = new Map<string, number>();
  /** (soundstage) The ear: where it is and which way it faces, up and down as well (sound/stage/ear.ts earOf), once a frame. */
  ear: Ear = { at: { e: 0, n: 0, h: 0 }, yaw: 0, pitch: 0 };
  private how: Listening = 'speakers';
  /** (soundstage) With one ear everything is in both: one channel from here on. */
  private last?: GainNode;
  private headroom?: GainNode;
  private press?: DynamicsCompressorNode;
  private even = false;
  /** Called with a caption's text when a captioned sound is heard (sound captions on); unset, no captions. */
  onCaption?: (text: string) => void;

  /** Start (or resume) on a user gesture: browsers keep sound off until then. */
  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      this.synth = new Synth(ctx, Math.random);
      // Headroom and a limiter (synth.ts masterChain), so nothing can clip.
      const headroom = masterChain(ctx);
      this.master = ctx.createGain();
      this.last = ctx.createGain();
      this.master.connect(this.last).connect(headroom);
      this.headroom = headroom;
      this.applyEven();
      this.fxBus = ctx.createGain();
      this.fxBus.connect(this.master);
      this.musicBus = ctx.createGain();
      this.room = new RoomForCues(ctx);
      this.musicBus.connect(this.room.input);
      this.room.out.connect(this.master);
      this.deskBus = ctx.createGain();
      this.deskBus.connect(this.master);
      this.store = new FxStore(ctx);
      this.engine = new Engine(ctx, this.store, this.fxBus, this.synth, Math.floor(Math.random() * 2 ** 31));
      this.engine.onPlayed = (name, at) => this.caption(name, at);
      this.engine.onTelling = (name, cue, t) => {
        const b = backFor(name, cue);
        if (b) this.room!.back(b, t);
      };
      this.engine.callers = this.callers;
      this.engine.movingAt = (at) => this.movingAt?.(at);
      this.engine.roomed = (at) => this.roomed?.(at);
      this.engine.barriers.top = this.top;
      // A phone has a phone's processor: the few nearest things by the dear way, the rest by the cheap one.
      if (fingerOnly(readDevice())) this.engine.hrtfMost = PHONE_HRTF;
      this.applyListening();
      // Bake ahead: the halls, then what is heard first.
      this.store.warm('fx', DESK_NAMES);
      this.store.hold('fx', DESK_NAMES);
      this.store.warm('hall', ['open', 'street']);
      this.store.warm('fx', WARM_FX);
      this.store.hold('fx', WARM_FX);
      this.store.bring(new URL(`${import.meta.env.BASE_URL}sound/`, document.baseURI).href);
      for (const b of WARM_BEDS) this.store.warm('tex', texturesOf(b));
      this.store.warm('hall', ['quay', 'water', 'hull', 'stone']);
      // (jets5) Last of all, the aircraft: the first pass of any file is most of a minute off.
      this.store.warm('tex', Object.values(JET_TEX));
      this.engine.setMix(this.state);
      this.applyVolumes();
      this.player.attach({
        ctx,
        bus: this.musicBus,
        packs: new URL(`${import.meta.env.BASE_URL}music/`, document.baseURI).href,
        stand: (key) => {
          const p = this.places.get(key);
          return p && this.musicStand(key, p.at, { falls: false });
        },
      });
      // handoff: (overture) The score is recorded in a hall of its own, so none of it goes to the place's; a band in the
      // scene has its place's from its stand.
      this.timer = setInterval(() => this.schedule(), 40);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** Sound is running (unlocked, and the browser let it start). */
  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  setVolumes(master: number, music: number, effects: number): void {
    this.vol = { master, music, effects };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    this.player.setLevels(this.vol.master, this.vol.music);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // (mixdown) To nought in a tenth of a second (72 dB down), tails and halls and all: everything goes through here.
    this.master!.gain.setTargetAtTime(this.vol.master, t, this.vol.master ? 0.05 : MUTE_TC);
    this.musicTo(t, this.vol.music ? 0.05 : MUTE_TC);
    this.fxBus!.gain.setTargetAtTime(this.pausedNow ? 0 : this.vol.effects, t, this.vol.effects ? 0.05 : MUTE_TC);
    this.deskBus!.gain.setTargetAtTime(this.vol.effects * Math.pow(10, FX_TRIM_DB / 20), t, 0.02);
  }

  /** (soundstage) What moves at a place, if anything does: the driver sets it. */
  movingAt?: (at: V3) => Moving | undefined;
  /** (soundstage) Whether a place is in the room the gull is in: the driver sets it. */
  roomed?: (at: V3) => 'same' | 'other' | undefined;
  private top?: (e: number, n: number) => number;

  /** (soundstage) The top of what is drawn at a place, for what stands between a sound and the ear (stage/between.ts); none, and all is clear. */
  setWorld(top?: (e: number, n: number) => number): void {
    this.top = top;
    if (!this.engine) return;
    this.engine.barriers.top = top;
    this.engine.barriers.clear();
  }

  /** (soundstage, D497) Loud things less loud and quiet ones less quiet: for a small speaker, a late hour or a poor ear. */
  setEven(on: boolean): void {
    this.even = on;
    this.applyEven();
  }

  private applyEven(): void {
    const ctx = this.ctx;
    if (!ctx || !this.last || !this.headroom || this.even === !!this.press) return;
    this.last.disconnect();
    this.press?.disconnect();
    this.press = undefined;
    if (this.even) this.last.connect((this.press = evenPress(ctx))).connect(this.headroom);
    else this.last.connect(this.headroom);
  }

  /** (soundstage) How the player listens (Settings: headphones, speakers, one ear). Taken at once, while things sound. */
  setListening(how: Listening): void {
    this.how = how;
    this.applyListening();
  }

  private applyListening(): void {
    if (!this.engine || !this.last || !this.ctx) return;
    this.engine.setListening(this.how);
    const one = this.how === 'one';
    this.last.channelCount = one ? 1 : 2;
    this.last.channelCountMode = one ? 'explicit' : 'max';
    this.last.gain.setTargetAtTime(one ? Math.pow(10, ONE_EAR_DB / 20) : 1, this.ctx.currentTime, 0.02);
  }

  /** (soundstage) The state the mix is in: the driver says it from what the controller knows (stage/states.ts). The pause menu's is its own. */
  setMix(to: MixState): void {
    if (to !== 'paused') this.before = to;
    const s = this.pausedNow ? 'paused' : to;
    if (s === this.state) return;
    const tc = moveTime(this.state, s) / 3;
    this.state = s;
    this.engine?.setMix(s);
    if (this.ctx) this.musicTo(this.ctx.currentTime, tc);
  }

  get mix(): MixState {
    return this.state;
  }

  /** The music's bus: its volume, its share, the state's part, and half of what the ear has closed by. */
  private musicTo(t: number, tc: number): void {
    const g = this.vol.music * MUSIC_BUS_SHARE * Math.pow(10, (MIX[this.state].music + (this.musicShut = (this.engine?.closedDb ?? 0) / 2)) / 20);
    this.musicBus!.gain.setTargetAtTime(g, t, tc);
    this.engine?.setMusicGain(g, t, tc);
  }

  /** (soundstage) How long since a gun or a missile went off (s). */
  get sinceLoud(): number {
    return (this.ctx?.currentTime ?? 0) - this.loudAt;
  }

  /** (mixdown) How long since the mission last gave a cue of its own (s). */
  get sinceCue(): number {
    return (this.ctx?.currentTime ?? 0) - (this.engine?.cueAt ?? -Infinity);
  }

  get inPause(): boolean {
    return this.pausedNow;
  }

  private sync(): void {
    if (this.engine) this.engine.ear = this.ear;
  }

  /** Play an effect; `at` (game position) places it: quieter, duller and wetter with distance, to the left or right. (earshot) `teller`: a place's own sound (game/tellers.ts). */
  play(name: string, at?: V3, gainDb = 0, rate = 1, teller = false): void {
    const ctx = this.ctx;
    if (RECIPES[name]?.group === 'interface') return this.desk(name, gainDb, rate);
    if (!ctx || !this.engine || !RECIPES[name] || ctx.state !== 'running' || this.pausedNow) return;
    if (name === 'band_falter') this.player.bandFalter();
    // (the lead, O-127, D612) What tells the player something (an order done, a delivery, a tag, a rung, seen, lost)
    // is always the effect: at once, at the effects' volume, and what the music steps back for. The score answers it
    // with a sting of its own, in key and on its beat, and stands in for nothing but a file's last word, where the
    // effect of that name is for when the music cannot be heard.
    if (!at && this.player.sting(name, gainDb) && name.startsWith('sting_')) {
      this.caption(name);
      return;
    }
    this.sync();
    if (LOUD.has(name)) this.loudAt = ctx.currentTime;
    this.engine.play(name, at, gainDb, rate, undefined, 0, teller);
  }

  /**
   * (mixdown, O-127) One of the interface's sounds (ui/sounds.ts asks): dry, close, on a bus of its own beside the
   * effects', so that the pause menu has them; at the effects' volume, and silent with the mute. Asked for by the very
   * press that turns the sound on, it waits a moment to be baked.
   */
  desk(name: string, gainDb = 0, rate = 1, until = performance.now() + DESK_WAIT_MS): void {
    if (this.engine && this.deskBus && this.ctx?.state === 'running' && this.engine.play(name, undefined, gainDb, rate, { node: this.deskBus, level: 1 })) this.deskWaits = undefined;
    else this.deskWaits = { name, gainDb, rate, until };
  }

  /** (earshot) What may be wanted soon where the gull is, made in the background: a clock's first stroke is not lost for want of being baked. */
  prepare(names: readonly string[]): void {
    this.store?.warm('fx', names.filter((n) => FX[n]));
  }

  private caption(name: string, at?: About): void {
    const r: Recipe | undefined = RECIPES[name];
    if (!this.onCaption || !r?.caption || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - (this.captioned.get(name) ?? -1e9) < CAPTION_GAP) return;
    this.captioned.set(name, now);
    // (soundstage, D498) And where, for whoever cannot hear which way; what is ahead goes without saying.
    const where = at ? whereSaid(at) : '';
    this.onCaption(where && !r.caption.includes(where) ? `${r.caption}, ${where}` : r.caption);
  }

  /** (jets5) The aircraft of a low pass, every frame (engine.ts setAircraft), and the caption due with them, if one is. */
  setAircraft(jets: readonly AirborneJet[], level: number, water: number, caption?: string): void {
    // None at all is always heard (a file left from the pause menu takes its aircraft with it).
    if (!this.engine || (jets.length && (!this.running || this.pausedNow))) return;
    this.sync();
    this.engine.setAircraft(jets, level, water);
    if (caption) this.onCaption?.(caption);
  }

  // ------------------------------------------------------------------ beds

  /** A bed a mission (the 'loop' event) or the sound board asks for itself: on or off, at a level in dB, a tone. */
  loop(name: string, on: boolean, gainDb = 0, tone?: number): void {
    if (on) this.manual.set(name, { gain: Math.pow(10, gainDb / 20), tone });
    else this.manual.delete(name);
    this.applyBeds();
  }

  /** The soundscape's beds now (soundscape.ts bedsFor), how muffled the world is (Hz), and the kind of place (its hall). */
  setScene(beds: Bed[], airHz = 16000, room: Room = 'open'): void {
    this.scene = beds;
    if (this.engine && this.ctx) {
      this.engine.setAir(airHz);
      this.engine.setRoom(room);
    }
    this.applyBeds();
  }

  /** (soundstage) What a call comes back from here (stage/place.ts facesAbout). */
  setFaces(faces: readonly Face[]): void {
    if (this.engine) this.engine.faces = faces;
  }

  /** The hall by hand (the sound board); the soundscape sets it in play through setScene. */
  setRoom(room: Room): void {
    this.engine?.setRoom(room);
  }

  private applyBeds(): void {
    if (!this.engine) return;
    this.sync();
    const want = [...this.scene, ...[...this.manual].map(([name, b]) => ({ name, ...b }) as Bed)]
      .filter((b) => LOOPS[b.name])
      .map((b) => ({ name: b.name, key: b.key ?? b.name, gain: b.gain, tone: b.tone, at: b.at }));
    this.engine.setBeds(want);
  }

  /** Earlier versions took the rush of air from here; the soundscape drives it now. Kept so callers still work. */
  setWind(_speed: number): void {}
  // ------------------------------------------------------------------ music (sound/music/player.ts)

  /**
   * handoff: (soundstage, for score67) The one door for music in the world: a band, a wireless at a window, a brass
   * band on a steamer. Connect a source to the node this returns and it is heard from `at` (e, n, h) by the stage's
   * rules: which way, how far, what stands between, the place's hall, the music's volume and the mix's state. Call it
   * again with the same key to move it (each frame, for a thing that goes); `dropMusicStand` takes it away. Undefined
   * until sound runs. By default it is whole within 14 m (`ref`) and falls away beyond as everything does; `falls:
   * false` leaves the distance to the caller.
   */
  musicStand(key: string, at: V3, o?: StandOptions): GainNode | undefined {
    if (!this.engine || !this.musicBus) return undefined;
    this.sync();
    return this.engine.stand(key, at, this.musicBus, o);
  }

  dropMusicStand(key: string): void {
    this.engine?.dropStand(key);
  }

  /** The music: 'title', 'results', 'epilogue', or 'mission' and 'chase' (the file's own bed). */
  music(name: string, restS = 0): void {
    this.player.music(name, restS);
  }

  // handoff: (overture) the briefing sheet's own music, and a file's opening at its Ready slip (music/player.ts).
  briefing(file: string): void {
    this.player.briefing(file);
  }
  opening(file: string): void {
    this.player.opening(file);
  }

  /** The operation now (its music bed). */
  setFile(file: string): void {
    this.player.setFile(file);
  }

  /** The alert ladder's rung (the music's tension). */
  setTension(rung: number): void {
    this.player.setTension(rung);
  }

  /**
   * (soundstage) Say where some of the score is in the world, or that it is nowhere now. The player asks for the place
   * when it starts the music there (MusicHost.stand); the place is taken away when nothing has been playing from it for
   * PLACE_IDLE_S, and not sooner: File 2's band plays on through the pause, when nobody says where it is.
   */
  private placeMusic(key: MusicPlace, at?: V3): void {
    const now = this.ctx?.currentTime ?? 0;
    const p = this.places.get(key);
    if (at) {
      if (p && (p.at.e !== at.e || p.at.n !== at.n || p.at.h !== at.h) && this.player.playsAt(key)) this.musicStand(key, at, { falls: false });
      this.places.set(key, { at, up: now });
    } else if (p) {
      if (this.player.playsAt(key)) p.up = now;
      else if (now - p.up > PLACE_IDLE_S) {
        this.dropMusicStand(key);
        this.places.delete(key);
      }
    }
  }

  /** File 2's band: how near the listener is to it (0 to 1), or undefined for music everywhere; and where it plays. */
  setMusicSource(near: number | undefined, at?: V3): void {
    this.placeMusic('parade', at);
    this.player.setMusicSource(near);
  }

  /**
   * Gull Britannia: (the lead, O-82) the clock the music is played on (s), for what is drawn in time with it (the
   * band on the bandstand), or undefined while no sound runs: whoever asks then keeps time by a clock of their own.
   */
  musicClock(): number | undefined {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return undefined;
    // What is heard now was scheduled this long ago.
    return ctx.currentTime - (ctx.outputLatency || 0);
  }

  /** The garrison's folk ensemble on the bandstand: how near the listener is (0 to 1), and where it plays. */
  setFolkBand(near: number, at?: V3): void {
    this.placeMusic('bandstand', near > 0 ? at : undefined);
    this.player.onCaption = this.onCaption;
    this.player.setFolkBand(near);
    this.engine?.setBandPresent(this.player.folkPresent());
  }

  /**
   * (agent score67) A wireless in the scene: how near the nearest set is (0 to 1), which side it is on (-1 to 1), and
   * (soundstage) where it is: it is then heard from there by the stage's rules, and the side is not used.
   */
  setWireless(near: number, pan: number, at?: V3): void {
    this.placeMusic('wireless', near > 0 ? at : undefined);
    this.player.onCaption = this.onCaption;
    this.player.setWireless(near, pan);
  }

  /** (agent score67) A turn's or a place's few bars (scoreWatch.ts), if the score has rested; and its giving way. */
  entry(name: string): boolean {
    return this.player.entry(name);
  }
  giveWay(): void {
    this.player.giveWay();
  }

  /** (agent score67) One of the score's figures by name; false when the music is off, or it is too soon. */
  figure(name: Parameters<MusicPlayer['figure']>[0], gainDb = 0): boolean {
    return this.player.figure(name, gainDb);
  }

  /** The end of an operation: the beds stop, and the music has its sting and then the review's music. */
  finish(outcome: 'complete' | 'compromised', missionId: string, carried = false): void {
    this.stopAll();
    this.player.finish(outcome, missionId, carried);
  }

  /** In the pause menu: effects and beds fall silent; the music carries on quietly. */
  setPaused(paused: boolean): void {
    this.pausedNow = paused;
    this.player.setPaused(paused);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.fxBus!.gain.setTargetAtTime(paused ? 0 : this.vol.effects, t, 0.08);
    this.setMix(paused ? 'paused' : this.before);
    this.musicTo(t, 0.2);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const w = this.deskWaits;
    if (w) {
      this.deskWaits = undefined;
      if (performance.now() < w.until) this.desk(w.name, w.gainDb, w.rate, w.until);
    }
    // The beds' scattered one-shots, and sounds waiting to be baked.
    if (!this.pausedNow) this.engine?.tick();
    // (soundstage) The score steps back under a jet as the harbour does, half as far, and comes back with it.
    if (Math.abs((this.engine?.closedDb ?? 0) / 2 - this.musicShut) > 0.2) this.musicTo(now, 0.05);
    this.player.schedule(now);
  }

  /** Counts for tests and the sound board: one-shots sounding, beds playing, nodes alive and the most at once. */
  stats(): { mix: MixState; /** Ways looked along for what stands between, since sound began. */ rays: number; voices: number; beds: number; nodes: number; peakNodes: number; bedNames: string[]; track: string; baked: number; waiting: number; bytes: number; longestBakeMs: number; longestMainMs: number; room: string; music: MusicStats } {
    const e = this.engine;
    const s = this.store;
    const music = this.player.stats();
    return {
      mix: this.state,
      rays: e?.barriers.rays ?? 0,
      voices: e?.voicesNow ?? 0,
      beds: e?.bedCount ?? 0,
      nodes: (this.synth?.alive ?? 0) + (e?.alive ?? 0) + music.nodes,
      peakNodes: (this.synth?.peakAlive ?? 0) + (e?.peakAlive ?? 0),
      bedNames: e?.bedList ?? [],
      track: this.player.trackNow,
      baked: s?.jobs ?? 0,
      waiting: s?.waiting ?? 0,
      bytes: s?.bytes ?? 0,
      longestBakeMs: s?.longestBakeMs ?? 0,
      longestMainMs: s?.longestMainMs ?? 0,
      room: e?.roomNow ?? 'open',
      music,
    };
  }

  stopAll(): void {
    this.manual.clear();
    this.scene = [];
    this.engine?.stopAll();
  }

  dispose(): void {
    if (this.timer) clearInterval(this.timer);
    this.player.dispose();
    this.store?.dispose();
    void this.ctx?.close();
  }
}

/** Every name that is baked from code (the rest are synthesised live: the music's stings and the band). */
export const BAKED = Object.keys(FX);
export const BEDS_AS_CODE = Object.keys(BED_DEFS);
