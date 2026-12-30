/**
 * File 2's trouble (O-129; docs/design/trouble.md, chain 5): the count.
 *
 * Food lying by one of the companies that line the road, and the long call beside it: four gulls come down among the
 * men's boots. The sentry nearest reports them, and gets the number wrong. Lieutenant Voronova, who lets nobody else
 * count, leaves the lectern to do it. She has reached three, aloud, when the company takes it for the order to number
 * off, and does, from four. She begins again. The other sentry has been told to watch the lectern, and gets round to it;
 * until he turns his head nobody has an eye on it.
 *
 * It goes wrong if the caller is still there to be counted (five), or if the food was on or by the stand: then the
 * gulls come to her, and she need not go to them. The second time she has the number already, and sends the sentry; the
 * third, they are on the list. The first sitting only. Nothing here draws a random number. DOM-free.
 */
import type { Thief } from './ambient';
import { GuardState, type DistractionStep, type Guard } from './guard';
import { Mode } from './gull';
import { ItemState, type Item } from './items';
import { M2, RANKS, SAMOVAR, type Mission2 } from './m2';
import type { Npc } from './mission';
import { TROUBLE_SAID } from './story/trouble';
import { TroubleLog, send, type Sufferer } from './trouble';
import type { V3 } from './world';

const PI = Math.PI;

export const COUNT = {
  /** A call brings them to food within this of the caller (m), this many the first time and after, for this long (s). */
  callM: 8,
  gulls: [4, 2] as const,
  forS: [26, 12] as const,
  /** Food this near the lectern (m) brings them to her. */
  standM: 8.5,
  /** Along the companies: how far past the ends of them (m n), and off their line (m e). */
  past: 4,
  off: 5,
  /** Her pace to the gulls (of a walk). */
  pace: 1.45,
  /** The first count, how long before she hears the company, her opinion of it, and the second count (s). */
  firstS: 3.2,
  hearsS: 2.2,
  notYouS: 2.6,
  againS: 4,
  /** The other sentry has been told to watch the lectern. He turns round to do it after this long, and looks for this long (s). */
  lateS: 13,
  looksS: 14,
  /** The men number off this far apart (s). */
  everyS: 0.3,
  /** The caller, on its feet in her sight this near her (m) as she counts again, is the fifth. */
  fifthM: 12,
} as const;

/** Where the food is: by the company north of the stand or south of it, or under her nose. */
type Where = 'north' | 'south' | 'stand';

export class M2Count {
  readonly log = new TroubleLog();
  private mob: { birds: Thief[]; food: Item; where: Where; at: V3; n: number; landed: boolean } | undefined;
  /** The company numbering off: which man is next, and in how long. */
  private numbering: { men: Npc[]; next: number; t: number } | undefined;

  constructor(private readonly m: Mission2) {}

  note(what: string, who: Sufferer = 'voronova', n = 1): void {
    this.log.note(this.m.elapsed, what, who, n);
  }

  /** Gulls are down, or coming down, on a call. */
  get running(): boolean {
    return !!this.mob;
  }

  private whereIs(p: V3): Where | undefined {
    if (Math.hypot(p.e - M2.lectern.e, p.n - M2.lectern.n) < COUNT.standM) return 'stand';
    if (Math.abs(p.e - RANKS.liningE(p.n)) > COUNT.off) return undefined;
    const by = RANKS.companies.findIndex((c) => p.n > c.n0 - COUNT.past && p.n < c.n0 + (c.men - 1) * RANKS.interval + COUNT.past);
    return by < 0 ? undefined : by === 0 ? 'south' : 'north';
  }

