/**
 * (interiors, O-131) What the named men's hands are on at their own places. The game says where a man stands, which way he
 * faces and what he sees, in a handful of poses shared by everyone; Golubev's "read" had him hold up a paper that was not
 * there. Drawing only: nothing here is read by the game, and a man who is walking, startled or sent for has no task.
 */
import type { Guard } from '../game/guard';
import { GuardState } from '../game/guard';
import type { Task } from './figures';

/** By file, by who, and by which step of his routine he is at. */
const TASKS: Record<string, Record<string, readonly (Task | undefined)[]>> = {
  m4: {
    chaikin: ['behind'],
    golubev: ['dial', 'log'],
    krull: ['finger', undefined, 'finger'],
    mess: ['letter'],
    helm: ['planes'],
  },
  // On the ferry's deck: one inspects, one stands where he was put.
  m5: {
    dunayev: ['behind'],
    osipov: ['behind'],
  },
};

export function taskOf(file: string, g: Pick<Guard, 'id' | 'state' | 'moving' | 'routineStep' | 'atStep'>): Task | undefined {
  if (g.moving || !g.atStep || g.state !== GuardState.Routine) return undefined;
  return TASKS[file]?.[g.id]?.[g.routineStep];
}

/** The pose he is drawn in where the game's own word for it is a plain one: Pte Lapin pours the Colonel's tea (File 6). */
export function drawnAnim(file: string, g: Pick<Guard, 'id' | 'state' | 'moving' | 'routineStep' | 'atStep' | 'anim'>): string {
  if (file === 'm6' && g.id === 'orderly' && g.routineStep === 2 && g.atStep && !g.moving && g.state === GuardState.Routine) return 'pour';
  return g.anim;
}
