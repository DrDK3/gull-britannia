/**
 * Gull Britannia (agent enrich, O-98): the Navy's twin-turboprop flying boat at her buoy (docs/1967/additions.md A1): a
 * long hull with a planing bottom and a step, a glass nose with the radar's thimble over it, a wing bent up at the
 * engines, floats at the tips, oval fins on a raised tailplane, the magnetic detector's boom behind. Made from the plan's
 * own figures (src/gull/game/additions67.ts), so that what is drawn is what the gull meets. Her propellers, aerials,
 * pitot heads and mooring lines are drawing only. Frame: x starboard, y up from the waterline, nose towards -z.
 */
import * as THREE from 'three';
import { FB_BUOY, FB_ENGINE, FB_FISHER, FB_FLOAT, FB_HULL, FB_LAUNCH, FB_TAIL, FB_WING, wingAt } from '../../gull/game/additions67';
import { Airframe } from '../../gull/view/heliKit';
import type { RGB } from '../../gull/view/jetModels';
import { LAID, numberPatches, paint, sideFrame, starPatches, type Patch } from '../../gull/view/skin';
import { G, V, floor, hanging, hex, lines, mix, oilDrum, planks, rail, shift, speck, transom } from './kit67';

const GREY = hex(0x8f9ba1);
const PALE = hex(0xb9c6cb);
const SEAM = hex(0x4d565b);
const DARK = hex(0x17191a);
const RUBBER = hex(0x232424);
const STAIN = hex(0x5b5a4c);
const GLASS = hex(0x2b3a40);
const RADOME = hex(0xd7d8d0);
const METAL = hex(0x9a9d9e);
const YELLOW = hex(0xe2a81e);
const ROPE = hex(0xa58d62);

/** Her paint by place: grey above, pale below, the sea's stain at the waterline and the soot behind the pipes. */
function hullPaint(p: THREE.Vector3): RGB {
  const base = p.y > 1.25 + 0.03 * p.z ? GREY : PALE;
  const wet = Math.max(0, 1 - Math.abs(p.y - 0.08) / 0.3);
  return mix(mix(base, STAIN, wet * 0.55), DARK, 0.035 + 0.03 * speck(p.x, p.y * 3, p.z));
}

function hull(a: Airframe, near: boolean): void {
  const cut = near ? 5 : 2;
  const seg = near ? 20 : 10;
  const at = (z: number, k: keyof (typeof FB_HULL)[number]) => {
    const i = Math.max(0, FB_HULL.findIndex((q, j) => j > 0 && z <= q.z) - 1);
    const [p, q] = [FB_HULL[i]!, FB_HULL[i + 1]!];
    const t = (z - p.z) / (q.z - p.z);
    const [m, n] = [FB_HULL[i - 1] ?? p, FB_HULL[i + 2] ?? q];
    // Catmull and Rom's curve through the stations, flattened where two are alike.
    const [m0, m1] = [p[k] === q[k] ? 0 : (q[k] - m[k]) / 2, p[k] === q[k] ? 0 : (n[k] - p[k]) / 2];
    return (2 * t ** 3 - 3 * t * t + 1) * p[k] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * q[k] + (t ** 3 - t * t) * m1;
  };
  const zs: number[] = [];
  for (let i = 0; i + 1 < FB_HULL.length; i++) for (let c = 0; c < cut; c++) zs.push(FB_HULL[i]!.z + ((FB_HULL[i + 1]!.z - FB_HULL[i]!.z) * c) / cut);
  zs.push(FB_HULL[FB_HULL.length - 1]!.z);
  const upper = zs.map((z) => {
    const [w, top, c, cw] = [at(z, 'w'), at(z, 'top'), at(z, 'chine'), at(z, 'cw')];
    return Array.from({ length: seg + 1 }, (_, k) => {
      const t = (k / seg) * Math.PI;
      const s = Math.sin(t);
      const width = cw + (w - cw) * Math.min(1, s * 2.2);
      return V(Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.72 * width, c + (top - c) * s ** 0.72, z);
    });
  });
  a.shine = G.paint;
  a.sheet(upper, false, hullPaint, (i) => V(0, 1, zs[i]!));
  // The bottom: two flat-sided planes meeting at the keel, hollowed towards the chine as a planing hull's are.
  for (const s of [1, -1]) {
    const rows = zs.map((z) => {
      const [c, cw, k] = [at(z, 'chine'), at(z, 'cw'), at(z, 'keel') + (z > 1.4 && z < 4 ? 0.12 : 0)];
      return [V(0, k, z), V(s * cw * 0.55, k + (c - k) * 0.64, z), V(s * cw, c, z)];
    });
    a.sheet(rows, false, hullPaint, (i) => V(0, 2, zs[i]!));
    // The spray strip along the chine, from the bow to the step.
    if (near) a.tube(zs.filter((z) => z < 1.2).map((z) => V(s * (at(z, 'cw') + 0.03), at(z, 'chine') - 0.02, z)), 0.045, 5, PALE);
  }
  const f = FB_HULL[0]!;
  a.flat(Array.from({ length: 12 }, (_, k) => V(Math.cos((k / 12) * 6.283) * f.w, (f.top + f.keel) / 2 + (Math.sin((k / 12) * 6.283) * (f.top - f.keel)) / 2, f.z)), V(0, 0, -1), GREY);
}

