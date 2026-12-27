/**
 * The score of 1967 (agent score67): the music the light orchestra's score (cues.ts) had not got to, for the beat
 * group, the organs, the brass and the garrison's strings of that summer (band67.ts). Every note is written here, for
 * this game. It is written from the manner of the year (the riff on a muted bass, the guitar through its spring, a
 * harpsichord where no harpsichord should be, a stick across the rim) and from no piece of it; and out of the two
 * motifs the whole score is made of (cues.ts MOTIFS), which are ours.
 *
 * - `turn_*`: twenty seconds or so at a file's turn, once, and then the harbour again;
 * - `place_*`: a place of free flight, the first time the gull comes to it and seldom after; `evening` makes the hour;
 * - `m9out`: File 9's way out, the one long chase;
 * - `radio_*`: what is on the wireless; `title2`, `credits`, and the two end sheets that had no ending of their own.
 */
import { arp, bars, bassLine, brushes, comp, pad, part, type Cue, type Part } from './arrange';
import { bassRiffs, drums, hands } from './groove';
import type { InstName } from './instruments';
import { TITLE_A, TITLE_A2, TITLE_B, m7A, m9B, make, rests, type Made } from './tunes';

type Chords = Cue['chords'];
type PartOpts = NonNullable<Parameters<typeof part>[2]>;

