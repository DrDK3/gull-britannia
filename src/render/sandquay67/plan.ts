/**
 * Gull Britannia: Sandquay and Noss as they stood in June 1967 (docs/1967/sandquay.md), as data. Pure (no three.js, no
 * DOM), so the removals, the new buildings and File 4's ground can be tested against the real town without a browser.
 *
 * - Sandquay: Philip & Son's old yard, a yacht marina since 1965, with the 19-bedroom hotel of June 1961 (cream, three
 *   storeys, a red roof), pink and yellow sheds, long single-storey sheds, an engine house and its tall chimney at the
 *   north end, two slipways and a hard for laid-up boats, all on the yard's level ground behind a stone quay. Today's
 *   terrace of houses (2003-06) and the hotel's later block go.
 * - Noss: Philip & Son's working yard: building sheds, a slipway with a hull on it, sheerlegs and a crane at the water,
 *   the jetty at Higher Noss Point, all in corrugated iron and steel. Seen from the river and the air, never walked.
 *
 * Positions: local metres east (e) and north (n) of the Royal Dart Yacht Club. At Sandquay most positions are given in
 * the yard's own frame, `sq(s, c)`: s metres along the road (north-north-west) and c metres out from it towards the
 * river, from the south-west corner of today's terrace. Each form carries how sure we are of it: 'verified' (a source
 * says so), 'inferred' (read from the c. 1960 Ordnance Survey sheet or reasoned from a source), 'guessed'.
 */

import type { Machine } from '../../gull/game/plant';
import type { HousePart } from '../layout67/plan';
import { NOSS_BRIDGE } from '../layout67/nossShore';
import { NOSS_BERTH, berthAt } from '../layout67/nossShore';

export type Pt = readonly [number, number];
export type Ring = readonly Pt[];
export type Confidence = 'verified' | 'inferred' | 'guessed';

// ------------------------------------------------------------------ Sandquay's frame

/** The south-west corner of today's terrace (features.json), the origin of the yard's frame. */
const ORIGIN: Pt = [-295, 1109.2];
/** Along the road (bearing about 334°) and out towards the river (about 64°), unit vectors (e, n). */
const ALONG: Pt = (() => {
  const de = -339.1 - -295;
  const dn = 1201.2 - 1109.2;
  const l = Math.hypot(de, dn);
  return [de / l, dn / l];
})();
const OUT: Pt = [ALONG[1], -ALONG[0]];
/** Bearings (deg, clockwise from north) of the yard's two axes. */
export const SQ_ALONG_DEG = ((Math.atan2(ALONG[0], ALONG[1]) * 180) / Math.PI + 360) % 360;
export const SQ_OUT_DEG = (SQ_ALONG_DEG + 90) % 360;

/** A point in the yard's frame: s m along the road from the origin, c m out towards the river. */
export function sq(s: number, c: number): [number, number] {
  return [ORIGIN[0] + s * ALONG[0] + c * OUT[0], ORIGIN[1] + s * ALONG[1] + c * OUT[1]];
}

/** The yard's frame coordinates (s, c) of a point (e, n). */
export function sqOf(e: number, n: number): [number, number] {
  const de = e - ORIGIN[0];
  const dn = n - ORIGIN[1];
  return [de * ALONG[0] + dn * ALONG[1], de * OUT[0] + dn * OUT[1]];
}

/** A rectangle in the yard's frame, as a ring (e, n). */
export function sqRect(s0: number, s1: number, c0: number, c1: number): [number, number][] {
  return [sq(s0, c0), sq(s1, c0), sq(s1, c1), sq(s0, c1)];
}

/** The quay's face (c) along the yard: about 22.5 m out from the road, straight, as the c. 1960 sheet draws it. */
export const SQ_QUAY_C = 22.5;
/** The yard's level ground: from the road's edge to the quay, between these s (and round the north end). */
export const SQ_YARD = { s0: -17, s1: 104, c0: -0.5, north: 110 } as const;

/** The yard's outline (e, n), counter-clockwise: road side, the north end's rounded corner, the quay, the south end. */
export function yardRing(): [number, number][] {
  const { s0, s1, c0, north } = SQ_YARD;
  return [sq(s0, c0), sq(s1, c0), sq(north, 4), sq(north, 16), sq(s1, SQ_QUAY_C), sq(s0, SQ_QUAY_C)].reverse();
}

// ------------------------------------------------------------------ Buildings (in the data's own form)

/** A building in the data's form (src/app/geoLoader.ts), with its look (src/render/landmarks.ts) and its source. */
export interface Building67 {
  id: string;
  r: [number, number][];
  /** Base, eaves and top (m ODN); roof 'g' gabled along `d` (compass degrees), 'h' hipped, 'f' flat. */
  b: number;
  e?: number;
  t: number;
  s: 'g' | 'h' | 'f';
  d?: number;
  n: string | null;
  c: string | null;
  look: { walls: number; roof: number; win: 'none' | 'sash' | 'glazed' | 'tall' };
  source: string;
  confidence: Confidence;
}

