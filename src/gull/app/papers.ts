/**
 * (landfall, O-130) Which papers the title offers. A stranger has one thing to do, File 1, and the harbour to fly over;
 * the papers that count things are offered once File 1 is done, or as soon as one has something in it, so that nobody
 * loses sight of a thing they have used. This decides what is shown and nothing else: no record is read again, written
 * or changed by it.
 */
import { enteredCount, SELF } from '../game/fieldbook';
import type { File7G } from '../game/awards';
import { heldCount } from '../game/medals';
import { ordersOpen } from '../game/orders';
import { seniority, type Records } from '../game/service';

/** In the order the title has them. */
export const PAPERS = ['orders', 'form7g', 'survey', 'medals', 'book'] as const;
export type Paper = (typeof PAPERS)[number];

/** The saves the rule reads. */
export type PaperSaves = Records & { personnel: File7G };

/** Has the paper something in it? (The operative is on the book's first page from the start, and does not count.) */
function used(p: Paper, s: PaperSaves): boolean {
  switch (p) {
    case 'orders':
      return false; // None are issued before File 1 is done (game/orders.ts): there is nothing for one to hold.
    case 'form7g':
      return seniority(s) > 0 || Object.values(s.personnel.files).some((f) => (f?.filed ?? 0) > 0);
    case 'survey':
      return s.survey.fixed.length > 0;
    case 'medals':
      return heldCount(s.medals) > 0;
    case 'book':
      return enteredCount(s.book) > (s.book.seen[SELF] ? 1 : 0) || Object.keys(s.book.sets).length > 0;
  }
}

/** The papers offered, for these saves. */
export const papersOffered = (s: PaperSaves): Paper[] => PAPERS.filter((p) => ordersOpen(s) || used(p, s));

/**
 * (shakedown) Whether a common creature's first sighting is plated in play. A new player's File 1 names no field book
 * (the folder gets it when the file is closed), and the plate came up between the sentry's lesson and the table. The
 * creature is entered all the same.
 */
export const sightingsPlated = (operation: string | undefined, done: readonly string[]): boolean => operation !== 'm1' || done.includes('m1');

/**
 * (secondlook; the lead) An award's plate and a creature's are never up together, and the Field Glasses are for the
 * creature just entered: its plate goes up before them. Which award of the queue goes up next, with a creature's plate
 * up or waiting (`creature`) or not: the first that is not the Field Glasses waiting for it; -1, none yet. An award
 * behind the Field Glasses does not wait with them: the creature's plate waits for every other award (`awardsHold`),
 * and the two would wait for each other for the rest of the flight.
 */
export const awardNext = (queue: readonly { id: string }[], creature: boolean): number => queue.findIndex((a) => !(creature && a.id === 'fieldbook'));

/** A creature's plate waits while an award is up, or while one is waiting that does not itself wait for that plate. */
export const awardsHold = (up: boolean, queue: readonly { id: string }[]): boolean => up || queue.some((a) => a.id !== 'fieldbook');

const NAMES: Record<Paper, string> = { orders: 'the orders of the day', form7g: 'Form 7G', survey: 'Form 27G', medals: 'the medal case', book: 'the field book' };

/** File 1's results page, the first time it is done: what the folder has now that it had not (D666). */
export function addedLine(added: readonly Paper[]): string {
  const n = added.map((p) => NAMES[p]);
  const list = n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : (n[0] ?? '');
  return `Added to your folder, now that there is something to put in it: ${list}.`;
}
