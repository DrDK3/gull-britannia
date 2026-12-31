import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { addedLine, awardNext, awardsHold, PAPERS, papersOffered, sightingsPlated, type PaperSaves } from '../../src/gull/app/papers';
import { EndOfFile } from '../../src/gull/ui/EndOfFile';
import { emptyFile7G } from '../../src/gull/game/awards';
import { emptyBook } from '../../src/gull/game/fieldbook';
import { backfill, emptyCase } from '../../src/gull/game/medals';
import { readOrders } from '../../src/gull/game/orders';
import { FILE_IDS, STORY, type FileId } from '../../src/gull/game/story';

const NOBODY: PaperSaves = { done: [], best: {}, survey: { fixed: [], memos: [] }, medals: emptyCase(), book: emptyBook(), orders: readOrders(null), personnel: emptyFile7G() };

describe('the papers the title offers (O-130)', () => {
  it('(shakedown) a new player’s File 1 shows no plate of a book nobody has mentioned; every other flight does', () => {
    expect(sightingsPlated('m1', [])).toBe(false);
    expect(sightingsPlated('m1', ['m1'])).toBe(true);
    expect(sightingsPlated('m2', ['m1'])).toBe(true);
    expect(sightingsPlated('free', [])).toBe(true);
  });

  it('a first visit: none', () => {
    expect(papersOffered(NOBODY)).toEqual([]);
  });

  it('File 1 not done, but free flight flown: each paper with something in it, and no orders', () => {
    const swan = { ...emptyBook(), seen: { ...emptyBook().seen, 'mute-swan': { first: 'free' as const, n: 1 } } };
    const crumb = { version: 1 as const, held: { crumb: { cls: 1, first: 'free' } } } as PaperSaves['medals'];
    // Seniority is reckoned from all three, so Form 7G has something on it with any of them.
    expect(papersOffered({ ...NOBODY, survey: { fixed: ['pontoon'], memos: [] } })).toEqual(['form7g', 'survey']);
    expect(papersOffered({ ...NOBODY, book: swan })).toEqual(['form7g', 'book']);
    expect(papersOffered({ ...NOBODY, medals: crumb })).toEqual(['form7g', 'medals']);
    expect(papersOffered({ ...NOBODY, survey: { fixed: ['pontoon'], memos: [] }, book: swan, medals: crumb })).toEqual(['form7g', 'survey', 'medals', 'book']);
  });

  it('File 1 done, or the whole campaign: every paper, empty or not', () => {
    expect(papersOffered({ ...NOBODY, done: ['m1'] })).toEqual([...PAPERS]);
    const all = [...FILE_IDS];
    expect(papersOffered({ ...NOBODY, done: all, medals: backfill(emptyCase(), all, 0) })).toEqual([...PAPERS]);
  });

  it('reads the saves and changes none of them', () => {
    const before = JSON.stringify(NOBODY);
    papersOffered(NOBODY);
    expect(JSON.stringify(NOBODY)).toBe(before);
  });

  it('says in one sentence what was added, and only that', () => {
    expect(addedLine(PAPERS)).toBe('Added to your folder, now that there is something to put in it: the orders of the day, Form 7G, Form 27G, the medal case and the field book.');
    expect(addedLine(['orders'])).toBe('Added to your folder, now that there is something to put in it: the orders of the day.');
  });
});

/** The end sheets as first put up: the report, or with no report to turn (`record` absent) the results at once. */
function sheet(id: FileId, o: { lost?: boolean; page: 1 | 2 }): string {
  const s = STORY[id];
  const record = { file: id, title: s.title, number: s.number, outcome: o.lost ? 'compromised' : 'complete', intercept: { heading: 'HEADING', body: ['A body.'] }, debrief: 'DEBRIEF. It was a gull.', remarks: { first: [], last: [] }, awarded: [], undecided: [] };
  const results = { missionId: id, title: s.title, outcome: record.outcome, grade: 'B', gradeTitle: 'Adequate', total: 10, time: 100, alertPeak: 'calm', lines: [['Lunch', 10]], remarks: ['Noted.'], debrief: 'It was a gull.' };
  const st = { results, record, saved: { done: [], best: {} }, survey: NOBODY.survey, medals: NOBODY.medals, book: NOBODY.book, orders: NOBODY.orders, personnel: NOBODY.personnel, prints: [], settings: {}, day: 1 };
  return renderToStaticMarkup(createElement(EndOfFile, { game: { label: (x: string) => x } as never, st: st as never, page: o.page }));
}

