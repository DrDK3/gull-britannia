/**
 * Gull Britannia (agent enrich, O-98): a motor gun boat of the war as a houseboat (docs/1967/additions.md B2): the hull
 * she was built with, hard in the chine and flared at the bow, her old grey showing through a coat of white; her armoured
 * wheelhouse; behind it a cabin of tarred boards and tin that no navy drew, with curtains and a stovepipe; the ring of
 * the forward gun planted with geraniums and the after one with beans; washing from her mast to a clothes post; a plank
 * to the bank. Made from the plan's figures (src/gull/game/additions67.ts). Solid: hull, houses, rings, plank; stove,
 * mast and clothes post are posts. Washing, flowers, rails, tyres and the bicycle are drawing only. Frame: x starboard,
 * y up from her old waterline, bow towards -z.
 */
import * as THREE from 'three';
import { HB_AFT_TUB, HB_BANK, HB_CABIN, HB_MAST, HB_PLANK, HB_POST, HB_STOVE, HB_TUB, HB_WHEELHOUSE, HOUSEBOAT, gunboatAt } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { G, V, hanging, hex, mix, speck } from './kit67';

const NAVY = hex(0x79848a);
const WHITE = hex(0xd6d4c8);
const RED = hex(0x6a2a20);
const WEED = hex(0x3c4a2c);
const DECK = hex(0x7c776a);
const TARRED = hex(0x2f2a26);
const TIN = hex(0x8c8f8c);
const RUST = hex(0x7d4426);
const GREEN = hex(0x2f5f45);
const GLASS = hex(0x2c393d);
const WOOD = hex(0x8f7350);
const ROPE = hex(0xa58d62);
const DARK = hex(0x151413);
const LEAF = hex(0x3f6a2c);
const BLOOM = hex(0xc92a22);
const PINK = hex(0xe07a88);
const EARTH = hex(0x33261b);
const RUBBER = hex(0x232424);

/** A panel seen from both sides: cloth on a line. */
function cloth(a: Airframe, pts: readonly THREE.Vector3[], rgb: RGB): void {
  const n = new THREE.Vector3().crossVectors(pts[1]!.clone().sub(pts[0]!), pts[2]!.clone().sub(pts[0]!)).normalize();
  a.flat(pts, n, rgb);
  a.flat(pts, n.clone().negate(), mix(rgb, DARK, 0.08));
}

