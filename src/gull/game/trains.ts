/**
 * Round "trains" (owner, 10 Dec 2026: "I also need train movement for a provincial station"): British Rail's
 * Kingswear branch in June 1967, as a driver on the movers' home (./movers.ts). Research and what is assumed:
 * docs/1967/kingswear-trains.md.
 *
 * One service works the branch, as the shuttle from Paignton did after April 1966: it comes out of Greenway tunnel,
 * runs down the river's bank past Britannia Crossing (whose gates close for it), slows past the home signal into
 * platform 1, stands with its doors open, and goes back the way it came, into the tunnel, where the player cannot
 * follow; after a short while it comes out again. Two trains in three are a three-car diesel unit, which simply changes
 * ends; every third is a through train behind a diesel-hydraulic, whose engine is released by the crossover near the
 * buffers and runs round its coaches by the release road and the Hoodown siding before it takes them away.
 *
 * The timetable is compressed for play (E): a train every quarter of an hour or so, where June 1967 had about one an
 * hour. Every one of them is the 10.15.
 *
 * Everything here is deterministic and DOM-free: a state stepped at 60 Hz from the file's seed (`reset`), with the
 * gull read from the step's context. It brakes and sounds its horn for a gull on the rails ahead and, if the gull stays,
 * comes on at walking pace (the movers' home puts a gull it would pin up into the air: Mission.freeFromMovers). It obeys
 * its signals and the crossing's gates, which it works itself, as the signalman and the crossing keeper would.
 *
 * Frame: metres east and north of the Royal Dart Yacht Club, heights m ODN. `s` runs along a path; on the main line
 * from the buffers of platform 1 (s = 0) north, by the river, through the tunnel to the edge of the map.
 */
import { Mover, type MoverContext, type MoverDriver } from './movers';
import { Rng } from './rng';
import { shapeFromData, type Shape, type ShapeData } from './scenery';
import { aboard, carShape, doorShape, isCar, type CarKind } from './carriage';

export type Pt = readonly [number, number];

/** The kinds of stock: a unit's driving motor car and its trailer, the engine, Mark 1 coaches in two liveries, a full brake (parcels van). */
export type StockKind = 'dmu-motor' | 'dmu-trailer' | 'loco' | 'coach-maroon' | 'coach-bg' | 'van';

/**
 * Each kind's length over buffers and half the distance between its bogie centres (m): a Mark 1 coach and a suburban
 * unit's car are 64 ft 6 in over body on bogies 46 ft 6 in apart; the engine is a Warship-type diesel-hydraulic of
 * 60 ft (E, the classes' published figures as generally quoted).
 */
export const STOCK: Readonly<Record<StockKind, { len: number; half: number }>> = {
  'dmu-motor': { len: 20.4, half: 7.1 },
  'dmu-trailer': { len: 20.4, half: 7.1 },
  loco: { len: 18.3, half: 4.9 },
  'coach-maroon': { len: 20.4, half: 7.1 },
  'coach-bg': { len: 20.4, half: 7.1 },
  van: { len: 20.4, half: 7.1 },
};

/** A formation: the vehicles from the end that leads into Kingswear; `flip` turns a car end for end. */
export type Formation = readonly { kind: StockKind; flip?: boolean }[];

/** A three-car suburban unit: driving motor, trailer, driving motor (the far one turned, its cab outwards). */
export const DMU: Formation = [{ kind: 'dmu-motor' }, { kind: 'dmu-trailer' }, { kind: 'dmu-motor', flip: true }];
/** The through train: the engine, five Mark 1 coaches in the two liveries of the summer of 1967, a full brake at the back. */
export const THROUGH: Formation = [{ kind: 'loco' }, { kind: 'coach-maroon' }, { kind: 'coach-bg' }, { kind: 'coach-maroon' }, { kind: 'coach-maroon' }, { kind: 'coach-bg' }, { kind: 'van' }];

/** What the trains are given: the lines (from the track plan), the drawn rail top, the signals and the crossing. */
export interface TrainsInput {
  /** The running line from platform 1's buffers to the edge of the map (src/sim/env/railway.ts Railway.main), and its tunnels (s from, s to). */
  main: { pts: readonly Pt[]; tunnels: readonly (readonly [number, number])[] };
  /** The roads of the run-round (src/render/layout67/kingswearTrack.ts), each from its buffer or station end outwards. */
  roads: { crossover: readonly Pt[]; release: readonly Pt[]; overBridge: readonly Pt[]; hoodown: readonly Pt[] };
  /** The rail top as drawn (m ODN) at a point on any of these lines. */
  railTop: (e: number, n: number) => number;
  /** The ground (m ODN), for the crossing's gates. */
  ground: (e: number, n: number) => number;
  /** The signals that govern the moves (kingswearTrack SIGNALS): where, and the bearing a driver who reads it travels. */
  signals: readonly { id: string; e: number; n: number; facing: number }[];
  /** The level crossing: where, the road's bearing across it (rad) and its width (m). */
  crossing: { e: number; n: number; roadBearing: number; width: number };
  /** Each kind's shape, measured from the drawn model (src/gull/game/moverShapes.json `stock`). */
  shapes: Readonly<Record<string, ShapeData>>;
  /** handoff: (goods) The goods yard's roads (./goodsYard.ts), each from its station end. */
  yard?: { wharfRoad: readonly Pt[]; wharf: readonly Pt[]; wharfSide: readonly Pt[] };
}