describe('after a file: the intercepted report, then one results page', () => {
  it('two pages for every file, won or lost, and nothing to skip', () => {
    for (const id of FILE_IDS)
      for (const lost of [false, true]) {
        const one = sheet(id, { lost, page: 1 });
        const two = sheet(id, { lost, page: 2 });
        expect(one, id).toContain('gb-carbon');
        expect(one, id).toContain('On to the results');
        expect(two, id).toContain('data-debrief');
        expect(two, id).toContain('data-figures');
        expect(one + two, id).not.toMatch(/Skip/);
        // One primary button on each, and it has the focus.
        for (const h of [one, two]) expect(h.match(/<button class="gb-primary" data-autofocus="true"/g), id).toHaveLength(1);
        expect(two.indexOf('gb-grade'), id).toBeLessThan(two.indexOf('data-debrief'));
        expect(two.indexOf('data-debrief'), id).toBeLessThan(two.indexOf('data-figures'));
        expect(two.indexOf('data-figures'), id).toBeLessThan(two.indexOf('data-new'));
      }
  });

  it('File 6 alone has the epilogue, before the debrief; lost, its own two lines and none of the ending’s', () => {
    for (const id of FILE_IDS) expect(sheet(id, { page: 2 }).includes('data-epilogue='), id).toBe(id === 'm6');
    const e = STORY.m6.epilogue!;
    const won = sheet('m6', { page: 2 });
    for (const l of e.standard) expect(won).toContain(l);
    expect(won.indexOf('data-epilogue=')).toBeLessThan(won.indexOf('data-debrief'));
    const lost = sheet('m6', { page: 2, lost: true });
    for (const l of e.standard) expect(lost).not.toContain(l);
    for (const l of e.compromised) expect(lost).toContain(l);
  });

  it('a first file lost offers no Form 7G: there is nothing on it', () => {
    expect(sheet('m1', { page: 2, lost: true })).not.toContain('Form 7G</button>');
    expect(sheet('m1', { page: 2, lost: true })).toContain('Try again');
  });
});

describe('an award and a creature’s plate do not wait for each other (secondlook; the lead)', () => {
  type Pick = (queue: readonly { id: string }[], creature: boolean) => number;
  /** The controller's two steps a frame with nothing else on the screen (game.ts: stepSightings, then stepMedals). */
  const run = (awards: string[], creatures: number, pick: Pick, late: Record<number, string> = {}) => {
    const queue = awards.map((id) => ({ id }));
    const shown: string[] = [];
    let waiting = creatures;
    let creature = 0;
    let award = 0;
    for (let i = 0; i < 600; i++) {
      if (late[i]) queue.push({ id: late[i]! });
      if (creature > 0) {
        creature--;
        // A rare find's plate, taken down for an award, comes back whole.
        if (awardsHold(award > 0, queue)) {
          if (creature > 0) waiting++;
          creature = 0;
        }
      } else if (waiting && !awardsHold(award > 0, queue)) {
        waiting--;
        creature = 12;
        shown.push('creature');
      }
      if (award > 0) award--;
      else {
        const at = pick(queue, creature > 0 || waiting > 0);
        if (at >= 0) {
          shown.push(queue.splice(at, 1)[0]!.id);
          award = 14;
        }
      }
    }
    return { shown, left: queue.length + waiting };
  };
  /** As it was for a day: the head of the queue or nothing. */
  const headOnly: Pick = (queue, creature) => (queue.length && !(creature && queue[0]!.id === 'fieldbook') ? 0 : -1);

  it('the Field Glasses wait for the creature they are for, and go up after its plate', () => {
    expect(awardNext([{ id: 'fieldbook' }], true)).toBe(-1);
    expect(awardNext([{ id: 'fieldbook' }], false)).toBe(0);
    expect(awardNext([{ id: 'crumb' }, { id: 'fieldbook' }], true)).toBe(0);
    expect(awardNext([], true)).toBe(-1);
    expect(run(['fieldbook'], 1, awardNext)).toEqual({ shown: ['creature', 'fieldbook'], left: 0 });
  });

  it('with another award behind them, that one goes up, then the creature, then the Field Glasses', () => {
    expect(awardNext([{ id: 'fieldbook' }, { id: 'crumb' }], true)).toBe(1);
    expect(run(['fieldbook', 'crumb'], 1, awardNext)).toEqual({ shown: ['crumb', 'creature', 'fieldbook'], left: 0 });
    // The other award earned while the rare find's plate is up: the plate comes down for it and comes back.
    const late = run(['fieldbook'], 1, awardNext, { 4: 'crumb' });
    expect(late.left).toBe(0);
    expect(late.shown).toEqual(['creature', 'crumb', 'creature', 'fieldbook']);
    // By the head of the queue alone, nothing of the three was ever shown again.
    expect(run(['fieldbook', 'crumb'], 1, headOnly)).toEqual({ shown: [], left: 3 });
    expect(run(['fieldbook'], 1, headOnly, { 4: 'crumb' }).left).toBe(3);
  });
});
