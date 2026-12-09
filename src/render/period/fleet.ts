import * as THREE from 'three';
import { paintMaterial } from './geom';
import { VEHICLE, vehicleGeometry, type VehicleId } from './vehicles';

/**
 * Gull Britannia (agent closeup): the small things on the pavement (bicycles, the pram, the hand cart) have their near
 * form (spoked wheels: period/cycles.ts) only within this range (m), on both presets; beyond it the plain one. A gull
 * on the kerb is within it; from the air nobody is.
 */
export const SMALL_NEAR = 16;
/**
 * Gull Britannia (agent closeup): on the lower preset (plain models only) every vehicle still has its detailed form
 * within this range (m): a parked car beside a gull on the kerb has round wheels, its plates and its chrome.
 */
export const PLAIN_NEAR = 14;
const small = (id: VehicleId) => VEHICLE[id].kind === 'small' && id !== 'combo' && id !== 'scooter';

/**
 * Every vehicle on the street in one draw call: a BatchedMesh holding each model twice (the detailed one for near
 * the camera, the plain one beyond `nearRange`), one instance per vehicle, its paint in the batch colour (shown only
 * on the body: paintMaterial). Moving and parked vehicles share it. On a renderer without WEBGL_multi_draw three.js
 * falls back to one draw per visible instance (still culled per instance).
 */
export class Fleet {
  readonly mesh: THREE.BatchedMesh;
  private readonly geo = new Map<VehicleId, { near: number; far: number; range2: number }>();
  private readonly items: { id: VehicleId; e: number; y: number; n: number; shown: boolean; lod: 0 | 1 }[] = [];
  private readonly c = new THREE.Color();

  constructor(
    ids: readonly VehicleId[],
    capacity: number,
    /** The scenery's low detail: the plain models, the detailed ones only within PLAIN_NEAR (SMALL_NEAR for the small). */
    private readonly plainOnly = false,
    readonly nearRange = 45,
    readonly farRange = 1500,
  ) {
    const unique = [...new Set(ids)];
    let verts = 0;
    for (const id of unique) {
      verts += vehicleGeometry(id, true).getAttribute('position').count;
      verts += vehicleGeometry(id, false).getAttribute('position').count;
    }
    this.mesh = new THREE.BatchedMesh(Math.max(1, capacity), Math.max(3, verts), 0, paintMaterial());
    this.mesh.sortObjects = false;
    for (const id of unique) {
      const far = this.mesh.addGeometry(vehicleGeometry(id, true));
      const near = this.mesh.addGeometry(vehicleGeometry(id, false));
      const range = small(id) ? Math.min(SMALL_NEAR, nearRange) : plainOnly ? PLAIN_NEAR : nearRange;
      this.geo.set(id, { near, far, range2: range * range });
    }
  }

  /** A new vehicle (hidden until placed). */
  add(id: VehicleId, paint: number): number {
    const g = this.geo.get(id);
    if (!g) throw new Error(`fleet has no ${id}`);
    const i = this.mesh.addInstance(g.far);
    this.mesh.setColorAt(i, this.c.setHex(paint));
    this.mesh.setVisibleAt(i, false);
    this.items[i] = { id, e: 0, y: 0, n: 0, shown: false, lod: 1 };
    return i;
  }

  get count(): number {
    return this.items.length;
  }

  idAt(i: number): VehicleId {
    return this.items[i]!.id;
  }

  /** Place a vehicle (scene matrix) and show it. */
  set(i: number, m: THREE.Matrix4): void {
    const it = this.items[i]!;
    this.mesh.setMatrixAt(i, m);
    it.e = m.elements[12]!;
    it.y = m.elements[13]!;
    it.n = m.elements[14]!;
    it.shown = true;
  }

  hide(i: number): void {
    this.items[i]!.shown = false;
    this.mesh.setVisibleAt(i, false);
  }

  /** Detailed or plain by distance from the camera; nothing beyond farRange. `from`/`to`: a range of instances. */
  lod(cam: THREE.Vector3, from = 0, to = this.items.length): void {
    const f2 = this.farRange * this.farRange;
    for (let i = from; i < to; i++) {
      const it = this.items[i]!;
      if (!it.shown) continue;
      const d2 = (it.e - cam.x) ** 2 + (it.n - cam.z) ** 2;
      const vis = d2 < f2;
      if (this.mesh.getVisibleAt(i) !== vis) this.mesh.setVisibleAt(i, vis);
      const g = this.geo.get(it.id)!;
      const lod: 0 | 1 = d2 < g.range2 ? 0 : 1;
      if (lod !== it.lod) {
        this.mesh.setGeometryIdAt(i, lod === 0 ? g.near : g.far);
        it.lod = lod;
      }
    }
  }
}
