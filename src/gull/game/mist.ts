/**
 * Mist on the river: a low, thin layer on the water that thickens and thins as it drifts, and burns off as the morning
 * goes on. Everyone's sight is shortened in it, guards and player alike, and the scene draws it as haze (File 5; the
 * finale's weather can use it too).
 *
 * - `visibility()` is how far the scene can see over the water now (m): the far bank fades in and out.
 * - A person makes out a gull at a fraction of that (`makeOut`): a hillside shows through mist long before a bird does.
 * - The layer lies on the water, `top` metres deep: above it the air is clear, so sight along a line is judged at the
 *   line's middle height, growing from the mist's range at the top of the layer to `clear` metres `rise` higher.
 *
 * Deterministic and DOM-free: the same seed and clock give the same mist.
 */
import { noise3 } from './flight/wind';
import type { V3 } from './world';

export interface MistSpec {
  seed: number;
  /** The drawn visibility over the water at the mist's thickest and thinnest (m). */
  thick: number;
  thin: number;
  /** How long a swell of the mist takes, about (s). */
  period: number;
  /** What share of the visibility a person makes out a gull at. */
  makeOut: number;
  /** How deep the layer is over the water (m), and how much higher sight is clear again (m). */
  top: number;
  rise: number;
  /** How far a person sees above the mist (m). */
  clear: number;
  /** The mist thins away between these times (s): at `burnBy` it is at its thinnest for good. Optional. */
  burnFrom?: number;
  burnBy?: number;
}

export class Mist {
  /** Seconds of the mist's clock. */
  t = 0;

  constructor(readonly spec: MistSpec) {}

  advance(dt: number): void {
    this.t += dt;
  }

  /** How thick the mist is now, 0 (its thinnest) to 1 (its thickest). */
  thickness(t = this.t): number {
    const s = this.spec;
    const n = 0.5 + 0.5 * (0.7 * noise3(t / s.period, 0.37, 0.71, s.seed) + 0.3 * noise3(t / (s.period * 0.37), 1.9, 0.13, s.seed + 7));
    const k = Math.max(0, Math.min(1, n * 1.25 - 0.1));
    if (s.burnFrom === undefined || s.burnBy === undefined || t <= s.burnFrom) return k;
    const burn = Math.max(0, Math.min(1, (t - s.burnFrom) / Math.max(s.burnBy - s.burnFrom, 1)));
    return k * (1 - burn);
  }

  /** How far the scene can see over the water now (m). */
  visibility(t = this.t): number {
    const s = this.spec;
    return s.thin + (s.thick - s.thin) * (1 - this.thickness(t));
  }

  /** How far a person makes out a gull at a height `h` (m ODN) over water at `waterLevel` (m). */
  sightAt(h: number, waterLevel: number): number {
    const s = this.spec;
    const inMist = this.visibility() * s.makeOut;
    const above = (h - waterLevel - s.top) / s.rise;
    if (above <= 0) return inMist;
    if (above >= 1) return s.clear;
    return inMist + (s.clear - inMist) * above;
  }

  /** How far a person makes out a gull along the line from `a` to `b` (judged at its middle height). */
  sightAlong(a: V3, b: V3, waterLevel: number): number {
    return this.sightAt((a.h + b.h) / 2, waterLevel);
  }
}
