/**
 * Gull Britannia (agent enrich2, O-98): the railway's mechanical horse and its trailer (docs/1967/additions-street.md
 * C2): a three-wheeled tractor, one wheel under its round nose, coupled to a flat with boarded sides and the day's
 * parcels; a platform barrow with three churns, and four baskets of racing pigeons waiting for the train. Made from the
 * plan's figures (src/gull/game/additions67.ts MH, BARROW, BASKETS): cab, bed, sides, load, wheels, barrow, churns and
 * baskets are solid; lamps, mirrors, handles, chains and the pigeons are drawing only. Frame: the nose towards -z.
 */
import * as THREE from 'three';
import { BARROW, BARROW_CHURNS, BASKETS, CHURN, MH } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { paint, sideFrame, type Frame, type Patch } from '../../gull/view/skin';
import { G, V, hanging, hex, mix, mudguard, place, roadWheel, speck, turnedBox, type GroundIn } from './kit67';
import { word } from './lettering';

const YELLOW = hex(0xd99a1e);
const BLACK = hex(0x1d1d1c);
const CREAM = hex(0xe6dcc0);
const DIRT = hex(0x4f4536);
const GLASS = hex(0x1b2529);
const SKY = hex(0x5a6f78);
const CHROME = hex(0xc9cccb);
const IRON = hex(0x33322f);
const WOOD = hex(0x8f7146);
const GREY = hex(0x6d6a62);
const CARD = hex(0xb08d5c);
const PAPER = hex(0xa5814f);
const STRING = hex(0xd8c9a0);
const CHURNS = hex(0xa9adab);
const WICKER = hex(0xa98348);
const UP = V(0, 1, 0);

const rect = (x0: number, x1: number, y0: number, y1: number, rgb: RGB, gloss: number, over?: number): Patch => ({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], rgb, gloss, ...(over ? { over } : {}) });

/** A pane with its corners cut, in a rubber seal, a streak of sky across it. */
function pane(x0: number, x1: number, y0: number, y1: number, c = 0.05): Patch[] {
  const oct = (d: number, k: number): (readonly [number, number])[] => [[x0 + k - d, y0 - d], [x1 - k + d, y0 - d], [x1 + d, y0 + k - d], [x1 + d, y1 - k + d], [x1 - k + d, y1 + d], [x0 + k - d, y1 + d], [x0 - d, y1 - k + d], [x0 - d, y0 + k - d]];
  const w = x1 - x0;
  return [
    { pts: oct(0.022, c), rgb: BLACK, gloss: 0.1 },
    { pts: oct(0, c), rgb: GLASS, gloss: G.glass },
    { pts: [[x0 + w * 0.12, y0 + 0.02], [x0 + w * 0.3, y0 + 0.02], [x0 + w * 0.52, y1 - 0.02], [x0 + w * 0.34, y1 - 0.02]], rgb: mix(GLASS, SKY, 0.5), gloss: G.glass },
  ];
}

/** A milk churn (ten gallons), `h` m: a conical shoulder, a mushroom lid, two handles. */
function churn(a: Airframe, x: number, y: number, z: number, turn: number, near: boolean): void {
  a.shine = 0.42;
  const [r, h] = [CHURN.r, CHURN.h];
  a.turn(V(x, y, z), UP, near
    ? [[0, 0.001], [0, r - 0.01], [0.02, r], [0.05, r], [0.06, r - 0.008], [0.42, r - 0.008], [0.43, r + 0.002], [0.45, r + 0.002], [0.46, r - 0.01], [0.58, 0.1], [0.62, 0.1], [0.62, 0.122], [0.67, 0.122], [0.69, 0.1], [0.7, 0.05], [h, 0.04], [h, 0.001]]
    : [[0, r], [0.45, r], [0.59, 0.1], [0.66, 0.12], [h, 0.001]], near ? 20 : 7, mix(CHURNS, DIRT, 0.12 + 0.08 * speck(x, z, 1)));
  if (near) for (const s of [-1, 1]) {
    const [c, d] = [Math.cos(turn) * s, Math.sin(turn) * s];
    a.tube([V(x + c * 0.15, y + 0.46, z + d * 0.15), V(x + c * 0.2, y + 0.5, z + d * 0.2), V(x + c * 0.18, y + 0.56, z + d * 0.18), V(x + c * 0.11, y + 0.57, z + d * 0.11)], 0.011, 6, CHURNS);
  }
}

