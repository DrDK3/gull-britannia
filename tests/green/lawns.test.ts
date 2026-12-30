import { describe, expect, it } from 'vitest';
import { LAWNS } from '../../src/render/green/greenMask';
import { LAWN_GLSL, MOWN, WORN } from '../../src/render/green/lawns';

/** Gull Britannia: (limewash) the mower goes the lawn's own way, not the map's. */
describe('the public lawns', () => {
  it('are mown along their longest side, each its own way, by a machine that existed', () => {
    const ways = MOWN.map((m) => ((Math.atan2(m.across[1], m.across[0]) * 180) / Math.PI + 180) % 180);
    expect(Math.max(...ways) - Math.min(...ways)).toBeGreaterThan(20);
    for (const m of MOWN) {
      expect(Math.hypot(...m.across)).toBeCloseTo(1, 6);
      expect(m.width).toBeGreaterThanOrEqual(1.2);
      expect(m.width).toBeLessThanOrEqual(2.4);
    }
  });
  it('lie in boxes that hold each lawn whole', () => {
    MOWN.forEach((m, i) => {
      const own = LAWNS.filter((l) => !l.name.includes('cricket'))[i]!;
      for (const [e, n] of own.ring) {
        expect(e > m.box[0] && e < m.box[1] && n > m.box[2] && n < m.box[3]).toBe(true);
      }
    });
  });
  it('are worn at the corners of the Gardens’ paths, in small patches', () => {
    expect(WORN.length).toBeGreaterThan(8);
    for (const w of WORN) expect(w[2]).toBeLessThan(4);
  });
  it('never divide by nothing', () => {
    expect(LAWN_GLSL).not.toMatch(/NaN|undefined|Infinity/);
  });
});
