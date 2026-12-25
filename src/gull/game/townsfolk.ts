/**
 * Round "people" (owner, 10 Dec 2026: "people should act in random (real) ways to a gull approaching them, from
 * running away, to trying to kick them, throwing things at them, feeding them, or waving their arms to frighten
 * them"; and "walkers ... should be solid"). The town's people in the game: every walker and everyone standing,
 * sitting and waiting is a Mover (movers.ts) of this driver, solid to the gull as a post of their own height, the same
 * people on both presets. And each of them notices a gull that comes close, and answers it in their own way.
 *
 * **Who they are** comes from the street's plan (src/render/population.ts StreetLife.peoplePlan): where they stand or
 * which way they walk, their look (a man in a jacket, a woman, shirtsleeves, a uniform, the garrison off duty), a child
 * or not, what they are doing (sitting on a bench, asleep in a deckchair, fishing, leaning on the rail) and what they
 * hold (a rod, an ice cream, a dog on a lead). From that, and a stream of their own, each has a **nature**: the answer
 * they give most (NATURES). A man in a jacket kicks or throws his paper; a woman shoos or feeds; a child chases or
 * feeds; a fisherman guards his bait; the deckchair sleeper does not wake; the garrison salute it or share a biscuit.
 * Each time they meet the gull they give their nature with ODDS_NATURE, otherwise their second answer: known, not
 * always. The same seed and the same flying give the same afternoon.
 *
 * **How it reads.** Every answer has a wind-up a player can see and learn (WINDUP): the head turns to the gull (they
 * face it: `notice`), then the arm goes back, the leg goes back, the hand comes out, the arms go up. The view draws the
 * pose (Folk.pose) and how far through it they are (Folk.progress); it decides nothing.
 *
 * **What it does** (the mission carries it out from the driver's PersonEvents: Mission.stepMovers):
 * - a kick that misses and shoves: a walking gull within KICK_REACH is sent a yard and into the air;
 * - a thrown thing (a rolled newspaper, a sandal, a crust, a chip, a biscuit; never a stone) on an arc at where the
 *   gull is: dodged by moving; a hit knocks it off its line, and it squawks, no worse;
 * - a shoo (both arms waved): a gull on its feet within SHOO_REACH goes up;
 * - food tossed for it: a crust or a chip lands near it, to be eaten, carried, or lost to another gull;
 * - running away, ducking, guarding the chips, pointing, a salute: nothing to the gull, but a sight.
 * A person who has the gull standing on their head swats it off at once. A fuss (a shout, a bark) is a voice, which
 * a soldier in earshot hears (the mission: one incident, one rung).
 *
 * **From further off** (agent pushback, W-6): a gull over the street, or on a lamp or a roof above it, is too high for
 * any of that, and on a file's own route it mostly is: a stranger met one answer a file. So somebody it is coming
 * towards, whom the player can see, looks up and answers it from where they are (HAIL, `hail`): points, ducks, waves
 * their arms, shouts up, holds up a crust, minds their chips, salutes. Nothing is thrown, nothing reaches the gull, and
 * none of it is a fuss: a soldier takes no notice of somebody shouting at a gull on a roof.
 *
 * Only people within THINK_M of the gull think; the rest walk or stand. DOM-free, three.js-free, deterministic.
 */
import { additionGroup } from './additions67';
import { Mover, type MoverContext, type MoverDriver } from './movers';
import type { RoadTraffic } from './roadTraffic';
import type { Shape } from './scenery';
import type { V3 } from './world';

/** What a person does when the gull comes close. */
export type Answer = 'flee' | 'kick' | 'throw' | 'feed' | 'shoo' | 'duck' | 'guard' | 'chase' | 'ignore' | 'point' | 'salute' | 'dog' | 'swat' | 'splatted' | 'wave' | 'shout' | 'offer' | 'note';
export const ANSWERS: readonly Answer[] = ['flee', 'kick', 'throw', 'feed', 'shoo', 'duck', 'guard', 'chase', 'ignore', 'point', 'salute', 'dog', 'swat', 'splatted', 'wave', 'shout', 'offer', 'note'];

/**
 * How a person is drawn now: walking, standing (a walker stopped), their own act (as planned: sitting, leaning,
 * fishing), or an answer's pose. The view maps each to the figure's shader pose (src/render/people.ts ACT).
 */
export type Pose = 'walk' | 'stand' | 'own' | 'look' | 'run' | 'kick' | 'throw' | 'offer' | 'wave' | 'duck' | 'point' | 'salute' | 'shield' | 'swat';

/** The looks of the street (src/render/people.ts LOOKS): a man in a jacket, a woman, shirtsleeves, a uniform, the garrison. */
export const LOOK = { man: 0, woman: 1, shirtsleeves: 2, uniform: 3, garrison: 4 } as const;
/** What the street's people are doing as planned (src/render/people.ts ACT): the ones the driver needs to know. */
export const ACTS = { idle: 0, walk: 1, chat: 2, lean: 3, sit: 4, lounge: 5, fish: 6, hold: 7, watch: 18 } as const;

/** One of the street's people standing, sitting or waiting, as planned (StreetLife.peoplePlan). */
export interface StandingPlan {
  e: number;
  n: number;
  /** Feet (m ODN); on a floating pontoon, above the water's level. */
  h: number;
  floating: boolean;
  /** Compass (rad). */
  facing: number;
  act: number;
  look: number;
  child: boolean;
  /** Stature scale (of 1.68 m). */
  scale: number;
  /** People of a group are cleared together (a file's own ground). */
  group: number;
  /** What they hold (src/render/period/crowd.ts PropId: 'rod', 'cone', 'cup', 'dog', ...). */
  prop?: string;
  /** An occasion's crowd (File 2's), about only while it is played; they watch the parade and answer nobody. */
  occasion?: string;
  queue?: boolean;
  /** Their answers, if the plan names them (a file's own townsperson; a test): else from NATURES by who they are. */
  nature?: Answer;
  second?: Answer;
}

/** One walker as planned: their route (a walking segment), way along it, place on it (m), pace (m/s), side (m, signed). */
export interface WalkerPlan {
  seg: number;
  dir: 1 | -1;
  s: number;
  v: number;
  side: number;
  scale: number;
  look: number;
  child: boolean;
  nature?: Answer;
  second?: Answer;
  /** (the lead, O-39) One of the garrison's foot patrols, and the place in this list of the one they walk with. */
  patrol?: boolean;
  mate?: number;
}

/** A walker's place on their route, as StreetLife.walkPlace reads it (it may keep its working on the object). */
export interface WalkState {
  seg: number;
  dir: 1 | -1;
  s: number;
  v: number;
  side: number;
  [k: string]: unknown;
}

export interface TownsfolkInput {
  standing: readonly StandingPlan[];
  walkers: readonly WalkerPlan[];
  /** A walking route's length (m), by its index (WalkerPlan.seg). */
  routeLength: (seg: number) => number;
  /** A route's point at `s` (m) along it (its line, not the pavement), for keeping off a file's ground. */
  routeAt: (seg: number, s: number) => { e: number; n: number };
  /** Where a walker is on the pavement and the way they face (StreetLife.walkPlace). */
  walkAt: (w: WalkState, dt: number) => { e: number; n: number; de: number; dn: number };
  /**
   * Where someone on foot stands at (e, n) (m ODN): StreetLife.walkerFeet. `level` says which road is meant where one
   * crosses over another (Castle Road's bridge at Warfleet): the one nearest `h`, or the one that runs along (de, dn).
   */
  feet: (e: number, n: number, level?: { h?: number; de?: number; dn?: number }) => number;
  seed?: number;
}

/** A person's solid: a post of their height (sitting, lower), which hides nothing from a guard. */
const BODY_R = 0.2;
const shapeOf = (tall: number): Shape => ({ boxes: [], posts: [{ x: 0, z: 0, y0: 0, y1: tall, r: BODY_R }] });

/** Only people within this of the gull (m, in plan) think about it. */
export const THINK_M = 14;
/** A gull on its feet is noticed within this (m); one in the air within NOTICE_AIR_M in plan and below NOTICE_UP_M over their heads. */
export const NOTICE_FOOT_M = 4.5;
export const NOTICE_AIR_M = 6;
export const NOTICE_UP_M = 5;
/** The gull must go this far off before the same person will answer it again (m), and not sooner than this (s). */
export const FORGET_M = 9;
export const COOL_S = 6;
/**
 * One answer to the gull at a time (U-7, the fourth review: at the clerk's bench a stranger was hit, shooed, fed and
 * robbed in fifteen seconds and could not tell which was its own doing). While one person is answering the gull, the
 * others near by look at it, point or carry on; the next answer waits until this long after the last one's deed is
 * done (s). Being stood on, or splatted, is answered at once all the same: that is the gull's own doing.
 */
export const ANSWER_GAP_S = 4;
/**
 * (pushback, W-6) An answer from further off, to a gull too high for anyone to reach: who may give one, and how often.
 * Not in a file's first `firstS`, one at a time with every other answer, and no sooner than `gapS` after the last of
 * any kind (somebody beside the gull waits for none of these: the one further off leaves it to them); once
 * `fresh` have been given in a file the town has got used to it, and they come `usedS` apart. The one who answers is
 * where the player can see it: within `ahead` of the way it looks (rad; `aheadPerched` on its feet), from `near` to
 * `far` m off (`farPerched`), no more than `up` m under it, nothing in the way; the same person not twice in `againS`.
 */
export const HAIL = { firstS: 4, gapS: 9, fresh: 8, usedS: 20, near: 8, far: 28, farPerched: 20, up: 17, ahead: 0.6, aheadPerched: 0.95, againS: 60, duckUp: 9, duckWide: 5 } as const;
/** What each nature comes to from down there: the shover shouts, the feeder holds a crust up, the child waves. */
const HAIL_AS: Readonly<Record<Answer, Answer | undefined>> = { flee: 'duck', kick: 'shout', throw: 'shout', feed: 'offer', shoo: 'wave', duck: 'duck', guard: 'guard', chase: 'wave', ignore: undefined, point: 'point', salute: 'salute', dog: 'point', swat: undefined, splatted: undefined, wave: 'wave', shout: 'shout', offer: 'offer', note: undefined };
/** A look round for someone to answer it is taken once in this many steps. */
const HAIL_EVERY = 6;
/** (the lead, O-79) One called by their own post (Townsfolk.call) finds the gull in this long (s): the least and the most. */
export const CALL_NOTICE_S = [0.5, 1.6] as const;

/** The chance a person gives their own nature at a meeting (else their second answer). */
export const ODDS_NATURE = 0.7;
/** How long the head turns to the gull before anything else (s): from NOTICE_S to twice it. */
export const NOTICE_S = 0.35;
/** Each answer's wind-up, from the end of noticing to the act (s), and how long the act and the recovery last (s). */
export const WINDUP: Readonly<Record<Answer, number>> = { flee: 0.15, kick: 0.55, throw: 0.7, feed: 1.0, shoo: 0.4, duck: 0.15, guard: 0.2, chase: 0.25, ignore: 0, point: 0.3, salute: 0.3, dog: 0.35, swat: 0.1, splatted: 0.3, wave: 0.25, shout: 0.25, offer: 0.3, note: 0.3 };
export const ACT_S: Readonly<Record<Answer, number>> = { flee: 3, kick: 0.6, throw: 0.7, feed: 0.8, shoo: 1.4, duck: 1.6, guard: 2.2, chase: 3, ignore: 0, point: 2, salute: 1.6, dog: 1.6, swat: 0.6, splatted: 1.8, wave: 2, shout: 1.6, offer: 2.2, note: 2.5 };
/** A kick reaches a gull on its feet this far off (m, from the kicker's middle); a shoo, a dog and a child's rush these. */
export const KICK_REACH = 1.15;
export const SHOO_REACH = 2.6;
export const DOG_REACH = 2.2;
export const CHASE_REACH = 0.9;
/** How long a kicker holds the leg back for a gull still walking in (s). */
export const KICK_WAIT_S = 2;
/** How fast someone runs (m/s): away, or (a child) at the gull; how far a standing child goes after it (m). */
const RUN_MPS = 3.2;
const CHASE_MPS = 2.8;
const CHASE_LEASH_M = 5;
/** A thrown thing's speed (m/s): a lob, quick enough to need dodging, slow enough to be dodged. */
export const THROW_MPS = 9;
/** A person feeds the gull at most this often in a file. */
export const FEEDS_EACH = 2;
/** A walker waits for a gull on its feet this close ahead of them (m). */
const GIVE_WAY_M = 0.9;
/**
 * (the lead, O-39) A patrol's two walk in file this far apart (m), and mind each other while they are within
 * MATE_REACH_M along the same street.
 */
