/**
 * (nearlens) The last word on where the chase camera stands when somebody, or something, is close to it. Plain numbers
 * in the game's frame, no renderer: chaseCam.ts places the boom among roofs and walls, a room's walls clamp it, and
 * then this keeps the lens out of what is left.
 *
 * - **Never inside a thing.** A desk, a bulkhead, a hammock, a lamp post, a seat: where the lens would stand in one, or
 *   one stands between it and a gull on her feet, the boom goes round, up or in, whichever is the least (`WAYS`).
 * - **Round people where there is room.** A person is a post of PERSON.r. One on the line, or at the lens, costs; a
 *   small swing that clears them costs less, and is taken. Where no small swing does, the camera stays and the person
 *   is drawn thin instead (src/render/closeFade.ts): the last thing done is only to keep the lens out of the body.
 * - **It keeps its side.** The way chosen is kept until another has been clearly better for a moment (`BETTER`,
 *   `BETTER_S`), and every change is eased. Where the wanted place cuts (a doorway, from one room to the next; a wall let
 *   go of) the lens goes there at `STRIDE` and no faster.
 * - **Reduced motion**: it goes round people by at most `GENTLE.round` and slowly, and leaves the rest to the fade; a
 *   change of room is a cut, as every change of view is there. Out of a wall or a desk it goes as it must.
 */
import type { Solid, World } from '../game/world';
import { swingRound, swingUp, type P3 } from './chaseCam';

/** Somebody near the lens: where their feet are and how high they stand (m). */
export interface Body {
  e: number;
  n: number;
  h: number;
  top: number;
}

/** What the lens must keep clear of. */
export interface LensWorld {
  /** Open air at a point, with `margin` m to spare all round. */
  open(p: P3, margin: number): boolean;
  /** The people within a few metres. */
  bodies: readonly Body[];
}

/** A person to the lens: the half width kept out of whatever happens, and the room it likes (m). */
export const PERSON = { r: 0.36, room: 0.8, line: 0.36 } as const;
/** The near plane's corner is this far from the lens, about: the air it wants round it (m). */
export const LENS_ROOM = 0.2;
/** Nothing is asked of the line this near the gull: herself and what she stands on (m). */
const SKIP = 0.4;
/** Another way is taken when it has been better by this much for so long (s). */
const BETTER = 0.12;
const BETTER_S = 0.35;
/** Clearly better: at once. */
const MUCH = 0.9;
/** How fast it goes to the way chosen (1/s), and out of a solid's way. */
const RATE = 5;
const RATE_SOLID = 9;
const GENTLE = { round: 0.35, rate: 2.2 } as const;
/** The most the lens moves against her, beyond what the view turned by (m/s). */
const STRIDE = 7;
/** Never nearer the gull than this, if anything else will do (m). */
const LEAST = 0.85;
/** In passing round a corner it may come in to this (m). */
const CLOSEST = 0.5;

/** The ways to stand: round (rad), up (rad), how much of the boom; the least first. */
const WAYS: readonly { a: number; b: number; k: number; cost: number }[] = (() => {
  const out: { a: number; b: number; k: number; cost: number }[] = [];
  for (const a of [0, 0.2, 0.4, 0.6, 0.85, 1.15, 1.5, 2, 2.6, Math.PI])
    for (const s of a === 0 || a === Math.PI ? [1] : [1, -1])
      for (const b of [0, 0.3, 0.6, 0.95])
        for (const k of [1, 0.75, 0.55, 0.4]) out.push({ a: a * s, b, k, cost: a * 0.6 + b * 0.55 + (1 - k) * 0.9 });
  return out.sort((x, y) => x.cost - y.cost);
})();

/** The same with lower and longer booms, for a room whose walls and deckhead have pushed the lens up over her. */
const LOW_WAYS = (() => {
  const out = [...WAYS];
  for (const w of WAYS) if (w.k === 1 && w.b === 0) for (const b of [0, -0.3, -0.6, -0.9]) for (const k of [1, 1.4, 1.8, 2.3]) if (b < 0 || k > 1) out.push({ a: w.a, b, k, cost: w.cost - b * 0.15 + (k - 1) * 0.1 });
  return out.sort((x, y) => x.cost - y.cost);
})();
/** Looking down on her more steeply than this (the share of the boom that is height) is worth going round for, in a room. */
const STEEP = 0.66;

