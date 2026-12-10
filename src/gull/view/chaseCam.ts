/**
 * Where the chase camera stands: behind the gull along the view, a little above it, and never where the gull cannot be
 * seen. Plain numbers in the game's frame (metres east `e`, north `n`, height `h` ODN), so that it can be tested
 * without a renderer. gullScene.ts turns the result into the camera.
 *
 * - **It keeps up.** The camera rides with the gull and only the boom (the offset from the gull to the camera) is
 *   smoothed: a turn of the view is followed a moment late, as before, but a sharp climb, a dive or a gust moves the
 *   camera with the gull, so the gull holds its place in the frame.
 * - **It never loses the gull.** The line from the gull to the camera is tested against the height grid and the
 *   mission's solids (a stand's canopy, a boat's wheelhouse). Something on the line, or beside the camera: the boom
 *   swings up over it if it can (`rise`), else round it (`round`), and comes in to just short of it if it must
 *   (`pull`). In at once for a wall or a roof (the camera must not be inside one), out gently.
 * - **It does not flinch.** Something thin that crosses the line (a pole, a banner, a chimney passed at speed) hides
 *   the gull for a frame or two and is gone: the camera lets it pass for a moment (`GRACE`). If it stays, the camera
 *   moves for it, quickly but not in one frame.
 * - **The Ready gate** has its own view of the gull and what the file is about (Mission.gateView): `gateCamera`.
 */

export interface P3 {
  e: number;
  n: number;
  h: number;
}

/** What the camera must keep clear of: the top of the scenery at (e, n), and whether a point is inside a solid. */
export interface CamProbe {
  top(e: number, n: number): number;
  solid?(e: number, n: number, h: number): boolean;
}

/** The Ready gate's first sight (Mission.gateView). */
export interface GateViewSpec {
  toward: { e: number; n: number };
  dist: number;
  up: number;
  pitchDeg: number;
  /** To the left of the line through the gull to `toward` (m, right below 0): the gull off centre, the subject clear. */
  side?: number;
  /** The lens (vertical field of view, deg): narrower brings a far subject closer. The settings' own if not given. */
  fov?: number;
}

/**
 * The boom while allies follow the gull (File 2's Bomber Wing): `dist` times the chase distance, and `up` metres higher
 * than the boom's own lift, so that the box of four behind the leader stays in the picture, level or banked
 * (tests/gull/wingframe.test.ts). gullScene.ts eases into it (`wideK`).
 */
export const WING_BOOM = { dist: 2.4, up: 0 };

/**
 * The boom while the gull stands, walks or swims (review 1210, S-10): in to about a gull's height and 2 m back, so that
 * she is about a fifth of the picture high and the town is seen from where she is. `dist` is at the wheel's own
 * setting (CHASE_DIST): the wheel scales it as it does the flying boom. `up` replaces the flying boom's lift.
 */
export const GROUND_BOOM = { dist: 2, up: 0.22, least: 1.3 };
/** The chase camera's distance at the wheel's own setting (m): gullScene.ts `chaseDist` starts here. */
export const CHASE_DIST = 4.2;
/** On the ground with the Wing about her: further back and a little higher than alone, so that they are in view. */
export const GROUND_WING = { dist: 4, up: 0.6 };
/** How fast the boom comes in once she is down, and goes out again on take-off (1/s; a cut under reduced motion). */
export const GROUND_IN = 2.5;
export const GROUND_OUT = 4;

/**
 * The chase boom's length and lift for the wheel's distance `chaseDist`, how far the gull is "down" (`ground`, 0 in
 * the air to 1 standing or swimming, eased by the scene), scouting, and how far out for the Wing (`wide`, 0 to 1).
 * In the air it is the boom it always was: `chaseDist` back and 0.45 + a tenth of that up.
 */
export function chaseBoom(chaseDist: number, ground: number, scout: boolean, wide: number): { dist: number; up: number } {
  if (scout) return { dist: 1.6, up: 0.45 + 0.16 };
  const w = Math.min(1, Math.max(0, wide));
  const air = chaseDist * (1 + (WING_BOOM.dist - 1) * w);
  const k = Math.min(1, Math.max(0, ground));
  // Down with the Wing about her, it comes in less (GROUND_WING), so that they are in the picture too.
  const scale = chaseDist / CHASE_DIST;
  const low = Math.max(GROUND_BOOM.least, (GROUND_BOOM.dist + (GROUND_WING.dist - GROUND_BOOM.dist) * w) * scale);
  const lowUp = GROUND_BOOM.up + (GROUND_WING.up - GROUND_BOOM.up) * w;
  const dist = air + (low - air) * k;
  return { dist, up: (0.45 + air * 0.1 + WING_BOOM.up * w) * (1 - k) + lowUp * k };
}

