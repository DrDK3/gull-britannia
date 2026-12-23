/**
 * Round "jets", drawn again in round "jets2": the Air Regiment's aircraft as themselves (docs/1967/jets.md). Each type's
 * figures are in AIRCRAFT below (its body's sections, its wings, tail and fin, its intake and its jet pipe, in its own
 * dimensions: JET_TYPES, src/gull/game/jets.ts), and the near model, the plain one and the places of its lights and its
 * exhaust are all made from them. Built on the helicopters' kit (heliKit.ts) and wound to face outwards everywhere, so
 * one face drawn is enough (tests/gull/jetsSkin.test.ts casts at them from outside).
 *
 * Natural metal, red stars outlined in white on the wings above and below and on the fin, a two-digit number in red on
 * each side of the nose: all paint cut into the skin (skin.ts). Panel lines and soot are laid over it. No unit's badge,
 * no slogan. One draw for the body, one for the glass one sees the pilot through; beyond JET_FAR_M a plain aircraft in
 * one draw. Model frame: metres, nose towards −z, right +x, up +y, the fuselage's axis on the z axis and the aircraft's
 * middle (the game's pose) at the origin.
 */
import * as THREE from 'three';
import type { JetTypeId } from '../game/jets';
import { Airframe, type Station } from './heliKit';
import { LAID, MARK_RED, bellyFrame, numberPatches, paint, sideFrame, starPatches, type Frame, type Patch } from './skin';

export type RGB = readonly [number, number, number];

/** Beyond this (m) an aircraft is drawn plain. */
export const JET_FAR_M = 180;

/**
 * How a vertex shines (its gloss, read by jetMaterial, jetsView.ts): 0 matt (soot, rubber, the anti-glare panel), METAL
 * bare aluminium, 1 glass. Paint is a little short of matt.
 */
export const GLOSS_METAL = 0.5;

// Colours are linear, as the helicopters' are.
const METAL: RGB = [0.172, 0.178, 0.185];
const HOT: RGB = [0.1, 0.093, 0.086];
const LINE: RGB = [0.05, 0.052, 0.055];
const DARK: RGB = [0.012, 0.012, 0.013];
const THROAT: RGB = [0.018, 0.018, 0.019];
const BURNT: RGB = [0.075, 0.062, 0.052];
const SOOT: RGB = [0.02, 0.019, 0.017];
const CONE: RGB = [0.075, 0.095, 0.08];
const CAP: RGB = [0.07, 0.092, 0.078];
const GLARE: RGB = [0.022, 0.03, 0.028];
const PANE: RGB = [0.05, 0.075, 0.085];
const COCKPIT: RGB = [0.02, 0.026, 0.026];
const SUIT: RGB = [0.03, 0.032, 0.028];
const HELMET: RGB = [0.62, 0.62, 0.6];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ the figures

/** One rib of a flying surface: how far out (m), its leading and trailing edge (z) and its thickness (m). */
interface Rib { at: number; le: number; te: number; t: number }
/** A pair of wings or tailplanes: ribs from root to tip, at height `y` on the middle line, rising `rise` m a metre outwards. */
interface Surface { ribs: readonly Rib[]; y: number; rise: number }
interface Aircraft {
  body: readonly Station[];
  /** The intake: its lip's station and radius, how deep one sees into it, and the cone's tip (none: a splitter). */
  intake: { z: number; r: number; cone?: { z: number; prof: readonly (readonly [number, number])[] } };
  /** The jet pipe: where the body ends, and how far the nozzle's petals stand out of it, their radius. */
  pipe: { z: number; out: number; r: number };
  wing: Surface;
  tail: Surface;
  /** The fin's ribs: `at` is the height. */
  fin: readonly Rib[];
  canopy: readonly Station[];
  spine: readonly Station[];
  tanks: { x: number; y: number; z0: number; l: number; r: number };
  star: { wing: { x: number; z: number; r: number }; fin: { y: number; z: number; r: number } };
  num: { z: number; h: number };
  /** Where the matt panel before the windscreen begins (z). */
  glare: number;
  /** The landing lamp, under the nose. */
  lamp: readonly [number, number];
}

const round = (z: number, r: number, k = 1): Station => ({ z, w: r * k, y0: -r, y1: r });

