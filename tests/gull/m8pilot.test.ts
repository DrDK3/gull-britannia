/**
 * File 8 flown by the pilot (m8pilot.ts) with the player's inputs only, on twenty seeds: the archivist looked at, the
 * gun put out of true, the file taken while he is at it, out by the stair and into the pot, the file complete. A prompt
 * is on the screen all the way to the pot.
 */
import { describe, expect, it } from 'vitest';
import { playArchive } from './m8pilot';

describe('File 8, flown by the pilot', () => {
  it('finishes on twenty seeds, unthanked, with a prompt on the screen all the way', () => {
    const failed: string[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const r = playArchive(seed);
      if (!r.ok || r.p.results?.outcome !== 'complete' || r.m.caught !== 0 || r.p.bare > 30) failed.push(`seed ${seed}: ${r.why} ${r.p.results?.outcome} caught ${r.m.caught} bare ${r.p.bare.toFixed(1)}\n${r.p.log.join('\n')}`);
    }
    expect(failed).toEqual([]);
  }, 600_000);
});
