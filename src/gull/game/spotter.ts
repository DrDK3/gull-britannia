/**
 * A spotter: a man with binoculars somewhere high, and the perception rule that goes with him. File 3's Sgt Sorokin
 * on St Saviour's tower is the first; anyone who reads legs from a distance (a searchlight on a bridge) is the same.
 *
 * - His glass is a narrow cone (`widthDeg` across, `range` long) that sweeps a fixed path of points: it pans from one
 *   to the next and holds on each for a while (a chimney, a gutter, a boat).
 * - A moving glass reads nothing, and neither does it read a gull in the air or afloat: legs are read on a gull that
 *   is standing. A gull standing in the glass for `readTime` seconds is read; once a look (it can be read again when
 *   the glass comes back to it, or it comes back into the glass).
 * - Gulls standing within `companyRadius` of it are read first, `readTime` each: in a crowd it takes longer, and the
 *   glass may move on first.
 * - Anything shiny lying where he can see it, near the glass, takes his eye: he holds the glass on it for
 *   `shinyHold` seconds (once a pass).
 * - The glass glints every `glintEvery` seconds: his tell, and the way to tell where he is looking.
 * - The mission can point the glass at a commotion for a while (`hold`).
 * - (walkout, D108) Something shiny carried in flight (`SpotterHost.carriedShiny`: File 3's tin, in the beak) that
 *   passes within `glintCatchDeg` of the glass, in plain sight, takes it too: the glass follows it (`why: 'glint'`)
 *   until it has been out of his sight for `glintLoseS`, or `glintMaxS` have gone. It reads nothing in the air; a gull
 *   that lands while the glass is on it is standing in the glass, and read as any other.
 *
 * It needs a man to stand in it: `syncGuard` keeps a Guard (offDuty, so his own eyes do nothing) pointed where the
 * glass points, with his routine as the sweep, so that his tag label reads "the Boat Float, middle · 4 s".
 *
 * DOM-free and deterministic: no randomness at all.
 */
import type { AmbientGull } from './ambient';
import type { Guard, RoutineStep } from './guard';
import { Mode, type Gull } from './gull';
import { ItemState, type Item } from './items';
import { v3, type V3 } from './world';

