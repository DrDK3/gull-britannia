/**
 * What the story keeps between visits, in the browser (localStorage), each under a versioned key:
 *  - the narrator's memory (moments heard once a campaign, the variant last used), game/narrator.ts;
 *  - Form 7G, the operative's personnel file (citations, reprimands and notes by file), game/awards.ts.
 * A key that cannot be read starts afresh; nothing here can stop the game.
 */
import { emptyFile7G, readFile7G, type File7G } from '../game/awards';
import { emptyMemory, type NarratorMemory } from '../game/narrator';

const NARRATOR_KEY = 'gull-britannia.narrator.v1';
const PERSONNEL_KEY = 'gull-britannia.personnel.v1';

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private window: kept for this visit only */
  }
}

export function loadNarratorMemory(): NarratorMemory {
  const raw = read(NARRATOR_KEY) as Partial<NarratorMemory> | null;
  const m = emptyMemory();
  if (!raw || typeof raw !== 'object') return m;
  if (Array.isArray(raw.heard)) m.heard = raw.heard.filter((x): x is string => typeof x === 'string');
  for (const k of ['last', 'counts'] as const) {
    const o = raw[k];
    if (o && typeof o === 'object') for (const [id, v] of Object.entries(o)) if (typeof v === 'number' && Number.isFinite(v)) m[k][id] = v;
  }
  return m;
}

export function saveNarratorMemory(m: NarratorMemory): void {
  write(NARRATOR_KEY, m);
}

export function loadPersonnel(): File7G {
  return readFile7G(read(PERSONNEL_KEY)) ?? emptyFile7G();
}

export function savePersonnel(f: File7G): void {
  write(PERSONNEL_KEY, f);
}