/** Line speeds (m/s, E): 10 mph in the station and its throat, 25 mph along the river and over the crossing, 40 mph beyond. */
const SPEED = { station: 4.47, river: 11.18, line: 17.88, shunt: 3.0, creep: 0.8 } as const;
/** Where (s on the main line) each limit ends going outwards. */
const LIMIT_AT = { station: 430, river: 1520 } as const;
/** Acceleration and the braking planned with (m/s²): a unit gets away at about 0.4; a loaded through train less. */
const ACCEL = 0.35;
const BRAKE = 0.45;
/** The unit's stop mark: its cab this far short of the buffers (m, E). */
export const DMU_STOP = 3;
/** How far a train stops short of a signal at danger, or of the crossing with its gates not yet across the road (m). */
const SIGNAL_GAP = 8;
const CROSSING_GAP = 30;
/** How long things take (s, E). */
export const TIMES = {
  away: 90,
  dmuStand: 150,
  throughStand: 40,
  release: 8,
  turn: 8,
  couple: 15,
  throughStand2: 50,
  /** Before the off: the starter comes off, the doors are shut, the guard blows his whistle. */
  starterBefore: 14,
  doorsBefore: 9,
  whistleBefore: 5,
  doorsOpenAfter: 4,
} as const;
/** The gates swing across in this long (s). */
const GATE_SWING_S = 7;
/** A signal's arm goes off or on in this long (s). */
const ARM_S = 1.5;
/** A gull on the rails: looked for this far ahead (m, beyond the room to stop), stopped for this far short (m). */
const GULL_LOOK = 45;
const GULL_GAP = 4;
/** After this long stopped for a gull (s), the horn again every HORN_EVERY; after GULL_PATIENCE the train comes on at a walk. */
const HORN_EVERY = 6;
const GULL_PATIENCE = 9;
/** Rail joints: 60 ft rails (m); heard within this of the gull (m). */
const RAIL_LEN = 18.29;
const JOINTS_HEARD = 260;

/** A polyline with its length along, and the drawn rail top sampled every metre. */
export class RailPath {
  readonly pts: Pt[];
  readonly cum: number[];
  readonly len: number;
  private readonly tops: Float32Array;

  constructor(pts: readonly Pt[], top: (e: number, n: number) => number) {
    this.pts = pts.map((p) => [p[0], p[1]] as const);
    this.cum = [0];
    for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1]! + Math.hypot(this.pts[i]![0] - this.pts[i - 1]![0], this.pts[i]![1] - this.pts[i - 1]![1]));
    this.len = this.cum[this.cum.length - 1]!;
    this.tops = new Float32Array(Math.ceil(this.len) + 2);
    for (let i = 0; i < this.tops.length; i++) {
      const p = this.at(i);
      this.tops[i] = top(p.e, p.n);
    }
  }

  /** The point s m along (clamped), and the unit vector along it (towards greater s). */
  at(s: number): { e: number; n: number; ue: number; un: number } {
    const x = Math.max(0, Math.min(this.len, s));
    let lo = 0;
    let hi = this.cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid]! <= x) lo = mid;
      else hi = mid;
    }
    const seg = this.cum[hi]! - this.cum[lo]! || 1;
    const f = (x - this.cum[lo]!) / seg;
    const [e0, n0] = this.pts[lo]!;
    const [e1, n1] = this.pts[hi]!;
    return { e: e0 + (e1 - e0) * f, n: n0 + (n1 - n0) * f, ue: (e1 - e0) / seg, un: (n1 - n0) / seg };
  }

  /** The rail top (m ODN) s m along. */
  top(s: number): number {
    const x = Math.max(0, Math.min(this.tops.length - 1.001, s));
    const i = Math.floor(x);
    return this.tops[i]! + (this.tops[i + 1]! - this.tops[i]!) * (x - i);
  }

  /** handoff: (goods) Even out the rail top over `w` m each way: two roads' profiles meet with a step of up to 0.1 m. */
  even(w: number): this {
    const was = this.tops.slice();
    for (let i = 0; i < was.length; i++) {
      let sum = 0;
      let c = 0;
      for (let k = Math.max(0, i - w); k <= Math.min(was.length - 1, i + w); k++) {
        sum += was[k]!;
        c++;
      }
      this.tops[i] = sum / c;
    }
    return this;
  }

  /** The nearest point's s, and how far (e, n) is from the line. */
  project(e: number, n: number): { s: number; d: number } {
    let best = { s: 0, d: Infinity };
    for (let i = 1; i < this.pts.length; i++) {
      const [ae, an] = this.pts[i - 1]!;
      const [be, bn] = this.pts[i]!;
      const de = be - ae;
      const dn = bn - an;
      const L2 = de * de + dn * dn;
      const t = L2 > 0 ? Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / L2)) : 0;
      const d = Math.hypot(e - ae - de * t, n - an - dn * t);
      if (d < best.d) best = { s: this.cum[i - 1]! + t * Math.sqrt(L2), d };
    }
    return best;
  }
}

/** The part of a polyline from the point nearest `a` to the point nearest `b`, in that order. */
export function cut(line: readonly Pt[], a: Pt, b: Pt): Pt[] {
  const p = new RailPath(line, () => 0);
  const sa = p.project(a[0], a[1]).s;
  const sb = p.project(b[0], b[1]).s;
  const out: Pt[] = [];
  const at = (s: number): Pt => {
    const q = p.at(s);
    return [q.e, q.n];
  };
  out.push(at(sa));
  if (sb >= sa) {
    for (let i = 0; i < p.pts.length; i++) if (p.cum[i]! > sa + 0.01 && p.cum[i]! < sb - 0.01) out.push(p.pts[i]!);
  } else {
    for (let i = p.pts.length - 1; i >= 0; i--) if (p.cum[i]! < sa - 0.01 && p.cum[i]! > sb + 0.01) out.push(p.pts[i]!);
  }
  out.push(at(sb));
  return out;
}

/** Polylines end to end (a point shared at a join is kept once). */
export function join(...parts: readonly (readonly Pt[])[]): Pt[] {
  const out: Pt[] = [];
  for (const part of parts) {
    for (const p of part) {
      const last = out[out.length - 1];
      if (last && Math.hypot(last[0] - p[0], last[1] - p[1]) < 0.05) continue;
      out.push(p);
    }
  }
  return out;
}

