/**
 * The coach: decides what to teach the player right now, one verb at a time, from the gull's and the mission's state.
 * Deterministic and DOM-free: it is stepped with the mission and says the same thing for the same flight.
 *
 * A lesson is one instruction ("Hold {flap} to take off.") that stays up until the player has done the thing, and then
 * goes for good. The interface shows the coach's prompt in its one prompt slot, with the current binding's label in
 * place of each `{action}` (actions.ts). When no lesson applies the coach passes on a reminder (afloat, stalling) or
 * the mission's own prompt (Mission.prompt: "{interact} Snatch the chip"), so there is one prompt at a time and it
 * comes from one place.
 *
 * How a mission teaches something: list its lessons in LESSONS below under the mission's id, or give the mission
 * object a `lessons` field (interface Teaches). Lessons are tried in order:
 *  - a lesson whose `done` is already true is ticked off without being shown;
 *  - the first one not done and whose `when` holds is shown, until its `done` is true;
 *  - a lesson that is not `optional` holds back the ones after it; an optional one is passed over while its `when`
 *    does not hold (it comes back when it does).
 * Write the text as one short sentence about one verb, naming actions as `{action}` and never a key.
 */
import { ACTION_IDS, actionsIn, defaultLabel, type ActionId } from './actions';
import { Mode } from './gull';
import { SAFE_LOW } from './jets';
import { theName, type Mission } from './mission';
import { toast } from './story';

/** What the player has been doing since the lesson on show went up. Times in seconds. */
export interface CoachSense {
  /** How long the lesson has been showing. */
  shown: number;
  /** How far the view has turned (rad, yaw and pitch together). */
  turned: number;
  /** Time spent flapping, braking (or gliding in to land) and scouting. */
  flapped: number;
  /** Time spent flapping for height ({flap} in the air). */
  climbed: number;
  braked: number;
  scouted: number;
  /** Time in the air. */
  airborne: number;
  /** Time with the current objective's marker held near the middle of the view. */
  onMarker: number;
  /** Time spent kiting (hanging in a headwind on the brake). */
  kited: number;
  /** (firstweek) 1 once the view has come within INTO_WIND of the wind's eye, until it is OFF_WIND from it. */
  intoWind: number;
  /** Whether the gull has been on its feet or afloat while the lesson was up (1 or 0), and its time in the air since. */
  downs: number;
  aloft: number;
  /** (landfall, O-128) How long the lesson's own place has been within reach (`Lesson.atOnce`), since it went up. */
  reached: number;
}

export interface Lesson {
  id: string;
  /** One instruction about one verb, with `{action}` tokens. */
  text: string | ((m: Mission, s: CoachSense) => string);
  /** Said instead once `patience` seconds have passed without success (default: the same text, marked as a nudge). */
  nudge?: string | ((m: Mission, s: CoachSense) => string | undefined);
  /** Seconds before the nudge (default 20). */
  patience?: number;
  /** Shown only while this holds (default: as soon as the lessons before it are done). */
  when?: (m: Mission) => boolean;
  /** The player has done it. */
  done: (m: Mission, s: CoachSense) => boolean;
  /** Later lessons do not wait for this one. */
  optional?: boolean;
  /**
   * (landfall, O-128 1a) Where this holds the lesson is shown whatever came before it, and stays until it is done: the
   * place it is about is within reach now. The lessons it passes over are ticked off with it (choose: `past`). File 1's
   * landing waited behind "steer", which a gull that flew straight over the roof never finished.
   */
  atOnce?: (m: Mission) => boolean;
  /**
   * (landfall, O-128 1c) It stays while the gull is in trouble (danger.ts): an order's own next step, or how to get away
   * with it. Every other lesson is taught in passing, and is put away until the danger has passed; it comes back then, if
   * it still fits and was never learnt.
   */
  pressing?: boolean;
  /**
   * The prompt is only a wait just now (File 5's "Wait on her until mid-river"): colour may be said over it (W-12).
   * Under any other lesson's prompt the radio keeps its colour back, and File 5's whole first crossing was silent.
   */
  idle?: (m: Mission) => boolean;
  /**
   * The actions it teaches, where the player's hands may lack one (Coach.can: a thumb on the glass has no {forward}):
   * the lesson is passed over then, as if its `when` did not hold.
   */
  needs?: readonly ActionId[];
  /** Taught in the air: on the ground or afloat the coach asks for a take-off first. */
  air?: boolean;
  /**
   * An optional lesson that is not for now: shown for this many seconds of the same words, then it rests. It comes
   * back only where `spot` holds (a place to try it), not sooner than `restFor` seconds, and at most `returns` times.
   * Without a `spot` it is shown once.
   */
  showFor?: number;
  spot?: (m: Mission) => boolean;
  restFor?: number;
  returns?: number;
}

