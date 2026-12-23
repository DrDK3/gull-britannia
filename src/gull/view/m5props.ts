/**
 * File 5's props (src/gull/game/m5.ts), drawn: the Higher Ferry as she was in 1967 (the floating bridge No. 7 of
 * 1960), the chalk circle on her deck, Kulik's net, Comrade Coco the dachshund, the laid-up paddle steamer, the Marshal's
 * staff car, the Kingswear gate, Britannia Halt and the 07.05.
 *
 * Round 4 of the art (reports/Dartmouth and the Dart in 1967.md): the floating bridge is a flat steel pontoon, white
 * over mid-green with a red-oxide bottom, a hinged prow at each end hung on chains from a tall gallows frame, a paddle
 * wheel each side amidships under a plain curved casing with her name on it, a narrow two-storey control tower with
 * its glazed wheelhouse and the harbour ensign, lattice gates, rails and lifebelts, and the guide cables she runs on rising
 * out of the river ahead and astern. Britannia Halt is a short timber platform on trestles with a fence, a small
 * shelter, a bench and a nameboard. The 07.05 is a three-car Class 116 diesel unit in plain green with small yellow
 * warning panels on the cab ends: doors to every bay, a domed roof with exhausts, bogies and buffers.
 *
 * Each set piece is one or two merged meshes over one painted texture; the paddle wheels and the ramps turn.
 * Every prop's frame: −z ahead along its heading, +x to its right, y up from its `pos`. The ferry's parts come from the
 * same list the game collides with (src/gull/game/m5ferry.ts), heights from her deck.
 */
import * as THREE from 'three';
import { CIRCLE, FREEBOARD, HALF_BEAM, HALF_LEN, PADDLE_PORT, PADDLE_STBD, PARTS, RAMP_END, RAMP_HALF, TOWER } from '../game/m5ferry';
import { STEAMER_FUNNEL, STEAMER_MAST, STEAMER_PADDLE } from '../game/m5';
import type { Prop } from '../game/mission';
import { Mesher } from './props';
import { Atlas, cellGrid, hash, letter, lattice, lifebelt, meshOf, paintedMaterial, quad, sagging, steps, whiteTexel } from './art4';
import { shared, sharedAll } from '../../render/dispose';
import { flagSwing } from '../../render/flagMotion';
import { flagDroop, flagYaw, hangFlag } from '../../render/vane';
import { harbourEnsign } from '../../render/occupationEnsigns';
import { markSolid, nearOnly } from '../../render/afloat/nearDetail';

export const M5_PROPS = new Set(['floating_bridge', 'kulik_net', 'dachshund', 'paddle_steamer', 'staff_car', 'ferry_gate', 'halt', 'dmu']);

type P3 = readonly [number, number, number];

const C = {
  white: 0xffffff,
  paint: 0xeeece4,
  green: 0x3f6b4a,
  greenDark: 0x2c4c35,
  oxide: 0x6e3023,
  black: 0x1a1c1d,
  iron: 0x2b2d30,
  grey: 0x7d8285,
  deck: 0x6c6b66,
  wood: 0x6b4f33,
  woodDark: 0x4a3624,
  woodPale: 0x8f7556,
  glass: 0x26343c,
  rope: 0xb59a68,
  red: 0xa3261b,
  yellow: 0xe0b52c,
  dmu: 0x2f5a3a,
  roof: 0x6a6e6c,
  stone: 0x8a8478,
  cream: 0xe6dcc0,
  brown: 0x5a3a26,
  chalk: 0xf4f3ee,
};

// ------------------------------------------------------------------ paint

let ATLAS: Atlas | undefined;
function atlas(): Atlas {
  if (ATLAS) return ATLAS;
  const a = new Atlas(1024, 1024);
  a.region('deck', 0, 0, 256, 256, (c, w, h) => {
    c.fillStyle = '#74736d';
    c.fillRect(0, 0, w, h);
    // Steel plate: seams, a faint chequer, oil and tyre marks.
    c.strokeStyle = 'rgba(150,150,145,0.5)';
    c.lineWidth = 2;
    for (let i = 0; i < w; i += 16)
      for (let j = 0; j < h; j += 16) {
        c.beginPath();
        c.moveTo(i + 3, j + ((i + j) % 32 ? 11 : 3));
        c.lineTo(i + 11, j + ((i + j) % 32 ? 3 : 11));
        c.stroke();
      }
    c.fillStyle = 'rgba(30,30,30,0.4)';
    c.fillRect(0, 0, w, 2);
    c.fillRect(0, 0, 2, h);
    for (let i = 0; i < 14; i++) {
      c.fillStyle = `rgba(30,28,25,${0.08 + 0.1 * hash(i)})`;
      c.beginPath();
      c.ellipse(hash(i + 3) * w, hash(i + 5) * h, 8 + 20 * hash(i + 7), 5 + 12 * hash(i + 9), 0, 0, Math.PI * 2);
      c.fill();
    }
  });
  a.region('walk', 256, 0, 256, 128, (c, w, h) => {
    for (let i = 0; i < 8; i++) {
      const v = 0.8 + 0.25 * hash(i + 11);
      c.fillStyle = `rgb(${Math.round(132 * v)},${Math.round(106 * v)},${Math.round(76 * v)})`;
      c.fillRect(0, (i * h) / 8, w, h / 8 - 2);
      c.fillStyle = 'rgba(30,20,10,0.5)';
      c.fillRect(0, (i * h) / 8 + h / 8 - 2, w, 2);
    }
  });
  // The harbour ensign every vessel wears under the occupation (render/occupationEnsigns.ts), hoist on the left.
  a.region('ensign', 512, 0, 192, 96, (c, w, h) => harbourEnsign(c, 0, 0, w, h));
  a.region('name', 0, 256, 512, 64, (c, w, h) => letter(c, w, h, 'FLOATING BRIDGE No. 7', '#eeece4', '#2c4c35', 'bold 40px Georgia, serif'));
  a.region('fare', 0, 320, 512, 96, (c, w, h) => {
    c.fillStyle = '#2c4c35';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#eeece4';
    c.lineWidth = 4;
    c.strokeRect(6, 6, w - 12, h - 12);
    letter(c, w, h * 0.55, 'HIGHER FERRY', null, '#eeece4', 'bold 34px Georgia, serif');
    c.translate(0, h * 0.45);
    letter(c, w, h * 0.5, 'CARS 3/-   FOOT PASSENGERS 3d', null, '#eeece4', 'bold 26px Georgia, serif');
  });
  a.region('ad', 512, 256, 512, 96, (c, w, h) => {
    c.fillStyle = '#e9d9a6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#7a2a1e';
    c.fillRect(0, 0, w, 10);
    c.fillRect(0, h - 10, w, 10);
    letter(c, w, h * 0.62, 'TEIGN VALLEY CIDER', null, '#7a2a1e', 'bold 40px Georgia, serif');
    c.translate(0, h * 0.5);
    letter(c, w, h * 0.45, 'Ask for it by name', null, '#3a2a1e', 'italic 24px Georgia, serif');
  });
  // A car of the 07.05, one side: 20.4 m of plain green, a door to every bay with its droplight, windows between.
  a.region('dmuSide', 0, 448, 1024, 160, (c, w, h) => {
    c.fillStyle = '#2f5a3a';
    c.fillRect(0, 0, w, h);
    const L = 20.4;
    const px = w / L;
    const vy = (m: number) => h * (1 - m / 2.35);
    for (let x = 0.55; x < L - 0.6; x += 1.86) {
      // A door: its outline, a droplight, the handle; then the bay's window.
      c.strokeStyle = 'rgba(10,20,12,0.85)';
      c.lineWidth = 2;
      c.strokeRect(x * px, vy(2.25), 0.62 * px, vy(0.08) - vy(2.25));
      c.fillStyle = '#1e2a30';
      c.fillRect((x + 0.1) * px, vy(2.05), 0.42 * px, vy(1.45) - vy(2.05));
      c.fillStyle = 'rgba(160,190,200,0.25)';
      c.fillRect((x + 0.1) * px, vy(2.05), 0.42 * px, 3);
      c.fillStyle = '#b9b5a6';
      c.fillRect((x + 0.48) * px, vy(1.25), 5, 2);
      if (x + 1.86 < L - 0.5) {
        c.fillStyle = '#1e2a30';
        c.fillRect((x + 0.78) * px, vy(2.1), 1.0 * px, vy(1.3) - vy(2.1));
        c.fillStyle = 'rgba(160,190,200,0.22)';
        c.fillRect((x + 0.78) * px, vy(2.1), 1.0 * px, 3);
        c.fillStyle = '#2a3a3a';
        c.fillRect((x + 0.78) * px, vy(2.1), 1.0 * px, 4);
      }
    }
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(0, vy(0.08), w, h - vy(0.08));
    // The car's number, small, near one end; grime along the bottom.
    c.fillStyle = '#e8e2c8';
    c.font = 'bold 14px Arial, sans-serif';
    c.fillText('W50891', 0.2 * px, vy(0.35));
    const g = c.createLinearGradient(0, vy(0.6), 0, h);
    g.addColorStop(0, 'rgba(40,35,25,0)');
    g.addColorStop(1, 'rgba(40,35,25,0.45)');
    c.fillStyle = g;
    c.fillRect(0, vy(0.6), w, h - vy(0.6));
  });
  // A cab end: two windows, the route indicator above, the small yellow warning panel, the marker lamps.
  a.region('dmuFront', 0, 612, 160, 192, (c, w, h) => {
    c.fillStyle = '#2f5a3a';
    c.fillRect(0, 0, w, h);
    const vy = (m: number) => h * (1 - m / 2.95);
    c.fillStyle = '#1e2a30';
    c.fillRect(w * 0.1, vy(2.35), w * 0.36, vy(1.65) - vy(2.35));
    c.fillRect(w * 0.54, vy(2.35), w * 0.36, vy(1.65) - vy(2.35));
    c.fillStyle = '#111';
    c.fillRect(w * 0.36, vy(2.85), w * 0.28, vy(2.55) - vy(2.85));
    c.fillStyle = '#e8e2c8';
    c.font = 'bold 18px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillText('2C', w / 2, vy(2.62));
    c.fillStyle = '#e0b52c';
    c.fillRect(w * 0.28, vy(1.5), w * 0.44, vy(0.95) - vy(1.5));
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.fillRect(0, vy(0.12), w, h - vy(0.12));
  });
  a.region('dmuEnd', 160, 612, 160, 192, (c, w, h) => {
    c.fillStyle = '#2b5236';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1e2a30';
    c.fillRect(w * 0.12, h * 0.25, w * 0.2, h * 0.25);
    c.fillRect(w * 0.68, h * 0.25, w * 0.2, h * 0.25);
  });
  a.region('halt', 320, 612, 512, 80, (c, w, h) => {
    c.fillStyle = '#5a3a26';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e6dcc0';
    c.lineWidth = 4;
    c.strokeRect(5, 5, w - 10, h - 10);
    letter(c, w, h, 'BRITANNIA HALT', null, '#e6dcc0', 'bold 46px Georgia, serif');
  });
  a.region('roof', 320, 700, 128, 64, (c, w, h) => {
    c.fillStyle = '#6a6e6c';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) {
      c.fillStyle = 'rgba(30,30,30,0.15)';
      c.fillRect(hash(i) * w, 0, 2 + 3 * hash(i + 1), h);
    }
  });
  a.region('wheelhouse', 512, 352, 256, 96, (c, w, h) => {
    // The wheelhouse's glazing: black frames, the sky in the panes, the lit interior faint.
    c.fillStyle = '#eeece4';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#26343c';
      c.fillRect(8 + (i * (w - 16)) / 4, 10, (w - 16) / 4 - 10, h - 20);
      c.fillStyle = 'rgba(190,210,220,0.3)';
      c.fillRect(8 + (i * (w - 16)) / 4, 10, (w - 16) / 4 - 10, 8);
    }
  });
  a.region('door', 768, 352, 128, 96, (c, w, h) => {
    c.fillStyle = '#eeece4';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#555';
    c.lineWidth = 3;
    c.strokeRect(w * 0.3, h * 0.1, w * 0.4, h * 0.88);
    c.fillStyle = '#26343c';
    c.beginPath();
    c.arc(w * 0.5, h * 0.3, 9, 0, Math.PI * 2);
    c.fill();
  });
  a.region('planks', 0, 820, 512, 128, (c, w, h) => {
    c.fillStyle = '#231c15';
    c.fillRect(0, 0, w, h);
    const n = 14;
    for (let i = 0; i < n; i++) {
      const v = 0.72 + 0.3 * hash(i + 41);
      c.fillStyle = `rgb(${Math.round(118 * v)},${Math.round(96 * v)},${Math.round(70 * v)})`;
      c.fillRect((i * w) / n, 0, w / n - 3, h);
    }
  });
  a.region('sname', 512, 700, 448, 56, (c, w, h) => letter(c, w, h, 'DUKE OF DEVONSHIRE', '#eeece4', '#1d2224', 'bold 36px Georgia, serif'));
  whiteTexel(a);
  ATLAS = a;
  return a;
}

