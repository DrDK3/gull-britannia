/**
 * Round "jets" (owner, 11 Dec 2026: "random Russian jets from the era flying down the river on a low pass - this
 * introduces the risk of bird strikes. Keep the humour, but introduce it as a risk for the gulls."): the Air
 * Regiment's low passes down the Dart. A MoverDriver ('jets', src/gull/game/movers.ts) like the trains and the
 * traffic: deterministic, DOM-free, three.js-free, stepped at 60 Hz, every choice drawn from its own seeded Rng.
 *
 * - **The flight.** One to five aircraft of the types of June 1967 (JET_TYPES; docs/1967/jets.md) come down the
 *   river from up-river to the sea, on RIVER_PATH: the valley's middle, smoothed, at PASS_H over the harbour, banking
 *   through the bends as a pilot does (bank = atan(v²κ/g)). (jets5; the owner, 24 Dec 2026: "increase randomness up to
 *   5 jets") Or they come in from the sea and go away up the river (SEA_PATH: the same line over the harbour, flown the
 *   other way). They fly one of JET_SHAPES, either way round, its spacing, its height and each aircraft's lateness
 *   drawn afresh, and never the shape of the pass before; a wingman is always a little late. Speed PASS_SPEED (about
 *   400 km/h: a flypast, slow for a jet and fast for a gull).
 * - **The schedule.** A file's policy (JET_POLICY) says when the first pass may come and how long between: drawn from
 *   the seed, on a clock that only runs while the mission allows it (`allowed`: in play, not in a file's lessons).
 * - **The warning.** A pass begins WARN_S seconds before the lead reaches the harbour (the Higher Ferry, or the castles): `warn` is said then, with
 *   how long until the aircraft are over the harbour.
 * - **The risk.** Each step, for each aircraft, the plane of its middle sweeps through the air between its pose at the
 *   step before and its pose now; a gull that plane passes is struck if it is inside the aircraft's cross-section (a
 *   flattened ellipse, its wings' half-span plus STRIKE_PAD wide, STRIKE_Z deep, rolled with the aircraft's bank), and
 *   is caught in the wash if it is inside WASH_Y by WASH_Z. The driver only says so (a JetEvent); the mission decides
 *   what that does to a gull on its feet, afloat or tumbling (JetsPlay, jetsPlay.ts).
 *
 * An aircraft is a Mover without a deck: its shape is empty, so the world's solids, sight lines and platforms never
 * meet it (nothing lands on an aeroplane that moves two metres a step), but the view, the sound and the tests read its
 * pose from the one home every moving thing has.
 */
import { Rng } from './rng';
import { Mover, type MoverContext, type MoverDriver } from './movers';
import type { V3 } from './world';

// ------------------------------------------------------------------ the aircraft

export type JetTypeId = 'mig21' | 'su7' | 'mig17';

/** What an aircraft is, as drawn and as dangerous: dimensions from the type's own figures (docs/1967/jets.md). */
export interface JetType {
  id: JetTypeId;
  /** What the Section calls it, and what the garrison does. */
  name: string;
  /** Overall length, span, height (m). */
  length: number;
  span: number;
  height: number;
}

export const JET_TYPES: Readonly<Record<JetTypeId, JetType>> = {
  // A delta with a tail: the slim front-line fighter, a shock cone in a round nose intake.
  mig21: { id: 'mig21', name: 'delta fighter', length: 14.1, span: 7.15, height: 4.1 },
  // The big swept fighter-bomber: 60° wings, a cone in the nose, a long fuselage.
  su7: { id: 'su7', name: 'swept fighter-bomber', length: 16.8, span: 9.31, height: 5.0 },
  // The older swept fighter, by 1967 the second line's: an open round intake, fences on the wings, a tall fin.
  mig17: { id: 'mig17', name: 'old swept fighter', length: 11.26, span: 9.63, height: 3.8 },
};

/** How fast a pass is flown (m/s): about 400 km/h, 215 knots. A flypast's speed, with the flaps half down. */
export const PASS_SPEED = 110;
/** Seconds of warning before the lead reaches the play area (the up-river edge of the map). */
export const WARN_S = 12;

/**
 * A gull is struck if the plane of an aircraft's middle passes it within its cross-section: the wings' half-span plus
 * this (m: the gull's own half-span, and the air drawn into the intake), across...
 */
export const STRIKE_PAD = 1.2;
/** ...and this far above or below its middle (m: the fuselage and fin, and the gull). */
export const STRIKE_Z = 2.6;
/** The wash: a gull the aircraft passes within this far to the side (m) and... */
export const WASH_Y = 24;
/** ...this far above or below (m), and not struck, is thrown about. */
export const WASH_Z = 10;

