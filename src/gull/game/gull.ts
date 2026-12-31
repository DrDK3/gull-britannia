/**
 * The player gull: flight, perching, walking and swimming. DOM-free and deterministic (fixed step).
 *
 * Flight model: a point mass with a herring gull's numbers (docs/flight/herring-gull.md: about 1 kg, 48 N/m² of wing
 * loading, a stall at 6.6 m/s, a glide of 11 to 1 at 10 m/s, a slowest sink of 0.8 m/s), flying in the moving air of
 * world.wind. Its wingbeat is power, not a push: 20 W/kg it can keep up all day (a cruise, a climb of about 1 m/s, 17
 * m/s flat out), and twice that in a burst while its breath lasts (`breath`: about 7 s of the hardest work, back in
 * about 12 s of easy flying). Out of breath is never a fall: the beat slows to what it can keep up.
 * - The gull flies where you look: it banks to turn towards the view's heading (a bank that builds and unwinds; the
 *   bank keys turn the view, so they give the same coordinated turn) and uses its lift to bring its path to the
 *   view's pitch. Lift is limited by speed, so a slow gull turns wide and cannot climb, and a hard turn costs speed.
 * - Height and speed are one store of energy: dive for speed (the dive key tucks the wings), zoom back up for height.
 * - Flapping adds thrust (forward) or thrust and lift (flap). Gliding is silent; flapping is heard (`noise`).
 * - Over the ground it goes with the wind; it rises where the air rises (ridge lift on windward slopes, roofs and
 *   walls) and sinks in the lee. Braking into a strong enough headwind, it hangs still: it kites.
 * - Brake spreads the wings: a flare (speed into a little height), then, slower than it can glide, quick shallow beats
 *   that let it down gently (they cost breath; out of breath it parachutes down faster), or a hover with a flap.
 * - Take-off is a leap and a second of hard beats: in still air it is flying a second later; into a breeze the wind is
 *   its airspeed at once and it rises almost straight up.
 * - Below the stall speed the nose drops and the speed comes back: stalls always recover. It will not stall itself
 *   unless the player pulls up hard without a wingbeat.
 * - It lands on anything flat it meets slowly enough, marked as a perch or not. Too fast: a hop and a flutter. A hard
 *   impact is a tumble, never a death; a glancing wall is a slide.
 * - Landing assist glides onto a perch in view, or flares and settles onto whatever is below.
 *
 * Two styles of flight (`Gull.flight`, a setting the mission is given at its start):
 * - 'steady', the default: the same bird doing its own flapping. Hands off, with the view near level, it holds its
 *   height and a cruise of STEADY_CRUISE, flapping in bouts when it is slow and gliding when it is not; it banks
 *   harder and turns more briskly, and it will not fly itself into a stall (only the brake takes its speed away).
 *   {forward} still flaps hard for speed, {flap} climbs, the view still dives and zooms; the wind is the same wind.
 * - 'natural': every wingbeat is the player's. Let go and it glides at its slowest sink.
 */
import { World, type Contact, type Platform, type V3, v3, add, sub, scale, dot, len, norm, dist, dirOf, wrapAngle, lerpAngle, segmentMeetsSolid } from './world';
import { G, dragAccel, glideSink, liftLimit } from './flight/aero';
import { POOP_GRAVITY, dropStep } from './flight/drop';
import { isAlive } from './movers';

export { POOP_GRAVITY };

export const GRAVITY = 9.8;
export const RADIUS = 0.3;
export const EYE = 0.14;
const LAND_SPEED = 11;
/**
 * handoff: (footing) In steady flight the gull comes down to land by itself: met gently (no harder into the surface
 * than a hop) and not diving or flapping for speed, it touches down from as fast as this (m/s), its cruise and the
 * speed a glance down adds to it, and runs out the rest on its feet. (At LAND_SPEED, under its own cruise, a player
 * who looked down at the quay skimmed, hopped or tumbled every time: the owner, 9 December, "the gull should be able
 * to walk on the ground".)
 */
const STEADY_TOUCHDOWN = 16;
/** The run on touching down: the most of its speed it keeps on its feet (m/s), and the most it can stand on (m/s into it). */
const RUN_OUT = 3.2;
const TOUCHDOWN_INTO = 5;
/** handoff: (footing) Clipping a post: the speed it keeps, and how long before the next knock counts (s). */
const POST_KNOCK = 0.88;
const POST_KNOCK_GAP = 0.4;
/** How far out from a post a knock turns it, against along its side (a fraction). */
const POST_OUT = 0.3;
/** Settling on an edge: how near the drop the feet may stand (m), and how briskly it steps back from it (m/s). */
const EDGE_ROOM = 0.12;
const EDGE_STEP = 0.5;
/**
 * (O-125) A gull on its feet this near a perch's point (m) has walked onto it. Nearer than the reach of a landing
 * beside one (Mission.perchAt, 1.6 m) and of leaving one on foot (1.5 m), so that a gull at the edge of a perch's reach
 * is not on and off it at every step.
 */
export const WALK_ON_M = 1.2;
const WATER_LAND_SPEED = 17;
const SKIM_IMPACT = 4;
const TUMBLE_IMPACT = 9;
/** Onto a floor faster than LAND_SPEED and harder than this (m/s into it): a tumble; softer, a hop. */
const HOP_IMPACT = 9;
/** What a glancing wall contact leaves of the speed along the face, each step it scrapes. */
const WALL_SCRAPE = 0.985;
export const DROP_IMPACT = 15;
const CEILING = 150;
/** Kiting: the fastest it moves up or down on the view (m/s), and the most sink it can spill lift into (m/s). */
const KITE_VERTICAL = 2;
/** How fast a braking gull rises while it still has flying speed: the flare (m/s). */
const FLARE_CLIMB = 1.5;
/** The flare lifts from this fraction of the stall speed up (the wings pitched up, the tail fanned). */
const FLARE_FROM = 0.7;
/**
 * U-2 (the fourth review): while {land} is held (and not {flap}) the gull rises no more than this over the lowest it
 * has been since (m): the flare onto a ledge, and no more. Held into a headwind, the brake hangs the gull at the wind's
 * speed, and the flare, which is the speed it is losing, never ran out: it climbed 1.5 m/s for as long as it was held.
 */
export const LAND_FLARE_M = 1;
/** With {land} held and no flare in hand, it lets itself down over the ground at least this fast (m/s), rising air or not. */
export const LAND_SINK = 2;
/** (play10) {flap} held from before a landing takes the gull off again after this long on its feet or afloat (s). */
export const HELD_FLAP_S = 1;
const KITE_SPILL = 5;
/** How long the long call lasts (s). */
const CALL_TIME = 1.3;
/** (landfall) How long a peck at nothing takes (s). */
export const PECK_S = 0.32;
/** How far the landing assist reaches for a spot the view rests on (m). */
const LAND_ASSIST_REACH = 18;
/** Under a roof: how much clear air overhead (m) a take-off needs, else {flap} hops; and a plain hop's rise (m). */
const ROOF_CLEAR = 2.6;
const HOP_SKIP = 0.55;
/** A tiptoe's pace, as a share of the walk. */
const TIPTOE = 0.6;

/** Flapping for height gives this much of a full flap's thrust. */
const FLAP_HEIGHT_THRUST = 0.9;
const FLAP_BOTH_THRUST = 1.3;
/** How briskly the path pitches towards the view (1/s), and how briskly the bank follows the turn wanted. */
const PATH_GAIN = 3.5;
const ROLL_GAIN = 10;
/** Airspeed with the brake held in still air (m/s). */
const BRAKE_SPEED = 2.4;
/** Braking slower than it can glide, out of breath: wings up and tail spread, a parachute (m/s down). */
const BRAKE_DROP = 3.5;
/** Its breath, spent on a burst: how much of a full store the gentle beats of a braking descent use (to a burst's 1). */
const BRAKE_BREATH = 0.5;
/**
 * Take-off: the leap off its feet (m/s forward and up, over the ground), and how long the hard beats after it last
 * (s). The wind is added to it: into a breeze the leap is already flying speed through the air.
 */
const LEAP_FORWARD = 3;
const LEAP_UP = 3.5;
const LAUNCH_TIME = 1;
/** For this long after the leap (s) the brake waits: the first beats carry it up before it can settle again. */
const LAUNCH_COMMIT = 0.45;
/** How loud the take-off's beats are, if the player is not flapping as well (a hard flap is 1). */
const LAUNCH_NOISE = 0.5;
/** Wingbeat frequencies (Hz): the take-off's first beats, a hard burst, and the beat it keeps up all day. */
const BEAT_LAUNCH = 4.2;
const BEAT_BURST = 3.8;
const BEAT_CRUISE = 2.8;
/** Below the stall the tail pivot turns it; above this many times the stall it banks, as the bird does. */
const PIVOT_FADE = 1.3;
/** The slowest sink comes at this fraction of the best glide speed (1 / 3^¼, for the polar in flight/aero.ts). */
const MIN_SINK_FRACTION = 0.76;
/** How hard a slow gull flutters upwards flapping for height (m/s², at a standstill). */
const FLUTTER_ACCEL = 14;

/** The two styles of flight (see the top of this file). */
export type FlightStyle = 'steady' | 'natural';
export const FLIGHT_STYLES: readonly FlightStyle[] = ['steady', 'natural'];
export const DEFAULT_FLIGHT: FlightStyle = 'steady';

/**
 * Steady flight. The cruise it holds by itself (m/s), and how far either side of it before it starts or stops
 * flapping: the gap makes bouts (a few wingbeats, a glide), as a cruising gull flies.
 */
export const STEADY_CRUISE = 12;
const STEADY_BAND = 0.6;
/**
 * The thrust of its own wingbeat (m/s²), at most: what the bird's sustained power gives is less at flying speeds
 * (powerSustained / V), so a climb at cruise is about 1 m/s, as the bird's.
 */
const STEADY_THRUST = 3.5;
/**
 * Level and near its cruise the wingbeat is an easy one (m/s²): a little more than the drag, so a bout is six or seven
 * beats and the glide after it a second or so, as a gull crosses a harbour. (With the full beat it flapped for a
 * quarter of the time and sailed level for the rest: the owner, December 2026, "able to glide a bit longer than seems
 * logical".) Slow by STEADY_SLOW below the band, climbing, or banked into a turn, it beats in full.
 */
const STEADY_EASY = 1.5;
const STEADY_SLOW = 1;
/** The view this close to level (rad) means "hold this height"; beyond it the path follows the view, less this. */
export const STEADY_LEVEL = 0.16;
/** Holding height: how briskly it corrects (1/s), and the fastest it climbs or sinks through the air to do it (m/s). */
const STEADY_HOLD_GAIN = 0.8;
const STEADY_HOLD_RATE = 1.2;
/** It will not slow below this in a climb without a wingbeat of the player's (m/s): the stall stays well away. */
const STEADY_KEEP = 8.2;
/** Its turn: how briskly the path follows the view (1/s), and the fastest the path turns (rad/s). The bank and the lift
 * are the bird's (maxBank, maxLoad): until December 2026 the hands-off flight banked to 72° at 3.4 g, past the bird. */
