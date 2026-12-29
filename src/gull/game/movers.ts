/**
 * Round "movers" (owner, 10 Dec 2026: "Moving traffic, walkers and ferries under way should be solid."): one home for
 * everything that moves and is solid. DOM-free, three.js-free and deterministic: a mover's pose at each fixed step
 * comes from its driver, which is a pure function of the movers' clock or state stepped at 60 Hz with a seeded Rng.
 *
 * - A **Mover** is one solid thing that moves: an id, a kind, a shape in its own frame (src/gull/game/scenery.ts
 *   Shape, measured from the drawn model), its pose now and at the step before (the view draws between the two), its
 *   velocity, and whether it is about (`active`: drawn and solid) at all.
 * - A **MoverDriver** owns some movers and moves them on each step: the road traffic (roadTraffic.ts), the river's
 *   vessels (riverTraffic.ts), the boats swinging to their moorings (moorings.ts). A driver may read the gull (to brake
 *   for it) and say things (a horn).
 * - **Movers** (World.movers) holds the drivers, steps them once a step (Mission.step, after World.tick and before
 *   the gull), and is how the World meets them: their solids join the scenery's in `sceneryNear` and `sceneryAlong`,
 *   so the gull's collision, standing, sight lines, drops and the chase camera all meet a mover exactly where its
 *   pose says. Each mover is also a Platform (world.ts) in `world.platforms`: whatever stands on it is carried, as on
 *   File 5's ferry (Gull.riding, Mission.carryOnPlatforms).
 *
 * Only movers near a query are looked at: each has a plan radius, and its solids are worked out for its pose only
 * when something comes within reach of it in that step.
 *
 * To add a new kind of mover (a train, a tank, a person): write a MoverDriver that makes its Movers (`new Mover(...)`
 * with the kind's shape) and sets each one's pose in `step` (`m.place(e, n, h, heading)`, or `m.active = false`), then
 * `world.movers.add(driver)`. The view draws each from `m.drawn(alpha)`. See reports/agents/movers.md.
 */
import type { JetEvent } from './jets';
import type { HeliEvent } from './helicopters'; // (helicopters) what a helicopter's visit says (helicopters.ts)
import type { FloatEvent } from './seaplanes'; // handoff: (floats) what the courier seaplane says (seaplanes.ts)
import type { SamEvent } from './samPractice'; // (O-74) what a battery's practice firing says (samPractice.ts)
import type { Shape } from './scenery';
import type { Platform, ScenerySolid, V3 } from './world';

/** Where a mover is: its base (e, n, h m ODN: the road under a vehicle's middle, a hull's waterline), its bow's compass heading (rad), and how it is tipped. */
export interface MoverPose {
  e: number;
  n: number;
  h: number;
  heading: number;
  /** Nose up (rad) and right side up (rad), as src/render/period/street.ts restOn gives them. */
  pitch: number;
  roll: number;
}

export interface MoverSpec {
  id: string;
  /** What it is ('car', 'bus', 'ferry', 'boat', 'walker'): drivers and tests ask for movers by kind. */
  kind: string;
  shape: Shape;
  /** The model is drawn this much bigger than its shape was measured (a moored boat's variant is built 10 m long). */
  scale?: number;
  /** The solids' tag ('car', 'boat', 'vessel', 'person'). */
  tag: string;
  /** Whether its boxes hide what is behind them from a guard. */
  sight: boolean;
  /** Whose it is (a vessel's service name): World.hideScenery leaves a group out for a file that draws its own. */
  group?: string;
  /**
   * (O-74) Its boxes are turned about its pose's point by its pitch, each still a level box that holds its piece (as
   * plant.ts `chain` makes a raking member): for a thing tipped steeply (a missile on a launcher laid at 50 degrees).
   * Without it a box is only lifted by its middle, which serves a vehicle on a hill and a gun at 18 degrees.
   */
  tilt?: boolean;
}

/** A solid of a mover: a scenery solid that knows its mover (World.platformAt finds the platform by it). */
export type MoverSolid = ScenerySolid & { mover: Mover };

