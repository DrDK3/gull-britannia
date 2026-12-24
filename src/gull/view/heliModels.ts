/**
 * Round "helicopters", drawn again in round "airnavy" (the owner, 23 December 2026: "Please improve the fidelity of the
 * helicopter (note that the star beneath it appears to be floating)"): the Air Regiment's helicopters as themselves
 * (docs/1967/helicopters.md): each type's body lofted through its own sections, its glazing cut out of that skin with
 * the crew behind it, its doors and seams, engine and exhaust, rotor head, tail and undercarriage, at its own
 * dimensions (HELI_TYPES, src/gull/game/helicopters.ts), in the dark green the Soviet forces' helicopters wore (the
 * Navy's small one in grey), with red stars outlined in white on the sides and under the belly, and a two-digit number
 * in yellow on each side. No unit's badge, no slogan.
 *
 * Every marking, window and seam is paint on the skin (skin.ts): the body's own triangles, cut and coloured, so nothing
 * can float off it. One draw for the body, one for its glass (which one looks through), one for each rotor; beyond
 * HELI_FAR_M a plain machine in one draw. Model frame: metres, nose towards −z, right +x, up +y, the origin on the
 * rotor's axis at the middle of the body's height (the game's pose).
 */
import * as THREE from 'three';
import { HELI_TYPES, type HeliTypeId } from '../game/helicopters';
import { Airframe, type Station } from './heliKit';
import type { RGB } from './jetModels';
import { LAID, bellyFrame, numberPatches, paint, sideFrame, starPatches, type Frame, type Patch } from './skin';

/** Beyond this (m) a machine is drawn plain. */
export const HELI_FAR_M = 400;

// Colours are linear, as the jets' are: a dark olive green is about a twentieth of white, not a fifth (drawn at a
// fifth, the first machine was the green of a mint).
const GREEN: RGB = [0.06, 0.085, 0.04];
const GREEN_DARK: RGB = [0.038, 0.054, 0.027];
const GREEN_LINE: RGB = [0.022, 0.032, 0.016];
const NAVY: RGB = [0.19, 0.23, 0.26];
const NAVY_DARK: RGB = [0.105, 0.13, 0.15];
const NAVY_LINE: RGB = [0.075, 0.09, 0.105];
const PANE: RGB = [0.09, 0.13, 0.16];
const PORT: RGB = [0.02, 0.028, 0.034];
const DARK: RGB = [0.016, 0.016, 0.019];
const TYRE: RGB = [0.02, 0.02, 0.021];
const STEEL: RGB = [0.2, 0.21, 0.22];
const BURNT: RGB = [0.075, 0.055, 0.042];
const SOOT: RGB = [0.012, 0.011, 0.01];
const CREW: RGB = [0.022, 0.021, 0.018];
const CREW_FACE: RGB = [0.11, 0.075, 0.055];
const COCKPIT: RGB = [0.028, 0.034, 0.032];
const BLADE: RGB = [0.035, 0.037, 0.035];
const TIP: RGB = [0.7, 0.5, 0.08];
const YELLOW: RGB = [0.8, 0.55, 0.05];
const LAMP: RGB = [0.75, 0.75, 0.68];
const LAMP_RED: RGB = [0.55, 0.03, 0.02];
const LAMP_GREEN: RGB = [0.02, 0.35, 0.09];
/** The numbers' paint, for the tests. */
export const HELI_YELLOW = YELLOW;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** What one machine is made of as it is built: the body, the panes one sees through, and how its skins are painted. */
interface Build {
  body: Airframe;
  glass: Airframe;
  num: string;
  /** Whether stars and numbers are painted: off only for heliSkin. */
  marked: boolean;
}

/** The paint reaches only what stands this far out of the machine's middle (m): never its other side. */
const FRONT = -0.02;

/** A panel seen square on: a rectangle with its corners cut by `c` (m), so that a door or a pane is not a playing card. */
function rect(x0: number, x1: number, y0: number, y1: number, c = 0): [number, number][] {
  if (c <= 0) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
}
const oval = (x: number, y: number, rx: number, ry = rx, n = 12): [number, number][] => Array.from({ length: n }, (_, k) => [x + Math.cos((k / n) * Math.PI * 2) * rx, y + Math.sin((k / n) * Math.PI * 2) * ry]);
/** A line `w` wide from one point to the next: a seam, a hinge, a rail. */
function seam(pts: readonly (readonly [number, number])[], w: number, rgb: RGB): Patch[] {
  const out: Patch[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[x0, y0], [x1, y1]] = [pts[i]!, pts[i + 1]!];
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [px, py] = [(-(y1 - y0) / l) * (w / 2), ((x1 - x0) / l) * (w / 2)];
    out.push({ pts: [[x0 + px, y0 + py], [x1 + px, y1 + py], [x1 - px, y1 - py], [x0 - px, y0 - py]], rgb, over: LAID });
  }
  return out;
}
const outline = (r: readonly (readonly [number, number])[], w: number, rgb: RGB) => seam([...r, r[0]!], w, rgb);

/** A frame looked at from ahead of station z (what is behind it is left alone): u to the reader's right (−x). */
const noseFrame = (z: number, y = 0): Frame => ({ at: V(0, y, z), u: V(-1, 0, 0), v: V(0, 1, 0) });
/** A frame looked down on from over height y: u to starboard, v ahead. */
const topFrame = (y: number, z = 0): Frame => ({ at: V(0, y, z), u: V(1, 0, 0), v: V(0, 0, -1) });

/** Both sides' paint, drawn as the port side shows it: `z` along the machine (aft is the reader's right), y up. */
function sides(s: Airframe, patches: (at: (z: number) => number) => Patch[], into?: Airframe, only?: 1 | -1): void {
  for (const side of only ? [only] : ([1, -1] as const)) paint(s, sideFrame(side, 0, 0), patches((z) => -side * z), FRONT, into);
}

/** A star each side at (y, z), `r` m to a point. */
function sideStars(b: Build, s: Airframe, y: number, z: number, r: number): void {
  if (b.marked) for (const side of [1, -1]) paint(s, sideFrame(side, y, z), starPatches(r), FRONT);
}

/** A star under the belly at z, painted up from a plane at height y (over its lowest line, under its widest). */
function bellyStar(b: Build, s: Airframe, z: number, y: number, r: number): void {
  if (b.marked) paint(s, bellyFrame(z, y), starPatches(r), FRONT);
}

/** The machine's number each side at (y, z), `h` m high. */
function sideNumbers(b: Build, s: Airframe, y: number, z: number, h: number): void {
  if (b.marked) for (const side of [1, -1]) paint(s, sideFrame(side, y, z), numberPatches(b.num, h, YELLOW), FRONT);
}

/** Soot laid on aft from (z, y) over `l` m on one side, sagging by `drop`: thickest at the pipe and along its middle. */
function streak(s: Airframe, side: 1 | -1, z: number, y: number, l: number, h: number, drop: number, strong = 0.5): void {
  const mid = (q: number) => y - drop * q * q;
  const wide = (q: number) => h * (0.5 + 0.9 * Math.min(1, q * 2.5)) * (1 - 0.45 * q);
  const mix = (u: number, v: number) => {
    const q = Math.max(0, Math.min(1, (-side * u - z) / l));
    return strong * (1 - q) * Math.max(0, 1 - Math.abs(v - mid(q)) / wide(q));
  };
  const at = (q: number, k: number): [number, number] => [-side * (z + l * q), mid(q) + k * wide(q)];
  const stops = [0, 0.4, 1];
  paint(s, sideFrame(side, 0, 0), stops.slice(1).flatMap((q, i) => [1, -1].map((k): Patch => ({ pts: [at(stops[i]!, 0), at(q, 0), at(q, k), at(stops[i]!, k)], rgb: SOOT, mix, over: LAID * 0.5 }))), FRONT);
}

// ------------------------------------------------------------------ the parts they share

/** A wheel on an axle across the machine: a round tyre, a hub with its flange on both faces. */
function wheel(b: Airframe, x: number, y: number, z: number, r: number, w: number, hub: RGB): void {
  const h = w / 2;
  b.turn(V(x, y, z), V(1, 0, 0), [[-h, r * 0.6], [-h, r * 0.84], [-h * 0.5, r], [h * 0.5, r], [h, r * 0.84], [h, r * 0.6]], 16, TYRE);
  b.turn(V(x, y, z), V(1, 0, 0), [[-h * 0.75, 0], [-h * 0.9, r * 0.22], [-h * 0.55, r * 0.5], [-h, r * 0.62]], 10, hub);
  b.turn(V(x, y, z), V(1, 0, 0), [[h, r * 0.62], [h * 0.55, r * 0.5], [h * 0.9, r * 0.22], [h * 0.75, 0]], 10, hub);
}

/** An oleo leg: a painted cylinder down to a bright ram, and its torque link. */
function oleo(b: Airframe, top: THREE.Vector3, foot: THREE.Vector3, r: number, rgb: RGB): void {
  const mid = top.clone().lerp(foot, 0.6);
  b.tube([top, mid], r, 10, rgb);
  b.tube([top.clone().lerp(foot, 0.57), top.clone().lerp(foot, 0.62)], r * 1.25, 10, rgb);
  b.shine = 0.7;
  b.tube([mid, foot], r * 0.62, 8, STEEL);
  b.shine = 0;
}