const CREAM = 0xe9dfc0;
const RED_TILE = 0xa04a34;
const PINK = 0xd99d92;
const YELLOW = 0xd9bf6a;
const SHED_GREY = 0x8f918c;
const SHED_CREAM = 0xd8cfb2;
const IRON_GREY = 0x6d7275;
const RUBBLE = 0x857b6c;
const SLATE = 0x4a4743;

/**
 * The hotel: the long cream range of the postcard, three storeys under a red hipped roof, on the river side of the
 * road where the c. 1960 sheet has the yard's long range of offices and workshops (the hotel was made out of them);
 * and at its north end a flat-roofed wing (File 4: Mrs Wimbush waits on it, M4.roof at (-305.5, 1150), 10.5 m).
 */
export const HOTEL = { s0: -17, s1: 24, wing: 58, c0: 0.3, c1: 13, base: 3.7, eaves: 12.6, top: 15.9, wingTop: 10.5 } as const;

export const SANDQUAY_BUILDINGS: readonly Building67[] = [
  {
    id: 'hotel',
    r: sqRect(HOTEL.s0, HOTEL.s1, HOTEL.c0, HOTEL.c1),
    b: HOTEL.base,
    e: HOTEL.eaves,
    t: HOTEL.top,
    s: 'h',
    n: null,
    c: null,
    look: { walls: CREAM, roof: RED_TILE, win: 'sash' },
    source:
      'The yard\'s long range of offices and workshops along the road (the c. 1960 sheet), converted with the rest of the yard\'s offices and workshops to residential accommodation in 1958-61 (Devon survey; dartmarina.com/history, via the research report); "a long three-storey cream building with a red roof" (Simplon postcard, via the research report). (sandquay-o49) The hotel\'s main house is the building by the ferry, where it has run since 1961 (src/render/landmarks.ts dart-marina-hotel); this range, "old offices" when it came down in 2003-06, is drawn as part of the same conversion, which File 4 calls the hotel (A)',
    confidence: 'inferred',
  },
  {
    id: 'hotel-wing',
    r: sqRect(HOTEL.s1, HOTEL.wing, HOTEL.c0, HOTEL.c1),
    b: HOTEL.base,
    t: HOTEL.wingTop,
    s: 'f',
    n: null,
    c: null,
    look: { walls: CREAM, roof: 0x8d8a80, win: 'glazed' },
    source: 'A flat-roofed wing of the 1961 conversion, two storeys: guessed, so that File 4 has its flat roof (M4.roof, 10.5 m)',
    confidence: 'guessed',
  },
  {
    id: 'long-shed-grey',
    r: sqRect(58.6, 79.5, 0.3, 6.6),
    b: 3.3,
    e: 6.0,
    t: 7.5,
    s: 'g',
    d: SQ_ALONG_DEG,
    n: null,
    c: 'industrial',
    look: { walls: SHED_GREY, roof: IRON_GREY, win: 'none' },
    source: '"long grey and cream single-storey sheds" (Simplon postcard, via the research report); the service buildings of the conversion (Devon survey). Place inferred',
    confidence: 'inferred',
  },
  {
    id: 'long-shed-cream',
    r: sqRect(80, 100.5, 0.3, 6.6),
    b: 3.2,
    e: 5.8,
    t: 7.3,
    s: 'g',
    d: SQ_ALONG_DEG,
    n: null,
    c: 'industrial',
    look: { walls: SHED_CREAM, roof: IRON_GREY, win: 'none' },
    source: 'As the grey shed (Simplon postcard, via the research report). Place inferred',
    confidence: 'inferred',
  },
  {
    id: 'pink-shed',
    r: sqRect(77, 89, 8.2, 20.5),
    b: 3.2,
    e: 6.8,
    t: 10.2,
    s: 'g',
    d: SQ_OUT_DEG,
    n: null,
    c: 'industrial',
    look: { walls: PINK, roof: IRON_GREY, win: 'none' },
    source: 'A pink gabled shed lettered "…T MARINA" in red (Simplon postcard, via the research report); its gable to the river and its place are guessed',
    confidence: 'guessed',
  },
  {
    id: 'yellow-shed',
    r: sqRect(91, 101.5, 8.2, 18.5),
    b: 3.1,
    e: 6.2,
    t: 9.2,
    s: 'g',
    d: SQ_OUT_DEG,
    n: null,
    c: 'industrial',
    look: { walls: YELLOW, roof: IRON_GREY, win: 'none' },
    source: 'A yellow gabled shed (Simplon postcard, via the research report); place guessed',
    confidence: 'guessed',
  },
  {
    id: 'engine-house',
    r: sqRect(101.6, 108.4, 0.3, 8),
    b: 3.0,
    e: 6.6,
    t: 9.0,
    s: 'g',
    d: SQ_ALONG_DEG,
    n: null,
    c: 'industrial',
    look: { walls: RUBBLE, roof: SLATE, win: 'tall' },
    source: '"a tall masonry chimney beside a stone-and-brick engine house at the north end" (Simplon postcard, via the research report)',
    confidence: 'verified',
  },
];

