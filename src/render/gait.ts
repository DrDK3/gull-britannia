/**
 * Gull Britannia: (the lead; owner, 12 December 2026: "make people's movement more natural and less stunted") how a
 * person walks and runs. The figure had a pendulum for each leg (the hip swung through a sine, the stance leg straight,
 * the arms two rigid sticks) and a bob that rose as the legs spread, so at every step both feet left the ground and
 * slid; a run was the same stride at 275 steps a minute.
 *
 * Here each foot is planted: from the heel's strike it stays where it was put while the body passes over it (the
 * foot rolls from the heel to the toe), then swings through with the knee bent. The legs are solved to their ankles
 * (two links of equal length), the pelvis rides at the height the legs can reach, lowest as the weight changes feet
 * and highest over the standing leg, and the hips, shoulders, arms and elbows answer the legs as a walker's do.
 * A run has a shorter stance, both feet off the ground between, a longer stride, the heel high behind and the elbows
 * bent. A stride of nothing is standing still, so a walker stops and starts without a jump.
 *
 * `gaitInto` works one person's joints out for the frame (the street does it for everyone who is moving:
 * src/render/population.ts) and the people's shader only turns the parts by them (src/render/people.ts): worked in the
 * shader it was some eighty sines, roots and arc-cosines a vertex, which a software renderer pays for on every frame.
 * It reads the gait's phase (radians: one turn a stride, the right heel striking at 0), the stride (metres of the
 * figure at its built stature: two steps) and how far it is a run (0 walking, 1 running), and leaves sixteen figures
 * (`G`): the joints' angles (radians; a positive turn about x swings a hanging limb forward), the pelvis above its
 * standing height (m: a walker's never above it, a runner's 3 cm at most, from the toe) and the trunk's turns.
 * Figures: a comfortable adult walk is a stride of about 1.4 m at 1.35 m/s, 115 steps a minute, the stance about 62
 * per cent of the cycle, the pelvis rising and falling 4 to 5 cm, the knee bending about 60 degrees in the swing; a
 * run at 3.2 m/s about 170 steps a minute (E: the usual textbook figures for level walking, stated from memory rather
 * than from a source fetched for this file). tests/gull/gait.test.ts holds the feet to the ground.
 */

import type { Manner } from './manner';

/** (manner) The walk as it was before anybody had one of their own: every other manner is about this one (./manner.ts). */
export const EVEN: Readonly<Manner> = {
  reach: 1, dwell: 0, wide: 0, toe: 0, soft: 0, give: 1, heel: 1, push: 1, lift: 1, twist: 1, roll: 1, lean: 0, sway: 0,
  swingR: 1, swingL: 1, bendR: 0, bendL: 0, curl: 1, lag: 0, handR: 'free', handL: 'free', nod: 0, bob: 0,
};

/** The leg and the foot as the figure is built (src/render/people.ts PERSON; m). */
export const LEG = {
  /** Hip to knee, and knee to ankle. */
  link: 0.4,
  /** The ankle above the sole. */
  ankle: 0.07,
  /** The sole behind the ankle (the heel) and ahead of it (the toe). */
  heel: 0.08,
  toe: 0.16,
  /** The hip standing. */
  hip: 0.87,
  /** A foot's vertices are those of the shin's part below this height at rest. */
  footTop: 0.075,
  /** The elbow's height at rest: an arm's vertices below it are the forearm's. */
  elbow: 1.1,
} as const;

/** A stride (m, two steps) for a speed over the ground (m/s) and the person's scale: longer and quicker together. */
export function strideFor(speed: number, scale = 1, run = false): number {
  if (speed < 0.06) return 0;
  const s = STRIDE.k * Math.sqrt(speed * scale);
  return Math.min(s, (run ? STRIDE.maxRun : STRIDE.maxWalk) * scale);
}

/** stride = k √(speed × scale): 1.42 m at 1.35 m/s (114 steps a minute), 2.18 m at 3.2 m/s (176). */
export const STRIDE = { k: 1.22, maxWalk: 1.7, maxRun: 2.35 } as const;

/** A runner's knee (radians of bend): at the strike, as the toe leaves, and how much more in the middle of the stance. */
const RUN = { strike: 0.28, off: 0.7, give: 0.5 } as const;

/**
 * Where each figure is in a person's sixteen (four vec4s for the shader: iGaitA to iGaitD). `amount` is 0 standing
 * to 1 in full stride, `run` how far the going is a run.
 */
export const G = { hipR: 0, kneeR: 1, footR: 2, rise: 3, hipL: 4, kneeL: 5, footL: 6, amount: 7, twist: 8, roll: 9, lean: 10, run: 11, armR: 12, armL: 13, elbR: 14, elbL: 15 } as const;
export const GAIT_FLOATS = 16;

