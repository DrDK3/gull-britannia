/**
 * (soundstage, O-119) A mix that follows the game: the states it can be in, each a whole balance over the levels that
 * were set by measurement and approved (fx/mix.ts BUS_DB; the owner, D162: "Levels are right"), with the time it takes
 * to come in. Nought everywhere is that balance. Which state follows which facts is `stateOf`; the controller says the
 * facts (sound/driver.ts), and nothing new is asked of the game. And the ear's own part: `Hearing`, which steps the
 * quiet things back under a loud one and lets them return as an ear does. Pure: tests/gull/stage.test.ts.
 */
import type { Bus } from '../fx/mix';

export type MixState = 'title' | 'briefing' | 'calm' | 'street' | 'afloat' | 'inside' | 'carrying' | 'watched1' | 'watched2' | 'watched3' | 'seen' | 'warning' | 'pass' | 'end' | 'paused';

export interface Balance {
  /** Over each bus's own level (dB); a bus not named is as it was. */
  bus: Partial<Record<Bus, number>>;
  /** The music's (dB), and the world's low-pass at most (Hz), and the hall's return (dB). */
  music: number;
  air: number;
  hall: number;
  /** How long it takes to come in (s), and to go out of it to a calmer one. */
  in: number;
  out: number;
}

const OPEN_HZ = 16000;
const mix = (bus: Balance['bus'], o: Partial<Balance> = {}): Balance => ({ bus, music: 0, air: OPEN_HZ, hall: 0, in: 1.5, out: 1.5, ...o });

export const MIX: Readonly<Record<MixState, Balance>> = {
  title: mix({}, { in: 0.5 }),
  // Papers are being read.
  briefing: mix({}, { music: -2, in: 1 }),
  calm: mix({}, { in: 2.5 }),
  // Down among people: their voices and the gull's own feet nearer than the harbour.
  street: mix({ people: 1.5, gull: 1 }, { music: -1, in: 2 }),
  afloat: mix({ gull: 1 }, { music: -1, in: 2 }),
  // Shut in: what is in here is close and what is out there further than its muffling alone would put it.
  inside: mix({ world: -2, near: 1, people: 1 }, { music: -2, hall: 2, in: 0.8, out: 0.8 }),
  // The errand is on: the score a little forward, the harbour a little back.
  carrying: mix({ world: -1.5 }, { music: 1.5, in: 1.2 }),
  // The ladder: rung by rung the harbour falls away behind the men and what they do.
  watched1: mix({ world: -1.5, people: 1.5 }, { music: 1, in: 0.6, out: 2.5 }),
  watched2: mix({ world: -3, people: 2.5, gull: -1 }, { music: 1.5, in: 0.4, out: 2.5 }),
  watched3: mix({ world: -4.5, people: 3, gull: -2 }, { music: 2, air: 9000, in: 0.3, out: 2.5 }),
  // For a moment there is nothing else.
  seen: mix({ world: -10, gull: -4, near: -4, people: 3, mission: 1 }, { music: -4, air: 2200, hall: -2, in: 0.06, out: 1.2 }),
  warning: mix({ world: -3, people: -2, gull: -2, loud: 1 }, { music: -4, in: 0.5, out: 2 }),
  pass: mix({ world: -4, people: -4, gull: -3 }, { music: -8, in: 0.5, out: 2.5 }),
  end: mix({ world: -4, people: -4 }, { music: 1, in: 1 }),
  // The effects fall silent under the menu and the music goes to a fifth of its volume.
  paused: mix({}, { music: -8, in: 0.25, out: 0.6 }),
};

/** What the controller knows and the mix follows. */
export interface Facts {
  screen: 'title' | 'briefing' | 'playing' | 'results';
  paused: boolean;
  /** The alert ladder's rung (0 to 3); a rung has just gone up to the second or over (or she was caught in a light). */
  alert: number;
  seen: boolean;
  /** A warning is on the plate (the jets', a helicopter's, the tank's gun, the missiles' test). */
  warned: boolean;
  /** An aircraft is going over, or a gun or a missile has just gone off. */
  pass: boolean;
  inside: boolean;
  afloat: boolean;
  /** On its feet or low among the fronts of a street. */
  street: boolean;
  /** What an order wants is in the beak. */
  carrying: boolean;
}

export function stateOf(f: Facts): MixState {
  if (f.screen === 'title') return 'title';
  if (f.screen === 'briefing') return 'briefing';
  if (f.screen === 'results') return 'end';
  if (f.paused) return 'paused';
  if (f.pass) return 'pass';
  if (f.seen) return 'seen';
  if (f.warned) return 'warning';
  if (f.alert >= 1) return `watched${Math.min(3, Math.floor(f.alert)) as 1 | 2 | 3}`;
  if (f.inside) return 'inside';
  if (f.carrying) return 'carrying';
  if (f.afloat) return 'afloat';
  if (f.street) return 'street';
  return 'calm';
}

/** How tense a state is: a move to a calmer one takes the time the old one takes to let go. */
const TENSE: Partial<Record<MixState, number>> = { seen: 5, pass: 4, warning: 3, watched3: 3, watched2: 2, watched1: 1 };

/** How long the move from one state to the next takes (s). */
export function moveTime(from: MixState, to: MixState): number {
  return (TENSE[from] ?? 0) > (TENSE[to] ?? 0) && to !== 'paused' ? MIX[from].out : MIX[to].in;
}

/** For how long the moment of being seen lasts (s). */
export const SEEN_S = 0.9;

// ------------------------------------------------------------------ the ear

/** Over this loudness (LUFS, over a tenth of a second or so, as heard at the default volumes) the ear begins to close to what is quiet; it closes by so much for each LU, and no more than so much (dB). */
export const LOUD_FROM = -23;
export const CLOSES = 0.9;
export const CLOSES_MOST_DB = 10;
/** It closes within a tenth of a second or two, and is all but open again two or three seconds after (time constants, s). */
const CLOSE_S = 0.12;
const OPEN_S = 0.9;
/** A single knock closes nothing: only what lasts this long counts whole (s). */
const LASTS_S = 0.25;

export interface Closed {
  /** How far back the quiet things step (dB, nought or less) and the low-pass on them (Hz). */
  db: number;
  hz: number;
}

/** The ear under a loud thing, and coming back after it: fed the loudness of what is outside the gull's own noise. */
export class Hearing {
  private z = 0;
  private shut = 0;

  /** `lufs` over the last `dt` seconds. */
  step(lufs: number, dt: number): Closed {
    const p = Math.pow(10, Math.max(-90, lufs) / 10);
    this.z += (p - this.z) * (1 - Math.exp(-dt / LASTS_S));
    const over = 10 * Math.log10(this.z + 1e-12) - LOUD_FROM;
    const want = Math.max(0, Math.min(CLOSES_MOST_DB, over * CLOSES));
    this.shut += (want - this.shut) * (1 - Math.exp(-dt / (want > this.shut ? CLOSE_S : OPEN_S)));
    return this.now;
  }

  get now(): Closed {
    return { db: -this.shut, hz: OPEN_HZ * Math.pow(2, -this.shut / 3.5) };
  }

  reset(): void {
    this.z = this.shut = 0;
  }
}
