/**
 * File 6's props (src/gull/game/m6.ts), drawn: the Commandant's wing at the College with its two lit offices, the
 * paperweight on the in-tray, the queue's rail on the Town Jetty, the last ferry (a 55 ft launch of 1967: a dark hull,
 * a low saloon, a small wheelhouse, her lights), Mr Pinhay's winch, the boom across the harbour mouth on its floats,
 * the winch key, the searchlight's beam, and a half moon.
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

export const M6_PROPS = new Set(['pavilion', 'paperweight', 'jetty_rail', 'launch', 'winch', 'boom', 'winch_key', 'searchlight', 'moon']);

const M = (color: number, rough = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });

let mats: ReturnType<typeof makeMats> | undefined;
function makeMats() {
  return {
    stone: M(0xcfc6b0, 0.92),
    stoneDark: M(0xa89f8a, 0.95),
    slate: M(0x4a4e55, 0.8),
    floor: M(0x6b4f33, 0.85),
    wallIn: M(0xd8c9a2, 0.9, { emissive: 0xffc477, emissiveIntensity: 0 }),
    glass: M(0x8fa4ad, 0.15, { metalness: 0.3, emissive: 0xffc477, emissiveIntensity: 0, transparent: true, opacity: 0.55 }),
    frame: M(0xe9e4d6, 0.6),
    wood: M(0x5a3d24, 0.75),
    green: M(0x2d4a37, 0.6),
    brass: M(0xb08a3a, 0.35, { metalness: 0.6 }),
    paper: M(0xf0ead8, 0.9),
    china: M(0xf4f1ea, 0.4),
    hull: M(0x1e2a33, 0.6),
    boot: M(0x7a2a20, 0.7),
    white: M(0xe8e6de, 0.6),
    deck: M(0x8a7a62, 0.9),
    iron: M(0x2b2d30, 0.5, { metalness: 0.4 }),
    rust: M(0x5e3a26, 0.85, { metalness: 0.2 }),
    float: M(0xb9b3a3, 0.6),
    floatBand: M(0xe9e4d6, 0.5, { emissive: 0xfff1c8, emissiveIntensity: 0 }),
    window: M(0x2d3c46, 0.2, { emissive: 0xffc477, emissiveIntensity: 0 }),
    lampOn: new THREE.MeshBasicMaterial({ color: 0xfff1c8 }),
    red: new THREE.MeshBasicMaterial({ color: 0xd8382c }),
    greenLight: new THREE.MeshBasicMaterial({ color: 0x3ed87a }),
    whiteLight: new THREE.MeshBasicMaterial({ color: 0xfff6e0 }),
    beam: new THREE.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true }),
    moon: new THREE.MeshBasicMaterial({ color: 0xf3efd8, fog: false, depthWrite: false }),
    moonDark: new THREE.MeshBasicMaterial({ color: 0x9aa3b4, fog: false, depthWrite: false, transparent: true, opacity: 0.25 }),
  };
}
const MAT = () => (mats ??= makeMats());

function box(parent: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, name?: string): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.01), Math.max(h, 0.01), Math.max(d, 0.01)), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (name) m.name = name;
  parent.add(m);
  return m;
}

function cyl(parent: THREE.Object3D, r0: number, r1: number, h: number, mat: THREE.Material, x: number, y: number, z: number, seg = 12): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** A box between a0..a1 (along, ahead), c0..c1 (across, right), h0..h1 (up from the prop's pos). */
function span(parent: THREE.Object3D, a0: number, a1: number, c0: number, c1: number, h0: number, h1: number, mat: THREE.Material): THREE.Mesh {
  return box(parent, c1 - c0, h1 - h0, a1 - a0, mat, (c0 + c1) / 2, (h0 + h1) / 2, -(a0 + a1) / 2);
}

// ------------------------------------------------------------------ the Commandant's wing

