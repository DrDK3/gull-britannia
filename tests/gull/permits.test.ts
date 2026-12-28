/**
 * (the lead, O-59; owner, 15 Dec 2026: "Please have Travel permits being checked at military checkpoints") The
 * garrison's permit checks (src/gull/game/checkpoints.ts, stood by the street's plan, src/render/population.ts, and
 * driven by src/gull/game/townsfolk.ts): at five barriers a sentry with a clipboard, a townsperson holding out a
 * permit and a short queue; the same people on both presets and the last of the street's standing people; each where
 * the street may stand anybody, on the ground as drawn, with room from everyone else; the sentry only points or
 * salutes and the bearer keeps their place; a file whose ground reaches a party clears all of it; and Mother's line.
 */
import { describe, expect, it } from 'vitest';
import { CHECKPOINT_GROUP, CHECKPOINT_PEOPLE, CHECKPOINTS, checkpointSpots, QUEUE_SPACING } from '../../src/gull/game/checkpoints';
import { createMission } from '../../src/gull/game/operations';
import { hasBeat, line } from '../../src/gull/game/story';
import { ACTS, kindOf, LOOK, NATURES } from '../../src/gull/game/townsfolk';
import { planDressing } from '../../src/render/dressing/plan';
import { inAreas, missionGround } from '../../src/render/period/crowd';
import { addTownsfolk, street } from './moverPlans';
import { realTown } from './realtown';
import { dressingInput, drawnFootInput, realTownData } from '../fabric/realData';
import { BATTERY_CREW } from '../../src/gull/game/battery';
import { YARD_HANDS } from '../../src/render/period/yardHands';
import { GOODS_HANDS } from '../../src/render/layout67/goodsPlan'; // (goods) Kingswear's goods yard's men, after them all
import { ADDITION_FOLK } from '../../src/gull/game/additions67';
import { COLLEGE_GUARD } from '../../src/render/period/collegeGuard';
import { marketFolk } from '../../src/gull/game/market';

function parties(detail: 'high' | 'low') {
  const w = realTown();
  const s = street(detail);
  s.setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : drawnFootInput(realTownData())(e, n)));
  const plan = s.peoplePlan();
  const all = plan.standing.map((x, i) => ({ ...x, i }));
  return { w, s, plan, all, people: all.filter((x) => x.group >= CHECKPOINT_GROUP && x.group < CHECKPOINT_GROUP + CHECKPOINTS.length) };
}

