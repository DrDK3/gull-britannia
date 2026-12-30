/**
 * File 1's trouble (O-129; docs/design/trouble.md): three chains on Bayard's Cove, and what Private Borovsky remembers.
 *
 * - The pasty. Taken in Mrs Pascoe's sight, she runs out on the quay after it, the sentry goes to be told, and the
 *   corporal leaves his tea to write it down: the table has nobody's eye on it until the form is full. Afterwards the
 *   corporal, since he is up, watches the table for a while. Come near them with the pasty and the form is over.
 * - The kerb. A drop on Private Lapin's wet whitewash up the lane, and the Starshina has the sentry carry water. He
 *   looks up first; a gull still there alone, in his sight, is what he sends the sentry to look at instead.
 * - The mob. The long call with food lying by (set down, or a pasty on its sill) brings the cove's gulls down on it:
 *   at the field kitchen the courier's lunch begins again; on the way they walk along the kerb (chain two); at the
 *   sill they rob Mrs Pascoe (chain one); at the table they bring the sentry to it.
 *
 * Each is worth less the second time and nothing the third. The first sitting only: the second has its own rule for
 * a noise (m1watch.ts `fetch`). Nothing here draws a random number. DOM-free.
 */
import type { Thief } from './ambient';
import { GuardState, type DistractionStep, type RoutineStep } from './guard';
import { ItemState, type Item } from './items';
import type { Mission1, M1 } from './m1';
import type { Npc, PoopTarget, Prop } from './mission';
import { TROUBLE_SAID } from './story/trouble';
import { Grudge, TroubleLog, send, type Sufferer } from './trouble';
import { v3, type V3 } from './world';

const PI = Math.PI;
const EAST = PI / 2;

export const TROUBLE = {
  /** Where Mrs Pascoe runs to, on the quay's edge: whoever is told about it has his back to the table. */
  quay: { e: -306.8, n: 45.6 },
  /** How long the form takes, once she has got there (s), and how fast they come to fill it in (of a walk). */
  statementS: 24,
  trot: 2.4,
  /** How long the corporal watches the table afterwards, since he is up (s). */
  corporalS: 75,
  /** With the pasty in the bill, this near her while it is filled in (m), the gull is the evidence. */
  evidenceM: 11,
  /** Before the second pasty goes out, with a colander over it (s after the first form). */
  anotherS: 40,
  /** The wet whitewash: the kerb's middle, and how near a drop counts (m). */
  kerb: { e: -323.9, n: 73.4, r: 1.1 },
  /** The Starshina looks up this long after the drop lands (s), for this long, and sees a gull this near him (m). */
  lookS: 1.4,
  lookFor: 1.8,
  lookM: 17,
  /** A call brings them to food within this of the caller (m), this many the first time and the second, for this long (s). */
  callM: 8,
  mob: [4, 2] as const,
  mobS: 14,
  /** What the courier's second portion adds to his lunch, the first time and the second (s). */
  lunchS: [75, 30] as const,
  /** From the sixth visit, how long after each he keeps his back to nothing (s). */
  sitS: 60,
  /** Which part of the cove the food is in (m from each). */
  near: { kitchen: 7, kerb: 5.2, sill: 3.5, table: 9 },
} as const;

type Where = 'kitchen' | 'kerb' | 'sill' | 'table' | 'elsewhere';

export class M1Trouble {
  readonly log = new TroubleLog();
  readonly grudge = new Grudge();
  readonly kerb: Prop;
  readonly kerbTarget: PoopTarget;
  private readonly bucket: Prop;
  private readonly board: Prop;
  private readonly notice: Prop;
  private readonly colander: Prop;
  private readonly lapin: Npc;
  private readonly filin: Npc;
  /** Mrs Pascoe on the quay, and the men told about it: when it began, and when the form was begun. */
  private form: { from: number; begun: boolean; by: 'gull' | 'gulls'; evidence: boolean } | undefined;
  /** The corporal goes back to his tea (mission seconds). */
  private corporalUntil = -1;
  /** The second pasty: when it goes out, and itself. */
  private anotherAt = Infinity;
  another: Item | undefined;
  /** Lapin's walk to the pump and back: how far along (s), or −1. */
  private lapinWalk = -1;
  private readonly lapinHome: V3;
  private readonly cookHome: V3;
  private cleanAt = Infinity;
  private look = -1;
  private mob: { birds: Thief[]; food: Item; where: Where; at: V3; from: number; landed: boolean; n: number } | undefined;
  private servedAt = Infinity;
  private bucketWith: 'lapin' | 'borovsky' | undefined;