function hull(a: Airframe, near: boolean): void {
  const cuts = near ? 34 : 12;
  const at = Array.from({ length: cuts + 1 }, (_, i) => ({ t: (i / cuts) ** 1.15, ...gunboatAt((i / cuts) ** 1.15) }));
  const stem = (t: number, y: number) => Math.max(0, 1 - t / 0.16) * (2.3 - y) * 0.34;
  a.shine = G.paint;
  // White over her old grey, worn back to it along the rail and the chine; red lead and weed below the water.
  const topside = (p: THREE.Vector3): RGB => {
    const worn = speck(Math.round(p.x), Math.round(p.y * 5), Math.round(p.z * 1.6));
    const base = p.y < 0.18 ? NAVY : worn > 0.7 ? mix(WHITE, NAVY, 0.4) : WHITE;
    return mix(p.y < 0.05 ? mix(RED, WEED, 0.55) : base, DARK, 0.05 + 0.05 * speck(p.z, p.y, 1));
  };
  for (const s of [1, -1]) {
    const upper = at.map((q) => Array.from({ length: 6 }, (_, k) => {
      const f = k / 5;
      const y = q.chine + (q.deck - q.chine) * f;
      // Flared: hollow above the chine forward, nearly upright aft.
      return V(s * (q.cw + (q.w - q.cw) * f ** 1.35), y, q.z + stem(q.t, y));
    }));
    a.sheet(upper, false, topside, (i) => V(0, 1, at[i]!.z + 2.5 * (1 - at[i]!.t)));
    const lower = at.map((q) => [V(0, q.keel, q.z + stem(q.t, q.keel)), V(s * q.cw * 0.55, q.keel + (q.chine - q.keel) * 0.6, q.z + stem(q.t, (q.keel + q.chine) / 2)), V(s * q.cw, q.chine, q.z + stem(q.t, q.chine))]);
    a.sheet(lower, false, () => mix(RED, WEED, 0.6), (i) => V(0, 3, at[i]!.z + 2.5 * (1 - at[i]!.t)));
    const shift = (i: number, y: number, out: number) => { const q = at[i]!; return V(s * out, y, q.z + stem(q.t, y)); };
    a.tube(at.map((q, i) => shift(i, q.chine, q.cw + 0.02)), 0.05, 5, NAVY);
    a.tube(at.map((q, i) => shift(i, q.deck - 0.1, q.w + 0.01)), 0.055, near ? 7 : 4, WOOD);
    a.tube(at.map((q, i) => shift(i, q.deck + 0.06, Math.max(0, q.w - 0.05))), 0.035, 5, NAVY);
  }
  // The stem itself, closing the two sides.
  const q0 = at[0]!;
  const stemLine = Array.from({ length: 7 }, (_, k) => q0.keel + ((q0.deck - q0.keel) * k) / 6);
  a.tube([...stemLine, q0.deck + 0.12].map((y) => V(0, y, q0.z + stem(q0.t, y) + 0.02)), [0.1, 0.1, 0.1, 0.11, 0.11, 0.12, 0.12, 0.1], near ? 8 : 5, NAVY);
  const e = at[at.length - 1]!;
  a.flat([V(-e.w, e.deck, e.z), V(-e.cw, e.chine, e.z), V(0, e.keel, e.z), V(e.cw, e.chine, e.z), V(e.w, e.deck, e.z)], V(0, 0, 1), mix(WHITE, NAVY, 0.3));
  // The deck, in canvas painted and painted again.
  a.shine = G.matt;
  const up = V(0, 1, 0);
  for (let i = 0; i < cuts; i++) {
    const [p, q] = [at[i]!, at[i + 1]!];
    const bands = near ? 4 : 1;
    for (let b = 0; b < bands; b++) {
      const [u0, u1] = [-1 + (2 * b) / bands, -1 + (2 * (b + 1)) / bands];
      a.flat([V(u0 * p.w, p.deck, p.z + stem(p.t, p.deck)), V(u0 * q.w, q.deck, q.z + stem(q.t, q.deck)), V(u1 * q.w, q.deck, q.z + stem(q.t, q.deck)), V(u1 * p.w, p.deck, p.z + stem(p.t, p.deck))], up, mix(DECK, DARK, 0.12 + 0.07 * speck(i, b, 2)));
    }
  }
}

/** A window in a wall that faces +x or -x (`s`) or -z (0): its frame, its glass, a curtain either side. */
function windowIn(a: Airframe, s: -1 | 0 | 1, wall: number, along: number, y: number, w: number, h: number, near: boolean): void {
  const at = (u: number, v: number, out: number) => (s === 0 ? V(along + u, y + v, wall - out) : V(s * (wall + out), y + v, along + u));
  const n = s === 0 ? V(0, 0, -1) : V(s, 0, 0);
  const pane = (u0: number, u1: number, v0: number, v1: number, out: number, rgb: RGB, shine: number) => {
    a.shine = shine;
    a.flat([at(u0, v0, out), at(u1, v0, out), at(u1, v1, out), at(u0, v1, out)], n, rgb);
  };
  pane(-w / 2 - 0.05, w / 2 + 0.05, -h / 2 - 0.05, h / 2 + 0.05, 0.012, WHITE, G.paint);
  pane(-w / 2, w / 2, -h / 2, h / 2, 0.018, GLASS, G.glass);
  if (!near) return;
  const cl = hex(0xb5483c);
  for (const k of [-1, 1]) {
    const [i, o] = [k * w * 0.24, k * w * 0.5];
    pane(Math.min(i, o), Math.max(i, o), -h / 2, h / 2, 0.022, cl, G.matt);
    for (let f = 0; f < 3; f++) pane(Math.min(i, o) + (f + 0.3) * w * 0.083, Math.min(i, o) + (f + 0.55) * w * 0.083, -h / 2, h / 2, 0.026, mix(cl, DARK, 0.3), G.matt);
  }
  pane(-0.014, 0.014, -h / 2, h / 2, 0.03, WHITE, G.paint);
  pane(-w / 2, w / 2, -0.012, 0.012, 0.03, WHITE, G.paint);
}

