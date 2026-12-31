import * as THREE from 'three';
import { PUFF_DETAIL, Puffs } from '../../render/puff';
import { speck } from '../../render/period/smallShapes';
import { PAL } from './palette';

/**
 * What the town and its traffic put in the air (agent trifles): a thin smoke from the few chimneys with a range lit under them
 * in June, the tank's exhaust and the dust its tracks lift off a dry road, and the fine spray behind a wheel on a wet
 * one. One instanced mesh in the smoke's own material (src/render/puff.ts), and nothing kept from frame to frame: a puff's
 * place is worked out from the clock, the wind and its own number. Drawing only: it hides nothing from a guard, it is kept
 * under a man's height on the road, and it is thin where the gull flies through it.
 *
 * Whether the ground is dry is asked of the town's one wetness (patina.ts, `PATINA.uWet`), never decided here.
 */

/** One stack in this many has a fire under it, and this many plumes at most are drawn. */
const LIT_IN = 15;
const PLUMES = 9;
/** A plume is drawn this near (m), and has faded out by then. */
const PLUME_M = 260;
const PLUME_N = 8;
const PLUME_S = 11;
/** The road's: how near, how many vehicles, how many puffs behind a wheel or a track. */
const ROAD_M = 90;
const WHEELS = 4;
const SPRAY_N = 4;
const DUST_N = 7;
const DUST_S = 2.6;
const FUME_N = 6;
const FUME_S = 2.8;
/** How wet a road is when a wheel begins to throw water, and when a track no longer lifts dust. */
export const THROWS_AT = 0.45;
export const DUSTY_UNDER = 0.25;

const SOOT = new THREE.Color(0xb3b7bd);
const FUME = new THREE.Color(0x5d6066);
const DUST = new THREE.Color(PAL.dust);
const SPRAY = new THREE.Color(0xdde5e9);

export interface Stack {
  at: readonly [e: number, n: number];
  top: number;
}
export interface Goer {
  active: boolean;
  kind: string;
  radius: number;
  pose: { e: number; n: number; h: number; heading: number };
  vel: { e: number; n: number };
}
export interface AirNow {
  /** The play's clock (s); it stands under reduced motion. */
  t: number;
  still: boolean;
  /** The wind in the scene (m/s): x east, z south. */
  wind: { x: number; z: number };
  wet: number;
  /** The water's level (m ODN): the scene's zero. */
  level: number;
  eye: THREE.Vector3;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Whether a stack has a fire under it: by its place, so that the same few smoke in every file. */
export const isLit = (s: Stack): boolean => speck(Math.round(s.at[0] * 10), Math.round(s.at[1] * 10)) < 1 / LIT_IN;

export class TownAir {
  readonly puffs = new Puffs(PLUMES * PLUME_N + 2 * DUST_N + FUME_N + WHEELS * 2 * SPRAY_N, 'town-air');
  private readonly lit: Stack[];
  private near: { s: Stack; d: number }[] = [];
  private looked = -Infinity;
  private readonly lookedAt = new THREE.Vector3(Infinity, 0, 0);
  private readonly look = { axis: new THREE.Vector3() };

  constructor(stacks: readonly Stack[]) {
    this.lit = stacks.filter(isLit);
  }

  /** The stacks with smoke over them (for a test). */
  get fires(): readonly Stack[] {
    return this.lit;
  }

  sync(now: AirNow, road: readonly Goer[], tank?: Goer): void {
    const p = this.puffs;
    p.begin();
    this.chimneys(now);
    if (tank?.active) this.tank(tank, now);
    if (now.wet > THROWS_AT && !now.still) this.wheels(road, now);
    p.end(now.eye);
  }