let MATS: ReturnType<typeof makeMats> | undefined;
function makeMats() {
  const tex = atlas().texture();
  if (tex) shared(tex);
  const M = (color: number, rough = 0.75) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
  return sharedAll({
    paint: paintedMaterial(tex, 0.7, 0.08),
    lights: new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }),
    chalk: new THREE.MeshBasicMaterial({ color: 0xf4f3ee }),
    poop: M(0xf4f3ea, 0.35),
    // Gull Britannia (agent figures2): Comrade Coco is black and tan (buildDog), his collar and lead red, the canister brass.
    dog: M(0xb8783a, 0.7),
    dogDark: M(0x1c1613, 0.55),
    collar: M(0xc0281c, 0.45),
    // (sitting5) Her coat in File 5's second sitting: field grey, with a darker edge.
    coat: new THREE.MeshStandardMaterial({ color: 0x8a9484, roughness: 0.9, side: THREE.DoubleSide }),
    coatEdge: M(0x4d5649, 0.9),
    brass: new THREE.MeshStandardMaterial({ color: 0xd9a93c, roughness: 0.3, metalness: 0.6 }),
    lead: M(0x8e2219, 0.6),
    black: M(0x141516, 0.4),
    iron: M(0x2b2d30, 0.5),
    net: new THREE.MeshStandardMaterial({ color: 0x5c5340, roughness: 0.9, wireframe: true }),
  });
}
const MAT = () => (MATS ??= makeMats());
const SPLAT_GEO = shared(new THREE.SphereGeometry(0.16, 8, 4).scale(1, 0.18, 1));

/** A light: a small bright ball in the unlit material (colour above 1 is fine: it is not lit, only drawn). */
function light(m: Mesher, at: P3, r: number, col: readonly [number, number, number]): void {
  const g = new THREE.SphereGeometry(r, 8, 6).translate(at[0], at[1], at[2]);
  const c = new Float32Array(g.getAttribute('position').count * 3);
  for (let i = 0; i < c.length; i += 3) c.set(col, i);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  m.add(g, null);
}

// ------------------------------------------------------------------ the floating bridge

/** Her frame (x along to Kingswear, c across to the right, up from the deck) to the prop's. */
const F = (x: number, c: number, up: number): P3 => [c, up, -x];
const W = -FREEBOARD;

function paddleWheel(): THREE.BufferGeometry {
  const m = new Mesher();
  const r = 1.7;
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // A float (a board across the wheel's width), two spokes to it, a rim between.
    m.add(new THREE.BoxGeometry(1.0, 0.08, 0.45).rotateX(a).translate(0, Math.sin(a) * r, Math.cos(a) * r), C.woodDark);
    for (const s of [-0.38, 0.38]) {
      m.add(new THREE.BoxGeometry(0.06, 0.06, r).rotateX(a).translate(s, Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5), C.iron);
      const b = ((i + 1) / n) * Math.PI * 2;
      m.rod(C.iron, 0.03, [s, Math.sin(a) * r * 0.92, Math.cos(a) * r * 0.92], [s, Math.sin(b) * r * 0.92, Math.cos(b) * r * 0.92], 4);
    }
  }
  m.add(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 12).rotateZ(Math.PI / 2), C.iron);
  return m.build();
}

/** Where the ensign's hoist begins on the tower's mast, and the flag's size (m). */
const ENSIGN = { y: 8.1, fly: 0.95, hoist: 0.5 };

/**
 * The Higher Ferry's ensign (the occupation's harbour ensign): a pivot at the head of its hoist on the tower's mast, turned by the wind
 * (syncM5Prop), the cloth hung from the hoist (vane.ts hangFlag). It was two boards fixed pointing aft whatever
 * the wind did, one of them with its canton at the fly (the owner, 9 December 2026: "Please ensure flags hang and
 * fly correctly, aligned with the flagpoles").
 */
function ferryEnsign(at: Atlas, mat: THREE.Material): THREE.Group {
  const T = TOWER;
  const pivot = new THREE.Group();
  pivot.name = 'ensign';
  pivot.position.set((T.c0 + T.c1) / 2, ENSIGN.y, -(T.x0 + T.x1) / 2);
  const f = new Mesher();
  // Both faces, each with the canton at the hoist: the hoist down -y from the pivot, the fly along +x.
  f.add(at.mapInto(new THREE.PlaneGeometry(ENSIGN.fly, ENSIGN.hoist), 'ensign').translate(ENSIGN.fly / 2 + 0.04, -ENSIGN.hoist / 2, 0), C.white, undefined, { uv: 'own' });
  f.add(at.mapInto(new THREE.PlaneGeometry(ENSIGN.fly, ENSIGN.hoist), 'ensign', 1, 0, 0, 1).rotateY(Math.PI).translate(ENSIGN.fly / 2 + 0.04, -ENSIGN.hoist / 2, 0), C.white, undefined, { uv: 'own' });
  const flag = meshOf(f.build(), mat, 'ensign-flag', false);
  pivot.add(flag);
  hangFlag(flag, 0, 0);
  return pivot;
}

/** The control tower: two storeys, a glazed wheelhouse on top, a ladder, her lights and the ensign's mast. */
function controlTower(m: Mesher, lit: Mesher, at: Atlas): void {
  const T = TOWER;
  const xm = (T.x0 + T.x1) / 2;
  const cm = (T.c0 + T.c1) / 2;
  const lx = T.x1 - T.x0;
  const lc = T.c1 - T.c0;
  // Lower storey, white with a door and a porthole; a band; the wheelhouse glazed all round; the roof with its lip.
  m.box(C.paint, lc, 2.6, lx, cm, 1.3, -xm);
  quad(m, C.white, F(T.x0 + 0.5, T.c1 + 0.005, 0.05), F(T.x0 + 1.5, T.c1 + 0.005, 0.05), F(T.x0 + 1.5, T.c1 + 0.005, 2.1), F(T.x0 + 0.5, T.c1 + 0.005, 2.1), [1, 0, 0], at, 'door');
  m.box(C.greenDark, lc + 0.08, 0.14, lx + 0.08, cm, 2.65, -xm);
  m.box(C.paint, lc, 0.55, lx, cm, 3.0, -xm);
  for (const [n, a0, a1, c0, c1] of [
    [[1, 0, 0], T.x0, T.x1, T.c1 + 0.005, T.c1 + 0.005],
    [[-1, 0, 0], T.x1, T.x0, T.c0 - 0.005, T.c0 - 0.005],
    [[0, 0, -1], T.x1 + 0.005, T.x1 + 0.005, T.c1, T.c0],
    [[0, 0, 1], T.x0 - 0.005, T.x0 - 0.005, T.c0, T.c1],
  ] as const)
    quad(m, C.white, F(a0, c0, 3.28), F(a1, c1, 3.28), F(a1, c1, 5.45), F(a0, c0, 5.45), n as unknown as P3, at, 'wheelhouse');
  m.box(C.glass, lc - 0.04, 2.15, lx - 0.04, cm, 4.37, -xm);
  m.box(C.paint, lc + 0.3, 0.12, lx + 0.3, cm, 5.55, -xm);
  m.box(C.greenDark, lc + 0.34, 0.08, lx + 0.34, cm, 5.65, -xm);
  m.box(C.paint, lc + 0.2, 0.5, lx + 0.2, cm, 5.95, -xm);
  // A ladder up its inboard face, near the aft corner (where Kulik stands).
  for (let k = 0; k < 12; k++) m.box(C.iron, 0.05, 0.04, 0.5, T.c1 + 0.08, 0.3 + k * 0.45, -(T.x0 + 0.3));
  for (const d of [-0.25, 0.25]) m.box(C.iron, 0.05, 5.6, 0.05, T.c1 + 0.08, 2.8, -(T.x0 + 0.3 + d));
  // A mast on the roof with the ensign, a horn, and her lights.
  m.post(C.iron, 0.04, 0.03, 6.2, 8.4, cm, -xm, 6);
  // (Her ensign flies from this mast in the wind: ferryEnsign.)
  m.add(new THREE.ConeGeometry(0.09, 0.32, 8, 1, true).rotateZ(Math.PI / 2).translate(cm + 0.4, 6.35, -xm), C.paint);
  light(lit, F(xm, T.c0 - 0.08, 5.0), 0.07, [3, 0.4, 0.3]);
  light(lit, F(xm, T.c1 + 0.08, 5.0), 0.07, [0.4, 3, 0.8]);
  light(lit, F(xm, cm, 8.45), 0.06, [3, 3, 2.6]);
  // The fare board on the tower's outboard side.
  quad(m, C.white, F(T.x1 - 0.2, T.c0 - 0.01, 0.9), F(T.x0 + 0.2, T.c0 - 0.01, 0.9), F(T.x0 + 0.2, T.c0 - 0.01, 1.85), F(T.x1 - 0.2, T.c0 - 0.01, 1.85), [-1, 0, 0], at, 'fare');
}