/** The kinds of mover that are alive: the town's people (a dog goes with its owner). Never a spot to land on (U-1). */
// handoff: (fauna) and the beasts of the fields (wildlife.ts WildBeasts).
export const ALIVE_KINDS: ReadonlySet<string> = new Set(['person', 'beast']);

/** Whether a solid of the scenery is part of something alive (a person). */
export function isAlive(s: ScenerySolid): boolean {
  const m = (s as Partial<MoverSolid>).mover;
  return !!m && ALIVE_KINDS.has(m.kind);
}

/** Something said by a driver in a step, for the mission to pass on (a horn: Mission's 'car_horn' sound). */
// handoff: (jets) the Air Regiment's low passes say what they did to the gull (jets.ts JetEvent).
/**
 * handoff: (trains) A horn may name its own sound ('train_horn', 'rail_joints', the guard's whistle); a driver may
 * have a radio line said (by its id).
 */
export type MoverEvent = { type: 'horn'; at: V3; mover: string; sound?: string } | { type: 'line'; at: V3; mover: string; line: string } | PersonEvent | GarrisonEvent | JetEvent | HeliEvent | SamEvent | FloatEvent;


/**
 * Round "garrison": what the garrison's tank did (tankPatrol.ts), for the mission to carry out: seen by the gull for
 * the first time, the commander's whistle at a gull in its way, his shoo of a gull riding it, and his written report.
 */
export interface GarrisonEvent {
  type: 'garrison';
  /**
   * (owner, 14 Dec 2026) The gun: 'lay', it has seen the gull and is laying its gun (the warning); 'shot', it has
   * fired (`at` the muzzle, `dir` the way the gun points: the mission finds where the round goes); 'standDown', it
   * gave up without a shot (`why`).
   */
  what: 'seen' | 'shoo' | 'report' | 'whistle' | 'lay' | 'shot' | 'standDown';
  at: V3;
  mover: string;
  /** For a shoo: which way the gull is put off (m/s). */
  push?: V3;
  /** For the gun: the way it points (a unit vector). */
  dir?: V3;
  /** For a stand-down: the target lost, over or under the gun's elevation, or never still. */
  why?: 'lost' | 'high' | 'low' | 'restless';
}

/**
 * Round "people": what a townsperson does to the gull, for the mission to carry out (townsfolk.ts). The driver
 * decides; the mission moves the gull, throws the thing, lays the food and tells the garrison.
 */
export type PersonEvent =
  /** Off its feet, or off its line (a kick's swing, a shoo, a swat, a child's rush, a dog's lunge): `push` m/s. */
  | { type: 'shove'; at: V3; push: V3; mover: string; why: 'kick' | 'shoo' | 'swat' | 'chase' | 'dog' }
  /** Something thrown at the gull (or tossed for it): from `at` with velocity `vel` (m/s). */
  | { type: 'throw'; at: V3; vel: V3; what: 'crust' | 'chip' | 'paper' | 'sandal' | 'biscuit'; food: boolean; aimed: boolean; mover: string }
  /** A sound a person makes (a shout, a whoop, a bark), and how far it carries (m): a soldier in earshot hears it. */
  | { type: 'voice'; at: V3; sound: string; carry: number; fuss: boolean; mover: string }
  /** A person answered the gull: what they did (for Mother, once each, and the tests). */
  | { type: 'answer'; at: V3; answer: string; mover: string; kind?: string; /** (pushback) From further off (townsfolk.ts HAIL). */ far?: boolean };

/** What a driver may know of the world in a step. */
export interface MoverContext {
  /** The movers' clock after this step (s since the file was built). */
  t: number;
  /** The water's level now (m ODN). */
  waterLevel: number;
  /** The gull, and how it is: on its feet (standing, walking, perched), afloat, or in the air. */
  /** handoff: (pushback) and, for who may be seen answering it: the way it looks (compass, rad), and whether it has a clear line to a point. */
  gull?: { pos: V3; onFoot: boolean; afloat: boolean; vel?: V3; yaw?: number; sees?: (p: V3) => boolean };
  /** Say something (a horn). */
  emit(ev: MoverEvent): void;
}

