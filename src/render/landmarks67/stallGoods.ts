/**
 * Gull Britannia (agent things; the tenth review, B-17: "the market stalls' goods are plain boxes"): a market day's
 * trestle stalls and what is on them, for ./market.ts. A cloth in folds over a board on trestles; the goods, each as
 * itself; the scales, the cash tin and the prices in shillings and pence; a striped awning that sags between its
 * rails, with a scalloped valance.
 *
 * Drawing only. What is solid of a stall is the plan's three boxes and four poles (src/gull/game/market.ts
 * marketSolids), which do not move: the table's top is at STALL.top and the canvas never more than `SAG` under
 * STALL.awnH, because a gull stands on both. The frame here: x along the table, y up from the yard, z to the front.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STALL, awningPoles, type Stall } from '../../gull/game/market';
import { lettering, mix, speck, sweep, tinted, tintedFaces, type P3 } from '../period/smallShapes';

/** The most the canvas hangs below where a gull stands on it (m). */
export const SAG = 0.045;
const T: number = STALL.top;
const HL = STALL.len / 2;
const HD = STALL.depth / 2;

/** What a stall is made of as it is built: geometries with a `color` at every corner. */
class Heap {
  readonly geos: THREE.BufferGeometry[] = [];
  /** The one the next things are varied by. */
  k = 0;
  add(g: THREE.BufferGeometry, hex: number | ((x: number, y: number, z: number) => number)): this {
    const c = g.getAttribute('color') ? g : tinted(g, typeof hex === 'number' ? () => hex : hex);
    const n = c.index ? c.toNonIndexed() : c;
    for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(a)) n.deleteAttribute(a);
    this.geos.push(n);
    return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, hex: number, turn = 0): this {
    return this.add(new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z), hex);
  }
  cyl(r1: number, r0: number, h: number, seg: number, x: number, y: number, z: number, hex: number, open = false): this {
    return this.add(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open).translate(x, y, z), hex);
  }
  /** A small round thing (8 triangles; `fine` a rounder one), its shade its own. */
  lump(r: number, x: number, y: number, z: number, a: number, b: number, s: P3 = [1, 1, 1], fine = false): this {
    const q = this.k++;
    const g: THREE.BufferGeometry = fine ? new THREE.SphereGeometry(r, 7, 5) : new THREE.OctahedronGeometry(r);
    // Eight faces lit as a ball is: its normals are the way out from its middle.
    if (!fine) {
      const p = g.getAttribute('position');
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) g.getAttribute('normal').setXYZ(i, ...v.fromBufferAttribute(p, i).normalize().toArray());
    }
    g.scale(...s).rotateY(q * 1.7).translate(x, y, z);
    return this.add(g, mix(a, b, speck(q, 3)));
  }
  /** An open slatted crate with its heap: `fill` puts what is in it at (x, y, z). */
  crate(x: number, z: number, w: number, d: number, h: number, fill: (x: number, y: number, z: number, i: number) => void, nx: number, nz: number, y0 = T, wood = 0xb08a56): this {
    for (const s of [-1, 1]) for (const j of [0, 1]) {
      const y = y0 + h * (j ? 0.76 : 0.26);
      this.box(w, h * 0.4, 0.012, x, y, z + s * (d / 2 - 0.006), mix(wood, 0x5a4022, speck(this.k++) * 0.35));
      this.box(0.012, h * 0.4, d - 0.02, x + s * (w / 2 - 0.006), y, z, mix(wood, 0x5a4022, speck(this.k++) * 0.35));
    }
    this.box(w - 0.02, 0.012, d - 0.02, x, y0 + h * 0.74 - 0.006, z, 0x4a3820);
    for (let i = 0; i < nx * nz; i++) {
      const [a, b] = [(i % nx) - (nx - 1) / 2, Math.floor(i / nx) - (nz - 1) / 2];
      const mid = 1 - (Math.abs(a) / nx + Math.abs(b) / nz);
      fill(x + ((a + (speck(i, 1) - 0.5) * 0.4) * (w - 0.05)) / nx, y0 + h * 0.74 + 0.012 + 0.04 * mid, z + ((b + (speck(i, 2) - 0.5) * 0.4) * (d - 0.05)) / nz, i);
    }
    return this;
  }
  /** A price on a card stuck in the goods. */
  price(text: string, x: number, y: number, z: number, turn = 0): this {
    const tip = (g: THREE.BufferGeometry) => g.rotateX(-0.22).rotateY(turn).translate(x, y, z);
    this.add(tip(new THREE.BoxGeometry(0.15, 0.1, 0.004)), 0xf3eedc);
    this.add(tip(lettering(text, 0.066, 0.2, 0.13).translate(0, 0, 0.004)), 0x1c1c22);
    this.add(tip(new THREE.BoxGeometry(0.008, 0.1, 0.003).translate(0, -0.09, 0)), 0x8a6a3a);
    return this;
  }
}