/** A paddle box: a plain curved casing over the wheel, open below so its lower floats show churning; her name on it. */
function paddleBox(m: Mesher, at: Atlas, p: { x0: number; x1: number; c0: number; c1: number; top: number }, side: number): void {
  const r = (p.x1 - p.x0) / 2;
  const xm = (p.x0 + p.x1) / 2;
  const foot = -0.25;
  const yc = 0.35;
  const ry = p.top - yc;
  const N = 16;
  const arc = (t: number) => {
    const th = Math.PI * t;
    return [xm + Math.cos(th) * r, yc + Math.sin(th) * ry] as const;
  };
  // The curved top, a strip from c0 to c1.
  for (let i = 0; i < N; i++) {
    const [x0, y0] = arc(i / N);
    const [x1, y1] = arc((i + 1) / N);
    const nx = (Math.cos((Math.PI * (i + 0.5)) / N) * 1) / r;
    const ny = Math.sin((Math.PI * (i + 0.5)) / N) / ry;
    quad(m, C.paint, F(x0, p.c0, y0), F(x0, p.c1, y0), F(x1, p.c1, y1), F(x1, p.c0, y1), [0, ny, -nx]);
  }
  // The faces: inboard and outboard, an arch down to the foot.
  for (const c of [p.c0, p.c1]) {
    const shape = new THREE.Shape();
    shape.moveTo(xm + r, foot);
    for (let i = 0; i <= N; i++) {
      const [x, y] = arc(i / N);
      shape.lineTo(x, y);
    }
    shape.lineTo(xm - r, foot);
    shape.closePath();
    // Shape (x along, y up) to the frame: x → −z, at c; it then faces +x. The face at c0 faces −x: turn it over.
    const g = new THREE.ShapeGeometry(shape, 4);
    g.rotateY(Math.PI / 2);
    g.translate(c, 0, 0);
    if (c === p.c0) {
      const ix = g.index!;
      for (let i = 0; i < ix.count; i += 3) {
        const b = ix.getX(i + 1);
        ix.setX(i + 1, ix.getX(i + 2));
        ix.setX(i + 2, b);
      }
    }
    g.computeVertexNormals();
    m.add(g, C.paint);
    // The rim: a green band round the arch.
    for (let i = 0; i < N; i++) {
      const [x0, y0] = arc(i / N);
      const [x1, y1] = arc((i + 1) / N);
      m.rod(C.greenDark, 0.05, F(x0, c, y0), F(x1, c, y1), 4);
    }
  }
  // Her name on the outboard face, and an advertisement on the inboard face.
  const co = side > 0 ? p.c1 + 0.01 : p.c0 - 0.01;
  const ci = side > 0 ? p.c0 - 0.01 : p.c1 + 0.01;
  const along = side > 0 ? [p.x0 + 0.4, p.x1 - 0.4] : [p.x1 - 0.4, p.x0 + 0.4];
  quad(m, C.white, F(along[0]!, co, 0.95), F(along[1]!, co, 0.95), F(along[1]!, co, 1.45), F(along[0]!, co, 1.45), [side, 0, 0], at, 'name');
  quad(m, C.white, F(along[1]!, ci, 0.6), F(along[0]!, ci, 0.6), F(along[0]!, ci, 1.65), F(along[1]!, ci, 1.65), [-side, 0, 0], at, 'ad');
}

function buildFerry(g: THREE.Group): void {
  const T = MAT();
  const at = atlas();
  const m = new Mesher();
  const lit = new Mesher();
  const L = HALF_LEN;
  const B = HALF_BEAM;
  // The pontoon: green sides over a red-oxide bottom, a white sheer strake, raked ends up to the ramps' hinges.
  const hullBand = (y0: number, y1: number, col: number, inset0 = 0, inset1 = 0) => {
    for (const s of [-1, 1]) quad(m, col, F(-L + inset0, s * B, y0), F(L - inset0, s * B, y0), F(L - inset1, s * B, y1), F(-L + inset1, s * B, y1), [s, 0, 0]);
    for (const e of [-1, 1]) quad(m, col, F(e * (L - inset0), -B, y0), F(e * (L - inset0), B, y0), F(e * (L - inset1), B, y1), F(e * (L - inset1), -B, y1), [0, 0, -e]);
  };
  hullBand(W - 1.2, W - 0.1, C.oxide, 1.6, 1.0);
  hullBand(W - 0.1, -0.22, C.green, 1.0, 0);
  hullBand(-0.22, 0.02, C.paint, 0, 0);
  m.box(C.oxide, 2 * B - 0.2, 0.1, 2 * L - 3.4, 0, W - 1.2, 0);
  // Rubbing strakes along her sides, and fendering at the ends.
  for (const s of [-1, 1]) {
    m.box(C.black, 0.12, 0.14, 2 * L, s * (B + 0.04), -0.32, 0);
    m.box(C.black, 0.1, 0.1, 2 * L - 2, s * (B + 0.03), W + 0.25, 0);
  }
  // The car deck (painted steel), the walkways each side (planked), a kerb between.
  cellGrid(m, C.white, steps(-L + 0.3, L - 0.3, 4), steps(-B + 1.3, B - 1.3, 4.7), (x, c) => F(x, c, 0.01), [0, 1, 0], at, 'deck');
  for (const s of [-1, 1]) {
    cellGrid(m, C.white, steps(-L + 0.3, L - 0.3, 2), [s > 0 ? B - 1.3 : -B + 0.12, s > 0 ? B - 0.12 : -B + 1.3], (x, c) => F(x, c, 0.06), [0, 1, 0], at, 'walk');
    m.box(C.paint, 0.12, 0.12, 2 * L - 0.6, s * (B - 1.32), 0.06, 0);
  }
  // Paddle boxes, the tower.
  paddleBox(m, at, PADDLE_PORT, -1);
  paddleBox(m, at, PADDLE_STBD, 1);
  controlTower(m, lit, at);
  // Rails along her sides (stanchions, two rails), with lifebelts; gates across each end.
  for (const p of PARTS) {
    if (p.id.startsWith('rail')) {
      const c = p.c0 < 0 ? -B + 0.06 : B - 0.06;
      for (let x = p.x0; x <= p.x1 + 0.01; x += 1.6) m.rod(C.paint, 0.03, F(x, c, 0), F(x, c, 1.0), 5);
      for (const h of [0.5, 1.0]) m.rod(C.paint, h > 0.9 ? 0.035 : 0.025, F(p.x0, c, h), F(p.x1, c, h), 5);
      lifebelt(m, F((p.x0 + p.x1) / 2, c + Math.sign(c) * 0.08, 0.62), Math.sign(c) * (Math.PI / 2));
    } else if (p.id.startsWith('gate')) {
      const x = (p.x0 + p.x1) / 2;
      lattice(m, C.paint, F(x, p.c0, 0), F(x, p.c1, 0), 1.2, 0.55, 0.025);
    }
  }
  // The gallows at each end: two tall posts and a beam, the ramp's chains hanging from it (the chains move: see sync).
  for (const e of [-1, 1]) {
    const x = e * (L - 0.6);
    for (const s of [-1, 1]) {
      m.add(new THREE.BoxGeometry(0.3, 6.2, 0.3).translate(s * (RAMP_HALF + 0.45), 3.1, -x), C.paint);
      m.rod(C.paint, 0.06, F(x, s * (RAMP_HALF + 0.45), 4.2), F(x - e * 1.2, s * (RAMP_HALF + 0.45), 0.05), 6);
    }
    m.add(new THREE.BoxGeometry(2 * RAMP_HALF + 1.2, 0.35, 0.35).translate(0, 6.2, -x), C.paint);
    for (const s of [-1, 1]) m.add(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10).rotateX(Math.PI / 2).translate(s * (RAMP_HALF - 0.2), 6.0, -x), C.iron);
  }
  // The guide cables: out of the river ahead and astern, up to the fairleads at her ends.
  for (const c of [-3.2, 3.2])
    for (const e of [-1, 1]) {
      sagging(m, C.iron, 0.05, F(e * (L + 0.2), c, -0.4), F(e * (L + 22), c, W - 0.6), 0.5, 8, 5);
      m.add(new THREE.CylinderGeometry(0.16, 0.16, 0.25, 10).rotateZ(Math.PI / 2).translate(c, -0.35, -e * (L + 0.1)), C.iron);
    }
  // A bollard at each corner, and her lights on the gallows (white, for the mist).
  for (const e of [-1, 1])
    for (const s of [-1, 1]) {
      m.post(C.iron, 0.14, 0.12, 0, 0.4, s * (B - 0.7), -e * (L - 1.6), 10);
      light(lit, [s * (RAMP_HALF + 0.45), 6.45, e * -(L - 0.6)], 0.07, [3, 2.8, 2.2]);
    }
  // Gull Britannia: (vessels) her gear, after her solid parts: drawing only (the measured shape reads the first
  // `solidCount` vertices) and drawn close to (nearDetail.ts).
  const solid = m.vertices;
  bridgeGear(m);
  const hull = markSolid(meshOf(m.build(), T.paint, 'hull'), solid);
  g.add(hull);
  g.add(ferryEnsign(at, T.paint));
  g.add(meshOf(lit.build(), T.lights, 'lights', false));
  // The ramps (they move): steel, with ribs across and side cheeks, hinged at her ends.
  for (const p of PARTS) {
    if (!p.id.startsWith('ramp')) continue;
    const end = p.id === 'ramp-k' ? 1 : -1;
    const ramp = new THREE.Group();
    ramp.name = p.id;
    ramp.position.set(0, -0.1, -end * HALF_LEN);
    const rm = new Mesher();
    const len = RAMP_END - HALF_LEN;
    const w = p.c1 - p.c0;
    rm.box(C.grey, w, 0.16, len, 0, -0.08, -end * len * 0.5);
    for (let k = 0; k < 8; k++) rm.box(C.iron, w - 0.1, 0.04, 0.06, 0, 0.02, -end * (0.3 + k * 0.55));
    for (const s of [-1, 1]) rm.box(C.paint, 0.12, 0.3, len, s * (w / 2 - 0.06), 0.06, -end * len * 0.5);
    rm.box(C.iron, w, 0.1, 0.2, 0, -0.1, -end * (len - 0.1));
    // The chains' eyes at the ramp's end.
    for (const s of [-1, 1]) rm.add(new THREE.TorusGeometry(0.08, 0.02, 4, 8).translate(s * (RAMP_HALF - 0.2), 0.15, -end * (len - 0.3)), C.iron);
    ramp.add(meshOf(rm.build(), T.paint, 'ramp-body'));
    g.add(ramp);
    // Two chains from the gallows beam to the ramp's end: unit rods, set each frame by the ramp's angle.
    for (const s of [-1, 1]) {
      const ch = meshOf(CHAIN_GEO, T.iron, `chain:${p.id}:${s}`, false);
      g.add(ch);
    }
  }
  // The paddle wheels, turning inside their boxes.
  for (const [p, side] of [
    [PADDLE_PORT, -1],
    [PADDLE_STBD, 1],
  ] as const) {
    const wheel = meshOf(WHEEL(), T.paint, 'wheel');
    const [x, y, z] = F((p.x0 + p.x1) / 2, (p.c0 + p.c1) / 2 + side * 0.1, -0.2);
    wheel.position.set(x, y, z);
    g.add(wheel);
  }
  // The chalk circle by the port paddle box.
  const ring = new THREE.Mesh(new THREE.RingGeometry(CIRCLE.r - 0.07, CIRCLE.r, 40), T.chalk);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(...F(CIRCLE.x, CIRCLE.c, 0.065));
  g.add(ring);
  // Splats on her, as the mission keeps them (in her frame).
  const sp = new THREE.Group();
  sp.name = 'splats';
  g.add(sp);
}
/**
 * Gull Britannia: (vessels) No. 7's gear seen close to, all of it drawing only: the butts of her side plating, the
 * gallows' knee braces and a cross brace over the prow (well above a lorry), engine-room ventilators and a hatch on the
 * walkway beside the tower, a grab rail round the tower's roof, bitts by the corner bollards, a horn's lanyard.
 */
