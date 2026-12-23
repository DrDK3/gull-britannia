/**
 * Round "helicopters": the Air Regiment's helicopters, drawn as themselves (docs/1967/helicopters.md): each type's
 * body, glazing, rotor mast, tail and undercarriage at its own dimensions (HELI_TYPES, src/gull/game/helicopters.ts),
 * in the dark green the Soviet forces' helicopters wore (the Navy's small one in grey), with red stars outlined in
 * white on the sides and under the belly, and a two-digit number in yellow on each side. No unit's badge, no slogan.
 * Built from a handful of shapes (bodies of revolution, flat panels, boxes), flat-shaded, with vertex colours: one
 * draw for the body, one for each rotor. Model frame: metres, nose towards −z, right +x, up +y, the origin on the
 * rotor's axis at the middle of the body's height (the game's pose).
 */
import * as THREE from 'three';
import { HELI_TYPES, type HeliTypeId } from '../game/helicopters';
import { Builder, type RGB } from './jetModels';
import { bellyFrame, numberPatches, paint, sideFrame, starPatches } from './skin';

// Colours are linear, as the jets' are: a dark olive green is about a twentieth of white, not a fifth (drawn at a
// fifth, the first machine was the green of a mint).
const GREEN: RGB = [0.06, 0.085, 0.04];
const GREEN_DARK: RGB = [0.038, 0.054, 0.027];
const NAVY: RGB = [0.19, 0.23, 0.26];
const NAVY_DARK: RGB = [0.105, 0.13, 0.15];
const GLASS: RGB = [0.13, 0.19, 0.25];
/** Glazing against a pale body: darker, or the Navy's cabin is all one grey. */
const GLASS_DEEP: RGB = [0.04, 0.07, 0.105];
const DARK: RGB = [0.016, 0.016, 0.019];
const BLADE: RGB = [0.035, 0.037, 0.035];
const TIP: RGB = [0.7, 0.5, 0.08];
const YELLOW: RGB = [0.8, 0.55, 0.05];
/** The numbers' paint, for the tests. */
export const HELI_YELLOW = YELLOW;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A box between two corners. */
function box(b: Builder, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, rgb: RGB): void {
  b.quad(V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), V(x1, y0, z1), rgb);
  b.quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), rgb);
  b.quad(V(x0, y1, z0), V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), rgb);
  b.quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), rgb);
  b.quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), rgb);
  b.quad(V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), V(x1, y0, z0), rgb);
}

/** A body of revolution about an axis parallel to z through (x, y): `prof` [z, radius, y offset?]. */
function latheAt(b: Builder, prof: readonly (readonly [number, number, number?])[], seg: number, rgb: RGB | ((z: number) => RGB), x = 0, y = 0, squash = 1): void {
  const t = new Builder();
  t.lathe(prof, seg, rgb, squash);
  for (let i = 0; i < t.pos.length; i += 3) b.pos.push(t.pos[i]! + x, t.pos[i + 1]! + y, t.pos[i + 2]!);
  b.col.push(...t.col);
}

/** An upright cylinder (a rotor mast, a leg): about a vertical axis at (x, z), from y0 to y1. */
function post(b: Builder, x: number, z: number, y0: number, y1: number, r: number, rgb: RGB, n = 8): void {
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2;
    const a1 = ((k + 1) / n) * Math.PI * 2;
    const p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r] as const;
    const p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r] as const;
    b.quad(V(p0[0], y0, p0[1]), V(p0[0], y1, p0[1]), V(p1[0], y1, p1[1]), V(p1[0], y0, p1[1]), rgb);
    b.tri(V(x, y1, z), V(p1[0], y1, p1[1]), V(p0[0], y1, p0[1]), rgb);
  }
}

/** A wheel on an axle across the machine: its middle at (x, y, z), `r` in radius, `w` wide. */
function wheel(b: Builder, x: number, y: number, z: number, r: number, w: number): void {
  const n = 10;
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2;
    const a1 = ((k + 1) / n) * Math.PI * 2;
    const [y0, z0, y1, z1] = [y + Math.cos(a0) * r, z + Math.sin(a0) * r, y + Math.cos(a1) * r, z + Math.sin(a1) * r];
    b.quad(V(x - w / 2, y0, z0), V(x + w / 2, y0, z0), V(x + w / 2, y1, z1), V(x - w / 2, y1, z1), DARK);
    b.tri(V(x + w / 2, y, z), V(x + w / 2, y0, z0), V(x + w / 2, y1, z1), DARK);
    b.tri(V(x - w / 2, y, z), V(x - w / 2, y1, z1), V(x - w / 2, y0, z0), DARK);
  }
}

