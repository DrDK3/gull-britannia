/**
 * What the wildlife of the Dart does (agent fauna, O-113): one `Wild` a creature, moved by its species' habit
 * (wildlifePlan.ts TRAITS). Every draw is from the creature's own stream, seeded by its haunt's place.
 *
 * - `perch`: stands at a spot of its haunt, potters about it, and goes to another now and then, or at once when the gull
 *   comes too near; on its way it keeps over what is drawn.
 * - `wheel`: goes round in the air, and gives way to the gull (the gannet dives from there).
 * - `swim`: goes about on the water as it is now, and dives if it is a diver.
 * - `graze`: stands and grazes, walks a few metres, looks at the gull. Its mover is solid (WildBeasts).
 * - `bolt`: feeds on the ground and goes to ground when the gull comes (the hedgehog rolls up).
 * - `cat`: sleeps, sits, washes, watches a gull; stalks one on its feet, and springs.
 */
import { inBank, type Bank } from './banks';
import { Rng } from './rng';
import type { Creature, GullAge, WildlifeContext } from './wildlife';
import { TRAITS, type Footing, type Haunt, type Trait } from './wildlifePlan';
import { insideSolid2d, lerpAngle, v3, wrapAngle, type ScenerySolid, type V3, type World } from './world';

/** A seed from a place and a name (as src/render/period/streams.ts placeRng: to the centimetre). */
export function placeSeed(what: string, e: number, n: number, k = 0): number {
  let x = 2166136261;
  for (let i = 0; i < what.length; i++) x = Math.imul(x ^ what.charCodeAt(i), 16777619);
  for (const v of [Math.round(e * 100), Math.round(n * 100), k]) x = Math.imul(x ^ v, 16777619) ^ (x >>> 13);
  return x >>> 0;
}

/** The cat's spring: from this far off (m), how long it takes (s), how near it must come for the swipe to tell (m). */
export const CAT_SPRING_M = 1.9;
export const CAT_SPRING_S = 0.28;
export const CAT_SWIPE_M = 1;
/** It watches a gull within this (m), and stalks one on its feet within `shy` of its trait. */
export const CAT_WATCH_M = 24;
/** After a spring it wants nothing more to do with gulls for this long (s). */
export const CAT_REST_S = 45;
/** The shove a swipe gives (m/s along, m/s up): a townsperson's shoo. */
export const CAT_PUSH = { out: 2, up: 3.2 } as const;

/** What a creature may ask and say in a step. */
export interface WildContext extends WildlifeContext {
  dt: number;
  /** Nowhere near the gull: it bides its time where it is. */
  far: boolean;
  /** The movers' things that no animal stays by: dogs, and the tank (each a place and how near it may come, m). */
  fears: readonly { pos: V3; r: number }[];
  /** A cat may stalk here (not in a lesson, nor near a file's own things). */
  mayStalk(p: V3): boolean;
  /** The one cat that is after the gull, if any. */
  hunter?: Wild;
  shove(push: V3): void;
}

const near: ScenerySolid[] = [];

/** What is under a point: the height a small thing stands at, or undefined where it cannot stand (a solid in the way, water, a step). */
export function footing(w: World, e: number, n: number, room = 0.3, steep = 0.16): number | undefined {
  const f = w.footAt(e, n);
  if (w.waterLevel > f - 0.03 && w.tideReaches(e, n)) return undefined;
  for (const d of [-0.18, 0.18]) if (Math.abs(w.footAt(e + d, n) - f) > steep || Math.abs(w.footAt(e, n + d) - f) > steep) return undefined;
  if (blocked(w, e, n, f, room)) return undefined;
  return f;
}

/** A solid (a car, a person, a post) stands at (e, n) within `room`, at the height of something that stood there. */
export function blocked(w: World, e: number, n: number, h: number, room = 0.3): boolean {
  near.length = 0;
  for (const s of w.sceneryNear(e, n, room, near)) if (s.h1 > h + 0.04 && s.h0 < h + 0.5 && reaches(s, e, n, room)) return true;
  for (const s of w.postsNear(e, n, room)) if (s.h1 > h + 0.04 && Math.hypot(s.e - e, s.n - n) < s.r + room) return true;
  for (const s of w.solids) if (s.h1 > h + 0.04 && s.h0 < h + 0.5 && Math.abs(s.e - e) < 40 && Math.abs(s.n - n) < 40 && reaches(s, e, n, room)) return true;
  return false;
}

function reaches(s: { kind: string; e: number; n: number }, e: number, n: number, room: number): boolean {
  if (s.kind === 'cyl') return Math.hypot(s.e - e, s.n - n) < (s as { r: number } & typeof s).r + room;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    if (insideSolid2d(s as never, e + Math.sin(a) * room, n + Math.cos(a) * room)) return true;
  }
  return insideSolid2d(s as never, e, n);
}