  constructor(
    private readonly m: Mission1,
    private readonly at: typeof M1,
  ) {
    const g = (p: { e: number; n: number }) => m.world.groundAt(p.e, p.n);
    this.lapin = m.npcs.find((n) => n.id === 'lapin')!;
    this.filin = m.npcs.find((n) => n.id === 'filin')!;
    this.lapinHome = { ...this.lapin.pos };
    this.cookHome = { ...m.cook.pos };
    const K = TROUBLE.kerb;
    this.kerb = m.addProp({ id: 'kerb', kind: 'wet_kerb', pos: v3(K.e, K.n, g(K)), yaw: 0, data: { spoilt: false } });
    this.bucket = m.addProp({ id: 'bucket', kind: 'bucket', pos: v3(K.e - 0.5, K.n + 0.7, g(K)), yaw: 0 });
    const b = { e: K.e + 0.45, n: K.n - 0.9 };
    this.board = m.addProp({ id: 'wet-paint', kind: 'wet_paint', pos: v3(b.e, b.n, g(b)), yaw: EAST + 0.5, visible: false });
    const d = m.dispatch.home.pos;
    this.notice = m.addProp({ id: 'no-gulls', kind: 'no_gulls', pos: v3(d.e + 0.12, d.n - 0.62, d.h - 0.01), yaw: 0.35, visible: false });
    const s = m.pasty.home.pos;
    this.colander = m.addProp({ id: 'colander', kind: 'colander', pos: v3(s.e, s.n, s.h + 0.01), yaw: 0, visible: false });
    this.kerbTarget = m.addTarget({ kind: 'thing', radius: K.r, pos: () => v3(K.e, K.n, this.kerb.pos.h + 0.15), owner: { id: 'kerb' }, active: () => !this.kerb.data!['spoilt'] && !this.board.visible });
  }

  private get now(): number {
    return this.m.elapsed;
  }

  private note(what: string, who: Sufferer, n = 1): void {
    this.log.note(this.now, what, who, n);
  }

  private says(n: Npc, text: string, t = 3.2): void {
    n.speech = { text, t };
  }

  // ------------------------------------------------------------------ each step

  tick(dt: number): void {
    this.tickGrudge(dt);
    this.tickForm();
    this.tickKerb(dt);
    this.tickMob(dt);
  }

  // ------------------------------------------------------------------ the price of boldness

  private tickGrudge(dt: number): void {
    const m = this.m;
    const T = this.at.table;
    const s = m.sentry;
    const p = m.gull.pos;
    const before = this.grudge.visits;
    // Once the dispatch has gone there is nothing to visit; and a bird that has it is not visiting.
    const there = m.dispatch.state === ItemState.Placed;
    const ended = this.grudge.step(dt, there ? Math.hypot(p.e - T.e, p.n - T.n) : Infinity, p.h - m.world.groundAt(T.e, T.n));
    s.wary = this.grudge.wary;
    const n = this.grudge.visits;
    if (n > before && n > 1) this.note(`visit.${n}`, 'borovsky', n);
    if (ended) this.remember(n);
    if (this.now > this.wallAt && s.state === GuardState.Routine) {
      this.wallAt = Infinity;
      this.keepTheChair(false);
    }
    // What he has made up his mind to do, he does when he is next calm.
    if (this.resolved.length && s.state === GuardState.Routine && this.resolved[0]!()) this.resolved.shift();
  }

  /** He goes back to the river wall at this (mission seconds); and he has said that he will not until then. */
  private wallAt = Infinity;
  private backWarned = false;
  private round: RoutineStep[] | undefined;
  private readonly resolved: (() => boolean)[] = [];

