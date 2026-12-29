/**
 * The music's plan (agent overture): what is played when. The music itself is recorded (tools/score, public/music/score);
 * the player that schedules it is music/player.ts. Pure: the tests read it in Node.
 *
 * The rule (docs/sound/music.md, "When music plays"; it replaces O-78's "punctuation"):
 * - The briefing sheet has a piece of its own under the reading (`briefing`).
 * - A file opens with its own opening, in front, while it waits at the Ready slip (`openingOf`); it makes way within a few
 *   bars of anything to be said. Its own section (`ownOf`) then takes its turn in the suite, first of those with a tune.
 * - Free flight has an opening too; each place's own section when the gull is there (`PLACE_WISH`), and once, as the
 *   light goes, the evening (`EVENING`).
 * - Play has a suite, by day or by night, whose sections follow one another with a rest of some bars between, longer
 *   every third time: present for more than half of play and never all of it (`restBars`).
 * - No section is heard twice in six minutes while another has not been heard (`chooseSection`).
 * - While somebody has something to teach or to warn of, only the sections with no tune (`Held`).
 * - The alert ladder lays its rungs over whatever section is playing, bar for bar; where a file has a run under fire
 *   (`ACTION`), the top of the ladder is the action music.
 * - After a file's turn the music rests, so that the turn is heard (`TURN_REST_BARS`).
 * - The title's theme goes round twice and rests; the end sheets are once, and stop.
 *
 * The bands that stand in the scene (File 2's parade, the bandstand, the wirelesses) are still played live from written
 * notes (music/scene.ts), and have the floor when they are near.
 */
import { barSeconds, cueSeconds } from './music/arrange';
import { CUES, FOLK, RADIO } from './music/cues';

export { FOLK };

export type Suite = 'day' | 'night';

/** What the board, the tests and the engine need of a track the game asks for by name. */
export interface TrackInfo {
  label: string;
  /** The recorded piece it is played from, and which of its clips, if it is one of them. */
  piece?: string;
  clip?: string;
  /** A band in the scene: the written tune it plays, live and round and round. */
  cue?: string;
}

/** The files' suites: by the hour each is played at, and whether it is a file that creeps. */
export const SUITE_OF: Readonly<Record<string, Suite>> = { m1: 'day', m2: 'day', m3: 'day', m4: 'night', m5: 'day', m6: 'night', m7: 'day', m8: 'night', m9: 'night', free: 'day' };

const file = (n: number, name: string): [string, TrackInfo] => [`m${n}`, { label: `File ${n}: ${name}`, piece: SUITE_OF[`m${n}`] }];

export const TRACKS: Readonly<Record<string, TrackInfo>> = {
  title: { label: 'The main theme', piece: 'theme' },
  free: { label: 'Free flight', piece: 'day' },
  briefing: { label: 'The briefing sheet', piece: 'briefing' },
  ...Object.fromEntries([file(1, 'by day'), file(2, 'until the band strikes up'), file(3, 'by day'), file(4, 'at dusk'), file(5, 'early'), file(6, 'the gale'), file(7, 'by day'), file(8, 'below ground'), file(9, 'the way in')]),
  m9out: { label: 'File 9: the way out', piece: 'action' },
  results: { label: 'A file done', piece: 'ends', clip: 'won' },
  results_m9: { label: 'File 9 brought home', piece: 'ends', clip: 'won' },
  results_lost: { label: 'A file compromised', piece: 'ends', clip: 'lost' },
  results_carried: { label: 'Carried off by the train', piece: 'ends', clip: 'lost' },
  epilogue: { label: 'The epilogue', piece: 'epilogue' },
  credits: { label: 'The credits', piece: 'credits' },
  parade: { label: 'File 2: the garrison’s band', cue: 'm2' },
  folk: { label: 'The bandstand', cue: 'folk' },
};

export const TRACK_NAMES = Object.keys(TRACKS);

/** The tracks that end a file or the game (once, and stop; after the epilogue, the credits). */
export const END_TRACKS: readonly string[] = ['results', 'results_m9', 'results_lost', 'results_carried', 'epilogue'];

