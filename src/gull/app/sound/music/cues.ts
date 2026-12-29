/**
 * What the bands in the scene play (written by agents maestro, the march and the bandstand's tunes, and score67, the
 * wireless's programme; the rest of their score went when the recorded one came, agent overture). Every note is
 * written here, for this game. The garrison's march is made of its motif, mock-solemn and fond: the tonic held, up to
 * the fifth, a step down and a lean on the sixth that sinks to the fifth (1 5 4 6 5); the recorded score has it too
 * (tools/score/pieces). scene.ts plays these live, bar by bar.
 */
import { bars, bassLine, chordLine, comp, pad, part, type Cue, type Part } from './arrange';
import { bassRiffs, drums, hands } from './groove';
import { INSTRUMENTS, type InstName } from './instruments';

const PCS: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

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
  ritBars?: number;
  level?: number;
  loop?: boolean;
  bpb?: number;
}

function make(m: Made): Cue {
  const [tonicName, mode] = m.key.split(' ');
  const cs = chordLine(m.chords, m.bpb ?? 4);
  const parts = m.parts(cs);
  const cue: Cue = { name: m.name, label: m.label, key: m.key, tonic: PCS[tonicName!]!, minor: mode === 'minor', tempo: m.tempo, beatsPerBar: m.bpb ?? 4, bars: m.bars, rit: m.rit, ritBars: m.ritBars, chords: cs, parts, form: m.form, loop: m.loop, level: m.level ?? 1 };
  const written = Math.max(...cs.map((c) => c.beat + c.dur)) / cue.beatsPerBar;
  if (Math.abs(written - m.bars) > 1e-6) throw new Error(`${m.name}: the chords are ${written} bars, not ${m.bars}`);
  return cue;
}

const rests = (n: number) => Array.from({ length: n }, () => 'r:w');

// ------------------------------------------------------------------ the garrison's bands

const MARCH = ['G4:q D5:q. C5:e E5:q', 'D5:h. r:q', 'E5:q. D5:e C5:q G4:q', 'A4:h F#4:q r:q', 'B4:q. C5:e D5:q G5:q', 'G5:q. F#5:e E5:q B4:q', 'C5:q E5:q D5:q F#5:q', 'G5:h G4:h', 'G4:q D5:q. C5:e E5:q', 'D5:h. r:q', 'E5:q. F#5:e G5:q E5:q', 'C#5:h A4:q r:q', 'D5:q B4:q G4:q B4:q', 'C5:q E5:q G5:h', 'F#5:q. E5:e D5:q C5:q', "B4:q G4:q r:h"];
const MARCH_TRIO = ['E4:h G4:q. A4:e', 'B4:h. G4:q', 'F5:q. D5:e B4:h', 'C5:h. r:q', 'E5:h G4:q. C5:e', 'A4:q. C5:e F#4:h', 'G4:q B4:q D5:q F5:q', 'E5:h C5:h', 'G4:h C5:q. E5:e', 'A4:h. C5:q', 'F5:q. E5:e C5:h', 'G4:h. r:q', 'A4:q C5:q E5:h', 'D5:q F5:q B4:q D5:q', 'C5:h E5:h', 'C5:h r:h'];
const MARCH_CHORDS = ['G', 'D', 'C', 'D7', 'G', 'Em', 'Am7 D7', 'G', 'G', 'D', 'C', 'A7', 'G/D', 'C', 'D7', 'G'];

