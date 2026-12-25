/**
 * PS Duke of Devonshire: her figures, her solids, and her round of the harbour (the owner, 14 December 2026: "the
 * paddle steamer by the Higher Ferry doesn't seem to move").
 *
 * **The history, and the game's choice (reports/backlog.md D66).** By the research (research_notes, "Dartmouth and
 * the Dart in 1967", verification_river_railway.md) she lay on the Kingswear side just below the Higher Ferry as a
 * sailing school's ship from February 1965 until she was towed away in October 1968, and no paddle steamer on the
 * Dart was in steam that summer. In the game's 1967 the garrison has her boiler lit for "cultural
 * excursions": she backs out past the ferry, turns, steams down the fairway to turn again off the town, and comes back
 * to her buoy. File 5 (dawn, before her day begins) and the night files leave her lying where the scenery has her.
 *
 * **One ship.** The figures here are the ones File 5 and free flight built her from (they were in m5.ts, which still
 * exports them): the drawing (src/gull/view/m5props.ts buildSteamer), a file's prop and this mover are all made from
 * them. As a mover she is solid where she is drawn and carries what stands on her (src/gull/game/movers.ts).
 *
 * **The round is a plan** (STEAMER_ROUND): straight pieces joined by arcs of her turning circle, checked against the
 * real harbour by tests/gull/steamer.test.ts: every moored boat on both tides and right round her buoy, every vessel
 * lying still, the bank and the shoals, and the Higher Ferry's line. She keeps off the river boats' line except where
 * she crosses it, and gives way: she will not start across while a boat on the timetable would meet her there
 * (SteamerRun.clearAhead). She is the 'steamer' driver; a file runs her by STEAMER_POLICY.
 */
import { Mover, type MoverContext, type MoverDriver } from './movers';
import { Rng } from './rng';
import type { Shape } from './scenery';

// ------------------------------------------------------------------ her figures (File 5's, free flight's, the view's)

/**
 * Her paddle boxes and funnel, in her own frame (across, up from the water, along her): the hub's height and the
 * box's radius; the funnel's foot (m forward of her middle), its radius, its foot and top, and how far aft its top is
 * raked (m). The drawing (view/m5props.ts) and her solids are made from these.
 */
export const STEAMER_PADDLE = { hub: 0.5, r: 3.7 } as const;
export const STEAMER_FUNNEL = { base: 1.8, r: 0.8, y0: 1.6, y1: 11.0, rake: 1.1 } as const;
/** Her mast, forward: m forward of her middle, its radius at the deck, its foot and truck over the water. */
export const STEAMER_MAST = { at: 14, r: 0.12, y0: 1.6, y1: 13.5 } as const;
/** Her length and her beam over the paddle boxes (m). */
export const STEAMER_SIZE = { length: 52, beam: 14.4, hull: 7.2 } as const;
/** The survey's station and File 5's perch: on her saloon roof, this far aft of her middle and to port, this high. */
export const STEAMER_ROOF = { aft: 9, port: 1.5, up: 3.9 } as const;

/**
 * (the lead, O-93) Her hull's half beam at the deck (m) at stations m forward of her middle, as she is drawn
 * (src/render/afloat/paddlers1967.ts) and as the bake measured her lying: 3.6 m amidships, fined to the stem and to
 * the counter. Her solid hull was one box 7.2 m wide from end to end, and a gull stood on air 1.7 m off either bow.
 */
export const STEAMER_HULL: readonly (readonly [number, number])[] = [
  [-26, 1.5], [-25, 2.2], [-24, 2.6], [-23, 2.9], [-22, 3.1], [-20, 3.4], [-19, 3.6],
  [14, 3.6], [16, 3.35], [18, 3.1], [20, 2.75], [22, 2.35], [24, 1.75], [25, 1.3], [26, 0.9],
];
/** Her hull's half beam at the deck, `a` m forward of her middle (STEAMER_HULL, straight between its stations). */
export function steamerHalfBeam(a: number): number {
  const H = STEAMER_HULL;
  if (a <= H[0]![0]) return H[0]![1];
  for (let i = 1; i < H.length; i++) {
    const [a1, b1] = H[i]!;
    if (a > a1) continue;
    const [a0, b0] = H[i - 1]!;
    return b0 + ((b1 - b0) * (a - a0)) / (a1 - a0);
  }
  return H[H.length - 1]![1];
}

