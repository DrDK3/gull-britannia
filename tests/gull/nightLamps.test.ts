/**
 * (finish12, D386) The lanterns drawn at night under the Butterwalk's ceiling and in the market's south gate
 * (src/render/landmarks67/index.ts stationLights): each hangs under its ceiling, over a gull's and a man's head, clear of
 * the walk's piers, and lights the wall behind it from in front of the shops' joinery.
 */
import { describe, expect, it } from 'vitest';
import { MARKET_PLAN, SOUTH_GATE, marketUV } from '../../src/gull/game/market';
import { BUTTERWALK, WALK_LIT, walkLamps } from '../../src/render/landmarks67/butterwalk';
import { Front } from '../../src/render/landmarks67/front';
import { gateLamp } from '../../src/render/landmarks67/market';

describe('the lanterns of the walk and the market', () => {
  it("hangs the walk's between two piers, under the ceiling", () => {
    const F = new Front(BUTTERWALK.a, BUTTERWALK.b);
    const piers = Array.from({ length: 11 }, (_, k) => 0.35 + ((F.length - 0.7) * k) / 10);
    for (const l of walkLamps()) {
      const [u, v] = F.uv(l.e, l.n);
      expect(v).toBeLessThan(-0.6);
      expect(v).toBeGreaterThan(-BUTTERWALK.walk + 0.5);
      expect(Math.min(...piers.map((p) => Math.abs(p - u)))).toBeGreaterThan(0.9);
      expect(l.y + 0.35).toBeLessThanOrEqual(BUTTERWALK.walkTop);
      expect(l.y + 0.05 - l.ground).toBeGreaterThan(1.4);
      // The glow stands before the shops' pilasters (0.36 m off the back wall) and inside the walk.
      const vb = F.uv(l.back.e, l.back.n)[1];
      expect(vb).toBeGreaterThan(-BUTTERWALK.walk + 0.36);
      expect(vb).toBeLessThan(v);
    }
  });

  it("hangs the market's in the arch, 2 m and more over the lane", () => {
    const l = gateLamp(() => 1.4);
    const [u, v] = marketUV(l.e, l.n);
    expect(u).toBeCloseTo((SOUTH_GATE.u0 + SOUTH_GATE.u1) / 2, 3);
    expect(v).toBeGreaterThan(SOUTH_GATE.v0);
    expect(v).toBeLessThan(SOUTH_GATE.v1);
    expect(l.y + 0.35).toBeLessThan(MARKET_PLAN.gable.crown);
    expect(l.y + 0.05 - 1.4).toBeGreaterThan(2);
  });

  it('lights two of the four shops', () => expect([...WALK_LIT]).toEqual([0, 3]));
});
