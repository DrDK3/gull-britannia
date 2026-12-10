import { clamp, smoothstep } from '../math/angles';
import { msToKn } from '../units';
import { DT } from '../simulation';
const EASE_RATE = 0.6; // sheet travel per second
export const AI_FLATTEN_FROM_KN = 12;
export const AI_FLATTEN_FULL_KN = 20;
/** The flattening an AI crew sets for a true wind of `twsKn`. */
export function aiFlatten(twsKn) {
    return smoothstep(AI_FLATTEN_FROM_KN, AI_FLATTEN_FULL_KN, twsKn);
}
export function aiSheetInput(sim, st, depower = 0) {
    st.ease += clamp(clamp(depower, 0, 1) - st.ease, -EASE_RATE * DT, EASE_RATE * DT);
    const s = sim.state;
    const w = sim.env.wind(sim.time, s.n, s.e);
    const c = sim.env.current(sim.time, s.n, s.e);
    const flatten = Math.round(aiFlatten(msToKn(Math.hypot(w.n - c.n, w.e - c.e))) * 100) / 100;
    if (st.ease < 1e-3)
        return { autoMain: true, autoJib: true, autoCrew: true, flatten };
    const auto = sim.autoSheetValue('main');
    return {
        autoMain: false,
        autoJib: depower < 0.95,
        jibSheet: depower >= 0.95 ? 1 : sim.input.jibSheet,
        mainSheet: clamp(auto + st.ease * (1 - auto), 0, 1),
        autoCrew: true,
        flatten,
    };
}