const STEADY_TURN_GAIN = 5;
const STEADY_TURN_MAX = 2.9;
/** The bank keys turn the view this much faster (the turn they ask for, the gull can now fly). */
const STEADY_BANK_KEYS = 1.4;
/** How loud its own cruising wingbeat is (a hard flap is 1). */
const STEADY_NOISE = 0.25;
/** Walked off an edge, knocked or out of a tumble: how long it flies as nature made it before it collects itself (s). */
const STEADY_FALL = 1.5;
/** Its path steeper down than this (rad), it glides: it does not flap downhill. */
const STEADY_DOWNHILL = -0.35;
/**
 * handoff: ux-2. Into a headwind a gull flies faster through the air (folded wings, harder strokes), up to a point; in a
 * gale it is battered, and its best goes down again. HEADWIND_HELP is what a wingbeat can add to `flapMaxSpeed` (m/s)
 * at a headwind (m/s, where the gull is), joined by straight lines: nothing to 5 m/s, most at 11 (a fresh breeze at
 * height is comfortable), less beyond. However strong the headwind, flapping hard holds the gull to within
 * HEADWIND_FLOOR of it: in a gale at height it stands still or slips back slowly; low down, where the air is slower,
 * it makes ground; in the lee, more.
 *
 * (W-1) File 6's rule, and File 6's alone (`Gull.galeWay`, which its mission sets): flapping hard, the gull still
 * makes GALE_WAY.way m/s over the ground into any headwind up to GALE_WAY.to m/s, and from there less by a straight
 * line, down to the floor at GALE_WAY.end. Held to within a metre a second of sixteen and eighteen, a gull that
 * overshot the pontoon in that file's gale hung 45 m down the wind of it for as long as the player cared to hold the
 * key, with the last ferry leaving. Up high, in twenty and more, it still stands or slips back. Free flight's gale is
 * the bird's own: nothing is owed there, and tests/gull/weather.test.ts holds it as hard as it was.
 */
const HEADWIND_HELP: readonly (readonly [number, number])[] = [
  [5, 0],
  [11, 3.6],
  [13.2, 0.9],
];
const HEADWIND_FLOOR = -1;
const GALE_WAY = { way: 3.5, to: 18, end: 23 } as const;
/** What flapping hard keeps of a headwind, over the ground (m/s; negative: slipping back): the floor, or GALE_WAY. */
function headwindFloor(headwind: number, way: boolean): number {
  if (!way) return HEADWIND_FLOOR;
  const k = Math.max(0, Math.min(1, (headwind - GALE_WAY.to) / (GALE_WAY.end - GALE_WAY.to)));
  return GALE_WAY.way + (HEADWIND_FLOOR - GALE_WAY.way) * k;
}
/** The gale allowance: flapping hard into a headwind of GALE_FROM (m/s) and more, its burst does not run out (all of it
 * GALE_SPAN m/s later). A game rule: a real gull sits a gale out. */
const GALE_FROM = 8;
const GALE_SPAN = 4;

/** The speed through the air a wingbeat can still add to, in this headwind (m/s); `way`: with File 6's GALE_WAY. */
export function flapLimit(base: number, headwind: number, way = false): number {
  const k = HEADWIND_HELP;
  let help = 0;
  if (headwind >= k[k.length - 1]![0]) help = k[k.length - 1]![1];
  else
    for (let i = 1; i < k.length; i++) {
      const [x0, y0] = k[i - 1]!;
      const [x1, y1] = k[i]!;
      if (headwind < x1) {
        help = headwind <= x0 ? (i === 1 ? 0 : y0) : y0 + ((y1 - y0) * (headwind - x0)) / (x1 - x0);
        break;
      }
    }
  return Math.max(base + help, headwind + headwindFloor(headwind, way));
}

/**
 * What the wings are doing, for the model and the HUD: 'glide', 'soar' (gliding and going up: rising air), 'flap',
 * 'dive', 'stall', 'brake', 'flare' (braking near something to land on), 'hover' (braking and flapping), 'kite'
 * (hanging in a headwind), and off the wing 'ground', 'water', 'tumble', 'landing' (the landing assist's glide in).
 */
export type AirState = 'glide' | 'soar' | 'flap' | 'dive' | 'stall' | 'brake' | 'flare' | 'hover' | 'kite' | 'ground' | 'water' | 'tumble' | 'landing';

export const Mode = { Ground: 0, Air: 1, Water: 2, Tumble: 3, Snap: 4 } as const;
export type ModeId = (typeof Mode)[keyof typeof Mode];

export interface GullProfile {
  name: string;
  /** Below this airspeed the wing cannot hold the gull up (m/s). Lift grows as (speed / stallSpeed)². */
  stallSpeed: number;
  /** The speed the HUD and the coach call cruising (m/s). */
  cruiseSpeed: number;
  /** Flapping's thrust fades out at this airspeed (m/s). */
  flapMaxSpeed: number;
  maxSpeed: number;
  /** Thrust of a full flap (forward), m/s²; flapping for height gives FLAP_HEIGHT_THRUST of it, and lift. */
  flapThrust: number;
  /** How fast flapping for height climbs, near enough, with the view level (m/s). */
  flapLift: number;
  /** Unused since the flight model became a polar (glideRatio, bestGlideSpeed); kept so old profiles still fit. */
  drag: number;
  /** Unused, as `drag`. */
  diveDrag: number;
  brakeDecel: number;
  /** How briskly the gull turns its path towards the view (1/s): heavier profiles are slower. */
  turnRate: number;
  /** How fast the bank keys turn the heading (rad/s). */
  bankYawRate: number;
  /** The fastest the gull comes down when it is not diving (m/s): a stall is a flutter, not a plunge. */
  maxSink: number;
  walkSpeed: number;
  takeoffSpeed: number;
  climbFactor: number;
  maxPayload: number;
  payloadRegen: number;
  poopCooldown: number;
  /** Best lift-to-drag ratio in a glide, and the airspeed it comes at (m/s): the drag polar (flight/aero.ts). */
  glideRatio: number;
  bestGlideSpeed: number;
  /** The parasitic drag left with the wings tucked for a dive (fraction). */
  diveDragFactor: number;
  /** The most lift the wings bear, in g: the tightest turn and the hardest pull-out. */
  maxLoad: number;
  /** The steepest bank (rad), and how fast a bank builds and unwinds (rad/s). */
  maxBank: number;
  rollRate: number;
  /** The fastest the path turns (rad/s) at any speed, and how fast a slow or braking gull pivots without a bank. */
  maxTurnRate: number;
  pivotRate: number;
  /** Sink with the wings spread as an air brake, too slow to glide (m/s). */
  brakeSink: number;
  /** A headwind at least this strong (m/s) lets a braking gull hang in it: kiting. */
  kiteWind: number;
  /**
   * Mechanical power of its wingbeat (W/kg): what it can keep up, and a burst while its breath lasts. Thrust is power
   * over airspeed, and no more than `flapThrust` (a full stroke at a standstill). Optional: an older profile without
   * them takes the standard gull's, scaled by its flapThrust.
   */
  powerSustained?: number;
  powerBurst?: number;
  /** Seconds of the hardest work a full breath lasts, and seconds of easy flying to get it all back. */
  breathTime?: number;
  breathBack?: number;
}

export const STANDARD_PROFILE: GullProfile = {
  name: 'Standard gull',
  // docs/flight/herring-gull.md, rows 11 and 13: best glide 11 at 10 m/s, slowest sink 0.8 m/s at 7.6.
  glideRatio: 11,
  bestGlideSpeed: 10,
  diveDragFactor: 0.35,
  // Rows 19 and 20: at most 3 g, and the bank that gives it (70°).
  maxLoad: 3,
  maxBank: 1.23,
  rollRate: 4,
  maxTurnRate: 2.4,
  pivotRate: 1.6,
  brakeSink: 2.2,
  // Row 28: it hangs in a wind no slower than it can fly.
  kiteWind: 7,
  // Row 6: 48 N/m² and a lift coefficient of 1.8.
  stallSpeed: 6.6,
  cruiseSpeed: 12,
  // Rows 14 and 15.
  powerSustained: 20,
  powerBurst: 40,
  breathTime: 12,
  breathBack: 15,
  flapMaxSpeed: 17.5,
  maxSpeed: 32,
  flapThrust: 6.5,
  flapLift: 4.2,
  drag: 0.0045,
  diveDrag: 0.0016,
  brakeDecel: 10,
  turnRate: 3.2,
  bankYawRate: 1.8,
  maxSink: 8,
  walkSpeed: 2.4,
  takeoffSpeed: 7.5,
  climbFactor: 1,
  maxPayload: 3,
  payloadRegen: 20,
  poopCooldown: 0.35,
};

/** Held controls this step. */
export interface GullControls {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  flap: boolean;
  dive: boolean;
  land: boolean;
  scout: boolean;
}

export const NO_CONTROLS: GullControls = { forward: false, back: false, left: false, right: false, flap: false, dive: false, land: false, scout: false };

export interface Perch {
  id: string;
  name: string;
  hint: string;
  pos: V3;
  highlight?: boolean;
  /**
   * What the perch is for (m ODN): the table under the gutter, the stand below the roof. A gull that settles here turns
   * to look at it, once (Gull.faceSubject); the view follows. Without one it keeps looking the way it came.
   */
  look?: V3;
  /**
   * handoff: (wayin) A point the glide in comes down over (m ODN), as the curve's control point: File 4's crate ramp,
   * down through the loading hatch, is come down onto from straight above the hatch, not through its coaming.
   */
  via?: V3;
}

/** The furthest a gull turned to a perch's subject looks down or up (rad). */
export const FACE_PITCH = { down: -0.75, up: 0.35 };
/**
 * Gull Britannia: (leads) A landing is looked at to be made, so the feet came down with the view on bare roof. The view sets out
 * for a perch's subject `lead` seconds before they do (turningTo: the drawing's alone), and is there half a second after; and
 * where the perch has no subject, a look steeper than `from` comes up to `to` on its own bearing: the roofs ahead and the river.
 */
export const LANDED_LOOK = { lead: 0.45, from: -0.35, to: -0.12 } as const;

/** What the gull asks of the mission it is in. */
export interface GullHost {
  findPerch(from: V3, look: V3, maxDist: number, maxAngleDeg: number): Perch | undefined;
  perchAt(p: V3): Perch | undefined;
  spawnPoop(pos: V3, vel: V3): void;
  onLanded(water: boolean): void;
  onPerched(p: Perch): void;
  onTookOff(): void;
  onTumbled(impact: number): void;
  onPayloadEmpty(): void;
  onOutOfBounds(): void;
  /**
   * (seventh, X-1) A spot the landing assist must not choose (File 7: the cruiser's deck, where the hose waits). The
   * gull still comes down where it is flown; only the assist's glide is refused. None by default.
   */
  refuseSpot?(at: V3): boolean;
  /**
   * Gull Britannia: (leads) Whether a landing may lift the view from the roof it came down on to the town (Gull.faceSubject):
   * not where what the gull came for is at its feet. Without it, never.
   */
  liftsLook?(at: V3): boolean;
}

/** Things that happened in a step, for sound and pictures. */
export interface GullEvents {
  flap: boolean;
  land: boolean;
  splash: boolean;
  bonk: boolean;
  skim: boolean;
  poop: boolean;
  /** A hard arrival: a hop off the surface and a flutter (a scuffle of feet and wings, not a bonk). */
  hop?: boolean;
  /** The long call began this step (`call` and `longCall` are the same; the mission answers either). */
  call?: boolean;
  longCall?: boolean;
  /** A hop under a roof began (Gull.hop), and one came down on something. */
  jump?: boolean;
  hopLanded?: boolean;
}

const noEvents = (): GullEvents => ({ flap: false, land: false, splash: false, bonk: false, skim: false, poop: false, hop: false, call: false, longCall: false, jump: false, hopLanded: false });

/** How far to the side of the straight line a glide's arc may pass (m): its middle is carried on by up to 3 m. */
const SNAP_ARC_REACH = 4;
/** The end of a glide left out of the test (m from where the gull's middle comes to rest, a third of a metre over the spot). */
const SNAP_END_M = 0.45;

/**
 * Whether the glide from `from` by `ctrl` to `to` (the landing assist's curve) keeps out of these solids, by its
 * middle line. Its last half metre is not asked: it ends a hand over the very thing it lands on.
 */
