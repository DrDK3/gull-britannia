/**
 * Every tune of the bands in the scene by its name (cues.ts; with '#1' or '#2' after it, another take of the same:
 * `retake`), and the notes of a bar of one, for the player's worker, the tools and the tests alike. And the list of
 * the recorded score's pieces, for the sound board. Pure, but for that list.
 */
import { barSoundings, type Cue, type Part } from './arrange';
import { CUES, retake } from './cues';
import type { Piece, ScoreManifest } from './manifest';

const made = new Map<string, Cue>();

export function cueByName(name: string): Cue | undefined {
  const [plain, take] = name.split('#');
  const of = CUES[plain!];
  if (!of || !take) return of;
  const hit = made.get(name);
  if (hit) return hit;
  const c = retake(of, Number(take));
  made.set(name, c);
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

/** The recorded score's pieces, by the shipped manifest (the sound board's list). Nothing if it cannot be had. */
export async function scorePieces(): Promise<Record<string, Piece>> {
  try {
    const r = await fetch(new URL(`${import.meta.env.BASE_URL}music/score/score.json`, document.baseURI));
    return r.ok ? ((await r.json()) as ScoreManifest).pieces : {};
  } catch {
    return {};
  }
}