export const AIRCRAFT: Readonly<Record<JetTypeId, Aircraft>> = {
  // The delta fighter: a slim round body, a cone in its nose, a canopy faired into a low spine.
  mig21: {
    body: [round(-6.62, 0.37), round(-6.25, 0.425), round(-5.4, 0.49), round(-4.3, 0.57, 0.97), { z: -3.1, w: 0.59, y0: -0.64, y1: 0.62 }, { z: -1.6, w: 0.62, y0: -0.67, y1: 0.63 }, { z: 1.2, w: 0.62, y0: -0.66, y1: 0.63 }, { z: 3.4, w: 0.61, y0: -0.63, y1: 0.62 }, round(5.2, 0.55), round(6.45, 0.475)],
    intake: { z: -6.62, r: 0.37, cone: { z: -7.05, prof: [[0, 0], [0.3, 0.1], [0.62, 0.205], [0.95, 0.245], [1.7, 0.24]] } },
    pipe: { z: 6.45, out: 0.13, r: 0.4 },
    wing: { y: -0.1, rise: -0.035, ribs: [{ at: 0.3, le: -1.62, te: 4.02, t: 0.25 }, { at: 1.3, le: -0.08, te: 4.0, t: 0.19 }, { at: 2.6, le: 1.92, te: 3.97, t: 0.1 }, { at: 3.42, le: 3.18, te: 3.95, t: 0.045 }, { at: 3.575, le: 3.5, te: 3.93, t: 0.022 }] },
    tail: { y: -0.05, rise: 0, ribs: [{ at: 0.43, le: 4.29, te: 6.22, t: 0.11 }, { at: 1.0, le: 5.17, te: 6.5, t: 0.09 }, { at: 1.76, le: 6.34, te: 7.0, t: 0.045 }, { at: 1.86, le: 6.58, te: 7.03, t: 0.02 }] },
    fin: [{ at: 0.43, le: 2.2, te: 6.08, t: 0.23 }, { at: 0.9, le: 3.05, te: 6.3, t: 0.19 }, { at: 1.8, le: 4.62, te: 6.66, t: 0.13 }, { at: 2.52, le: 5.88, te: 6.95, t: 0.075 }, { at: 2.65, le: 6.2, te: 6.98, t: 0.03 }],
    canopy: [{ z: -4.35, w: 0.12, y0: 0.4, y1: 0.58 }, { z: -4.15, w: 0.23, y0: 0.4, y1: 0.7 }, { z: -3.75, w: 0.34, y0: 0.38, y1: 0.93 }, { z: -3.25, w: 0.38, y0: 0.35, y1: 1.05 }, { z: -2.7, w: 0.38, y0: 0.35, y1: 1.06 }, { z: -2.2, w: 0.34, y0: 0.35, y1: 1.0 }, { z: -1.7, w: 0.28, y0: 0.35, y1: 0.93 }],
    spine: [{ z: -1.85, w: 0.29, y0: 0.35, y1: 0.95 }, { z: -0.8, w: 0.23, y0: 0.35, y1: 0.86 }, { z: 1.4, w: 0.19, y0: 0.35, y1: 0.8 }, { z: 3.6, w: 0.16, y0: 0.35, y1: 0.76 }, { z: 5.0, w: 0.1, y0: 0.3, y1: 0.62 }],
    tanks: { x: 0, y: -1.06, z0: -2.3, l: 4.3, r: 0.27 },
    star: { wing: { x: 2.3, z: 2.95, r: 0.42 }, fin: { y: 1.62, z: 5.55, r: 0.38 } },
    num: { z: -5.2, h: 0.42 },
    glare: -5.9,
    lamp: [-0.61, -4.7],
  },
  // The big swept fighter-bomber: a long drum of a body, a cone in the nose, broad wings swept 60 degrees.
  su7: {
    body: [round(-7.95, 0.51), round(-7.5, 0.58), round(-6.4, 0.67), round(-5.0, 0.745), { z: -3.4, w: 0.79, y0: -0.8, y1: 0.8 }, { z: -0.5, w: 0.81, y0: -0.82, y1: 0.82 }, { z: 3.2, w: 0.81, y0: -0.82, y1: 0.81 }, round(5.4, 0.77), round(6.9, 0.69), round(7.65, 0.61)],
    intake: { z: -7.95, r: 0.51, cone: { z: -8.4, prof: [[0, 0], [0.35, 0.115], [0.75, 0.24], [1.2, 0.31], [2.1, 0.3]] } },
    pipe: { z: 7.65, out: 0.16, r: 0.52 },
    wing: { y: -0.12, rise: -0.05, ribs: [{ at: 0.4, le: -2.75, te: 3.2, t: 0.36 }, { at: 1.9, le: -0.15, te: 3.25, t: 0.25 }, { at: 3.3, le: 2.27, te: 4.5, t: 0.16 }, { at: 4.5, le: 4.35, te: 5.58, t: 0.09 }, { at: 4.655, le: 4.8, te: 5.66, t: 0.035 }] },
    tail: { y: -0.08, rise: 0, ribs: [{ at: 0.56, le: 5.08, te: 7.2, t: 0.15 }, { at: 1.2, le: 6.0, te: 7.65, t: 0.12 }, { at: 2.12, le: 7.33, te: 8.36, t: 0.06 }, { at: 2.24, le: 7.65, te: 8.39, t: 0.03 }] },
    fin: [{ at: 0.56, le: 3.08, te: 7.0, t: 0.29 }, { at: 1.1, le: 4.0, te: 7.2, t: 0.23 }, { at: 2.0, le: 5.5, te: 7.55, t: 0.16 }, { at: 2.8, le: 6.85, te: 7.85, t: 0.1 }, { at: 2.95, le: 7.2, te: 7.9, t: 0.04 }],
    canopy: [{ z: -5.0, w: 0.2, y0: 0.5, y1: 0.76 }, { z: -4.8, w: 0.31, y0: 0.5, y1: 0.9 }, { z: -4.35, w: 0.4, y0: 0.48, y1: 1.16 }, { z: -3.85, w: 0.44, y0: 0.45, y1: 1.27 }, { z: -3.3, w: 0.43, y0: 0.45, y1: 1.26 }, { z: -2.75, w: 0.38, y0: 0.45, y1: 1.17 }],
    spine: [{ z: -2.9, w: 0.4, y0: 0.45, y1: 1.2 }, { z: -1.8, w: 0.31, y0: 0.45, y1: 1.07 }, { z: 0.5, w: 0.24, y0: 0.45, y1: 0.99 }, { z: 3.0, w: 0.2, y0: 0.45, y1: 0.94 }, { z: 5.2, w: 0.12, y0: 0.4, y1: 0.8 }],
    tanks: { x: 0.42, y: -1.23, z0: -2.1, l: 4.7, r: 0.31 },
    star: { wing: { x: 3.1, z: 3.1, r: 0.52 }, fin: { y: 1.75, z: 6.15, r: 0.46 } },
    num: { z: -6.05, h: 0.5 },
    glare: -7.0,
    lamp: [-0.77, -5.6],
  },
  // The old swept fighter: an open round nose with a splitter, a bubble well forward, a tub of a body, a tall fin.
  mig17: {
    body: [round(-5.61, 0.5), round(-5.2, 0.56), round(-4.2, 0.645), { z: -3.0, w: 0.7, y0: -0.74, y1: 0.7 }, { z: -1.6, w: 0.73, y0: -0.78, y1: 0.72 }, { z: 0.2, w: 0.73, y0: -0.77, y1: 0.72 }, { z: 1.9, w: 0.69, y0: -0.72, y1: 0.69 }, round(3.4, 0.58), round(4.75, 0.44)],
    intake: { z: -5.61, r: 0.5 },
    pipe: { z: 4.75, out: 0.12, r: 0.36 },
    // 45 degrees to the second fence, 42 beyond it; the tips round.
    wing: { y: -0.05, rise: -0.052, ribs: [{ at: 0.35, le: -2.15, te: 1.35, t: 0.34 }, { at: 1.6, le: -0.9, te: 1.5, t: 0.24 }, { at: 2.75, le: 0.25, te: 1.98, t: 0.17 }, { at: 4.4, le: 1.74, te: 3.0, t: 0.1 }, { at: 4.7, le: 2.1, te: 3.13, t: 0.06 }, { at: 4.815, le: 2.5, te: 3.05, t: 0.02 }] },
    tail: { y: 1.68, rise: 0, ribs: [{ at: 0.02, le: 3.62, te: 4.85, t: 0.11 }, { at: 0.8, le: 4.4, te: 5.25, t: 0.08 }, { at: 1.48, le: 5.04, te: 5.59, t: 0.045 }, { at: 1.57, le: 5.25, te: 5.61, t: 0.02 }] },
    fin: [{ at: 0.35, le: 1.55, te: 4.35, t: 0.22 }, { at: 0.9, le: 2.35, te: 4.6, t: 0.18 }, { at: 1.68, le: 3.4, te: 4.95, t: 0.15 }, { at: 2.4, le: 4.38, te: 5.26, t: 0.09 }, { at: 2.52, le: 4.68, te: 5.28, t: 0.03 }],
    canopy: [{ z: -4.0, w: 0.2, y0: 0.4, y1: 0.68 }, { z: -3.85, w: 0.3, y0: 0.4, y1: 0.8 }, { z: -3.45, w: 0.4, y0: 0.4, y1: 1.1 }, { z: -2.95, w: 0.43, y0: 0.4, y1: 1.2 }, { z: -2.4, w: 0.41, y0: 0.4, y1: 1.16 }, { z: -1.85, w: 0.33, y0: 0.4, y1: 1.0 }, { z: -1.45, w: 0.22, y0: 0.4, y1: 0.86 }],
    spine: [{ z: -1.75, w: 0.3, y0: 0.4, y1: 0.95 }, { z: -0.8, w: 0.19, y0: 0.4, y1: 0.82 }, { z: 0.8, w: 0.13, y0: 0.4, y1: 0.79 }, { z: 2.6, w: 0.1, y0: 0.3, y1: 0.72 }],
    tanks: { x: 2.25, y: -0.66, z0: -1.15, l: 3.3, r: 0.23 },
    star: { wing: { x: 3.35, z: 1.72, r: 0.44 }, fin: { y: 1.17, z: 3.85, r: 0.34 } },
    num: { z: -4.35, h: 0.42 },
    glare: -5.1,
    lamp: [-0.68, -4.7],
  },
};

