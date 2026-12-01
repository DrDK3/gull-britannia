/**
 * Assists a player can turn on in Settings (Assists). They make the flying easier and do not lower the grade. Each is
 * deterministic and DOM-free: the same flight with the same assists gives the same result.
 *
 *  - Game speed (70 to 100%): the whole game runs slower in real time. The simulation still takes fixed steps of 1/60 s
 *    (FixedClock), so the same inputs in each simulated second give the same outcome at any speed.
 *  - Auto-land: braking in the air with something to stand on close ahead in view lands there, as {land} would.
 *  - Sticky scout: while scouting, the view holds on the person nearest the middle of it, so a shaky hand can still
 *    keep someone in the glass long enough to tag them.
 */
import { Mode, type GullControls } from './gull';
import type { Mission } from './mission';
import type { V3 } from './world';

export interface Assists {
  autoLand: boolean;
  stickyScout: boolean;
}

export const NO_ASSISTS: Assists = { autoLand: false, stickyScout: false };

/** The fixed step of the simulation (s), and the most steps one frame may take before the game lets time go. */
export const STEP = 1 / 60;
const MAX_STEPS = 6;

/**
 * The simulation's clock: real time in, a whole number of fixed steps out, `speed` times as fast as real time. What is
 * left over (less than one step) is kept for the next frame, and is how far the view draws between the last two steps.
 */
export class FixedClock {
  /** Simulated time not yet stepped (s). */
  acc = 0;

  /** Real seconds have passed: how many steps to take now. */
  advance(realDt: number, speed = 1): number {
    this.acc += Math.max(0, realDt) * Math.max(0.1, Math.min(1, speed));
    let n = 0;
    while (this.acc >= STEP && n < MAX_STEPS) {
      this.acc -= STEP;
      n++;
    }
    // Too far behind (a stall, a hidden tab): let the time go rather than run to catch up.
    if (n >= MAX_STEPS) this.acc = 0;
    return n;
  }

  reset(): void {
    this.acc = 0;
  }
}

/** How close ahead auto-land looks for something to stand on (m), and how wide (degrees off the view). */
const AUTO_LAND_REACH = 14;
const AUTO_LAND_CONE = 35;

/** The controls for this step with the assists applied. */
export function assistControls(m: Mission, c: GullControls, a: Assists): GullControls {
  const g = m.gull;
  if (a.autoLand && c.back && !c.land && !c.flap && g.mode === Mode.Air) {
    const perch = m.findPerch(g.pos, g.lookDir(), AUTO_LAND_REACH, AUTO_LAND_CONE);
    const spot = perch ? undefined : g.landingSpot(m.world);
    if (perch || (spot && Math.hypot(spot.e - g.pos.e, spot.n - g.pos.n, spot.h - g.pos.h) < AUTO_LAND_REACH)) return { ...c, land: true };
  }
  return c;
}

/** Sticky scout: how far off the middle of the view someone may be and still be held (rad), and how fast (rad/s). */
const STICKY_CONE = 0.18;
const STICKY_RATE = 1.2;
const STICKY_RANGE = 150;

/**
 * While scouting, turn the view a little towards the person nearest the middle of it (within a small cone, in plain
 * sight). Call once a step, before the mission's step.
 */
export function stickyScout(m: Mission, dt: number, a: Assists): void {
  const g = m.gull;
  if (!a.stickyScout || !g.scouting) return;
  const eye = g.eye();
  let best: { yaw: number; pitch: number; off: number } | undefined;
  const consider = (head: V3) => {
    const de = head.e - eye.e;
    const dn = head.n - eye.n;
    const flat = Math.hypot(de, dn);
    if (flat < 1 || Math.hypot(flat, head.h - eye.h) > STICKY_RANGE) return;
    const yaw = Math.atan2(Math.sin(Math.atan2(de, dn) - g.yaw), Math.cos(Math.atan2(de, dn) - g.yaw));
    const pitch = Math.atan2(head.h - eye.h, flat) - g.pitch;
    const off = Math.hypot(yaw, pitch);
    if (off > STICKY_CONE || (best && off >= best.off)) return;
    if (!m.lineOfSight(eye, head)) return;
    best = { yaw, pitch, off };
  };
  for (const gd of m.guards) consider(gd.headPosition());
  if (!best) return;
  const b: { yaw: number; pitch: number } = best;
  const k = Math.min(1, (STICKY_RATE * dt) / Math.max(1e-6, Math.hypot(b.yaw, b.pitch)));
  g.look(b.yaw * k, b.pitch * k);
}
