/**
 * The rhythm section of 1967 (agent score67): a drummer, a bass player, and the hands that comp, each working from
 * written patterns and never playing a bar the same way twice running. A pattern is a drummer's own: sixteen places in
 * a bar, a letter for how hard. What varies is chosen by a generator seeded by the cue, so a cue is the same notes
 * every time it is asked for; which take of it is heard is the player's to choose (player.ts).
 *
 * The drummer's rule is the owner's ("Avoid repetitive or obviously artificial sound loops"): every bar he plays in a
 * cue is unlike every other he has played in it, by a ghost note, an open hat, a pushed bass drum or a fill, and he
 * fills into a new phrase and not in the middle of one. `tests/gull/music67.test.ts` holds him to it.
 */
import type { Part } from './arrange';
import { voiceLead } from './arrange';
import { rng } from './dsp';
import type { InstName } from './instruments';
import { chordAt, type Chord, type Ev } from './notation';

/** Letters to a touch: a ghost, soft, middling, hard, and as hard as he goes. */
const TOUCH: Record<string, number> = { g: 0.2, s: 0.36, m: 0.52, h: 0.7, H: 0.88 };

type Hits = [InstName, number, number][];

/** 'h...m...' and so on, sixteen places to the bar, as [place, touch]. */
const places = (row: string): [number, number][] => [...row].flatMap((c, i) => (TOUCH[c] ? [[i, TOUCH[c]!] as [number, number]] : []));

interface Feel {
  /** The time: what keeps going (a row each). */
  time: [InstName, string][][];
  /** Bass drum rows to choose from. */
  kick: string[];
  /** The back beat, or what stands for it. */
  back: [InstName, string][];
  /** Places a ghost note may fall. */
  ghosts: number[];
  /** What a ghost note is played on. */
  ghost: InstName;
}

