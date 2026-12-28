/**
 * The searchlight on S-197's bridge (File 6's new perception rule): Sgt Sorokin's lamp, the same idea as File 3's glass
 * (spotter.ts) but for the dark, and it reads more than legs.
 *
 * - The beam is a narrow wedge, `widthDeg` across and from `low` to `high` degrees of elevation, that sweeps the river
 *   ahead of the boat from side to side (`sweep` degrees each way of her heading, `period` seconds there and back).
 *   Every third pass it lifts and sweeps the sky.
 * - Anything in the beam is lit out to `reach` metres; a gull in it is seen at `seen` metres, whatever its height.
 * - Low over the water, under the beam's lowest angle, nothing is in it. The castle side of the channel below 10 m,
 *   and anything close over the ground there (under the trees), is never swept: the moon side.
 * - The beam stops on whatever it finds (`stopFor` seconds), following it.
 * - A hit on the lamp's glass blinds it for `blindFor` seconds.
 * - The mission can hold it on something else (the Wing over the bridge) for a while.
 *
 * DOM-free and deterministic: no randomness at all.
 */
import { v3, type V3 } from './world';

const DEG = Math.PI / 180;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** What the lamp needs from the world: lines of sight, the ground under a point, the water, and which side is moon side. */
export interface LightHost {
  lineOfSight(a: V3, b: V3): boolean;
  groundAt(e: number, n: number): number;
  /** The castle side of the channel (the Dartmouth bank): never swept low. */
  castleSide(e: number, n: number): boolean;
  readonly waterLevel: number;
}

/** Something the beam may find: an id, where it is now. */
export interface LightTarget {
  id: string;
  pos: V3;
}

export class Searchlight {
  /** Whole width across (degrees), and the wedge's elevation on the river and in the sky (degrees). */
  widthDeg = 4;
  low = -1.6;
  high = 7;
  skyLow = 7;
  skyHigh = 32;
  /** Degrees each side of the boat's heading it sweeps, and the time for one sweep there and back (s). */
  sweep = 50;
  period = 30;
  /** How far it lights (m), and how far a gull in it is seen (m). */
  reach = 600;
  seen = 250;
  /** It stops on what it finds this long (s); a hit on the glass blinds it this long (s). */
  stopFor = 4;
  blindFor = 15;
  /** After the blindness, how long it reaches only half as far (s). */
  dimFor = 30;
  /** The moon side: below this height above the water (m), or this close over the ground (m), on the castle side. */
  moonHeight = 10;
  moonGround = 4;

  /** The lamp, and the boat's heading (compass, rad); set by the mission each step. */
  pos: V3 = v3();
  heading = 0;
  /** The beam's compass yaw and its elevation now (rad): the middle of the wedge. */
  yaw = 0;
  pitch = 0;
  /** On (lit and not blinded). */
  on = false;
  /** Seconds of sweep so far, and the time (s). */
  private sweepT = 0;
  private t = 0;
  private blindUntil = -1;
  private dimUntil = -1;
  /** What it has stopped on, and until when. */
  private stopped: { target: LightTarget; until: number } | undefined;
  /** Something the mission holds it on: a point, until when, and what it is. */
  private held: { at: () => V3; until: number; label: string } | undefined;
  /** Targets it has stopped on this pass (once a pass each). */
  private found = new Set<string>();
  private pass = 0;

  constructor(private readonly host: LightHost) {}

  get blinded(): boolean {
    return this.t < this.blindUntil;
  }

  /** Seconds of blindness left. */
  get blindLeft(): number {
    return Math.max(0, this.blindUntil - this.t);
  }

  /** What has it now: the label of a hold, the id of what it stopped on, or ''. */
  get busyWith(): string {
    if (this.held && this.t < this.held.until) return this.held.label;
    if (this.stopped && this.t < this.stopped.until) return this.stopped.target.id;
    return '';
  }

  /** In the sky part of its sweep now. */
  get skyward(): boolean {
    return this.pass % 3 === 2;
  }

  /** Blind it (a hit on the glass). For a while after, it reaches half as far: he is cleaning it as he goes. */
  blind(): void {
    this.blindUntil = this.t + this.blindFor;
    this.dimUntil = this.blindUntil + this.dimFor;
    this.stopped = undefined;
  }

  /** How far it reaches now (m): half as far while the glass is being cleaned. */
  get reachNow(): number {
    return this.t < this.dimUntil ? this.reach / 2 : this.reach;
  }

  /** Hold the beam on something (the Wing over the bridge) for `seconds`. */
  hold(at: () => V3, seconds: number, label: string): void {
    this.held = { at, until: this.t + seconds, label };
    this.stopped = undefined;
  }

  /** The wedge's elevation limits now (rad). */
  private band(): { lo: number; hi: number } {
    if (this.skyward) return { lo: this.skyLow * DEG, hi: this.skyHigh * DEG };
    return { lo: this.low * DEG, hi: this.high * DEG };
  }

  /**
   * On the moon side: the castle side of the channel (the host says which that is), and either low over the water or
   * close over the ground there.
   */
  moonSide(p: V3): boolean {
    if (!this.host.castleSide(p.e, p.n)) return false;
    return p.h < this.host.waterLevel + this.moonHeight || p.h - this.host.groundAt(p.e, p.n) < this.moonGround;
  }

