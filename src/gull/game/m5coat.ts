/**
 * (sitting5, D218) File 5's second sitting: Comrade Coco's coat, two lunches, and where the plan stands.
 *
 * What the garrison learned from the first exchange, and no more:
 * - **The coat.** Krull has had one cut for the dog. It buttons over the canister, so that nothing the first sitting
 *   did at her collar (held at the gate, in Krull's arms, let off the lead, one pasty) reaches it. A pasty eaten parts
 *   one button; there are two. With both gone the canister is out, and in reach whenever she stands still.
 * - **Lunch is expected.** The party reports a gull with food in its beak, and Krull, if he sees it, picks the dog up
 *   for a while. So lunch comes from behind him; set down, it is only a pasty on a deck, and nobody's business.
 * - **The net** is directly over the circle (m5watch.ts puts Kulik on the port paddle box): `NET_OVER`, not `CIRCLE_TIME`.
 *
 * Nothing here can strand a player: Mrs Pascoe puts another pasty on her sill when one is gone, a lunch set down out of
 * the dog's reach can be fetched back, Borovsky lets her go to lunch at his gate, and she can be fed at the halt until
 * the 07.05. DOM-free and deterministic; the first sitting never makes one of these.
 */
import { GuardState } from './guard';
import { Mode, RADIUS, type Perch } from './gull';
import { ItemState, type Item } from './items';
import type { Mission5 } from './m5';
import { BARK_EVERY, EAT_TIME, NOSE, REACH } from './m5dog';
import { T_MID0, T_MID1 } from './m5ferry';
import type { Mission } from './mission';
import { secondBark, secondOf } from './story';
import { dist, dist2d, v3, type V3 } from './world';

/** Out of the circle within this long, with Kulik right over it (s). */
export const NET_OVER = 2.5;
/** A button goes this long after she starts on a pasty (s). */
export const BUTTON_AFTER = 2;
/** Krull holds her up this long when he sees lunch coming, and will not again for this long after (s). */
export const LIFT = { hold: 8, rest: 14 } as const;
/** Mrs Pascoe has another on the sill this long after the last went (s). */
export const NEXT_PASTY = 15;
/** A gull with lunch is somebody's business this near (m). */
export const LUNCH_SEEN = 16;
/** Set lunch down this near the dog and she will have it (m): inside what she smells on the ground. */
export const LUNCH_NEAR = 7;
/** Lunch set down and not yet eaten is waited for this long (s), then it may be fetched back. */
export const LAID_FOR = 12;
/** Further from the marker than this the prompt says where in the harbour it is; nearer, how to come down at it (m). */
export const LONG_WAY = 480;
/** With the first lunch not yet in the beak by now the wheel comes first, on the way out and on the return (s). */
export const WHEEL_BY = T_MID0 + 15;
export const WHEEL_BY_RETURN = 25;
/**
 * (play10, B-9) With the first button gone by now (s), Mrs Pascoe's lunch comes before the wheel: down the river and back
 * is what mid-river is waited for with, and Krull is still aboard to be stood behind. Later than this it is the wheel
 * first, as it was, and the second lunch at Kingswear.
 */
export const LUNCH_BY = T_MID1 - 195;

export type Stage = 'lunch' | 'feed' | 'laid' | 'wheel' | 'circle' | 'film';

export class CoatPlan {
  /** Buttons still done up. */
  buttons = 2;
  /** When each went (s), and how often Krull has seen lunch coming. */
  readonly partedAt: number[] = [];
  lifts = 0;
  /** The skipper's pasty, the one on the sill, and the next off the tray. */
  readonly lunches: Item[];
  private readonly tray: Item;
  private counted: Item | undefined;
  private liftUntil = -1;
  private liftRest = -1;
  private sillBare = 0;
  private laid: Item | undefined;
  private laidAt = -100;

  constructor(
    private readonly m: Mission5,
    /** The skipper's, aboard the ferry on her starboard paddle box (play10, B-9). */
    readonly skippers: Item,
    tray: Item,
  ) {
    this.tray = tray;
    this.lunches = [skippers, m.pasty, tray];
  }

  get open(): boolean {
    return this.buttons <= 0;
  }

  /** Is this lunch (a pasty)? A crust is not. */
  isLunch(it: Item | undefined): boolean {
    return !!it && this.lunches.includes(it);
  }