/** Where she lies: on the Kingswear side just below the Higher Ferry, her bow up the river. */
export const STEAMER_BERTH = { e: 22, n: 1236, yaw: (18 * Math.PI) / 180 } as const;
/** As the scenery's lists and a file's `hiddenVessels` know the ship lying still. */
export const STEAMER_LYING = 'PS Duke of Devonshire';

/**
 * Her solids, from her middle and heading: the hull (her parallel middle as one box, her ends in slices of a metre
 * to the drawn beam: steamerHalfBeam), the paddle boxes and sponsons (two steps under the arc), the
 * saloon aft (its roof the station and File 5's perch, 3.9 m over the water), the funnel (two lengths up its rake) and
 * the mast forward.
 * `box(along, across, half across, half along, foot, top, tag)` and `cyl(along, across, r, foot, top, tag)` are the
 * caller's, heights over the water.
 */
export function steamerSolids<T>(box: (a: number, c: number, hx: number, hy: number, h0: number, h1: number, tag: string) => T, cyl: (a: number, c: number, r: number, h0: number, h1: number, tag: string) => T): T[] {
  const P = STEAMER_PADDLE;
  const F = STEAMER_FUNNEL;
  const top = P.hub + P.r;
  const step = top - 1.6;
  const chord = Math.sqrt(P.r * P.r - (step - P.hub) * (step - P.hub));
  const mid = (F.y0 + F.y1) / 2;
  const H = STEAMER_HULL;
  const full = H.filter(([, b]) => b >= 3.6).map(([a]) => a);
  const [a0, a1] = [Math.min(...full), Math.max(...full)];
  const ends: T[] = [];
  for (let a = H[0]![0]; a < H[H.length - 1]![0]; a++) if (a < a0 || a >= a1) ends.push(box(a + 0.5, 0, steamerHalfBeam(a + 0.5), 0.5, -1.5, 1.6, 'hull'));
  return [
    box((a0 + a1) / 2, 0, 3.6, (a1 - a0) / 2, -1.5, 1.6, 'hull'),
    ...ends,
    box(0, 0, 7.2, P.r, 0.2, step, 'paddles'),
    box(0, 0, 7.2, chord, step, top, 'paddles'),
    box(-9, 0, 2.6, 5, 1.6, 3.9, 'saloon'),
    cyl(F.base - F.rake * 0.25, 0, F.r + 0.1, F.y0, mid, 'funnel'),
    cyl(F.base - F.rake * 0.75, 0, F.r + 0.1, mid, F.y1, 'funnel'),
    // The mast is as solid as a lamp post ashore (it was drawing only, and a gull flew through it).
    cyl(STEAMER_MAST.at, 0, STEAMER_MAST.r, STEAMER_MAST.y0, STEAMER_MAST.y1, 'mast'),
  ];
}

/** The same solids as a mover's shape (scenery.ts: x to starboard, z aft, y up from her waterline). */
export function steamerShape(): Shape {
  const shape: Shape = { boxes: [], posts: [] };
  steamerSolids(
    (a, c, hx, hy, h0, h1) => shape.boxes.push({ x0: c - hx, x1: c + hx, z0: -a - hy, z1: -a + hy, y0: h0, y1: h1 }),
    (a, c, r, h0, h1) => shape.posts.push({ x: c, z: -a, y0: h0, y1: h1, r }),
  );
  return shape;
}

// ------------------------------------------------------------------ the round

/** A point of a path: where, which way the path goes there (compass, rad), how far along (m), and how sharp the turn (1/m). */
export interface PathPoint {
  e: number;
  n: number;
  dir: number;
  s: number;
  k: number;
}

const TAU = Math.PI * 2;
const wrap = (a: number) => {
  let x = (a + Math.PI) % TAU;
  if (x < 0) x += TAU;
  return x - Math.PI;
};

/**
 * A path through `pts` with each corner rounded to an arc of the radius given for it (`radii[i]` for `pts[i]`; the
 * ends have none), sampled every `step` m. An arc starts and ends where it is tangent to the two straight pieces; two
 * corners whose arcs would overlap are an error in the plan, and throw.
 */
