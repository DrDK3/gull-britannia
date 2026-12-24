import * as THREE from 'three';
import { KIOSK_HEADLINES } from '../dressing/texts';
import { DRAWN, kioskTrim } from './furnitureDrawn';
import { Kit, mergeParts, type Part } from './geom';

/**
 * Street furniture of 1967 (docs/1967/wheels.md §6): K6 kiosks, pillar and lamp boxes, the two listed types of
 * cast-iron lamp post, the Embankment's lamp columns, a Belisha beacon, road signs of both generations, a
 * fingerpost, a bus stop flag, benches, bollards, litter baskets, telegraph poles and a newsagent's placard board.
 * Each is built at its sourced size where one was found (kiosk, pillar box) and by eye from the listings'
 * descriptions otherwise (E). Frame: x across, y up from the ground, z with the "front" at -z, centred.
 */

export type FurnitureId =
  | 'k6'
  | 'pillar'
  | 'lampbox'
  | 'lampFloat'
  | 'lampBayard'
  | 'column'
  | 'belisha'
  | 'signNew'
  | 'signOld'
  | 'fingerpost'
  | 'busstop'
  | 'bench'
  | 'bollard'
  | 'bin'
  | 'pole'
  | 'placard';

export interface FurnitureInfo {
  id: FurnitureId;
  name: string;
}

export const FURNITURE: readonly FurnitureInfo[] = [
  { id: 'k6', name: 'K6 telephone kiosk' },
  { id: 'pillar', name: 'Pillar box' },
  { id: 'lampbox', name: 'Lamp box on a post' },
  { id: 'lampFloat', name: 'Lamp post, Boat Float type (listed)' },
  { id: 'lampBayard', name: "Lamp post, Bayard's type (listed)" },
  { id: 'column', name: 'Lamp column, swan neck' },
  { id: 'belisha', name: 'Belisha beacon' },
  { id: 'signNew', name: 'Road sign, Worboys (1965)' },
  { id: 'signOld', name: 'Road sign, pre-Worboys' },
  { id: 'fingerpost', name: 'Fingerpost' },
  { id: 'busstop', name: 'Bus stop flag' },
  { id: 'bench', name: 'Bench' },
  { id: 'bollard', name: 'Bollard' },
  { id: 'bin', name: 'Litter basket' },
  { id: 'pole', name: 'Telegraph pole' },
  { id: 'placard', name: "Newsagent's placard" },
];

/** Colours (sRGB hex): Currant Red BS 381C 539 for the kiosk, pillar-box red BS 381C 538 (approximate). */
export const FURNITURE_COLOUR = {
  kioskRed: 0x9b1b1e,
  pillarRed: 0xb01e1e,
  castIron: 0x1c1e1f,
  concrete: 0x9a9890,
  creosote: 0x4a3a2a,
  sign: 0xf1efe6,
  signRed: 0xb3221e,
  green: 0x2f4a36,
  teak: 0x8a6a48,
  granite: 0x8d8d88,
  amber: 0xf2a32c,
} as const;

const C = FURNITURE_COLOUR;