/** One of the crew from the waist up, a plain dark figure: `y` the seat. He looks ahead. */
function crewman(b: Airframe, x: number, y: number, z: number, k = 1): void {
  const st = (dy: number, w: number, d: number): [number, number, number] => [y + dy * k, w * k, d * k];
  const rows = [st(0, 0.17, 0.13), st(0.2, 0.18, 0.13), st(0.42, 0.21, 0.13), st(0.52, 0.2, 0.11), st(0.58, 0.09, 0.08), st(0.63, 0.06, 0.07)].map(([yy, w, d]) => Array.from({ length: 8 }, (_, i) => V(x + Math.cos((i / 8) * Math.PI * 2) * w, yy, z + Math.sin((i / 8) * Math.PI * 2) * d)));
  b.sheet(rows, true, CREW, (i) => V(x, rows[i]![0]!.y - 0.02, z));
  // The head in its leather helmet, a pale face ahead; the arms down to the stick.
  const hy = y + 0.75 * k;
  const head = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 4) * Math.PI;
    return Array.from({ length: 8 }, (_, j) => V(x + Math.sin(a) * Math.cos((j / 8) * Math.PI * 2) * 0.1 * k, hy + Math.cos(a) * 0.135 * k, z + Math.sin(a) * Math.sin((j / 8) * Math.PI * 2) * 0.12 * k));
  });
  b.sheet(head, true, (p) => (p.z < z - 0.045 * k && p.y < hy + 0.05 * k ? CREW_FACE : CREW), () => V(x, hy, z));
  for (const s of [1, -1]) b.tube([V(x + s * 0.2 * k, y + 0.48 * k, z), V(x + s * 0.25 * k, y + 0.22 * k, z - 0.12 * k), V(x + s * 0.09 * k, y + 0.16 * k, z - 0.38 * k)], 0.045 * k, 6, CREW);
}

/** A seat with its back. */
function seat(b: Airframe, x: number, y: number, z: number): void {
  b.box(x - 0.22, x + 0.22, y - 0.08, y, z - 0.24, z + 0.2, DARK);
  b.box(x - 0.2, x + 0.2, y, y + 0.62, z + 0.16, z + 0.22, DARK);
}

/** A wall across the inside of a skin, to the skin's own section a little drawn in. */
function bulkhead(b: Airframe, s: Station): void {
  b.loft([s, { ...s, z: s.z + 0.03 }], 20, 1, COCKPIT);
}

/** A lamp in its glass: a small dome facing `dir`. */
function lamp(b: Airframe, at: THREE.Vector3, dir: THREE.Vector3, r: number, rgb: RGB): void {
  b.shine = 1;
  b.turn(at, dir, [[0, r], [r * 0.7, r * 0.7], [r, 0]], 8, rgb);
  b.shine = 0;
}

/** Bulged round windows down each side: a flat frame let into the skin, a pane that domes a little proud of it. */
function portholes(b: Airframe, xAt: number, y: number, zs: readonly number[], r: number, line: RGB): void {
  for (const z of zs) for (const side of [1, -1]) b.turn(V(side * xAt, y, z), V(side, 0, 0), [[-0.05, r * 1.3], [0.008, r * 1.24], [0.01, r]], 8, line);
  b.shine = 1;
  for (const z of zs) for (const side of [1, -1]) b.turn(V(side * xAt, y, z), V(side, 0, 0), [[0.008, r], [0.035, r * 0.68], [0.045, 0]], 8, PORT);
  b.shine = 0;
}

/** The swash plate about the mast under a head, its struts down to the gearbox. */
function swash(b: Airframe, z: number, y: number, r: number, down: number, mast: number, top: number): void {
  b.turn(V(0, 0, z), V(0, 1, 0), [[y - down, mast * 1.7], [y - down * 0.6, mast * 1.25], [y - 0.05, mast * 1.1], [top, mast]], 14, STEEL);
  b.turn(V(0, y, z), V(0, 1, 0), [[-0.05, mast], [-0.05, r], [0.05, r], [0.05, mast]], 12, DARK, true);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.5;
    b.tube([V(Math.cos(a) * r * 0.9, y - 0.04, z + Math.sin(a) * r * 0.9), V(Math.cos(a) * r * 1.05, y - down, z + Math.sin(a) * r * 1.05)], mast * 0.16, 6, STEEL);
  }
}

// ------------------------------------------------------------------ the transport

const MI4_HULL: readonly Station[] = [
  { z: -4.0, w: 0.3, y0: -1.02, y1: -0.36, n: 2 },
  { z: -3.93, w: 0.56, y0: -1.2, y1: -0.12, n: 2.1 },
  { z: -3.7, w: 0.79, y0: -1.38, y1: 0.12, n: 2.3 },
  { z: -3.3, w: 0.93, y0: -1.48, y1: 0.33, n: 2.7 },
  { z: -2.6, w: 1.0, y0: -1.52, y1: 0.55, n: 3.4 },
  { z: -1.4, w: 1.0, y0: -1.52, y1: 0.72, n: 3.8 },
  { z: 2.0, w: 1.0, y0: -1.52, y1: 0.78, n: 3.8 },
  { z: 3.0, w: 0.95, y0: -1.36, y1: 0.82, n: 3.3 },
  { z: 4.0, w: 0.8, y0: -0.88, y1: 0.85, n: 2.8 },
  { z: 5.0, w: 0.57, y0: -0.3, y1: 0.87, n: 2.3 },
  { z: 6.0, w: 0.45, y0: 0.0, y1: 0.87, n: 2 },
  { z: 8.6, w: 0.32, y0: 0.2, y1: 0.85, n: 2 },
  { z: 11.2, w: 0.2, y0: 0.44, y1: 0.85, n: 2 },
  { z: 12.2, w: 0.12, y0: 0.56, y1: 0.82, n: 2 },
];

