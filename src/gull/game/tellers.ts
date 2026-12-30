/**
 * (earshot, O-130) What each place says of itself, and what calls a player on (docs/design/sound-geography.md).
 *
 * A **teller** is one placed sound: whole within a few metres and gone by its `reach`, on its own time while the gull is
 * there to hear it. A **caller** is a teller that also carries: heard from further off, it says that there is something
 * over there. Callers take turns. Of those ahead of the gull and further than HERE_M only the nearest speaks, once in
 * TURN_S, and no two callers ever within APART_S; what a caller is, is always something that can be seen as well (`seen`).
 *
 * St Saviour's clock is neither: it strikes by the file's own clock and the callers wait for it.
 *
 * It decides what a *player* hears and nothing else: no guard hears any of it and nothing here changes the game. It has a
 * random stream of its own, from the file's seed, and runs on the file's clock in steps of STEP_S, so the same flight has
 * the same callers. soundscape.ts (SoundWatch) steps it; the driver plays what it says. Deterministic and DOM-free.
 */
import type { Cove } from './cove';
import { ItemState } from './items';
import type { RiverMovers } from './riverTraffic';
import { Rng } from './rng';
import type { SoundSubject } from './soundscape';
import { v3, wrapAngle, type V3 } from './world';

/** How long until the next caller, from the last (s); and the least between any two that speak (s). */
export const TURN_S: readonly [number, number] = [12, 20];
export const APART_S = 3;
/** Nearer than this (m) a caller is the place the gull is at: it keeps its own time and draws nobody. */
export const HERE_M = 12;
/** Ahead is within this of the way the gull is going (rad). */
export const AHEAD = (75 * Math.PI) / 180;
/** A teller is whole to this share of its reach, then goes: it is gone at the reach, not merely far. */
const TAPER = 0.6;
const STEP_S = 0.1;
/** Within this of the draughts (m) nothing but his boots is heard while the red cloth is up. */
export const HUSH_M = 60;

/** What a teller can ask of the moment. */
export interface Moment {
  /** The file's clock (s), and the hour by the town's (summer time: 13.5 is half past one). */
  t: number;
  hour: number;
  windKn: number;
  /** The river (m ODN). */
  level: number;
  m: SoundSubject;
  cove?: Cove;
}

export interface Teller {
  id: string;
  sound: string;
  /** Where it is (e, n), and how far over the ground there (m); or as it moves, and undefined when it is not there. */
  at: readonly [number, number, number] | ((c: Moment) => V3 | undefined);
  /** Gone by here (m). */
  reach: number;
  /** Its own time, from one to the next (s). */
  every: readonly [number, number] | ((c: Moment) => readonly [number, number]);
  /** Its level (dB on the sound's own). */
  db: number;
  /** Several in a row, then the pause above: how many, and between them (s). */
  run?: { n: readonly [number, number]; every: readonly [number, number] };
  /** It draws a player on; and as a far caller it is not heard again for so long (s). */
  calls?: { rest: number };
  /** What is seen beside it. */
  seen: string;
  when?: (c: Moment) => boolean;
  /** One of the cove's own: silent while the red cloth is up. */
  cove?: boolean;
}

/** Below this the river has left the slip's stones and the gunports' sills (m ODN). */
export const LOW_WATER = 0.6;
const low = (c: Moment) => c.level < LOW_WATER;
const between = (a: number, b: number) => (c: Moment) => c.hour >= a && c.hour < b;
/** The licensing hours of June 1967, by a country town's custom (an estimate). */
const open = (c: Moment) => between(10.5, 14.5)(c) || between(17.5, 22.5)(c);

/** The fort's gunports that look on the river, middle of each (src/render/bayards.ts: the stretches between its corners 2 to 7). */
const PORTS: readonly (readonly [number, number])[] = [
  [-284.4, -9.2],
  [-282.5, -11.6],
  [-281.5, -14.6],
  [-281.3, -17.9],
  [-281.8, -21.0],
];

