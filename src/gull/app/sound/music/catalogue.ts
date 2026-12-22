/**
 * Every cue by its name (agent maestro): the score's cues, a file's tension figure ('tension:m4') and cadence
 * ('cadence:m4'), and a sting in a cue's key ('sting:objective:m4'). One place, so that the player, its worker, the
 * tools and the tests ask for a cue the same way. Pure.
 */
import { barSoundings, type Cue, type Part } from './arrange';
import { CUES, cadence, sting, tension, type StingName } from './cues';

const made = new Map<string, Cue>();

export function cueByName(name: string): Cue | undefined {
  if (CUES[name]) return CUES[name];
  const hit = made.get(name);
  if (hit) return hit;
  const [kind, a, b] = name.split(':');
  let c: Cue | undefined;
  if (kind === 'tension' && a) c = tension(a);
  else if (kind === 'cadence' && a) c = cadence(a);
  else if (kind === 'sting' && a) c = sting(a as StingName, b ?? 'title');
  if (c) made.set(name, c);
  return c;
}

/** Part filters a bar can be asked for by name: File 2's band in a falter keeps only its bass drum. */
export const FILTERS: Record<string, (p: Part) => boolean> = {
  falter: (p) => p.inst === 'bassdrum',
};

/** The notes of a bar, by names (the worker's and the inline renderer's question). */
export function soundingsFor(name: string, bar: number, rung: number, filter?: string) {
  const cue = cueByName(name);
  if (!cue) return [];
  return barSoundings(cue, bar, rung, filter ? FILTERS[filter] : undefined);
}
