import { describe, expect, it } from 'vitest';
import { clearOfBuildings } from '../../src/render/period/street';
import { StreetLife } from '../../src/render/population';
import { realTownData } from './realData';

describe('parked vehicles and buildings', () => {
  const house = [[0, 0], [10, 0], [10, 8], [0, 8]] as const;
  const clear = clearOfBuildings([house]);
  it('finds a van whose side, nose or middle is in a house, and passes one beside it', () => {
    expect(clear(5, -1.2, Math.PI / 2)).toBe(true); // along the front, 1.2 m out
    expect(clear(5, -0.5, Math.PI / 2)).toBe(false); // its kerb side in the wall
    expect(clear(-1.5, 4, Math.PI / 2)).toBe(false); // nose in the gable
    expect(clear(5, 4, 0)).toBe(false); // inside
    expect(clear(-3, -3, 0)).toBe(true);
  });
  it('leaves no parked vehicle of the real town in a building, and moves few', () => {
    const t = realTownData();
    const rings = t.features.buildings.filter((b) => b.r.length >= 3).map((b) => b.r);
    for (const detail of ['high', 'low'] as const) {
      const before = new StreetLife({ roads: t.roads, groundAt: t.groundAt, era: '1967', detail });
      const after = new StreetLife({ roads: t.roads, groundAt: t.groundAt, era: '1967', detail, buildings: rings });
      const { moved, dropped, onBends } = after.vehiclesFitted;
      const len = (l: StreetLife) => {
        // handoff: (movers) the whole map's roads: the moving traffic itself is kept to the play area (population.ts).
        const x = l as unknown as { driveWide: number[]; segs: { len: number }[] };
        return x.driveWide.reduce((a, i) => a + x.segs[i]!.len, 0);
      };
      const open = len(after) / len(before);
      console.log(`${detail}: ${before.counts.parked} parked; ${moved} moved clear, ${dropped} left out, ${onBends} left off bends; ${after.roadsClosed} road segments closed to moving traffic, ${(100 * (1 - open)).toFixed(1)} % of the length`);
      expect(open).toBeGreaterThan(0.8); // 70 segments, 16.4 % of the length on 8 Dec 2026 (Church Close among them)
      // handoff: (roads) less the kerb cars each leaves off its own tank's round (the round differs with the roads closed).
      expect(after.counts.parked).toBe(before.counts.parked - dropped - after.vehiclesFitted.forTank + before.vehiclesFitted.forTank);
      expect(moved + dropped).toBeGreaterThan(0);
      expect(moved + dropped).toBeLessThan(0.15 * before.counts.parked);
      // The rest of the street is as seeded: as many moving vehicles, the same furniture and walkers.
      expect(after.counts.cars).toBe(before.counts.cars);
      expect(after.counts.furniture).toBe(before.counts.furniture);
      expect(after.counts.walkers).toBe(before.counts.walkers);
    }
  });
});
