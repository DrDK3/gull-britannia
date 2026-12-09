/**
 * Mission 2's parade and flock. DOM-free.
 *
 * Marcher: a soldier on parade. Marches in formation, eyes front (a soldier on parade does not look up). Flinches
 * when hit; scatters when the formation breaks; then shuffles back into line, and, once there, re-forms in No. 4
 * Section's own style: a salute that runs down the ranks and back, a beat out of step (the Marshal laughs; the
 * Colonel claims it). That is a pose only: nothing in play reads it, and it draws on no generator.
 *
 * AllyGull: a gull of the Bomber Wing. Roosts until signalled, then flies in a box on the player's wing, releases on
 * the leader's release (each gull as it comes over its own mark). After a pass that failed it comes round and re-forms
 * on the leader with a fresh load; after one that worked it circles the target once and returns to the roost to reload.
 */
import type { Gull } from './gull';
import { Rng } from './rng';
import { add, dist, lerpAngle, scale, sub, v3, type V3 } from './world';

export const MarchState = { March: 0, Halt: 1, Chaos: 2, Reform: 3 } as const;
export type MarchStateId = (typeof MarchState)[keyof typeof MarchState];

const STILL: V3 = v3();
/** The column's pace (m/s): the walk cycle is timed to it. */
const MARCH_PACE = 1.3;
/** On the march, how hard a man closes on his slot (1/s), the most he adds to the pace to do it (m/s), and the least
 * of the pace he keeps when he is ahead of it (so that he never stops while the column marches). */
const SLOT_GAIN = 1.5;
const SLOT_CATCH_UP = 1.0;
const MIN_PACE = 0.6;

export const CHAOS_LINES = ['My eyes!', 'Medic!', 'It’s in my HAT!', 'Air raid!', 'Not the greatcoat!', 'Mama!', 'Gulls! GULLS!', 'Which way is front?!'];

/**
 * Where the men may run when a formation breaks: metres north, and metres east. With `lineE` the bounds east and west
 * are measured from that line at each `n` (File 2: the road bears a little east going north, and the area with it).
 */
export interface ChaosArea {
  eMin: number;
  eMax: number;
  nMin: number;
  nMax: number;
  lineE?: (n: number) => number;
}

export class Marcher {
  state: MarchStateId = MarchState.March;
  pos: V3;
  /** Where his slot in the formation is now, and how it is moving (m/s): the column's pace, or still. */
  target: V3;
  targetVel: V3 = v3();
  /** How fast he moved over the last step (m/s, over the ground). */
  speed = 0;
  heading = 0;
  yaw = 0;
  hits = 0;
  anim = 'march';
  phase = 0;
  moving = false;
  running = false;
  capOff = false;
  speech: { text: string; t: number } | undefined;
  private t: number;
  private flinch = 0;
  private chaosTarget: V3 = v3();
  private chaosTimer = 0;
  /** Seconds since the order to re-form (the style is timed from it). handoff: (squad) No. 4 Section's re-form. */
  private reformT = 0;

  constructor(
    readonly id: string,
    /** Offset in the formation: x across (right), y back (m). An about turn swaps it end for end (Mission2). */
    readonly slot: { x: number; y: number },
    pos: V3,
    private readonly rng: Rng,
    private readonly ground: (e: number, n: number) => number,
  ) {
    this.pos = { ...pos };
    this.target = { ...pos };
    this.t = rng.next() * 3;
  }

  say(text: string, dur = 2.2): void {
    this.speech = { text, t: dur };
  }

  onHit(): void {
    this.hits++;
    this.flinch = 1.2;
    if (this.state === MarchState.March && this.rng.next() < 0.6) this.say(this.rng.pick(['Ugh!', 'Eyes front…', 'Steady…', 'Not now…']), 1.6);
  }

  startChaos(centre: V3, area: ChaosArea): void {
    this.state = MarchState.Chaos;
    this.chaosTimer = this.rng.range(0, 0.6);
    this.pickChaos(centre, 9, area);
    if (this.rng.next() < 0.65) this.say(this.rng.pick(CHAOS_LINES), 2.5);
    if (this.rng.next() < 0.5) this.capOff = true;
  }

