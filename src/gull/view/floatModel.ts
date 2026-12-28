/**
 * The garrison's courier seaplane, her launch and their two buoys, as drawn (docs/1967/seaplanes.md): a fabric-winged
 * biplane with one radial engine, on two floats. Made from the plan's own figures (FP, FLOAT_LAUNCH, FLOAT_BUOY:
 * src/gull/game/seaplanes.ts), so that what is drawn is what a gull stands on; the wires, the bridle, the aerial, the
 * pitot head, the float's rudders and the launch's gear are drawing only. Her name, number and stars are cut into her
 * paint. One skin for each thing near to and a plain one far off. Frame: x starboard, y up from the waterline as she
 * lies, nose towards −z.
 */
import * as THREE from 'three';
import { G, V, floor, hanging, hex, lines, mix, piece, planks, rail, shift, speck, transom, turnedBox } from '../../render/additions67/kit67';
import { word } from '../../render/additions67/lettering';
import { BUOY_BACK, FLOAT_BUOY, FLOAT_LAUNCH, FLOAT_NAME, FLOAT_NUMBER, FP, LAUNCH_BUOY } from '../game/seaplanes';
import { Airframe, type Station } from './heliKit';
import type { RGB } from './jetModels';
import { LAID, numberPatches, paint, sideFrame, starPatches, type Patch } from './skin';

const GREY = hex(0x7d8a8f);
const PALE = hex(0xb4c1c6);
const SEAM = hex(0x4b5458);
const DARK = hex(0x151718);
const OIL = hex(0x2c2620);
const GLASS = hex(0x2a3a40);
const METAL = hex(0x9b9ea0);
const YELLOW = hex(0xe0a61e);
const WHITE = hex(0xe9e9e2);
const ROPE = hex(0xa58d62);
const WIRE = hex(0x5c6163);
const RUST = hex(0x6b3a26);
const WEED = hex(0x3c4630);

const [U, L, F, C, B, P] = [FP.upper, FP.lower, FP.float, FP.cowl, FP.cabin, FP.prop];
const wingY = (w: typeof U | typeof L, x: number) => w.y + w.rise * Math.abs(x);

/** Grey above, pale below, with dirt laid by place; oil and soot run back from the cowling down her starboard side. */
function bodyPaint(p: THREE.Vector3): RGB {
  const base = p.y > 2.45 + 0.09 * Math.max(0, p.z) ? GREY : PALE;
  const soot = p.x > 0.35 && p.y < 3 && p.z > -4.9 && p.z < 1.5 ? 0.5 * Math.max(0, 1 - Math.abs(p.y - 2.45 - 0.02 * p.z) / 0.35) * (1 - (p.z + 4.9) / 6.4) : 0;
  return mix(mix(base, DARK, 0.04 + 0.03 * speck(p.x, p.y, p.z)), OIL, soot);
}

const BODY: readonly Station[] = [
  { z: C.z1 - 0.12, w: 0.72, y0: C.y - 0.72, y1: C.y + 0.74, n: 2.1 },
  { z: -4.0, w: 0.82, y0: 1.98, y1: 3.86, n: 2.8 },
  { z: -3.2, w: B.w - 0.02, y0: B.y0 + 0.02, y1: B.y1 - 0.02, n: 4 },
  { z: 0.6, w: B.w - 0.02, y0: B.y0 + 0.02, y1: B.y1 - 0.04, n: 4 },
  { z: B.z1, w: 0.84, y0: B.y0 + 0.14, y1: B.y1 - 0.08, n: 3.6 },
  { z: 3.1, w: 0.58, y0: 2.22, y1: 3.72, n: 3 },
  { z: 4.5, w: 0.33, y0: 2.62, y1: 3.6, n: 2.6 },
  { z: 5.9, w: 0.09, y0: 3.02, y1: 3.45, n: 2.2 },
];

