/**
 * Gull Britannia (agent enrich3, O-98): the garrison's motorcycle combination (docs/1967/additions-third.md A8): the heavy
 * flat twin of 1961: two finned cylinders out to the sides, the plunger frame's two sprung saddles, shaft drive, wide bars
 * with levers, and on its right the boat-shaped sidecar with its spare wheel; in the sidecar, strapped in, a samovar. No
 * maker's badge. From the plan's figures (DM): frame, bars, sidecar, its wheel and the urn are solid. Frame: ahead is -z.
 */
import * as THREE from 'three';
import { DM } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import { sideFrame } from '../../gull/view/skin';
import { G, V, hex, mix, mudguard, speck, type GroundIn } from './kit67';
import { word } from './lettering';

const GREEN = hex(0x4a5236);
const DIRT = hex(0x6b5c43);
const RUBBER = hex(0x1d1d1b);
const ALLOY = hex(0x9da19e);
const IRON = hex(0x2e2f2d);
const CHROME = hex(0xc3c7c6);
const HIDE = hex(0x2f2520);
const BRASS = hex(0xc79a3e);
const LINEN = hex(0xd9d2bf);
const STRAP = hex(0x6a4a2c);
const UP = V(0, 1, 0);

/** A wire wheel standing across x at (x, y, z). */
function wire(a: Airframe, x: number, y: number, z: number, near: boolean): void {
  const r = DM.r;
  const [at, ax] = [V(x, y, z), V(1, 0, 0)];
  a.shine = G.matt;
  a.turn(at, ax, near ? [[-0.03, r - 0.085], [-0.05, r - 0.05], [-0.042, r - 0.012], [-0.02, r], [0.02, r], [0.042, r - 0.012], [0.05, r - 0.05], [0.03, r - 0.085]] : [[-0.045, 0.02], [-0.045, r - 0.02], [0, r], [0.045, r - 0.02], [0.045, 0.02]], near ? 32 : 9, RUBBER);
  if (!near) return;
  for (let k = 0; k < 36; k++) {
    const u = (k / 36) * Math.PI * 2;
    a.tube([V(x - 0.036, y + Math.cos(u) * (r - 0.004), z + Math.sin(u) * (r - 0.004)), V(x + 0.036, y + Math.cos(u + 0.06) * (r - 0.004), z + Math.sin(u + 0.06) * (r - 0.004))], 0.007, 3, RUBBER);
  }
  a.shine = G.paint;
  a.turn(at, ax, [[-0.032, r - 0.082], [-0.032, r - 0.1], [0.032, r - 0.1], [0.032, r - 0.082]], 28, mix(GREEN, DIRT, 0.2));
  a.shine = G.metal;
  a.turn(at, ax, [[-0.06, 0.001], [-0.06, 0.05], [-0.04, 0.085], [0.04, 0.085], [0.06, 0.05], [0.06, 0.001]], 14, ALLOY);
  for (let k = 0; k < 20; k++) {
    const u = (k / 20) * Math.PI * 2;
    const w = u + (k % 2 ? 0.35 : -0.35);
    a.tube([V(x + (k % 4 < 2 ? 0.035 : -0.035), y + Math.cos(u) * 0.08, z + Math.sin(u) * 0.08), V(x, y + Math.cos(w) * (r - 0.1), z + Math.sin(w) * (r - 0.1))], 0.0028, 3, CHROME);
  }
}

/** A sprung saddle like a tractor's, on two coils. */
function saddle(a: Airframe, y: number, z: number, near: boolean): void {
  a.shine = G.varnish;
  const s = new Airframe();
  s.shine = G.varnish;
  s.loft([{ z: z - 0.17, w: 0.03, y0: y + 0.01, y1: y + 0.045, n: 2 }, { z: z - 0.08, w: 0.07, y0: y, y1: y + 0.055, n: 2.4 }, { z: z + 0.06, w: 0.145, y0: y, y1: y + 0.065, n: 2.6 }, { z: z + 0.13, w: 0.13, y0: y + 0.01, y1: y + 0.08, n: 2.6 }, { z: z + 0.16, w: 0.08, y0: y + 0.03, y1: y + 0.075, n: 2.2 }], near ? 18 : 6, near ? 2 : 1, HIDE);
  a.add(s);
  if (near) for (const x of [-0.08, 0.08]) {
    a.shine = G.metal;
    a.tube(Array.from({ length: 25 }, (_, k) => V(x + Math.cos(k * 1.3) * 0.022, y - 0.1 + (k / 24) * 0.1, z + 0.09 + Math.sin(k * 1.3) * 0.022)), 0.005, 4, CHROME);
  }
}

