import { LAWNS, VERGES } from '../green/greenMask';
import { KITTERY_LAWN } from '../kingswearShore'; // Gull Britannia: (kingswear7)
import { AUTO_BOXES, GROUND_AREAS, GROUND_GRID } from './areas';
import { buildCourseField, buildGroundMask, pictureGreen, type Pt, type Ring } from './mask';

/**
 * Gull Britannia: the ground's mask (./mask.ts) from plain data, so that it can be built off the main thread
 * (./worker.ts) while the rest of the town loads. Pure: no three.js, no DOM.
 */
export interface GroundData {
  buildings: Ring[];
  quays: { line: Pt[]; top?: number }[];
  /** Roads (not footpaths): centre line and half the width over the pavements (m). */
  roads: { l: Pt[]; half: number }[];
  /** (ground10) Footpaths and steps, for what a yard is joined to (./mask.ts grassLoosePatches). */
  paths?: { l: Pt[]; half: number }[];
  /** Gull Britannia (the lead): the railway's lines, for the courses' field (a yard lies along its rails). */
  rails?: Pt[][];
  /** The towns' ground as drawn (m ODN): rows south to north, cell centres at e0 + (i + 0.5)·cell. */
  town?: { spec: { e0: number; n0: number; cell: number; nx: number; ny: number }; values: Float32Array };
  /** The satellite picture (RGBA, rows north to south) and where it lies. */
  drape?: { spec: { e0: number; n0: number; cell: number; nx: number; ny: number }; pixels: Uint8ClampedArray | Uint8Array };
}

/** Bilinear ground on the town grid; at its edge, the nearest value. */
export function townSampler(t: NonNullable<GroundData['town']>): (e: number, n: number) => number {
  const s = t.spec;
  const v = t.values;
  return (e, n) => {
    const x = Math.max(0, Math.min(s.nx - 1.001, (e - s.e0) / s.cell - 0.5));
    const y = Math.max(0, Math.min(s.ny - 1.001, (n - s.n0) / s.cell - 0.5));
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const k = j * s.nx + i;
    return (v[k]! * (1 - fx) + v[k + 1]! * fx) * (1 - fy) + (v[k + s.nx]! * (1 - fx) + v[k + s.nx + 1]! * fx) * fy;
  };
}

export function groundMaskFromData(d: GroundData, loose?: (taken: { patches: number; cells: number }) => void): Uint8Array {
  return buildGroundMask({
    grid: GROUND_GRID,
    buildings: d.buildings,
    quays: d.quays,
    roads: d.roads,
    paths: d.paths,
    loose,
    lawns: [...LAWNS, ...VERGES, KITTERY_LAWN].map((l) => l.ring), // Gull Britannia: (groundeye) and the painted verges
    // Without the town grid, everything counts as below the tide: only the wet hand-drawn areas are painted.
    ground: d.town ? townSampler(d.town) : () => -10,
    green: d.drape ? pictureGreen(d.drape.pixels, d.drape.spec) : () => 0,
    towns: AUTO_BOXES,
    areas: GROUND_AREAS,
  });
}

/** Gull Britannia (streets): the courses' direction field (./mask.ts buildCourseField) from the same data. */
export function courseFieldFromData(d: GroundData): Uint8Array {
  return buildCourseField({ grid: GROUND_GRID, buildings: d.buildings, quays: d.quays, roads: d.roads, rails: d.rails, towns: AUTO_BOXES });
}
