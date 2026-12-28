/**
 * The goods yard's stock (src/gull/game/goodsYard.ts GOODS_STOCK), built as the passenger stock is (./trainModels.ts,
 * the same Kit and frame: x across, y up from the rail top, the nose at −z): a small diesel shunter, a steel mineral
 * wagon, wooden opens, a van, a flat with a box container, a tank, a bolster with timber, a sheeted open, a brake van.
 * Generic to each type (docs/1967/kingswear-yard.md; sizes A): no company's name, no number, no maker's plate; what is
 * chalked on a side is a scrawl.
 *
 * Two forms: `goodsGeometry` is the plain one, drawn from a little way off and measured for what is solid;
 * `goodsNearGeometry` has the planks, the strapping, the running gear and the load's own surface, and is drawing only.
 */
import * as THREE from 'three';
import { Kit, ROLE_COLOUR, mergeParts } from '../../render/period/geom';
import { GOODS_STOCK, type GoodsKind } from '../game/goodsYard';
import { Rng } from '../game/rng';

const W = 2.4;

export const GOODS_PAINT = {
  steel: 0x757876,
  steelDark: 0x5f6260,
  rust: 0x6b4330,
  rustDark: 0x4d3226,
  grey: 0x6f6d66,
  bareWood: 0x857762,
  bauxite: 0x6e3b2a,
  bauxiteDark: 0x5d3225,
  frame: 0x242321,
  iron: 0x2d2b29,
  tyre: 0x55504a,
  roof: 0x6a6a66,
  sheet: 0x2b3034,
  sheetFold: 0x3b4247,
  rain: 0x59666f,
  rope: 0x9a8a68,
  coal: 0x17181a,
  coalLit: 0x26282b,
  chalk: 0xd8d6cc,
  tank: 0x26292c,
  container: 0x6d2328,
  shunterGreen: 0x2f5239,
  shunterLining: 0xc6a44c,
  yellow: 0xdcb52a,
  red: 0x9c2a20,
  timber: 0x8a6a44,
  timberEnd: 0xb79868,
  white: 0xd9d5c8,
  lamp: 0xb9b6aa,
  step: 0x4a4238,
} as const;
const C = GOODS_PAINT;
/** The floor, the solebar's middle, the buffers' height (m above the rail). */
const FLOOR = 1.22;
const SOLE = 1.05;
const WHEEL = 0.46;

/** A paint a little lighter or darker, by a seeded draw: no two planks alike. */
function tint(c: number, rng: Rng, by = 0.1): number {
  const k = 1 + (rng.next() * 2 - 1) * by;
  const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k)));
  return (f(16) << 16) | (f(8) << 8) | f(0);
}

/** A surface over the plan: heights by `y(u, v)`, u across and v along, each −1 to 1. */
function surface(k: Kit, w: number, l: number, zMid: number, nu: number, nv: number, y: (u: number, v: number) => number, colour: number): void {
  const g = new THREE.PlaneGeometry(w, l, nu, nv).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, y(p.getX(i) / (w / 2), p.getZ(i) / (l / 2)));
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  k.add('body', flat.translate(0, 0, k.z(zMid)), colour);
}

/** Solebars, headstocks, wheels, buffers; near: axleguards, springs, axleboxes, brake gear, the hook and its links. */
function underframe(k: Kit, half: number, o: { solebar?: number; lever?: boolean; vacuum?: boolean } = {}): void {
  const L = k.L;
  const B = 0.42;
  const sole = o.solebar ?? C.frame;
  const mid = L / 2;
  k.pair('body', 0.11, 0.24, L - 2 * B, 0.98, SOLE, mid, sole);
  for (const z of [B + 0.06, L - B - 0.06]) k.box('body', W - 0.1, 0.3, 0.12, 0, SOLE, z, sole);
  if (k.far) k.box('black', 1.9, 0.22, L - 2 * B - 0.3, 0, SOLE, mid, C.frame);
  else for (const x of [-0.45, 0, 0.45]) k.box('black', 0.08, 0.18, L - 2 * B - 0.2, x, SOLE, mid, C.frame);
  for (const s of [-1, 1]) {
    const za = mid + s * half;
    for (const x of [-0.75, 0.75]) {
      if (k.far) k.cyl('tyre', WHEEL, WHEEL, 0.13, 'x', x, WHEEL, za, 16, C.frame);
      else {
        k.cyl('body', WHEEL, WHEEL, 0.03, 'x', x - Math.sign(x) * 0.055, WHEEL + 0.02, za, 20, C.rustDark);
        k.cyl('body', WHEEL - 0.01, WHEEL - 0.01, 0.11, 'x', x, WHEEL, za, 20, C.tyre);
        k.cyl('body', WHEEL - 0.08, WHEEL - 0.08, 0.02, 'x', x + Math.sign(x) * 0.055, WHEEL, za, 20, C.rustDark);
        k.cyl('body', 0.12, 0.1, 0.05, 'x', x + Math.sign(x) * 0.08, WHEEL, za, 10, C.frame);
      }
    }
    if (k.far) {
      k.pair('black', 0.06, 0.42, 0.62, 0.98, 0.78, za, C.frame);
      continue;
    }
    k.cyl('body', 0.07, 0.07, 1.9, 'x', 0, WHEEL, za, 8, C.frame);
    for (const x of [-0.98, 0.98]) {
      // The axleguard: a plate with two legs down either side of the box.
      for (const t of [-1, 1]) k.strut('black', za + t * 0.42, 0.95, za + t * 0.17, 0.42, 0.03, 0.07, x, C.iron);
      k.box('black', 0.03, 0.12, 0.36, x, 0.9, za, C.iron);
      k.box('black', 0.02, 0.05, 0.42, x, 0.36, za, C.iron);
      k.box('body', 0.17, 0.22, 0.2, x + Math.sign(x) * 0.07, WHEEL, za, C.rustDark);
      k.box('body', 0.02, 0.12, 0.13, x + Math.sign(x) * 0.165, WHEEL, za, C.iron);
      // The spring: leaves, each shorter than the last.
      for (let i = 0; i < 4; i++) k.box('black', 0.08, 0.022, 0.94 - i * 0.18, x + Math.sign(x) * 0.06, 0.79 - i * 0.024, za, i % 2 ? C.iron : C.rustDark);
      // A brake block and its hanger.
      k.box('body', 0.08, 0.3, 0.07, Math.sign(x) * 0.75, 0.5, za - s * 0.51, C.rust);
      k.box('black', 0.03, 0.55, 0.03, Math.sign(x) * 0.75, 0.75, za - s * 0.54, C.iron);
    }
  }
  if (!k.far && o.lever !== false) {
    // The hand brake: a long lever each side, pinned up in its guide.
    for (const x of [-1.08, 1.08]) {
      k.strut('body', mid - 0.1, 0.72, mid + half * 0.93 + 0.5, 0.95, 0.03, 0.06, x, C.iron);
      k.box('body', 0.035, 0.07, 0.24, x, 0.96, mid + half * 0.93 + 0.6, C.white);
      for (const d of [-0.05, 0.05]) k.box('body', 0.03, 0.62, 0.025, x, 0.72, mid + half * 0.93 + 0.32 + d, C.iron);
    }
    k.cyl('black', 0.04, 0.04, 2.1, 'x', 0, 0.68, mid, 6, C.iron);
    for (const x of [-0.75, 0.75]) for (const s of [-1, 1]) k.strut('black', mid, 0.68, mid + s * (half - 0.5), 0.5, 0.04, 0.04, x, C.iron);
  }
  if (!k.far && o.vacuum) k.cyl('black', 0.24, 0.24, 0.5, 'y', 0.35, 0.78, mid + 0.5, 12, C.frame);
  ends(k, B);
}