  /** The canister is in reach: the coat open, the exchange made, and she stands still. */
  reachable(): boolean {
    const dog = this.m.watch.dog;
    return this.open && this.m.exchanged && (dog.reachable() || (dog.doing === 'heel' && this.stillFor > 0.15));
  }

  // ------------------------------------------------------------------ each step

  tick(dt: number): void {
    const m = this.m;
    const dog = m.watch.dog;
    const t = m.elapsed;
    // Does she stand still? By the ground she covers, on the deck or ashore: `moving` is also said of a dog at heel who
    // is a rounding error short of her place, and an open coat was then out of reach for good.
    const v = m.watch.krullAboard ? m.ferry.vel : { e: 0, n: 0 };
    const went = Math.hypot(dog.pos.e - this.dogWas.e - v.e * dt, dog.pos.n - this.dogWas.n - v.n * dt);
    this.stillFor = went < 0.15 * dt ? this.stillFor + dt : 0;
    this.dogWas = { e: dog.pos.e, n: dog.pos.n };
    // A button, a little after she starts; a crust parts nothing.
    const eating = dog.doing === 'eat' ? dog.food : undefined;
    if (!eating) this.counted = undefined;
    else if (eating !== this.counted && EAT_TIME - dog.eatLeft >= BUTTON_AFTER) {
      this.counted = eating;
      if (this.isLunch(eating)) this.part();
      else if (this.buttons > 0) m.toast(this.words('crust'), 'info');
    }
    // Lunch as last set down: hers for a while.
    if (this.isLunch(m.beak)) {
      this.laid = m.beak;
      this.laidAt = t;
    }
    if (this.buttons === 1 && !m.exchanged && t < LUNCH_BY) this.fetching = true;
    this.restock(dt);
    this.lift(t);
  }

  private part(): void {
    if (this.buttons <= 0) return;
    const m = this.m;
    this.buttons--;
    this.partedAt.push(m.elapsed);
    m.sfx('bonk', m.watch.dog.pos, -4, 1.7);
    if (this.buttons > 0) {
      m.toast(this.words('button'), 'good');
      m.beatOnce('m5.second.button');
    } else {
      m.toast(this.words('buttons'), 'good');
      m.completeObjective('coat');
      if (m.exchanged) m.setObjective('film', 'active');
      m.beatOnce('m5.second.buttons');
      m.watch.krull.say(secondBark('m5', 'krull', 'button'), 4);
    }
  }

  /** Mrs Pascoe puts another out, while there is a button to part. */
  private restock(dt: number): void {
    const m = this.m;
    const sill = [m.pasty, this.tray];
    if (this.open || sill.some((x) => x.state === ItemState.Placed && dist(x.pos, m.pasty.home.pos) < 1)) {
      this.sillBare = 0;
      return;
    }
    this.sillBare += dt;
    if (this.sillBare < NEXT_PASTY) return;
    const gone = sill.find((x) => x.state === ItemState.Consumed || x.state === ItemState.Taken || (x.state === ItemState.Loose && (x.onWater || dist2d(x.pos, m.watch.dog.pos) > 120)));
    if (!gone) return;
    gone.locked = false;
    gone.placeHome();
    this.sillBare = 0;
  }

  /** Krull has seen lunch coming: up she goes, and down again when his arms have had enough. */
  private lift(t: number): void {
    const m = this.m;
    const w = m.watch;
    const dog = w.dog;
    const k = w.krull;
    if (this.liftUntil >= 0) {
      if (t < this.liftUntil && k.state === GuardState.Distracted) return;
      this.liftUntil = -1;
      this.liftRest = t + LIFT.rest;
      if (dog.doing === 'carried' && !w.lockdown) {
        dog.release();
        dog.pos = v3(k.pos.e + 0.5, k.pos.n, m.standAt(k.pos.e + 0.5, k.pos.n) ?? k.pos.h);
      }
      return;
    }
    const wary = k.state === GuardState.Suspicious || k.state === GuardState.Alert;
    if (!wary || t < this.liftRest || !this.isLunch(m.beak) || !k.seesGull || !w.onLead || w.lockdown) return;
    if (dog.doing !== 'heel' && dog.doing !== 'pull') return;
    this.liftUntil = t + LIFT.hold;
    k.say(secondBark('m5', 'krull', 'lunch', this.lifts % 2), 3);
    this.lifts++;
    dog.hold('carried');
    // He stands where he is with her: he does not go off after a gull with eleven kilos of dachshund.
    k.distractions['lunch'] = [{ yaw: Math.atan2(m.gull.pos.e - k.pos.e, m.gull.pos.n - k.pos.n), anim: 'outrage', wait: LIFT.hold }];
    k.startDistraction('lunch');
    m.beatOnce('m5.second.lifted');
  }