function nose(a: Airframe, near: boolean): void {
  const seg = near ? 18 : 8;
  // The navigator's glass, in its frames.
  const g = new Airframe();
  g.shine = G.glass;
  g.loft([{ z: -14.86, w: 0.12, y0: 0.62, y1: 0.86 }, { z: -14.72, w: 0.36, y0: 0.4, y1: 1.1 }, { z: -14.35, w: 0.58, y0: 0.18, y1: 1.3 }, { z: -13.68, w: 0.73, y0: 0.02, y1: 1.6 }], seg, near ? 4 : 1, GLASS);
  if (near) {
    const bar: Patch[] = [];
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI;
      const [c, s] = [Math.cos(t), Math.sin(t)];
      bar.push({ pts: [[-c - s * 0.02, -s + c * 0.02], [-c + s * 0.02, -s - c * 0.02], [c + s * 0.02, s - c * 0.02], [c - s * 0.02, s + c * 0.02]], rgb: GREY, gloss: G.paint, over: LAID });
    }
    for (let k = 0; k < 24; k++) {
      const [p, q] = [(k / 24) * 6.2832, ((k + 1) / 24) * 6.2832];
      bar.push({ pts: [[Math.cos(p) * 0.44, Math.sin(p) * 0.48], [Math.cos(q) * 0.44, Math.sin(q) * 0.48], [Math.cos(q) * 0.48, Math.sin(q) * 0.52], [Math.cos(p) * 0.48, Math.sin(p) * 0.52]], rgb: GREY, gloss: G.paint, over: LAID });
    }
    paint(g, { at: V(0, 0.76, -14.9), u: V(-1, 0, 0), v: V(0, 1, 0) }, bar, 3);
  }
  a.add(g);
  // The radar's thimble over it.
  a.shine = G.paint;
  a.loft([{ z: -15.05, w: 0.1, y0: 1.5, y1: 1.62 }, { z: -14.8, w: 0.42, y0: 1.36, y1: 1.76 }, { z: -14.1, w: 0.66, y0: 1.24, y1: 1.92, n: 2.4 }, { z: -13.3, w: 0.74, y0: 1.2, y1: 1.98, n: 2.4 }, { z: -12.2, w: 0.5, y0: 1.4, y1: 2.02 }], seg, near ? 4 : 1, (p) => (p.z < -13.35 ? RADOME : GREY));
  // The pilots' canopy: a greenhouse on the hull's back, framed.
  const c = new Airframe();
  c.shine = G.glass;
  c.loft([{ z: -9.95, w: 0.62, y0: 2.0, y1: 2.34, n: 2.6 }, { z: -9.35, w: 0.84, y0: 2.0, y1: 2.96, n: 3 }, { z: -8.5, w: 0.9, y0: 2.0, y1: 3.12, n: 3 }, { z: -7.6, w: 0.88, y0: 2.0, y1: 3.08, n: 3 }, { z: -6.2, w: 0.6, y0: 2.0, y1: 2.5, n: 2.4 }], near ? 20 : 8, near ? 5 : 1, (p) => (p.y > 2.98 || p.z > -7.55 ? GREY : GLASS));
  if (near) {
    for (const s of [1, -1]) {
      const f: Patch[] = [];
      for (const z of [-9.38, -8.86, -8.34, -7.82]) f.push({ pts: [[z - 0.025, 2.1], [z + 0.025, 2.1], [z + 0.025, 3.05], [z - 0.025, 3.05]], rgb: GREY, gloss: G.paint });
      f.push({ pts: [[-10, 2.28], [-7.5, 2.3], [-7.5, 2.5], [-10, 2.36]], rgb: GREY, gloss: G.paint });
      paint(c, sideFrame(s, 0, 0), f.map((q) => ({ ...q, pts: q.pts.map(([u, v]) => [s > 0 ? -u : u, v] as const) })), 0);
    }
    paint(c, { at: V(0, 0, -10), u: V(-1, 0, 0), v: V(0, 1, 0) }, [-0.3, 0, 0.3].map((x) => ({ pts: [[x - 0.022, 2.3], [x + 0.022, 2.3], [x + 0.022, 3.1], [x - 0.022, 3.1]], rgb: GREY, gloss: G.paint })), 0.9);
  }
  a.add(c);
}

