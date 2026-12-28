/**
 * Kingswear's goods yard at work (the owner, 28 December 2026: "Please make Kingswear station a working yard."), as a
 * driver on the movers' home (./movers.ts). Research, plan and what is assumed: docs/1967/kingswear-yard.md.
 *
 * It is a driver beside the passenger trains' (./trains.ts) and not a working of it, so that no passenger train's time
 * can move: it reads their timetable and never writes to it, and has its own random stream. The one thing it asks of
 * them is the crossing's gates (`Trains.alsoShut`), which it only ever holds shut for longer.
 *
 * Two roads: W, the wharf line (the flush rails in the wharf's setts, then the road along the river wall), and M, the
 * reception road (`wharf-side`). Both run into the release road, over Waterhead bridge and up the Hoodown siding, and
 * so on to the running line where that siding rejoins it. `s` grows north along each. From where the wharf line joins
 * the release road the two paths are the same rails, a constant apart, so a rake there may change from one to the other:
 * that is the shunt. The part they share is the lead. The passenger service wants the lead once in three trains, for
 * the through train's engine to run round; `soonest` is the least time until it can, and no move over the lead begins
 * unless it can be clear before that with a minute and more in hand.
 *
 * A rake is its vehicles from south to north and the s of its south end. The shunter always works from the north end.
 */
import { Mover, type MoverContext, type MoverDriver } from './movers';
import { Rng } from './rng';
import { shapeFromData, type ShapeData } from './scenery';
import { RailPath, STOCK, TIMES, cut, join, type Pt, type Trains, type TrainsInput } from './trains';

export type GoodsKind = 'shunter' | 'mineral' | 'open' | 'sheeted' | 'goods-van' | 'container' | 'tank' | 'bolster' | 'brake';

/** Length over buffers and half the wheelbase (m): figures as generally quoted (A). */
export const GOODS_STOCK: Readonly<Record<GoodsKind, { len: number; half: number }>> = {
  shunter: { len: 7.9, half: 1.37 },
  mineral: { len: 6.2, half: 1.37 },
  open: { len: 6.2, half: 1.52 },
  sheeted: { len: 6.2, half: 1.52 },
  'goods-van': { len: 6.4, half: 1.52 },
  container: { len: 6.4, half: 1.52 },
  tank: { len: 6.6, half: 1.52 },
  bolster: { len: 8.2, half: 2.1 },
  brake: { len: 8.4, half: 2.44 },
};

/** The yard's roads, added to what the trains are given (src/gull/view/trainPlan.ts). */
export interface YardRoads {
  wharfRoad: readonly Pt[];
  wharf: readonly Pt[];
  wharfSide: readonly Pt[];
}
export type GoodsInput = Pick<TrainsInput, 'main' | 'roads' | 'railTop'> & { yard: YardRoads; shapes: Readonly<Record<string, ShapeData>> };

/** The files in which the yard works. In the rest its vehicles stand where they were left. */
export const YARD_WORKS: ReadonlySet<string> = new Set(['free', 'm1', 'm3', 'm4']);

/** The train's wagons from the engine's end to the van's, as it comes in. */
export const TRAIN_WAGONS: readonly GoodsKind[] = ['mineral', 'container', 'goods-van', 'sheeted', 'bolster', 'tank'];
/** The yard's own two. */
const LOCAL_WAGONS: readonly GoodsKind[] = ['open', 'mineral'];

const SPEED = { line: 11.18, points: 4.47, light: 4.0, shunt: 3.0, creep: 0.8 } as const;
const ACCEL = 0.3;
const BRAKE = 0.4;
/** Seconds to couple or uncouple with the pole. */
const HOOK_S = 7;
/** How long the wagons stand at the wharf before they are made up for home (s). */
const WHARF_S = 45;
/** The most a move over the lead or the running line may lose to a gull on the rails (s); after it the engine only whistles. */
export const LOST_MOST = 60;
const GULL_LOOK = 25;
const GULL_GAP = 4;
const GULL_PATIENCE = 9;
/** Time in hand required beyond a move's own time and what a gull may cost it (s). */
const IN_HAND = 25;

