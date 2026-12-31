/**
 * File 6's props (src/gull/game/m6.ts), drawn: the Commandant's wing at the College with its two lit offices, the
 * paperweight on the in-tray, the queue's rail on the Town Jetty, the last ferry (a 55 ft launch of 1967), Mr Pinhay's
 * winch under its lean-to, the boom across the harbour mouth on its floats, the winch key, the searchlight, and a
 * half moon with its path on the water.
 *
 * Round 4 of the art: the wing is red brick in Flemish bond over a rusticated ground floor of Portland stone, with
 * stone pilasters, window surrounds with keystones, a cornice and a balustraded parapet, as the College's own ranges
 * are. The searchlight is a lamp in a finned drum on a yoke, and a cone of light that stops where it meets the water,
 * with a lit patch there. The boom is a heavy chain on banded floats, each third float with a red lamp and a halo, so
 * that it reads across the dark mouth. The ferry is lofted, white over a dark hull, with her windows and her lights.
 *
 * Every prop's frame: −z ahead along its heading, +x to its right, y up from its `pos`. The pavilion's parts come from
 * the plan the game collides with (PAV_PLAN), the ferry's from FERRY; heights from the prop's `pos`.
 *
 * After dark the windows and lamps glow: `lit` (0 by day to 1 at night) comes from the view (MissionView.lampLight).
 */
import * as THREE from 'three';
import { PAV_BASE, PAV_CEIL, PAV_FLOOR, PAV_PLAN, PAV_ROOF } from '../game/m6';
import { FERRY } from '../game/m6route';
import type { Prop } from '../game/mission';
import { Mesher } from './props';
import { fadeSoft, fadeWhole } from '../../render/closeFade'; // handoff: (nearlens)
import { Atlas, cellGrid, hash, lifebelt, meshOf, paintedMaterial, quad, sagging, whiteTexel, letter } from './art4';
import { shared, sharedAll } from '../../render/dispose';
import { furnishOffices, glowOffices, layOffices, OFFICE_BOX, officeLight, officeMen, paintOffices } from './pavilionInside';
import { RIG_LAMP, MEN_LIGHT, setMenLight } from './rig';
import { lightAlong, lightRoom, roomMaterial, type Box } from './roomlight';

export const M6_PROPS = new Set(['pavilion', 'paperweight', 'jetty_rail', 'launch', 'winch', 'boom', 'winch_key', 'searchlight', 'moon']);

type P3 = readonly [number, number, number];

const C = {
  white: 0xffffff,
  stone: 0xd8d0bb,
  stoneDark: 0xb3ab96,
  brick: 0xffffff,
  slate: 0x4a4e55,
  lead: 0x6e7479,
  frame: 0xece7da,
  wood: 0x5a3d24,
  woodPale: 0x8a6a48,
  green: 0x2d4a37,
  brass: 0xb08a3a,
  paper: 0xf0ead8,
  china: 0xf4f1ea,
  hull: 0x1e2a33,
  boot: 0x7a2a20,
  paint: 0xe8e6de,
  deck: 0x8a7a62,
  iron: 0x2b2d30,
  rust: 0x5e3a26,
  float: 0x3a3e40,
  band: 0xe9e4d6,
  red: 0xa3261b,
  portrait: 0x8c7a5c,
};

// ------------------------------------------------------------------ paint

let ATLAS: Atlas | undefined;
function atlas(): Atlas {
  if (ATLAS) return ATLAS;
  // (interiors) The first 1024 square is as it was; the rest is the two offices' (pavilionInside.ts).
  const a = new Atlas(2048, 2048);
  // Brick, Flemish bond: a metre square, sixteen courses, headers and stretchers alternating, a little variation.
  a.region('brick', 0, 0, 256, 256, (c, w, h) => {
    c.fillStyle = '#d9d2c2';
    c.fillRect(0, 0, w, h);
    const course = h / 16;
    const s = w / 4.4;
    for (let r = 0; r < 16; r++) {
      let x = r % 2 ? -s * 0.75 : 0;
      for (let k = 0; x < w; k++) {
        const header = k % 2 === 1;
        const bw = header ? s / 2 : s;
        const v = 0.85 + 0.25 * hash(r * 31 + k * 7);
        const base = header ? [120, 40, 32] : [150, 52, 38];
        c.fillStyle = `rgb(${Math.round(base[0]! * v)},${Math.round(base[1]! * v)},${Math.round(base[2]! * v)})`;
        c.fillRect(x + 1, r * course + 1, bw - 2, course - 2);
        x += bw;
      }
    }
  });
  // Portland stone, rusticated: blocks with deep channels.
  a.region('rustic', 256, 0, 256, 256, (c, w, h) => {
    c.fillStyle = '#d6cfbb';
    c.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) {
      const off = r % 2 ? w / 4 : 0;
      for (let x = -off; x < w; x += w / 2) {
        const v = 0.92 + 0.12 * hash(r * 13 + x);
        c.fillStyle = `rgb(${Math.round(222 * v)},${Math.round(214 * v)},${Math.round(194 * v)})`;
        c.fillRect(x + 4, r * (h / 4) + 5, w / 2 - 8, h / 4 - 10);
      }
    }
    for (let i = 0; i < 200; i++) {
      c.fillStyle = 'rgba(90,85,70,0.12)';
      c.fillRect(hash(i) * w, hash(i + 1) * h, 2, 2);
    }
  });
  // A window seen from outside at night: frames, glazing bars, the room's warm glow behind (lit by the material).
  a.region('stoneplain', 512, 0, 128, 128, (c, w, h) => {
    c.fillStyle = '#dcd5c2';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      c.fillStyle = 'rgba(90,85,70,0.1)';
      c.fillRect(hash(i + 5) * w, hash(i + 9) * h, 2, 2);
    }
  });
  a.region('slate', 640, 0, 128, 128, (c, w, h) => {
    c.fillStyle = '#4a4e55';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(0, y, w, 1);
      for (let x = (y / 8) % 2 ? 0 : 8; x < w; x += 16) c.fillRect(x, y, 1, 8);
    }
  });
  a.region('name', 0, 256, 512, 48, (c, w, h) => letter(c, w, h, 'KINGSWEAR CASTLE', '#e8e6de', '#1e2a33', 'bold 32px Georgia, serif'));
  // A soft round light for the searchlight's patch and the floats' halos (alpha in the colour: drawn additively).
  // A black margin round the soft light and the moon's path, so that their mipmaps do not pick up the white texel.
  a.region('pad', 760, 0, 144, 144, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
  });
  a.region('pad2', 0, 312, 272, 528, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
  });
  a.region('soft', 768, 0, 128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  // The moon's path: broken streaks of light, denser near the middle, across the water.
  a.region('glitter', 0, 320, 256, 512, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const y = hash(i) * h;
      const spread = 0.12 + 0.88 * (y / h);
      const x = w / 2 + (hash(i + 77) - 0.5) * w * spread * (0.4 + 0.6 * hash(i + 99));
      const len = 3 + 14 * hash(i + 5) * (0.4 + y / h);
      const a2 = 0.25 + 0.75 * hash(i + 13);
      c.fillStyle = `rgba(255,255,255,${a2})`;
      c.fillRect(x - len / 2, y, len, 1 + Math.round(hash(i + 3) * (y / h) * 2));
    }
    // Fade at the near and far ends.
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0.85)');
    g.addColorStop(0.2, 'rgba(0,0,0,0)');
    g.addColorStop(0.9, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.9)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  paintOffices(a);
  whiteTexel(a.bleed());
  ATLAS = a;
  return a;
}