export const MATE_GAP_M = 1.4;
const MATE_REACH_M = 12;
/** How fast a walker's feet rise or fall with the ground (m/s): as src/render/population.ts CLIMB_MPS. */
const CLIMB_MPS = 1.5;
/**
 * The most a walker's feet may be off the ground under them while they ease (m). Easing is for a kerb or a step; down
 * a bank that falls faster than the easing follows (the foot of Castle Steps falls 4.7 m in 2 m: a walker came down it
 * 1.4 m up in the air for a second, and went up it as far under the turf), the feet keep to the ground.
 */
const FEET_LAG_M = 0.25;
/**
 * Ground that rises or falls by more than this in the metre walked is steep (a bank, a flight of steps), and there the
 * feet keep within FEET_STEEP_LAG_M of it.
 */
const STEEP = 0.7;
const FEET_STEEP_LAG_M = 0.08;
/** Walkers further than this from the gull (m) are moved on every FAR_EVERY-th step, by that many steps' time. */
export const FAR_M = 50;
/**
 * (the lead; owner, 15 December 2026: "traffic should be smoother when changing direction") A walker turns as a person
 * does and is never moved at once. They come round to the way they go at WALK_TURN (rad/s; RUN_TURN running off);
 * more than TURN_HOLD (rad) off it, they stand and turn first, and walk on when they face it (a street's end, the tank
 * in their way). Where their way has them somewhere else all at once (a path's strip found or lost, an answer that
 * took them off it) they walk there, at CATCH_UP times their pace at most and CATCH_UP_MIN (m/s) at least, feet read
 * where they are; only LAG_GIVE_UP_M off it are they put there. Before, a walker faced about in one frame at every
 * route's end (2,952 turns of over 45 degrees in five minutes of the town) and was moved sideways at every bend.
 */
export const WALK_TURN = 4;
export const RUN_TURN = 9;
export const TURN_HOLD = 0.8;
export const CATCH_UP = 1.6;
export const CATCH_UP_MIN = 1.4;
const LAG_FEET_M = 0.05;
const LAG_FACE_M = 0.3;
const LAG_GIVE_UP_M = 12;
const FAR_EVERY = 4;
/**
 * A walker's feet are read afresh when they have gone this far (m), or FEET_FAR_M when far from the gull. (look3, review
 * 4 U-14) Far off they were read once a metre and held between: down a stepped path in Kingswear or above the Boat
 * Float a walker hung up to a metre over the steps. Now a far walker's feet are read where they are and FEET_FAR_M
 * ahead, and run straight between the two (a corner of the ground is cut by a hand at most); reading as often as near
 * cost the street's step two-thirds again (this costs it about a third).
 */
const FEET_EVERY_M = 0.12;
const FEET_FAR_M = 0.3;

/**
 * (the lead; owner, 14 December 2026: "when people stand up from sitting in the deck chairs, they stand in the middle
 * of the chair") How far before their seat a sitter stands when they get up (m, along the way the seat faces, from
 * where they sit): clear of a deckchair's front foot (src/render/sitting.ts DECKCHAIR.frontFoot is 0.49 m before the
 * sitter, and a body is 0.2 m to its front), and of a bench's front edge and the sitter's own knees.
 * tests/gull/sitting.test.ts holds the two to the chair as drawn.
 */
export const UP_FROM_M = { lounge: 0.82, sit: 0.55 } as const;
/** (enrich3) A chess player has the table where the others have room, and gets up behind the bench instead (m). */
export const UP_BEHIND_M = 0.45;

/** Who answers how: a weighted list of answers for a kind of person, the first the most usual. */
type Natures = readonly (readonly [Answer, number])[];
export const NATURES: Readonly<Record<string, Natures>> = {
  child: [['chase', 0.45], ['feed', 0.25], ['point', 0.2], ['flee', 0.1]],
  deckchair: [['ignore', 0.55], ['shoo', 0.25], ['throw', 0.2]],
  bench: [['feed', 0.4], ['shoo', 0.25], ['throw', 0.15], ['ignore', 0.2]],
  fisherman: [['guard', 0.5], ['shoo', 0.3], ['throw', 0.2]],
  dog: [['dog', 0.8], ['shoo', 0.2]],
  food: [['guard', 0.55], ['flee', 0.2], ['shoo', 0.25]],
  luggage: [['guard', 0.35], ['flee', 0.3], ['shoo', 0.35]],
  garrison: [['salute', 0.45], ['feed', 0.3], ['shoo', 0.25]],
  // (the lead, O-47) A lookout on a church tower, field glasses in hand: a gull is reported or saluted, and never
  // shoved: nobody is shooed off a tower, and the survey's station beside him stays a place to land.
  lookout: [['point', 0.55], ['salute', 0.45]],
  // (the lead, O-43) The garrison's folk ensemble on the bandstand: they are playing, and play on. (A gull cannot
  // come among them: the bandstand is solid from its floor to its roof, and it is the roof a gull lands on.)
  band: [['ignore', 1]],
  // (the lead, O-39) A foot patrol, rifles slung: a gull is a matter for a report or, in case it is somebody's, a
  // salute. Neither leaves the beat, and neither is a shove: a patrol is to be seen, not to be in the way.
  patrol: [['salute', 0.5], ['point', 0.5]],
  // (the lead, O-59) A sentry reading permits at a barrier (./checkpoints.ts), clipboard in hand: he has a queue,
  // and a gull is at most a matter for the margin. And whoever is holding out a permit keeps hold of it and keeps
  // their place: nobody gives up the head of a queue for a gull.
  checker: [['point', 0.5], ['salute', 0.5]],
  bearer: [['guard', 0.6], ['shoo', 0.4]],
  uniform: [['shoo', 0.6], ['point', 0.25], ['salute', 0.15]],
  man: [['kick', 0.25], ['throw', 0.25], ['shoo', 0.25], ['duck', 0.15], ['ignore', 0.1]],
  woman: [['flee', 0.3], ['feed', 0.3], ['shoo', 0.25], ['duck', 0.15]],
  shirtsleeves: [['throw', 0.3], ['feed', 0.25], ['kick', 0.2], ['shoo', 0.15], ['point', 0.1]],
};

/** The kind of person, for NATURES. */
export function kindOf(p: { look: number; child: boolean; act: number; prop?: string; patrol?: boolean }): string {
  if (p.child) return 'child';
  if (p.patrol) return 'patrol';
  if (p.prop === 'glasses') return 'lookout';
  if (p.prop === 'clipboard') return 'checker';
  if (p.prop === 'permit') return 'bearer';
  if (p.prop === 'balalaika' || p.prop === 'bayan' || p.prop === 'contrabass' || p.prop === 'tambourine') return 'band';
  if (p.prop === 'dog') return 'dog';
  if (p.act === ACTS.lounge) return 'deckchair';
  if (p.act === ACTS.fish || p.prop === 'rod' || p.prop === 'crabline' || p.prop === 'bucket') return 'fisherman';
  if (p.prop === 'cone' || p.prop === 'cup') return 'food';
  if (p.prop === 'case' || p.prop === 'basket') return 'luggage';
  if (p.act === ACTS.sit) return 'bench';
  if (p.look === LOOK.garrison) return 'garrison';
  if (p.look === LOOK.uniform) return 'uniform';
  if (p.look === LOOK.woman) return 'woman';
  if (p.look === LOOK.shirtsleeves) return 'shirtsleeves';
  return 'man';
}

/** What a thrower has to throw, by who they are (never a stone). */
function missileOf(f: Folk, r: number): 'paper' | 'sandal' | 'crust' | 'chip' {
  if (f.kind === 'deckchair' || f.look === LOOK.man) return r < 0.75 ? 'paper' : 'crust';
  if (f.kind === 'bench') return r < 0.6 ? 'crust' : 'paper';
  if (f.look === LOOK.shirtsleeves) return r < 0.5 ? 'sandal' : r < 0.8 ? 'chip' : 'crust';
  return r < 0.5 ? 'crust' : 'paper';
}

const pickWeighted = (list: Natures, r: number): Answer => {
  const total = list.reduce((a, [, w]) => a + w, 0);
  let x = r * total;
  for (const [a, w] of list) {
    x -= w;
    if (x <= 0) return a;
  }
  return list[list.length - 1]![0];
};

/** A number in [0, 1) from a seed and two counters: each person's own stream, whatever anyone else does. */
/** A standing person's own number: where they stand, to the centimetre (Folk.key). */
export function placeKey(e: number, n: number): number {
  return (Math.imul(Math.round(e * 100), 73856093) ^ Math.imul(Math.round(n * 100), 19349663)) >>> 0;
}

