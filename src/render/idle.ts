import { G, LEG } from './gait';
import { LOUNGE, SIT } from './sitting';

/**
 * Gull Britannia: (standing; owner, December 2026: "I need people to be moving - at the moment they are like statues")
 * what somebody of the street does while they stand or sit where they are. They had a sway of five hundredths of a
 * radian and a head that turned now and then; from a gull's height they were dummies.
 *
 * `idlePose` is one person's pose at a moment, a pure function of who they are and the street's clock: no state, no
 * stream, no `Math.random`, and nothing that moves a foot from where the plan put it. It is laid up in layers, each on
 * a clock of the person's own, so that no two are in step:
 *   the gaze     every three to seven seconds the head goes to something else, the shoulders after it a little;
 *   the weight   every six to twelve the pelvis goes over the other foot and the free knee eases, its toe where it was;
 *   the posture  for a quarter of a minute the arms are folded, in the pockets, on the hips, behind the back, or hang;
 *   the act      every five to fourteen, one thing: the watch, the hat, a yawn, a scuff, a sip, a cast of the rod.
 * A chatter's gaze and hands go by whose turn it is to talk in their group, which everyone in it reckons alike.
 *
 * `idleInto` lays the pose into the sixteen numbers of a walk (./gait.ts `G`), which the people's shader already reads
 * (./people.ts), by a weight: nought for whoever is walking or answering the gull, so that what they do is untouched.
 * Four numbers more go where the shader had room (`IDLE`). What is held in the hand follows by `carryInto`.
 */

/** What somebody is to this file: worked out once, from the plan (src/render/population.ts). */
export type IdleKind = 'stand' | 'queue' | 'chat' | 'hold' | 'fish' | 'lean' | 'sit' | 'lounge' | 'chess' | 'guard' | 'watch';

export interface IdleWho {
  /** Their own number (any whole number): every choice and every moment comes from it. */
  key: number;
  kind: IdleKind;
  /** The act they are drawn in (./people.ts ACT), whose own arms the shader adds. */
  act: number;
  /** src/render/people.ts LOOKS. */
  look: number;
  child: boolean;
  /** A rifle on the shoulder: the right hand keeps by it. */
  armed?: boolean;
  /** What is in the right hand. `fast` is something that does not move with it (a dog's lead, a case set down). */
  prop?: string;
  fast?: boolean;
  /** Those they are talking with: the group's number, their own place in it, and for each member the turn of the head to them (rad, positive to the left; 0 for themselves). */
  group?: number;
  place?: number;
  toward?: readonly number[];
}

/** The pose's figures after the walk's sixteen: the head's turn and nod, the forearms turned in, the thing's tilt. */
export const IDLE = { yaw: 16, nod: 17, inR: 18, inL: 19, tilt: 20 } as const;
export const IDLE_FLOATS = 21;
/** The pelvis's shift to the right (m) goes where a walk had how far it is a run, which the shader never read. */
export const SWAY = G.run;