const FEELS = {
  /** Four to the bar with the back beat: the beat groups' own. */
  beat: {
    time: [[['hat', 'm.s.m.s.m.s.m.s.']], [['hat', 'm.s.m.s.m.s.m...'], ['hato', '..............s.']], [['hat', 'm.s.m...m.s.m.s.'], ['hato', '......s.........']]],
    kick: ['h.....m.h.......', 'h.......h.m.....', 'h.....m.h.....s.', 'h...m...h.m.....'],
    back: [['snr', '....h.......h...']],
    ghosts: [3, 7, 9, 11, 15],
    ghost: 'ghost',
  },
  /** Faster and busier, tambourine and all: the shake. */
  shake: {
    time: [[['hat', 'm.m.m.m.m.m.m.m.'], ['jingle', '....m.......m...']], [['ride', 'm.s.m.s.m.s.m.s.'], ['jingle', 's.s.m.s.s.s.m.s.']], [['hat', 'm.m.m.m.m.m...m.'], ['hato', '............m...'], ['jingle', '....m.......m...']]],
    kick: ['h..m..m.h.......', 'h.....m...h.....', 'h..m....h.m.....', 'h.....m.h.m.....'],
    back: [['snr', '....h.......h...']],
    ghosts: [1, 7, 9, 11, 13, 15],
    ghost: 'ghost',
  },
  /** A man being followed: the ride, the rim, bongos running underneath. */
  spy: {
    time: [
      [['ride', 'm...s...m...s...'], ['bongohi', 'm.ss..s.m.ss..s.'], ['bongolo', '....m.......m...']],
      [['ride', 'm...s...m...s.s.'], ['bongohi', 'm.s.s.ssm.s.s...'], ['bongolo', '......m.......ms']],
      [['ride', 'm...s.s.m...s...'], ['bongohi', 's.sm..s.s.sm..s.'], ['bongolo', '....m..s....m...']],
    ],
    kick: ['m.....s.m.......', 'm.........m.....', 'm.....s...m.....'],
    back: [['xstick', '....m.......m...']],
    ghosts: [3, 7, 9, 13, 15],
    ghost: 'ghost',
  },
  /** The same man, running. */
  chase: {
    time: [
      [['ride', 'm.m.m.m.m.m.m.m.'], ['bongohi', 'm.ssm.ssm.ssm.ss'], ['bongolo', '..m...m...m...m.']],
      [['ride', 'm.m.m.m.m.m.m.m.'], ['bongohi', 'mss.mss.mss.ms.s'], ['bongolo', '...m...m...m..m.']],
      [['hat', 'msmsmsmsmsmsmsms'], ['bongohi', 'm..sm..sm..sm.ss'], ['bongolo', '..m...m...m..m..']],
    ],
    kick: ['h.....m.h.m.....', 'h..m....h.....m.', 'h.....m.h..m..m.', 'h...m...h...m...'],
    back: [['snr', '....h.......h...']],
    ghosts: [1, 7, 9, 11, 15],
    ghost: 'ghost',
  },
  /** The stick across the rim: borrowed from a beach a long way from Slapton. */
  bossa: {
    time: [[['hat', 's.s.s.s.s.s.s.s.']], [['hat', 's.s.s.s.s.s.s...'], ['hatp', '..............s.']], [['hat', 's...s.s.s...s.s.'], ['hatp', '....s.......s...']]],
    kick: ['m.....sm......s.', 'm......sm......s', 'm.....s.m.....s.'],
    back: [['xstick', 'm.....m.....m...'], ['xstick', '....m.....m.....'], ['xstick', 'm.....m...m.....']],
    ghosts: [3, 9, 11, 15],
    ghost: 'ghost',
  },
  /** The foot on the hat and a finger on the bongos: a room with somebody else in it. */
  hush: {
    time: [
      [['hatp', '....m.......m...'], ['bongohi', 'm..s..s.........'], ['bongolo', '..........m.....']],
      [['hatp', '....m.......m...'], ['bongohi', '..s...m.....s...'], ['bongolo', 'm.............s.']],
      [['hatp', '....m.......m...'], ['bongohi', 's...........s.s.'], ['bongolo', '......m.........']],
      [['hatp', '....m.......m...'], ['bongohi', '......s.s.m.....'], ['bongolo', 'm...........s...']],
      [['hatp', '....m.......m...'], ['bongohi', '...s....m.......'], ['bongolo', '.s........m...s.']],
    ],
    kick: ['................'],
    back: [],
    ghosts: [1, 3, 5, 7, 9, 11, 13, 15],
    ghost: 'bongohi',
  },
  /** A train, or a boat-train at the least: the snare running and leaning on two and four. */
  train: {
    time: [[['ghost', 'mssmmssmmssmmssm'], ['hatp', '....m.......m...']], [['ghost', 'mssmmssmmssmmmmm'], ['hatp', '....m.......m...']], [['ghost', 'msmsmssmmsmsmssm'], ['hatp', '....m.......m...']]],
    kick: ['m.......m.......', 'm.......m.....s.', 'm.....s.m.......'],
    back: [['snr', '....m.......m...']],
    ghosts: [2, 6, 10, 14],
    ghost: 'xstick',
  },
  /** The garrison's side drum and its bass drum. */
  parade: {
    time: [
      [['snare', '....m.......m...'], ['bassdrum', 'm.......m.......']],
      [['snare', '....m.......m.s.'], ['bassdrum', 'm.......m.......']],
      [['snare', '....m.s.....m...'], ['bassdrum', 'm.......m.......']],
      [['snare', '....m.....s.m...'], ['bassdrum', 'm.......m.......']],
      [['snare', '....m.......m.ss'], ['bassdrum', 'm.......m.......']],
    ],
    kick: ['................'],
    back: [],
    ghosts: [1, 2, 3, 5, 7, 9, 10, 11, 13, 15],
    ghost: 'snare',
  },
} satisfies Record<string, Feel>;
export type FeelName = keyof typeof FEELS;

/** Into the next phrase: what is played instead of the bar's second half (from place 8), or its last beat. */
const FILLS: [number, [InstName, string][]][] = [
  [8, [['snr', '........m.mmm...'], ['tomhi', '............m.m.'], ['kick', '........m.......']]],
  [8, [['snr', '........h.m.....'], ['tomhi', '...........mm...'], ['tomlo', '.............mhm']]],
  [12, [['snr', '............mmhh']]],
  [8, [['tomhi', '........m.m.....'], ['tomlo', '............m.h.'], ['ghost', '.........s.s.s.s']]],
  [12, [['tomhi', '............mm..'], ['tomlo', '..............mh']]],
  [8, [['snr', '........m..m..m.'], ['kick', '..........m..m.m']]],
  [12, [['snr', '............m.H.'], ['kick', '.............m..']]],
  [8, [['ghost', '........smsmsm..'], ['snr', '..............hh']]],
];
/** For the bongos and the hat alone: a fill that is only a flurry. */
const HUSHED: [number, [InstName, string][]][] = [
  [8, [['bongohi', '........m.s.mms.'], ['bongolo', '..............mm']]],
  [12, [['bongohi', '............mss.'], ['bongolo', '...............m']]],
  [8, [['bongolo', '........m..m....'], ['bongohi', '............smsm']]],
];