  /** The food a call now would bring them to, from a gull on its feet beside it. */
  foodBy(): Item | undefined {
    const m = this.m;
    if (m.gull.mode !== Mode.Ground || this.mob || m.completed) return undefined;
    const g = m.gull.pos;
    let best: Item | undefined;
    let bd: number = COUNT.callM;
    for (const it of m.items) {
      if (!it.isFood || it.onWater || (it.state !== ItemState.Loose && it.state !== ItemState.Placed) || !this.whereIs(it.pos)) continue;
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
    const food = this.foodBy();
    if (!food) return;
    const n = this.log.tally('count');
    const i = Math.min(n, 2) - 1;
    const at = { ...food.pos };
    this.mob = { birds: this.m.flock.mob(at, COUNT.gulls[i]!, COUNT.forS[i]!), food, where: this.whereIs(at)!, at, n, landed: false };
  }

  tick(dt: number): void {
    this.tickNumbers(dt);
    this.tickLate(dt);
    const q = this.mob;
    if (!q) return;
    const lying = q.food.state === ItemState.Loose || q.food.state === ItemState.Placed;
    if (!lying) {
      // Somebody has had it away: there is nothing to stay for.
      for (const b of q.birds) this.m.flock.callOff(b);
      this.mob = undefined;
      return;
    }
    if (!q.landed && q.birds[0]!.stage >= 1) {
      q.landed = true;
      this.reported(q.where, q.n, q.at);
    }
    if (q.landed && q.birds[0]!.took) {
      q.food.take();
      this.mob = undefined;
    }
  }

  // ------------------------------------------------------------------ the links

  /** They are down among the boots: the sentry has something to say about it, and so has she. */
  private reported(where: Where, n: number, at: V3): void {
    const m = this.m;
    const v = m.voronova;
    const say = TROUBLE_SAID;
    m.sfx('squawk', at, 0, 0.9);
    const face = (g: { pos: V3 }) => Math.atan2(at.e - g.pos.e, at.n - g.pos.n);
    if (where === 'stand') {
      this.note('count.stand');
      if (this.free(v)) send(v, 'gulls', [{ yaw: face(v), anim: 'shoo', wait: 9, say: say.voronova.stand }]);
      m.sayLineOnce('trouble_count_stand', 'm2.trouble_count', 2);
      return;
    }
    const north = where === 'north';
    const man = north ? m.kulik : m.osipov;
    const his = north ? say.kulik : say.osipov;
    if (n > 2) {
      if (this.free(man)) man.say(his.listed, 3.2);
      this.note('count.listed', 'voronova', n);
      return;
    }
    for (const p of this.company(where, at).slice(0, 3)) m.pose2(p, 'look_around', 2.4);
    if (n === 2) {
      // She has the number already. He may go and see if it has changed.
      if (this.free(v)) send(v, 'number', [{ yaw: face(v), anim: 'point', wait: 1.6, say: say.voronova.again }, { yaw: -2.36, anim: 'read', wait: 3 }]);
      if (this.free(man)) {
        const by = { e: RANKS.liningE(at.n) - 1.1, n: at.n + (man.pos.n < at.n ? -1.6 : 1.6) };
        send(man, 'gulls', [{ ...by, speed: 1.3, yaw: Math.atan2(at.e - by.e, at.n - by.n), anim: 'point', wait: 6, busy: true, say: his.again }]);
      }
      this.note('count.again', 'voronova', n);
      m.sayLineOnce('trouble_count_again', 'm2.trouble_count', 1);
      return;
    }
    if (this.free(man)) send(man, 'gulls', [{ yaw: face(man), anim: 'point', wait: 5, say: his.gulls }]);
    this.note(north ? 'count.gulls' : 'count.south', north ? 'kulik' : 'osipov');
    if (!this.free(v) || !send(v, 'count', this.errand(where, at))) return;
    this.note('count.went');
    const other = north ? m.osipov : m.kulik;
    this.late = { g: other, t: COUNT.lateS, say: north ? say.osipov.lectern : say.kulik.lectern };
    m.orderInReach();
    m.sayLineOnce('trouble_count', 'm2.trouble_count', 0, undefined, () => v.distractionKind() !== 'count');
  }

  /** Told to watch the lectern, he gets round to it: her absence has an end that can be seen coming, and it is his back. */
  private late: { g: Guard; t: number; say: string } | undefined;
  private tickLate(dt: number): void {
    const q = this.late;
    if (!q || (q.t -= dt) > 0) return;
    this.late = undefined;
    if (!this.free(q.g) || this.m.chaosTimer > 0) return;
    const L = this.m.document;
    const yaw = Math.atan2(M2.lectern.e - q.g.pos.e, M2.lectern.n - q.g.pos.n);
    this.note(L.state === ItemState.Placed ? 'count.watched' : 'count.late');
    send(q.g, 'lectern', [{ yaw, anim: 'idle', wait: COUNT.looksS, say: q.say }]);
  }

  private free(g: Guard): boolean {
    return g.state === GuardState.Routine || g.state === GuardState.Return || g.state === GuardState.Suspicious;
  }

  /**
   * To the gulls, and back. North: down the steps and along the gutter before the men, the one way that is not through
   * the town's rope. South: to the end of the deck, from which she can count over the edge.
   */
  private errand(where: Where, at: V3): DistractionStep[] {
    const S = SAMOVAR;
    const say = TROUBLE_SAID.voronova;
    const go = { speed: COUNT.pace, busy: true, rapt: true, wait: 0.05 };
    const north = where === 'north';
    const spot = north ? { e: RANKS.liningE(at.n - 3.4) - 1.25, n: at.n - 3.4 } : { e: M2.stand.e - 0.5, n: M2.stand.n - M2.stand.l / 2 + 0.6 };
    const yaw = Math.atan2(at.e - spot.e, at.n - spot.n);
    const down: DistractionStep[] = [
      { ...S.stepsTop, ...go },
      { ...S.stepsFoot, ...go, speed: 1 },
      { e: -280.7, n: 316.4, ...go },
      { e: -280.9, n: 320.6, ...go },
    ];
    const there = { busy: true, rapt: true };
    return [
      { yaw: north ? PI : 0, anim: 'point', wait: 0.9, ...there, say: north ? say.went : say.wentSouth },
      ...(north ? down : []),
      { ...spot, ...go },
      { ...there, yaw, anim: 'point', wait: COUNT.firstS, say: say.count, then: () => this.counted(where, at) },
      // She takes a moment to hear what is happening, and by then they are at ten.
      { ...there, yaw: north ? PI / 2 : yaw, anim: 'look_around', wait: COUNT.hearsS },
      { ...there, yaw: north ? PI / 2 : yaw, anim: 'outrage', wait: COUNT.notYouS, say: say.notYou },
      { ...there, yaw, anim: 'point', wait: COUNT.againS, say: say.recount, then: () => this.total() },
      { ...there, yaw, anim: 'read', wait: 1.4 },
      ...(north
        ? [
            // On her way back she has the lectern before her, and eyes for it.
            { ...down[3]!, busy: false, rapt: false },
            { ...down[2]!, busy: false, rapt: false },
            { ...S.stepsFoot, speed: COUNT.pace, wait: 0.05 },
            { ...S.stepsTop, speed: 1, wait: 0.05 },
          ]
        : []),
    ];
  }

  /** "Three." And the company, which has been waiting seven hours for an order it understood, numbers off. */
  private counted(where: Where, at: V3): void {
    if (!this.mob) {
      this.nobody();
      return;
    }
    const v = this.m.voronova;
    // Those behind her pointing arm first, and so away along the line.
    const men = this.company(where, at).sort((a, b) => Math.abs(a.pos.n - v.pos.n) - Math.abs(b.pos.n - v.pos.n));
    this.numbering = { men, next: 0, t: 0 };
    this.m.quietRanks(14);
    this.note('count.numbered', 'voronova');
  }

  /** The gulls have gone before she got there: there is nothing to count, and she counts it. */
  private nobody(): void {
    const v = this.m.voronova;
    this.note('count.none');
    v.distractions['nobody'] = [{ anim: 'look_around', wait: 2.4, busy: true, rapt: true, say: TROUBLE_SAID.voronova.none }, ...(v.pos.n > M2.stand.n + M2.stand.l / 2 ? this.home() : [])];
    v.startDistraction('nobody');
  }

  private home(): DistractionStep[] {
    return [
      { e: -280.9, n: 320.6, speed: COUNT.pace, wait: 0.05 },
      { e: -280.7, n: 316.4, speed: COUNT.pace, wait: 0.05 },
      { ...SAMOVAR.stepsFoot, speed: COUNT.pace, wait: 0.05 },
      { ...SAMOVAR.stepsTop, speed: 1, wait: 0.05 },
    ];
  }

  private total(): void {
    const m = this.m;
    const v = m.voronova;
    const g = m.gull;
    const near = Math.hypot(g.pos.e - v.pos.e, g.pos.n - v.pos.n, g.pos.h - v.pos.h) < COUNT.fifthM;
    if (near && !g.isAirborne() && m.lineOfSight(v.headPosition(), g.eye())) {
      // Five. And the fifth is not eating.
      this.note('count.five');
      v.suspicion = 100;
      v.lastSeen = { ...g.pos };
      v.enter(GuardState.Alert);
      v.say(TROUBLE_SAID.voronova.five, 3.4);
      return;
    }
    this.note('count.total');
    if (this.free(m.kulik) && v.pos.n > M2.stand.n + M2.stand.l / 2) m.kulik.say(TROUBLE_SAID.kulik.total, 3);
  }

  private company(where: Where, at: V3): Npc[] {
    const c = RANKS.companies[where === 'south' ? 0 : 1]!;
    const last = c.n0 + (c.men - 1) * RANKS.interval;
    return this.m.ranks.filter((p) => p.pos.n > c.n0 - 0.5 && p.pos.n < last + 0.5).sort((a, b) => Math.abs(a.pos.n - at.n) - Math.abs(b.pos.n - at.n));
  }

  private tickNumbers(dt: number): void {
    const q = this.numbering;
    if (!q) return;
    q.t -= dt;
    if (q.t > 0) return;
    const p = q.men[q.next];
    if (!p) {
      this.numbering = undefined;
      return;
    }
    this.m.pose2(p, 'salute', 0.9);
    this.m.say2(p, TROUBLE_SAID.ranks[q.next] ?? '', 0.8);
    q.next++;
    q.t = COUNT.everyS;
  }

  // ------------------------------------------------------------------ what else goes in her return

  /** She is after the gull: at the lectern that is an entry; as the fifth of her count it is one already. */
  seen(): void {
    if (this.log.entries.at(-1)?.what !== 'count.five') this.note('seen');
  }

  /** The Order has left the lectern in the gull's bill. */
  orderGone(seen: boolean): void {
    this.note(seen ? 'order.seen' : 'order.gone');
  }
}
