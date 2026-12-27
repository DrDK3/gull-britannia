/**
 * The score (agent maestro): every cue of the game, written as notes. A small session band of 1967 (flugelhorn,
 * clarinet, flute, vibraphone, celesta, harp, guitar, double bass pizzicato, brushes, a few strings), the garrison's
 * own brass band where it stands in the scene (File 2's parade), and its balalaikas on the bandstand. Nothing quoted:
 * every melody is written here, and made of two motifs, so that the whole game sounds like one score:
 *
 * - Section G's: five notes, dry and a little pleased with itself. Three quick notes (the tonic, down to the fifth,
 *   up to the sixth) and a lean on the second that falls home: 1 5 6 2 · 1. In B-flat: Bb F G C · Bb.
 * - The garrison's: mock-solemn and fond. The tonic held, up to the fifth, a step down and a lean on the minor sixth
 *   that sinks to the fifth: 1 5 4 ♭6 5. In D minor: D A G Bb A.
 *
 * A file's opening cue is played once as the file opens (40 to 90 s); after that the harbour is the soundtrack, and
 * music comes back as punctuation: a sting in the cue's key when an order is done (`STINGS`), and, while the alert
 * ladder is up, a quiet figure of bass and brushes and one worried instrument that grows by rung (`tension`), with a
 * cadence when it comes down. The end sheets each have a proper ending that plays once and stops.
 */
import { arp, bars, bassLine, brushes, chordLine, comp, pad, part, transpose, type Cue, type Part } from './arrange';
import type { InstName } from './instruments';

const PCS: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

/** The two motifs, written out (for the paper and the tests). */
export const MOTIFS = {
  sectionG: { degrees: '1 5 6 2 1', inBb: 'Bb4:e F4:e G4:e C5:q. Bb4:h', note: 'Section G: three quick notes and a lean on the second that falls home.' },
  garrison: { degrees: '1 5 4 b6 5', inDm: 'D4:h A4:q. G4:e Bb4:h A4:h', note: 'The garrison: mock-solemn, fond.' },
} as const;

interface Made {
  name: string;
  label: string;
  key: string;
  tempo: number;
  bars: number;
  form: string;
  chords: string;
  parts: (cs: ReturnType<typeof chordLine>) => Part[];
  rit?: number;
  level?: number;
  loop?: boolean;
  bpb?: number;
}

function make(m: Made): Cue {
  const [tonicName, mode] = m.key.split(' ');
  const cs = chordLine(m.chords, m.bpb ?? 4);
  const parts = m.parts(cs);
  const cue: Cue = { name: m.name, label: m.label, key: m.key, tonic: PCS[tonicName!]!, minor: mode === 'minor', tempo: m.tempo, beatsPerBar: m.bpb ?? 4, bars: m.bars, rit: m.rit, chords: cs, parts, form: m.form, loop: m.loop, level: m.level ?? 1 };
  const written = Math.max(...cs.map((c) => c.beat + c.dur)) / cue.beatsPerBar;
  if (Math.abs(written - m.bars) > 1e-6) throw new Error(`${m.name}: the chords are ${written} bars, not ${m.bars}`);
  return cue;
}

// ------------------------------------------------------------------ the title

const TITLE_A = ['r:q Bb4:e F4:e G4:e C5:q.', 'Bb4:h. r:q', 'r:q C5:e G4:e A4:e D5:q.', 'C5:q A4:q F4:q r:q', 'r:q Bb4:e F4:e G4:e C5:e D5:e Eb5:e', 'G5:h. F5:q', 'Eb5:q D5:q C5:q A4:q', 'Bb4:h r:h'];
const TITLE_A2 = [...TITLE_A.slice(0, 4), 'r:q Bb4:e F4:e G4:e Ab4:q.', 'G4:h r:e G4:e Bb4:e Eb5:e', 'D5:q C5:e Bb4:e C5:q F4:q', 'Bb4:h. r:q'];
const TITLE_B = ['D5:q. Bb4:e G4:h', 'r:e A4:e Bb4:e C5:e D5:h', 'Eb5:q. D5:e Bb4:h', 'r:q C5:e D5:e Eb5:e D5:e C5:q', 'C5:q. A4:e Eb5:h', 'D5:q C5:q F#4:q A4:q', 'Bb4:q. G4:e E4:q G4:q', 'A4:q C5:q Eb5:h'];
const rests = (n: number) => Array.from({ length: n }, () => 'r:w');