/** A spot of a haunt for its footing, or undefined: tried from the haunt's own stream. */
export function findSpot(w: World, h: Haunt, rng: Rng, taken: readonly V3[], apart: number, clear: (p: V3) => boolean): V3 | undefined {
  let best: V3 | undefined;
  let tries = 260;
  let found = 0;
  while (tries-- > 0) {
    const a = rng.next() * Math.PI * 2;
    const r = h.r * Math.sqrt(rng.next());
    const e = h.e + Math.sin(a) * r;
    const n = h.n + Math.cos(a) * r;
    if (taken.some((t) => Math.hypot(t.e - e, t.n - n) < apart)) continue;
    const hh = spotHeight(w, h.on, e, n, h);
    if (hh === undefined) continue;
    const p = v3(e, n, hh);
    if (!clear(p)) continue;
    if (h.on !== 'roof' && h.on !== 'mark') return p;
    if (!best || p.h > best.h) best = p;
    if (++found >= 7) break;
  }
  return best;
}

/** How far each way a 'deck' is the same top (m): a cat's length. */
export const DECK_ROOM_M = 0.5;

/** The top of the scenery's fixed solids over a point (a ship's deck, a float, a gun), or -Infinity. */
export function solidTop(w: World, e: number, n: number): number {
  near.length = 0;
  let top = -Infinity;
  for (const s of w.sceneryNear(e, n, 0, near)) if (!s.mover && insideSolid2d(s, e, n)) top = Math.max(top, s.h1);
  return top;
}

/** (fauna2) Nothing over this is the shore's (m ODN): a wharf's top, the crown of a tree that hangs over the water. */
const MUD_TOP_ODN = 3;

function spotHeight(w: World, on: Footing, e: number, n: number, h: Haunt): number | undefined {
  if (on === 'air') return h.odn ? h.up! : Math.max(w.cellTop(e, n), w.waterLevel) + (h.up ?? 10);
  if (on === 'water') return w.isWater(e, n) && w.footAt(e, n) < w.waterLevel - 0.35 && !blocked(w, e, n, w.waterLevel, 0.8) ? w.waterLevel : undefined;
  if (on === 'deck') {
    // As much of one thing as a cat is long, each way, and nothing standing on it: a deck, a turret's roof, not a barrel.
    const top = solidTop(w, e, n);
    if (!(top > w.waterLevel + 0.6 && top < w.waterLevel + 14 && w.footAt(e, n) < w.waterLevel)) return undefined;
    for (let k = 0; k < 8; k++) if (Math.abs(solidTop(w, e + Math.sin((k * Math.PI) / 4) * DECK_ROOM_M, n + Math.cos((k * Math.PI) / 4) * DECK_ROOM_M) - top) > 0.06) return undefined;
    return blocked(w, e, n, top, 0.3) ? undefined : top;
  }
  if (on === 'mark') {
    // The top of something afloat or a post, over the water: level, and not a person's or a moored boat's (they move).
    let top = solidTop(w, e, n);
    for (const s of w.postsNear(e, n, 0.4)) if (Math.hypot(s.e - e, s.n - n) < s.r + 0.3) top = Math.max(top, s.h1);
    return top > w.waterLevel + 0.6 && top < w.waterLevel + 14 && w.footAt(e, n) < w.waterLevel ? top : undefined;
  }
  const f = footing(w, e, n, 0.3, on === 'roof' ? 0.26 : 0.16);
  if (f === undefined) return undefined;
  if (on === 'mud') return w.tideReaches(e, n) && f < MUD_TOP_ODN && f > -1.5 && wet(w, e, n, 9) ? f : undefined;
  // Over the bare ground there, by the haunt's own plane of it.
  if (!h.g) return undefined;
  const up = f - (h.g[0] + h.g[1] * (e - h.e) + h.g[2] * (n - h.n));
  if (on === 'roof') return up > 2.6 ? f : undefined;
  if (on === 'ground') return Math.abs(up) < 0.9 && (f > w.waterLevel + 0.3 || !w.tideReaches(e, n)) ? f : undefined;
  let low = Infinity;
  for (let k = 0; k < 8; k++) low = Math.min(low, w.footAt(e + Math.sin((k * Math.PI) / 4) * 0.9, n + Math.cos((k * Math.PI) / 4) * 0.9));
  return f - low > 0.45 && f - low < 4.2 && up > -1 && up < 4 ? f : undefined;
}

/** What stands on something afloat, which is in no grid: it has no ground to walk on. */
const afloat = (on: Footing) => on === 'mark' || on === 'deck';

/** Water within `r` of (e, n). */
function wet(w: World, e: number, n: number, r: number): boolean {
  for (let k = 0; k < 8; k++) if (w.isWater(e + Math.sin((k * Math.PI) / 4) * r, n + Math.cos((k * Math.PI) / 4) * r)) return true;
  return false;
}

