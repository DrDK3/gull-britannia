/**
 * (soundstage; the owner: "Avoid repetitive or obviously artificial sound loops") No bed is heard to come round: how
 * like itself its loudness and its spectrum's movement are at any lag from half a second to thirty
 * (tools/foley/loops.ts has the whole table; here the worst of each family as they were, which stood at 0.9 to 1.0).
 */
import { describe, expect, it } from 'vitest';
import { roundOf } from '../../tools/foley/loops';

/** What the family may come to: engines and blades have a beat of their own; the swell breaks every eight seconds or so. */
const CEILING: Record<string, { most: number; beds: string[] }> = {
  engines: { most: 0.2, beds: ['src_motor', 'src_diesel', 'src_heli', 'src_tank', 'src_seaplane'] },
  air: { most: 0.42, beds: ['bed_air', 'bed_trees', 'bed_gale'] },
  water: { most: 0.42, beds: ['bed_stream', 'bed_river', 'bed_swell'] },
  streets: { most: 0.2, beds: ['src_road', 'bed_town'] },
};

describe('beds that never come round', () => {
  for (const [family, { most, beds }] of Object.entries(CEILING)) {
    it(`${family}: ${beds.join(', ')}`, () => {
      for (const b of beds) {
        const r = roundOf(b, 3);
        console.log(b, r.loud, r.colour);
        expect(r.loud.peak, `${b}'s loudness at ${r.loud.lag.toFixed(1)} s`).toBeLessThan(most + 0.05);
        expect(r.colour.peak, `${b}'s spectrum at ${r.colour.lag.toFixed(1)} s`).toBeLessThan(most + 0.05);
      }
    });
  }
});
