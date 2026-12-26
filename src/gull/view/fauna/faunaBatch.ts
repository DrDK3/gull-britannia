/**
 * The wildlife's one mesh (agent fauna, O-113): a pool of slots for jointed models of different kinds, drawn as one
 * skinned mesh with the rigs' own material, so that every creature near the camera is one draw call a pass and no
 * new shader. A slot takes any model that fits it; only the slots in use are in the index, so an empty one costs
 * nothing, and the shadow passes draw only the nearest few (`cast`).
 */
import * as THREE from 'three';
import { castWholeOnlyInto } from '../../../render/shadowCull';
import { rigMaterial, type RigGeometry, type RigPose } from '../rig';

const IDENTITY = new THREE.Matrix4();
const DUMMY = new THREE.Bone();

class Bones extends THREE.Skeleton {
  constructor(count: number) {
    super(new Array<THREE.Bone>(count).fill(DUMMY), new Array<THREE.Matrix4>(count).fill(IDENTITY));
    this.computeBoneTexture();
  }
  override update(): void {
    /* written by FaunaBatch */
  }
}

export interface Pool {
  /** How many slots, and the most vertices and triangles a model in one may have. */
  slots: number;
  verts: number;
  tris: number;
}
/** The most joints a model may have. */
export const MAX_BONES = 16;

export interface Slot {
  readonly pool: number;
  readonly vert: number;
  readonly bone: number;
  geo?: RigGeometry;
  /** Drawn this frame, and into the shadows too. */
  on: boolean;
  cast: boolean;
}

export class FaunaBatch {
  readonly mesh: THREE.SkinnedMesh;
  readonly slots: Slot[] = [];
  private readonly free: Slot[][] = [];
  private readonly bones: Bones;
  private readonly index: THREE.BufferAttribute;
  private readonly geo = new THREE.BufferGeometry();
  private dirty = true;
  private all = 0;
  private near = 0;

  constructor(readonly pools: readonly Pool[], name: string) {
    let verts = 0;
    let tris = 0;
    let n = 0;
    pools.forEach((p, k) => {
      const list: Slot[] = [];
      for (let i = 0; i < p.slots; i++) {
        const s: Slot = { pool: k, vert: verts, bone: n * MAX_BONES, on: false, cast: false };
        this.slots.push(s);
        list.unshift(s);
        verts += p.verts;
        tris += p.tris;
        n++;
      }
      this.free.push(list);
    });
    const g = this.geo;
    const attr = (size: number, a: Float32Array | Uint16Array) => {
      const b = new THREE.BufferAttribute(a, size);
      b.setUsage(THREE.DynamicDrawUsage);
      return b;
    };
    g.setAttribute('position', attr(3, new Float32Array(verts * 3)));
    g.setAttribute('normal', attr(3, new Float32Array(verts * 3)));
    g.setAttribute('color', attr(3, new Float32Array(verts * 3)));
    g.setAttribute('skinIndex', attr(4, new Uint16Array(verts * 4)));
    g.setAttribute('skinWeight', attr(4, new Float32Array(verts * 4)));
    this.index = new THREE.BufferAttribute(new Uint32Array(tris * 3), 1);
    this.index.setUsage(THREE.DynamicDrawUsage);
    g.setIndex(this.index);
    g.setDrawRange(0, 0);
    this.bones = new Bones(Math.max(1, n * MAX_BONES));
    const m = new THREE.SkinnedMesh(g, rigMaterial());
    m.name = name;
    m.bindMode = THREE.DetachedBindMode;
    m.bind(this.bones, IDENTITY);
    m.frustumCulled = false;
    m.castShadow = true;
    m.receiveShadow = true;
    m.visible = false;
    // Into the two near shadow maps only, and there only those that are near (the index has them first).
    castWholeOnlyInto(m, 0b011);
    const before = m.onBeforeShadow;
    const after = m.onAfterShadow;
    m.onBeforeShadow = (...a) => {
      before.apply(m, a);
      g.setDrawRange(0, this.near);
    };
    m.onAfterShadow = (...a) => {
      after.apply(m, a);
      g.setDrawRange(0, this.all);
    };
    this.mesh = m;
  }

  /** A slot for a model, or undefined when every one that would hold it is taken. */
  take(geo: RigGeometry): Slot | undefined {
    const nv = geo.position.length / 3;
    const nt = geo.index.length / 3;
    if (geo.def.count > MAX_BONES) throw new Error('fauna: too many joints');
    // The smallest that holds it: a far shape must not have a near one's slot.
    for (let k = this.pools.length - 1; k >= 0; k--) {
      const p = this.pools[k]!;
      if (nv > p.verts || nt > p.tris) continue;
      const s = this.free[k]!.pop();
      if (!s) continue;
      this.fill(s, geo);
      return s;
    }
    return undefined;
  }

  give(s: Slot): void {
    if (s.on) this.dirty = true;
    s.on = false;
    this.free[s.pool]!.push(s);
  }

  private fill(s: Slot, geo: RigGeometry): void {
    if (s.geo === geo) return;
    s.geo = geo;
    this.dirty = true;
    const set = (name: string, size: number, src: ArrayLike<number>, add = 0) => {
      const a = this.geo.getAttribute(name) as THREE.BufferAttribute;
      if (add) {
        const out = a.array;
        const o = s.vert * size;
        for (let i = 0; i < src.length; i++) out[o + i] = src[i]! + add;
      } else (a.array as Float32Array).set(src as Float32Array, s.vert * size);
      a.addUpdateRange(s.vert * size, src.length);
      a.needsUpdate = true;
    };
    set('position', 3, geo.position);
    set('normal', 3, geo.normal);
    set('color', 3, geo.color);
    set('skinWeight', 4, geo.skinWeight);
    set('skinIndex', 4, geo.skinIndex, s.bone);
  }

  /** Draw a slot's model as posed. */
  pose(s: Slot, p: RigPose, cast: boolean): void {
    p.write(this.bones.boneMatrices!, s.bone);
    if (!s.on || s.cast !== cast) this.dirty = true;
    s.on = true;
    s.cast = cast;
  }

  hide(s: Slot): void {
    if (s.on) this.dirty = true;
    s.on = false;
  }

  /** After the poses: the index (when who is drawn has changed) and the joints go to the card. */
  commit(): void {
    if (this.dirty) {
      this.dirty = false;
      const ix = this.index.array as Uint32Array;
      let k = 0;
      for (const cast of [true, false]) {
        for (const s of this.slots) {
          if (!s.on || s.cast !== cast) continue;
          const src = s.geo!.index;
          for (let i = 0; i < src.length; i++) ix[k++] = src[i]! + s.vert;
        }
        if (cast) this.near = k;
      }
      this.all = k;
      this.index.clearUpdateRanges();
      this.index.addUpdateRange(0, k);
      this.index.needsUpdate = true;
      this.geo.setDrawRange(0, k);
    }
    this.mesh.visible = this.all > 0;
    if (this.all && this.bones.boneTexture) this.bones.boneTexture.needsUpdate = true;
  }

  /** Triangles drawn in the view. */
  get triangles(): number {
    return this.all / 3;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.geo.dispose();
    this.bones.dispose();
  }
}