  /** Is the point in the beam as it points now (and lit: on, in reach, in sight)? */
  lights(p: V3, reach = this.reachNow): boolean {
    if (!this.on) return false;
    const de = p.e - this.pos.e;
    const dn = p.n - this.pos.n;
    const flat = Math.hypot(de, dn);
    if (flat > reach || flat < 1) return false;
    const bearing = Math.atan2(de, dn);
    if (Math.abs(wrap(bearing - this.yaw)) > (this.widthDeg / 2) * DEG) return false;
    const el = Math.atan2(p.h - this.pos.h, flat);
    const held = this.busyWith !== '';
    if (held) {
      // Following something: a round spot on it, as wide as the beam.
      if (Math.abs(el - this.pitch) > (this.widthDeg / 2) * DEG) return false;
    } else {
      const b = this.band();
      if (el < b.lo || el > b.hi) return false;
    }
    if (this.moonSide(p)) return false;
    return this.host.lineOfSight(this.pos, p);
  }

  /**
   * One step. `targets`: what it can find and stop on (the gull, Mrs Wimbush, the Wing). Returns what it found this
   * step (newly stopped on).
   */
  update(dt: number, lit: boolean, targets: readonly LightTarget[]): LightTarget | undefined {
    this.t += dt;
    this.on = lit && !this.blinded;
    if (!lit) return undefined;
    // Held by the mission: follow that.
    if (this.held && this.t < this.held.until) {
      this.aimAt(this.held.at(), dt, 3.5);
      return undefined;
    }
    this.held = undefined;
    // Stopped on something it found: follow it while it stays lit.
    if (this.stopped && this.t < this.stopped.until && this.on) {
      this.aimAt(this.stopped.target.pos, dt, 3);
      return undefined;
    }
    this.stopped = undefined;
    // The sweep: a triangle wave across the heading; each half is a pass.
    if (!this.blinded) this.sweepT += dt;
    const ph = (this.sweepT % this.period) / this.period;
    const pass = Math.floor((this.sweepT / this.period) * 2);
    if (pass !== this.pass) {
      this.pass = pass;
      this.found.clear();
    }
    const off = (ph < 0.5 ? -1 + 4 * ph : 3 - 4 * ph) * this.sweep * DEG;
    const b = this.band();
    const wantYaw = this.heading + off;
    const wantPitch = (b.lo + b.hi) / 2;
    // It swings across smoothly (the sweep's own pace is set by the wave).
    this.yaw = wrap(this.yaw + wrap(wantYaw - this.yaw) * Math.min(1, dt * 6));
    this.pitch += (wantPitch - this.pitch) * Math.min(1, dt * 2);
    if (!this.on) return undefined;
    for (const tg of targets) {
      if (this.found.has(tg.id)) continue;
      if (!this.lights(tg.pos)) continue;
      this.found.add(tg.id);
      this.stopped = { target: tg, until: this.t + this.stopFor };
      return tg;
    }
    return undefined;
  }

  /**
   * (latefiles) Seconds until the sweep next comes over a point, looking `ahead` s on (that much if it does not): what
   * the player reads off the drawn beam. Nothing to wait for while the lamp is out or blinded, or is held on the Wing.
   */
  clearFor(p: V3, ahead: number): number {
    if (!this.on || (this.held && this.t < this.held.until)) return ahead;
    const de = p.e - this.pos.e;
    const dn = p.n - this.pos.n;
    if (Math.hypot(de, dn) < 1) return ahead;
    const at = Math.atan2(de, dn);
    const near = (this.widthDeg / 2 + 2) * DEG;
    if (this.stopped && this.t < this.stopped.until) return Math.abs(wrap(at - this.yaw)) < near ? 0 : ahead;
    for (let s = 0; s < ahead; s += 0.2) {
      const t = this.sweepT + s;
      if (Math.floor((t / this.period) * 2) % 3 === 2) continue;
      const ph = (t % this.period) / this.period;
      const off = (ph < 0.5 ? -1 + 4 * ph : 3 - 4 * ph) * this.sweep * DEG;
      if (Math.abs(wrap(at - this.heading - off)) < near) return s;
    }
    return ahead;
  }

  private aimAt(p: V3, dt: number, rate: number): void {
    const de = p.e - this.pos.e;
    const dn = p.n - this.pos.n;
    const flat = Math.max(Math.hypot(de, dn), 0.5);
    this.yaw = wrap(this.yaw + wrap(Math.atan2(de, dn) - this.yaw) * Math.min(1, dt * rate));
    this.pitch += (Math.atan2(p.h - this.pos.h, flat) - this.pitch) * Math.min(1, dt * rate);
  }

  /** The beam's direction now (unit vector, e/n/h). */
  get direction(): V3 {
    const c = Math.cos(this.pitch);
    return v3(Math.sin(this.yaw) * c, Math.cos(this.yaw) * c, Math.sin(this.pitch));
  }

  /** The wedge's elevation now, for the drawing: its lowest and highest angles (rad). */
  get wedge(): { lo: number; hi: number } {
    if (this.busyWith) return { lo: this.pitch - (this.widthDeg / 2) * DEG, hi: this.pitch + (this.widthDeg / 2) * DEG };
    return this.band();
  }
}
