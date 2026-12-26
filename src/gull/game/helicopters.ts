/**
 * Round "helicopters" (owner, 14 Dec 2026: "I want to add historically accurate Russian helicopters to the air
 * traffic"): the Air Regiment's helicopters on the river. A MoverDriver ('helicopters', src/gull/game/movers.ts) beside
 * the jets (jets.ts): deterministic, DOM-free, three.js-free, stepped at 60 Hz, every choice drawn from its own seeded
 * Rng.
 *
 * - **The machines.** The three a garrison of June 1967 would have had (HELI_TYPES; docs/1967/helicopters.md): the
 *   piston-engined transport that was the Soviet forces' ordinary helicopter, the very large turbine one, and the
 *   Navy's small two-seater with two rotors on one mast and no tail rotor. One at a time.
 * - **The visit.** It comes along the river's line (RIVER_LINE: the jets' track in plan, 40 m higher), from up-river or
 *   from the sea by the seed, slows, and stands in the air over one of the river's stations (HELI_STATIONS: open
 *   water, its wheels HOVER_CLEAR over the ceiling every masthead is kept under) for half a minute, turning its nose
 *   about; then it goes on the way it was going. Nothing of it is solid: its shape is empty, like an aircraft's.
 * - **The schedule.** A file's policy (HELI_POLICY) says when the first may come and how long between, on a clock that
 *   only runs while the mission allows it (`allowed`: in play, not in a file's lessons, no jets about).
 * - **The risk.** Each step the gull is looked for in two places: among the blades or against the body (struck: once
 *   a visit, and the machine goes home), and in the column of air under the rotor (the downwash: said every
 *   WASH_EVERY seconds while the gull is in it). The driver only says so (a HeliEvent); the mission decides what that
 *   does to a gull on its feet, afloat or tumbling (HelicoptersPlay, helicoptersPlay.ts).
 */
import { MAST_CEILING_ODN } from './fleet67';
import { RiverTrack } from './jets';
import { Mover, type MoverContext, type MoverDriver } from './movers';
import { Rng } from './rng';
import type { V3 } from './world';

// ------------------------------------------------------------------ the machines

export type HeliTypeId = 'mi4' | 'mi6' | 'ka15';

/**
 * What a helicopter is, as drawn and as dangerous (docs/1967/helicopters.md has each figure's source). The pose's
 * point is on the rotor's axis at the middle of the body's height. A tail rotor turns clear of the main rotor's
 * sweep, which says where the rotor's axis is along the body: a quarter of the way back on the transport, a third on
 * the heavy.
 */
export interface HeliType {
  id: HeliTypeId;
  /** What the Section calls it. */
  name: string;
  /** The body's length and the machine's height on its wheels (m). */
  length: number;
  height: number;
  /** The main rotor's diameter (m), its blades, and how many rotors turn on the mast (2: one over the other). */
  rotor: number;
  blades: number;
  rotors: 1 | 2;
  /** From the pose's point up to the plane the blades turn in, and down to the wheels (m). */
  rotorUp: number;
  belly: number;
  /** The body ahead of the rotor's axis and behind it (to the end of the tail), and half its width (m). */
  nose: number;
  tail: number;
  halfWidth: number;
  /** Half the depth of the air the blades sweep (m): one rotor's flapping, or a pair. */
  slab: number;
  /** How fast it is flown along the river here (m/s), and how hard it blows (1: the transport). */
  cruise: number;
  blow: number;
  /** Turns of the rotor a second: a blade tip at about 200 m/s (an estimate; drawn, and heard). */
  revs: number;
}

