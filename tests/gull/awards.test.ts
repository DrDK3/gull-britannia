/**
 * The end of a file (awards.ts): which intercept, which citations and reprimands, the Committee's standing remarks,
 * and Form 7G. Files 1's routes are flown by the pilot with a narrator listening (its chronicle is what the review
 * reads).
 */
import { describe, expect, it } from 'vitest';
import { NOT_DECIDED, RULES, emptyFile7G, enterOnFile, fileRecord, readFile7G, type FileRecord } from '../../src/gull/game/awards';
import { NO_CONTROLS } from '../../src/gull/game/gull';
import { Mission2 } from '../../src/gull/game/m2';
import { Narrator } from '../../src/gull/game/narrator';
import { M1_STORY, M2_STORY, STORY, line } from '../../src/gull/game/story';
import { Chronicle } from '../../src/gull/game/chronicle';
import type { Mission } from '../../src/gull/game/mission';
import { compromisedByClock, flightHooks, teaRoute, unseenRoute, type Flight } from './m1pilot';
import * as F3 from './m3pilot';
import { m1World } from './m1world';

function flown(route: (w: ReturnType<typeof m1World>) => Flight): { f: Flight; rec: FileRecord } {
  let n: Narrator | undefined;
  flightHooks.onBegin = (m) => (n = new Narrator(m).attach());
  try {
    const f = route(m1World());
    const rec = fileRecord(f.m, n!.chronicle.facts, f.p.results!)!;
    return { f, rec };
  } finally {
    flightHooks.onBegin = undefined;
  }
}
const ids = (r: FileRecord) => r.awarded.map((a) => a.id);

/** A File 3 route flown with a narrator listening, and what the end of the file makes of it. */
function flown3(route: () => F3.Flight): { f: F3.Flight; rec: FileRecord } {
  let n: Narrator | undefined;
  F3.flightHooks.onBegin = (m) => (n = new Narrator(m).attach());
  try {
    const f = route();
    return { f, rec: fileRecord(f.m, n!.chronicle.facts, f.p.results!)! };
  } finally {
    F3.flightHooks.onBegin = undefined;
  }
}

describe('the end of a file', () => {
  it('has a rule for every citation and reprimand in Files 1 and 2, or a reason it cannot be decided yet', () => {
    for (const f of ['m1', 'm2', 'm3'] as const) {
      for (const p of STORY[f].personnel) {
        expect(p.id in RULES[f]!.awards, p.id).toBe(true);
        if (RULES[f]!.awards[p.id] === null) expect(NOT_DECIDED[p.id], p.id).toBeTruthy();
      }
    }
    for (const id of Object.keys(NOT_DECIDED)) expect(RULES[id.slice(0, 2) as 'm1']!.awards[id], id).toBeNull();
  });

  it('File 1, unseen: Borovsky’s quiet report; a Ghost, before pudding', () => {
    const { f, rec } = flown(unseenRoute);
    expect(f.p.results!.outcome).toBe('complete');
    expect(rec.intercept.body).toEqual(M1_STORY.intercept.alt![0]!.body);
    expect(rec.intercept.heading).toBe(M1_STORY.intercept.heading);
    // F-8: the minute answers this report, not the one with "several" gulls in it.
    expect(rec.intercept.footnote).toBe(M1_STORY.intercept.alt![0]!.footnote);
    expect(rec.intercept.footnote).not.toMatch(/Several/);
    expect(ids(rec)).toEqual(expect.arrayContaining(['m1.ghost', 'm1.before_pudding']));
    expect(ids(rec)).not.toContain('m1.tea_leaf');
    expect(rec.remarks.first).toEqual([M1_STORY.committee[0]!.text]);
    expect(rec.remarks.last).toEqual([M1_STORY.committee.at(-1)!.text]);
    // Every citation of File 1 can be judged now (the mackerel in the pot is built); this run left it in the pot.
    expect(rec.undecided).toEqual([]);
    expect(ids(rec)).not.toContain('m1.fish_received');
  });

  it('File 1, by the tea: the tea report, and Tea Leaf', () => {
    const { rec } = flown(teaRoute);
    expect(rec.intercept.body).toEqual(M1_STORY.intercept.body);
    expect(ids(rec)).toContain('m1.tea_leaf');
  });

  it('File 1, Compromised: the courier’s good day, the Compromised debrief, and nothing on file', () => {
    const { f, rec } = flown(compromisedByClock);
    expect(rec.outcome).toBe('compromised');
    expect(rec.intercept.body).toEqual(M1_STORY.intercept.alt![2]!.body);
    expect(rec.debrief).toBe(f.p.results!.debrief);
    expect(rec.debrief).toBe(M1_STORY.debrief.compromised);
    expect(rec.awarded).toEqual([]);
    expect(rec.remarks.first).toEqual([]);
    const file = emptyFile7G();
    expect(enterOnFile(file, rec)).toBe(file);
  });

  it('File 2: Voronova’s memo, its strike-free version, and the citations a mission’s state decides', () => {
    const m = new Mission2(m1World()).init();
    const n = new Narrator(m).attach();
    m.start();
    for (let i = 0; i < 60; i++) m.step(1 / 60, NO_CONTROLS);
    const r = m.computeResults();
    // No strike: the strike-free memo, and "Eyes Front" once the Order is taken before any signal.
    n.chronicle.facts.paperBeforeStrike = true;
    let rec = fileRecord(m, n.chronicle.facts, r)!;
    expect(rec.intercept.body).toEqual(M2_STORY.intercept.alt![0]!.body);
    expect(ids(rec)).toContain('m2.eyes_front');
    expect(rec.remarks.last).toContain(M2_STORY.committee.find((c) => c.when === 'The Order was taken without a strike.')!.text);
    // Broken twice, the first time on the first pass, twelve hits from the Wing, and the Marshal's coat.
    m.brokenCount = 2;
    m.stats.flockHits = 12;
    m.marshalHits.wing = 1;
    n.chronicle.facts.scrambles = 2;
    n.chronicle.facts.scramblesAtFirstBreak = 1;
    rec = fileRecord(m, n.chronicle.facts, r)!;
    expect(rec.intercept.body).toEqual(M2_STORY.intercept.body);
    expect(ids(rec)).toEqual(expect.arrayContaining(['m2.reform', 'm2.about_to_receive', 'm2.contribution', 'm2.before_the_marshal']));
    expect(rec.undecided.sort()).toEqual(['m2.fresh_tea', 'm2.glory_to']);
  });
});