/** What the view hangs on a type, in the model's frame: its navigation lights, its landing lamp, its jet pipe's mouth and radius. */
export interface JetPoints { red: THREE.Vector3; green: THREE.Vector3; white: THREE.Vector3; lamp: THREE.Vector3; pipe: THREE.Vector3; pipeR: number }
export function jetPoints(type: JetTypeId): JetPoints {
  const a = AIRCRAFT[type];
  const tip = a.wing.ribs[a.wing.ribs.length - 1]!;
  const top = a.fin[a.fin.length - 1]!;
  const y = a.wing.y + a.wing.rise * tip.at;
  const z = (tip.le + tip.te) / 2;
  return { red: V(-tip.at, y, z), green: V(tip.at, y, z), white: V(0, top.at - 0.1, top.te + 0.03), lamp: V(0, ...a.lamp), pipe: V(0, 0, a.pipe.z + a.pipe.out), pipeR: a.pipe.r };
}

// ------------------------------------------------------------------ how it is put together

/** What one aircraft is made of as it is built. */
interface Build {
  a: Aircraft;
  body: Airframe;
  glass: Airframe;
  num: string;
  /** With its stars and its number (the tests build one bare, to hold the paint to the skin). */
  marked: boolean;
}

/** The paint reaches only what stands this far out of the aircraft's middle (m): never its other side. */
const FRONT = -0.02;
const MATT = 0;
const PAINT = 0.08;

/** A steady number from 0 to 1 for a panel by its place. */
function hash(i: number, j: number): number {
  const x = Math.sin(i * 127.1 + j * 311.7 + 74.7) * 43758.5453;
  return x - Math.floor(x);
}
/** Bare metal in panels: no two sheets of it quite the same (panel i, j; `by` how unlike). */
const tone = (rgb: RGB, i: number, j: number, by = 0.3): RGB => {
  const k = 1 - by / 2 + by * hash(i, j);
  return [rgb[0] * k, rgb[1] * k, rgb[2] * k];
};
function bodyMetal(a: Aircraft): (p: THREE.Vector3) => RGB {
  // The engine's end is another metal, blued and browned by its heat.
  const hot = a.pipe.z - 1.5;
  return (p) => tone(p.z > hot ? HOT : METAL, Math.floor((p.z + 40) / 1.35), Math.floor((Math.atan2(p.y, Math.abs(p.x)) + Math.PI) / 0.8), 0.26);
}

function rect(x0: number, x1: number, y0: number, y1: number, c = 0): [number, number][] {
  const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)];
  if (c <= 0) return [[a, y0], [b, y0], [b, y1], [a, y1]];
  return [[a + c, y0], [b - c, y0], [b, y0 + c], [b, y1 - c], [b - c, y1], [a + c, y1], [a, y1 - c], [a, y0 + c]];
}
/** A line `w` wide from point to point, laid on the skin. */
function seam(pts: readonly (readonly [number, number])[], w = 0.014, rgb: RGB = LINE): Patch[] {
  const out: Patch[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[x0, y0], [x1, y1]] = [pts[i]!, pts[i + 1]!];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [px, py] = [(-(y1 - y0) / l) * (w / 2), ((x1 - x0) / l) * (w / 2)];
    out.push({ pts: [[x0 + px, y0 + py], [x1 + px, y1 + py], [x1 - px, y1 - py], [x0 - px, y0 - py]], rgb, over: LAID });
  }
  return out;
}
const outline = (r: readonly (readonly [number, number])[], w?: number) => seam([...r, r[0]!], w);

/** A frame looked down on from over height y: u to starboard, v ahead. */
const topFrame = (y: number): Frame => ({ at: V(0, y, 0), u: V(1, 0, 0), v: V(0, 0, -1) });

/** Both sides' paint (or one's): `at` turns a station z into the frame's u. */
function sides(s: Airframe, patches: (at: (z: number) => number) => Patch[], only?: 1 | -1, into?: Airframe): void {
  for (const side of only ? [only] : ([1, -1] as const)) paint(s, sideFrame(side, 0, 0), patches((z) => -side * z), FRONT, into);
}

/** Soot laid on aft from (z, y) over `l` m on a side, thickest at its root and along its middle. */
function streak(s: Airframe, side: 1 | -1, z: number, y: number, l: number, h: number, strong = 0.6): void {
  const mix = (u: number, v: number) => strong * Math.max(0, 1 - (-side * u - z) / l) * Math.max(0, 1 - Math.abs(v - y) / h);
  const at = (q: number, k: number): [number, number] => [-side * (z + l * q), y + k * h * (0.6 + 0.4 * q)];
  paint(s, sideFrame(side, 0, 0), [1, -1].map((k): Patch => ({ pts: [at(0, 0), at(1, 0), at(1, k), at(0, k)], rgb: SOOT, mix, over: LAID * 0.5 })), FRONT);
}

/** A star `r` m to a point about (u, v) in its frame; `plain` without its white outline (a third of a pixel at JET_FAR_M). */
function star(r: number, u = 0, v = 0, plain = false): Patch[] {
  return starPatches(r).slice(plain ? 6 : 0).map((p) => ({ ...p, gloss: PAINT, pts: p.pts.map(([x, y]) => [x + u, y + v] as const) }));
}

/** The frames of one wing's upper (`face` 1) or lower (−1) side, and a point of it (out from the middle, along) in them. */
function wingFrame(w: Surface, side: number, face: number): { f: Frame; at: (x: number, z: number) => [number, number] } {
  const u = V(face, face * side * w.rise, 0).normalize();
  return { f: { at: V(0, w.y, 0), u, v: V(0, 0, -1) }, at: (x, z) => [face * side * x, -z] };
}

