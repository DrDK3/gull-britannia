/**
 * The orders' observer of one run (O-117), as MedalWatch is the medals': attached to a mission's `watchers`, it keeps
 * the OrderTally from what the mission and its parts already count, on the mission's clock, and says which of today's
 * orders the run has done and what counts towards the week's. It changes nothing that is played; all it may do is have
 * Mother say one line. Free flight asks it where the marker goes (`aim`).
 */
import { FieldWatch } from './fieldbook';
import { Mode } from './gull';
import { HELI_STATIONS } from './helicopters';
import { rideKind, UNDER_WAY } from './medals';
import type { Mission, Results } from './mission';
import { creaturesOf, emptyOrderTally, LOW_FROM_N, LOW_M, LOW_TO_N, orderOf, RIDES, roundOf, stationName, TOWERS, WATCH, weeklyFor, weekOf, type Credit, type Order, type OrderTally } from './orders';
import { beat } from './story';
import { HOLD, STATIONS, type Point, type Survey } from './survey';
import { HAUNTS } from './wildlifePlan';
import { v3, type V3 } from './world';

/** What the watch is told at the start. */
export interface OrdersStart {
  day: number;
  /** Today's orders as dealt, and those of them done already. */
  deal: readonly string[];
  done: readonly string[];
  /** The week's standing order: how many it has, and whether it is done. */
  week: { got: number; done: boolean };
}

/** Mother on an order done (story/common.ts), in turn by the day. */
export const ORDER_DONE = 'common.order_done';
export const DAY_DONE = 'common.orders_all';
export const WEEK_DONE = 'common.week_done';
/** The river run's gate, for the marker: mid-river abreast of the Higher Ferry, and off the castle. */
export const LOW_GATE = { e: -120, n: LOW_FROM_N + 15 } as const;
export const LOW_END = { e: 640, n: LOW_TO_N - 30 } as const;

export class OrdersWatch {
  readonly tally: OrderTally;
  /** Orders done, and credits towards the week, since the controller last took them. */
  private fresh: string[] = [];
  private credits: Credit[] = [];
  private readonly closed = new Set<string>();
  private on?: { id: string; t: number };
  private lunches = 0;
  private species = 0;
  private weekLeft: number;
  /** The towers: seconds left, once off the cupola. */
  private clock: number | undefined;
  private armed = false;
  private running = false;
  private jetFlight = 0;
  private heli = { n: 0, t: 0 };
  private readonly spots = new Map<string, Point>();

  constructor(
    readonly m: Mission,
    readonly start: OrdersStart,
  ) {
    this.tally = emptyOrderTally(m.id);
    for (const k of start.done) this.closed.add(k);
    this.weekLeft = start.week.done ? 0 : Math.max(1, weeklyFor(weekOf(start.day)).need - start.week.got);
  }

  attach(): this {
    this.m.watchers.push(this);
    return this;
  }

  /** Today's orders, done or not, in the order they were dealt. */
  get orders(): Order[] {
    return this.start.deal.map(orderOf).filter((x): x is Order => !!x);
  }
  isDone(key: string): boolean {
    return this.closed.has(key);
  }
  /** What is still to do and may be done in this run. */
  get open(): Order[] {
    return this.orders.filter((o) => !this.closed.has(o.key));
  }

  /** (firstweek) On her feet on the boat that an open order is to travel by. */
  aboard(): boolean {
    const g = this.m.gull;
    const on = g.mode === Mode.Ground ? g.riding?.mover?.group : undefined;
    return !!on && this.open.some((o) => o.kind.id === 'ride' && RIDES.find((r) => r.id === o.param)?.group === on);
  }

  take(): { done: string[]; credits: Credit[] } {
    const out = { done: this.fresh, credits: this.credits };
    this.fresh = [];
    this.credits = [];
    return out;
  }

  step(dt: number): void {
    this.read(dt);
    this.check();
  }

  /** The file is over. Call once, with the review. */
  finish(r: Results): void {
    this.read(0);
    if (r.outcome === 'complete') {
      this.tally.closed = { id: r.missionId, sitting: r.sitting === 2 ? 2 : 1, grade: r.grade, alert: this.m.alert.peak };
      this.credit({ kind: 'file', what: r.missionId });
    }
    this.check();
  }

  /** The time left on the way between the towers (s), while it runs. */
  get timeLeft(): number | undefined {
    return this.clock;
  }

  /** An order's line on the bill in flight: a round names the station the marker is on (`at`), and each how far on it is. */
  line(o: Order, at?: string): string {
    const p = this.progress(o);
    const title = o.kind.id === 'round' && at ? `Walk the round: ${stationName(at).replace(/^The /, 'the ')}` : o.kind.title(o.param);
    return p ? `${title} (${p})` : title;
  }