export function* despatch(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const [F, R, r] = [DM.front, DM.rear, DM.r];
  const olive = (p: THREE.Vector3) => mix(GREEN, DIRT, Math.max(0, Math.min(0.45, (0.55 - p.y) * 0.8 + (near ? 0.06 * speck(Math.round(p.x * 9), Math.round(p.y * 9), Math.round(p.z * 9)) : 0))));
  const gy = (x: number, z: number) => r + ground(x, z);
  wire(a, 0, gy(0, F), F, near);
  wire(a, 0, gy(0, R), R, near);
  wire(a, DM.wheel.x, gy(DM.wheel.x, DM.wheel.z), DM.wheel.z, near);
  a.shine = 0.18;
  mudguard(a, -0.075, 0.075, r, F, r + 0.045, 0.15, Math.PI - 0.35, near ? 16 : 3, GREEN);
  mudguard(a, -0.085, 0.085, r, R, r + 0.045, 0.45, Math.PI + 0.05, near ? 16 : 3, GREEN);
  mudguard(a, DM.wheel.x - 0.085, DM.wheel.x + 0.085, r, DM.wheel.z, r + 0.05, 0.1, Math.PI - 0.1, near ? 16 : 3, GREEN);
  yield;
  // The tank, a drop with knee pads; the frame's tubes, the fork, the lamp, the bars.
  const t = new Airframe();
  t.shine = 0.24;
  t.loft([{ z: -0.42, w: 0.05, y0: 0.7, y1: 0.8, n: 2.2 }, { z: -0.36, w: 0.12, y0: 0.64, y1: 0.87, n: 2.4 }, { z: -0.22, w: 0.155, y0: 0.61, y1: 0.89, n: 2.5 }, { z: 0.0, w: 0.12, y0: 0.62, y1: 0.84, n: 2.5 }, { z: 0.12, w: 0.05, y0: 0.66, y1: 0.76, n: 2.2 }], near ? 26 : 7, near ? 3 : 1, GREEN);
  a.add(t);
  a.shine = G.paint;
  const tube = near ? 7 : 3;
  for (const x of [-0.1, 0.1]) {
    a.tube([V(0, 0.8, -0.44), V(x, 0.5, -0.42), V(x, 0.22, -0.3), V(x, 0.2, 0.3), V(x, 0.36, R)], 0.017, tube, IRON);
    a.tube([V(x, 0.42, R), V(x, 0.68, 0.42), V(0, 0.74, -0.3)], 0.016, tube, IRON);
    a.tube([V(x * 0.95, r, F), V(x * 0.95, 0.62, F + 0.14), V(x * 0.95, 0.9, F + 0.26)], near ? [0.03, 0.03, 0.024] : 0.03, near ? 10 : 4, GREEN);
    a.tube([V(x, 0.28, R), V(x, 0.62, R)], 0.026, near ? 9 : 3, GREEN);
  }
  a.shine = G.metal;
  a.tube([V(-0.37, DM.bars - 0.03, -0.28), V(-0.24, DM.bars, -0.4), V(-0.08, 0.93, -0.46), V(0.08, 0.93, -0.46), V(0.24, DM.bars, -0.4), V(0.37, DM.bars - 0.03, -0.28)], 0.012, near ? 8 : 3, CHROME);
  a.shine = 0.24;
  a.turn(V(0, 0.8, -0.52), V(0, 0, -1), [[-0.12, 0.001], [-0.1, 0.06], [-0.02, 0.1], [0.04, 0.105]], near ? 20 : 7, GREEN);
  a.shine = G.glass;
  a.turn(V(0, 0.8, -0.52), V(0, 0, -1), [[0.04, 0.1], [0.062, 0.06], [0.068, 0.001]], near ? 18 : 6, hex(0xcfd6d2));
  saddle(a, DM.saddle, 0.18, near);
  saddle(a, DM.saddle + 0.05, 0.64, near);
  // The engine: the crankcase, a cylinder out to each side with its fins and its cover; gearbox, shaft, pipes and silencers.
  a.shine = 0.42;
  a.turn(V(0, 0.36, -0.36), V(0, 0, 1), near ? [[0, 0.001], [0, 0.12], [0.03, 0.15], [0.3, 0.15], [0.32, 0.11], [0.52, 0.1], [0.55, 0.06], [0.55, 0.001]] : [[0, 0.001], [0, 0.15], [0.5, 0.11], [0.5, 0.001]], near ? 18 : 6, ALLOY);
  for (const s of [-1, 1]) {
    const at = V(0, 0.37, -0.22 + s * 0.02);
    const ax = V(s, 0.02, 0);
    a.shine = 0.42;
    if (near) {
      a.turn(at, ax, [[0.13, 0.062], [0.3, 0.062]], 14, mix(ALLOY, IRON, 0.5));
      for (let k = 0; k < 8; k++) a.turn(at, ax, [[0.145 + k * 0.02, 0.06], [0.145 + k * 0.02, 0.1], [0.151 + k * 0.02, 0.1], [0.151 + k * 0.02, 0.06]], 16, mix(ALLOY, IRON, k < 5 ? 0.45 : 0.1));
      a.turn(at, ax, [[0.3, 0.095], [0.34, 0.09], [0.365, 0.065], [0.37, 0.001]], 16, ALLOY);
      a.shine = G.metal;
      a.tube([V(s * 0.27, 0.3, -0.27), V(s * 0.27, 0.2, -0.24), V(s * 0.17, 0.16, 0.0), V(s * 0.17, 0.17, 0.35)], 0.02, 8, mix(CHROME, STRAP, 0.35));
      a.turn(V(s * 0.17, 0.17, 0.35), V(0, 0.06, 1), [[0, 0.02], [0.06, 0.042], [0.5, 0.042], [0.56, 0.02], [0.56, 0.001]], 12, mix(CHROME, IRON, 0.4));
      // The carburettor and the footrest; a grip and a lever.
      a.shine = 0.42;
      a.turn(V(s * 0.17, 0.42, -0.06), V(0, 1, 0), [[-0.05, 0.02], [0, 0.03], [0.06, 0.026], [0.07, 0.001]], 9, ALLOY);
      a.shine = G.matt;
      a.tube([V(s * 0.12, 0.27, 0.05), V(s * 0.3, 0.27, 0.05)], 0.018, 7, RUBBER);
      a.tube([V(s * 0.27, DM.bars - 0.004, -0.375), V(s * 0.385, DM.bars - 0.034, -0.265)], 0.019, 8, RUBBER);
      a.shine = G.metal;
      a.tube([V(s * 0.22, DM.bars - 0.01, -0.43), V(s * 0.36, DM.bars - 0.05, -0.35)], 0.006, 5, CHROME);
      a.shine = G.matt;
      a.flat([V(s * 0.156, 0.68, -0.28), V(s * 0.156, 0.68, -0.08), V(s * 0.152, 0.8, -0.08), V(s * 0.158, 0.8, -0.28)], V(s, 0, 0), RUBBER);
    } else a.turn(at, ax, [[0.1, 0.09], [0.36, 0.09], [0.36, 0.001]], 6, ALLOY);
  }
  if (near) {
    a.shine = G.paint;
    a.tube([V(0.1, 0.36, 0.2), V(0.1, r, R)], 0.028, 9, IRON);
    a.shine = 0.7;
    a.turn(V(0, 0.62, R + 0.38), V(0, 0.2, 1), [[0, 0.035], [0.03, 0.03], [0.04, 0.001]], 10, hex(0xa3130d));
    a.shine = G.paint;
    a.box(-0.1, 0.1, 0.42, 0.56, R + 0.37, R + 0.38, LINEN);
    // Two panniers of forms behind the saddle, strapped.
    a.shine = G.varnish;
    a.box(-0.24, -0.11, 0.5, 0.74, 0.5, 0.86, STRAP);
    for (const z of [0.58, 0.78]) a.box(-0.246, -0.1, 0.49, 0.75, z - 0.012, z + 0.012, HIDE);
    a.shine = G.matt;
    a.box(-0.225, -0.125, 0.74, 0.765, 0.53, 0.83, LINEN);
  }
  yield;
  // The sidecar: a boat with a sharp nose, a rolled edge round the cockpit, a screen, a step, the spare on its boot; its frame.
  const C = DM.car;
  const cx = (C.x0 + C.x1) / 2;
  const w = (C.x1 - C.x0) / 2;
  const c = new Airframe();
  c.shine = 0.22;
  c.loft([
    { z: C.z0, w: 0.04, y0: 0.5, y1: 0.58, n: 2 }, { z: C.z0 + 0.1, w: 0.13, y0: 0.42, y1: 0.63, n: 2.3 }, { z: C.z0 + 0.38, w: w - 0.03, y0: 0.33, y1: 0.71, n: 3 },
    { z: -0.35, w, y0: C.y0, y1: 0.75, n: 3.6 }, { z: 0.42, w, y0: C.y0, y1: C.y1, n: 3.8 }, { z: C.z1 - 0.12, w: w - 0.02, y0: C.y0 + 0.03, y1: 0.74, n: 3.4 }, { z: C.z1, w: w - 0.1, y0: 0.42, y1: 0.64, n: 3 },
  ], near ? 34 : 9, near ? 3 : 1, olive);
  for (let i = 0; i < c.pos.length; i += 3) c.pos[i] = c.pos[i]! + cx;
  if (near) word(c, sideFrame(1, 0.56, -0.05), '412', 0.16, LINEN, 0.17);
  a.add(c);
  a.shine = G.paint;
  for (const z of [-0.3, 0.55]) a.tube([V(0.08, 0.28, z), V(C.x0 + 0.05, 0.26, z), V(z > 0 ? DM.wheel.x : C.x1 - 0.05, z > 0 ? r : 0.26, z > 0 ? DM.wheel.z : z)], 0.019, near ? 7 : 3, IRON);
  if (near) {
    a.tube([V(0.03, 0.72, 0.4), V(C.x0 + 0.04, 0.32, 0.5)], 0.015, 6, IRON);
    a.tube([V(0.03, 0.72, -0.36), V(C.x0 + 0.04, 0.32, -0.25)], 0.015, 6, IRON);
    // The cockpit: a dark well with a padded edge, and the lamp on the mudguard.
    const ring = (k: number, d = 0) => V(cx + Math.cos(k) * (w - 0.05 - d), 0.766, 0.12 + Math.sin(k) * (0.3 - d));
    a.shine = G.matt;
    for (let k = 0; k < 24; k++) a.tri(V(cx, 0.768, 0.12), ring((k / 24) * 6.2832), ring(((k + 1) / 24) * 6.2832), UP, UP, UP, RUBBER);
    a.shine = G.varnish;
    a.tube(Array.from({ length: 25 }, (_, k) => ring((k / 24) * 6.2832).add(V(0, 0.012, 0))), 0.02, 7, HIDE);
    a.shine = G.metal;
    a.tube([V(C.x0 + 0.05, 0.77, -0.24), V(C.x0 + 0.08, 0.98, -0.18), V(C.x1 - 0.08, 0.98, -0.18), V(C.x1 - 0.05, 0.77, -0.24)], 0.009, 6, CHROME);
    a.shine = G.glass;
    a.flat([V(C.x0 + 0.06, 0.78, -0.237), V(C.x1 - 0.06, 0.78, -0.237), V(C.x1 - 0.085, 0.975, -0.182), V(C.x0 + 0.085, 0.975, -0.182)], V(0, 0.3, -1), hex(0x84959a));
    a.flat([V(C.x0 + 0.06, 0.78, -0.235), V(C.x1 - 0.06, 0.78, -0.235), V(C.x1 - 0.085, 0.975, -0.18), V(C.x0 + 0.085, 0.975, -0.18)], V(0, -0.3, 1), hex(0x84959a));
    // The spare, flat on the boot.
    a.shine = G.matt;
    a.turn(V(cx, 0.74, 0.64), V(0, 1, 0.1), [[0, 0.2], [0.02, 0.255], [0.06, 0.265], [0.09, 0.24], [0.08, 0.19]], 24, RUBBER);
    a.shine = G.paint;
    a.turn(V(cx, 0.745, 0.64), V(0, 1, 0.1), [[0.06, 0.2], [0.05, 0.08], [0.07, 0.05], [0.08, 0.001]], 18, GREEN);
  }
  // The passenger: a samovar in the cockpit, its tap, its handles, its crown; a strap over it; a loaf-sized cushion.
  const U = DM.urn;
  a.shine = 0.55;
  a.turn(V(U.x, C.y1 - 0.06, U.z), UP, near
    ? [[0, 0.07], [0.03, 0.06], [0.06, 0.09], [0.12, 0.15], [0.2, U.r], [0.27, U.r], [0.31, 0.145], [0.33, 0.15], [0.34, 0.1], [0.36, 0.06], [0.39, 0.065], [0.4, 0.04], [0.43, 0.02], [0.44, 0.001]]
    : [[0, 0.08], [0.2, U.r], [0.3, 0.14], [0.44, 0.001]], near ? 26 : 7, BRASS);
  if (near) {
    const uy = C.y1 - 0.06;
    for (const s of [-1, 1]) a.tube([V(U.x + s * 0.15, uy + 0.29, U.z), V(U.x + s * 0.21, uy + 0.31, U.z), V(U.x + s * 0.215, uy + 0.24, U.z), V(U.x + s * 0.165, uy + 0.22, U.z)], 0.011, 7, BRASS);
    a.tube([V(U.x, uy + 0.12, U.z - 0.14), V(U.x, uy + 0.12, U.z - 0.21), V(U.x, uy + 0.09, U.z - 0.22)], 0.012, 7, BRASS);
    a.tube([V(U.x - 0.03, uy + 0.155, U.z - 0.195), V(U.x + 0.03, uy + 0.155, U.z - 0.195)], 0.007, 5, HIDE);
    a.shine = G.varnish;
    a.tube(Array.from({ length: 13 }, (_, k) => V(U.x + Math.cos((k / 12) * Math.PI) * 0.2, uy + 0.06 + Math.sin((k / 12) * Math.PI) * 0.31, U.z + 0.03)), 0.012, 4, STRAP);
  }
  return a;
}
