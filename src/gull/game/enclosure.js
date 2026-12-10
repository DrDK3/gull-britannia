export class Frame {
    e;
    n;
    yaw;
    constructor(e, n, 
    /** Compass heading of +a (rad, 0 north, clockwise). */
    yaw) {
        this.e = e;
        this.n = n;
        this.yaw = yaw;
    }
    /** The town's (e, n) of a point `a` along and `c` across. */
    at(a, c) {
        const s = Math.sin(this.yaw);
        const k = Math.cos(this.yaw);
        return { e: this.e + a * s + c * k, n: this.n + a * k - c * s };
    }
    /** The frame's (a, c) of a point in the town. */
    local(p) {
        const de = p.e - this.e;
        const dn = p.n - this.n;
        const s = Math.sin(this.yaw);
        const k = Math.cos(this.yaw);
        return { a: de * s + dn * k, c: de * k - dn * s };
    }
    /** The compass heading of a direction given along and across. */
    heading(da, dc) {
        const s = Math.sin(this.yaw);
        const k = Math.cos(this.yaw);
        return Math.atan2(da * s + dc * k, da * k - dc * s);
    }
    /** A box solid from a0 to a1 along, c0 to c1 across, h0 to h1 high. */
    box(a0, a1, c0, c1, h0, h1, tag) {
        const mid = this.at((a0 + a1) / 2, (c0 + c1) / 2);
        // A box's own x is across (the right of the heading) and its y along: world.ts turns it by −yaw from east.
        return { kind: 'box', e: mid.e, n: mid.n, yaw: -this.yaw, hx: Math.abs(c1 - c0) / 2, hy: Math.abs(a1 - a0) / 2, h0, h1, tag };
    }
    /** A room from a0 to a1 along and c0 to c1 across (its middle need not be on the frame's line). */
    room(id, name, a0, a1, c0, c1, h0, h1, view = true) {
        const mid = this.at((a0 + a1) / 2, (c0 + c1) / 2);
        return { id, name, e: mid.e, n: mid.n, yaw: this.yaw, halfLen: Math.abs(a1 - a0) / 2, halfWid: Math.abs(c1 - c0) / 2, h0, h1, view };
    }
}
/** The walls, floor, roof and bulkheads of a plan as solids, and its compartments as rooms. */
export function buildEnclosure(p) {
    const F = p.frame;
    const w = p.halfWidth;
    const t = p.wall;
    const comps = [...p.compartments].sort((x, y) => x.a0 - y.a0);
    const A0 = comps[0].a0;
    const A1 = comps[comps.length - 1].a1;
    const solids = [];
    const box = (a0, a1, c0, c1, h0, h1, tag) => {
        if (a1 - a0 > 1e-3 && c1 - c0 > 1e-3 && h1 - h0 > 1e-3)
            solids.push(F.box(a0, a1, c0, c1, h0, h1, tag));
    };
    // The floor, the sides and the ends.
    box(A0 - t, A1 + t, -w - t, w + t, p.bottom, p.floor, 'floor');
    box(A0 - t, A1 + t, -w - t, -w, p.floor, p.roof, 'wall');
    box(A0 - t, A1 + t, w, w + t, p.floor, p.roof, 'wall');
    box(A0 - t, A0, -w, w, p.floor, p.roof, 'wall');
    box(A1, A1 + t, -w, w, p.floor, p.roof, 'wall');
    // The roof, cut round the hatches: strips along the frame between the hatches' ends, each strip whole or cut across.
    const cuts = new Set([A0, A1]);
    for (const h of p.hatches) {
        cuts.add(Math.max(A0, Math.min(A1, h.a0)));
        cuts.add(Math.max(A0, Math.min(A1, h.a1)));
    }
    const xs = [...cuts].sort((x, y) => x - y);
    for (let i = 0; i + 1 < xs.length; i++) {
        const a0 = xs[i];
        const a1 = xs[i + 1];
        const mid = (a0 + a1) / 2;
        const over = p.hatches.filter((h) => h.a0 < mid && h.a1 > mid).sort((x, y) => x.c0 - y.c0);
        let c = -w;
        for (const h of over) {
            box(a0, a1, c, h.c0, p.ceiling, p.roof, 'roof');
            c = h.c1;
        }
        box(a0, a1, c, w, p.ceiling, p.roof, 'roof');
    }
    // The bulkheads: whole except for the door (a sill under it, a lintel over it) and the pipe gaps.
    const d = p.door;
    const gaps = [...(p.gaps ?? [])].sort((x, y) => x.c0 - y.c0);
    for (let i = 1; i < comps.length; i++) {
        const a = comps[i].a0;
        const a0 = a - t / 2;
        const a1 = a + t / 2;
        // Below the gaps: whole, but for the door.
        const low = Math.min(...gaps.map((g) => g.from), p.ceiling - p.floor);
        box(a0, a1, -w, d.c0, p.floor, p.floor + low, 'bulkhead');
        box(a0, a1, d.c1, w, p.floor, p.floor + low, 'bulkhead');
        box(a0, a1, d.c0, d.c1, p.floor, p.floor + d.sill, 'sill');
        box(a0, a1, d.c0, d.c1, p.floor + d.lintel, p.floor + low, 'lintel');
        // Above: whole across (over the door too), but for the gaps.
        let c = -w;
        for (const g of gaps) {
            const from = p.floor + g.from;
            box(a0, a1, c, g.c0, p.floor + low, p.ceiling, 'bulkhead');
            if (from > p.floor + low)
                box(a0, a1, g.c0, g.c1, p.floor + low, from, 'bulkhead');
            c = g.c1;
        }
        box(a0, a1, c, w, p.floor + low, p.ceiling, 'bulkhead');
    }
    // Each compartment is a room the camera may be in.
    const rooms = comps.map((k) => F.room(k.id, k.name, k.a0, k.a1, -w, w, p.floor, p.ceiling, true));
    return { solids, rooms };
}
