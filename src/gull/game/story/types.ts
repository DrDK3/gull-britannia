/**
 * The story as data. Everything the campaign says lives under `src/gull/game/story/`: plain objects, no logic beyond
 * small look-ups, no DOM. What it all means is in `docs/story/bible.md`; the level briefs are in `docs/story/missions/`.
 *
 * Rules the content keeps (tests/gull/story.test.ts checks them):
 *  - A control is named by its action, `{flap}`, `{scout}` (ids in ../actions.ts). Never a key.
 *  - A radio line is 140 characters at most. A longer thought is two lines in the same beat.
 *  - Mother, the Committee, the Wing and the skipper never use an exclamation mark. The garrison may shout.
 *  - A name put into a line at play time is written `%who%` (never `{who}`, which would read as an action).
 */

export type FileId = 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6' | 'm7' | 'm8' | 'm9';
export const FILE_IDS: FileId[] = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'];
/** (archive, D121) Files found, not issued: no part of the campaign's order, its card or its end. */
export const FOUND_FILES: readonly FileId[] = ['m8'];
/** The campaign proper ends with this file (the logbook, the share card, the last brass); Files 7 and 9 are postscripts to it. */
export const LAST_FILE: FileId = 'm6';

/** Everyone who speaks, is spoken of, or has a file. `CAST` in cast.ts has one entry for each. */
export type CastId =
  // Section G and the town
  | 'scrumpy'
  | 'mother'
  | 'committee'
  | 'skipper'
  | 'clerk'
  | 'pascoe'
  | 'pinhay'
  // The Bomber Wing
  | 'gristle'
  | 'wimbush'
  | 'nelson'
  | 'padre'
  // The garrison (No. 4 Section: filin, lapin, dunayev, borovsky, kulik, osipov)
  | 'filin'
  | 'lapin'
  | 'borovsky'
  | 'dunayev'
  | 'voronova'
  | 'grushkov'
  | 'marshal'
  | 'utkin'
  | 'cook'
  | 'kulik'
  | 'osipov'
  | 'sorokin'
  | 'pichugin'
  | 'garrison'
  // S-197
  | 'chaikin'
  | 'golubev'
  | 'krull'
  | 'ilyin'
  | 'oberst'
  | 'crew'
  // The cruiser Protokol (File 7)
  | 'lebedev'
  | 'sinitsyn'
  | 'drozdov'
  | 'petukhov'
  | 'vorobyov'
  | 'baklanov'
  | 'kasha'
  | 'pelmen'
  // The submarine that was never told (File 9)
  | 'merriman';

export type Side = 'section-g' | 'wing' | 'town' | 'garrison' | 'boat';

export interface CastMember {
  id: CastId;
  /** Full name and rank, as a file would give it. */
  name: string;
  /** The label on a radio line or in the radio log ("Mother", "Gristle"). */
  tag: string;
  /** The ids the game gives this person, where they differ from the cast id (`corporal` is Dunayev). */
  gameIds?: string[];
  side: Side;
  /** One line: who this is. */
  role: string;
  wants: string;
  flaw: string;
  /** How they change from File 1 to File 6. */
  arc: string;
  /** How to write them. */
  voice: string;
  /** Three lines that could be nobody else's. Empty for those who never speak. */
  samples: string[];
  /** The files they appear in. */
  files: FileId[];
}

/**
 * The radio's priorities, as the message system has them (src/gull/app/messages.ts): an urgent line interrupts, a
 * normal one waits its turn, a flavour line is dropped when the queue is busy and its moment has passed.
 */
export type Priority = 'urgent' | 'normal' | 'flavour';

export interface RadioLine {
  speaker: CastId;
  priority: Priority;
  /** 140 characters at most, `{action}` tokens allowed. */
  text: string;
  /** Said aloud in the scene (a speech bubble over the speaker), not on the radio. */
  aloud?: boolean;
  /** Colour that keeps (`aside`): it waits in the mission for a quiet radio, and is not dropped for being late. */
  keeps?: boolean;
}

/** One moment of a mission: what sets it off, in words, and what is said. A level builder calls it by `id`. */
export interface RadioBeat {
  id: string;
  /** The condition, in words. */
  when: string;
  lines: RadioLine[];
}

export const TIERS = ['calm', 'suspicious', 'alarmed', 'afterwards'] as const;
export type Tier = (typeof TIERS)[number];

/**
 * What one character says aloud in one file, by how worried they are. `calm` is the routine; `suspicious` is a question
 * mark; `alarmed` is seeing, chasing and searching; `afterwards` is the walk back and the rest of the mission.
 * `extra` holds lines for named occasions. Where a key matches a kind of line a Guard says (`search`, `lost`, `theft`,
 * `recover`, `again`, `purpose`, `noise`, `whistle`, `call`), it replaces that kind for this character.
 */
export interface BarkPool {
  who: CastId;
  /** A guard can spot the gull and has six lines or more a tier; anyone else has three or more. */
  role: 'guard' | 'npc';
  calm: string[];
  suspicious: string[];
  alarmed: string[];
  afterwards: string[];
  extra?: Record<string, string[]>;
}

export interface Briefing {
  /** 'SECTION G / FILE 3' */
  file: string;
  dateline: string;
  /** The card shown before play: 80 words at most, paragraphs separated by a blank line. */
  brief: string;
  /** One line each, in order. */
  orders: string[];
  /** The whole dossier, for those who open it. */
  dossier: string;
  signed: string;
}

export interface ObjectiveText {
  id: string;
  text: string;
  optional?: boolean;
}