function snapClear(from: V3, ctrl: V3, to: V3, solids: readonly Parameters<typeof segmentMeetsSolid>[0][]): boolean {
  const at = (t: number) => {
    const a = add(from, scale(sub(ctrl, from), t));
    const b = add(ctrl, scale(sub(to, ctrl), t));
    return add(a, scale(sub(b, a), t));
  };
  const N = 24;
  let a = from;
  for (let i = 1; i <= N; i++) {
    let b = at(i / N);
    const da = dist(a, to);
    if (da <= SNAP_END_M) break;
    const db = dist(b, to);
    if (db < SNAP_END_M) b = add(a, scale(sub(b, a), (da - SNAP_END_M) / Math.max(da - db, 1e-6)));
    for (const s of solids) if (segmentMeetsSolid(s, a, b)) return false;
    if (db < SNAP_END_M) break;
    a = b;
  }
  return true;
}

export class Gull {
  profile: GullProfile = { ...STANDARD_PROFILE };
  pos: V3 = v3();
  vel: V3 = v3();
  mode: ModeId = Mode.Ground;
  /** View heading (rad, 0 north, clockwise) and pitch (rad, > 0 up): the mouse sets these. */
  yaw = 0;
  pitch = 0;
  airSpeed = 0;
  sink = 0;
  flyDir: V3 = v3(0, 1, 0);
  flapping = false;
  /** Steady flight: the gull is flapping by itself (to hold its cruise or its height). Not the player's wingbeat. */
  ownFlap = false;
  /** The style of flight (see the top of this file). The mission sets it from the settings when it starts. */
  flight: FlightStyle = DEFAULT_FLIGHT;
  /** (W-1) Flapping hard it keeps its way into a gale (GALE_WAY): File 6 sets it, and no other file. */
  galeWay = false;
  braking = false;
  diving = false;
  landingAssist = false;
  /** The lowest it has been since {land} was pressed (m ODN), or undefined while it is not held: the flare's floor. */
  private landLow: number | undefined;
  scouting = false;
  controlsEnabled = true;
  perch: Perch | undefined;
  payload = 3;
  eatingTimer = 0;
  timeInMode = 0;
  lastImpact = 0;
  /** Flap cycle (counts up while flapping; the fraction is the wing's phase). */
  flapPhase = 0;
  /** Walking cycle, for the legs. */
  walkPhase = 0;
  /** Turn rate of the view (rad/s, smoothed), for banking. */
  yawRate = 0;
  /** The air's velocity where the gull is (m/s), as of its last step aloft. */
  wind: V3 = v3();
  /** Bank (rad): positive is the right wing down (turning right). Zero off the wing. */
  roll = 0;
  /** The flight path's climb angle through the air (rad), its turn rate (rad/s, clockwise) and the lift in g. */
  gamma = 0;
  turnRate = 0;
  load = 1;
  /** How loud the gull is, 0 (gliding, standing) to 1 (flapping): guards hear it (guard.ts gullNoise). */
  noise = 0;
  /** What the wings are doing (see AirState). */
  airState: AirState = 'ground';
  /** Hanging in a headwind on the brake, without a wingbeat. */
  kiting = false;
  /**
   * Its breath (0 to 1): what is left for a burst of hard beats (powerBurst). Spent by the player's wingbeat, the
   * take-off and the beats of a braking descent; it comes back while the bird glides or cruises. Never a fail: empty,
   * the bird flies on its sustained power.
   */
  breath = 1;
  /** The long call: seconds left of it (head thrown back, bill open), 0 when quiet. */
  callTimer = 0;
  /** (landfall, O-128 1b) A peck at nothing: seconds left of it, for the drawing alone (a miss: Mission.interact). */
  peckTimer = 0;
  /** Hopping under a roof (see jump), and for how long; the highest a hop can rise (m): less with a heavy load. */
  hopping = false;
  hopTime = 0;
  hopReach = 2.3;
  /** Walking on tiptoe ({land} held on the ground): slow, and quieter on a floor that rings. */
  tiptoe = false;
  /** How many times it has turned to look at what a perch is for (faceSubject): the view sweeps after it. */
  faced = 0;
  /** handoff: m5. The platform the gull is standing on (a ferry's deck): it is carried with it. */
  riding: Platform | undefined;
  /** (O-125) On its feet beyond every perch's reach since it was last put down or last on one: so it can walk onto one. */
  private offPerches = false;
  events: GullEvents = noEvents();

  private payloadTimer = 0;
  private poopCooldown = 0;
  private tumbleTimer = 0;
  private offFloor = 0;
  private landCooldown = 0;
  /** The perch the gull last stepped or fell off, and for how long it will not be drawn back to it (s). */
  private leftPerch?: Perch;
  private leftPerchT = 0;
  private recoverAssist = 0;
  /** handoff: (footing) Since the last knock on a post (s). */
  private postKnock = 0;
  /** Flap held since before the gull landed: it must be released before it takes off again. */
  private flapBlocked = false;
  private flapHeld = false;
  /** Flapping for height ({flap} held) in the air: the climb the coach teaches in steady flight. */
  get climbing(): boolean {
    return this.mode === Mode.Air && this.flapping && this.flapHeld;
  }
  private prevYaw = 0;
  private boundTimer = 0;
  /** Just launched: the first wingbeats lift more. */
  private launchTimer = 0;
  /** A hop and a flutter after a hard arrival. */
  private flutterTimer = 0;
  private callCooldown = 0;
  private callPending = false;
  /** Whether `wind` is the wind of the last step aloft (false after a change of mode). */
  private windSet = false;
  /** Steady flight: the height it is holding (m), and whether it is holding one. */
  private holdH = 0;
  private holding = false;
  /**
   * In the air by a take-off (not by walking off an edge, nor out of a tumble): steady flight starts at once. Set by
   * takeOff; a test that puts the gull straight into the air at speed sets it to fly steady from the first step.
   */
  launched = false;
  private snap = { from: v3(), ctrl: v3(), to: v3(), t: 0, dur: 1, perch: undefined as Perch | undefined, look: undefined as { yaw: number; pitch: number } | undefined };

  setProfile(p: Partial<GullProfile>): void {
    this.profile = { ...STANDARD_PROFILE, ...p };
    this.payload = Math.min(this.payload, this.profile.maxPayload);
  }

  spawn(pos: V3, yaw: number, pitch = -0.15): void {
    this.pos = { ...pos };
    this.yaw = yaw;
    this.pitch = pitch;
    this.prevYaw = yaw;
    this.flyDir = this.lookDir();
    this.vel = v3();
    this.airSpeed = 0;
    this.sink = 0;
    this.payload = this.profile.maxPayload;
    this.breath = 1;
    this.riding = undefined;
    this.offPerches = false;
    this.setMode(Mode.Ground);
  }

  lookDir(): V3 {
    return dirOf(this.yaw, this.pitch);
  }

  flatDir(): V3 {
    return dirOf(this.yaw, 0);
  }

  eye(): V3 {
    return v3(this.pos.e, this.pos.n, this.pos.h + EYE);
  }

  speed(): number {
    return len(this.vel);
  }

  /** Wings beating, the player's or its own: what the model shows. */
  get wingbeat(): boolean {
    return this.flapping || this.ownFlap || this.launching;
  }

  /** In the hard beats of a take-off. */
  get launching(): boolean {
    return this.mode === Mode.Air && this.launchTimer > 0;
  }

  /**
   * How deep the wingbeat is, for the model (0 to 1): full and quick at take-off and in a burst, shallower as the breath
   * runs out, shallow in its own cruise.
   */
  get beatDepth(): number {
    if (this.launching) return 1;
    if (this.flapping) return 0.7 + 0.3 * Math.min(1, this.breath / 0.3);
    return this.ownFlap ? 0.5 : 0;
  }

  /** The power its wingbeat can give now (W/kg): its sustained power, and the burst while its breath lasts. */
  power(): number {
    const P = this.profile;
    const k = P.flapThrust / STANDARD_PROFILE.flapThrust;
    const sus = (P.powerSustained ?? STANDARD_PROFILE.powerSustained!) * k;
    const burst = (P.powerBurst ?? STANDARD_PROFILE.powerBurst!) * k;
    return sus + (burst - sus) * Math.min(1, this.breath / 0.15);
  }

  /** Its burst power (W/kg): what it has with its breath. */
  private burstPower(): number {
    const P = this.profile;
    return (P.powerBurst ?? STANDARD_PROFILE.powerBurst!) * (P.flapThrust / STANDARD_PROFILE.flapThrust);
  }

  /** The sustained power (W/kg): what its own cruising beat may use. */
  private sustainedPower(): number {
    const P = this.profile;
    return (P.powerSustained ?? STANDARD_PROFILE.powerSustained!) * (P.flapThrust / STANDARD_PROFILE.flapThrust);
  }

  /** Spend (rate > 0, a share of a burst) or recover the breath over dt. */
  private breathe(dt: number, spend: number): void {
    const P = this.profile;
    if (spend > 0) this.breath = Math.max(0, this.breath - (spend * dt) / (P.breathTime ?? STANDARD_PROFILE.breathTime!));
    else this.breath = Math.min(1, this.breath + dt / (P.breathBack ?? STANDARD_PROFILE.breathBack!));
  }

  isAirborne(): boolean {
    return this.mode === Mode.Air || this.mode === Mode.Tumble || this.mode === Mode.Snap;
  }

  isPerched(): boolean {
    return this.mode === Mode.Ground && this.perch !== undefined;
  }

  modeName(): string {
    switch (this.mode) {
      case Mode.Ground:
        return this.perch ? 'PERCHED' : 'ON FOOT';
      case Mode.Water:
        return 'AFLOAT';
      case Mode.Tumble:
        return 'TUMBLING';
      case Mode.Snap:
        return 'LANDING';
      default:
        if (this.kiting) return 'KITING';
        if (this.braking) return 'BRAKING';
        if (this.diving) return 'DIVING';
        if (this.flapping) return 'FLAPPING';
        if (this.airSpeed < this.profile.stallSpeed) return 'STALLING';
        if (this.airState === 'soar') return 'SOARING';
        return 'GLIDING';
    }
  }

  /** Mouse look (radians), with sensitivity and invert-Y already applied. */
  look(dYaw: number, dPitch: number): void {
    this.yaw = wrapAngle(this.yaw + dYaw);
    this.pitch = Math.max(-1.48, Math.min(1.48, this.pitch + dPitch));
  }

  setMode(m: ModeId): void {
    this.windSet = false;
    this.hopping = false;
    this.tiptoe = false;
    // Down again (on anything): the perch it stepped off may have it back.
    if (m !== Mode.Air) this.leftPerchT = 0;
    this.mode = m;
    this.timeInMode = 0;
    this.holding = false;
    this.ownFlap = false;
    this.launched = false;
  }

  // ------------------------------------------------------------------ step

