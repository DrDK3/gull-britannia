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
import { M1_STORY, M2_STORY, STORY } from '../../src/gull/game/story';
import { compromisedByClock, flightHooks, teaRoute, unseenRoute, type Flight } from './m1pilot';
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

describe('the end of a file', () => {
  it('has a rule for every citation and reprimand in Files 1 and 2, or a reason it cannot be decided yet', () => {
    for (const f of ['m1', 'm2'] as const) {
      for (const p of STORY[f].personnel) {
        expect(p.id in RULES[f]!.awards, p.id).toBe(true);
        if (RULES[f]!.awards[p.id] === null) expect(NOT_DECIDED[p.id], p.id).toBeTruthy();
      }
    }
    for (const id of Object.keys(NOT_DECIDED)) expect(RULES[id.slice(0, 2) as 'm1']!.awards[id], id).toBeNull();
  });

  it('File 1, unseen: Borovsky’s quiet report; a Ghost, before pudding, lunch on the wing', () => {
    const { f, rec } = flown(unseenRoute);
    expect(f.p.results!.outcome).toBe('complete');
    expect(rec.intercept.body).toEqual(M1_STORY.intercept.alt![0]!.body);
    expect(rec.intercept.heading).toBe(M1_STORY.intercept.heading);
    expect(ids(rec)).toEqual(expect.arrayContaining(['m1.ghost', 'm1.before_pudding', 'm1.lunch_on_the_wing']));
    expect(ids(rec)).not.toContain('m1.tea_leaf');
    expect(rec.remarks.first).toEqual([M1_STORY.committee[0]!.text]);
    expect(rec.remarks.last).toEqual([M1_STORY.committee.at(-1)!.text]);
    expect(rec.undecided).toEqual(['m1.fish_received']);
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
