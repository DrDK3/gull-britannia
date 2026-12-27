/**
 * Gull Britannia (agent enrich, O-98): the salmon netsmen's boat and their beach (docs/1967/additions.md B1): a clinker
 * rowing boat of the river, tarred below and painted above, her oars out, the seine going over her stern in a curve of
 * corks to a rope in a man's hands; ashore, the rope down the shingle, two withy baskets and what is in the first of
 * them. The men are the street's people (src/gull/game/additions67.ts ADDITION_FOLK). What is solid: the boat, the
 * baskets. Frames: the boat's from her waterline, the beach's from the hauling man's feet, on the ground as drawn.
 */
import * as THREE from 'three';
import { NET_BASKETS, NET_BEACH, NET_BOAT, NET_HAULER, netAt } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { G, V, floor, hanging, hex, lines, mix, piece, planks, rail, shift, speck, transom, type GroundIn } from './kit67';

const TAR = hex(0x1d1a18);
const PAINT = hex(0x2f6f78);
const CREAM = hex(0xd9cfae);
const WOOD = hex(0x8a6238);
const PALE = hex(0xb08a58);
const NET = hex(0x4a3524);
const CORK = hex(0xc79a5e);
const ROPE = hex(0x9c8358);
const DARK = hex(0x14110f);