function buildPavilion(g: THREE.Group): void {
  const T = MAT();
  const L = PAV_PLAN;
  const F = PAV_FLOOR - PAV_BASE;
  const C = PAV_CEIL - PAV_BASE;
  const R = PAV_ROOF - PAV_BASE;
  const { a0, a1, c0, c1 } = L.body;
  const w = L.wall;
  // The ground floor: rusticated stone, a plinth, the terrace in front on its arcade.
  span(g, a0, a1, c0, c1, -1.5, F, T.stone);
  span(g, L.terrace.a0, L.terrace.a1, c0, c1, -1.5, F - 0.25, T.stoneDark);
  span(g, L.terrace.a0, L.terrace.a1 + 0.1, c0 - 0.05, c1 + 0.05, F - 0.25, F, T.stone);
  for (let c = c0 + 1; c < c1; c += 2.5) span(g, L.terrace.a1 - 0.35, L.terrace.a1 + 0.02, c - 0.7, c + 0.7, 0.3, F - 0.6, T.slate);
  // The balustrade: a rail on little posts, gaps at the ends for the steps.
  span(g, L.rail.a0, L.rail.a1, c0 + 0.6, c1 - 0.6, L.rail.top - PAV_BASE - 0.12, L.rail.top - PAV_BASE, T.stone);
  for (let c = c0 + 0.8; c < c1 - 0.6; c += 0.45) cyl(g, 0.06, 0.08, L.rail.top - PAV_BASE - F - 0.12, T.stone, c, F + (L.rail.top - PAV_BASE - F - 0.12) / 2, -(L.rail.a0 + L.rail.a1) / 2, 6);
  // Steps down at each end.
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) span(g, L.terrace.a0 + 0.2, L.terrace.a1 - 0.2, s > 0 ? c1 + k * 0.5 : c0 - (k + 1) * 0.5, s > 0 ? c1 + (k + 1) * 0.5 : c0 - k * 0.5, -1.5, F - (k + 1) * (F / 6), T.stoneDark);
  // The first floor: the walls from the plan, with the windows left open.
  const wall = (aa0: number, aa1: number, cc0: number, cc1: number, h0 = F, h1 = C) => span(g, aa0, aa1, cc0, cc1, h0, h1, T.stone);
  wall(a0, a0 + w, c0, c1);
  wall(a0, a1, c0, c0 + w);
  wall(a0, a1, c1 - w, c1);
  wall(a1 - w, a1, c0, L.window2.c0);
  wall(a1 - w, a1, L.window2.c1, L.window.c0);
  wall(a1 - w, a1, L.window.c1, c1);
  for (const win of [L.window, L.window2]) {
    wall(a1 - w, a1, win.c0, win.c1, F + 2.4, C);
    // The French windows, open: each leaf swung back against the wall, a frame round the opening, a sill.
    span(g, a1 - 0.02, a1 + 0.06, win.c0 - 0.08, win.c0, F, F + 2.4, T.frame);
    span(g, a1 - 0.02, a1 + 0.06, win.c1, win.c1 + 0.08, F, F + 2.4, T.frame);
    span(g, a1 - 0.02, a1 + 0.06, win.c0 - 0.08, win.c1 + 0.08, F + 2.4, F + 2.5, T.frame);
    for (const side of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(side < 0 ? win.c0 : win.c1, F + 1.2, -(a1 + 0.05));
      leaf.rotation.y = side < 0 ? -1.3 : 1.3;
      box(leaf, 0.78, 2.35, 0.05, T.frame, side < 0 ? 0.39 : -0.39, 0, 0);
      box(leaf, 0.66, 2.1, 0.06, T.glass, side < 0 ? 0.39 : -0.39, 0.05, 0);
      g.add(leaf);
    }
  }
  // Pilasters and a cornice: the College's manner.
  for (let c = c0; c <= c1 + 0.01; c += 4) span(g, a1, a1 + 0.18, c - 0.25, c + 0.25, F, C, T.stoneDark);
  span(g, a0 - 0.2, a1 + 0.25, c0 - 0.2, c1 + 0.2, C, R, T.stone);
  span(g, a0 - 0.1, a1 + 0.1, c0 - 0.1, c1 + 0.1, R, R + 0.45, T.stoneDark);
  span(g, a0 + 0.2, a1 - 0.2, c0 + 0.2, c1 - 0.2, R, R + 0.05, T.slate);
  // Inside: the floor, warm walls (lit after dark), the partition, the desks, his chair, his dinner, the in-tray.
  span(g, a0 + w, a1 - w, c0 + w, c1 - w, F - 0.02, F + 0.01, T.floor);
  const inner = (aa0: number, aa1: number, cc0: number, cc1: number) => {
    const m = span(g, aa0, aa1, cc0, cc1, F, C - 0.01, T.wallIn);
    m.castShadow = false;
  };
  inner(a0 + w, a0 + w + 0.02, c0 + w, c1 - w);
  inner(a0 + w, a1 - w, c0 + w, c0 + w + 0.02);
  inner(a0 + w, a1 - w, c1 - w - 0.02, c1 - w);
  span(g, a0, L.door.a0, -w, w, F, C, T.stone);
  span(g, L.door.a1, a1 - w, -w, w, F, C, T.stone);
  span(g, L.door.a0, L.door.a1, -w, w, F + 2.1, C, T.stone);
  const ceil = span(g, a0 + w, a1 - w, c0 + w, c1 - w, C - 0.04, C - 0.01, T.wallIn);
  ceil.castShadow = false;
  const desk = (d: { a0: number; a1: number; c0: number; c1: number; top: number }) => {
    span(g, d.a0, d.a1, d.c0, d.c1, d.top - PAV_BASE - 0.05, d.top - PAV_BASE, T.wood);
    for (const [a, c] of [[d.a0 + 0.08, d.c0 + 0.08], [d.a0 + 0.08, d.c1 - 0.08], [d.a1 - 0.08, d.c0 + 0.08], [d.a1 - 0.08, d.c1 - 0.08]] as const) span(g, a - 0.04, a + 0.04, c - 0.04, c + 0.04, F, d.top - PAV_BASE - 0.05, T.wood);
    span(g, d.a0 + 0.1, d.a1 - 0.1, d.c0 + 0.1, d.c1 - 0.1, d.top - PAV_BASE, d.top - PAV_BASE + 0.005, T.green);
  };
  desk(L.desk);
  desk(L.desk2);
  // His chair, his dinner (a plate, a glass), the in-tray, a reading lamp.
  span(g, L.chair.a - 0.3, L.chair.a + 0.3, L.chair.c - 0.3, L.chair.c + 0.3, F, F + 0.46, T.wood);
  span(g, L.chair.a - 0.32, L.chair.a - 0.26, L.chair.c - 0.3, L.chair.c + 0.3, F + 0.46, F + 1.1, T.wood);
  const top = L.desk.top - PAV_BASE;
  cyl(g, 0.14, 0.12, 0.03, T.china, -0 + 4.3, top + 0.015, -1.2, 16);
  cyl(g, 0.035, 0.03, 0.12, T.glass, 4.7, top + 0.06, -1.15, 8);
  span(g, L.tray.a - 0.2, L.tray.a + 0.2, L.tray.c - 0.17, L.tray.c + 0.17, top, top + 0.04, T.wood);
  span(g, L.tray.a - 0.15, L.tray.a + 0.15, L.tray.c - 0.1, L.tray.c + 0.1, top + 0.04, top + 0.07, T.paper);
  for (const d of [L.desk, L.desk2]) {
    const a = d.a0 + 0.25;
    const c = d.c1 - 0.3;
    cyl(g, 0.012, 0.012, 0.4, T.brass, c, d.top - PAV_BASE + 0.2, -a, 6);
    const shade = cyl(g, 0.06, 0.13, 0.13, T.green, c, d.top - PAV_BASE + 0.42, -a, 12);
    shade.name = 'deskLamp';
  }
  // A portrait on the back wall (the Marshal, by the look of the moustache), a flag on a staff in the corner.
  span(g, a0 + w + 0.03, a0 + w + 0.06, 3.4, 4.6, F + 1.4, F + 2.4, T.wood);
  span(g, a0 + w + 0.06, a0 + w + 0.07, 3.5, 4.5, F + 1.5, F + 2.3, M(0x8c7a5c, 0.9));
  cyl(g, 0.02, 0.02, 2.2, T.wood, 7.4, F + 1.1, -(a0 + 0.6), 6);
  span(g, a0 + 0.62, a0 + 0.64, 7.4, 8.1 - 0.2, F + 1.5, F + 2.1, M(0xa3261b, 0.7));
  // A light over each window outside, lit after dark.
  for (const win of [L.window, L.window2]) {
    const l = cyl(g, 0.07, 0.11, 0.2, T.lampOn, (win.c0 + win.c1) / 2, F + 2.75, -(a1 + 0.35), 8);
    l.name = 'outerLamp';
  }
}

