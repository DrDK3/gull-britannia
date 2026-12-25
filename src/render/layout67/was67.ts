import type { HousePart, Pt } from './plan';

/**
 * Gull Britannia: (was67) outlines of today's data that were another building in June 1967, each drawn on its own
 * outline and with its own number as what stood there (docs/1967/buildings-record.md, whose rows are named;
 * docs/1967/was67.md says what of each is read, what inferred and what guessed). The mechanism is KINGSWEAR_HOUSES'
 * (./plan.ts kingswearParts): nothing is renumbered, the list of buildings and what the people's and the dressing's
 * plans read of it are unchanged. The roofs are in the grids: a change to a part is a bake. What hangs on the walls
 * (doors, windows, boards) is in ./was67Kit.ts.
 */

/** A frame in metres on a building's outline: `x` along its front (the outside to the right), `y` back from the front. */
export interface Frame {
  o: Pt;
  x: Pt;
}
export const at = (f: Frame, x: number, y: number): [number, number] => [f.o[0] + f.x[0] * x - f.x[1] * y, f.o[1] + f.x[1] * x + f.x[0] * y];
const frame = (o: Pt, to: Pt): Frame => {
  const l = Math.hypot(to[0] - o[0], to[1] - o[1]);
  return { o, x: [(to[0] - o[0]) / l, (to[1] - o[1]) / l] };
};
/** A range between x0 and x1, y0 and y1 of a frame, its ridge along x or y. */
const range = (f: Frame, x0: number, x1: number, y0: number, y1: number, ridge: 'x' | 'y', o: Omit<HousePart, 'a' | 'b' | 'w'>): HousePart =>
  ridge === 'x' ? { a: at(f, x0, (y0 + y1) / 2), b: at(f, x1, (y0 + y1) / 2), w: y1 - y0, ...o } : { a: at(f, (x0 + x1) / 2, y0), b: at(f, (x0 + x1) / 2, y1), w: x1 - x0, ...o };

/** R-67: Townstal Farmhouse: the front to its yard (north-east), y back to the lane's bank. */
export const FARM = frame([-1174.7, 543.2], [-1188.9, 568.1]);
/** R-65: Kingswear Park: x along its south front, y north along the hill. */
export const HOTEL = frame([453.2, 63.8], [477.7, 58.1]);

/** R-15: the hall beside the Flavel church: x along its south side towards Flavel Place, y north to the lane. */
export const HALL = frame([-422.8, 440.9], [-405.54, 445.99]);
export const HALL_SIZE = { l: 18, w: 9 } as const;
/** R-13: the school on Higher Street: x north along the street, y up the hill. */
export const SCHOOL = frame([-369.4, 177.7], [-378.2, 210.5]);
/** R-12: the removals store: x along Mayor's Avenue towards the river, y back into its yard. */
export const STORE = frame([-325.0, 569.5], [-307.5, 584.5]);
/** R-11: the garage: x along its front, which looks across Zion Place to Mayor's Avenue, y back to Undercliff. */
export const GARAGE = frame([-422.9, 525.3], [-413.0, 531.6]);
/** R-29: the east warehouse: x south from Undercliff along the wall it shares, y towards the river. */
export const EAST_WAREHOUSE = frame([-367.6, 584.4], [-354.5, 559.3]);
/** R-54: the pottery's stores: x south-west up the bank, y back into the hill. */
export const STORES = frame([-30.9, -674.0], [-58.8, -708.3]);

export interface Recast {
  /** The record's row. */
  row: string;
  at: Pt;
  k: number;
  what: string;
  parts: readonly HousePart[];
}

