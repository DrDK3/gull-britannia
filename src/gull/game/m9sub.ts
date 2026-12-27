/**
 * File 9's submarine as the game needs her (docs/story/missions/m9.md, docs/1967/periscope.md): a point under the water
 * that steers and has way, and the one thing of her that shows, her search periscope.
 *
 * She goes where her pilot goes. While she can see the gull on the wing (SUB.sees) she steers for it; with the gull
 * standing on her she holds the course she had, at half speed (it is on the lens); told to stop, she stops. Led from well
 * ahead she hurries, and led from close to she does not: the pilot's distance is her throttle. She will not
 * go into less than SUB.shoal of water: she stops and says so, and turns to her pilot until the water ahead is deep.
 *
 * The rule of the whole file is `showing`: a periscope under way leaves a feather and can be told from a post; one that is
 * stopped, or has a gull standing on it, cannot.
 *
 * DOM-free and deterministic: no randomness.
 */
import { Track } from './m6route';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const DEG = Math.PI / 180;

export const SUB = {
  /** Following (m/s; fourteen knots, the best her type was ever given, with the stream), with the gull on her, on patrol, deep. */
  follow: 7,
  /**
   * (firstweek) Her pilot well ahead of her and near her bow, she hurries: up to this (m/s, over the ground, the stream
   * under her; a game's figure), from the first of these distances to the second (m), within this of her bow (rad).
   */
  hurry: 10,
  hurries: [55, 90],
  hurryOff: 35 * DEG,
  /**
   * (firstweek) She does not run her pilot down: from this near to this far ahead of her (m) she has from this way on (m/s) to
   * `follow`. Passed all the same, with the pilot behind her and within `abaft` (m), she keeps to the deep water's way at `wait`
   * and lets it come up. She once turned after it, and went round and round a gull that was only slower than she was.
   */
  close: [10, 40],
  wait: 2.6,
  abaft: 75,
  ride: 5,
  /** Coming round to a pilot well off her bow, or off a shoal (m/s): a tighter turn. */
  round: 3.8,
  patrol: 3.6,
  deep: 2,
  /** Easing round to the deep water's way with the gull on her (rad/s). */
  ease: 5 * DEG,
  /** Getting way on and taking it off (m/s²). */
  gather: 1.5,
  lose: 4,
  /** Her turn (rad/s): with way on, and on the spot, her motors one ahead and one astern. */
  turn: 14 * DEG,
  pivot: 9 * DEG,
  /** She sees her pilot this far off (m), and stops this long after losing sight of it (s). */
  sees: 240,
  patience: 4,
  /**
   * Her pilot steers her from within this of her bow (rad) and beyond this (m). One further round is on its way back to
   * her, or has turned: after this long (s) she turns after it.
   */
  ahead: 100 * DEG,
  over: 14,
  astern: 5,
  /** Off a shoal, she keeps the heading that cleared it this long (s). */
  edge: 3,
  /** She will not go into less water than this (m), looked for this far ahead (m). */
  shoal: 6.5,
  look: [22, 42],
  /** Slower than this (m/s) she leaves no feather. */
  feather: 1.2,
  /** Her periscope over the water (m), half its width where a gull stands, and how fast it goes up and down (m/s). */
  scope: 1.45,
  half: 0.24,
  hoist: 1.1,
  /** Down this far she is deep (m below her scope's height up). */
  dip: 2.6,
} as const;

/**
 * Her way in: down the west side of the Range, between the castles, and across the lower harbour to where she lies off
 * the lighter. Deep water all the way (tests/gull/m9.test.ts reads the bed under it); out is the same, backwards.
 */
export const M9_TRACK = new Track([
  [820, -1660],
  [796, -1560],
  [762, -1430],
  [738, -1280],
  [655, -1130],
  [642, -960],
  [660, -820],
  [668, -705],
  [620, -610],
  [540, -545],
  [430, -470],
  [330, -425],
  [240, -400],
  [170, -385],
]);
/** Where along it she lies off the lighter, is between the castles, and (going out) is clear and dives (m). */
export const S_LIE = M9_TRACK.length;
export const S_CASTLES = M9_TRACK.locate(640, -650).s;
export const S_DIVE = M9_TRACK.locate(738, -1280).s;

export type SubOrder = 'patrol' | 'wait' | 'follow' | 'lie' | 'aim';