/** The chimney beside the engine house: square, tapering, brick on a stone base (m ODN). */
export const CHIMNEY = { at: sq(105, 10.4), base: 3.0, top: 25, foot: 2.3, head: 1.5 } as const;

/** Two slipways from the yard into the river (yacht slips with a winch's rails), and a cradle with a boat on one. */
export const SLIPS: readonly { s: number; width: number; c0: number; c1: number; rails: boolean }[] = [
  { s: 70, width: 5.5, c0: SQ_QUAY_C - 0.2, c1: 35.4, rails: true },
  // look4 (V-20): the second slip's rails too, a cradle on them; its winch would stand inside the pink shed (index.ts).
  { s: 84, width: 6.5, c0: SQ_QUAY_C - 0.2, c1: 35.4, rails: true },
];

/** Laid-up yachts on the hard, on cradles (s, c, heading off the frame's out axis in degrees, length m). */
export const LAID_UP: readonly { s: number; c: number; turn: number; length: number; variant: number }[] = [
  { s: 61.5, c: 14.5, turn: 0, length: 9.5, variant: 0 },
  { s: 65.4, c: 13.8, turn: 4, length: 8.4, variant: 1 },
  { s: 74.5, c: 13.6, turn: -3, length: 9.0, variant: 2 },
  { s: 70, c: 29.5, turn: 0, length: 8.0, variant: 1 },
  { s: 84, c: 27.5, turn: 0, length: 10.5, variant: 3 }, // look4 (V-20): hauled up the second slip
];

/** The gangway from the quay to the marina's walkway, where File 4's Marshal sets out (M4.pontoon[0]). */
export const GANGWAY = { s: 49.2, c0: SQ_QUAY_C - 0.3, c1: 36.1, width: 1.8 } as const;

/** Bollards along the quay (s), and lamp standards on it (s, c). */
export const BOLLARDS: readonly number[] = [-12, -2, 8, 18, 30, 42, 56];
export const QUAY_LAMPS: readonly Pt[] = [
  [4, 21.2],
  [36, 21.2],
];

/** Dinghies upturned on the quay in front of the hotel (s, c, bearing off the along axis, length). */
export const DINGHIES: readonly { s: number; c: number; turn: number; length: number; colour: number }[] = [
  { s: 12, c: 17.2, turn: 8, length: 3.2, colour: 0xe8e4d8 },
  { s: 15.5, c: 17.6, turn: -5, length: 2.9, colour: 0x2f4f6f },
  { s: 52, c: 16.8, turn: 80, length: 3.4, colour: 0xc65a3a },
];

/** Where today's buildings go: the terrace of 2003-06 and the hotel's later block between it and the road (by centre). */
export const SANDQUAY_AREA: Ring = [sq(-24, -1.0), sq(115, -1.0), sq(115, 45), sq(-24, 45)];

// ------------------------------------------------------------------ the west side of Sandquay Road (agent sandquay-o49)

/**
 * Two flat-topped outlines of today's data on the bank west of Sandquay Road, drawn as the pitched ranges that stood
 * there by 1960 (docs/1967/sandquay.md, "The west side of the road"), by the mechanism of Kingswear's flat-topped houses
 * (src/render/layout67/plan.ts `kingswearParts`): a point inside each outline, its number, its parts. Drawing only for
 * the plans (the list of buildings, the numbers, the shelves cut behind houses and the people's plans are unchanged);
 * the roofs are in the grids, so a change is a bake. Neither is near File 4's ground (the yard is across the road).
 *
 * - 2886, at the foot of the College's ground where the road turns up to it: today's outline runs 44 m up a bank of one
 *   in two from the road, and its top (28 m) is the hill's, so it was drawn as a block of eight storeys facing the road.
 *   The six-inch sheet of about 1960 hatches only its first 20 m, on the level ground by the road (E); the 1947 air
 *   photograph (EAW007575) has low buildings there and nothing tall (E, for 1947). Drawn as two ranges of two storeys
 *   side by side on that level, under slate (A for the form, the height and the roofs).
 * - 3017, the upper of the two levels of terraces on the bank ("terraced housing was begun on the west side of
 *   Sandquay Road in the early 20th century and by the 1950s it had been built at two different levels": the Devon
 *   Historic Coastal and Market Towns Survey, E), 71 m long and 8.5 m deep, hatched on the sheet of about 1960 (E); the
 *   data had a flat-topped block 13 m high. Drawn as three blocks of the terrace, three storeys under slate, each a
 *   little lower than the last as its lane falls north (A).
 */
