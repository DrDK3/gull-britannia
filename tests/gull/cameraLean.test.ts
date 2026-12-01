import { describe, expect, it } from 'vitest';
import { cameraBank, LEAN_MAX } from '../../src/gull/view/cameraLean';

describe('the camera leans with the bank', () => {
  it('a little, the way the gull banks, and never past its limit', () => {
    expect(cameraBank(0.6, true, false, 0.5)).toBeCloseTo(-0.15, 6);
    expect(cameraBank(-0.6, true, false, 0.5)).toBeCloseTo(0.15, 6);
    expect(Math.abs(cameraBank(1.13, true, false, 1))).toBeLessThanOrEqual(LEAN_MAX);
    // Less than the gull itself, always.
    for (const roll of [0.2, 0.6, 1.13]) expect(Math.abs(cameraBank(roll, true, false, 1))).toBeLessThan(roll);
  });

  it('not at all on the ground, with reduced motion, or with the comfort setting off', () => {
    expect(cameraBank(0.8, false, false, 1)).toBe(0);
    expect(cameraBank(0.8, true, true, 1)).toBe(0);
    expect(cameraBank(0.8, true, false, 0)).toBe(0);
  });
});