const { sin, cos, sqrt, acos, atan2, min, max, PI } = Math;
const TAU = PI * 2;
const L2 = LEG.link * 2;
/** A leg all but straight, squared (m²). */
const REACH2 = L2 ** 2;
const ANK = LEG.ankle;
const HEEL = LEG.heel;
const TOE = LEG.toe;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const unit = (x: number) => min(1, max(0, x));
/** GLSL's smoothstep. */
const ease = (a: number, b: number, x: number) => {
  const t = unit((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** One leg through the working: where it is in its cycle, its foot's pitch (toe up), its ankle, its joints. */
export interface Leg {
  u: number;
  /** In the stance (1) or the swing (0), and how far through the swing. */
  st: number;
  sw: number;
  p: number;
  /** The ankle planted, and the ankle as it is (ahead of the hip, above the ground). */
  sx: number;
  sy: number;
  ax: number;
  ay: number;
  hip: number;
  knee: number;
  foot: number;
}
const leg = (): Leg => ({ u: 0, st: 1, sw: 0, p: 0, sx: 0, sy: ANK, ax: 0, ay: ANK, hip: 0, knee: 0, foot: 0 });
const RIGHT = leg();
const LEFT = leg();

// The stride's own figures, shared by the two legs within one call (nothing is kept between calls).
let S = 0;
let A = 0;
let SF = 0.62;
let F0 = 0.25;
let PON = 0;
let POFF = 0;
let HEEL_UP = 0.45;
let LIFT = 0;
let RUNNING = 0;
let A1X = 0;
let A1Y: number = ANK;
let A0X = 0;
let A0Y: number = ANK;
let SWM = 0;
let H: number = LEG.hip;
let HTR: number = LEG.hip;
let HSR: number = LEG.hip;
let RS = L2;

/** For the tests: what the last call made of the legs (the feet's pitch, which is planted, the pelvis). */
export const gaitTrace = { pR: 0, pL: 0, stR: 1, stL: 1, uR: 0, uL: 0.5, h: LEG.hip as number, sf: 0.62, f0: 0.25 };

/** One leg's foot: its pitch (toe up), and where its ankle is while it is planted. */
function plant(g: Leg, u: number): void {
  g.u = u;
  g.st = u <= SF ? 1 : 0;
  g.sw = unit((u - SF) / (1 - SF));
  g.p = g.st ? PON * (1 - ease(0, 0.1, u)) - POFF * ease(HEEL_UP, SF, u) : mix(-POFF, PON, ease(0.15, 0.9, g.sw));
  // Planted: on the heel while the toe is up, on the toe once the heel is.
  const c = cos(g.p);
  const s = sin(g.p);
  g.sx = S * (F0 - u) - ANK * s + (g.p > 0 ? HEEL * (c - 1) : TOE * (1 - c));
  g.sy = ANK * c + (g.p > 0 ? HEEL * s : -TOE * s);
}

/**
 * One leg's ankle: planted, or in the swing from where it left to where it will land, as fast at each end as the
 * ground it leaves and meets. A walker's foot is carried just over the ground; a runner's hangs from the hip, the
 * heel thrown up behind, and comes down with the body. Neither is put further off than the leg reaches at its strike
 * (the knee would straighten and then snap back as the foot landed).
 */
function swing(g: Leg): void {
  if (g.st) {
    g.ax = g.sx;
    g.ay = g.sy;
    return;
  }
  const w = g.sw;
  const w2 = w * w;
  const w3 = w2 * w;
  const wx = (2 * w3 - 3 * w2 + 1) * A0X + (w3 - 2 * w2 + w) * SWM + (3 * w2 - 2 * w3) * A1X + (w3 - w2) * SWM;
  const overGround = mix(A0Y, A1Y, w) + LIFT * sin(PI * w * (2 - w));
  const underHip = H - mix(HTR - A0Y, HSR - A1Y, w) + LIFT * sin(PI * w);
  const clear = ANK * cos(g.p) + max(-TOE * sin(g.p), HEEL * sin(g.p)) + 0.012 * A * sin(PI * w);
  g.ax = wx;
  g.ay = max(max(mix(overGround, underHip, RUNNING), clear), H - sqrt(max(0.01, RS * RS - wx * wx)));
}

/** One leg's hip and knee, reaching its ankle from the pelvis. */
function reach(g: Leg): void {
  const dy = H - g.ay;
  const al = acos(min(1, sqrt(g.ax * g.ax + dy * dy) / L2));
  g.hip = atan2(g.ax, dy) + al;
  g.knee = -2 * al;
  g.foot = g.p - g.hip - g.knee;
}

/** ... and it is told the stride, where the flat foot is at the strike (strides ahead of the hip), the stance's share and how far in stride they are. */
export type LegFix = (right: Leg, left: Leg, pelvis: number, stride: number, flat: number, stance: number, amount: number) => number;

/**
 * One person's joints into `out` at `o` (sixteen figures: `G`), for the gait's phase `ph` (radians), the stride
 * `stride` (m at the figure's built stature) and `run` (0 walking to 1 running), in the manner `m` (./manner.ts; a run
 * takes less of it). `fix` is given the two legs, their ankles worked out and their joints not yet, and the pelvis's
 * height: it may move the ankles and answers with the height to use (./footwork.ts keeps a planted foot where it is).
 */
export function gaitInto(out: { [i: number]: number }, o: number, ph: number, stride: number, run: number, m: Readonly<Manner> = EVEN, fix?: LegFix): void {
  S = max(0, stride);
  RUNNING = unit(run);
  A = ease(0, 0.45, S);
  // The stance's share of the cycle (less at a long stride), where the flat foot is at the strike (in strides ahead
  // of the hip), the foot's pitch at the strike (toe up) and at its leaving (heel up), when the heel begins to rise,
  // and the ankle's lift in the swing.
  SF = mix(0.62 + m.dwell - 0.04 * ease(1.2, 1.7, S), 0.36, RUNNING);
  // (manner) The knees' own bend, half of it at each of the thigh and the shin.
  const soft = 0.035 + m.soft / 2;
  F0 = mix(0.25, 0.136, RUNNING);
  PON = mix(0.31 * m.heel, 0.1, RUNNING) * A;
  POFF = mix(mix(0.8, 1.12, ease(0.9, 1.7, S)) * m.push, 1.05, RUNNING) * A;
  HEEL_UP = mix(SF - 0.17 - 1.3 * max(0, m.dwell) - 0.09 * max(0, 1 - m.push), 0.12, RUNNING);
  // (manner) However little somebody pushes off, the heel is up by the toe's leaving as far as the leg needs to reach the
  // ground it leaves from the height the other leg has the pelvis at by then.
  if (RUNNING < 1 && m !== EVEN) {
    const u = SF - 0.5;
    const x = S * (F0 - u);
    const bend = L2 * cos(0.5 * A * (2 * soft + 0.2 * m.give * (1 - ease(0.12, 0.32, u))));
    const h = ANK + sqrt(max(0.01, bend * bend - x * x));
    for (let k = 0; k < 14; k++) {
      const ax = S * (F0 - SF) + TOE - TOE * cos(POFF) + ANK * sin(POFF);
      const dy = h - ANK * cos(POFF) - TOE * sin(POFF);
      if (ax * ax + dy * dy < REACH2 * 0.99) break;
      POFF += 0.04 * (1 - RUNNING);
    }
  }
  LIFT = mix(0.06 * m.lift, 0.24, RUNNING) * A;
  const uR = ph / TAU - Math.floor(ph / TAU);
  const uL = uR + 0.5 - Math.floor(uR + 0.5);
  // The ankle at the heel's strike and at the toe's leaving, ahead of the hip and above the ground.
  A1X = S * F0 - HEEL + HEEL * cos(PON) - ANK * sin(PON);
  A1Y = HEEL * sin(PON) + ANK * cos(PON);
  A0X = S * (F0 - SF) + TOE - TOE * cos(POFF) + ANK * sin(POFF);
  A0Y = ANK * cos(POFF) + TOE * sin(POFF);
  SWM = -S * (1 - SF);
  plant(RIGHT, uR);
  plant(LEFT, uL);
  // The pelvis rides on the leg that struck last. Walking: that knee gives a little under the weight and straightens
  // as the body passes over the foot, and by the other heel's strike the pelvis is down where the new leg can reach.
  const lead = uR < 0.5 ? RIGHT : LEFT;
  const ul = lead.u;
  const r0 = L2 * cos(soft * A);
  const hsW = A1Y + sqrt(max(0.01, r0 * r0 - A1X * A1X));
  const flexA = A * (2 * soft + 0.2 * m.give * ease(0, 0.12, ul) * (1 - ease(0.12, 0.32, ul)));
  // By the other heel's strike (half a stride on) this knee has bent as far as brings the pelvis down to where the new
  // leg can reach; it begins gently, since a nearly straight leg shortens very little as it starts to bend.
  const p5 = -POFF * ease(HEEL_UP, SF, 0.5);
  const x5 = S * (F0 - 0.5) - ANK * sin(p5) + TOE * (1 - cos(p5));
  const y5 = ANK * cos(p5) - TOE * sin(p5);
  const flex5 = 2 * acos(min(1, sqrt(x5 * x5 + (hsW - y5) * (hsW - y5)) / L2));
  const t5 = unit((ul - 0.3) / 0.2);
  const flexW = ul < 0.3 ? flexA : mix((2 * soft + 0.0056 * m.give) * A, flex5, t5 * t5);
  const rw = L2 * cos(0.5 * flexW);
  const hw = lead.sy + sqrt(max(0.01, rw * rw - lead.sx * lead.sx));
  // Running: the knee is a little bent at the strike, gives at once and deeply through the short stance, and
  // straightens fast at the last as the toe pushes off (still bent as it leaves); the body is thrown up from the toe
  // and comes down a little lower on the other foot.
  const tr = unit(ul / SF);
  const ts = max(0, sin(PI * tr));
  const rr = L2 * cos(0.5 * A * (mix(RUN.strike, RUN.off, tr) + (RUN.give / 2) * (ts + sqrt(ts))));
  const rr1 = L2 * cos((RUN.strike / 2) * A);
  const rr2 = L2 * cos((RUN.off / 2) * A);
  HSR = A1Y + sqrt(max(0.01, rr1 * rr1 - A1X * A1X));
  HTR = A0Y + sqrt(max(0.01, rr2 * rr2 - A0X * A0X));
  const fl = unit((ul - SF) / max(1e-3, 0.5 - SF));
  const hrun = ul < SF ? lead.sy + sqrt(max(0.01, rr * rr - lead.sx * lead.sx)) : mix(HTR, HSR, fl) + (HTR - HSR + 0.03 * A) * fl * (1 - fl);
  H = mix(hw, hrun, RUNNING);
  // (manner) Never higher than a leg on the ground reaches (a foot that pushes off less is left further behind).
  for (const g of [RIGHT, LEFT]) if (g.st) H = min(H, g.sy + sqrt(max(0.01, REACH2 - g.sx * g.sx)));
  // The farthest a swinging leg reaches is what it reaches at its strike.
  RS = mix(r0, rr1, RUNNING);
  swing(RIGHT);
  swing(LEFT);
  if (fix) H = fix(RIGHT, LEFT, H, S, F0, SF, A);
  reach(RIGHT);
  reach(LEFT);
  out[o + G.hipR] = RIGHT.hip;
  out[o + G.kneeR] = RIGHT.knee;
  out[o + G.footR] = RIGHT.foot;
  out[o + G.rise] = H - LEG.hip;
  out[o + G.hipL] = LEFT.hip;
  out[o + G.kneeL] = LEFT.knee;
  out[o + G.footL] = LEFT.foot;
  out[o + G.amount] = A;
  // The trunk: the hips turn with the leading leg and the shoulders against them; the body leans a little over the
  // standing leg and into its going.
  const step = min(1, S / 1.4);
  const cu = cos(TAU * uR);
  const own = 1 - 0.6 * RUNNING;
  out[o + G.twist] = A * step * mix(0.08, 0.13, RUNNING) * (1 + (m.twist - 1) * own) * cu;
  out[o + G.roll] = -A * 0.035 * (1 + (m.roll - 1) * own) * sin(TAU * (uR - 0.05));
  out[o + G.lean] = A * (mix(0.03 + 0.035 * step, 0.2, RUNNING) + m.lean);
  out[o + G.run] = RUNNING;
  // The arms swing against the legs from the shoulder, the elbow bending as the hand comes forward.
  const ca = cos(TAU * uR - m.lag * own);
  const reachOf = step * mix(0.36, 0.6, RUNNING);
  const curl = 0.34 * (1 + (m.curl - 1) * own);
  out[o + G.armR] = A * (-reachOf * (1 + (m.swingR - 1) * own) * ca - 0.04 + 0.25 * RUNNING);
  out[o + G.armL] = A * (reachOf * (1 + (m.swingL - 1) * own) * ca - 0.04 + 0.25 * RUNNING);
  out[o + G.elbR] = A * mix(0.2 + m.bendR + curl * (0.5 - 0.5 * ca), 1.35 + 0.3 * (0.5 - 0.5 * ca), RUNNING);
  out[o + G.elbL] = A * mix(0.2 + m.bendL + curl * (0.5 + 0.5 * ca), 1.35 + 0.3 * (0.5 + 0.5 * ca), RUNNING);
  const t = gaitTrace;
  t.pR = RIGHT.p;
  t.pL = LEFT.p;
  t.stR = RIGHT.st;
  t.stL = LEFT.st;
  t.uR = uR;
  t.uL = uL;
  t.h = H;
  t.sf = SF;
  t.f0 = F0;
}
