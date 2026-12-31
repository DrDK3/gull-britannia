/** The operations the game can run: how each is built, and the day it happens on. */
import { EXERCISE_ID, Exercise, Q1_CONDITIONS } from './exercise';
import { FreeFlight } from './free';
import { M1_CONDITIONS, Mission1 } from './m1';
import { M2_CONDITIONS, Mission2 } from './m2';
import { M3_CONDITIONS, Mission3 } from './m3';
import { M4_CONDITIONS, Mission4 } from './m4';
import { M5_CONDITIONS, Mission5 } from './m5';
import { M6_CONDITIONS, Mission6 } from './m6';
import { M7_CONDITIONS, Mission7 } from './m7';
import { M8_CONDITIONS, Mission8 } from './m8';
import { M9_CONDITIONS, Mission9, type Stage9 } from './m9';
import type { Mission, MissionConditions } from './mission';
import { secondOf, type Sitting } from './story';
import { WEATHERS, weatherConditions, type WeatherId } from './weather';
import type { World } from './world';

/** (qualify, D693) `q1` is the exercise after File 2: an operation of its own, and no file (no number, no medal, no entry in the campaign). */
export const OPERATION_IDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'free', 'q1'] as const;
export type OperationId = (typeof OPERATION_IDS)[number];

/** The day of an operation; free flight's in the weather chosen (handoff: ux-2). */
export function conditionsFor(id: string, weather?: WeatherId): MissionConditions {
  if (id === 'free' && weather) return weatherConditions(M1_CONDITIONS, WEATHERS[weather]);
  if (id === 'm3') return M3_CONDITIONS;
  if (id === 'm4') return M4_CONDITIONS;
  if (id === 'm5') return M5_CONDITIONS;
  if (id === 'm6') return M6_CONDITIONS;
  if (id === 'm7') return M7_CONDITIONS;
  if (id === 'm8') return M8_CONDITIONS;
  if (id === 'm9') return M9_CONDITIONS;
  if (id === EXERCISE_ID) return Q1_CONDITIONS;
  return id === 'm2' ? M2_CONDITIONS : M1_CONDITIONS;
}

/** (sitting, D174) Whether a file has a second sitting: offered once the first is closed. */
export const hasSecondSitting = (id: string): boolean => secondOf(id) !== undefined;

/**
 * Build an operation in `world` (whose water level is already that of its day). `sitting` 2 is the file sat again
 * (story/second.ts); a file with no second sitting is laid as it always is. `from`: File 9 begun again from as far as it got.
 */
export function createMission(id: string, world: World, seed?: number, weather?: WeatherId, sitting: Sitting = 1, from: Stage9 = 'bay'): Mission {
  if (id === 'm1') return new Mission1(world, seed, sitting).init();
  if (id === 'm2') return new Mission2(world, seed, sitting).init();
  if (id === 'm3') return new Mission3(world, seed, sitting).init();
  if (id === 'm4') return new Mission4(world, seed).init();
  if (id === 'm5') return new Mission5(world, seed, sitting).init();
  if (id === 'm6') return new Mission6(world, seed).init();
  if (id === 'm7') return new Mission7(world, seed).init();
  if (id === 'm8') return new Mission8(world, seed).init();
  if (id === 'm9') return new Mission9(world, seed, from).init();
  if (id === EXERCISE_ID) return new Exercise(world, seed).init();
  return new FreeFlight(world, weather, seed).init();
}
