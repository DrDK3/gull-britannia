/**
 * The solid world the gull flies in. DOM-free (src/gull/game is checked by tsconfig.game.json).
 *
 * The town is a height grid captured from what the scene draws (src/gull/view/heightCapture.ts): each cell holds the
 * top of whatever stands there (ground, quay, roof, chimney, tree), so collisions match the picture. It is 2.5-D:
 * every cell is solid from below up to its top. The mission's own props (a table, a lamp, a mast) are exact solids
 * added on top. Water lies at `waterLevel`.
 *
 * Frame: SailSim's local metres, e east and n north of the RDYC origin; h is height above Ordnance Datum Newlyn
 * (m ODN). The scene draws y = h − waterLevel (src/render/scene.ts).
 *
 * The air moves too: `setWind` gives the world a wind (flight/wind.ts: slower near the ground and in the lee,
 * rising on windward slopes), `wind(e, n, h)` reads it, and `tick(dt)` moves its gusts on. A world with no wind set
 * has still air.
 */
import { WindField } from './flight/wind';
export const v3 = (e = 0, n = 0, h = 0) => ({ e, n, h });
export const add = (a, b) => ({ e: a.e + b.e, n: a.n + b.n, h: a.h + b.h });
export const sub = (a, b) => ({ e: a.e - b.e, n: a.n - b.n, h: a.h - b.h });
export const scale = (a, k) => ({ e: a.e * k, n: a.n * k, h: a.h * k });
export const dot = (a, b) => a.e * b.e + a.n * b.n + a.h * b.h;
export const len = (a) => Math.hypot(a.e, a.n, a.h);
export const dist = (a, b) => Math.hypot(a.e - b.e, a.n - b.n, a.h - b.h);
export const dist2d = (a, b) => Math.hypot(a.e - b.e, a.n - b.n);
export const norm = (a) => {
    const l = len(a);
    return l > 1e-9 ? scale(a, 1 / l) : v3(0, 1, 0);
};
export const lerp3 = (a, b, t) => ({ e: a.e + (b.e - a.e) * t, n: a.n + (b.n - a.n) * t, h: a.h + (b.h - a.h) * t });
/** Unit vector for a compass heading (rad, 0 north, clockwise) and a pitch (rad, > 0 up). */
export function dirOf(yaw, pitch) {
    const c = Math.cos(pitch);
    return { e: Math.sin(yaw) * c, n: Math.cos(yaw) * c, h: Math.sin(pitch) };
}
/** Compass heading of a direction (rad). */
export const headingOf = (d) => Math.atan2(d.e, d.n);
export function wrapAngle(a) {
    a = (a + Math.PI) % (2 * Math.PI);
    if (a < 0)
        a += 2 * Math.PI;
    return a - Math.PI;
}
export function lerpAngle(a, b, t) {
    return a + wrapAngle(b - a) * t;
}
/** Closest point on segment ab to p. */
export function closestOnSegment(p, a, b) {
    const ab = sub(b, a);
    const l2 = dot(ab, ab);
    if (l2 < 1e-12)
        return a;
    const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2));
    return add(a, scale(ab, t));
}
/** handoff: (footing) Posts at least this thick (radius, m) block a guard's view; thinner ones (a lamp, a sign) do not. */
export const POST_SIGHT_R = 0.1;
/** The posts' spatial hash: square buckets this wide (m). */
const POST_BUCKET = 4;
const bucketKey = (i, j) => (i + 32768) * 65536 + (j + 32768);
/** handoff: (solids) A spatial hash of solids in square buckets: each is listed in every bucket its footprint reaches. */
class SolidHash {
    size;
    all = [];
    buckets = new Map();
    stamp = 0;
    seen = new Map();
    constructor(size) {
        this.size = size;
    }
    static reach(s) {
        return s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hy);
    }
    add(s) {
        this.all.push(s);
        const r = SolidHash.reach(s);
        const z = this.size;
        for (let i = Math.floor((s.e - r) / z); i <= Math.floor((s.e + r) / z); i++) {
            for (let j = Math.floor((s.n - r) / z); j <= Math.floor((s.n + r) / z); j++) {
                const k = bucketKey(i, j);
                const b = this.buckets.get(k);
                if (b)
                    b.push(s);
                else
                    this.buckets.set(k, [s]);
            }
        }
    }
    /** Take out every solid for which `drop` holds. */
    remove(drop) {
        if (!this.all.some(drop))
            return;
        const keep = this.all.filter((s) => !drop(s));
        this.all.length = 0;
        this.buckets.clear();
        this.seen.clear();
        for (const s of keep)
            this.add(s);
    }
    /** The solids whose footprint may come within `reach` (m, in plan) of (e, n), each once. */
    near(e, n, reach, out) {
        out.length = 0;
        if (!this.all.length)
            return out;
        const z = this.size;
        const i0 = Math.floor((e - reach) / z);
        const i1 = Math.floor((e + reach) / z);
        const j0 = Math.floor((n - reach) / z);
        const j1 = Math.floor((n + reach) / z);
        const one = i0 === i1 && j0 === j1;
        if (!one && ++this.stamp > 1e9) {
            this.stamp = 1;
            this.seen.clear();
        }
        for (let i = i0; i <= i1; i++) {
            for (let j = j0; j <= j1; j++) {
                const b = this.buckets.get(bucketKey(i, j));
                if (!b)
                    continue;
                for (const s of b) {
                    if (Math.hypot(s.e - e, s.n - n) > SolidHash.reach(s) + reach)
                        continue;
                    if (!one) {
                        if (this.seen.get(s) === this.stamp)
                            continue;
                        this.seen.set(s, this.stamp);
                    }
                    out.push(s);
                }
            }
        }
        return out;
    }
}
/** handoff: (solids) The scenery's solids' buckets (m): a car's parts and a boat's slices are a metre or two long. */
const SCENERY_BUCKET = 4;
/** A scenery cyl met as a post (thin: a mast, a staff), not as a drum. */
const isPost = (s) => s.kind === 'cyl' && s.tag === 'post';
/** Is (e, n, h) inside the room (with `margin` metres of slack above and below)? */
export function inRoom(r, e, n, h, margin = 0) {
    if (h < r.h0 - margin || h > r.h1 + margin)
        return false;
    const de = e - r.e;
    const dn = n - r.n;
    const along = de * Math.sin(r.yaw) + dn * Math.cos(r.yaw);
    const across = de * Math.cos(r.yaw) - dn * Math.sin(r.yaw);
    return Math.abs(along) <= r.halfLen && Math.abs(across) <= r.halfWid;
}
/** How far up a step counts as floor for the gull's sphere (m): the roofs' stair steps at the grid's cell size. */
export const STEP = 0.45;
const NONE = [];
export class World {
    grids;
    /** handoff: (solids) The water's level (m ODN); setting it floats the scenery afloat (ScenerySolid.float). */
    get waterLevel() {
        return this.wl;
    }
    set waterLevel(v) {
        this.wl = v;
        if (this.afloat.length && Math.abs(v - this.floatedAt) > 0.001)
            this.float();
    }
    wl = 0;
    floatedAt = NaN;
    solids = [];
    /** Roofed spaces: still air, and dry below the waterline (Room). */
    rooms = [];
    /** handoff: m5. Things that move and can be stood on (Platform), and which platform each of their solids is in. */
    platforms = [];
    rideOf = new Map();
    /** Ground where no grid reaches (m ODN), e.g. SailSim's terrain function. */
    beyond;
    /** Where the play area ends (soft limit, handled by the gull). */
    bounds;
    /** Bare ground where people walk (no roofs or tree crowns), m ODN. */
    ground;
    /** The wind, if there is one (setWind). */
    windField;
    /**
     * The stream at (e, n) (m/s), if whoever built the world knows it: a gull afloat drifts with it. Optional; the
     * application can set it from SailSim's tidal stream.
     */
    current;
    /** handoff: (footing) The scenery's posts (Post), as solids, and the buckets of the spatial hash that holds them. */
    posts = [];
    postBuckets = new Map();
    /** handoff: (solids) The scenery's own solids (ScenerySolid): parked cars, moored boats, arms. */
    scenery = new SolidHash(SCENERY_BUCKET);
    /** Those afloat, which follow the tide. */
    afloat = [];
    /** Scratch lists for sceneryNear inside the world's own loops (one per caller, so that none overwrites another's). */
    nearA = [];
    nearB = [];
    constructor(o) {
        // Finest first: cellTop and cellBox take the first grid that covers a point.
        this.grids = [...o.grids].sort((a, b) => a.cell - b.cell);
        this.wl = o.waterLevel;
        this.beyond = o.beyond ?? (() => -50);
        this.ground = o.ground;
        const g = this.grids[this.grids.length - 1];
        this.bounds = o.bounds ?? (g ? { eMin: g.e0, eMax: g.e0 + g.nx * g.cell, nMin: g.n0, nMax: g.n0 + g.ny * g.cell } : { eMin: -1e4, eMax: 1e4, nMin: -1e4, nMax: 1e4 });
        if (o.posts)
            this.addPosts(o.posts);
    }
    // ------------------------------------------------------------------ posts (handoff: footing)
    /** Put up posts: solid to the gull at their drawn thickness, standable on top, out of sight lines if thin. */
    addPosts(list) {
        for (const p of list) {
            const s = { kind: 'cyl', e: p.e, n: p.n, r: p.r, h0: p.h0, h1: p.h1, sight: p.r >= POST_SIGHT_R, tag: 'post' };
            this.posts.push(s);
            const i0 = Math.floor((p.e - p.r) / POST_BUCKET);
            const i1 = Math.floor((p.e + p.r) / POST_BUCKET);
            const j0 = Math.floor((p.n - p.r) / POST_BUCKET);
            const j1 = Math.floor((p.n + p.r) / POST_BUCKET);
            for (let i = i0; i <= i1; i++) {
                for (let j = j0; j <= j1; j++) {
                    const k = bucketKey(i, j);
                    const b = this.postBuckets.get(k);
                    if (b)
                        b.push(s);
                    else
                        this.postBuckets.set(k, [s]);
                }
            }
        }
    }
    /** The posts within `reach` (m, in plan) of (e, n), each once. Costs nothing where there are none. */
    postsNear(e, n, reach) {
        if (!this.posts.length)
            return NONE;
        const i0 = Math.floor((e - reach) / POST_BUCKET);
        const i1 = Math.floor((e + reach) / POST_BUCKET);
        const j0 = Math.floor((n - reach) / POST_BUCKET);
        const j1 = Math.floor((n + reach) / POST_BUCKET);
        let out;
        for (let i = i0; i <= i1; i++) {
            for (let j = j0; j <= j1; j++) {
                const b = this.postBuckets.get(bucketKey(i, j));
                if (!b)
                    continue;
                for (const s of b) {
                    if (Math.hypot(s.e - e, s.n - n) > s.r + reach)
                        continue;
                    if (!out)
                        out = [s];
                    else if (!out.includes(s))
                        out.push(s);
                }
            }
        }
        return out ?? NONE;
    }
    // ------------------------------------------------------------------ the scenery's solids (handoff: solids)
    /** Add solids of the fixed scenery (ScenerySolid): in buckets, met by the gull, the camera, sight lines and drops. */
    addScenery(list) {
        for (const s of list) {
            this.scenery.add(s);
            if (s.float)
                this.afloat.push(s);
        }
        if (list.some((s) => s.float))
            this.float();
    }
    /** Replace every scenery solid of `group` by `list` (the moored boats, when a file's tide turns them). */
    setScenery(group, list) {
        this.scenery.remove((s) => s.group === group);
        this.afloat = this.afloat.filter((s) => s.group !== group);
        this.addScenery(list.map((s) => ({ ...s, group })));
    }
    /** Leave these groups out (a file that draws a vessel itself, src/gull/game/mission.ts hiddenVessels); the rest in. */
    hideScenery(groups) {
        for (const s of this.scenery.all)
            s.off = s.group !== undefined && groups.includes(s.group);
    }
    /** Every scenery solid (for tests and the tools). */
    get scenerySolids() {
        return this.scenery.all;
    }
    /**
     * The scenery's solids (left out ones aside) whose footprint may come within `reach` (m, in plan) of (e, n). A fresh
     * list unless `out` is given. Costs a bucket or two where there are none.
     */
    sceneryNear(e, n, reach, out = []) {
        this.scenery.near(e, n, reach, out);
        let k = 0;
        for (const s of out)
            if (!s.off)
                out[k++] = s;
        out.length = k;
        return out;
    }
    /** Put the solids afloat at the water's level (or on the mud under them). */
    float() {
        this.floatedAt = this.wl;
        for (const s of this.afloat) {
            const f = s.float;
            const base = Math.max(this.wl, f.bed);
            s.h0 = base + f.d0;
            s.h1 = base + f.d1;
        }
    }
    // ------------------------------------------------------------------ where the feet go (handoff: footing)
    /**
     * The walkable surface at (e, n) (m ODN): what the feet stand on, as drawn, to a few centimetres where the bake
     * says what lies inside each cell (Grid.cover, Grid.drop). On an eave, the roof as far as it is drawn and the street
     * beyond; on a slope, the slates, not the top of the slope in the cell. `cellTop` is still the top of everything in
     * the cell, for walls, the wind and the camera.
     */
    footAt(e, n) {
        for (const g of this.grids) {
            const fi = (e - g.e0) / g.cell;
            const fj = (n - g.n0) / g.cell;
            const i = Math.floor(fi);
            const j = Math.floor(fj);
            if (i < 0 || j < 0 || i >= g.nx || j >= g.ny)
                continue;
            const k = j * g.nx + i;
            const top = g.h[k];
            if (Number.isNaN(top))
                return this.beyond(e, n);
            if (!g.cover)
                return top;
            const ss = g.ss ?? 4;
            const full = (1 << (ss * ss)) - 1;
            const cover = g.cover[k];
            if (cover === 0)
                return top;
            if (cover !== full) {
                // Two levels in the cell: the top where its samples are, the rest `drop` below.
                const si = Math.min(ss - 1, Math.floor((fi - i) * ss));
                const sj = Math.min(ss - 1, Math.floor((fj - j) * ss));
                return (cover >> (sj * ss + si)) & 1 ? top : top - (g.drop ? g.drop[k] : 0);
            }
            // A slope: the top is where the slope is highest in the cell (at its outermost samples, `a` from the middle, or in
            // the middle on a ridge); the slope is read from the neighbours that carry it on (not a wall, not an edge).
            const c = g.cell;
            const a = c / 2 - c / (2 * ss);
            const dx = (fi - i - 0.5) * c;
            const dy = (fj - j - 0.5) * c;
            const h = top + this.slopePart(g, i, j, top, 1, 0, dx, a) + this.slopePart(g, i, j, top, 0, 1, dy, a);
            return Math.max(top - 2 * c, Math.min(top, h));
        }
        return this.beyond(e, n);
    }
    /**
     * How far below the cell's top a point `d` (m) from its middle lies along one axis (m, ≤ 0): from the slopes to the
     * neighbours either side (rise per metre), each if that neighbour is one level and no more than a 63° slope away.
     */
    slopePart(g, i, j, top, di, dj, d, a) {
        const c = g.cell;
        const ss = g.ss ?? 4;
        const nb = (s) => {
            const ni = i + di * s;
            const nj = j + dj * s;
            if (ni < 0 || nj < 0 || ni >= g.nx || nj >= g.ny)
                return undefined;
            const k = nj * g.nx + ni;
            const t = g.h[k];
            if (Number.isNaN(t))
                return undefined;
            const cv = g.cover[k];
            if (cv !== 0 && cv !== (1 << (ss * ss)) - 1)
                return undefined;
            if (Math.abs(t - top) > 2 * c)
                return undefined;
            return (t - top) / c;
        };
        const up = nb(1);
        const down = nb(-1);
        if (up === undefined && down === undefined)
            return 0;
        if (up !== undefined && down !== undefined) {
            // Falling away both sides: a ridge, its top in the middle. Rising both sides: a valley, its top at the sides.
            if (up < 0 && down < 0)
                return (d >= 0 ? up : down) * Math.abs(d);
            if (up > 0 && down > 0) {
                const s = d >= 0 ? up : down;
                return s * Math.abs(d) - s * a;
            }
            // One slope through the cell: its top at the outermost samples on the high side.
            const g2 = (up - down) / 2;
            return g2 * d - Math.abs(g2) * a;
        }
        // One side only: that slope, carried through.
        const s = up !== undefined ? up : -down;
        return s * d - Math.abs(s) * a;
    }
    // ------------------------------------------------------------------ the air
    /** Give the world a wind (or none). Its gusts start from time zero, so the same seed plays the same way. */
    setWind(spec) {
        this.windEdge = 0;
        this.windField = spec && spec.speed > 0 ? new WindField((e, n) => Math.max(this.cellTop(e, n), this.waterLevel), spec) : undefined;
    }
    /** The wind as it is now (speed at 10 m in m/s, where from, gustiness), or undefined in still air. */
    get windSpec() {
        return this.windField?.spec;
    }
    /**
     * handoff: m5. Change the wind smoothly during a level, over `over` seconds: where it comes from (the shorter way
     * round), and how hard. The gusts carry on as they were (the same seed and clock), so nothing jumps; the HUD's wind
     * mark and gust cue read the new wind as it comes. Without a wind set, this sets one at once.
     */
    shiftWind(to, over = 0) {
        if (!this.windField) {
            if ((to.speed ?? 0) > 0)
                this.setWind({ speed: to.speed, fromDeg: to.fromDeg ?? 0 });
            return;
        }
        this.windField.shift(to, over);
    }
    /**
     * handoff: ux-2. Within this distance of the play area's edge (m), the part of the wind blowing out of it fades away,
     * so that a gull left to the weather is not carried off the map (0: off; free flight's weather sets it).
     */
    windEdge = 0;
    /** The air's velocity at a point (m/s; h is up), `ahead` seconds from now. Zero in still air. */
    wind(e, n, h, ahead = 0) {
        if (!this.windField || (this.rooms.length && this.roomAt(e, n, h)))
            return { e: 0, n: 0, h: 0 };
        const w = this.windField.at(e, n, h, ahead);
        const m = this.windEdge;
        if (m > 0) {
            const b = this.bounds;
            const k = (d) => Math.max(0, Math.min(1, d / m));
            if (w.e > 0)
                w.e *= k(b.eMax - e);
            else
                w.e *= k(e - b.eMin);
            if (w.n > 0)
                w.n *= k(b.nMax - n);
            else
                w.n *= k(n - b.nMin);
        }
        return w;
    }
    /** The gusts alone at (e, n), `ahead` seconds from now: the factor on the day's speed (1 in still or steady air). */
    gustFactor(e, n, ahead = 0) {
        return this.windField ? this.windField.gustFactor(e, n, ahead) : 1;
    }
    addRoom(r) {
        this.rooms.push(r);
        return r;
    }
    /** The room (e, n, h) is in, if any: the first that holds it, `margin` metres of slack above and below. */
    roomAt(e, n, h, margin = 0.3) {
        for (const r of this.rooms)
            if (inRoom(r, e, n, h, margin))
                return r;
        return undefined;
    }
    /** The water at (e, n, h): its level, or −Infinity inside a room, which is dry whatever the river outside does. */
    waterAt(e, n, h) {
        return this.rooms.length && this.roomAt(e, n, h) ? -Infinity : this.waterLevel;
    }
    /** Move the world's own clock on (the gusts, a shift of wind). A mission calls this once a step. */
    tick(dt) {
        if (this.windField)
            this.windField.advance(dt);
        // handoff: m5. A platform has not moved in this step until the mission moves it.
        for (const p of this.platforms) {
            p.delta = v3();
            p.vel = v3();
            p.turn = undefined;
        }
    }
    // ------------------------------------------------------------------ things that move (handoff: m5)
    /** Make these solids one platform (adding any that are not yet in the world). */
    addPlatform(id, solids) {
        const p = { id, solids: [...solids], delta: v3(), vel: v3() };
        for (const s of p.solids) {
            if (!this.solids.includes(s))
                this.addSolid(s);
            this.rideOf.set(s, p);
        }
        this.platforms.push(p);
        return p;
    }
    /** Move a platform by `d` in this step of `dt` seconds: every solid of it goes with it. */
    movePlatform(p, d, dt) {
        for (const s of p.solids) {
            s.e += d.e;
            s.n += d.n;
            s.h0 += d.h;
            s.h1 += d.h;
        }
        p.delta = add(p.delta, d);
        p.vel = dt > 0 ? scale(p.delta, 1 / dt) : v3();
    }
    /**
     * handoff: m6. Turn a platform by `dyaw` (compass, clockwise, rad) about the point `about` in this step: every solid
     * goes round with it. Call it before `movePlatform` in the same step (the turn is about where it was).
     */
    turnPlatform(p, about, dyaw) {
        if (!dyaw)
            return;
        const c = Math.cos(dyaw);
        const s = Math.sin(dyaw);
        for (const sd of p.solids) {
            const de = sd.e - about.e;
            const dn = sd.n - about.n;
            sd.e = about.e + de * c + dn * s;
            sd.n = about.n - de * s + dn * c;
            // A box's yaw is anticlockwise from east: a clockwise turn takes it back.
            if (sd.kind === 'box')
                sd.yaw -= dyaw;
        }
        p.turn = { e: about.e, n: about.n, yaw: (p.turn?.yaw ?? 0) + dyaw };
    }
    /** handoff: m6. The platform moved or turned in this step. */
    platformMoved(p) {
        return !!(p.delta.e || p.delta.n || p.delta.h || p.turn);
    }
    /** handoff: m6. Where a point resting on the platform is after this step's turn and move. */
    carried(p, pos) {
        let e = pos.e;
        let n = pos.n;
        if (p.turn) {
            const c = Math.cos(p.turn.yaw);
            const s = Math.sin(p.turn.yaw);
            const de = e - p.turn.e;
            const dn = n - p.turn.n;
            e = p.turn.e + de * c + dn * s;
            n = p.turn.n - de * s + dn * c;
        }
        return v3(e + p.delta.e, n + p.delta.n, pos.h + p.delta.h);
    }
    /** The platform a solid belongs to, if any. */
    platformOf(s) {
        return this.rideOf.get(s);
    }
    /**
     * The platform whose top a thing at (e, n) with its base at `h` rests on: the top of one of its solids within
     * `slack` metres of `h`, under the point or within `reach` of it. Undefined if it rests on anything else.
     */
    platformAt(e, n, h, slack = 0.3, reach = 0) {
        if (!this.platforms.length)
            return undefined;
        let best;
        let top = -Infinity;
        for (const p of this.platforms) {
            for (const s of p.solids) {
                if (Math.abs(s.h1 - h) > slack || s.h1 <= top)
                    continue;
                const inside = insideSolid2d(s, e, n) || (reach > 0 && [[reach, 0], [-reach, 0], [0, reach], [0, -reach]].some(([de, dn]) => insideSolid2d(s, e + de, n + dn)));
                if (!inside)
                    continue;
                best = p;
                top = s.h1;
            }
        }
        return best;
    }
    /** The platform a sphere of radius `r` centred at `p` is standing on, if any. */
    platformUnder(p, r) {
        if (!this.platforms.length)
            return undefined;
        const support = this.supportUnder(p, r);
        if (support.water)
            return undefined;
        return this.platformAt(p.e, p.n, support.h, 0.05, r * 0.6);
    }
    /** The highest top within `r` of (e, n): where to put a perch on a narrow wall or a ridge. */
    highestNear(e, n, r = 1.5) {
        let best = v3(e, n, this.cellTop(e, n));
        const step = 0.25;
        for (let de = -r; de <= r; de += step) {
            for (let dn = -r; dn <= r; dn += step) {
                if (de * de + dn * dn > r * r)
                    continue;
                const h = this.cellTop(e + de, n + dn);
                if (h > best.h + 0.05)
                    best = v3(e + de, n + dn, h);
            }
        }
        return best;
    }
    /**
     * handoff: (footing) A spot to stand at height `h` at or near (e, n): (e, n) itself if what is drawn there is at that
     * height (footAt), or a little below it (down to it), else the nearest point within 0.75 m that is, a little in from its edge; else (e, n) as given (a
     * point on a solid, a deck, a table). For perches set at a cell's top (cellTop, highestNear), which can be the top of
     * a roof that covers only part of the cell.
     */
    standOn(e, n, h) {
        const at = (pe, pn) => Math.abs(this.footAt(pe, pn) - h) <= 0.05;
        if (at(e, n))
            return v3(e, n, h);
        // On the slates a little below the given height (a perch set at the top of a cell of a sloping roof): down onto them.
        const here = this.footAt(e, n);
        if (here < h && here > h - 0.3)
            return v3(e, n, here);
        for (let r = 0.125; r <= 0.75 + 1e-6; r += 0.125) {
            for (let k = 0; k < 16; k++) {
                const a = (k * Math.PI) / 8;
                const pe = e + Math.sin(a) * r;
                const pn = n + Math.cos(a) * r;
                if (!at(pe, pn))
                    continue;
                // A little further in, where that is the same height too: the feet clear of the edge.
                const qe = e + Math.sin(a) * (r + 0.08);
                const qn = n + Math.cos(a) * (r + 0.08);
                return at(qe, qn) ? v3(qe, qn, h) : v3(pe, pn, h);
            }
        }
        return v3(e, n, h);
    }
    /** The ground people stand on at (e, n) (m ODN): the bare ground where it is known, else the top of the cell. */
    groundAt(e, n) {
        return this.ground ? this.ground(e, n) : this.cellTop(e, n);
    }
    addSolid(s) {
        this.solids.push(s);
        return s;
    }
    removeSolid(s) {
        const i = this.solids.indexOf(s);
        if (i >= 0)
            this.solids.splice(i, 1);
    }
    /** Top of the scenery in the cell holding (e, n) (m ODN): the finest grid that covers it, else the terrain. */
    cellTop(e, n) {
        for (const g of this.grids) {
            const i = Math.floor((e - g.e0) / g.cell);
            const j = Math.floor((n - g.n0) / g.cell);
            if (i < 0 || j < 0 || i >= g.nx || j >= g.ny)
                continue;
            const v = g.h[j * g.nx + i];
            return Number.isNaN(v) ? this.beyond(e, n) : v;
        }
        return this.beyond(e, n);
    }
    /**
     * handoff: (footing) The top of what is drawn at (e, n), to the bake's sample: cellTop, except where the cell holds
     * two levels (an eave, a chimney on the slates) and (e, n) is off the upper one, where it is the lower level. For sight
     * lines: a line that passes beside an eave, inside the eave's cell, is not blocked by it.
     */
    drawnTop(e, n) {
        for (const g of this.grids) {
            const i = Math.floor((e - g.e0) / g.cell);
            const j = Math.floor((n - g.n0) / g.cell);
            if (i < 0 || j < 0 || i >= g.nx || j >= g.ny)
                continue;
            const k = j * g.nx + i;
            const v = g.h[k];
            if (Number.isNaN(v))
                return this.beyond(e, n);
            const ss = g.ss ?? 4;
            const full = (1 << (ss * ss)) - 1;
            const cover = g.cover ? g.cover[k] : 0;
            if (cover === 0 || cover === full)
                return v;
            const si = Math.min(ss - 1, Math.floor(((e - g.e0) / g.cell - i) * ss));
            const sj = Math.min(ss - 1, Math.floor(((n - g.n0) / g.cell - j) * ss));
            return (cover >> (sj * ss + si)) & 1 ? v : v - (g.drop ? g.drop[k] : 0);
        }
        return this.beyond(e, n);
    }
    /**
     * handoff: (footing) The parts of the cell that holds (e, n), for the sphere: the whole cell at its top (or its
     * slope), or, where the bake says the cell holds two levels (an eave, a chimney on the slates), the samples at the top
     * (their bounding rectangle) and the whole cell at the lower level.
     */
    cellParts(e, n, out, seen) {
        for (const g of this.grids) {
            const i = Math.floor((e - g.e0) / g.cell);
            const j = Math.floor((n - g.n0) / g.cell);
            if (i < 0 || j < 0 || i >= g.nx || j >= g.ny)
                continue;
            const key = `${g.cell},${g.e0},${g.n0},${i},${j}`;
            if (seen.has(key))
                return;
            seen.add(key);
            const k = j * g.nx + i;
            const e0 = g.e0 + i * g.cell;
            const n0 = g.n0 + j * g.cell;
            const c = g.cell;
            const top0 = g.h[k];
            const top = Number.isNaN(top0) ? this.beyond(e0 + c / 2, n0 + c / 2) : top0;
            const ss = g.ss ?? 4;
            const full = (1 << (ss * ss)) - 1;
            const cover = g.cover && !Number.isNaN(top0) ? g.cover[k] : 0;
            const drop = g.drop && !Number.isNaN(top0) ? g.drop[k] : 0;
            if (cover === 0 || cover === full) {
                out.push({ e0, n0, e1: e0 + c, n1: n0 + c, h: cover === full ? NaN : top });
                return;
            }
            let si0 = ss;
            let si1 = -1;
            let sj0 = ss;
            let sj1 = -1;
            for (let b = 0; b < ss * ss; b++) {
                if (!((cover >> b) & 1))
                    continue;
                const si = b % ss;
                const sj = (b - si) / ss;
                si0 = Math.min(si0, si);
                si1 = Math.max(si1, si);
                sj0 = Math.min(sj0, sj);
                sj1 = Math.max(sj1, sj);
            }
            const u = c / ss;
            out.push({ e0, n0, e1: e0 + c, n1: n0 + c, h: top - drop });
            if (si1 >= 0)
                out.push({ e0: e0 + si0 * u, n0: n0 + sj0 * u, e1: e0 + (si1 + 1) * u, n1: n0 + (sj1 + 1) * u, h: top });
            return;
        }
        // Beyond every grid: the terrain, in 2 m squares.
        const c = 2;
        const e0 = Math.floor(e / c) * c;
        const n0 = Math.floor(n / c) * c;
        const key = `beyond,${e0},${n0}`;
        if (seen.has(key))
            return;
        seen.add(key);
        out.push({ e0, n0, e1: e0 + c, n1: n0 + c, h: this.beyond(e0 + c / 2, n0 + c / 2) });
    }
    /** The surface at (e, n), as cellTop, but where it is a solid's or a post's top the highest of those. */
    surfaceAt(e, n) {
        let h = this.cellTop(e, n);
        for (const s of this.solids)
            if (insideSolid2d(s, e, n))
                h = Math.max(h, s.h1);
        for (const s of this.postsNear(e, n, 0))
            if (insideSolid2d(s, e, n))
                h = Math.max(h, s.h1);
        for (const s of this.sceneryNear(e, n, 0, this.nearA))
            if (insideSolid2d(s, e, n))
                h = Math.max(h, s.h1);
        if (this.waterLevel > h)
            return { h: this.waterLevel, water: true };
        return { h, water: false };
    }
    /** Is (e, n) over open water (the scenery there lies below the water's surface)? */
    isWater(e, n) {
        return this.surfaceAt(e, n).water;
    }
    /**
     * Resolve a sphere (centre p, radius r) against the world: walls (cells, posts and solids rising more than `step`
     * above its feet) push it sideways, floors (and the water) push it up. Returns the corrected centre and the contacts.
     *
     * handoff: (footing) The feet are at the bottom of the sphere, under its centre, and stand only on what is under
     * them (footAt, a solid's or a post's top, the water): a roof that reaches under the side of the body but not under
     * the feet does not hold the gull up, so it does not stand out in the air beyond an eave. A step up within the body's
     * reach (a kerb, a stair, the slates uphill) still lifts it, unless the feet are over a drop.
     */
    collideSphere(p, r, step = STEP) {
        const pos = { ...p };
        const contacts = [];
        const parts = [];
        const seen = new Set();
        for (let iter = 0; iter < 3; iter++) {
            let moved = false;
            const feet = pos.h - r;
            // What is under the feet: the scenery, else a solid's or a post's top within a step, else the water.
            const under = this.footAt(pos.e, pos.n);
            let base = Math.max(under, this.waterAt(pos.e, pos.n, pos.h));
            for (const s of this.solids)
                if (s.h1 <= feet + step && s.h1 > base && insideSolid2d(s, pos.e, pos.n))
                    base = s.h1;
            // handoff: (solids) The scenery's solids near the sphere: a car's roof or a deck is a base as a solid's top is.
            const scen = this.sceneryNear(pos.e, pos.n, r + 0.01, this.nearA);
            for (const s of scen)
                if (s.h1 <= feet + step && s.h1 > base && insideSolid2d(s, pos.e, pos.n))
                    base = s.h1;
            let support = under <= feet + step ? under : -Infinity;
            // The cells under the footprint (each once): sampled at its centre and edges, which reaches every cell a disc
            // of this size can overlap when cells are at least as wide as the disc's radius.
            const reach = r + 0.01;
            parts.length = 0;
            seen.clear();
            for (const de of [-reach, 0, reach])
                for (const dn of [-reach, 0, reach])
                    this.cellParts(pos.e + de, pos.n + dn, parts, seen);
            for (const part of parts) {
                // Closest point of the part to the centre (2-D).
                const qe = Math.max(part.e0, Math.min(pos.e, part.e1));
                const qn = Math.max(part.n0, Math.min(pos.n, part.n1));
                const d2 = Math.hypot(pos.e - qe, pos.n - qn);
                if (d2 > r)
                    continue;
                const inside = d2 <= 1e-6;
                const top = Number.isNaN(part.h) ? (inside ? under : this.footAt(qe, qn)) : part.h;
                if (top <= feet + step) {
                    if (inside)
                        continue;
                    // A step up within reach: the sphere rests on it (within the disc at the contact height).
                    if (top > base + step)
                        continue;
                    const lift = Math.sqrt(Math.max(0, r * r - d2 * d2));
                    support = Math.max(support, top + lift - r);
                    continue;
                }
                if (inside && under < top - 1e-3) {
                    // The centre is over the lower part of a cell of two levels (beside a chimney's rectangle, an L of roof).
                    continue;
                }
                // A wall: push out sideways.
                if (d2 > 1e-6) {
                    const k = (r - d2 + 1e-4) / d2;
                    pos.e += (pos.e - qe) * k;
                    pos.n += (pos.n - qn) * k;
                    contacts.push({ normal: norm(v3(pos.e - qe, pos.n - qn, 0)), floor: false, water: false });
                }
                else {
                    // Inside the column: out by the nearest side, or up if the top is near.
                    if (top - feet < 0.9) {
                        pos.h = top + r;
                        contacts.push({ normal: v3(0, 0, 1), floor: true, water: false });
                    }
                    else {
                        const opts = [
                            [part.e0 - r - pos.e, 0],
                            [part.e1 + r - pos.e, 0],
                            [0, part.n0 - r - pos.n],
                            [0, part.n1 + r - pos.n],
                        ].sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
                        const [oe, on] = opts[0];
                        pos.e += oe;
                        pos.n += on;
                        contacts.push({ normal: norm(v3(oe, on, 0)), floor: false, water: false });
                    }
                }
                moved = true;
            }
            // Posts: thin uprights at their drawn thickness.
            for (const s of this.postsNear(pos.e, pos.n, reach)) {
                const c = collidePost(s, pos, r, step);
                if (!c)
                    continue;
                pos.e = c.pos.e;
                pos.n = c.pos.n;
                pos.h = c.pos.h;
                contacts.push(c.contact);
                if (!c.contact.floor)
                    moved = true;
            }
            // handoff: (solids) The scenery's solids: masts as posts, bodies and hulls as solids (looked up where the sphere is now).
            for (const s of this.sceneryNear(pos.e, pos.n, r + 0.01, this.nearA)) {
                const c = isPost(s) ? collidePost(s, pos, r, step) : collideSolid(s, pos, r, step);
                if (!c)
                    continue;
                pos.e = c.pos.e;
                pos.n = c.pos.n;
                pos.h = c.pos.h;
                contacts.push(c.contact);
                if (!c.contact.floor)
                    moved = true;
            }
            // Solids.
            for (const s of this.solids) {
                const c = collideSolid(s, pos, r, step);
                if (c) {
                    pos.e = c.pos.e;
                    pos.n = c.pos.n;
                    pos.h = c.pos.h;
                    contacts.push(c.contact);
                    if (!c.contact.floor)
                        moved = true;
                }
            }
            // Floors and water.
            const water = this.waterAt(pos.e, pos.n, pos.h);
            if (support > -Infinity && pos.h - r < support) {
                const n = this.floorNormal(pos.e, pos.n);
                pos.h = support + r;
                contacts.push({ normal: n, floor: true, water: false });
            }
            if (pos.h - r < water && water >= support) {
                pos.h = water + r;
                contacts.push({ normal: v3(0, 0, 1), floor: true, water: true });
            }
            if (!moved)
                break;
        }
        return { pos, contacts };
    }
    /** Normal of the scenery's surface at (e, n), from the slope of what the feet stand on (for landing on roofs). */
    floorNormal(e, n) {
        const d = 0.25;
        const he = this.footAt(e + d, n) - this.footAt(e - d, n);
        const hn = this.footAt(e, n + d) - this.footAt(e, n - d);
        // Steps taller than a step are walls, not slope.
        const ge = Math.abs(he) > STEP ? 0 : he / (2 * d);
        const gn = Math.abs(hn) > STEP ? 0 : hn / (2 * d);
        return norm(v3(-ge, -gn, 1));
    }
    /**
     * The support height under a sphere at p (for walking and standing), or -Infinity: what is under its feet (the
     * middle of it), within `step` of them. handoff: (footing) Not what is under the edge of the body: a gull whose feet
     * are over the drop beyond an eave has nothing under it.
     */
    supportUnder(p, r, step = STEP) {
        let best = -Infinity;
        let water = false;
        const feet = p.h - r;
        const top = this.footAt(p.e, p.n);
        if (top <= feet + step)
            best = top;
        for (const s of this.solids) {
            if (insideSolid2d(s, p.e, p.n) && s.h1 <= feet + step && s.h1 > best)
                best = s.h1;
        }
        for (const s of this.postsNear(p.e, p.n, 0)) {
            if (insideSolid2d(s, p.e, p.n) && s.h1 <= feet + step && s.h1 > best)
                best = s.h1;
        }
        for (const s of this.sceneryNear(p.e, p.n, 0, this.nearA)) {
            if (insideSolid2d(s, p.e, p.n) && s.h1 <= feet + step && s.h1 > best)
                best = s.h1;
        }
        const wl = this.waterAt(p.e, p.n, p.h);
        if (wl > best) {
            best = wl;
            water = true;
        }
        return { h: best, water };
    }
    /** Whether a straight line from a to b is clear of the scenery and of solids that block sight. */
    lineOfSight(a, b) {
        const d = dist(a, b);
        const steps = Math.max(2, Math.ceil(d / 0.4));
        const seen = new Set();
        // The scenery's solids are tested on the line less its last half metre at each end (the eye and the target).
        const a0 = d > 1.2 ? lerp3(a, b, 0.5 / d) : a;
        const b0 = d > 1.2 ? lerp3(a, b, 1 - 0.5 / d) : b;
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            // The last half metre at each end is the eye and the target themselves.
            if (t * d < 0.5 || (1 - t) * d < 0.5)
                continue;
            const p = lerp3(a, b, t);
            if (this.drawnTop(p.e, p.n) > p.h + 0.05)
                return false;
            // handoff: (footing) A post as thick as a head hides what is behind it; a lamp standard does not.
            if (this.posts.length)
                for (const s of this.postsNear(p.e, p.n, 0.25))
                    if (s.sight && segmentHitsSolid(s, a, b))
                        return false;
            // handoff: (solids) The scenery's solids that hide what is behind them (a car's body, a hull: `sight` set), each
            // tested once along the whole line.
            if (this.scenery.all.length) {
                for (const s of this.sceneryNear(p.e, p.n, 0.25, this.nearB)) {
                    if (!s.sight || seen.has(s))
                        continue;
                    seen.add(s);
                    if (segmentHitsSolid(s, a0, b0))
                        return false;
                }
            }
        }
        for (const s of this.solids)
            if (s.sight !== false && segmentHitsSolid(s, a, b))
                return false;
        return true;
    }
    /**
     * First point on the segment a→b inside the scenery, a solid or the water, or undefined. handoff: m5. With `ahead`
     * (s), a platform's solids are tested where they will be by then, and a point on one is given where that spot of
     * it is now (a drop that will land on a moving deck is marked on the deck).
     */
    raycast(a, b, ahead = 0) {
        const d = dist(a, b);
        const steps = Math.max(1, Math.ceil(d / 0.2));
        let prev = a;
        for (let i = 1; i <= steps; i++) {
            const p = lerp3(a, b, i / steps);
            for (const s of this.solids) {
                const pl = ahead > 0 ? this.rideOf.get(s) : undefined;
                if (pl && (pl.vel.e || pl.vel.n || pl.vel.h)) {
                    const back = scale(pl.vel, -ahead);
                    const q = add(p, back);
                    if (segmentHitsSolid(s, add(prev, back), q))
                        return { point: { ...q, h: Math.min(q.h, s.h1) }, normal: v3(0, 0, 1), water: false, solid: s };
                    continue;
                }
                if (segmentHitsSolid(s, prev, p))
                    return { point: { ...p, h: Math.min(p.h, s.h1) }, normal: v3(0, 0, 1), water: false, solid: s };
            }
            // handoff: (footing) The posts, and the scenery where the feet would meet it (footAt: an eave as drawn).
            for (const s of this.postsNear(p.e, p.n, 0.2))
                if (segmentHitsSolid(s, prev, p))
                    return { point: { ...p, h: Math.min(p.h, s.h1) }, normal: v3(0, 0, 1), water: false, solid: s };
            // handoff: (solids) The scenery's solids: a drop lands on a car's roof or a deck.
            // Where the line meets one, found to a millimetre or so, and given at its top, as a look that meets a wall of the
            // grid is (a look along a deck meets the side of its next step up, or the bow; the landing assist stands the gull on it).
            for (const s of this.sceneryNear(p.e, p.n, 0.2, this.nearB)) {
                if (!segmentHitsSolid(s, prev, p))
                    continue;
                let lo = 0;
                let hi = 1;
                for (let k = 0; k < 8; k++) {
                    const mid = (lo + hi) / 2;
                    if (segmentHitsSolid(s, prev, lerp3(prev, p, mid)))
                        hi = mid;
                    else
                        lo = mid;
                }
                const q = lerp3(prev, p, hi);
                return { point: { ...q, h: s.h1 }, normal: v3(0, 0, 1), water: false, solid: s };
            }
            const top = this.footAt(p.e, p.n);
            const wl = this.waterAt(p.e, p.n, p.h);
            if (p.h <= top && top >= wl)
                return { point: { ...p, h: top }, normal: this.floorNormal(p.e, p.n), water: false };
            if (p.h <= wl)
                return { point: { ...p, h: wl }, normal: v3(0, 0, 1), water: true };
            prev = p;
        }
        return undefined;
    }
}
/** Is (e, n) inside the solid's footprint? */
export function insideSolid2d(s, e, n) {
    if (s.kind === 'cyl')
        return Math.hypot(e - s.e, n - s.n) <= s.r;
    const c = Math.cos(-s.yaw);
    const sn = Math.sin(-s.yaw);
    const de = e - s.e;
    const dn = n - s.n;
    const x = de * c - dn * sn;
    const y = de * sn + dn * c;
    return Math.abs(x) <= s.hx && Math.abs(y) <= s.hy;
}
/** Closest point of a solid's footprint to (e, n), and whether (e, n) is inside. */
function closest2d(s, e, n) {
    if (s.kind === 'cyl') {
        const de = e - s.e;
        const dn = n - s.n;
        const d = Math.hypot(de, dn);
        if (d <= s.r)
            return { e, n, inside: true };
        return { e: s.e + (de / d) * s.r, n: s.n + (dn / d) * s.r, inside: false };
    }
    const c = Math.cos(-s.yaw);
    const sn = Math.sin(-s.yaw);
    const de = e - s.e;
    const dn = n - s.n;
    const x = de * c - dn * sn;
    const y = de * sn + dn * c;
    const qx = Math.max(-s.hx, Math.min(s.hx, x));
    const qy = Math.max(-s.hy, Math.min(s.hy, y));
    const inside = qx === x && qy === y;
    // Back to e/n.
    const c2 = Math.cos(s.yaw);
    const s2 = Math.sin(s.yaw);
    return { e: s.e + qx * c2 - qy * s2, n: s.n + qx * s2 + qy * c2, inside };
}
function collideSolid(s, p, r, step) {
    if (p.h - r > s.h1 || p.h + r < s.h0)
        return undefined;
    const q = closest2d(s, p.e, p.n);
    const d = Math.hypot(p.e - q.e, p.n - q.n);
    if (!q.inside && d > r)
        return undefined;
    const feet = p.h - r;
    if (s.h1 <= feet + step || (q.inside && s.h1 - feet < 0.6)) {
        // On top of it.
        const lift = q.inside ? r : Math.sqrt(Math.max(0, r * r - d * d));
        const h = s.h1 + lift;
        if (p.h >= h)
            return undefined;
        return { pos: { ...p, h }, contact: { normal: v3(0, 0, 1), floor: true, water: false } };
    }
    if (q.inside) {
        // Up into it from underneath (a roof, a deckhead, a pipe overhead): back down, when that is the shorter way out.
        if (p.h < s.h0) {
            const below = p.h + r - s.h0;
            const side = s.kind === 'cyl' ? s.r - Math.hypot(p.e - s.e, p.n - s.n) : sideDepth(s, p);
            if (below < side + r)
                return { pos: { ...p, h: s.h0 - r - 1e-4 }, contact: { normal: v3(0, 0, -1), floor: false, water: false } };
        }
        // Inside: out the nearest way sideways (rare: only at speed).
        if (s.kind === 'cyl') {
            const de = p.e - s.e || 1e-3;
            const dn = p.n - s.n;
            const l = Math.hypot(de, dn);
            const k = (s.r + r) / l;
            const pos = { e: s.e + de * k, n: s.n + dn * k, h: p.h };
            return { pos, contact: { normal: norm(v3(de, dn, 0)), floor: false, water: false } };
        }
        const c = Math.cos(-s.yaw);
        const sn = Math.sin(-s.yaw);
        const x = (p.e - s.e) * c - (p.n - s.n) * sn;
        const y = (p.e - s.e) * sn + (p.n - s.n) * c;
        const ox = s.hx - Math.abs(x);
        const oy = s.hy - Math.abs(y);
        let nx = 0;
        let ny = 0;
        let lx = x;
        let ly = y;
        if (ox < oy) {
            nx = Math.sign(x) || 1;
            lx = nx * (s.hx + r);
        }
        else {
            ny = Math.sign(y) || 1;
            ly = ny * (s.hy + r);
        }
        const c2 = Math.cos(s.yaw);
        const s2 = Math.sin(s.yaw);
        const pos = { e: s.e + lx * c2 - ly * s2, n: s.n + lx * s2 + ly * c2, h: p.h };
        return { pos, contact: { normal: norm(v3(nx * c2 - ny * s2, nx * s2 + ny * c2, 0)), floor: false, water: false } };
    }
    const k = (r - d + 1e-4) / Math.max(d, 1e-6);
    const pos = { e: p.e + (p.e - q.e) * k, n: p.n + (p.n - q.n) * k, h: p.h };
    return { pos, contact: { normal: norm(v3(p.e - q.e, p.n - q.n, 0)), floor: false, water: false } };
}
/**
 * handoff: (footing) A sphere against a post: on its top if the feet are over it (a gull may stand on a lamp), else
 * pushed out round its side, unless the body passes over its top. A thin thing, so no step up onto it from beside.
 */
