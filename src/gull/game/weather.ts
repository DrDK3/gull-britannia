/**
 * Weather for free flight: Calm, Breeze or Gale. One choice sets everything together: the wind the gull flies in (the
 * world's wind field), and the day the scene draws (the sea, the flags, the sky) through the operation's conditions.
 *
 * And the wind a player can read: where it comes from relative to the view, how strong, and whether a gust is coming.
 * The gusts are seeded noise drifting downwind (flight/wind.ts), so the next few seconds of air are known now: the HUD
 * shows a gust a second or two before it reaches the gull, as the flags and the water upwind already show it.
 *
 * Deterministic and DOM-free.
 */
import { KNOT, type WindSpec } from './flight/wind';
import type { MissionConditions } from './mission';
import type { V3, World } from './world';

export const WEATHER_IDS = ['calm', 'breeze', 'gale'] as const;
export type WeatherId = (typeof WEATHER_IDS)[number];

export interface Weather {
  id: WeatherId;
  name: string;
  /** One line for the choice: what it is like to fly in. */
  line: string;
  /** Mean wind at 10 m (knots), where it blows from (degrees true), and how gusty (fraction of the speed). */
  windKn: number;
  windFromDeg: number;
  gust: number;
  sky: MissionConditions['sky'];
}

export const WEATHERS: Record<WeatherId, Weather> = {
  calm: { id: 'calm', name: 'Calm', line: 'A still, hazy afternoon. The air goes where you put it.', windKn: 3, windFromDeg: 250, gust: 0.05, sky: 'hazy' },
  breeze: { id: 'breeze', name: 'Breeze', line: 'A fresh south-westerly. Lift on the roofs and the hill; drops that carry.', windKn: 14, windFromDeg: 235, gust: 0.15, sky: 'fair' },
  // handoff: (flight2) The gale line: up high a herring gull of real power is blown back, not held still.
  gale: { id: 'gale', name: 'Gale', line: 'Grey, wild and loud. Upwind only skimming the water or in the lee: up high it blows you backwards. Home fast.', windKn: 34, windFromDeg: 225, gust: 0.28, sky: 'overcast' },
};

export function isWeather(id: unknown): id is WeatherId {
  return typeof id === 'string' && (WEATHER_IDS as readonly string[]).includes(id);
}

/** The day of an operation with this weather in it: the scene's wind, sea and sky follow it. */
export function weatherConditions(base: MissionConditions, w: Weather): MissionConditions {
  return { ...base, windKn: w.windKn, windFromDeg: w.windFromDeg, sky: w.sky };
}

/** The wind the gull flies in. The same seed gives the same gusts. */
export function weatherWind(w: Weather, seed = 1967): WindSpec {
  return { speed: w.windKn * KNOT, fromDeg: w.windFromDeg, gust: w.gust, seed };
}

// ---------------------------------------------------------------------------------------------- reading the wind

/** The wind as a player reads it. */
export interface WindReading {
  /** Speed of the air where the gull is, along the ground (knots). */
  kn: number;
  /** Where it comes from, relative to the way the view faces (rad; 0 dead ahead, positive from the right). */
  fromRel: number;
  /** Where it comes from (degrees true). */
  fromDeg: number;
  /** The day's wind named on the Beaufort scale: "Light air", "Moderate breeze", "Gale". */
  word: string;
  /**
   * The gull is in a lee: the wind here is under half the day's, on a day with wind worth the name. The HUD then says
   * so instead of naming the day's wind beside a number that contradicts it ("7 kn · Fresh breeze").
   */
  sheltered: boolean;
  /** A gust is coming: in how many seconds, and how strong it will be (knots, at the gull). */
  gust?: { inS: number; kn: number };
}

const BEAUFORT: [number, string][] = [
  [1, 'Calm'],
  [4, 'Light air'],
  [7, 'Light breeze'],
  [11, 'Gentle breeze'],
  [17, 'Moderate breeze'],
  [22, 'Fresh breeze'],
  [28, 'Strong breeze'],
  [34, 'Near gale'],
  [41, 'Gale'],
  [48, 'Strong gale'],
];

export function beaufortWord(kn: number): string {
  for (const [lim, word] of BEAUFORT) if (kn < lim) return word;
  return 'Storm';
}

/** Where the wind comes from, relative to the way the gull faces (rad, positive from the right), in words. */
export function windSide(fromRel: number): string {
  const d = Math.abs(fromRel);
  if (d < 0.45) return 'Headwind';
  if (d > Math.PI - 0.45) return 'Tailwind';
  const side = fromRel > 0 ? 'right' : 'left';
  if (d < 1.2) return `Ahead, ${side}`;
  if (d > Math.PI - 1.2) return `Behind, ${side}`;
  return `From the ${side}`;
}

/** A lee worth telling the player about: the day blows at least this hard (knots), and here it is under this share. */
const SHELTER_DAY_KN = 7;
const SHELTER_SHARE = 0.5;

