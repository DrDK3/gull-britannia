/**
 * Agent manner (owner, 28 December 2026: "Please improve people animations, I need them to be more varied and natural"):
 * everybody's own walk (src/render/manner.ts) keeps the promises the one walk made (tests/gull/gait.test.ts): a planted
 * foot stays where it is, a swinging one clears the ground, no knee bends backwards and no joint jumps.
 */
import { describe, expect, it } from 'vitest';
import { answerInto, shaderArms } from '../../src/render/answers';
import { Footwork, stepped } from '../../src/render/footwork';
import { Gaze } from '../../src/render/gaze';
import { ACT } from '../../src/render/people';
import { bearing, figureOf } from './drawnFigure';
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
      expect(least).toBeGreaterThan(0.75);
      expect(sum).toBeGreaterThan(4);
    }
  });

  it('is the same person’s every time', () => {
    for (const w of TOWN.slice(0, 40)) expect(mannerOf({ ...w })).toEqual(mannerOf(w));
  });
});

describe('feet that stay where they are put', () => {
  /** A walk on the level: `plan` gives the pace and how fast they turn; what the bearing foot slid, by the whole and at worst. */
  const walk = (plan: (t: number) => { v: number; w: number }, who: number, scale: number, seconds: number, calm = false) => {
    const f = new Footwork();
    f.room(1, () => who);
    const out = new Float32Array(16);
    const w = { manner: mannerOf({ key: who * 7919 + 13, look: who % 3, child: scale < 0.8, old: who % 5 === 4 }), scale, running: false, pace: plan(0).v, near: true, calm, left: who % 2 === 1 };
    let [e, n, yaw] = [0, 0, 0.7];
    let was: ReturnType<typeof figureOf> | undefined;
    const said = { slid: 0, worst: 0, jump: 0, apart: 0 };
    let had: number[] = [];
    for (let k = 0; k < seconds * 60; k++) {
      const p = plan(k / 60);
      yaw += p.w / 60;
      e += (Math.sin(yaw) * p.v) / 60;
      n += (Math.cos(yaw) * p.v) / 60;
      f.next();
      f.step(0, e, n, 0, yaw, w, 1 / 60, out, 0);
      const feet = figureOf(out, 0, { footR: stepped.right, footL: stepped.left, footPlaces: stepped.places }, e, n, 0, stepped.yaw, scale);
      if (was) {
        const s = bearing(was, feet);
        said.slid += s;
        said.worst = Math.max(said.worst, s);
        for (const j of JOINTS) said.jump = Math.max(said.jump, Math.abs(out[j]! - had[j]!));
      }
      was = feet;
      had = [...out];
      said.apart = Math.hypot(feet[0].heel[0] - feet[1].heel[0], feet[0].heel[1] - feet[1].heel[1]);
    }
    said.slid /= seconds;
    return said;
  };
  const all = (plan: (t: number) => { v: number; w: number }, seconds = 8) => {
    const worst = { slid: 0, worst: 0, jump: 0, apart: 0 };
    for (let i = 0; i < 15; i++) {
      const x = walk(plan, i, [1, 0.94, 0.68][i % 3]!, seconds);
      for (const k of ['slid', 'worst', 'jump', 'apart'] as const) worst[k] = Math.max(worst[k], x[k]);
    }
    return worst;
  };

  it('straight on at any pace, not a millimetre in a frame', () => {
    const x = all((t) => ({ v: 1.2 + 0.35 * Math.sin(t), w: 0 }));
    expect(x.worst).toBeLessThan(0.001);
    expect(x.jump).toBeLessThan(0.45);
  });

  it('setting off and pulling up, not a centimetre in all, and the feet end beside each other', () => {
    const x = all((t) => ({ v: t < 1 || t > 4 ? 0 : 1.3, w: 0 }), 6.5);
    expect(x.slid * 6.5).toBeLessThan(0.03);
    expect(x.worst).toBeLessThan(0.006);
    expect(x.jump).toBeLessThan(0.5);
    expect(x.apart).toBeLessThan(0.32);
  });

  it('turning about on the spot and going back, in steps', () => {
    const x = all((t) => ({ v: t > 2 && t < 2.8 ? 0 : 1.3, w: t > 2 && t < 2.785 ? 4 : 0 }), 6);
    // It went round with them before: some 0.8 m a second of turning.
    expect(x.slid * 6).toBeLessThan(0.05);
    expect(x.jump).toBeLessThan(0.7);
  });

  it('in a hurry, no leg is left behind: past a walking pace they run', () => {
    for (const speed of [1.8, 2.4, 3.2]) {
      const f = new Footwork();
      f.room(1, () => 1);
      const out = new Float32Array(16);
      let far = 0;
      for (let i = 0; i < 300; i++) {
        f.next();
        f.step(0, (i * speed) / 60, 0, 0, Math.PI / 2, { manner: mannerOf({ key: 7, look: 0 }), scale: 1, running: false, pace: 0, near: true, calm: false }, 1 / 60, out, 0);
        far = Math.min(far, out[G.hipR]!, out[G.hipL]!);
      }
      expect(far, `${speed} m/s`).toBeGreaterThan(-0.8);
    }
  });
  it('round a corner', () => {
    const x = all((t) => ({ v: 1.3, w: t > 2 && t < 2.5 ? 3 : 0 }), 6);
    expect(x.slid * 6).toBeLessThan(0.1);
    expect(x.worst).toBeLessThan(0.02);
  });

  it('under reduced motion they walk still, and their feet are kept', () => {
    const x = walk(() => ({ v: 1.3, w: 0 }), 3, 1, 5, true);
    expect(x.worst).toBeLessThan(0.001);
    expect(x.jump).toBeGreaterThan(0.05);
  });
});

