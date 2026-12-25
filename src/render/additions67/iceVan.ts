/**
 * Gull Britannia (agent enrich3, O-98): the ice-cream van (docs/1967/additions-third.md C6): a small snub-nosed van of the
 * 1960s with a coachbuilt box, raspberry below and cream above, a hatch with a counter on its near side, the freezer and
 * the shelves behind the man's back, a cone on the roof; the chimes' horn is gone from its bracket and the garrison's tag
 * hangs there. No maker, no trader and no tune. Made from the plan's figures (src/gull/game/additions67.ts IV): body, cab,
 * counter and cone are solid. Frame: the nose towards -z, the hatch to -x.
 */
import * as THREE from 'three';
import { CONE_RACK, IV } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { paint, sideFrame, type Patch } from '../../gull/view/skin';
import { G, V, hex, mix, piece, roadWheel, speck, turnedBox, type GroundIn } from './kit67';
import { word } from './lettering';

const ROSE = hex(0xc4475f);
const CREAM = hex(0xf1e6c8);
const WHITE = hex(0xf3f0e6);
const BLUE = hex(0x3f7f95);
const DIRT = hex(0x5a4c3a);
const DARK = hex(0x1c1d1d);
const GLASS = hex(0x1d292d);
const SKY = hex(0x5d747d);
const CHROME = hex(0xccd0cf);
const STEEL = hex(0xb7bcbb);
const WAFER = hex(0xd9a45c);
const WAFER2 = hex(0xb27a38);
const ICE = hex(0xf7efdc);
const RED = hex(0x9a2418);
const UP = V(0, 1, 0);

const rect = (x0: number, x1: number, y0: number, y1: number, rgb: RGB, gloss: number, over?: number): Patch => ({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], rgb, gloss, ...(over ? { over } : {}) });
const pane = (x0: number, x1: number, y0: number, y1: number): Patch[] => {
  const w = x1 - x0;
  return [rect(x0 - 0.02, x1 + 0.02, y0 - 0.02, y1 + 0.02, DARK, 0.1), rect(x0, x1, y0, y1, GLASS, G.glass), { pts: [[x0 + w * 0.1, y0 + 0.01], [x0 + w * 0.3, y0 + 0.01], [x0 + w * 0.55, y1 - 0.01], [x0 + w * 0.35, y1 - 0.01]], rgb: mix(GLASS, SKY, 0.5), gloss: G.glass }];
};

/** A wafer cone with its ice, its point at (x, y, z), `h` m high: for the rack, and for the roof ten times the size. */
function cornet(a: Airframe, x: number, y: number, z: number, h: number, seg: number, ribs: boolean): void {
  const k = h / 0.156;
  a.shine = G.matt;
  a.turn(V(x, y, z), UP, [[0, 0.004 * k], [0.074 * k, 0.02 * k], [0.078 * k, 0.026 * k], [0.1 * k, 0.0285 * k]], seg, WAFER);
  if (ribs) for (let i = 0; i < 10; i++) for (const s of [-1, 1]) {
    const q = (t: number) => {
      const u = (i / 10) * Math.PI * 2 + s * t * 1.5;
      const r = (0.0045 + 0.016 * t) * k + 0.002;
      return V(x + Math.cos(u) * r, y + 0.074 * k * t, z + Math.sin(u) * r);
    };
    a.tube([q(0.02), q(0.35), q(0.68), q(0.98)], 0.0011 * k, 4, WAFER2);
  }
  a.shine = G.varnish;
  if (seg > 9) {
    const n = 34;
    a.tube(Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n;
      const t = u * Math.PI * 5.6;
      const r = 0.0165 * k * (1 - u) ** 0.8;
      return V(x + Math.cos(t) * r, y + (0.1 + 0.052 * u) * k, z + Math.sin(t) * r);
    }), Array.from({ length: n + 1 }, (_, i) => 0.0145 * k * (1 - (0.8 * i) / n)), 8, ICE);
  } else a.turn(V(x, y + 0.098 * k, z), UP, [[0, 0.03 * k], [0.022 * k, 0.026 * k], [0.04 * k, 0.014 * k], [0.058 * k, 0.001]], seg, ICE);
}