let MATS: ReturnType<typeof makeMats> | undefined;
function makeMats() {
  const tex = atlas().texture();
  if (tex) shared(tex);
  const M = (color: number, rough = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
  const soft = tex;
  return sharedAll({
    paint: paintedMaterial(tex, 0.82, 0.04),
    glass: M(0x8fa4ad, 0.15, { metalness: 0.3, emissive: 0xffc477, emissiveIntensity: 0, transparent: true, opacity: 0.55 }),
    window: M(0x2d3c46, 0.2, { emissive: 0xffc477, emissiveIntensity: 0 }),
    lights: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
    halo: new THREE.MeshBasicMaterial({ map: soft, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    beam: beamMaterial(),
    patch: new THREE.MeshBasicMaterial({ map: soft, color: 0xfff0cc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    // (latefiles) The light on the ground at a gap in the trees: seen over what stands in it, as a flood of light is.
    wash: new THREE.MeshBasicMaterial({ map: soft, color: 0xfff0cc, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }),
    glitter: new THREE.MeshBasicMaterial({ map: soft, color: 0xc8d6ec, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }),
    lampFace: new THREE.MeshBasicMaterial({ color: 0xfff6dc }),
    moon: new THREE.MeshBasicMaterial({ color: 0xf3efd8, fog: false, depthWrite: false }),
    moonDark: new THREE.MeshBasicMaterial({ color: 0x9aa3b4, fog: false, depthWrite: false, transparent: true, opacity: 0.25 }),
    iron: M(0x2b2d30, 0.5),
  });
}
const MAT = () => (MATS ??= makeMats());

/** Bright vertex colours for the unlit materials. */
function coloured(g: THREE.BufferGeometry, col: readonly [number, number, number]): THREE.BufferGeometry {
  const c = new Float32Array(g.getAttribute('position').count * 3);
  for (let i = 0; i < c.length; i += 3) c.set(col, i);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** A point between a0..a1 (along, ahead), c0..c1 (across, right), up from the prop's pos. */
const A = (a: number, c: number, h: number): P3 => [c, h, -a];

/**
 * A box between a0..a1, c0..c1, h0..h1, its faces tiled with a texture region `tile` metres square (so brick stays
 * brick-sized). Faces listed in `skip` (any of 'top', 'bottom', 'a0', 'a1', 'c0', 'c1') are left off.
 */
function tiled(m: Mesher, at: Atlas, region: string, tile: number, a0: number, a1: number, c0: number, c1: number, h0: number, h1: number, colour = C.white, skip: readonly string[] = []): void {
  const uv = (s0: number, s1: number, t0: number, t1: number) => [s0 / tile, t0 / tile, s1 / tile, t1 / tile] as const;
  const wrap = (s0: number, s1: number, t0: number, t1: number) => {
    const fs = Math.floor(s0 / tile + 1e-6) * tile;
    const ft = Math.floor(t0 / tile + 1e-6) * tile;
    const [u0, v0, u1, v1] = uv(s0 - fs, s1 - fs, t0 - ft, t1 - ft);
    return [u0, v0, u1, v1] as const;
  };
  // Breakpoints on the tile grid, so that no cell crosses a tile's edge.
  const grid = (x0: number, x1: number) => {
    const out = [x0];
    for (let x = Math.floor(x0 / tile + 1) * tile; x < x1 - 1e-4; x += tile) if (x > x0 + 1e-4) out.push(x);
    out.push(x1);
    return out;
  };
  const H = grid(h0, h1);
  if (!skip.includes('a1')) cellGrid(m, colour, grid(c0, c1), H, (c, h) => A(a1, c, h), [0, 0, -1], at, region, wrap);
  if (!skip.includes('a0')) cellGrid(m, colour, grid(c0, c1), H, (c, h) => A(a0, -c + c0 + c1, h), [0, 0, 1], at, region, wrap);
  if (!skip.includes('c1')) cellGrid(m, colour, grid(a0, a1), H, (a, h) => A(a0 + a1 - a, c1, h), [1, 0, 0], at, region, wrap);
  if (!skip.includes('c0')) cellGrid(m, colour, grid(a0, a1), H, (a, h) => A(a, c0, h), [-1, 0, 0], at, region, wrap);
  if (!skip.includes('top')) cellGrid(m, colour, grid(c0, c1), grid(a0, a1), (c, a) => A(a, c, h1), [0, 1, 0], at, region, wrap);
  if (!skip.includes('bottom')) quad(m, colour, A(a0, c0, h0), A(a0, c1, h0), A(a1, c1, h0), A(a1, c0, h0), [0, -1, 0]);
}

/** A plain box between a0..a1, c0..c1, h0..h1 (white texel, vertex colour). */
function span(m: Mesher, colour: number, a0: number, a1: number, c0: number, c1: number, h0: number, h1: number): void {
  m.box(colour, Math.max(c1 - c0, 0.01), Math.max(h1 - h0, 0.01), Math.max(a1 - a0, 0.01), (c0 + c1) / 2, (h0 + h1) / 2, -(a0 + a1) / 2);
}

// ------------------------------------------------------------------ the Commandant's wing

/** (interiors) The two offices as they are drawn: laid, lit and painted once for the page, and kept. */
let OFFICES: { geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial; along: THREE.Vector3[] } | undefined;
const IN_WORLD = new THREE.Matrix4();
function INSIDE(ins: Mesher): NonNullable<typeof OFFICES> {
  if (OFFICES) return OFFICES;
  const at = atlas();
  const small: Box[] = [];
  furnishOffices(ins, at, small);
  const glass = new Mesher();
  glowOffices(glass);
  const light = officeLight(small);
  const lit = lightRoom(layOffices(at), ins.build(), glass.build(), light, 13, 360);
  const material = roomMaterial(at.texture(), lit.sheet);
  material.name = 'm6-offices';
  OFFICES = { geometry: shared(lit.geometry), material: shared(material), along: lightAlong(light, MEN_LIGHT, officeMen) };
  return OFFICES;
}

function buildPavilion(g: THREE.Group): void {
  const T = MAT();
  const at = atlas();
  const ext = new Mesher();
  const ins = new Mesher();
  const L = PAV_PLAN;
  const F = PAV_FLOOR - PAV_BASE;
  const Cl = PAV_CEIL - PAV_BASE;
  const R = PAV_ROOF - PAV_BASE;
  const { a0, a1, c0, c1 } = L.body;
  const w = L.wall;
  // The ground floor: rusticated Portland stone on a plinth, under the terrace an arcade of dark openings.
  tiled(ext, at, 'rustic', 2.4, a0, a1, c0, c1, -1.5, F, C.white, ['top']);
  tiled(ext, at, 'rustic', 2.4, L.terrace.a0, L.terrace.a1, c0, c1, -1.5, F - 0.25, C.white, ['top', 'a0']);
  span(ext, C.stone, L.terrace.a0, L.terrace.a1 + 0.1, c0 - 0.05, c1 + 0.05, F - 0.25, F);
  for (let c = c0 + 1.25; c < c1 - 0.5; c += 2.5) {
    // An arched opening into the dark under the terrace.
    const sh = new THREE.Shape();
    sh.moveTo(c - 0.65, 0.2);
    sh.lineTo(c + 0.65, 0.2);
    sh.lineTo(c + 0.65, F - 1.0);
    sh.absarc(c, F - 1.0, 0.65, 0, Math.PI, false);
    sh.closePath();
    ext.add(new THREE.ShapeGeometry(sh, 10).rotateY(Math.PI).translate(2 * c, 0, -(L.terrace.a1 + 0.012)), 0x1d1a17);
    ext.add(new THREE.TorusGeometry(0.72, 0.07, 4, 12, Math.PI).translate(c, F - 1.0, -(L.terrace.a1 + 0.03)), C.stoneDark);
    span(ext, C.stoneDark, L.terrace.a1 + 0.02, L.terrace.a1 + 0.08, c - 0.12, c + 0.12, F - 0.4, F - 0.18);
  }
  // The balustrade: a stone rail on turned balusters, a pedestal every few metres, gaps at the ends for the steps.
  span(ext, C.stone, L.rail.a0, L.rail.a1, c0 + 0.6, c1 - 0.6, L.rail.top - PAV_BASE - 0.12, L.rail.top - PAV_BASE);
  span(ext, C.stone, L.rail.a0, L.rail.a1, c0 + 0.6, c1 - 0.6, F, F + 0.1);
  for (let c = c0 + 0.8; c < c1 - 0.6; c += 0.3) {
    const h = L.rail.top - PAV_BASE - 0.12 - F - 0.1;
    ext.add(new THREE.LatheGeometry([new THREE.Vector2(0.05, 0), new THREE.Vector2(0.07, h * 0.15), new THREE.Vector2(0.045, h * 0.45), new THREE.Vector2(0.08, h * 0.7), new THREE.Vector2(0.04, h * 0.92), new THREE.Vector2(0.06, h)], 6).translate(c, F + 0.1, -(L.rail.a0 + L.rail.a1) / 2), C.stone);
  }
  for (let c = c0 + 0.6; c <= c1 - 0.5; c += 3.7) span(ext, C.stone, L.rail.a0 - 0.05, L.rail.a1 + 0.05, c - 0.15, c + 0.15, F, L.rail.top - PAV_BASE + 0.08);
  // Steps down at each end.
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) span(ext, C.stoneDark, L.terrace.a0 + 0.2, L.terrace.a1 - 0.2, s > 0 ? c1 + k * 0.5 : c0 - (k + 1) * 0.5, s > 0 ? c1 + (k + 1) * 0.5 : c0 - k * 0.5, -1.5, F - (k + 1) * (F / 6));
  // The first floor: brick walls from the plan, the windows left open; stone dressings.
  const brick = (aa0: number, aa1: number, cc0: number, cc1: number, h0 = F, h1 = Cl, skip: string[] = []) => tiled(ext, at, 'brick', 1, aa0, aa1, cc0, cc1, h0, h1, C.white, skip);
  brick(a0, a0 + w, c0, c1);
  brick(a0, a1, c0, c0 + w);
  brick(a0, a1, c1 - w, c1);
  brick(a1 - w, a1, c0, L.window2.c0);
  brick(a1 - w, a1, L.window2.c1, L.window.c0);
  brick(a1 - w, a1, L.window.c1, c1);
  for (const win of [L.window, L.window2]) {
    brick(a1 - w, a1, win.c0, win.c1, F + 2.4, Cl);
    // The surround: stone jambs and a head with a keystone, a cornice over it; the sill.
    span(ext, C.stone, a1 - 0.02, a1 + 0.1, win.c0 - 0.22, win.c0, F, F + 2.55);
    span(ext, C.stone, a1 - 0.02, a1 + 0.1, win.c1, win.c1 + 0.22, F, F + 2.55);
    span(ext, C.stone, a1 - 0.02, a1 + 0.1, win.c0 - 0.22, win.c1 + 0.22, F + 2.4, F + 2.62);
    span(ext, C.stone, a1 + 0.08, a1 + 0.2, win.c0 - 0.35, win.c1 + 0.35, F + 2.62, F + 2.74);
    span(ext, C.stoneDark, a1 + 0.06, a1 + 0.14, (win.c0 + win.c1) / 2 - 0.13, (win.c0 + win.c1) / 2 + 0.13, F + 2.3, F + 2.66);
    span(ext, C.stone, a1 - 0.02, a1 + 0.14, win.c0 - 0.1, win.c1 + 0.1, F - 0.05, F + 0.04);
    // The French windows, open: each leaf swung back against the wall (frames in the paint, glass its own).
    for (const side of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(side < 0 ? win.c0 : win.c1, F + 1.2, -(a1 + 0.05));
      leaf.rotation.y = side < 0 ? -1.3 : 1.3;
      const lm = new Mesher();
      const x = side < 0 ? 0.39 : -0.39;
      for (const [bx, by, bw, bh] of [
        [x, 1.15, 0.78, 0.06],
        [x, -1.15, 0.78, 0.06],
        [x - 0.36, 0, 0.06, 2.35],
        [x + 0.36, 0, 0.06, 2.35],
        [x, 0.35, 0.72, 0.04],
        [x, -0.35, 0.72, 0.04],
        [x, 0, 0.04, 2.3],
      ] as const)
        lm.box(C.frame, bw, bh, 0.05, bx, by, 0);
      leaf.add(meshOf(lm.build(), T.paint, 'leaf'));
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.1, 0.02).translate(x, 0.05, 0), T.glass);
      leaf.add(glass);
      for (const o of leaf.children) fadeWhole(o as THREE.Mesh); // handoff: (nearlens) an open leaf before the lens
      g.add(leaf);
    }
  }
  // Pilasters of stone between the bays and at the corners; quoins up the sides; the cornice and the balustraded
  // parapet; the slate roof behind it.
  // (interiors) Between the bays: they were set out every 4 m from the corner, and two of them stood in the middle of
  // the French windows, which are open and which the gull flies through.
  const bays = [c0, -5.9, -2.1, 2.1, 5.9, c1];
  for (const c of bays) span(ext, C.stone, a1, a1 + 0.18, c - 0.25, c + 0.25, F, Cl);
  for (const cc of [c0, c1])
    for (let h = F; h < Cl - 0.1; h += 0.5) {
      const wide = Math.round((h - F) / 0.5) % 2 === 0;
      // (interiors) On the outside of the walls: each was one block through the building, and its end stood in the rooms.
      const [q0, q1] = [cc - (cc < 0 ? 0.03 : wide ? 0.45 : 0.25), cc + (cc < 0 ? (wide ? 0.45 : 0.25) : 0.03)];
      span(ext, C.stone, a1 - 0.02, a1 + 0.02, q0, q1, h, h + 0.44);
      span(ext, C.stone, a0 - 0.02, a0 + 0.02, q0, q1, h, h + 0.44);
      span(ext, C.stone, a0, a1, cc - 0.03, cc + 0.03, h, h + 0.44);
    }
  // (interiors) The string course: its top was over the offices' floor.
  span(ext, C.stone, a0 - 0.05, a1 + 0.05, c0 - 0.05, c1 + 0.05, F - 0.12, F);
  span(ext, C.stone, a1 - 0.02, a1 + 0.05, c0 - 0.05, c1 + 0.05, F, F + 0.02);
  span(ext, C.stone, a0 - 0.05, a0 + 0.02, c0 - 0.05, c1 + 0.05, F, F + 0.02);
  for (const cc of [c0, c1]) span(ext, C.stone, a0, a1, cc - 0.05 * (cc < 0 ? 1 : 0.4), cc + 0.05 * (cc < 0 ? 0.4 : 1), F, F + 0.02);
  span(ext, C.stone, a0 - 0.2, a1 + 0.25, c0 - 0.2, c1 + 0.2, Cl, Cl + 0.18);
  span(ext, C.stone, a0 - 0.28, a1 + 0.33, c0 - 0.28, c1 + 0.28, Cl + 0.18, R);
  span(ext, C.stoneDark, a0 - 0.1, a1 + 0.1, c0 - 0.1, c1 + 0.1, R, R + 0.12);
  // The parapet's balusters along the front and the ends, with a top rail and pedestals over the pilasters.
  const pr = R + 0.12;
  for (const [sa0, sa1, sc0, sc1, along] of [
    [a1 - 0.05, a1 + 0.1, c0, c1, false],
    [a0, a1, c0 - 0.05, c0 + 0.1, true],
    [a0, a1, c1 - 0.1, c1 + 0.05, true],
  ] as const) {
    span(ext, C.stone, sa0, sa1, sc0, sc1, pr + 0.55, pr + 0.66);
    const n = Math.floor(((along ? sa1 - sa0 : sc1 - sc0) - 0.2) / 0.28);
    for (let k = 0; k <= n; k++) {
      const t = 0.1 + k * 0.28;
      const ac = along ? [sa0 + t, (sc0 + sc1) / 2] : [(sa0 + sa1) / 2, sc0 + t];
      ext.post(C.stone, 0.05, 0.05, pr, pr + 0.55, ac[1]!, -ac[0]!, 6);
    }
  }
  for (const c of bays) span(ext, C.stone, a1 - 0.1, a1 + 0.15, c - 0.2, c + 0.2, pr, pr + 0.8);
  tiled(ext, at, 'slate', 1, a0 + 0.3, a1 - 0.3, c0 + 0.3, c1 - 0.3, pr, pr + 0.05, C.white, ['bottom', 'a0', 'a1', 'c0', 'c1']);
  // A flagstaff on the roof, and a light over each window outside (lit after dark: the lights mesh).
  ext.post(C.paint, 0.05, 0.035, pr, pr + 5, c0 + 1.2, -(a0 + 1), 6);
  // (interiors) Inside: the partition's thickness at its door; the flag; the rest is pavilionInside.ts's, lit by its own lamps.
  span(ins, 0x6b4527, L.door.a0 - 0.02, L.door.a0, -w, w, F, F + 2.1);
  span(ins, 0x6b4527, L.door.a1, L.door.a1 + 0.02, -w, w, F, F + 2.1);
  span(ins, 0x6b4527, L.door.a0, L.door.a1, -w, w, F + 2.1, F + 2.12);
  span(ins, 0x5a3820, L.door.a0, L.door.a1, -w, w, F, F + 0.014);
  span(ins, C.red, a0 + 0.62, a0 + 0.64, 7.4, 7.9, F + 1.5, F + 2.1);
  // Gull Britannia: (the lead) the flag's canton and device (render/occupationEnsigns.ts; the owner, 10 December
  // 2026: "Any Flag should be Russian with a Union Jack in the top left quadrant"): the hoist is at the pole.
  span(ins, 0x1c2f70, a0 + 0.616, a0 + 0.644, 7.4, 7.65, F + 1.8, F + 2.1);
  span(ins, 0xf2efe6, a0 + 0.613, a0 + 0.647, 7.4, 7.65, F + 1.91, F + 1.99);
  span(ins, 0xf2efe6, a0 + 0.613, a0 + 0.647, 7.49, 7.56, F + 1.8, F + 2.1);
  span(ins, C.red, a0 + 0.61, a0 + 0.65, 7.4, 7.65, F + 1.93, F + 1.97);
  span(ins, C.red, a0 + 0.61, a0 + 0.65, 7.508, 7.542, F + 1.8, F + 2.1);
  span(ins, 0xf2c14e, a0 + 0.616, a0 + 0.644, 7.72, 7.84, F + 1.6, F + 1.78);
  // (interiors) The brackets of the lamps over the windows: they were asked for after the wing was built, and never drawn.
  for (const win of [L.window, L.window2]) ext.rod(C.iron, 0.015, A(a1 - 0.05, (win.c0 + win.c1) / 2, F + 3.05), A(a1 + 0.35, (win.c0 + win.c1) / 2, F + 3.05), 4);
  g.add(meshOf(ext.build(), T.paint, 'wing'));
  const inside = INSIDE(ins);
  const im = meshOf(inside.geometry, inside.material, 'inside', false);
  im.receiveShadow = true;
  // handoff: (nearlens) what hangs, and the gramophone on its table (drawn, and no solid): thin before the lens (closeFade.ts). First the flag on its pole.
  const by = a1 - w;
  fadeSoft(im, [[7.24, 7.95, F - 0.05, F + 2.3, 3.2, 3.62], [5.6, 6.6, F - 0.05, F + 1.6, 2.95, 3.83], ...[L.window, L.window2].flatMap((v) => [v.c0 - 0.17, v.c1 + 0.17].map((c) => [c - 0.26, c + 0.26, F, F + 2.56, -(by + 0.02), -(by - 0.14)] as const))]);
  g.add(im);
  // The lamps over the windows: lit after dark (the lights mesh), and the panes of the outer windows.
  const lights = new Mesher();
  for (const win of [L.window, L.window2]) {
    lights.add(coloured(new THREE.CylinderGeometry(0.07, 0.11, 0.2, 8).translate((win.c0 + win.c1) / 2, F + 2.95, -(a1 + 0.35)), [3, 2.7, 2.1]), null);
  }
  const lm = meshOf(lights.build(), T.lights, 'outerLamps', false);
  g.add(lm);
}

// ------------------------------------------------------------------ small things

function buildPaperweight(g: THREE.Group): void {
  const T = MAT();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), T.glass);
  g.add(dome);
  const m = new Mesher();
  m.post(C.brass, 0.062, 0.062, 0, 0.012, 0, 0, 16);
  m.add(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.5, 1).translate(0, 0.012, 0), 0x2a6a8a);
  g.add(meshOf(m.build(), T.paint, 'base'));
}