/**
 * Where the chase camera aims, from the rig's `aimAhead` and how far she is down: `ahead` of the target along the
 * look (m) and `drop` below it (m). On the ground it aims nearer her and lower, at her feet's height, so that she sits
 * a little below the middle of the picture and not at its foot, where the radio is. Where the boom has swung up over
 * something (`rise`, rad) the camera already looks down on her, and it aims no lower.
 */
export function groundAim(aimAhead: number, ground: number, rise = 0): { ahead: number; drop: number } {
  const k = Math.min(1, Math.max(0, ground));
  return { ahead: aimAhead * (1 - 0.6 * k), drop: 0.4 * k * Math.max(0, 1 - rise / 0.3) };
}

/** Above the scenery's top, the line from gull to camera is clear (m). */
const MARGIN = 0.15;
/** Room the camera itself needs beside it (m): nearer than this a wall or a chimney fills the frame. */
const ROOM = 0.45;
/** The gull's own body and what it stands on, at the near end of the line (m). */
const SKIP = 0.4;
/** Never nearer the gull than this (m). */
const MIN_DIST = 1.1;
/**
 * The ways the boom may swing to clear something, in order of preference: [round (rad, clockwise from above), up (rad,
 * added to its own)]. Up over it first; then round to one side or the other; last, in front of the gull.
 */
const SWINGS: readonly (readonly [number, number])[] = [
  [0, 0.3],
  [0, 0.6],
  [0, 0.9],
  [0, 1.2],
  [0.5, 0.4],
  [-0.5, 0.4],
  [1, 0.5],
  [-1, 0.5],
  [1.6, 0.5],
  [-1.6, 0.5],
  [2.3, 0.5],
  [-2.3, 0.5],
  [Math.PI, 0.6],
];
/** The highest the boom may stand (rad above level). */
const MAX_ELEV = 1.35;
/**
 * In flight, where the swings above still bring the camera in close (a narrow street at 5 to 7 m, between eaves: review
 * 3, T-4, the gull's wing across half the picture), the boom rises steeply and draws back instead, up above the eaves:
 * [up (rad, added to its own), length (times the boom's)], the shortest and lowest first.
 */
const LIFTS: readonly (readonly [number, number])[] = [
  [0.7, 1.3],
  [0.9, 1.3],
  [0.7, 1.7],
  [0.9, 1.7],
  [1.1, 1.7],
  [0.9, 2.2],
  [1.1, 2.2],
  [1.3, 2.2],
  [1.3, 2.8],
];
/** A lift is tried when the camera would otherwise stand nearer than this share of its boom… */
const LIFT_BELOW = 0.75;
/** …and, once taken, is kept this long while it stays clear (s), so that the camera does not bob over each gap. */
const LIFT_HOLD = 0.8;
/** Thinner than this along the camera's line (m), with clear air beyond: a pole, a chimney, a banner, not a wall. */
const THIN = 1.5;
/** How long something thin may cross the line before the camera moves for it (s). */
const GRACE = 0.25;

const add = (a: P3, b: P3, k = 1): P3 => ({ e: a.e + b.e * k, n: a.n + b.n * k, h: a.h + b.h * k });
const len = (a: P3) => Math.hypot(a.e, a.n, a.h);

/** The camera and the way it looks at the Ready gate, for a gull at `gull` (its body). */
export function gateCamera(gull: P3, v: GateViewSpec): { eye: P3; dir: P3; yaw: number; pitch: number } {
  const target = { e: gull.e, n: gull.n, h: gull.h + 0.3 };
  const yaw = Math.atan2(v.toward.e - gull.e, v.toward.n - gull.n);
  const pitch = (v.pitchDeg * Math.PI) / 180;
  const fe = Math.sin(yaw);
  const fn = Math.cos(yaw);
  const side = v.side ?? 0;
  // Behind the gull on the line to `toward`, `up` above it, and `side` to the left so that the gull stands right of
  // centre (side > 0): the camera's line then passes to the left of the gull.
  const eye = { e: target.e - fe * v.dist - fn * side, n: target.n - fn * v.dist + fe * side, h: target.h + v.up };
  const dir = { e: fe * Math.cos(pitch), n: fn * Math.cos(pitch), h: -Math.sin(pitch) };
  return { eye, dir, yaw, pitch };
}