function k6(k: Kit): void {
  const s = 0.91;
  const red = C.kioskRed;
  k.box('trim', 1.0, 0.1, 1.0, 0, 0.05, k.L / 2, C.concrete);
  // The body: corner posts, the glazed sides with their glazing bars (margin glazing: narrow panes round the edge).
  k.box('glass', s - 0.1, 1.9, s - 0.1, 0, 1.12, k.L / 2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('body', 0.1, 2.08, 0.1, (sx * (s - 0.1)) / 2, 1.14, k.L / 2 + (sz * (s - 0.1)) / 2, red);
  k.box('body', s, 0.22, s, 0, 0.21, k.L / 2, red);
  for (const face of [0, 1, 2, 3]) {
    const a = (face * Math.PI) / 2;
    const m = new THREE.Matrix4().makeRotationY(a);
    const bars: THREE.BufferGeometry[] = [];
    // Gull Britannia: (waterside, O-41) eight rows of three, on both presets, as flat strips a hair off the glass. The
    // side's middle pane is the wide one (the K6's narrow margin lights).
    const strip = (w: number, h: number, x: number, y: number) => bars.push(new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(x, y, -s / 2 + 0.035));
    for (const x of [-0.24, 0.24]) strip(0.028, 1.78, x, 1.17);
    for (let j = 1; j < 8; j++) strip(0.72, 0.028, 0, 0.3 + (j * 1.78) / 8);
    // The fascia under the pediment: TELEPHONE in white on a dark panel; the boss (a plain crown panel) above it.
    bars.push(new THREE.BoxGeometry(0.62, 0.11, 0.02).translate(0, 2.14, -s / 2 - 0.004));
    for (const g of bars) k.add('body', g.applyMatrix4(m).translate(0, 0, k.z(k.L / 2)), red);
    // Gull Britannia: (waterside) the opal head: its word is the dressing's (`kioskGlass`, src/render/dressing/build.ts).
    k.add('white', new THREE.BoxGeometry(0.54, 0.09, 0.02).translate(0, 2.14, -s / 2 - 0.012).applyMatrix4(m).translate(0, 0, k.z(k.L / 2)));
    // The segmental pediment over each face, and the plain boss in it.
    // Gull Britannia: (waterside) an arc over the head: it was drawn upside down, a red lozenge across the glass.
    const arc = new THREE.Shape();
    const N = k.far ? 6 : 12;
    for (let i = 0; i <= N; i++) {
      const x = -0.44 + (0.88 * i) / N;
      const y = 2.2 + 0.17 * (1 - (x / 0.44) ** 2);
      if (i) arc.lineTo(x, y);
      else arc.moveTo(x, y);
    }
    k.add('body', new THREE.ExtrudeGeometry(arc, { depth: 0.06, bevelEnabled: false }).translate(0, 0, -s / 2 - 0.005).applyMatrix4(m).translate(0, 0, k.z(k.L / 2)), red);
    if (!k.far) k.add('body', new THREE.SphereGeometry(0.06, 6, 4).scale(1, 1, 0.4).translate(0, 2.34, -s / 2 - 0.0).applyMatrix4(m).translate(0, 0, k.z(k.L / 2)), red);
  }
  k.box('body', s + 0.02, 0.14, s + 0.02, 0, 2.15, k.L / 2, red);
  // The domed roof.
  k.add('body', new THREE.SphereGeometry(0.5, k.far ? 8 : 14, k.far ? 3 : 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1).translate(0, 2.22, k.z(k.L / 2)), red);
}

function pillar(k: Kit): void {
  const red = C.pillarRed;
  k.cyl('black', 0.27, 0.29, 0.2, 'y', 0, 0.1, k.L / 2, 14);
  k.cyl('body', 0.26, 0.26, 1.24, 'y', 0, 0.82, k.L / 2, 14, red);
  k.cyl('body', 0.3, 0.3, 0.06, 'y', 0, 1.47, k.L / 2, 14, red);
  k.add('body', new THREE.SphereGeometry(0.29, k.far ? 7 : 14, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).translate(0, 1.5, k.z(k.L / 2)), red);
  k.box('black', 0.26, 0.035, 0.06, 0, 1.3, k.L / 2 - 0.24);
  if (!k.far) k.box('white', 0.16, 0.12, 0.02, 0, 1.08, k.L / 2 - 0.26);
}

function lampbox(k: Kit): void {
  k.cyl('body', 0.05, 0.05, 1.2, 'y', 0, 0.6, k.L / 2, 6, C.castIron);
  k.box('body', 0.36, 0.48, 0.24, 0, 1.3, k.L / 2, C.pillarRed);
  k.box('body', 0.4, 0.04, 0.28, 0, 1.56, k.L / 2, C.pillarRed);
  k.box('black', 0.2, 0.03, 0.02, 0, 1.4, k.L / 2 - 0.13);
}

/** A lantern of the old pattern: a tapered glass body under a cap with a ventilator. */
function lantern(k: Kit, x: number, y: number, zN: number, r = 0.16): void {
  k.cyl('body', r * 0.55, r * 0.5, 0.06, 'y', x, y - 0.02, zN, 6, C.castIron);
  k.cyl('light', r, r * 0.65, 0.34, 'y', x, y + 0.17, zN, 6);
  k.cyl('body', r * 0.2, r * 1.15, 0.12, 'y', x, y + 0.4, zN, 6, C.castIron);
  k.cyl('body', 0.03, 0.05, 0.1, 'y', x, y + 0.5, zN, 5, C.castIron);
}

function lampFloat(k: Kit): void {
  const iron = C.castIron;
  const zN = k.L / 2;
  // Octagonal pedestal rising to a bell, the standard as sprouting foliage, a cluster of leaves under two arms.
  k.cyl('body', 0.2, 0.22, 0.55, 'y', 0, 0.28, zN, 8, iron);
  k.cyl('body', 0.08, 0.19, 0.35, 'y', 0, 0.72, zN, 8, iron);
  k.cyl('body', 0.05, 0.075, 2.3, 'y', 0, 2.05, zN, 8, iron);
  if (!k.far) for (let i = 0; i < 4; i++) k.add('body', new THREE.ConeGeometry(0.05, 0.3, 4).rotateZ(0.5).rotateY((i * Math.PI) / 2).translate(0, 1.1 + 0.25 * (i % 2), k.z(zN)), iron);
  k.sphere('body', 0.12, 1, 0.8, 1, 0, 3.2, zN, 6, iron);
  for (const sx of [-1, 1]) {
    k.add('body', new THREE.CylinderGeometry(0.03, 0.05, 0.62, 6).rotateZ(-sx * 1.2).translate(sx * 0.29, 3.32, k.z(zN)), iron);
    lantern(k, sx * 0.58, 3.4, zN);
  }
}

function lampBayard(k: Kit): void {
  const iron = C.castIron;
  const zN = k.L / 2;
  k.cyl('body', 0.42, 0.45, 0.25, 'y', 0, 0.12, zN, 12, iron);
  k.sphere('body', 0.24, 1, 1.4, 1, 0, 0.55, zN, 10, iron);
  k.cyl('body', 0.05, 0.08, 2.4, 'y', 0, 1.95, zN, 8, iron);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    k.add('body', new THREE.TorusGeometry(0.16, 0.018, 4, 6, Math.PI * 0.8).rotateY(a).translate(Math.sin(a) * 0.1, 3.1, k.z(zN) + Math.cos(a) * 0.1), iron);
  }
  lantern(k, 0, 3.25, zN, 0.2);
}