/** The counter scale: an iron foot, the beam, a brass pan for the goods and a plate for the weights, with three on it. */
function scales(h: Heap, x: number, z: number): void {
  const iron = 0x26302c;
  h.box(0.34, 0.03, 0.15, x, T + 0.015, z, iron).cyl(0.018, 0.03, 0.13, 6, x, T + 0.09, z, iron);
  h.box(0.32, 0.016, 0.02, x, T + 0.15, z, 0xb7923e);
  for (const s of [-1, 1]) h.cyl(0.008, 0.008, 0.05, 4, x + s * 0.145, T + 0.17, z, 0xb7923e);
  h.add(new THREE.SphereGeometry(0.115, 10, 3, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38).scale(1.1, 1, 0.9).translate(x - 0.145, T + 0.31, z), 0xc8a24a);
  h.add(new THREE.SphereGeometry(0.114, 10, 3, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38).scale(-1.1, 1, 0.9).translate(x - 0.145, T + 0.312, z), 0xe2c678);
  h.cyl(0.07, 0.07, 0.008, 9, x + 0.145, T + 0.198, z, 0xc8a24a);
  for (const [dx, dz, r, t] of [[-0.02, 0.015, 0.026, 0.045], [0.032, 0.0, 0.019, 0.032], [0.0, -0.036, 0.014, 0.024]] as const) h.cyl(r * 0.9, r, t, 7, x + 0.145 + dx, T + 0.202 + t / 2, z + dz, 0x9a7a34);
}

/** The cash tin, open: black japan outside, red tray, coppers and silver in it, a note under a weight. */
function cashTin(h: Heap, x: number, z: number): void {
  h.box(0.2, 0.05, 0.14, x, T + 0.025, z, 0x1d1f22).box(0.185, 0.004, 0.125, x, T + 0.052, z, 0x8a2a22);
  h.add(new THREE.BoxGeometry(0.2, 0.14, 0.012).rotateX(0.3).translate(x, T + 0.115, z + 0.09), 0x1d1f22);
  for (let i = 0; i < 9; i++) h.cyl(0.013, 0.013, 0.006 + 0.004 * (i % 3), 5, x - 0.07 + (i % 5) * 0.034, T + 0.058, z - 0.035 + Math.floor(i / 5) * 0.045, i % 5 < 3 ? 0x9a5a30 : 0xc6c6be);
  h.box(0.1, 0.002, 0.06, x + 0.18, T + 0.002, z + 0.01, 0x8fa083, 0.3);
}

/** The board under its cloth, the cloth's fall to the front in folds, and the trestles seen under it from behind. */
function table(h: Heap, cloth: number): void {
  h.box(STALL.len, 0.06, STALL.depth, 0, T - 0.03, 0, cloth);
  // The fall: to a hand off the ground at the front, a third of the way at the ends and the back.
  const fall = (path: (u: number) => [number, number], n: number, drop: number, nx: number, nz: number) => {
    const pos: number[] = [];
    const v = (i: number, foot: boolean): P3 => {
      const [x, z] = path(i / n);
      const out = foot ? 0.004 + (i % 2 ? 0.034 : 0.004) : 0.002;
      return [x + nx * out, foot ? T - drop + (i % 4 === 1 ? 0.012 : 0) : T - 0.004, z + nz * out];
    };
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [v(i, false), v(i, true), v(i + 1, true), v(i + 1, false)];
      pos.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    h.add(g, (x, y, z) => mix(cloth, 0x4a4a44, y < T - 0.1 ? 0.12 + speck(Math.round((x + z) * 40)) * 0.14 : 0));
  };
  fall((u) => [-HL + u * STALL.len, HD], 24, T - 0.07, 0, 1);
  for (const s of [-1, 1]) fall((u) => [s * HL, HD - s * 0 - u * STALL.depth], 8, 0.34, s, 0);
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) h.add(sweep([[s * 0.86, T - 0.09, f * 0.06], [s * 0.86, 0, f * 0.3]], () => 0.024, 4), 0x6a5136);
    h.box(0.05, 0.06, 0.62, s * 0.86, T - 0.09, 0, 0x6a5136).box(0.03, 0.03, 0.36, s * 0.86, 0.36, 0, 0x6a5136);
  }
}

const POTATO: [number, number] = [0xcdb482, 0xa88a58];
const potatoes = (h: Heap) => (x: number, y: number, z: number) => void h.lump(0.035, x, y, z, ...POTATO, [1.25, 0.8, 0.9]);