export const RECAST_1967: readonly Recast[] = [
  {
    row: 'R-67',
    at: [-1182, 553],
    k: 1909,
    what: 'Townstal Farmhouse (list entry 1218157): an L of two storeys with gabled ends: the long range by the lane, the wing to the yard',
    parts: [
      range(FARM, 0.2, 28.5, 0.9, 7.7, 'x', { base: 1.2, eaves: 5.2, roof: 'g', pitch: 38, floors: 2 }),
      range(FARM, 7.5, 15.4, -5.7, 2.5, 'y', { base: 0.7, eaves: 5.3, roof: 'g', pitch: 38, floors: 2 }),
    ],
  },
  {
    row: 'R-65',
    at: [464, 85],
    k: 3709,
    what: 'Kingswear Park, a hotel then: an L of two hipped ranges, as the sheet of about 1960 hatches it (a few metres west of the outline of today)',
    parts: [
      range(HOTEL, 0.3, 24.8, 0.3, 9.3, 'x', { base: 1.2, eaves: 5.9, roof: 'h', pitch: 35, floors: 2 }),
      range(HOTEL, -2.6, 5.2, 5.0, 48.8, 'y', { base: 1.8, eaves: 5.3, roof: 'h', pitch: 35, floors: 2 }),
    ],
  },
  {
    row: 'R-15',
    at: [-415.4, 447.8],
    k: 5330,
    what: "the Flavel church's hall of the 1950s, on the site of its bombed Sunday school",
    parts: [range(HALL, 0, HALL_SIZE.l, 0, HALL_SIZE.w, 'x', { base: 0, eaves: 4.7, roof: 'g', pitch: 28, shed: true })],
  },
  {
    row: 'R-13',
    at: [-381, 196],
    k: 2925,
    what: 'the primary school in Higher Street (closed 1974): a long range behind a walled yard, a cross wing with its gable to the street, a lower range at the end',
    parts: [
      range(SCHOOL, 20.1, 28.3, 0.05, 13.4, 'y', { base: 0.2, eaves: 8.2, roof: 'g', pitch: 40, floors: 2 }),
      range(SCHOOL, 0.3, 21, 5.6, 13.4, 'x', { base: 0.4, eaves: 8.0, roof: 'g', pitch: 40, floors: 2 }),
      range(SCHOOL, 28.3, 33.9, 0.05, 8.0, 'y', { base: 0.2, eaves: 4.6, roof: 'g', pitch: 35, floors: 1 }),
    ],
  },
  {
    row: 'R-12',
    at: [-322, 587],
    k: 3092,
    what: "a removals firm's store on Mayor's Avenue, two storeys under one ridge, and its walled yard behind",
    parts: [range(STORE, 1.2, 22.9, 0, 8.7, 'x', { base: 0.4, eaves: 6.4, roof: 'g', pitch: 25, shed: true })],
  },
  {
    row: 'R-11',
    at: [-422, 535],
    k: 2872,
    what: "a motor agent's garage: a show front with two wide openings under a stepped parapet, and the works behind it under a row of small roofs lit from the north",
    parts: [
      range(GARAGE, -3.2, 11.5, 0.1, 7.6, 'x', { base: 0, eaves: 4.6, roof: 'g', pitch: 20, shed: true }),
      range(GARAGE, 4.1, 9.9, 7.6, 12.3, 'x', { base: 0, eaves: 4.2, roof: 'g', pitch: 30, shed: true }),
      range(GARAGE, 4.1, 9.9, 12.3, 17, 'x', { base: 0, eaves: 4.2, roof: 'g', pitch: 30, shed: true }),
      range(GARAGE, 2.9, 12, 17, 20.8, 'x', { base: 0.8, eaves: 4.2, roof: 'g', pitch: 34, shed: true }),
      range(GARAGE, 2.9, 12, 20.8, 24.6, 'x', { base: 0.8, eaves: 4.2, roof: 'g', pitch: 34, shed: true }),
      range(GARAGE, 2.9, 12, 24.6, 28.4, 'x', { base: 0.8, eaves: 4.2, roof: 'g', pitch: 34, shed: true }),
    ],
  },
  {
    row: 'R-29',
    at: [-352, 577],
    k: 3000,
    what: 'the eastern of the two stone warehouses behind Mayor\'s Avenue: two ranges side by side, a valley between',
    parts: [
      range(EAST_WAREHOUSE, 0.2, 25.9, 0.1, 10.3, 'x', { base: 0, eaves: 5.7, roof: 'g', pitch: 28, shed: true }),
      range(EAST_WAREHOUSE, -0.5, 21.8, 10.3, 20.2, 'x', { base: 0, eaves: 5.7, roof: 'g', pitch: 28, shed: true }),
    ],
  },
  {
    row: 'R-54',
    at: [-41, -694],
    k: 3539,
    what: "the pottery's stores at Warfleet: two ranges end to end, stepping up the bank",
    parts: [
      range(STORES, 0.1, 22, 0.1, 10.4, 'x', { base: 0, eaves: 5.8, roof: 'g', pitch: 30, shed: true }),
      range(STORES, 22, 44, 0.1, 10.4, 'x', { base: 2.0, eaves: 5.8, roof: 'g', pitch: 30, shed: true }),
    ],
  },
];