/** A roll into the next strain, over the bass drum. */
const ROLLS: [number, [InstName, string][]][] = [
  [4, [['snare', '....m.m.m.ssm...'], ['bassdrum', '........m.......']]],
  [4, [['snare', '....mssmmssmh...'], ['bassdrum', '........m.......']]],
  [4, [['snare', '....m...ssssm.m.'], ['bassdrum', '........m.......']]],
  [8, [['snare', '........m.mmh.h.'], ['bassdrum', '........m.......']]],
];

/** Where each piece of the kit stands: over to the left, as a desk of three tracks left it. */
const SEAT: Partial<Record<InstName, number>> = { kick: -0.12, snr: -0.25, ghost: -0.25, xstick: -0.25, hat: -0.42, hato: -0.42, hatp: -0.42, ride: -0.1, crash: -0.4, tomhi: -0.2, tomlo: -0.05, bongohi: 0.42, bongolo: 0.34, jingle: 0.5, snare: 0.1 };

/**
 * The drummer, from bar `from` to bar `to`. He fills at the end of every `phrase` bars, and strikes the crash on the
 * bar after a fill if `crash` is on. `rung` is the trouble's (arrange.ts Part).
 */
export function drums(feel: FeelName, from: number, to: number, o: { seed: number; gain?: number; phrase?: number; crash?: boolean; rung?: number; ghosts?: number; skip?: number[]; last?: boolean }): Part[] {
  const f: Feel = FEELS[feel];
  const r = rng(o.seed * 7919 + 13);
  const out = new Map<InstName, Ev[]>();
  const seen = new Set<string>();
  const phrase = o.phrase ?? 8;
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length]!;
  const fills = feel === 'hush' ? HUSHED : feel === 'parade' ? ROLLS : FILLS;
  let lastFill = -1;
  for (let bar = from; bar < to; bar++) {
    if (o.skip?.includes(bar)) continue;
    const n = bar - from + 1;
    const filling = n % phrase === 0 && (bar < to - 1 || o.last);
    let hits: Hits = [];
    for (let tries = 0; tries < 60; tries++) {
      hits = [];
      const lay = (rows: readonly [InstName, string][], a = 0, b = 16) => {
        for (const [inst, row] of rows) for (const [p, v] of places(row)) if (p >= a && p < b) hits.push([inst, p, v]);
      };
      let k = 16;
      if (filling) {
        let i = Math.floor(r() * fills.length);
        if (i === lastFill) i = (i + 1) % fills.length;
        const [at, rows] = fills[i]!;
        k = at;
        lay(rows);
        lastFill = i;
      }
      lay(pick(f.time), 0, k);
      lay([['kick', pick(f.kick)]], 0, k);
      if (f.back.length > 1) lay([pick(f.back)], 0, k);
      else lay(f.back, 0, k);
      // Ghost notes: none to three (more if the first tries have all been played before), never on a stroke's place.
      const most = Math.min(f.ghosts.length, (o.ghosts ?? 2) + 1 + (tries >> 3));
      const g = Math.floor(r() * (most + 1));
      const free = f.ghosts.filter((p) => p < k && !hits.some(([i, q]) => q === p && i === f.ghost));
      for (let j = 0; j < g && free.length; j++) hits.push([f.ghost, free.splice(Math.floor(r() * free.length), 1)[0]!, TOUCH.g! * (0.8 + 0.5 * r())]);
      const key = hits
        .map(([i, p]) => `${i}${p}`)
        .sort()
        .join(' ');
      if (!seen.has(key)) {
        seen.add(key);
        break;
      }
    }
    if (o.crash && bar > from && (n - 1) % phrase === 0) hits.push(['crash', 0, 0.6]);
    for (const [inst, p, v] of hits) {
      const evs = out.get(inst) ?? [];
      evs.push({ beat: bar * 4 + p / 4, midi: 60, dur: 0.2, vel: v });
      out.set(inst, evs);
    }
  }
  return [...out].map(([inst, evs]) => ({ inst, pan: SEAT[inst] ?? 0, gain: o.gain ?? 1, evs: evs.sort((a, b) => a.beat - b.beat), rung: o.rung }));
}