/** The march, and what is different the second time it comes round: a piccolo over the tune, and the drums' own notions. */
const marchParts = (cs: ReturnType<typeof chordLine>, round: number): Part[] => [
  { ...part('cornet', bars(...MARCH, ...MARCH_TRIO, ...MARCH), { pan: -0.1, vel: 0.72 }), role: 'lead' },
  ...(round ? [part('flute', bars('r:q B5:e D6:e G5:q r:q', 'r:w', 'r:q C6:e E6:e G5:q r:q', 'r:q F#5:e A5:e D6:h', ...rests(4), 'r:q D6:e B5:e G5:q r:q', 'r:w', 'r:q E6:e C6:e G5:q r:q', 'r:q E5:e G5:e C#6:h', ...rests(20), 'r:q B5:e D6:e G5:q r:q', 'r:w', 'r:q G5:e C6:e E6:q r:q', 'r:q A5:e F#5:e D6:h', ...rests(8)), { pan: 0.3, vel: 0.5 })] : []),
  comp('euph', cs, [[1, 0.42, 0.55], [3, 0.42, 0.55]], { lo: 52, hi: 67, n: 3, pan: 0.25 }),
  part('trombone', bars(...rests(16), 'C3:h E3:q. F3:e', 'G3:h. r:q', 'B3:q. G3:e F3:h', 'E3:h. r:q', ...rests(4), 'C3:h E3:q. C3:e', 'F3:h. r:q', 'A3:q. G3:e F3:h', 'E3:h. r:q', ...rests(20)), { pan: 0.2, vel: 0.55, gain: 0.8 }),
  { ...bassLine('tuba', cs, 'two', { lo: 31, hi: 50, vel: 0.68 }), role: 'bass' },
  // One run of the drums over both times round, cut in two, so that he does not play a bar of the first in the second.
  ...drums('parade', 0, 96, { seed: 2, last: true }).map((p) => ({ ...p, evs: p.evs.filter((e) => Math.floor(e.beat / 192) === round).map((e) => ({ ...e, beat: e.beat - 192 * round })) })),
];

const m2 = make({
  name: 'm2',
  label: 'File 2: the garrison’s band on parade',
  key: 'G major',
  tempo: 112,
  level: 0.72,
  bars: 48,
  loop: true,
  form: 'a march of 16 bars (the garrison’s motif in the major, on cornets), a trio of 16 in C, and the march again; round and round while the band stands in the scene, with a piccolo over it every other time',
  chords: bars(...MARCH_CHORDS, 'C', 'G7', 'G7', 'C', 'C', 'D7', 'G7', 'C', 'C', 'F', 'F', 'C', 'Am', 'Dm G7', 'C', 'C', ...MARCH_CHORDS),
  parts: (cs) => marchParts(cs, 0),
});
m2.again = [marchParts(m2.chords, 1)];

/** The folk ensemble's performance (O-43): the tune eight bars, played FOLK.rounds.length times, each at its tempo. */
export const FOLK = { rounds: [88, 108, 132, 160], tune: 8 } as const;
/** Three tunes on the one set of chords, a performance each, so that it is four minutes before one comes round. */
const FOLK_TUNES = [
  ['D5:e D5:e F5:e E5:e D5:e C#5:e D5:e A4:e', 'A4:e Bb4:e A4:e G4:e A4:q D5:q', 'G5:e G5:e F5:e E5:e D5:q Bb4:q', 'D5:e C#5:e D5:e E5:e A4:h', 'E5:e E5:e G5:e F5:e E5:e D5:e C#5:e E5:e', 'A5:q. G5:e E5:e F5:e E5:q', 'D5:e F5:e A5:e F5:e D5:e C#5:e D5:e E5:e', 'D5:h. r:q'],
  ['A4:e D5:e D5:e D5:e F5:q D5:q', 'A5:e F5:e D5:e F5:e A5:h', 'Bb5:e A5:e G5:e F5:e G5:q D5:q', 'F5:e E5:e D5:e E5:e F5:h', 'E5:e F5:e G5:e E5:e C#5:q E5:q', 'A4:e C#5:e E5:e G5:e A5:q E5:q', 'F5:e E5:e D5:e C#5:e D5:e E5:e F5:e E5:e', 'D5:q A4:q D5:h'],
  ['D5:q F5:e D5:e A5:q F5:q', 'D5:e E5:e F5:e E5:e D5:q A4:q', 'G5:q Bb5:e G5:e D5:q G5:q', 'F5:e G5:e F5:e E5:e D5:h', 'C#5:e D5:e E5:e D5:e C#5:q A4:q', 'E5:e F5:e G5:e F5:e E5:q A5:q', 'A5:e G5:e F5:e E5:e D5:q F5:q', 'D5:e E5:e F5:e E5:e D5:h'],
];

