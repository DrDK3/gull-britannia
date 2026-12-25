/**
 * Gull Britannia (agent sams, O-102): the batteries' cabins, vans, generators and transloaders, each about the middle of
 * its plan box (CABINS, src/gull/game/battery.ts) on the ground, its front along −z. The body fills the box the gull
 * meets, to a few centimetres; wheels, legs, drawbars, doors, louvres, ladders and cables are drawing only.
 *
 * Each is drawn in two skins: `k`, what throws a shadow, and `d`, the small work, which throws none and is not drawn
 * from the middle distance on.
 */
import * as THREE from 'three';
import { CABINS, P12_MAST, V750, transloaderMissile, type CabinKind } from '../../gull/game/battery';
import type { RGB } from '../../gull/view/jetModels';
import { GARRISON_GREEN } from '../period/vehicles';
import { Body, SHINE, V, circle, dim, hash, ink, mix, type Fine, type P2, type V3 } from './kit';
import { missile } from './missile';
import { mast } from './radars';

const GREEN = ink(GARRISON_GREEN);
const DEEP = ink(0x3a4630);
const LIT = ink(0x56664a);
const BLACK = ink(0x232323);
const RUBBER = ink(0x1e1e1e);
const STEEL = ink(0x9a9d98);
const GLASS = ink(0x24303a);
const YELLOW = ink(0xb49a3c);
const RED = ink(0xa8322a);
const WHITE = ink(0xe2ded2);
const BRASS = ink(0xb08a3a);
const WOOD = ink(0x8a7656);
const CANVAS = ink(0x6d6a4a);
const ROPE = ink(0xa89c78);

/** A wheel standing on the ground at (x, z), its face to `out` (±1): a tyre with a shouldered tread, a dished disc, nuts. */
export function wheel(k: Body, x: number, z: number, r: number, w: number, out: number, fine: Fine): void {
  const at = V(x, r, z);
  const ax = V(out, 0, 0);
  if (!fine) {
    k.turn(at, ax, [[-w / 2, r], [w / 2, r], [w / 2, r * 0.58]], 10, RUBBER, true);
    k.turn(at, ax, [[w / 2 - 0.03, r * 0.58], [w / 2 - 0.03, 0.001]], 10, DEEP, true);
    return;
  }
  const seg = fine === 2 ? 14 : 8;
  k.turn(at, ax, [[-w / 2 + 0.02, r * 0.6], [-w / 2, r * 0.86], [-w * 0.34, r], [w * 0.34, r], [w / 2, r * 0.86], [w / 2 - 0.02, r * 0.6]], seg, RUBBER);
  k.turn(at, ax, [[-w / 2 + 0.02, 0.001], [-w / 2 + 0.02, r * 0.6]], 8, BLACK);
  k.turn(at, ax, [[w / 2 - 0.015, r * 0.61], [w / 2 - 0.08, r * 0.45], [w / 2 - 0.02, r * 0.3], [w / 2 - 0.02, r * 0.17]], fine === 2 ? 12 : 8, GREEN);
  k.turn(at, ax, [[w / 2 - 0.02, r * 0.17], [w / 2 + 0.05, r * 0.15], [w / 2 + 0.06, 0.001]], 8, DEEP);
  if (fine === 2) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const [y, q] = [r + Math.sin(a) * r * 0.24, z + Math.cos(a) * r * 0.24];
    const s = 0.018;
    const px = x + out * (w / 2 + 0.004);
    k.flat([V(px, y - s, q - s), V(px, y + s, q - s), V(px, y + s, q + s), V(px, y - s, q + s)], ax, STEEL);
  }
}

/** A landing leg at (x, z): a tube, its screw and its foot. */
function leg(k: Body, x: number, z: number, top: number, fine: Fine): void {
  k.rod(V(x, 0.3, z), V(x, top, z), 0.055, GREEN, fine ? 8 : 4);
  if (!fine) return;
  k.rod(V(x, 0.05, z), V(x, 0.32, z), 0.032, STEEL, 6);
  k.turn(V(x, 0, z), V(0, 1, 0), [[0, 0.17], [0.04, 0.17], [0.07, 0.06]], 10, DEEP, true);
}

