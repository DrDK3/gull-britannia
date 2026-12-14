import { createRng, type Rng } from '../../sim/math/rng';

/**
 * Gull Britannia (the lead): a random stream of its own for every place the street's plans decide something at.
 *
 * The people's plan once drew everything from one stream in turn, and what it drew at a place depended on the ground
 * there (is this spot at the water, is there room for a bench). So one wall moved at the Boat Float changed how many
 * numbers were taken there, and with that every standing person, bench and bucket after it, all over the town: the
 * benches are solid, so a bake of the Float moved benches at Bayard's Cove, and the scripted flights with them.
 *
 * Now the plan takes one number from the stream it is given, and every place has its own stream from that number and
 * the place itself (its position to the centimetre, and a number for what is being decided). What is decided at a
 * place depends on that place alone, and a change to the town stays where it was made.
 */
export function placeSeed(base: number, ...keys: number[]): number {
  let h = base >>> 0;
  for (const k of keys) {
    h = Math.imul(h ^ (k | 0), 0x9e3779b1);
    h ^= h >>> 15;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
  }
  return h >>> 0;
}

/** A coordinate as a whole number of centimetres: a key for `placeSeed`. */
export const cm = (x: number): number => Math.round(x * 100);

/** A name as a number: a key for `placeSeed`. */
export function nameKey(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h | 0;
}

/** The one number a plan takes from the stream it is given: the base of every place's own stream. */
export const streamBase = (rng: { next(): number }): number => Math.floor(rng.next() * 4294967296) >>> 0;

/** The stream of the place at (e, n) for the decision `what`. */
export const placeRng = (base: number, what: number, e: number, n: number, ...more: number[]): Rng => createRng(placeSeed(base, what, cm(e), cm(n), ...more));