/** The cloth on the staff of the castle's turret (src/render/landmarks67/castle.ts), e, n and m ODN. */
export const CASTLE_FLAG = [531.8, -640.9, 24.8] as const;

export const TELLERS: readonly Teller[] = [
  // The draughts are not here: the men make that sound (Tellers.click), as they make their moves.
  {
    id: 'ticket',
    sound: 'ticket_flutter',
    at: (c) => (c.cove?.ticket.state === ItemState.Placed ? c.cove.ticket.pos : undefined),
    reach: 12,
    every: (c) => (c.windKn > 12 ? [3, 7] : [5, 11]),
    db: -2,
    when: (c) => c.windKn > 4,
    seen: 'the impound ticket on the dinghy’s stern',
    cove: true,
  },
  {
    id: 'washing',
    sound: 'cloth_snap',
    at: [-309.7, 36.8, 1.6],
    reach: 25,
    every: (c) => [Math.max(0.8, 9 - 0.5 * c.windKn), Math.max(2, 18 - 0.9 * c.windKn)],
    db: 0,
    when: (c) => c.windKn > 4 && !!c.cove,
    seen: 'the neighbour’s line of washing',
    cove: true,
  },
  ...PORTS.flatMap(([e, n], i): Teller[] => [
    { id: `port-${i}`, sound: 'port_cluck', at: [e, n, 0.6], reach: 25, every: [9 + i * 1.3, 21 + i * 1.7], db: 0, when: (c) => !low(c), seen: 'the river in the gunport' },
    { id: `port-${i}-low`, sound: 'drip', at: [e, n, 0.6], reach: 18, every: [4 + i, 12 + i * 1.3], db: -5, when: low, seen: 'the wet sill of the gunport' },
  ]),
  {
    id: 'crease',
    sound: 'paper_crease',
    at: (c) => (c.cove && c.cove.lieutenant.npc.anim === 'fold' ? up(c.cove.lieutenant.npc.pos, 1) : undefined),
    reach: 32,
    every: [6, 11],
    run: { n: [5, 6], every: [0.8, 1.7] },
    db: 0,
    calls: { rest: 12 },
    seen: 'the lieutenant folding his forms into boats',
    cove: true,
  },
  { id: 'slip-low', sound: 'slip_weed', at: [-293, 104, 0.2], reach: 28, every: [4, 9], db: 3, when: low, seen: 'the weed on the slip’s foot' },
  { id: 'crate', sound: 'bottle_crate', at: [-374, 262, 0.6], reach: 34, every: [25, 60], db: 5, calls: { rest: 45 }, when: between(9, 18), seen: 'the Cherub and its door' },
  { id: 'rowlock', sound: 'rowlock', at: [-317, 396, 0.8], reach: 30, every: [9, 20], db: 5, calls: { rest: 30 }, when: (c) => !low(c), seen: 'the dinghies in the Boat Float' },
  { id: 'counter', sound: 'counter_stamp', at: [-279, 371, 1.2], reach: 26, every: [9, 24], db: 5, calls: { rest: 30 }, when: between(7, 20), seen: 'the booking office and its queue' },
  // The rest of the town, coarser.
  { id: 'ferry-inn', sound: 'inn_door', at: [-266, 957, 1.4], reach: 55, every: [20, 50], db: 0, calls: { rest: 40 }, when: open, seen: 'the Floating Bridge Inn’s door' },
  { id: 'patter', sound: 'market_patter', at: [-476, 404, 1.6], reach: 60, every: [9, 20], db: 2, calls: { rest: 26 }, when: between(8, 16), seen: 'the market’s stalls' },
  { id: 'shop-foss', sound: 'shop_bell', at: [-446, 458, 2.2], reach: 24, every: [35, 90], db: 6, calls: { rest: 70 }, when: between(9, 17.5), seen: 'the shops of Foss Street' },
  { id: 'mower', sound: 'hand_mower', at: [-430, 178, 0.4], reach: 45, every: [2.5, 6], run: { n: [4, 7], every: [2.3, 3.1] }, db: 2, when: between(9, 19.5), seen: 'the gardens of Above Town' },
  {
    id: 'castle-flag',
    sound: 'cloth_snap',
    at: () => v3(...CASTLE_FLAG),
    reach: 40,
    every: (c) => [Math.max(0.8, 7 - 0.4 * c.windKn), Math.max(2, 14 - 0.7 * c.windKn)],
    db: 4,
    when: (c) => c.windKn > 4,
    seen: 'the garrison’s flag on the castle’s turret',
  },
  { id: 'pipe', sound: 'bosun_pipe', at: [930, -1000, 14], reach: 300, every: [70, 160], db: 0, calls: { rest: 110 }, when: between(6, 22), seen: 'the cruiser' },
];