function fuselage(a: Airframe, near: boolean): void {
  const b = new Airframe();
  b.shine = G.paint;
  b.loft(BODY, near ? 28 : 10, near ? 4 : 1, bodyPaint);
  const marks = (s: number): Patch[] => {
    const u = (z: number) => -s * z;
    const p: Patch[] = [];
    const line = (z0: number, y0: number, z1: number, y1: number, w = 0.009) => {
      const [du, dv] = [u(z1) - u(z0), y1 - y0];
      const l = Math.hypot(du, dv);
      const [ox, oy] = [(-dv / l) * w, (du / l) * w];
      p.push({ pts: [[u(z0) - ox, y0 - oy], [u(z1) - ox, y1 - oy], [u(z1) + ox, y1 + oy], [u(z0) + ox, y0 + oy]], rgb: SEAM, mix: 0.75, over: LAID });
    };
    const disc = (z: number, y: number, r: number, rgb: RGB, gloss: number): Patch => ({ pts: Array.from({ length: 14 }, (_, k) => [u(z) + Math.cos((k / 14) * 6.2832) * r, y + Math.sin((k / 14) * 6.2832) * r] as const), rgb, gloss });
    if (near) {
      for (const z of [-3.95, -2.7, -1.55, -0.4, 0.75, 1.75, 2.6, 3.45, 4.3, 5.1]) line(z, 1.9, z, 3.9);
      line(-4.4, 2.98, 5.7, 3.24);
      line(-4.4, 2.2, 1.7, 2.2);
    }
    // Four round windows a side, each in its ring.
    for (const z of [-2.12, -0.98, 0.18, 1.3]) p.push(disc(z, 3.12, 0.255, SEAM, 0), disc(z, 3.12, 0.2, GLASS, G.glass));
    // The cargo door on her port side, with the small door in it and its handle.
    if (s < 0) {
      const door = (z0: number, z1: number, y0: number, y1: number, w: number) => {
        line(z0, y0, z1, y0, w);
        line(z0, y1, z1, y1, w);
        line(z0, y0, z0, y1, w);
        line(z1, y0, z1, y1, w);
      };
      door(0.72, 2.15, 2.0, 3.6, 0.014);
      if (near) {
        door(0.98, 1.76, 2.08, 3.5, 0.009);
        p.push({ pts: [[u(1.7), 2.72], [u(1.5), 2.72], [u(1.5), 2.76], [u(1.7), 2.76]], rgb: DARK });
      }
    }
    // Her number, a stencil two strokes thick, abaft the door.
    for (const [dx, dy] of [[-0.018, -0.018], [0.018, -0.018], [-0.018, 0.018], [0.018, 0.018]] as const) {
      p.push(...numberPatches(FLOAT_NUMBER, 0.72, YELLOW).map((q) => ({ ...q, pts: q.pts.map(([x, y]) => [x + dx + u(3.0), y + dy + 2.95] as const) })));
    }
    return p;
  };
  for (const s of [1, -1]) paint(b, sideFrame(s, 0, 0), marks(s), 0);
  if (near) {
    // Her name under the cockpit, both sides, in the garrison's block letters.
    for (const s of [1, -1]) word(b, sideFrame(s, 2.62, -3.3), FLOAT_NAME, 0.2, WHITE);
    b.shine = G.matt;
    // The step under the door, a rubbing strake, the filler caps.
    b.box(-0.98, -0.8, 1.86, 1.9, 1.1, 1.7, SEAM);
  }
  a.add(b);
  // The cockpit: a framed greenhouse on her shoulders, its side panes bulged out so that a pilot may look down.
  const g = new Airframe();
  g.shine = G.glass;
  g.loft([{ z: -4.28, w: 0.4, y0: 3.55, y1: 3.8, n: 2.8 }, { z: -3.92, w: 0.86, y0: 3.4, y1: 4.18, n: 3.4 }, { z: -3.4, w: 0.98, y0: 3.38, y1: 4.3, n: 3.6 }, { z: -2.86, w: 0.94, y0: 3.4, y1: 4.28, n: 3.6 }, { z: -2.7, w: 0.7, y0: 3.5, y1: 4.2, n: 3 }], near ? 22 : 8, near ? 3 : 1, GLASS);
  for (const s of [1, -1]) {
    const f: Patch[] = [];
    for (const z of [-4.05, -3.66, -3.24, -2.8]) f.push({ pts: [[-s * z - 0.022, 3.3], [-s * z + 0.022, 3.3], [-s * z + 0.022, 4.35], [-s * z - 0.022, 4.35]], rgb: GREY, gloss: G.paint });
    f.push({ pts: [[-s * -4.3, 3.3], [-s * -2.6, 3.3], [-s * -2.6, 3.52], [-s * -4.3, 3.52]], rgb: GREY, gloss: G.paint });
    if (near) f.push({ pts: [[-s * -4.3, 3.84], [-s * -2.6, 3.84], [-s * -2.6, 3.87], [-s * -4.3, 3.87]], rgb: GREY, gloss: G.paint });
    paint(g, sideFrame(s, 0, 0), f, 0);
  }
  paint(g, { at: V(0, 0, -4.4), u: V(-1, 0, 0), v: V(0, 1, 0) }, [-0.42, 0, 0.42].map((x) => ({ pts: [[x - 0.02, 3.5], [x + 0.02, 3.5], [x + 0.02, 4.4], [x - 0.02, 4.4]], rgb: GREY, gloss: G.paint })), 0);
  g.shine = G.paint;
  g.box(-0.62, 0.62, 4.27, 4.32, -3.75, -2.8, GREY);
  a.add(near ? glazed(g) : g);
  if (near) {
    // What is seen through the panes: two seats, the coaming, the wheel on its column, the bulkhead. (The two in them are
    // the crew's: src/gull/game/floatCrew.ts.)
    a.shine = G.matt;
    a.box(-0.8, 0.8, 3.5, 4.2, -2.82, -2.78, hex(0x39413f));
    for (const s of [1, -1]) a.box(s * 0.4 - 0.2, s * 0.4 + 0.2, 3.6, 4.02, -3.1, -3.02, hex(0x4a3524));
    a.box(-0.42, 0.42, 3.62, 3.86, -3.98, -3.86, DARK);
    a.tube(Array.from({ length: 9 }, (_, k) => V(-0.4 + Math.cos((k / 8) * Math.PI) * 0.15, 3.86 + Math.sin((k / 8) * Math.PI) * 0.12, -3.74)), 0.014, 5, DARK);
  }
}