export function roundedPath(pts: readonly (readonly [number, number])[], radii: readonly number[], step = 1): PathPoint[] {
  interface Piece { line?: { a: [number, number]; b: [number, number] }; arc?: { c: [number, number]; r: number; a0: number; sweep: number } }
  const pieces: Piece[] = [];
  let from: [number, number] = [pts[0]![0], pts[0]![1]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]!;
    const a = pts[i - 1]!;
    const b = pts[i + 1]!;
    const d0 = Math.atan2(p[0] - a[0], p[1] - a[1]);
    const d1 = Math.atan2(b[0] - p[0], b[1] - p[1]);
    const turn = wrap(d1 - d0);
    const r = radii[i] ?? 0;
    if (Math.abs(turn) < 1e-4 || r <= 0) continue;
    const t = r * Math.tan(Math.abs(turn) / 2);
    const lenIn = Math.hypot(p[0] - from[0], p[1] - from[1]);
    const lenOut = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (t > lenIn + 0.01 || t > lenOut + 0.01) throw new Error(`roundedPath: the arc at corner ${i} (${p[0]}, ${p[1]}) needs ${t.toFixed(1)} m of each piece and has ${lenIn.toFixed(1)} and ${lenOut.toFixed(1)}`);
    const t0: [number, number] = [p[0] - Math.sin(d0) * t, p[1] - Math.cos(d0) * t];
    const side = Math.sign(turn); // +1: clockwise (to starboard)
    // The centre is r to the side of the way in, at the tangent point.
    const c: [number, number] = [t0[0] + Math.cos(d0) * r * side, t0[1] - Math.sin(d0) * r * side];
    pieces.push({ line: { a: from, b: t0 } });
    pieces.push({ arc: { c, r, a0: Math.atan2(t0[0] - c[0], t0[1] - c[1]), sweep: turn } });
    from = [p[0] + Math.sin(d1) * t, p[1] + Math.cos(d1) * t];
  }
  const last = pts[pts.length - 1]!;
  pieces.push({ line: { a: from, b: [last[0], last[1]] } });
  const out: PathPoint[] = [];
  let s = 0;
  const push = (e: number, n: number, dir: number, k: number, ds: number) => {
    s += ds;
    out.push({ e, n, dir, s, k });
  };
  for (const pc of pieces) {
    if (pc.line) {
      const { a, b } = pc.line;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1e-6) continue;
      const dir = Math.atan2(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.ceil(len / step));
      for (let i = out.length ? 1 : 0; i <= n; i++) push(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, dir, 0, i === 0 ? 0 : len / n);
    } else if (pc.arc) {
      const { c, r, a0, sweep } = pc.arc;
      const len = Math.abs(sweep) * r;
      const n = Math.max(1, Math.ceil(len / step));
      for (let i = 1; i <= n; i++) {
        const a = a0 + (sweep * i) / n;
        push(c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r, wrap(a + (Math.PI / 2) * Math.sign(sweep)), Math.sign(sweep) / r, len / n);
      }
    }
  }
  return out;
}

/** A point `s` m along a path (between its samples). */
export function pathAt(path: readonly PathPoint[], s: number, out: { e: number; n: number; dir: number; k: number } = { e: 0, n: 0, dir: 0, k: 0 }): { e: number; n: number; dir: number; k: number } {
  const end = path[path.length - 1]!;
  if (s <= 0) return Object.assign(out, { e: path[0]!.e, n: path[0]!.n, dir: path[0]!.dir, k: path[0]!.k });
  if (s >= end.s) return Object.assign(out, { e: end.e, n: end.n, dir: end.dir, k: end.k });
  let lo = 0;
  let hi = path.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path[mid]!.s <= s) lo = mid;
    else hi = mid;
  }
  const a = path[lo]!;
  const b = path[hi]!;
  const u = (s - a.s) / (b.s - a.s || 1);
  out.e = a.e + (b.e - a.e) * u;
  out.n = a.n + (b.n - a.n) * u;
  out.dir = a.dir + wrap(b.dir - a.dir) * u;
  out.k = u < 0.5 ? a.k : b.k;
  return out;
}

const B = STEAMER_BERTH;
/** Her last 18 m to the buoy are on her berth's own heading. */
const LEAD_IN: [number, number] = [B.e - Math.sin(B.yaw) * 18, B.n - Math.cos(B.yaw) * 18];