/** St Saviour's clock: in the tower, under the lookout. */
export const CLOCK = { at: [-412.4, 347.5] as const, h: 24, reach: 400 } as const;
/** One stroke of the hour from the next, and one ting-tang of the quarters (s). */
const HOUR_EVERY = 2.9;
const QUARTER_EVERY = 2.6;
/** The College's bugle, by the town's clock (h): on the hour, when nobody in this town is asleep; and half past one, when the afternoon's work begins. */
export const BUGLE = { at: [-617, 985, 10] as const, reach: 420, hours: [8, 12, 13.5, 14, 16, 19, 21] as readonly number[], after: 8 } as const;

/** The Lower Ferry's slip at Dartmouth, how far her ramp is heard, and how far a wheel over its lip. */
export const SLIP = { at: [-287, 104] as const, ramp: 140, lip: 50 } as const;
/** (deckLoad.ts) Her ramp is down, and one lane of cars follows another, so long after she has come (s). */
const RAMP_DOWN_S = 8;
const LANE_S = 4;
/** Her ramp on the slip (dB): six over the bed at half its reach; and what a click and the bugle are given. */
export const RAMP_DB = -7;
export const LIP_DB = 5;
export const CLICK_DB = 2;
export const BUGLE_DB = 2.5;
/** Newcomen Road's hill, and what is heavy enough to change down for it (roadTraffic.ts: the movers' ids end in the kind). */
export const HILL = { at: [-352, 180] as const, near: 16, reach: 70 } as const;
const HEAVY = /:(bedford|thames|single|decker)$/;
export const CLICK_REACH = 40;
export const BOOTS_REACH = 45;

const up = (p: V3, h: number): V3 => v3(p.e, p.n, p.h + h);

/** A sound to play: `teller` ones give way to what matters (the mix's rule). */
export interface Said {
  id: string;
  name: string;
  at: V3;
  gain: number;
  rate?: number;
}
/** One of the callers' log: who spoke, when (the file's clock) and how far off. */
export interface Spoke {
  t: number;
  id: string;
  d: number;
}

interface Own {
  /** When it is next due, and how many are left of its run. */
  due: number;
  left: number;
  /** As a far caller it may speak again from here. */
  rested: number;
}

export class Tellers {
  /** Every call of a caller, far or near (the last few hundred). */
  readonly log: Spoke[] = [];
  private readonly rng: Rng;
  private readonly own = new Map<string, Own>();
  private t = -1;
  /** The last word of any caller, and when the next far one is due. */
  private last = -Infinity;
  private turn = 0;
  private strokes: { t: number; name: string; rate?: number }[] = [];
  private quarter = -1;
  private bugled = -1;
  private moves = -1;
  private stepped = 0;
  private walking = false;
  private ramp = new Map<string, { down: boolean; at: number; lips: number; soon: boolean }>();
  private readonly hill = new Map<string, number>();
  private out: Said[] = [];

  /** `epoch0`: the file's beginning (ms, UTC). */
  constructor(
    seed: number,
    private readonly epoch0: number,
  ) {
    this.rng = new Rng((seed ^ 0x3a7f11) >>> 0 || 1);
  }