/** A standing hint for a fix the player keeps needing (afloat, stalling). Shown the first `times` times it applies. */
export interface Reminder {
  id: string;
  text: string;
  when: (m: Mission) => boolean;
  /** Seconds the condition must hold before the hint appears. */
  after: number;
  times: number;
  /** (shakedown) Only once the gull has flown in this file: a file begun on its feet asks for a take-off first (File 3's nest). */
  flown?: boolean;
  /** The actions it names, where the player's hands may lack one (Coach.can); `without` is said to them instead, if there is one. */
  needs?: readonly ActionId[];
  without?: string;
}

/** A mission that brings its own lessons. */
export interface Teaches {
  lessons: Lesson[];
  /** Kiting is not taught in this operation, whatever the wind (File 6's gale: nothing hangs in it and gets anywhere). */
  noKite?: boolean;
}

export interface CoachPrompt {
  /** The lesson's or reminder's id, or 'action' for the mission's own prompt. */
  id: string;
  /** Text with `{action}` tokens. */
  text: string;
  kind: 'lesson' | 'reminder' | 'action';
  /** The lesson has been up for a while without success: the interface draws attention to it. */
  nudged: boolean;
  /** A lesson's prompt that is only a wait: the radio may say colour over it (`Lesson.idle`). */
  idle?: boolean;
  /** The actions the text names, in order. */
  actions: ActionId[];
}

/** The action each default key stands for: "E" → interact, "Space" → flap. */
const BY_KEY: Record<string, ActionId> = {};
for (const id of ACTION_IDS) BY_KEY[defaultLabel(id)] ??= id;

/**
 * Text that still names a default key, rewritten to name the action: "[E] Snatch chip" → "{interact} Snatch chip",
 * "Brake with S" → "Brake with {back}". The base mission (mission.ts) has a few such strings left; everything it sends
 * to the screen passes through here, so a remapped key or a gamepad is labelled correctly all the same. Text already
 * written with `{action}` tokens comes back unchanged.
 */