/** Where things stand on W (s of a rake's south end). */
export const W_AT = { shed: 5, wharf: 108, idle: 26 } as const;
/** In a file where the yard is still: about where the wagons stood when it was idle. */
const STILL = { local: 52, wharf: 130, shunter: 204 } as const;
const M_BUFFERS = 3.2;

interface Car {
  kind: GoodsKind | 'loco';
  mover: Mover;
  flip: boolean;
}
export interface GoodsRake {
  path: RailPath;
  /** s of the south end. */
  lo: number;
  /** South to north. */
  cars: Car[];
  v: number;
  way: 1 | -1;
}

export type YardPhase = 'still' | 'empty' | 'arriving' | 'work' | 'ready' | 'drawing' | 'waiting' | 'leaving';

/** One thing the shunter's or the train's crew does: true when done. */
type Task = (dt: number) => boolean;

export class GoodsYard implements MoverDriver {
  readonly name = 'goods';
  readonly movers: Mover[] = [];
  readonly W: RailPath;
  readonly M: RailPath;
  /** s on M and on W where the wharf line joins the release road; and M less W on the shared rails. */
  readonly joinM: number;
  readonly joinW: number;
  readonly shift: number;
  /** s on M where the reception road joins the release road, where Hoodown begins, and where it meets the running line. */
  readonly sideJoin: number;
  readonly hoodS: number;
  readonly mainS: number;
  /** The running line's s less M's, north of `mainS`. */
  readonly toMain: number;
  /** The front of an engine or a train held at the end of the Hoodown siding stops here (s on M), clear of the running line. */
  readonly holdS: number;
  phase: YardPhase = 'empty';
  /** Every rake about. */
  rakes: GoodsRake[] = [];
  /** Moves over the lead begun, and the last one's time in hand when it cleared (s): for the tests. */
  readonly kept: number[] = [];
  /** What the shunter is at: for the men and the view ('couple', 'draw', 'set back', 'stand'). */
  doing = 'stand';
  private readonly pool = new Map<GoodsKind | 'loco', Mover[]>();
  private tasks: Task[] = [];
  private trainTasks: Task[] = [];
  private wait = 0;
  private lost = 0;
  private gullWait = 0;
  private horns = 0;
  /** Which passenger train the last goods train came behind (Trains.train), so that it comes once. */
  private cameBehind = -1;
  private rng = new Rng(1967);
  private emit: (sound: string, at: { e: number; n: number; h: number }) => void = () => {};
  private ctx?: MoverContext;
  private shunter!: GoodsRake;
  private engine?: GoodsRake;
  private leadOut = false;

