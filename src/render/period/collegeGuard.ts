/**
 * Gull Britannia (agent ramparts; owner, 16 Dec 2026, O-72): the men of the Kommandatura's defences round the College
 * (../dressing/kommandatura.ts): the gate's sentry with his clipboard and the man in its sandbagged post, the crews of
 * the two guns, the two sentries at the foot of the stair, the officer of the day on the parade ground, a man at the
 * foot of the river side's tower and of the back's, and the signaller at his cabin.
 *
 * A fixed plan, as the lookouts' and the platform's are (./lookouts.ts, ./platformFolk.ts): no draw of any shared
 * stream, the same men on both presets, and the last of the street's standing people, so that nobody else's place in
 * the list moves. Each is placed from the plan's own figures (a point in a piece's frame), on the ground as baked, and
 * holds field glasses or a clipboard, so that he answers a gull only by pointing at it or saluting it
 * (src/gull/game/townsfolk.ts NATURES 'lookout' and 'checker'): the Kommandatura is to be seen, not to chase gulls.
 *
 * tests/gull/kommandatura.test.ts holds each to the baked ground, clear of the pieces' solid parts, of the roads and of
 * the tank, and both presets alike.
 */
import { DO, LOOK, type PropId } from './crowd';
import { BACK, GATE, GATE_FACING, GUN_TRAIN, PARADE_POSTS, RIVER_TOWER, RIVERWARD, pieceLocal } from '../dressing/kommandatura';
import { collegeAt } from '../layout67/plan';
import { paradeAt } from '../green/grounds';

export interface CollegeGuard {
  id: string;
  where: string;
  e: number;
  n: number;
  /** Which way he faces (compass, deg). */
  facing: number;
  act: number;
  look: number;
  prop: PropId;
}

const man = (id: string, where: string, [e, n]: readonly [number, number], facing: number, prop: 'glasses' | 'clipboard'): CollegeGuard => ({
  id,
  where,
  e,
  n,
  facing,
  act: prop === 'glasses' ? DO.watch : DO.hold,
  look: LOOK.garrison,
  prop,
});

export const COLLEGE_GUARD: readonly CollegeGuard[] = [
  // The gate: the sentry before his box, facing the drive with the book of passes; a man in the post looking down it.
  man('gate-sentry', 'the College’s gate', pieceLocal(...GATE.box, GATE_FACING, -0.3, -1.25), GATE_FACING, 'clipboard'),
  man('gate-post', 'the gate’s sandbagged post', pieceLocal(...GATE.post, GATE_FACING, 0.45, -0.35), GATE_FACING, 'glasses'),
  // The gun on the parade ground: the layer on the left of the breech, the loader on the right, both looking up the sky.
  man('parade-layer', 'the parade ground’s gun', pieceLocal(...PARADE_POSTS.gun, GUN_TRAIN, -1.05, 1.15), GUN_TRAIN - 20, 'glasses'),
  man('parade-loader', 'the parade ground’s gun', pieceLocal(...PARADE_POSTS.gun, GUN_TRAIN, 1.05, 1.15), GUN_TRAIN + 25, 'glasses'),
  // The stair's foot: a sentry beside each box, on the stair's side of it.
  man('stair-west', 'the foot of the College’s stair', collegeAt(70.6, -25.4), RIVERWARD, 'glasses'),
  man('stair-east', 'the foot of the College’s stair', collegeAt(80.9, -25.4), RIVERWARD, 'glasses'),
  // The officer of the day, in the middle of the parade ground with the day's returns.
  man('officer', 'the parade ground', paradeAt(-12, -6), RIVERWARD + 180, 'clipboard'),
  // At the foot of the towers on the river side and at the back, before the ladder's foot.
  man('river-tower', 'the tower over Sandquay', pieceLocal(...RIVER_TOWER, RIVERWARD, 0, -2.3), RIVERWARD, 'glasses'),
  man('back-tower', 'the tower by the playing fields', pieceLocal(...BACK.tower, 250, 0, -2.3), 250, 'glasses'),
  // The gun by the playing fields.
  man('field-layer', 'the playing fields’ gun', pieceLocal(...BACK.gun, GUN_TRAIN, -1.05, 1.15), GUN_TRAIN - 15, 'glasses'),
  man('field-loader', 'the playing fields’ gun', pieceLocal(...BACK.gun, GUN_TRAIN, 1.05, 1.15), GUN_TRAIN + 30, 'glasses'),
  // The signaller at his cabin's door with the message pad.
  man('signaller', 'the signals post', pieceLocal(...BACK.aerial, 200, -0.5, -1.5), 200, 'clipboard'),
];

/** The group numbers of the College's guard in the street's list of standing people (9,000,000 and on). */
export const COLLEGE_GUARD_GROUP = 9_000_000;
