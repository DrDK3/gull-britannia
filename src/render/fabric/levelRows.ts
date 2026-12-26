/**
 * Gull Britannia: (level12, H-1) which long outlines on level ground are drawn as their houses. The terrace rule
 * (./terrace.ts) asks for a fall of 1.8 m along an outline everywhere but at Kingswear, so a row on a level street was one
 * long house with one roof: at Townstal, whole estates of them. Here is where the rule is given `level`, how wide a house
 * is there, and which outlines stay whole, each with why.
 */
import { PLAY_BOUNDS } from '../../gull/game/playArea';
import type { P2 } from './streetFit';
import type { TerraceOptions } from './terrace';

/** West of this (m east) is Townstal and the hill; from there to UPPER_E, upper Dartmouth; east of that, the old town and the river. */
export const TOWNSTAL_E = -1000;
export const UPPER_E = -720;

/**
 * How wide a house of Townstal's estates is (m). The six-inch sheet of about 1960 has them as separate blocks of 14 to 32 m,
 * each in two gardens or more (Townstal Pathfields, Mayflower Close, Victory Road, Britannia Avenue): pairs and rows of
 * four, the council houses of the 1930s to the 1950s. So an even number of houses before an odd one, and a pair up to 8.4 m a house.
 * The sheet is too small to count a row's doors: the kind is read, each row's number is a guess.
 */
export const ESTATE_WIDTH = { min: 5, max: 8.4, aim: 6, odd: 2 } as const;

/** Outlines that stay whole though the rule would cut them, by number, and why. "The sheet" is the six-inch of about 1960. */
export const KEPT_WHOLE: ReadonlyMap<number, string> = new Map([
  // Townstal: flat-topped blocks. None is on the sheet; deep and by themselves on open ground, they are flats, not rows.
  [1244, 'a block 9.6 m deep, not on the sheet: flats'],
  [1246, 'a block 10.6 m deep, not on the sheet: flats'],
  [1278, 'a block 9.0 m deep, not on the sheet: flats'],
  [1292, 'a block 9.1 m deep, not on the sheet: flats'],
  [1303, 'a block 58 m long beside the works, not on the sheet: nobody knows what it is'],
  [730, 'one building of ten corners, one of four alike, not on the sheet: flats'],
  [1559, 'one house of sixteen corners, not a row'],
]);

const inBox = (b: { eMin: number; eMax: number; nMin: number; nMax: number }, e: number, n: number) => e >= b.eMin && e <= b.eMax && n >= b.nMin && n <= b.nMax;
const inPlay = (e: number, n: number): boolean => [PLAY_BOUNDS, ...PLAY_BOUNDS.also].some((b) => inBox(b, e, n));

/**
 * What the terrace rule is told of an outline because of where it stands: `level` in the play area (outside it nobody comes
 * near a row, and there are as many again), with an estate's widths at Townstal. Undefined leaves the rule as it was.
 */
export function levelRow(num: number, ring: readonly P2[]): Pick<TerraceOptions, 'level' | 'square' | 'width'> | undefined {
  if (KEPT_WHOLE.has(num)) return undefined;
  const e = ring.reduce((a, p) => a + p[0], 0) / ring.length;
  const n = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  if (!inPlay(e, n)) return undefined;
  if (e < TOWNSTAL_E) return { level: true, square: true, width: ESTATE_WIDTH };
  return undefined;
}
