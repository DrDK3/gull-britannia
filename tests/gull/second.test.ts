/**
 * The second sittings (D174): the record they are kept in, which is not the first's; File 1 sat again: what is laid
 * differently, what is said, what is said no more, and the courier who has a carbon; and File 3 sat again: nobody counts
 * gulls, and a lid on a roof sends Osipov to look; File 2 sat again: umbrellas, one pair of glasses and two hitches; and File 5 sat again: a coat, its buttons, and what parts them. The
 * twenty starts are in secondStarts1, 2, 3 and 5.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadProgress, saveProgress, withRun } from '../../src/gull/app/progress';
import { fileRecord } from '../../src/gull/game/awards';
import { Chronicle } from '../../src/gull/game/chronicle';
import { GuardState } from '../../src/gull/game/guard';
import { ItemState } from '../../src/gull/game/items';
import { M1, Mission1 } from '../../src/gull/game/m1';
import { M2 } from '../../src/gull/game/m2';
import { BROLLIES, TABLE } from '../../src/gull/game/m2second';
import { M3_SECOND, Mission3 } from '../../src/gull/game/m3';
import { SECOND_BOAT } from '../../src/gull/game/m3watch';
import { M5_WATER, Mission5 } from '../../src/gull/game/m5';
import { MedalWatch, emptyCase } from '../../src/gull/game/medals';
import type { MissionEvent, Results } from '../../src/gull/game/mission';
import { Narrator } from '../../src/gull/game/narrator';
import { createMission, hasSecondSitting } from '../../src/gull/game/operations';
import { SECOND, STORY, sittingBeat } from '../../src/gull/game/story';
import { planOccasion } from '../../src/render/period/crowd';
import { theNoise } from './m1second';
import { theLid } from './m3second';
import { beginAgain2 } from './m2second';
import { fresh } from './m2real';
import { m1World } from './m1world';
import { layFile } from './stranger';
import { beginAgain5, twoLunches } from './m5second';
import { DT } from './pilot';
import { realTown } from './realtown';
import { Mode, NO_CONTROLS } from '../../src/gull/game/gull';
import { v3 } from '../../src/gull/game/world';

const KEY = 'gull-britannia.progress';

describe('the record', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('loads a save from before the second sittings as it did, and writes it back the same', () => {
    const old = { done: ['m1', 'm2'], best: { m1: { total: 900, grade: 'A' } }, found: ['m8'] };
    store.set(KEY, JSON.stringify(old));
    const p = loadProgress();
    expect(p).toEqual(old);
    saveProgress(p);
    expect(JSON.parse(store.get(KEY)!)).toEqual(old);
  });

  it('keeps each sitting’s best apart, and closes and opens nothing by the second', () => {
    const first = withRun({ done: [], best: {} }, 'm1', { total: 900, grade: 'A' });
    expect(first).toEqual({ done: ['m1'], best: { m1: { total: 900, grade: 'A' } } });
    const again = withRun(first, 'm1', { total: 1300, grade: 'B' }, 2);
    expect(again.done).toEqual(['m1']);
    expect(again.best).toEqual(first.best);
    expect(again.second).toEqual({ m1: { total: 1300, grade: 'B' } });
    expect(withRun(again, 'm1', { total: 700, grade: 'C' }, 2)).toEqual(again);
    expect(withRun(again, 'm1', { total: 1400, grade: 'A' }, 2).second).toEqual({ m1: { total: 1400, grade: 'A' } });
    expect(withRun(again, 'm1', { total: 1000, grade: 'A+' }).second).toEqual(again.second);
    saveProgress(again);
    expect(loadProgress()).toEqual(again);
  });

  it('leaves out of a second list what it cannot read', () => {
    for (const second of ['x', 7, null, [], { m1: 4 }, { m1: { total: 'many', grade: 'A' } }]) {
      store.set(KEY, JSON.stringify({ done: ['m1'], best: {}, second }));
      expect(loadProgress()).toEqual({ done: ['m1'], best: {} });
    }
  });
});

/** A mission of a sitting, narrated, with what was said in it. */
function laid(sitting: 1 | 2, seed = 7) {
  const m = createMission('m1', m1World(), seed, undefined, sitting) as Mission1;
  const n = new Narrator(m).attach();
  const events: MissionEvent[] = [];
  m.start();
  const step = (seconds: number, until?: () => boolean) => {
    for (let i = 0; i < seconds * 60 && !m.finished && !until?.(); i++) {
      m.step(DT, NO_CONTROLS, false);
      events.push(...m.takeEvents());
    }
  };
  const said = () => events.filter((e) => e.type === 'radio').map((e) => (e as { text: string }).text);
  return { m, n, events, step, said };
}

