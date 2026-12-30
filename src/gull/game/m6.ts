/**
 * Mission 6 — The Last Ferry. The whole harbour, College to mouth, Friday 16 June 1967, 22.05, after dark, in a
 * rising gale. The finale: the level brief is docs/story/missions/m6.md, every line is in story/m6.ts.
 *
 * Tonight the Committee dissolves Section G; S-197 sails on the ebb with the Kommandatura's Dartmouth file; and
 * Borovsky's leave warrant is in the Colonel's in-tray. Take the warrant (the doze, the tea, or ask the Adjutant), put it
 * into Borovsky's hand before the last ferry, keep S-197's searchlight off Mrs Wimbush while she carries the winch key
 * to the castle (the glass, the Wing, or the moon side), be at the castle when the boat meets the boom, and leave the
 * ring in the Dorothy May's pot.
 *
 * What makes it File 6:
 * - Lockdown from the start: the alert ladder begins at "searching" and never falls below it. Any gull flying after dark
 *   is to be regarded; the guards' sight is halved by the dark.
 * - The searchlight (m6light.ts), a new perception rule: a beam that finds a gull at any height, unless it is low.
 * - Two moving platforms: S-197 under way down the channel (she turns with the river: World.turnPlatform) and the last
 *   ferry across to Kingswear. Both can be ridden.
 * - The wind rises from 22 knots to a gale of 34 by the time the boat meets the boom, then eases once the chain is across (the ring is left off the castle steps, 100 m away).
 * - It cannot end badly for the story: a Compromised run still sends Borovsky home, Mother away, and the ring to the pot.
 *
 * DOM-free and deterministic.
 */
import { HEAT, type AlertIncident } from './alert';
import { JUST_A_GULL, type Conspicuousness } from './conspicuous';
import { Frame } from './enclosure';
import { KNOT, windOf } from './flight/wind';
import { Guard, GuardState, type GuardStateId, type NoiseKind, type RoutineStep } from './guard';
import { Mode, RADIUS, type Perch } from './gull';
import { ItemState, type Item } from './items';
import { BRIDGE as M4_BRIDGE, DECK as M4_DECK, M4_WATER, TOWER as M4_TOWER } from './m4boat';
import { Searchlight, type LightTarget } from './m6light';
import {
  BOARDING,
  BOOM,
  CLOCK_RATE,
  FERRY,
  FERRY_BERTH_D,
  FERRY_TRACK,
  M6,
  M6_WAY,
  S197_BOOM_S,
  S197_EASE,
  S197_HALF,
  S197_MEET,
  S197_STOP_S,
  S197_TRACK,
  STATION_LINE,
  T_BROADCAST,
  T_CHAIN,
  T_FERRY,
  T_SLIP,
  T_TRAIN,
  TRAIN_STOP,
  WIMBUSH_HIDE,
  WIMBUSH_MOON_SPEED,
  WIMBUSH_SPEED,
  WIMBUSH_STOP,
  WAY,
  WIMBUSH_STOPS,
  clockAt,
  GAPS,
  ferryAt,
  s197At,
  tOf,
} from './m6route';
import { Mission, type CloseView, type DropPoint, type GradeBand, type MissionConditions, type MissionEvent, type Npc, type PoopTarget, type Prop, type StealthDirector } from './mission';
import { AllyGull, AllyState } from './parade';
import { EMBRASURES, PASSAGES, inPassages, passageAt, passageUI } from './passages';
import { APPROACHES, type Approach } from './scoring';
import { M6_STORY, beat, guardLines, objectiveText, perch, pool, remark, tagOf, toast as planText, type CastId } from './story';
import type { Moment, Staged } from './photographs';
import { dist, dist2d, v3, type Platform, type Solid, type V3, type World } from './world';
import type { Lesson } from './coach';
import { STATION_DECK_OVER_WATER, STATION_PIER } from './stationPier';

const PI = Math.PI;

/**
 * Friday 16 June 1967, 22.05 British Summer Time. The sky is set an hour earlier than the fiction's clock, so the file
 * opens just before sunset (at the story's own hour the town would be too dark to fly in; File 4 did the same), and the
 * sun then runs a little faster than the fiction's clock (`sunRate`): it sets as the file is played, and the last ferry goes in the dusk. The tide: high water at about 20.10 BST (an
 * estimate from the moon, not a 1967 table: SOURCES.md), so the boat sails on the ebb. A north-north-westerly gale
 * coming down the valley: 22 knots at the start, rising.
 */
export const M6_CONDITIONS: MissionConditions = {
  startTime: '1967-06-16T20:04:00Z',
  windKn: 22,
  windFromDeg: 335,
  hwTime: '1967-06-16T19:10:00Z',
  hwHeightM: 4.6,
  lwHeightM: 1.0,
  sky: 'fair',
};
/** How gusty File 6's wind is: strong (the bible's "strong gusts"). */
export const M6_GUST = 0.32;
/** The water at the start (m ODN), from M6_CONDITIONS' tide (tested). */
export const M6_WATER = 1.77;
/** The sky's clock against the operation's (the river's traffic and the lights keep it). */
export const M6_SKY_RATE = 1.6;
/**
 * The sun's own clock against the operation's. It was the fiction's (CLOCK_RATE, 4): the sun went from two degrees up
 * to three under, and the town at the last train was barely darker than at the gate (review 4, U-11). Since agent
 * look3 it runs half as fast again as the fiction's clock: two degrees up at the gate, under before the broadcast,
 * six under (the end of civil twilight: the lamps and windows lit, the sky deep blue, the castle and the river's mouth
 * still to be read) when the last train goes. Drawing only: nothing in the game reads the sun (the guards' dark is
 * Mission6.darkness, unchanged).
 */
export const M6_SUN_RATE = 6.5;
/**
 * (ninth, Z-10) The wait beside Mrs Wimbush for half past ten was 61 to 160 s under one prompt, by the start. Settled
 * there with nothing to do, `after` s and a quiet radio later, the evening runs on at `rate` times its pace (the plate's
 * clock, the sun, the wind and the hour, all of which are the mission's clock) until `stop` s before the broadcast.
 * Up and away from her it runs as it did, so nobody loses a minute they would have used.
 * (latefiles) It ran at five times, from the fifth second: 35 to 45 s of a chimney stack. Now at nine, from the second.
 */
export const RUN_ON = { after: 2, rate: 9, stop: 5 } as const;
/**
 * (latefiles) The view held beside Mrs Wimbush while the evening runs on (closeView): from over the river's side of the
 * roofs, the gull at its chimney and her on the next ridge down, the lit windows of the back street behind the two of
 * them. The chase camera had the chimney stack at the gull's tail and showed her nowhere. `turn`: a player who turns the
 * view this far (rad) has it back.
 */
const OFFICE_VIEW = { eye: { e: 4.9, n: 3.3, h: 3.4 }, at: { e: 0, n: 0.4, h: 0.3 }, turn: 0.25 } as const;
/** The wind through the file: when it changes, to what, over how long (s), and what is said. */
export const WIND_STEPS = [
  // (W-1) From 150 s, not 40: the one leg up the wind is the first, to the College, and a first-time player learns
  // it in twenty-two knots. It is a gale by the time they leave with the warrant, and that way is down it.
  { at: 150, kn: 28, over: 120, say: 'The wind is getting up. Low is quickest upwind: on the water, or close over the roofs.' },
  { at: T_BROADCAST - 30, kn: 34, over: 150, say: 'Gale, thirty-four knots. Downriver is with it. Mind your drops: they carry.' },
  // (lastfiles, V-3) After the chain it drops quickly: the ring is 100 m up the wind from the castle now, not 1.4 km.
  // (latefiles) To ten, in ten seconds: a stranger took 55 to 86 s over it, most of them with nothing said.
  { at: T_CHAIN + 2, kn: 10, over: 10, say: 'The wind is easing. It usually does, afterwards.' },
] as const;
/** How long the Wing over the bridge holds the light (s): they mob it, and he cannot take it off them. */
export const WING_HOLD = 40;
/** What an incident adds to the ladder in File 6 (it starts at 50: three sightings make Lockdown). */
export const HEAT_6 = { spotted: 17, question: 9 };
/** Questions within this many seconds of the last are one incident on the alert ladder (s). */
export const QUESTION_SPELL = 4;
/** The light: a second sighting this soon after the first is the same one (s). */
export const LIGHT_SPELL = 8;
/** Grushkov's dinner and his doze (s); and the tell before his head drops. */
export const DOZE = { awake: 26, asleep: 15, tell: 2 };
/** The orderly's round with the tea (s): at the College door, along the terrace, pouring. */
export const ORDERLY = { wait: 46, pour: 9 };
/**
 * The queue's round (s): Borovsky looks at the gate, then the river; Dunayev looks along the queue, then reads a ticket.
 * (V-11) Borovsky turns to the river `turn` s after the corporal bends to a ticket (tickQueue), so that every round of
 * the corporal's (24 s) has its moment; `gate` (a second longer than the corporal's round leaves him, so that the
 * ticket always comes first) is how long he stares at it when the corporal is off his round.
 * Both rounds were 24 s and ran side by side: a question that held the corporal up for 4 s put Borovsky's turn behind
 * the ticket for good (the fifth review's seeds 1000 and 32676 never lined up).
 */
export const QUEUE = { gate: 16, river: 9, turn: 2 };
/** (landmarks4, D85) Where Borovsky stands at the head of the queue: the root of the station's jetty. */
export const QUEUE_HEAD = { e: -268.6, n: STATION_PIER.lineN + 0.5 };
/** Within this of Borovsky (m, in plan), and within this of his facing (rad), the warrant goes into his hand. */
export const HAND = { reach: 2.2, facing: 0.8 };
/**
 * (lastfiles, V-3) After the ring the file ends AFTER_RING s later. (ninth, Z-2's tail) It waited up to 50 s for the last
 * train; now the train does not wait for its minute once the ring is in the pot: it goes TRAIN_AFTER_RING s after it, or
 * TRAIN_AFTER_FERRY s after the ferry if the ring was left before she went, so that the Marshal's line, the Adjutant's
 * and Mr Widger's chip (CHIP_AFTER) are all inside 25 s.
 */
export const AFTER_RING = 22.5;
export const CHIP_AFTER = 2.5;
export const TRAIN_AFTER_RING = 13;
export const TRAIN_AFTER_FERRY = 8;
/** Near enough to the castle when the boat meets the boom (m). */
export const AT_CASTLE = 170;

/** The Commandant's wing at the College: its frame (a: east, the front; c: south), floor heights and rooms. */
export const PAV = new Frame(M6.pavilion.e, M6.pavilion.n, M6.pavilion.yaw);
export const PAV_BASE = 68.4;
export const PAV_FLOOR = 72.6;
export const PAV_CEIL = PAV_FLOOR + 3.2;
export const PAV_ROOF = PAV_CEIL + 0.35;
/** The body (a −4..3, c −8..8), the terrace in front (a 3..5.6) with its balustrade, the two first-floor rooms. */
export const PAV_PLAN = {
  body: { a0: -4, a1: 3, c0: -8, c1: 8 },
  terrace: { a0: 3, a1: 5.6, c0: -8, c1: 8 },
  rail: { a0: 5.4, a1: 5.6, top: PAV_FLOOR + 0.95 },
  wall: 0.15,
  /** The Colonel's office (south) and the Adjutant's (north), with a door between at the back. */
  office: { c0: 0.15, c1: 7.85 },
  adjutant: { c0: -7.85, c1: -0.15 },
  door: { a0: -3.1, a1: -2.0 },
  /** French windows in the front wall, one to each room. */
  window: { c0: 3.2, c1: 4.8 },
  window2: { c0: -4.8, c1: -3.2 },
  /** The Colonel's desk between him and his window, his chair, the in-tray on the desk by the window. */
  desk: { a0: 0.9, a1: 1.9, c0: 3.0, c1: 5.0, top: PAV_FLOOR + 0.78 },
  chair: { a: 0.15, c: 4.1 },
  tray: { a: 1.6, c: 3.55 },
  /** The Adjutant's desk, along her back wall. */
  desk2: { a0: -3.85, a1: -2.95, c0: -6.2, c1: -4.2, top: PAV_FLOOR + 0.78 },
};

const P = (id: string) => perch('m6', id);
const O = (id: string) => objectiveText('m6', id);

/** Who says a beat's lines aloud in the scene: the cast's id to the game's. */
const SPEAKER_IDS: Partial<Record<CastId, string>> = { voronova: 'voronova', skipper: 'skipper', borovsky: 'borovsky', kulik: 'kulik', dunayev: 'corporal', grushkov: 'grushkov', marshal: 'general', sorokin: 'sorokin', chaikin: 'chaikin', golubev: 'golubev', pinhay: 'pinhay', clerk: 'clerk', utkin: 'courier' };
/** (farewell) Where Mother stands on the last ferry: on the counter, aft of the saloon, on the town's side, clear of the stern light. */
const STERN = { x: -7.7, c: 0.72, turn: -0.5 };
/** How far off her berth the ferry is in the 22.45 print (m): her stern just clear of the pontoon. */
const MOMENT_OFF_M = 26;
/** How long the broadcast's last lines take to read, from the first of them (s). */
const BROADCAST_READ = 10;
/** Lines heard over Mother's open set, wherever the gull is: the ferry's, the boat's, the train's. */
const OVERHEARD = new Set(['m6.chain', 'm6.ferry', 'm6.marshal', 'm6.golubev']);

/**
 * (W-1) The plan at the Colonel's window. "Go" wants his doze to have `doze` s yet to run and the orderly `orderly` s
 * yet at the College door (in at the window, two pulls and out take a walking gull six or seven); the plan is on the
 * screen within `near` m of the wing; the marker stands on the window (`sill`, in the wing's frame: the way in) until
 * the gull is within `at` m of it, and on the terrace before it (`out`) for a gull that should come out. (B-28) A gull
 * on its feet more than `over` m above the balustrade's top is over the window, not at it.
 */
export const PLAN_6 = { doze: 9, orderly: 10, near: 30, at: 1, step: 4.5, over: 1.2, sill: { a: 3.5, c: 4.0 }, out: { a: 4.4, c: 4.0 }, rail: { a: 5.5, c: 6.2 } } as const;
/**
 * (W-1) Up the wind in the gale: the prompt says how (low, the wingbeat held) while a flying gull's marker is more than
 * `off` m away (on the plan) and the air where the gull is blows `head` m/s or more from where the marker lies. At the
 * marker's own height a gull's cruise is 12 m/s into 17 and more; close over the roofs and the hill, with {forward}
 * held, it makes five to eight over the ground. The line stays `hold` s after the wind last asked for it: the gusts
 * and lulls are seconds apart, and it flickered. Once on, it stays until the gull is within `near` m, inside the landing
 * assist's reach: going off at `off`, it gave way to "Hold {land} at the marker" 25 m down the wind of a roof, where
 * {land} reaches nothing, the gull was blown back out, and the two lines changed places for three minutes (start 8919).
 */
export const UPWIND = { head: 6, off: 25, near: 14, hold: 6 } as const;
/** (W-1) The landing assist's look (its reach is 18 m) puts a gull on the marker's own place within this of the marker (m). */
export const MARK_LANDS = { assist: 10, within: 60 } as const;
/** (W-1) Within this of Borovsky on its feet but not on the rail before him (m), a gull is told the hop up to it. */
export const RAIL_HOP_M = 15;
export type Plan6 = 'planAir' | 'planOver' | 'planWait' | 'planLate' | 'planGo' | 'planEmpty' | 'planAwake' | 'planOut';

/** How the warrant was taken. */
export type WarrantHow = 'doze' | 'tea' | 'asked' | 'away' | 'other';
/** Mrs Wimbush and the key: where she is in her journey. */
export type WimbushState = 'waiting' | 'going' | 'held' | 'hiding' | 'arrived';

/** (play10, B-19) Seconds under the gale's prompt before its second line; and how near the pot the ring's order says how to leave it (m). */
const GALE_MORE_S = 30;
const RING_NEAR_M = 25;
/** (latefiles) Mrs Wimbush this far up the wind (m) and the gale's line comes before hers; how many lines she has for a gap well crossed. */
const ESCORT_FAR_M = 120;
const GAP_LINES = 3;

/** A person who rides a platform (the ferry's passengers, the boat's crew). */
type Rider = { pos: V3 };

export class Mission6 extends Mission {
  // ---- things
  warrant!: Item;
  chip!: Item;
  pot!: DropPoint;
  ferry!: Platform;
  ferryProp!: Prop;
  boat!: Platform;
  boatProp!: Prop;
  boomProp!: Prop;
  trainProp!: Prop;
  pavilionProp!: Prop;
  keyProp!: Prop;
  beamProp!: Prop;
  light!: Searchlight;
  glass!: PoopTarget;
  // ---- people
  grushkov!: Guard;
  voronova!: Guard;
  orderly!: Guard;
  borovsky!: Guard;
  dunayev!: Guard;
  kulik!: Guard;
  sorokin!: Guard;
  chaikin!: Npc;
  skipper!: Npc;
  mother!: Npc;
  widger!: Npc;
  pinhay!: Npc;
  marshal!: Npc;
  pascoe!: Npc;
  utkin!: Npc;
  passengers: Npc[] = [];
  crew: Npc[] = [];
  wimbush!: AllyGull;
  padre!: AllyGull;
  wing: AllyGull[] = [];
  // ---- the story so far
  warrantHow: WarrantHow | undefined;
  warrantAt = -1;
  /** (W-1) The way up to the College: the next mark of M6_WAY, whether the gull has been up, and the mark as it stands. */
  private wayAt = 0;
  private wayOver = false;
  private wayTo: V3 | undefined;
  /** (W-1) When the marker was last up the wind in the gale (upwindNow). */
  private upwindAt = -100;
  givenAt = -1;
  blessed = false;
  /** (V-5) 22.30 has come: the broadcast is said, or waits to be. */
  private broadcastDue = false;
  wimbushState: WimbushState = 'waiting';
  moonSide = false;
  /** Times the light has held Mrs Wimbush, and seconds she has been lit. */
  heldCount = 0;
  litFor = 0;
  keyAt = -1;
  boomUp = false;
  boomRaise = -1;
  /** Decided as she comes in to the boom: it is up, or she sails through. */
  boomDecided = false;
  chainAt = -1;
  atCastle = false;
  ringAt = -1;
  chipTaken = false;
  glassHits = 0;
  teaHit = false;
  wingPass = false;
  wingSignalled = false;
  unsignalled = false;
  ferryGone = false;
  trainGone = false;
  lostTo: 'ferry' | 'key' | 'lockdown' | undefined;
  /** S-197: how far along her track, her middle and heading now. */
  s = 0;
  boatYaw = PI;
  /** The ferry: how far along her track. */
  fs = FERRY_BERTH_D;
  /** Seconds of rest; the Colonel's doze (asleep now, and when it began). */
  asleep = false;
  /**
   * handoff: (solids) A lamp the file puts up (drawn by src/gull/view/missionView.ts 'lamp': a 4.5 m column with its
   * lantern), solid at its drawn thickness as File 1's is: the gull flew through them.
   */
  private lampProp(id: string, pos: V3): Prop {
    return this.addProp({
      id,
      kind: 'lamp',
      pos,
      yaw: 0,
      solids: [
        { solid: this.cyl(pos.e, pos.n, 0.12, pos.h, pos.h + 3.84, 'post'), dh0: 0, dh1: 3.84 },
        { solid: this.cyl(pos.e, pos.n, 0.22, pos.h + 3.84, pos.h + 4.48, 'post'), dh0: 3.84, dh1: 4.48 },
      ],
    });
  }

