/**
 * The music's instruments (agent maestro), each a model of how the real one makes its sound, as a pure function of
 * a note (pitch, how long it is held, how hard it is played) that returns mono samples:
 *
 * - struck bars (vibraphone, celesta, glockenspiel, tubular bell, timpani): a sum of decaying modes at the bar's own
 *   inharmonic ratios, the upper modes brighter for a harder stroke and dying sooner, the vibraphone's motor on the
 *   fundamental, and a pedal that damps the bar when the note ends;
 * - plucked strings (double bass pizzicato, harp, nylon guitar, balalaikas): a Karplus–Strong string, a delay line one
 *   period long with a loss filter in its loop, excited by a burst whose brightness follows the touch, plucked at a
 *   point along the string (a comb), damped by the hand when the note ends;
 * - winds (clarinet, flute, flugelhorn, cornet, euphonium, tuba, the bayan's reeds): two band-limited spectra, soft
 *   and loud, mixed by the instantaneous loudness, so a louder note is a brighter one; a scoop into the pitch, a
 *   breath of noise at the attack and under the tone, and a vibrato that arrives late;
 * - bowed strings: a section of detuned players, each with its own slow vibrato and a slow bow;
 * - drums (brushes, side drum, bass drum, tambourine): tuned noise with a body;
 * - the Radiophonic bleep: a sine that glides into its note.
 *
 * The beat group, the organs and the brass of 1967, some of them recordings, are in band67.ts and join the table here.
 *
 * Nothing here knows about Web Audio or the DOM: tests measure these in Node and tools/music/render.ts writes them out.
 * Every random thing comes from the note's own seed.
 */
import { band67, type Band67 } from './band67';
import { Biquad, edges, hz, readTable, rng, touch, wavetable } from './dsp';

export interface NoteIn {
  midi: number;
  /** Seconds the note is held (the key down, the bow moving). The sound may ring on after it. */
  dur: number;
  /** How hard it is played, 0 to 1. */
  vel: number;
  /** For the note's own small randomness (noise, a player's wobble). */
  seed?: number;
}

export type InstName =
  | 'vibes'
  | 'celesta'
  | 'glock'
  | 'bell'
  | 'timp'
  | 'bass'
  | 'harp'
  | 'guitar'
  | 'bala'
  | 'balabass'
  | 'clarinet'
  | 'flute'
  | 'flugel'
  | 'cornet'
  | 'euph'
  | 'tuba'
  | 'bayan'
  | 'strings'
  | 'brush'
  | 'tap'
  | 'snare'
  | 'bassdrum'
  | 'tamb'
  | 'bleep'
  | Band67;

export interface Instrument {
  label: string;
  /** Whether it can hold a note (a wind, a bow) or only strikes and rings. */
  sustained: boolean;
  /** Unpitched (drums): the note's pitch is ignored. */
  unpitched?: boolean;
  /** Struck once, and how long the note is written makes no difference to it. */
  struck?: boolean;
  /** The compass it is written for (MIDI), for the checks. */
  range: [number, number];
  render(n: NoteIn, sr: number): Float32Array;
}

const TAU = Math.PI * 2;

// ------------------------------------------------------------------ struck bars

interface ModalSpec {
  /** [ratio to the fundamental, amplitude, seconds to fall 60 dB at a middle touch]. */
  modes: [number, number, number][];
  /** How much a harder stroke brings up the upper modes (0: not at all). */
  hard: number;
  /** Seconds to fall 60 dB once the note is let go (the pedal, the hand). */
  damp: number;
  /** The vibraphone's motor: rate (Hz) and depth (0 to 1) of its tremolo. */
  tremolo?: [number, number];
  /** The mallet's knock: a short burst of low noise, its level. */
  thud?: number;
  /** Overall level. */
  level: number;
  /** Longest it may ring (s). */
  maxRing?: number;
}