  /** What he does about it, once the bird has gone, after the nth visit. */
  private remember(n: number): void {
    const m = this.m;
    const s = m.sentry;
    const say = TROUBLE_SAID.borovsky;
    const T = m.dispatch.home.pos;
    if (n === 2) this.resolved.push(() => send(s, 'twice', [{ anim: 'look_up', wait: 2.2, say: say.twice }]));
    if (n === 3)
      this.resolved.push(() =>
        send(s, 'notice', [{ e: T.e + 0.95, n: T.n - 0.45, speed: 1.3, yaw: -EAST, anim: 'idle', wait: 1.8, say: say.notice, then: () => void (this.notice.visible = true) }]),
      );
    if (n === 4) this.resolved.push(() => this.takeTheChair());
    // The river wall was the hole in it: a gull back within the minute found him at it again, and it was from there that
    // he missed two dives in three. So for a minute after a visit he does not turn his back at all. Wait it out.
    if (n >= 6) {
      const first = this.wallAt === Infinity && !this.backWarned;
      this.wallAt = this.now + TROUBLE.sitS;
      this.resolved.push(() => {
        if (first) s.say(say.minute, 3.4);
        this.backWarned = true;
        if (this.wallAt > this.now) this.keepTheChair(true);
        return true;
      });
    }
    if (n === 5) this.resolved.push(() => ((m.watch.coverOrdered = true), true));
    if (n === 8)
      this.resolved.push(() => {
        s.say(say.corporal, 3.4);
        m.watch.post();
        return true;
      });
  }

  /**
   * He sits in the courier's chair, facing the table and whatever comes to it: the bakery corner, one of the two times
   * his back is turned, is gone from his round. The river wall stays, so that waiting still works.
   */
  private takeTheChair(): boolean {
    const s = this.m.sentry;
    const T = this.at.table;
    const at = s.routine.findIndex((x) => x.label === 'fort side');
    if (at < 0) return true;
    s.say(TROUBLE_SAID.borovsky.chair, 3.4);
    const steps = s.routine.filter((_, i) => i !== at && i !== at + 1);
    // The chair is behind the table, and his post before it: he goes round the end, not through it.
    const round = [T.e - 0.85, T.e + 1].map((e): RoutineStep => ({ e, n: T.n - 1.15, yaw: EAST, wait: 0.05, anim: 'idle', label: 'round the table', watch: true }));
    s.setRoutine([round[1]!, round[0]!, { e: T.e - 0.72, n: T.n, yaw: EAST, wait: 7, anim: 'sit', label: 'the courier’s chair', watch: true }, ...round, ...steps]);
    s.postStep = s.routine.findIndex((x) => x.label === 'post');
    return true;
  }

  /** His round without the river wall in it, or with it again. */
  private keepTheChair(on: boolean): void {
    const s = this.m.sentry;
    if (on === !!this.round) return;
    if (on) {
      const at = s.routine.findIndex((x) => x.label === 'river wall');
      if (at < 0) return;
      this.round = [...s.routine];
      s.setRoutine(s.routine.filter((_, i) => i !== at && i !== at + 1));
    } else {
      s.setRoutine(this.round!);
      this.round = undefined;
    }
    s.postStep = s.routine.findIndex((x) => x.label === 'post');
  }

  // ------------------------------------------------------------------ one: the pasty

  /** The pasty has left the sill in the gull's bill: if she was looking, everybody hears of it. */
  taken(it: Item): void {
    if (it !== this.m.pasty && it !== this.another) return;
    const b = this.m.watch.baker;
    if (b.state === GuardState.Alert) this.robbed('gull');
    else if (!b.isBusy() && (b.seesGull || b.watches(it.pos))) {
      b.suspicion = 100;
      b.lastSeen = { ...this.m.gull.pos };
      b.enter(GuardState.Alert);
    }
  }

