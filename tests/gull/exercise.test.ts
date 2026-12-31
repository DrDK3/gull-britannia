/**
 * The exercise after File 2, "Qualification, Low Flying (Vessels)" (src/gull/game/exercise.ts), on the real, baked
 * town: its day; what it lays; the three ways its form knows, each flown with the player's inputs (exercisepilot.ts) on
 * eight seeds, each with its own grade and its own gunnery log; the same log for the same flight; and that nothing a
 * gull does loses it.
 */
import { describe, expect, it } from 'vitest';
import { HALF_LENGTH, inCruiser } from '../../src/gull/game/cruiser';
import { AWAY_M, Exercise, IDLE_S, Q1_CONDITIONS, Q1_WATER, RAFT } from '../../src/gull/game/exercise';
import { Mode, RADIUS } from '../../src/gull/game/gull';
import { GUNS } from '../../src/gull/game/gunlane';
import { conditionsFor, createMission, OPERATION_IDS } from '../../src/gull/game/operations';
import { FILE_IDS, line } from '../../src/gull/game/story';
import { EXERCISE, gunneryLog } from '../../src/gull/game/story/exercise';
import { v3 } from '../../src/gull/game/world';
import { manualTide } from '../../src/sim/env/tide';
import { backToTheChair, fresh, overHerBows, roundTheOutside, theForm, theFormWithChalk, up, type Run } from './exercisepilot';
import { realTown } from './realtown';

const SEEDS = [1967, 1, 2, 3, 4, 5, 6, 7];
const page = (r: Run): string => {
  const g = gunneryLog(r.m.log);
  return [g.heading, ...g.body, g.footnote].join('\n');
};
function must(r: Run, ok: boolean, what: string): void {
  expect(ok, `${what}\n${r.p.log.join('\n')}`).toBe(true);
}

describe('The exercise: what it is', () => {
  it('is an operation of its own and no file: Thursday 8 June 1967, 09.40, the morning after File 2, two hours into the ebb', () => {
    expect(OPERATION_IDS).toContain('q1');
    expect(FILE_IDS as string[]).not.toContain('q1');
    expect(conditionsFor('q1')).toBe(Q1_CONDITIONS);
    const t0 = Date.parse(Q1_CONDITIONS.startTime);
    expect(t0).toBeGreaterThan(Date.parse(conditionsFor('m2').startTime));
    expect(t0).toBeLessThan(Date.parse(conditionsFor('m3').startTime));
    const tide = manualTide(Date.parse(Q1_CONDITIONS.hwTime), Q1_CONDITIONS.hwHeightM, Q1_CONDITIONS.lwHeightM);
    const odn = (t: number) => tide.at(t).height - 2.62;
    expect(Math.abs(odn(t0) - Q1_WATER)).toBeLessThan(0.05);
    expect(odn(t0 + 5 * 60e3)).toBeLessThan(odn(t0));
    // High water follows from File 2's: about half a day after it.
    const h = (Date.parse(Q1_CONDITIONS.hwTime) - Date.parse(conditionsFor('m2').hwTime)) / 3600e3;
    expect(h).toBeGreaterThan(11.8);
    expect(h).toBeLessThan(12.9);
    expect(createMission('q1', realTown(Q1_WATER))).toBeInstanceOf(Exercise);
  });

  it('lays the lane, the officer on his wing and the chair astern, in clear water, and nobody else', () => {
    const { m } = fresh();
    expect(m.npcs.map((n) => n.id).sort()).toEqual(['melkov', 'painter0', 'painter1']);
    expect(m.guards).toEqual([]);
    expect(m.allies).toEqual([]);
    expect(m.items).toEqual([]);
    expect(m.targets).toEqual([]);
    expect(m.deadline).toBeUndefined();
    expect(m.props.map((p) => p.kind).filter((k, i, a) => a.indexOf(k) === i).sort()).toEqual(['boat_boom', 'crabber', 'exam_raft', 'lighter', 'lobster_pot', 'paint_stage', 'ship_ladder', 'whaler']);
    // The raft is afloat, clear of her stern, and nothing of the scenery is within 6 m of it but herself.
    const c = m.chair();
    for (const [de, dn] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]] as const) expect(m.world.cellTop(c.e + de, c.n + dn)).toBeLessThan(m.world.waterLevel + 1);
    expect(RAFT.z - RAFT.halfZ).toBeGreaterThan(HALF_LENGTH + 1);
    // And it is seen from the end of the lane: nothing of her is between.
    expect(m.world.lineOfSight(m.at(-15, 47, 3), m.at(RAFT.x + RAFT.flag.x, RAFT.z, RAFT.flag.h))).toBe(true);
  });

  it('says the rule before the gull is in it, and names one thing to do from the first step', () => {
    const r = fresh();
    expect(r.m.prompt()).toBe(EXERCISE.prompts.off);
    r.p.hold(14);
    expect(r.p.said.slice(0, 2)).toEqual([line('q1.start'), line('q1.start', 1)]);
    must(r, up(r), 'off');
    expect(r.m.prompt()).toBe(EXERCISE.prompts.bows);
    // The bill has one order at a time.
    expect(r.m.objectives.filter((o) => o.state === 'active').map((o) => o.id)).toEqual(['bows']);
  });
});