/** A pair of wings or tailplanes, `lines` drawn on both faces and stars on the wings. */
function surface(b: Build, w: Surface, o: { lines?: (at: (x: number, z: number) => [number, number], face: number) => Patch[]; star?: { x: number; z: number; r: number } }): void {
  for (const side of [1, -1]) {
    const s = new Airframe();
    s.shine = GLOSS_METAL;
    const y = (x: number) => w.y + w.rise * x;
    s.foil(w.ribs.map((r) => ({ le: V(side * r.at, y(r.at), r.le), te: V(side * r.at, y(r.at), r.te), t: r.t })), V(0, 1, 0), (p) => tone(METAL, Math.floor(Math.abs(p.x) / 1.1), Math.floor((p.z + 40) / 1.2), 0.18));
    for (const face of [1, -1]) {
      const { f, at } = wingFrame(w, side, face);
      if (o.lines) paint(s, f, o.lines(at, face), 0);
      if (o.star && b.marked) {
        const [u, v] = at(o.star.x, o.star.z);
        paint(s, f, star(o.star.r, u, v), 0);
      }
    }
    b.body.add(s);
  }
}

/** The fin, its cap of dielectric, the rudder's line, a star on each face. */
function fin(b: Build, cap: number, rudder: readonly (readonly [number, number])[]): void {
  const s = new Airframe();
  s.shine = GLOSS_METAL;
  const { fin: ribs, star: at0 } = b.a;
  s.foil(ribs.map((r) => ({ le: V(0, r.at, r.le), te: V(0, r.at, r.te), t: r.t })), V(1, 0, 0), (p) => tone(METAL, Math.floor((p.z + 40) / 1.3), Math.floor(p.y * 1.2) + 9, 0.18));
  const top = ribs[ribs.length - 1]!.at;
  for (const side of [1, -1] as const) {
    const at = (z: number, y: number): [number, number] => [-side * z, y];
    paint(s, sideFrame(side, 0, 0), [{ pts: rect(-side * 2, -side * 9, cap, top + 0.1), rgb: CAP, gloss: PAINT }, ...seam(rudder.map(([y, z]) => at(z, y)), 0.018)], 0);
    if (b.marked) paint(s, sideFrame(side, at0.fin.y, at0.fin.z), star(at0.fin.r), 0);
  }
  b.body.add(s);
}

/** A thin upright plate with a rounded front: a fence, a pylon, a strake. `pts` [z, y] go round it, convex. */
function plate(b: Airframe, x: number, pts: readonly (readonly [number, number])[], t: number, rgb: RGB): void {
  const w = t / 2;
  const mid = pts.reduce((m, [z, y]) => [m[0]! + z / pts.length, m[1]! + y / pts.length], [0, 0]);
  for (const s of [1, -1]) b.flat(pts.map(([z, y]) => V(x + s * w, y, z)), V(s, 0, 0), rgb);
  pts.forEach(([z, y], i) => {
    const [z1, y1] = pts[(i + 1) % pts.length]!;
    const n = V(0, z - z1, y1 - y).normalize();
    if (n.y * ((y + y1) / 2 - mid[1]!) + n.z * ((z + z1) / 2 - mid[0]!) < 0) n.negate();
    b.flat([V(x - w, y, z), V(x + w, y, z), V(x + w, y1, z1), V(x - w, y1, z1)], n, rgb);
  });
}

/** Where a wing's skin is: its chord line's height out at x. */
const wingY = (w: Surface, x: number) => w.y + w.rise * x;
/** Its edges out at x. */
function edges(w: Surface, x: number): { le: number; te: number } {
  const i = Math.max(1, w.ribs.findIndex((r) => r.at >= x));
  const [p, q] = [w.ribs[i - 1]!, w.ribs[i]!];
  const t = (x - p.at) / (q.at - p.at);
  return { le: p.le + (q.le - p.le) * t, te: p.te + (q.te - p.te) * t };
}

/** A fence over a wing at x: from `from` to `to` of its chord, `h` m high. */
function fence(b: Build, x: number, from: number, to: number, h: number): void {
  const { le, te } = edges(b.a.wing, x);
  const [z0, z1] = [le + (te - le) * from, le + (te - le) * to];
  const y = wingY(b.a.wing, x);
  for (const s of [1, -1]) plate(b.body, s * x, [[z0, y - 0.03], [z0 + 0.12, y + h * 0.8], [z0 + 0.3, y + h], [z1 - 0.1, y + h * 0.85], [z1, y - 0.01]], 0.025, METAL);
}

/** The boom that feels the air ahead: `z0` its point, its root in the skin at `z1`. */
function pitot(b: Airframe, x: number, y: number, z0: number, z1: number, vanes = false): void {
  b.turn(V(x, y, z0), V(0, 0, 1), [[0, 0], [0.03, 0.012], [0.7, 0.014], [0.74, 0.024], [z1 - z0 - 0.3, 0.032], [z1 - z0, 0.06], [z1 - z0 + 0.5, 0]], 6, METAL);
  if (vanes) {
    b.box(x - 0.11, x + 0.11, y - 0.004, y + 0.004, z0 + 0.82, z0 + 0.9, METAL);
    b.box(x - 0.004, x + 0.004, y - 0.11, y + 0.11, z0 + 1.0, z0 + 1.08, METAL);
  }
}

/** The body: its skin open at both ends, the throat with its cone or splitter, the nozzle's petals and the pipe one sees into. */
function fuselage(b: Build, detail: (s: Airframe) => void): void {
  const { a, body } = b;
  const s = new Airframe();
  s.shine = GLOSS_METAL;
  s.loft(a.body, SEG, (i) => (i === 0 || a.body[i + 1]!.z - a.body[i]!.z < 1.4 ? 1 : 2), bodyMetal(a), true);
  detail(s);
  if (b.marked) for (const side of [1, -1]) paint(s, sideFrame(side, 0, a.num.z), numberPatches(b.num, a.num.h, MARK_RED).map((p) => ({ ...p, gloss: PAINT })), FRONT);
  body.add(s);
  ends(body, a, SEG);
}