function modal(n: NoteIn, sr: number, o: ModalSpec): Float32Array {
  const f0 = hz(n.midi);
  const v = Math.max(0, Math.min(1, n.vel));
  const longest = Math.max(...o.modes.map((m) => m[2]));
  const ring = Math.min(o.maxRing ?? 8, longest, Math.max(0.02, n.dur));
  const len = Math.ceil((ring + o.damp * 1.1 + 0.01) * sr);
  const out = new Float32Array(len);
  const held = Math.round(Math.max(0.02, n.dur) * sr);
  const r = rng(n.seed ?? 1);
  const g = touch(v) * o.level;
  // The mallet's contact: a softer stroke stays on the bar a little longer (a rounder attack).
  const atk = Math.round((0.0035 - 0.0022 * v) * sr);
  for (let k = 0; k < o.modes.length; k++) {
    const [ratio, amp0, t60] = o.modes[k]!;
    const f = f0 * ratio;
    if (f > Math.min(sr * 0.45, 12000)) continue;
    const amp = amp0 * Math.pow(0.3 + 0.7 * v, k * o.hard) * g;
    // A harder stroke rings its upper modes a touch shorter; the fundamental keeps its time.
    const life = k === 0 ? t60 : t60 * (1.15 - 0.3 * v);
    const d1 = Math.exp(-6.91 / (life * sr));
    const d2 = Math.exp(-6.91 / (Math.min(life, o.damp) * sr));
    const w = (TAU * f) / sr;
    const c = Math.cos(w);
    const s = Math.sin(w);
    let re = Math.cos(r() * TAU * 0.02);
    let im = Math.sin(r() * TAU * 0.02);
    let a = amp;
    const trem = k === 0 && o.tremolo;
    const tw = trem ? (TAU * o.tremolo![0]) / sr : 0;
    const tp = r() * TAU;
    for (let i = 0; i < len; i++) {
      const nr = re * c - im * s;
      im = re * s + im * c;
      re = nr;
      let x = im * a;
      if (trem) x *= 1 - o.tremolo![1] * (0.5 + 0.5 * Math.sin(tw * i + tp));
      out[i] = out[i]! + x;
      a *= i < held ? d1 : d2;
    }
  }
  for (let i = 0; i < atk && i < len; i++) out[i] = out[i]! * (0.5 - 0.5 * Math.cos((Math.PI * i) / atk));
  if (o.thud) {
    const lp = new Biquad('lowpass', 900 + 2500 * v, 0.7, sr);
    const tl = Math.round(0.012 * sr);
    for (let i = 0; i < tl && i < len; i++) out[i] = out[i]! + lp.run((r() * 2 - 1) * o.thud * g * Math.exp(-i / (0.003 * sr)));
  }
  return edges(out, sr, 0.001, 0.02);
}

// ------------------------------------------------------------------ plucked strings

interface PluckSpec {
  /** Seconds to fall 60 dB at middle C (lower strings ring longer, higher shorter, by `tilt`). */
  t60: number;
  /** How the ring time changes an octave up (0.7: 30 per cent shorter an octave higher). */
  tilt: number;
  /** The loop's damping of the upper partials: 0 (bright, steel) to 0.5 (dark, gut). */
  dark: number;
  /** The excitation's brightness at a full touch (Hz of its low-pass) and at a soft one. */
  bright: [number, number];
  /** Where along the string it is plucked (0 to 0.5): near the bridge is thinner. */
  pos: number;
  /** Seconds to fall 60 dB when the hand damps it. */
  damp: number;
  /** A body resonance or two: [Hz, Q, gain]. */
  body?: [number, number, number][];
  /** Low-pass on the way out (the instrument's top, the room). */
  tone?: number;
  level: number;
  maxRing?: number;
}

