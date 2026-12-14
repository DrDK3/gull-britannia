/**
 * The Boat Float as its plan of 1967 has it (the lead; owner, 14 Dec 2026: "The boat float is not drawn correctly -
 * please ensure this is historically accurate"): four straight walls of a trapezoid among the town's quay walls, the
 * quays level and the basin cut to the mud, a slip down the east side from the north-east corner, steps on the west
 * wall, the bridge's opening short of both, and nothing of the street in the water. docs/1967/landmarks-audit.md §18.
 */
import { describe, expect, it } from 'vitest';
import { Boatfloat } from '../../src/render/boatfloat';
import {
  BOATFLOAT_BRIDGE,
  BOATFLOAT_FLOOR_ODN,
  BOATFLOAT_RIM,
  BOATFLOAT_SLIP,
  BOATFLOAT_STEPS,
  BOATFLOAT_WALLS,
  boatfloatDepth,
  boatfloatKeepClear,
  boatfloatQuays,
  boatfloatStoneAt,
  floatWall,
  hasBoatFloat,
  onFloatWall,
  slipHeight,
  stepsHeight,
} from '../../src/render/boatfloatPlan';
import { FLOAT_BAYS, LISTED } from '../../src/render/period/street';
import { hullSamples, hullsOverlap } from '../../src/gull/view/river1967';
import { ANNEX_A, M3 } from '../../src/gull/game/m3';
import { feetInput, realTownData } from '../fabric/realData';
import { streetOf } from './sceneryPlans';

const R = realTownData();
const drawn = feetInput(R).feetAt;