/** The lining of the intake and the pipe: both face into the hole, and end in a wall that faces out of it. */
function ends(body: Airframe, a: Aircraft, seg: number): void {
  const ahead = V(0, 0, 1);
  const { intake: n, pipe: p } = a;
  if (seg < 16) {
    // Far off: a dark hole ahead with its cone, a dark hole behind.
    body.turn(V(0, 0, n.z), ahead, [[0.3, 0], [0.3, n.r * 0.86], [0, n.r]], seg, DARK);
    if (n.cone) body.turn(V(0, 0, n.cone.z), ahead, [n.cone.prof[0]!, n.cone.prof[2]!, n.cone.prof[3]!], 6, CONE);
    body.turn(V(0, 0, p.z), ahead, [[0, a.body[a.body.length - 1]!.w], [p.out, p.r]], seg, BURNT);
    body.turn(V(0, 0, p.z + p.out), ahead, [[0, p.r], [-0.3, p.r * 0.9], [-0.3, 0]], seg, DARK);
    return;
  }
  body.shine = GLOSS_METAL;
  // From the wall at its foot up to the lip (a profile that runs forwards faces the axis), the lip itself bright.
  body.turn(V(0, 0, n.z), ahead, [[0.07, n.r * 0.9], [0.015, n.r * 0.945], [0, n.r]], seg, METAL);
  body.shine = MATT;
  body.turn(V(0, 0, n.z), ahead, [[1.6, 0], [1.6, n.r * 0.86], [0.55, n.r * 0.86], [0.07, n.r * 0.9]], seg, (z) => (z > 1.5 ? DARK : THROAT));
  if (n.cone) {
    body.shine = 0.25;
    body.turn(V(0, 0, n.cone.z), ahead, n.cone.prof, Math.min(seg, 14), CONE);
  } else {
    // The splitter: an upright wall that parts the air round the cockpit, its edge set back in the lip.
    body.shine = GLOSS_METAL;
    const h = n.r * 0.87;
    body.sheet([[V(0, -h, n.z + 0.1), V(0, h, n.z + 0.1)], [V(0.045, -h, n.z + 0.2), V(0.045, h, n.z + 0.2)], [V(0.06, -h, n.z + 1.6), V(0.06, h, n.z + 1.6)]], false, METAL, () => V(-1, 0, n.z + 1));
    body.sheet([[V(0, -h, n.z + 0.1), V(0, h, n.z + 0.1)], [V(-0.045, -h, n.z + 0.2), V(-0.045, h, n.z + 0.2)], [V(-0.06, -h, n.z + 1.6), V(-0.06, h, n.z + 1.6)]], false, METAL, () => V(1, 0, n.z + 1));
  }
  const last = a.body[a.body.length - 1]!;
  // The end of the skin, the dark gap inside it, the nozzle's petals (each its own shade of burnt steel), the pipe.
  body.shine = MATT;
  body.turn(V(0, 0, p.z), ahead, [[0, last.w], [-0.02, last.w - 0.03], [-0.12, p.r + 0.01]], seg, DARK);
  body.shine = 0.3;
  for (let k = 0; k < seg; k++) {
    const q = (i: number, r: number, z: number) => V(Math.cos((i / seg) * Math.PI * 2) * r, Math.sin((i / seg) * Math.PI * 2) * r, z);
    const out = V(0, 0, 0).copy(q(k + 0.5, 1, 0));
    body.flat([q(k, p.r + 0.015, p.z - 0.12), q(k + 1, p.r + 0.015, p.z - 0.12), q(k + 1, p.r, p.z + p.out), q(k, p.r, p.z + p.out)], out, tone(BURNT, k, 3, 0.9));
  }
  body.shine = MATT;
  body.turn(V(0, 0, p.z + p.out), ahead, [[0, p.r], [-0.01, p.r - 0.025], [-0.4, p.r - 0.04], [-1.3, p.r - 0.05], [-1.3, 0]], seg, (z) => (z > -0.3 ? BURNT : z > -1 ? THROAT : DARK));
  // The ring that holds the flame, deep in the pipe.
  body.turn(V(0, 0, p.z + p.out - 1.05), ahead, [[-0.05, p.r * 0.5], [0, p.r * 0.56], [0.03, p.r * 0.52], [0, p.r * 0.44], [-0.05, p.r * 0.5]], 14, BURNT);
}

/** Points round the near body. */
const SEG = 20;

/** The pilot from the chest up: a dark suit, a white helmet, a dark mask and visor; no face. */
function pilot(b: Airframe, y: number, z: number): void {
  const rows = ([[0, 0.24, 0.13], [0.2, 0.25, 0.14], [0.3, 0.2, 0.12], [0.36, 0.08, 0.08], [0.42, 0.07, 0.07]] as const).map(([dy, w, d]) => Array.from({ length: 8 }, (_, i) => V(Math.cos((i / 8) * Math.PI * 2) * w, y + dy, z + Math.sin((i / 8) * Math.PI * 2) * d)));
  b.shine = MATT;
  b.sheet(rows, true, SUIT, (i) => V(0, rows[i]![0]!.y - 0.03, z));
  const hy = y + 0.5;
  const head = Array.from({ length: 7 }, (_, i) => {
    const t = (i / 6) * Math.PI;
    return Array.from({ length: 10 }, (_, j) => V(Math.sin(t) * Math.cos((j / 10) * Math.PI * 2) * 0.125, hy + Math.cos(t) * 0.145, z + Math.sin(t) * Math.sin((j / 10) * Math.PI * 2) * 0.14));
  });
  b.shine = 0.4;
  b.sheet(head, true, (p) => (p.z < z - 0.05 && p.y < hy + 0.06 ? DARK : HELMET), () => V(0, hy, z));
  // The seat's head-rest behind him.
  b.shine = MATT;
  b.box(-0.13, 0.13, y - 0.1, y + 0.56, z + 0.2, z + 0.3, COCKPIT);
}

/**
 * The canopy: one bubble faired into the spine, its panes cut out of it into the glass, what is left its frames, lined
 * so that a frame on the far side is seen through the glass. `panes` are drawn on each side ([z, y]), `screen` from ahead.
 */
function canopy(b: Build, panes: readonly (readonly (readonly [number, number])[])[], screen: Patch['pts'], seat: { y: number; z: number }): void {
  const { a, body, glass } = b;
  const c = new Airframe();
  c.shine = GLOSS_METAL;
  c.loft(a.canopy, 16, (i) => (i === 1 || i === 2 ? 2 : 1), METAL);
  glass.shine = 1;
  const pane = (pts: Patch['pts']): Patch => ({ pts, rgb: PANE, gloss: 1 });
  paint(c, { at: V(0, 0, a.canopy[2]!.z), u: V(-1, 0, 0), v: V(0, 1, 0) }, [pane(screen)], 0, glass);
  // Before the screen the bubble's foot carries on the matt panel.
  const foot = Math.min(...screen.map((p) => p[1])) - 0.02;
  paint(c, { at: V(0, 0, a.canopy[2]!.z), u: V(-1, 0, 0), v: V(0, 1, 0) }, [{ pts: rect(-1, 1, 0, foot), rgb: GLARE, gloss: MATT }], 0);
  sides(c, (at) => panes.map((p) => pane(p.map(([z, y]) => [at(z), y] as const))), undefined, glass);
  // The frames' insides: the same faces turned round (one face is drawn, so the two never fight for one place).
  const lining = new Airframe();
  const v = (from: readonly number[], i: number, k = 1) => V(from[i]! * k, from[i + 1]! * k, from[i + 2]! * k);
  for (let i = 0; i < c.pos.length; i += 9) {
    lining.tri(v(c.pos, i), v(c.pos, i + 3), v(c.pos, i + 6), v(c.nor, i, -1), v(c.nor, i + 3, -1), v(c.nor, i + 6, -1), COCKPIT);
  }
  body.add(lining);
  body.add(c);
  pilot(body, seat.y, seat.z);
  // The gun sight on its coaming.
  body.box(-0.16, 0.16, seat.y, seat.y + 0.22, seat.z - 0.78, seat.z - 0.55, COCKPIT);
  body.box(-0.05, 0.05, seat.y + 0.2, seat.y + 0.4, seat.z - 0.68, seat.z - 0.6, DARK);
}