export interface SubInput {
  /** The gull, if it is on the wing where she could see it. */
  pilot?: { e: number; n: number };
  /** The gull is standing on her. */
  ridden: boolean;
  /** With the gull on her: no light is near, and she waits to be led on (she will not find her own way in). */
  idle?: boolean;
  /** The way of the deep water from where she is (rad): she eases round to it with the gull on her, and comes off a shoal to that side. */
  way?: number;
  /** Metres of water at a place. */
  depth: (e: number, n: number) => number;
}

export class Tardy {
  e: number;
  n: number;
  /** Compass heading (rad). */
  yaw: number;
  /** Way on (m/s). */
  v = 0;
  order: SubOrder = 'patrol';
  /** Stopped by a call. */
  held = false;
  /** Seconds more she stays deep; and how far her scope is down (m). */
  deepFor = 0;
  down = 0;
  /** She has been told to lower it (the answer to a call; the end). */
  lower = false;
  /** Shoal water ahead: she has stopped for it. */
  shoal = false;
  /** Seconds since she last saw her pilot. */
  unseen = 0;
  /** Where she turns her bow to as she lies. */
  swing: { e: number; n: number } | undefined;
  private mark: { e: number; n: number } | undefined;
  /** Coming off a shoal: seconds more, and the clear heading she turns to. */
  private edging = 0;
  private clear = 0;
  /** How long her pilot has been behind her (s). */
  private astern = 0;

  constructor(e: number, n: number, yaw: number) {
    this.e = e;
    this.n = n;
    this.yaw = yaw;
  }

  get deep(): boolean {
    return this.down > SUB.dip * 0.6;
  }

  /** There is something to see: her scope is up, and she has enough way on to make a feather. */
  get feather(): boolean {
    return !this.deep && this.v > SUB.feather;
  }

  /** Lost sight of her pilot: stopped, waiting. */
  get lost(): boolean {
    return this.order === 'follow' && !this.held && this.unseen > SUB.patience;
  }

  /** How far off her bow a place is (rad). */
  offBow(e: number, n: number): number {
    return wrap(Math.atan2(e - this.e, n - this.n) - this.yaw);
  }

  /** Go deep for a while (a light has had her). */
  dive(seconds: number): void {
    this.deepFor = seconds;
    this.held = false;
  }

  /** The heading nearest to `way` with clear water along it; failing one, the deepest there is. */
  private clearWater(way: number, least: (yaw: number) => number): number {
    let best = way;
    let most = -Infinity;
    for (let k = 0; k <= 24; k++) {
      const yaw = wrap(way + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 15 * DEG);
      const d = least(yaw);
      if (d >= SUB.shoal + 0.5) return yaw;
      if (d > most) [most, best] = [d, yaw];
    }
    return best;
  }

  /** (firstweek) Led, her way on by how far ahead her pilot is (m) and how fine on her bow (rad): his distance is her throttle. */
  private pace(d: number, off: number): number {
    const u = (a: number, b: number) => Math.max(0, Math.min(1, (d - a) / (b - a)));
    if (d < SUB.close[1]) return SUB.wait + (SUB.follow - SUB.wait) * u(SUB.close[0], SUB.close[1]);
    return SUB.follow + (Math.abs(off) < SUB.hurryOff && d < SUB.sees ? (SUB.hurry - SUB.follow) * u(SUB.hurries[0], SUB.hurries[1]) : 0);
  }