// ------------------------------------------------------------------ small things

function buildPaperweight(g: THREE.Group): void {
  const T = MAT();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), T.glass);
  dome.position.y = 0.0;
  g.add(dome);
  cyl(g, 0.062, 0.062, 0.012, T.brass, 0, 0.006, 0, 16);
}

function buildRail(g: THREE.Group, p: Prop): void {
  const T = MAT();
  const len = (p.data?.['len'] as number) ?? 10;
  for (let z = -len / 2; z <= len / 2 + 0.01; z += 1.75) box(g, 0.08, 1.0, 0.08, T.white, 0, 0.5, z);
  box(g, 0.07, 0.07, len, T.white, 0, 1.0, 0);
  box(g, 0.05, 0.05, len, T.white, 0, 0.55, 0);
}

function buildKey(g: THREE.Group): void {
  const T = MAT();
  // Key thirty-one: an iron key the length of a forearm, a ring bow, a heavy bit; a brass tag.
  const shaft = cyl(g, 0.012, 0.012, 0.22, T.iron, 0, 0.02, 0, 6);
  shaft.rotation.x = Math.PI / 2;
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 5, 12), T.iron);
  bow.position.set(0, 0.02, 0.13);
  bow.rotation.x = Math.PI / 2;
  g.add(bow);
  box(g, 0.012, 0.05, 0.04, T.iron, 0, 0.0, -0.1);
  box(g, 0.03, 0.004, 0.02, T.brass, 0.03, 0.02, 0.16);
}

