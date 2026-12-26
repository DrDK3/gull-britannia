import { PLAY_BOUNDS } from '../../gull/game/playArea';
import { SHED_CLASSES } from './roofs';

/**
 * Gull Britannia: (roofs12, H-11) which of an ordinary house's ridge ends have a chimney stack. "Almost every house" had one on
 * each party wall and on its gable ends (docs/1967/fabric.md); the builder gave a detached house one at one end. Now a ridge
 * longer than LONG_RIDGE_M has one at both ends, and no shed, garage or works has any by rule. An estimate from the kind of
 * house, not a record of any one house.
 */
export const LONG_RIDGE_M = 7;

/** The data's classes that are houses. The rest (a store, a hall, a church) keep the single stack the first rule gave them. */
const HOUSE_CLASSES = new Set(['', 'house', 'terrace', 'detached', 'semidetached_house', 'residential', 'apartments', 'farm', 'bungalow']);

/** A building whose class is not a house's and never had a hearth: no stack at all. */
export const noHearth = (c: string | null | undefined): boolean => SHED_CLASSES.has(c ?? '');
export const isHouseClass = (c: string | null | undefined): boolean => HOUSE_CLASSES.has(c ?? '');

/**
 * Listed houses the builder gave no stack, which take one (their gables stand between party walls that are not the ridge's
 * ends, or their hipped roof is too large for the first rule). None of their entries says anything of chimneys.
 */
export const LISTED_WANT_STACK = new Set([2794, 2795, 2881, 2923, 2947, 3280, 3283, 3284, 3392, 3753]);
/**
 * And those that are left without, with why (tests/gull/roofs12.test.ts): No. 3 Anzac Street is a workshop; Nos 9 and 8 the
 * Quay lie under the line from St Saviour's tower to the Boat Float (File 3's sergeant, src/render/fabric/listed.ts); the sail
 * loft was a warehouse; battlements hide Warfleet Lodge's roof; the sick quarters' is flat.
 */
export const LISTED_WITHOUT: ReadonlyMap<number, string> = new Map([
  [2838, 'a workshop'],
  [2974, "File 3's line"],
  [2977, "File 3's line"],
  [3024, 'a warehouse'],
  [3535, 'its battlements hide the roof'],
  [2032, 'a flat roof'],
]);

/** Ordinary houses that keep one stack because a file's own place is by the other end (tests/gull/roofs12.test.ts has the distances). */
export const KEEP_ONE: ReadonlySet<number> = new Set<number>([]);

/** Does a house (not a terrace's, a landmark's or a listed line's) with a ridge this long have a stack at both ends? */
export const twoStacks = (num: number, c: string | null | undefined, ridge: number): boolean => ridge > LONG_RIDGE_M && isHouseClass(c) && !KEEP_ONE.has(num);

/** How far outside every box a gull may fly in a stack is plain on the low preset (m): its pots are under a pixel there. */
const PLAIN_BEYOND_M = 60;
export const beyondPlay = (e: number, n: number): boolean =>
  [PLAY_BOUNDS, ...PLAY_BOUNDS.also].every((b) => e < b.eMin - PLAIN_BEYOND_M || e > b.eMax + PLAIN_BEYOND_M || n < b.nMin - PLAIN_BEYOND_M || n > b.nMax + PLAIN_BEYOND_M);