  step(dt: number, i: SubInput): void {
    const wantDown = this.lower || this.deepFor > 0 ? SUB.dip : 0;
    this.down += Math.max(-SUB.hoist * dt, Math.min(SUB.hoist * dt, wantDown - this.down));
    this.deepFor = Math.max(0, this.deepFor - dt);

    let want = 0;
    let turning = false;
    let fresh = false;
    if (this.order === 'patrol') {
      // Round and round, slowly, as she has since 1962.
      want = SUB.patrol;
      this.yaw = wrap(this.yaw + 0.057 * dt);
    } else if (this.order === 'follow' || this.order === 'aim') {
      const p = i.pilot;
      const d = p ? Math.hypot(p.e - this.e, p.n - this.n) : Infinity;
      const off = p ? this.offBow(p.e, p.n) : 0;
      if (i.ridden || (p && d < SUB.sees)) this.unseen = 0;
      else this.unseen += dt;
      const passed = this.order === 'follow' && !!p && !i.ridden && d < SUB.abaft && Math.abs(off) > SUB.ahead;
      if (passed) {
        this.mark = undefined;
        this.astern = 0;
        if (i.way !== undefined && !this.deep) this.yaw = wrap(this.yaw + Math.max(-SUB.pivot * dt, Math.min(SUB.pivot * dt, wrap(i.way - this.yaw))));
      } else if (p && !i.ridden && d < SUB.sees && d > SUB.over) {
        this.astern = Math.abs(off) < SUB.ahead ? 0 : this.astern + dt;
        fresh = this.astern === 0 || this.astern > SUB.astern;
        if (fresh) this.mark = { e: p.e, n: p.n };
      } else if (i.ridden) this.astern = 0;
      if (i.ridden) this.mark = undefined;
      // A place she has passed is no mark: she steadies (by a stale one she went round and round it, inside her own turn).
      if (this.mark && !fresh && Math.abs(this.offBow(this.mark.e, this.mark.n)) > SUB.ahead * 0.8) this.mark = undefined;
      turning = !!this.mark && !this.deep;
      if (this.order === 'follow') want = this.deepFor > 0 ? SUB.deep : this.held || this.unseen > SUB.patience ? 0 : i.ridden ? (i.idle ? 0 : SUB.ride) : passed ? SUB.wait : this.pace(p ? d : Infinity, off);
    }
    // A pilot well off her bow: half speed, and a tighter turn.
    if (want > SUB.round && this.mark && Math.abs(this.offBow(this.mark.e, this.mark.n)) > SUB.ahead * 0.5) want = SUB.round;
    // Her pilot aboard, she has only the chart to steer by: round, gently, to the way the deep water runs.
    if (this.order === 'follow' && i.ridden && i.way !== undefined && !this.deep) this.yaw = wrap(this.yaw + Math.max(-SUB.ease * dt, Math.min(SUB.ease * dt, wrap(i.way - this.yaw))));
    // Lying, she may be told which way to point: she turns on the spot, her motors one ahead and one astern.
    if (this.order === 'lie' && this.swing) this.yaw = wrap(this.yaw + Math.max(-SUB.pivot * dt, Math.min(SUB.pivot * dt, this.offBow(this.swing.e, this.swing.n))));
    // (Off a shoal she keeps the heading that took her clear of it for a moment, or she would turn straight back on to it.)
    this.edging = Math.max(0, this.edging - dt);
    if (turning && this.mark && this.edging <= 0) {
      const rate = (this.order === 'aim' ? SUB.pivot : SUB.pivot + (SUB.turn - SUB.pivot) * Math.min(1, this.v / 3)) * dt;
      this.yaw = wrap(this.yaw + Math.max(-rate, Math.min(rate, this.offBow(this.mark.e, this.mark.n))));
    }
    // The bottom ahead of her: shoal close to and she stops, and turns on the spot; shelving further on and she eases
    // off. Either way she comes round to clear water by the chart (`clear`), and keeps to it for a moment, or she would
    // turn straight back: by the deeper side alone she swung to and fro off a beach until the flood was done.
    this.shoal = false;
    if (want > 0) {
      const [near, far] = SUB.look;
      const at = (a: number, yaw: number) => i.depth(this.e + Math.sin(yaw) * a, this.n + Math.cos(yaw) * a);
      const close = at(near, this.yaw) < SUB.shoal;
      if (close || (this.edging <= 0 && at(far, this.yaw) < SUB.shoal && !this.deep)) {
        if (this.edging <= 0 || close) this.clear = this.clearWater(i.way ?? this.yaw, (yaw) => Math.min(at(near * 0.5, yaw), at(near, yaw), at(far, yaw)));
        this.edging = SUB.edge;
      }
      if (close) {
        this.shoal = true;
        want = 0;
      } else if (this.edging > 0) want = Math.min(want, SUB.round);
      if (this.edging > 0) {
        // Told, over and over, to go where the water is not: that is a shoal too, though she never comes near it.
        if (this.mark && Math.abs(wrap(this.clear - this.yaw - this.offBow(this.mark.e, this.mark.n))) > 50 * DEG) this.shoal = true;
        const r = (close ? SUB.pivot : SUB.turn) * dt;
        this.yaw = wrap(this.yaw + Math.max(-r, Math.min(r, wrap(this.clear - this.yaw))));
      }
    }
    this.v += Math.max(-SUB.lose * dt, Math.min(SUB.gather * dt, want - this.v));
    this.e += Math.sin(this.yaw) * this.v * dt;
    this.n += Math.cos(this.yaw) * this.v * dt;
  }
}
