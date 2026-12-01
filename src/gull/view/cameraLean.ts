/**
 * How far the camera leans with the gull's bank: a little, so that a turn is felt, never as far as the gull itself
 * (up to 65°). Nothing on the ground or afloat, nothing with reduced motion, and scaled by the comfort setting
 * (Settings, Camera and comfort: 0 is off, 1 is the most there is). The chase camera takes half of this.
 *
 * `roll` is the gull's bank (rad, positive with the right wing down); the result turns the camera's up vector about the
 * view's heading, positive to the left, as the scene uses it.
 */
export const LEAN_PER_ROLL = 0.5;
export const LEAN_MAX = 0.5;

export function cameraBank(roll: number, airborne: boolean, reduced: boolean, lean: number): number {
  if (reduced || !airborne || !(lean > 0)) return 0;
  return Math.max(-LEAN_MAX, Math.min(LEAN_MAX, -roll * LEAN_PER_ROLL * Math.min(1, lean)));
}