  /** Mrs Pascoe has seen it go (`gull`), or the gulls have had it off her sill (`gulls`). */
  robbed(by: 'gull' | 'gulls'): void {
    const m = this.m;
    const b = m.watch.baker;
    if (this.form) return;
    const n = this.log.tally('pasty');
    const say = TROUBLE_SAID;
    this.note(n > 1 ? 'pasty.again' : by === 'gull' ? 'pasty.robbed' : 'pasty.gulls', 'pascoe', n);
    if (by === 'gulls') {
      m.sfx('huh', b.headPosition(), 4, 0.7);
      b.sayLine('alert');
    }
    const Q = TROUBLE.quay;
    if (n > 1) {
      // She has her say at the door. He looks round, and the corporal looks at his mug.
      b.say(say.pascoe.again, 3);
      if (m.sentry.glance(b.headPosition())) m.sentry.say(say.borovsky.again, 3);
      if (!m.watch.posted) m.watch.corporal.say(say.dunayev.again, 3.2);
      m.sayLineOnce('trouble_again', 'm1.trouble_again');
      return;
    }
    this.form = { from: this.now, begun: false, by, evidence: false };
    const door = { e: this.at.sill.e + 0.6, n: this.at.sill.n + 1.9 };
    const sill = b.groundOverride;
    b.groundOverride = (e, nn) => (Math.hypot(e - door.e, nn - door.n) < 1.2 || e < door.e ? (sill?.(e, nn) ?? 0) : m.world.groundAt(e, nn));
    send0(b, 'chase', [
      { anim: 'outrage', wait: 0.9 },
      { ...Q, speed: 2.1, yaw: EAST, anim: 'shoo', wait: 3.4, say: say.pascoe.chase },
      { yaw: Math.atan2(-1.4, 0.6), anim: 'point', wait: TROUBLE.statementS, say: say.pascoe.statement },
      { ...door, speed: 1, anim: 'idle', wait: 1 },
    ]);
    const L = this.at.laneFoot;
    const men = [
      { g: m.sentry, de: -1.5, dn: 0.1, lines: say.borovsky, first: say.borovsky.noise, by: [] as DistractionStep[] },
      { g: m.watch.corporal, de: -0.7, dn: 1.4, lines: say.dunayev, first: undefined, by: m.watch.corporal.pos.n > L.n ? [{ ...L, speed: TROUBLE.trot, busy: true, rapt: true }] : [] },
    ];
    for (const { g, de, dn, lines, first, by: way } of men) {
      const stand = { e: Q.e + de, n: Q.n + dn };
      send0(g, 'statement', [
        { anim: 'look_up', wait: 0.7, ...(first ? { say: first } : {}) },
        ...way,
        {
          ...stand,
          speed: TROUBLE.trot,
          yaw: Math.atan2(-de, -dn),
          anim: g === m.sentry ? 'idle' : 'read',
          // The sentry is there first, and stays until the corporal has written it all down.
          wait: g === m.sentry ? TROUBLE.statementS + 6 : TROUBLE.statementS - 6,
          busy: true,
          rapt: true,
          say: lines.statement,
        },
      ]);
    }
    m.sayLineOnce('trouble_pasty', 'm1.trouble_pasty', 0, undefined, () => !this.form);
  }

  private tickForm(): void {
    const m = this.m;
    const c = m.watch.corporal;
    const s = m.sentry;
    const b = m.watch.baker;
    const f = this.form;
    if (f) {
      const Q = TROUBLE.quay;
      const g = m.gull.pos;
      // She has raised the alarm already: until she is home again there is nothing more for her to notice.
      if (b.distractionKind() !== '') b.suspicion = 0;
      const writing = c.distractionKind() === 'statement' && c.isBusy() && Math.hypot(c.pos.e - Q.e, c.pos.n - Q.n) < 2.5;
      if (writing && !f.begun) {
        f.begun = true;
        this.note('pasty.statement', 'dunayev');
      }
      const it = m.pasty;
      const close = Math.hypot(g.e - Q.e, g.n - Q.n) < TROUBLE.evidenceM && g.h - b.pos.h < 7;
      if (f.begun && !f.evidence && it.state === ItemState.Held && close && m.lineOfSight(b.headPosition(), m.gull.eye())) {
        // The evidence has come to be looked at.
        f.evidence = true;
        this.note('pasty.bird', 'dunayev');
        b.say(TROUBLE_SAID.pascoe.bird, 3);
        c.say(TROUBLE_SAID.dunayev.bird, 3);
        for (const x of [s, c]) {
          x.offDuty = false;
          x.lastSeen = { ...m.gull.pos };
          x.suspicion = 100;
          x.enter(GuardState.Alert);
        }
        s.say(TROUBLE_SAID.borovsky.bird, 3);
      } else if (it.state === ItemState.Loose && !it.onWater && Math.hypot(it.pos.e - Q.e, it.pos.n - Q.n) < 9 && b.canReach(it.pos) && b.distractionKind() === 'chase') {
        // She has it back, and everybody goes home early.
        this.note('pasty.returned', 'pascoe');
        const door = { e: this.at.sill.e + 0.6, n: this.at.sill.n + 1.9 };
        send0(b, 'returned', [
          { e: it.pos.e, n: it.pos.n, speed: 1.8, anim: 'idle', wait: 0.5, say: TROUBLE_SAID.pascoe.returned, then: () => void (it.state === ItemState.Loose && it.take()) },
          { ...door, speed: 1.2, anim: 'idle', wait: 0.4, then: () => void (it.state === ItemState.Taken && it.placeHome()) },
        ]);
        for (const x of [s, c]) if (x.distractionKind() === 'statement') send0(x, 'dismissed', [{ anim: 'idle', wait: 1.2 }]);
      }
      const over = (x: typeof s) => x.distractionKind() !== 'statement' && x.distractionKind() !== 'dismissed';
      if (this.now - f.from > 2 && over(s) && over(c) && b.distractionKind() === '') {
        this.form = undefined;
        this.anotherAt = m.pasty.state === ItemState.Placed ? Infinity : this.now + TROUBLE.anotherS;
      }
      // Up, and with nothing better to do: he looks at the table for a while.
      if (over(c) && this.corporalUntil < 0 && f.begun && !m.watch.posted) {
        this.corporalUntil = this.now + TROUBLE.corporalS;
        m.watch.lend();
        this.note('pasty.watch', 'dunayev');
      }
    }
    if (this.corporalUntil > 0 && this.now > this.corporalUntil && c.state === GuardState.Routine) {
      this.corporalUntil = 0;
      m.watch.unlend();
    }
    // One more goes out on the sill, when she has seen to the oven, with something over it.
    if (this.now > this.anotherAt && !this.another && b.routine[b.routineStep]?.label === 'at the oven') {
      const h = m.pasty.home;
      this.another = m.addItem('pasty', h.pos, h.yaw + 0.5, 'the bakery windowsill');
      this.another.watched = true;
      this.another.covered = true;
      b.guardedItem = this.another;
      this.colander.visible = true;
      b.say(TROUBLE_SAID.pascoe.colander, 3.4);
    }
  }