/** A bed of flowers over earth: leaves in tufts, heads over them, by place and not by chance. */
function bed(a: Airframe, x0: number, x1: number, z0: number, z1: number, y: number, round: boolean, blooms: readonly RGB[], count: number, tall: number): void {
  a.shine = G.matt;
  const [cx, cz, rx, rz] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2];
  for (let k = 0; k < count; k++) {
    const t = k * 2.39996;
    const r = Math.sqrt((k + 0.5) / count) * 0.92;
    const [x, z] = round ? [cx + Math.cos(t) * r * rx, cz + Math.sin(t) * r * rz] : [x0 + ((k + 0.5) / count) * (x1 - x0), cz + speck(k, 1, 1) * rz * 0.6];
    const h = tall * (0.75 + 0.25 * speck(k, 5, 2));
    for (let l = 0; l < 5; l++) {
      const q = t + l * 1.2566;
      const tip = V(x + Math.cos(q) * 0.13, y + h * (0.55 + 0.12 * speck(k, l, 3)), z + Math.sin(q) * 0.13);
      const [p, m] = [V(x, y + h * 0.1, z), V(x + Math.cos(q + 0.5) * 0.08, y + h * 0.5, z + Math.sin(q + 0.5) * 0.08)];
      const m2 = V(x + Math.cos(q - 0.5) * 0.08, y + h * 0.5, z + Math.sin(q - 0.5) * 0.08);
      const c = mix(LEAF, DARK, 0.18 + 0.18 * speck(k, l, 9));
      a.flat([p, m, tip, m2], V(Math.cos(q) * 0.5, 0.86, Math.sin(q) * 0.5).normalize(), c);
      a.flat([p, m, tip, m2], V(-Math.cos(q) * 0.5, -0.86, -Math.sin(q) * 0.5).normalize(), c);
    }
    a.turn(V(x, y + h, z), V(0, 1, 0), [[-0.05, 0.001], [-0.01, 0.06], [0.04, 0.045], [0.055, 0.001]], 6, blooms[k % blooms.length]!);
  }
}