  constructor(
    o: GoodsInput,
    private readonly trains: Trains,
  ) {
    const rel = o.roads.release;
    const relEnd = rel[rel.length - 1]!;
    const ob = o.roads.overBridge;
    const obEnd = ob[ob.length - 1]!;
    const hood = o.roads.hoodown;
    const hoodEnd = hood[hood.length - 1]!;
    const wharfEnd = o.yard.wharf[o.yard.wharf.length - 1]!;
    const sideEnd = o.yard.wharfSide[o.yard.wharfSide.length - 1]!;
    const main = new RailPath(o.main.pts, () => 0);
    const mouth = main.at(o.main.tunnels[0]?.[1] ?? main.len);
    const on = join(ob, cut(hood, obEnd, hoodEnd), cut(o.main.pts, hoodEnd, [mouth.e, mouth.n]));
    this.W = new RailPath(join(o.yard.wharfRoad, o.yard.wharf, cut(rel, wharfEnd, relEnd), on), o.railTop).even(4);
    this.M = new RailPath(join(o.yard.wharfSide, cut(rel, sideEnd, wharfEnd), cut(rel, wharfEnd, relEnd), on), o.railTop).even(4);
    this.joinM = this.M.project(wharfEnd[0], wharfEnd[1]).s;
    this.joinW = this.W.project(wharfEnd[0], wharfEnd[1]).s;
    this.shift = this.M.len - this.W.len;
    this.sideJoin = this.M.project(sideEnd[0], sideEnd[1]).s;
    this.hoodS = this.M.project(obEnd[0], obEnd[1]).s;
    this.mainS = this.M.project(hoodEnd[0], hoodEnd[1]).s;
    this.toMain = main.project(hoodEnd[0], hoodEnd[1]).s - this.mainS;
    // Clear of the running line: 3.4 m between centres, as the station's roads are laid.
    let hold = this.mainS;
    for (; hold > this.hoodS; hold -= 0.5) {
      const p = this.M.at(hold);
      if (main.project(p.e, p.n).d >= 3.4) break;
    }
    this.holdS = hold - 2;
    const need = new Map<GoodsKind | 'loco', number>([['shunter', 1], ['brake', 1], ['loco', 1]]);
    for (const k of [...TRAIN_WAGONS, ...LOCAL_WAGONS]) need.set(k, (need.get(k) ?? 0) + 1);
    for (const [kind, count] of need) {
      const data = o.shapes[kind];
      if (!data) throw new Error(`goods yard: no shape for ${kind} (run tools/movers-shapes.ts)`);
      const list: Mover[] = [];
      for (let i = 0; i < count; i++) {
        const m = new Mover({ id: `goods:${kind}:${i}`, kind, shape: shapeFromData(data), tag: 'train', sight: true, group: 'goods-yard' });
        m.active = false;
        list.push(m);
        this.movers.push(m);
      }
      this.pool.set(kind, list);
    }
    this.reset(1, 'free');
  }

  // ------------------------------------------------------------------ rakes

  static len(kind: GoodsKind | 'loco'): number {
    return kind === 'loco' ? STOCK.loco.len : GOODS_STOCK[kind].len;
  }
  length(r: GoodsRake): number {
    return r.cars.reduce((a, c) => a + GoodsYard.len(c.kind), 0);
  }
  hi(r: GoodsRake): number {
    return r.lo + this.length(r);
  }
  private car(kind: GoodsKind | 'loco', i = 0): Car {
    return { kind, mover: this.pool.get(kind)![i]!, flip: false };
  }
  private put(path: RailPath, lo: number, cars: Car[]): GoodsRake {
    const r: GoodsRake = { path, lo, cars, v: 0, way: 1 };
    this.rakes.push(r);
    return r;
  }
  /** Part a rake: `n` vehicles stay at its south end; the rest come away as a rake of their own. */
  private part(r: GoodsRake, n: number): GoodsRake {
    const stay = r.cars.slice(0, n);
    const go = r.cars.slice(n);
    const at = r.lo + stay.reduce((a, c) => a + GoodsYard.len(c.kind), 0);
    r.cars = stay;
    return this.put(r.path, at, go);
  }
  /** Couple `b`, whose south end is at `a`'s north end, onto it. The rake kept is `b`, which moves. */
  private couple(a: GoodsRake, b: GoodsRake): void {
    b.lo = a.lo;
    b.cars = [...a.cars, ...b.cars];
    this.rakes = this.rakes.filter((r) => r !== a);
  }
  /** Change a rake that is wholly on the shared rails to the other road. */
  private change(r: GoodsRake, to: RailPath): void {
    if (r.path === to) return;
    r.lo += to === this.M ? this.shift : -this.shift;
    r.path = to;
  }

  // ------------------------------------------------------------------ the passenger service, read only

  /** The least time (s) in which a passenger front can run from `a` to `b` on the running line, by its limits. */
  private static runS(a: number, b: number): number {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const part = (x0: number, x1: number, v: number) => Math.max(0, Math.min(hi, x1) - Math.max(lo, x0)) / v;
    return 0.93 * (part(0, 430, 4.47) + part(430, 1520, 11.18) + part(1520, 1e6, 17.88));
  }

