/**
 * Gull Britannia: (the lead, O-82; owner, 22 Dec 2026: "the band needs to be animated") how the garrison's folk
 * ensemble on the bandstand plays (./band.ts): each of the five at a moment of the tune.
 *
 * They stood as five still figures holding out their arms. Now each has the pose of someone playing what he holds,
 * and moves by the music's own beat, which the game hands the street each frame from the clock the tune is played on
 * (src/gull/app/sound/score.ts folkMoment), so the strumming hand comes down on the beat that is heard and the whole
 * band gets faster each time round as the tune does:
 *   - the bayan: a hand on each end, the left working the bellows out and in over a bar (the bellows open as a fan
 *     hinged at the right hand, since a figure's arm turns only forward and back);
 *   - the first balalaika: the left hand up on the neck, the right across the strings twice a beat;
 *   - the second: the same on the beat, and only marking time the first time round, as in the score;
 *   - the contrabass: a pluck on every beat;
 *   - the tambourine: held up and shaken, brought down on the beat, the other hand on the thigh off the beat;
 *   - everyone: a give at the knees on the beat, a sway over two beats, and two of them a tapping toe.
 * In the three bars of breath after the last chord (`playing` 0) they hold their instruments and stand.
 *
 * Nothing here is drawn: a pose is figures. The people's shader turns the figure's parts by the sixteen numbers of a
 * walk (../gait.ts G), which for someone standing are noughts: `bandGait` writes a player's into them, on top of what
 * the shader adds itself for what he is doing (`ACT_ARMS`). A hand is put where the instrument is by `reach`, which
 * works the shoulder's and the elbow's turns back from the place. The instruments move by the same pose
 * (./bandProps.ts).
 */
import { G, LEG } from '../gait';
import { PERSON } from '../people';
import type { Bandsman } from './band';

export interface BandMoment {
  /** Beats (crotchets) into the performance. */
  beat: number;
  /** How many times round the tune they have been: 0 as it starts, 1.5 half way through the second time. */
  round: number;
  /** 1 playing, 0 in the breath after the last chord; whoever gives it eases between. */
  playing: number;
}

/** With no music's clock (a test, the studio, reduced motion): hands on the instruments, still. */
export const BAND_STILL: BandMoment = { beat: 0.25, round: 1, playing: 0 };

export interface BandPose {
  /** The shoulders' and elbows' turns (rad; forward and up is positive), all told. */
  armR: number;
  armL: number;
  elbR: number;
  elbL: number;
  /** The upper body to a side and forward (rad), the hips let down by the knees (m), the right toe up (rad). */
  roll: number;
  lean: number;
  dip: number;
  toe: number;
  /** The bayan's bellows opened (rad of their fan); the tambourine tipped (rad). */
  fan: number;
  tip: number;
}

/** What the people's shader adds to the arms of itself for the two things a bandsman does (people.ts: `fish`, `hold`). */
export const ACT_ARMS: Record<number, { r: number; l: number }> = { 6: { r: 0.95, l: 0.85 }, 7: { r: 0.8, l: 0 } };

/** The bellows' fan, closed and at its widest (rad), and how far its left end is from its hinge (m; ./crowdProps.ts). */
export const FAN = { closed: 0.06, open: 0.5, span: 0.4 } as const;

/** The figure's arm as the shader turns it (people.ts): the shoulder to the elbow (../gait.ts LEG.elbow), the elbow to the hand's middle. */
const UPPER = PERSON.shoulderY - LEG.elbow;
const FOREARM = LEG.elbow - 0.815;

/**
 * Where a hand is in the figure's own frame (x to its right, y up from the feet, facing −z; a figure of stature 1),
 * for a shoulder's turn and an elbow's, before the body leans. `side` −1 the left, 1 the right.
 */
export function handAt(side: -1 | 1, arm: number, elbow: number): [number, number, number] {
  return [side * PERSON.shoulderX, PERSON.shoulderY - UPPER * Math.cos(arm) - FOREARM * Math.cos(arm + elbow), -UPPER * Math.sin(arm) - FOREARM * Math.sin(arm + elbow)];
}

/**
 * The shoulder's and the elbow's turns that put a hand `up` m above the feet and `ahead` m before the shoulders: as
 * near as the arm comes if that is out of its reach. The elbow only ever bends forward.
 */
export function reach(up: number, ahead: number): { arm: number; elbow: number } {
  const down = PERSON.shoulderY - up;
  const d = Math.min(UPPER + FOREARM - 1e-4, Math.max(Math.abs(UPPER - FOREARM) + 1e-4, Math.hypot(down, ahead)));
  const elbow = Math.acos((d * d - UPPER * UPPER - FOREARM * FOREARM) / (2 * UPPER * FOREARM));
  return { arm: Math.atan2(ahead, down) - Math.atan2(FOREARM * Math.sin(elbow), UPPER + FOREARM * Math.cos(elbow)), elbow };
}

const TAU = Math.PI * 2;
const smooth = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
/** 1 on the beat and 0 between, smoothly; the higher `sharp`, the shorter the moment on the beat. */
const onBeat = (b: number, sharp = 3) => Math.pow(0.5 + 0.5 * Math.cos(TAU * b), sharp);