export const HELI_TYPES: Readonly<Record<HeliTypeId, HeliType>> = {
  // The transport: a radial engine in the nose under the cockpit, four blades, a long boom with a three-bladed tail rotor.
  mi4: { id: 'mi4', name: 'transport helicopter', length: 16.8, height: 4.4, rotor: 21, blades: 4, rotors: 1, rotorUp: 2.2, belly: 2.0, nose: 4.0, tail: 12.8, halfWidth: 1.0, slab: 0.9, cruise: 38, blow: 1, revs: 3.0 },
  // The heavy: two turbines over a cabin the size of a railway carriage, five blades 35 m across, wings.
  mi6: { id: 'mi6', name: 'heavy helicopter', length: 33.18, height: 9.16, rotor: 35, blades: 5, rotors: 1, rotorUp: 4.5, belly: 4.4, nose: 11.0, tail: 22.2, halfWidth: 1.6, slab: 1.2, cruise: 42, blow: 1.5, revs: 2.0 },
  // The Navy's: two seats in a glazed cabin, two three-bladed rotors on one mast, twin fins and no tail rotor.
  ka15: { id: 'ka15', name: 'small naval helicopter', length: 6.26, height: 3.35, rotor: 9.96, blades: 3, rotors: 2, rotorUp: 1.4, belly: 1.5, nose: 2.2, tail: 4.1, halfWidth: 0.7, slab: 0.9, cruise: 32, blow: 0.45, revs: 5.5 },
};

/** A hovering machine's wheels are this far over the ceiling every masthead is kept under (m; fleet67.ts). */
export const HOVER_CLEAR = 10;
/** The height of a machine's pose in the hover (m ODN). */
export const hoverH = (t: HeliType): number => MAST_CEILING_ODN + HOVER_CLEAR + t.belly;

/** Slowing into the hover and gathering way out of it (m/s²). */
export const DECEL = 2.0;
export const ACCEL = 1.8;
/** It comes to its station at this speed and stops there (m/s). */
const CRAWL = 0.4;
/** A visit begins and ends this far along the river from its station (m): out of sight, or nearly. */
export const START_M = 1800;
/** It has arrived (the mission is told) when it is this far from its station (m). */
export const ARRIVE_M = 900;
/** The most it banks in a bend and the fastest its nose comes up or down (rad, rad/s). */
export const HELI_BANK = (25 * Math.PI) / 180;
const PITCH_RATE = (10 * Math.PI) / 180;
/** In the hover it turns its nose this far either way (rad), once round in its stay. */
const HOVER_YAW = (50 * Math.PI) / 180;

/** A gull is struck within this of the blades' sweep or the body (m: its own half-span). */
export const GULL_PAD = 0.7;
/** The downwash: the column under the rotor is this much wider than the rotor (m), and at most this deep (m). */
export const WASH_PAD = 3;
export const WASH_DEPTH = 45;
/** A gull in the column is said to be every this many seconds. */
export const WASH_EVERY = 0.4;

// ------------------------------------------------------------------ the river

/**
 * The river's line for a helicopter: the jets' track in plan (jets.ts RIVER_PATH), from up-river to the sea, at a
 * height (m ODN) 40 m over theirs through the harbour: over every hill's shoulder up-river, and over the jets' own
 * band if one should ever come (none does while a helicopter is about: HelicoptersPlay.about, JetsPlay.allowed).
 */
export const RIVER_LINE: readonly (readonly [number, number, number])[] = [
  [-560, 3100, 190],
  [-425, 2780, 165],
  [-400, 2450, 140],
  [-455, 2080, 120],
  [-440, 1760, 104],
  [-300, 1500, 92],
  [-140, 1260, 86],
  [-40, 1040, 84],
  [-5, 780, 84],
  [-25, 460, 84],
  [-90, 200, 84],
  [-135, 10, 84],
  [-95, -150, 84],
  [60, -300, 84],
  [270, -420, 86],
  [480, -540, 90],
  [680, -690, 100],
  [860, -880, 115],
  [1000, -1120, 140],
  [1160, -1420, 190],
  [1320, -1800, 260],
];

export type StationId = 'embankment' | 'kingswear' | 'sandquay' | 'castle';

/**
 * Where a helicopter stands in the air: open water each, 55 m and more from any shore (tests/gull/helicopters.test.ts
 * holds every one clear of everything the grids and the scenery hold). Off the Embankment abreast of the Boat Float;
 * off Kingswear's station; off Sandquay and the boom; between the castles.
 */
export const HELI_STATIONS: Readonly<Record<StationId, { e: number; n: number; what: string }>> = {
  embankment: { e: -165, n: 360, what: 'off the Embankment' },
  kingswear: { e: -75, n: 130, what: 'off Kingswear station' },
  sandquay: { e: -110, n: 1130, what: 'off Sandquay' },
  castle: { e: 450, n: -530, what: 'between the castles' },
};

