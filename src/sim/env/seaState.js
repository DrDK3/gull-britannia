import { G } from '../units';
/** Open-sea fetch added where the upwind ray leaves the mapped area over water (E: Start Bay and the Channel). */
export const OPEN_SEA_FETCH_M = 40_000;
/** Depth used without a seabed, and the cap for finite-depth effects (m). */
const DEEP_M = 50;
const RAY_STEP_M = 25;
const OPEN_STEP_M = 100;
const MAX_RAY_M = 15_000;
const STEEPNESS_MAX = 0.1;
const DEPTH_BREAKING = 0.55;
const CALM_WIND = 0.5;
/** JONSWAP fetch-limited Hs and Tp for wind speed u (m/s) over fetch f (m), capped at the fully developed sea. */
export function jonswap(u, f) {
    if (u < CALM_WIND || f <= 0)
        return { hs: 0, tp: 0 };
    const x = (G * f) / (u * u);
    const hs = Math.min(0.0016 * Math.sqrt(x), 0.243) * (u * u) / G;
    const tp = Math.min(0.286 * Math.cbrt(x), 8.13) * u / G;
    return { hs, tp };
}
/** Intrinsic frequency σ = √(g k tanh kh). */
function sigma(k, h) {
    return Math.sqrt(G * k * Math.tanh(Math.min(k * h, 20)));
}
/** Group velocity relative to the water (m/s). */
export function groupVelocity(k, h) {
    const kh = Math.min(k * h, 20);
    const n = 0.5 * (1 + (kh < 20 ? (2 * kh) / Math.sinh(2 * kh) : 0));
    return (n * sigma(k, h)) / k;
}
/** Wavenumber of a wave of intrinsic frequency σ in depth h (Newton on σ² = g k tanh kh). */
export function wavenumber(sig, h) {
    let k = (sig * sig) / G;
    for (let i = 0; i < 30; i++) {
        const t = Math.tanh(Math.min(k * h, 20));
        const f = G * k * t - sig * sig;
        const df = G * t + G * k * h * (1 - t * t);
        const dk = f / df;
        k -= dk;
        if (Math.abs(dk) < 1e-10 * k)
            break;
    }
    return k;
}
/**
 * Wavenumber of waves with absolute frequency ω on a current U along their direction (m/s), depth h:
 * σ(k) + kU = ω on the branch that joins still water. undefined when blocked (no solution).
 */
export function wavenumberOnCurrent(omega, u, h) {
    // Deep-water start: √(gk) + kU = ω, a quadratic in √k.
    let k;
    if (Math.abs(u) < 1e-9)
        k = (omega * omega) / G;
    else {
        const disc = G + 4 * u * omega;
        if (disc < 0)
            return undefined;
        const s = (-Math.sqrt(G) + Math.sqrt(disc)) / (2 * u);
        k = s * s;
    }
    // Finite depth: Newton on f(k) = σ(k) + kU − ω (f′ = cg + U).
    for (let i = 0; i < 30; i++) {
        const f = sigma(k, h) + k * u - omega;
        const df = groupVelocity(k, h) + u;
        if (df <= 1e-6)
            return undefined;
        const dk = f / df;
        k = Math.max(1e-6, k - dk);
        if (Math.abs(dk) < 1e-10 * k)
            break;
    }
    return Math.abs(sigma(k, h) + k * u - omega) < 1e-6 * omega ? k : undefined;
}
/** Monahan and O'Muircheartaigh (1980) whitecap fraction for a 10 m wind u (m/s). */
export function whitecapFraction(u) {
    return Math.min(1, 3.84e-6 * Math.pow(Math.max(0, u), 3.41));
}
/**
 * The sea state model. Results are cached on a 40 m grid in 30 s steps of sim time and interpolated, which
 * keeps it cheap; each cached value is computed from the cell centre and the step's time only, so the
 * cache never changes an answer.
 */