describe('eyes and answers', () => {
  it('a walker looks about by their own clock, and not at all under reduced motion', () => {
    const turns = (calm: boolean, k: number) => {
      const g = new Gaze();
      g.room(4);
      let off = 0;
      let most = 0;
      let was = 0;
      for (let i = 0; i < 60 * 60; i++) {
        g.next();
        const f = g.look(k, k * 7919 + 5, 0, i * 0.02, 0, 0, 0, 1, i / 60, 1 / 60, calm);
        if (Math.abs(f.yaw) > 0.25) off++;
        most = Math.max(most, Math.abs(f.yaw - was));
        was = f.yaw;
      }
      return { off: off / 3600, most };
    };
    const shares = [0, 1, 2, 3].map((k) => turns(false, k));
    for (const s of shares) {
      expect(s.off).toBeGreaterThan(0.02);
      expect(s.off).toBeLessThan(0.45);
      expect(s.most).toBeLessThan(0.16);
    }
    expect(turns(true, 0)).toEqual({ off: 0, most: 0 });
  });

  it('two people shooing the same gull are two people, and each begins from nothing', () => {
    const a = new Float64Array(8);
    const b = new Float64Array(8);
    for (const act of [ACT.wave, ACT.throw, ACT.kick, ACT.offer, ACT.point] as const) {
      let same = 0;
      for (let i = 0; i < 20; i++) {
        answerInto(a, i, act, 0, 3, 0.3, false);
        for (const x of a) expect(Math.abs(x)).toBeLessThan(0.001);
        let d = 0;
        for (let q = 0; q <= 20; q++) {
          answerInto(a, i, act, q / 20, q / 8, 0.3, false);
          answerInto(b, i + 100, act, q / 20, q / 8, 0.3, false);
          d += a.reduce((s, x, j) => s + Math.abs(x - b[j]!), 0) / 21;
        }
        if (d < 0.08) same++;
      }
      expect(same, `act ${act}`).toBeLessThan(5);
    }
  });

  it('a salute is as drilled', () => {
    const a = new Float64Array(8);
    for (const q of [0.2, 0.5, 0.9]) {
      answerInto(a, 9, ACT.salute, q, 1, 0.4, false);
      expect([a[0], a[1], a[2], a[3]]).toEqual(shaderArms(ACT.salute, q, 1, 0.4, [0, 0, 0, 0]));
    }
  });
});