export class Wild implements Creature {
  readonly species: string;
  pos: V3;
  yaw: number;
  state: string;
  phase: number;
  size: number;
  seen = true;
  readonly look: number;
  age?: GullAge;
  head = 0;
  pitch = 0;
  bank = 0;
  beat = 0;
  /** The haunt's spots (shared by all of it), and which this one has or is going to. */
  spot: number;
  readonly trait: Trait;
  /** What a grazing beast is solid by (WildBeasts places it). */
  readonly rng: Rng;
  private t = 0;
  private wait: number;
  private from = v3();
  private to = v3();
  private dur = 1;
  private bump = 0;
  private a = 0;
  private turn: number;
  private readonly away = v3();
  private dir = 0;
  private rest = 0;
  home: V3;
  private walking = false;

  constructor(
    readonly id: string,
    readonly haunt: Haunt,
    readonly spots: readonly V3[],
    k: number,
    size: number,
    readonly used: Set<number>,
    seed: number,
  ) {
    this.species = haunt.species;
    this.trait = TRAITS[haunt.species]!;
    this.rng = new Rng(placeSeed(haunt.species, haunt.e, haunt.n, k * 131 + seed));
    const own = new Rng(placeSeed(haunt.species, haunt.e, haunt.n, k));
    this.look = own.next();
    this.size = size * (0.94 + 0.12 * own.next());
    this.spot = k % spots.length;
    used.add(this.spot);
    this.pos = { ...spots[this.spot]! };
    this.home = { ...this.pos };
    this.yaw = own.next() * Math.PI * 2;
    this.phase = own.next();
    this.wait = this.rng.range(...this.trait.stay) * this.rng.next();
    this.turn = own.next() < 0.5 ? -1 : 1;
    this.a = own.next() * Math.PI * 2;
    this.dir = this.yaw;
    this.state = this.trait.habit === 'wheel' ? 'flying' : this.trait.habit === 'swim' ? 'swimming' : this.trait.habit === 'cat' ? (own.next() < 0.4 ? 'sleeping' : 'sitting') : (this.trait.idle ?? 'perched');
    if (this.trait.habit === 'graze') this.state = 'grazing';
  }

  step(w: World, c: WildContext): void {
    const g = c.gull;
    const dg = Math.hypot(g.pos.e - this.pos.e, g.pos.n - this.pos.n, g.pos.h - this.pos.h);
    switch (this.trait.habit) {
      case 'perch': return this.perch(w, c, dg);
      case 'wheel': return this.wheel(w, c, dg);
      case 'swim': return this.swim(w, c, dg);
      case 'graze': return this.graze(w, c, dg);
      case 'bolt': return this.bolt(w, c, dg);
      case 'cat': return this.cat(w, c, dg);
    }
  }

  // ------------------------------------------------------------------ shared

  /** Turn towards a heading, at a rate. */
  private face(yaw: number, dt: number, rate = 5): void {
    this.yaw = lerpAngle(this.yaw, yaw, Math.min(1, dt * rate));
  }

  /** Is anything it will not stay by near it? */
  private afraid(c: WildContext): V3 | undefined {
    for (const f of c.fears) if (Math.hypot(f.pos.e - this.pos.e, f.pos.n - this.pos.n) < f.r && Math.abs(f.pos.h - this.pos.h) < 6) return f.pos;
    return undefined;
  }

  /** Walk towards `to` at `v`: false once there, or where the footing will not have it. */
  private walkTo(w: World, dt: number, v: number, stepUp = 0.3, room = 0.25): boolean {
    const de = this.to.e - this.pos.e;
    const dn = this.to.n - this.pos.n;
    const d = Math.hypot(de, dn);
    if (d < 0.04) return false;
    const s = Math.min(d, v * dt);
    const e = this.pos.e + (de / d) * s;
    const n = this.pos.n + (dn / d) * s;
    const f = footing(w, e, n, room);
    if (f === undefined || Math.abs(f - this.pos.h) > stepUp) return false;
    this.pos.e = e;
    this.pos.n = n;
    this.pos.h = f;
    this.face(Math.atan2(de, dn), dt, 9);
    this.phase += s / Math.max(0.05, this.size * 0.6);
    return true;
  }

  /** Somewhere to potter to, within the trait's roam of its spot. */
  private stroll(): void {
    const a = this.rng.next() * Math.PI * 2;
    const r = (this.trait.roam ?? 1) * Math.sqrt(this.rng.next());
    this.to = v3(this.home.e + Math.sin(a) * r, this.home.n + Math.cos(a) * r, this.home.h);
  }

  // ------------------------------------------------------------------ perch

