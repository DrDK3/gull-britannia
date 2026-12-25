/**
 * Gull Britannia (agent enrich2, O-98): the kvass barrel (docs/1967/additions-street.md D1): a yellow tank of 0.9 cubic
 * metres on two wheels, its hatch strapped down and sealed, its drawbar on a prop, and at the back the counter: two
 * taps, a glass rinser, glasses full and empty, a tin for the money; a crate of glasses, a stool, a price board. Made
 * from the plan's figures (src/gull/game/additions67.ts KV): tank, hatch, bar, wheels, counter, stool, crates and board
 * are solid; taps, glasses, lamps and mudguards are drawing only. Frame: the drawbar towards -z, the taps aft.
 */
import * as THREE from 'three';
import { KV, KVASS_BOARD, KVASS_CRATES, KVASS_STOOL } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import { sideFrame } from '../../gull/view/skin';
import { G, V, hex, mix, mudguard, piece, place, roadWheel, speck, type GroundIn } from './kit67';
import { word } from './lettering';

const YELLOW = hex(0xe2a81c);
const CREAM = hex(0xe9dfc2);
const RED = hex(0x9a2418);
const DIRT = hex(0x5b4a30);
const GREY = hex(0x3c4044);
const STEEL = hex(0xc2c5c4);
const IRON = hex(0x2a2a29);
const WOOD = hex(0x9b7a4d);
const DRINK = hex(0x5a2c0f);
const FOAM = hex(0xcfae7a);
const GLASS = hex(0xb7ccc6);
const WHITE = hex(0xeeece2);

/** A tumbler of `h` m on a counter: thick glass, and what is in it with its head of foam. */
function glass(a: Airframe, x: number, y: number, z: number, full: boolean, h = 0.13): void {
  a.shine = G.glass;
  a.turn(V(x, y, z), V(0, 1, 0), [[0, 0.03], [h, 0.038]], 9, full ? mix(DRINK, GLASS, 0.12) : GLASS);
  a.shine = G.matt;
  a.turn(V(x, y, z), V(0, 1, 0), full ? [[h - 0.018, 0.0385], [h, 0.0385], [h + 0.006, 0.026], [h + 0.008, 0.001]] : [[h, 0.038], [h, 0.034], [0.012, 0.028], [0.012, 0.001]], 9, full ? FOAM : mix(GLASS, GREY, 0.35));
}

