/**
 * (O-129) "Each incident report must tell what the player actually did, in order": three runs of File 1 on the real
 * town by a pilot with the player's inputs only (quiet; one chain; two that fed each other and one that went wrong)
 * give three clearly different reports, each true to its own log. And the words, by the bible's rules.
 */
import { describe, expect, it } from 'vitest';
import { fileRecord } from '../../src/gull/game/awards';
import { Chronicle } from '../../src/gull/game/chronicle';
import { reportAuthor, TROUBLE_WORDS, troubleReport } from '../../src/gull/game/story/trouble';
import { TroubleLog } from '../../src/gull/game/trouble';
import { awayRoundTheTown, begin, deliverAndLunch, unseenRoute, type Flight } from './m1pilot';
import { realTown } from './realtown';
import { eat, offTheCove, stealPasty, takeTheDispatch, troubledRun } from './troublePilot';

function run(seed: number, play: (f: Flight) => boolean) {
  const f = begin(realTown(), seed);
  const c = new Chronicle(f.m);
  f.p.takeOff();
  expect(play(f)).toBe(true);
  awayRoundTheTown(f.p);
  deliverAndLunch(f);
  expect(f.p.results?.outcome).toBe('complete');
  const r = fileRecord(f.m, c.facts, f.p.results!)!.intercept!;
  const what = f.m.trouble!.log.entries.map((x) => x.what);
  if (process.env['REPORT_OUT']) process.stderr.write(`${JSON.stringify({ what, t: f.m.elapsed, spotted: f.m.stats.spotted, peak: f.m.alert.peak, r }, null, 1)}\n`);
  return { what, heading: r.heading, body: r.body };
}

describe('three runs, three reports', () => {
  it('quiet: the carbon the file has always had', () => {
    // The unseen route as it always was; the chronicle is only read at the end, and this run has nothing for it.
    const f = unseenRoute(realTown(), 7);
    expect(f.p.results?.outcome).toBe('complete');
    const log = f.m.trouble!.log;
    expect(log.entries.map((x) => x.what)).toEqual(['dispatch.gone']);
    expect(troubleReport(log, 0)).toBeUndefined();
    const r = fileRecord(f.m, new Chronicle(f.m).facts, f.p.results!)!.intercept!;
    if (process.env['REPORT_OUT']) process.stderr.write(`${JSON.stringify(r, null, 1)}\n`);
    expect(r.heading).not.toContain('Dunayev');
  }, 120_000);

  it('one chain, and then two that fed each other and one that went wrong', () => {
    const one = run(7, (x) => {
      const got = stealPasty(x);
      eat(x);
      offTheCove(x);
      return got && takeTheDispatch(x, 40);
    });
    const many = run(7, troubledRun);
    expect(one.heading).toContain('Dunayev');
    expect(many.heading).toContain('Borovsky');
    expect(many.what).toEqual(expect.arrayContaining(['pasty.gulls', 'pasty.statement', 'kerb.hit', 'kerb.roof']));
    expect(many.body.filter((l) => one.body.includes(l))).toEqual([]);
    // In order: the baker, the statement, the roof, the dispatch.
    const at = (w: string) => many.body.findIndex((l) => l.includes(w));
    expect(at('Baker robbed')).toBeGreaterThanOrEqual(0);
    expect(at('statement')).toBeGreaterThan(at('Baker robbed'));
    expect(at('look up')).toBeGreaterThan(at('statement'));
    expect(at('Dispatch')).toBeGreaterThan(at('look up'));
  }, 200_000);
});

describe('the report', () => {
  it('is written by the man who had the worst of it', () => {
    const by = (...what: string[]) => {
      const l = new TroubleLog();
      what.forEach((w, i) => l.note(i * 40, w, 'borovsky'));
      return troubleReport(l, 0) && reportAuthor(l);
    };
    expect(by('dispatch.gone')).toBeUndefined();
    expect(by('visit.2')).toBeUndefined();
    expect(by('visit.3')).toBe('borovsky');
    expect(by('pasty.robbed')).toBe('dunayev');
    expect(by('kerb.hit')).toBe('filin');
    expect(by('mob.kitchen')).toBe('cook');
    expect(by('mob.table')).toBe('borovsky');
    expect(by('mob.kitchen', 'kerb.prints')).toBe('borovsky');
  });

  it('says only what was logged, at the file’s clock, in at most a dozen lines', () => {
    const l = new TroubleLog();
    for (let i = 0; i < 30; i++) l.note(i * 61, i % 2 ? 'kerb.water' : 'pasty.robbed', 'borovsky');
    const r = troubleReport(l, 0)!;
    expect(r.body[0]).toMatch(/^13\.20 Baker/);
    expect(r.body.length).toBeLessThanOrEqual(12);
  });

  it('keeps the bible’s rules', () => {
    for (const { who, text } of TROUBLE_WORDS) {
      expect(text, text).not.toMatch(/[\u0400-\u04FF]|\b(vodka|drunk|dead|died|kill|blood)\b/i);
      expect(text, text).not.toMatch(/\b(press|key [A-Z])\b/i);
      expect(text.length, text).toBeLessThanOrEqual(140);
      if (who === 'filin') expect(text).not.toContain('!');
    }
  });
});