describe('The exercise, flown', () => {
  const pages = new Map<string, string>();

  it.each(SEEDS)('seed %i: by the form. Nothing bears, nothing is touched: qualified, and the log has no chalk in it', (seed) => {
    const r = fresh(seed);
    must(r, theForm(r), 'the form');
    const x = r.p.results!.exercise!;
    expect(x.grade, r.p.log.join('\n')).toBe('clean');
    expect([x.booms, x.chalked, x.rounds]).toEqual([2, 0, 0]);
    expect([...r.p.inLane]).toEqual(['under']);
    expect(r.p.laneKnocks).toBe(0);
    expect(x.time).toBeGreaterThan(30);
    expect(x.time).toBeLessThan(60);
    expect(r.p.results!.outcome).toBe('complete');
    expect(page(r)).toContain('CHALK: expended, nil.');
    expect(page(r)).not.toContain('Engaged with chalk');
    if (seed === 1967) pages.set('clean', page(r));
  });

  it.each(SEEDS)('seed %i: down the lane, up into her guns and back: qualified, with chalk, and every round is in the log', (seed) => {
    const r = fresh(seed);
    must(r, theFormWithChalk(r), 'with chalk');
    const x = r.p.results!.exercise!;
    expect(x.grade, r.p.log.join('\n')).toBe('chalk');
    expect(x.booms).toBe(2);
    expect(x.chalked).toBeGreaterThan(0);
    expect(page(r)).toContain(`CHALK: expended, ${x.rounds} rounds. On the gull, ${x.chalked}.`);
    expect(page(r)).toContain('Gull passed under the forward boat boom');
    expect(page(r)).toContain('Gull chalked.');
    // Told why, once, and what to do instead.
    expect(r.p.said.some((t) => t === line('q1.chalkHigh') || t === line('q1.chalkWide'))).toBe(true);
    if (seed === 1967) pages.set('chalk', page(r));
  });

  it.each(SEEDS)('seed %i: round the outside of the lighters: qualified, by a route not on the form', (seed) => {
    const r = fresh(seed);
    must(r, roundTheOutside(r), 'the outside');
    const x = r.p.results!.exercise!;
    expect(x.grade, r.p.log.join('\n')).toBe('route');
    expect(x.booms).toBe(0);
    expect(page(r)).toContain('outside the store lighters');
    expect(page(r)).not.toContain('boat boom');
    expect(r.p.said).toContain(line('q1.offForm'));
    // The lane's order is off the bill, not failed: nothing in the exercise fails.
    expect(r.m.objectives.map((o) => o.state)).not.toContain('failed');
    if (seed === 1967) pages.set('route', page(r));
  });

  it('writes three different pages for the three, and the same page to the letter for the same flight', () => {
    expect(pages.size).toBe(3);
    const body = (k: string) => pages.get(k)!.split('\n').slice(1).map((l) => l.replace(/^[\d.]+ /, ''));
    for (const [a, b] of [['clean', 'chalk'], ['clean', 'route'], ['chalk', 'route']] as const) {
      const [x, y] = [body(a), body(b)];
      const only = [...x.filter((l) => !y.includes(l)), ...y.filter((l) => !x.includes(l))];
      expect(only.length, `${a} against ${b}`).toBeGreaterThanOrEqual(6);
    }
    for (const [k, fly] of [['clean', theForm], ['chalk', theFormWithChalk], ['route', roundTheOutside]] as const) {
      const r = fresh(1967);
      must(r, fly(r), k);
      expect(page(r)).toBe(pages.get(k));
    }
    // A page is short enough to read: the watch taken over, what happened, the chair, the count.
    for (const p of pages.values()) expect(p.split('\n').length).toBeLessThanOrEqual(14);
  });

  it('is File 7’s rule: high in the lane is seen, below the deck is not; and the alert ladder has no part in it', () => {
    const { m } = fresh();
    expect(m.sightOf(m.at(-15, -40, 3))).toBe('under');
    expect(m.sightOf(m.at(-15, -40, 12))).toBe('seen');
    expect(m.sightOf(m.at(0, -HALF_LENGTH - 60, 4))).toBe('ahead');
    expect(m.layNow()).toBe(GUNS.lay);
    expect(m.alert.heat).toBe(0);
  });
});

