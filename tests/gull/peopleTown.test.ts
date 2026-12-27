/**
 * Round "people" on the real town: the street's people as the game drives them (src/gull/game/townsfolk.ts, built as
 * src/gull/app/game.ts addMovers builds them). They are solid, so both presets have the same people; and their feet
 * stay on what is drawn under them (World.footAt) while they walk, run off, chase and go home, as tests/gull/feet.test.ts
 * holds the plan's own feet.
 */
import { describe, expect, it } from 'vitest';
import { BUSY } from '../../src/render/period/crowd';
import type { MoverContext, MoverEvent } from '../../src/gull/game/movers';
import { YARD_HANDS } from '../../src/render/period/yardHands';
import { ADDITION_FOLK, additionFolkAt } from '../../src/gull/game/additions67';
import { addTownsfolk, street } from './moverPlans';
import { realTown } from './realtown';
import { fixedDeckAt } from '../../src/render/dart';
import { drawnFootInput, feetInput, realTownData } from '../fabric/realData';

describe('the town’s people, driven, on the real town', () => {
  const w = realTown();
  const folk = addTownsfolk(w);

  it('are the same people on both presets (they are solid)', () => {
    const hi = street('high').peoplePlan();
    // As the game does on either preset once the collision is loaded (addTownsfolk did it for the high one).
    street('low').setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : drawnFootInput(realTownData())(e, n)));
    const lo = street('low').peoplePlan();
    expect(lo.standing.length).toBe(hi.standing.length);
    expect(lo.walkers.length).toBe(hi.walkers.length);
    expect(lo.standing).toEqual(hi.standing);
    expect(lo.walkers).toEqual(hi.walkers);
    console.log(`people: ${hi.standing.length} standing, ${hi.walkers.length} walking`);
  });

  it('keep their feet on the drawn town while the gull goes among them, on its feet and on the wing', () => {
    const events: MoverEvent[] = [];
    let worst = 0;
    let where = '';
    let checked = 0;
    for (const b of BUSY) {
      for (const onFoot of [false, true]) {
        const h = (w.footAt(b.e, b.n) ?? 0) + (onFoot ? 0.3 : 6);
        const ctx: MoverContext = { t: 0, waterLevel: w.waterLevel, gull: { pos: { e: b.e, n: b.n, h }, onFoot, afloat: false, vel: { e: 0, n: 0, h: 0 } }, emit: (e) => void events.push(e) };
        for (let i = 0; i < 20 * 60; i++) {
          // The gull wanders a few metres about the place, so that people meet it and go back to what they were doing.
          const a = i / 240;
          ctx.gull!.pos = { e: b.e + Math.sin(a) * 6, n: b.n + Math.cos(a * 0.7) * 6, h };
          folk.step(1 / 60, ctx);
          if (i % 30 !== 29) continue;
          for (const f of folk.near) {
            if (f.home?.floating || !f.mover.active) continue;
            const p = f.mover.pose;
            if (w.cellSizeAt(p.e, p.n) > 0.5) continue;
            const foot = w.footAt(p.e, p.n);
            if (foot === undefined) continue;
            checked++;
            // In the air over what is drawn (as feet.test.ts measures it: under an arcade, footAt is the floor above).
            const off = p.h - foot;
            if (off > worst) {
              worst = off;
              where = `${f.kind} ${f.walk ? 'walking' : 'standing'} ${f.answer ?? 'calm'} at (${p.e.toFixed(1)}, ${p.n.toFixed(1)}) by ${b.name}`;
            }
          }
        }
      }
    }
    const answers = events.filter((e) => e.type === 'answer').length;
    console.log(`feet: ${checked} looks at people near the gull, worst ${worst.toFixed(2)} m up (${where}); ${answers} answers; given ${JSON.stringify(folk.given)}`);
    expect(checked).toBeGreaterThan(500);
    expect(Object.keys(folk.given).length).toBeGreaterThanOrEqual(5);
    expect(worst).toBeLessThan(0.3);
  });

  // (look3, review 4 U-14: "walkers in mid-air") Everyone the game moves, near the gull or far from it, at the
  // reviewer's four moments, against what is drawn: in the half-metre grids the bake's own top (World.footAt), beyond
  // them the ground and roads as drawn (src/render/dart.ts drawnFootAt); and nobody in the ground itself. The far
  // walkers once read their feet a metre apart and hung up to a metre over Kingswear's steps; the standers by Royal
  // Avenue Gardens stood on a pavement the picture has not, two-thirds of a metre into the grass.
  for (const detail of ['high', 'low'] as const) {
    it(`${detail}: nobody in the air or in the ground over three minutes`, () => {
      const t = realTownData();
      const beyond = drawnFootInput(t);
      const ground = feetInput(t).feetAt;
      const deckAt = fixedDeckAt(t.features);
      // (noss2) and the hands on the jetty at Noss, whose deck is the yard's own (src/render/period/yardHands.ts).
      const decked = [...ADDITION_FOLK.filter((m) => m.y !== undefined).map((m) => additionFolkAt(m, t.groundAt)), ...YARD_HANDS.flatMap((m) => (m.y === undefined ? [] : [{ e: m.e, n: m.n, y: m.y }]))];
      const town = addTownsfolk(w, detail);
      const ctx: MoverContext = { t: 0, waterLevel: w.waterLevel, gull: { pos: { e: -330, n: 300, h: 40 }, onFoot: false, afloat: false, vel: { e: 0, n: 0, h: 0 } }, emit: () => {} };
      const up: string[] = [];
      const down: string[] = [];
      let seen = 0;
      const marks = new Set([0, 60 * 60, 120 * 60, 181 * 60]);
      for (let i = 0; i <= 181 * 60; i++) {
        if (i) town.step(1 / 60, ctx);
        if (!marks.has(i)) continue;
        for (const f of town.folk) {
          if (f.home?.floating || !f.mover.active || f.away) continue;
          const p = f.mover.pose;
          if (deckAt(p.e, p.n) !== undefined) continue;
          // (enrich, O-98) On an addition's deck or roof (a houseboat, a carrier): tests/gull/additions.test.ts holds their feet.
          if (decked.some((x) => Math.hypot(x.e - p.e, x.n - p.n) < 0.05)) continue;
          const fine = w.cellSizeAt(p.e, p.n) <= 0.5;
          const under = fine ? w.footAt(p.e, p.n) : beyond(p.e, p.n);
          if (under === undefined) continue;
          seen++;
          const where = `${f.walk ? 'walker' : 'stander'} (${p.e.toFixed(1)}, ${p.n.toFixed(1)}) at ${i / 60} s`;
          if (p.h - under > 0.15) up.push(`${where}: ${(p.h - under).toFixed(2)} m up`);
          // Kingswear's lanes are not yet baked on this branch: its cuttings are left to its own work.
          const kingswear = p.e > 0 && p.e < 360 && p.n > 60 && p.n < 340;
          if (!kingswear && ground(p.e, p.n) - p.h > 0.1 && ground(p.e, p.n) - p.h < 1.2) down.push(`${where}: ${(ground(p.e, p.n) - p.h).toFixed(2)} m down`);
        }
      }
      console.log(`${detail}: ${seen} looks, ${up.length} in the air, ${down.length} in the ground`);
      expect(seen).toBeGreaterThan(3000);
      expect(up).toEqual([]);
      expect(down).toEqual([]);
    });
  }

  // (ends, look3's leftover) On the country footpaths a walker kept to the map's line, and the strip is drawn as straight
  // pieces between the road network's samples (6 m apart in the country, 3 m in the towns): round a bend the line ran
  // off the strip, and its walker stood beside it on the grass. At the hairpin above Dartmouth Castle's lane (−348,
  // −351) and on the path over the hill at (273, −731), every footpath within 60 m is walked from end to end, both
  // ways and on both sides of its line, as the game walks it: every step on the strip as drawn, and on its top.
  for (const [E, N] of [[-348, -351], [273, -731]] as const) {
    it(`walkers on the footpaths at (${E}, ${N}) keep to the strip as it is drawn`, () => {
      const t = realTownData();
      const beyond = drawnFootInput(t);
      const ground = feetInput(t).feetAt;
      const s = street('high');
      let overStrip = 0;
      let sunk = 0;
      const segs = (s as unknown as { segs: { c: string; pts: [number, number][]; len: number }[] }).segs;
      const near = segs.flatMap((g, i) => ((g.c === 'f' || g.c === 'w') && g.pts.some(([e, n]) => Math.hypot(e - E, n - N) < 60) ? [i] : []));
      let looks = 0;
      let worstOff = 0;
      let worstUp = -Infinity;
      let worstDown = Infinity;
      let where = '';
      let where2 = '';
      let where3 = '';
      for (const seg of near) {
        for (const dir of [1, -1] as const) {
          for (const side of [0.3, -0.3]) {
            const len = s.routeLength(seg);
            const wk = { seg, dir, s: dir > 0 ? 0 : len, v: 1.3, side };
            for (let x = 0; x <= len; x += 0.1) {
              wk.s = dir > 0 ? x : len - x;
              const at = s.walkPlace(wk, 0.1 / 1.3);
              const lane = t.net.pathLane(at.e, at.n, 3);
              if (!lane) continue;
              looks++;
              const off = Math.hypot(lane.e - at.e, lane.n - at.n);
              // On top of what is drawn there: the strip, or what lies over it (another path's strip, a road's crossing,
              // the bank's ground where the strip dips under it); in the half-metre grids the bake's own top.
              const drawn = w.cellSizeAt(at.e, at.n) <= 0.5 ? w.footAt(at.e, at.n)! : beyond(at.e, at.n);
              const feet = s.feetOfWalker(at.e, at.n);
              const dh = feet - drawn;
              // Nor in the ground as drawn (the rule above: more than a storey under it is a tree's or a roof's bake).
              const down = ground(at.e, at.n) - feet;
              if (down > 0.1 && down < 1.2) sunk++;
              if (Math.abs(drawn - lane.h) > 0.05) overStrip++;
              if (off > worstOff) [worstOff, where] = [off, `off the strip by ${off.toFixed(2)} m at (${at.e.toFixed(1)}, ${at.n.toFixed(1)})`];
              if (dh > worstUp) where2 = `${dh.toFixed(2)} at (${at.e.toFixed(1)}, ${at.n.toFixed(1)}) strip ${lane.h.toFixed(2)} drawn ${drawn.toFixed(2)}`;
              worstUp = Math.max(worstUp, dh);
              if (dh < worstDown && w.cellSizeAt(at.e, at.n) > 0.5) where3 = `${dh.toFixed(2)} at (${at.e.toFixed(1)}, ${at.n.toFixed(1)}) strip ${lane.h.toFixed(2)} drawn ${drawn.toFixed(2)}`;
              // Under the bake's top in the half-metre grids is the town's rule (a bollard, a wall's foot, a tree): the
              // ground as drawn holds them there (`sunk` above). Beyond them, on the strip and the roads as drawn.
              if (w.cellSizeAt(at.e, at.n) > 0.5) worstDown = Math.min(worstDown, dh);
            }
          }
        }
      }
      console.log(`(${E}, ${N}): ${near.length} footpaths, ${looks} steps; furthest off the strip ${worstOff.toFixed(2)} m (${where}); feet ${worstDown.toFixed(2)} to +${worstUp.toFixed(2)} m on what is drawn (${where3}; ${where2}); ${overStrip} steps where something else is drawn over the strip; ${sunk} in the ground`);
      expect(sunk).toBe(0);
      expect(near.length).toBeGreaterThanOrEqual(2);
      expect(looks).toBeGreaterThan(1000);
      expect(worstOff, where).toBeLessThan(0.02);
      expect(worstUp).toBeLessThan(0.15);
      expect(worstDown).toBeGreaterThan(-0.1);
    });
  }
});

