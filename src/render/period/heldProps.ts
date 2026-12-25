import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { CrowdProp, PropId } from './crowd';
import { heldGeometry } from './crowdProps';
import type { Carry } from '../idle';

/**
 * Gull Britannia: (the lead, O-79's last part) what is carried in the hand goes with whoever carries it. The crowd's
 * things are one merged mesh that never moves (./crowdProps.ts), which is right for a bucket, a suitcase, a dog or a
 * rod laid on the rail; but anyone who answers a gull turns to face it, and a cup, a cornet, a permit, a clipboard or
 * a pair of field glasses then hung in the air where its holder had been facing (the battery's duty officer turned to
 * the gull with his clipboard a yard behind him). Those five are taken out of the merged mesh into one of their own,
 * a few thousand vertices, and each is set again only when its holder's drawn place or facing changes: one more draw,
 * no shader, and on most frames no work at all.
 *
 * Each thing is the shape ./crowdProps.ts builds, in its holder's frame (x to his right, y up from his feet, facing
 * −z), at his stature. Field glasses not at the eyes (their holder is pointing or saluting) hang on their strap.
 *
 * Gull Britannia: (standing) and what is in the hand goes with the hand, now that people do things with theirs
 * (../idle.ts): `place` takes the hand's own movement (`Carry`) beside the holder's. A shopping basket on the arm and a
 * fisherman's rod are of the list since then. The rod is not taken about when its holder turns to a gull: it stays
 * laid on the rail, where the plan has it.
 */

/** What goes with its holder. */
export const HELD: ReadonlySet<PropId> = new Set<PropId>(['cup', 'cone', 'permit', 'clipboard', 'glasses', 'basket', 'rod']);
/** ... and what stays where the plan put it whenever its holder is about something else. */
const LAID: ReadonlySet<PropId> = new Set<PropId>(['rod']);
/** A hand that has moved less than this (m, or rad) since its thing was last set has not moved. */
const SETTLED = 0.0025;

/** Field glasses let go: down the strap to the chest, and in against it (m, at stature 1). */
export const GLASSES_HUNG = { down: 0.3, back: 0.07 } as const;

/** One held thing as the plan has it: where its holder stands (m east and north, feet in m ODN), his facing (compass) and stature. */
export type HeldPlan = Pick<CrowdProp, 'id' | 'e' | 'n' | 'y' | 'yaw' | 'scale'>;

interface Range {
  id: PropId;
  from: number;
  count: number;
  scale: number;
  // As last set: the place (scene frame), the facing, and 0 in the hand, 1 let go, 2 not drawn.
  x: number;
  y: number;
  z: number;
  facing: number;
  state: 0 | 1 | 2;
  /** The hand's movement as last set (none: as the plan has it). */
  carry: Float64Array;
  carried: boolean;
}

export class HeldProps {
  readonly mesh: THREE.Mesh;
  private readonly rest: Float32Array;
  private readonly restNormal: Float32Array;
  private readonly ranges: Range[] = [];
  private dirty = false;
  private lo = Infinity;
  private hi = 0;
  /** How many things have been set again since the mesh was made (for the tests: a holder who keeps still costs nothing). */
  sets = 0;

