import { RiverTraffic, type VesselState } from './traffic';
import type { PierFeature } from './marinas';

/**
 * Ferry routes from the geodata (OSM routes; vessel sizes and timetables there are estimates, E). Since the
 * hi-fi traffic work the movement itself is modelled in src/sim/env/traffic.ts (speed profiles, tug manoeuvres,
 * the stream); this module keeps the route type and a plain lookup without the stream or marina traffic.
 */
export interface FerryRoute {
  name: string;
  label: string;
  /** Route as [e, n] local metres. */
  route: [number, number][];
  interval_min: number;
  crossing_min: number;
  length: number;
  beam: number;
  ram: boolean;
  units: number;
  /**
   * Gull Britannia: the way out from the route's last end, where a boat cannot leave by the way she came turned end
   * for end (the Totnes boat at the Embankment's wall: src/gull/view/river1967.ts TOTNES_LEAVE). `way` is the first of
   * her trip back, from where she lies: its first `astern` metres are made stern-first, to a stop, and the rest of it
   * dead slow ahead; then the route reversed, less its last `replaces` points.
   */
  leave?: { way: [number, number][]; astern: number; replaces: number };
}

export type FerryState = VesselState;

const plain = new WeakMap<readonly FerryRoute[], RiverTraffic>();

/**
 * Ferry positions at a real time (no stream: no crabbing; no marina boats). Gull Britannia: with `piers`, the river
 * boats lie alongside their landings instead of across them (src/sim/env/landings.ts).
 */
export function ferryStates(ferries: readonly FerryRoute[], epochMs: number, piers?: readonly PierFeature[]): FerryState[] {
  let t = plain.get(ferries);
  if (!t) plain.set(ferries, (t = new RiverTraffic(ferries, piers ? { piers } : {})));
  return t.states(epochMs);
}