export interface MoverDriver {
  /** Its name ('road', 'river', 'moorings'): `Movers.driver(name)` finds it. */
  readonly name: string;
  readonly movers: readonly Mover[];
  /** Move every mover on by `dt` (s): set each one's pose (Mover.place) or put it away (active = false). */
  step(dt: number, ctx: MoverContext): void;
}

/** Every move of every mover (Mover.place) counts: the registry's grid is rebuilt when this has changed. */
let moves = 0;
/** The registry's grid of movers (m a side). */
const CELL_M = 32;
const cellKey = (i: number, j: number) => (i + 32768) * 65536 + (j + 32768);

/** The furthest a mover may go in one step and still carry what is on it (m): further is a jump (a new trip begins). */
export const JUMP_M = 4;

interface LocalBox {
  xc: number;
  zc: number;
  hx: number;
  hz: number;
  y0: number;
  y1: number;
}

export class Mover {
  readonly id: string;
  readonly kind: string;
  readonly shape: Shape;
  readonly scale: number;
  readonly tag: string;
  readonly sight: boolean;
  readonly group?: string;
  /** (O-74) Its boxes are turned by its pitch (MoverSpec.tilt). */
  readonly tilt: boolean;
  /** The pose now (after the latest step) and at the step before: the view draws between them (`drawn`). */
  readonly pose: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  readonly prev: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 };
  /** Velocity over the last step (m/s). */
  readonly vel: V3 = { e: 0, n: 0, h: 0 };
  /** About: drawn and solid. One put away is neither (a ferry not running, a car off the road at night). */
  active = true;
  /** Left out by a file that draws its own (World.hideScenery, by group). */
  hidden = false;
  /** The radius in plan of everything it is, about its pose's point (m). */
  readonly radius: number;
  /** Its platform: what stands on it goes with it (world.ts Platform; Gull.riding). */
  readonly platform: Platform;
  /** Whatever the driver keeps for it (its road, its speed). */
  data: Record<string, unknown> = {};
  /** The registry's mark: the query that last met it (so that a query meets it once). */
  seen = 0;
  /** The registry's squares it is filed under (i0, i1, j0, j1), or undefined while it is not about. */
  filed?: [number, number, number, number];
  private readonly boxes: LocalBox[];
  private readonly solidList: MoverSolid[];
  /** (people) Its version and whether it was solid when the registry last filed it: unmoved, it is not looked at again. */
  indexed = -1;
  indexedSolid = false;
  version = 0;
  private builtFor = -1;

  constructor(spec: MoverSpec) {
    this.id = spec.id;
    this.kind = spec.kind;
    this.shape = spec.shape;
    this.scale = spec.scale ?? 1;
    this.tag = spec.tag;
    this.sight = spec.sight;
    this.group = spec.group;
    this.tilt = spec.tilt === true;
    const k = this.scale;
    this.boxes = spec.shape.boxes.map((b) => ({ xc: (b.x0 + b.x1) / 2, zc: (b.z0 + b.z1) / 2, hx: (k * (b.x1 - b.x0)) / 2, hz: (k * (b.z1 - b.z0)) / 2, y0: b.y0, y1: b.y1 }));
    let r = 0;
    for (const b of spec.shape.boxes) for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) r = Math.max(r, k * Math.hypot(x, z));
    for (const p of spec.shape.posts) r = Math.max(r, k * (Math.hypot(p.x, p.z) + p.r));
    this.radius = r;
    this.solidList = [
      ...this.boxes.map((b): MoverSolid => ({ kind: 'box', e: 0, n: 0, yaw: 0, hx: b.hx, hy: b.hz, h0: 0, h1: 0, sight: spec.sight, tag: spec.tag, group: spec.group, mover: this })),
      // (people) A person is a post that hides nothing from a guard (`sight` false): the stealth game is as it was.
      ...spec.shape.posts.map((p): MoverSolid => ({ kind: 'cyl', e: 0, n: 0, r: k * p.r, h0: 0, h1: 0, sight: spec.sight && k * p.r >= 0.1, tag: 'post', group: spec.group, mover: this })),
    ];
    this.platform = { id: spec.id, solids: [], delta: { e: 0, n: 0, h: 0 }, vel: { e: 0, n: 0, h: 0 }, mover: this };
  }

  /** Is it about and solid now? */
  get solid(): boolean {
    return this.active && !this.hidden;
  }

  /** Put it at a pose (from its driver, in `step`). */
  place(e: number, n: number, h: number, heading: number, pitch = 0, roll = 0): void {
    const p = this.pose;
    p.e = e;
    p.n = n;
    p.h = h;
    p.heading = heading;
    p.pitch = pitch;
    p.roll = roll;
    this.version++;
    moves++;
  }

  /** Put it at a pose and say it was there a step ago too (a new trip, a reset): nothing on it is carried. */
  teleport(e: number, n: number, h: number, heading: number, pitch = 0, roll = 0): void {
    this.place(e, n, h, heading, pitch, roll);
    Object.assign(this.prev, this.pose);
  }

  /** Its solids where its pose is now (worked out when first asked for after it moved). */
  solids(): readonly MoverSolid[] {
    if (this.builtFor === this.version) return this.solidList;
    this.builtFor = this.version;
    const p = this.pose;
    const k = this.scale;
    const c = Math.cos(p.heading);
    const s = Math.sin(p.heading);
    const sp = Math.sin(p.pitch);
    const sr = Math.sin(p.roll);
    // As scenery.ts placeShape: +x is (cos, −sin) in (e, n), +z (aft) is (−sin, −cos), for a bow on `heading`.
    let i = 0;
    for (const b of this.boxes) {
      const sd = this.solidList[i++]!;
      if (this.tilt) {
        // (O-74) Turned about the pose's point by the pitch: forward and up of the box's middle, and the level box
        // that holds the tipped piece.
        const cp = Math.cos(p.pitch);
        const yc = (b.y0 + b.y1) / 2;
        const hh = (b.y1 - b.y0) / 2;
        const fwd = -b.zc * cp - yc * sp;
        const up = -b.zc * sp + yc * cp;
        // (A box's half length is kept in metres; its heights in the shape's own units.)
        const half = b.hz * Math.abs(sp) + k * hh * cp;
        sd.e = p.e + k * (b.xc * c + fwd * s);
        sd.n = p.n - k * (b.xc * s - fwd * c);
        if (sd.kind === 'box') {
          sd.yaw = -p.heading;
          sd.hy = b.hz * cp + k * hh * Math.abs(sp);
        }
        sd.h0 = p.h + k * up - half;
        sd.h1 = p.h + k * up + half;
        continue;
      }
      const dy = k * (-b.zc * sp + b.xc * sr);
      sd.e = p.e + k * (b.xc * c - b.zc * s);
      sd.n = p.n - k * (b.xc * s + b.zc * c);
      if (sd.kind === 'box') sd.yaw = -p.heading;
      sd.h0 = p.h + k * b.y0 + dy;
      sd.h1 = p.h + k * b.y1 + dy;
    }
    for (const q of this.shape.posts) {
      const sd = this.solidList[i++]!;
      const dy = k * (-q.z * sp + q.x * sr);
      sd.e = p.e + k * (q.x * c - q.z * s);
      sd.n = p.n - k * (q.x * s + q.z * c);
      sd.h0 = p.h + k * q.y0 + dy;
      sd.h1 = p.h + k * q.y1 + dy;
    }
    return this.solidList;
  }

  /** Where to draw it between the step before (alpha 0) and now (1). */
  drawn(alpha: number, out: MoverPose = { e: 0, n: 0, h: 0, heading: 0, pitch: 0, roll: 0 }): MoverPose {
    const a = this.prev;
    const b = this.pose;
    const t = Math.max(0, Math.min(1, alpha));
    out.e = a.e + (b.e - a.e) * t;
    out.n = a.n + (b.n - a.n) * t;
    out.h = a.h + (b.h - a.h) * t;
    let d = b.heading - a.heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    out.heading = a.heading + d * t;
    out.pitch = a.pitch + (b.pitch - a.pitch) * t;
    out.roll = a.roll + (b.roll - a.roll) * t;
    return out;
  }

  /** Its top (m ODN) at (e, n), or −Infinity if no part of it is over that point. */
  topAt(e: number, n: number): number {
    let top = -Infinity;
    for (const s of this.solids()) if (s.h1 > top && inside2d(s, e, n)) top = s.h1;
    return top;
  }
}

