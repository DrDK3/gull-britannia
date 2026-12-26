/**
 * No piece of pavement stands alone at a corner (agent plots12, D389; src/render/roads.ts layPavements), on the real town.
 */
import { describe, expect, it } from 'vitest';
import { LOOSE_PAVEMENT_M } from '../../src/render/roads';
import { realTownData } from './realData';

const t = realTownData();

/** Every run of pavement as drawn: [the road, its length, the middle of its line (e, n)]. */
const runs = t.net.profiles.flatMap((p, pi) =>
  ([-1, 1] as const).flatMap((side) => {
    const out: { name: string; len: number; e: number; n: number }[] = [];
    if (!(p.pave > 0)) return out;
    // A piece between two samples is drawn where both have a pavement.
    const has = Array.from(p.h, (_, k) => t.net.pavementDrawn(pi, side, k));
    for (let k = 0; k < has.length; k++) {
      if (!has[k]) continue;
      let j = k;
      while (j + 1 < has.length && has[j + 1]) j++;
      out.push({ name: p.name, len: p.s[j]! - p.s[k]!, e: p.e[(k + j) >> 1]!, n: p.n[(k + j) >> 1]! });
      k = j;
    }
    return out;
  }),
);

describe('the pavements', () => {
  it('have no loose piece: what is under 6 m long joins another pavement', () => {
    // (Where a parking apron takes a pavement's place this counts what the apron leaves of it too.)
    const short = runs.filter((r) => r.len > 0 && r.len < LOOSE_PAVEMENT_M).map((r) => r.name).sort();
    console.log(`${runs.length} runs, ${short.length} of them short: ${short.join(', ')}`);
    // Seven are short and joined: the next stretch of the same road, or round a corner. There were 76. The eighth, on the South
    // Embankment, is the end of a long pavement beyond an apron's bays.
    expect(short).toEqual(['Albert Place', 'College Way', 'College Way', "Crowther's Hill", 'Fairview Road', 'Lower Street', 'Rue De Courseulles Sur Mer', 'South Embankment']);
  });

  it('are gone from the eight corners the sitting before named, and still run along the streets there', () => {
    for (const [e, n] of [[-474.3, 376.8], [-462.4, 397.4], [-469.7, 392.1], [-467.2, 385.5], [-429.5, 368.4], [-433.1, 355.6], [-430.1, 342.5], [-424.0, 370.2]] as const) {
      const all = t.net.surfaceAt(e, n);
      const drawn = t.net.surfaceAt(e, n, true);
      expect(all, `${e}, ${n}`).toBeDefined();
      expect(drawn, `${e}, ${n}`).toBeUndefined();
    }
    const long = (name: string) => runs.filter((r) => r.name === name).reduce((a, r) => a + r.len, 0);
    for (const name of ['Victoria Road', 'Market Street', 'Duke Street', 'Southtown']) expect(long(name), name).toBeGreaterThan(60);
  });
});