  /** The least time (s) until the through train's engine can come onto the lead; 0 while it is there or about to be. */
  soonest(): number {
    const t = this.trains;
    const mouth = t.tunnel[0];
    const n = ((t.train % 3) + 3) % 3;
    const dmuIn = GoodsYard.runS(mouth, 0);
    const dmuOut = GoodsYard.runS(0, mouth);
    const call = dmuIn + TIMES.dmuStand + dmuOut + TIMES.away;
    const thr = GoodsYard.runS(mouth, t.throughStop) + TIMES.throughStand + TIMES.release + TIMES.turn;
    const lo = t.rake ? Math.min(t.rake.head, mouth) : 0;
    if (n === 2) {
      switch (t.leg) {
        case 'in':
          return GoodsYard.runS(lo, t.throughStop) + TIMES.throughStand + TIMES.release + TIMES.turn;
        case 'stand':
          return Math.max(0, TIMES.throughStand - t.legT) + TIMES.release + TIMES.turn;
        case 'release':
          return Math.max(0, TIMES.release - t.legT) + TIMES.turn;
        case 'draw':
          return TIMES.turn;
        case 'turn-1':
          return Math.max(0, TIMES.turn - t.legT);
        case 'rr-out':
        case 'turn-2':
        case 'rr-back':
          return 0;
        case 'couple':
        case 'stand2':
          return TIMES.away + 2 * call + thr;
        case 'out':
          return GoodsYard.runS(Math.min(t.rake?.head ?? 0, mouth), mouth) + TIMES.away + 2 * call + thr;
        default:
          return Math.max(0, TIMES.away - t.legT) + 2 * call + thr;
      }
    }
    const after = n === 0 ? call : 0;
    switch (t.leg) {
      case 'in':
        return GoodsYard.runS(lo, 0) + TIMES.dmuStand + dmuOut + TIMES.away + after + thr;
      case 'stand':
        return Math.max(0, TIMES.dmuStand - t.legT) + dmuOut + TIMES.away + after + thr;
      case 'out':
        return GoodsYard.runS(Math.min(t.rake?.head ?? 0, mouth), mouth) + TIMES.away + after + thr;
      default:
        // Away before the next: the count goes up when it comes.
        return Math.max(0, TIMES.away - t.legT) + (n === 0 ? call + thr : thr);
    }
  }

  // ------------------------------------------------------------------ a file

  reset(seed: number, id = 'free'): void {
    this.rng = new Rng((seed >>> 0) ^ 0x60d5);
    this.rakes = [];
    this.tasks = [];
    this.trainTasks = [];
    this.wait = this.lost = this.gullWait = this.horns = 0;
    this.kept.length = 0;
    this.engine = undefined;
    this.leadOut = false;
    this.cameBehind = -1;
    this.doing = 'stand';
    const t = this.trains;
    const wagons = () => TRAIN_WAGONS.map((k) => this.car(k));
    const locals = () => LOCAL_WAGONS.map((k) => this.car(k, k === 'mineral' ? 1 : 0));
    if (!YARD_WORKS.has(id)) {
      this.phase = 'still';
      this.put(this.W, STILL.local, locals());
      this.put(this.W, STILL.wharf, [...wagons(), this.car('brake')]);
      this.shunter = this.put(this.W, STILL.shunter, [this.car('shunter')]);
    } else {
      const loc = this.put(this.W, W_AT.shed, locals());
      this.shunter = this.put(this.W, this.hi(loc) + this.rng.range(6, 14), [this.car('shunter')]);
      const n = ((t.train % 3) + 3) % 3;
      const head = t.rake?.head ?? 0;
      this.phase = 'empty';
      if (n === 0 && t.leg === 'in' && head <= t.crossingS) {
        // The goods train is already on its way, as far behind the unit as it always is.
        this.come(head + (t.tunnel[0] - t.crossingS));
      } else if (n === 1 || (n === 0 && t.leg === 'stand')) {
        this.engine = this.put(this.M, M_BUFFERS, [this.car('loco'), ...wagons(), this.car('brake')]);
        this.phase = 'work';
        this.tasks = this.workJob();
      } else if (n === 2 && t.leg === 'in') {
        const r = this.put(this.M, 0, [this.car('brake'), ...wagons(), this.car('loco')]);
        r.lo = this.holdS - this.length(r);
        this.engine = r;
        this.phase = 'waiting';
      }
    }
    this.place(true);
  }

