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
 * Where agent ways left them, then agent platforms. No count may rise above these. About 120 m of path edge beside
 * Kingswear's line is left on its slope, because no path's bench reaches the railway's bed (src/render/layout67/railBed.ts).
 *
 * (platforms, D135 and D136) Agent ways' figures were: high 4006 (road 2771, path 1235, over 1 m 409), step 225 (road
 * 192, path 33), thick 5604 (path 2640), thick over 1 m 3214, buried path 286. They rose here, and this is the trade, for the
 * lead to take or refuse:
 * - the earth taken off the tar at Fore Street and the Brixham Road junction (`TAR_PLACES`, src/render/roads.ts): buried
 *   and buried edge there 43.5 m to 0 and 73 m to 13.5, for 4.5 m and 23.6 m more of edge over the lowered ground;
 * - the benched lanes beyond the grid (DRAPE_CROSS_MAX): no lane leans more than about 1 in 7 (it leaned with its hill, a
 *   Land Rover 15 degrees at (-1310, -80)); about 95 m more high and 16 m more step, mostly under 0.6 m, where a
 *   battered bank ends or a lane meets the grid's edge, and less buried and buried edge.
 * Setting DRAPE_LEAN_OK to Infinity in src/render/roads.ts lays every lane on its ground as before (high about 4056,
 * step 229).
 *
 * (The lead, O-73: `RoadNetwork.meetRoadEnds`, src/render/roads.ts) The pieces of one road now meet at one level, and
 * the counts that fell are held where they fell to: step 245 to 116 (road 210 to 81), high 4120 to 3826 (over 1 m 424
 * to 351), buried 1324 to 1245, buried edge 2394 to 2302, thick 5544 to 5404. Gap rose by 10 m (469 to 479, all of it
 * road): a sliver of ground between two strips is a gap only where the strips are within half a metre of one level,
 * and at a joint that stepped by more the same sliver was read as a high edge.
 */
export const NOW: Readonly<Record<string, number>> = {
  'buried edge m': 2310,
  'buried edge m, path': 1046,
  'buried edge m, road': 1270,
  'buried edge over 1 m, m': 650,
  'buried m': 1255,
  'buried m, path': 290,
  'buried m, road': 970,
  'buried over 1 m, m': 325,
  'gap m': 480,
  'gap m, path': 96,
  'gap m, road': 384,
  'high m': 3840,
  'high m, path': 1240,
  'high m, road': 2635,
  'high over 1 m, m': 360,
  'hole m': 150,
  'hole m, path': 129,
  'hole m, road': 21,
  'step m': 120,
  'step m, path': 35,
  'step m, road': 85,
  'thick m': 5420,
  // handoff: (kingswear7, O-83) 2,649 and 3,227 before the Yacht Club's slip was cut: for 3 m the map's footway across the
  // club's yard overhangs the yard wall by a hand, over the slip, near its foot.
  'thick m, path': 2652,
  'thick m, road': 2800,
  'thick over 1 m, m': 3229,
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
  it('keeps the earth off the tar at the two named places (D135)', () => {
    const at = (e: number, n: number, kind: string) => a.faults.filter((f) => f.kind === kind && Math.hypot(f.e - e, f.n - n) < 30).reduce((m, f) => m + f.along, 0);
    // Agent ways left 43.5 m buried and buried edge at Fore Street and 73 m at the junction.
    expect(at(140, 130, 'buried') + at(140, 130, 'buried edge')).toBeLessThanOrEqual(0.5);
    expect(at(225, 186, 'buried') + at(225, 186, 'buried edge')).toBeLessThanOrEqual(13.5);
  });

  it('lets no lane beyond the grid lean with its hill (D136)', () => {
    const t = realTownData();
    const net = t.net as unknown as {
      profiles: { c: string; w: number; e: Float64Array; n: Float64Array; s: Float64Array; drape?: Uint8Array }[];
      cross: (p: unknown, k: number, off: number) => number;
      benched: (p: unknown, k: number) => number;
    };
    let worstFall = 0;
    let worstAt = '';
    let lane = Infinity;
    let laneD = Infinity;
    for (const p of net.profiles) {
      if (p.c === 'f' || p.c === 'w' || !p.drape) continue;
      for (let k = 0; k < p.e.length; k++) {
        if (!p.drape[k]) continue;
        const fall = Math.abs(net.cross(p, k, p.w) - net.cross(p, k, -p.w)) / (2 * p.w);
        const d = Math.hypot(p.e[k]! + 1310, p.n[k]! + 80);
        if (d < laneD) [laneD, lane] = [d, fall];
        // Away from a road's end or another's mouth, where it lies on the ground to meet the next (DRAPE_EASE_M).
        if (net.benched(p, k) === 1 && fall > worstFall) [worstFall, worstAt] = [fall, `(${p.e[k]!.toFixed(0)}, ${p.n[k]!.toFixed(0)})`];
      }
    }
    // The lane in the brief: on 1 in 12 (it fell 1 in 3.7 across).
    expect(laneD).toBeLessThan(3);
    expect(lane).toBeLessThanOrEqual(1 / 12 + 0.005);
    // Between a gentle fall, which a lane lies on, and a steep one, which it is benched across: about 1 in 7 at most
    console.log('steepest fall across a lane away from its ends', worstFall.toFixed(3), worstAt);
    expect(worstFall).toBeLessThan(0.2);
  });
});
