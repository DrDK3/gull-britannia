/**
 * The walk and the run of the street's people (src/render/gait.ts; owner, 12 December 2026: "make people's movement
 * more natural and less stunted"). The shader's own lines are run here as JavaScript, and each foot is followed from
 * the joints' angles back to the ground: a planted foot is on the ground and stays where it was put, a swinging one
 * clears it, the knee bends as a walker's does and never the wrong way, the pelvis rides 3 to 6 cm, the arms go
 * against the legs, and a stride of nothing is standing still.
 */
import { describe, expect, it } from 'vitest';
import { GAIT_GLSL, LEG, STRIDE, strideFor } from '../../src/render/gait';

const NAMES = ['gHipR', 'gKneeR', 'gFootR', 'gHipL', 'gKneeL', 'gFootL', 'gRise', 'gH', 'gTwist', 'gRoll', 'gLean', 'gArmR', 'gArmL', 'gElbR', 'gElbL', 'gPR', 'gPL', 'gStR', 'gStL', 'gUR', 'gUL', 'gSF', 'gF0'] as const;
type Pose = Record<(typeof NAMES)[number], number>;

const SHIMS = `
const sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, acos = Math.acos, min = Math.min, max = Math.max;
const atan = (y, x) => (x === undefined ? Math.atan(y) : Math.atan2(y, x));
const fract = (x) => x - Math.floor(x);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const step = (edge, x) => (x < edge ? 0 : 1);
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
`;
// The shader's own lines, run as they stand: `float` is the only word of them that is not JavaScript.
const gait = new Function('gPh', 'gS', 'gRun', SHIMS + GAIT_GLSL.replace(/\bfloat\s+/g, 'const ') + `return { ${NAMES.join(', ')} };`) as (ph: number, s: number, run: number) => Pose;

interface Foot {
  /** Stance (1) or swing (0), the cycle's share gone since this heel struck, the foot's pitch. */
  st: number;
  u: number;
  p: number;
  knee: [number, number];
  ankle: [number, number];
  toe: [number, number];
  heel: [number, number];
  low: number;
}

/** A leg from its angles: forward of the hip and above the ground (m). */
function foot(q: Pose, X: 'R' | 'L'): Foot {
  const hip = q[`gHip${X}`];
  const knee = q[`gKnee${X}`];
  const p = hip + knee + q[`gFoot${X}`];
  const k: [number, number] = [LEG.link * Math.sin(hip), q.gH - LEG.link * Math.cos(hip)];
  const a: [number, number] = [k[0] + LEG.link * Math.sin(hip + knee), k[1] - LEG.link * Math.cos(hip + knee)];
  const toe: [number, number] = [a[0] + LEG.toe * Math.cos(p) + LEG.ankle * Math.sin(p), a[1] + LEG.toe * Math.sin(p) - LEG.ankle * Math.cos(p)];
  const heel: [number, number] = [a[0] - LEG.heel * Math.cos(p) + LEG.ankle * Math.sin(p), a[1] - LEG.heel * Math.sin(p) - LEG.ankle * Math.cos(p)];
  return { st: q[`gSt${X}`], u: q[`gU${X}`], p, knee: k, ankle: a, toe, heel, low: Math.min(toe[1], heel[1]) };
}

const N = 720;
const cycle = (s: number, run: number) => Array.from({ length: N }, (_, i) => gait((i / N) * 2 * Math.PI, s, run));
const deg = (r: number) => (r * 180) / Math.PI;

const WALKS = [0.3, 0.7, 1.0, 1.2, 1.42, 1.6, 1.7];
const RUNS = [1.7, 2.0, 2.18, 2.35];