function column(k: Kit): void {
  const zN = k.L / 2;
  const con = C.concrete;
  k.cyl('body', 0.08, 0.13, 7.2, 'y', 0, 3.6, zN, 8, con);
  // The swan neck: up, over and out towards the road (-z), the bowl lantern at its end.
  k.strut('body', zN, 7.1, zN - 0.5, 7.6, 0.06, 0.06, 0, con);
  k.strut('body', zN - 0.5, 7.6, zN - 1.2, 7.55, 0.05, 0.05, 0, con);
  k.sphere('body', 0.3, 1, 0.35, 1.4, 0, 7.48, zN - 1.35, 8, 0x5b6066);
  k.sphere('light', 0.26, 1, 0.3, 1.3, 0, 7.4, zN - 1.35, 8);
}

function belisha(k: Kit): void {
  const zN = k.L / 2;
  for (let i = 0; i < 8; i++) k.cyl('body', 0.05, 0.05, 0.3, 'y', 0, 0.15 + i * 0.3, zN, 6, i % 2 ? C.sign : C.castIron);
  k.sphere('amber', 0.17, 1, 1, 1, 0, 2.55, zN, 10);
}

function post(k: Kit, h: number, colour: number = C.castIron, banded = false): void {
  const zN = k.L / 2;
  if (banded && !k.far) for (let i = 0; i < Math.round(h / 0.3); i++) k.cyl('body', 0.04, 0.04, 0.3, 'y', 0, 0.15 + i * 0.3, zN, 6, i % 2 ? C.sign : C.castIron);
  else k.cyl('body', 0.04, 0.04, h, 'y', 0, h / 2, zN, 6, colour);
}