/** A note of a riff: the beat, how long, which note of the chord (r, 3, 5, 7, 8 the octave, or a step to it: < from under, > from over), how hard. */
type Riff = [number, number, 'r' | '3' | '5' | '7' | '8' | '<' | '>', number][];

const RIFFS = {
  beat: [
    [[0, 0.9, 'r', 0.75], [1.5, 0.4, 'r', 0.6], [2, 0.9, '5', 0.68], [3, 0.45, 'r', 0.6], [3.5, 0.4, '<', 0.55]],
    [[0, 0.9, 'r', 0.75], [1, 0.45, 'r', 0.55], [1.5, 0.45, '8', 0.62], [2, 0.9, 'r', 0.68], [3, 0.9, '5', 0.62]],
    [[0, 1.4, 'r', 0.75], [1.5, 0.45, '5', 0.6], [2, 0.45, '8', 0.68], [2.5, 0.45, '5', 0.55], [3, 0.9, '<', 0.6]],
    [[0, 0.45, 'r', 0.75], [0.5, 0.45, 'r', 0.55], [1.5, 0.45, 'r', 0.62], [2, 0.9, '3', 0.66], [3, 0.9, '5', 0.62]],
  ],
  spy: [
    [[0, 0.9, 'r', 0.72], [1.5, 0.4, 'r', 0.55], [2, 0.45, '7', 0.6], [2.5, 0.9, 'r', 0.62]],
    [[0, 0.45, 'r', 0.72], [0.5, 0.45, 'r', 0.5], [1.5, 0.45, '5', 0.6], [2.5, 0.45, '7', 0.6], [3.5, 0.45, '<', 0.55]],
    [[0, 1.4, 'r', 0.72], [2, 0.45, '5', 0.58], [2.5, 0.45, '7', 0.6], [3, 0.9, '8', 0.62]],
    [[0, 0.9, 'r', 0.72], [1.5, 0.45, '3', 0.58], [2, 0.9, '5', 0.62], [3.5, 0.45, '>', 0.55]],
    [[0, 0.45, 'r', 0.72], [1, 0.45, 'r', 0.55], [2.5, 0.45, 'r', 0.6], [3, 0.45, '5', 0.55], [3.5, 0.45, '<', 0.55]],
  ],
  chase: [
    [[0, 0.4, 'r', 0.78], [0.5, 0.4, 'r', 0.58], [1, 0.4, '8', 0.66], [1.5, 0.4, 'r', 0.58], [2, 0.4, 'r', 0.7], [2.5, 0.4, '7', 0.6], [3, 0.4, '5', 0.64], [3.5, 0.4, '<', 0.6]],
    [[0, 0.4, 'r', 0.78], [0.5, 0.4, 'r', 0.58], [1, 0.4, 'r', 0.6], [1.5, 0.4, '5', 0.62], [2, 0.4, 'r', 0.7], [2.5, 0.4, 'r', 0.58], [3, 0.4, '7', 0.64], [3.5, 0.4, '8', 0.6]],
    [[0, 0.4, 'r', 0.78], [0.5, 0.4, '8', 0.62], [1, 0.4, 'r', 0.6], [1.5, 0.4, '7', 0.6], [2, 0.4, 'r', 0.7], [2.5, 0.4, '5', 0.6], [3, 0.4, 'r', 0.62], [3.5, 0.4, '>', 0.6]],
  ],
  bossa: [
    [[0, 1.4, 'r', 0.66], [1.5, 0.45, '5', 0.5], [2, 1.4, '5', 0.6], [3.5, 0.45, 'r', 0.5]],
    [[0, 1.4, 'r', 0.66], [1.5, 0.45, 'r', 0.5], [2, 1.4, '5', 0.6], [3.5, 0.45, '<', 0.5]],
    [[0, 1.4, 'r', 0.66], [2, 1.4, '8', 0.58], [3.5, 0.45, '5', 0.5]],
  ],
  soul: [
    [[0, 0.7, 'r', 0.76], [0.75, 0.22, 'r', 0.5], [1.5, 0.45, '7', 0.62], [2.5, 0.45, 'r', 0.66], [3, 0.45, '5', 0.58], [3.5, 0.45, '7', 0.6]],
    [[0, 0.45, 'r', 0.76], [1, 0.45, '8', 0.62], [1.5, 0.45, '7', 0.58], [2.5, 0.45, '5', 0.64], [3.5, 0.45, '<', 0.58]],
    [[0, 0.7, 'r', 0.76], [1.5, 0.45, 'r', 0.62], [1.75, 0.22, 'r', 0.46], [2.5, 0.45, '3', 0.6], [3, 0.9, '5', 0.62]],
  ],
  /** The trouble's: little, and a different little each time. */
  worry: [
    [[0, 1.3, 'r', 0.62], [1.5, 0.45, '5', 0.5], [2, 0.9, 'r', 0.56]],
    [[0, 0.9, 'r', 0.62], [2.5, 0.45, '7', 0.5], [3, 0.9, 'r', 0.54]],
    [[0, 1.3, 'r', 0.62], [2, 0.45, '3', 0.52], [2.5, 0.45, '5', 0.5]],
    [[0, 0.45, 'r', 0.62], [0.5, 0.45, 'r', 0.45], [2, 0.9, '5', 0.55], [3.5, 0.45, '<', 0.48]],
    [[0, 1.9, 'r', 0.62], [3, 0.45, '5', 0.5], [3.5, 0.45, '>', 0.48]],
    [[0, 0.9, 'r', 0.62], [1.5, 0.45, 'r', 0.46], [3, 0.9, '7', 0.52]],
  ],
} satisfies Record<string, Riff[]>;
export type RiffName = keyof typeof RIFFS;

