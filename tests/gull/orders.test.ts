/**
 * The orders of the day (src/gull/game/orders.ts, ordersWatch.ts, service.ts; O-117): the deal over 400 days and as a
 * player's files open, what is kept and how leniently it is read, the rules, the week, the ladder. The pilot that does
 * one order of every kind on the real town is ordersPilot.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { hasSecondSitting, OPERATION_IDS } from '../../src/gull/game/operations';
import {
  attendance,
  creaturesOf,
  deal,
  dropAt,
  drawOrders,
  emptyOrders,
  emptyOrderTally,
  enterCredit,
  enterOrder,
  inTurn,
  KINDS,
  money,
  orderOf,
  payFor,
  readOrders,
  roundOf,
  today,
  WEEKLY,
  weeklyFor,
  weekOf,
  type Opened,
  type OrdersBook,
} from '../../src/gull/game/orders';
import { GRADES, KEEPSAKES, keepsakes, nearest, reckon, seniority, standing, standingAt, type Records } from '../../src/gull/game/service';
import { STATIONS } from '../../src/gull/game/survey';
import { SPECIES } from '../../src/gull/game/wildlife';
import { emptyBook } from '../../src/gull/game/fieldbook';
import { backfill, emptyCase } from '../../src/gull/game/medals';

// handoff: (qualify) nor the exercise after File 2, which is no file.
const FILES = OPERATION_IDS.filter((x) => x !== 'free' && x !== 'q1') as string[];
/** What a player has open with this many files closed. */
const opened = (n: number, again = true): Opened => ({ files: FILES.slice(0, Math.min(n + 1, FILES.length)), done: FILES.slice(0, n), again });
/** 26 December 2026. */
const DAY = 20813;
const WEEKS_AS_ISSUED = ['species', 'lunches', 'stations', 'lunches', 'orders', 'files', 'species'];