  /** The station of a round the marker is on: the nearest not yet stood on. */
  roundNext(o: Order, spot: (id: string) => Point | undefined): string | undefined {
    if (o.kind.id !== 'round') return undefined;
    const g = this.m.gull.pos;
    const far = (id: string) => {
      const p = spot(id);
      return p ? Math.hypot(p.e - g.e, p.n - g.n) : Infinity;
    };
    return roundOf(o.param)
      .filter((s) => !this.tally.stood.includes(s))
      .reduce<string | undefined>((b, s) => (b === undefined || far(s) < far(b) ? s : b), undefined);
  }

  /** How far on an order is, as the plate says it. */
  progress(o: Order): string | undefined {
    if (o.kind.id === 'towers') return this.clock === undefined ? undefined : `${Math.ceil(this.clock)} s left`;
    return o.kind.progress?.(this.tally, o.param);
  }

  private credit(c: Credit): void {
    const w = weeklyFor(weekOf(this.start.day));
    this.credits.push(c);
    if (w.of !== c.kind || this.weekLeft <= 0) return;
    // (Stations and species already on the week's list are not known here: the book has the last word.)
    this.weekLeft--;
  }

  private check(): void {
    for (const o of this.open) {
      if (!o.kind.done(this.tally, o.param)) continue;
      this.closed.add(o.key);
      this.fresh.push(o.key);
      this.credit({ kind: 'order', what: o.key });
      if (!this.m.running) continue;
      const all = !this.open.length;
      const id = all ? DAY_DONE : ORDER_DONE;
      const n = beat(id).lines.length;
      this.m.sayLine(id, (this.start.day * 3 + this.closed.size) % n);
    }
  }

  private read(dt: number): void {
    const m = this.m;
    const g = m.gull;
    const t = this.tally;
    const still = g.mode === Mode.Ground;
    // Stations stood on, fixed or not (free flight: only it has them).
    const survey = (m as unknown as { survey?: Survey }).survey;
    const s = survey && still ? survey.stationAt(g.pos) : undefined;
    if (!s) this.on = undefined;
    else {
      if (this.on?.id !== s.id) this.on = { id: s.id, t: 0 };
      this.on.t += dt;
      if (this.on.t >= HOLD && !t.stood.includes(s.id)) {
        t.stood.push(s.id);
        this.credit({ kind: 'station', what: s.id });
      }
    }
    // What the field book's watch has seen.
    const book = m.watchers.find((w): w is FieldWatch => w instanceof FieldWatch);
    if (book) {
      t.seen = book.run.seen;
      for (; this.species < t.seen.length; this.species++) this.credit({ kind: 'species', what: t.seen[this.species]! });
    }
    for (; this.lunches < m.stats.food.length; this.lunches++) this.credit({ kind: 'lunch', what: m.stats.food[this.lunches]!.kind });
    t.lunches = this.lunches;
    if (still && g.riding && rideKind(g.riding.id, g.riding.mover?.kind) === 'tank') t.tank += dt;
    // (firstweek) What carries her, while it is under way.
    const boat = still ? g.riding?.mover : undefined;
    const ride = boat && Math.hypot(boat.vel.e, boat.vel.n) >= UNDER_WAY ? RIDES.find((r) => r.group === boat.group) : undefined;
    if (ride) t.rides[ride.id] = (t.rides[ride.id] ?? 0) + dt;
    t.missed = m.garrison.stats.near + m.garrison.stats.wide;
    this.towers(dt, s?.id);
    this.low();
    this.overhead(dt, still);
  }

  /** Off the cupola the clock starts; on the clock tower at Kingswear it stops. Late, the cupola is still there. */
  private towers(dt: number, at: string | undefined): void {
    const t = this.tally;
    if (t.towers) return;
    if (at === TOWERS.from) {
      this.armed = true;
      this.clock = undefined;
      return;
    }
    if (this.armed && this.m.gull.isAirborne()) {
      this.armed = false;
      this.clock = this.allowed();
    }
    if (this.clock === undefined) return;
    this.clock -= dt;
    if (at === TOWERS.to) t.towers = this.clock >= 0;
    if (t.towers || this.clock < 0) this.clock = undefined;
  }

  /** What the clock allows (s): the distance at a gull's cruise with the day's wind along it, and time to land. */
  allowed(): number {
    const a = STATIONS.find((x) => x.id === TOWERS.from)!;
    const b = STATIONS.find((x) => x.id === TOWERS.to)!;
    const d = Math.hypot(b.e - a.e, b.n - a.n);
    const w = this.m.world.windSpec;
    // (A wind from the west blows to the east.)
    const from = w ? (w.fromDeg * Math.PI) / 180 : 0;
    const v = w ? { e: -Math.sin(from) * w.speed, n: -Math.cos(from) * w.speed } : { e: 0, n: 0 };
    const along = (v.e * (b.e - a.e) + v.n * (b.n - a.n)) / d;
    // (Across the way as well: a gull that holds its line in a breeze on the beam heads into it, and makes less good.)
    const across = Math.min(TOWERS.cruise, Math.abs(v.e * (b.n - a.n) - v.n * (b.e - a.e)) / d);
    return d / Math.max(TOWERS.least, Math.sqrt(TOWERS.cruise ** 2 - across ** 2) + Math.min(0, along)) + TOWERS.spare;
  }

