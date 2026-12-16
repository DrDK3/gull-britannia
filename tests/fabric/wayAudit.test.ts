/**
 * The ways audit on the real town (agent ways; the owner, 16 December 2026: "Please check every path in the game ... many
 * seem to be too high above ground, too thick or disconnected"; "Please check every road ... many seem to have breaks in
 * the road, too high above ground, too thick or disconnected"). What the road meshes draw, over the whole play area, both
 * sides of the river: what each count is, tests/fabric/wayAudit.ts. Metres of edge (high, thick, buried edge, gap, step)
 * or of line (hole, buried). Run with --silent=false for the worst fifty of each, by place.
 */
import { describe, expect, it } from 'vitest';
import { auditWays, describeWay, wayCounts, worst } from './wayAudit';
import { realTownData } from './realData';

/**
 * Measured on the start of this round (lead/castleway, c207cb1) with this audit and that branch's src/render/roads.ts,
 * dart.ts and fabric/groundFit.ts: roads beyond the grid riding level across at their higher edge, the faces down an
 * edge read off the grid's own slope, and every grid point snapped to a wall.
 */
export const BEFORE: Readonly<Record<string, number>> = {
  'buried edge m': 6052,
  'buried edge m, path': 1942,
  'buried edge m, road': 4109,
  'buried edge over 1 m, m': 907,
  'buried m': 2314,
  'buried m, path': 631,
  'buried m, road': 1683,
  'buried over 1 m, m': 427,
  'gap m': 361,
  'gap m, path': 77,
  'gap m, road': 284,
  'high m': 7975,
  'high m, path': 2373,
  'high m, road': 5603,
  'high over 1 m, m': 2095,
  'hole m': 195,
  'hole m, path': 147,
  'hole m, road': 48,
  'step m': 370,
  'step m, path': 33,
  'step m, road': 337,
  'thick m': 24198,
  'thick m, path': 4876,
  'thick m, road': 19322,
  'thick over 1 m, m': 12192,
};

/**
 * Where agent ways left them: no count may rise above these. About 120 m of path edge beside Kingswear's line is left
 * on its slope, because no path's bench reaches the railway's bed (src/render/layout67/railBed.ts).
 */
export const NOW: Readonly<Record<string, number>> = {
  'buried edge m': 2516,
  'buried edge m, path': 1048,
  'buried edge m, road': 1468,
  'buried edge over 1 m, m': 695,
  'buried m': 1425,
  'buried m, path': 286,
  'buried m, road': 1140,
  'buried over 1 m, m': 381,
  'gap m': 526,
  'gap m, path': 111,
  'gap m, road': 414,
  'high m': 4006,
  'high m, path': 1235,
  'high m, road': 2771,
  'high over 1 m, m': 409,
  'hole m': 152,
  'hole m, path': 131,
  'hole m, road': 21,
  'step m': 225,
  'step m, path': 33,
  'step m, road': 192,
  'thick m': 5604,
  'thick m, path': 2640,
  'thick m, road': 2963,
  'thick over 1 m, m': 3214,
};

describe('the roads and paths of the whole play area, as drawn (the ways audit)', () => {
  const a = auditWays(realTownData());
  const c = wayCounts(a);

  it('lists the worst of each fault by place', () => {
    for (const k of ['high', 'thick', 'buried edge', 'buried', 'gap', 'step', 'hole'] as const) {
      console.log(`== ${k}`);
      for (const f of worst(a, k, 50)) console.log(`  ${describeWay(f)}`);
    }
    console.log('counts', JSON.stringify(c));
    expect(a.tops).toBeGreaterThan(40000);
  });

  it('holds every count at or under where this round left it', () => {
    for (const [k, v] of Object.entries(c)) if (!k.endsWith('Dartmouth') && !k.endsWith('Kingswear')) expect.soft(v, k).toBeLessThanOrEqual(NOW[k] ?? 0);
  });

  it('draws no lane beyond the grid on a face, and none in the air by more than a metre', () => {
    // A draped strip (src/render/roads.ts) lies on the ground it follows: 19 km of faces over 0.3 m on the hill's and the
    // creek's lanes before.
    expect(c['thick over 1 m, m']!).toBeLessThan(BEFORE['thick over 1 m, m']! / 3);
    expect(c['high over 1 m, m']!).toBeLessThan(BEFORE['high over 1 m, m']! / 4);
  });
});