export const SANDQUAY_BLOCKS: readonly { at: Pt; k: number; what: string; parts: readonly HousePart[] }[] = [
  {
    at: [-380, 1180],
    k: 2886,
    what: 'the buildings at the foot of the College\'s ground: two ranges of two storeys side by side on the level by the road',
    parts: [
      { a: [-369.43, 1174.68], b: [-376.74, 1191.13], w: 9, base: 0.6, eaves: 6.2, roof: 'g', pitch: 35 },
      { a: [-377.66, 1171.02], b: [-384.97, 1187.47], w: 9, base: 0.6, eaves: 6.2, roof: 'g', pitch: 35 },
    ],
  },
  {
    at: [-348, 1114],
    k: 3017,
    what: 'the upper terrace on the bank west of Sandquay Road: three blocks of three storeys stepping down to the north',
    parts: [
      { a: [-335.18, 1081.97], b: [-343.67, 1103.5], w: 8.2, base: 1.5, eaves: 8.4, roof: 'g', pitch: 35 },
      { a: [-343.67, 1103.5], b: [-352.33, 1125.5], w: 8.2, base: 1.9, eaves: 8.4, roof: 'g', pitch: 35 },
      { a: [-352.33, 1125.5], b: [-360.82, 1147.03], w: 8.2, base: 0.6, eaves: 8.4, roof: 'g', pitch: 35 },
    ],
  },
];

// ------------------------------------------------------------------ Noss

/**
 * The shipyard at Noss as the six-inch sheet of about 1960 has it (docs/1967/noss.md; agent noss2), read to 2 or 3 m: the
 * works between the quay and the bank, the reclaimed yard north of it, the building berth on the point, eight buildings
 * up the bank, the south shed by the sidings, the jetty, and the slips at Lower Noss. The shore itself is the ground's
 * (src/render/layout67/nossShore.ts). Of today's data only the brick building at the works' north-west corner and the
 * offices' south-east end are kept; the rest is taken out by its place (LATER_AT, src/gull/view/era1967.ts).
 */
export interface NossShed {
  id: string;
  /** Centre (e, n), size along and across its ridge (m), the ridge's bearing (deg). */
  at: Pt;
  len: number;
  wid: number;
  bearing: number;
  /** Ground level under it and its eaves and ridge (m ODN). */
  base: number;
  eaves: number;
  ridge: number;
  walls: number;
  roof: number;
  confidence: Confidence;
  /** Brick with sash windows, or tarred boards; corrugated sheet if not given. */
  build?: 'brick' | 'boards';
  /** How many floors of windows a brick building has (1). */
  floors?: number;
  /** Which gable has the big doors: the end at -len/2 (-1) or at +len/2 (1), or none. */
  doors?: -1 | 1;
}

/**
 * The yard's buildings after docs/1967/noss.md. The plans are the sheet's (E, 2 to 3 m); that the works was gabled bays
 * side by side with their ends to the river, the largest and palest at the south-east end, and that the stores up the
 * bank were of black boarding, is the air photograph's of 1928 (39 years early); every height, colour and door is an
 * estimate, and so is which shop was which (the ids are labels).
 */
