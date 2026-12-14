import { landmarkFor, notABuilding } from '../landmarks';
import { MOORED_SHIPS } from '../period/street';

/**
 * Gull Britannia: the outlines `cutBehindHouses` (./hillCut.ts) leaves alone: a landmark stands on its own ground (the
 * castle's rock, the fort's yard, a church in its churchyard: St Petrox wants its own platform, with File 6's flights
 * in hand), and what is no building (a ship, a pier) has no shelf.
 */
export const hillCutSkips = (b: { r: readonly (readonly [number, number])[]; n?: string | null }): boolean =>
  !!landmarkFor(b.r) || notABuilding(b.r) || MOORED_SHIPS.has(b.n ?? '');