const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe('the permit checks at the garrison’s barriers', () => {
  const { w, s, plan, all, people } = parties('high');

  it('are five parties, everybody stood where the plan has them, the same on both presets and last of all', () => {
    expect(CHECKPOINTS.length).toBe(5);
    expect(s.permitsLeftOut).toEqual([]);
    expect(people.length).toBe(CHECKPOINT_PEOPLE);
    expect(CHECKPOINT_PEOPLE).toBe(22);
    expect(people.filter((p) => p.prop === 'clipboard').length).toBe(5);
    expect(people.filter((p) => p.prop === 'permit').length).toBe(5);
    // (O-54) Only the missile batteries' crews come after them (src/gull/game/battery.ts).
    const n = plan.standing.length - BATTERY_CREW.length - marketFolk().length - COLLEGE_GUARD.length - ADDITION_FOLK.length - YARD_HANDS.length - GOODS_HANDS.length; // (enrich: the additions’ people after them all) (market) (ramparts: the College's guard last of all) the market day's people after them
    expect(people.map((p) => p.i)).toEqual(Array.from({ length: CHECKPOINT_PEOPLE }, (_, k) => n - CHECKPOINT_PEOPLE + k));
    const low = parties('low');
    expect(low.s.permitsLeftOut).toEqual([]);
    expect(low.people).toEqual(people);
  });

  it('each has a sentry with a clipboard, somebody holding out a permit to him, and a queue behind', () => {
    let k = 0;
    for (const [ci, c] of CHECKPOINTS.entries()) {
      const spots = checkpointSpots(c);
      const got = people.slice(k, k + spots.length);
      k += spots.length;
      for (const [j, x] of spots.entries()) {
        const p = got[j]!;
        expect(p.group, c.id).toBe(CHECKPOINT_GROUP + ci);
        expect([p.e, p.n], c.id).toEqual([x.e, x.n]);
        expect(p.child, c.id).toBe(false);
      }
      const [sentry, bearer, ...waiting] = got;
      expect(sentry!.look, c.id).toBe(LOOK.garrison);
      expect([sentry!.act, sentry!.prop], c.id).toEqual([ACTS.hold, 'clipboard']);
      expect([bearer!.act, bearer!.prop], c.id).toEqual([ACTS.hold, 'permit']);
      expect(bearer!.look, c.id).not.toBe(LOOK.garrison);
      // The two face each other, an arm and a paper apart.
      const d = Math.hypot(bearer!.e - sentry!.e, bearer!.n - sentry!.n);
      expect(d, c.id).toBeCloseTo(QUEUE_SPACING.bearer, 5);
      expect(turn(sentry!.facing, Math.atan2(bearer!.e - sentry!.e, bearer!.n - sentry!.n)), c.id).toBeLessThan(0.01);
      expect(turn(bearer!.facing, Math.atan2(sentry!.e - bearer!.e, sentry!.n - bearer!.n)), c.id).toBeLessThan(0.01);
      // Two or three wait, none of the garrison, each looking up the queue (within 20 degrees), nobody holding a permit yet.
      expect(waiting.length, c.id).toBeGreaterThanOrEqual(2);
      for (const q of waiting) {
        expect(q.look, c.id).not.toBe(LOOK.garrison);
        expect(q.prop, c.id).toBeUndefined();
        expect(turn(q.facing, Math.atan2(sentry!.e - q.e, sentry!.n - q.n)), c.id).toBeLessThan((20 * Math.PI) / 180);
      }
      console.log(`${c.where}: sentry (${sentry!.e.toFixed(1)}, ${sentry!.n.toFixed(1)}) at ${sentry!.h.toFixed(2)} m, ${waiting.length} waiting`);
    }
  });

  it('stand on the ground as drawn, level with each other, with room from everybody and everything', () => {
    for (const p of people) {
      const c = CHECKPOINTS[p.group - CHECKPOINT_GROUP]!;
      // Feet on what is drawn (the test's town gives the street the same foot as the game: tests/gull/peopleTown.test.ts).
      const drawn = w.cellSizeAt(p.e, p.n) <= 0.5 ? w.footAt(p.e, p.n) : drawnFootInput(realTownData())(p.e, p.n);
      if (drawn !== undefined) expect(Math.abs(p.h - drawn), `${c.id}: feet at (${p.e.toFixed(1)}, ${p.n.toFixed(1)})`).toBeLessThanOrEqual(0.15);
      // Dry at the highest water any file plays at (File 4's, 2.26 m) and a hand over, and not on a roof.
      expect(p.h, c.id).toBeGreaterThan(c.id === 'lower-ferry' ? 2.499 : 2.3);
      expect(p.h - realTownData().groundAt(p.e, p.n), c.id).toBeLessThan(1);
      // Nobody else within 0.7 m (their own queue is a metre apart), and no post or solid of the scenery in them.
      for (const q of all) {
        if (q.i === p.i) continue;
        expect(Math.hypot(q.e - p.e, q.n - p.n), `${c.id}: (${p.e.toFixed(1)}, ${p.n.toFixed(1)}) and (${q.e.toFixed(1)}, ${q.n.toFixed(1)})`).toBeGreaterThan(0.7);
      }
      for (const q of w.postsNear(p.e, p.n, 3)) expect(Math.hypot(q.e - p.e, q.n - p.n) - q.r, `${c.id}: post at (${q.e.toFixed(1)}, ${q.n.toFixed(1)})`).toBeGreaterThan(0.3);
    }
    // A party stands on one level: no step of more than 0.35 m between one and the next.
    let k = 0;
    for (const c of CHECKPOINTS) {
      const got = people.slice(k, k + 2 + c.waiting.length);
      k += got.length;
      for (let i = 1; i < got.length; i++) expect(Math.abs(got[i]!.h - got[i - 1]!.h), c.id).toBeLessThan(0.35);
    }
  });

  it('are each beside a barrier or a guarded post the dressing draws', () => {
    const pieces = planDressing(dressingInput(realTownData())).pieces.filter((p) => p.kind === 'barrier' || p.kind === 'sentry' || p.kind === 'sandbags');
    for (const c of CHECKPOINTS) {
      const near = Math.min(...pieces.map((p) => Math.hypot(p.e - c.e, p.n - c.n)));
      // (edge) The Lower Ferry's stands up the street from its barrier, above the tide.
      expect(near, c.id).toBeLessThan(c.id === 'lower-ferry' ? 12 : 8);
      expect(near, c.id).toBeGreaterThan(1);
    }
  });

  it('the sentry only points or salutes, and whoever holds the permit keeps their place', () => {
    expect(kindOf({ look: LOOK.garrison, child: false, act: ACTS.hold, prop: 'clipboard' })).toBe('checker');
    expect(kindOf({ look: LOOK.man, child: false, act: ACTS.hold, prop: 'permit' })).toBe('bearer');
    expect(NATURES.checker!.map(([a]) => a).sort()).toEqual(['point', 'salute']);
    expect(NATURES.bearer!.map(([a]) => a).sort()).toEqual(['guard', 'shoo']);
    const world = realTown();
    const folk = addTownsfolk(world);
    let answered = 0;
    for (const [k, c] of CHECKPOINTS.entries()) {
      const party = folk.folk.filter((f) => f.group === CHECKPOINT_GROUP + k);
      const sentry = party.find((f) => f.kind === 'checker')!;
      const bearer = party.find((f) => f.kind === 'bearer')!;
      expect(party.length, c.id).toBe(2 + c.waiting.length);
      expect(sentry && bearer, c.id).toBeTruthy();
      const seen = new Set<string>();
      // A gull put down behind the sentry, where he is nearest to it of anyone, five times over.
      const behind = (c.bearing * Math.PI) / 180 + Math.PI;
      const beside = { e: c.e + Math.sin(behind) * 1.0, n: c.n + Math.cos(behind) * 1.0, h: sentry.mover.pose.h };
      const away = { e: c.e + 60, n: c.n, h: sentry.mover.pose.h + 30 };
      let t = 0;
      let strayed = 0;
      const run = (pos: { e: number; n: number; h: number }, onFoot: boolean, seconds: number) => {
        for (let i = 0; i < 60 * seconds; i++) {
          t += 1 / 60;
          folk.step(1 / 60, { t, waterLevel: world.waterLevel, gull: { pos, onFoot, afloat: false }, emit: (ev) => ev.type === 'answer' && (ev.mover === sentry.mover.id || ev.mover === bearer.mover.id) && seen.add(`${ev.kind}:${ev.answer}`) });
          strayed = Math.max(strayed, Math.hypot(sentry.mover.pose.e - c.e, sentry.mover.pose.n - c.n));
        }
      };
      for (let round = 0; round < 5; round++) {
        run(beside, true, 6);
        run(away, false, 6);
      }
      // The sentry never left his post.
      expect(strayed, c.id).toBeLessThan(0.05);
      console.log(`${c.where}: ${[...seen].join(', ')}`);
      if ([...seen].some((x) => x.startsWith('checker:'))) answered++;
      for (const x of seen) expect(['checker:point', 'checker:salute', 'bearer:guard', 'bearer:shoo'], c.id).toContain(x);
      // The bearer is where they were.
      const home = checkpointSpots(c)[1]!;
      expect(Math.hypot(bearer.mover.pose.e - home.e, bearer.mover.pose.n - home.n), c.id).toBeLessThan(0.05);
    }
    // One person answers a gull at a time, and at a busy barrier it may be somebody else's turn every time: but most
    // sentries look up from the clipboard.
    expect(answered).toBeGreaterThanOrEqual(3);
  }, 240_000);

  it('a file whose ground reaches a party clears the whole of it, and free flight has all five', () => {
    expect(missionGround('free')).toEqual([]);
    const world = realTown();
    const folk = addTownsfolk(world);
    const seenIn: Record<string, string[]> = {};
    for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'] as const) {
      const m = createMission(id, realTown(), 1);
      const ground = missionGround(id, m);
      folk.reset(ground, undefined, world.waterLevel);
      seenIn[id] = [];
      for (const [k, c] of CHECKPOINTS.entries()) {
        const party = folk.folk.filter((f) => f.group === CHECKPOINT_GROUP + k);
        const here = party.filter((f) => f.mover.active).length;
        // All or none.
        expect([0, party.length], `${id} ${c.id}`).toContain(here);
        const reached = checkpointSpots(c).some((x) => inAreas(ground, x.e, x.n, 1));
        expect(here === 0, `${id} ${c.id}`).toBe(reached);
        if (here) seenIn[id]!.push(c.id);
      }
      console.log(`${id}: ${seenIn[id]!.join(', ') || 'none'}`);
      // Every file has a check somewhere in the town.
      expect(seenIn[id]!.length, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('Mother has one line for it, of a length to be read on the wing', () => {
    expect(hasBeat('common.people_permit')).toBe(true);
    const text = line('common.people_permit');
    expect(text.length).toBeLessThanOrEqual(140);
    expect(text).not.toMatch(/!/);
    expect(text).toMatch(/permits/);
  });
});
