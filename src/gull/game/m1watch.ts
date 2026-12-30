/**
 * Mission 1's stealth script: everyone on Bayard's Cove who is not Private Borovsky, and the clock.
 *
 * - The courier is a person. He is at lunch by the field kitchen up the lane, where a gull can see him, and he is
 *   back at his table at half past one: COURIER_BACK seconds after his clock starts, which is when the flying lessons
 *   end (the gull on the station roof), not when the operation does. If the dispatch is on the table when he gets
 *   there, it goes into his satchel and the operation is Compromised. If the alert ladder reaches the top first, he is
 *   sent for and comes at a run.
 * - Mrs Pascoe, the baker, minds the pasty on her sill: at her door for a while, at her oven for a while. A gull at
 *   the pasty in her sight is shouted at, and the shout brings the sentry. That is why the pasty is riskier than the
 *   chips.
 * - Corporal Dunayev drinks his tea by the kitchen, off duty, until the alert ladder reaches "searching". Then he is
 *   the second watcher, at the foot of the lane, with a rhythm of his own.
 * - Each rung of the ladder changes the level: suspicious, the sentry looks higher and checks the sky; searching,
 *   the corporal is posted; alarmed, the sentry weighs the dispatch down with a mug (the first pull only knocks it
 *   off, with a clatter); at the top, the courier is called back.
 * - The cove's gulls: loafers on the Custom House roof, circlers over the water, beggars at the clerk's bench, a
 *   squabble near the nest, two working the wake of a boat in the river.
 *
 * It lives beside m1.ts so that the mission file keeps to its places, its lesson and its text. DOM-free.
 */
import { AlertLevel, type AlertLevelId } from './alert';
import { WakeTrack } from './ambient';
import { Guard, GuardState, type RoutineStep } from './guard';
import { ItemState, type Item } from './items';
import type { M1 } from './m1';
import type { Mission, Npc, Prop, StealthDirector } from './mission';
import { M1_STORY, bark, guardLines, pool, remark, secondBark, secondOf } from './story';
import { v3, type V3 } from './world';

const PI = Math.PI;
const EAST = PI / 2;
const WEST = -PI / 2;
/** (shakedown) Mrs Pascoe's calm lines that fit a quiet door with the pasty on the sill, in turn (story/m1.ts). */
const DOOR_LINES = [0, 1, 5, 3];

/** When the courier is back at his table: 13.30 by St Saviour's clock, ten minutes after his clock starts (startClock). */
export const COURIER_BACK = 600;
/** How long before that Mother gives her warning (s). */
export const COURIER_WARNING = 120;
/** (sitting) How far the courier's cry over his carbon carries (m): to the river wall and the bakery corner. */
export const CARBON_CRY_M = 45;
/** (sitting) How long two soldiers take over a statement (s), and how fast they come to take it (m/s). */
const STATEMENT_S = 20;
const STATEMENT_TROT = 2.4;
const COURIER_WALK = 1.6;
const COURIER_RUN = 3.3;

export type CourierPhase = 'lunch' | 'returning' | 'at_table' | 'to_carbon' | 'leaving' | 'done';

/** What the mission must hold for this script (Mission 1 does). */
export interface M1Stage extends Mission {
  sentry: Guard;
  dispatch: Item;
  pasty: Item;
  /** (sitting) The courier's carbon, in the second sitting. */
  carbon?: Item;
  /** (O-129) The first sitting's chains. */
  trouble?: { uncovered(it: Item): void; recalled(): void };
}

export class M1Watch implements StealthDirector {
  baker!: Guard;
  corporal!: Guard;
  courier!: Npc;
  courierPhase: CourierPhase = 'lunch';
  /** He was sent for (the alert ladder reached the top) rather than coming back on his own clock. */
  courierRecalled = false;
  /** The mug the sentry puts on the dispatch at "alarmed". */
  weight!: Prop;
  wake!: WakeTrack;
  /** The corporal has been posted (the ladder reached "searching"). */
  posted = false;
  /**
   * When the courier's clock started (mission seconds): the end of the flying lessons (Mission1 calls startClock).
   * Undefined until then, and the clock is not on the HUD.
   */
  clockFrom: number | undefined;
  /** The sentry has been told to cover the dispatch (the ladder reached "alarmed"), and has done it. */
  coverOrdered = false;
  covered = false;