/**
 * The lowest an aircraft's middle comes over the harbour (m ODN): the lead's PASS_H less the most a wingman or the odd
 * one out sits below him. Over every tide (the springs' high water is 4.8 m ODN) that is 30 m and more over the water,
 * so a gull under SAFE_LOW over the water is never within WASH_Z of one.
 */
export const PASS_H = 44;
/** A gull lower than this over the water (m) is under every pass and its wash, whatever the tide. */
export const SAFE_LOW = 15;

// ------------------------------------------------------------------ the river

/**
 * The lead's track down the river: e, n (m, from the Royal Dart Yacht Club) and height (m ODN), from up-river (above
 * Dittisham's reach, out of the map) to the sea past the castles. The middle of the river's water at low tide as the
 * terrain has it (tools: the rows' widest water), smoothed; high over the hills' shoulders up-river, low in the
 * harbour, climbing away past the castles. `tests/gull/jets.test.ts` holds every aircraft of every pass clear of
 * everything the grids hold.
 */
export const RIVER_PATH: readonly (readonly [number, number, number])[] = [
  [-560, 3100, 150],
  [-425, 2780, 125],
  [-400, 2450, 100],
  [-455, 2080, 80],
  [-440, 1760, 64],
  [-300, 1500, 52],
  [-140, 1260, PASS_H + 2],
  [-40, 1040, PASS_H],
  [-5, 780, PASS_H],
  [-25, 460, PASS_H],
  [-90, 200, PASS_H],
  [-135, 10, PASS_H],
  [-95, -150, PASS_H],
  [60, -300, PASS_H],
  [270, -420, PASS_H + 3],
  [480, -540, PASS_H + 8],
  [680, -690, 62],
  [860, -880, 85],
  [1000, -1120, 125],
  [1160, -1420, 190],
  [1320, -1800, 280],
  [1450, -2300, 380],
];

/**
 * (jets5) A pass from the sea: the river's line the other way, down over the Range, in between the castles and up the
 * harbour at the same height over the same water, then climbing away over the reach above the Higher Ferry, sooner and
 * steeper than a flight comes down it. Nowhere is it under RIVER_PATH, so what is clear of the one is clear of the other.
 */
export const SEA_PATH: readonly (readonly [number, number, number])[] = [
  ...RIVER_PATH.slice(5).reverse(),
  [-255, 1500, 56],
  [-370, 1760, 80],
  [-460, 2080, 125],
  [-520, 2450, 190],
  [-570, 2780, 255],
  [-625, 3100, 325],
  [-700, 3500, 400],
];

/** Where a flight comes from. */
export type JetFrom = 'river' | 'sea';

/** (jets5) The castles, between which a pass from the sea comes in: its warning counts down to this (m north). */
const SEA_ENTRY_N = -700;

/**
 * Where the warning counts down to (m north): the harbour's up-river edge, at the Higher Ferry. (O-21) The play area
 * goes on up-river to Noss, and an aircraft touches nothing there (`meet`): the files' warnings keep their length.
 */
const ENTRY_N = 1350;

interface PathPoint {
  e: number;
  n: number;
  h: number;
  /** Compass heading of the track (rad), its climb (rad) and its curvature in plan (1/m, > 0 turning right). */
  heading: number;
  pitch: number;
  kappa: number;
  /** The bank flown there (rad, > 0 right wing down): bankFor(kappa), rolled into no faster than ROLL_RATE. */
  bank: number;
}

/** The river's track, sampled every STEP_M metres along it. */
export class RiverTrack {
  static readonly STEP_M = 2;
  readonly pts: PathPoint[] = [];
  /** Its length (m) and where along it the play area begins (m). */
  readonly length: number;
  readonly entry: number;

