/**
 * Gull Britannia (agent enrich, O-98): a BTR-60PB of the garrison (docs/1967/additions.md A2): a boat's hull on eight
 * equal wheels, plates leaning in above the waist, the trim vane folded on the bow, a small cone of a turret well forward
 * with the heavy machine gun and the lesser one beside it, firing ports and hatches down the sides, the louvres of two
 * engines aft and the water jet's door in the tail. Made from the plan's figures (src/gull/game/additions67.ts BT): hull,
 * wheels, turret and gun are solid; lamps, grab rails, towrope, spade and the bucket are drawing only. Frame: nose to -z.
 */
import * as THREE from 'three';
import { BT, carrierAt } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { LAID, numberPatches, paint, sideFrame, type Patch } from '../../gull/view/skin';
import { G, V, hex, mix, speck, type GroundIn } from './kit67';

const GREEN = hex(0x4a5637);
const MUD = hex(0x5b4e3a);
const DARK = hex(0x14150f);
const RUBBER = hex(0x1d1d1c);
const STEEL = hex(0x5d6265);
const GLASS = hex(0x26343a);
const LAMP = hex(0xd9dccb);
const WHITE = hex(0xe6e4da);
const ROPE = hex(0x6f6f6a);
const WOOD = hex(0x8f7146);