function wing(a: Airframe, s: number, near: boolean): void {
  const ribs: { le: THREE.Vector3; te: THREE.Vector3; t: number }[] = [];
  for (let i = 0; i + 1 < FB_WING.length; i++) {
    const n = near ? 4 : 1;
    for (let k = 0; k < n; k++) {
      const w = wingAt(FB_WING[i]!.x + ((FB_WING[i + 1]!.x - FB_WING[i]!.x) * k) / n);
      const x = FB_WING[i]!.x + ((FB_WING[i + 1]!.x - FB_WING[i]!.x) * k) / n;
      ribs.push({ le: V(s * x, w.y, w.le), te: V(s * x, w.y - 0.03, w.te), t: w.t });
    }
  }
  const tip = FB_WING[FB_WING.length - 1]!;
  ribs.push({ le: V(s * tip.x, tip.y, tip.le), te: V(s * tip.x, tip.y - 0.02, tip.te), t: tip.t });
  a.shine = G.paint;
  a.foil(ribs, V(0, 1, 0), (p) => {
    const w = wingAt(Math.min(14.9, Math.abs(p.x)));
    const under = p.y < w.y - 0.02;
    const soot = Math.abs(Math.abs(p.x) - FB_ENGINE.x) < 0.7 && p.z > 0 && !under ? 0.45 : 0;
    return mix(mix(under ? PALE : GREY, DARK, 0.03 + 0.03 * speck(p.x, p.y, p.z)), DARK, soot);
  }, near ? 'full' : 'thin');
}