  constructor(way: readonly (readonly [number, number, number])[] = RIVER_PATH, from: JetFrom = 'river') {
    // A Catmull-Rom spline through the waypoints, sampled finely, then re-spaced evenly by length.
    const fine: { e: number; n: number; h: number }[] = [];
    const P = (i: number) => way[Math.max(0, Math.min(way.length - 1, i))]!;
    for (let i = 0; i < way.length - 1; i++) {
      const p0 = P(i - 1);
      const p1 = P(i);
      const p2 = P(i + 1);
      const p3 = P(i + 2);
      for (let k = 0; k < 40; k++) {
        const t = k / 40;
        const t2 = t * t;
        const t3 = t2 * t;
        const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        // Heights eased between waypoints (smoothstep), never overshooting below a waypoint as a spline might.
        const s = t2 * (3 - 2 * t);
        fine.push({ e: cr(p0[0], p1[0], p2[0], p3[0]), n: cr(p0[1], p1[1], p2[1], p3[1]), h: p1[2] + (p2[2] - p1[2]) * s });
      }
    }
    const last = way[way.length - 1]!;
    fine.push({ e: last[0], n: last[1], h: last[2] });
    const cum = [0];
    for (let i = 1; i < fine.length; i++) cum.push(cum[i - 1]! + Math.hypot(fine[i]!.e - fine[i - 1]!.e, fine[i]!.n - fine[i - 1]!.n));
    this.length = cum[cum.length - 1]!;
    const S = RiverTrack.STEP_M;
    let j = 0;
    const raw: { e: number; n: number; h: number }[] = [];
    for (let s = 0; s <= this.length; s += S) {
      while (j < fine.length - 2 && cum[j + 1]! < s) j++;
      const a = fine[j]!;
      const b = fine[j + 1]!;
      const f = (s - cum[j]!) / Math.max(1e-9, cum[j + 1]! - cum[j]!);
      raw.push({ e: a.e + (b.e - a.e) * f, n: a.n + (b.n - a.n) * f, h: a.h + (b.h - a.h) * f });
    }
    // Heading, climb and curvature; the curvature averaged over 220 m, as a pilot rolls into a bend and out of it.
    const heading = raw.map((_, i) => {
      const a = raw[Math.max(0, i - 1)]!;
      const b = raw[Math.min(raw.length - 1, i + 1)]!;
      return Math.atan2(b.e - a.e, b.n - a.n);
    });
    const turn = heading.map((_, i) => {
      if (i === 0 || i === raw.length - 1) return 0;
      const d = heading[i + 1]! - heading[i - 1]!;
      return Math.atan2(Math.sin(d), Math.cos(d)) / (2 * S);
    });
    const W = Math.round(110 / S);
    let entry = 0;
    for (let i = 0; i < raw.length; i++) {
      let k = 0;
      let c = 0;
      for (let q = Math.max(0, i - W); q <= Math.min(raw.length - 1, i + W); q++) {
        k += turn[q]!;
        c++;
      }
      const a = raw[Math.max(0, i - 1)]!;
      const b = raw[Math.min(raw.length - 1, i + 1)]!;
      this.pts.push({ ...raw[i]!, heading: heading[i]!, pitch: Math.atan2(b.h - a.h, 2 * S), kappa: k / c, bank: bankFor(k / c) });
      if (!entry && (from === 'sea' ? raw[i]!.n >= SEA_ENTRY_N : raw[i]!.n <= ENTRY_N)) entry = i * S;
    }
    this.entry = entry;
    // The roll: no faster than ROLL_RATE, forwards and back (a pilot rolls out of a bend before the next).
    const most = (ROLL_RATE / PASS_SPEED) * S;
    for (const order of [1, -1]) {
      const pts = order > 0 ? this.pts : [...this.pts].reverse();
      for (let i = 1; i < pts.length; i++) {
        const d = pts[i]!.bank - pts[i - 1]!.bank;
        if (Math.abs(d) > most) pts[i]!.bank = pts[i - 1]!.bank + Math.sign(d) * most;
      }
    }
  }

  /** The track at `s` metres along it (clamped to its ends), interpolated. */
  at(s: number, out: PathPoint = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, kappa: 0, bank: 0 }): PathPoint {
    const S = RiverTrack.STEP_M;
    const x = Math.max(0, Math.min(this.pts.length - 1.0001, s / S));
    const i = Math.floor(x);
    const f = x - i;
    const a = this.pts[i]!;
    const b = this.pts[i + 1]!;
    out.e = a.e + (b.e - a.e) * f;
    out.n = a.n + (b.n - a.n) * f;
    out.h = a.h + (b.h - a.h) * f;
    let d = b.heading - a.heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    out.heading = a.heading + d * f;
    out.pitch = a.pitch + (b.pitch - a.pitch) * f;
    out.kappa = a.kappa + (b.kappa - a.kappa) * f;
    out.bank = a.bank + (b.bank - a.bank) * f;
    return out;
  }
}

// ------------------------------------------------------------------ the schedule

/** When a file's passes come: the first, `first` seconds (a range) into play; then one every `every` seconds. */
export interface JetPolicy {
  first: [number, number];
  every: [number, number];
  /** At most this many passes in the file. */
  most: number;
  /** How many come: the chances of one, two, three, four and five aircraft (they sum to 1); of the first pass alone, `opening`. */
  sizes: readonly number[];
  opening?: readonly number[];
  /** The chance that a pass comes in from the sea. */
  sea: number;
}

/** (jets5, D262) One pass in three comes in from the sea, where any does. */
const FROM_SEA = 1 / 3;

/**
 * The files' policies (reports/agents/jets.md says why). File 2 has none (the parade's strike run is the file; the
 * Air Regiment was not asked to the parade, which is noted), File 5 none (the dawn mist: nothing flies low in it) and
 * File 6 none (the gale: nothing flies low in that either). The review says so.
 *
 * (jets5, D263) How many: a first-time player is in File 1, and is being taught what a pass is, so its first is one
 * aircraft or two, its second three at most, and both come down the river, as Mother says. Files 3 and 4 have an errand
 * under the flight's line and up to four. Free flight has nothing to spoil: up to five, a flight of four or five about
 * one pass in three.
 */