function hash01(seed: number, a: number, b: number): number {
  let h = (seed ^ Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca77)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

type Phase = 'calm' | 'notice' | 'windup' | 'act' | 'after';

/** A walker's own state on their route. */
interface Walk extends WalkState {
  /** Their usual pace (m/s), and the way they were going before running off. */
  pace: number;
  /** Feet as drawn (m ODN), the height they are easing to, and where the feet were last read (s along the route). */
  y?: number;
  yTo?: number;
  feetS?: number;
  feetSeg?: number;
  /** (look3) Far off: the feet read where they were last read, and how they rise or fall from there (m per m). */
  feetAt?: number;
  feetSlope?: number;
  /** Inside a file's own ground: not about until they are out of it. */
  inside: boolean;
  /** (the lead, O-63) Put somewhere once; standing to turn before they walk on; walking to where their way has them. */
  shown?: boolean;
  turning?: boolean;
  catching?: boolean;
  /**
   * (the lead) Stood aside out of the tank's way: how far off their own way they are (m east and north), and how far
   * they mean to be (nothing, once it has gone by).
   */
  aside?: { e: number; n: number; toE: number; toN: number };
  /** (cars and people) Stood aside for the road's traffic, not the tank; and when a place to stand was last looked for and not found (a step's count). */
  asideCar?: boolean;
  noAside?: number;
  /**
   * (the lead, O-39) A patrol's other soldier (their place among the folk), and whether this one is held up on their
   * own account (the gull, the tank, an answer): the mate stands while they are, and does not hold them up in turn.
   */
  mate?: number;
  held?: boolean;
  /** When they last turned about of their own accord (s): the other soldier turns with whoever turned last. */
  turned?: number;
}

/** One of the town's people, in the game. */
export interface Folk {
  readonly i: number;
  /**
   * (the lead) Their own number for every draw that is theirs (who they are to a gull, which answer this time, what
   * they throw): for one standing, where they stand, so that a change to the town re-deals nobody but those it
   * moves; for a walker, their place in the plan. By their place in the list, seven people fewer by the Boat Float
   * re-dealt the whole town, and File 1's table lost the child who chases and the man who takes no notice.
   */
  readonly key: number;
  readonly mover: Mover;
  readonly look: number;
  readonly child: boolean;
  readonly scale: number;
  /** What they do as planned (ACTS), and what they hold. */
  readonly act: number;
  readonly prop?: string;
  /** NATURES' key, and their answers: the usual one and the other. */
  readonly kind: string;
  readonly nature: Answer;
  readonly second: Answer;
  /** Where they stand as planned (a walker: undefined) and the way they face. */
  readonly home?: { e: number; n: number; h: number; facing: number; floating: boolean };
  /** A sitter's place on their feet: before the seat they are planned in (UP_FROM_M). */
  readonly up?: { e: number; n: number };
  readonly walk?: Walk;
  readonly occasion?: string;
  readonly group: number;
  /** Cleared off a file's ground, or an occasion not being played: not about. */
  away: boolean;
  /** Now: the way they face (compass), how they are drawn, and how far through it (0 to 1). */
  facing: number;
  pose: Pose;
  progress: number;
  /** Their meeting with the gull: what part of it, for how long (s), the answer, how often they have met it, fed it. */
  phase: Phase;
  t: number;
  answer?: Answer;
  met: number;
  fed: number;
  /** Since their last answer (s), and whether the gull has been far enough off since to be met afresh. */
  cool: number;
  clear: boolean;
  /** This answer's deed is done (the shove, the throw, the toss). */
  done: boolean;
  /** Notice time for this meeting (s). */
  noticeFor: number;
  /** (pushback) How often they have answered it from further off (HAIL), when they last did (s), and whether this is one. */
  hails: number;
  hailedAt: number;
  far?: boolean;
  /** The gull's droppings have just come down on them (splatAt): they answer that next. */
  splatted?: boolean;
  /** (the lead, O-79) Called by their own post (call): the answer's act is kept up until this (the people's clock, s). */
  hold?: number;
  /**
   * (cars and people) When a vehicle was last near them, and when a driver last stopped for them or its body was held
   * off them (the driver's steps); for one who stands: where they have stepped back to out of a vehicle's way, and
   * how long their own place has been clear (s).
   */
  carNear?: number;
  inWay?: number;
  heldOff?: number;
  back?: { e: number; n: number };
  clearFor?: number;
}

/** handoff: (garrison) A walker caught between the tank and the end of their path squeezes by after this (s). */
const PINNED_S = 4;
/**
 * (the lead) One caught so steps aside out of its way, at this pace (m/s), no further than this (m), to a place this
 * clear of its way (m) and on the level with where they stand (within ASIDE_LEVEL_M and a sixth of the way gone).
 */
const ASIDE_MPS = 1.3;
const ASIDE_MAX_M = 6;
const ASIDE_ROOM_M = 0.5;
const ASIDE_LEVEL_M = 0.35;

/**
 * Round "cars and people" (the owner, 16 Dec 2026: "Please ensure cars cannot go through people"; roadTraffic.ts has
 * the driver's half). Someone on foot keeps out of a vehicle's body and out of its way (`carsWay`): a walker does not
 * step into either (they wait at the edge, CAR_STEP_M short); one caught in a vehicle's way goes on out of it if
 * their own way leaves it within CAR_OUT_M, and otherwise stands aside; one standing there steps back. A place to
 * stand is the nearest within CAR_ASIDE_MAX_M that is clear of every way by CAR_AIR_M, on the level, and reached
 * without crossing a body; they come back when their own place has been clear CAR_BACK_S. Only people a vehicle is
 * near think about any of it (`carNear`, kept CAR_NEAR_TICKS steps), so the street's step costs what it did.
 */
const CAR_STEP_M = 0.9;
const CAR_OUT_M = 3;
const CAR_ASIDE_MAX_M = 4;
const CAR_AIR_M = 0.25;
/** One a vehicle's body is held off (it would turn or swing onto them) gives it this much room (m), within CAR_HARD_TICKS steps of being told. */
const CAR_HARD_AIR_M = 0.7;
const CAR_HARD_TICKS = 3;
const CAR_BACK_S = 0.8;
const CAR_NEAR_TICKS = 10;
/** A driver's warning is heeded this many steps, and a place to stand is looked for again after this many. */
const CAR_WARNED_TICKS = 30;
const CAR_LOOK_AGAIN_TICKS = 30;
/** The standing people are filed by squares of this size (m), for `within`. */
const FILE_M = 16;
const fileKey = (e: number, n: number) => (Math.floor(e / FILE_M) + 2048) * 4096 + Math.floor(n / FILE_M) + 2048;

export class Townsfolk implements MoverDriver {
  readonly name = 'people';
  readonly movers: Mover[] = [];
  readonly folk: Folk[] = [];
  /** The people thinking about the gull now (within THINK_M). */
  readonly near: Folk[] = [];
  /** Every answer given so far in this file, by kind (for the tests and the report). */
  readonly given: Record<string, number> = {};
  private readonly seed: number;
  private closed: readonly { e: number; n: number; r: number }[] = [];
  /**
   * handoff: (garrison) The garrison's tank (tankPatrol.ts TankPatrol.keepOut): 2 where its body is now, 1 where it is
   * about to be, 0 elsewhere, `r` m round (e, n). Walkers wait at its edge.
   */
  keepOut?: (e: number, n: number, r: number) => number;
  /**
   * handoff: (cars and people) The road's traffic (roadTraffic.ts RoadTraffic.wayAt): 2 where a vehicle's body is, 1
   * where one is coming, 0 elsewhere, `r` m round (e, n) for feet at `h`.
   */
  carsWay?: (e: number, n: number, r: number, h?: number) => number;
  /** (the lead) How far inside the nearest vehicle's own sides and ends (roadTraffic.ts RoadTraffic.bodyDeep; m). */
  carsDeep?: (e: number, n: number, r: number, h?: number) => number;
  /** (cars and people) The standing people by square (`within`), the walkers, and the list `within` answers with. */
  private filed = new Map<number, Folk[]>();
  private readonly walkers: Folk[] = [];
  private readonly found: Mover[] = [];
  private t = 0;
  private ticks = 0;
  /** (U-7) Who is answering the gull now, if anyone, and when the next answer may begin (the driver's clock, s). */
  private answering: Folk | undefined;
  private nextAnswerAt = 0;
  /** (pushback) When the next answer from further off may begin (s), how many there have been in this file, and the last. */
  private nextHailAt = 0;
  hailed = 0;
  /** (the lead, O-79) Answers given at a post's call (call), this file. */
  called = 0;
  private lastHail: Answer | undefined;

  constructor(private readonly o: TownsfolkInput) {
    this.seed = o.seed ?? 1967;
    const shapes = new Map<number, Shape>();
    const shape = (tall: number) => {
      const k = Math.round(tall * 20);
      let s = shapes.get(k);
      if (!s) shapes.set(k, (s = shapeOf(k / 20)));
      return s;
    };
    let i = 0;
    const natureOf = (p: { look: number; child: boolean; act: number; prop?: string; nature?: Answer; second?: Answer }, idx: number) => {
      const kind = kindOf(p);
      const list = NATURES[kind]!;
      const nature = p.nature ?? pickWeighted(list, hash01(this.seed, idx, 1000003));
      const rest = list.filter(([a]) => a !== nature);
      const second = p.second ?? (rest.length ? pickWeighted(rest, hash01(this.seed, idx, 1000033)) : nature);
      return { kind, nature, second };
    };
    for (const w of o.walkers) {
      const tall = 1.68 * w.scale;
      const mover = new Mover({ id: `walker:${i}`, kind: 'person', shape: shape(tall), tag: 'person', sight: false });
      const p = { look: w.look, child: w.child, act: ACTS.walk, nature: w.nature, second: w.second, patrol: w.patrol };
      const walk: Walk = { seg: w.seg, dir: w.dir, s: w.s, v: w.v, side: w.side, pace: w.v, inside: false, mate: w.mate };
      this.folk.push({ i, key: i, mover, look: w.look, child: w.child, scale: w.scale, act: ACTS.walk, ...natureOf(p, i), walk, group: -1, away: false, facing: 0, pose: 'walk', progress: 0, phase: 'calm', t: 0, met: 0, fed: 0, cool: COOL_S, clear: true, done: false, noticeFor: NOTICE_S, hails: 0, hailedAt: -Infinity });
      this.walkers.push(this.folk[this.folk.length - 1]!);
      this.movers.push(mover);
      i++;
    }
    const chess = additionGroup('chess');
    for (const s of o.standing) {
      const sitting = s.act === ACTS.sit || s.act === ACTS.lounge;
      const tall = 1.68 * s.scale * (sitting ? 0.75 : 1);
      const mover = new Mover({ id: `person:${i}`, kind: 'person', shape: shape(tall), tag: 'person', sight: false });
      // An occasion's crowd watches its parade: they answer nobody (File 2 has its own way with them).
      const key = placeKey(s.e, s.n);
      const nat = s.occasion ? { kind: 'occasion', nature: 'ignore' as Answer, second: 'ignore' as Answer } : natureOf(s, key);
      const upBy = s.act === ACTS.lounge ? UP_FROM_M.lounge : s.act === ACTS.sit ? (s.group === chess ? -UP_BEHIND_M : UP_FROM_M.sit) : 0;
      const up = upBy !== 0 ? { e: s.e + Math.sin(s.facing) * upBy, n: s.n + Math.cos(s.facing) * upBy } : undefined;
      this.folk.push({ i, key, mover, look: s.look, child: s.child, scale: s.scale, act: s.act, prop: s.prop, ...nat, home: { e: s.e, n: s.n, h: s.h, facing: s.facing, floating: s.floating }, up, occasion: s.occasion, group: s.group, away: !!s.occasion, facing: s.facing, pose: 'own', progress: 0, phase: 'calm', t: 0, met: 0, fed: 0, cool: COOL_S, clear: true, done: false, noticeFor: NOTICE_S, hails: 0, hailedAt: -Infinity });
      this.movers.push(mover);
      i++;
    }
    this.reset([], undefined, 0);
  }

  /**
   * Back to the plan, for a file: everyone where they were planned, nobody minding the gull, the file's own ground
   * (`closed`: missionGround) cleared (a group goes together, as the street clears it), and `occasion`'s crowd out.
   */
  reset(closed: readonly { e: number; n: number; r: number }[], occasion: string | undefined, waterLevel: number): void {
    this.closed = closed;
    this.t = 0;
    this.ticks = 0;
    this.answering = undefined;
    this.nextAnswerAt = 0;
    this.nextHailAt = HAIL.firstS;
    this.hailed = 0;
    this.called = 0;
    this.lastHail = undefined;
    for (const k of Object.keys(this.given)) delete this.given[k];
    const inside = (e: number, n: number, margin = 0) => closed.some((a) => (e - a.e) ** 2 + (n - a.n) ** 2 < (a.r + margin) ** 2);
    const clearedGroups = new Set<number>();
    for (const f of this.folk) if (f.home && !f.occasion && inside(f.home.e, f.home.n, 1)) clearedGroups.add(f.group);
    const plans = this.o.walkers;
    for (const f of this.folk) {
      f.phase = 'calm';
      f.t = 0;
      f.answer = undefined;
      f.met = 0;
      f.fed = 0;
      f.cool = COOL_S;
      f.clear = true;
      f.done = false;
      f.progress = 0;
      f.hails = 0;
      f.hailedAt = -Infinity;
      f.far = undefined;
      if (f.home) {
        f.away = f.occasion ? f.occasion !== occasion : clearedGroups.has(f.group);
        f.facing = f.home.facing;
        f.pose = 'own';
        const h = f.home.floating ? f.home.h + waterLevel : f.home.h;
        f.mover.teleport(f.home.e, f.home.n, h, f.facing);
      } else {
        const w = f.walk!;
        const p = plans[f.i]!;
        for (const k of Object.keys(w)) if (!['seg', 'dir', 's', 'v', 'side', 'pace', 'inside', 'mate'].includes(k)) delete w[k];
        w.seg = p.seg;
        w.dir = p.dir;
        w.s = p.s;
        w.v = p.v;
        w.pace = p.v;
        w.side = p.side;
        f.pose = 'walk';
        f.away = false;
        this.placeWalker(f, 0);
        w.inside = inside(f.mover.pose.e, f.mover.pose.n);
        f.mover.teleport(f.mover.pose.e, f.mover.pose.n, f.mover.pose.h, f.mover.pose.heading);
      }
      f.mover.active = !f.away && !(f.walk?.inside ?? false);
      f.carNear = undefined;
      f.inWay = undefined;
      f.heldOff = undefined;
      f.back = undefined;
      f.clearFor = undefined;
    }
    this.near.length = 0;
    // (cars and people) The standing people a driver looks for, by square: on their feet, on the ground.
    this.filed = new Map();
    for (const f of this.folk) {
      if (!f.home || f.away || f.home.floating || f.act === ACTS.sit || f.act === ACTS.lounge) continue;
      const k = fileKey(f.home.e, f.home.n);
      const list = this.filed.get(k);
      if (list) list.push(f);
      else this.filed.set(k, [f]);
    }
  }

  /**
   * handoff: (cars and people) Everyone on their feet and about within `r` m of (e, n), as their movers, for the
   * road's traffic (the list is reused: the caller's until the next call). Whoever is found knows a vehicle is near.
   */
  within(e: number, n: number, r: number): readonly Mover[] {
    const out = this.found;
    out.length = 0;
    const tick = this.ticks;
    for (const f of this.walkers) {
      if (!f.mover.active) continue;
      const p = f.mover.pose;
      if (Math.abs(p.e - e) > r || Math.abs(p.n - n) > r) continue;
      f.carNear = tick;
      out.push(f.mover);
    }
    // (One who has stepped back is no more than CAR_ASIDE_MAX_M from where they are filed.)
    const reach = r + CAR_ASIDE_MAX_M + 0.5;
    const i0 = Math.floor((e - reach) / FILE_M);
    const i1 = Math.floor((e + reach) / FILE_M);
    const j0 = Math.floor((n - reach) / FILE_M);
    const j1 = Math.floor((n + reach) / FILE_M);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const list = this.filed.get((i + 2048) * 4096 + j + 2048);
        if (!list) continue;
        for (const f of list) {
          if (!f.mover.active) continue;
          const p = f.mover.pose;
          if (Math.abs(p.e - e) > r || Math.abs(p.n - n) > r) continue;
          f.carNear = tick;
          out.push(f.mover);
        }
      }
    }
    return out;
  }

  /** handoff: (cars and people) A driver is stopping for this person, or its body is held off them (RoadTraffic.warn). */
  warned(m: Mover, hard = false): void {
    const f = this.folkOf(m);
    if (!f) return;
    f.inWay = this.ticks;
    if (hard) f.heldOff = this.ticks;
  }

  /**
   * (the lead, O-79) A post of the garrison calls its own people to the gull, however far off it is: the battery's
   * crew when the klaxon goes (SamPlay). Whoever of the group is about, standing and calm answers as told from where
   * they stand, facing the gull, and keeps it up for `holdS` after the notice ('point': the arm stays out while the
   * launchers come round; 'note': looks up, then writes it down, facing it). It is a thing seen, as an answer from
   * further off is (`far`): no deed, no voice, nothing for a soldier to hear, and nobody beside the gull waits for it
   * (it is not the town's one answer at a time). True if anyone answered.
   */
  call(group: number, answer: 'point' | 'salute' | 'note', holdS = 0): boolean {
    let any = false;
    for (const f of this.folk) {
      if (f.group !== group || !f.home || f.away || f.occasion || f.phase !== 'calm' || !f.mover.active) continue;
      f.hailedAt = this.t;
      // Each in his own time (CALL_NOTICE_S): a klaxon turns no two heads at once.
      f.noticeFor = CALL_NOTICE_S[0] + (CALL_NOTICE_S[1] - CALL_NOTICE_S[0]) * hash01(this.seed, f.key, 13000);
      f.answer = answer;
      f.done = true;
      f.far = true;
      f.hold = this.t + f.noticeFor + WINDUP[answer] + Math.max(0, holdS);
      this.called++;
      this.next(f, 'notice');
      any = true;
    }
    return any;
  }

  /**
   * (enrich3) Something of theirs has just been taken: whoever of `group` is planned within a hand of (e, n) answers it
   * with `answer`, and keeps it up for `holdS`. In turn like everyone else: while another is answering the gull, or has
   * just done, this gives false and may be asked again; but one already on the gull's case for some lesser reason (it had
   * come close) drops that for this, before the deed or as soon as it is done. `aside`: with the one who answers, and
   * holding nobody up.
   */
  minds(group: number, e: number, n: number, answer: Answer, holdS = 0, aside = false): boolean {
    const f = this.folk.find((x) => x.group === group && x.home && Math.hypot(x.home.e - e, x.home.n - n) < 0.3);
    if (!f || f.away || f.occasion || !f.mover.active || f.phase === 'act') return false;
    if (!aside) {
      const own = this.answering === f || f.phase === 'after';
      // Somebody else's turn, but only begun: theirs is the better claim. A deed under way is seen out.
      if (this.answering !== f && this.answering && !this.answering.far && this.answering.phase === 'act') return false;
      if (!own && this.t < this.nextAnswerAt) return false;
      if (this.answering && !own) this.next(this.answering, 'after');
      this.answering = f;
    }
    f.met++;
    f.clear = false;
    f.cool = 0;
    f.done = false;
    f.far = aside ? true : undefined;
    f.hailedAt = this.t;
    f.answer = answer;
    f.noticeFor = NOTICE_S * (1 + hash01(this.seed, f.key, f.met + 5000));
    f.hold = holdS > 0 ? this.t + f.noticeFor + WINDUP[answer] + holdS : undefined;
    this.given[answer] = (this.given[answer] ?? 0) + 1;
    this.next(f, 'notice');
    return true;
  }

  /** The person a mover is, if it is one of the town's. */
  folkOf(m: Mover): Folk | undefined {
    if (m.kind !== 'person') return undefined;
    const i = Number(m.id.slice(m.id.indexOf(':') + 1));
    return this.folk[i]?.mover === m ? this.folk[i] : undefined;
  }

  step(dt: number, ctx: MoverContext): void {
    if (dt <= 0) return;
    this.t += dt;
    this.ticks++;
    const g = ctx.gull;
    this.near.length = 0;
    // (U-7) The answer in hand is over once its deed is done (its act ended, or it was put away): the next may follow
    // ANSWER_GAP_S later.
    const a = this.answering;
    if (a && (a.away || a.phase === 'after' || a.phase === 'calm')) {
      this.answering = undefined;
      // (pushback) An answer from further off holds nobody beside the gull up.
      if (!a.far) this.nextAnswerAt = this.t + ANSWER_GAP_S;
      this.nextHailAt = this.t + (this.hailed >= HAIL.fresh ? HAIL.usedS : HAIL.gapS);
    }
    if (g && !this.answering && this.t >= this.nextHailAt && this.t >= this.nextAnswerAt && this.ticks % HAIL_EVERY === 0) this.hail(g);
    for (const f of this.folk) {
      if (f.away) continue;
      const p = f.mover.pose;
      // Far off, a walker is moved on now and then (by the time since): nobody near enough to see it is.
      if (f.walk && f.phase === 'calm' && (!g || Math.abs(g.pos.e - p.e) > FAR_M || Math.abs(g.pos.n - p.n) > FAR_M)) {
        if ((this.ticks + f.i) % FAR_EVERY === 0) this.moveWalker(f, dt * FAR_EVERY, ctx, true);
        f.cool += dt;
        f.clear = true;
        continue;
      }
      const thinking = !!g && Math.abs(g.pos.e - p.e) < THINK_M && Math.abs(g.pos.n - p.n) < THINK_M;
      if (thinking) this.near.push(f);
      if (thinking || f.phase !== 'calm' || f.splatted) this.think(f, dt, ctx);
      else {
        f.cool += dt;
        f.clear = true;
        this.unlook(f);
      }
      if (f.walk) this.moveWalker(f, dt, ctx);
      else {
        // (cars and people) One standing in a vehicle's way steps back out of it, and comes back when it has gone.
        if (f.back || (f.inWay !== undefined && this.ticks - f.inWay <= CAR_WARNED_TICKS && f.phase === 'calm')) this.mindCars(f, dt);
        if (f.up) this.seat(f, ctx);
        if (f.home!.floating && f.phase === 'calm') f.mover.place(p.e, p.n, f.home!.h + ctx.waterLevel, f.facing);
      }
    }
  }

  // ------------------------------------------------------------------ walking

  /** On along their route at the pace they are going (stopped while they answer the gull, unless running). */
  private moveWalker(f: Folk, dt: number, ctx: MoverContext, far = false): void {
    const w = f.walk!;
    const len = this.o.routeLength(w.seg);
    // (the lead, O-39) A patrol turns about together: whoever turned last (a street's end, the tank, a file's
    // ground) is followed, on the same footway.
    const other = w.mate === undefined ? undefined : this.folk[w.mate]?.walk;
    const mate = other && other.seg === w.seg && Math.abs(other.s - w.s) < MATE_REACH_M ? other : undefined;
    if (mate && mate.dir !== w.dir && (mate.turned ?? -1) > (w.turned ?? -1)) {
      w.dir = mate.dir;
      w.side = Math.abs(w.side) * (mate.side < 0 ? -1 : 1);
      w.turned = mate.turned;
    }
    const dir0 = w.dir;
    let v = 0;
    if (f.phase === 'calm') v = w.pace;
    else if ((f.answer === 'flee' || f.answer === 'chase') && f.phase === 'act') v = f.answer === 'flee' ? RUN_MPS : CHASE_MPS;
    // A gull on its feet just ahead: they wait for it (or it is the one they are chasing).
    const g = ctx.gull;
    if (v > 0 && g && (g.onFoot || g.afloat) && f.answer !== 'chase') {
      const p = f.mover.pose;
      const fe = Math.sin(p.heading);
      const fn = Math.cos(p.heading);
      const de = g.pos.e - p.e;
      const dn = g.pos.n - p.n;
      const ahead = de * fe + dn * fn;
      if (ahead > 0 && ahead < GIVE_WAY_M + 0.3 && Math.abs(de * fn - dn * fe) < 0.5 && Math.abs(g.pos.h - p.h) < 1) v = 0;
    }
    // (the lead, O-63) Facing about (a street's end, the tank, a start): they stand and turn before they walk on.
    if (v > 0 && w.turning && f.answer !== 'chase') v = 0;
    // handoff: (garrison) The garrison's tank coming: wait at the edge of its way (one already in it walks on, out of it).
    let still = false;
    let squeeze = false;
    let pinned = false;
    let aside = false;
    // (cars and people) In the tank's way (not under its hull): it is waiting for them, so they wait there for nobody.
    let inTanksWay = false;
    if (w.aside && (w.asideCar ? this.carsWay : this.keepOut)) {
      // (Their own way waits meanwhile: no step along it, and none across their road.)
      v = 0;
      still = true;
      aside = this.keepAside(f, w, f.mover.pose, len, dt);
    } else if (this.keepOut) {
      const p = f.mover.pose;
      const here = this.keepOut(p.e, p.n, 0.3);
      inTanksWay = here === 1;
      // The way they go along their route, and the way they are stepping across it (to the footway on their side).
      const a = this.o.routeAt(w.seg, w.s);
      const b = this.o.routeAt(w.seg, Math.max(0, Math.min(len, w.s + w.dir * 0.5)));
      const ul = Math.hypot(b.e - a.e, b.n - a.n) || 1;
      const ue = (b.e - a.e) / ul;
      const un = (b.n - a.n) / ul;
      // The step across their road (the street's frame: its own direction, `across` to its left) to the footway on
      // their side (`want`, as the street last worked it out): not into its hull; the step across waits.
      const ww = w as Walk & { across?: number; want?: number };
      if (here !== 2 && ww.across !== undefined && ww.want !== undefined) {
        const to = w.dir * Math.sign(w.side || 1) * ww.want - ww.across;
        const k = Math.sign(to) * w.dir;
        if (Math.abs(to) > 0.02 && this.keepOut(p.e - un * k, p.n + ue * k, 0.3) === 2) still = true;
      }
      if (v > 0) {
        const there = this.keepOut(p.e + ue, p.n + un, 0.3);
        // Not into its way: they wait at its edge. One already in its way, walking into its hull, turns back; one
        // under its hull's edge walks on, out of it.
        if (there === 1 && here === 0) v = 0;
        else if (there === 2 && here === 1) {
          if ((w.dir === 1 ? w.s : len - w.s) > 1) {
            // Back the way they came on the same footway (side turned with them: a walker keeps to their left of
            // the way they go, and a turn of `dir` alone would send them across the street, into its way).
            w.dir = w.dir === 1 ? -1 : 1;
            w.side = -w.side;
          } else {
            // No way back (their path ends behind them): across the street to the side out of its way, and wait.
            // (The street's frame: the route's own direction, and `across` to its left.)
            const se = w.dir * ue;
            const sn = w.dir * un;
            const across = (p.e - a.e) * -sn + (p.n - a.n) * se;
            const there2 = this.keepOut(p.e + sn * 2 * across, p.n - se * 2 * across, 0.3);
            if (there2 < here) w.side = Math.abs(w.side) * (across > 0 ? -1 : 1) * w.dir;
            // (garrison, second sitting) Caught there a while (a corner, the tank waiting for them): they squeeze by
            // along its side, as people do, and it waits until they have.
            const ww2 = w as Walk & { pinned?: number };
            ww2.pinned = (ww2.pinned ?? 0) + dt;
            pinned = true;
            if (ww2.pinned < PINNED_S) v = 0;
            else if (this.stepAside(w, p, ue, un)) {
              // (the lead) Not through its hull: their way on may cross its corner (a road's end where it turns, and
              // one walked through its bow). They step aside, it goes by, they step back.
              v = 0;
              aside = true;
            } else squeeze = true;
          }
        } else if (there === 2 && here === 0) v = 0;
        else if (here === 2 && this.keepOut(p.e + ue * 0.6, p.n + un * 0.6, 0.05) === 2) {
          // (cars and people) Under its hull's edge with their way on through the hull itself (its bow swung over
          // one turning about at a path's end, and they walked back across it): the nearest place off it, and
          // there until it has gone; with nowhere to go they stand, and it backs off.
          v = 0;
          const to = this.offTheHull(p);
          if (to) {
            w.aside = { e: 0, n: 0, toE: to.e - p.e, toN: to.n - p.n };
            w.asideCar = undefined;
            aside = true;
          }
        }
      }
      if (!pinned) (w as Walk & { pinned?: number }).pinned = 0;
      if (squeeze) still = false;
    }
    // (the lead, O-39) A patrol keeps together. While the other soldier is held up on their own account, this one
    // stands; going the same way, the one behind makes up or loses what the gap is out by.
    let forMate = false;
    if (v > 0 && mate) {
      // (Not in the tank's way: it waits for whoever is in it, and the other soldier, stood aside for a car that was
      // itself waiting for the tank, kept this one there and the tank at a stand for three minutes.)
      if (mate.held && !inTanksWay) {
        v = 0;
        forMate = true;
      } else if (mate.dir === w.dir && (mate.s - w.s) * w.dir > 0) {
        const out = (mate.s - w.s) * w.dir - MATE_GAP_M;
        v *= Math.max(0.6, Math.min(1.3, 1 + 0.5 * out));
      }
    }
    // (cars and people) The road's traffic: not a step into a vehicle's body or its way (they wait at its edge); one
    // caught in its way goes on out of it, or stands aside.
    const cw = this.carsWay;
    if (cw && !w.aside && f.carNear !== undefined && this.ticks - f.carNear <= CAR_NEAR_TICKS && f.answer !== 'chase') {
      const p = f.mover.pose;
      const here = cw(p.e, p.n, BODY_R, p.h);
      const a = this.o.routeAt(w.seg, w.s);
      const b = this.o.routeAt(w.seg, Math.max(0, Math.min(len, w.s + w.dir * 0.5)));
      const ul = Math.hypot(b.e - a.e, b.n - a.n) || 1;
      const ue = (b.e - a.e) / ul;
      const un = (b.n - a.n) / ul;
      if (f.heldOff !== undefined && this.ticks - f.heldOff <= CAR_HARD_TICKS && this.asideForCars(w, p, CAR_HARD_AIR_M)) {
        // A vehicle's body is held off them (it would swing onto them where they stand): they give it room.
        v = 0;
        still = true;
        aside = true;
      } else if (here === 0) {
        // (In the tank's way they go on into a vehicle's way, never its body: the driver stops for them, and may
        // be waiting for the tank, which is waiting for them.)
        if (v > 0 && cw(p.e + ue * CAR_STEP_M, p.n + un * CAR_STEP_M, BODY_R, p.h) > (inTanksWay ? 1 : 0)) v = 0;
        // Nor the step across their road to the footway on their side (as for the tank).
        const ww = w as Walk & { across?: number; want?: number };
        if (ww.across !== undefined && ww.want !== undefined) {
          const to = w.dir * Math.sign(w.side || 1) * ww.want - ww.across;
          const k = Math.sign(to) * w.dir * CAR_STEP_M;
          if (Math.abs(to) > 0.02 && cw(p.e - un * k, p.n + ue * k, BODY_R, p.h) > 0) still = true;
        }
      } else if (here === 1) {
        let out = false;
        for (let k = 0.5; k <= CAR_OUT_M; k += 0.5) {
          const c = cw(p.e + ue * k, p.n + un * k, BODY_R, p.h);
          if (c === 2) break;
          if (c === 0) {
            out = true;
            break;
          }
        }
        if (out) {
          // On out of it, and not kept in it by the other soldier's wait (a wait for the gull or for the tank
          // stands: one walked on into the tank's tail at their own pace with a car behind them).
          if (f.phase === 'calm' && !w.turning && (v > 0 || forMate)) {
            v = Math.max(v, w.pace);
            forMate = false;
          }
        } else if (this.ticks - (w.noAside ?? -CAR_LOOK_AGAIN_TICKS) >= CAR_LOOK_AGAIN_TICKS && this.asideForCars(w, p)) {
          v = 0;
          still = true;
          aside = true;
        } else {
          if (!w.aside) w.noAside = this.ticks;
          if (v > 0 && cw(p.e + ue * 0.35, p.n + un * 0.35, BODY_R, p.h) === 2) v = 0;
        }
      } else if (v > 0 && cw(p.e + ue * 0.35, p.n + un * 0.35, BODY_R, p.h) === 2) {
        // Against a body: not further into it (one who can goes round by standing aside).
        if (this.ticks - (w.noAside ?? -CAR_LOOK_AGAIN_TICKS) >= CAR_LOOK_AGAIN_TICKS && this.asideForCars(w, p)) {
          still = true;
          aside = true;
        } else if (!w.aside) w.noAside = this.ticks;
        v = 0;
      }
    }
    if (w.mate !== undefined) w.held = v <= 0 && !forMate;
    if (v > 0) {
      // Not onto a file's own ground: turn back short of it (one already on it walks on, out of sight).
      if (this.closed.length && !w.inside) {
        const ahead = this.o.routeAt(w.seg, Math.max(0, Math.min(len, w.s + w.dir * 1.5)));
        if (this.closed.some((a) => (ahead.e - a.e) ** 2 + (ahead.n - a.n) ** 2 < a.r * a.r)) w.dir = w.dir === 1 ? -1 : 1;
      }
      w.s += w.dir * v * dt;
      if (w.s < 0 || w.s > len) {
        // A path's end: turn round.
        w.s = w.s < 0 ? -w.s : 2 * len - w.s;
        w.s = Math.max(0, Math.min(len, w.s));
        w.dir = w.dir === 1 ? -1 : 1;
      }
    }
    if (w.dir !== dir0) w.turned = this.t;
    w.v = v > 0 ? v : 0.01;
    this.placeWalker(f, dt, far, still);
    if (this.closed.length) {
      const was = w.inside;
      const p = f.mover.pose;
      w.inside = this.closed.some((a) => (p.e - a.e) ** 2 + (p.n - a.n) ** 2 < a.r * a.r);
      if (was !== w.inside) f.mover.active = !w.inside;
    }
    if (f.phase === 'calm') f.pose = v > 0 || aside || w.catching ? 'walk' : 'stand';
  }

  /**
   * (the lead) A place to stand aside for the tank: the nearest to either hand of their way that is out of its way by
   * ASIDE_ROOM_M, on the level with where they are (not a roof, a wall's top, a quay's edge or the water) and reached
   * without going under its hull. False where there is none (they squeeze by, as before).
   */
  private stepAside(w: Walk, p: { e: number; n: number; h: number }, ue: number, un: number): boolean {
    const here = this.o.feet(p.e, p.n, p);
    let best: number | undefined;
    for (const hand of [1, -1]) {
      for (let k = 0.5; k <= ASIDE_MAX_M && (best === undefined || k < Math.abs(best)); k += 0.5) {
        const e = p.e - un * k * hand;
        const n = p.n + ue * k * hand;
        if (Math.abs(this.o.feet(e, n, { h: here }) - here) > ASIDE_LEVEL_M + k / 6 || this.keepOut!(e, n, 0.25) === 2) break;
        if (this.keepOut!(e, n, ASIDE_ROOM_M) === 0) {
          best = k * hand;
          break;
        }
      }
    }
    if (best === undefined) return false;
    w.aside = { e: 0, n: 0, toE: -un * best, toN: ue * best };
    return true;
  }

  /**
   * (cars and people) One under the tank's hull's edge whose way on is through the hull: the nearest level place
   * clear of it and of its way, reached without crossing the hull. Undefined where there is none within ASIDE_MAX_M.
   */
  private offTheHull(p: { e: number; n: number; h: number }): { e: number; n: number } | undefined {
    const ko = this.keepOut!;
    const here = this.o.feet(p.e, p.n, p);
    let best: { e: number; n: number } | undefined;
    let bestK = Infinity;
    for (let i = 0; i < 12; i++) {
      const ce = Math.sin((i * Math.PI) / 6);
      const cn = Math.cos((i * Math.PI) / 6);
      for (let k = 0.5; k <= ASIDE_MAX_M && k < bestK; k += 0.5) {
        const e = p.e + ce * k;
        const n = p.n + cn * k;
        if (ko(e, n, 0.05) === 2 || Math.abs(this.o.feet(e, n, { h: here }) - here) > ASIDE_LEVEL_M + k / 6) break;
        if (ko(e, n, ASIDE_ROOM_M) !== 0) continue;
        best = { e, n };
        bestK = k;
        break;
      }
    }
    return best;
  }

  /**
   * (the lead) One stood aside for the tank: on to their place aside, there until their own way is clear of it, then
   * back. Whether they are stepping (not standing).
   */
  private keepAside(f: Folk, w: Walk, p: { e: number; n: number; h: number }, len: number, dt: number): boolean {
    const as = w.aside!;
    const be = p.e - as.e;
    const bn = p.n - as.n;
    const a = this.o.routeAt(w.seg, w.s);
    const b = this.o.routeAt(w.seg, Math.max(0, Math.min(len, w.s + w.dir * 0.5)));
    const ul = Math.hypot(b.e - a.e, b.n - a.n) || 1;
    let clear: boolean;
    if (w.asideCar) {
      // (cars and people) Their own way clear of every vehicle and its way, and no driver stopping for them now.
      const cw = this.carsWay!;
      const warned = f.inWay !== undefined && this.ticks - f.inWay <= CAR_WARNED_TICKS;
      clear = !warned && cw(be, bn, BODY_R + 0.1, p.h) === 0 && cw(be + (b.e - a.e) / ul, bn + (b.n - a.n) / ul, BODY_R + 0.1, p.h) === 0;
      // And the walk back to it: the straight line there crosses no vehicle and no vehicle's way (one came back
      // through a Land Rover's quarter as it turned in beside them).
      const back = Math.hypot(as.e, as.n);
      for (let x = 0.5; clear && x < back; x += 0.5) {
        const k = 1 - x / back;
        clear = cw(be + as.e * k, bn + as.n * k, BODY_R + 0.1, p.h) === 0;
      }
      // No longer clear on the way back: they stop where they are (and step off again if that is in a way).
      if (!clear && as.toE === 0 && as.toN === 0 && back > 0.05) {
        as.toE = as.e;
        as.toN = as.n;
      }
      // Where they stand has come into a vehicle's way (the other lane's), or its body is held off them: somewhere else.
      const hard = f.heldOff !== undefined && this.ticks - f.heldOff <= CAR_HARD_TICKS;
      const rest = Math.hypot(as.toE - as.e, as.toN - as.n) < 0.05;
      if (!clear && warned && rest && (hard || cw(p.e, p.n, BODY_R, p.h) > 0)) {
        const to = this.clearPlace(p.e, p.n, p.h, hard ? CAR_HARD_AIR_M : CAR_AIR_M);
        if (to) {
          as.toE = to.e - be;
          as.toN = to.n - bn;
        }
      }
      // (The tank as well.) Out of its way where they stand, they stay there while its way is over their own. In
      // its way, it is waiting for them, and the vehicle they stood aside for may be waiting for it: a place clear
      // of both, or of the tank alone (a driver stops for them), or else back to their own way and on out of it.
      const ko = this.keepOut;
      const tank = ko ? ko(p.e, p.n, 0.3) : 0;
      if (ko && tank === 0 && clear && (ko(be, bn, 0.3) !== 0 || ko(be + (b.e - a.e) / ul, bn + (b.n - a.n) / ul, 0.3) !== 0)) clear = false;
      if (tank > 0 && !clear && rest) {
        const to = this.clearPlace(p.e, p.n, p.h, CAR_AIR_M) ?? this.clearPlace(p.e, p.n, p.h, CAR_AIR_M, true);
        if (to) {
          as.toE = to.e - be;
          as.toN = to.n - bn;
        } else clear = true;
      }
    } else {
      clear = this.keepOut!(be, bn, 0.3) === 0 && this.keepOut!(be + (b.e - a.e) / ul, bn + (b.n - a.n) / ul, 0.3) === 0;
      // (cars and people) Its way has come over where they stand aside (it has turned, or come on round a corner):
      // somewhere else, or with nowhere to go back to their own way, and on out of it.
      if (!clear && Math.hypot(as.toE - as.e, as.toN - as.n) < 0.05 && this.keepOut!(p.e, p.n, 0.3) > 0) {
        const to = this.offTheHull(p);
        if (to) {
          as.toE = to.e - be;
          as.toN = to.n - bn;
        } else clear = true;
      }
    }
    if (clear) as.toE = as.toN = 0;
    const de = as.toE - as.e;
    const dn = as.toN - as.n;
    const d = Math.hypot(de, dn);
    const go = ASIDE_MPS * dt;
    if (d <= go) {
      as.e = as.toE;
      as.n = as.toN;
      if (clear) {
        w.aside = undefined;
        w.asideCar = undefined;
      }
      return false;
    }
    const ne = as.e + (de / d) * go;
    const nn = as.n + (dn / d) * go;
    // (cars and people) Never a step into a vehicle's body.
    if (w.asideCar && this.intoBody(be + ne, bn + nn, p.e, p.n, BODY_R, p.h)) {
      // (the lead) Their place aside lies beyond the body that has come to them: another, from where they stand, or
      // none and they stay.
      if (this.carsWay!(p.e, p.n, BODY_R, p.h) === 2) {
        const to = this.clearPlace(p.e, p.n, p.h, CAR_HARD_AIR_M);
        as.toE = to ? to.e - be : as.e;
        as.toN = to ? to.n - bn : as.n;
      }
      return true;
    }
    if (w.asideCar && this.keepOut && this.keepOut(be + ne, bn + nn, 0.25) === 2 && this.keepOut(p.e, p.n, 0.25) !== 2) return true;
    as.e = ne;
    as.n = nn;
    return true;
  }

  /**
   * (the lead) Whether a step from (pe, pn) to (e, n) is one into a vehicle's body: from outside it into the air
   * kept about it, or, for one already in that air (it turned its nose onto them where they stood), on into its own
   * sides. Neither is taken. In the air they may move as they like (out past a corner is a hair further in by the
   * end before it is out by the side), and one inside a body's sides may only come out.
   */
  private intoBody(e: number, n: number, pe: number, pn: number, r: number, h: number): boolean {
    const cw = this.carsWay;
    if (!cw || cw(e, n, r, h) !== 2) return false;
    if (cw(pe, pn, r, h) !== 2) return true;
    const deep = this.carsDeep;
    if (!deep) return false;
    const to = deep(e, n, r, h);
    return to > 0 && to > deep(pe, pn, r, h) + 1e-6;
  }

  /**
   * (cars and people) The nearest place to stand clear of the road's traffic from (pe, pn): out of every vehicle's
   * body and way by CAR_AIR_M, on the level with where they are (not a wall's top, a quay's edge or the water), and
   * reached without crossing a body. Undefined where there is none within CAR_ASIDE_MAX_M. With `tankOnly`, a place
   * out of the tank's way that is in no vehicle's body: for one the tank is waiting for.
   */
  private clearPlace(pe: number, pn: number, h: number, air = CAR_AIR_M, tankOnly = false): { e: number; n: number } | undefined {
    const cw = this.carsWay!;
    const here = this.o.feet(pe, pn, { h });
    // (the lead) Nor by a way that leads into a body's own sides (or further in than where they stand): read every
    // quarter metre, since a body's corner between two half-metre readings was walked through.
    const deep = this.carsDeep;
    const deep0 = deep ? Math.max(0, deep(pe, pn, BODY_R, h)) : 0;
    let best: { e: number; n: number } | undefined;
    let bestK = Infinity;
    for (let i = 0; i < 12; i++) {
      const ce = Math.sin((i * Math.PI) / 6);
      const cn = Math.cos((i * Math.PI) / 6);
      for (let k = 0.5; k <= CAR_ASIDE_MAX_M && k < bestK; k += 0.5) {
        const e = pe + ce * k;
        const n = pn + cn * k;
        if (deep && (deep(e - ce * 0.25, n - cn * 0.25, BODY_R, h) > deep0 + 1e-6 || deep(e, n, BODY_R, h) > deep0 + 1e-6)) break;
        const c = cw(e, n, BODY_R + air, h);
        if (c === 2 && k > 0.5 && cw(e, n, BODY_R, h) === 2) break;
        // (`tankOnly`: out of the tank's way and of every vehicle's body, whatever vehicle's way it is in.)
        if (tankOnly ? c === 2 && cw(e, n, BODY_R, h) === 2 : c !== 0) continue;
        // (Nor in the tank's way: it waits for whoever stands there, and they for the car.)
        if (this.keepOut && this.keepOut(e, n, ASIDE_ROOM_M) !== 0) continue;
        if (Math.abs(this.o.feet(e, n, { h: here }) - here) > ASIDE_LEVEL_M + k / 6) break;
        best = { e, n };
        bestK = k;
        break;
      }
    }
    return best;
  }

  /** (cars and people) A walker in a vehicle's way with nowhere to go on to: a place to stand aside, if there is one. */
  private asideForCars(w: Walk, p: { e: number; n: number; h: number }, air = CAR_AIR_M): boolean {
    const to = this.clearPlace(p.e, p.n, p.h, air);
    if (!to) return false;
    w.aside = { e: 0, n: 0, toE: to.e - p.e, toN: to.n - p.n };
    w.asideCar = true;
    return true;
  }

  /**
   * (cars and people) One who stands, in a vehicle's way: back out of it to a clear place at a walk, there until
   * their own place has been clear CAR_BACK_S, then back to it. A step into a vehicle's body is not taken.
   */
  private mindCars(f: Folk, dt: number): void {
    const cw = this.carsWay;
    const h = f.home!;
    if (!cw || h.floating || f.act === ACTS.sit || f.act === ACTS.lounge) return;
    const p = f.mover.pose;
    const warned = f.inWay !== undefined && this.ticks - f.inWay <= CAR_WARNED_TICKS;
    const hard = f.heldOff !== undefined && this.ticks - f.heldOff <= CAR_HARD_TICKS;
    if (!f.back) {
      if (!warned || f.phase !== 'calm') return;
      const to = this.clearPlace(p.e, p.n, p.h, hard ? CAR_HARD_AIR_M : CAR_AIR_M);
      if (!to) return;
      f.back = to;
      f.clearFor = 0;
    } else if (Math.hypot(f.back.e - p.e, f.back.n - p.n) < 0.05) {
      // Where they stepped back to is in a vehicle's way too, or its body is held off them there: somewhere else.
      // The tank's way over it: out of that first (it is waiting for them, and the vehicle may be waiting for it).
      const tank = this.keepOut !== undefined && this.keepOut(p.e, p.n, 0.3) > 0;
      if (tank || (warned && (hard || cw(p.e, p.n, BODY_R, p.h) > 0))) {
        const to = this.clearPlace(p.e, p.n, p.h, hard ? CAR_HARD_AIR_M : CAR_AIR_M) ?? (tank ? this.clearPlace(p.e, p.n, p.h, CAR_AIR_M, true) : undefined);
        if (to) f.back = to;
      }
    }
    if (f.phase !== 'calm') return;
    const homeClear = !warned && cw(h.e, h.n, BODY_R + CAR_AIR_M, h.h) === 0;
    f.clearFor = homeClear ? (f.clearFor ?? 0) + dt : 0;
    const home = f.clearFor > CAR_BACK_S;
    const to = home ? h : f.back;
    const de = to.e - p.e;
    const dn = to.n - p.n;
    const d = Math.hypot(de, dn);
    if (d < 0.02) {
      if (home) {
        f.back = undefined;
        f.pose = 'own';
        f.facing = h.facing;
        f.mover.place(h.e, h.n, h.h, f.facing);
      } else f.pose = 'stand';
      return;
    }
    const step = Math.min(d, ASIDE_MPS * dt);
    const e = p.e + (de / d) * step;
    const n = p.n + (dn / d) * step;
    if (this.intoBody(e, n, p.e, p.n, BODY_R - 0.02, p.h) || (this.keepOut !== undefined && this.keepOut(e, n, 0.25) === 2 && this.keepOut(p.e, p.n, 0.25) !== 2)) {
      f.pose = 'stand';
      return;
    }
    f.facing = turnTo(f.facing, Math.atan2(de, dn), dt * 6);
    f.pose = 'walk';
    f.mover.place(e, n, d - step < 0.02 && home ? h.h : this.o.feet(e, n, p), f.facing);
  }

  /** Put a walker where their route and the pavement say, feet on what is drawn, easing up and down a step. */
  private placeWalker(f: Folk, dt: number, far = false, still = false): void {
    const w = f.walk!;
    w.wantEvery = far ? 2 : 0.5;
    // (garrison) `still`: not a step across their road this time (the tank is there).
    const at = this.o.walkAt(w, still ? 0 : dt);
    // (the lead, 14 December) Near the gull too the feet run straight between where they are read and the next
    // reading ahead: held as read between the two, a walker down the bank at the foot of Castle Steps (4.7 m in 2 m)
    // stood 0.3 m over it before the next reading, and the feet's ease after it made that 1.4 m.
    const every = far ? FEET_FAR_M : FEET_EVERY_M;
    const as = w.aside;
    let pe = at.e;
    let pn = at.n;
    if (as) {
      pe += as.e;
      pn += as.n;
    }
    // (the lead, O-63) The way they face, and the way to where their way has them: they come round to it as a person
    // does, stand to turn when it is behind them, and are walked, never moved, to a place that has jumped.
    const stepping = !!as && Math.hypot(as.toE - as.e, as.toN - as.n) > 0.05;
    const calm = f.phase === 'calm' || f.answer === 'flee';
    const was = f.mover.pose;
    const first = dt <= 0 || !w.shown;
    w.shown = true;
    const toE = pe - was.e;
    const toN = pn - was.n;
    const to = first ? 0 : Math.hypot(toE, toN);
    let want = f.facing;
    if (stepping) want = Math.atan2(as.toE - as.e, as.toN - as.n);
    else if (calm && to > LAG_FACE_M && to < LAG_GIVE_UP_M) want = Math.atan2(toE, toN);
    else if (calm && Math.hypot(at.de, at.dn) > 0.5) want = Math.atan2(at.de, at.dn);
    let heading = want;
    let hold = false;
    if (!first && (calm || stepping)) {
      heading = turnTo(was.heading, want, (f.answer === 'flee' && f.phase !== 'calm' ? RUN_TURN : WALK_TURN) * dt);
      hold = Math.abs(Math.atan2(Math.sin(want - heading), Math.cos(want - heading))) > TURN_HOLD;
    }
    w.turning = hold;
    let lag = 0;
    if (!first && to < LAG_GIVE_UP_M) {
      const going = calm || stepping || (f.answer === 'chase' && f.phase === 'act');
      const cap = hold || !going ? 0 : Math.max(CATCH_UP * w.v, CATCH_UP_MIN) * dt;
      if (to > cap) {
        pe = was.e + (cap > 0 ? (toE / to) * cap : 0);
        pn = was.n + (cap > 0 ? (toN / to) * cap : 0);
        lag = to - cap;
      }
    }
    // (cars and people) Never into a vehicle's body: the step that would be (along their way, across their road,
    // aside, or catching up with where their way has them) is not taken.
    const cw = this.carsWay;
    if (cw && !first && f.carNear !== undefined && this.ticks - f.carNear <= CAR_NEAR_TICKS && (pe !== was.e || pn !== was.n) && this.intoBody(pe, pn, was.e, was.n, BODY_R - 0.02, was.h)) {
      pe = was.e;
      pn = was.n;
      lag = Math.max(lag, to);
    }
    w.catching = lag > LAG_FEET_M && !hold;
    const moved = w.feetSeg !== w.seg || w.feetS === undefined || Math.abs(w.s - w.feetS) >= every;
    if (as || lag > LAG_FEET_M) {
      // (the lead) Stood aside for the tank, or off their way on the way back to it: their feet read where they
      // stand, and read afresh on their way once they are back.
      w.feetAt = this.o.feet(pe, pn, first ? at : was);
      w.feetSlope = 0;
      w.feetS = undefined;
    } else if (moved) {
      w.feetAt = this.o.feet(at.e, at.n, at);
      const go = Math.hypot(at.de, at.dn);
      w.feetSlope = go > 0.5 ? (this.o.feet(at.e + (at.de / go) * every, at.n + (at.dn / go) * every, at) - w.feetAt) / every : 0;
      // A step of more than a storey ahead is not a slope (a wall's top, a quay's edge): hold the feet as read.
      if (Math.abs(w.feetSlope * every) > 1.5) w.feetSlope = 0;
      w.feetS = w.s;
      w.feetSeg = w.seg;
    }
    w.yTo = w.feetAt! + w.feetSlope! * Math.min(every, Math.abs(w.s - (w.feetS ?? w.s)));
    const yTo = w.yTo!;
    const dy = yTo - (w.y ?? yTo);
    // (look3, review 4 U-14) as fast up as down: up a stepped path at a walk they sank half a metre into the steps.
    w.y = dt > 0 && Math.abs(dy) < 1.5 ? yTo - dy + Math.max(-2 * CLIMB_MPS * dt, Math.min(2 * CLIMB_MPS * dt, dy)) : yTo;
    const feetLag = Math.abs(w.feetSlope!) > STEEP ? FEET_STEEP_LAG_M : FEET_LAG_M;
    w.y = Math.max(yTo - feetLag, Math.min(yTo + feetLag, w.y));
    // Facing: the way they walk, unless they are minding the gull (think sets it).
    // (One stepping aside for the tank faces the way they step.)
    if (calm) f.facing = heading;
    f.mover.place(pe, pn, w.y, heading);
  }

  // ------------------------------------------------------------------ minding the gull

  private think(f: Folk, dt: number, ctx: MoverContext): void {
    const g = ctx.gull;
    const p = f.mover.pose;
    f.t += dt;
    f.cool += dt;
    if (!g) {
      this.calm(f);
      return;
    }
    const de = g.pos.e - p.e;
    const dn = g.pos.n - p.n;
    const flat = Math.hypot(de, dn);
    const tall = 1.68 * f.scale;
    const up = g.pos.h - p.h;
    const onFoot = g.onFoot;
    if (flat > FORGET_M) f.clear = true;
    // Stood on: the gull is on their head. A swat, at once, whoever they are.
    const onHead = onFoot && flat < BODY_R + 0.25 && up > tall - 0.3 && up < tall + 0.8;
    if (f.phase === 'calm' && f.splatted) {
      // Hit from above: whoever they are, they look up and shake both fists at the sky (even the sleeper wakes).
      f.splatted = false;
      this.meet(f, onFoot, flat, up, false, 'splatted');
      return;
    }
    if (f.phase === 'calm') {
      if (f.nature === 'ignore' && f.second === 'ignore' && !onHead) return;
      const noticed = onHead || (onFoot ? flat < NOTICE_FOOT_M && Math.abs(up) < 1.6 : flat < NOTICE_AIR_M && up > -1 && up < NOTICE_UP_M + tall);
      if (!noticed || (!onHead && (!f.clear || f.cool < COOL_S))) {
        this.unlook(f);
        return;
      }
      // (U-7) Someone else is answering the gull, or has just done: they look at it, and wait their turn. A walker
      // carries on, and a sitter stays in the seat (nobody gets up only to wait).
      if (!onHead && ((this.answering && !this.answering.far) || this.t < this.nextAnswerAt)) {
        if (f.home && !f.up && flat > 0.05) {
          f.pose = 'look';
          f.facing = turnTo(f.facing, Math.atan2(de, dn), dt * 4);
        }
        return;
      }
      // (pushback) Whoever was answering it from further off leaves it to them: one at a time.
      if (this.answering?.far) this.next(this.answering, 'after');
      this.meet(f, onFoot, flat, up, onHead);
      return;
    }
    const a = f.answer!;
    // Facing the gull while they mind it (not when running off, or asleep).
    if (a !== 'flee' && a !== 'ignore' && a !== 'guard' && flat > 0.05) f.facing = turnTo(f.facing, Math.atan2(de, dn), dt * 6);
    if (a === 'guard' && flat > 0.05) f.facing = turnTo(f.facing, Math.atan2(-de, -dn), dt * 4);
    switch (f.phase) {
      case 'notice':
        f.pose = a === 'ignore' ? 'own' : 'look';
        f.progress = Math.min(1, f.t / f.noticeFor);
        if (f.t >= f.noticeFor) this.next(f, 'windup');
        return;
      case 'windup': {
        const w = WINDUP[a];
        f.pose = poseOf(a, f);
        f.progress = w > 0 ? Math.min(1, f.t / w) * 0.5 : 0.5;
        // A kicker holds the leg back for a gull that is still walking in: the swing waits for it to come into reach
        // (the drawn-back leg is the warning), and is given anyway, at nothing, if it does not come or goes.
        if (a === 'kick' && f.t >= w && f.t < w + KICK_WAIT_S && onFoot && flat > KICK_REACH && flat < KICK_REACH + 2) return;
        if (f.t >= w) {
          this.next(f, 'act');
          this.deed(f, ctx, true);
        }
        return;
      }
      case 'act': {
        const d = ACT_S[a];
        f.pose = poseOf(a, f);
        f.progress = 0.5 + 0.5 * Math.min(1, f.t / Math.max(d, 1e-3));
        this.deed(f, ctx, false);
        // (the lead, O-79) One called by their own post keeps it up for as long as the post said.
        if (f.t >= d && !(f.hold !== undefined && this.t < f.hold)) this.next(f, 'after');
        return;
      }
      case 'after':
        f.pose = 'look';
        f.progress = 1;
        if (f.home && a === 'chase') this.goHome(f, dt);
        if (f.t >= 0.8 && (!f.home || this.atHome(f))) this.calm(f);
        return;
    }
  }

  /** The gull has come close: what will they do about it this time? */
  private meet(f: Folk, onFoot: boolean, flat: number, up: number, onHead: boolean, forced?: Answer): void {
    f.met++;
    f.clear = false;
    f.cool = 0;
    f.done = false;
    f.far = undefined;
    const r = hash01(this.seed, f.key, f.met);
    let a: Answer = r < ODDS_NATURE ? f.nature : f.second;
    if (forced) a = forced;
    else if (onHead) a = 'swat';
    else a = this.fit(f, a, onFoot, flat, up);
    f.answer = a;
    if (a !== 'ignore') this.answering = f;
    f.noticeFor = onHead ? 0.15 : NOTICE_S * (1 + hash01(this.seed, f.key, f.met + 5000));
    this.given[a] = (this.given[a] ?? 0) + 1;
    this.next(f, 'notice');
  }

  /**
   * (pushback, W-6) Somebody down there looks up at a gull that is over the street or perched above it (HAIL): the one
   * the player is best placed to see, and, of two as good, one who does not do what the last one did.
   */
  private hail(g: NonNullable<MoverContext['gull']>): void {
    if (g.afloat || g.yaw === undefined) return;
    const speed = g.onFoot ? 0 : Math.hypot(g.vel?.e ?? 0, g.vel?.n ?? 0);
    // Seen best as it is done: what a gull at this speed has yet to fly when the head has turned and the arm is up.
    const best = g.onFoot ? 9 : Math.max(12, speed * 1.5 + 3);
    const far = g.onFoot ? HAIL.farPerched : HAIL.far;
    const cone = g.onFoot ? HAIL.aheadPerched : HAIL.ahead;
    const found: { f: Folk; a: Answer; score: number }[] = [];
    for (const f of this.folk) {
      if (f.away || f.occasion || f.phase !== 'calm' || !f.mover.active || this.t - f.hailedAt < HAIL.againS) continue;
      const p = f.mover.pose;
      const de = p.e - g.pos.e;
      const dn = p.n - g.pos.n;
      if (Math.abs(de) > far || Math.abs(dn) > far) continue;
      const flat = Math.hypot(de, dn);
      const up = g.pos.h - p.h;
      if (flat > far || up > HAIL.up || up < 2.2 || (flat < HAIL.near && (!g.onFoot || up < NOTICE_UP_M))) continue;
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(de, dn) - g.yaw), Math.cos(Math.atan2(de, dn) - g.yaw)));
      if (off > cone) continue;
      let a = HAIL_AS[hash01(this.seed, f.key, f.hails + 11000) < ODDS_NATURE ? f.nature : f.second];
      if (!a) continue;
      // Nobody ducks under a gull that is well over their heads, or will not pass over them.
      if (a === 'duck' && (g.onFoot || up > HAIL.duckUp || Math.sin(off) * flat > HAIL.duckWide)) a = 'point';
      found.push({ f, a, score: Math.abs(flat - best) + off * 10 + (a === this.lastHail ? 8 : 0) });
    }
    found.sort((x, y) => x.score - y.score || x.f.i - y.f.i);
    for (const { f, a } of found.slice(0, 3)) {
      const p = f.mover.pose;
      if (g.sees && !g.sees({ e: p.e, n: p.n, h: p.h + 1.3 * f.scale })) continue;
      f.hailedAt = this.t;
      f.noticeFor = NOTICE_S * (1 + 0.5 * hash01(this.seed, f.key, f.hails + 12000));
      f.hails++;
      f.answer = a;
      f.done = true;
      f.far = true;
      this.answering = f;
      this.hailed++;
      this.lastHail = a;
      this.given[a] = (this.given[a] ?? 0) + 1;
      this.next(f, 'notice');
      return;
    }
  }

  /** An answer as fits the gull's doing: some need it on its feet, some within reach. */
  private fit(f: Folk, a: Answer, onFoot: boolean, flat: number, up: number): Answer {
    if (a === 'feed' && (f.fed >= FEEDS_EACH || (!onFoot && up > 3))) return f.child ? 'point' : 'point';
    if (a === 'kick' && !onFoot) return up < 2.5 ? 'duck' : 'shoo';
    if (a === 'chase' && !onFoot) return 'point';
    if (a === 'throw' && flat < 1.6 && onFoot) return f.look === LOOK.man ? 'kick' : 'shoo';
    if (a === 'dog' && !onFoot) return 'point';
    // (A lookout keeps his biscuits: his hands are full of field glasses. So are a sentry's, of clipboard.)
    if (a === 'salute' && f.kind !== 'lookout' && f.kind !== 'checker' && f.fed < FEEDS_EACH && onFoot && hash01(this.seed, f.key, f.met + 9000) < 0.4) return 'feed';
    return a;
  }

  private next(f: Folk, phase: Phase): void {
    f.phase = phase;
    f.t = 0;
  }

  /** (U-7) One who was looking at the gull, waiting their turn, goes back to what they were doing. */
  private unlook(f: Folk): void {
    if (!f.home || f.phase !== 'calm' || f.pose !== 'look') return;
    f.pose = 'own';
    f.facing = f.home.facing;
  }

  private calm(f: Folk): void {
    f.phase = 'calm';
    f.t = 0;
    f.answer = undefined;
    f.hold = undefined;
    f.progress = 0;
    f.pose = f.walk ? 'walk' : 'own';
    if (f.home) f.facing = f.home.facing;
    if (f.walk) f.walk.v = f.walk.pace;
  }

  /**
   * What an answer does, at its moment (`start`: the end of the wind-up) and while it lasts: the shove, the throw, the
   * toss, the run, the voice.
   */
  private deed(f: Folk, ctx: MoverContext, start: boolean): void {
    const g = ctx.gull;
    if (!g) return;
    const a = f.answer!;
    const p = f.mover.pose;
    const de = g.pos.e - p.e;
    const dn = g.pos.n - p.n;
    const flat = Math.hypot(de, dn) || 1e-6;
    const ue = de / flat;
    const un = dn / flat;
    const head: V3 = { e: p.e, n: p.n, h: p.h + 1.6 * f.scale };
    const up = g.pos.h - p.h;
    const footy = g.onFoot && Math.abs(up) < 1.2;
    const id = f.mover.id;
    const answered = () => ctx.emit({ type: 'answer', at: head, answer: a, mover: id, kind: f.kind, far: f.far });
    if (start) {
      switch (a) {
        case 'kick':
          // The swing: a gull on its feet within reach is sent a yard and into the air. The foot never meets it.
          if (footy && flat < KICK_REACH) {
            ctx.emit({ type: 'shove', at: g.pos, push: { e: ue * 2.6, n: un * 2.6, h: 2.8 }, mover: id, why: 'kick' });
            ctx.emit({ type: 'voice', at: head, sound: 'kick', carry: 18, fuss: true, mover: id });
            answered();
          } else ctx.emit({ type: 'voice', at: head, sound: 'stomp', carry: 8, fuss: false, mover: id });
          return;
        case 'throw': {
          const what = missileOf(f, hash01(this.seed, f.key, f.met + 300));
          const vel = lob(head, g.pos, g.vel, THROW_MPS);
          if (!vel) return;
          ctx.emit({ type: 'throw', at: { e: head.e + ue * 0.3, n: head.n + un * 0.3, h: head.h + 0.15 }, vel, what, food: what === 'crust' || what === 'chip', aimed: true, mover: id });
          ctx.emit({ type: 'voice', at: head, sound: 'throw', carry: 14, fuss: true, mover: id });
          answered();
          return;
        }
        case 'feed': {
          // Tossed to land a little short of the gull, gently: food, not a missile.
          const short = Math.min(flat * 0.8, Math.max(0.6, flat - 0.7));
          const to: V3 = { e: p.e + ue * short, n: p.n + un * short, h: g.onFoot ? g.pos.h - 0.25 : p.h };
          const vel = lob(head, to, undefined, Math.max(3.5, Math.min(6, short * 1.6)), true);
          if (!vel) return;
          f.fed++;
          const what = f.look === LOOK.garrison ? 'biscuit' : hash01(this.seed, f.key, f.met + 700) < 0.25 ? 'chip' : 'crust';
          ctx.emit({ type: 'throw', at: { e: head.e + ue * 0.3, n: head.n + un * 0.3, h: head.h - 0.3 }, vel, what, food: true, aimed: false, mover: id });
          answered();
          return;
        }
        case 'shoo':
          ctx.emit({ type: 'voice', at: head, sound: 'shoo', carry: 15, fuss: true, mover: id });
          return;
        case 'dog':
          ctx.emit({ type: 'voice', at: head, sound: 'bark', carry: 22, fuss: true, mover: id });
          return;
        case 'flee':
          ctx.emit({ type: 'voice', at: head, sound: 'gasp', carry: 10, fuss: false, mover: id });
          if (f.walk) {
            // Off along the pavement, away from the gull.
            const fe = Math.sin(p.heading);
            const fn = Math.cos(p.heading);
            if (de * fe + dn * fn > 0) f.walk.dir = f.walk.dir === 1 ? -1 : 1;
          }
          answered();
          return;
        case 'chase':
          ctx.emit({ type: 'voice', at: head, sound: 'whoop', carry: 12, fuss: false, mover: id });
          if (f.walk) {
            const fe = Math.sin(p.heading);
            const fn = Math.cos(p.heading);
            if (de * fe + dn * fn < 0) f.walk.dir = f.walk.dir === 1 ? -1 : 1;
          }
          return;
        case 'swat':
          ctx.emit({ type: 'shove', at: g.pos, push: { e: -ue * 1.2 + 0.6, n: -un * 1.2, h: 2.2 }, mover: id, why: 'swat' });
          ctx.emit({ type: 'voice', at: head, sound: 'shoo', carry: 15, fuss: true, mover: id });
          answered();
          return;
        case 'splatted':
          ctx.emit({ type: 'voice', at: head, sound: 'oi', carry: 20, fuss: true, mover: id });
          answered();
          return;
        // (pushback) From further off, at nothing it can feel: a voice a soldier takes no notice of.
        case 'wave':
          ctx.emit({ type: 'voice', at: head, sound: f.child ? 'whoop' : 'shoo', carry: 15, fuss: false, mover: id });
          answered();
          return;
        case 'shout':
          ctx.emit({ type: 'voice', at: head, sound: 'oi', carry: 20, fuss: false, mover: id });
          answered();
          return;
        case 'offer':
        case 'duck':
        case 'point':
        case 'salute':
        case 'guard':
        case 'note':
          answered();
          return;
        default:
          return;
      }
    }
    // While it lasts.
    if (f.done) return;
    switch (a) {
      case 'shoo':
        if (footy && flat < SHOO_REACH && f.t > 0.25) {
          f.done = true;
          ctx.emit({ type: 'shove', at: g.pos, push: { e: ue * 1.6, n: un * 1.6, h: 3.2 }, mover: id, why: 'shoo' });
          answered();
        }
        return;
      case 'dog':
        if (footy && flat < DOG_REACH && f.t > 0.2) {
          f.done = true;
          ctx.emit({ type: 'shove', at: g.pos, push: { e: ue * 1.8, n: un * 1.8, h: 3 }, mover: id, why: 'dog' });
          answered();
        }
        return;
      case 'chase': {
        if (f.home) this.chaseStep(f, g.pos, ctx);
        if (footy && flat < CHASE_REACH) {
          f.done = true;
          ctx.emit({ type: 'shove', at: g.pos, push: { e: ue * 1.5, n: un * 1.5, h: 3.2 }, mover: id, why: 'chase' });
          answered();
          f.t = Math.max(f.t, ACT_S.chase - 0.6);
        }
        return;
      }
      default:
        return;
    }
  }

  /** A child standing about runs at the gull, not far from where they were, on ground about their own level. */
  private chaseStep(f: Folk, to: V3, ctx: MoverContext): void {
    const h = f.home!;
    const p = f.mover.pose;
    const dt = 1 / 60;
    const de = to.e - p.e;
    const dn = to.n - p.n;
    const d = Math.hypot(de, dn);
    if (d < CHASE_REACH * 0.7) return;
    const step = Math.min(d, CHASE_MPS * dt);
    const e = p.e + (de / d) * step;
    const n = p.n + (dn / d) * step;
    if (Math.hypot(e - h.e, n - h.n) > CHASE_LEASH_M) return;
    const base = h.floating ? h.h + ctx.waterLevel : h.h;
    const y = h.floating ? base : this.o.feet(e, n, p);
    if (Math.abs(y - base) > 0.3) return;
    // (cars and people) Not into a vehicle's body.
    if (this.intoBody(e, n, p.e, p.n, BODY_R - 0.02, p.h)) return;
    f.mover.place(e, n, y, f.facing);
  }

  /**
   * A sitter is in the seat while at their own business and on their feet before it while they mind the gull (`up`):
   * got up where they sat, they stood in the middle of the chair. The change is made at once, with the pose's own
   * (nothing on their head is carried along). One running at the gull, or walking back, is where they have got to.
   */
  private seat(f: Folk, ctx: MoverContext): void {
    if (f.answer === 'chase' && (f.phase === 'act' || f.phase === 'after')) return;
    const h = f.home!;
    const to = f.pose === 'own' ? h : f.up!;
    const p = f.mover.pose;
    if (Math.abs(to.e - p.e) < 1e-4 && Math.abs(to.n - p.n) < 1e-4) return;
    f.mover.teleport(to.e, to.n, h.floating ? h.h + ctx.waterLevel : h.h, f.facing);
  }

  /** Back to where they stood, at a walk. */
  private goHome(f: Folk, dt: number): void {
    const h = f.home!;
    const p = f.mover.pose;
    const de = h.e - p.e;
    const dn = h.n - p.n;
    const d = Math.hypot(de, dn);
    if (d < 0.02) {
      f.mover.place(h.e, h.n, p.h, f.facing);
      return;
    }
    const step = Math.min(d, 1.2 * dt);
    const e = p.e + (de / d) * step;
    const n = p.n + (dn / d) * step;
    // (cars and people) Not into a vehicle's body: they wait for it to go by.
    if (this.intoBody(e, n, p.e, p.n, BODY_R - 0.02, p.h)) return;
    f.facing = turnTo(f.facing, Math.atan2(de, dn), dt * 6);
    f.pose = 'walk';
    f.mover.place(e, n, h.floating ? p.h : d - step < 0.02 ? h.h : this.o.feet(e, n, p), f.facing);
  }

  private atHome(f: Folk): boolean {
    const h = f.home!;
    const p = f.mover.pose;
    if (f.up && Math.hypot(f.up.e - p.e, f.up.n - p.n) < 0.03) return true;
    return Math.hypot(h.e - p.e, h.n - p.n) < 0.03;
  }

  /**
   * The gull's droppings came down at `at`: on whoever stands there (within half a metre of their middle, from their
   * shoes to a hand over their head: a dropping on the shoes is answered as one on the hat), who answers it at their
   * next step. Returns whether anyone was hit.
   */
  splatAt(at: V3): boolean {
    let best: Folk | undefined;
    let bestD = 0.55;
    for (const f of this.folk) {
      if (f.away || !f.mover.active) continue;
      const p = f.mover.pose;
      const d = Math.hypot(at.e - p.e, at.n - p.n);
      if (d >= bestD) continue;
      const tall = 1.68 * f.scale * (f.act === ACTS.sit || f.act === ACTS.lounge ? 0.75 : 1);
      if (at.h < p.h - 0.3 || at.h > p.h + tall + 0.35) continue;
      best = f;
      bestD = d;
    }
    if (!best) return false;
    best.splatted = true;
    best.cool = COOL_S;
    return true;
  }

  /** How many of the town's people are about now. */
  get about(): number {
    let n = 0;
    for (const f of this.folk) if (f.mover.active) n++;
    return n;
  }
}