function engine(a: Airframe, s: number, near: boolean): void {
  const E = FB_ENGINE;
  const at = V(s * E.x, E.y, 0);
  const seg = near ? 20 : 8;
  a.shine = G.paint;
  // The nacelle: the intake's lip, the cowling, down into the wing's back.
  a.turn(at, V(0, 0, 1), [[-5.55, 0.42], [-5.72, 0.47], [-5.7, 0.54], [-5.4, 0.59], [-4, E.girth], [-2.4, 0.58], [-0.6, 0.5], [1.2, 0.38], [2.0, 0.3], [E.tail, 0.27]], seg, (z) => mix(GREY, DARK, z > 1.6 ? 0.75 : 0.05));
  a.shine = G.matt;
  a.turn(at, V(0, 0, 1), [[E.tail, 0.27], [E.tail - 0.02, 0.23], [1.9, 0.22], [1.9, 0.001]], seg, DARK);
  a.turn(at, V(0, 0, 1), [[-5.6, 0.45], [-5.2, 0.34], [-5.2, 0.2]], seg, DARK);
  // The spinner and the four broad blades, stopped as they stopped: tipped yellow, their backs black.
  a.shine = G.metal;
  a.turn(at, V(0, 0, 1), [[E.nose, 0.001], [E.nose + 0.05, 0.1], [E.nose + 0.25, 0.23], [E.nose + 0.55, 0.31], [E.nose + 0.95, 0.34]], seg, METAL);
  a.shine = G.paint;
  for (let b = 0; b < 4; b++) {
    const t = (b / 4) * Math.PI * 2 + (s > 0 ? 0.5 : 0.95);
    const out = V(Math.cos(t), Math.sin(t), 0);
    const across = V(-Math.sin(t), Math.cos(t), 0);
    const ribs = [0.28, 0.7, 1.4, 2.1, 2.24, E.r].map((r) => {
      const c = r < 0.4 ? 0.09 : r < 2.3 ? 0.2 : 0.13;
      const twist = 1.0 - 0.62 * (r / E.r);
      const dir = across.clone().multiplyScalar(Math.cos(twist) * c).add(V(0, 0, Math.sin(twist) * c));
      const mid = at.clone().addScaledVector(out, r).setZ(E.prop);
      return { le: mid.clone().sub(dir), te: mid.clone().add(dir), t: r < 0.4 ? 0.12 : 0.045 };
    });
    a.foil(ribs, V(0, 0, 1), (p) => (Math.hypot(p.x - at.x, p.y - at.y) > 2.2 ? YELLOW : DARK), 'thin');
  }
  if (near) {
    // Cooling gills, the oil cooler's scoop underneath, the exhaust's stain.
    for (let k = 0; k < 10; k++) {
      const t = (k / 10) * Math.PI * 2;
      const p = V(at.x + Math.cos(t) * (E.girth + 0.005), at.y + Math.sin(t) * (E.girth + 0.005), -3.4);
      a.tube([p, p.clone().add(V(Math.cos(t) * 0.03, Math.sin(t) * 0.03, 0.42))], 0.03, 5, SEAM);
    }
    a.loft([{ z: -5.2, w: 0.2, y0: E.y - 0.86, y1: E.y - 0.5 }, { z: -4.6, w: 0.26, y0: E.y - 0.88, y1: E.y - 0.4 }, { z: -3, w: 0.12, y0: E.y - 0.66, y1: E.y - 0.4 }], 10, 2, (p) => (p.z < -5.15 ? DARK : GREY));
  }
}

function tail(a: Airframe, near: boolean): void {
  const T = FB_TAIL;
  const F = T.fin;
  for (const s of [1, -1]) {
    a.shine = G.paint;
    const n = near ? 5 : 1;
    a.foil(Array.from({ length: n + 1 }, (_, i) => {
      const k = i / n;
      return { le: V(s * T.reach * k, T.y0 + (T.y1 - T.y0) * k, T.le + 0.35 * k), te: V(s * T.reach * k, T.y0 + (T.y1 - T.y0) * k, T.te - 0.1 * k), t: 0.3 - 0.12 * k };
    }), V(0, 1, 0), (p) => (p.z > 10.55 && p.z < 10.64 ? SEAM : mix(GREY, DARK, 0.03 * (1 + speck(p.x, p.y, p.z)))), near ? 'full' : 'thin');
    // The fin and rudder: a long oval on the tailplane's end.
    const m = near ? 14 : 5;
    const f = new Airframe();
    f.shine = G.paint;
    f.foil(Array.from({ length: m + 1 }, (_, i) => {
      const y = -0.985 + (1.97 * i) / m;
      const c = F.hc * (1 - Math.abs(y) ** 2.6) ** 0.5;
      return { le: V(s * T.reach, F.y + y * F.hh, F.z - c), te: V(s * T.reach, F.y + y * F.hh, F.z + c), t: 0.2 * Math.max(0.3, c / F.hc) };
    }), V(1, 0, 0), () => GREY, near ? 'full' : 'thin');
    const marks: Patch[] = [{ pts: [[-0.36, -1.72], [-0.32, -1.72], [-0.32, 1.72], [-0.36, 1.72]], rgb: SEAM }];
    paint(f, { at: V(s * T.reach, F.y, F.z), u: V(0, 0, -s), v: V(0, 1, 0) }, [...(near ? marks.map((q) => ({ ...q, pts: q.pts.map(([u, v]) => [s > 0 ? u : -u, v] as const) })) : []), ...starPatches(0.52)], 0);
    a.add(f);
  }
  // The detector's boom, and the fairing it leaves the hull by.
  a.shine = G.paint;
  a.turn(V(0, 1.76, 12.2), V(0, 0, 1), [[0, 0.24], [0.5, 0.17], [1.9, 0.14], [2.0, 0.16], [2.6, 0.15], [2.8, 0.09], [2.86, 0.001]], near ? 14 : 6, (z) => (z > 1.9 ? RADOME : GREY));
}