  /** She barks in German, and nobody listens to her: not to the first, at lunch in a beak. The next turns heads. */
  barkHeeded(): boolean {
    const t = this.m.elapsed;
    const fresh = t - this.lastBark > BARK_EVERY * 2;
    this.lastBark = t;
    return !fresh;
  }
  private lastBark = -100;
  private dogWas = { e: 0, n: 0 };
  private stillFor = 0;

  /** Lunch lies on her own level near the dog Borovsky is holding: he lets her go to it. */
  lunchAtHand(): boolean {
    const dog = this.m.watch.dog;
    return this.lunches.some((x) => this.lies(x) && !x.locked && dist2d(x.pos, dog.pos) < LUNCH_NEAR && Math.abs(x.pos.h - dog.pos.h) < REACH);
  }

  private lies(x: Item): boolean {
    return x.state === ItemState.Loose && !x.onWater && !x.vel.e && !x.vel.n && !x.vel.h;
  }

  // ------------------------------------------------------------------ the plan: the marker and the prompt

  /** Lunch is down and she is at it, or will be. */
  private atLunch(): boolean {
    const dog = this.m.watch.dog;
    if (dog.doing === 'eat') return this.isLunch(dog.food) && dog.food !== this.counted;
    const it = this.laid;
    return !!it && !this.m.beak && it.state === ItemState.Loose && !it.onWater && this.m.elapsed - this.laidAt < LAID_FOR + (dog.doing === 'carried' ? LIFT.hold : 0) && dist2d(it.pos, dog.pos) < NOSE.ground - 2 && Math.abs(it.pos.h - dog.pos.h) < REACH + 0.5;
  }

  /** (play10, B-9) Off for the second lunch before mid-river: once gone for it is gone for, unless it could not be back in time. */
  private fetching = false;

  stage(): Stage {
    const m = this.m;
    const t = m.elapsed;
    if (m.beak === m.wheel) return 'circle';
    if (this.isLunch(m.beak) && !this.open) return 'feed';
    if (!this.open && this.atLunch()) return 'laid';
    if (!m.exchanged) {
      if (this.open) return 'wheel';
      if (m.second) return t > m.watch.returnAt + WHEEL_BY_RETURN ? 'wheel' : 'lunch';
      if (this.buttons < 2) return t < (this.fetching ? T_MID1 - 60 : LUNCH_BY) ? 'lunch' : 'wheel';
      return t > WHEEL_BY ? 'wheel' : 'lunch';
    }
    return this.open ? 'film' : 'lunch';
  }

  /** The pasty to fetch: the nearest that can be had. */
  next(): Item | undefined {
    const g = this.m.gull.pos;
    let best: Item | undefined;
    for (const x of this.lunches) if (x.isGrabbable() && !x.onWater && (!best || dist(x.pos, g) < dist(best.pos, g))) best = x;
    return best;
  }

  /** Where to come down with lunch: by the dog, on the side away from her master's eyes; under her in his arms. */
  feedAt(): V3 {
    const m = this.m;
    const dog = m.watch.dog;
    const k = m.watch.krull;
    const y = k.bodyYaw;
    const foot = (e: number, n: number) => {
      const h = m.standAt(e, n, true);
      return h !== undefined && Math.abs(h - k.pos.h) < 0.6 ? v3(e, n, h) : undefined;
    };
    // Off his round (he has seen lunch, or heard something), or the gull already beside them: here will do.
    const g = m.gull.pos;
    const flat = dist2d(g, k.pos);
    if (k.state !== GuardState.Routine && k.state !== GuardState.Return && flat > 0.5 && !k.isBusy()) {
      const p = foot(k.pos.e + ((g.e - k.pos.e) / flat) * 2.4, k.pos.n + ((g.n - k.pos.n) / flat) * 2.4);
      if (p) return p;
    }
    for (const [back, side] of [[2.6, 0.8], [2.6, -0.8], [2, 2], [1.4, 0.8]] as const) {
      const p = foot(k.pos.e - Math.sin(y) * back + Math.cos(y) * side, k.pos.n - Math.cos(y) * back - Math.sin(y) * side);
      if (p) return p;
    }
    return v3(dog.pos.e, dog.pos.n, k.pos.h);
  }