  step(dt: number, c: GullControls, world: World, host: GullHost): void {
    const ctl = this.controlsEnabled ? c : NO_CONTROLS;
    this.events = noEvents();
    this.callTimer = Math.max(0, this.callTimer - dt);
    this.callCooldown = Math.max(0, this.callCooldown - dt);
    if (this.callPending) {
      this.callPending = false;
      this.events.call = true;
      this.events.longCall = true;
    }
    this.timeInMode += dt;
    this.landCooldown = Math.max(0, this.landCooldown - dt);
    this.leftPerchT = Math.max(0, this.leftPerchT - dt);
    this.recoverAssist = Math.max(0, this.recoverAssist - dt);
    this.postKnock = Math.max(0, this.postKnock - dt);
    this.poopCooldown = Math.max(0, this.poopCooldown - dt);
    this.scouting = ctl.scout && this.mode !== Mode.Tumble;
    // handoff: m5. Standing on something that has moved this step (a ferry's deck), the gull goes with it.
    if (this.mode === Mode.Ground && this.riding) {
      // handoff: m6. And round with it, if it turned (a boat following the river).
      if (world.platformMoved(this.riding)) {
        this.pos = world.carried(this.riding, this.pos);
        if (this.riding.turn) this.yaw += this.riding.turn.yaw;
      }
    }
    const rode = this.mode === Mode.Ground ? this.riding : undefined; // handoff: (movers)
    switch (this.mode) {
      case Mode.Ground:
      case Mode.Water:
        this.groundStep(dt, ctl, world, host);
        break;
      case Mode.Air:
        this.airStep(dt, ctl, world, host);
        break;
      case Mode.Tumble:
        // (play10, B-23) A key let go in the tumble is let go: `flapHeld` was left as the last beat in the air had it, so
        // a gull knocked down with {flap} held came to its feet deaf to the next press until that was let go as well.
        this.flapHeld &&= ctl.flap;
        this.tumbleStep(dt, world, host);
        break;
      case Mode.Snap:
        this.snapStep(dt, host, world);
        break;
    }
    // handoff: (movers) Off a moving deck or a bus's roof into the air: the gull goes with the speed it had on it.
    if (rode && this.mode !== Mode.Ground && this.mode !== Mode.Water) {
      this.vel = add(this.vel, rode.vel);
      // In the air it flies on its speed through the air (the air step makes `vel` from it), so the deck's goes there too.
      if (this.mode === Mode.Air) {
        const va = add(scale(this.flyDir, this.airSpeed), rode.vel);
        this.airSpeed = len(va);
        if (this.airSpeed > 1e-6) this.flyDir = scale(va, 1 / this.airSpeed);
        this.sink = -va.h;
        this.gamma = Math.asin(Math.max(-1, Math.min(1, this.flyDir.h)));
      }
    }
    this.riding = this.mode === Mode.Ground && world.platforms.length ? world.platformUnder(this.pos, RADIUS) : undefined;
    this.flutterTimer = Math.max(0, this.flutterTimer - dt);
    if (this.mode !== Mode.Air) {
      this.kiting = false;
      this.roll *= Math.exp(-8 * dt);
      this.turnRate = 0;
      this.load = 1;
      this.airState = this.mode === Mode.Ground ? 'ground' : this.mode === Mode.Water ? 'water' : this.mode === Mode.Tumble ? 'tumble' : 'landing';
      this.noise = this.flutterTimer > 0 ? 0.6 : 0;
    }
    // Payload regenerates; eating counts down.
    if (this.payload < this.profile.maxPayload) {
      this.payloadTimer += dt;
      if (this.payloadTimer >= this.profile.payloadRegen) {
        this.payloadTimer = 0;
        this.payload++;
      }
    } else this.payloadTimer = 0;
    if (this.eatingTimer > 0) this.eatingTimer -= dt;
    if (this.peckTimer > 0) this.peckTimer -= dt;
    this.boundsStep(dt, world, host);
    const dy = wrapAngle(this.yaw - this.prevYaw);
    this.yawRate += (dy / Math.max(dt, 1e-4) - this.yawRate) * (1 - Math.exp(-8 * dt));
    this.prevYaw = this.yaw;
  }

  private groundStep(dt: number, c: GullControls, world: World, host: GullHost): void {
    const onWater = this.mode === Mode.Water;
    const ix = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    const iz = (c.forward ? 1 : 0) - (c.back ? 1 : 0);
    const f = this.flatDir();
    // Right of the heading (clockwise 90°).
    const r = v3(f.n, -f.e, 0);
    let dir = add(scale(f, iz), scale(r, ix));
    const dl = len(dir);
    if (dl > 1) dir = scale(dir, 1 / dl);
    let spd = this.profile.walkSpeed * (onWater ? 0.6 : 1) * (c.dive ? 1.6 : 1);
    if (this.eatingTimer > 0) spd *= 0.4;
    // handoff: m4. Walking with {land} held is a tiptoe: slow and quiet (File 4's deck plates hear the rest).
    this.tiptoe = !onWater && c.land;
    if (this.tiptoe) spd *= TIPTOE;
    const accel = this.hopping ? 6 : 18;
    // handoff: (footing) Just down on an edge, standing still: it steps back from the drop until its feet are clear of it.
    let want = scale(dir, spd);
    if (!onWater && !this.hopping && dl < 0.1 && this.timeInMode < 2 && !this.riding) {
      const away = this.edgeAway(world);
      if (away) want = scale(away, EDGE_STEP);
    }
    // A hop carries on in the air as it began; the keys only nudge it.
    if (!this.hopping || (dl > 0.1 && this.vel.h < 0.5)) {
      // Towards the wanted velocity along the line to it, not east and north apart: taken an axis at a time, a gull
      // walking aslant into a wall that lies askew of the map crept along it by the map's axes, and against a car
      // parked at 64 degrees it slid to port while walking to starboard.
      const de = want.e - this.vel.e;
      const dn = want.n - this.vel.n;
      const d = Math.hypot(de, dn);
      const k = d <= accel * dt ? 1 : (accel * dt) / d;
      this.vel.e += de * k;
      this.vel.n += dn * k;
    }
    if (onWater) this.vel.h = (world.waterLevel + 0.12 + Math.sin(this.timeInMode * 2) * 0.04 - this.pos.h) * 6;
    else this.vel.h -= GRAVITY * dt;

    const res = this.move(dt, world);
    if (dl > 0.1) this.walkPhase += dt * (onWater ? 6 : 13);
    if (this.perch && dist(this.pos, this.perch.pos) > 1.5) this.perch = undefined;
    // (O-125) Walked onto a perch: it is on it as if it had glided there, and the mission is told. The owner came down
    // on File 1's station roof, walked to the marker and "it doesn't recognise I'm there": only the glide told anybody.
    // The view is left alone (faceSubject is for an arrival by air): the player is walking where they look.
    // Walked on, not found standing there: a gull put down at a perch (the nest, at a file's first second) has been
    // told nothing and is told nothing until it has been off every perch and come back (`offPerches`). Nor is one
    // carried past a perch on a deck it is standing still on.
    if (!this.perch && !onWater && !this.hopping) {
      const p = host.perchAt(this.pos);
      if (!p) this.offPerches = true;
      else if (this.offPerches && (dl > 0.1 || !this.riding) && dist(this.pos, p.pos) < WALK_ON_M) {
        this.perch = p;
        this.offPerches = false;
        host.onPerched(p);
      }
    }
    if (this.hopping) {
      // handoff: m4. A hop under a roof: up and down on the feet, never a take-off; it lands on whatever it meets.
      this.hopTime += dt;
      const floor = res.contacts.some((k) => k.floor && k.normal.h > 0.6);
      if (floor && this.vel.h <= 0.01 && this.hopTime > 0.08) {
        this.hopping = false;
        this.vel.h = 0;
        this.offFloor = 0;
        this.events.land = true;
        this.events.hopLanded = true;
        this.perch = host.perchAt(this.pos);
        host.onLanded(false);
      } else if (this.hopTime > 2.5) {
        this.hopping = false;
        this.startFall();
      }
      return;
    }
    if (onWater) {
      if (this.pos.h > world.waterLevel + 0.9) {
        this.startFall();
        return;
      }
    } else {
      const floor = res.contacts.some((k) => k.floor);
      const support = world.supportUnder(this.pos, RADIUS);
      const feet = this.pos.h - RADIUS;
      if (floor || feet - support.h < 0.35) {
        // Snap down onto steps and slopes while walking.
        if (feet - support.h < 0.35 && feet > support.h) this.pos.h = support.h + RADIUS;
        if (this.vel.h < 0) this.vel.h = 0;
        this.offFloor = 0;
        if (support.water) this.setMode(Mode.Water);
      } else {
        this.offFloor += dt;
        if (this.offFloor > 0.22) {
          this.startFall();
          return;
        }
      }
    }
    // Take off on flap, a moment after landing; a flap held from before the landing must be pressed again, or kept down.
    // (play10) A key held since the air does not take off again at once, but held for a second on the ground it means it: a
    // gull that came down on a roof still climbing stood there with {flap} down and nothing happened, for good.
    if (!c.flap || this.timeInMode > HELD_FLAP_S) this.flapBlocked = false;
    if (c.flap && !this.flapBlocked && this.timeInMode > 0.2) {
      // handoff: m4. Under a roof (in a room of the world, with the deckhead just overhead) {flap} is a hop (jump).
      if (!onWater && this.roofed(world)) {
        this.jump(world);
        return;
      }
      // handoff: m4. In a room, out through a hatch or up a shaft: straight up, not away along the floor.
      this.takeOff(host, !!world.rooms.length && !!world.roomAt(this.pos.e, this.pos.n, this.pos.h), world);
      return;
    }
  }

