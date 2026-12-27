/**
 * The rules by which a bed's one-shots are scattered, in one place for the engine (engine.ts), the offline schedule
 * (Engine.scheduleBed) and the scene renderer (tools/foley/scene.ts). Pure: every number comes from the Rng given.
 *
 * A thing that calls does so in spells with silences between. Through a spell it stays where it is: one bearing on
 * the compass (so it stays put as the gull turns), and, where a spell is one creature's (`one`), one distance and one
 * pitch. The next spell is another of its kind somewhere else.
 */
import { farAt, farGain, type BedEvent } from './beds';
import { airAt, panAt } from './mix';
import { between, type Rng } from './rng';

export interface Spell {
  on: boolean;
  /** When it turns (s, on the caller's clock). */
  until: number;
  /** Where it calls from (compass, rad), how far within `far` (0 to 1), and which one it is (0 to 1 within `rate`). */
  bearing: number;
  depth: number;
  who: number;
}

/** One of a bed's scattered sounds, ready to play. */
export interface Strewn {
  name: string;
  /** Seconds after the moment it was due. */
  dt: number;
  rate: number;
  gainDb: number;
  pan: number;
  /** (soundstage) Where that is: its compass bearing and how far up from the ear (rad), how far (m), and how wide the bed lets it go (undefined: by the mix's own law). */
  bearing: number;
  up: number;
  d: number;
  wide?: number;
  /** The air's low-pass for its distance (Hz). */
  lp: number;
  /** (fauna2) The creature that gives it, if one that is about does. */
  by?: string;
}

const mean = (x: readonly [number, number]) => (x[0] + x[1]) / 2;

/** The share of the time a scattered sound's spells are on. */
export function dutyOf(e: BedEvent): number {
  return e.spell ? mean(e.spell.on) / (mean(e.spell.on) + mean(e.spell.off)) : 1;
}

/**
 * The next spell of a scattered sound. The first, as a bed begins, is part of the way through, on or off by how long
 * each lasts, or by `greet`: how likely the place is to be heard for what it is as the gull arrives.
 */
export function spellFrom(e: BedEvent, t: number, r: Rng, first: boolean, was?: boolean): Spell {
  const at = { bearing: r() * 2 * Math.PI, depth: r(), who: r() };
  if (!e.spell) return { on: true, until: Infinity, ...at };
  const on = first ? r() < (e.greet ?? dutyOf(e)) : !was;
  const [lo, hi] = on ? e.spell.on : e.spell.off;
  return { on, until: t + (lo + r() * (hi - lo)) * (first ? 0.4 + 0.6 * r() : 1), ...at };
}

/** Seconds from one of a bed's scattered sounds to the next. */
export function gapOf(e: BedEvent, r: Rng): number {
  return between(r, e.every[0], e.every[1]);
}

/** How long after a bed (or a spell) begins its first sound comes. */
export function firstGap(e: BedEvent, r: Rng): number {
  return r() * Math.min(e.every[0], e.spell ? 2.5 : Infinity);
}

/** Where a creature that gives a call is from the listener: metres, compass bearing (rad); and which it is. */
export interface From {
  id: string;
  d: number;
  bearing: number;
  /** How far up from the ear it is (rad); on the level if it does not say. */
  up?: number;
}

/** A scattered sound with no distance of its own is about this far (m). */
const NEAR_BY_M = 10;

/**
 * One of a bed's scattered sounds, or a burst of them, for a listener facing `yaw`. (fauna2) `from` says which creature
 * gives it, if one that is about does (sound/callers.ts): it is then heard from there, as dull as the air makes it at
 * that distance, and never louder nor brighter than the bed would have had it.
 */
export function strew(e: BedEvent, sp: Spell, yaw: number, r: Rng, from?: () => From | undefined): Strewn[] {
  const n = e.burst ? e.burst[0] + Math.floor(r() * (e.burst[1] - e.burst[0] + 1)) : 1;
  const wide = e.pan ?? 0;
  const spot = () => {
    // In a spell from its own bearing, a little about it; otherwise from anywhere.
    const b = e.spell && !e.apart ? sp.bearing + (r() * 2 - 1) * 0.12 : r() * 2 * Math.PI;
    const u = !e.far ? 0 : e.one && !e.apart ? Math.max(0, Math.min(1, sp.depth + (r() * 2 - 1) * 0.03)) : r();
    const d = e.far ? farAt(e.far, u) : 0;
    const farDb = e.far ? 20 * Math.log10(farGain(d, e.far[0])) : 0;
    const x = from?.();
    if (x) return { pan: panAt(x.bearing, yaw, x.d), bearing: x.bearing, up: x.up ?? 0, d: x.d, wide: undefined, lp: Math.min(airAt(x.d), e.far ? airAt(d) : 20000), farDb: e.far ? Math.min(farDb, 20 * Math.log10(farGain(x.d, e.far[0]))) : 0, by: x.id };
    return { pan: Math.sin(b - yaw) * wide, bearing: b, up: 0, d: e.far ? d : NEAR_BY_M, wide, lp: e.far ? airAt(d) : 20000, farDb, by: undefined };
  };
  let at = spot();
  let dt = 0;
  const out: Strewn[] = [];
  for (let j = 0; j < n; j++) {
    if (j && e.apart) at = spot();
    const rate = !e.rate ? 1 : e.one ? (e.rate[0] + sp.who * (e.rate[1] - e.rate[0])) * between(r, 0.99, 1.01) : between(r, e.rate[0], e.rate[1]);
    out.push({ name: e.name, dt, rate, gainDb: e.gainDb + at.farDb, pan: at.pan, bearing: at.bearing, up: at.up, d: at.d, wide: at.wide, lp: at.lp, by: at.by });
    if (e.gap) dt += between(r, e.gap[0], e.gap[1]);
  }
  return out;
}

/** Whether a scattered sound is heard at a bed's tone. */
export function heardAt(e: BedEvent, tone: number): boolean {
  return (e.toneMin === undefined || tone >= e.toneMin) && (e.toneMax === undefined || tone <= e.toneMax);
}

/**
 * How many of the last takes are kept out of the next choice: half of them, and of ten takes or more two-thirds,
 * leaving four to choose from (the ninth review, Z-21: a man's eight steps on the quay brought the same boot of twelve
 * round again in under three seconds; now he walks his eight on eight different ones).
 */
export function takesKept(count: number): number {
  return Math.max(Math.floor(count / 2), Math.min(count - 4, Math.floor((2 * count) / 3)));
}

/**
 * Which take to play next: never one of the last few (`takesKept`), so with eight takes an ear waits for five others
 * before it hears one again, with twelve for nine, and then at another rate and level.
 */
export class TakeBag {
  private readonly last = new Map<string, number[]>();

  next(name: string, count: number, r: Rng): number {
    const past = this.last.get(name) ?? [];
    const free: number[] = [];
    for (let k = 0; k < count; k++) if (!past.includes(k)) free.push(k);
    const k = free.length ? free[Math.floor(r() * free.length) % free.length]! : 0;
    past.push(k);
    while (past.length > takesKept(count)) past.shift();
    this.last.set(name, past);
    return k;
  }
}
