/**
 * Round "people" on the real town: the street's people as the game drives them (src/gull/game/townsfolk.ts, built as
 * src/gull/app/game.ts addMovers builds them). They are solid, so both presets have the same people; and their feet
 * stay on what is drawn under them (World.footAt) while they walk, run off, chase and go home, as tests/gull/feet.test.ts
 * holds the plan's own feet.
 */
import { describe, expect, it } from 'vitest';
import { BUSY } from '../../src/render/period/crowd';
import type { MoverContext, MoverEvent } from '../../src/gull/game/movers';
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
});