/** The pose an answer is drawn in. */
function poseOf(a: Answer, f: Folk): Pose {
  switch (a) {
    case 'flee':
      return f.walk ? 'run' : 'shield';
    case 'kick':
      return 'kick';
    case 'throw':
      return 'throw';
    case 'feed':
      return 'offer';
    case 'shoo':
      return 'wave';
    case 'duck':
      return 'duck';
    case 'guard':
      return 'shield';
    case 'chase':
      return f.walk || f.phase === 'act' ? 'run' : 'look';
    case 'point':
      return 'point';
    case 'salute':
      return 'salute';
    case 'dog':
      return 'shield';
    case 'swat':
      return 'swat';
    case 'splatted':
    case 'wave':
    case 'shout':
      return 'wave';
    case 'offer':
      return 'offer';
    default:
      return 'own';
  }
}

/** Turn a compass heading towards another by at most `by` (rad). */
function turnTo(from: number, to: number, by: number): number {
  let d = to - from;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return from + Math.max(-by, Math.min(by, d));
}

/**
 * The velocity (m/s) to throw something from `a` to land at, or pass through, `b` at about `speed`: the lower of the
 * two arcs, aimed where a moving gull will be (a third of the way to where its speed says: a gull that keeps moving
 * is missed). `gentle`: the higher arc (a toss). Undefined if `b` is out of reach.
 */