/** The transport: an engine in the nose under a high cockpit, a deep slab-sided cabin, a long boom, four wheels. */
function mi4(b: Build): void {
  const s = new Airframe();
  s.loft(MI4_HULL, 32, (i) => (i === 5 || i > 9 ? 1 : 2), GREEN);
  // Oil and dirt under the engine, before the lines go on.
  paint(s, bellyFrame(-2.2, -1.2), [1, -1].map((k) => ({ pts: [[0, 1.6], [0, -1.8], [k * 0.45, -0.6], [k * 0.5, 0.9]], rgb: SOOT, mix: (u, v) => 0.6 * Math.max(0, 1 - Math.abs(u) / 0.45) * Math.max(0, 1 - Math.abs(v + 0.1) / 1.7), over: LAID * 0.5 })), FRONT);
  // The engine's doors: two shells hinged at the sides and meeting on the nose's middle line, their hinges and latches.
  paint(s, noseFrame(-3.0), [
    ...seam([[0, -1.5], [0, 0.4]], 0.022, GREEN_LINE),
    { pts: oval(0, -0.7, 0.2, 0.2, 14), rgb: GREEN_LINE },
    { pts: oval(0, -0.7, 0.165, 0.165, 14), rgb: DARK },
    ...[-0.32, 0.32].flatMap((x) => [-1.05, -0.3].map((y) => ({ pts: rect(x - 0.05, x + 0.05, y - 0.018, y + 0.018), rgb: GREEN_LINE, over: LAID }))),
  ], FRONT);
  // The cooling air goes in through a grille over the nose, before the windscreen.
  paint(s, topFrame(-0.1), Array.from({ length: 7 }, (_, i) => ({ pts: rect(-0.52 + Math.abs(i - 3) * 0.03, 0.52 - Math.abs(i - 3) * 0.03, 3.28 + i * 0.075, 3.32 + i * 0.075), rgb: DARK, over: LAID })), FRONT);
  sides(s, (at) => [
    // The engine bay's bulkhead, the floor's line, the cabin's frames, the tail's joints.
    ...seam([[at(-2.55), -1.5], [at(-2.55), 0.6]], 0.02, GREEN_LINE),
    ...seam([[at(-2.55), -1.12], [at(2.3), -1.12]], 0.014, GREEN_LINE),
    ...seam([[at(5.6), -0.1], [at(5.6), 0.9]], 0.018, GREEN_LINE),
    ...seam([[at(8.4), 0.1], [at(8.4), 0.9]], 0.014, GREEN_LINE),
    ...seam([[at(11.1), 0.3], [at(11.1), 0.9]], 0.014, GREEN_LINE),
    ...seam([[at(2.35), 0.42], [at(5.6), 0.42]], 0.012, GREEN_LINE),
    // The clamshell doors at the cabin's end: hinged up the sides, sweeping up under the boom.
    ...seam([[at(2.3), -1.5], [at(2.3), 0.3], [at(3.6), 0.34], [at(4.9), 0.02]], 0.022, GREEN_LINE),
    ...[-0.95, -0.25].map((y) => ({ pts: rect(Math.min(at(2.22), at(2.38)), Math.max(at(2.22), at(2.38)), y - 0.035, y + 0.035), rgb: GREEN_DARK, over: LAID })),
    // Louvres behind the engine.
    ...Array.from({ length: 5 }, (_, i) => ({ pts: rect(Math.min(at(-2.98), at(-2.68)), Math.max(at(-2.98), at(-2.68)), -0.32 + i * 0.07, -0.29 + i * 0.07), rgb: DARK, over: LAID })),
  ]);
  // The clamshells meet on the middle line underneath.
  paint(s, bellyFrame(0, -0.3), seam([[0, -2.3], [0, -5.2]], 0.022, GREEN_LINE), FRONT);
  // The sliding door on the port side, its rail and handle; a small emergency panel to starboard.
  sides(s, (at) => [...outline(rect(Math.min(at(0.2), at(1.42)), Math.max(at(0.2), at(1.42)), -1.12, 0.42, 0.08), 0.026, GREEN_LINE), ...seam([[at(0.1), 0.5], [at(2.2), 0.5]], 0.03, GREEN_DARK), { pts: rect(Math.min(at(0.3), at(0.36)), Math.max(at(0.3), at(0.36)), -0.5, -0.32), rgb: STEEL, over: LAID }], undefined, -1);
  sides(s, (at) => outline(rect(Math.min(at(0.35), at(1.25)), Math.max(at(0.35), at(1.25)), -0.75, 0.3, 0.06), 0.02, GREEN_LINE), undefined, 1);
  // The exhaust's soot, back along the port side from the pipe.
  streak(s, -1, -2.35, -0.98, 3.4, 0.2, 0.25, 0.75);
  portholes(b.body, 0.985, -0.16, [-1.75, -0.65, 0.8, 1.85], 0.19, GREEN_DARK);
  bellyStar(b, s, 0.35, -0.9, 0.55);
  sideStars(b, s, 0.5, 7.2, 0.24);
  sideNumbers(b, s, -0.55, 2.95 - 0.35, 0.5);
  b.body.add(s);

  // The cockpit, high over the nose and hard against the gearbox's fairing, one skin from windscreen to boom.
  const c = new Airframe();
  c.loft([
    { z: -3.2, w: 0.42, y0: 0.0, y1: 0.3, yc: 0.15, n: 2.2 },
    { z: -3.1, w: 0.62, y0: 0.0, y1: 0.46, yc: 0.2, n: 2.4 },
    { z: -2.75, w: 0.83, y0: 0.0, y1: 0.92, yc: 0.35, n: 2.6 },
    { z: -2.35, w: 0.91, y0: 0.0, y1: 1.24, yc: 0.45, n: 2.8 },
    { z: -1.8, w: 0.93, y0: 0.0, y1: 1.38, yc: 0.5, n: 2.9 },
    { z: -0.95, w: 0.9, y0: 0.0, y1: 1.43, yc: 0.5, n: 2.8 },
    { z: -0.35, w: 0.8, y0: 0.0, y1: 1.6, yc: 0.5, n: 2.5 },
    { z: 0.4, w: 0.7, y0: 0.0, y1: 1.72, yc: 0.5, n: 2.3 },
    { z: 1.2, w: 0.6, y0: 0.0, y1: 1.55, yc: 0.5, n: 2.2 },
    { z: 2.4, w: 0.42, y0: 0.0, y1: 1.2, yc: 0.5, n: 2 },
    { z: 3.8, w: 0.14, y0: 0.3, y1: 0.88, yc: 0.6, n: 2 },
  ], 28, 2, GREEN);
  // The glass: two windscreens with a post between, a quarter light each side, three side panes and one in the roof.
  const g = b.glass;
  g.shine = 1;
  paint(c, noseFrame(-2.42), [
    { pts: [[-0.035, 0.38], [-0.4, 0.38], [-0.4, 1.12], [-0.035, 1.17]], rgb: PANE, gloss: 1 },
    { pts: [[0.035, 0.38], [0.4, 0.38], [0.4, 1.12], [0.035, 1.17]], rgb: PANE, gloss: 1 },
    { pts: [[-0.46, 0.38], [-0.71, 0.38], [-0.71, 0.92], [-0.46, 1.08]], rgb: PANE, gloss: 1 },
    { pts: [[0.46, 0.38], [0.71, 0.38], [0.71, 0.92], [0.46, 1.08]], rgb: PANE, gloss: 1 },
  ], 0, g);
  sides(c, (at) => [
    { pts: [[at(-2.62), 0.38], [at(-2.1), 0.36], [at(-2.1), 1.12], [at(-2.36), 1.02]], rgb: PANE, gloss: 1 },
    { pts: rect(Math.min(at(-2.03), at(-1.5)), Math.max(at(-2.03), at(-1.5)), 0.36, 1.16, 0.04), rgb: PANE, gloss: 1 },
    { pts: rect(Math.min(at(-1.42), at(-1.02)), Math.max(at(-1.42), at(-1.02)), 0.42, 1.1, 0.06), rgb: PANE, gloss: 1 },
  ], g);
  paint(c, topFrame(1.15), [{ pts: rect(-0.42, -0.08, 1.5, 2.0, 0.04), rgb: PANE, gloss: 1 }, { pts: rect(0.08, 0.42, 1.5, 2.0, 0.04), rgb: PANE, gloss: 1 }], FRONT, g);
  sides(c, (at) => [
    ...seam([[at(-0.88), 0.4], [at(-0.88), 1.5]], 0.018, GREEN_LINE),
    // The gearbox's doors and the cooler's grille.
    ...outline(rect(Math.min(at(-0.55), at(0.75)), Math.max(at(-0.55), at(0.75)), 0.86, 1.42, 0.05), 0.018, GREEN_LINE),
    ...Array.from({ length: 6 }, (_, i) => ({ pts: rect(Math.min(at(1.05 + i * 0.1), at(1.1 + i * 0.1)), Math.max(at(1.05 + i * 0.1), at(1.1 + i * 0.1)), 0.9, 1.2), rgb: DARK, over: LAID })),
  ]);
  b.body.add(c);

  const k = b.body;
  // Inside: a floor, a bulkhead behind the seats, the panel under its coaming, two at the controls.
  k.box(-0.76, 0.76, 0.24, 0.28, -2.7, -0.98, COCKPIT);
  bulkhead(k, { z: -0.96, w: 0.86, y0: 0.05, y1: 1.38, yc: 0.5, n: 2.8 });
  k.box(-0.6, 0.6, 0.28, 0.52, -2.82, -2.6, COCKPIT);
  for (const x of [-0.42, 0.42]) {
    seat(k, x, 0.36, -1.62);
    crewman(k, x, 0.36, -1.7, 0.92);
  }
  // The windscreen's wipers.
  for (const x of [-0.2, 0.2]) k.tube([V(x, 0.36, -3.02), V(x + 0.1, 0.72, -2.93)], 0.01, 4, DARK);

  // The mast and the plate that tilts the blades.
  swash(k, 0, 1.92, 0.24, 0.3, 0.11, 2.2);

  // The exhaust: one fat pipe out of the port side under the cockpit, turned aft.
  k.tube([V(-0.78, -0.86, -2.8), V(-0.94, -0.92, -2.65), V(-0.99, -0.96, -2.3)], [0.115, 0.12, 0.115], 12, BURNT);
  k.turn(V(-0.99, -0.96, -2.31), V(-0.12, -0.1, 1), [[0, 0.1], [0.02, 0]], 12, SOOT, true);

  // The gondola under the forward cabin, where the military machine's navigator lay: its panes and its gun's port.
  const go = new Airframe();
  go.loft([
    { z: -1.75, w: 0.1, y0: -1.62, y1: -1.45, n: 2 },
    { z: -1.6, w: 0.24, y0: -1.74, y1: -1.4, n: 2.3 },
    { z: -1.2, w: 0.3, y0: -1.82, y1: -1.4, n: 2.6 },
    { z: -0.55, w: 0.29, y0: -1.8, y1: -1.4, n: 2.6 },
    { z: -0.2, w: 0.12, y0: -1.6, y1: -1.45, n: 2 },
  ], 16, 2, GREEN_DARK);
  paint(go, noseFrame(-1.35, -1.6), [{ pts: rect(-0.2, -0.02, -0.12, 0.08), rgb: PORT, gloss: 1 }, { pts: rect(0.02, 0.2, -0.12, 0.08), rgb: PORT, gloss: 1 }], 0);
  sides(go, (at) => [{ pts: rect(Math.min(at(-1.32), at(-0.95)), Math.max(at(-1.32), at(-0.95)), -1.74, -1.57), rgb: PORT, gloss: 1 }]);
  k.add(go);

  // The fin sweeps up from the boom's end to the tail rotor's gearbox; the tailplane, the skid, the drive's hump.
  k.foil([
    { le: V(0, 0.6, 10.9), te: V(0, 0.5, 12.35), t: 0.26 },
    { le: V(0, 1.2, 11.5), te: V(0, 1.15, 12.62), t: 0.22 },
    { le: V(0, 1.95, 12.13), te: V(0, 1.95, 12.8), t: 0.17 },
    { le: V(0, 2.22, 12.3), te: V(0, 2.22, 12.72), t: 0.1 },
  ], V(1, 0, 0), GREEN);
  k.turn(V(-0.12, 2.0, 12.5), V(1, 0, 0), [[0, 0], [0.02, 0.1], [0.1, 0.13], [0.26, 0.11], [0.3, 0.05]], 12, GREEN_DARK);
  for (const side of [1, -1]) {
    k.foil([{ le: V(side * 0.12, 0.68, 10.3), te: V(side * 0.12, 0.68, 11.05), t: 0.1 }, { le: V(side * 1.28, 0.7, 10.48), te: V(side * 1.28, 0.7, 10.98), t: 0.05 }], V(0, 1, 0), GREEN);
  }
  k.tube([V(0, 0.55, 11.4), V(0, 0.1, 12.15), V(0, 0.06, 12.4)], 0.028, 6, GREEN_DARK);
  k.tube([V(0, 0.76, 3.2), V(0, 0.88, 5.2), V(0, 0.88, 8), V(0, 0.86, 11.6)], [0.07, 0.07, 0.06, 0.04], 8, GREEN_DARK);

  // The undercarriage: two small nose wheels that castor, two main wheels wide apart on oleo legs with V struts.
  for (const side of [1, -1]) {
    wheel(k, side * 0.76, -1.77, -2.92, 0.23, 0.14, GREEN_DARK);
    oleo(k, V(side * 0.76, -1.05, -3.05), V(side * 0.76, -1.6, -3.02), 0.05, GREEN_DARK);
    for (const w of [-0.095, 0.095]) k.tube([V(side * 0.76 + w, -1.55, -3.02), V(side * 0.76 + w, -1.77, -2.92)], 0.018, 6, GREEN_DARK);
    k.tube([V(side * 0.76 - 0.1, -1.56, -3.02), V(side * 0.76 + 0.1, -1.56, -3.02)], 0.025, 6, GREEN_DARK);
    k.tube([V(side * 0.76, -1.5, -3.02), V(side * 0.72, -1.36, -2.3)], 0.025, 6, GREEN_DARK);
    wheel(k, side * 1.9, -1.63, 0.8, 0.37, 0.2, GREEN_DARK);
    oleo(k, V(side * 0.98, 0.28, 0.8), V(side * 1.76, -1.55, 0.8), 0.06, GREEN_DARK);
    k.tube([V(side * 1.74, -1.62, 0.8), V(side * 1.92, -1.63, 0.8)], 0.05, 8, STEEL);
    k.tube([V(side * 1.76, -1.6, 0.8), V(side * 0.94, -1.38, 0.1)], 0.036, 7, GREEN_DARK);
    k.tube([V(side * 1.76, -1.6, 0.8), V(side * 0.94, -1.38, 1.65)], 0.036, 7, GREEN_DARK);
  }

  // Aerials: the wire from the fairing to the fin, a whip, the pitot; the landing lamp under the nose; the step.
  k.tube([V(0.34, 1.3, 1.6), V(0.34, 1.62, 1.6)], 0.014, 5, STEEL);
  k.tube([V(0.34, 1.6, 1.6), V(0.18, 1.5, 6.5), V(0.02, 1.62, 11.95)], 0.006, 3, DARK);
  k.tube([V(-0.3, 0.8, 4.2), V(-0.34, 1.5, 4.5)], 0.01, 4, DARK);
  k.tube([V(0.6, 0.28, -3.1), V(0.66, 0.34, -3.42), V(0.66, 0.34, -3.85)], 0.014, 5, STEEL);
  lamp(k, V(0.42, -1.4, -3.15), V(0.05, -0.75, -0.65), 0.11, LAMP);
  // (craft3) Its hangers go up into the belly: they stopped short of it, and the step hung by itself.
  k.tube([V(-0.74, -1.2, 0.45), V(-1.12, -1.7, 0.45), V(-1.12, -1.7, 1.15), V(-0.74, -1.2, 1.15)], 0.014, 5, STEEL);
  lamps(k, 'mi4');
}

