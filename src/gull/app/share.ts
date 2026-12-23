/**
 * What a player takes away from a review: a line of text for the clipboard, and the facts a result card is drawn from
 * (card.ts lays it out, ui/cardCanvas.ts draws it). Plain data and strings: no DOM.
 *
 * In the game's voice: the review is Form G/17b, the personnel file is Form 7G, and Mother signs by hand. No emoji.
 */
import type { File7G, FileRecord } from '../game/awards';
import { fmtTime, type Results } from '../game/mission';
import { FILE_IDS, FOUND_FILES, STORY, type FileId } from '../game/story';

/** One file's review, as a card or a line of text shows it. */
export interface ShareResult {
  /** 1 to 6. */
  number: number;
  title: string;
  outcome: 'complete' | 'compromised';
  grade: string;
  gradeTitle: string;
  approach?: { title: string; citation: string };
  /** Citations earned this run, in the story's order (the first is the one the text names). */
  citations: { title: string; text: string }[];
  reprimands: { title: string; text: string }[];
  /** Seconds. */
  time: number;
  total: number;
  /** The Committee's first remark on the run, if it made one. */
  remark?: string;
  /** Mother's note in her own hand, and how she signs it. */
  note: string;
  signs: string;
  url: string;
  /** (sitting) Absent for the first sitting. */
  sitting?: 2;
}

/** The whole campaign so far, as Form 7G's card shows it. */
export interface CampaignResult {
  files: { number: number; title: string; filed: number; grade?: string; total?: number; cited: number; of: number }[];
  /** A few citation titles from the file, the latest files first. */
  cited: string[];
  complete: boolean;
  note: string;
  signs: string;
  url: string;
}

/** Mother on a Compromised file: nothing is filed, and she does not dwell on it. */
export const COMPROMISED_NOTE = 'Not filed. Again, in the morning.';

/** The facts of one review, from the results and the story's record of the run. */
export function shareResult(r: Results, rec: FileRecord | undefined, url: string): ShareResult {
  const file = (FILE_IDS as string[]).includes(r.missionId) ? STORY[r.missionId as FileId] : undefined;
  const lost = r.outcome === 'compromised';
  const awarded = lost ? [] : (rec?.awarded ?? []);
  return {
    number: file?.number ?? 0,
    title: file?.title ?? r.title,
    outcome: r.outcome,
    grade: r.grade,
    gradeTitle: r.gradeTitle,
    approach: r.approach && !lost ? { title: r.approach.title, citation: r.approach.citation } : undefined,
    citations: awarded.filter((a) => a.kind === 'citation').map((a) => ({ title: a.title, text: a.text })),
    reprimands: awarded.filter((a) => a.kind === 'reprimand').map((a) => ({ title: a.title, text: a.text })),
    time: r.time,
    total: r.total,
    remark: [...(rec?.remarks?.first ?? []), ...r.remarks, ...(rec?.remarks?.last ?? [])][0],
    note: lost ? COMPROMISED_NOTE : (file?.mothersNote ?? ''),
    signs: lost ? 'M.' : (file?.signs ?? 'M.'),
    url,
    ...(r.sitting ? { sitting: r.sitting } : {}),
  };
}

/** "File 3: Low Tide" (free flight and anything outside the campaign: its own title). */
export const fileName = (s: { number: number; title: string; sitting?: 2 }): string => (s.number ? `File ${s.number}: ${s.title}${s.sitting ? ', second sitting' : ''}` : s.title);

/**
 * The line for the clipboard:
 * "Form G/17b. File 3: Low Tide. Ghost, A+, in 6:42. Cited: Under the Wall. https://…"
 */
export function shareText(s: ShareResult): string {
  const head = `Form G/17b. ${fileName(s)}.`;
  if (s.outcome === 'compromised') return `${head} Compromised at ${fmtTime(s.time)}. The operative was not. Nothing filed. ${s.url}`;
  const how = s.approach ? `${s.approach.title}, ${s.grade}` : s.grade;
  const cited = s.citations[0] ? `Cited: ${s.citations[0].title}.` : 'No citations. Present.';
  return `${head} ${how}, in ${fmtTime(s.time)}. ${cited} ${s.url}`;
}

/** Form 7G's card: every file, played or not, with its best grade and how many of its citations are on file. */
export function campaignResult(f: File7G, best: Record<string, { total: number; grade: string }>, done: string[], url: string): CampaignResult {
  // (archive) A file found, not issued, is no row of the campaign's card.
  const files = FILE_IDS.filter((id) => !FOUND_FILES.includes(id)).map((id) => {
    const s = STORY[id];
    const e = f.files[id];
    const b = best[id];
    return { number: s.number, title: s.title, filed: e?.filed ?? 0, grade: b?.grade, total: b?.total, cited: s.personnel.filter((p) => p.kind === 'citation' && e?.awards.includes(p.id)).length, of: s.personnel.filter((p) => p.kind === 'citation').length };
  });
  const played = FILE_IDS.filter((id) => (f.files[id]?.filed ?? 0) > 0);
  const cited = played
    .slice()
    .reverse()
    .map((id) => STORY[id].personnel.find((p) => p.kind === 'citation' && f.files[id]!.awards.includes(p.id))?.title)
    .filter((t): t is string => !!t)
    .slice(0, 3);
  const last = played.length ? STORY[played[played.length - 1]!] : undefined;
  return {
    files,
    cited,
    complete: done.includes('m6'),
    note: last ? last.mothersNote : 'No operations on file. The Committee awaits developments.',
    signs: last?.signs ?? 'M.',
    url,
  };
}

/** A file name for a saved card: "gull-britannia-file-3-low-tide.png". */
export function cardFileName(what: string): string {
  const slug = what
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `gull-britannia-${slug}.png`;
}