/** A cabbage: a heart, and the outer leaves standing off it. */
function cabbage(h: Heap, x: number, z: number, y = T): void {
  const q = h.k++;
  h.lump(0.075, x, y + 0.075, z, 0x9cb868, 0x7fa24e, [1, 0.95, 1], true);
  const n = 6;
  const pos: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + speck(q, i) * 0.4) / n) * Math.PI * 2;
    const at = (b: number, r: number, up: number) => [x + Math.cos(a + b) * r, y + up, z + Math.sin(a + b) * r];
    const [l, r2, tip, root] = [at(-0.5, 0.085, 0.07), at(0.5, 0.085, 0.07), at(0, 0.125, 0.085), at(0, 0.03, 0.004)];
    pos.push(...root, ...l, ...tip, ...root, ...tip, ...r2, ...root, ...tip, ...l, ...root, ...r2, ...tip);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  h.add(g, (_x, yy) => mix(0x3f6b34, 0x86a860, Math.min(1, (yy - y) / 0.09)));
}

/** A bunch of carrots tied at the neck, their tops to the back. */
function carrots(h: Heap, x: number, z: number): void {
  for (let i = 0; i < 5; i++) {
    const s = (i - 2) * 0.02;
    h.add(new THREE.ConeGeometry(0.016, 0.17, 5, 1).rotateX(Math.PI / 2).rotateY((i - 2) * 0.07).translate(x + s * 1.6, T + 0.02 + (i % 2) * 0.02, z + 0.06), mix(0xe07a28, 0xc85f1c, speck(h.k++)));
  }
  for (let i = 0; i < 4; i++) h.add(new THREE.ConeGeometry(0.02, 0.17, 4, 1).rotateX(-1.35).rotateY((i - 1.5) * 0.22).translate(x + (i - 1.5) * 0.03, T + 0.035, z - 0.1), i % 2 ? 0x4e8a36 : 0x3c7230);
}

/** A punnet of strawberries: a chip basket, heaped, a leaf or two left on. */
function punnet(h: Heap, x: number, z: number): void {
  const w = 0.125;
  h.add(new THREE.CylinderGeometry(w * 0.72, w * 0.6, 0.06, 4, 1, true).rotateY(Math.PI / 4).translate(x, T + 0.03, z), 0xd8bd88);
  h.add(new THREE.BoxGeometry(w * 0.98, 0.008, w * 0.98).translate(x, T + 0.045, z), 0x7a1d18);
  for (let i = 0; i < 9; i++) h.lump(0.021, x + ((i % 3) - 1) * 0.034 + speck(i, h.k) * 0.008, T + 0.062 + (i === 4 ? 0.022 : 0), z + (Math.floor(i / 3) - 1) * 0.034, 0xcf2a24, 0xa81c1e, [1, 1.15, 1]);
  for (let i = 0; i < 2; i++) h.add(new THREE.ConeGeometry(0.014, 0.006, 5).translate(x - 0.03 + i * 0.05, T + 0.09, z + 0.02 - i * 0.04), 0x4a7c34);
}

/** A galvanised bucket of cut flowers: stems, leaves, and fifteen heads or so of two colours. */
function flowers(h: Heap, x: number, z: number, hues: readonly [number, number], y = T, tall = 1): void {
  h.cyl(0.105, 0.08, 0.2, 9, x, y + 0.1, z, 0x9aa09e, true).add(new THREE.TorusGeometry(0.105, 0.006, 3, 9).rotateX(Math.PI / 2).translate(x, y + 0.2, z), 0xb6bab6);
  h.add(new THREE.ConeGeometry(0.15, 0.2 * tall, 8, 1, true).rotateX(Math.PI).translate(x, y + 0.2 + 0.08 * tall, z), (_x, yy) => (yy > y + 0.25 ? 0x5e8c46 : 0x2f5a2c));
  h.add(new THREE.CircleGeometry(0.102, 9).rotateX(-Math.PI / 2).translate(x, y + 0.186, z), 0x24401f);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4;
    const r = 0.036 * Math.sqrt(i);
    const top = y + 0.2 + 0.24 * tall - r * r * 4 + speck(i, h.k) * 0.03;
    h.lump(0.029, x + Math.cos(a) * r, top, z + Math.sin(a) * r, i % 3 ? hues[0] : hues[1], i % 3 ? mix(hues[0], 0xffffff, 0.25) : hues[1], [1.15, 0.75, 1.15]);
  }
  for (let i = 0; i < 6; i++) h.add(new THREE.ConeGeometry(0.018, 0.11, 3, 1).rotateX(0.9).rotateY(i * 1.05 + 0.3).translate(x + Math.sin(i * 1.05 + 0.3) * 0.125, y + 0.27 * tall + 0.03, z + Math.cos(i * 1.05 + 0.3) * 0.125), 0x47803a);
}

