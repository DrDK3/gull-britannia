import { G, GAIT_FLOATS, LEG, strideFor, type Leg } from './gait';
import { walkInto, walkTurns, type Manner } from './manner';

/**
 * Gull Britannia: (agent manner) where each foot of somebody near to is put, frame by frame: how they set off, pull up
 * and turn. The walk (./gait.ts) knows a steady stride on the level in a straight line, and there a planted foot stays
 * where it is; setting off, stopping, on a corner and turning about on the spot the feet slid under the person like a
 * skater's (tests/gull/manner.test.ts has the measures). Here each foot keeps its own place on the map from the moment it
 * is put down until it is lifted, whatever its owner's body does over it, and in the air it goes from there to where the
 * walk next wants it: ahead by where they are going, turned the way they are turning, and at the height of what is drawn
 * there (a step's tread, a kerb).
 *
 * Nobody is moved by it: the game's place for a person is where they are drawn. What may differ from the game by a little
 * is which way the body faces: it follows a turn over a fifth of a second (`TURN_S`), the head first and the feet in
 * steps after it. Beyond the near form's reach, and for a runner's flight, the plain walk is drawn.
 */

const { sin, cos, sqrt, abs, min, max, exp, hypot, PI } = Math;
const TAU = PI * 2;
/** How long a stride takes to follow a change of speed, and a walk to become a run (s). */
const STRIDE_EASE_S = 0.2;
const RUN_EASE_S = 0.15;
/** The most strides a second legs make, walking and running, at the figure's stature (shorter legs are quicker, by the root of their length). */
const STRIDES_PER_S = 1.35;
const RUN_STRIDES_PER_S = 2.2;
/** A walk becomes a run over the second of these, and is one again under the first (m/s). */
const HURRY = [2.1, 2.6] as const;
/** ... and stepping round or bringing the feet together. */
const SHUFFLES_PER_S = 1.45;
/** Their speed is read over this long (s). */
const SPEED_S = 0.04;
/** How long the body takes to come round after the way it goes (s), and how far behind it may be (rad). */
const TURN_S = 0.11;
/** ... and how fast somebody standing turns about (rad/s). */
const STAND_TURN = 5;
/** ... and how long the head and the shoulders take to go before it (s). */
const LEAD_S = 0.06;
const TURN_BEHIND = 0.75;
/** A foot this near its place (m, rad) is there. */
const HOME_M = 0.02;
const HOME_RAD = 0.1;
/** The leg straight, squared (m²). */
const REACH2 = (LEG.link * 2) ** 2;
/** ... a little less, at which the heel begins to come up, and how fast it does (rad/s). */
const EASY2 = (LEG.link * 2 * 0.992) ** 2;
const HEEL_RATE = 13;
/** How far the pelvis may come down for a foot left far behind (m), and how far a shoe may be turned from its leg (rad). */
const SINK_M = 0.1;
const TWIST_MOST = 1.2;
const HIP_X = 0.09;

/** No knee turns faster than this (rad/s). */
const KNEE_RATE = 21;
const BODY = 21;
const FOOT = 17;
const FLOATS = BODY + FOOT * 2;
/** The body's figures and a foot's, in one person's state. */
const B = { e: 0, n: 1, phase: 2, stride: 3, run: 4, yaw: 5, busy: 6, tip: 7, tipV: 8, speed: 9, bank: 10, sink: 11, slope: 12, near: 13, go: 14, owed: 15, turnR: 16, turnL: 17, ahead: 18, kneeR: 19, kneeL: 20 } as const;
const F = { down: 0, e: 1, n: 2, h: 3, yaw: 4, x: 5, l: 6, turn: 7, up: 8, pitch: 9, x0: 10, h1: 11, pitch1: 12, up0: 13, heel: 14, ax: 15, ay: 16 } as const;

const KNEES = [[G.hipR, G.kneeR, G.footR, B.kneeR], [G.hipL, G.kneeL, G.footL, B.kneeL]] as const;

