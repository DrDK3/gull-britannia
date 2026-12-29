/**
 * Every cue by its name (agent maestro): the score's cues, a file's tension figure ('tension:m4') and cadence
 * ('cadence:m4'), and a sting in a cue's key ('sting:objective:m4'). One place, so that the player, its worker, the
 * tools and the tests ask for a cue the same way. A grade is 'grade:7:m4', and any of them with '#1' or '#2' after it is
 * another take of the same (cues.ts retake). Pure.
 */
import { barSoundings, type Cue, type Part } from './arrange';
import { CUES, cadence, promotion, retake, sting, tension, tryout, type StingName } from './cues';
import type { InstName } from './instruments';
import type { Piece, ScoreManifest } from './manifest';

const made = new Map<string, Cue>();

export function cueByName(name: string): Cue | undefined {
  if (CUES[name]) return CUES[name];
  const hit = made.get(name);
  if (hit) return hit;
  const [plain, take] = name.split('#');
  const [kind, a, b] = plain!.split(':');
  let c: Cue | undefined;
  if (take) {
    const of = cueByName(plain!);
    c = of && retake(of, Number(take));
    if (c) made.set(name, c);
    return c;
  }
  if (kind === 'tension' && a) c = tension(a);
  else if (kind === 'cadence' && a) c = cadence(a);
  else if (kind === 'sting' && a) c = sting(a as StingName, b ?? 'title');
  else if (kind === 'grade' && a) c = promotion(Number(a), b ?? 'title');
  else if (kind === 'inst' && a) c = tryout(a as InstName);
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

/** The recorded score's pieces, by the shipped manifest (the sound board's list). Nothing if it cannot be had. */
export async function scorePieces(): Promise<Record<string, Piece>> {
  try {
    const r = await fetch(new URL(`${import.meta.env.BASE_URL}music/score/score.json`, document.baseURI));
    return r.ok ? ((await r.json()) as ScoreManifest).pieces : {};
  } catch {
    return {};
  }
}
