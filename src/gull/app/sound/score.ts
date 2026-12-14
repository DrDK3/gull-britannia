/**
 * The music, as notes: a little municipal brass band (tuba, cornet, horns, a side drum) with a BBC Radiophonic
 * Workshop in the next room (sine bleeps that glide, a bell). No known tune: every melody is made here from the
 * chords by a seeded random walk, so it is the same every time and belongs to nobody else.
 *
 * Pure (no Web Audio, no DOM): `barNotes(track, bar, tension)` says what plays in one bar, and `noteRecipe` turns a
 * note into a recipe for synth.ts. A track is a loop of `bars` bars; bar `bars` is bar 0 again, so it loops by
 * construction, and every note ends inside its bar's length plus its release, never on a cut.
 *
 * Tension (0 to 3, the alert ladder's rung) adds layers over whatever bed is playing: a ticking block, then a drum
 * roll and low brass, then a running tuba and the cornets' alarm.
 */
import type { Recipe, Wave } from './recipes';

export type Inst = 'tuba' | 'cornet' | 'horn' | 'bell' | 'bleep' | 'pluck' | 'brush' | 'snare' | 'drum' | 'block';

export interface Note {
  /** Beat within the bar (0 to 4). */
  beat: number;
  inst: Inst;
  midi: number;
  /** Beats. */
  dur: number;
  /** 0 to 1. */
  vel: number;
}

interface TrackSpec {
  tempo: number;
  /** The key's root (MIDI). */
  root: number;
  /** One chord a bar: semitones above the root (the chord's own root first). */
  chords: number[][];
  /** How many bars before it repeats (a multiple of chords.length). */
  bars: number;
  oompah?: boolean;
  pad?: boolean;
  melody?: 'cornet' | 'bleep' | 'pluck';
  /** The melody plays in these bars of every eight (default all). */
  melodyBars?: number[];
  bleeps?: boolean;
  brushes?: boolean;
  bells?: boolean;
  /** Overall level (0 to 1). */
  level: number;
  seed: number;
}

const I = [0, 4, 7];
const ii = [2, 5, 9];
const iii = [4, 7, 11];
const IV = [5, 9, 12];
const V7 = [7, 11, 14, 17];
const vi = [9, 12, 16];
const i_ = [0, 3, 7];
const iv = [5, 8, 12];
const VI = [8, 12, 15];
const VII = [10, 14, 17];
const v_ = [7, 10, 14];
const bII = [1, 5, 8];