/** What a frame needs of somebody besides their place. */
export interface Stepping {
  manner: Readonly<Manner>;
  scale: number;
  running: boolean;
  /** What they are taken to be walking at when first seen (m/s; 0 standing). */
  pace: number;
  /** Within the near form's reach: their feet are kept. */
  near: boolean;
  /** Nothing but the walk (the reader's "reduce motion"). */
  calm: boolean;
  /** Their feet are not theirs to move: sitting, or aboard something. */
  seated?: boolean;
  /** Standing, whatever is under them moves: a deck carries them, feet and all. */
  carried?: boolean;
  /** Which foot goes first when neither way of turning says (their own number). */
  left?: boolean;
}

/** What a frame's person is given beside the sixteen: which way they are drawn facing, how far their head goes before it, and the feet's turns and places aside, packed for the shader. */
export const stepped = { yaw: 0, ahead: 0, right: 0, left: 0, places: 0, walking: false };

const wrap = (a: number) => a - TAU * Math.floor(a / TAU + 0.5);
const soft = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** The reaches the feet are packed with: a shoe's turn (rad) and the two places aside (m). The shader has them (./people.ts). */
export const FEET_TURN = 1.6;
export const FEET_ASIDE = 0.35;
/** One figure within `reach` either way as a fraction (never nought: nought is none), and two in one. */
const one = (v: number, reach: number) => min(0.998, max(0.002, (v + reach) / (2 * reach)));
const two = (r: number, l: number) => (Math.floor(one(r, FEET_ASIDE) * 1024) + one(l, FEET_ASIDE)) / 1024;
/** A foot as the shader has it, for the tests: turned (rad, to the right positive) and put aside (m, to the right positive). */
export function footOf(p: { footR?: number; footL?: number; footPlaces?: number }, left: boolean): { yaw: number; x: number } {
  const turn = Math.fround(4 + ((left ? p.footL : p.footR) ?? 0)) - 4;
  const q = (Math.fround(4 + (p.footPlaces ?? 0)) - 4) * 1024;
  return { yaw: turn ? (turn * 2 - 1) * FEET_TURN : 0, x: q ? ((left ? q - Math.floor(q) : Math.floor(q) / 1024) * 2 - 1) * FEET_ASIDE : 0 };
}

// What the two feet's working shares with the walk's (one person at a time; nothing is kept between calls).
let st = new Float64Array(0);
let o = 0;
let scale = 1;
let manner: Readonly<Manner>;
let turning = 0;
let going = 0;
let cadence = 1;
let dt = 0;
let look: ((e: number, n: number) => number | undefined) | undefined;
let bodyH = 0;
let steps = 0;
let first = false;
let begin = false;
let go = 1;