/** The navigation lights' glasses, where the view lights them. */
function lamps(k: Airframe, id: HeliTypeId): void {
  const l = HELI_PARTS[id].lights;
  lamp(k, l.red, V(-1, 0, 0), 0.045, LAMP_RED);
  lamp(k, l.green, V(1, 0, 0), 0.045, LAMP_GREEN);
  lamp(k, l.white, V(0, 0.2, 1), 0.04, LAMP);
  lamp(k, l.beacon, V(0, 1, 0), 0.07, LAMP_RED);
}

// ------------------------------------------------------------------ the heavy

/** The heavy: a carriage of a cabin with a glazed nose, two turbines on its roof, wings, a long boom and a tall fin. */
function mi6(b: Build): void {
  const s = new Airframe();
  s.loft([
    { z: -11.0, w: 0.22, y0: -2.14, y1: -1.74 },
    { z: -10.92, w: 0.5, y0: -2.42, y1: -1.46 },
    { z: -10.65, w: 0.86, y0: -2.78, y1: -1.14 },
    { z: -10.1, w: 1.2, y0: -3.08, y1: -0.82 },
    { z: -9.3, w: 1.44, y0: -3.26, y1: -0.5, n: 2.1 },
    { z: -8.3, w: 1.56, y0: -3.33, y1: -0.12, n: 2.2 },
    { z: -7.2, w: 1.6, y0: -3.35, y1: 0.1, n: 2.3 },
    { z: 3.2, w: 1.6, y0: -3.35, y1: 0.12, n: 2.3 },
    { z: 5.0, w: 1.5, y0: -3.05, y1: 0.16, n: 2.2 },
    { z: 7.0, w: 1.24, y0: -2.2, y1: 0.3, n: 2.1 },
    { z: 9.2, w: 0.92, y0: -1.12, y1: 0.55 },
    { z: 11.5, w: 0.76, y0: -0.7, y1: 0.78 },
    { z: 15.0, w: 0.58, y0: -0.26, y1: 0.95 },
    { z: 19.0, w: 0.4, y0: 0.3, y1: 1.12 },
    { z: 20.9, w: 0.2, y0: 0.62, y1: 1.05 },
  ], 28, 1, GREEN);
  // The navigator's nose: a round pane ahead, a ring of eight about it, a band of three each side and two below.
  const g = b.glass;
  g.shine = 1;
  const ring: Patch[] = [];
  for (let i = 0; i < 8; i++) {
    const [a0, a1] = [((i + 0.06) / 8) * Math.PI * 2, ((i + 0.94) / 8) * Math.PI * 2];
    const at = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
    ring.push({ pts: [at(a0, 0.43), at(a1, 0.43), at(a1, 0.82), at(a0, 0.82)], rgb: PANE, gloss: 1 });
  }
  paint(s, noseFrame(-10.5, -1.95), [{ pts: oval(0, 0, 0.36, 0.36, 10), rgb: PANE, gloss: 1 }, ...ring], 0, g);
  sides(s, (at) => [[-2.62, -2.24], [-2.18, -1.78], [-1.72, -1.32]].flatMap(([y0, y1]) => [
    { pts: rect(Math.min(at(-10.42), at(-10.0)), Math.max(at(-10.42), at(-10.0)), y0!, y1!, 0.03), rgb: PANE, gloss: 1 },
    { pts: rect(Math.min(at(-9.93), at(-9.4)), Math.max(at(-9.93), at(-9.4)), y0!, y1!, 0.03), rgb: PANE, gloss: 1 },
  ]), g);
  paint(s, bellyFrame(0, -2.4), [{ pts: rect(-0.5, -0.04, 9.6, 10.2, 0.05), rgb: PANE, gloss: 1 }, { pts: rect(0.04, 0.5, 9.6, 10.2, 0.05), rgb: PANE, gloss: 1 }], FRONT, g);
  sides(s, (at) => [
    ...[-9.2, -5.2, 0].flatMap((z) => seam([[at(z), -3.3], [at(z), -0.1]], 0.022, GREEN_LINE)),
    ...[9.4, 14.0].flatMap((z) => seam([[at(z), -1.2], [at(z), 1.1]], 0.022, GREEN_LINE)),
    ...seam([[at(-9.2), -2.42], [at(4.4), -2.42]], 0.018, GREEN_LINE),
    // The crew's door forward, with its window; the clamshells and the ramp at the cabin's end.
    ...outline(rect(Math.min(at(-8.75), at(-7.95)), Math.max(at(-8.75), at(-7.95)), -2.42, -0.75), 0.03, GREEN_LINE),
    { pts: oval(at(-8.35), -1.25, 0.18, 0.2), rgb: PORT, gloss: 1 },
    { pts: rect(Math.min(at(-8.05), at(-8.0)), Math.max(at(-8.05), at(-8.0)), -1.8, -1.6), rgb: STEEL, over: LAID },
    ...seam([[at(4.4), -3.2], [at(4.4), -1.1], [at(6.2), -0.75], [at(8.9), -0.6]], 0.03, GREEN_LINE),
    ...[-2.6, -1.6].map((y) => ({ pts: rect(Math.min(at(4.28), at(4.52)), Math.max(at(4.28), at(4.52)), y - 0.05, y + 0.05), rgb: GREEN_DARK, over: LAID })),
    // The cabin's side door, aft.
    ...outline(rect(Math.min(at(2.05), at(3.05)), Math.max(at(2.05), at(3.05)), -2.42, -0.72), 0.03, GREEN_LINE),
  ]);
  paint(s, bellyFrame(0, -0.8), [...seam([[0, -5.4], [0, -9.0]], 0.03, GREEN_LINE), ...seam([[-1.4, -5.4], [1.4, -5.4]], 0.03, GREEN_LINE), ...outline(rect(-0.62, 0.62, -2.9, -1.6, 0.05), 0.025, GREEN_LINE)], FRONT);
  portholes(b.body, 1.575, -1.3, [-4.6, -3.1, -1.6, -0.1, 1.4, 3.75], 0.24, GREEN_DARK);
  bellyStar(b, s, 0.6, -2.4, 0.95);
  sideStars(b, s, 0.1, 11.0, 0.46);
  sideNumbers(b, s, -1.35, -6.5, 0.85);
  b.body.add(s);

  const k = b.body;
  // The flight deck's hump over the nose, one skin back to the turbines.
  const c = new Airframe();
  c.loft([
    { z: -9.75, w: 0.5, y0: -1.3, y1: -0.6, yc: -0.9, n: 2.2 },
    { z: -9.55, w: 0.86, y0: -1.3, y1: -0.36, yc: -0.8, n: 2.4 },
    { z: -9.1, w: 1.16, y0: -1.3, y1: 0.12, yc: -0.7, n: 2.6 },
    { z: -8.6, w: 1.3, y0: -1.3, y1: 0.48, yc: -0.6, n: 2.7 },
    { z: -7.8, w: 1.36, y0: -1.3, y1: 0.64, yc: -0.6, n: 2.7 },
    { z: -6.4, w: 1.34, y0: -1.3, y1: 0.66, yc: -0.6, n: 2.6 },
    { z: -5.6, w: 1.26, y0: -1.3, y1: 0.55, yc: -0.6, n: 2.4 },
    { z: -4.6, w: 1.0, y0: -1.3, y1: 0.2, yc: -0.6, n: 2.2 },
  ], 24, 2, GREEN);
  const pair = (p: readonly (readonly [number, number])[]): Patch[] => [1, -1].map((m) => ({ pts: p.map(([x, y]) => [x * m, y] as const), rgb: PANE, gloss: 1 }));
  paint(c, noseFrame(-8.72), [...pair([[0.04, -0.34], [0.5, -0.36], [0.5, 0.3], [0.04, 0.36]]), ...pair([[0.57, -0.36], [0.95, -0.4], [0.95, 0.12], [0.57, 0.28]])], 0, g);
  sides(c, (at) => [
    { pts: [[at(-9.0), -0.42], [at(-8.35), -0.42], [at(-8.35), 0.3], [at(-8.72), 0.18]], rgb: PANE, gloss: 1 },
    { pts: rect(Math.min(at(-8.27), at(-7.6)), Math.max(at(-8.27), at(-7.6)), -0.42, 0.34, 0.05), rgb: PANE, gloss: 1 },
    { pts: rect(Math.min(at(-7.5), at(-6.95)), Math.max(at(-7.5), at(-6.95)), -0.38, 0.3, 0.07), rgb: PANE, gloss: 1 },
  ], g);
  sides(c, (at) => seam([[at(-6.7), -0.5], [at(-6.7), 0.7]], 0.02, GREEN_LINE));
  k.add(c);
  k.box(-1.0, 1.0, -1.0, -0.96, -9.2, -6.75, COCKPIT);
  bulkhead(k, { z: -6.75, w: 1.3, y0: -1.25, y1: 0.6, yc: -0.6, n: 2.6 });
  k.box(-0.85, 0.85, -0.95, -0.4, -9.15, -8.95, COCKPIT);
  for (const x of [-0.62, 0.62]) {
    seat(k, x, -0.78, -7.95);
    crewman(k, x, -0.78, -8.05);
  }
  // The navigator in the nose, at his table.
  crewman(k, 0, -2.75, -9.9);
  k.box(-0.62, 0.62, -2.8, -2.76, -10.15, -9.2, COCKPIT);
  bulkhead(k, { z: -9.2, w: 1.38, y0: -3.2, y1: -0.55, n: 2.1 });
  for (const x of [-0.27, 0.27]) k.tube([V(x, -0.36, -9.53), V(x + 0.12, 0.02, -9.2)], 0.014, 4, DARK);

  // The two turbines side by side: a lipped intake with the bullet in it, the cowls and their latches, a jet pipe each
  // turned out behind the mast; the oil cooler's own intake over and between them.
  for (const side of [1, -1]) {
    const e = new Airframe();
    const st = (z: number, w: number, h: number, y: number): Station => ({ z, w, y0: y - h, y1: y + h, n: 2.3 });
    e.loft([st(-5.72, 0.5, 0.5, 0.78), st(-5.62, 0.58, 0.58, 0.78), st(-5.2, 0.63, 0.63, 0.78), st(-3.5, 0.65, 0.66, 0.78), st(-1.0, 0.64, 0.66, 0.8), st(0.6, 0.56, 0.58, 0.8), st(1.5, 0.4, 0.42, 0.78)], 14, 1, GREEN);
    paint(e, noseFrame(-5.4, 0.78), [{ pts: oval(0, 0, 0.47, 0.47, 14), rgb: DARK, over: LAID }], 0);
    sides(e, (at) => [...[-4.9, -2.6, -0.4].flatMap((z) => seam([[at(z), 0.1], [at(z), 1.6]], 0.02, GREEN_LINE)), ...seam([[at(-4.9), 0.78], [at(-0.4), 0.78]], 0.018, GREEN_LINE), ...[-4.4, -3.0, -1.4].map((z) => ({ pts: rect(at(z) - 0.05, at(z) + 0.05, 0.74, 0.82), rgb: STEEL, over: LAID }))]);
    const off = new Airframe();
    off.add(e);
    for (let i = 0; i < off.pos.length; i += 3) off.pos[i]! += side * 0.68;
    k.add(off);
    k.shine = 0.4;
    k.turn(V(side * 0.68, 0.78, -5.86), V(0, 0, 1), [[0, 0], [0.05, 0.1], [0.2, 0.17]], 12, STEEL);
    k.shine = 0;
    k.turn(V(side * 0.68, 0.78, -5.78), V(0, 0, 1), [[0.06, 0.47], [0, 0.52], [0.08, 0.58]], 14, STEEL);
    // The jet pipe, oval, out and aft, sooty.
    k.tube([V(side * 0.85, 0.82, 0.9), V(side * 1.22, 0.84, 1.5), V(side * 1.62, 0.84, 1.95)], [0.4, 0.36, 0.34], 14, BURNT);
    k.turn(V(side * 1.62, 0.84, 1.95), V(side * 0.66, 0, 0.75), [[0.004, 0.3], [0.004, 0]], 14, SOOT, true);
  }
  // The gearbox's fairing: up to the mast, down to the boom; the fan's round intake before it.
  const d = new Airframe();
  d.loft([
    { z: -4.9, w: 0.3, y0: 0.6, y1: 1.72, yc: 1.3, n: 2 },
    { z: -4.75, w: 0.42, y0: 0.5, y1: 1.85, yc: 1.3, n: 2 },
    { z: -3.0, w: 0.55, y0: 0.0, y1: 2.0, yc: 1.2, n: 2 },
    { z: -1.0, w: 0.95, y0: 0.0, y1: 2.35, yc: 1.0, n: 2.2 },
    { z: 0.4, w: 1.12, y0: 0.0, y1: 2.55, yc: 0.9, n: 2.3 },
    { z: 1.8, w: 1.1, y0: 0.0, y1: 2.3, yc: 0.8, n: 2.3 },
    { z: 3.6, w: 0.9, y0: 0.0, y1: 1.65, yc: 0.6, n: 2.1 },
    { z: 5.8, w: 0.5, y0: 0.0, y1: 0.95, yc: 0.4, n: 2 },
    { z: 8.2, w: 0.14, y0: 0.2, y1: 0.6, yc: 0.4, n: 2 },
  ], 22, 1, GREEN);
  paint(d, noseFrame(-4.55, 1.28), [{ pts: oval(0, 0, 0.27, 0.4, 14), rgb: DARK, over: LAID }], 0);
  for (const side of [1, -1] as const) streak(d, side, 1.7, 0.95, 5.5, 0.7, 0.2, 0.8);
  sides(d, (at) => [
    ...outline(rect(Math.min(at(-0.7), at(1.3)), Math.max(at(-0.7), at(1.3)), 1.25, 2.1, 0.08), 0.022, GREEN_LINE),
    ...seam([[at(0.3), 1.25], [at(0.3), 2.1]], 0.018, GREEN_LINE),
    ...Array.from({ length: 5 }, (_, i) => ({ pts: rect(Math.min(at(2.3 + i * 0.18), at(2.38 + i * 0.18)), Math.max(at(2.3 + i * 0.18), at(2.38 + i * 0.18)), 1.1, 1.5), rgb: DARK, over: LAID })),
  ]);
  k.add(d);
  k.turn(V(0, 0, 0), V(0, 1, 0), [[2.3, 0.75], [2.6, 0.62], [3.1, 0.4], [3.4, 0.33]], 18, GREEN_DARK);
  swash(k, 0, 3.78, 0.6, 0.55, 0.24, 4.5);

  // The wings: shoulder-high, each seven and a half metres from the centreline to its tip, set at an angle.
  for (const side of [1, -1]) {
    k.foil([
      { le: V(side * 1.3, 0.02, -1.0), te: V(side * 1.3, -0.38, 1.7), t: 0.42 },
      { le: V(side * 4.6, 0.0, -0.55), te: V(side * 4.6, -0.3, 1.45), t: 0.29 },
      { le: V(side * 7.45, -0.04, -0.18), te: V(side * 7.45, -0.24, 1.22), t: 0.17 },
      { le: V(side * 7.65, -0.08, 0.05), te: V(side * 7.65, -0.2, 1.05), t: 0.06 },
    ], V(0, 1, 0), GREEN);
  }
  // The fin that carries the tail rotor, swept; its gearbox; the tailplane; the skid; the drive's hump along the boom.
  k.foil([
    { le: V(0, 0.8, 17.6), te: V(0, 0.55, 21.0), t: 0.62 },
    { le: V(0, 1.5, 19.3), te: V(0, 1.4, 21.7), t: 0.5 },
    { le: V(0, 2.35, 20.5), te: V(0, 2.35, 22.15), t: 0.36 },
    { le: V(0, 2.78, 20.85), te: V(0, 2.78, 22.05), t: 0.2 },
  ], V(1, 0, 0), GREEN);
  k.turn(V(-0.24, 2.35, 21.2), V(1, 0, 0), [[0, 0], [0.04, 0.2], [0.2, 0.26], [0.5, 0.22], [0.58, 0.1]], 14, GREEN_DARK);
  for (const side of [1, -1]) k.foil([{ le: V(side * 0.3, 0.72, 16.7), te: V(side * 0.3, 0.72, 18.2), t: 0.2 }, { le: V(side * 2.55, 0.74, 17.0), te: V(side * 2.55, 0.74, 18.05), t: 0.09 }], V(0, 1, 0), GREEN);
  k.tube([V(0, 0.9, 18.6), V(0, -0.02, 20.3), V(0, -0.06, 20.7)], 0.06, 8, GREEN_DARK);
  k.tube([V(0, 0.3, 6.6), V(0, 0.54, 9), V(0, 0.82, 13), V(0, 1.1, 18.6)], [0.16, 0.16, 0.13, 0.08], 10, GREEN_DARK);

  // The undercarriage: twin nose wheels on one leg, and big main wheels wide apart on oleo legs with V struts.
  for (const side of [1, -1]) {
    wheel(k, side * 0.3, -4.03, -8.45, 0.36, 0.22, GREEN_DARK);
    wheel(k, side * 3.75, -3.73, 1.6, 0.66, 0.38, GREEN_DARK);
    oleo(k, V(side * 1.62, -0.45, 1.2), V(side * 3.45, -3.55, 1.6), 0.13, GREEN_DARK);
    k.tube([V(side * 3.4, -3.73, 1.6), V(side * 3.78, -3.73, 1.6)], 0.09, 8, STEEL);
    k.tube([V(side * 3.45, -3.68, 1.6), V(side * 1.42, -2.9, 2.95)], 0.075, 8, GREEN_DARK);
    k.tube([V(side * 3.45, -3.68, 1.6), V(side * 1.42, -2.9, 0.15)], 0.075, 8, GREEN_DARK);
  }
  k.tube([V(-0.32, -4.03, -8.45), V(0.32, -4.03, -8.45)], 0.05, 8, STEEL);
  oleo(k, V(0, -3.1, -8.55), V(0, -3.98, -8.45), 0.1, GREEN_DARK);
  k.tube([V(0, -3.7, -8.45), V(0, -3.28, -7.6)], 0.045, 7, GREEN_DARK);

  // Aerials: two wires along the boom, whips, the pitots on the nose; the landing lamps; the beacon.
  for (const side of [1, -1]) {
    k.tube([V(side * 0.7, 0.7, 8.3), V(side * 0.7, 1.25, 8.3)], 0.02, 5, STEEL);
    k.tube([V(side * 0.7, 1.22, 8.3), V(side * 0.4, 1.35, 13), V(side * 0.1, 1.9, 19.7)], 0.008, 3, DARK);
    k.tube([V(side * 1.0, -1.0, -10.1), V(side * 1.16, -0.94, -10.5), V(side * 1.16, -0.94, -10.95)], 0.02, 5, STEEL);
    lamp(k, V(side * 0.75, -3.2, -8.9), V(0, -0.75, -0.65), 0.14, LAMP);
  }
  k.tube([V(0, 0.6, -6.6), V(0, 1.4, -6.35)], 0.014, 4, DARK);
  k.tube([V(0.5, -3.28, -4.2), V(0.5, -3.62, -4.1), V(0.5, -3.62, -2.2), V(0.5, -3.28, -2.1)], 0.016, 4, STEEL);
  lamps(k, 'mi6');
}

