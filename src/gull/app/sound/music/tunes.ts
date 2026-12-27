/**
 * How a cue is written down and checked (`make`), and the tunes that more than one cue plays (agent maestro; the tunes
 * moved here by agent score67, whose cues in cues67.ts take them up again).
 */
import { chordLine, type Cue, type Part } from './arrange';

const PCS: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

export interface Made {
  name: string;
  label: string;
  key: string;
  tempo: number;
  bars: number;
  form: string;
  chords: string;
  parts: (cs: ReturnType<typeof chordLine>) => Part[];
  rit?: number;
  ritBars?: number;
  level?: number;
  loop?: boolean;
  bpb?: number;
}

export function make(m: Made): Cue {
  const [tonicName, mode] = m.key.split(' ');
  const cs = chordLine(m.chords, m.bpb ?? 4);
  const parts = m.parts(cs);
  const cue: Cue = { name: m.name, label: m.label, key: m.key, tonic: PCS[tonicName!]!, minor: mode === 'minor', tempo: m.tempo, beatsPerBar: m.bpb ?? 4, bars: m.bars, rit: m.rit, ritBars: m.ritBars, chords: cs, parts, form: m.form, loop: m.loop, level: m.level ?? 1 };
  const written = Math.max(...cs.map((c) => c.beat + c.dur)) / cue.beatsPerBar;
  if (Math.abs(written - m.bars) > 1e-6) throw new Error(`${m.name}: the chords are ${written} bars, not ${m.bars}`);
  return cue;
}


/** The title's strains: the tune, its second half turned, and the middle. */
export const TITLE_A = ['r:q Bb4:e F4:e G4:e C5:q.', 'Bb4:h. r:q', 'r:q C5:e G4:e A4:e D5:q.', 'C5:q A4:q F4:q r:q', 'r:q Bb4:e F4:e G4:e C5:e D5:e Eb5:e', 'G5:h. F5:q', 'Eb5:q D5:q C5:q A4:q', 'Bb4:h r:h'];
export const TITLE_A2 = [...TITLE_A.slice(0, 4), 'r:q Bb4:e F4:e G4:e Ab4:q.', 'G4:h r:e G4:e Bb4:e Eb5:e', 'D5:q C5:e Bb4:e C5:q F4:q', 'Bb4:h. r:q'];
export const TITLE_B = ['D5:q. Bb4:e G4:h', 'r:e A4:e Bb4:e C5:e D5:h', 'Eb5:q. D5:e Bb4:h', 'r:q C5:e D5:e Eb5:e D5:e C5:q', 'C5:q. A4:e Eb5:h', 'D5:q C5:q F#4:q A4:q', 'Bb4:q. G4:e E4:q G4:q', 'A4:q C5:q Eb5:h'];
export const rests = (n: number) => Array.from({ length: n }, () => 'r:w');


/** File 7's hornpipe, and File 9's tune. */
export const m7A = ['r:q Ab4:e Eb4:e F4:e Bb4:q.', 'Ab4:e. C5:s Eb5:e. C5:s Ab4:q r:q', 'r:q Db5:e Ab4:e Bb4:e Eb5:q.', 'Db5:e. Bb4:s G4:e. Eb4:s Bb4:q r:q', 'C5:e. Eb5:s Ab5:e. Eb5:s C5:e. Ab4:s Eb4:q', 'F5:e. C5:s Ab4:e. F4:s C5:h', 'Db5:q Bb4:q G4:q Bb4:q', 'Ab4:h r:h'];
export const m7A2 = [...m7A.slice(0, 4), 'C5:e. Eb5:s Gb5:e. Eb5:s C5:q Ab4:q', 'F5:q. Eb5:e Db5:h', 'C5:q Ab4:q Bb4:e. G4:s Eb4:q', 'Ab4:q r:q r:h'];
export const m9A = ['E4:q. G4:e B4:h', 'A4:q. G4:e E4:h', 'G4:q. A4:e C5:q B4:q', 'F#4:h. r:q', 'E4:q. G4:e B4:h', 'D5:q. C5:e A4:h', 'B4:q G4:q F#4:q D#4:q', 'E4:h. r:q'];
export const m9B = ['C5:h B4:q A4:q', 'G4:h E4:h', 'A4:q. B4:e C5:q D5:q', 'B4:h. r:q', 'E5:h D5:q C5:q', 'C5:h A4:h', 'G4:q F#4:q A4:q D#4:q', 'E4:h. r:q'];