/** Buffers and couplings at both ends: a buffer's face is the vehicle's end, so two coupled touch. */
function ends(k: Kit, B: number): void {
  const L = k.L;
  for (const [z, s] of [[0, 1], [L, -1]] as const) {
    for (const x of [-0.87, 0.87]) {
      if (k.far) k.cyl('body', 0.18, 0.12, B, 'z', x, SOLE, z + s * (B / 2), 10, C.iron);
      else {
        k.cyl('body', 0.2, 0.2, 0.045, 'z', x, SOLE, z + s * 0.022, 16, C.tyre);
        k.cyl('body', 0.065, 0.065, 0.2, 'z', x, SOLE, z + s * 0.13, 8, C.tyre);
        k.cyl('body', 0.12, 0.12, 0.2, 'z', x, SOLE, z + s * 0.31, 12, C.frame);
        k.box('body', 0.36, 0.3, 0.04, x, SOLE, z + s * (B - 0.02), C.frame);
      }
    }
    if (k.far) {
      k.box('black', 0.12, 0.22, B - 0.06, 0, 0.95, z + s * (B / 2 + 0.03), C.iron);
      continue;
    }
    // The hook, and three links of which the end one hangs over the next wagon's hook.
    k.box('body', 0.05, 0.16, 0.26, 0, SOLE, z + s * (B - 0.13), C.iron);
    k.box('body', 0.05, 0.1, 0.06, 0, SOLE + 0.06, z + s * (B - 0.27), C.iron);
    for (let i = 0; i < 3; i++) {
      const g = new THREE.TorusGeometry(0.075, 0.018, 5, 10).scale(1, 1.45, 1);
      if (i % 2) g.rotateY(Math.PI / 2);
      g.rotateX(s * 0.9);
      k.add('body', g.translate(0, SOLE - 0.1 - i * 0.05, k.z(z + s * (B - 0.28 - i * 0.12))), C.iron);
    }
  }
}

/** A side or an end of planks (near), or one board (far). `door` leaves the drop door's straps. */
function planks(k: Kit, rng: Rng, paint: number, y0: number, y1: number, n: number, zf: number, zt: number, wide: number): void {
  const L = zt - zf;
  const mid = (zf + zt) / 2;
  if (k.far) {
    k.pair('body', 0.08, y1 - y0, L, wide / 2 - 0.04, (y0 + y1) / 2, mid, paint);
    for (const z of [zf + 0.04, zt - 0.04]) k.box('body', wide - 0.1, y1 - y0, 0.08, 0, (y0 + y1) / 2, z, paint);
    return;
  }
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + h * (i + 0.5);
    for (const x of [-1, 1]) {
      // Each side in three: fixed, door, fixed.
      const cutAt = [zf, mid - 0.78, mid + 0.78, zt];
      for (let j = 0; j < 3; j++) k.box('body', 0.07, h - 0.014, cutAt[j + 1]! - cutAt[j]! - 0.012, x * (wide / 2 - 0.045), y, (cutAt[j]! + cutAt[j + 1]!) / 2, tint(rng.next() < 0.13 ? C.bareWood : paint, rng));
    }
    for (const z of [zf + 0.035, zt - 0.035]) k.box('body', wide - 0.14, h - 0.014, 0.07, 0, y, z, tint(paint, rng));
  }
  k.pair('black', 0.03, y1 - y0, L - 0.05, wide / 2 - 0.09, (y0 + y1) / 2, mid, C.frame);
  // Corner plates, the door's hinges and its two bangers, side knees.
  for (const x of [-1, 1]) {
    for (const z of [zf + 0.09, zt - 0.09]) k.box('body', 0.014, y1 - y0, 0.18, x * (wide / 2 - 0.005), (y0 + y1) / 2, z, C.iron);
    for (const z of [mid - 0.55, mid, mid + 0.55]) k.box('body', 0.018, y1 - y0 + 0.1, 0.06, x * (wide / 2 - 0.004), (y0 + y1) / 2 - 0.04, z, C.iron);
    for (const z of [mid - 0.86, mid + 0.86]) k.box('body', 0.03, y1 - y0 + 0.12, 0.05, x * (wide / 2), (y0 + y1) / 2 - 0.04, z, C.iron);
    for (const s of [-1, 1]) k.strut('body', mid + s * 0.95, y0 + 0.02, s > 0 ? zt - 0.2 : zf + 0.2, y1 - 0.05, 0.014, 0.05, x * (wide / 2 - 0.004), C.iron);
  }
  for (const z of [zf - 0.03, zt + 0.03]) for (const x of [-0.45, 0.45]) k.box('body', 0.09, y1 - y0 + 0.2, 0.07, x, (y0 + y1) / 2 - 0.1, z, C.iron);
}