/** The tracks: one for the title, one quiet bed for each file at its hour, the review, and the epilogue. */
export const TRACKS: Record<string, TrackSpec> = {
  // The title: B-flat, a brass-band march at a stroll, with the Radiophonic bleeps answering.
  title: { tempo: 96, root: 58, chords: [I, vi, IV, V7, I, iii, ii, V7], bars: 16, oompah: true, pad: true, melody: 'cornet', melodyBars: [0, 1, 2, 3, 4, 5, 6], bleeps: true, level: 0.9, seed: 1967 },
  // File 1, a Thursday morning on the quay: F, light, plucked.
  m1: { tempo: 104, root: 53, chords: [I, IV, I, V7, vi, ii, V7, I], bars: 16, oompah: true, melody: 'pluck', melodyBars: [4, 5, 6, 7], brushes: true, level: 0.6, seed: 101 },
  // File 2, the parade: G, a little more pomp.
  m2: { tempo: 112, root: 55, chords: [I, I, IV, V7, I, vi, ii, V7], bars: 16, oompah: true, melody: 'cornet', melodyBars: [6, 7], brushes: true, level: 0.6, seed: 202 },
  // File 3, a hazy windless noon on the mud: D minor, slow, the bleeps and a held horn.
  m3: { tempo: 72, root: 50, chords: [i_, i_, VI, VII, i_, iv, v_, i_], bars: 8, pad: true, bleeps: true, melody: 'bleep', melodyBars: [2, 3, 6], level: 0.55, seed: 303 },
  // File 4, a submarine at night: C minor, low, a ping like a sonar's.
  m4: { tempo: 76, root: 48, chords: [i_, i_, bII, i_, iv, iv, v_, i_], bars: 8, pad: true, bleeps: true, bells: true, level: 0.55, seed: 404 },
  // File 5, dawn in the mist: E-flat, soft horns and a bell.
  m5: { tempo: 80, root: 51, chords: [I, ii, IV, I, vi, IV, V7, I], bars: 8, pad: true, bells: true, melody: 'pluck', melodyBars: [4, 5, 6], level: 0.5, seed: 505 },
  // File 6, the gale and the last ferry: D minor, driving.
  m6: { tempo: 108, root: 50, chords: [i_, VI, VII, i_, iv, VI, v_, i_], bars: 16, oompah: true, pad: true, melody: 'cornet', melodyBars: [4, 5, 6, 7], brushes: true, level: 0.6, seed: 606 },
  // File 7, a bright morning in the Range and a ship's band that is not quite together: A-flat, a hornpipe's bounce.
  m7: { tempo: 116, root: 56, chords: [I, IV, I, V7, I, vi, ii, V7], bars: 16, oompah: true, melody: 'cornet', melodyBars: [2, 3, 6, 7], brushes: true, level: 0.6, seed: 717 },
  free: { tempo: 92, root: 58, chords: [I, IV, vi, V7], bars: 8, pad: true, melody: 'pluck', melodyBars: [1, 3, 5, 7], brushes: true, bleeps: true, level: 0.5, seed: 707 },
  results: { tempo: 92, root: 53, chords: [I, vi, ii, V7], bars: 4, oompah: true, pad: true, level: 0.55, seed: 808 },
  results_lost: { tempo: 76, root: 50, chords: [i_, iv, VI, v_], bars: 4, pad: true, bleeps: true, level: 0.5, seed: 909 },
  // The epilogue: a slow chorale in B-flat, the cornet over it.
  epilogue: { tempo: 66, root: 58, chords: [I, iii, IV, I, ii, V7, vi, I], bars: 8, pad: true, melody: 'cornet', bells: true, level: 0.7, seed: 1916 },
};

export const TRACK_NAMES = Object.keys(TRACKS);

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Seconds per beat. */
export function beatSeconds(track: string): number {
  return 60 / (TRACKS[track]?.tempo ?? 100);
}

/** The melody of a track: one phrase per eight bars, from the chords by a seeded walk (cached). */
const melodies = new Map<string, Note[][]>();
function melodyOf(name: string, t: TrackSpec): Note[][] {
  const hit = melodies.get(name);
  if (hit) return hit;
  const r = rng(t.seed);
  const out: Note[][] = [];
  // A phrase is eight bars of rhythm cells; bar 8 to 15 repeats bars 0 to 7 with a different ending.
  const cells: number[][] = [
    [1, 1, 2],
    [2, 1, 1],
    [1.5, 0.5, 2],
    [1, 1, 1, 1],
    [3, 1],
    [2, 2],
  ];
  let prev = t.root + 12 + t.chords[0]![2 % t.chords[0]!.length]!;
  const first: Note[][] = [];
  for (let b = 0; b < 8; b++) {
    const chord = t.chords[b % t.chords.length]!;
    const tones = chord.flatMap((c) => [t.root + 12 + c, t.root + 24 + c]).filter((m) => m >= t.root + 10 && m <= t.root + 26);
    const cell = b === 7 ? [3, 1] : b === 3 ? [2, 2] : cells[Math.floor(r() * cells.length)]!;
    const notes: Note[] = [];
    let beat = 0;
    for (let i = 0; i < cell.length; i++) {
      const strong = beat === 0 || beat === 2;
      let m: number;
      if (strong || r() < 0.5) {
        // A chord tone near the last note.
        const near = tones.slice().sort((x, y) => Math.abs(x - prev) - Math.abs(y - prev));
        m = near[Math.min(near.length - 1, Math.floor(r() * 2))]!;
      } else {
        // A step from the last note, inside the major or minor scale of the key.
        const minor = t.chords[0]![1] === 3;
        const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
        const dir = r() < 0.5 ? -1 : 1;
        let c = prev + dir;
        while (!scale.includes((((c - t.root) % 12) + 12) % 12)) c += dir;
        m = c;
      }
      // The last note of the phrase comes home to the key.
      if (b === 7 && i === cell.length - 1) m = t.root + 12 + (r() < 0.5 ? 0 : 12);
      if (b === 7 && i === 0) m = t.root + 12 + t.chords[7 % t.chords.length]![0]!;
      notes.push({ beat, inst: t.melody ?? 'cornet', midi: m, dur: cell[i]! * 0.92, vel: strong ? 0.9 : 0.7 });
      prev = m;
      beat += cell[i]!;
    }
    first.push(notes);
  }
  for (let b = 0; b < 8; b++) out.push(first[b]!);
  // The second phrase: the same, with its fourth bar answered a third lower, and resting a beat sooner at the end.
  for (let b = 0; b < 8; b++) {
    const src = first[b]!;
    if (b === 3) out.push(src.map((n) => ({ ...n, midi: n.midi - (t.chords[0]![1] === 3 ? 3 : 4) })));
    else if (b === 7) out.push(src.slice(0, 1).map((n) => ({ ...n, dur: 3.6 })));
    else out.push(src);
  }
  melodies.set(name, out);
  return out;
}

