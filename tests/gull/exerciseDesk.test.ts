/**
 * The exercise after File 2 on the desk: when the title offers it, what is saved of it (and that a save from before is
 * written back as it was), its line on the service record, File 7's one line for the qualified, and its two pages.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BRIEFINGS, SECOND_BRIEFINGS, OPERATIONS, briefingFor } from '../../src/gull/app/briefings';
import { recordsOf } from '../../src/gull/app/ordersDesk';
import { loadProgress, saveProgress, withQualification, withRun, type Progress } from '../../src/gull/app/progress';
import { DEFAULT_SETTINGS } from '../../src/gull/app/settings';
import { emptyFile7G } from '../../src/gull/game/awards';
import { emptyBook } from '../../src/gull/game/fieldbook';
import { emptyCase } from '../../src/gull/game/medals';
import { readOrders } from '../../src/gull/game/orders';
import { reckon, seniority } from '../../src/gull/game/service';
import { EXERCISE, EXERCISE_FORM, EXERCISE_KNOWN, EXERCISE_OFFERED, EXERCISE_REMARK, QUALIFIED, QUALIFIED_AS, QUALIFIED_RECORD } from '../../src/gull/game/story/exercise';
import { TroubleLog } from '../../src/gull/game/trouble';
import { Title } from '../../src/gull/ui/App';
import { ExerciseEnd } from '../../src/gull/ui/ExerciseEnd';

const NOW = { survey: { fixed: [], memos: [] }, medals: emptyCase(), book: emptyBook(), orders: readOrders(null), personnel: emptyFile7G(), day: 20813, prints: [], thumbsOnly: false, inputMode: 'mouse', msg: { feed: [], toasts: [] } };
const best = { m1: { total: 100, grade: 'B' }, m2: { total: 120, grade: 'A' } };

function title(saved: Progress, o: { unlockAll?: boolean; thumbsOnly?: boolean } = {}): string {
  const st = { ...NOW, saved, settings: { ...DEFAULT_SETTINGS, unlockAll: !!o.unlockAll }, thumbsOnly: !!o.thumbsOnly };
  return renderToStaticMarkup(createElement(Title, { game: { label: (x: string) => x, input: { label: (x: string) => x } } as never, st: st as never }));
}
const row = (html: string) => /<button[^>]*data-exercise.*?<\/button>/s.exec(html)?.[0];

describe('the title', () => {
  it('does not offer it to a fresh save, nor with File 1 done; offers it with File 2, beside the files and not among them', () => {
    expect(row(title({ done: [], best: {} }))).toBeUndefined();
    expect(row(title({ done: ['m1'], best: {} }))).toBeUndefined();
    const html = title({ done: ['m1', 'm2'], best });
    expect(row(html)?.replace(/<[^>]*>/g, '')).toContain(EXERCISE.row);
    expect(row(html)).not.toMatch(/disabled|File \d/);
    // Not in the files' block, which has as many rows as it had, and not the button Enter opens.
    const files = html.slice(html.indexOf('gb-menu-files'), html.indexOf('gb-menu-more'));
    expect(files).not.toContain('data-exercise');
    expect(row(html)).not.toContain('gb-primary');
    expect(OPERATIONS.map((o) => o.id)).not.toContain('q1');
  });

  it('offers it to an old save with the campaign done, and by thumb', () => {
    const all = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'];
    expect(row(title({ done: all, best, found: ['m8'] }))).toBeTruthy();
    expect(row(title({ done: ['m1', 'm2'], best }, { thumbsOnly: true }))).not.toContain('disabled');
  });

  it('shows the best, in words and with its time', () => {
    const r = row(title({ done: ['m1', 'm2'], best, qualified: { grade: 'chalk', time: 61.4 } }))!;
    expect(r).toContain(QUALIFIED_AS.chalk);
    expect(r).toContain('1:01');
  });
});

describe('what is saved', () => {
  afterEach(() => vi.unstubAllGlobals());
  const box = (at: Record<string, string>) => {
    const store = new Map(Object.entries(at));
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
    return store;
  };
  const KEY = 'gull-britannia.progress';

  it('a save from before loads, and is written back, to the byte', () => {
    for (const old of ['{"done":["m1","m2"],"best":{"m1":{"total":100,"grade":"B"},"m2":{"total":120,"grade":"A"}}}', '{"done":["m1"],"best":{},"found":["m8"],"second":{"m1":{"total":9,"grade":"C"}}}', '{"done":[],"best":{}}']) {
      const store = box({ [KEY]: old });
      saveProgress(loadProgress());
      expect(store.get(KEY)).toBe(old);
    }
  });

  it('a qualification is kept, bettered by the grade and then the time, and never lost', () => {
    let p: Progress = { done: ['m1', 'm2'], best };
    p = withQualification(p, { grade: 'route', time: 40 });
    expect(p.qualified).toEqual({ grade: 'route', time: 40 });
    p = withQualification(p, { grade: 'chalk', time: 90 });
    expect(p.qualified).toEqual({ grade: 'chalk', time: 90 });
    for (const worse of [{ grade: 'route', time: 10 }, { grade: 'chalk', time: 90 }, { grade: 'chalk', time: 120 }] as const) expect(withQualification(p, worse)).toBe(p);
    p = withQualification(p, { grade: 'chalk', time: 60 });
    p = withQualification(p, { grade: 'clean', time: 100 });
    expect(p.qualified).toEqual({ grade: 'clean', time: 100 });
    // A file closed after it leaves it, and it is no file done.
    p = withRun(p, 'm3', { total: 10, grade: 'C' });
    expect(p.qualified).toEqual({ grade: 'clean', time: 100 });
    expect(p.done).toEqual(['m1', 'm2', 'm3']);
    box({});
    saveProgress(p);
    expect(loadProgress()).toEqual(p);
  });

  it('one that cannot be read is no qualification', () => {
    for (const q of ['3', '{"grade":"best","time":3}', '{"grade":"clean"}', '{"grade":"clean","time":-1}', 'null']) {
      box({ [KEY]: `{"done":["m1"],"best":{},"qualified":${q}}` });
      expect(loadProgress()).toEqual({ done: ['m1'], best: {} });
    }
  });
});

describe('the service record', () => {
  const at = (saved: Progress) => recordsOf({ ...NOW, saved, settings: DEFAULT_SETTINGS } as never);
  it('has one line for it, with the grade, and only when there is one', () => {
    const none = reckon(at({ done: ['m1', 'm2'], best }));
    for (const g of QUALIFIED) {
      const with1 = reckon(at({ done: ['m1', 'm2'], best, qualified: { grade: g, time: 50 } }));
      expect(with1.slice(0, -1)).toEqual(none);
      expect(with1.at(-1)!.what).toBe(QUALIFIED_RECORD[g]);
      expect(with1.at(-1)!.what).toMatch(/^Qualified: low flying, vessels/);
      expect(with1.at(-1)!.days).toBeGreaterThan(0);
    }
    const days = QUALIFIED.map((g) => seniority(at({ done: ['m1'], best, qualified: { grade: g, time: 50 } })));
    expect(days).toEqual([...days].sort((a, b) => b - a));
  });
});

describe('File 7’s briefing', () => {
  it('begins with one line for somebody who has qualified, and is otherwise what it was; no other file’s is touched', () => {
    expect(briefingFor('m7', 1, false)).toBe(BRIEFINGS['m7']);
    const b = briefingFor('m7', 1, true)!;
    expect(b.short).toBe(`${EXERCISE_KNOWN}\n\n${BRIEFINGS['m7']!.short}`);
    expect({ ...b, short: '' }).toEqual({ ...BRIEFINGS['m7']!, short: '' });
    for (const id of Object.keys(BRIEFINGS)) if (id !== 'm7') expect(briefingFor(id, 1, true)).toBe(BRIEFINGS[id]);
    for (const id of Object.keys(SECOND_BRIEFINGS)) expect(briefingFor(id, 2, true)).toBe(SECOND_BRIEFINGS[id]);
  });
});

describe('its two pages', () => {
  const log = new TroubleLog();
  log.note(0, 'gun.watch', 'melkov', 1);
  log.note(20, 'gun.arc', 'melkov', 1);
  log.note(41, 'gun.chair', 'melkov', 1);
  const st = (grade: (typeof QUALIFIED)[number], was?: Progress['qualified'], kept?: Progress['qualified']) => ({ ...NOW, saved: { done: ['m1', 'm2'], best, qualified: kept ?? { grade, time: 41.25 } }, wasQualified: was, results: { missionId: 'q1', time: 41.25, exercise: { grade, time: 41.25, booms: 2, chalked: grade === 'clean' ? 0 : 2, rounds: 0, log } } });
  const page = (s: object, n: 1 | 2) => renderToStaticMarkup(createElement(ExerciseEnd, { game: { label: (x: string) => x } as never, st: s as never, page: n }));

  it('the ship’s log first, then the form with the grade, the time, the best before it and Mother’s remark', () => {
    for (const g of QUALIFIED) {
      const one = page(st(g), 1);
      expect(one).toContain('GUNNERY LOG');
      expect(one).toContain('09.40');
      expect(one).toContain('On to the form');
      const two = page(st(g), 2);
      expect(two).toContain(`data-qualified="${g}"`);
      expect(two).toContain(EXERCISE_REMARK[g]);
      expect(two).toContain('0:41.2');
      expect(two).toContain(EXERCISE_FORM.noBefore);
      for (const h of [one, two]) expect(h.match(/<button class="gb-primary" data-autofocus="true"/g)).toHaveLength(1);
      expect(two).toContain('Fly it again');
      // No points, no letter, no medal: there is nothing here to collect.
      expect(two).not.toMatch(/points|gb-grade|data-open/);
    }
  });

  it('says whether it was better than the last, and which is kept', () => {
    const was = { grade: 'clean', time: 38.9 } as const;
    const worse = page(st('chalk', was, was), 2);
    expect(worse).toContain('0:38.9. Qualified');
    expect(worse).toContain(EXERCISE_FORM.notBetter);
    expect(page(st('clean', { grade: 'chalk', time: 38.9 }), 2)).toContain(EXERCISE_FORM.better);
    expect(page(st('clean'), 2)).toContain(EXERCISE_FORM.kept);
  });

  it('is mentioned once on File 2’s results, in words that fit', () => {
    expect(EXERCISE_OFFERED.length).toBeLessThan(140);
  });
});
