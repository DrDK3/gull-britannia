export function sampleGrid(g, n, e) {
    const x = Math.min(Math.max((e - g.e0) / g.cell - 0.5, 0), g.nx - 1.000001);
    const y = Math.min(Math.max((n - g.n0) / g.cell - 0.5, 0), g.ny - 1.000001);
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const v = g.values;
    const k = j * g.nx + i;
    return (v[k] * (1 - fx) + v[k + 1] * fx) * (1 - fy) + (v[k + g.nx] * (1 - fx) + v[k + g.nx + 1] * fx) * fy;
}
/** Gradient (∂/∂n, ∂/∂e) by central differences over ±h metres. */
export function gridGradient(g, n, e, h = g.cell / 2) {
    return {
        n: (sampleGrid(g, n + h, e) - sampleGrid(g, n - h, e)) / (2 * h),
        e: (sampleGrid(g, n, e + h) - sampleGrid(g, n, e - h)) / (2 * h),
    };
}
/** Decode a little-endian Int16 grid (optionally one component of several stacked grids). */
export function int16Grid(buf, spec, scale, component = 0) {
    const count = spec.nx * spec.ny;
    const view = new DataView(buf, component * count * 2, count * 2);
    const values = new Float32Array(count);
    for (let k = 0; k < count; k++)
        values[k] = view.getInt16(k * 2, true) * scale;
    return { ...spec, values };
}