/**
 * The round, as corners (e, n) and the radius of the arc at each (m). Estimates, laid by the harbour as the game has
 * it (tests/gull/steamer.test.ts holds every clearance):
 * - `way`: from the pool above the ship buoys up to her buoy, ahead: up the east side of the fairway, through the gap
 *   between the Higher Ferry's line and the Kingswear trots (some 60 m wide), and round to her berth's heading. She
 *   leaves by the same water, stern first (`way` backwards), as far as the pool.
 * - `round`: from the pool, ahead: hard a-port right round, down the west side past the Totnes Castle, across the
 *   river boats' line, down past the coaster on the ship buoys, hard a-port again off the town, and back up the east
 *   side to the pool.
 */
export const STEAMER_ROUND = {
  /** Her turning circle's radius (m), at the middle of her. */
  turn: 40,
  pool: [-62, 1000] as [number, number],
  way: {
    pts: [[-62, 1000], [-62, 1035], [-84, 1104], [-38.4, 1190.9], LEAD_IN, [B.e, B.n]] as [number, number][],
    radii: [0, 120, 90, 70, 40, 0],
  },
  round: {
    pts: [
      [-62, 1000], [-62, 1045], [-142, 1045], [-142, 960], [-120, 900], [-120, 790], [-66, 715], [-60, 640], [-60, 545], [-60, 465], [20, 465], [20, 540], [-48, 640], [-52, 720], [-62, 900], [-62, 1000],
    ] as [number, number][],
    radii: [0, 40, 40, 120, 120, 60, 60, 150, 0, 40, 40, 60, 80, 200, 200, 0],
  },
} as const;

let cachedWay: PathPoint[] | undefined;
let cachedRound: PathPoint[] | undefined;
/** The way in from the pool to her buoy (ahead), every metre. */
export function steamerWay(): PathPoint[] {
  return (cachedWay ??= roundedPath(STEAMER_ROUND.way.pts, STEAMER_ROUND.way.radii));
}
/** The round from the pool and back to it (ahead), every metre. */
export function steamerRound(): PathPoint[] {
  return (cachedRound ??= roundedPath(STEAMER_ROUND.round.pts, STEAMER_ROUND.round.radii));
}

/** Her speeds (m/s) and how she gathers and loses way (m/s²). The harbour's limit is 6 knots. */
export const STEAMER_SPEED = {
  ahead: 3.0,
  astern: 1.7,
  /** In the gap by the ferry, and for her last 60 m. */
  slow: 2.0,
  /** She turns no faster than this (rad/s): 2.2 m/s on her turning circle. */
  yaw: 0.055,
  accel: 0.07,
  decel: 0.11,
} as const;

/** When she sails: seconds into the file until she first casts off, and seconds at her buoy between rounds. */
export interface SteamerPolicy {
  first: readonly [number, number];
  lie: readonly [number, number];
}
/**
 * The files she sails in. Not File 4 or 6 (night), not File 5 (dawn: the file draws her itself, lying at her buoy,
 * with the congregation on her paddle boxes). In free flight she is away soon after the start, so that a visitor sees
 * her go.
 */
export const STEAMER_POLICY: Readonly<Record<string, SteamerPolicy | undefined>> = {
  free: { first: [20, 40], lie: [150, 240] },
  m1: { first: [45, 90], lie: [120, 200] },
  m2: { first: [30, 70], lie: [120, 200] },
  m3: { first: [40, 90], lie: [120, 200] },
};

/** A vessel she keeps clear of: where it is and how fast it goes (the river's timetabled boats, as movers). */
export interface OtherVessel {
  active: boolean;
  hidden: boolean;
  radius: number;
  pose: { e: number; n: number };
  vel: { e: number; n: number };
}

export type SteamerPhase = 'lying' | 'astern' | 'checked' | 'round' | 'in';

/** How far ahead in time she looks for another vessel (s), every so many seconds, and how near is too near (m, hull to hull). */
const LOOK_S = 45;
const LOOK_EVERY_S = 3;
const NEAR_M = 14;
/** Going on must bring her this much nearer another vessel than lying where she is would, before she holds back (m). */
const GAIN_M = 1;
/** She looks again this often (s). */
const THINK_S = 0.5;
/** Coming in, she is at her cruise for this far up from the pool (m), then slow through the gap to her buoy. */
const IN_FAST_M = 60;
/** Held at her buoy by another vessel, she looks again after this long (s). */
const HELD_S = 2;