function buildWinch(g: THREE.Group): void {
  const T = MAT();
  // Two iron cheeks on a timber bed, a drum with the chain on it, the crank on the near side, a pawl.
  box(g, 1.4, 0.15, 1.0, T.wood, 0, 0.08, 0);
  for (const x of [-0.55, 0.55]) box(g, 0.08, 0.95, 0.7, T.iron, x, 0.6, 0);
  const drum = new THREE.Group();
  drum.name = 'drum';
  drum.position.set(0, 0.75, 0);
  const d = cyl(drum, 0.25, 0.25, 1.0, T.rust, 0, 0, 0, 16);
  d.rotation.z = Math.PI / 2;
  for (let k = -3; k <= 3; k++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 4, 14), T.iron);
    link.position.set(k * 0.12, 0, 0);
    link.rotation.y = Math.PI / 2;
    drum.add(link);
  }
  const crank = box(drum, 0.05, 0.5, 0.05, T.iron, 0.68, 0.22, 0);
  void crank;
  box(drum, 0.25, 0.05, 0.05, T.wood, 0.8, 0.46, 0);
  g.add(drum);
}

/** The boom: a heavy chain on a row of iron floats, from the castle's foot across the mouth. `up` 0 lies on the bottom. */
function buildBoom(g: THREE.Group, p: Prop): void {
  const T = MAT();
  const len = (p.data?.['len'] as number) ?? 200;
  const chain = new THREE.Group();
  chain.name = 'chain';
  const n = Math.round(len / 6);
  for (let i = 0; i <= n; i++) {
    const z = -len / 2 + (len * i) / n;
    const f = cyl(chain, 0.55, 0.55, 1.6, T.float, 0, 0.1, z, 12);
    f.rotation.z = Math.PI / 2;
    // A pale band round each float: the boom reads across dark water.
    const band = cyl(chain, 0.57, 0.57, 0.3, T.floatBand, 0, 0.1, z, 12);
    band.rotation.z = Math.PI / 2;
    box(chain, 0.15, 0.4, 0.15, T.rust, 0, 0.55, z);
  }
  // The chain itself: big links in a sag between the floats.
  const links = Math.round(len / 0.9);
  for (let i = 0; i < links; i++) {
    const z = -len / 2 + (len * (i + 0.5)) / links;
    const ph = ((len * (i + 0.5)) / links / 6) % 1;
    const sag = -0.15 - Math.sin(Math.PI * ph) * 0.35;
    const l = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 4, 10), T.rust);
    l.scale.set(1, 1.6, 1);
    l.position.set(0, sag, z);
    l.rotation.y = i % 2 ? Math.PI / 2 : 0;
    l.rotation.x = Math.PI / 2;
    chain.add(l);
  }
  g.add(chain);
}

