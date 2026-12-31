/**
 * File 5's people and its clock: the ferry's crossing, the exchange party aboard, Kapitänleutnant Krull and Comrade Coco,
 * Borovsky at the Kingswear gate, the Padre's service, and the 07.05 from Britannia Halt.
 *
 * - The clock is the ferry (m5ferry.ts): she leaves the Dartmouth slip at 06.40, takes six minutes, lies at Kingswear
 *   a minute and goes back with the skipper. The fiction's clock runs at 2.4 times the operation's, so that the train
 *   is at 07.05 by the HUD (about eleven minutes in).
 * - Aboard: Lt Voronova by the circle with her protocol, Cpl. Dunayev with the skipper, Pte Osipov on the deck, Pte
 *   Kulik on the tower's ladder with his net, Krull with the dog; the Padre (a gull) on the tower. Each has a labelled
 *   round; they are carried with her (Guard.carry).
 * - Krull ashore: off the ramp, papers at the gate (head down in his pockets: Borovsky holds the dog), then the halt,
 *   where he waits for the train. If the film is still on the collar when it leaves, the file is lost.
 * - The Padre's service, mid-river: a congregation of gulls comes to the tower; the dog barks at them; Krull picks him
 *   up, which puts the collar at his shoulder, under his nose.
 * - Each rung of the alert ladder: the party looks harder (the base ladder). Alarmed: a warning. Lockdown: Krull takes
 *   the dog in his arms for good and the protocol is off: Compromised.
 *
 * DOM-free.
 */
import { AlertLevel, type AlertLevelId } from './alert';
import { Dog } from './m5dog';
import { AHEAD, ASTERN, BERTH_D, BERTH_K, CIRCLE, HALF_BEAM, HALF_LEN, KULIK, LEFT, PADDLE_PORT, RAMP_END, RAMP_HALF, RIGHT, ROUTE, TOWER, T_ARRIVE, T_DEPART, T_MID0, T_MID_OUT, T_RETURN, ferryLocal, onCarDeck, onFerry, sAt } from './m5ferry';
import { Guard, GuardState, type RoutineStep } from './guard';
import { ItemState } from './items';
import type { Mission5 } from './m5';
import type { Npc, Prop, StealthDirector } from './mission';
import { AllyGull, AllyState } from './parade';
import { M5_STORY, guardLines, pool, remark, secondOf } from './story';
import { dist, dist2d, v3, type V3 } from './world';

/** The fiction's clock: 06.40 at her departure, 2.4 minutes for each minute of the operation. */
export const CLOCK_RATE = 2.4;
export const T_TRAIN = T_DEPART + (25 * 60) / CLOCK_RATE;
/** The train comes in a minute (of the fiction) before it goes. */
export const T_TRAIN_IN = T_TRAIN - 60 / CLOCK_RATE;
/** The Padre's service, from mid-river: the congregation arrives, the dog barks and is picked up, Amen (s). */
export const SERVICE = { gather: 18, bark: 27, lift: 18, amen: 72 } as const;
/**
 * (ninth, Z-10) Kulik's net, on the way out: the player waited 139 s under one prompt from the slip to mid-river. Now
 * there is something to watch and one thing to do that the exchange then uses. He folds the net on his ladder and has it
 * done `ready` s before mid-river; a long call within `hears` metres then makes him lose count, and he begins again: at
 * the circle his net comes `slow` s later. Not called, it comes when it always did.
 */
export const NET_FOLD = { ready: 66, hears: 22, slow: 2 } as const;
/** (sitting5, D218) Kulik in the second sitting: on the port paddle box, at its inboard edge over the chalk circle. */
export const KULIK_OVER = { x: 0.6, c: PADDLE_PORT.c1 - 0.45, up: PADDLE_PORT.top, label: 'on the port paddle box, the net over the circle' } as const;
/** How long Krull is at the gate with his papers (s), and how long the dog is let off for his coat (s). */
export const GATE_TIME = 22;
export const COAT_TIME = 15;

/** Britannia Halt: the platform beside the line by the level crossing, where Krull waits; the line through it (from features.json). */
export const HALT = { e: 30.9, n: 1314.4, wait: { e: 30.4, n: 1314.0 } };
/** The line's heading by the halt (rad, compass). */
export const HALT_YAW = Math.atan2(20.6 - 39.4, 1332.8 - 1307.2);
export const LINE: readonly (readonly [number, number])[] = [
  [134.0, 1151.1],
  [108.4, 1196.5],
  [92.0, 1223.9],
  [75.6, 1251.3],
  [60.4, 1276.0],
  [39.4, 1307.2],
  [20.6, 1332.8],
  [-36.8, 1426.1],
  [-55.6, 1462.4],
  [-77.2, 1498.1],
];
/** Where along the line (m from its south end) the train stops, with its middle by the platform. */
export const TRAIN_STOP = lineDistTo(33, 1315.9);

