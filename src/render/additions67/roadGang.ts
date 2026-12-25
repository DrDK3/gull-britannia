/**
 * Gull Britannia (agent enrich2, O-98): the county's road gang (docs/1967/additions-street.md C3): a ten-ton steam
 * roller in steam, a tar boiler on its fire, the watchman's hut and brazier, chippings and shovels, a strip of new
 * tar, and a rail of poles hung with red lamps. Made from the plan's figures (src/gull/game/additions67.ts RO and what
 * follows it): the roller, its canopy, the boiler, the hut, the brazier, the heap and the rail are solid and the two
 * chimneys are posts; spokes, rods, chains, lamps, shovels and the new tar are drawing only. Frame: the front roll to -z.
 */
import * as THREE from 'three';
import { BRAZIER, CHIPPINGS, GANG_RAIL, RAKER, RO, TAR_BOILER, WATCH_HUT } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import { sideFrame } from '../../gull/view/skin';
import { G, V, hanging, hex, mix, piece, place, speck, turnedBox, type GroundIn } from './kit67';
import { word } from './lettering';

const GREEN = hex(0x24432f);
const RED = hex(0x9a2a1c);
const BLACK = hex(0x181817);
const SOOT = hex(0x0f0e0d);
const IRON = hex(0x4b4a47);
const TREAD = hex(0x8b8a86);
const BRASS = hex(0xc0963c);
const CREAM = hex(0xe8dfc6);
const RUST = hex(0x6a3f28);
const WOOD = hex(0x8a6c44);
const GREY = hex(0x77746c);
const TAR = hex(0x141313);
const STONE = hex(0x8f8a82);
const EMBER = hex(0xff7a22);
const LAMP = hex(0xd1251a);
const COAL = hex(0x1b1b1e);
const UP = V(0, 1, 0);

/** An iron road wheel about the x axis: a broad tread, its inner band, a hub, two rows of flat spokes. */
function ironWheel(a: Airframe, x: number, y: number, z: number, r: number, w: number, spokes: number, near: boolean): void {
  const [h, c] = [w / 2, V(x, y, z)];
  a.shine = 0.44;
  if (!near) {
    // Far off: the tread, and a red disc in each end of it.
    a.turn(c, V(1, 0, 0), [[-h, r], [h, r]], 12, TREAD);
    a.shine = G.paint;
    for (const s of [-1, 1]) a.turn(c, V(s, 0, 0), [[h, r], [h - 0.05, r - 0.06], [h - 0.06, 0.001]], 12, (u) => mix(RED, SOOT, u > h - 0.03 ? 0 : 0.5));
    return;
  }
  a.turn(c, V(1, 0, 0), [[-h, r - 0.004], [-h + 0.01, r], [h - 0.01, r], [h, r - 0.004]], 48, TREAD);
  a.shine = G.paint;
  a.turn(c, V(1, 0, 0), [[h, r - 0.004], [h, r - 0.055], [-h, r - 0.055], [-h, r - 0.004]], 40, RED);
  a.turn(c, V(1, 0, 0), [[-h - 0.03, 0.001], [-h - 0.03, 0.09], [-h * 0.5, 0.12], [h * 0.5, 0.12], [h + 0.03, 0.09], [h + 0.03, 0.001]], 18, RED);
  for (const s of [-1, 1]) for (let k = 0; k < spokes; k++) {
    const t = ((k + (s > 0 ? 0.5 : 0)) / spokes) * Math.PI * 2;
    const m = V(x + s * h * 0.55, y + Math.cos(t) * r * 0.52, z + Math.sin(t) * r * 0.52);
    turnedBox(a, m, [0.022, r * 0.86, 0.075], t, 0, 0, RED);
  }
  a.shine = 0.4;
  for (const s of [-1, 1]) a.turn(c.clone().add(V(s * (h + 0.03), 0, 0)), V(s, 0, 0), [[0, 0.055], [0.05, 0.05], [0.055, 0.001]], 12, BRASS);
}

/** A paraffin lamp of the road: a red bull's eye each way in a black can with a hood and a bail. */
function roadLamp(a: Airframe, x: number, y: number, z: number): void {
  a.shine = G.paint;
  a.turn(V(x, y, z), UP, [[0, 0.001], [0, 0.075], [0.07, 0.075], [0.08, 0.06]], 12, BLACK);
  a.shine = 0.75;
  a.turn(V(x, y, z), UP, [[0.08, 0.062], [0.13, 0.072], [0.18, 0.06]], 12, LAMP);
  a.shine = G.paint;
  a.turn(V(x, y, z), UP, [[0.18, 0.066], [0.2, 0.066], [0.24, 0.03], [0.25, 0.035], [0.27, 0.001]], 12, BLACK);
  a.tube([V(x, y + 0.18, z - 0.07), V(x, y + 0.29, z - 0.06), V(x, y + 0.33, z), V(x, y + 0.29, z + 0.06), V(x, y + 0.18, z + 0.07)], 0.005, 4, IRON);
}