// ------------------------------------------------------------------ the Navy's small one

/** The Navy's small one: a glazed cabin for two, the engine behind them, a short boom with twin fins, four wheels. */
function ka15(b: Build): void {
  const s = new Airframe();
  s.loft([
    { z: -2.2, w: 0.16, y0: -0.66, y1: -0.34 },
    { z: -2.14, w: 0.32, y0: -0.8, y1: -0.18 },
    { z: -1.95, w: 0.5, y0: -0.95, y1: 0.02 },
    { z: -1.55, w: 0.65, y0: -1.05, y1: 0.24, n: 2.2 },
    { z: -1.0, w: 0.7, y0: -1.09, y1: 0.38, n: 2.5 },
    { z: -0.35, w: 0.71, y0: -1.1, y1: 0.42, n: 2.7 },
    { z: 0.45, w: 0.7, y0: -1.08, y1: 0.4, n: 2.6 },
    { z: 1.05, w: 0.6, y0: -0.94, y1: 0.35, n: 2.3 },
    { z: 1.6, w: 0.42, y0: -0.62, y1: 0.3 },
    { z: 2.1, w: 0.26, y0: -0.3, y1: 0.27 },
    { z: 2.9, w: 0.16, y0: -0.06, y1: 0.25 },
    { z: 3.9, w: 0.1, y0: 0.06, y1: 0.24 },
  ], 30, 3, NAVY);
  const g = b.glass;
  g.shine = 1;
  const pane = (pts: readonly (readonly [number, number])[]): Patch => ({ pts, rgb: PANE, gloss: 1 });
  // Two windscreens and a chin pane under each; a quarter light; the big window of each sliding door; two in the roof.
  paint(s, noseFrame(-1.6), [1, -1].flatMap((m) => [
    pane([[m * 0.03, -0.4], [m * 0.4, -0.38], [m * 0.4, 0.08], [m * 0.03, 0.18]]),
    pane([[m * 0.05, -0.86], [m * 0.36, -0.8], [m * 0.44, -0.46], [m * 0.05, -0.47]]),
  ]), 0, g);
  sides(s, (at) => [
    pane([[at(-1.84), -0.5], [at(-1.4), -0.5], [at(-1.4), 0.12], [at(-1.62), 0.06]]),
    pane(rect(Math.min(at(-1.32), at(-0.62)), Math.max(at(-1.32), at(-0.62)), -0.55, 0.2, 0.07)),
  ], g);
  paint(s, topFrame(0.12), [pane(rect(-0.38, -0.04, 0.75, 1.45, 0.05)), pane(rect(0.04, 0.38, 0.75, 1.45, 0.05))], FRONT, g);
  sides(s, (at) => [
    ...outline(rect(Math.min(at(-1.37), at(-0.55)), Math.max(at(-1.37), at(-0.55)), -0.98, 0.26, 0.08), 0.014, NAVY_LINE),
    ...seam([[at(-1.4), -0.62], [at(0.3), -0.62]], 0.02, NAVY_DARK),
    { pts: rect(at(-0.66) - 0.035, at(-0.66) + 0.035, -0.74, -0.7), rgb: STEEL, over: LAID },
    // The engine's bay: its doors, the cooling slots, the joint of the boom.
    ...outline(rect(Math.min(at(-0.1), at(0.95)), Math.max(at(-0.1), at(0.95)), -0.86, 0.2, 0.05), 0.013, NAVY_LINE),
    ...Array.from({ length: 6 }, (_, i) => ({ pts: rect(Math.min(at(0.42), at(0.84)), Math.max(at(0.42), at(0.84)), -0.42 + i * 0.085, -0.38 + i * 0.085), rgb: DARK, over: LAID })),
    ...seam([[at(1.35), -0.9], [at(1.35), 0.4]], 0.013, NAVY_LINE),
    ...seam([[at(2.3), -0.3], [at(2.3), 0.3]], 0.011, NAVY_LINE),
  ]);
  streak(s, 1, 0.62, -0.72, 1.2, 0.1, 0.05, 0.6);
  sideStars(b, s, -0.38, 0.14, 0.17);
  bellyStar(b, s, -0.4, -0.6, 0.27);
  sideNumbers(b, s, 0.0, 1.62, 0.26);
  b.body.add(s);

  const k = b.body;
  k.box(-0.42, 0.42, -0.9, -0.87, -1.6, -0.5, COCKPIT);
  bulkhead(k, { z: -0.5, w: 0.68, y0: -1.05, y1: 0.36, n: 2.6 });
  k.box(-0.3, 0.3, -0.87, -0.46, -1.72, -1.6, COCKPIT);
  for (const x of [-0.3, 0.3]) {
    seat(k, x, -0.64, -0.82);
    crewman(k, x, -0.64, -0.9, 0.84);
  }
  // The pylon round the mast, the fan's intake in front of it; the mast, tall, for two rotors one over the other.
  const p = new Airframe();
  p.loft([
    { z: -0.62, w: 0.24, y0: 0.2, y1: 0.5, n: 2.2 },
    { z: -0.52, w: 0.32, y0: 0.2, y1: 0.62, n: 2.4 },
    { z: -0.2, w: 0.36, y0: 0.1, y1: 0.7, n: 2.5 },
    { z: 0.3, w: 0.34, y0: 0.1, y1: 0.66, n: 2.4 },
    { z: 0.9, w: 0.22, y0: 0.1, y1: 0.46, n: 2.1 },
    { z: 1.3, w: 0.08, y0: 0.15, y1: 0.33 },
  ], 20, 2, NAVY);
  paint(p, noseFrame(-0.45, 0.46), [{ pts: rect(-0.2, 0.2, -0.05, 0.1, 0.03), rgb: DARK }], 0);
  k.add(p);
  swash(k, -0.1, 0.78, 0.17, 0.12, 0.062, 1.0);
  k.turn(V(0, 0, -0.1), V(0, 1, 0), [[0.95, 0.05], [1.85, 0.045]], 12, STEEL);
  // The exhaust stub, low to starboard.
  k.tube([V(0.6, -0.74, 0.4), V(0.74, -0.78, 0.5), V(0.77, -0.79, 0.66)], 0.05, 10, BURNT);
  // The tailplane across the boom's end, a fin at each tip toed in a little, a strut to each.
  k.foil([{ le: V(-1.1, 0.2, 3.4), te: V(-1.1, 0.2, 3.92), t: 0.05 }, { le: V(0, 0.2, 3.34), te: V(0, 0.2, 3.95), t: 0.07 }, { le: V(1.1, 0.2, 3.4), te: V(1.1, 0.2, 3.92), t: 0.05 }], V(0, 1, 0), NAVY);
  for (const side of [1, -1]) {
    const x = (z: number) => side * (1.1 + (z - 3.7) * 0.07);
    k.foil([{ le: V(x(3.42), -0.34, 3.42), te: V(x(3.98), -0.3, 3.98), t: 0.035 }, { le: V(x(3.3), 0.1, 3.3), te: V(x(4.1), 0.1, 4.1), t: 0.055 }, { le: V(x(3.5), 0.66, 3.5), te: V(x(4.1), 0.72, 4.1), t: 0.03 }], V(1, 0, 0), NAVY);
    k.tube([V(side * 0.1, 0.02, 3.3), V(side * 0.75, 0.18, 3.62)], 0.014, 5, NAVY_DARK);
    // Four wheels: the forward pair small and castoring, the after pair on braced legs.
    wheel(k, side * 0.52, -1.31, -1.3, 0.18, 0.09, NAVY_DARK);
    oleo(k, V(side * 0.46, -0.95, -1.42), V(side * 0.5, -1.18, -1.4), 0.032, NAVY_DARK);
    for (const w of [-0.06, 0.06]) k.tube([V(side * 0.52 + w, -1.16, -1.4), V(side * 0.52 + w, -1.31, -1.3)], 0.012, 5, NAVY_DARK);
    wheel(k, side * 0.8, -1.29, 0.42, 0.2, 0.1, NAVY_DARK);
    oleo(k, V(side * 0.66, -0.55, 0.42), V(side * 0.74, -1.24, 0.42), 0.034, NAVY_DARK);
    k.tube([V(side * 0.72, -1.29, 0.42), V(side * 0.82, -1.29, 0.42)], 0.028, 6, STEEL);
    k.tube([V(side * 0.73, -1.26, 0.42), V(side * 0.5, -1.0, -0.1)], 0.018, 5, NAVY_DARK);
    k.tube([V(side * 0.73, -1.26, 0.42), V(side * 0.45, -0.9, 0.95)], 0.018, 5, NAVY_DARK);
    // Grab handle and step at each door ((craft3) its hangers go into the cabin's side: they stopped short of it).
    k.tube([V(side * 0.52, -0.86, -1.15), V(side * 0.78, -1.12, -1.15), V(side * 0.78, -1.12, -0.85), V(side * 0.52, -0.86, -0.85)], 0.009, 4, STEEL);
  }
  // The skid under the boom, the pitot, the whip, the wire, the landing lamp in the nose.
  k.tube([V(0, -0.05, 2.8), V(0, -0.45, 3.35), V(0, -0.47, 3.55)], 0.016, 5, NAVY_DARK);
  k.tube([V(0.3, -0.9, -1.95), V(0.33, -0.98, -2.2), V(0.33, -0.98, -2.45)], 0.01, 4, STEEL);
  k.tube([V(0.12, 0.26, 1.7), V(0.12, 0.72, 1.95)], 0.007, 4, DARK);
  k.tube([V(-0.2, 0.42, 1.0), V(-0.85, 0.5, 2.6), V(-1.08, 0.66, 3.56)], 0.005, 3, DARK);
  lamp(k, V(0, -0.98, -1.86), V(0, -0.6, -0.8), 0.075, LAMP);
  lamps(k, 'ka15');
}