  private chimneys(now: AirNow): void {
    const { eye, t } = now;
    // Which are near: asked again when the eye has gone a little way.
    if (t < this.looked || t - this.looked > 0.5 || this.lookedAt.distanceToSquared(eye) > 100) {
      this.looked = t;
      this.lookedAt.copy(eye);
      const by = (s: Stack) => Math.hypot(s.at[0] - eye.x, -s.at[1] - eye.z, s.top - now.level - eye.y);
      this.near = this.lit.map((s) => ({ s, d: by(s) })).filter((x) => x.d < PLUME_M).sort((a, b) => a.d - b.d).slice(0, PLUMES + 1);
    }
    // The last of them is fading as the next comes nearer, so none goes out at a stroke.
    const edge = Math.min(PLUME_M, this.near[PLUMES]?.d ?? PLUME_M);
    const n = Math.round(PLUME_N * PUFF_DETAIL.share);
    const every = PLUME_S / n;
    for (const { s } of this.near.slice(0, PLUMES)) {
      const x0 = s.at[0];
      const y0 = s.top - now.level;
      const z0 = -s.at[1];
      const d = Math.hypot(x0 - eye.x, y0 - eye.y, z0 - eye.z);
      const own = speck(Math.round(x0 * 10), 7);
      const thick = (0.62 + 0.26 * own) * smooth(edge, edge * 0.75, d);
      if (thick < 0.01) continue;
      const clock = (now.still ? 5 : t) + own * PLUME_S;
      const first = Math.floor(clock / every);
      for (let i = 0; i < n; i++) {
        const k = first - i;
        const age = clock - k * every;
        const life = age / PLUME_S;
        // It goes up on its own warmth, is taken by the wind, and is let go of by both.
        const rise = 2.6 * (1 - Math.exp(-age * 0.42));
        const away = 0.62 * (age - 0.9 * (1 - Math.exp(-age / 0.9)));
        const [a, b] = [speck(k, 3) - 0.5, speck(k, 4) - 0.5];
        // (proof3) It snakes as it goes and is lost by some 30 m: drawn dead straight for 50, nine plumes lay over the
        // streets from above as pale bars with ruled edges.
        const born = k * every + own * 40;
        const sway = away * (0.2 * Math.sin(born * 0.75) + 0.12 * Math.sin(born * 0.31 + 2));
        const lost = smooth(30, 11, away * Math.hypot(now.wind.x, now.wind.z));
        const wide = 0.2 + 0.25 * age;
        const vy = 2.6 * 0.42 * Math.exp(-age * 0.42);
        const go = 0.62 * (1 - Math.exp(-age / 0.9));
        this.look.axis.set(now.wind.x * go, vy, now.wind.z * go).multiplyScalar(every * 0.62);
        const near = smooth(0.8, 3.5, d);
        p3.set(x0 + now.wind.x * away - now.wind.z * sway + a * wide * 0.8, y0 + 0.05 + rise + b * wide * 0.5, z0 + now.wind.z * away + now.wind.x * sway + b * wide * 0.8);
        this.puffs.put(p3.x, p3.y, p3.z, wide, lost * thick * (0.4 + 0.6 * near) * smooth(0, 0.05, life) * (1 - life) ** 1.15, speck(k, 5) * 9 + age * 0.012, SOOT, this.look);
      }
    }
  }