function buildRail(g: THREE.Group, p: Prop): void {
  const len = (p.data?.['len'] as number) ?? 10;
  const m = new Mesher();
  for (let z = -len / 2; z <= len / 2 + 0.01; z += 1.75) {
    m.post(C.paint, 0.045, 0.04, 0, 1.0, 0, z, 8);
    m.add(new THREE.SphereGeometry(0.06, 8, 6).translate(0, 1.0, z), C.paint);
  }
  m.rod(C.paint, 0.035, [0, 1.0, -len / 2], [0, 1.0, len / 2], 6);
  m.rod(C.paint, 0.025, [0, 0.55, -len / 2], [0, 0.55, len / 2], 6);
  g.add(meshOf(m.build(), MAT().paint, 'rail'));
}

function buildKey(g: THREE.Group): void {
  // Key thirty-one: an iron key the length of a forearm, a ring bow, a heavy bit; a brass tag on a string.
  const m = new Mesher();
  m.add(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6).rotateX(Math.PI / 2).translate(0, 0.02, 0), C.iron);
  m.add(new THREE.TorusGeometry(0.035, 0.009, 5, 12).rotateX(Math.PI / 2).translate(0, 0.02, 0.13), C.iron);
  m.box(C.iron, 0.012, 0.05, 0.04, 0, 0.0, -0.1);
  m.box(C.iron, 0.012, 0.03, 0.015, 0, -0.012, -0.075);
  m.box(C.brass, 0.03, 0.004, 0.02, 0.03, 0.02, 0.18);
  g.add(meshOf(m.build(), MAT().paint, 'key'));
}

