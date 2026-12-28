import * as THREE from 'three';
import { later } from '../later'; // (loadtime)
import { COACH_ORDER, coachMaterial } from './geom';
import { busAboard, seenIntoBus } from './busGlass';
import { SITTERS, TRIMS, aboard, lot, seatsOf, type Manned } from './inside';
import { VEHICLE, bodyPaint, cabOf, insideGeometry, isTwoTone, seenInto, sitterGeometry, tankPartGeometry, vehicleGeometry, type VehicleId } from './vehicles';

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
 *
 * Gull Britannia: (windscreen) a near model's panes are let through (geom.ts), so whoever is near has an inside and those
 * aboard (inside.ts), each an instance more in the same draw, shown only while the vehicle is in its near form. What is
 * behind a pane must be drawn before it: insides and sitters first, then the vehicles from the farthest to the nearest, and
 * the whole mesh after every solid thing of the scene (COACH_ORDER). A shadow map has no use for an inside and leaves it out.
 */
interface Behind {
  inst: number;
  /** Its place in the vehicle's own frame. */
  at: THREE.Matrix4 | undefined;
}
interface Item {
  id: VehicleId;
  key: string;
  inst: number;
  e: number;
  y: number;
  n: number;
  shown: boolean;
  lod: 0 | 1;
  phase: number;
  manned?: Manned;
  behind?: Behind[];
}
/** The order in the one draw: behind the glass, drawn plain, drawn near. */
const LAYER = { behind: 0, plain: 1, near: 2 } as const;
export class Fleet {
  readonly mesh: THREE.BatchedMesh;
  /** By a vehicle's id; the tank's turret and gun under 'tank:turret' and 'tank:gun' (Gull Britannia: O-30). */
  private readonly geo = new Map<string, { near: number; far: number; range2: number; phases?: number[] }>();
  private readonly items: Item[] = [];
  /** (windscreen) Each instance's LAYER; the near geometry of the insides and the sitters, once they are made. */
  private readonly layer: number[] = [];
  private readonly insides = new Map<string, number>();
  private furnished = 0;
  private shadowing = false;
  private readonly m = new THREE.Matrix4();
  private readonly m2 = new THREE.Matrix4();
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
    this.mesh = new THREE.BatchedMesh(Math.max(1, capacity), Math.max(3, plain), 0, coachMaterial());
    this.mesh.renderOrder = COACH_ORDER;
    this.mesh.sortObjects = true;
    this.mesh.setCustomSort((ranges) => {
      const list = ranges as unknown as { index: number; z: number }[]; // (each is an instance's range: three.js's types leave out which)
      const { layer } = this;
      if (this.shadowing) {
        let k = 0;
        for (const it of list) if (layer[it.index] !== LAYER.behind) list[k++] = it;
        list.length = k;
        return;
      }
      list.sort((a, b) => layer[a.index]! - layer[b.index]! || (layer[a.index] === LAYER.near ? b.z - a.z : a.index - b.index));
    });
    const batch = this.mesh;
    const shadow = batch.onBeforeShadow;
    batch.onBeforeShadow = (...args) => {
      this.shadowing = true;
      shadow.apply(batch, args);
      this.shadowing = false;
    };
    for (const f of forms) {
      const far = this.mesh.addGeometry(f.far());
      this.geo.set(f.key, { near: far, far, range2: f.range2 });
    }
    // (loadtime) The detailed models after the title is up (later.ts): one a step, then all into the batch at once, which
    // grows for them. Until then a vehicle is drawn plain at any distance.
    const { mesh, geo, items, insides } = this;
    const cabs = unique.filter(seenInto);
    later('vehicles, near', function* () {
      let detailed = 0;
      for (const f of forms) {
        for (const near of f.near) {
          detailed += count(near());
          yield;
        }
      }
      if (!forms.length) return;
      for (const id of cabs) {
        detailed += count(insideGeometry(id));
        yield;
      }
      if (cabs.length) for (const who of SITTERS) detailed += count(sitterGeometry(who));
      mesh.setGeometrySize(plain + detailed, 0);
      for (const f of forms) {
        const phases = f.near.map((near) => mesh.addGeometry(near()));
        const g = geo.get(f.key)!;
        g.near = phases[0]!;
        if (phases.length > 1) g.phases = phases;
      }
      for (const id of cabs) insides.set(id, mesh.addGeometry(insideGeometry(id)));
      if (cabs.length) for (const who of SITTERS) insides.set(who, mesh.addGeometry(sitterGeometry(who)));
      // Whoever is close already takes the detailed form the next time the distances are read (`lod`).
      for (const it of items) it.lod = 1;
    });
  }

  /**
   * A new vehicle (hidden until placed). Gull Britannia: (O-30) `part`: the tank's turret or its gun, each an instance
   * of its own beside the tank's hull. (windscreen) `manned`: why somebody is in it, if anybody is.
   */
  add(id: VehicleId, paint: number, part?: 'turret' | 'gun', manned?: Manned): number {
    // Gull Britannia: (motors) a two-tone paint (TWO_TONE) takes the model's two-tone shape.
    const key = part ? `${id}:${part}` : isTwoTone(paint) && this.geo.has(`${id}:two`) ? `${id}:two` : id;
    const g = this.geo.get(key);
    if (!g) throw new Error(`fleet has no ${key}`);
    const inst = this.mesh.addInstance(g.far);
    this.mesh.setColorAt(inst, this.c.setHex(bodyPaint(paint)));
    this.mesh.setVisibleAt(inst, false);
    this.layer[inst] = LAYER.plain;
    return this.items.push({ id, key, inst, e: 0, y: 0, n: 0, shown: false, lod: 1, phase: 0, manned }) - 1;
  }

  /** (windscreen) An inside, and whoever is aboard, for every vehicle that has none yet: once the near models are made. */
  private furnish(): void {
    const { mesh, insides } = this;
    if (!insides.size || this.furnished === this.items.length) return;
    type Want = { it: Item; geo: number; colour: number; at?: THREE.Matrix4 };
    const want: Want[] = [];
    for (; this.furnished < this.items.length; this.furnished++) {
      const n = this.furnished;
      const it = this.items[n]!;
      const geo = insides.get(it.id);
      if (geo === undefined || it.key.startsWith('tank')) continue;
      it.behind = [];
      const garrison = VEHICLE[it.id].kind === 'military';
      want.push({ it, geo, colour: garrison ? 0x3b3f30 : TRIMS[Math.floor(lot(n, 0) * TRIMS.length)]! });
      if (!it.manned) continue;
      if (seenIntoBus(it.id)) {
        const v = VEHICLE[it.id];
        for (const p of busAboard(it.id, n, v.L, v.W)) want.push({ it, geo: insides.get(p.who)!, colour: p.coat, at: new THREE.Matrix4().makeTranslation(p.at.x, p.at.y, p.at.z - v.L / 2) });
        continue;
      }
      const cab = cabOf(it.id)!;
      const seats = seatsOf(cab);
      for (const p of aboard(n, it.manned, garrison, !!seats.back)) {
        const s = seats[p.seat];
        if (s) want.push({ it, geo: insides.get(p.who)!, colour: p.coat, at: new THREE.Matrix4().makeTranslation(s.x, s.y, s.z - cab.L / 2) });
      }
    }
    const room = this.items.length + this.layer.filter((l) => l === LAYER.behind).length + want.length;
    if (room > mesh.maxInstanceCount) mesh.setInstanceCount(room);
    for (const w of want) {
      const inst = mesh.addInstance(w.geo);
      this.layer[inst] = LAYER.behind;
      mesh.setColorAt(inst, this.c.setHex(w.colour));
      mesh.setVisibleAt(inst, false);
      w.it.behind!.push({ inst, at: w.at });
    }
  }

  /** (windscreen) What is behind a vehicle's glass: where the vehicle is, and shown only while it is near. */
  private follow(it: Item, on: boolean): void {
    if (!it.behind) return;
    if (on) this.mesh.getMatrixAt(it.inst, this.m);
    for (const b of it.behind) {
      if (this.mesh.getVisibleAt(b.inst) !== on) this.mesh.setVisibleAt(b.inst, on);
      if (on) this.mesh.setMatrixAt(b.inst, b.at ? this.m2.multiplyMatrices(this.m, b.at) : this.m);
    }
  }

  /** (windscreen) How many insides and sitters are shown now, and how many are aboard (for the tests and the tools). */
  get aboard(): { insides: number; sitters: number; shown: number } {
    const all = this.items.flatMap((it) => it.behind ?? []);
    return { insides: all.filter((b) => !b.at).length, sitters: all.filter((b) => b.at).length, shown: all.filter((b) => this.mesh.getVisibleAt(b.inst)).length };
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
    this.mesh.setMatrixAt(it.inst, m);
    it.e = m.elements[12]!;
    it.y = m.elements[13]!;
    it.n = m.elements[14]!;
    it.shown = true;
    if (it.lod === 0) this.follow(it, true);
  }

  /** Gull Britannia: (garrison) a tank's tracks at phase 0, 1 or 2 (near only): they seem to run as it goes. */
  setPhase(i: number, phase: number): void {
    const it = this.items[i]!;
    const g = this.geo.get(it.key)!;
    if (!g.phases || it.phase === phase) return;
    it.phase = phase;
    if (it.lod === 0) this.mesh.setGeometryIdAt(it.inst, g.phases[phase]!);
  }

  hide(i: number): void {
    const it = this.items[i]!;
    it.shown = false;
    this.mesh.setVisibleAt(it.inst, false);
    this.follow(it, false);
  }

  /** Detailed or plain by distance from the camera; nothing beyond farRange. `from`/`to`: a range of instances. */
  lod(cam: THREE.Vector3, from = 0, to = this.items.length): void {
    this.furnish();
    const f2 = this.farRange * this.farRange;
    for (let i = from; i < to; i++) {
      const it = this.items[i]!;
      if (!it.shown) continue;
      const d2 = (it.e - cam.x) ** 2 + (it.n - cam.z) ** 2;
      const vis = d2 < f2;
      if (this.mesh.getVisibleAt(it.inst) !== vis) this.mesh.setVisibleAt(it.inst, vis);
      const g = this.geo.get(it.key)!;
      const lod: 0 | 1 = d2 < g.range2 ? 0 : 1;
      if (lod !== it.lod) {
        this.mesh.setGeometryIdAt(it.inst, lod === 0 ? (g.phases?.[it.phase] ?? g.near) : g.far);
        it.lod = lod;
        this.layer[it.inst] = lod === 0 ? LAYER.near : LAYER.plain;
        this.follow(it, lod === 0);
      }
    }
  }
}
