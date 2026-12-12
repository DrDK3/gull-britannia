/**
 * Gull Britannia: (the lead; owner, 12 December 2026: "please check the people on deckchairs in the park") how people
 * sit, and the deckchair they sit in. The chair was drawn back to front (its sling's high end over its front bar, so
 * its back was towards the bandstand its sitter faced), and the sitter lay across the frame like a plank, legs out
 * straight above the grass. Here is one chair's side for both: the dressing draws it (src/render/dressing/build.ts)
 * and the people's shader sits a person in it (src/render/people.ts), bottom in the sling's hollow, back along its
 * back, knees over the front bar and feet on the grass. tests/gull/sitting.test.ts holds the two together.
 *
 * Side views are [z, y] in metres: y up from the grass, z back from the chair's own origin (its front is -z, as a
 * dressing piece's and a figure's are). The figure's joints are src/render/people.ts PERSON and src/render/gait.ts LEG.
 */
import { LEG } from './gait';

type P2 = readonly [number, number];

/**
 * A deckchair of the kind hired by the hour: a long frame from the front foot up to the top bar, a seat frame from
 * the back foot up to the front bar, a strut between them, and a striped canvas slung from the top bar to the front
 * bar, sagging under the sitter (drawn in three flat pieces). E: the proportions of the common folding beach chair,
 * lengthened in the back by a hand's breadth so the figure's head has canvas behind it.
 */
export const DECKCHAIR = {
  top: [0.617, 1.086] as P2,
  /** Where the sling's back meets its hollow, the hollow's lowest point, and the front bar. */
  back: [0.195, 0.36] as P2,
  low: [-0.005, 0.275] as P2,
  front: [-0.29, 0.385] as P2,
  frontFoot: [-0.365, 0] as P2,
  backFoot: [0.535, 0] as P2,
  /** The side rails either side of the middle, and the canvas's width. */
  railX: 0.29,
  slingW: 0.55,
} as const;

/** The sling's height (m) at `z`, along its three pieces. */
export function slingAt(z: number): number {
  const D = DECKCHAIR;
  const on = (a: P2, b: P2) => a[1] + ((z - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  if (z <= D.low[0]) return on(D.front, D.low);
  if (z <= D.back[0]) return on(D.low, D.back);
  return on(D.back, D.top);
}

/** A leg bent so that its foot is flat on the ground: the knee's turn and the foot's, for a thigh's turn and a hip's height. */
function footDown(thigh: number, hipY: number): { knee: number; foot: number } {
  const kneeY = hipY - LEG.link * Math.cos(thigh);
  const shin = Math.asin(Math.sqrt(Math.max(0, LEG.link * LEG.link - (kneeY - LEG.ankle) ** 2)) / LEG.link);
  return { knee: shin - thigh, foot: -shin };
}

/** On a bench: the hips at the seat's height, the thighs along it, the feet flat a little ahead of the knees. */
const SEAT_Y = 0.46;
const SIT_THIGH = 1.5;
export const SIT = { hipY: SEAT_Y, thigh: SIT_THIGH, ...footDown(SIT_THIGH, SEAT_Y), arm: 0.1, elbow: 0.9 } as const;

/**
 * In a deckchair: where the figure's own origin is behind the chair's (m), the hips' height in the sling's hollow,
 * how far back the trunk lies (along the canvas), each thigh's turn (left, right: not quite alike) with the knee and
 * foot that put that foot on the grass, and the arms that lay the hands in the lap.
 */
const LOUNGE_HIP_Y = 0.4;
const LOUNGE_THIGH = [1.66, 1.62] as const;
const loungeLegs = LOUNGE_THIGH.map((t) => footDown(t, LOUNGE_HIP_Y));
export const LOUNGE = {
  origin: 0.12,
  hipY: LOUNGE_HIP_Y,
  back: Math.atan2(DECKCHAIR.top[0] - DECKCHAIR.back[0], DECKCHAIR.top[1] - DECKCHAIR.back[1]),
  thigh: LOUNGE_THIGH,
  knee: [loungeLegs[0]!.knee, loungeLegs[1]!.knee] as const,
  foot: [loungeLegs[0]!.foot, loungeLegs[1]!.foot] as const,
  arm: 0.05,
  elbow: 0.7,
} as const;
