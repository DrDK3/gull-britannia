/** Gravity on a drop (m/s²): more than g, for a brisk, readable fall (the game has always used this). */
export const POOP_GRAVITY = 14;
/** How hard the wind pushes a drop along (1/s): 0.3 drifts a drop from 12 m about a metre in a 9-knot breeze. */
export const DROP_WIND_PUSH = 0.3;
/**
 * One step of a falling drop from `p` with velocity `v`, for `dt` seconds; `ahead` is how far in the future this step
 * is (s), for a prediction of the gusts. Returns the new position and velocity. Exact for a steady push, so a coarse
 * step (the prediction's) and the mission's fine one agree.
 */
export function dropStep(air, p, v, dt, ahead = 0) {
    const w = air.wind(p.e, p.n, p.h, ahead);
    const k = DROP_WIND_PUSH * dt;
    const nv = { e: v.e + w.e * k, n: v.n + w.n * k, h: v.h + w.h * k - POOP_GRAVITY * dt };
    const np = { e: p.e + (v.e + nv.e) * 0.5 * dt, n: p.n + (v.n + nv.n) * 0.5 * dt, h: p.h + (v.h + nv.h) * 0.5 * dt };
    return { p: np, v: nv };
}