/** A dressed crab on the slab, its claws before it. */
function crab(h: Heap, x: number, y: number, z: number, turn: number): void {
  const at = (g: THREE.BufferGeometry) => g.rotateY(turn).translate(x, y, z);
  h.add(at(new THREE.SphereGeometry(0.075, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(1.3, 0.5, 0.9).translate(0, 0.01, 0)), (_a, yy) => mix(0xa8502a, 0xd08a58, Math.max(0, 1 - (yy - y) / 0.03)));
  for (const s of [-1, 1]) {
    h.add(at(sweep([[s * 0.08, 0.015, 0.03], [s * 0.12, 0.02, 0.075], [s * 0.075, 0.018, 0.115]], (u) => 0.014 + 0.012 * Math.sin(u * 3), 5)), 0xb05a30);
    h.add(at(new THREE.ConeGeometry(0.014, 0.05, 4).rotateZ(s * 1.2).translate(s * 0.04, 0.018, 0.125)), 0x2a1a16);
    for (let i = 0; i < 3; i++) h.add(at(sweep([[s * 0.085, 0.014, -0.005 - i * 0.02], [s * 0.135, 0.03, -0.015 - i * 0.032], [s * 0.15, 0.004, -0.03 - i * 0.04]], (u) => 0.0075 - u * 0.004, 3, { caps: false })), 0x9a4a28);
  }
}

/** A round withy basket, or a tall one, in two shades of rod. */
function withy(h: Heap, x: number, y: number, z: number, r: number, t: number, hoop: boolean): void {
  const g = new THREE.CylinderGeometry(r, r * 0.8, t, 12, 4, true);
  let i = 0;
  const shade = (hex: number) => () => mix(hex, 0x5e4222, (Math.floor(i / 2) + Math.floor(i++ / 24)) % 2 ? 0.45 : 0);
  h.add(tintedFaces(g.translate(x, y + t / 2, z), shade(0xb08a50)), 0);
  i = 0;
  h.add(tintedFaces(new THREE.CylinderGeometry(r * 0.94, r * 0.76, t, 12, 1, true).scale(-1, 1, 1).translate(x, y + t / 2, z), () => 0x7a5a30), 0);
  h.add(new THREE.CircleGeometry(r * 0.8, 12).rotateX(-Math.PI / 2).translate(x, y + 0.01, z), 0x6a4c28);
  h.add(new THREE.TorusGeometry(r, 0.011, 4, 12).rotateX(Math.PI / 2).translate(x, y + t, z), 0xc09a5c);
  if (hoop) h.add(new THREE.TorusGeometry(r * 0.97, 0.009, 4, 9, Math.PI).translate(x, y + t, z), 0xa88048);
}

const GOODS: Record<Stall['goods'], (h: Heap) => void> = {
  greens(h) {
    h.crate(-0.92, 0.04, 0.42, 0.56, 0.17, potatoes(h), 5, 6).price('4D', -0.92, T + 0.32, 0.22);
    for (let i = 0; i < 7; i++) cabbage(h, -0.52 + (i % 4) * 0.2 + (i > 3 ? 0.1 : 0), i > 3 ? -0.08 : 0.2, T + (i > 3 ? 0.04 : 0));
    h.box(0.7, 0.04, 0.24, -0.2, T + 0.02, -0.1, 0x9a7846).price('9D', -0.2, T + 0.3, -0.2);
    for (let i = 0; i < 3; i++) carrots(h, 0.46 + i * 0.17, 0.2);
    h.price('6D', 0.62, T + 0.13, 0.03);
    scales(h, 0.5, -0.24);
    cashTin(h, 0.95, -0.25);
    // Under the front of the board, a second crate of potatoes and a sack.
    h.crate(-0.55, -0.16, 0.5, 0.36, 0.3, potatoes(h), 4, 3, 0, 0x8f6b43);
    h.add(new THREE.SphereGeometry(0.2, 8, 6).scale(1, 1.25, 0.8).translate(0.35, 0.24, -0.1), (_x, y) => mix(0x8a7048, 0xb39a68, y / 0.5));
  },
  fruit(h) {
    for (let i = 0; i < 8; i++) punnet(h, -0.98 + (i % 4) * 0.17, i > 3 ? 0.08 : 0.28);
    h.price('2/6', -0.72, T + 0.135, -0.05);
    h.crate(-0.08, 0.1, 0.4, 0.5, 0.14, (x, y, z) => void h.lump(0.036, x, y, z, 0xd23a22, 0xe06a2a, [1, 0.86, 1]), 4, 5).price('1/9', -0.08, T + 0.28, 0.24);
    h.crate(0.38, 0.1, 0.4, 0.5, 0.14, (x, y, z) => void h.lump(0.037, x, y, z, 0x86ac3c, 0xb8bc4a), 4, 5).price('1/4', 0.38, T + 0.28, 0.24);
    // Cherries on a tray of leaves.
    h.box(0.34, 0.03, 0.4, 0.82, T + 0.015, 0.16, 0x9a7846).box(0.31, 0.01, 0.37, 0.82, T + 0.034, 0.16, 0x3f6e34);
    for (let i = 0; i < 26; i++) h.lump(0.017, 0.72 + (i % 6) * 0.04 + speck(i, 1) * 0.012, T + 0.052 + (i > 17 ? 0.02 : 0), 0.04 + (Math.floor(i / 6) % 5) * 0.055 + speck(i, 2) * 0.02, 0x7a1626, 0xa8202a);
    scales(h, 0.2, -0.28);
    cashTin(h, 0.95, -0.28);
    h.crate(-0.55, -0.12, 0.5, 0.36, 0.3, (x, y, z) => void h.lump(0.04, x, y, z, 0x86ac3c, 0xb8bc4a), 4, 3, 0, 0x8f6b43);
  },
  eggs(h) {
    // Two trays of eggs in rows, brown and white; a bowl of the cracked ones.
    for (const t of [0, 1]) {
      const [x0, z0] = [-0.88 + t * 0.44, 0.17];
      h.box(0.4, 0.03, 0.34, x0, T + 0.015, z0, 0x9a9488);
      for (let i = 0; i < 30; i++) h.add(new THREE.OctahedronGeometry(0.024).scale(1, 1.3, 1).rotateY(i).translate(x0 - 0.165 + (i % 6) * 0.066, T + 0.052, z0 - 0.13 + Math.floor(i / 6) * 0.066), t ? mix(0xf0e8d8, 0xe2d2b4, speck(i)) : mix(0xc98f5e, 0xdcae80, speck(i)));
    }
    h.price('4/6', -0.88, T + 0.17, -0.06).price('4/3', -0.44, T + 0.17, -0.06);
    // Bread: cottage loaves, tin loaves, a plaited one.
    const crust: [number, number] = [0xb8742e, 0xd6a05a];
    for (let i = 0; i < 3; i++) {
      h.lump(0.1, 0.06 + i * 0.23, T + 0.06, 0.24, ...crust, [1, 0.72, 1], true).lump(0.055, 0.06 + i * 0.23, T + 0.145, 0.24, ...crust, [1, 0.8, 1], true);
      h.add(new THREE.CylinderGeometry(0.06, 0.055, 0.25, 7, 1).scale(1, 1, 0.9).rotateX(Math.PI / 2).translate(0.06 + i * 0.16, T + 0.05, -0.02), (_x, y) => mix(0xe0b878, 0x9a5a22, Math.min(1, Math.max(0, (y - T) / 0.1))));
    }
    h.price('1/5', 0.3, T + 0.135, 0.12);
    // Butter on a marble slab under muslin, a jar of cream, a jar of honey.
    h.box(0.34, 0.025, 0.24, 0.92, T + 0.0125, 0.2, 0xe4e4de).box(0.13, 0.07, 0.09, 0.85, T + 0.06, 0.2, 0xf0d878).box(0.13, 0.07, 0.09, 1.0, T + 0.06, 0.22, 0xecd070, 0.2);
    for (const [x, hex] of [[0.72, 0xf6f0da], [0.86, 0xc8842a], [1.0, 0xc8842a]] as const) h.cyl(0.04, 0.04, 0.1, 8, x, T + 0.05, -0.02, hex).cyl(0.036, 0.036, 0.018, 8, x, T + 0.108, -0.02, 0xd8d8d0);
    scales(h, -0.6, -0.3);
    cashTin(h, 0.5, -0.3);
  },
  flowers(h) {
    const HUES: readonly (readonly [number, number])[] = [[0xc23b4c, 0xe8b0b8], [0xe3c94a, 0xf4ecc0], [0xefeae0, 0xe3c94a], [0x8b4fa0, 0xd0a8dc], [0xe07a3a, 0xf0c060], [0xd86a9a, 0xf4d8e4]];
    HUES.forEach((q, i) => flowers(h, -0.96 + i * 0.36, i % 2 ? -0.02 : 0.22, q, T, i % 2 ? 1.25 : 1));
    // More in pails under the ends, and bunches laid in paper on the board.
    flowers(h, 1.0, -0.16, HUES[1]!, 0, 0.9);
    flowers(h, -1.02, -0.16, HUES[3]!, 0, 0.9);
    h.add(new THREE.ConeGeometry(0.07, 0.3, 6, 1, true).rotateX(-Math.PI / 2).translate(-0.6, T + 0.06, 0.27), 0xe4dcc4);
    for (let i = 0; i < 6; i++) h.lump(0.026, -0.6 + Math.cos(i) * 0.04, T + 0.065 + Math.sin(i) * 0.035, 0.42, 0xd86a9a, 0xf4d8e4);
    h.price('1/6', -0.24, T + 0.12, 0.38).price('2/-', 0.48, T + 0.12, 0.38);
    cashTin(h, 0.1, -0.32);
  },
  baskets(h) {
    withy(h, -0.95, T, 0.12, 0.2, 0.2, true);
    withy(h, -0.5, T, 0.2, 0.17, 0.15, true);
    withy(h, -0.52, T, -0.2, 0.15, 0.34, false);
    withy(h, -0.95, T, -0.26, 0.14, 0.12, false);
    withy(h, -0.95, T + 0.1, -0.26, 0.14, 0.12, false);
    withy(h, -0.1, T, -0.1, 0.19, 0.24, true);
    h.price('7/6', -0.72, T + 0.13, 0.38).price('12/6', -0.1, T + 0.12, 0.3);
    // Off the morning's boats at the other end: crabs on a wet slate slab, parsley round it.
    h.box(0.86, 0.035, 0.5, 0.7, T + 0.0175, 0.14, 0x4e565a);
    for (let i = 0; i < 4; i++) crab(h, 0.42 + (i % 3) * 0.28 + (i > 2 ? 0.14 : 0), T + 0.035, i > 2 ? 0.0 : 0.2 + (i % 2) * 0.02, (speck(i, 5) - 0.5) * 0.7);
    for (let i = 0; i < 12; i++) h.lump(0.022, 0.3 + i * 0.073, T + 0.045, 0.37 - (i % 2) * 0.014, 0x3f7a34, 0x5e9a44, [1, 0.8, 1]);
    h.price('3/-', 0.98, T + 0.2, -0.06);
    scales(h, 0.5, -0.29);
    cashTin(h, 0.98, -0.29);
  },
  inspection(h) {
    // Forms in a tray, in three heights of confidence; the ledger, open; the stamp on its pad; and the exhibit: a
    // cucumber on a ruler, with the calipers.
    h.box(0.44, 0.014, 0.32, -0.8, T + 0.007, 0.02, 0x5b2a24);
    for (const s of [-1, 1]) h.box(0.44, 0.06, 0.012, -0.8, T + 0.03, 0.02 + s * 0.155, 0x5b2a24).box(0.012, 0.06, 0.32, -0.8 + s * 0.214, T + 0.03, 0.02, 0x5b2a24);
    for (let i = 0; i < 4; i++) h.box(0.3, 0.012, 0.21, -0.8 + (speck(i) - 0.5) * 0.05, T + 0.022 + i * 0.0125, 0.02, i % 2 ? 0xe4dcc0 : 0xefe9d8, (speck(i, 2) - 0.5) * 0.25);
    for (let i = 0; i < 6; i++) h.box(0.2 - (i % 3) * 0.03, 0.002, 0.007, -0.81, T + 0.068, -0.05 + i * 0.024, 0x4a4a52);
    for (const s of [-1, 1]) {
      h.add(new THREE.BoxGeometry(0.21, 0.022, 0.3).rotateZ(s * 0.06).translate(-0.12 + s * 0.106, T + 0.02, 0.06), 0xf0ebdc);
      for (let i = 0; i < 9; i++) h.add(new THREE.BoxGeometry(0.17 - (speck(i, s + 4) * 0.08), 0.002, 0.006).rotateZ(s * 0.06).translate(-0.12 + s * 0.1, T + 0.0325 + 0.0, -0.05 + i * 0.027), 0x3a4a6a);
    }
    h.box(0.44, 0.012, 0.32, -0.12, T + 0.005, 0.06, 0x23303a);
    h.box(0.13, 0.02, 0.09, 0.26, T + 0.01, 0.2, 0x1d1f22).box(0.11, 0.004, 0.07, 0.26, T + 0.022, 0.2, 0x7a2030);
    h.cyl(0.026, 0.03, 0.022, 8, 0.27, T + 0.035, 0.2, 0x2a2a2c).cyl(0.014, 0.018, 0.06, 7, 0.27, T + 0.075, 0.2, 0x7a4a24).lump(0.021, 0.27, T + 0.115, 0.2, 0x7a4a24, 0x7a4a24, [1, 0.9, 1], true);
    h.box(0.62, 0.006, 0.055, 0.75, T + 0.003, 0.22, 0xe6cf8c);
    for (let i = 0; i < 21; i++) h.box(0.004, 0.0015, i % 5 ? 0.014 : 0.03, 0.45 + i * 0.03, T + 0.0068, 0.24, 0x1c1c22);
    h.add(sweep([[0.5, T + 0.032, 0.17], [0.68, T + 0.034, 0.155], [0.86, T + 0.034, 0.155], [1.0, T + 0.032, 0.178]], (u) => 0.026 * Math.min(1, 0.45 + 5 * Math.min(u, 1 - u)), 8, { extra: 1 }), (x) => mix(0x2f6a2c, 0x4f8a3a, speck(Math.round(x * 90))));
    for (const s of [-1, 1]) h.add(sweep([[0.76, T + 0.012, 0.02], [0.76 + s * 0.05, T + 0.012, 0.06], [0.76 + s * 0.035, T + 0.012, 0.115]], () => 0.006, 4), 0xb0b4b4);
    h.cyl(0.011, 0.011, 0.02, 7, 0.76, T + 0.012, 0.02, 0xb7923e);
    // What has been inspected already: two cabbages, stamped, and one egg, in a tray of its own.
    cabbage(h, 0.6, -0.22);
    cabbage(h, 0.8, -0.25);
    h.box(0.1, 0.02, 0.1, 1.02, T + 0.01, -0.2, 0x5b2a24).add(new THREE.SphereGeometry(0.024, 7, 5).scale(1, 1.3, 1).translate(1.02, T + 0.05, -0.2), 0xe2d2b4);
  },
};

/** The canvas: stripes along the table's length, hung over a rail at the back, the middle and the front, and its valance. */
function awning(h: Heap, [c0, c1]: readonly [number, number]): void {
  const [w, d, z0] = [STALL.awnLen / 2, STALL.awnDepth, 0.3 - STALL.awnDepth / 2];
  const n = 10;
  const m = 6;
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const put = (p: P3, hex: number) => {
    pos.push(...p);
    c.setHex(hex, THREE.SRGBColorSpace);
    col.push(c.r, c.g, c.b);
  };
  const quad = (a: P3, b: P3, e: P3, f: P3, hex: number, back: number) => {
    for (const p of [a, b, e, a, e, f]) put(p, hex);
    for (const p of [a, e, b, a, f, e]) put(p, back);
  };
  // Level at the rails and the poles, let down between them: never a hand's breadth.
  const top = (x: number, v: number) => STALL.awnH - 0.004 - SAG * 0.92 * Math.abs(Math.sin(v * Math.PI * 2)) * (0.55 + 0.45 * Math.cos((x / w) * (Math.PI / 2)));
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-w + (i * 2 * w) / n, -w + ((i + 1) * 2 * w) / n];
    const hex = i % 2 ? c1 : c0;
    const under = mix(hex, 0x2a2620, 0.4);
    for (let j = 0; j < m; j++) {
      const [v0, v1] = [j / m, (j + 1) / m];
      quad([x0, top(x0, v0), z0 + v0 * d], [x0, top(x0, v1), z0 + v1 * d], [x1, top(x1, v1), z0 + v1 * d], [x1, top(x1, v0), z0 + v0 * d], hex, under);
    }
    // The valance: a scallop a stripe along the front, a plain hem at the back.
    const [zf, y] = [z0 + d, STALL.awnH - 0.004];
    const mid = (x0 + x1) / 2;
    const out = 0.012 * (i % 2 ? 1 : 0.2);
    quad([x0, y, zf], [x0, y - 0.2, zf + out], [mid, y - 0.29, zf + out + 0.008], [mid, y, zf], hex, under);
    quad([mid, y, zf], [mid, y - 0.29, zf + out + 0.008], [x1, y - 0.2, zf + 0.012 * (i % 2 ? 0.2 : 1)], [x1, y, zf], hex, under);
    quad([x1, y, z0], [x1, y - 0.1, z0 - 0.004], [x0, y - 0.1, z0 - 0.004], [x0, y, z0], hex, under);
  }
  for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
    const [a, b] = [z0 + (j * d) / 5, z0 + ((j + 1) * d) / 5];
    const y = STALL.awnH - 0.004;
    const pts: [P3, P3, P3, P3] = [[s * w, y, b], [s * w, y - 0.13 - (j % 2) * 0.03, b], [s * w, y - 0.13 - (1 - (j % 2)) * 0.03, a], [s * w, y, a]];
    quad(...(s > 0 ? pts : ([pts[3], pts[2], pts[1], pts[0]] as [P3, P3, P3, P3])), c0, mix(c0, 0x2a2620, 0.4));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  h.add(g, 0);
  // The rails it is laced to, on the poles, and the one down the middle.
  const f = awningPoles().map((p) => p[1]);
  for (const z of [Math.min(...f), z0 + d / 2, Math.max(...f)]) h.box(STALL.awnLen - 0.06, 0.035, 0.035, 0, STALL.awnH - 0.028, z, 0x5a452e);
  for (const s of [-1, 1]) h.box(0.035, 0.035, d - 0.2, s * (w - 0.1), STALL.awnH - 0.062, z0 + d / 2, 0x5a452e);
}

