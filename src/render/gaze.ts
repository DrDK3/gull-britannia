import { chance } from './idle';

/**
 * Gull Britannia: (agent manner) where somebody walking has their eyes, and what they do about those they meet. A
 * walker's head used to be fixed on the way ahead for as long as they lived. Now they glance about as people do: at a
 * window, at the water, at where they put their feet, at whoever is coming, at a gull that is near; two who walk
 * together turn to each other as one of them talks; and two who pass close each draw a shoulder in.
 *
 * All of it is by the street's clock and the person's own number, so it is the same on both presets, and none of it
 * moves anybody. The head follows no faster than a head goes (`HEAD_S`).
 */

const { sin, cos, abs, min, max, exp, hypot, atan2, PI } = Math;
/** One look about lasts about this long (s), from one person to the next. */
const SLOT = [3.4, 6.2] as const;
/** The head's time to come round (s). */
const HEAD_S = 0.13;
/** Whoever is coming is looked at from this far to this near (m); a gull within this. */
const MEET_M = [7, 1.6] as const;
const GULL_M = 13;
/** They draw a shoulder in for somebody who will pass within this of them (m), over the last of the way. */
const PASS_M = 0.95;

export interface Neighbour {
  k: number;
  e: number;
  n: number;
  yaw: number;
}

const wrap = (a: number) => a - 2 * PI * Math.floor(a / (2 * PI) + 0.5);
const soft = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** The eyes of a number of people, each under their own index. */
export class Gaze {
  private state = new Float32Array(0);
  /** Those near enough to be drawn near: last frame's, and this frame's as they are told. */
  private was: Neighbour[] = [];
  private now: Neighbour[] = [];
  private used = 0;
  private had = 0;
  /** A gull that may be looked at (m), if there is one. */
  gull?: { e: number; n: number; h: number };
  /** What was found: the head's turn (rad, to the left positive) and nod (up positive), and the shoulders' turn (the walk's twist). */
  readonly found = { yaw: 0, nod: 0, twist: 0 };

  room(count: number): void {
    if (this.state.length !== count * 3) this.state = new Float32Array(count * 3);
  }
  next(): void {
    [this.was, this.now] = [this.now, this.was];
    this.had = this.used;
    this.used = 0;
  }
  /** Somebody near is here. */
  here(k: number, e: number, n: number, yaw: number): void {
    const at = (this.now[this.used] ??= { k: 0, e: 0, n: 0, yaw: 0 });
    this.used++;
    at.k = k;
    at.e = e;
    at.n = n;
    at.yaw = yaw;
  }

  /**
   * Where person `k` looks as they walk, by `w` (0 not at all). `key` is their own number, `mate` whoever they walk
   * with, `ahead` how far the way they go is round from the way they are drawn facing (rad, right positive).
   */
  look(k: number, key: number, e: number, n: number, h: number, yaw: number, ahead: number, w: number, t: number, dt: number, calm: boolean, mate = -1): Readonly<Gaze['found']> {
    const o = k * 3;
    const st = this.state;
    let turn = 0;
    let nod = 0;
    let twist = 0;
    if (w > 0 && !calm) {
      const long = SLOT[0] + (SLOT[1] - SLOT[0]) * chance(key, 50, 0);
      const at = t / long + chance(key, 50, 1);
      const slot = Math.floor(at);
      const u = at - slot;
      const pick = chance(key, 51, slot);
      const how = chance(key, 52, slot);
      // A look begins and ends somewhere within its slot, so that no two in a street turn together.
      const on = u > 0.12 + 0.3 * chance(key, 53, slot) && u < 0.62 + 0.3 * chance(key, 54, slot);
      const side = chance(key, 55, slot) < 0.5 ? -1 : 1;
      if (on) {
        if (pick < 0.3) {
          // A window, the river, a doorway: whatever is on that side.
          turn += side * (0.5 + 0.6 * how);
          nod += 0.1 * (chance(key, 56, slot) - 0.5);
        } else if (pick < 0.44) nod -= 0.16 + 0.2 * how;
        else if (pick < 0.62) turn += side * (0.16 + 0.24 * how);
      }
      const g = this.gull;
      if (g && pick > 0.45 && u > 0.1 && u < 0.75) {
        const d = hypot(g.e - e, g.n - n);
        const a = wrap(yaw - atan2(g.e - e, g.n - n));
        if (d < GULL_M && d > 0.8 && abs(a) < 1.5) {
          turn = max(-1.15, min(1.15, a));
          nod = max(-0.5, min(0.55, atan2(g.h - h - 1.5, d)));
        }
      }
      let near = MEET_M[0] as number;
      const [se, sn] = [sin(yaw), cos(yaw)];
      for (let i = 0; i < this.had; i++) {
        const p = this.was[i]!;
        if (p.k === k) continue;
        const [de, dn] = [p.e - e, p.n - n];
        if (abs(de) > near || abs(dn) > near) continue;
        const fwd = de * se + dn * sn;
        const across = de * sn - dn * se;
        if (p.k === mate) continue;
        const d = hypot(de, dn);
        if (abs(across) < PASS_M && fwd > -0.25 && fwd < 1.7 && cos(p.yaw - yaw) < 0.3) {
          // The shoulder on their side goes back.
          const s = soft((1.7 - fwd) / 0.9) * soft((fwd + 0.25) / 0.5) * soft((PASS_M - abs(across)) / 0.4);
          twist = max(-0.34, min(0.34, twist + (across > 0 ? 1 : -1) * 0.34 * s));
        }
        if (fwd > MEET_M[1] && d < near && cos(p.yaw - yaw) < -0.2 && chance(key, 57, p.k) < 0.7) {
          near = d;
          turn = max(-0.8, min(0.8, -atan2(across, fwd)));
          nod = 0;
        }
      }
      if (mate >= 0 && near === MEET_M[0]) {
        // They talk by turns: told by the pair's own clock, so that both know whose turn it is.
        const pair = Math.min(k, mate);
        const c = t / 5.5 + chance(pair, 58, 0);
        const word = Math.floor(c);
        const mine = chance(pair, 59, word) < 0.5 === k < mate;
        if (chance(pair, 60, word >> 1) < 0.55) for (let i = 0; i < this.had; i++) {
          const p = this.was[i]!;
          if (p.k !== mate) continue;
          const a = wrap(yaw - atan2(p.e - e, p.n - n));
          const f = c - word;
          if (hypot(p.e - e, p.n - n) < 2.5 && (mine ? f > 0.15 && f < 0.6 : f > 0.35 && f < 0.9)) {
            turn = max(-1, min(1, a));
            nod = mine ? 0.06 * sin(t * 5.1) : 0;
          }
        }
      }
      turn *= w;
      nod *= w;
      twist *= w;
    }
    const s = dt > 0 ? 1 - exp(-dt / HEAD_S) : 0;
    st[o] = st[o]! + (turn - st[o]!) * s;
    st[o + 1] = st[o + 1]! + (nod - st[o + 1]!) * s;
    st[o + 2] = st[o + 2]! + (twist - st[o + 2]!) * s;
    const f = this.found;
    // The way they are going is looked to first, whatever the eyes were on.
    f.yaw = max(-1.25, min(1.25, st[o]! - ahead));
    f.nod = st[o + 1]!;
    f.twist = st[o + 2]!;
    return f;
  }
}
