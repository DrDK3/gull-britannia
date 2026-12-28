/**
 * The beds as code. A bed is layers of texture, each a seamless loop baked once at a low rate and played round by the
 * engine through a live filter (its tone), and one-shots scattered through it from the effects' takes, sometimes in
 * bursts. The layers of one bed have lengths that share no small factor, so the whole never comes round again in a
 * way an ear can catch, and every layer carries a slow wander of its own. Pure: the worker bakes the textures, the
 * engine (app/audio.ts) and the scene renderer (tools/foley/scene.ts) play them by the same rules.
 */
import type { Baked } from './bake';
import { brown, filter, mixInto, pink, rmsOf, scale, shape, soften, white, wander, type Buf } from './dsp';
import { bubbles, grains, knock, type Material } from './physical';
import { between, near, rng, seedOf, type Rng } from './rng';
import { lap } from './defs/water';
import { engine } from './defs/machines';

/** A loop's texture: made a little long, then its end crossfaded into its start. */
export interface Texture {
  /** Length of the loop (s). */
  len: number;
  sr: number;
  stereo?: boolean;
  make(sr: number, r: Rng, n: number): Buf | [Buf, Buf];
}

/** A layer of a bed: a texture at a level (dB, relative to the texture's own −8 dBFS RMS), through a filter that follows the tone. */
export interface BedLayer {
  tex: string;
  db: number;
  /** Level at tone 1, if it changes with tone. */
  dbTone?: number;
  filter?: { type: 'lowpass' | 'highpass' | 'bandpass'; f: number; fTone?: number; q?: number };
  /** Play rate at tone 1 (an engine's speed); 1 at tone 0. */
  rateTone?: number;
}

/** One-shots scattered through a bed. */
export interface BedEvent {
  name: string;
  /** Seconds between one and the next (or between bursts). */
  every: [number, number];
  gainDb: number;
  rate?: [number, number];
  /** Several at once, `gap` apart (a dog barking twice, gulls answering). */
  burst?: [number, number];
  gap?: [number, number];
  /** How far left or right each may sit (0 to 1). */
  pan?: number;
  /** Only above this tone (halyards in a breeze). */
  toneMin?: number;
  /**
   * (the lead, O-80) Calls come in spells with silences between (seconds on, seconds off), and through a spell they
   * come from one side: a bird calls a while from where it sits, a man hammers a while, and then there is quiet.
   * Without this a bed is busy at one rate for ever, which is what made the harbour tiring to listen to.
   */
  spell?: { on: [number, number]; off: [number, number] };
  /** (habitat) A spell is one creature's (or one man's): the same distance and pitch through it, not only the same side. */
  one?: boolean;
  /** (habitat) The members of a burst are in different places (gulls answering one another). */
  apart?: boolean;
  /** (habitat) How likely a spell is on as the bed begins (0 to 1), so that a place is known as the gull comes to it. */
  greet?: number;
  /** (habitat) Only up to this tone. */
  toneMax?: number;
  /** Each sounds from somewhere between these distances (m): quieter and duller the further off (farGain, mix.ts airAt). */
  far?: [number, number];
}

/** How loud a bed's scattered sound is from `d` m, 1 at the nearest it comes (`near` m): half the open air's law, since these are far sounds already. */
export function farGain(d: number, near: number): number {
  return d <= near ? 1 : Math.pow(near / d, 0.6);
}

/** A distance for a scattered sound: as likely between 10 and 20 m as between 100 and 200 (`u` 0 to 1). */
export function farAt(far: [number, number], u: number): number {
  return far[0] * Math.pow(far[1] / far[0], u);
}

export interface BedDef {
  layers: BedLayer[];
  events?: BedEvent[];
}

/** Texture level: every texture is baked to this RMS (dBFS). */
export const TEXTURE_RMS_DB = -8;
const XFADE = 0.25;
/** (habitat) How long a gust takes from one ear's side to the other's (s): thirty metres of air going by at a breeze's speed. */
const LAG_S = 0.6;

/** Two pink noises that differ (a stereo field). */
function pair(n: number, r: Rng, make: (n: number, r: Rng) => Buf): [Buf, Buf] {
  return [make(n, r), make(n, r)];
}

/** Multiply by a slow wander between `lo` and 1. */
function drift(b: Buf, sr: number, hz: number, lo: number, r: Rng): Buf {
  const w = wander(b.length, sr, hz, r);
  for (let i = 0; i < b.length; i++) b[i] = b[i]! * (lo + (1 - lo) * w[i]!);
  return b;
}

/** Water lapping: laps scattered through a slosh, left and right. */
function lapping(sr: number, r: Rng, n: number, rate: number): [Buf, Buf] {
  const out: [Buf, Buf] = [new Float32Array(n), new Float32Array(n)];
  const secs = n / sr;
  for (let t = between(r, 0, 0.3); t < secs; t += between(r, 0.3, 1.3) / rate) {
    const l = lap(sr, r);
    const p = r();
    mixInto(out[0], l, t * sr, Math.sqrt(1 - p) * between(r, 0.4, 1));
    mixInto(out[1], l, t * sr, Math.sqrt(p) * between(r, 0.4, 1));
  }
  for (const c of out) {
    const slosh = brown(n, r);
    soften(slosh, sr, 300);
    drift(slosh, sr, 0.25, 0.2, r);
    mixInto(c, slosh, 0, 0.35);
  }
  return out;
}

/** (the lead, O-80) The water's slow slosh against a wall, with no lap in it: the laps are scattered one at a time (bed_water), so none comes round with the loop. */
function sloshing(sr: number, r: Rng, n: number): [Buf, Buf] {
  const out = pair(n, r, brown);
  for (const c of out) {
    soften(c, sr, 300);
    drift(c, sr, 0.25, 0.2, r);
  }
  return out;
}