export const JET_POLICY: Readonly<Record<string, JetPolicy | undefined>> = {
  m1: { first: [70, 140], every: [210, 320], most: 2, sizes: [0.3, 0.45, 0.25, 0, 0], opening: [0.45, 0.55, 0, 0, 0], sea: 0 },
  m3: { first: [60, 150], every: [180, 300], most: 3, sizes: [0.2, 0.35, 0.25, 0.2, 0], sea: FROM_SEA },
  m4: { first: [60, 150], every: [180, 300], most: 3, sizes: [0.2, 0.35, 0.25, 0.2, 0], sea: FROM_SEA },
  // (File 9) Sent for, not scheduled: the mission says when (Mission9.send); never of itself.
  m9: { first: [9e5, 9e5], every: [9e5, 9e5], most: 1, sizes: [0, 1, 0, 0, 0], sea: 0 },
  free: { first: [45, 150], every: [150, 270], most: 99, sizes: [0.18, 0.24, 0.24, 0.17, 0.17], sea: FROM_SEA },
};

// ------------------------------------------------------------------ the formations

/** The most aircraft in a flight. */
export const JETS_MOST = 5;

/**
 * (jets5) How a flight is flown: each wingman's place, in steps behind the lead and to his right. A step back is
 * STEP_BACK m and one aside STEP_SIDE m, drawn for the flight; a shape may be flown the other way round (left for
 * right). Where a wingman is GAP steps or more behind the one before, he and any after him are another party: a
 * straggler, or a second pair.
 */
export interface JetShape {
  id: string;
  /** Each wingman: steps behind the lead, steps to the right. */
  wings: readonly (readonly [number, number])[];
}

const GAP = 3;
export const JET_SHAPES: readonly JetShape[] = [
  { id: 'singleton', wings: [] },
  { id: 'pair', wings: [[1, 1]] },
  { id: 'pair in trail', wings: [[1.8, 0.2]] },
  { id: 'echelon of three', wings: [[1, 1], [2, 2]] },
  { id: 'vic', wings: [[1, 1], [1, -1]] },
  { id: 'three in trail', wings: [[1.4, 0.2], [2.8, -0.2]] },
  { id: 'pair and a straggler', wings: [[1, 1], [6, -0.7]] },
  { id: 'finger four', wings: [[1, -1], [1, 1], [2, 2]] },
  { id: 'box', wings: [[1, 1], [1, -1], [2, 0]] },
  { id: 'two pairs', wings: [[1, 1], [5, -0.6], [6, 0.4]] },
  { id: 'vic and a straggler', wings: [[1, 1], [1, -1], [6.5, 0.5]] },
  { id: 'vic of five', wings: [[1, 1], [1, -1], [2, 2], [2, -2]] },
  { id: 'five in trail', wings: [[1.2, 0.3], [2.4, -0.3], [3.6, 0.3], [4.8, -0.3]] },
  { id: 'echelon of five', wings: [[1, 1], [2, 2], [3, 3], [4, 4]] },
  { id: 'vic and a pair', wings: [[1, 1], [1, -1], [5, -0.5], [6, 0.5]] },
  { id: 'finger four and a straggler', wings: [[1, -1], [1, 1], [2, 2], [7, -0.6]] },
];

/** A step back and a step aside (m); how late a wingman may be on his place, whatever it is (m: always late, never early). */
export const STEP_BACK: readonly [number, number] = [40, 56];
export const STEP_SIDE: readonly [number, number] = [18, 28];
export const LATE_M: readonly [number, number] = [5, 22];
/** A wingman flies this far under the lead (m), or, one flight in four, this far over him: stepped up out of his wash. */
export const STEP_DOWN: readonly [number, number] = [1.5, 4];
export const STEP_UP: readonly [number, number] = [2, 6];
/** No aircraft of any flight is further than this from the river's middle (m), and the lead's height is PASS_H and up to this over it. */
export const LINE_HALF = 58;
export const LIFT_MOST = 8;
/** How far off the middle a flight is flown when its shape leaves it the choice (m). */
const LATERAL_MOST = 42;

/** Why a file has no passes, for the review. */
export const NO_JETS_WHY: Readonly<Record<string, string>> = {
  m2: 'parade',
  m5: 'mist',
  m6: 'gale',
  m7: 'range',
  // (archive) File 8 is played under a vault: no pass could reach the gull, so none is flown.
  m8: 'vault',
  // (qualify) The exercise after File 2: her chalk is what is in the air there (Exercise.quietSky).
  q1: 'range',
};

