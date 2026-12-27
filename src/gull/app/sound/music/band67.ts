/**
 * The band of 1967 (agent score67): what the session men brought that the light orchestra (instruments.ts) had not.
 * Two kinds, and which is which is in the ledger (../ledger.ts):
 *
 * - recordings, where a model would be heard as one: the stick kit, the bongos and the shaken tambourine, the
 *   hollow-bodied electric guitar (clean, with its amplifier's spring and tremolo, and through a fuzz box), the
 *   muted flat-wound bass played with a plectrum, the trumpet (open, and with a cup in it), the tenor trombone and
 *   the public bar's upright. Each has a model behind it, played until the recording has come, or for good if it
 *   never does;
 * - models, where the real thing was itself a machine or a row of plucked strings: the transistor organ, the
 *   tonewheel organ and its turning speaker, the reed electric piano, the harpsichord and the cimbalom.
 */
import type { Instrument, NoteIn } from './instruments';
import { Biquad, edges, hz, readTable, rng, touch, wavetable } from './dsp';
import { recorded } from './recorded';

type Render = Instrument['render'];
const TAU = Math.PI * 2;
/** Which of the strokes on hand a note takes: the mixer gives each note one of three seeds (mix.ts). */
const takeOf = (n: NoteIn) => Math.max(0, Math.floor((n.seed ?? 0) / 7919) - 1);

// ------------------------------------------------------------------ the recorded ones

/** A stroke on the kit: as recorded, a little darker when it is soft. */
const drum =
  (voice: string, seconds: number, level: number, dark: number, stand: Render): Render =>
  (n, sr) => {
    const x = recorded(voice, 60, seconds, sr, takeOf(n));
    if (!x) return stand(n, sr);
    const v = Math.max(0, Math.min(1, n.vel));
    const lp = new Biquad('lowpass', dark + (15000 - dark) * v, 0.6, sr);
    const g = touch(v) * level;
    for (let i = 0; i < x.length; i++) x[i] = lp.run(x[i]!) * g;
    return edges(x, sr, 0.001, 0.02);
  };

interface Take {
  voice: string;
  hold?: boolean;
  /** Longest it rings (s), and seconds to die when it is let go. */
  max: number;
  release: number;
  /** The low-pass of a soft touch and of a hard one (Hz). */
  tone: [number, number];
  level: number;
}

const note =
  (o: Take, stand: Render): Render =>
  (n, sr) => {
    const dur = Math.max(0.05, Math.min(o.max, n.dur));
    const x = recorded(o.voice, n.midi, dur + o.release * 1.7, sr, 0, o.hold);
    if (!x) return stand(n, sr);
    const v = Math.max(0, Math.min(1, n.vel));
    const lp = new Biquad('lowpass', o.tone[0] + (o.tone[1] - o.tone[0]) * v, 0.7, sr);
    const g = touch(v) * o.level;
    const rel = Math.round(dur * sr);
    const k = Math.exp(-1 / (o.release * 0.3 * sr));
    let e = 1;
    for (let i = 0; i < x.length; i++) {
      if (i > rel) e *= k;
      x[i] = lp.run(x[i]!) * g * e;
    }
    return edges(x, sr, 0.001, 0.02);
  };

/**
 * A guitar amplifier: its tremolo, and its spring. The spring is two delays of a twentieth of a second going round,
 * their echoes smeared by a row of all-passes, so that each comes back as a chirp: the drip a real one has.
 */
function amp(x: Float32Array, sr: number, o: { spring: number; tremolo?: number; seed?: number }): Float32Array {
  const out = new Float32Array(x.length + Math.round(0.75 * sr));
  const r = rng(o.seed ?? 1);
  const phase = r() * TAU;
  const lp = new Biquad('lowpass', 3400, 0.7, sr);
  const hp = new Biquad('highpass', 220, 0.7, sr);
  const D = [0.0413, 0.0547].map((s) => ({ buf: new Float32Array(Math.round(s * sr)), i: 0 }));
  const M = 7;
  const ap = Array.from({ length: 10 }, () => ({ x: new Float32Array(M), y: new Float32Array(M), i: 0 }));
  for (let i = 0; i < out.length; i++) {
    let d = x[i] ?? 0;
    if (o.tremolo) d *= 1 - o.tremolo * (0.5 + 0.5 * Math.sin((TAU * 5.4 * i) / sr + phase));
    let s = hp.run(lp.run(d));
    for (const a of ap) {
      const y = -0.62 * s + a.x[a.i]! + 0.62 * a.y[a.i]!;
      a.x[a.i] = s;
      a.y[a.i] = y;
      if (++a.i === M) a.i = 0;
      s = y;
    }
    let wet = 0;
    for (const l of D) {
      const y = l.buf[l.i]!;
      wet += y;
      l.buf[l.i] = s + y * 0.6;
      if (++l.i === l.buf.length) l.i = 0;
    }
    out[i] = d + wet * o.spring;
  }
  return edges(out, sr, 0.0005, 0.12);
}