/** The cockpit's sill cut into the body's top under the glass, and the matt panel before the windscreen. */
function topPaint(s: Airframe, a: Aircraft, far = false): void {
  const [c0, c1] = [a.canopy[0]!, a.canopy[a.canopy.length - 2]!];
  const w = Math.max(...a.canopy.map((k) => k.w)) - 0.03;
  const panel: Patch = { pts: [[-0.34, -c0.z - 0.4], [-0.24, -a.glare], [0.24, -a.glare], [0.34, -c0.z - 0.4]], rgb: GLARE, gloss: MATT };
  paint(s, topFrame(0.2), far ? [panel] : [
    { pts: [[-0.16, -c0.z - 0.12], [0.16, -c0.z - 0.12], [w, -c0.z - 0.6], [w, -c1.z], [-w, -c1.z], [-w, -c0.z - 0.6]], rgb: COCKPIT, gloss: MATT },
    panel,
  ], 0);
}

/** A drop tank on its pylon, with its fins: `r` in radius, `l` long. */
function tanks(b: Build, plan: { top: number; z0: number; z1: number }): void {
  const { x, y, z0, l, r } = b.a.tanks;
  for (const s of x ? [1, -1] : [1]) {
    const t = b.body;
    t.shine = GLOSS_METAL;
    t.turn(V(s * x, y, z0), V(0, 0, 1), [[0, 0], [l * 0.03, r * 0.3], [l * 0.12, r * 0.72], [l * 0.28, r], [l * 0.6, r], [l * 0.85, r * 0.6], [l, 0]], 9, (z) => tone(METAL, Math.floor(z / 0.9), 5));
    plate(t, s * x, [[plan.z0, plan.top], [plan.z0 + 0.25, y + r - 0.04], [plan.z1 - 0.1, y + r - 0.04], [plan.z1, plan.top]], 0.07, METAL);
    for (const [dx, dy] of [[1, -0.6], [-1, -0.6]] as const) {
      const zt = z0 + l;
      const q = (k: number, z: number) => V(s * x + dx * k, y + dy * k, z);
      for (const f of [1, -1]) t.flat([q(0.06, zt - 0.75), q(r * 1.25, zt - 0.32), q(r * 1.25, zt - 0.1), q(0.02, zt - 0.12)], V(-dy * f, dx * f, 0).normalize(), METAL);
    }
  }
}

/** A gun's fairing let into the side: its trough and its barrel, and the soot behind the muzzle. */
function gun(b: Airframe, x: number, y: number, z: number, l: number, r: number): void {
  b.shine = GLOSS_METAL;
  b.turn(V(x, y, z), V(0, 0, 1), [[0, r * 1.5], [l * 0.5, r * 2.2], [l, 0]], 8, METAL);
  b.turn(V(x, y, z), V(0, 0, 1), [[0, 0], [0, r * 1.5]], 8, DARK);
  b.shine = 0.3;
  b.turn(V(x, y, z - 0.32), V(0, 0, 1), [[0, r * 0.6], [0, r], [0.4, r]], 8, BURNT);
  b.turn(V(x, y, z - 0.32), V(0, 0, 1), [[0.01, 0], [0, r * 0.6]], 8, DARK);
}

/** A blade aerial: a small streamlined fin on the skin. */
function aerial(b: Airframe, y: number, z: number, h: number, c: number): void {
  b.shine = PAINT;
  b.foil([{ le: V(0, y, z), te: V(0, y, z + c), t: 0.03 }, { le: V(0, y + h, z + c * 0.45), te: V(0, y + h, z + c * 1.05), t: 0.015 }], V(1, 0, 0), CAP, 'thin');
}

/** The spine behind the canopy. */
function spine(b: Build): void {
  b.body.shine = GLOSS_METAL;
  b.body.loft(b.a.spine, 14, 1, (p) => tone(METAL, Math.floor((p.z + 40) / 1.6), 2));
}

/** Rings round the body at the joints of its sections. */
const joints = (at: (z: number) => number, zs: readonly number[]) => zs.flatMap((z) => seam([[at(z), -1], [at(z), 1]], 0.016));

// ------------------------------------------------------------------ the three

function mig21(b: Build): void {
  const { a, body } = b;
  fuselage(b, (s) => {
    topPaint(s, a);
    sides(s, (at) => [
      ...joints(at, [-5.85, -4.45, -1.5, 0.6, 3.0, 4.95]),
      ...seam([[at(-5.85), 0.3], [at(4.95), 0.34]], 0.012),
      ...seam([[at(-4.4), -0.3], [at(-1.7), -0.32]], 0.012),
      // The small doors that let more air in, beside the nose; the gun's bay; the brakes under the wing's root.
      ...outline(rect(at(-4.15), at(-3.8), -0.12, 0.1)),
      ...outline(rect(at(-2.9), at(-2.0), -0.22, 0.06)),
      // The bleed's louvres on the engine's end.
      ...[5.1, 5.24, 5.38].map((z) => ({ pts: rect(at(z), at(z + 0.06), 0.12, 0.3), rgb: DARK, over: LAID })),
    ]);
    paint(s, bellyFrame(0, -0.1), [
      // The nose leg's doors, the two brakes forward and the one behind, the wheels' doors.
      ...outline(rect(-0.17, 0.17, 3.15, 4.75)), ...seam([[0, 3.15], [0, 4.75]], 0.012),
      ...[1, -1].flatMap((k) => outline(rect(k * 0.08, k * 0.5, 1.6, 2.75))),
      ...outline(rect(-0.28, 0.28, -3.3, -2.45)),
      ...[1, -1].flatMap((k) => outline(rect(k * 0.06, k * 0.56, 0.15, 1.3))),
    ], FRONT);
    streak(s, 1, -2.2, -0.42, 2.1, 0.2, 0.75);
    for (const side of [1, -1] as const) streak(s, side, 5.35, 0.0, 1.1, 0.5, 0.35);
  });
  spine(b);
  canopy(b, [
    [[-4.0, 0.66], [-3.72, 0.66], [-2.62, 0.68], [-2.62, 1.12], [-3.4, 1.12], [-3.75, 0.92]],
    [[-2.54, 0.7], [-2.1, 0.74], [-1.98, 0.9], [-2.54, 0.98]],
  ], [[-0.2, 0.66], [0.2, 0.66], [0.17, 0.94], [-0.17, 0.94]], { y: 0.42, z: -3.0 });
  surface(b, a.wing, {
    star: a.star.wing,
    lines: (at) => [
      // Flap and aileron, their hinge line and the gap between them; the spar; the tip's joint; a tank's door.
      ...seam([at(0.7, 3.2), at(1.95, 3.18), at(3.3, 3.42)], 0.02),
      ...seam([at(1.95, 3.18), at(1.95, 4.0)], 0.02),
      ...seam([at(0.7, 3.2), at(0.7, 4.0)], 0.02),
      ...seam([at(0.65, 1.5), at(2.35, 1.6)]),
      ...seam([at(1.35, 0.05), at(1.35, 3.18)]),
      ...seam([at(3.38, 3.1), at(3.38, 3.95)]),
    ],
  });
  fence(b, 2.95, 0.02, 0.55, 0.11);
  surface(b, a.tail, { lines: (at) => seam([at(0.65, 4.7), at(0.65, 6.0)]) });
  // The balance weights at the tailplane's tips.
  body.shine = GLOSS_METAL;
  for (const s of [1, -1]) body.turn(V(s * 1.84, a.tail.y, 6.22), V(0, 0, 1), [[0, 0], [0.12, 0.028], [0.6, 0.028], [0.78, 0]], 6, METAL);
  fin(b, 2.32, [[0.72, 5.62], [2.3, 6.35]]);
  body.shine = GLOSS_METAL;
  body.foil([{ le: V(0, -0.5, 3.9), te: V(0, -0.45, 5.9), t: 0.07 }, { le: V(0, -0.95, 4.75), te: V(0, -0.88, 5.75), t: 0.03 }], V(1, 0, 0), METAL, 'thin');
  tanks(b, { top: -0.6, z0: -1.1, z1: 0.9 });
  // One gun, low on the starboard side; the boom under the lip, where the early machine carried it.
  gun(body, 0.5, -0.42, -2.35, 1.6, 0.035);
  body.shine = GLOSS_METAL;
  pitot(body, 0, -0.42, -8.71, -6.45);
  aerial(body, 0.72, -0.2, 0.3, 0.3);
  aerial(body, -0.62, -4.1, -0.16, 0.2);
}