/** Vehicles coupled together on one path: `head` is the s of vehicle 0's outer end; the others lie towards −facing from it. */
interface Rake {
  path: RailPath;
  head: number;
  /** +1: vehicle 0 is at the rake's greatest s (it leads going +s); −1: at its least. */
  facing: 1 | -1;
  cars: { kind: StockKind; flip: boolean; mover: Mover }[];
  /** Speed (m/s, ≥ 0) and the way it is going along the path (+1, −1). */
  v: number;
  way: 1 | -1;
}

export type Leg = 'away' | 'in' | 'stand' | 'release' | 'draw' | 'turn-1' | 'rr-out' | 'turn-2' | 'rr-back' | 'couple' | 'stand2' | 'out';

/** A signal's place on a path and the way along it of the moves it governs. */
interface SignalOn {
  id: string;
  s: number;
  way: 1 | -1;
}

/** What the station's people need of a call (agent "people"): the doors, and who gets out and in. */
export interface PlatformCall {
  doorsOpen: boolean;
  alighting: number;
  boarding: number;
  /** Where on the platform they wait (the middle of the standing train, beside it). */
  at: { e: number; n: number; h: number };
}

const GATE_LEN = 6.6;
/**
 * Platform 1 is to the right of the running line going out from the buffers (+1), so a vehicle whose nose points out
 * has it on its +x side and one whose nose points at the buffers on its −x (tests/gull/carriage.test.ts holds the
 * open doorways to the platform's side on the real town).
 */
const PLATFORM_SIDE = 1;
/** A door swings open or shut in this long (s): for the drawing; a doorway is solid until its doors are open. */
const DOOR_SWING_S = 0.9;

/** The level crossing's gate, hinged at its post: a box in its own frame along −z from the hinge (Mover's bow). */
function gateShape(len: number): Shape {
  return { boxes: [{ x0: -0.07, x1: 0.07, z0: -len, z1: 0, y0: 0.18, y1: 1.32 }], posts: [{ x: 0, z: 0, y0: 0, y1: 1.6, r: 0.13 }] };
}

export class Trains implements MoverDriver {
  readonly name = 'trains';
  readonly movers: Mover[] = [];
  /** The running line, from platform 1's buffers north to the edge of the map. */
  readonly main: RailPath;
  /** The engine's way round: over the crossover, up the release road and the second road over the bridge into the Hoodown siding. */
  readonly rrOut: RailPath;
  /** And back: down the Hoodown siding to the running line and in along it to its coaches. */
  readonly rrBack: RailPath;
  /** The vehicles (one mover each, by kind; more than any train needs of each kind). */
  private readonly pool = new Map<StockKind, Mover[]>();
  /** The crossing's two gates. */
  readonly gates: Mover[] = [];
  /** How far across the road the gates are: 0 open to the road, 1 across it (closed to the road, open to the rail). */
  gate = 0;
  /** Each signal's arm: 0 on (danger), 1 off (clear). */
  readonly arms: Record<string, number> = {};
  /** Where each signal stands (s on the main line) and the way of the moves it governs. */
  readonly signalsOnMain: SignalOn[];
  private readonly signalsOnBack: SignalOn[];
  private readonly want: Record<string, boolean> = {};
  /** The crossing (s on the main line), the tunnel (s from, s to), the crossover's points on the main line (s). */
  readonly crossingS: number;
  readonly tunnel: readonly [number, number];
  readonly pointS: number;
  /** Where a through train's front stops (s): its first coach clear of the crossover; and where its engine draws up to. */
  readonly throughStop: number;
  readonly drawTo: number;
  private readonly hinge: { e: number; n: number; closed: number; open: number }[] = [];
  /** The gates' length (m): the road's width along the rails. */
  readonly gateLen: number;

  /** The state: which leg, how long in it, which train (count of trains since the file began). */
  leg: Leg = 'away';
  legT = 0;
  train = 0;
  formation: Formation = DMU;
  /** The train (or its coaches, while the engine runs round) and, in the run-round, the engine alone. */
  rake?: Rake;
  engine?: Rake;
  /** Seconds stopped for a gull, horns sounded, and whether it has given up waiting (comes on at a walk). */
  gullWait = 0;
  horns = 0;
  /** What it said this file (Mother's line is said once). */
  private said = false;
  /** Rail joints: distance run since the last (m). */
  private joint = 0;
  private callNow: PlatformCall | undefined;
  /**
   * (O-46) A passenger vehicle's doors: two movers a vehicle, the leaves of its −x and of its +x side, solid while
   * that side's doors are shut. The platform's side opens for a call (`callNow.doorsOpen`); the other never does.
   */
  private readonly doorsOf = new Map<Mover, readonly [Mover, Mover]>();
  /** How far open the platform side's doors are drawn (0 shut to 1 open). */
  ajar = 0;
  private rng = new Rng(1967);
  /** handoff: (goods) Somebody else's train wants the crossing's gates across the road too (./goodsYard.ts). It can only hold them shut longer. */
  alsoShut?: () => boolean;
  /** Each signal passed at danger (a test's tripwire; it never happens). */
  readonly spads: string[] = [];