/** Mr Pinhay's winch: iron cheeks on a timber bed, a drum with the chain on it, a crank; a lean-to over it. */
function buildWinch(g: THREE.Group): void {
  const T = MAT();
  const m = new Mesher();
  m.box(C.wood, 1.4, 0.15, 1.0, 0, 0.08, 0);
  for (const x of [-0.55, 0.55]) {
    m.box(C.iron, 0.08, 0.95, 0.7, x, 0.6, 0);
    m.add(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12).rotateZ(Math.PI / 2).translate(x, 0.75, 0), C.iron);
  }
  // A pawl and a ratchet wheel, a brake band, the chain leading off the drum and down towards the water.
  m.add(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16).rotateZ(Math.PI / 2).translate(-0.45, 0.75, 0), C.iron);
  m.rod(C.iron, 0.025, [-0.62, 1.05, -0.2], [-0.5, 0.95, -0.05], 5);
  sagging(m, C.rust, 0.04, [0, 0.55, 0.3], [0, -0.1, 2.6], 0.15, 6, 5);
  // The lean-to: a back wall of stone, two posts, a slate roof sloping off, a lantern hook.
  m.box(0x8c8678, 2.6, 2.4, 0.3, 0, 1.2, 1.3);
  for (const x of [-1.2, 1.2]) m.box(C.wood, 0.14, 2.1, 0.14, x, 1.05, -0.9);
  m.add(new THREE.BoxGeometry(2.8, 0.08, 2.6).rotateX(-0.22).translate(0, 2.3, 0.2), C.slate);
  m.box(C.wood, 2.6, 0.14, 0.14, 0, 2.1, -0.9);
  g.add(meshOf(m.build(), T.paint, 'winch'));
  const drum = new THREE.Group();
  drum.name = 'drum';
  drum.position.set(0, 0.75, 0);
  const dm = new Mesher();
  dm.add(new THREE.CylinderGeometry(0.25, 0.25, 1.0, 16).rotateZ(Math.PI / 2), C.rust);
  for (let k = -3; k <= 3; k++) dm.add(new THREE.TorusGeometry(0.27, 0.03, 4, 14).rotateY(Math.PI / 2).translate(k * 0.12, 0, 0), C.iron);
  dm.box(C.iron, 0.05, 0.5, 0.05, 0.68, 0.22, 0);
  dm.box(C.wood, 0.25, 0.05, 0.05, 0.8, 0.46, 0);
  drum.add(meshOf(dm.build(), T.paint, 'drum-body'));
  g.add(drum);
}

