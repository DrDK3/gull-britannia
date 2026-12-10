/**
 * The Embankment's river wall on the real town. In 1967 the wall ran the whole front, from the South Embankment
 * past the Boat Float, the Royal Avenue Gardens and Coronation Park to the Higher Ferry's slip. The quay rule only
 * walls a waterline with houses near it, so the gardens' and the park's fronts were once a bank of bare foreshore;
 * the front itself now counts as a town's front (EMBANKMENT_FRONT, src/render/ground67/areas.ts).
 */
import { describe, expect, it } from 'vitest';
import { EMBANKMENT_FRONT } from '../../src/render/ground67/areas';
import { riverData } from './riverData';

/** Distance from a point to a polyline (m). */
function toLine(line: readonly (readonly [number, number])[], e: number, n: number): number {
  let best = Infinity;
  for (let k = 1; k < line.length; k++) {
    const [ae, an] = line[k - 1]!;
    const [be, bn] = line[k]!;
    const de = be - ae;
    const dn = bn - an;
    const len2 = de * de + dn * dn || 1;
    const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / len2));
    best = Math.min(best, Math.hypot(e - (ae + t * de), n - (an + t * dn)));
  }
  return best;
}

describe('the Embankment\'s river wall', () => {
  const { quays } = riverData();
  // The wall whose face passes the Gardens' front (a long straight run has few corners, so measure to the line).
  const wall = quays.find((q) => toLine(q.line, -262, 470) < 18);

  it('is one wall from the South Embankment to the Higher Ferry\'s slip', () => {
    expect(wall, 'a wall off the Royal Avenue Gardens').toBeDefined();
    const ns = wall!.line.map((p) => p[1]);
    expect(Math.min(...ns)).toBeLessThan(140);
    expect(Math.max(...ns)).toBeGreaterThan(920);
    let len = 0;
    for (let k = 1; k < wall!.line.length; k++) len += Math.hypot(wall!.line[k]![0] - wall!.line[k - 1]![0], wall!.line[k]![1] - wall!.line[k - 1]![1]);
    expect(len).toBeGreaterThan(780);
    expect(len).toBeLessThan(880);
  });

  it('stands off every stretch of the front: no gap at the Gardens or the park', () => {
    for (let k = 1; k < EMBANKMENT_FRONT.length; k++) {
      const [ae, an] = EMBANKMENT_FRONT[k - 1]!;
      const [be, bn] = EMBANKMENT_FRONT[k]!;
      for (let t = 0; t <= 1; t += 0.25) {
        const e = ae + t * (be - ae);
        const n = an + t * (bn - an);
        expect(toLine(wall!.line, e, n), `the wall off the front at (${e.toFixed(0)}, ${n.toFixed(0)})`).toBeLessThan(18);
      }
    }
  });

  it('keeps the Embankment\'s level', () => {
    expect(wall!.top).toBeGreaterThanOrEqual(2.8);
    expect(wall!.top).toBeLessThanOrEqual(3.4);
  });
});