const MAKERS: Readonly<Record<HeliTypeId, (b: Build) => void>> = { mi4, mi6, ka15 };

function build(type: HeliTypeId, num: string, marked = true): Build {
  const b: Build = { body: new Airframe(), glass: new Airframe(), num, marked };
  MAKERS[type](b);
  return b;
}

/** A machine of a type with its number: its body, and its glass (seen through). */
export function heliModel(type: HeliTypeId, num: string): { body: THREE.BufferGeometry; glass: THREE.BufferGeometry } {
  const b = build(type, num);
  return { body: b.body.geometry(), glass: b.glass.geometry() };
}

/** The body alone, as one geometry with colours. */
export function heliGeometry(type: HeliTypeId, num: string): THREE.BufferGeometry {
  return build(type, num).body.geometry();
}

/** (airnavy) The same machine before a star or a number is painted on it: what the tests lay the markings against. */
export function heliSkin(type: HeliTypeId): THREE.BufferGeometry {
  return build(type, '', false).body.geometry();
}

/** The machine beyond HELI_FAR_M: the same outline in a few hundred triangles, its glazing and stars as patches of paint. */
export function heliFar(type: HeliTypeId): THREE.BufferGeometry {
  const t = HELI_TYPES[type];
  const b = new Airframe();
  const s = new Airframe();
  if (type === 'mi4') {
    s.loft([MI4_HULL[0]!, MI4_HULL[2]!, MI4_HULL[4]!, MI4_HULL[6]!, MI4_HULL[8]!, MI4_HULL[10]!, MI4_HULL[13]!], 10, 1, GREEN);
    b.loft([{ z: -3.2, w: 0.42, y0: 0, y1: 0.3 }, { z: -2.35, w: 0.91, y0: 0, y1: 1.24 }, { z: -0.95, w: 0.9, y0: 0, y1: 1.43 }], 8, 1, PORT);
    b.loft([{ z: -0.95, w: 0.9, y0: 0, y1: 1.43 }, { z: 0.4, w: 0.7, y0: 0, y1: 1.72 }, { z: 3.8, w: 0.14, y0: 0.3, y1: 0.88 }], 8, 1, GREEN);
    b.foil([{ le: V(0, 0.6, 10.9), te: V(0, 0.5, 12.35), t: 0.26 }, { le: V(0, 2.22, 12.3), te: V(0, 2.22, 12.75), t: 0.12 }], V(1, 0, 0), GREEN, 'thin');
    b.box(-1.28, 1.28, 0.65, 0.72, 10.4, 11.0, GREEN);
    for (const side of [1, -1]) {
      b.box(side * 1.9 - 0.1, side * 1.9 + 0.1, -2.0, -1.28, 0.45, 1.15, TYRE);
      b.box(side * 0.76 - 0.07, side * 0.76 + 0.07, -2.0, -1.5, -3.1, -2.7, TYRE);
      b.tube([V(side * 1.8, -1.6, 0.8), V(side * 0.95, 0.1, 0.8)], 0.07, 4, GREEN_DARK);
    }
  } else if (type === 'mi6') {
    s.loft([{ z: -11, w: 0.22, y0: -2.14, y1: -1.74 }, { z: -9.3, w: 1.44, y0: -3.26, y1: -0.5 }, { z: -7.2, w: 1.6, y0: -3.35, y1: 0.1 }, { z: 3.2, w: 1.6, y0: -3.35, y1: 0.12 }, { z: 9.2, w: 0.92, y0: -1.12, y1: 0.55 }, { z: 20.9, w: 0.2, y0: 0.62, y1: 1.05 }], 10, 1, (p) => (p.z < -9.4 ? PORT : GREEN));
    b.loft([{ z: -9.75, w: 0.5, y0: -1.3, y1: -0.6 }, { z: -8.6, w: 1.3, y0: -1.3, y1: 0.48 }, { z: -5.6, w: 1.26, y0: -1.3, y1: 0.55 }], 8, 1, (p) => (p.z < -8 ? PORT : GREEN));
    b.loft([{ z: -5.72, w: 1.2, y0: 0.2, y1: 1.4 }, { z: 0.4, w: 1.25, y0: 0, y1: 2.5 }, { z: 8.2, w: 0.14, y0: 0.2, y1: 0.6 }], 10, 1, GREEN);
    for (const side of [1, -1]) {
      b.foil([{ le: V(side * 1.3, 0, -1), te: V(side * 1.3, -0.3, 1.7), t: 0.4 }, { le: V(side * 7.65, 0, 0), te: V(side * 7.65, -0.2, 1.1), t: 0.14 }], V(0, 1, 0), GREEN, 'thin');
      b.box(side * 3.75 - 0.2, side * 3.75 + 0.2, -4.38, -3.08, 0.95, 2.25, TYRE);
      b.tube([V(side * 3.5, -3.6, 1.6), V(side * 1.6, -0.5, 1.2)], 0.14, 4, GREEN_DARK);
    }
    b.box(-0.42, 0.42, -4.38, -3.68, -8.8, -8.1, TYRE);
    b.foil([{ le: V(0, 0.8, 17.6), te: V(0, 0.55, 21), t: 0.6 }, { le: V(0, 2.78, 20.85), te: V(0, 2.78, 22.1), t: 0.24 }], V(1, 0, 0), GREEN, 'thin');
    b.box(-2.55, 2.55, 0.66, 0.8, 17, 18, GREEN);
    b.tube([V(0, 2.3, 0), V(0, t.rotorUp, 0)], 0.28, 6, DARK);
  } else {
    s.loft([{ z: -2.2, w: 0.16, y0: -0.66, y1: -0.34 }, { z: -1.55, w: 0.65, y0: -1.05, y1: 0.24 }, { z: -0.35, w: 0.71, y0: -1.1, y1: 0.42 }, { z: 1.05, w: 0.6, y0: -0.94, y1: 0.35 }, { z: 2.1, w: 0.26, y0: -0.3, y1: 0.27 }, { z: 3.9, w: 0.1, y0: 0.06, y1: 0.24 }], 10, 1, (p) => (p.z < -0.6 && p.y > -0.6 ? PORT : NAVY));
    b.box(-1.1, 1.1, 0.17, 0.23, 3.4, 3.92, NAVY);
    for (const side of [1, -1]) {
      b.box(side * 1.1 - 0.02, side * 1.1 + 0.02, -0.32, 0.69, 3.4, 4.05, NAVY);
      b.box(side * 0.8 - 0.05, side * 0.8 + 0.05, -1.49, -1.1, 0.22, 0.62, TYRE);
      b.box(side * 0.52 - 0.05, side * 0.52 + 0.05, -1.49, -1.13, -1.48, -1.12, TYRE);
    }
    b.tube([V(0, 0.4, -0.1), V(0, 1.8, -0.1)], 0.07, 5, DARK);
  }
  const star = type === 'mi4' ? { y: 0.5, z: 7.2, r: 0.24, belly: [0.35, -0.9, 0.55] } : type === 'mi6' ? { y: 0.1, z: 11, r: 0.46, belly: [0.6, -2.4, 0.95] } : { y: -0.38, z: 0.14, r: 0.17, belly: [-0.4, -0.6, 0.27] };
  for (const side of [1, -1]) paint(s, sideFrame(side, star.y, star.z), starPatches(star.r), FRONT);
  paint(s, bellyFrame(star.belly[0]!, star.belly[1]!), starPatches(star.belly[2]!), FRONT);
  b.add(s);
  return b.geometry();
}

