import { EVEN, G, gaitInto, type LegFix } from './gait';
import { chance, reachTo } from './idle';

/**
 * Gull Britannia: (agent manner; owner, 28 December 2026: "Please improve people animations, I need them to be more
 * varied and natural") how one person walks. The walk of ./gait.ts had one person in it: a girl in a narrow skirt, an
 * old man and a private on patrol were one set of joints at five sizes. A `Manner` is worked out once, from who somebody
 * is (their look, their age, what they carry) and their own number, and the walk takes it.
 *
 * Every figure is about `EVEN`, the walk as it was: a manner of all ones and noughts is that walk to the last bit. No
 * manner is a limp or a joke: they are the ordinary differences between people going about their business (E: judged by
 * eye and kept inside what a planted foot and an unjumping knee allow, tests/gull/manner.test.ts).
 */
export interface Manner {
  /** A stride's length over the usual for the same speed (a shorter one is a quicker step), and the swing's share given to the stance. */
  reach: number;
  dwell: number;
  /** Each foot set out from under its hip (m; less than nought: nearer the middle), and its toes turned out (rad). */
  wide: number;
  toe: number;
  /** The knees: always bent by this (rad), and how much of the usual give under the weight. */
  soft: number;
  give: number;
  /** How far the toe is up at the strike, how hard the foot pushes off and how high it is carried, over the usual. */
  heel: number;
  push: number;
  lift: number;
  /** The trunk: its counter-turn and its roll over the usual, a lean of its own (rad, forward), the pelvis's shift over each foot (m). */
  twist: number;
  roll: number;
  lean: number;
  sway: number;
  /** Each arm (right, left): how much of the usual swing, the elbow's own bend (rad), how much more it bends coming forward. */
  swingR: number;
  swingL: number;
  bendR: number;
  bendL: number;
  curl: number;
  /** How far the arms lag the legs (rad of the stride). */
  lag: number;
  /** An arm that is at something in place of swinging (`HANDS`). */
  handR: Hand;
  handL: Hand;
  /** The head: its carriage (rad, up positive) and how much it dips with each step. */
  nod: number;
  bob: number;
}

/** Where a hand may be while its owner walks. */
export type Hand = 'free' | 'pocket' | 'behind' | 'hang' | 'sling' | 'waist' | 'load';

export { EVEN };

/** The arm (shoulder, elbow, forearm's turn in: ./idle.ts `reachTo`) of a hand that is at something, and how much of the walk's swing is left in it. */
export const HANDS: Readonly<Record<Exclude<Hand, 'free'>, readonly [arm: number, elbow: number, turn: number, swing: number]>> = {
  pocket: [...reachTo(0.03, 0.89, -0.05), 0.12],
  behind: [...reachTo(0.16, 0.92, 0.17, true), 0.05],
  // Something with a handle hangs plumb from a straight arm (a handbag, a case).
  hang: [0.03, 0.06, 0, 0.22],
  // The hand on the rifle's sling, before the shoulder.
  sling: [...reachTo(0.03, 1.27, -0.17), 0.03],
  waist: [...reachTo(0.17, 1.08, -0.2), 0.08],
  load: [...reachTo(0.06, 1.06, -0.27), 0.06],
};

/** Who somebody is, as far as their walk goes. */
export interface Going {
  /** Any whole number of their own. */
  key: number;
  /** ./people.ts LOOKS. */
  look: number;
  child?: boolean;
  /** Grey-haired. */
  old?: boolean;
  /** A rifle slung on the right shoulder; a handbag on the left arm. */
  armed?: boolean;
  bag?: boolean;
  /** Something in the right hand (./period/crowdProps.ts): it keeps still. */
  holds?: boolean;
}