/** A triangle plate (point up) of side `s` at y, facing -z: red border, white field, a black symbol. */
function triangle(k: Kit, y: number, s: number, hollow: boolean): void {
  const zN = k.L / 2;
  const r = s / Math.sqrt(3);
  k.add('body', new THREE.CylinderGeometry(r, r, 0.03, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 + Math.PI / 6 + Math.PI / 3).translate(0, y, k.z(zN) - 0.05), C.signRed);
  if (!hollow) {
    k.add('body', new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.03, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 + Math.PI / 6 + Math.PI / 3).translate(0, y - 0.01, k.z(zN) - 0.06), C.sign);
    k.box('black', 0.06, s * 0.3, 0.02, 0, y - 0.03, zN - 0.08);
  } else {
    k.add('body', new THREE.CylinderGeometry(r * 0.66, r * 0.66, 0.03, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 + Math.PI / 6 + Math.PI / 3).translate(0, y - 0.01, k.z(zN) - 0.06), 0x8f958c);
  }
}

function signNew(k: Kit): void {
  post(k, 2.2, 0x7d8285);
  triangle(k, 2.0, 0.75, false);
  // A distance plate below: white with black characters.
  k.box('body', 0.5, 0.18, 0.02, 0, 1.55, k.L / 2 - 0.05, C.sign);
  k.box('black', 0.3, 0.06, 0.02, 0, 1.55, k.L / 2 - 0.065);
}

function signOld(k: Kit): void {
  // The pre-Worboys pattern: a red hollow triangle above a symbol plate on a black-and-white banded post.
  post(k, 2.4, C.castIron, true);
  triangle(k, 2.42, 0.55, true);
  k.box('body', 0.46, 0.46, 0.03, 0, 1.86, k.L / 2 - 0.05, C.sign);
  k.box('black', 0.08, 0.3, 0.02, 0, 1.86, k.L / 2 - 0.07);
  k.box('black', 0.26, 0.05, 0.02, 0, 1.94, k.L / 2 - 0.07);
  k.box('body', 0.5, 0.16, 0.03, 0, 1.5, k.L / 2 - 0.05, C.sign);
  k.box('black', 0.34, 0.06, 0.02, 0, 1.5, k.L / 2 - 0.07);
}

function fingerpost(k: Kit): void {
  const zN = k.L / 2;
  k.cyl('body', 0.06, 0.075, 2.7, 'y', 0, 1.35, zN, 8, C.sign);
  k.sphere('body', 0.08, 1, 1, 1, 0, 2.78, zN, 6, C.sign);
  const arms: [number, number][] = [[2.4, 0.4], [2.15, -1.2], [1.9, 2.3]];
  for (const [y, a] of arms) {
    const m = new THREE.Matrix4().makeRotationY(a).setPosition(0, y, k.z(zN));
    k.add('body', new THREE.BoxGeometry(0.85, 0.15, 0.03).translate(0.5, 0, 0).applyMatrix4(m), C.sign);
    if (!k.far) for (let i = 0; i < 6; i++) k.add('black', new THREE.BoxGeometry(0.06, 0.07, 0.036).translate(0.2 + i * 0.1, 0, 0).applyMatrix4(m));
  }
}