/** Is (e, n) inside a solid's footprint (as world.ts insideSolid2d, without importing it). */
function inside2d(s: ScenerySolid, e: number, n: number): boolean {
  if (s.kind === 'cyl') return Math.hypot(e - s.e, n - s.n) <= s.r;
  const c = Math.cos(s.yaw);
  const sn = Math.sin(s.yaw);
  const de = e - s.e;
  const dn = n - s.n;
  return Math.abs(de * c + dn * sn) <= s.hx && Math.abs(-de * sn + dn * c) <= s.hy;
}

/**
 * Every driver and its movers (World.movers). The World asks it for the solids near a point or along a line; the
 * mission steps it once a step.
 */
export class Movers {
  /** Every mover of every driver. */
  readonly all: Mover[] = [];
  private readonly drivers: MoverDriver[] = [];
  /** The movers' clock (s): steps taken since the drivers were last reset. */
  t = 0;
  /** What the drivers said in the latest step (horns), for the mission to pass on. */
  readonly events: MoverEvent[] = [];
  private hiddenGroups: readonly string[] = [];
  /** Movers about, by the 32 m squares their plan touches (rebuilt when anything has moved, been added or hidden). */
  private readonly grid = new Map<number, Mover[]>();
  private gridFor = -1;
  private stamp = 0;