/** One person's way of walking. */
export function mannerOf(w: Going): Manner {
  let k = 0;
  /** Between two figures, the middle of them likelier. */
  const of = (a: number, b: number) => a + ((b - a) * (chance(w.key, 40, k++) + chance(w.key, 40, k++))) / 2;
  const kind = chance(w.key, 41, 0);
  const m: Manner = {
    ...EVEN,
    reach: of(0.88, 1.1),
    dwell: of(-0.012, 0.02),
    wide: of(-0.03, 0.022),
    toe: of(0.02, 0.3),
    soft: of(0, 0.09),
    give: of(0.6, 1.3),
    heel: of(0.7, 1.15),
    push: of(0.82, 1.06),
    lift: of(0.85, 1.25),
    twist: of(0.5, 1.7),
    roll: of(0.3, 1.8),
    lean: of(-0.035, 0.05),
    sway: of(0.006, 0.03),
    swingR: 0,
    swingL: 0,
    bendR: 0,
    bendL: 0,
    curl: of(0.5, 1.6),
    lag: of(-0.15, 0.45),
    nod: of(-0.07, 0.05),
    bob: of(0, 0.03),
  };
  const swing = of(0.55, 1.5);
  // Nobody's two arms do quite the same.
  m.swingR = swing * of(0.72, 1.2);
  m.swingL = swing * of(0.72, 1.2);
  const bend = of(-0.08, 0.34);
  m.bendR = bend + of(-0.06, 0.1);
  m.bendL = bend + of(-0.06, 0.1);
  if (w.child) {
    // Quick short steps, the feet picked up, the arms all over the place.
    m.reach *= 0.94;
    m.lift *= 1.25;
    m.push = Math.min(1.06, m.push * 1.05);
    m.swingR *= 1.35;
    m.swingL *= 1.35;
    m.curl *= 1.2;
    m.sway *= 0.7;
    m.roll *= 1.2;
    if (kind < 0.16) m.handR = m.handL = 'pocket';
    return finish(m, w);
  }
  if (w.look === 1) {
    // A knee-length skirt keeps the step short and the feet near one line.
    m.reach *= 0.93;
    m.wide -= 0.024;
    m.toe *= 0.7;
    m.push *= 0.94;
    m.twist *= 1.15;
    m.bendR += 0.12;
    m.bendL += 0.12;
    if (kind < 0.16) m.handL = 'waist';
    else if (kind < 0.24) m.handR = 'waist';
  } else if (w.look === 0) {
    if (kind < 0.16) m.handR = m.handL = 'pocket';
    else if (kind < 0.27) m.handR = 'pocket';
    else if (kind < 0.36) m.handL = 'pocket';
    else if (kind < 0.48) m.handR = m.handL = 'behind';
  } else if (w.look === 2) {
    if (kind < 0.24) m.handR = m.handL = 'pocket';
    else if (kind < 0.36) m.handL = 'pocket';
    else if (kind < 0.56) {
      // Somebody with the afternoon off and all of the pavement.
      m.roll = Math.min(2.2, m.roll + 0.8);
      m.wide += 0.012;
      m.toe += 0.06;
      m.sway = Math.min(0.036, m.sway + 0.01);
    }
  } else if (w.look === 3) {
    // A constable's, a postman's: upright and in no hurry.
    m.lean = Math.min(m.lean, 0);
    m.nod = Math.max(m.nod, 0);
    if (kind < 0.45) m.handR = m.handL = 'behind';
  } else {
    // The garrison: a drilled step gone slack.
    m.reach = Math.max(0.97, m.reach);
    m.wide = Math.max(-0.01, m.wide);
    m.soft *= 0.6;
    if (!w.armed && kind < 0.3) m.handR = m.handL = 'behind';
  }
  if (w.old) {
    // Shorter steps, nearer the ground, longer on both feet; a little bent, and the arms quieter.
    m.reach *= 0.86;
    m.dwell += 0.022;
    m.soft += 0.07;
    m.give *= 0.75;
    m.heel *= 0.66;
    m.push *= 0.8;
    m.lift *= 0.88;
    m.wide += 0.012;
    m.lean += 0.065;
    m.nod += 0.02;
    m.swingR *= 0.6;
    m.swingL *= 0.6;
    m.twist *= 0.7;
    if (m.handR === 'free' && m.handL === 'free' && w.look !== 1 && kind > 0.7) m.handR = m.handL = 'behind';
  }
  return finish(m, w);
}

/** What the hands are full of has the last word. */
function finish(m: Manner, w: Going): Manner {
  if (w.bag) m.handL = 'hang';
  if (w.armed) {
    m.handR = 'sling';
    if (m.handL !== 'free') m.handL = 'free';
  }
  if (w.holds) m.handR = 'load';
  // An arm that is still leaves the other to do the swinging, and the shoulder over a load comes down.
  if (m.handR !== 'free' && m.handL === 'free') m.swingL *= 1.18;
  if (m.handL !== 'free' && m.handR === 'free') m.swingR *= 1.18;
  if (m.handR === 'behind') m.lean += 0.02;
  return m;
}

/** The forearms' turns in as `walkInto` left them (right, left): ./idle.ts `packTurns` takes them to the shader. */
export const walkTurns = { r: 0, l: 0 };

/**
 * A walk in somebody's own manner: ./gait.ts `gaitInto`, and then the hands that are at something. Where the walk had
 * how far it is a run the shader reads the pelvis's shift (./idle.ts `SWAY`), and here it is: over each foot in turn.
 */
export function walkInto(out: { [i: number]: number }, o: number, phase: number, stride: number, run: number, m: Readonly<Manner>, fix?: LegFix): void {
  gaitInto(out, o, phase, stride, run, m, fix);
  const a = out[o + G.amount]!;
  out[o + G.run] = a * m.sway * (1 - run) * Math.sin(phase - 0.38);
  walkTurns.r = hand(out, o + G.armR, o + G.elbR, m.handR, a * (1 - run), m.bendR);
  walkTurns.l = hand(out, o + G.armL, o + G.elbL, m.handL, a * (1 - run), m.bendL);
}
function hand(out: { [i: number]: number }, arm: number, elbow: number, what: Hand, a: number, own: number): number {
  if (what === 'free') return 0;
  const [to, bend, turn, left] = HANDS[what];
  out[arm] = out[arm]! * (1 - a * (1 - left)) + to * a;
  out[elbow] = out[elbow]! * (1 - a) + (bend + 0.3 * own) * a;
  return turn * a;
}

/** How somebody carries their head as they go (rad, up positive): their own carriage, level whatever the trunk leans, and a dip as each foot comes down. */
export function headCarried(m: Readonly<Manner>, gait: ArrayLike<number>, at: number, calm: boolean): number {
  const a = gait[at + G.amount]!;
  return a * (m.nod + 0.75 * m.lean) + (calm ? 0 : a * m.bob * 25 * (gait[at + G.rise]! + 0.02));
}
