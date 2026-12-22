/**
 * (homeward, D94 and D105) File 7's way home: the second beat after the samovar.
 *
 * Two of the Protokol's own gulls, the galley's (Kasha and Pelmen: fat on scraps, proud of the galley, with opinions
 * about visitors), sit on her mainmast's platform all morning, five metres from the ventilator. The drop that goes
 * down it brings them off (CHASE.delay after the hit), after the lead. A gull of hers does not go down to the water,
 * nor under her side, nor under her booms: they will not come below seven metres off her (CHASE.floor, the height the
 * file has taught as "under her guns") nor below her deck's height plus CHASE.overDeck over her and over the lane. So
 * the way home is the flying the file taught: low, under her side, dead ahead. A gull above that floor and within
 * reach is cuffed: a shove, and a second within CHASE.tumbleWithin a tumble; never an incident (no rung), never the
 * file, never the beak's loss (nothing in it is wanted after the hit).
 *
 * Seaman (Gull) Baklanov, fed (the walk-in done), finishes his chips (CHASE.bakAfter), then comes up off the punt, along her port side
 * outside the lighters to the ladder, and sees them off (within CHASE.seeOff of either): they are cooks, he is
 * signals. Left tapping (a lead who knew the way and never brought the chips), he stays on the punt until the chase is
 * over; the lead outflies them alone (they turn back at her range, GUNS.range, or go to lunch after CHASE.max), and he
 * comes over all the same, as the sheet has always said.
 *
 * The file ends when the lead is home on the Dorothy May (HOME.reach of her) and the last words are read, or at
 * HOME.cap after the hit. Deterministic: no random draw at all.
 */
import { MAINMAST } from './cruiser';
import type { Gull } from './gull';
import { AllyGull, AllyState } from './parade';
import type { Rng } from './rng';
import { v3, type V3 } from './world';

/** The chase (m, s, m/s). */
export const CHASE = {
  /** After the hit, off the mainmast (s). */
  delay: 2.5,
  /** Their pace and how fast they can change it: a little faster than a gull's cruise, slower to turn. */
  speed: 15,
  accel: 16,
  /** Off her they come no lower than this over the water (m): the file's "under seven metres". */
  floor: 7,
  /** Over her, and over the lane, no lower than her deck and this (m): they do not go under her side or her booms. */
  overDeck: 1.5,
  /** Over a gull below their floor they hold this much above the floor (m): circling and complaining. */
  hover: 2.5,
  /** How far ahead of the lead they steer (s), and the second's place beside the first (m). */
  lead: 0.35,
  flank: 2.2,
  /** Within this of the lead (m), above the floor: a cuff. Then this long climbing off (s), and this much push (m/s). */
  reach: 1.5,
  cool: 3,
  push: 3.5,
  /** No cuff within this of the last, by either (s). */
  gap: 2.5,
  /** A second cuff within this of the last (s) is a tumble. */
  tumbleWithin: 5,
  /** Baklanov sees them off within this of either (m), at this pace. */
  seeOff: 9,
  bakSpeed: 18,
  /**
   * (beats, Y-8) He finishes his chips first: this long after they come off the mast (s) he comes up off the punt. When
   * he went at once he saw them off 3 to 4 s after their first line, and the floor was never needed.
   */
  bakAfter: 6,
  /** They give up after this long (s): lunch. */
  max: 45,
} as const;

/** Home: on the Dorothy May (on its feet or afloat, within `reach` of her middle on the plan and `over` of her deck). */
export const HOME = {
  reach: 4.5,
  over: 3.5,
  /** The file ends this long after the hit (s) at the latest, home or not. */
  cap: 120,
  /** Within this of her (m) the prompt says to land on her wheelhouse, not to fly. */
  landM: 30,
  /** The mark off her side: this far outboard of the lighters (m), and this high over the water. */
  offOut: 12,
  offY: 1.5,
} as const;

/** Where the cooks' gulls sit all morning: the mainmast's platform (cruiser.ts PLATFORMS, 27 m), either side of the pole. */
export const COOKS_ROOST: readonly { x: number; z: number }[] = [
  { x: -1.05, z: MAINMAST.z - 0.3 },
  { x: 1.05, z: MAINMAST.z + 0.3 },
];
export const COOKS_PLATFORM_Y = 27;

