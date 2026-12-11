import * as THREE from 'three';
import type { Kit } from '../landmarks';
import { Front, ccw } from './front';

/**
 * Gull Britannia (landmarks3): what the Guildhall of 1849 has on its roof line that its neighbours have not (BLB
 * 1218299: "the front and end gables have shaped kneelers and coping"; "restrained Tudor style"): a gable over the
 * middle of its front, in Bath stone, with a coping, kneelers and a finial; the coped gables at its ends standing
 * above the slates; the date in the front gable. Added to the look the town's generator draws (the footprint, its
 * gabled slate roof, the windows, the door and the steps: src/render/landmarks.ts guildhallDetails). The ridge, its
 * ventilators and the east stack with the survey's station are not touched. Sizes E.
 */

const BATH = 0xd9ccab;
const COPING = 0xcfc2a0;
const WALL = 0x858075;
const SLATE = 0x4a4743;

/** The front gable: its width and its apex over the eaves (m). */
export const GUILDHALL_GABLE = { w: 7.0, rise: 3.3 };

export function guildhallGables(kit: Kit, ring0: readonly (readonly [number, number])[], eaves: number, ridge: number): { gable: { e: number; n: number; y: number; faceDeg: number } } {
  const ring = ccw(ring0);
  const fronts = ring.map((p, i) => new Front(p, ring[(i + 1) % ring.length]!));
  const byFacing = (deg: number) =>
    fronts.reduce((best, F) => {
      const off = (G: Front) => Math.abs((((Math.atan2(G.oe, G.on) * 180) / Math.PI - deg + 540) % 360) - 180);
      return off(F) < off(best) ? F : best;
    });
  const front = byFacing(340);
  const depth = Math.abs(front.uv(...byFacing(160).a)[1]) || 15;
  const slope = (ridge - eaves) / (depth / 2);
  // ---- The front gable, over the door: a stone gable wall flush with the front, its roof running back into the main
  // roof's slope, coped, with kneelers and a finial.
  const { w, rise } = GUILDHALL_GABLE;
  const u = front.length / 2;
  const back = -(rise / slope) - 0.2;
  front.gable(kit, u, eaves, back, 0.03, w, rise, BATH);
  front.roof(kit, u, eaves, back, 0.05, w, rise, SLATE, 0.05, 0.16);
  coping(kit, front, u, eaves, w, rise, 0.03);
  // A string of stone under it, at the eaves, and a quatrefoil-less plain panel for the date (the lettering: ./index.ts).
  front.box(kit, u, eaves - 0.3, 0.0, w + 0.4, 0.3, 0.16, BATH);
  front.box(kit, u, eaves + 0.45, 0.02, 1.5, 0.75, 0.05, 0xc9bb97);
  // ---- The end gables: copings standing above the slates, with kneelers at the eaves.
  for (const deg of [70, 250]) {
    const E = byFacing(deg);
    coping(kit, E, E.length / 2, eaves, E.length, ridge - eaves, 0.0);
  }
  const [ge, gn] = front.en(u, 0.06);
  return { gable: { e: ge, n: gn, y: eaves + 0.82, faceDeg: (Math.atan2(front.oe, front.on) * 180) / Math.PI } };
}

/** A coped gable on a front: stones up both rakes from the eaves to the apex, kneelers at the feet, a finial. */
function coping(kit: Kit, F: Front, u: number, eaves: number, w: number, rise: number, v: number): void {
  const ang = Math.atan2(rise, w / 2);
  const len = Math.hypot(w / 2, rise) + 0.25;
  for (const s of [-1, 1]) {
    const cu = u + (s * w) / 4;
    const cy = eaves + rise / 2 + 0.08;
    F.box(kit, cu, cy - 0.17, v - 0.25, len, 0.34, 0.62, COPING, new THREE.Euler(0, 0, -s * ang));
    // The shaped kneeler at the foot.
    F.box(kit, u + s * (w / 2 - 0.15), eaves - 0.35, v - 0.25, 0.8, 0.55, 0.66, BATH);
    F.box(kit, u + s * (w / 2 - 0.05), eaves + 0.2, v - 0.25, 0.55, 0.3, 0.6, BATH);
  }
  F.box(kit, u, eaves + rise + 0.05, v - 0.25, 0.42, 0.45, 0.42, BATH);
  F.box(kit.thin, u, eaves + rise + 0.5, v - 0.25, 0.18, 0.55, 0.18, BATH);
  void WALL;
}