/** Whether a track is a file's own. */
export const isFileTrack = (track: string): boolean => !!TRACKS[track] && /^(m\d+(out)?|free)$/.test(track);
export const isTitle = (track: string): boolean => track === 'title';
/** Which the title screen plays. (The theme had a second dress from File 4 on; the recorded one is one.) */
export const titleFor = (_filesDone: readonly string[]): string => 'title';

// ------------------------------------------------------------------ when music plays

/** Seconds of rest: the title's theme after it has gone round `TITLE_ROUNDS` times; before the credits. */
export const REST = { title: 60, credits: 6 } as const;
export const TITLE_ROUNDS = 2;
/** The credits are once round (three minutes and a quarter), and then rest as the theme does. */
export const roundsOf = (track: string): number => (track === 'credits' ? 1 : TITLE_ROUNDS);
/** The piece a file has to itself (its opening, and a section of its own for the suite), and free flight's. */
export const pieceOfFile = (file: string): string => (/^m[1-9]$/.test(file) ? file : 'free');
/** An opening that could not begin within this long of the file's being entered is let go (s): the file is under way. */
export const OPENING_NEWS_S = 10;
/** Free flight's evening: the clip, and how long there must have been flying for it to be news that the light goes (s). */
export const EVENING = { piece: 'places', clip: 'evening', after: 60 } as const;
/** The bars of rest after a section: from and to; and after every third. */
export const REST_BARS = { short: [5, 9], long: [15, 19], every: 3 } as const;
/** The bars of rest after a file's turn. */
export const TURN_REST_BARS = 10;
/** No section again within this (s) while another is unheard. */
export const AGAIN_S = 360;
/** Files whose run under fire has the action music when the ladder is at this rung. */
export const ACTION: Readonly<Record<string, number>> = { m6: 3, m7: 3, m9: 3 };

/** The rest after the `n`th section of a file (from 1), in bars; `chance` is 0 to 1. */
export function restBars(n: number, chance: number): number {
  const [a, b] = n % REST_BARS.every ? REST_BARS.short : REST_BARS.long;
  return a + Math.min(b - a, Math.floor(chance * (b - a + 1)));
}

export interface SectionFacts {
  name: string;
  tune: boolean;
  plan: string;
}

/**
 * The next section of a suite. `heard`: when each was last begun (s, any clock); `plain`: only one without a tune will
 * do; `wish`: the one a place would like, if it may be had. Undefined: nothing may be played now, so rest.
 */
export function chooseSection(all: readonly SectionFacts[], heard: ReadonlyMap<string, number>, now: number, o: { plain?: boolean; wish?: string; last?: string; chance?: number } = {}): string | undefined {
  const unheard = (s: SectionFacts) => now - (heard.get(s.name) ?? -Infinity) >= AGAIN_S;
  const someUnheard = all.some(unheard);
  const may = all.filter((s) => (!o.plain || !s.tune) && s.name !== o.last && (!someUnheard || unheard(s)));
  if (!may.length) return undefined;
  if (o.wish && may.some((s) => s.name === o.wish)) return o.wish;
  // Those longest unheard, and among equals the other set of chords than the last one's.
  const plan = all.find((s) => s.name === o.last)?.plan;
  const at = (s: SectionFacts) => heard.get(s.name) ?? -Infinity;
  const first = Math.min(...may.map(at));
  let best = may.filter((s) => at(s) === first);
  if (plan && best.some((s) => s.plan !== plan)) best = best.filter((s) => s.plan !== plan);
  return best[Math.min(best.length - 1, Math.floor((o.chance ?? 0) * best.length))]!.name;
}

/**
 * The section each place of free flight would like (scoreWatch.ts says where the gull is): by day a piece of its own
 * ('places/…'), after dark one of the night suite's. */
export const PLACE_WISH: Readonly<Record<string, string>> = {
  place_town: 'places/town',
  place_kingswear: 'places/kingswear',
  place_college: 'places/college',
  place_castle: 'places/castle',
  place_creek: 'places/creek',
  place_range: 'places/range',
  place_yard: 'places/yard',
  'place_town:late': 'lamps',
  'place_kingswear:late': 'moon',
  'place_college:late': 'ledger',
  'place_castle:late': 'watch',
  'place_creek:late': 'moon',
  'place_range:late': 'tide',
  'place_yard:late': 'cat',
};

// ------------------------------------------------------------------ the bands in the scene