export class SeaStateModel {
    src;
    static CELL_M = 40;
    static STEP_S = 30;
    cache = new Map();
    cacheStep = -1;
    constructor(src) {
        this.src = src;
    }
    /** Sea state at sim time t (s) and point (n, e). */
    at(t, n, e) {
        const step = SeaStateModel.STEP_S;
        const i0 = Math.floor(t / step);
        const ft = t / step - i0;
        this.trim(i0);
        const a = this.spatial(i0, n, e);
        if (ft < 1e-9)
            return a;
        return blend(a, this.spatial(i0 + 1, n, e), ft);
    }
    /** Point evaluation at an exact time (no grid, no cache): for tests and diagnostics. */
    exact(t, n, e) {
        return this.evaluate(this.src.startEpochMs + t * 1000, n, e);
    }
    spatial(step, n, e) {
        const c = SeaStateModel.CELL_M;
        const x = e / c - 0.5;
        const y = n / c - 0.5;
        const i = Math.floor(x);
        const j = Math.floor(y);
        const fx = x - i;
        const fy = y - j;
        const s00 = this.cell(step, i, j);
        const s10 = this.cell(step, i + 1, j);
        const s01 = this.cell(step, i, j + 1);
        const s11 = this.cell(step, i + 1, j + 1);
        return blend(blend(s00, s10, fx), blend(s01, s11, fx), fy);
    }
    cell(step, i, j) {
        const key = `${step}:${i}:${j}`;
        let s = this.cache.get(key);
        if (!s) {
            const c = SeaStateModel.CELL_M;
            s = this.evaluate(this.src.startEpochMs + step * SeaStateModel.STEP_S * 1000, (j + 0.5) * c, (i + 0.5) * c);
            this.cache.set(key, s);
        }
        return s;
    }
    /** Keep the cache to the current and next time steps. */
    trim(step) {
        if (step === this.cacheStep)
            return;
        for (const k of this.cache.keys()) {
            const s = Number(k.slice(0, k.indexOf(':')));
            if (s < step || s > step + 1)
                this.cache.delete(k);
        }
        this.cacheStep = step;
    }
    depthAt(epochMs, n, e) {
        return this.src.depth ? Math.min(DEEP_M, this.src.depth(epochMs, n, e)) : DEEP_M;
    }
    /** March upwind from (n, e) until land; average the current along the waves on the way. */
    ray(epochMs, n, e, dirTo) {
        const dn = -Math.cos(dirTo);
        const de = -Math.sin(dirTo);
        const along = (c) => -(c.n * dn + c.e * de);
        if (!this.src.depth) {
            // Open sea all round: the whole open-sea fetch, with the stream sampled along it.
            let total = 0;
            for (let d = 0; d < OPEN_SEA_FETCH_M; d += OPEN_STEP_M)
                total += along(this.src.current(epochMs, n + dn * d, e + de * d)) * OPEN_STEP_M;
            return { fetch: OPEN_SEA_FETCH_M, meanAlong: total / OPEN_SEA_FETCH_M };
        }
        let sum = along(this.src.current(epochMs, n, e)) * RAY_STEP_M;
        let d = 0;
        while (d < MAX_RAY_M) {
            const pn = n + dn * (d + RAY_STEP_M);
            const pe = e + de * (d + RAY_STEP_M);
            if (this.src.inDomain && !this.src.inDomain(pn, pe)) {
                // Off the map over water: the open sea beyond, where the stream is not modelled (taken as slack).
                return { fetch: d + OPEN_SEA_FETCH_M, meanAlong: sum / (d + RAY_STEP_M + OPEN_SEA_FETCH_M) };
            }
            if (this.src.depth(epochMs, pn, pe) <= 0.2)
                break;
            d += RAY_STEP_M;
            sum += along(this.src.current(epochMs, pn, pe)) * RAY_STEP_M;
        }
        return { fetch: d, meanAlong: d > 0 ? sum / (d + RAY_STEP_M) : 0 };
    }
    evaluate(epochMs, n, e) {
        const w = this.src.wind(epochMs, n, e);
        const c = this.src.current(epochMs, n, e);
        const h = this.depthAt(epochMs, n, e);
        // Wind relative to the water drives the waves; they travel with it.
        const rn = w.n - c.n;
        const re = w.e - c.e;
        const u = Math.hypot(rn, re);
        const dirTo = Math.atan2(re, rn);
        const local = c.n * Math.cos(dirTo) + c.e * Math.sin(dirTo);
        const calm = (fetch) => ({
            hs: 0, tp: 0, wavelength: 0, dirTo, steepness: 0, whitecaps: 0, currentAlong: local, fetch,
            slack: { hs: 0, wavelength: 0, steepness: 0 }, windAgainstTide: false, blocked: false,
        });
        if (h <= 0.2 || u < CALM_WIND)
            return calm(0);
        const ray = this.ray(epochMs, n, e, dirTo);
        if (ray.fetch <= 0)
            return calm(0);
        // Slack water reference: the same wind and fetch with no current.
        const ref = jonswap(u, ray.fetch);
        const kRef = wavenumber((2 * Math.PI) / ref.tp, h);
        const lRef = (2 * Math.PI) / kRef;
        const hsRef = Math.min(ref.hs, STEEPNESS_MAX * lRef, DEPTH_BREAKING * h);
        // Generation over the fetch with the mean current along the waves (effective fetch, iterated).
        const ub = ray.meanAlong;
        let gen = ref;
        let blocked = false;
        for (let i = 0; i < 4; i++) {
            const cg = groupVelocity(wavenumber((2 * Math.PI) / gen.tp, DEEP_M), DEEP_M);
            const ground = cg + ub;
            blocked = ground <= 0.1 * cg;
            gen = jonswap(u, blocked ? ray.fetch * 10 : Math.min(ray.fetch * 10, (ray.fetch * cg) / ground));
        }
        const sig0 = (2 * Math.PI) / gen.tp;
        const k0 = wavenumber(sig0, DEEP_M);
        const omega = sig0 + k0 * ub;
        const cg0 = groupVelocity(k0, DEEP_M);
        // From the fetch to here: conserve ω and wave action.
        let k = omega > 0 ? wavenumberOnCurrent(omega, local, h) : undefined;
        let hs;
        if (k === undefined) {
            blocked = true;
            // At the blocking point (deep water): k = g / (4U²).
            k = local < 0 ? G / (4 * local * local) : wavenumber(sig0, h);
            hs = STEEPNESS_MAX * ((2 * Math.PI) / k);
        }
        else {
            const sig = sigma(k, h);
            const ratio = ((cg0 + ub) * sig) / Math.max(1e-3, (groupVelocity(k, h) + local) * sig0);
            hs = gen.hs * Math.sqrt(Math.max(0, ratio));
        }
        const wavelength = (2 * Math.PI) / k;
        // The height the waves would have here without the depth limit: above it they break on the shoal or beach.
        const hsFree = Math.min(hs, STEEPNESS_MAX * wavelength);
        hs = Math.min(hsFree, DEPTH_BREAKING * h);
        const steepness = hs / wavelength;
        const refSteep = hsRef / lRef;
        const steepen = refSteep > 0 ? steepness / refSteep : 1;
        let whitecaps = whitecapFraction(u) * steepen * steepen;
        if (blocked || steepness >= 0.98 * STEEPNESS_MAX)
            whitecaps = Math.max(whitecaps, 0.15);
        // Surf (owner review, 5 Nov 2026: breaking waves in Start Bay when the weather calls for them): where the
        // depth limits the waves they break, white water in proportion to how far they exceed it (E). Visual only.
        const surf = h > 0 ? hsFree / (DEPTH_BREAKING * h) - 1 : 0;
        if (surf > 0.05 && hsFree > 0.15)
            whitecaps = Math.max(whitecaps, Math.min(0.5, 0.1 + 0.4 * surf));
        return {
            hs,
            tp: omega > 0 ? (2 * Math.PI) / omega : gen.tp,
            wavelength,
            dirTo,
            steepness,
            whitecaps: Math.min(0.6, whitecaps),
            currentAlong: local,
            fetch: ray.fetch,
            slack: { hs: hsRef, wavelength: lRef, steepness: refSteep },
            windAgainstTide: local < -0.25 && u > 4 && steepen > 1.15,
            blocked,
        };
    }
}
/** Linear blend of two sea states (direction along the shorter arc). */
function blend(a, b, f) {
    if (f <= 0)
        return a;
    if (f >= 1)
        return b;
    const l = (x, y) => x + (y - x) * f;
    let dd = b.dirTo - a.dirTo;
    dd -= 2 * Math.PI * Math.round(dd / (2 * Math.PI));
    return {
        hs: l(a.hs, b.hs),
        tp: l(a.tp, b.tp),
        wavelength: l(a.wavelength, b.wavelength),
        dirTo: a.dirTo + dd * f,
        steepness: l(a.steepness, b.steepness),
        whitecaps: l(a.whitecaps, b.whitecaps),
        currentAlong: l(a.currentAlong, b.currentAlong),
        fetch: l(a.fetch, b.fetch),
        slack: { hs: l(a.slack.hs, b.slack.hs), wavelength: l(a.slack.wavelength, b.slack.wavelength), steepness: l(a.slack.steepness, b.slack.steepness) },
        windAgainstTide: f < 0.5 ? a.windAgainstTide : b.windAgainstTide,
        blocked: f < 0.5 ? a.blocked : b.blocked,
    };
}
