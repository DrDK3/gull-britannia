/**
 * (soundstage, O-119: "Avoid repetitive or obviously artificial sound loops") How a bed's texture is played so that
 * nobody hears it come round. It used to run round and round, and its loudness was itself again at every turn (r = 1.00,
 * tools/foley/loops.ts). Now a layer is a strand of pieces: each begins somewhere else in the texture, lasts as long as
 * chance has it, and is laid over the end of the one before; between pieces its level and its filter take a slow walk.
 * Nothing is baked for it and nothing more is kept. Pure: the engine and the tools play by it, and the piece that is
 * sounding goes on round until the next is laid, so a page that stalls has no hole in its harbour.
 */
import type { Rng } from '../fx/rng';

export interface Piece {
  /** Where in the texture it begins (s), how long it sounds before the next is laid over it, and over how long (s of play). */
  from: number;
  lasts: number;
  fade: number;
  /** Its level (dB) and how much brighter or duller its filter is (a factor). */
  db: number;
  bright: number;
}

/** A piece is this much of its texture, and between these in seconds. */
const SHARE: readonly [number, number] = [0.35, 0.8];
const LASTS_S: readonly [number, number] = [0.9, 7.5];
const WALK_DB = 1.5;
const WALK_OCT = 0.22;

/** The next piece of a texture `len` seconds long, after one that began at `was`. An engine (`even`) is laid quicker, and its level holds nearer. */
export function nextPiece(len: number, r: Rng, was?: number, even = false): Piece {
  const lasts = Math.max(LASTS_S[0], Math.min(LASTS_S[1], len * (SHARE[0] + (SHARE[1] - SHARE[0]) * r())));
  // Not from near where the last began.
  const from = was === undefined ? r() * len : (was + len * (0.2 + 0.6 * r())) % len;
  return {
    from,
    lasts,
    fade: even ? Math.min(0.5, lasts * 0.4) : Math.min(1.4, lasts * 0.4),
    db: (r() * 2 - 1) * WALK_DB * (even ? 0.6 : 1),
    bright: Math.pow(2, (r() * 2 - 1) * WALK_OCT),
  };
}

/** Equal power, in and out: the pieces are strangers to one another. */
export const RISE = Float32Array.from({ length: 33 }, (_, i) => Math.sin((i / 32) * (Math.PI / 2)));
export const FALL = Float32Array.from({ length: 33 }, (_, i) => Math.cos((i / 32) * (Math.PI / 2)));