/**
 * The boom: a heavy chain on a row of iron floats, from the castle's foot across the mouth. `up` 0 lies on the bottom.
 * The floats are dark with a broad white band, every third carries a red lamp with a halo, so that the line of them
 * reads across the dark water from the castle and from the river.
 */
function buildBoom(g: THREE.Group, p: Prop): void {
  const T = MAT();
  const len = (p.data?.['len'] as number) ?? 200;
  const chain = new THREE.Group();
  chain.name = 'chain';
  const m = new Mesher();
  const lights = new Mesher();
  const halos = new Mesher();
  const n = Math.round(len / 6);
  for (let i = 0; i <= n; i++) {
    const z = -len / 2 + (len * i) / n;
    // A barrel float lying across the line, ends rounded, a band round its middle; a ring on top for the chain.
    m.add(new THREE.CapsuleGeometry(0.5, 1.0, 4, 10).rotateZ(Math.PI / 2).translate(0, 0.1, z), C.float);
    m.add(new THREE.CylinderGeometry(0.515, 0.515, 0.45, 12).rotateZ(Math.PI / 2).translate(0, 0.1, z), C.band);
    m.box(C.rust, 0.15, 0.35, 0.15, 0, 0.62, z);
    m.add(new THREE.TorusGeometry(0.12, 0.03, 4, 8).translate(0, 0.82, z), C.iron);
    if (i % 3 === 0) {
      m.post(C.iron, 0.03, 0.03, 0.6, 1.4, 0.3, z, 5);
      lights.add(coloured(new THREE.SphereGeometry(0.09, 8, 6).translate(0.3, 1.48, z), [3, 0.5, 0.3]), null);
      // A halo: three crossed quads so that it shows from any side.
      for (const r of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
        const q = new THREE.PlaneGeometry(1.6, 1.6).rotateY(r).translate(0.3, 1.48, z);
        const uv = q.getAttribute('uv');
        for (let k = 0; k < uv.count; k++) {
          const [u, v] = atlas().uv('soft', uv.getX(k), uv.getY(k));
          uv.setXY(k, u, v);
        }
        halos.add(coloured(q, [0.9, 0.22, 0.12]), null, undefined, { uv: 'own' });
      }
    }
  }
  // The chain: big links sagging between the floats, alternate links turned.
  const links = Math.round(len / 0.5);
  for (let i = 0; i < links; i++) {
    const z = -len / 2 + (len * (i + 0.5)) / links;
    const ph = ((len * (i + 0.5)) / links / 6) % 1;
    const sag = 0.55 - Math.sin(Math.PI * ph) * 0.55;
    m.add(new THREE.TorusGeometry(0.16, 0.05, 4, 8).scale(1, 1.7, 1).rotateX(Math.PI / 2).rotateZ(i % 2 ? Math.PI / 2 : 0).translate(0, sag, z), C.rust);
  }
  chain.add(meshOf(m.build(), T.paint, 'boom'));
  chain.add(meshOf(lights.build(), T.lights, 'boom-lamps', false));
  const hm = meshOf(halos.build(), T.halo, 'boom-halos', false);
  hm.renderOrder = 7;
  chain.add(hm);
  g.add(chain);
}