  private perch(w: World, c: WildContext, dg: number): void {
    const { dt } = c;
    const T = this.trait;
    if (this.state === 'flying') {
      this.t += dt / this.dur;
      const u = Math.min(1, this.t);
      const s = u * u * (3 - 2 * u);
      const pe = this.pos.e;
      const pn = this.pos.n;
      const ph = this.pos.h;
      this.pos.e = this.from.e + (this.to.e - this.from.e) * s;
      this.pos.n = this.from.n + (this.to.n - this.from.n) * s;
      this.pos.h = this.from.h + (this.to.h - this.from.h) * s + this.bump * Math.sin(Math.PI * u);
      const d = Math.hypot(this.pos.e - pe, this.pos.n - pn);
      if (d > 1e-5) this.face(Math.atan2(this.pos.e - pe, this.pos.n - pn), dt, 8);
      this.pitch = Math.atan2(this.pos.h - ph, Math.max(d, 0.02)) * 0.6;
      this.beat = u > 0.8 ? 0.7 : 1;
      this.phase += dt * wingRate(this.size);
      if (u >= 1) this.land(w, c);
      return;
    }
    this.pitch = 0;
    this.beat = this.trait.idle === 'hovering' ? 1 : 0;
    if (this.state === 'hovering') {
      this.phase += dt * wingRate(this.size) * 1.2;
      this.pos.h = this.home.h + 0.25 * Math.sin(this.t);
      this.t += dt;
      this.face(4.2 + 0.2 * Math.sin(this.t * 0.3), dt, 2);
    }
    const g = c.gull;
    const lim = g.onFoot ? T.flush * 0.35 : T.flush;
    const covered = this.haunt.on === 'mud' && w.waterLevel > this.pos.h + 0.05;
    if (dg < lim || covered || (this.haunt.on !== 'air' && this.afraid(c))) return this.fly(w, c, covered ? undefined : g.pos);
    // Round a gull on its feet it shuffles aside, or looks at it.
    if (g.onFoot && dg < T.shy && (T.roam ?? 0) > 0) {
      const a = Math.atan2(this.pos.e - g.pos.e, this.pos.n - g.pos.n);
      this.to = v3(this.pos.e + Math.sin(a) * 0.6, this.pos.n + Math.cos(a) * 0.6, this.pos.h);
      if (this.walkTo(w, dt, (T.walk ?? 0.4) * 2)) {
        this.state = 'walking';
        this.walking = false;
        return;
      }
      if (dg < T.shy * 0.6) return this.fly(w, c, g.pos);
    }
    this.wait -= dt;
    if (this.wait < 0 && !c.far) return this.fly(w, c, undefined);
    if (this.walking) {
      if (!this.walkTo(w, dt, T.walk ?? 0.4) || this.rng.next() < dt * 0.4) this.walking = false;
      this.state = this.walking ? 'walking' : (T.idle ?? 'perched');
    } else {
      if (this.state === 'walking') this.state = T.idle ?? 'perched';
      // Feeding or looking about, as it stands.
      if (this.rng.next() < dt * 0.5) {
        if ((T.roam ?? 0) > 0 && this.haunt.on !== 'roof' && this.rng.next() < 0.6) {
          this.stroll();
          this.walking = true;
        } else this.dir = this.yaw + (this.rng.next() - 0.5) * 1.6;
        if (!T.idle) this.state = (this.haunt.on === 'ground' || this.haunt.on === 'mud') && this.rng.next() < 0.6 ? 'feeding' : 'perched';
      }
      if (this.state !== 'hovering') this.face(this.dir, dt, 1.6);
    }
    this.watch(g.pos, dg, dt, 12);
  }

  /** Turn the head to the gull while it is about. */
  private watch(p: V3, d: number, dt: number, within: number): void {
    const want = d < within ? Math.max(-1.3, Math.min(1.3, wrapAngle(Math.atan2(p.e - this.pos.e, p.n - this.pos.n) - this.yaw))) : 0;
    this.head += (want - this.head) * Math.min(1, dt * 4);
  }

  /** Off to another spot of the haunt: one nobody has, away from `from` if something put it up. */
  private fly(w: World, c: WildContext, from: V3 | undefined): void {
    let best = -1;
    let score = -Infinity;
    for (let k = 0; k < this.spots.length; k++) {
      if (k === this.spot || this.used.has(k)) continue;
      const p = this.spots[k]!;
      if (this.haunt.on === 'mud' && w.waterLevel > p.h - 0.03) continue;
      const dg = Math.hypot(p.e - c.gull.pos.e, p.n - c.gull.pos.n, p.h - c.gull.pos.h);
      if (dg < this.trait.flush + 1) continue;
      const s = this.rng.next() * 6 + (from ? Math.min(30, dg) : 0);
      if (s > score) {
        score = s;
        best = k;
      }
    }
    if (best < 0) {
      // Nowhere to go: up, round, and back to where it was.
      if (!from) {
        this.wait = this.rng.range(...this.trait.stay);
        return;
      }
      best = this.spot;
    }
    this.used.delete(this.spot);
    this.spot = best;
    this.used.add(best);
    const p = this.spots[best]!;
    this.from = { ...this.pos };
    this.to = { ...p };
    this.home = { ...p };
    const d = Math.hypot(p.e - this.pos.e, p.n - this.pos.n);
    // Over whatever is drawn on the way.
    let need = 0.6 + d * 0.06;
    if (best === this.spot && d < 1) need = 5;
    for (let i = 1; i < 10; i++) {
      const u = i / 10;
      const s = u * u * (3 - 2 * u);
      const top = Math.max(w.surfaceAt(this.from.e + (p.e - this.from.e) * s, this.from.n + (p.n - this.from.n) * s).h, w.waterLevel) + 0.8;
      need = Math.max(need, Math.min(60, (top - (this.from.h + (p.h - this.from.h) * s)) / Math.sin(Math.PI * u)));
    }
    this.bump = need;
    this.dur = Math.max(1.2, (d + 1.5 * need) / this.trait.speed);
    this.t = 0;
    this.walking = false;
    this.state = 'flying';
    this.wait = this.rng.range(...this.trait.stay);
  }

