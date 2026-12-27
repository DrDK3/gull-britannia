/**
 * How a cue is put together (agent maestro): parts written in the notation (notation.ts) and parts worked from the
 * chords by a rule a session musician follows (a pad that moves each voice to its nearest note, a rhythm guitar or a
 * vibraphone comping on a written pattern, a harp's arpeggio, a bass that plays the roots and walks to the next),
 * and how a cue is cut into bars for the player. Pure: no Web Audio, no DOM, nothing random but seeded humanising.
 */
import type { InstName } from './instruments';
import { chordAt, chords as readChords, notes, type Chord, type Ev } from './notation';

export interface Part {
  inst: InstName;
  /** −1 (left) to 1 (right). */
  pan: number;
  /** Level of the part, multiplying every note's touch-made level. */
  gain: number;
  evs: Ev[];
  /** Seconds this player is behind the beat (a ship's band not quite together). */
  late?: number;
  /** The lowest rung of the alert ladder at which it plays (tension figures only). */
  rung?: number;
  /** The tune, or the bass line (for the checks: the lead between C4 and C6, the bass between E1 and G3). */
  role?: 'lead' | 'bass';
}

export interface Cue {
  name: string;
  /** What it is, for the board and the paper. */
  label: string;
  /** The key, as words (for the paper), and its tonic as a pitch class with its mode. */
  key: string;
  tonic: number;
  minor: boolean;
  tempo: number;
  beatsPerBar: number;
  bars: number;
  /** The last bars slow by this much in all (0.15: the last bar 15 per cent longer than the tempo's). */
  rit?: number;
  ritBars?: number;
  chords: Chord[];
  parts: Part[];
  /** The form, for the paper ('intro 2, A 8, A′ 8, B 8, A″ 8, tag 2'). */
  form: string;
  /** Plays round and round (a band in the scene, a tension figure); otherwise once. */
  loop?: boolean;
  /** Seconds a beat in a given bar, if it is not the tempo's (the folk ensemble's rounds). */
  spbAt?: (bar: number) => number;
  /** Overall level of the cue. */
  level: number;
  /** What a band that plays on plays the next times round (a second and a third performance): the parts of each. */
  again?: Part[][];
}

/** The parts of the cue's time round that bar `bar` is in (a cue played once has only its own). */
export function partsAt(cue: Cue, bar: number): Part[] {
  const n = (cue.again?.length ?? 0) + 1;
  const k = cue.loop && cue.again ? ((Math.floor(bar / cue.bars) % n) + n) % n : 0;
  return k ? cue.again![k - 1]! : cue.parts;
}

// ------------------------------------------------------------------ helpers for writing

/** A written part: notes in the notation. */
export function part(inst: InstName, line: string, o: { pan?: number; gain?: number; vel?: number; late?: number; rung?: number; bpb?: number; from?: number } = {}): Part {
  const { evs } = notes(line, o.bpb ?? 4, o.vel ?? 0.7);
  const shift = o.from ?? 0;
  return { inst, pan: o.pan ?? 0, gain: o.gain ?? 1, evs: shift ? evs.map((e) => ({ ...e, beat: e.beat + shift })) : evs, late: o.late, rung: o.rung };
}

/** Bars joined into one line. */
export const bars = (...xs: string[]): string => xs.join(' | ');

/** Repeat a bar's text n times. */
export const times = (n: number, bar: string): string[] => Array.from({ length: n }, () => bar);

/** Chords line read (exported for cues). */
export const chordLine = readChords;

/** Every voicing of a chord with `n` notes in [lo, hi] (no doubled pitch class unless the chord has fewer than n). */
function voicings(c: Chord, n: number, lo: number, hi: number): number[][] {
  const pcs = [...new Set(c.tones.map((t) => (c.root + t) % 12))];
  const pitches: number[] = [];
  for (let m = lo; m <= hi; m++) if (pcs.includes(((m % 12) + 12) % 12)) pitches.push(m);
  const out: number[][] = [];
  const pick = (start: number, acc: number[]) => {
    if (acc.length === n) {
      out.push([...acc]);
      return;
    }
    for (let i = start; i < pitches.length; i++) {
      acc.push(pitches[i]!);
      pick(i + 1, acc);
      acc.pop();
    }
  };
  pick(0, []);
  return out;
}