/** The bass player on a set of riffs: one a bar, never the same twice running, at home on the root of each chord. */
export function bassRiffs(name: RiffName, cs: Chord[], o: { inst?: InstName; seed: number; from?: number; to?: number; lo?: number; hi?: number; gain?: number; vel?: number; rung?: number; pan?: number; skip?: number[] }): Part {
  const lo = o.lo ?? 28;
  const hi = o.hi ?? 50;
  const r = rng(o.seed * 104729 + 7);
  const evs: Ev[] = [];
  const end = Math.max(...cs.map((c) => c.beat + c.dur)) / 4;
  const set: Riff[] = RIFFS[name];
  let last = -1;
  let near = lo + 7;
  const fold = (m: number) => {
    while (m < lo) m += 12;
    while (m > hi) m -= 12;
    return m;
  };
  for (let bar = o.from ?? 0; bar < (o.to ?? end); bar++) {
    let k = Math.floor(r() * set.length);
    if (k === last) k = (k + 1 + Math.floor(r() * (set.length - 1))) % set.length;
    last = k;
    if (o.skip?.includes(bar)) continue;
    for (const [b, d, what, vel] of set[k]!) {
      const c = chordAt(cs, bar * 4 + b);
      if (!c) continue;
      let root = fold(c.bass + 24);
      if (Math.abs(root - near) > 7 && root + 12 * Math.sign(near - root) >= lo && root + 12 * Math.sign(near - root) <= hi) root += 12 * Math.sign(near - root);
      const of = (choices: number[], other: number) => fold(root + (((c.root - c.bass + 12) % 12) + (c.tones.find((t) => choices.includes(t)) ?? other)));
      let m = root;
      // A chord struck half way through the bar is met on its root, whatever the riff had in mind.
      const fresh = b > 0 && Math.abs(c.beat - (bar * 4 + b)) < 1e-6;
      if (fresh) m = root;
      else if (what === '3') m = of([3, 4], 7);
      else if (what === '5') m = of([7, 6, 8], 7);
      else if (what === '7') m = of([10, 11], 12);
      else if (what === '8') m = root + 12 <= hi + 4 ? root + 12 : root;
      else if (what === '<' || what === '>') {
        const n = chordAt(cs, bar * 4 + 4);
        const to = n ? fold(n.bass + 24) : root;
        m = to + (what === '<' ? -1 : to + 2 <= 55 ? 2 : -1);
        if (m < lo) m = to + 1;
      }
      evs.push({ beat: bar * 4 + b, midi: m, dur: d, vel: vel * (o.vel ?? 1) });
      if (what === 'r') near = root;
    }
  }
  return { inst: o.inst ?? 'ebass', pan: o.pan ?? -0.08, gain: o.gain ?? 1, evs, rung: o.rung, role: 'bass' };
}