  constructor(private readonly o: TrainsInput) {
    this.main = new RailPath(o.main.pts, o.railTop);
    const tun = o.main.tunnels[0];
    this.tunnel = tun ? [tun[0], tun[1]] : [this.main.len - 1, this.main.len];
    const r = o.roads;
    const cx0 = r.crossover[0]!;
    const cx1 = r.crossover[r.crossover.length - 1]!;
    const rel1 = r.release[r.release.length - 1]!;
    const ob1 = r.overBridge[r.overBridge.length - 1]!;
    const hood0 = r.hoodown[0]!;
    this.pointS = this.main.project(cx0[0], cx0[1]).s;
    // The fouling point: where the crossover lies 3.2 m from the platform road (a coach there would be struck).
    const crossPath = new RailPath(r.crossover, () => 0);
    let foul = this.pointS + 6;
    for (let s = 0; s < crossPath.len; s += 0.5) {
      const q = crossPath.at(s);
      const m = this.main.project(q.e, q.n);
      if (m.d >= 3.2) {
        foul = m.s;
        break;
      }
    }
    this.throughStop = foul + 2 - STOCK.loco.len;
    this.drawTo = this.pointS - 3 - STOCK.loco.len;
    // Out: from behind the engine's drawn-up place, north over the crossover, up the release road and over the bridge,
    // on into the Hoodown siding far enough for the engine to clear the points behind it.
    const hoodPath = new RailPath(r.hoodown, () => 0);
    const sOb = hoodPath.project(ob1[0], ob1[1]).s;
    const head = hoodPath.at(Math.min(hoodPath.len, sOb + STOCK.loco.len + 12));
    const back = this.main.at(Math.max(0, this.drawTo - 5));
    this.rrOut = new RailPath(join(cut(this.main.pts, [back.e, back.n], cx0), r.crossover, cut(r.release, cx1, rel1), r.overBridge, cut(r.hoodown, ob1, [head.e, head.n])), o.railTop);
    // Back: down the Hoodown siding onto the running line, and in along it towards the buffers.
    this.rrBack = new RailPath(join(cut(r.hoodown, [head.e, head.n], hood0), cut(this.main.pts, hood0, this.main.pts[0]!)), o.railTop);
    this.crossingS = this.main.project(o.crossing.e, o.crossing.n).s;
    // The signals on the paths that pass them: the way of the moves each governs is the way its driver faces.
    const sigOn = (p: RailPath): SignalOn[] =>
      o.signals.flatMap((g) => {
        const q = p.project(g.e, g.n);
        if (q.d > 6.5) return [];
        const t = p.at(q.s);
        const fe = Math.sin((g.facing * Math.PI) / 180);
        const fn = Math.cos((g.facing * Math.PI) / 180);
        return [{ id: g.id, s: q.s, way: (t.ue * fe + t.un * fn >= 0 ? 1 : -1) as 1 | -1 }];
      });
    this.signalsOnMain = sigOn(this.main).filter((g) => g.id !== 'p2-starter');
    this.signalsOnBack = sigOn(this.rrBack).filter((g) => g.id === 'home');
    for (const g of o.signals) {
      this.arms[g.id] = 0;
      this.want[g.id] = false;
    }
    // The stock: enough of each kind for the longer train.
    const need = new Map<StockKind, number>();
    for (const f of [DMU, THROUGH]) {
      const c = new Map<StockKind, number>();
      for (const x of f) c.set(x.kind, (c.get(x.kind) ?? 0) + 1);
      for (const [k, v] of c) need.set(k, Math.max(need.get(k) ?? 0, v));
    }
    for (const [kind, count] of need) {
      const data = o.shapes[kind];
      if (!data) throw new Error(`trains: no shape for ${kind} (run tools/movers-shapes.ts)`);
      const list: Mover[] = [];
      for (let i = 0; i < count; i++) {
        // (O-46) A passenger vehicle is hollow, by its plan (./carriage.ts); the engine and the van are as measured.
        const m = new Mover({ id: `train:${kind}:${i}`, kind, shape: isCar(kind) ? carShape(kind) : shapeFromData(data), tag: 'train', sight: true, group: 'railway' });
        m.active = false;
        list.push(m);
        this.movers.push(m);
        if (isCar(kind)) {
          const leaves = ([-1, 1] as const).map((side) => new Mover({ id: `train:${kind}:${i}:doors:${side > 0 ? 'r' : 'l'}`, kind: 'train-doors', shape: doorShape(kind, side), tag: 'train', sight: true, group: 'railway' }));
          for (const d of leaves) {
            d.active = false;
            this.movers.push(d);
          }
          this.doorsOf.set(m, [leaves[0]!, leaves[1]!]);
        }
      }
      this.pool.set(kind, list);
    }
    // The gates: diagonally opposite, each hinged at the road's edge a little off the track, across the road when shut
    // to it (parallel to the rails) and across the railway when open to it.
    const c = this.main.at(this.crossingS);
    const ue = c.ue;
    const un = c.un;
    // Across the line (to its right going +s).
    const ae = un;
    const an = -ue;
    // The road may cross on the skew: the gates are as long as the road is wide along the rails.
    const skew = Math.max(0.5, Math.abs(Math.sin(o.crossing.roadBearing - Math.atan2(ue, un))));
    const half = Math.max(2.5, o.crossing.width / 2) / skew;
    const off = 3.2;
    this.gateLen = Math.max(GATE_LEN, 2 * half + 0.4);
    const bearing = (e: number, n: number) => Math.atan2(e, n);
    for (const side of [1, -1]) {
      const e = c.e + ae * off * side + ue * half * side;
      const n = c.n + an * off * side + un * half * side;
      this.hinge.push({ e, n, closed: bearing(-ue * side, -un * side), open: bearing(-ae * side, -an * side) });
      const m = new Mover({ id: `crossing:gate:${side > 0 ? 'a' : 'b'}`, kind: 'gate', shape: gateShape(this.gateLen), tag: 'gate', sight: false, group: 'railway' });
      this.gates.push(m);
      this.movers.push(m);
    }
    this.reset(1);
  }

  /** The vehicles about (a train's cars, and the engine while it runs round). */
  get cars(): Mover[] {
    return [...(this.rake?.cars ?? []), ...(this.engine?.cars ?? [])].map((c) => c.mover).filter((m) => m.active);
  }

  /** Is this train the through train? */
  get through(): boolean {
    return this.formation === THROUGH;
  }

  /** A call at the platform, while the train stands there (for the station's people). */
  get call(): PlatformCall | undefined {
    return this.callNow;
  }