/** A framed glasshouse with the panes let out and the frames seen from both sides. */
function glazed(g: Airframe): Airframe {
  const o = new Airframe();
  for (let i = 0; i < g.gloss.length; i += 3) {
    if (g.gloss[i]! > 0.9) continue;
    for (const [order, k] of [[[0, 1, 2], 1], [[0, 2, 1], -1]] as const) for (const c of order) {
      const j = 3 * (i + c);
      o.pos.push(g.pos[j]!, g.pos[j + 1]!, g.pos[j + 2]!);
      o.col.push(g.col[j]!, g.col[j + 1]!, g.col[j + 2]!);
      o.nor.push(k * g.nor[j]!, k * g.nor[j + 1]!, k * g.nor[j + 2]!);
      o.gloss.push(g.gloss[i + c]!);
    }
  }
  return o;
}

function engine(a: Airframe, near: boolean): void {
  const seg = near ? 28 : 10;
  const at = V(0, C.y, 0);
  a.shine = G.paint;
  // The cowling's ring with its rolled lip, a gap, and the gills.
  a.turn(at, V(0, 0, 1), [[C.z0 + 0.1, 0.5], [C.z0 + 0.01, 0.55], [C.z0, 0.6], [C.z0 + 0.06, 0.68], [C.z0 + 0.3, C.r], [-4.85, C.r], [-4.62, C.r - 0.03], [C.z1, 0.7]], seg, (z) => (z > -4.84 && z < -4.7 ? SEAM : mix(GREY, DARK, 0.05)));
  a.shine = G.matt;
  a.turn(at, V(0, 0, 1), [[C.z0 + 0.1, 0.5], [C.z0 + 0.5, 0.62], [C.z0 + 0.5, 0.001]], seg, DARK);
  // The crankcase and nine finned cylinders behind the propeller.
  a.shine = G.metal;
  a.turn(at, V(0, 0, 1), [[-6.2, 0.001], [-6.2, 0.12], [-6.05, 0.2], [-5.8, 0.24], [-5.6, 0.26]], near ? 14 : 6, hex(0x6f7678));
  if (near) {
    for (let k = 0; k < 9; k++) {
      const t = (k / 9) * Math.PI * 2 + Math.PI / 2;
      const d = V(Math.cos(t), Math.sin(t), 0);
      a.shine = 0.3;
      a.turn(at.clone().setZ(-5.78), d, [[0.22, 0.11], [0.29, 0.11], [0.29, 0.135], [0.33, 0.135], [0.33, 0.11], [0.37, 0.11], [0.37, 0.135], [0.41, 0.135], [0.41, 0.11], [0.45, 0.11], [0.45, 0.13], [0.55, 0.12], [0.55, 0.001]], 10, hex(0x4a4d4c), true);
      const e = V(-d.y, d.x, 0);
      a.tube([at.clone().setZ(-5.92).addScaledVector(d, 0.2).addScaledVector(e, 0.04), at.clone().setZ(-5.92).addScaledVector(d, 0.52).addScaledVector(e, 0.05)], 0.014, 4, METAL);
    }
    a.shine = G.paint;
    for (const s of [1, -1]) for (let k = 0; k < 6; k++) {
      const t = -0.9 + k * 0.36;
      const q = V(s * Math.cos(t) * (C.r + 0.004), C.y + Math.sin(t) * (C.r + 0.004), -4.86);
      a.tube([q, q.clone().add(V(s * Math.cos(t) * 0.05, Math.sin(t) * 0.05, 0.24))], 0.022, 5, SEAM);
    }
  }
  // The exhaust's one fat pipe, low on her starboard side, burnt brown.
  a.shine = 0.2;
  a.tube([V(0.5, 2.5, -4.9), V(0.78, 2.42, -4.62), V(0.92, 2.38, -4.2), V(0.96, 2.36, -3.7)], [0.1, 0.11, 0.11, 0.1], near ? 10 : 5, RUST);
  // The oil cooler's scoop underneath, and the carburettor's intake over the cowling.
  a.shine = G.paint;
  a.loft([{ z: -5.0, w: 0.2, y0: 2.06, y1: 2.4 }, { z: -4.5, w: 0.26, y0: 1.98, y1: 2.4 }, { z: -3.6, w: 0.1, y0: 1.86, y1: 2.1 }], near ? 12 : 5, near ? 3 : 1, (p) => (p.z < -4.95 ? DARK : PALE));
  a.loft([{ z: -5.72, w: 0.13, y0: 3.62, y1: 3.84 }, { z: -5.2, w: 0.15, y0: 3.6, y1: 3.86 }, { z: -4.3, w: 0.1, y0: 3.5, y1: 3.76 }], near ? 10 : 5, near ? 2 : 1, (p) => (p.z < -5.65 ? DARK : GREY));
}