/** What plays in bar `bar` of `track` (looping), with the tension layers for rung `tension` (0 to 3). */
export function barNotes(track: string, bar: number, tension = 0): Note[] {
  const t = TRACKS[track];
  const out: Note[] = [];
  if (!t) return out;
  const b = ((bar % t.bars) + t.bars) % t.bars;
  const chord = t.chords[b % t.chords.length]!;
  const root = t.root + chord[0]!;
  const L = t.level;
  if (t.oompah) {
    out.push({ beat: 0, inst: 'tuba', midi: root - 12, dur: 0.9, vel: 0.85 * L });
    out.push({ beat: 2, inst: 'tuba', midi: t.root + chord[2 % chord.length]! - 24 + (chord[2 % chord.length]! > 9 ? 0 : 12), dur: 0.9, vel: 0.7 * L });
    for (const beat of [1, 3]) for (const c of chord.slice(0, 3)) out.push({ beat, inst: 'horn', midi: t.root + c, dur: 0.5, vel: 0.5 * L });
  }
  if (t.pad) {
    for (const c of chord.slice(0, 3)) out.push({ beat: 0, inst: 'horn', midi: t.root + c, dur: 3.9, vel: (t.oompah ? 0.35 : 0.6) * L });
    if (!t.oompah) out.push({ beat: 0, inst: 'tuba', midi: root - 12, dur: 3.9, vel: 0.6 * L });
  }
  if (t.brushes) for (const beat of [0.5, 1.5, 2.5, 3.5]) out.push({ beat, inst: 'brush', midi: 0, dur: 0.1, vel: (beat % 2 === 1.5 ? 0.8 : 0.5) * L });
  if (t.bleeps && b % 2 === 1) {
    // A Radiophonic answer: three chord tones high up, a glide into each.
    const r = rng(t.seed + b * 31);
    for (let i = 0; i < 3; i++) out.push({ beat: 1 + i * 0.75 + (r() < 0.3 ? 0.25 : 0), inst: 'bleep', midi: t.root + 24 + chord[Math.floor(r() * chord.length)]!, dur: 0.6, vel: 0.6 * L });
  }
  if (t.bells && b % 4 === 0) out.push({ beat: 0, inst: 'bell', midi: t.root + 24 + chord[0]!, dur: 3, vel: 0.5 * L });
  if (t.melody && (!t.melodyBars || t.melodyBars.includes(b % 8))) {
    const mel = melodyOf(track, t);
    for (const n of mel[b % mel.length]!) out.push({ ...n, vel: n.vel * L });
  }
  // The tension layers.
  if (tension >= 1) {
    for (const beat of [0, 1, 2, 3]) out.push({ beat: beat + 0.5, inst: 'block', midi: 0, dur: 0.1, vel: 0.35 });
    out.push({ beat: 0, inst: 'tuba', midi: t.root - 12, dur: 3.8, vel: 0.35 });
  }
  if (tension >= 2) {
    for (let i = 0; i < 8; i++) out.push({ beat: 3 + i / 8, inst: 'snare', midi: 0, dur: 0.1, vel: 0.15 + i * 0.05 });
    out.push({ beat: 0, inst: 'horn', midi: t.root - 1, dur: 1.5, vel: 0.5 }, { beat: 0, inst: 'horn', midi: t.root, dur: 1.5, vel: 0.5 });
  }
  if (tension >= 3) {
    const ost = [0, 0, 7, 0, 6, 0, 7, 3];
    ost.forEach((s, i) => out.push({ beat: i / 2, inst: 'tuba', midi: t.root - 12 + s, dur: 0.4, vel: 0.55 }));
    for (const beat of [0, 2]) out.push({ beat, inst: 'drum', midi: 0, dur: 0.5, vel: 0.6 });
    for (const beat of [1.5, 3.5]) for (const s of [12, 19]) out.push({ beat, inst: 'cornet', midi: t.root + s, dur: 0.35, vel: 0.5 });
  }
  return out;
}

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** A note made into a recipe (its length in seconds from `beat`). */
export function noteRecipe(n: Note, spb: number): Recipe {
  const f = hz(n.midi);
  const d = Math.max(0.05, n.dur * spb);
  const v = n.vel;
  const tone = (wave: Wave, fq: number, a: number, hold: number, dec: number, peak: number, more = {}) => ({ src: 'osc' as const, wave, pitch: [[0, fq]] as [number, number][], a, hold, d: dec, peak, ...more });
  const base = { group: 'music' as const, note: n.inst };
  switch (n.inst) {
    case 'tuba':
      return { ...base, len: d + 0.3, layers: [tone('triangle', f, 0.03, d * 0.6, d * 0.4 + 0.2, 0.2 * v, { filter: { type: 'lowpass', f: 600 } }), tone('sawtooth', f, 0.04, d * 0.5, d * 0.5, 0.03 * v, { filter: { type: 'lowpass', f: 400 } })] };
    case 'cornet':
      return { ...base, len: d + 0.25, layers: [tone('sawtooth', f, 0.035, d * 0.7, d * 0.3 + 0.15, 0.05 * v, { detune: 6, vib: { hz: 5.2, depth: f * 0.006 }, filter: { type: 'lowpass', f: 2200, q: 1.2 } })] };
    case 'horn':
      return { ...base, len: d + 0.4, layers: [tone('sawtooth', f, Math.min(0.12, d * 0.3), d * 0.5, d * 0.2 + 0.3, 0.028 * v, { detune: 5, filter: { type: 'lowpass', f: 900, q: 0.8 } })] };
    case 'pluck':
      return { ...base, len: 0.6, layers: [tone('triangle', f, 0.004, 0, 0.5, 0.12 * v), tone('sine', f * 2, 0.002, 0, 0.2, 0.03 * v)] };
    case 'bleep':
      return { ...base, len: d + 0.3, layers: [{ src: 'osc', wave: 'sine', pitch: [[0, f * 1.06], [0.08, f]], a: 0.01, hold: d * 0.3, d: d * 0.4 + 0.2, peak: 0.06 * v, vib: { hz: 7, depth: f * 0.01 } }, tone('sine', f * 2.5, 0.01, 0, 0.25, 0.012 * v)] };
    case 'bell':
      return { ...base, len: 3.1, layers: [1, 2.01, 2.76, 4.07].map((k, i) => tone('sine', f * k, 0.002, 0, 3 / (1 + i), (0.06 * v) / (1 + i))) };
    case 'brush':
      return { ...base, len: 0.1, layers: [{ src: 'noise', a: 0.003, d: 0.06, peak: 0.05 * v, filter: { type: 'highpass', f: 6500 } }] };
    case 'snare':
      return { ...base, len: 0.16, layers: [{ src: 'noise', a: 0.002, d: 0.12, peak: 0.16 * v, filter: { type: 'bandpass', f: 1800, q: 0.8 } }] };
    case 'drum':
      return { ...base, len: 0.4, layers: [{ src: 'osc', wave: 'sine', pitch: [[0, 90], [0.3, 45]], a: 0.003, d: 0.35, peak: 0.35 * v }] };
    case 'block':
      return { ...base, len: 0.06, layers: [tone('sine', 1250, 0.001, 0, 0.04, 0.1 * v), { src: 'noise', a: 0.001, d: 0.015, peak: 0.04 * v, filter: { type: 'bandpass', f: 2500, q: 2 } }] };
  }
}