export function* houseboat(near: boolean): Generator<unknown, Airframe> {
  const a = new Airframe();
  const deck = (z: number) => gunboatAt((z + HOUSEBOAT.length / 2) / HOUSEBOAT.length).deck;
  hull(a, near);
  yield;
  // The wheelhouse: her own, grey plates raked in front, slits glazed now, a tin hat of a roof.
  const W = HB_WHEELHOUSE;
  const wy = deck((W.z0 + W.z1) / 2);
  a.shine = G.paint;
  const grey = mix(NAVY, WHITE, 0.12);
  const [f0, f1] = [W.z0, W.z0 + 0.42];
  for (const s of [1, -1]) a.flat([V(s * W.x, wy - 0.2, f0), V(s * W.x, wy - 0.2, W.z1), V(s * W.x, wy + W.h, W.z1), V(s * W.x, wy + W.h, f1)], V(s, 0, 0), grey);
  a.flat([V(-W.x, wy - 0.2, f0), V(W.x, wy - 0.2, f0), V(W.x, wy + W.h, f1), V(-W.x, wy + W.h, f1)], V(0, 0.22, -0.975), grey);
  a.box(-W.x - 0.08, W.x + 0.08, wy + W.h - 0.02, wy + W.h + 0.05, f1 - 0.12, W.z1 + 0.04, mix(NAVY, DARK, 0.25));
  const slope = (y: number) => f0 + ((y - (wy - 0.2)) / (W.h + 0.2)) * (f1 - f0) - 0.015;
  for (const x of [-0.72, 0, 0.72]) {
    a.shine = G.glass;
    a.flat([V(x - 0.28, wy + 1.08, slope(wy + 1.08)), V(x + 0.28, wy + 1.08, slope(wy + 1.08)), V(x + 0.28, wy + 1.42, slope(wy + 1.42)), V(x - 0.28, wy + 1.42, slope(wy + 1.42))], V(0, 0.22, -0.975), GLASS);
  }
  for (const s of [1, -1] as const) windowIn(a, s, W.x, -1.9, wy + 1.22, 0.7, 0.4, near);
  yield;
  // The cabin: boards on edge, battened, tarred; a tin roof with its ridge; windows; a door aft painted green.
  const C = HB_CABIN;
  const cy = deck(C.z0);
  const eave = cy + C.h;
  const boards = near ? 22 : 1;
  a.shine = G.matt;
  for (const s of [1, -1]) {
    for (let k = 0; k < boards; k++) {
      const [z0, z1] = [C.z0 + ((C.z1 - C.z0) * k) / boards, C.z0 + ((C.z1 - C.z0) * (k + 1)) / boards];
      a.flat([V(s * C.x, cy - 0.1, z0), V(s * C.x, cy - 0.1, z1), V(s * C.x, eave, z1), V(s * C.x, eave, z0)], V(s, 0, 0), mix(TARRED, WOOD, 0.1 + 0.1 * speck(k, s, 4)));
      if (near) a.box(s > 0 ? C.x : -C.x - 0.016, s > 0 ? C.x + 0.016 : -C.x, cy - 0.08, eave - 0.02, z0 - 0.018, z0 + 0.018, mix(TARRED, DARK, 0.4));
    }
  }
  for (const [z, d] of [[C.z0, -1], [C.z1, 1]] as const) a.flat([V(-C.x, cy - 0.1, z), V(C.x, cy - 0.1, z), V(C.x, eave, z), V(0, eave + C.ridge, z), V(-C.x, eave, z)], V(0, 0, d), mix(TARRED, WOOD, 0.14));
  for (const s of [1, -1]) {
    const n = V(s * C.ridge, C.x, 0).normalize();
    const waves = near ? 44 : 1;
    const over = 0.2;
    const lo = (z: number, up: number) => V(s * (C.x + over), eave - (over * C.ridge) / C.x + up, z);
    const hi = (z: number, up: number) => V(0, eave + C.ridge + 0.03 + up, z);
    const [z0, z1] = [C.z0 - 0.15, C.z1 + 0.35];
    a.shine = near ? 0.3 : 0.16;
    for (let k = 0; k < waves; k++) {
      const [p, q] = [z0 + ((z1 - z0) * k) / waves, z0 + ((z1 - z0) * (k + 1)) / waves];
      const h = near ? 0.028 * (k % 2) : 0;
      const h2 = near ? 0.028 * ((k + 1) % 2) : 0;
      const rust = Math.max(0, speck(Math.floor(k / 5), s, 6)) * 0.75;
      const lean = n.clone().add(V(0, 0, near ? (k % 2 ? 0.34 : -0.34) : 0)).normalize();
      a.flat([lo(p, h), lo(q, h2), hi(q, h2), hi(p, h)], lean, mix(TIN, RUST, rust));
    }
    a.flat([lo(z0, -0.02), lo(z1, -0.02), V(0, eave + C.ridge - 0.02, z1), V(0, eave + C.ridge - 0.02, z0)], n.clone().negate(), DARK);
    for (const z of [0.5, 2.5, 4.6]) windowIn(a, s as 1 | -1, C.x + 0.016, z, cy + 1.2, 0.95, 0.72, near);
  }
  a.shine = G.paint;
  a.tube([V(0, eave + C.ridge + 0.05, C.z0 - 0.17), V(0, eave + C.ridge + 0.05, C.z1 + 0.37)], 0.05, near ? 7 : 4, mix(TIN, DARK, 0.2));
  a.box(0.55, 1.35, cy - 0.02, cy + 1.86, C.z1, C.z1 + 0.05, GREEN);
  a.box(0.5, 1.4, cy + 1.86, cy + 1.92, C.z1, C.z1 + 0.09, WHITE);
  // The stovepipe through the tin: a collar, an elbow's length more than it needs, a hat.
  const S = HB_STOVE;
  a.shine = G.matt;
  a.turn(V(S.x, eave, S.z), V(0, 1, 0), [[0, S.r + 0.06], [0.4, S.r + 0.05], [0.42, S.r], [S.h - C.h - 0.12, S.r], [S.h - C.h - 0.12, S.r - 0.015]], near ? 14 : 6, (y) => mix(hex(0x3a3734), RUST, y > 0.7 ? 0.35 : 0.1));
  a.turn(V(S.x, cy + S.h, S.z), V(0, 1, 0), [[-0.05, 0.001], [-0.05, 0.17], [0.03, 0.001]], near ? 14 : 6, mix(RUST, DARK, 0.4));
  if (near) for (const t of [0.3, 2.4, 4.5]) a.tube([V(S.x + Math.cos(t) * 0.08, cy + S.h - 0.18, S.z + Math.sin(t) * 0.08), V(S.x + Math.cos(t) * 0.11, cy + S.h - 0.04, S.z + Math.sin(t) * 0.11)], 0.008, 4, RUST);
  yield;
  // The guns' rings: grey plate, a rolled edge, earth, and what is grown in them.
  for (const [T, blooms, tall, count] of [[HB_TUB, [BLOOM, BLOOM, PINK], 0.42, 44], [HB_AFT_TUB, [hex(0xd8cf6a), LEAF], 0.3, 30]] as const) {
    const y = deck(T.z);
    const seg = near ? 28 : 12;
    a.shine = G.paint;
    a.turn(V(0, y, T.z), V(0, 1, 0), [[-0.15, T.r], [T.h, T.r], [T.h, T.r - 0.05], [T.h - 0.14, T.r - 0.05]], seg, NAVY);
    a.turn(V(0, y, T.z), V(0, 1, 0), [[T.h - 0.02, T.r + 0.02], [T.h + 0.015, T.r + 0.02], [T.h + 0.015, T.r - 0.06]], seg, mix(NAVY, DARK, 0.2));
    a.shine = G.matt;
    a.turn(V(0, y, T.z), V(0, 1, 0), [[T.h - 0.12, T.r - 0.05], [T.h - 0.1, 0.001]], seg, EARTH);
    if (near) bed(a, -T.r + 0.1, T.r - 0.1, T.z - T.r + 0.1, T.z + T.r - 0.1, y + T.h - 0.1, true, blooms, count, tall);
    else a.turn(V(0, y, T.z), V(0, 1, 0), [[T.h - 0.05, T.r - 0.1], [T.h + 0.2, T.r - 0.25], [T.h + 0.26, 0.001]], 9, mix(LEAF, blooms[0]!, 0.35));
  }
  yield;
  // The mast, its yard, the washing: the week's, pegged from the mast to the clothes post over the cabin's ridge.
  const M = HB_MAST;
  const P = HB_POST;
  a.shine = G.varnish;
  a.tube([V(0, wy, M.z), V(0, wy + M.h, M.z)], [M.r, 0.045], near ? 9 : 5, WOOD);
  a.tube([V(-0.8, wy + 4.5, M.z), V(0.8, wy + 4.5, M.z)], 0.03, 6, WOOD);
  a.tube([V(P.x, deck(P.z), P.z), V(P.x, deck(P.z) + P.h, P.z)], 0.05, near ? 7 : 4, WOOD);
  a.shine = G.matt;
  const line = hanging(V(0, wy + 4.45, M.z), V(P.x, deck(P.z) + P.h - 0.05, P.z), 0.18, near ? 24 : 6);
  a.tube(line, 0.009, 3, ROPE);
  const on = (z: number) => {
    const t = (z - M.z) / (P.z - M.z);
    const p = V(0, wy + 4.45, M.z).lerp(V(P.x, deck(P.z) + P.h - 0.05, P.z), t);
    return p.y - 0.72 * t * (1 - t);
  };
  // Each is hung by its top edge, blown a little to starboard at the foot.
  const hung = (z0: number, z1: number, drop: number, rgb: RGB, out = 0.18) => cloth(a, [V(0, on(z0), z0), V(0, on(z1), z1), V(out, on(z1) - drop, z1 + 0.03), V(out, on(z0) - drop, z0 + 0.03)], rgb);
  hung(6.35, 7.55, 0.82, hex(0xdfe2e0), 0.24);
  hung(7.6, 7.95, 0.5, hex(0x9fb7c9));
  hung(0.1, 1.2, 0.85, hex(0xe4ddca), 0.24);
  if (near) {
    // Two shirts by the tail, a pair of long drawers, a striped vest (whose, nobody asks), socks.
    for (const [z, c] of [[8.35, 0xc8d4dd], [9.05, 0xb9674a]] as const) {
      hung(z - 0.24, z + 0.24, 0.62, hex(c));
      for (const k of [-1, 1]) cloth(a, [V(0.01, on(z + k * 0.24) - 0.02, z + k * 0.24), V(0.01, on(z + k * 0.24) - 0.2, z + k * 0.24), V(0.16, on(z + k * 0.4) - 0.5, z + k * 0.42), V(0.14, on(z + k * 0.4) - 0.34, z + k * 0.48)], hex(c));
    }
    for (const k of [0, 1]) hung(1.45 + k * 0.24, 1.63 + k * 0.24, 0.95, hex(0xe9e3d2), 0.2 + k * 0.05);
    hung(1.45, 1.87, 0.22, hex(0xe9e3d2), 0.05);
    for (let k = 0; k < 8; k++) hung(2.2, 2.64, 0.07 * (k + 1), k % 2 ? hex(0x24426e) : hex(0xe6e6df), 0.022 * (k + 1) - 0.004 * k);
    for (let k = 0; k < 4; k++) hung(9.5 + k * 0.13, 9.58 + k * 0.13, 0.27, k < 2 ? hex(0x3a3f45) : hex(0x7c3a30), 0.09);
    // Rails and their stanchions, ropes for the wires; tyres; window boxes; the bicycle against the cabin.
    a.shine = G.paint;
    for (const s of [1, -1]) {
      const top: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i++) {
        const q = gunboatAt(0.06 + (i / 12) * 0.9);
        const [x, y, z] = [s * Math.max(0.1, q.w - 0.12), q.deck, q.z];
        if (s > 0 && Math.abs(z - HB_PLANK.z) < 0.7) continue;
        a.tube([V(x, y, z), V(x, y + 0.72, z)], 0.02, 5, NAVY);
        top.push(V(x, y + 0.72, z));
      }
      for (let i = 0; i + 1 < top.length; i++) if (top[i + 1]!.z - top[i]!.z < 2.4) {
        a.tube(hanging(top[i]!, top[i + 1]!, 0.05, 4), 0.012, 4, ROPE);
        a.tube(hanging(top[i]!.clone().add(V(0, -0.34, 0)), top[i + 1]!.clone().add(V(0, -0.34, 0)), 0.05, 4), 0.01, 4, ROPE);
      }
      for (const z of [0.5, 2.5, 4.6]) {
        a.box(s > 0 ? C.x + 0.03 : -C.x - 0.23, s > 0 ? C.x + 0.23 : -C.x - 0.03, cy + 0.6, cy + 0.76, z - 0.5, z + 0.5, GREEN);
        const x = s * (C.x + 0.13);
        bed(a, x - 0.08, x + 0.08, z - 0.46, z + 0.46, cy + 0.72, false, [BLOOM, hex(0xe9e4dc), PINK], 7, 0.24);
      }
      a.shine = G.matt;
      for (const z of [-4.6, 0.2, 5.2]) {
        const q = gunboatAt((z + HOUSEBOAT.length / 2) / HOUSEBOAT.length);
        const x = s * (q.w + 0.12);
        a.tube(Array.from({ length: 15 }, (_, k) => V(x, q.deck - 0.62 + Math.sin((k / 14) * 6.283) * 0.27, z + Math.cos((k / 14) * 6.283) * 0.27)), 0.09, 7, RUBBER);
        a.tube([V(x, q.deck - 0.34, z), V(s * (q.w - 0.12), q.deck + 0.05, z)], 0.012, 4, ROPE);
      }
      a.shine = G.paint;
    }
    bicycle(a, C.x + 0.3, deck(-1.9) , -2.2);
    // A lamp by the door, a bucket, a boot scraper; the anchor she will not need; a ring of the old number painted out.
    a.shine = G.metal;
    a.turn(V(1.55, cy + 1.6, C.z1 + 0.12), V(0, 1, 0), [[0, 0.05], [0.03, 0.06], [0.16, 0.05], [0.2, 0.02], [0.23, 0.001]], 10, hex(0xb08a3a));
    a.turn(V(-0.9, deck(7.4), 7.4), V(0, 1, 0), [[0, 0.11], [0.26, 0.15], [0.26, 0.14], [0.05, 0.1], [0.05, 0.001]], 14, TIN);
    a.shine = G.matt;
    a.tube([V(0, deck(-9.1) + 0.06, -9.6), V(0, deck(-9.1) + 0.06, -8.6)], 0.045, 6, DARK);
    a.tube([V(-0.36, deck(-9.1) + 0.12, -9.3), V(-0.2, deck(-9.1) + 0.05, -9.62), V(0.2, deck(-9.1) + 0.05, -9.62), V(0.36, deck(-9.1) + 0.12, -9.3)], 0.04, 6, DARK);
  }
  yield;
  // The plank to the bank: two boards, cleats, a rope for a rail.
  const K = HB_PLANK;
  const [p0, p1] = [V(K.x0, deck(K.z) + 0.08, K.z), V(K.x1, HB_BANK + 0.05, K.z)];
  a.shine = G.matt;
  const n = V(-(p1.y - p0.y), p1.x - p0.x, 0).normalize();
  for (const [z0, z1] of [[-K.w / 2, -0.008], [0.008, K.w / 2]] as const) {
    const q = (p: THREE.Vector3, z: number, d: number) => V(p.x, p.y - d, K.z + z);
    a.flat([q(p0, z0, 0), q(p1, z0, 0), q(p1, z1, 0), q(p0, z1, 0)], n, WOOD);
    a.flat([q(p0, z0, 0.06), q(p1, z0, 0.06), q(p1, z1, 0.06), q(p0, z1, 0.06)], n.clone().negate(), mix(WOOD, DARK, 0.5));
    for (const [z, d] of [[z0, -1], [z1, 1]] as const) a.flat([q(p0, z, 0), q(p1, z, 0), q(p1, z, 0.06), q(p0, z, 0.06)], V(0, 0, d), mix(WOOD, DARK, 0.25));
  }
  if (near) {
    for (let i = 1; i < 15; i++) {
      const p = p0.clone().lerp(p1, i / 15);
      a.box(p.x - 0.02, p.x + 0.02, p.y, p.y + 0.02, K.z - K.w / 2 + 0.03, K.z + K.w / 2 - 0.03, mix(WOOD, DARK, 0.35));
    }
    const posts = [0.02, 0.5, 0.98].map((t) => p0.clone().lerp(p1, t).add(V(0, 0, K.w / 2)));
    for (const p of posts) a.tube([p.clone().add(V(0, -0.05, 0)), p.clone().add(V(0, 0.85, 0))], 0.022, 5, WOOD);
    for (let i = 0; i < 2; i++) a.tube(hanging(posts[i]!.clone().add(V(0, 0.82, 0)), posts[i + 1]!.clone().add(V(0, 0.82, 0)), 0.14, 8), 0.012, 4, ROPE);
    // Her lines to two stakes on the bank.
    for (const z of [-7, 9.6]) {
      const q = gunboatAt((z + HOUSEBOAT.length / 2) / HOUSEBOAT.length);
      a.tube(hanging(V(q.w - 0.05, q.deck + 0.08, z), V(10.4, HB_BANK + 0.2, z * 1.05), 0.3, 10), 0.016, 4, ROPE);
      a.tube([V(10.4, HB_BANK - 1.6, z * 1.05), V(10.45, HB_BANK + 0.45, z * 1.05)], 0.05, 6, WOOD);
    }
  }
  return a;
}