export interface LensInput {
  /** The gull (a little above her middle), and where the lens would stand. */
  gull: P3;
  eye: P3;
  dt: number;
  world: LensWorld;
  /** She stands, walks or swims (1) or flies (0), eased; and her speed (m/s). */
  ground: number;
  speed: number;
  reduced: boolean;
  /** A change of view: everything at once. */
  cut: boolean;
  /** In a room: under a deckhead the walls can leave the lens right over her. */
  inside?: boolean;
  /** Another room: the wanted place cuts, and is carried over unless the motion is reduced. */
  room?: boolean;
  /** How far the view itself has turned since the last frame (rad): that much the lens must keep up with. */
  turned: number;
}

/** Whether a point `m` m larger all round is in a solid. */
function inside(s: Solid, p: P3, m: number): boolean {
  if (p.h < s.h0 - m || p.h > s.h1 + m) return false;
  const de = p.e - s.e;
  const dn = p.n - s.n;
  if (s.kind === 'cyl') return de * de + dn * dn < (s.r + m) * (s.r + m);
  const c = Math.cos(s.yaw);
  const k = Math.sin(s.yaw);
  return Math.abs(de * c + dn * k) < s.hx + m && Math.abs(dn * c - de * k) < s.hy + m;
}

/**
 * Open air at a point of the world, with `m` to spare: in none of the solids `near`, and all about it either in a room
 * of the world (whose walls the grids know nothing of: a doorway is a room beside a room) or over the scenery and the
 * water.
 */
export function openAir(world: World, near: readonly Solid[], p: P3, m: number): boolean {
  for (const s of near) if (inside(s, p, m)) return false;
  const at = (e: number, n: number, h: number) => (world.rooms.length > 0 && !!world.roomAt(e, n, h, 0)) || (h > world.cellTop(e, n) + 0.05 && (h > world.waterLevel + 0.05 || !world.tideReaches(e, n)));
  if (!at(p.e, p.n, p.h)) return false;
  if (m < 0.05) return true;
  const v = Math.min(m, 0.15);
  return at(p.e + m, p.n, p.h) && at(p.e - m, p.n, p.h) && at(p.e, p.n + m, p.h) && at(p.e, p.n - m, p.h) && at(p.e, p.n, p.h + v) && at(p.e, p.n, p.h - v);
}

const mix = (a: P3, b: P3, t: number): P3 => ({ e: a.e + (b.e - a.e) * t, n: a.n + (b.n - a.n) * t, h: a.h + (b.h - a.h) * t });
const dist = (a: P3, b: P3) => Math.hypot(a.e - b.e, a.n - b.n, a.h - b.h);

/** Is the line from the gull to `eye` clear of solids? */
export function lineClear(gull: P3, eye: P3, world: LensWorld): boolean {
  const d = dist(gull, eye);
  for (let s = SKIP; s < d; s += 0.12) if (!world.open(mix(gull, eye, s / d), 0.02)) return false;
  return true;
}

/** What the people about cost a lens at `eye`: near it, and on its line to her. */
export function crowding(gull: P3, eye: P3, bodies: readonly Body[]): number {
  let c = 0;
  const de = eye.e - gull.e;
  const dn = eye.n - gull.n;
  const l2 = de * de + dn * dn || 1e-9;
  for (const b of bodies) {
    const d = Math.hypot(b.e - eye.e, b.n - eye.n);
    if (d < PERSON.room && eye.h > b.h - 0.2 && eye.h < b.top + 0.3) c += 0.3 + 2.4 * (1 - d / PERSON.room);
    const t = ((b.e - gull.e) * de + (b.n - gull.n) * dn) / l2;
    if (t <= 0 || t >= 1 || t * Math.sqrt(l2) < SKIP) continue;
    const off = Math.hypot(gull.e + de * t - b.e, gull.n + dn * t - b.n);
    if (off < PERSON.line && gull.h + (eye.h - gull.h) * t < b.top) c += 0.9 * Math.min(1, 1.4 * (1 - off / PERSON.line) + 0.3);
  }
  return c;
}

export class NearLens {
  /** The way taken now, and the one it is going to. */
  now = { a: 0, b: 0, k: 1 };
  want = { a: 0, b: 0, k: 1 };
  private better = 0;
  private lastOff?: P3;