  /** `platforms`: the World's own list, which every mover's platform joins (so that the gull rides it). */
  constructor(private readonly platforms: Platform[]) {}

  /** Add a driver and its movers (a driver of the same name is replaced). */
  add(driver: MoverDriver): void {
    this.remove(driver.name);
    this.drivers.push(driver);
    for (const m of driver.movers) {
      this.all.push(m);
      this.platforms.push(m.platform);
      m.hidden = m.group !== undefined && this.hiddenGroups.includes(m.group);
    }
    this.gridFor = -1;
  }

  /** The movers about whose plan may come within `reach` of the box [e0, e1] × [n0, n1]: each once, by `fn`. */
  private each(e0: number, n0: number, e1: number, n1: number, reach: number, fn: (m: Mover) => void): void {
    // An active flag can change without a move (a car put away): the grid notes moves, so rebuild on either.
    if (this.gridFor !== moves) this.index();
    const i0 = Math.floor((e0 - reach) / CELL_M);
    const i1 = Math.floor((e1 + reach) / CELL_M);
    const j0 = Math.floor((n0 - reach) / CELL_M);
    const j1 = Math.floor((n1 + reach) / CELL_M);
    // A long line (a guard's sight over the harbour): every mover.
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > 64) {
      for (const m of this.all) if (m.solid) fn(m);
      return;
    }
    const st = ++this.stamp;
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const list = this.grid.get(cellKey(i, j));
        if (!list) continue;
        for (const m of list) {
          if (m.seen === st || !m.solid) continue;
          m.seen = st;
          fn(m);
        }
      }
    }
  }

  /** File each mover about under the squares its plan touches; most have not left theirs since the last time. */
  private index(): void {
    this.gridFor = moves;
    for (const m of this.all) {
      // (people) Most of the town's people stand still: not moved, not put away, nothing to file.
      if (m.indexed === m.version && m.indexedSolid === m.solid) continue;
      m.indexed = m.version;
      m.indexedSolid = m.solid;
      const p = m.pose;
      const r = m.radius;
      const want = m.solid ? ([Math.floor((p.e - r) / CELL_M), Math.floor((p.e + r) / CELL_M), Math.floor((p.n - r) / CELL_M), Math.floor((p.n + r) / CELL_M)] as const) : undefined;
      const had = m.filed;
      if (had && want && had[0] === want[0] && had[1] === want[1] && had[2] === want[2] && had[3] === want[3]) continue;
      if (had) this.file(m, had, false);
      m.filed = want ? [want[0], want[1], want[2], want[3]] : undefined;
      if (m.filed) this.file(m, m.filed, true);
    }
  }

  private file(m: Mover, c: readonly [number, number, number, number], add: boolean): void {
    for (let i = c[0]; i <= c[1]; i++) {
      for (let j = c[2]; j <= c[3]; j++) {
        const k = cellKey(i, j);
        let list = this.grid.get(k);
        if (!list) this.grid.set(k, (list = []));
        if (add) list.push(m);
        else {
          const x = list.indexOf(m);
          if (x >= 0) list.splice(x, 1);
        }
      }
    }
  }

  /** The movers about whose plan comes within `reach` of (e, n), each once, by `fn` (World.platformAt). */
  forNear(e: number, n: number, reach: number, fn: (m: Mover) => void): void {
    this.each(e, n, e, n, reach, (m) => {
      const de = m.pose.e - e;
      const dn = m.pose.n - n;
      const r = m.radius + reach;
      if (de * de + dn * dn <= r * r) fn(m);
    });
  }

  /** Take a driver and its movers out. */
  remove(name: string): void {
    const i = this.drivers.findIndex((d) => d.name === name);
    if (i < 0) return;
    const [d] = this.drivers.splice(i, 1);
    const gone = new Set(d!.movers);
    for (const m of gone) {
      if (m.filed) this.file(m, m.filed, false);
      m.filed = undefined;
      m.indexed = -1;
    }
    for (let k = this.all.length - 1; k >= 0; k--) if (gone.has(this.all[k]!)) this.all.splice(k, 1);
    for (let k = this.platforms.length - 1; k >= 0; k--) if (this.platforms[k]!.mover && gone.has(this.platforms[k]!.mover as Mover)) this.platforms.splice(k, 1);
  }

  driver<T extends MoverDriver>(name: string): T | undefined {
    return this.drivers.find((d) => d.name === name) as T | undefined;
  }

  get names(): string[] {
    return this.drivers.map((d) => d.name);
  }

  /** Leave out the movers of these groups (a vessel a file draws itself); the rest in. */
  hide(groups: readonly string[]): void {
    this.hiddenGroups = [...groups];
    for (const m of this.all) m.hidden = m.group !== undefined && groups.includes(m.group);
  }

  /**
   * One step: each driver moves its movers on; then each mover's platform says how far it went and turned, so that
   * what stands on it goes with it. Call after World.tick (which zeroes the platforms) and before the gull's step.
   */
  step(dt: number, ctx: Omit<MoverContext, 't' | 'emit'>): void {
    this.t += dt;
    this.events.length = 0;
    const was = this.was;
    was.length = this.all.length;
    const all = this.all;
    for (let i = 0; i < all.length; i++) {
      const m = all[i]!;
      const a = m.prev;
      const p = m.pose;
      a.e = p.e;
      a.n = p.n;
      a.h = p.h;
      a.heading = p.heading;
      a.pitch = p.pitch;
      a.roll = p.roll;
      was[i] = m.solid;
    }
    const full: MoverContext = { ...ctx, t: this.t, emit: (ev) => this.events.push(ev) };
    for (const d of this.drivers) d.step(dt, full);
    for (let i = 0; i < all.length; i++) settle(all[i]!, dt, was[i]!);
    // (A car put away, or one brought out, without a move.)
    this.gridFor = -1;
  }
  private readonly was: boolean[] = [];

  /** The solids of the movers about whose plan comes within `reach` of (e, n), appended to `out`. */
  near(e: number, n: number, reach: number, out: ScenerySolid[]): void {
    this.forNear(e, n, reach, (m) => {
      for (const s of m.solids()) out.push(s);
    });
  }

  /** The solids of the movers about whose plan comes within `reach` of the segment a→b (in plan), appended to `out`. */
  along(a: { e: number; n: number }, b: { e: number; n: number }, reach: number, out: ScenerySolid[]): void {
    const de = b.e - a.e;
    const dn = b.n - a.n;
    const l2 = de * de + dn * dn;
    this.each(Math.min(a.e, b.e), Math.min(a.n, b.n), Math.max(a.e, b.e), Math.max(a.n, b.n), reach, (m) => {
      const p = m.pose;
      const t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((p.e - a.e) * de + (p.n - a.n) * dn) / l2)) : 0;
      const qe = a.e + de * t - p.e;
      const qn = a.n + dn * t - p.n;
      const r = m.radius + reach;
      if (qe * qe + qn * qn > r * r) return;
      for (const s of m.solids()) out.push(s);
    });
  }

  /** The movers about within `reach` of (e, n) (their plan), nearest first. */
  moversNear(e: number, n: number, reach: number): Mover[] {
    return this.all
      .filter((m) => m.solid && Math.hypot(m.pose.e - e, m.pose.n - n) <= m.radius + reach)
      .sort((a, b) => Math.hypot(a.pose.e - e, a.pose.n - n) - Math.hypot(b.pose.e - e, b.pose.n - n));
  }

  /**
   * Whether a sphere (centre p, radius r) is caught inside a mover's solid: the mover would pin it against something.
   * Returns the mover and how high its top is over the sphere's point (m ODN), or undefined.
   */
  caught(p: V3, r: number): { mover: Mover; top: number } | undefined {
    const near: Mover[] = [];
    this.forNear(p.e, p.n, r, (m) => near.push(m));
    for (const m of near) {
      for (const s of m.solids()) {
        // Well inside it (more than a third of the body), not resting on its top or brushing its side.
        if (p.h - r * 0.4 > s.h1 || p.h + r * 0.4 < s.h0) continue;
        if (!insideShrunk(s, p.e, p.n, r * 0.35)) continue;
        if (p.h > s.h1 - 0.05) continue;
        let top = -Infinity;
        for (const q of m.solids()) if (inside2d(q, p.e, p.n) && q.h1 > top) top = q.h1;
        return { mover: m, top };
      }
    }
    return undefined;
  }
}

