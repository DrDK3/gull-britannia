/**
 * Gull Britannia: (the lead, O-43; owner, 14 Dec 2026: "Please have a Russian folk band in the park band stand") the
 * garrison's folk ensemble on the bandstand in Royal Avenue Gardens (src/render/landmarks67/bandstand.ts): five of the
 * ranks in field shirts and side caps, facing the steps and the lawn, with two balalaikas, a bayan (the button
 * accordion), a contrabass balalaika stood on its spike and a tambourine.
 *
 * A fixed plan, as the lookouts are (./lookouts.ts): no draw of any stream, the same five on both presets, and after
 * everyone else among the street's standing people, so that nobody else's place in the list moves. They stand on the
 * bandstand's own floor, which the bake holds as a solid block from the ground to the roof (a height grid has one
 * height a cell), so a gull never comes among them: it lands on the roof over their heads, and they play on
 * (src/gull/game/townsfolk.ts NATURES 'band'). The band is on in free flight and in File 1
 * (src/gull/game/folkBand.ts); every other file's ground clears the bandstand (./crowd.ts missionGround).
 *
 * What they play is in src/gull/app/sound/score.ts ('folk'): a tune of the game's own in the manner of such bands,
 * which gets faster each time round. Nothing of any known tune.
 */
import { BANDSTAND } from '../landmarks67/bandstand';
import type { PropId } from './crowd';

// ./crowd.ts takes the bandstand's ground from here (FILE_GROUND), so nothing of its values is read here: these
// are its DO.fish (both hands forward), DO.hold (the right hand forward) and LOOK.garrison, held by the band's test.
const BOTH_HANDS = 6;
const ONE_HAND = 7;
const GARRISON_LOOK = 4;

const DEG = Math.PI / 180;

export const BAND = {
  at: BANDSTAND.at,
  /** The bandstand's floor (m ODN): the ground at its middle (3.14) and the plinth (1.1) and boards (0.04) on it. */
  floor: 4.28,
  /** The way they face (compass): the steps and the lawn, south-west. */
  facing: 225 * DEG,
  /** Heard from this far (m), and at its full level within `full` m. */
  earshot: 110,
  full: 14,
  /** A file's ground of this radius about the bandstand clears them (m): inside its own plinth. */
  clear: 3.5,
} as const;


export interface Bandsman {
  id: string;
  /** Where he stands in the band's own frame (m): `fore` towards the steps, `right` to the band's own right. */
  fore: number;
  right: number;
  /** Turned this much from the band's facing (rad, clockwise). */
  turn: number;
  act: number;
  prop: PropId;
  /** Stature (of 1.68 m), the side cap square or pushed back (the look's option), and which clothes and tones. */
  scale: number;
  opt: 1 | 2;
}

export const BANDSMEN: readonly Bandsman[] = [
  { id: 'bayan', fore: 1.0, right: 0, turn: 0, act: BOTH_HANDS, prop: 'bayan', scale: 1.02, opt: 1 },
  { id: 'balalaika-1', fore: 0.55, right: -1.25, turn: 0.18, act: BOTH_HANDS, prop: 'balalaika', scale: 1.0, opt: 2 },
  { id: 'balalaika-2', fore: 0.55, right: 1.25, turn: -0.18, act: BOTH_HANDS, prop: 'balalaika', scale: 1.06, opt: 1 },
  { id: 'contrabass', fore: -0.75, right: 1.05, turn: -0.12, act: BOTH_HANDS, prop: 'contrabass', scale: 1.07, opt: 1 },
  { id: 'tambourine', fore: -0.75, right: -1.05, turn: 0.12, act: ONE_HAND, prop: 'tambourine', scale: 0.97, opt: 2 },
];

/** Where a bandsman stands (m east and north) and the way he faces (compass). */
export function bandsmanAt(m: Bandsman): { e: number; n: number; facing: number } {
  const f = BAND.facing;
  // Facing f: forward is (sin f, cos f); his own right is a quarter turn clockwise of that.
  const e = BAND.at[0] + Math.sin(f) * m.fore + Math.sin(f + Math.PI / 2) * m.right;
  const n = BAND.at[1] + Math.cos(f) * m.fore + Math.cos(f + Math.PI / 2) * m.right;
  return { e, n, facing: f + m.turn };
}

/**
 * The contrabass balalaika in its player's frame (x to his right, y up from his feet, he faces -z; stature 1): the
 * three-cornered body's radius and depth, the neck's length, its lean to his left about the body's middle at `at`.
 * It is drawn from these (./crowdProps.ts) and his hands are set to them (./bandPlay.ts): his right hand comes
 * down on the body's upper edge and his left is on the neck (tests/gull/bandPlay.test.ts).
 */
export const CONTRABASS = { r: 0.56, deep: 0.26, neck: 0.6, lean: (40 * Math.PI) / 180, at: [0.2, 0.68, -0.44] } as const;

/** The group numbers of the band in the street's list of standing people (5,000,000 and on). */
export const BAND_GROUP = 5_000_000;
/** The band's things (PropId), for whoever must know a bandsman by what he holds. */
export const BAND_PROPS: readonly PropId[] = ['balalaika', 'bayan', 'contrabass', 'tambourine'];
/** A bandsman's look, for the record: the garrison's. */
export const BAND_LOOK = GARRISON_LOOK;
