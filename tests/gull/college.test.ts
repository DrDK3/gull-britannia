/**
 * The Britannia Royal Naval College (the lead, O-22): the data's one flat-topped outline drawn as its ranges under
 * pitched slate, the chapel among them; the stone fronts on whole walls of those ranges, so that the stone's bays are
 * the wall's own; the terrace's wall and the stair where the map has its ways. On the real map data, no browser.
 */
import { describe, expect, it } from 'vitest';
import { COLLEGE, collegeAt, inside, kingswearParts } from '../../src/render/layout67/plan';
import { ENTRANCE, RANGE, STAIR, TERRACE, collegeFronts } from '../../src/render/landmarks67/college';
import { BAY_WIDE, baysFor } from '../../src/render/fabric/bays';
import { realTownData } from '../fabric/realData';

const t = realTownData();
const college = t.features.buildings.filter((b) => inside(b.r, COLLEGE.at[0], COLLEGE.at[1]));
/** The College's frame: u along its river front, v back from it. */
const uv = (e: number, n: number): [number, number] => {
  const de = e + 693.0;
  const dn = n - 949.1;
  return [de * 0.7733 + dn * 0.634, -de * 0.634 + dn * 0.7733];
};

describe('the College as its ranges (O-22)', () => {
  it('is one outline of the data, drawn as pitched ranges inside it', () => {
    expect(college.map((b) => b.k)).toEqual([COLLEGE.k]);
    const b = college[0]!;
    expect(b.s).toBe('f');
    const parts = kingswearParts(b)!;
    expect(parts).toHaveLength(COLLEGE.parts.length);
    for (const [i, p] of parts.entries()) {
      // Each range lies in the outline (the outline is a degree or two askew of square in places).
      let all = 0;
      let inn = 0;
      const es = p.r.map((q) => q[0]);
      const ns = p.r.map((q) => q[1]);
      for (let e = Math.min(...es); e <= Math.max(...es); e += 0.5) {
        for (let n = Math.min(...ns); n <= Math.max(...ns); n += 0.5) {
          if (!inside(p.r, e, n)) continue;
          all++;
          if (inside(b.r, e, n)) inn++;
        }
      }
      expect(inn / all, `range ${i} in the outline`).toBeGreaterThan(0.86);
      // A roof, not a flat: slate between 25 and 52 degrees (the chapel's is the steep one).
      expect(p.t - p.e, `range ${i}`).toBeGreaterThan(2);
      const half = Math.min(...[0, 1].map((k) => Math.hypot(p.r[k + 1]![0] - p.r[k]![0], p.r[k + 1]![1] - p.r[k]![1]))) / 2;
      const pitch = (Math.atan2(p.t - p.e, half) * 180) / Math.PI;
      expect(pitch, `range ${i}`).toBeGreaterThan(25);
      expect(pitch, `range ${i}`).toBeLessThan(52);
      // No ridge above the clock tower's shoulders (the data's top is 73 m; the tower goes to 86 m).
      expect(p.t, `range ${i}`).toBeLessThan(b.t + 9.5);
      expect(p.e - p.b, `range ${i}: a storey and more of wall`).toBeGreaterThan(6);
    }
  });

  it('covers the outline, and leaves its courts open', () => {
    const b = college[0]!;
    const parts = kingswearParts(b)!;
    const es = b.r.map((q) => q[0]);
    const ns = b.r.map((q) => q[1]);
    let inOutline = 0;
    let covered = 0;
    let inParts = 0;
    let stray = 0;
    for (let e = Math.min(...es); e <= Math.max(...es); e += 1) {
      for (let n = Math.min(...ns); n <= Math.max(...ns); n += 1) {
        const o = inside(b.r, e, n);
        const p = parts.some((q) => inside(q.r, e, n));
        if (o) inOutline++;
        if (o && p) covered++;
        if (p) inParts++;
        if (p && !o) stray++;
      }
    }
    console.log(`the College: ${parts.length} ranges cover ${((100 * covered) / inOutline).toFixed(0)} % of the outline; ${((100 * stray) / inParts).toFixed(1)} % of the ranges is outside it`);
    expect(covered / inOutline).toBeGreaterThan(0.9);
    expect(stray / inParts).toBeLessThan(0.06);
  });

  it('hangs its stone on whole walls of its ranges, so the stone piers stand between the wall’s own windows', () => {
    const parts = kingswearParts(college[0]!)!;
    const near = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
    for (const [i, f] of collegeFronts().entries()) {
      const wall = parts.some((p) => p.r.some((q, k) => {
        const r = p.r[(k + 1) % p.r.length]!;
        return (near(q, f.a) && near(r, f.b)) || (near(q, f.b) && near(r, f.a));
      }));
      expect(wall, `front ${i}`).toBe(true);
      const len = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
      expect(f.from ?? 0).toBeGreaterThanOrEqual(0);
      expect(f.to ?? len).toBeLessThanOrEqual(len + 0.01);
    }
    // The entrance is the front's middle range, and the three ranges of the front are one roof.
    const [w, c, e] = [RANGE.west, RANGE.centre, RANGE.east].map((i) => parts[i]!);
    expect(new Set([w!.e, c!.e, e!.e]).size).toBe(1);
    expect(w!.t).toBe(e!.t);
    expect(Math.abs(c!.t - w!.t)).toBeLessThan(0.7);
    const [u0] = uv(...collegeAt(ENTRANCE.u0, 0));
    const [u1] = uv(...collegeAt(ENTRANCE.u1, 0));
    expect((u0 + u1) / 2).toBeCloseTo(75, 1);
    expect(ENTRANCE.bays % 2).toBe(1);
    // The list entry's count: a main range of 37 bays, five of them the entrance block's. The walls' own bays (the
    // wall shader's, for this style) give it, and each range has three storeys to its eaves.
    const fronts = collegeFronts().slice(0, 3);
    const bays = fronts.map((f) => baysFor(Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), BAY_WIDE).n);
    expect(bays).toEqual([16, 5, 16]);
    expect(bays[1]).toBe(ENTRANCE.bays);
    for (const i of [RANGE.west, RANGE.centre, RANGE.east]) {
      expect(parts[i]!.f).toBe(3);
      expect((parts[i]!.e - parts[i]!.b) / 3).toBeGreaterThan(4.2);
    }
    // The middle breaks forward of the wings, so no straight front has two grids (tests/fabric/facadeAudit.test.ts).
    expect(ENTRANCE.out).toBeGreaterThan(0.45);
  });

  it('carries the terrace out level from the drive to a wall that stands a storey over the parade ground', () => {
    const T = TERRACE;
    const S = STAIR;
    let low = Infinity;
    let worst = 0;
    for (let u = T.u0 + 2; u <= T.u1 - 2; u += 2) {
      if (Math.abs(u - S.mid) < S.half + 2) continue;
      // Level with the ground at its back, where the drive runs.
      const back = t.groundAt(...collegeAt(u, -(T.back - 0.6)));
      worst = Math.max(worst, Math.abs(back - T.top));
      // And at the wall's foot the parade ground is well below.
      if (u > T.u0 + 8 && u < T.u1 - 6) low = Math.min(low, T.top - t.groundAt(...collegeAt(u, -(T.wall + 1))));
      // The fill is never under the ground it covers by much: nothing of the bank shows through the paving.
      for (let out = T.back + 0.5; out < T.wall; out += 1) expect(t.groundAt(...collegeAt(u, -out)), `u ${u} out ${out}`).toBeLessThan(T.top + 0.15);
    }
    console.log(`the terrace: within ${worst.toFixed(2)} m of the ground at its back; its wall stands ${low.toFixed(2)} m and more over the parade ground`);
    expect(worst).toBeLessThan(0.75);
    // handoff: (roads) 2.8 before: the footpath along the parade ground now lies on its own bench, a few centimetres up.
    expect(low).toBeGreaterThan(2.75);
    expect(T.show).toBeGreaterThan(T.foot);
  });

  it('has the stair where the map has its three ways', () => {
    const S = STAIR;
    const steps = t.roads.roads.filter((r) => r.c === 'x' && r.l.some((p) => {
      const [u, v] = uv(p[0], p[1]);
      return Math.abs(u - S.mid) < 12 && v < -8 && v > -32;
    }));
    expect(steps.length).toBe(3);
    for (const r of steps) {
      for (const p of r.l) {
        const [u, v] = uv(p[0], p[1]);
        const out = -v;
        const lower = out > S.landing + 2;
        // An upper way runs down one of the two flights; the lower way down the middle of the broad flight.
        if (lower) expect(Math.abs(u - S.mid), `lower way at out ${out.toFixed(1)}`).toBeLessThan(S.lower / 2 - 1.5);
        else expect(Math.abs(Math.abs(u - S.mid) - (S.half - S.flight / 2)), `upper way at out ${out.toFixed(1)}`).toBeLessThan(S.flight / 2 - 1.2);
        expect(out).toBeLessThan(S.front + S.lowerSteps * S.going + 0.8);
      }
    }
    // No tread higher than a step, and the foot of the stair is at the parade ground.
    expect((TERRACE.top - S.level) / S.upperSteps).toBeLessThan(0.19);
    expect((S.level - S.foot) / S.lowerSteps).toBeLessThan(0.19);
    const foot = t.groundAt(...collegeAt(S.mid, -(S.front + S.lowerSteps * S.going + 0.5)));
    expect(Math.abs(foot - S.foot)).toBeLessThan(0.3);
  });
});