/** How far ahead the gust cue looks (s), and in what steps. */
export const GUST_LOOK = 3;
const LOOK_STEP = 0.25;
/** A gust worth a warning: the wind at the gull rises by this fraction of itself, and by at least this much (m/s). */
const GUST_RISE = 0.12;
const GUST_MIN = 1.2;

/**
 * Read the wind for the HUD: now, at the gull, and the first gust in the next few seconds along the gull's path.
 * `viewYaw` is the way the view faces (rad, 0 north, clockwise). Pure: the same world, time and gull give the same
 * reading.
 */
export function readWind(world: World, pos: V3, vel: V3, viewYaw: number): WindReading | undefined {
  const spec = world.windSpec;
  if (!spec) return undefined;
  const now = world.wind(pos.e, pos.n, pos.h);
  const speed = Math.hypot(now.e, now.n);
  const kn = speed / KNOT;
  // Where it comes from: opposite the way it blows. With no measurable wind here (deep in a lee), the day's.
  const fromRad = speed > 0.05 ? Math.atan2(-now.e, -now.n) : (spec.fromDeg * Math.PI) / 180;
  const fromDeg = (((fromRad * 180) / Math.PI) % 360 + 360) % 360;
  const fromRel = Math.atan2(Math.sin(fromRad - viewYaw), Math.cos(fromRad - viewYaw));
  // The name is the day's (a gale is a gale, even in a lull or up where it blows harder); the number is here and now.
  const dayKn = spec.speed / KNOT;
  const reading: WindReading = { kn, fromRel, fromDeg, word: beaufortWord(dayKn), sheltered: dayKn >= SHELTER_DAY_KN && kn < dayKn * SHELTER_SHARE };
  const g = gustAhead(world, pos, vel);
  if (g) reading.gust = { inS: g.inS, kn: g.speed / KNOT };
  return reading;
}

/**
 * The first gust along the gull's path in the next GUST_LOOK seconds: when the wind where the gull will be rises well
 * above the wind where it is now. Only the gusts are read ahead, not the lee of a roof the gull is about to leave: a
 * cue is for weather, not scenery. Undefined when none is coming (or it is already here).
 */
export function gustAhead(world: World, pos: V3, vel: V3): { inS: number; speed: number } | undefined {
  const spec = world.windSpec;
  if (!spec || spec.gust <= 0) return undefined;
  // What the gust adds is measured here, where the gull is: in the lee of a roof a gust is a puff, and no cue.
  const here = world.wind(pos.e, pos.n, pos.h);
  const local = Math.hypot(here.e, here.n);
  const nowF = Math.max(world.gustFactor(pos.e, pos.n, 0), 0.1);
  for (let t = LOOK_STEP; t <= GUST_LOOK + 1e-9; t += LOOK_STEP) {
    const f = world.gustFactor(pos.e + vel.e * t, pos.n + vel.n * t, t);
    const speed = (local * f) / nowF;
    if (f > 1 && speed - local >= Math.max(GUST_MIN, GUST_RISE * local)) return { inS: t, speed };
  }
  return undefined;
}

// ---------------------------------------------------------------------------------------------- gusts on the water

/** A patch of rougher, darker water where a gust is (the water shader's "puff"): north, east, radius (m), 0 to 1. */
export interface GustPatch {
  n: number;
  e: number;
  radius: number;
  strength: number;
}

/**
 * Where the gusts are now round a point: the peaks of the gust pattern within `reach` metres, strongest first, as
 * patches for the water to draw. The pattern drifts downwind at the wind's speed, so a patch seen upwind on the water
 * is the gust that reaches the gull a few seconds later, when the wind mark says it will.
 */
export function gustPatches(world: World, at: { e: number; n: number }, reach = 320, cell = 40, max = 16): GustPatch[] {
  const spec = world.windSpec;
  if (!spec || spec.gust < 0.08) return [];
  const G = spec.gust;
  const K = Math.ceil(reach / cell);
  const size = 2 * K + 1;
  // Snap the grid to the world, not to the gull, so the patches do not swim as it flies.
  const e0 = Math.round(at.e / cell) * cell - K * cell;
  const n0 = Math.round(at.n / cell) * cell - K * cell;
  const f = new Float64Array(size * size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) f[j * size + i] = world.gustFactor(e0 + i * cell, n0 + j * cell);
  const out: GustPatch[] = [];
  const weight = Math.min(1, G / 0.25);
  for (let j = 1; j < size - 1; j++) {
    for (let i = 1; i < size - 1; i++) {
      const v = f[j * size + i]!;
      const rise = (v - 1) / G;
      if (rise < 0.3) continue;
      let peak = true;
      for (let dj = -1; dj <= 1 && peak; dj++) for (let di = -1; di <= 1; di++) if ((di || dj) && f[(j + dj) * size + i + di]! > v) peak = false;
      if (!peak) continue;
      out.push({ e: e0 + i * cell, n: n0 + j * cell, radius: cell * 0.95, strength: Math.min(1, rise) * 0.6 * weight });
    }
  }
  out.sort((a, b) => b.strength - a.strength);
  return out.slice(0, max);
}