/** One aircraft of a flight: its type, number, and where it sits on the lead (m behind, right, above). */
export interface Airframe {
  mover: Mover;
  type: JetType;
  /** The two-digit number on its nose. */
  number: string;
  /** Metres behind the lead along the track, to the right of it, and above it (negative: below). */
  back: number;
  right: number;
  up: number;
  /** Its role: the lead, a wingman (late), the odd one out (another type, or a straggler). */
  role: 'lead' | 'wing' | 'odd';
  /** Struck a gull: it coughs, smokes, and climbs away home (m climbed so far). */
  smoking: boolean;
  climb: number;
  /** Passed the gull this pass (the wash and the strike are once each per aircraft). */
  passedGull: boolean;
  /** The lead's waggle of the wings over the College (rad of roll now). */
  waggle: number;
  /** Where along the track it is (m), and whether it has gone (off the end of the track). */
  s: number;
  gone: boolean;
}

export interface JetFlight {
  /** Its number in the file (1, 2…). */
  n: number;
  /** (jets5) Down the river, or in from the sea; and the shape it flies (JET_SHAPES). */
  from: JetFrom;
  shape: string;
  /** The movers' clock when its warning began (s). */
  t0: number;
  /** Metres to the right of the river's middle it flies, and above PASS_H. */
  lateral: number;
  lift: number;
  aircraft: Airframe[];
}

/** Something a pass says to the mission (Mission.stepMovers passes it to JetsPlay). */
export type JetEvent =
  /** A pass begins: `eta` seconds until the lead is over the play area's up-river edge. */
  | { type: 'jet'; what: 'warn'; at: V3; mover: string; eta: number; count: number; from: JetFrom }
  /** An aircraft is nearest the gull (the roar), how far (m). */
  | { type: 'jet'; what: 'pass'; at: V3; mover: string; dist: number }
  /** The plane of an aircraft's middle passed the gull within its cross-section: `dir` the aircraft's way (unit). */
  | { type: 'jet'; what: 'strike'; at: V3; mover: string; dir: V3 }
  /** It passed the gull close: `away` from its track to the gull (unit, in plan), `close` 0 (the edge) to 1. */
  | { type: 'jet'; what: 'wash'; at: V3; mover: string; dir: V3; away: V3; close: number }
  /** The flight has gone out to sea. */
  | { type: 'jet'; what: 'gone'; at: V3; mover: string };

/** Numbers painted on the noses: two digits, the regiment's own. */
const NUMBERS = ['07', '12', '17', '21', '24', '31', '36', '42', '48', '53', '57', '64', '68', '72', '75', '81', '86', '93'];

const G = 9.81;
/** The most an aircraft banks in a bend (rad): 60°, a 2 g turn. */
export const MAX_BANK = Math.PI / 3;
/** The fastest an aircraft rolls from one bend into the next (rad/s): 80°, a steady roll for a pilot this low. */
export const ROLL_RATE = (80 * Math.PI) / 180;
/** The bank for a bend of curvature `kappa` at the pass's speed (rad, > 0 right wing down). */
export const bankFor = (kappa: number): number => Math.max(-MAX_BANK, Math.min(MAX_BANK, Math.atan((PASS_SPEED * PASS_SPEED * kappa) / G)));