  private tank(m: Goer, now: AirNow): void {
    const { e, n, h, heading } = m.pose;
    if (Math.hypot(e - now.eye.x, -n - now.eye.z) > ROAD_M * 1.6) return;
    const [fx, fz] = [Math.sin(heading), -Math.cos(heading)];
    const [rx, rz] = [Math.cos(heading), Math.sin(heading)];
    const v = Math.hypot(m.vel.e, m.vel.n);
    const y = h - now.level;
    const t = now.still ? 3 : now.t;
    // Its exhaust, from the left rear of the engine's deck: thicker as it pulls away.
    for (let i = 0; i < FUME_N; i++) {
      const every = FUME_S / FUME_N;
      const k = Math.floor(t / every) - i;
      const age = t - k * every;
      const life = age / FUME_S;
      const back = 2.2 + 1.1 * (1 - Math.exp(-age * 2)) + v * age * 0.8;
      this.look.axis.set(now.wind.x * 0.3 - fx * (0.5 + 0.8 * v), 0.4, now.wind.z * 0.3 - fz * (0.5 + 0.8 * v)).multiplyScalar(every * 0.5);
      this.puffs.put(e - fx * back - rx * 1.35 + now.wind.x * 0.35 * age, y + 1.35 + 0.42 * age + 0.1 * (speck(k, 1) - 0.5), -n - fz * back - rz * 1.35 + now.wind.z * 0.35 * age, 0.14 + 0.3 * age, (v > 0.3 ? 0.5 : 0.26) * smooth(0, 0.08, life) * (1 - life) ** 1.2, speck(k, 2) * 9, FUME, this.look);
    }
    // The tracks: dust off a dry road, and none off a wet one.
    const dry = 1 - smooth(DUSTY_UNDER, THROWS_AT, now.wet);
    if (v < 0.5 || dry < 0.02) return;
    for (const s of [-1, 1]) for (let i = 0; i < DUST_N; i++) {
      const every = DUST_S / DUST_N;
      const k = Math.floor(t / every) - i;
      const age = t - k * every;
      const life = age / DUST_S;
      const back = 3.0 + v * age;
      const side = s * (1.25 + 0.35 * (1 - Math.exp(-age)) * (0.4 + speck(k, 8 + s)));
      this.look.axis.set(now.wind.x * 0.25 - fx * v, 0.1, now.wind.z * 0.25 - fz * v).multiplyScalar(every * 0.55);
      const r = 0.2 + 0.26 * age;
      // (Never over a man's belt, so nobody's eye is behind it.)
      this.puffs.put(e - fx * back + rx * side + now.wind.x * 0.25 * age, y + 0.12 + Math.min(0.5, 0.24 * age), -n - fz * back + rz * side + now.wind.z * 0.25 * age, Math.min(0.62, r), 0.34 * dry * Math.min(1, v / 2) * smooth(0, 0.08, life) * (1 - life) ** 1.3, speck(k, 6 + s) * 9, DUST, this.look);
    }
  }

  private wheels(road: readonly Goer[], now: AirNow): void {
    const wet = smooth(THROWS_AT, 0.9, now.wet);
    const near = road
      .map((m) => ({ m, d: Math.hypot(m.pose.e - now.eye.x, -m.pose.n - now.eye.z), v: Math.hypot(m.vel.e, m.vel.n) }))
      .filter((x) => x.m.active && x.d < ROAD_M && x.v > 2.5)
      .sort((a, b) => a.d - b.d)
      .slice(0, WHEELS);
    for (const { m, d, v } of near) {
      const { e, n, h, heading } = m.pose;
      const [fx, fz] = [Math.sin(heading), -Math.cos(heading)];
      const [rx, rz] = [Math.cos(heading), Math.sin(heading)];
      const every = 0.11;
      const seed = Math.round(m.radius * 100);
      for (const s of [-1, 1]) for (let i = 0; i < SPRAY_N; i++) {
        const k = Math.floor(now.t / every) - i;
        const age = now.t - k * every;
        const life = age / (every * SPRAY_N);
        const back = m.radius * 0.62 + v * age * 0.72;
        this.look.axis.set(-fx * v * every * 0.45, 0.02, -fz * v * every * 0.45);
        this.puffs.put(e - fx * back + rx * s * 0.62 + now.wind.x * 0.4 * age, h - now.level + 0.1 + 0.7 * age - 0.9 * age * age, -n - fz * back + rz * s * 0.62 + now.wind.z * 0.4 * age, 0.09 + 0.55 * age, 0.36 * wet * Math.min(1, v / 7) * smooth(ROAD_M, ROAD_M * 0.6, d) * (1 - life) ** 1.2, speck(k + seed, 11 + s) * 9, SPRAY, this.look);
      }
    }
  }
}
const p3 = new THREE.Vector3();