/** The chassis under a cabin: its two rails and cross-members, axles on leaf springs, wheels, a drawbar, legs, chocks. */
function chassis(k: Body, d: Body, w: number, l: number, foot: number, fine: Fine): void {
  const r = 0.55;
  const zs = [l / 2 - 1.3, -l / 2 + 1.3];
  for (const s of [-1, 1]) k.box(s * 0.45 - 0.05, s * 0.45 + 0.05, r + 0.08, foot, -l / 2 + 0.05, l / 2 - 0.05, DEEP);
  const xw = w / 2 - 0.2;
  for (const z of zs) for (const s of [-1, 1]) wheel(k, s * xw, z, r, 0.32, s, fine);
  if (fine < 2) {
    for (const z of zs) k.rod(V(-xw, r, z), V(xw, r, z), 0.06, DEEP, 4);
    if (fine) for (const s of [-1, 1]) k.rod(V(s * 0.45, r + 0.2, -l / 2 + 0.1), V(s * 0.05, 0.5, -l / 2 - 1.55), 0.045, DEEP, 4);
    return;
  }
  for (const z of [-l / 2 + 0.2, 0, l / 2 - 0.2]) k.box(-0.45, 0.45, r + 0.14, foot - 0.08, z - 0.05, z + 0.05, DEEP);
  for (const z of zs) {
    k.rod(V(-xw, r, z), V(xw, r, z), 0.06, DEEP, 8);
    for (const s of [-1, 1]) {
      // Leaf springs: two leaves, the lower the shorter.
      for (let i = 0; i < 2; i++) d.plateX([[z - 0.52 + i * 0.13, r + 0.24 - i * 0.035], [z, r + 0.1 - i * 0.035], [z + 0.52 - i * 0.13, r + 0.24 - i * 0.035], [z + 0.5 - i * 0.13, r + 0.21 - i * 0.035], [z, r + 0.07 - i * 0.035], [z - 0.5 + i * 0.13, r + 0.21 - i * 0.035]], s * 0.62 - 0.04, s * 0.62 + 0.04, BLACK);
    }
    // Mudguards: a bent sheet over each wheel, where the body clears it.
    for (const s of [-1, 1]) {
      const arc = Array.from({ length: 5 }, (_, i) => (-0.95 + (1.9 * i) / 4) * 1.1);
      const pts = (q: number) => arc.map((a): P2 => [z + Math.sin(a) * q, Math.min(foot + 0.02, r + Math.cos(a) * q)]);
      d.plateX([...pts(r + 0.07), ...pts(r + 0.045).reverse()], s * (xw - 0.18), s * (w / 2 - 0.005), GREEN);
    }
  }
  // Chocks either side of the after wheels, painted to be found again.
  for (const s of [-1, 1]) for (const e of [-1, 1]) d.plateX([[zs[0]! + e * 0.3, 0], [zs[0]! + e * 0.66, 0], [zs[0]! + e * 0.62, 0.05], [zs[0]! + e * 0.42, 0.24]], s * xw - 0.11, s * xw + 0.11, YELLOW);
  for (const s of [-1, 1]) for (const z of [-l / 2 + 0.3, l / 2 - 0.3]) leg(k, s * (w / 2 - 0.2), z, foot, fine);
  // The drawbar: an A of two channels to its eye, let down on a block.
  const tip = V(0, 0.5, -l / 2 - 1.55);
  for (const s of [-1, 1]) k.rod(V(s * 0.45, r + 0.2, -l / 2 + 0.1), tip.clone().setX(s * 0.05), 0.045, DEEP, 6);
  k.rod(V(-0.26, 0.6, -l / 2 - 0.7), V(0.26, 0.6, -l / 2 - 0.7), 0.03, DEEP, 6);
  d.turn(tip.clone().setZ(tip.z - 0.12).setY(0.46), V(0, 1, 0), [[0, 0.055], [0, 0.11], [0.07, 0.11], [0.07, 0.055], [0, 0.055]], 10, STEEL, true);
  d.box(-0.16, 0.16, 0, 0.44, tip.z - 0.02, tip.z + 0.3, WOOD);
}

/** A panel of louvres on a side (x = ±half): a frame and its slats, each tipped out. */
function louvres(d: Body, x: number, s: number, z0: number, z1: number, y0: number, y1: number, fine: Fine): void {
  const o = (a: number) => x + s * a;
  d.box(Math.min(x, o(0.012)), Math.max(x, o(0.012)), y0, y1, z0, z1, BLACK);
  const n = Math.max(3, Math.round((y1 - y0) / (fine === 2 ? 0.115 : 0.22)));
  for (let i = 0; i < n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    const h = (y1 - y0) / n;
    d.flat([V(o(0.05), y, z0), V(o(0.05), y, z1), V(o(0.014), y + h * 0.9, z1), V(o(0.014), y + h * 0.9, z0)], V(s, 0.4, 0).normalize(), GREEN);
  }
  if (fine === 2) for (const [a, b, c, e] of [[z0 - 0.03, z0, y0 - 0.03, y1 + 0.03], [z1, z1 + 0.03, y0 - 0.03, y1 + 0.03], [z0, z1, y1, y1 + 0.03], [z0, z1, y0 - 0.03, y0]] as const) d.box(Math.min(x, o(0.055)), Math.max(x, o(0.055)), c, e, a, b, LIT);
}

/** The door in the back (z = +half): its frame, hinges, handle, a pane, grab rails, a lamp, and the steps up to it. */
function door(d: Body, x: number, z: number, foot: number, fine: Fine): void {
  const [w, h] = [0.8, 1.82];
  const y0 = foot + 0.06;
  d.box(x - w / 2 - 0.05, x + w / 2 + 0.05, y0 - 0.04, y0 + h + 0.05, z, z + 0.012, DEEP);
  d.bevel(x - w / 2, x + w / 2, y0, y0 + h, z, z + 0.045, 0.012, LIT);
  d.shiny(SHINE.glass, () => d.box(x - 0.17, x + 0.17, y0 + 1.28, y0 + 1.56, z + 0.04, z + 0.05, GLASS));
  for (const [a, b, c, e] of [[-0.2, 0.2, 1.56, 1.59], [-0.2, 0.2, 1.25, 1.28], [-0.2, -0.17, 1.28, 1.56], [0.17, 0.2, 1.28, 1.56]] as const) d.box(x + a, x + b, y0 + c, y0 + e, z + 0.04, z + 0.06, DEEP);
  for (const y of [0.3, 1.5]) d.box(x - w / 2 - 0.07, x - w / 2 + 0.14, y0 + y - 0.035, y0 + y + 0.035, z + 0.03, z + 0.06, DEEP);
  d.box(x + w / 2 - 0.16, x + w / 2 - 0.12, y0 + 0.78, y0 + 1.0, z + 0.045, z + 0.085, STEEL);
  // Steps: two stiles down to the turf, four treads.
  const [zt, zb] = [z + 0.06, z + 0.62];
  for (const s of [-1, 1]) d.plateX([[zt, foot - 0.02], [zt + 0.07, foot + 0.04], [zb + 0.07, 0], [zb - 0.03, 0]], x + s * 0.36 - 0.015, x + s * 0.36 + 0.015, DEEP);
  for (let i = 1; i <= 4; i++) {
    const y = (foot * i) / 4.6;
    const q = zb + (zt - zb) * (y / foot);
    d.box(x - 0.35, x + 0.35, y - 0.015, y + 0.015, q - 0.1, q + 0.14, STEEL);
  }
  if (fine < 2) return;
  for (const s of [-1, 1]) d.tube([V(x + s * 0.5, y0 + 0.5, z), V(x + s * 0.5, y0 + 0.52, z + 0.08), V(x + s * 0.5, y0 + 1.28, z + 0.08), V(x + s * 0.5, y0 + 1.3, z)], 0.014, 5, STEEL);
  d.bevel(x - 0.1, x + 0.1, y0 + h + 0.09, y0 + h + 0.17, z, z + 0.12, 0.015, DEEP);
  d.shiny(SHINE.glass, () => d.box(x - 0.07, x + 0.07, y0 + h + 0.08, y0 + h + 0.092, z + 0.02, z + 0.11, WHITE));
}