  /** The goods train is on the running line with its front (its engine, south end) at main s `at`. */
  private come(at: number): void {
    const r = this.put(this.M, at - this.toMain, [this.car('loco'), ...TRAIN_WAGONS.map((k) => this.car(k)), this.car('brake')]);
    r.v = SPEED.line;
    r.way = -1;
    this.engine = r;
    this.phase = 'arriving';
    this.cameBehind = this.trains.train;
    this.lost = 0;
  }

  // ------------------------------------------------------------------ moving

  /** The speed a rake may have at a front of `s` on its path: the running line's, the points', the yard's. */
  private limit(r: GoodsRake, front: number, light: boolean): number {
    const s = r.path === this.M ? front : front + this.shift;
    if (s > this.mainS + 30) return SPEED.line;
    if (s > this.hoodS) return SPEED.points;
    return light ? SPEED.light : SPEED.shunt;
  }

  /** Move a rake so that its south end comes to `to`; true when it is there. */
  private go(r: GoodsRake, to: number, dt: number, light = false): boolean {
    const d = to - r.lo;
    const way: 1 | -1 = d >= 0 ? 1 : -1;
    if (r.v < 0.05) r.way = way;
    const front = way === 1 ? this.hi(r) : r.lo;
    let room = Math.abs(d);
    if (room < 0.01) {
      r.lo = to;
      r.v = 0;
      return true;
    }
    let creep = false;
    const g = this.ctx?.gull;
    let ahead = Infinity;
    if (g?.onFoot) {
      const fp = r.path.at(front);
      const look = (r.v * r.v) / (2 * BRAKE) + GULL_LOOK;
      if (Math.hypot(g.pos.e - fp.e, g.pos.n - fp.n) < look + 3) {
        for (let x = 0; x <= look; x += 1) {
          const s = front + way * x;
          if (s < 0 || s > r.path.len) break;
          const q = r.path.at(s);
          const top = r.path.top(s);
          if (Math.hypot(g.pos.e - q.e, g.pos.n - q.n) < 1.6 && g.pos.h > top - 0.8 && g.pos.h < top + 1.6) {
            ahead = x;
            break;
          }
        }
      }
    }
    if (ahead < Infinity) {
      if (this.horns === 0 || this.gullWait >= this.horns * 5) {
        if (this.horns < 4) {
          this.horns++;
          const p = r.path.at(front);
          this.emit('train_horn', { e: p.e, n: p.n, h: r.path.top(front) + 2.6 });
        }
      }
      if (this.lost < LOST_MOST) {
        this.lost += dt;
        if (r.v < 0.05) this.gullWait += dt;
        if (this.gullWait >= GULL_PATIENCE) creep = true;
        else room = Math.min(room, ahead - GULL_GAP);
      }
    } else {
      this.gullWait = 0;
      this.horns = 0;
    }
    let lim = this.limit(r, front, light);
    for (const x of [10, 25, 60, 140]) lim = Math.min(lim, this.limit(r, front + way * x, light) + Math.sqrt(2 * BRAKE * x));
    // Within a wagon's length of what it is going to, at a walk: men are working there.
    if (Math.abs(d) < 6 && way === -1) lim = Math.min(lim, 1.2);
    if (creep) lim = Math.min(lim, SPEED.creep);
    const may = room <= 0 ? 0 : Math.min(lim, Math.sqrt(2 * BRAKE * room) + 0.05);
    r.v = may > r.v ? Math.min(may, r.v + ACCEL * dt) : Math.max(may, r.v - 2 * BRAKE * dt);
    r.lo += way * Math.min(r.v * dt, Math.max(0, room));
    return false;
  }