/** A strut from one point to another: a thin square bar. */
function strut(b: Builder, a: THREE.Vector3, c: THREE.Vector3, t: number, rgb: RGB): void {
  const along = new THREE.Vector3().subVectors(c, a).normalize();
  const side = new THREE.Vector3().crossVectors(along, Math.abs(along.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize().multiplyScalar(t / 2);
  const up = new THREE.Vector3().crossVectors(along, side).normalize().multiplyScalar(t / 2);
  const ring = (p: THREE.Vector3) => [p.clone().add(side).add(up), p.clone().sub(side).add(up), p.clone().sub(side).sub(up), p.clone().add(side).sub(up)];
  const [r0, r1] = [ring(a), ring(c)];
  for (let i = 0; i < 4; i++) b.quad(r0[i]!, r0[(i + 1) % 4]!, r1[(i + 1) % 4]!, r1[i]!, rgb);
}

/** A round window or an intake on the machine's side: a dark disc at (side·x, y, z), `r` in radius. */
function port(b: Builder, x: number, y: number, z: number, r: number, rgb: RGB = GLASS): void {
  const pts: [number, number][] = [];
  for (let k = 0; k < 8; k++) pts.push([Math.cos((k / 8) * Math.PI * 2) * r, Math.sin((k / 8) * Math.PI * 2) * r]);
  for (const side of [1, -1]) b.decal(pts, (u, v) => V(side * x, y + v, z + u), rgb);
}

/** A part of a machine that carries markings: built and painted by itself, then added to the rest. */
function skin(b: Builder, build: (s: Builder) => void): void {
  const s = new Builder();
  build(s);
  b.pos.push(...s.pos);
  b.col.push(...s.col);
}

/** Whether stars and numbers are painted: off only for heliSkin. */
let marked = true;
/** Paint reaches only what stands this far out of the machine's middle (m): never its other side. */
const FRONT = -0.02;

/** (airnavy) A red star outlined in white painted on each side of a skin at (y, z), its middle at z = `z`. */
function sideStars(s: Builder, y: number, z: number, r: number): void {
  if (!marked) return;
  for (const side of [1, -1]) paint(s, sideFrame(side, y, z), starPatches(r), FRONT);
}

/** (airnavy) And one under the belly, painted from a plane at height y (over the belly's lowest line, under its widest). */
function bellyStar(s: Builder, z: number, y: number, r: number): void {
  if (marked) paint(s, bellyFrame(z, y), starPatches(r), FRONT);
}

/** (airnavy) And the machine's number in yellow. */
function sideNumbers(s: Builder, num: string, y: number, z: number, h: number): void {
  if (!marked) return;
  for (const side of [1, -1]) paint(s, sideFrame(side, y, z), numberPatches(num, h, YELLOW), FRONT);
}

/** The transport: an engine in the nose under a high cockpit, a deep cabin, a long boom, four wheels. */
function mi4(b: Builder, num: string): void {
  // The cabin: deeper than wide, its nose blunt (the engine's cowl), tapering aft into the boom.
  skin(b, (s) => {
    s.lathe([[-4.0, 0.0, -0.55], [-3.85, 0.55, -0.55], [-3.2, 0.92, -0.5], [-1.8, 1.0, -0.4], [2.4, 1.0, -0.4], [4.0, 0.85, -0.25], [5.4, 0.48, 0.2]], 12, GREEN, 1.22);
    bellyStar(s, 0.2, -0.4, 0.55);
    sideNumbers(s, num, -0.2, 2.0, 0.5);
  });
  // The cowl's cooling intake, and the exhaust low on the port side.
  b.lathe([[-4.02, 0.0, -0.55], [-4.01, 0.34, -0.55]], 10, DARK, 1.22);
  box(b, -1.1, -0.95, -1.05, -0.85, -2.9, -1.9, DARK);
  // The cockpit, high over the nose and hard against the gearbox: glazed all round.
  b.lathe([[-3.3, 0.0, 0.5], [-3.0, 0.55, 0.62], [-2.0, 0.74, 0.72], [-1.1, 0.66, 0.78], [-0.7, 0.0, 0.8]], 10, GLASS, 0.82);
  // The gearbox's hump under the rotor, and the mast.
  b.lathe([[-0.9, 0.0, 0.85], [-0.4, 0.52, 1.0], [1.2, 0.58, 1.02], [2.4, 0.3, 0.9], [3.0, 0.0, 0.75]], 10, GREEN_DARK, 0.85);
  post(b, 0, 0, 1.3, 2.3, 0.14, DARK);
  // The boom, rising a little to the tail; the fin that carries the tail rotor; the tailplane.
  skin(b, (s) => {
    s.lathe([[5.2, 0.5, 0.18], [8.5, 0.34, 0.45], [11.7, 0.2, 0.72], [12.2, 0.0, 0.75]], 10, GREEN);
    sideStars(s, 0.38, 7.6, 0.22);
  });
  b.fin([[0.55, 10.9], [2.35, 12.15], [2.35, 12.8], [0.6, 12.4]], 0, 0.16, GREEN);
  b.panel([[0.15, 10.3], [1.25, 10.5], [1.25, 11.0], [0.15, 11.1]], 0.68, 0.07, GREEN);
  // Round windows down the cabin, and the door's frame on the port side.
  for (const z of [-1.0, 0.1, 1.2]) port(b, 1.015, -0.25, z, 0.21);
  box(b, -1.03, -1.0, -1.25, 0.35, -1.65, -1.55, GREEN_DARK);
  // The undercarriage: two small nose wheels close together, two main wheels wide apart on braced legs.
  for (const side of [1, -1]) {
    wheel(b, side * 0.75, -1.78, -3.0, 0.22, 0.16);
    strut(b, V(side * 0.75, -1.78, -3.0), V(side * 0.7, -1.3, -3.0), 0.07, GREEN_DARK);
    wheel(b, side * 1.9, -1.64, 0.8, 0.36, 0.22);
    strut(b, V(side * 1.82, -1.6, 0.8), V(side * 0.95, -0.5, 0.6), 0.09, GREEN_DARK);
    strut(b, V(side * 1.82, -1.6, 0.8), V(side * 0.8, -1.4, 1.3), 0.07, GREEN_DARK);
  }
}

/** The heavy: a carriage of a cabin with a glazed nose, two turbines on its roof, wings, a boom and a tall fin. */
function mi6(b: Builder, num: string): void {
  // The body: the navigator's glazed nose, the long round cabin, tapering up into the boom.
  skin(b, (s) => {
    s.lathe([[-11.0, 0.0, -1.95], [-10.75, 0.75, -1.9], [-9.7, 1.38, -1.7], [-7.6, 1.6, -1.6], [3.0, 1.6, -1.6], [6.6, 1.3, -1.15], [10.2, 0.85, -0.35], [14.5, 0.6, 0.25], [20.0, 0.38, 0.85], [20.8, 0.0, 0.9]], 14, (z) => (z < -9.8 ? GLASS : GREEN), 1.06);
    sideStars(s, -0.17, 11.5, 0.42);
    bellyStar(s, 0.5, -1.6, 0.95);
    sideNumbers(s, num, -1.5, -6.7, 0.8);
  });
  // The flight deck's glazing over the nose.
  b.lathe([[-9.9, 0.0, -0.75], [-9.5, 0.85, -0.6], [-8.0, 1.15, -0.42], [-7.0, 0.9, -0.3], [-6.6, 0.0, -0.25]], 12, GLASS, 0.6);
  // The two turbines side by side on the roof, their intakes dark; the gearbox's fairing behind them; the mast.
  for (const side of [1, -1]) {
    latheAt(b, [[-5.3, 0.0], [-5.25, 0.42], [-4.6, 0.58], [-0.6, 0.6], [0.8, 0.5], [1.6, 0.0]], 10, GREEN_DARK, side * 0.72, 0.75);
    latheAt(b, [[-5.32, 0.0], [-5.31, 0.36]], 10, DARK, side * 0.72, 0.75);
  }
  b.lathe([[-1.4, 0.0, 1.0], [-0.6, 1.0, 1.25], [1.6, 1.1, 1.3], [3.4, 0.75, 0.85], [4.8, 0.0, 0.25]], 12, GREEN_DARK, 0.9);
  post(b, 0, 0, 2.1, 4.65, 0.26, DARK, 10);
  // The wings: shoulder-high, each seven and a half metres from the centreline to its tip.
  b.panel([[1.4, -1.0], [7.65, -0.2], [7.65, 1.2], [1.4, 1.6]], -0.2, 0.22, GREEN);
  // The fin that carries the tail rotor, and the tailplane on the boom.
  b.fin([[0.75, 18.4], [2.7, 21.0], [2.7, 22.2], [0.85, 21.0]], 0, 0.34, GREEN);
  b.panel([[0.3, 17.4], [2.5, 17.8], [2.5, 18.7], [0.3, 18.9]], 0.62, 0.12, GREEN);
  // Windows down the cabin.
  for (let i = 0; i < 7; i++) port(b, 1.615, -1.35, -5.0 + i * 1.3, 0.26);
  // The undercarriage: twin nose wheels, and big main wheels wide apart on braced legs.
  for (const side of [1, -1]) {
    wheel(b, side * 0.32, -4.04, -8.6, 0.36, 0.24);
    wheel(b, side * 3.75, -3.74, 1.6, 0.66, 0.42);
    strut(b, V(side * 3.6, -3.6, 1.6), V(side * 1.5, -1.3, 1.2), 0.2, GREEN_DARK);
    strut(b, V(side * 3.6, -3.6, 1.6), V(side * 1.35, -2.9, 2.6), 0.14, GREEN_DARK);
    strut(b, V(side * 3.6, -3.6, 1.6), V(side * 1.35, -2.9, 0.2), 0.14, GREEN_DARK);
  }
  strut(b, V(0, -4.04, -8.6), V(0, -3.2, -8.5), 0.16, GREEN_DARK);
}

/** The Navy's small one: a glazed cabin for two, the engine behind them, a short boom with twin fins, four wheels. */
function ka15(b: Builder, num: string): void {
  // The cabin, glazed forward; the engine's bay behind it; the short boom.
  skin(b, (s) => {
    s.lathe([[-2.2, 0.0, -0.42], [-2.05, 0.4, -0.42], [-1.4, 0.68, -0.4], [-0.55, 0.72, -0.38], [0.7, 0.68, -0.35], [1.5, 0.45, -0.2], [2.1, 0.2, 0.0], [3.75, 0.11, 0.14], [3.95, 0.0, 0.15]], 12, (z) => (z < -0.55 ? GLASS_DEEP : NAVY), 1.08);
    sideStars(s, -0.55, 0.0, 0.17);
    sideNumbers(s, num, 0.08, 2.9, 0.24);
  });
  // The cabin's frame: a roof and a keel through the glazing, and the doors' posts.
  box(b, -0.06, 0.06, 0.28, 0.4, -2.0, -0.5, NAVY);
  box(b, -0.74, 0.74, -1.18, -1.05, -1.9, -0.5, NAVY);
  for (const side of [1, -1]) box(b, side * 0.7 - 0.03, side * 0.7 + 0.03, -1.1, 0.3, -0.62, -0.5, NAVY);
  // The engine's cowl behind the cabin, its cooling slots dark; the mast, tall, for two rotors.
  port(b, 0.7, -0.3, 0.52, 0.2, NAVY_DARK);
  post(b, 0, -0.1, 0.3, 2.0, 0.09, DARK);
  post(b, 0, -0.1, 0.3, 0.62, 0.22, NAVY_DARK);
  // The tailplane across the boom's end with a fin at each tip.
  b.panel([[0.0, 3.35], [1.1, 3.4], [1.1, 3.9], [0.0, 3.95]], 0.2, 0.05, NAVY);
  for (const side of [1, -1]) b.fin([[-0.3, 3.3], [0.72, 3.55], [0.72, 4.05], [-0.3, 4.1]], side * 1.1, 0.05, NAVY);
  // Four wheels on short legs, and the skid under the boom.
  for (const side of [1, -1]) {
    wheel(b, side * 0.52, -1.32, -1.35, 0.18, 0.1);
    strut(b, V(side * 0.52, -1.32, -1.35), V(side * 0.42, -1.0, -1.3), 0.05, NAVY_DARK);
    wheel(b, side * 0.78, -1.3, 0.35, 0.2, 0.11);
    strut(b, V(side * 0.78, -1.3, 0.35), V(side * 0.55, -0.75, 0.3), 0.06, NAVY_DARK);
  }
  strut(b, V(0, -0.1, 3.0), V(0, -0.55, 3.5), 0.04, NAVY_DARK);
}

/** The machine of a type with its number, as one geometry with colours. */
export function heliGeometry(type: HeliTypeId, num: string): THREE.BufferGeometry {
  const b = new Builder();
  if (type === 'mi4') mi4(b, num);
  else if (type === 'mi6') mi6(b, num);
  else ka15(b, num);
  return b.geometry();
}

/** (airnavy) The same machine before a star or a number is painted on it: what the tests lay the markings against. */
export function heliSkin(type: HeliTypeId): THREE.BufferGeometry {
  marked = false;
  try {
    return heliGeometry(type, '');
  } finally {
    marked = true;
  }
}

/** Where a type's rotors turn (model frame), and how big: for the view, which turns them. */
export interface HeliParts {
  /** The main rotor's hubs: each its height on the mast and which way it turns (seen from above: 1 clockwise). */
  mains: readonly { y: number; z: number; turn: 1 | -1 }[];
  /** A blade's chord (m). */
  chord: number;
  /** The tail rotor, if it has one: its hub, its radius, its blades. It turns about the machine's width. */
  tail?: { x: number; y: number; z: number; r: number; blades: number; chord: number };
  /** The navigation lights: red to port, green to starboard, white at the tail. */
  lights: { red: THREE.Vector3; green: THREE.Vector3; white: THREE.Vector3 };
  /** Where a struck machine's smoke comes from (the engine). */
  smoke: THREE.Vector3;
}

export const HELI_PARTS: Readonly<Record<HeliTypeId, HeliParts>> = {
  mi4: {
    mains: [{ y: HELI_TYPES.mi4.rotorUp, z: 0, turn: 1 }],
    chord: 0.52,
    tail: { x: 0.24, y: 2.0, z: 12.5, r: 1.8, blades: 3, chord: 0.22 },
    lights: { red: V(-1.05, -0.4, -1.0), green: V(1.05, -0.4, -1.0), white: V(0, 2.3, 12.75) },
    smoke: V(-1.0, -0.9, -2.4),
  },
  mi6: {
    mains: [{ y: HELI_TYPES.mi6.rotorUp, z: 0, turn: 1 }],
    chord: 1.0,
    tail: { x: 0.44, y: 2.35, z: 21.2, r: 3.15, blades: 4, chord: 0.42 },
    lights: { red: V(-7.65, -0.2, 0.3), green: V(7.65, -0.2, 0.3), white: V(0, 2.7, 22.15) },
    smoke: V(0.72, 1.3, 1.4),
  },
  ka15: {
    // Two rotors on one mast, turning against each other, 0.8 m apart about the type's rotor plane.
    mains: [
      { y: HELI_TYPES.ka15.rotorUp - 0.4, z: -0.1, turn: 1 },
      { y: HELI_TYPES.ka15.rotorUp + 0.4, z: -0.1, turn: -1 },
    ],
    chord: 0.26,
    lights: { red: V(-0.74, -0.4, -0.6), green: V(0.74, -0.4, -0.6), white: V(0, 0.2, 3.95) },
    smoke: V(0, -0.2, 0.9),
  },
};

/** A main rotor about its hub: `blades` blades `r` long and `chord` wide, in the plane y = 0, with pale tips. */
export function rotorGeometry(r: number, blades: number, chord: number): THREE.BufferGeometry {
  const b = new Builder();
  post(b, 0, 0, -0.16, 0.16, Math.max(0.16, chord * 0.5), DARK, 8);
  for (let k = 0; k < blades; k++) {
    const a = (k / blades) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (along: number, across: number): [number, number] => [along * c - across * s, along * s + across * c];
    const blade = (r0: number, r1: number, y: number, t: number, rgb: RGB) => b.panel([at(r0, -chord / 2), at(r1, -chord / 2), at(r1, chord / 2), at(r0, chord / 2)], y, t, rgb, false);
    blade(chord * 0.6, r - 0.45, 0, 0.07, BLADE);
    blade(r - 0.45, r, 0, 0.07, TIP);
  }
  return b.geometry();
}

/** A tail rotor about its hub, turning about the machine's width (x): blades in the plane x = 0. */
export function tailRotorGeometry(r: number, blades: number, chord: number): THREE.BufferGeometry {
  const b = new Builder();
  for (let k = 0; k < blades; k++) {
    const a = (k / blades) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (along: number, across: number): [number, number] => [along * c - across * s, along * s + across * c];
    b.fin([at(0, -chord / 2), at(r, -chord / 2), at(r, chord / 2), at(0, chord / 2)], 0, 0.05, BLADE);
  }
  return b.geometry();
}