/** What a stall's goods come to from across the town: four heaps of their colours. */
const FAR: Record<Stall['goods'], readonly number[]> = {
  greens: [0xb39a68, 0x7f9f52, 0x6d9248, 0xc87832],
  fruit: [0xa83a2c, 0xc8442a, 0x92a844, 0x6a2a2c],
  eggs: [0xc09468, 0xe2d6c0, 0xb87c3c, 0xe8d490],
  flowers: [0xb06068, 0xc8b060, 0x8a6a94, 0xc07a80],
  baskets: [0x8a6a3c, 0x937244, 0x5a5250, 0xa05a38],
  inspection: [0xe0d8c4, 0xe6e0d0, 0x5a7a40],
};

/**
 * The same stall from further off than its goods can be told apart (./index.ts, `STALLS_FAR_M`): the cloth, heaps in
 * the goods' colours, the poles and the striped canvas.
 */
export function plainStall(s: Stall, foot: (a: number, f: number) => number = () => 0): THREE.BufferGeometry {
  const h = new Heap();
  h.box(STALL.len, 0.06, STALL.depth, 0, T - 0.03, 0, clothOf(s)).box(STALL.len, T - 0.13, 0.02, 0, (T + 0.01) / 2, HD - 0.01, mix(clothOf(s), 0x4a4a44, 0.12));
  const tall = s.goods === 'flowers' ? 0.42 : s.goods === 'inspection' ? 0.05 : 0.15;
  const cs = FAR[s.goods];
  cs.forEach((c, i) => void h.box((STALL.len / cs.length) * 0.78, tall, 0.5, -HL + ((i + 0.5) * STALL.len) / cs.length, T + tall / 2, 0.08, c));
  if (s.awning) {
    const [z0, n] = [0.3 - STALL.awnDepth / 2, 4];
    for (let i = 0; i < n; i++) {
      const x = -STALL.awnLen / 2 + ((i + 0.5) * STALL.awnLen) / n;
h.box(STALL.awnLen / n, 0.03, STALL.awnDepth, x, STALL.awnH - 0.019, z0 + STALL.awnDepth / 2, s.awning[i % 2]!);
    }
    h.box(STALL.awnLen, 0.24, 0.02, 0, STALL.awnH - 0.124, z0 + STALL.awnDepth, s.awning[0]);
    for (const [a, f] of awningPoles()) {
      const y0 = foot(a, f) - 0.05;
      h.box(STALL.poleR * 2, STALL.awnH - 0.03 - y0, STALL.poleR * 2, a, (STALL.awnH - 0.03 + y0) / 2, f, 0x5a452e);
    }
  }
  return mergeGeometries(h.geos)!;
}