function su7(b: Build): void {
  const { a, body } = b;
  fuselage(b, (s) => {
    topPaint(s, a);
    sides(s, (at) => [
      ...joints(at, [-7.2, -5.15, -2.6, 5.9]),
      ...seam([[at(-7.2), 0.36], [at(5.9), 0.42]], 0.012),
      // The spill doors round the nose.
      ...[0.18, -0.4].map((y) => ({ pts: rect(at(-7.0), at(-6.78), y, y + 0.2), rgb: THROAT, over: LAID })),
      // The brakes: four doors round the tail.
      ...outline(rect(at(3.65), at(5.0), 0.28, 0.66)),
      ...outline(rect(at(3.65), at(5.0), -0.68, -0.3)),
      // The plate that takes the gun's blast, before the wing's root.
      { pts: [[at(-4.6), -0.3], [at(-2.6), -0.34], [at(-2.6), 0.14], [at(-4.6), 0.08]], rgb: HOT, gloss: 0.35, mix: 0.75, over: LAID * 0.5 },
      ...[6.1, 6.25, 6.4].map((z) => ({ pts: rect(at(z), at(z + 0.07), 0.2, 0.42), rgb: DARK, over: LAID })),
    ]);
    paint(s, bellyFrame(0, -0.1), [
      ...outline(rect(-0.2, 0.2, 4.3, 6.4)),
      ...[1, -1].flatMap((k) => outline(rect(k * 0.08, k * 0.6, -0.4, 1.0))),
    ], FRONT);
    for (const side of [1, -1] as const) {
      streak(s, side, -3.1, -0.1, 2.0, 0.22, 0.7);
    }
  });
  spine(b);
  // The pipes that run outside the skin, either side of the spine.
  body.shine = GLOSS_METAL;
  for (const s of [1, -1]) body.turn(V(s * 0.43, 0.7, -2.7), V(0, 0, 1), [[0, 0], [0.25, 0.075], [6.9, 0.075], [7.3, 0]], 6, METAL);
  canopy(b, [
    [[-4.72, 0.84], [-4.4, 0.84], [-4.4, 1.04], [-4.55, 1.0]],
    [[-4.3, 0.84], [-3.42, 0.84], [-3.42, 1.34], [-4.0, 1.34], [-4.3, 1.1]],
    [[-3.34, 0.86], [-2.98, 0.9], [-2.98, 1.12], [-3.34, 1.17]],
  ], [[-0.24, 0.84], [0.24, 0.84], [0.2, 1.12], [-0.2, 1.12]], { y: 0.6, z: -3.72 });
  surface(b, a.wing, {
    star: a.star.wing,
    lines: (at) => [
      // The flap by the root, the aileron outboard, the spars, the wheel's door.
      ...seam([at(0.8, 2.45), at(1.9, 2.5), at(1.9, 3.25)], 0.022),
      ...seam([at(2.75, 4.0), at(2.75, 3.35), at(4.3, 4.85), at(4.3, 5.45)], 0.022),
      ...seam([at(1.9, -0.1), at(1.9, 2.5)]),
    ],
  });
  fence(b, 2.35, 0.0, 0.8, 0.2);
  fence(b, 3.95, 0.0, 0.8, 0.17);
  surface(b, a.tail, { lines: (at) => seam([at(0.8, 5.4), at(0.8, 7.1)]) });
  body.shine = GLOSS_METAL;
  for (const s of [1, -1]) body.turn(V(s * 2.2, a.tail.y, 7.0), V(0, 0, 1), [[0, 0], [0.14, 0.035], [0.8, 0.035], [1.05, 0]], 6, METAL);
  fin(b, 2.55, [[0.8, 6.35], [2.53, 7.25]]);
  tanks(b, { top: -0.7, z0: -0.7, z1: 1.3 });
  // A gun in the root of each wing.
  for (const s of [1, -1]) gun(body, s * 0.86, -0.13, -2.75, 1.3, 0.04);
  body.shine = GLOSS_METAL;
  pitot(body, 0.26, 0.55, -9.9, -7.4, true);
  aerial(body, 0.95, 0.4, 0.34, 0.36);
}