/** One wing, both halves: fabric over ribs, so it sags a finger between them; slats along the upper one's nose. */
function wing(a: Airframe, w: typeof U | typeof L, s: number, root: number, near: boolean): void {
  const f = new Airframe();
  const n = near ? 22 : 2;
  const ribs = Array.from({ length: n + 1 }, (_, i) => {
    const x = root + ((w.half - 0.45 - root) * i) / n;
    const sag = near && i % 2 ? 0.93 : 1;
    return { le: V(s * x, wingY(w, x) + 0.02, w.le), te: V(s * x, wingY(w, x) - 0.05, w.te), t: w.t * sag };
  });
  // The tip, rounded in plan.
  for (const [k, c] of near ? ([[0.5, 0.93], [0.82, 0.74], [1, 0.42]] as const) : ([[1, 0.6]] as const)) {
    const x = w.half - 0.45 + 0.45 * k;
    const mid = (w.le + w.te) / 2;
    const h = ((w.te - w.le) / 2) * c;
    ribs.push({ le: V(s * x, wingY(w, x) + 0.02, mid - h), te: V(s * x, wingY(w, x) - 0.04, mid + h), t: w.t * (0.35 + 0.6 * c) });
  }
  f.shine = G.paint;
  f.foil(ribs, V(0, 1, 0), (p) => {
    const under = p.y < wingY(w, p.x) - 0.02;
    const soot = !under && w === L && p.x > 0 && p.x < 2 ? 0.25 : 0;
    return mix(mix(under ? PALE : GREY, DARK, 0.03 + 0.025 * speck(p.x, p.y, p.z)), OIL, soot);
  }, near ? 'full' : 'thin');
  const lines2: Patch[] = [];
  const strip = (x0: number, z0: number, x1: number, z1: number, k = 0.012, rgb: RGB = SEAM, m = 0.8) => {
    const [dx, dz] = [x1 - x0, z1 - z0];
    const l = Math.hypot(dx, dz);
    const [ox, oz] = [(-dz / l) * k, (dx / l) * k];
    lines2.push({ pts: [[s * (x0 - ox), -(z0 - oz)], [s * (x1 - ox), -(z1 - oz)], [s * (x1 + ox), -(z1 + oz)], [s * (x0 + ox), -(z0 + oz)]], rgb, mix: m, over: LAID });
  };
  if (near) {
    // The slat's edge, the aileron's hinge and its ends, and a tape over every rib.
    if (w === U) strip(1.1, U.le + 0.4, U.half - 0.6, U.le + 0.4);
    const hinge = w.te - 0.52;
    strip(root + 0.5, hinge, w.half - 0.55, hinge);
    for (const x of [root + 0.5, w.half * 0.58, w.half - 0.55]) strip(x, hinge, x, w.te - 0.03);
    for (let i = 2; i < 22; i += 2) {
      const x = root + ((w.half - 0.45 - root) * i) / 22;
      strip(x, w.le + 0.12, x, w.te - 0.06, 0.018, WHITE, 0.16);
    }
  }
  const at = V(0, w.y, 0);
  if (near) for (const u of [1, -1]) paint(f, { at, u: V(u, 0, 0), v: V(0, 0, -1) }, u > 0 ? lines2 : lines2.map((q) => ({ ...q, pts: q.pts.map(([x, y]) => [-x, y] as const) })), 0);
  // A star on top of the upper wing and under the lower one.
  const star = V(s * (w === U ? 6.9 : 5.0), w.y, (w.le + w.te) / 2);
  paint(f, w === U ? { at: star, u: V(1, 0, 0), v: V(0, 0, -1) } : { at: star, u: V(-1, 0, 0), v: V(0, 0, -1) }, starPatches(0.62).map((q) => ({ ...q, front: true })), 0.03);
  a.add(f);
}

function rigging(a: Airframe, near: boolean): void {
  const bar = (p: THREE.Vector3, q: THREE.Vector3, r: number, rgb: RGB) => a.tube([p, q], r, near ? 6 : 3, rgb);
  for (const s of [1, -1]) {
    // One broad strut each side between the wings: an I, with a foot on each.
    const x = s * FP.strutX;
    a.shine = G.paint;
    a.foil([{ le: V(x, wingY(L, x) + 0.1, -2.35), te: V(x, wingY(L, x) + 0.1, -1.1), t: 0.1 }, { le: V(x, wingY(L, x) + 0.35, -1.9), te: V(x, wingY(L, x) + 0.35, -1.5), t: 0.13 }, { le: V(x, wingY(U, x) - 0.35, -1.95), te: V(x, wingY(U, x) - 0.35, -1.55), t: 0.13 }, { le: V(x, wingY(U, x) - 0.08, -2.5), te: V(x, wingY(U, x) - 0.08, -1.1), t: 0.1 }], V(1, 0, 0), GREY, near ? 'full' : 'thin');
    if (!near) continue;
    a.shine = G.metal;
    // Flying and landing wires, in pairs.
    for (const z of [-2.2, -2.08, -1.3]) bar(V(s * 0.95, wingY(L, 0.95) + 0.1, z), V(x, wingY(U, x) - 0.15, z), 0.008, WIRE);
    for (const z of [-2.0, -1.4]) bar(V(s * 0.75, 3.95, z), V(x, wingY(L, x) + 0.14, z), 0.008, WIRE);
  }
  // The upper wing stands on the cabin's roof by its middle.
  a.shine = G.paint;
  a.box(-0.62, 0.62, B.y1 - 0.1, U.y + 0.02, U.le + 0.35, U.te - 0.05, GREY);
}