/** Somebody's chalk on a black patch: strokes, no word. */
function chalk(k: Kit, rng: Rng, zMid: number, y: number, x: number): void {
  if (k.far) return;
  for (const s of [-1, 1]) {
    k.box('body', 0.012, 0.2, 0.52, s * x, y, zMid, C.frame);
    for (let row = 0; row < 2; row++) {
      let z = zMid - 0.21;
      while (z < zMid + 0.2) {
        const w = rng.range(0.02, 0.05);
        k.strut('body', z, y + 0.05 - row * 0.09 + rng.range(-0.025, 0.02), z + w, y + 0.05 - row * 0.09 + rng.range(-0.02, 0.03), 0.006, 0.01, s * (x + 0.008), C.chalk);
        z += w + 0.012;
      }
    }
  }
}

/** Coal heaped above the sides (or not to them): lumps by the surface's own noise. */
function coal(k: Kit, rng: Rng, l: number, y: number, crown: number, zMid: number): void {
  const n: number[] = Array.from({ length: 400 }, () => rng.next());
  const at = (i: number, j: number) => n[(((i * 31 + j * 17) % 400) + 400) % 400]!;
  const nu = k.far ? 4 : 12;
  const nv = k.far ? 6 : 26;
  surface(k, W - 0.24, l, zMid, nu, nv, (u, v) => {
    const heap = crown * Math.max(0, 1 - 0.75 * u * u) * Math.max(0, 1 - 0.7 * v ** 4);
    const edge = Math.max(Math.abs(u), Math.abs(v)) > 0.98 ? 0 : 1;
    return y + heap + (k.far ? 0 : edge * 0.13 * (at(Math.round((u + 1) * 6), Math.round((v + 1) * 13)) - 0.4));
  }, C.coal);
  if (!k.far) {
    for (let i = 0; i < 26; i++) {
      const u = rng.range(-0.8, 0.8);
      const v = rng.range(-0.9, 0.9);
      const g = new THREE.DodecahedronGeometry(rng.range(0.05, 0.1), 0).rotateY(rng.range(0, 3));
      k.add('body', g.translate(u * (W / 2 - 0.15), y + crown * (1 - 0.75 * u * u) * (1 - 0.7 * v ** 4) + 0.03, k.z(zMid) + (v * l) / 2), i % 3 ? C.coal : C.coalLit);
    }
  }
}

function mineral(k: Kit): void {
  const rng = new Rng(11);
  const L = k.L;
  underframe(k, GOODS_STOCK.mineral.half);
  const [zf, zt] = [0.5, L - 0.5];
  const mid = L / 2;
  const top = 2.62;
  k.box('body', W - 0.1, 0.06, zt - zf, 0, FLOOR - 0.03, mid, C.rustDark);
  k.pair('body', 0.06, top - FLOOR, zt - zf, W / 2 - 0.03, (FLOOR + top) / 2, mid, C.steel);
  for (const z of [zf + 0.03, zt - 0.03]) k.box('body', W - 0.1, top - FLOOR, 0.06, 0, (FLOOR + top) / 2, z, C.steel);
  if (!k.far) {
    // The rim, the pressed ribs, the side door in its frame with its flap over, the rust that starts at every seam.
    k.pair('body', 0.1, 0.07, zt - zf + 0.04, W / 2 - 0.02, top, mid, C.steelDark);
    for (const z of [zf, zt]) k.box('body', W, 0.07, 0.1, 0, top, z, C.steelDark);
    for (const x of [-1, 1]) {
      for (const z of [zf + 0.05, mid - 0.8, mid + 0.8, zt - 0.05]) k.box('body', 0.07, top - FLOOR + 0.12, 0.09, x * (W / 2 + 0.01), (FLOOR + top) / 2 - 0.05, z, C.steelDark);
      k.box('body', 0.03, 0.05, 1.5, x * (W / 2 + 0.01), 2.2, mid, C.steelDark);
      for (const z of [mid - 0.45, mid + 0.45]) k.box('body', 0.04, 0.95, 0.07, x * (W / 2 + 0.015), 1.68, z, C.iron);
      // The white stripe that says which end tips.
      k.strut('body', mid + 0.92, FLOOR + 0.05, zt - 0.14, top - 0.08, 0.008, 0.08, x * (W / 2 + 0.004), C.white);
      for (let i = 0; i < 16; i++) {
        const z = rng.range(zf + 0.1, zt - 0.1);
        const low = rng.next() < 0.6;
        const h = rng.range(0.08, 0.42);
        k.box('body', 0.005, h, rng.range(0.04, 0.3), x * (W / 2 + 0.002), low ? FLOOR + h / 2 : top - 0.04 - h / 2, z, rng.next() < 0.5 ? C.rust : C.rustDark);
      }
    }
    for (const z of [zf - 0.02, zt + 0.02]) for (const x of [-0.7, 0, 0.7]) k.box('body', 0.09, top - FLOOR, 0.05, x, (FLOOR + top) / 2, z, C.steelDark);
    chalk(k, rng, zf + 0.75, FLOOR + 0.3, W / 2 + 0.006);
  }
  coal(k, rng, zt - zf - 0.12, top - 0.22, 0.42, mid);
}