export class SteamerRun implements MoverDriver {
  readonly name = 'steamer';
  readonly ship: Mover;
  readonly movers: Mover[];
  /** The vessels she gives way to (the controller and the tests hand her the river's). */
  others: () => readonly OtherVessel[] = () => [];
  phase: SteamerPhase = 'lying';
  /** How far along the piece she is on (m), her speed through the water (m/s, never negative) and her round's number. */
  s = 0;
  v = 0;
  rounds = 0;
  /** Her paddles' turns so far (rad): the view turns the floats by it, the sound beats by it. Backwards when she goes astern. */
  wheel = 0;
  /** She is holding back for another vessel. */
  waiting = false;
  private policy: SteamerPolicy | undefined;
  private rng = new Rng(1);
  private wait = Infinity;
  private think = 0;
  private readonly p = { e: 0, n: 0, dir: 0, k: 0 };
  private readonly q = { e: 0, n: 0, dir: 0, k: 0 };

  constructor() {
    this.ship = new Mover({ id: 'steamer:duke', kind: 'ferry', shape: steamerShape(), tag: 'vessel', sight: true, group: 'steamer' });
    this.ship.data.name = 'DUKE OF DEVONSHIRE';
    this.movers = [this.ship];
    this.ship.active = false;
  }

  /** Does she sail in this file? (The scenery's ship lying still is then left out: Mission.stepMovers.) */
  get sails(): boolean {
    return !!this.policy;
  }

  /** Under way: off her buoy. */
  get underWay(): boolean {
    return this.phase !== 'lying';
  }

  /** Going astern (the way out to the pool). */
  get astern(): boolean {
    return this.phase === 'astern';
  }

  /** Seconds until she casts off (Infinity: she does not sail, or she is away). */
  get dueIn(): number {
    return this.phase === 'lying' ? this.wait : Infinity;
  }

  /** A new file: its policy (by id) and its seed decide when she sails. She lies at her buoy. */
  reset(fileId: string, seed: number, waterLevel = 0): void {
    this.policy = STEAMER_POLICY[fileId];
    this.rng = new Rng(((seed >>> 0) ^ 0x5d0ce5) >>> 0 || 1);
    this.phase = 'lying';
    this.s = 0;
    this.v = 0;
    this.rounds = 0;
    this.wheel = 0;
    this.waiting = false;
    this.think = 0;
    this.wait = this.policy ? this.rng.range(this.policy.first[0], this.policy.first[1]) : Infinity;
    this.ship.active = !!this.policy;
    this.ship.teleport(B.e, B.n, waterLevel, B.yaw);
  }

  /** Cast off now (the schedule does; a test may). */
  castOff(ctx: Pick<MoverContext, 'emit'>): void {
    if (this.phase !== 'lying' || !this.policy) return;
    this.phase = 'astern';
    this.s = 0;
    this.v = 0;
    this.rounds++;
    // Three short blasts: my engines are going astern.
    ctx.emit({ type: 'horn', at: this.whistleAt(), mover: this.ship.id, sound: 'steamer_astern' });
  }

  /** Her whistle, on the funnel. */
  whistleAt(): { e: number; n: number; h: number } {
    const p = this.ship.pose;
    return { e: p.e, n: p.n, h: p.h + 8 };
  }

  /** The piece she is on now, which way she goes along it, and her bow's heading for a way of the path. */
  private piece(): { path: PathPoint[]; back: boolean } {
    if (this.phase === 'round') return { path: steamerRound(), back: false };
    return { path: steamerWay(), back: this.phase === 'astern' || this.phase === 'checked' };
  }

  /** Where she is `ds` m further on along her piece than she is now, and (for the round's end) on into the next. */
  private ahead(ds: number, out: { e: number; n: number; dir: number; k: number }): { e: number; n: number; dir: number; k: number } {
    const { path, back } = this.piece();
    const len = path[path.length - 1]!.s;
    let s = this.s + ds;
    if (this.phase === 'round' && s > len) return pathAt(steamerWay(), s - len, out);
    s = Math.min(s, len);
    return pathAt(path, back ? len - s : s, out);
  }

