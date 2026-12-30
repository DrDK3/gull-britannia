/**
 * (O-129) File 2's chain, the count (src/gull/game/m2count.ts, docs/design/trouble.md), on the real town by a pilot with
 * the player's inputs only (m2real.ts): the crust on the pavement and the long call, the Adjutant gone to count the
 * gulls, a company that numbers off, and the Order off an unattended lectern. Then the ways it goes wrong and wears
 * out, and her return of gulls.
 */
import { describe, expect, it } from 'vitest';
import { fileRecord } from '../../src/gull/game/awards';
import { Chronicle } from '../../src/gull/game/chronicle';
import { GuardState } from '../../src/gull/game/guard';
import { Mode } from '../../src/gull/game/gull';
import { ItemState, type Item } from '../../src/gull/game/items';
import { M2 } from '../../src/gull/game/m2';
import { HALF_PAST_SIX, troubleReport } from '../../src/gull/game/story/trouble';
import { v3 } from '../../src/gull/game/world';
import { fresh, review, theOrder, theStrike, toTheRoost, type Flight } from './m2real';

const crustOf = (f: Flight): Item => f.m.items.find((i) => i.kind === 'crust' && i.home.pos.n > 320)!;
const what = (f: Flight): string[] => f.m.count!.log.entries.map((x) => x.what);

interface Watch {
  poses: Map<string, Set<string>>;
  /** Seconds with nobody's eye on the lectern while she is counting. */
  alone: number;
  /** The other sentry has turned round to the lectern. */
  late: boolean;
  shouted: Set<string>;
  chronicle: Chronicle;
}

function begin(seed: number): Flight & { w: Watch } {
  const f = fresh(seed);
  const { m, p } = f;
  const w: Watch = { poses: new Map(), alone: 0, late: false, shouted: new Set(), chronicle: new Chronicle(m) };
  const step = p.step.bind(p);
  const look = () => {
    for (const x of [...m.guards, ...m.npcs]) {
      const s = w.poses.get(x.id) ?? new Set<string>();
      s.add(x.anim);
      if (x.moving) s.add('moving');
      w.poses.set(x.id, s);
      if (x.speech) w.shouted.add(`${x.id}: ${x.speech.text}`);
    }
    if (m.osipov.distractionKind() === 'lectern' && m.osipov.watches(m.document.home.pos)) w.late = true;
    if (m.voronova.distractionKind() === 'count' && m.voronova.isBusy() && !m.guards.some((g) => g.watches(m.document.home.pos))) w.alone += 1 / 60;
  };
  p.step = (c = {}, poop = false) => {
    step(c, poop);
    look();
  };
  return { ...f, w };
}

/** Tag her from the station roof, down beside the crust, and call; `stay` there so long (s), or do not call (−1). */
function call(f: Flight, stay = 0): void {
  const { m, p } = f;
  const g = p.g;
  for (let i = 0; i < 10 * 60 && !m.voronova.tagged; i++) {
    p.lookAt(m.voronova.headPosition());
    p.step({ scout: true });
  }
  const c = crustOf(f).pos;
  if (g.mode !== Mode.Air) p.takeOff();
  p.flyTo(v3(c.e + 9, c.n + 8, c.h + 7), 4, 40);
  for (let i = 0; i < 20 * 60 && g.mode !== Mode.Ground; i++) {
    p.lookAt(v3(c.e + 0.8, c.n + 0.8, c.h));
    p.step({ land: true });
  }
  p.note('by the crust');
  expect(g.mode, p.log.join('\n')).toBe(Mode.Ground);
  for (let i = 0; i < 6 * 60 && Math.hypot(g.pos.e - c.e, g.pos.n - c.n) > 3; i++) {
    p.lookAt(c);
    p.step({ forward: true });
  }
  if (stay < 0) return;
  m.signal();
  p.wait(stay, () => false);
}

/** Round by the river and in low from behind the stand, under its canopy; the Order in the beak, and off with it. */
function takeTheOrder(f: Flight): boolean {
  const { m, p } = f;
  const g = p.g;
  const d = m.document.pos;
  p.takeOff();
  p.flyTo(v3(-240, 316, d.h + 6), 6, 30);
  p.flyTo(v3(d.e + 24, d.n, d.h + 1.5), 4, 30);
  for (let i = 0; i < 25 * 60 && m.beak !== m.document; i++) {
    if (process.env['TRACE'] && i % 20 === 0) p.note(m.prompt());
    p.lookAt(d, false);
    if (/order/i.test(m.prompt()) && /^(\{interact\}|\[E\])/.test(m.prompt())) {
      m.interact();
      p.step();
      continue;
    }
    const flat = Math.hypot(d.e - g.pos.e, d.n - g.pos.n);
    p.step(g.mode !== Mode.Air ? { forward: flat > 1 } : flat < 6 ? { land: true } : { forward: g.airSpeed < 9, flap: g.pos.h < d.h + 0.6 });
  }
  p.note(`${m.beak === m.document ? 'the Order' : 'no Order'}; she is at ${m.voronova.pos.n.toFixed(1)}`);
  return m.beak === m.document;
}

