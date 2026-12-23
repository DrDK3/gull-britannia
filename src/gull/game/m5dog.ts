/**
 * Comrade Coco, Kapitänleutnant Krull's dachshund: File 5's new archetype, a watcher who cannot watch.
 *
 * - She cannot look up more than 10° above the level, and cannot climb: a gull on a rail or a box is beyond her.
 * - She smells food in a beak at 8 m and food on the ground at 15 m, and goes for it wherever she can walk, dragging
 *   her master on the lead, barking. A bark turns the heads of the people near her to where she points (the mission
 *   makes them look). She ignores a gull with nothing to eat.
 * - Food on the ground that she can reach, she eats; while she eats she will not come, and her collar is within reach.
 * - On the lead she walks at heel; let off it (her master has a coat to clean) she noses about where she was.
 *
 * Her collar carries the week's post to Rostock in a canister (the mission's item): it can be taken only while she
 * stands still for it (eating, held, let off the lead, or up in her master's arms).
 *
 * DOM-free and deterministic.
 */
import { ItemState, type Item } from './items';
import { dist, dist2d, v3, type V3 } from './world';

/** What she smells at, and how far (m); how far her eyes go above the level (degrees). */
export const NOSE = { beak: 8, ground: 15 } as const;
export const DOG_GAZE_DEG = 10;
/** The lead (m), her paces (m/s), how long she eats (s), how often she barks while she wants something (s). */
export const LEAD = 2.2;
export const TROT = 1.5;
export const PULL = 1.25;
export const EAT_TIME = 12;
export const BARK_EVERY = 2.6;
/** Her walk's phase to the metre (rad): the drawing works her stride from it (view/dachshund.ts). */
export const PHASE_PER_M = 9;
/** The highest step he manages (m), and how far above the deck a gull is out of his reach (m). */
export const DOG_STEP = 0.5;
export const REACH = 0.7;

export type DogDoing = 'heel' | 'pull' | 'food' | 'eat' | 'loose' | 'held' | 'carried' | 'gone';

/** What the dog needs from the mission each step. */
export interface DogContext {
  /** His master: where he is, and which way he faces (rad). */
  handler: V3;
  handlerYaw: number;
  /** On the lead (else loose, or held or carried by someone: `doing` says). */
  onLead: boolean;
  /** Food in the gull's beak, and where the gull is. */
  beakFood: boolean;
  gull: V3;
  /** Food lying about. */
  items: readonly Item[];
  /** Where he can stand at (e, n): the deck's height, or the ground's; undefined if he cannot (water, a wall). */
  stand(e: number, n: number): number | undefined;
}

/** What happened in a step, for the mission to answer. */
export interface DogEvents {
  /** He barked, pointing at this. */
  bark?: V3;
  /** He has started on some food, or finished it. */
  ate?: Item;
  eating?: Item;
  /** He smelt food in the beak (this step, for the first time in a while). */
  smelt?: boolean;
  /** He is pulling on the lead hard enough to drag his master this far towards him (m). */
  drag?: V3;
}

export class Dog {
  pos: V3;
  yaw = 0;
  /** Walk cycle (rad), and whether he is moving. */
  phase = 0;
  moving = false;
  doing: DogDoing = 'heel';
  /** Seconds left of a bark (the pose), of eating, of being let off the lead. */
  barkT = 0;
  eatLeft = 0;
  looseLeft = 0;
  /** What he is going for, or eating. */
  food: Item | undefined;
  /** Times he has barked; seconds he has smelt the beak in all. */
  barks = 0;
  smelling = 0;
  private barkCd = 0;
  private sniffT = 0;
  /** Food he could not get at (a wall, the water in the way): he gives it up for a while. */
  private readonly given = new Map<Item, number>();
  private stuck = 0;
  private clock = 0;
  private looseAt: V3 = v3();

  constructor(pos: V3) {
    this.pos = { ...pos };
  }

  /** Where his collar is, with the canister on it. */
  collar(): V3 {
    if (this.doing === 'carried') return v3(this.pos.e, this.pos.n, this.pos.h + 0.12);
    return v3(this.pos.e + Math.sin(this.yaw) * 0.24, this.pos.n + Math.cos(this.yaw) * 0.24, this.pos.h + 0.3);
  }

