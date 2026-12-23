/**
 * (W-3, the sixth review) The literal stranger (stranger.ts) finishes File 2, by a strike.
 *
 * The review: 4 of its twenty starts finished, in 324 to 506 s, none by a strike (the stranger that drops when told
 * dropped a few metres off the Wing's roof and was never told again; the one that never drops landed among the column,
 * at the strike's marker, again and again). With the run's marker and a prompt that names {poop} only at the moment
 * (Mission2.runMarker, strikeKey), all twenty finish, every one by a strike made with its first drop, in 49 or 50 s
 * with one incident; reports/agents/strike.md. A few are kept here, on the real town with the game's traffic, people
 * and tank, inside the suite's time: two of them (1 and 16) are starts on which a private running to the broken column
 * heard the crowd shoo the gull, left the chaos and knocked the Order out of its beak with his cap for ten minutes on
 * end, until the men sent to the chaos were busy from the moment they set off (`rapt`).
 */
import { describe, expect, it } from 'vitest';
import type { Mission2 } from '../../src/gull/game/m2';
import { Mode } from '../../src/gull/game/gull';
import { REVIEW_SEEDS, Stranger, TAIL_S, layFile } from './stranger';

describe('the stranger finishes File 2 by a strike (W-3)', () => {
  it('signals the Wing, flies the run, drops on "now", takes the Order in the confusion and delivers it', () => {
    for (const k of [1, 6, 16]) {
      const seed = REVIEW_SEEDS[k]!;
      const { m } = layFile('m2', { seed });
      const m2 = m as Mission2;
      const s = new Stranger(m);
      const at: Record<string, number> = {};
      let drops = 0;
      let outside = 0;
      let amongTheMen = 0;
      s.each = () => {
        for (const id of ['signal', 'strike', 'document', 'deliver']) if (at[id] === undefined && m.objectiveState(id) === 'done') at[id] = m.elapsed;
        if (m.stats.drops !== drops) {
          drops = m.stats.drops;
          if (at.strike === undefined && !m2.inZone()) outside++;
        }
        // The review's stranger came down at the column's head. Before the strike this one is never on the road with them.
        if (at.strike === undefined && at.signal !== undefined && m.gull.mode === Mode.Ground) {
          const c = m2.anchor();
          if (Math.hypot(m.gull.pos.e - c.e, m.gull.pos.n - c.n) < 12) amongTheMen++;
        }
        if (at.strike !== undefined && at.strikeRungs === undefined) at.strikeRungs = m.alert.incidents;
      };
      m.start();
      while (m.running && m.elapsed < 300) s.play(Math.min(300, m.elapsed + 5));
      const told = `seed ${seed}: ${JSON.stringify(at)}, ${m.stats.drops} drops, ${m2.passesMissed} passes missed`;
      expect(at.signal, told).toBeGreaterThan(0);
      expect(at.strike, told).toBeGreaterThan(at.signal!);
      expect(m2.brokenCount, told).toBeGreaterThanOrEqual(1);
      expect(at.document, told).toBeGreaterThan(at.strike!);
      expect(at.deliver, told).toBeGreaterThan(at.document!);
      expect(m.completed || m.finished, told).toBe(true);
      expect(m.outcome, told).toBe('complete');
      expect(s.tail, `${told}: the tail`).toBeLessThanOrEqual(TAIL_S);
      expect(s.tail, told).toBeGreaterThan(0);
      expect(outside, `${told}: a drop with the column outside the white lines`).toBe(0);
      expect(amongTheMen, `${told}: on its feet at the column`).toBe(0);
      expect(at.strikeRungs, `${told}: a rung before the strike`).toBe(0);
      // The strike is made with few drops: the screen names {poop} only when it would break the formation.
      expect(m.stats.drops, told).toBeLessThanOrEqual(3);
      // And the window the strike buys is whole: the Order is aboard inside two minutes, with no chase round the lectern.
      expect(at.deliver, told).toBeLessThan(120);
      expect(m.alert.incidents, told).toBeLessThanOrEqual(3);
    }
  }, 300_000);
});
