/**
 * The mix, as numbers both the engine (engine.ts, Web Audio) and the scene renderer (tools/foley/scene.ts) use, so a
 * scene rendered to a file is what the game plays: the buses' levels, how a sound falls away and dulls with distance,
 * how much of it reaches the hall, where it sits left and right, and how a moving thing's pitch shifts as it passes.
 */
import type { Group } from '../recipes';
import { ROOMS, type Room } from './hall';

/** The buses by kind. `near` is the gull's surroundings when it is inside them (a hull, a room): never muffled. (soundstage) `loud` is what an ear closes to: the aircraft, the gun, the missiles. */
export type Bus = 'gull' | 'near' | 'world' | 'people' | 'mission' | 'loud';
export const BUSES: readonly Bus[] = ['gull', 'near', 'world', 'people', 'mission', 'loud'];

/** Each bus's level (dB), set by measurement (docs/sound/effects.md): cues over the world, the world under the gull. */
export const BUS_DB: Record<Bus, number> = { gull: 0, near: -1, world: -2, people: -1, mission: 1, loud: -2 };

/**
 * The whole effects mix's gain before the glue (dB): takes are baked at their own loudness (bake.ts `loud`, −16 LUFS
 * for the loudest calls) and the master chain takes 7.5 dB off after the effects volume, so this brings a minute of
 * calm flight at the default volumes to about −21 LUFS and a gull's call to about −15 LUFS at its loudest.
 */
export const FX_TRIM_DB = 12;

/** While a mission cue sounds the world and the people step back this far (dB), for this long (s). */
export const DUCK_DB = -4;
export const DUCK_S = 0.6;

/**
 * (earshot) A place's own sounds (tellers and callers: game/tellers.ts) step back this far (dB), within a fifth of a
 * second (three time constants), while any of these sounds; for its own length, or so long (s). The list is
 * docs/design/sound-geography.md's, its first six: he has seen you; he is about to turn; get low; the order itself;
 * it counted; something is about to leave or arrive. The world's own step back under a mission's cue (DUCK_DB) is besides.
 */
export const ASIDE_DB = -3;
export const ASIDE_TC = 0.06;
const FOR_ITS_LENGTH = 0;
export const GIVES_WAY_TO: Readonly<Record<string, number>> = {
  whistle: FOR_ITS_LENGTH, alert: FOR_ITS_LENGTH, spotted: FOR_ITS_LENGTH, oi: FOR_ITS_LENGTH, rung_up_1: FOR_ITS_LENGTH, rung_up_2: FOR_ITS_LENGTH, rung_up_3: FOR_ITS_LENGTH, rung_top: FOR_ITS_LENGTH,
  tell: 1.2,
  sam_siren: 6, sam_klaxon: 3, tank_turret: 3, tank_gun: 2,
  radio_open: 3,
  objective: FOR_ITS_LENGTH, deliver: FOR_ITS_LENGTH, tag: FOR_ITS_LENGTH,
  gust: FOR_ITS_LENGTH, ferry_signal: FOR_ITS_LENGTH, station_bell: FOR_ITS_LENGTH, guard_whistle: FOR_ITS_LENGTH,
};

/**
 * (the lead, O-82) Beside a band that is playing, the world and the people step back this far (dB): a band a few
 * paces off is what an ear attends to, and the harbour behind it is not gone but behind it. `bandDuck` is the gain
 * for how present the band is (0 out of earshot or silent, 1 beside the stand with the music at its default).
 */
export const BAND_DUCK_DB = -5;
export const bandDuck = (present: number): number => {
  const p = Math.max(0, Math.min(1, present));
  return 1 - (1 - Math.pow(10, BAND_DUCK_DB / 20)) * p;
};

/** Beds that are the room the gull is in, not the world outside it. */
const NEAR_BEDS = new Set(['bed_hull', 'bed_boots_steel']);

/** (soundstage) The things so loud that everything else steps back and comes back after them (stage/states.ts Hearing). */
export const LOUD: ReadonlySet<string> = new Set(['tank_gun', 'sam_launch', 'sam_pass']);

export function busOf(group: Group, name: string): Bus {
  if (LOUD.has(name)) return 'loud';
  if (NEAR_BEDS.has(name)) return 'near';
  if (group === 'gull') return name === 'gull_far' ? 'world' : 'gull';
  if (group === 'people') return 'people';
  if (group === 'mission' || group === 'alert' || group === 'interface') return 'mission';
  return 'world';
}

/** A sound's level at distance `d` (m) from a source heard at full level within `ref` m. */
export function fallOff(d: number, ref: number): number {
  return d <= ref ? 1 : Math.pow(ref / d, 1.2);
}

/** The air dulls a far sound: the cut-off of its low-pass at `d` m (Hz). */
export function airAt(d: number): number {
  return Math.max(1800, Math.min(18000, 18000 / (1 + d / 60)));
}

/** How much of a sound at `d` m goes into the hall of `room`. */
export function sendAt(room: Room, d: number): number {
  const [a, b] = ROOMS[room].send;
  return a + (b - a) * Math.min(1, d / 80);
}

/** Where a sound at bearing `bearing` (compass, rad) sits for a listener facing `yaw`, `d` m away (−1 left to 1 right). */
export function panAt(bearing: number, yaw: number, d: number): number {
  return Math.sin(bearing - yaw) * 0.75 * Math.min(1, d / 6);
}

/** The speed of sound (m/s). */
export const SOUND_MS = 343;

/** The pitch of a thing whose distance is changing at `vr` m/s (positive going away), as a play-rate factor. */
export function doppler(vr: number): number {
  return Math.max(0.8, Math.min(1.25, SOUND_MS / (SOUND_MS + vr)));
}
