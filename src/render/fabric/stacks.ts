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

/**
 * Ordinary houses that keep the one stack they had: No. 3096's far end stands in the look from the Boat Float to the hotel's roost
 * (Files 2 and 3), and No. 3810 is the house beside File 6's own ground below St Petrox.
 */
export const KEEP_ONE: ReadonlySet<number> = new Set<number>([3096, 3810]);
/**
 * Two small houses behind the Quay that keep their one ridge and its stack to the inch, though a slope of each stands steep: they
 * lie under File 3's line from St Saviour's tower to the Boat Float, and neither roof is open (under 2 m² of either fault).
 */
export const KEEP_ROOF: ReadonlySet<number> = new Set<number>([2941, 2946]);

/** Does a house (not a terrace's, a landmark's or a listed line's) with a ridge this long have a stack at both ends? */
export const twoStacks = (num: number, c: string | null | undefined, ridge: number): boolean => ridge > LONG_RIDGE_M && isHouseClass(c) && !KEEP_ONE.has(num);

/**
 * How far outside every box a gull may fly in a stack is a shaft and a cap alone (m), on the low preset and on the others: beyond
 * it a pot is a pixel or less. It pays for the stacks the rule of two to a long ridge added in the towns.
 */
const PLAIN_BEYOND_M = { low: 60, high: 250 } as const;
export const beyondPlay = (e: number, n: number, low: boolean): boolean => {
  const d = low ? PLAIN_BEYOND_M.low : PLAIN_BEYOND_M.high;
  return [PLAY_BOUNDS, ...PLAY_BOUNDS.also].every((b) => e < b.eMin - d || e > b.eMax + d || n < b.nMin - d || n > b.nMax + d);
};