  private pickChaos(c: V3, r: number, area: ChaosArea): void {
    // (Drawn east first, then north, as always; the bounds east and west are taken where the man will be.)
    const de = this.rng.range(-r, r);
    const n = Math.max(area.nMin, Math.min(area.nMax, c.n + this.rng.range(-r, r)));
    const line = area.lineE ? area.lineE(n) : 0;
    const e = Math.max(line + area.eMin, Math.min(line + area.eMax, c.e + de));
    this.chaosTarget = v3(e, n, 0);
  }

  reform(): void {
    this.state = MarchState.Reform;
    this.reformT = 0;
  }

  update(dt: number, area: ChaosArea): void {
    this.t += dt;
    if (this.speech) {
      this.speech.t -= dt;
      if (this.speech.t <= 0) this.speech = undefined;
    }
    this.flinch = Math.max(this.flinch - dt, 0);
    this.moving = false;
    const e0 = this.pos.e;
    const n0 = this.pos.n;
    this.running = false;
    const toward = (t: V3, spd: number) => {
      const de = t.e - this.pos.e;
      const dn = t.n - this.pos.n;
      const d = Math.hypot(de, dn);
      if (d < 1e-4) return 0;
      const s = Math.min(d, spd * dt);
      this.pos.e += (de / d) * s;
      this.pos.n += (dn / d) * s;
      return d;
    };
    switch (this.state) {
      case MarchState.March:
      case MarchState.Halt: {
        const de = this.target.e - this.pos.e;
        const dn = this.target.n - this.pos.n;
        const d = Math.hypot(de, dn);
        const tv = this.state === MarchState.March ? this.targetVel : STILL;
        const pace = Math.hypot(tv.e, tv.n);
        if (pace > 0.01) {
          // On the march: the column's own pace, and a gentle correction towards his slot. The part of the correction
          // along the line of march is held so that he never stops nor breaks into a run (M2-4: he used to walk at
          // 1.4 m/s until he was on his slot, then stand for a few steps).
          const fe = tv.e / pace;
          const fn = tv.n / pace;
          let ce = de * SLOT_GAIN;
          let cn = dn * SLOT_GAIN;
          const c = Math.hypot(ce, cn);
          if (c > SLOT_CATCH_UP) {
            ce *= SLOT_CATCH_UP / c;
            cn *= SLOT_CATCH_UP / c;
          }
          const along = Math.max(pace * MIN_PACE, Math.min(pace + SLOT_CATCH_UP, pace + ce * fe + cn * fn));
          const across = ce * fn - cn * fe;
          this.pos.e += (fe * along + fn * across) * dt;
          this.pos.n += (fn * along - fe * across) * dt;
          this.moving = true;
        } else if (d > 0.05) {
          // Halted: a few paces to his mark, if he is off it, then still.
          toward(this.target, Math.min(1.4, Math.max(0.4, d * 2)));
          this.moving = d > 0.3;
        }
        this.yaw = lerpAngle(this.yaw, this.heading, 1 - Math.exp(-6 * dt));
        this.anim = this.flinch > 0.6 ? 'flail' : this.moving && this.state === MarchState.March ? 'march' : 'attention';
        break;
      }
      case MarchState.Chaos: {
        this.chaosTimer -= dt;
        const de = this.chaosTarget.e - this.pos.e;
        const dn = this.chaosTarget.n - this.pos.n;
        if (Math.hypot(de, dn) > 0.4) {
          toward(this.chaosTarget, 3.2);
          this.yaw = lerpAngle(this.yaw, Math.atan2(de, dn), 1 - Math.exp(-8 * dt));
          this.moving = this.running = true;
          this.anim = 'flail';
        } else {
          this.anim = ['shoo', 'flail', 'outrage', 'look_up'][Math.floor(this.t * 0.7 + this.slot.x + 2) % 4]!;
          if (this.chaosTimer <= 0) {
            this.chaosTimer = this.rng.range(1.5, 3.5);
            this.pickChaos(this.pos, 6, area);
          }
        }
        break;
      }
      case MarchState.Reform: {
        this.reformT += dt;
        const de = this.target.e - this.pos.e;
        const dn = this.target.n - this.pos.n;
        if (Math.hypot(de, dn) > 0.15) {
          toward(this.target, 2.4);
          this.yaw = lerpAngle(this.yaw, Math.atan2(de, dn), 1 - Math.exp(-6 * dt));
          this.moving = true;
          this.anim = 'idle';
        } else {
          this.yaw = lerpAngle(this.yaw, this.heading, 1 - Math.exp(-6 * dt));
          // In their own style: a salute rippling back from the front rank, the files a little out of step.
          const w = (this.reformT * 2 - this.slot.y * 0.55 - this.slot.x * 0.3) % 2.4;
          this.anim = this.reformT > 1.5 && w > 0 && w < 0.7 ? 'salute' : 'attention';
        }
        break;
      }
    }
    this.pos.h = this.ground(this.pos.e, this.pos.n);
    this.speed = Math.hypot(this.pos.e - e0, this.pos.n - n0) / Math.max(dt, 1e-6);
    // The walk cycle keeps time with his feet: 6.5 a second at the column's pace.
    if (this.moving) this.phase += dt * (this.running ? 9 : this.state === MarchState.March ? (6.5 * Math.min(this.speed, 2.6)) / MARCH_PACE : 6.5);
  }
}