function open(k: Kit): void {
  const rng = new Rng(23);
  const L = k.L;
  underframe(k, GOODS_STOCK.open.half);
  const [zf, zt] = [0.5, L - 0.5];
  const mid = L / 2;
  const top = 2.3;
  k.box('wood', W - 0.12, 0.07, zt - zf, 0, FLOOR - 0.035, mid, C.step);
  planks(k, rng, C.grey, FLOOR, top, 5, zf, zt, W);
  if (!k.far) for (let i = 0; i < 24; i++) k.box('body', W - 0.2, 0.012, 0.19, 0, FLOOR + 0.004, zf + 0.12 + i * ((zt - zf - 0.24) / 23), tint(C.bareWood, rng, 0.2));
  chalk(k, rng, zf + 0.8, FLOOR + 0.35, W / 2 + 0.002);
  // Crates and drums, and room to stand among them.
  const crate = (x: number, z: number, s: number, h: number) => {
    k.box('body', s, h, s, x, FLOOR + h / 2, z, C.bareWood);
    if (k.far) return;
    for (const e of [-1, 1]) for (const y of [0.08, h - 0.08]) {
      k.box('body', s + 0.03, 0.07, 0.02, x, FLOOR + y, z + e * (s / 2 + 0.005), C.timberEnd);
      k.box('body', 0.02, 0.07, s + 0.03, x + e * (s / 2 + 0.005), FLOOR + y, z, C.timberEnd);
    }
  };
  crate(-0.55, zf + 0.7, 0.95, 0.85);
  crate(0.5, zf + 0.65, 0.8, 0.7);
  crate(0.45, zf + 1.6, 0.85, 1.25);
  for (const [x, z] of [[-0.75, zt - 0.5], [-0.1, zt - 0.55], [0.55, zt - 0.5], [-0.42, zt - 1.1]] as const) {
    k.cyl('body', 0.29, 0.29, 0.88, 'y', x, FLOOR + 0.44, z, 14, x > 0 ? C.bauxite : 0x33473a);
    if (!k.far) for (const y of [0.3, 0.6]) k.cyl('body', 0.3, 0.3, 0.02, 'y', x, FLOOR + y, z, 14, C.iron);
  }
}

function sheeted(k: Kit): void {
  const rng = new Rng(37);
  const L = k.L;
  underframe(k, GOODS_STOCK.sheeted.half);
  const [zf, zt] = [0.5, L - 0.5];
  const mid = L / 2;
  const top = 2.3;
  k.box('body', W - 0.12, 0.1, zt - zf, 0, FLOOR - 0.05, mid, C.step);
  planks(k, rng, C.bauxite, FLOOR, top, 5, zf, zt, W);
  chalk(k, rng, zt - 0.8, FLOOR + 0.3, W / 2 + 0.002);
  // The sheet: over a load higher in the middle, sagging between, its skirt over the top planks.
  const nu = k.far ? 6 : 14;
  const nv = k.far ? 6 : 24;
  const over = (u: number, v: number): number => {
    const a = Math.abs(u);
    if (a > 0.985 || Math.abs(v) > 0.99) return top - 0.42 + (k.far ? 0 : 0.03 * Math.sin(v * 21 + u * 17));
    const load = 0.62 * (1 - a ** 2.6) * (1 - Math.abs(v) ** 5);
    const sag = k.far ? 0 : 0.055 * Math.sin(v * 9.5) * (1 - a) + 0.03 * Math.sin(v * 23 + u * 4) * a;
    return top + 0.03 + load - sag;
  };
  surface(k, W + 0.06, zt - zf + 0.1, mid, nu, nv, over, C.sheet);
  if (k.far) return;
  for (const v of [-0.68, -0.22, 0.24, 0.7]) {
    // The ropes over it, hauled down to the solebar's cleats.
    const z = mid + (v * (zt - zf)) / 2;
    const n = 10;
    for (let i = 0; i < n; i++) {
      const u0 = -1 + (2 * i) / n;
      const u1 = -1 + (2 * (i + 1)) / n;
      const [x0, x1] = [u0 * (W / 2 + 0.03), u1 * (W / 2 + 0.03)];
      const [y0, y1] = [over(u0 * 0.98, v) + 0.025, over(u1 * 0.98, v) + 0.025];
      const g = new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0) + 0.01, 0.024, 0.024).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, k.z(z));
      k.add('body', g, C.rope);
    }
    for (const x of [-1, 1]) k.box('body', 0.022, 1.2, 0.022, x * (W / 2 + 0.035), top - 0.55, z, C.rope);
  }
  // Rain lying in two of the sags, and a fold or two gone grey.
  for (const [v, r] of [[0.17, 0.3], [-0.49, 0.22]] as const) k.add('body', new THREE.CircleGeometry(r, 12).rotateX(-Math.PI / 2).scale(1.4, 1, 0.7).translate(0.1, over(0.1, v) + 0.03, k.z(mid + (v * (zt - zf)) / 2)), C.rain);
}