  private land(w: World, c: WildContext): void {
    this.pos = { ...this.to };
    this.pitch = 0;
    // Somebody is standing there now, or the gull is: on to the next.
    if (this.haunt.on !== 'air' && !afloat(this.haunt.on) && blocked(w, this.pos.e, this.pos.n, this.pos.h, 0.25)) {
      this.pos.h += 0.4;
      return this.fly(w, c, this.pos);
    }
    this.state = this.trait.idle ?? 'perched';
    this.dir = this.yaw;
    this.t = 0;
  }

  // ------------------------------------------------------------------ on the wing

  private wheel(w: World, c: WildContext, dg: number): void {
    const { dt } = c;
    const T = this.trait;
    if (this.state === 'diving') {
      this.t += dt;
      this.pos.h -= (6 + 16 * this.t) * dt;
      this.pitch = -1.35;
      this.beat = 0;
      if (this.pos.h <= w.waterLevel) {
        this.pos.h = w.waterLevel;
        this.seen = false;
        this.state = 'under';
        this.t = 0;
      }
      return;
    }
    if (this.state === 'under' || this.state === 'swimming') {
      this.t += dt;
      this.pitch = 0;
      this.pos.h = w.waterLevel;
      this.seen = this.t > 2.4;
      this.state = this.seen ? 'swimming' : 'under';
      if (this.t > 5.5) this.state = 'flying';
      return;
    }
    const R = this.haunt.r;
    // Its round: an oval that wanders, on its own clock, so that no two keep the same one.
    this.a += ((this.turn * T.speed) / (R * 0.8)) * dt;
    this.t += dt;
    const breathe = 0.62 + 0.3 * Math.sin(this.t * 0.13 + this.look * 9);
    let e = this.haunt.e + Math.sin(this.a) * R * breathe + 0.22 * R * Math.sin(this.t * 0.09 + this.look * 20);
    let n = this.haunt.n + Math.cos(this.a * (0.93 + 0.1 * this.look)) * R * breathe;
    // Out of the gull's way.
    const g = c.gull.pos;
    const push = dg < T.flush ? (T.flush - dg) * 1.2 : 0;
    const ux = (this.pos.e - g.e) / Math.max(0.3, dg);
    const un = (this.pos.n - g.n) / Math.max(0.3, dg);
    this.away.e += (ux * push - this.away.e) * Math.min(1, dt * 3);
    this.away.n += (un * push - this.away.n) * Math.min(1, dt * 3);
    e += this.away.e;
    n += this.away.n;
    // At its speed towards the round, not on to it at a jump.
    const de = e - this.pos.e;
    const dn = n - this.pos.n;
    const d = Math.hypot(de, dn);
    const go = Math.min(d, T.speed * 1.5 * dt);
    if (d > 1e-6) {
      this.pos.e += (de / d) * go;
      this.pos.n += (dn / d) * go;
      const want = Math.atan2(de, dn);
      const dy = wrapAngle(want - this.yaw);
      this.face(want, dt, 5);
      this.bank += (Math.max(-0.9, Math.min(0.9, dy * 1.4 + (this.turn * T.speed) / (R * 1.1))) - this.bank) * Math.min(1, dt * 3);
    }
    const ahead = 0.5 * T.speed;
    const under = Math.max(w.surfaceAt(this.pos.e, this.pos.n).h, w.surfaceAt(this.pos.e + Math.sin(this.yaw) * ahead, this.pos.n + Math.cos(this.yaw) * ahead).h, w.waterLevel);
    const up = this.haunt.up ?? 10;
    const high = Math.max((this.haunt.odn ? up : under + up) + up * 0.18 * Math.sin(this.t * 0.5 + this.look * 30), under + Math.min(1.1, up * 0.6));
    const ph = this.pos.h;
    this.pos.h += Math.max(-6, Math.min(9, (high - this.pos.h) * 1.6)) * dt;
    if (this.pos.h < under + 0.25) this.pos.h = under + 0.25;
    this.pitch = Math.atan2(this.pos.h - ph, Math.max(0.01, go)) * 0.7;
    // Bursts of wingbeats between glides, by how much of its time it beats them.
    const beating = T.beat ?? 1;
    this.beat = Math.sin(this.t * 0.9 + this.look * 40) < Math.cos(Math.PI * beating) * -1 ? 1 : 0;
    this.phase += dt * wingRate(this.size) * (this.beat ? 1 : 0);
    if (T.plunge) {
      this.wait -= dt;
      if (this.wait < 0 && w.isWater(this.pos.e, this.pos.n)) {
        this.state = 'diving';
        this.t = 0;
        this.wait = this.rng.range(...T.plunge);
      }
    }
  }

