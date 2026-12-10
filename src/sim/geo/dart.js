import { gridGradient, int16Grid, sampleGrid } from './grid';
/**
 * The River Dart data used by the physics: one elevation grid for land, drying areas and (provisional) bed,
 * and the provisional tidal-stream pattern. Pure data; the app fetches the files, tests read them from disk.
 */
export class DartGeo {
    manifest;
    elevation;
    tidal;
    river;
    cdBelowOdn;
    /** False when the stream grid was missing: the pattern is then zero everywhere. */
    hasStream;
    constructor(manifest, elevation, currentGrid) {
        this.manifest = manifest;
        const m = manifest;
        this.elevation = int16Grid(elevation, m.elevation, m.elevation.scale);
        const c = m.current;
        this.hasStream = currentGrid !== undefined;
        const current = currentGrid ?? new ArrayBuffer(c.nx * c.ny * 2 * c.components.length);
        const comp = (name) => {
            const k = c.components.indexOf(name);
            if (k < 0)
                throw new Error(`current.bin has no component ${name}`);
            return int16Grid(current, c, c.scale, k);
        };
        this.tidal = { e: comp('tidal_ve'), n: comp('tidal_vn') };
        this.river = { e: comp('river_ve'), n: comp('river_vn') };
        this.cdBelowOdn = m.verticalDatum.chartDatumBelowOdn;
    }
    /**
     * The towns' finer ground as the picture draws it (4 m, quays filled; src/app/geoLoader.ts `physicsGround`).
     * Where it stands above the 8 m grid it is the ground: a boat meets the rocks and quays the picture shows instead
     * of sailing on into them (owner, 6 Nov 2026: the Squib going through solid objects). Absent in tests that load
     * the 8 m grid alone.
     */
    fine;
    /** Use the towns' finer ground (or none) wherever it is above the 8 m grid. */
    setFinerGround(g) {
        this.fine = g;
    }
    /** The finer ground at (n, e) (bilinear between cell centres), or -Infinity outside it. */
    fineAt(n, e) {
        const g = this.fine;
        const x = (e - g.e0) / g.cell - 0.5;
        const y = (n - g.n0) / g.cell - 0.5;
        if (!(x >= 0 && y >= 0 && x < g.nx - 1 && y < g.ny - 1))
            return -Infinity;
        const i = Math.floor(x);
        const j = Math.floor(y);
        const fx = x - i;
        const fy = y - j;
        const v = g.values;
        const k = j * g.nx + i;
        return (v[k] * (1 - fx) + v[k + 1] * fx) * (1 - fy) + (v[k + g.nx] * (1 - fx) + v[k + g.nx + 1] * fx) * fy;
    }
    bedElevation(n, e) {
        const b = sampleGrid(this.elevation, n, e);
        if (!this.fine)
            return b;
        const f = this.fineAt(n, e);
        return f > b ? f : b;
    }
    bedGradient(n, e) {
        if (!this.fine || this.fineAt(n, e) === -Infinity)
            return gridGradient(this.elevation, n, e);
        // The ground as used (the higher of the two grids), by central differences over ±1 m.
        const h = 1;
        return {
            n: (this.bedElevation(n + h, e) - this.bedElevation(n - h, e)) / (2 * h),
            e: (this.bedElevation(n, e + h) - this.bedElevation(n, e - h)) / (2 * h),
        };
    }
    /** Ebb-direction stream patterns (unit mean speed across the entrance). */
    streamPattern(n, e) {
        return {
            tidal: { n: sampleGrid(this.tidal.n, n, e), e: sampleGrid(this.tidal.e, n, e) },
            river: { n: sampleGrid(this.river.n, n, e), e: sampleGrid(this.river.e, n, e) },
        };
    }
    /** Water depth (m) at a point for a water level in m ODN; negative = dry ground above the water. */
    depth(n, e, waterLevelOdn) {
        return waterLevelOdn - this.bedElevation(n, e);
    }
    /** The mapped area's bounds (local metres). */
    get domain() {
        return this.manifest.domain;
    }
    inDomain(n, e) {
        const d = this.manifest.domain;
        return e >= d.eMin && e <= d.eMax && n >= d.nMin && n <= d.nMax;
    }
}