function goodsVan(k: Kit): void {
  const rng = new Rng(41);
  const L = k.L;
  underframe(k, GOODS_STOCK['goods-van'].half, { vacuum: true });
  const [zf, zt] = [0.48, L - 0.48];
  const mid = L / 2;
  const eaves = 3.0;
  k.box('body', W - 0.06, eaves - FLOOR + 0.04, zt - zf - 0.04, 0, (FLOOR + eaves) / 2, mid, k.far ? C.bauxite : C.bauxiteDark);
  roof(k, W + 0.1, eaves, 0.38, zt - zf + 0.12, mid, C.roof);
  for (const z of [zf + 0.01, zt - 0.01]) k.cyl('body', 0.11, 0.11, 0.05, 'z', 0, eaves + 0.05, z, 8, C.bauxiteDark);
  if (k.far) {
    k.pair('body', 0.03, 1.6, 0.05, W / 2 - 0.02, 2.1, mid - 0.75, C.iron);
    k.pair('body', 0.03, 1.6, 0.05, W / 2 - 0.02, 2.1, mid + 0.75, C.iron);
    return;
  }
  for (const x of [-1, 1]) {
    // Upright boards, the pair of doors in plywood, the framing and its brace.
    const n = 15;
    for (const [a, b] of [[zf, mid - 0.78], [mid + 0.78, zt]] as const) for (let i = 0; i < n; i++) {
      const w = (b - a) / n;
      k.box('body', 0.03, eaves - FLOOR, w - 0.012, x * (W / 2 - 0.015), (FLOOR + eaves) / 2, a + w * (i + 0.5), tint(C.bauxite, rng, 0.12));
    }
    for (const z of [mid - 0.38, mid + 0.38]) k.box('body', 0.04, eaves - FLOOR - 0.1, 0.74, x * (W / 2 - 0.01), (FLOOR + eaves) / 2 - 0.02, z, tint(C.bauxite, rng, 0.06));
    for (const z of [zf + 0.05, mid - 0.8, mid + 0.8, zt - 0.05]) k.box('body', 0.06, eaves - FLOOR + 0.05, 0.08, x * (W / 2 + 0.005), (FLOOR + eaves) / 2, z, C.bauxiteDark);
    for (const s of [-1, 1]) k.strut('body', mid + s * 0.86, FLOOR + 0.06, s > 0 ? zt - 0.12 : zf + 0.12, eaves - 0.1, 0.04, 0.07, x * (W / 2 + 0.01), C.bauxiteDark);
    for (const y of [1.5, 2.65]) for (const s of [-1, 1]) k.box('body', 0.03, 0.06, 0.55, x * (W / 2 + 0.018), y, mid + s * 0.5, C.iron);
    k.box('body', 0.05, 0.5, 0.04, x * (W / 2 + 0.025), 2.05, mid, C.iron);
  }
  for (const z of [zf, zt]) for (const x of [-0.75, 0.75]) k.box('body', 0.08, eaves - FLOOR, 0.06, x, (FLOOR + eaves) / 2, z, C.bauxiteDark);
  chalk(k, rng, zf + 0.75, FLOOR + 0.3, W / 2 + 0.03);
}

/** A curved roof from eaves to eaves. */
function roof(k: Kit, w: number, y: number, rise: number, l: number, zMid: number, colour: number): void {
  const n = k.far ? 4 : 10;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, y);
  for (let i = 1; i <= n; i++) {
    const u = -1 + (2 * i) / n;
    s.lineTo((u * w) / 2, y + rise * (1 - u * u));
  }
  s.lineTo(w / 2 - 0.05, y - 0.04);
  s.lineTo(-w / 2 + 0.05, y - 0.04);
  s.closePath();
  k.add('body', new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }).translate(0, 0, k.z(zMid) - l / 2), colour);
  if (!k.far) for (const z of [-l / 2 + 0.02, -l / 6, l / 6, l / 2 - 0.02]) {
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [-1 + (2 * i) / n, -1 + (2 * (i + 1)) / n];
      const [x0, x1, y0, y1] = [(u0 * w) / 2, (u1 * w) / 2, y + rise * (1 - u0 * u0), y + rise * (1 - u1 * u1)];
      k.add('body', new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), 0.015, 0.04).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2 + 0.008, k.z(zMid) + z), C.steelDark);
    }
  }
}

function container(k: Kit): void {
  const rng = new Rng(53);
  const L = k.L;
  underframe(k, GOODS_STOCK.container.half, { vacuum: true });
  const mid = L / 2;
  k.box('body', W - 0.1, 0.08, L - 1.0, 0, FLOOR - 0.04, mid, C.step);
  const [l, w, h] = [4.75, 2.15, 2.15];
  k.box('body', w, h, l, 0, FLOOR + h / 2, mid, C.container);
  roof(k, w + 0.04, FLOOR + h, 0.16, l + 0.04, mid, C.roof);
  if (k.far) return;
  for (const x of [-1, 1]) {
    for (let i = 0; i <= 8; i++) k.box('body', 0.03, h, 0.05, x * (w / 2 + 0.005), FLOOR + h / 2, mid - l / 2 + 0.03 + (i * (l - 0.06)) / 8, tint(C.container, rng, 0.14));
    for (const y of [0.05, h - 0.05]) k.box('body', 0.04, 0.1, l, x * (w / 2 + 0.006), FLOOR + y, mid, C.bauxiteDark);
    // A plain white band, where a railway once painted its name.
    k.box('body', 0.012, 0.05, l - 0.6, x * (w / 2 + 0.02), FLOOR + h * 0.62, mid, C.white);
    // Chains from the lifting corners to the flat's rings, and the screws in them.
    for (const s of [-1, 1]) {
      k.strut('body', mid + s * (l / 2 - 0.35), FLOOR + 0.62, mid + s * (l / 2 + 0.2), FLOOR + 0.02, 0.03, 0.035, x * (w / 2 + 0.05), C.iron);
      k.box('body', 0.06, 0.16, 0.06, x * (w / 2 + 0.05), FLOOR + 0.32, mid + s * (l / 2 - 0.07), C.rust);
      k.cyl('body', 0.05, 0.05, 0.1, 'y', x * (w / 2 - 0.1), FLOOR + h + 0.09, mid + s * (l / 2 - 0.12), 6, C.iron);
    }
  }
  for (const s of [-1, 1]) {
    for (const x of [-0.53, 0.53]) k.box('body', 1.0, h - 0.16, 0.03, x, FLOOR + h / 2, mid + s * (l / 2 + 0.008), tint(C.container, rng, 0.08));
    for (const x of [-0.12, 0.12]) k.cyl('body', 0.02, 0.02, h - 0.1, 'y', x, FLOOR + h / 2, mid + s * (l / 2 + 0.05), 6, C.iron);
  }
  for (const z of [mid - 1.6, mid + 1.6]) k.pair('body', 0.08, 0.09, 0.3, w / 2 + 0.05, FLOOR + 0.04, z, C.iron);
}

