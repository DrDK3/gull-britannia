/**
 * Gull Britannia (agent enrich3, O-98): the public warning siren (docs/1967/additions-third.md A11): a motor between two
 * slotted drums on a galvanised pole, under a flat rain cover, with its cable, its switch box and climbing irons, and the
 * garrison's enamel plate, which nobody reads from above. Silent. From the plan's figures (SN): the head and the box are
 * solid and the pole is a post. Frame: the drums to either side (x), the box and the plate facing aft (+z).
 */
import * as THREE from 'three';
import { SN } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import { G, V, hex, mix, place, speck, type GroundIn } from './kit67';
import { word } from './lettering';

const ZINC = hex(0x8b9291);
const GREY = hex(0x5c6568);
const DARK = hex(0x17191a);
const RUST = hex(0x7a4a2c);
const WHITE = hex(0xeeeae0);
const RED = hex(0x9a2418);
const LIME = hex(0xd8d6cc);

export function* siren(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const [H, X] = [SN.head, SN.box];
  const seg = near ? 16 : 6;
  // The pole: a concrete foot, a thick lower length, a joint, a thinner upper one.
  a.shine = G.matt;
  if (near) a.box(-0.22, 0.22, ground(0, 0) - 0.1, 0.06, -0.22, 0.22, hex(0x8d897e));
  a.shine = 0.3;
  a.turn(V(0, 0, 0), V(0, 1, 0), near ? [[0, SN.r], [2.9, SN.r], [2.92, SN.r + 0.018], [3.02, SN.r + 0.018], [3.06, SN.r - 0.02], [H.y0, SN.r - 0.02]] : [[0, SN.r], [H.y0, SN.r - 0.02]], seg, (y) => mix(ZINC, RUST, near ? Math.max(0, 0.35 - y * 0.6) + 0.06 * Math.abs(speck(Math.round(y * 9), 1, 2)) : 0.05));
  yield;
  // The head: a cradle, the motor's ribbed barrel, a slotted drum each side, end plates; the cover on four legs.
  const yc = (H.y0 + H.y1) / 2 - 0.02;
  a.shine = G.paint;
  a.box(-H.half + 0.06, H.half - 0.06, H.y0 - 0.02, H.y0 + 0.03, -0.09, 0.09, GREY);
  a.turn(V(0, yc, 0), V(1, 0, 0), near ? [[-0.2, 0.001], [-0.2, 0.12], [-0.17, 0.14], [0.17, 0.14], [0.2, 0.12], [0.2, 0.001]] : [[-0.56, 0.001], [-0.56, 0.2], [0.56, 0.2], [0.56, 0.001]], near ? 20 : 7, GREY);
  for (const s of [-1, 1]) {
    if (!near) continue;
    const ax = V(s, 0, 0);
    a.turn(V(0, yc, 0), ax, [[0.2, 0.06], [0.24, 0.06]], 12, DARK);
    // The rotor's dark within the drum; the drum's two rims; the slats between its ports.
    a.shine = G.matt;
    a.turn(V(0, yc, 0), ax, [[0.25, 0.001], [0.25, 0.16], [0.52, 0.16], [0.52, 0.001]], 18, DARK);
    a.shine = G.paint;
    for (const [p, q] of [[0.24, 0.29], [0.385, 0.405], [0.5, 0.56]] as const) a.turn(V(0, yc, 0), ax, [[p, 0.15], [p, 0.212], [q, 0.212], [q, 0.15]], 24, mix(ZINC, GREY, 0.45));
    a.turn(V(0, yc, 0), ax, [[0.56, 0.19], [0.575, 0.17], [0.58, 0.05], [0.6, 0.04], [0.6, 0.001]], 20, GREY);
    const ports = s > 0 ? 12 : 10;
    for (let k = 0; k < ports; k++) {
      const u = ((k + 0.5) / ports) * Math.PI * 2;
      const b = new Airframe();
      b.shine = G.paint;
      b.box(-0.0, 0.24, 0.165, 0.208, -0.026, 0.026, mix(ZINC, GREY, 0.45));
      place(a, b, new THREE.Matrix4().makeRotationX(u).setPosition(s > 0 ? 0.275 : -0.515, yc, 0));
    }
    for (const z of [-1, 1]) a.tube([V(s * 0.3, H.y0 + 0.02, z * 0.07), V(s * 0.42, H.y0 + 0.06, z * 0.24), V(s * 0.42, H.y1 - 0.03, z * 0.27)], 0.012, 5, ZINC);
  }
  if (near) for (let k = 0; k < 9; k++) a.turn(V(-0.14 + k * 0.035, yc, 0), V(1, 0, 0), [[0, 0.139], [0, 0.152], [0.01, 0.152], [0.01, 0.139]], 20, mix(GREY, DARK, 0.25));
  a.shine = 0.3;
  a.box(-H.half, H.half, H.y1 - 0.025, H.y1, -H.w, H.w, ZINC);
  if (near) {
    for (const z of [-1, 1]) a.box(-H.half, H.half, H.y1 - 0.055, H.y1, z * H.w - 0.006, z * H.w + 0.006, ZINC);
    // What earlier gulls have thought of the cover.
    a.shine = G.matt;
    for (let k = 0; k < 7; k++) {
      const [x, z] = [speck(k, 1, 3) * 0.5, speck(k, 2, 3) * 0.2];
      a.turn(V(x, H.y1, z), V(0, 1, 0), [[0, 0.022 + 0.018 * Math.abs(speck(k, 3, 3))], [0.004, 0.012], [0.006, 0.001]], 9, LIME);
    }
  }
  yield;
  // The switch box on its straps, the cable up the pole, the irons, the plate.
  a.shine = G.paint;
  a.box(-X.w / 2, X.w / 2, X.y0, X.y1, X.x - 0.13, X.x + 0.13, GREY);
  if (near) {
    for (const y of [X.y0 + 0.12, X.y1 - 0.12]) a.box(-0.1, 0.1, y - 0.02, y + 0.02, -0.1, X.x - 0.12, ZINC);
    a.box(-X.w / 2 - 0.012, X.w / 2 + 0.012, X.y1, X.y1 + 0.02, X.x - 0.14, X.x + 0.15, mix(GREY, DARK, 0.2));
    a.box(-X.w / 2 + 0.025, X.w / 2 - 0.025, X.y0 + 0.03, X.y1 - 0.03, X.x + 0.13, X.x + 0.138, mix(GREY, ZINC, 0.3));
    a.shine = G.metal;
    a.turn(V(X.w / 2 - 0.06, X.y0 + 0.34, X.x + 0.138), V(0, 0, 1), [[0, 0.018], [0.012, 0.018], [0.02, 0.001]], 9, ZINC);
    a.box(X.w / 2 - 0.085, X.w / 2 - 0.035, X.y0 + 0.2, X.y0 + 0.26, X.x + 0.138, X.x + 0.165, hex(0xa98a3c));
    a.shine = G.matt;
    a.tube([V(0.03, X.y1 + 0.01, X.x - 0.1), V(SN.r + 0.014, X.y1 + 0.16, 0), V(SN.r + 0.03, 3.0, 0), V(SN.r, 3.12, 0), V(SN.r - 0.004, H.y0 - 0.1, 0), V(0.05, H.y0 + 0.1, 0.13)], 0.012, 6, DARK);
    for (let y = 2.7; y < H.y0 - 0.2; y += 0.38) for (const s of [Math.round(y / 0.38) % 2 ? 1 : -1]) a.tube([V(0, y, 0), V(s * 0.24, y, 0), V(s * 0.24, y + 0.035, 0)], 0.01, 5, ZINC);
    const P = SN.plate;
    const p = new Airframe();
    p.shine = 0.35;
    p.box(0, 0.012, P.y - P.h / 2, P.y + P.h / 2, -P.w / 2, P.w / 2, WHITE);
    for (const y of [P.y - P.h / 2, P.y + P.h / 2 - 0.018]) p.box(0.012, 0.014, y, y + 0.018, -P.w / 2, P.w / 2, RED);
    const face = { at: V(0, P.y + 0.065, 0), u: V(0, 0, -1), v: V(0, 1, 0) };
    word(p, face, 'НЕ САДИТЬСЯ', 0.105, RED, 0.17);
    word(p, { ...face, at: V(0, P.y - 0.08, 0) }, 'NO PERCHING', 0.085, DARK, 0.17);
    // Turned to face aft, on the pole's near side.
    place(a, p, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(0, 0, SN.r + 0.012));
  }
  return a;
}