export interface Debrief {
  /** The operation went as intended. Ends on the next file's hook. */
  standard: string;
  /** The operation was Compromised: it still ends, the story still moves, and somebody is unbearable about it. */
  compromised: string;
  /** Other endings, each with its condition in words. */
  alt?: { when: string; text: string }[];
}

/** An overheard memorandum, letter or telephone call: the other side's account of what the player just did. */
export interface Intercept {
  id: string;
  heading: string;
  /** One paragraph or entry a line. */
  body: string[];
  /** A note added by another hand. */
  footnote?: string;
  /** Bodies that replace this one in particular cases; with a footnote of their own when the main one would not fit. */
  alt?: { when: string; body: string[]; footnote?: string }[];
}

/** A remark by the Committee on the performance review. */
export interface CommitteeRemark {
  when: string;
  text: string;
}

/** An entry the review can add to the operative's personnel file. */
export interface PersonnelEntry {
  id: string;
  kind: 'citation' | 'reprimand';
  title: string;
  /** As it reads in the file. */
  text: string;
  /** What earns it, in words. */
  when: string;
}

export interface FileStory {
  id: FileId;
  number: number;
  title: string;
  district: string;
  /** One line for the list of operations. */
  blurb: string;
  /** The day and hour of the fiction, British Summer Time. */
  date: string;
  hour: string;
  briefing: Briefing;
  objectives: ObjectiveText[];
  /** Perch names and hints, by the mission's perch id. */
  perches?: Record<string, { name: string; hint: string }>;
  radio: RadioBeat[];
  /** Short notices for the toast feed, by name. */
  toasts?: Record<string, string>;
  barks: BarkPool[];
  debrief: Debrief;
  /** The line under a Compromised review's grade: the operation lost, the operative not, and what will come round again. */
  lost: string;
  intercept: Intercept;
  committee: CommitteeRemark[];
  personnel: PersonnelEntry[];
  /** The line this file adds to Private Borovsky's record. */
  borovskyFile: string;
  /** No. 4 Section's Part II Orders for the day after: where the garrison's awkward squad has got to (Form 7G). */
  sectionOrders: string;
  /** What the skipper leaves in the lobster pot. */
  pot: string;
  /** What Mother adds, by hand, to the operative's file. */
  mothersNote: string;
  /** How the Kommandatura's own file describes the gull after this. */
  garrisonNote: string;
  /** The last file's closing screen, after the debrief (File 6): what happened next, briefly; less when Compromised. */
  epilogue?: { standard: string[]; compromised: string[]; signed: string };
  /** How Mother signs this file's debrief and her note, if not "for the Committee" (File 6: her initials). */
  signs?: string;
}

/** Which sitting of a file this is: the first, or the second (D174), with what the garrison learned from the first. */
export type Sitting = 1 | 2;

/**
 * (sitting, D174) A file sat a second time: the words that differ. The mission is the first sitting's with a few
 * things of the garrison's changed; whatever is not here is said as in the first sitting. A beat whose id is
 * `m1.second.x` is said in place of `m1.x` (`sittingBeat`, index.ts), and those in `silent` are not said at all: a
 * lesson the player has had, or a line that is no longer true.
 */
export interface SecondSitting {
  /** One line for the list of operations. */
  blurb: string;
  /** The card shown before play: what the garrison has changed, in a short paragraph; then what is wanted. */
  brief: string;
  orders: string[];
  dossier: string;
  /** Objectives of the second sitting's own, or worded for it. */
  objectives: ObjectiveText[];
  toasts?: Record<string, string>;
  radio: RadioBeat[];
  silent: readonly string[];
  /** Lines said aloud on occasions of its own, by who says them. */
  barks: Partial<Record<CastId, Record<string, string[]>>>;
  debrief: Debrief;
  intercept: Intercept;
  committee: CommitteeRemark[];
  /** The line under a Compromised review's grade. */
  lost: string;
}

/** Something the player did that nobody asked for, and that somebody noticed. */
export interface ReactiveMoment {
  id: string;
  /** The game event that may set it off (a name for the hook to listen for). */
  event: string;
  /** The condition, in words. */
  when: string;
  /** once: once a campaign. file: once a file. cooldown: again after a decent interval. */
  repeat: 'once' | 'file' | 'cooldown';
  /** The files it can happen in; all of them if absent. */
  files?: FileId[];
  /** Two or three ways of saying it. Pick one; do not repeat it next time. */
  variants: RadioLine[];
}

/** A radio line, briefly: `say('mother', 'Noted.')`. Normal priority unless told otherwise. */
export function say(speaker: CastId, text: string, priority: Priority = 'normal'): RadioLine {
  return { speaker, priority, text };
}

/**
 * Colour that keeps (review 6, W-12): scene-setting that is as true in two minutes as now (who the old gentleman in
 * the greatcoat is, why the sergeant-major is in Exeter). Thrown at a busy radio it was dropped after 15 s like any
 * colour, and a file's opening is always busy: the stranger heard 1 of File 2's 16 colour lines and 1 of File 5's 8,
 * and then sat through two minutes of silence. A line written with `aside` waits in the mission (`Mission.sayKept`)
 * for a quiet radio. A remark on the moment (a miss, a landing) stays plain `'flavour'`: late, it is wrong.
 */
export function aside(speaker: CastId, text: string): RadioLine {
  return { speaker, priority: 'flavour', text, keeps: true };
}

/** A line said aloud in the scene, over the speaker's head. */
export function aloud(speaker: CastId, text: string, priority: Priority = 'normal'): RadioLine {
  return { speaker, priority, text, aloud: true };
}