  /** (O-46) Are the platform side's doors open now (a call at the platform, between their opening and the guard's shutting them)? */
  get doorsOpen(): boolean {
    return !!this.callNow?.doorsOpen;
  }

  /**
   * (O-46) How long until the doors are shut for the off (s), while a train stands at the platform about to leave with
   * its doors open; undefined otherwise (no train, a through train whose engine has still to run round, doors shut).
   */
  doorsShutIn(): number | undefined {
    const departing = (this.leg === 'stand' && !this.through) || this.leg === 'stand2';
    if (!departing || !this.callNow?.doorsOpen) return undefined;
    return Math.max(0, this.standFor(this.leg) - this.legT - TIMES.doorsBefore);
  }

  /** (O-46) The passenger vehicle a point is inside (between its walls, on or over its floor, under its roof), if any. */
  carAt(p: { e: number; n: number; h: number }, r = 0): Mover | undefined {
    for (const m of this.doorsOf.keys()) if (m.solid && Math.hypot(p.e - m.pose.e, p.n - m.pose.n) < m.radius && aboard(m.kind as CarKind, m.pose, p, r)) return m;
    return undefined;
  }

  /** (O-46) Which side of a vehicle the platform is on (+1 its +x, −1 its −x) while it stands on the running line. */
  platformSide(m: Mover): 1 | -1 {
    return m.data['platform'] === 1 ? 1 : -1;
  }

  /** (O-46) Is the train on its way out (the leg after the off), and how fast (m/s)? */
  get leaving(): number {
    return this.leg === 'out' && this.rake ? this.rake.v : 0;
  }

  /** A file starts: the train where the seed puts it, the gates open, every signal on. */
  reset(seed: number): void {
    this.rng = new Rng((seed >>> 0) ^ 0x7e1d);
    this.said = false;
    this.ajar = 0;
    this.spads.length = 0;
    this.gate = 0;
    for (const k of Object.keys(this.arms)) {
      this.arms[k] = 0;
      this.want[k] = false;
    }
    this.train = Math.floor(this.rng.next() * 3);
    this.formation = this.train % 3 === 2 ? THROUGH : DMU;
    // A stranger at Kingswear sees something within a couple of minutes: a train on its way in along the river, or one
    // standing at the platform.
    if (this.rng.next() < 0.6) {
      this.begin('in');
      const s0 = this.rng.range(650, 1350);
      const r = this.rake!;
      r.head = s0;
      r.v = this.limit(s0);
    } else {
      this.begin('in');
      const r = this.rake!;
      r.head = this.stopFor();
      r.v = 0;
      this.begin('stand');
      this.legT = this.rng.range(10, 70);
    }
    this.gullWait = 0;
    this.horns = 0;
    // The signals and gates as they would be for the move in hand.
    this.work(0, true);
    this.place(true);
  }

  /** Where the arriving front stops (s): the unit at its mark, the through train with its coaches clear of the points. */
  private stopFor(): number {
    return this.through ? this.throughStop : DMU_STOP;
  }

  /** The speed allowed at s on the main line (m/s). */
  private limit(s: number): number {
    return s < LIMIT_AT.station ? SPEED.station : s < LIMIT_AT.river ? SPEED.river : SPEED.line;
  }

  private takeCars(f: Formation): Rake['cars'] {
    const used = new Map<StockKind, number>();
    return f.map((x) => {
      const i = used.get(x.kind) ?? 0;
      used.set(x.kind, i + 1);
      return { kind: x.kind, flip: !!x.flip, mover: this.pool.get(x.kind)![i]! };
    });
  }

  /** Start a leg. */
  private begin(leg: Leg): void {
    this.leg = leg;
    this.legT = 0;
    this.gullWait = 0;
    this.horns = 0;
    switch (leg) {
      case 'away':
        this.rake = undefined;
        this.engine = undefined;
        break;
      case 'in': {
        // Out of the tunnel's mouth, the leading end first.
        this.formation = this.train % 3 === 2 ? THROUGH : DMU;
        this.rake = { path: this.main, head: this.tunnel[0] + 4, facing: -1, cars: this.takeCars(this.formation), v: SPEED.line, way: -1 };
        this.engine = undefined;
        break;
      }
      case 'stand':
        this.rngCall();
        break;
      case 'draw': {
        // The engine uncoupled: it is a rake of its own on the main line, drawing up towards the buffers.
        const r = this.rake!;
        const loco = r.cars.shift()!;
        this.engine = { path: this.main, head: r.head, facing: -1, cars: [loco], v: 0, way: -1 };
        r.head += STOCK.loco.len;
        break;
      }
      case 'rr-out': {
        // On to the run-round path (its own s), going away from the buffers.
        const e = this.engine!;
        const p = e.path.at(e.head);
        e.path = this.rrOut;
        e.head = this.rrOut.project(p.e, p.n).s;
        e.facing = -1;
        e.way = 1;
        e.v = 0;
        break;
      }
      case 'rr-back': {
        const e = this.engine!;
        // The engine's far end (towards the buffers it was) leads back down the siding: on the back path its s grows
        // towards the buffers, so the end at its least s there is the end that was at its greatest s out.
        const p = this.rrOut.at(e.head);
        e.path = this.rrBack;
        e.head = this.rrBack.project(p.e, p.n).s;
        e.facing = 1;
        e.way = 1;
        e.v = 0;
        break;
      }
      case 'couple': {
        // One rake again on the main line, the engine at its north end facing away from the buffers.
        const e = this.engine!;
        const r = this.rake!;
        const tailS = r.head + r.cars.reduce((a, c) => a + STOCK[c.kind].len, 0);
        // (The engine does not turn: it leads away with its other cab. Each coach keeps its way round too.)
        r.cars = [{ ...e.cars[0]!, flip: true }, ...r.cars.reverse().map((c) => ({ ...c, flip: !c.flip }))];
        r.head = tailS + STOCK.loco.len;
        r.facing = 1;
        r.v = 0;
        this.engine = undefined;
        break;
      }
      case 'stand2':
        this.rngCall(true);
        break;
      case 'out': {
        const r = this.rake!;
        // A unit changes ends; a train whose engine ran round is already led by it.
        if (r.facing === -1) {
          r.cars.reverse();
          for (const c of r.cars) c.flip = !c.flip;
          r.head += this.length(r);
          r.facing = 1;
        }
        r.way = 1;
        r.v = 0;
        this.callNow = undefined;
        break;
      }
      default:
        break;
    }
  }

