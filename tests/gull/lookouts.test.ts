/**
 * (the lead, O-47; owner, 14 Dec 2026: "There should be a lookout on top of the church in the town and one in
 * Kingswear") The garrison's lookouts on St Saviour's tower and on St Thomas's at Kingswear
 * (src/render/period/lookouts.ts, placed by the street's plan, src/render/population.ts, and driven by
 * src/gull/game/townsfolk.ts): two men, the same on both presets and the last of the street's standing people, each on
 * his tower's leads as baked, at the parapet, clear of the staff, the vane and the survey's station, with field glasses;
 * each answers a gull only by pointing or saluting, and File 3, which has its own man on St Saviour's, clears that one.
 */
import { describe, expect, it } from 'vitest';
import { M3_WATER } from '../../src/gull/game/m3';
import { createMission } from '../../src/gull/game/operations';
import { STATIONS } from '../../src/gull/game/survey';
import { ACTS, kindOf, LOOK, NATURES } from '../../src/gull/game/townsfolk';
import { inAreas, missionGround } from '../../src/render/period/crowd';
import { LOOKOUT_GROUP, LOOKOUTS } from '../../src/render/period/lookouts';
import { CHECKPOINT_PEOPLE } from '../../src/gull/game/checkpoints';
import { addTownsfolk, street } from './moverPlans';
import { realTown } from './realtown';
import { drawnFootInput, realTownData } from '../fabric/realData';
import { BATTERY_CREW } from '../../src/gull/game/battery';
import { YARD_HANDS } from '../../src/render/period/yardHands';
import { GOODS_HANDS } from '../../src/render/layout67/goodsPlan'; // (goods) Kingswear's goods yard's men, after them all
import { ADDITION_FOLK } from '../../src/gull/game/additions67';
import { COLLEGE_GUARD } from '../../src/render/period/collegeGuard';
import { marketFolk } from '../../src/gull/game/market';

function lookouts(detail: 'high' | 'low') {
  const w = realTown();
  const s = street(detail);
  s.setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : drawnFootInput(realTownData())(e, n)));
  const plan = s.peoplePlan();
  return { w, plan, men: plan.standing.map((x, i) => ({ ...x, i })).filter((x) => x.group >= LOOKOUT_GROUP && x.group < LOOKOUT_GROUP + LOOKOUTS.length) };
}