  // ------------------------------------------------------------------ in the water

  private swim(w: World, c: WildContext, dg: number): void {
    const { dt } = c;
    const T = this.trait;
    this.t += dt;
    this.pos.h = w.waterLevel;
    const g = c.gull.pos;
    let v = T.speed * 0.8;
    const down = this.state === 'under';
    if (T.dive && T.surface) {
      if (this.t > this.dur) {
        this.t = 0;
        this.state = down ? 'swimming' : 'under';
        this.dur = this.rng.range(...(down ? T.surface : T.dive));
        // The porpoise comes up three times and then goes a long way down.
        if (this.species === 'porpoise' && !down && this.rng.next() < 0.3) this.dur = this.rng.range(14, 30);
      } else if (!down && dg < T.flush && this.t > 0.4) {
        this.t = 0;
        this.state = 'under';
        this.dur = this.rng.range(...T.dive);
      }
      this.seen = this.state !== 'under';
      if (down) v *= 1.8;
      this.phase = this.t / this.dur;
    } else {
      this.phase += (v * dt) / 0.5;
      const cob = this.species === 'mute-swan';
      if (dg < T.flush) {
        const a = Math.atan2(g.e - this.pos.e, g.n - this.pos.n);
        if (cob) {
          // The swan gives way to nobody: it turns, and puts its wings up.
          this.state = 'busking';
          this.face(a, dt, 3);
          this.dir = this.yaw;
          return;
        }
        this.dir = a + Math.PI;
        v = 1.4;
      }
      this.state = this.state === 'busking' || this.rng.next() < dt * 0.08 ? 'swimming' : this.state;
      if (!cob && this.rng.next() < dt * 0.05) this.state = 'dabbling';
      if (this.state === 'dabbling') v = 0;
    }
    // Home if it has strayed; round before anything that is not water.
    const he = this.haunt.e - this.pos.e;
    const hn = this.haunt.n - this.pos.n;
    if (Math.hypot(he, hn) > this.haunt.r) this.dir = lerpAngle(this.dir, Math.atan2(he, hn), Math.min(1, dt * 1.5));
    else if (this.rng.next() < dt * 0.25) this.dir += (this.rng.next() - 0.5) * 1.4;
    const look = 0.7 + this.size * 0.6;
    const open = (a: number) => {
      const s = w.surfaceAt(this.pos.e + Math.sin(a) * look, this.pos.n + Math.cos(a) * look);
      return s.water && w.footAt(this.pos.e + Math.sin(a) * look, this.pos.n + Math.cos(a) * look) < w.waterLevel - 0.12;
    };
    if (v > 0 && !open(this.dir)) {
      for (const d of [0.7, -0.7, 1.5, -1.5, 2.4, -2.4, Math.PI]) if (open(this.dir + d)) {
        this.dir += d;
        break;
      }
      if (!open(this.dir)) v = 0;
    }
    this.face(this.dir, dt, v > 1 ? 4 : 1.8);
    if (v > 0 && open(this.yaw)) {
      this.pos.e += Math.sin(this.yaw) * v * dt;
      this.pos.n += Math.cos(this.yaw) * v * dt;
    }
    if (!w.isWater(this.pos.e, this.pos.n)) this.pos.h = Math.max(w.waterLevel, w.footAt(this.pos.e, this.pos.n));
    this.watch(g, dg, dt, 14);
  }

  // ------------------------------------------------------------------ in the fields

  private graze(w: World, c: WildContext, dg: number): void {
    const { dt } = c;
    const T = this.trait;
    const g = c.gull;
    this.wait -= dt;
    let v = T.walk ?? 0.3;
    if (T.shy > 0 && dg < T.shy && g.onFoot && Math.abs(g.pos.h - this.pos.h) < 1) {
      const a = Math.atan2(this.pos.e - g.pos.e, this.pos.n - g.pos.n);
      this.to = v3(this.pos.e + Math.sin(a) * 1.5, this.pos.n + Math.cos(a) * 1.5, this.pos.h);
      this.walking = Math.hypot(this.to.e - this.home.e, this.to.n - this.home.n) < 9;
      v = T.speed;
    } else if (this.wait < 0) {
      this.wait = this.rng.range(...T.stay);
      this.stroll();
      this.walking = true;
    }
    if (this.walking) this.walking = this.plod(w, dt, v);
    this.state = this.walking ? 'walking' : dg < 14 ? 'looking' : 'grazing';
    this.watch(g.pos, dg, dt, 20);
  }