/** A line's point nearer than this to the station is left out of the way to it (m): the last leg is straight. */
const LEG_M = 260;

/** A visit's way, worked once for each station, direction and height. */
export interface HeliPlan {
  track: RiverTrack;
  /** Where along the track the visit begins, the hover is, and the visit ends (m). */
  sStart: number;
  sHover: number;
  sEnd: number;
}

const PLANS = new Map<string, HeliPlan>();

/** The way to a station and on from it: down the river (from up-river to the sea) or up it. */
export function heliPlan(station: StationId, down: boolean, type: HeliType): HeliPlan {
  const key = `${station}:${down ? 'd' : 'u'}:${type.id}`;
  const had = PLANS.get(key);
  if (had) return had;
  const S = HELI_STATIONS[station];
  const line = down ? RIVER_LINE : [...RIVER_LINE].reverse();
  let k = 0;
  let best = Infinity;
  line.forEach((p, i) => {
    const d = Math.hypot(p[0] - S.e, p[1] - S.n);
    if (d < best) {
      best = d;
      k = i;
    }
  });
  const far = (p: readonly [number, number, number]) => Math.hypot(p[0] - S.e, p[1] - S.n) > LEG_M;
  const way = [...line.slice(0, k).filter(far), [S.e, S.n, hoverH(type)] as const, ...line.slice(k + 1).filter(far)];
  const track = new RiverTrack(way);
  let sHover = 0;
  best = Infinity;
  track.pts.forEach((p, i) => {
    const d = Math.hypot(p.e - S.e, p.n - S.n);
    if (d < best) {
      best = d;
      sHover = i * RiverTrack.STEP_M;
    }
  });
  const plan = { track, sHover, sStart: Math.max(0, sHover - START_M), sEnd: Math.min(track.length - RiverTrack.STEP_M, sHover + START_M) };
  PLANS.set(key, plan);
  return plan;
}

// ------------------------------------------------------------------ the schedule

/** When a file's helicopters come: the first, `first` seconds (a range) into play; then one every `every` seconds. */
export interface HeliPolicy {
  first: [number, number];
  every: [number, number];
  /** At most this many visits in the file. */
  most: number;
  /** The chances of the transport, the heavy and the Navy's small one (they sum to 1). */
  types: [number, number, number];
  /** The stations it may stand at. */
  stations: readonly StationId[];
}

/**
 * The files' policies. As the jets': none in File 2 (the parade is the file), File 5 (the mist) or File 6 (the gale).
 * A file's own ground is kept from under it: File 3 plays at the Boat Float, so its visitor stands off Kingswear;
 * File 4 at Sandquay, so nothing stands there that night.
 */
export const HELI_POLICY: Readonly<Record<string, HeliPolicy | undefined>> = {
  m1: { first: [150, 240], every: [280, 400], most: 1, types: [0.7, 0.1, 0.2], stations: ['kingswear', 'embankment'] },
  m3: { first: [170, 280], every: [300, 420], most: 1, types: [0.7, 0.1, 0.2], stations: ['kingswear'] },
  m4: { first: [170, 280], every: [300, 420], most: 1, types: [0.75, 0.25, 0], stations: ['embankment', 'kingswear'] },
  // (File 9) Sent for, not scheduled: the mission says when (Mission9.send); its lamp is one of the file's lights.
  m9: { first: [9e5, 9e5], every: [9e5, 9e5], most: 1, types: [1, 0, 0], stations: ['castle'] },
  free: { first: [70, 170], every: [200, 330], most: 99, types: [0.55, 0.2, 0.25], stations: ['embankment', 'kingswear', 'sandquay', 'castle'] },
};

export type HeliPhase = 'in' | 'hover' | 'out';

export interface HeliFlight {
  /** Its number in the file (1, 2…). */
  n: number;
  type: HeliType;
  /** The two-digit number on its boom. */
  number: string;
  station: StationId;
  /** Down the river (from up-river to the sea), or up it. */
  down: boolean;
  plan: HeliPlan;
  phase: HeliPhase;
  /** Where along its track it is (m), and how fast (m/s). */
  s: number;
  v: number;
  /** How long it stands (s), how long it has stood, and which way it first turns its nose (±1). */
  dwell: number;
  hoverT: number;
  turn: number;
  /** A gull met its blades: it goes home at once, climbing (m climbed so far). */
  struck: boolean;
  climb: number;
  /** The mission has been told it is here. */
  arrived: boolean;
  /** Seconds since the gull was last said to be in its downwash. */
  washIn: number;
}

