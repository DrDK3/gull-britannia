/**
 * (ninth, Z-8) The survey's pin takes a stranger past the park's battery, and high enough on the way home for its radar:
 * on the nearest-first route none of twenty ever woke one. (The Memorial Engine, the North Embankment, St Saviour's.)
 */
import { describe, expect, it } from 'vitest';
import type { FreeFlight } from '../../src/gull/game/free';
import { SamPractice } from '../../src/gull/game/samPractice';
import { STATIONS } from '../../src/gull/game/survey';
import { realTownData } from '../fabric/realData';
import { REVIEW_SEEDS, Stranger, layFile } from './stranger';

describe('Form 27G and the battery in the park (Z-8)', () => {
  it('the pin goes from the Memorial Engine to the North Embankment and on to St Saviour’s tower', () => {
    const next = (id: string) => STATIONS.find((s) => s.id === id)!.next;
    expect(next('newcomen')).toBe('north-embankment');
    expect(next('north-embankment')).toBe('st-saviours');
  });

  it('the literal stranger wakes it inside two minutes, by following the pin', () => {
    for (const seed of [REVIEW_SEEDS[0]!, REVIEW_SEEDS[9]!]) {
      const { m } = layFile('free', { seed });
      const sam = new SamPractice(realTownData().groundAt);
      m.world.movers.add(sam);
      sam.reset('free', seed);
      const s = new Stranger(m);
      m.start();
      s.play(120);
      const order = (m as FreeFlight).survey.order;
      expect(order.indexOf('north-embankment'), `seed ${seed}: ${order.join()}`).toBe(order.indexOf('newcomen') + 1);
      expect(m.sam.stats.woke, `seed ${seed}`).toBeGreaterThanOrEqual(1);
    }
  }, 600_000);
});
