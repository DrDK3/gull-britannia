import * as THREE from 'three';
import { later } from '../later'; // (loadtime)
import { paintMaterial } from './geom';
import { VEHICLE, bodyPaint, isTwoTone, tankPartGeometry, vehicleGeometry, type VehicleId } from './vehicles';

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
  /** By a vehicle's id; the tank's turret and gun under 'tank:turret' and 'tank:gun' (Gull Britannia: O-30). */
  private readonly geo = new Map<string, { near: number; far: number; range2: number; phases?: number[] }>();
  private readonly items: { id: VehicleId; key: string; e: number; y: number; n: number; shown: boolean; lod: 0 | 1; phase: number }[] = [];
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
    // Each model by the name it goes under, plain and detailed.
    type Form = { key: string; range2: number; far: () => THREE.BufferGeometry; near: (() => THREE.BufferGeometry)[] };
    const forms: Form[] = [];
    for (const id of unique) {
      const range = small(id) ? Math.min(SMALL_NEAR, nearRange) : plainOnly ? PLAIN_NEAR : nearRange;
      const range2 = range * range;
      if (id === 'tank') {
        // Gull Britannia: (garrison) the tank's tracks at three phases; (O-30) its hull, turret and gun apart, so that
        // the turret turns and the gun lifts.
        forms.push({ key: id, range2, far: () => tankPartGeometry('hull', 0, true), near: [0, 1, 2].map((phase) => () => tankPartGeometry('hull', phase)) });
        for (const part of ['turret', 'gun'] as const) forms.push({ key: `tank:${part}`, range2, far: () => tankPartGeometry(part, 0, true), near: [() => tankPartGeometry(part)] });
        continue;
      }
      forms.push({ key: id, range2, far: () => vehicleGeometry(id, true), near: [() => vehicleGeometry(id, false)] });
      // Gull Britannia: (motors) a two-tone model's second shape (its roof in the second tone).
      if (VEHICLE[id].second !== undefined) forms.push({ key: `${id}:two`, range2, far: () => vehicleGeometry(id, true, true), near: [() => vehicleGeometry(id, false, true)] });
    }
    const count = (g: THREE.BufferGeometry) => g.getAttribute('position').count;
    const plain = forms.reduce((a, f) => a + count(f.far()), 0);
    this.mesh = new THREE.BatchedMesh(Math.max(1, capacity), Math.max(3, plain), 0, paintMaterial());
    this.mesh.sortObjects = false;
    for (const f of forms) {
      const far = this.mesh.addGeometry(f.far());
      this.geo.set(f.key, { near: far, far, range2: f.range2 });
    }
    // (loadtime) The detailed models after the title is up (later.ts): one a step, then all into the batch at once, which
    // grows for them. Until then a vehicle is drawn plain at any distance.
    const { mesh, geo, items } = this;
    later('vehicles, near', function* () {
      let detailed = 0;
      for (const f of forms) {
        for (const near of f.near) {
          detailed += count(near());
          yield;
        }
      }
      if (!forms.length) return;
      mesh.setGeometrySize(plain + detailed, 0);
      for (const f of forms) {
        const phases = f.near.map((near) => mesh.addGeometry(near()));
        const g = geo.get(f.key)!;
        g.near = phases[0]!;
        if (phases.length > 1) g.phases = phases;
      }
      // Whoever is close already takes the detailed form the next time the distances are read (`lod`).
      for (const it of items) it.lod = 1;
    });
  }

  /**
   * A new vehicle (hidden until placed). Gull Britannia: (O-30) `part`: the tank's turret or its gun, each an instance
   * of its own beside the tank's hull.
   */
  add(id: VehicleId, paint: number, part?: 'turret' | 'gun'): number {
    // Gull Britannia: (motors) a two-tone paint (TWO_TONE) takes the model's two-tone shape.
    const key = part ? `${id}:${part}` : isTwoTone(paint) && this.geo.has(`${id}:two`) ? `${id}:two` : id;
    const g = this.geo.get(key);
    if (!g) throw new Error(`fleet has no ${key}`);
    const i = this.mesh.addInstance(g.far);
    this.mesh.setColorAt(i, this.c.setHex(bodyPaint(paint)));
    this.mesh.setVisibleAt(i, false);
    this.items[i] = { id, key, e: 0, y: 0, n: 0, shown: false, lod: 1, phase: 0 };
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

  /** Gull Britannia: (garrison) a tank's tracks at phase 0, 1 or 2 (near only): they seem to run as it goes. */
  setPhase(i: number, phase: number): void {
    const it = this.items[i]!;
    const g = this.geo.get(it.key)!;
    if (!g.phases || it.phase === phase) return;
    it.phase = phase;
    if (it.lod === 0) this.mesh.setGeometryIdAt(i, g.phases[phase]!);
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
      const g = this.geo.get(it.key)!;
      const lod: 0 | 1 = d2 < g.range2 ? 0 : 1;
      if (lod !== it.lod) {
        this.mesh.setGeometryIdAt(i, lod === 0 ? (g.phases?.[it.phase] ?? g.near) : g.far);
        it.lod = lod;
      }
    }
  }
}
