/**
 * Gull Britannia (the lead, O-47; owner, 14 Dec 2026: "There should be a lookout on top of the church in the town and
 * one in Kingswear"): the garrison's two lookouts, one on the leads of St Saviour's tower and one on St Thomas's at
 * Kingswear, each at the parapet with field glasses to his eyes, watching the river.
 *
 * A fixed plan, as the platform's people are (./platformFolk.ts): no draw of any stream, the same two men on both
 * presets, and the last of the street's standing people, so that nobody else's place in the list moves. Each stands on
 * the tower's own leads (the tower is a solid block to `h`, with its battlements round the edge:
 * src/render/landmarks.ts pinnacledTower), clear of the tower's staff or vane, of the survey's station on St Saviour's
 * east battlement, and of the middle of the roof, which is left for a gull. They are solid to the gull and answer it
 * as the street's people do, but only ever by pointing at it or saluting it (src/gull/game/townsfolk.ts NATURES
 * 'lookout'): nobody is shooed off a tower. File 3 has its own man on St Saviour's (Sgt Sorokin), and its ground
 * clears this one (./crowd.ts missionGround).
 *
 * tests/gull/lookouts.test.ts holds each to the leads as baked, to his clearances and to both presets alike.
 */
import { DO, LOOK, type PropId } from './crowd';

export interface Lookout {
  id: string;
  /** Where he is, for the record. */
  where: string;
  e: number;
  n: number;
  /** His feet: the tower's leads (m ODN). */
  h: number;
  /** Which way he looks (compass, rad). */
  facing: number;
  act: number;
  look: number;
  prop: PropId;
}

const DEG = Math.PI / 180;

export const LOOKOUTS: readonly Lookout[] = [
  // St Saviour's: the leads are 27.3 m up, about 4 m square inside the parapet about (-413.85, 346.3). He stands at the
  // east parapet's north end and reads the Boat Float and the river over the nave's roof; the survey's station is on
  // the same battlement 2 m to his right, the garrison's staff in the north-west corner 3 m behind him.
  { id: 'st-saviours', where: 'St Saviour’s tower', e: -412.4, n: 347.5, h: 27.3, facing: 75 * DEG, act: DO.watch, look: LOOK.garrison, prop: 'glasses' },
  // St Thomas's, Kingswear: the leads are 25.3 m up, about 3.5 m square about (65.6, 53.6), turned 18 degrees. He stands
  // at the west parapet and reads the river and the Dartmouth shore; the vane is in the north-west corner 2 m from him.
  { id: 'st-thomas', where: 'St Thomas’s tower, Kingswear', e: 64.3, n: 53.6, h: 25.3, facing: 280 * DEG, act: DO.watch, look: LOOK.garrison, prop: 'glasses' },
];

/** The group numbers of the lookouts in the street's list of standing people (4,000,000 and on). */
export const LOOKOUT_GROUP = 4_000_000;
