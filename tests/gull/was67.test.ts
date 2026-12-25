/**
 * The buildings that were something else in June 1967 (agent was67; docs/1967/was67.md, the rows of
 * docs/1967/buildings-record.md). On the real map data without a browser: what is out, what is back, what is drawn on
 * today's outline in place of today's building, and that no number moves.
 */
import { describe, expect, it } from 'vitest';
import { inside, kingswearParts } from '../../src/render/layout67/plan';
import { planDressing } from '../../src/render/dressing/plan';
import { RECAST_1967 } from '../../src/render/layout67/was67';
import { dressingInput, realTownData } from '../fabric/realData';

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

  it("keeps the festival's banner on the store's wall, under its eaves and over its doors", () => {
    const b = planDressing(dressingInput(t)).pieces.find((p) => p.kind === 'banner' && p.face === 'banner-festival')!;
    const store = kingswearParts(byK(3092)!)![0]!;
    expect(b.h).toBeLessThan(store.e);
    expect(b.h - 2.8).toBeGreaterThan(store.b + 2.85 + 0.3);
  });
});
