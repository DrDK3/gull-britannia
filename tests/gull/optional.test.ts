/**
 * (ninth, Z-13) The optional orders can be done by somebody who tries. The ninth review found three that failed on
 * every one of twenty starts, flown by a stranger who does not try for them: File 7's "come back the colour you went
 * out" and File 6's chip and blessing. Here each is flown for, in the files as they are finished: the figures over all
 * twenty starts are in reports/agents/ninth.md. OPTIONAL=all flies File 6's twenty and
 * writes what became of each to OPTIONAL_OUT.
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fresh as fresh6, intoHisHand, review as review6, theBlessing, theChip, theDoze, theMoonSide, theRing } from './m6pilot';
import { climbAndDrop, fresh as fresh7, readSignal, runFromPunt, toTheEnd, walkIn } from './m7pilot';
import { REVIEW_SEEDS } from './stranger';

const ALL = process.env.OPTIONAL === 'all';
const pick = (ks: number[]) => (ALL ? [...REVIEW_SEEDS] : ks.map((k) => REVIEW_SEEDS[k]!));
/** On most of the starts flown. */
const most = (n: number) => Math.floor(n / 2) + 1;

describe('the optional orders can be done (Z-13)', () => {
  it('File 6: the blessing on the way, and the chip at the end, in one quiet flight', () => {
    const seeds = pick([0, 3]);
    const got = { blessing: 0, chip: 0 };
    const why: string[] = [];
    for (const seed of seeds) {
      const f = fresh6(seed);
      const flown = theDoze(f) && intoHisHand(f) && theBlessing(f) && theMoonSide(f) && theRing(f);
      if (!flown) {
        why.push(`${seed}: ${f.p.log.slice(-3).join('; ')}`);
        continue;
      }
      theChip(f);
      review6(f);
      expect(f.p.results?.outcome, `seed ${seed}`).toBe('complete');
      if (f.m.objectiveState('blessing') === 'done') got.blessing++;
      if (f.m.objectiveState('chip') === 'done') got.chip++;
      else why.push(`${seed}: ${f.p.log.slice(-2).join('; ')}`);
    }
    if (ALL) writeFileSync(process.env.OPTIONAL_OUT!, JSON.stringify({ got, of: seeds.length, why }, null, 1));
    expect(got.blessing, why.join('\n')).toBeGreaterThanOrEqual(most(seeds.length));
    expect(got.chip, why.join('\n')).toBeGreaterThanOrEqual(most(seeds.length));
  }, 3_600_000);

  it('File 7: unmarked, by the way in the Wing knows: low, dead ahead of her, and in under her side', () => {
    const seeds = pick([1, 2, 5]);
    let clean = 0;
    for (const seed of seeds) {
      const f = fresh7(seed, true);
      const flown = walkIn(f) && readSignal(f) && runFromPunt(f) && climbAndDrop(f) && f.p.hold(3, {}, () => f.m.hit) && toTheEnd(f);
      expect(flown, `seed ${seed}: ${f.p.log.slice(-4).join('; ')}`).toBe(true);
      if (f.m.objectiveState('clean') === 'done') clean++;
    }
    expect(clean).toBeGreaterThanOrEqual(most(seeds.length));
  }, 1_200_000);
});