/** A fuzz box: the string driven until it is nearly square, its top taken off by a small speaker. */
function fuzzed(x: Float32Array, sr: number, level: number): Float32Array {
  let peak = 1e-6;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const hp = new Biquad('highpass', 110, 0.7, sr);
  const lp = new Biquad('lowpass', 2300, 0.8, sr);
  const lp2 = new Biquad('lowpass', 3000, 0.7, sr);
  for (let i = 0; i < x.length; i++) {
    const v = x[i]! / peak;
    // Leaning one way, so that it has the even harmonics of one tired transistor; and shut when the string has gone.
    const gate = Math.min(1, Math.abs(v) * 40);
    x[i] = lp2.run(lp.run(hp.run((Math.tanh(9 * v + 0.35) - Math.tanh(0.35)) * gate))) * level * peak * 2.2;
  }
  return edges(x, sr, 0.0015, 0.03);
}

/** A cup in a trumpet's bell: the bottom gone, a nose at a kilohertz and a half, the top shut. */
function cupped(x: Float32Array, sr: number, level: number): Float32Array {
  const hp = new Biquad('highpass', 420, 0.7, sr);
  const nose = new Biquad('bandpass', 1350, 1.1, sr);
  const lp = new Biquad('lowpass', 3200, 0.7, sr);
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    x[i] = lp.run(0.55 * hp.run(v) + 0.9 * nose.run(v)) * level;
  }
  return edges(x, sr, 0.002, 0.02);
}

// ------------------------------------------------------------------ the modelled ones

interface OrganSpec {
  /** [times the note's pitch, level, whether it goes to the horn]. */
  stops: [number, number, boolean][];
  /** The vibrato or the turning speaker: turns a second, depth in cents, depth of the loudness. */
  turn: [number, number, number];
  /** Harmonics inside each stop (a divider's near-square, a tonewheel's sine). */
  wave: number[];
  click: number;
  top: number;
  level: number;
}

const organ =
  (o: OrganSpec): Render =>
  (n, sr) => {
    const f = hz(n.midi);
    const v = Math.max(0, Math.min(1, n.vel));
    const r = rng(n.seed ?? 1);
    const dur = Math.max(0.06, n.dur);
    const len = Math.ceil((dur + 0.06) * sr);
    const out = new Float32Array(len);
    const g = touch(v) * o.level;
    const stops = o.stops.filter(([m]) => f * m < 5200).map(([m, a, horn]) => ({ a, horn, inc: (f * m) / sr, ph: r(), t: wavetable(o.wave, f * m, Math.min(7000, sr * 0.42)) }));
    const turn = r() * TAU;
    const lp = new Biquad('lowpass', o.top, 0.6, sr);
    const cl = new Biquad('bandpass', 2600, 0.9, sr);
    const rel = dur * sr;
    let bend = 1;
    let hornA = 1;
    let drumA = 1;
    for (let i = 0; i < len; i++) {
      if (i % 16 === 0) {
        // The horn turns; the drum under it turns slower and only swells.
        const w = turn + (TAU * o.turn[0] * i) / sr;
        bend = Math.pow(2, (o.turn[1] * Math.sin(w)) / 1200);
        hornA = 1 - o.turn[2] * (0.5 + 0.5 * Math.cos(w));
        drumA = 1 - 0.5 * o.turn[2] * (0.5 + 0.5 * Math.cos(w * 0.83 + 1));
      }
      let h = 0;
      let d = 0;
      for (const s of stops) {
        s.ph += s.inc * (s.horn ? bend : 1);
        const y = readTable(s.t, s.ph) * s.a;
        if (s.horn) h += y;
        else d += y;
      }
      const e = i < rel ? 1 - Math.exp(-i / (0.004 * sr)) : Math.exp(-(i - rel) / (0.012 * sr));
      const click = i < 0.02 * sr ? cl.run(r() * 2 - 1) * o.click * Math.exp(-i / (0.004 * sr)) : 0;
      out[i] = g * e * (lp.run(h * hornA + d * drumA) + click);
    }
    return edges(out, sr, 0.002, 0.012);
  };