function bridgeGear(m: Mesher): void {
  const L = HALF_LEN;
  const B = HALF_BEAM;
  // The plating's butts on her green band, every 2.1 m, and a seam along it.
  for (const s of [-1, 1]) {
    // The green band runs from W - 0.1 to -0.22 (buildFerry's hullBand).
    const y0 = W - 0.1;
    const y1 = -0.22;
    for (let x = -L + 1.05; x < L; x += 2.1) m.box(C.greenDark, 0.012, y1 - y0, 0.035, s * (B + 0.006), (y0 + y1) / 2, -x);
    m.box(C.greenDark, 0.012, 0.03, 2 * L - 0.2, s * (B + 0.006), (y0 + y1) / 2, 0);
  }
  // The gallows: knee braces under the beam, and a cross brace between the posts at 4.6 to 5.8 m.
  for (const e of [-1, 1]) {
    const x = e * (L - 0.6);
    for (const s of [-1, 1]) m.rod(C.paint, 0.05, F(x, s * (RAMP_HALF + 0.45), 5.3), F(x, s * (RAMP_HALF - 0.5), 6.05), 6);
    for (const s of [-1, 1]) m.rod(C.paint, 0.04, F(x, s * (RAMP_HALF + 0.45), 4.6), F(x, -s * (RAMP_HALF + 0.45), 5.85), 6);
    // Bitts by each corner's bollard.
    for (const s of [-1, 1]) {
      const c = s * (B - 1.15);
      const xb = -e * (L - 1.6);
      for (const d of [-0.18, 0.18]) m.post(C.iron, 0.07, 0.07, 0, 0.36, c, -(xb + d), 8);
      m.box(C.iron, 0.2, 0.03, 0.56, c, 0.015, -xb);
    }
  }
  // On the walkway beside the tower: two mushroom ventilators and a hatch with its dogs (engine room).
  const T = TOWER;
  const c = (T.c0 + T.c1) / 2;
  for (const [x, r] of [
    [T.x1 + 0.6, 0.16],
    [T.x1 + 1.3, 0.16],
  ] as const) {
    m.post(C.paint, r, r, 0.06, 0.62, c + 0.2, -x, 8);
    m.post(C.paint, r * 1.9, r * 0.5, 0.62, 0.8, c + 0.2, -x, 8);
  }
  m.box(C.greenDark, 0.9, 0.08, 0.9, c, 0.1, -(T.x1 + 2.6));
  for (const [dc, dx] of [
    [-0.42, 0],
    [0.42, 0],
    [0, -0.42],
    [0, 0.42],
  ] as const)
    m.box(C.iron, 0.05, 0.06, 0.05, c + dc, 0.17, -(T.x1 + 2.6 + dx));
  // A grab rail round the tower's roof.
  const y = 6.25;
  const pts: P3[] = [F(T.x0 - 0.05, T.c0 - 0.05, y), F(T.x1 + 0.05, T.c0 - 0.05, y), F(T.x1 + 0.05, T.c1 + 0.05, y), F(T.x0 - 0.05, T.c1 + 0.05, y)];
  for (let i = 0; i < 4; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % 4]!;
    m.rod(C.paint, 0.02, [a[0], a[1] + 0.35, a[2]], [b[0], b[1] + 0.35, b[2]], 4);
    m.rod(C.paint, 0.02, a, [a[0], a[1] + 0.35, a[2]], 4);
  }
}

let WHEEL_GEO: THREE.BufferGeometry | undefined;
const WHEEL = () => (WHEEL_GEO ??= shared(paddleWheel()));
/** A chain, a unit long along +y from its foot: big links as a beaded rod. */
const CHAIN_GEO = shared(
  (() => {
    const m = new Mesher();
    for (let i = 0; i < 12; i++) m.add(new THREE.TorusGeometry(0.035, 0.012, 3, 6).scale(1, 1.6, 1).rotateY(i % 2 ? Math.PI / 2 : 0).translate(0, (i + 0.5) / 12, 0), C.iron);
    return m.build();
  })(),
);

// ------------------------------------------------------------------ Comrade Coco

/**
 * Gull Britannia (agent figures2): Comrade Coco drawn half as large again as life (fresh-eyes review S-3: "a few brown pixels
 * at a man's feet"), so that he reads from 20 m: a gull's-eye comedy, and the file is named after him. Black and tan,
 * not red: a red-brown dog is the grey of the deck and the road in luminance and vanishes; black over tan stands off
 * both. The game's dog (src/gull/game/m5dog.ts) is unchanged: his place, collar and reach are where they were.
 */
const DOG_SCALE = 1.5;
/** Where his master's right hand is, in the dog's frame (−z ahead), when he is at heel (m5dog.ts: the dog 0.55 m to his master's right and 0.25 m behind). */
const HEEL_HAND = new THREE.Vector3(-0.36, 0.82, -0.25);
/** Pulling for food, his master is behind him at the lead's length (m5dog.ts LEAD, 2.2 m). */
const PULL_HAND = new THREE.Vector3(-0.15, 0.85, 1.85);

function buildDog(g: THREE.Group, coat = false): void {
  const T = MAT();
  const d = new THREE.Group();
  d.name = 'dog';
  d.scale.setScalar(DOG_SCALE);
  g.add(d);
  const part = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, name?: string) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    if (name) m.name = name;
    parent.add(m);
    return m;
  };
  // A long low body: black on the back and the flanks, tan under the chest and the belly.
  part(new THREE.CapsuleGeometry(0.095, 0.34, 6, 14).rotateX(Math.PI / 2).translate(0, 0.215, 0.01), T.dogDark, d);
  part(new THREE.CapsuleGeometry(0.075, 0.3, 4, 12).rotateX(Math.PI / 2).scale(0.92, 1, 1).translate(0, 0.165, -0.01), T.dog, d);
  // The deep chest (the keel) forward, between the front legs, tan.
  part(new THREE.SphereGeometry(0.085, 12, 8).scale(0.95, 1, 1.1).translate(0, 0.17, -0.17), T.dog, d);
  // The neck, up and forward to the head.
  part(new THREE.CylinderGeometry(0.055, 0.075, 0.14, 12).rotateX(-0.85).translate(0, 0.28, -0.24), T.dogDark, d);
  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, 0.33, -0.3);
  d.add(head);
  // The skull, the long tan muzzle, a black nose; tan spots over the eyes; the eyes.
  part(new THREE.SphereGeometry(0.07, 14, 10).scale(1, 0.92, 1.15), T.dogDark, head);
  part(new THREE.CylinderGeometry(0.026, 0.05, 0.15, 12).rotateX(Math.PI / 2).translate(0, -0.022, -0.11), T.dog, head);
  part(new THREE.SphereGeometry(0.024, 10, 8).scale(1, 0.85, 1).translate(0, -0.012, -0.19), T.black, head);
  for (const s of [-1, 1]) {
    part(new THREE.SphereGeometry(0.014, 8, 6).translate(s * 0.036, 0.02, -0.062), T.black, head);
    part(new THREE.SphereGeometry(0.011, 6, 5).translate(s * 0.03, 0.045, -0.05), T.dog, head);
    // The long ears, hung from the top of the head so they swing.
    const ear = new THREE.Group();
    ear.name = s < 0 ? 'earL' : 'earR';
    ear.position.set(s * 0.06, 0.03, 0.005);
    ear.rotation.z = s * 0.18;
    head.add(ear);
    part(new THREE.SphereGeometry(0.06, 10, 8).scale(0.25, 1.25, 0.75).translate(s * 0.008, -0.07, 0), T.dogDark, ear);
  }
  // The red collar, and the brass canister on it (the week's post to Rostock).
  const collar = part(new THREE.TorusGeometry(0.068, 0.017, 8, 18), T.collar, d);
  collar.position.set(0, 0.285, -0.255);
  collar.rotation.x = Math.PI / 2 - 0.85;
  const can = part(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 10).rotateZ(Math.PI / 2), T.brass, d);
  can.position.set(0, 0.215, -0.29);
  if (coat) buildCoat(d, part);
  // The tail: long and tapering, carried up, black with a tan underside.
  const tail = new THREE.Group();
  tail.name = 'tail';
  tail.position.set(0, 0.25, 0.25);
  d.add(tail);
  part(new THREE.ConeGeometry(0.03, 0.24, 8).rotateX(Math.PI / 2 - 0.55).translate(0, 0.06, 0.1), T.dogDark, tail);
  // Short tan legs with their paws; the front ones a little turned out, as a dachshund's are.
  for (const [x, z, n] of [
    [-0.055, -0.17, 'legFL'],
    [0.055, -0.17, 'legFR'],
    [-0.055, 0.17, 'legBL'],
    [0.055, 0.17, 'legBR'],
  ] as const) {
    const leg = new THREE.Group();
    leg.name = n;
    leg.position.set(x, 0.14, z);
    d.add(leg);
    part(new THREE.CylinderGeometry(0.026, 0.021, 0.13, 8).translate(0, -0.065, 0), T.dog, leg);
    part(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.6, 1.4).translate(Math.sign(x) * (z < 0 ? 0.01 : 0), -0.128, -0.015), T.dog, leg);
  }
  // The lead, from his collar to his master's hand: drawn while he is on it (syncDog).
  const lead = part(new THREE.CylinderGeometry(0.008, 0.008, 1, 5).translate(0, 0.5, 0), T.lead, g, 'lead');
  lead.castShadow = false;
  lead.visible = false;
}