function pluck(n: NoteIn, sr: number, o: PluckSpec): Float32Array {
  const f = hz(n.midi);
  const v = Math.max(0, Math.min(1, n.vel));
  const r = rng(n.seed ?? 1);
  const t60 = o.t60 * Math.pow(o.tilt, (n.midi - 60) / 12);
  const ring = Math.min(o.maxRing ?? 6, t60, Math.max(0.03, n.dur));
  const len = Math.ceil((ring + o.damp + 0.02) * sr);
  const out = new Float32Array(len);
  // The loop: a delay of (period − the loss filter's own delay), read with linear interpolation.
  const s = o.dark;
  const period = sr / f;
  const D = period - s;
  const Di = Math.floor(D);
  const fr = D - Di;
  const L = Di + 4;
  const line = new Float32Array(L);
  // The excitation: one period of noise, low-passed by the touch, combed by the plucking point.
  const exc = new Float32Array(Math.ceil(period));
  const cut = o.bright[1] + (o.bright[0] - o.bright[1]) * v;
  const lp1 = new Biquad('lowpass', cut, 0.6, sr);
  const lp2 = new Biquad('lowpass', cut, 0.6, sr);
  let mean = 0;
  for (let i = 0; i < exc.length; i++) {
    exc[i] = lp2.run(lp1.run(r() * 2 - 1));
    mean += exc[i]!;
  }
  mean /= exc.length;
  const pd = Math.max(1, Math.round(o.pos * period));
  const raw = Float32Array.from(exc, (x) => x - mean);
  for (let i = 0; i < exc.length; i++) exc[i] = raw[i]! - (i >= pd ? raw[i - pd]! : 0);
  let peak = 0;
  for (const x of exc) peak = Math.max(peak, Math.abs(x));
  const eg = peak > 0 ? 1 / peak : 0;
  const g1 = Math.pow(0.001, 1 / (f * t60));
  const g2 = Math.pow(0.001, 1 / (f * Math.min(t60, o.damp)));
  const held = Math.round(ring * sr);
  let w = 0;
  let prev = 0;
  for (let i = 0; i < len; i++) {
    // y[n − D]: the sample D behind the write head.
    let ri = w - Di;
    if (ri < 0) ri += L;
    let ri1 = ri - 1;
    if (ri1 < 0) ri1 += L;
    const delayed = line[ri]! * (1 - fr) + line[ri1]! * fr;
    const filtered = (1 - s) * delayed + s * prev;
    prev = delayed;
    const y = (i < exc.length ? exc[i]! * eg : 0) + filtered * (i < held ? g1 : g2);
    line[w] = y;
    out[i] = y;
    w++;
    if (w === L) w = 0;
  }
  // The body and the top.
  if (o.body) {
    const dry = Float32Array.from(out);
    for (const [bf, q, bg] of o.body) {
      const bp = new Biquad('bandpass', bf, q, sr);
      for (let i = 0; i < len; i++) out[i] = out[i]! + bp.run(dry[i]!) * bg;
    }
  }
  if (o.tone) {
    const lp = new Biquad('lowpass', o.tone, 0.7, sr);
    for (let i = 0; i < len; i++) out[i] = lp.run(out[i]!);
  }
  const gain = touch(v) * o.level;
  for (let i = 0; i < len; i++) out[i] = out[i]! * gain;
  return edges(out, sr, 0.0015, 0.02);
}

// ------------------------------------------------------------------ winds

interface WindSpec {
  /** Harmonic amplitudes of a soft note and of a loud one (the loudness mixes them: brighter as louder). */
  soft: number[];
  loud: number[];
  /** Seconds to speak, and to stop. */
  attack: number;
  release: number;
  /** Vibrato: rate (Hz), depth (cents), and the seconds before it starts (it then grows over as long again). */
  vib: [number, number, number];
  /** Breath: level of the noise under the tone, and of the chiff at the attack; the noise's band (times f). */
  breath: number;
  chiff: number;
  band: number;
  /** Cents of scoop up into the note at the attack. */
  scoop: number;
  /** Above this the spectrum is let fall (a warm instrument, a mute), and never past 6 kHz. */
  air: number;
  level: number;
  /** A second reed a few cents away (the bayan). */
  beat?: number;
}