  /** The time a move of `m` metres over the lead takes at a shunt's pace, with what is lost starting and stopping (s). */
  private static shuntS(m: number): number {
    return m / SPEED.shunt + 3 * (SPEED.shunt / ACCEL);
  }

  // ------------------------------------------------------------------ the crews' tasks

  private pause(s: number, what: string, sound?: string): Task {
    let begun = false;
    return (dt) => {
      if (!begun) {
        begun = true;
        this.wait = s;
        this.doing = what;
        if (sound) this.hear(sound, this.shunter);
      }
      this.wait -= dt;
      return this.wait <= 0;
    };
  }

  private hear(sound: string, r: GoodsRake, atNorth = false): void {
    const s = atNorth ? this.hi(r) : r.lo;
    const p = r.path.at(s);
    this.emit(sound, { e: p.e, n: p.n, h: r.path.top(s) + 1 });
  }

  /** Wait until the lead can be taken for `m` metres of moves and given up in time; then take it. */
  private takeLead(m: number): Task {
    return () => {
      const need = GoodsYard.shuntS(m) + LOST_MOST + IN_HAND;
      if (this.soonest() < need || (this.phase !== 'work' && this.phase !== 'ready')) {
        this.doing = 'stand';
        return false;
      }
      this.lost = 0;
      this.leadOut = true;
      this.hear('guard_whistle', this.shunter);
      return true;
    };
  }
  private giveLead(): Task {
    return () => {
      this.leadOut = false;
      this.kept.push(this.soonest());
      return true;
    };
  }

  /** The shunter's rake: north clear of the wharf line's points, over to the other road, and south to `to()`. */
  private over(to: RailPath, at: () => number, light: boolean): Task[] {
    return [
      (dt) => {
        const r = this.shunter;
        this.doing = 'draw';
        return this.go(r, (r.path === this.M ? this.joinM : this.joinW) + 7, dt, light);
      },
      () => {
        this.change(this.shunter, to);
        return true;
      },
      (dt) => {
        this.doing = 'set back';
        return this.go(this.shunter, at(), dt, light);
      },
    ];
  }

  /** The distance (m) of a trip from one road to the other, for the lead's reckoning. */
  private trip(fromM: number, fromW: number): number {
    return this.joinM + 7 - fromM + (this.joinW + 7 - fromW);
  }