/** Is (e, n) inside the footprint by more than `by` (m)? */
function insideShrunk(s: ScenerySolid, e: number, n: number, by: number): boolean {
  if (s.kind === 'cyl') return Math.hypot(e - s.e, n - s.n) <= s.r - by;
  const c = Math.cos(s.yaw);
  const sn = Math.sin(s.yaw);
  const de = e - s.e;
  const dn = n - s.n;
  return Math.abs(de * c + dn * sn) <= s.hx - by && Math.abs(-de * sn + dn * c) <= s.hy - by;
}

/** After a step: the mover's platform says how far it went and turned (about where it was), and its velocity. */
function settle(m: Mover, dt: number, wasSolid: boolean): void {
  const a = m.prev;
  const b = m.pose;
  const pl = m.platform;
  const de = b.e - a.e;
  const dn = b.n - a.n;
  const dh = b.h - a.h;
  let dy = b.heading - a.heading;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  // Put away, brought out, or jumped (a new trip): nothing is carried, and it has no speed.
  if (!m.solid || !wasSolid || Math.hypot(de, dn, dh) > JUMP_M) {
    m.vel.e = m.vel.n = m.vel.h = 0;
    return;
  }
  m.vel.e = dt > 0 ? de / dt : 0;
  m.vel.n = dt > 0 ? dn / dt : 0;
  m.vel.h = dt > 0 ? dh / dt : 0;
  if (!de && !dn && !dh && !dy) return;
  pl.delta = { e: de, n: dn, h: dh };
  pl.vel = { e: m.vel.e, n: m.vel.n, h: m.vel.h };
  if (dy) pl.turn = { e: a.e, n: a.n, yaw: dy };
}