  private rngCall(second = false): void {
    const big = this.through;
    const r = this.rake!;
    const mid = r.path.at(r.head - r.facing * this.length(r) / 2);
    const top = r.path.top(r.head - r.facing * this.length(r) / 2) + 0.92;
    // Who gets out and who gets in (E): a unit brings a handful; the through train a crowd with its luggage.
    const alighting = second ? 0 : Math.round(big ? this.rng.range(60, 140) : this.rng.range(4, 30));
    const boarding = Math.round(big ? this.rng.range(40, 120) : this.rng.range(3, 20));
    this.callNow = { doorsOpen: false, alighting, boarding, at: { e: mid.e, n: mid.n, h: top } };
  }

  private length(r: Rake): number {
    return r.cars.reduce((a, c) => a + STOCK[c.kind].len, 0);
  }

  /** The rake's least and greatest s. */
  private extent(r: Rake): [number, number] {
    const L = this.length(r);
    return r.facing === 1 ? [r.head - L, r.head] : [r.head, r.head + L];
  }

  /** How long the train stands in this leg (s), or Infinity for a moving leg. */
  private standFor(leg: Leg): number {
    switch (leg) {
      case 'stand':
        return this.through ? TIMES.throughStand : TIMES.dmuStand;
      case 'release':
        return TIMES.release;
      case 'turn-1':
      case 'turn-2':
        return TIMES.turn;
      case 'couple':
        return TIMES.couple;
      case 'stand2':
        return TIMES.throughStand2;
      case 'away':
        return TIMES.away;
      default:
        return Infinity;
    }
  }

  /** The leg after a standing leg runs out, or a moving one arrives. */
  private next(): void {
    switch (this.leg) {
      case 'away':
        this.train++;
        this.begin('in');
        break;
      case 'in':
        this.begin('stand');
        break;
      case 'stand':
        this.begin(this.through ? 'release' : 'out');
        break;
      case 'release':
        this.begin('draw');
        break;
      case 'draw':
        this.begin('turn-1');
        break;
      case 'turn-1':
        this.begin('rr-out');
        break;
      case 'rr-out':
        this.begin('turn-2');
        break;
      case 'turn-2':
        this.begin('rr-back');
        break;
      case 'rr-back':
        this.begin('couple');
        break;
      case 'couple':
        this.begin('stand2');
        break;
      case 'stand2':
        this.begin('out');
        break;
      case 'out':
        this.begin('away');
        break;
    }
  }

  step(dt: number, ctx: MoverContext): void {
    if (dt <= 0) return;
    const quiet = this.gates[0]!.hidden;
    const emit = (sound: string, at: { e: number; n: number; h: number }) => {
      if (!quiet) ctx.emit({ type: 'horn', sound, at, mover: 'trains' });
    };
    this.legT += dt;
    const stand = this.standFor(this.leg);
    // Standing legs: the doors, the starter, the whistle, by the clock.
    if (stand < Infinity) {
      const left = stand - this.legT;
      const r = this.rake;
      const departing = (this.leg === 'stand' && !this.through) || this.leg === 'stand2';
      if (this.callNow && (this.leg === 'stand' || this.leg === 'stand2')) {
        const was = this.callNow.doorsOpen;
        this.callNow.doorsOpen = this.legT >= TIMES.doorsOpenAfter && (!departing || left > TIMES.doorsBefore);
        if (was && !this.callNow.doorsOpen && r) emit('doors_slam', this.callNow.at);
      }
      if (departing && r && left <= TIMES.whistleBefore && left + dt > TIMES.whistleBefore) emit('guard_whistle', this.callNow?.at ?? { ...r.path.at(r.head), h: r.path.top(r.head) });
      if (this.legT >= stand) {
        this.next();
        if (this.leg === 'out' && this.rake) {
          const p = this.rake.path.at(this.rake.head);
          emit('train_horn', { e: p.e, n: p.n, h: this.rake.path.top(this.rake.head) + 3.5 });
        }
      }
    }
    // (O-46) The doors swing: open for a call, shut for the off and whenever the train is not standing at the platform.
    const want = this.callNow?.doorsOpen ? 1 : 0;
    this.ajar = want > this.ajar ? Math.min(1, this.ajar + dt / DOOR_SWING_S) : Math.max(0, this.ajar - dt / DOOR_SWING_S);
    // The signalman and the crossing keeper.
    this.work(dt);
    // Moving legs.
    if (this.leg === 'in' || this.leg === 'out') this.run(this.rake!, dt, ctx, emit);
    else if (this.leg === 'draw' || this.leg === 'rr-out' || this.leg === 'rr-back') this.run(this.engine!, dt, ctx, emit);
    this.place(false);
    // Mother, once a file: the gull near the platform while a train stands there.
    if (!quiet && !this.said && ctx.gull && this.callNow) {
      const at = this.callNow.at;
      if (Math.hypot(ctx.gull.pos.e - at.e, ctx.gull.pos.n - at.n) < 140) {
        this.said = true;
        ctx.emit({ type: 'line', line: 'trains.ten_fifteen', at, mover: 'trains' });
      }
    }
  }