  /** Every sound that may be wanted soon where the gull is, to be made ready: a first call must not be lost for want of it. */
  soon(m: SoundSubject): string[] {
    const g = m.gull.pos;
    const near = (e: number, n: number, r: number) => Math.hypot(e - g.e, n - g.n) < 1.3 * r + 30;
    const out = new Set<string>();
    for (const x of TELLERS) if (typeof x.at !== 'function' && near(x.at[0], x.at[1], x.reach)) out.add(x.sound);
    if (m.cove && near(COVE_AT[0], COVE_AT[1], HUSH_M)) for (const n of ['draughtsman', 'draughtsman_take', 'ticket_flutter', 'paper_crease', 'boot']) out.add(n);
    if (near(SLIP.at[0], SLIP.at[1], SLIP.ramp)) for (const n of ['ramp', 'ferry_lip']) out.add(n);
    if (near(HILL.at[0], HILL.at[1], HILL.reach)) out.add('change_down');
    if (near(CLOCK.at[0], CLOCK.at[1], CLOCK.reach)) for (const n of ['clock_quarter', 'clock_hour']) out.add(n);
    if (near(BUGLE.at[0], BUGLE.at[1], BUGLE.reach)) out.add('bugle_far');
    return [...out];
  }

  /** What sounds between the last look and now. */
  step(m: SoundSubject, windKn: number): Said[] {
    const now = m.elapsed ?? 0;
    this.out = [];
    // A file begun again, or a script that stepped a minute at once: nothing is owed for what was not lived through.
    if (this.t < 0 || now < this.t || now - this.t > 5) {
      const jumped = this.t >= 0;
      this.t = now;
      this.settle(m, windKn, jumped);
      return this.out;
    }
    while (this.t + STEP_S <= now + 1e-9) {
      this.t += STEP_S;
      this.tick(this.moment(m, windKn));
    }
    return this.out;
  }

  private moment(m: SoundSubject, windKn: number): Moment {
    // (1967 is before the epoch: the remainder is brought over nought.)
    const s = (((this.epoch0 / 1000 + 3600 + this.t) % 86400) + 86400) % 86400;
    return { t: this.t, hour: s / 3600, windKn, level: m.world.waterLevel, m, cove: m.cove };
  }

  /** Take things as they are, and say nothing of them. */
  private settle(m: SoundSubject, windKn: number, jumped: boolean): void {
    const c = this.moment(m, windKn);
    this.quarter = Math.floor(c.hour * 4);
    this.bugled = this.bugleNow(c);
    this.moves = c.cove?.moves ?? -1;
    this.strokes = [];
    if (!jumped) this.turn = this.t + this.rng.range(4, 9);
    this.own.clear();
  }

  private tick(c: Moment): void {
    const g = c.m.gull.pos;
    this.clock(c);
    if (c.m.completed) return;
    const hush = !!c.cove?.warned && Math.hypot(g.e - COVE_AT[0], g.n - COVE_AT[1]) < HUSH_M;
    this.boots(c);
    this.click(c, hush);
    this.ferry(c, hush);
    this.road(c);
    this.places(c, hush);
  }

  // ------------------------------------------------------------------ how it is heard

  private far(c: Moment, at: V3): number {
    const g = c.m.gull.pos;
    return Math.hypot(at.e - g.e, at.n - g.n, at.h - g.h);
  }

  private ahead(c: Moment, at: V3): boolean {
    const g = c.m.gull;
    const flat = Math.hypot(g.vel.e, g.vel.n);
    const way = flat > 1.5 ? Math.atan2(g.vel.e, g.vel.n) : (g.yaw ?? 0);
    return Math.abs(wrapAngle(Math.atan2(at.e - g.pos.e, at.n - g.pos.n) - way)) <= AHEAD;
  }

