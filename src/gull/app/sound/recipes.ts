/**
 * Every sound the game can make, as plain data: what each one is made of (oscillators and filtered noise, with their
 * envelopes), how long it is, how far it carries, and what a caption says of it. No Web Audio here and no DOM, so a
 * unit test can read the table (tests/gull/sound.test.ts) and check every name the game asks for has a recipe.
 * synth.ts turns a recipe into a Web Audio graph; audio.ts decides when.
 *
 * Levels: a one-shot's layers peak at about 0.5 together (−6 dBFS) before its call's own gain; a bed's layers sum
 * to about 0.1 to 0.2 (beds sit well under one-shots); tools/measure-sound.cjs renders each one and checks.
 */

export type Wave = 'sine' | 'square' | 'sawtooth' | 'triangle';
export type FilterKind = 'lowpass' | 'highpass' | 'bandpass' | 'notch';

/** A pitch over time: [seconds from the layer's start, Hz], ramped exponentially (or linearly when the third is 1). */
export type Pitch = ([number, number] | [number, number, 1])[];

export interface FilterSpec {
  type: FilterKind;
  /** Cut-off or centre (Hz); `to` sweeps it exponentially over the layer. */
  f: number;
  to?: number;
  q?: number;
  /** The frequency follows the play rate (as pitch does). */
  track?: boolean;
}

interface LayerBase {
  /** Start, from the sound's start (s). */
  at?: number;
  /** Attack, hold and decay (s), to and from `peak` (linear gain). */
  a: number;
  hold?: number;
  d: number;
  peak: number;
  filter?: FilterSpec;
}

export interface ToneLayer extends LayerBase {
  src: 'osc';
  wave: Wave;
  pitch: Pitch;
  /** Vibrato: a sine on the frequency (Hz, depth in Hz). */
  vib?: { hz: number; depth: number };
  /** A second oscillator this many cents away (a chorus, a reed). */
  detune?: number;
}

export interface NoiseLayer extends LayerBase {
  src: 'noise';
  /** White (hiss) or brown (rumble, surf). */
  color?: 'white' | 'brown';
  /** Playback rate of the noise buffer. */
  rate?: number;
}

/** Another recipe, played inside this one. */
export interface RefLayer {
  src: 'ref';
  name: string;
  at?: number;
  rate?: number;
  gainDb?: number;
}

export type Layer = ToneLayer | NoiseLayer | RefLayer;

export type Group = 'gull' | 'people' | 'mission' | 'alert' | 'world' | 'file3' | 'file4' | 'file5' | 'file6' | 'interface' | 'music';

export interface Recipe {
  layers: Layer[];
  /** Its stated length (s): nothing in it sounds after this (checked by the unit test and by measure-sound). */
  len: number;
  /** Full level within this distance (m); beyond it, falls away as (ref / d)^1.2. */
  ref?: number;
  /** Said in a caption, when sound captions are on. */
  caption?: string;
  group: Group;
  /** What it is, for the sound board. */
  note: string;
}

/** A continuous layer of a bed: noise or a tone, through a filter, with an optional slow wobble. */
export interface LoopLayer {
  src: 'noise' | 'osc';
  color?: 'white' | 'brown';
  wave?: Wave;
  /** Oscillator frequency (Hz) at tone 0, and the factor it is multiplied by at tone 1. */
  f?: number;
  fTone?: number;
  detune?: number;
  filter?: { type: FilterKind; f: number; q?: number; /** Hz at tone 1. */ fTone?: number };
  gain: number;
  /** Gain at tone 1, if it changes with tone. */
  gainTone?: number;
  /** A slow wobble on the gain (0..1 depth) or on the filter (Hz). */
  lfo?: { hz: number; depth: number; on: 'gain' | 'filter' };
}

/** A bed: continuous layers, and one-shots scattered through it (drips, halyards, distant calls). */
export interface LoopRecipe {
  layers: LoopLayer[];
  events?: { name: string; every: [number, number]; gainDb: number; rate?: [number, number] }[];
  ref?: number;
  group: Group;
  caption?: string;
  note: string;
}

// ------------------------------------------------------------------ helpers

const tone = (wave: Wave, pitch: Pitch | number, a: number, d: number, peak: number, more: Partial<ToneLayer> = {}): ToneLayer => ({
  src: 'osc',
  wave,
  pitch: typeof pitch === 'number' ? [[0, pitch]] : pitch,
  a,
  d,
  peak,
  ...more,
});
const hiss = (a: number, d: number, peak: number, filter?: FilterSpec, more: Partial<NoiseLayer> = {}): NoiseLayer => ({ src: 'noise', a, d, peak, filter, ...more });
const ref = (name: string, at = 0, rate = 1, gainDb = 0): RefLayer => ({ src: 'ref', name, at, rate, gainDb });
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const lp = (f: number, q = 0.7, to?: number): FilterSpec => ({ type: 'lowpass', f, q, to });
const bp = (f: number, q = 1, to?: number): FilterSpec => ({ type: 'bandpass', f, q, to });
const hp = (f: number, q = 0.7, to?: number): FilterSpec => ({ type: 'highpass', f, q, to });

/** A herring gull's single "kyow". */
const kyow = (at: number, peak = 0.32): ToneLayer =>
  tone('sawtooth', [[0, 800], [0.05, 1350, 1], [0.17, 700]], 0.015, 0.15, peak, { at, filter: { type: 'bandpass', f: 1500, q: 2.5, track: true } });

/** A footstep: a short thump through a filter, with a click of the surface on top. */
const step = (thump: number, click: FilterSpec, clickPeak: number, len = 0.07): Layer[] => [
  tone('sine', [[0, thump], [len, thump * 0.55]], 0.003, len, 0.22),
  hiss(0.002, len * 0.7, clickPeak, click),
];

/** A brass chord: each note two slightly detuned saws through a soft lowpass. */
const brass = (notes: number[], at: number, a: number, hold: number, d: number, peak: number, f = 1600): ToneLayer[] =>
  notes.map((n) => tone('sawtooth', midi(n), a, d, peak, { at, hold, detune: 7, filter: lp(f, 0.9) }));

/** A struck bell: inharmonic partials. */
const bell = (f: number, at: number, d: number, peak: number): ToneLayer[] =>
  [1, 2.01, 2.76, 4.07, 5.43].map((k, i) => tone('sine', f * k, 0.002, d / (1 + i * 0.6), peak / (1 + i * 0.9), { at }));

// ------------------------------------------------------------------ the one-shots

