/**
 * The music written down (agent maestro): a small notation for the score, so that every tune is written as notes, on
 * purpose, and can be read back as a musician would read it (docs/sound/music.md prints the first bars of each cue).
 *
 * A line is a run of tokens separated by spaces:
 *
 *   Bb4:q        a note: its name, octave (C4 is middle C) and length: w h q e s (whole to sixteenth), t (a triplet
 *                quaver), a dot for half as long again (q.), or a number of beats (:1.5); a note with no length
 *                keeps the last one
 *   r:h          a rest
 *   [D4,F4,A4]:h a chord (no spaces inside the brackets)
 *   C5:q>        accented;  C5:q'  short (staccato);  C5:q_  tied into the next note of the same pitch
 *   p mp mf f    the touch from here on (0.42, 0.56, 0.7, 0.85)
 *   |            a bar line: checked, so that a bar that does not add up is an error, not a wrong note
 *
 * Chords are written as symbols (`chords`): 'Bb | Gm7 | Cm7 F7 | Bb' — each bar's chords share it equally, or carry
 * their own beats ('Cm7:3 F7:1'). A chord is a root and a quality (m 7 m7 maj7 6 m6 9 dim dim7 m7b5 aug sus4 7sus4
 * add9) with an optional bass ('/D').
 */

export interface Ev {
  /** Beat from the start of the line. */
  beat: number;
  midi: number;
  /** Beats it is held. */
  dur: number;
  vel: number;
}

export interface Chord {
  beat: number;
  dur: number;
  /** Pitch class of the root (0 = C). */
  root: number;
  /** Semitones above the root. */
  tones: number[];
  /** Pitch class of the bass (the root unless a slash chord). */
  bass: number;
  name: string;
}

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LEN: Record<string, number> = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25, t: 1 / 3 };
const DYN: Record<string, number> = { pp: 0.3, p: 0.42, mp: 0.56, mf: 0.7, f: 0.85, ff: 0.95 };

/** A note name (C4, F#3, Bb5) as MIDI. */
export function midiOf(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`not a note: ${name}`);
  return PC[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
/** MIDI as a note name (sharps and flats as a light-music copyist would mostly write them). */
export function nameOf(midi: number): string {
  return `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

function lengthOf(s: string): number {
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  const m = /^([whqest])(\.?)$/.exec(s);
  if (!m) throw new Error(`not a length: ${s}`);
  return LEN[m[1]!]! * (m[2] ? 1.5 : 1);
}

/**
 * Read a line of notes. `beatsPerBar` checks the bar lines; `vel` is the touch to start with. Returns the notes and
 * how many beats the line lasts.
 */
export function notes(line: string, beatsPerBar = 4, vel = 0.7): { evs: Ev[]; beats: number } {
  const evs: Ev[] = [];
  let beat = 0;
  let len = 1;
  let v = vel;
  let barStart = 0;
  let bar = 1;
  let tie: Ev[] = [];
  for (const tok of line.trim().split(/\s+/)) {
    if (!tok) continue;
    if (tok === '|') {
      if (Math.abs(beat - barStart - beatsPerBar) > 1e-6) throw new Error(`bar ${bar} has ${beat - barStart} beats, not ${beatsPerBar}: ${line}`);
      barStart = beat;
      bar++;
      continue;
    }
    if (DYN[tok] !== undefined) {
      v = DYN[tok]!;
      continue;
    }
    const m = /^(\[[^\]]+\]|r|[A-G][#b]?-?\d)(?::([^>'_]+))?([>'_]*)$/.exec(tok);
    if (!m) throw new Error(`cannot read "${tok}" in: ${line}`);
    if (m[2]) len = lengthOf(m[2]);
    const marks = m[3] ?? '';
    if (m[1] !== 'r') {
      const pitches = m[1]!.startsWith('[') ? m[1]!.slice(1, -1).split(',').map(midiOf) : [midiOf(m[1]!)];
      const accent = marks.includes('>') ? 1.18 : 1;
      const held = marks.includes("'") ? 0.45 : 0.94;
      const nextTie: Ev[] = [];
      for (const midi of pitches) {
        const prior = tie.find((e) => e.midi === midi && Math.abs(e.beat + e.dur - beat) < 1e-6);
        if (prior) {
          // A tie: the earlier note is held on (its stated length was the full value).
          prior.dur += len * held;
          if (marks.includes('_')) {
            prior.dur = beat + len - prior.beat;
            nextTie.push(prior);
          }
          continue;
        }
        const e: Ev = { beat, midi, dur: marks.includes('_') ? len : len * held, vel: Math.min(1, v * accent) };
        evs.push(e);
        if (marks.includes('_')) nextTie.push(e);
      }
      tie = nextTie;
    } else tie = [];
    beat += len;
  }
  if (Math.abs(beat - barStart) > 1e-6 && Math.abs(beat - barStart - beatsPerBar) > 1e-6) throw new Error(`the last bar has ${beat - barStart} beats: ${line}`);
  return { evs, beats: beat };
}

const QUALITY: Record<string, number[]> = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  '6': [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  '9': [0, 4, 7, 10, 14],
  add9: [0, 4, 7, 14],
  '69': [0, 4, 7, 9, 14],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10],
  aug: [0, 4, 8],
  sus4: [0, 5, 7],
  '7sus4': [0, 5, 7, 10],
  '7b9': [0, 4, 7, 10, 13],
};

/** One chord symbol (Bb, F#m7, Ebmaj7, Gm/F). */
export function chordOf(sym: string): Omit<Chord, 'beat' | 'dur'> {
  const m = /^([A-G])([#b]?)([a-z0-9#]*)(?:\/([A-G][#b]?))?$/.exec(sym);
  if (!m || QUALITY[m[3]!] === undefined) throw new Error(`not a chord: ${sym}`);
  const root = (PC[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
  const bass = m[4] ? (PC[m[4][0]!]! + (m[4][1] === '#' ? 1 : m[4][1] === 'b' ? -1 : 0) + 12) % 12 : root;
  return { root, tones: QUALITY[m[3]!]!, bass, name: sym };
}

/** A line of chord symbols, bar by bar. */
export function chords(line: string, beatsPerBar = 4): Chord[] {
  const out: Chord[] = [];
  line.split('|').forEach((barText, bar) => {
    const syms = barText.trim().split(/\s+/).filter(Boolean);
    const given = syms.map((s) => (s.includes(':') ? Number(s.split(':')[1]) : 0));
    const free = given.filter((g) => !g).length;
    const left = beatsPerBar - given.reduce((a, b) => a + b, 0);
    let beat = bar * beatsPerBar;
    syms.forEach((s, i) => {
      const dur = given[i] || left / free;
      out.push({ ...chordOf(s.split(':')[0]!), beat, dur });
      beat += dur;
    });
    if (Math.abs(beat - (bar + 1) * beatsPerBar) > 1e-6) throw new Error(`chord bar ${bar + 1} does not add up: ${line}`);
  });
  return out;
}

/** The chord sounding at `beat`. */
export function chordAt(cs: Chord[], beat: number): Chord | undefined {
  for (const c of cs) if (beat >= c.beat - 1e-6 && beat < c.beat + c.dur - 1e-6) return c;
  return undefined;
}

/** Whether a pitch is in a chord. */
export function inChord(c: Chord, midi: number): boolean {
  const pc = (((midi - c.root) % 12) + 12) % 12;
  return c.tones.some((t) => t % 12 === pc) || (((midi % 12) + 12) % 12) === c.bass;
}