function tail(a: Airframe, near: boolean): void {
  const T = FP.tailplane;
  const N = FP.fin;
  a.shine = G.paint;
  for (const s of [1, -1]) {
    const ribs = (near ? [0.05, 1, 2, 2.9, 3.3, 3.52, T.half] : [0.05, 3, T.half]).map((x) => {
      const k = x > 2.9 ? Math.sqrt(Math.max(0.12, 1 - ((x - 2.9) / 0.72) ** 2)) : 1;
      return { le: V(s * x, T.y, T.z1 - (T.z1 - T.z0) * k), te: V(s * x, T.y, T.z1 - 0.12 * (1 - k)), t: 0.14 };
    });
    a.foil(ribs, V(0, 1, 0), (p) => (near && Math.abs(p.z - 5.35) < 0.03 ? SEAM : mix(p.y < T.y ? PALE : GREY, DARK, 0.03)), near ? 'full' : 'thin');
    a.tube([V(s * 0.2, 2.85, 5.0), V(s * 2.1, T.y - 0.05, 5.1)], 0.028, 6, GREY);
  }
  // The fin and rudder: tall, its top round, the rudder's horn balance.
  const f = new Airframe();
  f.shine = G.paint;
  f.foil((near ? [3.3, 3.9, 4.6, 5.15, 5.45, 5.64, N.top] : [3.3, 4.9, N.top]).map((y) => {
    const k = y > 5.1 ? 1 - ((y - 5.1) / (N.top - 5.1)) ** 2 * 0.62 : 1;
    const le = N.z0 + 0.42 * ((y - 3.3) / 2.4);
    const mid = 5.5;
    return { le: V(0, y, mid - (mid - le) * k), te: V(0, y, mid + (N.z1 - mid) * k), t: 0.15 };
  }), V(1, 0, 0), (p) => mix(GREY, DARK, 0.03 + 0.02 * speck(p.x, p.y, p.z)), near ? 'full' : 'thin');
  for (const s of [1, -1]) {
    const at = { at: V(0, 4.72, 5.28), u: V(0, 0, -s), v: V(0, 1, 0) };
    if (near) paint(f, at, [{ pts: [[-s * 0.2 - 0.012, -1.3], [-s * 0.2 + 0.012, -1.3], [-s * 0.2 + 0.012, 1], [-s * 0.2 - 0.012, 1]], rgb: SEAM, over: LAID }], 0);
    paint(f, at, starPatches(0.42), 0);
  }
  a.add(f);
}

