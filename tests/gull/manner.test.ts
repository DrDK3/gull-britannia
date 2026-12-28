/**
 * Agent manner (owner, 28 December 2026: "Please improve people animations, I need them to be more varied and natural"):
 * everybody's own walk (src/render/manner.ts) keeps the promises the one walk made (tests/gull/gait.test.ts): a planted
 * foot stays where it is, a swinging one clears the ground, no knee bends backwards and no joint jumps.
 */
import { describe, expect, it } from 'vitest';
import { G, gaitTrace, LEG, STRIDE, strideFor } from '../../src/render/gait';
import { mannerOf, walkInto, type Going, type Manner } from '../../src/render/manner';

const N = 360;
const TAU = Math.PI * 2;
const JOINTS = [G.hipR, G.kneeR, G.footR, G.hipL, G.kneeL, G.footL, G.twist, G.roll, G.lean, G.armR, G.armL, G.elbR, G.elbL] as const;
/** A town of them: every look, age and load, sixty of each. */
const TOWN: Going[] = [];
for (let i = 0; i < 60; i++) {
  const key = (i * 2654435761 + 977) >>> 0;
  for (let look = 0; look < 5; look++) TOWN.push({ key: key + look, look });
  TOWN.push({ key: key + 5, look: 2, child: true }, { key: key + 6, look: 0, old: true }, { key: key + 7, look: 1, old: true }, { key: key + 8, look: 1, bag: true }, { key: key + 9, look: 4, armed: true }, { key: key + 10, look: 0, holds: true });
}

const g = new Float64Array(16);
function sole(hipAt: number): { low: number; heel: number; toe: number; p: number } {
  const hip = g[hipAt]!;
  const shin = hip + g[hipAt + 1]!;
  const p = shin + g[hipAt + 2]!;
  const x = LEG.link * (Math.sin(hip) + Math.sin(shin));
  const y = LEG.hip + g[G.rise]! - LEG.link * (Math.cos(hip) + Math.cos(shin));
  const toe = [x + LEG.toe * Math.cos(p) + LEG.ankle * Math.sin(p), y + LEG.toe * Math.sin(p) - LEG.ankle * Math.cos(p)];
  const heel = [x - LEG.heel * Math.cos(p) + LEG.ankle * Math.sin(p), y - LEG.heel * Math.sin(p) - LEG.ankle * Math.cos(p)];
  return { low: Math.min(toe[1]!, heel[1]!), heel: heel[0]!, toe: toe[0]!, p };
}

describe('a manner of walking', () => {
  it('keeps planted feet and unjumping knees, whoever it is', () => {
    const worst = { low: 0, slip: 0, clear: 1, back: 1, jump: 0, swing: [180, 0], up: -1, ride: [1, 0] };
    for (const w of TOWN) {
      const m = mannerOf(w);
      for (const v of [0.9, 1.35, 1.6]) {
        const scale = w.child ? 0.68 : 1;
        const s = Math.min(STRIDE.maxWalk, (strideFor(v, scale) / scale) * m.reach);
        let was: number[] | undefined;
        let knee = 0;
        let lo = 1;
        let hi = -1;
        for (let i = 0; i <= N; i++) {
          walkInto(g, 0, (i / N) * TAU, s, 0, m);
          const t = gaitTrace;
          expect(t.stR + t.stL).toBeGreaterThanOrEqual(1);
          for (const [at, st, u] of [[G.hipR, t.stR, t.uR], [G.hipL, t.stL, t.uL]] as const) {
            const f = sole(at);
            const flat = s * t.f0;
            if (st) {
              worst.low = Math.max(worst.low, Math.abs(f.low));
              worst.slip = Math.max(worst.slip, Math.abs(f.p > 1e-4 ? f.heel + s * u - (flat - LEG.heel) : f.p < -1e-4 ? f.toe + s * u - (flat + LEG.toe) : 0));
            } else {
              worst.clear = Math.min(worst.clear, f.low);
              knee = Math.max(knee, -g[at + 1]!);
            }
            worst.back = Math.min(worst.back, -g[at + 1]!);
          }
          lo = Math.min(lo, g[G.rise]!);
          hi = Math.max(hi, g[G.rise]!);
          const now = JOINTS.map((j) => g[j]!);
          if (was) for (const [k, x] of now.entries()) worst.jump = Math.max(worst.jump, Math.abs(x - was[k]!));
          was = now;
        }
        worst.up = Math.max(worst.up, hi);
        worst.ride = [Math.min(worst.ride[0]!, hi - lo), Math.max(worst.ride[1]!, hi - lo)];
        worst.swing = [Math.min(worst.swing[0]!, (knee * 180) / Math.PI), Math.max(worst.swing[1]!, (knee * 180) / Math.PI)];
      }
    }
    console.log(JSON.stringify(worst));
    expect(worst.low, 'a planted foot off the ground (m)').toBeLessThan(0.004);
    expect(worst.slip, 'a planted foot slid (m)').toBeLessThan(0.006);
    expect(worst.clear, 'a swinging foot in the ground (m)').toBeGreaterThan(-0.002);
    expect(worst.back, 'a knee bent backwards (rad)').toBeGreaterThanOrEqual(0);
    // One part in 360 of a stride (at 60 frames a second a stride is some sixty frames).
    expect(worst.jump, 'a joint jumped (rad)').toBeLessThan(0.095);
    expect(worst.up, 'the pelvis over its standing height (m)').toBeLessThanOrEqual(0.0005);
    expect(worst.ride[0]).toBeGreaterThan(0.012);
    expect(worst.ride[1]).toBeLessThan(0.095);
    expect(worst.swing[0]).toBeGreaterThan(38);
    expect(worst.swing[1]).toBeLessThan(85);
  });

  it('is nobody else’s: no two of twenty are within three quarters of a degree of each other through a stride', () => {
    const curve = (w: Going) => {
      const m: Manner = mannerOf(w);
      const out: number[] = [];
      for (let i = 0; i < 24; i++) {
        walkInto(g, 0, (i / 24) * TAU, Math.min(STRIDE.maxWalk, strideFor(1.3) * m.reach), 0, m);
        for (const j of JOINTS) out.push(g[j]!);
      }
      return out;
    };
    const apart = (a: number[], b: number[]) => (Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]!) ** 2, 0) / a.length) * 180) / Math.PI;
    for (const look of [0, 1, 2, 3, 4]) {
      const twenty = Array.from({ length: 20 }, (_, i) => curve({ key: (i * 2654435761 + 977) >>> 0, look }));
      let least = 99;
      let sum = 0;
      for (let i = 0; i < 20; i++) for (let j = 0; j < i; j++) {
        const d = apart(twenty[i]!, twenty[j]!);
        least = Math.min(least, d);
        sum += d / 190;
      }
      console.log(`look ${look}: least ${least.toFixed(2)}, mean ${sum.toFixed(2)} degrees`);
      expect(least).toBeGreaterThan(0.75);
      expect(sum).toBeGreaterThan(4);
    }
  });

  it('is the same person’s every time', () => {
    for (const w of TOWN.slice(0, 40)) expect(mannerOf({ ...w })).toEqual(mannerOf(w));
  });
});