/**
 * The town: a murmur of streets too far off to be anything. (habitat) It had snatches of talk in it, the same ten or
 * so every eleven seconds: they are gone (a voice is a scattered `voice_far`), and what is left is the band that
 * voices, tyres and doors make together, swelling a little at two rates, with nothing in it to know again.
 */
function murmur(sr: number, r: Rng, n: number): [Buf, Buf] {
  const out = pair(n, r, brown);
  for (const c of out) {
    filter(c, sr, 'bp', 240, 0.6);
    drift(c, sr, 0.2, 0.6, r);
    const speech = pink(n, r);
    filter(speech, sr, 'bp', 620, 0.8);
    drift(speech, sr, 1.1, 0.75, r);
    mixInto(c, speech, 0, 0.06);
  }
  return out;
}

/**
 * Air moving: noise with a slow wander (wind), its depth `lo`. (habitat) The gusts travel: the wander reaches the right
 * ear `LAG_S` after the left, where both ears had it at once and the wind only swelled in place.
 */
function moving(sr: number, r: Rng, n: number, colour: 'brown' | 'pink' | 'white', hz: number, lo: number): [Buf, Buf] {
  const make = colour === 'brown' ? brown : colour === 'pink' ? pink : white;
  const out = pair(n, r, make);
  const lag = Math.round(LAG_S * sr);
  const w = wander(n + lag, sr, hz, r);
  out.forEach((c, side) => {
    const own = wander(n, sr, hz * 2.3, r);
    const from = side ? 0 : lag;
    for (let i = 0; i < n; i++) c[i] = c[i]! * (lo + (1 - lo) * (0.7 * w[i + from]! + 0.3 * own[i]!));
  });
  return out;
}

/** Wind singing in wires: narrow bands of noise that come and go (Aeolian tones). */
function wires(sr: number, r: Rng, n: number): Buf {
  const out = new Float32Array(n);
  for (const f of [610, 925, 1340, 1810]) {
    const w = white(n, r);
    filter(w, sr, 'bp', f * near(r, 1, 0.03), 40);
    drift(w, sr, between(r, 0.15, 0.4), 0, r);
    mixInto(out, w, 0, between(r, 0.5, 1));
  }
  return out;
}

/** A hull's hum: the auxiliary's beat, the mains' 50 Hz and its harmonic, the steel's rumble. */
function hum(sr: number, r: Rng, n: number): Buf {
  const out = engine(sr, r, n / sr, () => 25, 70, 6, 0.1);
  scale(out, 0.3);
  for (let i = 0; i < n; i++) out[i] = out[i]! + 0.15 * Math.sin((2 * Math.PI * 50 * i) / sr) + 0.08 * Math.sin((2 * Math.PI * 100 * i) / sr + 1);
  const b = brown(n, r);
  soften(b, sr, 200);
  mixInto(out, drift(b, sr, 0.1, 0.5, r), 0, 0.5);
  return out;
}

/** Mud at low water: thousands of tiny pops and ticks. */
function crackle(sr: number, r: Rng, n: number): [Buf, Buf] {
  const out: [Buf, Buf] = [new Float32Array(n), new Float32Array(n)];
  const secs = n / sr;
  for (const c of out) {
    bubbles(c, sr, r, 0, secs - 0.05, Math.round(secs * 25), 1800, 6500, 0.15, 6, 0.3);
    grains(c, sr, r, 0, secs - 0.02, Math.round(secs * 40), 3000, 9000, 0.08, 0.002, 2);
  }
  return out;
}

/** Paddle floats slapping in turn and the water churned. */
function paddles(sr: number, r: Rng, n: number): Buf {
  const out = brown(n, r);
  filter(out, sr, 'bp', 450, 0.8);
  scale(out, 0.5);
  const secs = n / sr;
  const beat = 1 / 1.6;
  for (let t = 0; t < secs - 0.3; t += beat * near(r, 1, 0.05)) {
    const s = white(Math.ceil(0.25 * sr), r);
    filter(s, sr, 'bp', between(r, 500, 900), 0.8);
    shape(s, sr, 0.005, 0.07);
    mixInto(out, s, t * sr, between(r, 0.5, 1));
    bubbles(out, sr, r, t + 0.02, t + 0.3, 8, 300, 1200, 0.15);
  }
  return out;
}

/** Track links over the sprockets and rollers: a clatter at the track's pitch. */
function tracks(sr: number, r: Rng, n: number): Buf {
  const LINKS: Material = { modes: [{ f: 900, tau: 0.02, amp: 1 }, { f: 1700, tau: 0.015, amp: 0.6 }, { f: 2900, tau: 0.01, amp: 0.3 }], grit: 0.3, hard: 0.9 };
  const out = brown(n, r);
  soften(out, sr, 250);
  scale(out, 0.6);
  const secs = n / sr;
  for (let t = 0; t < secs - 0.1; t += (1 / 7.5) * near(r, 1, 0.1)) mixInto(out, knock(sr, 0.08, LINKS, 1, r), t * sr, between(r, 0.3, 1));
  return out;
}

/** A helicopter's blades slapping the air, twelve to the second, and its radial engine's drone. */
function blades(sr: number, r: Rng, n: number): Buf {
  const out = engine(sr, r, n / sr, () => 70, 90, 14, 0.1);
  scale(out, 0.35);
  const secs = n / sr;
  for (let t = 0; t < secs - 0.06; t += 1 / 12) {
    const s = pink(Math.ceil(0.06 * sr), r);
    filter(s, sr, 'bp', 500, 0.7);
    shape(s, sr, 0.004, 0.018);
    mixInto(out, s, t * sr, near(r, 1, 0.1));
  }
  return out;
}