/** The tune: the part the checks hold to the lead's rules. */
const lead = (inst: InstName, lines: string[], o: PartOpts = {}): Part => ({ ...part(inst, bars(...lines), { vel: 0.62, pan: 0.04, ...o }), role: 'lead' });
const up = (lines: string[], by = 1) => lines.map((l) => l.replace(/([A-G][#b]?)(\d)/g, (_, n, o) => `${n}${Number(o) + by}`));

interface Range {
  seed: number;
  from?: number;
  to?: number;
}
const beats = (r: Range) => ({ from: r.from === undefined ? undefined : r.from * 4, to: r.to === undefined ? undefined : r.to * 4 });

/** The rhythm sections: who plays, and how, for a kind of piece. */
const SECTION = {
  /** A beat group: plectrum bass, the chop, the transistor organ holding the chord. */
  beat: (cs: Chords, r: Range, bars: number): Part[] => [
    ...drums('beat', r.from ?? 0, r.to ?? bars, { seed: r.seed, crash: true }),
    bassRiffs('beat', cs, r),
    hands('chop', 'egtr', cs, { ...r, lo: 52, hi: 69, pan: 0.42, gain: 0.7 }),
    hands('held', 'combo', cs, { ...r, lo: 55, hi: 72, pan: -0.45, gain: 0.55 }),
  ],
  /** Somebody is being followed. */
  spy: (cs: Chords, r: Range, bars: number): Part[] => [
    ...drums('spy', r.from ?? 0, r.to ?? bars, { seed: r.seed }),
    bassRiffs('spy', cs, r),
    hands('off', 'vibes', cs, { ...r, lo: 55, hi: 72, pan: 0.4, gain: 0.8 }),
  ],
  /** Coffee, somewhere warmer. */
  bossa: (cs: Chords, r: Range, bars: number): Part[] => [
    ...drums('bossa', r.from ?? 0, r.to ?? bars, { seed: r.seed }),
    bassRiffs('bossa', cs, r),
    comp('guitar', cs, [[0, 0.7, 0.42], [1.5, 0.45, 0.4], [2.5, 0.9, 0.42]], { ...beats(r), lo: 50, hi: 67, n: 3, pan: 0.38 }),
    hands('off', 'epiano', cs, { ...r, lo: 55, hi: 72, pan: -0.38, gain: 0.7 }),
  ],
  /** The organ trio in the hotel basement. */
  soul: (cs: Chords, r: Range, bars: number): Part[] => [
    ...drums('shake', r.from ?? 0, r.to ?? bars, { seed: r.seed, crash: true }),
    bassRiffs('soul', cs, r),
    hands('chop', 'egtr', cs, { ...r, lo: 55, hi: 72, pan: 0.42, gain: 0.7 }),
  ],
  /** Smoke. */
  noir: (cs: Chords, r: Range, bars: number): Part[] => [
    ...brushes(r.from ?? 0, r.to ?? bars, { sweep: 0.3, tap: 0.28, pan: -0.3 }),
    { ...bassLine('bass', cs, 'walk', { ...beats(r), lo: 31, hi: 50, vel: 0.58, pan: -0.08 }), role: 'bass' as const },
    hands('off', 'vibes', cs, { ...r, lo: 55, hi: 72, n: 4, pan: 0.4, gain: 0.85 }),
  ],
  /** Wheels. */
  train: (cs: Chords, r: Range, bars: number): Part[] => [
    ...drums('train', r.from ?? 0, r.to ?? bars, { seed: r.seed }),
    { ...bassLine('ebass', cs, 'two', { ...beats(r), lo: 31, hi: 50, vel: 0.68, pan: -0.08 }), role: 'bass' as const },
    hands('chop', 'egtr', cs, { ...r, lo: 52, hi: 69, pan: 0.42, gain: 0.7 }),
  ],
  /** No drummer: he has been left at home. */
  open: (cs: Chords, r: Range): Part[] => [
    arp('guitar', cs, [0, 2, 1, 3, 2, 1, 3, 2], { ...beats(r), lo: 48, hi: 67, n: 4, step: 0.5, ring: 1.3, vel: 0.44, pan: 0.36 }),
    { ...bassLine('bass', cs, 'two', { ...beats(r), lo: 31, hi: 50, vel: 0.52 }), role: 'bass' as const },
    pad('strings', cs, { ...beats(r), lo: 50, hi: 67, n: 3, vel: 0.36, pan: -0.3, gain: 0.75 }),
  ],
};
type SectionName = keyof typeof SECTION;

type Short = Omit<Made, 'parts' | 'chords' | 'form' | 'bars'> & { chords: string[]; tune: Part | Part[]; section: SectionName; seed: number; form: string; more?: (cs: Chords) => Part[] };
const short = (s: Short): Cue => make({ ...s, bars: s.chords.length, chords: bars(...s.chords), parts: (cs) => [...(Array.isArray(s.tune) ? s.tune : [s.tune]), ...SECTION[s.section](cs, { seed: s.seed }, s.chords.length), ...(s.more?.(cs) ?? [])] });

// ------------------------------------------------------------------ the files' turns

const TURNS: Cue[] = [
  short({
    name: 'turn_m1', label: 'File 1, the turn: with the lunch away', key: 'F major', tempo: 112, section: 'bossa', seed: 11, level: 0.8,
    form: 'eight bars: a flute over the stick across the rim',
    chords: ['F6', 'Gm7', 'C7', 'Fmaj7', 'Dm7', 'Gm7', 'Bbm6', 'F69'],
    tune: lead('flute', ['C5:q. A4:e D5:h', 'r:e Bb4:e D5:e F5:e D5:h', 'E5:q. D5:e C5:e Bb4:e G4:q', 'A4:q C5:h.', 'F5:q. E5:e D5:e A4:e C5:q', 'Bb4:e D5:e F5:e A5:e G5:h', 'F5:q Db5:q G5:h', 'A5:h. r:q']),
  }),
  short({
    name: 'turn_m3', label: 'File 3, the turn: low water', key: 'D minor', tempo: 84, section: 'noir', seed: 13, level: 0.8,
    form: 'eight bars: a trumpet with a cup in it, brushes, and nobody about',
    chords: ['Dm', 'Dm', 'Gm6', 'A7', 'Bbmaj7', 'Gm7', 'Em7b5 A7', 'Dm'],
    tune: lead('mutetpt', ['A4:q. D5:e F5:h', 'r:e E5:e D5:e A4:e D5:h', 'E5:q. D5:e Bb4:h', 'C#5:e E5:e G5:e E5:e C#5:h', 'D5:q. F5:e A5:h', 'G5:e F5:e D5:e Bb4:e D5:h', 'E5:q Bb4:q C#5:q E5:q', 'D5:h r:h']),
  }),
  short({
    name: 'turn_m4', label: 'File 4, the turn: inside the hull', key: 'C minor', tempo: 92, section: 'spy', seed: 14, level: 0.90,
    form: 'eight bars: a harpsichord where no harpsichord should be',
    chords: ['Cm', 'Cm', 'Fm', 'G7', 'Ab', 'Fm', 'Dm7b5 G7', 'Cm'],
    tune: lead('harpsi', ['C5:e Eb5:e G5:e Eb5:e D5:q C5:q', 'r:q Eb5:e D5:e C5:e G4:e C5:q', 'Ab4:e C5:e F5:e C5:e Ab5:q F5:q', 'D5:e F5:e G5:e F5:e D5:q B4:q', 'C5:e Eb5:e Ab5:e Eb5:e C5:q Eb5:q', 'F5:q. Ab5:e C5:h', 'D5:q F5:q B4:q D5:q', 'C5:h r:h'], { gain: 1.1 }),
    more: (cs) => [pad('strings', cs, { lo: 48, hi: 64, n: 3, vel: 0.34, pan: -0.3, gain: 0.7, from: 16 })],
  }),
  short({
    name: 'turn_m5', label: 'File 5, the turn: the exchange', key: 'Eb major', tempo: 96, section: 'bossa', seed: 15, level: 0.8,
    form: 'eight bars: an electric piano, and the mist going up the hill',
    chords: ['Eb', 'Cm7', 'Abmaj7', 'Bb7', 'Gm7', 'Cm7', 'Fm7 Bb7', 'Eb6'],
    tune: lead('flugel', ['Bb4:q. Eb5:e G5:h', 'r:e F5:e Eb5:e C5:e Eb5:h', 'C5:q. Eb5:e Ab5:q G5:q', 'F5:q D5:q Bb4:h', 'D5:q. F5:e Bb5:h', 'G5:e F5:e Eb5:e C5:e G4:q C5:q', 'Ab4:q C5:q D5:q F5:q', 'Eb5:h r:h']),
  }),
  short({
    name: 'turn_m6', label: 'File 6, the turn: the warrant away', key: 'D minor', tempo: 120, section: 'beat', seed: 16, level: 0.7,
    form: 'eight bars: the guitar with its spring, and the brass getting under it',
    chords: ['Dm', 'F', 'C', 'Gm', 'Bb', 'F/A', 'Gm A7', 'Dm'],
    tune: lead('twang', ['D5:q. A4:e D5:e E5:e F5:q', 'C5:q. A4:e F5:h', 'E5:q. D5:e C5:e G4:e E5:q', 'D5:q Bb4:q G4:h', 'F5:q. D5:e Bb4:e D5:e F5:q', 'A5:q. G5:e F5:e C5:e A4:q', 'Bb4:q D5:q C#5:q E5:q', 'D5:h r:h'], { gain: 0.95 }),
    more: (cs) => [hands('brass', 'trombone', cs, { lo: 46, hi: 62, n: 3, seed: 5, pan: 0.2, gain: 0.8 })],
  }),
  short({
    name: 'turn_m7', label: 'File 7, the turn: under way', key: 'Ab major', tempo: 126, section: 'soul', seed: 17, level: 0.76,
    form: 'eight bars: the transistor organ, and no lifebelt',
    chords: ['Ab', 'Ab7', 'Db', 'Db', 'Ab', 'Eb7', 'Db Eb7', 'Ab'],
    tune: lead('combo', ['Ab4:e C5:e Eb5:e C5:e Eb5:q Ab5:q', 'Gb5:q. Eb5:e C5:h', 'Db5:e F5:e Ab5:e F5:e Ab5:q F5:q', 'Db5:q. Eb5:e F5:h', 'Eb5:e C5:e Ab4:e C5:e Eb5:h', 'Db5:q. Bb4:e G4:h', 'F5:q Db5:q Eb5:q G5:q', 'Ab5:h r:h'], { gain: 1.2 }),
  }),
  short({
    name: 'turn_m8', label: 'File 8, the turn: a drawer that opens', key: 'G minor', tempo: 96, section: 'open', seed: 18, level: 0.85,
    form: 'eight bars: a flute going down the archive’s steps in the bass’s company',
    chords: ['Gm', 'D7/F#', 'Gm/F', 'C7/E', 'Eb', 'Cm', 'D7', 'Gm'],
    tune: lead('flute', ['D5:q. Bb4:e G4:h', 'F#4:e A4:e D5:e A4:e C5:h', 'Bb4:q. D5:e G5:h', 'E5:q. C5:e Bb4:h', 'Eb5:e D5:e Eb5:e G5:e Bb5:h', 'G5:q. Eb5:e C5:h', 'A4:e C5:e D5:e F#5:e A5:q F#5:q', 'G5:h r:h']),
    more: (cs) => [arp('harpsi', cs, [2, 3, 1, 2, 0, 1, 2, 1], { lo: 55, hi: 74, n: 4, step: 0.5, ring: 0.8, vel: 0.4, pan: -0.36, gain: 0.7 })],
  }),
  short({
    name: 'turn_m9', label: 'File 9, the turn: aboard', key: 'E minor', tempo: 104, section: 'spy', seed: 19, level: 0.88,
    form: 'eight bars: the garrison’s motif on a cimbalom, and somebody listening to it',
    chords: ['Em', 'Em/D', 'C', 'B7', 'Am', 'Em/G', 'F#m7b5 B7', 'Em'],
    tune: lead('cimbalom', ['E5:h B5:q. A5:e', 'G5:q E5:q B4:h', 'C5:q. D5:e E5:h', 'F#5:q D#5:q B4:h', 'C5:e E5:e A5:e E5:e C5:h', 'B4:e E5:e G5:e E5:e B4:h', 'A4:q C5:q D#5:q F#5:q', 'E5:h r:h']),
    more: (cs) => [pad('trombone', cs, { lo: 43, hi: 59, n: 2, vel: 0.36, pan: 0.2, gain: 0.7, from: 16 })],
  }),
];

// ------------------------------------------------------------------ File 9: the way out

const CHASE = {
  theme: ['E5:e B4:e C5:e F#5:q. E5:q', 'r:e G5:e F#5:e E5:e B4:h', 'D5:e B4:e C5:e E5:q. D5:q', 'r:e F#5:e E5:e D5:e G4:h', 'C5:e G4:e A4:e D5:q. C5:q', 'r:e E5:e D5:e C5:e E5:h', 'D#5:q. F#5:e A5:q F#5:q', 'B4:h. r:q'],
  home: ['F#5:e A5:e F#5:e D#5:e B4:q D#5:q', 'E5:h. r:q'],
  climb: ['C5:q A4:q E5:h', 'D#5:q B4:q F#5:h', 'E5:q C5:q G5:h', 'E5:q C#5:q G5:h', 'F#5:q D5:q A5:h', 'A5:q F#5:q C5:h', 'B5:h. G5:q', 'F#5:q D#5:q B4:h'],
};

/** The way out: the whole harbour looking for one gull, and the one tune in the game that runs. */
const m9out = make({
  name: 'm9out', label: 'File 9: outward bound', key: 'E minor', tempo: 144, bars: 64, level: 0.62,
  form: 'intro 4 (bongos, a bass), the chase 8 (guitar), 8 (organ and brass), File 9’s own tune 8 (trumpet), 4 (the garrison’s motif, cimbalom), the climb 8 (organ), the chase 8 (fuzz), File 9’s tune 8 (everybody), and 8 to get clear',
  chords: bars('Em', 'Em', 'Em', 'Em', 'Em', 'Em', 'G', 'G', 'C', 'C', 'B7', 'B7', 'Em', 'Em', 'G', 'G', 'C', 'C', 'B7', 'Em', 'Am', 'Em', 'F', 'B7', 'C', 'Am', 'G B7', 'Em', 'Em', 'C', 'Am', 'B7', 'Am', 'B7', 'C', 'A7', 'D', 'D#dim7', 'Em', 'B7', 'Em', 'Em', 'G', 'G', 'C', 'C', 'B7', 'Em', 'Am', 'Em', 'F', 'B7', 'C', 'Am', 'G B7', 'Em', 'Em', 'C', 'Am', 'B7', 'Em', 'C', 'B7', 'Em'),
  parts: (cs) => [
    lead('twang', [...rests(4), ...CHASE.theme, ...rests(52)], { vel: 0.7 }),
    lead('tone', [...rests(12), ...CHASE.theme.slice(0, 6), ...CHASE.home, ...rests(12), ...CHASE.climb, ...rests(24)], { vel: 0.68, pan: -0.3, gain: 1.25 }),
    lead('trumpet', [...rests(20), ...m9B, ...rests(20), ...m9B, ...rests(8)], { vel: 0.66, pan: 0.12 }),
    lead('cimbalom', [...rests(28), 'E4:h B4:q. A4:e', 'C5:h G4:h', 'A4:h E5:q. D5:e', 'F#5:h D#5:h', ...rests(32)], { vel: 0.72, pan: 0.35, gain: 1.1 }),
    lead('fuzz', [...rests(40), ...CHASE.theme.slice(0, 6), ...CHASE.home, ...rests(16)], { vel: 0.62, pan: 0.25 }),
    lead('twang', [...rests(56), 'E5:e B4:e C5:e F#5:q. E5:q', 'G5:q. E5:e C5:h', 'A4:e C5:e E5:e C5:e A5:q E5:q', 'F#5:q D#5:q B4:h', 'E5:e B4:e C5:e F#5:q. G5:q', 'E5:q. G5:e C5:h', 'A5:q F#5:q D#5:q B4:q', 'E5:w'], { vel: 0.7 }),
    ...drums('spy', 0, 4, { seed: 90, phrase: 4, last: true }),
    ...drums('chase', 4, 28, { seed: 91, crash: true, last: true }),
    ...drums('hush', 28, 32, { seed: 92, phrase: 4, last: true }),
    ...drums('chase', 32, 63, { seed: 93, crash: true }),
    { inst: 'kick', pan: -0.12, gain: 1, evs: [{ beat: 252, midi: 60, dur: 0.2, vel: 0.85 }] },
    { inst: 'crash', pan: -0.4, gain: 1, evs: [{ beat: 252, midi: 60, dur: 2, vel: 0.8 }] },
    bassRiffs('chase', cs, { seed: 9, to: 28 }),
    bassRiffs('spy', cs, { seed: 10, from: 28, to: 32 }),
    bassRiffs('chase', cs, { seed: 11, from: 32, to: 63 }),
    { ...part('ebass', bars(...rests(63), 'E2:h. r:q'), { vel: 0.8 }), role: 'bass' as const },
    hands('chop', 'egtr', cs, { lo: 55, hi: 72, seed: 9, from: 12, to: 28, pan: 0.42, gain: 0.7 }),
    hands('chop', 'egtr', cs, { lo: 55, hi: 72, seed: 10, from: 32, to: 63, pan: 0.42, gain: 0.7 }),
    hands('brass', 'trombone', cs, { lo: 46, hi: 62, n: 3, seed: 9, from: 12, to: 28, pan: 0.2, gain: 0.8 }),
    hands('brass', 'trombone', cs, { lo: 46, hi: 62, n: 3, seed: 10, from: 32, pan: 0.2, gain: 0.8 }),
    pad('strings', cs, { lo: 55, hi: 74, n: 3, vel: 0.44, pan: -0.35, gain: 0.8, from: 80 }),
  ],
});

// ------------------------------------------------------------------ the places of free flight

const PLACES: Cue[] = [
  short({
    name: 'place_town', label: 'The old town and Bayard’s Cove', key: 'C major', tempo: 104, section: 'open', seed: 21, level: 0.85, rit: 0.15,
    form: 'A 8 (harpsichord), A′ 8 (the flute with it): baroque, as the hit parade had just discovered',
    chords: ['C', 'G/B', 'Am7', 'Em/G', 'F', 'C/E', 'Dm7', 'G7', 'C', 'G/B', 'Am7', 'Em/G', 'F', 'Fm6', 'C/G G7', 'C'],
    tune: [
      lead('harpsi', ['r:e G4:e C5:e E5:e G5:q. E5:e', 'D5:q. B4:e G4:h', 'r:e A4:e C5:e E5:e G5:q. E5:e', 'B4:q. E5:e G4:h', 'A4:e C5:e F5:e C5:e A5:q F5:q', 'G5:q. E5:e C5:h', 'F5:e E5:e D5:e C5:e A4:q D5:q', 'B4:h. r:q', ...rests(8)], { gain: 1.1 }),
      lead('flute', [...rests(8), 'r:e G4:e C5:e E5:e C5:q G5:q', 'B5:q. A5:e G5:e D5:e B4:q', 'C5:e E5:e A5:e E5:e G5:h', 'G5:e F#5:e E5:e B4:e G4:h', 'A4:q C5:q F5:q A5:q', 'Ab5:q. F5:e D5:h', 'E5:q C5:q D5:q B4:q', 'C5:w']),
    ],
    more: (cs) => [arp('harpsi', cs, [0, 1, 2, 3, 1, 2, 3, 2], { lo: 55, hi: 74, n: 4, step: 0.5, ring: 0.7, vel: 0.4, pan: -0.36, gain: 0.7, from: 32 }), ...drums('bossa', 8, 16, { seed: 21, gain: 0.7 })],
  }),
  short({
    name: 'place_kingswear', label: 'Kingswear and the station', key: 'G major', tempo: 126, section: 'train', seed: 22, level: 0.79,
    form: 'sixteen bars: the guitar with its spring, over a snare that has a train to catch',
    chords: ['G', 'G', 'C', 'G', 'Em', 'Em', 'A7', 'D7', 'G', 'G', 'C', 'Cm', 'G/D', 'D7', 'G', 'G'],
    tune: lead('twang', ['r:q B4:e D5:e G5:q. D5:e', 'B4:q D5:q B4:h', 'C5:q. E5:e G5:h', 'D5:q. B4:e G4:h', 'r:q B4:e E5:e G5:q. E5:e', 'B4:q. E5:e B4:h', 'C#5:e E5:e A5:e E5:e G5:q E5:q', 'F#5:q D5:q A4:h', 'r:q B4:e D5:e G5:q. A5:e', 'B5:q. A5:e G5:e D5:e B4:q', 'E5:q. G5:e C5:h', 'Eb5:q. G5:e C5:h', 'D5:e B4:e D5:e G5:e B4:h', 'C5:e A4:e C5:e F#5:e A4:h', 'G4:q B4:q D5:q B4:q', 'G4:h r:h']),
    more: (cs) => [hands('held', 'combo', cs, { lo: 55, hi: 72, seed: 22, from: 8, pan: -0.45, gain: 0.6 })],
  }),
  short({
    name: 'place_college', label: 'The College, which is a Kommandatura', key: 'Eb major', tempo: 100, section: 'noir', seed: 23, level: 0.85,
    form: 'sixteen bars: the garrison’s motif in a good light, on a muted trumpet, with a trombone standing to attention',
    chords: ['Eb', 'Ab', 'Bb7', 'Eb', 'Cm', 'F7', 'Bb', 'Bb7', 'Eb', 'Ab', 'Gm7', 'Cm', 'Fm7', 'Bb7', 'Eb', 'Eb'],
    tune: lead('mutetpt', ['Eb4:q Bb4:q. Ab4:e C5:q', 'C5:h Ab4:h', 'D5:q. C5:e Bb4:q F4:q', 'G4:h. r:q', 'G4:q Eb5:q. D5:e C5:q', 'A4:h C5:h', 'F5:q. Eb5:e D5:q Bb4:q', 'Ab4:h F4:h', 'Eb4:q Bb4:q. Ab4:e C5:q', 'Eb5:h C5:h', 'Bb4:q. C5:e D5:q F5:q', 'Eb5:h G4:h', 'Ab4:q C5:q Eb5:q Ab5:q', 'F5:q. D5:e Bb4:h', 'G4:q Bb4:q Eb5:q. r:e', 'Eb5:q r:h.']),
    more: (cs) => [{ ...bassLine('trombone', cs, 'two', { lo: 43, hi: 58, vel: 0.5, pan: 0.25, gain: 0.7 }) }, part('snare', bars(...Array.from({ length: 16 }, (_, i) => (i % 4 === 3 ? "r:q C4:s' C4:s' C4:e' C4:q' r:q" : i % 4 === 1 ? "r:q C4:q' r:q C4:e' C4:e'" : "r:q C4:q' r:q C4:q'"))), { vel: 0.36, pan: -0.3 })],
  }),
  short({
    name: 'place_castle', label: 'The castle at the mouth', key: 'D minor', tempo: 80, section: 'open', seed: 24, level: 0.85, rit: 0.15,
    form: 'sixteen bars: a trumpet a long way down a stone passage, harp and low brass',
    chords: ['Dm', 'C', 'Bb', 'A7', 'Dm', 'F', 'Gm', 'A7', 'Bb', 'C', 'F', 'Dm', 'Gm', 'A7sus4 A7', 'Dm', 'Dm'],
    tune: lead('mutetpt', ['A4:h D5:q E5:q', 'E5:h C5:h', 'D5:q. C5:e Bb4:h', 'C#5:h. r:q', 'F5:h E5:q D5:q', 'C5:h A4:h', 'Bb4:q. D5:e G5:h', 'E5:h C#5:h', 'D5:h F5:h', 'G5:q. F5:e E5:h', 'F5:q C5:q A4:h', 'D5:h. r:q', 'Bb4:q D5:q G5:q F5:q', 'D5:h C#5:h', 'D5:w', 'r:w']),
    more: (cs) => [pad('trombone', cs, { lo: 43, hi: 59, n: 2, vel: 0.36, pan: 0.2, gain: 0.7, from: 32 }), part('timp', bars('D3:q r:h.', ...rests(7), 'Bb2:q r:h.', ...rests(5), 'D3:q r:h.', 'r:w'), { vel: 0.34 }), part('bell', bars(...rests(15), 'D5:w'), { vel: 0.36, pan: -0.4, gain: 0.7 })],
  }),
  short({
    name: 'place_creek', label: 'Old Mill Creek and the fields', key: 'D major', tempo: 80, section: 'open', seed: 25, level: 0.85, rit: 0.15,
    form: 'sixteen bars: a flute and a guitar, in a field with nobody’s name on it',
    chords: ['D', 'D', 'G', 'D', 'Bm7', 'Em7', 'A7', 'A7', 'D', 'D', 'G', 'Gm6', 'D/A', 'A7', 'D', 'D'],
    tune: lead('flute', ['F#4:q. A4:e D5:h', 'r:e E5:e D5:e A4:e F#4:h', 'G4:q. B4:e D5:h', 'A4:h. r:q', 'B4:q. D5:e F#5:h', 'E5:e D5:e B4:e G4:e B4:h', 'C#5:q. E5:e A4:h', 'G4:h. r:q', 'F#4:q. A4:e D5:q F#5:q', 'A5:h F#5:h', 'G5:q. F#5:e D5:h', 'E5:q. D5:e Bb4:h', 'A4:q D5:q F#5:h', 'E5:h C#5:h', 'D5:w', 'r:w']),
    more: (cs) => [hands('held', 'epiano', cs, { lo: 55, hi: 72, n: 4, seed: 25, from: 4, pan: -0.36, gain: 0.7 })],
  }),
  short({
    name: 'place_range', label: 'The Range, and the cruiser in it', key: 'A minor', tempo: 104, section: 'beat', seed: 26, level: 0.72,
    form: 'sixteen bars: the guitar with its spring, out over deep water, the trombones for the cruiser',
    chords: ['Am', 'Am', 'G', 'G', 'F', 'F', 'E7', 'E7', 'Am', 'C', 'G', 'D', 'F', 'E7', 'Am', 'Am'],
    tune: lead('twang', ['A4:q. E4:e A4:e C5:e E5:q', 'r:e D5:e C5:e A4:e E5:h', 'D5:q. B4:e G4:e B4:e D5:q', 'r:e A4:e B4:e D5:e G5:h', 'F5:q. C5:e A4:e C5:e F5:q', 'A5:h F5:h', 'E5:q. D5:e B4:e D5:e E5:q', 'G#4:h. r:q', 'E5:q. C5:e A4:e C5:e E5:q', 'G5:h E5:h', 'D5:q. B4:e G5:h', 'F#5:q. D5:e A5:h', 'C5:e F5:e A5:e F5:e C5:h', 'B4:e E5:e G#5:e E5:e B4:h', 'A4:q C5:q E5:q C5:q', 'A4:h r:h']),
    more: (cs) => [part('trombone', bars(...rests(8), 'A2:h E3:q. D3:e', 'E3:h C3:h', ...rests(4), 'A2:w', 'r:w'), { vel: 0.6, pan: 0.2 }), pad('strings', cs, { lo: 52, hi: 70, n: 3, vel: 0.4, pan: -0.35, gain: 0.8, from: 32 })],
  }),
  short({
    name: 'place_yard', label: 'Sandquay and Noss: the yards', key: 'F major', tempo: 108, section: 'soul', seed: 27, level: 0.76,
    form: 'sixteen bars: the tonewheel organ on the night shift',
    chords: ['F7', 'F7', 'Bb7', 'F7', 'F7', 'Dm7', 'Gm7', 'C7', 'F7', 'F7', 'Bb7', 'Bdim7', 'F/C', 'Gm7 C7', 'F7', 'F7'],
    tune: lead('tone', ['C5:q. A4:e F4:h', 'r:e C5:e Eb5:e C5:e A4:h', 'D5:q. Bb4:e F5:q D5:q', 'C5:e A4:e F4:e A4:e C5:h', 'r:e F5:e Eb5:e C5:e F5:h', 'D5:q. C5:e A4:h', 'Bb4:e D5:e F5:e D5:e G5:h', 'E5:q C5:q G4:h', 'A4:e C5:e F5:e C5:e Eb5:h', 'C5:q. A4:e F4:h', 'D5:e F5:e Ab5:e F5:e D5:h', 'D5:q. F5:e Ab5:h', 'A5:q. F5:e C5:h', 'Bb4:q D5:q E5:q G5:q', 'F5:e Eb5:e C5:e A4:e F4:h', 'r:w'], { gain: 1.2, pan: -0.25 }),
    more: (cs) => [hands('brass', 'trombone', cs, { lo: 46, hi: 62, n: 3, seed: 27, from: 8, pan: 0.2, gain: 0.75 })],
  }),
];

/** Who plays a tune when it is late: the hand that is left when the rest have gone home. */
const LATE: Partial<Record<InstName, InstName>> = { twang: 'epiano', harpsi: 'celesta', combo: 'vibes', tone: 'vibes', flute: 'flugel', mutetpt: 'flugel', vibes: 'epiano' };
const KIT: ReadonlySet<InstName> = new Set(['kick', 'snr', 'ghost', 'xstick', 'hat', 'hato', 'hatp', 'ride', 'crash', 'tomhi', 'tomlo', 'bongohi', 'bongolo', 'jingle', 'snare']);

/** Set by measurement, so that each is as loud late as early (tools/music/measure.ts). */
const LATE_LEVEL: Record<string, number> = { place_kingswear: 1.55, place_range: 1.25, place_yard: 1.3 };

/** A place's music in the evening: a fifth slower, the drummer on brushes, the tune in softer hands. */
export function evening(c: Cue): Cue {
  const parts = c.parts
    .filter((p) => !KIT.has(p.inst) && p.inst !== 'egtr')
    .map((p) => (p.role === 'lead' ? { ...p, inst: LATE[p.inst] ?? p.inst, gain: 1 } : p));
  const brushed = c.parts.some((p) => KIT.has(p.inst)) ? brushes(1, c.bars - 1, { sweep: 0.26, tap: 0.2, pan: -0.3 }) : [];
  return { ...c, name: `${c.name}:late`, label: `${c.label}, late`, tempo: Math.round(c.tempo * 0.8), parts: [...parts, ...brushed], rit: 0.2, form: `${c.form}; late: slower, on brushes, in softer hands`, level: c.level * (LATE_LEVEL[c.name] ?? 1) };
}

// ------------------------------------------------------------------ the title's other face, and the credits

const TITLE_C = ['G5:q. F5:e Eb5:h', 'A5:q. G5:e F5:h', 'D5:e F5:e A5:h.', 'G5:h D5:h', 'Eb5:q. D5:e C5:e G4:e C5:e Eb5:e', 'A4:e C5:e Eb5:e C5:e F5:h', 'D5:q. C5:e Bb4:h', 'r:w'];
const C_CHORDS = ['Eb6', 'F', 'Dm7', 'Gm7', 'Cm7', 'F7', 'Bb', 'Bb7'];
const A_CHORDS = ['Bb6', 'Gm7', 'F6/C', 'F7', 'Bb6', 'Eb', 'Cm7 F7', 'Bb'];
const A2_CHORDS = ['Bb6', 'Gm7', 'F6/C', 'F7', 'Bb7', 'Eb', 'Cm7 F7', 'Bb'];
const B_CHORDS = ['Gm', 'Gm/F', 'Eb6', 'Cm7', 'Am7b5', 'D7', 'Gm7 C7', 'F7'];

const title2 = make({
  name: 'title2', label: 'Title: the theme, after File 4', key: 'Bb major', tempo: 122, bars: 36, level: 0.73, rit: 0.2,
  form: 'the theme gone electric: intro 2, A 8 (transistor organ), A′ 8 (the guitar with its spring), a new strain 8 (trumpet), A″ 8 (all of them), tag 2 (the bleep still has the last word)',
  chords: bars('Bb6', 'Cm7 F7', ...A_CHORDS, ...A2_CHORDS, ...C_CHORDS, ...A_CHORDS, 'Ebm6', 'Bb69'),
  parts: (cs) => [
    lead('combo', [...rests(2), ...TITLE_A, ...rests(26)], { gain: 1.25, pan: -0.1 }),
    lead('twang', [...rests(10), ...TITLE_A2, ...rests(18)]),
    lead('trumpet', [...rests(18), ...TITLE_C, ...rests(10)], { vel: 0.58 }),
    lead('twang', [...rests(26), ...TITLE_A, ...rests(2)]),
    part('combo', bars(...rests(26), ...up(TITLE_A), ...rests(2)), { gain: 0.6, pan: -0.4, vel: 0.55 }),
    ...drums('beat', 0, 18, { seed: 31, crash: true, last: true }),
    ...drums('shake', 18, 34, { seed: 32, crash: true, last: true }),
    bassRiffs('beat', cs, { seed: 31, to: 34 }),
    { ...part('ebass', bars(...rests(34), 'Eb2:h. r:q', 'Bb1:w'), { vel: 0.7 }), role: 'bass' as const },
    hands('chop', 'egtr', cs, { lo: 53, hi: 70, seed: 31, to: 34, pan: 0.42, gain: 0.7 }),
    hands('held', 'epiano', cs, { lo: 55, hi: 72, n: 4, seed: 32, from: 10, to: 36, pan: 0.2, gain: 0.7 }),
    hands('brass', 'trombone', cs, { lo: 46, hi: 62, n: 3, seed: 33, from: 26, to: 34, pan: 0.2, gain: 0.75 }),
    part('bleep', bars(...rests(34), 'r:h Bb5:e F5:e G5:e C6:e', 'Bb5:q r:q r:h'), { pan: 0.45, vel: 0.5, gain: 0.7 }),
  ],
});

/** The hornpipe of File 7 in B-flat. */
const HORNPIPE = m7A.map((l) => l.replace(/([A-G][#b]?)(\d)/g, (_, n: string, o: string) => ({ Ab: 'Bb', C: 'D', Eb: 'F', Bb: 'C', F: 'G', Db: 'Eb', G: 'A' })[n]! + (n === 'Bb' ? Number(o) + 1 : o)));

const credits = make({
  name: 'credits', label: 'The credits: everybody', key: 'Bb major', tempo: 116, bars: 72, level: 0.69, rit: 0.25, ritBars: 3,
  form: 'drums 2 and riff 2, the theme 8 (guitar), 8 (organ), the strain of the second title 8 (trumpet), File 7’s hornpipe 8 (clarinet and combo), the garrison 8 (its motif, bayan and cimbalom), the middle 8 (flugelhorn and strings), the strain 8 (vibraphone, the band down), the theme 8 (everybody), a tag of 4 and the bleep',
  chords: bars('Bb', 'Bb', 'Bb7', 'F7', ...A_CHORDS, ...A2_CHORDS, ...C_CHORDS, 'Bb6', 'Bb', 'Eb6', 'F7', 'Bb', 'Gm', 'Cm7 F7', 'Bb', 'Bbm', 'Ebm', 'F7', 'Bbm', 'Gb', 'Ebm', 'F7', 'F7', ...B_CHORDS, ...C_CHORDS, ...A_CHORDS, 'Eb', 'Ebm6', 'Bb69', 'Bb69'),
  parts: (cs) => [
    lead('twang', [...rests(4), ...TITLE_A, ...rests(60)], { vel: 0.66 }),
    lead('tone', [...rests(12), ...TITLE_A2, ...rests(52)], { gain: 1.25, pan: -0.3 }),
    lead('trumpet', [...rests(20), ...TITLE_C, ...rests(32), ...TITLE_A, ...rests(4)], { vel: 0.6 }),
    lead('clarinet', [...rests(28), ...HORNPIPE, ...rests(36)], { pan: -0.15 }),
    part('combo', bars(...rests(28), ...HORNPIPE, ...rests(36)), { gain: 0.8, pan: 0.35, vel: 0.5, late: 0.018 }),
    lead('bayan', [...rests(36), 'Bb4:h F5:q. Eb5:e', 'Gb5:h Bb4:h', 'A4:q C5:q F5:q Eb5:q', 'Db5:h. r:q', 'Bb4:h Gb5:q. F5:e', 'Eb5:h Bb4:h', 'C5:q A4:q F4:q A4:q', 'C5:h. r:q', ...rests(28)], { gain: 1.9, pan: -0.3, vel: 0.7 }),
    arp('cimbalom', cs, [0, 1, 2, 3, 2, 1, 2, 3], { lo: 58, hi: 77, n: 4, step: 0.5, ring: 0.7, vel: 0.5, pan: 0.4, from: 144, to: 176 }),
    lead('flugel', [...rests(44), ...TITLE_B, ...rests(20)]),
    lead('vibes', [...rests(52), ...TITLE_C, ...rests(12)], { pan: 0.25 }),
    part('twang', bars(...rests(60), ...TITLE_A, ...rests(4)), { vel: 0.5, pan: 0.35, gain: 0.7 }),
    ...drums('beat', 0, 28, { seed: 41, crash: true, last: true }),
    ...drums('shake', 28, 36, { seed: 42, crash: true, last: true }),
    ...drums('spy', 36, 44, { seed: 43, last: true }),
    ...drums('beat', 44, 52, { seed: 44, crash: true, last: true }),
    ...drums('bossa', 52, 60, { seed: 45, last: true }),
    ...drums('shake', 60, 69, { seed: 46, crash: true, last: true }),
    bassRiffs('beat', cs, { seed: 41, from: 2, to: 36 }),
    bassRiffs('spy', cs, { seed: 42, from: 36, to: 44 }),
    bassRiffs('beat', cs, { seed: 43, from: 44, to: 52 }),
    bassRiffs('bossa', cs, { seed: 44, from: 52, to: 60 }),
    bassRiffs('beat', cs, { seed: 45, from: 60, to: 70 }),
    { ...part('ebass', bars(...rests(70), 'Bb1:w', 'r:w'), { vel: 0.7 }), role: 'bass' as const },
    hands('chop', 'egtr', cs, { lo: 53, hi: 70, seed: 41, from: 2, to: 52, pan: 0.42, gain: 0.65 }),
    hands('off', 'epiano', cs, { lo: 55, hi: 72, n: 4, seed: 42, from: 12, to: 70, pan: 0.2, gain: 0.65 }),
    hands('held', 'epiano', cs, { lo: 55, hi: 74, n: 4, seed: 43, from: 70, pan: 0.2, gain: 0.8 }),
    hands('brass', 'trombone', cs, { lo: 46, hi: 62, n: 3, seed: 44, from: 20, to: 36, pan: 0.2, gain: 0.7 }),
    hands('brass', 'trombone', cs, { lo: 46, hi: 62, n: 3, seed: 45, from: 60, to: 70, pan: 0.2, gain: 0.75 }),
    pad('strings', cs, { lo: 52, hi: 70, n: 3, vel: 0.44, pan: -0.35, gain: 0.9, from: 176, to: 284 }),
    part('bleep', bars(...rests(70), 'r:h Bb5:e F5:e G5:e C6:e', 'Bb5:q r:h.'), { pan: 0.45, vel: 0.5, gain: 0.7 }),
  ],
});

// ------------------------------------------------------------------ two end sheets

const results9 = make({
  name: 'results_m9', label: 'The review: File 9, brought home', key: 'E major', tempo: 96, bars: 8, level: 0.8, rit: 0.35,
  form: 'four bars of the chase, got its breath back, and four in the major; once, and stop',
  chords: bars('Em', 'D', 'C', 'B7', 'E6', 'A6', 'F#m7 B7', 'E69'),
  parts: (cs) => [
    lead('trumpet', ['E4:q B4:q. A4:e G4:q', 'F#4:q A4:q D5:h', 'E5:q. D5:e C5:h', 'B4:h. D#5:q', 'E5:e B4:e C#5:e F#5:q. E5:q', 'C#5:h E5:h', 'A4:q C#5:q D#5:q F#5:q', 'E5:w'], { vel: 0.56 }),
    ...drums('beat', 0, 7, { seed: 51, phrase: 4 }),
    bassRiffs('bossa', cs, { seed: 51, to: 7 }),
    { ...part('ebass', bars(...rests(7), 'E2:w'), { vel: 0.66 }), role: 'bass' as const },
    hands('held', 'tone', cs, { lo: 52, hi: 69, seed: 51, pan: -0.3, gain: 0.7 }),
    hands('off', 'epiano', cs, { lo: 55, hi: 72, n: 4, seed: 52, to: 7, pan: 0.3, gain: 0.7 }),
    pad('strings', cs, { lo: 53, hi: 70, n: 3, vel: 0.42, pan: -0.35, gain: 0.85, from: 16 }),
  ],
});

const carried = short({
  name: 'results_carried', label: 'The review: carried off by the 07.05', key: 'C major', tempo: 112, section: 'train', seed: 52, level: 0.80,
  form: 'ten bars: a cheerful tune on a clarinet, which is no help, and a train that does not stop',
  chords: ['C', 'C', 'F', 'C', 'Am', 'D7', 'G7', 'G7', 'C', 'C'],
  tune: lead('clarinet', ['E4:q. G4:e C5:h', 'r:e D5:e C5:e G4:e E5:h', 'F5:q. C5:e A4:h', 'G4:h. r:q', 'C5:q. E5:e A4:h', 'F#4:q A4:q C5:h', 'B4:q. D5:e G4:h', 'G4:q B4:q F5:h', 'E5:h C5:h', 'r:w'], { pan: -0.1 }),
});

// ------------------------------------------------------------------ the wireless

const VERSE = ['E5:q. E5:e C#5:e E5:e A4:q', 'D5:q. B4:e G4:h', 'F#5:q. E5:e D5:e A4:e D5:q', 'C#5:h. r:q', 'E5:q. E5:e C#5:e E5:e A5:q', 'A5:q. F#5:e C#5:h', 'D5:e F#5:e A5:e F#5:e D5:h', 'B4:q D5:q G#4:h'];
const V_CHORDS = ['A', 'G', 'D', 'A', 'A', 'F#m', 'D', 'E7'];
const radioBeat = make({
  name: 'radio_beat', label: 'The wireless: a beat number, approved in error', key: 'A major', tempo: 138, bars: 38, level: 0.7,
  form: 'intro 4, a verse 8, a verse 8, the middle 8, a verse 8, and a chord that is held longer than was authorised',
  chords: bars('A', 'G', 'D', 'E7', ...V_CHORDS, ...V_CHORDS.slice(0, 6), 'D E7', 'A', 'D', 'D', 'A', 'A', 'B7', 'B7', 'E7', 'E7', ...V_CHORDS.slice(0, 6), 'D E7', 'A', 'A', 'A'),
  parts: (cs) => [
    lead('combo', [...rests(4), ...VERSE, ...rests(26)], { gain: 1.3 }),
    lead('twang', ['A4:e C#5:e E5:e C#5:e A4:h', 'G4:e B4:e D5:e B4:e G4:h', 'D5:e F#5:e A5:e F#5:e D5:h', 'E5:q D5:q B4:h', ...rests(8), ...VERSE.slice(0, 6), 'D5:e F#5:e A5:e F#5:e E5:q G#4:q', 'A4:h. r:q', ...rests(18)]),
    lead('combo', [...rests(20), 'F#5:h A5:h', 'F#5:q. E5:e D5:h', 'E5:h C#5:h', 'E5:q. C#5:e A4:h', 'D#5:h F#5:h', 'A5:q. F#5:e D#5:h', 'E5:q G#5:q B5:h', 'D5:h. r:q', ...rests(10)], { gain: 1.3 }),
    lead('twang', [...rests(28), ...VERSE.slice(0, 6), 'D5:e F#5:e A5:e F#5:e E5:q G#4:q', 'A4:h. r:q', 'C#5:w', 'r:w']),
    ...drums('shake', 0, 36, { seed: 61, crash: true, last: true }),
    bassRiffs('beat', cs, { seed: 61, to: 36 }),
    { ...part('ebass', bars(...rests(36), 'A1:w', 'r:w'), { vel: 0.75 }), role: 'bass' as const },
    hands('chop', 'egtr', cs, { lo: 52, hi: 69, seed: 61, to: 36, pan: 0.42, gain: 0.9 }),
    { inst: 'crash', pan: -0.4, gain: 1, evs: [{ beat: 144, midi: 60, dur: 2, vel: 0.7 }] },
  ],
});

const POLKA = ['B4:e D5:e G5:e D5:e B4:q D5:q', 'G5:q B4:q D5:h', 'C5:e D5:e F#5:e D5:e C5:q A4:q', 'F#5:q A4:q D5:h', 'A4:e C5:e D5:e F#5:e A5:q F#5:q', 'C5:q. B4:e A4:q C5:q', 'B4:e D5:e G5:e D5:e B4:h', 'G4:h r:h'];
const POLKA2 = ['B4:e C5:e D5:e E5:e D5:q B4:q', 'G5:q. F#5:e D5:h', 'E5:e G5:e C5:e E5:e G5:q E5:q', 'C5:q E5:q G4:h', 'F#4:e A4:e D5:e A4:e C5:q A4:q', 'F#5:q. E5:e D5:q C5:q', 'B4:e D5:e G5:e B5:e D5:q B4:q', 'G4:h r:h'];
const TRIO = ['G4:q. E4:e C5:q E5:q', 'F5:q. E5:e C5:h', 'D5:q. B4:e G4:q B4:q', 'C5:h. r:q', 'E5:q. C5:e A4:q C5:q', 'D5:q. F5:e A4:h', 'B4:e D5:e F5:e D5:e G5:q F5:q', 'E5:h r:h'];
const radioPolka = make({
  name: 'radio_polka', label: 'The wireless: “Tractors of the Dart Valley”, a polka', key: 'G major', tempo: 116, bars: 32, level: 0.70,
  form: 'A 8 (bayan), B 8, a trio 8 (a trumpet, which is a soloist of merit), B 8: as approved, all of it',
  chords: bars('G', 'G', 'D7', 'D7', 'D7', 'D7', 'G', 'G', 'G', 'G', 'C', 'C', 'D7', 'D7', 'G', 'G', 'C', 'F', 'G7', 'C', 'Am', 'Dm', 'G7', 'C', 'G', 'G', 'C', 'C', 'D7', 'D7', 'G', 'G'),
  parts: (cs) => [
    lead('bayan', [...POLKA, ...POLKA2, ...rests(8), ...POLKA2], { gain: 2, vel: 0.75 }),
    lead('trumpet', [...rests(16), ...TRIO, ...rests(8)], { vel: 0.56 }),
    { ...bassLine('tuba', cs, 'two', { lo: 31, hi: 50, vel: 0.66 }), role: 'bass' as const },
    comp('cimbalom', cs, [[1, 0.4, 0.55], [3, 0.4, 0.55]], { lo: 55, hi: 72, n: 3, pan: 0.35 }),
    hands('stab', 'bala', cs, { lo: 62, hi: 79, seed: 62, from: 8, pan: -0.35, gain: 0.8 }),
    ...drums('parade', 0, 32, { seed: 62, last: true }),
  ],
});

const radioLate = make({
  name: 'radio_late', label: 'The wireless: for those at sea, an organ', key: 'Eb major', tempo: 88, bars: 26, level: 0.86, rit: 0.2,
  form: 'A 8, A′ 8, B 8, and two bars going out with the tide',
  chords: bars('Ebmaj7', 'Cm7', 'Fm7', 'Bb7', 'Gm7', 'Cm7', 'Fm7 Bb7', 'Eb6', 'Ebmaj7', 'Cm7', 'Fm7', 'Bb7', 'Gm7', 'Cm7', 'Fm7 Bb7', 'Eb6', 'Abmaj7', 'Abm6', 'Eb/G', 'C7', 'Fm7', 'F7', 'Bb7sus4', 'Bb7', 'Eb6', 'Eb6'),
  parts: (cs) => [
    lead('tone', ['G4:q. Bb4:e D5:h', 'Eb5:q. D5:e C5:h', 'Ab4:q. C5:e Eb5:h', 'D5:h. r:q', 'D5:q. F5:e Bb4:h', 'C5:q. Eb5:e G4:h', 'Ab4:q C5:q D5:q F5:q', 'Eb5:h. r:q', 'G5:q. F5:e D5:h', 'Eb5:q. D5:e C5:h', 'C5:e Eb5:e Ab5:e G5:e F5:h', 'D5:h. r:q', 'Bb4:q. D5:e F5:h', 'G5:q. Eb5:e C5:h', 'F5:q Ab4:q Bb4:q D5:q', 'Eb5:h. r:q', 'C5:h Eb5:h', 'F5:q. Eb5:e B4:h', 'Bb4:h G4:h', 'Bb4:q. C5:e E5:h', 'F5:q. Eb5:e C5:h', 'A4:q. C5:e Eb5:h', 'Eb5:q. F5:e Ab5:h', 'F5:q D5:q Bb4:h', 'Eb5:w', 'r:w'], { gain: 1.3 }),
    ...SECTION.bossa(cs, { seed: 63, to: 25 }, 26),
  ],
});

/** The new cues, by name (cues.ts puts them with the rest). */
export const CUES67: Record<string, Cue> = Object.fromEntries([title2, m9out, ...TURNS, ...PLACES, ...PLACES.map(evening), results9, carried, credits, radioBeat, radioPolka, radioLate].map((c) => [c.name, c]));
export const RADIO = ['radio_beat', 'radio_polka', 'radio_late'] as const;
export const TURN_CUES = TURNS.map((c) => c.name);
export const PLACE_CUES = PLACES.map((c) => c.name);