/** A wingman's load for one pass: two drops on each of two releases. */
const LOAD = 4;
/** How long the Wing circles over the target after a pass that failed before it re-forms on the leader (s). */
export const REJOIN_AFTER = 2.5;

export const AllyState = { Roost: 0, Follow: 1, Circle: 2, Return: 3 } as const;
export type AllyStateId = (typeof AllyState)[keyof typeof AllyState];

export class AllyGull {
  state: AllyStateId = AllyState.Roost;
  pos: V3;
  vel: V3 = v3();
  yaw = Math.PI / 2;
  reloadTimer = 0;
  flapping = false;
  flapPhase = 0;
  private circleCentre: V3 = v3();
  private circleT = 0;
  private readonly releaseQueue: { t: number; vel: V3 }[] = [];
  private dropsLeft = 0;
  private rejoin = false;
  private t: number;

  constructor(
    readonly callsign: string,
    readonly roost: V3,
    /** Box slot behind the leader: x right, y up, z back (m). */
    readonly slot: { x: number; y: number; z: number },
    private readonly rng: Rng,
  ) {
    this.pos = { ...roost };
    this.t = rng.next() * 5;
  }

  isReady(): boolean {
    return this.state === AllyState.Roost && this.reloadTimer <= 0;
  }

  /** Whether it has a drop left to give. */
  loaded(): boolean {
    return this.dropsLeft > 0;
  }

  scramble(): void {
    this.state = AllyState.Follow;
    this.dropsLeft = LOAD;
    this.vel = v3(0, 0, 4);
  }

  /**
   * The leader released a drop with velocity `vel`. This gull lets go once for each entry of `along`: the distance
   * (m) along the leader's track, from the leader's mark, at which that drop should land. It flies `slot.z` behind
   * the leader, so it waits until it has covered `slot.z + along` at `closing` (m/s, the speed over whatever is being
   * bombed), and its drop then falls just as the leader's did.
   */
  release(vel: V3, closing: number, along: readonly number[]): void {
    if (!this.canRelease(along.length)) return;
    this.dropsLeft -= along.length;
    for (const a of along) this.releaseQueue.push({ t: this.releaseDelay(a, closing), vel });
  }

  /** Whether it would answer a release of `n` drops now. */
  canRelease(n: number): boolean {
    return this.state === AllyState.Follow && this.dropsLeft >= n;
  }

  /** How long after the leader's release it lets go of the drop meant to land `along` metres past the leader's mark. */
  releaseDelay(along: number, closing: number): number {
    return Math.max(0, (this.slot.z + along) / Math.max(closing, 3));
  }

  slotPosition(leader: Gull): V3 {
    let f = v3(leader.vel.e, leader.vel.n, 0);
    const l = Math.hypot(f.e, f.n);
    f = l < 1 ? leader.flatDir() : scale(f, 1 / l);
    const right = v3(f.n, -f.e, 0);
    return add(add(leader.pos, scale(right, this.slot.x)), v3(-f.e * this.slot.z, -f.n * this.slot.z, this.slot.y));
  }

