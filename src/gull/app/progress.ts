/** Campaign progress, kept in the browser (localStorage). */
import { backfill, emptyCase, readCase, type MedalCase } from '../game/medals';
import { cleanSurvey, type SurveyRecord } from '../game/survey';

export interface Progress {
  /** Operations finished (the next one unlocks). */
  done: string[];
  best: Record<string, { total: number; grade: string }>;
}

const KEY = 'gull-britannia.progress';

export function loadProgress(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Progress> | null;
    return { done: Array.isArray(raw?.done) ? raw!.done.filter((x) => typeof x === 'string') : [], best: raw?.best && typeof raw.best === 'object' ? raw.best : {} };
  } catch {
    return { done: [], best: {} };
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private window */
  }
}

/**
 * Form 27G, the survey of the occupied town (game/survey.ts), kept beside the campaign's progress under a key of its
 * own, so that the campaign's saves load as they always have. What cannot be read is an empty survey.
 */
const SURVEY_KEY = 'gull-britannia.survey.v1';

export function loadSurvey(): SurveyRecord {
  try {
    return cleanSurvey(JSON.parse(localStorage.getItem(SURVEY_KEY) ?? 'null'));
  } catch {
    return { fixed: [], memos: [] };
  }
}

export function saveSurvey(r: SurveyRecord): void {
  try {
    localStorage.setItem(SURVEY_KEY, JSON.stringify(r));
  } catch {
    /* private window */
  }
}

/**
 * (medals, O-64) The medal case (game/medals.ts): which medals, which class, and the file each was first earned in,
 * under a key of its own. A save from before the medals has none: what its progress proves is entered quietly
 * (`backfill`). What cannot be read is an empty case; clearing the site's data clears it with the rest.
 */
const MEDALS_KEY = 'gull-britannia.medals.v1';

export function loadMedals(p: Progress, survey: SurveyRecord): MedalCase {
  let c = emptyCase();
  try {
    c = readCase(JSON.parse(localStorage.getItem(MEDALS_KEY) ?? 'null'));
  } catch {
    /* unreadable: an empty case */
  }
  return backfill(c, p.done, survey.fixed.length);
}

export function saveMedals(c: MedalCase): void {
  try {
    localStorage.setItem(MEDALS_KEY, JSON.stringify(c));
  } catch {
    /* private window */
  }
}
