/**
 * The last carbon (review 11, C-8): the one sheet that gathers the whole. After File 6 the title said a line and the
 * cabinet was a page of grades; nothing said what had been done, whom it had moved, or that anything was left to find.
 * This is Mr Widger's return of assets on dissolution, typed although he was told there was nothing to return: the
 * work done, a file a line; the people as File 6 left them; and what is still in the drawer, which is the only place a
 * finished player is told that one file was never issued (File 8) and where it is kept.
 *
 * It is offered only when File 6 is closed, and a file is closed only when it was not compromised (`withRun`,
 * app/progress.ts), so every line here may say what that file's own debrief says of a clean ending, and no more.
 * Pure text from the saved progress: no clock, no chance, nothing of the screen.
 */
import { STORY, secondOf, type FileId } from './index';

/** What the sheet is made from: the cabinet's saved state, and the two counts kept beside it. */
export interface CarbonInput {
  /** Files closed (first sittings). */
  done: readonly string[];
  /** The best of each closed file. */
  best: Readonly<Record<string, { grade: string } | undefined>>;
  /** Second sittings closed, by file. */
  second?: Readonly<Record<string, unknown>>;
  /** Files found, not issued. */
  found?: readonly string[];
  /** Form 27G: stations fixed, and how many there are. */
  surveyed: number;
  stations: number;
  /** The medal case: held, and how many there are. */
  medals: number;
  medalsOf: number;
}

export interface CarbonWork {
  file: FileId;
  number: number;
  title: string;
  /** What was done, in the return's own words; absent for a file that was opened by the setting and never closed. */
  text: string;
  grade?: string;
}

export interface CarbonSheet {
  stamp: string;
  title: string;
  preamble: string;
  workHeading: string;
  work: CarbonWork[];
  personsHeading: string;
  persons: { who: string; text: string }[];
  drawerHeading: string;
  drawer: string[];
  /** True when nothing is left: every sitting sat, every file closed, the survey and the case complete. */
  empty: boolean;
  foot: string;
  /** The title screen's button, and the sheet's own. */
  open: string;
  close: string;
}

/** The title screen's button, and the sheet's name. */
export const CARBON_OPEN = 'The last carbon';

/** The campaign's six, in order: the return lists each, closed or not. */
const CAMPAIGN: readonly FileId[] = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];

/** What each closed file returned. Each line is that file's own debrief, shortened: it claims nothing the debrief does not. */
const WORK: Record<FileId, string> = {
  m1: 'One dispatch, off a sentry’s table at Bayard’s Cove. One line of it was in a different hand: S-197.',
  m2: 'One inspection, brought to a close from above. One Inspection Order, off the Commandant’s lectern.',
  m3: 'One tin, out of a lobster pot at the lowest water of the month. The list they searched by was our own.',
  m4: 'One cipher wheel, out of S-197. It came home on Mrs Wimbush, who wishes it known that she did not flap.',
  m5: 'One wheel, exchanged at mid-river for one fisherman. One film, off a dachshund. The minutes on it were ours.',
  m6: 'One warrant, to a private, before the last ferry. One key. One chain. One submarine, stopped, gently.',
  m7: 'One samovar, aboard a cruiser. Her practice was postponed at 10.58 for want of tea. Not Section business: there is no Section.',
  m8: 'One file on gulls, out of the Old Battery. It describes two different gulls, both polite.',
  m9: 'One pilotage, in and out. One lighter of fines, sunk, with nobody in it. One receipt. Not Section business either.',
};

const NOT_CLOSED = 'Opened and not closed. Nothing to return.';

/** The people, as File 6's debrief leaves them when the file is closed. */
const PERSONS: readonly { who: string; text: string }[] = [
  { who: 'Private Borovsky, of Odessa', text: 'On leave. Crossed by the last ferry, warrant in hand, mug in kitbag.' },
  { who: 'Mr Tozer, master of the Dorothy May', text: 'Home. Had the wheel of the last ferry. Said good evening.' },
  { who: 'Third Officer Yeo, known as Mother', text: 'The wireless was not handed in. Sat down.' },
  { who: 'The Marshal', text: 'Took the train.' },
  { who: 'S-197', text: 'Stopped at the boom, at walking pace. To be towed back to Sandquay on Monday.' },
  { who: 'The Committee', text: 'Notes with surprise that it was not consulted.' },
  { who: 'Operative SCRUMPY', text: 'One gull, herring. Asked for, and not returned. Still here.' },
];

/** "1", "1 and 3", "1, 3 and 5". */
function listed(ns: readonly number[]): string {
  if (ns.length <= 1) return ns.join('');
  return `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`;
}

/** What is still in the drawer, a line a thing, in the order a player would come to them. */
function drawer(p: CarbonInput): string[] {
  const out: string[] = [];
  const done = new Set(p.done);
  // Second sittings: only a closed file has one on offer, so only those are owed.
  const owed = CAMPAIGN.filter((id) => done.has(id) && secondOf(id) !== undefined && p.second?.[id] === undefined).map((id) => STORY[id].number);
  if (owed.length === 1) out.push(`File ${owed[0]} may be sat a second time, and has not been. It is offered beside the file.`);
  else if (owed.length > 1) out.push(`Files ${listed(owed)} may each be sat a second time, and have not been. Each is offered beside its file.`);
  if (!done.has('m7')) out.push(`A postscript, dated the morning after: File 7, ${STORY.m7.title}. Open.`);
  else if (!done.has('m9')) out.push(`A second postscript, dated the Sunday after: File 9, ${STORY.m9.title}. Open.`);
  if (!p.found?.includes('m8')) out.push('One file was never issued to the operative and is not in this cabinet. The other side keeps it, at the castle, in the Old Battery. Free flight goes there.');
  else if (!done.has('m8')) out.push(`File 8, ${STORY.m8.title}, found in the field. Open.`);
  if (p.surveyed < p.stations) out.push(`Form 27G, the survey of the occupied town: ${p.surveyed} of ${p.stations} stations fixed. It is done in free flight.`);
  if (p.medals < p.medalsOf) out.push(`The medal case: ${p.medals} of ${p.medalsOf} held.`);
  return out;
}

/** The whole sheet for a cabinet. Offered when File 6 is closed (`carbonOffered`). */
export function lastCarbon(p: CarbonInput): CarbonSheet {
  const done = new Set(p.done);
  const files: FileId[] = [...CAMPAIGN, ...(['m7', 'm8', 'm9'] as const).filter((id) => done.has(id))];
  const left = drawer(p);
  return {
    stamp: 'Carbon · No top copy',
    title: 'Return of assets on dissolution',
    preamble: 'Section G was dissolved at ten o’clock, by minute. A section that is dissolved returns its assets. Mr Widger was told there were none. He has listed them.',
    workHeading: 'Work done',
    work: files.map((id) => ({ file: id, number: STORY[id].number, title: STORY[id].title, text: done.has(id) ? WORK[id] : NOT_CLOSED, ...(done.has(id) && p.best[id] ? { grade: p.best[id].grade } : {}) })),
    personsHeading: 'Persons and vessels affected',
    persons: PERSONS.map((x) => ({ ...x })),
    drawerHeading: 'Left in the drawer',
    drawer: left.length ? left : ['Nothing. Mr Widger has locked it all the same.'],
    empty: left.length === 0,
    foot: 'Leonard Widger, Clerk (Grade III), Finance Section. Minuted. Not filed.',
    open: CARBON_OPEN,
    close: 'Put it back in the drawer',
  };
}

/** The last carbon is there to read once the campaign's last file is closed. */
export const carbonOffered = (done: readonly string[]): boolean => done.includes('m6');