/** A black roadster, standing along her side deck: its wheels on the deck at height `y`, leaning on the cabin. */
function bicycle(a: Airframe, x: number, y: number, z: number): void {
  const [r, w] = [0.33, 1.06];
  a.shine = G.matt;
  for (const k of [0, w]) {
    a.tube(Array.from({ length: 19 }, (_, i) => V(x, y + r + Math.sin((i / 18) * 6.283) * r, z + k + Math.cos((i / 18) * 6.283) * r)), 0.018, 5, RUBBER);
    a.shine = G.metal;
    for (let i = 0; i < 9; i++) a.tube([V(x, y + r, z + k), V(x, y + r + Math.sin((i / 9) * 6.283) * r, z + k + Math.cos((i / 9) * 6.283) * r)], 0.002, 3, TIN);
    a.shine = G.matt;
  }
  a.shine = G.paint;
  const [bb, seat, head] = [V(x, y + 0.29, z + 0.62), V(x, y + 0.82, z + 0.74), V(x, y + 0.84, z + 0.2)];
  for (const [p, q] of [[bb, seat], [seat, head], [bb, V(x, y + 0.68, z + 0.16)], [head, V(x, y + r, z)], [bb, V(x, y + r, z + w)], [seat, V(x, y + r, z + w)]] as const) a.tube([p, q], 0.015, 6, DARK);
  a.tube([head, V(x, y + 0.98, z + 0.22), V(x - 0.24, y + 0.98, z + 0.36)], 0.012, 5, TIN);
  a.tube([V(x, y + 0.98, z + 0.22), V(x + 0.24, y + 0.98, z + 0.36)], 0.012, 5, TIN);
  a.box(x - 0.07, x + 0.07, y + 0.9, y + 0.95, z + 0.66, z + 0.9, hex(0x5a3218));
}