/**
 * (sitting5, D218) The coat Krull has had cut for her, a size too small: field grey over the back and the flanks, a
 * half-belt, and a front in two halves that meets over the canister on two brass buttons. `syncDog` opens it as they go.
 */
function buildCoat(d: THREE.Group, part: (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, name?: string) => THREE.Mesh): void {
  const T = MAT();
  part(new THREE.CapsuleGeometry(0.114, 0.2, 6, 16).rotateX(Math.PI / 2).scale(1, 1, 1).translate(0, 0.208, -0.03), T.coat, d, 'coat');
  part(new THREE.TorusGeometry(0.112, 0.009, 6, 20).translate(0, 0.208, 0.075), T.coatEdge, d);
  part(new THREE.BoxGeometry(0.075, 0.012, 0.03).translate(0, 0.322, 0.01), T.coatEdge, d);
  for (const s of [-1, 1]) {
    const half = new THREE.Group();
    half.name = s < 0 ? 'coatL' : 'coatR';
    half.position.set(0, 0.2, -0.13);
    d.add(half);
    part(new THREE.SphereGeometry(0.125, 12, 14, s < 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI).scale(0.95, 0.9, 1.05).translate(0, 0, -0.075), T.coat, half);
  }
  for (const [i, y] of [0.17, 0.235].entries()) {
    const b = part(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 12).rotateX(Math.PI / 2), T.brass, d, `button${i}`);
    b.position.set(0, y, -0.338 + (i ? 0.004 : 0.004));
  }
}

function syncDog(o: THREE.Object3D, p: Prop, dt: number): void {
  const d = p.data ?? {};
  const doing = d['doing'] as string;
  const phase = (d['phase'] as number) ?? 0;
  const moving = !!d['walking'];
  const bark = ((d['bark'] as number) ?? 0) > 0;
  const t = (d['t'] as number) ?? 0;
  o.visible = doing !== 'gone' && p.visible !== false;
  const dog = o.getObjectByName('dog');
  if (!dog) return;
  // Up in Krull's arms he lies along them; else he stands.
  dog.rotation.z = doing === 'carried' ? 0.1 : 0;
  dog.position.y = doing === 'carried' ? -0.15 : 0;
  // (sitting5) The coat as it is buttoned: closed, gaping, open with the canister out.
  const buttons = d['buttons'] as number | undefined;
  if (buttons !== undefined) {
    const gape = buttons >= 2 ? 0 : buttons === 1 ? 0.3 : 1.15;
    for (const [n, s] of [['coatL', 1], ['coatR', -1]] as const) {
      const half = dog.getObjectByName(n);
      if (half) half.rotation.y += (gape * s - half.rotation.y) * Math.min(1, dt * 12);
    }
    for (const i of [0, 1]) {
      const b = dog.getObjectByName(`button${i}`);
      if (b) b.visible = buttons > 1 - i;
    }
  }
  const swing = moving ? Math.sin(phase) * 0.6 : 0;
  for (const [n, k] of [
    ['legFL', 1],
    ['legBR', 1],
    ['legFR', -1],
    ['legBL', -1],
  ] as const) {
    const leg = dog.getObjectByName(n);
    if (leg) leg.rotation.x = doing === 'carried' ? 0.9 : swing * k;
  }
  const head = dog.getObjectByName('head');
  if (head) {
    const down = doing === 'eat' || (doing === 'loose' && moving) ? 0.6 : 0;
    const up = bark ? -0.35 + Math.sin(t * 30) * 0.1 : 0;
    head.rotation.x += (down + up - head.rotation.x) * Math.min(1, dt * 10);
    head.position.y = 0.33 + (doing === 'eat' ? Math.sin(t * 12) * 0.01 : 0);
  }
  // (figures2) The tail wags all the time he is on his feet, wider when there is food: it is what the eye finds first.
  const tail = dog.getObjectByName('tail');
  if (tail) tail.rotation.y = doing === 'carried' ? 0.1 : Math.sin(t * (doing === 'eat' || doing === 'held' || doing === 'food' ? 14 : 8)) * (doing === 'eat' || doing === 'food' ? 0.75 : 0.5);
  for (const n of ['earL', 'earR']) {
    const ear = dog.getObjectByName(n);
    if (ear) ear.rotation.x = moving ? Math.sin(phase * 2) * 0.3 : bark ? -0.4 : 0;
  }
  // The lead, from his collar to his master's hand: at heel, at his master's right; pulling, his master a lead's length
  // behind him. Off the lead, held or carried, none.
  const lead = o.getObjectByName('lead');
  if (lead) {
    let hand = doing === 'heel' ? HEEL_HAND : doing === 'pull' || doing === 'food' ? PULL_HAND : undefined;
    // Where his master's right hand really is, when the mission says where his master stands (e, n, h, heading):
    // into the dog's frame (x to his right, y up, −z ahead).
    const k = d['master'] as [number, number, number, number] | undefined;
    if (hand && k) {
      const he = k[0] + Math.cos(k[3]) * 0.3 + Math.sin(k[3]) * 0.1;
      const hn = k[1] - Math.sin(k[3]) * 0.3 + Math.cos(k[3]) * 0.1;
      const de = he - p.pos.e;
      const dn = hn - p.pos.n;
      const y = p.yaw;
      hand = MASTER_HAND.set(de * Math.cos(y) - dn * Math.sin(y), k[2] + 0.8 - p.pos.h, -(de * Math.sin(y) + dn * Math.cos(y)));
    }
    lead.visible = !!hand;
    if (hand) {
      LEAD_A.set(0, 0.285 * DOG_SCALE, -0.255 * DOG_SCALE);
      LEAD_B.copy(hand).sub(LEAD_A);
      lead.position.copy(LEAD_A);
      const len = LEAD_B.length();
      lead.quaternion.setFromUnitVectors(UPV, LEAD_B.divideScalar(len || 1));
      lead.scale.set(1, len, 1);
    }
  }
}
const LEAD_A = new THREE.Vector3();
const MASTER_HAND = new THREE.Vector3();
const LEAD_B = new THREE.Vector3();

// ------------------------------------------------------------------ Kulik's net

function buildNet(g: THREE.Group): void {
  const T = MAT();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), T.net);
  dome.scale.set(1, 0.55, 1);
  g.add(dome);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.03, 6, 24), T.iron);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.03;
  g.add(rim);
}

// ------------------------------------------------------------------ the shore

/**
 * A paddle steamer laid up: PS Duke of Devonshire (docs/1967/afloat.md: dark hull with a pale upper strake and paddle
 * boxes, a tall pale funnel with a dark top, a raised bridge over a deckhouse, one tall mast, boats in davits).
 * Agent landmarks2 drew the detail a gull stands among: the paddle boxes with a dark rim, the fan of slots and a boss;
 * the sponsons that carry the deck out to them fore and aft; a bridge across between the boxes over a small deckhouse;
 * rails round the deck, the bridge and the saloon's roof; the saloon's windows in frames over a dark dado; two boats
 * in davits; ventilators; a mast with a yard and stays. Her solids (src/gull/game/free.ts, m5.ts) are unchanged: the
 * hull, the paddle boxes and the bridge within their box, the saloon and its roof where the station is, the funnel.
 */