export const NOSS_SHEDS: readonly NossShed[] = [
  // The front, in the sheet's own frame: from (-226.4, 2074.4), u along the siding towards 139.8 degrees, v back from it.
  { id: 'works-front', at: [-215.1, 2069.5], len: 22, wid: 11, bearing: 139.8, base: 4.6, eaves: 8.2, ridge: 10.8, walls: 0x8a5445, roof: 0x54585b, confidence: 'inferred', build: 'brick' },
  { id: 'works-bay-1', at: [-190.4, 2067.5], len: 46, wid: 13, bearing: 49.8, base: 4.7, eaves: 9.0, ridge: 12.2, walls: 0x7c807d, roof: 0x575c5e, confidence: 'inferred', doors: -1 },
  { id: 'works-bay-2', at: [-180.9, 2058.5], len: 49, wid: 13, bearing: 49.8, base: 4.7, eaves: 9.0, ridge: 12.2, walls: 0x737775, roof: 0x4f5456, confidence: 'inferred', doors: -1 },
  { id: 'works-big-shed', at: [-169.0, 2043.7], len: 48, wid: 25, bearing: 49.8, base: 4.7, eaves: 12.2, ridge: 17.6, walls: 0x8c8e8a, roof: 0x9a9d9b, confidence: 'inferred', doors: -1 },
  { id: 'works-end', at: [-167.6, 2018.0], len: 17, wid: 16, bearing: 49.8, base: 4.6, eaves: 8.4, ridge: 11.4, walls: 0x6f7472, roof: 0x4c5254, confidence: 'inferred', doors: -1 },
  // The range along the old north shore, behind the court; the two ranges of the north arm, and its tail up the bank.
  { id: 'works-north-range', at: [-188.6, 2087.6], len: 34, wid: 11, bearing: 107, base: 5.0, eaves: 9.2, ridge: 12.0, walls: 0x737775, roof: 0x575c5e, confidence: 'inferred' },
  { id: 'works-north', at: [-155, 2101.2], len: 56, wid: 14, bearing: 18, base: 4.6, eaves: 11.0, ridge: 14.4, walls: 0x80837f, roof: 0x5f6466, confidence: 'inferred', doors: 1 },
  { id: 'works-north-east', at: [-143.9, 2090.5], len: 40, wid: 14, bearing: 18, base: 5.3, eaves: 9.8, ridge: 12.8, walls: 0x7c807d, roof: 0x5c6163, confidence: 'inferred', doors: 1 },
  { id: 'works-tail', at: [-134, 2073.6], len: 18, wid: 9, bearing: 107, base: 6.9, eaves: 10.4, ridge: 12.6, walls: 0x6f7472, roof: 0x4c5254, confidence: 'inferred' },
  // The south shed by the sidings: three ranges stepping down to the bay.
  { id: 'south-shed', at: [-92.6, 1919], len: 78, wid: 13, bearing: 7.5, base: 5.0, eaves: 11.5, ridge: 14.8, walls: 0x7e8282, roof: 0x666a6b, confidence: 'inferred', doors: 1 },
  { id: 'south-shed-middle', at: [-107, 1919], len: 42, wid: 16, bearing: 7.5, base: 4.2, eaves: 10.0, ridge: 13.6, walls: 0x8c8a82, roof: 0x5f6466, confidence: 'inferred', doors: 1 },
  { id: 'south-shed-west', at: [-121.5, 1916], len: 19, wid: 13, bearing: 7.5, base: 3.2, eaves: 7.8, ridge: 10.6, walls: 0x7e8282, roof: 0x5f6466, confidence: 'inferred' },
  // Up the bank: the rest of the offices' L (its south-east end is today's 3601), stores, the shop with the open pens
  // beside it (NOSS_PENS), two sheds by the railway, the shed by Noss Creek.
  { id: 'offices', at: [-135.2, 2027.5], len: 20, wid: 11.5, bearing: 36, base: 8.6, eaves: 16.4, ridge: 19.2, walls: 0x8a5445, roof: 0x54585b, confidence: 'inferred', build: 'brick', floors: 2 },
  { id: 'stores-1', at: [-106.2, 2034.6], len: 22, wid: 17.5, bearing: 41, base: 14.2, eaves: 18.8, ridge: 22.0, walls: 0x2d2b28, roof: 0x3f4244, confidence: 'inferred', build: 'boards', doors: -1 },
  { id: 'stores-2', at: [-84.2, 2026.8], len: 14, wid: 12.5, bearing: 40, base: 16.2, eaves: 20.2, ridge: 22.6, walls: 0x2d2b28, roof: 0x3f4244, confidence: 'inferred', build: 'boards', doors: -1 },
  { id: 'stores-3', at: [-106.8, 2002], len: 13, wid: 13, bearing: 139, base: 11.6, eaves: 16.4, ridge: 18.8, walls: 0x8a5445, roof: 0x54585b, confidence: 'inferred', build: 'brick' },
  { id: 'bank-shop', at: [-55.5, 2025.6], len: 20, wid: 12, bearing: 139, base: 12.6, eaves: 17.0, ridge: 19.8, walls: 0x85857f, roof: 0x5f6466, confidence: 'inferred', doors: -1 },
  { id: 'bank-shed-1', at: [-31.2, 1999], len: 24, wid: 12, bearing: 126, base: 13.1, eaves: 17.0, ridge: 19.8, walls: 0x7c7f7d, roof: 0x5f6466, confidence: 'inferred', doors: -1 },
  { id: 'bank-shed-2', at: [-46, 1978], len: 25, wid: 11, bearing: 126, base: 13.1, eaves: 16.6, ridge: 19.2, walls: 0x85857f, roof: 0x54585b, confidence: 'inferred', doors: -1 },
  { id: 'creek-shed', at: [-41, 2068], len: 30, wid: 21, bearing: 15, base: 3.4, eaves: 9.4, ridge: 12.6, walls: 0x85857f, roof: 0x60656a, confidence: 'inferred', doors: 1 },
  // The time office on the point, and the store at Lower Noss.
  { id: 'jetty-hut', at: [-245, 2103], len: 12, wid: 9, bearing: 90, base: 3.8, eaves: 6.8, ridge: 8.6, walls: 0x8a5445, roof: 0x54585b, confidence: 'inferred', build: 'brick' },
  { id: 'lower-noss-store', at: [-205.5, 1753], len: 9, wid: 8, bearing: 10, base: 4.6, eaves: 8.6, ridge: 10.4, walls: 0x2d2b28, roof: 0x3f4244, confidence: 'inferred', build: 'boards', doors: -1 },
];

/** The open bays beside the bank's shop on the sheet: walls 1.9 m high round and between them, open to the sky (E). */
export const NOSS_PENS = { at: [-70, 2013] as Pt, bearing: 49, bays: 4, bay: 5.4, deep: 16, base: 13.1, high: 1.9 } as const;

/** Whether (e, n) is in the pens. */
function nossPensAt(e: number, n: number, margin: number): boolean {
  const [de, dn, t] = [e - NOSS_PENS.at[0], n - NOSS_PENS.at[1], (NOSS_PENS.bearing * Math.PI) / 180];
  if (Math.abs(de) + Math.abs(dn) > 40) return false;
  const a = de * Math.sin(t) + dn * Math.cos(t);
  const c = de * Math.cos(t) - dn * Math.sin(t);
  return Math.abs(a) <= (NOSS_PENS.bays * NOSS_PENS.bay) / 2 + margin && Math.abs(c) <= NOSS_PENS.deep / 2 + margin;
}