describe('File 1, sat again', () => {
  it('is the same file with what the garrison learned, and nobody meets it by accident', () => {
    expect(hasSecondSitting('m1')).toBe(true);
    const a = laid(1).m;
    const b = laid(2).m;
    expect([a.id, a.sitting, b.id, b.sitting]).toEqual(['m1', 1, 'm1', 2]);
    // The first: bare tea, bare dispatch, the corporal at his tea, chips on the bench, lessons, a round fired wide.
    expect([a.dispatch.covered, a.watch.corporal.offDuty, a.carbon, a.garrison.ranging, a.lessonsSkipped]).toEqual([false, true, undefined, true, false]);
    expect(a.npcs.some((x) => x.id === 'clerk')).toBe(true);
    // The second: none of that.
    expect([b.dispatch.covered, b.watch.corporal.offDuty, b.garrison.ranging, b.lessonsSkipped]).toEqual([true, false, false, true]);
    expect(b.carbon?.state).toBe(ItemState.Placed);
    expect(b.npcs.some((x) => x.id === 'clerk')).toBe(false);
    expect(b.objectives.filter((o) => o.state === 'active').map((o) => o.id)).toEqual(['scout', 'lunch', 'carbon', 'dispatch']);
    // Its draws are the first sitting's: the guards come out of the same dice.
    expect(b.dispatch.pos).toEqual(a.dispatch.pos);
    expect(b.pasty.pos).toEqual(a.pasty.pos);
  });

  it('says its own words, and none of the first sitting’s that are no longer so', () => {
    const { step, said } = laid(2);
    step(60);
    const own = new Set(SECOND.m1!.radio.flatMap((b) => b.lines.map((l) => l.text)));
    expect(said()[0]).toBe(SECOND.m1!.radio[0]!.lines[0]!.text);
    const silent = new Set(SECOND.m1!.silent.flatMap((id) => STORY.m1.radio.find((b) => b.id === id)!.lines.map((l) => l.text)));
    expect(said().filter((t) => silent.has(t))).toEqual([]);
    expect(said().some((t) => own.has(t))).toBe(true);
    // Every one of its beats stands for one of the file's, or is asked for by name in the mission.
    for (const id of SECOND.m1!.silent) expect(sittingBeat(id, 2)).toBeUndefined();
    expect(sittingBeat('m1.start', 1)).toBe(STORY.m1.radio.find((b) => b.id === 'm1.start'));
  });

  it('names the noise while one is still to be had: the pasty, then the carbon, then the wait alone (C-19)', () => {
    const T = SECOND.m1!.toasts!;
    const { m, step } = laid(2);
    m.gull.spawn(m.gutterPerch.pos, Math.PI / 2, -0.5);
    m.gull.perch = m.gutterPerch;
    step(1);
    expect(m.gull.isPerched()).toBe(true);
    const waits = new Set([T['planWait'], T['planWaitPasty'], T['planWaitCarbon']]);
    // Through a minute of their rounds: every wait said under a watched table, and nothing but waits and the plan.
    const through = (seconds: number) => {
      const seen = new Set<string>();
      for (let i = 0; i < seconds * 60 && !m.finished; i++) {
        step(1 / 60);
        const p = m.prompt();
        if (waits.has(p)) seen.add(p);
      }
      return [...seen];
    };
    // Mrs Pascoe has not shouted and her pasty is on the sill: the wait names it.
    expect(through(60)).toEqual([T['planWaitPasty']]);
    // The pasty gone without a shout: the courier's carbon is the noise still to be had.
    m.pasty.state = ItemState.Consumed;
    expect(through(60)).toEqual([T['planWaitCarbon']]);
    // The carbon gone too: nothing is promised that cannot be had.
    m.carbon!.state = ItemState.Delivered;
    expect(through(60)).toEqual([T['planWait']]);
    expect(m.finished).toBe(false);
    for (const k of ['planWait', 'planWaitPasty', 'planWaitCarbon']) expect(T[k]!.startsWith('The table is being watched. Wait for both backs'), k).toBe(true);
    // A shout that has been had is not offered again.
    const again = laid(2).m;
    again.watch.fetch('baker');
    expect(again.watch.hasFetched('baker')).toBe(true);
    expect(again.watch.hasFetched('courier')).toBe(false);
  });

  it('sends both soldiers to whoever has been robbed, once each, and the table is then nobody’s', () => {
    const { m, step } = laid(2);
    const c = m.carbon!;
    m.gull.pos = { e: c.pos.e, n: c.pos.n, h: c.pos.h + 0.8 };
    m.gull.launched = true;
    step(0.1);
    m.interact();
    expect(m.beak).toBe(c);
    step(1.5);
    m.gull.pos = { e: c.pos.e - 30, n: c.pos.n + 40, h: 60 };
    const men = [m.sentry, m.watch.corporal];
    expect(men.map((g) => g.state)).toEqual([GuardState.Distracted, GuardState.Distracted]);
    expect(m.nobodyNear()).toBe(true);
    const t0 = m.elapsed;
    step(60, () => !m.nobodyNear());
    // Long enough to put a carbon down and see to a mug; not long enough to go home and come back.
    expect(m.elapsed - t0).toBeGreaterThan(15);
    expect(m.elapsed - t0).toBeLessThan(45);
    expect(men.every((g) => Math.hypot(g.pos.e - M1.table.e, g.pos.n - M1.table.n) > 5)).toBe(true);
  });

  it('is lost to the courier with either paper left to collect: he goes back up the lane for his carbon', () => {
    const { m, step, said, events } = laid(2);
    // The dispatch gone from the table by other means: what is left is the carbon.
    m.dispatch.take();
    step(700, () => m.watch.courierPhase === 'to_carbon');
    expect(m.watch.courierPhase).toBe('to_carbon');
    expect(m.elapsed).toBeGreaterThan(590);
    step(120);
    expect(m.outcome).toBe('compromised');
    expect(said().some((t) => /gone back for the carbon/.test(t))).toBe(true);
    const r = events.find((e) => e.type === 'finished');
    expect(r?.type === 'finished' && r.results.sitting).toBe(2);
    expect(r?.type === 'finished' && r.results.debrief).toBe(SECOND.m1!.debrief.compromised);
  });
});