function tank(k: Kit): void {
  const rng = new Rng(61);
  const L = k.L;
  underframe(k, GOODS_STOCK.tank.half, { vacuum: true });
  const mid = L / 2;
  const [r, y, l] = [0.93, 2.2, L - 1.15];
  for (const s of [-1, 1]) {
    k.box('body', 1.7, 0.4, 0.22, 0, FLOOR + 0.05, mid + s * 1.75, C.frame);
    k.sphere('body', r, 1, 1, 0.22, 0, y, mid + (s * l) / 2, 16, C.tank);
  }
  k.cyl('body', r, r, l, 'z', 0, y, mid, 22, C.tank);
  k.cyl('body', 0.3, 0.3, 0.34, 'y', 0, y + r + 0.08, mid, 14, C.tank);
  k.cyl('body', 0.36, 0.36, 0.05, 'y', 0, y + r + 0.27, mid, 14, C.iron);
  // The gangway along the top, which a gull will like.
  k.pair('body', 0.3, 0.04, 2.6, 0.45, y + r - 0.02, mid, C.step);
  if (k.far) return;
  for (const z of [mid - l / 2 + 0.1, mid - 0.95, mid + 0.95, mid + l / 2 - 0.1]) k.cyl('body', r + 0.012, r + 0.012, 0.07, 'z', 0, y, z, 22, C.iron);
  for (const x of [-1, 1]) {
    // A ladder each side, a hazard band in plain red, and long stains of what it carries.
    for (const d of [-0.18, 0.18]) k.strut('body', mid + d, FLOOR - 0.1, mid + d, y + r, 0.03, 0.03, x * (r + 0.08), C.white);
    for (let i = 0; i < 7; i++) k.box('body', 0.025, 0.025, 0.36, x * (r + 0.08), FLOOR + 0.12 + i * 0.27, mid, C.white);
    for (const s of [-1, 1]) k.strut('body', mid + s * (l / 2 + 0.05), FLOOR + 0.02, mid + s * 0.6, y + 0.1, 0.02, 0.04, x * 0.98, C.iron);
    for (let i = 0; i < 6; i++) k.box('body', 0.006, rng.range(0.2, 0.7), rng.range(0.03, 0.09), x * (r + 0.001), y + 0.05, mid + rng.range(-0.9, 0.9), 0x141516);
  }
  chalk(k, rng, mid + 1.6, FLOOR - 0.12, 1.05);
}

function bolster(k: Kit): void {
  const rng = new Rng(71);
  const L = k.L;
  underframe(k, GOODS_STOCK.bolster.half);
  const mid = L / 2;
  k.box('body', W - 0.1, 0.1, L - 0.95, 0, FLOOR - 0.02, mid, C.step);
  for (const s of [-1, 1]) {
    k.box('body', W - 0.1, 0.24, 0.26, 0, FLOOR + 0.13, mid + s * 2.1, C.bauxite);
    for (const x of [-1.04, 1.04]) k.cyl('body', 0.045, 0.045, 1.3, 'y', x, FLOOR + 0.75, mid + s * 2.1, 6, C.iron);
  }
  // Pit props and baulks for the batteries, chained down.
  const R = 0.19;
  const rows = [5, 4, 3];
  rows.forEach((n, j) => {
    for (let i = 0; i < n; i++) {
      const l = 6.9 - rng.range(0, 0.6);
      const x = (i - (n - 1) / 2) * (2 * R + 0.012);
      const y = FLOOR + 0.25 + R + j * R * 1.74;
      const z = mid + rng.range(-0.15, 0.15);
      k.cyl('body', R - rng.range(0, 0.025), R, l, 'z', x, y, z, 10, tint(C.timber, rng, 0.14));
      if (!k.far) for (const s of [-1, 1]) k.cyl('body', R * 0.86, R * 0.86, 0.012, 'z', x, y, z + (s * l) / 2, 10, tint(C.timberEnd, rng));
    }
  });
  if (k.far) return;
  for (const s of [-1, 1]) {
    k.box('body', 1.45, 0.03, 0.05, 0, FLOOR + 0.3 + 2 * R * 2.76, mid + s * 1.2, C.iron);
    for (const x of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.03, 1.2, 0.05).rotateZ(x * 0.27).translate(x * 0.9, FLOOR + 0.72, k.z(mid + s * 1.2));
      k.add('body', g, C.iron);
    }
  }
}