function wind(n: NoteIn, sr: number, o: WindSpec): Float32Array {
  const f0 = hz(n.midi);
  const v = Math.max(0, Math.min(1, n.vel));
  const r = rng(n.seed ?? 1);
  const dur = Math.max(0.06, n.dur);
  const len = Math.ceil((dur + o.release * 1.6 + 0.01) * sr);
  const out = new Float32Array(len);
  const maxHz = Math.min(6000, sr * 0.42);
  const shape = (amps: number[]) => amps.map((a, k) => a / (1 + Math.pow(((k + 1) * f0) / o.air, 2)));
  const soft = wavetable(shape(o.soft), f0, maxHz);
  const loud = wavetable(shape(o.loud), f0, maxHz);
  const peakA = touch(v) * o.level;
  const atk = o.attack * (1.25 - 0.4 * v);
  const nb = new Biquad('bandpass', Math.min(f0 * o.band, 7000), 1.2, sr);
  const vibRate = o.vib[0] * (0.95 + 0.1 * r());
  const vibPhase = r() * TAU;
  // A player's slow wobble of pitch and breath.
  const wob = r() * TAU;
  let ph = r();
  let ph2 = r();
  const second = o.beat ? Math.pow(2, o.beat / 1200) : 0;
  const rel = Math.round(dur * sr);
  let env = 0;
  // Control rate: the loudness, the pitch and the brightness are worked every K samples and held between.
  const K = 16;
  let A = 0;
  let inc = 0;
  let incB = 0;
  let b = 0;
  let chiffNow = 0;
  const relK = Math.exp((-1 * K) / (o.release * 0.3 * sr));
  for (let i = 0; i < len; i++) {
    if (i % K === 0) {
      const t = i / sr;
      // The loudness: a rise over the attack, a slight swell and fall through the note, and an exponential stop.
      if (i < rel) {
        const a = 1 - Math.exp(-t / (atk * 0.35));
        const swell = 1 + 0.06 * Math.sin(Math.PI * Math.min(1, t / Math.max(0.3, dur))) - 0.08 * Math.min(1, t / 4);
        env = a * swell;
      } else env *= relK;
      A = env * peakA;
      // Pitch: the scoop, the late vibrato, and a wobble.
      const vibAmt = t < o.vib[2] ? 0 : Math.min(1, (t - o.vib[2]) / Math.max(0.05, o.vib[2]));
      const vs = Math.sin(TAU * vibRate * t + vibPhase);
      const cents = -o.scoop * Math.exp(-t / 0.035) + o.vib[1] * vibAmt * vs + 3 * Math.sin(TAU * 0.7 * t + wob);
      const f = f0 * Math.pow(2, cents / 1200);
      inc = f / sr;
      incB = (f * second) / sr;
      // Brightness follows loudness (the vibrato's swell too).
      b = Math.min(1, Math.max(0, env * (0.35 + 0.65 * v) * (1 + 0.05 * vibAmt * vs)));
      chiffNow = i < rel ? o.chiff * Math.exp(-t / 0.025) : 0;
    }
    ph += inc;
    let x = readTable(soft, ph) * (1 - b) + readTable(loud, ph) * b;
    if (second) {
      ph2 += incB;
      x = 0.5 * x + 0.5 * (readTable(soft, ph2) * (1 - b) + readTable(loud, ph2) * b);
    }
    // Breath: steady under the tone, and a puff at the attack.
    const noise = nb.run(r() * 2 - 1) * (o.breath * env + chiffNow);
    out[i] = A * (x + noise);
  }
  return edges(out, sr, 0.003, 0.02);
}

// ------------------------------------------------------------------ bowed strings

