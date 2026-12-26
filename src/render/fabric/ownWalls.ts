import { FINISH, FLAG } from './facade';

/**
 * Gull Britannia: (walls12, H-3, D376) the walls of a few big buildings nobody listed, given one by one where the rules leave
 * them wrong in a view everybody has. Drawing only: which walls have windows, their coat and their doors; no height, no
 * outline and no roof (File 1's nest is on 3083's, at (-297, 303)).
 *
 * All of it is a guess. The two outlines are one shop of today between Fairfax Place and the South Embankment, on the old
 * warehouses' ground: no photograph or paper at hand shows what stood there in June 1967, how high it was or how it was lit.
 * What is drawn is the plainest thing the outlines allow: a quay's store of four floors and the lower one beside it, long
 * since rendered and let as rooms, with their sashes in rows, a string at each floor and a front door to the river.
 */
export interface OwnWalls {
  /** Walls that are fronts though the data has no street there, by the bearing they face. */
  fronts: readonly number[];
  /** Walls the data calls party walls, which stand clear of their neighbours in fact: they have the front's coat and its rows of windows. */
  open?: readonly number[];
  /** What an open wall looks out over (m ODN): a neighbour's roof, under which it has no window. */
  over?: Readonly<Record<number, number>>;
  /** FLAG bits its fronts have besides its own. */
  flags?: number;
  finish?: number;
  /** The most doors on any one wall (the street's rule gave the long wall eight). */
  doors?: number;
}

/**
 * Gull Britannia: (walls12, H-10, D380) the inns, by the bearing of the front their name board is on: the one door of that front is
 * the inn's own, drawn by src/render/landmarks67/innFronts.ts, so the wall draws none of its house doors there.
 */
export const KIT_DOOR: Readonly<Record<number, number>> = {
  2719: 250, // the Market Inn
  2694: 250, // the Dolphin
  2569: 160, // the Seale Arms
  2608: 340, // the Commercial Hotel
  3338: 60, // the Dartmouth Arms
  3139: 0, // the Ship in Dock
  3174: 90, // the Floating Bridge Inn
  2890: 145, // the George & Dragon
};

export const OWN_WALLS: Readonly<Record<number, OwnWalls>> = {
  // (-320, 300): 48 by 7 m and four storeys. Its end to the river and its whole south side were bare rubble with three small lights.
  // The south side stands over 3082's flat roof, whose lead is at 10.4 m: the top two floors look out over it.
  3083: { fronts: [90], open: [90, 180], over: { 180: 9.9 }, flags: FLAG.strings | FLAG.plinth, doors: 2 },
  // (-320, 291): the two-storey range beside it; its river end was a back wall with a plank for a door.
  3082: { fronts: [90], flags: FLAG.strings | FLAG.quoins | FLAG.plinth, finish: FINISH.paint, doors: 1 },
};