/** The launch, as she was on the passenger ferry in 1967: dark hull, white upperworks, lit windows, her lights. */
function buildLaunch(g: THREE.Group, p: Prop): void {
  const T = MAT();
  const F = FERRY;
  const L = F.halfLen;
  const B = F.halfBeam;
  const deck = F.deck;
  // The hull: a long box with a raked, pointed bow, a red boot-top at the waterline.
  const hull = new THREE.Shape();
  hull.moveTo(-B, -L);
  hull.lineTo(B, -L);
  hull.lineTo(B, L - 2.6);
  hull.quadraticCurveTo(B * 0.8, L - 0.4, 0, L + 0.3);
  hull.quadraticCurveTo(-B * 0.8, L - 0.4, -B, L - 2.6);
  hull.closePath();
  const geo = new THREE.ExtrudeGeometry(hull, { depth: deck + 1.0, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -1.0, 0);
  // The shape's y was ahead: after the turn it is −z, as the prop's frame has it.
  const hm = new THREE.Mesh(geo, T.hull);
  hm.castShadow = hm.receiveShadow = true;
  g.add(hm);
  const boot = new THREE.Mesh(new THREE.ExtrudeGeometry(hull, { depth: 0.18, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.05, 0), T.boot);
  boot.scale.set(1.01, 1, 1.005);
  g.add(boot);
  span(g, -L + 0.2, L - 1.2, -B + 0.12, B - 0.12, deck - 0.02, deck + 0.01, T.deck);
  // The saloon: white sides, a row of windows lit warm after dark, a flat roof.
  const S = F.saloon;
  span(g, S.x0, S.x1, -S.c, S.c, deck, S.top - 0.1, T.white);
  span(g, S.x0 - 0.05, S.x1 + 0.05, -S.c - 0.05, S.c + 0.05, S.top - 0.1, S.top, T.wood);
  for (const side of [-1, 1]) for (let x = S.x0 + 0.6; x < S.x1 - 0.3; x += 1.05) span(g, x, x + 0.7, side * S.c - 0.02, side * S.c + 0.02, deck + 0.75, deck + 1.25, T.window).name = 'window';
  // The wheelhouse, forward of it: windows all round, the skipper inside.
  const Wh = F.wheelhouse;
  span(g, Wh.x0, Wh.x1, -Wh.c, Wh.c, deck, deck + 1.0, T.white);
  for (const [a0, a1, c0, c1] of [[Wh.x1 - 0.04, Wh.x1, -Wh.c, Wh.c], [Wh.x0, Wh.x1, -Wh.c, -Wh.c + 0.04], [Wh.x0, Wh.x1, Wh.c - 0.04, Wh.c]] as const) span(g, a0, a1, c0, c1, deck + 1.0, Wh.top - 0.15, T.window).name = 'window';
  for (const [c] of [[-Wh.c], [Wh.c]] as const) span(g, Wh.x1 - 0.06, Wh.x1, c - 0.04, c + 0.04, deck + 1.0, Wh.top - 0.15, T.white);
  span(g, Wh.x0 - 0.05, Wh.x1 + 0.08, -Wh.c - 0.06, Wh.c + 0.06, Wh.top - 0.15, Wh.top, T.white);
  // The rail round the open well forward.
  for (const side of [-1, 1]) {
    for (let x = Wh.x1 + 0.3; x <= L - 1.4; x += 1.1) span(g, x - 0.03, x + 0.03, side * B - 0.06, side * B, deck, deck + F.rail, T.white);
    span(g, Wh.x1 + 0.3, L - 1.4, side * B - 0.07, side * B, deck + F.rail - 0.05, deck + F.rail, T.white);
  }
  // Her lights: a white masthead light on a short mast, red to port and green to starboard on the wheelhouse.
  span(g, Wh.x0 + 0.4, Wh.x0 + 0.5, -0.05, 0.05, Wh.top, Wh.top + 1.6, T.wood);
  const mh = cyl(g, 0.08, 0.08, 0.14, T.whiteLight, 0, Wh.top + 1.65, -(Wh.x0 + 0.45), 8);
  mh.name = 'light';
  box(g, 0.06, 0.14, 0.14, T.red, -Wh.c - 0.05, Wh.top - 0.35, -(Wh.x0 + 0.5)).name = 'light';
  box(g, 0.06, 0.14, 0.14, T.greenLight, Wh.c + 0.05, Wh.top - 0.35, -(Wh.x0 + 0.5)).name = 'light';
  // Her name on the saloon's sides.
  const name = String(p.data?.['name'] ?? '');
  if (name && typeof document !== 'undefined') {
    for (const side of [-1, 1]) {
      const b = board(name, 3.4, 0.32);
      b.position.set(side * (S.c + 0.03), deck + 0.4, -(S.x0 + S.x1) / 2);
      b.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(b);
    }
  }
}

function board(text: string, w: number, h: number): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.max(32, Math.round((512 * h) / w));
  const x = c.getContext('2d')!;
  x.fillStyle = '#e8e6de';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#1e2a33';
  x.font = `bold ${Math.round(c.height * 0.6)}px Georgia, serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 256, c.height / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
}

/**
 * The searchlight's beam: a long pale wedge from the lamp, as wide as the beam and as tall as its sweep's band. The
 * prop's own frame turns with the beam (data: yaw, pitch, lo, hi). Drawn additively, so it lights what it lies over.
 */
function buildBeam(g: THREE.Group): void {
  const T = MAT();
  const beam = new THREE.Group();
  beam.name = 'beam';
  // A unit wedge along −z, scaled each frame: four sides from the apex to a far rectangle.
  const geo = new THREE.BufferGeometry();
  const far = 1;
  const v = [
    [0, 0, 0],
    [-1, -1, -far],
    [1, -1, -far],
    [1, 1, -far],
    [-1, 1, -far],
  ];
  const idx = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1];
  const pos: number[] = [];
  for (const i of idx) pos.push(...(v[i] as number[]));
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(geo, T.beam);
  m.name = 'wedge';
  m.renderOrder = 6;
  m.frustumCulled = false;
  beam.add(m);
  // A bright core along the middle, and the lamp's face.
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 6, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  core.name = 'core';
  core.renderOrder = 6;
  core.frustumCulled = false;
  beam.add(core);
  g.add(beam);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), T.lampOn);
  face.name = 'face';
  g.add(face);
  const drum = cyl(g, 0.36, 0.36, 0.6, T.iron, 0, 0, 0, 14);
  drum.name = 'drum';
}

function buildMoon(g: THREE.Group): void {
  const T = MAT();
  // A half moon: a lit disc and its dark half, very large and very far.
  const lit = new THREE.Mesh(new THREE.CircleGeometry(16, 32, -Math.PI / 2, Math.PI), T.moon);
  lit.renderOrder = -1;
  g.add(lit);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(16, 32, Math.PI / 2, Math.PI), T.moonDark);
  dark.renderOrder = -1;
  g.add(dark);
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

/** What changes: the windows' glow after dark, the beam's aim, the boom coming up, the winch turning, the moon facing us. */
export function syncM6Prop(o: THREE.Object3D, p: Prop, dt: number, lit: number, camera: THREE.Camera): void {
  const d = p.data ?? {};
  const T = MAT();
  // Windows and lamps glow with the dark (shared materials: set once a frame is enough).
  T.wallIn.emissiveIntensity = 0.55 * lit;
  T.glass.emissiveIntensity = 0.4 * lit;
  T.window.emissiveIntensity = 1.6 * lit;
  T.floatBand.emissiveIntensity = 0.25 * lit;
  if (p.kind === 'boom') {
    const ch = o.getObjectByName('chain');
    const up = (d['up'] as number) ?? 0;
    if (ch) {
      ch.position.y = -2.2 + 2.3 * up + Math.sin(performance.now() / 900) * 0.05 * up;
      ch.visible = up > 0.02;
    }
  } else if (p.kind === 'winch') {
    const drum = o.getObjectByName('drum');
    if (drum) drum.rotation.x = -((d['turn'] as number) ?? 0);
  } else if (p.kind === 'searchlight') {
    const on = !!d['on'];
    const beam = o.getObjectByName('beam');
    const face = o.getObjectByName('face');
    const drum = o.getObjectByName('drum');
    const yaw = (d['yaw'] as number) ?? 0;
    const pitch = (d['pitch'] as number) ?? 0;
    const lo = (d['lo'] as number) ?? pitch - 0.035;
    const hi = (d['hi'] as number) ?? pitch + 0.035;
    const len = (d['len'] as number) ?? 600;
    const half = (d['half'] as number) ?? 0.035;
    // The prop's own yaw is the beam's (set by the view from p.yaw); the wedge tilts to the middle of its band.
    if (beam) {
      beam.visible = on;
      const mid = (lo + hi) / 2;
      beam.rotation.set(mid, 0, 0, 'YXZ');
      const wedge = beam.getObjectByName('wedge');
      if (wedge) wedge.scale.set(Math.tan(half) * len, Math.tan(Math.max(0.01, (hi - lo) / 2)) * len, len);
      const core = beam.getObjectByName('core');
      if (core) core.scale.set(Math.tan(half) * len * 0.12, Math.tan(half) * len * 0.12, len * 0.8);
    }
    if (drum) drum.rotation.set(pitch + Math.PI / 2, 0, 0);
    if (face) {
      face.position.set(0, Math.sin(pitch) * 0.31, -Math.cos(pitch) * 0.31);
      face.rotation.set(pitch, 0, 0);
      face.visible = on;
    }
    void yaw;
  } else if (p.kind === 'moon') {
    o.lookAt(camera.position);
  }
  void dt;
}