/** The voicing of `c` nearest to `prev` (each voice moving as little as it can), keeping the third and seventh. */
export function voiceLead(c: Chord, prev: number[] | undefined, n: number, lo: number, hi: number): number[] {
  const cands = voicings(c, n, lo, hi);
  const pcs = [...new Set(c.tones.map((t) => (c.root + t) % 12))];
  const third = c.tones.find((t) => t === 3 || t === 4 || t === 5);
  const seventh = c.tones.find((t) => t === 10 || t === 11 || t === 9);
  let best = cands[0] ?? [];
  let bestCost = Infinity;
  const centre = (lo + hi) / 2;
  for (const v of cands) {
    let cost = 0;
    if (prev && prev.length === v.length) for (let i = 0; i < v.length; i++) cost += Math.abs(v[i]! - prev[i]!);
    else cost += v.reduce((a, m) => a + Math.abs(m - centre), 0) / v.length;
    const has = (t: number | undefined) => t === undefined || v.some((m) => (((m - c.root) % 12) + 12) % 12 === t % 12);
    if (!has(third)) cost += 8;
    if (!has(seventh)) cost += 4;
    const distinct = new Set(v.map((m) => m % 12)).size;
    if (distinct < Math.min(n, pcs.length)) cost += 6;
    // No semitone between neighbouring voices, and no close seconds at the bottom.
    for (let i = 1; i < v.length; i++) {
      if (v[i]! - v[i - 1]! === 1) cost += 6;
      if (i === 1 && v[1]! - v[0]! <= 2 && v[0]! < 57) cost += 4;
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = v;
    }
  }
  return best;
}

/** A pad: each chord held for its length, voice-led; a voicing that does not change is held on. */
export function pad(inst: InstName, cs: Chord[], o: { lo: number; hi: number; n?: number; vel?: number; pan?: number; gain?: number; from?: number; to?: number }): Part {
  const evs: Ev[] = [];
  let prev: number[] | undefined;
  let held: Ev[] = [];
  for (const c of cs) {
    if (o.from !== undefined && c.beat < o.from) continue;
    if (o.to !== undefined && c.beat >= o.to) continue;
    const v = voiceLead(c, prev, o.n ?? 3, o.lo, o.hi);
    const next: Ev[] = [];
    for (const m of v) {
      const h = held.find((e) => e.midi === m && Math.abs(e.beat + e.dur - c.beat) < 0.2);
      if (h) {
        h.dur = c.beat + c.dur * 0.97 - h.beat;
        next.push(h);
      } else {
        const e = { beat: c.beat, midi: m, dur: c.dur * 0.97, vel: o.vel ?? 0.5 };
        evs.push(e);
        next.push(e);
      }
    }
    held = next;
    prev = v;
  }
  return { inst, pan: o.pan ?? 0, gain: o.gain ?? 1, evs };
}

/**
 * Comping: the chord struck on a pattern within each bar ([beat in bar, beats held, touch]), voice-led. Bars listed
 * in `skip` are left out.
 */
export function comp(inst: InstName, cs: Chord[], pattern: [number, number, number][], o: { lo: number; hi: number; n?: number; pan?: number; gain?: number; from?: number; to?: number; bpb?: number; skip?: number[] }): Part {
  const bpb = o.bpb ?? 4;
  const evs: Ev[] = [];
  let prev: number[] | undefined;
  const end = Math.max(...cs.map((c) => c.beat + c.dur));
  for (let bar = 0; bar * bpb < end; bar++) {
    if (o.skip?.includes(bar)) continue;
    for (const [b, d, vel] of pattern) {
      const beat = bar * bpb + b;
      if (o.from !== undefined && beat < o.from) continue;
      if (o.to !== undefined && beat >= o.to) continue;
      const c = chordAt(cs, beat);
      if (!c) continue;
      const v = voiceLead(c, prev, o.n ?? 3, o.lo, o.hi);
      prev = v;
      // A player lets go (or damps) when the chord changes.
      const held = Math.min(d, c.beat + c.dur - beat);
      v.forEach((m, i) => evs.push({ beat: beat + i * 0.012, midi: m, dur: held, vel }));
    }
  }
  return { inst, pan: o.pan ?? 0, gain: o.gain ?? 1, evs };
}

/**
 * An arpeggio: the chord's voicing (low to high) played one note at a time on a written order (`order`: indices into
 * the voicing, −1 a rest), one note every `step` beats, each ringing `ring` beats.
 */