// ------------------------------------------------------------------ what turns

/** Where a type's rotors turn (model frame), and how big: for the view, which turns them. */
export interface HeliParts {
  /** The main rotor's hubs: each its height on the mast and which way it turns (seen from above: 1 clockwise). */
  mains: readonly { y: number; z: number; turn: 1 | -1 }[];
  /** A blade's chord (m), and how high its tip rides over the hub under load: the cone of the hover. */
  chord: number;
  cone: number;
  /** The tail rotor, if it has one: its hub, its radius, its blades. It turns about the machine's width. */
  tail?: { x: number; y: number; z: number; r: number; blades: number; chord: number };
  /** The navigation lights: red to port, green to starboard, white at the tail; the red beacon on its back; the landing lamp. */
  lights: { red: THREE.Vector3; green: THREE.Vector3; white: THREE.Vector3; beacon: THREE.Vector3; landing: THREE.Vector3 };
  /** Where a struck machine's smoke comes from (the engine). */
  smoke: THREE.Vector3;
}

export const HELI_PARTS: Readonly<Record<HeliTypeId, HeliParts>> = {
  mi4: {
    mains: [{ y: HELI_TYPES.mi4.rotorUp, z: 0, turn: 1 }],
    chord: 0.52,
    cone: 0.55,
    tail: { x: 0.24, y: 2.0, z: 12.5, r: 1.8, blades: 3, chord: 0.22 },
    lights: { red: V(-1.0, 0.1, -2.2), green: V(1.0, 0.1, -2.2), white: V(0, 2.1, 12.82), beacon: V(0, 0.86, 7.8), landing: V(0.42, -1.5, -3.25) },
    smoke: V(-1.0, -0.9, -2.4),
  },
  mi6: {
    mains: [{ y: HELI_TYPES.mi6.rotorUp, z: 0, turn: 1 }],
    chord: 1.0,
    cone: 0.95,
    tail: { x: 0.44, y: 2.35, z: 21.2, r: 3.15, blades: 4, chord: 0.42 },
    lights: { red: V(-7.65, -0.14, 0.5), green: V(7.65, -0.14, 0.5), white: V(0, 2.6, 22.12), beacon: V(0, 0.98, 15.5), landing: V(0, -3.35, -9.0) },
    smoke: V(0.72, 1.3, 1.4),
  },
  ka15: {
    // Two rotors on one mast, turning against each other, 0.8 m apart about the type's rotor plane.
    mains: [
      { y: HELI_TYPES.ka15.rotorUp - 0.4, z: -0.1, turn: 1 },
      { y: HELI_TYPES.ka15.rotorUp + 0.4, z: -0.1, turn: -1 },
    ],
    chord: 0.26,
    cone: 0.16,
    lights: { red: V(-1.13, 0.2, 3.62), green: V(1.13, 0.2, 3.62), white: V(0, 0.18, 3.93), beacon: V(0, 0.25, 2.6), landing: V(0, -1.03, -1.92) },
    smoke: V(0, -0.2, 0.9),
  },
};