describe('the Boat Float of 1967', () => {
  it('is a trapezoid of four straight walls, wider at its north end, on the old sheets\' corners', () => {
    const len = (side: 'north' | 'east' | 'south' | 'west') => floatWall(side).len;
    expect(len('north')).toBeGreaterThan(58);
    expect(len('north')).toBeLessThan(62);
    expect(len('south')).toBeGreaterThan(38);
    expect(len('south')).toBeLessThan(41);
    expect(len('north') - len('south')).toBeGreaterThan(18);
    // The corners as measured from the 1:2,500 sheet of about 1904 and the six-inch sheet of about 1960 (to 2.5 m).
    const sheet = [[-346, 414], [-287, 427], [-293, 364], [-332, 360]];
    BOATFLOAT_RIM.forEach((c, k) => expect(Math.hypot(c[0] - sheet[k]![0]!, c[1] - sheet[k]![1]!), `corner ${k}`).toBeLessThan(2.5));
    // Convex, the water on the right of each wall: the middle is inside all four.
    expect(boatfloatDepth(-315, 392)).toBeGreaterThan(15);
  });

  it('has its walls among the town\'s quay walls, and none of the contour\'s rule beside them', () => {
    expect(hasBoatFloat(R.quays)).toBe(true);
    const own = new Set(boatfloatQuays().map((w) => JSON.stringify(w.line)));
    for (const q of R.quays) {
      if (own.has(JSON.stringify(q.line))) continue;
      for (const [e, n] of q.line) expect(boatfloatDepth(e, n), `a rule's wall at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeLessThan(-6);
    }
  });

  it('is drawn with level quays up to every wall and mud inside them, the corners square', () => {
    for (const w of BOATFLOAT_WALLS) {
      for (let s = -4; s <= w.len + 4; s += 0.5) {
        for (let o = 0.2; o <= 5; o += 0.4) {
          const [e, n] = onFloatWall(w, s, -o);
          if (boatfloatDepth(e, n) > -0.2) continue;
          expect(drawn(e, n), `${w.side} quay at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeGreaterThan(w.top - 0.6);
        }
      }
    }
    let lowest = Infinity;
    for (let n = 356; n <= 430; n += 0.5) {
      for (let e = -350; e <= -286; e += 0.5) {
        const d = boatfloatDepth(e, n);
        if (d < 0.3) continue;
        const h = drawn(e, n);
        expect(h, `the bed at ${e}, ${n}, ${d.toFixed(1)} m inside`).toBeLessThanOrEqual(BOATFLOAT_FLOOR_ODN + 0.05);
        lowest = Math.min(lowest, h);
      }
    }
    // The survey's floor in the middle is kept (File 3's mud).
    expect(lowest).toBeLessThan(-1.2);
    expect(lowest).toBeGreaterThan(-2);
  });

  it('has the slip down the east side from the north-east corner, ending short of the bridge', () => {
    const S = BOATFLOAT_SLIP;
    expect(slipHeight(S.s0)).toBeCloseTo(floatWall('north').top, 5);
    expect(slipHeight(S.s1)).toBeCloseTo(BOATFLOAT_FLOOR_ODN, 5);
    const oneIn = (S.s1 - S.s0) / (S.top - S.foot);
    expect(oneIn).toBeGreaterThan(5);
    expect(oneIn).toBeLessThan(8);
    expect(S.s1 + 0.5).toBeLessThan(BOATFLOAT_BRIDGE.s - BOATFLOAT_BRIDGE.span / 2);
    // The bridge's opening is where the survey's river wall is notched, and inside the east wall's length.
    const [, bn] = onFloatWall(floatWall('east'), BOATFLOAT_BRIDGE.s);
    expect(Math.abs(bn - BOATFLOAT_BRIDGE.river[1])).toBeLessThan(1);
    expect(boatfloatStoneAt(...onFloatWall(floatWall('east'), 10, 1.5))).toBe(true);
  });

  it('has the steps on the west wall, a landing at the quay and a flight to the mud, by the listed lamp', () => {
    const T = BOATFLOAT_STEPS;
    const W = floatWall('west');
    expect(stepsHeight(T.landing + 0.5)).toBeCloseTo(W.top, 5);
    expect(stepsHeight(T.s0 - 0.1)).toBeUndefined();
    const riser = (W.top - BOATFLOAT_FLOOR_ODN) / T.risers;
    const going = (T.landing - T.s0) / T.risers;
    expect(riser).toBeLessThan(0.22);
    expect(going).toBeGreaterThan(0.25);
    // Down all the way: each tread a riser under the last, the lowest at the mud.
    let last = W.top;
    for (let k = 0; k < T.risers; k++) {
      const h = stepsHeight(T.landing - (k + 0.5) * going)!;
      expect(last - h).toBeCloseTo(riser, 5);
      last = h;
    }
    expect(last).toBeCloseTo(BOATFLOAT_FLOOR_ODN, 5);
    // The list has a lamp post "1 m west of its steps": the landing's head is within 3 m of it.
    const lamp = LISTED.filter((p) => p.id === 'lampFloat').map((p) => Math.hypot(p.e - onFloatWall(W, (T.landing + T.s1) / 2)[0], p.n - onFloatWall(W, (T.landing + T.s1) / 2)[1]));
    expect(Math.min(...lamp)).toBeLessThan(3);
    expect(boatfloatStoneAt(...onFloatWall(W, T.landing - 2, 0.8))).toBe(true);
    expect(boatfloatStoneAt(-315, 392)).toBe(false);
  });

  it('lays its small boats inside the walls, clear of the slip, the steps, the bridge and File 3\'s rows', () => {
    const boats = new Boatfloat(R.quays, drawn).footprints();
    expect(boats.length).toBeGreaterThan(40);
    const clear = boatfloatKeepClear();
    for (const b of boats) {
      for (const [e, n] of hullSamples(b)) expect(boatfloatDepth(e, n), `${b.id} in a wall`).toBeGreaterThan(0.2);
      for (const c of clear) expect(hullsOverlap(b, c), `${b.id} on the ${c.id}`).toBe(false);
      for (const a of ANNEX_A) expect(Math.hypot(a.e - b.e, a.n - b.n), `${b.id} and ${a.name}`).toBeGreaterThan(3);
    }
    // Along all four walls.
    for (const w of BOATFLOAT_WALLS) {
      const along = boats.filter((b) => (b.e - w.a[0]) * w.re + (b.n - w.a[1]) * w.rn < 5);
      expect(along.length, `${w.side} wall`).toBeGreaterThan(3);
    }
  });

  it('has nobody and nothing of the street in the basin, and cars at The Quay\'s rail, on both presets', () => {
    for (const detail of ['high', 'low'] as const) {
      const s = streetOf(detail);
      for (const [e, n] of s.standingNow()) expect(boatfloatDepth(e, n), `${detail}: someone at ${e.toFixed(1)}, ${n.toFixed(1)}`).toBeLessThan(-0.5);
      for (const p of s.parkedRest) expect(boatfloatDepth(p.e, p.n), `${detail}: a ${p.id} at ${p.e.toFixed(1)}, ${p.n.toFixed(1)}`).toBeLessThan(-1.5);
      for (const p of s.plan.furniture) expect(boatfloatDepth(p.e, p.n), `${detail}: a ${p.id}`).toBeLessThan(-0.8);
      // The bays along the west wall, noses to the basin, south of the steps; each stands level on the quay.
      const W = floatWall('west');
      const bays = s.parkedRest.filter((p) => {
        const along = (p.e - W.a[0]) * W.ue + (p.n - W.a[1]) * W.un;
        const out = -((p.e - W.a[0]) * W.re + (p.n - W.a[1]) * W.rn);
        return Math.abs(out - FLOAT_BAYS.back) < 0.3 && along > 0 && along < BOATFLOAT_STEPS.s0;
      });
      expect(bays.length, `${detail}: cars at the rail`).toBeGreaterThanOrEqual(5);
      for (const p of bays) expect(p.off, `${detail}: a ${p.id} at the rail`).toBeLessThan(0.1);
    }
  });

  it('keeps File 3 where it was: her post on the Embankment\'s quay, the twelve boats on the mud', () => {
    for (const p of [M3.post, M3.bollard, M3.edge, M3.lamp]) {
      expect(boatfloatDepth(p.e, p.n)).toBeLessThan(-0.8);
      expect(drawn(p.e, p.n)).toBeGreaterThan(2.8);
    }
    for (const a of ANNEX_A) {
      expect(boatfloatDepth(a.e, a.n), a.name).toBeGreaterThan(8);
      expect(drawn(a.e, a.n), a.name).toBeLessThan(-0.6);
    }
    expect(M3.float.eMax).toBeLessThan(-292);
  });
});
