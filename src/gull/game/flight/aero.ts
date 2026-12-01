/**
 * The gull's wing, as numbers: a drag polar built from two things a birder could measure (the best glide ratio and the
 * airspeed it is flown at) and the stall speed. DOM-free and deterministic.
 *
 * Drag, as a fraction of the gull's weight, at airspeed V and load n (lift in g):
 *
 *     D / W = a · V² · s(V) + b · n² / V²
 *
 * The first term is the air the body and wings push aside; the second is the price of lift, which is why a slow gull
 * or one in a steep turn loses speed. With a = 1 / (2 · L/D · Vbg²) and b = Vbg² / (2 · L/D) the best glide is L/D at
 * Vbg, the slowest sink is at Vbg / 3^¼, and the steady sink at any speed follows. s(V) is the gull folding its wings
 * back at speed (they do: a gull in a fast glide has half the span of one soaring), which halves the first term by
 * about 24 m/s and lets a dive's speed come back as height.
 *
 * Lift is limited by speed: n ≤ (V / Vstall)², and by what the wings can bear (maxLoad). Below the stall speed the
 * wing cannot hold the gull up; the nose drops, the speed comes back, and so does the lift.
 */
export const G = 9.8;

export interface Polar {
  /** Best lift-to-drag ratio, and the airspeed it is flown at (m/s). */
  glideRatio: number;
  bestGlideSpeed: number;
}

/** How much of the parasitic drag is left with the wings swept back at this speed (1 at gliding speeds). */
export function sweep(bestGlideSpeed: number, v: number): number {
  const lo = bestGlideSpeed * 1.1;
  const hi = 20;
  const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  return 1 - 0.75 * t * t * (3 - 2 * t);
}

/** Drag (m/s²) at airspeed v and load n; `tuck` multiplies the parasitic part (a dive with the wings folded). */
export function dragAccel(p: Polar, v: number, n: number, tuck = 1): number {
  const vb = p.bestGlideSpeed;
  const k = 0.5 / p.glideRatio;
  const vv = Math.max(v, 1.5);
  return G * ((k / (vb * vb)) * vv * vv * sweep(vb, vv) * tuck + k * vb * vb * (n * n) / (vv * vv));
}

/** The steady sink rate (m/s) of a straight glide at airspeed v. */
export function glideSink(p: Polar, v: number): number {
  return (dragAccel(p, v, 1) / G) * v;
}

/** The most lift (in g) the wings give at airspeed v. */
export function liftLimit(v: number, stallSpeed: number, maxLoad: number): number {
  const r = v / Math.max(stallSpeed, 0.5);
  return Math.min(maxLoad, r * r);
}