describe('The exercise cannot be lost', () => {
  const states = (m: Exercise) => m.objectives.map((o) => o.state);

  it('five minutes on the wheelhouse: one remark, a line or two in the log, and it is all still there to fly', () => {
    const r = fresh(11);
    r.p.hold(300);
    expect(r.m.finished).toBe(false);
    expect(r.m.running).toBe(true);
    expect(states(r.m)).not.toContain('failed');
    expect(IDLE_S).toBeLessThan(60);
    expect(r.p.said.filter((t) => t === line('q1.idle'))).toHaveLength(1);
    expect(r.p.said.length).toBeLessThanOrEqual(4);
    must(r, theForm(r), 'the form, after all');
    expect(r.p.results!.exercise!.grade).toBe('clean');
    // Time is taken from the wheelhouse, not from the briefing.
    expect(r.p.results!.exercise!.time).toBeLessThan(60);
    expect(page(r)).toContain('Neither has moved.');
  });

  it('to Dartmouth and back: Mother says where the examination is, the ship writes it down, and it is flown', () => {
    const r = fresh(12);
    const { m, p } = r;
    must(r, up(r), 'off');
    const wl = m.world.waterLevel;
    must(r, p.flyTo({ e: 500, n: -450, h: wl + 45 }, 40, 90), 'the castles');
    must(r, p.flyTo({ e: -60, n: 250, h: wl + 45 }, 40, 150), 'Dartmouth');
    expect(p.said).toContain(line('q1.away'));
    expect(p.said.filter((t) => t === line('q1.away')).length).toBeLessThanOrEqual(4);
    expect(AWAY_M).toBeGreaterThan(300);
    must(r, p.flyTo({ e: 500, n: -450, h: wl + 45 }, 40, 150), 'the castles again');
    must(r, theForm(r) || backToTheChair(r), 'the chair');
    expect(states(m)).not.toContain('failed');
    expect(p.results!.outcome).toBe('complete');
  });

  it('chalked ten times: it still ends on the chair, with a form', () => {
    const r = fresh(13);
    const { m, p } = r;
    must(r, overHerBows(r), 'her bows');
    for (let k = 0; k < 90 && m.tally.chalked < 10; k++) {
      if (!up(r)) break;
      p.flyTo(m.at(-45, k % 2 ? -30 : 30, 18), 8, 8);
      p.hold(2, {}, () => m.gull.mode !== Mode.Tumble);
    }
    expect(m.tally.chalked).toBeGreaterThanOrEqual(10);
    expect(m.alert.heat).toBe(0);
    must(r, backToTheChair(r), 'the chair');
    expect(p.results!.outcome).toBe('complete');
    expect(p.results!.exercise!.chalked).toBeGreaterThanOrEqual(10);
    expect(page(r)).toContain(`On the gull, ${m.tally.chalked}.`);
  });

  it('from astern, straight to the chair: that is a pass too; and standing anywhere on the raft is the chair', () => {
    for (const [dx, dz] of [[0, 0], [1, 1.2], [-1, -1.2]] as const) {
      const r = fresh(14);
      const { m, p } = r;
      p.step();
      const at = m.at(RAFT.x + dx, RAFT.z + dz, dx === 0 ? RAFT.seat : RAFT.top);
      m.gull.spawn(v3(at.e, at.n, at.h + RADIUS + 0.03), 0);
      must(r, p.hold(8, {}, () => m.finished), 'the sheet');
      expect(p.results!.exercise!.grade).toBe('route');
      const q = inCruiser(m.gull.pos.e, m.gull.pos.n);
      expect(Math.abs(q.z - RAFT.z)).toBeLessThan(RAFT.halfZ + 0.4);
    }
  });
});