function buildSteamer(g: THREE.Group, p: Prop): void {
  const m = new Mesher();
  const L = 52;
  const name = String(p.data?.['name'] ?? '');
  void name;
  const RAIL = 0xe9e6dc;
  // Cosens & Co.'s buff, as their Weymouth steamers wore it, with a black top (ends: it read as cream).
  const FUNNEL = 0xc49a55;
  // A hull with a fine bow and a rounded stern: sections lofted along her.
  const N = 26;
  const half = (t: number) => 3.6 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), t > 0.5 ? 2.4 : 3.5)), 0.5);
  for (let i = 0; i < N; i++) {
    const t0 = i / N;
    const t1 = (i + 1) / N;
    const z0 = L / 2 - t0 * L;
    const z1 = L / 2 - t1 * L;
    const w0 = Math.max(0.05, half(t0));
    const w1 = Math.max(0.05, half(t1));
    for (const s of [-1, 1]) {
      quad(m, C.black, [s * w0 * 0.85, -1.5, z0], [s * w1 * 0.85, -1.5, z1], [s * w1, 1.6, z1], [s * w0, 1.6, z0], [s, 0, 0]);
      m.box(C.paint, 0.06, 0.25, Math.abs(z1 - z0) + 0.05, s * ((w0 + w1) / 2 + 0.02), 1.45, (z0 + z1) / 2);
      // The rail round her deck: a post at each section and a top rail (none where the paddle boxes and the saloon are).
      const zm = (z0 + z1) / 2;
      if (Math.abs(zm) > 7.2 && !(zm > 3.8 && zm < 14.2) && w0 > 0.6) {
        m.post(RAIL, 0.035, 0.035, 1.6, 2.6, s * (w0 - 0.08), z0, 4);
        m.rod(RAIL, 0.04, [s * (w0 - 0.08), 2.6, z0], [s * (w1 - 0.08), 2.6, z1], 4);
      }
    }
    quad(m, C.woodPale, [-w0, 1.6, z0], [w0, 1.6, z0], [w1, 1.6, z1], [-w1, 1.6, z1], [0, 1, 0]);
  }
  for (const s of [-1, 1]) {
    // The sponsons: her deck carried out to the paddle boxes, fore and aft of them, with a white edge and a rail.
    for (const e of [-1, 1]) {
      const zi = e * 3.3;
      const zo = e * 7.4;
      quad(m, C.woodPale, [s * 3.5, 1.62, zi], [s * 7.0, 1.62, zi], [s * 3.5, 1.62, zo], [s * 3.5, 1.62, zo], [0, 1, 0]);
      quad(m, C.woodPale, [s * 3.5, 1.62, zo], [s * 7.0, 1.62, zi], [s * 3.5, 1.62, zi], [s * 3.5, 1.62, zi], [0, 1, 0]);
      m.rod(C.paint, 0.12, [s * 7.0, 1.5, zi], [s * 3.5, 1.5, zo], 4);
      m.rod(RAIL, 0.04, [s * 7.0, 2.6, zi], [s * 3.55, 2.6, zo], 4);
      for (const f of [0, 0.33, 0.66]) m.post(RAIL, 0.035, 0.035, 1.6, 2.6, s * (7.0 - 3.5 * f), zi + (zo - zi) * f, 4);
      // Her belting under the sponson, black.
      m.rod(C.black, 0.18, [s * 6.9, 1.2, zi], [s * 3.6, 0.9, zo], 4);
    }
    // The paddle box: white, standing 2.6 m over her deck and well clear of her side, so that it shows over the saloon
    // and the boats from astern (ends: from there she read as a launch); a dark rim round its curve, a fan of radial
    // vents and a boss at the hub. Her solids follow it (free.ts and m5.ts: 'paddles').
    const PR = STEAMER_PADDLE.r;
    const PY = STEAMER_PADDLE.hub;
    const shape = new THREE.Shape();
    shape.absarc(0, PY, PR, 0, Math.PI, false);
    shape.lineTo(-PR, 0.2);
    shape.lineTo(PR, 0.2);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 3.4, bevelEnabled: false, curveSegments: 22 }).rotateY(Math.PI / 2).translate(s > 0 ? 3.6 : -7.0, 0, 0);
    m.add(geo, C.paint);
    const rim = new THREE.Shape();
    rim.absarc(0, PY, PR + 0.14, 0, Math.PI, false);
    rim.absarc(0, PY, PR - 0.24, Math.PI, 0, true);
    m.add(new THREE.ExtrudeGeometry(rim, { depth: 3.6, bevelEnabled: false, curveSegments: 22 }).rotateY(Math.PI / 2).translate(s > 0 ? 3.5 : -7.1, 0, 0), C.black);
    // The vents: dark slots fanning out from the hub, as on every Cosens box.
    for (let k = 0; k < 11; k++) {
      const a = (k / 10) * Math.PI * 0.8 + Math.PI * 0.1;
      m.rod(C.black, 0.11, [s * 7.06, PY + Math.sin(a) * 1.15, -Math.cos(a) * 1.15], [s * 7.06, PY + Math.sin(a) * (PR - 0.45), -Math.cos(a) * (PR - 0.45)], 4);
    }
    const boss = new THREE.CircleGeometry(0.85, 14, 0, Math.PI).rotateY((s * Math.PI) / 2).translate(s * 7.08, PY, 0);
    m.add(boss, C.greenDark);
    // The name on a white band at the foot of the box (the atlas's board).
    const x = s * 7.09;
    const z0 = s > 0 ? 2.6 : -2.6;
    quad(m, C.white, [x, 0.25, z0], [x, 0.25, -z0], [x, 0.8, -z0], [x, 0.8, z0], [s, 0, 0], atlas(), 'sname');
    // A boat in davits each side, aft of the paddle box: a white boat, a varnished gunwale, two davits.
    const bx = s * 4.25;
    const boat = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.8, 0.6, 2.6).translate(bx, 3.1, 7.6);
    m.add(boat, C.paint);
    m.box(C.wood, 1.5, 0.08, 5.0, bx, 3.12, 7.6);
    m.box(0x6a6e6c, 1.3, 0.05, 4.4, bx, 3.14, 7.6);
    for (const dz of [5.6, 9.6]) {
      m.rod(C.paint, 0.06, [s * 3.45, 1.6, dz], [s * 3.6, 4.0, dz], 5);
      m.rod(C.paint, 0.06, [s * 3.6, 4.0, dz], [bx, 4.0, dz], 5);
      m.rod(C.rope, 0.02, [bx, 4.0, dz], [bx, 3.15, dz], 3);
    }
  }
  // The bridge across between the paddle boxes, on their tops, with its rail and a canvas dodger; under it, amidships,
  // a small deckhouse with windows and a door.
  const BY = STEAMER_PADDLE.hub + STEAMER_PADDLE.r;
  m.box(C.woodPale, 14.2, 0.14, 1.5, 0, BY, 0.2);
  m.box(C.paint, 14.3, 0.1, 0.08, 0, BY - 0.05, 0.95);
  for (let k = -7; k <= 7; k += 1.4) m.post(RAIL, 0.035, 0.035, BY + 0.07, BY + 1.0, k, -0.5, 4);
  m.rod(RAIL, 0.045, [-7, BY + 1.0, -0.5], [7, BY + 1.0, -0.5], 4);
  m.box(0xe4dcc6, 4.4, 0.7, 0.04, 0, BY + 0.45, -0.52);
  m.box(C.wood, 0.5, 0.95, 0.5, 0, BY + 0.55, 0.3);
  m.post(C.woodDark, 0.38, 0.38, BY + 0.7, BY + 0.76, 0, 0.0, 10);
  m.box(C.cream, 3.2, 1.95, 1.4, 0, 2.6, 0.2);
  for (const s of [-1, 1]) m.box(C.glass, 0.04, 0.55, 0.8, s * 1.62, 2.95, 0.2);
  m.box(C.glass, 0.9, 0.55, 0.04, 0.8, 2.95, -0.52);
  m.box(C.woodDark, 0.8, 1.6, 0.04, -0.7, 2.4, 0.92);
  // The funnel: tall, raked aft and buff with a black top, a band below the top and one at the bridge; the steam pipe
  // close aft of it. Her solids follow it (STEAMER_FUNNEL).
  const F = STEAMER_FUNNEL;
  const fz = (y: number) => -F.base + ((y - F.y0) / (F.y1 - F.y0)) * F.rake;
  m.rod(FUNNEL, F.r, [0, F.y0, fz(F.y0)], [0, F.y1 - 1.1, fz(F.y1 - 1.1)], 18);
  m.rod(C.black, F.r + 0.03, [0, F.y1 - 1.1, fz(F.y1 - 1.1)], [0, F.y1, fz(F.y1)], 18);
  for (const y of [F.y1 - 1.6, BY + 0.9]) m.rod(C.iron, F.r + 0.05, [0, y, fz(y)], [0, y + 0.14, fz(y + 0.14)], 18);
  m.rod(0xc9b98e, 0.09, [0, F.y0, fz(F.y0) + F.r + 0.15], [0, F.y1 - 0.2, fz(F.y1 - 0.2) + F.r + 0.15], 6);
  for (const s of [-1, 1]) {
    m.post(C.paint, 0.22, 0.22, 1.6, 3.2, s * 1.7, -3.4, 8);
    m.add(new THREE.SphereGeometry(0.4, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(s * 1.7, 3.35, -3.5), C.paint);
    m.add(new THREE.CircleGeometry(0.3, 8).translate(s * 1.7, 3.35, -3.88).rotateY(0), C.black);
  }
  // The saloon aft: cream, a dark dado, windows in white frames, a white roof with a rail round it (the station
  // stands on the roof: src/gull/game/free.ts), a lifebelt at its fore end.
  m.box(C.cream, 5.2, 2.2, 10, 0, 2.7, 9);
  m.box(C.brown, 5.24, 0.45, 10.04, 0, 1.83, 9);
  for (const s of [-1, 1])
    for (let k = 0; k < 7; k++) {
      m.box(C.paint, 0.04, 0.82, 1.08, s * 2.61, 2.95, 4.8 + k * 1.3);
      m.box(C.glass, 0.04, 0.64, 0.88, s * 2.63, 2.95, 4.8 + k * 1.3);
    }
  m.box(C.glass, 2.6, 0.64, 0.04, 0, 2.95, 13.99);
  m.box(C.paint, 5.6, 0.15, 10.4, 0, 3.85, 9);
  for (const s of [-1, 1]) {
    m.rod(RAIL, 0.04, [s * 2.7, 4.7, 4.0], [s * 2.7, 4.7, 14.0], 4);
    for (let z = 4; z <= 14.01; z += 2) m.post(RAIL, 0.035, 0.035, 3.92, 4.7, s * 2.7, z, 4);
  }
  m.rod(RAIL, 0.04, [-2.7, 4.7, 14.0], [2.7, 4.7, 14.0], 4);
  lifebelt(m, [1.6, 2.9, 3.98], Math.PI, 0.33);
  // One tall mast forward, a yard across it, and its stays to the stem and aft to the bridge.
  m.post(C.wood, STEAMER_MAST.r, 0.07, STEAMER_MAST.y0, STEAMER_MAST.y1, 0, -STEAMER_MAST.at, 6); // solid: steamerSolids (game/m5.ts)
  m.rod(C.wood, 0.05, [-2.4, 10.8, -14], [2.4, 10.8, -14], 4);
  m.rod(C.rope, 0.02, [0, 13.2, -14], [0, 2.2, -25.4], 3);
  for (const s of [-1, 1]) m.rod(C.rope, 0.02, [0, 12.5, -14], [s * 3.2, 1.7, -11], 3);
  // A tarpaulin over her forward hatch, laid up.
  m.box(0x4a5640, 3, 0.4, 4, 0, 1.8, -8);
  // Gull Britannia: (vessels) her gear, after her solid parts: drawing only (her measured shape as a lying vessel reads
  // the first `solidCount` vertices, and File 5's solids are steamerSolids) and drawn close to (nearDetail.ts).
  const solid = m.vertices;
  steamerGear(m, half, L);
  g.add(markSolid(meshOf(m.build(), MAT().paint, 'steamer'), solid));
}

/**
 * Gull Britannia: (vessels) PS Duke of Devonshire's gear seen close to (O-68), all of it drawing only: the seams of
 * her deck planking and of her side plating, slatted seats along her rails fore and aft and round her stern, bitts and
 * fairleads at the bow and the quarters, an anchor in each hawse, the funnel's stays, the wheel and the telegraph on
 * the bridge and its bell, the lifeboats' thwarts and falls' blocks, and the awning stanchions over the after deck.
 * `half(t)` is her hull's half-breadth at t (0 bow … 1 stern, as buildSteamer lofts it), L her length.
 */