function strings(n: NoteIn, sr: number): Float32Array {
  const f0 = hz(n.midi);
  const v = Math.max(0, Math.min(1, n.vel));
  const r = rng(n.seed ?? 1);
  const dur = Math.max(0.2, n.dur);
  const release = 0.55;
  const len = Math.ceil((dur + release * 1.6) * sr);
  const out = new Float32Array(len);
  const maxHz = Math.min(5000, sr * 0.42);
  // A bowed string's spectrum: a sawtooth's, let fall above the body's bright region.
  const amps = (bright: number) => Array.from({ length: 40 }, (_, k) => (1 / (k + 1)) / (1 + Math.pow(((k + 1) * f0) / (1600 + 2400 * bright), 2)));
  const dark = wavetable(amps(0), f0, maxHz);
  const light = wavetable(amps(1), f0, maxHz);
  const players = 5;
  const ps = Array.from({ length: players }, () => ({ det: (r() - 0.5) * 14, ph: r(), vr: 4.8 + r() * 1.2, vp: r() * TAU, vd: 8 + r() * 6, late: 0.15 + r() * 0.25 }));
  const atk = 0.28 + 0.3 * (1 - v);
  const peakA = (touch(v) * 0.22) / Math.sqrt(players);
  const rel = Math.round(dur * sr);
  const bow = new Biquad('bandpass', Math.min(f0 * 6, 5000), 0.8, sr);
  let env = 0;
  let b = 0;
  const K = 16;
  const incs = new Float64Array(players);
  const relK = Math.exp((-1 * K) / (release * 0.3 * sr));
  for (let i = 0; i < len; i++) {
    if (i % K === 0) {
      const t = i / sr;
      if (i < rel) env = (1 - Math.exp(-t / (atk * 0.4))) * (1 + 0.04 * Math.sin((Math.PI * t) / dur));
      else env *= relK;
      b = Math.min(1, env * (0.3 + 0.7 * v));
      for (let k = 0; k < players; k++) {
        const p = ps[k]!;
        const vib = t < p.late ? 0 : Math.min(1, (t - p.late) / 0.4) * p.vd * Math.sin(TAU * p.vr * t + p.vp);
        incs[k] = (f0 * Math.pow(2, (p.det + vib) / 1200)) / sr;
      }
    }
    let x = 0;
    for (let k = 0; k < players; k++) {
      const p = ps[k]!;
      p.ph += incs[k]!;
      x += readTable(dark, p.ph) * (1 - b) + readTable(light, p.ph) * b;
    }
    out[i] = env * peakA * (x + bow.run(r() * 2 - 1) * 0.15);
  }
  return edges(out, sr, 0.005, 0.03);
}

// ------------------------------------------------------------------ drums

function noiseHit(n: NoteIn, sr: number, o: { len: number; bands: [string, number, number, number, number][]; tones?: [number, number, number, number][]; level: number; attack?: number }): Float32Array {
  // bands: [type, Hz, Q, gain, decay s]; tones: [Hz start, Hz end, gain, decay s].
  const v = Math.max(0, Math.min(1, n.vel));
  const r = rng(n.seed ?? 1);
  const len = Math.ceil(o.len * sr);
  const out = new Float32Array(len);
  const g = touch(v) * o.level;
  const atk = Math.max(1, Math.round((o.attack ?? 0.001) * sr));
  for (const [type, f, q, bg, dec] of o.bands) {
    const bq = new Biquad(type as 'bandpass', f * (0.9 + 0.2 * v), q, sr);
    const d = Math.exp(-1 / (dec * sr));
    let a = bg * g;
    for (let i = 0; i < len; i++) {
      const e = i < atk ? i / atk : 1;
      out[i] = out[i]! + bq.run(r() * 2 - 1) * a * e;
      a *= d;
    }
  }
  for (const [fa, fb, tg, dec] of o.tones ?? []) {
    let ph = 0;
    const d = Math.exp(-1 / (dec * sr));
    let a = tg * g;
    for (let i = 0; i < len; i++) {
      const f = fb + (fa - fb) * Math.exp(-i / (0.03 * sr));
      ph += f / sr;
      const e = i < atk ? i / atk : 1;
      out[i] = out[i]! + Math.sin(TAU * ph) * a * e;
      a *= d;
    }
  }
  return edges(out, sr, 0.001, 0.01);
}

/** A brush drawn across the head: a swish that rises and falls. */
function brush(n: NoteIn, sr: number): Float32Array {
  const v = Math.max(0, Math.min(1, n.vel));
  const r = rng(n.seed ?? 1);
  const dur = Math.min(0.5, Math.max(0.12, n.dur));
  const len = Math.ceil((dur + 0.08) * sr);
  const out = new Float32Array(len);
  const bp = new Biquad('bandpass', 3600, 0.45, sr);
  const lp = new Biquad('lowpass', 9000, 0.7, sr);
  const g = touch(v) * 0.2;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const e = t < dur ? Math.sin((Math.PI * t) / dur) ** 1.5 : 0;
    out[i] = lp.run(bp.run(r() * 2 - 1)) * e * g;
  }
  return edges(out, sr, 0.004, 0.02);
}

