/**
 * (soundstage, O-119) What stands between a sound and the ear. The world is asked how far over the roofs the way from
 * one to the other is (its height grids: World.drawnTop), and a sound that has to come over them is quieter, duller and
 * more of the street's echo than of itself. It reads the world and changes nothing in it, and nothing under
 * src/gull/game/ reads anything here: what a guard hears is the game's own rule.
 *
 * The law is a noise barrier's (Maekawa's): the loss goes with how much longer the way over the top is than the
 * straight one, and the high notes lose more. A town is not an open field with one wall in it, so what comes round by
 * the streets is a floor under the loss (STREET_DB).
 */
import type { V3 } from '../../../game/world';

export interface Between {
  /** The loss (dB, nought or less), the low-pass it leaves (Hz), and how much more goes to the hall (a factor). */
  db: number;
  lp: number;
  hall: number;
}
export const CLEAR: Between = { db: 0, lp: 20000, hall: 1 };

/** What the streets bring round however deep the way is under the roofs (dB). */
export const STREET_DB = -12;
export const DULLEST_HZ = 650;
/** Nothing is asked within this of the ear, nor of the source (m): the perch under the one, the thing itself under the other. */
const EAR_CLEAR_M = 1.5;
const SOURCE_CLEAR_M = 3;
/** A way is read this often (m) and at so many places at most. */
const STEP_M = 1.2;
export const SAMPLES = 64;

/** How much longer (m) the way from the ear to the source is over the highest thing between them than straight; 0 if nothing stands in it. */
export function detour(top: (e: number, n: number) => number, ear: V3, src: V3): number {
  const de = src.e - ear.e;
  const dn = src.n - ear.n;
  const flat = Math.hypot(de, dn);
  if (flat < EAR_CLEAR_M + SOURCE_CLEAR_M) return 0;
  // A source with a roof of its own over it (a post under an awning, a man in a doorway) is heard from the top of it.
  const h1 = Math.max(src.h, Math.min(src.h + 4, top(src.e, src.n) + 0.3));
  const dh = h1 - ear.h;
  const d = Math.hypot(flat, dh);
  const n = Math.min(SAMPLES, Math.ceil(flat / STEP_M));
  let most = 0;
  for (let i = 1; i < n; i++) {
    const a = (flat * i) / n;
    if (a < EAR_CLEAR_M || flat - a < SOURCE_CLEAR_M) continue;
    const k = a / flat;
    const over = top(ear.e + de * k, ear.n + dn * k) - (ear.h + dh * k);
    if (over <= 0) continue;
    const H = ear.h + dh * k + over;
    most = Math.max(most, Math.hypot(a, H - ear.h) + Math.hypot(flat - a, H - h1) - d);
  }
  return most;
}

/** What a way so much longer does to a sound. */
export function lossOf(longer: number): Between {
  if (longer <= 0.002) return CLEAR;
  const over = 1 / (1 + (20 * 2 * longer * 500) / 343 / 3);
  const db = 10 * Math.log10(over * (1 - Math.pow(10, STREET_DB / 10)) + Math.pow(10, STREET_DB / 10));
  return { db, lp: Math.max(DULLEST_HZ, Math.min(20000, 1300 / longer)), hall: 1 + 0.9 * (1 - Math.pow(10, db / 20)) };
}

/** At most so many ways are asked at a look, and so many more for sounds that begin between looks. */
export const RAYS_A_LOOK = 3;
export const RAYS_BETWEEN = 3;
/** The nearest so many placed sources are kept up with. */
export const KEPT = 8;
/** A source not asked after for so long is forgotten (s). */
const FORGET_S = 3;

interface Kept {
  at: V3;
  d: number;
  asked: number;
  looked: number;
  now: Between;
}

/** Keeps what stands before each of the nearest placed sources, a few ways at a look and never all in one. */
export class Barriers {
  /** The top of what is drawn at a place (World.drawnTop), or nothing: then all is clear. */
  top?: (e: number, n: number) => number;
  /** Ways asked since the beginning. */
  rays = 0;
  private spare = RAYS_BETWEEN;
  private readonly kept = new Map<string, Kept>();

  private ask(ear: V3, at: V3): Between {
    this.rays++;
    return lossOf(detour(this.top!, ear, at));
  }

  /** What stands before the source `key`, as last looked at; a new one is looked at now if there is a look to spare. */
  of(key: string, at: V3, ear: V3, t: number): Between {
    if (!this.top) return CLEAR;
    const d = Math.hypot(at.e - ear.e, at.n - ear.n, at.h - ear.h);
    let k = this.kept.get(key);
    if (!k) {
      const now = this.spare > 0 ? (this.spare--, this.ask(ear, at)) : CLEAR;
      this.kept.set(key, (k = { at, d, asked: t, looked: now === CLEAR && this.spare <= 0 ? -1 : t, now }));
    }
    k.at = at;
    k.d = d;
    k.asked = t;
    return k.now;
  }

  /** What stands before a sound that begins now at `at`: a kept source's answer if it is one's own place, else a look, if there is one to spare. */
  once(at: V3, ear: V3): Between {
    if (!this.top) return CLEAR;
    for (const k of this.kept.values()) if (Math.hypot(k.at.e - at.e, k.at.n - at.n) < 5 && Math.abs(k.at.h - at.h) < 3) return k.now;
    if (this.spare <= 0) return CLEAR;
    this.spare--;
    return this.ask(ear, at);
  }

  /** A look, ten times a second or so: the ways longest unlooked at, of the nearest. */
  look(ear: V3, t: number): void {
    this.spare = RAYS_BETWEEN;
    if (!this.top) return;
    for (const [key, k] of this.kept) if (t - k.asked > FORGET_S) this.kept.delete(key);
    const near = [...this.kept.values()].sort((a, b) => a.d - b.d).slice(0, KEPT);
    near.sort((a, b) => a.looked - b.looked);
    for (const k of near.slice(0, RAYS_A_LOOK)) {
      k.now = this.ask(ear, k.at);
      k.looked = t;
    }
  }

  clear(): void {
    this.kept.clear();
  }
}
