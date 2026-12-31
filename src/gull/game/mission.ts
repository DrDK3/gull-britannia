/**
 * A mission: objectives, scoring, the beak slot, poop resolution, guard callbacks, scouting and tagging, and the
 * performance review. Concrete missions override the `setup`, `onStart`, `tick` and `on*` hooks.
 *
 * Everything that the view or the sound needs to hear about (Mother on the radio, a toast, a banner, a sound, a splat)
 * is queued in `events` for the controller to drain each frame. DOM-free.
 */
import type { ExerciseResult } from './exercise';
import type { ActionId } from './actions';
import { ALERT_LEVEL_NAMES, AlertLadder, AlertLevel, HEAT, type AlertIncident, type AlertLevelId } from './alert';
import { AmbientFlock, type AmbientGull } from './ambient';
import { Wildlife } from './wildlife';
import { BENEATH_NOTICE, JUST_A_GULL, NOTE_PER_CONSPICUOUS, STARE_DIST, conspicuousLevel, conspicuousness, type Conspicuousness, type GullFacts } from './conspicuous';
import { dropStep } from './flight/drop';
import { Danger } from './danger'; // (landfall, O-128 1c)
import { MISS_GAP_S, MISS_WORDS_S, meansSetDown, missWords } from './miss'; // (landfall, O-128 1b)
import { DROP_IMPACT, Gull, Mode, RADIUS as GULL_R, type GullControls, type GullHost, type GullProfile, type Perch } from './gull';
import { CAR, CARS, carRoom, inCar, isCar, type CarKind } from './carriage';
import type { Trains } from './trains';
import type { Mover } from './movers';
import { FLAP_HEARING, Guard, GuardState, gullNoise, type GuardHost, type GuardStateId, type NoiseKind } from './guard';
import { Item, ItemState, type ItemKind } from './items';
import type { AllyGull, Marcher } from './parade';
import type { Moment, Print } from './photographs';
import { Rng } from './rng';
import { AdditionsPlay } from './additionsPlay';
import { GarrisonPlay } from './garrisonPlay';
import { TownsfolkPlay } from './townsfolkPlay';
import { JetsPlay } from './jetsPlay'; // handoff: (jets)
import type { Jets } from './jets'; // handoff: (jets)
import { HelicoptersPlay } from './helicoptersPlay'; // (helicopters)
import type { Helicopters } from './helicopters'; // (helicopters)
import { SeaplanesPlay } from './seaplanesPlay'; // handoff: (floats) the courier seaplane
import { STEAMER_LYING, type SteamerRun } from './steamer'; // (the lead, O-38)
import { FOLK_BAND, folkBandIn } from './folkBand'; // (the lead, O-43)
import type { TankPatrol } from './tankPatrol'; // (U-6)
import { SamPlay } from './samPlay'; // (O-74) the batteries' practice firings
import { CLEAN_ESCAPE_POINTS, ORDNANCE_CAP, STEALTH_POINTS, approachOf, hitsOnTarget, ordnanceScore, type Approach } from './scoring';
import { COMMON_REMARKS as REMARK, beat, fill, hasBeat, sittingBeat, tagOf, type Priority, type RadioLine, type Sitting } from './story';
import { World, add, closestOnSegment, dist, dist2d, insideSolid2d, scale, v3, type Room, type ScenerySolid, type Solid, type V3 } from './world';

export type Tone = 'good' | 'food' | 'warn' | 'bad' | 'info';

/**
 * A file's first sight, at its Ready gate (Mission.gateView): the camera stands `dist` metres behind the gull and `up`
 * above it, on the line from `toward` through the gull, and `side` metres to the left of that line (right below 0),
 * looking towards `toward` and `pitchDeg` below level (above it below 0). The gull is in the foreground; what the file
 * is about is beyond it (tests/gull/camera.test.ts holds every file to that).
 */
export interface GateView {
  toward: { e: number; n: number };
  dist: number;
  up: number;
  pitchDeg: number;
  side?: number;
  /** The lens for the gate (vertical field of view, deg), if not the player's own: narrower brings a far subject near. */
  fov?: number;
  /**
   * Keep this view once the player has control, until the gull leaves its perch or the player turns the view or scouts
   * (the first second of a file is then its first sight, not the back of a roof: review 1210, S-1). The chase camera
   * takes over from it with a short glide, or a cut under reduced motion. Only where the plates of the first second
   * stand clear of the gull in this view.
   */
  hold?: boolean; // handoff: (frontdoor) File 1's first second held on its gate view
}

/**
 * A view held for a moment on foot (Mission.closeView): the camera stands at `eye` and looks at `at`, both fixed, with
 * the gull and what she is there for both in it. For a place where the chase camera has no room behind her (File 8's
 * table: a wall at her tail and a table before her; review 8, Y-4). The view eases to it and back to the chase.
 */
/** (the lead, O-78) Seconds since the gull's last call for the next to be the long call whole (it lasts 3.2 s). */
export const LONG_CALL_GAP_S = 5;

export interface CloseView {
  eye: { e: number; n: number; h: number };
  at: { e: number; n: number; h: number };
}

/** The day an operation happens on: its clock, wind, tide and sky. The controller builds the scene's weather from it. */
export interface MissionConditions {
  /** When the operation starts (ISO, UTC). */
  startTime: string;
  windKn: number;
  /** Where the wind blows from (degrees true). */
  windFromDeg: number;
  /** A high water near the start, and the heights of high and low water that day (m above chart datum). */
  hwTime: string;
  hwHeightM: number;
  lwHeightM: number;
  sky: 'clear' | 'fair' | 'hazy' | 'overcast';
  /**
   * A summer evening's light (0 none, 1 all), drawing only: a deeper gold sun, a golden haze round it, and lit windows
   * before dark (gullScene.ts GullWeather). It goes as the sun sets. File 4.
   */
  evening?: number;
}

export type MissionEvent =
  | { type: 'radio'; speaker: string; text: string; dur: number; priority?: Priority; moot?: () => boolean }
  /** (landfall, O-128 1c) `rung`: it says only what the alert ladder's own plate says, which the interface shows once, there. */
  | { type: 'toast'; text: string; tone: Tone; rung?: true }
  | { type: 'banner'; text: string; tone: Tone; dur: number; rung?: true }
  | { type: 'sfx'; name: string; at?: V3; gain?: number; rate?: number; /** (fauna2) The creature that says it (Creature.id). */ by?: string }
  | { type: 'loop'; name: string; on: boolean; gain?: number }
  | { type: 'music'; name: string }
  | { type: 'splat'; at: V3; normal: V3; size: number; guard?: string }
  | { type: 'finished'; results: Results }
  /** One of the file's photographs is due (photographs.ts): the interface shows it when the screen is quiet. */
  | { type: 'print'; print: Print }
  /**
   * (lastfiles, D46) A story's turn is about to be said: the colour on the radio and queued behind it goes (it stays in
   * the log), so that the plot is heard as the gull settles, not after the chatter.
   */
  | { type: 'colourOff' };

export type ObjectiveState = 'active' | 'hidden' | 'done' | 'failed';

export interface Objective {
  id: string;
  text: string;
  target?: V3 | (() => V3 | undefined);
  optional: boolean;
  state: ObjectiveState;
}

/** handoff: (parade; firstweek) A line for the HUD's watch plate; `live` while it is the moment itself, and its tone when that is not good news. */
export interface WatchCue {
  text: string;
  live: boolean;
  tone?: 'warn' | 'bad';
}

export interface DropPoint {
  id: string;
  label: string;
  /** Item kinds accepted, or 'food' for any food. */
  accepts: (ItemKind | 'food')[];
  pos: V3;
  radius: number;
  style: 'nest' | 'lobster_pot';
  deposited: Item[];
}

export interface PoopTarget {
  /** 'thing': something to spoil that is nobody's tunic (File 4's bearing log). */
  kind: 'guard' | 'tea' | 'soldier' | 'officer' | 'stand' | 'thing';
  radius: number;
  pos: () => V3;
  /** How it is moving (m/s), if it is: a falling drop is tested against where it will be. */
  vel?: () => V3;
  active?: () => boolean;
  guard?: Guard;
  /** Any object the mission wants back in `onTargetHit`. */
  owner?: unknown;
}

/** A thing in the world the view draws: tables, barrels, boats, lamps. Floating ones rise and fall with the tide. */
export interface Prop {
  id: string;
  kind: string;
  pos: V3;
  yaw: number;
  /** Height above the water (m) for a floating prop; its pos.h follows the tide. */
  float?: number;
  visible?: boolean;
  /** Prop-specific state for the view (a spilled mug, a lid open…). */
  data?: Record<string, unknown>;
  /** Solids that move with it (offsets from pos for floating props). */
  solids?: { solid: Solid; dh0: number; dh1: number }[];
}

/** A person who is not a guard (a clerk eating chips, a cook). */
export interface Npc {
  id: string;
  style: 'civilian' | 'cook' | 'officer' | 'soldier' | 'sailor';
  pos: V3;
  yaw: number;
  anim: string;
  headYaw: number;
  headPitch: number;
  phase: number;
  moving: boolean;
  /** (castlefolk) The mug is in his hand; and what he has with him (a box file, a handset) is in his other. */
  mug?: boolean;
  held?: boolean;
  /** handoff: (cove) His cap is off (cove.ts: a lieutenant who has sat down). */
  capOff?: boolean;
  speech?: { text: string; t: number };
}

export interface Poop {
  pos: V3;
  vel: V3;
  releaseH: number;
  fromFlock: boolean;
  life: number;
}

export interface Thrown {
  pos: V3;
  vel: V3;
  life: number;
  spin: number;
  landed: boolean;
  /** Round "people": thrown by a townsperson (townsfolkPlay.ts), what it is; undefined: a guard's cap. */
  what?: 'crust' | 'chip' | 'paper' | 'sandal' | 'biscuit';
  /** Food (lies where it lands, to be eaten), aimed at the gull (or only tossed for it), and passed close (a dodge). */
  food?: boolean;
  aimed?: boolean;
  near?: boolean;
}

export interface Results {
  missionId: string;
  title: string;
  lines: [string, number][];
  total: number;
  grade: string;
  gradeTitle: string;
  remarks: string[];
  time: number;
  stats: MissionStats;
  debrief: string;
  /** 'compromised': the operation was lost (never the operative). The review says so and offers another go. */
  outcome: 'complete' | 'compromised';
  /** (sitting, D174) A second sitting of the file (absent for the first). */
  sitting?: 2;
  /** How the job was done, when it was done: Ghost, Saboteur, Shadow or Hooligan. */
  approach?: Approach;
  /** The highest the alert ladder went: 'calm', 'suspicious', 'searching' or 'alarmed'. */
  alertPeak: string;
  /** handoff: (qualify) The exercise after File 2 (exercise.ts): its form's grade, time and log. Absent for a file. */
  exercise?: ExerciseResult;
}

/**
 * A mission's stealth script, kept in a file of its own beside the mission (m1watch.ts): the extra watchers, the
 * clock, and what each rung of the alert ladder does to the level. The mission installs one in `setup`
 * (`this.director = …`) and the base class calls it.
 */
export interface StealthDirector {
  tick?(dt: number): void;
  onAlertLevel?(level: AlertLevelId, prev: AlertLevelId): void;
  onAlertTop?(): void;
  onItemUncovered?(it: Item): void;
  /** The debrief and the Committee's remarks when the operation was compromised. */
  compromisedDebrief?(): string;
  compromisedRemarks?(): string[];
}

/** A clock from the fiction: something happens at `at` seconds of mission time (the courier is back from lunch). */
export interface Deadline {
  /** What the clock is, for a HUD label: "Courier back". */
  label: string;
  /** The time by the town's clocks when it happens: "13.30". */
  clock: string;
  /** Mission time (s) when it happens. A director may bring it forward. */
  at: number;
}

/** Someone who may be taking an interest in the gull: where he is from the gull, and how much he cares. */
export interface Noticer {
  id: string;
  name: string;
  /** Compass bearing from the gull to him (rad, 0 north, clockwise). */
  bearing: number;
  /** The same, from the way the gull is looking: 0 dead ahead, > 0 to the right, ±π behind. */
  relBearing: number;
  distance: number;
  /** 0 (no interest) to 1 (an alert). */
  strength: number;
  /** He can see or hear the gull now. */
  sees: boolean;
  /** He is taking an interest now: his suspicion is rising. */
  noticing: boolean;
  /** 'routine', 'suspicious', 'alert'… (GUARD_STATE_NAMES). */
  state: string;
  civilian: boolean;
}

/** A sound someone made, for the view to draw as a ring while it is fresh. */
export interface Noise {
  at: V3;
  radius: number;
  kind: NoiseKind;
  /** Seconds since it was made. */
  age: number;
}

export interface MissionStats {
  food: { kind: ItemKind; name: string; points: number; bonus: number; bonusName: string; how: 'eaten' | 'stashed'; pantry: number }[];
  drops: number;
  hits: number;
  guardHits: number;
  teaHits: number;
  targetHits: Record<string, number>;
  longDrops: number;
  spotted: number;
  tumbles: number;
  knocked: number;
  carryingSeen: boolean;
  theftDiscovered: boolean;
  cleanEscape: boolean;
  itemsSetDown: number;
  tagged: number;
  nearMisses: number;
  recoveredByGuard: number;
  flockHits: number;
  /** Hits by target (a guard's id, 'tea:<guard>', a marcher's id): repeats on one target are worth less. */
  hitsByTarget: Record<string, number>;
  /** First hits on a target from a long way up. */
  longFirstHits: number;
  /** Hits on the people watching, and on their tea. */
  watcherHits: number;
  /** Times a soldier wondered about the gull (the question mark). */
  questions: number;
  /** Times a civilian shouted at it. */
  shouts: number;
  /** Long calls given. */
  calls: number;
  /** The highest the alert ladder went (0 calm … 3 alarmed). */
  alertPeak: number;
  /** The longest fall of one of the operative's own drops that hit something (m). */
  longestFall: number;
}

/** Hovering: in the air and slower than this (m/s), no more than this far above a cordon's top (m). */
/**
 * (U-3, the fourth review) The most reading, at 15 characters a second, that may wait behind the radio's line on the
 * air: a line that teaches waits in the mission past it (Mission.say). The message bus drops colour past the same
 * figure (src/gull/app/messages.ts, RADIO_BACKLOG_S).
 */
export const RADIO_ROOM_S = 12;
/**
 * (W-10) A line with a `moot` test is kept in the mission until the radio will read it within this long (s): once on
 * the radio a line cannot be taken back, and one said with ten seconds of reading before it was heard when its order
 * was done (File 3's "Home, Scrumpy", a second after the tin was home).
 */
export const MOOT_LEAD_S = 0.5;
/** (shakedown) A thing lost from the beak is above or below the gull by more than this (m), or level with it. */
const LOST_LEVEL_M = 1.5;
/** (shakedown) What is said of a thrown cap is said within this long of it (s), or not at all. */
const CAP_FRESH_S = 5;
/**
 * Colour that keeps (W-12; `aside` in story/types.ts): one line into a quiet radio, the next no sooner than `gap`
 * seconds after it has been read, none that has waited longer than `life`, and none in a clock's last `clock` seconds.
 */
export const KEPT = { gap: 12, life: 180, clock: 30 } as const;

/** (U-15) A perch's "Perched: …" toast is not shown again for that perch within this (s). */
export const PERCH_TOAST_S = 60;
/** Gull Britannia: (leads) How near the marker's thing keeps the view of a gull that lands (m): it is what the gull came for. */
const LOOK_KEPT_M = 25;