/** A float on its own middle line: flat-sided, a vee bottom with a step, a deck with hatches, bollards and a rudder. */
function float(a: Airframe, side: number, near: boolean): void {
  const b = new Airframe();
  const H = F.half;
  type Cut = readonly [z: number, w: number, deck: number, chine: number, keel: number];
  const cuts: readonly Cut[] = [
    [F.z0, 0.05, 0.42, 0.3, 0.2], [F.z0 + 0.35, 0.24, F.deck, 0.16, -0.14], [F.z0 + 0.95, 0.4, F.deck, -0.04, -0.42], [F.z0 + 1.9, H, F.deck, -0.2, -0.62], [-2.6, H, F.deck, -0.28, F.keel],
    [F.step, H, F.deck, -0.3, F.keel], [F.step + 0.02, H * 0.98, F.deck, -0.2, -0.56], [0.8, H * 0.9, F.deck, -0.12, -0.42], [2.2, H * 0.66, F.deck - 0.02, 0, -0.18], [F.z1, H * 0.3, F.deck - 0.06, 0.18, 0.1],
  ];
  const pick = near ? cuts : cuts.filter((_, i) => i !== 1 && i !== 3 && i !== 7);
  const wet = (p: THREE.Vector3): RGB => mix(p.y > 0.09 ? PALE : p.y > 0 ? mix(PALE, WEED, 0.55) : hex(0x46544f), DARK, 0.04 + 0.03 * speck(p.x, p.y * 2, p.z));
  b.shine = G.paint;
  for (const s of [1, -1]) {
    const inside = (i: number) => V(0, 0.1, pick[i]![0]);
    // Her side, cut level at the water's edge and a hand over it, so that the weed's line is a line.
    b.sheet(pick.map(([z, w, d, c]) => [c, Math.max(c, 0.0), Math.max(c, 0.09), d].map((y, i) => V(s * w * (i === 3 ? 0.97 : 1), y, z))), false, wet, inside);
    b.sheet(pick.map(([z, w, , c, k]) => [V(0, k, z), V(s * w * 0.55, k + (c - k) * 0.6, z), V(s * w, c, z)]), false, wet, inside);
    b.sheet(pick.map(([z, w, d]) => [V(0, d + 0.03, z), V(s * w * 0.97, d, z)]), false, (p) => mix(GREY, DARK, 0.06 + 0.04 * speck(p.x, 1, p.z)), () => V(0, -9, 0));
    if (near) b.tube(pick.slice(0, 6).map(([z, w, , c]) => V(s * (w + 0.012), c, z)), 0.02, 5, SEAM);
  }
  const end = pick[pick.length - 1]!;
  b.box(-end[1], end[1], end[3], end[2], end[0] - 0.02, end[0], PALE);
  if (near) {
    b.shine = G.matt;
    for (const z of [-4.9, -3.4, -0.6, 1.1]) b.turn(V(0, F.deck + 0.02, z), V(0, 1, 0), [[0, 0.13], [0.035, 0.13], [0.04, 0.11], [0.04, 0.001]], 12, SEAM);
    // A strip to walk on, a cleat at each end, a rubber on the nose.
    b.box(-0.17, 0.17, F.deck + 0.01, F.deck + 0.036, -2.9, 0.6, hex(0x2f3536));
    b.shine = G.metal;
    for (const z of [F.z0 + 0.7, 2.4]) {
      b.tube([V(-0.09, F.deck + 0.09, z), V(0.09, F.deck + 0.09, z)], 0.018, 5, METAL);
      b.tube([V(0, F.deck, z), V(0, F.deck + 0.09, z)], 0.02, 5, METAL);
    }
    b.shine = G.matt;
    b.loft([{ z: F.z0 - 0.06, w: 0.03, y0: 0.28, y1: 0.38 }, { z: F.z0 + 0.05, w: 0.1, y0: 0.2, y1: 0.44 }, { z: F.z0 + 0.16, w: 0.12, y0: 0.2, y1: 0.44 }], 8, 2, DARK);
    // The water rudder, down, on its post at the stern.
    b.shine = G.paint;
    b.foil([{ le: V(0, 0.42, F.z1 + 0.02), te: V(0, 0.42, F.z1 + 0.2), t: 0.05 }, { le: V(0, -0.3, F.z1 + 0.04), te: V(0, -0.34, F.z1 + 0.42), t: 0.03 }], V(1, 0, 0), GREY, 'thin');
  }
  shift(a, b, side * F.x, 0, 0);
}

function gear(a: Airframe, near: boolean): void {
  const seg = near ? 8 : 4;
  a.shine = G.paint;
  const w = (x: number) => wingY(L, x);
  for (const s of [1, -1]) {
    const x = s * F.x;
    // From each float to the body and to the lower wing: an N of streamlined tube.
    for (const [p, q] of [
      [V(x * 0.9, F.deck, -4.35), V(s * 0.72, 1.98, -3.9)], [V(x * 0.9, F.deck, -4.35), V(s * 0.8, 1.85, -2.6)],
      [V(x * 0.9, F.deck, -0.4), V(s * 0.82, 1.82, -0.3)], [V(x * 0.9, F.deck, -0.4), V(s * 0.8, 1.85, -2.45)],
      [V(x * 1.05, F.deck, -2.5), V(s * 2.6, w(2.6) - 0.1, -2.2)], [V(x * 1.05, F.deck, -0.5), V(s * 2.6, w(2.6) - 0.1, -1.1)],
    ] as const) a.tube([p, q], near ? 0.05 : 0.055, seg, GREY);
    if (near) {
      a.shine = G.metal;
      a.tube([V(x * 0.85, F.deck, -4.2), V(-x * 0.85, F.deck + 0.02, -0.45)], 0.009, 3, WIRE);
      a.shine = G.paint;
    }
  }
  // The spreader bars across.
  for (const z of [-4.35, -0.4]) a.tube([V(-F.x, F.deck + 0.02, z), V(F.x, F.deck + 0.02, z)], 0.045, seg, GREY);
}

function smallThings(a: Airframe): void {
  a.shine = G.metal;
  // The aerial from its mast to the fin; the pitot head on the port wing; the grab rail over the cockpit.
  a.tube([V(0.2, U.y + 0.12, -1.2), V(0.2, U.y + 0.75, -1.05)], 0.022, 5, GREY);
  a.tube(hanging(V(0.2, U.y + 0.74, -1.05), V(0, FP.fin.top - 0.03, 5.3), 0.05, 5), 0.006, 3, WIRE);
  a.tube([V(-6.4, wingY(U, 6.4), U.le - 0.02), V(-6.4, wingY(U, 6.4) - 0.02, U.le - 0.55)], 0.018, 5, METAL);
  a.shine = G.glass;
  // The navigation lights' glasses at the lower wing's tips, and the tail's.
  a.turn(V(-L.half - 0.02, wingY(L, L.half), -1.9), V(-1, 0, 0), [[0, 0.05], [0.05, 0.03], [0.07, 0.001]], 8, hex(0xb01b18));
  a.turn(V(L.half + 0.02, wingY(L, L.half), -1.9), V(1, 0, 0), [[0, 0.05], [0.05, 0.03], [0.07, 0.001]], 8, hex(0x16803c));
  a.turn(V(0, 3.28, 5.98), V(0, 0, 1), [[0, 0.04], [0.08, 0.001]], 8, WHITE);
  // The landing lamp in the port lower wing's nose.
  a.turn(V(-3.9, wingY(L, 3.9) + 0.01, L.le + 0.02), V(0, 0, -1), [[0, 0.1], [0.03, 0.08], [0.05, 0.001]], 12, WHITE);
}

