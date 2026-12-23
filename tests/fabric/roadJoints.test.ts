/**
 * Roads that meet end to end meet at one level (the lead; O-73; the owner, 16 December 2026: "many seem to have breaks
 * in the road"). The data cuts a road into pieces, and each piece's long profile is smoothed along its own line: at an
 * end the smoothing reads one side only, so on a hill the upper piece ended above the ground at the joint and the lower
 * below it. Before `RoadNetwork.meetRoadEnds` 48 joints of the real town stood more than 0.3 m apart and 8 more than
 * 0.8 m (Warfleet Road at Ravensbury Drive's end, 0.85 m: a step across the main road to the castle).
 */
import { describe, expect, it } from 'vitest';
import { JOINT_EASE_M, JOINT_M } from '../../src/render/roads';
import { WARFLEET_BRIDGE } from '../../src/render/layout67/warfleetBridge';
import { realTownData } from './realData';

interface P {
  c: string;
  name: string;
  carved: boolean;
  e: Float64Array;
  n: Float64Array;
  h: Float64Array;
  s: Float64Array;
  drape?: Uint8Array;
}
const LIFT: Record<string, number> = { p: 0.035, s: 0.03, t: 0.025, u: 0.02, r: 0.015, l: 0.012, v: 0.008 };

describe('roads that meet end to end, on the real town', () => {
  const t = realTownData();
  const profiles = (t.net as unknown as { profiles: P[] }).profiles.filter((p) => LIFT[p.c] !== undefined && p.carved);
  const ends = profiles.flatMap((p, i) => [0, p.h.length - 1].filter((k) => !p.drape?.[k]).map((k) => ({ i, p, k, e: p.e[k]!, n: p.n[k]!, h: p.h[k]! - LIFT[p.c]! })));
  const atBridge = (e: number, n: number) => Math.hypot(e - WARFLEET_BRIDGE.head[0], n - WARFLEET_BRIDGE.head[1]) < 3;

  it('have their ends at one level, to 5 cm', () => {
    let pairs = 0;
    const apart: string[] = [];
    for (let a = 0; a < ends.length; a++) {
      for (let b = a + 1; b < ends.length; b++) {
        const x = ends[a]!;
        const y = ends[b]!;
        if (x.i === y.i || Math.hypot(x.e - y.e, x.n - y.n) > JOINT_M) continue;
        if (atBridge(x.e, x.n) || atBridge(y.e, y.n)) continue;
        pairs++;
        const d = Math.abs(x.h - y.h);
        if (d > 0.05) apart.push(`${d.toFixed(2)} m at (${x.e.toFixed(0)}, ${x.n.toFixed(0)}): ${x.p.name || x.p.c} | ${y.p.name || y.p.c}`);
      }
    }
    console.log(`joints: ${pairs} pairs of ends, ${apart.length} more than 5 cm apart${apart.length ? `: ${apart.join('; ')}` : ''}`);
    expect(pairs).toBeGreaterThan(300);
    expect(apart).toEqual([]);
  });

  it('Warfleet Road has no step at Ravensbury Drive’s end', () => {
    // Along the road's line through the joint at (-107, -437), every 1.5 m for 9 m each way: it fell 0.68 m in one stride.
    const levels: number[] = [];
    for (let k = -6; k <= 6; k++) levels.push(t.net.surfaceAt(-107 + k * 1.5 * 0.86, -437 - k * 1.5 * 0.5)!);
    console.log(`Warfleet Road through the joint: ${levels.map((h) => h.toFixed(2)).join(' ')}`);
    for (const h of levels) expect(h).toBeGreaterThan(20);
    for (let k = 1; k < levels.length; k++) {
      expect(levels[k]!).toBeLessThan(levels[k - 1]! + 0.02);
      expect(levels[k - 1]! - levels[k]!).toBeLessThan(0.33);
    }
  });

  it('no piece is made steeper than its hill by its joints', () => {
    // An end is eased over JOINT_EASE_M, or half of a shorter piece: the short connecting pieces are where a joint could tip one up.
    const steep: string[] = [];
    let worst = 0;
    for (const p of profiles) {
      const N = p.h.length;
      if (p.s[N - 1]! < 6) continue;
      for (const k of [0, N - 1]) {
        if (p.drape?.[k] || atBridge(p.e[k]!, p.n[k]!)) continue;
        // The mean slope over the eased length.
        const reach = Math.min(JOINT_EASE_M, p.s[N - 1]! * 0.5);
        let q = k;
        while (q + (k === 0 ? 1 : -1) >= 0 && q + (k === 0 ? 1 : -1) < N && Math.abs(p.s[q]! - p.s[k]!) < reach) q += k === 0 ? 1 : -1;
        const run = Math.abs(p.s[q]! - p.s[k]!);
        if (run < 3) continue;
        const slope = Math.abs(p.h[q]! - p.h[k]!) / run;
        if (slope > worst) worst = slope;
        if (slope > 0.2) steep.push(`${slope.toFixed(2)} over ${run.toFixed(0)} m at (${p.e[k]!.toFixed(0)}, ${p.n[k]!.toFixed(0)}): ${p.name || p.c}`);
      }
    }
    console.log(`steep ends: ${steep.length}, the steepest ${worst.toFixed(2)}${steep.length ? `: ${steep.join('; ')}` : ''}`);
    expect(steep.length).toBeLessThanOrEqual(STEEP_ENDS);
    expect(worst).toBeLessThan(0.34);
  });
});

/**
 * Ends steeper than one in five over their last 12 m: 13 before the joints were made and 23 with them. They are the
 * hills' own (Vicarage Hill, Mount Boone Hill, Crowther's Hill, Jawbones Hill, Above Town): a piece's end was flattened
 * by its one-sided smoothing and the hill's rise was left to the step at the joint, so a joint made whole gives the
 * rise back to the road. None is steeper than one in three.
 */
const STEEP_ENDS = 23;