/** The bridge's stone and its span: the point `s` m along it from its east end, and what is solid of the span (air under). */
export function bridgeAt(s: number, c = 0): Pt {
  const [ue, un] = [NOSS_BRIDGE.west[0] - NOSS_BRIDGE.east[0], NOSS_BRIDGE.west[1] - NOSS_BRIDGE.east[1]];
  const l = Math.hypot(ue, un);
  return [NOSS_BRIDGE.east[0] + (ue / l) * s + (un / l) * c, NOSS_BRIDGE.east[1] + (un / l) * s - (ue / l) * c];
}
export const NOSS_BRIDGE_LENGTH = Math.hypot(NOSS_BRIDGE.west[0] - NOSS_BRIDGE.east[0], NOSS_BRIDGE.west[1] - NOSS_BRIDGE.east[1]);
/** How high the bridge's parapets stand over its deck, and how thick they are (m). */
export const NOSS_PARAPET = { high: 1.1, thick: 0.3 } as const;
export function nossSpanBoxes(): { e: number; n: number; heading: number; hx: number; hz: number; h0: number; h1: number }[] {
  const B = NOSS_BRIDGE;
  const heading = Math.atan2(B.west[0] - B.east[0], B.west[1] - B.east[1]);
  const mid = (B.from + B.to) / 2;
  const hz = (B.to - B.from) / 2;
  const box = (c: number, hx: number, h0: number, h1: number) => {
    const [e, n] = bridgeAt(mid, c);
    return { e, n, heading, hx, hz, h0, h1 };
  };
  const o = B.width / 2 - NOSS_PARAPET.thick / 2;
  return [
    box(0, B.width / 2, B.deck - B.thick, B.deck),
    ...[-1, 1].map((k) => box(k * o, NOSS_PARAPET.thick / 2, B.deck, B.deck + NOSS_PARAPET.high)),
  ];
}

/** Is (e, n) under one of the works' sheds, or within `margin` m of its walls? (No tree is planted there.) */
export function nossShedAt(e: number, n: number, margin = 2): boolean {
  if (nossPensAt(e, n, margin)) return true;
  return NOSS_SHEDS.some((s) => {
    // (loadtime) Plainly too far for it to be under this shed: no angle worked (every tree asks this of every shed).
    if (Math.abs(e - s.at[0]) + Math.abs(n - s.at[1]) > s.len + s.wid + 3 * margin) return false;
    const t = (s.bearing * Math.PI) / 180;
    const de = e - s.at[0];
    const dn = n - s.at[1];
    const a = de * Math.sin(t) + dn * Math.cos(t);
    const c = de * Math.cos(t) - dn * Math.sin(t);
    return Math.abs(a) <= s.len / 2 + margin && Math.abs(c) <= s.wid / 2 + margin;
  });
}

/**
 * The yard's own ground at Noss: cinders and ash, from the quay to the foot of the bank, over the reclaimed yard north of
 * the works and round the south shed (the 1967 layout's area 'noss-works', src/render/layout67/plan.ts).
 */
export const NOSS_GROUND: Ring = [
  // (The river's side a few metres past the wall's face, so that the paint's soft edge falls in the water, not on the quay.)
  [-270, 2121], [-269, 2087], [-249, 2067.5], [-217, 2031.6], [-202, 2016], [-180, 1993], [-161, 1976.5], [-149, 1971.5],
  [-139, 1942], [-136, 1908], [-116, 1897], [-104, 1886], [-82, 1880], [-66, 1912], [-65, 1944], [-74, 1964], [-90, 1977], [-118, 1985],
  [-142, 2002], [-150, 2030], [-140, 2060], [-124, 2066], [-110, 2076], [-111, 2132], [-128, 2148], [-150, 2149], [-190, 2156], [-222, 2172], [-243, 2133],
];

/** The building berth on the point (E for its place, A that it was one: docs/1967/noss.md), whose cut is the ground's. */
export { NOSS_BERTH, berthAt, berthTop } from '../layout67/nossShore';
export const NOSS_SLIPS: readonly { from: Pt; to: Pt; width: number; hull: boolean }[] = [{ from: NOSS_BERTH.head, to: berthAt(NOSS_BERTH.toe, 0), width: NOSS_BERTH.width, hull: true }];

/**
 * A steel hull on the berth in red lead, plated, no superstructure yet, bow up the berth (a ship is launched stern
 * first), on keel blocks 1.3 m over the ways, `from`..`from + length` metres down it. The yard built tugs of 28 m,
 * ferries and lightvessels of 40 m (the National Historic Ships' register): a hull of 36 m is of that kind. Unsourced
 * for June 1967 (A). No name on her.
 */
