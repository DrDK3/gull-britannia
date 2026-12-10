export const KNOT = 0.514444;
/** The wind of an operation's day (MissionConditions has these fields). */
export function windOf(c, seed = 1967, gust = 0.12) {
    return { speed: c.windKn * KNOT, fromDeg: c.windFromDeg, gust, seed };
}
/** How the speed grows with height above the surface: a power law over rough ground, 1 at 10 m. */
const PROFILE_EXP = 0.22;
const PROFILE_Z0 = 0.5;
const PROFILE_MAX = 1.5;
/** Distances upwind at which something taller than the point shelters it (m). */
const UPWIND = [3, 6, 10, 16, 24, 36, 54, 80, 120, 180, 270];
/** The lee reaches about this many times the obstacle's height above the point. */
const LEE_REACH = 7;
/** How much of the wind is left deep in the lee. */
const LEE_FLOOR = 0.2;
/**
 * Slope scales: the baseline over which the surface's slope is taken (m), the height over which its lift fades (m),
 * and how much of the slope-following flow there is going up and coming down (1 = the air follows the surface
 * exactly). Small things leak; and the lee of a steep hill is a slack wake, not a waterfall, so sink is the weaker.
 */
const SCALES = [
    [3, 5, 0.6, 0.5],
    [9, 14, 0.75, 0.45],
    [27, 40, 0.85, 0.35],
    [81, 110, 0.85, 0.25],
];
/** The steepest slope the air follows (a wall counts as this). */
const SLOPE_MAX = 0.65;
export class WindField {
    surface;
    /** Seconds since the wind was set: the gusts move with it. */
    time = 0;
    /** The wind as it is now (a shift changes it as it goes: `shift`). */
    spec;
    /** Unit vector of the direction the wind blows towards. */
    toE;
    toN;
    /**
     * handoff: m5. How far the gust pattern had drifted downwind at `driftT` (m): while the wind is steady the drift is
     * this plus the wind's run since then, so a change of wind carries the gusts on from where they are.
     */
    driftE = 0;
    driftN = 0;
    driftT = 0;
    /** A shift under way: from, to, over how long, and how far into it (s). */
    change;
    /** `surface` is the top of whatever stands at (e, n): scenery or water (m ODN). */
    constructor(surface, spec) {
        this.surface = surface;
        this.spec = { speed: Math.max(0, spec.speed), fromDeg: spec.fromDeg, gust: Math.max(0, spec.gust ?? 0.12), seed: spec.seed ?? 1967 };
        const to = ((spec.fromDeg + 180) * Math.PI) / 180;
        this.toE = Math.sin(to);
        this.toN = Math.cos(to);
    }
    /** Move the clock on by `dt` (s): the gusts drift, and a shift of wind goes on. */
    advance(dt) {
        this.time += dt;
        const c = this.change;
        if (!c)
            return;
        c.t = Math.min(c.dur, c.t + dt);
        const k = c.dur > 0 ? c.t / c.dur : 1;
        const s = k * k * (3 - 2 * k);
        this.set(c.speed0 + (c.speed1 - c.speed0) * s, c.from0 + c.turn * s);
        if (c.t >= c.dur)
            this.change = undefined;
    }
    /**
     * handoff: m5. Change the wind over `over` seconds (0: at once): where it comes from, by the shorter way round, and
     * its speed. The gusts carry on from where they are.
     */
    shift(to, over = 0) {
        const speed1 = Math.max(0, to.speed ?? this.spec.speed);
        const turn = to.fromDeg === undefined ? 0 : ((((to.fromDeg - this.spec.fromDeg) % 360) + 540) % 360) - 180;
        this.change = { speed0: this.spec.speed, from0: this.spec.fromDeg, speed1, turn, dur: Math.max(0, over), t: 0 };
        if (over <= 0)
            this.advance(0);
    }
    /** The wind now: the drift so far is kept, and the pattern goes on at the new speed and heading. */
    set(speed, fromDeg) {
        const t = this.time;
        this.driftE += this.toE * this.spec.speed * (t - this.driftT);
        this.driftN += this.toN * this.spec.speed * (t - this.driftT);
        this.driftT = t;
        this.spec.speed = speed;
        this.spec.fromDeg = ((fromDeg % 360) + 360) % 360;
        const to = ((this.spec.fromDeg + 180) * Math.PI) / 180;
        this.toE = Math.sin(to);
        this.toN = Math.cos(to);
    }
    /** The air's velocity at a point, `ahead` seconds from now (m/s). */
    at(e, n, h, ahead = 0) {
        const U = this.spec.speed;
        if (U <= 0)
            return { e: 0, n: 0, h: 0 };
        const ue = this.toE;
        const un = this.toN;
        const surf = this.surface;
        const zs = surf(e, n);
        const z = Math.max(h - zs, 0);
        const profile = Math.min(PROFILE_MAX, Math.pow((z + PROFILE_Z0) / (10 + PROFILE_Z0), PROFILE_EXP));
        // The lee: anything upwind that stands above this point takes the wind off it, out to several times its height.
        let shelter = 0;
        for (const d of UPWIND) {
            const x = surf(e - ue * d, n - un * d) - h;
            if (x <= 0)
                continue;
            const s = Math.min(1, x / 1.5) * Math.max(0, 1 - d / (LEE_REACH * x + 4));
            if (s > shelter)
                shelter = s;
        }
        // Hard up against a wall on its windward side the air has nowhere to go but up.
        let blocked = 0;
        for (const d of [1.5, 4]) {
            const x = surf(e + ue * d, n + un * d) - h;
            if (x > 0.5)
                blocked = Math.max(blocked, Math.min(1, x / 2) * (1 - d / 6));
        }
        // Lift and sink: the air follows the surface. Each scale of slope lifts the air above it for about its own
        // height, so a wall matters within a few metres and a hillside for a hundred.
        let lift = 0;
        let finer = 0;
        let finerFade = 0;
        let finerUp = 0;
        let finerDown = 0;
        const band = (slope, fade, up, down) => slope * fade * (slope >= 0 ? up : down);
        for (let i = 0; i < SCALES.length; i++) {
            const [L, H, up, down] = SCALES[i];
            const a = surf(e + ue * L, n + un * L);
            const b = surf(e - ue * L, n - un * L);
            const s = Math.max(-SLOPE_MAX, Math.min(SLOPE_MAX, (a - b) / (2 * L)));
            const fade = Math.exp(-Math.max(0, h - Math.max(a, b, zs)) / H);
            // Each scale carries the part of the slope the next one up does not see.
            if (i > 0)
                lift += band(finer - s, finerFade, finerUp, finerDown);
            finer = s;
            finerFade = fade;
            finerUp = up;
            finerDown = down;
        }
        lift += band(finer, finerFade, finerUp, finerDown);
        // Gusts: a swell and lull that drifts downwind, and a few degrees of veer.
        const gust = this.gustFactor(e, n, ahead);
        const veer = this.veer(e, n, ahead);
        const flat = U * profile * gust * (1 - (1 - LEE_FLOOR) * shelter) * (1 - 0.6 * blocked);
        const up = U * profile * gust * (1 - (lift >= 0 ? 0.5 : 0.9) * shelter) * lift;
        const c = Math.cos(veer);
        const s = Math.sin(veer);
        return { e: flat * (ue * c + un * s), n: flat * (un * c - ue * s), h: up };
    }
    /**
     * handoff: ux-2 (moved out of `at`, unchanged). The gusts alone at a point, `ahead` seconds from now: the factor on
     * the day's speed (1 is the mean). A gust is a pattern drifting downwind at the wind's speed, so what reaches a place
     * in a few seconds is already upwind of it now: the HUD reads this ahead to warn of a gust before it hits.
     */
    gustFactor(e, n, ahead = 0) {
        const G = this.spec.gust;
        if (G <= 0)
            return 1;
        const U = this.spec.speed;
        const t = this.time + ahead;
        // (With a steady wind the drift is toE·U·t exactly, as it always was.)
        const ge = e - (this.driftE + this.toE * U * (t - this.driftT));
        const gn = n - (this.driftN + this.toN * U * (t - this.driftT));
        const seed = this.spec.seed;
        return 1 + G * (0.65 * noise3(ge / 90, gn / 90, t / 9, seed) + 0.35 * noise3(ge / 31, gn / 31, t / 3.7, seed + 17));
    }
    /** The gusts' veer at a point (rad). */
    veer(e, n, ahead) {
        const G = this.spec.gust;
        if (G <= 0)
            return 0;
        const U = this.spec.speed;
        const t = this.time + ahead;
        const de = this.driftE + this.toE * U * (t - this.driftT);
        const dn = this.driftN + this.toN * U * (t - this.driftT);
        return G * 0.6 * noise3((e - de) / 140, (n - dn) / 140, t / 13, this.spec.seed + 41);
    }
}
/** A lattice hash to [0, 1): deterministic, no state. */
function hash3(i, j, k, seed) {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177) ^ Math.imul(seed | 0, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
}
const fade = (t) => t * t * (3 - 2 * t);
/** Smooth value noise in [−1, 1]. */
export function noise3(x, y, z, seed) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const k = Math.floor(z);
    const u = fade(x - i);
    const v = fade(y - j);
    const w = fade(z - k);
    const lerp = (a, b, t) => a + (b - a) * t;
    const c = (di, dj, dk) => hash3(i + di, j + dj, k + dk, seed);
    const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u);
    const x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
    const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u);
    const x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
    return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w) * 2 - 1;
}