  /** As walkTo, for a beast: turned about its middle, on open ground, clear of its neighbours. */
  private plod(w: World, dt: number, v: number): boolean {
    const de = this.to.e - this.pos.e;
    const dn = this.to.n - this.pos.n;
    const d = Math.hypot(de, dn);
    if (d < 0.1) return false;
    const want = Math.atan2(de, dn);
    const off = Math.abs(wrapAngle(want - this.yaw));
    this.yaw += Math.max(-0.5 * dt, Math.min(0.5 * dt, wrapAngle(want - this.yaw)));
    if (off > 0.5) return true;
    const s = Math.min(d, v * dt);
    const e = this.pos.e + Math.sin(this.yaw) * s;
    const n = this.pos.n + Math.cos(this.yaw) * s;
    const ne = e + Math.sin(this.yaw) * this.size * 0.6;
    const nn = n + Math.cos(this.yaw) * this.size * 0.6;
    const f = w.footAt(e, n);
    if (Math.abs(f - this.pos.h) > 0.6 || Math.abs(w.footAt(ne, nn) - f) > 0.8 || w.isWater(ne, nn) || inBank(this.banks, this.species, e, n) || this.others?.(ne, nn, this)) return false;
    this.pos.e = e;
    this.pos.n = n;
    this.pos.h += Math.max(-dt, Math.min(dt, f - this.pos.h));
    this.phase += s / (this.size * 0.55);
    return true;
  }
  /** Whether another beast stands at (e, n) (WildBeasts). */
  others?: (e: number, n: number, self: Wild) => boolean;
  /** The hedgebanks it could come to (WildBeasts). */
  banks: readonly Bank[] = [];

  // ------------------------------------------------------------------ to ground

  private bolt(w: World, c: WildContext, dg: number): void {
    const { dt } = c;
    const T = this.trait;
    const g = c.gull;
    if (this.state === 'gone') {
      this.wait -= dt;
      if (this.wait < 0 && dg > T.flush * 1.3) {
        this.seen = true;
        this.state = 'feeding';
        this.wait = this.rng.range(...T.stay);
      }
      return;
    }
    if (this.state === 'curled') {
      this.wait -= dt;
      if (dg < T.shy * 2) this.wait = Math.max(this.wait, 4);
      if (this.wait < 0) this.state = 'feeding';
      return;
    }
    if (this.state === 'bolting') {
      this.t += dt;
      if (this.t > 2.6 || !this.walkTo(w, dt, T.speed, 0.7, 0.1)) this.goToGround();
      return;
    }
    if (dg < (g.onFoot ? T.shy : T.flush) || this.afraid(c)) {
      if (T.curls) {
        this.state = 'curled';
        this.wait = 8;
        return;
      }
      // Away from the gull, to the haunt's spot that is furthest from it (its hole, its crack in the wall).
      let best = this.spots[this.spot]!;
      let far = -1;
      for (const p of this.spots) {
        const d = Math.hypot(p.e - g.pos.e, p.n - g.pos.n) - 0.5 * Math.hypot(p.e - this.pos.e, p.n - this.pos.n);
        if (d > far) {
          far = d;
          best = p;
        }
      }
      this.to = { ...best };
      this.state = 'bolting';
      this.t = 0;
      return;
    }
    this.wait -= dt;
    if (this.wait < 0) {
      this.wait = this.rng.range(...T.stay);
      this.stroll();
      this.walking = true;
    }
    if (this.walking) this.walking = this.walkTo(w, dt, T.walk ?? 0.5, 0.35, 0.15);
    this.state = this.walking ? 'walking' : this.look * 7 + this.t > 4 && dg < 20 ? 'sitting' : 'feeding';
    this.watch(g.pos, dg, dt, 16);
  }

  private goToGround(): void {
    this.state = 'gone';
    this.seen = false;
    this.wait = this.rng.range(20, 40);
    this.spot = Math.floor(this.rng.next() * this.spots.length);
    this.pos = { ...this.spots[this.spot]! };
    this.home = { ...this.pos };
  }

  // ------------------------------------------------------------------ the cats