  private low(): void {
    const t = this.tally;
    if (t.low) return;
    const g = this.m.gull;
    const up = g.pos.h - this.m.world.waterLevel;
    const fair = g.mode === Mode.Air && up < LOW_M;
    if (!fair) {
      this.running = false;
      t.lowRun = 0;
      return;
    }
    if (g.pos.n >= LOW_FROM_N && this.m.world.isWater(g.pos.e, g.pos.n)) this.running = true;
    if (!this.running) return;
    t.lowRun = Math.max(t.lowRun, LOW_FROM_N - g.pos.n);
    if (g.pos.n <= LOW_TO_N) t.low = true;
  }

  /** What goes over, watched from a perch. */
  private overhead(dt: number, still: boolean): void {
    const m = this.m;
    const g = m.gull;
    const near = (p: V3 | { e: number; n: number; h: number }, r: number) => Math.hypot(p.e - g.pos.e, p.n - g.pos.n) < r && m.world.lineOfSight(g.eye(), v3(p.e, p.n, p.h));
    const f = m.jets.driver?.flight;
    if (f && f.n !== this.jetFlight) {
      const by = f.aircraft.find((a) => a.passedGull);
      if (by) {
        this.jetFlight = f.n;
        if (still && near(by.mover.pose, WATCH.jets)) this.tally.jets++;
      }
    }
    const h = m.helis.driver;
    if (!h?.flight || h.flight.phase !== 'hover') return;
    if (this.heli.n !== h.flight.n) this.heli = { n: h.flight.n, t: 0 };
    if (this.heli.t >= WATCH.stay || !still || !near(h.mover.pose, WATCH.helis)) return;
    this.heli.t += dt;
    if (this.heli.t >= WATCH.stay) this.tally.helis++;
  }

  // ------------------------------------------------------------------ where the marker goes (free flight)

  /** Where an order wants the gull next, if it has a place now. `spot` says where a station's spot is. */
  aim(o: Order, spot: (id: string) => Point | undefined): V3 | undefined {
    const g = this.m.gull.pos;
    const w = this.m.world;
    const to = (id: string) => {
      const p = this.spots.get(id) ?? spot(id);
      if (p) this.spots.set(id, p);
      return p && v3(p.e, p.n, p.h);
    };
    const nearestOf = (ps: (V3 | undefined)[]) => ps.reduce<V3 | undefined>((b, p) => (p && (!b || Math.hypot(p.e - g.e, p.n - g.n) < Math.hypot(b.e - g.e, b.n - g.n)) ? p : b), undefined);
    switch (o.kind.id) {
      case 'round':
        return nearestOf(roundOf(o.param).filter((s) => !this.tally.stood.includes(s)).map(to));
      case 'sighting': {
        const left = creaturesOf(o.param).filter((x) => !this.tally.seen.includes(x));
        const h = nearestOf(HAUNTS.filter((x) => left.includes(x.species)).map((x) => v3(x.e, x.n, 0)));
        if (!h) return undefined;
        const up = HAUNTS.find((x) => left.includes(x.species) && x.e === h.e && x.n === h.n)!;
        h.h = up.odn ? up.up! : Math.max(w.cellTop(h.e, h.n), w.waterLevel) + (up.up ?? 2);
        return h;
      }
      case 'ride': {
        // One that is under way, or else one that lies at her slip: the nearest. Aboard, the one she stands on.
        const group = RIDES.find((r) => r.id === o.param)?.group;
        const on = this.m.gull.riding?.mover;
        const all = on?.group === group && on ? [on] : w.movers.all.filter((x) => x.active && x.group === group && x.kind === 'ferry');
        const going = all.filter((x) => Math.hypot(x.vel.e, x.vel.n) >= UNDER_WAY);
        return nearestOf((going.length ? going : all).map((x) => v3(x.pose.e, x.pose.n, x.pose.h + 3)));
      }
      case 'low':
        return this.running ? v3(LOW_END.e, LOW_END.n, w.waterLevel + 5) : v3(LOW_GATE.e, LOW_GATE.n, w.waterLevel + 5);
      case 'towers':
        return to(this.clock === undefined ? TOWERS.from : TOWERS.to);
      case 'tank':
      case 'chalk': {
        const tank = this.m.garrison.driver?.tank;
        return tank?.active ? v3(tank.pose.e, tank.pose.n, tank.pose.h + 2.6) : undefined;
      }
      case 'jets':
        return to('station');
      case 'helis': {
        const h = this.m.helis.driver;
        if (!h?.flight) return to('station');
        const p = HELI_STATIONS[h.flight.station];
        return STATIONS.filter((s) => !s.afloat && !s.indoor && !s.skill)
          .map((s) => to(s.id))
          .reduce((b, q) => (q && (!b || Math.hypot(q.e - p.e, q.n - p.n) < Math.hypot(b.e - p.e, b.n - p.n)) ? q : b));
      }
      default:
        return undefined;
    }
  }
}