/** A tip float, on the middle line (it is carried out to the tip where it is added). */
function float(a: Airframe, near: boolean): void {
  const F = FB_FLOAT;
  a.shine = G.paint;
  a.loft([{ z: F.z0, w: 0.04, y0: 0.18, y1: 0.3 }, { z: F.z0 + 0.6, w: 0.26, y0: -0.1, y1: 0.46 }, { z: -1.2, w: F.r, y0: -0.36, y1: 0.52 }, { z: 0.2, w: 0.34, y0: -0.2, y1: 0.5 }, { z: F.z1, w: 0.05, y0: 0.22, y1: 0.36 }], near ? 14 : 6, near ? 4 : 1, hullPaint);
}

/** The launch that has come out with her fuel: a grey open boat of planks, drums, a hand pump and its hose. */
function launch(a: Airframe, near: boolean): void {
  const L = FB_LAUNCH;
  const b = new Airframe();
  const h = lines({ L: L.length, B: L.beam, sheer: L.rail, bow: 0.42, stern: 0.08, draft: 0.5, transom: 0.78, bilge: 0.34 });
  const side = (k: number, p: THREE.Vector3): RGB => mix(p.y < 0.08 ? hex(0x3a2420) : k >= 5 ? hex(0x59615f) : hex(0x7f8988), DARK, 0.05 + 0.05 * speck(p.x, p.y, p.z));
  b.shine = G.paint;
  planks(b, h, near ? 6 : 2, near ? 18 : 7, near ? 0.014 : 0, side);
  transom(b, h, hex(0x7f8988));
  b.shine = G.matt;
  planks(b, h, near ? 4 : 1, near ? 14 : 7, 0, () => hex(0x6c6654), 0.05);
  transom(b, h, hex(0x6c6654), 0.05);
  floor(b, h, L.deck, 0.17, 0.985, near ? 9 : 3, 0.06, (x, z) => mix(hex(0x6f6350), DARK, 0.14 + 0.12 * speck(Math.round(x * 3), 1, Math.round(z))), near ? 7 : 1);
  floor(b, h, (t) => h.sheer(t) - 0.06, 0.03, 0.2, 4, 0.03, () => hex(0x6b7270), 1);
  b.shine = G.varnish;
  rail(b, h, 1, 0.045, near ? 20 : 7, hex(0x4b3a28));
  rail(b, h, 0.8, 0.03, near ? 20 : 7, hex(0x2a2a28), 0.02);
  // Drums in two rows lying to amidships, one with its bung out and the pump in it.
  const drums: [number, number, number][] = [[-0.36, -1.0, 0x3f4a38], [0.36, -1.0, 0x3f4a38], [-0.36, -0.36, 0x6b2f22], [0.36, -0.36, 0x3f4a38], [-0.36, 0.28, 0x3f4a38]];
  for (const [x, z, c] of drums) {
    b.shine = G.paint;
    oilDrum(b, x, L.deck, z, mix(hex(c), DARK, 0.15 + 0.1 * speck(x, 0, z)), near ? 14 : 7);
  }
  if (near) {
    b.shine = G.metal;
    const p = V(0.36, L.deck + 0.88, -0.36);
    b.tube([p, p.clone().add(V(0, 0.55, 0))], 0.035, 8, METAL);
    b.turn(p.clone().add(V(0, 0.5, 0)), V(1, 0, 0), [[-0.07, 0.001], [-0.07, 0.11], [0.07, 0.11], [0.07, 0.001]], 12, hex(0x7a1f1a));
    b.tube([p.clone().add(V(0.09, 0.5, 0)), p.clone().add(V(0.12, 0.72, 0.12))], 0.014, 5, METAL);
    // The hose: from the pump over the gunwale, up the hull's side to the wing's root.
    b.shine = G.matt;
    const w = wingAt(1.5);
    b.tube([...hanging(p.clone().add(V(-0.02, 0.6, 0)), V(1.72, 1.75, -1.2), 0.3, 8), ...hanging(V(1.72, 1.75, -1.2), V(-L.x - 1.7, w.y + 0.42, -L.z + 0.6), 0.1, 6).slice(1)], 0.032, 7, RUBBER);
    // The engine's box, the tiller, thwarts, fenders of old tyres, lines to the flying boat.
    b.shine = G.paint;
    b.box(-0.42, 0.42, L.deck, L.deck + 0.55, 1.75, 2.45, hex(0x59615f));
    b.box(-0.46, 0.46, L.deck + 0.55, L.deck + 0.6, 1.71, 2.49, hex(0x4b3a28));
    b.tube([V(0, L.rail + 0.02, 4.2), V(0, L.rail + 0.2, 3.4)], 0.028, 6, hex(0x6a4c2c));
    b.box(-0.03, 0.03, -0.45, L.rail - 0.02, 4.3, 4.55, hex(0x4b3a28));
    b.shine = G.matt;
    for (const z of [-2.2, -0.2, 1.9]) {
      const x = h.at((z + L.length / 2) / L.length, 0.8).x + 0.1;
      const ring = Array.from({ length: 15 }, (_, k) => V(x, 0.42 + Math.sin((k / 14) * 6.283) * 0.24, z + Math.cos((k / 14) * 6.283) * 0.24));
      b.tube(ring, 0.08, 7, RUBBER);
      b.tube([V(x, 0.7, z), V(x - 0.1, L.rail + 0.03, z)], 0.012, 4, ROPE);
    }
    for (const z of [-3.2, 3.6]) b.tube(hanging(V(h.at((z + 4.3) / 8.6, 1).x, h.sheer((z + 4.3) / 8.6), z), V(-L.x - 1.1, 1.5, z * 1.25), 0.12, 6), 0.014, 4, ROPE);
    // A flat coil of line on the fore deck.
    for (const r of [0.1, 0.15, 0.2]) b.tube(Array.from({ length: 13 }, (_, k) => V(Math.cos((k / 12) * 6.283) * r, h.sheer(0.1) - 0.02, -3.45 + Math.sin((k / 12) * 6.283) * r)), 0.022, 5, ROPE);
  }
  shift(a, b, L.x, 0, L.z);
}