export function lob(a: V3, b: V3, vel: V3 | undefined, speed: number, gentle = false): V3 | undefined {
  const G = 9.8;
  let to = b;
  if (vel) {
    const t0 = Math.hypot(b.e - a.e, b.n - a.n, b.h - a.h) / speed;
    to = { e: b.e + vel.e * t0 * 0.35, n: b.n + vel.n * t0 * 0.35, h: b.h + vel.h * t0 * 0.35 };
  }
  const de = to.e - a.e;
  const dn = to.n - a.n;
  const x = Math.hypot(de, dn);
  const y = to.h - a.h;
  if (x < 0.05) return { e: 0, n: 0, h: y > 0 ? speed : -1 };
  const v2 = speed * speed;
  const disc = v2 * v2 - G * (G * x * x + 2 * y * v2);
  if (disc < 0) return undefined;
  const root = Math.sqrt(disc);
  const tan = (v2 + (gentle ? root : -root)) / (G * x);
  const ang = Math.atan(tan);
  const vh = speed * Math.cos(ang);
  return { e: (de / x) * vh, n: (dn / x) * vh, h: speed * Math.sin(ang) };
}

/**
 * (cars and people) The road's traffic and the town's people made known to each other, as the game does it
 * (src/gull/app/game.ts) and the tests (tests/gull/moverPlans.ts): drivers stop for people and are never moved onto
 * one; people keep out of a vehicle's body and its way.
 */
export function meetOnTheRoad(road: RoadTraffic, folk: Townsfolk): void {
  road.people = (e, n, r) => folk.within(e, n, r);
  road.warn = (m, hard) => folk.warned(m, hard);
  folk.carsWay = (e, n, r, h) => road.wayAt(e, n, r, h);
  folk.carsDeep = (e, n, r, h) => road.bodyDeep(e, n, r, h);
}