const { sin, cos, sqrt, acos, asin, atan2, min, max, floor, PI } = Math;
const TAU = PI * 2;
const unit = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const soft = (x: number) => {
  const t = unit(x);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A number in [0, 1) from a person, one of their clocks and a turn of it. */
export function chance(key: number, clock: number, turn: number): number {
  let h = (key ^ Math.imul(clock + 1, 0x9e3779b1) ^ Math.imul(turn + 7, 0x85ebca77)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---- the arms: a hand put somewhere, as the shader's joints (the shoulder's turn, the elbow's bend, the forearm's turn in).
const SHOULDER_Y = 1.38;
const UPPER = SHOULDER_Y - LEG.elbow;
/** Elbow to the middle of the hand (m, at stature 1). */
const FORE = 0.285;
type Arm = readonly [arm: number, elbow: number, turnIn: number];

/**
 * The arm that brings its hand `x` m in from its own shoulder's line, to height `y` and `z` ahead (less than nought is
 * forward) of a figure of stature 1 standing upright. `behind`: the forearm goes behind the back.
 */
export function reachTo(x: number, y: number, z: number, behind = false): Arm {
  const dy = y - SHOULDER_Y;
  const bend = acos(max(-0.93, min(0.999, (dy * dy + z * z + x * x - UPPER * UPPER - FORE * FORE) / (2 * UPPER * FORE))));
  const side = FORE * sin(bend);
  const t = asin(max(-1, min(1, x / side)));
  const turn = behind ? PI - t : t;
  let a = atan2(z, dy) - atan2(-side * cos(turn), -UPPER - FORE * cos(bend));
  if (a > PI) a -= TAU;
  if (a < -1.2) a += TAU;
  return [a, bend, turn];
}

/** Where an arm has its hand (the inverse of `reachTo`): in from the shoulder's line, up, ahead. */
export function handOf(arm: number, elbow: number, turnIn: number, out: number[]): void {
  const f = FORE * sin(elbow);
  const y = -UPPER - FORE * cos(elbow);
  const z = -f * cos(turnIn);
  out[0] = f * sin(turnIn);
  out[1] = SHOULDER_Y + y * cos(arm) - z * sin(arm);
  out[2] = y * sin(arm) + z * cos(arm);
}

const HANG: Arm = [0.02, 0.2, 0.2];
const REST = {
  foldR: reachTo(0.25, 1.16, -0.21),
  foldL: reachTo(0.25, 1.11, -0.18),
  pocket: reachTo(0.03, 0.89, -0.05),
  hip: reachTo(0.03, 1.0, 0.0),
  clasp: reachTo(0.17, 0.93, -0.19),
  behind: reachTo(0.16, 0.92, 0.17, true),
  brim: reachTo(0.12, 1.67, -0.1),
  eyes: reachTo(0.14, 1.62, -0.17),
  mouth: reachTo(0.16, 1.5, -0.17),
  chin: reachTo(0.15, 1.44, -0.16),
  crown: reachTo(0.12, 1.7, 0.03),
  wrist: reachTo(0.15, 1.22, -0.28),
  cup: reachTo(0.05, 1.12, -0.29),
  sip: reachTo(0.165, 1.49, -0.19),
  lick: reachTo(0.165, 1.43, -0.17),
  read: reachTo(0.08, 1.12, -0.32),
  pencil: reachTo(0.15, 1.14, -0.31),
  show: reachTo(0.0, 1.14, -0.44),
  basket: reachTo(0.02, 1.0, -0.4),
  hitch: reachTo(0.04, 1.1, -0.34),
  pat: reachTo(0.0, 0.94, -0.36),
  piece: reachTo(0.1, 1.08, -0.42),
} as const;

/** The act's own arms, as the shader has them (right, left) and their elbows, which the pose's are measured from. */
function ownArms(act: number, o: number[]): void {
  o[0] = o[1] = o[2] = o[3] = 0;
  if (act === 3) o[0] = o[1] = 0.9;
  else if (act === 4 || act === 5) {
    o[0] = o[1] = act === 4 ? SIT.arm : LOUNGE.arm;
    o[2] = o[3] = act === 4 ? SIT.elbow : LOUNGE.elbow;
  } else if (act === 6) {
    o[0] = 0.95;
    o[1] = 0.85;
  } else if (act === 7) o[0] = 0.8;
  else if (act === 18) {
    o[0] = o[1] = 1.25;
    o[2] = o[3] = 2.25;
  }
}

// ---- the clocks. Each is cut into turns; `turn` gives which one it is and how far in (s).
let TURN = 0;
let INTO = 0;
function turn(key: number, clock: number, t: number, period: number): void {
  const x = t / period + chance(key, clock, -1) * 97;
  TURN = floor(x);
  INTO = (x - TURN) * period;
}

/** What one person can do, by name: for the tests, and for the report's list. */
export type Doing = 'none' | 'brim' | 'watch' | 'yawn' | 'chin' | 'rock' | 'scuff' | 'peer' | 'shade' | 'stretch' | 'sip' | 'write' | 'show' | 'hitch' | 'cast' | 'crown' | 'overhead' | 'piece' | 'twist' | 'legs';
const DOES: Record<IdleKind, readonly Doing[]> = {
  stand: ['brim', 'watch', 'chin', 'rock', 'scuff', 'shade', 'stretch', 'yawn', 'watch', 'brim'],
  queue: ['peer', 'watch', 'peer', 'rock', 'brim', 'scuff', 'chin', 'peer', 'yawn'],
  chat: ['brim', 'chin', 'rock', 'watch', 'scuff'],
  hold: ['sip', 'sip', 'rock', 'sip', 'scuff'],
  fish: ['cast', 'cast', 'rock', 'cast', 'scuff'],
  lean: ['chin', 'overhead', 'shade', 'chin', 'legs'],
  sit: ['brim', 'overhead', 'shade', 'yawn', 'chin', 'watch', 'stretch'],
  lounge: ['overhead', 'shade', 'yawn', 'brim', 'crown'],
  chess: ['piece', 'chin', 'piece', 'brim', 'piece'],
  guard: ['watch', 'scuff', 'yawn', 'rock', 'stretch', 'brim'],
  watch: ['none'],
};
const CHILD: readonly Doing[] = ['twist', 'rock', 'scuff', 'overhead', 'twist', 'rock', 'chin'];
const HOLDS: Record<string, readonly Doing[]> = {
  clipboard: ['write', 'write', 'rock', 'write', 'scuff'],
  permit: ['show', 'watch', 'show', 'rock'],
  basket: ['hitch', 'brim', 'hitch', 'watch', 'rock'],
};
/** One turn of the act's clock (s), and its last start (s in): a thing done is over before the next can begin. */
const EVERY: Record<IdleKind, number> = { stand: 8, queue: 7.5, chat: 13, hold: 8, fish: 9, lean: 9, sit: 9, lounge: 11, chess: 8, guard: 13, watch: 60 };
const EVERY_CHILD = 5;
/** How long each takes (s), its rise and its fall in it. */
const LASTS: Partial<Record<Doing, number>> = { watch: 2.6, yawn: 3.2, scuff: 2.4, twist: 3.2, piece: 2.8, sip: 2.8, cast: 3.4 };
const LAST = 3.4;
const RISE_S = 0.6;

const everyOf = (w: IdleWho) => (w.child ? EVERY_CHILD : EVERY[w.kind]);
function doingOf(w: IdleWho, n: number): Doing {
  const list = w.fast ? FAST : w.child && w.kind !== 'hold' && w.kind !== 'fish' ? CHILD : ((w.kind === 'hold' && HOLDS[w.prop ?? '']) || DOES[w.kind]);
  return list[floor(chance(w.key, 7, n) * list.length)]!;
}
/** For hands that cannot leave what they have. */
const FAST: readonly Doing[] = ['rock', 'scuff', 'overhead', 'legs'];

const ACT_NOW = { doing: 'none' as Doing, at: 0, s: 0, u: 0 };
/** What they are doing at `t`: which act, when it began (s on the street's clock), how far in, and how much of it (0 to 1). */
export function doingAt(w: IdleWho, t: number): Readonly<typeof ACT_NOW> {
  const every = everyOf(w);
  turn(w.key, 6, t, every);
  const doing = doingOf(w, TURN);
  const lasts = min(LASTS[doing] ?? LAST, every * 0.68);
  const from = chance(w.key, 8, TURN) * (every - lasts);
  const s = INTO - from;
  ACT_NOW.doing = doing;
  ACT_NOW.at = t - s;
  ACT_NOW.s = s;
  ACT_NOW.u = soft(s / RISE_S) * soft((lasts - s) / RISE_S);
  return ACT_NOW;
}

// The arms as they are being worked out: right and left, each the shoulder, the elbow and the turn in.
const ARM_R = [0, 0, 0];
const ARM_L = [0, 0, 0];
const toward = (a: number[], b: Arm, u: number) => {
  if (u <= 0) return;
  a[0] = mix(a[0]!, b[0], u);
  a[1] = mix(a[1]!, b[1], u);
  a[2] = mix(a[2]!, b[2], u);
};
const OWN = [0, 0, 0, 0];

/** A standing leg whose heel is up by `p` (rad) over a toe that stays where it is, the pelvis `drop` below its height. */
function legInto(out: Float32Array, hip: number, p: number, drop: number): void {
  const c = cos(p);
  const s = sin(p);
  const ax = LEG.toe * (1 - c) + LEG.ankle * s;
  const dy = LEG.hip - drop - (LEG.ankle * c + LEG.toe * s);
  const al = acos(min(1, sqrt(ax * ax + dy * dy) / (2 * LEG.link)));
  const h = atan2(ax, dy) + al;
  out[hip] = h;
  out[hip + 1] = -2 * al;
  out[hip + 2] = -p - h + 2 * al;
}

/**
 * One person's pose at `t` seconds of the street's clock into `out` (`IDLE_FLOATS` figures: the walk's `G`, then
 * `IDLE`). `calm`: under "reduce motion", the pose they are in at the clock's nought and nothing done, whatever `t`.
 */
export function idlePose(w: IdleWho, t: number, calm: boolean, out: Float32Array): void {
  if (calm) t = 0;
  const { key, kind } = w;
  const seated = kind === 'sit' || kind === 'lounge' || kind === 'chess';
  const still = w.fast === true;
  out.fill(0);
  let yaw = 0;
  let nod = 0;
  let sway = 0;
  let roll = 0;
  let lean = 0;
  let twist = 0;
  let heelR = 0;
  let heelL = 0;
  let toes = 0;
  let tilt = 0;

  // ---- the gaze.
  const look = w.child ? 2.6 : kind === 'guard' ? 6.5 : kind === 'watch' ? 9 : kind === 'queue' ? 3.8 : 4.6;
  turn(key, 0, t, look);
  const g = soft((INTO - chance(key, 1, TURN) * look * 0.4) / 0.55);
  const wide = kind === 'guard' ? 0.85 : kind === 'hold' && w.prop === 'clipboard' ? 0.5 : seated ? 0.9 : 1.05;
  const gaze = (n: number) => {
    const r = chance(key, 2, n);
    // One look in three is straight ahead; the rest are 40 to 65 degrees off it, to one side or the other.
    return r < 0.34 ? (r - 0.17) * 0.9 : (r < 0.67 ? -1 : 1) * wide * (0.68 + 0.42 * chance(key, 3, n));
  };
  const tip = (n: number) => (chance(key, 4, n) - 0.6) * 0.42;
  yaw = mix(gaze(TURN - 1), gaze(TURN), g);
  nod = mix(tip(TURN - 1), tip(TURN), g);

  // ---- the weight (standing), or the legs (sitting).
  const shift = seated ? 17 : kind === 'guard' ? 11 : w.child ? 3.6 : 7;
  turn(key, 5, t, shift);
  const m = soft((INTO - chance(key, 9, TURN) * shift * 0.4) / (w.child ? 0.7 : 1.1));
  if (!seated) {
    const side = (n: number) => (n & 1 ? 1 : -1) * (0.045 + 0.03 * chance(key, 10, n));
    const ease = (n: number) => 0.16 + 0.26 * chance(key, 11, n);
    const [was, is] = [side(TURN - 1), side(TURN)];
    const k = still || kind === 'watch' ? 0.3 : 1;
    sway = mix(was, is, m) * k;
    heelR = mix(was < 0 ? ease(TURN - 1) : 0, is < 0 ? ease(TURN) : 0, m) * (kind === 'watch' ? 0.6 : 1);
    heelL = mix(was > 0 ? ease(TURN - 1) : 0, is > 0 ? ease(TURN) : 0, m) * (kind === 'watch' ? 0.6 : 1);
    roll = sway * 0.75;
  }

  // ---- the posture: what the arms are at for a quarter of a minute together.
  ownArms(w.act, OWN);
  const mine = still || kind === 'watch' || kind === 'lean' || kind === 'fish';
  if (mine) {
    ARM_R[0] = OWN[0]!; ARM_R[1] = OWN[2]!; ARM_R[2] = 0;
    ARM_L[0] = OWN[1]!; ARM_L[1] = OWN[3]!; ARM_L[2] = 0;
  } else if (seated) {
    const lap: Arm = [OWN[0]!, OWN[2]!, 0.25];
    toward(ARM_R, lap, 1);
    toward(ARM_L, lap, 1);
  } else {
    toward(ARM_R, HANG, 1);
    toward(ARM_L, HANG, 1);
  }
  const span = kind === 'guard' ? 38 : 24;
  turn(key, 12, t, span);
  const p = chance(key, 13, TURN);
  const from = chance(key, 14, TURN) * 0.12 * span;
  let up = calm ? 1 : soft((INTO - from) / 0.9) * soft((span * 0.92 - INTO) / 0.9);
  let backed = 0;
  if (kind === 'hold' && !still) {
    // The right hand has something in it; the left is in a pocket, hangs, or is on the hip.
    const at = w.prop === 'cup' || w.prop === 'cone' ? REST.cup : w.prop === 'clipboard' ? REST.read : w.prop === 'permit' ? REST.show : REST.basket;
    toward(ARM_R, at, 1);
    if (w.prop === 'clipboard') toward(ARM_L, REST.pencil, up * (p < 0.7 ? 1 : 0));
    else if (p < 0.35) toward(ARM_L, w.look === 1 ? REST.hip : REST.pocket, up);
    else if (p < 0.5) toward(ARM_L, REST.hip, up);
  } else if (still && kind === 'hold') {
    if (p < 0.5) toward(ARM_L, w.look === 1 ? REST.hip : REST.pocket, up);
  } else if (!mine && !seated) {
    if (w.armed) up = 0;
    const military = kind === 'guard' || w.look === 4;
    if (military) {
      if (p < 0.6) backed = up;
    } else if (w.child) {
      if (p < 0.25) backed = up;
      else if (p < 0.4) { toward(ARM_R, REST.hip, up); toward(ARM_L, REST.hip, up); }
    } else if (p < 0.27) {
      toward(ARM_R, REST.foldR, up);
      toward(ARM_L, REST.foldL, up);
    } else if (w.look === 1) {
      if (p < 0.42) { toward(ARM_R, REST.clasp, up); toward(ARM_L, REST.clasp, up); } else if (p < 0.56) toward(ARM_R, REST.hip, up);
      else if (p < 0.7) toward(ARM_L, REST.hip, up);
    } else if (p < 0.45) {
      toward(ARM_R, REST.pocket, up);
      toward(ARM_L, REST.pocket, up);
    } else if (p < 0.55) toward(ARM_L, REST.pocket, up);
    else if (p < 0.7) backed = up;
    if (backed > 0) {
      // Behind the back: the forearms turn while they still hang, and only then bend.
      const turnFirst = soft(backed * 3);
      for (const a of [ARM_R, ARM_L]) {
        a[2] = mix(a[2]!, REST.behind[2], turnFirst);
        a[1] = mix(mix(a[1]!, 0.05, turnFirst), REST.behind[1], soft((backed - 0.3) / 0.7));
        a[0] = mix(a[0]!, REST.behind[0], backed);
      }
    }
  } else if (seated) {
    if (kind !== 'chess' && p < 0.2) { toward(ARM_R, REST.foldR, up); toward(ARM_L, REST.foldL, up); }
    else if (kind === 'lounge' && p < 0.42) { toward(ARM_R, REST.crown, up); toward(ARM_L, REST.crown, up); }
    if (kind === 'chess' && p < 0.6) toward(ARM_L, REST.chin, up);
  }

  // ---- the legs of somebody sitting.
  if (seated) {
    turn(key, 5, t, shift);
    const legs = (n: number) => {
      const r = chance(key, 15, n);
      return w.child ? 0 : r < 0.42 ? 1 : r < 0.72 ? 2 : 0;
    };
    const [was, is] = [legs(TURN - 1), legs(TURN)];
    // (A skirt is over the knees, and a deckchair too low to cross them in: those only stretch.)
    const crosses = kind !== 'lounge' && w.look !== 1;
    const over = crosses ? mix(was === 1 ? 1 : 0, is === 1 ? 1 : 0, m) : 0;
    const long = mix(was === 2 || (was === 1 && !crosses) ? 1 : 0, is === 2 || (is === 1 && !crosses) ? 1 : 0, m);
    sway = -0.15 * over;
    out[G.hipR] = 0.3 * over;
    if (kind === 'lounge') {
      // The thighs stay on the front bar (lower, it came through a skirt): the shins go out a little.
      out[G.kneeR] = 0.22 * long;
      out[G.kneeL] = 0.16 * long;
    } else {
      out[G.kneeR] = 0.25 * over + 0.5 * long;
      out[G.kneeL] = 0.42 * long;
      // The heels stay on the ground as the legs go out along it: the thighs come down a little.
      out[G.hipR]! += -0.12 * long;
      out[G.hipL] = -0.1 * long;
      out[G.footR] = -0.12 * long;
      out[G.footL] = -0.1 * long;
    }
    if (w.child) {
      // A child's feet do not reach the ground, and swing.
      const s = 0.22 * sin(t * 3.1 + key % 7);
      out[G.kneeR] = s;
      out[G.kneeL] = -s;
    }
    roll = 0.05 * (gaze(TURN) > 0 ? 1 : -1) * m;
  }

  // ---- whose turn it is to talk.
  if (kind === 'chat' && w.toward && w.toward.length > 1 && w.group !== undefined) {
    const others = w.toward.length;
    turn(w.group, 20, t, 5.2);
    const who = (n: number) => floor(chance(w.group!, 21, n) * others) % others;
    // Not the same one twice running, unless nobody else is there.
    const speaker = (n: number) => (who(n) === who(n - 1) ? (who(n) + 1) % others : who(n));
    const [was, is] = [speaker(TURN - 1), speaker(TURN)];
    const say = soft((INTO - 0.25 * chance(key, 22, TURN)) / 0.5);
    const n = TURN;
    const into = INTO;
    // The one who talks looks from one to another of them; the rest look at whoever talks; now and then at neither.
    const at = (s: number, k: number) => (s === w.place ? w.toward![(w.place! + 1 + floor(chance(key, 23, k) * (others - 1))) % others]! : w.toward![s]!);
    const eyes = mix(at(was, n - 1), at(is, n), say);
    const away = chance(key, 24, n) < 0.25 ? soft((into - 2.4) / 0.5) * soft((4.4 - into) / 0.5) : 0;
    yaw = mix(eyes, yaw, away);
    nod = mix(nod * 0.4, nod, away);
    const talk = calm ? 0 : mix(was === w.place ? 1 : 0, is === w.place ? 1 : 0, say);
    if (talk > 0) {
      const a = t * 2.3 + (key % 11);
      const busy = 1 - 0.55 * soft(sin(t * 0.9 + (key % 5)) * 2 - 0.6);
      const r: Arm = [0.42 + 0.2 * busy * sin(a), 1.35 + 0.42 * busy * sin(a * 1.7 + 1), 0.3 + 0.34 * busy * sin(a * 1.3)];
      if (!w.armed) toward(ARM_R, r, talk * (1 - backed));
      const both = (s: number, k: number) => (s === w.place && chance(key, 25, k) < 0.45 ? 1 : 0);
      toward(ARM_L, [r[0], 1.35 + 0.36 * busy * sin(a * 1.7 + 0.4), r[2]], mix(both(was, n - 1), both(is, n), say) * (1 - backed));
      lean += 0.05 * talk;
      nod += 0.09 * talk * sin(a * 1.9);
    }
    if (!calm && talk < 1) {
      // A nod or two while listening; and now and then the whole group laughs.
      const listens = (1 - talk) * soft((into - 1.4) / 0.4) * soft((3.2 - into) / 0.4);
      nod -= (0.11 + 0.11 * sin(t * 6.5)) * listens * (chance(key, 26, n) < 0.7 ? 1 : 0);
    }
    if (!calm && chance(w.group, 27, n) < 0.22) {
      const l = soft((into - 3.3 - 0.3 * chance(key, 28, n)) / 0.35) * soft((5.1 - into) / 0.35);
      lean += l * (-0.09 + 0.035 * sin(t * 15));
      nod += l * 0.24;
    }
  }

  // ---- the one thing they do now and then.
  const now = doingAt(w, t);
  const u = calm ? 0 : now.u;
  if (u > 0 && kind !== 'watch') {
    const s = now.s;
    // A hand behind the back stays there.
    const free = u * (1 - backed);
    const hand = kind === 'hold' || w.armed ? ARM_L : ARM_R;
    const head = (y: number, n: number, k = u) => {
      yaw = mix(yaw, y, k);
      nod = mix(nod, n, k);
    };
    switch (now.doing) {
      case 'brim':
        toward(hand, REST.brim, free);
        nod = mix(nod, -0.16, free);
        break;
      case 'watch':
        toward(ARM_L, REST.wrist, free);
        head(0.18, -0.52, free);
        break;
      case 'yawn':
        toward(hand, REST.mouth, free);
        lean -= 0.09 * u;
        head(yaw * 0.4, 0.28);
        break;
      case 'chin':
        toward(hand, [REST.chin[0], REST.chin[1] + 0.05 * sin(s * 9), REST.chin[2]], free);
        break;
      case 'shade':
        toward(hand, REST.eyes, free);
        nod = mix(nod, 0.08, u);
        yaw = mix(yaw, (chance(key, 16, TURN) - 0.5) * 1.5, u);
        break;
      case 'stretch':
        lean -= 0.12 * u;
        nod = mix(nod, 0.3, u);
        if (!still) {
          toward(ARM_R, [-0.42, 0.25, 0.1], free * (w.armed ? 0 : 1));
          toward(ARM_L, [-0.42, 0.25, 0.1], free);
        }
        break;
      case 'rock':
        // Up on the toes and down, on both feet.
        toes = u * (0.5 - 0.5 * cos(s * (w.child ? 6 : 3.6))) * (w.child ? 0.45 : 0.34);
        heelR *= 1 - u;
        heelL *= 1 - u;
        break;
      case 'scuff': {
        // Whichever foot has no weight on it.
        const right = soft(0.5 - sway / 0.06);
        const h = 0.38 + 0.2 * sin(s * 8);
        heelR = mix(heelR, h, u * right);
        heelL = mix(heelL, h, u * (1 - right));
        nod = mix(nod, -0.5, u);
        break;
      }
      case 'peer': {
        const to = chance(key, 17, TURN) < 0.5 ? -1 : 1;
        // Out past whoever is in front: the weight well over, the trunk after it, the head round them.
        sway = mix(sway, 0.095 * to, u);
        roll = mix(roll, -0.17 * to, u);
        heelR = mix(heelR, to < 0 ? 0.4 : 0, u);
        heelL = mix(heelL, to > 0 ? 0.4 : 0, u);
        head(0.1 * to, 0.05);
        break;
      }
      case 'overhead':
        nod = mix(nod, kind === 'lounge' ? 0.3 : 0.55, u);
        yaw = mix(yaw, sin(s * 0.9) * 0.8, u);
        break;
      case 'crown':
        toward(ARM_R, REST.crown, u);
        break;
      case 'sip':
        toward(ARM_R, w.prop === 'cone' ? REST.lick : REST.sip, u);
        tilt = (w.prop === 'cone' ? 0.45 : 0.75) * soft((u - 0.55) / 0.45);
        head(0.05, w.prop === 'cone' ? -0.05 : 0.16);
        break;
      case 'write':
        toward(ARM_L, [REST.pencil[0], REST.pencil[1] + 0.05 * sin(s * 11), REST.pencil[2] + 0.12 * sin(s * 2.4)], u);
        tilt = -0.12 * u;
        head(0.04, -0.52);
        break;
      case 'show':
        toward(ARM_R, [REST.show[0] + 0.14 + 0.07 * sin(s * 5), REST.show[1], REST.show[2]], u);
        head(0, 0.02);
        break;
      case 'hitch':
        toward(ARM_R, REST.hitch, u);
        roll += 0.07 * u;
        nod = mix(nod, -0.35, u);
        break;
      case 'cast':
        toward(ARM_R, [OWN[0]! - 0.12, 0.62, 0.05], u);
        toward(ARM_L, [OWN[1]! - 0.1, 0.62, 0.05], u);
        lean -= 0.07 * u;
        tilt = (0.42 + 0.05 * sin(s * 6)) * u;
        break;
      case 'piece':
        toward(ARM_R, REST.piece, u);
        lean += 0.14 * u;
        head(0, -0.45);
        break;
      case 'twist':
        twist = 0.34 * u * sin(s * 4.4);
        ARM_R[0]! += 0.3 * u * sin(s * 4.4 + 0.5);
        ARM_L[0]! -= 0.3 * u * sin(s * 4.4 + 0.5);
        break;
      case 'legs':
        heelR = mix(heelR, 0.5, u * soft(0.5 - sway / 0.06));
        heelL = mix(heelL, 0.5, u * soft(0.5 + sway / 0.06));
        break;
    }
  }

  // ---- each kind's own eyes and hands.
  if (kind === 'chess') {
    // Mostly at the board.
    yaw *= 0.35;
    nod = mix(nod, -0.4, 0.8);
  } else if (kind === 'lean') {
    // The head is down at the water in this act (./people.ts); along the rail and out over the river it comes up.
    nod = mix(nod, 0.3, soft(Math.abs(yaw) / 0.6));
    if (u > 0 && now.doing === 'overhead') nod += 0.35 * u;
  } else if (kind === 'hold' && w.prop === 'clipboard' && !(u > 0 && now.doing === 'write')) nod -= 0.1;
  else if (kind === 'watch') {
    yaw = 0;
    nod = 0;
  }
  // The shoulders go a little way with the head (a turn of theirs is the twist's other way about: ./people.ts).
  if (!still && kind !== 'watch' && kind !== 'lean' && kind !== 'fish') twist -= yaw * (seated ? 0.1 : 0.2);
  if (still) {
    roll *= 0.3;
    lean *= 0.3;
    ARM_R[0] = OWN[0]!; ARM_R[1] = OWN[2]!; ARM_R[2] = 0;
  }

  // ---- the legs of somebody standing: each toe where it is, the pelvis as high as the straighter leg has it.
  if (!seated) {
    const drop = -(LEG.toe * sin(toes) + LEG.ankle * (cos(toes) - 1));
    legInto(out, G.hipR, heelR + toes, drop);
    legInto(out, G.hipL, heelL + toes, drop);
    out[G.rise] = -drop;
  }
  out[G.amount] = 1;
  out[G.twist] = twist;
  out[G.roll] = roll;
  out[G.lean] = lean;
  out[SWAY] = sway;
  out[G.armR] = ARM_R[0]!;
  out[G.armL] = ARM_L[0]!;
  out[G.elbR] = ARM_R[1]!;
  out[G.elbL] = ARM_L[1]!;
  out[IDLE.yaw] = yaw;
  out[IDLE.nod] = nod;
  out[IDLE.inR] = ARM_R[2]!;
  out[IDLE.inL] = ARM_L[2]!;
  out[IDLE.tilt] = tilt;
}

/** What a frame's person is given beside the sixteen: the head's turn and nod, and the forearms' turns in one number. */
export const idleExtra = { yaw: 0, nod: 0, turns: 0, inL: 0, inR: 0 };

/**
 * `pose` (at `from`) laid by `w` (0 to 1) over the walk at `at` in `gait`, for somebody drawn in `act`: the act's own
 * arms, which the shader adds, are taken off (a pose left over in an answer to the gull has none to take). The head
 * and the forearms are left in `idleExtra`.
 */
export function idleInto(pose: Float32Array, from: number, w: number, act: number, gait: Float32Array, at: number): void {
  const going = gait[at + G.amount]!;
  // A leg that has begun to walk is the walk's.
  const legs = w * (1 - going);
  for (let k = G.hipR; k <= G.footL; k++) gait[at + k]! += pose[from + k]! * legs;
  for (let k = G.twist; k <= G.run; k++) gait[at + k]! += pose[from + k]! * w;
  if (act > 8.5 && act < 17.5) OWN[0] = OWN[1] = OWN[2] = OWN[3] = 0;
  else ownArms(act, OWN);
  gait[at + G.armR]! += (pose[from + G.armR]! - OWN[0]!) * w;
  gait[at + G.armL]! += (pose[from + G.armL]! - OWN[1]!) * w;
  gait[at + G.elbR]! += (pose[from + G.elbR]! - OWN[2]!) * w;
  gait[at + G.elbL]! += (pose[from + G.elbL]! - OWN[3]!) * w;
  gait[at + G.amount] = max(going, w);
  idleExtra.yaw = pose[from + IDLE.yaw]! * w;
  idleExtra.nod = pose[from + IDLE.nod]! * w + 0;
  idleExtra.inL = pose[from + IDLE.inL]! * w;
  idleExtra.inR = pose[from + IDLE.inR]! * w;
  idleExtra.turns = packTurns(idleExtra.inL, idleExtra.inR);
}

/** Two turns (rad, within 3.9 either way) as one number the shader takes apart (./people.ts); none is nought. */
export function packTurns(left: number, right: number): number {
  if (Math.abs(left) < 0.004 && Math.abs(right) < 0.004) return 0;
  return floor((left + 4) * 256) + (right + 4) / 8.001;
}

/** A thing in the right hand, from where it was drawn in its holder's frame to where the hand has it: nine figures of a turn (by rows) and three of a move. */
export type Carry = Float64Array;
const HAND = [0, 0, 0];
const AT_REST = [0, 0, 0];
handOf(0.8, 0, 0, AT_REST);
const ROD_REST = [0, 0, 0];
handOf(0.95, 0, 0, ROD_REST);

/**
 * How what is in the right hand goes with the pose, by `w`: moved with the hand from where the act's own stiff arm had
 * it, tipped (a cup to the mouth, a rod's end up) about the hand, and carried round with the trunk as the shader
 * carries the arm (the twist, the lean about the waist, the roll, the sway).
 */
export function carryInto(pose: Float32Array, from: number, w: number, act: number, out: Carry): void {
  const rest = act === 6 ? ROD_REST : AT_REST;
  handOf(pose[from + G.armR]!, pose[from + G.elbR]!, pose[from + IDLE.inR]!, HAND);
  // From the shoulder's line inward is to the left (−x).
  const tx = -(HAND[0]! - rest[0]!) * w;
  const my = (HAND[1]! - rest[1]!) * w;
  const mz = (HAND[2]! - rest[2]!) * w;
  const a = pose[from + IDLE.tilt]! * w;
  const ca = cos(a);
  const sa = sin(a);
  // p' = R(tilt)(p − rest) + rest + m, then the trunk's turns, as ./people.ts makes them.
  const ty = rest[1]! + my - (rest[1]! * ca - rest[2]! * sa);
  const tz = rest[2]! + mz - (rest[1]! * sa + rest[2]! * ca);
  const y = -pose[from + G.twist]! * w;
  const cy = cos(y);
  const sy = sin(y);
  const b = -pose[from + G.lean]! * w;
  const cb = cos(b);
  const sb = sin(b);
  const r = pose[from + G.roll]! * w;
  const cr = cos(r);
  const sr = sin(r);
  // The trunk's turn T = Rz(roll) Rx(lean) Ry(twist), about the waist for the last two.
  const t00 = cr * cy - sr * sb * sy;
  const t01 = -sr * cb;
  const t02 = cr * sy + sr * sb * cy;
  const t10 = sr * cy + cr * sb * sy;
  const t11 = cr * cb;
  const t12 = sr * sy - cr * sb * cy;
  const t20 = -cb * sy;
  const t21 = sb;
  const t22 = cb * cy;
  out[0] = t00; out[1] = t01 * ca + t02 * sa; out[2] = -t01 * sa + t02 * ca;
  out[3] = t10; out[4] = t11 * ca + t12 * sa; out[5] = -t11 * sa + t12 * ca;
  out[6] = t20; out[7] = t21 * ca + t22 * sa; out[8] = -t21 * sa + t22 * ca;
  const oy = ty - WAIST;
  out[9] = t00 * tx + t01 * oy + t02 * tz + pose[from + SWAY]! * w;
  out[10] = WAIST + t10 * tx + t11 * oy + t12 * tz + pose[from + G.rise]! * w;
  out[11] = t20 * tx + t21 * oy + t22 * tz;
}
/** The waist the trunk leans and rolls about (./people.ts). */
const WAIST = 0.95;