export function* netBoat(near: boolean): Generator<unknown, Airframe> {
  const a = new Airframe();
  const { length: L, beam: B, floor: F, rail: S } = NET_BOAT;
  const h = lines({ L, B, sheer: S, bow: 0.26, stern: 0.1, draft: 0.24, transom: 0.66, bilge: 0.36, fine: 0.7, rake: 0.3 });
  const strakes = near ? 7 : 3;
  const grain = (c: RGB, p: THREE.Vector3, k = 0.12) => mix(c, DARK, k * (0.6 + 0.6 * speck(Math.round(p.x * 5), Math.round(p.y * 9), Math.round(p.z * 1.4))));
  a.shine = G.paint;
  planks(a, h, strakes, near ? 20 : 8, near ? 0.014 : 0, (k, p) => grain(k < strakes * 0.45 ? TAR : k === strakes - 1 ? CREAM : PAINT, p));
  transom(a, h, PAINT);
  yield;
  a.shine = G.varnish;
  planks(a, h, near ? 6 : 1, near ? 18 : 8, 0, (_k, p) => grain(WOOD, p, 0.25), 0.03);
  transom(a, h, WOOD, 0.03);
  floor(a, h, F, 0.14, 0.98, near ? 7 : 3, 0.05, (x, z) => grain(PALE, V(x, 0, z), 0.3), near ? 6 : 1);
  // The gunwale, the ribs, the thwarts on their risings, the breasthook, the knees.
  rail(a, h, 1, 0.032, near ? 22 : 8, PALE);
  const at = (z: number) => (z + L / 2) / L;
  const wide = (z: number, y: number) => {
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2;
      if (h.at(at(z), m).y < y) lo = m;
      else hi = m;
    }
    return h.at(at(z), hi).x - 0.03;
  };
  for (const z of [-1.25, -0.02, 1.62]) a.box(-wide(z, F + 0.4), wide(z, F + 0.4), F + 0.385, F + 0.42, z - 0.12, z + 0.12, PALE);
  if (near) {
    for (let z = -1.7; z < 2.3; z += 0.36) for (const s of [1, -1]) a.tube(Array.from({ length: 7 }, (_, k) => h.at(at(z), 0.12 + (k / 6) * 0.86, 0.035)).map((p) => V(p.x * s, p.y, p.z)), 0.014, 4, WOOD);
    const stem = h.at(0.012, 1);
    a.flat([V(0, stem.y + 0.01, stem.z + 0.02), V(-0.24, stem.y - 0.03, stem.z + 0.45), V(0.24, stem.y - 0.03, stem.z + 0.45)], V(0, 1, 0), PALE);
    a.tube([0.05, 0.35, 0.7, 1.05].map((s) => h.at(0.001, s).setX(0).add(V(0, 0, -0.01))), 0.03, 6, WOOD);
  }
  yield;
  // The oars, out: the blades just in the water, the grips in the rower's hands.
  for (const s of [1, -1]) {
    const lock = V(s * (h.half(at(0.28)) - 0.01), S + 0.06, 0.3);
    const grip = V(s * 0.13, F + 0.74, 0.55);
    const out = lock.clone().sub(grip).normalize();
    const tip = lock.clone().addScaledVector(out, 1.75);
    tip.y = Math.max(-0.02, tip.y - 0.12);
    a.shine = G.varnish;
    a.tube([grip, lock, tip], [0.018, 0.026, 0.02], 7, PALE);
    const on = tip.clone().sub(lock).normalize();
    const blade = tip.clone().addScaledVector(on, 0.62);
    a.foil([{ le: tip.clone().add(V(0, 0.03, -0.03)), te: tip.clone().add(V(0, -0.03, 0.03)), t: 0.03 }, { le: blade.clone().add(V(0, 0.075, 0)), te: blade.clone().add(V(0, -0.075, 0)), t: 0.014 }], V(0, 0, 1), (p) => (p.distanceTo(blade) < 0.2 ? CREAM : PALE), 'thin');
    if (near) {
      a.shine = G.metal;
      for (const d of [-0.035, 0.035]) a.tube([lock.clone().add(V(0, -0.1, d)), lock.clone().add(V(0, 0.05, d))], 0.009, 5, hex(0x5a4f45));
    }
  }
  // The seine: a heap flaked down in the stern, the end of it going out over the transom, and the corks.
  a.shine = G.matt;
  const heap: THREE.Vector3[][] = [];
  const [ni, nk] = near ? [9, 14] : [3, 6];
  for (let i = 0; i <= ni; i++) {
    const r = Math.cos((i / ni) * Math.PI * 0.5);
    heap.push(Array.from({ length: nk }, (_, k) => {
      const t = (k / nk) * Math.PI * 2;
      const bump = 1 + 0.09 * speck(i, k, 3);
      const low = 0.5 + 0.5 * Math.min(1, i / ni / 0.35);
      return V(Math.cos(t) * 0.5 * low * r * bump, F + 0.02 + Math.sin((i / ni) * Math.PI * 0.5) * 0.42 * bump, 1.86 + Math.sin(t) * 0.36 * low * r * bump);
    }));
  }
  a.sheet(heap, true, (p) => mix(NET, DARK, 0.3 + 0.28 * speck(p.x * 3, p.y * 4, p.z * 3)), () => V(0, F, 1.86));
  if (near) {
    for (let k = 0; k < 9; k++) {
      const t = k * 0.7;
      a.turn(V(Math.cos(t) * 0.32, F + 0.34 + 0.05 * speck(k, 1, 1), 1.86 + Math.sin(t) * 0.22), V(Math.cos(k), 0.2, Math.sin(k)), [[-0.05, 0.02], [-0.04, 0.045], [0.04, 0.045], [0.05, 0.02]], 7, CORK);
    }
    // The bight of net running out: strands from the heap over the transom to the water.
    for (let k = 0; k < 7; k++) {
      const x = -0.27 + k * 0.09;
      a.tube([V(x, F + 0.4, 1.95), V(x * 1.1, S + 0.13, L / 2 - 0.02), V(x * 0.8, S - 0.1, L / 2 + 0.16), V(x * 0.4, -0.06, L / 2 + 0.55)], 0.008, 3, NET);
    }
    for (let j = 0; j < 4; j++) a.tube([V(-0.28, S + 0.1 - j * 0.13, L / 2 + 0.04 + j * 0.09), V(0, S + 0.08 - j * 0.13, L / 2 + 0.06 + j * 0.09), V(0.28, S + 0.1 - j * 0.13, L / 2 + 0.04 + j * 0.09)], 0.006, 3, NET);
    a.box(-0.16, 0.16, F, F + 0.24, -1.72, -1.46, hex(0x6b6a60));
  }
  yield;
  const n = near ? 74 : 32;
  const line: THREE.Vector3[] = [V(0, S + 0.1, L / 2)];
  for (let i = 0; i <= n; i++) {
    const [x, z] = netAt(i / n);
    const [x2, z2] = netAt(Math.min(1, i / n + 0.01));
    line.push(V(x, 0.03, z));
    if (i === 0) continue;
    const [at, to] = near ? [V(0, 0, 0), new Airframe()] : [V(x, 0.035, z), a];
    to.shine = a.shine;
    to.turn(at, V(x2 - x || 1e-3, 0, z2 - z), [[-0.09, 0.03], [-0.075, 0.068], [0.075, 0.068], [0.09, 0.03]], near ? 8 : 4, mix(CORK, DARK, 0.1 + 0.14 * speck(i, 2, 5)));
    // (enrich3) Near to, each rides the water by itself (alive.ts).
    if (near) piece(a, `cork:${i}`, to, new THREE.Matrix4().makeTranslation(x, 0.035, z));
  }
  a.tube(line, 0.018, 4, ROPE);
  return a;
}

