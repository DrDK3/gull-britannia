/** Estimated corridor half-widths (m, E): the vessel's beam plus manoeuvring room, larger for the chain ferry. */
export const FERRY_HALF_WIDTH = {
    'Dartmouth Lower Ferry': 40,
    'Dartmouth Higher Ferry': 50,
    'Dartmouth Pedestrian Ferry': 25,
    'Dartmouth Castle Ferry': 20,
};
export const DEFAULT_FERRY_HALF_WIDTH = 20;
/** Long passenger routes (river cruises, Dittisham, Greenway, Noss) run up and down the river: not corridors. */
const CROSSING_FERRIES = new Set(Object.keys(FERRY_HALF_WIDTH).concat(['Dittisham Ferry']));
export function buildRestrictions(features) {
    return {
        ferries: features.ferries
            .filter((f) => CROSSING_FERRIES.has(f.name))
            .map((f) => ({ name: f.name, route: f.route.map(([e, n]) => ({ n, e })), halfWidth: FERRY_HALF_WIDTH[f.name] ?? DEFAULT_FERRY_HALF_WIDTH, ram: f.ram })),
        moorings: features.mooringAreas.map((a) => ({ name: a.name, ring: a.ring.map(([e, n]) => ({ n, e })) })),
    };
}
