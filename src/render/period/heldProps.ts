import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { CrowdProp, PropId } from './crowd';
import { heldGeometry } from './crowdProps';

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
 */

/** What goes with its holder. */
export const HELD: ReadonlySet<PropId> = new Set<PropId>(['cup', 'cone', 'permit', 'clipboard', 'glasses']);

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
}

export class HeldProps {
  readonly mesh: THREE.Mesh;
  private readonly rest: Float32Array;
  private readonly restNormal: Float32Array;
  private readonly ranges: Range[] = [];
  private dirty = false;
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
      this.ranges.push({ id: p.id, from, count: ps.count, scale: p.scale, x: NaN, y: NaN, z: NaN, facing: NaN, state: 0 });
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

  /** Thing `i` where its holder is drawn: his feet (the scene's frame: x east, y up, z = −north), his facing, and whether it is in his hand (his own pose) or let go. */
  place(i: number, x: number, y: number, z: number, facing: number, own: boolean): void {
    const r = this.ranges[i];
    if (!r) return;
    const state = own || r.id !== 'glasses' ? 0 : 1;
    if (r.state === state && r.x === x && r.y === y && r.z === z && r.facing === facing) return;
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
    for (let v = r.from; v < r.from + r.count; v++) {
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
    this.dirty = true;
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
    this.dirty = true;
    this.sets++;
  }

  /** Once a frame, after everyone is placed: hand the card what changed, if anything did. */
  flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.mesh.geometry.getAttribute('position').needsUpdate = true;
    this.mesh.geometry.getAttribute('normal').needsUpdate = true;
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
