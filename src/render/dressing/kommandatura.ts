/**
 * Gull Britannia (agent ramparts; owner, 16 Dec 2026, O-72: "Please improve Russian defences around BRNC"): the
 * Kommandatura's defences round the College, as one plan a reader can follow (docs/1967/college-defences.md).
 *
 * Four places, each where a soldier would put it and where a player sees it:
 *  - the gate (КПП) at the foot of Prince of Wales Drive, off College Way: a sentry box, the barrier raised beside the
 *    drive, a sandbagged post, knife rests, wire either side, the garrison's flag and the gate's order;
 *  - the parade ground under the front: a watchtower at each of its river-side corners, a twin 23 mm anti-aircraft
 *    gun in a ring of sandbags on its river side, and a sentry box either side of the stair's foot;
 *  - the river side over Sandquay and the road to the Higher Ferry: a watchtower on the lawn's shoulder;
 *  - the back by the playing fields: a watchtower over the field's west side, wire, a second gun on the level ground
 *    and the signals post (a mast and its cabin).
 *
 * It is set-dressing of the dressing's own kinds (./plan.ts ON_GROUND), drawn in the dressing's merged meshes
 * (./build.ts): no draw call of its own. What a gull can land on is solid and baked (the towers, the sandbag post, the
 * gun pits' rings and mounts, the sentry boxes, the barrier, the signals cabin); wire, knife rests, the urn, the board,
 * the guns' barrels and the aerial are drawing only, the flagstaff and the aerial's mast are posts (piecePosts). Every
 * piece is asked for with its own bearing, so that it stands exactly where asked (tests/gull/kommandatura.test.ts
 * holds it there, on the baked ground, off every road and path, clear of the files and of the tank).
 *
 * The men of it are ../period/collegeGuard.ts, placed from this plan's own figures.
 *
 * Frame: metres east (e) and north (n) of the Royal Dart Yacht Club; bearings in degrees, compass. Pure.
 */
import { paradeAt } from '../green/grounds';
import { collegeAt } from '../layout67/plan';

/** A piece of the plan: kind, place, its front's bearing (deg), a face and a figure (a wire's length, a staff's or a mast's height). */
export type KommandaturaAsk = [kind: 'sentry' | 'barrier' | 'sandbags' | 'knife' | 'urn' | 'tower' | 'staff' | 'wire' | 'board' | 'gunpit' | 'aerial', e: number, n: number, yawDeg: number, face?: string, v?: number];

/**
 * The drive's frame at the gate: `s` m up Prince of Wales Drive from where it leaves College Way at (-563, 845)
 * (public/geo/roads.json; it bears 29.5 degrees there), `d` m to its right (east).
 */
const DRIVE_DEG = 29.5;
export function driveAt(s: number, d: number): [number, number] {
  const a = (DRIVE_DEG * Math.PI) / 180;
  return [-563 + Math.sin(a) * s + Math.cos(a) * d, 845 + Math.cos(a) * s - Math.sin(a) * d];
}
/** The bearing (deg) a thing on the drive's east side faces to look across it; its west side faces the other way. */
export const ACROSS_EAST = DRIVE_DEG + 270;
export const ACROSS_WEST = DRIVE_DEG + 90;
/** The College's front faces the river at this bearing (deg); the parade ground's things face the same way. */
export const RIVERWARD = 141;

const at = (p: readonly [number, number]): [number, number] => [p[0], p[1]];

/**
 * The gate's places. The drive's verges are the avenue's (src/render/green/grounds.ts AVENUES), whose crowns are solid
 * in the bake from the road's edge to 12 m off it, so the post stands on the level lawn west of the drive, by the
 * footpath and the steps up from College Way, where a walker comes in: box, barrier and board on the path, the post
 * and the staff behind them. The men stand by them (../period/collegeGuard.ts).
 */
export const GATE_FACING = 90;
export const GATE = {
  box: [-573, 868] as [number, number],
  barrier: [-572, 856.5] as [number, number],
  post: [-586, 863] as [number, number],
  board: [-570.6, 852] as [number, number],
  staff: [-582.5, 867] as [number, number],
  knife: [-582, 872.5] as [number, number],
  urn: [-589.5, 856] as [number, number],
  wireW: [-575, 864] as [number, number],
};

/** The parade ground's: the towers at its river-side corners, the gun, the boxes either side of the stair's foot. */
export const PARADE_POSTS = {
  towerSW: at(paradeAt(-40, 8)),
  towerNE: at(paradeAt(40, 8)),
  gun: at(paradeAt(22, 10)),
  boxW: at(collegeAt(66, -29)),
  boxE: at(collegeAt(85, -29)),
};

/** The river side's tower, on the lawn's shoulder over Sandquay; the back's tower, gun and signals post. */
export const RIVER_TOWER: [number, number] = [-498, 990];
export const BACK = {
  tower: [-1020, 925] as [number, number],
  gun: [-880, 935] as [number, number],
  aerial: [-860, 1010] as [number, number],
  wire: [-1024, 962] as [number, number],
};

/** The bearing the guns are trained on (deg): out to sea over the harbour's mouth, the way an aircraft would come. */
export const GUN_TRAIN = 160;
/** The signals mast's height over its foot (m): a guess (D126). */
export const AERIAL_H = 15;

export const KOMMANDATURA: readonly KommandaturaAsk[] = [
  // The gate.
  ['sentry', ...GATE.box, GATE_FACING, undefined, 1],
  ['barrier', ...GATE.barrier, GATE_FACING],
  ['sandbags', ...GATE.post, GATE_FACING],
  ['board', ...GATE.board, GATE_FACING + 60, 'order-kpp'],
  ['staff', ...GATE.staff, GATE_FACING, undefined, 9],
  ['knife', ...GATE.knife, GATE_FACING],
  ['urn', ...GATE.urn, GATE_FACING],
  ['wire', ...GATE.wireW, GATE_FACING, undefined, 9],
  // The parade ground.
  ['tower', ...PARADE_POSTS.towerSW, RIVERWARD],
  ['tower', ...PARADE_POSTS.towerNE, RIVERWARD],
  ['gunpit', ...PARADE_POSTS.gun, GUN_TRAIN],
  ['sentry', ...PARADE_POSTS.boxW, RIVERWARD, undefined, 1],
  ['sentry', ...PARADE_POSTS.boxE, RIVERWARD, undefined, 1],
  // The river side.
  ['tower', ...RIVER_TOWER, RIVERWARD],
  // The back.
  ['tower', ...BACK.tower, 250],
  ['gunpit', ...BACK.gun, GUN_TRAIN],
  ['aerial', ...BACK.aerial, 200, undefined, AERIAL_H],
  ['wire', ...BACK.wire, 90, undefined, 9],
];

/**
 * A point in a piece's own frame (x to the right of its front, z back from it), as the street's people read the
 * garrison's posts (src/render/population.ts).
 */
export function pieceLocal(e: number, n: number, yawDeg: number, x: number, z: number): [number, number] {
  const y = (yawDeg * Math.PI) / 180;
  return [e + x * Math.cos(y) - z * Math.sin(y), n - x * Math.sin(y) - z * Math.cos(y)];
}