  private path: { e: number; n: number }[] = [];
  private leaveTimer = 0;
  private warned = false;
  private readonly ground: number;

  constructor(
    private readonly m: M1Stage,
    private readonly at: typeof M1,
  ) {
    this.ground = m.world.groundAt(at.table.e, at.table.n);
    this.setup();
  }

  private g(p: { e: number; n: number }): number {
    return this.m.world.groundAt(p.e, p.n);
  }

  // ------------------------------------------------------------------ the cast

  private setup(): void {
    const m = this.m;
    const P = this.at;
    const W = m.world;

    // Mrs Pascoe: at her door beside the sill, then in at the oven, and round again.
    const sill = P.sill;
    const door = { e: sill.e + 0.6, n: sill.n + 1.9 };
    const oven = { e: door.e - 3.5, n: door.n };
    const doorH = this.g(door);
    const b = new Guard('baker', 'Mrs Pascoe', m, m.rng);
    b.civilian = true;
    b.style = 'civilian';
    b.label = 'the baker';
    b.viewRange = 10;
    b.fovDeg = 110;
    b.walkSpeed = 1.4;
    b.runSpeed = 3;
    b.canThrow = false;
    b.groundOverride = () => doorH;
    b.area = { eMin: door.e - 0.6, eMax: door.e + 2.6, nMin: sill.n - 2.2, nMax: door.n + 2 };
    b.routine = [
      { ...door, yaw: 2.4, wait: 6, anim: 'idle', label: 'at her door', watch: true, say: bark('m1', 'pascoe', 'door') },
      { ...oven, yaw: WEST, wait: 7, anim: 'idle', label: 'at the oven', tell: { before: 1.5, say: bark('m1', 'pascoe', 'tellOven') } },
    ];
    b.routineText = b.routineLabels().join(' · ');
    // Only her own kinds of line, as before: a baker has no whistle.
    b.lines = guardLines(pool('m1', 'pascoe'));
    this.baker = m.addGuard(b);
    b.guardedItem = m.pasty;
    m.pasty.watched = true;

    // Corporal Dunayev: off duty by the field kitchen until he is wanted.
    const k = P.kitchen;
    const rest = { e: k.e + 2.6, n: k.n + 1.8 };
    const c = new Guard('corporal', 'Cpl. Dunayev', m, m.rng);
    c.label = 'the corporal';
    c.viewRange = 18;
    c.fovDeg = 100;
    c.offDuty = true;
    c.area = P.sentryArea;
    c.routine = [{ ...rest, yaw: Math.atan2(k.e - rest.e, k.n - rest.n), wait: 8, anim: 'sip', label: 'off duty, with tea' }];
    this.teaRoutine = c.routine;
    c.routineText = c.routineLabels().join(' · ');
    c.lines = { ...c.lines, ...guardLines(pool('m1', 'dunayev')) };
    this.corporal = m.addGuard(c);
    // (sitting) The second sitting: on duty at the foot of the lane from the start, and the mug on the dispatch, which
    // is put back whenever it has been knocked off and nobody has taken what was under it.
    if (m.sitting === 2) {
      c.offDuty = false;
      c.guardedItem = m.dispatch;
      c.routine = this.watchRoutine();
      c.routineText = c.routineLabels().join(' · ');
      this.posted = true;
      this.coverOrdered = true;
      this.covered = true;
    }

    // The courier, at his lunch beside the kitchen.
    const seat = { e: k.e + 0.4, n: k.n + 2.4 };
    this.courier = { id: 'courier', style: 'soldier', pos: v3(seat.e, seat.n, this.g(seat)), yaw: Math.atan2(k.e - seat.e, k.n - seat.n), anim: 'sit', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    m.npcs.push(this.courier);
    // His clock, and the HUD's, start when the lessons end (startClock).

    // The mug that will sit on the dispatch, if it comes to that.
    const d = m.dispatch.home.pos;
    this.weight = m.addProp({ id: 'paperweight', kind: 'mug', pos: v3(d.e, d.n, d.h + 0.01), yaw: 0.6, visible: false, data: { spilled: false } });

    // The cove's other gulls.
    const f = m.flock;
    const top = (e: number, n: number) => v3(e, n, W.cellTop(e, n));
    const gutter = P.customGutter;
    const chimney = P.customChimney;
    // Two on the Custom House roof, who stay put: the company that makes a gull on that roof nobody at all.
    f.addLoafer(top(gutter.e - 2.4, gutter.n + 1.6), EAST, true);
    f.addLoafer(top(chimney.e - 0.5, chimney.n + 3.2), 2.2, true);
    const fort = W.highestNear(P.fortParapet.e + 0.25, P.fortParapet.n - 2.6, 0.6);
    f.addLoafer(fort, 0.4);
    const wl = W.waterLevel;
    f.addCircler(v3(-296, 58, wl + 24), 13, true);
    f.addCircler(v3(-292, 44, wl + 31), 17, false);
    f.addCircler(v3(P.dorothy.e, P.dorothy.n, wl + 26), 15, true);
    const bench = P.bench;
    const walk = (e: number, n: number) => W.groundAt(e, n);
    // On the pavement behind the clerk, clear of the bench itself. (In front of him the ground falls to the river.)
    const beg = v3(bench.e - 2.6, bench.n, this.g(bench));
    f.addBeggar(beg, 2, walk);
    f.addBeggar(beg, 2, walk);
    // Along the middle of the nest's own flat roof, well in from its edges.
    f.addSquabble(top(P.nest.e + 15, P.nest.n + 1), EAST, (e, n) => W.cellTop(e, n));
    // A crabber working up and down the river off the Embankment, and the two gulls that work her wake.
    this.wake = new WakeTrack(v3(-255, 110, wl), v3(-250, 335, wl), 2.2, 0.35);
    f.addFollower(() => this.wake);
    f.addFollower(() => this.wake);
  }

  /** The corporal's beat once he is posted at the foot of the lane: the table, the river, the roofs, the pump. */
  private watchRoutine(): RoutineStep[] {
    const L = this.at.laneFoot;
    const T = this.at.table;
    const toTable = Math.atan2(T.e - L.e, T.n - L.n);
    return [
      { ...L, yaw: toTable, wait: 6, anim: 'idle', label: 'watches the table', watch: true },
      { ...L, yaw: EAST, wait: 5, anim: 'idle', label: 'the river', tell: { before: 1.3, say: bark('m1', 'dunayev', 'tellRiver') } },
      { ...L, yaw: toTable, wait: 3, anim: 'look_up', label: 'the roofs', watch: true },
      { e: L.e - 2, n: L.n + 2, yaw: 0, wait: 4, anim: 'idle', label: 'the pump', tell: { before: 1.3, say: bark('m1', 'dunayev', 'tellPump') } },
    ];
  }

  // ------------------------------------------------------------------ the alert ladder changes the level

  onAlertLevel(level: AlertLevelId, prev: AlertLevelId): void {
    const m = this.m;
    if (level <= prev) return;
    // (secondlook) Not on top of "has noticed it's gone", which raised it, to a gull on its way home: said at the next rise.
    if (level >= AlertLevel.Suspicious && !m.quietSky()) m.sayLineOnce('alert_1', 'm1.alert_suspicious');
    if (level >= AlertLevel.Searching) this.post(level);
    // Mother says so with her warning (the base mission's `m1.alarmed`).
    if (level >= AlertLevel.Alarmed && !this.coverOrdered) this.coverOrdered = true;
  }

  /** The corporal is posted at the foot of the lane, for good. */
  post(level = this.m.alert.level as number): void {
    if (this.posted) return;
    this.posted = true;
    const c = this.corporal;
    c.offDuty = false;
    c.guardedItem = this.m.dispatch;
    c.vigilance = level;
    c.say(bark('m1', 'dunayev', 'posted'), 2.5);
    c.setRoutine(this.watchRoutine());
    this.m.sayLine('m1.corporal');
  }

  /** (O-129) He is up already, over Mrs Pascoe's pasty: he watches the table for a while (m1trouble.ts). */
  lend(): void {
    const c = this.corporal;
    if (this.posted || !c.offDuty) return;
    c.offDuty = false;
    c.guardedItem = this.m.dispatch;
    c.setRoutine(this.watchRoutine());
  }

  /** (O-129) And back to his tea, unless he has been posted meanwhile. */
  unlend(): void {
    const c = this.corporal;
    if (this.posted || c.offDuty) return;
    c.offDuty = true;
    c.guardedItem = undefined;
    c.setRoutine(this.teaRoutine);
  }
  private teaRoutine: RoutineStep[] = [];

  /** (O-129) What a second portion has added to the courier's lunch (s). */
  late = 0;

  /** (O-129) The gulls have had his plate: lunch is served again, and he is back at his table that much later. */
  serveAgain(seconds: number): void {
    if (this.courierPhase !== 'lunch') return;
    this.late += seconds;
    const d = this.m.deadline;
    if (d && this.clockFrom !== undefined) {
      d.at = this.backAt;
      d.clock = `13.${String(30 + Math.floor(this.late / 60)).padStart(2, '0')}`;
      if (this.backAt - this.m.elapsed > COURIER_WARNING) this.warned = false;
    }
  }

  onAlertTop(): void {
    if (this.courierPhase !== 'lunch') return;
    this.courierRecalled = true;
    this.m.trouble?.recalled();
    this.m.sayLine('m1.courier_recalled');
    this.startReturn(COURIER_RUN);
  }

  onItemUncovered(it: Item): void {
    if (it !== this.m.dispatch) {
      this.m.trouble?.uncovered(it);
      return;
    }
    this.covered = false;
    const d = it.pos;
    this.weight.pos = v3(d.e + 0.35, d.n - 0.2, d.h);
    this.weight.data = { spilled: true };
  }

  // ------------------------------------------------------------------ each step

  /**
   * (shakedown) What she says at her door, visit by visit. It was "Cooling nicely." every eighteen seconds for as long as
   * the player watched the cove, and over an empty sill after the pasty had gone.
   */
  private doorVisits = 0;
  private atOven = false;
  private bakerTalks(): void {
    const b = this.baker;
    const oven = b.routine[b.routineStep]?.label === 'at the oven';
    if (oven === this.atOven) return;
    this.atOven = oven;
    if (!oven) return;
    this.doorVisits++;
    const p = pool('m1', 'pascoe');
    const lines = b.guardedItem?.state === ItemState.Placed ? DOOR_LINES.map((i) => p.calm[i]!) : p.afterwards.slice(2, 5);
    b.routine[0]!.say = lines[this.doorVisits % lines.length]!;
  }

  tick(dt: number): void {
    this.bakerTalks();
    const m = this.m;
    this.wake.update(dt, m.world.waterLevel);
    this.tickCover();
    this.tickCourier(dt);
    this.courier.phase += dt * (this.courier.moving ? 5.8 : 1);
    if (this.courier.anim === 'outrage' && !this.courier.speech) this.courier.anim = 'idle';
  }

  /** Once ordered to, the sentry covers the dispatch the next time he is calm and it is on the table. */
  private tickCover(): void {
    const m = this.m;
    const s = m.sentry;
    const d = m.dispatch;
    this.weight.visible = d.covered || (this.weight.data?.['spilled'] === true && this.coverOrdered);
    if (d.covered) this.weight.pos = v3(d.pos.e, d.pos.n, d.pos.h + 0.01);
    if (!this.coverOrdered || this.covered || d.covered || d.state !== ItemState.Placed) return;
    if (s.state !== GuardState.Routine && s.state !== GuardState.Return) return;
    this.covered = true;
    const T = d.home.pos;
    s.distractions['cover'] = [
      {
        e: T.e + 0.95,
        n: T.n - 0.15,
        speed: 1.3,
        yaw: WEST,
        anim: 'idle',
        wait: 1.6,
        say: bark('m1', 'borovsky', 'cover'),
        then: () => {
          if (d.state === ItemState.Placed) {
            d.covered = true;
            this.weight.data = { spilled: false };
          } else this.covered = false;
        },
      },
    ];
    s.startDistraction('cover');
  }

  /** Start the courier's clock: ten minutes from now. Once only. */
  startClock(): void {
    if (this.clockFrom !== undefined) return;
    const m = this.m;
    this.clockFrom = m.elapsed;
    m.deadline = { label: 'Courier back from lunch', clock: '13.30', at: this.backAt };
  }

  /** When (mission seconds) the courier is due back on his own clock; Infinity before it has started. */
  get backAt(): number {
    return this.clockFrom === undefined ? Infinity : this.clockFrom + COURIER_BACK + this.late;
  }

  /** When (mission seconds) he asks for his bill, two minutes before; Infinity before his clock has started. */
  get billAt(): number {
    return this.backAt - COURIER_WARNING;
  }

  /** Seconds until the courier is at his table (0 once he is). */
  get courierEta(): number {
    const m = this.m;
    if (this.courierPhase === 'lunch') return this.clockFrom === undefined ? COURIER_BACK : Math.max(this.backAt - m.elapsed, 0);
    if (this.courierPhase !== 'returning') return 0;
    let d = 0;
    let from: { e: number; n: number } = this.courier.pos;
    for (const p of this.path) {
      d += Math.hypot(p.e - from.e, p.n - from.n);
      from = p;
    }
    return d / (this.courierRecalled ? COURIER_RUN : COURIER_WALK);
  }

  /** Where he stands at the table: its north side, facing it. */
  private tableStand(): { e: number; n: number } {
    const T = this.m.dispatch.home.pos;
    return { e: T.e + 0.1, n: T.n + 1.05 };
  }

  private walkTime(): number {
    const c = this.courier.pos;
    const L = this.at.laneFoot;
    const T = this.tableStand();
    return (Math.hypot(L.e - c.e, L.n - c.n) + Math.hypot(T.e - L.e, T.n - L.n)) / COURIER_WALK;
  }

  private startReturn(speed: number): void {
    const m = this.m;
    // Sent for during the lessons (it can be done): his clock starts now, and is cut short below.
    this.startClock();
    this.courierPhase = 'returning';
    this.path = [this.at.laneFoot, this.tableStand()];
    this.courier.anim = 'idle';
    this.courier.speech = { text: bark('m1', 'utkin', speed > COURIER_WALK ? 'recalled' : 'back'), t: 3 };
    if (m.deadline) m.deadline.at = Math.min(m.deadline.at, m.elapsed + this.courierEta);
  }

  private tickCourier(dt: number): void {
    const m = this.m;
    const c = this.courier;
    const d = m.dispatch;
    c.moving = false;
    switch (this.courierPhase) {
      case 'lunch': {
        if (this.clockFrom === undefined) break;
        const left = this.backAt - m.elapsed;
        if (!this.warned && left <= COURIER_WARNING) {
          this.warned = true;
          c.speech = { text: bark('m1', 'utkin', 'bill'), t: 3.5 };
          // Only worth saying while there is still a dispatch to lose.
          if (d.state === ItemState.Placed || m.carbon?.state === ItemState.Placed) m.sayLine('m1.courier_bill');
        }
        if (left <= this.walkTime()) {
          if (d.state === ItemState.Placed) m.sayLine('m1.courier_walking');
          this.startReturn(COURIER_WALK);
        }
        break;
      }
      case 'returning': {
        const to = this.path[0];
        if (!to) {
          this.courierPhase = 'at_table';
          break;
        }
        const speed = this.courierRecalled ? COURIER_RUN : COURIER_WALK;
        const de = to.e - c.pos.e;
        const dn = to.n - c.pos.n;
        const dist = Math.hypot(de, dn);
        if (dist < 0.15) this.path.shift();
        else {
          const s = Math.min(dist, speed * dt);
          c.pos.e += (de / dist) * s;
          c.pos.n += (dn / dist) * s;
          c.pos.h = this.g(c.pos);
          c.yaw = Math.atan2(de, dn);
          c.moving = true;
        }
        break;
      }
      case 'at_table': {
        const T = d.home.pos;
        c.yaw = Math.atan2(T.e - c.pos.e, T.n - c.pos.n);
        if (d.state === ItemState.Placed) {
          // There it is. Into the satchel, and away to the ferry.
          d.take();
          this.courierPhase = 'leaving';
          this.leaveTimer = 0;
          this.path = [this.at.laneFoot, { e: this.at.pump.e + 1.5, n: this.at.pump.n + 14 }];
          c.speech = { text: bark('m1', 'utkin', 'collected'), t: 3.5 };
          m.sayLine('m1.compromised');
          m.compromise(4.5);
        } else if (m.carbon?.state === ItemState.Placed) {
          // (sitting) Nothing on the table: he has a carbon, and goes back up the lane for it.
          this.courierPhase = 'to_carbon';
          const b = m.carbon.home.pos;
          this.path = [this.at.laneFoot, { e: b.e + 0.9, n: b.n - 0.2 }];
          c.speech = { text: secondBark('m1', 'utkin', 'again'), t: 4 };
          m.sayLine('m1.second.courier_back');
          if (!m.stats.theftDiscovered) m.onTheftDiscovered(m.sentry);
        } else if (d.state !== ItemState.CarriedByGuard && !m.stats.theftDiscovered) {
          // Gone, and nobody has told him. He tells everybody.
          c.speech = { text: bark('m1', 'utkin', 'missing'), t: 4 };
          c.anim = 'outrage';
          m.emitNoise(v3(c.pos.e, c.pos.n, c.pos.h + 1.6), 30, 'shout');
          m.onTheftDiscovered(m.sentry);
          m.sentry.alarmTimer = Math.max(m.sentry.alarmTimer, 35);
        }
        break;
      }
      // (sitting) Back up the lane for his carbon: there, it goes in his satchel, and one copy is all he needs.
      case 'to_carbon': {
        const to = this.path[0];
        if (to) {
          this.walk(to, this.courierRecalled ? COURIER_RUN : COURIER_WALK, dt);
          break;
        }
        if (m.carbon?.state === ItemState.Placed) {
          m.carbon.take();
          c.speech = { text: bark('m1', 'utkin', 'collected'), t: 3.5 };
          m.sayLine('m1.compromised');
          m.compromise(4.5);
        }
        this.courierPhase = 'done';
        break;
      }
      case 'done':
        break;
      case 'leaving': {
        this.leaveTimer += dt;
        d.pos = v3(c.pos.e + Math.sin(c.yaw) * 0.2, c.pos.n + Math.cos(c.yaw) * 0.2, c.pos.h + 1.0);
        const to = this.path[0];
        if (!to || this.leaveTimer < 1.2) break;
        const de = to.e - c.pos.e;
        const dn = to.n - c.pos.n;
        const dist = Math.hypot(de, dn);
        if (dist < 0.15) this.path.shift();
        else {
          const s = Math.min(dist, COURIER_WALK * dt);
          c.pos.e += (de / dist) * s;
          c.pos.n += (dn / dist) * s;
          c.pos.h = this.g(c.pos);
          c.yaw = Math.atan2(de, dn);
          c.moving = true;
        }
        break;
      }
    }
  }

  /** (sitting) One step along his path at `speed`. */
  private walk(to: { e: number; n: number }, speed: number, dt: number): void {
    const c = this.courier;
    const de = to.e - c.pos.e;
    const dn = to.n - c.pos.n;
    const dist = Math.hypot(de, dn);
    if (dist < 0.15) {
      this.path.shift();
      return;
    }
    const s = Math.min(dist, speed * dt);
    c.pos.e += (de / dist) * s;
    c.pos.n += (dn / dist) * s;
    c.pos.h = this.g(c.pos);
    c.yaw = Math.atan2(de, dn);
    c.moving = true;
  }

  /** (sitting) When they were last fetched (mission seconds). */
  cryAt = -Infinity;

  /** (sitting) Who has already had both soldiers to his door about a theft: each has them once. */
  private readonly fetched = new Set<'baker' | 'courier'>();

  /** (the lead, C-19) This one has had the soldiers to the door already: a second shout fetches nobody. */
  hasFetched(who: 'baker' | 'courier'): boolean {
    return this.fetched.has(who);
  }

  /**
   * (sitting) Somebody has been robbed, and says so. Recommendation three has every soldier on the cove go and take
   * the particulars, both at once, since neither may sign alone: there at a trot, his eyes on whoever is shouting, and
   * then with his back to everything else for STATEMENT_S. Once each for Mrs Pascoe and the courier; after that a shout is only a shout.
   */
  fetch(who: 'baker' | 'courier'): void {
    if (this.m.sitting !== 2 || this.fetched.has(who)) return;
    this.fetched.add(who);
    const at = who === 'baker' ? this.baker.pos : this.courier.pos;
    const men = [
      { g: this.m.sentry, key: 'borovsky', de: 1.5, dn: -0.9 },
      { g: this.corporal, key: 'dunayev', de: 1.7, dn: 0.7 },
    ] as const;
    for (const { g, key, de, dn } of men) {
      if (g.offDuty || g.state === GuardState.Alert || g.isBusy()) continue;
      const to = { e: at.e + de, n: at.n + dn };
      g.distractions[`statement:${who}`] = [
        { anim: 'look_up', wait: 0.7, ...(key === 'borovsky' ? { say: bark('m1', key, 'noise') } : {}) },
        // Up the lane by its foot, not through the Custom House.
        ...(who === 'courier' && g.pos.n < this.at.laneFoot.n ? [{ ...this.at.laneFoot, speed: STATEMENT_TROT, busy: true, rapt: true }] : []),
        { ...to, speed: STATEMENT_TROT, yaw: Math.atan2(-de, -dn), anim: 'idle', wait: STATEMENT_S, busy: true, rapt: true, say: secondBark('m1', key, who) },
      ];
      g.startDistraction(`statement:${who}`);
    }
    this.cryAt = this.m.elapsed;
  }

  /** (sitting) His carbon has gone from beside him: he says so, and every soldier on the cove comes to see. */
  carbonCry(): void {
    const c = this.courier;
    c.speech = { text: secondBark('m1', 'utkin', 'carbon'), t: 4 };
    this.m.sfx('huh', c.pos, 2, 0.9);
    this.m.emitNoise(v3(c.pos.e, c.pos.n, c.pos.h + 1.6), CARBON_CRY_M, 'shout');
    this.fetch('courier');
  }

  // ------------------------------------------------------------------ the review, when it went wrong

  compromisedDebrief(): string {
    const d = this.m.sitting === 2 ? secondOf('m1')!.debrief : M1_STORY.debrief;
    return this.courierRecalled ? d.alt![0]!.text : d.compromised;
  }

  compromisedRemarks(): string[] {
    const r: string[] = [];
    r.push(remark('m1', this.courierRecalled ? 'Compromised because the alarm topped out.' : 'Compromised by the clock.'));
    r.push(remark('m1', 'Compromised, either way.'));
    return r;
  }

  /** Where a held thing sits in the courier's hand (the view may ask). */
  satchel(): V3 {
    const c = this.courier;
    return v3(c.pos.e, c.pos.n, c.pos.h + 1.0);
  }
}