  /** The colander is off it. */
  uncovered(it: Item): void {
    if (it !== this.another) return;
    const h = m0(this.m, this.colander.pos.e + 0.5, this.colander.pos.n - 0.35);
    this.colander.pos = h;
    this.colander.data = { fallen: true };
  }

  recalled(): void {
    this.note('courier.recalled', 'utkin');
  }

  // ------------------------------------------------------------------ two: the kerb

  /** Something has come down on the wet whitewash: the player's drop, or four pairs of feet. */
  spoil(by: 'gull' | 'gulls'): void {
    if (this.kerb.data!['spoilt'] || this.board.visible) return;
    const n = this.log.tally('kerb');
    this.kerb.data = { spoilt: true, feet: by === 'gulls' };
    this.note(by === 'gull' ? 'kerb.hit' : 'kerb.prints', 'filin', n);
    this.lapin.anim = 'outrage';
    this.says(this.lapin, TROUBLE_SAID.lapin.kerb);
    this.filin.anim = 'point';
    this.says(this.filin, by === 'gull' ? TROUBLE_SAID.filin.kerb : TROUBLE_SAID.filin.prints);
    this.m.sfx('huh', this.filin.pos, 0, 0.6);
    this.cleanAt = Infinity;
    // Nobody asks a kerb with feet on it where the bird is.
    this.look = by === 'gull' ? TROUBLE.lookS + TROUBLE.lookFor : 0.8;
    this.lookFor = by === 'gull';
  }
  /** He is looking for the bird (its own drop), or is not (the gulls' feet); undefined once he has found it. */
  private lookFor: boolean | undefined = false;

  private tickKerb(dt: number): void {
    const m = this.m;
    const s = m.sentry;
    if (this.look > 0) {
      this.look -= dt;
      // He looks up, for a second or two, before he says anything about water.
      if (this.lookFor && this.look < TROUBLE.lookFor) {
        this.filin.anim = 'look_up';
        if (this.seenFromTheLane()) {
          this.look = 0;
          this.caught();
        }
      }
      if (this.look <= 0 && this.lookFor !== undefined) this.starshinaDecides();
    }
    if (this.look <= 0 && this.filin.anim !== 'idle' && !this.filin.speech) this.filin.anim = 'idle';
    // The bucket is in somebody's hand, or on the ground by the kerb.
    if (this.bucketWith === 'borovsky') {
      if (s.distractionKind() !== 'water') {
        // Taken off it (a whistle, a hit): he puts it down where he is, and Lapin has to fetch it.
        this.bucketWith = undefined;
        this.setBucket(v3(s.pos.e, s.pos.n, m.world.groundAt(s.pos.e, s.pos.n)));
        if (this.cleanAt === Infinity && this.kerb.data!['spoilt'] && this.lapinWalk < 0) this.lapinWalk = 0;
      } else {
        const h = s.handPosition();
        this.setBucket(v3(h.e, h.n, h.h - 0.72));
      }
    }
    if (this.lapinWalk >= 0) this.walkLapin(dt);
    if (this.now > this.cleanAt) {
      this.cleanAt = Infinity;
      this.kerb.data = { spoilt: false };
      this.lapin.anim = 'scrub';
    }
    if (this.lapin.anim === 'outrage' && !this.lapin.speech) this.lapin.anim = 'idle';
  }