  /** Put the train's wagons on the wharf, and make them up again with the van at the tail. */
  private workJob(): Task[] {
    const n = TRAIN_WAGONS.length;
    let left: GoodsRake;
    let van: GoodsRake;
    const act = (f: () => void): Task => () => {
      f();
      return true;
    };
    const wagonsL = TRAIN_WAGONS.reduce((a, k) => a + GOODS_STOCK[k].len, 0);
    const vanL = GOODS_STOCK.brake.len;
    const mTop = M_BUFFERS + STOCK.loco.len + wagonsL + vanL;
    return [
      this.takeLead(this.trip(mTop, W_AT.idle)),
      ...this.over(this.M, () => this.hi(this.engine!), true),
      this.pause(HOOK_S, 'couple', 'buffers_clank'),
      act(() => {
        // The engine stays; the shunter has the rest.
        const rest = this.part(this.engine!, 1);
        this.couple(rest, this.shunter);
      }),
      this.giveLead(),
      this.takeLead(this.trip(M_BUFFERS, W_AT.wharf)),
      ...this.over(this.W, () => W_AT.wharf, false),
      this.pause(HOOK_S, 'couple', 'wagon_brake'),
      this.giveLead(),
      // The engine runs light to Hoodown, out of everybody's way.
      this.takeLead(this.holdS - M_BUFFERS),
      (dt) => this.go(this.engine!, this.holdS - STOCK.loco.len, dt, true),
      this.giveLead(),
      this.pause(WHARF_S, 'stand'),
      act(() => {
        // The van first, alone.
        const s = this.shunter;
        const vs = this.part(s, n);
        left = s;
        this.shunter = vs;
      }),
      this.takeLead(this.trip(M_BUFFERS, W_AT.wharf)),
      ...this.over(this.M, () => M_BUFFERS, false),
      this.pause(HOOK_S, 'couple', 'wagon_brake'),
      act(() => {
        const s = this.shunter;
        this.shunter = this.part(s, 1);
        van = s;
      }),
      this.giveLead(),
      this.takeLead(this.trip(M_BUFFERS, W_AT.wharf)),
      ...this.over(this.W, () => this.hi(left), true),
      this.pause(HOOK_S, 'couple', 'buffers_clank'),
      act(() => this.couple(left, this.shunter)),
      this.giveLead(),
      this.takeLead(this.trip(M_BUFFERS, W_AT.wharf)),
      ...this.over(this.M, () => this.hi(van), false),
      this.pause(HOOK_S, 'couple', 'buffers_clank'),
      act(() => {
        this.couple(van, this.shunter);
        const s = this.shunter;
        this.shunter = this.part(s, n + 1);
        van = s;
      }),
      this.giveLead(),
      this.takeLead(this.trip(M_BUFFERS + vanL + wagonsL, W_AT.idle)),
      ...this.over(this.W, () => W_AT.idle, true),
      this.giveLead(),
      this.takeLead(this.holdS - M_BUFFERS),
      (dt) => this.go(this.engine!, this.hi(van), dt, true),
      this.pause(HOOK_S, 'couple', 'buffers_clank'),
      act(() => {
        this.couple(van, this.engine!);
        this.phase = 'ready';
      }),
      this.giveLead(),
    ];
  }

  /** Between trains: the yard's own two wagons from the shed's end to the wharf and back, all on W. */
  private localJob(): Task[] {
    let loc: GoodsRake;
    const find = () => this.rakes.find((r) => r.path === this.W && r.cars[0]!.kind === LOCAL_WAGONS[0])!;
    const act = (f: () => void): Task => () => {
      f();
      return true;
    };
    const move = (to: number): Task[] => [
      act(() => {
        loc = find();
        this.lost = 0;
      }),
      (dt) => {
        this.doing = 'set back';
        return this.go(this.shunter, this.hi(loc), dt, true);
      },
      this.pause(HOOK_S, 'couple', 'buffers_clank'),
      act(() => this.couple(loc, this.shunter)),
      this.pause(2, 'couple', 'guard_whistle'),
      (dt) => {
        this.doing = to > this.shunter.lo ? 'draw' : 'set back';
        return this.go(this.shunter, to, dt);
      },
      this.pause(HOOK_S, 'couple', 'wagon_brake'),
      act(() => {
        const s = this.shunter;
        this.shunter = this.part(s, LOCAL_WAGONS.length);
      }),
      (dt) => {
        this.doing = 'draw';
        return this.go(this.shunter, to + 12.4 + 9, dt, true);
      },
      this.pause(this.rng.range(20, 45), 'stand'),
    ];
    return [...move(W_AT.wharf + 6), ...move(W_AT.shed)];
  }

  // ------------------------------------------------------------------ the step