/** One bandsman's pose at a moment of the tune. */
export function bandPose(id: Bandsman['id'], m: BandMoment): BandPose {
  const b = m.beat;
  const e = Math.max(0, Math.min(1, m.playing));
  const beat = onBeat(b);
  const sway = Math.sin(Math.PI * b);
  const pose = (r: { arm: number; elbow: number }, l: { arm: number; elbow: number }, rest: Omit<BandPose, 'armR' | 'armL' | 'elbR' | 'elbL'>): BandPose => ({ armR: r.arm, elbR: r.elbow, armL: l.arm, elbL: l.elbow, ...rest });
  switch (id) {
    case 'bayan': {
      // Out over two beats and in over two; the left hand goes with the end of the bellows, the right works its keys.
      const fan = FAN.closed + (FAN.open - FAN.closed) * e * (0.5 - 0.5 * Math.cos((TAU * b) / 4));
      return pose(reach(1.12 + 0.02 * e * Math.sin(TAU * b), 0.27), reach(1.12, 0.27 + FAN.span * Math.sin(fan)), { roll: 0.06 * e * sway, lean: 0.05 + 0.035 * e * beat, dip: 0.025 * e * beat, toe: 0.24 * e * (1 - onBeat(b, 2)), fan, tip: 0 });
    }
    case 'balalaika-1':
    case 'balalaika-2': {
      const second = id === 'balalaika-2';
      // The first has the tune, in quavers; the second the chords, on the beat, marking time the first time round
      // and coming in over its last bar (../../gull/app/sound/music/cues.ts folkParts: it plays from the second).
      const a = e * (second ? 0.35 + 0.65 * smooth((m.round - 0.875) / 0.125) : 1);
      const stroke = Math.cos(TAU * b * (second ? 1 : 2));
      return pose(reach(1.0 - 0.055 * a * stroke, 0.34), reach(1.18 + 0.012 * a * Math.sin(Math.PI * b), 0.29), { roll: (second ? -0.06 : 0.06) * e * Math.sin(Math.PI * b + 0.4), lean: 0.06 + 0.03 * e * beat, dip: 0.028 * e * beat, toe: second ? 0 : 0.22 * e * (1 - onBeat(b, 2)), fan: 0, tip: 0 });
    }
    case 'contrabass': {
      // It stands on its spike before him (./crowdProps.ts): the left hand on its neck above the body, the right
      // down on the strings at the body's upper edge and snatched back on every beat; a nod of the knees every
      // other one.
      const pluck = onBeat(b, 6);
      return pose(reach(1.0 + 0.06 * e * pluck, 0.4 - 0.05 * e * pluck), reach(1.16, 0.47), { roll: 0.03 * e * sway, lean: 0.04 + 0.02 * e * onBeat(b / 2), dip: 0.022 * e * onBeat(b / 2), toe: 0, fan: 0, tip: 0 });
    }
    default: {
      // The tambourine: up and shaken between the beats, down on them; the left hand to the thigh off the beat.
      const strike = onBeat(b, 4);
      const up = 0.5 + 0.5 * e;
      return pose(reach(1.02 + 0.2 * up * (1 - strike * e), 0.4), reach(0.86 + 0.06 * e * onBeat(b + 0.5), 0.1), { roll: 0.075 * e * sway, lean: 0.03 + 0.03 * e * beat, dip: 0.04 * e * beat, toe: 0, fan: 0, tip: 0.3 * e * Math.sin(TAU * b * 2) * (1 - strike) });
    }
  }
}

/** How far the knees of a pose let the hips down at most (m). */
const DIP_MAX = 0.1;

/**
 * A pose as the sixteen numbers of a walk (../gait.ts G) at `at` in `out`, for someone doing `act` (the shader adds
 * that act's own arms, which are taken off here). The knees give so that the feet stay where they are: the thigh
 * forward and the shin back by the same turn, the foot flat, the hips down.
 */
export function bandGait(pose: BandPose, act: number, out: Float32Array, at: number): void {
  const own = ACT_ARMS[act] ?? { r: 0, l: 0 };
  const dip = Math.max(0, Math.min(DIP_MAX, pose.dip));
  const th = Math.acos(1 - dip / (2 * LEG.link));
  out.fill(0, at, at + 16);
  out[at + G.armR] = pose.armR - own.r;
  out[at + G.armL] = pose.armL - own.l;
  out[at + G.elbR] = pose.elbR;
  out[at + G.elbL] = pose.elbL;
  out[at + G.roll] = pose.roll;
  out[at + G.lean] = pose.lean;
  out[at + G.hipR] = out[at + G.hipL] = th;
  out[at + G.kneeR] = out[at + G.kneeL] = -2 * th;
  out[at + G.footL] = th;
  out[at + G.footR] = th + pose.toe;
  out[at + G.rise] = -dip;
}

/** The waist the upper body turns about (people.ts). */
export const WAIST_Y = 0.95;

/**
 * A point of something held, carried with the upper body as the shader carries the arms that hold it: forward by the
 * lean and to a side by the roll, about the waist, and down with the knees. In place.
 */
export function withBody(p: [number, number, number], pose: BandPose): [number, number, number] {
  // people.ts: pRotX by −lean about the waist (a negative turn tips an upright part forward), pRotZ by the roll.
  const y0 = p[1] - WAIST_Y;
  const c = Math.cos(-pose.lean);
  const s = Math.sin(-pose.lean);
  const y1 = y0 * c - p[2] * s;
  const z1 = y0 * s + p[2] * c;
  const cr = Math.cos(pose.roll);
  const sr = Math.sin(pose.roll);
  const x2 = p[0] * cr - y1 * sr;
  const y2 = p[0] * sr + y1 * cr;
  p[0] = x2;
  p[1] = WAIST_Y + y2 - Math.max(0, Math.min(DIP_MAX, pose.dip));
  p[2] = z1;
  return p;
}