  private setBucket(p: V3): void {
    this.bucket.pos = p;
  }

  /** A gull within his sight, close by, with no other gull about it: that is the one. */
  private seenFromTheLane(): boolean {
    const m = this.m;
    const f = this.filin;
    const g = m.gull;
    const head = v3(f.pos.e, f.pos.n, f.pos.h + 1.7);
    const d = Math.hypot(g.pos.e - head.e, g.pos.n - head.n, g.pos.h - head.h);
    return d < TROUBLE.lookM && m.flock.companyOf(g.pos, g.isAirborne()) === 0 && m.lineOfSight(head, g.eye());
  }

  /** Not the kerb. The roof: the sentry is sent to look at the bird instead. */
  private caught(): void {
    const m = this.m;
    const s = m.sentry;
    const f = this.filin;
    const g = m.gull;
    this.lookFor = undefined;
    f.anim = 'point';
    f.yaw = Math.atan2(g.pos.e - f.pos.e, g.pos.n - f.pos.n);
    this.says(f, TROUBLE_SAID.filin.roof);
    this.note('kerb.roof', 'filin', this.log.times('kerb'));
    s.hearNoise(g.pos, 'shout');
    s.lastSeen = { ...g.pos };
    m.sayLineOnce('trouble_roof', 'm1.trouble_roof');
    // Lapin cleans it with what he has.
    this.cleanAt = this.now + 14;
  }

  private starshinaDecides(): void {
    const m = this.m;
    const s = m.sentry;
    const f = this.filin;
    const n = this.log.times('kerb');
    const say = TROUBLE_SAID;
    if (n >= 3) {
      this.putUpTheBoard();
      return;
    }
    this.lapin.anim = 'point';
    this.says(this.lapin, say.lapin.empty);
    if (n >= 2) {
      f.anim = 'point';
      this.says(f, say.filin.own);
      this.lapinWalk = 0;
      this.note('kerb.own', 'filin', n);
      return;
    }
    f.anim = 'point';
    this.says(f, say.filin.water);
    const P = this.at.pump;
    const K = TROUBLE.kerb;
    const went =
      (s.state === GuardState.Routine || s.state === GuardState.Return) &&
      send(s, 'water', [
        { anim: 'look_around', wait: 0.7, say: say.borovsky.water },
        { ...this.at.laneFoot, speed: 1.5, busy: true, rapt: true, wait: 0.1, then: () => void (this.bucketWith = 'borovsky') },
        { e: P.e + 0.9, n: P.n - 0.3, speed: 1.3, yaw: -EAST, anim: 'scrub', wait: 8, busy: true, rapt: true },
        { e: K.e + 1.1, n: K.n - 0.4, speed: 0.75, yaw: -EAST, anim: 'idle', wait: 4.5, busy: true, rapt: true, say: say.borovsky.poured, then: () => this.poured() },
      ]);
    if (went) {
      this.note('kerb.water', 'borovsky', n);
      m.sayLineOnce('trouble_kerb', 'm1.trouble_kerb', 0, undefined, () => s.distractionKind() !== 'water');
    } else {
      // He is on the quay with a pencil, or after the gull: Lapin goes himself.
      this.note('kerb.nowater', 'filin', n);
      this.lapinWalk = 0;
    }
  }

  private poured(): void {
    this.bucketWith = undefined;
    const K = TROUBLE.kerb;
    this.setBucket(v3(K.e - 0.5, K.n + 0.7, this.m.world.groundAt(K.e - 0.5, K.n + 0.7)));
    this.lapin.anim = 'scrub';
    this.cleanAt = this.now + 9;
  }