/** The panel the site's cables come in at, on a side (x = ±half): its flap propped up, its sockets, its plugs. */
function sockets(d: Body, x: number, s: number, z: number, y: number, n: number, fine: Fine): void {
  const o = (a: number) => x + s * a;
  const w = n * 0.17 + 0.08;
  d.box(Math.min(x, o(0.01)), Math.max(x, o(0.01)), y - 0.24, y + 0.24, z - w / 2, z + w / 2, BLACK);
  d.flat([V(o(0.01), y + 0.24, z - w / 2), V(o(0.01), y + 0.24, z + w / 2), V(o(0.4), y + 0.36, z + w / 2), V(o(0.4), y + 0.36, z - w / 2)], V(0, 1, 0), GREEN);
  d.flat([V(o(0.01), y + 0.235, z - w / 2), V(o(0.01), y + 0.235, z + w / 2), V(o(0.4), y + 0.355, z + w / 2), V(o(0.4), y + 0.355, z - w / 2)], V(0, -1, 0), DEEP);
  for (let i = 0; i < n; i++) {
    const q = z - w / 2 + 0.125 + i * 0.17;
    const yy = y + (i % 2 ? 0.08 : -0.08);
    d.turn(V(x, yy, q), V(s, 0, 0), [[0.01, 0.062], [0.05, 0.062], [0.05, 0.048], [0.2, 0.026]], fine === 2 ? 7 : 4, STEEL);
    d.tube([V(o(0.18), yy, q), V(o(0.3), yy - 0.08, q), V(o(0.36), 0.42, q + 0.05), V(o(0.42), 0.09, q + 0.08), V(o(0.72), 0.035, q + 0.22), V(o(1.5), 0.035, q + 0.3 + i * 0.09)], 0.026, fine === 2 ? 5 : 3, RUBBER);
  }
}

/** A cabin's shell, from its foot to the plan's roof: a rounded case with pressed ribs, rails, a gutter and a decked roof. */
function shell(k: Body, d: Body, w: number, l: number, foot: number, h: number, fine: Fine): void {
  if (!fine) {
    k.box(-w / 2, w / 2, foot, h, -l / 2, l / 2, GREEN);
    k.flat([V(-w / 2 + 0.1, h + 0.004, -l / 2 + 0.1), V(-w / 2 + 0.1, h + 0.004, l / 2 - 0.1), V(w / 2 - 0.1, h + 0.004, l / 2 - 0.1), V(w / 2 - 0.1, h + 0.004, -l / 2 + 0.1)], V(0, 1, 0), DEEP);
    return;
  }
  k.bevel(-w / 2, w / 2, foot, h, -l / 2, l / 2, 0.07, GREEN);
  k.box(-w / 2 - 0.012, w / 2 + 0.012, foot - 0.02, foot + 0.09, -l / 2 - 0.012, l / 2 + 0.012, DEEP);
  // The roof's deck: a darker felt, battens across it, a gutter down each side.
  d.box(-w / 2 + 0.14, w / 2 - 0.14, h, h + 0.012, -l / 2 + 0.14, l / 2 - 0.14, DEEP);
  for (const s of [-1, 1]) d.box(s * (w / 2 - 0.03) - 0.02, s * (w / 2 - 0.03) + 0.02, h - 0.11, h - 0.075, -l / 2 + 0.08, l / 2 - 0.08, DEEP);
  const n = Math.round(l / (fine === 2 ? 0.85 : 1.5));
  for (let i = 1; i < n; i++) {
    const z = -l / 2 + (l * i) / n;
    if (fine === 2) d.box(-w / 2 + 0.1, w / 2 - 0.1, h, h + 0.035, z - 0.025, z + 0.025, GREEN);
    for (const s of [-1, 1]) d.box(Math.min(s * w * 0.5, s * (w / 2 + 0.025)), Math.max(s * w * 0.5, s * (w / 2 + 0.025)), foot + 0.1, h - 0.13, z - 0.035, z + 0.035, LIT);
  }
  if (fine === 2) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    d.turn(V(sx * (w / 2 - 0.13), h - 0.01, sz * (l / 2 - 0.13)), V(0, 1, 0), [[0, 0.045], [0.06, 0.035], [0.07, 0.001]], 7, YELLOW);
    // Lamps at the corners: red aft.
    if (sz > 0) d.shiny(SHINE.glass, () => d.turn(V(sx * (w / 2 - 0.16), foot + 0.16, l / 2), V(0, 0, 1), [[0, 0.055], [0.03, 0.05], [0.04, 0.001]], 8, RED));
  }
}

