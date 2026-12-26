/**
 * The last carbon (review 11, C-8): the one sheet that gathers the whole, offered when File 6 is closed. It lists the
 * work a file a line, the people as File 6 leaves them, and what is left in the drawer; that last is the only place a
 * finished player is told there is a file to find. Held here: it is offered only at the end, it claims a closed file's
 * work and no other's, the drawer names exactly what is owed and empties when nothing is, and every line is plain
 * text in Section G's voice (no key, no token, no shout).
 */
import { describe, expect, it } from 'vitest';
import { hasSecondSitting } from '../../src/gull/game/operations';
import { STORY } from '../../src/gull/game/story';
import { carbonOffered, lastCarbon, type CarbonInput } from '../../src/gull/game/story/lastCarbon';

const SIX = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
const grades = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, { grade: 'B', total: 700 }]));
const base = (over: Partial<CarbonInput> = {}): CarbonInput => ({ done: SIX, best: grades(SIX), surveyed: 0, stations: 23, medals: 0, medalsOf: 31, ...over });

/** Every line of a sheet, for the checks on its words. */
const lines = (c: ReturnType<typeof lastCarbon>): string[] => [c.stamp, c.title, c.preamble, c.workHeading, ...c.work.flatMap((w) => [w.title, w.text]), c.personsHeading, ...c.persons.flatMap((x) => [x.who, x.text]), c.drawerHeading, ...c.drawer, c.foot, c.open, c.close];

describe('the last carbon', () => {
  it('is offered when File 6 is closed, and not before', () => {
    expect(carbonOffered([])).toBe(false);
    expect(carbonOffered(['m1', 'm2', 'm3', 'm4', 'm5'])).toBe(false);
    expect(carbonOffered(['m6'])).toBe(true);
    expect(carbonOffered(SIX)).toBe(true);
  });

  it('lists the campaign’s six in order, each with its title and its best grade, and what it returned', () => {
    const c = lastCarbon(base());
    expect(c.work.map((w) => w.file)).toEqual(SIX);
    for (const w of c.work) {
      expect(w.title).toBe(STORY[w.file].title);
      expect(w.number).toBe(STORY[w.file].number);
      expect(w.grade).toBe('B');
      expect(w.text.startsWith('One ')).toBe(true);
    }
    // No two files returned the same thing.
    expect(new Set(c.work.map((w) => w.text)).size).toBe(6);
  });

  it('claims nothing for a file that was opened by the setting and never closed', () => {
    const c = lastCarbon(base({ done: ['m1', 'm6'], best: grades(['m1', 'm6']) }));
    const m3 = c.work.find((w) => w.file === 'm3')!;
    expect(m3.grade).toBeUndefined();
    expect(m3.text).toMatch(/not closed/i);
    expect(c.work.find((w) => w.file === 'm1')!.text).toMatch(/dispatch/);
    // And no second sitting is owed for a file that was never closed.
    expect(c.drawer.join(' ')).toMatch(/File 1 may be sat a second time/);
  });

  it('adds the postscript and the found file to the work only when they are closed', () => {
    expect(lastCarbon(base()).work.some((w) => w.file === 'm7' || w.file === 'm8')).toBe(false);
    const c = lastCarbon(base({ done: [...SIX, 'm7', 'm8'], best: grades([...SIX, 'm7', 'm8']), found: ['m8'] }));
    expect(c.work.map((w) => w.file)).toEqual([...SIX, 'm7', 'm8']);
  });

  it('says what is left in the drawer: sittings, the postscript, the file to find, the survey, the case', () => {
    const c = lastCarbon(base({ surveyed: 4, medals: 7 }));
    const d = c.drawer.join('\n');
    const owed = SIX.filter(hasSecondSitting).map((id) => STORY[id as 'm1'].number);
    expect(owed.length).toBeGreaterThan(1);
    for (const n of owed) expect(d).toMatch(new RegExp(`Files [0-9, and]*${n}`));
    expect(d).toMatch(/File 7, Elevenses/);
    expect(d).toMatch(/never issued/);
    expect(d).toMatch(/castle/);
    expect(d).toMatch(/4 of 23 stations/);
    expect(d).toMatch(/7 of 31 held/);
    expect(c.empty).toBe(false);
  });

  it('tells a finished player there is a file to find, and stops telling them once it is found', () => {
    expect(lastCarbon(base()).drawer.some((l) => /never issued/.test(l))).toBe(true);
    const found = lastCarbon(base({ found: ['m8'] })).drawer;
    expect(found.some((l) => /never issued/.test(l))).toBe(false);
    expect(found.some((l) => /File 8, Casemate Closed, found in the field/.test(l))).toBe(true);
    const closed = lastCarbon(base({ found: ['m8'], done: [...SIX, 'm8'] })).drawer;
    expect(closed.some((l) => /File 8/.test(l))).toBe(false);
  });

  it('names one sitting in the singular, and drops each as it is sat', () => {
    const owed = SIX.filter(hasSecondSitting);
    const allButOne = Object.fromEntries(owed.slice(1).map((id) => [id, { grade: 'A', total: 900 }]));
    const one = lastCarbon(base({ second: allButOne })).drawer.join('\n');
    expect(one).toMatch(new RegExp(`File ${STORY[owed[0] as 'm1'].number} may be sat a second time, and has not been`));
    const none = lastCarbon(base({ second: Object.fromEntries(owed.map((id) => [id, { grade: 'A', total: 900 }])) })).drawer.join('\n');
    expect(none).not.toMatch(/second time/);
  });

  it('is an empty drawer, and says so, when everything is done', () => {
    const all = [...SIX, 'm7', 'm8', 'm9'];
    const c = lastCarbon({ done: all, best: grades(all), second: Object.fromEntries(SIX.filter(hasSecondSitting).map((id) => [id, { grade: 'A', total: 900 }])), found: ['m8'], surveyed: 23, stations: 23, medals: 31, medalsOf: 31 });
    expect(c.empty).toBe(true);
    expect(c.drawer).toHaveLength(1);
    expect(c.drawer[0]).toMatch(/^Nothing\./);
  });

  it('has the people File 6 leaves, the gull last, and nobody twice', () => {
    const c = lastCarbon(base());
    const who = c.persons.map((x) => x.who);
    expect(new Set(who).size).toBe(who.length);
    expect(who.some((w) => /Borovsky/.test(w))).toBe(true);
    expect(who.some((w) => /Tozer/.test(w))).toBe(true);
    expect(who.some((w) => /Mother/.test(w))).toBe(true);
    expect(who[who.length - 1]).toMatch(/SCRUMPY/);
    expect(c.persons[c.persons.length - 1]!.text).toMatch(/Still here\.$/);
  });

  it('is plain text in the Section’s voice: no token, no shout, straight quotes nowhere, nothing over 170 characters', () => {
    for (const c of [lastCarbon(base()), lastCarbon(base({ found: ['m8'], done: [...SIX, 'm7'] }))]) {
      for (const l of lines(c)) {
        expect(l, l).not.toMatch(/[{}!]/);
        expect(l, l).not.toMatch(/['"]/);
        expect(l.length, l).toBeLessThanOrEqual(170);
        expect(l.trim(), l).toBe(l);
        expect(l.length, l).toBeGreaterThan(0);
      }
    }
  });
});