describe('File 1 sat again, flown', () => {
  it('goes to a pilot that knows it, unseen, and its sheets are the second sitting’s', () => {
    let watch: MedalWatch | undefined;
    const f = theNoise(m1World(), 7, (m) => {
      new Narrator(m).attach();
      watch = new MedalWatch(m, { filesDone: ['m1'], held: emptyCase() }).attach();
    });
    const r = f.p.results!;
    expect(r?.outcome, f.p.log.join('\n')).toBe('complete');
    expect([r.sitting, r.stats.spotted]).toEqual([2, 0]);
    const rec = fileRecord(f.m, { distractions: {}, firstGrab: {}, paperBites: [] } as never, r)!;
    expect(rec.sitting).toBe(2);
    expect(rec.intercept.heading).toBe(SECOND.m1!.intercept.heading);
    expect(rec.debrief).toBe(SECOND.m1!.debrief.standard);
    // (D175) It earns the file's own medal, by the same rule, and none of its own.
    watch!.finish(r);
    expect(watch!.take().map((a) => a.id)).toContain('file.m1');
  });
});

describe('File 3, sat again', () => {
  const lay = (sitting: 1 | 2) => {
    const m = layFile('m3', { seed: 7, sitting }).m as Mission3;
    m.start();
    const step = (seconds: number, until?: () => boolean) => {
      for (let i = 0; i < seconds * 60 && !m.finished && !until?.(); i++) m.step(DT, NO_CONTROLS, false);
    };
    return { m, step };
  };

  it('is the same file with what the Adjutant learned', () => {
    const a = lay(1).m;
    const b = lay(2).m;
    expect([a.sitting, a.watch.boat, a.lessonsSkipped, a.lessons.length > 0]).toEqual([1, 1, false, true]);
    expect([b.sitting, b.watch.boat, b.lessonsSkipped, b.lessons.length]).toEqual([2, SECOND_BOAT, true, 0]);
    expect(a.sardineLid.watched).toBe(false);
    expect(b.photographer.guardedItem).toBe(b.sardineLid);
    // Out of the tower's reach where it lies, or it would do its work with nobody's help.
    expect(b.spotter.inRange(b.sardineLid.pos)).toBe(false);
    expect(b.objectives.filter((o) => o.state === 'active').map((o) => o.id)).toEqual(['osipov', 'boat', 'wing', 'lunch']);
    expect(b.nestPerch.pos).toEqual(a.nestPerch.pos);
  });

  it('has Osipov hear the call and keep his eyes on the pot', () => {
    for (const sitting of [1, 2] as const) {
      const { m, step } = lay(sitting);
      const w = m.wheelhouseTop;
      m.gull.spawn({ e: w.e, n: w.n, h: w.h + 0.35 }, 0);
      step(1);
      expect(m.potWatched()).toBe(true);
      m.press('call');
      let away = 0;
      for (let i = 0; i < 5 * 60; i++) {
        m.step(DT, NO_CONTROLS, false);
        if (!m.potWatched()) away++;
      }
      // Not for a moment, or a gull on the wheelhouse has the lid up and the tin out.
      if (sitting === 2) expect(away).toBe(0);
      else expect(away / 60).toBeGreaterThan(3);
      expect(m.watch.counts).toBe(sitting === 2 ? 0 : 1);
    }
  });

  it('sends him to look at a lid on the station’s roof, and never says go while an eye is on the pot', () => {
    const { m, step } = lay(2);
    const go = SECOND.m3!.toasts!.awayGo;
    const r = M3_SECOND.roof;
    expect(m.secondStage()).toBe('fetch');
    // The lid set down on the roof by other means, the gull waiting on the ledge.
    const wall = m.perches.find((p) => p.id === 'wall')!;
    m.gull.spawn({ e: wall.pos.e, n: wall.pos.n, h: wall.pos.h + 0.35 }, 0);
    m.sardineLid.pos = { e: r.e, n: r.n, h: m.world.footAt(r.e, r.n) + 0.01 };
    m.sardineLid.state = ItemState.Loose;
    step(0.1);
    expect(m.secondStage()).toBe('out');
    step(90, () => m.secondStage() === 'go');
    expect(m.secondStage()).toBe('go');
    let gone = 0;
    for (let i = 0; i < 60 * 60; i++) {
      m.step(DT, NO_CONTROLS, false);
      if (m.prompt() !== go) continue;
      gone++;
      expect(m.potWatched()).toBe(false);
      expect(m.glassAway()).toBe(true);
    }
    // Long enough to fly there and lift a lid.
    expect(gone / 60).toBeGreaterThan(8);
  });

  it('is lost, and ends, when the tin is put back in the pot with the party already at the boat', () => {
    const { m, step } = lay(2);
    m.tin.state = ItemState.Held; // out of the pot as they come
    const home = { ...m.tin.pos };
    // (Straight to boat nine: six boats at 70 s each are not what is tried here.)
    (m.watch as unknown as { moveTo(k: number): void }).moveTo(9);
    step(40, () => m.watch.pieceStarted);
    expect(m.watch.pieceStarted).toBe(true);
    expect(m.outcome).not.toBe('compromised');
    m.tin.state = ItemState.Placed;
    m.tin.pos = home;
    step(12);
    expect([m.outcome, m.finished]).toEqual(['compromised', true]);
  });

  it('goes to a pilot that knows it, unseen, and its sheets are the second sitting’s', () => {
    const f = theLid(7, (m) => void new Narrator(m).attach());
    const r = f.p.results!;
    expect(r?.outcome, f.p.log.join('\n')).toBe('complete');
    expect([r.sitting, r.stats.spotted, f.m.readByTower]).toEqual([2, 0, false]);
    const rec = fileRecord(f.m, { distractions: {}, firstGrab: {}, paperBites: [], said: {} } as never, r)!;
    expect(rec.sitting).toBe(2);
    expect(rec.intercept.heading).toBe(SECOND.m3!.intercept.heading);
    expect(rec.debrief).toBe(SECOND.m3!.debrief.standard);
  }, 120_000);
});