const DEG = Math.PI / 180;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A place the glass stops on. `watch`: a stop where he is looking at what matters (for the HUD's "Watching"). */
export interface SweepPoint {
  at: V3;
  hold: number;
  label: string;
  watch?: boolean;
}

export interface SpotterHost {
  readonly gull: Gull;
  readonly items: readonly Item[];
  readonly ambient: readonly AmbientGull[];
  lineOfSight(a: V3, b: V3): boolean;
  /** (walkout) Where a shiny thing is being carried through the air now, if one is (File 3's tin in a flying beak). */
  carriedShiny?(): V3 | undefined;
  /** (walkout) The gull has that shiny thing in its beak, flying or not. */
  carrying?(): boolean;
}

export type SpotterEvent =
  /** The gull is standing in the glass, the first time. */
  | { kind: 'in_glass' }
  /** The gull has been read: its legs are seen (for Scrumpy, the ring). */
  | { kind: 'read' }
  /** The glass moved on while it was reading the gulls around Scrumpy. */
  | { kind: 'passed_over'; company: number }
  /** Something shiny has his eye. */
  | { kind: 'shiny'; item: Item }
  /** (walkout) Something shiny in the air has his eye: the glass follows it. */
  | { kind: 'glint' }
  /** (walkout) The thing he followed is out of his sight: the glass goes back to its sweep. */
  | { kind: 'glint_lost' };

export class Spotter {
  /** How far the glass reaches (m), and how wide and tall the cone is (whole angles, degrees). */
  range = 140;
  widthDeg = 6;
  heightDeg = 10;
  /** Seconds to read one standing gull's legs. */
  readTime = 2.5;
  /** Other gulls standing this near (m, in plan) are read first. */
  companyRadius = 3.5;
  /** Seconds the glass stays on something shiny, and how far off the glass it can be and still take his eye. */
  shinyHold = 6;
  shinyCatchDeg = 15;
  /** Seconds between glints of the glass. */
  glintEvery = 2;
  /** How fast the glass pans (rad/s). */
  panRate = 7 * DEG;
  /**
   * (walkout) A glint in the air takes his eye this near the glass (degrees, across and up); he follows it until it
   * has been out of his sight this long, or this long in all (s), and is not taken again by one for this long after (s).
   */
  glintCatchDeg = 7.5;
  glintLoseS = 1.5;
  glintMaxS = 15;
  glintAgainS = 4;
  private glintOut = 0;
  private glintRest = 0;

  /** Where the glass points now: compass yaw (rad) and pitch (rad, > 0 up). */
  yaw = 0;
  pitch = 0;
  /** The sweep point being panned to, or held on. */
  index = 0;
  phase: 'pan' | 'hold' = 'hold';
  private holdLeft = 0;
  /** Something other than the sweep has the glass: what, where, and for how much longer. */
  holding: { why: 'shiny' | 'commotion' | 'glint' | 'watch'; at: V3; left: number; label: string; item?: Item } | undefined;
  /** The gull is in the glass now (in any mode), and standing in it. */
  inGlass = false;
  standingInGlass = false;
  /** Seconds the gull has stood in the glass, and the seconds it would take to read it (with its company). */
  progress = 0;
  need = 0;
  /** Standing gulls near Scrumpy, in the glass with it. */
  company = 0;
  /** The gull has been read at least once; how many times; and it has been read on this look already (it is not read
   * again until the glass has left it, or it has left the glass). */
  read = false;
  reads = 0;
  private readThisLook = false;
  /** Ever stood in the glass; ever passed over among others. */
  everInGlass = false;
  passedOver = 0;
  /** The glass is glinting this step (the view flashes it). */
  glint = false;
  private glintT = 0;
  private readonly shinyCooldown = new Map<Item, number>();
  /** What happened, drained by the mission each step. */
  events: SpotterEvent[] = [];

  constructor(
    readonly host: SpotterHost,
    readonly eye: V3,
    readonly points: SweepPoint[],
  ) {
    const a = this.aimOf(points[0]!.at);
    this.yaw = a.yaw;
    this.pitch = a.pitch;
    this.holdLeft = points[0]!.hold;
  }

  /**
   * (beats, Y-6) Begin the sweep at stop `index`, `held` seconds into its hold, the glass on it: a file's start from its
   * own stream, so that no two starts see the same round.
   */
  startAt(index: number, held: number): void {
    const k = ((index % this.points.length) + this.points.length) % this.points.length;
    const p = this.points[k]!;
    const a = this.aimOf(p.at);
    this.index = k;
    this.yaw = a.yaw;
    this.pitch = a.pitch;
    this.phase = 'hold';
    this.holdLeft = Math.max(0.2, p.hold - held);
  }

  /** Compass yaw and pitch from the eye to a point. */
  aimOf(p: V3): { yaw: number; pitch: number } {
    const de = p.e - this.eye.e;
    const dn = p.n - this.eye.n;
    return { yaw: Math.atan2(de, dn), pitch: Math.atan2(p.h - this.eye.h, Math.max(Math.hypot(de, dn), 0.1)) };
  }

  /** The unit vector the glass points along. */
  get look(): V3 {
    const c = Math.cos(this.pitch);
    return v3(Math.sin(this.yaw) * c, Math.cos(this.yaw) * c, Math.sin(this.pitch));
  }

  /** In range of the glass at all (wherever it is pointing). */
  inRange(p: V3): boolean {
    return Math.hypot(p.e - this.eye.e, p.n - this.eye.n, p.h - this.eye.h) <= this.range;
  }

  /** How far off the glass a point is, across and up (rad). */
  private offGlass(p: V3): { across: number; up: number } {
    const a = this.aimOf(p);
    return { across: Math.abs(wrap(a.yaw - this.yaw)), up: Math.abs(a.pitch - this.pitch) };
  }

  /** Is the point in the glass now: in range, inside the cone, in plain sight? */
  sees(p: V3): boolean {
    if (!this.inRange(p)) return false;
    const o = this.offGlass(p);
    if (o.across > (this.widthDeg / 2) * DEG || o.up > (this.heightDeg / 2) * DEG) return false;
    return this.host.lineOfSight(this.eye, p);
  }

  /** The glass is moving (between stops), so it reads nothing. */
  get panning(): boolean {
    return !this.holding && this.phase === 'pan';
  }

  /** What the glass is on now, in words: the stop, or what has taken it. */
  get label(): string {
    return this.holding ? this.holding.label : this.points[this.index]!.label;
  }

  /** Point the glass at something for a while (a commotion). */
  hold(at: V3, seconds: number, label: string): void {
    this.holding = { why: 'commotion', at: { ...at }, left: seconds, label };
  }

  /**
   * (walkout) Hold the glass on a place for a while, reading what stands there: a man who has lost something there
   * and waits for it to show again (File 3: the bank's roof, where the tin went out of his sight).
   */
  holdOn(at: V3, seconds: number, label: string): void {
    this.holding = { why: 'watch', at: { ...at }, left: seconds, label };
  }

  /** Seconds to pan from the stop before `i` to `i`. */
  panTime(i: number): number {
    const a = this.aimOf(this.points[(i + this.points.length - 1) % this.points.length]!.at);
    const b = this.aimOf(this.points[i]!.at);
    return Math.hypot(wrap(b.yaw - a.yaw) * Math.cos((a.pitch + b.pitch) / 2), b.pitch - a.pitch) / this.panRate;
  }

  /** One stop of the sweep, pan included (s). */
  segmentTime(i: number): number {
    return this.panTime(i) + this.points[i]!.hold;
  }

  /** The whole sweep (s). */
  get sweepTime(): number {
    let t = 0;
    for (let i = 0; i < this.points.length; i++) t += this.segmentTime(i);
    return t;
  }

  /** Seconds until the glass leaves what it is on now (the stop, or what has taken it). */
  get timeLeft(): number {
    if (this.holding) return this.holding.left;
    if (this.phase === 'hold') return this.holdLeft;
    const b = this.aimOf(this.points[this.index]!.at);
    return Math.hypot(wrap(b.yaw - this.yaw) * Math.cos(this.pitch), b.pitch - this.pitch) / this.panRate + this.points[this.index]!.hold;
  }

  /** Seconds since the glass last glinted (the view flashes it). */
  get sinceGlint(): number {
    return this.glintT;
  }

  /** Turn the glass towards (yaw, pitch) at `rate`; true when it is there. */
  private panTo(yaw: number, pitch: number, rate: number, dt: number): boolean {
    const dy = wrap(yaw - this.yaw);
    const dp = pitch - this.pitch;
    const d = Math.hypot(dy * Math.cos(this.pitch), dp);
    const step = rate * dt;
    if (d <= step || d < 1e-6) {
      this.yaw = yaw;
      this.pitch = pitch;
      return true;
    }
    this.yaw = wrap(this.yaw + (dy * step) / d);
    this.pitch += (dp * step) / d;
    return false;
  }

  update(dt: number): void {
    this.glintT += dt;
    this.glint = false;
    if (this.glintT >= this.glintEvery) {
      this.glintT -= this.glintEvery;
      this.glint = true;
    }
    for (const [it, t] of this.shinyCooldown) {
      if (t - dt <= 0) this.shinyCooldown.delete(it);
      else this.shinyCooldown.set(it, t - dt);
    }
    this.glintRest = Math.max(this.glintRest - dt, 0);
    if (this.holding?.why === 'glint') this.followGlint(dt);
    else if (this.holding) {
      const h = this.holding;
      const a = this.aimOf(h.at);
      this.panTo(a.yaw, a.pitch, this.panRate * 3, dt);
      if (h.item) h.at = { ...h.item.pos };
      h.left -= dt;
      // A shiny thing taken away (by a gull) lets the glass go at once.
      if (h.left <= 0 || (h.item && !restingShiny(h.item))) {
        this.holding = undefined;
        // Back to the stop it left, panning.
        this.phase = 'pan';
      }
    } else if (this.phase === 'pan') {
      const a = this.aimOf(this.points[this.index]!.at);
      if (this.panTo(a.yaw, a.pitch, this.panRate, dt)) {
        this.phase = 'hold';
        this.holdLeft = this.points[this.index]!.hold;
      }
    } else {
      this.holdLeft -= dt;
      if (this.holdLeft <= 0) {
        this.index = (this.index + 1) % this.points.length;
        this.phase = 'pan';
      }
    }
    if (!this.holding) this.lookForGlint();
    if (!this.holding) this.lookForShiny();
    this.readGull(dt);
  }

  /** (walkout) Something shiny carried in the air, near the glass and in plain sight, takes his eye. */
  private lookForGlint(): void {
    const p = this.host.carriedShiny?.();
    if (!p || this.glintRest > 0 || !this.inRange(p)) return;
    const o = this.offGlass(p);
    if (o.across > this.glintCatchDeg * DEG || o.up > this.glintCatchDeg * DEG) return;
    if (!this.host.lineOfSight(this.eye, p)) return;
    this.holding = { why: 'glint', at: { ...p }, left: this.glintMaxS, label: 'something shiny, flying' };
    this.glintOut = 0;
    this.events.push({ kind: 'glint' });
  }

  /**
   * (walkout) The glass on a glint: it follows the thing (fast, as a man follows a bird with binoculars) while he can see
   * it, the gull's feet included: carried on a gull that has landed, it is where the gull stands.
   */
  private followGlint(dt: number): void {
    const h = this.holding!;
    const g = this.host.gull;
    const p = this.host.carriedShiny?.() ?? (this.host.carrying?.() ? v3(g.pos.e, g.pos.n, g.pos.h) : undefined);
    if (p) h.at = { ...p };
    const a = this.aimOf(h.at);
    this.panTo(a.yaw, a.pitch, this.panRate * 4, dt);
    h.left -= dt;
    const seen = !!p && this.inRange(p) && this.host.lineOfSight(this.eye, p);
    this.glintOut = seen ? 0 : this.glintOut + dt;
    if (h.left <= 0 || this.glintOut >= this.glintLoseS) {
      this.holding = undefined;
      this.phase = 'pan';
      this.glintRest = this.glintAgainS;
      this.events.push({ kind: 'glint_lost' });
    }
  }

  /**
   * (walkout) Where the glass will point over the next `seconds`, a sample every `step`, if nothing takes it: what it
   * holds now runs out, then the sweep goes on. (A glint it follows now is not predicted: ask `holding` first.)
   */
  aimsAhead(seconds: number, step = 0.25): { yaw: number; pitch: number }[] {
    let yaw = this.yaw;
    let pitch = this.pitch;
    let index = this.index;
    let phase = this.phase;
    let holdLeft = this.holdLeft;
    let held = this.holding && this.holding.why !== 'glint' ? { at: this.holding.at, left: this.holding.left } : undefined;
    if (this.holding?.why === 'glint') phase = 'pan';
    const out: { yaw: number; pitch: number }[] = [];
    const pan = (to: V3, rate: number, dt: number): boolean => {
      const b = this.aimOf(to);
      const dy = wrap(b.yaw - yaw);
      const dp = b.pitch - pitch;
      const d = Math.hypot(dy * Math.cos(pitch), dp);
      const s = rate * dt;
      if (d <= s || d < 1e-6) {
        yaw = b.yaw;
        pitch = b.pitch;
        return true;
      }
      yaw = wrap(yaw + (dy * s) / d);
      pitch += (dp * s) / d;
      return false;
    };
    for (let t = 0; t <= seconds + 1e-9; t += step) {
      out.push({ yaw, pitch });
      if (held) {
        pan(held.at, this.panRate * 3, step);
        held.left -= step;
        if (held.left <= 0) {
          held = undefined;
          phase = 'pan';
        }
      } else if (phase === 'pan') {
        if (pan(this.points[index]!.at, this.panRate, step)) {
          phase = 'hold';
          holdLeft = this.points[index]!.hold;
        }
      } else {
        holdLeft -= step;
        if (holdLeft <= 0) {
          index = (index + 1) % this.points.length;
          phase = 'pan';
        }
      }
    }
    return out;
  }

  /** (walkout) How far off an aim a point is, across (rad), as the glass sees it. */
  acrossFrom(aim: { yaw: number }, p: V3): number {
    return Math.abs(wrap(this.aimOf(p).yaw - aim.yaw));
  }

  /** Something shiny lying near the glass, where he can see it, takes his eye. */
  private lookForShiny(): void {
    for (const it of this.host.items) {
      if (!it.shiny || !restingShiny(it) || this.shinyCooldown.has(it)) continue;
      const p = v3(it.pos.e, it.pos.n, it.pos.h + 0.05);
      if (!this.inRange(p)) continue;
      const o = this.offGlass(p);
      if (o.across > this.shinyCatchDeg * DEG || o.up > this.shinyCatchDeg * DEG) continue;
      if (!this.host.lineOfSight(this.eye, p)) continue;
      this.holding = { why: 'shiny', at: p, left: this.shinyHold, label: 'something shiny', item: it };
      // Not again until the sweep has gone round.
      this.shinyCooldown.set(it, this.shinyHold + this.sweepTime * 0.5);
      this.events.push({ kind: 'shiny', item: it });
      return;
    }
  }

  private readGull(dt: number): void {
    const g = this.host.gull;
    const p = g.pos;
    this.inGlass = this.sees(p);
    const standing = g.mode === Mode.Ground;
    // A glass that is moving reads nothing, nor one up at a commotion in the air; and nobody reads a leg in flight or
    // afloat.
    const reading = this.inGlass && standing && !this.panning && this.holding?.why !== 'commotion';
    this.standingInGlass = this.inGlass && standing;
    if (!reading) {
      this.readThisLook = false;
      if (this.progress >= this.readTime && this.company > 0) {
        this.passedOver++;
        this.events.push({ kind: 'passed_over', company: this.company });
      }
      this.progress = 0;
      if (!this.standingInGlass) this.company = 0;
      return;
    }
    if (this.readThisLook) return;
    let company = 0;
    for (const a of this.host.ambient) if (!a.airborne && Math.hypot(a.pos.e - p.e, a.pos.n - p.n) <= this.companyRadius) company++;
    this.company = company;
    this.need = this.readTime * (1 + company);
    if (!this.everInGlass) {
      this.everInGlass = true;
      this.events.push({ kind: 'in_glass' });
    }
    this.progress += dt;
    if (this.progress >= this.need) {
      this.read = true;
      this.reads++;
      this.readThisLook = true;
      this.progress = 0;
      this.events.push({ kind: 'read' });
    }
  }

  /** The sweep as a guard's routine (one step a stop, all where he stands), for his tag label. */
  routineFor(at: { e: number; n: number }): RoutineStep[] {
    return this.points.map((p, i) => ({ e: at.e, n: at.n, yaw: this.aimOf(p.at).yaw, wait: this.segmentTime(i), anim: 'glass', label: p.label, watch: p.watch }));
  }

  /**
   * Keep the man pointed where the glass points, his routine's playhead on the stop the glass is on and its clock on
   * the glass's: call after his own update, each step.
   */
  syncGuard(g: Guard): void {
    if (g.stepIndex() !== this.index) g.jumpToStep(this.index);
    const st = g.routine[this.index];
    if (st) {
      // His step's clock reads the glass's: (wait − time left) is how long he has been on it.
      const spent = (st.wait ?? 0) - g.stepTimeLeft;
      st.wait = Math.max(spent, 0) + this.timeLeft + 0.05;
      st.label = this.points[this.index]!.label;
    }
    g.bodyYaw = this.yaw;
    g.headYaw = 0;
    g.headPitch = Math.max(-0.6, Math.min(0.6, this.pitch));
    g.anim = 'glass';
    g.telling = this.holding ? this.holding.label : undefined;
  }
}

/** A shiny thing lying still where it can be seen: placed, or dropped and come to rest, not in the water. */
function restingShiny(it: Item): boolean {
  if (it.state !== ItemState.Placed && it.state !== ItemState.Loose) return false;
  if (it.onWater) return false;
  return it.vel.e === 0 && it.vel.n === 0 && it.vel.h === 0;
}