/** A window on a side with its shutter propped over it. */
function port(d: Body, x: number, s: number, z: number, y: number, w: number, h: number): void {
  const o = (a: number) => x + s * a;
  const bx = (a: number, b: number, y0: number, y1: number, z0: number, z1: number, c: RGB) => d.box(Math.min(o(a), o(b)), Math.max(o(a), o(b)), y0, y1, z0, z1, c);
  bx(0, 0.03, y - h / 2 - 0.05, y + h / 2 + 0.05, z - w / 2 - 0.05, z + w / 2 + 0.05, DEEP);
  d.shiny(SHINE.glass, () => bx(0.03, 0.034, y - h / 2, y + h / 2, z - w / 2, z + w / 2, GLASS));
  bx(0.034, 0.042, y - h / 2, y + h / 2, z - 0.012, z + 0.012, DEEP);
  for (const [n, e] of [[1, 0], [-1, 0.006]] as const) d.flat([V(o(0.03), y + h / 2 + 0.06 - e, z - w / 2 - 0.04), V(o(0.03), y + h / 2 + 0.06 - e, z + w / 2 + 0.04), V(o(0.3), y + h / 2 + 0.2 - e, z + w / 2 + 0.04), V(o(0.3), y + h / 2 + 0.2 - e, z - w / 2 - 0.04)], V(0, n, 0), n > 0 ? GREEN : DEEP);
  for (const q of [-1, 1]) d.wire([V(o(0.03), y, z + q * (w / 2 + 0.02)), V(o(0.28), y + h / 2 + 0.18, z + q * (w / 2 + 0.02))], 0.008, STEEL);
}

/** A ladder up a side to the roof's edge. */
function ladder(d: Body, x: number, s: number, z: number, y0: number, y1: number, fine: Fine): void {
  const q = x + s * 0.12;
  for (const e of [-0.2, 0.2]) d.rod(V(q, y0, z + e), V(q, y1 + 0.05, z + e), 0.018, STEEL, 4);
  const n = Math.round((y1 - y0) / 0.32);
  for (let i = 0; i <= n; i++) d.rod(V(q, y0 + ((y1 - y0) * i) / n, z - 0.2), V(q, y0 + ((y1 - y0) * i) / n, z + 0.2), 0.014, STEEL, 3);
  if (fine === 2) for (const y of [y0 + 0.3, y1 - 0.15]) for (const e of [-0.2, 0.2]) d.rod(V(x, y, z + e), V(q, y, z + e), 0.012, STEEL, 4);
}

/** A mushroom ventilator, low enough that a gull stands over it unaware. */
function cowl(d: Body, x: number, h: number, z: number): void {
  d.turn(V(x, h, z), V(0, 1, 0), [[0, 0.09], [0.05, 0.09], [0.05, 0.19], [0.08, 0.18], [0.12, 0.08], [0.13, 0.001]], 10, LIT);
}

/** A fuel drum standing at (x, z), its hoops proud, its ends let in. */
export function drum(k: Body, x: number, z: number, rgb: RGB, fine: Fine, y = 0): void {
  const r = 0.29;
  const p: P2[] = fine === 2 ? [[0, r + 0.01], [0.27, r], [0.3, r + 0.022], [0.33, r], [0.55, r], [0.58, r + 0.022], [0.61, r], [0.88, r + 0.01], [0.86, r * 0.94], [0.86, 0.001]] : [[0, 0.001], [0, r], [0.88, r], [0.88, 0.001]];
  k.turn(V(x, y, z), V(0, 1, 0), p, fine === 2 ? 13 : 8, rgb, fine < 2);
  if (fine === 2) k.turn(V(x + 0.17, y + 0.86, z), V(0, 1, 0), [[0, 0.035], [0.025, 0.035], [0.025, 0.001]], 7, STEEL, true);
}

/** The crew's samovar, warming over the engine: a turned body, its taps and handles, a chimney, the teapot on top. */
function samovar(k: Body, d: Body, at: V3, fine: Fine): void {
  const seg = fine === 2 ? 18 : 10;
  const p = (a: number, y: number, r: number) => at.clone().add(V(Math.cos(a) * r, y, Math.sin(a) * r));
  k.shiny(SHINE.brass, () => {
    k.turn(at, V(0, 1, 0), [[0, 0.17], [0.03, 0.17], [0.05, 0.12], [0.1, 0.07], [0.14, 0.09], [0.2, 0.17], [0.34, 0.215], [0.46, 0.21], [0.52, 0.17], [0.54, 0.19], [0.56, 0.13], [0.62, 0.09], [0.63, 0.105], [0.65, 0.105], [0.65, 0.001]], seg, BRASS);
    for (const a of [Math.PI / 2, -Math.PI / 2]) d.tube([p(a, 0.32, 0.2), p(a, 0.36, 0.3), p(a, 0.45, 0.3), p(a, 0.47, 0.2)], 0.014, 5, BRASS);
    d.rod(p(0, 0.2, 0.15), p(0, 0.2, 0.31), 0.018, BRASS, 6);
    d.rod(p(0, 0.2, 0.27), p(0, 0.29, 0.27), 0.01, BRASS, 5);
    d.rod(p(0, 0.2, 0.31), p(0, 0.15, 0.33), 0.014, BRASS, 6);
  });
  const pot = at.clone().setY(at.y + 0.65);
  k.turn(pot, V(0, 1, 0), [[0, 0.05], [0.03, 0.09], [0.08, 0.1], [0.13, 0.06], [0.14, 0.02], [0.16, 0.018], [0.17, 0.001]], fine === 2 ? 14 : 8, WHITE);
  d.tube([pot.clone().add(V(0.08, 0.05, 0)), pot.clone().add(V(0.14, 0.07, 0)), pot.clone().add(V(0.17, 0.13, 0))], [0.02, 0.014, 0.01], 6, WHITE);
  d.tube([pot.clone().add(V(-0.08, 0.1, 0)), pot.clone().add(V(-0.15, 0.1, 0)), pot.clone().add(V(-0.14, 0.04, 0)), pot.clone().add(V(-0.09, 0.03, 0))], 0.009, 5, WHITE);
}