  private readonly beatsPlayed = new Set<string>();
  private lastQuestion = -100;
  private lastSpotted = -100;
  private lastLit = -100;
  private windNext = 0;
  private wimbushStop = 0;
  private wimbushLeg = 0;
  private wimbushUntil = 0;
  private wimbushFrom: V3 = v3();
  private ferryRiders: Rider[] = [];
  private boatRiders: Rider[] = [];
  private boarded = 0;
  /** The corporal had his head in a ticket at the last step. */
  private ticketWas = false;
  private trainD = TRAIN_STOP;
  private voronovaErrand = -1;
  private grushkovGone = false;
  private voronovaGone = false;
  private finishAt = -1;
  /** When the last train goes (s): 22.48, or a little after the ring. */
  private trainAt = T_TRAIN;
  private splats: { x: number; c: number; up: number }[] = [];
  private clockFlip = 0;
  private overBridge = 0;
  private wingMob = -1;

  /** File 6's lessons: no new verbs; each earlier lesson again, briefly, where it is needed, and the light. */
  readonly lessons: Lesson[] = [
    {
      // (W-1) The first leg, in words, for as long as the gull is on the way up (tickWay): steady, where the mission's
      // own line for a marker up the wind (upwindShown) comes and goes with the gusts. On its feet, the take-off.
      id: 'upwind',
      pressing: true,
      optional: true,
      air: true,
      when: (m) => (m as Mission6).onTheWay(),
      text: planText('m6', 'upwind'),
      // (play10, B-19) Half a minute of it, and the screen says what else there is to try.
      patience: GALE_MORE_S,
      nudge: planText('m6', 'upwindMore'),
      done: (m) => (m as Mission6).warrantAt >= 0,
    },
    {
      id: 'low',
      pressing: true,
      optional: true,
      // (Not above 40 m, where Mother says as much herself: story/reactive.ts, night_high.)
      when: (m) => m.gull.isAirborne() && !(m as Mission6).batteryWay() && m.elapsed < 90 && m.gull.pos.h - m.world.waterLevel < 40,
      text: 'After dark, fly low: a gull high over the roofs is looked at.',
      done: (_m, s) => s.shown > 9,
    },
    // (W-1) No lesson for the doze: it stood over the plan (planKey), which says the same in steps a gull can take,
    // and over "{signal} Call at the Adjutant's window" on her rail. The Adjutant's is said once, for eight seconds.
    {
      id: 'voronova',
      optional: true,
      when: (m) => !!(m as Mission6).voronova?.tagged && (m as Mission6).warrantAt < 0 && (m as Mission6).nearOffice(30),
      text: 'Stand at the Adjutant’s window and {signal}. She might.',
      showFor: 8,
      done: (m) => (m as Mission6).warrantAt >= 0 || (m as Mission6).voronovaErrand >= 0,
    },
    // (W-1) No lesson for the hand-over: its one token was {interact}, and a literal player pressed it 50 m up and set
    // the warrant down over the town. The mission's prompt says the next thing to do, by where the gull is (handKey).
    {
      id: 'light',
      pressing: true,
      optional: true,
      when: (m) => (m as Mission6).wimbushState !== 'waiting' && (m as Mission6).keyAt < 0,
      text: 'The light: a hit on its glass blinds it; the Wing over the bridge holds it; or {signal} beside her for the moon side.',
      // (latefiles) It stood for as long as she flew, over everything else (201 s): the prompt has her way from here.
      showFor: 15,
      done: (m) => (m as Mission6).keyAt >= 0 || (m as Mission6).moonSide || (m as Mission6).glassHits > 0 || (m as Mission6).wingPass,
    },
    {
      id: 'ring',
      pressing: true,
      optional: true,
      // (play10, B-19) Said over the pot, not from the far side of the castle; and not to a gull in or under the Old
      // Battery, where the way out is the thing to say (batteryWay).
      when: (m) => (m as Mission6).objectiveState('ring') === 'active' && !(m as Mission6).batteryWay(),
      text: (m) => (dist2d(m.gull.pos, (m as Mission6).pot.pos) > RING_NEAR_M ? planText('m6', 'toPot') : 'Over the Dorothy May’s pot, {interact}: leave the ring.'),
      done: (m) => (m as Mission6).ringAt >= 0,
    },
  ];

  /** (W-1) Kiting is not taught tonight: "hold {back} and hang in it" was said four times to a gull going backwards. */
  readonly noKite = true;

  constructor(world: World, seed = 1967) {
    super(world, seed);
    world.setWind(windOf(M6_CONDITIONS, seed, M6_GUST));
    // At the harbour mouth the gale blows out of the play area: near its edge the air slackens, so that a gull left to
    // the weather is turned back, not carried off (World.windEdge, as free flight's gale).
    world.windEdge = 60;
    // (W-1) Tonight the gull keeps its way into the gale's gusts (GALE_WAY, gull.ts): the file has a ferry to catch.
    this.gull.galeWay = true;
    this.skyRate = M6_SKY_RATE;
    this.sunRate = M6_SUN_RATE;
  }

  /** What the perches are there to watch (Mission.perchLooks): the gull turns to it as it settles. */
  protected override perchLooks(): Record<string, V3 | undefined> {
    // The Colonel's French window (the perch is beside it, out of his sight: his head is watched through the glass).
    const win = PAV.at(PAV_PLAN.body.a1 + 0.2, (PAV_PLAN.window.c0 + PAV_PLAN.window.c1) / 2);
    return {
      window: v3(win.e, win.n, PAV_FLOOR + 1.3),
      voronova: this.chestOf('voronova'),
      'pavilion:roof': this.chestOf('orderly'),
      pontoon: this.chestOf('corporal'),
      // Mr Pinhay at the winch, under the parapet: the way to him, level with the parapet, the chain beyond.
      castle: (() => {
        const p = this.chestOf('pinhay');
        return p && v3(p.e, p.n, 21.5);
      })(),
      // The boom across the mouth.
      petrox: this.propAt('boom', 1),
      'dorothy:wheelhouse': this.propAt('dorothy:pot', 0.3),
    };
  }

  protected setup(): void {
    this.id = 'm6';
    this.alarmedBeat = 'm6.alarmed';
    this.lunchExpected = false;
    this.title = M6_STORY.title;
    this.parTime = 840;
    // The scenery's own ferries are today's: the mission draws 1967's last ferry, and the river boats that berth at the
    // Town Jetty by day are laid up for the night.
    this.hiddenVessels = ['Dartmouth Pedestrian Ferry', 'Dartmouth Lower Ferry', 'Dartmouth Higher Ferry', 'Dartmouth Castle Ferry', 'Totnes to Dartmouth Ferry', 'Greenway Ferry', 'Noss on Dart / Dartmouth Ferry', 'Dartmouth / Dittisham Ferry', 'MV Dartmouth Castle', 'MV Berry Castle']; // handoff: (afloat) the white boats lying at Town Jetty by day (src/render/afloat/lying1967.ts)
    const W = this.world;
    this.light = new Searchlight({
      lineOfSight: (a, b) => W.lineOfSight(a, b),
      groundAt: (e, n) => W.cellTop(e, n),
      // The castle side: the Dartmouth bank, to the right of the channel going down it.
      castleSide: (e, n) => S197_TRACK.locate(e, n).off > 0,
      get waterLevel() {
        return W.waterLevel;
      },
    });

    // The nest: the Royal Castle Hotel's roof, where the file starts and the Wing roost.
    const roof = W.highestNear(M6.hotel.e, M6.hotel.n, 1.5);
    const toCollege = Math.atan2(M6.pavilion.e - roof.e, M6.pavilion.n - roof.n);
    this.spawnGull(v3(roof.e + 0.8, roof.n - 0.6, roof.h + RADIUS + 0.03), toCollege);
    // The first sight: over the gull to the lamps of the ferry pontoon, where Borovsky queues for the last ferry, and the
    // river at night, under the Ready card. (The College is behind the hill from here.)
    // (landmarks4, D85) Toward the pontoon's roof: the queue on the jetty is under the station's roof from the nest.
    this.gateView = { toward: { e: M6.pontoon.e, n: M6.pontoon.n }, dist: 6, up: 3, pitchDeg: -1, side: -1.5 };
    this.addPerch('nest', roof, 'The nest, the Royal Castle Hotel', 'Home. The Wing roost here: {signal} and they follow.');
    const wingNames = ['Gristle', 'Old Nelson', 'Wing 3', 'Wing 4'];
    const slots = [
      { x: -2.2, y: 0.6, z: 3.2 },
      { x: 2.2, y: 0.4, z: 3.4 },
      { x: -3.8, y: 1.1, z: 6.0 },
      { x: 3.8, y: 1.0, z: 6.2 },
    ];
    wingNames.forEach((name, i) => {
      const at = v3(roof.e - 2 + i * 1.3, roof.n + 1.6, W.cellTop(roof.e - 2 + i * 1.3, roof.n + 1.6) + 0.25);
      const g = new AllyGull(name, at, slots[i]!, this.rng);
      g.yaw = toCollege + PI;
      this.wing.push(g);
      this.allies.push(g);
    });

    this.buildPavilion();
    this.buildPontoon();
    this.buildFerry();
    this.buildBoat();
    this.buildMouth();
    this.buildShore();
    this.addPeople();
    this.addGulls();
    this.director = this.directorFor();

    // Objectives, in the story's order.
    // (W-1) Until the gull has been up to the College the marker stands on the way there, mark by mark (tickWay).
    // Then it stands on his window, the way in, and on the warrant for a gull at the window or in the office (warrantMark).
    // While the Adjutant has gone next door for it, on her window, where she will pin it.
    this.addObjective('warrant', O('warrant'), () => (this.warrant.state === ItemState.Placed ? (this.wayTo ?? this.warrantMark()) : this.onErrand() ? this.pinMark() : undefined));
    // (W-1) With the warrant in the beak in his office, the marker is the way out: the terrace before his window.
    // On the way to him it stays on Borovsky to the last: {land} is held looking at it (it gave way 10 m off). Set
    // down on the way, the warrant has the marker back.
    this.addObjective('given', O('given'), () => this.givenMark(), false, 'hidden');
    // (W-1) While she waits for the broadcast the marker is the roof beside her, and does not give way: within 25 m
    // of her it gave way to the castle's behind it, and a gull went to and fro between the two for two and a half
    // minutes.
    this.addObjective('key', O('key'), () => (this.wimbushState === 'waiting' ? this.perchOf('office').pos : this.goAhead() ? this.perchOf('castle').pos : { ...this.wimbush.pos }), false, 'hidden');
    // (latefiles) And the castle has the marker only once the key is there (or lost): giving way within 25 m of her, it
    // went from her to the castle, a kilometre off, and back, a dozen times on her way.
    this.addObjective('chain', O('chain'), () => (this.escorting() ? undefined : v3(M6.castle.e, M6.castle.n, 24)), false, 'hidden');
    this.addObjective('ring', O('ring'), this.pot.pos, false, 'hidden');
    this.addObjective('chip', O('chip'), () => (this.chip.state === ItemState.Placed ? this.chip.pos : undefined), true, 'hidden');
    this.addObjective('blessing', O('blessing'), () => this.perchOf('ferry:rail').pos, true, 'active');
    this.addObjective('fasting', O('fasting'), undefined, true, 'active');

    // Lockdown from the start: the ladder begins at "searching" (and never falls below it: tick).
    this.alert.heat = 50;
    this.alert.minimum = 50;
    // (U-11) And the plate and Mother's third line say why: the order about gulls after dark (story/m6.ts, m6.dark).
    this.alert.standing = M6_STORY.toasts!.standing!;
    this.alert.update(0, false);
    this.stats.alertPeak = this.alert.peak;
    for (const g of this.guards) if (!g.civilian) g.vigilance = this.alert.level;
    this.updateDeadline();
  }

  // ------------------------------------------------------------------ the College

  /** The Commandant's wing: a stone pavilion on the College terrace, two lit offices behind French windows. */
  private buildPavilion(): void {
    const W = this.world;
    const F = PAV_FLOOR;
    const L = PAV_PLAN;
    const w = L.wall;
    const solids: Solid[] = [];
    const B = (a0: number, a1: number, c0: number, c1: number, h0: number, h1: number, tag: string) => solids.push(PAV.box(a0, a1, c0, c1, h0, h1, tag));
    const { a0, a1, c0, c1 } = L.body;
    // The ground floor (solid, as far as a gull is concerned), and the terrace in front at the first floor's level.
    B(a0, a1, c0, c1, PAV_BASE, F, 'ground floor');
    B(L.terrace.a0, L.terrace.a1, L.terrace.c0, L.terrace.c1, PAV_BASE, F, 'terrace');
    // The balustrade, with a gap at each end for the steps.
    B(L.rail.a0, L.rail.a1, c0 + 0.6, c1 - 0.6, F, L.rail.top, 'balustrade');
    // Walls: back, ends, the partition with its door, the front with its two French windows.
    B(a0, a0 + w, c0, c1, F, PAV_CEIL, 'wall');
    B(a0, a1, c0, c0 + w, F, PAV_CEIL, 'wall');
    B(a0, a1, c1 - w, c1, F, PAV_CEIL, 'wall');
    B(a0, L.door.a0, -w, w, F, PAV_CEIL, 'partition');
    B(L.door.a1, a1, -w, w, F, PAV_CEIL, 'partition');
    B(L.door.a0, L.door.a1, -w, w, F + 2.1, PAV_CEIL, 'lintel');
    const front = (from: number, to: number) => B(a1 - w, a1, from, to, F, PAV_CEIL, 'front');
    front(c0, L.window2.c0);
    front(L.window2.c1, L.window.c0);
    front(L.window.c1, c1);
    for (const win of [L.window, L.window2]) B(a1 - w, a1, win.c0, win.c1, F + 2.4, PAV_CEIL, 'lintel');
    // The roof (a flat lead roof behind a parapet: a perch), and the furniture.
    B(a0 - 0.2, a1 + 0.2, c0 - 0.2, c1 + 0.2, PAV_CEIL, PAV_ROOF, 'roof');
    B(L.desk.a0, L.desk.a1, L.desk.c0, L.desk.c1, F, L.desk.top, 'desk');
    B(L.desk2.a0, L.desk2.a1, L.desk2.c0, L.desk2.c1, F, L.desk2.top, 'desk');
    // (Desks, the balustrade and the furniture do not hide a gull from a man looking over them.)
    for (const sd of solids) if (sd.tag === 'desk' || sd.tag === 'balustrade') sd.sight = false;
    const mid = PAV.at(0, 0);
    this.pavilionProp = this.addProp({ id: 'pavilion', kind: 'pavilion', pos: v3(mid.e, mid.n, PAV_BASE), yaw: PAV.yaw, data: { floor: F - PAV_BASE, lit: 1, doze: 0 }, solids: solids.map((s) => ({ solid: s, dh0: 0, dh1: 0 })) });
    for (const r of [PAV.room('office', 'the Colonel’s office', a0 + w, a1 - w, L.office.c0, L.office.c1, F, PAV_CEIL), PAV.room('adjutant', 'the Adjutant’s office', a0 + w, a1 - w, L.adjutant.c0, L.adjutant.c1, F, PAV_CEIL)]) W.addRoom(r);
    // Perches: on the balustrade beside each window (out of the Colonel's sight), and the roof.
    const at = (a: number, c: number, h: number) => {
      const p = PAV.at(a, c);
      return v3(p.e, p.n, h);
    };
    // Perches: the terrace's far corner by the Colonel's window (out of his sight through it, and of the orderly's
    // way), the balustrade in front of the Adjutant's window, and the roof over both.
    this.addPerch('window', at(5.0, 7.4, F), P('window').name, P('window').hint);
    this.addPerch('voronova', at(5.5, -4.0, L.rail.top), P('voronova').name, P('voronova').hint);
    this.addPerch('pavilion:roof', at(2.95, -1.0, PAV_ROOF), 'The Commandant’s roof', 'Over the terrace. The orderly brings the tea along below you.');
    // The warrant, in the in-tray under a paperweight (File 1's cover).
    const tray = at(L.tray.a, L.tray.c, L.desk.top + 0.04);
    this.warrant = this.addItem('warrant', tray, PAV.yaw, 'the Colonel’s in-tray');
    this.warrant.covered = true;
    this.warrant.untidied = true;
    this.addProp({ id: 'paperweight', kind: 'paperweight', pos: v3(tray.e, tray.n, tray.h + 0.01), yaw: 0.4 });
    // Lamps at the ends of the terrace.
    for (const c of [-9, 9]) {
      const p = PAV.at(4.4, c);
      this.lampProp(`pav-lamp${c}`, v3(p.e, p.n, W.groundAt(p.e, p.n)));
    }
  }

  /** Where people stand at the College: the terrace and the offices, or the ground. */
  private pavGround = (e: number, n: number): number => {
    const l = PAV.local({ e, n });
    const L = PAV_PLAN;
    if (l.c >= L.body.c0 - 0.1 && l.c <= L.body.c1 + 0.1 && l.a >= L.body.a0 && l.a <= L.terrace.a1) return PAV_FLOOR;
    // The steps at each end of the terrace.
    if (l.a >= L.terrace.a0 && l.a <= L.terrace.a1 && Math.abs(l.c) > L.body.c1 && Math.abs(l.c) < L.body.c1 + 3) {
      const g = this.world.groundAt(e, n);
      const k = (Math.abs(l.c) - L.body.c1) / 3;
      return PAV_FLOOR + (g - PAV_FLOOR) * k;
    }
    return this.world.groundAt(e, n);
  };

  // ------------------------------------------------------------------ the pontoon and the ferry