function busstop(k: Kit): void {
  const zN = k.L / 2;
  k.cyl('body', 0.04, 0.04, 2.6, 'y', 0, 1.3, zN, 6, C.green);
  // The flag: cream with green lettering (Tilling style, assumed); a timetable frame below.
  k.box('body', 0.03, 0.32, 0.46, 0, 2.38, zN - 0.25, 0xe6dcbc);
  if (!k.far) for (let i = 0; i < 7; i++) k.box('body', 0.036, 0.07, 0.04, 0, 2.38, zN - 0.43 + i * 0.06, C.green);
  k.box('body', 0.04, 0.42, 0.3, 0, 1.55, zN - 0.18, C.green);
  k.box('white', 0.045, 0.34, 0.24, 0, 1.55, zN - 0.18);
}

function bench(k: Kit): void {
  const zN = k.L / 2;
  for (const sx of [-1, 1]) {
    k.box('body', 0.06, 0.45, 0.42, sx * 0.85, 0.225, zN, C.green);
    k.strut('body', zN + 0.18, 0.45, zN + 0.26, 0.85, 0.06, 0.05, sx * 0.85, C.green);
  }
  for (let i = 0; i < 3; i++) k.box('body', 1.8, 0.035, 0.1, 0, 0.45, zN - 0.15 + i * 0.13, C.teak);
  for (let i = 0; i < 2; i++) k.box('body', 1.8, 0.09, 0.03, 0, 0.6 + i * 0.15, zN + 0.22 + i * 0.03, C.teak);
}

function bollard(k: Kit): void {
  const zN = k.L / 2;
  k.cyl('body', 0.12, 0.15, 0.8, 'y', 0, 0.4, zN, 10, C.castIron);
  k.sphere('body', 0.13, 1, 0.8, 1, 0, 0.82, zN, 8, C.castIron);
  k.cyl('body', 0.16, 0.16, 0.06, 'y', 0, 0.7, zN, 10, C.castIron);
}

function bin(k: Kit): void {
  const zN = k.L / 2;
  k.cyl('body', 0.04, 0.04, 1.1, 'y', 0, 0.55, zN, 6, C.green);
  k.add('body', new THREE.CylinderGeometry(0.22, 0.18, 0.5, k.far ? 6 : 10, 1, true).translate(0, 0.85, k.z(zN) - 0.24), C.green);
  k.cyl('body', 0.18, 0.18, 0.03, 'y', 0, 0.6, zN - 0.24, 8, C.green);
}

function pole(k: Kit): void {
  const zN = k.L / 2;
  k.cyl('body', 0.1, 0.13, 9, 'y', 0, 4.5, zN, 7, C.creosote);
  for (const y of [8.5, 7.9]) {
    k.box('body', 1.4, 0.09, 0.09, 0, y, zN, C.creosote);
    if (!k.far) for (const x of [-0.6, -0.3, 0.3, 0.6]) k.cyl('white', 0.03, 0.035, 0.1, 'y', x, y + 0.1, zN, 5);
  }
}

function placard(k: Kit): void {
  // A wire A-board: two frames leaning together; the bills are drawn by the placard sheet (placardSheet).
  const zN = k.L / 2;
  for (const sz of [-1, 1]) {
    k.strut('body', zN + sz * 0.02, 1.0, zN + sz * 0.26, 0.0, 0.62, 0.02, 0, C.castIron);
  }
}

const BUILD: Record<FurnitureId, (k: Kit) => void> = { k6, pillar, lampbox, lampFloat, lampBayard, column, belisha, signNew, signOld, fingerpost, busstop, bench, bollard, bin, pole, placard };

/** Footprint length (the Kit's L) used for centring: all furniture is built about its middle. */
const SIZE = 1;

/**
 * Gull Britannia: (things) 'draw' a piece as it is drawn (./furnitureDrawn.ts, for those a player walks up to; the
 * far form is the plain one), or 'solid' as the bake has always measured it (src/gull/view/heightCapture.ts): the plain
 * one below. The drawing keeps to the solid one's outline and heights (tests/gull/furnitureDrawn.test.ts).
 */
export type FurnitureForm = 'draw' | 'solid';