  /** His nose (where he smells from). */
  nose(): V3 {
    return v3(this.pos.e + Math.sin(this.yaw) * 0.4, this.pos.n + Math.cos(this.yaw) * 0.4, this.pos.h + 0.25);
  }

  /** He stands still for his collar to be reached: eating, held, loose, or up in someone's arms. */
  reachable(): boolean {
    return this.doing === 'eat' || this.doing === 'held' || this.doing === 'carried' || (this.doing === 'loose' && !this.moving);
  }

  /** Would he see a thing at `p`? Not above 10° over the level, and not far (he is a dog). */
  sees(p: V3): boolean {
    const eye = v3(this.pos.e, this.pos.n, this.pos.h + 0.3);
    const flat = dist2d(eye, p);
    if (flat > 14) return false;
    return (Math.atan2(p.h - eye.h, Math.max(flat, 0.05)) * 180) / Math.PI <= DOG_GAZE_DEG;
  }

  /** Let off the lead for a while, where he is. */
  unclip(seconds: number): void {
    this.doing = 'loose';
    this.looseLeft = seconds;
    this.looseAt = { ...this.pos };
  }

  /** Held still by someone (Borovsky at the gate), or picked up (Krull), or gone (on the train); and let go again. */
  hold(how: 'held' | 'carried' | 'gone'): void {
    this.doing = how;
    this.moving = false;
  }

  release(): void {
    this.doing = 'heel';
  }

  /** Carried by something that moves (the ferry): he and where he was let off go with it. */
  carry(d: V3): void {
    this.pos = v3(this.pos.e + d.e, this.pos.n + d.n, this.pos.h + d.h);
    this.looseAt = v3(this.looseAt.e + d.e, this.looseAt.n + d.n, this.looseAt.h + d.h);
  }

  /** One step. */
  update(dt: number, ctx: DogContext): DogEvents {
    const ev: DogEvents = {};
    this.clock += dt;
    this.barkT = Math.max(0, this.barkT - dt);
    this.barkCd = Math.max(0, this.barkCd - dt);
    this.moving = false;
    if (this.doing === 'held' || this.doing === 'carried' || this.doing === 'gone') return ev;
    if (this.doing === 'eat') {
      this.eatLeft -= dt;
      const f = this.food;
      if (!f || f.state !== ItemState.Placed) {
        // Taken from under his nose: he has nothing to eat.
        this.food = undefined;
        this.doing = ctx.onLead ? 'heel' : 'loose';
      } else if (this.eatLeft <= 0) {
        f.consume();
        ev.ate = f;
        this.food = undefined;
        this.doing = ctx.onLead ? 'heel' : 'loose';
      }
      return ev;
    }
    // Food on the ground he can get at: he goes for it.
    const ground = this.groundFood(ctx);
    if (ground) {
      this.doing = 'food';
      this.food = ground;
      if (dist2d(this.pos, ground.pos) < 0.45) {
        this.doing = 'eat';
        this.eatLeft = EAT_TIME;
        // He is eating it: nobody else is taking it now.
        ground.state = ItemState.Placed;
        ground.locked = true;
        ground.vel = v3();
        ev.eating = ground;
        return ev;
      }
      this.walk(dt, ground.pos, PULL, 0.3, ctx);
      this.wantBark(ev, ground.pos);
      // No way through to it: after a while he gives it up (and his master is not dragged for ever).
      this.stuck = this.moving ? 0 : this.stuck + dt;
      if (this.stuck > 2.5) {
        this.given.set(ground, this.clock + 30);
        this.stuck = 0;
      }
    } else if (ctx.beakFood && dist(this.nose(), ctx.gull) < NOSE.beak) {
      // Food in the beak: he follows it as far as he can walk, and barks at it.
      if (this.smelling === 0) ev.smelt = true;
      this.smelling += dt;
      this.doing = 'pull';
      this.food = undefined;
      const up = ctx.gull.h - (this.pos.h + 0.3);
      this.walk(dt, ctx.gull, PULL, up > REACH ? 0.6 : 0.8, ctx);
      this.wantBark(ev, ctx.gull);
    } else if (this.doing === 'loose' || this.looseLeft > 0) {
      this.food = undefined;
      this.looseLeft -= dt;
      if (this.looseLeft <= 0 && ctx.onLead) this.doing = 'heel';
      else {
        this.doing = 'loose';
        // Nose down, a few steps this way and that about where he was let off.
        this.sniffT += dt;
        const a = this.sniffT * 0.45;
        const to = v3(this.looseAt.e + Math.sin(a) * 1.6, this.looseAt.n + Math.cos(a * 1.3) * 1.2, this.looseAt.h);
        this.walk(dt, to, 0.7, 0.25, ctx);
      }
    } else {
      this.food = undefined;
      this.doing = 'heel';
      // At heel: a little behind and to the right of his master.
      const y = ctx.handlerYaw;
      const heel = v3(ctx.handler.e + Math.cos(y) * 0.55 - Math.sin(y) * 0.25, ctx.handler.n - Math.sin(y) * 0.55 - Math.cos(y) * 0.25, ctx.handler.h);
      this.walk(dt, heel, TROT, 0.25, ctx);
      if (!this.moving) this.yaw = turnTo(this.yaw, y, dt * 3);
    }
    if (!(ctx.beakFood && dist(this.nose(), ctx.gull) < NOSE.beak)) this.smelling = 0;
    // The lead: pulling, he drags his master; otherwise his master keeps him close.
    if (ctx.onLead) {
      const d = dist2d(this.pos, ctx.handler);
      if (d > LEAD) {
        const k = (d - LEAD) / d;
        const de = (this.pos.e - ctx.handler.e) * k;
        const dn = (this.pos.n - ctx.handler.n) * k;
        if (this.doing === 'pull' || this.doing === 'food') ev.drag = v3(de, dn, 0);
        else {
          const h = ctx.stand(this.pos.e - de, this.pos.n - dn);
          this.pos = v3(this.pos.e - de, this.pos.n - dn, h ?? this.pos.h);
        }
      }
    }
    return ev;
  }