/** Something a helicopter says to the mission (Mission.stepMovers passes it to HelicoptersPlay). */
export type HeliEvent =
  /** It is `ARRIVE_M` from its station and coming. */
  | { type: 'heli', what: 'arrive'; at: V3; mover: string; kind: HeliTypeId; station: StationId }
  /** It has come to a stand over its station. */
  | { type: 'heli'; what: 'hover'; at: V3; mover: string; kind: HeliTypeId; station: StationId }
  /** The gull is among its blades or against its body: `dir` the way the gull is thrown (unit). */
  | { type: 'heli'; what: 'strike'; at: V3; mover: string; dir: V3 }
  /** The gull is in the column under its rotor: `away` from the axis (unit, in plan), `close` 0 (the edge) to 1. */
  | { type: 'heli'; what: 'wash'; at: V3; mover: string; away: V3; close: number; blow: number }
  /** It is leaving its station (its stay is over, or it met a gull). */
  | { type: 'heli'; what: 'leave'; at: V3; mover: string; struck: boolean }
  /** It has gone. */
  | { type: 'heli'; what: 'gone'; at: V3; mover: string };

/** Numbers painted on the booms: two digits. */
const NUMBERS = ['03', '09', '14', '18', '23', '27', '32', '39', '41', '46', '52', '58', '63', '67', '71', '78', '84', '95'];

const G = 9.81;

