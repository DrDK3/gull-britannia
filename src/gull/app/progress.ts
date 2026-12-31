/** Campaign progress, kept in the browser (localStorage). */
import { backfill, emptyCase, readCase, type MedalCase } from '../game/medals';
import { readBook, type FieldBook } from '../game/fieldbook';
import { readOrders, type OrdersBook } from '../game/orders';
import { cleanCove, type CoveRecord } from '../game/cove';
import { QUALIFIED, type Qualified } from '../game/story/exercise';
import { cleanSurvey, type SurveyRecord } from '../game/survey';

export interface Progress {
  /** Operations finished (the next one unlocks). */
  done: string[];
  best: Record<string, { total: number; grade: string }>;
  /** (archive, D121) Files found, not issued (File 8, in the Old Battery): the cabinet lists one from the find on. */
  found?: string[];
  /**
   * (sitting, D174) The second sittings closed: the best of each, by file, kept apart from `best`, which is the first
   * sitting's. Absent until there is one, so a save from before loads, and is written back, exactly as it was.
   */
  second?: Record<string, { total: number; grade: string }>;
  /** (qualify, D697) The exercise after File 2: the best grade and its time (s). Absent until it has been flown. */
  qualified?: Qualification;
}
export interface Qualification {
  grade: Qualified;
  time: number;
}

/** A pass entered on progress: kept if it is the first or a better one (the grade, then the time); otherwise the same object. */
export function withQualification(p: Progress, q: Qualification): Progress {
  const was = p.qualified;
  const rank = (x: Qualification) => QUALIFIED.indexOf(x.grade);
  if (was && (rank(was) < rank(q) || (rank(was) === rank(q) && was.time <= q.time))) return p;
  return { ...p, qualified: { grade: q.grade, time: Math.round(q.time * 100) / 100 } };
}

function readQualified(raw: unknown): Qualification | undefined {
  const q = raw as { grade?: unknown; time?: unknown } | null | undefined;
  if (!q || typeof q !== 'object' || typeof q.time !== 'number' || !Number.isFinite(q.time) || q.time < 0) return undefined;
  const grade = QUALIFIED.find((g) => g === q.grade);
  return grade && { grade, time: q.time };
}

/** A closed run entered on progress (a new object): the file done and its best, on the list of its own sitting. */
export function withRun(p: Progress, id: string, run: { total: number; grade: string }, sitting: 1 | 2 = 1): Progress {
  const mark = { total: run.total, grade: run.grade };
  if (sitting === 2) {
    const was = p.second?.[id];
    return was && was.total >= run.total ? p : { ...p, second: { ...p.second, [id]: mark } };
  }
  const was = p.best[id];
  return { ...p, done: p.done.includes(id) ? p.done : [...p.done, id], best: was && was.total >= run.total ? p.best : { ...p.best, [id]: mark } };
}

/** The second sittings as saved: what cannot be read is left out, and none is `undefined`. */
function readSecond(raw: unknown): Progress['second'] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const ok = Object.entries(raw as Record<string, unknown>).filter((e): e is [string, { total: number; grade: string }] => {
    const v = e[1] as { total?: unknown; grade?: unknown } | null;
    return !!v && typeof v === 'object' && typeof v.total === 'number' && Number.isFinite(v.total) && typeof v.grade === 'string';
  });
  return ok.length ? Object.fromEntries(ok.map(([id, v]) => [id, { total: v.total, grade: v.grade }])) : undefined;
}

/** Add a found file to progress (a new object; the same one if it was there already). */
export function withFound(p: Progress, id: string): Progress {
  if (p.found?.includes(id)) return p;
  return { ...p, found: [...(p.found ?? []), id] };
}

const KEY = 'gull-britannia.progress';

export function loadProgress(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Progress> | null;
    const strings = (x: unknown) => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []);
    const found = strings(raw?.found);
    const second = readSecond(raw?.second);
    const qualified = readQualified(raw?.qualified);
    return { done: strings(raw?.done), best: raw?.best && typeof raw.best === 'object' ? raw.best : {}, ...(found.length ? { found } : {}), ...(second ? { second } : {}), ...(qualified ? { qualified } : {}) };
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
 * (cove, O-130) What the player has done in Bayard's Cove in free flight (game/cove.ts): three yes or no, under a key of
 * its own, so that no other save is touched. A save from before it has none, and the cove is as it was.
 */
const COVE_KEY = 'gull-britannia.cove.v1';

export function loadCove(): CoveRecord {
  try {
    return cleanCove(JSON.parse(localStorage.getItem(COVE_KEY) ?? 'null'));
  } catch {
    return cleanCove(null);
  }
}

export function saveCove(r: CoveRecord): void {
  try {
    localStorage.setItem(COVE_KEY, JSON.stringify(r));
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

/**
 * (badges, O-114) The spotter's book (game/fieldbook.ts): every species entered, where it was first seen and how often
 * since, and the lists completed, under a key of its own. A save from before it has none, and is a book with the
 * operative on its first page.
 */
const BOOK_KEY = 'gull-britannia.fieldbook.v1';

export function loadBook(): FieldBook {
  try {
    return readBook(JSON.parse(localStorage.getItem(BOOK_KEY) ?? 'null'));
  } catch {
    return readBook(null);
  }
}

export function saveBook(b: FieldBook): void {
  try {
    localStorage.setItem(BOOK_KEY, JSON.stringify(b));
  } catch {
    /* private window */
  }
}

/**
 * (orders, O-117) The orders of the day (game/orders.ts): what was issued and done on the last sixty days, the week's
 * standing order, and the totals behind the service record, under a key of its own. Only ever added to.
 */
const ORDERS_KEY = 'gull-britannia.orders.v1';

export function loadOrders(): OrdersBook {
  try {
    return readOrders(JSON.parse(localStorage.getItem(ORDERS_KEY) ?? 'null'));
  } catch {
    return readOrders(null);
  }
}

export function saveOrders(b: OrdersBook): void {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(b));
  } catch {
    /* private window */
  }
}