/** The fiction's time at mission time `t`, as "06.44". */
export function clockAt(t: number): string {
  const mins = 6 * 60 + 40 + Math.floor(((t - T_DEPART) * CLOCK_RATE) / 60);
  const h = Math.floor(mins / 60);
  return `${String(h).padStart(2, '0')}.${String(mins % 60).padStart(2, '0')}`;
}

/** A point `d` m along the line from its south end, and the line's heading there. */
export function linePoint(d: number): { e: number; n: number; yaw: number } {
  let left = d;
  for (let i = 1; i < LINE.length; i++) {
    const [e0, n0] = LINE[i - 1]!;
    const [e1, n1] = LINE[i]!;
    const l = Math.hypot(e1 - e0, n1 - n0);
    if (left <= l || i === LINE.length - 1) {
      const k = Math.max(0, Math.min(left / l, 1.5));
      return { e: e0 + (e1 - e0) * k, n: n0 + (n1 - n0) * k, yaw: Math.atan2(e1 - e0, n1 - n0) };
    }
    left -= l;
  }
  return { e: LINE[0]![0], n: LINE[0]![1], yaw: 0 };
}

function lineDistTo(e: number, n: number): number {
  let best = 0;
  let bd = Infinity;
  let acc = 0;
  for (let i = 1; i < LINE.length; i++) {
    const [e0, n0] = LINE[i - 1]!;
    const [e1, n1] = LINE[i]!;
    const l = Math.hypot(e1 - e0, n1 - n0);
    const k = Math.max(0, Math.min(1, ((e - e0) * (e1 - e0) + (n - n0) * (n1 - n0)) / (l * l)));
    const d = Math.hypot(e0 + (e1 - e0) * k - e, n0 + (n1 - n0) * k - n);
    if (d < bd) {
      bd = d;
      best = acc + k * l;
    }
    acc += l;
  }
  return best;
}

/** Krull's phases. */
export type KrullPhase = 'aboard' | 'ashore' | 'gate' | 'halt' | 'train';

export class M5Watch implements StealthDirector {
  voronova!: Guard;
  dunayev!: Guard;
  osipov!: Guard;
  kulik!: Guard;
  krull!: Guard;
  borovsky!: Guard;
  /** Everybody who crosses on her and stays aboard (Krull goes ashore). */
  party: Guard[] = [];
  skipper!: Npc;
  marshal!: Npc;
  grushkov!: Npc;
  pascoe!: Npc;
  dog!: Dog;
  padre!: AllyGull;
  wimbush!: AllyGull;
  congregation: AllyGull[] = [];
  train!: Prop;
  /** Where the ferry's middle is along the route, and her deck's height. */
  s = BERTH_D;
  deck = 0;
  krullPhase: KrullPhase = 'aboard';
  krullAboard = true;
  /** The dog is on his lead. */
  onLead = true;
  /** The skipper: in the circle, out of it, home. */
  skipperFree = false;
  /** The service: begun, the congregation come, Amen said, spoilt (somebody was spotted during it). */
  serviceAt = -1;
  serviceDone = false;
  serviceSpoilt = false;
  /** The train: in, gone. */
  trainIn = false;
  trainGone = false;
  /** Borovsky has held the dog at the gate (and when); he has thrown the gull a crust. */
  gateHold = false;
  crustThrown = false;
  /** Lockdown. */
  lockdown = false;
  /** (ninth, Z-10) A long call has made Kulik lose count of his folds. */
  netSlow = false;
  /** When she leaves Kingswear for home (s): sooner if the exchange was put to the return crossing (V-7). */
  returnAt = T_RETURN;
  /** (V-7) When Krull's papers are done at the gate (s). */
  papersUntil = -1;
  private papersDone = false;
  private gateUntil = -1;
  private liftUntil = -1;
  private congFlight: { from: V3; to: V3; t: number; dur: number }[] = [];
  private congHome: V3[] = [];
  private congOnFerry = false;
  private trainD = TRAIN_STOP - 260;

  constructor(private readonly m: Mission5) {
    this.setup();
  }

  // ------------------------------------------------------------------ the cast

  /** A point on the ferry now (her frame), at a height above her deck. */
  at(x: number, c: number, up = 0): V3 {
    const p = onFerry(this.s, x, c);
    return v3(p.e, p.n, this.deck + up);
  }