function brake(k: Kit): void {
  const rng = new Rng(83);
  const L = k.L;
  underframe(k, GOODS_STOCK.brake.half, { lever: false });
  const mid = L / 2;
  const [zf, zt] = [0.48, L - 0.48];
  const [bf, bt] = [zf + 1.35, zt - 1.35];
  const eaves = 2.95;
  k.box('body', W, 0.08, zt - zf, 0, FLOOR - 0.04, mid, C.step);
  k.box('body', W - 0.08, eaves - FLOOR, bt - bf, 0, (FLOOR + eaves) / 2, mid, k.far ? C.bauxite : C.bauxiteDark);
  roof(k, W + 0.16, eaves, 0.36, zt - zf + 0.1, mid, C.roof);
  // Duckets, so that the guard can see along his train.
  for (const x of [-1, 1]) {
    k.box('body', 0.24, 0.85, 0.8, x * (W / 2 + 0.06), 2.1, mid, C.bauxite);
    if (!k.far) for (const s of [-1, 1]) k.box('body', 0.12, 0.3, 0.02, x * (W / 2 + 0.08), 2.28, mid + s * 0.41);
  }
  // The verandas: dwarf walls, a gap to step on by, corner posts.
  for (const [z, s] of [[zf + 0.04, 1], [zt - 0.04, -1]] as const) {
    k.box('body', W - 0.1, 0.95, 0.06, 0, FLOOR + 0.48, z, C.bauxite);
    for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) k.box('body', 0.09, eaves - FLOOR, 0.09, x, (FLOOR + eaves) / 2, z, C.bauxiteDark);
    if (!k.far) {
      for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) {
        k.box('body', 0.05, 0.9, 0.5, x, FLOOR + 0.45, z + s * 0.3, tint(C.bauxite, rng));
        for (const d of [0.62, 1.2]) k.cyl('body', 0.018, 0.018, 1.25, 'y', x * 1.02, FLOOR + 0.75, z + s * d, 6, C.white);
      }
      // The door into the cabin and its window, the hand wheel on its column.
      k.box('body', 0.65, 1.62, 0.03, -0.4, FLOOR + 0.84, s > 0 ? bf - 0.01 : bt + 0.01, tint(C.bauxite, rng));
      for (const x of [-0.4, 0.62]) k.box('body', 0.4, 0.45, 0.02, x, 2.35, s > 0 ? bf - 0.03 : bt + 0.03);
      k.cyl('body', 0.03, 0.03, 0.95, 'y', 0.45, FLOOR + 0.48, z + s * 0.6, 6, C.iron);
      k.add('body', new THREE.TorusGeometry(0.2, 0.02, 6, 16).rotateX(Math.PI / 2).translate(0.45, FLOOR + 0.95, k.z(z + s * 0.6)), C.iron);
    }
    // Side lamps, and one on the end: red to the rear by day or night.
    for (const x of [-1, 1]) k.box('body', 0.15, 0.24, 0.17, x * (W / 2 + 0.06), 2.45, z + s * 0.12, C.lamp);
  }
  k.box('body', 0.17, 0.26, 0.17, 0, SOLE + 0.42, zf - 0.08, C.lamp);
  k.cyl('body', 0.07, 0.07, 0.02, 'z', 0, SOLE + 0.42, zf - 0.175, 10, C.red);
  // The stove's pipe and its cowl; the footboards.
  k.cyl('body', 0.055, 0.055, 0.6, 'y', 0.5, eaves + 0.52, mid + 0.9, 8, C.frame);
  k.cyl('body', 0.1, 0.06, 0.07, 'y', 0.5, eaves + 0.85, mid + 0.9, 8, C.frame);
  k.pair('body', 0.24, 0.05, zt - zf, W / 2 + 0.02, 0.62, mid, C.step);
  if (k.far) return;
  for (const x of [-1, 1]) {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const w = (bt - bf) / n;
      const z = bf + w * (i + 0.5);
      k.box('body', 0.03, eaves - FLOOR, w - 0.012, x * (W / 2 - 0.03), (FLOOR + eaves) / 2, z, tint(C.bauxite, rng, 0.12));
    }
    for (const z of [bf, bt]) k.box('body', 0.06, eaves - FLOOR, 0.08, x * (W / 2 - 0.02), (FLOOR + eaves) / 2, z, C.bauxiteDark);
    for (const z of [zf + 0.3, mid - 1, mid + 1, zt - 0.3]) k.box('body', 0.04, 0.42, 0.05, x * (W / 2 - 0.08), 0.82, z, C.iron);
    k.cyl('body', 0.02, 0.02, zt - zf - 0.5, 'z', x * (W / 2 + 0.045), 1.72, mid, 6, C.white);
  }
  chalk(k, rng, bf + 0.55, FLOOR + 0.3, W / 2 - 0.01);
}

