/**
 * Gull Britannia: (level12, H-1) which long outlines on level ground are drawn as their houses. The terrace rule
 * (./terrace.ts) asks for a fall of 1.8 m along an outline everywhere but at Kingswear, so a row on a level street was one
 * long house with one roof: at Townstal, whole estates of them. Here is where the rule is given `level`, how wide a house
 * is there, and which outlines stay whole, each with why.
 */
import { PLAY_BOUNDS } from '../../gull/game/playArea';
import { inKingswear } from '../layout67/plan';
import type { P2 } from './streetFit';
import type { TerraceOptions } from './terrace';

/** West of this (m east) is Townstal and the hill; from there to UPPER_E, upper Dartmouth; east of that, the old town and the river. */
export const TOWNSTAL_E = -1000;
export const UPPER_E = -720;

/** How far a row's one floor may be let up from the long house's, for its houses' doors (m): the fall a level row has is 1.8 m at most. */
export const ROW_UP_M = 1.5;

/**
 * How wide a house of Townstal's estates is (m). The six-inch sheet of about 1960 has them as separate blocks of 14 to 32 m,
 * each in two gardens or more (Townstal Pathfields, Mayflower Close, Victory Road, Britannia Avenue): pairs and rows of
 * four, the council houses of the 1930s to the 1950s. So an even number of houses before an odd one, and a pair up to 8.4 m a house.
 * The sheet is too small to count a row's doors: the kind is read, each row's number is a guess.
 */
export const ESTATE_WIDTH = { min: 5, max: 8.4, aim: 6, odd: 2 } as const;

/**
 * How wide a house of the towns' own streets is (m): narrower than an estate's, and any number to a row. A row that comes to
 * fewer than two houses is a house.
 */
export const STREET_WIDTH = { min: 4.2, max: 8, aim: 5.6, odd: 0 } as const;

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
  // Upper Dartmouth: the College's own buildings, which are no street's houses, and what is one house or none.
  [2068, "the College's pavilion range by the recreation ground, on the sheet as one block"],
  [2101, 'a hut of the College beside the recreation ground, 4.7 m deep'],
  [2114, "the College's buildings at the back gate"],
  [2115, "the College's buildings at the back gate, a flat-topped block 9.5 m deep"],
  [2186, "a range of the College's hostel"],
  [2318, "a range of the College's, 3.6 m deep"],
  [2319, "a range of the College's, 3.9 m deep"],
  [2323, "a range on the College's front, by the terrace"],
  [2071, 'one house with a wing, 11.6 m deep, not on the sheet'],
  [2236, 'a barn by itself at a field\'s edge'],
  // Nearer the river: one house, a range of something larger, or too thin for a house.
  [2283, 'an outbuilding 4.2 m deep, across the corner of 2284'],
  [2325, "a range of the College's, 3.9 m deep"],
  [2429, 'a sliver 1.8 m deep: a wall, or a shed against one'],
  [2454, "a range of the College's behind its own wall, 11.1 m deep"],
  [2650, "a long block in the College's woods, not on the sheet"],
  [2877, 'the front of a works at Sandquay, one block with it on the sheet'],
  [2887, 'a block 13.5 m deep, not on the sheet'],
  [2892, 'one of the blocks finding H-6 has in hand'],
  [2907, 'one of the blocks finding H-6 has in hand'],
  [2999, 'the front of a large building, one block with it on the sheet'],
  [3146, 'the yard before a works at Sandquay'],
  [3179, 'between two sheds of the yard at Sandquay: works'],
  [3183, 'the front of the hotel, one block with it on the sheet'],
  [3377, 'two houses back to back in one outline of ten corners'],
  [3506, 'a house in walled ground at Warfleet, 4.6 m deep'],
  [3549, 'one house by itself, of six corners'],
  [3550, 'one house of twelve corners, not a row'],
  [3635, 'a farm building by itself in the fields'],
  [3773, 'one house in walled ground'],
  [3922, 'an outbuilding 4.2 m deep'],
  // A point a file stands on or plays by is within 25 m: a change of roof there wants that file's flights in hand.
  [2899, "File 6's nest perch (-375.2, 390.1) is 15.7 m off, and File 3's roof is beside it"],
  [3096, "File 3's opening (-320.9, 346) is 11.4 m off; tests/gull/m2real.ts flies by it"],
  [3105, "File 6's office perch (-300.8, 182) is 18.9 m off"],
  [3121, "File 6's office perch (-300.8, 182) is 10.4 m off"],
]);

const inBox = (b: { eMin: number; eMax: number; nMin: number; nMax: number }, e: number, n: number) => e >= b.eMin && e <= b.eMax && n >= b.nMin && n <= b.nMax;
const inPlay = (e: number, n: number): boolean => [PLAY_BOUNDS, ...PLAY_BOUNDS.also].some((b) => inBox(b, e, n));

/**
 * What the terrace rule is told of an outline because of where it stands: `level` in the play area (outside it nobody comes
 * near a row, and there are as many again) and outside Kingswear's box, which has its own, with an estate's widths at Townstal and a street's below it. Undefined leaves the rule as it was.
 */
export function levelRow(num: number, ring: readonly P2[]): Pick<TerraceOptions, 'level' | 'square' | 'stand' | 'width' | 'paired'> | undefined {
  if (KEPT_WHOLE.has(num)) return undefined;
  const e = ring.reduce((a, p) => a + p[0], 0) / ring.length;
  const n = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  if (!inPlay(e, n) || ring.every(([x, y]) => inKingswear(x, y))) return undefined; // Kingswear's own rule is src/render/dart.ts's
  if (e < TOWNSTAL_E) return { level: true, square: true, stand: true, width: ESTATE_WIDTH, paired: true };
  return { level: true, square: true, stand: true, width: STREET_WIDTH };
}