  private say(id: string, name: string, at: V3, db: number, d: number, reach: number, rate?: number): void {
    const k = Math.max(0, Math.min(1, (d / reach - TAPER) / (1 - TAPER)));
    const taper = 1 - k * k * (3 - 2 * k);
    if (taper < 0.03) return;
    this.out.push({ id, name, at, gain: db + 20 * Math.log10(taper), rate });
  }

  /** A caller has the word: the next far one is due in its turn. */
  private spoke(id: string, d: number): void {
    this.last = this.t;
    this.turn = this.t + this.rng.range(TURN_S[0], TURN_S[1]);
    this.log.push({ t: this.t, id, d });
    if (this.log.length > 400) this.log.shift();
  }

  /** Whether a caller may speak now without treading on another, or on the clock. */
  private free(): boolean {
    if (this.t < this.last + APART_S || this.strokes.length) return false;
    const s = (((this.epoch0 / 1000 + this.t) % 900) + 900) % 900;
    return s < 900 - APART_S;
  }

  // ------------------------------------------------------------------ the clock and the bugle

  private clock(c: Moment): void {
    const q = Math.floor(c.hour * 4 + 1e-6);
    if (q !== this.quarter) {
      this.quarter = q;
      const n = q % 4;
      // Two bells for the quarters and the great one for the hour, alone: four quarters before every hour would be the bells the owner had too much of.
      if (n) for (let i = 0; i < n; i++) this.strokes.push({ t: this.t + i * QUARTER_EVERY, name: 'clock_quarter' });
      else for (let i = 0; i < ((q / 4 + 11) % 12) + 1; i++) this.strokes.push({ t: this.t + i * HOUR_EVERY, name: 'clock_hour' });
    }
    const b = this.bugleNow(c);
    if (b !== this.bugled) {
      this.bugled = b;
      const at = v3(BUGLE.at[0], BUGLE.at[1], c.m.world.groundAt(BUGLE.at[0], BUGLE.at[1]) + BUGLE.at[2]);
      const d = this.far(c, at);
      if (b >= 0 && d < BUGLE.reach && !c.m.completed && this.t >= this.last + APART_S) {
        this.say('bugle', 'bugle_far', at, BUGLE_DB, d, BUGLE.reach);
        this.spoke('bugle', d);
      }
    }
    if (!this.strokes.length || this.t < this.strokes[0]!.t) return;
    const s = this.strokes.shift()!;
    const at = v3(CLOCK.at[0], CLOCK.at[1], CLOCK.h);
    if (!c.m.completed) this.say('clock', s.name, at, 0, this.far(c, at), CLOCK.reach);
  }

  /** Which of the bugle's calls the day is at (its place in the list), or -1 when none is due this minute. */
  private bugleNow(c: Moment): number {
    // A few seconds after the hour, so that where both are heard the clock has begun and not the two together.
    return BUGLE.hours.findIndex((h) => c.hour >= h + (h % 1 ? 90 : 45) / 3600 && c.hour < h + 180 / 3600);
  }

  // ------------------------------------------------------------------ what happens, where it happens

  /** The draughts: each move as it is made. Near the board all of them are heard; from further off, in the callers' turn. */
  private click(c: Moment, hush: boolean): void {
    const v = c.cove;
    if (!v || v.moves === this.moves) return;
    this.moves = v.moves;
    const at = v.boardAt;
    const d = this.far(c, at);
    if (hush || d > CLICK_REACH) return;
    if (d > HERE_M && !(this.t >= this.last + TURN_S[0] && this.free() && this.ahead(c, at) && this.nearest(c, hush)?.id === 'click')) return;
    this.say('click', v.took ? 'draughtsman_take' : 'draughtsman', at, CLICK_DB, d, CLICK_REACH);
    this.spoke('click', d);
  }