function collidePost(s, p, r, step) {
    if (p.h - r > s.h1 || p.h + r < s.h0)
        return undefined;
    const de = p.e - s.e;
    const dn = p.n - s.n;
    const d = Math.hypot(de, dn);
    const feet = p.h - r;
    if (d <= s.r && (s.h1 <= feet + step || s.h1 - feet < 0.6)) {
        const h = s.h1 + r;
        if (p.h >= h)
            return undefined;
        return { pos: { ...p, h }, contact: { normal: v3(0, 0, 1), floor: true, water: false } };
    }
    if (d > s.r + r)
        return undefined;
    // The body clears its top.
    if (s.h1 <= feet + 0.12)
        return undefined;
    // Under its foot (a post hanging over nothing: never, but a sphere below h0 is not inside it).
    if (p.h < s.h0)
        return undefined;
    const ue = d > 1e-6 ? de / d : 1;
    const un = d > 1e-6 ? dn / d : 0;
    const out = s.r + r + 1e-4;
    return { pos: { e: s.e + ue * out, n: s.n + un * out, h: p.h }, contact: { normal: v3(ue, un, 0), floor: false, water: false, post: true } };
}
/** How far a point inside a box's footprint is from its nearest side (m). */
function sideDepth(s, p) {
    const c = Math.cos(-s.yaw);
    const sn = Math.sin(-s.yaw);
    const x = (p.e - s.e) * c - (p.n - s.n) * sn;
    const y = (p.e - s.e) * sn + (p.n - s.n) * c;
    return Math.min(s.hx - Math.abs(x), s.hy - Math.abs(y));
}
/** Does the segment a→b pass through the solid? (Sampled: the segments here are short.) */
export function segmentHitsSolid(s, a, b) {
    const d = dist(a, b);
    const steps = Math.max(1, Math.ceil(d / 0.1));
    for (let i = 0; i <= steps; i++) {
        const p = lerp3(a, b, i / steps);
        if (p.h >= s.h0 && p.h <= s.h1 && insideSolid2d(s, p.e, p.n))
            return true;
    }
    return false;
}