function mig17(b: Build): void {
  const { a, body } = b;
  fuselage(b, (s) => {
    topPaint(s, a);
    sides(s, (at) => [
      ...joints(at, [-4.95, -3.75, -1.9, 0.55, 2.2, 3.9]),
      ...seam([[at(-4.95), 0.32], [at(2.2), 0.36]], 0.012),
      ...outline(rect(at(-3.6), at(-2.7), -0.26, 0.12)),
      // The big brakes on the tail's sides.
      ...outline([[at(2.35), -0.42], [at(3.35), -0.36], [at(3.5), 0.28], [at(2.35), 0.38]], 0.02),
    ]);
    paint(s, bellyFrame(0, -0.1), [
      ...outline(rect(-0.18, 0.18, 3.3, 4.6)), ...seam([[0, 3.3], [0, 4.6]], 0.012),
      // The tray the guns are winched down on.
      ...outline(rect(-0.42, 0.42, 1.95, 3.15)),
      ...[1, -1].flatMap((k) => outline(rect(k * 0.1, k * 0.6, -0.5, 0.9))),
    ], FRONT);
    streak(s, 1, -3.7, -0.46, 1.9, 0.2, 0.75);
    streak(s, -1, -3.7, -0.46, 1.9, 0.24, 0.8);
  });
  spine(b);
  canopy(b, [
    [[-3.75, 0.74], [-3.5, 0.74], [-3.5, 0.94], [-3.62, 0.88]],
    [[-3.4, 0.74], [-2.55, 0.74], [-2.55, 1.28], [-3.1, 1.28], [-3.4, 1.02]],
    [[-2.47, 0.76], [-1.95, 0.8], [-1.82, 0.88], [-2.47, 1.08]],
  ], [[-0.22, 0.74], [0.22, 0.74], [0.18, 1.02], [-0.18, 1.02]], { y: 0.52, z: -2.85 });
  // The periscope on the canopy's bow, by which he looks behind him.
  body.shine = PAINT;
  body.box(-0.05, 0.05, 1.14, 1.26, -3.12, -2.98, DARK);
  surface(b, a.wing, {
    star: a.star.wing,
    lines: (at) => [
      ...seam([at(0.8, 0.75), at(2.35, 1.1), at(2.35, 1.8)], 0.022),
      ...seam([at(2.6, 1.95), at(2.6, 1.35), at(4.35, 2.55), at(4.35, 2.95)], 0.022),
      ...seam([at(4.42, 1.75), at(4.42, 3.0)]),
    ],
  });
  for (const x of [1.55, 2.7, 3.95]) fence(b, x, 0.03, 0.85, 0.13);
  surface(b, a.tail, { lines: (at) => seam([at(0.12, 4.5), at(1.45, 5.42)], 0.018) });
  fin(b, 2.3, [[0.62, 4.12], [2.28, 4.95]]);
  // The bullet where fin and tailplane meet.
  body.shine = GLOSS_METAL;
  body.turn(V(0, a.tail.y, 3.4), V(0, 0, 1), [[0, 0], [0.25, 0.09], [1.0, 0.1], [1.7, 0]], 8, METAL);
  body.foil([{ le: V(0, -0.45, 2.9), te: V(0, -0.38, 4.5), t: 0.06 }, { le: V(0, -0.76, 3.6), te: V(0, -0.68, 4.42), t: 0.03 }], V(1, 0, 0), METAL, 'thin');
  tanks(b, { top: wingY(a.wing, a.tanks.x) - 0.04, z0: 0.0, z1: 1.2 });
  // One heavy gun to starboard, two lighter ones to port.
  gun(body, 0.36, -0.58, -4.0, 1.5, 0.045);
  gun(body, -0.3, -0.62, -4.0, 1.3, 0.03);
  gun(body, -0.47, -0.46, -4.0, 1.3, 0.03);
  // The boom near the starboard tip.
  body.shine = GLOSS_METAL;
  pitot(body, 4.1, wingY(a.wing, 4.1), 0.3, 1.6);
  aerial(body, 0.76, -0.1, 0.36, 0.24);
}

function build(type: JetTypeId, num: string, marked = true): Build {
  const b: Build = { a: AIRCRAFT[type], body: new Airframe(), glass: new Airframe(), num, marked };
  (type === 'mig21' ? mig21 : type === 'su7' ? su7 : mig17)(b);
  return b;
}

/** The aircraft of a type with its number: its body in one geometry and its glass in another; `marked` false leaves it bare (the tests). */
export function jetModel(type: JetTypeId, num: string, marked = true): { body: THREE.BufferGeometry; glass: THREE.BufferGeometry } {
  const b = build(type, num, marked);
  return { body: b.body.geometry(), glass: b.glass.geometry() };
}

/** The same aircraft beyond JET_FAR_M: the same outline from the same figures, with its stars and without its lines. */
export function jetFar(type: JetTypeId): THREE.BufferGeometry {
  const g = plain(type);
  // The metal a tone darker than near to: at 600 m an aircraft is ten pixels of pale sky's reflection against that sky.
  const [c, k] = [g.getAttribute('color'), g.getAttribute('aGloss')];
  for (let i = 0; i < c.count; i++) if (k.getX(i) === GLOSS_METAL && !same(c, i, MARK_RED)) c.setXYZ(i, c.getX(i) * FAR_TONE, c.getY(i) * FAR_TONE, c.getZ(i) * FAR_TONE);
  return g;
}
const same = (c: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, k: readonly number[]) => Math.abs(c.getX(i) - k[0]!) + Math.abs(c.getY(i) - k[1]!) < 0.01;
const FAR_TONE = 0.72;

function plain(type: JetTypeId): THREE.BufferGeometry {
  const a = AIRCRAFT[type];
  const far: Build = { a, body: new Airframe(), glass: new Airframe(), num: '', marked: true };
  const { body } = far;
  const seg = 12;
  body.shine = GLOSS_METAL;
  const s = new Airframe();
  s.shine = GLOSS_METAL;
  s.loft(a.body, seg, 1, bodyMetal(a), true);
  topPaint(s, a, true);
  body.add(s);
  ends(body, a, seg);
  body.shine = GLOSS_METAL;
  body.loft(a.spine, 8, 1, METAL);
  body.shine = 1;
  const c1 = a.canopy[a.canopy.length - 2]!.z;
  body.loft(a.canopy, 8, 1, (p) => (p.z > c1 ? METAL : p.z < a.canopy[1]!.z ? GLARE : PANE));
  for (const [w, mark] of [[a.wing, a.star.wing], [a.tail, undefined]] as const) {
    for (const side of [1, -1]) {
      const s = new Airframe();
      s.shine = GLOSS_METAL;
      s.foil(w.ribs.map((r) => ({ le: V(side * r.at, wingY(w, r.at), r.le), te: V(side * r.at, wingY(w, r.at), r.te), t: r.t })), V(0, 1, 0), METAL, 'thin');
      if (mark) for (const face of [1, -1]) {
        const { f, at } = wingFrame(w, side, face);
        paint(s, f, star(mark.r, ...at(mark.x, mark.z), true), 0);
      }
      body.add(s);
    }
  }
  const f = new Airframe();
  f.shine = GLOSS_METAL;
  f.foil(a.fin.map((r) => ({ le: V(0, r.at, r.le), te: V(0, r.at, r.te), t: r.t })), V(1, 0, 0), (p) => (p.y > a.fin[a.fin.length - 2]!.at - 0.2 ? CAP : METAL), 'thin');
  for (const side of [1, -1]) paint(f, sideFrame(side, a.star.fin.y, a.star.fin.z), star(a.star.fin.r, 0, 0, true), 0);
  body.add(f);
  const { x, y, z0, l, r } = a.tanks;
  body.shine = GLOSS_METAL;
  for (const k of x ? [1, -1] : [1]) body.turn(V(k * x, y, z0), V(0, 0, 1), [[0, 0], [l * 0.12, r * 0.72], [l * 0.28, r], [l * 0.6, r], [l, 0]], 8, METAL);
  return body.geometry();
}