function folkParts(cs: ReturnType<typeof chordLine>, which = 0): Part[] {
  const rounds = FOLK.rounds.length;
  const tune = part('bala', bars(...Array.from({ length: rounds }, () => FOLK_TUNES[which]!).flat(), 'r:w', 'r:w', 'r:w', 'r:w'), { vel: 0.8 });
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
    { inst: 'bala', pan: 0, gain: 0.8, evs: [[62, 65, 69, 74], [65, 69, 74, 77], [69, 74, 77, 81]][which]!.map((m, i) => ({ beat: end + i * 0.03, midi: m, dur: 1, vel: 0.85 })) },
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
    form: 'eight bars four times round, faster each time (88, 108, 132, 160), a last chord, three bars to get their breath; and then another tune: there are three',
    chords: bars(...Array.from({ length: FOLK.rounds.length }, () => ['Dm', 'Dm', 'Gm', 'Dm', 'A7', 'A7', 'Dm', 'Dm']).flat(), 'Dm', 'Dm', 'Dm', 'Dm'),
    parts: (cs) => folkParts(cs),
  });
  c.again = [folkParts(c.chords, 1), folkParts(c.chords, 2)];
  c.spbAt = (bar: number) => {
    const b = ((bar % c.bars) + c.bars) % c.bars;
    return 60 / (FOLK.rounds[Math.floor(b / FOLK.tune)] ?? FOLK.rounds[0]);
  };
  return c;
})();

// ------------------------------------------------------------------ the wireless

type PartOpts = NonNullable<Parameters<typeof part>[2]>;
/** The tune: the part the checks hold to the lead's rules. */
const lead = (inst: InstName, lines: string[], o: PartOpts = {}): Part => ({ ...part(inst, bars(...lines), { vel: 0.62, pan: 0.04, ...o }), role: 'lead' });

interface Range {
  seed: number;
  from?: number;
  to?: number;
}
const beats = (r: Range) => ({ from: r.from === undefined ? undefined : r.from * 4, to: r.to === undefined ? undefined : r.to * 4 });

/** Coffee, somewhere warmer: who plays behind the late organ. */
const bossa = (cs: Cue['chords'], r: Range, bars: number): Part[] => [
  ...drums('bossa', r.from ?? 0, r.to ?? bars, { seed: r.seed }),
  bassRiffs('bossa', cs, r),
  comp('guitar', cs, [[0, 0.7, 0.42], [1.5, 0.45, 0.4], [2.5, 0.9, 0.42]], { ...beats(r), lo: 50, hi: 67, n: 3, pan: 0.38 }),
  hands('off', 'epiano', cs, { ...r, lo: 55, hi: 72, pan: -0.38, gain: 0.7 }),
];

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
    ...bossa(cs, { seed: 63, to: 25 }, 26),
  ],
});

/** The wireless's programme, in its order. */
export const RADIO = ['radio_beat', 'radio_polka', 'radio_late'] as const;

/** Every tune the scene's bands have, by name. */
export const CUES: Record<string, Cue> = { m2, folk, radio_beat: radioBeat, radio_polka: radioPolka, radio_late: radioLate };

/** Who takes a part over when a cue is heard again (`retake`), first choice and second. */
const HANDOVER: Partial<Record<InstName, [InstName, InstName]>> = {
  twang: ['trumpet', 'combo'],
  combo: ['twang', 'trumpet'],
  tone: ['trumpet', 'epiano'],
  trumpet: ['flugel', 'twang'],
};
/** How many takes of a cue there are. */
export const TAKES = 3;

/**
 * Another take of a cue, for when it is heard again in one sitting: the same notes with the tune in another man's
 * hands, and everybody's timing and touch their own (the name is what seeds them: arrange.ts `humanise`).
 */
export function retake(c: Cue, take: number): Cue {
  const k = ((take % TAKES) + TAKES) % TAKES;
  if (!k) return c;
  const swap = (p: Part): Part => {
    const to = p.role === 'lead' ? HANDOVER[p.inst]?.[k - 1] : undefined;
    if (!to) return p;
    const [lo, hi] = INSTRUMENTS[to].range;
    return p.evs.every((e) => e.midi >= lo && e.midi <= hi) ? { ...p, inst: to } : p;
  };
  return { ...c, name: `${c.name}#${k}`, parts: c.parts.map(swap) };
}
