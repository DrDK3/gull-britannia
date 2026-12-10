/** The solids of a shape at a pose: a ScenerySolid box for each box and a post (a cyl tagged 'post') for each post. */
export function placeShape(shape, pose, o) {
    const k = pose.scale ?? 1;
    const c = Math.cos(pose.heading);
    const s = Math.sin(pose.heading);
    const sp = Math.sin(pose.pitch ?? 0);
    const sr = Math.sin(pose.roll ?? 0);
    // A point of the model frame (x, z) in e and n: +x is (cos, −sin), +z is (−sin, −cos) for a bow on `heading`.
    const at = (x, z) => [pose.e + k * (x * c - z * s), pose.n - k * (x * s + z * c)];
    // How much higher the shape's middle at (x, z) is drawn for its pitch and roll.
    const tip = (x, z) => k * (-z * sp + x * sr);
    const out = [];
    const put = (sd, y0, y1) => {
        if (o.float)
            sd.float = { d0: y0, d1: y1, bed: o.float.bed };
        if (o.group !== undefined)
            sd.group = o.group;
        out.push(sd);
    };
    for (const b of shape.boxes) {
        const xc = (b.x0 + b.x1) / 2;
        const zc = (b.z0 + b.z1) / 2;
        const [e, n] = at(xc, zc);
        const dy = tip(xc, zc);
        const y0 = k * b.y0 + dy;
        const y1 = k * b.y1 + dy;
        put({ kind: 'box', e, n, yaw: -pose.heading, hx: (k * (b.x1 - b.x0)) / 2, hy: (k * (b.z1 - b.z0)) / 2, h0: pose.h + y0, h1: pose.h + y1, sight: o.sight, tag: o.tag }, y0, y1);
    }
    for (const p of shape.posts) {
        const [e, n] = at(p.x, p.z);
        const dy = tip(p.x, p.z);
        const y0 = k * p.y0 + dy;
        const y1 = k * p.y1 + dy;
        put({ kind: 'cyl', e, n, r: k * p.r, h0: pose.h + y0, h1: pose.h + y1, sight: k * p.r >= 0.1, tag: 'post' }, y0, y1);
    }
    return out;
}
export const shapeFromData = (d) => ({
    boxes: d.b.map(([x0, x1, z0, z1, y0, y1]) => ({ x0: x0, x1: x1, z0: z0, z1: z1, y0: y0, y1: y1 })),
    posts: d.p.map(([x, z, y0, y1, r]) => ({ x: x, z: z, y0: y0, y1: y1, r: r })),
});
const cm = (v) => Math.round(v * 100) / 100;
export const shapeToData = (s) => ({
    b: s.boxes.map((b) => [b.x0, b.x1, b.z0, b.z1, b.y0, b.y1].map(cm)),
    p: s.posts.map((p) => [p.x, p.z, p.y0, p.y1, p.r].map(cm)),
});
/** The pose a thing is drawn and met at, for the lie of the tide. */
export function poseOf(t, lie = 'ebb') {
    const [e, n, heading, h, pitch, roll, scale] = t.at;
    if (lie === 'flood' && t.flood)
        return { e: t.flood[0], n: t.flood[1], heading: t.flood[2], h, pitch, roll, scale };
    return { e, n, heading, h, pitch, roll, scale };
}
/** The solids of a list, each thing at its pose for the lie of the tide. */
export function listSolids(l, lie = 'ebb') {
    const shapes = l.shapes.map(shapeFromData);
    const out = [];
    for (const t of l.things) {
        const shape = shapes[t.shape];
        if (!shape)
            continue;
        out.push(...placeShape(shape, poseOf(t, lie), { tag: l.tag, group: t.group ?? l.kind, sight: l.sight, float: l.afloat ? { bed: t.bed ?? -Infinity } : undefined }));
    }
    return out;
}
/** Give the world every list, the moored boats lying to `lie`. */
export function addSceneryLists(w, lists, lie = 'ebb') {
    for (const l of lists)
        w.addScenery(listSolids(l, lie));
}
/** The tide's period (ms): semi-diurnal, 12 h 25 min. */
const TIDE_MS = 12.42 * 3600 * 1000;
/**
 * Which way the moored boats lie for a file that starts at `startMs` with a high water at `hwMs` (both ms, UTC): to
 * the flood while the tide is rising (the high water within the next half period), else to the ebb. A moored boat
 * swings only at the turn of the tide, and a file is shorter than a tide, so she lies one way for the whole file.
 */
export function lieOf(startMs, hwMs) {
    const ahead = (((hwMs - startMs) % TIDE_MS) + TIDE_MS) % TIDE_MS;
    return ahead > 0 && ahead < TIDE_MS / 2 ? 'flood' : 'ebb';
}