function steamerGear(m: Mesher, half: (t: number) => number, L: number): void {
  const RAIL = 0xe9e6dc;
  const at = (z: number) => Math.max(0.05, half((L / 2 - z) / L));
  const clear = (z: number) => Math.abs(z) > 7.6 && !(z > 3.6 && z < 14.4);
  // The deck's seams: fore and aft, every 0.45 m, each run as long as the deck is wider than it there.
  for (let x = 0.225; x < 3.4; x += 0.45) {
    for (const s of [-1, 1]) {
      let z0: number | undefined;
      for (let z = -L / 2; z <= L / 2 + 0.01; z += 0.5) {
        const inside = at(z) - 0.15 > x;
        if (inside && z0 === undefined) z0 = z;
        if ((!inside || z > L / 2 - 0.5) && z0 !== undefined) {
          const z1 = inside ? z : z - 0.5;
          if (z1 - z0 > 0.6) m.box(0x6f5a40, 0.025, 0.012, z1 - z0, s * x, 1.606, (z0 + z1) / 2);
          z0 = undefined;
        }
      }
    }
  }
  // Her side plating: a seam along at 0.4 m under the white strake, and the butts every 2.6 m.
  for (const s of [-1, 1]) {
    for (let z = -L / 2 + 2; z < L / 2 - 1.5; z += 2.6) {
      const w = at(z);
      m.box(0x0b0c0d, 0.012, 2.2, 0.035, s * (w * 0.955 + 0.012), 0.2, z);
    }
    for (let z = -L / 2 + 2; z < L / 2 - 2; z += 2) {
      const w0 = at(z);
      const w1 = at(z + 2);
      const y = 0.95;
      const f = (y + 1.5) / 3.1;
      m.rod(0x0b0c0d, 0.014, [s * (w0 * (0.85 + 0.15 * f) + 0.012), y, z], [s * (w1 * (0.85 + 0.15 * f) + 0.012), y, z + 2], 3);
    }
  }
  // Slatted seats along the rails where the deck is open, facing inboard, and across her stern.
  const seat = (x: number, z0: number, z1: number, face: number) => {
    const zm = (z0 + z1) / 2;
    const len = z1 - z0;
    for (const k of [0, 1, 2]) m.box(0x8a5a32, 0.09, 0.03, len, x + face * (0.08 + k * 0.11), 2.05, zm);
    for (const k of [0, 1]) m.box(0x8a5a32, 0.025, 0.09, len, x - face * 0.02, 2.25 + k * 0.14, zm);
    for (let z = z0 + 0.2; z < z1; z += 1.3) {
      m.box(0x2b2d30, 0.04, 0.45, 0.04, x + face * 0.3, 1.82, z);
      m.box(0x2b2d30, 0.04, 0.8, 0.04, x - face * 0.02, 2.0, z);
    }
  };
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [
      [-21, -16.6],
      [-12.8, -10.2],
      [15.4, 20.6],
    ] as const) {
      const w = Math.min(at(z0), at(z1));
      if (w > 1.2 && clear(z0) && clear(z1)) seat(s * (w - 0.42), z0, z1, -s);
    }
  }
  // Bitts and fairleads at the bow and the quarters, and an anchor in each hawse.
  for (const z of [-L / 2 + 3.2, L / 2 - 3.4]) {
    for (const s of [-1, 1]) {
      const x = s * Math.max(0.35, at(z) - 0.55);
      for (const d of [-0.2, 0.2]) m.post(C.iron, 0.11, 0.11, 1.6, 2.05, x, z + d, 8);
      m.box(C.iron, 0.3, 0.03, 0.7, x, 1.62, z);
      const fz = z + (z < 0 ? -0.8 : 0.8);
      m.box(C.iron, 0.12, 0.14, 0.34, s * (at(fz) - 0.09), 1.68, fz);
    }
  }
  for (const s of [-1, 1]) {
    const z = -L / 2 + 2.6;
    const x = s * (at(z) + 0.04);
    m.box(0x1f2022, 0.07, 0.75, 0.1, x, 0.75, z);
    m.box(0x1f2022, 0.09, 0.12, 0.55, x, 0.38, z);
    for (const e of [-1, 1]) m.box(0x1f2022, 0.07, 0.36, 0.13, x, 0.52, z + e * 0.26);
  }
  // The funnel's stays: two a side from a band under its top to the deck, clear of the bridge and the saloon.
  const F = STEAMER_FUNNEL;
  const ty = F.y1 - 1.55;
  const tz = -F.base + ((ty - F.y0) / (F.y1 - F.y0)) * F.rake;
  for (const s of [-1, 1])
    for (const dz of [-4.2, 3.0]) {
      const fz = -F.base + dz;
      m.rod(0x2b2d30, 0.014, [s * F.r * 0.9, ty, tz], [s * Math.min(3.0, at(fz) - 0.3), 1.62, fz], 3);
    }
  // On the bridge: the wheel (a ring of spokes) on its pedestal, the engine-room telegraph beside it, the bell.
  const BY = STEAMER_PADDLE.hub + STEAMER_PADDLE.r;
  const wheel = new THREE.TorusGeometry(0.42, 0.025, 4, 16);
  m.add(wheel.translate(0, BY + 1.2, 0.05), C.woodDark);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    m.rod(C.woodDark, 0.015, [0, BY + 1.2, 0.05], [Math.cos(a) * 0.52, BY + 1.2 + Math.sin(a) * 0.52, 0.05], 3);
  }
  m.post(0xb08a45, 0.08, 0.1, BY + 0.07, BY + 1.0, 1.1, 0.2, 8);
  m.add(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 12).rotateX(Math.PI / 2).translate(1.1, BY + 1.12, 0.2), 0xb08a45);
  m.add(new THREE.CylinderGeometry(0.06, 0.12, 0.16, 8).translate(-1.4, BY + 1.18, -0.5), 0xc9a24a);
  // The lifeboats: three thwarts each, and a block at each davit's head for the falls.
  for (const s of [-1, 1]) {
    const bx = s * 4.25;
    for (const dz of [-1.3, 0, 1.3]) m.box(C.wood, 1.25, 0.04, 0.2, bx, 3.02, 7.6 + dz);
    for (const dz of [5.6, 9.6]) m.box(C.iron, 0.1, 0.18, 0.1, bx, 3.95, dz);
  }
  // Awning stanchions over the after deck (no awning: she is laid up, or it is fine), with a ridge wire between.
  for (const s of [-1, 1]) {
    const pts: [number, number][] = [];
    for (let z = 15.2; z < L / 2 - 3; z += 2.2) pts.push([s * (at(z) - 0.12), z]);
    for (const [x, z] of pts) m.post(RAIL, 0.03, 0.03, 2.6, 3.9, x, z, 5);
    for (let i = 1; i < pts.length; i++) m.rod(RAIL, 0.012, [pts[i - 1]![0], 3.9, pts[i - 1]![1]], [pts[i]![0], 3.9, pts[i]![1]], 3);
  }
}

/** The Marshal's staff car: a long black saloon on whitewall tyres, chrome, a pennant on the wing. */
function buildCar(g: THREE.Group): void {
  const m = new Mesher();
  const body = new THREE.Shape();
  body.moveTo(-2.3, 0.3);
  body.lineTo(2.3, 0.3);
  body.lineTo(2.35, 0.75);
  body.lineTo(1.4, 0.9);
  body.lineTo(0.9, 1.45);
  body.lineTo(-0.9, 1.5);
  body.lineTo(-1.5, 0.95);
  body.lineTo(-2.3, 0.85);
  body.closePath();
  m.add(new THREE.ExtrudeGeometry(body, { depth: 1.7, bevelEnabled: false }).translate(0, 0, -0.85).rotateY(Math.PI / 2), C.black);
  for (const s of [-1, 1]) m.box(C.glass, 0.02, 0.4, 1.6, s * 0.86, 1.18, 0.05);
  m.box(C.glass, 1.5, 0.4, 0.02, 0, 1.18, -0.95);
  for (const [x, z] of [
    [-0.8, -1.45],
    [0.8, -1.45],
    [-0.8, 1.45],
    [0.8, 1.45],
  ] as const) {
    m.add(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16).rotateZ(Math.PI / 2).translate(x, 0.34, z), C.black);
    m.add(new THREE.CylinderGeometry(0.2, 0.2, 0.23, 14).rotateZ(Math.PI / 2).translate(x, 0.34, z), C.paint);
  }
  m.box(0xb9bbb6, 1.7, 0.12, 0.08, 0, 0.45, -2.33);
  m.box(0xb9bbb6, 1.7, 0.12, 0.08, 0, 0.45, 2.33);
  m.box(0x8a8c88, 0.9, 0.3, 0.05, 0, 0.62, -2.35);
  m.post(0xb9bbb6, 0.01, 0.01, 0.9, 1.4, 0.75, -2.1, 4);
  m.box(C.red, 0.01, 0.16, 0.26, 0.75, 1.3, -1.98);
  g.add(meshOf(m.build(), MAT().paint, 'car'));
}

/** The Kingswear gate: white posts, a white lattice gate folded back along the road, a red disc on it. */
function buildGate(g: THREE.Group): void {
  const m = new Mesher();
  m.post(C.paint, 0.14, 0.13, 0, 1.7, 0, 0, 12);
  m.post(C.paint, 0.14, 0.13, 0, 1.7, 9.2, 0, 12);
  for (const x of [0, 9.2]) m.add(new THREE.SphereGeometry(0.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, 1.7, 0), C.paint);
  lattice(m, C.paint, [0.15, 0, -0.1], [0.15, 0, -3.3], 1.2, 0.5, 0.03);
  m.add(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 18).rotateZ(Math.PI / 2).translate(0.2, 0.75, -1.7), C.red);
  g.add(meshOf(m.build(), MAT().paint, 'gate'));
}

/**
 * Britannia Halt: a short timber platform on trestles beside the line (to its −x side), planked, its edge whitened;
 * a paling fence along the back, a small shelter at the far end, a bench, and the nameboard on two posts.
 */
function buildHalt(g: THREE.Group): void {
  const at = atlas();
  const m = new Mesher();
  const hw = 1.3;
  const hl = 8;
  // The deck: planks across, on joists and a trestle of posts with braces, down to the ground 1.2 m below.
  cellGrid(m, C.white, steps(-hl, hl, 2), [-hw, hw], (z, x) => [x, 0, z], [0, 1, 0], at, 'planks');
  m.box(C.paint, 0.3, 0.04, 2 * hl, -hw + 0.15, 0.02, 0);
  for (const s of [-1, 1]) m.box(C.woodDark, 0.15, 0.25, 2 * hl, s * (hw - 0.08), -0.15, 0);
  for (let z = -hl + 0.4; z <= hl - 0.3; z += 2) {
    for (const x of [-hw + 0.2, hw - 0.2]) m.box(C.woodDark, 0.18, 1.2, 0.18, x, -0.6, z);
    m.rod(C.woodDark, 0.05, [-hw + 0.2, -1.1, z], [hw - 0.2, -0.25, z], 4);
    m.box(C.woodDark, 2 * hw, 0.18, 0.15, 0, -0.3, z);
  }
  // A fence of white palings along the back, with a gap and steps at the near end.
  for (let z = -hl + 1.8; z < hl - 0.2; z += 0.18) m.box(C.paint, 0.03, 1.0 + (Math.round(z / 0.18) % 2) * 0.06, 0.07, hw - 0.05, 0.5, z);
  for (const y of [0.35, 0.85]) m.box(C.paint, 0.04, 0.08, 2 * hl - 2, hw - 0.09, y, 0.8);
  for (let k = 0; k < 5; k++) m.box(C.woodDark, 1.1, 0.06, 0.3, hw - 0.7, -0.25 - k * 0.22, -hl - 0.15 - k * 0.3);
  // The shelter: a small timber hut open to the line, a pitched felt roof.
  const sz = 5.6;
  m.box(C.green, 0.08, 2.2, 2.4, hw - 0.1, 1.1, sz);
  for (const e of [-1, 1]) m.box(C.green, 1.1, 2.2, 0.08, hw - 0.6, 1.1, sz + e * 1.2);
  m.box(C.woodDark, 1.4, 0.05, 2.6, hw - 0.6, 2.35, sz);
  for (const s of [-1, 1]) m.add(new THREE.BoxGeometry(0.85, 0.05, 2.7).rotateZ(s * 0.45).translate(hw - 0.6 + s * 0.36, 2.5, sz), 0x2e2b28);
  m.box(C.wood, 0.4, 0.05, 1.8, hw - 0.35, 0.45, sz);
  for (const dz of [-0.75, 0.75]) m.box(C.woodDark, 0.35, 0.45, 0.05, hw - 0.35, 0.22, sz + dz);
  // A bench in the open, and the nameboard on two posts facing the line.
  m.box(C.wood, 0.4, 0.05, 1.6, hw - 0.5, 0.45, -1);
  m.box(C.wood, 0.05, 0.35, 1.6, hw - 0.3, 0.7, -1);
  for (const dz of [-0.7, 0.7]) m.box(C.iron, 0.4, 0.45, 0.05, hw - 0.5, 0.22, -1 + dz);
  for (const z of [-3.4, -0.6]) m.post(C.woodDark, 0.05, 0.05, 0, 2.3, 0.55, z, 6);
  quad(m, C.white, [0.49, 1.75, -3.55], [0.49, 1.75, -0.45], [0.49, 2.25, -0.45], [0.49, 2.25, -3.55], [-1, 0, 0], at, 'halt');
  quad(m, C.white, [0.61, 1.75, -0.45], [0.61, 1.75, -3.55], [0.61, 2.25, -3.55], [0.61, 2.25, -0.45], [1, 0, 0], at, 'halt');
  m.box(C.woodDark, 0.1, 0.56, 3.2, 0.55, 2.0, -2);
  g.add(meshOf(m.build(), MAT().paint, 'halt'));
}