export const RECIPES: Record<string, Recipe> = {
  // ---- the gull
  flap: { group: 'gull', note: 'One wingbeat: a soft whump of air.', len: 0.4, layers: [hiss(0.01, 0.13, 0.45, bp(700, 1.2)), tone('sine', [[0, 120], [0.1, 80]], 0.01, 0.1, 0.12)] },
  land: { group: 'gull', note: 'Touching down.', len: 0.62, layers: [tone('sine', [[0, 140], [0.12, 60]], 0.005, 0.12, 0.45), hiss(0.005, 0.08, 0.22, lp(900))] },
  splash: { group: 'gull', note: 'Into the water.', len: 1.3, layers: [hiss(0.01, 0.45, 0.45, lp(2500, 0.8, 400)), tone('sine', [[0, 500], [0.15, 150]], 0.005, 0.15, 0.2)] },
  paddle: { group: 'gull', note: 'A paddle of webbed feet on the surface.', len: 0.3, layers: [hiss(0.01, 0.12, 0.18, bp(900, 1.5, 500)), tone('sine', [[0, 420], [0.08, 260]], 0.004, 0.07, 0.06)] },
  plop: { group: 'gull', note: 'A dropping into the water.', len: 0.45, layers: [tone('sine', [[0, 900], [0.09, 250]], 0.003, 0.09, 0.35)] },
  bonk: { group: 'gull', note: 'Hitting something solid.', len: 0.5, layers: [tone('square', [[0, 320], [0.16, 110]], 0.003, 0.16, 0.28, { filter: lp(1400, 1) }), hiss(0.002, 0.05, 0.25)] },
  skim: { group: 'gull', note: 'Feet skimming the water.', len: 0.55, layers: [hiss(0.02, 0.3, 0.26, hp(2500))] },
  poop: { group: 'gull', note: 'Bombs away (a modest sound).', len: 0.22, layers: [tone('sine', [[0, 950], [0.06, 480]], 0.003, 0.06, 0.22)] },
  splat: { group: 'gull', note: 'A hit.', len: 0.52, layers: [hiss(0.002, 0.15, 0.5, { type: 'lowpass', f: 1100, q: 1, track: true }), tone('sine', [[0, 220], [0.12, 70]], 0.002, 0.12, 0.35)] },
  grab: { group: 'gull', note: 'Picking something up.', len: 0.26, layers: [tone('triangle', [[0, 520], [0.08, 920]], 0.003, 0.08, 0.32)] },
  // handoff: (landfall) the beak closing on nothing (game/miss.ts).
  snap: { group: 'gull', note: 'The beak closing on nothing.', len: 0.12, caption: 'The beak closes on nothing', layers: [tone('triangle', [[0, 900], [0.05, 620]], 0.002, 0.05, 0.22)] },
  gulp: { group: 'gull', note: 'Swallowing.', len: 0.57, layers: [tone('sine', [[0, 320], [0.28, 110]], 0.01, 0.27, 0.42, { vib: { hz: 18, depth: 40 } })] },
  squawk: { group: 'gull', note: 'The long call: kyow-kyow-kyow.', len: 1.6, layers: [kyow(0), kyow(0.19), kyow(0.38)] },
  flock: { group: 'gull', note: 'Gulls answering.', len: 2, layers: [ref('squawk', 0, 0.85, -3), ref('squawk', 0.13, 0.94, -4), ref('squawk', 0.26, 1.03, -5), ref('squawk', 0.39, 1.12, -6)] },
  gull_far: { group: 'world', note: 'Another gull, some way off.', len: 3.2, ref: 40, layers: [kyow(0, 0.14), kyow(0.21, 0.12), kyow(0.42, 0.1)] },
  step_roof: { group: 'gull', note: 'A gull’s foot on slate.', len: 0.12, layers: step(300, bp(3200, 2), 0.12, 0.05) },
  step_quay: { group: 'gull', note: 'A gull’s foot on stone.', len: 0.1, layers: step(220, bp(2400, 1.5), 0.08, 0.05) },
  step_wood: { group: 'gull', note: 'A gull’s foot on planks.', len: 0.16, layers: step(180, bp(1100, 2), 0.1, 0.07) },
  step_steel: { group: 'gull', note: 'A gull’s foot on steel plate: it rings.', len: 0.4, layers: [...step(260, bp(4200, 3), 0.1, 0.05), tone('sine', 1740, 0.002, 0.28, 0.035), tone('sine', 2610, 0.002, 0.2, 0.025)] },
  step_mud: { group: 'gull', note: 'A gull’s foot in the mud: a small suck.', len: 0.25, layers: [hiss(0.01, 0.1, 0.14, lp(600, 2, 250)), tone('sine', [[0, 180], [0.1, 320]], 0.02, 0.08, 0.08)] },

  // ---- people
  huh: { group: 'people', note: 'A man taking notice: "Huh?"', len: 0.45, caption: 'A man takes notice', layers: [tone('sawtooth', [[0, 150], [0.3, 230]], 0.02, 0.28, 0.45, { filter: bp(900, 3) })] },
  whistle: { group: 'people', note: 'A sentry’s pea whistle.', len: 0.9, ref: 30, caption: 'Whistle', layers: [tone('sine', 2600, 0.01, 0.6, 0.22, { vib: { hz: 26, depth: 180 } })] },
  // File 2's band (agent parade2): at the break the cornets split on a sour note and stop, and the bass drum goes on alone
  // for two bars (the music's own drum, audio.ts bandFalter); then the bandmaster's two taps on his stand and the band
  // picks it up again.
  band_falter: { group: 'mission', note: 'The band at the break: a cornet cracks on a sour note and gives up.', len: 1.0, ref: 40, caption: 'The band stops, a drum plays on', layers: [...brass([74, 75], 0, 0.02, 0.18, 0.35, 0.07, 2400), tone('sawtooth', [[0, midi(73)], [0.55, midi(66)]], 0.01, 0.5, 0.05, { at: 0.3, filter: lp(1800, 1) })] },
  band_resume: { group: 'mission', note: 'The bandmaster’s baton on his stand, twice: from letter B.', len: 0.5, ref: 30, caption: 'The band starts again', layers: [0, 0.27].flatMap((at) => [tone('triangle', 1900, 0.001, 0.05, 0.08, { at }), hiss(0.001, 0.03, 0.1, bp(3000, 2), { at })]) },
  whistle_far: { group: 'file3', note: 'A searcher’s whistle, across the mud.', len: 0.6, ref: 60, layers: [tone('sine', 2450, 0.02, 0.22, 0.09, { vib: { hz: 24, depth: 150 } }), tone('sine', 2450, 0.02, 0.18, 0.08, { at: 0.28, vib: { hz: 24, depth: 150 } })] },
  throw: { group: 'people', note: 'Something thrown.', len: 0.5, caption: 'Something thrown', layers: [hiss(0.05, 0.3, 0.45, bp(400, 2, 1800))] },
  tea: { group: 'people', note: 'A cup and saucer, and tea.', len: 1, layers: [tone('sine', 2100, 0.002, 0.15, 0.22), hiss(0.01, 0.25, 0.26, bp(1600), { at: 0.03 })] },
  // Round "people": the town answering a gull (src/gull/game/townsfolk.ts).
  // handoff: (people) the townspeople's answers to the gull (src/gull/game/townsfolk.ts).
  shoo: { group: 'people', note: 'A townsperson shooing a gull off: "Shoo!"', len: 0.6, ref: 15, caption: 'Shoo', layers: [hiss(0.03, 0.35, 0.5, bp(2600, 1.5)), tone('sawtooth', [[0, 210], [0.3, 170]], 0.02, 0.3, 0.2, { filter: bp(800, 3) })] },
  oi: { group: 'people', note: 'A man hit from above: "Oi!"', len: 0.45, ref: 20, caption: 'Oi', layers: [tone('sawtooth', [[0, 180], [0.12, 240], [0.35, 200]], 0.02, 0.33, 0.5, { filter: bp(1000, 3) })] },
  gasp: { group: 'people', note: 'Someone startled by a gull: a sharp breath in.', len: 0.35, ref: 10, layers: [hiss(0.01, 0.25, 0.35, bp(1800, 2)), tone('sine', [[0, 520], [0.2, 700]], 0.01, 0.2, 0.08)] },
  whoop: { group: 'people', note: 'A child running at a gull, delighted.', len: 0.55, ref: 12, caption: 'Child whoops', layers: [tone('triangle', [[0, 500], [0.25, 900]], 0.02, 0.35, 0.3, { filter: bp(1200, 2) })] },
  kick: { group: 'people', note: 'A shoe swung at a gull, and missing: a swish of air.', len: 0.35, ref: 10, layers: [hiss(0.02, 0.18, 0.4, bp(700, 1.2, 1500))] },
  stomp: { group: 'people', note: 'A boot stamped.', len: 0.3, layers: [hiss(0.002, 0.06, 0.4, lp(600))] },
  boot: { group: 'people', note: 'A soldier’s boot on the street.', len: 0.3, ref: 12, layers: [hiss(0.002, 0.06, 0.2, lp(700)), tone('sine', [[0, 110], [0.06, 70]], 0.002, 0.06, 0.12)] },
  boot_steel: { group: 'file4', note: 'A sea boot on a steel deck.', len: 0.45, ref: 12, layers: [hiss(0.002, 0.05, 0.18, lp(900)), tone('sine', 820, 0.002, 0.25, 0.04), tone('sine', 1310, 0.002, 0.2, 0.03)] },
  tell: { group: 'people', note: 'A man’s tell: he is about to turn. A small clearing of the throat.', len: 0.45, layers: [hiss(0.02, 0.1, 0.25, bp(500, 3)), tone('sawtooth', [[0, 120], [0.16, 105]], 0.03, 0.18, 0.25, { at: 0.06, filter: bp(700, 4) })] },
  bark: { group: 'file5', note: 'Comrade Coco the dachshund: two short yaps, in German.', len: 0.45, ref: 20, caption: 'Dog barks, nobody listens', layers: [0, 0.17].flatMap((at) => [tone('sawtooth', [[0, 620], [0.1, 380]], 0.005, 0.09, 0.4, { at, filter: { type: 'bandpass', f: 1100, q: 2.5, track: true } }), hiss(0.003, 0.05, 0.12, bp(1800, 1.5), { at })]) },

  // ---- the mission's own cues
  deliver: { group: 'mission', note: 'Delivered.', len: 0.65, layers: [660, 990].map((f, i) => tone('triangle', f, 0.005, 0.4, 0.3, { at: i * 0.12 })) },
  objective: { group: 'mission', note: 'An order done: a little rising arpeggio.', len: 0.95, layers: [523.3, 659.3, 784, 1046.5].map((f, i) => tone('triangle', f, 0.005, 0.35, 0.2, { at: i * 0.08 })) },
  medal: { group: 'mission', note: '(medals) An award: a small bell twice over a quiet brass chord, for the Committee’s grudging pleasure.', len: 1.85, layers: [...bell(midi(79), 0, 0.9, 0.06), ...bell(midi(84), 0.16, 1.2, 0.06), ...brass([60, 64, 67], 0.16, 0.03, 0.35, 0.6, 0.035, 1400)] },
  orderstamp: { group: 'mission', note: '(orders) An order of the day stamped: the ink pad, then a date stamp brought down hard.', len: 0.82, caption: 'Rubber stamp', layers: [hiss(0.002, 0.03, 0.12, lp(900)), hiss(0.002, 0.07, 0.5, lp(500), { at: 0.24 }), tone('sine', [[0, 150], [0.08, 80]], 0.002, 0.1, 0.4, { at: 0.24 })] },
  tag: { group: 'mission', note: 'Someone tagged.', len: 0.42, layers: [1200, 1600].map((f, i) => tone('sine', f, 0.003, 0.07, 0.25, { at: i * 0.09 })) },
  gust: { group: 'world', note: 'A gust on its way: a rush that swells over a second and a half, rising.', len: 2, caption: 'Gust coming', layers: [hiss(1.1, 0.7, 0.32, bp(300, 0.8, 1100), { color: 'brown' }), hiss(1.2, 0.6, 0.1, hp(2000))] },
  alert: { group: 'alert', note: 'Spotted: a stab of muted brass (also the submarine’s klaxon, three times).', len: 0.55, caption: 'Alarm sounds', layers: brass([58, 61, 65, 70], 0, 0.01, 0, 0.5, 0.11, 1800) },
  lost: { group: 'alert', note: 'Line of sight broken.', len: 0.55, layers: [tone('triangle', [[0, 620], [0.45, 300]], 0.01, 0.45, 0.32)] },
  spotted: { group: 'file6', note: 'The searchlight finds you: a relay’s snap and a bright electric zing.', len: 0.72, caption: 'Searchlight on you', layers: [hiss(0.001, 0.03, 0.45, hp(1500)), tone('square', [[0, 90], [0.05, 60]], 0.002, 0.05, 0.22, { filter: lp(600) }), tone('sawtooth', [[0, 1800], [0.5, 2400]], 0.01, 0.5, 0.06, { at: 0.02, filter: bp(2200, 4) })] },
  light_lost: { group: 'file6', note: 'The searchlight lets you go: the relay drops out.', len: 0.3, caption: 'Searchlight loses you', layers: [hiss(0.001, 0.025, 0.3, hp(1200)), tone('square', [[0, 70], [0.15, 45]], 0.002, 0.15, 0.12, { filter: lp(400) })] },

  // ---- the alert ladder: each rung its own cue. Up is bells and then the alarm; down is wood blocks, falling.
  rung_up_1: { group: 'alert', note: 'Ladder up to Suspicious: two muted brass notes, a fourth up.', len: 0.75, caption: 'Alert up: suspicious', layers: [...brass([62], 0, 0.02, 0.12, 0.2, 0.12), ...brass([67], 0.22, 0.02, 0.2, 0.3, 0.12)] },
  rung_up_2: { group: 'alert', note: 'Ladder up to Searching: three rising notes and a snare.', len: 0.95, caption: 'Alert up: searching', layers: [...brass([62], 0, 0.02, 0.08, 0.15, 0.11), ...brass([67], 0.16, 0.02, 0.08, 0.15, 0.11), ...brass([70, 74], 0.32, 0.02, 0.25, 0.35, 0.1, 2200), hiss(0.002, 0.14, 0.22, bp(1800, 0.8), { at: 0.32 })] },
  rung_up_3: { group: 'alert', note: 'Ladder up to Alarmed: a full brass chord over a bass drum.', len: 1.15, caption: 'Alert up: alarmed', layers: [...brass([50, 57, 62, 65, 69], 0, 0.015, 0.4, 0.6, 0.075, 2600), tone('sine', [[0, 90], [0.3, 45]], 0.003, 0.35, 0.4), hiss(0.002, 0.2, 0.2, bp(1600, 0.8))] },
  rung_top: { group: 'alert', note: 'Top of the ladder: the game is up. A falling brass cluster and a drum.', len: 1.6, caption: 'Lockdown', layers: [...brass([50, 56, 62, 63], 0, 0.01, 0.3, 1.1, 0.08, 2400).map((l) => ({ ...l, pitch: [[0, (l.pitch[0] as [number, number])[1]], [1.3, (l.pitch[0] as [number, number])[1] * 0.84]] as Pitch })), tone('sine', [[0, 80], [0.6, 40]], 0.003, 0.8, 0.45)] },
  rung_down_2: { group: 'alert', note: 'Ladder down to Searching: two soft falling notes.', len: 0.8, caption: 'Alert down: searching', layers: [tone('triangle', midi(76), 0.02, 0.3, 0.16), tone('triangle', midi(72), 0.02, 0.4, 0.16, { at: 0.25 })] },
  rung_down_1: { group: 'alert', note: 'Ladder down to Suspicious: two soft notes, lower.', len: 0.8, caption: 'Alert down: suspicious', layers: [tone('triangle', midi(72), 0.02, 0.3, 0.15), tone('triangle', midi(67), 0.02, 0.4, 0.15, { at: 0.25 })] },
  rung_down_0: { group: 'alert', note: 'Ladder down to Calm: three falling notes coming to rest.', len: 1, caption: 'Alert down: calm', layers: [tone('triangle', midi(72), 0.02, 0.25, 0.14), tone('triangle', midi(67), 0.02, 0.25, 0.14, { at: 0.2 }), tone('triangle', midi(60), 0.02, 0.45, 0.16, { at: 0.4 })] },

  // ---- world
  // (movers) A driver stopped for a gull in the road: two short parps of a 1960s horn, a little out of tune with itself.
  car_horn: { group: 'world', note: 'A car’s horn: two short parps, waiting for a gull to move.', len: 0.7, ref: 30, caption: 'Car horn', layers: [0, 0.3].flatMap((at) => [tone('square', 415, 0.01, 0.06, 0.07, { at, hold: 0.14, detune: 12, filter: lp(1600, 1.2) }), tone('sawtooth', 523, 0.01, 0.06, 0.04, { at, hold: 0.14, filter: lp(1800, 1) })]) },
  jet_wash: { group: 'world', note: 'Caught in a jet’s wash: a hard buffet of air.', len: 1.2, ref: 30, caption: 'Jet wash', layers: [hiss(0.04, 1.1, 0.42, bp(500, 0.7, 180), { color: 'brown' }), hiss(0.02, 0.5, 0.18, hp(1800))] },
  // Gull Britannia: (the lead, O-30) the garrison's tank lays its gun and fires a practice round (src/gull/game/garrisonPlay.ts).
  tank_turret: { group: 'world', note: 'A tank’s turret coming round: a clank, and an electric whine that settles.', len: 1.5, ref: 45, caption: 'Tank turret turning', layers: [hiss(0.002, 0.08, 0.2, bp(900, 2)), tone('sawtooth', [[0, 190], [0.35, 330], [1.3, 315]], 0.08, 0.3, 0.05, { hold: 0.9, filter: lp(1400, 1.2) }), tone('sine', [[0, 95], [1.3, 105]], 0.1, 0.3, 0.05, { hold: 0.9 })] },
  tank_gun: { group: 'world', note: 'A tank’s gun firing a practice round: a flat crack, a thump, and the echo off the hills across the river.', len: 2.8, ref: 220, caption: 'Tank gun fires', layers: [hiss(0.001, 0.09, 0.3, hp(1500)), tone('sine', [[0, 150], [0.3, 38]], 0.002, 0.45, 0.36), hiss(0.005, 0.5, 0.28, lp(700, 0.8, 160), { color: 'brown' }), hiss(0.2, 1.7, 0.15, lp(380, 0.8, 120), { at: 0.6, color: 'brown' })] },
  chalk_puff: { group: 'world', note: 'A practice round bursting: a dull slap and a hiss of chalk.', len: 0.8, ref: 110, caption: 'Chalk round bursts', layers: [tone('sine', [[0, 190], [0.12, 70]], 0.002, 0.2, 0.3), hiss(0.004, 0.55, 0.26, bp(1400, 0.8))] },
  // Gull Britannia: (the lead, O-74) a missile battery's practice firing (src/gull/game/samPlay.ts): the siren is the
  // warning and carries across the harbour; the launch is heard from the far bank; the pass is for a near miss.
  sam_siren: { group: 'world', note: 'The missile battery’s electric siren: it growls up to its note, holds, and runs down for seconds after the switch is let go.', len: 8.8, ref: 320, caption: 'Battery siren', layers: [tone('sawtooth', [[0, 70], [1.0, 300], [2.5, 420], [4.8, 440], [6.6, 190], [8.6, 75]], 0.9, 3.6, 0.16, { hold: 4.0, filter: lp(1700, 1.1) }), tone('sine', [[0, 140], [1.0, 600], [2.5, 840], [4.8, 880], [6.6, 380], [8.6, 150]], 0.9, 3.6, 0.07, { hold: 4.0 })] },
  sam_klaxon: { group: 'world', note: 'The missile battery standing to as a gull goes by: two blasts of a motor klaxon.', len: 1.7, ref: 320, caption: 'Battery klaxon: it is following you', layers: [] },
  sam_traverse: { group: 'world', note: 'A missile launcher coming round: a pump’s whine and oil through a valve.', len: 1.5, ref: 45, caption: 'Missile launchers turning', layers: [] },
  sam_launch: { group: 'world', note: 'A practice missile leaving its rail: a bang, a tearing roar that climbs away, and its echo off the hills.', len: 3.4, ref: 380, caption: 'Missile launched', layers: [hiss(0.001, 0.12, 0.2, hp(1200)), tone('sine', [[0, 120], [0.35, 40]], 0.002, 0.5, 0.22), hiss(0.15, 2.6, 0.3, bp(900, 0.7, 2600), { color: 'brown' }), hiss(0.2, 2.0, 0.1, hp(2600)), hiss(0.3, 1.6, 0.12, lp(340, 0.8, 120), { at: 1.4, color: 'brown' })] },
  sam_pass: { group: 'world', note: 'A practice missile going by close: a rip of air.', len: 0.9, ref: 60, caption: 'Missile passes close', layers: [hiss(0.02, 0.7, 0.4, bp(1800, 1.2, 500)), hiss(0.01, 0.35, 0.14, hp(3600))] },
  // Gull Britannia: (File 9) her torpedo, and the records lighter (src/gull/game/m9.ts).
  torpedo_away: { group: 'world', note: 'A torpedo leaving under water: a cough of air, a boil at the surface, and a hum going away.', len: 3.2, ref: 60, caption: 'Torpedo away', layers: [tone('sine', [[0, 90], [0.25, 42]], 0.01, 0.3, 0.34), hiss(0.05, 1.2, 0.3, bp(500, 0.7, 240), { at: 0.1, color: 'brown' }), tone('triangle', [[0, 190], [2.6, 165]], 0.4, 1.4, 0.05, { at: 0.5, hold: 0.8, filter: lp(700, 1) })] },
  lighter_burst: { group: 'world', note: 'The records lighter going up: a crack, a boom that rolls round the harbour, water falling, planks after it.', len: 6.5, ref: 420, caption: 'The lighter goes up', layers: [hiss(0.001, 0.12, 0.25, hp(1200)), tone('sine', [[0, 95], [0.7, 26]], 0.002, 1.1, 0.42), hiss(0.004, 1.3, 0.31, lp(520, 0.8, 110), { color: 'brown' }), hiss(0.3, 2.6, 0.18, lp(300, 0.8, 90), { at: 0.9, color: 'brown' }), hiss(0.6, 1.8, 0.09, bp(1800, 0.6, 900), { at: 2.0 })] },
  // ---- (mixdown, O-127) what comes up on the glass in play (ui/sounds.ts watchPlates)
  radio_open: { group: 'mission', note: 'The radio opens round one of Mother’s lines: a relay, and the breath of the carrier.', len: 0.17, layers: [] },
  radio_close: { group: 'mission', note: 'The radio closes after it: the breath cut off.', len: 0.17, layers: [] },
  slip: { group: 'mission', note: 'A line in the feed: a slip of paper into the tray.', len: 0.2, layers: [] },
  typed: { group: 'mission', note: 'A headline that is no alarm: a run of typewriter keys.', len: 0.65, layers: [] },
  photo: { group: 'mission', note: 'A photograph developed: drawn wet out of the dish, and pegged on the line.', len: 0.62, layers: [] },
  // ---- (mixdown, O-127) the interface: Section G's desk (fx/defs/desk.ts); played by GameAudio.desk, asked for by ui/sounds.ts
  ui_move: { group: 'interface', note: 'The focus moves: a card’s edge.', len: 0.07, layers: [] },
  ui_press: { group: 'interface', note: 'A button: a typewriter’s key.', len: 0.12, layers: [] },
  ui_back: { group: 'interface', note: 'Back, or a sheet shut: paper laid down.', len: 0.12, layers: [] },
  ui_open: { group: 'interface', note: 'A sheet or a briefing: a folder opened.', len: 0.12, layers: [] },
  ui_begin: { group: 'interface', note: 'A file chosen and begun: the stamp, then its drawer.', len: 0.5, layers: [] },
  ui_tick: { group: 'interface', note: 'A switch, or a slider’s step: a pencil’s tick, a little higher as the slider goes up.', len: 0.08, layers: [] },
  ui_refuse: { group: 'interface', note: 'A locked file: a knuckle on the drawer, and no answer.', len: 0.12, layers: [] },
  ui_pause: { group: 'interface', note: 'Paused: the teacup down.', len: 0.12, layers: [] },
  ui_resume: { group: 'interface', note: 'Flying again: the teacup up.', len: 0.12, layers: [] },
  morse_tin: { group: 'mission', note: 'File 7: a spoon on a paint tin, in Morse: long, short, long, short.', len: 1.3, ref: 28, caption: 'Tapping on a tin, in code', layers: [0, 0.36, 0.54, 0.9].flatMap((at, i) => [...bell(i % 2 ? 1720 : 1480, at, i % 2 ? 0.12 : 0.26, 0.07), hiss(0.001, 0.03, 0.1, bp(3400, 2), { at })]) },
  // Gull Britannia: (helicopters) under a helicopter's rotor (src/gull/game/helicoptersPlay.ts).
  heli_wash: { group: 'world', note: 'Under a helicopter’s rotor: a heavy, beating gust.', len: 1.2, ref: 30, caption: 'Rotor downwash', layers: [hiss(0.04, 1.1, 0.4, bp(360, 0.7, 150), { color: 'brown' }), hiss(0.02, 0.6, 0.14, hp(1500))] },
  // handoff: (floats) the courier seaplane (src/gull/game/seaplanesPlay.ts): her touch on the water, and her propeller's wash.
  float_touch: { group: 'world', note: 'The courier seaplane alighting: two floats slap the water, a moment apart, and it hisses along them.', len: 2.6, ref: 60, caption: 'Seaplane alighting', layers: [tone('sine', [[0, 170], [0.2, 60]], 0.003, 0.25, 0.25), hiss(0.004, 0.3, 0.22, lp(1500)), hiss(0.08, 1.8, 0.24, bp(2400, 0.7, 1100), { at: 0.1 })] },
  prop_wash: { group: 'world', note: 'Behind a seaplane’s propeller: a hard, fluttering push of air.', len: 1.2, ref: 30, caption: 'Propeller wash', layers: [hiss(0.03, 1.0, 0.4, bp(460, 0.7, 190), { color: 'brown' }), hiss(0.02, 0.4, 0.14, hp(1700))] },
  jet_strike: { group: 'world', note: 'A bird strike: a thump on the airframe, the engine coughing twice, feathers.', len: 2.2, ref: 120, caption: 'Bird strike', layers: [tone('sine', [[0, 120], [0.2, 45]], 0.003, 0.3, 0.4), hiss(0.002, 0.12, 0.3, lp(1200)), ...[0.45, 0.9].flatMap((at) => [hiss(0.01, 0.22, 0.3, lp(500), { at, color: 'brown' }), tone('square', [[0, 90], [0.15, 60]], 0.005, 0.2, 0.08, { at, filter: lp(700) })]), hiss(0.05, 0.9, 0.08, bp(4200, 2), { at: 1.1 })] },
  feathers: { group: 'world', note: 'A puff of feathers and an indignant gull.', len: 0.95, ref: 25, caption: 'Feathers fly', layers: [...[0, 0.12, 0.27].map((at) => hiss(0.01, 0.16, 0.16, bp(3800, 1.6), { at })), tone('triangle', [[0, 1250], [0.4, 900]], 0.02, 0.4, 0.08, { at: 0.3 })] },
  // handoff: (trains) the Kingswear branch (src/gull/game/trains.ts): the guard's whistle before the off, the doors
  // slammed shut, and the rail joints under a passing train (two bogies over each joint: diddly-dum).
  // (the lead, O-38) PS Duke of Devonshire's steam whistle: three short blasts as she goes astern from her buoy, one long as she goes ahead.
  steamer_astern: { group: 'world', note: 'Three short blasts on a steam whistle: her engines are going astern.', len: 2.4, ref: 260, caption: 'Three short blasts on a steam whistle', layers: [0, 0.75, 1.5].flatMap((at) => [tone('sine', [[0, 615], [0.09, 660]], 0.04, 0.16, 0.09, { at, hold: 0.36, vib: { hz: 6, depth: 5 } }), tone('triangle', 990, 0.04, 0.16, 0.03, { at, hold: 0.36 }), hiss(0.03, 0.2, 0.06, bp(1900, 1.2), { at, hold: 0.36 })]) },
  steamer_whistle: { group: 'world', note: 'One long blast on a steam whistle: she is under way.', len: 2.8, ref: 260, caption: 'A long blast on a steam whistle', layers: [tone('sine', [[0, 610], [0.14, 660], [2.0, 655], [2.4, 600]], 0.06, 0.35, 0.09, { hold: 1.9, vib: { hz: 6, depth: 5 } }), tone('triangle', 990, 0.06, 0.35, 0.03, { hold: 1.9 }), hiss(0.05, 0.4, 0.06, bp(1900, 1.2), { hold: 1.9 })] },
  guard_whistle: { group: 'world', note: 'The guard’s whistle: one long trilled blast before the train leaves.', len: 1.15, ref: 40, caption: 'Whistle on the platform', layers: [tone('sine', 2850, 0.02, 0.18, 0.1, { hold: 0.8, vib: { hz: 28, depth: 170 } }), hiss(0.02, 0.18, 0.05, bp(3000, 2), { hold: 0.8 })] },
  doors_slam: { group: 'world', note: 'Carriage doors slammed shut along the train, one after another.', len: 1.3, ref: 40, caption: 'Doors slam', layers: [0, 0.32, 0.8].flatMap((at, i) => [tone('sine', [[0, 150 - i * 10], [0.12, 60]], 0.002, 0.16, 0.32, { at }), hiss(0.002, 0.09, 0.22, lp(900), { at }), tone('triangle', 520 + i * 40, 0.002, 0.12, 0.03, { at })]) },
  rail_joints: { group: 'world', note: 'A train over the rail joints: two bogies, diddly-dum.', len: 0.8, ref: 25, caption: 'Train passing', layers: [0, 0.08, 0.52, 0.6].flatMap((at) => [hiss(0.001, 0.05, 0.2, bp(1100, 2), { at }), tone('sine', [[0, 170], [0.05, 85]], 0.001, 0.07, 0.14, { at })]) },
  // handoff: (goods) Kingswear's goods yard (src/gull/game/goodsYard.ts): the buffers running up, a wagon's brake pinned.
  buffers_clank: { group: 'world', note: 'Buffers running up down a rake of goods wagons, clank after clank.', len: 1.7, ref: 45, caption: 'Wagons run together', layers: [0, 0.22, 0.43, 0.66, 0.88].flatMap((at, i) => [tone('sine', [[0, 110], [0.12, 55]], 0.002, 0.16, 0.3 - i * 0.05, { at }), tone('triangle', 470, 0.001, 0.2, 0.08 - i * 0.012, { at }), hiss(0.001, 0.07, 0.16 - i * 0.02, bp(1300, 1.5), { at })]) },
  wagon_brake: { group: 'world', note: 'A goods wagon’s hand brake dropped and pinned down.', len: 0.9, ref: 25, caption: 'Wagon brake', layers: [0, 0.3, 0.46].flatMap((at, i) => [tone('triangle', i ? 1500 : 620, 0.001, 0.14, 0.09, { at }), hiss(0.001, 0.05, 0.14, bp(2200, 2), { at })]) },
  halyard: { group: 'world', note: 'A halyard slapping a mast.', len: 0.35, ref: 25, layers: [tone('triangle', [[0, 1450], [0.2, 1380]], 0.001, 0.2, 0.08), hiss(0.001, 0.03, 0.14, bp(3000, 2))] },
  gale_rise: { group: 'world', note: 'The wind gets up another notch: a long rising howl.', len: 3.2, caption: 'The wind rises', layers: [hiss(1.4, 1.6, 0.28, bp(250, 1.5, 900), { color: 'brown', hold: 0.2 }), tone('sine', [[0, 340], [2.5, 520]], 1.2, 1.8, 0.03, { vib: { hz: 0.7, depth: 20 } })] },
  drip: { group: 'file4', note: 'A drip in the bilge.', len: 0.3, ref: 10, layers: [tone('sine', [[0, 1400], [0.06, 2600]], 0.002, 0.12, 0.12)] },
  creak: { group: 'world', note: 'Timber or hull creaking.', len: 0.8, ref: 15, layers: [tone('sawtooth', [[0, 95], [0.5, 120]], 0.08, 0.45, 0.22, { filter: bp(600, 5), vib: { hz: 23, depth: 12 } })] },
  mud_pop: { group: 'file3', note: 'A bubble of mud popping.', len: 0.15, ref: 8, layers: [tone('sine', [[0, 300], [0.05, 700]], 0.004, 0.06, 0.1), hiss(0.002, 0.04, 0.05, lp(800))] },
  tap: { group: 'file3', note: 'A hammer on a boat on the hard, some way off.', len: 0.2, ref: 30, layers: [tone('triangle', [[0, 900], [0.08, 820]], 0.001, 0.09, 0.1), hiss(0.001, 0.02, 0.1, bp(2500))] },

  // ---- File 4: S-197
  crate_land: { group: 'file4', note: 'A crate set down on steel.', len: 0.6, ref: 15, layers: [tone('sine', [[0, 120], [0.2, 55]], 0.003, 0.25, 0.45), hiss(0.002, 0.12, 0.3, lp(1200)), tone('sine', 640, 0.002, 0.4, 0.04)] },
  winch: { group: 'file4', note: 'A hand winch: a ratchet, clicking.', len: 0.9, ref: 20, layers: [0, 0.11, 0.22, 0.33, 0.44, 0.55, 0.66].map((at) => hiss(0.001, 0.025, 0.4, bp(3400, 3), { at })) },
  hatch: { group: 'file4', note: 'A steel hatch swung shut: a deep clang.', len: 1.5, ref: 25, caption: 'Hatch slams', layers: [tone('sine', [[0, 110], [0.3, 60]], 0.003, 0.35, 0.35), ...bell(310, 0, 1.4, 0.12), hiss(0.002, 0.1, 0.3, lp(1500))] },
  pump: { group: 'file4', note: 'A bilge pump, some way aft.', len: 0.8, ref: 20, layers: [tone('square', [[0, 55], [0.6, 50]], 0.08, 0.5, 0.06, { filter: lp(300) }), hiss(0.1, 0.4, 0.05, bp(400, 2))] },

  // ---- File 5: the floating bridge, the 07.05, the mist
  chain: { group: 'file5', note: 'Chains through the floating bridge’s guides.', len: 0.8, ref: 30, caption: 'Chains clank', layers: [0, 0.14, 0.31, 0.45].flatMap((at, i) => [tone('triangle', 1150 + i * 90, 0.001, 0.25, 0.06, { at }), hiss(0.001, 0.04, 0.12, bp(2600, 2), { at })]) },
  ramp: { group: 'file5', note: 'The ferry’s ramp coming down on the slip.', len: 0.9, ref: 40, layers: [tone('sine', [[0, 90], [0.4, 50]], 0.01, 0.5, 0.45), hiss(0.003, 0.25, 0.25, lp(800)), ...bell(240, 0, 0.8, 0.06)] },
  train_horn: { group: 'file5', note: 'A diesel unit’s two-tone horn.', len: 1.5, ref: 150, caption: 'Train horn', layers: [...[midi(71), midi(67)].flatMap((f, i) => [tone('sawtooth', f, 0.04, 0.12, 0.09, { at: i * 0.62, hold: 0.42, detune: 9, filter: lp(2400, 1) }), tone('square', f * 1.5, 0.04, 0.12, 0.03, { at: i * 0.62, hold: 0.42, filter: lp(2400, 1) })])] },
  train_brakes: { group: 'file5', note: 'Brakes coming on: a squeal and a hiss of air.', len: 2, ref: 60, layers: [tone('sine', [[0, 2900], [1.2, 2650]], 0.3, 0.9, 0.025, { vib: { hz: 6, depth: 25 } }), hiss(0.05, 1.2, 0.12, hp(3000), { at: 0.6, hold: 0.1 })] },
  station_bell: { group: 'file5', note: 'Britannia Halt’s bell.', len: 2, ref: 80, caption: 'Station bell', layers: [0, 0.45, 0.9].flatMap((at) => bell(880, at, 1.0, 0.1)) },
  fog_signal: { group: 'file5', note: 'A fog signal, a long way off: a low, two-second moan.', len: 3, ref: 400, caption: 'Fog signal, distant', layers: [tone('sawtooth', midi(43), 0.5, 0.9, 0.09, { hold: 1.3, detune: 6, filter: lp(380, 1.2) }), tone('sine', midi(43), 0.5, 0.9, 0.1, { hold: 1.3 })] },

  // ---- File 6: the gale, the light, the boom, the last ferry
  light_on: { group: 'file6', note: 'The searchlight’s arc striking.', len: 0.4, ref: 60, caption: 'Searchlight on', layers: [hiss(0.001, 0.04, 0.3, hp(1200)), hiss(0.02, 0.3, 0.06, bp(120, 2))] },
  ferry_signal: { group: 'file6', note: 'The last ferry’s departure: a bell, then one long blast.', len: 3.4, ref: 200, caption: 'The ferry sounds her horn', layers: [...bell(1050, 0, 0.6, 0.07), ...bell(1050, 0.35, 0.6, 0.07), tone('sawtooth', midi(57), 0.08, 0.3, 0.08, { at: 0.9, hold: 1.9, detune: 8, filter: lp(1400) }), tone('sine', midi(45), 0.08, 0.3, 0.09, { at: 0.9, hold: 1.9 })] },
  bell_buoy: { group: 'file6', note: 'The bell on the boom, rung by the swell.', len: 1.6, ref: 90, layers: bell(620, 0, 1.5, 0.11) },
  boom_chain: { group: 'file6', note: 'The boom coming up: chain over the drum.', len: 1.4, ref: 120, caption: 'Boom chain rattles', layers: [0, 0.09, 0.2, 0.28, 0.4, 0.51, 0.6, 0.72, 0.83, 0.95].flatMap((at, i) => [hiss(0.001, 0.05, 0.12, bp(1800 + (i % 3) * 400, 2), { at }), tone('triangle', 700 + (i % 4) * 60, 0.001, 0.15, 0.03, { at })]) },

  // ---- (foley) made as code only (sound/fx/): no old self, so a play waits a moment for its bake
  long_call: { group: 'gull', note: 'The herring gull’s long call: head down, then head up, kyow after kyow.', len: 3.45, layers: [] },
  gull_mew: { group: 'gull', note: 'A mew: one long, plaintive, falling note.', len: 0.8, layers: [] },
  gull_alarm: { group: 'gull', note: 'The alarm: ha-ha-ha, harsh and quick.', len: 1.2, layers: [] },
  gull_beg: { group: 'gull', note: 'Begging: thin, high, piping.', len: 1.3, layers: [] },
  takeoff: { group: 'gull', note: 'Off the ground: a hop, a scrabble of feet and hard first wingbeats.', len: 1.2, layers: [] },
  tumble: { group: 'gull', note: 'Tumbling: wings anyhow, feathers and a squawk.', len: 1.5, layers: [] },
  lap: { group: 'world', note: 'A wavelet against a quay wall: a hollow clop and a slosh.', len: 1.3, ref: 12, layers: [] },
  lap_hull: { group: 'world', note: 'Water against a hull: a deeper knock through the plating.', len: 1.3, ref: 12, layers: [] },
  // (habitat) What lives and works in each kind of place, heard through the beds. No captions: none of it means anything to play.
  sparrow: { group: 'world', note: 'House sparrows in a gutter: chirrups, two or three birds.', len: 2.8, ref: 20, layers: [] },
  blackbird: { group: 'world', note: 'A blackbird’s phrase: fluted notes, then a squeaky flourish.', len: 3.4, ref: 40, layers: [] },
  wood_pigeon: { group: 'world', note: 'A wood pigeon: five hollow notes in its one rhythm.', len: 2.6, ref: 40, layers: [] },
  swifts: { group: 'world', note: 'A party of swifts going by, screaming.', len: 3.2, ref: 40, layers: [] },
  jackdaw: { group: 'world', note: 'Jackdaws about a tower.', len: 1.9, ref: 40, layers: [] },
  rook: { group: 'world', note: 'Rooks, some way off.', len: 2.2, ref: 60, layers: [] },
  chiffchaff: { group: 'world', note: 'A chiffchaff saying its name.', len: 3.4, ref: 40, layers: [] },
  great_tit: { group: 'world', note: 'A great tit: teacher, teacher.', len: 3.0, ref: 40, layers: [] },
  wren: { group: 'world', note: 'A wren, at length.', len: 4.6, ref: 30, layers: [] },
  buzzard: { group: 'world', note: 'A buzzard mewing, high up.', len: 1.6, ref: 80, layers: [] },
  owl: { group: 'world', note: 'A tawny owl: the hoot, or the hen’s kewick.', len: 5.6, ref: 80, layers: [] },
  skylark: { group: 'world', note: 'Six seconds of a skylark’s song.', len: 6.2, ref: 60, layers: [] },
  curlew: { group: 'world', note: 'A curlew: its call, or its bubbling song.', len: 3.4, ref: 80, layers: [] },
  oystercatcher: { group: 'world', note: 'Oystercatchers piping.', len: 3.2, ref: 60, layers: [] },
  redshank: { group: 'world', note: 'A redshank put up off the mud.', len: 1.8, ref: 50, layers: [] },
  heron: { group: 'world', note: 'A heron, put out.', len: 1.4, ref: 50, layers: [] },
  kittiwake: { group: 'world', note: 'Kittiwakes at a cliff.', len: 2.4, ref: 50, layers: [] },
  tern: { group: 'world', note: 'A tern over the river.', len: 1.3, ref: 50, layers: [] },
  sheep: { group: 'world', note: 'A sheep across a field.', len: 1.5, ref: 60, layers: [] },
  cow: { group: 'world', note: 'A cow, farther.', len: 2.4, ref: 100, layers: [] },
  // (fauna2) What the wildlife says when the gull is by, each from the creature itself (src/gull/game/wildlifeCalls.ts).
  cat_hiss: { group: 'world', note: 'A cat that has swiped at the gull: a spit and a hiss.', len: 0.9, ref: 10, caption: 'Cat hisses', layers: [] },
  swan_hiss: { group: 'world', note: 'A swan, at a gull too close to it on the water.', len: 1.5, ref: 12, caption: 'Swan hisses', layers: [] },
  quack: { group: 'world', note: 'A mallard duck: a long quack and a few shorter.', len: 1.7, ref: 15, caption: 'Duck quacks', layers: [] },
  pigeon_coo: { group: 'world', note: 'A town pigeon on a ledge, cooing in its crop.', len: 2.4, ref: 10, caption: 'Pigeon coos', layers: [] },
  wing_clap: { group: 'world', note: 'A pigeon going up: its wings clap over its back.', len: 1.1, ref: 14, caption: 'Pigeon goes up', layers: [] },
  kingfisher_whistle: { group: 'world', note: 'A kingfisher going by: a thin high whistle or two.', len: 1.2, ref: 25, caption: 'Kingfisher whistles', layers: [] },
  peregrine_scold: { group: 'world', note: 'A peregrine at its ledge, scolding: kek-kek-kek.', len: 2.1, ref: 30, caption: 'Peregrine scolds', layers: [] },
  seal_snort: { group: 'world', note: 'A seal come up: water blown from its nose, and a breath.', len: 1.4, ref: 15, caption: 'Seal snorts', layers: [] },
  porpoise_puff: { group: 'world', note: 'A porpoise’s breath as its back goes over.', len: 0.8, ref: 20, caption: 'Porpoise breathes', layers: [] },
  hedgehog_snuffle: { group: 'world', note: 'A hedgehog about its supper: small wet sniffs.', len: 1.8, ref: 4, caption: 'Hedgehog snuffles', layers: [] },
  horse_snort: { group: 'world', note: 'A horse blowing through its nose.', len: 1.5, ref: 12, caption: 'Horse snorts', layers: [] },
  owl_screech: { group: 'world', note: 'A barn owl after dark: one long dry shriek.', len: 1.9, ref: 40, caption: 'Barn owl screeches', layers: [] },
  dog_bark: { group: 'world', note: 'The dog in the street: one bark at a gull come down beside it.', len: 0.45, ref: 15, caption: 'Dog barks', layers: [] },
  clatter: { group: 'world', note: 'Pigeons leaving a tree.', len: 1.5, ref: 30, layers: [] },
  wave: { group: 'world', note: 'One wave of a slow swell on rock: it gathers, breaks and drains.', len: 7, ref: 60, layers: [] },
  swell_breath: { group: 'world', note: 'The swell’s long low breath.', len: 6.4, ref: 60, layers: [] },
  dinghy_knock: { group: 'world', note: 'A dinghy nudging the wall.', len: 0.9, ref: 15, layers: [] },
  fender_rub: { group: 'world', note: 'A rope fender rolled against a wall.', len: 1.4, ref: 12, layers: [] },
  boards: { group: 'world', note: 'Somebody’s shoes along the boards of a landing stage.', len: 3.2, ref: 15, layers: [] },
  // (earshot) What each place says of itself (game/tellers.ts). Each is heard beside something that can be seen, so none has a caption.
  draughtsman: { group: 'world', note: '(earshot) A draughtsman set down on the board in Bayard’s Cove: wood on wood.', len: 0.3, ref: 10, layers: [] },
  draughtsman_take: { group: 'world', note: '(earshot) A draughtsman set down, and the man it took put aside after it.', len: 0.75, ref: 10, layers: [] },
  ticket_flutter: { group: 'world', note: '(earshot) The impound ticket on the dinghy, a stiff card in a breeze.', len: 1.35, ref: 5, layers: [] },
  paper_crease: { group: 'world', note: '(earshot) A fold run down with a thumbnail: the lieutenant is making a boat.', len: 0.8, ref: 10, layers: [] },
  cloth_snap: { group: 'world', note: '(earshot) Wet cloth cracking on a line, by the strength of the wind.', len: 1.3, ref: 8, layers: [] },
  port_cluck: { group: 'world', note: '(earshot) The river in a gunport of the fort: a cluck, and a breath let out.', len: 1.9, ref: 7, layers: [] },
  slip_weed: { group: 'world', note: '(earshot) The ferry’s slip with the tide out: a slap on weed, and small stones.', len: 1.7, ref: 8, layers: [] },
  ferry_lip: { group: 'world', note: '(earshot) A car off the Lower Ferry: two axles over the steel lip of the ramp.', len: 1.8, ref: 10, layers: [] },
  change_down: { group: 'world', note: '(earshot) A van or a bus changing down for the hill on Newcomen Road.', len: 3.4, ref: 14, layers: [] },
  bottle_crate: { group: 'world', note: '(earshot) A crate of bottles set down at the Cherub’s door.', len: 1.3, ref: 10, layers: [] },
  rowlock: { group: 'world', note: '(earshot) An oar shifting in its rowlock in the Boat Float.', len: 1.2, ref: 12, layers: [] },
  counter_stamp: { group: 'world', note: '(earshot) The booking office’s rubber stamp: the pad, the form, the counterfoil.', len: 1.0, ref: 12, layers: [] },
  clock_quarter: { group: 'world', note: '(earshot) St Saviour’s clock: one ting-tang of the quarters, D and A.', len: 4.2, ref: 90, layers: [] },
  clock_hour: { group: 'world', note: '(earshot) St Saviour’s clock: one stroke of the hour, on a low D.', len: 5.5, ref: 90, layers: [] },
  bugle_far: { group: 'world', note: '(earshot) The College’s bugle, at the hour: a few open notes in G.', len: 4.4, ref: 90, layers: [] },
  inn_door: { group: 'world', note: '(earshot) An inn’s door: the bar let out for a moment and shut in again.', len: 3.2, ref: 14, layers: [] },
  market_patter: { group: 'world', note: '(earshot) A trader’s patter in the market, with no words in it.', len: 3.0, ref: 14, layers: [] },
  shop_bell: { group: 'world', note: '(earshot) A shop’s door and the bell on its spring.', len: 1.3, ref: 10, layers: [] },
  hand_mower: { group: 'world', note: '(earshot) A hand mower on a small lawn: the push, and the ratchet back.', len: 2.3, ref: 10, layers: [] },
  bosun_pipe: { group: 'world', note: '(earshot) A bosun’s pipe on the cruiser: low, high with a trill, and low.', len: 2.8, ref: 60, layers: [] },
  gate_far: { group: 'world', note: 'A garden gate, below in the lanes.', len: 0.8, ref: 25, layers: [] },
  launch_far: { group: 'world', note: 'A launch’s engine a long way up the river.', len: 8, ref: 80, layers: [] },
  tractor_far: { group: 'world', note: 'A tractor at work, fields away.', len: 9, ref: 100, layers: [] },
  wind_gust: { group: 'world', note: 'A gust of wind going by from one side to the other.', len: 4.4, ref: 30, layers: [] },
  voice_far: { group: 'people', note: 'Someone talking a street away: the tune of speech, no words.', len: 2, ref: 25, layers: [] },
  shout_far: { group: 'people', note: 'A shout across the mud.', len: 1, ref: 60, layers: [] },
  wireless: { group: 'people', note: 'A wireless in the guard post: a band and an announcer, through a small speaker.', len: 3, ref: 15, layers: [] },
  dog_far: { group: 'world', note: 'A dog barking a few streets off.', len: 1.4, ref: 60, layers: [] },
  samovar: { group: 'people', note: 'The samovar: its water ticking towards the boil.', len: 2.2, ref: 8, layers: [] },
  kettle: { group: 'people', note: 'A kettle coming up to the whistle.', len: 2.6, ref: 15, layers: [] },
  trolley: { group: 'world', note: 'A platform barrow on iron wheels over the slabs.', len: 2.5, ref: 25, layers: [] },
  rope_creak: { group: 'world', note: 'A mooring line under load, creaking on a bollard.', len: 0.6, ref: 10, layers: [] },
  yard_hammer: { group: 'world', note: 'A caulking mallet at work in the yard.', len: 2, ref: 50, layers: [] },
  yard_saw: { group: 'world', note: 'A hand saw in the yard.', len: 2.4, ref: 30, layers: [] },
  clank: { group: 'world', note: 'Steel plate set down on the stack.', len: 1.2, ref: 50, layers: [] },
  door_far: { group: 'world', note: 'A door shut across the street.', len: 0.6, ref: 30, layers: [] },
  cart_far: { group: 'world', note: 'A cart on iron tyres over setts, some streets off.', len: 2.5, ref: 60, layers: [] },
  car_far: { group: 'world', note: 'A car in the next street, up and away.', len: 3, ref: 60, layers: [] },
  track_squeal: { group: 'world', note: 'The tank’s tracks squealing as it turns.', len: 0.55, ref: 40, layers: [] },

  // ---- music stings (played on the music bus)
  sting_complete: { group: 'music', note: 'File complete: a brass cadence.', len: 3.0, layers: [...brass([53, 60, 65, 69], 0, 0.02, 0.18, 0.2, 0.07), ...brass([55, 62, 67, 71], 0.42, 0.02, 0.18, 0.2, 0.07), ...brass([48, 60, 64, 67, 72], 0.84, 0.03, 0.9, 1.1, 0.065, 2200), ...bell(midi(84), 0.84, 1.8, 0.05)] },
  sting_lost: { group: 'music', note: 'Compromised: a muted, falling brass line and a drum.', len: 2.8, layers: [...brass([62], 0, 0.02, 0.25, 0.15, 0.1, 1100), ...brass([61], 0.45, 0.02, 0.25, 0.15, 0.1, 1000), ...brass([60], 0.9, 0.02, 0.25, 0.15, 0.1, 900), ...brass([48, 55, 59], 1.35, 0.02, 0.6, 0.8, 0.08, 800), tone('sine', [[0, 70], [0.5, 40]], 0.003, 0.6, 0.4, { at: 1.35 })] },
};

