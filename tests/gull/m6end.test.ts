/**
 * (V-3, V-11, the fifth review) File 6 ends where its story ends. The quiet route (the doze, the hand-over, the moon
 * side, the castle, the ring), flown with the player's inputs only on four of the review's twenty seeds: the two where
 * the queue never lined up (1000, 32676), one where the pilot lost the warrant on the way (64352), and the slowest.
 * The file is over in under eleven minutes, Mother's "Thank you." is said within 90 s of the chain, and each wait has a
 * plate that counts it down. (All twenty are in reports/agents/lastfiles.md.)
 */
import { describe, expect, it } from 'vitest';
import { Mode } from '../../src/gull/game/gull';
import { T_BROADCAST, T_CHAIN } from '../../src/gull/game/m6route';
import { fresh, intoHisHand, review, theDoze, theMoonSide, theRing } from './m6pilot';

describe('File 6 ends where its story ends (V-3)', () => {
  for (const seed of [1000, 32676, 64352, 111866]) {
    it(`seed ${seed}: the hand-over comes, the ring is left at the castle, and the file is over in under eleven minutes`, () => {
      const f = fresh(seed);
      const { m, p } = f;
      // The plates over the two waits: on the Harbour Office roof for the broadcast, and at the castle for the boat.
      const plates = new Set<string>();
      const orig = p.step.bind(p);
      p.step = (c, poop) => {
        orig(c, poop);
        const on = p.g.mode === Mode.Ground ? p.g.perch?.id : undefined;
        if ((on === 'office' && m.elapsed < T_BROADCAST) || (on === 'castle' && m.elapsed < T_CHAIN)) plates.add(`${on}: ${(m.deadline?.label ?? 'none').replace(/ \(.*\)$/, '')}`);
      };
      const ok = theDoze(f) && intoHisHand(f) && theMoonSide(f) && theRing(f) && review(f);
      if (!ok) console.log(p.log.join('\n'));
      expect(ok).toBe(true);
      expect(p.results!.outcome).toBe('complete');
      expect(m.elapsed).toBeLessThan(660);
      expect(m.ringAt - m.chainAt).toBeLessThan(60);
      const thanks = p.said.find((x) => x.text === 'Thank you.');
      expect(thanks, p.said.map((x) => `${x.t.toFixed(0)} ${x.text}`).join('\n')).toBeTruthy();
      expect(thanks!.t - m.chainAt).toBeLessThan(90);
      // The last train goes (the Marshal's line) before the sheet.
      expect(m.hasPlayed('m6.marshal')).toBe(true);
      expect([...plates].sort()).toEqual(['castle: S-197 meets the boom', 'office: Broadcast']);
    });
  }
});