  /** To the pump with his own bucket, at his own pace, and back. */
  private walkLapin(dt: number): void {
    const m = this.m;
    const l = this.lapin;
    const P = { e: this.at.pump.e - 0.9, n: this.at.pump.n + 0.2 };
    const H = this.lapinHome;
    const leg = Math.hypot(P.e - H.e, P.n - H.n) / 1.1;
    if (this.lapinWalk === 0) this.says(l, TROUBLE_SAID.lapin.own);
    this.lapinWalk += dt;
    const t = this.lapinWalk;
    const at = t < leg ? t / leg : t < leg + 7 ? 1 : 1 - (t - leg - 7) / leg;
    const out = t < leg;
    if (at <= 0) {
      this.lapinWalk = -1;
      l.pos = { ...H };
      l.yaw = EAST;
      l.moving = false;
      this.poured();
      return;
    }
    const e = H.e + (P.e - H.e) * at;
    const n = H.n + (P.n - H.n) * at;
    l.pos = v3(e, n, m.world.groundAt(e, n));
    l.moving = at < 1;
    if (l.moving) l.phase += dt * 4.8;
    l.yaw = Math.atan2(P.e - H.e, P.n - H.n) + (out || at === 1 ? 0 : PI);
    l.anim = l.moving ? 'idle' : 'scrub';
    this.setBucket(v3(e + Math.cos(l.yaw) * 0.28, n - Math.sin(l.yaw) * 0.28, l.pos.h + (l.moving ? 0.33 : 0)));
  }

  /** The third time: a board, and nobody moves for a kerb again. */
  private putUpTheBoard(): void {
    this.board.visible = true;
    this.cleanAt = this.now + 12;
    this.filin.anim = 'point';
    this.says(this.filin, TROUBLE_SAID.filin.board);
    this.says(this.lapin, TROUBLE_SAID.lapin.board, 4);
    this.note('kerb.board', 'filin');
  }

  // ------------------------------------------------------------------ three: the mob

  private whereIs(p: V3): Where {
    const d = (q: { e: number; n: number }) => Math.hypot(p.e - q.e, p.n - q.n);
    const N = TROUBLE.near;
    if (d(this.at.sill) < N.sill) return 'sill';
    if (d(TROUBLE.kerb) < N.kerb) return 'kerb';
    if (d(this.at.kitchen) < N.kitchen) return 'kitchen';
    if (d(this.at.table) < N.table) return 'table';
    return 'elsewhere';
  }

  /** The food a call now would bring them to: lying by the caller, or a pasty on its sill with nothing over it. */
  private foodBy(): Item | undefined {
    const g = this.m.gull.pos;
    let best: Item | undefined;
    let bd: number = TROUBLE.callM;
    for (const it of this.m.items) {
      if (!it.isFood || it.onWater || it.covered) continue;
      if (it.state !== ItemState.Loose && !(it.state === ItemState.Placed && it.kind === 'pasty')) continue;
      const d = Math.hypot(it.pos.e - g.e, it.pos.n - g.n, it.pos.h - g.h);
      if (d < bd) {
        bd = d;
        best = it;
      }
    }
    return best;
  }

  /** The gull has given the long call. */
  called(): void {
    const m = this.m;
    if (this.mob) return;
    const food = this.foodBy();
    if (!food) return;
    const where = this.whereIs(food.pos);
    const n = this.log.tally('mob');
    const count = TROUBLE.mob[Math.min(n, TROUBLE.mob.length) - 1]!;
    const at = { ...food.pos };
    this.mob = { birds: m.flock.mob(at, count, TROUBLE.mobS), food, where, at, from: this.now, landed: false, n };
    m.sayLineOnce('trouble_mob', 'm1.trouble_mob', where === 'kitchen' || where === 'kerb' ? 0 : 1);
  }

  private tickMob(dt: number): void {
    const m = this.m;
    this.tickCook(dt);
    const q = this.mob;
    if (!q) return;
    const lead = q.birds[0]!;
    // Somebody has had it away first: there is nothing to come down for.
    if (!q.landed && q.food.state !== ItemState.Loose && q.food.state !== ItemState.Placed) {
      for (const b of q.birds) m.flock.callOff(b);
      this.mob = undefined;
      return;
    }
    if (!q.landed && lead.stage >= 1) {
      q.landed = true;
      this.descend(q.where, q.n, q.at, q.food);
    }
    if (q.landed && lead.took) {
      if (q.food.state === ItemState.Loose || q.food.state === ItemState.Placed) q.food.take();
      this.mob = undefined;
    }
  }