/** Partials that each die at their own rate, with a hammer's or a quill's noise before them. */
const struck =
  (o: { partials: (v: number, f: number) => [number, number, number][]; damp: number; noise: number; noiseHz: number; tremolo?: [number, number]; course?: number; max: number; level: number }): Render =>
  (n, sr) => {
    const f = hz(n.midi);
    const v = Math.max(0, Math.min(1, n.vel));
    const r = rng(n.seed ?? 1);
    const dur = Math.min(o.max, Math.max(0.04, n.dur));
    const len = Math.ceil((dur + o.damp + 0.02) * sr);
    const out = new Float32Array(len);
    const held = Math.round(dur * sr);
    const g = touch(v) * o.level;
    const strings = o.course ? [1 - o.course, 1 + o.course] : [1];
    for (const [m, a, t60] of o.partials(v, f)) {
      if (f * m > Math.min(9000, sr * 0.42)) continue;
      for (const s of strings) {
        const w = (TAU * f * m * s) / sr;
        const c = 2 * Math.cos(w);
        const p0 = r() * 0.4;
        let y1 = Math.sin(p0 - w);
        let y2 = Math.sin(p0 - 2 * w);
        let amp = (a * g) / strings.length;
        const d1 = Math.exp(-6.91 / (t60 * sr));
        const d2 = Math.exp(-6.91 / (Math.min(t60, o.damp) * sr));
        for (let i = 0; i < len; i++) {
          const y = c * y1 - y2;
          y2 = y1;
          y1 = y;
          out[i] = out[i]! + y * amp;
          amp *= i < held ? d1 : d2;
        }
      }
    }
    const bp = new Biquad('bandpass', o.noiseHz, 0.8, sr);
    const nl = Math.min(len, Math.round(0.03 * sr));
    for (let i = 0; i < nl; i++) out[i] = out[i]! + bp.run(r() * 2 - 1) * o.noise * g * Math.exp(-i / (0.005 * sr));
    if (o.tremolo) {
      const p = r() * TAU;
      for (let i = 0; i < len; i++) out[i] = out[i]! * (1 - o.tremolo[1] * (0.5 + 0.5 * Math.sin((TAU * o.tremolo[0] * i) / sr + p)));
    }
    return edges(out, sr, 0.0012, 0.02);
  };

const steel = struck({ partials: (v) => Array.from({ length: 9 }, (_, k) => [(k + 1) * (1 + 0.0004 * k * k), Math.pow(0.42 + 0.3 * v, k) * (0.4 + Math.abs(Math.sin((k + 1) * 0.55))), 2.4 / (1 + 0.6 * k)]), damp: 0.07, noise: 0.15, noiseHz: 2200, max: 2.4, level: 0.2 });
const lowString = struck({ partials: (v) => Array.from({ length: 6 }, (_, k) => [k + 1, Math.pow(0.4 + 0.2 * v, k), 1.1 / (1 + 0.8 * k)]), damp: 0.06, noise: 0.3, noiseHz: 1300, max: 1.5, level: 0.32 });
const hammered = struck({ partials: (v) => Array.from({ length: 8 }, (_, k) => [(k + 1) * (1 + 0.0005 * k * k), Math.pow(0.35 + 0.28 * v, k), 2.2 / (1 + 0.5 * k)]), damp: 0.16, noise: 0.2, noiseHz: 900, course: 0.0006, max: 2, level: 0.2 });

const egtrRec: Take = { voice: 'egtr', max: 2.1, release: 0.07, tone: [1700, 4300], level: 0.62 };

