/**
 * Gull Britannia: (fronts, R-1) York House's outline is two houses in the list: York House itself (entry 1197512) and,
 * in its west 4 m, No. 1 the Quay (1197585), a bay wide, a storey lower and flat on top. The town's builder draws the
 * outline as these two (src/render/layout67/plan.ts kingswearParts), each by the landmark whose point is inside it;
 * the list of buildings and every number are as they were. Where the one stops and the other begins is an estimate.
 */
export const YORK_HOUSE = {
  k: 3112,
  at: [-304, 348] as [number, number],
  parts: [
    [[-295.8, 343.9], [-295.8, 351.6], [-309.6, 351.13], [-309.6, 343.65]],
    [[-309.6, 343.65], [-309.6, 351.13], [-313.6, 351], [-312.3, 343.6]],
  ] as [number, number][][],
} as const;

/** The row's levels (m above datum): the pavement, the storey, the eaves (or the flat roof) and the ridge. */
export const ROW = {
  york: { datum: 2.9, storey: 2.775, eaves: 14.0, top: 17.4 },
  one: { datum: 2.9, storey: 2.775, eaves: 11.3, top: 11.3 },
  two: { datum: 2.9, storey: 2.7, eaves: 11.0, top: 11.0 },
  three: { datum: 2.9, storey: 2.8, eaves: 12.0, top: 15.4 },
  four: { datum: 2.9, storey: 2.8, eaves: 12.0, top: 15.4 },
  five: { datum: 2.9, storey: 2.8, eaves: 12.0, top: 15.4 },
} as const;