export function* mechanicalHorse(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const [C, D, L] = [MH.cab, MH.bed, MH.load];
  // The cab: lofted from its sill to its roof and stood up, the nose round over the one wheel, the back square.
  const cab = new Airframe();
  cab.shine = 0.22;
  const l = new Airframe();
  l.shine = 0.22;
  const h = C.half;
  const skin = (p: THREE.Vector3): RGB => {
    const y = p.z;
    if (y > 1.99) return mix(CREAM, DIRT, 0.12);
    if (y < 0.56) return BLACK;
    return mix(YELLOW, DIRT, Math.max(0, 0.42 - (y - 0.5) * 0.7) + 0.04 * speck(Math.round(p.x * 5), Math.round(y * 5), 3));
  };
  const st = (z: number, w: number, front: number, n: number, back: number = C.z1) => ({ z, w, y0: -back, y1: front, yc: -back + 0.35, n });
  l.loft([
    st(0.42, h - 0.08, 3.14, 2.5), st(C.sill, h - 0.02, 3.28, 2.6), st(0.7, h, -C.z0, 2.6), st(0.98, h, -C.z0 - 0.02, 2.7), st(1.16, h - 0.01, 3.2, 2.8),
    st(1.3, h - 0.03, 3.0, 3.2), st(1.8, h - 0.07, 2.87, 3.6), st(1.97, h - 0.1, 2.79, 3.6), st(2.0, h - 0.07, 2.84, 3.6), st(2.05, h - 0.09, 2.76, 3.4), st(C.roof, h - 0.3, 2.5, 2.8, C.z1 - 0.12),
  ], near ? 48 : 12, near ? 2 : 1, skin);
  place(cab, l, new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  // Windscreen, door windows and back light; the grille; the doors' lines: all painted on the skin.
  const front: Frame = { at: V(0, 0, -2.7), u: V(-1, 0, 0), v: UP };
  paint(cab, front, near
    ? [...pane(-0.62, -0.03, 1.4, 1.86, 0.07), ...pane(0.03, 0.62, 1.4, 1.86, 0.07), rect(-0.27, 0.27, 0.6, 1.0, BLACK, 0.1), ...Array.from({ length: 7 }, (_, k) => rect(-0.25, 0.25, 0.625 + k * 0.053, 0.65 + k * 0.053, mix(YELLOW, CREAM, 0.15), 0.2, 0.008)), rect(-0.012, 0.012, 1.03, 1.32, CHROME, 0.5, 0.008)]
    : [rect(-0.6, 0.6, 1.4, 1.86, GLASS, G.glass), rect(-0.26, 0.26, 0.6, 1.0, BLACK, 0.1)], 0);
  for (const s of [-1, 1]) {
    // On the side frame u runs to the reader's right: forward on one side, aft on the other.
    const u = (z: number) => (z + 2.3) * -s;
    const span = (z0: number, z1: number): [number, number] => [Math.min(u(z0), u(z1)), Math.max(u(z0), u(z1))];
    const [w0, w1] = span(-2.62, -1.98);
    const f = sideFrame(s, 0, -2.3);
    if (near) {
      const [d0, d1] = span(-2.68, -1.92);
      const seam = mix(YELLOW, BLACK, 0.75);
      const [t0, t1] = span(-2.1, -1.97);
      paint(cab, f, [...pane(w0, w1, 1.4, 1.84, 0.06), rect(d0 - 0.007, d0 + 0.007, 0.55, 1.95, seam, 0.1, 0.003), rect(d1 - 0.007, d1 + 0.007, 0.55, 1.95, seam, 0.1, 0.003), rect(d0, d1, 0.55, 0.564, seam, 0.1, 0.003), rect(t0, t1, 1.19, 1.225, CHROME, 0.5, 0.02)], -0.4);
      word(cab, sideFrame(s, 0.86, -2.3), '412', 0.13, CREAM, 0.17);
    } else paint(cab, f, [rect(w0, w1, 1.4, 1.84, GLASS, G.glass)], -0.4);
  }
  if (near) paint(cab, { at: V(0, 0, -2.0), u: V(1, 0, 0), v: UP }, pane(-0.4, 0.4, 1.46, 1.8, 0.05), 0);
  a.add(cab);
  yield;
  if (near) {
    for (const s of [-1, 1]) {
      // Headlamps in their nacelles, side lamps, mirrors on their arms, wipers; steps.
      const at = V(s * 0.5, 0.86, -3.12);
      a.shine = 0.22;
      a.turn(at, V(s * 0.12, 0, -1), [[-0.12, 0.06], [-0.02, 0.105], [0.06, 0.11]], 20, YELLOW);
      a.shine = G.metal;
      a.turn(at, V(s * 0.12, 0, -1), [[0.06, 0.114], [0.08, 0.108], [0.08, 0.092]], 20, CHROME);
      a.shine = G.glass;
      a.turn(at, V(s * 0.12, 0, -1), [[0.072, 0.095], [0.1, 0.06], [0.108, 0.001]], 16, hex(0xcfd6d2));
      a.turn(V(s * 0.66, 1.1, -2.93), V(s * 0.3, 0, -1), [[0, 0.035], [0.03, 0.03], [0.04, 0.001]], 10, hex(0xd8d5c4));
      a.shine = G.paint;
      a.tube([V(s * 0.72, 1.32, -2.72), V(s * 1.0, 1.4, -2.84), V(s * 1.02, 1.55, -2.85)], 0.011, 6, BLACK);
      turnedBox(a, V(s * 1.02, 1.62, -2.85), [0.13, 0.2, 0.025], 0, s * 0.2, 0, BLACK);
      a.shine = G.glass;
      turnedBox(a, V(s * 1.02, 1.62, -2.835), [0.11, 0.18, 0.006], 0, s * 0.2, 0, SKY);
      a.shine = G.matt;
      a.tube([V(s * 0.3, 1.34, -2.99), V(s * 0.22, 1.5, -2.96), V(s * 0.1, 1.7, -2.93)], 0.008, 5, BLACK);
      a.box(s * 0.78 - 0.13, s * 0.78 + 0.13, 0.36, 0.39, -2.4, -2.05, BLACK);
      a.tube([V(s * 0.75, 0.37, -2.22), V(s * 0.75, 0.5, -2.22)], 0.012, 5, BLACK);
    }
    a.shine = G.metal;
    a.tube([V(-0.66, 0.5, -3.1), V(-0.4, 0.5, -3.33), V(0, 0.5, -3.38), V(0.4, 0.5, -3.33), V(0.66, 0.5, -3.1)], 0.045, 8, BLACK);
    // The horn on the roof's edge, the starting handle's hole, an exhaust along the off side.
    a.shine = G.matt;
    a.tube([V(0.5, 0.34, -1.9), V(0.52, 0.32, -1.2), V(0.72, 0.3, -0.75)], 0.032, 7, IRON);
  }
  // The one wheel in front, in its fork; the tractor's chassis, the driving wheels under the trailer's nose.
  const W = MH.wheel;
  roadWheel(a, V(W.w / 2 - 0.08, W.r, MH.front), 1, W.r, 0.17, YELLOW, near);
  if (near) roadWheel(a, V(-0.075, W.r, MH.front), -1, W.r, 0.02, YELLOW, false);
  a.shine = G.matt;
  for (const s of [-1, 1]) {
    a.box(s * 0.36 - 0.04, s * 0.36 + 0.04, 0.46, 0.6, -2.4, -0.72, BLACK);
    a.tube([V(s * 0.16, W.r, MH.front), V(s * 0.17, 0.78, MH.front + 0.12)], 0.03, 6, BLACK);
    roadWheel(a, V(s * (D.half - 0.18), W.r, MH.drive), s, W.r, 0.2, YELLOW, near);
    roadWheel(a, V(s * (D.half - 0.18), W.r, MH.axle), s, W.r, 0.2, YELLOW, near);
    a.shine = G.paint;
    if (near) mudguard(a, s * (D.half - 0.34), s * (D.half - 0.02), W.r, MH.axle, W.r + 0.09, 0.25, Math.PI - 0.25, 10, BLACK);
    a.shine = G.matt;
    a.box(s * 0.42 - 0.045, s * 0.42 + 0.045, D.y - 0.28, D.y - 0.14, D.z0 + 0.05, D.z1 - 0.05, IRON);
    // The trailer's landing wheels, folded down, and the springs over the axle.
    if (near) a.tube([V(s * 0.42, D.y - 0.2, -0.32), V(s * 0.42, 0.2, -0.3)], 0.03, 6, IRON);
    if (near) a.turn(V(s * 0.42 - 0.04, 0.14, -0.3), V(1, 0, 0), [[0, 0.001], [0, 0.1], [0.08, 0.1], [0.08, 0.001]], near ? 14 : 6, IRON);
    if (near) for (let k = 0; k < 4; k++) a.tube([V(s * 0.55, 0.62 - k * 0.022, MH.axle - 0.42 + k * 0.1), V(s * 0.55, 0.5 - k * 0.02, MH.axle), V(s * 0.55, 0.62 - k * 0.022, MH.axle + 0.42 - k * 0.1)], 0.014, 4, BLACK);
  }
  for (const z of [MH.drive, MH.axle]) a.tube([V(-0.72, W.r, z), V(0.72, W.r, z)], 0.045, 7, IRON);
  yield;
  // The flat: planks along it, the rave, the boarded sides in their iron stanchions, the headboard.
  const wd = (k: number, j: number) => mix(mix(WOOD, GREY, 0.45), DIRT, 0.25 + 0.2 * speck(k, j, 3));
  const planksN = near ? 9 : 2;
  for (let k = 0; k < planksN; k++) {
    const g = near ? 0.004 : 0;
    a.box(-D.half + (k * 2 * D.half) / planksN + g, -D.half + ((k + 1) * 2 * D.half) / planksN - g, D.y - 0.045, D.y, D.z0, D.z1, wd(k, 0));
  }
  a.shine = G.paint;
  a.box(-D.half + 0.01, D.half - 0.01, D.y - 0.14, D.y - 0.045, D.z0 + 0.01, D.z1 - 0.01, BLACK);
  const boards = near ? 3 : 1;
  for (const s of [-1, 1]) {
    const x = s * (D.half - 0.03);
    for (let b = 0; b < boards; b++) {
      const hb = (D.board - D.y - 0.01) / boards;
      a.box(x - 0.022, x + 0.022, D.y + 0.01 + b * hb, D.y + 0.01 + (b + 1) * hb - (near ? 0.008 : 0), D.z0 + 0.08, D.z1, mix(YELLOW, DIRT, 0.2 + 0.12 * speck(b, s, 6)));
    }
    if (near) for (let k = 0; k < 6; k++) {
      const z = D.z0 + 0.14 + k * 0.93;
      a.shine = G.matt;
      a.box(x + s * 0.03 - 0.012, x + s * 0.03 + 0.012, D.y - 0.12, D.board + 0.01, z - 0.025, z + 0.025, IRON);
      a.shine = G.paint;
    }
  }
  a.box(-D.half, D.half, D.y, D.board + 0.34, D.z0 + 0.02, D.z0 + 0.07, mix(YELLOW, DIRT, 0.15));
  if (near) for (const s of [-1, 1]) {
    // The word along each side: on a black panel let into the boards between two stanchions.
    const side = new Airframe();
    side.shine = G.paint;
    side.flat([V(0, -0.115, -0.42), V(0, -0.115, 0.42), V(0, 0.115, 0.42), V(0, 0.115, -0.42)], V(s, 0, 0), BLACK);
    word(side, sideFrame(s, 0, 0), 'PARCELS', 0.145, CREAM, 0.18);
    place(a, side, new THREE.Matrix4().makeTranslation(s * (D.half - 0.005), D.y + 0.165, D.z0 + 0.14 + 0.93 * 2.5));
  }
  if (near) {
    // The tailboard let down on its chains; tail lamps; a rope coiled.
    a.box(-D.half + 0.04, D.half - 0.04, D.y - 0.36, D.y - 0.02, D.z1 + 0.005, D.z1 + 0.045, mix(YELLOW, DIRT, 0.25));
    a.shine = G.matt;
    for (const s of [-1, 1]) {
      a.tube(hanging(V(s * (D.half - 0.05), D.board - 0.02, D.z1), V(s * (D.half - 0.1), D.y - 0.3, D.z1 + 0.05), 0.03, 6).map((p, i) => p.add(V(0, 0, i > 0 && i < 6 ? 0.05 : 0))), 0.009, 4, IRON);
      a.shine = 0.7;
      a.turn(V(s * 0.7, D.y - 0.21, D.z1 + 0.045), V(0, 0, 1), [[0, 0.035], [0.02, 0.03], [0.028, 0.001]], 10, hex(0xa3130d));
      a.shine = G.matt;
    }
    for (let k = 0; k < 4; k++) a.tube(Array.from({ length: 15 }, (_, i) => V(-0.45 + Math.cos((i / 14) * 6.2832) * (0.2 - k * 0.012), D.y + 0.02 + k * 0.026, 2.75 + Math.sin((i / 14) * 6.2832) * (0.2 - k * 0.012))), 0.015, 5, STRING);
  }
  yield;
  // The load: a lower course and an upper, cartons, tea chests, brown paper and string, each with its label.
  a.shine = G.matt;
  const parcel = (x: number, y: number, z: number, w: number, hh: number, len: number, k: number) => {
    const c = new Airframe();
    const kind = k % 3;
    const rgb = mix(kind === 0 ? CARD : kind === 1 ? PAPER : WOOD, kind === 2 ? CREAM : DIRT, 0.1 + 0.14 * Math.abs(speck(k, 2, 4)));
    c.box(-w / 2, w / 2, 0, hh, -len / 2, len / 2, rgb);
    if (near) {
      const e = 0.005;
      if (kind === 1) {
        c.box(-w / 2 - e, w / 2 + e, -0.001, hh + e, -0.006, 0.006, STRING);
        c.box(-0.006, 0.006, -0.001, hh + e, -len / 2 - e, len / 2 + e, STRING);
      } else if (kind === 0) c.box(-w / 2 - 0.002, w / 2 + 0.002, 0, hh + 0.002, -0.03, 0.03, mix(CARD, CREAM, 0.35));
      else for (const s of [-1, 1]) for (const t of [-1, 1]) c.box(s * (w / 2) - 0.012, s * (w / 2) + 0.012, 0, hh + 0.004, t * (len / 2) - 0.012, t * (len / 2) + 0.012, CHROME);
      c.box(-w * 0.32, -w * 0.32 + 0.12, hh + 0.001, hh + 0.007, len * 0.12, len * 0.12 + 0.08, CREAM);
      for (const s of [-1, 1]) c.box(s * (w / 2 + 0.003) - 0.003, s * (w / 2 + 0.003) + 0.003, hh * 0.45, hh * 0.45 + 0.08, -len * 0.3, -len * 0.3 + 0.12, CREAM);
    }
    place(a, c, new THREE.Matrix4().makeRotationY(0.07 * speck(k, 8, 1)).setPosition(x, y, z));
  };
  const low = 1.5 - D.y;
  const cols = near ? 3 : 1;
  const rows = near ? 4 : 1;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const [w, len] = [(2 * L.x) / cols, (L.z1 - L.z0) / rows];
    parcel(-L.x + (i + 0.5) * w, D.y, L.z0 + (j + 0.5) * len, w - 0.03, low - (near ? 0.05 * Math.abs(speck(i, j, 9)) : 0), len - 0.03, i * 4 + j * 5);
  }
  for (let i = 0; i < (near ? 2 : 1); i++) for (let j = 0; j < (near ? 2 : 1); j++) {
    const [w, len] = [(1.6 * L.x) / (near ? 2 : 1), (-0.2 - L.z0) / (near ? 2 : 1)];
    parcel(-L.x * 0.8 + (i + 0.5) * w, near ? 1.49 : 1.5, L.z0 + (j + 0.5) * len, w - 0.04, L.y - 1.5 - (near ? 0.06 * Math.abs(speck(i, j, 2)) : 0), len - 0.04, i + j * 3 + 2);
  }
  // A bicycle, labelled to a man in Exeter, on its side beyond the load.
  if (near) {
    const b = new Airframe();
    b.shine = G.paint;
    for (const x of [-0.52, 0.52]) {
      b.tube(Array.from({ length: 25 }, (_, i) => V(x + Math.cos((i / 24) * 6.2832) * 0.33, Math.sin((i / 24) * 6.2832) * 0.33, 0)), 0.014, 5, BLACK);
      for (let i = 0; i < 12; i++) b.tube([V(x, 0, 0), V(x + Math.cos(i * 0.5236) * 0.32, Math.sin(i * 0.5236) * 0.32, 0)], 0.0025, 3, CHROME);
    }
    const green = hex(0x24452f);
    const [bb, seat, hd, hub] = [V(-0.08, -0.03, 0), V(-0.24, 0.5, 0), V(0.4, 0.5, 0), V(-0.52, 0, 0)];
    for (const [p, q] of [[bb, seat], [seat, hd], [hd.clone().add(V(0.03, -0.1, 0)), bb], [hub, bb], [hub, seat], [hd.clone().add(V(-0.02, 0.1, 0)), V(0.52, 0, 0)]] as const) b.tube([p, q], 0.014, 6, green);
    b.tube([V(0.38, 0.6, 0), V(0.36, 0.62, -0.25)], 0.011, 6, CHROME);
    b.tube([V(0.38, 0.6, 0), V(0.36, 0.62, 0.25)], 0.011, 6, CHROME);
    b.tube([V(-0.36, 0.58, 0), V(-0.14, 0.58, 0)], [0.05, 0.02], 7, BLACK);
    place(a, b, new THREE.Matrix4().makeTranslation(0.25, D.y + 0.05, 1.75).multiply(new THREE.Matrix4().makeRotationY(0.9)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + 0.04)));
  }
  // The barrow: a boarded top with iron corners, two large wheels and two small, its handle up.
  const B = BARROW;
  const gb = ground(B.x, B.z);
  const w = new Airframe();
  w.shine = G.matt;
  for (let k = 0; k < (near ? 6 : 1); k++) w.box(-B.w / 2 + (k * B.w) / (near ? 6 : 1) + 0.003, -B.w / 2 + ((k + 1) * B.w) / (near ? 6 : 1) - 0.003, B.h - 0.05, B.h, -B.l / 2, B.l / 2, wd(k, 5));
  for (const s of [-1, 1]) {
    w.box(s * (B.w / 2 - 0.05) - 0.03, s * (B.w / 2 - 0.05) + 0.03, B.h - 0.12, B.h - 0.05, -B.l / 2, B.l / 2, mix(WOOD, DIRT, 0.4));
    for (const [z, r] of [[-0.55, 0.19], [0.5, 0.19]] as const) {
      const at = V(s * (B.w / 2 - 0.05), r, z);
      w.turn(at, V(s, 0, 0), [[-0.025, r - 0.03], [-0.025, r], [0.025, r], [0.025, r - 0.03], [-0.025, r - 0.03]], near ? 20 : 7, IRON);
      if (near) w.turn(at, V(s, 0, 0), [[-0.03, 0.04], [0.04, 0.04], [0.04, 0.001]], near ? 10 : 5, IRON);
      if (near) for (let k = 0; k < 6; k++) w.tube([at, at.clone().add(V(0, Math.cos(k * 1.047) * (r - 0.02), Math.sin(k * 1.047) * (r - 0.02)))], 0.012, 5, IRON);
      if (near) w.tube([at, V(s * (B.w / 2 - 0.05), B.h - 0.1, z)], 0.02, 5, IRON);
    }
  }
  w.tube([V(0, 0.3, B.l / 2 - 0.12), V(0, 0.5, B.l / 2 + 0.12), V(0, 1.0, B.l / 2 + 0.26)], 0.018, 6, IRON);
  w.tube([V(-0.18, 1.0, B.l / 2 + 0.26), V(0.18, 1.0, B.l / 2 + 0.26)], 0.018, 6, WOOD);
  place(a, w, new THREE.Matrix4().makeTranslation(B.x, gb, B.z));
  BARROW_CHURNS.forEach(([x, z], i) => churn(a, B.x + x, gb + B.h, B.z + z, 0.6 + i * 1.9, near));
  // The pigeon baskets, two and two: wicker, a slatted front to the river, a strap, a label; the tenants looking out.
  const P = BASKETS;
  const gp = ground(P.x, P.z);
  const one = [P.w - 0.02, P.h / 2 - 0.01, P.l / 2 - 0.02] as const;
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) {
    const c = new Airframe();
    c.shine = G.matt;
    const [bw, bh, bl] = [one[0] / 2, one[1], one[2] / 2];
    const tone = mix(WICKER, DIRT, 0.15 + 0.15 * speck(k, j, 4));
    if (near) {
      c.box(-bw + 0.02, bw - 0.02, 0.01, bh - 0.02, -bl + 0.012, bl - 0.012, mix(WICKER, BLACK, 0.75));
      for (let y = 0; y < 7; y++) for (const z of [-bl, bl]) c.tube([V(-bw, 0.02 + (y * (bh - 0.04)) / 6, z), V(bw, 0.02 + (y * (bh - 0.04)) / 6, z)], y % 6 ? 0.014 : 0.019, 5, mix(tone, BLACK, y % 2 ? 0.18 : 0));
      for (const x of [-bw, bw]) {
        for (const y of [0.02, bh - 0.02]) c.tube([V(x, y, -bl), V(x, y, bl)], 0.018, 5, tone);
        for (let i = 0; i <= 8; i++) c.tube([V(x, 0.02, -bl + (i * 2 * bl) / 8), V(x, bh - 0.02, -bl + (i * 2 * bl) / 8)], 0.0085, 4, tone);
      }
      for (let i = 0; i < 9; i++) c.box(-bw, bw, bh - 0.016, bh, -bl + (i * 2 * bl) / 9 + 0.004, -bl + ((i + 1) * 2 * bl) / 9 - 0.004, mix(tone, BLACK, i % 2 ? 0.14 : 0.02));
      c.box(-0.02, 0.02, 0, bh + 0.006, -bl - 0.02, bl + 0.02, hex(0x5b3a24));
      if (k) c.box(0.06, 0.18, bh + 0.001, bh + 0.005, -0.06, 0.03, CREAM);
      for (const x of [-1, 1]) for (const z of [-0.08, 0.07]) {
        // A head between the slats: grey, a green throat, an orange eye, a view.
        const at = V(x * (bw + 0.018), 0.13 + 0.03 * speck(z, k, j), z);
        c.shine = 0.24;
        c.turn(at.clone().add(V(-x * 0.05, -0.03, 0)), V(x, 0.7, 0), [[0, 0.03], [0.03, 0.026], [0.05, 0.026], [0.072, 0.018], [0.08, 0.001]], 9, (t) => (t < 0.03 ? hex(0x3f6a5c) : hex(0x77808a)));
        c.turn(at.clone().add(V(x * 0.012, 0.012, 0)), V(x, -0.15, 0), [[0, 0.008], [0.026, 0.001]], 5, hex(0x3a3634));
        c.shine = G.matt;
      }
    } else c.box(-bw, bw, 0, bh, -bl, bl, tone);
    place(a, c, new THREE.Matrix4().makeRotationY(0.05 * speck(k, j, 6)).setPosition(P.x, gp + (k * P.h) / 2, P.z + (j ? 1 : -1) * (P.l / 4)));
  }
  return a;
}