describe('the walk', () => {
  it('is standing still at a stride of nothing', () => {
    // A runner pulling up is still running as the stride goes to nothing: both ways of going must end standing.
    for (const run of [0, 1]) {
      for (const ph of [0, 1, 2.5, 4, 6]) {
        const q = gait(ph, 0, run);
        for (const k of ['gHipR', 'gKneeR', 'gFootR', 'gHipL', 'gKneeL', 'gFootL', 'gRise', 'gTwist', 'gRoll', 'gLean', 'gArmR', 'gArmL', 'gElbR', 'gElbL'] as const) expect(Math.abs(q[k]), `${k} at ${ph} run ${run}`).toBeLessThan(1e-3);
      }
    }
  });

  it('plants each foot: on the ground through the stance, and where it was put', () => {
    for (const run of [0, 1]) {
      for (const s of run ? RUNS : WALKS) {
        let worstLow = 0;
        let worstSlip = 0;
        for (const q of cycle(s, run)) {
          for (const X of ['R', 'L'] as const) {
            const f = foot(q, X);
            if (!f.st) continue;
            worstLow = Math.max(worstLow, Math.abs(f.low));
            // The part of the sole that is down: the heel while the toe is up, the toe while the heel is, in the
            // ground's frame (the body has gone `s * u` on since the strike).
            const flat = s * q.gF0;
            const slip = f.p > 1e-4 ? f.heel[0] + s * f.u - (flat - LEG.heel) : f.p < -1e-4 ? f.toe[0] + s * f.u - (flat + LEG.toe) : f.ankle[0] + s * f.u - flat;
            worstSlip = Math.max(worstSlip, Math.abs(slip));
          }
        }
        expect(worstLow, `stride ${s} run ${run}: a planted foot off the ground by`).toBeLessThan(0.004);
        expect(worstSlip, `stride ${s} run ${run}: a planted foot slid by`).toBeLessThan(0.006);
      }
    }
  });

  it('swings each foot clear of the ground, and never under it', () => {
    for (const run of [0, 1]) {
      for (const s of run ? RUNS : WALKS) {
        let low = Infinity;
        let high = 0;
        for (const q of cycle(s, run)) {
          for (const X of ['R', 'L'] as const) {
            const f = foot(q, X);
            if (f.st) continue;
            low = Math.min(low, f.low);
            high = Math.max(high, f.ankle[1]);
          }
        }
        expect(low, `stride ${s} run ${run}`).toBeGreaterThan(-0.002);
        // The ankle comes up: a hand's breadth and more walking, a foot and more running.
        expect(high - LEG.ankle, `stride ${s} run ${run}`).toBeGreaterThan(run ? 0.25 : 0.08);
      }
    }
  });

  it('keeps a foot down at every moment of a walk, and leaves the ground twice a stride at a run', () => {
    for (const s of WALKS) for (const q of cycle(s, 0)) expect(q.gStR + q.gStL, `stride ${s}`).toBeGreaterThanOrEqual(1);
    for (const s of RUNS) {
      const air = cycle(s, 1).filter((q) => q.gStR + q.gStL === 0).length / N;
      expect(air, `stride ${s}`).toBeGreaterThan(0.2);
      expect(air, `stride ${s}`).toBeLessThan(0.35);
    }
  });

  it("bends the knee as a walker's bends, and never backwards", () => {
    for (const run of [0, 1]) {
      for (const s of run ? RUNS : WALKS) {
        let swing = 0;
        let stance = 0;
        let least = Infinity;
        for (const q of cycle(s, run)) {
          for (const X of ['R', 'L'] as const) {
            const flex = -q[`gKnee${X}`];
            least = Math.min(least, flex);
            if (q[`gSt${X}`]) stance = Math.max(stance, q[`gU${X}`] < q.gSF * 0.6 ? flex : 0);
            else swing = Math.max(swing, flex);
          }
        }
        expect(least, `stride ${s} run ${run}`).toBeGreaterThanOrEqual(0);
        // A comfortable stride and longer: 50 to 80 degrees in the swing (more at a run), and a give of under 30
        // degrees under the weight.
        if (s >= 1.2) {
          expect(deg(swing), `stride ${s} run ${run}: the swing`).toBeGreaterThan(run ? 75 : 50);
          expect(deg(swing), `stride ${s} run ${run}: the swing`).toBeLessThan(run ? 125 : 82);
        }
        expect(deg(stance), `stride ${s} run ${run}: under the weight`).toBeLessThan(run ? 60 : 30);
      }
    }
  });

  it('moves every joint without a jump', () => {
    for (const run of [0, 1]) {
      for (const s of run ? RUNS : WALKS) {
        const c = cycle(s, run);
        for (const k of ['gHipR', 'gKneeR', 'gFootR', 'gHipL', 'gKneeL', 'gFootL', 'gRise', 'gTwist', 'gArmR', 'gArmL', 'gElbR', 'gElbL'] as const) {
          let jump = 0;
          for (let i = 0; i < N; i++) jump = Math.max(jump, Math.abs(c[(i + 1) % N]![k] - c[i]![k]));
          // One part in 720 of a stride: under 4 degrees for an angle (a knee at a run turns 1,000 degrees a second),
          // under 2 mm for the pelvis.
          expect(jump, `${k} at stride ${s} run ${run}`).toBeLessThan(k === 'gRise' ? 0.003 : 0.07);
        }
      }
    }
  });

  it('rides the pelvis 3 to 6 cm at a comfortable walk, never above standing, lowest as the weight changes feet', () => {
    const c = cycle(1.42, 0);
    const rise = c.map((q) => q.gRise);
    const lo = Math.min(...rise);
    const hi = Math.max(...rise);
    expect(hi).toBeLessThanOrEqual(0.0005);
    expect(hi - lo).toBeGreaterThan(0.03);
    expect(hi - lo).toBeLessThan(0.06);
    const lowest = c[rise.indexOf(lo)]!;
    // Within a twentieth of a stride of a heel's strike.
    expect(Math.min(lowest.gUR, lowest.gUL, 1 - lowest.gUR, 1 - lowest.gUL)).toBeLessThan(0.06);
    // A run: lowest in the middle of a stance, and thrown up from the toe. (The top of the flight is within a
    // centimetre of the highest of all: the push from the toe reaches it a moment before the toe leaves.)
    for (const s of RUNS) {
      const r = cycle(s, 1);
      const rr = r.map((q) => q.gRise);
      const low = r[rr.indexOf(Math.min(...rr))]!;
      expect(low.gStR + low.gStL, `stride ${s}`).toBe(1);
      const u = Math.min(low.gUR, low.gUL);
      expect(u, `stride ${s}`).toBeGreaterThan(0.08);
      expect(u, `stride ${s}`).toBeLessThan(0.24);
      const flight = Math.max(...r.filter((q) => q.gStR + q.gStL === 0).map((q) => q.gRise));
      expect(Math.max(...rr) - flight, `stride ${s}`).toBeLessThan(0.01);
      expect(Math.max(...rr) - Math.min(...rr), `stride ${s}`).toBeGreaterThan(0.035);
      expect(Math.max(...rr) - Math.min(...rr), `stride ${s}`).toBeLessThan(0.11);
      // On its toes a runner is a little taller than standing, at a short stride most.
      expect(Math.max(...rr), `stride ${s}`).toBeLessThan(0.04);
    }
  });

  it('swings the arms against the legs, the elbow bending as the hand comes forward', () => {
    for (const [s, run] of [[1.42, 0], [2.18, 1]] as const) {
      // The right heel strikes at the cycle's start: the right arm is back, the left forward; half a stride on, the other way.
      const a = gait(0, s, run);
      const b = gait(Math.PI, s, run);
      expect(a.gArmR).toBeLessThan(a.gArmL - 0.4);
      expect(b.gArmR).toBeGreaterThan(b.gArmL + 0.4);
      expect(b.gElbR).toBeGreaterThan(a.gElbR + 0.2);
      expect(a.gElbR).toBeGreaterThan(run ? 1.2 : 0.1);
      // The hips turn with the leading leg (the right's, at its strike), by under 8 degrees.
      expect(a.gTwist).toBeGreaterThan(0.04);
      expect(deg(a.gTwist)).toBeLessThan(8);
    }
  });

  it('has a longer and a quicker stride the faster the going, and a child a shorter', () => {
    const steps = (v: number, scale = 1, run = false) => (v / strideFor(v, scale, run)) * 2 * 60;
    expect(strideFor(0, 1)).toBe(0);
    expect(strideFor(1.35)).toBeGreaterThan(1.35);
    expect(strideFor(1.35)).toBeLessThan(1.5);
    expect(steps(1.1)).toBeGreaterThan(95);
    expect(steps(1.35)).toBeLessThan(120);
    expect(steps(1.6)).toBeLessThan(132);
    expect(steps(3.2, 1, true)).toBeGreaterThan(160);
    expect(steps(3.2, 1, true)).toBeLessThan(185);
    expect(strideFor(1.3, 0.68)).toBeLessThan(strideFor(1.3, 1));
    expect(strideFor(9, 1, true)).toBe(STRIDE.maxRun);
    // In the figure's own metres (the stride over the scale) no stride is longer than the legs were tested to.
    expect(strideFor(3.2, 0.6, true) / 0.6).toBeLessThanOrEqual(STRIDE.maxRun + 1e-9);
    expect(strideFor(1.6, 0.6) / 0.6).toBeLessThanOrEqual(STRIDE.maxWalk + 1e-9);
  });
});