describe('File 5, sat again', () => {
  /** The gull out of the way on the inn's roof, and the file run on. */
  const five = (sitting: 1 | 2, seed = 7) => new Mission5(realTown(M5_WATER), seed, sitting).init();
  const run = (m: Mission5, s: number, until?: () => boolean) => {
    for (let i = 0; i < s * 60 && !m.finished && !until?.(); i++) m.step(DT, NO_CONTROLS, false);
    return until?.() ?? true;
  };
  /** A pasty set down by the dog, as if the gull had been and gone. */
  const lunch = (m: Mission5, it: typeof m.pasty) => {
    it.locked = false;
    it.pos = { ...m.watch.dog.pos, h: m.watch.dog.pos.h + 0.2 };
    it.drop();
  };

  it('is the same file with what the garrison learned, and nobody meets it by accident', () => {
    expect(hasSecondSitting('m5')).toBe(true);
    const a = five(1);
    const b = five(2);
    expect([a.coat, a.lessonsSkipped, b.lessonsSkipped]).toEqual([undefined, false, true]);
    expect(b.lessons).toEqual([]);
    expect(b.coat!.buttons).toBe(2);
    expect(b.objectives.filter((o) => o.state === 'active').map((o) => o.id)[0]).toBe('coat');
    // Its draws are the first sitting's.
    expect(b.pasty.pos).toEqual(a.pasty.pos);
    expect(b.wheel.pos).toEqual(a.wheel.pos);
    // The net is over the circle: Kulik stands nearer to it than he did, and higher than the deck.
    a.start();
    b.start();
    run(a, 1);
    run(b, 1);
    const off = (m: Mission5) => Math.hypot(m.watch.kulik.pos.e - m.circle.pos.e, m.watch.kulik.pos.n - m.circle.pos.n);
    expect(off(b)).toBeLessThan(off(a));
    expect(b.watch.kulik.pos.h).toBeGreaterThan(b.watch.deck + 2);
  });

  it('parts one button a pasty, none for a crust, and gives up the film only when both are gone and the wheel is in', () => {
    const m = five(2);
    m.start();
    run(m, 6);
    const c = m.coat!;
    lunch(m, c.skippers);
    expect(run(m, 40, () => c.buttons === 1)).toBe(true);
    expect(c.reachable()).toBe(false);
    run(m, 15);
    expect(c.buttons).toBe(1);
    lunch(m, m.pasty);
    expect(run(m, 40, () => c.buttons === 0)).toBe(true);
    // Open, and still not to be had: nobody has exchanged anything.
    expect(m.exchanged).toBe(false);
    expect(c.reachable()).toBe(false);
    expect(m.film.isGrabbable()).toBe(false);
    expect(c.stage()).toBe('wheel');
  });

  it('sends the gull to lunch before the wheel, and Mrs Pascoe puts out another when hers is gone', () => {
    const m = five(2);
    m.start();
    run(m, 1);
    expect(m.prompt()).toBe(SECOND.m5!.toasts!['skipperPasty']);
    m.pasty.take();
    m.pasty.consume();
    m.coat!.skippers.take();
    m.coat!.skippers.consume();
    expect(run(m, 40, () => !!m.coat!.next())).toBe(true);
    expect(Math.hypot(m.coat!.next()!.pos.e - -312.8, m.coat!.next()!.pos.n - 40.2)).toBeLessThan(2);
  });

  it('says its own words from start to sheet, and none of the first sitting’s that are no longer so', () => {
    const said: string[] = [];
    const f = twoLunches(7, (m) => {
      new Narrator(m).attach();
      const say = m.say.bind(m);
      m.say = (...a: Parameters<typeof say>) => {
        said.push(JSON.stringify(a));
        return say(...a);
      };
    });
    expect(f.p.results?.outcome, f.p.log.join('\n')).toBe('complete');
    expect(f.p.results!.debrief).toBe(SECOND.m5!.debrief.standard);
    const text = said.join('\n');
    expect(text).toContain('Nobody signed for the last one');
    for (const id of SECOND.m5!.silent) for (const l of STORY.m5.radio.find((b) => b.id === id)!.lines) expect(text).not.toContain(l.text);
  }, 120_000);

  it('has Mother say good morning before she remarks on the staff car', () => {
    const m = five(2);
    new Narrator(m).attach();
    m.start();
    const heard: string[] = [];
    for (let i = 0; i < 110 * 60; i++) {
      m.step(DT, NO_CONTROLS, false);
      for (const e of m.takeEvents()) if (e.type === 'radio') heard.push(e.text);
    }
    expect(heard[0]).toBe(SECOND.m5!.radio[0]!.lines[0]!.text);
    expect(heard.findIndex((t) => /cushion/.test(t))).toBeGreaterThan(1);
  });

  it('has its own sheet: the record of the second holding, won or lost', () => {
    const won = twoLunches(1000);
    expect(JSON.stringify(fileRecord(won.m, new Chronicle(won.m).facts, won.p.results!)!.intercept)).toContain('SECOND HOLDING');
    const { m } = beginAgain5(7);
    m.compromise(1);
    let lost: Results | undefined;
    for (let i = 0; i < 60 * 60 && !lost; i++) {
      m.step(DT, NO_CONTROLS, false);
      for (const e of m.takeEvents()) if (e.type === 'finished') lost = e.results;
    }
    expect(lost!.outcome).toBe('compromised');
    expect(JSON.stringify(fileRecord(m, new Chronicle(m).facts, lost!)!.intercept)).toContain('Post delivered');
  }, 120_000);
});