  /** The nearest food on the ground within his nose and his reach (at his own level, where he can walk). */
  private groundFood(ctx: DogContext): Item | undefined {
    let best: Item | undefined;
    let bd: number = NOSE.ground;
    for (const it of ctx.items) {
      if (!it.isFood || it.locked || (this.given.get(it) ?? -1) > this.clock) continue;
      const lying = it.state === ItemState.Loose ? !it.onWater && !it.vel.e && !it.vel.n && !it.vel.h : it.state === ItemState.Placed && it === this.food;
      if (!lying) continue;
      if (Math.abs(it.pos.h - this.pos.h) > REACH) continue;
      const d = dist(it.pos, this.pos);
      if (d < bd && ctx.stand(it.pos.e, it.pos.n) !== undefined) {
        bd = d;
        best = it;
      }
    }
    return best;
  }

  private wantBark(ev: DogEvents, at: V3): void {
    if (this.barkCd > 0) return;
    this.barkCd = BARK_EVERY;
    this.barkT = 0.6;
    this.barks++;
    ev.bark = { ...at };
  }

  /** Trot towards `to`, stopping `short` of it, where he can walk: a wall or the water stops him. */
  private walk(dt: number, to: V3, speed: number, short: number, ctx: DogContext): void {
    const de = to.e - this.pos.e;
    const dn = to.n - this.pos.n;
    const d = Math.hypot(de, dn);
    if (d > 0.05) this.yaw = turnTo(this.yaw, Math.atan2(de, dn), dt * 8);
    if (d <= short) return;
    const step = Math.min(speed * dt, d - short);
    const e = this.pos.e + (de / d) * step;
    const n = this.pos.n + (dn / d) * step;
    const h = ctx.stand(e, n);
    if (h === undefined || Math.abs(h - this.pos.h) > DOG_STEP) return;
    this.pos = v3(e, n, h);
    this.moving = true;
    this.phase += dt * speed * PHASE_PER_M;
  }
}

function turnTo(a: number, b: number, k: number): number {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * Math.min(1, k);
}