export const NOSS_HULL = { length: 36, beam: 8.2, depth: 4.0, from: 8, blocks: 1.3 } as const;

/**
 * The yard's plant (src/gull/game/plant.ts draws and makes solid each of them from these figures; docs/1967/noss.md):
 * - the derrick beside the berth, as the photograph of 1928 has it (a tall guyed mast, its lattice boom raking over the
 *   hull): E for 1928, A that it stood in 1967; mast 26 m, on the reclaimed yard, its guys clear of the berth;
 * - a portal crane on rails along the quay, between the wall and the siding (the sheet of about 1904 letters "Quay
 *   Cranes" here; a luffing jib on a portal is the kind of the 1950s and 1960s): A;
 * - a steam crane on the quay's siding (the apprentice's memoir: "steam cranes on rails"): A for its place;
 * - the sheerlegs on the point, leaning out over the jetty (the memoir: a fixed sheerlegs said to lift 100 tons): A for
 *   its place and its height.
 * Bases are the ground under each (m ODN) as the game draws it.
 */
export const NOSS_PLANT: readonly Machine[] = [
  {
    kind: 'derrick', id: 'noss-derrick', at: [-228, 2132], base: 3.3, mast: 26, boom: 24, slew: 190, luff: 51,
    guys: [[70, 24], [20, 24], [318, 16], [118, 24]], hook: 9, load: 'frame', paint: 0x262626,
  },
  {
    kind: 'jib-crane', id: 'noss-portal-crane', at: [-218.6, 2044.5], base: 3.9, rails: 138.4, gauge: 6, portal: 6, tower: 8,
    slew: 222, jib: 20, luff: 48, house: [3.4, 5.0, 3.0], hook: 4, load: 'plate', paint: 0x5c6466, housePaint: 0x8a8d84,
  },
  {
    kind: 'jib-crane', id: 'noss-steam-crane', at: [-186, 2016.9], base: 4.0, rails: 139, gauge: 1.435, portal: 0, tower: 0,
    slew: 232, jib: 13, luff: 30, house: [2.8, 3.8, 2.6], steam: true, hook: 0.5, paint: 0x7c3523, housePaint: 0x2a2a28,
  },
  {
    kind: 'sheerlegs', id: 'noss-sheerlegs', at: [-262.3, 2095], base: 3.8, toward: 268, height: 28, reach: 15, spread: 5, back: 17,
    hook: 2, paint: 0x7a3524,
  },
];

/**
 * The yard's lines (drawing only: nothing runs on them), on the sheet's course (E): the siding from the branch round the
 * south shed and along the quay to the point (it opened in 1929), its curve into the works, the line up the reclaimed
 * yard; and the portal crane's rails (A).
 */
export const NOSS_RAILS: readonly { line: readonly Pt[]; gauge: number }[] = [
  { line: [[-81, 1888], [-74, 1905], [-70.5, 1922], [-70, 1942], [-73, 1954], [-80, 1965], [-92, 1973.5], [-106, 1977.5], [-122, 1981.5], [-140, 1987], [-154, 1991.5], [-164, 1997.5], [-180, 2010.5], [-200, 2033], [-222, 2058], [-243, 2082], [-259, 2100]], gauge: 1.435 },
  { line: [[-232, 2069.5], [-239.5, 2080], [-240.5, 2088], [-236, 2094.5], [-228, 2099.5], [-219.5, 2102]], gauge: 1.435 },
  { line: [[-169.5, 2103], [-164.5, 2119], [-164.5, 2130], [-170, 2139.5], [-181, 2146.5]], gauge: 1.435 },
  { line: [[-238.6, 2067], [-198.6, 2022]], gauge: 6 },
];

/** The jetty on the point's river face: timber on piles, its line and how wide it is (the sheet's "Jetty"). */
export const NOSS_JETTY: { line: readonly Pt[]; width: number; deck: number } = { line: [[-271, 2040], [-271.5, 2119]], width: 9, deck: 3.9 };

/**
 * The slips at Lower Noss: two groups of narrow ways across the foreshore on the sheet, from the bank out to low water
 * (E); timber on concrete, for launches and yachts (A). Drawing only: a gull stands on the mud under them.
 */
export const LOWER_NOSS_SLIPS: readonly { from: Pt; to: Pt }[] = [
  ...[1788, 1779, 1768, 1754, 1733].map((n) => ({ from: [-221, n] as Pt, to: [-253, n] as Pt })),
  ...[1708, 1698, 1686, 1673].map((n) => ({ from: [-215, n + 7] as Pt, to: [-252, n] as Pt })),
];

// ------------------------------------------------------------------ the south apron as a boatyard's hard (agent afloat2)