export function* kvass(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const S = KV;
  // The tank: dished ends, rolled seams, road dirt low down, the name on both sides.
  const t = new Airframe();
  t.shine = 0.2;
  const yc = (S.y0 + S.y1) / 2;
  const dirt = (p: THREE.Vector3) => Math.max(0, Math.min(0.55, (1.05 - p.y) * 1.3 + 0.08 * speck(Math.round(p.x * 5), Math.round(p.y * 6), Math.round(p.z * 6)) * (p.y < 1.4 ? 1 : 0.35)));
  t.loft([
    { z: S.z0, w: S.half * 0.55, y0: yc - 0.34, y1: yc + 0.34, n: 2.1 },
    { z: S.z0 + 0.035, w: S.half * 0.85, y0: yc - 0.52, y1: yc + 0.52, n: 2.3 },
    { z: S.z0 + 0.1, w: S.half, y0: S.y0, y1: S.y1, n: S.n },
    { z: S.z1 - 0.1, w: S.half, y0: S.y0, y1: S.y1, n: S.n },
    { z: S.z1 - 0.035, w: S.half * 0.85, y0: yc - 0.52, y1: yc + 0.52, n: 2.3 },
    { z: S.z1, w: S.half * 0.55, y0: yc - 0.34, y1: yc + 0.34, n: 2.1 },
  ], near ? 48 : 14, near ? (i) => (i === 2 ? 8 : 2) : 1, (p) => mix(YELLOW, DIRT, dirt(p)));
  for (const s of [1, -1]) {
    word(t, sideFrame(s, yc + 0.13, (S.z0 + S.z1) / 2), 'КВАС', 0.46, RED, 0.17);
    if (near) word(t, sideFrame(s, yc - 0.27, (S.z0 + S.z1) / 2), 'KVASS', 0.17, RED, 0.16);
  }
  a.add(t);
  // The bands that hold it to the frame, and the seams.
  if (near) for (const [z, r, c] of [[S.z0 + 0.1, 0.008, YELLOW], [S.z1 - 0.1, 0.008, YELLOW], [-0.8, 0.021, GREY], [0.68, 0.021, GREY]] as const) {
    a.shine = G.paint;
    a.tube(Array.from({ length: 37 }, (_, k) => {
      const u = (k / 36) * Math.PI * 2;
      const q = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / S.n);
      return V(q(Math.cos(u)) * (S.half + 0.004), yc + q(Math.sin(u)) * ((S.y1 - S.y0) / 2 + 0.004), z);
    }), r, 6, c);
  }
  yield;
  // The hatch: a neck, a domed lid with its bar and wing nut, the lead seal, the breather beside it; a ladder.
  const H = S.hatch;
  a.shine = 0.2;
  a.turn(V(0, S.y1 - 0.03, H.z), V(0, 1, 0), [[0, H.r - 0.01], [0.1, H.r - 0.01], [0.1, H.r + 0.012], [0.135, H.r + 0.012], [0.17, H.r - 0.05], [H.top - S.y1 + 0.03, 0.001]], near ? 26 : 8, mix(YELLOW, DIRT, 0.08));
  if (near) {
    a.shine = G.metal;
    a.tube([V(-H.r - 0.03, S.y1 + 0.03, H.z), V(-H.r - 0.03, H.top - 0.01, H.z), V(0, H.top + 0.02, H.z), V(H.r + 0.03, H.top - 0.01, H.z), V(H.r + 0.03, S.y1 + 0.03, H.z)], 0.013, 6, STEEL);
    a.turn(V(0, H.top, H.z), V(0, 1, 0), [[0, 0.03], [0.05, 0.02], [0.05, 0.001]], 8, IRON);
    a.tube([V(-0.07, H.top + 0.07, H.z), V(0, H.top + 0.035, H.z), V(0.07, H.top + 0.07, H.z)], 0.011, 6, STEEL);
    a.shine = G.matt;
    a.turn(V(H.r + 0.045, H.top - 0.06, H.z), V(0, 0, 1), [[0, 0.001], [0, 0.018], [0.025, 0.018], [0.025, 0.001]], 9, hex(0x77797a));
    a.shine = G.paint;
    a.tube([V(0.12, S.y1 - 0.02, 0.32), V(0.12, S.y1 + 0.1, 0.32), V(0.12, S.y1 + 0.13, 0.35), V(0.12, S.y1 + 0.1, 0.39)], 0.017, 7, YELLOW);
    for (const x of [-0.16, 0.16]) a.tube([V(x, 0.58, S.z0 - 0.02), V(x, 0.82, S.z0 - 0.12), V(x, S.y1 - 0.12, S.z0 - 0.09), V(x, S.y1 - 0.02, S.z0 + 0.12)], 0.014, 6, GREY);
    for (const y of [0.98, 1.24, 1.5, 1.76]) a.tube([V(-0.16, y, S.z0 - 0.112), V(0.16, y, S.z0 - 0.112)], 0.011, 6, GREY);
  }
  // Under it: two rails, saddles, the axle, springs; the wheels under their guards; lamps; chocks.
  const W = S.wheel;
  for (const s of [-1, 1]) {
    a.shine = G.paint;
    a.box(s * 0.42 - 0.03, s * 0.42 + 0.03, 0.52, 0.62, S.z0 + 0.02, S.z1 - 0.02, GREY);
    for (const z of near ? [-0.8, 0.68] : [-0.8]) a.box(s * 0.42 - 0.05, s * 0.42 + 0.05, 0.6, 0.92, z - 0.03, z + 0.03, GREY);
    a.tube([V(s * 0.42, 0.57, S.z0 + 0.05), V(s * 0.05, 0.52, S.bar + 0.34)], 0.035, near ? 8 : 4, GREY);
    roadWheel(a, V(s * (W.x + W.w / 2), W.r, W.z), s, W.r, W.w, CREAM, near);
    a.shine = G.paint;
    mudguard(a, s * (W.x - 0.12), s * (W.x + W.w + 0.02), W.r, W.z, W.r + 0.07, 0.1, Math.PI - 0.1, near ? 14 : 5, YELLOW);
    if (!near) continue;
    for (let l = 0; l < 3; l++) a.tube([V(s * 0.52, 0.5 - l * 0.02, W.z - 0.36 + l * 0.09), V(s * 0.52, 0.41 - l * 0.018, W.z), V(s * 0.52, 0.5 - l * 0.02, W.z + 0.36 - l * 0.09)], 0.013, 4, IRON);
    a.box(s * 0.42 - 0.05, s * 0.42 + 0.05, 0.53, 0.63, S.z1 - 0.03, S.z1 + 0.05, GREY);
    a.shine = 0.7;
    a.turn(V(s * 0.42, 0.58, S.z1 + 0.05), V(0, 0, 1), [[0, 0.036], [0.014, 0.03], [0.02, 0.001]], 10, hex(0xa3130d));
    a.shine = G.matt;
    for (const d of [-1, 1]) {
      const [cx, cz] = [s * (W.x + W.w / 2), W.z + d * (W.r * 0.8)];
      const g = ground(cx, cz);
      for (const k of [-1, 1]) a.flat([V(cx + k * 0.06, g, cz - d * 0.1), V(cx + k * 0.06, g, cz + d * 0.1), V(cx + k * 0.06, g + 0.13, cz + d * 0.1)], V(k, 0, 0), WOOD);
      for (const [z, n] of [[cz + d * 0.1, V(0, 0, d)], [cz - d * 0.1, V(0, 0.8, -d * 0.6)]] as const) a.flat([V(cx - 0.06, g + 0.13, cz + d * 0.1), V(cx + 0.06, g + 0.13, cz + d * 0.1), V(cx + 0.06, g, z), V(cx - 0.06, g, z)], n, WOOD);
    }
  }
  a.shine = G.matt;
  a.tube([V(-0.75, W.r, W.z), V(0.75, W.r, W.z)], 0.035, 7, IRON);
  a.shine = G.paint;
  a.tube([V(0, 0.52, S.bar + 0.36), V(0, 0.52, S.bar + 0.09)], 0.042, near ? 8 : 4, GREY);
  if (near) a.tube(Array.from({ length: 13 }, (_, k) => V(Math.cos((k / 12) * 6.283) * 0.06, 0.52, S.bar + 0.03 + Math.sin((k / 12) * 6.283) * 0.06)), 0.021, 6, IRON);
  // The prop under the bar on a square of plank, and two screw legs at the back.
  for (const [x, z, y] of [[0, S.bar + 0.62, 0.52], [-0.42, S.z1 - 0.1, 0.55], [0.42, S.z1 - 0.1, 0.55]] as const) {
    const g = ground(x, z);
    a.shine = G.metal;
    a.tube([V(x, g + 0.03, z), V(x, y, z)], 0.024, 7, IRON);
    a.shine = G.matt;
    a.box(x - 0.11, x + 0.11, g - 0.04, g + 0.035, z - 0.11, z + 0.11, WOOD);
    if (near) a.turn(V(x, g + 0.03, z), V(0, 1, 0), [[0, 0.07], [0.018, 0.07], [0.03, 0.03]], 12, IRON);
  }
  yield;
  // The counter at the back: a zinc tray on a cupboard, two taps, the rinser, the glasses, the money.
  const Y = S.tray;
  a.shine = G.paint;
  a.box(-Y.w, Y.w, Y.y - 0.16, Y.y - 0.02, S.z1 - 0.06, Y.z - 0.02, mix(YELLOW, DIRT, 0.1));
  a.shine = G.metal;
  a.box(-Y.w - 0.012, Y.w + 0.012, Y.y - 0.02, Y.y, S.z1 - 0.06, Y.z + 0.012, STEEL);
  if (near) {
    for (const s of [-1, 1]) {
      a.box(s * (Y.w + 0.006) - 0.008, s * (Y.w + 0.006) + 0.008, Y.y, Y.y + 0.025, S.z1, Y.z + 0.012, STEEL);
      a.tube([V(s * (Y.w - 0.05), Y.y - 0.16, Y.z - 0.05), V(s * 0.42, 0.6, S.z1 - 0.03)], 0.013, 6, GREY);
    }
    a.box(-Y.w, Y.w, Y.y, Y.y + 0.025, Y.z - 0.002, Y.z + 0.012, STEEL);
    for (const x of [-0.2, 0.02]) {
      const y = Y.y + 0.3;
      a.turn(V(x, y, S.z1 - 0.03), V(0, 0, 1), [[0, 0.04], [0.045, 0.04], [0.045, 0.02], [0.15, 0.02], [0.15, 0.001]], 10, STEEL);
      a.turn(V(x, y - 0.035, S.z1 + 0.12), V(0, 1, 0), [[0, 0.025], [0.07, 0.025], [0.08, 0.012], [0.11, 0.012], [0.11, 0.001]], 10, STEEL);
      a.tube([V(x, y - 0.03, S.z1 + 0.12), V(x, y - 0.1, S.z1 + 0.125)], 0.014, 8, STEEL);
      a.tube([V(x, y + 0.07, S.z1 + 0.12), V(x + 0.02, y + 0.1, S.z1 + 0.19)], 0.011, 6, IRON);
      a.turn(V(x + 0.02, y + 0.1, S.z1 + 0.18), V(0, 0.5, 1), [[0, 0.018], [0.03, 0.018], [0.036, 0.001]], 8, hex(0x1b1b1c));
    }
    // The rinser: a round dish that sprays when a glass is pressed on it; one upturned on it.
    a.turn(V(0.34, Y.y, S.z1 + 0.13), V(0, 1, 0), [[0, 0.085], [0.03, 0.1], [0.036, 0.1], [0.036, 0.09], [0.012, 0.07], [0.012, 0.001]], 18, STEEL);
    a.shine = G.glass;
    a.turn(V(0.34, Y.y + 0.012, S.z1 + 0.13), V(0, 1, 0), [[0, 0.038], [0.13, 0.03], [0.13, 0.001]], 10, GLASS);
    glass(a, -0.2, Y.y, S.z1 + 0.13, true);
    for (const [k, [x, z]] of ([[-0.42, 0.06], [-0.33, 0.06], [-0.42, 0.15], [-0.33, 0.15], [-0.42, 0.24], [0.16, 0.2], [0.07, 0.21]] as const).entries()) {
      // (enrich3) The one served and nearest the edge may be gone (additionsPlay.ts; KVASS_TAKEN).
      if (k !== 5) glass(a, x, Y.y, S.z1 + z, k > 4);
      else {
        const g = new Airframe();
        glass(g, 0, 0, 0, true);
        piece(a, 'glass', g, new THREE.Matrix4().makeTranslation(x, Y.y, S.z1 + z));
      }
    }
    a.shine = G.paint;
    a.turn(V(0.45, Y.y, S.z1 + 0.22), V(0, 1, 0), [[0, 0.042], [0.05, 0.042], [0.05, 0.038], [0.008, 0.036], [0.008, 0.001]], 12, hex(0x2f5a3c));
    a.shine = G.metal;
    for (const [x, z] of [[0.44, 0.21], [0.46, 0.23], [0.45, 0.215]] as const) a.turn(V(x, Y.y + 0.009 + (x - 0.44) * 0.3, S.z1 + z), V(0, 1, 0), [[0, 0.013], [0.003, 0.013], [0.003, 0.001]], 8, hex(0x7d5a35));
    // The cloth over the edge; the drain's hose to the bucket under.
    a.shine = G.matt;
    a.flat([V(0.2, Y.y + 0.004, Y.z - 0.06), V(0.31, Y.y + 0.004, Y.z - 0.06), V(0.31, Y.y + 0.028, Y.z + 0.016), V(0.2, Y.y + 0.028, Y.z + 0.016)], V(0, 1, 0), WHITE);
    a.flat([V(0.2, Y.y + 0.028, Y.z + 0.016), V(0.31, Y.y + 0.028, Y.z + 0.016), V(0.305, Y.y - 0.16, Y.z + 0.022), V(0.21, Y.y - 0.14, Y.z + 0.022)], V(0, 0, 1), WHITE);
    a.tube([V(-0.3, Y.y - 0.15, S.z1 + 0.12), V(-0.3, 0.6, S.z1 + 0.13), V(-0.27, 0.22, S.z1 + 0.2)], 0.015, 7, hex(0x5a2620));
  }
  const gb = ground(-0.26, S.z1 + 0.22);
  a.shine = 0.4;
  if (near) a.turn(V(-0.26, gb, S.z1 + 0.22), V(0, 1, 0), [[0, 0.001], [0, 0.1], [0.27, 0.14], [0.27, 0.13], [0.2, 0.12], [0.2, 0.001]], near ? 16 : 6, mix(STEEL, GREY, 0.3));
  yield;
  // The stool.
  const T = KVASS_STOOL;
  const gs = ground(T.x, T.z);
  a.shine = G.varnish;
  a.turn(V(T.x, gs + T.h - 0.035, T.z), V(0, 1, 0), [[0, 0.001], [0, T.r - 0.01], [0.012, T.r], [0.026, T.r], [0.035, T.r - 0.012], [0.035, 0.001]], near ? 20 : 7, WOOD);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) a.tube([V(T.x + x * 0.085, gs + T.h - 0.03, T.z + z * 0.085), V(T.x + x * 0.13, gs, T.z + z * 0.13)], 0.02, 5, mix(WOOD, IRON, 0.15));
  // The crates: slats, and the clean glasses in the top one.
  const C = KVASS_CRATES;
  const gc = ground(C.x, C.z);
  for (let k = 0; k < 2; k++) {
    const h = C.h / 2 - 0.012;
    const [w, l] = [C.w / 2, C.l / 2];
    const c = new Airframe();
    const wd = (i: number) => mix(mix(WOOD, WHITE, 0.1), DIRT, 0.25 + 0.2 * speck(i, k, 5));
    if (near) {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        c.box(s * w - 0.007, s * w + 0.007, 0.01 + i * 0.105, 0.095 + i * 0.105, -l, l, wd(i + s));
        c.box(-w, w, 0.01 + i * 0.105, 0.095 + i * 0.105, s * l - 0.007, s * l + 0.007, wd(i + s * 7));
      }
      for (const x of [-1, 1]) for (const z of [-1, 1]) c.box(x * (w - 0.025) - 0.018, x * (w - 0.025) + 0.018, 0, h, z * (l - 0.025) - 0.018, z * (l - 0.025) + 0.018, wd(3));
      c.box(-w + 0.02, w - 0.02, 0.012, k ? h - 0.13 : 0.026, -l + 0.02, l - 0.02, mix(WOOD, IRON, 0.5));
      if (k) for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if ((i * 3 + j) % 7 !== 2) glass(c, -0.15 + i * 0.1, h - 0.13, -0.22 + j * 0.11, false);
    } else c.box(-w, w, 0, h, -l, l, wd(1));
    place(a, c, new THREE.Matrix4().makeRotationY(k * 0.05).setPosition(C.x, gc + (k * C.h) / 2, C.z));
  }
  // The price board: a sandwich board, a face to each side.
  const B = KVASS_BOARD;
  const lean = Math.atan2(0.17, B.h);
  for (const s of [-1, 1]) {
    const c = new Airframe();
    c.shine = G.paint;
    c.box(-0.012, 0.012, 0.1, B.h, -B.w / 2, B.w / 2, CREAM);
    if (near) {
      word(c, sideFrame(s, 0.8, 0), 'КВАС', 0.18, RED, 0.17);
      word(c, sideFrame(s, 0.52, 0), '3d', 0.24, RED, 0.16);
      word(c, sideFrame(s, 0.26, 0), 'A CUP', 0.09, IRON, 0.17);
      for (const z of [-1, 1]) c.box(-0.018, 0.018, 0, B.h, z * (B.w / 2) - 0.02, z * (B.w / 2) + 0.02, GREY);
      for (const y of [B.h - 0.03, 0.08]) c.box(-0.018, 0.018, y, y + 0.03, -B.w / 2, B.w / 2, GREY);
    }
    place(a, c, new THREE.Matrix4().makeTranslation(B.x + s * 0.17, ground(B.x, B.z), B.z).multiply(new THREE.Matrix4().makeRotationZ(s * lean)));
  }
  // What was spilt, dark on the gravel before the taps.
  if (near) for (const [x, z, r] of [[-0.1, 1.45, 0.3], [0.3, 1.3, 0.16]] as const) {
    const n = 18;
    const at = (k: number) => {
      const u = (k / n) * Math.PI * 2;
      const q = r * (0.85 + 0.1 * Math.sin(u * 3 + r * 9) + 0.06 * speck(k % n, r, 2));
      const [px, pz] = [x + Math.cos(u) * q * 1.3, z + Math.sin(u) * q];
      return V(px, ground(px, pz) + 0.012, pz);
    };
    a.shine = G.varnish;
    const up = V(0, 1, 0);
    for (let k = 0; k < n; k++) a.tri(V(x, ground(x, z) + 0.012, z), at(k), at(k + 1), up, up, up, mix(DIRT, DRINK, 0.4));
  }
  return a;
}