  private descend(where: Where, n: number, at: V3, food: Item): void {
    const m = this.m;
    const s = m.sentry;
    const say = TROUBLE_SAID;
    m.sfx('squawk', at, 0, 0.9);
    const L = this.at.laneFoot;
    if (where === 'sill') {
      food.take();
      this.colander.visible = false;
      this.robbed('gulls');
      return;
    }
    if (where === 'table') {
      this.note('mob.table', 'borovsky', n);
      const T = this.at.table;
      const away = Math.atan2(at.e - T.e, at.n - T.n);
      if (s.state === GuardState.Routine || s.state === GuardState.Return || s.state === GuardState.Suspicious)
        send(s, 'gulls', [{ e: T.e + Math.sin(away) * 1.4, n: T.n + Math.cos(away) * 1.4, speed: 2, yaw: away, anim: 'shoo', wait: 12, say: say.borovsky.table }]);
      return;
    }
    if (where === 'kerb') this.spoil('gulls');
    if (where !== 'kitchen') return;
    const c = m.cook;
    if (m.watch.courierPhase !== 'lunch') return;
    if (n > 2) {
      this.says(c, say.cook.lid);
      this.note('mob.lid', 'cook', n);
      return;
    }
    c.anim = 'shoo';
    this.says(c, n === 1 ? say.cook.mob : say.cook.again);
    m.sfx('huh', c.pos, 2, 0.75);
    m.watch.courier.anim = 'outrage';
    m.watch.courier.speech = { text: say.utkin.mob, t: 3.4 };
    this.note('mob.kitchen', 'cook', n);
    this.servedAt = this.now + TROUBLE.mobS + 3;
    this.cookTo = at;
    m.watch.serveAgain(TROUBLE.lunchS[n - 1]!);
    if (n === 1 && (s.state === GuardState.Routine || s.state === GuardState.Return)) {
      const up = Math.atan2(this.at.kitchen.e - L.e, this.at.kitchen.n - L.n);
      send(s, 'mob', [
        { anim: 'look_up', wait: 0.8, say: say.borovsky.noise },
        { e: L.e - 1.2, n: L.n + 0.6, speed: 1.4, yaw: up, anim: 'look_around', wait: 13, say: say.borovsky.mob, busy: true, rapt: true },
      ]);
    }
  }
  private cookTo: V3 | undefined;

  /** The cook goes at them with his ladle, and back to his pot; and the courier sits down to a second portion. */
  private tickCook(dt: number): void {
    const m = this.m;
    const c = m.cook;
    if (this.servedAt === Infinity) return;
    const done = this.now > this.servedAt;
    const to = this.cookTo && !done ? this.cookTo : this.cookHome;
    const de = to.e - c.pos.e;
    const dn = to.n - c.pos.n;
    const d = Math.hypot(de, dn);
    const stop = done ? 0.05 : 1.3;
    c.moving = false;
    if (!done) c.anim = 'shoo';
    if (d > stop) {
      const step = Math.min(d - stop + 0.01, 1.7 * dt);
      const e = c.pos.e + (de / d) * step;
      const n = c.pos.n + (dn / d) * step;
      // Round his own kitchen, not through it.
      const K = this.at.kitchen;
      const clear = Math.abs(e - K.e) > 1.1 || Math.abs(n - K.n) > 1.4;
      if (clear) {
        c.pos = v3(e, n, m.world.groundAt(e, n));
        c.moving = true;
        c.phase += dt * 4;
      }
      c.yaw = Math.atan2(de, dn);
    }
    const u = m.watch.courier;
    if (!done) {
      if (u.anim === 'idle' && m.watch.courierPhase === 'lunch') u.anim = 'outrage';
      return;
    }
    if (d <= stop || this.now > this.servedAt + 6) {
      this.servedAt = Infinity;
      c.pos = { ...this.cookHome };
      c.yaw = EAST;
      c.anim = 'stir';
      this.says(c, TROUBLE_SAID.cook.served);
      this.note('mob.served', 'cook', this.log.times('mob'));
      if (m.watch.courierPhase === 'lunch') {
        u.anim = 'sit';
        u.speech = { text: TROUBLE_SAID.utkin.served, t: 3.6 };
      }
    }
  }
}

/** As `send`, for a link that must happen whoever is on duty: Mrs Pascoe, the corporal at his tea. */
function send0(g: Parameters<typeof send>[0], errand: string, steps: DistractionStep[]): void {
  if (g.isBusy() && errand === 'statement') return;
  g.distractions[errand] = steps;
  g.startDistraction(errand);
}

function m0(m: Mission1, e: number, n: number): V3 {
  return v3(e, n, m.world.groundAt(e, n));
}
