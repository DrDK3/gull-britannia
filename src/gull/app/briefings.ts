/**
 * Briefing dossiers. Short, dry and deadly serious about very silly things. The words are the story's
 * (src/gull/game/story/m1.ts to m6.ts); this file shapes them for the briefing card.
 *
 * Each has three parts:
 *  - `short`: what the player must know before flying. With `orders` it comes to about 80 words, and it is all that
 *    the briefing card shows at first;
 *  - `orders`: the operation as a numbered list, a few words each;
 *  - `full`: the whole dossier, behind "Read full dossier".
 * Paragraphs are separated by a blank line. Name actions as `{action}` (actions.ts), never keys.
 */

import { M1_STORY, M2_STORY, M3_STORY, M4_STORY, M5_STORY, M6_STORY, type FileStory, M7_STORY, M8_STORY, M9_STORY, SECOND, STORY, type FileId } from '../game/story';
import { EXERCISE, EXERCISE_KNOWN } from '../game/story/exercise';

export interface Briefing {
  file: string;
  dateline: string;
  short: string;
  orders: string[];
  full: string;
  signed: string;
}

/** Files 1 to 3, from the story (src/gull/game/story/): one source for each line. */
function fromStory(f: FileStory): Briefing {
  const b = f.briefing;
  return { file: b.file, dateline: b.dateline, short: b.brief, orders: b.orders, full: b.dossier, signed: b.signed };
}

/** Free flight has no dossier; the Ready gate still says where and when. */
export const FREE_DATELINE = 'DARTMOUTH, DEVON · JUNE 1967';

export const BRIEFINGS: Record<string, Briefing> = {
  m1: fromStory(M1_STORY),
  m2: fromStory(M2_STORY),
  m3: fromStory(M3_STORY),
  m4: fromStory(M4_STORY),
  m5: fromStory(M5_STORY),
  m6: fromStory(M6_STORY),
  m7: fromStory(M7_STORY),
  m8: fromStory(M8_STORY),
  m9: fromStory(M9_STORY),
  // (qualify) The exercise after File 2: a memorandum about a form, all of it on the card (no dossier behind it).
  [EXERCISE.id]: { file: EXERCISE.briefing.file, dateline: EXERCISE.briefing.dateline, short: EXERCISE.briefing.brief, orders: [...EXERCISE.briefing.orders], full: '', signed: EXERCISE.briefing.signed },
};

/** (sitting, D174) The second sittings' briefings, by file: the file's own card, with what changed in its first paragraph. */
export const SECOND_BRIEFINGS: Record<string, Briefing> = Object.fromEntries(
  Object.entries(SECOND).map(([id, s]) => {
    const f = fromStory(STORY[id as FileId]);
    return [id, { file: `${f.file} · SECOND SITTING`, dateline: f.dateline, short: s!.brief, orders: s!.orders, full: s!.dossier, signed: f.signed }];
  }),
);

/** (qualify, D698) The card for a file. File 7's, for somebody who has qualified, begins with a line that says so; nothing else of it changes. */
export function briefingFor(id: string, sitting: 1 | 2, qualified: boolean): Briefing | undefined {
  const b = sitting === 2 ? SECOND_BRIEFINGS[id] : BRIEFINGS[id];
  return b && qualified && id === 'm7' ? { ...b, short: `${EXERCISE_KNOWN}\n\n${b.short}` } : b;
}

/** The words a player sees before choosing to read on: the short text and the orders. */
export function briefingWords(b: Briefing): number {
  return [b.short, ...b.orders].join(' ').split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

export interface OperationInfo {
  id: string;
  title: string;
  blurb: string;
  playable: boolean;
  /** A file after the campaign's end: listed once it is open, and never offered as the next file from a review. */
  postscript?: boolean;
  /** (File 9) The file whose closing opens this one, where that is not the one before it in this list. */
  after?: string;
  /**
   * (archive, D121) A file found, not issued (File 8, in the Old Battery's passages in free flight): listed and open
   * from the find on (Progress.found), in a row of its own; never offered as the next file, and no part of the campaign.
   */
  found?: boolean;
}

/** The campaign. Only playable operations are offered on the title screen. */
export const OPERATIONS: OperationInfo[] = [
  { id: 'm1', title: M1_STORY.title, blurb: M1_STORY.blurb, playable: true },
  { id: 'm2', title: M2_STORY.title, blurb: M2_STORY.blurb, playable: true },
  { id: 'm3', title: M3_STORY.title, blurb: M3_STORY.blurb, playable: true },
  { id: 'm4', title: M4_STORY.title, blurb: M4_STORY.blurb, playable: true },
  { id: 'm5', title: M5_STORY.title, blurb: M5_STORY.blurb, playable: true },
  { id: 'm6', title: M6_STORY.title, blurb: M6_STORY.blurb, playable: true },
  // A postscript (docs/story/missions/m7.md): it opens when File 6 is done; the campaign still ends at File 6.
  { id: 'm7', title: M7_STORY.title, blurb: M7_STORY.blurb, playable: true, postscript: true, after: 'm6' },
  // Found, not issued: free flight finds it in the Old Battery's passages, and the cabinet keeps it from then on.
  { id: 'm8', title: M8_STORY.title, blurb: M8_STORY.blurb, playable: true, found: true },
  // A second postscript (docs/story/missions/m9.md): it opens when File 7 is done, whether File 8 has been found or not.
  { id: 'm9', title: M9_STORY.title, blurb: M9_STORY.blurb, playable: true, postscript: true, after: 'm7' },
];
