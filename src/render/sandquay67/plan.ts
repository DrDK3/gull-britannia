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
 * Philip & Son's yard at Noss, from the c. 1960 sheet (docs/1967/creek.md): the works' big building between the quay
 * and the bank at the north end (about e -225..-127, n 2010..2133), a wing running north from it towards Noss Creek,
 * small buildings up the bank to the east, a large shed to the south beside the sidings (e -130..-83, n 1883..1966) and
 * the jetty at Higher Noss Point. The sheet's "Slips" by Lower Noss Point (n 1690-1810) lie on a wooded slope in
 * today's ground and are not drawn. Kept from today's data: the brick hall (noss-philip-hall, src/render/landmarks.ts)
 * and the small brick buildings about it.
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
}

/**
 * The works in corrugated iron on its level ground (3.5-6 m), after docs/1967/noss.md. The main building is a row of
 * gabled bays side by side along the quay, their ridges running back from it and their gable ends, with the big doors,
 * towards the quay and the building berth, as the air photograph of 1928 has them (Historic England, EPW024184); the
 * row's footprint, stepped at its back, is the six-inch sheet's of about 1960 (E). The largest bay, at the south-east
 * end, is roofed in pale sheeting and the lower bays north-west of it in dark (the photograph, 39 years early: A for
 * 1967). A wing runs north; the south shed is a long range by the sidings and a wider one on its river side; two
 * long black timber sheds up the bank (the photograph); a shed by Noss Creek and a hut at the jetty's root. Every
 * height and every colour is an estimate, and so is which shop was which (the ids are labels).
 */
export const NOSS_SHEDS: readonly NossShed[] = [
  // The row of bays, in a frame along the quay's front (from (-222, 2073), u towards 139 degrees, v back towards 49).
  { id: 'works-bay-1', at: [-204.3, 2077.8], len: 29, wid: 12, bearing: 49, base: 4.6, eaves: 8.4, ridge: 11.2, walls: 0x6f7472, roof: 0x4c5254, confidence: 'inferred' },
  { id: 'works-bay-2', at: [-191.2, 2072.6], len: 42, wid: 13, bearing: 49, base: 4.7, eaves: 9.0, ridge: 12.2, walls: 0x7c807d, roof: 0x575c5e, confidence: 'inferred' },
  { id: 'works-bay-3', at: [-182.7, 2062.8], len: 42, wid: 13, bearing: 49, base: 4.7, eaves: 9.0, ridge: 12.2, walls: 0x737775, roof: 0x4f5456, confidence: 'inferred' },
  { id: 'works-bay-4', at: [-172.5, 2051.1], len: 42, wid: 18, bearing: 49, base: 4.7, eaves: 9.8, ridge: 13.8, walls: 0x7e8282, roof: 0x5c6163, confidence: 'inferred' },
  { id: 'works-big-shed', at: [-163.2, 2031.3], len: 30, wid: 24, bearing: 49, base: 4.7, eaves: 12.2, ridge: 17.6, walls: 0x8c8e8a, roof: 0x9a9d9b, confidence: 'inferred' },
  { id: 'works-north', at: [-135, 2095], len: 56, wid: 18, bearing: 170, base: 5, eaves: 11.6, ridge: 15.6, walls: 0x80837f, roof: 0x5f6466, confidence: 'inferred' },
  { id: 'south-shed', at: [-92.5, 1926], len: 80, wid: 15, bearing: 0, base: 5.2, eaves: 11.5, ridge: 15, walls: 0x7e8282, roof: 0x666a6b, confidence: 'inferred' },
  { id: 'south-shed-west', at: [-113.5, 1920], len: 26, wid: 34, bearing: 90, base: 3.4, eaves: 9.5, ridge: 14.5, walls: 0x8c8a82, roof: 0x5f6466, confidence: 'inferred' },
  // The long black timber sheds up the bank (the photograph of 1928); tarred boarding, dark roofs.
  { id: 'stores-1', at: [-107.5, 2040], len: 18, wid: 16, bearing: 139, base: 14.2, eaves: 18.6, ridge: 21.4, walls: 0x2d2b28, roof: 0x3f4244, confidence: 'inferred' },
  { id: 'stores-2', at: [-84.5, 2031.5], len: 15, wid: 13, bearing: 139, base: 16.2, eaves: 20.2, ridge: 22.6, walls: 0x2d2b28, roof: 0x3f4244, confidence: 'inferred' },
  { id: 'creek-shed', at: [-41, 2071], len: 30, wid: 20, bearing: 15, base: 3.4, eaves: 8.4, ridge: 11.6, walls: 0x85857f, roof: 0x60656a, confidence: 'inferred' },
  { id: 'jetty-hut', at: [-245, 2105], len: 10, wid: 10, bearing: 139, base: 3.2, eaves: 6.2, ridge: 8, walls: 0x8a5445, roof: 0x54585b, confidence: 'inferred' },
];


