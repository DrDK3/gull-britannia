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
  w: number;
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

  it('meet the middle of another road at its level, to 6 cm (hollows)', () => {
    // An end on another road's carriageway, more than a metre from that road's own ends: 93, of which 66 were more than
    // 5 cm off its level and 20 more than 0.3 m. Four lanes of Sandquay's yard are left: the map stops them short of
    // Sandquay Road, at the foot of its wall 0.9 to 2.6 m below it, and only the drawing carries them on (joinNearEnds).
    let met = 0;
    const off: string[] = [];
    for (const x of ends) {
      for (const [i, q] of profiles.entries()) {
        if (i === x.i) continue;
        let b = { d: Infinity, s: 0, h: 0, k: 0 };
        for (let k = 0; k + 1 < q.h.length; k++) {
          const de = q.e[k + 1]! - q.e[k]!;
          const dn = q.n[k + 1]! - q.n[k]!;
          const f = Math.max(0, Math.min(1, ((x.e - q.e[k]!) * de + (x.n - q.n[k]!) * dn) / (de * de + dn * dn || 1)));
          const d = Math.hypot(q.e[k]! + de * f - x.e, q.n[k]! + dn * f - x.n);
          if (d < b.d) b = { d, s: q.s[k]! + (q.s[k + 1]! - q.s[k]!) * f, h: q.h[k]! + (q.h[k + 1]! - q.h[k]!) * f, k };
        }
        if (b.d > q.w || b.s < JOINT_M || b.s > q.s[q.s.length - 1]! - JOINT_M || q.drape?.[b.k]) continue;
        met++;
        const d = x.h - b.h + LIFT[q.c]!;
        if (Math.abs(d) > 0.06) off.push(`${d.toFixed(2)} m at (${x.e.toFixed(0)}, ${x.n.toFixed(0)}): ${x.p.name || x.p.c} on ${q.name || q.c}`);
      }
    }
    console.log(`ends on another road's middle: ${met}, ${off.length} off its level: ${off.join('; ')}`);
    expect(met).toBeGreaterThan(80);
    expect(off.filter((o) => !o.endsWith('v on Sandquay Road'))).toEqual([]);
    expect(off.length).toBeLessThanOrEqual(4);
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