/** Over the roofs to the Dorothy May. */
function home(f: Flight): boolean {
  const { m, p } = f;
  p.takeOff();
  p.flyTo(v3(-262, 330, 20), 8, 40);
  const pot = m.pot.pos;
  p.flyTo(v3(pot.e, pot.n, pot.h + 8), 10, 90);
  for (let i = 0; i < 25 * 60 && !m.delivered; i++) {
    p.lookAt(pot, false);
    if (m.dropInRange(m.document) && /^(\{interact\}|\[E\])/.test(m.prompt())) m.interact();
    p.step(p.g.mode === Mode.Air ? { land: true } : {});
  }
  return m.delivered;
}

for (const seed of [7, 1000]) {
  describe(`the count, seed ${seed}`, () => {
    it('she goes to count them, the company numbers off, and the Order goes with no strike and nobody the wiser', () => {
      const f = begin(seed);
      const { m, p, w } = f;
      call(f);
      expect(takeTheOrder(f) && home(f), p.log.join('\n')).toBe(true);
      expect(review(f)).toBe(true);
      if (process.env['REPORT_OUT']) process.stderr.write(`${JSON.stringify({ what: what(f), t: m.elapsed, alone: w.alone, r: fileRecord(m, w.chronicle.facts, p.results!)!.intercept }, null, 1)}\n${p.log.join('\n')}\n${[...w.shouted].join('\n')}\n`);
      expect(p.results!.outcome).toBe('complete');
      expect(m.stats.spotted).toBe(0);
      expect(m.brokenCount).toBe(0);
      expect(what(f)).toEqual(expect.arrayContaining(['count.gulls', 'count.went', 'count.numbered', 'order.gone']));
      expect(m.orderTakenDuring).toBe('count');
      expect(w.alone).toBeGreaterThan(8);
      // And it has an end: Osipov, told to watch it, gets round to it.
      expect(w.late).toBe(true);
      expect(what(f)).toContain('count.late');
      // With the sound off: he points, she comes down the steps and points, and a whole company moves in turn.
      expect([...w.poses.get('kulik')!]).toContain('point');
      expect([...w.poses.get('voronova')!]).toEqual(expect.arrayContaining(['point', 'moving', 'outrage']));
      expect([...w.poses].filter(([id, s]) => id.startsWith('rank-1') && s.has('salute')).length).toBe(10);
      // One incident at most: a call heard.
      expect(m.alert.peak).toBe(0);
      const r = fileRecord(m, w.chronicle.facts, p.results!)!.intercept!;
      expect(r.heading).toContain('RETURN OF GULLS');
      expect(r.body[0]).toMatch(/^18\.30\.\d\d Pte Kulik/);
    }, 120_000);
  });
}

describe('the count goes wrong', () => {
  it('by the caller staying to be counted: five', () => {
    const f = begin(7);
    call(f);
    expect(f.p.wait(30, () => what(f).includes('count.five'))).toBe(true);
    f.p.wait(1, () => false);
    expect(f.m.stats.spotted).toBe(1);
    expect(f.m.alert.level).toBeLessThanOrEqual(1);
    const r = troubleReport(f.m.count!.log, 0, HALF_PAST_SIX)!;
    if (process.env['REPORT_OUT']) process.stderr.write(`${JSON.stringify(r, null, 1)}\n`);
    expect(r.body.at(-1)).toBe('TOTAL: four gulls, and one other.');
    expect(r.body.join()).not.toContain('observing the Order');
  }, 60_000);

  it('by the food being had back before she gets there: none, and she comes home', () => {
    const f = begin(7);
    const { m, p } = f;
    call(f, 5);
    crustOf(f).take();
    p.takeOff();
    p.flyTo(v3(-262, 340, 20), 8, 30);
    expect(p.wait(20, () => what(f).includes('count.none'))).toBe(true);
    expect(what(f)).not.toContain('count.numbered');
    expect(p.wait(30, () => m.voronova.state === GuardState.Routine && Math.hypot(m.voronova.pos.e - M2.voronova.e, m.voronova.pos.n - M2.voronova.n) < 1)).toBe(true);
  }, 60_000);
});

