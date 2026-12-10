/** A gangway's width (m, E). */
export const GANGWAY_WIDTH = 1.3;
/** Contact stiffness and damping (N/m, N s/m) of fixed jetties and of floating pontoons on their fenders (E). */
export const PIER_CONTACT = { fixed: { stiffness: 2e5, damping: 5e3 }, floating: { stiffness: 8e4, damping: 4e3 } };
/** Signed area of a ring in (e, n), > 0 counter-clockwise seen from above. */
function signedArea(r) {
    let a = 0;
    for (let i = 0; i < r.length; i++) {
        const p = r[i];
        const q = r[(i + 1) % r.length];
        a += p.e * q.n - q.e * p.n;
    }
    return a / 2;
}
function clockwise(r) {
    return signedArea(r) > 0 ? [...r].reverse() : r;
}
/** Triangles of a simple polygon (ear clipping), each clockwise. */
export function triangulate(ring) {
    // Work counter-clockwise: an ear is a convex corner with no other vertex inside its triangle.
    const pts = signedArea(ring) < 0 ? [...ring].reverse() : [...ring];
    // Drop a closing duplicate of the first point.
    if (pts.length > 3 && pts[0].n === pts[pts.length - 1].n && pts[0].e === pts[pts.length - 1].e)
        pts.pop();
    const idx = pts.map((_, i) => i);
    const out = [];
    const cross = (a, b, c) => (b.e - a.e) * (c.n - a.n) - (b.n - a.n) * (c.e - a.e);
    const inside = (p, a, b, c) => cross(a, b, p) > 0 && cross(b, c, p) > 0 && cross(c, a, p) > 0;
    let guard = 0;
    while (idx.length > 3 && guard++ < 10000) {
        let clipped = false;
        for (let k = 0; k < idx.length; k++) {
            const a = pts[idx[(k + idx.length - 1) % idx.length]];
            const b = pts[idx[k]];
            const c = pts[idx[(k + 1) % idx.length]];
            if (cross(a, b, c) <= 1e-9)
                continue;
            if (idx.some((j) => { const p = pts[j]; return p !== a && p !== b && p !== c && inside(p, a, b, c); }))
                continue;
            out.push(clockwise([a, b, c]));
            idx.splice(k, 1);
            clipped = true;
            break;
        }
        // Degenerate input (collinear or self-touching): stop rather than loop.
        if (!clipped)
            break;
    }
    if (idx.length === 3)
        out.push(clockwise(idx.map((j) => pts[j])));
    return out;
}
function piece(pier, label, floating, pts, soft = false) {
    const n = pts.reduce((a, p) => a + p.n, 0) / pts.length;
    const e = pts.reduce((a, p) => a + p.e, 0) / pts.length;
    const radius = Math.max(...pts.map((p) => Math.hypot(p.n - n, p.e - e)));
    return soft ? { pier, label, floating, soft, pts, n, e, radius } : { pier, label, floating, pts, n, e, radius };
}
/** Convex pieces for every pier in the data. */
export function pierPieces(piers) {
    const out = [];
    /** One rectangle along a segment, `h` either side, grown by `grow` at each end. */
    const rectangle = (e0, n0, e1, n1, h, grow) => {
        const L = Math.hypot(e1 - e0, n1 - n0);
        if (L < 1e-6)
            return undefined;
        const ue = (e1 - e0) / L;
        const un = (n1 - n0) / L;
        // Across the segment (to its right), and along it grown at each end.
        const xe = un;
        const xn = -ue;
        const a = { e: e0 - ue * grow, n: n0 - un * grow };
        const b = { e: e1 + ue * grow, n: n1 + un * grow };
        return clockwise([
            { e: a.e + xe * h, n: a.n + xn * h },
            { e: b.e + xe * h, n: b.n + xn * h },
            { e: b.e - xe * h, n: b.n - xn * h },
            { e: a.e - xe * h, n: a.n - xn * h },
        ]);
    };
    piers.forEach((p, i) => {
        const label = p.name ? p.name : p.floating ? 'a pontoon' : 'a jetty';
        if (p.line && p.line.length >= 2) {
            const h = Math.max(0.5, (p.width ?? 2) / 2);
            for (let k = 1; k < p.line.length; k++) {
                const [e0, n0] = p.line[k - 1];
                const [e1, n1] = p.line[k];
                const rect = rectangle(e0, n0, e1, n1, h, h);
                if (rect)
                    out.push(piece(i, label, p.floating, rect, p.soft));
            }
        }
        else if (p.poly && p.poly.length >= 3) {
            for (const t of triangulate(p.poly.map(([e, n]) => ({ e, n }))))
                out.push(piece(i, label, p.floating, t));
        }
        if (p.gangway) {
            const { shore, pontoon } = p.gangway;
            const rect = rectangle(shore[0], shore[1], pontoon[0], pontoon[1], GANGWAY_WIDTH / 2, 0);
            if (rect)
                out.push(piece(i, `${label} gangway`, false, rect));
        }
    });
    return out;
}
/** Pieces near a point, from a grid of 25 m cells (each piece listed in every cell its bounds touch). */
export class PierGrid {
    pieces;
    cells = new Map();
    static CELL = 25;
    constructor(pieces) {
        this.pieces = pieces;
        const C = PierGrid.CELL;
        pieces.forEach((pc, k) => {
            for (let i = Math.floor((pc.n - pc.radius) / C); i <= Math.floor((pc.n + pc.radius) / C); i++) {
                for (let j = Math.floor((pc.e - pc.radius) / C); j <= Math.floor((pc.e + pc.radius) / C); j++) {
                    const key = `${i},${j}`;
                    const list = this.cells.get(key) ?? [];
                    list.push(k);
                    this.cells.set(key, list);
                }
            }
        });
    }
    /** Whether any piece comes within `reach` (m) of (n, e) (inside one counts). */
    within(n, e, reach) {
        for (const k of this.near(n, e, reach, []))
            if (distanceToConvex(this.pieces[k].pts, n, e) <= reach)
                return true;
        return false;
    }
    /** Indices of pieces whose cells are within `reach` (m) of (n, e), each once. */
    near(n, e, reach, out = []) {
        out.length = 0;
        const C = PierGrid.CELL;
        for (let i = Math.floor((n - reach) / C); i <= Math.floor((n + reach) / C); i++) {
            for (let j = Math.floor((e - reach) / C); j <= Math.floor((e + reach) / C); j++) {
                const list = this.cells.get(`${i},${j}`);
                if (list)
                    for (const k of list)
                        if (!out.includes(k))
                            out.push(k);
            }
        }
        return out;
    }
}
/** Distance (m) from a point to a convex polygon (0 inside). */
export function distanceToConvex(pts, n, e) {
    let inside = true;
    let sign = 0;
    let best = Infinity;
    for (let k = 0; k < pts.length; k++) {
        const a = pts[k];
        const b = pts[(k + 1) % pts.length];
        const dn = b.n - a.n;
        const de = b.e - a.e;
        const cross = dn * (e - a.e) - de * (n - a.n);
        if (cross !== 0) {
            const sg = Math.sign(cross);
            if (sign === 0)
                sign = sg;
            else if (sg !== sign)
                inside = false;
        }
        const L2 = dn * dn + de * de || 1;
        const t = Math.min(1, Math.max(0, ((n - a.n) * dn + (e - a.e) * de) / L2));
        best = Math.min(best, Math.hypot(n - a.n - t * dn, e - a.e - t * de));
    }
    return inside ? 0 : best;
}