/** Is a point where the camera cannot be, or cannot see through? */
function blocked(p: P3, probe: CamProbe): boolean {
  if (p.h < probe.top(p.e, p.n) + MARGIN) return true;
  const s = probe.solid;
  // A solid may be thin (a canopy's roof): keep the same margin above and below it.
  return !!s && (s(p.e, p.n, p.h) || s(p.e, p.n, p.h + MARGIN) || s(p.e, p.n, p.h - MARGIN));
}

/** Room for the camera at a point: nothing within ROOM of it, across or below. */
function roomy(p: P3, probe: CamProbe): boolean {
  if (blocked(p, probe)) return false;
  for (const [de, dn] of [
    [ROOM, 0],
    [-ROOM, 0],
    [0, ROOM],
    [0, -ROOM],
  ] as const) {
    const q = { e: p.e + de, n: p.n + dn, h: p.h };
    if (q.h < probe.top(q.e, q.n) + 0.05 || probe.solid?.(q.e, q.n, q.h)) return false;
  }
  return true;
}

/**
 * How far along the line from `from` towards `from + off` the camera can stand, as a fraction of the line (0 to 1):
 * the line is clear of the scenery and solids up to there, and there is room for the camera. With `thin` (m), a
 * stretch of the line no longer than that with clear air after it is passed over: the gull is hidden behind it, but
 * the camera is not in it.
 */
export function clearFraction(from: P3, off: P3, probe: CamProbe, thin = 0): number {
  const L = len(off);
  if (L < 1e-6) return 1;
  // Fine enough not to step across the corner of one of the grid's half-metre cells.
  const step = 0.1;
  let reach = L;
  for (let s = SKIP; s <= L + 1e-9; s += step) {
    if (!blocked(add(from, off, s / L), probe)) continue;
    let end = s;
    while (thin > 0 && end <= L + 1e-9 && end - s <= thin && blocked(add(from, off, end / L), probe)) end += step;
    if (thin > 0 && end <= L + 1e-9 && end - s <= thin) {
      s = end;
      continue;
    }
    reach = Math.max(0, s - step);
    break;
  }
  // Back off until the camera has room beside it.
  while (reach > SKIP && !roomy(add(from, off, reach / L), probe)) reach -= 0.15;
  return Math.max(0, reach) / L;
}

/** The boom `off` turned round by `a` (rad, clockwise seen from above). */
export function swingRound(off: P3, a: number): P3 {
  if (a === 0) return off;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { e: off.e * c + off.n * s, n: -off.e * s + off.n * c, h: off.h };
}

/** The boom `off` swung up by `a` (rad) about the level line across it, at most to MAX_ELEV. */
export function swingUp(off: P3, a: number): P3 {
  if (a === 0) return off;
  const L = len(off);
  const hor = Math.hypot(off.e, off.n);
  if (L < 1e-6 || hor < 1e-6) return off;
  const el = Math.min(MAX_ELEV, Math.atan2(off.h, hor) + a);
  const k = (L * Math.cos(el)) / hor;
  return { e: off.e * k, n: off.n * k, h: L * Math.sin(el) };
}

export interface ChaseInput {
  /** The point the camera follows (a little above the gull's body). */
  target: P3;
  /** Where the player looks (unit vector). */
  look: P3;
  /** How far behind (m) and how far above (m) the camera stands. */
  dist: number;
  up: number;
  dt: number;
  /** Jump to the new place at once (a change of camera, a room, the first frame, reduced motion after a cut). */
  snap?: boolean;
  /** Keep clear of the scenery and solids (none inside a room, whose walls the scene keeps the camera within). */
  probe?: CamProbe;
  /**
   * In flight: where nothing else keeps the camera out from the gull, it may rise and draw back above the eaves (LIFTS)
   * rather than come in to it. Not on the ground, where the camera is meant to be close.
   */
  lift?: boolean;
}

/** The chase camera's state from frame to frame. */
export class ChaseRig {
  /** The boom: from the target to where the camera would stand with nothing in the way (smoothed). */
  off: P3 = { e: 0, n: 0, h: 0 };
  /** How far the boom has swung up to clear something (rad), and how much of it is out (0 to 1). */
  rise = 0;
  /** How far round it has swung (rad, clockwise from above). */
  round = 0;
  pull = 1;
  /** How long something thin has been across the line (s): under GRACE it is let pass. */
  passing = 0;
  /** How much longer than its own the boom is drawn out (1: not), for a lift over the eaves (LIFTS). */
  stretch = 1;
  /** The lift taken, and for how much longer it is kept while clear (s). */
  private lifted: { up: number; stretch: number; hold: number } | undefined;
  private started = false;