describe('the count, elsewhere along the road', () => {
  /** The crust carried off, set down at (e, n) on foot, and the call. */
  const carried = (f: Flight, e: number, n: number, h: number) => {
    const { m, p } = f;
    const g = p.g;
    const to = v3(e, n, h);
    const c = crustOf(f);
    call(f, -1);
    for (let i = 0; i < 8 * 60 && m.beak !== c; i++) {
      p.lookAt(c.pos);
      if (/Snatch/.test(m.prompt())) m.interact();
      p.step(Math.hypot(g.pos.e - c.pos.e, g.pos.n - c.pos.n) > 0.6 ? { forward: true } : {});
    }
    expect(m.beak, m.prompt()).toBe(c);
    p.takeOff();
    p.flyTo(v3(-262, n, h + 9), 6, 40);
    p.flyTo(v3(e + 10, n, h + 4), 3, 30);
    for (let i = 0; i < 20 * 60 && g.mode !== Mode.Ground; i++) {
      p.lookAt(to);
      p.step({ land: true });
    }
    for (let i = 0; i < 15 * 60 && Math.hypot(g.pos.e - e, g.pos.n - n) > 1.5; i++) {
      p.lookAt(to);
      p.step({ forward: true });
    }
    p.wait(1, () => false);
    if (m.beak) m.interact();
    p.wait(0.5, () => false);
    p.note(`set down at ${c.pos.e.toFixed(1)},${c.pos.n.toFixed(1)},${c.pos.h.toFixed(1)} from ${g.modeName()}`);
    m.signal();
  };

  it('south of the stand she counts from the end of the deck, and it is Kulik who is told to watch', () => {
    const f = begin(7);
    carried(f, -281.6, 283, f.m.world.groundAt(-281.6, 283));
    f.p.takeOff();
    f.p.flyTo(v3(-250, 300, 20), 8, 30);
    f.p.wait(30, () => false);
    expect(what(f), f.p.log.join('\n')).toEqual(expect.arrayContaining(['count.south', 'count.went', 'count.watched', 'count.numbered', 'count.total']));
    expect([...f.w.poses].filter(([id, s]) => id.startsWith('rank-0') && s.has('salute')).length).toBe(10);
    expect([...f.w.shouted].some((s) => s.startsWith('kulik: I have it'))).toBe(true);
  }, 60_000);

  it('by the stand they come to her, and she goes nowhere', () => {
    const f = begin(7);
    carried(f, -277.2, 303, f.m.world.groundAt(-277.2, 303));
    f.p.takeOff();
    f.p.flyTo(v3(-250, 300, 20), 8, 30);
    f.p.wait(12, () => false);
    expect(what(f), f.p.log.join('\n')).toContain('count.stand');
    expect(what(f)).not.toContain('count.went');
  }, 60_000);
});

describe('the count wears out', () => {
  it('the second time she has the number; the third they are on the list; and only the first moves her', () => {
    const f = begin(7);
    const { m, p, w } = f;
    const away = () => {
      p.takeOff();
      p.landOn(m.perches.find((x) => x.id === 'station')!, 40);
      p.wait(60, () => m.voronova.state === GuardState.Routine && m.kulik.state === GuardState.Routine && !m.count!.running);
    };
    call(f);
    away();
    const n = m.voronova.pos.n;
    for (const k of ['count.again', 'count.listed']) {
      // Another crust where the first was, as a townsman might throw it.
      const at = crustOf(f).home.pos;
      crustOf(f).placeHome();
      expect(crustOf(f).state).toBe(ItemState.Placed);
      expect(at.n).toBeGreaterThan(320);
      call(f);
      away();
      expect(what(f)).toContain(k);
      expect(Math.abs(m.voronova.pos.n - n)).toBeLessThan(2);
    }
    expect(what(f).filter((x) => x === 'count.went').length).toBe(1);
    expect([...w.shouted].some((s) => s.includes('It was four last time'))).toBe(true);
  }, 120_000);
});

describe('File 2 without it', () => {
  it('is as it was: a strike, the Order, and the memorandum the file has always had', () => {
    const f = begin(1000);
    expect(toTheRoost(f) && theStrike(f) && theOrder(f) && review(f), f.p.log.join('\n')).toBe(true);
    expect(what(f).filter((x) => x.startsWith('count.'))).toEqual([]);
    const r = fileRecord(f.m, f.w.chronicle.facts, f.p.results!)!.intercept!;
    expect(r.heading).toContain('The Gull Question');
  }, 60_000);

  it('and the same start flown the same way counts the same gulls at the same moments', () => {
    const play = () => {
      const f = begin(7);
      call(f, 27);
      return JSON.stringify({ log: f.m.count!.log.entries, at: f.m.gull.pos, heat: f.m.alert.heat });
    };
    expect(play()).toBe(play());
  }, 60_000);
});