  /** Where the lens stands, and how far round from where it would have stood (rad). */
  settle(i: LensInput): { eye: P3; round: number } {
    const { gull, world } = i;
    const off0 = { e: i.eye.e - gull.e, n: i.eye.n - gull.n, h: i.eye.h - gull.h };
    const place = (w: { a: number; b: number; k: number }): P3 => {
      const o = swingUp(swingRound(off0, w.a), w.b);
      return { e: gull.e + o.e * w.k, n: gull.n + o.n * w.k, h: gull.h + o.h * w.k };
    };
    const L = Math.hypot(off0.e, off0.n, off0.h);
    const steep = !!i.inside && L < 1.25 && off0.h / Math.max(0.1, L) > STEEP;
    const down = i.ground > 0.5 || i.speed < 4;
    // Flying past people the boom is long and they are gone in a moment: the fade is enough.
    const people = Math.max(0, 1 - i.speed / 5);
    const near = people > 0 ? world.bodies : [];
    const fault = (w: { a: number; b: number; k: number }): number => {
      const p = place(w);
      if (!world.open(p, LENS_ROOM)) return 100;
      let c = L * w.k < LEAST && w.k < 1 ? 1.2 : 0;
      if (down && !lineClear(gull, p, world)) c += 12;
      if (steep) c += Math.max(0, (p.h - gull.h) / Math.max(0.1, dist(p, gull)) - STEEP) * 9;
      // Lower or longer than the boom is only for that: not kept when it is over, and never at the level of her feet.
      if (w.b < 0 || w.k > 1) c += (steep ? 0 : 1) + (p.h < gull.h + 0.1 ? 1 : 0);
      return c + people * crowding(gull, p, near);
    };
    const zero = { a: 0, b: 0, k: 1 };
    const f0 = fault(zero);
    const solid = f0 >= 10;
    if (f0 === 0 && this.want.a === 0 && this.want.b === 0 && this.want.k === 1) this.better = 0;
    else {
      let best: { a: number; b: number; k: number } = zero;
      let least = f0;
      for (const w of steep ? LOW_WAYS : WAYS) {
        if (w.cost >= least) break;
        if (i.reduced && !solid && (Math.abs(w.a) > GENTLE.round || w.b > 0.31)) continue;
        // The side it is on already is the nearer.
        const c = w.cost + (w.a * this.want.a < 0 ? 0.35 : 0) + fault(w);
        if (c < least) {
          least = c;
          best = w;
        }
      }
      const held = Math.abs(this.want.a) * 0.6 + Math.max(0, this.want.b) * 0.55 + Math.max(0, 1 - this.want.k) * 0.9 + fault(this.want);
      const gain = held - least;
      this.better = gain > BETTER ? this.better + i.dt : 0;
      if (i.cut || gain > MUCH || this.better > BETTER_S) {
        this.want = { a: best.a, b: best.b, k: best.k };
        this.better = 0;
      }
    }
    if (i.cut) this.now = { ...this.want };
    else {
      const rate = solid ? RATE_SOLID : i.reduced ? GENTLE.rate : RATE;
      const k = 1 - Math.exp(-rate * i.dt);
      this.now.a += Math.atan2(Math.sin(this.want.a - this.now.a), Math.cos(this.want.a - this.now.a)) * k;
      this.now.b += (this.want.b - this.now.b) * k;
      this.now.k += (this.want.k - this.now.k) * k;
      if (Math.abs(this.now.a) + Math.abs(this.now.b) + Math.abs(1 - this.now.k) < 1e-3) this.now = { ...zero };
    }
    let eye = place(this.now);
    if (!world.open(eye, LENS_ROOM * 0.75)) eye = this.out(eye, place(this.want), gull, world);
    eye = keepOut(eye, gull, world);
    // It does not leap: a doorway, a wall let go of or a man stepped past moves the lens at STRIDE, on top of what the
    // view turned by. (Where the way there is through something solid it goes to the far side of it at once.)
    const was = this.lastOff;
    if (was && !i.cut && !(i.reduced && i.room)) {
      const from = { e: gull.e + was.e, n: gull.n + was.n, h: gull.h + was.h };
      const d = dist(from, eye);
      const may = STRIDE * i.dt + i.turned * L * 1.5;
      if (d > may && d < 6) {
        const good = (p: P3) => world.open(p, LENS_ROOM * 0.75) && (!down || lineClear(gull, p, world));
        // Round her on an arc (straight across, the lens would go through her); or, with a wall's corner between, first in
        // towards her; or straight; or over whatever it is at once, to the first open place on the way.
        const l = dist(gull, from);
        const arc = (t: number): P3 => {
          const [e0, n0, e1, n1] = [from.e - gull.e, from.n - gull.n, eye.e - gull.e, eye.n - gull.n];
          const [r0, r1] = [Math.hypot(e0, n0), Math.hypot(e1, n1)];
          if (r0 < 0.05 || r1 < 0.05) return mix(from, eye, t);
          const w = Math.atan2(e0, n0) + Math.atan2(e1 * n0 - n1 * e0, e0 * e1 + n0 * n1) * t;
          const r = r0 + (r1 - r0) * t;
          return { e: gull.e + Math.sin(w) * r, n: gull.n + Math.cos(w) * r, h: from.h + (eye.h - from.h) * t };
        };
        const line = (t: number): P3 => mix(from, eye, t);
        const near = Math.min(l, dist(gull, eye), LEAST);
        const at = (p: P3) => (good(p) ? p : undefined);
        const kept = (p: P3) => keepOut(p, gull, world);
        const bend = arc(1e-3);
        const t0 = Math.min(1, may / Math.max(d, dist(from, bend) * 1e3));
        const straight = kept(line(may / d));
        const inward = kept(mix(from, gull, Math.min(1, may / l)));
        let to = at(kept(arc(t0))) ?? (l - may > LEAST ? at(inward) : undefined) ?? (dist(gull, straight) >= near ? at(straight) : undefined);
        // Something solid is in every way: the open place nearest to where the lens is, on the arc, the line, or in towards her.
        if (!to) {
          let least = d;
          const way = (p: (t: number) => P3, span: number, stop: number) => {
            for (let s = 0.06; s < stop; s += 0.06) {
              const q = at(kept(p(s / span)));
              if (!q) continue;
              if (dist(from, q) < least) [to, least] = [q, dist(from, q)];
              return;
            }
          };
          way(arc, d, d);
          way(line, d, d);
          way((t) => mix(from, gull, t), l, l - CLOSEST);
        }
        if (to) eye = to;
      }
    }
    this.lastOff = { e: eye.e - gull.e, n: eye.n - gull.n, h: eye.h - gull.h };
    return { eye, round: this.now.a };
  }