describe('the deal', () => {
  const states: [string, (i: number) => Opened][] = [
    ['File 1 closed, and nothing since', () => opened(1)],
    ['every file closed', () => opened(FILES.length)],
    ['nothing but thumbs', () => ({ files: ['m1'], done: ['m1'], again: false })],
    ['a file closed every nine days', (i) => opened(Math.min(FILES.length, 1 + Math.floor(i / 9)))],
  ];
  it.each(states)('400 days, %s: three weights, real things, and no day like the day before', (name, at) => {
    let before: string[] = [];
    const hard = new Map<string, number>();
    const kinds = new Map<string, number>();
    for (let i = 0; i < 400; i++) {
      const o = at(i);
      const d = deal(DAY + i, o, DAY);
      expect(deal(DAY + i, o, DAY)).toEqual(d);
      expect(d.map((k) => orderOf(k)!.kind.weight)).toEqual([1, 2, 3]);
      for (const key of d) {
        const x = orderOf(key)!;
        expect(x.kind.params(o), key).toContain(x.param);
        kinds.set(x.kind.id, (kinds.get(x.kind.id) ?? 0) + 1);
        // What it names exists, and what the player has open.
        if (x.kind.id === 'round') {
          expect(new Set(roundOf(x.param)).size).toBe(4);
          for (const s of roundOf(x.param)) expect(STATIONS.some((y) => y.id === s && !y.indoor && !y.afloat)).toBe(true);
        }
        if (x.kind.id === 'delivery') expect(STATIONS.some((y) => y.id === dropAt(x.param)?.at)).toBe(true);
        if (x.kind.id === 'sighting') {
          expect(creaturesOf(x.param)).toHaveLength(2);
          for (const c of creaturesOf(x.param)) expect(SPECIES.some((y) => y.id === c && y.rarity !== 'rare'), c).toBe(true);
        }
        if (x.kind.id === 'again') expect(hasSecondSitting(x.param)).toBe(true);
        if (x.kind.weight === 3 && x.param !== 'any') expect(o.files).toContain(x.param);
        for (const t of [x.kind.title(x.param), x.kind.how(x.param)]) {
          expect(t, key).not.toMatch(/undefined|!|\{|%/);
          expect(t.length).toBeLessThan(260);
        }
        expect(x.kind.title(x.param).length, x.kind.title(x.param)).toBeLessThanOrEqual(56);
      }
      // None of today's is one of yesterday's; and the light and the skilled are not even of the same kind.
      for (const key of d) expect(before, `day ${i}`).not.toContain(key);
      if (before.length) for (const w of [0, 1]) expect(d[w]!.split(':')[0]).not.toBe(before[w]!.split(':')[0]);
      before = d;
      hard.set(d[2]!.split(':')[0]!, (hard.get(d[2]!.split(':')[0]!) ?? 0) + 1);
    }
    expect(hard.size).toBeGreaterThan(1);
    for (const n of hard.values()) expect(n).toBeLessThan(300);
    console.log(`400 days, ${name}: ${[...kinds].map(([k, n]) => `${k} ${n}`).join(', ')}`);
  });

  it('is nothing until File 1 is closed, and once drawn is the same all day, whatever is opened since', () => {
    const none = emptyOrders();
    expect(drawOrders(none, DAY, opened(0))).toBe(none);
    const b = drawOrders(none, DAY, opened(1));
    expect(today(b, DAY)).toHaveLength(3);
    expect(b.first).toBe(DAY);
    // The first day's heavy order is the next file, whatever day it is.
    for (let d = DAY; d < DAY + 9; d++) expect(today(drawOrders(none, d, opened(1)), d)[2]!.key).toBe('next:m2');
    expect(drawOrders(b, DAY, opened(3))).toBe(b);
  });

  // (firstweek) A tank on Monday, a tank on Wednesday; and a second sitting of File 2 the day after it was first closed.
  it('brings no light order round again within three days, no skilled one within four, and no second sitting while a file is new', () => {
    for (const n of [1, 4, FILES.length]) {
      const got = Array.from({ length: 400 }, (_, i) => deal(DAY + i, opened(n), DAY).map((k) => k.split(':')[0]!));
      for (const [w, gap] of [[0, 3], [1, 4]] as const)
        for (let i = 0; i < 400; i++) for (let k = 1; k < gap; k++) if (got[i + k]) expect(got[i + k]![w], `day ${i} and ${k} on`).not.toBe(got[i]![w]);
      if (n < FILES.length) expect(got.some((d) => d[2] === 'again')).toBe(false);
      // Every kind there is comes up in the first fortnight.
      expect(new Set(got.slice(0, 14).flatMap((d) => d.slice(0, 2))).size).toBe(KINDS.filter((k) => k.weight < 3).length);
    }
  });

  it('still reads a sighting of one creature, as it was dealt before there were two to a sighting', () => {
    const b = readOrders({ version: 1, first: DAY, days: { [DAY]: { deal: ['sighting:mute-swan', 'tank:any', 'next:m2'], done: ['sighting:mute-swan'] } }, weeks: {} });
    expect(b.total).toBe(1);
    expect(orderOf('sighting:mute-swan')!.kind.title('mute-swan')).toBe('Confirm one mute swan');
    expect(orderOf('sighting:nobody+mute-swan')).toBeUndefined();
  });

  it('goes round a list in turns with no two neighbours alike', () => {
    for (const n of [2, 3, 5, 8]) {
      const list = Array.from({ length: n }, (_, i) => i);
      const got = Array.from({ length: n * 40 }, (_, i) => inTurn(list, i, 9));
      for (let i = 1; i < got.length; i++) expect(got[i]).not.toBe(got[i - 1]);
      for (const x of list) expect(got.filter((y) => y === x).length).toBe(40);
    }
  });
});

describe('the rules', () => {
  it('every kind is not done by an empty run, and is by the run it asks for', () => {
    const did: Record<string, Partial<ReturnType<typeof emptyOrderTally>>> = {
      round: { stood: roundOf('station') },
      delivery: { delivered: true },
      sighting: { seen: ['robin', 'jackdaw'] },
      ride: { rides: { higher: 30 } },
      low: { low: true },
      towers: { towers: true },
      tank: { tank: 12 },
      jets: { jets: 1 },
      helis: { helis: 1 },
      chalk: { missed: 1 },
      next: { closed: { id: 'm2', sitting: 1, grade: 'D', alert: 3 } },
      grade: { closed: { id: 'm2', sitting: 1, grade: 'B', alert: 3 } },
      quiet: { closed: { id: 'm1', sitting: 1, grade: 'D', alert: 1 } },
      again: { closed: { id: 'm2', sitting: 2, grade: 'D', alert: 3 } },
    };
    const p: Record<string, string> = { round: 'station', sighting: 'robin+jackdaw', ride: 'higher', next: 'm2', grade: 'm2', again: 'm2' };
    for (const k of KINDS) {
      const param = p[k.id] ?? 'any';
      expect(k.done(emptyOrderTally('free'), param), k.id).toBe(false);
      expect(did[k.id], `a rule tried for ${k.id}`).toBeDefined();
      expect(k.done({ ...emptyOrderTally('free'), ...did[k.id] }, param), k.id).toBe(true);
    }
    const grade = KINDS.find((k) => k.id === 'grade')!;
    expect(grade.done({ ...emptyOrderTally('m2'), closed: { id: 'm2', sitting: 1, grade: 'C', alert: 0 } }, 'm2')).toBe(false);
  });
});

describe('the book as kept', () => {
  const played = (days: number): OrdersBook => {
    let b = emptyOrders();
    for (let i = 0; i < days; i++) {
      b = drawOrders(b, DAY + i, opened(4));
      for (const o of today(b, DAY + i)) b = enterOrder(b, DAY + i, o.key);
    }
    return b;
  };
  it('enters an order once, only if it was dealt, and pays for it', () => {
    let b = drawOrders(emptyOrders(), DAY, opened(1));
    const [a] = today(b, DAY);
    expect(enterOrder(b, DAY, 'chalk:nobody')).toBe(b);
    b = enterOrder(b, DAY, a!.key);
    expect([b.total, b.weight, b.attended]).toEqual([1, 1, 1]);
    expect(b.pence).toBe(payFor(DAY, a!.key).pence);
    expect(enterOrder(b, DAY, a!.key)).toBe(b);
  });
  it('comes back as it was written, and whatever cannot be read is left out', () => {
    const b = played(5);
    expect(readOrders(JSON.parse(JSON.stringify(b)))).toEqual(b);
    for (const bad of [null, 3, 'x', [], {}, { version: 2 }, { version: 1, days: 4, weeks: [], total: 'many' }]) expect(readOrders(bad)).toEqual(emptyOrders());
    const odd = readOrders({ version: 1, days: { [DAY]: { deal: ['tank:any', 'elephant:any', 7], done: ['tank:any', 'elephant:any'] }, soon: { deal: ['tank:any'] } }, weeks: { 3: null }, total: -4, pence: NaN });
    expect(odd.days).toEqual({ [DAY]: { deal: ['tank:any'], done: ['tank:any'] } });
    // The totals are never less than what the days prove.
    expect([odd.total, odd.weight, odd.attended]).toEqual([1, 2, 1]);
  });
  it('keeps sixty days and all the totals; a missed day takes nothing away', () => {
    const b = played(90);
    expect(Object.keys(b.days)).toHaveLength(60);
    expect([b.total, b.attended]).toEqual([270, 90]);
    expect(readOrders(JSON.parse(JSON.stringify(b))).total).toBe(270);
    const later = drawOrders(b, DAY + 200, opened(4));
    expect([later.total, later.weight, later.pence, later.attended]).toEqual([b.total, b.weight, b.pence, b.attended]);
    expect(attendance(later, DAY + 200)).toBe('Present on 90 days. 111 days of leave, granted retrospectively.');
  });
  it('the weeks are as they were first issued: a week’s count is kept under the week alone', () => {
    expect(Array.from({ length: 7 }, (_, i) => weeklyFor(weekOf(DAY) + i).id)).toEqual(WEEKS_AS_ISSUED);
  });

  it('fills the week’s order from run to run, and finishes it once', () => {
    for (let k = 0; k < WEEKLY.length; k++) {
      const day = DAY + 7 * k;
      const w = weeklyFor(weekOf(day));
      let b = emptyOrders();
      let finished = 0;
      for (let i = 0; i < w.need * 2 + 4; i++) {
        const r = enterCredit(b, day, { kind: w.of, what: `x${Math.floor(i / 2)}` });
        b = readOrders(JSON.parse(JSON.stringify(r.next)));
        if (r.finished) finished++;
      }
      expect(finished, w.id).toBe(1);
      expect(b.weeksDone).toBe(1);
      expect(enterCredit(emptyOrders(), day, { kind: w.of === 'file' ? 'lunch' : 'file', what: 'm1' }).next).toEqual(emptyOrders());
    }
    // Monday to Sunday.
    expect(weekOf(4)).toBe(weekOf(10));
    expect(weekOf(3)).not.toBe(weekOf(4));
  });
  it('reckons in old money', () => {
    expect([0, 0.5, 1.5, 12, 27, 66, 243.5].map(money)).toEqual(['0d', '½d', '1½d', '1s', '2s 3d', '5s 6d', '£1 3½d']);
  });
});

describe('the ladder', () => {
  const rec = (n: number, o: OrdersBook = emptyOrders()): Records => ({ done: FILES.slice(0, n), best: Object.fromEntries(FILES.slice(0, n).map((f) => [f, { grade: 'B' }])), survey: { fixed: [], memos: [] }, medals: backfill(emptyCase(), FILES.slice(0, n), 0), book: emptyBook(), orders: o });
  it('has every earned thing in it, and a new player has none', () => {
    expect(seniority(rec(0))).toBe(0);
    expect(standing(rec(0)).name).toBe('Casual Gull');
    const one = rec(1);
    expect(seniority(one)).toBe(45);
    expect(standing(one).grade).toBe(1);
    const more: Records = { ...one, second: { m1: { grade: 'A+' } }, survey: { fixed: ['station'], memos: [] }, book: { ...emptyBook(), seen: { ...emptyBook().seen, robin: { first: 'free', n: 0 }, otter: { first: 'free', n: 0 } } }, orders: { ...emptyOrders(), total: 3, weight: 6, weeksDone: 1 } };
    expect(reckon(more).every((l) => l.days > 0)).toBe(true);
    expect(seniority(more)).toBe(45 + 40 + 3 + 9 + 24 + 20);
  });
  it('climbs without end, one rung at a time', () => {
    for (let i = 1; i < GRADES.length; i++) expect(GRADES[i]!.at).toBeGreaterThan(GRADES[i - 1]!.at);
    let was = standingAt(0);
    for (let d = 1; d < 2200; d++) {
      const s = standingAt(d);
      expect(s.next.at).toBeGreaterThan(d);
      expect(s.from).toBeLessThanOrEqual(d);
      if (s.name !== was.name) expect(s.name).toBe(was.next.name);
      was = s;
    }
    expect(standingAt(1600).name).toBe('Controller of Lunch, with 2 bars');
  });
  it('always says three things that would earn more, for a beginner and an old hand', () => {
    for (const n of [1, 3, FILES.length]) {
      const b = drawOrders(emptyOrders(), DAY, opened(n));
      const l = nearest(rec(n, b), opened(n), DAY);
      expect(l).toHaveLength(3);
      expect(new Set(l.map((x) => x.what)).size).toBe(3);
      for (const x of l) expect(x.days).toBeGreaterThan(0);
    }
  });
  it('leaves something at the nest for each grade and each tenth order', () => {
    expect(KEEPSAKES.filter((k) => k.grade !== undefined).map((k) => k.grade)).toEqual(GRADES.slice(1).map((_, i) => i + 1));
    expect(keepsakes({ grade: 0 }, 0)).toEqual([]);
    expect(keepsakes({ grade: 1 }, 10).map((k) => k.id)).toEqual(['ticket', 'marble']);
    expect(new Set(KEEPSAKES.map((k) => k.id)).size).toBe(KEEPSAKES.length);
  });
});