export function* roadGang(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const [F, R, B, C, T, K, W] = [RO.front, RO.rear, RO.boiler, RO.chimney, RO.roof, RO.bunker, RO.fly];
  // The rolls: two halves in front on one axle, a wheel each side behind.
  for (const s of [-1, 1]) {
    ironWheel(a, s * (F.w / 4 + 0.005), F.r, F.z, F.r, F.w / 2 - 0.02, 8, near);
    ironWheel(a, s * (R.x + R.w / 2), R.r, R.z, R.r, R.w, 11, near);
    a.shine = G.paint;
    // The fork over the front roll, down each side to its axle.
    a.tube([V(s * (F.w / 2 + 0.05), F.r, F.z), V(s * (F.w / 2 + 0.05), F.r * 2 + 0.03, F.z), V(s * 0.3, F.r * 2 + 0.09, F.z), V(0, F.r * 2 + 0.1, F.z)], 0.045, near ? 8 : 4, GREEN);
    if (near) a.turn(V(s * (F.w / 2 + 0.05), F.r, F.z), V(s, 0, 0), [[0, 0.075], [0.04, 0.075], [0.05, 0.05], [0.07, 0.001]], 14, BRASS);
  }
  if (near) a.tube([V(-1.2, R.r, R.z), V(1.2, R.r, R.z)], 0.055, near ? 10 : 5, IRON);
  if (near) a.tube([V(-0.7, F.r, F.z), V(0.7, F.r, F.z)], 0.04, near ? 8 : 5, IRON);
  yield;
  // The boiler: lagged and banded, the smokebox before it with its door, the firebox behind.
  const at = (z: number) => V(0, B.y, z);
  a.shine = 0.3;
  a.turn(at(0), V(0, 0, 1), [[-1.62, B.r], [B.z1, B.r]], near ? 36 : 10, GREEN);
  a.shine = G.matt;
  a.turn(at(0), V(0, 0, 1), near
    ? [[B.z0 + 0.06, 0.001], [B.z0 + 0.02, 0.24], [B.z0 + 0.03, 0.29], [B.z0 + 0.06, 0.3], [B.z0 + 0.06, B.r + 0.02], [-1.62, B.r + 0.02], [-1.62, B.r]]
    : [[B.z0, 0.001], [B.z0 + 0.05, B.r + 0.02], [-1.62, B.r + 0.02]], near ? 36 : 10, BLACK);
  a.box(-0.24, 0.24, F.r * 2 + 0.03, B.y - 0.1, F.z - 0.22, F.z + 0.22, BLACK);
  if (near) {
    for (const z of [-1.6, -0.95, -0.3, 0.33]) {
      a.shine = 0.45;
      a.turn(at(z), V(0, 0, 1), [[-0.02, B.r], [-0.02, B.r + 0.007], [0.02, B.r + 0.007], [0.02, B.r]], 36, BRASS);
    }
    a.shine = 0.4;
    a.tube([V(-0.22, B.y, B.z0 + 0.015), V(0.1, B.y, B.z0 + 0.01)], 0.018, 6, IRON);
    a.turn(V(0, B.y, B.z0 + 0.02), V(0, 0, -1), [[0, 0.035], [0.05, 0.03], [0.06, 0.001]], 10, BRASS);
    a.tube([V(0, B.y, B.z0 - 0.03), V(0.07, B.y - 0.12, B.z0 - 0.03)], 0.01, 5, TREAD);
    for (let k = 0; k < 16; k++) a.turn(V(Math.cos(k * 0.3927) * 0.335, B.y + Math.sin(k * 0.3927) * 0.335, B.z0 + 0.06), V(0, 0, -1), [[0, 0.012], [0.01, 0.008], [0.012, 0.001]], 5, BLACK);
  }
  a.shine = 0.26;
  a.box(-0.42, 0.42, 0.72, B.y + 0.2, B.z1 - 0.02, 1.02, GREEN);
  a.turn(V(0, B.y + 0.02, 0), V(0, 0, 1), [[B.z1, 0.42], [1.02, 0.42], [1.02, 0.001]], near ? 28 : 8, GREEN);
  // The chimney with its brass cap, smoke having been at it.
  a.shine = G.matt;
  const c0 = B.y + B.r - 0.04;
  a.turn(V(0, 0, C.z), UP, [[c0, 0.19], [c0 + 0.09, 0.15], [c0 + 0.12, C.r], [C.h - 0.16, C.r + 0.015]], near ? 22 : 6, BLACK);
  a.shine = 0.46;
  a.turn(V(0, 0, C.z), UP, [[C.h - 0.16, C.r + 0.015], [C.h - 0.13, C.r + 0.045], [C.h - 0.06, C.r + 0.05], [C.h, C.r + 0.03], [C.h, C.r]], near ? 22 : 6, mix(BRASS, SOOT, 0.2));
  a.shine = G.matt;
  a.turn(V(0, 0, C.z), UP, [[C.h, C.r], [C.h - 0.12, C.r - 0.01], [C.h - 0.12, 0.001]], near ? 16 : 6, SOOT);
  yield;
  // The engine on top: the cylinder block, the valve chest, the slide, rod and crank, the flywheel, the governor.
  a.shine = 0.26;
  const top = B.y + B.r;
  a.box(-0.17, 0.17, top - 0.06, top + 0.16, -1.42, -0.98, GREEN);
  a.turn(V(0, top + 0.12, -1.44), V(0, 0, 1), [[0, 0.001], [0, 0.14], [0.48, 0.14], [0.48, 0.001]], near ? 20 : 7, GREEN);
  a.shine = G.paint;
  a.tube([V(W.x - 0.12, W.y, W.z), V(0.62, W.y, W.z)], 0.035, near ? 8 : 4, TREAD);
  for (const s of [-1, 1]) a.box(s * 0.36 - 0.025, s * 0.36 + 0.025, top - 0.16, W.y + 0.07, W.z - 0.12, W.z + 0.12, GREEN);
  const fw = V(W.x, W.y, W.z);
  a.shine = 0.44;
  a.turn(fw, V(1, 0, 0), [[-0.07, W.r], [0.07, W.r]], near ? 44 : 10, TREAD);
  a.shine = G.paint;
  a.turn(fw, V(1, 0, 0), [[0.07, W.r], [0.07, W.r - 0.06], [-0.07, W.r - 0.06], [-0.07, W.r]], near ? 44 : 10, RED);
  if (near) {
    for (let k = 0; k < 6; k++) {
      const t = (k / 6) * Math.PI * 2 + 0.2;
      a.tube([fw, fw.clone().add(V(0, Math.cos(t) * (W.r - 0.05), Math.sin(t) * (W.r - 0.05)))], [0.045, 0.028], 7, RED);
    }
    a.turn(fw, V(1, 0, 0), [[-0.1, 0.001], [-0.1, 0.075], [0.1, 0.075], [0.1, 0.001]], 14, RED);
    // The motion: bright steel.
    a.shine = 0.5;
    const pin = V(0, W.y + 0.12, W.z + 0.05);
    a.tube([V(0, top + 0.12, -0.97), V(0, top + 0.12, -0.62)], 0.02, 8, TREAD);
    a.box(-0.06, 0.06, top + 0.08, top + 0.16, -0.68, -0.58, TREAD);
    a.tube([V(0, top + 0.12, -0.63), pin], [0.022, 0.032], 8, TREAD);
    a.box(-0.1, -0.05, W.y - 0.13, W.y + 0.17, W.z - 0.06, W.z + 0.1, RED);
    a.box(0.05, 0.1, W.y - 0.13, W.y + 0.17, W.z - 0.06, W.z + 0.1, RED);
    a.tube([V(0.13, top + 0.08, -0.98), V(0.15, W.y - 0.02, W.z)], 0.013, 6, TREAD);
    for (const y of [top + 0.05, top + 0.19]) a.tube([V(0, y, -0.98), V(0, y, -0.42)], 0.011, 5, TREAD);
    // The governor's two balls on their spindle; the safety valve and whistle in brass.
    a.shine = 0.48;
    a.tube([V(0.1, top + 0.24, -1.2), V(0.1, top + 0.48, -1.2)], 0.012, 6, BRASS);
    for (const s of [-1, 1]) {
      a.tube([V(0.1, top + 0.47, -1.2), V(0.1, top + 0.39, -1.2 + s * 0.09)], 0.008, 5, BRASS);
      a.turn(V(0.1, top + 0.345, -1.2 + s * 0.095), UP, [[0, 0.001], [0.01, 0.024], [0.03, 0.034], [0.05, 0.024], [0.06, 0.001]], 10, BRASS);
    }
    a.turn(V(-0.07, top + 0.22, -1.22), UP, [[0, 0.05], [0.12, 0.045], [0.13, 0.055], [0.2, 0.05], [0.2, 0.001]], 12, BRASS);
    a.turn(V(-0.05, top + 0.24, -1.05), UP, [[0, 0.02], [0.08, 0.02], [0.09, 0.032], [0.2, 0.032], [0.22, 0.001]], 10, BRASS);
    // The spur gears down the right side to the driving wheel.
    a.shine = G.matt;
    for (const [y, z, r] of [[W.y, W.z, 0.15], [1.5, 0.42, 0.34], [1.16, 0.82, 0.22]] as const) {
      const g = V(0.54, y, z);
      a.turn(g, V(1, 0, 0), [[-0.04, 0.001], [-0.04, r], [0.04, r], [0.04, r - 0.05], [0.015, r - 0.06], [0.015, 0.08], [0.05, 0.07], [0.05, 0.001]], 28, IRON);
      const n = Math.round(r * 90);
      for (let k = 0; k < n; k++) turnedBox(a, g.clone().add(V(0, Math.cos((k / n) * 6.2832) * (r + 0.01), Math.sin((k / n) * 6.2832) * (r + 0.01))), [0.075, 0.03, 0.022], (k / n) * 6.2832, 0, 0, IRON);
    }
  }
  // The footplate, the horn plates, the bunker with its coal and tank; its boards; the drawbar.
  a.shine = G.paint;
  for (const s of [-1, 1]) a.box(s * 0.5 - 0.02, s * 0.5 + 0.02, 0.55, B.y + 0.1, 0.62, K.z0 + 0.04, GREEN);
  a.box(-0.52, 0.52, 0.52, 0.58, 0.95, K.z0 + 0.02, IRON);
  a.box(-K.half, K.half, 0.55, 0.98, K.z0, K.z1, GREEN);
  for (const s of [-1, 1]) a.box(s * K.half - (s > 0 ? 0.03 : 0), s * K.half + (s > 0 ? 0 : 0.03), 0.98, K.y, K.z0, K.z1, GREEN);
  a.box(-K.half, K.half, 0.98, K.y, K.z1 - 0.03, K.z1, GREEN);
  a.box(-K.half + 0.02, K.half - 0.02, 0.98, K.y - 0.14, K.z0 + 0.06, K.z1 - 0.03, COAL);
  if (near) {
    a.tube([V(-K.half, K.y, K.z0), V(-K.half, K.y, K.z1), V(K.half, K.y, K.z1), V(K.half, K.y, K.z0)], 0.02, 6, BRASS);
    a.shine = 0.3;
    for (let k = 0; k < 26; k++) turnedBox(a, V(speck(k, 1, 1) * 0.48, K.y - 0.13 + 0.04 * speck(k, 2, 1), (K.z0 + K.z1) / 2 + speck(k, 3, 1) * 0.28), [0.13, 0.09, 0.11], k, k * 1.7, k * 0.6, COAL);
    // The steering: a wheel, its column, the worm, a chain to each side of the fork.
    a.shine = G.paint;
    const hub = V(-0.3, 1.98, 1.28);
    a.tube(Array.from({ length: 21 }, (_, k) => hub.clone().add(V(Math.cos((k / 20) * 6.2832) * 0.2, Math.sin((k / 20) * 6.2832) * 0.19, Math.sin((k / 20) * 6.2832) * 0.07))), 0.013, 6, IRON);
    for (let k = 0; k < 4; k++) a.tube([hub, hub.clone().add(V(Math.cos(k * 1.5708) * 0.2, Math.sin(k * 1.5708) * 0.19, Math.sin(k * 1.5708) * 0.07))], 0.009, 4, IRON);
    a.tube([hub, V(-0.3, 1.32, 0.3), V(-0.3, 0.94, -0.2)], 0.016, 6, IRON);
    a.tube([V(-0.5, 0.92, -0.2), V(0.5, 0.92, -0.2)], 0.05, 9, IRON);
    for (const s of [-1, 1]) {
      const chain = hanging(V(s * 0.45, 0.92, -0.2), V(s * 0.62, F.r * 2 + 0.03, F.z + 0.05), 0.03, 26);
      for (let k = 0; k + 1 < chain.length; k++) {
        const m = chain[k]!.clone().lerp(chain[k + 1]!, 0.5);
        turnedBox(a, m, k % 2 ? [0.028, 0.009, 0.082] : [0.009, 0.028, 0.082], 0, -s * 0.09, 0, IRON);
      }
    }
    // The regulator and reverse, the gauge, the firehole's door ajar on the fire.
    a.tube([V(0.28, B.y + 0.1, 1.03), V(0.28, B.y + 0.5, 1.2)], 0.012, 6, TREAD);
    a.shine = 0.48;
    a.turn(V(0.05, B.y + 0.34, 1.02), V(0, 0, 1), [[0, 0.085], [0.04, 0.085], [0.045, 0.07]], 18, BRASS);
    a.turn(V(0.05, B.y + 0.34, 1.055), V(0, 0, 1), [[0, 0.072], [0.001, 0.001]], 16, CREAM);
    a.turn(V(-0.17, B.y + 0.12, 1.06), UP, [[0, 0.012], [0.26, 0.012]], 7, hex(0xcfe0de));
    a.shine = G.matt;
    a.box(-0.13, 0.13, 1.0, 1.2, 1.018, 1.03, EMBER);
    a.box(0.14, 0.17, 0.98, 1.22, 1.02, 1.24, BLACK);
  }
  // The canopy on its four posts: a boarded roof, curved a little, its valance lettered.
  a.shine = G.paint;
  for (const s of [-1, 1]) for (const z of [T.z0 + 0.2, T.z1 - 0.12]) a.tube([V(s * (z < 0 ? 0.33 : 0.6), z < 0 ? B.y : K.y - 0.5, z), V(s * 0.92, z < 0 ? B.y + 0.32 : K.y + 0.1, z), V(s * 0.95, T.y, z)], 0.024, near ? 7 : 4, IRON);
  const cuts = near ? 10 : 3;
  for (let k = 0; k < cuts; k++) {
    const x = (i: number) => -T.half + (i * 2 * T.half) / cuts;
    const y = (i: number, d: number) => T.y + d + 0.07 * (1 - (x(i) / T.half) ** 2);
    const [x0, x1] = [x(k), x(k + 1)];
    a.flat([V(x0, y(k, 0.02), T.z0), V(x1, y(k + 1, 0.02), T.z0), V(x1, y(k + 1, 0.02), T.z1), V(x0, y(k, 0.02), T.z1)], V(((x0 + x1) / 2) * 0.12, 1, 0).normalize(), mix(CREAM, SOOT, 0.2 + 0.05 * speck(k, 1, 3)));
    a.flat([V(x0, y(k, 0), T.z0), V(x1, y(k + 1, 0), T.z0), V(x1, y(k + 1, 0), T.z1), V(x0, y(k, 0), T.z1)], V(0, -1, 0), mix(WOOD, SOOT, 0.3));
    for (const [z, n] of [[T.z0, -1], [T.z1, 1]] as const) a.flat([V(x0, T.y - 0.05, z), V(x1, T.y - 0.05, z), V(x1, y(k + 1, 0.02), z), V(x0, y(k, 0.02), z)], V(0, 0, n), GREEN);
  }
  const zm = (T.z0 + T.z1) / 2;
  for (const s of [-1, 1]) {
    const v = new Airframe();
    v.shine = G.paint;
    v.flat([V(0, -0.15, T.z0 - zm), V(0, -0.15, T.z1 - zm), V(0, 0.03, T.z1 - zm), V(0, 0.03, T.z0 - zm)], V(s, 0, 0), GREEN);
    if (near) word(v, sideFrame(s, -0.06, 0), 'COUNTY ROADS 3', 0.12, CREAM, 0.17);
    v.flat([V(-s * 0.02, -0.15, T.z0 - zm), V(-s * 0.02, -0.15, T.z1 - zm), V(-s * 0.02, 0.03, T.z1 - zm), V(-s * 0.02, 0.03, T.z0 - zm)], V(-s, 0, 0), mix(GREEN, SOOT, 0.4));
    place(a, v, new THREE.Matrix4().makeTranslation(s * T.half, T.y + 0.005, zm));
  }
  if (near) for (const s of [-1, 1]) {
    a.shine = 0.44;
    a.turn(V(s * 0.3, B.y + 0.12, B.z0 + 0.02), V(0, 0, -1), [[0, 0.06], [0.1, 0.075], [0.11, 0.06]], 14, BRASS);
    a.shine = G.glass;
    a.turn(V(s * 0.3, B.y + 0.12, B.z0 - 0.085), V(0, 0, -1), [[0, 0.06], [0.012, 0.001]], 12, hex(0xd8d6c4));
  }
  yield;
  // The new tar before the roll, and what has been rolled of it.
  a.shine = 0.06;
  const strip = near ? 10 : 3;
  const y = (x: number, z: number, d: number) => V(x, ground(x, z) + d, z);
  for (let k = 0; k < strip; k++) {
    const [za, zb] = [-5.3 + (k * 4.6) / strip, -5.3 + ((k + 1) * 4.6) / strip];
    const edge = (z: number, s: number) => s * 1.12 + (near ? 0.05 * Math.sin(z * 7 + s) : 0);
    for (const [xa, xb] of [[-1, 0], [0, 1]] as const) a.flat([y(xa * -edge(za, -1), za, 0.03), y(xb * edge(za, 1), za, 0.03), y(xb * edge(zb, 1), zb, 0.03), y(xa * -edge(zb, -1), zb, 0.03)], UP, mix(TAR, GREY, 0.05 + 0.03 * speck(k, xa, 2)));
  }
  if (near) {
    // (enrich3) The raker's rake, its head on the new tar and its shaft through his hands: drawn from the head, and drawn
    // to and fro (alive.ts).
    const [hx, hz] = [RAKER.x + RAKER.reach, RAKER.z];
    const r = new Airframe();
    r.shine = G.matt;
    r.tube([V(0, 0.05, 0), V(-RAKER.reach + 0.42, 0.98 - (ground(hx, hz) - ground(RAKER.x, RAKER.z)), 0), V(-RAKER.reach - 0.02, 1.24, 0)], 0.015, 6, WOOD);
    r.box(-0.02, 0.02, 0.02, 0.055, -0.24, 0.24, TAR);
    for (let k = 0; k < 9; k++) r.box(-0.012, 0.012, 0, 0.03, -0.23 + k * 0.0565, -0.215 + k * 0.0565, IRON);
    piece(a, 'rake', r, new THREE.Matrix4().makeTranslation(hx, ground(hx, hz) + 0.03, hz));
  }
  // The tar boiler: a tank on iron wheels over its fire, a pump, a chimney, and the black down its side.
  const A = TAR_BOILER;
  const ga = ground(A.x, A.z);
  const t = new Airframe();
  t.shine = G.varnish;
  t.loft([{ z: -A.l / 2, w: A.w / 2 - 0.03, y0: 0.48, y1: A.y - 0.05, n: 3 }, { z: -A.l / 2 + 0.05, w: A.w / 2, y0: 0.42, y1: A.y, n: 3.2 }, { z: A.l / 2 - 0.05, w: A.w / 2, y0: 0.42, y1: A.y, n: 3.2 }, { z: A.l / 2, w: A.w / 2 - 0.03, y0: 0.48, y1: A.y - 0.05, n: 3 }], near ? 28 : 8, near ? 4 : 1, (p) => mix(TAR, RUST, Math.max(0, 0.12 + 0.12 * Math.sin(p.z * 9 + p.y * 7)) * (p.y > 0.7 ? 1 : 0.3)));
  t.shine = G.matt;
  t.box(-A.w / 2 + 0.06, A.w / 2 - 0.06, 0.2, 0.46, -A.l / 2 + 0.1, A.l / 2 - 0.1, SOOT);
  t.box(-0.16, 0.16, 0.24, 0.42, A.l / 2 - 0.1, A.l / 2 - 0.09, EMBER);
  t.turn(V(0.22, 0, -0.5), UP, [[A.y - 0.04, 0.09], [A.y + 0.05, 0.07], [A.chimney - 0.05, 0.07], [A.chimney - 0.05, 0.12], [A.chimney + 0.03, 0.001]], near ? 14 : 6, BLACK);
  if (near) t.turn(V(-0.1, A.y - 0.02, 0.25), UP, [[0, 0.2], [0.05, 0.2], [0.07, 0.17], [0.08, 0.001]], near ? 18 : 6, IRON);
  for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) t.turn(V(s * (A.w / 2 + 0.0), 0.2, z), V(s, 0, 0), [[-0.03, 0.17], [-0.03, 0.2], [0.03, 0.2], [0.03, 0.17], [0.0, 0.16], [0.0, 0.05], [0.05, 0.05], [0.05, 0.001]], near ? 18 : 5, IRON);
  if (near) {
    t.tube([V(-0.07, A.y + 0.05, 0.25), V(-0.07, A.y + 0.1, 0.25), V(0.03, A.y + 0.1, 0.25), V(0.03, A.y + 0.05, 0.25)].map((p) => p.add(V(-0.08, 0, 0))), 0.01, 5, TREAD);
    t.tube([V(-A.w / 2, 0.62, 0.3), V(-A.w / 2 - 0.12, 0.62, 0.3), V(-A.w / 2 - 0.15, 0.54, 0.3)], 0.025, 7, IRON);
    t.shine = 0.3;
    t.tube([V(-A.w / 2 - 0.15, 0.54, 0.3), V(-A.w / 2 - 0.15, 0.24, 0.3)], [0.014, 0.008], 6, TAR);
    t.turn(V(-A.w / 2 - 0.16, 0, 0.3), UP, [[0, 0.001], [0, 0.11], [0.24, 0.14], [0.24, 0.13], [0.2, 0.125], [0.2, 0.001]], 14, TAR);
    t.shine = G.matt;
    t.tube([V(0, 0.4, -A.l / 2 + 0.05), V(0, 0.42, -A.l / 2 - 0.35), V(0, 0.36, -A.l / 2 - 0.7)], 0.024, 6, IRON);
    // Two long rakes against it.
    for (const s of [0, 1]) t.tube([V(A.w / 2 + 0.24 + s * 0.06, 0.02, 0.1 + s * 0.3), V(A.w / 2 - 0.05, A.y + 0.26, 0.05 + s * 0.25)], 0.016, 6, WOOD);
  }
  place(a, t, new THREE.Matrix4().makeTranslation(A.x, ga, A.z));
  // The chippings: a heap, stones on it and about it, two shovels standing in it.
  const S = CHIPPINGS;
  a.shine = G.matt;
  const [hr, ht] = near ? [7, 28] : [2, 8];
  const heap = (i: number, k: number) => {
    const u = (k / ht) * Math.PI * 2;
    const q = i / hr;
    const rr = S.r * (1 - q) * (1 + 0.09 * Math.sin(u * 3 + 1) + 0.05 * Math.sin(u * 5));
    const [x, z] = [S.x + Math.cos(u) * rr, S.z + Math.sin(u) * rr];
    return V(x, ground(x, z) - 0.04 + S.h * (1 - (1 - q) ** 1.5) * (1 + (near && i < hr ? 0.05 * speck(i, k % ht, 1) : 0)), z);
  };
  const rows = Array.from({ length: hr + 1 }, (_, i) => Array.from({ length: ht }, (_, k) => heap(i, k)));
  a.sheet(rows, true, (p) => mix(STONE, BLACK, 0.12 + 0.16 * Math.abs(speck(p.x * 3, p.y * 3, p.z * 3))), () => V(S.x, ground(S.x, S.z) - 0.4, S.z));
  if (near) {
    for (let k = 0; k < 70; k++) {
      const u = k * 2.4;
      const rr = S.r * (0.15 + 1.0 * ((k * 0.618) % 1));
      const [x, z] = [S.x + Math.cos(u) * rr, S.z + Math.sin(u) * rr];
      const q = Math.max(0, 1 - rr / S.r);
      turnedBox(a, V(x, ground(x, z) - 0.02 + S.h * (1 - (1 - q) ** 1.5) + 0.03, z), [0.06, 0.045, 0.05], k, k * 2, k * 3, mix(STONE, BLACK, 0.2 + 0.2 * speck(k, 4, 4)));
    }
    for (const [dx, dz, lx, lz] of [[0.25, 0.1, 0.22, 0.05], [-0.3, 0.25, -0.12, 0.2]] as const) {
      const p = V(S.x + dx, ground(S.x, S.z) + S.h * 0.62, S.z + dz);
      const q = p.clone().add(V(lx, 0.86, lz));
      a.tube([p, q], 0.017, 6, WOOD);
      a.tube([q.clone().add(V(-0.06, 0.05, 0)), q.clone().add(V(0.06, 0.05, 0))], 0.015, 6, WOOD);
      for (const s of [-1, 1]) a.tube([q, q.clone().add(V(s * 0.06, 0.05, 0))], 0.011, 5, WOOD);
    }
  }
  yield;
  // The watchman's hut, open to the fire: tarred boards, a felted roof, a bench, a coat on a nail, his flask.
  const H = WATCH_HUT;
  const gh = ground(H.x, H.z);
  const hut = new Airframe();
  hut.shine = G.matt;
  const [w, l2] = [H.half, H.l / 2];
  const n = near ? 7 : 1;
  const board = (k: number, j: number) => mix(mix(GREEN, GREY, 0.35), SOOT, 0.2 + 0.18 * speck(k, j, 8));
  for (let k = 0; k < n; k++) {
    const [x0, x1] = [-w + (k * 2 * w) / n, -w + ((k + 1) * 2 * w) / n - (near ? 0.006 : 0)];
    for (const s of [-1, 1]) hut.box(x0, x1, -0.05, H.h, s > 0 ? l2 - 0.05 : -l2, s > 0 ? l2 : -l2 + 0.05, board(k, s));
    const [z0, z1] = [-l2 + (k * 2 * l2) / n, -l2 + ((k + 1) * 2 * l2) / n - (near ? 0.006 : 0)];
    hut.box(w - 0.05, w, -0.05, H.h, z0, z1, board(k, 5));
  }
  hut.box(-w - 0.08, w + 0.08, H.h, H.h + 0.035, -l2 - 0.08, l2 + 0.08, SOOT);
  for (const s of [-1, 1]) hut.flat([V(-w - 0.08, H.h + 0.035, s * (l2 + 0.08)), V(w + 0.08, H.h + 0.035, s * (l2 + 0.08)), V(w + 0.08, H.h + 0.1, 0), V(-w - 0.08, H.h + 0.1, 0)], V(0, 1, s * 0.1).normalize(), mix(SOOT, GREY, 0.2));
  for (const s of [-1, 1]) hut.flat([V(s * (w + 0.08), H.h + 0.035, -l2 - 0.08), V(s * (w + 0.08), H.h + 0.035, l2 + 0.08), V(s * (w + 0.08), H.h + 0.1, 0)], V(s, 0, 0), GREEN);
  hut.box(0.1, w - 0.05, 0.4, 0.45, -l2 + 0.05, l2 - 0.05, WOOD);
  hut.box(0.1, 0.14, 0, 0.4, -l2 + 0.05, l2 - 0.05, mix(WOOD, SOOT, 0.35));
  if (near) {
    hut.shine = G.matt;
    hut.box(w - 0.09, w - 0.05, 1.5, 1.54, -0.42, 0.42, WOOD);
    hut.tube([V(w - 0.09, 1.52, 0.3), V(w - 0.13, 1.3, 0.3), V(w - 0.12, 0.82, 0.3)], [0.03, 0.1, 0.13], 8, hex(0x3a3a34));
    hut.shine = 0.3;
    hut.turn(V(0.24, 0.45, -0.38), UP, [[0, 0.042], [0.2, 0.042], [0.21, 0.03], [0.27, 0.03], [0.27, 0.001]], 12, hex(0x35566b));
    hut.shine = G.matt;
    hut.box(0.2, 0.42, 0.45, 0.46, 0.28, 0.42, CREAM);
    const sign = new Airframe();
    sign.shine = G.paint;
    sign.flat([V(-0.44, -0.11, 0), V(0.44, -0.11, 0), V(0.44, 0.11, 0), V(-0.44, 0.11, 0)], V(0, 0, -1), CREAM);
    word(sign, { at: V(0, 0, 0), u: V(-1, 0, 0), v: UP }, 'WATCHMAN', 0.12, BLACK, 0.17);
    place(hut, sign, new THREE.Matrix4().makeTranslation(0, 1.62, -l2 - 0.008));
  }
  place(a, hut, new THREE.Matrix4().makeTranslation(H.x, gh, H.z));
  // The brazier: a pierced drum on bricks, the coke alight in it, a kettle on the bars.
  const Z = BRAZIER;
  const gz = ground(Z.x, Z.z);
  a.shine = G.matt;
  a.turn(V(Z.x, gz, Z.z), UP, [[0.12, 0.001], [0.12, Z.r - 0.02], [0.14, Z.r], [0.62, Z.r], [0.62, Z.r - 0.02], [0.54, Z.r - 0.03], [0.54, 0.001]], near ? 20 : 6, (t2) => (t2 < 0.55 && t2 > 0.5 ? EMBER : mix(RUST, SOOT, 0.45)));
  for (let k = 0; k < (near ? 3 : 0); k++) {
    const u = k * 2.094;
    a.box(Z.x + Math.cos(u) * 0.15 - 0.06, Z.x + Math.cos(u) * 0.15 + 0.06, gz - 0.02, gz + 0.12, Z.z + Math.sin(u) * 0.15 - 0.05, Z.z + Math.sin(u) * 0.15 + 0.05, RUST);
  }
  if (near) {
    for (let r2 = 0; r2 < 3; r2++) for (let k = 0; k < 9; k++) {
      const u = (k + r2 * 0.5) * 0.698;
      a.turn(V(Z.x + Math.cos(u) * (Z.r - 0.001), gz + 0.22 + r2 * 0.13, Z.z + Math.sin(u) * (Z.r - 0.001)), V(Math.cos(u), 0, Math.sin(u)), [[0, 0.028], [0.004, 0.026], [0.004, 0.001]], 7, mix(EMBER, RUST, 0.15 * r2));
    }
    for (let k = 0; k < 18; k++) turnedBox(a, V(Z.x + Math.cos(k * 2.4) * 0.17 * Math.sqrt(k / 18), gz + 0.55, Z.z + Math.sin(k * 2.4) * 0.17 * Math.sqrt(k / 18)), [0.07, 0.05, 0.06], k, k * 2, 0, k % 3 ? mix(EMBER, SOOT, 0.35) : SOOT);
    for (const d of [-0.07, 0.07]) a.tube([V(Z.x - 0.27, gz + 0.63, Z.z + d), V(Z.x + 0.27, gz + 0.63, Z.z + d)], 0.009, 4, IRON);
    const kt = V(Z.x, gz + 0.64, Z.z);
    a.shine = 0.34;
    a.turn(kt, UP, [[0, 0.001], [0, 0.1], [0.03, 0.115], [0.1, 0.1], [0.14, 0.06], [0.15, 0.06], [0.16, 0.02], [0.18, 0.02], [0.19, 0.001]], 16, mix(IRON, SOOT, 0.4));
    a.tube([kt.clone().add(V(0.09, 0.05, 0)), kt.clone().add(V(0.17, 0.09, 0)), kt.clone().add(V(0.2, 0.14, 0))], [0.028, 0.018, 0.013], 7, mix(IRON, SOOT, 0.4));
    a.tube([kt.clone().add(V(-0.08, 0.11, 0)), kt.clone().add(V(-0.06, 0.24, 0)), kt.clone().add(V(0.06, 0.24, 0)), kt.clone().add(V(0.08, 0.11, 0))], 0.009, 5, IRON);
  }
  // The rail: red and white poles end to end on trestles, a lamp at each, a board hung from the middle.
  const Q = GANG_RAIL;
  const bays = 4;
  const zq = (i: number) => Q.z0 + ((Q.z1 - Q.z0) * i) / bays;
  for (let i = 0; i <= bays; i++) {
    const g = ground(Q.x, zq(i));
    a.shine = G.paint;
    for (const s of [-1, 1]) a.tube([V(Q.x + s * 0.24, g, zq(i)), V(Q.x - s * 0.05, g + Q.h + 0.06, zq(i))], 0.024, near ? 6 : 3, CREAM);
    if (near) roadLamp(a, Q.x, g + Q.h - 0.02, zq(i) + (i === bays ? -0.13 : 0.13));
    else a.box(Q.x - 0.06, Q.x + 0.06, g + Q.h - 0.02, g + Q.h + 0.22, zq(i) + (i === bays ? -0.19 : 0.07), zq(i) + (i === bays ? -0.07 : 0.19), LAMP);
    if (i === bays) break;
    const parts = near ? 6 : 1;
    const g2 = ground(Q.x, zq(i + 1));
    for (let k = 0; k < parts; k++) {
      const p = (u: number) => V(Q.x, g + (g2 - g) * u + Q.h - 0.05, zq(i) + (zq(i + 1) - zq(i)) * u);
      a.tube([p(k / parts), p((k + 1) / parts)], 0.036, near ? 8 : 4, k % 2 ? CREAM : LAMP);
    }
  }
  const zb = zq(2) + (zq(3) - zq(2)) * 0.5;
  const v = new Airframe();
  v.shine = G.paint;
  v.box(-0.01, 0.01, -0.17, 0.17, -0.52, 0.52, LAMP);
  // Lettered on its two faces: each word laid on its own skin, so that neither shows through the other's.
  if (near) for (const s of [-1, 1]) {
    const f = new Airframe();
    f.shine = G.paint;
    f.flat([V(0, -0.15, -0.5), V(0, -0.15, 0.5), V(0, 0.15, 0.5), V(0, 0.15, -0.5)], V(s, 0, 0), LAMP);
    word(f, sideFrame(s, 0, 0), 'ROAD UP', 0.2, CREAM, 0.17);
    place(v, f, new THREE.Matrix4().makeTranslation(s * 0.012, 0, 0));
  }
  place(a, v, new THREE.Matrix4().makeTranslation(Q.x, ground(Q.x, zb) + Q.h - 0.24, zb));
  return a;
}