  private cat(w: World, c: WildContext, dg: number): void {
    const { dt } = c;
    const T = this.trait;
    const g = c.gull;
    this.rest -= dt;
    this.t += dt;
    const level = Math.abs(g.pos.h - 0.25 - this.pos.h) < 0.6;
    if (this.state === 'springing') {
      const u = Math.min(1, this.t / CAT_SPRING_S);
      this.pos.e = this.from.e + (this.to.e - this.from.e) * u;
      this.pos.n = this.from.n + (this.to.n - this.from.n) * u;
      this.pos.h = this.from.h + (this.to.h - this.from.h) * u + 0.35 * Math.sin(Math.PI * u);
      if (u < 1) return;
      this.pos.h = this.to.h;
      const d = Math.hypot(g.pos.e - this.pos.e, g.pos.n - this.pos.n);
      if (d < CAT_SWIPE_M && g.onFoot && level) {
        const k = 1 / Math.max(0.1, d);
        c.shove(v3((g.pos.e - this.pos.e) * k * CAT_PUSH.out, (g.pos.n - this.pos.n) * k * CAT_PUSH.out, CAT_PUSH.up));
      }
      // It had no interest in the gull at any time.
      this.rest = CAT_REST_S;
      this.state = 'washing';
      this.wait = this.rng.range(6, 12);
      this.home = { ...this.pos };
      c.hunter = undefined;
      return;
    }
    const scare = this.afraid(c);
    if (scare && this.state !== 'running') {
      const a = Math.atan2(this.pos.e - scare.e, this.pos.n - scare.n);
      this.to = v3(this.pos.e + Math.sin(a) * 9, this.pos.n + Math.cos(a) * 9, this.pos.h);
      this.state = 'running';
      this.t = 0;
    }
    if (this.state === 'running') {
      if (this.t > 2.5 || !this.walkTo(w, dt, T.speed, 1.3, 0.12)) {
        this.state = 'sitting';
        this.home = { ...this.pos };
        this.wait = this.rng.range(10, 20);
      }
      return;
    }
    // A gull on its feet, near, on the level and in plain view.
    const hunting = this.state === 'crouching' || this.state === 'stalking';
    if (hunting || (this.rest < 0 && !c.hunter && g.onFoot && level && dg < T.shy && c.mayStalk(this.pos) && c.mayStalk(g.pos))) {
      if (!hunting) {
        if (!w.lineOfSight(v3(this.pos.e, this.pos.n, this.pos.h + 0.25), g.pos)) return this.idle(w, c, dg);
        this.state = 'crouching';
        this.t = 0;
      }
      c.hunter = this;
      const a = Math.atan2(g.pos.e - this.pos.e, g.pos.n - this.pos.n);
      this.face(a, dt, 6);
      this.head = 0;
      // It has flown, or has gone too far, or nobody may be sprung at there: the cat was only passing.
      if (!g.onFoot || !level || dg > T.shy + 3 || !c.mayStalk(g.pos) || this.t > 14) {
        c.hunter = undefined;
        this.state = 'sitting';
        this.rest = Math.max(this.rest, 6);
        this.home = { ...this.pos };
        return;
      }
      if (this.state === 'crouching') {
        if (this.t > 1.1) this.state = 'stalking';
        return;
      }
      if (dg > CAT_SPRING_M) {
        this.to = { ...g.pos };
        // Low and slow, in short runs.
        const v = Math.sin(this.t * 2.6) > -0.45 ? 0.9 : 0;
        if (v > 0 && !this.walkTo(w, dt, v, 0.45, 0.12)) this.t = 99;
        return;
      }
      this.state = 'springing';
      this.t = 0;
      this.from = { ...this.pos };
      // To where the gull is, short of it by half a metre.
      const go = Math.max(0, Math.hypot(g.pos.e - this.pos.e, g.pos.n - this.pos.n) - 0.5);
      const to = v3(this.pos.e + Math.sin(a) * go, this.pos.n + Math.cos(a) * go, this.pos.h);
      to.h = footing(w, to.e, to.n, 0.05) ?? this.pos.h;
      this.to = Math.abs(to.h - this.pos.h) < 0.7 ? to : { ...this.pos };
      return;
    }
    this.idle(w, c, dg);
  }

  private idle(w: World, c: WildContext, dg: number): void {
    const { dt } = c;
    const g = c.gull;
    this.wait -= dt;
    // A gull that comes over at it low: ears down.
    if (!g.onFoot && dg < this.trait.flush) {
      this.state = 'cowering';
      this.wait = Math.max(this.wait, 2.5);
      return;
    }
    if (this.wait < 0) {
      this.wait = this.rng.range(...this.trait.stay);
      const r = this.rng.next();
      if (r < 0.3) this.state = 'sleeping';
      else if (r < 0.5) this.state = 'washing';
      else if (r < 0.75) this.state = 'sitting';
      else if (!afloat(this.haunt.on)) {
        this.state = 'walking';
        this.stroll();
      } else this.state = 'sitting';
    }
    if (this.state === 'cowering' && dg > this.trait.flush) this.state = 'sitting';
    if (this.state === 'walking' && !this.walkTo(w, dt, this.trait.walk ?? 0.8, 0.45, 0.15)) this.state = 'sitting';
    if (this.state === 'sleeping' && dg < 5) this.state = 'sitting';
    this.watch(g.pos, dg, dt, this.state === 'sleeping' ? 0 : CAT_WATCH_M);
  }
}

/** How fast a bird of a size beats its wings (a second): a wren's many, a swan's few. */
export function wingRate(size: number): number {
  return Math.min(13, 2.6 / Math.pow(Math.max(0.12, size), 0.85));
}