/** Both feet, once the walk has said where it wants them: `LegFix` of ./gait.ts. */
function feet(right: Leg, left: Leg, pelvis: number, S: number, F0: number, SF: number, A: number): number {
  // Setting off, the pelvis comes down into the walk.
  if (go < 1) pelvis += (LEG.hip - 0.002 - pelvis) * (1 - go);
  let H = pelvis;
  const yaw = st[o + B.yaw]!;
  const sy = sin(yaw);
  const cy = cos(yaw);
  for (let side = 0; side < 2; side++) {
    const g = side ? left : right;
    const s = side ? -1 : 1;
    const f = o + BODY + side * FOOT;
    const aside = s * (HIP_X + manner.wide);
    const flat = S * (F0 - g.u);
    const free = g.p;
    const [freeX, freeY] = [g.ax, g.ay];
    let along = 1;
    const was = st[f + F.down]!;
    if (first) {
      st[f + F.x] = st[f + F.l] = st[f + F.turn] = st[f + F.up] = st[f + F.pitch] = st[f + F.x0] = st[f + F.h1] = st[f + F.pitch1] = st[f + F.up0] = st[f + F.heel] = 0;
    }
    if (g.st) {
      if (first || !was) {
        // Put down: here, and here it stays.
        const x = (flat + st[f + F.x]!) * scale;
        const l = (aside + st[f + F.l]!) * scale;
        st[f + F.e] = st[o + B.e]! + x * sy + l * cy;
        st[f + F.n] = st[o + B.n]! + x * cy - l * sy;
        st[f + F.h] = bodyH + st[f + F.up]! * scale;
        st[f + F.yaw] = yaw + s * manner.toe + st[f + F.turn]!;
        st[f + F.down] = 1;
      } else {
        const de = (st[f + F.e]! - st[o + B.e]!) / scale;
        const dn = (st[f + F.n]! - st[o + B.n]!) / scale;
        st[f + F.x] = de * sy + dn * cy - flat;
        st[f + F.l] = de * cy - dn * sy - aside;
        // A shoe turned as far as an ankle and a hip go turns on its sole.
        st[f + F.turn] = max(-TWIST_MOST, min(TWIST_MOST, wrap(st[f + F.yaw]! - yaw - s * manner.toe)));
        st[f + F.up] = max(-0.4, min(0.4, (st[f + F.h]! - bodyH) / scale));
      }
    } else {
      if (was || first) {
        // Lifted: from where it stood to where the walk will put it, by when it gets there.
        const left0 = ((1 - g.sw) * (1 - SF)) / max(0.2, cadence);
        const lead = min(0.6, max(-0.6, turning * left0));
        st[f + F.down] = 0;
        // The rest of a swing's keeping rides in the place it left: aside, turn and height, each less what it goes to.
        st[f + F.e] = st[f + F.l]!;
        st[f + F.yaw] = st[f + F.turn]!;
        st[f + F.n] = lead * 0.6;
        st[f + F.h] = st[f + F.pitch]!;
        let up = 0;
        let pitch = 0;
        if (look && !first) {
          const a = yaw + turning * left0 * 0.5;
          const x = (S * F0 + (going * left0) / scale) * scale;
          const e = st[o + B.e]! + x * sin(a) + aside * scale * cos(yaw + lead);
          const n = st[o + B.n]! + x * cos(a) - aside * scale * sin(yaw + lead);
          const h = look(e, n);
          if (h !== undefined && abs(h - bodyH) < 0.45) {
            up = (h - bodyH) / scale;
            // The body itself will have gone up or down by then.
            const under = look(st[o + B.e]! + going * left0 * sin(a), st[o + B.n]! + going * left0 * cos(a));
            if (under !== undefined && abs(under - bodyH) < 0.45) up = (h - under) / scale;
            // (More than a kerb beside them is something else: that foot goes by their own way's level.)
            if (abs(up) > 0.24) up = 0;
            // Along a slope the sole lies to it; across a step's edge it does not.
            const t = look(e + 0.13 * sin(a), n + 0.13 * cos(a));
            const b = look(e - 0.13 * sin(a), n - 0.13 * cos(a));
            if (t !== undefined && b !== undefined && abs(t - 2 * h + b) < 0.03) pitch = max(-0.35, min(0.35, (t - b) / 0.26));
          }
        }
        st[f + F.h1] = up;
        st[f + F.pitch1] = pitch;
      }
      const w = soft(g.sw);
      if (was && !first) {
        // It sets out from where the ankle was, however far the leg had been left behind.
        st[f + F.x0] = st[f + F.ax]!;
        st[f + F.up0] = st[f + F.ay]!;
        if (begin) {
          // From flat on the ground beside the other.
          st[f + F.x0] = -g.ax;
          st[f + F.up0] = LEG.ankle - g.ay;
          st[f + F.heel] = -g.p;
        }
      }
      st[f + F.x] = st[f + F.x0]! * (1 - w);
      st[f + F.l] = st[f + F.e]! * (1 - w);
      st[f + F.turn] = st[f + F.yaw]! * (1 - w) + st[f + F.n]! * w;
      st[f + F.up] = st[f + F.up0]! * (1 - w) + st[f + F.h1]! * w;
      st[f + F.pitch] = st[f + F.h]! * (1 - w) + st[f + F.pitch1]! * w;
      // Over a kerb, or a short step on the spot, it is picked up.
      const lift = 0.45 * abs(st[f + F.h1]! - st[f + F.up0]!) + steps * (1 - A) * 0.05;
      g.ay += lift * sin(PI * g.sw) ** 2;
      g.p += st[f + F.heel]! * (1 - w);
    }
    if (g.st) {
      // The sole's ends are nearer the ankle, along the body's way, on a shoe turned from it.
      along = cos(s * manner.toe + st[f + F.turn]!);
      if (g.p > 0) {
        g.ax += (along - 1) * LEG.heel * (cos(g.p) - 1);
        g.ay += (along - 1) * LEG.heel * sin(g.p);
      } else {
        g.ax += (along - 1) * LEG.toe * (1 - cos(g.p));
        g.ay -= (along - 1) * LEG.toe * sin(g.p);
      }
    }
    g.ax += st[f + F.x]!;
    g.ay += st[f + F.up]!;
    if (g.st) {
      // Left behind further than the leg reaches: up on the toe first.
      let d = H - g.ay;
      if (g.ax < 0 && g.ax * g.ax + d * d > EASY2) {
        const x = flat + st[f + F.x]!;
        const up = st[f + F.up]!;
        const toe = LEG.toe * along;
        let lo = -g.p;
        let hi = max(lo, 1.25);
        for (let k = 0; k < 7; k++) {
          const p = (lo + hi) / 2;
          const ax = x + LEG.ankle * sin(p) + toe * (1 - cos(p));
          const ay = up + LEG.ankle * cos(p) + toe * sin(p);
          if (ax * ax + (H - ay) * (H - ay) > EASY2) lo = p;
          else hi = p;
        }
        // (No quicker than a heel comes up.)
        hi = min(hi, max(-free, -free - st[f + F.heel]! + HEEL_RATE * dt));
        g.p = -hi;
        g.ax = x + LEG.ankle * sin(hi) + toe * (1 - cos(hi));
        g.ay = up + LEG.ankle * cos(hi) + toe * sin(hi);
        d = H - g.ay;
      }
      if (g.ax * g.ax + d * d > REACH2 + 1e-9) H = max(pelvis - SINK_M, g.ay + sqrt(max(0.3, REACH2 - g.ax * g.ax)));
    }
    if (g.st) {
      st[f + F.heel] = g.p - free;
      st[f + F.ax] = g.ax - freeX;
      st[f + F.ay] = g.ay - freeY;
    }
    if (abs(g.p) < 0.4) g.p += st[f + F.pitch]! * (1 - abs(g.p) / 0.4);
  }
  // Down at once, or the leg would not reach; up again gently.
  const sink = max(pelvis - H, st[o + B.sink]! - 0.45 * dt, 0);
  st[o + B.sink] = sink;
  return pelvis - sink;
}

