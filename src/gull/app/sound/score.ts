/**
 * The music's plan (agent maestro; the lead's rule of O-78 kept and made stricter): which cue sounds when. The notes
 * themselves are in music/cues.ts, the instruments in music/instruments.ts, and the player that schedules them in
 * music/player.ts. Pure: the tests read it in Node.
 *
 * Music is punctuation, not wallpaper (the owner, 22 December: "The soundtrack is irritating and may put people off
 * playing the game."). A file opens with its cue, once; after that the harbour is the soundtrack, and music comes back
 * only as punctuation: a sting when an order is done, the tension figure while the alert ladder is up (trouble has a
 * tune) with a cadence when it comes down, and a band that stands in the scene (File 2's parade, the bandstand). The
 * title's theme plays once and rests `REST.title` seconds before it comes round again. The end sheets and the
 * epilogue play once and stop, and after the epilogue, a rest, the credits.
 *
 * (agent score67) Three more kinds of punctuation, each a single short cue and then the harbour again: a file's turn
 * (`turn_m4`), a place of free flight (`place_castle`, and `:late` after dark), and a wireless somebody has on, which
 * is in the scene and not over it. scoreWatch.ts says when the first two are asked for; `ENTRY_REST_S` is the least
 * silence before either.
 */
import { barSeconds, cueSeconds } from './music/arrange';
import { CUES, END_CUES, FOLK } from './music/cues';
import { RADIO } from './music/cues67';

export { FOLK };

/** Seconds the title's theme rests before it comes round again. */
export const REST = { title: 120, credits: 8 } as const;

/** The least quiet (s, no music of the score's) before a file's turn or a place may have its own. */
export const ENTRY_REST_S = 90;

/** What the board, the tests and the engine need of a cue. */
export interface TrackInfo {
  tempo: number;
  bars: number;
  key: string;
  label: string;
  seconds: number;
  loop: boolean;
}

export const TRACKS: Record<string, TrackInfo> = Object.fromEntries(Object.entries(CUES).map(([n, c]) => [n, { tempo: c.tempo, bars: c.bars, key: c.key, label: c.label, seconds: cueSeconds(c), loop: !!c.loop }]));

export const TRACK_NAMES = Object.keys(TRACKS);

/** The tracks that end a file or the game (once, and stop). */
export const END_TRACKS = END_CUES;

/** Whether a track is a file's own (its cue once, then rests; trouble and a band play on). */
export const isFileTrack = (track: string): boolean => !!TRACKS[track] && /^(m\d+(out)?|free)$/.test(track);
/** The title's theme, in either of its two dresses. */
export const isTitle = (track: string): boolean => track === 'title' || track === 'title2';
/** Which the title screen plays: from File 4 done, the one with the beat group. */
export const titleFor = (filesDone: readonly string[]): string => (filesDone.includes('m4') ? 'title2' : 'title');

/**
 * Whether bar `bar` of a track sounds, counted from the track's start (`band`: the file's music has a place in the
 * scene; `tension`: the alert ladder's rung, whose figure takes over from a file's cue). A file's cue plays once; the
 * title once and then after a rest of `REST.title`, at its first bar; the end sheets once; the bandstand round and round.
 */
export function barSounds(track: string, bar: number, tension: number, band: boolean): boolean {
  const t = TRACKS[track];
  if (!t || bar < 0) return false;
  if (t.loop && !isFileTrack(track)) return true;
  if (isTitle(track)) {
    const rest = Math.ceil(REST.title / t.seconds) * t.bars;
    return bar % (t.bars + rest) < t.bars;
  }
  if (!isFileTrack(track)) return bar < t.bars;
  return bar < t.bars || tension >= 1 || band;
}

/** Seconds per beat of a track (its tempo; the folk tune's first round). */
export function beatSeconds(track: string): number {
  return 60 / (TRACKS[track]?.tempo ?? 100);
}

/** Seconds per beat in bar `bar` of a track: the folk tune gets faster each time round. */
export function beatSecondsAt(track: string, bar: number): number {
  const c = CUES[track];
  if (!c) return beatSeconds(track);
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