export function* carrier(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const seg = near ? 26 : 10;
  const green = (p: THREE.Vector3): RGB => mix(mix(GREEN, DARK, 0.05 + 0.05 * speck(Math.round(p.x * 3), Math.round(p.y * 3), Math.round(p.z * 3))), MUD, Math.max(0, Math.min(0.7, (0.95 - p.y) * 1.1)));
  // The hull: plates between six levels, each flat, hard at the edges.
  const body = new Airframe();
  body.shine = G.paint;
  const levels = [BT.belly, 0.78, BT.waist, BT.deck];
  const ring = (y: number) => {
    const { w, z0, z1 } = carrierAt(y);
    // The bow narrows a little; the tail's corners are cut.
    return [V(-w * 0.8, y, z0), V(w * 0.8, y, z0), V(w, y, z0 + 0.75), V(w, y, z1 - 0.12), V(w * 0.9, y, z1), V(-w * 0.9, y, z1), V(-w, y, z1 - 0.12), V(-w, y, z0 + 0.75)];
  };
  const cols = near ? 8 : 1;
  for (let i = 0; i + 1 < levels.length; i++) {
    const [lo, hi] = [ring(levels[i]!), ring(levels[i + 1]!)];
    for (let k = 0; k < lo.length; k++) {
      const j = (k + 1) % lo.length;
      const n = new THREE.Vector3().crossVectors(lo[j]!.clone().sub(lo[k]!), hi[k]!.clone().sub(lo[k]!)).normalize();
      const mid = lo[k]!.clone().add(hi[j]!).multiplyScalar(0.5).setY(0);
      if (n.dot(mid) < 0) n.negate();
      const m = lo[k]!.distanceTo(lo[j]!) > 2 ? cols : 1;
      for (let q = 0; q < m; q++) {
        const at = (r: THREE.Vector3[], t: number) => r[k]!.clone().lerp(r[j]!, t);
        const pts = [at(lo, q / m), at(lo, (q + 1) / m), at(hi, (q + 1) / m), at(hi, q / m)];
        const c = pts.map((p) => green(p));
        body.tri(pts[0]!, pts[1]!, pts[2]!, n, n, n, mix(c[0]!, c[2]!, 0.5));
        body.tri(pts[0]!, pts[2]!, pts[3]!, n, n, n, mix(c[0]!, c[2]!, 0.5));
      }
    }
  }
  body.flat(ring(BT.deck), V(0, 1, 0), mix(GREEN, DARK, 0.04));
  body.flat(ring(BT.belly), V(0, -1, 0), DARK);
  yield;
  if (near) {
    // The seams of the plates, and the number, white, on each side: seen on the leaning upper plate.
    for (const s of [1, -1]) {
      const p: Patch[] = [];
      const u = (z: number) => -s * z;
      for (const z of [-1.9, 0.15, 1.35, 2.75]) p.push({ pts: [[u(z) - 0.008, BT.waist], [u(z) + 0.008, BT.waist], [u(z) + 0.008, BT.deck], [u(z) - 0.008, BT.deck]], rgb: DARK, mix: 0.55, over: LAID });
      p.push(...numberPatches('431', 0.34, WHITE).map((q) => ({ ...q, pts: q.pts.map(([x, y]) => [x + u(0.78), y + 1.5] as const) })));
      paint(body, sideFrame(s, 0, 0), p, 0.6);
    }
    paint(body, { at: V(0, 0, 3), u: V(1, 0, 0), v: V(0, 1, 0) }, numberPatches('431', 0.3, WHITE).map((q) => ({ ...q, pts: q.pts.map(([x, y]) => [x - 0.55, y + 1.5] as const) })), 0.1);
  }
  a.add(body);
  const side = (s: number, y: number, z: number, out = 0) => V(s * (carrierAt(y).w + out), y, z);
  const lean = V(BT.deck - BT.waist, 0.38, 0).normalize();
  yield;
  // The wheels in their arches: fat low tyres with a barred tread, dished discs, hubs.
  for (const s of [1, -1]) for (const [i, z] of BT.axles.entries()) {
    const { r, w } = BT.wheel;
    const x = s * (BT.half - 0.02 - w / 2);
    const foot = ground(x, z);
    const at = V(x, r - 0.02 + foot, z);
    a.shine = G.matt;
    a.turn(V(s * 0.66, r + 0.03, z), V(s, 0, 0), [[0, 0.001], [0, r - 0.02], [BT.half - 0.9, r - 0.02]], near ? 22 : 8, DARK);
    // The arch cut in the lower plate over it.
    const arch = (y: number, dz: number) => V(s * (carrierAt(y).w + 0.012), y, z + dz);
    a.flat([arch(BT.waist - 0.02, -0.34), arch(BT.waist - 0.02, 0.34), arch(0.86, 0.66), arch(0.7, 0.68), arch(0.7, -0.68), arch(0.86, -0.66)], V(s, -0.35, 0).normalize(), DARK);
    a.turn(at, V(s, 0, 0), [[-w / 2, 0.3], [-w / 2, r - 0.09], [-w / 2 + 0.05, r - 0.015], [w / 2 - 0.05, r - 0.015], [w / 2, r - 0.09], [w / 2 - 0.01, 0.33]], seg, (t) => (Math.abs(t) > w / 2 - 0.01 ? mix(RUBBER, MUD, 0.3) : RUBBER));
    if (near) for (let k = 0; k < 22; k++) {
      const t = (k / 22) * Math.PI * 2;
      const d = 0.09;
      const c = (o: number, x1: number) => at.clone().add(V(x1, Math.cos(t + o) * (r - 0.012), Math.sin(t + o) * (r - 0.012)));
      a.tube([c(d, -w / 2 + 0.03), c(0, 0), c(d, w / 2 - 0.03)], 0.02, 4, mix(RUBBER, MUD, 0.25));
    }
    a.shine = G.paint;
    a.turn(at, V(s, 0, 0), [[w / 2 - 0.01, 0.335], [w / 2 - 0.03, 0.3], [w / 2 - 0.12, 0.27], [w / 2 - 0.1, 0.17], [w / 2 - 0.03, 0.15], [w / 2 - 0.02, 0.08], [w / 2 + 0.01, 0.07], [w / 2 + 0.01, 0.001]], near ? 22 : 8, mix(GREEN, MUD, 0.25));
    if (near) {
      a.shine = G.metal;
      for (let k = 0; k < 8; k++) {
        const t = (k / 8) * Math.PI * 2 + i;
        a.turn(at.clone().add(V(s * (w / 2 - 0.115), Math.cos(t) * 0.22, Math.sin(t) * 0.22)), V(s, 0, 0), [[0, 0.018], [0.03, 0.018], [0.03, 0.001]], 6, STEEL);
      }
    }
  }
  yield;
  // The wave board folded back on the bow, its hinges; the lamps with their guards; towing eyes; the winch's door.
  const nose = (x: number, y: number, out: number) => V(x, y, carrierAt(y).z0 - out);
  const bowN = V(0, 1.38, -(BT.deck - BT.waist)).normalize();
  a.shine = G.paint;
  a.flat([nose(-0.86, 1.22, 0.05), nose(0.86, 1.22, 0.05), nose(0.8, 1.56, 0.05), nose(-0.8, 1.56, 0.05)], bowN, mix(GREEN, DARK, 0.1));
  a.flat([nose(-0.86, 1.22, 0.05), nose(0.86, 1.22, 0.05), nose(0.86, 1.2, 0.0), nose(-0.86, 1.2, 0.0)], V(0, -0.3, -1).normalize(), mix(GREEN, DARK, 0.5));
  for (const s of [1, -1]) {
    // The driver's and the commander's windscreens, in their hinged armour.
    const [y0, y1] = [1.64, 1.79];
    a.shine = G.glass;
    a.flat([nose(s * 0.2, y0, 0.02), nose(s * 0.78, y0, 0.02), nose(s * 0.76, y1, 0.02), nose(s * 0.2, y1, 0.02)], bowN, GLASS);
    a.shine = G.paint;
    a.box(s > 0 ? 0.18 : -0.8, s > 0 ? 0.8 : -0.18, BT.deck - 0.01, BT.deck + 0.025, carrierAt(BT.deck).z0 + 0.02, carrierAt(BT.deck).z0 + 0.3, mix(GREEN, DARK, 0.16));
    const lamp = V(s * 0.92, 1.42, carrierAt(1.42).z0 + 0.02);
    a.turn(lamp, V(0, 0, -1), [[-0.1, 0.05], [-0.04, 0.1], [0.05, 0.105], [0.06, 0.095]], near ? 16 : 7, GREEN);
    a.shine = G.glass;
    a.turn(lamp, V(0, 0, -1), [[0.055, 0.095], [0.07, 0.05], [0.075, 0.001]], near ? 16 : 7, LAMP);
    a.shine = G.metal;
    if (near) {
      for (const d of [-0.07, 0, 0.07]) a.tube([lamp.clone().add(V(d, -0.13, -0.04)), lamp.clone().add(V(d, -0.09, -0.15)), lamp.clone().add(V(d, 0.09, -0.15)), lamp.clone().add(V(d, 0.13, -0.02))], 0.008, 4, GREEN);
      for (const z of [BT.z0 + 0.04, BT.z1 - 0.06]) a.tube([V(s * 0.6 - 0.07, 1.0, z), V(s * 0.6 - 0.06, 0.99, z + Math.sign(z) * 0.13), V(s * 0.6 + 0.06, 0.99, z + Math.sign(z) * 0.13), V(s * 0.6 + 0.07, 1.0, z)], 0.024, 6, STEEL);
      // The exhaust along the quarter in its shield.
      a.shine = G.matt;
      a.tube([side(s, 1.62, 2.2, 0.03), side(s, 1.6, 2.4, 0.09), side(s, 1.58, 3.4, 0.09), side(s, 1.57, 3.62, 0.12)], [0.03, 0.06, 0.06, 0.035], 9, mix(hex(0x5f3a26), DARK, 0.35));
      a.shine = G.paint;
      // Firing ports, three a side: a plug in a ring; a side hatch; the grab rail.
      for (const z of [-0.35, 1.7, 2.05]) {
        const c = side(s, 1.55, z, -0.01);
        a.turn(c, V(s * lean.x, lean.y, 0), [[0, 0.085], [0.03, 0.08], [0.03, 0.055], [0.05, 0.05], [0.05, 0.001]], 12, mix(GREEN, DARK, 0.2));
      }
      a.tube([side(s, 1.74, -1.6, 0), side(s, 1.76, -1.58, 0.07), side(s, 1.76, 1.6, 0.07), side(s, 1.74, 1.62, 0)], 0.013, 5, GREEN);
      a.tube([side(s, 1.16, -2.2, 0.02), side(s, 1.16, 3.2, 0.02)], 0.022, 6, mix(GREEN, DARK, 0.15));
    }
  }
  yield;
  // The turret: a cone cut off, the mantlet, the two guns, the sight; no hatch in it, as built.
  const T = BT.turret;
  a.shine = G.paint;
  a.turn(V(0, BT.deck, T.z), V(0, 1, 0), [[-0.02, T.r + 0.04], [0.03, T.r + 0.04], [0.035, T.r], [0.34, 0.5], [T.top - BT.deck - 0.05, 0.44], [T.top - BT.deck, 0.36], [T.top - BT.deck, 0.001]], near ? 30 : 12, (y) => mix(GREEN, DARK, y < 0.03 ? 0.35 : 0.05));
  a.loft([{ z: T.z - 0.72, w: 0.13, y0: BT.gun - 0.1, y1: BT.gun + 0.1, n: 4 }, { z: T.z - 0.52, w: 0.24, y0: BT.gun - 0.15, y1: BT.gun + 0.14, n: 4 }, { z: T.z - 0.3, w: 0.26, y0: BT.gun - 0.17, y1: BT.gun + 0.15, n: 4 }], near ? 16 : 8, 1, mix(GREEN, DARK, 0.12));
  a.shine = G.metal;
  a.turn(V(0, BT.gun, T.z - 0.7), V(0, 0, -1), [[0, 0.055], [0.5, 0.05], [0.52, 0.036], [1.12, 0.034], [1.13, 0.048], [1.29, 0.052], [1.3, 0.03], [1.3, 0.001]], near ? 14 : 6, hex(0x2c2f31));
  a.turn(V(0.15, BT.gun + 0.02, T.z - 0.66), V(0, 0, -1), [[0, 0.03], [0.42, 0.024], [0.44, 0.018], [0.5, 0.018], [0.5, 0.001]], near ? 10 : 5, hex(0x2c2f31));
  if (near) {
    a.shine = G.glass;
    a.turn(V(-0.17, BT.gun + 0.05, T.z - 0.52), V(0, 0, -1), [[0, 0.05], [0.07, 0.05], [0.07, 0.04], [0.05, 0.001]], 10, GLASS);
    a.shine = G.matt;
    for (let k = 0; k < 4; k++) for (const s of [1, -1]) a.turn(V(s * 0.05, BT.gun, T.z - 0.8 - k * 0.1), V(s, 0, 0), [[0, 0.018], [0.003, 0.001]], 6, DARK);
  }
  // The roof: two square hatches (one open), the engine's louvres, the aerial, periscopes, the stowed rope and spade.
  a.shine = G.paint;
  const D = BT.deck;
  for (const [x, open] of [[-0.46, true], [0.46, false]] as const) {
    a.box(x - 0.32, x + 0.32, D, D + 0.02, -0.62, 0.02, mix(GREEN, DARK, open ? 0.85 : 0.1));
    if (open) a.box(x - 0.33, x + 0.33, D, D + 0.6, 0.02, 0.06, mix(GREEN, DARK, 0.1));
    else a.box(x - 0.28, x + 0.28, D + 0.02, D + 0.045, -0.58, -0.02, GREEN);
  }
  for (const s of [1, -1]) {
    a.box(s > 0 ? 0.1 : -0.82, s > 0 ? 0.82 : -0.1, D, D + 0.03, 2.25, 3.2, mix(GREEN, DARK, 0.18));
    if (near) for (let k = 0; k < 9; k++) a.flat([V(s * 0.16, D + 0.032, 2.32 + k * 0.095), V(s * 0.76, D + 0.032, 2.32 + k * 0.095), V(s * 0.76, D + 0.06, 2.37 + k * 0.095), V(s * 0.16, D + 0.06, 2.37 + k * 0.095)], V(0, 0.87, -0.5), k % 2 ? GREEN : mix(GREEN, DARK, 0.4));
  }
  a.shine = G.metal;
  a.tube([V(0.82, D, -0.9), V(0.82, D + 0.12, -0.9), V(0.86, D + 1.5, -0.8), V(0.98, D + 2.7, -0.55)], [0.03, 0.012, 0.008, 0.005], near ? 5 : 3, DARK);
  if (near) {
    a.shine = G.paint;
    for (const [x, z] of [[-0.5, -2.15], [-0.25, -2.2], [0.25, -2.2], [0.5, -2.15], [0.72, -1.0], [-0.72, -1.0]] as const) {
      a.box(x - 0.06, x + 0.06, D, D + 0.09, z - 0.05, z + 0.05, GREEN);
      a.shine = G.glass;
      a.flat([V(x - 0.045, D + 0.03, z - 0.052), V(x + 0.045, D + 0.03, z - 0.052), V(x + 0.045, D + 0.08, z - 0.052), V(x - 0.045, D + 0.08, z - 0.052)], V(0, 0, -1), GLASS);
      a.shine = G.paint;
    }
    a.shine = G.matt;
    for (let k = 0; k < 3; k++) a.tube(Array.from({ length: 21 }, (_, i) => V(Math.cos((i / 20) * 6.283) * (0.2 + k * 0.035), D + 0.02 + k * 0.012, 1.15 + Math.sin((i / 20) * 6.283) * (0.24 + k * 0.035))), 0.016, 5, ROPE);
    a.tube([V(0.78, D + 0.03, 0.35), V(0.78, D + 0.03, 1.35)], 0.018, 6, WOOD);
    a.box(0.68, 0.88, D + 0.01, D + 0.035, 1.35, 1.62, STEEL);
    // The tail: the jet's round door, two lamps.
    a.shine = G.paint;
    a.turn(V(0, 0.93, BT.z1 - 0.06), V(0, 0, 1), [[0, 0.34], [0.05, 0.34], [0.07, 0.3], [0.07, 0.001]], 24, mix(GREEN, DARK, 0.15));
    for (const s of [1, -1]) a.turn(V(s * 0.92, 1.35, carrierAt(1.35).z1), V(0, 0, 1), [[-0.03, 0.05], [0.04, 0.05], [0.045, 0.001]], 10, hex(0x8e1f18));
    // The bucket, and a wet cloth over it, by the wheel being looked at.
    const [x, z] = [1.95, -2.1];
    const y = ground(x, z);
    a.shine = G.metal;
    a.turn(V(x, y, z), V(0, 1, 0), [[0, 0.11], [0.27, 0.15], [0.27, 0.14], [0.2, 0.135], [0.2, 0.001]], 16, hex(0x8b9192));
    a.tube(Array.from({ length: 9 }, (_, k) => V(x, y + 0.26 + Math.sin((k / 8) * Math.PI) * 0.15, z - 0.15 + (k / 8) * 0.3)), 0.007, 4, STEEL);
  }
  return a;
}