  private buildPontoon(): void {
    const W = this.world;
    const top = W.cellTop(M6.gate.e, M6.gate.n);
    void top;
    // (landmarks4, D85) The rail along the north side of the station's jetty and on along the quay to the station's
    // south end, where the queue looks at the river: a perch in front of Borovsky.
    const railN = STATION_PIER.lineN + 2.0;
    const rh = STATION_PIER.jettyDeck;
    this.addProp({ id: 'queue-rail', kind: 'jetty_rail', pos: v3(-268.6, railN, rh), yaw: PI / 2, data: { len: 6 }, solids: [{ solid: this.box(-268.6, railN, 0, 3, 0.06, rh, rh + 1.0, 'rail'), dh0: 0, dh1: 0 }] });
    this.addPerch('pontoon', v3(QUEUE_HEAD.e, railN, rh + 1.0), P('pontoon').name, P('pontoon').hint);
    // The gate across the jetty's end at the head of the bridge, a lamp beside it, and one on the pontoon.
    this.addProp({ id: 'ferry-gate', kind: 'ferry_gate', pos: v3(M6.gate.e, M6.gate.n, rh), yaw: PI / 2 });
    this.lampProp('gate-lamp', v3(M6.gate.e + 0.1, railN - 0.2, rh));
    const pl = STATION_PIER.at(8.6, -4.1);
    this.lampProp('jetty-lamp', v3(pl[0], pl[1], W.waterLevel + STATION_DECK_OVER_WATER));
  }