  private setup(): void {
    const m = this.m;
    const W = m.world;
    this.deck = W.waterLevel + 1.0;
    const face = (x: number, c: number, tx: number, tc: number) => ROUTE.heading(tx - x, tc - c);
    const step = (x: number, c: number, yaw: number, wait: number, label: string, extra: Partial<RoutineStep> = {}): RoutineStep => {
      const p = onFerry(this.s, x, c);
      return { e: p.e, n: p.n, yaw, wait, label, ...extra };
    };
    const aboard = (id: string, name: string, label: string, steps: RoutineStep[], lines: Record<string, string[]>, o: Partial<Guard> = {}): Guard => {
      const g = new Guard(id, name, m, m.rng);
      g.label = label;
      g.viewRange = 22;
      g.fovDeg = 100;
      g.walkSpeed = 1.3;
      g.canThrow = false;
      g.hearing = 1.6;
      g.groundOverride = () => this.deck;
      Object.assign(g, o);
      g.routine = steps;
      g.routineText = g.routineLabels().join(' · ');
      g.lines = { ...g.lines, ...lines, call: [] };
      const c = onFerry(this.s, 0, 0);
      g.area = { eMin: c.e - 14, eMax: c.e + 14, nMin: c.n - 14, nMax: c.n + 14 };
      return g;
    };
    const cx = CIRCLE.x;
    const cc = CIRCLE.c;
    // Lt Voronova by the circle, her protocol in hand; at the end of each paragraph she looks back at the Marshal's car.
    this.voronova = aboard('voronova', 'Lt Voronova', 'the Adjutant', [
      step(-1.8, -1.2, face(-1.8, -1.2, cx, cc), 15, 'reads her protocol, the circle in front of her', { anim: 'read', say: pool('m5', 'voronova').calm[0] }),
      step(-2.4, -0.6, ASTERN, 7, 'looks back at the Marshal’s car', { anim: 'look_around', tell: { before: 1.5, say: pool('m5', 'voronova').calm[1] } }),
    ], guardLines(pool('m5', 'voronova')));
    // Cpl. Dunayev beside the prisoner, then a look along the starboard side.
    this.dunayev = aboard('corporal', 'Cpl. Dunayev', 'the escort', [
      step(1.4, -2.0, face(1.4, -2.0, cx, cc), 12, 'checks the prisoner and the flask', { anim: 'idle', say: pool('m5', 'dunayev').calm[0] }),
      step(1.8, 2.2, RIGHT, 9, 'looks along the starboard side', { anim: 'look_around', say: pool('m5', 'dunayev').calm[4] }),
    ], guardLines(pool('m5', 'dunayev')), { viewRange: 20 });
    // Pte Osipov aft, where he was put: thirty-seven days to go.
    this.osipov = aboard('osipov', 'Pte. Osipov', 'the deck', [
      step(-11, 3.2, RIGHT, 24, 'stands where he was put, looking downriver', { anim: 'idle', say: pool('m5', 'osipov').calm[0] }),
      step(-13, -2.6, LEFT, 12, 'looks upriver, with his tea', { anim: 'sip' }),
    ], guardLines(pool('m5', 'osipov')), { viewRange: 16 });
    // Pte Kulik on the tower's ladder with his net, watching the circle.
    // (sitting5) The second sitting has him on the port paddle box, right over it.
    const ku = m.sitting === 2 ? KULIK_OVER : { ...KULIK, label: 'on the tower ladder, the net ready' };
    this.kulik = aboard('kulik', 'Pte. Kulik', 'the net', [step(ku.x, ku.c, face(ku.x, ku.c, cx, cc), 600, ku.label, { anim: 'idle' })], guardLines(pool('m5', 'dunayev')), { viewRange: 12, fovDeg: 90 });
    this.kulik.groundOverride = () => this.deck + ku.up;
    // Kapitänleutnant Krull, with Comrade Coco at heel, forward, towards Kingswear and his train.
    this.krull = aboard('krull', 'Kptlt Krull', 'the German liaison', [
      step(12, 1.8, AHEAD, 20, 'reads the 07.05’s timetable', { anim: 'read', say: pool('m5', 'krull').calm[1] }),
      step(10.5, 3.6, RIGHT, 10, 'looks at the river, the dog at heel', { anim: 'idle' }),
    ], guardLines(pool('m5', 'krull')), { viewRange: 14, fovDeg: 110, hearing: 1.2, walkSpeed: 1.4 });
    this.krull.style = 'officer';
    this.krull.groundOverride = (e, n) => (m.watch ? m.standAt(e, n) : undefined) ?? this.deck;
    // His coat: one drop on it and he unclips the dog to clean it, head down.
    this.krull.distractions['uniform'] = [
      { wait: 0.5, anim: 'outrage', say: pool('m5', 'krull').calm[0], then: () => this.unclip() },
      { wait: COAT_TIME, anim: 'scrub', busy: true },
      { wait: 0.4, then: () => this.clip() },
    ];
    for (const g of [this.voronova, this.dunayev, this.osipov, this.kulik, this.krull]) m.addGuard(g);
    this.party = [this.voronova, this.dunayev, this.osipov, this.kulik];

    // Pte Borovsky at the Kingswear gate, with his mug.
    const gp = ROUTE.at(BERTH_K + 32.5, -3.8);
    const b = new Guard('borovsky', 'Pte. Borovsky', m, m.rng);
    b.label = 'the Kingswear gate';
    b.viewRange = 12;
    b.canThrow = false;
    b.routine = [
      { e: gp.e, n: gp.n, yaw: ASTERN, wait: 20, anim: 'sip', label: 'minds the gate, with his tea' },
      { e: gp.e, n: gp.n, yaw: ROUTE.heading(0, 1), wait: 8, anim: 'idle', label: 'looks up the road', say: pool('m5', 'borovsky').calm[1] },
    ];
    b.routineText = b.routineLabels().join(' · ');
    b.lines = { ...b.lines, ...guardLines(pool('m5', 'borovsky')), call: [] };
    b.area = { eMin: gp.e - 4, eMax: gp.e + 4, nMin: gp.n - 4, nMax: gp.n + 4 };
    this.borovsky = m.addGuard(b);

    // The skipper in the circle, with his flask.
    const sk = this.at(cx, cc);
    this.skipper = { id: 'skipper', style: 'civilian', pos: sk, yaw: face(cx, cc, -1.8, -1.2), anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    // The Marshal in his staff car on the Dartmouth slip (it has not started), the Colonel beside it.
    const car = ROUTE.at(BERTH_D - 38, 3);
    const carH = W.groundAt(car.e, car.n);
    const seat = ROUTE.at(BERTH_D - 38.6, 3.35);
    this.marshal = { id: 'general', style: 'officer', pos: v3(seat.e, seat.n, carH + 0.1), yaw: AHEAD, anim: 'sit', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    const gk = ROUTE.at(BERTH_D - 33, -4.5);
    this.grushkov = { id: 'grushkov', style: 'officer', pos: v3(gk.e, gk.n, W.groundAt(gk.e, gk.n)), yaw: AHEAD, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    // Mrs Pascoe at her door in Bayard's Cove, baking since six.
    const door = { e: -312.8 + 0.6, n: 40.2 + 1.9 };
    this.pascoe = { id: 'baker', style: 'civilian', pos: v3(door.e, door.n, W.groundAt(door.e, door.n)), yaw: 2.4, anim: 'idle', headYaw: 0, headPitch: 0, phase: 0, moving: false };
    m.npcs.push(this.skipper, this.marshal, this.grushkov, this.pascoe);

    // Comrade Coco, at heel.
    const k = this.krull.pos;
    this.dog = new Dog(v3(k.e + 0.6, k.n - 0.2, this.deck));
    this.dog.yaw = AHEAD;

    // The Padre on the tower's roof, and a congregation of three waiting on the laid-up steamer.
    const tw = this.at((TOWER.x0 + TOWER.x1) / 2, (TOWER.c0 + TOWER.c1) / 2, TOWER.top + 0.25);
    this.padre = new AllyGull('The Padre', tw, { x: 0, y: 0, z: 0 }, m.rng);
    this.padre.yaw = LEFT;
    m.allies.push(this.padre);
    for (let i = 0; i < 3; i++) {
      const home = m.steamerSpot(i);
      const g = new AllyGull(`Congregation ${i + 1}`, home, { x: 0, y: 0, z: 0 }, m.rng);
      g.yaw = Math.PI * 1.2;
      this.congregation.push(g);
      this.congHome.push({ ...home });
      m.allies.push(g);
    }

    // The 07.05, a two-car green diesel unit, out of sight down the line until it comes in.
    const tp = linePoint(this.trainD);
    this.train = m.addProp({ id: 'dmu', kind: 'dmu', pos: v3(tp.e, tp.n, this.railH(tp)), yaw: tp.yaw, data: { moving: true } });
    m.deadline = { label: 'Mid-river', clock: clockAt(m.midStart), at: m.midStart };
  }

  /** The rails' height at a point of the line. */
  private railH(p: { e: number; n: number }): number {
    return this.m.world.groundAt(p.e, p.n);
  }

  // ------------------------------------------------------------------ each step

  /** The ferry moves (called by the mission before the gull's step): the party, the skipper, the dog and the Padre go with her. */
  moveFerry(t: number): V3 {
    const s1 = sAt(t, this.returnAt);
    const deck1 = this.m.world.waterLevel + 1.0;
    const a = onFerry(this.s, 0, 0);
    const b = onFerry(s1, 0, 0);
    const d = v3(b.e - a.e, b.n - a.n, deck1 - this.deck);
    this.s = s1;
    this.deck = deck1;
    if (!d.e && !d.n && !d.h) return d;
    for (const g of this.party) g.carry(d);
    if (this.krullAboard) this.krull.carry(d);
    if (this.dogAboard()) this.dog.carry(d);
    this.skipper.pos = v3(this.skipper.pos.e + d.e, this.skipper.pos.n + d.n, this.skipper.pos.h + d.h);
    const ride = (g: AllyGull) => {
      g.pos = v3(g.pos.e + d.e, g.pos.n + d.n, g.pos.h + d.h);
      g.roost.e += d.e;
      g.roost.n += d.n;
      g.roost.h += d.h;
    };
    ride(this.padre);
    if (this.congOnFerry) for (const g of this.congregation) if (g.state === AllyState.Roost) ride(g);
    for (const f of this.congFlight) if (this.congOnFerry) f.to = v3(f.to.e + d.e, f.to.n + d.n, f.to.h + d.h);
    return d;
  }

  /** The dog is on the ferry (and so goes with her). */
  dogAboard(): boolean {
    const l = ferryLocal(this.s, this.dog.pos);
    return Math.abs(l.x) <= HALF_LEN + 0.2 && Math.abs(l.c) <= HALF_BEAM + 0.2 && Math.abs(this.dog.pos.h - this.deck) < 0.4;
  }

  /** (ninth, Z-10) Kulik has the net folded, on the way out, and nobody has made him lose count yet. */
  netFolded(): boolean {
    const t = this.m.elapsed;
    return this.m.sitting !== 2 && !this.netSlow && t >= T_MID_OUT - NET_FOLD.ready && t < T_MID_OUT;
  }

  /** (ninth, Z-10) A long call by the tower with the net just folded: he loses count and begins again. Whether he did. */
  heardCall(at: V3): boolean {
    const k = this.kulik;
    if (!this.netFolded() || k.state !== GuardState.Routine || Math.hypot(k.pos.e - at.e, k.pos.n - at.n) > NET_FOLD.hears) return false;
    this.netSlow = true;
    this.m.beatOnce('m5.refold');
    return true;
  }

  /** Folding (head down over it), or holding it folded and looking at the circle: what he does on the ladder. */
  private tickNet(t: number): void {
    const st = this.kulik.routine[0];
    if (this.m.sitting === 2 || !st || t >= T_MID_OUT || this.kulik.state !== GuardState.Routine) return;
    const folding = this.netSlow || t < T_MID_OUT - NET_FOLD.ready;
    const anim = folding ? 'scrub' : 'idle';
    if (st.anim !== anim) {
      st.anim = anim;
      if (this.kulik.atStep) this.kulik.anim = anim;
      if (!folding && this.m.nearFerry(40)) this.m.beatOnce('m5.folded');
    }
  }

  tick(dt: number): void {
    const m = this.m;
    const t = m.elapsed;
    this.tickNet(t);
    this.tickKrull();
    this.tickService(t, dt);
    this.tickTrain(t, dt);
    if (this.gateUntil > 0 && t >= this.gateUntil) {
      this.gateUntil = -1;
      if (this.dog.doing === 'held') this.dog.release();
      this.gateHold = false;
    }
    if (this.liftUntil > 0 && t >= this.liftUntil) {
      this.liftUntil = -2;
      if (this.dog.doing === 'carried' && !this.lockdown) {
        this.dog.release();
        this.dog.pos = v3(this.krull.pos.e + 0.5, this.krull.pos.n, this.deck);
      }
    }
    // The dog in his master's arms: at his chest.
    if (this.dog.doing === 'carried') {
      const k = this.krull;
      this.dog.pos = v3(k.pos.e + Math.sin(k.bodyYaw) * 0.32, k.pos.n + Math.cos(k.bodyYaw) * 0.32, k.pos.h + 1.12);
      this.dog.yaw = k.bodyYaw + Math.PI / 2;
    }
    // The skipper, once free, walks aft to go home on the return crossing.
    if (this.skipperFree && this.s < BERTH_K - 1 + 1e-6) {
      const to = this.at(-8, -2.5);
      const de = to.e - this.skipper.pos.e;
      const dn = to.n - this.skipper.pos.n;
      const d = Math.hypot(de, dn);
      this.skipper.moving = d > 0.2;
      if (d > 0.2) {
        const k = Math.min(1, (1.1 * dt) / d);
        this.skipper.pos = v3(this.skipper.pos.e + de * k, this.skipper.pos.n + dn * k, this.deck);
        this.skipper.yaw = Math.atan2(de, dn);
        this.skipper.phase += dt * 4;
      } else this.skipper.yaw = ASTERN;
    }
    this.updateDeadline(t);
  }

  // ------------------------------------------------------------------ Krull and the dog

  private unclip(): void {
    if (this.dog.doing === 'heel' || this.dog.doing === 'pull' || this.dog.doing === 'food') {
      this.onLead = false;
      this.dog.unclip(COAT_TIME + 0.5);
    }
  }

  private clip(): void {
    this.onLead = true;
    if (this.dog.doing === 'loose') this.dog.release();
  }

  /** Krull's walk ashore, the gate, the halt. */
  private tickKrull(): void {
    const m = this.m;
    const k = this.krull;
    const t = m.elapsed;
    if (this.krullPhase === 'aboard' && t >= T_ARRIVE + 3 && !this.lockdown) {
      this.krullPhase = 'ashore';
      const p = (a: number, c: number) => ROUTE.at(a, c);
      const steps: RoutineStep[] = [
        { ...p(BERTH_K + 17, 0.6), yaw: AHEAD, wait: 0.05, label: 'off the ferry' },
        { ...p(BERTH_K + RAMP_END + 1, 0.2), yaw: AHEAD, wait: 0.05, label: 'up the slip' },
        { ...p(BERTH_K + 31.5, -1.2), yaw: AHEAD, wait: 0.3, label: 'papers at the gate' },
        { e: 16, n: 1321, yaw: 0, wait: 0.05, label: 'to the halt' },
        { e: 26, n: 1320.5, yaw: 0, wait: 0.05, label: 'to the halt' },
        { ...HALT.wait, yaw: ROUTE.heading(0, -1), wait: 9999, anim: 'idle', label: 'waits for the 07.05' },
      ];
      k.setRoutine(steps);
      k.area = { eMin: -20, eMax: 40, nMin: 1285, nMax: 1360 };
    }
    if (this.krullAboard && this.krullPhase !== 'aboard') {
      const l = ferryLocal(this.s, k.pos);
      if (l.x > HALF_LEN + 0.5) this.krullAboard = false;
    }
    // At the gate: head down in his pockets for his papers; Borovsky holds the dog.
    if (this.krullPhase === 'ashore' && k.routineStep === 2 && k.atStep && !this.papersDone) {
      this.papersDone = true;
      this.krullPhase = 'gate';
      this.papersUntil = m.elapsed + GATE_TIME;
      k.distractions['papers'] = [{ yaw: ASTERN, anim: 'read', wait: GATE_TIME, busy: true, say: pool('m5', 'krull').calm[2] }];
      k.startDistraction('papers');
      const b = this.borovsky;
      if ((this.dog.doing === 'heel' || this.dog.doing === 'pull' || this.dog.doing === 'food') && b.state !== GuardState.Alert) {
        b.distractions['dog'] = [{ e: this.dog.pos.e + 0.5, n: this.dog.pos.n, speed: 1.2 }, { anim: 'idle', wait: GATE_TIME - 2, busy: true, say: pool('m5', 'borovsky').alarmed[0] }];
        b.startDistraction('dog');
        this.dog.hold('held');
        this.gateHold = true;
        this.gateUntil = m.elapsed + GATE_TIME;
      }
    }
    if (this.krullPhase === 'gate' && k.state !== GuardState.Distracted && this.papersDone && this.gateUntil < 0) this.krullPhase = 'halt';
  }

  /** (sitting5) Lunch lies in front of the dog Borovsky is holding: he lets go of her collar. */
  letHerEat(): void {
    this.dog.release();
    this.gateHold = false;
    this.gateUntil = -1;
    this.m.beatOnce('m5.second.borovsky_lets');
  }

  // ------------------------------------------------------------------ the Padre's service

  private tickService(t: number, dt: number): void {
    const m = this.m;
    if (this.serviceAt < 0 && t >= T_MID0) {
      this.serviceAt = t;
      m.beatOnce('m5.padre');
    }
    // The congregation flying to the tower or home.
    for (let i = 0; i < this.congFlight.length; i++) {
      const f = this.congFlight[i]!;
      const g = this.congregation[i]!;
      if (f.t >= f.dur) continue;
      f.t = Math.min(f.dur, f.t + dt);
      const k = f.t / f.dur;
      const s = k * k * (3 - 2 * k);
      const lift = Math.sin(Math.PI * k) * 8;
      const p = v3(f.from.e + (f.to.e - f.from.e) * s, f.from.n + (f.to.n - f.from.n) * s, f.from.h + (f.to.h - f.from.h) * s + lift);
      g.yaw = Math.atan2(p.e - g.pos.e, p.n - g.pos.n);
      g.pos = p;
      g.flapping = k < 0.8;
      g.flapPhase += dt * 4.2;
      g.state = f.t >= f.dur ? AllyState.Roost : AllyState.Follow;
    }
    if (this.serviceAt < 0 || this.serviceDone) return;
    const tau = t - this.serviceAt;
    if (m.stats.spotted > 0 && !this.serviceSpoilt && tau < SERVICE.amen) this.serviceSpoilt = true;
    if (tau >= SERVICE.gather && !this.congOnFerry) {
      this.congOnFerry = true;
      this.congFlight = this.congregation.map((g, i) => ({ from: { ...g.pos }, to: this.at(TOWER.x0 + 0.4 + i * 0.9, TOWER.c1 - 0.3, TOWER.top + 0.25), t: 0, dur: 6 + i * 0.7 }));
    }
    if (tau >= SERVICE.bark && this.liftUntil === -1 && this.dogAboard() && this.onLead && this.dog.doing === 'heel' && this.krull.state === GuardState.Routine) {
      // The dog barks at the congregation; Krull picks him up, which puts the collar at his shoulder.
      this.liftUntil = t + SERVICE.lift;
      m.dogBark(this.at(TOWER.x0, TOWER.c1, TOWER.top));
      this.krull.say(pool('m5', 'krull').suspicious[0]!, 3);
      this.dog.hold('carried');
    }
    if (tau >= SERVICE.amen) {
      this.serviceDone = true;
      if (!this.serviceSpoilt) m.serviceFinished();
      this.congOnFerry = false;
      this.congFlight = this.congregation.map((g, i) => ({ from: { ...g.pos }, to: { ...this.congHome[i]! }, t: 0, dur: 7 + i * 0.6 }));
    }
  }

  // ------------------------------------------------------------------ the train

  private tickTrain(t: number, dt: number): void {
    const m = this.m;
    // In: decelerating to a stop by the platform at 07.04; out at 07.05, gathering speed.
    if (t >= T_TRAIN_IN - 30 && !this.trainGone) {
      const left = T_TRAIN_IN - t;
      this.trainD = left > 0 ? TRAIN_STOP - 0.5 * (520 / 900) * left * left : TRAIN_STOP;
    }
    if (t >= T_TRAIN_IN && !this.trainIn) {
      this.trainIn = true;
      if (m.film.state === ItemState.Placed) m.beatOnce('m5.train');
      m.toast(M5_STORY.toasts!['train']!, 'warn');
    }
    if (t >= T_TRAIN && !this.trainGone) {
      this.trainGone = true;
      this.krullPhase = 'train';
      this.krull.offDuty = true;
      this.dog.hold('gone');
      m.trainLeaves();
    }
    if (this.trainGone) {
      const since = t - T_TRAIN;
      this.trainD = TRAIN_STOP + 0.5 * 0.4 * since * since;
      // Krull and the dog are aboard: out of sight in the carriage.
      const p = linePoint(this.trainD);
      const k = this.krull;
      const st = k.routine[0];
      if (st && k.routine.length === 1) {
        st.e = p.e;
        st.n = p.n;
      } else k.setRoutine([{ e: p.e, n: p.n, wait: 9999, label: 'on the 07.05' }]);
      k.jumpToStep(0);
      k.pos = v3(p.e, p.n, this.railH(p) - 3);
      this.dog.pos = v3(p.e, p.n, this.railH(p) - 3);
    }
    void dt;
    const p = linePoint(this.trainD);
    this.train.pos = v3(p.e, p.n, this.railH(p));
    this.train.yaw = p.yaw;
    this.train.visible = this.trainD > TRAIN_STOP - 240 && this.trainD < TRAIN_STOP + 300;
  }

  // ------------------------------------------------------------------ the HUD's clock

  private updateDeadline(t: number): void {
    const m = this.m;
    if (m.completed || this.trainGone) {
      m.deadline = undefined;
      return;
    }
    if (!m.exchanged) {
      const t0 = m.midStart;
      if (t < t0) m.deadline = { label: m.second ? 'Mid-river, on the return' : 'Mid-river', clock: clockAt(t0), at: t0 };
      else m.deadline = { label: 'Mid-river ends', clock: clockAt(m.midEnd), at: m.midEnd };
      return;
    }
    // (V-7) The film taken, the train no longer matters.
    if (m.film.state !== ItemState.Placed) {
      m.deadline = undefined;
      return;
    }
    // (V-7) What the player waits for, counted: Krull ashore, at the gate, through it; then the train.
    const T = M5_STORY.toasts!;
    const krullOff = T_ARRIVE + 3;
    if (this.krullPhase === 'aboard' && t < krullOff) m.deadline = { label: T['ashore']!, clock: clockAt(krullOff), at: krullOff };
    else if (this.krullPhase === 'ashore') {
      // His walk to the gate, from where he is now (held up by the dog, it waits with him).
      const k = this.krull;
      let walk = 0;
      let from: { e: number; n: number } = k.pos;
      for (const st of k.routine.slice(k.routineStep, 3)) {
        walk += Math.hypot(st.e - from.e, st.n - from.n);
        from = st;
      }
      const eta = t + walk / k.walkSpeed + 0.5;
      m.deadline = { label: T['gate']!, clock: clockAt(eta), at: eta };
    }
    else if (this.krullPhase === 'gate' && this.gateHold && this.gateUntil > t) m.deadline = { label: T['held']!, clock: clockAt(this.gateUntil), at: this.gateUntil };
    else if (this.krullPhase === 'gate' && this.papersUntil > t) m.deadline = { label: T['papers']!, clock: clockAt(this.papersUntil), at: this.papersUntil };
    else m.deadline = { label: T['clock']!, clock: '07.05', at: T_TRAIN };
  }

  // ------------------------------------------------------------------ the alert ladder

  onAlertLevel(level: AlertLevelId, prev: AlertLevelId): void {
    if (level <= prev) return;
    if (level >= AlertLevel.Searching) this.voronova.say(pool('m5', 'voronova').alarmed[2]!, 3);
    // The warning before Lockdown is Mother's: the base mission says `m5.alarmed`.
  }

  /** Lockdown: the dog in Krull's arms until the train, and the protocol is off. */
  onAlertTop(): void {
    this.lockdown = true;
    this.voronova.say(pool('m5', 'voronova').alarmed[0]!, 3);
    if (this.dog.doing !== 'gone') this.dog.hold('carried');
    this.liftUntil = 1e9;
    this.m.lost('lockdown');
  }

  // ------------------------------------------------------------------ Borovsky's crust

  /** A gull standing near him with nobody else about: a crust, and his words. */
  maybeCrust(): void {
    const m = this.m;
    const g = m.gull;
    if (this.crustThrown || g.isAirborne()) return;
    const b = this.borovsky;
    if (dist(g.pos, b.pos) > 6) return;
    if (m.guards.some((x) => x !== b && !x.offDuty && dist2d(x.pos, b.pos) < 18)) return;
    this.crustThrown = true;
    m.throwCrust(v3(b.pos.e + (g.pos.e - b.pos.e) * 0.5, b.pos.n + (g.pos.n - b.pos.n) * 0.5, b.pos.h));
  }

  /** Where the ferry's Kingswear ramp is down (at her Kingswear berth) or her Dartmouth one (at Dartmouth). */
  rampDown(end: 1 | -1): boolean {
    const t = this.m.elapsed;
    if (end === 1) return t >= T_ARRIVE - 1 && t <= this.returnAt + 1;
    return t <= T_DEPART + 1 || this.s <= BERTH_D + 0.01;
  }

  /** Who stands on the car deck: a person or the dog at (e, n) on the ferry, by her frame. */
  carDeck(e: number, n: number): boolean {
    const l = ferryLocal(this.s, { e, n });
    return onCarDeck(l.x, l.c, 0.1);
  }

  get rampHalf(): number {
    return RAMP_HALF;
  }

  // ------------------------------------------------------------------ the review, when it went wrong

  compromisedDebrief(): string {
    if (this.m.sitting === 2) return secondOf('m5')!.debrief.compromised;
    return M5_STORY.debrief.compromised;
  }

  compromisedRemarks(): string[] {
    if (this.m.sitting === 2) return [];
    return [remark('m5', 'Always.')];
  }
}