export class Helicopters implements MoverDriver {
  readonly name = 'helicopters';
  /** One machine, reused for every visit. */
  readonly movers: Mover[];
  /** The mission's say-so: a new visit may begin (in play, not in a file's lessons, no jets about). One begun goes on. */
  allowed = false;
  /** The file's policy (undefined: no visits). */
  policy: HeliPolicy | undefined;
  /** The visit about now, and every visit so far this file (for the tests and the review). */
  flight: HeliFlight | undefined;
  readonly flights: HeliFlight[] = [];
  /** The schedule's own clock (s): runs only while `allowed`. The next visit is due at `nextAt` on it. */
  clock = 0;
  nextAt = Infinity;
  private rng = new Rng(1);
  private pitch = 0;
  private bank = 0;
  private readonly p = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, kappa: 0, bank: 0 };

  constructor() {
    const shape = { boxes: [], posts: [] };
    this.movers = [new Mover({ id: 'heli-0', kind: 'helicopter', shape, tag: 'heli', sight: false, group: 'helicopters' })];
    this.movers[0]!.active = false;
  }

  get mover(): Mover {
    return this.movers[0]!;
  }

  /** A new file: its policy (by id) and its seed decide every visit. Nothing is about until the first is due. */
  reset(fileId: string, seed: number): void {
    this.policy = HELI_POLICY[fileId];
    this.rng = new Rng(((seed >>> 0) ^ 0x4e11c0) >>> 0 || 1);
    this.clock = 0;
    this.flight = undefined;
    this.flights.length = 0;
    this.mover.active = false;
    this.nextAt = this.policy ? this.rng.range(this.policy.first[0], this.policy.first[1]) : Infinity;
  }

  /** Seconds until the next visit begins, on the schedule's clock (Infinity: none to come). */
  get dueIn(): number {
    return this.flight ? 0 : this.nextAt - this.clock;
  }

  /** Begin a visit now (the schedule does; a test may, and may say which machine, where and which way). */
  begin(ctx: Pick<MoverContext, 't' | 'emit'>, want: { type?: HeliTypeId; station?: StationId; down?: boolean; dwell?: number } = {}): HeliFlight {
    const r = this.rng;
    const pol = this.policy ?? HELI_POLICY['free']!;
    // Every draw is made whatever is asked for, so that a test's choice leaves the seed's later visits as they were.
    const u = r.next();
    const drawn: HeliTypeId = u < pol.types[0] ? 'mi4' : u < pol.types[0] + pol.types[1] ? 'mi6' : 'ka15';
    const where = pol.stations[Math.floor(r.next() * pol.stations.length)]!;
    const down = r.next() < 0.5;
    const dwell = r.range(24, 40);
    const number = NUMBERS[Math.floor(r.next() * NUMBERS.length)]!;
    const turn = r.next() < 0.5 ? -1 : 1;
    const type = HELI_TYPES[want.type ?? drawn];
    const station = want.station ?? where;
    const plan = heliPlan(station, want.down ?? down, type);
    const f: HeliFlight = { n: this.flights.length + 1, type, number, station, down: want.down ?? down, plan, phase: 'in', s: plan.sStart, v: type.cruise, dwell: want.dwell ?? dwell, hoverT: 0, turn, struck: false, climb: 0, arrived: false, washIn: WASH_EVERY };
    this.flight = f;
    this.flights.push(f);
    this.pitch = 0;
    this.bank = 0;
    this.mover.data = { type: type.id, number, station };
    this.place(0, true);
    void ctx;
    return f;
  }

  step(dt: number, ctx: MoverContext): void {
    const f = this.flight;
    if (!f) {
      if (this.allowed && this.policy) {
        this.clock += dt;
        if (this.clock >= this.nextAt && this.flights.length < this.policy.most) this.begin(ctx);
      }
      return;
    }
    const m = this.mover;
    const at = () => ({ e: m.pose.e, n: m.pose.n, h: m.pose.h });
    const v0 = f.v;
    if (f.phase === 'in') {
      const left = f.plan.sHover - f.s;
      // Down the curve that stops it over its station at one rate: v² = 2·DECEL·left, and the last of it at a crawl.
      f.v = Math.min(f.type.cruise, f.v + ACCEL * dt, Math.sqrt(2 * DECEL * Math.max(0, left) + CRAWL * CRAWL));
      f.s = Math.min(f.plan.sHover, f.s + f.v * dt);
      if (!f.arrived && left <= ARRIVE_M) {
        f.arrived = true;
        ctx.emit({ type: 'heli', what: 'arrive', at: at(), mover: m.id, kind: f.type.id, station: f.station });
      }
      if (f.plan.sHover - f.s <= 0.02) {
        f.phase = 'hover';
        f.v = 0;
        f.hoverT = 0;
        ctx.emit({ type: 'heli', what: 'hover', at: at(), mover: m.id, kind: f.type.id, station: f.station });
      }
    } else if (f.phase === 'hover') {
      f.hoverT += dt;
      if (f.hoverT >= f.dwell) {
        f.phase = 'out';
        ctx.emit({ type: 'heli', what: 'leave', at: at(), mover: m.id, struck: false });
      }
    } else {
      f.v = Math.min(f.type.cruise, f.v + ACCEL * dt);
      f.s += f.v * dt;
      // Struck: it climbs for home as it goes, 3 m/s.
      if (f.struck) f.climb = Math.min(80, f.climb + 3 * dt);
      if (f.s >= f.plan.sEnd) {
        ctx.emit({ type: 'heli', what: 'gone', at: at(), mover: m.id });
        m.active = false;
        this.flight = undefined;
        const pol = this.policy;
        this.nextAt = pol ? this.clock + this.rng.range(pol.every[0], pol.every[1]) : Infinity;
        return;
      }
    }
    // Its attitude: nose down as it gathers way and up as it slows, a little down in the cruise; banked into a bend.
    const acc = dt > 0 ? (f.v - v0) / dt : 0;
    const wantPitch = -Math.atan2(acc, G) - 0.05 * (f.v / f.type.cruise);
    this.pitch += Math.max(-PITCH_RATE * dt, Math.min(PITCH_RATE * dt, wantPitch - this.pitch));
    this.place(dt, false);
    const g = ctx.gull;
    if (g) this.meet(f, g.pos, dt, ctx);
  }

  /** Put the machine where its visit has it. */
  private place(dt: number, fresh: boolean): void {
    const f = this.flight!;
    const m = this.mover;
    const p = f.plan.track.at(f.s, this.p);
    let heading = p.heading;
    let h = p.h + f.climb;
    let sway = 0;
    if (f.phase === 'hover') {
      // Standing: its nose comes round one way and the other, it rises and falls a hand, and rocks.
      const x = f.hoverT / f.dwell;
      heading += f.turn * HOVER_YAW * Math.sin(x * Math.PI * 2);
      h += 0.35 * Math.sin(f.hoverT * 1.2);
      sway = 0.03 * Math.sin(f.hoverT * 0.9 + 1);
    }
    const want = Math.max(-HELI_BANK, Math.min(HELI_BANK, Math.atan((f.v * f.v * p.kappa) / G)));
    this.bank += (want - this.bank) * Math.min(1, dt * 1.5);
    if (fresh) this.bank = want;
    // Right wing down for a right turn: the pose's roll is right side up, so negative (as the jets').
    const roll = -this.bank + sway;
    if (fresh || !m.active) {
      m.active = true;
      m.teleport(p.e, p.n, h, heading, this.pitch, roll);
    } else m.place(p.e, p.n, h, heading, this.pitch, roll);
  }

  /** The machine and the gull this step: among the blades or against the body, or in the column under the rotor. */
  private meet(f: HeliFlight, gp: V3, dt: number, ctx: MoverContext): void {
    f.washIn += dt;
    if (f.struck) return;
    const m = this.mover;
    const q = m.pose;
    const t = f.type;
    const de = gp.e - q.e;
    const dn = gp.n - q.n;
    const dh = gp.h - q.h;
    const r = Math.hypot(de, dn);
    const R = t.rotor / 2;
    // Beyond everything it is and blows: nothing to work out.
    if (r > Math.max(R + WASH_PAD, t.tail + GULL_PAD + 1)) return;
    const sh = Math.sin(q.heading);
    const ch = Math.cos(q.heading);
    const along = de * sh + dn * ch;
    const across = de * ch - dn * sh;
    const inDisc = r <= R + GULL_PAD && Math.abs(dh - t.rotorUp) <= t.slab + 0.3;
    const inBody = along <= t.nose + GULL_PAD && along >= -(t.tail + GULL_PAD) && Math.abs(across) <= t.halfWidth + GULL_PAD && dh <= t.rotorUp && dh >= -(t.belly + 0.4);
    // Away from the rotor's axis (or, on the axis, off to its right).
    const away = r > 0.3 ? { e: de / r, n: dn / r, h: 0 } : { e: ch, n: -sh, h: 0 };
    if (inDisc || inBody) {
      f.struck = true;
      const l = Math.hypot(1, 0.25);
      ctx.emit({ type: 'heli', what: 'strike', at: { e: gp.e, n: gp.n, h: gp.h }, mover: m.id, dir: { e: away.e / l, n: away.n / l, h: -0.25 / l } });
      if (f.phase !== 'out') {
        f.phase = 'out';
        ctx.emit({ type: 'heli', what: 'leave', at: { e: q.e, n: q.n, h: q.h }, mover: m.id, struck: true });
      }
      return;
    }
    // The downwash: under the blades, as far down as the water, WASH_DEPTH at most.
    const below = t.rotorUp - dh;
    const depth = Math.min(WASH_DEPTH, q.h + t.rotorUp - ctx.waterLevel);
    if (r <= R + WASH_PAD && below > t.slab + 0.3 && below <= depth && f.washIn >= WASH_EVERY) {
      f.washIn = 0;
      const k = r / (R + WASH_PAD);
      const close = Math.max(0, (1 - below / Math.max(1, depth)) * (1 - 0.6 * k * k));
      ctx.emit({ type: 'heli', what: 'wash', at: { e: gp.e, n: gp.n, h: gp.h }, mover: m.id, away, close, blow: t.blow });
    }
  }

  /** The rotor's plane now (m ODN), and how deep the column under it blows (m): for the view's spray and the tests. */
  column(waterLevel: number): { top: number; depth: number; radius: number } | undefined {
    const f = this.flight;
    if (!f || !this.mover.active) return undefined;
    const top = this.mover.pose.h + f.type.rotorUp;
    return { top, depth: Math.min(WASH_DEPTH, top - waterLevel), radius: f.type.rotor / 2 + WASH_PAD };
  }
}
