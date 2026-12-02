/**
 * File 5's props (src/gull/game/m5.ts), drawn: the Higher Ferry as she was in 1967 (the floating bridge No. 7 of
 * 1960: a black pontoon, a paddle box each side with its wheel turning, a narrow two-storey white control tower,
 * lattice gates at each end, the ramps), the chalk circle on her deck, Kulik's net, Oberst the dachshund, the laid-up
 * paddle steamer, the Marshal's staff car, the Kingswear gate, Britannia Halt and the 07.05 (a two-car green diesel
 * unit).
 *
 * Every prop's frame: −z ahead along its heading, +x to its right, y up from its `pos`. The ferry's parts come from the
 * same list the game collides with (src/gull/game/m5ferry.ts), heights from her deck.
 */
import * as THREE from 'three';
import { CIRCLE, HALF_BEAM, HALF_LEN, PADDLE_PORT, PADDLE_STBD, PARTS, RAMP_END, RAMP_HALF, TOWER } from '../game/m5ferry';
import type { Prop } from '../game/mission';

export const M5_PROPS = new Set(['floating_bridge', 'kulik_net', 'dachshund', 'paddle_steamer', 'staff_car', 'ferry_gate', 'halt', 'dmu']);

const M = (color: number, rough = 0.75, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });

let mats: ReturnType<typeof makeMats> | undefined;
function makeMats() {
  return {
    hull: M(0x1d2224, 0.7),
    deck: M(0x5a5a55, 0.95),
    planks: M(0x7b6a52, 0.9),
    white: M(0xe8e6de, 0.6),
    cream: M(0xd9d1b8, 0.7),
    red: M(0x8e2a20, 0.6),
    grey: M(0x7d8285, 0.6, { metalness: 0.3 }),
    iron: M(0x2b2d30, 0.5, { metalness: 0.4 }),
    glass: M(0x2d3c46, 0.15, { metalness: 0.3 }),
    chalk: new THREE.MeshBasicMaterial({ color: 0xf4f3ee }),
    poop: M(0xf4f3ea, 0.35),
    dog: M(0x8a4b22, 0.7),
    dogDark: M(0x4f2a12, 0.75),
    collar: M(0xa3261b, 0.5),
    brass: M(0xb08a3a, 0.35, { metalness: 0.6 }),
    net: new THREE.MeshStandardMaterial({ color: 0x5c5340, roughness: 0.9, wireframe: true }),
    green: M(0x2f5a3a, 0.55),
    yellow: M(0xd6b43a, 0.6),
    black: M(0x141516, 0.4, { metalness: 0.3 }),
    buff: M(0xc9a96e, 0.7),
    stone: M(0x8a8478, 0.95),
    wood: M(0x6b4f33, 0.85),
  };
}
const MAT = () => (mats ??= makeMats());

function box(parent: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, name?: string): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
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