/** The shunter: a cab at the north end (+z), a long low bonnet, six coupled wheels with their rods, a chimney. */
function shunter(k: Kit): void {
  const L = k.L;
  const mid = L / 2;
  const B = 0.42;
  const G = C.shunterGreen;
  // Frames, running plates, buffer beams in black and yellow.
  k.box('body', 1.9, 0.5, L - 2 * B, 0, 0.98, mid, C.frame);
  k.box('body', 2.46, 0.07, L - 2 * B, 0, 1.28, mid, C.frame);
  for (const [z, s] of [[B, -1], [L - B, 1]] as const) {
    k.box('body', 2.44, 0.52, 0.08, 0, 1.05, z, C.yellow);
    if (!k.far) for (let i = -3; i <= 3; i++) {
      const g = new THREE.BoxGeometry(0.17, 0.62, 0.02).rotateZ(i < 0 ? 0.6 : -0.6);
      if (i !== 0) k.add('body', g.scale(1, 0.72, 1).translate(i * 0.33, 1.05, k.z(z + s * 0.045)), C.frame);
    }
  }
  ends(k, B);
  // The bonnet: radiator at its nose, doors along it, a crowned top.
  const [nf, nt] = [0.62, 5.25];
  k.box('body', 1.36, 1.16, nt - nf, 0, 1.9, (nf + nt) / 2, G);
  roof(k, 1.38, 2.46, 0.13, nt - nf, (nf + nt) / 2, G);
  k.cyl('body', 0.13, 0.16, 0.62, 'y', 0, 2.86, nf + 1.35, 12, C.frame);
  // The cab.
  const [cf, ct] = [5.2, 7.3];
  k.box('body', 2.36, 1.0, ct - cf, 0, 1.8, (cf + ct) / 2, G);
  for (const x of [-1.13, 1.13]) for (const z of [cf + 0.06, ct - 0.06]) k.box('body', 0.1, 0.95, 0.12, x, 2.75, z, G);
  roof(k, 2.5, 3.22, 0.22, ct - cf + 0.24, (cf + ct) / 2, C.roof);
  if (k.far) {
    k.box('body', 2.24, 0.9, ct - cf - 0.1, 0, 2.75, (cf + ct) / 2);
    k.box('body', 1.1, 0.9, 0.03, 0, 1.9, nf - 0.01, C.frame);
  } else {
    // Seen into: a desk, a seat, the driver's window rails; the glass in its frames.
    k.box('body', 2.2, 0.06, ct - cf - 0.1, 0, 1.55, (cf + ct) / 2, C.step);
    k.box('body', 1.3, 0.5, 0.4, 0, 2.35, cf + 0.32, 0x3b4a44);
    k.cyl('body', 0.17, 0.17, 0.07, 'y', -0.7, 2.18, cf + 1.25, 10, 0x4a2f25);
    k.cyl('body', 0.03, 0.03, 0.6, 'y', -0.7, 1.86, cf + 1.25, 6, C.iron);
    for (const x of [-1, 1]) {
      k.box('body', 0.05, 0.08, ct - cf, x * 1.15, 3.18, (cf + ct) / 2, G);
      k.box('body', 0.05, 0.86, 0.09, x * 1.15, 2.74, cf + 1.05, G);
      k.box('body', 0.02, 0.05, ct - cf - 0.1, x * 1.185, 2.24, (cf + ct) / 2, C.shunterLining);
      k.box('body', 0.02, 0.05, nt - nf - 0.1, x * 0.69, 1.72, (nf + nt) / 2, C.shunterLining);
      // Bonnet doors, their louvres and handles.
      for (let i = 0; i < 6; i++) {
        const z = nf + 0.5 + i * 0.74;
        k.box('body', 0.02, 1.0, 0.02, x * 0.69, 1.93, z + 0.36, C.frame);
        k.box('body', 0.03, 0.03, 0.12, x * 0.7, 2.05, z + 0.24, C.lamp);
        if (i % 2 === 0) for (let j = 0; j < 5; j++) k.box('body', 0.03, 0.025, 0.42, x * 0.69, 2.22 + j * 0.05, z, C.frame);
      }
      // Handrails, cab steps, tool lockers on the running plate.
      k.cyl('body', 0.018, 0.018, nt - nf - 0.4, 'z', x * 0.76, 2.5, (nf + nt) / 2, 6, C.white);
      for (const z of [cf - 0.03, ct + 0.03]) k.cyl('body', 0.018, 0.018, 1.3, 'y', x * 1.21, 2.1, z, 6, C.white);
      for (const y of [0.45, 0.85]) k.box('body', 0.22, 0.04, 0.5, x * 1.12, y, ct - 0.27, C.step);
      for (const z of [ct - 0.5, ct - 0.04]) k.box('body', 0.03, 0.75, 0.04, x * 1.02, 0.84, z, C.frame);
      k.box('body', 0.4, 0.42, 0.9, x * 0.96, 1.53, 1.6, G);
    }
    for (const z of [cf + 0.02, ct - 0.02]) {
      k.box('body', 0.08, 0.86, 0.05, 0, 2.74, z, G);
      k.box('body', 2.3, 0.08, 0.05, 0, 3.18, z, G);
    }
    // The radiator's grille and its shell.
    k.box('body', 1.14, 0.94, 0.03, 0, 1.9, nf - 0.012, 0x15171a);
    for (let i = 0; i < 11; i++) k.box('body', 0.03, 0.92, 0.03, -0.5 + i * 0.1, 1.9, nf - 0.03, C.steelDark);
    for (const y of [1.42, 2.38]) k.box('body', 1.24, 0.06, 0.05, 0, y, nf - 0.03, C.shunterLining);
    k.cyl('body', 0.17, 0.17, 0.04, 'y', 0, 3.18, nf + 1.35, 12, C.iron);
    // Lamps at each end.
    for (const [z, s] of [[nf - 0.05, -1], [ct + 0.05, 1]] as const) for (const x of [-0.85, 0.85]) {
      k.cyl('body', 0.1, 0.1, 0.12, 'z', x, 1.52, z + s * 0.02, 12, C.iron);
      k.cyl('body', 0.08, 0.08, 0.02, 'z', x, 1.52, z + s * 0.085, 12, C.white);
    }
  }
  // Six wheels, a jackshaft behind them, and the rods.
  const h = GOODS_STOCK.shunter.half;
  const R = 0.54;
  for (const d of [-h, 0, h]) for (const x of [-0.75, 0.75]) {
    k.cyl('body', R, R, 0.13, 'x', x, R, mid - 0.35 + d, 18, k.far ? C.frame : C.tyre);
    if (!k.far) {
      k.cyl('body', R - 0.07, R - 0.07, 0.03, 'x', x + Math.sign(x) * 0.06, R, mid - 0.35 + d, 18, C.red);
      k.box('body', 0.05, 0.3, 0.2, x + Math.sign(x) * 0.09, R - 0.04, mid - 0.35 + d, C.frame);
      k.cyl('body', 0.07, 0.07, 0.12, 'x', x + Math.sign(x) * 0.14, R - 0.13, mid - 0.35 + d, 8, C.tyre);
    }
  }
  k.pair('body', 0.05, 0.1, 2 * h + 1.15, 0.92, R - 0.13, mid + 0.1, k.far ? C.iron : C.red);
}

const BUILD: Record<GoodsKind, (k: Kit) => void> = { shunter, mineral, open, sheeted, 'goods-van': goodsVan, container, tank, bolster, brake };
const farCache = new Map<GoodsKind, THREE.BufferGeometry>();
const nearCache = new Map<GoodsKind, THREE.BufferGeometry>();

/** A kind's plain model: drawn from beyond a little way off, and measured for what is solid. */
export function goodsGeometry(kind: GoodsKind): THREE.BufferGeometry {
  let g = farCache.get(kind);
  if (!g) {
    const k = new Kit(GOODS_STOCK[kind].len, W, true);
    BUILD[kind](k);
    farCache.set(kind, (g = mergeParts(k.parts, true)));
  }
  return g;
}

/** A kind's model as seen from beside it. Drawing only. */
export function goodsNearGeometry(kind: GoodsKind): THREE.BufferGeometry {
  let g = nearCache.get(kind);
  if (!g) {
    const k = new Kit(GOODS_STOCK[kind].len, W);
    BUILD[kind](k);
    nearCache.set(kind, (g = mergeParts(k.parts, true)));
  }
  return g;
}


/** A kind's plain parts, each with its colour: for a wagon standing in the fixed scenery (src/render/layout67/index.ts). */
export function goodsParts(kind: GoodsKind): { geo: THREE.BufferGeometry; colour: number }[] {
  const k = new Kit(GOODS_STOCK[kind].len, W, true);
  BUILD[kind](k);
  return k.parts.map((p) => ({ geo: p.geo, colour: p.colour ?? (p.role === 'body' ? ROLE_COLOUR.glass : ROLE_COLOUR[p.role]) }));
}