/** The duty lamp's place on the control cabin's roof: the glass's middle over the cabin's foot, in its own frame. */
export const LAMP_AT = V(CABINS.cabin.w / 2 - 0.6, CABINS.cabin.h + 0.54, -(CABINS.cabin.l / 2 - 0.7));

/** (launchers) The lamp: a red glass in a cage on a short post; lit by the view while the site is awake. */
function dutyLamp(k: Body, d: Body, fine: Fine): void {
  const { x, z } = LAMP_AT;
  const y = LAMP_AT.y - 0.21;
  const seg = fine === 2 ? 14 : 8;
  k.rod(V(x, CABINS.cabin.h, z), V(x, y, z), 0.04, DEEP, 6);
  k.turn(V(x, y, z), V(0, 1, 0), [[0, 0.08], [0.02, 0.17], [0.06, 0.17], [0.06, 0.12]], seg, DEEP);
  k.shiny(0.6, () => k.turn(V(x, y, z), V(0, 1, 0), [[0.06, 0.12], [0.1, 0.13], [0.28, 0.13], [0.34, 0.1], [0.36, 0.05]], seg, RED));
  k.turn(V(x, y, z), V(0, 1, 0), [[0.35, 0.15], [0.38, 0.15], [0.42, 0.06], [0.43, 0.001]], seg, DEEP);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    d.wire([V(x + Math.cos(a) * 0.15, y + 0.05, z + Math.sin(a) * 0.15), V(x + Math.cos(a) * 0.15, y + 0.36, z + Math.sin(a) * 0.15)], 0.008, STEEL);
  }
}

/** The plan's turntable on an aerial cabin's roof (a square of `s` m, `h` high): its housing, the race it turns on. */
function turntable(k: Body, d: Body, y: number, s: number, h: number, fine: Fine): void {
  if (!fine) return k.box(-s / 2, s / 2, y, y + h, -s / 2, s / 2, DEEP);
  k.bevel(-s / 2, s / 2, y - 0.02, y + h, -s / 2, s / 2, 0.12, GREEN);
  k.turn(V(0, y + h, 0), V(0, 1, 0), [[-0.02, s * 0.48], [0.02, s * 0.48], [0.02, s * 0.4]], fine === 2 ? 26 : 14, STEEL, true);
  if (fine < 2) return;
  for (let i = 0; i < 4; i++) {
    const o = new Body();
    o.box(-s * 0.28, s * 0.28, y + 0.1, y + h - 0.12, -s / 2 - 0.014, -s / 2 + 0.01, LIT);
    for (const x of [-1, 1]) for (const q of [0.14, h - 0.16]) o.box(x * s * 0.25 - 0.02, x * s * 0.25 + 0.02, y + q - 0.02, y + q + 0.02, -s / 2 - 0.022, -s / 2, STEEL);
    d.put(o, QUARTERS[i]!);
  }
}
const QUARTERS = [0, 1, 2, 3].map((i) => new THREE.Matrix4().makeRotationY((i * Math.PI) / 2));

// ------------------------------------------------------------------ the transloader