  /** The signals and the gates, as the box and the crossing keeper work them for the move in hand. */
  private work(dt: number, snap = false): void {
    for (const k of Object.keys(this.want)) this.want[k] = false;
    let shut = false;
    const r = this.rake;
    if (r && r.path === this.main && (this.leg === 'in' || this.leg === 'out')) {
      const [lo, hi] = this.extent(r);
      const front = r.way === 1 ? hi : lo;
      for (const g of this.signalsOnMain) {
        if (g.way !== r.way) continue;
        // Off for the train coming to it (within 1200 m), back on when its last vehicle is by.
        const ahead = (g.s - front) * r.way;
        const tailBy = (r.way === 1 ? lo : hi) - g.s;
        if (ahead > -2 && ahead < 1200) this.want[g.id] = true;
        else if (ahead <= -2 && tailBy * -r.way > -2) this.want[g.id] = true;
      }
      // The gates across the road for a train within 400 m of the crossing coming to it, or on it.
      const toX = (this.crossingS - front) * r.way;
      if ((toX > -2 && toX < 400) || (lo < this.crossingS + 8 && hi > this.crossingS - 8)) shut = true;
    }
    // A standing train about to leave: the starter comes off.
    const stand = this.standFor(this.leg);
    if ((this.leg === 'stand2' || (this.leg === 'stand' && !this.through)) && stand - this.legT <= TIMES.starterBefore) this.want['p1-starter'] = true;
    // The engine coming back down to its coaches past the home signal.
    const e = this.engine;
    if (e && this.leg === 'rr-back') {
      for (const g of this.signalsOnBack) {
        const front = e.head;
        if (front < g.s + 2) this.want[g.id] = true;
      }
    }
    if (this.leg === 'turn-2') for (const g of this.signalsOnBack) if (this.legT > TIMES.turn - 3) this.want[g.id] = true;
    for (const k of Object.keys(this.arms)) {
      const to = this.want[k] ? 1 : 0;
      const a = this.arms[k]!;
      this.arms[k] = snap ? to : to > a ? Math.min(to, a + dt / ARM_S) : Math.max(to, a - dt / ARM_S);
    }
    if (this.alsoShut?.()) shut = true;
    const to = shut ? 1 : 0;
    this.gate = snap ? to : to > this.gate ? Math.min(to, this.gate + dt / GATE_SWING_S) : Math.max(to, this.gate - dt / GATE_SWING_S);
  }

  /** Is the arm off far enough for a driver to pass it? */
  private clear(id: string): boolean {
    return (this.arms[id] ?? 0) >= 0.95;
  }

  /** Where a moving leg stops the rake's front, the end that leads (s on the rake's path). */
  private targetOf(r: Rake): number {
    switch (this.leg) {
      case 'in':
        return this.stopFor();
      case 'out':
        return this.tunnel[0] + this.length(r) + 6;
      case 'draw':
        return this.drawTo;
      case 'rr-out':
        return this.rrOut.len - 0.5;
      case 'rr-back': {
        // To the coaches' north end (on the back path).
        const co = this.rake!;
        const [, hi] = this.extent(co);
        const p = this.main.at(hi);
        return this.rrBack.project(p.e, p.n).s - 0.3;
      }
      default:
        return r.head;
    }
  }

  /** Move a rake on for a step: towards its leg's target, within its limits, short of what is in its way. */
  private run(r: Rake, dt: number, ctx: MoverContext, emit: (sound: string, at: { e: number; n: number; h: number }) => void): void {
    const [lo, hi] = this.extent(r);
    const front = r.way === 1 ? hi : lo;
    const target = this.targetOf(r);
    let room = (target - front) * r.way;
    // Signals at danger ahead.
    const sigs = r.path === this.main ? this.signalsOnMain : r.path === this.rrBack ? this.signalsOnBack : [];
    for (const g of sigs) {
      if (g.way !== r.way || this.clear(g.id)) continue;
      const d = (g.s - front) * r.way;
      if (d > -0.5) room = Math.min(room, d - SIGNAL_GAP);
    }
    // The gates not yet across the road.
    if (r.path === this.main && this.gate < 0.999) {
      const d = (this.crossingS - front) * r.way;
      if (d > 0) room = Math.min(room, d - CROSSING_GAP);
    }
    // A gull on the rails ahead.
    const g = ctx.gull;
    let gullAhead = Infinity;
    const fp = r.path.at(front);
    if (g && g.onFoot && Math.hypot(g.pos.e - fp.e, g.pos.n - fp.n) < (r.v * r.v) / (2 * BRAKE) + GULL_LOOK + 5) {
      const look = (r.v * r.v) / (2 * BRAKE) + GULL_LOOK;
      for (let x = 0; x <= look; x += 1) {
        const s = front + r.way * x;
        if (s < 0 || s > r.path.len) break;
        const q = r.path.at(s);
        const top = r.path.top(s);
        if (Math.abs(g.pos.e - q.e) < 1.8 && Math.abs(g.pos.n - q.n) < 1.8 && Math.hypot(g.pos.e - q.e, g.pos.n - q.n) < 1.6 && g.pos.h > top - 0.8 && g.pos.h < top + 1.6) {
          gullAhead = x;
          break;
        }
      }
    }
    let creep = false;
    if (gullAhead < Infinity) {
      if (r.v < 0.05) this.gullWait += dt;
      const due = this.horns === 0 || (this.gullWait > 0 && this.gullWait >= this.horns * HORN_EVERY);
      if (due && this.horns < 4) {
        this.horns++;
        const p = r.path.at(front);
        emit('train_horn', { e: p.e, n: p.n, h: r.path.top(front) + 3.5 });
      }
      if (this.gullWait >= GULL_PATIENCE) creep = true;
      else room = Math.min(room, gullAhead - GULL_GAP);
    } else {
      this.gullWait = 0;
      this.horns = 0;
    }
    // The speed it may have: the line's limits ahead, and the room to stop.
    let lim: number;
    if (r.path === this.main) {
      lim = this.limit(front);
      for (const d of [20, 60, 150, 300, 600]) lim = Math.min(lim, this.limit(front + r.way * d) + Math.sqrt(2 * BRAKE * d));
    } else lim = SPEED.shunt;
    if (creep) lim = Math.min(lim, SPEED.creep);
    const may = room <= 0 ? 0 : Math.min(lim, Math.sqrt(2 * BRAKE * room) + 0.05);
    r.v = may > r.v ? Math.min(may, r.v + ACCEL * dt) : Math.max(may, r.v - 2 * BRAKE * dt);
    let ds = r.v * dt;
    if (room <= 0.02 && !creep) {
      ds = 0;
      r.v = 0;
    } else ds = Math.min(ds, Math.max(0, room));
    // Never past a signal at danger (a tripwire for the tests).
    for (const g2 of sigs) {
      if (g2.way !== r.way || this.clear(g2.id)) continue;
      const before = (g2.s - front) * r.way;
      if (before > 0 && before - ds <= 0) this.spads.push(`${g2.id}@${this.leg}`);
    }
    r.head += r.way * ds;
    // The joints, heard near the gull.
    this.joint += ds;
    if (this.joint >= RAIL_LEN) {
      this.joint -= RAIL_LEN;
      if (g && r.v > 2) {
        let best: Mover | undefined;
        let bd = JOINTS_HEARD;
        for (const c of r.cars) {
          const d = Math.hypot(c.mover.pose.e - g.pos.e, c.mover.pose.n - g.pos.n);
          if (c.mover.active && d < bd) {
            bd = d;
            best = c.mover;
          }
        }
        if (best) emit('rail_joints', { e: best.pose.e, n: best.pose.n, h: best.pose.h });
      }
    }
    // The horn for the crossing (the whistle board) and on arrival, the brakes.
    if (r.path === this.main) {
      const was = (this.crossingS - front) * r.way;
      if (was > 250 && was - ds <= 250) {
        const p = r.path.at(front);
        emit('train_horn', { e: p.e, n: p.n, h: r.path.top(front) + 3.5 });
      }
    }
    const now = r.way === 1 ? this.extent(r)[1] : this.extent(r)[0];
    const arrived = Math.abs(target - now) < 0.05 && r.v < 0.01;
    if (arrived) {
      if (this.leg === 'in') {
        const p = r.path.at(r.head);
        emit('train_brakes', { e: p.e, n: p.n, h: r.path.top(r.head) + 1 });
      }
      this.next();
    }
  }