export function arp(inst: InstName, cs: Chord[], order: number[], o: { lo: number; hi: number; n?: number; step?: number; ring?: number; vel?: number; pan?: number; gain?: number; from?: number; to?: number; skip?: number[]; bpb?: number }): Part {
  const step = o.step ?? 0.5;
  const bpb = o.bpb ?? 4;
  const evs: Ev[] = [];
  let prev: number[] | undefined;
  const end = Math.max(...cs.map((c) => c.beat + c.dur));
  let lastChord: Chord | undefined;
  let v: number[] = [];
  for (let i = 0; i * step < end - 1e-6; i++) {
    const beat = i * step;
    if (o.from !== undefined && beat < o.from) continue;
    if (o.to !== undefined && beat >= o.to) continue;
    if (o.skip?.includes(Math.floor(beat / bpb))) continue;
    const c = chordAt(cs, beat);
    if (!c) continue;
    if (c !== lastChord) {
      v = voiceLead(c, prev, o.n ?? 4, o.lo, o.hi);
      prev = v;
      lastChord = c;
    }
    const k = order[Math.round((beat - c.beat) / step) % order.length]!;
    if (k < 0 || k >= v.length) continue;
    const onBeat = Math.abs(beat - Math.round(beat)) < 1e-6;
    // A harpist damps the strings when the harmony changes: a note rings to the chord's end and a little over.
    evs.push({ beat, midi: v[k]!, dur: Math.min(o.ring ?? step * 1.5, c.beat + c.dur - beat + 0.15), vel: (o.vel ?? 0.55) * (onBeat ? 1 : 0.85) });
  }
  return { inst, pan: o.pan ?? 0, gain: o.gain ?? 1, evs };
}

/** The pitch of pitch class `pc` nearest to `near`, inside [lo, hi]. */
function nearest(pc: number, near: number, lo: number, hi: number): number {
  let best = lo;
  let d = Infinity;
  for (let m = lo; m <= hi; m++) if (((m % 12) + 12) % 12 === pc && Math.abs(m - near) < d) {
    d = Math.abs(m - near);
    best = m;
  }
  return best;
}

/**
 * A bass line from the chords. 'two': the root on the chord's first beat and the fifth halfway through a long chord
 * (a two-beat feel, as the light orchestras played); 'walk': a note a beat, root, a chord tone, the fifth, and a step
 * (chromatic or in the scale) into the next root. The register follows the line, inside [lo, hi].
 */
export function bassLine(inst: InstName, cs: Chord[], style: 'two' | 'walk' | 'roots', o: { lo?: number; hi?: number; vel?: number; pan?: number; gain?: number; from?: number; to?: number; scale?: number[]; tonic?: number } = {}): Part {
  const lo = o.lo ?? 28;
  const hi = o.hi ?? 50;
  const evs: Ev[] = [];
  let last = (lo + hi) / 2 - 3;
  const vel = o.vel ?? 0.7;
  const list = cs.filter((c) => (o.from === undefined || c.beat >= o.from) && (o.to === undefined || c.beat < o.to));
  list.forEach((c, i) => {
    const next = list[i + 1];
    const root = nearest(c.bass, last, lo, hi);
    const fifthPc = (c.root + (c.tones.find((t) => t === 7 || t === 6 || t === 8) ?? 7)) % 12;
    const thirdPc = (c.root + (c.tones.find((t) => t === 3 || t === 4) ?? 4)) % 12;
    if (style === 'roots' || c.dur < 2) {
      evs.push({ beat: c.beat, midi: root, dur: Math.min(c.dur, 2) * 0.85, vel });
      last = root;
      return;
    }
    if (style === 'two') {
      evs.push({ beat: c.beat, midi: root, dur: 1.7, vel });
      for (let b = 2; b < c.dur - 1e-6; b += 2) {
        const f = nearest(b % 4 === 2 ? fifthPc : c.bass, root, lo, hi);
        evs.push({ beat: c.beat + b, midi: f, dur: 1.7, vel: vel * 0.85 });
        last = f;
      }
      if (c.dur < 4) last = root;
      return;
    }
    // walk
    const beats = Math.round(c.dur);
    const nextRoot = next ? nearest(next.bass, root, lo, hi) : root;
    for (let b = 0; b < beats; b++) {
      let m: number;
      if (b === 0) m = root;
      else if (b === beats - 1 && next) {
        // Into the next root by a step: from a semitone below when rising to it, from above when falling.
        m = nextRoot + (nextRoot >= root ? -1 : 1);
        if (m === root) m = nextRoot + (nextRoot >= root ? 1 : -1);
      } else if (b === 1) m = nearest(thirdPc, root + 4, lo, hi);
      else m = nearest(fifthPc, root + 7, lo, hi);
      evs.push({ beat: c.beat + b, midi: Math.max(lo, Math.min(hi, m)), dur: 0.9, vel: vel * (b === 0 ? 1 : 0.82) });
      last = m;
    }
  });
  return { inst, pan: o.pan ?? 0, gain: o.gain ?? 1, evs };
}

/**
 * Brushes: a sweep through every beat and the tap on two and four, from bar `from` to bar `to` (bar numbers),
 * leaving out `skip`.
 */