/** One car of a Class 116 unit, its middle at z = 0, its rail level at y = 0; `cab` +1 or −1 is the end with a cab. */
function dmuCar(m: Mesher, lit: Mesher, at: Atlas, z0: number, cab: number, power: boolean): void {
  const L = 20.4;
  const prof: [number, number][] = [
    [1.36, 0.95],
    [1.41, 1.25],
    [1.41, 3.3],
    [1.3, 3.6],
    [0.92, 3.8],
    [0.0, 3.88],
  ];
  // The sides, painted (doors and windows), and the roof.
  for (const s of [-1, 1]) {
    const u0 = s > 0 ? 0 : 1;
    const u1 = 1 - u0;
    quad(m, C.white, [s * 1.41, 0.95, z0 + L / 2], [s * 1.41, 0.95, z0 - L / 2], [s * 1.41, 3.3, z0 - L / 2], [s * 1.41, 3.3, z0 + L / 2], [s, 0, 0], at, 'dmuSide', [u0, 0, u1, 1]);
    for (let i = 2; i + 1 < prof.length; i++) {
      const [c0, y0] = prof[i]!;
      const [c1, y1] = prof[i + 1]!;
      quad(m, C.white, [s * c0, y0, z0 + L / 2], [s * c0, y0, z0 - L / 2], [s * c1, y1, z0 - L / 2], [s * c1, y1, z0 + L / 2], [s * (y1 - y0), Math.abs(c0 - c1), 0], at, 'roof');
    }
    quad(m, C.dmu, [s * 1.36, 0.95, z0 + L / 2], [s * 1.36, 0.95, z0 - L / 2], [s * 1.41, 1.25, z0 - L / 2], [s * 1.41, 1.25, z0 + L / 2], [s, -0.3, 0], undefined);
  }
  // The ends: a cab (windows, route indicator, the yellow panel) or a plain end with its windows.
  for (const e of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(-1.41, 0.95);
    for (const [c, y] of prof) shape.lineTo(c, y);
    for (let i = prof.length - 2; i >= 0; i--) shape.lineTo(-prof[i]![0], prof[i]![1]);
    const g = new THREE.ShapeGeometry(shape, 2);
    const uv = g.getAttribute('uv');
    const front = e === cab;
    for (let i = 0; i < uv.count; i++) {
      const [u, v] = at.uv(front ? 'dmuFront' : 'dmuEnd', (uv.getX(i) + 1.41) / 2.82, (uv.getY(i) - 0.95) / 2.95);
      uv.setXY(i, u, v);
    }
    if (e > 0) g.rotateY(Math.PI);
    g.translate(0, 0, z0 - e * (L / 2));
    m.add(g, C.white, undefined, { uv: 'own' });
    if (front) {
      const zf = z0 - e * (L / 2 + 0.01);
      for (const s of [-1, 1]) {
        m.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12).rotateX(Math.PI / 2).translate(s * 0.87, 1.05, zf - e * 0.42), C.black);
        m.add(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8).rotateX(Math.PI / 2).translate(s * 0.87, 1.05, zf - e * 0.2), C.black);
        light(lit, [s * 0.95, 1.55, zf - e * 0.02], 0.05, [2.6, 2.5, 2.1]);
      }
      m.box(C.black, 0.25, 0.25, 0.4, 0, 0.95, zf - e * 0.2);
      m.box(C.iron, 0.04, 0.04, 0.5, 0.35, 0.85, zf - e * 0.25, 0.6);
    }
  }
  // Underframe: the solebar, equipment boxes, fuel tanks, the engines (on a power car); the bogies.
  m.box(C.black, 2.5, 0.25, L - 0.6, 0, 0.83, z0);
  for (let k = -3; k <= 3; k++) if (Math.abs(k) > 1 || power) m.box(0x262626, 1.8, 0.45, 1.6, 0, 0.5, z0 + k * 2.1);
  for (const bz of [-7.0, 7.0]) {
    m.box(0x202020, 2.3, 0.35, 2.8, 0, 0.55, z0 + bz);
    for (const wz of [-1.1, 1.1])
      for (const s of [-1, 1]) {
        m.add(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 14).rotateZ(Math.PI / 2).translate(s * 0.75, 0.46, z0 + bz + wz), 0x303030);
        m.box(0x1a1a1a, 0.1, 0.25, 0.6, s * 0.95, 0.6, z0 + bz + wz);
      }
    for (const s of [-1, 1]) m.add(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 8).translate(s * 1.05, 0.55, z0 + bz), 0x3a3a3a);
  }
  // On the roof: exhausts (a power car), ventilators along the middle, the gutter.
  if (power) for (const dz of [-3, 3]) m.post(C.black, 0.07, 0.06, 3.8, 4.25, 0.5, z0 + dz, 8);
  for (let dz = -L / 2 + 1.5; dz < L / 2 - 1; dz += 2.2) m.add(new THREE.SphereGeometry(0.16, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1.3).translate(0, 3.86, z0 + dz), 0x5a5e5c);
  for (const s of [-1, 1]) m.box(0x4a4e4c, 0.05, 0.05, L, s * 1.38, 3.33, z0);
}

/** The 07.05: a three-car Class 116 unit, plain green, small yellow panels on the cab ends. */
function buildTrain(g: THREE.Group): void {
  const at = atlas();
  const m = new Mesher();
  const lit = new Mesher();
  const L = 20.4;
  const gap = 0.6;
  dmuCar(m, lit, at, -(L + gap), 1, true);
  dmuCar(m, lit, at, 0, 0, false);
  dmuCar(m, lit, at, L + gap, -1, true);
  // The cars coupled: a short bellows of black between each pair.
  for (const z of [-(L + gap) / 2, (L + gap) / 2]) m.box(C.black, 1.4, 2.2, gap + 0.05, 0, 2.2, z);
  g.add(meshOf(m.build(), MAT().paint, 'dmu'));
  g.add(meshOf(lit.build(), MAT().lights, 'dmu-lights', false));
}

// ------------------------------------------------------------------ the entry points

export function buildM5Prop(p: Prop): THREE.Group {
  // Gull Britannia: (vessels) the bridge's and the steamer's gear drawn within 90 m (each is 40 to 52 m long).
  return nearOnly(buildM5PropWhole(p), 90);
}

function buildM5PropWhole(p: Prop): THREE.Group {
  const g = new THREE.Group();
  switch (p.kind) {
    case 'floating_bridge':
      buildFerry(g);
      break;
    case 'kulik_net':
      buildNet(g);
      break;
    case 'dachshund':
      buildDog(g, p.data?.['buttons'] !== undefined);
      break;
    case 'paddle_steamer':
      buildSteamer(g, p);
      break;
    case 'staff_car':
      buildCar(g);
      break;
    case 'ferry_gate':
      buildGate(g);
      break;
    case 'halt':
      buildHalt(g);
      break;
    case 'dmu':
      buildTrain(g);
      break;
  }
  return g;
}

const Q = new THREE.Quaternion();
const UPV = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3();
const B2 = new THREE.Vector3();

/**
 * What changes: her paddles and ramps (and their chains), her ensign in the wind and the splats on her, the dog's
 * gait. `wind` is the air where the prop is (m/s, where it blows to).
 */
export function syncM5Prop(o: THREE.Object3D, p: Prop, dt: number, wind?: { e: number; n: number }): void {
  const d = p.data ?? {};
  if (p.kind === 'floating_bridge') {
    const turn = (d['paddle'] as number) ?? 0;
    for (const c of o.children) {
      if (c.name === 'wheel') c.rotation.x = -turn;
      else if (c.name === 'ensign' && wind) {
        const t = ((c.userData.t as number | undefined) ?? 0) + dt;
        c.userData.t = t;
        const { yaw, aws } = flagYaw(Math.atan2(-wind.e, -wind.n), Math.hypot(wind.e, wind.n), p.yaw, 0);
        c.rotation.y = yaw + flagSwing(aws, t, 1.7);
        hangFlag(c.children[0]!, c.rotation.y, flagDroop(aws));
      }
    }
    for (const [n, k] of [
      ['ramp-k', 'rampK'],
      ['ramp-d', 'rampD'],
    ] as const) {
      const r = o.getObjectByName(n);
      const end = n === 'ramp-k' ? 1 : -1;
      if (!r) continue;
      r.rotation.x += ((d[k] ? -0.22 : 0.18) * end - r.rotation.x) * Math.min(1, dt * 1.5);
      // The chains: from the gallows beam to the eyes at the ramp's end, wherever it now is.
      const len = RAMP_END - HALF_LEN;
      for (const s of [-1, 1]) {
        const ch = o.getObjectByName(`chain:${n}:${s}`);
        if (!ch) continue;
        B2.set(s * (RAMP_HALF - 0.2), 0.15, -end * (len - 0.3)).applyEuler(r.rotation).add(r.position);
        A.set(s * (RAMP_HALF - 0.2), 5.95, -end * (HALF_LEN - 0.6));
        ch.position.copy(B2);
        const dist = A.distanceTo(B2);
        Q.setFromUnitVectors(UPV, A.sub(B2).normalize());
        ch.quaternion.copy(Q);
        ch.scale.set(1, dist, 1);
      }
    }
    const sp = o.getObjectByName('splats');
    const list = (d['splats'] as { x: number; c: number; up: number }[] | undefined) ?? [];
    if (sp) {
      while (sp.children.length < list.length) sp.add(new THREE.Mesh(SPLAT_GEO, MAT().poop));
      sp.children.forEach((s, i) => {
        const q = list[i];
        s.visible = !!q;
        if (q) s.position.set(...F(q.x, q.c, q.up + 0.02));
      });
    }
  } else if (p.kind === 'dachshund') syncDog(o, p, dt);
}