/** The cloth on a stall's board: the garrison's baize, or whatever was in the drawer. */
const clothOf = (s: Stall): number => (s.goods === 'inspection' ? 0x2f5a42 : [0xe6e0d0, 0xdfe3e4, 0xe8dcc4][Math.round(s.u * 7 + s.v * 3) % 3]!);

/** One stall in its own frame, with a colour at every corner; the poles' feet are at `foot(x, z)` (m from the yard under the stall). */
export function stallGeometry(s: Stall, foot: (a: number, f: number) => number = () => 0): THREE.BufferGeometry {
  const h = new Heap();
  h.k = Math.round(s.u * 7 + s.v * 3);
  table(h, clothOf(s));
  GOODS[s.goods](h);
  if (s.awning) {
    awning(h, s.awning);
    for (const [a, f] of awningPoles()) {
      const y0 = foot(a, f) - 0.05;
      h.add(new THREE.CylinderGeometry(STALL.poleR, STALL.poleR, STALL.awnH - 0.05 - y0, 6, 1, true).translate(a, (STALL.awnH - 0.05 + y0) / 2, f), 0x5a452e);
    }
    // A string of paper bags from the rail, where there is something to put in one.
    if (s.goods !== 'flowers') {
      const x = 1.0;
      h.add(sweep([[x, STALL.awnH - 0.05, 0.3 - STALL.awnDepth / 2 + 0.1], [x, STALL.awnH - 0.45, 0.3 - STALL.awnDepth / 2 + 0.1]], () => 0.004, 3, { caps: false }), 0xd8c8a0);
      for (let i = 0; i < 5; i++) h.box(0.16, 0.22, 0.005, x + (speck(i) - 0.5) * 0.015, STALL.awnH - 0.52, 0.3 - STALL.awnDepth / 2 + 0.09 + i * 0.007, i % 2 ? 0xb99566 : 0xc9a878, 0);
    }
  }
  return mergeGeometries(h.geos)!;
}