/** An item's name in a sentence: "the courier’s dispatch", "the Inspection Order" (a title keeps its capitals), "Annex A". */
export function theName(name: string): string {
  if (/^Annex /.test(name)) return name;
  return isTitle(name) ? `the ${name}` : `the ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
}

const isTitle = (name: string) => /^[A-Z][a-z]+ [A-Z]/.test(name);

/** (play10) An item's name after a verb: "tobacco tin", and a title as it is written ("Snatch Annex A"). */
export function bareName(name: string): string {
  return isTitle(name) ? name : name.toLowerCase();
}

/** A radio line's reading time at the bus's pace, and the gap after it, and the frames the bus takes to change (s). */
const readSecs = (text: string) => Math.max(3, text.length / 15) + 0.35 + 0.05;

const HOVER_SPEED = 6;
const HOVER_ABOVE = 9;
/** Sitting about counts as loitering this near a cordon's middle, or a soldier on duty (m). */
const LOITER_NEAR_ZONE = 14;
const LOITER_NEAR_GUARD = 12;
const GRAB_RANGE_GROUND = 1.5;
const GRAB_RANGE_AIR = 2.6;
const PROMPT_RANGE = 4.5;
/**
 * (ninth, Z-23) The resting camera on the Dorothy May's wheelhouse (Mission.restAside): `out` metres to one side of her
 * line, `side` when she looks dead aft (1 her right, -1 her left); whole while the mast is within `whole` of behind her,
 * gone at `gone` (rad).
 */
export const REST_ASIDE = { out: 1.75, side: 1, whole: 0.5, gone: 1.1 } as const;

/** (secondlook) In File 1's quiet after the theft a gull on its feet is told that it is discovered when this near him (m). */
const THEFT_TOLD_M = 40;

/** (secondlook) On the wing, a thing nobody wants is offered to be set down for this long after it is taken (s). */
const SET_DOWN_SAID_S = 10;

/**
 * (V-2) A thing the landing assist comes down beside: where it is, where the gull stands to take it, and (secondlook)
 * from how far off (m), where a file says so: the assist's own 18 m if not.
 */
export interface SnatchPlace {
  mark: V3;
  place: Perch | undefined;
  reach?: number;
}

/**
 * (V-1, the fifth review) A delivery lands. With what an order wants in the beak, {land} within this reach (m) of where
 * it is wanted comes down at that drop's own standing place, over any other perch; and a gull on its feet hands it
 * over from anywhere within HAND_OVER_M on the same level (HAND_OVER_DH), not only from one point.
 */
export const DELIVERY_REACH = 10;
/** "You've dropped it" is said once in this spell (s), however often the beak is emptied in it. */
const DROPPED_SPELL_S = 20;
export const HAND_OVER_M = 3;
export const HAND_OVER_DH = 1;

export type GradeBand = [number, string, string];

/** handoff: (trains) A gull riding a train is put off it this far (m) inside the file's edge. */
const TRAIN_OFF_M = 30;
/** (O-46) Inside a carriage: Mother's warning this long before the guard shuts the doors (s); the file is lost when the train is going this fast with the gull shut in (m/s). */
const DOORS_WARN_S = 15;
/** (the lead, O-38) Mother remarks on the paddle steamer under way when the gull is within this of her (m). */
const STEAMER_SEEN_M = 600;
const CARRIED_OFF_AT = 1.2;

export abstract class Mission implements GullHost, GuardHost {
  id = 'm0';
  title = 'Mission';
  parTime = 300;
  /**
   * When the operation's own clock started (mission seconds): 0, or the end of the file's lessons (File 1), which are
   * not timed. The time on the review, and the par it is held to, count from here.
   */
  timedFrom = 0;
  readonly gull = new Gull();
  readonly rng: Rng;
  guards: Guard[] = [];
  items: Item[] = [];
  perches: Perch[] = [];
  drops: DropPoint[] = [];
  targets: PoopTarget[] = [];
  objectives: Objective[] = [];
  /** Cordons: a gull inside one is noteworthy to any guard who sees it. `label` is what it guards ("the table"). */
  restricted: { e: number; n: number; h: number; radius: number; height: number; label?: string }[] = [];
  props: Prop[] = [];
  npcs: Npc[] = [];
  /** Soldiers on parade (Mission 2). */
  marchers: Marcher[] = [];
  /** The Bomber Wing (Mission 2). */
  allies: AllyGull[] = [];
  /** The town's other gulls: the flock moves them, the view draws whatever is in `ambient` (the same birds). */
  readonly flock: AmbientFlock;
  ambient: AmbientGull[];
  /** (fauna, O-113) The wildlife of the Dart about in this file (wildlife.ts): laid out in `init`, stepped with the file. */
  wildlife: Wildlife;
  /** Round "people": what the town's people do to the gull (townsfolkPlay.ts; their driver is townsfolk.ts). */
  readonly people = new TownsfolkPlay(this);
  /** handoff: (garrison) What the garrison's tank does about the gull (garrisonPlay.ts). */
  readonly garrison = new GarrisonPlay(this);
  /** (D284) What the additions of 1967 do in play: a dropping on the Premier's bust is entered (additionsPlay.ts). */
  readonly additions = new AdditionsPlay(this);
  /** handoff: (jets) What the Air Regiment's low passes do to the gull (jetsPlay.ts; their driver is jets.ts). */
  readonly jets = new JetsPlay(this);
  /** (helicopters) What a helicopter's visit does to the gull (helicoptersPlay.ts; its driver is helicopters.ts). */
  readonly helis = new HelicoptersPlay(this);
  /** handoff: (floats) What the courier seaplane and the gull do to each other (seaplanesPlay.ts; the driver is seaplanes.ts). */
  readonly floats = new SeaplanesPlay(this);
  /** (O-74) What a missile battery's practice firing does to the gull (samPlay.ts; its driver is samPractice.ts). */
  readonly sam = new SamPlay(this);
  /** The garrison's memory of the gull: calm, suspicious, searching, alarmed (alert.ts). */
  readonly alert = new AlertLadder();
  /** How much Scrumpy stands out from the other gulls now, 0 to 1, and the main reason as a short phrase. */
  conspicuousness = 0;
  conspicuousReason = JUST_A_GULL;
  /** Everyone who might take an interest, with bearing and strength: for the HUD's who-is-noticing-me. */
  noticers: Noticer[] = [];
  /** Sounds made in the last second or two (a shout, a whistle, a long call). */
  noises: Noise[] = [];
  /** How far off the gull's wings can be heard now (m): 0 on a glide. */
  noiseRadius = 0;
  /** Gulls near Scrumpy doing what Scrumpy is doing. */
  company = 0;
  /** Seconds Scrumpy has sat alone near something guarded. */
  loiter = 0;
  outcome: 'complete' | 'compromised' = 'complete';
  /** The mission's stealth script, if it has one. */
  director: StealthDirector | undefined;
  /**
   * Observers stepped after each step while running (the narrator, narrator.ts). They read; they may queue radio and
   * speech, and must not change anything that affects play.
   */
  readonly watchers: { step(dt: number): void }[] = [];
  /** A clock from the fiction, if the mission has one: the HUD may show `deadlineLeft`. */
  deadline: Deadline | undefined;
  /**
   * The first sight of the file, at its Ready gate (before the player takes control): see GateView. Without one the
   * chase camera is used, as in play.
   */
  gateView: GateView | undefined;
  /** The most a payload can earn in this operation (scoring.ts). */
  ordnanceCap = ORDNANCE_CAP;
  poops: Poop[] = [];
  thrown: Thrown[] = [];
  events: MissionEvent[] = [];
  running = false;
  completed = false;
  /** Set once the review has been sent. */
  finished = false;
  elapsed = 0;
  tension = 0;
  beak: Item | undefined;
  stats: MissionStats = {
    food: [],
    drops: 0,
    hits: 0,
    guardHits: 0,
    teaHits: 0,
    targetHits: {},
    longDrops: 0,
    spotted: 0,
    tumbles: 0,
    knocked: 0,
    carryingSeen: false,
    theftDiscovered: false,
    cleanEscape: true,
    itemsSetDown: 0,
    tagged: 0,
    nearMisses: 0,
    recoveredByGuard: 0,
    flockHits: 0,
    hitsByTarget: {},
    longFirstHits: 0,
    watcherHits: 0,
    questions: 0,
    shouts: 0,
    calls: 0,
    alertPeak: 0,
    longestFall: 0,
  };

  private grabBuffer = 0;
  /** (landfall, O-128 1b) When the beak last closed on something, and when {interact} was last pressed (mission time). */
  private grabbedAt = -1e9;
  private pressedAt = -1e9;
  private missedAt = -1e9;
  private missToldAt = -1e9;
  /** (landfall, O-128 1c) Whether the gull is in trouble just now (danger.ts). */
  readonly danger = new Danger();
  private lastSetDown: Item | undefined;
  private setDownTimer = 0;
  private eatingItem: Item | undefined;
  private readonly tagProgress = new Map<Guard, number>();
  private readonly said = new Set<string>();
  private finishTimer = -1;
  private tensionHold = 0;
  private readonly timers: { t: number; fn: () => void }[] = [];
  private itemSeq = 0;
  private callHeat = 0;
  private callCooldown = 0;
  /** (the lead, O-78) When the gull last called (mission seconds): the long call is heard whole after LONG_CALL_GAP_S of quiet. */
  private calledAt = -1e9;
  private thievingTimer = 0;
  private topHandled = false;

  /** (seventh) The seed the file was laid with (the jets' passes take it too: Jets.seedFor). */
  readonly missionSeed: number;
  /**
   * (sitting, D174) Which sitting of the file this is. The second is the same file with what the garrison learned from
   * the first (story/second.ts); a mission that has one takes it in its constructor and lays it out in `setup`. Every
   * branch on it reads `=== 2`: the first sitting never meets one.
   */
  sitting: Sitting = 1;

  constructor(
    readonly world: World,
    seed = 1967,
  ) {
    this.missionSeed = seed;
    this.rng = new Rng(seed);
    // handoff: (solids) A new file leaves out no scenery until it says which vessels it draws itself.
    world.hideScenery([]);
    this.flock = new AmbientFlock(seed);
    // handoff: (footing) The flock's birds on the wing lift over what stands in their way.
    this.flock.clearance = (e, n) => world.surfaceAt(e, n).h;
    this.ambient = this.flock.gulls;
    // (Nobody about until `init` knows which file this is.)
    this.wildlife = new Wildlife({ world, seed, file: '' });
  }

  /** Build the mission (call once, after construction). */
  init(): this {
    this.setup();
    // (fauna, O-113) The wildlife, laid out once the file's own things are where they stand.
    this.wildlife = new Wildlife({ world: this.world, seed: this.missionSeed, file: this.id, keepOff: this.wildlifeKeepsOff(), flock: this.ambient });
    for (const [id, at] of Object.entries(this.perchLooks())) {
      const p = this.perches.find((q) => q.id === id);
      if (p && at) p.look = { ...at };
    }
    return this;
  }

  /** (fauna) The file's own things, which no creature stands beside: its perches, props, people and items. */
  private wildlifeKeepsOff(): V3[] {
    return [...this.perches.map((p) => p.pos), ...this.props.map((p) => p.pos), ...this.guards.map((p) => p.pos), ...this.items.map((p) => p.pos)];
  }

  /**
   * What each perch is there to watch, by perch id (Perch.look): a gull that settles on one turns to look. Asked once,
   * after setup, so it may name the file's people where they stand. Perches that move (on a ferry, a submarine) are
   * left out: their subject would not be where it was.
   */
  protected perchLooks(): Record<string, V3 | undefined> {
    return {};
  }

  /** A prop's place, `up` above its foot (for perchLooks), or undefined if the file has no such prop. */
  protected propAt(id: string, up = 0): V3 | undefined {
    const p = this.props.find((x) => x.id === id)?.pos;
    return p ? v3(p.e, p.n, p.h + up) : undefined;
  }

  /** A guard's or a person's chest, where they stand now (for perchLooks), or undefined if the file has no such person. */
  protected chestOf(id: string): V3 | undefined {
    const p = this.guards.find((g) => g.id === id)?.pos ?? this.npcs.find((n) => n.id === id)?.pos;
    return p ? v3(p.e, p.n, p.h + 1.2) : undefined;
  }

  // ------------------------------------------------------------------ hooks for concrete missions

  protected abstract setup(): void;
  protected onStart(): void {}
  protected tick(_dt: number): void {}
  protected onItemGrabbed(_it: Item): void {}
  protected onItemDelivered(_it: Item, _d: DropPoint): void {}
  protected onFoodSecured(_it: Item, _how: string): void {}
  protected onTargetHit(_t: PoopTarget, _p: Poop): void {}
  protected onSplat(_at: V3): void {}
  /** handoff: (O-129) The gull has given its long call: a file's gulls may come to it (m1trouble.ts). */
  protected onLongCall(): void {}
  protected onTagged(_g: Guard): void {}
  protected onPerchedHook(_p: Perch): void {}
  /** G: signal (Mission 2's flock). True if it did something; otherwise the gull gives a long call. */
  protected onSignal(): boolean {
    return false;
  }
  /** The alert ladder moved from `prev` to `level`: change the level to match. */
  protected onAlertLevel(level: AlertLevelId, prev: AlertLevelId): void {
    this.director?.onAlertLevel?.(level, prev);
  }
  /** The alert ladder reached the top (once). */
  protected onAlertTop(): void {
    this.director?.onAlertTop?.();
  }
  /** A covered item had its weight knocked off. */
  protected onItemUncovered(it: Item): void {
    this.director?.onItemUncovered?.(it);
  }

  /**
   * The file's flying lessons are still on (File 1, until the gull is on the station roof): the HUD shows only what a
   * lesson needs, and any clock waits for them to end. No other file has them.
   */
  inLessons(): boolean {
    return false;
  }

  /** Seconds until the mission's clock runs out, or undefined if it has none. */
  get deadlineLeft(): number | undefined {
    return this.deadline ? Math.max(this.deadline.at - this.elapsed, 0) : undefined;
  }
  protected resultLines(): [string, number][] {
    return [];
  }
  protected remarks(): string[] {
    return [];
  }
  /** True once the operation's main goal is achieved (gates the stealth, escape and time bonuses). */
  primaryDone(): boolean {
    return this.completed;
  }

  /** (the lead, O-108) A file whose own people have its last words after the delivery (File 2's Wing): the narrator gives up its remark on the delivery. */
  readonly ownLastWords: boolean = false;

  /**
   * (beats, Y-18) The file's last words: every order it gives that is not optional is done, and it is closing by itself
   * (its last lines, a lap home, the sheet's few seconds). The HUD says to stand easy (STAND_EASY in coach.ts) and the
   * coach teaches nothing more. Never in a lost file, nor while an order that is not optional is open or still to come.
   */
  standingEasy(): boolean {
    if (!this.running || this.outcome === 'compromised') return false;
    let done = 0;
    for (const o of this.objectives) {
      if (o.optional) continue;
      if (o.state === 'active' || o.state === 'hidden') return false;
      if (o.state === 'done') done++;
    }
    return done > 0;
  }
  /**
   * handoff: (farewell, W-4) A moment of the story that the file keeps a photograph of, as it will be when it comes: the
   * photographer plans it at the Ready gate, where a print costs no play, from what is said here (photographs.ts).
   */
  moment(): Moment | undefined {
    return undefined;
  }
  /** Whether that moment has come in play (its print is due on the screen), and whether the end sheet keeps it. */
  momentDue(): boolean {
    return false;
  }
  momentKept(): boolean {
    return false;
  }
  /** A fixed view for where the gull stands now, if the file has one there (see CloseView). */
  closeView(): CloseView | undefined {
    return undefined;
  }
  /** (ninth, Z-23) The side the resting camera has gone to, kept while the mast is behind her (restAside). */
  private asideTo = 0;

  /**
   * (ninth, Z-23) How far to the right of her line of sight the resting chase camera stands (m; left below 0). On the
   * Dorothy May's wheelhouse roof, looking aft, it stood 2 m behind her on the boat's middle line: in the mast and the
   * derrick for the pots, which were drawn through her and across the picture. While the mast is behind her the camera
   * stands REST_ASIDE.out to one side of it, less as she turns away. (secondlook) File 7 alone had it, and Files 1, 3 and
   * 5 come down on the same roof to deliver, looking at the pot: every file that has the boat has it.
   */
  restAside(): number {
    const g = this.gull;
    if (g.isAirborne()) return (this.asideTo = 0);
    const boat = this.props.find((p) => p.id === 'dorothy');
    const house = boat && this.perches.find((p) => p.id === 'dorothy:wheelhouse')?.pos;
    if (!boat || !house) return 0;
    const near = g.pos.h > house.h - 0.2 && dist2d(g.pos, house) < 1.6;
    const back = g.yaw + Math.PI - boat.yaw;
    const off = Math.atan2(Math.sin(back), Math.cos(back));
    const k = near ? Math.max(0, Math.min(1, (REST_ASIDE.gone - Math.abs(off)) / (REST_ASIDE.gone - REST_ASIDE.whole))) : 0;
    if (k === 0) return (this.asideTo = 0);
    // To the side the camera already leans to, and there until she has turned right away.
    if (this.asideTo === 0) this.asideTo = off < -0.1 ? 1 : off > 0.1 ? -1 : REST_ASIDE.side;
    return this.asideTo * REST_ASIDE.out * k;
  }
  debriefText(): string {
    return '';
  }
  gradeBands(): GradeBand[] {
    return [
      [1450, 'A+', 'Distinguished Gull Cross'],
      [1250, 'A', 'Exemplary'],
      [850, 'B', 'Satisfactory'],
      [550, 'C', 'Adequate, with Reservations'],
      [0, 'D', 'Under Review'],
    ];
  }

  // ------------------------------------------------------------------ construction helpers

  spawnGull(pos: V3, yaw: number, profile?: Partial<GullProfile>): void {
    this.gull.controlsEnabled = false;
    if (profile) this.gull.setProfile(profile);
    this.gull.spawn(pos, yaw);
  }

  /** A perch; `look`, if given, is what it is there to watch (Perch.look): a gull settling on it turns to look. */
  addPerch(id: string, pos: V3, name: string, hint = '', look?: V3): Perch {
    // handoff: (footing) On what is drawn: a perch set at a cell's top is moved the few centimetres onto the roof or
    // wall top that makes it (World.standOn), so that the gull's feet are on the slates, not in the air beside them.
    const p: Perch = { id, name, hint, pos: this.world.standOn(pos.e, pos.n, pos.h), ...(look ? { look: { ...look } } : {}) };
    this.perches.push(p);
    return p;
  }

  addItem(kind: ItemKind, pos: V3, yaw = 0, label = ''): Item {
    const it = new Item(`${kind}-${++this.itemSeq}`, kind, pos, yaw, label);
    this.items.push(it);
    return it;
  }

  addDrop(id: string, pos: V3, label: string, accepts: DropPoint['accepts'], style: DropPoint['style'], radius = 2.4): DropPoint {
    const d: DropPoint = { id, label, accepts, pos: { ...pos }, radius, style, deposited: [] };
    this.drops.push(d);
    return d;
  }

  addGuard(g: Guard): Guard {
    this.guards.push(g);
    g.place();
    this.targets.push({ kind: 'guard', radius: 0.62, pos: () => v3(g.pos.e, g.pos.n, g.pos.h + 1.72), guard: g, owner: g });
    this.targets.push({ kind: 'guard', radius: 0.45, pos: () => v3(g.pos.e, g.pos.n, g.pos.h + 1.25), guard: g, owner: g });
    return g;
  }

  addTarget(t: PoopTarget): PoopTarget {
    this.targets.push(t);
    return t;
  }

  addProp(p: Prop): Prop {
    this.props.push(p);
    if (p.solids) for (const s of p.solids) this.world.addSolid(s.solid);
    return p;
  }

  /** A box solid (centre, half sizes along its own axes, yaw from east anticlockwise as world.ts). */
  box(e: number, n: number, yaw: number, hx: number, hy: number, h0: number, h1: number, tag?: string): Solid {
    return { kind: 'box', e, n, yaw, hx, hy, h0, h1, tag };
  }

  cyl(e: number, n: number, r: number, h0: number, h1: number, tag?: string): Solid {
    return { kind: 'cyl', e, n, r, h0, h1, tag };
  }

  // ------------------------------------------------------------------ objectives and messages

  addObjective(id: string, text: string, target?: Objective['target'], optional = false, state: ObjectiveState = 'active'): void {
    this.objectives.push({ id, text, target, optional, state });
  }

  objective(id: string): Objective | undefined {
    return this.objectives.find((o) => o.id === id);
  }

  objectiveState(id: string): ObjectiveState | '' {
    return this.objective(id)?.state ?? '';
  }

  setObjective(id: string, state: ObjectiveState, text?: string): void {
    const o = this.objective(id);
    if (!o) return;
    o.state = state;
    if (text) o.text = text;
  }

  completeObjective(id: string): void {
    const o = this.objective(id);
    if (!o || o.state === 'done') return;
    o.state = 'done';
    this.sfx('objective', undefined, -3);
    this.toast(`Done: ${o.text.split('[')[0]!.split('(')[0]!.trim()}`, 'good');
  }

  setObjectiveTarget(id: string, target: Objective['target']): void {
    const o = this.objective(id);
    if (o) o.target = target;
  }

  /**
   * The order that takes what is in the bill where it goes: with one of the operation's own things carried (papers, a
   * wheel, a film), the active, non-optional order whose marker stands on a drop that will take it. Undefined when the
   * bill holds nothing of the kind, or no order leads to such a drop (the marker then follows the orders as listed).
   */
  carriedOrder(): Objective | undefined {
    const it = this.beak;
    if (!it?.isMission) return undefined;
    for (const o of this.objectives) {
      if (o.state !== 'active' || o.optional || !o.target) continue;
      const t = typeof o.target === 'function' ? o.target() : o.target;
      if (t && this.drops.some((d) => this.accepts(d, it) && dist(d.pos, t) < d.radius + 1)) return o;
    }
    return undefined;
  }

  /**
   * (V-2) One of the file's own things that has been in the beak and is out of it again (dropped in a tumble, set down,
   * put back by a guard) while the
   * order that leads on is the one that wants it delivered: the marker goes back to it. Undefined with anything in the
   * beak.
   */
  strayItem(): Item | undefined {
    if (this.beak) return undefined;
    for (const o of this.objectives) {
      if (o.state !== 'active' || o.optional || !o.target) continue;
      const t = typeof o.target === 'function' ? o.target() : o.target;
      if (!t) continue;
      for (const it of this.items) {
        if (!it.isMission || !it.isGrabbable() || !this.lostFromBeak.has(it)) continue;
        if (this.drops.some((d) => this.accepts(d, it) && dist(d.pos, t) < d.radius + 1)) return it;
      }
    }
    return undefined;
  }

  /** The order to act on now (the HUD's highlighted order): what is in the bill first, then the orders as listed. */
  currentOrder(): Objective | undefined {
    return this.carriedOrder() ?? this.objectives.find((o) => o.state === 'active' && !o.optional);
  }

  /**
   * Where the HUD's marker stands: where the thing in the bill goes, if it is the operation's; otherwise the first
   * active, non-optional objective with a target.
   */
  currentTarget(): V3 | undefined {
    const carried = this.carriedOrder()?.target;
    const to = typeof carried === 'function' ? carried() : carried;
    if (to) return to;
    // (V-2) The file's own thing knocked out of the beak on the way: back to it first, not on to where it goes.
    const stray = this.strayItem();
    if (stray) return stray.pos;
    for (const o of this.objectives) {
      if (o.state !== 'active' || o.optional || !o.target) continue;
      const t = typeof o.target === 'function' ? o.target() : o.target;
      if (t) return t;
    }
    return undefined;
  }

  /**
   * A line on the radio. `priority` (story/types.ts): an urgent line interrupts, a normal one waits its turn, flavour
   * is dropped when the radio is busy and its moment has passed. Without one the controller judges by the moment.
   */
  say(speaker: string, text: string, dur = 5, priority?: Priority, moot?: () => boolean): void {
    // (U-3) A line that teaches waits here, not on the radio, while saying it now would leave more than RADIO_ROOM_S
    // of reading waiting; it goes when there is room, in turn, unless it is moot by then (its order done). Urgent lines
    // and urgent moments never wait, and colour is the message bus's to drop.
    const read = readSecs(text);
    if (
      this.running &&
      !this.completed &&
      priority !== 'urgent' &&
      priority !== 'flavour' &&
      !this.urgentMoment() &&
      (this.held.length > 0 || this.teachWaiting() + read > RADIO_ROOM_S || (!!moot && this.teachFree() > this.elapsed + MOOT_LEAD_S))
    ) {
      this.held.push({ speaker, text, dur, priority, moot });
      return;
    }
    this.air(speaker, text, dur, priority, moot);
  }

  /** When the radio will have read every line that teaches said so far, as the bus will have it (the mission's time, s). */
  protected teachFree(): number {
    this.teachWaiting();
    const q = this.teachLines;
    return q.length ? q[q.length - 1]!.end : this.elapsed;
  }

  private air(speaker: string, text: string, dur: number, priority: Priority | undefined, moot?: () => boolean): void {
    // (latefiles) The test goes with the line: one cut off on the air is not said again once its order is done.
    this.events.push({ type: 'radio', speaker, text, dur, priority, ...(moot ? { moot } : {}) });
    // When the radio will be quiet again, read at 15 characters a second one line after another (the message bus's
    // pace: src/gull/app/messages.ts), for a line that waits for a quiet radio (radioQuiet). Urgent lines interrupt.
    const read = readSecs(text);
    this.radioFree = priority === 'urgent' ? Math.max(this.radioFree, this.elapsed + read) : Math.max(this.radioFree, this.elapsed) + read;
    if (priority === 'flavour') return;
    // The bus's queue of lines that teach, as the bus will have it: an urgent line goes on at once, ahead of the rest,
    // and the line it cuts off early in its reading is heard again in full after it.
    const now = this.elapsed;
    this.teachWaiting();
    const q = this.teachLines;
    const urgent = priority === 'urgent';
    const line = { read, end: 0, urgent, moot };
    const cur = q[0];
    if (urgent && cur && !cur.urgent && cur.end - cur.read <= now) {
      const left = cur.end - now;
      q.shift();
      q.unshift(line);
      // (latefiles) Once: a line cut off a second time is not heard again (the bus's rule).
      if (left > cur.read / 3 && !cur.cut) q.splice(1, 0, { ...cur, cut: true });
      line.end = now + read;
    } else {
      let i = q.length;
      if (urgent) {
        i = cur && cur.end - cur.read <= now ? 1 : 0;
        while (i < q.length && q[i]!.urgent) i++;
      }
      q.splice(i, 0, line);
    }
    let t = now;
    for (let i = 0; i < q.length; i++) {
      const l = q[i]!;
      if (i === 0 && l.end - l.read <= now && l.end > now) t = l.end;
      else t = (l.end = t + l.read);
    }
  }

  /** Colour that keeps, waiting for a quiet radio (W-12). */
  private readonly kept: { speaker: string; text: string; dur: number; fits?: () => boolean; at: number }[] = [];
  private keptNext = 0;
  /** A lesson's prompt is on the screen and is not only a wait (the coach sets it each step): colour that keeps waits. */
  lessonShowing = false;

  /**
   * (W-12) Say a line of colour that keeps: into the next quiet radio, in turn, while it still `fits`. `first` puts it
   * at the head of those waiting (a line that belongs with the one just said).
   */
  sayKept(speaker: string, text: string, dur = 5, fits?: () => boolean, first = false): void {
    const k = { speaker, text, dur, fits, at: this.elapsed };
    if (first) this.kept.unshift(k);
    else this.kept.push(k);
  }

  /** How many lines of colour that keeps are waiting (tests). */
  get keptWaiting(): number {
    return this.kept.length;
  }

  /** Whether colour that keeps may still be said: a file says no once its thing is home (its last words are its own). */
  protected keptOpen(): boolean {
    return true;
  }

  private releaseKept(): void {
    if (this.completed || !this.keptOpen()) {
      this.kept.length = 0;
      return;
    }
    // Nothing that teaches or turns the story waits behind colour, and colour is not for a hunted gull or a lesson.
    if (this.elapsed < this.keptNext || this.held.length > 0 || this.turns.length > 0 || !this.radioQuiet()) return;
    // (Not `urgentMoment`: that is the clock's last two minutes, and File 5's clock is its whole first crossing.)
    const left = this.deadlineLeft;
    if ((left !== undefined && left < KEPT.clock) || this.alert.roused || this.inLessons() || this.lessonShowing) return;
    const k = this.kept.shift()!;
    if (this.elapsed - k.at > KEPT.life || (k.fits && !k.fits())) return;
    this.air(k.speaker, k.text, k.dur, 'flavour');
    this.keptNext = this.radioFree + KEPT.gap;
  }

  /**
   * A story beat's line as it is written (story/): colour that keeps waits for a quiet radio (`sayKept`), at the head
   * of the queue when it follows a line of its own beat that was said on the radio; any other line is said (`say`).
   */
  sayStory(lines: readonly RadioLine[], n: number, text?: string, moot?: () => boolean): void {
    const l = lines[n];
    if (!l) throw new Error(`story: no line ${n}`);
    const t = text ?? l.text;
    if (!l.keeps) {
      this.say(tagOf(l.speaker), t, 5, l.priority, moot);
      return;
    }
    const prev = lines[n - 1];
    this.sayKept(tagOf(l.speaker), t, 5, moot ? () => !moot() : undefined, !!prev && !prev.keeps && !prev.aloud);
  }

  /** Lines that teach, waiting for room on the radio (U-3). */
  private readonly held: { speaker: string; text: string; dur: number; priority?: Priority; moot?: () => boolean }[] = [];
  /** The radio's lines that teach, said and not yet read, as the bus will read them: each one's reading and end (s). */
  private readonly teachLines: { read: number; end: number; urgent: boolean; moot?: () => boolean; cut?: boolean; heard?: boolean }[] = [];

  /** Reading that teaches waiting behind the line on the air (s, at 15 characters a second), as the bus will have it. */
  teachWaiting(): number {
    const now = this.elapsed;
    const q = this.teachLines;
    while (q.length) {
      const l = q[0]!;
      // (latefiles) As the bus does: a line that was cut off goes when its turn comes, if its order is done by then.
      if (l.cut && !l.heard && l.end - l.read <= now) {
        if (l.moot?.()) {
          for (const x of q) x.end -= l.read;
          q.shift();
          continue;
        }
        l.heard = true;
      }
      if (l.end > now) break;
      q.shift();
    }
    let s = 0;
    for (const l of this.teachLines) if (l.end - l.read > now) s += l.read;
    return s;
  }

  /**
   * Tests that step the controller's message bus alone, without the file's clock: the radio is clear now, so a line
   * said next goes straight on the air.
   */
  radioCleared(): void {
    this.teachLines.length = 0;
    this.radioFree = Math.min(this.radioFree, this.elapsed);
  }

  /** Lines that teach waiting for room on the radio (tests). */
  get radioHeld(): number {
    return this.held.length;
  }

  /** The clock's last stretch (s), in which every line that teaches is urgent: the controller reads it too (momentIsUrgent). */
  get clockUrgentS(): number {
    return 125;
  }

  /** The controller makes a line urgent at such a moment (messages.ts, momentIsUrgent): it never waits here. */
  private urgentMoment(): boolean {
    const d = this.deadlineLeft;
    return (d !== undefined && d < this.clockUrgentS && !this.completed) || this.events.some((e) => (e.type === 'banner' && (e.tone === 'bad' || e.tone === 'warn')) || (e.type === 'toast' && e.tone === 'bad'));
  }

  /** Held lines go on the air as room is made, in turn; a moot one is let go. */
  private releaseHeld(): void {
    this.teachWaiting();
    while (this.held.length) {
      const h = this.held[0]!;
      if (h.moot?.()) {
        this.held.shift();
        continue;
      }
      if (this.running && !this.completed && !this.urgentMoment() && this.teachWaiting() + readSecs(h.text) > RADIO_ROOM_S) return;
      // (W-10) A line that may be moot goes on only when it will be read at once: until then it can still be let go.
      if (this.running && !this.completed && !this.urgentMoment() && h.moot && this.teachFree() > this.elapsed + MOOT_LEAD_S) return;
      this.held.shift();
      this.air(h.speaker, h.text, h.dur, h.priority, h.moot);
    }
  }

  /**
   * (V-5) The story's turns, waiting to be said: a turn is the campaign's plot in a line (File 3's list in Mother's
   * handwriting, File 5's minutes, File 6's broadcast), and the player who is steering home does not read it. Each
   * waits until the gull is on its feet or perched and the radio is quiet, or until the file ends; none is dropped.
   * (W-10) A turn may also wait for its own moment in the story (`ready`): File 3's, for the skipper to be named.
   */
  private readonly turns: { play: () => void; ready?: () => boolean }[] = [];

  /** (V-5) Say a story's turn (`play` says it) when it can be read, and not before it is `ready`: see `turns`. */
  sayTurn(play: () => void, ready?: () => boolean): void {
    this.turns.push({ play, ready });
    if (this.completed) this.flushTurns();
  }

  /** Whether a turn waits to be said. */
  turnWaiting(): boolean {
    return this.turns.length > 0;
  }

  /** handoff: (farewell) A turn said has the player's eye until then (s): a file whose turn has lines to follow moves it on. */
  protected turnRead = -1;

  /**
   * (farewell, D172) Whether a turn has the player's eye: one is being read, or waits with the gull down to read it. A
   * print does not come up beside it. (A turn the gull is flying too hard to hear holds nothing up.)
   */
  turnReading(): boolean {
    return !this.completed && (this.elapsed < this.turnRead || (this.turns.length > 0 && (this.turns[0]!.ready?.() ?? true) && this.stillToRead()));
  }

  /** The gull is on its feet or perched: a turn may be said to it. */
  private stillToRead(): boolean {
    const g = this.gull;
    return (g.mode === Mode.Ground || g.isPerched()) && g.mode !== Mode.Water;
  }

  /** Say the turn at the head of the queue now. */
  private playTurn(): void {
    this.turns.shift()!.play();
    this.turnRead = Math.max(this.turnRead, this.radioFree);
  }

  private releaseTurn(): void {
    if (this.completed) {
      this.flushTurns();
      return;
    }
    if (!this.stillToRead() || this.held.length > 0) return;
    const next = this.turns[0]!;
    if (next.ready && !next.ready()) return;
    if (this.radioQuiet()) {
      this.playTurn();
      return;
    }
    // (lastfiles, D46) Only colour between the gull and its turn: the colour goes, and the turn is said now. Nothing
    // that teaches is dropped: a line that teaches on the air or waiting still has the radio first.
    this.teachWaiting();
    if (this.teachLines.length === 0) {
      this.events.push({ type: 'colourOff' });
      this.radioFree = this.elapsed;
      this.playTurn();
    }
  }

  /** The file is over: every turn waiting is said now, in turn. */
  private flushTurns(): void {
    this.turnsFlushing = true;
    while (this.turns.length) this.turns.shift()!.play();
    this.turnsFlushing = false;
  }

  /** True while the file's end says the turns still waiting: a turn with lines to follow says them at once. */
  protected turnsFlushing = false;

  /** (U-6) When the radio's lines said so far will have been read (the mission's time, s). */
  private radioFree = 0;

  /** Whether the radio is quiet now, and has been a moment: nothing said is still being read. */
  radioQuiet(): boolean {
    return this.elapsed >= this.radioFree + 1.5;
  }

  sayOnce(key: string, speaker: string, text: string, dur = 5, priority?: Priority): void {
    if (this.said.has(key)) return;
    this.said.add(key);
    this.say(speaker, text, dur, priority);
  }

  /** The `n`th line of a story beat (story/), as written: its speaker's radio label and its priority; `%holes%` from `vars`. */
  sayLine(id: string, n = 0, vars?: Record<string, string | number>, moot?: () => boolean): void {
    // (sitting) A second sitting says its own line for this moment, or nothing.
    const lines = sittingBeat(id, this.sitting)?.lines;
    if (!lines) return;
    const l = lines[n];
    if (!l) throw new Error(`story: beat '${id}' has no line ${n}`);
    this.sayStory(lines, n, vars ? fill(l.text, vars) : l.text, moot);
  }

  sayLineOnce(key: string, id: string, n = 0, vars?: Record<string, string | number>, moot?: () => boolean): void {
    if (this.said.has(key)) return;
    this.said.add(key);
    this.sayLine(id, n, vars, moot);
  }

  /**
   * (seventh, X-10) A story line said once and at once, as an urgent line (it never waits behind teaching): for a
   * warning whose rule must be heard before the thing it warns of. Returns how long it takes to read (s), or 0 if it
   * was said before.
   */
  sayLineNow(key: string, id: string, n = 0): number {
    if (this.said.has(key)) return 0;
    this.said.add(key);
    const b = sittingBeat(id, this.sitting);
    if (!b) return 0;
    const l = b.lines[n];
    if (!l) throw new Error(`story: beat '${id}' has no line ${n}`);
    this.say(tagOf(l.speaker), l.text, 5, 'urgent');
    return readSecs(l.text);
  }

  hasSaid(key: string): boolean {
    return this.said.has(key);
  }

  toast(text: string, tone: Tone = 'info'): void {
    this.events.push({ type: 'toast', text, tone });
  }

  banner(text: string, tone: Tone, dur = 2): void {
    this.events.push({ type: 'banner', text, tone, dur });
  }

  sfx(name: string, at?: V3, gain?: number, rate?: number): void {
    this.events.push({ type: 'sfx', name, at, gain, rate });
  }

  sound(name: string, at?: V3, gain?: number): void {
    this.sfx(name, at, gain);
  }

  music(name: string): void {
    this.events.push({ type: 'music', name });
  }

  /** Run `fn` after `t` seconds of mission time (while running). */
  after(t: number, fn: () => void): void {
    this.timers.push({ t, fn });
  }

  // ------------------------------------------------------------------ main loop

  start(): void {
    this.running = true;
    this.gull.controlsEnabled = true;
    this.events.push({ type: 'loop', name: 'water', on: true, gain: -17 });
    this.onStart();
  }

  /** One fixed step. `poop` is the poop button held. */
  step(dt: number, c: GullControls, poop = false): void {
    this.updateFloating();
    // handoff: flight. The air's gusts move on with the mission's clock (world.wind, flight/wind.ts).
    this.world.tick(dt);
    // handoff: (movers) The traffic, the river's vessels and the moored boats move on (World.movers), braking for the gull.
    if (this.world.movers.all.length) this.stepMovers(dt);
    // (fauna, O-113) The wildlife, after the movers and before the gull.
    this.wildlife.step(dt, { gull: { pos: this.gull.pos, vel: this.gull.vel, onFoot: this.gull.mode === Mode.Ground }, lessons: this.inLessons() || this.lessonShowing, dark: (this.darkness() ?? 0) > 0.35 });
    // (fauna2) What any of it said, from where it is.
    for (const c of this.wildlife.calls) this.events.push({ type: 'sfx', name: c.name, at: c.at, by: c.by });
    const swipe = this.wildlife.shove;
    if (swipe && this.gull.mode === Mode.Ground) {
      // A cat: as a townsperson's shoo. No tumble, nothing dropped, and nobody's incident.
      this.gull.shove(swipe);
      this.sfx('squawk', this.gull.pos, -6, 1.25);
      this.sayLineOnce('wildlife_cat', 'common.wildlife_cat');
    }
    // handoff: m5. What moves and can be stood on moves first, carrying what rests on it; then the gull, which rides.
    this.movePlatforms(dt);
    this.carryOnPlatforms();
    this.gull.step(dt, c, this.world, this);
    if (this.world.movers.all.length) this.freeFromMovers();
    this.flock.update(dt);
    if (!this.running) {
      if (this.held.length) this.releaseHeld(); // (U-3) the file is over: what was waiting goes now, in turn
      this.stepItems(dt);
      return;
    }
    this.elapsed += dt;
    if (this.held.length) this.releaseHeld(); // (U-3) lines that teach, waiting for room on the radio
    if (this.turns.length) this.releaseTurn();
    if (this.kept.length) this.releaseKept(); // (W-12) colour that keeps, into a quiet radio
    if (poop) this.gull.poop(this);
    // A long call, if the flight model reports one of its own (G also gives one: see signal).
    const called = this.gull.events as { longCall?: boolean; call?: boolean };
    if (called.longCall || called.call) this.longCall();
    this.setDownTimer = Math.max(this.setDownTimer - dt, 0);
    if (this.grabBuffer > 0) {
      this.grabBuffer -= dt;
      if (!this.beak) {
        const it = this.findGrabbable();
        if (it) {
          this.grab(it);
          this.grabBuffer = 0;
        } else if (this.grabBuffer <= 0) this.beakMissed(); // (landfall)
      }
    }
    if (this.eatingItem && this.gull.eatingTimer <= 0) this.finishEating();
    for (const g of this.guards) g.update(dt);
    this.stepItems(dt);
    this.stepPoops(dt);
    this.stepThrown(dt);
    this.people.step(dt); // (people) food lying, and whoever comes down for it
    this.garrison.step(); // (U-6) the tank in the player's view, and Mother's line when the radio is quiet
    this.jets.step(dt); // handoff: (jets) the flock answers a pass
    this.helis.step(dt); // (helicopters) the downwash on a gull under the rotor
    this.floats.step(dt); // handoff: (floats)
    this.additions.step(); // (enrich3, D278) what may be taken from the additions, and whose it was
    this.updateTagging(dt);
    this.updateTension(dt);
    this.updateStealth(dt);
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const tm = this.timers[i]!;
      tm.t -= dt;
      if (tm.t <= 0) {
        this.timers.splice(i, 1);
        if (this.running) tm.fn();
      }
    }
    for (const n of this.npcs) {
      if (n.speech) {
        n.speech.t -= dt;
        if (n.speech.t <= 0) n.speech = undefined;
      }
    }
    this.director?.tick?.(dt);
    this.tick(dt);
    // Observers (narrator.ts): they read the step and may say something; they change nothing that is played.
    for (const w of this.watchers) w.step(dt);
    if (this.finishTimer > 0) {
      this.finishTimer -= dt;
      if (this.finishTimer <= 0) this.finish();
    }
  }

  /**
   * handoff: (movers) Move on everything that moves of itself (src/gull/game/movers.ts), telling the drivers where the
   * gull is and how; pass on what they say (a driver's horn).
   */
  protected stepMovers(dt: number): void {
    const g = this.gull;
    const mv = this.world.movers;
    // handoff: (jets) a new pass may begin only in play, and not in a file's lessons.
    const jd = mv.driver<Jets>('jets');
    if (jd) jd.allowed = this.jets.allowed();
    // (helicopters) nor a helicopter's visit; and neither begins while the other is about.
    const hd = mv.driver<Helicopters>('helicopters');
    if (hd) hd.allowed = this.helis.allowed();
    // handoff: (floats) nor the courier seaplane; she flies in the file's own wind.
    const fd = this.floats.driver;
    if (fd) {
      fd.allowed = this.floats.allowed();
      const ws = this.world.windSpec;
      const down = (((ws?.fromDeg ?? 235) + 180) * Math.PI) / 180;
      fd.wind = { e: Math.sin(down) * (ws?.speed ?? 0), n: Math.cos(down) * (ws?.speed ?? 0) };
    }
    // (the lead, O-38) The paddle steamer sails in this file: the scenery's ship lying at her buoy is left out, and
    // Mother remarks on her once, into a quiet radio, when the gull is where it can see her go.
    const sd = mv.driver<SteamerRun>('steamer');
    if (sd?.sails) {
      if (!this.hidden.includes(STEAMER_LYING)) this.hiddenVessels = [...this.hidden, STEAMER_LYING];
      if (sd.underWay && this.running && !this.completed && !this.inLessons() && !this.said.has('steamer_off') && !this.quietSky() && this.radioQuiet()) {
        const sp = sd.ship.pose;
        if (Math.hypot(sp.e - g.pos.e, sp.n - g.pos.n) < STEAMER_SEEN_M) this.sayLineOnce('steamer_off', 'steamer.off');
      }
    }
    // (the lead, O-43) The garrison's folk ensemble on the bandstand: Mother's one remark, into a quiet radio, the
    // first time the gull comes within earshot of it in a file it plays in.
    if (folkBandIn(this.id) && this.running && !this.completed && !this.inLessons() && !this.said.has('folk_band') && !this.quietSky() && this.radioQuiet()) {
      if (Math.hypot(FOLK_BAND.e - g.pos.e, FOLK_BAND.n - g.pos.n) < FOLK_BAND.heardM) this.sayLineOnce('folk_band', 'folk.band');
    }
    // (U-6) Nor does the tank set out in a file's lessons, unless its first round is brought forward (GarrisonPlay.allowed).
    const td = mv.driver<TankPatrol>('garrison');
    if (td) td.allowed = this.garrison.allowed();
    // (owner, 14 Dec 2026) and where its commander last saw the gull, for his gun.
    this.garrison.gunnery(dt);
    // (O-74) and where each battery's radar holds the gull, for its practice round.
    this.sam.watch();
    // handoff: (pushback) and the way the gull looks and what it has a clear line to: somebody answering it from down
    // the street is somebody the player can see (townsfolk.ts HAIL).
    mv.step(dt, { waterLevel: this.world.waterLevel, gull: { pos: g.pos, onFoot: g.mode === Mode.Ground, afloat: g.mode === Mode.Water, vel: g.vel, yaw: g.yaw, sees: (p) => this.world.lineOfSight(g.eye(), p) } });
    for (const ev of mv.events) {
      // handoff: (trains) a driver's own sound (the train's horn, its joints, the guard's whistle), and a radio line.
      if (ev.type === 'horn') this.sfx(ev.sound ?? 'car_horn', ev.at);
      else if (ev.type === 'line') this.sayLine(ev.line);
      // handoff: (jets) a pass's warning, its roar, a strike and the wash.
      else if (ev.type === 'jet') this.jets.onEvent(ev);
      // (helicopters) a helicopter's arrival, its blades and its downwash.
      else if (ev.type === 'heli') this.helis.onEvent(ev);
      else if (ev.type === 'float') this.floats.onEvent(ev); // handoff: (floats)
      // (O-74) a battery's practice: its siren, its round, where the round burst.
      else if (ev.type === 'sam') {
        if (this.running) this.sam.onEvent(ev);
      }
      // (people) What the town's people do about the gull: only in play.
      // handoff: (garrison) What the garrison's tank does about the gull (garrisonPlay.ts): only in play.
      else if (ev.type === 'garrison') {
        if (this.running) this.garrison.onEvent(ev);
      } else if (this.running) this.people.onEvent(ev);
    }
    // (O-74) What each practice round in the air met on its way this step, and what its passing did.
    this.sam.follow(dt);
    this.aboardTheTrain();
    this.offTheTrain();
  }

  /** (O-46) The carriage the gull is inside, whether its doors have been shut on her, and what has been said this call. */
  private inCarriage?: Mover;
  private sealedIn = false;
  private doorsWarned = false;
  private doorsWere = false;
  /** (O-46) Carried off inside the train: the file was lost to the 10.15 (the review says so). */
  carriedOff = false;

  /**
   * (O-46; the owner, 14 December 2026: "It should also be able to access the interior of the train. If it leaves with
   * the gull on board, it should lead to an end game and the need for the player to start again.") A passenger
   * vehicle standing at Kingswear's platform has its doors open (trains.ts, carriage.ts), and a gull may go in. Mother
   * says so once; with fifteen seconds to the guard's shutting them she says to get off; shut in, the gull has until
   * the train is moving, and then the file is lost: every open order fails and the review offers another go. A gull in
   * a doorway as the doors shut is put on the side of it she is nearer.
   */
  protected aboardTheTrain(): void {
    const tr = this.world.movers.driver<Trains>('trains');
    if (!tr) return;
    const g = this.gull;
    const open = tr.doorsOpen;
    if (this.doorsWere && !open && !this.completed) this.clearOfDoors(tr);
    this.doorsWere = open;
    const car = g.mode === Mode.Snap ? undefined : tr.carAt(g.pos);
    this.keepCarRoom(car);
    if (this.completed) return;
    if (!car) {
      // Out of it: by a door in time, or never in. (Shut in, there is no way out.)
      this.inCarriage = undefined;
      this.sealedIn = false;
      this.doorsWarned = false;
      return;
    }
    if (!this.inCarriage && this.running) this.sayLineOnce('trains.aboard', 'trains.aboard');
    this.inCarriage = car;
    if (!this.running) return;
    const left = tr.doorsShutIn();
    if (open && left !== undefined && left <= DOORS_WARN_S && !this.doorsWarned) {
      this.doorsWarned = true;
      this.sayLine('trains.doors_soon');
      this.banner('DOORS SHUTTING', 'warn', 3);
    }
    if (!open && !this.sealedIn) {
      this.sealedIn = true;
      this.sayLine('trains.doors_shut');
      this.banner('DOORS SHUT', 'bad', 3);
    }
    if (this.sealedIn && tr.leaving > CARRIED_OFF_AT) {
      this.carriedOff = true;
      for (const o of this.objectives) if (o.state === 'active') o.state = 'failed';
      this.sayLine('trains.carried_off');
      this.compromise(6);
    }
  }

  /** (O-46) The doors have just shut: a gull standing in a doorway is put clear of the leaf, in or out, whichever she is nearer. */
  /**
   * (O-46) The carriage the gull is in is a room of the world while she is in it, and goes where the vehicle goes: the
   * air in it is still, {flap} under its roof is a hop, and the chase camera stays inside its walls (it has windows:
   * the river is still drawn).
   */
  private readonly carRoom: Room = { id: 'carriage', name: 'the carriage', e: 0, n: 0, yaw: 0, halfLen: 0, halfWid: 0, h0: 0, h1: 0, view: true, open: true };
  private carRoomOn = false;

  private keepCarRoom(car: Mover | undefined): void {
    if (car && isCar(car.kind)) {
      Object.assign(this.carRoom, carRoom(car.kind, car.pose));
      if (!this.carRoomOn) this.world.addRoom(this.carRoom);
      this.carRoomOn = true;
    } else if (this.carRoomOn) {
      this.world.removeRoom(this.carRoom);
      this.carRoomOn = false;
    }
  }

  /** (O-46) A gull caught in something solid of the carriage she is in (a seat's back as the train starts) is put back in its gangway, not out on its roof. */
  private backInTheGangway(car: Mover): void {
    const g = this.gull;
    const kind = car.kind as CarKind;
    const plan = CARS[kind];
    const q = inCar(kind, car.pose, g.pos);
    const z = Math.max(plan.from + 0.5, Math.min(plan.to - 0.5, q.zn)) - plan.len / 2;
    g.perch = undefined;
    g.pos = v3(car.pose.e - z * Math.sin(car.pose.heading), car.pose.n - z * Math.cos(car.pose.heading), car.pose.h + CAR.floor + GULL_R + 0.02);
    g.setMode(Mode.Ground);
    g.vel = v3(car.vel.e, car.vel.n, 0);
  }

  private clearOfDoors(tr: Trains): void {
    const g = this.gull;
    for (const m of tr.movers) {
      if (!m.solid || !isCar(m.kind) || Math.hypot(g.pos.e - m.pose.e, g.pos.n - m.pose.n) > m.radius + 1) continue;
      const q = inCar(m.kind, m.pose, g.pos);
      const side = tr.platformSide(m);
      const hw = CAR.width / 2;
      const across = q.x * side;
      if (across < hw - CAR.wall - GULL_R || across > hw + GULL_R || q.y < CAR.floor - 0.3 || q.y > CAR.doorHead + GULL_R) continue;
      if (!CARS[m.kind].doors.some((d) => Math.abs(q.zn - d) < CAR.door / 2 + GULL_R)) continue;
      const to = across >= hw - CAR.wall / 2 ? hw + GULL_R + 0.05 : hw - CAR.wall - GULL_R - 0.03;
      const dx = (to - across) * side;
      g.pos = v3(g.pos.e + dx * Math.cos(m.pose.heading), g.pos.n - dx * Math.sin(m.pose.heading), g.pos.h);
      return;
    }
  }

  /**
   * handoff: (trains) A gull riding a train is put off it before it carries her out of the file (or into the tunnel,
   * which the train marks on the car: `data.alight`): up into clear air over the roof, turned for home, once a file
   * with a word from Mother. And over a footbridge rather than into it, and off before a bank the grids hold over the
   * line (trees, a cutting's side: the grids are coarse out along the river).
   */
  private readonly roofScratch: ScenerySolid[] = [];
  protected offTheTrain(): void {
    const g = this.gull;
    const m = g.mode === Mode.Ground ? g.riding?.mover : undefined;
    if (!m || m.tag !== 'train') return;
    // (O-46) Inside it, she goes where it goes: aboardTheTrain ends the file.
    if (this.inCarriage) return;
    // Something over the line just ahead: a footbridge (low) she hops up and over, going the train's way; anything
    // taller (a bank of trees, a cutting's side, as the grids have them) ends the ride as the file's edge does.
    const W = this.world;
    const sp = Math.hypot(m.vel.e, m.vel.n);
    let blocked = false;
    if (sp > 0.3) {
      const here = W.cellTop(g.pos.e, g.pos.n);
      // handoff: (station67) and a roof the grids leave out with the air under it (Kingswear's footbridge, the shed's gable),
      // when its underside is low enough to meet her: its top, as though the grids held it.
      const over = (e: number, n: number): number => {
        let top = -Infinity;
        for (const s of W.sceneryNear(e, n, 0.5, this.roofScratch)) {
          if (s.tag !== 'roof' || s.mover || !insideSolid2d(s, e, n)) continue;
          if (s.h0 < g.pos.h + GULL_R + 0.1 && s.h1 > g.pos.h - GULL_R) top = Math.max(top, s.h1);
        }
        return top;
      };
      for (let d = 1; d <= 3 + sp * 0.5; d += 0.5) {
        const pe = g.pos.e + (m.vel.e / sp) * d;
        const pn = g.pos.n + (m.vel.n / sp) * d;
        const top = Math.max(W.cellTop(pe, pn), over(pe, pn));
        if (!(top > g.pos.h && top > here + 0.5)) continue;
        if (top < g.pos.h + 4) {
          g.perch = undefined;
          g.pos = v3(g.pos.e, g.pos.n, top + GULL_R + 0.6);
          g.setMode(Mode.Air);
          g.launched = true;
          g.vel = v3(m.vel.e, m.vel.n, 2);
          return;
        }
        blocked = true;
        break;
      }
    }
    const b = W.homeBox(g.pos.e, g.pos.n);
    const edge = W.edgeRoom(g.pos.e, g.pos.n);
    if (!blocked && edge > TRAIN_OFF_M && !m.data['alight']) return;
    // Turned for home: back along the line she came by (clear: she has just come through it), or, at the file's edge,
    // towards its middle.
    const home = blocked && sp > 0.3 ? Math.atan2(-m.vel.e, -m.vel.n) : Math.atan2((b.eMin + b.eMax) / 2 - g.pos.e, (b.nMin + b.nMax) / 2 - g.pos.n);
    const top = m.topAt(g.pos.e, g.pos.n);
    g.perch = undefined;
    g.pos = v3(g.pos.e, g.pos.n, Math.max(g.pos.h, Number.isNaN(top) ? g.pos.h : top) + GULL_R + 1.2);
    g.setMode(Mode.Air);
    g.launched = true;
    g.yaw = home;
    g.flyDir = v3(Math.sin(home), Math.cos(home), 0);
    g.airSpeed = 9;
    g.vel = v3(9 * Math.sin(home), 9 * Math.cos(home), 2);
    this.sayLineOnce('trains.off_the_train', 'trains.off_the_train');
  }

  /**
   * handoff: (movers) Nobody is pinned: a gull caught inside something that moves (a car that came on as it was pushed
   * against a wall, a ferry's bow against a slip) is put up into the air above it, going its way.
   */
  protected freeFromMovers(): void {
    const g = this.gull;
    if (g.mode === Mode.Snap) return;
    const c = this.world.movers.caught(g.pos, GULL_R);
    if (!c) return;
    // (O-46) Inside a carriage there is no way out through its roof.
    if (this.inCarriage && this.inCarriage.solid && isCar(this.inCarriage.kind)) {
      this.backInTheGangway(this.inCarriage);
      return;
    }
    const v = c.mover.vel;
    g.perch = undefined;
    g.pos = v3(g.pos.e, g.pos.n, Math.max(g.pos.h, c.top) + GULL_R + 0.25);
    g.setMode(Mode.Air);
    g.vel = v3(v.e, v.n, Math.max(1.5, v.h + 1.5));
  }

  /**
   * handoff: m5. Move whatever moves and can be stood on (world.movePlatform: a ferry), once a step, before the gull.
   * Called whether or not the operation is running. The base mission has nothing that moves.
   */
  protected movePlatforms(_dt: number): void {}

  /**
   * handoff: m5. Carry what rests on a platform that moved in this step: perches, drop points, and items lying,
   * placed or delivered on it (and their homes). People are the mission's to carry (Guard.carry); the gull rides.
   */
  protected carryOnPlatforms(): void {
    const W = this.world;
    if (!W.platforms.length) return;
    // handoff: m6. A platform that turned carries what rests on it round as well (World.carried).
    const moved = W.platforms.filter((p) => W.platformMoved(p));
    if (!moved.length) return;
    const shift = (pos: V3, slack: number): void => {
      const pl = W.platformAt(pos.e, pos.n, pos.h, slack);
      if (!pl || !moved.includes(pl)) return;
      const to = W.carried(pl, pos);
      pos.e = to.e;
      pos.n = to.n;
      pos.h = to.h;
    };
    for (const p of this.perches) shift(p.pos, 0.12);
    for (const d of this.drops) shift(d.pos, 0.45);
    for (const it of this.items) {
      const resting = it.state === ItemState.Placed || it.state === ItemState.Delivered || (it.state === ItemState.Loose && !it.onWater && !it.vel.e && !it.vel.n && !it.vel.h);
      if (resting) shift(it.pos, 0.5);
      if (it.home.pos !== it.pos) shift(it.home.pos, 0.5);
    }
  }

  /**
   * handoff: m5. How far anybody can make out a gull along a line from `a` to `b` (m): the guards' sight and the
   * player's scouting both stop there. Unlimited in clear air; a mission with mist (File 5) says less.
   */
  sightLimit(_a: V3, _b: V3): number {
    return Infinity;
  }

  /** handoff: m5. The visibility the scene should draw now (m), when the mission has weather of its own (mist). */
  visibility(): number | undefined {
    return undefined;
  }

  /**
   * handoff: m6. How fast the sky's clock runs against the operation's (1: together). A file that goes from dusk into
   * dark can let the light go a little faster than the play.
   */
  skyRate = 1;

  /**
   * How fast the sun's own clock runs against the operation's, where that is not the sky's rate (which also keeps the
   * river's traffic and the lights). File 6's sun keeps the fiction's clock, so it sets during the file.
   */
  sunRate?: number;
  /** handoff: (File 9) How far behind the file's clock its drawn sun begins (s): File 9's lights are up before her sun is down. */
  sunLag?: number;

  /** handoff: m6. How dark it is for lamps and lit windows, 0 (day) to 1 (night); undefined leaves them unlit. */
  darkness(): number | undefined {
    return undefined;
  }

  /**
   * (the lead, D225) How near dark it is for an aircraft's own lights (the navigation lights, the glow in a jet
   * pipe, a helicopter's lamps), 0 to 1: the file's `darkness` where it has one. A file in daylight whose hour is the
   * evening says so here, and nothing else of the file changes (its windows and lamps keep to the daylight and to
   * `darkness`): before, the lights waited for a file after dark, the one file after dark has no aircraft, and no
   * player ever saw them.
   */
  lightsUp(): number {
    return this.darkness() ?? 0;
  }

  /**
   * handoff: m5. Scenery vessels the mission draws itself (by service name): the scene leaves its own out.
   * handoff: (solids) And the world leaves out their solids (World.hideScenery: a vessel lying still is its own group).
   */
  get hiddenVessels(): string[] {
    return this.hidden;
  }
  set hiddenVessels(v: string[]) {
    this.hidden = v;
    this.world.hideScenery(v);
  }
  private hidden: string[] = [];

  /** Floating props and their solids and perches follow the tide. */
  protected updateFloating(): void {
    const wl = this.world.waterLevel;
    for (const p of this.props) {
      if (p.float === undefined) continue;
      const h = wl + p.float;
      const dh = h - p.pos.h;
      if (Math.abs(dh) < 1e-4) continue;
      p.pos.h = h;
      for (const s of p.solids ?? []) {
        s.solid.h0 = h + s.dh0;
        s.solid.h1 = h + s.dh1;
      }
      for (const per of this.perches) if (per.id.startsWith(`${p.id}:`)) per.pos.h += dh;
      for (const d of this.drops) if (d.id.startsWith(`${p.id}:`)) d.pos.h += dh;
      for (const it of this.items) if (it.state === ItemState.Placed && it.id.startsWith(`${p.id}:`)) it.pos.h += dh;
    }
  }

  /** Where the gull holds a thing: just ahead of and below its eye. */
  beakPosition(): { pos: V3; yaw: number } {
    const g = this.gull;
    const f = g.flatDir();
    return { pos: v3(g.pos.e + f.e * 0.28, g.pos.n + f.n * 0.28, g.pos.h - (g.isAirborne() ? 0.12 : 0.02)), yaw: g.yaw };
  }

  private stepItems(dt: number): void {
    for (const it of this.items) {
      if (it.state === ItemState.Held) it.step(dt, this.world, this.beakPosition());
      else if (it.state === ItemState.CarriedByGuard) {
        const g = this.guards.find((x) => x.carrying === it);
        it.step(dt, this.world, g ? { pos: g.handPosition(), yaw: g.bodyYaw } : undefined);
      } else it.step(dt, this.world);
    }
  }

  private updateTension(dt: number): void {
    let t = 0;
    for (const g of this.guards) {
      if (g.civilian) continue;
      if (g.state === GuardState.Alert) t = 2;
      else if ((g.state === GuardState.Search || g.state === GuardState.Suspicious || g.state === GuardState.Investigate) && t < 1) t = 1;
    }
    if (t === 2) this.tensionHold = 6;
    else {
      this.tensionHold = Math.max(this.tensionHold - dt, 0);
      if (this.tensionHold > 0) t = 2;
    }
    if (t !== this.tension) {
      this.tension = t;
      this.music(t === 2 ? 'chase' : 'mission');
    }
  }

  private updateTagging(dt: number): void {
    const g = this.gull;
    if (!g.scouting) {
      this.tagProgress.clear();
      return;
    }
    const eye = g.eye();
    const fwd = g.lookDir();
    for (const gd of this.guards) {
      if (gd.tagged) continue;
      const head = gd.headPosition();
      const to = v3(head.e - eye.e, head.n - eye.n, head.h - eye.h);
      const d = Math.hypot(to.e, to.n, to.h);
      const ang = (Math.acos(Math.max(-1, Math.min(1, (to.e * fwd.e + to.n * fwd.n + to.h * fwd.h) / Math.max(d, 1e-6)))) * 180) / Math.PI;
      // handoff: m5. In mist the gull makes out a man no further than anyone else could.
      if (d > Math.min(170, this.sightLimit(eye, head)) || ang > 6 + 40 / Math.max(d, 1)) {
        this.tagProgress.delete(gd);
        continue;
      }
      if (!this.lineOfSight(eye, head)) continue;
      const p = (this.tagProgress.get(gd) ?? 0) + dt / 0.45;
      this.tagProgress.set(gd, p);
      if (p >= 1) {
        gd.tagged = true;
        this.stats.tagged++;
        this.sfx('tag', undefined, -2);
        this.toast(`TAGGED: ${gd.name}`, 'info');
        this.onTagged(gd);
      }
    }
  }

  tagProgressOf(g: Guard): number {
    return this.tagProgress.get(g) ?? 0;
  }

  // ------------------------------------------------------------------ beak slot

  /** The item a press of E would take: in range, preferring what is in front, never the thing just set down. */
  findGrabbable(): Item | undefined {
    const g = this.gull;
    const range = g.isAirborne() ? GRAB_RANGE_AIR : GRAB_RANGE_GROUND;
    let best: Item | undefined;
    let bs = Infinity;
    const p = g.pos;
    const f = g.flatDir();
    for (const it of this.items) {
      if (!it.isGrabbable()) continue;
      if (it === this.lastSetDown && this.setDownTimer > 0) continue;
      const d = dist(it.pos, p);
      if (d > range) continue;
      const fl = Math.hypot(it.pos.e - p.e, it.pos.n - p.n);
      const facing = fl > 0.05 ? ((it.pos.e - p.e) * f.e + (it.pos.n - p.n) * f.n) / fl : 1;
      const score = d - facing * 0.6;
      if (score < bs) {
        bs = score;
        best = it;
      }
    }
    return best;
  }

  /** handoff: (cove) A thing to be found by looking: never marked, named or pointed at from a distance; in reach it is offered as any other. */
  protected keepsQuiet(_it: Item): boolean {
    return false;
  }

  /** (secondlook) What a press that takes nothing is told, where a mission knows better than "Nothing in reach". */
  missNote(): string | undefined {
    return undefined;
  }

  nearestItem(maxDist: number): Item | undefined {
    let best: Item | undefined;
    let bd = maxDist;
    for (const it of this.items) {
      if (!it.isGrabbable() || this.keepsQuiet(it)) continue;
      const d = dist(this.gull.pos, it.pos);
      if (d < bd) {
        bd = d;
        best = it;
      }
    }
    return best;
  }

  accepts(d: DropPoint, it: Item): boolean {
    return d.accepts.includes(it.kind) || (it.isFood && d.accepts.includes('food'));
  }

  /** A drop point that would take the item from here: hovering above it counts (the gull lets go). */
  dropInRange(it: Item, slack = 1): DropPoint | undefined {
    const gp = this.gull.pos;
    const onFeet = !this.gull.isAirborne();
    for (const d of this.drops) {
      if (!this.accepts(d, it)) continue;
      const horiz = dist2d(gp, d.pos);
      const dy = gp.h - d.pos.h;
      if (horiz < d.radius * slack && dy > -1.5 && dy < (d.radius + 2.5) * slack) return d;
      // (V-1) On its feet beside it, on the same level: "at the nest" to anyone watching.
      if (onFeet && slack <= 1 && horiz < HAND_OVER_M && Math.abs(dy) < HAND_OVER_DH) return d;
    }
    return undefined;
  }

  /**
   * (V-2) A thing to take that the landing assist brings the gull down beside, looked at as the marker is: where it is
   * (`mark`) and where the gull stands to take it (`place`): the file's own thing gone astray (strayItem), or the
   * one the marker is on; File 1 stands the gull on the table beside its dispatch.
   */
  snatchPlace(from: V3): SnatchPlace | undefined {
    // The thing the marker stands on: one astray, or the order's own (File 3's tin once the lid is up).
    let it = this.strayItem();
    const t = it ? undefined : this.currentTarget();
    if (t) it = this.items.find((x) => x.isMission && x.isGrabbable() && dist(x.pos, t) < 0.5);
    if (!it) return undefined;
    // Beside it, on the side the gull comes from, within a beak's reach; or on it, if there is nothing to stand on there.
    const flat = Math.max(dist2d(from, it.pos), 1e-3);
    const near = (k: number) => {
      const e = it.pos.e + ((from.e - it.pos.e) / flat) * k;
      const n = it.pos.n + ((from.n - it.pos.n) / flat) * k;
      const foot = this.world.supportUnder(v3(e, n, it.pos.h + 0.5), GULL_R).h;
      return Number.isFinite(foot) && foot <= it.pos.h + 0.1 && foot > it.pos.h - 0.6 ? v3(e, n, foot) : undefined;
    };
    const at = near(0.6) ?? near(0);
    return { mark: it.pos, place: at && { id: 'drop:take', name: it.name, hint: '', pos: at } };
  }

  /** (V-1) Whether a drop would take what it accepts now (File 5's circle only mid-river): the landing assist's test. */
  dropTakesNow(_d: DropPoint): boolean {
    return true;
  }

  /**
   * (V-1) The drop the order on hand wants what is in the beak taken to (carriedOrder's), if there is one: the place
   * the marker stands on.
   */
  wantedDrop(): DropPoint | undefined {
    const it = this.beak;
    const o = this.carriedOrder();
    if (!it || !o?.target) return undefined;
    const t = typeof o.target === 'function' ? o.target() : o.target;
    if (!t) return undefined;
    let best: DropPoint | undefined;
    let bd = Infinity;
    for (const d of this.drops) {
      if (!this.accepts(d, it)) continue;
      const k = dist(d.pos, t);
      if (k < d.radius + 1 && k < bd) {
        bd = k;
        best = d;
      }
    }
    return best;
  }

  /**
   * (V-1) Where a gull stands to hand over at a drop: a perch on the drop itself (a nest's own); else what is drawn at
   * the drop (a stand-in perch on the deck by a pot, in a chalk circle); else the nearest perch from which the drop
   * takes it (a wheelhouse over a pot).
   */
  standingPlace(d: DropPoint): Perch | undefined {
    const on = this.perches.find((p) => dist2d(p.pos, d.pos) < 1 && Math.abs(p.pos.h - d.pos.h) < 1);
    if (on) return on;
    const foot = this.world.supportUnder(v3(d.pos.e, d.pos.n, d.pos.h + 0.5), GULL_R).h;
    if (Number.isFinite(foot) && foot >= d.pos.h - 1.4 && foot <= d.pos.h + 0.6) return { id: `drop:${d.id}`, name: d.label.charAt(0).toUpperCase() + d.label.slice(1), hint: '', pos: v3(d.pos.e, d.pos.n, foot) };
    let best: Perch | undefined;
    let bd = Infinity;
    for (const p of this.perches) {
      const horiz = dist2d(p.pos, d.pos);
      const dy = p.pos.h + GULL_R + 0.03 - d.pos.h;
      const takes = (horiz < d.radius && dy > -1.5 && dy < d.radius + 2.5) || (horiz < HAND_OVER_M && Math.abs(dy) < HAND_OVER_DH);
      if (!takes) continue;
      const k = Math.hypot(horiz, dy);
      if (k < bd) {
        bd = k;
        best = p;
      }
    }
    return best;
  }

  /** E: snatch, set down, deliver. */
  interact(): void {
    if (!this.running || this.eatingItem) return;
    const it = this.beak;
    const since = this.elapsed - this.pressedAt;
    this.pressedAt = this.elapsed;
    if (it) {
      const dp = this.dropInRange(it);
      if (dp) {
        this.deliver(it, dp);
        return;
      }
      const near = this.dropInRange(it, 2.2);
      if (near && it.isMission) {
        this.toast(`Closer — right over ${near.label}`, 'warn');
        return;
      }
      // (V-1) Beside where it is wanted, a press means "hand it over", never "drop it here".
      const wanted = it.isMission ? this.wantedDrop() : undefined;
      if (wanted && dist2d(this.gull.pos, wanted.pos) < DELIVERY_REACH) {
        this.toast(`Closer. Walk up to ${wanted.label}.`, 'warn');
        return;
      }
      // (landfall, O-128 1b) The second of two quick presses is never "drop it" (miss.ts).
      if (meansSetDown(this.elapsed - this.grabbedAt, since)) this.putDown(it);
      return;
    }
    const g = this.findGrabbable();
    if (g) this.grab(g);
    else {
      this.grabBuffer = 0.45;
      if (this.elapsed - this.missedAt >= MISS_GAP_S) this.gull.peck(); // the reach for it, at once
    }
  }

  /**
   * (landfall, O-128 1b) The press has taken nothing, and its short wait is over: the beak is heard to close on air,
   * once a second at most, and a word says how far the nearest thing is and which way. Not a word about the thing just
   * put down, nor in a tumble.
   */
  private beakMissed(): void {
    if (this.elapsed - this.missedAt < MISS_GAP_S || this.gull.mode === Mode.Tumble) return;
    this.missedAt = this.elapsed;
    this.sfx('snap', undefined, -4);
    if (this.setDownTimer > 0 || this.elapsed - this.missToldAt < MISS_WORDS_S) return;
    this.missToldAt = this.elapsed;
    this.toast(missWords(this), 'info');
  }

  private grab(it: Item): void {
    if (this.beak) return;
    if (it.covered) {
      // Something has been put on it: the first pull only knocks that off, and it does not fall quietly.
      it.covered = false;
      this.sfx('bonk', it.pos, -2, 1.5);
      this.toast(`Knocked the weight off ${theName(it.name)}. Again, to take it.`, 'warn');
      this.emitNoise(it.pos, 14, 'clatter');
      this.onItemUncovered(it);
      return;
    }
    if (it.watched) this.thievingTimer = 6;
    const wasLoose = it.state === ItemState.Loose;
    it.hold();
    this.lostFromBeak.delete(it);
    this.beak = it;
    this.grabbedAt = this.elapsed;
    this.sfx('grab', undefined, -2);
    if (it.isFood) this.toast(`Snatched: ${it.name}`, 'food');
    else this.toast(`${wasLoose ? 'Recovered' : 'Got it'}: ${it.name}`, 'good');
    this.onItemGrabbed(it);
  }

  private putDown(it: Item): void {
    this.beak = undefined;
    it.drop(scale(this.gull.vel, 0.5));
    this.lastSetDown = it;
    this.setDownTimer = 1.5;
    if (it.isMission) this.stats.itemsSetDown++;
    this.sfx('grab', undefined, -6, 0.8);
    this.toast(`Set down: ${it.name}`, 'info');
  }

  private deliver(it: Item, d: DropPoint): void {
    this.beak = undefined;
    it.deliverTo(v3(d.pos.e + (d.deposited.length % 3) * 0.08 - 0.08, d.pos.n, d.pos.h + 0.1 + d.deposited.length * 0.03));
    d.deposited.push(it);
    if (it.isFood) {
      this.sfx('gulp', undefined, -4, 1.3);
      this.awardFood(it, 'stashed');
    } else {
      this.sfx('deliver', undefined, -1);
      if (this.guardTension() >= 2) this.stats.cleanEscape = false;
      this.onItemDelivered(it, d);
    }
  }

  /** F: eat what is in the beak. */
  eat(): void {
    if (!this.running || this.eatingItem) return;
    const it = this.beak;
    if (!it) {
      this.toast('Nothing in your beak.', 'info');
      return;
    }
    if (it.isMission) {
      this.sayLineOnce(`eat_paper_${it.kind}`, 'common.eat_paper', 0, { item: theName(it.name) });
      return;
    }
    // A thing that is neither papers nor food (a sardine-tin lid): carried, not eaten.
    if (!it.isFood) {
      const the = theName(it.name);
      this.toast(`${the.charAt(0).toUpperCase()}${the.slice(1)} is not food.`, 'info');
      return;
    }
    this.eatingItem = it;
    this.gull.eatingTimer = 0.9;
    this.sfx('gulp', undefined, -2);
  }

  get eating(): boolean {
    return !!this.eatingItem;
  }

  private finishEating(): void {
    const it = this.eatingItem!;
    this.eatingItem = undefined;
    if (this.beak === it) this.beak = undefined;
    it.consume();
    this.gull.refillPayload();
    this.awardFood(it, 'eaten');
  }

  private awardFood(it: Item, how: 'eaten' | 'stashed'): void {
    const pantry = how === 'stashed' ? Math.round(it.food * 0.5) : 0;
    this.stats.food.push({ kind: it.kind, name: it.name, points: it.food, bonus: it.bonus, bonusName: it.bonusName, how, pantry });
    this.toast(`+${it.food} FOOD — ${it.name} ${how}`, 'food');
    if (it.bonus > 0) this.toast(`+${it.bonus} ${it.bonusName.toUpperCase()}`, 'food'); // (review 6 W-16) Section G does not shout
    if (pantry > 0) this.toast(`+${pantry} RESISTANCE PANTRY`, 'food');
    this.onFoodSecured(it, how);
  }

  foodTotal(): number {
    return this.stats.food.reduce((a, f) => a + f.points + f.bonus + f.pantry, 0);
  }

  /**
   * Knocked by a guard or a thrown cap: tumble and drop what you carry. handoff: (jets) `cap` false: by something else
   * (an aircraft), which the review does not count as headwear.
   */
  knockGull(_from: V3, dir: V3, strength: number, cap = true): void {
    this.gull.knock(dir, strength);
    if (cap) this.stats.knocked++;
    const it = this.beak;
    if (it) {
      this.beak = undefined;
      if (this.eatingItem === it) this.eatingItem = undefined;
      const l = Math.hypot(dir.e, dir.n, dir.h) || 1;
      it.drop(v3((dir.e / l) * 2, (dir.n / l) * 2, (dir.h / l) * 2 + 2));
      this.lostFromBeak.add(it);
      this.toast(`Dropped: ${it.name}`, 'bad');
      // (finish) Once in a spell, and no longer urgent: knocked twice in four seconds, Mother said it twice over the
      // sighting's own urgent lines, and the radio backed up behind them (openings.test.ts).
      // When the radio is already full (a sighting's lines), the red toast says it alone.
      const text = beat('common.dropped').lines[0]!.text;
      if (it.isMission && this.elapsed - this.droppedSaidAt >= DROPPED_SPELL_S && this.teachWaiting() + readSecs(text) <= RADIO_ROOM_S) {
        this.droppedSaidAt = this.elapsed;
        this.sayLine('common.dropped', 0, undefined, () => this.beak === it);
      }
    }
  }

  /** When Mother last said "You've dropped it" (the mission's time). */
  private droppedSaidAt = -Infinity;

  spawnThrown(_g: Guard, from: V3): void {
    const g = this.gull;
    const spd = 15;
    const t = dist(from, g.pos) / spd;
    const aim = add(g.pos, scale(g.vel, t * 0.6));
    const tt = Math.max(t, 0.1);
    const vel = v3((aim.e - from.e) / tt, (aim.n - from.n) / tt, (aim.h - from.h) / tt + 0.5 * 9.8 * t);
    this.thrown.push({ pos: { ...from }, vel, life: 3, spin: 0, landed: false });
  }

  private stepThrown(dt: number): void {
    for (let i = this.thrown.length - 1; i >= 0; i--) {
      const t = this.thrown[i]!;
      t.life -= dt;
      if (t.life <= 0) {
        this.thrown.splice(i, 1);
        continue;
      }
      if (t.landed) continue;
      const from = t.pos;
      t.vel.h -= 9.8 * dt;
      const to = add(from, scale(t.vel, dt));
      t.spin += 14 * dt;
      const cp = closestOnSegment(this.gull.pos, from, to);
      // (people) A townsperson's: a buffet, never a tumble; food lies where it lands (townsfolkPlay.ts).
      if (t.what) {
        if (this.people.hits(t, cp)) {
          this.thrown.splice(i, 1);
          continue;
        }
        const down = this.world.raycast(from, to);
        if (down) {
          t.pos = down.point;
          t.landed = true;
          t.life = Math.min(t.life, 3);
          if (this.people.landed(t, down.point)) this.thrown.splice(i, 1);
          continue;
        }
        t.pos = to;
        continue;
      }
      if (dist(cp, this.gull.pos) < 0.75 && this.gull.mode !== Mode.Tumble) {
        this.thrown.splice(i, 1);
        this.sfx('bonk', this.gull.pos, 2, 0.8);
        this.knockGull(from, t.vel, 5);
        // (shakedown) About the cap that has just landed: it was said 8 s later, in clear air, behind the sighting's own lines.
        const hitAt = this.elapsed;
        this.sayLineOnce('cap_hit', 'common.cap_hit', 0, undefined, () => this.elapsed - hitAt > CAP_FRESH_S);
        continue;
      }
      const hit = this.world.raycast(from, to);
      if (hit) {
        t.pos = hit.point;
        t.landed = true;
        t.life = Math.min(t.life, 4);
        continue;
      }
      t.pos = to;
    }
  }

  // ------------------------------------------------------------------ poop

  spawnPoop(pos: V3, vel: V3, fromFlock = false): void {
    this.poops.push({ pos: { ...pos }, vel: { ...vel }, releaseH: pos.h, fromFlock, life: 6 });
    if (!fromFlock) this.stats.drops++;
  }

  private stepPoops(dt: number): void {
    for (let i = this.poops.length - 1; i >= 0; i--) {
      const p = this.poops[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        this.poops.splice(i, 1);
        continue;
      }
      const from = p.pos;
      // handoff: flight. Drops fall through the wind exactly as the gull predicts them (flight/drop.ts).
      const { p: to, v: nv } = dropStep(this.world, from, p.vel, dt);
      p.vel = nv;
      const target = this.poopTargetOnSegment(from, to);
      if (target) {
        this.poops.splice(i, 1);
        this.onPoopHit(p, target, to);
        continue;
      }
      const hit = this.world.raycast(from, to);
      if (hit) {
        this.poops.splice(i, 1);
        this.onPoopSplat(p, hit.point, hit.normal, hit.water);
        continue;
      }
      p.pos = to;
    }
  }

  poopTargetOnSegment(from: V3, to: V3): PoopTarget | undefined {
    return this.poopTargetAt(from, to, 0)?.target;
  }

  /**
   * The first target a drop moving from `from` to `to` would hit `lead` seconds from now: a moving target is tested
   * where it will be by then.
   */
  poopTargetAt(from: V3, to: V3, lead: number): { target: PoopTarget; pos: V3 } | undefined {
    for (const t of this.targets) {
      if (t.active && !t.active()) continue;
      let c = t.pos();
      if (lead > 0 && t.vel) c = add(c, scale(t.vel(), lead));
      if (dist(closestOnSegment(c, from, to), c) <= t.radius) return { target: t, pos: c };
    }
    return undefined;
  }

  /** Where a drop released now would land, and whether that is on a target: the HUD's marker. */
  dropPrediction(lead = 0): { point: V3; onTarget: boolean } | undefined {
    return this.gull.predictDrop(this.world, (a, b, t) => this.poopTargetAt(a, b, t + lead)?.pos, lead);
  }

  /** What a hit on this target is counted against: repeats on one target are worth less each time. */
  targetKey(t: PoopTarget): string {
    if (t.kind === 'guard' && t.guard) return t.guard.id;
    if (t.kind === 'tea') return `tea:${t.guard?.id ?? ''}`;
    return (t.owner as { id?: string } | undefined)?.id ?? t.kind;
  }

  private onPoopHit(p: Poop, t: PoopTarget, at: V3): void {
    if (p.fromFlock) this.stats.flockHits++;
    else {
      this.stats.hits++;
      this.stats.targetHits[t.kind] = (this.stats.targetHits[t.kind] ?? 0) + 1;
      const key = this.targetKey(t);
      const n = (this.stats.hitsByTarget[key] = (this.stats.hitsByTarget[key] ?? 0) + 1);
      const fall = p.releaseH - at.h;
      this.stats.longestFall = Math.max(this.stats.longestFall, fall);
      if (fall > 15) {
        this.stats.longDrops++;
        if (n === 1) this.stats.longFirstHits++;
        this.toast(`LONG DROP (${Math.floor(fall)} m)`, 'good');
      }
    }
    this.sfx('splat', at, 2, 0.9 + this.rng.next() * 0.2);
    this.events.push({ type: 'splat', at, normal: v3(0, 0, 1), size: 0.55, guard: t.guard?.id });
    if (t.kind === 'guard' && t.guard) {
      if (!p.fromFlock) {
        this.stats.guardHits++;
        this.stats.watcherHits++;
        this.toast(`DIRECT HIT — ${t.guard.name.toUpperCase()}`, 'good');
      }
      t.guard.onPooped('uniform', !p.fromFlock);
    } else if (t.kind === 'tea') {
      if (!p.fromFlock) {
        this.stats.teaHits++;
        this.stats.watcherHits++;
        this.toast('TEA COMPROMISED', 'good');
      }
      this.sfx('tea', at, 0);
      if (t.guard) t.guard.onPooped('tea', !p.fromFlock);
    }
    this.onTargetHit(t, p);
  }

  private onPoopSplat(p: Poop, at: V3, normal: V3, water: boolean): void {
    this.sfx(water ? 'plop' : 'splat', at, -4, 0.9 + this.rng.next() * 0.3);
    if (!water) this.events.push({ type: 'splat', at, normal, size: 0.4 });
    for (const g of this.guards) {
      if (dist(g.pos, at) < 3.2) {
        if (!p.fromFlock) this.stats.nearMisses++;
        g.onNearMiss(at);
      }
    }
    this.onSplat(at);
    if (!water) this.people.splat(at); // (people) a townsperson under it answers
    if (!water) this.garrison.splat(at); // handoff: (garrison) on the garrison's tank, an incident with a form number
    if (!water) this.additions.splat(at, !p.fromFlock); // (D284) on the Premier's bust, a wash that was not on the timetable
  }

  // ------------------------------------------------------------------ perception rules shared by all guards

  lineOfSight(a: V3, b: V3): boolean {
    return this.world.lineOfSight(a, b);
  }

  /**
   * How interesting the gull is to a guard right now (0 = just a gull): its conspicuousness as he would judge it, on
   * the guards' scale (papers 1.4). Below BENEATH_NOTICE he does not give it a thought.
   */
  noteworthiness(g: Guard, d: number): number {
    if (g.civilian) return this.civilianInterest(g, d);
    const c = this.conspicuousnessFor(g, d).value;
    return c < BENEATH_NOTICE ? 0 : c * NOTE_PER_CONSPICUOUS;
  }

  /** A civilian minds her own goods and nothing else: a gull at them, or away with them, or under her feet. */
  private civilianInterest(g: Guard, d: number): number {
    const hers = g.guardedItem;
    if (hers && this.beak === hers) return 1.2;
    if (hers && hers.state === ItemState.Placed && dist(this.gull.pos, hers.pos) < 2.2) return 0.75;
    return d < 2.2 ? 0.42 : 0;
  }

  /** How conspicuous the gull is to this guard, `d` metres off: the general facts, and how he is placed. */
  conspicuousnessFor(g: Guard, d: number): Conspicuousness {
    return conspicuousness(this.gullFacts(g, d));
  }

  /** What the gull is doing, as plain facts for conspicuous.ts; with a guard, as he would judge it. */
  gullFacts(guard?: Guard, d = Infinity): GullFacts {
    const gull = this.gull;
    const gp = gull.pos;
    const it = this.beak;
    const airborne = gull.isAirborne();
    let inCordon = false;
    let hovering = false;
    let zoneLabel = 'the table';
    for (const z of this.restricted) {
      const flat = dist2d(gp, z);
      const top = z.h + z.height;
      if (flat < z.radius && gp.h < top) {
        inCordon = true;
        zoneLabel = z.label ?? zoneLabel;
      } else if (!inCordon && gull.mode === Mode.Air && gull.speed() < HOVER_SPEED && flat < z.radius + 2 && gp.h >= top && gp.h < top + HOVER_ABOVE) {
        hovering = true;
        zoneLabel = z.label ?? zoneLabel;
      }
    }
    let thieving = this.thievingTimer > 0;
    if (!thieving) for (const f of this.items) if (f.watched && f.state === ItemState.Placed && dist(gp, f.pos) < 2.2) thieving = true;
    let staring = false;
    if (guard && gull.scouting && d < STARE_DIST) {
      const head = guard.headPosition();
      const eye = gull.eye();
      const look = gull.lookDir();
      const l = Math.max(dist(head, eye), 1e-6);
      staring = ((head.e - eye.e) * look.e + (head.n - eye.n) * look.n + (head.h - eye.h) * look.h) / l > Math.cos((10 * Math.PI) / 180);
    }
    return {
      papers: !!it?.isMission,
      carrying: it?.isMission ? it.carried : undefined,
      inCordon,
      hovering,
      zoneLabel,
      airborne,
      settled: !airborne && gull.speed() < 0.6,
      speed: gull.speed(),
      loiter: this.loiter,
      thieving,
      food: !!it?.isFood,
      calling: this.callHeat,
      company: this.company,
      guardDist: guard ? d : undefined,
      staring,
      guardLabel: guard?.label,
    };
  }

  /** The garrison (not the baker): the people the alert ladder and the stealth score are about, on duty or off. */
  soldiers(): Guard[] {
    return this.guards.filter((g) => !g.civilian);
  }

  guardTension(): number {
    return this.guards.some((g) => !g.civilian && (g.state === GuardState.Alert || g.state === GuardState.Search)) ? 2 : 0;
  }

  /** Is the gull near something a soldier is there to guard: a cordon, or the man himself? */
  private nearGuarded(): boolean {
    const gp = this.gull.pos;
    for (const z of this.restricted) if (Math.hypot(gp.e - z.e, gp.n - z.n, gp.h - (z.h + 1)) < LOITER_NEAR_ZONE) return true;
    for (const g of this.guards) if (!g.civilian && !g.offDuty && dist(gp, g.pos) < LOITER_NEAR_GUARD) return true;
    return false;
  }

  /** Each step: the gull's cover and conspicuousness, who is noticing, sounds, and the alert ladder. */
  private updateStealth(dt: number): void {
    const gull = this.gull;
    const airborne = gull.isAirborne();
    this.company = this.flock.companyOf(gull.pos, airborne);
    const settled = !airborne && gull.speed() < 0.6;
    if (settled && this.company === 0 && this.nearGuarded()) this.loiter += dt;
    else this.loiter = Math.max(this.loiter - 4 * dt, 0);
    this.callHeat = Math.max(this.callHeat - dt / 4, 0);
    this.callCooldown = Math.max(this.callCooldown - dt, 0);
    this.thievingTimer = Math.max(this.thievingTimer - dt, 0);
    this.noiseRadius = FLAP_HEARING * gullNoise(gull);
    for (let i = this.noises.length - 1; i >= 0; i--) {
      const n = this.noises[i]!;
      n.age += dt;
      if (n.age > 1.6) this.noises.splice(i, 1);
    }
    // For the HUD: as the soldier who would think worst of it sees it, or as nobody does.
    let worst = conspicuousness(this.gullFacts());
    const view = gull.yaw;
    const noticers: Noticer[] = [];
    let stirred = false;
    for (const g of this.guards) {
      const d = dist(g.headPosition(), gull.eye());
      if (!g.civilian && !g.offDuty && d < 40) {
        const c = this.conspicuousnessFor(g, d);
        if (c.value > worst.value) worst = c;
      }
      const st = g.state;
      const roused = st === GuardState.Suspicious || st === GuardState.Investigate || st === GuardState.Alert || st === GuardState.Search;
      if (!g.civilian && (roused || g.noticing)) stirred = true;
      if (d > 120) continue;
      const bearing = Math.atan2(g.pos.e - gull.pos.e, g.pos.n - gull.pos.n);
      const rel = Math.atan2(Math.sin(bearing - view), Math.cos(bearing - view));
      const strength = roused || g.noticing ? Math.max(g.suspicion / 100, g.noticing ? 0.08 : 0) : 0;
      noticers.push({ id: g.id, name: g.name, bearing, relBearing: rel, distance: d, strength: Math.min(strength, 1), sees: g.seesGull, noticing: g.noticing, state: g.stateName, civilian: g.civilian });
    }
    this.noticers = noticers;
    this.conspicuousness = worst.value;
    this.conspicuousReason = worst.reason;
    const prev = this.alert.level;
    // (review 9, Z-2) "The job is done. Stand easy" stood beside "ALERT: ALARMED" for 54 s, with caps being thrown.
    const easy = this.standingEasy();
    if (easy !== this.alert.stood) {
      this.alert.standDown(easy);
      for (const g of this.guards) if (!g.civilian) g.standDown(easy);
    }
    const now = this.alert.update(dt, stirred && !easy);
    if (now !== prev) this.alertChanged(prev, now);
    this.danger.step(this);
  }

  /** A word for the conspicuousness now: 'just a gull', 'odd', 'conspicuous' or 'very conspicuous'. */
  get conspicuousLevel(): string {
    return conspicuousLevel(this.conspicuousness);
  }

  /** The guards who are taking an interest now, strongest first. */
  noticing(): Noticer[] {
    return this.noticers.filter((n) => n.strength > 0).sort((a, b) => b.strength - a.strength);
  }

  // ------------------------------------------------------------------ the alert ladder, and sounds

  /** An incident for the alert ladder. */
  raiseAlert(kind: AlertIncident, add: number): void {
    const prev = this.alert.level;
    const now = this.alert.raise(kind, add, this.elapsed);
    if (now !== prev) this.alertChanged(prev, now);
    if (this.alert.toppedOut && !this.topHandled) {
      this.topHandled = true;
      this.onAlertTop();
    }
  }

  private alertChanged(prev: AlertLevelId, now: AlertLevelId): void {
    this.stats.alertPeak = this.alert.peak;
    for (const g of this.guards) if (!g.civilian) g.vigilance = now;
    if (now > prev) {
      this.events.push({ type: 'banner', text: `ALERT: ${ALERT_LEVEL_NAMES[now].toUpperCase()}`, tone: now >= 2 ? 'bad' : 'warn', dur: 2.2, rung: true });
      // handoff: (sound) each rung's own cue, up and down, is played by the soundscape (soundscape.ts SoundWatch).
      // The last rung before the top: Mother warns, once a climb (alert.ts: one incident, one rung).
      // Its other lines (what the level does about it) are said the first time only.
      const id = this.alarmedBeat;
      if (now === AlertLevel.Alarmed && !this.alert.toppedOut && id && hasBeat(id)) {
        this.sayLine(id);
        for (let i = 1; i < beat(id).lines.length; i++) if (this.alarmedLineApplies(i)) this.sayLineOnce(`${id}:${i}`, id, i);
      }
    } else this.events.push({ type: 'toast', text: `Alert: ${ALERT_LEVEL_NAMES[now]}`, tone: 'info', ...(now > AlertLevel.Calm ? { rung: true as const } : {}) });
    this.onAlertLevel(now, prev);
  }

  /**
   * The story beat with Mother's warning, said when the ladder reaches "alarmed", the last rung before the top
   * (alert.ts: one incident, one rung). Each file sets its own in `setup` (`'m1.alarmed'`).
   */
  protected alarmedBeat: string | undefined;

  /** (finish) Whether the alarmed beat's line `i` (after the warning) applies now: File 1's mug, only on a dispatch on its table. */
  protected alarmedLineApplies(_i: number): boolean {
    return true;
  }

  /**
   * The review reminds an operative who ate nothing that lunch is not optional. Not at supper or breakfast, and not in
   * File 6, where eating nothing is an objective: those files turn it off in `setup`.
   */
  protected lunchExpected = true;

  /**
   * Someone made a sound at `at` that carries `radius` metres: every guard in earshot (but not `source`) hears it
   * (Guard.hearNoise). Returns how many it reached.
   */
  emitNoise(at: V3, radius: number, kind: NoiseKind, source?: Guard): number {
    this.noises.push({ at: { ...at }, radius, kind, age: 0 });
    let heard = 0;
    for (const g of this.guards) {
      if (g === source || dist(g.pos, at) > radius) continue;
      if (g.hearNoise(at, kind)) heard++;
    }
    return heard;
  }

  /**
   * The gull's long call: head back, the whole harbour hears it. Gulls nearby answer, and the flighty ones go up;
   * soldiers in earshot look up at the caller, and their round waits while they do. It turns heads, and it costs: for
   * a few seconds the caller is the most noticeable gull in Dartmouth.
   */
  longCall(): void {
    if (!this.running || this.callCooldown > 0) return;
    this.callCooldown = 1.2;
    this.stats.calls++;
    this.callHeat = 1;
    // (the lead, O-78) Called into a quiet spell it is the long call whole (head down, then up, kyow after kyow:
    // agent foley's model); called again while that still rings, the three kyows alone.
    const whole = this.elapsed - this.calledAt >= LONG_CALL_GAP_S;
    this.calledAt = this.elapsed;
    this.sfx(whole ? 'long_call' : 'squawk', undefined, -2, 0.95 + ((this.stats.calls * 7) % 15) / 100);
    this.flock.answerCall(this.gull.pos, 40);
    if (this.emitNoise(this.gull.pos, 25, 'call') > 0) this.raiseAlert('call', HEAT.call);
    this.onLongCall();
  }

  // ------------------------------------------------------------------ guard callbacks

  onGuardAlert(g: Guard): void {
    if (g.civilian) {
      // She has no whistle; she has lungs. The nearest soldier comes to see what the matter is.
      this.stats.shouts++;
      this.sfx('huh', g.headPosition(), 4, 0.7);
      this.raiseAlert('shout', HEAT.shout);
      this.emitNoise(g.headPosition(), 32, 'shout', g);
      return;
    }
    this.stats.spotted++;
    // One incident, one rung (alert.ts): a second man sure of it in the same few seconds is counted, and whistles,
    // but the player has already been told.
    if (!this.alert.hasHad('spotted', this.elapsed)) {
      this.banner('SPOTTED', 'bad', 2);
      this.sfx('alert', undefined, -4);
    }
    if (this.beak?.isMission) {
      this.stats.carryingSeen = true;
      this.stats.cleanEscape = false;
    }
    if (this.stats.spotted === 1) this.sayLine('common.spotted', 0, { who: g.name });
    this.raiseAlert('spotted', HEAT.spotted);
    // His whistle carries: the next man is on edge, and looks.
    this.emitNoise(g.headPosition(), 32, 'whistle', g);
  }

  onGuardState(g: Guard, prev: GuardStateId, now: GuardStateId): void {
    if (g.civilian) return;
    if (prev === GuardState.Alert && now === GuardState.Search) {
      this.banner('LINE OF SIGHT BROKEN', 'warn', 2);
      this.sfx('lost', undefined, -4);
      this.sayLineOnce('lost_1', 'common.lost');
    } else if (prev === GuardState.Search && now === GuardState.Return) this.toast(`${g.name} gave up the search`, 'good');
    else if (now === GuardState.Suspicious && (prev === GuardState.Routine || prev === GuardState.Return || prev === GuardState.Distracted)) {
      if (!this.alert.hasHad('question', this.elapsed) && !this.alert.hasHad('spotted', this.elapsed)) this.events.push({ type: 'banner', text: 'SUSPICIOUS', tone: 'warn', dur: 1.2, rung: true });
      this.stats.questions++;
      this.raiseAlert('question', HEAT.question);
    }
  }

  onTheftDiscovered(g: Guard): void {
    const first = !this.stats.theftDiscovered;
    this.stats.theftDiscovered = true;
    for (const o of this.guards) if (!o.civilian && o.guardedItem === g.guardedItem) o.discoveredTheft = true;
    if (!first) return;
    this.banner('THEFT DISCOVERED', 'warn', 2.5);
    // (secondlook) "Any gull near will draw the eye" is no use to a gull on the wing with it, on its way home: the banner tells it.
    if (!this.quietSky() || (!this.gull.isAirborne() && dist2d(g.pos, this.gull.pos) < THEFT_TOLD_M)) this.sayLine('common.theft', 0, { who: g.name });
    this.raiseAlert('theft', HEAT.theft);
  }

  onItemRecovered(_g: Guard): void {
    this.stats.recoveredByGuard++;
    this.sayLine('common.recovered');
    this.raiseAlert('recovered', HEAT.recovered);
  }

  onGuardHit(g: Guard, n: number, kind: string): void {
    if (g.civilian) return;
    if (kind === 'tea' && n === 1) this.raiseAlert('tea', HEAT.tea);
    else this.raiseAlert('hit', HEAT.hit[Math.min(n, HEAT.hit.length) - 1]!);
    if (n === 2) this.sayLineOnce('hit_twice', 'common.hit_twice');
    else if (n === 3) this.sayLineOnce('hit_thrice', 'common.hit_thrice');
  }

  // ------------------------------------------------------------------ gull callbacks (GullHost)

  findPerch(from: V3, look: V3, maxDist: number, maxAngleDeg: number): Perch | undefined {
    const angleTo = (q: V3): number => {
      const to = v3(q.e - from.e, q.n - from.n, q.h - from.h);
      const d = Math.max(Math.hypot(to.e, to.n, to.h), 1e-6);
      return (Math.acos(Math.max(-1, Math.min(1, (to.e * look.e + to.n * look.n + to.h * look.h) / d))) * 180) / Math.PI;
    };
    let best: Perch | undefined;
    let bs = Infinity;
    for (const p of this.perches) {
      const to = v3(p.pos.e - from.e, p.pos.n - from.n, p.pos.h - from.h);
      const d = Math.hypot(to.e, to.n, to.h);
      if (d > maxDist || d < 0.2) continue;
      const ang = angleTo(p.pos);
      if (ang > maxAngleDeg) continue;
      if (!this.world.lineOfSight(from, v3(p.pos.e, p.pos.n, p.pos.h + 0.35))) continue;
      const score = ang + d * 0.8;
      if (score < bs) {
        bs = score;
        best = p;
      }
    }
    // (V-1) Coming down with what an order wants, looking at where it is wanted (the marker) at least as much as at any
    // other perch: there. Only for the assist's look, not the slow settle beside a perch.
    if (maxDist >= DELIVERY_REACH) {
      const d = this.wantedDrop();
      const want: SnatchPlace | undefined = d && this.dropTakesNow(d) ? { mark: d.pos, place: this.standingPlace(d) } : this.beak ? undefined : this.snatchPlace(from);
      const p = want?.place;
      if (want && p && p !== best && dist(from, want.mark) < Math.max(maxDist, want.reach ?? 0)) {
        const k = dist(from, p.pos);
        // Right over the drop it is "in view" whatever the look; a thing to take is only where the gull looks (just
        // up from beside it, going elsewhere, it is not taken back down to it: File 5's pasty on the paddle box).
        const ang = d && dist2d(from, want.mark) < 2.5 ? 0 : angleTo(want.mark);
        const inView = ang <= maxAngleDeg || (k < DELIVERY_REACH && ang < 90);
        const rather = !best || ang <= angleTo(best.pos) + 5;
        // Seen over the edge the gull stands at (a wheelhouse roof's): from its head, not its middle.
        const eye = v3(from.e, from.n, from.h + 0.4);
        if (k >= 0.2 && inView && rather && this.world.lineOfSight(eye, v3(p.pos.e, p.pos.n, p.pos.h + 0.35))) return p;
      }
    }
    return best;
  }

  perchAt(pos: V3): Perch | undefined {
    return this.perches.find((p) => dist(p.pos, pos) < 1.6);
  }

  /** Gull Britannia: (leads) Not with something in the beak, in a room, or with what the order is about close by: that is what the gull is looking at. */
  liftsLook(at: V3): boolean {
    if (this.beak || this.world.roomAt(at.e, at.n, at.h)) return false;
    const t = this.currentTarget();
    return !t || dist(t, at) > LOOK_KEPT_M;
  }

  onLanded(_water: boolean): void {}

  onPerched(p: Perch): void {
    // handoff: (frontdoor2) Not when the perch was itself an order, now done: the bill's "Done" says it (review 3,
    // T-2: at File 1's first landing the toast was a sixth plate saying the same thing).
    const done = this.objectives.filter((o) => o.state === 'done').length;
    this.onPerchedHook(p);
    // (U-15) Once for a perch, and not again for that perch within PERCH_TOAST_S: a gull hopping between two perches had
    // forty-two toasts in a minute and a half.
    const last = this.perchToastAt.get(p.id);
    if (!p.id.startsWith('drop:') && this.objectives.filter((o) => o.state === 'done').length === done && (last === undefined || this.elapsed - last >= PERCH_TOAST_S)) {
      this.perchToastAt.set(p.id, this.elapsed);
      this.toast(`Perched: ${p.name}`, 'info');
    }
  }

  /**
   * (V-2) The file's own things knocked or shaken out of the beak and not taken again: only those are ever "astray"
   * (strayItem). One set down on purpose (File 5's pasty on the paddle box) is where the player meant it to be.
   */
  private readonly lostFromBeak = new Set<Item>();

  /** Tests: the lessons were skipped by hand (skipTutorial), so the HUD's plates are all up at once (app/arrival.ts). */
  lessonsSkipped = false;

  /** When each perch's toast was last shown (the mission's time, s). */
  private readonly perchToastAt = new Map<string, number>();

  onTookOff(): void {}

  onTumbled(impact: number): void {
    this.stats.tumbles++;
    const it = this.beak;
    if (impact > DROP_IMPACT && it) {
      this.beak = undefined;
      if (this.eatingItem === it) this.eatingItem = undefined;
      it.drop(v3(0, 0, 2));
      this.lostFromBeak.add(it);
      this.toast(`Crashed. Dropped: ${it.name}`, 'bad');
    } else if (this.stats.tumbles === 1 && this.tumbleTip() && !this.standingEasy()) this.sayLine('common.tumble'); // (review 9, Z-22) no lesson after the job
  }

  /**
   * (seventh, X-1) Whether the first tumble's landing lesson ("Brake with {back} before you touch down...") is said here.
   * File 7 keeps it off the cruiser, where a landing is what the hose punishes. Always, by default.
   */
  protected tumbleTip(): boolean {
    return true;
  }

  onPayloadEmpty(): void {
    this.toast('Payload empty — eat something to reload', 'warn');
  }

  onOutOfBounds(): void {
    this.sayLine('common.out_of_bounds');
  }

  /** G: signal. */
  /**
   * A press of one of the player's actions (actions.ts, kind 'press'). The input layer sends every press here, so a
   * mission can answer a new action by overriding onPress without the application knowing about it.
   */
  press(action: ActionId): void {
    switch (action) {
      case 'interact':
        this.interact();
        break;
      case 'eat':
        this.eat();
        break;
      case 'signal':
        this.signal();
        break;
      case 'call':
        // handoff: flight. The gull gives the call; its event next step reaches longCall (see step).
        if (this.running) this.gull.call();
        break;
      default:
        if (this.running) this.onPress(action);
    }
  }

  protected onPress(_action: ActionId): void {}

  /**
   * (finish, V-12) For a tagged man's plate: whether he is watching what he minds now, and for how many seconds more
   * (the routine's `watch` steps). A file whose plan prompt has its own test gives the same answer here.
   */
  watchWindow(g: Guard): { watching: boolean; left: number } | undefined {
    if (g.routineStep < 0 || !g.routine.some((s) => s.watch)) return undefined;
    return { watching: g.watchingNow, left: g.windowTimeLeft };
  }

  /**
   * (lastfiles, V-9) The drop's ring and its "A drop lands here" shown whatever the drop marker's setting, and its label
   * for as long as it is in the picture: File 2's help after four passes without a strike. None by default.
   */
  dropHelp(): boolean {
    return false;
  }

  /** handoff: (firstweek) Whether a drop can matter in this file: where nothing is for hitting, its ring is not shown. */
  dropMatters(): boolean {
    return true;
  }

  /** handoff: (firstweek) How near its target the marker is still shown (m), where a file's targets lie a step apart; the controller's own distance by default. */
  markerNear(): number | undefined {
    return undefined;
  }

  /**
   * handoff: (parade) A line for the HUD's watch plate while it holds, and whether it is the moment itself (shown as
   * such): File 2's column at the stand. None by default.
   */
  cue(): WatchCue | undefined {
    return undefined;
  }

  /**
   * handoff: (parade2) Where the file's music is played in the scene, if it is (File 2's band): the controller makes
   * the brass louder near it. None by default: the music is everywhere, as before.
   */
  musicSource(): V3 | undefined {
    return undefined;
  }

  /**
   * handoff: (parade2) Whether the town has turned out for this file (File 2's crowd behind the rope), and whether it has
   * gone wrong in front of them. None by default.
   */
  occasion(): { stirred: boolean } | undefined {
    return undefined;
  }

  signal(): void {
    if (!this.running) return;
    if (!this.onSignal()) this.longCall();
  }

  // ------------------------------------------------------------------ HUD support

  prompt(): string {
    if (!this.running) return '';
    if (this.eatingItem) return 'Eating…';
    const it = this.beak;
    if (it) {
      const dp = this.dropInRange(it);
      if (dp) return `[E] ${it.isFood ? 'Stash' : 'Deliver'}: ${dp.label}`;
      const near = this.nearestItem(PROMPT_RANGE);
      // (U-8) The file's own paper is never offered up for food: the prompt says what comes first.
      if (near?.isFood && it.isMission) return `Beak full: ${theName(it.name)} first.`;
      // (V-1) The file's own thing, with an order waiting for it: where it goes, and the one way to get it there. Never
      // "set it down" while it is wanted somewhere (a literal player sets it down in mid-air).
      const wanted = it.isMission ? this.wantedDrop() : undefined;
      if (wanted) {
        const g = this.gull;
        const flat = dist2d(g.pos, wanted.pos);
        if (!g.isAirborne() && flat < DELIVERY_REACH && Math.abs(g.pos.h - wanted.pos.h) < 3) return `Hold {forward} to walk to ${wanted.label}, then {interact}.`;
        const what = theName(it.name);
        // (seventh, X-12) The verb agrees with the thing: "The chips in newspaper go to the gull on the punt."
        const goes = `${what.charAt(0).toUpperCase()}${what.slice(1)} ${it.plural ? 'go' : 'goes'} to ${wanted.label}.`;
        // (W-18) On its feet in the open with the thing, a long way from where it goes: the first thing named is the
        // take-off. Told only "hold {land} at the marker", a literal player stood on the courier's table with the
        // dispatch in its beak for as long as it took to read the line, and on two starts in twenty the sentry turned.
        if (!g.isAirborne() && g.mode !== Mode.Tumble && !this.world.roomAt(g.pos.e, g.pos.n, g.pos.h + 0.2)) return `Hold {flap} to take off. ${goes}`;
        return `${goes} Hold {land} at the marker.`;
      }
      if (it.isFood) return `[F] Eat ${bareName(it.name)}   [E] Set down   (or stash it at the nest)`;
      // (secondlook) A thing nobody wants: how to be rid of it is said when it is taken, and on the ground; not all the way across the town.
      if (!it.isMission && this.gull.isAirborne() && this.elapsed - this.grabbedAt > SET_DOWN_SAID_S) return '';
      return `[E] Set down ${bareName(it.name)}`;
    }
    const g = this.findGrabbable();
    if (g) return `[E] Snatch ${bareName(g.name)}`;
    const lost = this.lostWords();
    if (lost) return lost;
    if (this.danger.on || this.standingEasy()) return ''; // (landfall, O-128 1c) what is not in reach, and what a perch is for, wait; (secondlook) and under "Stand easy" are nothing to do
    const n = this.nearestItem(PROMPT_RANGE);
    if (n) return `${n.name} nearby — get closer and press [E]`;
    if (this.gull.isPerched() && this.gull.perch?.hint) return `${this.gull.perch.name} — ${this.gull.perch.hint}`;
    return '';
  }

  /**
   * (shakedown) The file's own thing knocked out of the beak and lying out of reach: that it is the marker's, and
   * whether it is up or down. It was said by nothing: the dispatch went onto a gutter 8 m over a gull's head, and the
   * screen had an arrow at its foot for half a minute.
   */
  protected lostWords(): string {
    const it = this.strayItem();
    const g = this.gull;
    if (!it || g.mode === Mode.Tumble || g.mode === Mode.Water) return '';
    const what = theName(it.name);
    const up = it.pos.h - g.pos.h;
    const where = up > LOST_LEVEL_M ? 'above you, at the marker' : up < -LOST_LEVEL_M ? 'below you, at the marker' : 'at the marker';
    const is = it.plural ? 'are' : 'is';
    if (g.isAirborne()) return `${what.charAt(0).toUpperCase()}${what.slice(1)} ${is} ${where}. Hold {land} there to fetch ${it.plural ? 'them' : 'it'}.`;
    if (Math.abs(up) <= LOST_LEVEL_M && dist2d(g.pos, it.pos) < DELIVERY_REACH) return `Hold {forward} to walk to ${what}, ${where}.`;
    return `Hold {flap} to take off. ${what.charAt(0).toUpperCase()}${what.slice(1)} ${is} ${where}.`;
  }

  /**
   * (shakedown) A moment with no room for aircraft (JetsPlay.allowed): File 1's first look at its sentry. (secondlook)
   * And its way home with the dispatch, when nothing that flies begins and the first sight of a thing waits to be told.
   */
  quietSky(): boolean {
    return false;
  }

  /** (ninth, Z-17) The way on, for a stretch with nothing in reach: said only when no lesson, action or reminder is. */
  wayPrompt(): string {
    return '';
  }

  /** The running score: food, and hits with repeats on one target discounted. Kept for whoever wants it; not a HUD must. */
  liveScore(): number {
    let hits = 0;
    for (const n of Object.values(this.stats.hitsByTarget)) hits += hitsOnTarget(n);
    return this.foodTotal() + Math.min(hits, this.ordnanceCap);
  }

  // ------------------------------------------------------------------ completion and review

  completeMission(delay = 2.5): void {
    if (this.completed) return;
    this.flushTurns(); // (V-5) the file ends: its turns are said, never dropped
    this.completed = true;
    this.finishTimer = delay;
  }

  /**
   * The operation is lost: what Section G wanted has gone, and the review will say Compromised and offer another go.
   * Nobody is hurt; Mother is disappointed.
   */
  compromise(delay = 4): void {
    if (this.completed) return;
    this.outcome = 'compromised';
    this.banner('COMPROMISED', 'bad', 3);
    this.sfx('lost', undefined, -2);
    this.completeMission(delay);
  }

  /** How the job was done, for the review (scoring.ts). */
  approach(): Approach {
    return approachOf({ spotted: this.stats.spotted, questions: this.stats.questions, watcherHits: this.stats.watcherHits });
  }

  private finish(): void {
    this.running = false;
    this.finished = true;
    this.gull.controlsEnabled = false;
    this.events.push({ type: 'loop', name: 'water', on: false });
    this.events.push({ type: 'finished', results: this.computeResults() });
  }

  computeResults(): Results {
    const lines: [string, number][] = [...this.resultLines()];
    for (const f of this.stats.food) {
      lines.push([`Food: ${f.name} (${f.how})`, f.points]);
      if (f.bonus > 0) lines.push([`   ${f.bonusName}`, f.bonus]);
      if (f.pantry > 0) lines.push(['   Resistance pantry contribution', f.pantry]);
    }
    const { drops, hits } = this.stats;
    if (drops > 0) {
      const ord = ordnanceScore(this.stats, this.ordnanceCap);
      const sum = ord.hitPoints + ord.accuracyBonus + ord.longPoints;
      lines.push([`Accuracy: ${hits} of ${drops} drops on target (${Math.round((hits / drops) * 100)}%)`, ord.hitPoints + ord.accuracyBonus]);
      if (ord.repeats > 0) lines.push([`   Repeat hits on one target (${ord.repeats}): worth less each time`, 0]);
      if (ord.longPoints > 0) lines.push(['   Long-range drops', ord.longPoints]);
      if (ord.capped) lines.push(['   Over the allowance for one operation', ord.total - sum]);
    }
    const taken = Math.max(this.elapsed - this.timedFrom, 0);
    const compromised = this.outcome === 'compromised';
    const done = this.primaryDone() && !compromised;
    const sp = this.stats.spotted;
    if (compromised) lines.push(['Operation compromised: stealth, escape and time bonuses withheld', 0]);
    else if (!done) lines.push(['Stealth, escape and time bonuses: operation incomplete', 0]);
    else if (sp === 0) lines.push(['Stealth: never spotted', STEALTH_POINTS.unseen]);
    else if (sp === 1) lines.push(['Stealth: spotted once', STEALTH_POINTS.once]);
    else lines.push([`Stealth: spotted ${sp} times`, 0]);
    if (done && this.stats.cleanEscape) lines.push(['Clean escape: never seen with the goods', CLEAN_ESCAPE_POINTS]);
    else if (done) lines.push(['Clean escape: seen with the goods', 0]);
    const approach = done ? this.approach() : undefined;
    if (approach) lines.push([`Approach: ${approach.title}. ${approach.citation}`, approach.points]);
    if (this.stats.tagged > 0) lines.push([`Reconnaissance: ${this.stats.tagged} tagged`, 50 * this.stats.tagged]);
    if (done) {
      const tb = taken <= this.parTime ? 150 : taken <= this.parTime * 1.5 ? 75 : 0;
      lines.push([`Time ${fmtTime(taken)} (par ${fmtTime(this.parTime)})`, tb]);
    }
    const total = lines.reduce((a, l) => a + l[1], 0);
    let grade = 'D';
    let gradeTitle = 'Under Review';
    for (const [min, g, t] of this.gradeBands()) {
      if (total >= min) {
        grade = g;
        gradeTitle = t;
        break;
      }
    }
    if (compromised) {
      grade = '—';
      gradeTitle = 'Compromised';
    }
    return {
      missionId: this.id,
      ...(this.sitting === 2 ? { sitting: 2 as const } : {}),
      title: this.title,
      lines,
      total,
      grade,
      gradeTitle,
      remarks: compromised ? [...this.baseRemarks(), ...(this.director?.compromisedRemarks?.() ?? [])] : [...this.baseRemarks(), ...this.remarks()],
      time: taken,
      stats: JSON.parse(JSON.stringify(this.stats)) as MissionStats,
      debrief: compromised ? (this.director?.compromisedDebrief?.() ?? this.debriefText()) : this.debriefText(),
      outcome: this.outcome,
      approach,
      alertPeak: this.alert.peakName,
    };
  }

  private baseRemarks(): string[] {
    const r: string[] = [];
    const s = this.stats;
    if (this.carriedOff) r.push(REMARK.carried.text);
    else if (this.outcome === 'compromised') r.push(REMARK.compromised.text);
    else if (s.spotted === 0 && s.questions === 0) r.push(REMARK.ghost.text);
    else if (s.spotted === 0) r.push(REMARK.wondered.text);
    else if (s.spotted >= 3) r.push(fill(REMARK.seen.text, { n: s.spotted }));
    const chips = s.food.filter((f) => f.kind === 'chip').length;
    const pasties = s.food.filter((f) => f.kind === 'pasty').length;
    if (pasties > 0) r.push(REMARK.pasty.text);
    if (chips >= 3) r.push(fill(REMARK.chips.text, { n: chips }));
    else if (chips > 0) r.push(REMARK.lunch.text);
    if (!s.food.length && this.lunchExpected) r.push(REMARK.noFood.text);
    if (s.teaHits > 0) r.push(fill(REMARK.tea.text, { n: s.teaHits }));
    if (s.tumbles >= 3) r.push(REMARK.landings.text);
    if (s.knocked > 0) r.push(fill(REMARK.headwear.text, { n: s.knocked }));
    r.push(...this.jets.remarks()); // handoff: (jets)
    r.push(...this.helis.remarks()); // (helicopters)
    r.push(...this.floats.remarks()); // handoff: (floats)
    r.push(...this.garrison.remarks()); // (owner, 14 Dec 2026) the tank's gunnery
    r.push(...this.sam.remarks()); // (O-74) the batteries' practice firings
    return r;
  }

  /** Drain the queued events. */
  takeEvents(): MissionEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }
}

export function fmtTime(t: number): string {
  return `${Math.floor(t / 60)}:${String(Math.floor(t) % 60).padStart(2, '0')}`;
}