export type Band67 = 'kick' | 'snr' | 'ghost' | 'xstick' | 'hat' | 'hato' | 'hatp' | 'ride' | 'crash' | 'tomhi' | 'tomlo' | 'bongohi' | 'bongolo' | 'jingle' | 'egtr' | 'twang' | 'fuzz' | 'ebass' | 'trumpet' | 'mutetpt' | 'trombone' | 'piano' | 'combo' | 'tone' | 'epiano' | 'harpsi' | 'cimbalom';

/** What stands in for the recorded drums and brass: the light orchestra's own models, handed in by instruments.ts. */
export interface StandIns {
  hit: (n: NoteIn, sr: number, o: { len: number; bands: [string, number, number, number, number][]; tones?: [number, number, number, number][]; level: number; attack?: number }) => Float32Array;
  cornet: Render;
  euph: Render;
}

export function band67(s: StandIns): Record<Band67, Instrument> {
  const D = (render: Render, label: string): Instrument => ({ render, label, sustained: false, range: [0, 127], unpitched: true, struck: true });
  const P = (render: Render, label: string, sustained: boolean, range: [number, number]): Instrument => ({ render, label, sustained, range });
  const hit =
    (o: Parameters<StandIns['hit']>[2]): Render =>
    (n, sr) =>
      s.hit(n, sr, o);
  const skin = (hzAt: number, len: number, level: number): Render => hit({ len, bands: [['bandpass', hzAt * 6, 0.8, 0.12, 0.02]], tones: [[hzAt * 1.25, hzAt, 0.4, len * 0.3]], level });
  const brass = (len: number, dec: number, level: number): Render => hit({ len, bands: [['highpass', 6000, 0.7, 0.09, dec], ['bandpass', 4200, 1.5, 0.05, dec * 0.7]], level });
  const open = note({ voice: 'trumpet', hold: true, max: 6, release: 0.09, tone: [1500, 4600], level: 0.5 }, s.cornet);
  const clean = note(egtrRec, steel);
  return {
    kick: D(drum('kick', 0.5, 0.66, 2200, hit({ len: 0.4, bands: [['lowpass', 900, 0.7, 0.2, 0.015]], tones: [[120, 55, 0.4, 0.12]], level: 1, attack: 0.002 })), 'Kit: bass drum'),
    snr: D(drum('snr', 0.45, 0.36, 5000, hit({ len: 0.3, bands: [['bandpass', 2600, 0.7, 0.14, 0.07], ['highpass', 4000, 0.7, 0.05, 0.06]], tones: [[250, 190, 0.12, 0.05]], level: 1 })), 'Kit: snare'),
    ghost: D(drum('ghost', 0.26, 0.17, 5000, hit({ len: 0.16, bands: [['bandpass', 2600, 0.7, 0.1, 0.03]], tones: [[230, 190, 0.05, 0.03]], level: 0.8 })), 'Kit: snare, a ghost note'),
    xstick: D(drum('xstick', 0.28, 0.24, 5000, hit({ len: 0.12, bands: [['bandpass', 1900, 3, 0.3, 0.012]], tones: [[820, 800, 0.14, 0.02]], level: 1 })), 'Kit: stick across the rim'),
    hat: D(drum('hat', 0.24, 0.13, 6000, brass(0.09, 0.02, 1)), 'Kit: hi-hat, shut'),
    hato: D(drum('hato', 0.85, 0.12, 6000, brass(0.6, 0.16, 0.8)), 'Kit: hi-hat, open'),
    hatp: D(drum('hatp', 0.28, 0.1, 5000, brass(0.07, 0.015, 0.8)), 'Kit: hi-hat, by the foot'),
    ride: D(drum('ride', 1.6, 0.12, 6000, brass(1.2, 0.3, 0.6)), 'Kit: ride cymbal'),
    crash: D(drum('crash', 2.5, 0.2, 5000, brass(2, 0.5, 1)), 'Kit: crash cymbal'),
    tomhi: D(drum('tomhi', 0.6, 0.46, 3000, skin(150, 0.5, 0.45)), 'Kit: small tom-tom'),
    tomlo: D(drum('tomlo', 0.75, 0.52, 2500, skin(92, 0.7, 0.5)), 'Kit: floor tom-tom'),
    bongohi: D(drum('bongohi', 0.3, 0.26, 4000, skin(390, 0.2, 0.34)), 'Bongos: the small one'),
    bongolo: D(drum('bongolo', 0.36, 0.28, 4000, skin(270, 0.28, 0.36)), 'Bongos: the large one'),
    jingle: D(drum('jingle', 0.3, 0.11, 5000, brass(0.2, 0.05, 0.8)), 'Tambourine, shaken'),
    egtr: P(clean, 'Electric guitar', false, [40, 86]),
    twang: P((n, sr) => amp(clean({ ...n, vel: Math.min(1, n.vel * 1.05) }, sr), sr, { spring: 0.2, tremolo: 0.32, seed: n.seed }), 'Electric guitar: spring and tremolo', false, [40, 86]),
    fuzz: P((n, sr) => fuzzed(note({ ...egtrRec, tone: [4000, 5000] }, steel)(n, sr), sr, 0.2), 'Electric guitar: through a fuzz box', false, [40, 81]),
    ebass: P(note({ voice: 'ebass', max: 1.5, release: 0.05, tone: [700, 2600], level: 0.62 }, lowString), 'Electric bass (plectrum)', false, [28, 55]),
    trumpet: P(open, 'Trumpet', true, [55, 84]),
    mutetpt: P((n, sr) => cupped(open(n, sr), sr, 0.95), 'Trumpet, muted', true, [55, 84]),
    trombone: P(note({ voice: 'trombone', hold: true, max: 6, release: 0.1, tone: [900, 3000], level: 0.5 }, s.euph), 'Trombone', true, [40, 69]),
    piano: P(note({ voice: 'piano', max: 1.8, release: 0.16, tone: [1300, 4800], level: 0.5 }, hammered), 'Upright piano (the public bar’s)', false, [36, 86]),
    // A transistor organ: dividers' near-square waves, an eight and a four foot and a reed, a quick vibrato.
    combo: P(organ({ stops: [[1, 1, true], [2, 0.55, true], [4, 0.16, true]], turn: [6.6, 9, 0.12], wave: [1, 0, 0.3, 0, 0.16, 0, 0.1, 0, 0.06], click: 0.12, top: 3000, level: 0.085 }), 'Transistor organ', true, [48, 91]),
    // A tonewheel organ: sines by the drawbar, the key's click, the horn turning above and the drum below.
    tone: P(organ({ stops: [[1, 1, false], [2, 0.75, true], [3, 0.5, true], [4, 0.22, true], [6, 0.12, true]], turn: [6.2, 14, 0.42], wave: [1, 0.03, 0.02], click: 0.3, top: 3600, level: 0.095 }), 'Tonewheel organ, its speaker turning', true, [40, 86]),
    // A reed electric piano: a steel reed by a pick-up, so that a hard note leans and barks.
    epiano: P(struck({ partials: (v) => [[1, 1, 2.6], [2, 0.12 + 0.35 * v, 1.5], [3, 0.03 + 0.2 * v, 0.9], [4, 0.12 * v, 0.6], [5, 0.07 * v, 0.4], [7.1, 0.03, 0.08]], damp: 0.12, noise: 0.12, noiseHz: 1200, tremolo: [5.6, 0.3], max: 2.6, level: 0.23 }), 'Electric piano', false, [40, 88]),
    // A harpsichord: a quill's snap on brass, every partial there from the first and nothing to be done about how loud.
    harpsi: P(struck({ partials: (_v, f) => Array.from({ length: 16 }, (_, k) => [(k + 1) * (1 + 0.00006 * k * k), (0.35 + 0.65 * Math.abs(Math.sin((k + 1) * 0.42))) / (1 + 0.32 * k) / (1 + ((k + 1) * f) / 4200), 1.5 / (1 + 0.12 * k)]), damp: 0.09, noise: 0.35, noiseHz: 3000, course: 0.0004, max: 1.5, level: 0.13 }), 'Harpsichord', false, [41, 88]),
    // A cimbalom: courses of wire under cotton-wrapped beaters, ringing into one another.
    cimbalom: P(struck({ partials: (v) => Array.from({ length: 9 }, (_, k) => [(k + 1) * (1 + 0.0009 * k * k), Math.pow(0.52 + 0.2 * v, k) * (k === 1 ? 1.2 : 1), 2.6 / (1 + 0.45 * k)]), damp: 0.5, noise: 0.22, noiseHz: 1900, course: 0.0011, max: 2.2, level: 0.15 }), 'Cimbalom', false, [45, 88]),
  };
}