/** Leaves in a breeze: a rustle that comes in gusts. */
function leaves(sr: number, r: Rng, n: number): [Buf, Buf] {
  const out = moving(sr, r, n, 'white', 0.3, 0);
  for (const c of out) {
    filter(c, sr, 'hp', 2200, 0.7);
    grains(c, sr, r, 0, n / sr - 0.02, Math.round((n / sr) * 30), 2500, 8000, 0.1, 0.004);
  }
  return out;
}

/** (habitat) Long grass in the wind: a dry hiss in short waves, softer and lower than leaves, with stems brushing. */
function grass(sr: number, r: Rng, n: number): [Buf, Buf] {
  const out = moving(sr, r, n, 'pink', 0.55, 0.15);
  for (const c of out) {
    filter(c, sr, 'bp', 3400, 0.45);
    grains(c, sr, r, 0, n / sr - 0.02, Math.round((n / sr) * 22), 2500, 9000, 0.05, 0.006);
  }
  return out;
}

/** The stream past a buoy: gurgles and a chuckle of bubbles. */
function stream(sr: number, r: Rng, n: number): Buf {
  const out = brown(n, r);
  filter(out, sr, 'bp', 350, 1);
  drift(out, sr, 0.8, 0.3, r);
  bubbles(out, sr, r, 0, n / sr - 0.1, Math.round((n / sr) * 18), 350, 1400, 0.25, 4, 0.15);
  return out;
}

/**
 * (jets5) A jet's low end: what is left of it two kilometres off. Taken off under 60 Hz, which small speakers do not play
 * and which would only push the sound that is heard down under the compressor, and never quite steady (the air between).
 */
function jetRumble(sr: number, r: Rng, n: number): Buf {
  const out = brown(n, r);
  filter(out, sr, 'hp', 115, 0.8);
  filter(out, sr, 'lp', 600, 0.6);
  drift(out, sr, 1.7, 0.45, r);
  return drift(out, sr, 0.35, 0.7, r);
}

/** (jets5) A compressor: three rows of blades close to one another in pitch, their beats, and the hiss of the intake about them. */
function jetWhine(sr: number, r: Rng, n: number): Buf {
  const out = new Float32Array(n);
  // Whole numbers of cycles in the loop's length less its crossfade, or the notes would jump where it comes round.
  const secs = (n - Math.round(XFADE * sr)) / sr;
  for (const [f, a] of [[1510, 1], [1548, 0.45], [2310, 0.5], [3040, 0.22]] as const) {
    const hz = Math.round(f * secs) / secs;
    const w = wander(n, sr, 6, r);
    const ph = r() * 6.28;
    for (let i = 0; i < n; i++) out[i] = out[i]! + a * (0.8 + 0.2 * w[i]!) * Math.sin((2 * Math.PI * hz * i) / sr + ph);
  }
  const h = white(n, r);
  filter(h, sr, 'bp', 1900, 1.6);
  return mixInto(out, h, 0, 1.6);
}

/**
 * (jets5) The jet itself: noise through the middle of the ear's range, tearing. The tearing is the noise's own level
 * thrown about some forty times a second with a sharp front to each throw, and sparse one-sided cracks, pressed under a
 * ceiling so that they are texture and not spikes (O-82: the peaks once held the whole pass 11 dB down).
 */
function jetRoar(sr: number, r: Rng, n: number): Buf {
  const out = pink(n, r);
  filter(out, sr, 'hp', 130, 0.7);
  const body = brown(n, r);
  filter(body, sr, 'bp', 420, 0.6);
  mixInto(out, body, 0, 0.6);
  // The hiss at the top of it, which only a near one has (the air takes it first).
  const hiss = white(n, r);
  filter(hiss, sr, 'hp', 1800, 0.6);
  mixInto(out, hiss, 0, 0.28);
  const w = wander(n, sr, 43, r);
  for (let i = 0; i < n; i++) out[i] = out[i]! * (0.62 + 0.5 * Math.max(0, w[i]!) ** 2 + 0.2 * w[i]!);
  for (let i = 0; i < n; i++) {
    if (r() >= 0.002) continue;
    const a = 0.5 + r();
    for (let j = 0; j < 14 && i + j < n; j++) out[i + j] = out[i + j]! + a * Math.exp(-j / 4);
  }
  filter(out, sr, 'hp', 110, 0.7);
  const ceil = 1.7 * rmsOf(out);
  for (let i = 0; i < n; i++) out[i] = ceil * Math.tanh(out[i]! / ceil);
  return out;
}

const eng = (len: number, sr: number, fire: number, pipe: number, cyl: number, rough: number): Texture => ({ len, sr, make: (s, r, n) => engine(s, r, n / s, () => fire * near(r, 1, 0.01), pipe, cyl, rough) });
const air = (len: number, sr: number, colour: 'brown' | 'pink' | 'white', hz: number, lo: number): Texture => ({ len, sr, stereo: true, make: (s, r, n) => moving(s, r, n, colour, hz, lo) });