/** Is (e, n) under one of the works' sheds, or within `margin` m of its walls? (No tree is planted there.) */
export function nossShedAt(e: number, n: number, margin = 2): boolean {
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
 * The works' level ground at Noss: cinders and ash from the quay to the foot of the bank, and round the south shed
 * (the 1967 layout's area 'noss-works', src/render/layout67/plan.ts). Its edge keeps to ground of about 3 m and over.
 */
export const NOSS_GROUND: Ring = [
  [-262, 2138],
  [-262, 2098],
  [-254, 2088],
  [-254, 2038],
  [-232, 2030],
  [-220, 2020],
  [-205, 2010],
  [-180, 2000],
  [-160, 1990],
  [-150, 1980],
  [-134, 1968],
  [-126, 1900],
  [-110, 1886],
  [-80, 1882],
  [-80, 1972],
  [-118, 1985],
  [-140, 2010],
  [-146, 2040],
  [-135, 2062],
  [-112, 2075],
  [-112, 2105],
  [-124, 2146],
  [-230, 2146],
];

/**
 * The building berth at the north-west end, as the air photograph of 1928 has it (a steel hull on a berth in the open
 * by the point, inside a forest of staging, a tall derrick beside it) and the six-inch sheet of about 1960 hints (two
 * parallel lines along the shore from the jetty's root): E for the place, A for June 1967. On today's ground the berth
 * runs from the works' front straight out to the corner of the quay (bearing 229), its ways at 1 in 40 to the quay's
 * edge (`dry`, m along it) and then at 1 in 10 under the water to their toe. `from` is the berth's head, `to` the toe.
 */
export const NOSS_BERTH = { head: [-215, 2062] as Pt, bearing: 229, dry: 50, toe: 86, width: 12, top: 4.7 } as const;
/** The ways' top (m ODN) `s` metres down the berth from its head. */
export function berthTop(s: number): number {
  const B = NOSS_BERTH;
  return s <= B.dry ? B.top - s / 40 : B.top - B.dry / 40 - (s - B.dry) / 10;
}
/** A point of the berth: `s` m down it, `c` m to its right (towards the point and the derrick). */
export function berthAt(s: number, c: number): [number, number] {
  const t = (NOSS_BERTH.bearing * Math.PI) / 180;
  return [NOSS_BERTH.head[0] + Math.sin(t) * s + Math.cos(t) * c, NOSS_BERTH.head[1] + Math.cos(t) * s - Math.sin(t) * c];
}
export const NOSS_SLIPS: readonly { from: Pt; to: Pt; width: number; hull: boolean }[] = [{ from: NOSS_BERTH.head, to: berthAt(NOSS_BERTH.toe, 0), width: NOSS_BERTH.width, hull: true }];

/**
 * A steel hull on the berth in red lead, plated, no superstructure yet, bow up the berth (a ship is launched stern
 * first), on keel blocks 1.3 m over the ways, `from`..`from + length` metres down it. The firm built coasters, tugs,
 * ferries and lightvessels in the 1960s (Wikipedia, "Philip and Son", via docs/1967/creek.md): a hull of 36 m is of
 * that kind. Unsourced for June 1967 (A). No name on her.
 */
export const NOSS_HULL = { length: 36, beam: 8.2, depth: 4.0, from: 6, blocks: 1.3 } as const;

/**
 * The yard's plant (src/gull/game/plant.ts draws and makes solid each of them from these figures; docs/1967/noss.md):
 * - the derrick on the point beside the berth, as the photograph of 1928 has it (a tall guyed mast, its lattice boom
 *   raking over the hull): E for 1928, A that it stood in 1967; mast 26 m;
 * - a portal crane on rails along the berth's other side (a lattice tower on a four-legged portal, a luffing jib): the
 *   kind a yard of the 1950s and 1960s put beside a berth; A;
 * - a steam crane on the quay's siding (the apprentice's memoir: "steam cranes on rails"), slewed out over the quay
 *   wall to a lighter; A for its place;
 * - the sheerlegs on the river face by the jetty (the memoir: a fixed sheerlegs said to lift 100 tons), leaning out
 *   over the jetty: A for its place and its height.
 * Bases are the ground under each (m ODN) as the game draws it.
 */
export const NOSS_PLANT: readonly Machine[] = [
  {
    kind: 'derrick', id: 'noss-derrick', at: [-246.2, 2052.1], base: 3.6, mast: 26, boom: 24, slew: 114, luff: 54,
    guys: [[49, 20], [4, 20], [274, 14], [229, 15]], hook: 9, load: 'frame', paint: 0x262626,
  },
  {
    kind: 'jib-crane', id: 'noss-portal-crane', at: [-221.6, 2039.1], base: 4.1, rails: 229, gauge: 6, portal: 6, tower: 8,
    slew: 319, jib: 20, luff: 45, house: [3.4, 5.0, 3.0], hook: 13, load: 'plate', paint: 0x5c6466, housePaint: 0x8a8d84,
  },
  {
    kind: 'jib-crane', id: 'noss-steam-crane', at: [-196, 2008.6], base: 3.8, rails: 111, gauge: 1.435, portal: 0, tower: 0,
    slew: 206, jib: 13, luff: 38, house: [2.8, 3.8, 2.6], steam: true, hook: -1.5, paint: 0x7c3523, housePaint: 0x2a2a28,
  },
  {
    kind: 'sheerlegs', id: 'noss-sheerlegs', at: [-253, 2092], base: 3.3, toward: 270, height: 28, reach: 11, spread: 5, back: 22,
    hook: 2, paint: 0x7a3524,
  },
];

/** The quay wall along the yard's river face south-east of the berth, on today's shore: its line and coping (m ODN). */
export const NOSS_QUAY: { line: readonly Pt[]; coping: number } = {
  line: [[-252, 2033], [-240, 2027], [-228, 2019.5], [-216, 2011.5], [-204, 2003], [-192, 1999], [-180, 1996], [-168, 1990], [-156, 1979], [-146, 1970]],
  coping: 3.9,
};

/**
 * The yard's sidings (drawing only: nothing runs on them): the quay's line along the wall, the portal crane's rails
 * along the berth, and the curve into the works' front, as the sheet of about 1960 has a line inside the quay (E).
 */
export const NOSS_RAILS: readonly { line: readonly Pt[]; gauge: number }[] = [
  { line: [[-232, 2026], [-222, 2020.2], [-210, 2014], [-196, 2008.6], [-186, 2005.5], [-174, 2001.5], [-162, 1995], [-150, 1984.5]], gauge: 1.435 },
  { line: [berthAt(-2, -13), berthAt(36, -13)], gauge: 6 },
];

/** The jetty at Higher Noss Point (the sheet's "Jetty"): timber on piles. */
export const NOSS_JETTY: readonly Pt[] = [
  [-262, 2045],
  [-272, 2140],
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
