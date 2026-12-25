/**
 * The buildings that were something else in June 1967 (agent was67; docs/1967/was67.md, the rows of
 * docs/1967/buildings-record.md). On the real map data without a browser: what is out, what is back, what is drawn on
 * today's outline in place of today's building, and that no number moves.
 */
import { describe, expect, it } from 'vitest';
import { inside } from '../../src/render/layout67/plan';
import { realTownData } from '../fabric/realData';

const t = realTownData();
const B = t.features.buildings;
const at = (e: number, n: number) => B.filter((b) => inside(b.r, e, n));
const byK = (k: number) => B.find((b) => b.k === k);

describe('buildings that were something else in 1967', () => {
  it('R-16: puts back the house on the hill at Kingswear beside its neighbours of the sheet of about 1960', () => {
    expect(at(340.8, 134.8)).toHaveLength(1);
    // Its neighbours in the row keep their numbers.
    for (const k of [3658, 3673, 3745]) expect(byK(k), `${k}`).toBeDefined();
    // (The record gives its place in today's list, 3754; its number is 3665, the gap it left.)
    expect(at(340.8, 134.8)[0]!.k).toBe(3665);
  });
});