  update(i: ChaseInput): { eye: P3; aimAhead: number } {
    const ideal = { e: -i.look.e * i.dist, n: -i.look.n * i.dist, h: -i.look.h * i.dist + i.up };
    const far = Math.hypot(ideal.e - this.off.e, ideal.n - this.off.n, ideal.h - this.off.h) > 25;
    const snap = !!i.snap || !this.started || far;
    this.started = true;
    if (snap) this.off = ideal;
    else this.off = add(this.off, { e: ideal.e - this.off.e, n: ideal.n - this.off.n, h: ideal.h - this.off.h }, 1 - Math.exp(-14 * i.dt));
    const probe = i.probe;
    if (!probe) {
      this.rise = 0;
      this.round = 0;
      this.pull = 1;
      this.passing = 0;
      this.stretch = 1;
      this.lifted = undefined;
      return { eye: add(i.target, this.off), aimAhead: 8 };
    }
    // Something thin across the line, and room for the camera beyond it: let it pass for a moment before moving for
    // it (a pole or a banner crosses in a frame or two; to come in for it and out again is a flinch). Not at a cut:
    // what is in the way then was there already.
    const strict = clearFraction(i.target, this.off, probe);
    const loose = strict < 0.999 ? clearFraction(i.target, this.off, probe, THIN) : strict;
    if (snap) this.passing = GRACE;
    else this.passing = loose > strict + 0.05 ? this.passing + i.dt : 0;
    const pass = this.passing > 0 && this.passing < GRACE ? THIN : 0;
    // Swing only when coming in would put the camera close: a little way in front of a wall is the better picture.
    const base = pass ? loose : strict;
    let want = { round: 0, up: 0, stretch: 1 };
    let best = base;
    if (base * i.dist < Math.max(MIN_DIST + 0.6, 0.7 * i.dist)) {
      for (const [round, up] of SWINGS) {
        const f = clearFraction(i.target, swingUp(swingRound(this.off, round), up), probe, pass);
        if (f > best + 0.05) {
          best = f;
          want = { round, up, stretch: 1 };
        }
        if (f > 0.97) break;
      }
    }
    // In flight, still drawn in close: rise steeply and draw back over the eaves instead (LIFTS), if the way up is
    // clear. A lift taken is kept a moment while it stays clear, and dropped as soon as the boom's own line is clear.
    const lifted = this.lifted;
    if (lifted) lifted.hold -= i.dt;
    const scale = (o: P3, s: number): P3 => ({ e: o.e * s, n: o.n * s, h: o.h * s });
    const liftClear = (up: number, s: number) => clearFraction(i.target, scale(swingUp(this.off, up), s), probe, pass) > 0.97;
    if (!i.lift || base > 0.97) this.lifted = undefined;
    else if (lifted && lifted.hold > 0 && liftClear(lifted.up, lifted.stretch)) want = { round: 0, up: lifted.up, stretch: lifted.stretch };
    else if (best < LIFT_BELOW) {
      this.lifted = undefined;
      for (const [up, s] of LIFTS) {
        if (!liftClear(up, s)) continue;
        want = { round: 0, up, stretch: s };
        this.lifted = { up, stretch: s, hold: LIFT_HOLD };
        break;
      }
    } else this.lifted = undefined;
    const k = snap ? 1 : 1 - Math.exp(-6 * i.dt);
    this.rise += (want.up - this.rise) * k;
    this.round += (want.round - this.round) * k;
    this.stretch += (want.stretch - this.stretch) * k;
    const boom = scale(swingUp(swingRound(this.off, this.round), this.rise), this.stretch);
    const L = len(boom);
    // Out to where it is clear: nearer than MIN_DIST only when no swing found more room.
    const least = SKIP / Math.max(L, 1e-6);
    // Where a wall or a roof stops it (the camera must not be inside one), and where anything at all does.
    const hard = Math.min(1, Math.max(clearFraction(i.target, boom, probe, THIN), least));
    const fit = pass ? hard : Math.min(1, Math.max(clearFraction(i.target, boom, probe), least));
    // In at once for a wall; for something thin that has stayed, quickly but not in a frame; out gently.
    if (snap) this.pull = fit;
    else {
      if (hard < this.pull) this.pull = hard;
      this.pull += (fit - this.pull) * (1 - Math.exp(-(fit < this.pull ? 8 : 3) * i.dt));
    }
    const eye = add(i.target, boom, this.pull);
    // Looking down from high over the gull, or from beside it, aim nearer it, or it falls out of the frame.
    return { eye, aimAhead: 8 * Math.max(0, Math.cos(this.round)) * Math.max(0.15, 1 - this.rise / 1.2) };
  }
}
