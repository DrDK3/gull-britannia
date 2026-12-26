/**
 * (the lead, O-59; owner, 15 Dec 2026: "Please have Travel permits being checked at military checkpoints") The
 * garrison's permit checks, as a plan: at five of its barriers and posts a sentry with a clipboard reads the travel
 * permit of whoever is at the head of a short queue, and the queue waits. A soldier, a townsperson holding out a
 * folded form, and two or three more behind with nothing to do but stand: the occupation's everyday.
 *
 * A fixed plan, as the lookouts and the platform's people are (src/render/period/lookouts.ts, platformFolk.ts): no
 * draw of any stream moves anybody, the same people stand on both presets, and they are the last of the street's
 * standing people, so that nobody else's place in the list changes. The street stands each on the pavement or the
 * ground as drawn, off every carriageway, clear of the tank's reach and of the street's furniture
 * (src/render/population.ts, which leaves out a spot it may not stand anyone on: tests/gull/permits.test.ts holds
 * that it leaves out none). Each checkpoint is one group, so a file whose ground reaches any of its people clears
 * the whole party (src/render/period/crowd.ts missionGround): nobody is left holding out a permit to no one.
 *
 * They are the street's people in the game too (./townsfolk.ts): solid to the gull, and each answers it. The sentry
 * only points or salutes, and keeps his post and his clipboard (NATURES 'sentry'); the one with the permit guards it
 * as luggage is guarded. Nobody here hears or sees for the garrison: a file's own guards do that.
 */

/** Who somebody in a queue looks like (the street's looks: src/render/period/crowd.ts LOOK). */
export type QueueLook = 'man' | 'woman' | 'casual';

export interface Checkpoint {
  id: string;
  /** Where it is, for the record. */
  where: string;
  /** The sentry who reads the permits (m east, north). */
  e: number;
  n: number;
  /** The way the queue trails from him (compass, degrees): the bearer stands before him on this bearing, the rest behind. */
  bearing: number;
  /** Whoever is holding out a permit. */
  bearer: QueueLook;
  /** Those waiting behind the bearer, nearest first. */
  waiting: readonly QueueLook[];
  /** Which of those waiting has a suitcase set down beside them, if any. */
  caseAt?: number;
  /** The queue stands in a straight line (along a wall, on a pavement a metre wide). */
  straight?: boolean;
}

/**
 * The five checks. Each is at a barrier or a guarded post the dressing already draws (src/render/dressing/plan.ts
 * ON_GROUND, GARRISON_POSTS), on ground the street may stand people on; the places were read off the real town's
 * plan a metre at a time.
 */
export const CHECKPOINTS: readonly Checkpoint[] = [
  // The Lower Ferry, Dartmouth: on the pavement under the wall north of the ferry's approach, the queue along the wall
  // away from the slip (the ground east of the barrier's post is the slip itself, awash at springs). (edge) Five metres
  // up from where it first stood, past the dip in the pavement there: the sentry and the last of the queue stood under
  // 2.4 m, where high water comes within a hand of it. Every one of them is above 2.5 m now.
  { id: 'lower-ferry', where: 'the Lower Ferry’s barrier, Dartmouth', e: -302.4, n: 107.86, bearing: 264, bearer: 'woman', waiting: ['man', 'casual'], straight: true },
  // The Lower Ferry, Kingswear: on the footway down to the slip, abreast of the barrier, the queue back up it. (The
  // quay beside it is drawn a foot above the survey's ground, round the house there: nobody is stood in that.)
  { id: 'kingswear-slip', where: 'the Lower Ferry’s barrier, Kingswear', e: 6.9, n: 79.9, bearing: 180, bearer: 'man', waiting: ['woman', 'man', 'casual'], caseAt: 1 },
  // The North Embankment's north end: on the ground north of the barrier, the queue towards the sentry's box.
  { id: 'north-embankment', where: 'the North Embankment’s barrier', e: -265.8, n: 732.4, bearing: 45, bearer: 'casual', waiting: ['woman', 'man', 'man'], caseAt: 0 },
  // Dartmouth station's approach: on the Gardens' side of the road, south of the barrier's post.
  { id: 'station', where: 'the barrier at Dartmouth station', e: -286.4, n: 411.0, bearing: 180, bearer: 'man', waiting: ['woman', 'casual'] },
  // The road into Sandquay's yard (S-197's berth): the yard's own people, at the sentry's box.
  { id: 'sandquay', where: 'the road into Sandquay’s yard', e: -333.0, n: 1178.6, bearing: 255, bearer: 'casual', waiting: ['casual', 'man'] },
];

/** How far before the sentry the bearer stands, and each of the rest behind the one before (m). */
export const QUEUE_SPACING = { bearer: 1.15, next: 1.0 } as const;

/** A place in a checkpoint's party. */
export interface CheckpointSpot {
  role: 'sentry' | 'bearer' | 'waiting';
  look: QueueLook | 'garrison';
  e: number;
  n: number;
  /** Which way they face (compass, rad). */
  facing: number;
  /** A suitcase set down at their right hand. */
  withCase: boolean;
}

/** A queue is not ruled: each of those waiting stands a little off the line and not quite square to it (m, rad). */
const OFF_LINE = [0.12, -0.14, 0.1] as const;
const TURNED = [0.14, -0.22, 0.3] as const;

/** Everybody at a checkpoint: the sentry, the bearer facing him, and those waiting, nearest first. */
export function checkpointSpots(c: Checkpoint): CheckpointSpot[] {
  const b = (c.bearing * Math.PI) / 180;
  const ue = Math.sin(b);
  const un = Math.cos(b);
  const back = Math.atan2(-ue, -un);
  const out: CheckpointSpot[] = [
    { role: 'sentry', look: 'garrison', e: c.e, n: c.n, facing: Math.atan2(ue, un), withCase: false },
    { role: 'bearer', look: c.bearer, e: c.e + ue * QUEUE_SPACING.bearer, n: c.n + un * QUEUE_SPACING.bearer, facing: back, withCase: false },
  ];
  c.waiting.forEach((look, k) => {
    const d = QUEUE_SPACING.bearer + QUEUE_SPACING.next * (k + 1);
    const off = c.straight ? 0 : OFF_LINE[k % OFF_LINE.length]!;
    out.push({ role: 'waiting', look, e: c.e + ue * d + un * off, n: c.n + un * d - ue * off, facing: back + TURNED[k % TURNED.length]!, withCase: c.caseAt === k });
  });
  return out;
}

/** How many people the plan stands in all. */
export const CHECKPOINT_PEOPLE = CHECKPOINTS.reduce((n, c) => n + 2 + c.waiting.length, 0);

/** The group numbers of the checkpoints in the street's list of standing people (6,000,000 and on): one a checkpoint. */
export const CHECKPOINT_GROUP = 6_000_000;