/** The launch, as she was on the passenger ferry in 1967: a lofted dark hull, white upperworks, her windows and lights. */
function buildLaunch(g: THREE.Group, p: Prop): void {
  const T = MAT();
  const F = FERRY;
  const L = F.halfLen;
  const B = F.halfBeam;
  const deck = F.deck;
  const m = new Mesher();
  const lights = new Mesher();
  const halos = new Mesher();
  // The hull: sections from a fine bow to a broad counter stern, with sheer; a red boot-top, a white sheer strake.
  const N = 20;
  const sec = (t: number) => {
    // t 0 at the stern, 1 at the bow. Half-breadth and the sheer's height above the water.
    const bw = t < 0.75 ? B * (0.82 + 0.18 * Math.sin((t / 0.75) * (Math.PI / 2))) : B * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.75) / 0.25, 2)));
    const sheer = deck + 0.25 + 0.35 * Math.pow(t, 3);
    return { bw: Math.max(0.03, bw), sheer };
  };
  for (let i = 0; i < N; i++) {
    const t0 = i / N;
    const t1 = (i + 1) / N;
    const z0 = L - t0 * 2 * L;
    const z1 = L - t1 * 2 * L;
    const s0 = sec(t0);
    const s1 = sec(t1);
    for (const s of [-1, 1]) {
      const band = (y0a: number, y0b: number, y1a: number, y1b: number, k0: number, k1: number, col: number) =>
        quad(m, col, [s * s0.bw * k0, y0a, z0], [s * s1.bw * k0, y1a, z1], [s * s1.bw * k1, y1b, z1], [s * s0.bw * k1, y0b, z0], [s, 0, 0]);
      band(-0.8, -0.05, -0.8, -0.05, 0.7, 0.97, C.boot);
      band(-0.05, s0.sheer - 0.18, -0.05, s1.sheer - 0.18, 0.97, 1, C.hull);
      band(s0.sheer - 0.18, s0.sheer, s1.sheer - 0.18, s1.sheer, 1, 1, C.paint);
    }
    quad(m, C.deck, [-s0.bw + 0.12, deck, z0], [s0.bw - 0.12, deck, z0], [s1.bw - 0.12, deck, z1], [-s1.bw + 0.12, deck, z1], [0, 1, 0]);
  }
  quad(m, C.hull, [-sec(0).bw, -0.8, L], [sec(0).bw, -0.8, L], [sec(0).bw, sec(0).sheer, L], [-sec(0).bw, sec(0).sheer, L], [0, 0, 1]);
  // The saloon: white sides, a row of windows (lit after dark: the window material), a varnished roof.
  const S = F.saloon;
  span(m, C.paint, S.x0, S.x1, -S.c, S.c, deck, S.top - 0.1);
  span(m, C.woodPale, S.x0 - 0.05, S.x1 + 0.05, -S.c - 0.05, S.c + 0.05, S.top - 0.1, S.top);
  const windows = new Mesher();
  for (const side of [-1, 1]) for (let x = S.x0 + 0.6; x < S.x1 - 0.3; x += 1.05) span(windows, 0xffffff, x, x + 0.7, side * S.c - 0.02, side * S.c + 0.02, deck + 0.75, deck + 1.25);
  // The wheelhouse: glazed round three sides, the skipper's lamp, a mast with the masthead light.
  const Wh = F.wheelhouse;
  span(m, C.paint, Wh.x0, Wh.x1, -Wh.c, Wh.c, deck, deck + 1.0);
  for (const [a0, a1, c0, c1] of [
    [Wh.x1 - 0.04, Wh.x1, -Wh.c, Wh.c],
    [Wh.x0, Wh.x1, -Wh.c, -Wh.c + 0.04],
    [Wh.x0, Wh.x1, Wh.c - 0.04, Wh.c],
  ] as const)
    span(windows, 0xffffff, a0, a1, c0, c1, deck + 1.0, Wh.top - 0.15);
  for (const c of [-Wh.c, Wh.c]) span(m, C.paint, Wh.x1 - 0.06, Wh.x1, c - 0.04, c + 0.04, deck + 1.0, Wh.top - 0.15);
  span(m, C.paint, Wh.x0 - 0.05, Wh.x1 + 0.08, -Wh.c - 0.06, Wh.c + 0.06, Wh.top - 0.15, Wh.top);
  // The rail round the open well forward, lifebelts on the saloon.
  for (const side of [-1, 1]) {
    for (let x = Wh.x1 + 0.3; x <= L - 1.4; x += 1.1) span(m, C.paint, x - 0.03, x + 0.03, side * B * 0.92 - 0.06, side * B * 0.92, deck, deck + F.rail);
    span(m, C.paint, Wh.x1 + 0.3, L - 1.4, side * B * 0.92 - 0.07, side * B * 0.92, deck + F.rail - 0.05, deck + F.rail);
    lifebelt(m, A(-3.5, side * (S.c + 0.06), deck + 0.75), side * (Math.PI / 2), 0.28);
  }
  // (farewell) A rail round her counter, aft of the saloon: where an old lady stands on the last ferry. Drawing only.
  const aftB = sec(0).bw - 0.1;
  span(m, C.wood, -L + 0.08, -L + 0.13, -aftB, aftB, deck + 0.8, deck + 0.85);
  for (const side of [-1, 1]) span(m, C.wood, -L + 0.08, S.x0, side * aftB - 0.025, side * aftB + 0.025, deck + 0.8, deck + 0.85);
  for (const c of [-aftB, 0, aftB]) span(m, C.wood, -L + 0.08, -L + 0.13, c - 0.025, c + 0.025, deck, deck + 0.8);
  // Her lights: white masthead, red to port and green to starboard on the wheelhouse, a white stern light; halos.
  span(m, C.wood, Wh.x0 + 0.4, Wh.x0 + 0.5, -0.05, 0.05, Wh.top, Wh.top + 1.6);
  const lamp = (at: P3, col: readonly [number, number, number], halo: number) => {
    lights.add(coloured(new THREE.SphereGeometry(0.08, 8, 6).translate(at[0], at[1], at[2]), col), null);
    for (const r of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
      const q = new THREE.PlaneGeometry(halo, halo).rotateY(r).translate(at[0], at[1], at[2]);
      const uv = q.getAttribute('uv');
      for (let k = 0; k < uv.count; k++) {
        const [u, v] = atlas().uv('soft', uv.getX(k), uv.getY(k));
        uv.setXY(k, u, v);
      }
      halos.add(coloured(q, [col[0] * 0.3, col[1] * 0.3, col[2] * 0.3]), null, undefined, { uv: 'own' });
    }
  };
  lamp(A(Wh.x0 + 0.45, 0, Wh.top + 1.65), [3, 3, 2.7], 1.4);
  lamp(A(Wh.x0 + 0.5, -Wh.c - 0.06, Wh.top - 0.35), [3, 0.3, 0.25], 1.0);
  lamp(A(Wh.x0 + 0.5, Wh.c + 0.06, Wh.top - 0.35), [0.3, 3, 0.9], 1.0);
  lamp(A(-L + 0.2, 0, sec(0).sheer + 0.3), [3, 3, 2.7], 1.0);
  // Her name on the saloon's sides, under the lifebelt (signs: it hung over the middle letters).
  const name = String(p.data?.['name'] ?? '');
  if (name)
    for (const side of [-1, 1]) {
      const x = side * (S.c + 0.02);
      const z0 = side > 0 ? (S.x1 + S.x0) / 2 * -1 + 1.7 : (S.x1 + S.x0) / 2 * -1 - 1.7;
      const z1 = side > 0 ? z0 - 3.4 : z0 + 3.4;
      quad(m, C.white, [x, deck + 0.17, z0], [x, deck + 0.17, z1], [x, deck + 0.47, z1], [x, deck + 0.47, z0], [side, 0, 0], atlas(), 'name');
    }
  g.add(meshOf(m.build(), T.paint, 'launch'));
  g.add(meshOf(windows.build(), T.window, 'windows'));
  g.add(meshOf(lights.build(), T.lights, 'lights', false));
  const hm = meshOf(halos.build(), T.halo, 'halos', false);
  hm.renderOrder = 7;
  g.add(hm);
}

// ------------------------------------------------------------------ the searchlight

/** Rays round the beam's edge. */
const RAYS = 20;
const BEAM_VERTS = RAYS * 3;
/** The beam, for its shader: the tangents of its half angles across and up, how far it goes (m), its pitch (rad). */
const BEAM = { uBeam: { value: new THREE.Vector4(0.035, 0.035, 260, 0) } };

/**
 * (proof3) The shaft's light, worked in the pixel: how near the look through it passes to the beam's middle, as a share of
 * the beam's width there. So it is strongest along its middle and comes to nothing at its edge, as a lit volume does. It
 * was four cones one inside the other, an even sheet of light each, and stood in the sky as flat strips with ruled edges.
 * One skin is drawn, the far one, so a lens inside the beam sees it too. Faint enough at a distance to see the far bank
 * through. Not tone mapped: Smooth and Balanced add it to a picture already finished, so `lit` is a share of white as it is
 * seen, and is turned to light at the end.
 */
function beamMaterial(): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false, toneMapped: false });
  m.name = 'searchlight-beam';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, BEAM);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBeamAt;\nvarying vec3 vBeamEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBeamAt = position;\nvBeamEye = transpose( mat3( modelMatrix ) ) * ( cameraPosition - modelMatrix[ 3 ].xyz );');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