export function* flyingBoat(near: boolean): Generator<unknown, Airframe> {
  const a = new Airframe();
  const body = new Airframe();
  hull(body, near);
  yield;
  if (near) {
    for (const s of [1, -1]) {
      const p: Patch[] = [];
      const u = (z: number) => -s * z;
      const line = (z0: number, y0: number, z1: number, y1: number, w = 0.012) => {
        const [du, dv] = [u(z1) - u(z0), y1 - y0];
        const l = Math.hypot(du, dv);
        const [ox, oy] = [(-dv / l) * w, (du / l) * w];
        p.push({ pts: [[u(z0) - ox, y0 - oy], [u(z1) - ox, y1 - oy], [u(z1) + ox, y1 + oy], [u(z0) + ox, y0 + oy]], rgb: SEAM, mix: 0.7, over: LAID });
      };
      for (const z of [-12.6, -11.2, -9.9, -8.5, -7, -5.4, -3.8, -2.1, -0.4, 1.4, 3, 4.6, 6.2, 7.8, 9.4, 10.8]) line(z, 0.3, z, 2.2);
      line(-13.4, 1.0, 11, 1.55);
      // Portholes, and the door the launch lies under.
      for (const z of [-11.7, -5.9, 3.7, 7.1]) {
        const ring = (r: number, rgb: RGB, gloss: number): Patch => ({ pts: Array.from({ length: 12 }, (_, k) => [u(z) + Math.cos((k / 12) * 6.283) * r, 1.62 + Math.sin((k / 12) * 6.283) * r] as const), rgb, gloss });
        p.push(ring(0.23, SEAM, 0), ring(0.18, GLASS, G.glass));
      }
      if (s < 0) for (const [z0, z1, y0, y1] of [[4.55, 5.65, 0.95, 2.05]] as const) p.push({ pts: [[u(z0), y0], [u(z1), y0], [u(z1), y1], [u(z0), y1]], rgb: SEAM }, { pts: [[u(z0) + 0.03 * -s, y0 + 0.03], [u(z1) - 0.03 * -s, y0 + 0.03], [u(z1) - 0.03 * -s, y1 - 0.03], [u(z0) + 0.03 * -s, y1 - 0.03]], rgb: DARK });
      // Her number, in strokes a hand wide.
      for (const [dx, dy] of [[-0.03, -0.03], [0.03, -0.03], [-0.03, 0.03], [0.03, 0.03]] as const) p.push(...numberPatches('31', 0.95, YELLOW).map((q) => ({ ...q, pts: q.pts.map(([x, y]) => [x + dx + u(-10.55), y * 0.95 + dy + 1.2] as const) })));
      paint(body, sideFrame(s, 0, 0), p, 0);
    }
  }
  a.add(body);
  yield;
  nose(a, near);
  yield;
  for (const s of [1, -1]) {
    const w = new Airframe();
    wing(w, s, near);
    // A star above and below, outboard; the flaps' and ailerons' lines.
    const at = V(s * 10.2, 0, -0.75);
    paint(w, { at: at.clone().setY(wingAt(10.2).y), u: V(1, 0, 0), v: V(0, 0, -1) }, starPatches(0.72), 0.03);
    paint(w, { at: at.clone().setY(wingAt(10.2).y), u: V(-1, 0, 0), v: V(0, 0, -1) }, starPatches(0.72), 0.03);
    if (near) {
      const edge: Patch[] = [];
      const seam = (x0: number, z0: number, x1: number, z1: number) => {
        const l = Math.hypot(x1 - x0, z1 - z0);
        const [ox, oz] = [((z1 - z0) / l) * 0.014, (-(x1 - x0) / l) * 0.014];
        edge.push({ pts: [[x0 - ox, -(z0 - oz)], [x1 - ox, -(z1 - oz)], [x1 + ox, -(z1 + oz)], [x0 + ox, -(z0 + oz)]], rgb: SEAM, mix: 0.75, over: LAID });
      };
      seam(s * 1.5, 0.75, s * 5.6, 0.5);
      seam(s * 5.6, 0.45, s * 14.2, -0.1);
      for (const x of [2.4, 3.4, 5.7, 7.2, 8.7, 10.9, 12.6, 14]) seam(s * x, wingAt(x).le + 0.3, s * x, wingAt(x).te - 0.05);
      seam(s * 1.5, -2.4, s * 14, -1.3);
      paint(w, { at: V(0, 3, 0), u: V(1, 0, 0), v: V(0, 0, -1) }, edge, 3);
    }
    a.add(w);
    yield;
    engine(a, s, near);
    yield;
    const f = new Airframe();
    float(f, near);
    shift(a, f, s * FB_FLOAT.x, 0, 0);
    a.shine = G.paint;
    const top = wingAt(FB_FLOAT.x).y - 0.1;
    a.foil([{ le: V(s * 12.3, 0.4, -1.5), te: V(s * 12.3, 0.4, 0.1), t: 0.16 }, { le: V(s * 12.3, top, -1.35), te: V(s * 12.3, top, -0.1), t: 0.16 }], V(1, 0, 0), GREY, 'thin');
  }
  tail(a, near);
  yield;
  launch(a, near);
  yield;
  // The buoy: a riveted drum with its ring, rust and gulls' work, and the line to her nose.
  const B = FB_BUOY;
  a.shine = G.paint;
  a.turn(V(0, 0, B.z), V(0, 1, 0), [[-0.6, 0.6], [-0.45, B.r - 0.06], [-0.4, B.r], [B.top - 0.12, B.r], [B.top, B.r - 0.08], [B.top, 0.001]], near ? 20 : 9, (y) => (y < 0.12 ? hex(0x4b2a1e) : mix(hex(0x8d1f17), hex(0x4b2a1e), 0.25)));
  a.shine = G.matt;
  a.tube(hanging(V(0, B.top + 0.12, B.z + 0.1), V(0, 0.42, -13.7), 0.28, near ? 12 : 3), 0.03, 5, ROPE);
  if (near) {
    a.shine = G.metal;
    a.tube(Array.from({ length: 13 }, (_, k) => V(Math.cos((k / 12) * 6.283) * 0.14, B.top + 0.12 + Math.sin((k / 12) * 6.283) * 0.14, B.z)), 0.03, 6, hex(0x4a3a32));
    a.shine = G.matt;
    for (const [x, z, r] of [[0.3, 0.2, 0.14], [-0.34, 0.12, 0.1], [0.1, -0.44, 0.12], [-0.2, -0.35, 0.07]] as const) a.flat(Array.from({ length: 7 }, (_, k) => V(x + Math.cos((k / 7) * 6.283) * r * (k % 2 ? 1 : 0.7), B.top + 0.006, B.z + z + Math.sin((k / 7) * 6.283) * r)), V(0, 1, 0), hex(0xd9d8cc));
    // Aerials: the wire from the canopy's mast to each fin, blades on the back, pitot heads on the nose, a hatch.
    const mast = V(0, 3.75, -5.7);
    a.shine = G.metal;
    a.foil([{ le: V(0, 2.4, -5.95), te: V(0, 2.4, -5.55), t: 0.08 }, { le: V(0, 3.78, -5.75), te: V(0, 3.78, -5.6), t: 0.04 }], V(1, 0, 0), GREY, 'thin');
    for (const s of [1, -1]) {
      a.tube(hanging(mast, V(s * FB_TAIL.reach, 5.5, 9.9), 0.12, 6), 0.008, 3, DARK);
      a.tube([V(s * 0.72, 1.0, -13.2), V(s * 0.98, 1.0, -13.4), V(s * 0.98, 1.0, -14.2)], 0.022, 6, METAL);
    }
    for (const z of [2.9, 8.2]) a.foil([{ le: V(0, 2.2, z), te: V(0, 2.2, z + 0.36), t: 0.05 }, { le: V(0, 2.72, z + 0.16), te: V(0, 2.72, z + 0.34), t: 0.03 }], V(1, 0, 0), RADOME, 'thin');
    a.shine = G.paint;
    a.turn(V(0, 2.36, -3.9), V(0, 1, 0), [[0, 0.36], [0.12, 0.36], [0.14, 0.32], [0.14, 0.001]], 16, SEAM);
    // The rod and line of the man who fishes off her back (as the street's fishermen hold theirs).
    const F = FB_FISHER;
    a.shine = G.varnish;
    a.tube([V(F.x + 0.4, F.y + 1.0, F.z + 0.19), V(F.x + 1.6, F.y + 1.78, F.z + 0.21), V(F.x + 3.3, F.y + 2.6, F.z + 0.24)], [0.014, 0.01, 0.005], 5, hex(0x6b4a26));
    a.tube([V(F.x + 3.3, F.y + 2.6, F.z + 0.24), V(F.x + 3.45, 0.05, F.z + 0.4)], 0.004, 3, hex(0xcfd2cc));
    a.turn(V(F.x + 3.45, 0.02, F.z + 0.4), V(0, 1, 0), [[-0.05, 0.001], [0, 0.05], [0.09, 0.001]], 8, hex(0xc23a24));
    // The rail a man holds on to along her back, and the bow's bollard.
    for (const s of [1, -1]) a.tube([V(s * 0.5, 2.4, 3), V(s * 0.5, 2.55, 3.05), V(s * 0.42, 2.42, 7.6), V(s * 0.42, 2.26, 7.65)], 0.014, 5, METAL);
  }
  return a;
}