  /** The lieutenant going back to his fort: away south, which is what draws a player after him. He comes out without a sound, as the cloth has it. */
  private boots(c: Moment): void {
    const v = c.cove;
    const n = v?.lieutenant.npc;
    if (!v || !n || !v.goingBack || !n.moving) {
      if (this.walking) this.last = this.t;
      this.walking = false;
      return;
    }
    const step = Math.floor(n.phase / Math.PI);
    if (this.walking && step === this.stepped) return;
    const d = this.far(c, n.pos);
    if (!this.walking && d <= BOOTS_REACH) this.spoke('boots', d);
    this.walking = true;
    this.stepped = step;
    if (d <= BOOTS_REACH) this.say('boots', 'boot', n.pos, -3, d, BOOTS_REACH, 0.94 + 0.05 * (step % 3));
  }

  /** The Lower Ferry at her Dartmouth slip: the ramp down on the stones, the cars over its lip, the ramp up again. */
  private ferry(c: Moment, hush: boolean): void {
    const river = c.m.world.movers?.driver<RiverMovers>('river');
    const at = v3(SLIP.at[0], SLIP.at[1], Math.max(c.level, 0) + 0.8);
    const d = this.far(c, at);
    if (!river?.drawnStates || d > SLIP.ramp + 60) return;
    for (const s of river.drawnStates(1)) {
      if (s.ramp === undefined || !s.id.startsWith('Dartmouth Lower Ferry')) continue;
      const here = Math.hypot(s.e - SLIP.at[0], s.n - SLIP.at[1]) < 45;
      const since = s.phase === 'berthed' ? (s.deck?.since ?? Infinity) : -1;
      const was = this.ramp.get(s.id);
      const now = { down: since >= RAMP_DOWN_S && s.ramp < 0.05, at: this.t, lips: was?.lips ?? 9, soon: here && since < RAMP_DOWN_S && (since >= 0 || !s.moving) };
      this.ramp.set(s.id, now);
      if (!was || !here) continue;
      if (now.down !== was.down) {
        if (now.down) now.lips = 0;
        // A caller by its nature: from far off it is heard when it comes, if nobody has only just spoken.
        const near = d <= HERE_M;
        if (!hush && d <= SLIP.ramp && (near || (this.free() && this.ahead(c, at)))) {
          this.say('ramp', 'ramp', at, now.down ? RAMP_DB : RAMP_DB - 4, d, SLIP.ramp, now.down ? 1 : 1.15);
          this.spoke('ramp', d);
        }
      }
      // Two wheels, then two: a lane at a time, and three lanes of cars.
      if (now.down && now.lips < 3 && since > RAMP_DOWN_S + 1.5 + LANE_S * now.lips) {
        now.lips++;
        if (!hush && d <= SLIP.lip) this.say('lip', 'ferry_lip', at, LIP_DB, d, SLIP.lip);
      }
    }
  }

  /** A van or a bus on Newcomen Road's hill changes down for it, as it goes by. */
  private road(c: Moment): void {
    const g = c.m.gull.pos;
    if (Math.hypot(g.e - HILL.at[0], g.n - HILL.at[1]) > HILL.reach) return;
    for (const mv of c.m.world.movers?.all ?? []) {
      if ((mv.kind !== 'car' && mv.kind !== 'bus') || !HEAVY.test(mv.id)) continue;
      if (Math.hypot(mv.pose.e - HILL.at[0], mv.pose.n - HILL.at[1]) > HILL.near || Math.hypot(mv.vel.e, mv.vel.n) < 1.5) continue;
      const was = this.hill.get(mv.id) ?? -Infinity;
      this.hill.set(mv.id, this.t);
      if (this.t - was < 20) continue;
      const at = v3(mv.pose.e, mv.pose.n, mv.pose.h + 0.8);
      this.say('hill', 'change_down', at, 0, this.far(c, at), HILL.reach);
    }
  }

  // ------------------------------------------------------------------ the list

  private atOf(c: Moment, x: Teller): V3 | undefined {
    if (typeof x.at === 'function') return x.at(c);
    const [e, n, h] = x.at;
    // A deck's height is over the water; everything else stands on its ground.
    return v3(e, n, Math.max(c.level, c.m.world.groundAt(e, n)) + h);
  }