export function furnitureParts(id: FurnitureId, far = false, form: FurnitureForm = 'draw'): Part[] {
  const drawn = !far && form === 'draw' ? DRAWN[id] : undefined;
  if (drawn) return drawn();
  const k = new Kit(SIZE, 1, far);
  BUILD[id](k);
  return id === 'k6' && !far && form === 'draw' ? [...k.parts, ...kioskTrim()] : k.parts;
}

const cache = new Map<string, THREE.BufferGeometry>();

/** A piece of furniture merged into one geometry (vertex colours; aPaint 0), cached. */
export function furnitureGeometry(id: FurnitureId, far = false, form: FurnitureForm = 'draw'): THREE.BufferGeometry {
  const key = `${id}:${far ? 1 : 0}:${form}`;
  let g = cache.get(key);
  if (!g) {
    g = mergeParts(furnitureParts(id, far, form), true, form === 'draw' && !far);
    cache.set(key, g);
  }
  return g;
}

// ------------------------------------------------------------------ placards

/** The bills on the placards: the alternate June 1967, in the game's voice (written for the game). */
// Gull Britannia (agent agitprop): and the garrison kiosks' bills (src/render/dressing/texts.ts KIOSK_HEADLINES).
export const HEADLINES = ['GARRISON TEA RATION: STATEMENT', "MARSHAL'S HAT — LATEST", 'GULLS: COUNCIL "CONCERNED"', ...KIOSK_HEADLINES] as const;

/**
 * The two faces of a placard board's bill (0.56 × 0.82 m, leaning as the frame does), with UVs into the headline
 * atlas (one row per headline).
 */
export function placardSheet(headline: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const n = HEADLINES.length;
  for (const sz of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.56, 0.82);
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (n - 1 - headline + uv.getY(i)) / n);
    g.rotateY(sz < 0 ? Math.PI : 0);
    g.rotateX(sz * -0.25);
    g.translate(0, 0.52, sz * 0.14);
    parts.push(g);
  }
  const pos: number[] = [];
  const nor: number[] = [];
  const uvs: number[] = [];
  for (const g of parts) {
    const ng = g.toNonIndexed();
    const p = ng.getAttribute('position');
    const nn = ng.getAttribute('normal');
    const u = ng.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(nn.getX(i), nn.getY(i), nn.getZ(i));
      uvs.push(u.getX(i), u.getY(i));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return out;
}

/** The headline atlas: black capitals on newsprint, one bill per row (needs a DOM canvas; undefined without one). */
export function placardTexture(): THREE.Texture | undefined {
  if (typeof document === 'undefined') return undefined;
  const w = 256;
  const h = 384;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h * HEADLINES.length;
  const g = cv.getContext('2d');
  if (!g) return undefined;
  HEADLINES.forEach((text, i) => {
    const y0 = i * h;
    g.fillStyle = '#f2efe4';
    g.fillRect(0, y0, w, h);
    g.fillStyle = '#121212';
    g.fillRect(0, y0, w, 34);
    g.fillStyle = '#f2efe4';
    g.font = 'bold 22px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('LATEST NEWS', w / 2, y0 + 25);
    g.fillStyle = '#121212';
    // Gull Britannia: (signs) the type goes down until the longest word stands inside the bill and the lines on it: a
    // word was painted off both its edges.
    const words = text.split(' ');
    let lines: string[] = [];
    let px = 46;
    let fits = false;
    while (!fits && px > 16) {
      px -= 2;
      g.font = `bold ${px}px Impact, "Arial Narrow", sans-serif`;
      lines = [];
      for (const word of words) {
        const last = lines[lines.length - 1];
        const t = last === undefined ? word : `${last} ${word}`;
        if (last !== undefined && g.measureText(t).width <= w - 24) lines[lines.length - 1] = t;
        else lines.push(word);
      }
      fits = lines.every((l) => g.measureText(l).width <= w - 24) && lines.length * px * 1.18 <= h - 54;
    }
    const lh = px * 1.18;
    const top = y0 + 34 + (h - 34 - lines.length * lh) / 2 + lh * 0.8;
    lines.forEach((l, j) => g.fillText(l, w / 2, top + j * lh));
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