/** Seconds a beat in bar `bar` of a band's tune: the folk tune gets faster each time round. */
export function beatSecondsAt(track: string, bar: number): number {
  const c = CUES[track];
  if (!c) return 0.6;
  return barSeconds(c, bar) / c.beatsPerBar;
}

/**
 * Where the folk ensemble is in its performance `seconds` after any start of one (it plays on whether or not anyone
 * hears it): the next bar to begin, counted within the performance, and how long until it (s).
 */
export function folkPlace(seconds: number): { bar: number; wait: number } {
  const c = CUES.folk!;
  let total = 0;
  for (let b = 0; b < c.bars; b++) total += barSeconds(c, b);
  const x = ((seconds % total) + total) % total;
  let start = 0;
  for (let bar = 0; bar < c.bars; bar++) {
    if (start >= x - 1e-9) return { bar, wait: start - x };
    start += barSeconds(c, bar);
  }
  return { bar: 0, wait: total - x };
}

/**
 * Gull Britannia: (the lead, O-82) where the folk ensemble is in its performance at `seconds` of the clock it plays
 * on (as `folkPlace`), for the five who are seen to play it (src/render/period/bandPlay.ts): beats into the
 * performance, how many times round the tune they have been (0 as it starts, 1.5 half way through the second time;
 * the number of rounds from the last chord until they are at rest, then 0 again for the next performance), and
 * whether they are playing (1) or at rest after the last chord (0), eased: they stop over two beats after the chord
 * and come to their instruments in the last beat of the rest.
 */
export function folkMoment(seconds: number): { beat: number; round: number; playing: number } {
  const c = CUES.folk!;
  let total = 0;
  for (let b = 0; b < c.bars; b++) total += barSeconds(c, b);
  const x = ((seconds % total) + total) % total;
  let start = 0;
  let beat = 0;
  let bar = 0;
  for (; bar < c.bars; bar++) {
    const len = barSeconds(c, bar);
    if (x < start + len || bar === c.bars - 1) {
      beat = (bar + Math.min(1, (x - start) / len)) * c.beatsPerBar;
      break;
    }
    start += len;
  }
  const rounds = FOLK.rounds.length;
  const smooth = (t: number) => {
    const u = Math.min(1, Math.max(0, t));
    return u * u * (3 - 2 * u);
  };
  // The last chord is the first beat of the bar after the tune's last time round.
  const chord = rounds * FOLK.tune * c.beatsPerBar + 1;
  const all = c.bars * c.beatsPerBar;
  const playing = beat < chord ? 1 : Math.max(1 - smooth((beat - chord) / 2), smooth(beat - (all - 1)));
  const tune = rounds * FOLK.tune * c.beatsPerBar;
  return { beat, round: beat < tune ? beat / (FOLK.tune * c.beatsPerBar) : beat < chord + 2 ? rounds : 0, playing };
}

/** (agent score67) Seconds between two numbers on the wireless: somebody says what it was, too low to hear. */
const RADIO_GAP_S = 9;

/**
 * (agent score67) What is on the wireless at `seconds` of its clock: the piece, the next bar of it to begin, how long
 * until that (s), and how many times the whole programme has been round (each time in another take: cues.ts `retake`).
 * One programme, so two sets a street apart are in step.
 */
export function radioPlace(seconds: number): { name: string; bar: number; wait: number; round: number } {
  const total = RADIO.reduce((a, n) => a + cueSeconds(CUES[n]!) + RADIO_GAP_S, 0);
  const round = Math.floor(seconds / total);
  let x = seconds - round * total;
  for (const name of RADIO) {
    const c = CUES[name]!;
    const long = cueSeconds(c) + RADIO_GAP_S;
    if (x >= long) {
      x -= long;
      continue;
    }
    let start = 0;
    for (let bar = 0; bar < c.bars; bar++) {
      if (start >= x - 1e-9) return { name, bar, wait: start - x, round };
      start += barSeconds(c, bar);
    }
    const next = RADIO.indexOf(name) + 1;
    return { name: RADIO[next % RADIO.length]!, bar: 0, wait: long - x, round: next < RADIO.length ? round : round + 1 };
  }
  return { name: RADIO[0], bar: 0, wait: total - x, round: round + 1 };
}