/** Where her lights are, in her frame: red, green, white, the landing lamp. */
export const FLOAT_LIGHTS = {
  red: V(-L.half - 0.09, wingY(L, L.half), -1.9), green: V(L.half + 0.09, wingY(L, L.half), -1.9), white: V(0, 3.28, 6.08), landing: V(-3.9, wingY(L, 3.9), L.le - 0.06),
} as const;

export function* seaplane(near: boolean): Generator<unknown, Airframe> {
  const a = new Airframe();
  fuselage(a, near);
  yield;
  engine(a, near);
  yield;
  for (const s of [1, -1]) {
    wing(a, U, s, 0, near);
    wing(a, L, s, L.root - 0.1, near);
    yield;
  }
  rigging(a, near);
  tail(a, near);
  yield;
  for (const s of [1, -1]) float(a, s, near);
  gear(a, near);
  if (near) smallThings(a);
  return a;
}

/** The propeller about its own hub: four blades, black behind, tipped yellow. */
export function propeller(): Airframe {
  const a = new Airframe();
  a.shine = G.metal;
  a.turn(V(0, 0, 0), V(0, 0, 1), [[-0.2, 0.001], [-0.18, 0.07], [-0.08, 0.13], [0.08, 0.15], [0.16, 0.1]], 12, METAL);
  a.shine = G.paint;
  for (let b = 0; b < 4; b++) {
    const t = (b / 4) * Math.PI * 2 + 0.35;
    const [out, across] = [V(Math.cos(t), Math.sin(t), 0), V(-Math.sin(t), Math.cos(t), 0)];
    a.foil([0.12, 0.35, 0.8, 1.3, 1.62, P.r].map((r) => {
      const c = r < 0.2 ? 0.06 : r < 1.5 ? 0.13 : 0.1;
      const turn = 1.05 - 0.62 * (r / P.r);
      const d = across.clone().multiplyScalar(Math.cos(turn) * c).add(V(0, 0, Math.sin(turn) * c));
      const mid = out.clone().multiplyScalar(r);
      return { le: mid.clone().sub(d), te: mid.clone().add(d), t: r < 0.2 ? 0.1 : 0.04 };
    }), V(0, 0, 1), (p) => (Math.hypot(p.x, p.y) > 1.6 ? YELLOW : DARK), 'thin');
  }
  return a;
}

/** Her bridle and the line to the buoy's ring, as she lies to it (drawn only then): in her frame. */
export function bridle(): Airframe {
  const a = new Airframe();
  a.shine = G.matt;
  const ring = V(0, FLOAT_BUOY.top + 0.02, -BUOY_BACK);
  const eye = V(0, 0.42, -7.9);
  for (const s of [1, -1]) a.tube(hanging(V(s * F.x, F.deck + 0.08, F.z0 + 0.7), eye, 0.12, 6), 0.02, 5, ROPE);
  a.tube(hanging(eye, ring, 0.06, 5), 0.024, 5, ROPE);
  return a;
}