export const TEXTURES: Record<string, Texture> = {
  slosh: { len: 11.9, sr: 8000, stereo: true, make: (s, r, n) => sloshing(s, r, n) },
  lapping_hull: { len: 7.9, sr: 11025, make: (s, r, n) => lapping(s, r, n, 0.8)[0] },
  murmur: { len: 11.3, sr: 11025, stereo: true, make: (s, r, n) => murmur(s, r, n) },
  wind_lo: air(12.7, 8000, 'brown', 0.12, 0.25),
  wind_hi: air(8.9, 32000, 'white', 0.3, 0.1),
  // (habitat) The wind's air: what a gust has above 3 kHz.
  wind_top: air(7.7, 32000, 'pink', 0.45, 0.05),
  grass: { len: 8.3, sr: 32000, stereo: true, make: (s, r, n) => grass(s, r, n) },
  air: { len: 4.3, sr: 22050, make: (s, r, n) => drift(white(n, r), s, 2, 0.75, r) },
  wires: { len: 10.1, sr: 16000, make: (s, r, n) => wires(s, r, n) },
  hum: { len: 6.1, sr: 8000, make: (s, r, n) => hum(s, r, n) },
  crackle: { len: 7.9, sr: 32000, stereo: true, make: (s, r, n) => crackle(s, r, n) },
  hush: air(10.7, 8000, 'brown', 0.08, 0.5),
  howl: air(11.9, 11025, 'brown', 0.09, 0.15),
  howl_hi: air(7.3, 16000, 'white', 0.2, 0.05),
  gen: eng(2.0, 11025, 30, 110, 6, 0.12),
  gen_b: eng(2.9, 11025, 30, 95, 6, 0.15),
  paddles: { len: 7.3, sr: 11025, make: (s, r, n) => paddles(s, r, n) },
  paddle_engine: eng(3.7, 8000, 9, 80, 2, 0.1),
  dmu: eng(3.1, 11025, 42, 140, 6, 0.12),
  launch: eng(2.3, 11025, 55, 180, 4, 0.15),
  wash: air(6.7, 32000, 'brown', 0.4, 0.4),
  motor: { len: 3.7, sr: 16000, make: (s, r, n) => { const e = engine(s, r, n / s, () => 180, 700, 2, 0.05); const h = white(n, r); filter(h, s, 'hp', 4500); return mixInto(e, h, 0, 0.15); } },
  tank: eng(3.3, 11025, 32, 70, 12, 0.25),
  tracks: { len: 2.6, sr: 16000, make: (s, r, n) => tracks(s, r, n) },
  heli: { len: 2.5, sr: 11025, make: (s, r, n) => blades(s, r, n) },
  // handoff: (floats) The courier seaplane's nine-cylinder radial, ticking over at 700 turns a minute (52 firings a second)
  // and at 2,200 flat out; its propeller tearing the air; the water under two floats.
  radial: eng(3.4, 11025, 52, 105, 9, 0.3),
  airscrew: air(5.9, 16000, 'pink', 2.2, 0.55),
  floats_run: air(4.7, 32000, 'white', 1.4, 0.35),
  // (jets5) A low pass (jets.ts): each aircraft plays all three, from its own place in each.
  jet_rumble: { len: 9.7, sr: 8000, make: (s, r, n) => jetRumble(s, r, n) },
  jet_whine: { len: 5.3, sr: 22050, make: (s, r, n) => jetWhine(s, r, n) },
  jet_roar: { len: 7.9, sr: 22050, make: (s, r, n) => jetRoar(s, r, n) },
  drum: eng(2.1, 11025, 60, 120, 2, 0.2),
  car: eng(2.7, 11025, 35, 110, 4, 0.15),
  tyres: air(5.3, 11025, 'pink', 0.6, 0.6),
  leaves: { len: 9.3, sr: 32000, stereo: true, make: (s, r, n) => leaves(s, r, n) },
  stream: { len: 6.9, sr: 16000, make: (s, r, n) => stream(s, r, n) },
};