export function brushes(fromBar: number, toBar: number, o: { sweep?: number; tap?: number; skip?: number[]; pan?: number; gain?: number; bpb?: number } = {}): Part[] {
  const bpb = o.bpb ?? 4;
  const sw: Ev[] = [];
  const tp: Ev[] = [];
  for (let bar = fromBar; bar < toBar; bar++) {
    if (o.skip?.includes(bar)) continue;
    for (let b = 0; b < bpb; b++) {
      sw.push({ beat: bar * bpb + b, midi: 60, dur: 0.8, vel: (o.sweep ?? 0.4) * (b % 2 ? 0.8 : 1) });
      if (b % 2 === 1) tp.push({ beat: bar * bpb + b, midi: 60, dur: 0.2, vel: o.tap ?? 0.4 });
    }
  }
  return [
    { inst: 'brush', pan: (o.pan ?? 0.15) * 1, gain: o.gain ?? 1, evs: sw },
    { inst: 'tap', pan: (o.pan ?? 0.15) * 1, gain: o.gain ?? 1, evs: tp },
  ];
}

/** Every note of a part moved by `semis` (a tension figure or a sting put into another key). */
export function transpose(p: Part, semis: number): Part {
  return { ...p, evs: p.evs.map((e) => ({ ...e, midi: e.midi + semis })) };
}

// ------------------------------------------------------------------ time

/** Seconds a beat in bar `bar`. */
export function spb(cue: Cue, bar: number): number {
  if (cue.spbAt) return cue.spbAt(bar);
  const base = 60 / cue.tempo;
  const rb = cue.ritBars ?? 2;
  if (cue.rit && !cue.loop && bar >= cue.bars - rb) {
    const k = (bar - (cue.bars - rb) + 1) / rb;
    return base * (1 + cue.rit * k);
  }
  return base;
}

/** Seconds bar `bar` lasts. */
export function barSeconds(cue: Cue, bar: number): number {
  return spb(cue, bar) * cue.beatsPerBar;
}

/** Seconds the whole cue lasts, once through. */
export function cueSeconds(cue: Cue): number {
  let s = 0;
  for (let b = 0; b < cue.bars; b++) s += barSeconds(cue, b);
  return s;
}

/** A note to sound: what, where in the bar (s), for how long (s), how hard, where in the stereo, how loud. */
export interface Sounding {
  inst: InstName;
  midi: number;
  /** Seconds from the bar line. */
  t: number;
  /** Seconds held. */
  dur: number;
  vel: number;
  pan: number;
  gain: number;
  /** For the note's own variation (stable for the same note in the same place). */
  seed: number;
}

/** Whether a part plays at rung `rung`. */
const plays = (p: Part, rung: number) => (p.rung ?? 0) <= rung;

/**
 * The notes that begin in bar `bar` of a cue (a looping cue wraps), at tension `rung` (tension figures only), with
 * seeded humanising: a few milliseconds early or late, a touch a little harder or softer, never the same twice running
 * but the same every time it is asked. `filter` leaves parts out (File 2's band in a falter keeps its drum).
 */
export function barSoundings(cue: Cue, bar: number, rung = 0, filter?: (p: Part) => boolean): Sounding[] {
  const b = cue.loop ? ((bar % cue.bars) + cue.bars) % cue.bars : bar;
  if (b < 0 || b >= cue.bars) return [];
  const from = b * cue.beatsPerBar;
  const to = from + cue.beatsPerBar;
  const s = spb(cue, b);
  const out: Sounding[] = [];
  partsAt(cue, bar).forEach((p, pi) => {
    if (!plays(p, rung) || (filter && !filter(p))) return;
    for (let i = 0; i < p.evs.length; i++) {
      const e = p.evs[i]!;
      if (e.beat < from - 1e-6 || e.beat >= to - 1e-6) continue;
      const h = humanise(cue.name, pi, i, bar);
      // Long notes keep the bar's tempo; a note held past a slowing bar is a touch longer, which is right.
      out.push({ inst: p.inst, midi: e.midi, t: Math.max(0, (e.beat - from) * s + h.dt + (p.late ?? 0)), dur: e.dur * s, vel: Math.max(0.05, Math.min(1, e.vel * h.dv)), pan: p.pan, gain: p.gain * cue.level, seed: h.seed });
    }
  });
  return out;
}

function humanise(cue: string, part: number, i: number, bar: number): { dt: number; dv: number; seed: number } {
  let h = 2166136261;
  for (let k = 0; k < cue.length; k++) h = Math.imul(h ^ cue.charCodeAt(k), 16777619);
  h = Math.imul(h ^ part, 16777619);
  h = Math.imul(h ^ i, 16777619);
  const fixed = h >>> 0;
  h = Math.imul(h ^ bar, 16777619) >>> 0;
  const u1 = ((h >>> 8) & 0xffff) / 65536;
  const u2 = ((h * 2654435761) >>> 16) / 65536;
  return { dt: (u1 - 0.5) * 0.012, dv: 0.94 + 0.12 * u2, seed: fixed };
}