/** A semi-trailer unhitched on its legs, a missile in its cradles, lashed, the cover drawn back from its nose. */
function transloader(k: Body, d: Body, fine: Fine): void {
  const { w, l, h } = CABINS.transloader;
  // The deck: planks along it on cross-members, on two deep girders that come up to the coupling at the front.
  if (!fine) {
    k.box(-w / 2, w / 2, h - 0.16, h, -l / 2, l / 2, GREEN);
    k.box(-0.55, 0.55, 0.75, h - 0.16, -l / 2 + 2, l / 2 - 0.3, DEEP);
  } else {
    const n = fine === 2 ? 8 : 3;
    k.flat([V(-w / 2 + 0.09, h - 0.05, -l / 2 + 0.1), V(w / 2 - 0.09, h - 0.05, -l / 2 + 0.1), V(w / 2 - 0.09, h - 0.05, l / 2 - 0.1), V(-w / 2 + 0.09, h - 0.05, l / 2 - 0.1)], V(0, 1, 0), DEEP);
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + 0.09 + ((w - 0.18) * i) / n;
      k.box(x0 + 0.008, x0 + (w - 0.18) / n - 0.008, h - 0.055, h, -l / 2 + 0.1, l / 2 - 0.1, dim(WOOD, 0.62 + 0.2 * hash(i, 3)));
    }
    for (const s of [-1, 1]) k.box(s * (w / 2 - 0.045) - 0.045, s * (w / 2 - 0.045) + 0.045, h - 0.17, h + 0.012, -l / 2, l / 2, GREEN);
    for (const s of [-1, 1]) k.box(-w / 2, w / 2, h - 0.17, h + 0.012, s * (l / 2 - 0.05) - 0.05, s * (l / 2 - 0.05) + 0.05, GREEN);
    for (let i = 0; i < (fine === 2 ? 11 : 5); i++) {
      const z = -l / 2 + 0.6 + ((l - 1.2) * i) / (fine === 2 ? 10 : 4);
      k.box(-w / 2 + 0.05, w / 2 - 0.05, h - 0.15, h - 0.056, z - 0.04, z + 0.04, DEEP);
    }
    for (const s of [-1, 1]) k.plateX([[-l / 2 + 0.2, h - 0.15], [-l / 2 + 0.2, h - 0.36], [-l / 2 + 1.9, h - 0.4], [-l / 2 + 2.3, h - 0.62], [l / 2 - 0.4, h - 0.62], [l / 2 - 0.2, h - 0.4], [l / 2 - 0.2, h - 0.15]], s * 0.5 - 0.05, s * 0.5 + 0.05, DEEP);
    k.turn(V(0, h - 0.16, -l / 2 + 0.75), V(0, -1, 0), [[0, 0.42], [0.05, 0.42], [0.05, 0.05], [0.16, 0.05], [0.16, 0.001]], 14, DEEP, true);
  }
  const r = 0.5;
  for (const z of [l / 2 - 1.2, l / 2 - 2.4]) for (const s of [-1, 1]) {
    wheel(k, s * (w / 2 - 0.2), z, r, 0.27, s, fine);
    if (fine === 2) wheel(k, s * (w / 2 - 0.51), z, r, 0.27, s, 0);
  }
  if (fine) {
    for (const z of [l / 2 - 1.2, l / 2 - 2.4]) k.rod(V(-w / 2 + 0.3, r, z), V(w / 2 - 0.3, r, z), 0.07, DEEP, 8);
    k.box(-0.62, 0.62, r + 0.1, h - 0.6, l / 2 - 2.7, l / 2 - 0.9, DEEP);
    for (const s of [-1, 1]) {
      leg(k, s * 0.8, -l / 2 + 2.5, h - 0.15, fine);
      d.rod(V(s * 0.8, 0.75, -l / 2 + 2.5), V(s * 0.5, h - 0.4, -l / 2 + 3.2), 0.03, DEEP, 5);
      d.box(s * (w / 2 - 0.2) - 0.16, s * (w / 2 - 0.2) + 0.16, 0.3, 0.86, l / 2 - 0.42, l / 2 - 0.4, RUBBER);
      d.bevel(s * 0.9 - 0.25, s * 0.9 + 0.25, h - 0.56, h - 0.17, -0.4, 0.7, 0.02, GREEN);
      for (const e of [-1, 1]) d.plateX([[l / 2 - 1.8 + e * 0.92, 0], [l / 2 - 1.8 + e * 1.28, 0], [l / 2 - 1.8 + e * 1.24, 0.05], [l / 2 - 1.8 + e * 1.04, 0.24]], s * (w / 2 - 0.2) - 0.11, s * (w / 2 - 0.2) + 0.11, YELLOW);
    }
    d.rod(V(-0.8, 0.95, -l / 2 + 2.5), V(0.8, 0.95, -l / 2 + 2.5), 0.03, DEEP, 6);
  }
  // The missile, where the plan has it.
  const m = transloaderMissile({ kind: 'transloader', id: '', at: [0, 0], bearing: 0 }, 0);
  const [y, zn] = [m.nose.h, -m.nose.n];
  k.put(missile(V750, fine, false), new THREE.Matrix4().makeTranslation(0, y, zn));
  // The cradles: a saddle under it on two posts, felt in its seat, a strap over with its tightener.
  const cradles = [3.5, -0.5, -3.3];
  for (const z of cradles) {
    const rr = z > -zn - V750.booster - 0.2 && z > 1 ? V750.boosterD / 2 : V750.bodyD / 2;
    if (!fine) {
      k.box(-0.42, 0.42, h, y - rr * 0.6, z - 0.12, z + 0.12, DEEP);
      continue;
    }
    const seat = Array.from({ length: 9 }, (_, i): P2 => { const a = Math.PI + (Math.PI * (i + 0.6)) / 9.2; return [Math.cos(a) * (rr + 0.015), y + Math.sin(a) * (rr + 0.015)]; });
    k.plateZ([[-0.5, h], [0.5, h], [rr + 0.13, y - 0.02], ...seat.slice().reverse(), [-rr - 0.13, y - 0.02]], z - 0.07, z + 0.07, DEEP);
    const over = Array.from({ length: 13 }, (_, i): P2 => { const a = -0.15 + ((Math.PI + 0.3) * i) / 12; return [Math.cos(a) * (rr + 0.012), y + Math.sin(a) * (rr + 0.012)]; });
    d.plate([...over, ...over.map(([a, b]): P2 => [a * ((rr + 0.022) / (rr + 0.012)), y + (b - y) * ((rr + 0.022) / (rr + 0.012))]).reverse()], z - 0.035, z + 0.035, (a, b, t) => V(a, b, t), ROPE);
    d.box(rr + 0.02, rr + 0.075, y - 0.1, y + 0.02, z - 0.03, z + 0.03, STEEL);
  }
  if (!fine) {
    k.turn(V(0, y, 0), V(0, 0, 1), [[zn + 1.75, 0.3], [zn + 1.75, 0.34], [zn + 4.05, 0.36], [zn + 4.05, 0.2]], 8, CANVAS);
    return;
  }
  // The cover: canvas over its fore part, pulled back from the nose and bunched before the wings, roped down.
  const z0 = zn + 1.75;
  const z1 = zn + 4.05;
  const rows = fine === 2 ? 22 : 7;
  const round = fine === 2 ? 14 : 8;
  const cover: V3[][] = [];
  const under: V3[][] = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const z = z0 + (z1 - z0) * t;
    const bunch = Math.max(0, (t - 0.72) / 0.28);
    const row: V3[] = [];
    const low: V3[] = [];
    for (let j = 0; j <= round; j++) {
      const a = -0.45 + ((Math.PI + 0.9) * j) / round;
      const fold = 0.018 * Math.sin(z * 9 + a * 2) + (0.02 + 0.06 * bunch) * Math.sin(z * (14 + 20 * bunch) + Math.sin(a * 3) * 1.6);
      const flare = Math.max(0, -Math.sin(a)) * 0.12;
      const q = V750.bodyD / 2 + 0.066 + Math.max(-0.012, fold) + 0.05 * bunch + flare;
      row.push(V(Math.cos(a) * q, y + Math.sin(a) * (q + flare), z));
      low.push(V(Math.cos(a) * (q - 0.012), y + Math.sin(a) * (q + flare - 0.012), z));
    }
    cover.push(row);
    under.push(low);
  }
  const mid = (i: number) => V(0, y, cover[i]![0]!.z);
  const tone = (p: V3) => dim(CANVAS, 0.8 + 0.3 * hash(Math.round(p.z * 7), Math.round(p.x * 9)));
  k.sheet(cover, false, tone, mid);
  const away = new Body();
  away.sheet(under, false, dim(CANVAS, 0.55), mid);
  // The same sheet from within: its faces turned in.
  for (let i = 0; i < away.pos.length; i += 9) {
    const p = [0, 3, 6].map((j) => V(away.pos[i + j]!, away.pos[i + j + 1]!, away.pos[i + j + 2]!));
    const n = V(-away.nor[i]!, -away.nor[i + 1]!, -away.nor[i + 2]!);
    d.tri(p[0]!, p[1]!, p[2]!, n, n, n, dim(CANVAS, 0.5));
  }
  for (const t of [0.12, 0.42, 0.7]) {
    const i = Math.round(t * rows);
    d.wire([V(-0.95, h + 0.02, cover[i]![0]!.z + 0.1), ...cover[i]!.slice().reverse().filter((_, j) => j % 2 === 0).map((p) => p.clone().add(V(0, 0.012, 0))), V(0.95, h + 0.02, cover[i]![0]!.z - 0.1)], 0.011, ROPE);
  }
}