  /** The nearest open place to `p` on the way to `to`, or failing that on the way in to the gull. */
  private out(p: P3, to: P3, gull: P3, world: LensWorld): P3 {
    const m = LENS_ROOM * 0.75;
    if (world.open(p, m)) return p;
    for (let t = 0.05; t <= 1; t += 0.05) {
      const q = mix(p, to, t);
      if (world.open(q, m)) return q;
    }
    const d = dist(gull, p);
    for (let s = d - 0.08; s > SKIP; s -= 0.08) {
      const q = mix(gull, p, s / d);
      if (world.open(q, m)) return q;
    }
    return p;
  }
}

/** Out of a body, whatever else: to its side, or past it towards her where its side is a wall. */
export function keepOut(eye: P3, gull: P3, world: LensWorld): P3 {
  let p = eye;
  for (let turn = 0; turn < 3; turn++) {
    let moved = false;
    for (const b of world.bodies) {
      if (p.h < b.h - 0.1 || p.h > b.top + 0.1) continue;
      const de = p.e - b.e;
      const dn = p.n - b.n;
      const d = Math.hypot(de, dn);
      if (d >= PERSON.r) continue;
      // From dead in the middle: across the line to her, so that it does not come out behind them.
      const [ue, un] = d > 0.02 ? [de / d, dn / d] : [gull.n - b.n, b.e - gull.e].map((v) => v / (Math.hypot(gull.e - b.e, gull.n - b.n) || 1)) as [number, number];
      const q = { e: b.e + ue * PERSON.r, n: b.n + un * PERSON.r, h: p.h };
      if (world.open(q, 0.1)) p = q;
      else {
        const l = dist(gull, p);
        for (let s = l - 0.08; s > SKIP; s -= 0.08) {
          const r = mix(gull, p, s / l);
          if (Math.hypot(r.e - b.e, r.n - b.n) >= PERSON.r && world.open(r, 0.1)) {
            p = r;
            break;
          }
        }
      }
      moved = true;
    }
    if (!moved) break;
  }
  return p;
}