  /** The last ferry, a 55 ft launch: one platform; her prop; the rail perch; the skipper at her wheel; the Padre aboard. */
  private buildFerry(): void {
    const W = this.world;
    const wl = W.waterLevel;
    const p = FERRY_TRACK.at(this.fs);
    const yaw = p.yaw;
    const fr = new Frame(p.e, p.n, yaw);
    const F = FERRY;
    const solids: Solid[] = [
      fr.box(-F.halfLen, F.halfLen - 1.2, -F.halfBeam, F.halfBeam, wl - 1.0, wl + F.deck, 'hull'),
      fr.box(F.halfLen - 1.2, F.halfLen, -F.halfBeam * 0.55, F.halfBeam * 0.55, wl - 1.0, wl + F.deck + 0.3, 'bow'),
      fr.box(F.saloon.x0, F.saloon.x1, -F.saloon.c, F.saloon.c, wl + F.deck, wl + F.saloon.top, 'saloon'),
      fr.box(F.wheelhouse.x0, F.wheelhouse.x1, -F.wheelhouse.c, F.wheelhouse.c, wl + F.deck, wl + F.wheelhouse.top, 'wheelhouse'),
      fr.box(F.wheelhouse.x1 + 0.3, F.halfLen - 1.4, -F.halfBeam, -F.halfBeam + 0.08, wl + F.deck, wl + F.deck + F.rail, 'rail'),
      fr.box(F.wheelhouse.x1 + 0.3, F.halfLen - 1.4, F.halfBeam - 0.08, F.halfBeam, wl + F.deck, wl + F.deck + F.rail, 'rail'),
    ];
    for (const s of solids) if (s.kind === 'box' && (s.tag === 'rail')) s.sight = false;
    this.ferry = W.addPlatform('ferry', solids);
    this.ferryProp = this.addProp({ id: 'launch', kind: 'launch', pos: v3(p.e, p.n, wl), yaw, data: { moving: true, name: 'KINGSWEAR CASTLE', splats: this.splats } });
    // Her forward rail, port side (towards the jetty): where a gull is blessed.
    const r = fr.at(F.wheelhouse.x1 + 2.4, -F.halfBeam + 0.04);
    this.addPerch('ferry:rail', v3(r.e, r.n, wl + F.deck + F.rail), 'The last ferry’s rail', 'Borovsky’s ferry. The Padre is aboard.');
    const sk = fr.at((F.wheelhouse.x0 + F.wheelhouse.x1) / 2, 0.2);
    this.skipper = { id: 'skipper', style: 'civilian', pos: v3(sk.e, sk.n, wl + F.deck), yaw, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.npcs.push(this.skipper);
    this.ferryRiders.push(this.skipper);
    const pd = fr.at(F.wheelhouse.x0 + 1.0, 0);
    this.padre = new AllyGull('The Padre', v3(pd.e, pd.n, wl + F.wheelhouse.top + 0.25), { x: 0, y: 0, z: 0 }, this.rng);
    this.padre.yaw = yaw + PI / 2;
    this.allies.push(this.padre);
  }

  /** A point on the ferry now: `x` forward of her middle, `c` to starboard, `up` above the water. */
  onFerry(x: number, c: number, up: number): V3 {
    const p = FERRY_TRACK.at(this.fs);
    const fr = new Frame(p.e, p.n, p.yaw);
    const q = fr.at(x, c);
    return v3(q.e, q.n, this.world.waterLevel + up);
  }

  // ------------------------------------------------------------------ S-197 under way

  /** S-197 (File 4's boat, from outside): a platform that follows the channel; the searchlight on her bridge. */
  private buildBoat(): void {
    const W = this.world;
    const wl = W.waterLevel;
    const p = S197_TRACK.at(0);
    const fr = new Frame(p.e, p.n, S197_TRACK.heading(0));
    this.boatYaw = fr.yaw;
    const deck = M4_DECK - M4_WATER;
    const bridge = M4_BRIDGE - M4_WATER;
    const solids: Solid[] = [
      fr.box(-29, 27, -1.8, 1.8, wl - 1.6, wl + deck, 'casing'),
      fr.box(27, 32, -1.0, 1.0, wl - 1.6, wl + deck, 'bow'),
      fr.box(-28, 28, -3.1, 3.1, wl - 2.5, wl + 0.9, 'saddle'),
      fr.box(M4_TOWER.a0, M4_TOWER.a1, -M4_TOWER.half, M4_TOWER.half, wl + deck, wl + bridge + 1.05, 'tower'),
    ];
    this.boat = W.addPlatform('s197', solids);
    this.boatProp = this.addProp({ id: 's197', kind: 'submarine', pos: v3(p.e, p.n, wl), yaw: fr.yaw, data: { under_way: true, hatch: false, bridge: true, wheel: true, beam: 0 } });
    // Perches: her after casing (behind the bridge: nobody looks aft) and the top of her tower.
    const aft = fr.at(-22, 0);
    this.addPerch('s197:aft', v3(aft.e, aft.n, wl + deck), 'S-197’s after casing', 'Behind the bridge. Nobody looks aft. She will take you to the mouth.');
    // The lamp's glass: a hit from above and behind blinds it.
    this.glass = this.addTarget({ kind: 'thing', radius: 0.55, pos: () => this.lampPos(), vel: () => this.boat.vel, active: () => this.s > 0 || this.elapsed > T_SLIP - 60, owner: { id: 'glass' } });
    this.light.pos = this.lampPos();
    this.light.heading = fr.yaw;
    this.light.yaw = fr.yaw;
    // The beam, drawn: a prop at the lamp turned to where it points (tickLight).
    this.beamProp = this.addProp({ id: 'beam', kind: 'searchlight', pos: this.lampPos(), yaw: fr.yaw, data: { moving: true, on: false, pitch: 0, lo: 0, hi: 0, len: 700, half: 0.035 } });
    // And a half moon low in the south-west, over the castle.
    const az = (228 * PI) / 180;
    const el = (13 * PI) / 180;
    this.addProp({ id: 'moon', kind: 'moon', pos: v3(Math.sin(az) * 2400, Math.cos(az) * 2400, 2400 * Math.tan(el)), yaw: 0 });
  }

  /** The searchlight's glass, on its pedestal at the front of the bridge. */
  lampPos(): V3 {
    const at = S197_TRACK.at(this.s);
    const fr = new Frame(at.e, at.n, this.boatYaw);
    const q = fr.at(M4_TOWER.a1 - 0.9, 0);
    return v3(q.e, q.n, this.world.waterLevel + (M4_BRIDGE - M4_WATER) + 1.7);
  }

  /** A point on S-197 now: `a` forward of her middle, `c` to starboard, `up` above the water. */
  onBoat(a: number, c: number, up: number): V3 {
    const at = S197_TRACK.at(this.s);
    const q = new Frame(at.e, at.n, this.boatYaw).at(a, c);
    return v3(q.e, q.n, this.world.waterLevel + up);
  }

  // ------------------------------------------------------------------ the castle and the boom

  private buildMouth(): void {
    const W = this.world;
    const wl = W.waterLevel;
    // The winch on its platform below the castle's seaward wall, Mr Pinhay beside it, a lamp.
    const wg = W.groundAt(M6.winch.e, M6.winch.n);
    this.addProp({ id: 'winch', kind: 'winch', pos: v3(M6.winch.e, M6.winch.n, wg), yaw: 1.7, data: { turn: 0 }, solids: [{ solid: this.box(M6.winch.e, M6.winch.n, 0, 0.7, 0.5, wg, wg + 1.2, 'winch'), dh0: 0, dh1: 0 }] });
    this.lampProp('castle-lamp', v3(M6.winch.e - 2.2, M6.winch.n + 1.5, W.groundAt(M6.winch.e - 2.2, M6.winch.n + 1.5)));
    // The boom: a chain on floats across the mouth. It lies on the bottom until it is raised.
    const mid = { e: (BOOM.a.e + BOOM.b.e) / 2, n: (BOOM.a.n + BOOM.b.n) / 2 };
    const yaw = Math.atan2(BOOM.b.e - BOOM.a.e, BOOM.b.n - BOOM.a.n);
    this.boomProp = this.addProp({ id: 'boom', kind: 'boom', pos: v3(mid.e, mid.n, wl), yaw, data: { len: Math.hypot(BOOM.b.e - BOOM.a.e, BOOM.b.n - BOOM.a.n), up: 0 } });
    // A lamp where the boom comes ashore under the castle.
    this.lampProp('boom-lamp', v3(BOOM.a.e - 3, BOOM.a.n + 2, W.groundAt(BOOM.a.e - 3, BOOM.a.n + 2)));
    // Perches: the castle's seaward wall by the winch, St Petrox's tower.
    const ct = W.highestNear(M6.castle.e, M6.castle.n, 6);
    this.addPerch('castle', ct, P('castle').name, P('castle').hint);
    const pt = W.highestNear(M6.petrox.e, M6.petrox.n, 4);
    this.addPerch('petrox', pt, P('petrox').name, P('petrox').hint);
    void wl;
  }

  /** The Harbour Office, Mrs Pascoe, the Dorothy May and her pot, Kingswear station and its train. */
  private buildShore(): void {
    const W = this.world;
    const wl = W.waterLevel;
    const of = W.highestNear(M6.office.e, M6.office.n, 5);
    this.addPerch('office', of, P('office').name, P('office').hint);
    this.lampProp('office-lamp', v3(-289.5, 196, W.groundAt(-289.5, 196)));
    // Mrs Wimbush on the Harbour Office's roof, with the key (it was handed in there in 1945).
    // (latefiles) Along the ridge from the perch, in the open: she stood against the chimney stack, out of every view.
    const mw = v3(of.e + 0.2, of.n + 1.7, W.cellTop(of.e + 0.2, of.n + 1.7) + 0.25);
    this.wimbush = new AllyGull('Mrs Wimbush', mw, { x: 0, y: 0, z: 0 }, this.rng);
    this.wimbush.yaw = PI * 0.75;
    this.allies.push(this.wimbush);
    this.keyProp = this.addProp({ id: 'winch-key', kind: 'winch_key', pos: v3(mw.e, mw.n - 0.2, mw.h - 0.2), yaw: 0.5 });
    this.wimbushFrom = { ...this.wimbush.pos };
    // The Dorothy May at her mooring, the pot on her afterdeck: the last drop.
    const dm = M6.dorothy;
    const deck = 0.95;
    this.addProp({
      id: 'dorothy',
      kind: 'crabber',
      pos: v3(dm.e, dm.n, wl),
      yaw: dm.yaw,
      float: 0,
      data: { name: 'DOROTHY MAY', colour: 0x7a2424 },
      solids: [
        { solid: this.box(dm.e, dm.n, -dm.yaw, 1.7, 5, wl - 0.8, wl + deck), dh0: -0.8, dh1: deck },
        { solid: this.box(dm.e + Math.sin(dm.yaw) * 1.5, dm.n + Math.cos(dm.yaw) * 1.5, -dm.yaw, 0.9, 1.0, wl + deck, wl + deck + 1.9), dh0: deck, dh1: deck + 1.9 },
      ],
    });
    const potAt = v3(dm.e - Math.sin(dm.yaw) * 3, dm.n - Math.cos(dm.yaw) * 3, wl + deck);
    this.addProp({ id: 'dorothy:pot', kind: 'lobster_pot', pos: potAt, yaw: dm.yaw, float: deck });
    this.addPerch('dorothy:wheelhouse', v3(dm.e + Math.sin(dm.yaw) * 1.5, dm.n + Math.cos(dm.yaw) * 1.5, wl + deck + 1.9), P('dorothy:wheelhouse').name, P('dorothy:wheelhouse').hint);
    this.pot = this.addDrop('dorothy:pot', v3(potAt.e, potAt.n, potAt.h + 0.3), 'the Dorothy May’s pot', [], 'lobster_pot', 2.6);
    // Mr Widger's chip, offered after the ring (it is not there before).
    const cp = this.chipSpot();
    this.chip = this.addItem('chip', cp, 0.3, 'Mr Widger');
    this.chip.state = ItemState.Taken;
    // Kingswear station: the last train, a two-car diesel unit, at the platform; a lamp.
    const tp = STATION_LINE.at(this.trainD);
    this.trainProp = this.addProp({ id: 'dmu', kind: 'dmu', pos: v3(tp.e, tp.n, W.groundAt(tp.e, tp.n)), yaw: tp.yaw, data: { moving: true } });
    this.lampProp('station-lamp', v3(52, 86.5, W.groundAt(52, 86.5)));
  }

  // ------------------------------------------------------------------ the people

  private addPeople(): void {
    const W = this.world;
    const at = (a: number, c: number) => PAV.at(a, c);
    const F = PAV_FLOOR;
    const L = PAV_PLAN;
    const half = (g: Guard) => {
      // The dark halves everybody's sight.
      g.viewRange *= 0.5;
      return g;
    };
    const mk = (id: string, name: string, label: string, steps: RoutineStep[], lines: Record<string, string[]>, o: Partial<Guard> = {}): Guard => {
      const g = new Guard(id, name, this, this.rng);
      g.label = label;
      g.canThrow = false;
      Object.assign(g, o);
      g.routine = steps;
      g.routineText = g.routineLabels().join(' · ');
      g.lines = { ...g.lines, ...lines, call: [] };
      return g;
    };
    const towards = (from: { e: number; n: number }, to: { e: number; n: number }) => Math.atan2(to.e - from.e, to.n - from.n);

    // Col. Grushkov at his desk, facing his window and the river: dinner, then his head drops.
    const ch = at(L.chair.a, L.chair.c);
    const east = PAV.heading(1, 0);
    this.grushkov = mk(
      'grushkov',
      'Col. Grushkov',
      'the Commandant',
      [
        { e: ch.e, n: ch.n, yaw: east, wait: DOZE.awake, anim: 'sit', label: 'eats his dinner, facing the window', say: pool('m6', 'grushkov').calm[0], tell: { before: DOZE.tell, say: '…mm.', anim: 'sit' } },
        { e: ch.e, n: ch.n, yaw: east, wait: DOZE.asleep, anim: 'sit', label: 'dozes: his head drops' },
      ],
      guardLines(pool('m6', 'grushkov')),
      { style: 'officer', viewRange: 12, fovDeg: 100, hearing: 2.0, walkSpeed: 1.2 },
    );
    this.grushkov.groundOverride = this.pavGround;
    this.grushkov.area = { eMin: ch.e - 6, eMax: ch.e + 8, nMin: ch.n - 9, nMax: ch.n + 9 };
    // Lt Voronova at her desk, writing; her window to her left. She does not look up.
    const vd = at(-2.5, -5.2);
    this.voronova = mk(
      'voronova',
      'Lt Voronova',
      'the Adjutant',
      [
        { e: vd.e, n: vd.n, yaw: PAV.heading(-1, 0), wait: 30, anim: 'read', label: 'writes, her back to the window', say: pool('m6', 'voronova').calm[2] },
        { e: vd.e, n: vd.n, yaw: PAV.heading(0, -1), wait: 6, anim: 'look_around', label: 'looks at the clock', say: pool('m6', 'voronova').calm[0] },
      ],
      guardLines(pool('m6', 'voronova')),
      { style: 'officer', viewRange: 14, fovDeg: 100 },
    );
    this.voronova.groundOverride = this.pavGround;
    // The orderly with the Colonel's tea: from the College's door, along the terrace, in at his window, and back.
    // (From the main building, to the west: the College's own lee.)
    const door = at(4.3, 11.5);
    const win = at(3.3, L.window.c1 - 0.05);
    const inside = at(2.2, (L.window.c0 + L.window.c1) / 2 - 0.3);
    this.orderly = mk(
      'orderly',
      'Pte. Lapin', // handoff: (squad) the orderly is Pte Lapin of No. 4 Section
      'the orderly',
      [
        { e: door.e, n: door.n, yaw: PAV.heading(0, 1), wait: ORDERLY.wait, anim: 'idle', label: 'waits at the College door with the Colonel’s tea', tell: { before: 1.5, say: 'Tea. Colonel’s. Hot.' } },
        { e: win.e, n: win.n, yaw: PAV.heading(-1, 0), wait: 0.5, label: 'along the terrace with the tea' },
        { e: inside.e, n: inside.n, yaw: PAV.heading(-1, 0.4), wait: ORDERLY.pour, anim: 'idle', label: 'pours the Colonel’s tea', say: 'Your tea, Comrade Colonel.' },
        { e: win.e, n: win.n, yaw: PAV.heading(0, 1), wait: 0.3, label: 'back along the terrace' },
      ],
      { calm: ['Tea. Colonel’s. Hot.', 'Milk. No milk. Lemon. No lemon.', 'Mind the gull. Mind the tea.'], suspicious: ['Gull. Near the tea.', 'Shoo. This is the Colonel’s.'], alarmed: ['The tea! A gull in the tea!'] },
      { viewRange: 12, fovDeg: 100, walkSpeed: 1.25 },
    );
    this.orderly.groundOverride = this.pavGround;
    this.orderly.mugInHand = true;
    // A hit in his pot: he goes back for another, and the Colonel goes after him to shout.
    this.orderly.distractions['tea'] = [
      { anim: 'outrage', wait: 1.2, say: 'The tea! A gull in the tea!' },
      { e: door.e, n: door.n, speed: 1.6 },
      { anim: 'idle', wait: 24, busy: true, say: 'Another pot. Yes, Colonel. At once, Colonel.' },
    ];
    const outside = at(4.6, 9.5);
    this.grushkov.distractions['shout'] = [
      { e: win.e, n: win.n, speed: 1.4, say: 'TEA! In my TEA?!' },
      { e: outside.e, n: outside.n, speed: 1.4 },
      { yaw: PAV.heading(0, 1), anim: 'outrage', wait: 20, busy: true, say: 'Lapin! LAPIN! A fresh pot! And a CLEAN one!' },
      { e: ch.e, n: ch.n, speed: 1.2 },
    ];
    for (const g of [this.grushkov, this.voronova, this.orderly]) this.addGuard(half(g));
    this.addTarget({ kind: 'tea', radius: 0.5, pos: () => this.orderly.handPosition(), guard: this.orderly, active: () => this.orderly.state === GuardState.Routine, owner: { id: 'teapot' } });

    // The queue at the pontoon gate: Borovsky at its head, Cpl. Dunayev on the gate, Pte Kulik beside him.
    // (landmarks4, D85) On the station's jetty: the gate at its end, Borovsky at the head of the queue at its root,
    // and the rest back along the jetty's root and up the quay beside the station.
    const jh = STATION_PIER.jettyDeck;
    const onJetty = () => jh;
    const bp = QUEUE_HEAD;
    this.borovsky = mk(
      'borovsky',
      'Pte. Borovsky',
      'the last ferry’s queue',
      [
        { ...bp, yaw: PI / 2, wait: QUEUE.gate, anim: 'idle', label: 'looks at the gate, ticket in hand', say: pool('m6', 'borovsky').calm[0], tell: { before: 1.5, say: 'Is it coming? It is not coming.' } },
        { ...bp, yaw: 0, wait: QUEUE.river, anim: 'sip', label: 'looks at the river, with his mug' },
      ],
      guardLines(pool('m6', 'borovsky')),
      { viewRange: 10, fovDeg: 100 },
    );
    this.borovsky.groundOverride = onJetty;
    const dp = { e: M6.gate.e - 0.4, n: STATION_PIER.lineN + 1.3 };
    this.dunayev = mk(
      'corporal',
      'Cpl. Dunayev',
      'the pontoon gate',
      [
        { ...dp, yaw: -PI / 2, wait: 8, anim: 'idle', label: 'looks along the queue', watch: true, say: pool('m6', 'dunayev').calm[0] },
        { ...dp, yaw: -PI / 2 - 0.3, wait: 12, anim: 'read', label: 'reads a ticket, head down' },
        { ...dp, yaw: 0.2, wait: 4, anim: 'look_around', label: 'looks at the river', say: pool('m6', 'dunayev').calm[2] },
      ],
      guardLines(pool('m6', 'dunayev')),
      { viewRange: 22, fovDeg: 100 },
    );
    this.dunayev.groundOverride = onJetty;
    this.dunayev.distractions['ticket'] = [];
    const kp = { e: M6.gate.e + 0.25, n: STATION_PIER.lineN - 1.3 };
    this.kulik = mk(
      'kulik',
      'Pte. Kulik',
      'the gate, the ferry side',
      [
        { ...kp, yaw: PI / 2 + 0.3, wait: 18, anim: 'idle', label: 'watches the ferry' },
        { ...kp, yaw: PI, wait: 6, anim: 'sip', label: 'looks down the jetty' },
      ],
      guardLines(pool('m6', 'dunayev')),
      { viewRange: 20, fovDeg: 100 },
    );
    this.kulik.groundOverride = onJetty;
    for (const g of [this.borovsky, this.dunayev, this.kulik]) this.addGuard(half(g));
    // Ticket-reading is busy: he sees nothing while his head is down (the queue's routine does this; see tick).

    // Sgt Sorokin at the searchlight, Capt. Chaikin beside him; the crew below until the set piece.
    const sp = this.onBoat(M4_TOWER.a1 - 1.8, 0.3, M4_BRIDGE - M4_WATER);
    this.sorokin = mk('sorokin', 'Sgt Sorokin', 'the searchlight', [{ e: sp.e, n: sp.n, yaw: this.boatYaw, wait: 9999, anim: 'glass', label: 'sweeps the river and the sky' }], guardLines(pool('m6', 'sorokin')), { viewRange: 1, fovDeg: 10, offDuty: true });
    this.sorokin.groundOverride = () => this.world.waterLevel + (M4_BRIDGE - M4_WATER);
    this.addGuard(this.sorokin);
    this.boatRiders.push(this.sorokin);
    const cp = this.onBoat(M4_TOWER.a0 + 2.2, -0.4, M4_BRIDGE - M4_WATER);
    this.chaikin = { id: 'chaikin', style: 'sailor', pos: cp, yaw: this.boatYaw, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.npcs.push(this.chaikin);
    this.boatRiders.push(this.chaikin);
    for (let i = 0; i < 4; i++) {
      const c = this.onBoat(6 + i * 3.2, i % 2 ? 0.9 : -0.9, M4_DECK - M4_WATER - 3.2);
      const n: Npc = { id: `crew${i}`, style: 'sailor', pos: c, yaw: this.boatYaw, anim: 'attention', headYaw: 0, headPitch: 0, phase: 0, moving: false };
      this.crew.push(n);
      this.npcs.push(n);
      this.boatRiders.push(n);
    }

    // The queue: five townspeople and an old lady with a suitcase, behind Borovsky.
    // (landmarks4) Four back along the jetty's root to the station's corner, then the queue turns north up the quay,
    // clear of the covered approach's roof (which a gull may stand on).
    for (let i = 0; i < 5; i++) {
      const q = i < 4 ? { e: QUEUE_HEAD.e - 1.4 - i * 1.1, n: STATION_PIER.lineN + 0.1 + (i % 2) * 0.5 } : { e: -272.0, n: STATION_PIER.lineN + 2.3 };
      const n: Npc = { id: `passenger${i}`, style: i % 3 === 1 ? 'sailor' : 'civilian', pos: v3(q.e, q.n, W.groundAt(q.e, q.n)), yaw: i < 4 ? PI / 2 : PI, anim: 'idle', headYaw: 0, headPitch: 0, phase: i, moving: false };
      this.passengers.push(n);
      this.npcs.push(n);
    }
    const mq = { e: -271.6, n: STATION_PIER.lineN + 3.7 };
    this.mother = { id: 'mother', style: 'civilian', pos: v3(mq.e, mq.n, W.groundAt(mq.e, mq.n)), yaw: PI, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.npcs.push(this.mother);
    // handoff: (squad) Starshina Filin on the pontoon by the gate, at attention (beats.ts gives him his salute).
    // (garrison: a metre in from the pontoon's north edge; at 352.4 he stood over the water.) (landmarks4) On the
    // jetty now, on the queue's side of the gate.
    this.npcs.push({ id: 'filin', style: 'soldier', pos: v3(M6.gate.e - 1.4, STATION_PIER.lineN - 1.3, jh), yaw: PI / 2, anim: 'attention', headYaw: 0, headPitch: 0, phase: 0, moving: false });
    // Mr Widger on the Embankment with his chips and the minute book; Mr Pinhay at the winch; the Marshal on the train.
    const wg = W.groundAt(M6.widger.e, M6.widger.n);
    this.widger = { id: 'clerk', style: 'civilian', pos: v3(M6.widger.e, M6.widger.n, wg), yaw: towards(M6.widger, M6.dorothy), anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    const ph = W.groundAt(M6.winch.e - 1.2, M6.winch.n + 0.4);
    this.pinhay = { id: 'pinhay', style: 'civilian', pos: v3(M6.winch.e - 1.2, M6.winch.n + 0.4, ph), yaw: 1.9, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    const tp = STATION_LINE.at(this.trainD);
    this.marshal = { id: 'general', style: 'officer', pos: v3(tp.e, tp.n, W.groundAt(tp.e, tp.n) - 4), yaw: tp.yaw, anim: 'sit', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    const pz = W.groundAt(M6.pascoe.e, M6.pascoe.n);
    this.pascoe = { id: 'baker', style: 'civilian', pos: v3(M6.pascoe.e, M6.pascoe.n, pz), yaw: 2.4, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    // L/Cpl Utkin, the courier, at his field kitchen on the South Embankment: lunch, at this hour.
    const uk = { e: -279.5, n: 296 };
    this.utkin = { id: 'courier', style: 'soldier', pos: v3(uk.e, uk.n, W.groundAt(uk.e, uk.n)), yaw: PI / 2, anim: 'sip', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    this.npcs.push(this.widger, this.pinhay, this.marshal, this.pascoe, this.utkin);
    void F;
  }

  /** Gulls about the place: loafers on the jetty and the castle, circlers over the river in the dusk. */
  private addGulls(): void {
    const W = this.world;
    const f = this.flock;
    // (landmarks4) On the South Embankment's quay by the wall, where the Town Jetty's head (of 1986) was.
    f.addLoafer(v3(-273.4, 328, W.cellTop(-273.4, 328)), PI, true);
    f.addLoafer(v3(-275.6, 300, W.cellTop(-275.6, 300)), 0.4, true);
    f.addLoafer(v3(M6.castle.e - 6, M6.castle.n + 4, W.cellTop(M6.castle.e - 6, M6.castle.n + 4)), 1.2, true);
    f.addCircler(v3(-100, 300, W.waterLevel + 30), 40, true);
    f.addCircler(v3(250, -420, W.waterLevel + 26), 34, false);
  }

  // ------------------------------------------------------------------ where things are

  /** Within `r` m (in plan) of the Commandant's wing. */
  nearOffice(r: number): boolean {
    return dist2d(this.gull.pos, PAV.at(1, 0)) < r;
  }

  /** The gull is inside the Colonel's office. */
  inOffice(): boolean {
    const l = PAV.local(this.gull.pos);
    return l.a > PAV_PLAN.body.a0 && l.a < PAV_PLAN.body.a1 && l.c > 0 && l.c < PAV_PLAN.body.c1 && this.gull.pos.h > PAV_FLOOR - 0.3 && this.gull.pos.h < PAV_CEIL;
  }

  /** Borovsky faces the gull, near enough to be handed something. */
  borovskyFacing(): boolean {
    const b = this.borovsky;
    const g = this.gull.pos;
    if (dist2d(g, b.pos) > HAND.reach || Math.abs(g.h - (b.pos.h + 1.0)) > 1.6) return false;
    const to = Math.atan2(g.e - b.pos.e, g.n - b.pos.n);
    const off = Math.atan2(Math.sin(to - b.facingYaw()), Math.cos(to - b.facingYaw()));
    return Math.abs(off) < HAND.facing && !b.moving;
  }

  /** The gull is on the ferry (standing on her). */
  aboardFerry(): boolean {
    return this.gull.riding === this.ferry;
  }

  /** Metres S-197 has still to go to the boom. */
  boatToGo(): number {
    return Math.max(0, S197_BOOM_S - S197_HALF - this.s);
  }

  /** The perch with this id (tests and objectives). */
  perchOf(id: string): Perch {
    return this.perches.find((p) => p.id === id)!;
  }

  // ------------------------------------------------------------------ the beats

  /** Play a beat of the script: radio lines on the radio, `aloud` lines over the speaker's head, a few seconds apart. */
  beat(id: string): void {
    const b = beat(id);
    let delay = 0;
    const overheard = OVERHEARD.has(id);
    for (const l of b.lines) {
      const asRadio = !l.aloud || (overheard && !this.nearSpeaker(SPEAKER_IDS[l.speaker] ?? l.speaker));
      if (!asRadio) {
        const who = SPEAKER_IDS[l.speaker] ?? l.speaker;
        const show = () => this.sayAloud(who, l.text);
        if (delay <= 0) show();
        else this.after(delay, show);
        delay += Math.max(2.6, l.text.length / 15);
      } else {
        const e = () => this.say(tagOf(l.speaker), l.text, 5, l.priority); // (U-3) through say: a line that teaches waits for room
        if (delay <= 0) e();
        else this.after(delay, e);
        delay += 0.05;
      }
    }
  }

  beatOnce(id: string): void {
    if (this.beatsPlayed.has(id)) return;
    this.beatsPlayed.add(id);
    this.beat(id);
  }

  hasPlayed(id: string): boolean {
    return this.beatsPlayed.has(id);
  }

  played(): string[] {
    return [...this.beatsPlayed];
  }

  /** Whether the gull is near enough to someone to see what he says over his head. */
  private nearSpeaker(id: string): boolean {
    const p = this.guards.find((g) => g.id === id)?.pos ?? this.npcs.find((n) => n.id === id)?.pos;
    return !!p && dist(p, this.gull.pos) < 60;
  }

  sayAloud(who: string, text: string, t = 3.6): void {
    const g = this.guards.find((x) => x.id === who);
    if (g) {
      g.say(text, t);
      return;
    }
    const n = this.npcs.find((x) => x.id === who);
    if (n) n.speech = { text, t };
  }

  // ------------------------------------------------------------------ the rules

  /**
   * How noteworthy the gull is to a man after dark. Any gull flying is to be regarded (a question); papers in its beak
   * are an offence. The Colonel minds a gull in his office or at his tray. The Adjutant has decided not to see it;
   * Borovsky would not mind it if he did.
   */
  override noteworthiness(g: Guard, d: number): number {
    if (g === this.voronova || g === this.borovsky || g === this.sorokin) return 0;
    // The orderly minds the Colonel's tea, and a gull with papers: a gull standing about is a gull.
    if (g === this.orderly && !this.gull.isAirborne() && this.beak !== this.warrant) return 0;
    if (g === this.grushkov) {
      if (this.asleep) return 0;
      if (this.beak === this.warrant) return 1.4;
      if (this.inOffice()) return 1.0;
      // Out of the window a gull is weather.
      return 0;
    }
    const base = super.noteworthiness(g, d);
    if (this.beak === this.warrant) return Math.max(base, 1.4);
    if (this.gull.isAirborne()) return Math.max(base, 0.35);
    return base;
  }

  override conspicuousnessFor(g: Guard, d: number): Conspicuousness {
    if (g === this.voronova || g === this.borovsky || g === this.sorokin) return { value: 0, reason: JUST_A_GULL };
    if (g === this.orderly && !this.gull.isAirborne() && this.beak !== this.warrant) return { value: 0, reason: JUST_A_GULL };
    if (g === this.grushkov && this.asleep) return { value: 0, reason: 'asleep' };
    if (this.beak === this.warrant) return { value: 1, reason: 'a paper in its beak' };
    if (this.gull.isAirborne()) {
      const base = super.conspicuousnessFor(g, d);
      return base.value >= 0.35 ? base : { value: 0.35, reason: 'flying after dark' };
    }
    return super.conspicuousnessFor(g, d);
  }

  /** The Colonel's tray: a gull at it while he is awake is in his office. */
  override interact(): void {
    if (!this.running) return;
    const g = this.gull;
    // The warrant into Borovsky's hand.
    if (this.beak === this.warrant && this.givenAt < 0 && dist2d(g.pos, this.borovsky.pos) < HAND.reach + 1) {
      if (this.borovskyFacing()) {
        this.give();
        return;
      }
      this.beatOnce('m6.hand');
      this.toast('Wait until he faces you. Into his hand, not onto the boards.', 'warn');
      return;
    }
    // The ring, in the pot.
    if (!this.beak && this.objectiveState('ring') === 'active' && dist2d(g.pos, this.pot.pos) < this.pot.radius && g.pos.h - this.pot.pos.h < 6) {
      this.leaveRing();
      return;
    }
    super.interact();
  }

  /**
   * (play10, B-19) The gull is in a casemate of the Old Battery ('in'), or low under its seaward face with the marker
   * beyond it ('under'). On start 48514 a gull that had watched the chain from the rocks flew at the pot, in at a
   * gunport, and beat against the brick for three and a half minutes under "Over the Dorothy May's pot".
   */
  batteryWay(): 'in' | 'under' | undefined {
    const g = this.gull;
    if (g.mode === Mode.Tumble) return undefined;
    if (inPassages(g.pos.e, g.pos.n, g.pos.h, 0.3)) return 'in';
    const [u, i] = passageUI(g.pos.e, g.pos.n);
    if (u < -8 || u > 22 || i > 1 || i < -30 || g.pos.h > PASSAGES.top + 1.5) return undefined;
    const t = super.currentTarget();
    return t && passageUI(t.e, t.n)[1] > 20 && dist2d(t, g.pos) > 40 ? 'under' : undefined;
  }

  override currentTarget(): V3 | undefined {
    const way = this.batteryWay();
    if (!way) return super.currentTarget();
    const u = passageUI(this.gull.pos.e, this.gull.pos.n)[0];
    // Out at the gunport nearest the gull, some way off the face; or up over the roof.
    if (way === 'in') {
      const port = EMBRASURES.reduce((a, b) => (Math.abs((a.u0 + a.u1) / 2 - u) <= Math.abs((b.u0 + b.u1) / 2 - u) ? a : b));
      const [e, n] = passageAt((port.u0 + port.u1) / 2, -7);
      return v3(e, n, PASSAGES.sill + 0.6);
    }
    const [e, n] = passageAt(Math.max(0, Math.min(12, u)), 4);
    return v3(e, n, PASSAGES.top + 5);
  }

  override prompt(): string {
    if (!this.running) return '';
    const g = this.gull;
    const out = this.batteryWay();
    if (out) return planText('m6', out === 'in' ? (g.isAirborne() ? 'batteryOutAir' : 'batteryOut') : g.isAirborne() ? 'batteryOverAir' : 'batteryOver');
    // (W-1: "wait on the rail" only to a gull on the rail; from the boards beside him, the hop up to it: handKey.)
    if (this.beak === this.warrant && this.givenAt < 0 && this.onQueueRail()) return this.borovskyFacing() ? '{interact} Into Borovsky’s hand' : 'Wait on the rail. When the corporal reads a ticket, Borovsky turns to you';
    if (!this.beak && this.objectiveState('ring') === 'active' && dist2d(g.pos, this.pot.pos) < this.pot.radius && g.pos.h - this.pot.pos.h < 6) return '{interact} Leave the ring in the pot';
    if (this.warrantAt < 0 && this.voronovaErrand < 0 && !this.voronovaGone && dist(g.pos, this.perchOf('voronova').pos) < 3.5) return '{signal} Call at the Adjutant’s window';
    if (!this.moonSide && (this.wimbushState === 'going' || this.wimbushState === 'hiding') && dist(g.pos, this.wimbush.pos) < 30) return '{signal} Mrs Wimbush: take the moon side';
    if (this.elapsed > T_BROADCAST - 60 && !this.wingSignalled && dist2d(g.pos, this.perchOf('nest').pos) < 25 && g.mode === Mode.Ground) return '{signal} The Wing: follow me';
    // (W-1) The plan at the Colonel's window, when nothing nearer is on offer (a tug, a snatch): as Files 1, 3 and 4.
    const plan = this.planKey();
    // (W-1) The warrant in the beak has one place to go: the base prompt offered to set it down, and a literal player
    // did, on the Adjutant's balustrade. Up the wind from him (an overshoot: he is down the gale from the College), how.
    // (In his office the plan is the way out.)
    if (this.beak === this.warrant && this.givenAt < 0) return planText('m6', plan ?? this.handKey());
    // (W-1) The two waits after the hand-over, said: beside Mrs Wimbush until the broadcast, and at the castle
    // once the key is there.
    if (this.objectiveState('key') === 'active' && this.wimbushState === 'waiting' && !this.beak) {
      if (!g.isAirborne()) {
        if (dist2d(g.pos, this.wimbush.pos) < 12) return planText('m6', this.clockRunsOn ? 'waitRunsOn' : 'waitKey');
      } else if (!this.upwindShown()) return planText('m6', 'toOffice');
    }
    // (latefiles) Beside her down the river: what she waits for and when to send her, in place of the gale's line and
    // nothing by turns for three minutes. (Far down the wind of her, the way back up it comes first.)
    if (this.objectiveState('key') === 'active' && this.escorting() && !this.beak && !(this.upwindShown() && dist2d(g.pos, this.wimbush.pos) > ESCORT_FAR_M)) return planText('m6', this.escortKey());
    if (this.objectiveState('chain') === 'active' && this.keyAt >= 0 && this.chainAt < 0) {
      if (!g.isAirborne() && dist2d(g.pos, M6.castle) < 40) return planText('m6', 'waitChain');
      if (g.isAirborne() && !this.upwindShown()) return planText('m6', 'toChain');
    }
    // The Adjutant's way, step by step: wait while she fetches it, then walk to where she has pinned it.
    if (this.onErrand() && this.nearOffice(PLAN_6.near) && !g.isAirborne()) return planText('m6', 'errand');
    const base = super.prompt();
    const p = g.isPerched() ? g.perch : undefined;
    // A perch's own hint gives way to the plan, and so does "… nearby — get closer": the plan says how (under it a
    // literal player on the Colonel's balustrade pressed {interact} at the air and flew off).
    const idle = !base || (!!p?.hint && base === `${p.name} — ${p.hint}`);
    const nearby = / nearby — /.test(base);
    if (!idle && !nearby) return base;
    if (this.warrantHow === 'asked' && this.warrantAt < 0 && !this.beak && !g.isAirborne() && dist2d(g.pos, this.warrant.pos) < 8) return planText('m6', 'walkPin');
    if (plan) return planText('m6', plan);
    if (!idle) return base;
    if (this.upwindShown()) return planText('m6', this.upwindKey());
    // Set down on the way and left behind: back to it.
    if (this.warrantAt >= 0 && this.givenAt < 0 && !this.beak && this.warrant.isGrabbable() && g.isAirborne()) return planText('m6', 'backToIt');
    return base;
  }

  /** (W-1) On the queue's rail before Borovsky, within his reach: where the warrant is handed over from. */
  onQueueRail(): boolean {
    const g = this.gull;
    const b = this.borovsky.pos;
    return !g.isAirborne() && dist2d(g.pos, b) < HAND.reach + 1 && Math.abs(g.pos.h - (b.h + 1.0)) < 0.5 && g.pos.n > b.n + 0.6;
  }

  /**
   * (W-1) With the warrant in the beak and not yet in his hand, the one thing to do next, as a key of the file's
   * toasts: up the wind low; down at the marker; from the pontoon's boards, the hop up to the rail.
   */
  handKey(): 'upwind' | 'upwindMore' | 'toBorovsky' | 'hopRail' {
    const g = this.gull;
    if (g.isAirborne()) return this.upwindShown() ? this.upwindKey() : 'toBorovsky';
    return dist2d(g.pos, this.borovsky.pos) < RAIL_HOP_M ? 'hopRail' : 'toBorovsky';
  }

  /** (W-1) The Adjutant has gone next door for the warrant and has not yet pinned it to her window. */
  onErrand(): boolean {
    return this.voronovaErrand >= 0 && this.warrantAt < 0 && this.warrantHow !== 'asked' && !this.voronovaGone;
  }

  /** Where she pins it (placePinned), a gull's height over the terrace. */
  private pinMark(): V3 {
    const L = PAV_PLAN;
    const p = PAV.at(L.body.a1 + 0.35, (L.window2.c0 + L.window2.c1) / 2 + 0.95);
    return v3(p.e, p.n, PAV_FLOOR + 0.9);
  }

  /** (W-1) Where the marker stands for the hand-over: the way out of his office; Borovsky; the warrant, set down on the way. */
  private givenMark(): V3 {
    const b = this.borovsky.pos;
    const w = this.warrant;
    if (this.beak !== w && this.givenAt < 0 && w.isGrabbable()) return v3(w.pos.e, w.pos.n, w.pos.h + 0.3);
    return this.inOffice() ? this.pavMark(PLAN_6.out) : v3(b.e, b.n, b.h + 1.9);
  }

  /** (play10, B-19) How long the 'upwind' line has been on (s), and which of its two it is now. */
  private galeT = 0;
  private upwindKey(): 'upwind' | 'upwindMore' {
    return this.galeT > GALE_MORE_S ? 'upwindMore' : 'upwind';
  }

  /** The 'upwind' line was on at the last step, and how far from the marker it now asks the gull to be (UPWIND.near, off). */
  private upwindOn = false;
  private upwindOff(): number {
    return this.upwindOn ? UPWIND.near : UPWIND.off;
  }

  /**
   * (W-1) The 'upwind' line is on: the marker up the wind now or UPWIND.hold s ago, for a flying gull UPWIND.off from
   * it, or UPWIND.near once the line is on.
   */
  upwindShown(): boolean {
    const g = this.gull;
    if (g.mode !== Mode.Air) return false;
    const t = this.currentTarget();
    return !!t && dist2d(g.pos, t) > this.upwindOff() && this.elapsed - this.upwindAt < UPWIND.hold;
  }

  /**
   * (W-1) The marker is up the wind in the gale (UPWIND): a flying gull more than UPWIND.off from it, with UPWIND.head
   * m/s or more of the air where it is coming from where the marker lies.
   */
  upwindNow(): boolean {
    const g = this.gull;
    if (g.mode !== Mode.Air) return false;
    const t = this.currentTarget();
    if (!t) return false;
    const de = t.e - g.pos.e;
    const dn = t.n - g.pos.n;
    const flat = Math.hypot(de, dn);
    return flat > this.upwindOff() && -(g.wind.e * de + g.wind.n * dn) / flat >= UPWIND.head;
  }

  /**
   * (W-1) No eye will be on the Colonel's tray for as long as it takes to go in, pull twice and come out: his doze
   * has PLAN_6.doze s to run (or he has gone to the station), and the orderly is at the College door for
   * PLAN_6.orderly s yet (or gone back for another pot).
   */
  officeClear(): boolean {
    const o = this.orderly;
    const orderlyAway = (o.state === GuardState.Routine && o.routineStep === 0 && o.atStep && o.stepTimeLeft >= PLAN_6.orderly) || o.distractionKind() === 'tea';
    if (!orderlyAway) return false;
    return this.grushkovGone || (this.asleep && this.grushkov.stepTimeLeft >= PLAN_6.doze);
  }

  /**
   * (W-1) The plan for the warrant in the Colonel's tray, as a key of the file's toasts, or undefined when there is
   * none to say (far from the wing, something else in the beak, the warrant taken or pinned to the Adjutant's window).
   * "Go" is never shown while an eye will be on the tray before the gull is out (officeClear); a gull already in his
   * office is not told to wait there: it carries on while he sleeps, and is sent out when he wakes.
   */
  planKey(): Plan6 | undefined {
    if (!this.running) return undefined;
    const inside = this.inOffice();
    if (this.beak === this.warrant) return inside ? 'planOut' : undefined;
    if (this.beak || this.warrantAt >= 0 || this.warrant.state !== ItemState.Placed || this.warrantHow === 'asked' || !this.nearOffice(PLAN_6.near)) return undefined;
    if (this.gull.isAirborne()) {
      if (!this.wayOver || inside || this.upwindShown()) return undefined;
      // (The step down off the balustrade is half a second of air: the plan stays "go" through it.)
      return this.steppingIn(this.gull.pos) ? (this.grushkovGone ? 'planEmpty' : 'planGo') : 'planAir';
    }
    const quiet = this.grushkovGone || this.asleep;
    if (inside) return quiet ? (this.grushkovGone ? 'planEmpty' : 'planGo') : 'planAwake';
    // (lead, B-28) On its feet over his window (the wing's own roof, a College roof behind it): {forward} leads nowhere
    // from up there, and a player told "in at his window with {forward}" walked the leads until he woke. Off, and down.
    if (this.gull.pos.h > PAV_PLAN.rail.top + PLAN_6.over) return 'planOver';
    if (this.officeClear()) return this.grushkovGone ? 'planEmpty' : 'planGo';
    return this.asleep ? 'planLate' : 'planWait';
  }

  /** A point of the wing's plan at the first floor, a gull's height over it (the marker's). */
  private pavMark(p: { a: number; c: number }): V3 {
    const q = PAV.at(p.a, p.c);
    return v3(q.e, q.n, PAV_FLOOR + 0.4);
  }

  /**
   * (W-1) Where the marker stands for the warrant in the tray once the gull is up at the College: on his window (the
   * way in) for a gull outside; on the warrant for one at the window with the plan at "go", or in the office while
   * he sleeps; on the terrace (the way out) for one in the office when he wakes. Pinned to the Adjutant's window, or
   * anywhere else, the marker is the warrant's own.
   */
  private warrantMark(): V3 {
    if (this.warrantHow === 'asked' || this.warrantAt >= 0) return this.warrant.pos;
    if (this.inOffice()) return this.grushkovGone || this.asleep ? this.warrant.pos : this.pavMark(PLAN_6.out);
    const sill = this.pavMark(PLAN_6.sill);
    return dist2d(this.gull.pos, sill) < PLAN_6.at && this.officeClear() ? this.warrant.pos : sill;
  }

  /**
   * (W-1) {land} looking at the marker on the Colonel's window comes down on the balustrade before it, not on his desk
   * beside the tray, where the base rule would stand a gull to take a thing.
   */
  override snatchPlace(from: V3): { mark: V3; place: Perch | undefined } | undefined {
    if (!this.beak && this.warrantAt < 0 && this.warrant.state === ItemState.Placed && this.warrantHow !== 'asked') {
      if (this.wayTo || this.inOffice()) return undefined;
      // On the balustrade before his window (the terrace's corner, the perch 'window', is hidden by the balustrade from
      // a gull coming down to it). Out of the window a gull is weather to him. Stepping down off it with the plan at
      // "go", on the terrace at his window: the look at the marker took a gull in the step's half second of air
      // straight back up to the balustrade, twelve times a doze.
      const mark = this.pavMark(PLAN_6.sill);
      if (this.steppingIn(from)) {
        const s = PAV.at(PLAN_6.sill.a, PLAN_6.sill.c);
        return { mark, place: { id: 'drop:sill', name: 'The Colonel’s window', hint: '', pos: v3(s.e, s.n, PAV_FLOOR) } };
      }
      const q = PAV.at(PLAN_6.rail.a, PLAN_6.rail.c);
      return { mark, place: { id: 'drop:rail', name: 'The Colonel’s balustrade', hint: '', pos: v3(q.e, q.n, PAV_PLAN.rail.top) } };
    }
    return super.snatchPlace(from);
  }

  /**
   * (W-1) Told to come down at the marker, a gull comes down there. The base rule takes the nearest perch in the look
   * while the marker's own place is still out of the assist's reach: a gull coming up to the Colonel's window was put
   * on the Adjutant's rail, which is on the way. Looking at the marker at least as much as at that perch, within
   * MARK_LANDS m of it, the gull is put on the marker's place, or nowhere yet. With the warrant in the beak the place
   * is the rail before Borovsky.
   */
  override findPerch(from: V3, look: V3, maxDist: number, maxAngleDeg: number): Perch | undefined {
    const best = super.findPerch(from, look, maxDist, maxAngleDeg);
    if (maxDist < MARK_LANDS.assist) return best;
    const carrying = this.beak === this.warrant && this.givenAt < 0 && !this.inOffice();
    const b = this.borovsky.pos;
    const want = carrying ? { mark: v3(b.e, b.n, b.h + 1.9), place: this.perchOf('pontoon') } : this.planAt() ? this.snatchPlace(from) : undefined;
    const p = want?.place;
    if (!want || !p || best?.id === p.id || dist(from, want.mark) > MARK_LANDS.within) return best;
    const angleTo = (q: V3): number => {
      const d = Math.max(dist(from, q), 1e-6);
      return (Math.acos(Math.max(-1, Math.min(1, ((q.e - from.e) * look.e + (q.n - from.n) * look.n + (q.h - from.h) * look.h) / d))) * 180) / PI;
    };
    const ang = angleTo(want.mark);
    if (ang > maxAngleDeg || (best && angleTo(best.pos) + 5 < ang)) return best;
    const eye = v3(from.e, from.n, from.h + 0.4);
    return dist(from, p.pos) < maxDist && this.world.lineOfSight(eye, v3(p.pos.e, p.pos.n, p.pos.h + 0.35)) ? p : undefined;
  }

  /** (W-1) Off the balustrade and over the terrace by his window, with the plan at "go": the step down to walk in. */
  private steppingIn(from: V3): boolean {
    return this.officeClear() && dist2d(from, this.pavMark(PLAN_6.sill)) < PLAN_6.step && from.h < PAV_PLAN.rail.top + 1.2;
  }

  /** (W-1) The plan at the Colonel's window has a place to come down at (snatchPlace's balustrade). */
  private planAt(): boolean {
    return !this.beak && this.warrantAt < 0 && this.warrant.state === ItemState.Placed && this.warrantHow !== 'asked' && !this.wayTo && !this.inOffice();
  }

  /** {signal}: the Wing at the nest; Mrs Wimbush to the moon side; the Adjutant at her window. */
  protected override onSignal(): boolean {
    const g = this.gull;
    // At the Adjutant's window.
    if (this.warrantAt < 0 && this.voronovaErrand < 0 && dist(g.pos, this.perchOf('voronova').pos) < 3.5 && !this.voronovaGone) {
      this.callVoronova();
      return true;
    }
    // (latefiles) At a gap: over, on the gull's word.
    if (this.atGap && dist2d(g.pos, this.wimbush.pos) < GAPS.call) {
      this.sendOver();
      return true;
    }
    // Beside Mrs Wimbush on her way: the moon side.
    if (!this.moonSide && this.wimbushState !== 'waiting' && this.wimbushState !== 'arrived' && dist(g.pos, this.wimbush.pos) < 30) {
      this.moonSide = true;
      this.toast('Mrs Wimbush takes the moon side: low, under the trees, as far as the gaps.', 'good');
      this.say(tagOf('wimbush'), 'The moon side. Very well, dear. Mind, it’s further than it looks.', 5);
      return true;
    }
    // At the nest: the Wing.
    if (dist2d(g.pos, this.perchOf('nest').pos) < 25 && this.wing.every((w) => w.state === AllyState.Roost)) {
      for (const w of this.wing) w.scramble();
      this.wingSignalled = true;
      this.toast('The Wing follows. Lead them over S-197’s bridge and the light goes up to them.', 'good');
      this.say(tagOf('gristle'), 'Lead. We follow.', 4);
      return true;
    }
    return false;
  }

  /** (latefiles) She has the key and is on her way with it, or lying low from the light. */
  escorting(): boolean {
    return this.wimbushState === 'going' || this.wimbushState === 'held' || this.wimbushState === 'hiding';
  }

  /**
   * (latefiles) She is over the last gap and has no more need of the gull: it goes on ahead of her to the castle. Left
   * to follow her in, a stranger was blown past it, and met the chain in the air with its back to it, clawing up the wind.
   */
  goAhead(): boolean {
    return this.wimbushState === 'going' && this.moonSide && !this.atGap && !WIMBUSH_STOPS[this.wimbushStop + 2];
  }

  /** (latefiles) She stands at a gap in the trees, waiting for the gull's word (GAPS); how many it has sent her over clean. */
  private atGap = false;
  private gapQuick = false;
  sentOver = 0;

  /** (latefiles) The light has been over the gap since she stopped at it, or none is coming (tickGap); since when she could go. */
  private gapPassed = false;
  private gapOpenAt = -1;

  /** (latefiles) Sent now, she is over before the light comes back (GAPS.clear). */
  gapClear(): boolean {
    return this.light.clearFor(this.wimbush.pos, GAPS.clear) >= GAPS.clear;
  }

  /** (latefiles) The light has gone by and will not be back for a crossing: what "go" on the screen means. */
  gapOpen(): boolean {
    return this.atGap && this.gapPassed && this.gapClear();
  }

  /** (latefiles) She stops at a gap, and asks. */
  private stopAtGap(): void {
    this.atGap = true;
    this.gapPassed = false;
    this.gapOpenAt = -1;
    this.gapStopAt = this.elapsed;
    this.beatOnce('m6.gap');
  }
  private gapStopAt = 0;

  /**
   * (latefiles) The light on the ground at the gap she waits at, for the view: how far from the lamp it falls (m), how
   * high over the lamp, and how bright by how near the gap the beam points (0 to 1). The drawn beam ends 260 m out, and
   * the player was asked to wait for a light the screen did not show.
   */
  gapWash(): { d: number; up: number; a: number } | undefined {
    const L = this.light;
    if (!this.atGap || !L.on) return undefined;
    const w = this.wimbush.pos;
    const at = Math.atan2(w.e - L.pos.e, w.n - L.pos.n);
    const off = Math.abs(Math.atan2(Math.sin(at - L.yaw), Math.cos(at - L.yaw))) * (180 / PI) - L.widthDeg / 2;
    const a = Math.min(1, Math.max(0, 1 - off / GAPS.wash));
    return a > 0 ? { d: dist2d(w, L.pos), up: w.h + 1 - L.pos.h, a } : undefined;
  }

  /** (latefiles) At a gap: she watches the light go by; with no word from the gull she goes by herself, later. */
  private tickGap(): void {
    if (!this.atGap) return;
    const t = this.elapsed;
    const next = this.light.clearFor(this.wimbush.pos, GAPS.none);
    if (next < 0.2 || next >= GAPS.none) this.gapPassed = true;
    if (this.gapOpenAt < 0 && this.gapOpen()) this.gapOpenAt = t;
    const late = (this.gapOpenAt >= 0 && t - this.gapOpenAt > GAPS.wait) || t - this.gapStopAt > GAPS.most;
    if (late && next >= GAPS.gone) {
      this.atGap = false;
      this.gapQuick = true;
    }
  }

  /** (latefiles) The gull's word at a gap: over in the dark, or into the light and back on the rock. */
  private sendOver(): void {
    const w = this.wimbush;
    this.atGap = false;
    if (this.gapClear()) {
      const n = this.sentOver++;
      this.gapQuick = true;
      this.toast('Over the gap, in the dark.', 'good');
      if (n < GAP_LINES) this.sayLine('m6.over', n);
      return;
    }
    this.heldCount++;
    this.wimbushState = 'hiding';
    this.wimbushUntil = this.elapsed + GAPS.duck;
    this.wimbushFrom = { ...w.pos };
    this.beatOnce('m6.too_soon');
    this.toast('Into the light. Mrs Wimbush is back on the rock, and losing time.', 'bad');
  }

  /** (latefiles) The way down the river beside her, said: one thing to do at a time, by where she is and what she waits for. */
  private escortKey(): string {
    const g = this.gull;
    const off = dist2d(g.pos, this.wimbush.pos);
    if (this.wimbushState !== 'going') return this.moonSide ? 'gapLow' : 'escortLow';
    if (this.atGap) return off > GAPS.call ? 'gapFar' : this.gapOpen() ? 'gapGo' : 'gapWait';
    if (!this.moonSide) return 'escortOpen';
    if (this.goAhead()) return g.isAirborne() || dist2d(g.pos, M6.castle) > 40 ? 'toChain' : 'waitChain';
    return this.wimbushStop >= GAPS.from ? 'gapOver' : 'escort';
  }

  /** (latefiles) The view beside her is held (OFFICE_VIEW; kept in tick), and the way the player looked when it was taken. */
  private officeView: { yaw: number; pitch: number } | undefined;
  private officeLeft = false;

  override closeView(): CloseView | undefined {
    if (!this.officeView) return undefined;
    const p = this.perchOf('office').pos;
    const { eye, at } = OFFICE_VIEW;
    return { eye: { e: p.e + eye.e, n: p.n + eye.n, h: p.h + eye.h }, at: { e: p.e + at.e, n: p.n + at.n, h: p.h + at.h } };
  }

  private keepOfficeView(): void {
    const g = this.gull;
    if (!this.clockRunsOn || dist2d(g.pos, this.perchOf('office').pos) > 2.5) {
      this.officeView = undefined;
      if (g.isAirborne()) this.officeLeft = false;
      return;
    }
    if (this.officeLeft) return;
    this.officeView ??= { yaw: g.yaw, pitch: g.pitch };
    const turned = Math.hypot(Math.atan2(Math.sin(g.yaw - this.officeView.yaw), Math.cos(g.yaw - this.officeView.yaw)), g.pitch - this.officeView.pitch);
    if (turned > OFFICE_VIEW.turn) {
      this.officeView = undefined;
      this.officeLeft = true;
    }
  }

  /** The Adjutant goes next door, takes the warrant from the tray and pins it to her own window frame. */
  private callVoronova(): void {
    this.voronovaErrand = this.elapsed;
    const v = this.voronova;
    const L = PAV_PLAN;
    const tray = PAV.at(L.tray.a - 0.6, L.tray.c - 0.4);
    const door = PAV.at((L.door.a0 + L.door.a1) / 2, 0);
    const pin = PAV.at(L.desk.a1 + 0.6, (L.window2.c0 + L.window2.c1) / 2 + 0.5);
    v.distractions['warrant'] = [
      { anim: 'look_around', wait: 1.4, say: '…' },
      { e: door.e, n: door.n, speed: 1.3 },
      { e: tray.e, n: tray.n, speed: 1.3 },
      { anim: 'read', wait: 2.5, busy: true, then: () => this.pinWarrant() },
      { e: door.e, n: door.n, speed: 1.3 },
      { e: pin.e, n: pin.n, speed: 1.3 },
      { yaw: PAV.heading(1, 0), anim: 'read', wait: 2.5, busy: true, then: () => this.placePinned() },
      { e: PAV.at(-2.5, -5.2).e, n: PAV.at(-2.5, -5.2).n, speed: 1.2 },
    ];
    v.startDistraction('warrant');
    this.beatOnce('m6.voronova_window');
  }

  private pinWarrant(): void {
    const w = this.warrant;
    if (w.state !== ItemState.Placed) return;
    w.covered = false;
    w.state = ItemState.Taken;
  }

  private placePinned(): void {
    const w = this.warrant;
    if (w.state !== ItemState.Taken) return;
    const L = PAV_PLAN;
    const p = PAV.at(L.body.a1 + 0.35, (L.window2.c0 + L.window2.c1) / 2 + 0.95);
    w.pos = v3(p.e, p.n, PAV_FLOOR + 0.9);
    w.home.pos = { ...w.pos };
    w.state = ItemState.Placed;
    w.covered = false;
    this.warrantHow = 'asked';
  }

  /** Into his hand. */
  private give(): void {
    const w = this.warrant;
    this.beak = undefined;
    w.state = ItemState.Taken;
    this.givenAt = this.elapsed;
    this.completeObjective('given');
    this.beatOnce('m6.given');
    if (this.lostTo) this.after(2.5, () => this.beatOnce('m6.compromised'));
    this.nextSteps();
    const b = this.borovsky;
    b.carrying = undefined;
    // Through the gate (stamped), down the bridge, across the pontoon and aboard. (landmarks4, D85: the 1967 stage is
    // further than today's arm was, so he steps out.)
    const [je, jn] = STATION_PIER.at(0, STATION_PIER.pontoon.width / 2 - 0.7);
    const j = { e: je, n: jn };
    b.groundOverride = (e, n) => this.stageGround(e, n);
    b.distractions['board'] = [
      { anim: 'outrage', wait: 2.2 },
      { e: M6.gate.e + 1.2, n: STATION_PIER.lineN, speed: 1.4 },
      { yaw: PI / 2, anim: 'read', wait: 2.4, busy: true },
      { e: j.e, n: j.n, speed: 2.0, then: () => this.boardBorovsky() },
      { anim: 'idle', wait: 9999, busy: true },
    ];
    b.startDistraction('board');
    b.offDuty = true;
    this.dunayev.distractions['stamp'] = [{ yaw: PI / 2, anim: 'read', wait: 4, busy: true }];
    this.dunayev.startDistraction('stamp');
  }

  /** What to do next, once the warrant is home: Mrs Wimbush at the Harbour Office, and the castle. */
  private nextSteps(): void {
    if (this.objectiveState('key') === 'hidden') this.setObjective('key', 'active');
    if (this.objectiveState('chain') === 'hidden') this.setObjective('chain', 'active');
    if (this.wimbushState === 'waiting') this.after(9, () => this.toast('Mrs Wimbush waits on the Harbour Office roof with the key, for Mother’s broadcast at 22.30.', 'info'));
  }

  /**
   * (landmarks4) Where a man walks from the jetty to the pontoon: the jetty's deck, the bridge sloping from it to the
   * floating boards, and the boards at the water's height (the pontoon floats, so the bake holds none of it).
   */
  private stageGround(e: number, _n: number): number {
    const deck = this.world.waterLevel + STATION_DECK_OVER_WATER;
    const shore = STATION_PIER.bridge.shore[0];
    const far = STATION_PIER.bridge.pontoon[0];
    if (e <= shore) return STATION_PIER.jettyDeck;
    if (e >= far) return deck;
    return STATION_PIER.jettyDeck + ((e - shore) / (far - shore)) * (deck - STATION_PIER.jettyDeck);
  }

  /**
   * (farewell, W-4, D171) The file's moment: the last ferry just clear of the pontoon, and at her stern, looking back at
   * the town, an old lady with a suitcase. As it will be at 22.45 (`tickQueue`, `boardBorovsky` stand them so).
   */
  override moment(): Moment {
    const wl = this.world.waterLevel;
    const p = FERRY_TRACK.at(FERRY_BERTH_D + MOMENT_OFF_M);
    const fr = new Frame(p.e, p.n, p.yaw);
    const on = (x: number, c: number): V3 => {
      const q = fr.at(x, c);
      return v3(q.e, q.n, wl + FERRY.deck);
    };
    const at = on(STERN.x, STERN.c);
    const deckhand = on((FERRY.wheelhouse.x0 + FERRY.wheelhouse.x1) / 2, 0.2);
    return {
      at: v3(at.e, at.n, at.h + 0.95),
      // From off her starboard quarter (the town's side: how it sees her go), so that she stands dark against the white
      // saloon with Kingswear's lights beyond.
      from: p.yaw + PI - 0.6,
      frame: 3.7,
      dist: 11,
      up: 1.7,
      stage: [
        { who: { prop: 'launch' }, pos: v3(p.e, p.n, wl), yaw: p.yaw },
        { who: { person: 'mother' }, pos: at, yaw: p.yaw + PI + STERN.turn },
        { who: { person: 'skipper' }, pos: deckhand, yaw: p.yaw },
        { who: { person: 'borovsky' }, pos: on(-3.6, -0.9), yaw: p.yaw + PI / 2, anim: 'sit' },
        ...this.passengers.map((n, i): Staged => ({ who: { person: n.id }, pos: on(-6.2 + i * 1.2, i % 2 ? 0.9 : -0.9), yaw: p.yaw, anim: 'sit' })),
      ],
    };
  }
  override momentDue(): boolean {
    return this.momentKept() && !this.completed;
  }
  override momentKept(): boolean {
    return this.ferryGone && this.givenAt >= 0;
  }

  /** Borovsky steps aboard the ferry. */
  private boardBorovsky(): void {
    const b = this.borovsky;
    const p = this.onFerry(-3.6, -0.9, FERRY.deck);
    b.pos = p;
    b.bodyYaw = FERRY_TRACK.at(this.fs).yaw + PI / 2;
    b.groundOverride = () => this.world.waterLevel + FERRY.deck;
    b.setRoutine([{ e: p.e, n: p.n, yaw: b.bodyYaw, wait: 9999, anim: 'sit', label: 'aboard the last ferry, going home' }]);
    b.jumpToStep(0);
    this.ferryRiders.push(b);
    this.boatRidersRemove(b);
  }

  private boatRidersRemove(_r: Rider): void {
    /* (only the boat's crew ride the boat) */
  }

  /** The ring, left in the pot: the last objective. */
  private leaveRing(): void {
    this.ringAt = this.elapsed;
    this.completeObjective('ring');
    this.sfx('deliver', this.pot.pos, -2);
    this.beatOnce('m6.ring');
    this.events.push({ type: 'banner', text: 'RING RETURNED', tone: 'good', dur: 2.5 } as MissionEvent);
    // Mr Widger, a moment later: a chip, offered.
    this.after(CHIP_AFTER, () => {
      const c = this.chip;
      c.state = ItemState.Placed;
      c.pos = this.chipSpot();
      c.home.pos = { ...c.pos };
      this.setObjective('chip', 'active');
      this.beatOnce('m6.widger');
    });
    // (lastfiles, V-3) The ring is left beside the castle, at about the chain; the last ferry and the last train (the
    // Marshal's line) go inside the file's last words.
    this.finishAt = this.elapsed + AFTER_RING;
    this.trainAt = Math.min(T_TRAIN, Math.max(this.elapsed + TRAIN_AFTER_RING, T_FERRY + TRAIN_AFTER_FERRY));
  }

  /** Tests: where the chip is offered. */
  chipAt(): V3 {
    return this.chipSpot();
  }

  /** Where Mr Widger offers his chip: on the slip at his feet, on the water's side. */
  private chipSpot(): V3 {
    const e = M6.widger.e - 0.3;
    const n = M6.widger.n + 0.7;
    return v3(e, n, this.world.groundAt(e, n) + 0.02);
  }

  protected override onItemGrabbed(it: Item): void {
    if (it === this.warrant && this.warrantAt < 0) {
      this.warrantAt = this.elapsed;
      if (!this.warrantHow) this.warrantHow = this.grushkovGone ? 'away' : this.grushkov.state === GuardState.Distracted ? 'tea' : this.asleep ? 'doze' : 'other';
      this.completeObjective('warrant');
      this.setObjective('given', 'active');
      this.beatOnce('m6.got_warrant');
    } else if (it === this.chip) {
      this.chipTaken = true;
      this.completeObjective('chip');
      this.say(tagOf('clerk'), 'Go on. State chips. The state won’t miss one.', 4);
    }
  }

  protected override onFoodSecured(): void {
    this.setObjective('fasting', 'failed');
  }

  protected override onItemDelivered(_it: Item, _d: DropPoint): void {}

  protected override onTargetHit(t: PoopTarget): void {
    const id = (t.owner as { id?: string } | undefined)?.id;
    if (id === 'glass') {
      this.glassHits++;
      this.light.blind();
      this.beatOnce('m6.glass');
      this.toast('The searchlight is blind for fifteen seconds.', 'good');
    } else if ((id === 'teapot' || t.guard === this.orderly) && !this.teaHit) {
      // In the pot, or on the orderly's white jacket: either way the tea is spoilt and he goes back for another.
      this.teaHit = true;
      if (this.orderly.state !== GuardState.Alert && this.orderly.distractionKind() !== 'tea') this.orderly.startDistraction('tea');
      // The Colonel goes after the orderly to shout.
      if (this.grushkov.state !== GuardState.Alert && !this.grushkovGone) this.grushkov.startDistraction('shout');
    }
  }

  protected override onTagged(g: Guard): void {
    if (g === this.voronova) this.beatOnce('m6.tag_voronova');
  }

  protected override onItemUncovered(it: Item): void {
    if (it !== this.warrant) return;
    // The paperweight goes over: the Colonel stirs ("Hm? …Wind.") and his doze is shorter.
    const g = this.grushkov;
    if (this.asleep) g.say('Hm? …Wind.', 2);
    const pw = this.props.find((p) => p.id === 'paperweight');
    if (pw) pw.pos = v3(pw.pos.e + 0.25, pw.pos.n - 0.15, pw.pos.h);
  }

  /** The paperweight going over in the Colonel's office is heard by the Colonel alone (onItemUncovered), and he is asleep. */
  override emitNoise(at: V3, radius: number, kind: NoiseKind, source?: Guard): number {
    if (kind === 'clatter' && dist2d(at, PAV.at(0, 4)) < 8) return super.emitNoise(at, 0, kind, source);
    return super.emitNoise(at, radius, kind, source);
  }

  /**
   * (latefiles) Seen on the queue's rail, she is told to stay on it: Mother's "break the line of sight, over the rooftops"
   * was said over a prompt that says to wait there, and waiting there is right. And "Lost you" is not for a gull that has
   * just handed it over (it cut across "Delivered", which was then said twice).
   */
  override sayLine(id: string, n = 0, vars?: Record<string, string | number>, moot?: () => boolean): void {
    if (id === 'common.lost' && this.givenAt >= 0 && this.elapsed - this.givenAt < 20) return;
    super.sayLine(id === 'common.spotted' && this.beak === this.warrant && this.onQueueRail() ? 'm6.rail_seen' : id, n, vars, moot);
  }

  /** (ninth, Z-10) How long she has been settled beside Mrs Wimbush with nothing to do (s), and whether the clock runs on. */
  private settledFor = 0;
  clockRunsOn = false;

  /** The mission's clock itself goes forward: nothing on the river or the rails moves before the broadcast. */
  private runOn(dt: number): void {
    const g = this.gull;
    const idle = this.objectiveState('key') === 'active' && this.wimbushState === 'waiting' && !this.beak && !g.isAirborne() && dist2d(g.pos, this.wimbush.pos) < 12;
    this.settledFor = idle ? this.settledFor + dt : 0;
    const left = T_BROADCAST - RUN_ON.stop - this.elapsed;
    this.clockRunsOn = idle && left > 0 && this.settledFor > RUN_ON.after && (this.clockRunsOn || this.radioQuiet());
    if (!this.clockRunsOn) return;
    this.beatOnce('m6.run_on');
    this.elapsed += Math.min(left, dt * (RUN_ON.rate - 1));
  }

  // ------------------------------------------------------------------ each step

  protected override movePlatforms(dt: number): void {
    const t = this.running ? this.elapsed + dt : this.elapsed;
    // S-197: along the channel, turning with it.
    const s1 = this.boatS(t);
    if (s1 !== this.s) {
      const a = S197_TRACK.at(this.s);
      const b = S197_TRACK.at(s1);
      const yaw1 = S197_TRACK.heading(s1);
      const dyaw = Math.atan2(Math.sin(yaw1 - this.boatYaw), Math.cos(yaw1 - this.boatYaw));
      this.world.turnPlatform(this.boat, a, dyaw);
      this.world.movePlatform(this.boat, v3(b.e - a.e, b.n - a.n, 0), dt);
      for (const r of this.boatRiders) r.pos = this.world.carried(this.boat, r.pos);
      for (const r of this.boatRiders) if ('bodyYaw' in r) (r as unknown as Guard).bodyYaw += dyaw;
      for (const n of [this.chaikin, ...this.crew]) n.yaw += dyaw;
      if (this.sorokin.routine[0]) {
        this.sorokin.routine[0].e = this.sorokin.pos.e;
        this.sorokin.routine[0].n = this.sorokin.pos.n;
        this.sorokin.routine[0].yaw = yaw1;
      }
      this.s = s1;
      this.boatYaw = yaw1;
    }
    this.boatProp.pos = v3(S197_TRACK.at(this.s).e, S197_TRACK.at(this.s).n, this.world.waterLevel);
    this.boatProp.yaw = this.boatYaw;
    // The ferry: across to Kingswear at 22.45.
    const f1 = ferryAt(t);
    if (f1 !== this.fs) {
      const a = FERRY_TRACK.at(this.fs);
      const b = FERRY_TRACK.at(f1);
      const d = v3(b.e - a.e, b.n - a.n, 0);
      this.world.movePlatform(this.ferry, d, dt);
      for (const r of this.ferryRiders) r.pos = v3(r.pos.e + d.e, r.pos.n + d.n, r.pos.h);
      if (this.ferryRiders.includes(this.borovsky) && this.borovsky.routine[0]) {
        this.borovsky.routine[0].e = this.borovsky.pos.e;
        this.borovsky.routine[0].n = this.borovsky.pos.n;
      }
      const ride = (g: AllyGull) => {
        g.pos = v3(g.pos.e + d.e, g.pos.n + d.n, g.pos.h);
        g.roost.e += d.e;
        g.roost.n += d.n;
      };
      ride(this.padre);
      this.fs = f1;
    }
    const fp = FERRY_TRACK.at(this.fs);
    this.ferryProp.pos = v3(fp.e, fp.n, this.world.waterLevel);
  }

  /** Where S-197 is along her track at `t`, the boom decided as she comes in to it. */
  private boatS(t: number): number {
    const free = s197At(t, false);
    if (!this.boomDecided && free >= S197_STOP_S - S197_EASE) {
      this.boomDecided = true;
      if (this.keyAt >= 0) this.boomUp = true;
      else this.lost('key');
    }
    return this.boomUp ? s197At(t, true) : free;
  }

  protected override tick(dt: number): void {
    this.runOn(dt);
    this.keepOfficeView();
    const t = this.elapsed;
    const g = this.gull;
    this.windSteps();
    this.tickWay();
    if (this.upwindNow()) this.upwindAt = this.elapsed;
    this.upwindOn = this.upwindShown();
    this.galeT = this.upwindOn ? this.galeT + dt : 0;
    this.tickCollege(dt);
    this.tickQueue();
    this.tickWing(dt);
    this.tickLight(dt);
    this.tickWimbush(dt);
    this.tickMouth(dt);
    this.tickFerry();
    this.tickTrain(dt);
    for (const n of this.npcs) n.phase += dt;
    // Beats from where the gull is.
    if (t > 3) this.beatOnce('m6.start');
    if (t > 3.2) this.beatOnce('m6.dark'); // (U-11) after the welcome (its second line goes at 3.05), in turn: why the alert stands at searching
    if (this.beak === this.warrant && dist2d(g.pos, M6.pontoon) < 40) this.beatOnce('m6.queue');
    if (dist2d(g.pos, M6.castle) < 100 && this.wimbushState !== 'waiting') this.beatOnce('m6.nelson');
    if (this.beak === this.warrant && dist(g.pos, this.utkin.pos) < 25) this.beatOnce('m6.utkin');
    // Mother's last broadcast, at 22.30 whatever has been done: the third bearing, and her resignation.
    // (V-5) The broadcast is the plot: at 22.30 it waits for the gull to be down and the radio quiet (or the file's end).
    if (t >= T_BROADCAST && !this.broadcastDue) {
      this.broadcastDue = true;
      this.sayTurn(() => {
        // (review 6 W-9) Lost at the ferry with the broadcast still waiting for the gull to come down: the file's
        // middle is not said over its loss, in the second after "That is that".
        if (this.lostTo === 'ferry') return;
        this.beatOnce('m6.broadcast');
        if (this.turnsFlushing) {
          this.beatOnce('m6.golubev');
          this.beatOnce('m6.resign');
          return;
        }
        this.turnRead = this.elapsed + 13 + BROADCAST_READ; // (farewell) the 22.45 print waits for the whole of it
        this.after(7, () => this.beatOnce('m6.golubev'));
        this.after(13, () => this.beatOnce('m6.resign'));
      });
    }
    // The Padre's blessing: perched on the ferry's rail while Borovsky is aboard, before she goes.
    if (!this.blessed && g.perch?.id === 'ferry:rail' && g.mode === Mode.Ground && this.ferryRiders.includes(this.borovsky) && t < T_FERRY) {
      this.blessed = true;
      this.completeObjective('blessing');
      this.beatOnce('m6.padre');
    }
    if (this.objectiveState('blessing') === 'active' && t >= T_FERRY) this.setObjective('blessing', 'failed');
    if (this.objectiveState('chip') === 'active' && this.chipTaken) this.completeObjective('chip');
    // The end: a while after the ring.
    if (this.finishAt > 0 && t >= this.finishAt && !this.completed) {
      if (this.objectiveState('fasting') === 'active') this.completeObjective('fasting');
      if (this.objectiveState('chip') === 'active') this.setObjective('chip', 'failed');
      this.completeMission(1.5);
    }
    this.updateDeadline();
  }

  /**
   * (W-1) The way up to the College (M6_WAY): which mark the marker stands on now. The way is the line from the nest
   * through the marks to the Commandant's wing; the marker stands on the end of the piece the gull is nearest (the
   * next, within WAY.reach of that end), so a gull that cuts a corner is shown the mark ahead of it, and it goes back
   * a mark only for a gull blown WAY.back off the piece it was on. On the last piece the marker is the warrant's own,
   * and the way is over within WAY.there of the wing; a gull blown WAY.again from it with the warrant still in the
   * tray is on the way again.
   */
  private tickWay(): void {
    this.wayTo = undefined;
    if (this.warrantAt >= 0 || this.warrant.state !== ItemState.Placed) {
      this.wayOver = true;
      return;
    }
    const g = this.gull.pos;
    const wing = PAV.at(1, 0);
    const off = dist2d(g, wing);
    if (off < WAY.there) this.wayOver = true;
    else if (off > WAY.again) this.wayOver = false;
    if (this.wayOver) return;
    const nest = this.perchOf('nest').pos;
    /** How far the gull is from piece `i` of the way: from the mark before it (the nest) to mark `i` (the wing). */
    const offPiece = (i: number): number => {
      const a = i ? M6_WAY[i - 1]! : nest;
      const b = M6_WAY[i] ?? wing;
      const ue = b.e - a.e;
      const un = b.n - a.n;
      const k = Math.max(0, Math.min(1, ((g.e - a.e) * ue + (g.n - a.n) * un) / (ue * ue + un * un)));
      return Math.hypot(a.e + ue * k - g.e, a.n + un * k - g.n);
    };
    let best = Infinity;
    let at = 0;
    for (let i = 0; i <= M6_WAY.length; i++) {
      const d = offPiece(i);
      if (d < best) {
        best = d;
        at = i;
      }
    }
    while (at < M6_WAY.length && Math.hypot(M6_WAY[at]!.e - g.e, M6_WAY[at]!.n - g.n) < WAY.reach) at++;
    if (at >= this.wayAt || offPiece(this.wayAt) > WAY.back) this.wayAt = at;
    // (latefiles) A minute and a half of gale under the gale's two lines: a word at the park, and one under the hill.
    if (this.wayAt >= 2) this.beatOnce('m6.park');
    if (this.wayAt >= 4) this.beatOnce('m6.hill');
    const p = M6_WAY[this.wayAt];
    if (p) this.wayTo = v3(p.e, p.n, this.world.footAt(p.e, p.n) + 1);
  }

  /** (W-1) The gull is on its way up to the College: the marker stands on the way's marks, the last piece included. */
  onTheWay(): boolean {
    return !this.wayOver;
  }

  /** (W-1) The way's mark the marker stands on (none on the last piece: the marker is the warrant's own). */
  wayMark(): V3 | undefined {
    return this.wayTo;
  }

  /** The wind rises through the file, and eases after the boom. */
  private windSteps(): void {
    const s = WIND_STEPS[this.windNext];
    if (!s || this.elapsed < s.at) return;
    this.windNext++;
    this.world.shiftWind({ speed: s.kn * KNOT }, s.over);
    this.toast(s.say, 'info');
  }

  /** The College: the Colonel's doze, the orderly's tea, the Adjutant, and who leaves for where. */
  private tickCollege(dt: number): void {
    const t = this.elapsed;
    const gk = this.grushkov;
    // Asleep: on his doze step, not distracted.
    const was = this.asleep;
    this.asleep = !this.grushkovGone && gk.state === GuardState.Routine && gk.routineStep === 1 && gk.atStep;
    // When his head drops, and the gull is about the College with the warrant still in the tray: say so.
    if (this.asleep && !was && this.warrantAt < 0 && this.warrant.state === ItemState.Placed && this.nearOffice(40) && !this.warrantHow) this.toast('The Colonel’s head drops. Now.', 'good');
    if (!this.asleep && was && this.warrantAt < 0 && this.nearOffice(40) && !this.warrantHow) this.toast('He wakes.', 'warn');
    gk.offDuty = this.asleep || this.grushkovGone;
    if (this.asleep) gk.headPitch = -0.55;
    this.pavilionProp.data!['doze'] = this.asleep ? 1 : 0;
    void dt;
    // The paperweight's prop follows the cover.
    const pw = this.props.find((p) => p.id === 'paperweight');
    if (pw) pw.visible = this.warrant.state === ItemState.Placed || pw.pos.e !== this.warrant.home.pos.e;
    // At 22.35 the Colonel goes down to see the Marshal off; at 22.38 the Adjutant goes down to the pontoon.
    if (!this.grushkovGone && t >= tOf('22.35') && gk.state !== GuardState.Alert) {
      this.grushkovGone = true;
      gk.offDuty = true;
      const st = { e: 64, n: 88 };
      gk.groundOverride = undefined;
      gk.setRoutine([{ ...st, yaw: STATION_LINE.at(TRAIN_STOP).yaw - PI / 2, wait: 9999, anim: 'idle', label: 'on the platform, seeing the Marshal off' }]);
      gk.jumpToStep(0);
      gk.pos = v3(st.e, st.n, this.world.groundAt(st.e, st.n));
      gk.area = { eMin: 40, eMax: 90, nMin: 60, nMax: 120 };
    }
    if (!this.voronovaGone && t >= tOf('22.38') && this.voronova.state !== GuardState.Distracted) {
      this.voronovaGone = true;
      const v = this.voronova;
      // (landmarks4) On the pontoon's boards, which float: their height is the water's.
      const [ae, an] = STATION_PIER.at(-3, 1.5);
      const at = { e: ae, n: an };
      const deck = () => this.world.waterLevel + STATION_DECK_OVER_WATER;
      v.groundOverride = deck;
      v.setRoutine([{ ...at, yaw: PI / 2, wait: 9999, anim: 'read', label: 'on the pontoon, with her file' }]);
      v.jumpToStep(0);
      v.pos = v3(at.e, at.n, deck());
      v.area = { eMin: at.e - 5, eMax: at.e + 5, nMin: at.n - 5, nMax: at.n + 5 };
    }
    // The warrant on the Adjutant's window frame is an item placed by her (placePinned); nothing else to do.
  }

  /** The queue: Dunayev sees nothing while he reads a ticket; the passengers board for the 22.45. */
  private tickQueue(): void {
    const t = this.elapsed;
    const d = this.dunayev;
    d.offDuty = d.state === GuardState.Routine && d.routineStep === 1 && d.atStep;
    // (V-11) His head goes down to a ticket: Borovsky gives up on the gate and turns to the river.
    if (d.offDuty && !this.ticketWas && this.givenAt < 0 && this.borovsky.routineStep === 0) this.borovsky.cutStep(QUEUE.turn);
    this.ticketWas = d.offDuty;
    // Boarding: one at a time from BOARDING seconds before she goes; the old lady with the suitcase last.
    if (t >= T_FERRY - BOARDING) {
      const k = Math.floor((t - (T_FERRY - BOARDING)) / 5);
      while (this.boarded < Math.min(k + 1, this.passengers.length + 1)) {
        const who = this.boarded < this.passengers.length ? this.passengers[this.boarded]! : this.mother;
        const spot = this.boarded < this.passengers.length ? this.onFerry(-6.2 + this.boarded * 1.2, this.boarded % 2 ? 0.9 : -0.9, FERRY.deck) : this.onFerry(STERN.x, STERN.c, FERRY.deck);
        who.pos = spot;
        // (farewell) The passengers sit in the saloon (standing, their heads were through its roof); the old lady stays
        // out at the stern, looking back at the town.
        who.yaw = FERRY_TRACK.at(this.fs).yaw + (who === this.mother ? PI + STERN.turn : 0);
        if (who !== this.mother) who.anim = 'sit';
        this.ferryRiders.push(who);
        if (who === this.mother) this.say(tagOf('kulik'), 'Madam. Ticket. …Go on.', 3);
        this.boarded++;
      }
    }
  }

  /** The Wing: following the gull once signalled; over S-197's bridge they hold the light. */
  private tickWing(dt: number): void {
    const g = this.gull;
    if (this.wingMob > 0) {
      // Mobbing the bridge: wheeling round and over the lamp, wherever the boat goes.
      const lamp = this.lampPos();
      this.wing.forEach((w, i) => {
        const a = this.elapsed * 1.3 + (i * PI) / 2;
        const to = v3(lamp.e + Math.cos(a) * 7, lamp.n + Math.sin(a) * 7, lamp.h + 4 + Math.sin(a * 2) * 1.5);
        w.vel = v3((to.e - w.pos.e) * 3, (to.n - w.pos.n) * 3, (to.h - w.pos.h) * 3);
        w.pos = v3(w.pos.e + w.vel.e * dt, w.pos.n + w.vel.n * dt, w.pos.h + w.vel.h * dt);
        w.yaw = Math.atan2(w.vel.e, w.vel.n);
        w.flapping = true;
        w.flapPhase += dt * 3.6;
      });
      if (this.elapsed >= this.wingMob) {
        this.wingMob = -1;
        for (const w of this.wing) w.breakOff(this.lampPos());
      }
    } else for (const w of this.wing) w.update(dt, g, () => undefined);
    if (this.wingPass || this.s <= 0) return;
    const lamp = this.lampPos();
    const over = dist2d(g.pos, lamp) < 12 && g.pos.h > lamp.h + 1 && g.pos.h < lamp.h + 22 && g.isAirborne();
    if (!over) {
      this.overBridge = 0;
      return;
    }
    const following = this.wing.some((w) => w.state === AllyState.Follow);
    // Unsignalled, the Wing come anyway when Mrs Wimbush is in the light and the gull hangs over the bridge a while
    // (not a quick pass with a drop for the glass).
    const needed = this.wimbushState === 'held' || this.light.busyWith === 'wimbush';
    this.overBridge += dt;
    if (!following && !(needed && this.overBridge >= 3)) return;
    this.wingPass = true;
    if (!following) {
      this.unsignalled = true;
      for (const w of this.wing) {
        w.scramble();
        w.snapTo(g);
        w.pos = v3(w.pos.e, w.pos.n, w.pos.h + 14);
      }
      this.beatOnce('m6.gristle');
    }
    // The light goes up to them, and stays: and the gull is in it with them.
    const centre = () => {
      let e = 0;
      let n = 0;
      let h = 0;
      for (const w of this.wing) {
        e += w.pos.e;
        n += w.pos.n;
        h += w.pos.h;
      }
      return v3(e / this.wing.length, n / this.wing.length, h / this.wing.length);
    };
    this.light.hold(centre, WING_HOLD, 'the Wing');
    this.sayAloud('sorokin', pool('m6', 'sorokin').alarmed[2]!, 3);
    this.regarded('the Wing over the bridge', true);
    // They stay over the bridge, mobbing it, then go home.
    this.wingMob = this.elapsed + WING_HOLD;
  }

  /** The searchlight: lit once she slips; it finds the gull, Mrs Wimbush, the Wing. */
  private tickLight(dt: number): void {
    const L = this.light;
    L.pos = this.lampPos();
    L.heading = this.boatYaw;
    // Lit from just before she slips until she is out of the harbour; after the boom it stays on the boom.
    const lit = this.elapsed >= T_SLIP - 10 && this.s < S197_TRACK.length - 5;
    const g = this.gull;
    const targets: LightTarget[] = [];
    const gullIn = dist2d(g.pos, L.pos) <= L.seen;
    if (gullIn && this.chainAt < 0) targets.push({ id: 'gull', pos: g.pos });
    if (this.wimbushState === 'going' || this.wimbushState === 'held') targets.push({ id: 'wimbush', pos: this.wimbush.pos });
    const found = L.update(dt, lit, targets);
    void found;
    // The gull in the light (within its sight): seen.
    // (Among the Wing, while it holds on them, the gull is one gull of five.)
    if (gullIn && this.chainAt < 0 && L.busyWith !== 'the Wing' && L.lights(g.pos, L.seen)) this.regarded('in the searchlight');
    const bp = this.beamProp;
    bp.pos = { ...L.pos };
    bp.yaw = L.yaw;
    bp.visible = this.boatProp.visible !== false;
    bp.data = { moving: true, on: L.on, pitch: L.pitch, lo: L.wedge.lo, hi: L.wedge.hi, len: 700, half: (L.widthDeg / 2) * (PI / 180), wash: this.gapWash() };
    // The Sergeant turns with his lamp.
    this.sorokin.headYaw = Math.atan2(Math.sin(L.yaw - this.sorokin.bodyYaw), Math.cos(L.yaw - this.sorokin.bodyYaw));
    this.sorokin.headPitch = L.pitch;
  }

  /** Seen by the light (or by the Sergeant with the Wing about him): one incident, one rung. */
  private regarded(why: string, loud = false): void {
    const t = this.elapsed;
    if (t - this.lastLit < LIGHT_SPELL && !loud) return;
    this.lastLit = t;
    if (t - this.lastSpotted >= QUESTION_SPELL) {
      this.lastSpotted = t;
      this.stats.spotted++;
      if (this.beak?.isMission) {
        this.stats.carryingSeen = true;
        this.stats.cleanEscape = false;
      }
      // A sighting in the light is the Sergeant wondering: less than a rung (two in a minute make one).
      this.raiseAlert('spotted', HEAT.question);
    }
    this.sfx('spotted', this.gull.pos, -2);
    this.toast(`${M6_STORY.toasts!['lit']!}: ${why}. Get low.`, 'bad');
    if (!loud) this.sayAloud('sorokin', pool('m6', 'sorokin').alarmed[0]!, 3);
  }

  /** Mrs Wimbush and the key: off at the broadcast, stop by stop along the shore, held when the light finds her. */
  private tickWimbush(dt: number): void {
    const t = this.elapsed;
    const w = this.wimbush;
    const W = this.world;
    // The key goes with her (in her beak).
    const kp = this.keyProp;
    kp.pos = v3(w.pos.e + Math.sin(w.yaw) * 0.35, w.pos.n + Math.cos(w.yaw) * 0.35, w.pos.h + (this.wimbushState === 'waiting' ? -0.2 : 0.15));
    kp.yaw = w.yaw;
    kp.visible = this.wimbushState !== 'arrived' || t - this.keyAt < 3;
    if (this.wimbushState === 'waiting') {
      if (t >= T_BROADCAST + 6) {
        this.wimbushState = 'going';
        this.nextSteps();
        this.beatOnce('m6.wimbush');
        this.wimbushStop = 0;
        this.wimbushLeg = 0;
        this.wimbushUntil = t + 2;
        this.wimbushFrom = { ...w.pos };
      }
      return;
    }
    if (this.wimbushState === 'arrived') {
      w.state = AllyState.Roost;
      w.flapping = false;
      return;
    }
    // In the light: she stops dead while it holds her, and stays down a while after.
    const lit = this.light.on && this.light.busyWith === 'wimbush' && (this.wimbushState === 'held' || this.light.lights(w.pos));
    if (lit) {
      this.litFor += dt;
      if (this.wimbushState !== 'held') {
        this.wimbushState = 'held';
        this.heldCount++;
        this.beatOnce('m6.lit');
        this.toast(this.heldCount > 1 ? 'Mrs Wimbush is in the light again. She has gone to ground: more time lost.' : 'Mrs Wimbush is in the light. She has gone to ground, and is losing time.', 'bad');
        // She drops to whatever is under her.
        w.pos = v3(w.pos.e, w.pos.n, Math.max(W.cellTop(w.pos.e, w.pos.n), W.waterLevel) + 0.25);
        w.flapping = false;
      }
      return;
    }
    if (this.wimbushState === 'held') {
      this.wimbushState = 'hiding';
      this.wimbushUntil = t + WIMBUSH_HIDE;
      this.wimbushFrom = { ...w.pos };
    }
    if (this.wimbushState === 'hiding') {
      if (t < this.wimbushUntil) return;
      this.wimbushState = 'going';
      this.wimbushLeg = 0;
      this.wimbushFrom = { ...w.pos };
      // (latefiles) Back on the rock at a gap: she asks again.
      if (this.moonSide && this.wimbushStop >= GAPS.from) this.stopAtGap();
    }
    // Going: a stop, then a leg to the next stop.
    // (latefiles) At a gap on the moon side she waits for the gull's word, or, without it, goes when she sees it clear.
    this.tickGap();
    if (this.atGap || t < this.wimbushUntil) {
      w.flapping = false;
      return;
    }
    const next = WIMBUSH_STOPS[this.wimbushStop + 1];
    if (!next) {
      this.arriveKey();
      return;
    }
    const to = v3(next.e, next.n, W.cellTop(next.e, next.n) + 0.25);
    const from = this.wimbushFrom;
    const len = Math.max(1, dist2d(from, to));
    const speed = this.gapQuick ? GAPS.speed : this.moonSide ? WIMBUSH_MOON_SPEED : WIMBUSH_SPEED;
    this.wimbushLeg = Math.min(len, this.wimbushLeg + speed * dt);
    const k = this.wimbushLeg / len;
    const e = from.e + (to.e - from.e) * k;
    const n = from.n + (to.n - from.n) * k;
    // Out in the open she flies over the shore at a gull's height; on the moon side she keeps close over the ground.
    const ground = Math.max(W.cellTop(e, n), W.waterLevel);
    const lift = this.moonSide ? 1.4 : 9;
    const arc = Math.sin(Math.PI * k) * (this.moonSide ? 1 : 5);
    const flyH = Math.max(ground + lift + arc, this.moonSide ? ground + 0.6 : W.waterLevel + 12 + arc);
    const h = k < 0.08 ? from.h + (flyH - from.h) * (k / 0.08) : k > 0.92 ? to.h + (flyH - to.h) * ((1 - k) / 0.08) : flyH;
    w.yaw = Math.atan2(to.e - from.e, to.n - from.n);
    w.pos = v3(e, n, h);
    w.state = AllyState.Follow;
    w.flapping = true;
    w.flapPhase += dt * 3.4;
    if (k >= 1) {
      this.wimbushStop++;
      this.wimbushLeg = 0;
      this.wimbushFrom = { ...to };
      this.wimbushUntil = t + WIMBUSH_STOP;
      w.flapping = false;
      this.gapQuick = false;
      if (this.wimbushStop === 5) this.beatOnce('m6.light_near');
      if (this.moonSide && this.wimbushStop >= GAPS.from && WIMBUSH_STOPS[this.wimbushStop + 1]) this.stopAtGap();
      if (!WIMBUSH_STOPS[this.wimbushStop + 1]) this.arriveKey();
    }
  }

  private arriveKey(): void {
    if (this.keyAt >= 0 || this.wimbushState === 'arrived') return;
    this.wimbushState = 'arrived';
    // Too late: the boat is past the boom (or on it) and the key is only a key.
    if (this.boomDecided && !this.boomUp) {
      this.sayAloud('pinhay', 'Key thirty-one. …Too late for her. Same time next Friday, I expect.', 4);
      return;
    }
    this.keyAt = this.elapsed;
    this.completeObjective('key');
    this.setObjective('chain', 'active');
    this.beatOnce('m6.pinhay');
    this.pinhay.anim = 'point';
  }

  /** The castle and the boom: raised when the key is there and the boat comes; the boat meets it; she stops. */
  private tickMouth(dt: number): void {
    const t = this.elapsed;
    const g = this.gull;
    // Mr Pinhay raises the boom once he has the key and she is in sight (within 500 m).
    if (this.keyAt >= 0 && this.boomRaise < 0 && S197_STOP_S - this.s < 500 && this.s > 0) {
      this.boomRaise = t;
      this.sayAloud('pinhay', 'Right you are.', 3);
    }
    const up = this.boomRaise >= 0 ? Math.min(1, (t - this.boomRaise) / 12) : 0;
    this.boomProp.data!['up'] = up;
    const wd = this.props.find((p) => p.id === 'winch');
    if (wd && this.boomRaise >= 0 && up < 1) wd.data!['turn'] = ((wd.data!['turn'] as number) ?? 0) + dt * 2;
    // She meets it.
    if (this.boomUp && this.chainAt < 0 && this.s >= S197_STOP_S - S197_MEET) {
      this.chainAt = t;
      this.atCastle = dist2d(g.pos, M6.castle) < AT_CASTLE;
      if (this.atCastle) this.completeObjective('chain');
      else this.setObjective('chain', 'failed');
      this.beatOnce('m6.chain');
      this.sayAloud('sorokin', pool('m6', 'sorokin').afterwards[3]!, 4);
      // All hands on the casing.
      this.crew.forEach((n, i) => {
        const p = this.onBoat(8 + i * 3, i % 2 ? 1.0 : -1.0, M4_DECK - M4_WATER);
        n.pos = p;
        n.yaw = this.boatYaw + (i % 2 ? PI / 2 : -PI / 2);
        n.anim = i === 0 ? 'point' : 'idle';
      });
      this.ringOpens();
    }
    // Without the boom she sails on out of the harbour with her file: the ring all the same.
    if (!this.boomUp && this.boomDecided && this.objectiveState('ring') === 'hidden' && this.s > S197_BOOM_S + 20) this.ringOpens();
    if (!this.boomUp && this.s >= S197_TRACK.length - 1) this.boatProp.visible = false;
  }

  private ringOpens(): void {
    if (this.objectiveState('ring') !== 'hidden') return;
    this.after(this.lostTo ? 0.5 : 6, () => {
      this.setObjective('ring', 'active');
      // (lastfiles, V-3) Where she is: not in the Boat Float tonight.
      this.toast(M6_STORY.toasts!['dorothy']!, 'info');
    });
  }

  /** The last ferry: she goes at 22.45 whatever has been done. */
  private tickFerry(): void {
    const t = this.elapsed;
    if (!this.ferryGone && t >= T_FERRY) {
      this.ferryGone = true;
      this.pascoe.anim = 'look_up';
      if (this.givenAt < 0) {
        // (V-4, the fifth review; D42) Without the warrant in Borovsky's hand the file is lost here, as the other files
        // are lost, and none of the ending is said to a player who has not earned it.
        this.lostAtTheFerry();
        return;
      }
      // The ending's lines belong to the hand-over: the skipper greets Mrs Yeo aboard, and the Adjutant closes the file.
      this.beatOnce('m6.ferry');
      this.after(6, () => this.beatOnce('m6.voronova'));
    }
    // The skipper at his wheel, the Padre on her roof.
    this.skipper.yaw = FERRY_TRACK.at(this.fs).yaw;
  }

  /** The last train: in at the platform, away at 22.48, or once the ring is left (TRAIN_AFTER_RING), with the Marshal. */
  private tickTrain(dt: number): void {
    const t = this.elapsed;
    if (!this.trainGone && t >= this.trainAt) {
      this.trainGone = true;
      this.beatOnce('m6.marshal');
    }
    if (this.trainGone) {
      const since = t - this.trainAt;
      this.trainD = TRAIN_STOP + 0.5 * 0.5 * since * since;
    }
    void dt;
    const p = STATION_LINE.at(this.trainD);
    this.trainProp.pos = v3(p.e, p.n, this.world.groundAt(p.e, p.n));
    this.trainProp.yaw = p.yaw;
    this.trainProp.visible = this.trainD < STATION_LINE.length - 2;
    this.marshal.pos = v3(p.e, p.n, this.world.groundAt(p.e, p.n) - 4);
  }

  /** The HUD's clock slot: the last ferry; then the boat to the mouth (and both, alternately, while both matter). */
  private updateDeadline(): void {
    const t = this.elapsed;
    if (this.completed || (this.ferryGone && (this.chainAt >= 0 || this.boomDecided))) {
      this.deadline = undefined;
      return;
    }
    const ferry = { label: 'Last ferry', clock: '22.45', at: T_FERRY };
    const toGo = Math.max(0, Math.round((S197_STOP_S - this.s) / 10) * 10);
    const boat = { label: (M6_STORY.toasts!['boat'] ?? 'S-197 meets the boom (%n% m to go)').replace('%n%', String(toGo)), clock: clockAt(T_CHAIN), at: T_CHAIN };
    const ferryMatters = this.givenAt < 0 && !this.ferryGone;
    // (V-3) With the boom up she is still coming in to it while she eases: the plate counts her to the chain.
    const boatMatters = t >= T_BROADCAST && this.chainAt < 0 && (!this.boomDecided || this.boomUp);
    if (ferryMatters && boatMatters) {
      this.clockFlip = t;
      this.deadline = Math.floor(t / 4) % 2 === 0 ? ferry : boat;
    } else if (boatMatters) this.deadline = boat;
    else if (ferryMatters) this.deadline = ferry;
    else if (t < T_BROADCAST) this.deadline = { label: 'Broadcast', clock: '22.30', at: T_BROADCAST };
    else this.deadline = ferry.at > t ? ferry : undefined;
  }

  /**
   * (V-4) The last ferry has gone without the warrant: the hand-over, the blessing and whatever else was still to do are
   * failed, Mother says so, and the file ends with its own sheets (the gate's return, the Committee's remarks).
   */
  private lostAtTheFerry(): void {
    if (this.completed) return;
    for (const o of this.objectives) if (o.state === 'active') o.state = 'failed';
    this.setObjective('given', 'failed');
    this.lostTo = 'ferry';
    this.beatOnce('m6.lost_ferry');
    this.compromise(7);
  }

  /** The operation is lost, and why: but the story goes on to the ring (the ferry's loss ends the file: lostAtTheFerry). */
  lost(why: NonNullable<Mission6['lostTo']>): void {
    if (this.lostTo) return;
    this.lostTo = why;
    this.outcome = 'compromised';
    this.banner('COMPROMISED', 'bad', 3);
    this.sfx('lost', undefined, -2);
    // (V-4) Mother's "never mind … thank you" is for an operative who has put the warrant in Borovsky's hand and has the
    // ring still to bring home; before that it waits for the hand-over (give), and the ferry may end the file first.
    if (this.givenAt >= 0) this.after(2.5, () => this.beatOnce('m6.compromised'));
    if (why === 'key') this.setObjective('key', 'failed');
    if (why === 'key' || why === 'lockdown') this.setObjective('chain', 'failed');
    this.ringOpens();
  }

  // ------------------------------------------------------------------ one incident, one rung (as Files 4 and 5)

  /**
   * The ladder starts high in File 6 (lockdown from the start), so each incident is worth less: a sighting moves it a
   * little over a third of the way to the top, a question about half that. Three sightings close together are
   * Lockdown; a quiet spell brings it back to "searching".
   */
  override raiseAlert(kind: AlertIncident, add: number): void {
    const k = kind === 'spotted' || kind === 'theft' ? HEAT_6.spotted : kind === 'question' ? HEAT_6.question : add;
    super.raiseAlert(kind, Math.min(add, k));
  }

  override onGuardState(g: Guard, prev: GuardStateId, now: GuardStateId): void {
    const question = !g.civilian && now === GuardState.Suspicious && (prev === GuardState.Routine || prev === GuardState.Return || prev === GuardState.Distracted);
    if (question && this.elapsed - this.lastQuestion < QUESTION_SPELL) {
      this.stats.questions++;
      return;
    }
    if (question) this.lastQuestion = this.elapsed;
    super.onGuardState(g, prev, now);
  }

  override onGuardAlert(g: Guard): void {
    if (!g.civilian && this.elapsed - this.lastSpotted < QUESTION_SPELL) {
      this.lastSpotted = this.elapsed;
      this.stats.spotted++;
      if (this.beak?.isMission) {
        this.stats.carryingSeen = true;
        this.stats.cleanEscape = false;
      }
      return;
    }
    if (!g.civilian) this.lastSpotted = this.elapsed;
    super.onGuardAlert(g);
  }

  private directorFor(): StealthDirector {
    return {
      // The warning at "alarmed" is Mother's: the base mission says `m6.alarmed`.
      onAlertTop: () => {
        this.sayAloud('voronova', pool('m6', 'voronova').alarmed[0]!, 3);
        this.lost('lockdown');
      },
      compromisedDebrief: () => M6_STORY.debrief.compromised,
      compromisedRemarks: () =>
        this.lostTo === 'ferry'
          ? // (V-4) No ring came home: the Committee remarks on the warrant instead; (the lead) in the tray still, or out of it.
            M6_STORY.committee.filter((c) => (c.when === 'Always.' && !/ring/.test(c.text)) || c.when === (this.warrantAt >= 0 ? 'The last ferry left with the warrant out of its tray.' : 'The last ferry left without the warrant.')).map((c) => c.text)
          : [remark('m6', 'Always.'), ...M6_STORY.committee.filter((c) => c.when === 'Always.').slice(1).map((c) => c.text)],
    };
  }

  // ------------------------------------------------------------------ the flight

  protected override onStart(): void {
    this.music('mission');
  }

  /** Splats on the moving decks stay where they fell on them (the ferry's prop draws them). */
  override takeEvents(): MissionEvent[] {
    return super.takeEvents();
  }

  // ------------------------------------------------------------------ the review

  override primaryDone(): boolean {
    return this.ringAt >= 0 && !this.lostTo;
  }

  /** Seen (the light, the Wing) is a Hooligan; the glass or the tea, a Saboteur; a question, a Shadow; nothing, a Ghost. */
  override approach(): Approach {
    const s = this.stats;
    if (s.spotted > 0 || this.wingPass) return APPROACHES.hooligan;
    if (s.watcherHits > 0 || this.glassHits > 0 || this.teaHit) return APPROACHES.saboteur;
    if (s.questions > 0) return APPROACHES.shadow;
    return APPROACHES.ghost;
  }

  protected override resultLines(): [string, number][] {
    const lines: [string, number][] = [];
    if (this.warrantAt >= 0) lines.push(['The warrant taken from the in-tray', 150]);
    if (this.givenAt >= 0) lines.push(['Into Borovsky’s hand before the last ferry', 400]);
    if (this.keyAt >= 0) lines.push([this.heldCount === 0 ? 'The key to the castle, never in the light' : `The key to the castle (held by the light ${this.heldCount === 1 ? 'once' : `${this.heldCount} times`})`, this.heldCount === 0 ? 300 : 200]);
    if (this.sentOver > 0) lines.push([`Sent over the gaps in the dark: ${this.sentOver} of ${WIMBUSH_STOPS.length - 1 - GAPS.from}`, 25 * this.sentOver]);
    if (this.chainAt >= 0) lines.push(['S-197 met the boom', 200]);
    if (this.atCastle) lines.push(['At the castle when she met it', 100]);
    if (this.ringAt >= 0) lines.push(['The ring returned to the pot', 100]);
    if (this.blessed) lines.push(['The Padre’s blessing', 50]);
    if (this.chipTaken) lines.push(['A chip from Mr Widger, freely given', 25]);
    if (this.objectiveState('fasting') === 'done') lines.push(['Nothing eaten after dark', 50]);
    return lines;
  }

  protected override remarks(): string[] {
    const r: string[] = [];
    for (const c of M6_STORY.committee) {
      if (c.when === 'Always.') r.push(c.text);
      else if (c.when === 'The boom was raised.' && this.chainAt >= 0) r.push(c.text);
      else if (c.when === 'No food eaten.' && this.objectiveState('fasting') === 'done') r.push(c.text);
    }
    return r;
  }

  override debriefText(): string {
    return M6_STORY.debrief.standard;
  }

  override gradeBands(): GradeBand[] {
    return [
      [2200, 'A+', 'Distinguished Gull Cross'],
      [1850, 'A', 'Exemplary'],
      [1400, 'B', 'Satisfactory'],
      [950, 'C', 'Adequate, with Reservations'],
      [0, 'D', 'Under Review'],
    ];
  }

  /** The personnel file's entries this run has earned (story/m6.ts `personnel`). */
  earned(): string[] {
    const out: string[] = [];
    if (this.givenAt >= 0 && this.givenAt < T_FERRY) out.push('m6.on_time');
    if (this.warrantHow === 'asked') out.push('m6.asked');
    if (this.glassHits > 0) out.push('m6.dark');
    if (this.keyAt >= 0 && this.heldCount === 0) out.push('m6.contribution');
    if (this.unsignalled) out.push('m6.unsignalled');
    if (this.objectiveState('fasting') === 'done' || (this.ringAt >= 0 && !this.stats.food.length)) out.push('m6.fasting');
    if (this.chipTaken) out.push('m6.chip');
    if (this.stats.spotted > 3) out.push('m6.regarded');
    return out;
  }

  /** The fiction's clock now. */
  clock(): string {
    return clockAt(this.elapsed);
  }

  /** How dark it is: dusk deepening into night through the file. */
  override darkness(): number {
    return Math.min(1, 0.6 + (0.4 * this.elapsed) / 600);
  }

  skipTutorial(): void {
    /* File 6 has no tutorial step. */
  }

  /** Raise the alert ladder by a rung's worth (tests). */
  bump(): void {
    this.raiseAlert('spotted', HEAT.spotted);
  }

  /** The fiction's minutes per operation second (tests and the HUD). */
  get clockRate(): number {
    return CLOCK_RATE;
  }

  /** The Wimbush stop she is at or making for (tests). */
  get wimbushAt(): number {
    return this.wimbushStop;
  }

  /** Who rides the ferry now (tests). */
  get onFerryNow(): readonly Rider[] {
    return this.ferryRiders;
  }

  get boarding(): number {
    return this.boarded;
  }

  /** Is she under way (tests). */
  get boatUnderWay(): boolean {
    return this.s > 0;
  }

  /** Splats on the ferry (her prop). */
  get ferrySplats(): readonly { x: number; c: number; up: number }[] {
    return this.splats;
  }

  /** The point where S-197's bow meets the boom. */
  get boomPoint(): V3 {
    const p = S197_TRACK.at(S197_BOOM_S);
    return v3(p.e, p.n, this.world.waterLevel);
  }
}