// ------------------------------------------------------------------ the bleep

function bleep(n: NoteIn, sr: number): Float32Array {
  const f0 = hz(n.midi);
  const v = Math.max(0, Math.min(1, n.vel));
  const dur = Math.max(0.08, n.dur);
  const len = Math.ceil((dur + 0.25) * sr);
  const out = new Float32Array(len);
  const g = touch(v) * 0.16;
  let ph = 0;
  const rel = dur * sr;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const f = f0 * Math.pow(2, (100 * Math.exp(-t / 0.03) + 12 * Math.sin(TAU * 6 * t) * Math.min(1, t / 0.2)) / 1200);
    ph += f / sr;
    const e = i < rel ? 1 - Math.exp(-t / 0.008) : Math.exp(-(i - rel) / (0.06 * sr));
    out[i] = g * e * (Math.sin(TAU * ph) + 0.08 * Math.sin(TAU * 2 * ph));
  }
  return edges(out, sr, 0.004, 0.02);
}

// ------------------------------------------------------------------ the instruments

const C = (render: Instrument['render'], label: string, sustained: boolean, range: [number, number], unpitched = false): Instrument => ({ render, label, sustained, range, unpitched });

export const INSTRUMENTS: Record<InstName, Instrument> = {
  // A vibraphone: aluminium bars tuned so that the second mode is two octaves up, the motor turning slowly, soft yarn.
  vibes: C((n, sr) => modal(n, sr, { modes: [[1, 1, 3.2], [3.99, 0.1, 0.7], [9.9, 0.025, 0.18]], hard: 1.5, damp: 0.22, tremolo: [4.6, 0.2], thud: 0.12, level: 0.3, maxRing: 4 }), 'Vibraphone', false, [53, 89]),
  // A celesta: hammers on steel plates over wooden resonators; a short, sweet ring.
  celesta: C((n, sr) => modal(n, sr, { modes: [[1, 1, 1.4], [3.0, 0.12, 0.4], [6.2, 0.03, 0.12]], hard: 1.2, damp: 0.18, thud: 0.08, level: 0.24, maxRing: 1.6 }), 'Celesta', false, [60, 96]),
  // A glockenspiel: free steel bars, their modes at the free bar's ratios.
  glock: C((n, sr) => modal(n, sr, { modes: [[1, 1, 1.8], [2.76, 0.22, 0.5], [5.4, 0.07, 0.2], [8.93, 0.025, 0.1]], hard: 1.4, damp: 0.5, thud: 0.05, level: 0.14, maxRing: 2 }), 'Glockenspiel', false, [72, 103]),
  // A clock's bell: hum, prime, tierce, quint and nominal, ringing long.
  bell: C((n, sr) => modal(n, sr, { modes: [[0.5, 0.6, 5], [1, 1, 3.5], [1.19, 0.5, 2.6], [1.5, 0.3, 2], [2, 0.35, 1.6], [2.5, 0.1, 1], [3.0, 0.06, 0.7]], hard: 0.8, damp: 2.5, thud: 0.1, level: 0.16, maxRing: 6 }), 'Clock bell', false, [55, 79]),
  // Timpani: a kettle's membrane modes, tuned, with the felt's thump.
  timp: C((n, sr) => modal(n, sr, { modes: [[1, 1, 1.8], [1.5, 0.45, 1.3], [1.98, 0.25, 1.0], [2.44, 0.12, 0.7], [2.9, 0.05, 0.5]], hard: 1, damp: 0.6, thud: 0.6, level: 0.42, maxRing: 2.2 }), 'Timpani', false, [40, 57]),
  // A double bass, pizzicato: gut strings, plucked with the side of a finger over the fingerboard; a big body.
  bass: C((n, sr) => pluck(n, sr, { t60: 0.7, tilt: 0.85, dark: 0.48, bright: [1300, 450], pos: 0.22, damp: 0.12, body: [[98, 1.6, 0.5], [190, 2, 0.25]], tone: 1900, level: 0.75, maxRing: 1.6 }), 'Double bass (pizzicato)', false, [28, 55]),
  // A concert harp: gut and nylon, plucked in the middle, ringing long.
  harp: C((n, sr) => pluck(n, sr, { t60: 2.6, tilt: 0.75, dark: 0.3, bright: [4200, 1500], pos: 0.4, damp: 0.25, body: [[220, 1.2, 0.15]], tone: 5200, level: 0.42, maxRing: 3.5 }), 'Harp', false, [36, 91]),
  // A nylon-strung guitar: plucked with the flesh of the thumb, a hollow body.
  guitar: C((n, sr) => pluck(n, sr, { t60: 1.6, tilt: 0.8, dark: 0.38, bright: [3400, 1200], pos: 0.18, damp: 0.08, body: [[105, 2, 0.35], [205, 2, 0.2]], tone: 4400, level: 0.45, maxRing: 2.5 }), 'Guitar', false, [40, 81]),
  // A prima balalaika: steel strings, struck near the bridge with the forefinger; bright and soon gone.
  bala: C((n, sr) => pluck(n, sr, { t60: 0.9, tilt: 0.8, dark: 0.12, bright: [4200, 1800], pos: 0.12, damp: 0.06, body: [[440, 1.5, 0.2]], tone: 4200, level: 0.3, maxRing: 1.2 }), 'Balalaika', false, [62, 88]),
  // A contrabass balalaika: a low string struck with a leather plectrum.
  balabass: C((n, sr) => pluck(n, sr, { t60: 1.0, tilt: 0.85, dark: 0.38, bright: [1400, 600], pos: 0.15, damp: 0.1, body: [[90, 1.4, 0.5]], tone: 1800, level: 0.7, maxRing: 1.4 }), 'Contrabass balalaika', false, [28, 55]),
  // A clarinet: a cylinder stopped at one end, so the odd harmonics lead in the low register; a soft reed.
  clarinet: C((n, sr) => wind(n, sr, { soft: [1, 0.02, 0.22, 0.02, 0.07, 0.01, 0.03], loud: [1, 0.08, 0.55, 0.1, 0.35, 0.08, 0.2, 0.06, 0.1, 0.04], attack: 0.05, release: 0.1, vib: [4.8, 6, 0.45], breath: 0.05, chiff: 0.25, band: 3, scoop: 12, air: 2700, level: 0.18 }), 'Clarinet', true, [50, 86]),
  // A flute: nearly a sine, a breath of air through it, a chiff as it speaks.
  flute: C((n, sr) => wind(n, sr, { soft: [1, 0.1, 0.03], loud: [1, 0.3, 0.12, 0.05, 0.02], attack: 0.06, release: 0.12, vib: [5.2, 14, 0.3], breath: 0.12, chiff: 0.5, band: 2, scoop: 10, air: 3400, level: 0.17 }), 'Flute', true, [60, 96]),
  // A flugelhorn: a conical bore and a deep cup; dark and round, brighter as it is pushed.
  flugel: C((n, sr) => wind(n, sr, { soft: [1, 0.32, 0.1, 0.03], loud: [1, 0.6, 0.4, 0.25, 0.14, 0.08, 0.04], attack: 0.045, release: 0.12, vib: [5, 9, 0.4], breath: 0.025, chiff: 0.18, band: 4, scoop: 18, air: 2100, level: 0.2 }), 'Flugelhorn', true, [52, 84]),
  // A cornet (the band's): brighter than the flugelhorn, a quicker tongue.
  cornet: C((n, sr) => wind(n, sr, { soft: [1, 0.45, 0.2, 0.08, 0.03], loud: [1, 0.8, 0.65, 0.5, 0.38, 0.27, 0.18, 0.1, 0.06], attack: 0.03, release: 0.09, vib: [5.4, 8, 0.35], breath: 0.02, chiff: 0.2, band: 5, scoop: 15, air: 2600, level: 0.17 }), 'Cornet', true, [52, 84]),
  // A euphonium: the band's tenor voice, round.
  euph: C((n, sr) => wind(n, sr, { soft: [1, 0.35, 0.1, 0.03], loud: [1, 0.6, 0.38, 0.22, 0.12, 0.06], attack: 0.05, release: 0.12, vib: [4.8, 6, 0.5], breath: 0.02, chiff: 0.12, band: 4, scoop: 12, air: 1100, level: 0.2 }), 'Euphonium', true, [40, 72]),
  // A tuba: the band's floor.
  tuba: C((n, sr) => wind(n, sr, { soft: [1, 0.3, 0.08], loud: [1, 0.55, 0.32, 0.18, 0.09, 0.05], attack: 0.06, release: 0.1, vib: [4, 3, 0.6], breath: 0.02, chiff: 0.1, band: 4, scoop: 8, air: 600, level: 0.32 }), 'Tuba', true, [28, 58]),
  // A bayan: free reeds in pairs a few cents apart, a bellows' swell.
  bayan: C((n, sr) => wind(n, sr, { soft: [1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.12, 0.1], loud: [1, 0.7, 0.5, 0.4, 0.32, 0.26, 0.2, 0.16, 0.12, 0.1], attack: 0.07, release: 0.08, vib: [0, 0, 9], breath: 0.01, chiff: 0.05, band: 3, scoop: 0, air: 1400, level: 0.09, beat: 7 }), 'Bayan', true, [43, 84]),
  // A small section of strings, bowed.
  strings: C(strings, 'Strings', true, [36, 88]),
  // Brushes: a stroke across the snare's head.
  brush: C(brush, 'Brushes (sweep)', false, [0, 127], true),
  // A brush's tap on the head, with the snares under it.
  tap: C((n, sr) => noiseHit(n, sr, { len: 0.18, bands: [['bandpass', 3800, 0.7, 0.1, 0.035], ['bandpass', 1200, 1.2, 0.05, 0.05]], tones: [[230, 190, 0.05, 0.05]], level: 1 }), 'Brushes (tap)', false, [0, 127], true),
  // A side drum: the head's body and the snares' rattle.
  snare: C((n, sr) => noiseHit(n, sr, { len: 0.3, bands: [['bandpass', 2400, 0.8, 0.12, 0.09], ['bandpass', 900, 1, 0.06, 0.06]], tones: [[260, 185, 0.12, 0.06], [400, 330, 0.05, 0.04]], level: 1 }), 'Side drum', false, [0, 127], true),
  // A bass drum, a soft beater.
  bassdrum: C((n, sr) => noiseHit(n, sr, { len: 0.7, bands: [['lowpass', 220, 0.7, 0.18, 0.06]], tones: [[95, 52, 0.55, 0.32]], level: 1, attack: 0.003 }), 'Bass drum', false, [0, 127], true),
  // A tambourine's jingles: small brass discs, a cluster of inharmonic rings and a rattle.
  tamb: C((n, sr) => noiseHit(n, sr, { len: 0.22, bands: [['bandpass', 6800, 2, 0.05, 0.05], ['bandpass', 9200, 3, 0.035, 0.04], ['highpass', 5000, 0.7, 0.02, 0.06]], level: 1 }), 'Tambourine', false, [0, 127], true),
  // The Radiophonic Workshop next door: a sine gliding into its note.
  bleep: C(bleep, 'Radiophonic bleep', false, [72, 96]),
  // The band of 1967 (band67.ts).
  ...band67({ hit: noiseHit, cornet: (n, sr) => INSTRUMENTS.cornet.render(n, sr), euph: (n, sr) => INSTRUMENTS.euph.render(n, sr) }),
};

export const INST_NAMES = Object.keys(INSTRUMENTS) as InstName[];

/** One note of an instrument, as samples at `sr`. */
export function renderNote(inst: InstName, n: NoteIn, sr: number): Float32Array {
  return INSTRUMENTS[inst].render(n, sr);
}
