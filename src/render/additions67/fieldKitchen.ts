/**
 * Gull Britannia (agent enrich, O-98): the garrison's one-axle field kitchen at work (docs/1967/additions.md A3): a green
 * trailer with three boilers under clamped lids and an oven, their fires lit, the chimney up in its stays, the panniers
 * over the wheels, the towbar on its jack; a trestle table of black bread and tins, sawn logs and an axe, a bench. Made
 * from the plan's figures (src/gull/game/additions67.ts KP): the trailer, the table, the logs and the bench are solid
 * and the chimney is a post; lids, handles, ladle, loaves and tins are drawing only. Frame: the towbar towards -z.
 */
import * as THREE from 'three';
import { KITCHEN_BENCH, KITCHEN_LOGS, KITCHEN_TABLE, KP } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { G, V, hex, mix, piece, place, shift, speck, type GroundIn } from './kit67';

const GREEN = hex(0x4c5738);
const DEEP = hex(0x353d28);
const STEEL = hex(0xb4b8b8);
const IRON = hex(0x24231f);
const SOOT = hex(0x12110f);
const RUBBER = hex(0x1f1f1e);
const EMBER = hex(0xff7a22);
const WOOD = hex(0x9a7748);
const BARK = hex(0x5a4632);
const BREAD = hex(0x4a2c17);
const TIN = hex(0x8f9490);

