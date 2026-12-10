import { DEG } from '../math/angles';
import { knToMs } from '../units';
import { windVelocity } from '../boat/forces';
import { NO_CURRENT, uniformCurrent } from './current';
import { SeaStateModel } from './seaState';
/** Uniform, steady wind and current (Phase 1 behaviour; used by many tests). */
export function uniformEnvironment(c, label = 'Manual scenario (uniform, steady)') {
    const wind = windVelocity(knToMs(c.twsKn), c.twdDeg * DEG);
    const cur = uniformCurrent(c.currentSetDeg ?? 0, c.currentRateKn ?? 0).at(0, 0, 0);
    return { wind: () => wind, current: () => cur, label };
}
/** Combine a wind field, a current model and an optional tide source into an Environment. */
export function composeEnvironment(o) {
    const current = o.current ?? NO_CURRENT;
    const epoch = (t) => o.startEpochMs + t * 1000;
    const level = o.datum ? (t) => (o.tide ? o.tide.at(epoch(t)).height : o.datum.meanLevelCd) - o.datum.cdBelowOdn : undefined;
    const runTime = (epochMs) => (epochMs - o.startEpochMs) / 1000;
    const terrain = o.terrain;
    const tw = o.terrainWind;
    // Waves from the mean wind (gusts are too short-lived to raise a sea), the stream and the land.
    const sea = new SeaStateModel({
        startEpochMs: o.startEpochMs,
        wind: (ms, n, e) => {
            const b = o.wind.base.at(n, e, runTime(ms));
            const w = { n: -b.speed * Math.cos(b.fromDir), e: -b.speed * Math.sin(b.fromDir) };
            return tw ? tw.apply(w, n, e) : w;
        },
        current: (ms, n, e) => current.at(ms, n, e),
        depth: terrain && level ? (ms, n, e) => level(runTime(ms)) - terrain.bedElevation(n, e) : undefined,
        inDomain: terrain ? (n, e) => terrain.inDomain(n, e) : undefined,
    });
    return {
        label: o.weather.label,
        windField: o.wind,
        startEpochMs: o.startEpochMs,
        sky: o.sky,
        wind: tw ? (_t, n, e) => tw.apply(o.wind.wind(n, e), n, e) : (_t, n, e) => o.wind.wind(n, e),
        current: (t, n, e) => current.at(epoch(t), n, e),
        step: (t, dt) => o.wind.step(t, dt),
        waterLevel: level,
        seaState: (t, n, e) => sea.at(t, n, e),
        describe(t, n, e) {
            const w = o.wind.sample(n, e);
            const f = tw?.factor(n, e, w.fromDir);
            const shaped = f ? { speed: f.speed, turn: f.turn } : { speed: 1, turn: 0 };
            const here = sea.at(t, n, e);
            const c = current.at(epoch(t), n, e);
            const cRate = Math.hypot(c.n, c.e);
            const windTo = { n: -Math.cos(w.fromDir), e: -Math.sin(w.fromDir) };
            const cos = cRate > 1e-9 ? (windTo.n * c.n + windTo.e * c.e) / cRate : 1;
            const tide = o.tide ? { ...o.tide.at(epoch(t)), label: o.tide.label, notes: o.tide.notes } : undefined;
            return {
                weather: o.weather,
                currentLabel: current.label,
                currentNotes: current.notes,
                tide,
                windAgainstTide: here.windAgainstTide || (cos < Math.cos(120 * DEG) && cRate > knToMs(0.5) && w.speed > knToMs(8)),
                sea: here,
                gustFactor: w.gustFactor,
                landEffect: shaped.speed !== 1 || shaped.turn !== 0 ? { speed: shaped.speed, turnDeg: (shaped.turn * 180) / Math.PI } : undefined,
                epochMs: epoch(t),
                sky: o.sky ? { ...o.sky.at(t), label: o.sky.label, kind: o.sky.kind } : undefined,
            };
        },
    };
}