export class Jets implements MoverDriver {
  readonly name = 'jets';
  /** The track down the river, and the one in from the sea. */
  readonly track: RiverTrack;
  readonly seaTrack: RiverTrack;
  /** Five aircraft, reused for every pass: a pass with fewer puts the others away. */
  readonly movers: Mover[];
  /** The mission's say-so: a new pass may begin (in play, not in a file's lessons). A pass begun goes on. */
  allowed = false;
  /** The file's policy (undefined: no passes). */
  policy: JetPolicy | undefined;
  /** The flight about now, and every flight so far this file (for the tests and the review). */
  flight: JetFlight | undefined;
  readonly flights: JetFlight[] = [];
  /** The schedule's own clock (s): runs only while `allowed`. The next pass's warning is due at `nextAt` on it. */
  clock = 0;
  nextAt = Infinity;
  private rng = new Rng(1);
  /** Seconds since the current flight's warning began. */
  private tau = 0;
  private readonly p = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, kappa: 0, bank: 0 };
  /** The College on its hill (m): the lead waggles his wings as he comes abreast of it. */
  static readonly COLLEGE = { e: -630, n: 990 };

  constructor(track = new RiverTrack(), seaTrack = new RiverTrack(SEA_PATH, 'sea')) {
    this.track = track;
    this.seaTrack = seaTrack;
    const shape = { boxes: [], posts: [] };
    this.movers = Array.from({ length: JETS_MOST }, (_, i) => new Mover({ id: `jet-${i}`, kind: 'jet', shape, tag: 'jet', sight: false, group: 'jets' }));
    for (const m of this.movers) m.active = false;
  }

  /**
   * (seventh, X-3) The seed of a file's passes: its name, the sortie (every attempt its own), the mission's own seed
   * and the sitting's (`sitting`: the controller's, drawn once a page; 0 in tests), so that no two first sittings meet
   * the aircraft at the same second. Before, every first sitting of File 1 met them at 92.3 s.
   */
  static seedFor(fileId: string, sortie: number, missionSeed: number, sitting = 0): number {
    let s = 0x1967;
    for (const ch of fileId) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    s = (s + sortie * 0x9e3779b1) >>> 0;
    return (s ^ Math.imul(missionSeed >>> 0, 0x85ebca6b) ^ Math.imul(sitting >>> 0, 0xc2b2ae35)) >>> 0;
  }

  /** A new file: its policy (by id) and its seed decide every pass. Nothing is about until the first is due. */
  reset(fileId: string, seed: number): void {
    this.policy = JET_POLICY[fileId];
    this.rng = new Rng(((seed >>> 0) ^ 0x5eed1e7) >>> 0 || 1);
    this.clock = 0;
    this.flight = undefined;
    this.flights.length = 0;
    this.tau = 0;
    for (const m of this.movers) m.active = false;
    this.nextAt = this.policy ? this.rng.range(this.policy.first[0], this.policy.first[1]) : Infinity;
  }

  /** The track a flight is on. */
  trackOf(f: Pick<JetFlight, 'from'>): RiverTrack {
    return f.from === 'sea' ? this.seaTrack : this.track;
  }

  /** The aircraft about now. */
  get aircraft(): readonly Airframe[] {
    return this.flight ? this.flight.aircraft : [];
  }

  /** Seconds until the lead is over the play area's up-river edge (negative: it has passed it), or undefined. */
  get eta(): number | undefined {
    return this.flight ? WARN_S - this.tau : undefined;
  }

  /** Seconds until the next pass's warning, on the schedule's clock (Infinity: none to come). */
  get dueIn(): number {
    return this.flight ? 0 : this.nextAt - this.clock;
  }

  /** Begin a pass now (the schedule does; a test or a picture may, and may say which shape and from where). */
  begin(ctx: Pick<MoverContext, 't' | 'emit'>, want: { shape?: string; from?: JetFrom } = {}): JetFlight {
    const r = this.rng;
    const pol = this.policy ?? JET_POLICY['free']!;
    const pick = <T,>(xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(r.next() * xs.length))]!;
    const before = this.flights.at(-1);
    // How many, and from where.
    const sizes = (!before && pol.opening) || pol.sizes;
    let u = r.next();
    let size = 1;
    while (size < sizes.length && u >= sizes[size - 1]!) u -= sizes[size++ - 1]!;
    const fromSea = r.next() < pol.sea;
    const from = want.from ?? (fromSea ? 'sea' : 'river');
    // The shape: one of that many, never the last pass's again while there is another; either way round.
    const all = JET_SHAPES.filter((x) => x.wings.length === size - 1);
    const fresh = all.filter((x) => x.id !== before?.shape);
    const drawn = pick(fresh.length ? fresh : all);
    const shape = JET_SHAPES.find((x) => x.id === want.shape) ?? drawn;
    const hand = r.next() < 0.5 ? -1 : 1;
    const back = r.range(STEP_BACK[0], STEP_BACK[1]);
    // The steps aside: drawn, but never so wide that the flight will not go down the river (LINE_HALF each side).
    const rights = [0, ...shape.wings.map((x) => x[1] * hand)];
    const wide = Math.max(...rights) - Math.min(...rights);
    const side = Math.min(r.range(STEP_SIDE[0], STEP_SIDE[1]), wide > 0 ? (2 * LINE_HALF - 24) / wide : Infinity);
    const stepped = r.next() < 0.25;
    // The types: a lead's, his wingmen's the same; one flight in two or so has an odd one out, or an odd pair.
    const types = Object.values(JET_TYPES);
    const lead = r.next() < 0.42 ? JET_TYPES.mig21 : r.next() < 0.75 ? JET_TYPES.su7 : JET_TYPES.mig17;
    const odd = pick(types.filter((x) => x !== lead));
    const count = shape.wings.length + 1;
    // From this one on they are another party (a straggler, a second pair); without a gap, only the last may be.
    const gap = shape.wings.findIndex((x, i) => x[0] - (shape.wings[i - 1]?.[0] ?? 0) >= GAP) + 1;
    const party = gap || count - 1;
    const mixed = count > 1 && r.next() < (count === 2 ? 0.2 : 0.55);
    const slots: Omit<Airframe, 'mover' | 'number'>[] = rights.map((right, i) => {
      const w = i ? shape.wings[i - 1]! : undefined;
      const own = !!w && mixed && i >= party;
      const straggles = gap > 0 && gap === count - 1 && i === gap;
      const up = stepped ? r.range(STEP_UP[0], STEP_UP[1]) : -r.range(STEP_DOWN[0], STEP_DOWN[1]);
      const late = r.range(LATE_M[0], LATE_M[1]) * (straggles ? 3 : 1);
      return {
        type: own ? odd : lead,
        back: w ? w[0] * back + late : 0,
        right: right * side,
        up: w ? up : 0,
        role: !w ? 'lead' : own || straggles ? 'odd' : 'wing',
        smoking: false,
        climb: 0,
        passedGull: false,
        waggle: 0,
        s: 0,
        gone: false,
      };
    });
    const nums = [...NUMBERS];
    const aircraft: Airframe[] = [];
    for (let i = 0; i < this.movers.length; i++) {
      const m = this.movers[i]!;
      const slot = slots[i];
      if (!slot) {
        m.active = false;
        continue;
      }
      const k = Math.floor(r.next() * nums.length);
      // A fresh record for each flight (the log keeps them), on the same mover.
      const made: Airframe = { ...slot, mover: m, number: nums.splice(k, 1)[0]! };
      m.data = { type: made.type.id, number: made.number, role: made.role };
      aircraft.push(made);
    }
    // The line: anywhere the whole shape has room for.
    const lo = Math.max(-LATERAL_MOST, -LINE_HALF - Math.min(...rights) * side);
    const hi = Math.min(LATERAL_MOST, LINE_HALF - Math.max(...rights) * side);
    const f: JetFlight = { n: this.flights.length + 1, from, shape: shape.id, t0: ctx.t, lateral: r.range(Math.min(lo, hi), Math.max(lo, hi)), lift: r.range(0, LIFT_MOST), aircraft };
    this.flight = f;
    this.flights.push(f);
    this.tau = 0;
    this.place(0, true);
    const ld = aircraft[0]!.mover.pose;
    ctx.emit({ type: 'jet', what: 'warn', at: { e: ld.e, n: ld.n, h: ld.h }, mover: aircraft[0]!.mover.id, eta: WARN_S, count, from });
    return f;
  }

  step(dt: number, ctx: MoverContext): void {
    if (!this.flight) {
      if (this.allowed && this.policy) {
        this.clock += dt;
        if (this.clock >= this.nextAt && this.flights.length < this.policy.most) this.begin(ctx);
      }
      return;
    }
    this.tau += dt;
    this.place(dt, false);
    const g = ctx.gull;
    let left = 0;
    for (const a of this.flight.aircraft) {
      if (a.gone) continue;
      left++;
      if (g) this.meet(a, g.pos, ctx);
    }
    if (!left) {
      const last = this.flight.aircraft[0]!.mover.pose;
      ctx.emit({ type: 'jet', what: 'gone', at: { e: last.e, n: last.n, h: last.h }, mover: this.flight.aircraft[0]!.mover.id });
      this.flight = undefined;
      const pol = this.policy;
      this.nextAt = pol ? this.clock + this.rng.range(pol.every[0], pol.every[1]) : Infinity;
    }
  }

  /** Put every aircraft of the flight where it is `tau` seconds into the pass. */
  private place(dt: number, fresh: boolean): void {
    const f = this.flight!;
    const T = this.trackOf(f);
    const s0 = T.entry - PASS_SPEED * WARN_S;
    const p = this.p;
    for (const a of f.aircraft) {
      const m = a.mover;
      if (a.gone) continue;
      a.s = s0 + PASS_SPEED * this.tau - a.back;
      // Not yet on the track (a wingman still behind its start), or off its end: put away.
      if (a.s < 0) {
        m.active = false;
        continue;
      }
      if (a.s >= T.length) {
        a.gone = true;
        m.active = false;
        continue;
      }
      T.at(a.s, p);
      const right = f.lateral + a.right;
      // In plan, to the right of the track; the wingman is lower and the lift is the flight's own.
      const ce = Math.cos(p.heading);
      const se = Math.sin(p.heading);
      const e = p.e + right * ce;
      const n = p.n - right * se;
      // Struck: it climbs away home at 8 m/s, nose up.
      if (a.smoking) a.climb += 8 * dt;
      const h = p.h + f.lift + a.up + a.climb;
      // Bank into the bend (right wing down for a right turn: the pose's roll is right side up, so negative).
      const bank = p.bank;
      // The lead rocks his wings as he comes abreast of the College on its hill (two rocks, a second and a half).
      let wag = 0;
      if (a.role === 'lead' && !a.smoking) {
        // Seconds since the College was abeam (its bearing square to his way).
        const along = (Jets.COLLEGE.e - p.e) * Math.sin(p.heading) + (Jets.COLLEGE.n - p.n) * Math.cos(p.heading);
        const x = -along / PASS_SPEED;
        if (x > 0 && x < 1.6) wag = 0.45 * Math.sin((x / 1.6) * Math.PI * 2) * Math.sin((x / 1.6) * Math.PI);
      }
      a.waggle = wag;
      const pitch = p.pitch + (a.smoking ? 0.07 : 0);
      if (fresh || !m.active) {
        m.active = true;
        m.teleport(e, n, h, p.heading, pitch, -bank + wag);
      } else m.place(e, n, h, p.heading, pitch, -bank + wag);
    }
  }

  /**
   * The aircraft and the gull this step: the plane of the aircraft's middle swept from its pose at the step before to
   * its pose now. A gull it passed is struck, or caught in the wash, or neither; and the moment it is nearest the gull
   * is the roar.
   */
  private meet(a: Airframe, gp: V3, ctx: MoverContext): void {
    const m = a.mover;
    const A = m.prev;
    const B = m.pose;
    // Its way (unit, from its heading and climb), at the step before and now.
    const fw = (q: { heading: number; pitch: number }) => {
      const c = Math.cos(q.pitch);
      return { e: Math.sin(q.heading) * c, n: Math.cos(q.heading) * c, h: Math.sin(q.pitch) };
    };
    const fa = fw(A);
    const fb = fw(B);
    const xa = (gp.e - A.e) * fa.e + (gp.n - A.n) * fa.n + (gp.h - A.h) * fa.h;
    const xb = (gp.e - B.e) * fb.e + (gp.n - B.n) * fb.n + (gp.h - B.h) * fb.h;
    if (a.passedGull || !(xa > 0 && xb <= 0)) return;
    a.passedGull = true;
    // Where the plane crossed the gull: between the two poses, in proportion.
    const k = xa / Math.max(1e-6, xa - xb);
    const ce = A.e + (B.e - A.e) * k;
    const cn = A.n + (B.n - A.n) * k;
    const ch = A.h + (B.h - A.h) * k;
    const de = gp.e - ce;
    const dn = gp.n - cn;
    const dh = gp.h - ch;
    // The aircraft's cross-section, rolled with it: right (in plan) and up, turned by its roll (right side up > 0).
    const rr = A.roll + (B.roll - A.roll) * k;
    const hd = A.heading + Math.atan2(Math.sin(B.heading - A.heading), Math.cos(B.heading - A.heading)) * k;
    const re = Math.cos(hd);
    const rn = -Math.sin(hd);
    const flatY = de * re + dn * rn;
    const y = flatY * Math.cos(rr) - dh * Math.sin(rr);
    const z = dh * Math.cos(rr) + flatY * Math.sin(rr);
    const dist = Math.hypot(de, dn, dh);
    ctx.emit({ type: 'jet', what: 'pass', at: { e: ce, n: cn, h: ch }, mover: m.id, dist });
    // (O-21) Short of where the warning counts down to (the creek's mouth and Noss; the Range), a gull has had less than its
    // twelve seconds, and the flight is still coming down to its height: it is heard there and touches nothing.
    if (a.s < this.trackOf(this.flight!).entry) return;
    const half = a.type.span / 2 + STRIKE_PAD;
    const way = { ...fb };
    if ((y / half) ** 2 + (z / STRIKE_Z) ** 2 <= 1) {
      ctx.emit({ type: 'jet', what: 'strike', at: { e: gp.e, n: gp.n, h: gp.h }, mover: m.id, dir: way });
      a.smoking = true;
      return;
    }
    // The wash is level, whatever the bank: low over the water is always below it.
    const w = (flatY / WASH_Y) ** 2 + (dh / WASH_Z) ** 2;
    if (w <= 1) {
      const l = Math.hypot(de, dn) || 1;
      ctx.emit({ type: 'jet', what: 'wash', at: { e: gp.e, n: gp.n, h: gp.h }, mover: m.id, dir: way, away: { e: de / l, n: dn / l, h: 0 }, close: 1 - Math.sqrt(w) });
    }
  }

  /**
   * Where the aircraft of a flight will be, `tau` seconds into its pass, without moving anything: for the tests (the
   * whole swept path against the grids) and for the view's previews. Calls `fn` for each aircraft about.
   */
  static sweep(track: RiverTrack, f: Pick<JetFlight, 'lateral' | 'lift'>, slots: readonly Pick<Airframe, 'back' | 'right' | 'up' | 'type'>[], tau: number, fn: (i: number, e: number, n: number, h: number, heading: number, bank: number) => void): void {
    const p = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, kappa: 0, bank: 0 };
    const s0 = track.entry - PASS_SPEED * WARN_S;
    slots.forEach((a, i) => {
      const s = s0 + PASS_SPEED * tau - a.back;
      if (s < 0 || s >= track.length) return;
      track.at(s, p);
      const right = f.lateral + a.right;
      const bank = p.bank;
      fn(i, p.e + right * Math.cos(p.heading), p.n - right * Math.sin(p.heading), p.h + f.lift + a.up, p.heading, bank);
    });
  }
}