uniform vec4 uBeam;
varying vec3 vBeamAt;
varying vec3 vBeamEye;
// In the beam's own frame: across and up it in half widths a metre out, and how far along it (m).
vec3 beamFrame( vec3 p ) {
	float c = cos( uBeam.w );
	float s = sin( uBeam.w );
	return vec3( p.x / uBeam.x, ( p.y * c + p.z * s ) / uBeam.y, p.y * s - p.z * c );
}`,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `vec3 eye = beamFrame( vBeamEye );
	vec3 look = beamFrame( vBeamAt ) - eye;
	vec3 near = eye + look * clamp( - dot( eye.xy, look.xy ) / max( dot( look.xy, look.xy ), 1e-6 ), 0.0, 1.0 );
	float q = length( near.xy ) / ( 0.97 * max( near.z, 0.3 ) );
	float skirt = max( 1.0 - q * q, 0.0 );
	float lit = 0.34 * skirt + 0.55 * skirt * exp( - 16.0 * q * q );
	lit *= ( 1.0 - smoothstep( 0.6, 1.0, near.z / uBeam.z ) ) / ( 1.0 + near.z / 120.0 );
	diffuseColor.rgb = vec3( 1.0, 0.96, 0.85 ) * pow( lit, 2.2 );`,
      );
  };
  m.customProgramCacheKey = () => 'searchlight-beam';
  return m;
}

/**
 * The searchlight: on a pedestal at the front of S-197's bridge, a finned drum on a yoke, its glass glowing when it is
 * on; a cone of light from it that stops where it meets the water (each ray is cut at the surface); and a soft lit patch where it lands. The prop's own frame turns with the beam's yaw (set by the view); the drum
 * and the cone tilt with its pitch. Rewritten in place each frame: nothing allocated.
 */
function buildBeam(g: THREE.Group): void {
  const T = MAT();
  // The pedestal and yoke (turn with the prop), and the drum (tilts).
  const fix = new Mesher();
  fix.post(C.iron, 0.12, 0.09, -1.7, -0.45, 0, 0, 10);
  fix.post(C.iron, 0.28, 0.28, -0.5, -0.4, 0, 0, 14);
  for (const s of [-1, 1]) {
    fix.box(C.iron, 0.06, 0.55, 0.12, s * 0.45, -0.15, 0);
    fix.add(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 8).rotateZ(Math.PI / 2).translate(s * 0.42, 0, 0), C.iron);
  }
  fix.box(C.iron, 0.96, 0.06, 0.12, 0, -0.42, 0);
  g.add(meshOf(fix.build(), T.paint, 'yoke'));
  const drum = new THREE.Group();
  drum.name = 'drum';
  const dm = new Mesher();
  dm.add(new THREE.CylinderGeometry(0.36, 0.33, 0.62, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.05), 0x3a3d40);
  for (let k = 0; k < 5; k++) dm.add(new THREE.TorusGeometry(0.355, 0.02, 3, 16).translate(0, 0, 0.3 - k * 0.1), 0x2a2c2e);
  dm.add(new THREE.CircleGeometry(0.34, 16).translate(0, 0, 0.36), 0x2a2c2e);
  dm.add(new THREE.TorusGeometry(0.34, 0.04, 4, 18).translate(0, 0, -0.26), 0x8a8c88);
  dm.box(0x3a3d40, 0.4, 0.05, 0.3, 0, 0.36, -0.15);
  dm.add(new THREE.CylinderGeometry(0.08, 0.1, 0.2, 8).translate(0, 0.42, 0.1), 0x2a2c2e);
  drum.add(meshOf(dm.build(), T.paint, 'drum-body'));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.31, 18).rotateY(Math.PI).translate(0, 0, -0.27), T.lampFace);
  face.name = 'face';
  drum.add(face);
  g.add(drum);
  // The cone: apex and rim vertices, rewritten each frame.
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BEAM_VERTS * 3), 3));
  const cone = new THREE.Mesh(geo, T.beam);
  cone.name = 'cone';
  cone.frustumCulled = false;
  cone.renderOrder = 6;
  g.add(cone);
  // The lit patch on the water, and the glow round the glass.
  const patch = new THREE.Mesh(atlas().mapInto(new THREE.PlaneGeometry(1, 1), 'soft').rotateX(-Math.PI / 2), T.patch);
  patch.name = 'patch';
  patch.renderOrder = 6;
  patch.frustumCulled = false;
  g.add(patch);
  const glow = new THREE.Mesh(atlas().mapInto(new THREE.PlaneGeometry(2.6, 2.6), 'soft'), T.patch);
  glow.name = 'glow';
  glow.renderOrder = 7;
  g.add(glow);
  // (latefiles) Where the light falls at the gap Mrs Wimbush waits at (Mission6.gapWash).
  const wash = new THREE.Mesh(atlas().mapInto(new THREE.PlaneGeometry(WASH.w, WASH.h), 'soft'), T.wash);
  wash.name = 'wash';
  wash.renderOrder = 7;
  wash.frustumCulled = false;
  wash.visible = false;
  g.add(wash);
}

let BP: Float32Array = new Float32Array(0);
let BK = 0;
function putBeam(x: number, y: number, z: number): void {
  BP[BK] = x;
  BP[BK + 1] = y;
  BP[BK + 2] = z;
  BK += 3;
}
const UPY = new THREE.Vector3(0, 1, 0);
const DIR = new THREE.Vector3();
const HIT = new THREE.Vector3();
const EUL = new THREE.Euler();
const QQ = new THREE.Quaternion();

/** (latefiles) The light at the gap: its width and height (m), and its strength at the brightest. */
const WASH = { w: 34, h: 16, opacity: 0.5 } as const;

/** (latefiles) The wash of light swept across the gap, square to the camera, at the gap's distance along the beam. */
function syncWash(o: THREE.Object3D, d: Record<string, unknown>, camera: THREE.Camera): void {
  const m = o.getObjectByName('wash') as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | undefined;
  if (!m) return;
  const w = d['wash'] as { d: number; up: number; a: number } | undefined;
  m.visible = !!w && !!d['on'];
  if (!w || !m.visible) return;
  m.position.set(0, w.up, -w.d);
  o.getWorldQuaternion(QQ).invert();
  m.quaternion.copy(QQ).multiply(camera.quaternion);
  m.material.opacity = WASH.opacity * w.a;
}

/** Point the drum and rebuild the cone, cut at the water; place the patch where the middle of it lands. */
function syncBeam(o: THREE.Object3D, d: Record<string, unknown>, camera: THREE.Camera): void {
  const on = !!d['on'];
  const pitch = (d['pitch'] as number) ?? 0;
  const lo = (d['lo'] as number) ?? pitch - 0.035;
  const hi = (d['hi'] as number) ?? pitch + 0.035;
  const len = Math.min(260, (d['len'] as number) ?? 600);
  const half = (d['half'] as number) ?? 0.035;
  const drum = o.getObjectByName('drum');
  const mid = (lo + hi) / 2;
  const vhalf = Math.max(0.012, (hi - lo) / 2);
  if (drum) drum.rotation.set(on ? mid : pitch, 0, 0);
  const face = o.getObjectByName('face');
  if (face) face.visible = on;
  const cone = o.getObjectByName('cone') as THREE.Mesh | undefined;
  const patch = o.getObjectByName('patch');
  const glow = o.getObjectByName('glow');
  if (glow) {
    glow.visible = on;
    if (on) {
      // Facing the camera from the glass.
      glow.position.set(0, Math.sin(mid) * 0.3, -Math.cos(mid) * 0.3);
      o.getWorldQuaternion(QQ).invert();
      glow.quaternion.copy(QQ).multiply(camera.quaternion);
    }
  }
  if (!cone || !patch) return;
  cone.visible = on;
  patch.visible = false;
  if (!on) return;
  // The lamp's height above the water: the prop sits at the lamp, and the water is at scene height 0.
  const lampY = Math.max(0.5, o.position.y);
  const pos = (cone.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
  EUL.set(mid, 0, 0, 'YXZ');
  BP = pos;
  BK = 0;
  const put = putBeam;
  let hits = 0;
  let minZ = 0;
  let maxZ = -1e9;
  let maxX = 0;
  let px = 0;
  let py = 0;
  let pz = 0;
  for (let i = 0; i <= RAYS; i++) {
    const th = (i / RAYS) * Math.PI * 2;
    DIR.set(Math.tan(half) * Math.cos(th), Math.tan(vhalf) * Math.sin(th), -1).normalize().applyEuler(EUL);
    // Cut at the water.
    let t = len;
    if (DIR.y < -1e-3) t = Math.min(len, lampY / -DIR.y);
    HIT.copy(DIR).multiplyScalar(t);
    if (t < len) {
      hits++;
      minZ = Math.min(minZ, HIT.z);
      maxZ = Math.max(maxZ, HIT.z);
      maxX = Math.max(maxX, Math.abs(HIT.x));
    }
    if (i > 0 && BK + 9 <= pos.length) {
      put(0, 0, 0);
      put(px, py, pz);
      put(HIT.x, HIT.y, HIT.z);
    }
    px = HIT.x;
    py = HIT.y;
    pz = HIT.z;
  }
  BEAM.uBeam.value.set(Math.tan(half), Math.tan(vhalf), 260, mid);
  while (BK < pos.length) put(0, 0, 0);
  cone.geometry.getAttribute('position').needsUpdate = true;
  // The patch: over the rays that reached the water, a little larger, brighter the nearer.
  if (hits > RAYS / 3) {
    patch.visible = true;
    const zc = (minZ + maxZ) / 2;
    patch.position.set(0, -lampY + 0.06, zc);
    patch.scale.set(Math.max(1.5, maxX * 2.6), 1, Math.max(2, (maxZ - minZ) * 1.3));
    const near = Math.max(0.25, Math.min(1, 40 / Math.max(1, -zc)));
    (patch as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.opacity = 0.75 * near;
  }
}

// ------------------------------------------------------------------ the moon

function buildMoon(g: THREE.Group): void {
  const T = MAT();
  // A half moon: a lit disc and its dark half, very large and very far.
  const lit = new THREE.Mesh(new THREE.CircleGeometry(16, 32, -Math.PI / 2, Math.PI), T.moon);
  lit.renderOrder = -1;
  g.add(lit);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(16, 32, Math.PI / 2, Math.PI), T.moonDark);
  dark.renderOrder = -1;
  g.add(dark);
  // Its path on the water: a long strip of glitter from near the camera towards the moon (placed each frame).
  const path = new THREE.Mesh(atlas().mapInto(new THREE.PlaneGeometry(1, 1), 'glitter').rotateX(-Math.PI / 2).translate(0, 0, -0.5), T.glitter);
  path.name = 'moonpath';
  path.renderOrder = 5;
  path.frustumCulled = false;
  g.add(path);
}

const MW = new THREE.Matrix4();
const MP = new THREE.Matrix4();
const MV = new THREE.Vector3();
const MS = new THREE.Vector3();
let shimmer = 0;

/** The moon faces the camera; its path lies on the water between the camera and it (in the world), shimmering. */
function syncMoon(o: THREE.Object3D, camera: THREE.Camera, lit: number, dt: number): void {
  o.lookAt(camera.position);
  const path = o.getObjectByName('moonpath') as THREE.Mesh | undefined;
  if (!path) return;
  const mat = path.material as THREE.MeshBasicMaterial;
  mat.opacity = 0.55 * lit;
  path.visible = lit > 0.05 && camera.position.y < 400;
  if (!path.visible) return;
  // The path's frame in the world: at the camera's foot on the water, turned towards the moon's bearing.
  o.updateMatrixWorld(true);
  const yaw = Math.atan2(o.position.x - camera.position.x, o.position.z - camera.position.z);
  shimmer = (shimmer + dt * 0.03) % 1;
  const near = 6;
  const far = 600 + camera.position.y * 4;
  MS.set(Math.max(30, far * 0.16), 1, far - near);
  MV.set(camera.position.x + Math.sin(yaw) * near, 0.08, camera.position.z + Math.cos(yaw) * near);
  QQ.setFromAxisAngle(UPY, yaw + Math.PI);
  MW.compose(MV, QQ, MS);
  // The mesh is a child of the moon: its local matrix is the moon's inverse times the world placement.
  MP.copy(o.matrixWorld).invert().multiply(MW);
  MP.decompose(path.position, path.quaternion, path.scale);
  if (mat.map) mat.map.offset.set(0, 0);
  void shimmer;
}

export function buildM6Prop(p: Prop): THREE.Group {
  const g = new THREE.Group();
  switch (p.kind) {
    case 'pavilion':
      buildPavilion(g);
      break;
    case 'paperweight':
      buildPaperweight(g);
      break;
    case 'jetty_rail':
      buildRail(g, p);
      break;
    case 'launch':
      buildLaunch(g, p);
      break;
    case 'winch':
      buildWinch(g);
      break;
    case 'boom':
      buildBoom(g, p);
      break;
    case 'winch_key':
      buildKey(g);
      break;
    case 'searchlight':
      buildBeam(g);
      break;
    case 'moon':
      buildMoon(g);
      break;
  }
  return g;
}

let boomT = 0;

/** What changes: the windows' glow after dark, the beam's aim, the boom coming up, the winch turning, the moon facing us. */
export function syncM6Prop(o: THREE.Object3D, p: Prop, dt: number, lit: number, camera: THREE.Camera): void {
  const d = p.data ?? {};
  const T = MAT();
  // Windows and lamps glow with the dark (shared materials: set once a frame is enough).
  T.glass.emissiveIntensity = 0.4 * lit;
  T.window.emissiveIntensity = 1.6 * lit;
  if (p.kind === 'pavilion' && OFFICES && o.parent) {
    // (interiors) Whoever is in the offices is lit by their lamps, as the men below are in S-197 (m4props.ts).
    o.updateWorldMatrix(true, false);
    RIG_LAMP.box.value.copy(IN_WORLD.multiplyMatrices(o.matrixWorld, OFFICE_BOX).invert());
    RIG_LAMP.colour.value.set(1, 1, 1);
    setMenLight(OFFICES.along);
  }
  if (p.kind === 'boom') {
    const ch = o.getObjectByName('chain');
    const up = (d['up'] as number) ?? 0;
    boomT += dt;
    if (ch) {
      ch.position.y = -2.2 + 2.3 * up + Math.sin(boomT * 1.1) * 0.05 * up;
      ch.visible = up > 0.02;
    }
  } else if (p.kind === 'winch') {
    const drum = o.getObjectByName('drum');
    if (drum) drum.rotation.x = -((d['turn'] as number) ?? 0);
  } else if (p.kind === 'searchlight') {
    syncBeam(o, d, camera);
    syncWash(o, d, camera);
  } else if (p.kind === 'moon') {
    syncMoon(o, camera, lit, dt);
  } else if (p.kind === 'pavilion' || p.kind === 'launch') {
    for (const n of ['outerLamps', 'lights', 'halos']) {
      const l = o.getObjectByName(n);
      if (l) l.visible = lit > 0.15;
    }
  }
}
