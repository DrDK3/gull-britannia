/**
 * Round "garrison": what the garrison's tank does about the gull, carried out by the mission (the driver,
 * tankPatrol.ts, decides; this does it). DOM-free and deterministic.
 *
 * - **Seen**: the first time the tank is near the gull (the driver's 'seen', SEEN_M) and in the player's view (in front
 *   of the gull within VIEW_HALF, or within NEAR_M whichever way it faces, and nothing in the way), it is seen
 *   (`stats.seen`); Mother speaks once a file, after the lessons, into a quiet radio (Mission.radioQuiet), while it is
 *   in view or was within SEEN_FRESH_S (U-6). Everything else is the garrison's paperwork.
 * - **A whistle**: the commander blows his whistle at a gull standing in the road. It is only a whistle.
 * - **A shoo**: a gull riding it for a few seconds is waved off it (Gull.shove), never hurt.
 * - **A report**: the commander writes it down. A toast with the form's number; nothing else comes of it.
 * - **A splat**: the gull's droppings on the tank are an incident with a form number.
 */
import { Mode } from './gull';
import type { Mission } from './mission';
import type { GarrisonEvent } from './movers';
import type { TankPatrol } from './tankPatrol';
import type { V3 } from './world';

/** The tank's number, painted on its turret (src/render/period/vehicles.ts). */
export const TANK_NUMBER = '217';
/** The garrison's form for a gull on a vehicle of the garrison, and for what a gull left on one. */
export const FORM_RIDE = 'Form 36-T';
export const FORM_SPLAT = 'Form 36-T(b)';
/** (U-6) The files whose first round of the tank begins by the station, soon after the start (TankPatrol.reset `early`). */
export const TANK_EARLY: Readonly<Record<string, boolean>> = { m1: true, free: true };
/** In the player's view: within this of the way the gull faces (rad), and this near (m). */
export const VIEW_HALF = (65 * Math.PI) / 180;
export const VIEW_M = 110;
/** This near (m) it is met whichever way the gull faces: it is loud, and beside the player. */
export const NEAR_M = 25;
/** Mother may still speak of it this long after it was last in view (s): a radio that falls quiet late keeps the line. */
export const SEEN_FRESH_S = 45;

export class GarrisonPlay {
  readonly stats = { seen: 0, whistles: 0, shooed: 0, reports: 0, splats: 0 };
  /** The driver has said it is near: from now on it is looked for in the player's view. When it was first in view (s). */
  private near = false;
  seenAt: number | undefined;
  /** When it was last in view (s), and whether the gull has yet left the ground. */
  private lastSeenAt: number | undefined;
  private flown = false;

  constructor(private readonly m: Mission) {}

  /**
   * The tank may set out now: in play, and not in a file's lessons. (The lead) Where the first round is brought forward
   * (TankPatrol.early) it sets out as the gull first leaves the ground, lessons or no: it crosses the end of the street
   * while the player learns to land, which is the premise in one picture. Nothing is said of it during a lesson (step).
   */
  allowed(): boolean {
    const m = this.m;
    if (!m.running) return false;
    if (!m.inLessons()) return true;
    return this.flown && !!this.driver?.early;
  }

  /** Whether the tank is in the player's view: out, near, in front of the gull (or beside it), and nothing in the way. */
  inView(): boolean {
    const d = this.driver;
    if (!d || !d.tank.active || d.tank.hidden) return false;
    const g = this.m.gull;
    const p = d.tank.pose;
    const de = p.e - g.pos.e;
    const dn = p.n - g.pos.n;
    const far = Math.hypot(de, dn);
    if (far > VIEW_M) return false;
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(de, dn) - g.yaw), Math.cos(Math.atan2(de, dn) - g.yaw)));
    if (far > NEAR_M && off > VIEW_HALF) return false;
    const eye = g.eye();
    return this.m.world.lineOfSight(eye, { e: p.e, n: p.n, h: p.h + 2.2 }) || this.m.world.lineOfSight(eye, { e: p.e, n: p.n, h: p.h + 3.2 });
  }

  /** Each step in play: the tank first in view is seen; Mother's line after the lessons, into a quiet radio. */
  step(): void {
    const m = this.m;
    const g = m.gull;
    if (!this.flown && g.isAirborne() && g.timeInMode > 0.3) this.flown = true;
    if (!this.near || m.hasSaid('garrison_seen')) return;
    if (this.inView()) {
      if (this.seenAt === undefined) {
        this.seenAt = m.elapsed;
        this.stats.seen++;
        const p = this.driver!.tank.pose;
        m.sfx('whistle', { e: p.e, n: p.n, h: p.h + 2.6 }, -14, 0.8);
      }
      this.lastSeenAt = m.elapsed;
    }
    if (this.lastSeenAt === undefined || m.elapsed - this.lastSeenAt > SEEN_FRESH_S) return;
    if (!m.inLessons() && m.radioQuiet()) m.sayLineOnce('garrison_seen', 'common.garrison_tank');
  }

  get driver(): TankPatrol | undefined {
    return this.m.world.movers.driver<TankPatrol>('garrison');
  }

  onEvent(ev: GarrisonEvent): void {
    const m = this.m;
    switch (ev.what) {
      case 'seen':
        // Near: from now on it is looked for in the player's view (step).
        this.near = true;
        return;
      case 'whistle':
        this.stats.whistles++;
        m.sfx('whistle', ev.at, -4, 1.1);
        if (this.stats.whistles === 1) m.toast(`Tank ${TANK_NUMBER} waits for a gull in the road`, 'info');
        return;
      case 'shoo': {
        const g = m.gull;
        if (g.mode !== Mode.Ground) return;
        if (ev.push) g.shove(ev.push);
        m.sfx('whistle', ev.at, -3, 1.2);
        m.sfx('squawk', g.pos, -6, 1.25);
        this.stats.shooed++;
        return;
      }
      case 'report':
        this.stats.reports++;
        m.toast(`Tank ${TANK_NUMBER} reports a gull aboard. ${FORM_RIDE}, in triplicate`, 'info');
        return;
    }
  }

  /** The gull's droppings came down on (e, n, h): on the tank? */
  splat(at: V3): boolean {
    const d = this.driver;
    if (!d?.splatAt(at)) return false;
    this.stats.splats++;
    if (this.stats.splats === 1) this.m.toast(`Tank ${TANK_NUMBER}: incident, gull, one. ${FORM_SPLAT}. The pigeons are blamed`, 'info');
    return true;
  }
}
