import { RiverTraffic } from './traffic';
const plain = new WeakMap();
/**
 * Ferry positions at a real time (no stream: no crabbing; no marina boats). Gull Britannia: with `piers`, the river
 * boats lie alongside their landings instead of across them (src/sim/env/landings.ts).
 */
export function ferryStates(ferries, epochMs, piers) {
    let t = plain.get(ferries);
    if (!t)
        plain.set(ferries, (t = new RiverTraffic(ferries, piers ? { piers } : {})));
    return t.states(epochMs);
}