// ------------------------------------------------------------------ every kind

/** Everything of a cabin, van, trailer or generator but what turns: into `k` (throws a shadow) and `d` (does not). */
export function van(k: Body, d: Body, kind: CabinKind, id: string, fine: Fine): void {
  if (kind === 'transloader') return transloader(k, d, fine);
  const { w, l, h } = CABINS[kind];
  const foot = kind === 'snr125' ? 1.0 : 1.05;
  chassis(k, d, w, l, foot, fine);
  shell(k, d, w, l, foot, h, fine);
  const x = w / 2;
  if (kind === 'snr75') turntable(k, d, h, 2.2, 0.6, fine);
  if (kind === 'snr125') turntable(k, d, h, 1.8, 0.7, fine);
  if (kind === 'p12') {
    const o = mast(fine);
    const z = l / 2 - P12_MAST.back;
    k.put(o, new THREE.Matrix4().makeTranslation(0, h, z));
    // Its guys, from two thirds up it to the roof's edges: under the array's sweep.
    if (fine) for (const s of [-1, 1]) for (const e of [z - 2.2, z + 1.9]) d.wire([V(s * 0.1, h + 4.1, z), V(s * (w / 2 - 0.1), h + 0.03, e)], 0.011, STEEL);
  }
  if (id.endsWith('-control')) dutyLamp(k, d, fine);
  if (kind === 'generator') {
    const front = -l / 2;
    k.rod(V(0.7, h - 0.05, -(l / 2 - 0.6)), V(0.7, h + 0.72, -(l / 2 - 0.6)), 0.07, BLACK, fine ? 10 : 5);
    if (id.endsWith('generator-1') || id.endsWith('generator')) samovar(k, d, V(-0.4, h + 0.012, l / 2 - 1.2), fine === 0 ? 1 : fine);
    if (!fine) return;
    // The stack's flap, the silencer lying on the roof's edge below it, soot on the roof about it.
    d.turn(V(0.7, h + 0.72, -(l / 2 - 0.6)), V(0, 1, 0), [[0, 0.07], [0.01, 0.055], [-0.1, 0.05], [-0.1, 0.001]], 10, dim(BLACK, 0.5), true);
    d.box(0.6, 0.84, h + 0.8, h + 0.812, -(l / 2 - 0.5), -(l / 2 - 0.72), DEEP);
    d.rod(V(0.7, h + 0.7, -(l / 2 - 0.51)), V(0.7, h + 0.8, -(l / 2 - 0.5)), 0.01, DEEP, 4);
    // The radiator: a frame in the front, its core dark, bars up it, a badge-less cap over.
    d.bevel(-0.82, 0.82, foot + 0.14, h - 0.24, front - 0.05, front + 0.02, 0.02, LIT);
    d.box(-0.72, 0.72, foot + 0.24, h - 0.34, front - 0.056, front - 0.05, BLACK);
    const bars = fine === 2 ? 15 : 7;
    for (let i = 0; i < bars; i++) {
      const q = -0.7 + (1.4 * i) / (bars - 1);
      d.box(q - 0.012, q + 0.012, foot + 0.24, h - 0.34, front - 0.075, front - 0.055, GREEN);
    }
    for (const y of [0.55, 1.0]) d.box(-0.72, 0.72, foot + y - 0.015, foot + y + 0.015, front - 0.085, front - 0.06, GREEN);
    // The engine's doors down each side, louvred; the board at the back with its switches and dials under a hood.
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const z = -l / 2 + 0.62 + i * 1.32;
      louvres(d, s * x, s, z, z + 0.95, h - 0.95, h - 0.28, fine);
      d.box(Math.min(s * x, s * (x + 0.012)), Math.max(s * x, s * (x + 0.012)), foot + 0.16, h - 1.05, z - 0.02, z + 0.97, LIT);
      d.box(Math.min(s * x, s * (x + 0.05)), Math.max(s * x, s * (x + 0.05)), foot + 0.36, foot + 0.4, z + 0.76, z + 0.9, STEEL);
    }
    const bz = l / 2;
    d.box(-0.8, 0.8, foot + 0.35, h - 0.3, bz, bz + 0.02, DEEP);
    d.plateX([[bz, h - 0.3], [bz + 0.32, h - 0.42], [bz + 0.32, h - 0.44], [bz, h - 0.33]], -0.82, 0.82, GREEN);
    for (let i = 0; i < 5; i++) {
      const q = -0.58 + i * 0.29;
      d.turn(V(q, h - 0.66, bz + 0.02), V(0, 0, 1), [[0, 0.085], [0.025, 0.085], [0.025, 0.07]], 8, BLACK, true);
      d.shiny(SHINE.glass, () => d.flat(circle(q, h - 0.66, 0.07, 10).map(([a, b]) => V(a, b, bz + 0.034)), V(0, 0, 1), WHITE));
      if (fine === 2) d.box(q - 0.03, q + 0.03, h - 1.02, h - 0.9, bz + 0.02, bz + 0.06, i % 2 ? RED : BLACK);
    }
    if (fine === 2) sockets(d, -x, -1, l / 2 - 0.55, foot + 0.42, 3, fine);
    // Drums beside it, one on its side on two billets with its tap, a jerrican and a funnel.
    for (const [a, b, c] of [[x + 0.75, 0.6, 0], [x + 0.8, 1.28, 1], [x + 1.4, 0.95, 2]] as const) drum(d, a, b, c === 1 ? mix(DEEP, RED, 0.35) : c === 2 ? LIT : DEEP, fine);
    const o = new Body();
    drum(o, 0, 0, GREEN, fine);
    d.put(o, new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x + 1.45, 0.42, -0.55));
    for (const q of [x + 0.75, x + 1.25]) d.box(q - 0.06, q + 0.06, 0, 0.17, -0.85, -0.25, WOOD);
    d.bevel(x + 0.55, x + 0.72, 0, 0.47, 1.75, 2.09, 0.025, LIT);
    d.tube([V(x + 0.63, 0.47, 1.82), V(x + 0.63, 0.53, 1.86), V(x + 0.63, 0.53, 1.98), V(x + 0.63, 0.47, 2.02)], 0.012, 5, LIT);
    return;
  }
  if (!fine) return;
  // A door in the back with its steps, a ladder to the roof, the cables' panel (the low preset: the door alone).
  const tall = h > 2.2;
  if (tall) door(d, kind === 'p12' ? -0.3 : 0.3, l / 2, foot, fine);
  if (fine === 2) ladder(d, x, 1, tall ? l / 2 - 0.5 : l / 2 - 0.4, foot - 0.45, h, fine);
  if (fine === 2) sockets(d, -x, -1, -l / 2 + 0.75, foot + 0.5, kind === 'cabin' ? 4 : 3, fine);
  if (kind === 'cabin' || kind === 'p12' || kind === 'p15' || kind === 'snr75') {
    if (id.endsWith('-power-switch')) for (const s of [-1, 1]) for (const z of [-0.4, 1.15]) louvres(d, s * x, s, z, z + 1.1, foot + 0.5, h - 0.45, fine);
    else {
      for (const s of [-1, 1]) for (const z of id.endsWith('-control') ? [-0.9, 0.35] : [s > 0 ? -1.1 : 0.7]) port(d, s * x, s, z, h - 0.8, 0.62, 0.42);
      if (fine === 2) louvres(d, x, 1, -l / 2 + 0.45, -l / 2 + 1.15, foot + 0.35, foot + 0.95, fine);
      if (fine === 2) louvres(d, -x, -1, l / 2 - 1.6, l / 2 - 0.9, foot + 0.35, foot + 0.95, fine);
    }
  } else {
    // The park's aerial trailer: equipment doors down each side, a rail round what is left of its deck.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const z = -l / 2 + 0.5 + i * 1.28;
      if (s < 0 && i === 0) continue;
      d.box(Math.min(s * x, s * (x + 0.02)), Math.max(s * x, s * (x + 0.02)), foot + 0.16, h - 0.16, z, z + 1.12, LIT);
      d.box(Math.min(s * x, s * (x + 0.05)), Math.max(s * x, s * (x + 0.05)), h - 0.42, h - 0.3, z + 0.92, z + 0.98, STEEL);
    }
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      const [a, b] = [e * (l / 2 - 0.1), e * 1.15];
      d.tube([V(s * (x - 0.09), h, a), V(s * (x - 0.09), h + 0.72, a), V(s * (x - 0.09), h + 0.72, b), V(s * (x - 0.09), h, b)], 0.018, 5, STEEL);
      d.rod(V(s * (x - 0.09), h + 0.38, a), V(s * (x - 0.09), h + 0.38, b), 0.013, STEEL, 5);
    }
  }
  if (tall && kind !== 'snr75') for (const z of kind === 'cabin' ? [0.6, 1.9] : [-l / 2 + 1.0]) cowl(d, id.endsWith('-control') ? -0.5 : 0.1, h, z);
  // An extinguisher by the door, a shovel and a pick in their clips on the side, a stencilled dash or two of red.
  if (fine === 2 && tall) {
    d.turn(V(-0.75, foot + 0.4, l / 2 + 0.08), V(0, 1, 0), [[0, 0.001], [0, 0.065], [0.36, 0.065], [0.42, 0.03], [0.48, 0.025], [0.48, 0.001]], 9, RED);
    d.rod(V(x + 0.05, foot + 0.24, -0.2), V(x + 0.05, foot + 0.24, 0.95), 0.016, WOOD, 5);
    d.plateX([[0.95, foot + 0.13], [1.2, foot + 0.15], [1.25, foot + 0.24], [1.2, foot + 0.33], [0.95, foot + 0.35]], x + 0.035, x + 0.05, STEEL);
  }
}