/** Painted words on a board. */
function board(text: string, w: number, h: number, bg: string, fg: string): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.max(32, Math.round((512 * h) / w));
  const x = c.getContext('2d')!;
  x.fillStyle = bg;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = fg;
  x.font = `bold ${Math.round(c.height * 0.62)}px Georgia, serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 256, c.height / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
}

/** A lattice (gates, the tower's rails): bars in a frame, `w` wide and `h` high, in the x-y plane. */
function lattice(parent: THREE.Object3D, w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  box(g, w, 0.06, 0.06, mat, 0, h, 0);
  box(g, w, 0.06, 0.06, mat, 0, 0.05, 0);
  const n = Math.max(2, Math.round(w / 0.45));
  for (let i = 0; i <= n; i++) {
    const bx = -w / 2 + (w * i) / n;
    const bar = box(g, 0.04, Math.hypot(h, w / n), 0.04, mat, bx + w / n / 2, h / 2, 0);
    bar.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(w / n, h);
    if (i === n) bar.visible = false;
  }
  for (const s of [-w / 2, w / 2]) box(g, 0.07, h, 0.07, mat, s, h / 2, 0);
  parent.add(g);
  return g;
}

// ------------------------------------------------------------------ the floating bridge

/** Her frame (x along to Kingswear, c across to the right, up from the deck) to the prop's. */
const F = (x: number, c: number, up: number) => new THREE.Vector3(c, up, -x);

function paddleWheel(T: ReturnType<typeof MAT>): THREE.Group {
  const w = new THREE.Group();
  w.name = 'wheel';
  const r = 1.7;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const f = box(w, 0.9, 0.08, 0.45, T.wood, 0, Math.sin(a) * r, Math.cos(a) * r);
    f.rotation.x = a;
    const spoke = box(w, 0.06, 0.06, r, T.iron, 0, Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5);
    spoke.rotation.x = a;
  }
  const hub = cyl(w, 0.22, 0.22, 1.1, T.iron, 0, 0, 0);
  hub.rotation.z = Math.PI / 2;
  return w;
}

function buildFerry(g: THREE.Group): void {
  const T = MAT();
  // The pontoon: a black hull, the car deck in grey, planked walkways along each side.
  for (const p of PARTS) {
    const w = p.c1 - p.c0;
    const l = p.x1 - p.x0;
    const c = (p.c0 + p.c1) / 2;
    const x = (p.x0 + p.x1) / 2;
    if (p.id === 'deck') {
      box(g, w, 1.6, l, T.hull, c, -0.85, -x);
      box(g, w - 0.2, 0.08, l - 0.3, T.deck, c, -0.02, -x);
      for (const s of [-1, 1]) box(g, 1.3, 0.1, l - 0.4, T.planks, s * (HALF_BEAM - 0.85), 0.01, -x);
      // A white rubbing strake round her.
      box(g, w + 0.08, 0.14, l + 0.08, T.white, c, -0.12, -x);
    } else if (p.id.startsWith('ramp')) {
      const end = p.id === 'ramp-k' ? 1 : -1;
      const ramp = new THREE.Group();
      ramp.name = p.id;
      ramp.position.copy(F(end * HALF_LEN, 0, -0.1));
      box(ramp, w, 0.16, l, T.grey, 0, -0.08, -end * l * 0.5);
      for (let k = 0; k < 6; k++) box(ramp, w, 0.04, 0.08, T.iron, 0, 0.02, -end * (0.4 + k * 0.7));
      g.add(ramp);
    } else if (p.id.startsWith('paddle')) {
      // A paddle box: a half drum, white, its name on the outboard face; the wheel turning inside, its lower floats in the water.
      const side = p.id === 'paddle-port' ? -1 : 1;
      const r = (p.x1 - p.x0) / 2;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 20, 1, false, 0, Math.PI), T.white);
      drum.rotation.z = Math.PI / 2;
      drum.rotation.y = Math.PI / 2;
      drum.position.copy(F(x, c, p.h1 - r));
      drum.castShadow = true;
      g.add(drum);
      box(g, w, p.h1 - r + 1.2, l, T.white, c, (p.h1 - r - 1.2) / 2, -x);
      const wheel = paddleWheel(T);
      wheel.position.copy(F(x, c + side * 0.2, 0.1));
      g.add(wheel);
      const name = board('FLOATING BRIDGE No. 7', l * 0.95, 0.42, '#e8e6de', '#1d2224');
      name.position.copy(F(x, side > 0 ? p.c1 + 0.01 : p.c0 - 0.01, 1.2));
      name.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(name);
    } else if (p.id === 'tower') {
      // Two storeys, white, a glazed wheelhouse on top with a red band; a ladder up its inboard face.
      box(g, w, p.h1 - 1.6, l, T.white, c, (p.h1 - 1.6) / 2, -x);
      box(g, w + 0.2, 1.3, l + 0.2, T.glass, c, p.h1 - 0.95, -x);
      box(g, w + 0.4, 0.12, l + 0.4, T.red, c, p.h1 - 0.25, -x);
      box(g, w + 0.5, 0.18, l + 0.5, T.hull, c, p.h1 + 0.02, -x);
      for (const up of [1.4, 3.1]) for (const d of [-0.6, 0.6]) box(g, 0.05, 0.55, 0.55, T.glass, p.c1 + 0.02, up, -(x + d));
      for (let k = 0; k < 9; k++) box(g, 0.05, 0.04, 0.5, T.iron, p.c1 + 0.08, 0.3 + k * 0.45, -(p.x0 - 0.05));
      for (const d of [-0.25, 0.25]) box(g, 0.05, 4.2, 0.05, T.iron, p.c1 + 0.08, 2.1, -(p.x0 - 0.05 + d));
    } else if (p.id.startsWith('rail')) {
      const side = p.c0 < 0 ? -1 : 1;
      for (let k = p.x0; k <= p.x1; k += 1.6) box(g, 0.06, 1.0, 0.06, T.grey, side * (HALF_BEAM - 0.06), 0.5, -k);
      box(g, 0.06, 0.06, l, T.grey, side * (HALF_BEAM - 0.06), 1.0, -x);
      box(g, 0.05, 0.05, l, T.grey, side * (HALF_BEAM - 0.06), 0.5, -x);
    } else if (p.id.startsWith('gate')) {
      lattice(g, w, 1.2, T.grey, 0, 0, -x, 0);
    }
  }
  // The guide cables, through her sheaves fore and aft and down into the river.
  for (const c of [-3.2, 3.2]) {
    const cable = cyl(g, 0.05, 0.05, 2 * RAMP_END + 30, T.iron, c, -0.35, 0, 6);
    cable.rotation.x = Math.PI / 2;
  }
  // The chalk circle by the port paddle box.
  const ring = new THREE.Mesh(new THREE.RingGeometry(CIRCLE.r - 0.07, CIRCLE.r, 40), T.chalk);
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(F(CIRCLE.x, CIRCLE.c, 0.05));
  g.add(ring);
  const cross = box(g, 0.05, 0.01, 0.5, T.chalk as unknown as THREE.Material, CIRCLE.c, 0.05, -CIRCLE.x);
  cross.castShadow = false;
  // Splats on her, as the mission keeps them (in her frame).
  const sp = new THREE.Group();
  sp.name = 'splats';
  g.add(sp);
  void PADDLE_PORT;
  void PADDLE_STBD;
  void TOWER;
  void RAMP_HALF;
}

// ------------------------------------------------------------------ Oberst

function buildDog(g: THREE.Group): void {
  const T = MAT();
  const d = new THREE.Group();
  d.name = 'dog';
  g.add(d);
  // A long low body, short legs, a long nose, ears that flap, a tail that wags; a red collar.
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.36, 6, 12), T.dog);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.2, 0);
  body.castShadow = true;
  d.add(body);
  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3, 4, 10), T.dogDark);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, 0.17, 0);
  belly.scale.set(1, 1, 0.9);
  d.add(belly);
  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, 0.27, -0.26);
  d.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), T.dog);
  skull.scale.set(1, 0.95, 1.15);
  head.add(skull);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 0.16, 10), T.dog);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.02, -0.12);
  head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), T.black);
  nose.position.set(0, -0.01, -0.2);
  head.add(nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), T.black);
    eye.position.set(s * 0.04, 0.025, -0.07);
    head.add(eye);
    const ear = box(head, 0.02, 0.12, 0.07, T.dogDark, s * 0.075, -0.04, 0.0, s < 0 ? 'earL' : 'earR');
    ear.rotation.z = s * 0.25;
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 14), T.collar);
  collar.position.set(0, 0.24, -0.2);
  collar.rotation.x = Math.PI / 2 - 0.5;
  d.add(collar);
  const tail = new THREE.Group();
  tail.name = 'tail';
  tail.position.set(0, 0.24, 0.27);
  d.add(tail);
  const tt = box(tail, 0.025, 0.025, 0.2, T.dog, 0, 0.04, 0.08);
  tt.rotation.x = -0.5;
  for (const [x, z, n] of [
    [-0.06, -0.17, 'legFL'],
    [0.06, -0.17, 'legFR'],
    [-0.06, 0.17, 'legBL'],
    [0.06, 0.17, 'legBR'],
  ] as const) {
    const leg = new THREE.Group();
    leg.name = n;
    leg.position.set(x, 0.14, z);
    d.add(leg);
    box(leg, 0.04, 0.13, 0.05, T.dog, 0, -0.065, 0);
    box(leg, 0.05, 0.02, 0.07, T.dogDark, 0, -0.13, -0.015);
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
    head.position.y = 0.27 + (doing === 'eat' ? Math.sin(t * 12) * 0.01 : 0);
  }
  const tail = dog.getObjectByName('tail');
  if (tail) tail.rotation.y = Math.sin(t * (doing === 'eat' || doing === 'held' ? 14 : 7)) * (doing === 'eat' ? 0.7 : 0.35);
  for (const n of ['earL', 'earR']) {
    const ear = dog.getObjectByName(n);
    if (ear) ear.rotation.x = moving ? Math.sin(phase * 2) * 0.3 : bark ? -0.4 : 0;
  }
}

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

function buildSteamer(g: THREE.Group, p: Prop): void {
  const T = MAT();
  const L = 52;
  box(g, 7.2, 3.1, L, T.black, 0, 0.05, 0);
  box(g, 7.3, 0.5, L, T.white, 0, 1.6, 0);
  // Fine bow and stern.
  for (const s of [-1, 1]) {
    const tip = box(g, 5.1, 3.0, 5.1, T.black, 0, 0.05, s * (L / 2));
    tip.rotation.y = Math.PI / 4;
  }
  box(g, 7.0, 0.1, L - 1, T.planks, 0, 1.62, 0);
  // Paddle boxes, a saloon aft, the funnel and a mast.
  for (const s of [-1, 1]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 3.6, 20, 1, false, 0, Math.PI), T.white);
    drum.rotation.z = Math.PI / 2;
    drum.rotation.y = Math.PI / 2;
    drum.position.set(s * 5.4, 0.4, 0);
    g.add(drum);
    const nm = board(String(p.data?.['name'] ?? ''), 5.8, 0.5, '#e8e6de', '#1d2224');
    nm.position.set(s * 7.25, 2.2, 0);
    nm.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(nm);
  }
  box(g, 5.2, 2.2, 10, T.cream, 0, 2.7, 9);
  box(g, 5.4, 0.15, 10.4, T.white, 0, 3.85, 9);
  cyl(g, 0.75, 0.75, 7, T.buff, 0, 5.1, -1.5);
  cyl(g, 0.78, 0.78, 1.0, T.black, 0, 8.1, -1.5);
  cyl(g, 0.08, 0.1, 10, T.wood, 0, 6.6, -14);
}

function buildCar(g: THREE.Group): void {
  const T = MAT();
  box(g, 1.75, 0.7, 4.6, T.black, 0, 0.55, 0);
  box(g, 1.55, 0.6, 2.4, T.black, 0, 1.2, 0.3);
  box(g, 1.58, 0.42, 2.2, T.glass, 0, 1.22, 0.3);
  for (const [x, z] of [
    [-0.8, -1.5],
    [0.8, -1.5],
    [-0.8, 1.5],
    [0.8, 1.5],
  ] as const) {
    const w = cyl(g, 0.34, 0.34, 0.22, T.iron, x, 0.34, z, 14);
    w.rotation.z = Math.PI / 2;
  }
  // A pennant on the wing, and the chrome.
  box(g, 1.6, 0.12, 0.08, T.grey, 0, 0.55, -2.32);
  cyl(g, 0.01, 0.01, 0.5, T.grey, 0.75, 1.1, -2.1, 4);
  box(g, 0.01, 0.16, 0.26, T.red, 0.75, 1.3, -1.98);
}

function buildGate(g: THREE.Group): void {
  const T = MAT();
  cyl(g, 0.14, 0.14, 1.7, T.white, 0, 0.85, 0);
  cyl(g, 0.14, 0.14, 1.7, T.white, 9.2, 0.85, 0);
  // The gate stands open, folded back along the road.
  lattice(g, 3.2, 1.2, T.grey, 0.15, 0, -1.6, Math.PI / 2);
}

function buildHalt(g: THREE.Group): void {
  const T = MAT();
  box(g, 2.6, 1.2, 16, T.stone, 0, -0.6, 0);
  box(g, 2.7, 0.08, 16.1, T.wood, 0, 0.0, 0);
  box(g, 0.3, 0.1, 16.1, T.white, -1.25, 0.03, 0);
  const nb = board('BRITANNIA HALT', 2.6, 0.4, '#2f5a3a', '#f2efe2');
  nb.position.set(0.6, 2.1, -2);
  nb.rotation.y = -Math.PI / 2;
  g.add(nb);
  for (const z of [-3.2, -0.8]) box(g, 0.08, 2.1, 0.08, T.green, 0.6, 1.05, z);
  // A little timber shelter at the far end.
  box(g, 1.6, 2.1, 2.6, T.wood, 0.4, 1.05, 5.5);
  box(g, 1.9, 0.12, 3.0, T.green, 0.4, 2.15, 5.5);
}

function buildTrain(g: THREE.Group): void {
  const T = MAT();
  for (const z of [-9.8, 9.8]) {
    box(g, 2.8, 2.6, 19.4, T.green, 0, 2.2, z);
    box(g, 2.82, 0.7, 18.8, T.glass, 0, 2.7, z);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 19.4, 12, 1, false, -Math.PI / 2, Math.PI), T.grey);
    roof.rotation.x = Math.PI / 2;
    roof.position.set(0, 3.45, z);
    roof.scale.set(1, 0.35, 1);
    g.add(roof);
    box(g, 2.6, 0.6, 18, T.iron, 0, 0.75, z);
  }
  // The yellow warning panels on the cab ends, and the cream lining.
  for (const s of [-1, 1]) box(g, 2.0, 1.0, 0.05, T.yellow, 0, 1.6, s * 19.55);
  box(g, 2.84, 0.06, 38.6, T.cream, 0, 1.95, 0);
}

// ------------------------------------------------------------------ the entry points

export function buildM5Prop(p: Prop): THREE.Group {
  const g = new THREE.Group();
  switch (p.kind) {
    case 'floating_bridge':
      buildFerry(g);
      break;
    case 'kulik_net':
      buildNet(g);
      break;
    case 'dachshund':
      buildDog(g);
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

/** What changes: her paddles and ramps and the splats on her, the dog's gait, the train's lights. */
export function syncM5Prop(o: THREE.Object3D, p: Prop, dt: number): void {
  const d = p.data ?? {};
  if (p.kind === 'floating_bridge') {
    const turn = (d['paddle'] as number) ?? 0;
    o.traverse((c) => {
      if (c.name === 'wheel') c.rotation.x = -turn;
    });
    for (const [n, k] of [
      ['ramp-k', 'rampK'],
      ['ramp-d', 'rampD'],
    ] as const) {
      const r = o.getObjectByName(n);
      const end = n === 'ramp-k' ? 1 : -1;
      if (r) r.rotation.x += ((d[k] ? -0.22 : 0.18) * end - r.rotation.x) * Math.min(1, dt * 1.5);
    }
    const sp = o.getObjectByName('splats');
    const list = (d['splats'] as { x: number; c: number; up: number }[] | undefined) ?? [];
    if (sp) {
      while (sp.children.length < list.length) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 4), MAT().poop);
        s.scale.set(1, 0.18, 1);
        sp.add(s);
      }
      sp.children.forEach((s, i) => {
        const q = list[i];
        s.visible = !!q;
        if (q) s.position.copy(F(q.x, q.c, q.up + 0.02));
      });
    }
    void HALF_LEN;
  } else if (p.kind === 'dachshund') syncDog(o, p, dt);
}