/** Whether a foot is not where somebody standing has it. */
function astray(f: number): boolean {
  return !st[f + F.down]! || abs(st[f + F.x]!) > HOME_M || abs(st[f + F.l]!) > HOME_M || abs(st[f + F.turn]!) > HOME_RAD;
}

/** The feet of a number of people, each under their own index. */
export class Footwork {
  private state = new Float64Array(0);
  private seen = new Int32Array(0);
  private frame = 0;
  /** What is drawn under a point (m, in the people's own heights), if a foot is to be set to it. */
  ground?: (e: number, n: number) => number | undefined;

  room(count: number, phase: (k: number) => number): void {
    if (this.seen.length === count) return;
    this.state = new Float64Array(count * FLOATS);
    this.seen = new Int32Array(count).fill(-9);
    for (let k = 0; k < count; k++) this.state[k * FLOATS + B.phase] = phase(k);
  }
  /** A new frame begins. */
  next(): void {
    this.frame++;
  }
  /** Whether person `k` was drawn in the frame before this one. */
  fresh(k: number): boolean {
    return this.seen[k] === this.frame - 1;
  }

  /**
   * One person's legs, trunk and arms for this frame into `out` at `at`, from where they are now (e, n, h) and the way
   * they go (compass). The walk's phase goes on by the distance they have covered, not by the clock; `stepped` has the
   * rest. True while they are walking or stepping.
   */
  step(k: number, e: number, n: number, h: number, facing: number, w: Readonly<Stepping>, dtNow: number, out: Float32Array, at: number): boolean {
    st = this.state;
    o = k * FLOATS;
    // Most of a town stands still far off: nothing is worked for them.
    if (!w.near && st[o + B.speed] === 0 && st[o + B.stride] === 0 && st[o + B.busy] === 0 && st[o + B.e] === e && st[o + B.n] === n && !w.running && w.pace === 0) {
      this.seen[k] = this.frame;
      st[o + B.near] = 0;
      if (out[at + G.amount] !== 0 || out[at] !== 0) out.fill(0, at, at + GAIT_FLOATS);
      walkTurns.r = walkTurns.l = 0;
      stepped.yaw = st[o + B.yaw] = facing;
      stepped.ahead = stepped.right = stepped.left = stepped.places = 0;
      stepped.walking = false;
      return false;
    }
    // Far off, a walk is worked every other frame, half of them in each.
    const owed = st[o + B.owed]!;
    if (!w.near && !w.running && st[o + B.near] === 0 && owed === 0 && dtNow > 0 && dtNow < 0.05 && this.fresh(k) && ((this.frame + k) & 1)) {
      this.seen[k] = this.frame;
      st[o + B.owed] = dtNow;
      walkTurns.r = st[o + B.turnR]!;
      walkTurns.l = st[o + B.turnL]!;
      stepped.yaw = facing;
      stepped.ahead = stepped.right = stepped.left = stepped.places = 0;
      stepped.walking = true;
      return true;
    }
    st[o + B.owed] = 0;
    manner = w.manner;
    scale = w.scale;
    dt = dtNow + owed;
    bodyH = h;
    look = w.near && !w.seated ? this.ground : undefined;
    const fresh = this.fresh(k);
    this.seen[k] = this.frame;
    const legs = 1 / sqrt(scale);
    let moved = 0;
    let cut = !fresh || dt > 0.3;
    if (fresh && dt > 0) {
      moved = hypot(e - st[o + B.e]!, n - st[o + B.n]!);
      // Put somewhere else (a file's restart, a rider set down) is not a step.
      if (moved > 0.3 + 8 * dt) {
        moved = 0;
        cut = true;
      }
    }
    if (w.carried && moved > 0) {
      for (const f of [o + BODY, o + BODY + FOOT]) if (st[f + F.down]) {
        st[f + F.e] = st[f + F.e]! + e - st[o + B.e]!;
        st[f + F.n] = st[f + F.n]! + n - st[o + B.n]!;
      }
      moved = 0;
    }
    // (A walker held up in a crowd goes on in every second frame: that is a slow walk, not thirty stops a second.)
    let v = !fresh ? w.pace : st[o + B.speed]! + (dt > 0 ? (moved / dt - st[o + B.speed]!) * (1 - exp(-dt / SPEED_S)) : 0);
    if (moved === 0 && v < 0.004) v = 0;
    st[o + B.e] = e;
    st[o + B.n] = n;
    // Quicker than anybody walks, they run, whatever they are said to be doing (or their legs trail behind them).
    const running = w.running || (fresh && w.near && v > (st[o + B.run]! > 0.5 ? HURRY[0] : HURRY[1]));
    const near = w.near && !w.seated;
    const slope = st[o + B.slope]!;
    // Shorter steps uphill and down.
    const want = (min(1.7, (strideFor(v, scale, running) / scale) * (running ? 1 : manner.reach)) || 0) * (1 - min(0.22, abs(slope) * 0.5));
    if (!fresh) {
      st[o + B.stride] = want;
      st[o + B.run] = running ? 1 : 0;
      st[o + B.yaw] = facing;
      st[o + B.busy] = st[o + B.tip] = st[o + B.tipV] = st[o + B.bank] = st[o + B.sink] = st[o + B.slope] = 0;
    }
    const wasGoing = st[o + B.speed]! > 0.12;
    st[o + B.speed] = v;
    // ---- which way they are drawn facing: after the way they go, the head before it.
    let yaw = facing;
    turning = 0;
    if (near && !cut) {
      const was = st[o + B.yaw]!;
      const off = wrap(facing - was);
      yaw = was + off * (1 - exp(-dt / TURN_S));
      // Standing, they come round no faster than their feet step; going, they are never far behind their way.
      if (v < 0.12) yaw = was + max(-STAND_TURN * dt, min(STAND_TURN * dt, wrap(yaw - was)));
      else if (abs(wrap(facing - yaw)) > TURN_BEHIND) yaw = facing - Math.sign(off) * TURN_BEHIND;
      if (abs(wrap(facing - yaw)) < 0.002) yaw = facing;
      if (dt > 0) turning = wrap(yaw - was) / dt;
    }
    st[o + B.yaw] = yaw;
    const behind = wrap(facing - yaw);
    // ---- the stride.
    let S = st[o + B.stride]!;
    if (fresh && dt > 0) {
      S += (want - S) * (1 - exp(-dt / STRIDE_EASE_S));
      st[o + B.run] = st[o + B.run]! + ((running ? 1 : 0) - st[o + B.run]!) * (1 - exp(-dt / RUN_EASE_S));
    }
    const run = st[o + B.run]!;
    const right = o + BODY;
    const leftFoot = right + FOOT;
    const moving = v > 0.12;
    first = near && (cut || !st[o + B.near]!);
    st[o + B.near] = near ? 1 : 0;
    begin = false;
    if (!fresh || !near) st[o + B.go] = 1;
    // Standing, a foot not yet where it belongs is brought there: by the clock, a step at a time.
    const stray = near && !first && (astray(right) || astray(leftFoot));
    const shuffle = near && !moving && (S > 0.05 || stray || abs(behind) > 0.05);
    const most = (near ? RUN_STRIDES_PER_S : STRIDES_PER_S + (RUN_STRIDES_PER_S - STRIDES_PER_S) * run) * legs;
    if (fresh && dt > 0) {
      const both = !!st[right + F.down]! && !!st[leftFoot + F.down]!;
      if (near && !first && ((moving && !wasGoing) || (shuffle && !st[o + B.busy]! && S < 0.2)) && both) {
        // The first step: the foot on the side they turn to, or the one that has further to go, or their own.
        const far = abs(st[right + F.x]!) + abs(st[right + F.turn]!) * 0.2 - abs(st[leftFoot + F.x]!) - abs(st[leftFoot + F.turn]!) * 0.2;
        const withLeft = abs(behind) > 0.15 ? behind < 0 : abs(far) > 0.03 ? far < 0 : !!w.left;
        st[o + B.phase] = (0.625 + manner.dwell + (withLeft ? -0.5 : 0)) * TAU;
        if (moving) {
          begin = true;
          // A short step to begin with, and all that goes with a walk coming in over it.
          const had = S;
          S = max(S, want * 0.62);
          // (Setting off again before the last walk had died away, from as much of it as was left.)
          const left = (had / S) * soft(st[o + B.go]!);
          st[o + B.go] = left > 0.999 ? 1 : 0.5 - sin(Math.asin(1 - 2 * left) / 3);
        }
      }
      const stride = S * scale;
      let on = 0;
      if (moving && stride > 0.03) {
        on = min(moved / stride, most * dt);
        // A foot left further behind than the walk leaves one (they turned over it) is brought through sooner.
        if (near && !first) {
          const left = max(st[right + F.down] ? -st[right + F.x]! : 0, st[leftFoot + F.down] ? -st[leftFoot + F.x]! : 0) - 0.04;
          if (left > 0) on = min(on * (1 + min(2, (left / S) * 6)), 2.6 * legs * dt);
        }
      }
      else if (shuffle) on = min(2.1, SHUFFLES_PER_S + 0.25 * abs(turning)) * legs * dt;
      else if (stride > 0.05 && moved > 0) on = min(moved / stride, most * dt);
      cadence = on / dt;
      st[o + B.phase] = (st[o + B.phase]! + on * TAU) % TAU;
    } else cadence = most * 0.7;
    if (S < 0.004) S = 0;
    st[o + B.stride] = S;
    st[o + B.busy] = shuffle ? min(1, st[o + B.busy]! + dt / 0.1) : max(0, st[o + B.busy]! - dt / 0.2);
    const busy = st[o + B.busy]!;
    go = soft(st[o + B.go]!);
    st[o + B.go] = min(1, st[o + B.go]! + dt / 0.3);
    going = moving ? v : 0;
    steps = busy;
    stepped.yaw = yaw;
    // The head goes first, and no quicker than a head goes.
    const lead = near && !cut ? st[o + B.ahead]! + (max(-1.1, min(1.1, behind)) - st[o + B.ahead]!) * (1 - exp(-dt / LEAD_S)) : 0;
    st[o + B.ahead] = lead;
    stepped.ahead = lead;
    const live = S > 0 || busy > 0 || stray || moving;
    if (!live) {
      out.fill(0, at, at + GAIT_FLOATS);
      walkTurns.r = walkTurns.l = 0;
      st[o + B.sink] = 0;
      // Standing still, whatever is left of a step's last centimetre goes.
      if (near && (first || dt > 0)) for (const f of [right, leftFoot]) {
        if (first) st.fill(0, f, f + FOOT);
        st[f + F.down] = 1;
        this.settle(f, yaw, f === right ? 1 : -1);
      }
    } else walkInto(out, at, st[o + B.phase]!, S, run, manner, near && run < 0.5 ? feet : undefined);
    if (near && run >= 0.5) st[o + B.near] = 0;
    if (go < 1) {
      for (let i = G.amount; i < GAIT_FLOATS; i++) out[at + i]! *= go;
      walkTurns.r *= go;
      walkTurns.l *= go;
    }
    // ---- the trunk: into a corner, up a hill, forward to set off and back again as they pull up.
    if (near && !w.calm && fresh && dt > 0) {
      const bankTo = max(-0.09, min(0.09, -0.028 * v * turning * (run > 0.5 ? 0.6 : 1)));
      st[o + B.bank] = st[o + B.bank]! + (bankTo - st[o + B.bank]!) * (1 - exp(-dt / 0.15));
      const up = (st[right + F.pitch1]! + st[leftFoot + F.pitch1]!) / 2;
      st[o + B.slope] = slope + (up - slope) * (1 - exp(-dt / 0.6));
      const push = moving === wasGoing ? 0 : moving ? 0.55 : 0.75;
      // A push, and a spring that takes it back in half a second.
      const t = min(dt, 0.05);
      st[o + B.tipV] = st[o + B.tipV]! + push * min(1, (moving ? v : 1.2) / 1.2) - (st[o + B.tip]! * 70 + st[o + B.tipV]! * 11) * t;
      st[o + B.tip] = st[o + B.tip]! + st[o + B.tipV]! * t;
      out[at + G.roll]! += st[o + B.bank]!;
      out[at + G.lean]! += st[o + B.tip]! + max(-0.05, min(0.16, st[o + B.slope]! * 0.45));
      // The shoulders go half way before the hips.
      out[at + G.twist]! += lead * 0.3;
    }
    // A leg stretched to its last centimetre bends in a frame by half a right angle; a knee does not.
    if (near) for (const [hip, knee, foot, was] of KNEES) {
      const now = out[at + knee]!;
      const last = st[o + was]!;
      const most = KNEE_RATE * dt;
      const d = fresh && !first && dt > 0 ? max(last - most, min(last + most, now)) - now : 0;
      if (d) {
        out[at + knee] = now + d;
        out[at + hip]! -= d / 2;
        out[at + foot]! -= d / 2;
      }
      st[o + was] = now + d;
    }
    const amount = out[at + G.amount]!;
    out[at + G.amount] = max(amount, busy);
    stepped.walking = live;
    // ---- the feet, for the shader.
    if (!near) {
      st[o + B.turnR] = walkTurns.r;
      st[o + B.turnL] = walkTurns.l;
      stepped.right = stepped.left = stepped.places = 0;
      return live;
    }
    const bend = near && run < 0.5 ? 1 : 0;
    const t = manner.toe * (1 - 0.6 * run);
    stepped.right = one(t + bend * st[right + F.turn]!, FEET_TURN);
    stepped.left = one(-t + bend * st[leftFoot + F.turn]!, FEET_TURN);
    stepped.places = two(manner.wide + bend * st[right + F.l]!, -manner.wide + bend * st[leftFoot + F.l]!);
    return live;
  }

  private settle(f: number, yaw: number, s: number): void {
    const keep = exp(-dt / 0.25);
    st[f + F.x] = st[f + F.x]! * keep;
    st[f + F.l] = st[f + F.l]! * keep;
    st[f + F.turn] = st[f + F.turn]! * keep;
    const x = st[f + F.x]! * scale;
    const l = (s * (HIP_X + manner.wide) + st[f + F.l]!) * scale;
    st[f + F.e] = st[o + B.e]! + x * sin(yaw) + l * cos(yaw);
    st[f + F.n] = st[o + B.n]! + x * cos(yaw) - l * sin(yaw);
    st[f + F.yaw] = yaw + s * manner.toe + st[f + F.turn]!;
    st[f + F.h] = bodyH;
    st[f + F.up] = 0;
  }
}