  /**
   * Is her way clear for the next LOOK_S seconds? Every vessel she is told of is taken on at its speed now, and she
   * twice: going on at hers, and lying where she is. She holds back for one she would come within NEAR_M of (hull to
   * hull, end on) by going on, when lying where she is would keep her further from it; one that would come as near
   * to her where she lies is no reason to stop (stopping would not help: she goes on and clears the water).
   */
  clearAhead(): boolean {
    const others = this.others();
    if (!others.length) return true;
    const half = STEAMER_SIZE.length / 2;
    const speed = Math.max(this.v, 1);
    const here = this.ship.pose;
    for (const o of others) {
      if (!o.active || o.hidden) continue;
      const reach = half + o.radius + NEAR_M;
      // Far off and not coming this way in the time: not looked at.
      const d0 = Math.hypot(o.pose.e - here.e, o.pose.n - here.n);
      const closing = Math.hypot(o.vel.e, o.vel.n) + speed;
      if (d0 > reach + closing * LOOK_S) continue;
      let go = Infinity;
      let stay = d0;
      for (let t = LOOK_EVERY_S; t <= LOOK_S; t += LOOK_EVERY_S) {
        const oe = o.pose.e + o.vel.e * t;
        const on = o.pose.n + o.vel.n * t;
        const me = this.ahead(speed * t, this.q);
        go = Math.min(go, Math.hypot(oe - me.e, on - me.n));
        stay = Math.min(stay, Math.hypot(oe - here.e, on - here.n));
      }
      if (go < reach && go < stay - GAIN_M) return false;
    }
    return true;
  }

  step(dt: number, ctx: MoverContext): void {
    const ship = this.ship;
    if (!this.policy) {
      ship.active = false;
      return;
    }
    ship.active = true;
    if (this.phase === 'lying') {
      this.wait -= dt;
      ship.place(B.e, B.n, ctx.waterLevel, B.yaw);
      if (this.wait <= 0) {
        // She does not blow and then sit: with a vessel about to pass her way out, she waits at her buoy.
        this.phase = 'astern';
        this.s = 0;
        const clear = this.clearAhead();
        this.phase = 'lying';
        if (clear) this.castOff(ctx);
        else this.wait = HELD_S;
      }
      return;
    }
    if (this.phase === 'checked') {
      // Stopped in the pool between going astern and going ahead: a breath, and one long blast.
      this.wait -= dt;
      const p = pathAt(steamerWay(), 0, this.p);
      ship.place(p.e, p.n, ctx.waterLevel, p.dir);
      if (this.wait <= 0) {
        this.phase = 'round';
        this.s = 0;
        ctx.emit({ type: 'horn', at: this.whistleAt(), mover: ship.id, sound: 'steamer_whistle' });
      }
      return;
    }
    const { path, back } = this.piece();
    const len = path[path.length - 1]!.s;
    const S = STEAMER_SPEED;
    // What she may do here: her cruise, less in the gap and near her buoy, less still where her path turns.
    const at = pathAt(path, back ? len - this.s : this.s, this.p);
    let want: number = back ? S.astern : this.phase === 'in' && this.s > IN_FAST_M ? S.slow : S.ahead;
    const k = Math.max(Math.abs(at.k), Math.abs(this.ahead(18, this.q).k));
    if (k > 0) want = Math.min(want, S.yaw / k);
    // She stops at the end of the way out, and at her buoy: no faster than she can lose in what is left.
    const stopsAt = this.phase === 'round' ? Infinity : len - this.s;
    if (Number.isFinite(stopsAt)) want = Math.min(want, Math.sqrt(2 * S.decel * 0.8 * Math.max(0, stopsAt)) + 0.04);
    this.think -= dt;
    if (this.think <= 0) {
      this.think = THINK_S;
      this.waiting = !this.clearAhead();
    }
    if (this.waiting) want = 0;
    this.v = this.v < want ? Math.min(want, this.v + S.accel * dt) : Math.max(want, this.v - S.decel * dt);
    this.s += this.v * dt;
    this.wheel += ((back ? -1 : 1) * this.v * dt) / 2.4;
    if (this.s >= len - 0.02 && this.phase !== 'round' && this.v < 0.12) {
      this.s = len;
      this.v = 0;
      if (this.phase === 'astern') {
        this.phase = 'checked';
        this.wait = 6;
      } else {
        this.phase = 'lying';
        this.wait = this.rng.range(this.policy.lie[0], this.policy.lie[1]);
        ship.place(B.e, B.n, ctx.waterLevel, B.yaw);
        return;
      }
    } else if (this.phase === 'round' && this.s >= len) {
      this.s -= len;
      this.phase = 'in';
    }
    const now = this.piece();
    const l2 = now.path[now.path.length - 1]!.s;
    const p = pathAt(now.path, now.back ? l2 - this.s : this.s, this.p);
    ship.place(p.e, p.n, ctx.waterLevel, p.dir);
  }
}