/**
 * Gull Britannia (agent afloat2; the third review, T-9: "Sandquay ... reads as a modern car park"): the apron south of
 * the yard, between the Higher Ferry's slip and the Ferry Office, as the marina's hard in June 1967: boats ashore on
 * cradles, a hull under a tarpaulin, masts on trestles, a stack of dinghies, oil drums and timber; a few cars against
 * the buildings, not in rows (src/render/layout67/carparks.ts). All of it guessed (docs/1967/moorings.md, Sandquay): a
 * yacht marina of 1965 on a shipyard's old ground had its winter hard here or at the north end (dartmarina.com: "a
 * hard-standing winter boat storage area" at the north end until 2003). Solid after a bake (the yard group is fixed
 * scenery), the same on both presets; it keeps 3 m off the footway along the quay, where people walk.
 *
 * A frame on the apron's island between its service aisles: u metres along it (bearing 340°), v across (towards 070°).
 */
export const APRON = { at: [-252.5, 1013] as Pt, bearingDeg: 340 } as const;

/** A point on the apron: u m along it, v across. */
export function apron(u: number, v: number): [number, number] {
  const a = (APRON.bearingDeg * Math.PI) / 180;
  return [APRON.at[0] + Math.sin(a) * u + Math.cos(a) * v, APRON.at[1] + Math.cos(a) * u - Math.sin(a) * v];
}

/** Boats ashore: on a cradle (her keel on blocks, legs under her bilges), or under a tarpaulin; by the fleet's types. */
export const APRON_BOATS: readonly { u: number; v: number; turn: number; type: string; length: number; tarp?: boolean }[] = [
  { u: -9, v: -1.2, turn: 3, type: 'cutter-black', length: 9 },
  { u: 1.5, v: -1.6, turn: -4, type: 'launch-green', length: 7.5 },
  { u: 10.5, v: -0.8, turn: 2, type: 'dayboat-blue', length: 6.5, tarp: true },
];
/** Masts and spars on two trestles: u from, u to, v. */
export const APRON_SPARS = { u0: -6, u1: 5, v: 3.4, count: 3 } as const;
/** A stack of dinghies upside down on chocks (u, v, how many). */
export const APRON_DINGHIES = { u: 18.5, v: 1.2, count: 3 } as const;
/** Oil drums in a huddle (u, v of each). */
export const APRON_DRUMS: readonly [number, number][] = [[7.5, 3.6], [8.2, 4.3], [8.9, 3.5], [7.7, 2.8], [-14.5, 2.4], [-13.8, 3.1]];
/** Timber in a stack on bearers (u, v, length along u). */
export const APRON_TIMBER = { u: -17, v: -1.4, length: 4 } as const;

/**
 * Gull Britannia (agent look4; the fifth review, V-20: "Sandquay's yard is a bare grey plain"): the yard at work, all
 * guessed. On the apron's west side a working boat under repair with staging along her, planking and timber; on its
 * east side a mobile crane, a yacht waiting on her cradle and a dinghy on trestles being painted. In the north yard a
 * derrick by the engine house, drums and a timber stack between the gabled sheds, whose river doors stand open.
 * Nothing new comes south of s 77 or nearer the road than c 8 in the yard: File 4 plays between the wing's roof
 * (s 41, c 8) and S-197's berth, and its guards look along that line (tests/gull/m4pilot.ts flies it on twenty seeds).
 * On the apron it keeps 3 m off the quay's footway (v 13) and off the gull's eye in the review's picture (u -11, v 4).
 */
export const APRON_WORK = {
  /** A working boat under repair on blocks, staging along both her sides. */
  repair: { u: 4, v: -8, turn: 2, type: 'crabber-blue', length: 10 },
  /**
   * (sandquay-o49, D48) Sawn planking for her stacked on bearers (u, v, layers). It was steel plate, which is a
   * shipyard's: the record has the steel work moved to Noss in 1958 and Sandquay a yacht marina (docs/1967/sandquay.md).
   */
  planking: { u: -4.5, v: -6.2, count: 9 },
  /** Timber baulks on bearers. */
  baulks: { u: 15.5, v: -7.2, length: 5 },
  /** A hand cart with a coil of rope, beside the cutter. */
  cart: { u: -8.6, v: 1.7 },
  /** A yacht on her cradle, waiting for the crane. */
  waiting: { u: 9, v: 9.4, turn: -3, type: 'sloop-white', length: 8 },
  /** A mobile crane: her chassis along u, her jib raised over the waiting yacht (drawing only). */
  crane: { u: 25, v: 8.6, jib: 12, rise: 34 },
  /** A dinghy the right way up on trestles. */
  trestles: { u: -6.5, v: 9.2 },
} as const;

/** The north yard at work (yard frame s, c). */
export const YARD_WORK = {
  /** A derrick by the engine house: its mast a post for the bake, its jib drawing only. */
  derrick: { s: 104.3, c: 17.6, mast: 13, jib: 14, rise: 40, toward: [86, 27] as Pt },
  /** Drums on the yard between the yellow shed and the chimney. */
  drums: [[102.6, 12.8], [102.7, 13.5], [102.4, 14.2], [103.2, 13.1]] as readonly [number, number][],
  /** Timber stacked between the pink and the yellow shed, out towards the quay. */
  timber: { s: 90, c0: 9.5, c1: 17.5 },
} as const;
