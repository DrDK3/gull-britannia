import { GROUND_UNIFORMS } from '../../render/ground67/uniforms';

/**
 * How wet the streets lie (agent paving; O-118): drawing only, nothing here is read by the game. The ground's shaders make wet
 * ground darker and smoother, and by the matt rule (finish.ts MATT) it then mirrors the sky and the lamps
 * (src/render/ground67/detail.ts WET).
 *
 * No file's sky has rain in it yet (src/sim/env/sky.ts has two that do, and any that is given one is wet by it). Three
 * days have been wet: a gale's, which has rained and will again; the mist of File 5's dawn, which leaves a dew; and File
 * 6's evening, after a shower, so that the lamps lie in the street (decision D462).
 */
export const WET_FILES: Readonly<Record<string, number>> = { m5: 0.3, m6: 0.85 };
/** The streets under a lid of low cloud. */
export const WET_GALE = 0.6;
/** Rain that wets a street through (mm an hour). */
const RAIN_WHOLE = 1.5;

/** 0 dry … 1 under rain. */
export function groundWet(file: string | undefined, sky: { lowCloud: number; rainMmH: number }): number {
  const rain = Math.min(1, sky.rainMmH / RAIN_WHOLE);
  const lid = sky.lowCloud >= 0.75 ? WET_GALE : 0;
  return Math.max(rain, lid, (file !== undefined && WET_FILES[file]) || 0);
}

export function setGroundWet(k: number): void {
  GROUND_UNIFORMS.uWet.value = Math.min(1, Math.max(0, k));
}