  /**
   * handoff: (footing) Which way is away from a drop within EDGE_ROOM of the feet (a unit vector in plan), or undefined
   * if the feet are clear of one, or there are drops on both sides (a ridge, a wall top: it stays where it is).
   */
  private edgeAway(world: World): V3 | undefined {
    const feet = this.pos.h - RADIUS;
    let e = 0;
    let n = 0;
    let drops = 0;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const de = Math.sin(a);
      const dn = Math.cos(a);
      if (world.supportUnder(v3(this.pos.e + de * EDGE_ROOM, this.pos.n + dn * EDGE_ROOM, this.pos.h), RADIUS, 0.3).h < feet - 0.3) {
        e -= de;
        n -= dn;
        drops++;
      }
    }
    if (!drops || drops > 3) return undefined;
    const l = Math.hypot(e, n);
    if (l < 0.5) return undefined;
    // Only where there is floor to step back onto.
    const to = v3(this.pos.e + (e / l) * EDGE_ROOM, this.pos.n + (n / l) * EDGE_ROOM, 0);
    if (Math.abs(world.supportUnder(v3(to.e, to.n, this.pos.h), RADIUS, 0.3).h - feet) > 0.3) return undefined;
    return v3(e / l, n / l, 0);
  }

  /** In a room of the world with something solid within a body's height overhead: no room to take off. */
  roofed(world: World): boolean {
    if (!world.rooms.length || !world.roomAt(this.pos.e, this.pos.n, this.pos.h)) return false;
    const hit = world.raycast(this.pos, add(this.pos, v3(0, 0, ROOF_CLEAR)));
    return !!hit && !hit.water;
  }

  /**
   * A hop: up off the feet and on, a little ahead. If there is something to stand on just ahead and above (a table,
   * a bunk, a pipe run), the hop is just high enough to land on it; else it is a short skip. `hopReach` limits how
   * high (a heavy thing in the beak keeps it low). The flap is held: it must be let go before the next.
   */
  private jump(world: World): void {
    const f = this.flatDir();
    const feet = this.pos.h - RADIUS;
    let rise = HOP_SKIP;
    let edge = 0;
    for (const d of [0.55, 0.85, 1.15]) {
      const top = world.supportUnder(v3(this.pos.e + f.e * d, this.pos.n + f.n * d, feet + this.hopReach + RADIUS), RADIUS, 0.05).h;
      if (Number.isFinite(top) && top > feet + 0.2 && top - feet + 0.12 > rise) {
        rise = Math.min(this.hopReach, top - feet + 0.12);
        if (!edge) edge = d;
      }
    }
    // Up to the step the feet can climb (world.STEP), plus a little: it lands on the top as it passes over the edge.
    // A skip under a low deckhead (on a pipe run) keeps its head down and goes further along instead.
    const over = world.raycast(this.pos, add(this.pos, v3(0, 0, 1.5)));
    const headroom = over ? over.point.h - (this.pos.h + RADIUS) : 1.5;
    const low = rise <= HOP_SKIP && headroom < 0.5;
    const vUp = low ? Math.sqrt(2 * GRAVITY * Math.max(0.02, headroom - 0.08)) : Math.sqrt(2 * GRAVITY * Math.max(0.2, rise - 0.3));
    // Onto a ledge: up first, and over its edge at the top of the hop (a pipe overhead has nothing under it to land on).
    const fwd = edge ? Math.max(0.35, Math.min(1.4, (edge - 0.1) / (vUp / GRAVITY))) : Math.max(Math.hypot(this.vel.e, this.vel.n), low ? 1.4 : 0.9);
    this.vel = v3(f.e * fwd, f.n * fwd, vUp);
    this.hopping = true;
    this.hopTime = 0;
    this.flapBlocked = true;
    this.perch = undefined;
    this.events.jump = true;
  }

  /**
   * Off the feet: a leap and a second of hard beats (LAUNCH_TIME), as a herring gull takes off (docs/flight/herring-gull.md,
   * rows 22 to 25). The leap is over the ground; given the world, the wind where it stands is taken off it, so that into
   * a breeze it is flying through the air at once. Out of a hatch, straight up.
   */
  takeOff(host?: GullHost, straightUp = false, world?: World): void {
    const f = this.flatDir();
    const k = this.profile.takeoffSpeed / STANDARD_PROFILE.takeoffSpeed;
    const leap = straightUp ? v3(f.e * 0.5 * k, f.n * 0.5 * k, LEAP_UP * 1.4 * k) : v3(f.e * LEAP_FORWARD * k, f.n * LEAP_FORWARD * k, LEAP_UP * k);
    const w = world ? world.wind(this.pos.e, this.pos.n, this.pos.h + 1) : v3();
    const va = sub(leap, w);
    this.airSpeed = len(va);
    this.flyDir = this.airSpeed > 1e-6 ? scale(va, 1 / this.airSpeed) : v3(0, 0, 1);
    this.sink = -va.h;
    this.gamma = Math.asin(Math.max(-1, Math.min(1, this.flyDir.h)));
    this.roll = 0;
    this.perch = undefined;
    this.landCooldown = 0.45;
    this.setMode(Mode.Air);
    this.launched = true;
    this.launchTimer = LAUNCH_TIME;
    if (world) {
      this.wind = w;
      this.windSet = true;
    }
    this.flapPhase = 0;
    this.events.flap = true;
    host?.onTookOff();
  }

  private startFall(): void {
    const hs = Math.hypot(this.vel.e, this.vel.n);
    this.flyDir = norm(add(this.flatDir(), v3(0, 0, -0.15)));
    this.airSpeed = Math.max(hs, 4.5);
    this.sink = -this.flyDir.h * this.airSpeed;
    // A gull that walks off its perch means to leave it: the slow fall that follows must not settle it back there.
    this.leftPerch = this.perch;
    this.leftPerchT = this.perch ? 1.5 : 0;
    this.perch = undefined;
    this.landCooldown = 0.25;
    this.setMode(Mode.Air);
  }

  private airStep(dt: number, c: GullControls, world: World, host: GullHost): void {
    const P = this.profile;
    const canFlap = this.eatingTimer <= 0;
    const fwdIn = c.forward && canFlap;
    const liftIn = c.flap && canFlap;
    this.flapHeld = c.flap;
    this.landingAssist = c.land;
    this.landLow = c.land && !liftIn ? Math.min(this.landLow ?? this.pos.h, this.pos.h) : undefined;
    // (Just off its feet, the first beats carry it up before it can brake: LAUNCH_COMMIT.)
    this.braking = (c.back || c.land) && this.launchTimer <= LAUNCH_TIME - LAUNCH_COMMIT;
    this.diving = c.dive && !this.braking;
    this.flapping = fwdIn || liftIn;
    this.launchTimer = Math.max(0, this.launchTimer - dt);
    const turn = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    this.yaw = wrapAngle(this.yaw + turn * P.bankYawRate * (this.flight === 'steady' ? STEADY_BANK_KEYS : 1) * dt);

    // Landing assist: glide onto a perch in view, or onto any flat spot the view rests on (a ledge, a rail, a deck).
    if (this.landingAssist) {
      // (Not through a roof with air under it: startSnapTo. A perch on Kingswear's shed seen from under it is no
      // place to glide to, and the view's own spot is tried next.)
      const p = host.findPerch(this.pos, this.lookDir(), 18, 42);
      if (p && this.startSnap(p, world)) return;
      const spot = this.landingSpot(world);
      if (spot && !host.refuseSpot?.(spot) && this.startSnapTo(spot, undefined, world)) return;
    }
    // A slow hover down near a perch settles onto it (not while climbing away).
    if (this.airSpeed < 5 && this.landCooldown <= 0 && !liftIn && (this.braking || this.sink > 0.5)) {
      const near = host.findPerch(this.pos, this.lookDir(), 1.8, 180);
      if (near && !(near === this.leftPerch && this.leftPerchT > 0) && this.startSnap(near, world)) return;
    }

    // Inertia: when the wind about the gull changes (a gust, the lee of a roof), its speed over the ground carries on
    // for the moment and its speed through the air takes up the change.
    const w = world.wind(this.pos.e, this.pos.n, this.pos.h);
    let va = scale(this.flyDir, this.airSpeed);
    if (this.windSet) va = sub(va, sub(w, this.wind));
    this.wind = w;
    this.windSet = true;

    // The headwind on the view's heading: what a braking gull can hang in.
    const f = this.flatDir();
    const headwind = -(w.e * f.e + w.n * f.n);
    this.kiting = c.back && !c.land && !liftIn && headwind >= P.kiteWind;
    if (this.braking) {
      this.holding = false;
      va = this.brakeAir(dt, va, headwind, c, liftIn, w);
    } else va = this.flyAir(dt, va, fwdIn, liftIn, world, headwind, canFlap);
    // handoff: m4. In a room (a hull, a shaft, a hatchway) flapping for height is a flutter, up, not along; and the
    // brake is a parachute, straight down.
    const indoors = (liftIn || this.braking) && world.rooms.length > 0 && !!world.roomAt(this.pos.e, this.pos.n, this.pos.h);
    if (indoors && liftIn) {
      const k = 1 - Math.exp(-6 * dt);
      const up = P.flapLift * P.climbFactor * 1.2;
      const along = fwdIn ? 1.2 : 0;
      va = v3(va.e + (f.e * along - va.e) * k, va.n + (f.n * along - va.n) * k, va.h + (up - va.h) * k);
    } else if (indoors) {
      const k = 1 - Math.exp(-6 * dt);
      va = v3(va.e * (1 - k), va.n * (1 - k), va.h);
    }

    this.airSpeed = len(va);
    this.flyDir = this.airSpeed > 1e-6 ? scale(va, 1 / this.airSpeed) : this.flatDir();
    this.sink = -va.h;

    // Over the ground the gull goes with the wind, and rises where the air rises.
    this.vel = add(va, w);
    const pre = { ...this.vel };
    const res = this.move(dt, world);
    this.airContacts(pre, res.contacts, host);
    this.airStateNow(world, liftIn);

    // The breath: a burst (the player's wingbeat, the take-off) spends it, the gentle beats of a braking descent spend
    // some, and easy flying gives it back.
    const hard = (this.flapping || this.launching) && this.mode === Mode.Air;
    const letDown = this.braking && this.ownFlap;
    this.breathe(dt, hard ? 1 : letDown ? BRAKE_BREATH : 0);
    if (this.flapping || this.launching) {
      // Herring gull wingbeats (docs/flight/herring-gull.md, rows 16 to 18): quick and full at take-off and in a burst,
      // slowing to its cruising beat as the breath runs out.
      const prev = this.flapPhase;
      const f = this.launching ? BEAT_LAUNCH : BEAT_CRUISE + (BEAT_BURST - BEAT_CRUISE) * Math.min(1, this.breath / 0.3);
      this.flapPhase += dt * f;
      if (Math.floor(this.flapPhase) !== Math.floor(prev) || prev === 0) this.events.flap = true;
    } else if (this.ownFlap) {
      // Its own cruising wingbeat: slower and shallower than a hard flap, and not a sound worth a cue.
      this.flapPhase += dt * BEAT_CRUISE;
    } else this.flapPhase = 0;
  }

  /**
   * Flight on the wing: a point mass with a drag polar (flight/aero.ts). The view says where to go; the gull banks to
   * turn there and uses its lift to bring its path to the view's pitch, as far as its speed allows. Speed comes from
   * height, from flapping, and from rising air, and goes in drag, in climbing and in hard turns.
   */
  private flyAir(dt: number, va: V3, fwdIn: boolean, liftIn: boolean, world: World, headwind = 0, canFlap = true): V3 {
    const P = this.profile;
    // (Not in a room of the world, a hull or a shaft: there is no cruising there, and its own wingbeat would ring.)
    // Off balance (walked off an edge, knocked, out of a tumble) it flies as nature made it for STEADY_FALL first, so
    // that a step down is a step down and a knock is a knock; then it collects itself.
    const steady =
      this.flight === 'steady' && (this.launched || this.timeInMode > STEADY_FALL) && !(world.rooms.length > 0 && world.roomAt(this.pos.e, this.pos.n, this.pos.h));
    const flapMax = flapLimit(P.flapMaxSpeed, headwind, this.galeWay);
    let V = len(va);
    let gamma = V > 0.3 ? Math.asin(Math.max(-1, Math.min(1, va.h / V))) : this.gamma;
    let psi = Math.hypot(va.e, va.n) > 0.3 ? Math.atan2(va.e, va.n) : this.yaw;
    const Vd = Math.max(V, 3);

    // Thrust: a full flap for speed, part of one for height; it fades out towards flapMaxSpeed. At flying speeds it is
    // the bird's power over its speed (power(): a burst while the breath lasts), which is what limits its climb.
    const fade = Math.max(0, Math.min(1, (flapMax + 1 - V) / 2));
    const launching = this.launchTimer > 0 && canFlap;
    // A gale allowance (a game rule, not the bird's: docs/flight/herring-gull.md): flapping hard into a strong headwind
    // it has its burst whatever its breath, from none at GALE_FROM to all of it GALE_SPAN later, so that a gale can be
    // worked against low down and in the lee, as File 6 asks. Up high it still stands still or slips back.
    const gale = fwdIn ? Math.max(0, Math.min(1, (headwind - GALE_FROM) / GALE_SPAN)) : 0;
    const byPower = Math.max(this.power(), this.sustainedPower() + (this.burstPower() - this.sustainedPower()) * gale) / Math.max(V, 1);
    // (Both at once is flapping as hard as a gull can: the steepest climb. The take-off's beats are as hard.)
    const stroke = fwdIn && liftIn ? P.flapThrust * FLAP_BOTH_THRUST : fwdIn || launching ? P.flapThrust : liftIn ? P.flapThrust * FLAP_HEIGHT_THRUST : 0;
    let thrust = Math.min(stroke, byPower) * fade;
    const tuck = this.diving ? P.diveDragFactor : 1;

    // Steady flight: its own wingbeat holds the cruise, in bouts (start below the band, stop above it). Not in a dive,
    // not with something in the beak being eaten, and not when the player's wingbeat is doing the work.
    if (steady && canFlap && !this.diving && !fwdIn && !liftIn) {
      // (Nor going steeply down: the height gives it speed enough. A slow gull, below the stall, flaps all the same.)
      if (V < STEADY_CRUISE - STEADY_BAND && (gamma > STEADY_DOWNHILL || V < P.stallSpeed)) this.ownFlap = true;
      else if (gamma < STEADY_DOWNHILL && V >= P.stallSpeed) this.ownFlap = false;
      else if (V > STEADY_CRUISE + STEADY_BAND) this.ownFlap = false;
    } else this.ownFlap = false;
    const lagging = (STEADY_CRUISE - STEADY_BAND - V) / STEADY_SLOW;
    const uphill = (gamma - 0.02) / 0.06;
    const turning = (Math.abs(this.roll) - 0.15) / 0.25;
    const effort = Math.max(0, Math.min(1, Math.max(lagging, uphill, turning)));
    // (Its own beat is the bird's sustained power at most: it can keep it up all day.)
    const ownThrust = this.ownFlap
      ? Math.min((STEADY_EASY + (STEADY_THRUST - STEADY_EASY) * effort) * (P.flapThrust / STANDARD_PROFILE.flapThrust), this.sustainedPower() / Math.max(V, 1))
      : 0;
    thrust = Math.max(thrust, ownThrust);

    // Where the path should point: the view's pitch, raised while flapping for height.
    const viewPitch = this.landingAssist ? Math.max(-0.45, Math.min(0, this.pitch)) : this.pitch;
    let gCmd = Math.max(-1.35, Math.min(1.25, viewPitch));
    // Steady flight: the view near level holds the height it is at; beyond, the path follows the view less that margin,
    // so that a glance at the roofs below is not a descent. The hold is gentle (STEADY_HOLD_RATE through the air): in
    // rising or sinking air, a lee or a ridge, the gull still goes with the air, and works its way back.
    const holdNow = steady && !this.diving && !liftIn && !this.landingAssist && Math.abs(viewPitch) < STEADY_LEVEL;
    if (holdNow) {
      if (!this.holding) this.holdH = this.pos.h;
      const want = Math.max(-STEADY_HOLD_RATE, Math.min(STEADY_HOLD_RATE, STEADY_HOLD_GAIN * (this.holdH - this.pos.h)));
      gCmd = Math.asin(Math.max(-0.5, Math.min(0.5, want / Math.max(V, 5))));
    } else if (steady && !this.landingAssist) {
      gCmd = Math.sign(gCmd) * Math.max(0, Math.abs(gCmd) - STEADY_LEVEL) * (1.35 / (1.35 - STEADY_LEVEL));
    }
    this.holding = holdNow;
    if (liftIn) gCmd = Math.min(1.25, gCmd + Math.atan2(P.flapLift * P.climbFactor, Math.max(V, 5)));
    // A gull does not fly itself into a stall. Flapping, it climbs no steeper than its power allows at its best glide
    // speed; with the view near level and no wingbeat, it noses down to keep its slowest-sink speed. Pull the view
    // well up without a wingbeat and it zooms as it is told, and stalls at the top. In steady flight it keeps a
    // margin above the stall however the view is pulled up: only the brake takes its flying speed away.
    const powered = fwdIn || liftIn || launching;
    const protect = this.diving ? 0 : powered || steady ? 1 : Math.max(0, Math.min(1, (0.35 - viewPitch) / 0.2));
    const vKeep = powered ? P.bestGlideSpeed : steady ? STEADY_KEEP : P.bestGlideSpeed * MIN_SINK_FRACTION;
    if (protect > 0 && V < vKeep) {
      const hold = Math.asin(Math.max(-0.9, Math.min(0.9, (thrust - dragAccel(P, V, 1, tuck)) / G)));
      const floor = hold - 0.08 * (vKeep - V);
      if (floor < gCmd) gCmd += (floor - gCmd) * protect;
    }
    // Above the ceiling, the air will not hold it.
    const above = this.pos.h - Math.max(world.cellTop(this.pos.e, this.pos.n), world.waterLevel) - CEILING;
    if (above > 0) gCmd = Math.min(gCmd, -0.02 * above);
    const gDotCmd = Math.max(-2.5, Math.min(2.5, PATH_GAIN * (gCmd - gamma)));

    // The turn: bank towards the view's heading, a bank that builds and unwinds at the roll rate.
    const err = wrapAngle(this.yaw - psi);
    const heavy = P.turnRate / STANDARD_PROFILE.turnRate;
    // Steady flight turns more briskly: a steeper bank, more lift, the path brought round faster.
    const turnMax = steady ? STEADY_TURN_MAX * Math.min(1, heavy) : P.maxTurnRate;
    const turnGain = steady ? STEADY_TURN_GAIN * heavy : P.turnRate;
    const psiDotCmd = Math.max(-turnMax, Math.min(turnMax, turnGain * err));
    const maxBank = P.maxBank * Math.min(1, heavy);
    const phiCmd = Math.max(-maxBank, Math.min(maxBank, Math.atan((Vd * psiDotCmd * Math.cos(gamma)) / G)));
    const dPhi = (phiCmd - this.roll) * (1 - Math.exp(-ROLL_GAIN * dt));
    const rollRate = P.rollRate * Math.min(1, heavy);
    this.roll += Math.max(-rollRate * dt, Math.min(rollRate * dt, dPhi));
    const phi = this.roll;

    // Lift: what the path asks for, up to what the speed gives (less with the wings tucked; more flapping).
    const nNeed = (G * Math.cos(gamma) + V * gDotCmd) / (G * Math.max(Math.cos(phi), 0.2));
    let nMax = liftLimit(V, P.stallSpeed, P.maxLoad) * (this.diving ? 0.4 : 1);
    // (A beating wing lifts a little past the glide's limit, at low speed: never past what the wing bears.)
    if (liftIn || launching || (this.ownFlap && V < P.stallSpeed)) nMax = Math.min(P.maxLoad, nMax + 0.7);
    if (this.recoverAssist > 0) nMax = Math.max(nMax, 1);
    const n = Math.max(-0.5, Math.min(nMax, nNeed));

    let gDot = (n * G * Math.cos(phi) - G * Math.cos(gamma)) / Vd;
    let psiDot = (n * G * Math.sin(phi)) / (Vd * Math.max(Math.cos(gamma), 0.2));
    // Too slow to bank round: a pivot on the tail. Only then: at flying speed the bird turns by banking, and the pivot
    // (until December 2026 at any speed) gave it half the bird's turning circle at 28 m/s.
    const pivotK = Math.max(0, Math.min(1, (PIVOT_FADE * P.stallSpeed - V) / ((PIVOT_FADE - 1) * P.stallSpeed)));
    const pivot = Math.max(-P.pivotRate, Math.min(P.pivotRate, P.turnRate * err)) * pivotK;
    if (Math.abs(pivot) > Math.abs(psiDot)) psiDot = pivot;
    psiDot = Math.max(-turnMax, Math.min(turnMax, psiDot));
    // A stall is a flutter, not a plunge: the path stops steepening at maxSink.
    if (!this.diving && V * Math.sin(gamma) < -P.maxSink && gDot < 0) gDot = 0;

    const dV = thrust - dragAccel(P, V, n, tuck) - G * Math.sin(gamma);
    V = Math.max(0, Math.min(P.maxSpeed, V + dV * dt));
    gamma = Math.max(-1.45, Math.min(1.4, gamma + gDot * dt));
    psi += psiDot * dt;
    this.gamma = gamma;
    this.load = n;
    this.turnRate = psiDot;
    const out = scale(dirOf(psi, gamma), V);
    // Too slow to fly on the wing, flapping for height is a flutter: hard downstrokes that lift the gull bodily, as off
    // a quay or up the face of a wall, while it gathers speed.
    const slow = Math.max(0, 1 - Math.hypot(out.e, out.n) / P.stallSpeed);
    // (In steady flight its own wingbeat does the same, gentler: a slow gull flutters rather than drops.)
    if (this.ownFlap && !liftIn && slow > 0) {
      const want = -P.brakeSink;
      if (out.h < want) out.h = Math.min(want, out.h + FLUTTER_ACCEL * Math.min(1, slow * 1.5) * dt);
    }
    // (A scramble like that is a burst: it fades with the breath. The take-off's beats are one.)
    if ((liftIn || launching) && slow > 0) {
      // (Straight up as far as the view asks: with the view near level it spends the beats on speed, as a gull taking
      // off along a quay does, and does not hang in a slow scramble. The take-off's own beats are a scramble.)
      const upward = launching ? 1 : Math.max(0.25, Math.min(1, (viewPitch + 0.1) / 0.5));
      const want = P.flapLift * P.climbFactor * Math.min(1, slow * 1.5) * upward * (0.35 + 0.65 * Math.min(1, this.breath / 0.15));
      if (out.h < want) out.h = Math.min(want, out.h + (FLUTTER_ACCEL + G) * Math.min(1, slow * 1.5) * dt);
    }
    return out;
  }

  /**
   * The wings spread as an air brake: a fast stop over the ground and a gentle, parachute sink; flapping as well
   * hovers. Facing into a wind it can hang in, the gull flies just fast enough to stay put: it kites.
   */
  private brakeAir(dt: number, va: V3, headwind: number, c: GullControls, liftIn: boolean, w: V3): V3 {
    const P = this.profile;
    // How fast through the air: slow, or the headwind's speed if that is more (it holds the gull over one spot).
    // handoff: ux-2. Up to 0.8 of top speed (was 0.6), so that a gale can be hung in over open water, not only in a lee.
    const vb = Math.max(BRAKE_SPEED, Math.min(headwind, P.maxSpeed * 0.8));
    // Turn the heading towards the view at no more than the pivot rate.
    const hs = Math.hypot(va.e, va.n);
    const psi = hs > 0.3 ? Math.atan2(va.e, va.n) : this.yaw;
    const err = wrapAngle(this.yaw - psi);
    const turned = psi + Math.max(-P.pivotRate * dt, Math.min(P.pivotRate * dt, err));
    const target = v3(Math.sin(turned) * vb, Math.cos(turned) * vb, 0);
    const step = P.brakeDecel * dt;
    const de = target.e - va.e;
    const dn = target.n - va.n;
    const dl = Math.hypot(de, dn);
    const k = dl > step ? step / dl : 1;
    // Down: a parachute when slow; a glide's sink when kiting fast enough to fly.
    const flying = Math.max(0, Math.min(1, (vb - BRAKE_SPEED) / (P.stallSpeed * 1.1 - BRAKE_SPEED)));
    // Slower than it can glide, it lets itself down with quick shallow beats (docs/flight/herring-gull.md, rows 26 and
    // 27: "a few quick flaps just as it lands"); they cost breath, and out of breath it parachutes, wings up.
    const fluttering = flying < 1 && !liftIn && !this.kiting && this.eatingTimer <= 0;
    this.ownFlap = fluttering && this.breath > 0;
    const drop = P.brakeSink + (BRAKE_DROP - P.brakeSink) * (1 - Math.min(1, this.breath / 0.15));
    const slowSink = fluttering ? drop : P.brakeSink;
    let sinkTo = slowSink + (glideSink(P, Math.max(vb, P.stallSpeed)) - slowSink) * flying;
    if (c.land) sinkTo = Math.max(sinkTo, slowSink);
    // The flare: while it still has flying speed, the spread wings lift it as they stop it (speed into a little
    // height), so a gull that brakes just short of a ledge rises onto it rather than sinking into its face.
    // (The flare is the energy of its speed: from 8 m/s down to 5 a gull has 2 m of height in it. It flares from a
    // little under its stall, since the wings are pitched up and the tail fanned: FLARE_FROM.)
    // (Holding {land}, the flare is only the speed it is losing: a headwind's speed that it holds is not lost.)
    const landing = c.land && !liftIn;
    const flare = Math.max(0, Math.min(1, (hs - Math.max(FLARE_FROM * P.stallSpeed, landing ? vb : 0)) / 2.5));
    let up = -sinkTo + (FLARE_CLIMB + sinkTo) * flare;
    if (landing) {
      // Over the ground (the air's own rising counted): never above the flare's metre over the lowest it has been,
      // and, with no flare in hand, down at LAND_SINK at least. Rising air is spilled, as a kiting gull spills it.
      const room = (this.landLow ?? this.pos.h) + LAND_FLARE_M - this.pos.h;
      const most = flare > 0 && room > 0 ? Math.min(FLARE_CLIMB, room * 3) : -LAND_SINK;
      up = Math.min(up, most - w.h);
    }
    // A hover is a burst: out of breath, the beats only slow the fall.
    if (liftIn) up += P.flapLift * P.climbFactor * (0.35 + 0.65 * Math.min(1, this.breath / 0.15));
    // Kiting, it holds its height in rising air by spilling what it does not need (wings part-folded, legs down):
    // level with the view level, up or down gently as the view tilts, never climbing faster than the air lifts it.
    if (this.kiting) {
      const want = Math.max(-KITE_VERTICAL, Math.min(KITE_VERTICAL, this.pitch * 4));
      up = Math.max(-KITE_SPILL, Math.min(-sinkTo, want - w.h));
    }
    const h = va.h + Math.max(-9 * dt, Math.min(9 * dt, up - va.h));
    this.roll *= Math.exp(-6 * dt);
    this.turnRate = (turned - psi) / Math.max(dt, 1e-4);
    this.load = 1;
    this.gamma = Math.atan2(h, Math.max(vb, 0.1));
    return v3(va.e + de * k, va.n + dn * k, h);
  }

  /** What the wings are doing, for the model and the HUD. */
  private airStateNow(world: World, liftIn: boolean): void {
    let s: AirState;
    if (this.kiting) s = 'kite';
    else if (this.braking) {
      const below = this.pos.h - world.supportUnder(this.pos, RADIUS, 50).h;
      s = liftIn ? 'hover' : below < 3 ? 'flare' : 'brake';
    } else if (this.diving) s = 'dive';
    else if (this.flapping || this.launching) s = 'flap';
    else if (this.airSpeed < this.profile.stallSpeed) s = 'stall';
    else if (this.ownFlap) s = 'flap';
    else if (this.vel.h > 0.3) s = 'soar';
    else s = 'glide';
    this.airState = s;
    // How loud: flapping is heard, gliding is not, and a fast dive hisses a little.
    let noise = this.flapping ? 1 : this.launching ? LAUNCH_NOISE : this.ownFlap && !this.braking ? STEADY_NOISE : 0;
    if (this.diving && this.airSpeed > 22) noise = Math.max(noise, Math.min(0.35, (this.airSpeed - 22) * 0.035));
    if (this.flutterTimer > 0) noise = Math.max(noise, 0.6);
    this.noise = noise;
  }

  /** Move by the velocity for dt in short sub-steps, colliding as it goes. */
  private move(dt: number, world: World): { contacts: Contact[] } {
    const travel = len(this.vel) * dt;
    const steps = Math.max(1, Math.ceil(travel / 0.2));
    const h = dt / steps;
    const contacts: Contact[] = [];
    for (let i = 0; i < steps; i++) {
      const next = add(this.pos, scale(this.vel, h));
      const r = world.collideSphere(next, RADIUS);
      this.pos = r.pos;
      if (r.contacts.length) {
        contacts.push(...r.contacts);
        // Slide: take out the part of the velocity into each surface.
        for (const k of r.contacts) {
          const into = dot(this.vel, k.normal);
          if (into < 0) this.vel = sub(this.vel, scale(k.normal, into));
        }
      }
    }
    return { contacts };
  }

  /**
   * What touching something does. Slow enough onto anything flat: it lands (any ledge, roof, rail or deck, marked as a
   * perch or not). Fast and shallow onto a floor: it skims off. Too fast to settle but no crash: a hop and a flutter,
   * then it lands. Square into a wall, or onto a floor, hard: a tumble. A glancing wall: it slides along the face and
   * keeps what speed it had along it.
   */
  private airContacts(pre: V3, contacts: Contact[], host: GullHost): void {
    let walled = false;
    let knocked = 0;
    let knockNormal: V3 | undefined;
    for (const k of contacts) {
      const into = -dot(pre, k.normal);
      const total = len(pre);
      if (k.post) {
        // handoff: (footing) A post: a glancing knock, never a tumble. It goes round it, loses a little speed, and a
        // feather or two.
        walled = true;
        if (into > knocked) {
          knocked = into;
          knockNormal = k.normal;
        }
        continue;
      }
      if (k.floor && k.normal.h > 0.6) {
        if (this.landCooldown > 0) continue;
        // Flapping for height and not coming down: it is climbing over the edge, not landing on it.
        if (this.flapping && this.flapHeld && pre.h > -1) {
          walled = true;
          continue;
        }
        const limit = k.water ? WATER_LAND_SPEED : this.steadyTouchdown(into) ? STEADY_TOUCHDOWN : LAND_SPEED;
        if (total <= limit) {
          this.land(k.water, host);
          // handoff: (footing) Down faster than a landing (steady flight's touchdown) on open ground, it runs out the rest
          // on its feet (not on a perch: it stops there).
          const flat = Math.hypot(pre.e, pre.n);
          if (!k.water && !this.perch && total > LAND_SPEED && flat > 0.5) {
            const keep = Math.min(flat, RUN_OUT) / flat;
            this.vel = v3(pre.e * keep, pre.n * keep, 0);
          }
          return;
        }
        if (into < SKIM_IMPACT) {
          // Fast, shallow contact: skim off and keep flying.
          const along = sub(pre, scale(k.normal, dot(pre, k.normal)));
          const va = sub(add(scale(along, 0.85), scale(k.normal, 1)), this.wind);
          this.setAir(va);
          this.landCooldown = 0.2;
          this.events.skim = true;
          return;
        }
        if (!k.water && into < HOP_IMPACT) {
          this.hop(pre, k.normal);
          return;
        }
        this.startTumble(pre, k.normal, into, host);
        return;
      }
      if (into > TUMBLE_IMPACT) {
        this.startTumble(pre, k.normal, into, host);
        return;
      }
      walled = true;
    }
    // A glancing contact: move() has taken out the part of the velocity into the face; carry on along it, with a
    // little lost to the scrape.
    if (knocked > 0 && knockNormal && this.postKnock <= 0) {
      this.postKnock = POST_KNOCK_GAP;
      this.lastImpact = knocked;
      this.events.bonk = true;
      // Round the post, not stopped by it: the way it was going turned along the post's side (the side it was already
      // passing on), a little out from it, at most of the speed it had.
      const n = knockNormal;
      const flat = Math.hypot(pre.e, pre.n);
      const side = pre.e * -n.n + pre.n * n.e >= 0 ? 1 : -1;
      const de = -n.n * side + n.e * POST_OUT;
      const dn = n.e * side + n.n * POST_OUT;
      const k = (flat * POST_KNOCK) / Math.hypot(de, dn);
      this.vel = v3(de * k, dn * k, pre.h * POST_KNOCK);
    }
    if (walled) {
      const va = sub(scale(this.vel, WALL_SCRAPE), this.wind);
      // Flapping for height against a face, it flutters up it.
      if (this.flapping && this.flapHeld) va.h = Math.max(va.h, this.profile.flapLift * this.profile.climbFactor);
      this.setAir(va);
    }
  }

  /**
   * handoff: (footing) Steady flight touches down by itself: gently into the surface, not diving, not flapping for
   * speed, and off balance only if it has had time to collect itself (as steady flight itself, flyAir).
   */
  private steadyTouchdown(into: number): boolean {
    return this.flight === 'steady' && into <= TOUCHDOWN_INTO && !this.diving && (this.launched || this.timeInMode > STEADY_FALL);
  }

  /** Set the gull's velocity through the air. */
  private setAir(va: V3): void {
    this.airSpeed = len(va);
    if (this.airSpeed > 1e-6) this.flyDir = scale(va, 1 / this.airSpeed);
    this.sink = -va.h;
  }

  /** A hard arrival that is not a crash: up off the surface with a flutter, and down again a moment later. */
  private hop(pre: V3, n: V3): void {
    const along = sub(pre, scale(n, dot(pre, n)));
    this.vel = add(scale(along, 0.35), scale(n, 2.6));
    this.setAir(sub(this.vel, this.wind));
    this.landCooldown = 0.25;
    this.recoverAssist = 0.6;
    this.flutterTimer = 0.5;
    this.events.hop = true;
    this.events.flap = true;
  }

  /**
   * Down, on the ground or the water. Beside a perch (Mission.perchAt) it is on that perch, and (O-125) the mission is
   * told so whatever way it came down: by its own wings, or by the assist's glide to a flat spot beside the perch.
   * `told` is the glide onto a perch itself, which tells the mission when it has set the gull on it (snapStep).
   */
  land(water: boolean, host?: GullHost, told = false): void {
    this.flapBlocked = this.flapHeld;
    this.vel = v3();
    this.airSpeed = 0;
    this.sink = 0;
    this.flapping = false;
    this.braking = false;
    this.diving = false;
    this.setMode(water ? Mode.Water : Mode.Ground);
    if (water) this.events.splash = true;
    else this.events.land = true;
    const was = this.perch;
    if (host && !water) this.perch = host.perchAt(this.pos);
    if (this.perch && this.perch !== was) this.faceSubject(this.perch, host);
    host?.onLanded(water);
    if (!told && host && this.perch && this.perch !== was) host.onPerched(this.perch);
  }

  /**
   * Settled on a perch that is there to watch something: look at it (the view's heading and pitch; the body follows in
   * the drawing). Once, on arrival: after that the player's look is the player's own.
   */
  faceSubject(p: Perch | undefined, host?: GullHost): void {
    const w = this.landedLook(p, this.pos, host);
    if (!w) return;
    this.yaw = w.yaw;
    this.prevYaw = this.yaw;
    this.pitch = w.pitch;
    this.faced++;
  }

  /** Gull Britannia: (leads) The look a landing at `at` ends with: at the perch's subject; or up off the roof; or as it is. */
  private landedLook(p: Perch | undefined, at: V3, host?: GullHost): { yaw: number; pitch: number } | undefined {
    if (!p?.look) return this.pitch < LANDED_LOOK.from && host?.liftsLook?.(at) ? { yaw: this.yaw, pitch: LANDED_LOOK.to } : undefined;
    const e = this.eye();
    const de = p.look.e - (e.e + at.e - this.pos.e);
    const dn = p.look.n - (e.n + at.n - this.pos.n);
    const flat = Math.hypot(de, dn);
    if (flat < 0.5) return undefined;
    return { yaw: Math.atan2(de, dn), pitch: Math.max(FACE_PITCH.down, Math.min(FACE_PITCH.up, Math.atan2(p.look.h - (e.h + at.h - this.pos.h), flat))) };
  }

  /**
   * Gull Britannia: (leads) In the last of a glide onto something, the look it will end with. For the drawing alone, which sets
   * out for it early: the player's aim is the player's until the feet are down.
   */
  get turningTo(): { yaw: number; pitch: number } | undefined {
    return this.mode === Mode.Snap ? this.snap.look : undefined;
  }

  private startTumble(pre: V3, n: V3, into: number, host: GullHost): void {
    this.lastImpact = into;
    const bounce = sub(pre, scale(n, 2 * dot(pre, n)));
    this.vel = add(add(scale(bounce, 0.28), scale(n, 1.2)), v3(0, 0, 1.8));
    this.tumbleTimer = 0.7;
    this.setMode(Mode.Tumble);
    this.events.bonk = true;
    host.onTumbled(into);
  }

  /** An outside knock (a thrown cap, a swat): into a tumble. The mission drops what the gull carries. */
  knock(fromDir: V3, strength = 6): void {
    const d = norm(v3(fromDir.e, fromDir.n, 0));
    this.vel = add(scale(d, strength), v3(0, 0, 3));
    this.lastImpact = strength;
    this.tumbleTimer = 0.8;
    this.setMode(Mode.Tumble);
    this.events.bonk = true;
  }

  /**
   * handoff: (people) Shoved by a townsperson (a kick's swing, a shoo, a swat, a thrown crust): on its feet, it is sent
   * off them into a flutter with `push` (m/s) and comes down again a moment later; in the air, knocked off its line by
   * it. Never a tumble, and nothing is dropped. Not while tumbling or settling onto a perch.
   */
  shove(push: V3): void {
    if (this.mode === Mode.Tumble || this.mode === Mode.Snap) return;
    if (this.mode === Mode.Air) {
      this.setAir(add(scale(this.flyDir, this.airSpeed), push));
      this.gamma = Math.asin(Math.max(-1, Math.min(1, this.flyDir.h)));
      this.events.bonk = true;
      return;
    }
    this.perch = undefined;
    this.setMode(Mode.Air);
    this.vel = { ...push };
    this.setAir(sub(push, this.wind));
    this.landCooldown = 0.35;
    this.recoverAssist = 0.6;
    this.flutterTimer = 0.5;
    this.events.hop = true;
    this.events.flap = true;
  }

  private tumbleStep(dt: number, world: World, host: GullHost): void {
    this.tumbleTimer -= dt;
    this.vel.h -= GRAVITY * dt;
    // A tumbling gull is a bundle of feathers: the wind takes it.
    this.wind = world.wind(this.pos.e, this.pos.n, this.pos.h);
    this.vel.e = moveToward(this.vel.e, this.wind.e, 3 * dt);
    this.vel.n = moveToward(this.vel.n, this.wind.n, 3 * dt);
    const res = this.move(dt, world);
    const floor = res.contacts.find((k) => k.floor);
    if (floor?.water) this.tumbleTimer = Math.min(this.tumbleTimer, 0);
    if (this.tumbleTimer <= 0) {
      if (floor) this.land(floor.water, host);
      else {
        // Recover into a flutter.
        this.flyDir = norm(add(this.flatDir(), v3(0, 0, 0.1)));
        this.airSpeed = 5;
        this.sink = 0.5;
        this.recoverAssist = 0.8;
        this.setMode(Mode.Air);
      }
    }
  }

  startSnap(p: Perch, world?: World): boolean {
    if (!this.startSnapTo(p.pos, p, world)) return false;
    // handoff: (wayin) A perch that names its way in is glided onto over that point.
    if (p.via) this.snap.ctrl = { ...p.via };
    return true;
  }

  /**
   * Where the view rests on something to stand on, within reach of the landing assist: a flat top (not water, not a
   * wall) with room for the gull, no higher than a hop above it. Undefined if there is none.
   */
  landingSpot(world: World): V3 | undefined {
    const eye = this.eye();
    // (U-1) The look passes through people: a head is never a spot to land on, nor a shoulder put on top of. A look
    // that met a person's side was given at the top of them, and the assist stood the gull on a head.
    const hit = world.raycast(eye, add(eye, scale(this.lookDir(), LAND_ASSIST_REACH)), 0, isAlive);
    if (!hit || hit.water || hit.normal.h < 0.75 || hit.point.h > this.pos.h + 1) return undefined;
    const at = v3(hit.point.e, hit.point.n, world.supportUnder(v3(hit.point.e, hit.point.n, hit.point.h + RADIUS + 0.1), RADIUS).h);
    if (!Number.isFinite(at.h) || Math.abs(at.h - hit.point.h) > 0.5) return undefined;
    // Room to stand: nothing taller than a step within the gull's own width, and the feet on what is drawn. Right on
    // an edge (an eave, a gutter) the gull's width rests on the lip and stands in air: the spot comes back towards it,
    // a hand's breadth at a time, until the feet are on the slates.
    const f = this.flatDir();
    for (let k = 0; k <= 4; k++) {
      const e = at.e - f.e * k * 0.1;
      const n = at.n - f.n * k * 0.1;
      const h = k === 0 ? at.h : world.supportUnder(v3(e, n, at.h + RADIUS + 0.1), RADIUS).h;
      if (!Number.isFinite(h) || Math.abs(h - at.h) > 0.5) return undefined;
      const r = world.collideSphere(v3(e, n, h + RADIUS + 0.03), RADIUS);
      if (r.contacts.some((c) => !c.floor)) return undefined;
      if (r.pos.h - RADIUS - h < 0.08) return v3(e, n, h);
    }
    return undefined;
  }

  /**
   * Glide in to land at a point (on its top surface), on a perch if it is one. Given the world, the glide keeps out of
   * a roof with air under it (tag 'roof': Kingswear's train shed and canopy), since the glide itself meets nothing:
   * its arc rose through the shed's gable on the way to a spot seen through the open end under it. The arc if it is
   * clear of such a roof; else the straight line, which is the look's own; and where that is not clear either (the
   * perch on the roof, from under it) there is no glide, and this answers false.
   */
  startSnapTo(at: V3, p?: Perch, world?: World): boolean {
    const from = { ...this.pos };
    const to = v3(at.e, at.n, at.h + RADIUS + 0.03);
    const d = dist(from, to);
    const mid = scale(add(from, to), 0.5);
    let ctrl = add(add(mid, v3(0, 0, Math.min(2.5, Math.max(0.3, d * 0.12)))), scale(this.flyDir, Math.min(d * 0.2, 3)));
    if (world) {
      const roofs = world.sceneryAlong(from, to, SNAP_ARC_REACH).filter((s) => s.tag === 'roof' || s.tag === 'train');
      if (roofs.length && !snapClear(from, ctrl, to, roofs)) {
        if (!snapClear(from, mid, to, roofs)) return false;
        ctrl = mid;
      }
    }
    this.snap = { from, ctrl, to, t: 0, dur: Math.min(Math.max(1.8, d / 12), Math.max(0.35, d / 9)), perch: p, look: undefined };
    this.setMode(Mode.Snap);
    return true;
  }

  private snapStep(dt: number, host: GullHost, world?: World): void {
    const s = this.snap;
    // handoff: m5. Coming in to land on something that moves: the spot moves on with it, and the glide follows.
    if (world?.platforms.length) {
      const pl = world.platformAt(s.to.e, s.to.n, s.to.h - RADIUS - 0.03, 0.12);
      if (pl && world.platformMoved(pl)) {
        s.to = world.carried(pl, s.to);
        s.ctrl = world.carried(pl, s.ctrl);
      }
    }
    s.t = Math.min(1, s.t + dt / s.dur);
    const t = s.t * s.t * (3 - 2 * s.t);
    const a = add(s.from, scale(sub(s.ctrl, s.from), t));
    const b = add(s.ctrl, scale(sub(s.to, s.ctrl), t));
    const p = add(a, scale(sub(b, a), t));
    this.vel = scale(sub(p, this.pos), 1 / Math.max(dt, 1e-4));
    this.pos = p;
    if ((1 - s.t) * s.dur <= LANDED_LOOK.lead && (!s.perch || s.perch !== this.perch)) s.look = this.landedLook(s.perch, s.to, host);
    if (s.t >= 1) {
      this.pos = { ...s.to };
      this.land(false, host, !!s.perch);
      if (!s.perch && !this.perch) this.faceSubject(undefined, host);
      if (s.perch) {
        if (this.perch !== s.perch) this.faceSubject(s.perch, host);
        this.perch = s.perch;
        host.onPerched(s.perch);
      }
    }
  }

  /** Calling now (the model throws its head back). */
  get calling(): boolean {
    return this.callTimer > 0;
  }

  /**
   * The long call ({call}): head back, the whole harbour hears it. Not while tumbling, nor again until the last one
   * is done. The next step reports it (`events.call`, `events.longCall`), and the mission answers.
   */
  call(): boolean {
    if (!this.controlsEnabled || this.mode === Mode.Tumble || this.callCooldown > 0) return false;
    this.callTimer = CALL_TIME;
    this.callCooldown = CALL_TIME + 0.3;
    this.callPending = true;
    return true;
  }

  /** (landfall) The beak darts out at something and closes on nothing. It changes nothing in how the gull moves. */
  peck(): void {
    if (this.mode !== Mode.Tumble) this.peckTimer = PECK_S;
  }

  refillPayload(): void {
    this.payload = this.profile.maxPayload;
    this.payloadTimer = 0;
  }

  /** Release a poop: it keeps the gull's momentum. */
  poop(host: GullHost): void {
    if (!this.controlsEnabled || this.poopCooldown > 0 || this.mode === Mode.Tumble) return;
    if (this.payload <= 0) {
      host.onPayloadEmpty();
      return;
    }
    this.payload--;
    this.poopCooldown = this.profile.poopCooldown;
    const pos = add(this.pos, v3(0, 0, -0.25));
    let vel = add(this.vel, v3(0, 0, -1));
    if (this.mode === Mode.Ground || this.mode === Mode.Water) vel = add(scale(this.flatDir(), 0.6), v3(0, 0, -0.5));
    this.events.poop = true;
    host.spawnPoop(pos, vel);
  }

  private boundsStep(dt: number, world: World, host: GullHost): void {
    this.boundTimer = Math.max(0, this.boundTimer - dt);
    const p = this.pos;
    const inside = (e: number, n: number) => world.inPlay(e, n);
    // The box the gull is in, or the nearest to it (the play area may be several: World.bounds): it turns for that
    // box's middle.
    const b = world.homeBox(p.e, p.n);
    const ce = (b.eMin + b.eMax) / 2;
    const cn = (b.nMin + b.nMax) / 2;
    // Fast over the ground (a gale behind it), the turn back is a wide one: it starts before the edge, a metre for
    // every metre a second over 15, so that the gull comes round where a slower one would. (Only the turn: the radio
    // waits for the edge itself.)
    if (inside(p.e, p.n)) {
      const gs = Math.hypot(this.vel.e, this.vel.n);
      const lead = this.mode === Mode.Air ? Math.max(0, gs - 15) / Math.max(gs, 1) : 0;
      if (lead <= 0 || inside(p.e + this.vel.e * lead, p.n + this.vel.n * lead)) return;
      this.yaw = lerpAngle(this.yaw, Math.atan2(ce - p.e, cn - p.n), 1 - Math.exp(-1.6 * dt));
      return;
    }
    const target = Math.atan2(ce - p.e, cn - p.n);
    this.yaw = lerpAngle(this.yaw, target, 1 - Math.exp(-1.6 * dt));
    if (this.mode === Mode.Ground || this.mode === Mode.Water) {
      p.e = Math.max(b.eMin, Math.min(b.eMax, p.e));
      p.n = Math.max(b.nMin, Math.min(b.nMax, p.n));
    }
    if (this.boundTimer <= 0) {
      this.boundTimer = 12;
      host.onOutOfBounds();
    }
  }

  /**
   * Where a poop released now would land (simulated), and the first target on its way if `target` says so. `target`
   * is given the time of flight so far (s), so that it can test moving targets where they will be.
   */
  predictDrop(world: World, target?: (a: V3, b: V3, t: number) => V3 | undefined, lead = 0): { point: V3; onTarget: boolean } | undefined {
    if (this.mode !== Mode.Air || this.payload <= 0) return undefined;
    // (seventh) `lead` s from now, flying on as it flies: where a drop let go after a reaction's time would fall.
    // Falls as the mission moves drops (dropStep), in coarser steps: exact for gravity and a steady wind, so the
    // marker and the splat agree. (Tuned with Mission 2's formation: the drop starts where the gull is now.)
    const dt = PREDICT_DT;
    let p = add(add(this.pos, scale(this.vel, lead)), v3(0, 0, -0.25));
    let v = add(this.vel, v3(0, 0, -1));
    for (let i = 0; i < 4.8 / dt; i++) {
      const next = dropStep(world, p, v, dt, (i + 0.5) * dt);
      const t = target?.(p, next.p, (i + 0.5) * dt);
      if (t) return { point: t, onTarget: true };
      // handoff: m5. A moving deck is met where it will be when the drop gets there (and marked where that spot is now).
      const hit = world.raycast(p, next.p, world.platforms.length ? (i + 1) * dt : 0);
      if (hit) return { point: hit.point, onTarget: false };
      p = next.p;
      v = next.v;
    }
    return undefined;
  }
}

/** The drop prediction's step (s). */
const PREDICT_DT = 0.06;

function moveToward(a: number, b: number, d: number): number {
  return Math.abs(b - a) <= d ? b : a + Math.sign(b - a) * d;
}