  constructor(plan: readonly HeldPlan[], material: THREE.Material, low: boolean) {
    const geos: THREE.BufferGeometry[] = [];
    const rest: number[] = [];
    const restNormal: number[] = [];
    let from = 0;
    plan.forEach((p, i) => {
      const g = heldGeometry(p, i, low);
      const ps = g.getAttribute('position');
      const ns = g.getAttribute('normal');
      for (let v = 0; v < ps.count; v++) {
        rest.push(ps.getX(v), ps.getY(v), ps.getZ(v));
        restNormal.push(ns.getX(v), ns.getY(v), ns.getZ(v));
      }
      this.ranges.push({ id: p.id, from, count: ps.count, scale: p.scale, x: NaN, y: NaN, z: NaN, facing: NaN, state: 0, carry: new Float64Array(12), carried: false });
      from += ps.count;
      geos.push(g);
    });
    this.rest = Float32Array.from(rest);
    this.restNormal = Float32Array.from(restNormal);
    const geo = mergeGeometries(geos)!;
    (geo.getAttribute('position') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    (geo.getAttribute('normal') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.Mesh(geo, material);
    this.mesh.name = 'crowd-things';
    this.mesh.receiveShadow = true;
    // As planned, until the street says otherwise.
    plan.forEach((p, i) => this.place(i, p.e, p.y, -p.n, p.yaw, true));
    this.flush();
    // Whoever runs off with a cornet does not run far: one sphere for all their moving, worked once.
    geo.computeBoundingSphere();
    geo.boundingSphere!.radius += 60;
    this.sets = 0;
  }

  get count(): number {
    return this.ranges.length;
  }

  /**
   * Thing `i` where its holder is drawn: his feet (the scene's frame: x east, y up, z = −north), his facing, and whether
   * it is in his hand (his own pose) or let go. `carry`: how his hand has moved it (../idle.ts carryInto); none: not at all.
   */
  place(i: number, x: number, y: number, z: number, facing: number, own: boolean, carry?: Carry): void {
    const r = this.ranges[i];
    if (!r) return;
    if (!own && r.state === 0 && !Number.isNaN(r.x) && LAID.has(r.id)) {
      if (!r.carried) return;
      [x, y, z, facing, carry] = [r.x, r.y, r.z, r.facing, undefined];
    }
    const state = own || r.id !== 'glasses' ? 0 : 1;
    if (r.state === state && r.x === x && r.y === y && r.z === z && r.facing === facing && r.carried === !!carry) {
      if (!carry) return;
      let far = 0;
      for (let k = 0; k < 12; k++) far = Math.max(far, Math.abs(carry[k]! - r.carry[k]!));
      if (far < SETTLED) return;
    }
    r.carried = !!carry;
    if (carry) r.carry.set(carry);
    r.x = x;
    r.y = y;
    r.z = z;
    r.facing = facing;
    r.state = state;
    const c = Math.cos(-facing);
    const s = Math.sin(-facing);
    const down = state === 1 ? GLASSES_HUNG.down : 0;
    const back = state === 1 ? GLASSES_HUNG.back : 0;
    const out = this.mesh.geometry.getAttribute('position').array as Float32Array;
    const outN = this.mesh.geometry.getAttribute('normal').array as Float32Array;
    if (carry) {
      // The holder's own turn and stature, and the hand's under it: one set of nine and a move.
      const k = r.scale;
      const [a0, a1, a2, a3, a4, a5, a6, a7, a8] = carry as unknown as [number, number, number, number, number, number, number, number, number];
      const [m0, m1, m2] = [a0 * c + a6 * s, a1 * c + a7 * s, a2 * c + a8 * s];
      const [m6, m7, m8] = [-a0 * s + a6 * c, -a1 * s + a7 * c, -a2 * s + a8 * c];
      const ox = x + (carry[9]! * c + carry[11]! * s) * k;
      const oy = y + carry[10]! * k;
      const oz = z + (-carry[9]! * s + carry[11]! * c) * k;
      for (let o = r.from * 3; o < (r.from + r.count) * 3; o += 3) {
        const px = this.rest[o]! * k;
        const py = this.rest[o + 1]! * k;
        const pz = this.rest[o + 2]! * k;
        out[o] = ox + m0 * px + m1 * py + m2 * pz;
        out[o + 1] = oy + a3 * px + a4 * py + a5 * pz;
        out[o + 2] = oz + m6 * px + m7 * py + m8 * pz;
        const nx = this.restNormal[o]!;
        const ny = this.restNormal[o + 1]!;
        const nz = this.restNormal[o + 2]!;
        outN[o] = m0 * nx + m1 * ny + m2 * nz;
        outN[o + 1] = a3 * nx + a4 * ny + a5 * nz;
        outN[o + 2] = m6 * nx + m7 * ny + m8 * nz;
      }
    } else for (let v = r.from; v < r.from + r.count; v++) {
      const px = this.rest[v * 3]! * r.scale;
      const py = (this.rest[v * 3 + 1]! - down) * r.scale;
      const pz = (this.rest[v * 3 + 2]! + back) * r.scale;
      out[v * 3] = x + px * c + pz * s;
      out[v * 3 + 1] = y + py;
      out[v * 3 + 2] = z - px * s + pz * c;
      const nx = this.restNormal[v * 3]!;
      const nz = this.restNormal[v * 3 + 2]!;
      outN[v * 3] = nx * c + nz * s;
      outN[v * 3 + 1] = this.restNormal[v * 3 + 1]!;
      outN[v * 3 + 2] = -nx * s + nz * c;
    }
    this.touch(r);
    this.sets++;
  }

  /** Thing `i` not drawn (its holder is not): every corner at one point. */
  hide(i: number): void {
    const r = this.ranges[i];
    if (!r || r.state === 2) return;
    r.state = 2;
    const out = this.mesh.geometry.getAttribute('position').array as Float32Array;
    const o = r.from * 3;
    for (let v = r.from + 1; v < r.from + r.count; v++) {
      out[v * 3] = out[o]!;
      out[v * 3 + 1] = out[o + 1]!;
      out[v * 3 + 2] = out[o + 2]!;
    }
    this.touch(r);
    this.sets++;
  }

  private touch(r: Range): void {
    this.dirty = true;
    this.lo = Math.min(this.lo, r.from);
    this.hi = Math.max(this.hi, r.from + r.count);
  }

  /** Once a frame, after everyone is placed: hand the card what changed, if anything did. */
  flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    // (standing) From the first corner that moved to the last, and no more.
    for (const name of ['position', 'normal']) {
      const a = this.mesh.geometry.getAttribute(name) as THREE.BufferAttribute;
      let [lo, hi] = [this.lo * 3, this.hi * 3];
      // (what a frame that was not drawn left waiting goes with it)
      for (const w of a.updateRanges) [lo, hi] = [Math.min(lo, w.start), Math.max(hi, w.start + w.count)];
      a.clearUpdateRanges();
      a.addUpdateRange(lo, hi - lo);
      a.needsUpdate = true;
    }
    this.lo = Infinity;
    this.hi = 0;
  }

  /** The middle of thing `i` as it is set now (the scene's frame), for the tests. */
  middle(i: number): [number, number, number] {
    const r = this.ranges[i]!;
    const a = this.mesh.geometry.getAttribute('position').array as Float32Array;
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let v = r.from; v < r.from + r.count; v++) {
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k]!, a[v * 3 + k]!);
        hi[k] = Math.max(hi[k]!, a[v * 3 + k]!);
      }
    }
    return [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2];
  }
}