  mark(): V3 | undefined {
    const m = this.m;
    switch (this.stage()) {
      case 'circle':
        return m.circle.pos;
      case 'wheel':
        return m.wheel.isGrabbable() ? m.wheel.pos : undefined;
      case 'feed':
        return this.feedAt();
      case 'laid':
        return m.watch.dog.pos;
      case 'film':
        return m.film.state === ItemState.Placed ? m.film.pos : undefined;
      default:
        return (this.next() ?? m.pasty).pos;
    }
  }

  /** The order the marker belongs to. */
  order(): string {
    const s = this.stage();
    return s === 'wheel' ? 'wheel' : s === 'circle' ? 'circle' : s === 'film' ? 'film' : 'coat';
  }

  private words(k: string): string {
    return secondOf('m5')!.toasts![k]!;
  }

  /** What to do next; undefined where the file's own prompt (the wheel, the circle, the film in reach) says it better. */
  prompt(): string | undefined {
    const m = this.m;
    const g = m.gull;
    const air = g.isAirborne();
    const w = (k: string) => this.words(k);
    switch (this.stage()) {
      case 'circle':
        return undefined;
      case 'wheel':
        if (!air && dist2d(g.pos, m.wheel.pos) < 9 && Math.abs(g.pos.h - m.wheel.pos.h) < 1.5) return w('wheelHere');
        return w(air ? 'wheelNextAir' : 'wheelNext');
      case 'feed': {
        const up = m.watch.dog.doing === 'carried';
        const p = this.feedAt();
        if (!air && g.mode === Mode.Ground && Math.min(dist2d(g.pos, m.watch.dog.pos), dist2d(g.pos, p)) < LUNCH_NEAR - 1 && Math.abs(g.pos.h - RADIUS - p.h) < REACH) return w(up ? 'feedLifted' : 'feedHere');
        if (air && dist2d(g.pos, p) > LONG_WAY) return w(m.watch.krullAboard ? 'feedFar' : 'feedFarAshore');
        return w(air ? (up ? 'feedLiftedAir' : 'feedAir') : 'feed');
      }
      case 'laid':
        return w(m.watch.dog.doing === 'eat' ? 'eating' : 'smelt');
      case 'film':
        if (!air && dist2d(g.pos, m.film.pos) < 9 && Math.abs(g.pos.h - m.film.pos.h) < 1.2) return w('openHere');
        return w(air ? 'openAir' : 'open');
      default: {
        const it = this.next();
        const k = !it || (it.state === ItemState.Placed && it !== this.skippers) ? 'sillPasty' : it.state === ItemState.Placed ? 'skipperPasty' : 'loosePasty';
        if (air && k !== 'loosePasty' && dist2d(g.pos, (it ?? m.pasty).pos) > LONG_WAY) return w(`${k}Far`);
        return w(air ? `${k}Air` : k);
      }
    }
  }

  /** The landing assist comes down where lunch, or a pasty lying about, wants the gull. */
  landing(from: V3, angleTo: (q: V3) => number, maxDist: number, maxAngleDeg: number): Perch | undefined {
    const s = this.stage();
    if (s !== 'feed') return undefined;
    const at = this.feedAt();
    if (dist(from, at) > maxDist || angleTo(at) > maxAngleDeg) return undefined;
    return { id: 'drop:lunch', name: 'Behind Krull', hint: '', pos: at };
  }
}

/** How noteworthy a gull with lunch is, to Krull and to the party (who were only told): 0 beyond LUNCH_SEEN. */
export const lunchNoted = (m: Mission, d: number, krull: boolean): number => (m.beak?.isFood && d < LUNCH_SEEN ? (krull ? 0.8 : 0.5) : 0);
