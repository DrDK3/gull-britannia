import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Bandsman } from './band';
import { ACT_ARMS, bandPose, handAt, withBody, type BandMoment, type BandPose } from './bandPlay';
import { propGeometry } from './crowdProps';

/**
 * Gull Britannia: (the lead, O-82; owner, 22 Dec 2026: "the band needs to be animated") the band's instruments, which
 * move with the hands that play them (./bandPlay.ts). The crowd's other things are one merged mesh that never moves
 * (./crowdProps.ts); the band's five are taken out of it into one mesh of their own, a few thousand vertices, whose
 * places are worked again each frame from the players' poses: one more draw, and no shader.
 *
 * Each instrument is the shape ./crowdProps.ts builds, in its player's own frame (x to his right, y up from his feet,
 * facing −z, a figure of stature 1). What is held (the bayan, the balalaikas, the tambourine) goes with the upper
 * body as the arms do; the contrabass stands on its spike. The bayan's bellows open as a fan hinged at the right
 * hand, its left end swinging forward with the left hand; the tambourine goes with the right hand and is tipped.
 */

/** Where a bandsman stands, as the street has him: m east and north, his feet (m ODN), the way he faces (compass), his stature. */
export interface BandSeat {
  man: Bandsman;
  e: number;
  n: number;
  y: number;
  facing: number;
  scale: number;
}

/** The bayan (./crowdProps.ts): its ends' outer faces are 0.2 m either side, the bellows between ±0.1 m, on the chest. */
const BAYAN = { hinge: [0.2, -0.25] as const, bellows: 0.1, strapTop: 1.34 };
/** The tambourine's middle as it is built, in the hand of someone holding it out (./crowdProps.ts). */
const TAMBOURINE = [0.19, 1.13, -0.47] as const;
const unit = (x: number) => Math.min(1, Math.max(0, x));
type V3 = [number, number, number];

/**
 * One vertex of an instrument, moved from where it was built (`p`, in the player's frame) for his pose, and its
 * normal `n` turned with it where the turn is large enough to show (the fan, the tip). Both in place.
 */
export function instrumentAt(man: Bandsman, pose: BandPose, p: V3, n?: V3): V3 {
  if (man.prop === 'contrabass') return p;
  if (man.prop === 'bayan') {
    // The fan: nothing at the right end, all of it at the left, less up the straps (their tops are on the shoulders).
    const w = unit((BAYAN.bellows - p[0]) / (2 * BAYAN.bellows)) * unit((BAYAN.strapTop - p[1]) / 0.06);
    const a = -pose.fan * w;
    const x = p[0] - BAYAN.hinge[0];
    const z = p[2] - BAYAN.hinge[1];
    const c = Math.cos(a);
    const s = Math.sin(a);
    p[0] = BAYAN.hinge[0] + x * c + z * s;
    p[2] = BAYAN.hinge[1] - x * s + z * c;
    if (n) {
      const nx = n[0];
      n[0] = nx * c + n[2] * s;
      n[2] = -nx * s + n[2] * c;
    }
  } else if (man.prop === 'tambourine') {
    // With the hand, from where the hand of someone only holding it out is; tipped about its own middle.
    const own = ACT_ARMS[man.act]!;
    const was = handAt(1, own.r, 0);
    const now = handAt(1, pose.armR, pose.elbR);
    const y = p[1] - TAMBOURINE[1];
    const z = p[2] - TAMBOURINE[2];
    const c = Math.cos(pose.tip);
    const s = Math.sin(pose.tip);
    p[1] = TAMBOURINE[1] + y * c - z * s + now[1] - was[1];
    p[2] = TAMBOURINE[2] + y * s + z * c + now[2] - was[2];
    if (n) {
      const ny = n[1];
      n[1] = ny * c - n[2] * s;
      n[2] = ny * s + n[2] * c;
    }
  }
  return withBody(p, pose);
}

export class BandProps {
  readonly mesh: THREE.Mesh;
  private readonly rest: Float32Array;
  private readonly restNormal: Float32Array;
  private readonly ranges: { seat: BandSeat; from: number; count: number; m: THREE.Matrix4; turn: THREE.Matrix3 }[] = [];
  private readonly v = new THREE.Vector3();

  constructor(seats: readonly BandSeat[], material: THREE.Material, low: boolean) {
    const geos: THREE.BufferGeometry[] = [];
    const rest: number[] = [];
    const restNormal: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    let from = 0;
    for (const seat of seats) {
      const g = propGeometry(seat.man.prop, low);
      const ps = g.getAttribute('position');
      const ns = g.getAttribute('normal');
      for (let i = 0; i < ps.count; i++) {
        rest.push(ps.getX(i), ps.getY(i), ps.getZ(i));
        restNormal.push(ns.getX(i), ns.getY(i), ns.getZ(i));
      }
      // As ./crowdProps.ts sets a held thing down: turned to the holder's facing, at his stature, at his feet.
      const q = new THREE.Quaternion().setFromAxisAngle(up, -seat.facing);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(seat.e, seat.y, -seat.n), q, new THREE.Vector3(seat.scale, seat.scale, seat.scale));
      this.ranges.push({ seat, from, count: ps.count, m, turn: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)) });
      from += ps.count;
      geos.push(g.applyMatrix4(m));
    }
    this.rest = Float32Array.from(rest);
    this.restNormal = Float32Array.from(restNormal);
    const geo = mergeGeometries(geos)!;
    (geo.getAttribute('position') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    (geo.getAttribute('normal') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    // They never leave the bandstand: one sphere for all their moving, worked once.
    geo.computeBoundingSphere();
    geo.boundingSphere!.radius += 0.8;
    this.mesh = new THREE.Mesh(geo, material);
    this.mesh.name = 'crowd-things';
    this.mesh.receiveShadow = true;
  }

  /** The middle of the band (the scene's frame), for whoever asks how far off it is. */
  get centre(): THREE.Vector3 {
    return this.mesh.geometry.boundingSphere!.center;
  }

  /** How many vertices are worked each frame. */
  get vertices(): number {
    return this.rest.length / 3;
  }

  /** Every instrument where its player's pose has it at this moment of the tune. */
  pose(moment: BandMoment): void {
    const ps = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const ns = this.mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
    const out = ps.array as Float32Array;
    const outN = ns.array as Float32Array;
    const p: V3 = [0, 0, 0];
    const n: V3 = [0, 0, 0];
    for (const r of this.ranges) {
      const pose = bandPose(r.seat.man.id, moment);
      for (let i = r.from; i < r.from + r.count; i++) {
        p[0] = this.rest[i * 3]!;
        p[1] = this.rest[i * 3 + 1]!;
        p[2] = this.rest[i * 3 + 2]!;
        n[0] = this.restNormal[i * 3]!;
        n[1] = this.restNormal[i * 3 + 1]!;
        n[2] = this.restNormal[i * 3 + 2]!;
        instrumentAt(r.seat.man, pose, p, n);
        this.v.set(p[0], p[1], p[2]).applyMatrix4(r.m);
        out[i * 3] = this.v.x;
        out[i * 3 + 1] = this.v.y;
        out[i * 3 + 2] = this.v.z;
        this.v.set(n[0], n[1], n[2]).applyMatrix3(r.turn);
        outN[i * 3] = this.v.x;
        outN[i * 3 + 1] = this.v.y;
        outN[i * 3 + 2] = this.v.z;
      }
    }
    ps.needsUpdate = true;
    ns.needsUpdate = true;
  }
}