export const BED_DEFS: Record<string, BedDef> = {
  // (the lead, O-80) The water's edge: a low slosh, and laps one at a time from along the wall, some near, most not.
  // It was two loops of laps at −14 and −18 dB, heard from any height over any water.
  bed_water: {
    layers: [{ tex: 'slosh', db: -29, dbTone: -24 }],
    events: [
      { name: 'lap', every: [0.8, 2.8], gainDb: -6, rate: [0.8, 1.25], pan: 0.9, far: [4, 45] },
      { name: 'lap', every: [1.5, 5], gainDb: -4, rate: [0.7, 1.1], pan: 0.9, far: [3, 18], spell: { on: [6, 20], off: [8, 30] } },
      { name: 'plop', every: [12, 40], gainDb: -12, rate: [0.8, 1.3], pan: 0.9, far: [5, 40] },
    ],
  },
  // Open water under a low gull: the wavelets' wash, and a lap now and then in a breeze.
  bed_river: {
    layers: [{ tex: 'wash', db: -35, dbTone: -24, filter: { type: 'bandpass', f: 450, fTone: 1100, q: 0.5 } }],
    events: [{ name: 'lap', every: [3, 10], gainDb: -18, rate: [0.9, 1.4], pan: 0.9, far: [10, 60], toneMin: 0.25 }],
  },
  bed_town: {
    layers: [{ tex: 'murmur', db: -22, dbTone: -18 }],
    events: [
      { name: 'boot', every: [1.5, 5], gainDb: -10, rate: [0.9, 1.1], burst: [2, 6], gap: [0.45, 0.6], pan: 0.8, far: [5, 40], spell: { on: [6, 18], off: [8, 35] }, one: true },
      { name: 'door_far', every: [9, 28], gainDb: 0, pan: 0.8, far: [10, 60] },
      { name: 'voice_far', every: [3, 10], gainDb: 0, pan: 0.8, far: [8, 50], spell: { on: [10, 35], off: [8, 30] } },
      // (habitat) A second set of feet and of talkers where it is crowded, and not in a lane.
      { name: 'boot', every: [2, 6], gainDb: -12, rate: [0.92, 1.12], burst: [3, 7], gap: [0.42, 0.56], pan: 0.9, far: [6, 40], spell: { on: [8, 25], off: [6, 25] }, one: true, toneMin: 0.7 },
      { name: 'voice_far', every: [2.5, 8], gainDb: -1, pan: 0.9, far: [10, 60], spell: { on: [12, 35], off: [6, 25] }, toneMin: 0.7 },
      { name: 'dog_far', every: [25, 70], gainDb: 0, burst: [1, 3], gap: [0.35, 0.6], pan: 0.9, far: [30, 150] },
      { name: 'cart_far', every: [30, 80], gainDb: 0, pan: 0.7, far: [20, 80] },
      { name: 'car_far', every: [14, 40], gainDb: 0, pan: 0.7, far: [20, 100] },
    ],
  },
  bed_wind: {
    layers: [
      { tex: 'wind_lo', db: -20, dbTone: -8, filter: { type: 'bandpass', f: 300, fTone: 800, q: 0.6 } },
      { tex: 'wind_hi', db: -34, dbTone: -18, filter: { type: 'bandpass', f: 1400, fTone: 2600, q: 1.2 } },
      { tex: 'wind_top', db: -46, dbTone: -28, filter: { type: 'highpass', f: 3500, fTone: 2800, q: 0.6 } },
    ],
    // (habitat) Gusts that go by, from either side.
    events: [{ name: 'wind_gust', every: [9, 32], gainDb: -9, rate: [0.8, 1.2], pan: 0.4, far: [10, 60], toneMin: 0.12 }],
  },
  bed_air: { layers: [{ tex: 'air', db: -32, dbTone: -10, filter: { type: 'bandpass', f: 350, fTone: 1750, q: 0.6 } }] },
  bed_rigging: {
    layers: [{ tex: 'wires', db: -30, dbTone: -20, rateTone: 1.25 }],
    events: [
      { name: 'halyard', every: [0.9, 3.5], gainDb: -6, rate: [0.8, 1.3], pan: 0.8, far: [10, 80] },
      { name: 'creak', every: [3, 8], gainDb: -6, rate: [0.8, 1.2], pan: 0.6 },
    ],
  },
  bed_gulls: {
    layers: [],
    events: [
      // (the lead, O-80) One gull calls a while from somewhere and stops; a few answer now and then; and there is quiet between.
      { name: 'gull_far', every: [2.5, 8], gainDb: -2, rate: [0.85, 1.2], pan: 0.9, far: [40, 300], spell: { on: [8, 28], off: [14, 60] }, one: true },
      { name: 'gull_far', every: [20, 60], gainDb: -3, rate: [0.9, 1.15], burst: [2, 4], gap: [0.3, 0.9], apart: true, pan: 0.9, far: [60, 250] },
      { name: 'gull_mew', every: [8, 25], gainDb: -14, rate: [0.9, 1.1], pan: 0.9, far: [15, 80], spell: { on: [10, 30], off: [30, 90] }, one: true },
    ],
  },
  bed_hull: {
    layers: [{ tex: 'hum', db: -18 }, { tex: 'lapping_hull', db: -26, filter: { type: 'lowpass', f: 500 } }],
    events: [
      { name: 'drip', every: [2, 8], gainDb: -6, rate: [0.8, 1.3], pan: 0.7 },
      { name: 'pump', every: [9, 22], gainDb: -6, pan: 0.4 },
      { name: 'creak', every: [6, 14], gainDb: -10, rate: [0.7, 0.9], pan: 0.7 },
      { name: 'lap_hull', every: [2, 5], gainDb: -10, pan: 0.6 },
    ],
  },
  bed_mud: {
    layers: [{ tex: 'crackle', db: -26 }],
    events: [
      { name: 'mud_pop', every: [0.5, 2.5], gainDb: -8, rate: [0.7, 1.5], pan: 0.8, far: [2, 20] },
      { name: 'tap', every: [4, 12], gainDb: -10, rate: [0.9, 1.1], burst: [2, 5], gap: [0.3, 0.5], pan: 0.5, far: [20, 90], spell: { on: [10, 30], off: [25, 70] } },
      { name: 'drip', every: [3, 9], gainDb: -10, rate: [0.8, 1.4], pan: 0.8 },
    ],
  },
  bed_search: {
    layers: [],
    events: [
      { name: 'whistle_far', every: [9, 26], gainDb: -4, rate: [0.95, 1.05], pan: 0.8 },
      { name: 'boot', every: [1.5, 4], gainDb: -12, rate: [0.9, 1.1], burst: [3, 8], gap: [0.45, 0.6], pan: 0.7 },
      { name: 'shout_far', every: [8, 20], gainDb: -6, pan: 0.8 },
    ],
  },
  bed_boots: { layers: [], events: [{ name: 'boot', every: [0.45, 0.7], gainDb: -6, rate: [0.9, 1.1], pan: 0.3 }] },
  bed_boots_steel: { layers: [], events: [{ name: 'boot_steel', every: [0.45, 0.75], gainDb: -6, rate: [0.9, 1.1], pan: 0.3 }] },
  bed_fog: { layers: [{ tex: 'hush', db: -24, filter: { type: 'lowpass', f: 220 } }], events: [{ name: 'fog_signal', every: [20, 32], gainDb: -4 }] },
  bed_gale: {
    layers: [
      { tex: 'howl', db: -12, dbTone: 0, filter: { type: 'bandpass', f: 380, fTone: 700, q: 2.5 } },
      { tex: 'howl_hi', db: -30, dbTone: -18, filter: { type: 'bandpass', f: 900, fTone: 1500, q: 6 } },
    ],
  },
  src_sub: { layers: [{ tex: 'gen', db: -18, rateTone: 1.4, filter: { type: 'lowpass', f: 400, fTone: 900 } }, { tex: 'gen_b', db: -24, rateTone: 1.4 }] },
  src_paddles: {
    layers: [
      { tex: 'paddles', db: -32, dbTone: -16, rateTone: 1.3 },
      { tex: 'paddle_engine', db: -22, dbTone: -18, rateTone: 1.3 },
    ],
    events: [{ name: 'chain', every: [5, 11], gainDb: -8, rate: [0.9, 1.1] }],
  },
  src_diesel: { layers: [{ tex: 'dmu', db: -18, dbTone: -14, rateTone: 2, filter: { type: 'lowpass', f: 600, fTone: 2000 } }] },
  src_launch: { layers: [{ tex: 'launch', db: -18, dbTone: -15, rateTone: 1.6, filter: { type: 'lowpass', f: 600, fTone: 1500 } }, { tex: 'wash', db: -60, dbTone: -22, filter: { type: 'bandpass', f: 700, q: 0.8 } }] },
  src_motor: { layers: [{ tex: 'motor', db: -24 }] },
  src_buoy: {
    layers: [{ tex: 'stream', db: -30 }],
    // (the lead, O-80) The swell rings it when it will: it rang every five seconds, at −4 dB.
    events: [{ name: 'bell_buoy', every: [9, 26], gainDb: -11, rate: [0.97, 1.03] }],
  },
  src_tank: {
    layers: [
      { tex: 'tank', db: -16, dbTone: -16, rateTone: 1.5, filter: { type: 'lowpass', f: 500, fTone: 1200 } },
      { tex: 'tracks', db: -40, dbTone: -20, rateTone: 1.6 },
    ],
    events: [{ name: 'track_squeal', every: [3, 9], gainDb: -6, rate: [0.9, 1.1], toneMin: 0.2 }],
  },
  src_heli: { layers: [{ tex: 'heli', db: -14, rateTone: 1.08 }] },
  // handoff: (floats) her engine by its throttle (tone), and her floats by her speed on the water.
  src_seaplane: {
    layers: [
      { tex: 'radial', db: -21, dbTone: -13, rateTone: 2.6, filter: { type: 'lowpass', f: 520, fTone: 2600 } },
      { tex: 'airscrew', db: -60, dbTone: -19, filter: { type: 'bandpass', f: 260, fTone: 620, q: 0.8 } },
    ],
  },
  src_floats: {
    layers: [{ tex: 'floats_run', db: -46, dbTone: -20, filter: { type: 'bandpass', f: 900, fTone: 2600, q: 0.6 } }],
    events: [{ name: 'lap_hull', every: [0.35, 1.1], gainDb: -7, rate: [0.9, 1.5], pan: 0.3 }],
  },
  // (jets5) One aircraft standing still, for the sound board and the film (tone: far off to overhead). In play the engine
  // flies each aircraft by itself (engine.ts setAircraft, by jets.ts hearJet).
  src_jet: {
    layers: [
      { tex: 'jet_rumble', db: -24, dbTone: -17 },
      { tex: 'jet_whine', db: -60, dbTone: -25 },
      { tex: 'jet_roar', db: -60, dbTone: -9, filter: { type: 'lowpass', f: 600, fTone: 12000 } },
    ],
  },
  src_boom: { layers: [{ tex: 'drum', db: -20 }], events: [{ name: 'boom_chain', every: [1.2, 1.6], gainDb: -6 }] },
  // New beds (foley): the road's traffic near the gull, halyards at the moorings, trees, the stream under a buoy, the
  // yard at Sandquay, the station at Kingswear, the garrison's posts.
  src_road: { layers: [{ tex: 'car', db: -20, dbTone: -16, rateTone: 1.8, filter: { type: 'lowpass', f: 700, fTone: 1800 } }, { tex: 'tyres', db: -50, dbTone: -24, filter: { type: 'bandpass', f: 700, q: 0.7 } }] },
  bed_halyards: {
    layers: [],
    events: [
      // (the lead, O-80) Rope on a wooden mast, in a breeze of five knots and more, in gusts with quiet between. It was
      // a shackle's ring every two seconds wherever a boat lay within 70 m: the owner's "bells constantly dominating".
      { name: 'halyard', every: [1.2, 5], gainDb: -3, rate: [0.8, 1.3], pan: 0.9, toneMin: 0.25, far: [12, 90], spell: { on: [6, 22], off: [8, 35] } },
      { name: 'rope_creak', every: [7, 20], gainDb: -6, rate: [0.8, 1.2], pan: 0.8, far: [6, 40] },
      { name: 'lap_hull', every: [2.5, 8], gainDb: -5, rate: [0.8, 1.2], pan: 0.9, far: [6, 40] },
    ],
  },
  bed_trees: { layers: [{ tex: 'leaves', db: -36, dbTone: -22 }] },
  // ---------------------------------------------------------------- (habitat) the kinds of place (soundscape.ts habitats)
  bed_gardens: {
    layers: [],
    events: [
      { name: 'sparrow', every: [2.5, 7], gainDb: 0, rate: [0.92, 1.08], pan: 0.9, far: [15, 90], spell: { on: [12, 35], off: [10, 45] }, greet: 0.75 },
      { name: 'blackbird', every: [5, 9.5], gainDb: 3, rate: [0.95, 1.05], pan: 0.9, far: [25, 160], spell: { on: [30, 80], off: [20, 75] }, one: true, greet: 0.7 },
      { name: 'wood_pigeon', every: [2.9, 3.6], gainDb: 2, rate: [0.95, 1.06], pan: 0.9, far: [40, 250], spell: { on: [9, 17], off: [25, 90] }, one: true },
      { name: 'dog_far', every: [2, 6], gainDb: 1, rate: [0.9, 1.1], burst: [1, 3], gap: [0.4, 0.7], pan: 0.9, far: [70, 300], spell: { on: [5, 15], off: [50, 160] }, one: true },
      { name: 'gate_far', every: [35, 110], gainDb: 3, rate: [0.9, 1.1], pan: 0.9, far: [20, 90] },
    ],
  },
  bed_roofs: {
    layers: [],
    events: [{ name: 'swifts', every: [5, 15], gainDb: 2, rate: [0.94, 1.06], pan: 0.6, far: [25, 160], spell: { on: [15, 40], off: [25, 90] }, greet: 0.5 }],
  },
  bed_towers: {
    layers: [],
    events: [
      { name: 'jackdaw', every: [2.5, 8], gainDb: 1, rate: [0.93, 1.07], pan: 0.7, spell: { on: [10, 35], off: [10, 45] }, greet: 0.8 },
      { name: 'jackdaw', every: [6, 20], gainDb: -4, rate: [0.9, 1.1], burst: [2, 4], gap: [0.3, 0.9], apart: true, pan: 0.9, spell: { on: [10, 25], off: [40, 120] } },
    ],
  },
  bed_wood: {
    layers: [],
    events: [
      { name: 'chiffchaff', every: [5.5, 9], gainDb: 2, rate: [0.96, 1.04], pan: 0.9, far: [30, 160], spell: { on: [30, 70], off: [15, 60] }, one: true, greet: 0.95 },
      { name: 'great_tit', every: [5, 9], gainDb: -1, rate: [0.94, 1.06], pan: 0.9, far: [25, 140], spell: { on: [20, 50], off: [30, 100] }, one: true, greet: 0.6 },
      { name: 'wren', every: [8, 14], gainDb: 0, rate: [0.96, 1.04], pan: 0.9, far: [15, 80], spell: { on: [25, 60], off: [35, 110] }, one: true, greet: 0.5 },
      { name: 'wood_pigeon', every: [2.9, 3.6], gainDb: 0, rate: [0.95, 1.06], pan: 0.9, far: [40, 220], spell: { on: [9, 18], off: [18, 60] }, one: true, greet: 0.5 },
      { name: 'rook', every: [5, 16], gainDb: 2, rate: [0.92, 1.08], pan: 0.9, far: [150, 500], spell: { on: [12, 35], off: [30, 100] } },
      { name: 'buzzard', every: [5, 12], gainDb: 2, rate: [0.95, 1.05], pan: 0.9, far: [120, 400], spell: { on: [12, 30], off: [90, 260] }, one: true },
      { name: 'clatter', every: [80, 220], gainDb: -2, rate: [0.95, 1.05], pan: 0.9, far: [15, 60] },
    ],
  },
  bed_night: {
    layers: [],
    events: [{ name: 'owl', every: [10, 20], gainDb: 6, rate: [0.96, 1.05], pan: 0.9, far: [60, 350], spell: { on: [30, 70], off: [50, 160] }, one: true, greet: 0.5 }],
  },
  bed_fields: {
    layers: [{ tex: 'grass', db: -38, dbTone: -25 }],
    events: [
      { name: 'skylark', every: [5.5, 5.9], gainDb: 1, rate: [0.97, 1.03], pan: 0.7, far: [60, 220], spell: { on: [50, 150], off: [30, 100] }, one: true, greet: 0.8 },
      { name: 'sheep', every: [2.5, 10], gainDb: 2, rate: [0.9, 1.12], pan: 0.9, far: [80, 400], spell: { on: [15, 50], off: [20, 75] }, greet: 0.6 },
      { name: 'cow', every: [8, 26], gainDb: 1, rate: [0.9, 1.1], pan: 0.9, far: [200, 600], spell: { on: [15, 45], off: [60, 180] } },
      { name: 'tractor_far', every: [6.5, 7.5], gainDb: -6, rate: [0.97, 1.03], pan: 0.9, far: [200, 700], spell: { on: [30, 70], off: [110, 300] }, one: true },
    ],
  },
  bed_creek: {
    // Tone is how much of the mud the tide has left.
    layers: [{ tex: 'crackle', db: -50, dbTone: -33 }],
    events: [
      { name: 'curlew', every: [5, 12], gainDb: 3, rate: [0.95, 1.05], pan: 0.9, far: [60, 400], spell: { on: [15, 40], off: [20, 80] }, one: true, greet: 0.75 },
      { name: 'oystercatcher', every: [3.5, 9], gainDb: 1, rate: [0.95, 1.05], pan: 0.9, far: [40, 280], spell: { on: [10, 25], off: [25, 90] }, greet: 0.5 },
      { name: 'redshank', every: [4, 11], gainDb: 1, rate: [0.95, 1.05], pan: 0.9, far: [30, 180], spell: { on: [8, 20], off: [40, 120] }, one: true, toneMin: 0.15 },
      { name: 'heron', every: [60, 200], gainDb: 0, rate: [0.92, 1.08], pan: 0.9, far: [40, 200] },
      { name: 'mud_pop', every: [0.7, 3], gainDb: -9, rate: [0.7, 1.5], pan: 0.9, far: [2, 20], toneMin: 0.25 },
    ],
  },
  bed_quay: {
    layers: [],
    events: [
      { name: 'fender_rub', every: [3, 9], gainDb: -3, rate: [0.85, 1.2], pan: 0.8, far: [4, 25], spell: { on: [10, 25], off: [40, 110] }, greet: 0.3 },
      { name: 'dinghy_knock', every: [3, 9], gainDb: -3, rate: [0.85, 1.15], pan: 0.8, far: [4, 35], spell: { on: [12, 30], off: [30, 90] }, greet: 0.4 },
      { name: 'rope_creak', every: [4, 13], gainDb: -5, rate: [0.8, 1.2], pan: 0.8, far: [4, 25], spell: { on: [12, 30], off: [35, 100] } },
      { name: 'boards', every: [6, 18], gainDb: -3, rate: [0.94, 1.06], pan: 0.9, far: [10, 50], spell: { on: [8, 25], off: [50, 140] } },
    ],
  },
  bed_reach: {
    layers: [],
    events: [
      { name: 'launch_far', every: [5.5, 6.5], gainDb: -7, rate: [0.94, 1.06], pan: 0.9, far: [150, 600], spell: { on: [20, 45], off: [90, 240] }, one: true, greet: 0.2 },
      { name: 'tern', every: [3.5, 9], gainDb: -3, rate: [0.95, 1.05], pan: 0.9, far: [30, 200], spell: { on: [8, 20], off: [60, 180] }, greet: 0.3 },
    ],
  },
  bed_surf: {
    // Each wave its own, 8 to 12 s apart, and a second set round the point; the foam between them is the layer.
    layers: [{ tex: 'wash', db: -36, dbTone: -27, filter: { type: 'bandpass', f: 1300, fTone: 1700, q: 0.4 } }],
    events: [
      { name: 'wave', every: [8, 12], gainDb: 3, rate: [0.88, 1.1], pan: 0.35, far: [30, 90] },
      { name: 'wave', every: [9, 15], gainDb: -5, rate: [0.8, 1], pan: 0.9, far: [100, 300] },
      { name: 'kittiwake', every: [3, 9], gainDb: 0, rate: [0.93, 1.08], pan: 0.9, far: [40, 220], spell: { on: [12, 35], off: [15, 50] }, greet: 0.7 },
    ],
  },
  bed_swell: {
    layers: [{ tex: 'hush', db: -31, dbTone: -25, filter: { type: 'lowpass', f: 190 } }],
    events: [{ name: 'swell_breath', every: [6, 10], gainDb: -1, rate: [0.8, 1.15], pan: 0.6, far: [10, 60] }],
  },
  bed_dawn: {
    layers: [],
    events: [
      { name: 'blackbird', every: [6, 11], gainDb: 2, rate: [0.95, 1.05], pan: 0.9, far: [130, 400], spell: { on: [35, 90], off: [10, 40] }, one: true, greet: 0.9 },
      { name: 'blackbird', every: [7, 13], gainDb: 0, rate: [0.93, 1.03], pan: 0.9, far: [200, 500], spell: { on: [30, 70], off: [20, 60] }, one: true, greet: 0.6 },
      { name: 'wren', every: [9, 16], gainDb: 1, rate: [0.96, 1.04], pan: 0.9, far: [100, 300], spell: { on: [30, 70], off: [25, 80] }, one: true },
      { name: 'wood_pigeon', every: [2.9, 3.6], gainDb: 1, rate: [0.95, 1.06], pan: 0.9, far: [120, 400], spell: { on: [9, 18], off: [25, 70] }, one: true },
    ],
  },
  bed_stream: { layers: [{ tex: 'stream', db: -24 }] },
  bed_yard: {
    layers: [],
    events: [
      { name: 'yard_hammer', every: [4, 12], gainDb: -2, pan: 0.6, spell: { on: [10, 30], off: [15, 45] } },
      { name: 'yard_saw', every: [12, 30], gainDb: -4, pan: 0.6 },
      { name: 'voice_far', every: [6, 16], gainDb: -4, pan: 0.6 },
    ],
  },
  bed_station: {
    layers: [],
    events: [
      { name: 'trolley', every: [15, 40], gainDb: 0, pan: 0.5 },
      { name: 'voice_far', every: [5, 14], gainDb: -4, pan: 0.6 },
      { name: 'door_far', every: [10, 25], gainDb: -2, pan: 0.6 },
      { name: 'whistle_far', every: [40, 90], gainDb: -6, pan: 0.4 },
    ],
  },
  bed_post: {
    layers: [],
    events: [
      { name: 'wireless', every: [4, 9], gainDb: -2, pan: 0.2, spell: { on: [12, 40], off: [10, 40] } },
      { name: 'kettle', every: [40, 90], gainDb: -2, pan: 0.2 },
      { name: 'tea', every: [15, 40], gainDb: -6, pan: 0.2 },
      { name: 'voice_far', every: [6, 16], gainDb: 0, pan: 0.3 },
    ],
  },
};