/** A gull of the Wing that flies where File 7 sends it (the view draws it as any ally: pos, vel, yaw, state). */
export class Wingman extends AllyGull {
  /** Where it is going, in order; empty when it has arrived. */
  private way: V3[] = [];
  /** Sitting somewhere that is not its roost (Gristle on the tub). */
  away: V3 | undefined;
  speed = 15;

  constructor(callsign: string, roost: V3, rng: Rng, yaw: number) {
    super(callsign, roost, { x: 0, y: 0, z: 0 }, rng);
    this.yaw = yaw;
  }

  get flying(): boolean {
    return this.way.length > 0;
  }

  /** Fly by these points and settle on the last. */
  send(way: V3[], settle: V3 | undefined): void {
    this.way = way.map((p) => ({ ...p }));
    this.away = settle ? { ...settle } : undefined;
    this.state = AllyState.Circle;
  }

  override update(dt: number, _leader: Gull, _spawnPoop: (pos: V3, vel: V3) => void): void {
    const next = this.way[0];
    if (!next) {
      this.vel = v3();
      this.flapping = false;
      this.state = AllyState.Roost;
      this.pos = { ...(this.away ?? this.roost) };
      return;
    }
    const d = v3(next.e - this.pos.e, next.n - this.pos.n, next.h - this.pos.h);
    const l = Math.hypot(d.e, d.n, d.h);
    const step = this.speed * dt;
    if (l <= step) {
      this.pos = { ...next };
      this.way.shift();
      return;
    }
    this.vel = v3((d.e / l) * this.speed, (d.n / l) * this.speed, (d.h / l) * this.speed);
    this.pos = v3(this.pos.e + this.vel.e * dt, this.pos.n + this.vel.n * dt, this.pos.h + this.vel.h * dt);
    this.yaw = Math.atan2(d.e, d.n);
    this.flapping = true;
    this.flapPhase += dt * 9;
  }
}

/** A gull of the file's own that can be steered at a moving point (`aim`), and flown home by `send` as any Wingman. */
export class ShipGull extends Wingman {
  /** Where it steers now; undefined: the Wingman's own way (or its roost). */
  aim: V3 | undefined;
  pace: number = CHASE.speed;
  /** Climbing off after a cuff (s). */
  cool = 0;
  /** When it last cuffed (the mission's clock). */
  cuffedAt = -Infinity;

  constructor(callsign: string, roost: V3, rng: Rng, yaw: number) {
    super(callsign, roost, rng, yaw);
  }

  override update(dt: number, leader: Gull, spawnPoop: (pos: V3, vel: V3) => void): void {
    const a = this.aim;
    if (!a) {
      super.update(dt, leader, spawnPoop);
      return;
    }
    this.cool = Math.max(0, this.cool - dt);
    const d = v3(a.e - this.pos.e, a.n - this.pos.n, a.h - this.pos.h);
    const l = Math.hypot(d.e, d.n, d.h) || 1;
    // Slow as it nears the point, so that it holds over it rather than orbiting through it.
    const want = Math.min(this.pace, l * 2.2);
    const wv = v3((d.e / l) * want, (d.n / l) * want, (d.h / l) * want);
    const dv = v3(wv.e - this.vel.e, wv.n - this.vel.n, wv.h - this.vel.h);
    const k = Math.hypot(dv.e, dv.n, dv.h);
    const most = CHASE.accel * dt;
    const s = k > most ? most / k : 1;
    this.vel = v3(this.vel.e + dv.e * s, this.vel.n + dv.n * s, this.vel.h + dv.h * s);
    this.pos = v3(this.pos.e + this.vel.e * dt, this.pos.n + this.vel.n * dt, this.pos.h + this.vel.h * dt);
    if (Math.hypot(this.vel.e, this.vel.n) > 0.5) this.yaw = Math.atan2(this.vel.e, this.vel.n);
    this.state = AllyState.Circle;
    this.flapping = true;
    this.flapPhase += dt * 9;
  }
}
