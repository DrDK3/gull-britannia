/**
 * Dartmouth station's landing as it was in June 1967 (D85; docs/1967/landmarks4.md): the station's own jetty out from
 * the quay at the building's south end, the steel bridge of 1928 down from it, and the covered timber pontoon of about
 * 1889 at its foot, lying north and south. Today's Town Jetty, an arm and a head 108 m long, is of 1986 and is not
 * drawn.
 *
 * The record: the 25-inch sheet of about 1904 and the six-inch National Grid sheet of about 1960 (the National Library
 * of Scotland's tiles, resampled into the game's frame by tools/kingswear/sheet.py; the station's outline on them lies
 * on today's within a metre) both show a link about 4 m wide running east from the road along the building's south
 * end and, at its end, a pontoon about 21 m by 10 m whose middle lies at (-251.3, 357.0) on the first and (-253.6,
 * 358.2) on the second. Wikipedia (Dartmouth railway station) gives the jetty 13 ft 6 in by 78 ft and the pontoon 70 ft
 * by 30 ft: 4.1 by 23.8 m and 21.3 by 9.1 m, the jetty's length counted from the road.
 *
 * Estimates (E) and assumptions (A): the quay is today's (A) (the Embankment was carried out over the jetty's inner end in 1986), so the
 * fixed jetty is the 3.6 m of it beyond today's quay edge and the 1928 bridge the 10 m between that and the pontoon;
 * the pontoon's bearing (4 degrees, the quay's: E); the bridge's width (4 m: E); the stage's roof 3.1 m over its
 * deck, pitched (D45, A: the 1928 photograph shows a barrel roof, nothing read shows the 1960s).
 *
 * Pure figures: no three.js, no DOM. The drawing is src/gull/view/river1967.ts (piers1967) and src/render/pontoons.ts.
 */

/** The pontoon's deck over the water (m): src/render/pontoons.ts PONTOON.floatDeck, which draws it. */
export const STATION_DECK_OVER_WATER = 0.42;

const DEG = Math.PI / 180;
const BEARING = 4 * DEG;
const ue = Math.sin(BEARING);
const un = Math.cos(BEARING);

const CENTRE: [number, number] = [-251.6, 357.2];
const LENGTH = 21.3;
const WIDTH = 9.1;
/** The jetty's and the bridge's middle line (n), and where they meet (e). */
const LINE_N = 358.3;
const JETTY_ROOT_E = -269.2;
const JETTY_END_E = -265.6;

/** Where on the line n = LINE_N a point lies `across` m east of the pontoon's middle line (its own frame). */
function onLineAcross(across: number): [number, number] {
  // across = (e - ce) cos b - (n - cn) sin b
  const e = CENTRE[0] + (across + (LINE_N - CENTRE[1]) * ue) / un;
  return [e, LINE_N];
}

export const STATION_PIER = {
  pontoon: {
    centre: CENTRE,
    bearing: BEARING,
    length: LENGTH,
    width: WIDTH,
    /** Its middle line, south end to north end. */
    line: [
      [CENTRE[0] - (ue * LENGTH) / 2, CENTRE[1] - (un * LENGTH) / 2],
      [CENTRE[0] + (ue * LENGTH) / 2, CENTRE[1] + (un * LENGTH) / 2],
    ] as [number, number][],
    /** The roof's eaves over the deck (m). */
    roof: 3.1,
  },
  /** The fixed jetty on timber piles, from just inside today's quay edge (-268.8 at this line) out. */
  jetty: { line: [[JETTY_ROOT_E, LINE_N], [JETTY_END_E, LINE_N]] as [number, number][], width: 4.1 },
  /** The steel bridge: from the jetty's end down to the pontoon's deck, 0.6 m in from its west side. */
  bridge: { shore: [JETTY_END_E, LINE_N] as [number, number], pontoon: onLineAcross(-WIDTH / 2 + 0.6), width: 4 },
  /** The jetty's deck (m ODN): src/render/pontoons.ts PONTOON.fixedDeck, which draws it. */
  jettyDeck: 3.0,
  /** The middle line of the jetty and the bridge (n). */
  lineN: LINE_N,
  /** A point (e, n) `across` m east of the pontoon's middle line and `along` m north of its middle. */
  at(along: number, across: number): [number, number] {
    return [CENTRE[0] + ue * along + un * across, CENTRE[1] + un * along - ue * across];
  },
} as const;