/** Hands: rhythms a chord is struck on ([beat, held, touch]), one a bar, never the same twice running. */
const HANDS = {
  /** A guitar's chop on the back beat, now and then before it. */
  chop: [
    [[1, 0.2, 0.6], [3, 0.2, 0.6]],
    [[1, 0.2, 0.6], [2.5, 0.15, 0.42], [3, 0.2, 0.6]],
    [[1, 0.2, 0.6], [1.5, 0.15, 0.4], [3, 0.2, 0.6]],
    [[1, 0.2, 0.6], [3, 0.2, 0.6], [3.5, 0.15, 0.42]],
  ],
  /** Off the beat, on an electric piano or the vibraphone. */
  off: [
    [[0.5, 0.9, 0.46], [2.5, 1.2, 0.5]],
    [[1.5, 0.45, 0.5], [2.5, 1.2, 0.44]],
    [[0, 1.4, 0.46], [2.5, 0.9, 0.5]],
    [[1, 0.45, 0.46], [2.5, 0.45, 0.5], [3.5, 0.45, 0.4]],
  ],
  /** An organ's stabs. */
  stab: [
    [[0, 0.3, 0.62], [1.5, 0.3, 0.55]],
    [[0.5, 0.3, 0.55], [1.5, 0.3, 0.6], [3.5, 0.3, 0.5]],
    [[0, 0.3, 0.62], [2.5, 0.3, 0.55], [3.5, 0.3, 0.5]],
    [[1.5, 0.3, 0.6], [2.5, 0.3, 0.55]],
  ],
  /** The brass: seldom, and all at once. */
  brass: [
    [[0, 0.3, 0.72]],
    [[2.5, 0.25, 0.62], [3, 0.6, 0.72]],
    [[0, 0.25, 0.68], [0.5, 0.25, 0.6], [3.5, 0.4, 0.7]],
    [[1.5, 0.9, 0.7]],
    [],
  ],
  /** Held, breathing once a bar. */
  held: [[[0, 3.6, 0.42]], [[0, 1.8, 0.42], [2, 1.7, 0.36]], [[0.5, 3.2, 0.4]]],
  /** The trouble's chord, now and then. */
  now: [[[0, 3, 0.36]], [], [[1.5, 2, 0.34]], [], [[2.5, 1.2, 0.34]]],
} satisfies Record<string, [number, number, number][][]>;
export type HandsName = keyof typeof HANDS;

export function hands(name: HandsName, inst: InstName, cs: Chord[], o: { lo: number; hi: number; n?: number; seed: number; from?: number; to?: number; pan?: number; gain?: number; rung?: number; skip?: number[] }): Part {
  const r = rng(o.seed * 15485863 + 3);
  const set: [number, number, number][][] = HANDS[name];
  const evs: Ev[] = [];
  const end = Math.max(...cs.map((c) => c.beat + c.dur)) / 4;
  let last = -1;
  let prev: number[] | undefined;
  for (let bar = o.from ?? 0; bar < (o.to ?? end); bar++) {
    let k = Math.floor(r() * set.length);
    if (k === last) k = (k + 1) % set.length;
    last = k;
    if (o.skip?.includes(bar)) continue;
    for (const [b, d, vel] of set[k]!) {
      const beat = bar * 4 + b;
      const c = chordAt(cs, beat);
      if (!c) continue;
      const v = voiceLead(c, prev, o.n ?? 3, o.lo, o.hi);
      prev = v;
      const held = Math.min(d, c.beat + c.dur - beat);
      v.forEach((m, i) => evs.push({ beat: beat + i * 0.01, midi: m, dur: held, vel }));
    }
  }
  return { inst, pan: o.pan ?? 0, gain: o.gain ?? 1, evs, rung: o.rung };
}