const title = make({
  name: 'title',
  label: 'Title: the theme',
  key: 'Bb major',
  tempo: 100,
  level: 0.92,
  bars: 36,
  rit: 0.25,
  form: 'intro 2, A 8 (flugelhorn), A′ 8, B 8 (clarinet, strings), A″ 8 (flugelhorn and celesta), tag 2 (the bleep has the last word)',
  chords: bars('Bb6', 'Cm7 F7', 'Bb6', 'Gm7', 'F6/C', 'F7', 'Bb6', 'Eb', 'Cm7 F7', 'Bb', 'Bb6', 'Gm7', 'F6/C', 'F7', 'Bb7', 'Eb', 'Cm7 F7', 'Bb', 'Gm', 'Gm/F', 'Ebmaj7', 'Cm7', 'Am7b5', 'D7', 'Gm7 C7', 'F7', 'Bb6', 'Gm7', 'F6/C', 'F7', 'Bb6', 'Eb', 'Cm7 F7', 'Bb', 'Ebm6', 'Bb69'),
  parts: (cs) => [
    { ...part('flugel', bars(...rests(2), ...TITLE_A, ...TITLE_A2, ...rests(8), ...TITLE_A, ...rests(2)), { pan: -0.05, vel: 0.62 }), role: 'lead' },
    part('clarinet', bars(...rests(18), ...TITLE_B, ...rests(10)), { pan: 0.25, vel: 0.6 }),
    part('celesta', bars(...rests(26), ...TITLE_A, ...rests(2)).replace(/([A-G][#b]?)(\d)/g, (_, n, o) => `${n}${Number(o) + 1}`), { pan: 0.3, vel: 0.45, gain: 0.55 }),
    { ...bassLine('bass', cs, 'two', { lo: 33, hi: 50, vel: 0.62, to: 72 }), role: 'bass' },
    { ...bassLine('bass', cs, 'walk', { lo: 33, hi: 50, vel: 0.6, from: 72, to: 136 }), role: 'bass' },
    { ...part('bass', bars(...rests(34), 'Eb2:h. r:q', 'Bb1:w'), { vel: 0.65 }), role: 'bass' },
    comp('vibes', cs, [[1, 0.45, 0.42], [2.5, 1.2, 0.38]], { lo: 57, hi: 74, n: 4, pan: 0.35, to: 72 }),
    comp('vibes', cs, [[1, 0.45, 0.4], [2.5, 1.2, 0.36]], { lo: 57, hi: 74, n: 4, pan: 0.35, from: 104, to: 136 }),
    comp('vibes', cs, [[0, 3.6, 0.45]], { lo: 57, hi: 76, n: 4, pan: 0.35, from: 136 }),
    pad('strings', cs, { lo: 50, hi: 70, n: 3, vel: 0.45, pan: -0.25, gain: 0.8, from: 72, to: 144 }),
    ...brushes(2, 34, { sweep: 0.34, tap: 0.32 }),
    part('bleep', bars(...rests(34), 'r:h Bb5:e F5:e G5:e C6:e', 'Bb5:q r:q r:h'), { pan: 0.45, vel: 0.5, gain: 0.7 }),
  ],
});

// ------------------------------------------------------------------ the files' opening cues

const m1A = ['r:q F4:e C4:e D4:e G4:q.', 'F4:q A4:e C5:e D5:q C5:q', 'Bb4:q. A4:e G4:q D4:q', 'E4:q G4:q Bb4:h', 'A4:q. G4:e F4:e C4:e D4:e F4:e', 'D5:h. C5:q', 'Bb4:q A4:e G4:e E4:q C5:q', 'F4:h r:h'];
const m1A2 = [...m1A.slice(0, 2), 'Bb4:q. A4:e G4:q Bb4:q', 'C#5:q. A4:e E4:h', 'F4:q. E4:e D4:e F4:e A4:e D5:e', 'F5:h. D5:q', 'C5:q Bb4:e A4:e G4:q E4:q', 'F4:h. r:q'];

const m1 = make({
  name: 'm1',
  label: 'File 1: morning on the quay',
  key: 'F major',
  tempo: 104,
  level: 0.82,
  bars: 20,
  rit: 0.2,
  form: 'intro 2 (guitar), A 8 (clarinet), A′ 8 (strings join), tag 2 (vibraphone)',
  chords: bars('F', 'Dm7', 'F6', 'Dm7', 'Gm7', 'C7', 'F', 'Bb', 'Gm7 C7', 'F', 'F6', 'Dm7', 'Gm7', 'A7', 'Dm', 'Bb', 'Gm7 C7', 'F', 'Bbmaj7', 'F6'),
  parts: (cs) => [
    { ...part('clarinet', bars(...rests(2), ...m1A, ...m1A2, ...rests(2)), { pan: -0.1, vel: 0.6 }), role: 'lead' },
    part('vibes', bars(...rests(18), 'r:q F5:e C5:e D5:e G5:q.', 'F5:w'), { pan: 0.3, vel: 0.5 }),
    arp('guitar', cs, [0, 2, 1, 3, 2, 1, 3, 2], { lo: 48, hi: 67, n: 4, step: 0.5, ring: 1.1, vel: 0.45, pan: 0.3, to: 72 }),
    arp('guitar', cs, [0, 2, 1, 3], { lo: 48, hi: 67, n: 4, step: 1, ring: 1.6, vel: 0.42, pan: 0.3, from: 72 }),
    { ...bassLine('bass', cs, 'two', { lo: 33, hi: 50, vel: 0.6 }), role: 'bass' },
    pad('strings', cs, { lo: 53, hi: 70, n: 3, vel: 0.4, pan: -0.3, gain: 0.7, from: 40, to: 72 }),
    ...brushes(2, 18, { sweep: 0.3, tap: 0.3 }),
  ],
});

const m3A = ['r:q D5:q A4:e Bb4:e E5:q', 'D5:w', 'r:q Bb4:q A4:e G4:e F4:q', 'E4:h. r:q', 'r:q D5:q A4:e Bb4:e G5:q', 'F5:h D5:h', 'C5:q Bb4:q A4:q C#5:q', 'D5:w'];
const m3A2 = ['r:q F5:q E5:e D5:e C5:q', 'C5:h. r:q', 'r:q Bb4:q D5:q G5:q', 'G5:h F5:h', 'E5:h C#5:h', 'D5:w'];

const m3 = make({
  name: 'm3',
  label: 'File 3: noon on the mud',
  key: 'D minor',
  tempo: 72,
  level: 0.93,
  bars: 16,
  rit: 0.2,
  form: 'A 8 (flute over vibraphone and strings), A′ 6 (harp), tag 2 (the bleeps)',
  chords: bars('Dm', 'Bbmaj7', 'Gm7', 'A7sus4 A7', 'Dm', 'Bbmaj7', 'Gm7 A7', 'Dm', 'Bbmaj7', 'Am7', 'Gm7', 'Eb', 'A7', 'Dm', 'Dm', 'Dm'),
  parts: (cs) => [
    { ...part('flute', bars(...m3A, ...m3A2, ...rests(2)), { pan: -0.1, vel: 0.55 }), role: 'lead' },
    comp('vibes', cs, [[0, 3.4, 0.36]], { lo: 57, hi: 74, n: 4, pan: 0.3 }),
    pad('strings', cs, { lo: 50, hi: 67, n: 3, vel: 0.36, pan: -0.25, gain: 0.75 }),
    arp('harp', cs, [0, 1, 2, 3, 2, 1], { lo: 50, hi: 74, n: 4, step: 0.5, ring: 2, vel: 0.4, pan: 0.2, from: 32, to: 56 }),
    { ...bassLine('bass', cs, 'two', { lo: 33, hi: 50, vel: 0.5 }), role: 'bass' },
    part('bleep', bars(...rests(14), 'r:q D6:e A5:e Bb5:e E6:q.', 'D6:h r:h'), { pan: 0.4, vel: 0.45, gain: 0.7 }),
  ],
});

const m4 = make({
  name: 'm4',
  label: 'File 4: a submarine at night',
  key: 'C minor',
  tempo: 76,
  level: 0.97,
  bars: 16,
  rit: 0.15,
  form: 'two bars of sonar, A 6 (low clarinet: the garrison’s motif), A′ 5 (an octave up), four bars of night',
  chords: bars('Cm', 'Cm', 'Cm', 'Ab G7', 'Cm', 'Db', 'G7', 'Cm', 'Cm', 'Ab G7', 'Fm', 'Dm7b5 G7', 'Cm', 'Ab', 'G7sus4 G7', 'Cm'),
  parts: (cs) => [
    { ...part('clarinet', bars('r:w', 'r:w', 'C4:h G4:q. F4:e', 'Ab4:h G4:h', 'r:q Eb4:q D4:q C4:q', 'F4:h. Ab4:q', 'G4:h D4:h', 'C4:w', 'C5:h G5:q. F5:e', 'Ab5:h G5:h', 'r:q Ab4:q C5:q F5:q', 'F5:h D5:q B4:q', 'C5:h. r:q', 'r:w', 'r:w', 'r:w'), { pan: -0.1, vel: 0.55 }), role: 'lead' },
    part('celesta', bars(...Array.from({ length: 8 }, () => ['G5:q r:h.', 'r:w']).flat()), { pan: 0.45, vel: 0.35, gain: 0.7 }),
    { ...bassLine('bass', cs, 'two', { lo: 31, hi: 48, vel: 0.55 }), role: 'bass' },
    pad('strings', cs, { lo: 43, hi: 62, n: 3, vel: 0.36, pan: -0.2, gain: 0.8 }),
    part('timp', bars('C3:q r:h.', ...rests(7), 'C3:q r:h.', ...rests(6), 'C3:q r:h.'), { vel: 0.35, gain: 0.8 }),
  ],
});

const m5 = make({
  name: 'm5',
  label: 'File 5: dawn in the mist',
  key: 'Eb major',
  tempo: 80,
  level: 0.87,
  bars: 16,
  rit: 0.2,
  form: 'two bars of harp and celesta, A 6 (flugelhorn over strings), A′ 8 (the mist lifts: A-flat minor), the motif to end',
  chords: bars('Eb', 'Ab/Eb', 'Eb6', 'Cm7', 'Abmaj7', 'Bb7sus4 Bb7', 'Gm7', 'Cm7', 'Fm7', 'Bb7', 'Eb/G', 'Ab', 'Abm6', 'Eb/Bb', 'Bb9', 'Eb'),
  parts: (cs) => [
    { ...part('flugel', bars('r:w', 'r:w', 'r:q Eb5:e Bb4:e C5:e F5:q.', 'Eb5:w', 'r:q C5:q Eb5:q G5:q', 'F5:h. Eb5:e D5:e', 'D5:h Bb4:h', 'C5:w', 'r:q Ab4:q C5:q Eb5:q', 'D5:h. F4:q', 'G4:q. Bb4:e Eb5:q G5:q', 'Ab5:h Eb5:q F5:q', 'Eb5:h B4:h', 'Bb4:h. r:q', 'r:q Eb5:e Bb4:e C5:e F5:q.', 'Eb5:w'), { pan: -0.05, vel: 0.55 }), role: 'lead' },
    part('celesta', bars('r:h G5:e Bb5:e Eb6:q', 'r:h Eb5:e Ab5:e C6:q', ...rests(14)), { pan: 0.35, vel: 0.4 }),
    arp('harp', cs, [0, 1, 2, 3, 2, 1, 2, 1], { lo: 51, hi: 75, n: 4, step: 0.5, ring: 2.2, vel: 0.38, pan: 0.25 }),
    pad('strings', cs, { lo: 48, hi: 67, n: 3, vel: 0.4, pan: -0.3, gain: 0.85, from: 8 }),
    { ...bassLine('bass', cs, 'two', { lo: 31, hi: 50, vel: 0.5, from: 8 }), role: 'bass' },
  ],
});

const m6A = ['r:q D5:e A4:e B4:e E5:q.', 'D5:h r:h', 'r:q G4:e D4:e E4:e A4:q.', 'A4:q. C#5:e E5:h', 'F5:q. E5:e D5:q A4:q', 'Bb4:q D5:q F5:q Bb5:q', 'G5:q E5:q E5:q C#5:q', 'D5:h r:h'];
const m6A2 = [...m6A.slice(0, 4), 'A5:q. G5:e F5:q C5:q', 'E5:q. D5:e C5:q G4:q', 'F5:h E5:h', 'D5:q r:q r:h'];
const m6B = ['r:w', 'F5:w', 'r:w', 'r:h E5:h', 'r:q D5:e A4:e B4:e E5:q.', 'F5:q. E5:e D5:h', 'Bb4:q D5:q C#5:q E5:q', 'D5:w'];

const m6 = make({
  name: 'm6',
  label: 'File 6: the gale and the last ferry',
  key: 'D minor',
  tempo: 108,
  level: 0.65,
  bars: 24,
  rit: 0.15,
  form: 'A 8 (flugelhorn over a driving bass), A′ 8, B 8 (the garrison’s motif in the cellos, Section G’s answers)',
  chords: bars('Dm6', 'Bb', 'Gm6', 'A7', 'Dm', 'Bb', 'Gm6 A7', 'Dm', 'Dm6', 'Bb', 'Gm6', 'A7', 'F', 'C/E', 'Bb A7', 'Dm', 'Dm', 'Bb', 'Gm', 'Eb A7', 'Dm6', 'Bb', 'Gm A7', 'Dm'),
  parts: (cs) => [
    { ...part('flugel', bars(...m6A, ...m6A2, ...m6B), { pan: -0.05, vel: 0.66 }), role: 'lead' },
    { ...arp('bass', cs, [0, 0, 1, 0, 0, 0, 1, 1], { lo: 33, hi: 52, n: 2, step: 0.5, ring: 0.42, vel: 0.62 }), role: 'bass' },
    part('strings', bars(...rests(16), 'D3:h A3:q. G3:e', 'Bb3:h A3:h', 'G2:h D3:q. C3:e', 'Eb3:h C#3:h', 'D3:w', ...rests(3)), { pan: 0.2, vel: 0.6, gain: 0.9 }),
    pad('strings', cs, { lo: 55, hi: 74, n: 3, vel: 0.42, pan: -0.3, gain: 0.75, from: 32 }),
    ...brushes(0, 24, { sweep: 0.42, tap: 0.48 }),
    part('timp', bars('D3:q r:h.', ...rests(7), 'D3:q r:h.', ...rests(7), 'D3:q r:h.', ...rests(6), 'D3:q r:h.'), { vel: 0.45 }),
  ],
});

const m7A = ['r:q Ab4:e Eb4:e F4:e Bb4:q.', 'Ab4:e. C5:s Eb5:e. C5:s Ab4:q r:q', 'r:q Db5:e Ab4:e Bb4:e Eb5:q.', 'Db5:e. Bb4:s G4:e. Eb4:s Bb4:q r:q', 'C5:e. Eb5:s Ab5:e. Eb5:s C5:e. Ab4:s Eb4:q', 'F5:e. C5:s Ab4:e. F4:s C5:h', 'Db5:q Bb4:q G4:q Bb4:q', 'Ab4:h r:h'];
const m7A2 = [...m7A.slice(0, 4), 'C5:e. Eb5:s Gb5:e. Eb5:s C5:q Ab4:q', 'F5:q. Eb5:e Db5:h', 'C5:q Ab4:q Bb4:e. G4:s Eb4:q', 'Ab4:q r:q r:h'];

const m7 = make({
  name: 'm7',
  label: 'File 7: the Range, and a ship’s band',
  key: 'Ab major',
  tempo: 116,
  level: 0.8,
  bars: 20,
  form: 'A 8 (clarinet: a hornpipe’s bounce), A′ 8 (the flute joins in unison, a little late), tag 4 (the band loses its place and finds it)',
  chords: bars('Ab6', 'Ab', 'Db6', 'Eb7', 'Ab', 'Fm', 'Bbm7 Eb7', 'Ab', 'Ab6', 'Ab', 'Db6', 'Eb7', 'Ab7', 'Db', 'Ab/Eb Eb7', 'Ab', 'Ab', 'Eb7', 'Ab', 'Ab'),
  parts: (cs) => [
    { ...part('clarinet', bars(...m7A, ...m7A2, 'r:w', 'G4:q r:q r:h', 'Ab4:q r:q r:h', 'r:w'), { pan: -0.15, vel: 0.62 }), role: 'lead' },
    part('flute', bars(...rests(8), ...m7A2, ...rests(4)), { pan: 0.25, vel: 0.5, late: 0.028 }),
    part('glock', bars(...rests(16), 'r:q Ab5:e Eb5:e F5:e Bb5:q.', 'r:w', 'Ab5:q r:q r:h', 'r:w'), { pan: 0.4, vel: 0.5 }),
    { ...bassLine('bass', cs, 'two', { lo: 32, hi: 51, vel: 0.62, to: 72 }), role: 'bass' },
    { ...part('bass', bars(...rests(18), 'Ab1:q r:q r:h', 'r:w'), { vel: 0.7 }), role: 'bass' },
    comp('guitar', cs, [[1, 0.3, 0.45], [3, 0.3, 0.45]], { lo: 52, hi: 67, n: 3, pan: 0.3, to: 64 }),
    { ...comp('guitar', cs, [[1, 0.3, 0.45], [3, 0.3, 0.45]], { lo: 52, hi: 67, n: 3, pan: 0.3, from: 64, to: 68 }), late: 0.02 },
    comp('vibes', cs, [[0, 2, 0.5]], { lo: 56, hi: 72, n: 4, pan: 0.2, from: 72 }),
    ...brushes(0, 17, { sweep: 0.36, tap: 0.4 }),
  ],
});

const m8 = make({
  name: 'm8',
  label: 'File 8: an afternoon in the archive',
  key: 'G minor',
  tempo: 84,
  level: 1.0,
  bars: 16,
  rit: 0.2,
  form: 'the clock, two bars of guitar, A 6 (low clarinet, the celesta answering), B 8 (strings under), the clock again',
  chords: bars('Gm', 'Gm', 'Gm6', 'D7', 'Gm', 'Cm', 'Am7b5 D7', 'Gm', 'Eb', 'Cm', 'F7', 'Bb', 'Eb6', 'Cm D7', 'Gm/D D7', 'Gm'),
  parts: (cs) => [
    { ...part('clarinet', bars('r:w', 'r:w', 'r:q G4:e D4:e E4:e A4:q.', 'A4:q F#4:q D4:h', 'r:q Bb4:e F4:e G4:e C5:q.', 'Eb5:q. D5:e C5:h', 'C5:q Eb5:q D5:q F#4:q', 'G4:w', 'r:q G4:q Bb4:q Eb5:q', 'D5:h C5:h', 'A4:q. C5:e Eb5:h', 'D5:w', 'r:q Eb5:e Bb4:e C5:e F5:q.', 'Eb5:h D5:q C5:q', 'Bb4:h A4:h', 'G4:w'), { pan: -0.1, vel: 0.55 }), role: 'lead' },
    part('celesta', bars('r:w', 'r:h G5:e D5:e Eb5:q', ...rests(5), 'r:h Bb5:e A5:e G5:q', ...rests(3), 'r:h F5:e D5:e Bb4:q', ...rests(4)), { pan: 0.4, vel: 0.4 }),
    arp('guitar', cs, [0, 2, 1, 2, 3, 2, 1, 2], { lo: 43, hi: 64, n: 4, step: 0.5, ring: 1.2, vel: 0.4, pan: 0.3, from: 4 }),
    { ...bassLine('bass', cs, 'two', { lo: 31, hi: 50, vel: 0.5, from: 8 }), role: 'bass' },
    pad('strings', cs, { lo: 50, hi: 67, n: 3, vel: 0.33, pan: -0.25, gain: 0.7, from: 32 }),
    part('bell', bars('G4:w', ...rests(14), 'G4:w'), { pan: -0.4, vel: 0.5, gain: 0.8 }),
  ],
});

const m9A = ['E4:q. G4:e B4:h', 'A4:q. G4:e E4:h', 'G4:q. A4:e C5:q B4:q', 'F#4:h. r:q', 'E4:q. G4:e B4:h', 'D5:q. C5:e A4:h', 'B4:q G4:q F#4:q D#4:q', 'E4:h. r:q'];
const m9B = ['C5:h B4:q A4:q', 'G4:h E4:h', 'A4:q. B4:e C5:q D5:q', 'B4:h. r:q', 'E5:h D5:q C5:q', 'C5:h A4:h', 'G4:q F#4:q A4:q D#4:q', 'E4:h. r:q'];

const m9 = make({
  name: 'm9',
  label: 'File 9: a periscope, at dusk',
  key: 'E minor',
  tempo: 80,
  level: 0.95,
  bars: 18,
  rit: 0.15,
  form: 'the set, two bars (a bell and its echo over a low pulse), A 8 (flugelhorn), B 8 (strings join; the clarinet answers)',
  chords: bars('Em', 'Em', 'Em', 'Am', 'C', 'B7', 'Em', 'D', 'G B7', 'Em', 'Am', 'Em', 'F', 'B7', 'C', 'Am', 'G B7', 'Em'),
  parts: (cs) => [
    { ...part('flugel', bars('r:w', 'r:w', ...m9A, ...m9B), { pan: -0.05, vel: 0.56 }), role: 'lead' },
    part('bell', bars('B5:w', 'r:h B5:h', ...rests(2), 'B5:w', ...rests(3), 'B5:w', ...rests(3), 'B5:w', ...rests(5)), { pan: 0.45, vel: 0.34, gain: 0.6 }),
    { ...arp('bass', cs, [0, 0, 1, 0], { lo: 31, hi: 50, n: 2, step: 1, ring: 0.8, vel: 0.52 }), role: 'bass' },
    part('clarinet', bars(...rests(5), 'r:h B4:q A4:q', ...rests(3), 'r:q B4:e A4:e G4:h', ...rests(3), 'r:q D5:e C5:e B4:h', ...rests(4)), { pan: 0.25, vel: 0.42 }),
    pad('strings', cs, { lo: 50, hi: 67, n: 3, vel: 0.34, pan: -0.3, gain: 0.7, from: 40 }),
    ...brushes(2, 18, { sweep: 0.26, tap: 0.2 }),
  ],
});

/** The way out: the same tune at twice the pace, and the whole harbour looking for it. */
const m9out = make({
  name: 'm9out',
  label: 'File 9: outward bound',
  key: 'E minor',
  tempo: 126,
  level: 0.9,
  bars: 16,
  form: 'A 8 (flugelhorn over a running bass), B 8 (strings and timpani)',
  chords: bars('Em', 'Am', 'C', 'B7', 'Em', 'D', 'G B7', 'Em', 'Am', 'Em', 'F', 'B7', 'C', 'Am', 'G B7', 'Em'),
  parts: (cs) => [
    { ...part('flugel', bars(...m9A, ...m9B), { pan: -0.05, vel: 0.62 }), role: 'lead' },
    { ...arp('bass', cs, [0, 0, 1, 0, 0, 0, 1, 1], { lo: 31, hi: 50, n: 2, step: 0.5, ring: 0.4, vel: 0.6 }), role: 'bass' },
    comp('guitar', cs, [[1, 0.3, 0.45], [3, 0.3, 0.45]], { lo: 52, hi: 67, n: 3, pan: 0.3 }),
    pad('strings', cs, { lo: 52, hi: 71, n: 3, vel: 0.42, pan: -0.3, gain: 0.75, from: 32 }),
    part('timp', bars('E3:q r:h.', ...rests(3), 'E3:q r:h.', ...rests(3), 'A2:q r:h.', 'E3:q r:h.', ...rests(1), 'B2:q r:h B2:q', ...rests(2), 'r:h B2:q B2:q', 'E3:q r:h.'), { vel: 0.4 }),
    ...brushes(0, 16, { sweep: 0.36, tap: 0.42 }),
  ],
});

const free = make({
  name: 'free',
  label: 'Free flight',
  key: 'Bb major',
  tempo: 92,
  level: 1.05,
  bars: 16,
  rit: 0.15,
  form: 'A 8 (vibraphone over guitar, walking bass), A′ 8 (the motif turned, a wink from next door)',
  chords: bars('Bb6', 'Ebmaj7', 'Dm6', 'Gm7', 'Cm7', 'F7', 'Bbmaj7', 'C7', 'Cm6', 'F7', 'Dm7', 'G7', 'Cm7', 'F7', 'Bb6', 'Bb'),
  parts: (cs) => [
    { ...part('vibes', bars('r:q Bb4:e F4:e G4:e C5:q.', 'Bb4:h. r:q', 'r:q D5:e A4:e B4:e E5:q.', 'D5:h. r:q', 'Eb5:q. D5:e C5:q G4:q', 'A4:q C5:q Eb5:q D5:q', 'D5:h. C5:e Bb4:e', 'Bb4:q. G4:e E4:h', 'r:q C5:e G4:e A4:e D5:q.', 'C5:h. r:q', 'r:q F5:q E5:e D5:e C5:q', 'B4:h. D5:q', 'Eb5:q D5:q C5:q Bb4:q', 'A4:h C5:h', 'D5:h. C5:q', 'Bb4:w'), { pan: -0.05, vel: 0.6 }), role: 'lead' },
    comp('guitar', cs, [[1, 0.45, 0.4], [3, 0.45, 0.4]], { lo: 52, hi: 67, n: 3, pan: 0.3 }),
    { ...bassLine('bass', cs, 'walk', { lo: 33, hi: 50, vel: 0.55 }), role: 'bass' },
    ...brushes(0, 16, { sweep: 0.3, tap: 0.3 }),
    part('bleep', bars(...rests(15), 'r:h Bb5:e F5:e G5:e C6:e'), { pan: 0.45, vel: 0.45, gain: 0.7 }),
  ],
});

// ------------------------------------------------------------------ the endings

const results = make({
  name: 'results',
  label: 'The review: an order well done',
  key: 'F major',
  tempo: 92,
  level: 0.81,
  bars: 8,
  rit: 0.35,
  form: 'the motif twice, a rise and a cadence; once, and stop',
  chords: bars('F6', 'Dm7', 'Bb6', 'Gm7 C7', 'Am7', 'Dm7', 'Bb/C C7', 'F69'),
  parts: (cs) => [
    { ...part('flugel', bars('r:q F4:e C4:e D4:e G4:q.', 'F4:h A4:h', 'r:q Bb4:e F4:e G4:e C5:q.', 'Bb4:h G4:q E4:q', 'C5:q. E5:e A5:h', 'F5:h. E5:e D5:e', 'C5:h Bb4:q. G4:e', 'F4:w'), { pan: -0.05, vel: 0.62 }), role: 'lead' },
    comp('vibes', cs, [[0, 1.8, 0.42], [2, 1.8, 0.38]], { lo: 57, hi: 74, n: 4, pan: 0.35, to: 28 }),
    comp('vibes', cs, [[0, 3.8, 0.45]], { lo: 57, hi: 76, n: 4, pan: 0.35, from: 28 }),
    { ...bassLine('bass', cs, 'two', { lo: 33, hi: 50, vel: 0.58 }), role: 'bass' },
    pad('strings', cs, { lo: 53, hi: 70, n: 3, vel: 0.42, pan: -0.3, gain: 0.8, from: 16 }),
    ...brushes(0, 7, { sweep: 0.28, tap: 0.28 }),
  ],
});

const resultsLost = make({
  name: 'results_lost',
  label: 'The review: compromised',
  key: 'D minor',
  tempo: 76,
  level: 1.19,
  bars: 6,
  rit: 0.3,
  form: 'the garrison’s motif on a low clarinet, and a shrug home; once, and stop',
  chords: bars('Dm', 'Gm A7', 'Dm', 'Gm6', 'A7', 'Dm'),
  parts: (cs) => [
    { ...part('clarinet', bars('D5:h A4:q. G4:e', 'Bb4:h A4:h', 'r:q F4:q E4:q D4:q', 'E4:h. r:q', 'C#4:h E4:h', 'D4:w'), { pan: -0.1, vel: 0.55 }), role: 'lead' },
    comp('vibes', cs, [[0, 3.5, 0.34]], { lo: 55, hi: 72, n: 3, pan: 0.35 }),
    { ...bassLine('bass', cs, 'roots', { lo: 33, hi: 50, vel: 0.52 }), role: 'bass' },
    part('timp', bars(...rests(5), 'D3:q r:h.'), { vel: 0.3 }),
  ],
});

const epilogue = make({
  name: 'epilogue',
  label: 'Epilogue',
  key: 'Bb major',
  tempo: 66,
  level: 0.74,
  bars: 16,
  rit: 0.3,
  form: 'a chorale: A 8 (flugelhorn over strings), A′ 8 (harp, a borrowed minor chord), the celesta’s motif last',
  chords: bars('Bb6', 'Cm7', 'F7', 'Bb', 'Gm', 'Eb', 'Cm7', 'F7', 'Bb6', 'Cm7', 'Eb6', 'Ebm6', 'Bb/D', 'Cm7 F7', 'Bb', 'Bb'),
  parts: (cs) => [
    { ...part('flugel', bars('Bb4:q. F4:e G4:h', 'C5:h. Bb4:q', 'A4:h. F4:q', 'Bb4:w', 'D5:q. C5:e Bb4:h', 'G5:h. F5:q', 'Eb5:q D5:q C5:q Bb4:q', 'A4:w', 'Bb4:q. F4:e G4:h', 'C5:h. D5:q', 'Eb5:h G5:h', 'F5:h Eb5:h', 'D5:h. C5:q', 'Bb4:h A4:h', 'Bb4:w', 'r:w'), { pan: -0.05, vel: 0.55 }), role: 'lead' },
    pad('strings', cs, { lo: 46, hi: 70, n: 4, vel: 0.42, pan: -0.2 }),
    { ...bassLine('bass', cs, 'two', { lo: 31, hi: 50, vel: 0.48 }), role: 'bass' },
    arp('harp', cs, [0, 1, 2, 3, 2, 1], { lo: 50, hi: 74, n: 4, step: 0.5, ring: 2.4, vel: 0.34, pan: 0.3, from: 32 }),
    part('celesta', bars(...rests(15), 'r:q Bb5:e F5:e G5:e C6:q.'), { pan: 0.35, vel: 0.4 }),
  ],
});

// ------------------------------------------------------------------ the garrison's bands, in the scene

const m2 = make({
  name: 'm2',
  label: 'File 2: the garrison’s band on parade',
  key: 'G major',
  tempo: 112,
  level: 0.72,
  bars: 16,
  loop: true,
  form: 'a march of 16 bars, round and round while the band stands in the scene: the garrison’s motif in the major, on cornets',
  chords: bars('G', 'D', 'C', 'D7', 'G', 'Em', 'Am7 D7', 'G', 'G', 'D', 'C', 'A7', 'G/D', 'C', 'D7', 'G'),
  parts: (cs) => [
    { ...part('cornet', bars('G4:q D5:q. C5:e E5:q', 'D5:h. r:q', 'E5:q. D5:e C5:q G4:q', 'A4:h F#4:q r:q', 'B4:q. C5:e D5:q G5:q', 'G5:q. F#5:e E5:q B4:q', 'C5:q E5:q D5:q F#5:q', 'G5:h G4:h', 'G4:q D5:q. C5:e E5:q', 'D5:h. r:q', 'E5:q. F#5:e G5:q E5:q', 'C#5:h A4:q r:q', 'D5:q B4:q G4:q B4:q', 'C5:q E5:q G5:h', 'F#5:q. E5:e D5:q C5:q', "B4:q G4:q r:h"), { pan: -0.1, vel: 0.72 }), role: 'lead' },
    comp('euph', cs, [[1, 0.42, 0.55], [3, 0.42, 0.55]], { lo: 52, hi: 67, n: 3, pan: 0.25 }),
    { ...bassLine('tuba', cs, 'two', { lo: 31, hi: 50, vel: 0.68 }), role: 'bass' },
    part('snare', bars(...Array.from({ length: 16 }, (_, i) => (i % 4 === 3 ? "r:q C4:e' C4:e' C4:s' C4:s' C4:e' C4:q'" : "r:q C4:q' r:q C4:q'"))), { pan: 0.1, vel: 0.45 }),
    part('bassdrum', bars(...Array.from({ length: 16 }, () => "C2:q' r:q C2:q' r:q")), { vel: 0.55 }),
  ],
});

/** The folk ensemble's performance (O-43): the tune eight bars, played FOLK.rounds.length times, each at its tempo. */
export const FOLK = { rounds: [88, 108, 132, 160], tune: 8 } as const;
const FOLK_TUNE = ['D5:e D5:e F5:e E5:e D5:e C#5:e D5:e A4:e', 'A4:e Bb4:e A4:e G4:e A4:q D5:q', 'G5:e G5:e F5:e E5:e D5:q Bb4:q', 'D5:e C#5:e D5:e E5:e A4:h', 'E5:e E5:e G5:e F5:e E5:e D5:e C#5:e E5:e', 'A5:q. G5:e E5:e F5:e E5:q', 'D5:e F5:e A5:e F5:e D5:e C#5:e D5:e E5:e', 'D5:h. r:q'];

function folkParts(cs: ReturnType<typeof chordLine>): Part[] {
  const rounds = FOLK.rounds.length;
  const tune = part('bala', bars(...Array.from({ length: rounds }, () => FOLK_TUNE).flat(), 'r:w', 'r:w', 'r:w', 'r:w'), { vel: 0.8 });
  // A long note is a tremolo, as it is on the instrument.
  const prima: Part = { ...tune, pan: -0.15, role: 'lead', evs: tune.evs.flatMap((e) => (e.dur < 0.8 ? [e] : Array.from({ length: Math.floor(e.dur / 0.25) }, (_, k) => ({ ...e, beat: e.beat + k * 0.25, dur: 0.22, vel: e.vel * (k % 2 ? 0.7 : 1) })))) };
  // The second balalaika a third under, from the second time round.
  const scale = [2, 4, 5, 7, 9, 10, 1];
  const under = (m: number) => {
    let c = m;
    for (let k = 0; k < 2; k++) {
      c--;
      while (!scale.includes(((c % 12) + 12) % 12)) c--;
    }
    return c;
  };
  const second: Part = { inst: 'bala', pan: 0.25, gain: 0.55, evs: prima.evs.filter((e) => e.beat >= FOLK.tune * 4).map((e) => ({ ...e, midi: under(e.midi) })) };
  const last = rounds * FOLK.tune;
  const playing = cs.filter((c) => c.beat < last * 4);
  const bass = bassLine('balabass', playing, 'two', { lo: 33, hi: 50, vel: 0.8 });
  const strum: Part = { inst: 'bala', pan: 0.1, gain: 0.5, evs: [] };
  const tamb: Part = { inst: 'tamb', pan: 0.35, gain: 0.8, evs: [] };
  const bayan = pad('bayan', playing, { lo: 50, hi: 65, n: 3, vel: 0.55, pan: -0.3 });
  for (let bar = 0; bar < last; bar++) {
    const round = Math.floor(bar / FOLK.tune);
    for (const beat of [1, 3]) {
      const c = cs.find((x) => x.beat <= bar * 4 + beat && x.beat + x.dur > bar * 4 + beat)!;
      c.tones.slice(0, 3).forEach((t, i) => strum.evs.push({ beat: bar * 4 + beat + i * 0.03, midi: 62 + ((c.root + t - 2 + 12) % 12), dur: 0.4, vel: 0.5 }));
      tamb.evs.push({ beat: bar * 4 + beat, midi: 60, dur: 0.1, vel: 0.6 });
    }
    if (round >= 2) for (const b of [0.5, 1.5, 2.5, 3.5]) tamb.evs.push({ beat: bar * 4 + b, midi: 60, dur: 0.1, vel: 0.35 });
    if (round >= 3) for (const b of [3.25, 3.75]) tamb.evs.push({ beat: bar * 4 + b, midi: 60, dur: 0.1, vel: 0.3 });
  }
  // The last chord: everyone at once, the tambourine shaken through it.
  const end = last * 4;
  const fin: Part[] = [
    { inst: 'balabass', pan: 0, gain: 1, evs: [{ beat: end, midi: 38, dur: 1.5, vel: 0.9 }] },
    { inst: 'bala', pan: 0, gain: 0.8, evs: [62, 65, 69, 74].map((m, i) => ({ beat: end + i * 0.03, midi: m, dur: 1, vel: 0.85 })) },
    { inst: 'bayan', pan: -0.3, gain: 1, evs: [50, 57, 62, 65].map((m) => ({ beat: end, midi: m, dur: 2, vel: 0.8 })) },
    { inst: 'tamb', pan: 0.35, gain: 0.8, evs: [...Array.from({ length: 8 }, (_, i) => ({ beat: end + i * 0.25, midi: 60, dur: 0.1, vel: 0.5 + i * 0.05 })), { beat: end + 2, midi: 60, dur: 0.1, vel: 0.9 }] },
  ];
  return [prima, second, { ...bass, role: 'bass' }, strum, tamb, bayan, ...fin];
}

const folk: Cue = (() => {
  const c = make({
    name: 'folk',
    label: 'The bandstand: a balalaika band, getting faster',
    key: 'D minor',
    tempo: FOLK.rounds[0],
    bars: 36,
    loop: true,
    level: 1,
    form: 'eight bars four times round, faster each time (88, 108, 132, 160), a last chord, three bars to get their breath',
    chords: bars(...Array.from({ length: FOLK.rounds.length }, () => ['Dm', 'Dm', 'Gm', 'Dm', 'A7', 'A7', 'Dm', 'Dm']).flat(), 'Dm', 'Dm', 'Dm', 'Dm'),
    parts: folkParts,
  });
  c.spbAt = (bar: number) => {
    const b = ((bar % c.bars) + c.bars) % c.bars;
    return 60 / (FOLK.rounds[Math.floor(b / FOLK.tune)] ?? FOLK.rounds[0]);
  };
  return c;
})();

/** Every cue the player knows, by name. */
export const CUES: Record<string, Cue> = { title, m1, m2, m3, m4, m5, m6, m7, m8, m9, m9out, free, results, results_lost: resultsLost, epilogue, folk };

/** The cues that end a file or the game (they play once and stop). */
export const END_CUES = ['results', 'results_lost', 'epilogue'];

// ------------------------------------------------------------------ trouble: the tension figure and its cadence

/** Which instrument worries in each file's tension figure (its own lead's). */
const WORRIER: Record<string, InstName> = { m1: 'clarinet', m2: 'clarinet', m3: 'flute', m4: 'clarinet', m5: 'flugel', m6: 'flugel', m7: 'clarinet', m8: 'clarinet', m9: 'flugel', free: 'vibes', title: 'clarinet' };

/** Semitones from D to a tonic, kept within −5 to +6 so that the figure's bass stays between E1 and G3. */
const fromD = (tonic: number) => {
  const t = (((tonic - 2) % 12) + 12) % 12;
  return t > 6 ? t - 12 : t;
};

const tensionCache = new Map<string, Cue>();

/**
 * The tension figure for a file (the alert ladder up): eight bars round and round, in the file's tonic minor and at
 * its tempo. Rung 1: the bass, pizzicato, and brushes. Rung 2: the file's own lead instrument worries at the first
 * three notes of Section G's motif and never finishes it; the vibraphone holds a chord now and then. Rung 3: strings
 * underneath and the timpani on the bar. Quiet throughout: it must be bearable for three minutes.
 */
export function tension(file: string): Cue {
  const hit = tensionCache.get(file);
  if (hit) return hit;
  const base = CUES[file] ?? CUES.free!;
  const t = fromD(base.tonic);
  const tempo = Math.max(76, Math.min(112, base.tempo));
  const cs = chordLine(bars('Dm', 'Bb/C', 'Bb', 'A7', 'Dm', 'Bb/C', 'Bb', 'A7'));
  const worrier = WORRIER[file] ?? 'clarinet';
  const parts: Part[] = [
    { ...part('bass', bars('D2:q. A1:e D2:q r:q', 'D2:q. A1:e C2:q r:q', 'Bb1:q. Bb1:e F2:q r:q', 'A1:q. A1:e C#2:q E2:q', 'D2:q. A1:e D2:q r:q', 'D2:q. A1:e F2:q E2:q', 'Bb1:q. C2:e D2:q Bb1:q', 'A1:q. A1:e A1:q r:q'), { vel: 0.55, rung: 1 }), role: 'bass' },
    ...brushes(0, 8, { sweep: 0.26, tap: 0.24 }).map((p) => ({ ...p, rung: 1 })),
    { ...part(worrier, bars('r:w', 'r:q D5:e A4:e Bb4:q. r:e', 'r:w', 'r:q C#5:e A4:e Bb4:h', 'A4:w', 'r:q D5:e A4:e Bb4:q. r:e', 'r:w', 'r:q E5:e C#5:e E5:h'), { vel: 0.45, rung: 2, pan: -0.15, gain: worrier === 'vibes' ? 1.2 : 0.9 }), role: 'lead' },
    { ...comp('vibes', cs, [[0, 3.4, 0.3]], { lo: 55, hi: 70, n: 3, pan: 0.35, skip: [1, 3, 5, 7] }), rung: 2 },
    { ...pad('strings', cs, { lo: 50, hi: 66, n: 3, vel: 0.36, pan: -0.3, gain: 0.7 }), rung: 3 },
    part('timp', bars('D3:q r:h.', 'D3:q r:h.', 'Bb2:q r:h.', 'A2:q r:h A2:e A2:e', 'D3:q r:h.', 'D3:q r:h.', 'Bb2:q r:h.', 'A2:q r:h A2:e A2:e'), { vel: 0.32, rung: 3 }),
  ];
  const cue: Cue = { name: `tension:${file}`, label: `Trouble, in ${base.key}`, key: `${base.key.split(' ')[0]} minor`, tonic: base.tonic, minor: true, tempo, beatsPerBar: 4, bars: 8, chords: cs.map((c) => ({ ...c, root: (c.root + t + 12) % 12, bass: (c.bass + t + 12) % 12 })), parts: parts.map((p) => (p.inst === 'brush' || p.inst === 'tap' ? p : transpose(p, t))), form: 'eight bars round: bass and brushes; the worried lead; strings and timpani', loop: true, level: 0.67 };
  tensionCache.set(file, cue);
  return cue;
}

/**
 * The cadence when the ladder comes down: two bars in the file's key, the dominant to the tonic (major, even in a
 * minor file: relief, dryly), the worried instrument at last finishing the motif's lean home.
 */
export function cadence(file: string): Cue {
  const base = CUES[file] ?? CUES.free!;
  const t = fromD(base.tonic);
  const tempo = Math.max(76, Math.min(112, base.tempo));
  const cs = chordLine(bars('A7', 'D'));
  const worrier = WORRIER[file] ?? 'clarinet';
  const parts: Part[] = [
    { ...part('bass', bars('A1:h. r:q', 'D2:h r:h'), { vel: 0.55 }), role: 'bass' },
    comp('vibes', cs, [[0, 3, 0.34]], { lo: 57, hi: 72, n: 3, pan: 0.35 }),
    { ...part(worrier, bars('r:h. E5:q', 'D5:h r:h'), { vel: 0.45, pan: -0.15, gain: worrier === 'vibes' ? 1.2 : 0.9 }), role: 'lead' },
    { ...part('tap', bars('r:w', 'C4:q r:h.'), { vel: 0.25 }) },
  ];
  return { name: `cadence:${file}`, label: 'Trouble passes', key: base.key, tonic: base.tonic, minor: false, tempo, beatsPerBar: 4, bars: 2, rit: 0.2, ritBars: 1, chords: cs.map((c) => ({ ...c, root: (c.root + t + 12) % 12, bass: (c.bass + t + 12) % 12 })), parts: parts.map((p) => (p.inst === 'tap' ? p : transpose(p, t))), form: 'two bars: dominant, tonic', level: 1.15 };
}

// ------------------------------------------------------------------ stings

export type StingName = 'objective' | 'deliver' | 'medal' | 'complete' | 'lost';

/** The stings, written in C (major and minor) and put into the file's key. */
const STING_C: Record<StingName, { chords: [string, string]; parts: (minor: boolean, cs: ReturnType<typeof chordLine>) => Part[]; label: string; bars: number; level: number }> = {
  // An order done: the motif, quick, on the vibraphone, landing on the tonic chord.
  objective: {
    level: 0.92,
    label: 'An order done: Section G’s motif, quickly',
    bars: 2,
    chords: ['C | C', 'Cm | Cm'],
    parts: (minor) => [
      { ...part('vibes', bars(`C5:s G4:s ${minor ? 'Ab4' : 'A4'}:s D5:s C5:h.`, 'r:w'), { vel: 0.6, pan: 0.2 }), role: 'lead' },
      part('vibes', bars(`r:q [${minor ? 'Eb4' : 'E4'},G4]:h.`, 'r:w'), { vel: 0.5, pan: 0.2 }),
      { ...part('bass', bars('r:q C2:h. ', 'r:w'), { vel: 0.6 }), role: 'bass' },
    ],
  },
  // Delivered: two notes, the fifth to the tonic, and the chord.
  deliver: {
    level: 1.26,
    label: 'Delivered: two notes and a chord',
    bars: 1,
    chords: ['C', 'Cm'],
    parts: (minor) => [
      { ...part('vibes', 'G4:e C5:h. r:e', { vel: 0.55, pan: 0.2 }), role: 'lead' },
      part('vibes', `r:e [${minor ? 'Eb4' : 'E4'},G4]:h. r:e`, { vel: 0.48, pan: 0.2 }),
      { ...part('bass', 'r:e C2:h. r:e', { vel: 0.55 }), role: 'bass' },
    ],
  },
  // An award: the Committee's grudging pleasure; a flugelhorn's rise over strings and a tap of the timpani.
  medal: {
    level: 0.92,
    label: 'An award: the Committee’s grudging pleasure',
    bars: 2,
    chords: ['C | C', 'C | C'],
    parts: (_minor, cs) => [
      { ...part('flugel', bars('C5:q. D5:e E5:q G4:q', 'C5:h. r:q'), { vel: 0.6 }), role: 'lead' },
      pad('strings', cs, { lo: 52, hi: 67, n: 3, vel: 0.4, gain: 0.8 }),
      part('glock', bars('r:w', 'r:h G5:e C6:e E6:q'), { vel: 0.4, pan: 0.35 }),
      part('timp', bars('r:w', 'C3:q r:h.'), { vel: 0.35 }),
      { ...part('bass', bars('C2:h. r:q', 'C2:h r:h'), { vel: 0.5 }), role: 'bass' },
    ],
  },
  // A file done: the motif whole on the flugelhorn, a cadence, a chord with its sixth and ninth, and the bleep's wink.
  complete: {
    level: 0.79,
    label: 'A file done: the motif, a cadence and a wink',
    bars: 2,
    chords: ['Dm7 G9 | C69', 'Dm7b5 G9 | C69'],
    parts: (_minor, cs) => [
      { ...part('flugel', bars('r:q C5:e G4:e A4:e D5:q.', 'C5:w'), { vel: 0.64 }), role: 'lead' },
      comp('vibes', cs, [[0, 1.6, 0.42], [2, 1.6, 0.4]], { lo: 55, hi: 72, n: 4, pan: 0.3, to: 4 }),
      comp('vibes', cs, [[0, 3.6, 0.45]], { lo: 55, hi: 74, n: 4, pan: 0.3, from: 4 }),
      pad('strings', cs, { lo: 50, hi: 67, n: 3, vel: 0.42, gain: 0.8, pan: -0.25 }),
      { ...bassLine('bass', cs, 'two', { lo: 31, hi: 50, vel: 0.6 }), role: 'bass' },
      part('bleep', bars('r:w', 'r:h C6:e G5:e A5:e D6:e'), { vel: 0.45, pan: 0.45, gain: 0.7 }),
    ],
  },
  // Compromised: the garrison's motif on a low clarinet, stopping on the fifth: not home.
  lost: {
    level: 1.15,
    label: 'Compromised: the garrison’s motif, and no way home',
    bars: 2,
    chords: ['Cm | Ab G', 'Cm | Ab G'],
    parts: () => [
      { ...part('clarinet', bars('C5:h G4:q. F4:e', 'Ab4:h G4:h'), { vel: 0.55 }), role: 'lead' },
      part('vibes', bars('[Eb4,G4,C5]:h. r:q', '[C4,Eb4,Ab4]:h [B3,D4,G4]:h'), { vel: 0.38, pan: 0.3 }),
      { ...part('bass', bars('C3:h r:h', 'Ab2:h G2:h'), { vel: 0.55 }), role: 'bass' },
    ],
  },
};

export const STING_NAMES = Object.keys(STING_C) as StingName[];

/** A sting in the key of a cue (`key`: the file or the title), at that cue's tempo held between 88 and 116. */
export function sting(name: StingName, keyOf: string): Cue {
  const base = CUES[keyOf] ?? CUES.title!;
  const s = STING_C[name];
  const t = (() => {
    const x = ((base.tonic % 12) + 12) % 12;
    return x > 6 ? x - 12 : x;
  })();
  const minor = base.minor && (name === 'objective' || name === 'deliver');
  const cs = chordLine(minor ? s.chords[1] : s.chords[0]);
  const parts = s.parts(minor, cs).map((p) => (p.inst === 'tap' || p.inst === 'brush' ? p : transpose(p, t)));
  return { name: `sting:${name}:${keyOf}`, label: s.label, key: base.key, tonic: base.tonic, minor, tempo: Math.max(88, Math.min(116, base.tempo)), beatsPerBar: 4, bars: s.bars, chords: cs.map((c) => ({ ...c, root: (c.root + t + 12) % 12, bass: (c.bass + t + 12) % 12 })), parts, form: s.label, level: s.level };
}