describe('File 2, sat again (sitting2)', () => {
  it('is the same file with what the garrison learned, and the first sitting has none of it', () => {
    expect(hasSecondSitting('m2')).toBe(true);
    const a = fresh(7).m;
    const b = beginAgain2(7).m;
    expect([a.sitting, b.sitting, a.again, a.document.locked, a.deadline]).toEqual([1, 2, undefined, false, undefined]);
    expect(a.props.some((p) => p.kind === 'signing_table' || p.kind === 'halyard')).toBe(false);
    expect(a.items.some((i) => i.kind === 'binoculars')).toBe(false);
    expect(a.objectives.map((o) => o.id)).toEqual(['scout', 'signal', 'strike', 'document', 'deliver', 'bun']);
    expect(b.objectives.map((o) => o.id)).toEqual(['scout', 'glasses', 'signal', 'strike', 'document', 'deliver']);
    expect([b.document.locked, b.lessonsSkipped, b.again!.holder, b.again!.up]).toEqual([true, true, 'osipov', true]);
    expect(b.deadline?.at).toBe(255);
    // The same dice: the men of the column, the Order and the Wing are where they were in the first.
    expect(b.document.pos).toEqual(a.document.pos);
    expect(b.allies.map((x) => x.pos)).toEqual(a.allies.map((x) => x.pos));
  });

  it('drills the umbrellas, furls them, and passes the one pair of glasses from man to man by the table', () => {
    const { m, p } = beginAgain2(7);
    const plan = m.again!;
    const holders: string[] = [];
    let alone = 0;
    let openAt = -1;
    for (let i = 0; i < 200 * 60; i++) {
      p.step();
      const h = plan.holder ?? 'table';
      if (h !== holders[holders.length - 1]) holders.push(h);
      if (h === 'table') {
        alone += 1 / 60;
        // Signed in, they lie on the table's tray.
        expect(Math.hypot(plan.glasses.pos.e - TABLE.e, plan.glasses.pos.n - TABLE.n)).toBeLessThan(0.3);
      }
      if (openAt < 0 && plan.open === 0) openAt = m.elapsed;
    }
    expect(openAt).toBeGreaterThan(BROLLIES.drill);
    expect(openAt).toBeLessThan(BROLLIES.drill + 3);
    expect(holders).toEqual(['osipov', 'table', 'kulik', 'table', 'osipov', 'table', 'kulik']);
    // Long enough alone to be taken, each time.
    expect(alone / 3).toBeGreaterThan(8);
    expect(plan.calls).toBe(0);
    expect(m.alert.peak).toBe(0);
  }, 120_000);

  it('says "go" for the glasses only with nobody by them or looking at them', () => {
    const { m, p } = beginAgain2(7);
    const plan = m.again!;
    let gone = 0;
    for (let i = 0; i < 200 * 60; i++) {
      p.step();
      if (!plan.unattended()) continue;
      gone++;
      for (const g of [m.kulik, m.osipov]) {
        expect(g.watches(plan.glasses.pos)).toBe(false);
        expect(Math.hypot(g.pos.e - TABLE.e, g.pos.n - TABLE.n)).toBeGreaterThan(2);
      }
    }
    expect(gone / 60).toBeGreaterThan(9);
  }, 120_000);

  it('has a clear way to the table and back for the two men: nobody of the crowd or the garrison stands on it', () => {
    const { m, p } = beginAgain2(7);
    let k = 1;
    const crowd = planOccasion({ standAt: () => true } as never, { next: () => (k = (k * 16807) % 2147483647) / 2147483647 }).people;
    const still = [...crowd.map((c) => ({ e: c.e, n: c.n, id: 'the crowd' })), ...[...m.npcs, ...m.band, ...m.ranks].map((x) => ({ e: x.pos.e, n: x.pos.n, id: x.id }))];
    expect(still.length).toBeGreaterThan(100);
    for (let i = 0; i < 130 * 60; i++) {
      p.step();
      if (i % 10) continue;
      for (const g of [m.kulik, m.osipov]) for (const s of still) if (Math.hypot(g.pos.e - s.e, g.pos.n - s.n) < 0.55) throw new Error(`${g.id} walks through ${s.id} at (${s.e.toFixed(1)}, ${s.n.toFixed(1)})`);
    }
  }, 120_000);

  it('ties the Order with two hitches: no beak opens them under her hand, and the second brings the flag down', () => {
    const { m, p } = beginAgain2(7);
    const plan = m.again!;
    const beside = () => {
      m.gull.spawn(v3(M2.lectern.e + 0.1, M2.lectern.n + 0.1, m.document.pos.h + 0.1), 0, 0);
      m.gull.setMode(Mode.Ground);
    };
    beside();
    m.interact();
    expect([plan.hitches, m.beak]).toEqual([2, undefined]);
    // With her away at the re-forming they slip, one for each press; the Order comes away in the bill.
    m.objectives.find((o) => o.id === 'strike')!.state = 'active';
    (m as unknown as { breakFormation(): void }).breakFormation();
    p.wait(1.5, () => false);
    beside();
    m.interact();
    expect([plan.hitches, m.document.locked, m.beak]).toEqual([1, true, undefined]);
    m.interact();
    expect([plan.hitches, m.beak]).toEqual([0, m.document]);
    p.wait(3, () => false);
    expect(plan.flag).toBeGreaterThan(0.3);
    expect(m.lostTo).toBeUndefined();
  }, 60_000);

  it('has her tie it all up again if she is back first, and wants the parade broken once more', () => {
    const { m, p } = beginAgain2(7);
    m.objectives.find((o) => o.id === 'strike')!.state = 'active';
    (m as unknown as { breakFormation(): void }).breakFormation();
    m.again!.hitches = 1;
    expect(m.objectiveState('document')).toBe('active');
    p.wait(40, () => m.again!.hitches === 2);
    expect([m.again!.hitches, m.document.locked]).toEqual([2, true]);
    expect([m.objectiveState('signal'), m.objectiveState('strike'), m.objectiveState('document')]).toEqual(['active', 'hidden', 'hidden']);
  }, 60_000);

  it('keeps "File 2 says how" in both sittings (D328), and proposes no medal of its own (D329)', () => {
    const { m } = beginAgain2(7);
    expect(m.dropHelp()).toBe(false);
    m.objectives.find((o) => o.id === 'strike')!.state = 'active';
    m.passesMissed = 4;
    expect(m.dropHelp()).toBe(true);
  });

  it('says none of the first sitting’s lines that are no longer so', () => {
    const { p } = beginAgain2(7);
    p.wait(90, () => false);
    const silent = new Set(SECOND.m2!.silent.flatMap((id) => STORY.m2.radio.find((b) => b.id === id)!.lines.map((l) => l.text)));
    expect(p.said[0]!.text).toBe(SECOND.m2!.radio[0]!.lines[0]!.text);
    expect(p.said.filter((s) => silent.has(s.text))).toEqual([]);
  }, 60_000);
});
