/**
 * A pilot for tests: plays a mission through the player's inputs only. It turns the view as a hand on a mouse does
 * (Gull.look, rate-limited), holds the same control flags the keys set, and presses Q, E and G through the mission's
 * own entry points. It never places the gull, the guards or the parade, and never spawns a drop: whatever it achieves,
 * a player could.
 */
import { Mode, NO_CONTROLS, STEADY_LEVEL, type GullControls, type Perch } from '../../src/gull/game/gull';
import type { Mission } from '../../src/gull/game/mission';
import type { V3 } from '../../src/gull/game/world';

export const DT = 1 / 60;
/** How fast the pilot turns the view (rad/s): a brisk but ordinary sweep of the mouse. */
const LOOK_RATE = 3.2;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class Pilot {
  /** Seconds flown. */
  t = 0;

  constructor(readonly m: Mission) {}

  get g() {
    return this.m.gull;
  }

  /** One simulation step holding these controls; `poop` is a press of Q on this step. */
  step(c: Partial<GullControls> = {}, poop = false): void {
    this.m.step(DT, { ...NO_CONTROLS, ...c }, poop);
    this.t += DT;
  }

  /** Hold these controls for a time, or until `until` is true. Returns whether it became true. */
  hold(seconds: number, c: Partial<GullControls> = {}, until?: () => boolean): boolean {
    for (let i = 0; i < seconds * 60; i++) {
      this.step(c);
      if (until?.()) return true;
    }
    return until ? until() : true;
  }

  /**
   * Move the mouse towards this heading and pitch, for one step. In the air the heading is where the pilot wants to
   * go over the ground: like a player who has learnt the wind, it heads a little into a crosswind (it reads the wind
   * the gull is in, which a player sees as drift).
   */
  look(yaw: number, pitch: number, crab = true): void {
    const g = this.g;
    if (crab && g.mode === Mode.Air && g.airSpeed > 3) {
      const w = g.wind;
      const cross = w.e * Math.cos(yaw) - w.n * Math.sin(yaw);
      yaw -= Math.asin(clamp(cross / g.airSpeed, -0.6, 0.6));
    }
    g.look(clamp(wrap(yaw - g.yaw), -LOOK_RATE * DT, LOOK_RATE * DT), clamp(pitch - g.pitch, -LOOK_RATE * DT, LOOK_RATE * DT));
  }

  /**
   * The view pitch that asks for this climb angle of the path (rad), in the gull's style of flight: in steady flight
   * a view near level holds the height, and beyond that margin the path follows the view less it (gull.ts). A player
   * learns this as "look a little further down to come down"; in natural flight the two are the same.
   */
  viewFor(path: number): number {
    if (this.g.flight !== 'steady' || path === 0) return path;
    return Math.sign(path) * (Math.abs(path) * ((1.35 - STEADY_LEVEL) / 1.35) + STEADY_LEVEL);
  }

  /** Move the mouse so as to fly this heading and climb angle (rad), for one step. */
  fly(yaw: number, path: number): void {
    this.look(yaw, this.viewFor(path));
  }

  /**
   * Wait on the wing, for one step: in steady flight a gull left alone flies straight on, so a player waiting turns
   * it in a wide circle where it is (the view a little to one side, level).
   */
  circle(): void {
    const g = this.g;
    this.look(Math.atan2(g.flyDir.e, g.flyDir.n) + 0.6, 0);
  }

  /**
   * Move the mouse towards a point in the world, for one step (from the gull's eye). With `crab` false the view is put
   * on the point itself, not headed into the wind: a player putting the landing assist's mark on a small spot.
   */
  lookAt(p: V3, crab = true): void {
    const eye = this.g.eye();
    this.look(Math.atan2(p.e - eye.e, p.n - eye.n), Math.atan2(p.h - eye.h, Math.max(Math.hypot(p.e - eye.e, p.n - eye.n), 0.1)), crab);
  }

  /** Space until airborne. */
  takeOff(): boolean {
    return this.hold(3, { flap: true }, () => this.g.mode === Mode.Air);
  }

  /**
   * Fly to within `radius` (m, in plan) of a point, holding its height: view on the point, W for speed, Space to
   * climb, a glide to come down. Returns whether it got there in time.
   */
  flyTo(to: V3, radius: number, seconds: number, each?: () => void): boolean {
    const g = this.g;
    for (let i = 0; i < seconds * 60; i++) {
      const de = to.e - g.pos.e;
      const dn = to.n - g.pos.n;
      const flat = Math.hypot(de, dn);
      if (flat < radius) return true;
      // Like a player, it keeps clear of a roof in its way: over whatever stands on the line ahead, by a couple of
      // metres, until it is past.
      const dh = Math.max(to.h, this.clearance(de / flat, dn / flat, Math.min(flat, 30)) + 2.5) - g.pos.h;
      // Aim a little above or below the level to correct height, never steeply.
      this.fly(Math.atan2(de, dn), clamp(Math.atan2(dh, Math.max(flat, 12)), -0.5, 0.45));
      const c: Partial<GullControls> = {};
      if (g.mode !== Mode.Air) c.flap = true;
      else {
        c.forward = g.airSpeed < 13;
        c.flap = dh > 1.5 && g.airSpeed < 15;
      }
      this.step(c);
      each?.();
    }
    return false;
  }

  /** The highest thing standing on the line ahead (m ODN), out to `reach` metres along (de, dn). */
  clearance(de: number, dn: number, reach: number): number {
    const g = this.g;
    const w = this.m.world;
    let top = -Infinity;
    for (let s = 2; s <= reach; s += 1.5) top = Math.max(top, w.cellTop(g.pos.e + de * s, g.pos.n + dn * s));
    return top;
  }

  /** Come down onto a perch: approach above it, then R (landing assist) with the view on it. */
  landOn(p: Perch, seconds = 40): boolean {
    const g = this.g;
    if (!this.flyTo({ e: p.pos.e, n: p.pos.n, h: p.pos.h + 5 }, 16, seconds)) return false;
    for (let i = 0; i < 20 * 60; i++) {
      if (g.perch === p && g.mode === Mode.Ground) return true;
      this.lookAt(p.pos);
      this.step(g.mode === Mode.Air ? { land: true } : {});
    }
    return g.perch === p;
  }
}