  /** Every vehicle and gate where the state says. */
  private place(jump: boolean): void {
    const seen = new Set<Mover>();
    for (const r of [this.rake, this.engine]) {
      if (!r) continue;
      let off = 0;
      for (const c of r.cars) {
        const k = STOCK[c.kind];
        const mid = r.head - r.facing * (off + k.len / 2);
        off += k.len;
        const m = c.mover;
        seen.add(m);
        const inTunnel = r.path === this.main && mid > this.tunnel[0] + 3 && mid < this.tunnel[1] - 3;
        // A gull on its roof is put off well before the mouth (Mission.offTheTrain).
        m.data['alight'] = r.path === this.main && mid > this.tunnel[0] - 150 && mid < this.tunnel[1];
        const leaves = this.doorsOf.get(m);
        if (leaves) for (const d of leaves) d.data['alight'] = m.data['alight'];
        if (inTunnel) {
          m.active = false;
          if (leaves) for (const d of leaves) d.active = false;
          continue;
        }
        const a = r.path.at(mid - k.half);
        const b = r.path.at(mid + k.half);
        const ha = r.path.top(mid - k.half);
        const hb = r.path.top(mid + k.half);
        // Its nose (model −z) towards +s when the rake faces +s, turned for a flipped car.
        const plus = (r.facing === 1) !== c.flip;
        const heading = Math.atan2(b.e - a.e, b.n - a.n) + (plus ? 0 : Math.PI);
        const pitch = Math.atan2(hb - ha, 2 * k.half) * (plus ? 1 : -1);
        const e = (a.e + b.e) / 2;
        const n = (a.n + b.n) / 2;
        const h = (ha + hb) / 2;
        if (jump || !m.active) m.teleport(e, n, h, heading, pitch);
        else m.place(e, n, h, heading, pitch);
        m.active = true;
        // (O-46) Its doors go with it: each side's leaves solid unless that side is the platform's and open.
        if (leaves) {
          const side = (plus ? 1 : -1) * PLATFORM_SIDE;
          m.data['platform'] = side;
          const open = r.path === this.main && !!this.callNow?.doorsOpen;
          leaves.forEach((d, i) => {
            const shut = !(open && (i === 1 ? 1 : -1) === side);
            if (shut) {
              if (jump || !d.active) d.teleport(e, n, h, heading, pitch);
              else d.place(e, n, h, heading, pitch);
            }
            d.active = shut;
          });
        }
      }
    }
    for (const list of this.pool.values()) {
      for (const m of list) {
        if (seen.has(m)) continue;
        m.active = false;
        const leaves = this.doorsOf.get(m);
        if (leaves) for (const d of leaves) d.active = false;
      }
    }
    // The gates, swung by the keeper.
    this.gates.forEach((m, i) => {
      const hg = this.hinge[i]!;
      let d = hg.closed - hg.open;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const heading = hg.open + d * this.gate;
      const h = this.o.ground(hg.e, hg.n);
      if (jump) m.teleport(hg.e, hg.n, h, heading);
      else m.place(hg.e, hg.n, h, heading);
      m.active = true;
    });
  }

  /** Is the road over the crossing shut (a driver stops short of it)? */
  get roadShut(): boolean {
    return this.gate > 0.02 && !this.gates[0]!.hidden;
  }

  /** The crossing's middle. */
  get crossingAt(): { e: number; n: number } {
    return { e: this.o.crossing.e, n: this.o.crossing.n };
  }
}