export function* iceVan(near: boolean, ground: GroundIn): Generator<unknown, Airframe> {
  const a = new Airframe();
  const h = IV.half;
  const skin = (p: THREE.Vector3): RGB => {
    const low = Math.max(0, Math.min(0.5, (0.72 - p.y) * 1.1 + (near ? 0.07 * speck(Math.round(p.x * 6), Math.round(p.y * 7), Math.round(p.z * 6)) * (p.y < 1 ? 1 : 0) : 0)));
    return mix(p.y > 1.06 ? CREAM : ROSE, DIRT, low);
  };
  // Below the waist: one skin from the snub nose to the tail.
  const b = new Airframe();
  b.shine = 0.24;
  b.loft([
    { z: IV.z0, w: 0.6, y0: 0.46, y1: 0.98, n: 3.2 },
    { z: IV.z0 + 0.05, w: 0.74, y0: 0.42, y1: 1.04, n: 3.6 },
    { z: IV.z0 + 0.22, w: h - 0.02, y0: 0.4, y1: 1.1, n: 4.4 },
    { z: IV.scuttle, w: h, y0: 0.4, y1: 1.16, n: 5 },
    { z: IV.box, w: h, y0: 0.4, y1: 1.16, n: 7 },
    { z: IV.z1, w: h, y0: 0.4, y1: 1.16, n: 9 },
  ], near ? 44 : 12, near ? 4 : 1, skin);
  // The cab: raked screen, round-cornered roof.
  b.loft([
    { z: IV.scuttle, w: h - 0.06, y0: 1.0, y1: 1.18, n: 5 },
    { z: IV.screen, w: h - 0.13, y0: 1.0, y1: IV.cabTop - 0.06, n: 4.6 },
    { z: IV.screen + 0.16, w: h - 0.13, y0: 1.0, y1: IV.cabTop, n: 4.6 },
    { z: IV.box + 0.02, w: h - 0.11, y0: 1.0, y1: IV.cabTop + 0.02, n: 4.6 },
  ], near ? 36 : 10, near ? 2 : 1, CREAM);
  const front = { at: V(0, 0, -1.4), u: V(-1, 0, 0), v: UP };
  if (near) {
    paint(b, front, [...pane(-0.6, -0.025, 1.24, 1.76), ...pane(0.025, 0.6, 1.24, 1.76), rect(-0.34, 0.34, 0.6, 0.8, DARK, 0.1), ...Array.from({ length: 5 }, (_, k) => rect(-0.32, 0.32, 0.62 + k * 0.036, 0.636 + k * 0.036, CHROME, G.metal, 0.006))], 0);
    for (const s of [-1, 1]) {
      const f = sideFrame(s, 0, -1.0);
      const u = (z: number) => (z + 1.0) * -s;
      const span = (z0: number, z1: number): [number, number] => [Math.min(u(z0), u(z1)), Math.max(u(z0), u(z1))];
      const [w0, w1] = span(-1.13, -0.72);
      const [d0, d1] = span(-1.36, -0.66);
      const seam = mix(ROSE, DARK, 0.7);
      paint(b, f, [...pane(w0, w1, 1.26, 1.74), rect(d0 - 0.005, d0 + 0.005, 0.5, 1.12, seam, 0.1, 0.003), rect(d1 - 0.005, d1 + 0.005, 0.5, 1.82, seam, 0.1, 0.003), rect(d0, d1, 0.5, 0.512, seam, 0.1, 0.003)], 0.3);
      // A blue line along the waist, a thin one under it.
      const [q0, q1] = [Math.min(u(-1.85), u(IV.z1 - 0.02)), Math.max(u(-1.85), u(IV.z1 - 0.02))];
      paint(b, f, [rect(q0, q1, 1.0, 1.05, BLUE, 0.2, 0.004), rect(q0, q1, 0.955, 0.967, CREAM, 0.2, 0.004)], 0.3);
    }
  } else {
    paint(b, front, [rect(-0.6, 0.6, 1.24, 1.76, GLASS, G.glass)], 0);
    for (const s of [-1, 1]) paint(b, sideFrame(s, 0, -1.0), [rect(-0.28, 0.13 * 1, 1.26, 1.74, GLASS, G.glass)], 0.3);
  }
  a.add(b);
  yield;
  // The coachbuilt box over the waist, its near side open at the hatch: panels, a roof with a round edge, the room within.
  const H = IV.hatch;
  const [z0, z1, y0, y1] = [IV.box, IV.z1, 1.12, IV.top];
  a.shine = 0.2;
  const wall = (x: number, za: number, zb: number, ya: number, yb: number, s: number) => a.flat([V(x, ya, za), V(x, ya, zb), V(x, yb, zb), V(x, yb, za)], V(s, 0, 0), CREAM);
  wall(h, z0, z1, y0, y1 - 0.06, 1);
  wall(-h, z0, H.z0, y0, y1 - 0.06, -1);
  wall(-h, H.z1, z1, y0, y1 - 0.06, -1);
  wall(-h, H.z0, H.z1, H.y1, y1 - 0.06, -1);
  a.flat([V(-h, y0, z1), V(h, y0, z1), V(h, y1 - 0.06, z1), V(-h, y1 - 0.06, z1)], V(0, 0, 1), CREAM);
  a.flat([V(-h, 1.7, z0), V(h, 1.7, z0), V(h, y1 - 0.06, z0), V(-h, y1 - 0.06, z0)], V(0, 0, -1), CREAM);
  for (const s of [-1, 1]) if (near) a.flat([V(s * (h - 0.12), y0, z0), V(s * h, y0, z0), V(s * h, 1.7, z0), V(s * (h - 0.12), 1.7, z0)], V(0, 0, -1), CREAM);
  // The roof: a lid with its edge rolled.
  const r = new Airframe();
  r.shine = 0.2;
  r.loft([{ z: z0 - 0.02, w: h - 0.04, y0: y1 - 0.1, y1: y1 - 0.03, n: 5 }, { z: z0 + 0.04, w: h + 0.02, y0: y1 - 0.1, y1, n: 5 }, { z: z1 - 0.04, w: h + 0.02, y0: y1 - 0.1, y1, n: 5 }, { z: z1 + 0.02, w: h - 0.04, y0: y1 - 0.1, y1: y1 - 0.03, n: 5 }], near ? 28 : 8, 1, ROSE);
  a.add(r);
  // Within: the back wall in white enamel, floor and ceiling and ends, dark at the corners.
  const xi = -0.1;
  const inside = mix(WHITE, DARK, 0.28);
  a.flat([V(xi, H.y0 - 0.02, H.z0), V(xi, H.y0 - 0.02, H.z1), V(xi, H.y1, H.z1), V(xi, H.y1, H.z0)], V(-1, 0, 0), inside);
  if (near) {
    a.flat([V(-h, H.y1, H.z0), V(xi, H.y1, H.z0), V(xi, H.y1, H.z1), V(-h, H.y1, H.z1)], V(0, -1, 0), mix(WHITE, DARK, 0.5));
    a.flat([V(-h, H.y0 - 0.03, H.z0), V(xi, H.y0 - 0.03, H.z0), V(xi, H.y0 - 0.03, H.z1), V(-h, H.y0 - 0.03, H.z1)], UP, STEEL);
    for (const [z, n] of [[H.z0, 1], [H.z1, -1]] as const) a.flat([V(-h, H.y0 - 0.03, z), V(xi, H.y0 - 0.03, z), V(xi, H.y1, z), V(-h, H.y1, z)], V(0, 0, n), mix(WHITE, DARK, 0.38));
    // The machine that makes it: a steel cabinet with its spout and handle; a shelf of wafers, a jar of sauce, a price card.
    a.shine = G.metal;
    a.box(-0.52, xi, H.y0 - 0.02, 1.62, 0.92, 1.3, STEEL);
    a.box(-0.535, -0.52, 1.5, 1.58, 0.98, 1.24, mix(STEEL, DARK, 0.6));
    a.turn(V(-0.56, 1.42, 1.11), V(0, -1, 0), [[0, 0.035], [0.05, 0.03], [0.07, 0.016], [0.07, 0.001]], 10, CHROME);
    a.tube([V(-0.52, 1.45, 1.11), V(-0.6, 1.47, 1.11), V(-0.64, 1.57, 1.11)], 0.012, 6, CHROME);
    a.shine = 0.7;
    a.turn(V(-0.64, 1.57, 1.11), UP, [[0, 0.018], [0.03, 0.02], [0.045, 0.001]], 8, RED);
    a.shine = G.paint;
    a.box(-0.3, xi, 1.62, 1.64, H.z0 + 0.03, 0.86, STEEL);
    for (let k = 0; k < 5; k++) a.turn(V(-0.2, 1.64, H.z0 + 0.11 + k * 0.14), UP, [[0, 0.03], [0.13 + 0.03 * Math.abs(speck(k, 1, 1)), 0.036], [0.17, 0.001]], 9, k % 2 ? WAFER : mix(WAFER, WAFER2, 0.4));
    for (const [z, c] of [[0.24, hex(0x8c1f2c)], [0.36, hex(0x4b2b18)], [0.48, hex(0xd9b14a)]] as const) {
      a.shine = 0.6;
      a.turn(V(-0.24, H.y0 - 0.02, z), UP, [[0, 0.04], [0.14, 0.04], [0.17, 0.02], [0.2, 0.018], [0.2, 0.001]], 10, c);
    }
    // The sliding panes, both pushed back; a rail; the flap over it propped on two stays, striped underneath and on top.
    a.shine = G.metal;
    for (const y of [H.y0 + 0.01, H.y1 - 0.01]) a.box(-h - 0.012, -h + 0.02, y - 0.012, y + 0.012, H.z0, H.z1, CHROME);
    for (const z of [H.z0, H.z1]) a.box(-h - 0.012, -h + 0.02, H.y0, H.y1, z - 0.012, z + 0.012, CHROME);
  }
  a.shine = G.paint;
  const flap = near ? 9 : 1;
  for (let k = 0; k < flap; k++) {
    const [p, q] = [H.z0 + ((H.z1 - H.z0) * k) / flap, H.z0 + ((H.z1 - H.z0) * (k + 1)) / flap];
    const c = near ? (k % 2 ? WHITE : ROSE) : mix(ROSE, WHITE, 0.45);
    const [i0, i1, o0, o1] = [V(-h, H.y1 + 0.02, p), V(-h, H.y1 + 0.02, q), V(-h - 0.52, H.y1 + 0.16, p), V(-h - 0.52, H.y1 + 0.16, q)];
    a.flat([i0, i1, o1, o0], V(-0.25, 1, 0), c);
    a.flat([i0, i1, o1, o0].map((v) => v.clone().add(V(0, -0.012, 0))), V(0.25, -1, 0), mix(c, DARK, 0.35));
    if (near) a.flat([o0, o1, V(o1.x - 0.015, o1.y - 0.09, q), V(o0.x - 0.015, o0.y - 0.09, p)], V(-1, 0, 0), c);
  }
  if (near) for (const z of [H.z0 + 0.02, H.z1 - 0.02]) a.tube([V(-h, 1.6, z), V(-h - 0.47, H.y1 + 0.14, z)], 0.008, 5, CHROME);
  // The counter, on its brackets.
  const C = IV.counter;
  a.shine = G.metal;
  a.box(C.x, -h, C.y - 0.035, C.y, H.z0 - 0.04, H.z1 + 0.04, STEEL);
  if (near) for (const z of [H.z0 + 0.1, H.z1 - 0.1]) a.tube([V(C.x + 0.05, C.y - 0.04, z), V(-h, C.y - 0.24, z)], 0.011, 5, CHROME);
  yield;
  if (near) {
    // The rack of cones: a tray with six holes, five of them filled and one of those spoken for.
    const R = CONE_RACK;
    a.shine = G.metal;
    const [rx, rz, ry] = [0.075, 0.125, R.y + 0.075];
    for (const s of [-1, 1]) for (const t of [-1, 1]) a.tube([V(R.x + s * rx, R.y, R.z + 0.08 + t * rz), V(R.x + s * rx, ry, R.z + 0.08 + t * rz)], 0.005, 5, CHROME);
    a.box(R.x - rx - 0.01, R.x + rx + 0.01, ry - 0.005, ry, R.z + 0.08 - rz - 0.01, R.z + 0.08 + rz + 0.01, STEEL);
    for (const [k, [x, z]] of ([[0, 0], [0.045, 0.085], [-0.045, 0.085], [0.045, 0.16], [0.045, 0.0]] as const).entries()) {
      if (k === 0) {
        const c = new Airframe();
        cornet(c, 0, 0, 0, 0.156, 10, true);
        piece(a, 'cone', c, new THREE.Matrix4().makeTranslation(R.x - 0.03, R.y + 0.012, R.z));
      } else a.turn(V(R.x + x, R.y + 0.012, R.z + z), UP, [[0, 0.004], [0.074, 0.02], [0.078, 0.026], [0.1, 0.0285], [0.1, 0.024], [0.07, 0.001]], 9, WAFER);
    }
    // Napkins under a pebble; the money tin; the price card in the hatch.
    a.shine = G.matt;
    turnedBox(a, V(-1.0, C.y + 0.012, 0.72), [0.12, 0.024, 0.12], 0, 0.2, 0, WHITE);
    a.turn(V(-1.0, C.y + 0.024, 0.72), UP, [[0, 0.03], [0.016, 0.028], [0.024, 0.001]], 8, hex(0x7b7a74));
    a.shine = 0.45;
    a.turn(V(-0.98, C.y, 1.26), UP, [[0, 0.05], [0.07, 0.05], [0.07, 0.046], [0.02, 0.044], [0.02, 0.001]], 12, BLUE);
    // The words: over the hatch, along the far side, and the garrison's permit on the panel by the hatch.
    const sign = (x: number, s: number) => {
      const p = new Airframe();
      p.shine = G.paint;
      p.box(x - 0.012, x + 0.012, y1 - 0.02, y1 + 0.34, 0.12, 1.98, CREAM);
      word(p, sideFrame(s, y1 + 0.16, 1.05), 'ICES', 0.26, ROSE, 0.17);
      a.add(p);
    };
    sign(-h + 0.03, -1);
    sign(h - 0.03, 1);
    const plate = new Airframe();
    plate.shine = G.paint;
    plate.box(-h - 0.012, -h, 1.3, 1.68, -0.56, 0.04, WHITE);
    word(plate, sideFrame(-1, 1.58, -0.26), 'ПЛОМБИР', 0.095, RED, 0.17);
    word(plate, sideFrame(-1, 1.43, -0.26), 'PERMIT 14', 0.075, DARK, 0.17);
    a.add(plate);
    // The far side's window, and the back door with its handle, lamps, a number plate with nothing anybody could trace.
    a.shine = G.glass;
    a.flat([V(h + 0.004, 1.35, 0.3), V(h + 0.004, 1.35, 1.3), V(h + 0.004, 1.85, 1.3), V(h + 0.004, 1.85, 0.3)], V(1, 0, 0), GLASS);
    a.flat([V(-0.4, 1.4, z1 + 0.004), V(0.4, 1.4, z1 + 0.004), V(0.4, 1.95, z1 + 0.004), V(-0.4, 1.95, z1 + 0.004)], V(0, 0, 1), GLASS);
    a.shine = G.metal;
    a.tube([V(0.46, 1.2, z1 + 0.01), V(0.46, 1.2, z1 + 0.045), V(0.36, 1.2, z1 + 0.045)], 0.01, 6, CHROME);
    for (const s of [-1, 1]) {
      a.shine = 0.7;
      a.turn(V(s * 0.68, 0.72, z1), V(0, 0, 1), [[0, 0.045], [0.02, 0.04], [0.03, 0.001]], 12, hex(0xa3130d));
      a.shine = G.metal;
      a.turn(V(s * 0.56, 0.74, IV.z0 + 0.1), V(s * 0.1, 0, -1), [[-0.05, 0.1], [0.04, 0.105], [0.055, 0.098], [0.055, 0.086]], 18, CHROME);
      a.shine = G.glass;
      a.turn(V(s * 0.56, 0.74, IV.z0 + 0.1), V(s * 0.1, 0, -1), [[0.045, 0.09], [0.075, 0.055], [0.082, 0.001]], 16, hex(0xcfd6d2));
      a.shine = G.paint;
      a.tube([V(s * 0.8, 1.2, -1.42), V(s * 0.98, 1.3, -1.5)], 0.009, 5, CHROME);
      turnedBox(a, V(s * 0.99, 1.38, -1.5), [0.12, 0.16, 0.02], 0, s * 0.2, 0, CHROME);
      a.shine = G.matt;
      a.tube([V(s * 0.28, 1.2, -1.5), V(s * 0.12, 1.55, -1.33)], 0.007, 4, DARK);
    }
    // Bumpers; and on the cab's roof the bracket where the chimes were, two bare wires and the garrison's tag on string.
    a.shine = G.metal;
    a.tube([V(-0.8, 0.46, -1.88), V(-0.55, 0.46, IV.z0 - 0.06), V(0.55, 0.46, IV.z0 - 0.06), V(0.8, 0.46, -1.88)], 0.045, 8, CHROME);
    a.tube([V(-0.8, 0.46, IV.z1 + 0.05), V(0.8, 0.46, IV.z1 + 0.05)], 0.04, 8, CHROME);
    a.box(-0.16, 0.16, IV.cabTop + 0.01, IV.cabTop + 0.035, -0.92, -0.78, STEEL);
    a.shine = G.matt;
    for (const s of [-1, 1]) a.tube([V(s * 0.05, IV.cabTop + 0.03, -0.85), V(s * 0.09, IV.cabTop + 0.13, -0.9), V(s * 0.14, IV.cabTop + 0.1, -0.98)], 0.005, 4, s > 0 ? RED : DARK);
    turnedBox(a, V(-0.14, IV.cabTop + 0.06, -0.99), [0.1, 0.006, 0.16], 0.4, 0.3, 0, hex(0xc9b27a));
  }
  // The cone on the roof.
  cornet(a, 0, IV.top - 0.02, IV.cone.z, IV.cone.top - IV.top + 0.02, near ? 18 : 7, near);
  yield;
  // Under it, and the four wheels.
  a.shine = G.matt;
  a.box(-0.6, 0.6, 0.28, 0.44, IV.z0 + 0.3, IV.z1 - 0.1, DARK);
  const W = IV.wheel;
  for (const s of [-1, 1]) for (const z of [W.z0, W.z1]) {
    a.shine = G.matt;
    if (near) {
      // The arch, a dark eyebrow over the wheel.
      const n = 12;
      a.tube(Array.from({ length: n + 1 }, (_, i) => V(s * (h - 0.004), W.r + Math.sin((i / n) * Math.PI) * (W.r + 0.06), z - Math.cos((i / n) * Math.PI) * (W.r + 0.06))), 0.018, 5, mix(ROSE, DARK, 0.6));
    }
    roadWheel(a, V(s * (h - W.w / 2 + 0.012), W.r + ground(s * h, z) * 0.6, z), s, W.r, W.w, CREAM, near);
  }
  return a;
}