export function tokenise(text: string): string {
  return text
    .replace(/\[([A-Za-z]+)\]/g, (whole, key: string) => (BY_KEY[key] ? `{${BY_KEY[key]}}` : whole))
    .replace(/\b(with|hold|press|tap|hit) ([A-Z])\b(?![’'-])/g, (whole, verb: string, key: string) => (BY_KEY[key] ? `${verb} {${BY_KEY[key]}}` : whole));
}

const ZERO: CoachSense = { shown: 0, turned: 0, flapped: 0, climbed: 0, braked: 0, scouted: 0, airborne: 0, onMarker: 0, kited: 0, intoWind: 0, downs: 0, aloft: 0, reached: 0 };
/** A lesson that has only just come up: for whoever reads a lesson's text outside play (a test, a list of what is taught). */
export const NO_SENSE: Readonly<CoachSense> = ZERO;
const RELAUNCH = 'Hold {flap} to take off.';
/** (encore, F-15) The jets' warning is read alone for this long (s): twice what its few words take. */
export const JETS_READ_S = 4;
/** Half-angle of "ahead" for the steering lesson (rad). */
const AHEAD = 0.26;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function flatDistanceToPerch(m: Mission, id: string): number {
  const p = m.perches.find((x) => x.id === id);
  return p ? Math.hypot(p.pos.e - m.gull.pos.e, p.pos.n - m.gull.pos.n) : Infinity;
}

/**
 * (landfall, O-128 1a) Within reach of the station's roof: this near its marked spot on the plan (m), and with the roof
 * no more than ROOF_OVER_M above the gull ({land} never climbs; from lower down the lesson is the climb). 25 m is where
 * {land} may be named: held from there at a cruise, the gull has slowed and is inside the landing assist's 18 m
 * (Gull.airStep) about when it has turned its look to the roof; named sooner, the brake stops it short.
 */
export const LAND_REACH_M = 25;
export const ROOF_OVER_M = 3;
export function roofInReach(m: Mission): boolean {
  const p = m.perches.find((x) => x.id === 'station');
  return !!p && m.gull.isAirborne() && flatDistanceToPerch(m, 'station') < LAND_REACH_M && p.pos.h - m.gull.pos.h <= ROOF_OVER_M;
}
/** Said to a gull that has been within reach of the roof and has it behind or beside it: this is also the steering lesson. */
export const COME_ROUND = 'You have gone over the roof. Come round with {look} to the yellow marker.';
/** Further off the middle of the view than this (rad) the roof is something to come round to. */
const ROUND_RAD = 0.6;
const roofBehind = (m: Mission): boolean => {
  const p = m.perches.find((x) => x.id === 'station');
  return !!p && Math.abs(wrap(Math.atan2(p.pos.e - m.gull.pos.e, p.pos.n - m.gull.pos.n) - m.gull.yaw)) > ROUND_RAD;
};
/** What the landing lesson says now. The landing key also brakes: it is named only once the roof is within its reach. */
function landWords(m: Mission, s: CoachSense): string {
  if (climbFirst(m, s)) return LAND_CLIMB;
  if (flatDistanceToPerch(m, 'station') < LAND_REACH_M && !(s.reached > 0 && roofAbove(m) > ROOF_OVER_M)) return 'Hold {land} and look at the roof to land.';
  if (s.reached > 0) {
    if (roofBehind(m)) return COME_ROUND;
    if (roofAbove(m) > ROOF_OVER_M) return LAND_CLIMB;
  }
  return 'Fly to the yellow marker: the station roof.';
}
function roofAbove(m: Mission): number {
  const p = m.perches.find((x) => x.id === 'station');
  return p ? p.pos.h - m.gull.pos.h : 0;
}

/**
 * (W-19) The landing lesson's second try. `{land}` never climbs (LAND_FLARE_M), so a gull that came down short of the
 * station's roof and took off again from the Embankment was told to hold it, sank, was told to take off, and so on:
 * twelve times in half a minute from five places in thirty-six round the station. A gull that has been down once
 * with the lesson up, and is under the roof, is told to climb over it first; for `LAND_CLIMB_S` of each flight, and
 * then to look and land again (under the canopy there is no climbing over anything, and the look still finds the roof).
 */
/**
 * (beats, Y-18) The last words' plate: every order the file gives is done and it is closing by itself, so the screen
 * says so (Mission.standingEasy; the HUD's debrief plate). Before, a stranger stood 16 to 34 s through the last words
 * with no prompt, not knowing whether something was still wanted.
 */
export const STAND_EASY = 'The job is done. Stand easy while the file is closed.';

export const LAND_CLIMB = 'The roof is above you. Hold {flap} to climb over it.';
export const LAND_CLIMB_S = 6;
const climbFirst = (m: Mission, s: CoachSense) => {
  const p = m.perches.find((x) => x.id === 'station');
  return !!p && s.downs > 0 && s.aloft < LAND_CLIMB_S && flatDistanceToPerch(m, 'station') < 25 && p.pos.h > m.gull.pos.h;
};

/** The gull flies itself (game/gull.ts FlightStyle). */
const steady = (m: Mission) => m.gull.flight === 'steady';

/** How far the current objective's marker is, flat, and how far above the gull. */
function flatToTarget(m: Mission): number {
  const t = m.currentTarget();
  return t ? Math.hypot(t.e - m.gull.pos.e, t.n - m.gull.pos.n) : 0;
}
function aboveGull(m: Mission): number {
  const t = m.currentTarget();
  return t ? t.h - m.gull.pos.h : 0;
}

/** A guard the gull could tag from here: untagged, in range and in plain sight. */
function guardInSight(m: Mission, id: string, range: number): boolean {
  const gd = m.guards.find((x) => x.id === id);
  if (!gd || gd.tagged) return false;
  const eye = m.gull.eye();
  const head = gd.headPosition();
  if (Math.hypot(head.e - eye.e, head.n - eye.n, head.h - eye.h) > range) return false;
  return m.lineOfSight(eye, head);
}

/** (shakedown) Beside the file's own thing, or carrying it: the mission's prompt about that has the floor (it stood under "a closer look"). */
const atPapers = (m: Mission): boolean => !!m.beak?.isMission || !!m.nearestItem(4.5)?.isMission;

/** How far off File 1's sentry can be scouted from (m). */
const TAG_FROM_M = 120;

/** The day's wind at which kiting is taught (m/s at 10 m: about 12 knots). Below it a gull can rarely hang. */
export const KITE_TEACH_WIND = 6;

/**
 * (firstweek) How near the wind's eye counts as facing it, and how far off as having turned away (rad). Two figures: with
 * one, a gull held near it had its prompt changed five times a second for ten seconds, over an order's own.
 */
const INTO_WIND = 0.4;
const OFF_WIND = 0.9;

/** Where the wind comes from, relative to the view (rad; 0 ahead). */
function windFromView(m: Mission): number {
  const w = m.gull.wind;
  return wrap(Math.atan2(-w.e, -w.n) - m.gull.yaw);
}

/**
 * Kiting, taught in three short steps in one lesson: face the wind (over a wall or a ridge, where it rises), ease off
 * on the brake, and hang. Offered on any operation whose wind is strong enough, once its own lessons are learnt.
 */
export const KITE_LESSON: Lesson = {
  id: 'kite',
  needs: ['back'],
  optional: true,
  air: true,
  when: (m) => {
    const g = m.gull;
    const spec = m.world.windSpec;
    // (shakedown) Nor with the file's own thing in the beak: "hang in it" was said over File 4's way home with the wheel.
    return !m.beak?.isMission && !!spec && spec.speed >= KITE_TEACH_WIND && g.mode === Mode.Air && Math.hypot(g.wind.e, g.wind.n) >= g.profile.kiteWind;
  },
  text: (m, s) => {
    const g = m.gull;
    if (g.kiting) return 'Hanging. Tilt the view to rise or sink, and hold it there.';
    if (!s.intoWind && Math.abs(windFromView(m)) > INTO_WIND) return 'Wind enough to kite. Turn to face it, over a wall or a ridge if you can.';
    return 'Into the wind. Hold {back} to ease off and hang in it.';
  },
  nudge: 'Face the wind, as the wind mark shows, and hold {back}.',
  patience: 30,
  // Said once, for a few seconds; again only when the gull is facing the wind, where it can be tried (review S-12).
  showFor: 8,
  spot: (m) => m.gull.kiting || Math.abs(windFromView(m)) < 0.5,
  restFor: 30,
  returns: 3,
  done: (_m, s) => s.kited > 3,
};

/** The long call: every gull in earshot answers, and so may anyone else. Taught in free flight. */
export const CALL_LESSON: Lesson = {
  id: 'call',
  needs: ['call'],
  optional: true,
  when: (m) => m.elapsed > 20 && m.gull.mode !== Mode.Tumble,
  text: '{call} gives the long call. Every gull in earshot answers.',
  patience: 40,
  showFor: 8,
  done: (m) => m.stats.calls > 0,
};

/**
 * The lessons of each operation. Mission 1 is the flying school: take off, steer, land, look and scout, snatch.
 * Mission 2 adds its own verbs: signal, and release with the Wing.
 */
/** File 2's plan for its strike, if the mission has one to show now. */
const strikeWords = (m: Mission): string | undefined => (m as { strikeWords?: () => string | undefined }).strikeWords?.();

export const LESSONS: Record<string, Lesson[]> = {
  m1: [
    {
      id: 'takeoff',
      text: 'Hold {flap} to take off.',
      nudge: 'Hold {flap} down, and the gull does the rest.',
      patience: 12,
      done: (m) => m.objectiveState('takeoff') === 'done',
    },
    {
      id: 'steer',
      air: true,
      // (In steady flight the gull keeps its own height and pace: steering is all there is to it.)
      text: (m) => (steady(m) ? 'The gull flies itself. Steer with {look} to face the yellow marker.' : 'Steer with {look}, and face the yellow marker.'),
      nudge: 'Steer with {look} until the yellow marker, the station roof, is ahead.',
      // The gull starts out facing the marker: the lesson is to have turned the view and brought it back.
      done: (_m, s) => s.turned > 0.5 && s.onMarker > 0.4,
    },
    {
      id: 'flap',
      needs: ['forward'],
      air: true,
      text: 'Hold {forward} to flap towards it, and let go to glide.',
      // Natural flight only: a steady gull flaps for itself. (Optional, so that in steady flight it is passed over; as
      // nature intended, its `when` always holds and it is taught in turn.)
      optional: true,
      when: (m) => !steady(m) && m.inLessons(),
      done: (m, s) => s.flapped > 1 && m.gull.airSpeed > 10.5,
    },
    // Steady flight's two extras, each taught once, when it would help: a long way to go, and a roof above the gull.
    {
      id: 'faster',
      needs: ['forward'],
      optional: true,
      air: true,
      when: (m) => steady(m) && m.inLessons() && m.gull.mode === Mode.Air && flatToTarget(m) > 70,
      text: 'Hold {forward} to fly faster.',
      done: (m, s) => s.flapped > 0.8 && m.gull.airSpeed > 13,
    },
    {
      id: 'climb',
      optional: true,
      air: true,
      when: (m) => steady(m) && m.inLessons() && m.gull.mode === Mode.Air && aboveGull(m) > 3 && flatToTarget(m) < 90,
      text: 'Hold {flap} to climb.',
      done: (_m, s) => s.climbed > 0.5,
    },
    {
      id: 'land',
      air: true,
      atOnce: (m) => m.inLessons() && m.objectiveState('takeoff') === 'done' && roofInReach(m),
      text: landWords,
      nudge: (m, s) => (climbFirst(m, s) || s.reached > 0 ? undefined : 'Close to the roof, hold {land} and look at it.'),
      patience: 45,
      // On the station roof, or the lessons ended by the gull's own road (Mission1.endLessons).
      done: (m) => !m.inLessons(),
    },
    {
      id: 'look',
      optional: true,
      // (shakedown) Not with the sentry in plain sight: "a closer look" at nothing in particular hid the line that names him.
      when: (m) => m.gull.isPerched() && !guardInSight(m, 'borovsky', TAG_FROM_M) && !atPapers(m),
      text: 'Hold {scout} for a closer look.',
      done: (m, s) => s.scouted > 0.6 || m.stats.tagged > 0,
    },
    {
      id: 'tag',
      optional: true,
      // (shakedown) On its feet anywhere he can be seen from, not on a named perch only: a stranger who came down on a
      // roof with a view of him, as told, was told to take off again and fly to the cove he was looking at.
      when: (m) => guardInSight(m, 'borovsky', TAG_FROM_M) && (m.gull.mode === Mode.Ground || m.gull.scouting) && !atPapers(m),
      text: 'Keep {scout} on the sentry until he is tagged.',
      done: (m) => m.objectiveState('scout') === 'done',
    },
    {
      id: 'snatch',
      optional: true,
      // Taught on food (lunch comes first); the papers have their own prompt when the gull is beside them.
      when: (m) => !m.beak && !!m.nearestItem(12)?.isFood,
      text: 'Get beak-close, then {interact} to snatch.',
      done: (m) => !!m.beak || m.stats.food.length > 0,
    },
  ],
  free: [KITE_LESSON, CALL_LESSON],
  m2: [
    {
      id: 'tag',
      optional: true,
      // handoff: (payoffs) not while the gull is at the banner's clove hitch, whose own prompt would be hidden by this.
      // handoff: (sitting2) in the second sitting it is a sentry who is wanted, and the file's own prompt says so.
      when: (m) => m.sitting !== 2 && m.objectiveState('scout') === 'active' && guardInSight(m, 'voronova', 170) && !(m as { nearHitch?: () => boolean }).nearHitch?.(),
      text: 'Keep {scout} on Lt Voronova until she is tagged.',
      done: (m) => m.objectiveState('scout') === 'done',
    },
    {
      id: 'signal',
      optional: true,
      when: (m) => m.objectiveState('signal') === 'active' && m.gull.perch?.id === 'roost',
      text: '{signal} calls the Wing.',
      done: (m) => m.objectiveState('signal') === 'done',
    },
    {
      id: 'strike',
      pressing: true,
      optional: true,
      // (W-3, the sixth review) The strike's plan, in the mission's words (Mission2.strikeWords): it names {poop} only
      // at the moment a drop would break the formation, and is learnt by the strike, not by any drop anywhere. (It was
      // "Fly along the column and {poop}", wherever the gull was, and gone after one drop off the Wing's roof.)
      when: (m) => !!strikeWords(m),
      // (Shown only while the mission has words for it: the plan's first line stands in for a lesson's text otherwise.)
      text: (m) => strikeWords(m) ?? toast('m2', 'strikeUp'),
      patience: 1e9,
      done: (m) => m.objectiveState('strike') === 'done',
    },
  ],
};

export const REMINDERS: Reminder[] = [
  { id: 'afloat', text: 'Gulls float. Hold {flap} to take off from the water.', when: (m) => m.gull.mode === Mode.Water, after: 2.5, times: 2 },
  // handoff: (footing) The first time the gull stands on open ground (not a perch), how to walk: the owner did not know it could.
  { id: 'onfoot', text: 'On foot. Hold {forward} to walk where you look.', when: (m) => m.gull.mode === Mode.Ground && !m.gull.perch && !m.gull.riding, after: 1.2, times: 1, flown: true, needs: ['forward'], without: 'On foot. Hold {flap} to take off again.' },
  {
    id: 'stall',
    text: 'Sinking: hold {forward} to flap.',
    // (Natural flight only: a steady gull is not let fall that slow, short of the brake.)
    when: (m) => m.gull.flight === 'natural' && m.gull.mode === Mode.Air && m.gull.airSpeed < m.gull.profile.stallSpeed && !m.gull.braking && !m.gull.flapping,
    after: 1.5,
    times: 2,
    needs: ['forward'],
  },
];

function lessonsOf(m: Mission): Lesson[] {
  const own = (m as Partial<Teaches>).lessons;
  const list = own ?? LESSONS[m.id] ?? [];
  // Kiting is taught wherever the wind allows it, after the operation's own lessons (unless the operation says not).
  return (m as Partial<Teaches>).noKite || list.some((l) => l.id === KITE_LESSON.id) ? list : [...list, KITE_LESSON];
}

export class Coach {
  /**
   * (review 11, C-1) What the player's hands have: everything on a keyboard or a pad; on the glass only its buttons
   * (app/touch.ts GLASS). The controller sets it; a lesson or a hint that `needs` what is not there is not given.
   */
  can: (id: ActionId) => boolean = () => true;
  readonly lessons: Lesson[];
  private readonly doneIds = new Set<string>();
  private current: Lesson | undefined;
  private sense: CoachSense = { ...ZERO };
  /** The lesson brought up by its place (`atOnce`), kept until it is done. */
  private brought: Lesson | undefined;
  private prevYaw = 0;
  private prevPitch = 0;
  /** How long the gull has been down while an in-air lesson is on show. */
  private grounded = 0;
  private readonly reminderT = new Map<string, number>();
  private readonly reminderCount = new Map<string, number>();
  private reminder: Reminder | undefined;
  /** (shakedown) The gull has been in the air since the file began. */
  private flown = false;
  /** Lessons resting (showFor): when each may come back (the mission's clock), and how often each has come back. */
  private readonly restUntil = new Map<string, number>();
  private readonly returned = new Map<string, number>();
  /** Each resting kind of lesson's words last shown, and for how long they have been shown (for showFor). */
  private readonly words = new Map<string, { text: string; t: number }>();

  constructor(
    readonly mission: Mission,
    lessons: Lesson[] = lessonsOf(mission),
    readonly reminders: Reminder[] = REMINDERS,
  ) {
    this.lessons = lessons;
    this.prevYaw = mission.gull.yaw;
    this.prevPitch = mission.gull.pitch;
  }

  /** Lessons learned so far, in the order they were ticked off. */
  learned(): string[] {
    return [...this.doneIds];
  }

  /** The lesson on show, if any (its id). */
  lessonId(): string | undefined {
    return this.current?.id;
  }

  /** "I have flown before": tick off every lesson. */
  skipAll(): void {
    for (const l of this.lessons) this.doneIds.add(l.id);
    this.current = undefined;
  }

  /** One fixed step, after the mission's. */
  step(dt: number): void {
    const m = this.mission;
    const g = m.gull;
    const dYaw = Math.abs(wrap(g.yaw - this.prevYaw));
    const dPitch = Math.abs(g.pitch - this.prevPitch);
    this.prevYaw = g.yaw;
    this.prevPitch = g.pitch;
    if (!m.running) {
      this.current = undefined;
      this.reminder = undefined;
      return;
    }
    if (g.mode === Mode.Air) this.flown = true;
    // (V-16) While the jets' warning or pass is on, the watch plate has the floor: the coach holds its prompt, and the
    // lesson's clocks (shown, rest, reminders) stand still, so nothing is taught or used up unseen.
    if (!m.jets.cue()) this.jetsRead = 0;
    if (this.jetsOn()) {
      this.jetsRead += dt;
      this.choose();
      return;
    }
    const s = this.sense;
    if (this.current) {
      s.shown += dt;
      s.turned += dYaw + dPitch;
      if (g.mode === Mode.Air && g.flapping) s.flapped += dt;
      if (g.climbing) s.climbed += dt;
      if (g.mode === Mode.Air && g.braking) s.braked += dt;
      if (g.scouting) s.scouted += dt;
      if (g.kiting) s.kited += dt;
      const off = Math.abs(windFromView(m));
      if (off < INTO_WIND) s.intoWind = 1;
      else if (off > OFF_WIND) s.intoWind = 0;
      if (g.isAirborne()) s.airborne += dt;
      if (g.mode === Mode.Ground || g.mode === Mode.Water) {
        s.downs = 1;
        s.aloft = 0;
      } else if (g.isAirborne()) s.aloft += dt;
      if (this.current.atOnce?.(m)) s.reached += dt;
      if (this.markerAhead()) s.onMarker += dt;
      else s.onMarker = 0;
    }
    this.choose();
    this.rest(dt);
    const down = g.mode === Mode.Ground || g.mode === Mode.Water;
    this.grounded = this.current?.air && down ? this.grounded + dt : 0;
    // (W-12) The mission keeps its colour back while a lesson is on the screen, unless the lesson is only a wait.
    m.lessonShowing = !!this.current && !this.current.idle?.(m);
    if (!m.danger.on) this.stepReminders(dt); // (landfall, O-128 1c) their clocks stand still
  }

  /** A lesson shown long enough for now (showFor) rests, and the next one, if any, is chosen. */
  private rest(dt: number): void {
    const l = this.current;
    if (!l?.showFor) return;
    const text = typeof l.text === 'function' ? l.text(this.mission, this.sense) : l.text;
    // New words are progress (the gull has turned into the wind): the clock starts again.
    let w = this.words.get(l.id);
    if (!w || w.text !== text) this.words.set(l.id, (w = { text, t: 0 }));
    w.t += dt;
    if (w.t < l.showFor) return;
    this.restUntil.set(l.id, this.mission.elapsed + (l.restFor ?? 45));
    this.words.delete(l.id);
    this.current = undefined;
    this.sense = { ...ZERO };
    this.choose();
  }

  /** A resting lesson may not be shown now. */
  private resting(l: Lesson): boolean {
    const until = this.restUntil.get(l.id);
    if (until === undefined) return false;
    if (!l.spot || this.mission.elapsed < until || (this.returned.get(l.id) ?? 0) >= (l.returns ?? 1)) return true;
    if (!l.spot(this.mission)) return true;
    this.restUntil.delete(l.id);
    this.returned.set(l.id, (this.returned.get(l.id) ?? 0) + 1);
    return false;
  }

  private markerAhead(): boolean {
    const m = this.mission;
    const t = m.currentTarget();
    if (!t) return false;
    const eye = m.gull.eye();
    const flat = Math.hypot(t.e - eye.e, t.n - eye.n);
    if (flat < 1) return true;
    const yawOff = Math.abs(wrap(Math.atan2(t.e - eye.e, t.n - eye.n) - m.gull.yaw));
    const pitchOff = Math.abs(Math.atan2(t.h - eye.h, flat) - m.gull.pitch);
    return yawOff < AHEAD && pitchOff < AHEAD * 1.6;
  }

  private choose(): void {
    const m = this.mission;
    // A lesson the player has got past by other means takes the ones before it with it (the tutorial skipped, say).
    let past = -1;
    // (landfall) The lesson brought forward is done: so are those it was brought past, in the same step.
    if (this.brought?.done(m, this.brought === this.current ? this.sense : ZERO)) {
      this.doneIds.add(this.brought.id);
      past = this.lessons.indexOf(this.brought);
      this.brought = undefined;
    }
    this.lessons.forEach((l, i) => {
      if (!l.optional && !this.doneIds.has(l.id) && l !== this.current && l.done(m, ZERO)) past = Math.max(past, i);
    });
    for (let i = 0; i <= past; i++) {
      const l = this.lessons[i]!;
      if (!l.optional || l.done(m, ZERO)) this.doneIds.add(l.id);
    }
    let next: Lesson | undefined;
    // (landfall, O-128 1a) What is within reach now goes before whatever it waited behind.
    for (const l of this.lessons) if (l.atOnce && l !== this.brought && !this.doneIds.has(l.id) && this.within(l) && l.atOnce(m)) this.brought = l;
    if (this.brought) next = this.brought;
    else for (const l of this.lessons) {
      if (this.doneIds.has(l.id) || !this.within(l)) continue;
      if (l.done(m, l === this.current ? this.sense : ZERO)) {
        this.doneIds.add(l.id);
        continue;
      }
      if (m.danger.on && !l.pressing) continue; // (landfall, O-128 1c)
      if (!l.when || l.when(m)) {
        if (l.optional && l !== this.current && this.resting(l)) continue;
        next = l;
        break;
      }
      if (!l.optional) break;
    }
    if (next !== this.current) {
      this.current = next;
      this.sense = { ...ZERO, reached: next && next === this.brought ? 1e-6 : 0 };
      this.grounded = 0;
    }
  }

  /** Whether the player's hands have all that a lesson or a hint asks of them. */
  private within(x: { needs?: readonly ActionId[] }): boolean {
    return !x.needs || x.needs.every(this.can);
  }

  private stepReminders(dt: number): void {
    const m = this.mission;
    let showing: Reminder | undefined;
    for (const r of this.reminders) {
      if (!r.without && !this.within(r)) continue;
      const count = this.reminderCount.get(r.id) ?? 0;
      if (count >= r.times || (r.flown && !this.flown)) continue;
      if (r.when(m)) {
        const t = (this.reminderT.get(r.id) ?? 0) + dt;
        this.reminderT.set(r.id, t);
        if (t >= r.after && !showing) showing = r;
      } else {
        // Shown and then put right: that is one of its times used.
        if ((this.reminderT.get(r.id) ?? 0) >= r.after) this.reminderCount.set(r.id, count + 1);
        this.reminderT.set(r.id, 0);
      }
    }
    this.reminder = showing;
  }

  /**
   * (V-16) The jets' warning or pass is on (the watch plate's cue: JetsPlay.cue), for a gull they could touch. (seventh,
   * X-3) A gull on its feet, perched or afloat under SAFE_LOW is never touched, and has a job to do: its prompt stays.
   * Before, a stranger perched by the Dorothy May waited out every warning, 12 to 25 s of File 1.
   */
  jetsOn(): boolean {
    const m = this.mission;
    if (!m.jets.cue()) return false;
    const g = m.gull;
    return g.isAirborne() || g.mode === Mode.Tumble || g.pos.h - m.world.waterLevel >= SAFE_LOW;
  }

  /** (encore) How long this pass's warning has been on the plate for a gull it could touch (s). */
  private jetsRead = 0;
  /**
   * (encore, F-15) The warning has the screen to itself while it is read, and then the one thing to do comes back beside
   * it: a file's own prompt had been held through the whole warning and the pass, up to 44 s of File 9 with the ebb
   * running. What teaches (lessons, reminders, the way to the next order) is held to the end, as it was.
   */
  jetsHold(): boolean {
    return this.jetsOn() && this.jetsRead < JETS_READ_S;
  }

  /**
   * (review 9, Z-9) Another hazard's warning is on the watch plate: a battery tracking, a helicopter close, the tank's
   * gun being laid. Nothing is taught over it ("Wind enough to kite" stood under "Battery tracking you · 2 s"); the
   * mission's own prompt stays, since the gull may have a job in hand.
   */
  hazardOn(): boolean {
    const m = this.mission;
    return !!(m.sam.cue() || m.helis.cue() || m.garrison.cue());
  }

  /** What to show in the prompt slot now. */
  prompt(): CoachPrompt | undefined {
    const m = this.mission;
    if (!m.running || this.jetsHold()) return undefined;
    const quiet = m.standingEasy() || this.jetsOn() || this.hazardOn();
    // (landfall, O-128 1c) In trouble the lesson on show is a pressing one (choose), and nothing below it is said.
    const l = quiet ? undefined : this.current;
    if (l) {
      if (l.air && this.grounded > 0.8) return this.make('relaunch', m.gull.mode === Mode.Water ? 'Hold {flap} to take off from the water.' : RELAUNCH, 'lesson', false);
      const nudged = this.sense.shown > (l.patience ?? 20);
      const nudge = nudged ? (typeof l.nudge === 'function' ? l.nudge(m, this.sense) : l.nudge) : undefined;
      const text = nudge ?? (typeof l.text === 'function' ? l.text(m, this.sense) : l.text);
      return this.make(l.id, text, 'lesson', nudged, !!l.idle?.(m));
    }
    // The mission's own prompt is about what is in reach right now: it comes before a general reminder.
    // Papers with a weight on them: the first pull only knocks it off (the base mission would offer a plain snatch).
    const grab = m.beak ? undefined : m.findGrabbable();
    if (grab?.covered) return this.make('action', `{interact} Tug ${theName(grab.name)}. The first pull only knocks the weight off, and not quietly.`, 'action', false);
    const own = tokenise(m.prompt());
    if (own) return this.make('action', own, 'action', false);
    // (beats, Y-18) Standing easy, nothing is taught: the debrief plate says the job is done. Nor under a hazard's warning.
    if (quiet || m.danger.on) return undefined;
    // (shakedown) How to walk is not said over the way to the next order: fed on the bench, a stranger is sent on to the cove.
    const way = m.wayPrompt();
    if (this.reminder && !(way && this.reminder.id === 'onfoot')) return this.make(this.reminder.id, this.within(this.reminder) ? this.reminder.text : this.reminder.without!, 'reminder', false);
    // (ninth, Z-17) With nothing nearer to say: the way to the next order, where a file has a long one.
    return way ? this.make('way', way, 'reminder', false) : undefined;
  }

  private make(id: string, text: string, kind: CoachPrompt['kind'], nudged: boolean, idle = false): CoachPrompt {
    return idle ? { id, text, kind, nudged, idle, actions: actionsIn(text) } : { id, text, kind, nudged, actions: actionsIn(text) };
  }
}