// ------------------------------------------------------------------ the beds

export const LOOPS: Record<string, LoopRecipe> = {
  bed_water: {
    group: 'world',
    note: 'Water lapping at the quays and hulls.',
    layers: [
      { src: 'noise', color: 'brown', filter: { type: 'lowpass', f: 420, q: 0.5 }, gain: 0.128, lfo: { hz: 0.23, depth: 0.55, on: 'gain' } },
      { src: 'noise', filter: { type: 'bandpass', f: 900, q: 0.8 }, gain: 0.01, lfo: { hz: 0.37, depth: 0.8, on: 'gain' } },
    ],
  },
  bed_town: {
    group: 'world',
    note: 'The town below: a low murmur of streets, now and then a door or a voice.',
    layers: [
      { src: 'noise', color: 'brown', filter: { type: 'bandpass', f: 260, q: 0.6 }, gain: 0.144 },
      { src: 'noise', filter: { type: 'bandpass', f: 520, q: 3 }, gain: 0.0096, lfo: { hz: 0.9, depth: 0.7, on: 'gain' } },
    ],
    events: [{ name: 'boot', every: [0.9, 3.5], gainDb: -14, rate: [0.9, 1.1] }],
  },
  bed_wind: {
    group: 'world',
    note: 'The wind: it follows the real wind speed (tone 0 is calm, 1 a gale).',
    layers: [
      { src: 'noise', color: 'brown', filter: { type: 'bandpass', f: 300, q: 0.6, fTone: 900 }, gain: 0.08, gainTone: 0.35, lfo: { hz: 0.13, depth: 0.45, on: 'gain' } },
      { src: 'noise', filter: { type: 'bandpass', f: 1400, q: 1.2, fTone: 2600 }, gain: 0.004, gainTone: 0.03, lfo: { hz: 0.31, depth: 300, on: 'filter' } },
    ],
  },
  bed_air: {
    group: 'gull',
    note: 'Air past the gull: rises with airspeed and in the dive (tone 0 to 1).',
    layers: [{ src: 'noise', filter: { type: 'bandpass', f: 350, q: 0.6, fTone: 1750 }, gain: 0.014, gainTone: 0.182 }],
  },
  bed_rigging: {
    group: 'world',
    note: 'A gale in the rigging: a whine in the wires, halyards slapping.',
    layers: [
      { src: 'osc', wave: 'sine', f: 610, fTone: 1.25, gain: 0.006, gainTone: 0.016, lfo: { hz: 0.4, depth: 0.8, on: 'gain' } },
      { src: 'osc', wave: 'sine', f: 925, fTone: 1.2, gain: 0.004, gainTone: 0.01, lfo: { hz: 0.27, depth: 0.9, on: 'gain' } },
    ],
    events: [
      { name: 'halyard', every: [0.4, 2.2], gainDb: -2, rate: [0.8, 1.3] },
      { name: 'creak', every: [3, 8], gainDb: -6, rate: [0.8, 1.2] },
    ],
  },
  bed_gulls: {
    group: 'world',
    note: 'Other gulls about the harbour, calling now and then.',
    layers: [],
    events: [{ name: 'gull_far', every: [3, 11], gainDb: -6, rate: [0.85, 1.2] }],
  },
  bed_hull: {
    group: 'file4',
    note: 'Below decks: the hull’s hum, drips, a distant pump.',
    layers: [
      { src: 'osc', wave: 'sawtooth', f: 50, detune: 8, filter: { type: 'lowpass', f: 160, q: 1 }, gain: 0.035 },
      { src: 'osc', wave: 'sine', f: 100, gain: 0.015 },
      { src: 'noise', color: 'brown', filter: { type: 'lowpass', f: 200 }, gain: 0.06 },
    ],
    events: [
      { name: 'drip', every: [1.2, 4], gainDb: -6, rate: [0.8, 1.3] },
      { name: 'pump', every: [5, 9], gainDb: -6 },
      { name: 'creak', every: [6, 14], gainDb: -10, rate: [0.7, 0.9] },
    ],
  },
  bed_mud: {
    group: 'file3',
    note: 'Mud at low water: ticking and popping, a hammer on the hard, searchers’ whistles.',
    layers: [{ src: 'noise', filter: { type: 'highpass', f: 3000 }, gain: 0.006, lfo: { hz: 0.5, depth: 0.5, on: 'gain' } }],
    events: [
      { name: 'mud_pop', every: [0.25, 1.5], gainDb: -6, rate: [0.7, 1.5] },
      { name: 'tap', every: [2.5, 7], gainDb: -6, rate: [0.9, 1.1] },
    ],
  },
  bed_search: {
    group: 'file3',
    note: 'The search party at work: boots and whistles.',
    layers: [],
    events: [
      { name: 'whistle_far', every: [5, 12], gainDb: -4, rate: [0.95, 1.05] },
      { name: 'boot', every: [0.5, 1.2], gainDb: -12, rate: [0.9, 1.1] },
    ],
  },
  bed_boots: {
    group: 'people',
    note: 'Soldiers walking nearby (tone: on steel).',
    layers: [],
    events: [{ name: 'boot', every: [0.45, 0.7], gainDb: -6, rate: [0.9, 1.1] }],
  },
  bed_boots_steel: {
    group: 'file4',
    note: 'Sea boots on the submarine’s plates.',
    layers: [],
    events: [{ name: 'boot_steel', every: [0.45, 0.75], gainDb: -6, rate: [0.9, 1.1] }],
  },
  bed_fog: {
    group: 'file5',
    note: 'Mist: a hush, and a fog signal a long way off.',
    layers: [{ src: 'noise', color: 'brown', filter: { type: 'lowpass', f: 180 }, gain: 0.05 }],
    events: [{ name: 'fog_signal', every: [20, 32], gainDb: -6 }],
  },
  bed_gale: {
    group: 'file6',
    note: 'A gale: a howl over the river (tone rises with it).',
    layers: [
      { src: 'noise', color: 'brown', filter: { type: 'bandpass', f: 380, q: 2.5, fTone: 700 }, gain: 0.05, gainTone: 0.16, lfo: { hz: 0.09, depth: 0.6, on: 'gain' } },
      { src: 'noise', filter: { type: 'bandpass', f: 900, q: 6, fTone: 1500 }, gain: 0.01, gainTone: 0.03, lfo: { hz: 0.21, depth: 250, on: 'filter' } },
    ],
  },
  src_sub: {
    group: 'file4',
    note: 'S-197’s diesel generator, ticking over alongside (tone: under way).',
    ref: 25,
    layers: [
      { src: 'osc', wave: 'sawtooth', f: 37, fTone: 1.4, detune: 12, filter: { type: 'lowpass', f: 180, q: 1.5, fTone: 300 }, gain: 0.04, gainTone: 0.055 },
      { src: 'osc', wave: 'square', f: 74, fTone: 1.4, filter: { type: 'lowpass', f: 240, q: 1 }, gain: 0.0075, lfo: { hz: 6.2, depth: 0.6, on: 'gain' } },
      { src: 'noise', color: 'brown', filter: { type: 'lowpass', f: 260 }, gain: 0.025, gainTone: 0.06 },
    ],
  },
  src_paddles: {
    group: 'file5',
    note: 'The floating bridge’s paddles churning, her engine beating (tone: moving).',
    ref: 30,
    layers: [
      { src: 'noise', color: 'brown', filter: { type: 'bandpass', f: 500, q: 0.8 }, gain: 0.012, gainTone: 0.096, lfo: { hz: 1.6, depth: 0.7, on: 'gain' } },
      { src: 'osc', wave: 'sawtooth', f: 45, fTone: 1.3, detune: 10, filter: { type: 'lowpass', f: 160, q: 1.2 }, gain: 0.024, gainTone: 0.048, lfo: { hz: 3.2, depth: 0.5, on: 'gain' } },
    ],
    events: [{ name: 'chain', every: [5, 11], gainDb: -8, rate: [0.9, 1.1] }],
  },
  src_diesel: {
    group: 'file5',
    note: 'A two-car diesel unit idling, then pulling (tone: speed).',
    ref: 45,
    layers: [
      { src: 'osc', wave: 'sawtooth', f: 42, fTone: 2.0, detune: 15, filter: { type: 'lowpass', f: 220, q: 1.5, fTone: 600 }, gain: 0.04, gainTone: 0.06 },
      { src: 'osc', wave: 'square', f: 84, fTone: 2.0, filter: { type: 'lowpass', f: 300, q: 1 }, gain: 0.006, gainTone: 0.015, lfo: { hz: 7, depth: 0.5, on: 'gain' } },
      { src: 'noise', filter: { type: 'bandpass', f: 1600, q: 0.8 }, gain: 0.0025, gainTone: 0.025 },
    ],
  },
  src_launch: {
    group: 'file6',
    note: 'The last ferry’s engine (tone: under way).',
    ref: 30,
    layers: [
      { src: 'osc', wave: 'sawtooth', f: 55, fTone: 1.6, detune: 10, filter: { type: 'lowpass', f: 240, q: 1.3, fTone: 480 }, gain: 0.0385, gainTone: 0.055, lfo: { hz: 9, depth: 0.35, on: 'gain' } },
      { src: 'noise', color: 'brown', filter: { type: 'bandpass', f: 700, q: 0.8 }, gain: 0.0, gainTone: 0.066 },
    ],
  },
  src_motor: {
    group: 'file6',
    note: 'The searchlight’s traverse motor and the hiss of its arc.',
    ref: 35,
    layers: [
      { src: 'osc', wave: 'sawtooth', f: 180, detune: 20, filter: { type: 'bandpass', f: 700, q: 3 }, gain: 0.02, lfo: { hz: 0.5, depth: 0.5, on: 'gain' } },
      { src: 'noise', filter: { type: 'highpass', f: 4500 }, gain: 0.012 },
    ],
  },
  src_buoy: {
    group: 'file6',
    note: 'The boom’s lamps and its bell, rung by the swell.',
    ref: 90,
    layers: [],
    events: [{ name: 'bell_buoy', every: [3, 7], gainDb: -4, rate: [0.97, 1.03] }],
  },
  // Gull Britannia: (garrison) Tank 217 on its rounds: heard streets away before it comes round the corner.
  src_tank: {
    group: 'world',
    note: 'The garrison’s tank: a big diesel grumbling, its tracks clattering and squealing (tone: speed).',
    ref: 60,
    layers: [
      { src: 'osc', wave: 'sawtooth', f: 32, fTone: 1.5, detune: 18, filter: { type: 'lowpass', f: 160, q: 1.6, fTone: 320 }, gain: 0.05, gainTone: 0.04, lfo: { hz: 11, depth: 0.3, on: 'gain' } },
      { src: 'osc', wave: 'square', f: 64, fTone: 1.5, filter: { type: 'lowpass', f: 260, q: 1 }, gain: 0.008, gainTone: 0.01 },
      { src: 'noise', filter: { type: 'bandpass', f: 1300, q: 1.4, fTone: 600 }, gain: 0.002, gainTone: 0.03, lfo: { hz: 7.5, depth: 0.8, on: 'gain' } },
    ],
    events: [{ name: 'creak', every: [3, 7], gainDb: -10, rate: [1.6, 2.0] }],
  },
  // (jets5) An aircraft of the Air Regiment's low passes (fx/jets.ts says how each is heard as it comes and goes). Its
  // captions in play are JET_CAPTIONS there: which way they come, over, and away. No old self: the aircraft are two
  // kilometres off when they are first heard, and are baked by then.
  src_jet: {
    group: 'world',
    note: 'A jet: a rumble that carries, the compressor’s whine, the tearing roar of its exhaust (tone: far off to overhead).',
    ref: 130,
    caption: 'Jet engines',
    layers: [],
  },
  // Gull Britannia: (helicopters) a helicopter on the river (src/gull/game/helicopters.ts): the slap of its blades,
  // twelve to the second, over an engine's drone; heard from across the harbour.
  src_heli: {
    group: 'world',
    note: 'A helicopter: the slap of its blades over the drone of its engine (tone: its speed).',
    ref: 140,
    caption: 'Helicopter',
    layers: [
      { src: 'noise', color: 'brown', filter: { type: 'lowpass', f: 220, q: 0.9, fTone: 300 }, gain: 0.1, gainTone: 0.13, lfo: { hz: 12, depth: 0.9, on: 'gain' } },
      { src: 'osc', wave: 'sawtooth', f: 48, fTone: 1.12, detune: 9, filter: { type: 'lowpass', f: 190, q: 1.2 }, gain: 0.035, gainTone: 0.045, lfo: { hz: 12, depth: 0.5, on: 'gain' } },
      { src: 'noise', filter: { type: 'bandpass', f: 1700, q: 1.1 }, gain: 0.005, gainTone: 0.009, lfo: { hz: 12, depth: 0.95, on: 'gain' } },
    ],
  },
  // handoff: (floats) the courier seaplane: one radial engine and its propeller; and her floats on the water.
  src_seaplane: {
    group: 'world',
    note: 'The courier seaplane: a nine-cylinder radial engine, from a lumpy tick-over to flat out (tone: its throttle).',
    ref: 70,
    caption: 'Seaplane engine',
    layers: [],
  },
  src_floats: { group: 'world', note: 'Two floats running over the water: a hiss, and slaps (tone: her speed).', ref: 22, layers: [] },
  src_boom: {
    group: 'file6',
    note: 'The boom being raised: the drum turning, chain coming up.',
    ref: 120,
    layers: [{ src: 'osc', wave: 'square', f: 60, filter: { type: 'lowpass', f: 300, q: 2 }, gain: 0.04, lfo: { hz: 4, depth: 0.6, on: 'gain' } }],
    events: [{ name: 'boom_chain', every: [1.2, 1.6], gainDb: -6 }],
  },
  // (foley) New beds, made as code only (sound/fx/beds.ts).
  src_road: { group: 'world', note: 'A car or a bus going by near the gull: its engine and tyres (tone: speed).', ref: 15, layers: [] },
  bed_halyards: { group: 'world', note: 'Halyards tapping on masts at the moorings (in any breeze), a line creaking.', ref: 40, layers: [] },
  bed_trees: { group: 'world', note: 'Leaves in the breeze (tone: the wind).', ref: 25, layers: [] },
  bed_river: { group: 'world', note: '(the lead, O-80) Open water under a low gull: the wavelets’ wash (tone: the wind).', ref: 25, layers: [] },
  // (habitat) The kinds of place (soundscape.ts habitats).
  bed_gardens: { group: 'world', note: 'Gardens and lanes on the hill: sparrows, a blackbird, a wood pigeon, a dog, a gate.', ref: 40, layers: [] },
  bed_roofs: { group: 'world', note: 'Swifts over the roofs.', ref: 40, layers: [] },
  bed_towers: { group: 'world', note: 'Jackdaws about a church tower or a castle.', ref: 45, layers: [] },
  bed_wood: { group: 'world', note: 'A Devon wood by day: chiffchaff, great tit, wren, wood pigeon, rooks far off, a buzzard seldom.', ref: 40, layers: [] },
  bed_night: { group: 'world', note: 'After dark: a tawny owl, seldom.', ref: 60, layers: [] },
  bed_fields: { group: 'world', note: 'The hill’s fields: wind in grass, a skylark, sheep, a cow, a tractor a long way off (tone: the wind).', ref: 40, layers: [] },
  bed_creek: { group: 'world', note: 'A creek and its mud: curlew, oystercatchers, a redshank, a heron seldom, the mud ticking (tone: how much is bare).', ref: 40, layers: [] },
  bed_quay: { group: 'world', note: 'Rope and timber at a quay: a fender, a line taking up, a dinghy knocking, feet on boards.', ref: 20, layers: [] },
  bed_reach: { group: 'world', note: 'The river’s reach: a launch a long way off, a tern.', ref: 60, layers: [] },
  bed_surf: { group: 'world', note: 'The sea on rock: each wave’s rise, break and drain, kittiwakes (tone: the wind).', ref: 60, layers: [] },
  bed_swell: { group: 'world', note: 'The Range: the swell’s long low breath (tone: the wind).', ref: 60, layers: [] },
  bed_dawn: { group: 'file5', note: 'A thin dawn chorus from the banks, through the mist.', ref: 60, layers: [] },
  bed_stream: { group: 'world', note: 'The stream chuckling past a mooring buoy.', ref: 10, layers: [] },
  bed_yard: { group: 'world', note: 'Sandquay’s yard at work: mallets, a saw, plate, voices.', ref: 50, layers: [] },
  bed_station: { group: 'world', note: 'Kingswear station between trains: a barrow, voices, a door.', ref: 40, layers: [] },
  bed_post: { group: 'people', note: 'A garrison post: the wireless, a kettle, tea, a word or two.', ref: 20, layers: [] },
};

/** Every one-shot name and every bed name. */
export const ONE_SHOTS = Object.keys(RECIPES);
export const BEDS = Object.keys(LOOPS);

/** The cues of the alert ladder, in order, as the sound board plays them. */
export const LADDER = ['rung_up_1', 'rung_up_2', 'rung_up_3', 'rung_top', 'rung_down_2', 'rung_down_1', 'rung_down_0'];

/** When a layer (or a whole recipe, following refs) stops sounding, from its start (s). */
export function recipeEnd(r: Recipe, table: Record<string, Recipe> = RECIPES, depth = 0): number {
  let end = 0;
  for (const l of r.layers) {
    if (l.src === 'ref') {
      const sub = table[l.name];
      if (sub && depth < 4) end = Math.max(end, (l.at ?? 0) + recipeEnd(sub, table, depth + 1));
    } else end = Math.max(end, (l.at ?? 0) + l.a + (l.hold ?? 0) + l.d);
  }
  return end;
}

/** The distance gain of a sound `d` metres from the listener: full within `ref`, then (ref / d)^1.2. */
export function distanceGain(d: number, refM = 8): number {
  return d <= refM ? 1 : Math.pow(refM / d, 1.2);
}
