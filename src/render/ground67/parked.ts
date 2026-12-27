import * as THREE from 'three';
import { GROUND_GRID } from './areas';
import { GROUND_UNIFORMS } from './uniforms';

/**
 * Gull Britannia (paving; O-118, step 3): the dark under a parked vehicle, for the ground's shaders. What stands still at a
 * kerb takes the sky from the ground under it and a hand or two about it; without that a car in shade, or under cloud, hangs over
 * the road. A byte a cell over the towns: how far the nearest parked vehicle's outline is. Parked ones only: what moves has
 * the sun's own shadow. Worked once, when the street is parked. Pure but for `setParkedShade`.
 */
export const PARKED_GRID = { e0: GROUND_GRID.e0, n0: GROUND_GRID.n0, cell: 1.25, nx: Math.ceil((GROUND_GRID.nx * GROUND_GRID.cell) / 1.25), ny: Math.ceil((GROUND_GRID.ny * GROUND_GRID.cell) / 1.25) } as const;
/** The byte's range: −PARKED_IN to PARKED_OUT metres from the outline. */
export const PARKED_IN = 1;
export const PARKED_OUT = 2;

export interface Stood {
  e: number;
  n: number;
  /** Compass yaw of the nose. */
  yaw: number;
  /** Half its length and half its width (m). */
  half: readonly [number, number];
}

/** Signed distance (m) from (e, n) to a vehicle's outline, negative under it. */
export function stoodDistance(c: Stood, e: number, n: number): number {
  const de = e - c.e;
  const dn = n - c.n;
  const s = Math.sin(c.yaw);
  const k = Math.cos(c.yaw);
  const x = Math.abs(de * s + dn * k) - c.half[0];
  const y = Math.abs(de * k - dn * s) - c.half[1];
  return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0);
}

export function parkedField(cars: readonly Stood[]): Uint8Array {
  const g = PARKED_GRID;
  const out = new Uint8Array(g.nx * g.ny).fill(255);
  for (const c of cars) {
    const reach = Math.hypot(...c.half) + PARKED_OUT;
    const i0 = Math.max(0, Math.floor((c.e - reach - g.e0) / g.cell));
    const i1 = Math.min(g.nx - 1, Math.ceil((c.e + reach - g.e0) / g.cell));
    const j0 = Math.max(0, Math.floor((c.n - reach - g.n0) / g.cell));
    const j1 = Math.min(g.ny - 1, Math.ceil((c.n + reach - g.n0) / g.cell));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const d = stoodDistance(c, g.e0 + (i + 0.5) * g.cell, g.n0 + (j + 0.5) * g.cell);
        const b = Math.max(0, Math.min(255, Math.round((255 * (d + PARKED_IN)) / (PARKED_IN + PARKED_OUT))));
        const k = j * g.nx + i;
        if (b < out[k]!) out[k] = b;
      }
    }
  }
  return out;
}

export function setParkedShade(cars: readonly Stood[]): void {
  const g = PARKED_GRID;
  const t = new THREE.DataTexture(parkedField(cars), g.nx, g.ny, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  GROUND_UNIFORMS.uParked.value?.dispose();
  GROUND_UNIFORMS.uParked.value = t;
}

const f = (x: number): string => x.toFixed(4);
/** GLSL: the sky a place sees past the vehicles parked by it (1 all of it). `uv` is the place in the ground's box. */
export const PARKED_GLSL = /* glsl */ `
uniform sampler2D uParked;
// How open the ground is over its head (0 under a parked vehicle's body): no sun and no lamp comes there, on the preset whose shadow map leaves
// the parked out as on the others (CONTACT_AO).
float gOpen = 1.0;
float gParked(vec2 at) {
  float d = texture2D(uParked, (at - vec2(${f(PARKED_GRID.e0)}, ${f(PARKED_GRID.n0)})) / vec2(${f(PARKED_GRID.nx * PARKED_GRID.cell)}, ${f(PARKED_GRID.ny * PARKED_GRID.cell)})).r * ${f(PARKED_IN + PARKED_OUT)} - ${f(PARKED_IN)};
  gOpen = smoothstep(-0.55, 0.05, d);
  return 1.0 - 0.8 * exp(-max(d + 0.15, 0.0) * 2.6) * smoothstep(${f(PARKED_OUT)}, ${f(PARKED_OUT * 0.6)}, d);
}
`;