/** The beach. `ground`: the ground as drawn in this frame, from the hauling man's feet. */
export function* netBeach(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  a.shine = G.matt;
  const { x: hx, z: hz } = NET_HAULER;
  // The hauling rope: from his hands to the shingle, down it and out to the head rope's end under the water.
  const pts: THREE.Vector3[] = [V(hx + 0.42, ground(hx, hz) + 0.98, hz + 0.2), V(hx + 1.3, ground(hx, hz) + 0.5, hz + 0.4)];
  const steps = near ? 26 : 9;
  for (let i = 0; i <= steps; i++) {
    const [x, z] = netAt(1 - (i / steps) * 0.42);
    // The boat's frame is north of this one: north is starboard (+x) of both.
    const [bx, bz] = [x + NET_BOAT.n - NET_BEACH.n, z];
    if (bx < 1.5) continue;
    pts.push(V(bx, ground(bx, bz) + 0.025, bz));
  }
  a.tube(pts, 0.016, 5, ROPE);
  // The rest of the coil at his feet.
  for (let k = 0; k < (near ? 5 : 2); k++) {
    const r = 0.16 + k * 0.045;
    const ring = Array.from({ length: near ? 17 : 8 }, (_, i) => {
      const t = (i / (near ? 16 : 7)) * Math.PI * 2;
      const [x, z] = [-0.5 + Math.cos(t) * r, 0.35 + Math.sin(t) * r];
      return V(x, ground(x, z) + 0.02 + (4 - k) * 0.012, z);
    });
    a.tube(ring, 0.017, 4, ROPE);
  }
  a.tube(hanging(V(hx + 0.42, ground(hx, hz) + 0.98, hz + 0.2), V(-0.5, ground(-0.5, 0.35) + 0.05, 0.19), 0.12, 6), 0.016, 4, ROPE);
  // The withy baskets: woven, with their rims and handles; salmon in the first, on wet weed.
  for (const [i, [x, z]] of NET_BASKETS.entries()) {
    const y = ground(x, z);
    const seg = near ? 20 : 8;
    const rows = near ? 9 : 2;
    a.shine = G.paint;
    for (let r = 0; r < rows; r++) {
      const [y0, y1] = [(r / rows) * 0.34, ((r + 1) / rows) * 0.34];
      const [r0, r1] = [0.17 + y0 * 0.22, 0.17 + y1 * 0.22];
      a.turn(V(x, y, z), V(0, 1, 0), near ? [[y0, r0], [(y0 + y1) / 2, r0 + 0.014], [y1, r1]] : [[y0, r0], [y1, r1]], seg, mix(hex(0x8d6a3c), DARK, r % 2 ? 0.34 : 0.12));
    }
    a.turn(V(x, y, z), V(0, 1, 0), [[0.33, 0.27], [0.37, 0.255], [0.33, 0.235], [0.2, 0.22], [0.2, 0.001]], seg, mix(hex(0x8d6a3c), DARK, 0.3));
    for (const s of [1, -1]) a.tube(Array.from({ length: 7 }, (_, k) => V(x + s * 0.25, y + 0.34 + Math.sin((k / 6) * Math.PI) * 0.12, z - 0.1 + (k / 6) * 0.2)), 0.014, 5, hex(0x7a5a32));
    if (i === 0) {
      const fish = near ? 3 : 1;
      for (let f = 0; f < fish; f++) {
        const b = new Airframe();
        b.shine = 0.55;
        b.loft([{ z: -0.42, w: 0.012, y0: -0.015, y1: 0.015 }, { z: -0.34, w: 0.034, y0: -0.05, y1: 0.05 }, { z: -0.12, w: 0.052, y0: -0.082, y1: 0.08 }, { z: 0.1, w: 0.045, y0: -0.07, y1: 0.07 }, { z: 0.3, w: 0.018, y0: -0.028, y1: 0.028 }, { z: 0.35, w: 0.01, y0: -0.075, y1: 0.075 }, { z: 0.4, w: 0.004, y0: -0.095, y1: 0.095 }], near ? 10 : 6, near ? 2 : 1, (p) => (p.y > 0.025 ? hex(0x33444e) : hex(0xc6ccce)));
        const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.34 - f * 0.1, f * 1.1 - 0.5, 1.2)).setPosition(x + (f - 1) * 0.05, y + 0.32 + f * 0.035, z);
        // (enrich3) The one on top is a grilse, and may be gone (additionsPlay.ts).
        if (f === 2) piece(a, 'salmon', b, m.multiply(new THREE.Matrix4().makeScale(0.56, 0.62, 0.56)));
        else lay(a, b, m);
      }
    }
  }
  yield;
  if (near) {
    // A stone, and on it a jacket folded and the flask.
    const [sx, sz] = [-2.7, 1.5];
    const b = new Airframe();
    b.loft([{ z: -0.3, w: 0.06, y0: -0.12, y1: 0.04 }, { z: -0.12, w: 0.25, y0: -0.12, y1: 0.2 }, { z: 0.18, w: 0.21, y0: -0.12, y1: 0.18 }, { z: 0.33, w: 0.05, y0: -0.12, y1: 0.04 }], 9, 2, (p) => mix(hex(0x77736a), DARK, 0.15 + 0.15 * speck(p.x, p.y, p.z)));
    b.loft([{ z: -0.13, w: 0.15, y0: 0.17, y1: 0.21, n: 3 }, { z: -0.09, w: 0.19, y0: 0.16, y1: 0.27, n: 4 }, { z: 0.1, w: 0.18, y0: 0.16, y1: 0.26, n: 4 }, { z: 0.15, w: 0.15, y0: 0.17, y1: 0.21, n: 3 }], 12, 2, hex(0x3b4557));
    b.shine = G.metal;
    b.turn(V(-0.02, 0.27, 0), V(0, 1, 0), [[0, 0.042], [0.19, 0.042], [0.2, 0.03], [0.2, 0.034], [0.25, 0.034], [0.25, 0.001]], 10, hex(0x7f2b22));
    shift(a, b, sx, ground(sx, sz), sz);
  }
  return a;
}

/** `b` turned and moved by `m` and added to `a`. */
function lay(a: Airframe, b: Airframe, m: THREE.Matrix4): void {
  const n = new THREE.Matrix3().getNormalMatrix(m);
  const v = new THREE.Vector3();
  for (let i = 0; i < b.pos.length; i += 3) {
    v.fromArray(b.pos, i).applyMatrix4(m).toArray(b.pos, i);
    v.fromArray(b.nor, i).applyMatrix3(n).normalize().toArray(b.nor, i);
  }
  a.add(b);
}