describe('Form 7G', () => {
  it('File 3, under the wall: the nil return, Under the Wall and Not on the List, and a File 3 page on Form 7G', () => {
    const { rec } = flown3(F3.underTheWall);
    expect(rec.file).toBe('m3');
    expect(rec.outcome).toBe('complete');
    expect(rec.intercept.body).toEqual(STORY.m3.intercept.body);
    expect(ids(rec)).toEqual(['m3.under_the_wall', 'm3.not_on_the_list']);
    expect(rec.undecided).toEqual([]);
    expect(rec.debrief).toBe(STORY.m3.debrief.standard);
    expect(rec.remarks.first).toEqual(STORY.m3.committee.filter((c) => c.when === 'Always.').map((c) => c.text));
    const f7 = enterOnFile(emptyFile7G(), rec);
    expect(f7.files.m3).toEqual({ awards: ['m3.under_the_wall', 'm3.not_on_the_list'], filed: 1 });
  });

  it('File 3, by the list and by the Wing: There Is Always a Carbon; Release', () => {
    expect(ids(flown3(F3.theList).rec)).toContain('m3.carbon');
    expect(ids(flown3(F3.theWing).rec)).toContain('m3.wing_out');
    expect(ids(flown3(F3.theGlint).rec)).toContain('m3.magpie');
    expect(ids(flown3(F3.inCompany).rec)).toContain('m3.different_legs');
  });

  it('File 3, loud: the ring read is a reprimand on file', () => {
    const { rec } = flown3(F3.loudRoute);
    expect(rec.outcome).toBe('complete');
    expect(ids(rec)).toContain('m3.read');
    expect(ids(rec)).not.toContain('m3.under_the_wall');
  });

  it('File 3, Compromised: the one-tin return, the Compromised debrief, and nothing on file', () => {
    const { rec } = flown3(F3.compromisedByClock);
    expect(rec.outcome).toBe('compromised');
    expect(rec.intercept.body).toEqual(STORY.m3.intercept.alt![0]!.body);
    expect(rec.debrief).toBe(STORY.m3.debrief.compromised);
    expect(rec.awarded).toEqual([]);
    expect(enterOnFile(emptyFile7G(), rec)).toEqual(emptyFile7G());
  });

  it('enters a run: citations kept across runs in the story’s order, and a count of times filed', () => {
    const { rec: a } = flown(unseenRoute);
    const { rec: b } = flown(teaRoute);
    let f = enterOnFile(emptyFile7G(), a);
    f = enterOnFile(f, b);
    const e = f.files.m1!;
    expect(e.filed).toBe(2);
    expect(e.awards).toEqual(expect.arrayContaining([...ids(a), ...ids(b)]));
    const order = M1_STORY.personnel.map((p) => p.id);
    expect([...e.awards].sort((x, y) => order.indexOf(x) - order.indexOf(y))).toEqual(e.awards);
  });

  it('reads back what it saved, and nothing it does not understand', () => {
    const f = { version: 1 as const, files: { m1: { awards: ['m1.ghost', 'nonsense', 3], filed: 2 }, m9: { awards: [], filed: 1 } } };
    expect(readFile7G(JSON.parse(JSON.stringify(f)))).toEqual({ version: 1, files: { m1: { awards: ['m1.ghost'], filed: 2 } } });
    expect(readFile7G({ version: 2, files: {} })).toBeUndefined();
    expect(readFile7G('junk')).toBeUndefined();
    expect(readFile7G(null)).toBeUndefined();
  });
});