/** Bake a texture: made long, crossfaded end into start so it loops without a seam, levelled to TEXTURE_RMS_DB. */
export function bakeTexture(name: string): Baked {
  const t = TEXTURES[name];
  if (!t) throw new Error(`no texture ${name}`);
  const n = Math.round(t.len * t.sr);
  const x = Math.round(XFADE * t.sr);
  const made = t.make(t.sr, rng(seedOf(name, 0)), n + x);
  const raw = Array.isArray(made) ? made : [made];
  const chans = raw.map((c) => {
    const out = c.slice(0, n);
    // The tail (n .. n+x) fades out over the head (0 .. x), which fades in: equal power.
    for (let i = 0; i < x; i++) {
      const k = i / x;
      out[i] = out[i]! * Math.sin((k * Math.PI) / 2) + (c[n + i] ?? 0) * Math.cos((k * Math.PI) / 2);
    }
    return out;
  });
  // Remove any DC, then the level.
  for (const c of chans) {
    let m = 0;
    for (let i = 0; i < c.length; i++) m += c[i]!;
    m /= c.length;
    for (let i = 0; i < c.length; i++) c[i] = c[i]! - m;
  }
  const rms = Math.sqrt(chans.reduce((s, c) => s + rmsOf(c) ** 2, 0) / chans.length);
  const g = rms > 0 ? Math.pow(10, TEXTURE_RMS_DB / 20) / rms : 1;
  for (const c of chans) scale(c, g);
  return { sr: t.sr, chans };
}

/** The textures a bed needs. */
export function texturesOf(bed: string): string[] {
  return [...new Set((BED_DEFS[bed]?.layers ?? []).map((l) => l.tex))];
}

/** Every one-shot a bed scatters. */
export function eventsOf(bed: string): string[] {
  return [...new Set((BED_DEFS[bed]?.events ?? []).map((e) => e.name))];
}