export function* fieldKitchen(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const seg = near ? 20 : 8;
  const paint = (p: THREE.Vector3): RGB => mix(GREEN, SOOT, 0.06 + 0.05 * speck(Math.round(p.x * 4), Math.round(p.y * 4), Math.round(p.z * 4)) + Math.max(0, 0.8 - p.y) * 0.3);
  a.shine = G.paint;
  // The body: a box with its corners rolled, open below over the ash pans; the deck's rim proud of it.
  const b = new Airframe();
  b.loft([
    { z: KP.z0, w: KP.half - 0.06, y0: KP.floor + 0.03, y1: KP.top - 0.09, n: 8 },
    { z: KP.z0 + 0.05, w: KP.half - 0.02, y0: KP.floor, y1: KP.top - 0.05, n: 9 },
    { z: KP.z1 - 0.05, w: KP.half - 0.02, y0: KP.floor, y1: KP.top - 0.05, n: 9 },
    { z: KP.z1, w: KP.half - 0.06, y0: KP.floor + 0.03, y1: KP.top - 0.09, n: 8 },
  ], near ? 32 : 12, near ? 3 : 1, paint);
  a.add(b);
  a.box(-KP.half, KP.half, KP.top - 0.07, KP.top - 0.02, KP.z0 - 0.02, KP.z1 + 0.02, mix(GREEN, SOOT, 0.12));
  yield;
  // Three boilers' lids in a row and the oven's flat top: domed, clamped, a handle on each; one is off its seat.
  for (const [i, z] of [-0.42, 0.28, 0.94].entries()) {
    const x = 0.12;
    a.shine = G.metal;
    a.turn(V(x, KP.top - 0.02, z), V(0, 1, 0), [[0, 0.31], [0.05, 0.31], [0.05, 0.285]], seg, STEEL);
    const lid = new Airframe();
    lid.shine = 0.42;
    lid.turn(V(0, 0, 0), V(0, 1, 0), [[0, 0.001], [0, 0.3], [0.035, 0.3], [0.06, 0.25], [0.085, 0.13], [0.09, 0.001]], seg, mix(STEEL, IRON, 0.12 + 0.05 * i));
    if (near) {
      lid.tube([V(-0.07, 0.08, 0), V(-0.06, 0.13, 0), V(0.06, 0.13, 0), V(0.07, 0.08, 0)], 0.011, 6, IRON);
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * Math.PI * 2;
        lid.box(Math.cos(t) * 0.29 - 0.018, Math.cos(t) * 0.29 + 0.018, 0.0, 0.055, Math.sin(t) * 0.29 - 0.018, Math.sin(t) * 0.29 + 0.018, IRON);
      }
    }
    if (i === 1) {
      // The one being served from: the lid tipped back on its hinge, the porridge, the ladle standing in it.
      a.shine = G.varnish;
      a.turn(V(x, KP.top - 0.01, z), V(0, 1, 0), [[0, 0.284], [0.012, 0.15], [0.02, 0.001]], seg, hex(0x8c6a3c));
      const m = new THREE.Matrix4().makeRotationZ(1.25).setPosition(x - 0.33, KP.top + 0.05, z);
      place(a, lid, m, V(0.3, 0, 0));
      a.shine = G.metal;
      if (near) {
        // (enrich3) In a frame at the middle of the boiler, so that it can go round with what is in it (alive.ts).
        const l = new Airframe();
        l.shine = G.metal;
        l.tube([V(0.1, 0.0, 0.05), V(0.27, 0.35, 0.1), V(0.3, 0.37, 0.1)], 0.012, 6, STEEL);
        l.turn(V(0.1, -0.01, 0.05), V(0, 1, 0), [[-0.02, 0.02], [0.0, 0.05], [0.025, 0.056], [0.025, 0.05], [0.0, 0.001]], 12, STEEL);
        piece(a, 'ladle', l, new THREE.Matrix4().makeTranslation(x, KP.top + 0.01, z));
      } else a.tube([V(x + 0.1, KP.top + 0.01, z + 0.05), V(x + 0.27, KP.top + 0.36, z + 0.1), V(x + 0.3, KP.top + 0.38, z + 0.1)], 0.012, 6, STEEL);
    } else if (near) piece(a, `lid:${i}`, lid, new THREE.Matrix4().makeTranslation(x, KP.top + 0.03, z));
    else shift(a, lid, x, KP.top + 0.03, z);
  }
  // The fires' doors along the port side, the middle one open on its embers; the ash pans under them.
  for (const [i, z] of [-0.42, 0.28, 0.94].entries()) {
    const x = -KP.half;
    a.shine = G.matt;
    a.box(x - 0.03, x + 0.03, 0.78, 1.06, z - 0.19, z + 0.19, IRON);
    if (i === 1) {
      a.box(x - 0.036, x - 0.03, 0.82, 1.02, z - 0.14, z + 0.14, EMBER);
      if (near) for (let k = 0; k < 5; k++) a.box(x - 0.05, x - 0.036, 0.82, 1.02, z - 0.12 + k * 0.056, z - 0.105 + k * 0.056, SOOT);
      a.box(x - 0.36, x - 0.04, 0.78, 1.06, z + 0.17, z + 0.2, IRON);
    } else if (near) {
      a.shine = G.metal;
      a.tube([V(x - 0.05, 0.86, z + 0.1), V(x - 0.075, 0.92, z + 0.1), V(x - 0.05, 0.98, z + 0.1)], 0.01, 5, STEEL);
      a.shine = G.matt;
      for (const y of [0.83, 1.01]) a.tube([V(x - 0.035, y, z - 0.2), V(x - 0.035, y, z - 0.12)], 0.016, 6, IRON);
    }
    a.box(x + 0.05, x + 0.5, KP.floor - 0.1, KP.floor, z - 0.16, z + 0.16, SOOT);
  }
  yield;
  // The chimney: two lengths with a collar, its cowl, its stays.
  const C = KP.chimney;
  a.shine = G.matt;
  a.turn(V(C.x, KP.top - 0.05, C.z), V(0, 1, 0), [[0, 0.16], [0.08, 0.15], [0.12, C.r], [0.86, C.r], [0.86, C.r + 0.014], [0.94, C.r + 0.014], [0.94, C.r], [C.h - KP.top - 0.18, C.r], [C.h - KP.top - 0.18, C.r - 0.012]], near ? 16 : 7, (y) => mix(IRON, SOOT, y > 1.1 ? 0.8 : 0.25));
  a.turn(V(C.x, C.h - 0.02, C.z), V(0, 1, 0), [[-0.02, 0.19], [0, 0.19], [0.1, 0.001]], near ? 16 : 7, SOOT);
  a.turn(V(C.x, C.h - 0.02, C.z), V(0, 1, 0), [[-0.02, 0.19], [-0.021, 0.001]], near ? 16 : 7, SOOT);
  if (near) {
    for (let k = 0; k < 3; k++) {
      const t = (k / 3) * Math.PI * 2 + 0.4;
      a.tube([V(C.x + Math.cos(t) * 0.09, C.h - 0.24, C.z + Math.sin(t) * 0.09), V(C.x + Math.cos(t) * 0.12, C.h - 0.03, C.z + Math.sin(t) * 0.12)], 0.008, 4, IRON);
    }
    for (const [x, z] of [[KP.half - 0.05, KP.z0 + 0.05], [KP.half - 0.05, 0.5], [-KP.half + 0.05, 0.4]] as const) a.tube([V(C.x, 2.36, C.z), V(x, KP.top - 0.03, z)], 0.005, 3, IRON);
  }
  // Under it: the frame, the axle and springs, the wheels, the towbar and its jack, the steadying legs.
  a.shine = G.paint;
  for (const s of [-1, 1]) {
    a.box(s * 0.5 - 0.035, s * 0.5 + 0.035, 0.46, 0.56, KP.z0 - 0.05, KP.z1 + 0.05, DEEP);
    a.tube([V(s * 0.5, 0.51, KP.z0), V(0, 0.5, KP.bar + 0.25)], 0.045, near ? 8 : 4, DEEP);
    const W = KP.wheel;
    a.shine = G.matt;
    const at = V(s * (W.x + W.w / 2), W.r + 0.005, W.z);
    a.turn(at, V(s, 0, 0), [[-W.w / 2, 0.26], [-W.w / 2 + 0.02, W.r - 0.05], [-W.w / 2 + 0.05, W.r], [W.w / 2 - 0.05, W.r], [W.w / 2 - 0.02, W.r - 0.05], [W.w / 2, 0.27]], near ? 26 : 10, RUBBER);
    a.shine = G.paint;
    a.turn(at, V(s, 0, 0), [[W.w / 2 - 0.02, 0.27], [W.w / 2 - 0.06, 0.24], [W.w / 2 - 0.05, 0.12], [W.w / 2 + 0.01, 0.1], [W.w / 2 + 0.02, 0.06], [W.w / 2 + 0.02, 0.001]], near ? 20 : 8, GREEN);
    if (near) {
      a.shine = G.metal;
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * Math.PI * 2;
        a.turn(at.clone().add(V(s * (W.w / 2 - 0.04), Math.cos(t) * 0.16, Math.sin(t) * 0.16)), V(s, 0, 0), [[0, 0.016], [0.02, 0.016], [0.02, 0.001]], 6, IRON);
      }
      a.shine = G.matt;
      for (let k = 0; k < 24; k++) {
        const t = (k / 24) * Math.PI * 2;
        const c = at.clone().add(V(0, Math.cos(t) * (W.r - 0.004), Math.sin(t) * (W.r - 0.004)));
        a.tube([c.clone().add(V(-0.08, 0, 0)), c.clone().add(V(0.08, 0, 0))], 0.012, 4, SOOT);
      }
      a.shine = G.paint;
      // The leaf spring.
      for (let l = 0; l < 3; l++) a.tube([V(s * 0.58, 0.5 - l * 0.025, W.z - 0.42 + l * 0.1), V(s * 0.58, 0.41 - l * 0.02, W.z), V(s * 0.58, 0.5 - l * 0.025, W.z + 0.42 - l * 0.1)], 0.014, 4, IRON);
    }
    // The mudguard, a pannier fore and aft of it.
    for (let k = 0; k < (near ? 9 : 4); k++) {
      const n = near ? 9 : 4;
      const [t0, t1] = [(k / n) * Math.PI, ((k + 1) / n) * Math.PI];
      const q = (t: number, x: number) => V(s * x, W.r + 0.01 + Math.sin(t) * (W.r + 0.07), W.z - Math.cos(t) * (W.r + 0.07));
      for (const n2 of [1, -1]) a.flat([q(t0, W.x - 0.08), q(t1, W.x - 0.08), q(t1, W.x + W.w + 0.03), q(t0, W.x + W.w + 0.03)], V(0, n2 * Math.sin((t0 + t1) / 2), -n2 * Math.cos((t0 + t1) / 2)), GREEN);
    }
    for (const [z0, z1] of [[KP.z0 + 0.04, W.z - 0.56], [W.z + 0.56, KP.z1 - 0.04]] as const) {
      a.box(s > 0 ? KP.half - 0.02 : -KP.half - 0.24, s > 0 ? KP.half + 0.24 : -KP.half + 0.02, 0.6, 0.76, z0, z1, mix(GREEN, SOOT, 0.1));
    }
    a.tube([V(s * 0.62, 0.55, KP.z1 - 0.08), V(s * 0.66, ground(s * 0.66, KP.z1) + 0.02, KP.z1 + 0.02)], 0.025, 6, DEEP);
    a.turn(V(s * 0.66, ground(s * 0.66, KP.z1), KP.z1 + 0.02), V(0, 1, 0), [[0, 0.07], [0.02, 0.07], [0.03, 0.001]], near ? 10 : 5, DEEP);
  }
  a.tube([V(-0.8, KP.wheel.r, KP.wheel.z), V(0.8, KP.wheel.r, KP.wheel.z)], 0.035, 7, IRON);
  a.tube([V(0, 0.5, KP.bar + 0.3), V(0, 0.5, KP.bar + 0.08)], 0.05, 8, DEEP);
  if (near) a.tube(Array.from({ length: 11 }, (_, k) => V(Math.cos((k / 10) * 6.283) * 0.075, 0.5, KP.bar + 0.01 + Math.sin((k / 10) * 6.283) * 0.075)), 0.022, 6, IRON);
  a.tube([V(0, 0.5, KP.bar + 0.5), V(0, ground(0, KP.bar + 0.5), KP.bar + 0.5)], 0.03, 6, DEEP);
  a.turn(V(0, ground(0, KP.bar + 0.5), KP.bar + 0.5), V(0, 1, 0), [[0, 0.1], [0.025, 0.1], [0.03, 0.001]], near ? 12 : 5, DEEP);
  yield;
  // The table: a trestle, a cloth of newspaper, black loaves, cut bread, a stack of tins, the salt.
  const T = KITCHEN_TABLE;
  const g = ground(T.x, T.z);
  a.shine = G.matt;
  for (let k = 0; k < 4; k++) a.box(T.x - T.w / 2 + (k * T.w) / 4 + 0.006, T.x - T.w / 2 + ((k + 1) * T.w) / 4 - 0.006, g + T.h - 0.04, g + T.h, T.z - T.l / 2, T.z + T.l / 2, mix(WOOD, SOOT, 0.12 + 0.08 * speck(k, 3, 7)));
  for (const z of [T.z - T.l * 0.36, T.z + T.l * 0.36]) for (const s of [1, -1]) a.tube([V(T.x + s * T.w * 0.42, g, z), V(T.x - s * T.w * 0.3, g + T.h - 0.04, z)], 0.026, 5, WOOD);
  const top = g + T.h;
  const loaves = near ? 7 : 2;
  for (let k = 0; k < loaves; k++) {
    const l = new Airframe();
    l.loft([{ z: -0.14, w: 0.05, y0: 0, y1: 0.07 }, { z: -0.11, w: 0.068, y0: 0, y1: 0.115, n: 3 }, { z: 0.11, w: 0.068, y0: 0, y1: 0.115, n: 3 }, { z: 0.14, w: 0.05, y0: 0, y1: 0.07 }], near ? 10 : 6, near ? 2 : 1, (p) => mix(BREAD, SOOT, p.y > 0.09 ? 0.1 : 0.45));
    const at = [T.x - 0.22 + (k % 3) * 0.17, top + (k > 5 ? 0.11 : 0), T.z - 0.5 + Math.floor((k % 6) / 3) * 0.31] as const;
    // (enrich3) The seventh, on top of the others, may be gone (additionsPlay.ts).
    if (k === 6) piece(a, 'loaf', l, new THREE.Matrix4().makeTranslation(...at));
    else shift(a, l, ...at);
  }
  if (near) {
    a.shine = G.metal;
    for (let k = 0; k < 6; k++) a.turn(V(T.x + 0.02, top + k * 0.028, T.z + 0.42), V(0, 1, 0), [[0, 0.075], [0.03, 0.09], [0.034, 0.09], [0.034, 0.08]], 14, mix(TIN, IRON, 0.08 * (k % 3)));
    a.turn(V(T.x + 0.22, top, T.z + 0.2), V(0, 1, 0), [[0, 0.05], [0.11, 0.05], [0.11, 0.045], [0.02, 0.04], [0.02, 0.001]], 12, hex(0xc9d0cf));
    a.shine = G.matt;
    a.box(T.x - 0.3, T.x - 0.02, top + 0.001, top + 0.008, T.z + 0.12, T.z + 0.34, WOOD);
    for (let k = 0; k < 4; k++) a.box(T.x - 0.27 + k * 0.05, T.x - 0.245 + k * 0.05, top + 0.008, top + 0.1, T.z + 0.16, T.z + 0.29, mix(BREAD, hex(0x8a6844), 0.6));
  }
  // The logs, and the axe in the block.
  const L = KITCHEN_LOGS;
  const gl = ground(L.x, L.z);
  let row = 0;
  for (const [count, y] of [[4, 0.08], [3, 0.215], [3, 0.35], [2, 0.485]] as const) {
    for (let k = 0; k < count; k++) {
      const r = 0.066 + 0.01 * speck(k, row, 4);
      const x = L.x + (k - (count - 1) / 2) * 0.14 + 0.012 * speck(k, row, 2);
      const len = L.l / 2 - 0.03 - 0.03 * Math.abs(speck(k, row, 1));
      a.turn(V(x, gl + y, L.z), V(0, 0, 1), [[-len, 0.001], [-len, r], [len, r], [len, 0.001]], near ? 9 : 5, (t) => (Math.abs(t) >= len - 1e-6 ? hex(0xc9a56f) : mix(BARK, SOOT, 0.2 + 0.15 * speck(k, row, 9))));
    }
    row++;
  }
  if (near) {
    const [x, z] = [L.x - 0.55, L.z + 0.75];
    const y = ground(x, z);
    a.turn(V(x, y, z), V(0, 1, 0), [[0, 0.17], [0.34, 0.155], [0.34, 0.001]], 14, (t) => (t > 0.33 ? hex(0xb98f58) : BARK));
    a.shine = G.varnish;
    a.tube([V(x + 0.02, y + 0.4, z), V(x + 0.4, y + 0.78, z + 0.12)], 0.017, 6, WOOD);
    a.shine = G.metal;
    a.foil([{ le: V(x - 0.04, y + 0.3, z - 0.012), te: V(x + 0.1, y + 0.44, z - 0.012), t: 0.03 }, { le: V(x - 0.02, y + 0.46, z), te: V(x + 0.06, y + 0.52, z), t: 0.05 }], V(0, 0, 1), IRON, 'thin');
  }
  // The bench.
  const S = KITCHEN_BENCH;
  const gb = ground(S.x, S.z);
  a.shine = G.matt;
  a.box(S.x - S.w / 2, S.x + S.w / 2, gb + S.h - 0.045, gb + S.h, S.z - S.l / 2, S.z + S.l / 2, WOOD);
  for (const z of [S.z - S.l * 0.36, S.z + S.l * 0.36]) a.box(S.x - S.w * 0.42, S.x + S.w * 0.42, gb - 0.05, gb + S.h - 0.045, z - 0.025, z + 0.025, mix(WOOD, SOOT, 0.25));
  return a;
}