/** The launch: seven metres, open, tarred below and garrison green above, a brass-bound box engine, and the forms. */
export function* floatLaunch(near: boolean): Generator<unknown, Airframe> {
  const D = FLOAT_LAUNCH;
  const b = new Airframe();
  const h = lines({ L: D.length, B: D.beam, sheer: D.rail, bow: 0.3, stern: 0.06, draft: 0.42, transom: 0.76, bilge: 0.34 });
  const GREEN = hex(0x4c5a44);
  b.shine = G.paint;
  planks(b, h, near ? 7 : 2, near ? 18 : 7, near ? 0.013 : 0, (k, p) => mix(p.y < 0.06 ? hex(0x33211d) : near && k >= 6 ? hex(0xb9b7a4) : GREEN, DARK, 0.05 + 0.05 * speck(p.x, p.y, p.z)));
  transom(b, h, GREEN);
  b.shine = G.matt;
  planks(b, h, near ? 4 : 1, near ? 14 : 7, 0, () => hex(0x7a6f58), 0.05);
  transom(b, h, hex(0x7a6f58), 0.05);
  floor(b, h, D.deck, 0.15, 0.985, near ? 9 : 3, 0.06, (x, z) => mix(hex(0x74664f), DARK, 0.12 + 0.1 * speck(Math.round(x * 3), 1, Math.round(z))), near ? 7 : 1);
  floor(b, h, (t) => h.sheer(t) - 0.05, 0.03, 0.2, 4, 0.03, () => hex(0x6a5a43), 1);
  b.shine = G.varnish;
  rail(b, h, 1, 0.04, near ? 20 : 7, hex(0x5a4128));
  yield;
  // The post: a tin trunk, and flat parcels of forms tied with string, stacked by the fortnight.
  b.shine = G.paint;
  b.box(-0.42, 0.42, D.deck, D.deck + 0.36, -1.35, -0.8, hex(0x3b4650));
  b.shine = G.matt;
  const parcels: [number, number, number, number][] = [[-0.38, 0, -0.35, 0.05], [0.12, 0, -0.38, -0.12], [-0.36, 0.17, -0.33, -0.08], [0.14, 0.17, -0.34, 0.12], [-0.1, 0.34, -0.36, 0.3]];
  for (const [x, y, z, r] of parcels) {
    const at = V(x + 0.05, D.deck + y + 0.085, z);
    turnedBox(b, at, [0.44, 0.165, 0.32], 0, r, 0, mix(hex(0xb08d5c), DARK, 0.08 + 0.08 * speck(x, y, z)));
    if (near) {
      turnedBox(b, at, [0.446, 0.17, 0.012], 0, r, 0, WHITE);
      turnedBox(b, at, [0.012, 0.17, 0.326], 0, r, 0, WHITE);
    }
  }
  // The engine's box, and the tiller.
  b.shine = G.varnish;
  b.box(-0.36, 0.36, D.deck, D.deck + 0.5, 0.75, 1.45, hex(0x6a4c2c));
  if (near) {
    b.shine = G.metal;
    b.box(-0.37, 0.37, D.deck + 0.44, D.deck + 0.47, 0.74, 1.46, hex(0x9a7a34));
    b.tube([V(0.3, D.deck + 0.3, 1.45), V(0.62, D.deck + 0.42, 2.0), V(0.7, D.deck + 0.3, 3.46)], 0.025, 6, RUST);
    b.shine = G.varnish;
    b.box(-0.92, 0.92, D.deck + 0.26, D.deck + 0.31, 2.3, 2.62, hex(0x6a4c2c));
    b.box(-0.8, 0.8, D.deck + 0.26, D.deck + 0.31, -2.0, -1.74, hex(0x6a4c2c));
    b.tube([V(0, D.rail + 0.06, 3.5), V(0, D.rail + 0.16, 2.72)], 0.024, 6, hex(0x6a4c2c));
    b.box(-0.025, 0.025, -0.4, D.rail + 0.1, 3.5, 3.72, hex(0x5a4128));
    b.shine = G.matt;
    // Rope fenders along her starboard side, where she lies alongside; a coil forward.
    for (const z of [-1.4, 0.2, 1.9]) {
      const x = h.at((z + D.length / 2) / D.length, 0.85).x;
      b.tube([V(x + 0.05, 0.56, z), V(x + 0.07, 0.22, z)], 0.055, 7, ROPE);
      b.tube([V(x + 0.05, 0.56, z), V(x - 0.02, h.sheer((z + 3.5) / 7) + 0.03, z)], 0.01, 3, ROPE);
    }
    for (const r of [0.09, 0.14, 0.19]) b.tube(Array.from({ length: 13 }, (_, k) => V(Math.cos((k / 12) * 6.283) * r, h.sheer(0.1) - 0.01, -2.8 + Math.sin((k / 12) * 6.283) * r)), 0.02, 5, ROPE);
  }
  return b;
}

/** The two buoys in one skin, about the aeroplane's own: a drum of a thing with a ring on it, and a small one. */
export function* buoys(near: boolean): Generator<unknown, Airframe> {
  const a = new Airframe();
  const seg = near ? 20 : 8;
  const one = (x: number, z: number, r: number, top: number, name: string) => {
    const b = new Airframe();
    b.shine = G.paint;
    b.turn(V(0, 0, 0), V(0, 1, 0), [[-0.5, r * 0.6], [-0.3, r * 0.98], [top * 0.62, r], [top * 0.9, r * 0.86], [top, r * 0.5], [top, 0.001]], seg, (y) => (y < 0.06 ? WEED : y > top * 0.62 ? WHITE : hex(0xb4442c)));
    if (near) {
      b.shine = 0.2;
      b.tube(Array.from({ length: 11 }, (_, k) => V(Math.cos((k / 10) * Math.PI) * 0.13, top + Math.sin((k / 10) * Math.PI) * 0.14, 0)), 0.025, 6, RUST);
      b.turn(V(0, 0, 0), V(0, 1, 0), [[top * 0.6, r + 0.006], [top * 0.6, r + 0.035], [top * 0.68, r + 0.035], [top * 0.68, r + 0.004]], seg, hex(0x2a2a28), true);
    }
    piece(a, name, b, new THREE.Matrix4().makeTranslation(x, 0, z));
  };
  one(0, 0, FLOAT_BUOY.r, FLOAT_BUOY.top, 'buoy');
  one(LAUNCH_BUOY.e - FLOAT_BUOY.e, FLOAT_BUOY.n - LAUNCH_BUOY.n, LAUNCH_BUOY.r, LAUNCH_BUOY.top, 'launch-buoy');
  yield;
  return a;
}