  /** After a pass that did the job (or when it is no longer wanted): circle the target once, then home to reload. */
  breakOff(centre: V3): void {
    if (this.state === AllyState.Follow) {
      this.state = AllyState.Circle;
      this.circleCentre = { ...centre };
      this.circleT = 0;
      this.rejoin = false;
    }
  }

  /**
   * After a pass that did not break the formation: a short turn over the target, and back onto the leader's wing with
   * a fresh load (M2-2: it used to go home to reload, and the leader had to fly back to the roof to signal again).
   */
  comeRound(centre: V3): void {
    if (this.state !== AllyState.Follow) return;
    this.state = AllyState.Circle;
    this.circleCentre = { ...centre };
    this.circleT = 0;
    this.rejoin = true;
    this.releaseQueue.length = 0;
    this.dropsLeft = LOAD;
  }

  /** Coming round to re-form on the leader. */
  get comingRound(): boolean {
    return this.state === AllyState.Circle && this.rejoin;
  }

  /** The drops this gull will let go of on the leader's release, as distances along the track (m), or none. */
  get pending(): number {
    return this.releaseQueue.length;
  }

  /** Snap into the box (tests). */
  snapTo(leader: Gull): void {
    this.pos = this.slotPosition(leader);
    this.vel = { ...leader.vel };
  }

  update(dt: number, leader: Gull, spawnPoop: (pos: V3, vel: V3) => void): void {
    this.t += dt;
    let desired = this.pos;
    switch (this.state) {
      case AllyState.Roost:
        this.reloadTimer = Math.max(this.reloadTimer - dt, 0);
        this.pos = { ...this.roost };
        this.yaw = lerpAngle(this.yaw, Math.PI / 2 + Math.sin(this.t * 0.3) * 0.4, dt);
        this.flapping = false;
        return;
      case AllyState.Follow:
        desired = this.slotPosition(leader);
        for (let i = this.releaseQueue.length - 1; i >= 0; i--) {
          const q = this.releaseQueue[i]!;
          q.t -= dt;
          if (q.t <= 0) {
            this.releaseQueue.splice(i, 1);
            spawnPoop(add(this.pos, v3(0, 0, -0.25)), add(q.vel, v3(this.rng.range(-0.15, 0.15), this.rng.range(-0.15, 0.15), 0)));
          }
        }
        break;
      case AllyState.Circle: {
        this.circleT += dt;
        const a = this.circleT * 0.9 + this.slot.x;
        desired = add(this.circleCentre, v3(Math.cos(a) * 14, Math.sin(a) * 14, 22 + this.slot.y * 2));
        if (this.rejoin && this.circleT > REJOIN_AFTER) this.state = AllyState.Follow;
        else if (this.circleT > 6) this.state = AllyState.Return;
        break;
      }
      case AllyState.Return:
        desired = add(this.roost, v3(0, 0, 0.4));
        if (dist(this.pos, this.roost) < 0.8) {
          this.state = AllyState.Roost;
          this.reloadTimer = 14;
          this.vel = v3();
          return;
        }
        break;
    }
    const to = sub(desired, this.pos);
    const follow = this.state === AllyState.Follow;
    const maxSpd = follow ? 36 : 16;
    // On the leader's wing: fly the leader's own velocity, plus a correction towards the slot. (A correction alone
    // trails behind the slot by speed / gain: about 4 m at cruising speed, enough to miss a column of men.)
    let want = follow ? add(leader.vel, scale(to, 3)) : scale(to, 2.4);
    const wl = Math.hypot(want.e, want.n, want.h);
    if (wl > maxSpd) want = scale(want, maxSpd / wl);
    const k = 1 - Math.exp(-(follow ? 9 : 4) * dt);
    this.vel = add(this.vel, scale(sub(want, this.vel), k));
    this.pos = add(this.pos, scale(this.vel, dt));
    if (Math.hypot(this.vel.e, this.vel.n) > 0.5) this.yaw = lerpAngle(this.yaw, Math.atan2(this.vel.e, this.vel.n), 1 - Math.exp(-6 * dt));
    this.flapping = this.vel.h > -1 || this.state !== AllyState.Follow;
    if (this.flapping) this.flapPhase += dt * 3.2;
  }
}
