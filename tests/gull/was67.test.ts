/**
 * The buildings that were something else in June 1967 (agent was67; docs/1967/was67.md, the rows of
 * docs/1967/buildings-record.md). On the real map data without a browser: what is out, what is back, what is drawn on
 * today's outline in place of today's building, and that no number moves.
 */
import { describe, expect, it } from 'vitest';
import { inside, kingswearParts } from '../../src/render/layout67/plan';
import { planDressing } from '../../src/render/dressing/plan';
import { FARM, GARAGE, HALL, HALL_SIZE, RECAST_1967, SCHOOL, STORE, at as framed, type Frame } from '../../src/render/layout67/was67';
import { PUMPS } from '../../src/render/layout67/was67Kit';
import { dressingInput, realTownData } from '../fabric/realData';
import { street } from './moverPlans';

type P = readonly [number, number];

const t = realTownData();
const B = t.features.buildings;
const at = (e: number, n: number) => B.filter((b) => inside(b.r, e, n));
const byK = (k: number) => B.find((b) => b.k === k);

/** The share of a ring's own area that lies in another (on a half-metre grid). */
function shareInside(ring: readonly (readonly [number, number])[], outer: readonly (readonly [number, number])[]): number {
  const [es, ns] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  let all = 0;
  let inn = 0;
  for (let e = Math.min(...es) + 0.25; e < Math.max(...es); e += 0.5) {
    for (let n = Math.min(...ns) + 0.25; n < Math.max(...ns); n += 0.5) {
      if (!inside(ring, e, n)) continue;
      all++;
      if (inside(outer, e, n)) inn++;
    }
  }
  return inn / Math.max(1, all);
}

describe('buildings that were something else in 1967', () => {
  it('R-16: puts back the house on the hill at Kingswear beside its neighbours of the sheet of about 1960', () => {
    expect(at(340.8, 134.8)).toHaveLength(1);
    // Its neighbours in the row keep their numbers.
    for (const k of [3658, 3673, 3745]) expect(byK(k), `${k}`).toBeDefined();
    // (The record gives its place in today's list, 3754; its number is 3665, the gap it left.)
    expect(at(340.8, 134.8)[0]!.k).toBe(3665);
  });

  it('R-61 to R-63: draws no house of Kingswear where the sheet has garden, and leaves their neighbours', () => {
    // The six by the river (File 5 passes them), ten up the hill, and a garage.
    for (const k of [3761, 3763, 3757, 3781, 3774, 3480, 3740, 3716, 3729, 3679, 3713, 3714, 3708, 3674, 3703, 3791, 3503]) expect(byK(k), `${k}`).toBeUndefined();
    for (const [e, n] of [[262, 28.9], [260.4, -10.6], [283, 107.1], [215.8, -105.2], [226.2, -144.7], [134.8, -116.4], [65.5, -23.9]] as const) expect(at(e, n), `${e}, ${n}`).toHaveLength(0);
    // Under the sheet's lettering, and so left; and the garage against the old wall (tests/gull/kingswear7.test.ts).
    for (const k of [3695, 3701, 3702, 3705, 3678, 3471]) expect(byK(k), `${k}`).toBeDefined();
  });

  it("gives the hall by the Flavel church the last number of all, so that Sandquay's keep theirs", () => {
    expect(B.at(-1)!.k).toBe(5330);
    expect(new Set(B.map((b) => b.k)).size).toBe(B.length);
  });
});

describe('outlines recast as what stood on them (src/render/layout67/was67.ts)', () => {
  it('finds each by its point and its number, one building each, drawn as its ranges inside its own outline', () => {
    for (const x of RECAST_1967) {
      const found = at(x.at[0], x.at[1]);
      expect(found.map((b) => b.k), x.row).toEqual([x.k]);
      const b = found[0]!;
      expect(b.s, x.row).toBe('f');
      const parts = kingswearParts(b)!;
      expect(parts, x.row).toHaveLength(x.parts.length);
      for (const [i, p] of parts.entries()) {
        const share = shareInside(p.r, b.r);
        // (The sheet has Kingswear Park a few metres west of today's outline.)
        expect(share, `${x.row}, range ${i}`).toBeGreaterThan(x.row === 'R-65' ? 0.75 : 0.96);
        const half = x.parts[i]!.w / 2;
        const pitch = (Math.atan2(p.t - p.e, half) * 180) / Math.PI;
        expect(pitch, x.row).toBeGreaterThan(17);
        expect(pitch, x.row).toBeLessThan(46);
        // No higher than a storey over what it stands for.
        expect(p.t, `${x.row}, range ${i}`).toBeLessThan(b.t + 4.5);
      }
    }
  });

  it('has nobody standing in what is solid of them, and no route through it, on both presets', () => {
    // The hall, which is on open ground today; the farmhouse's porch; the petrol pumps; the store's and the school's yard walls.
    const line = (f: Frame, a: P, b: P): P[] => Array.from({ length: 30 }, (_, i) => framed(f, a[0] + ((b[0] - a[0]) * i) / 29, a[1] + ((b[1] - a[1]) * i) / 29));
    const solid: { what: string; p: P; r: number }[] = [
      ...PUMPS.map(([x, y]) => ({ what: 'a pump', p: framed(GARAGE, x, y), r: 1.0 })),
      { what: 'the porch', p: framed(FARM, 5, 0.1), r: 1.4 },
      ...line(STORE, [24.4, 9], [24.4, 28.6]).map((p) => ({ what: "the store's yard wall", p, r: 0.4 })),
      ...line(SCHOOL, [0.3, 0.1], [20, 0.1]).map((p) => ({ what: "the school's yard wall", p, r: 0.4 })),
      ...[0.6, 2.4, 4.5, 6.6, HALL_SIZE.w - 0.6].flatMap((y) => line(HALL, [0.6, y], [HALL_SIZE.l - 0.6, y])).map((p) => ({ what: 'the hall', p, r: 1.1 })),
    ];
    for (const d of ['high', 'low'] as const) {
      const s = street(d);
      const check = (e: number, n: number, who: string) => {
        for (const x of solid) if (Math.abs(x.p[0] - e) < x.r && Math.hypot(x.p[0] - e, x.p[1] - n) < x.r) throw new Error(`${d}: ${who} in ${x.what} at ${e.toFixed(1)}, ${n.toFixed(1)}`);
      };
      for (const [e, n] of s.standingNow()) check(e, n, 'someone stands');
      for (let k = 0; k < 4000; k++) {
        const len = s.routeLength(k);
        if (!(len > 0)) continue;
        for (let x = 0; x <= len; x += 0.4) {
          const p = s.routeAt(k, x);
          check(p.e, p.n, 'a route goes');
        }
      }
    }
  }, 60_000);

  it("keeps the festival's banner on the store's wall, under its eaves and over its doors", () => {
    const b = planDressing(dressingInput(t)).pieces.find((p) => p.kind === 'banner' && p.face === 'banner-festival')!;
    const store = kingswearParts(byK(3092)!)![0]!;
    expect(b.h).toBeLessThan(store.e);
    expect(b.h - 2.8).toBeGreaterThan(store.b + 2.85 + 0.3);
  });
});
