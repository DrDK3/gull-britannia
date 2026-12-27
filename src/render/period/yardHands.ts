/**
 * Gull Britannia: (noss2, D523) men at work in the yard at Noss on a June day of 1967 (docs/1967/noss.md): platers looking
 * at the hull on the berth, riggers by the cranes, hands landing timber on the jetty, a storeman. The yard's hundreds are
 * the record's; these ten, where they stand and what they wear, are a guess.
 *
 * A fixed plan, as the lookouts' is (./lookouts.ts): no draw of any shared stream, the same men on both presets, and the
 * last of the street's standing people, so that nobody else's place in the list moves. Each stands on open ground, clear
 * of the sheds, the plant and the siding (tests/gull/noss2.test.ts); they are solid to the gull and answer it as anyone
 * in the street does (src/gull/game/townsfolk.ts).
 */
import { berthAt } from '../layout67/nossShore';

export interface YardHand {
  role: string;
  e: number;
  n: number;
  /** Which way he faces (compass, degrees). */
  facing: number;
  act: 'idle' | 'chat' | 'hold' | 'watch';
  /** His overalls or coat (sRGB), and his feet if he is not on the ground (m ODN). */
  dress: number;
  y?: number;
  group: number;
}

const BLUE = 0x34465c;
const BROWN = 0x5d4a36;
const GREY = 0x55564f;
const [he, hn] = berthAt(-4, 1);
const [be, bn] = berthAt(20, 9.5);

export const YARD_HANDS: readonly YardHand[] = [
  { role: 'plater at the berth’s head', e: he, n: hn, facing: 200, act: 'chat', dress: BLUE, group: 0 },
  { role: 'foreman at the berth’s head', e: he - 0.3, n: hn - 1.1, facing: 15, act: 'chat', dress: BROWN, group: 0 },
  { role: 'plater looking the hull over', e: be, n: bn, facing: 198, act: 'idle', dress: BLUE, group: 1 },
  { role: 'rigger by the portal crane', e: -224.5, n: 2052, facing: 130, act: 'idle', dress: GREY, group: 2 },
  { role: 'hand by the steam crane', e: -191.5, n: 2022.5, facing: 140, act: 'idle', dress: BLUE, group: 3 },
  { role: 'hand on the jetty', e: -272.6, n: 2086, facing: 270, act: 'idle', dress: BROWN, y: 3.9, group: 4 },
  { role: 'hand on the jetty', e: -272.2, n: 2072, facing: 275, act: 'chat', dress: GREY, y: 3.9, group: 5 },
  { role: 'tally clerk on the jetty', e: -273.2, n: 2071.4, facing: 60, act: 'chat', dress: BROWN, y: 3.9, group: 5 },
  { role: 'joiner outside the big shed', e: -192.5, n: 2027.5, facing: 235, act: 'idle', dress: BROWN, group: 6 },
  { role: 'storeman on the bank', e: -121.5, n: 2024.5, facing: 230, act: 'idle', dress: BROWN, group: 7 },
];

/** The group numbers of the yard's hands in the street's list of standing people (11,000,000 and on). */
export const YARD_HANDS_GROUP = 11_000_000;
