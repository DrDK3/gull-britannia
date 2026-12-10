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

describe('the town’s people, driven, on the real town', () => {
  const w = realTown();
  const folk = addTownsfolk(w);

  it('are the same people on both presets (they are solid)', () => {
    const hi = street('high').peoplePlan();
    // As the game does on either preset once the collision is loaded (addTownsfolk did it for the high one).
    street('low').setDrawnFoot((e, n) => (w.cellSizeAt(e, n) <= 0.5 ? w.footAt(e, n) : undefined));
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
});
