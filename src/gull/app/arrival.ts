/**
 * U-4 (the fourth fresh-eyes review): when File 1's lessons ended, the HUD went from one plate to five in a step. Now
 * the plates come in one at a time over about ten seconds, in the order a player needs them: the orders first (they
 * are up already, and the whole bill comes up for the change of orders), then the gull's status, then the wind (when
 * it is worth a decision), and the courier's clock last. Each is announced by nothing but its arrival (the `gb-arrive`
 * fade; none under reduced motion). The clock itself runs as before: only its plate waits.
 *
 * Pure: the controller (game.ts) gives the seconds since the lessons ended on the mission's clock, and the HUD shows
 * what has arrived. Any file whose lessons end the same way (Mission.inLessons) gets the same.
 */

export type ArrivingPlate = 'orders' | 'status' | 'wind' | 'clock';

/** When each plate comes in, in seconds after the lessons end. */
export const ARRIVAL: Readonly<Record<ArrivingPlate, number>> = { orders: 0, status: 3, wind: 6, clock: 9.5 };
/** By then everything has arrived. */
export const ARRIVAL_S = 10;

/** Which plates are in, `since` seconds after the lessons ended; undefined once everything has arrived (or never left). */
export function arrived(since: number | undefined): Record<ArrivingPlate, boolean> | undefined {
  if (since === undefined || since >= ARRIVAL_S) return undefined;
  return { orders: since >= ARRIVAL.orders, status: since >= ARRIVAL.status, wind: since >= ARRIVAL.wind, clock: since >= ARRIVAL.clock };
}