describe('No. 4 Section on file', () => {
  const rule = (f: 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6', id: string) => RULES[f]!.awards[id]!;
  const fake = (o: object) => o as unknown as Mission;
  const facts = () => new Chronicle(new Mission2(m1World()).init()).facts;

  it('Passed Out: File 1 with no tumble; the Committee recognises the re-form; Lapin’s speech overheard', () => {
    expect(rule('m1', 'm1.passed_out')(fake({ stats: { tumbles: 0 } }), facts())).toBe(true);
    expect(rule('m1', 'm1.passed_out')(fake({ stats: { tumbles: 1 } }), facts())).toBe(false);
    const f = facts();
    expect(rule('m3', 'm3.morale')(fake({}), f)).toBe(false);
    f.said[line('m3.pep_talk', 7)] = 1;
    expect(rule('m3', 'm3.morale')(fake({}), f)).toBe(true);
  });

  it('File 2: a break earns In Their Own Style, and the Committee recognises the procedure', () => {
    const m = new Mission2(m1World()).init();
    const n = new Narrator(m).attach();
    m.start();
    const r = { ...m.computeResults(), outcome: 'complete' as const };
    const remark = M2_STORY.committee.find((c) => c.when === 'The parade re-formed after a break.')!.text;
    let rec = fileRecord(m, n.chronicle.facts, r)!;
    expect(ids(rec)).not.toContain('m2.own_style');
    expect(rec.remarks.last).not.toContain(remark);
    m.brokenCount = 1;
    rec = fileRecord(m, n.chronicle.facts, r)!;
    expect(ids(rec)).toContain('m2.own_style');
    expect(ids(rec)).not.toContain('m2.reform');
    expect(rec.remarks.last).toContain(remark);
  });

  it('Files 4 to 6: through the chain unseen; never seen by Osipov; saluted on the pontoon', () => {
    const chain = (seen: number) => fake({ objectiveState: (id: string) => (id === 'aboard' ? 'done' : 'active'), guards: [{ id: 'chain1', spottedEvents: 0 }, { id: 'chain6', spottedEvents: seen }, { id: 'golubev', spottedEvents: 3 }] });
    expect(rule('m4', 'm4.chain')(chain(0), facts())).toBe(true);
    expect(rule('m4', 'm4.chain')(chain(1), facts())).toBe(false);
    expect(rule('m5', 'm5.not_my_side')(fake({ guards: [{ id: 'osipov', spottedEvents: 0 }] }), facts())).toBe(true);
    expect(rule('m5', 'm5.not_my_side')(fake({ guards: [{ id: 'osipov', spottedEvents: 2 }] }), facts())).toBe(false);
    expect(rule('m6', 'm6.saluted')(fake({ objectiveState: (id: string) => (id === 'given' ? 'done' : 'hidden') }), facts())).toBe(true);
    expect(rule('m6', 'm6.saluted')(fake({ objectiveState: () => 'failed' }), facts())).toBe(false);
  });
});
