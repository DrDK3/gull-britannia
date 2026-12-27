import * as THREE from 'three';
import type { RoadsData } from '../population';
import { ROAD_STYLE, roadWidth } from '../roads';
import { GROUND_GRID } from './areas';
import type { Pt, Ring } from './mask';
import { buildDetail, setDetail } from './detail';
import { GROUND_UNIFORMS } from './uniforms';
import { courseFieldFromData, groundMaskFromData, type GroundData } from './source';

export { GROUND_DAMP, GROUND_GRAIN, GROUND_HEAD, GROUND_PAINT } from './paint';
export { flushRails } from './rails';

// Gull Britannia: (groundeye) in a file of their own, so that the roads' shader can read the courses' field too.
export { GROUND_UNIFORMS };

function gridTexture(bytes: Uint8Array): THREE.DataTexture {
  const g = GROUND_GRID;
  const t = new THREE.DataTexture(bytes, g.nx, g.ny, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Put a built mask (RGBA bytes over GROUND_GRID), and the courses' field, in the uniforms. */
export function setGroundMask(bytes: Uint8Array, course?: Uint8Array): void {
  const g = GROUND_GRID;
  // Gull Britannia (streets): the field first, so the shader never reads the mask without it.
  GROUND_UNIFORMS.uCourse.value?.dispose();
  GROUND_UNIFORMS.uCourse.value = course ? gridTexture(course) : null;
  GROUND_UNIFORMS.uGround.value?.dispose();
  GROUND_UNIFORMS.uGround.value = gridTexture(bytes);
  GROUND_UNIFORMS.uGroundBox.value.set(g.e0, g.n0, g.nx * g.cell, g.ny * g.cell);
}

export interface TownGroundInput {
  buildings: readonly Ring[];
  quays: readonly { line: readonly Pt[]; top?: number }[];
  roads?: RoadsData;
  /** Gull Britannia (the lead): the railway's lines (not in tunnel), for the courses' field. */
  rails?: readonly (readonly Pt[])[];
  town?: GroundData['town'];
  drape?: GroundData['drape'];
}

let worker: Worker | undefined;
let pending = 0;

/** Build the mask (in a worker where there is one) and set it when it is ready. Nothing outside a browser. */
export function startTownGround(o: TownGroundInput): void {
  if (typeof document === 'undefined') return;
  const data: GroundData = {
    buildings: o.buildings.map((r) => r.map((p) => [p[0], p[1]] as Pt)),
    quays: o.quays.map((q) => ({ line: q.line.map((p) => [p[0], p[1]] as Pt), top: q.top })),
    roads: (o.roads?.roads ?? [])
      .filter((r) => r.c !== 'f' && r.c !== 'w' && r.c !== 'x' && r.l.length >= 2)
      // Gull Britannia (roads): each street at its drawn width (roads.ts STREET_WIDTH).
      .map((r) => ({ l: r.l.map((p) => [p[0], p[1]] as Pt), half: roadWidth(r.c, r.n, r.l[0]![0], r.l[0]![1]) / 2 + (ROAD_STYLE.pavement[r.c] ?? 0) })),
    // (ground10, B-10) The footpaths and steps, for what a yard is joined to.
    paths: (o.roads?.roads ?? [])
      .filter((r) => (r.c === 'f' || r.c === 'w' || r.c === 'x') && r.l.length >= 2)
      .map((r) => ({ l: r.l.map((p) => [p[0], p[1]] as Pt), half: roadWidth(r.c, r.n, r.l[0]![0], r.l[0]![1]) / 2 })),
    rails: (o.rails ?? []).map((r) => r.map((p) => [p[0], p[1]] as Pt)),
    town: o.town && { spec: o.town.spec, values: Float32Array.from(o.town.values) },
    drape: o.drape && { spec: o.drape.spec, pixels: Uint8ClampedArray.from(o.drape.pixels) },
  };
  const ticket = ++pending;
  const done = (bytes: Uint8Array, course?: Uint8Array) => {
    if (ticket === pending) setGroundMask(bytes, course);
  };
  try {
    worker ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (ev: MessageEvent<{ bytes: Uint8Array; course: Uint8Array } | { detail: Uint8Array }>) => {
      if ('detail' in ev.data) setDetail(ev.data.detail);
      else done(ev.data.bytes, ev.data.course);
    };
    // The data went to the worker: if it fails, the ground stays as the picture has it.
    worker.onerror = (ev) => console.warn('ground67: the mask was not built', ev.message);
    worker.postMessage(data, [data.town?.values.buffer, data.drape?.pixels.buffer].filter((b): b is ArrayBuffer => !!b));
  } catch {
    setTimeout(() => {
      done(groundMaskFromData(data), courseFieldFromData(data));
      setDetail(buildDetail());
    }, 0);
  }
}