  private everyOf(c: Moment, x: Teller): number {
    const [a, b] = typeof x.every === 'function' ? x.every(c) : x.every;
    return this.rng.range(a, b);
  }

  private ownOf(x: Teller): Own {
    let o = this.own.get(x.id);
    // One that has only come within hearing begins somewhere in its own time.
    if (!o) this.own.set(x.id, (o = { due: this.t + this.rng.range(0.5, 4), left: 0, rested: -Infinity }));
    return o;
  }

  /** The nearest caller ahead that is further off than HERE_M, is there now and has rested: the game's board among them. */
  private nearest(c: Moment, hush: boolean): { id: string; x?: Teller; at: V3; d: number } | undefined {
    if (hush) return undefined;
    let best: { id: string; x?: Teller; at: V3; d: number } | undefined;
    const offer = (id: string, at: V3, reach: number, x?: Teller) => {
      const d = this.far(c, at);
      if (d > HERE_M && d < reach * 0.95 && (!best || d < best.d) && this.ahead(c, at)) best = { id, x, at, d };
    };
    if (c.cove && !c.cove.warned) offer('click', c.cove.boardAt, CLICK_REACH);
    for (const x of TELLERS) {
      if (!x.calls || (x.when && !x.when(c)) || (this.own.get(x.id)?.rested ?? -Infinity) > this.t) continue;
      const at = this.atOf(c, x);
      if (at) offer(x.id, at, x.reach, x);
    }
    return best;
  }

  private places(c: Moment, hush: boolean): void {
    // The board's next move is so near, or the ferry's ramp: a far caller waits rather than speak on top of it.
    const g = c.m.gull.pos;
    const board = c.cove && Math.hypot(g.e - COVE_AT[0], g.n - COVE_AT[1]) < CLICK_REACH ? c.cove.nextMove : Infinity;
    const soon = board < APART_S + 0.2 || (Math.hypot(g.e - SLIP.at[0], g.n - SLIP.at[1]) < SLIP.ramp && [...this.ramp.values()].some((r) => r.soon));
    for (const x of TELLERS) {
      if ((hush && x.cove) || (x.when && !x.when(c))) continue;
      const at = this.atOf(c, x);
      if (!at) continue;
      const d = this.far(c, at);
      if (d >= x.reach) continue;
      if (x.calls && d > HERE_M) continue;
      const o = this.ownOf(x);
      if (this.t < o.due) continue;
      const first = o.left <= 0 || this.t > o.due + APART_S;
      if (x.calls && first && (!this.free() || soon || hush)) continue;
      if (first && x.run) o.left = Math.floor(this.rng.range(x.run.n[0], x.run.n[1] + 0.999));
      this.say(x.id, x.sound, at, x.db, d, x.reach);
      o.left--;
      o.due = this.t + (x.run && o.left > 0 ? this.rng.range(x.run.every[0], x.run.every[1]) : this.everyOf(c, x));
      if (x.calls) this.spoke(x.id, d);
    }
    if (this.t < this.turn || soon || !this.free()) return;
    const who = this.nearest(c, hush);
    // The board speaks when the next piece goes down, and not before.
    if (!who?.x) return;
    this.say(who.id, who.x.sound, who.at, who.x.db, who.d, who.x.reach);
    this.ownOf(who.x).rested = this.t + who.x.calls!.rest;
    this.spoke(who.id, who.d);
  }
}

/** The draughts' board (cove.ts COVE.board), for the hush. */
const COVE_AT = [-302.6, 27.4] as const;

/** Every sound this module asks for by itself (the inventory's test). */
export const TELLER_CUES: readonly string[] = [...new Set([...TELLERS.map((x) => x.sound), 'clock_quarter', 'clock_hour', 'bugle_far', 'draughtsman', 'draughtsman_take', 'boot', 'ramp', 'ferry_lip', 'change_down'])];