/** How high a blade rides at `r` of its length `R`, its tip at `cone`: nearly flat at the root, bending up under load. */
export function coneAt(r: number, R: number, cone: number): number {
  const u = Math.max(0, Math.min(1, r / R));
  return cone * (0.55 * u + 0.45 * u * u);
}

/**
 * A main rotor about its hub, in the plane y = 0: the head (the hub's drum, a hinge, a damper and a pitch rod for each
 * blade), and `blades` blades `r` long and `chord` wide, each with its cuff, its root cut out, its streamlined
 * section and a yellow tip, riding up `cone` m at the tip (a drawing of one at rest would give a droop: below 0).
 */
export function rotorGeometry(r: number, blades: number, chord: number, cone = 0, turn: 1 | -1 = 1): THREE.BufferGeometry {
  const b = new Airframe();
  const h = Math.max(0.12, chord * 0.42);
  b.turn(V(0, 0, 0), V(0, 1, 0), [[-0.16, h * 0.6], [-0.12, h], [0.07, h], [0.12, h * 0.7], [0.17, h * 0.42], [0.19, 0]], 16, DARK);
  const y = (x: number) => coneAt(x, r, cone);
  for (let k = 0; k < blades; k++) {
    const a = (k / blades) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    /** A point `along` the blade, `across` it (towards the leading edge), `up` over the plane. */
    const at = (along: number, across: number, up = 0) => V(along * c + across * s * turn, up, along * s - across * c * turn);
    const [r0, r1] = [chord * 1.35, Math.max(chord * 2.2, r * 0.16)];
    // The arm: its hinge's lug, the drag damper beside it, the cuff that takes the blade.
    b.tube([at(h * 0.8, 0), at(r0 * 0.62, 0, y(r0 * 0.62)), at(r0, 0, y(r0))], [chord * 0.17, chord * 0.14, chord * 0.12], 6, STEEL);
    b.tube([at(r0 * 0.6, -chord * 0.16, y(r0 * 0.6)), at(r0 * 0.6, chord * 0.16, y(r0 * 0.6))], chord * 0.13, 6, DARK);
    b.tube([at(h * 0.7, -chord * 0.42), at(r0, -chord * 0.22, y(r0))], chord * 0.055, 6, STEEL);
    // The rod up from the plate that tilts it.
    b.tube([at(h * 1.15, chord * 0.42, -chord * 0.62), at(r0 * 0.86, chord * 0.3, y(r0) - 0.01)], chord * 0.035, 5, STEEL);
    const up = V(0, 1, 0);
    // Root to tip: narrow at the cuff, its whole chord by a sixth of the way out; the leading edge a quarter ahead.
    const rib = (x: number, w: number, t: number, twist: number) => ({ le: at(x, w * 0.3, y(x) + twist * w * 0.3), te: at(x, -w * 0.7, y(x) - twist * w * 0.7), t });
    b.foil([rib(r0 * 0.94, chord * 0.42, chord * 0.2, 0.1), rib(r1, chord, chord * 0.15, 0.1), rib(r * 0.45, chord, chord * 0.13, 0.075), rib(r * 0.72, chord, chord * 0.12, 0.05), rib(r - 0.45, chord * 0.98, chord * 0.11, 0.03)], up, BLADE, 'thin');
    b.foil([rib(r - 0.45, chord * 0.98, chord * 0.11, 0.03), rib(r - 0.06, chord * 0.95, chord * 0.09, 0.02), rib(r, chord * 0.7, chord * 0.05, 0.02)], up, TIP, 'thin');
  }
  return b.geometry();
}

/** The same rotor beyond HELI_FAR_M: flat blades and a drum. */
export function rotorFar(r: number, blades: number, chord: number, cone = 0): THREE.BufferGeometry {
  const b = new Airframe();
  b.box(-chord * 0.4, chord * 0.4, -0.12, 0.12, -chord * 0.4, chord * 0.4, DARK);
  for (let k = 0; k < blades; k++) {
    const a = (k / blades) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (x: number, w: number) => V(x * c + w * s, coneAt(x, r, cone), x * s - w * c);
    b.flat([at(0, -chord / 2), at(r * 0.55, -chord / 2), at(r * 0.55, chord / 2), at(0, chord / 2)], V(0, 1, 0), BLADE);
    b.flat([at(r * 0.55, -chord / 2), at(r, -chord / 2), at(r, chord / 2), at(r * 0.55, chord / 2)], V(0, 1, 0), BLADE);
  }
  return b.geometry();
}

/** A tail rotor about its hub, turning about the machine's width (x): blades in the plane x = 0, their hub and spider. */
export function tailRotorGeometry(r: number, blades: number, chord: number): THREE.BufferGeometry {
  const b = new Airframe();
  b.turn(V(0, 0, 0), V(1, 0, 0), [[-0.1, chord * 0.35], [-0.04, chord * 0.5], [0.06, chord * 0.5], [0.12, chord * 0.25], [0.14, 0]], 12, STEEL);
  for (let k = 0; k < blades; k++) {
    const a = (k / blades) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (along: number, across: number, out = 0) => V(out, along * c - across * s, along * s + across * c);
    b.tube([at(chord * 0.3, 0), at(chord * 1.3, 0)], chord * 0.15, 6, STEEL);
    b.tube([at(chord * 0.35, chord * 0.42, 0.12), at(chord * 1.1, chord * 0.32, 0.02)], chord * 0.05, 5, STEEL);
    const rib = (x: number, w: number, t: number, tw: number) => ({ le: at(x, w * 0.35, tw * w), te: at(x, -w * 0.65, -tw * w), t });
    b.foil([rib(chord * 1.1, chord * 0.5, 0.045, 0.1), rib(chord * 2, chord, 0.04, 0.09), rib(r - 0.2, chord, 0.03, 0.05)], V(1, 0, 0), BLADE, 'thin');
    b.foil([rib(r - 0.2, chord, 0.03, 0.05), rib(r, chord * 0.9, 0.02, 0.05)], V(1, 0, 0), TIP, 'thin');
  }
  return b.geometry();
}