describe('the lookouts on the two church towers', () => {
  const { w, plan, men } = lookouts('high');

  it('are two, the same on both presets, and the last of the street’s standing people', () => {
    expect(men.length).toBe(2);
    // (O-43, O-59) Only the garrison's band on the bandstand (src/render/period/band.ts: five) and the permit checks'
    // people (src/gull/game/checkpoints.ts) come after them.
    // (O-54) and after them the missile batteries' crews (src/gull/game/battery.ts).
    const n = plan.standing.length - CHECKPOINT_PEOPLE - BATTERY_CREW.length - marketFolk().length - COLLEGE_GUARD.length - ADDITION_FOLK.length - YARD_HANDS.length - GOODS_HANDS.length; // (enrich: the additions’ people after them all) (market) (ramparts: the College's guard last of all)
    expect(men.map((m) => m.i)).toEqual([n - 7, n - 6]);
    expect(lookouts('low').men).toEqual(men);
    for (const [k, m] of men.entries()) {
      const x = LOOKOUTS[k]!;
      expect([m.e, m.n]).toEqual([x.e, x.n]);
      expect(m.look).toBe(LOOK.shirtsleeves + 2); // the garrison
      expect(m.act).toBe(ACTS.watch);
      expect(m.prop).toBe('glasses');
      expect(m.child).toBe(false);
    }
  });

  it('stand on the leads as baked, at the parapet, and 12 m or more over the ground about the tower', () => {
    for (const [k, m] of men.entries()) {
      const x = LOOKOUTS[k]!;
      const under = w.footAt(m.e, m.n);
      console.log(`${x.where}: (${m.e}, ${m.n}) feet ${m.h.toFixed(2)}, the bake ${under.toFixed(2)}`);
      expect(Math.abs(m.h - under), x.where).toBeLessThanOrEqual(0.1);
      // Level leads under his whole body (0.3 m round him), and a parapet within a metre before him.
      for (let a = 0; a < 8; a++) expect(Math.abs(w.footAt(m.e + Math.sin((a * Math.PI) / 4) * 0.3, m.n + Math.cos((a * Math.PI) / 4) * 0.3) - under), x.where).toBeLessThan(0.05);
      let wall = Infinity;
      for (let d = 0.3; d <= 1.2; d += 0.1) {
        if (w.footAt(m.e + Math.sin(m.facing) * d, m.n + Math.cos(m.facing) * d) > under + 0.5) {
          wall = d;
          break;
        }
      }
      expect(wall, `${x.where}: the parapet before him`).toBeLessThanOrEqual(1);
      // He looks out over it: 6 m on, the town is far below.
      expect(under - w.footAt(m.e + Math.sin(m.facing) * 6, m.n + Math.cos(m.facing) * 6), x.where).toBeGreaterThan(5);
      // Clear of every post (the garrison's staff, the vane, the pinnacles) and of the survey's stations.
      for (const q of w.postsNear(m.e, m.n, 3)) expect(Math.hypot(q.e - m.e, q.n - m.n) - q.r, `${x.where}: post at (${q.e.toFixed(1)}, ${q.n.toFixed(1)})`).toBeGreaterThan(0.6);
      for (const s of STATIONS) expect(Math.hypot(s.e - m.e, s.n - m.n), `${x.where}: the station ${s.id}`).toBeGreaterThan(1.5);
    }
  });

  it('only ever point at a gull or salute it', () => {
    expect(kindOf({ look: LOOK.garrison, child: false, act: ACTS.watch, prop: 'glasses' })).toBe('lookout');
    expect(NATURES.lookout!.map(([a]) => a).sort()).toEqual(['point', 'salute']);
    // A gull put down beside each of them, six times over: never shoved, never fed, and he keeps his place.
    for (const [k, x] of LOOKOUTS.entries()) {
      const world = realTown();
      const folk = addTownsfolk(world);
      const f = folk.folk.find((p) => p.group === LOOKOUT_GROUP + k)!;
      expect(f.kind).toBe('lookout');
      const seen = new Set<string>();
      const side = x.facing + Math.PI / 2;
      const beside = { e: x.e + Math.sin(side) * 1.1, n: x.n + Math.cos(side) * 1.1, h: x.h };
      const away = { e: x.e + 60, n: x.n, h: x.h + 30 };
      let t = 0;
      const run = (pos: { e: number; n: number; h: number }, onFoot: boolean, seconds: number) => {
        for (let i = 0; i < 60 * seconds; i++) {
          t += 1 / 60;
          folk.step(1 / 60, { t, waterLevel: world.waterLevel, gull: { pos, onFoot, afloat: false }, emit: (ev) => seen.add(ev.type === 'answer' ? `answer:${ev.answer}` : ev.type) });
        }
      };
      for (let round = 0; round < 6; round++) {
        run(beside, true, 7);
        // Away, so that he forgets it and may meet it afresh.
        run(away, false, 7);
        expect(Math.hypot(f.mover.pose.e - x.e, f.mover.pose.n - x.n), x.where).toBeLessThan(0.05);
      }
      console.log(`${x.where}: ${[...seen].join(', ')}`);
      expect([...seen].filter((s) => s.startsWith('answer:')).length, x.where).toBeGreaterThan(0);
      for (const s of seen) expect(['answer:point', 'answer:salute'], x.where).toContain(s);
    }
  });

  it('File 3 has its own man on St Saviour’s, and its ground clears the lookout there', () => {
    const m = createMission('m3', realTown(M3_WATER), 1);
    const ground = missionGround('m3', m);
    expect(inAreas(ground, LOOKOUTS[0]!.e, LOOKOUTS[0]!.n, 1)).toBe(true);
    expect(inAreas(ground, LOOKOUTS[1]!.e, LOOKOUTS[1]!.n, 1)).toBe(false);
  });
});