  step(dt: number, ctx: MoverContext): void {
    if (dt <= 0 || this.phase === 'still') return;
    const quiet = this.movers[0]!.hidden;
    this.ctx = ctx;
    this.emit = quiet ? () => {} : (sound, at) => ctx.emit({ type: 'horn', sound, at, mover: 'goods' });
    const t = this.trains;
    const n = ((t.train % 3) + 3) % 3;
    if (this.phase === 'empty' && n === 0 && t.leg === 'in' && t.train !== this.cameBehind && t.rake && t.rake.head <= t.crossingS && t.rake.head > t.crossingS - 60) this.come(t.tunnel[0]);
    const e = this.engine;
    if (this.phase === 'arriving' && e && this.go(e, M_BUFFERS, dt)) {
      this.hear('train_brakes', e);
      this.phase = 'work';
    } else if (this.phase === 'ready' && e && !this.leadOut && (n === 1 || (n === 2 && t.leg === 'in')) && this.soonest() > this.drawUpS(e) + LOST_MOST + IN_HAND) {
      this.phase = 'drawing';
      this.lost = 0;
    } else if (this.phase === 'drawing' && e && this.go(e, this.holdS - this.length(e), dt, true)) this.phase = 'waiting';
    else if (this.phase === 'waiting' && e && n === 2 && t.rake && t.leg === 'in' && t.rake.head + 150 < this.mainS + this.toMain - 10) {
      this.phase = 'leaving';
      this.lost = 0;
      this.hear('train_horn', e, true);
    } else if (this.phase === 'waiting' && n === 2 && t.leg !== 'in' && t.leg !== 'away' && t.leg !== 'out' && e) {
      // Too late behind this one: it was held up. It goes all the same while the platform is still occupied.
      if (t.leg === 'stand' || t.leg === 'release' || t.leg === 'draw' || t.leg === 'turn-1') this.phase = 'leaving';
    } else if (this.phase === 'leaving' && e && this.go(e, t.tunnel[0] - this.toMain + 8, dt)) {
      this.rakes = this.rakes.filter((r) => r !== e);
      this.engine = undefined;
      this.phase = 'empty';
    }
    // The shunter's crew.
    if (!this.tasks.length) {
      if (this.phase === 'work') this.tasks = this.workJob();
      else if (this.phase !== 'arriving') this.tasks = this.localJob();
      else this.doing = 'stand';
    }
    if (this.tasks.length && this.tasks[0]!(dt)) this.tasks.shift();
    this.place(false);
  }

  private drawUpS(r: GoodsRake): number {
    return (this.holdS - this.hi(r)) / SPEED.shunt + 30;
  }

  /** Does a goods train want Britannia Crossing's gates across the road? */
  wantsGates(): boolean {
    const e = this.engine;
    if (!e || (this.phase !== 'arriving' && this.phase !== 'leaving')) return false;
    const lo = e.lo + this.toMain;
    const hi = lo + this.length(e);
    const x = this.trains.crossingS;
    if (lo < x + 8 && hi > x - 8) return true;
    return this.phase === 'arriving' ? lo > x && lo - x < 400 : hi < x && x - hi < 400;
  }

  private place(jump: boolean): void {
    const seen = new Set<Mover>();
    const tun = this.trains.tunnel;
    for (const r of this.rakes) {
      let at = r.lo;
      for (const c of r.cars) {
        const k = c.kind === 'loco' ? STOCK.loco : GOODS_STOCK[c.kind];
        const mid = at + k.len / 2;
        at += k.len;
        const m = c.mover;
        const ms = (r.path === this.M ? mid : mid + this.shift) + this.toMain;
        const onMain = ms > this.mainS + this.toMain;
        if (onMain && ms > tun[0] + 3) continue;
        seen.add(m);
        m.data['alight'] = onMain && ms > tun[0] - 150;
        const a = r.path.at(mid - k.half);
        const b = r.path.at(mid + k.half);
        const ha = r.path.top(mid - k.half);
        const hb = r.path.top(mid + k.half);
        const heading = Math.atan2(b.e - a.e, b.n - a.n);
        const pitch = Math.atan2(hb - ha, 2 * k.half);
        const e = (a.e + b.e) / 2;
        const n = (a.n + b.n) / 2;
        const h = (ha + hb) / 2;
        if (jump || !m.active) m.teleport(e, n, h, heading, pitch);
        else if (r.v > 0 || Math.abs(m.pose.e - e) + Math.abs(m.pose.n - n) > 1e-6 || m.vel.e !== 0 || m.vel.n !== 0) m.place(e, n, h, heading, pitch);
        m.active = true;
      }
    }
    for (const m of this.movers) if (!seen.has(m)) m.active = false;
  }
}
