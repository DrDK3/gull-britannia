/**
 * File 4's props (src/gull/game/m4.ts), drawn: S-197 outside and in, the fuel jetty and its lamp, the stores, a crate
 * and the potato bucket. Everything inside the boat is drawn from the same plan the game collides with
 * (src/gull/game/m4boat.ts), in her own frame: x across to starboard, −z along towards the bow, y up from the water
 * she was built round (M4_WATER).
 *
 * Outside she is a Type VII-like boat in tired grey with a red boot-topping, slatted casing, a conning tower with
 * its number, a deck gun and the jumping wires. Inside, each compartment is a room seen from within (its walls drawn
 * on their inner faces, so from outside the hull hides them), lamplit by its own glow rather than by lights: cream
 * paint, deck plates, a round hatch in each bulkhead, the pipe run to port, and the fittings in their places.
 */
import * as THREE from 'three';
import type { Prop } from '../game/mission';
import { BRIDGE, CEIL, COMPARTMENTS, DECK, FITTINGS, FLOOR, HATCH, INSIDE, LENGTH, M4_WATER, PIPES, RAMP, SHAFT, SPOT, TOWER } from '../game/m4boat';

const M = (color: number, rough = 0.75, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
/** Lamplit: a warm glow of its own, so that a room lit by bulbs reads as lit whatever the sun is doing. */
const LIT = (color: number, glow = 0.32, rough = 0.8) => {
  const c = new THREE.Color(color);
  return new THREE.MeshStandardMaterial({ color, roughness: rough, emissive: c.clone().multiply(new THREE.Color(1, 0.86, 0.62)), emissiveIntensity: glow });
};

/** Her frame to the prop's: a along (bow at −z), c across (starboard at +x), h in m ODN. */
const L = (a: number, c: number, h: number) => new THREE.Vector3(c, h - M4_WATER, -a);

function put(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], p: THREE.Vector3, shadow = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(p);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** A box from a0 to a1, c0 to c1, h0 to h1 in her frame. */
function block(parent: THREE.Object3D, a0: number, a1: number, c0: number, c1: number, h0: number, h1: number, mat: THREE.Material | THREE.Material[], shadow = true): THREE.Mesh {
  return put(parent, new THREE.BoxGeometry(Math.abs(c1 - c0), Math.abs(h1 - h0), Math.abs(a1 - a0)), mat, L((a0 + a1) / 2, (c0 + c1) / 2, (h0 + h1) / 2), shadow);
}

function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.anisotropy = 4;
  return t;
}

/** Words painted or stencilled on a plate. */
function sign(text: string, w: number, h: number, bg: string, fg: string, font = 'bold 40px Georgia, serif', glow = 0): THREE.Mesh {
  const tex = canvasTex(512, Math.round((512 * h) / w), (x) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, 512, 512);
    x.fillStyle = fg;
    x.font = font;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, 256, (256 * h) / w);
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, transparent: bg === 'transparent', emissive: new THREE.Color(0xffffff), emissiveMap: glow ? tex : null, emissiveIntensity: glow });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

// ------------------------------------------------------------------ materials

let mats: ReturnType<typeof makeMats> | undefined;
function makeMats() {
  const slats = canvasTex(64, 64, (x) => {
    x.fillStyle = '#5d554a';
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#3a342d';
    for (let i = 0; i < 64; i += 8) x.fillRect(0, i, 64, 2);
  }, [6, 60]);
  const plate = canvasTex(64, 64, (x) => {
    x.fillStyle = '#6e7273';
    x.fillRect(0, 0, 64, 64);
    x.strokeStyle = '#8c9092';
    x.lineWidth = 3;
    for (let i = 0; i < 64; i += 16)
      for (let j = 0; j < 64; j += 16) {
        x.beginPath();
        x.moveTo(i + 3, j + 5);
        x.lineTo(i + 11, j + 11);
        x.stroke();
      }
    x.fillStyle = '#4a4d4f';
    x.fillRect(0, 62, 64, 2);
    x.fillRect(62, 0, 2, 64);
  }, [2, 10]);
  const limber = canvasTex(256, 32, (x) => {
    x.fillStyle = '#3b4341';
    x.fillRect(0, 0, 256, 32);
    x.fillStyle = '#121515';
    for (let i = 6; i < 256; i += 22) x.fillRect(i, 10, 14, 12);
  }, [24, 1]);
  return {
    hull: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.25 }),
    grey: M(0x5d6663, 0.6, { metalness: 0.2 }),
    greyDark: M(0x2c3231, 0.55, { metalness: 0.3 }),
    casing: new THREE.MeshStandardMaterial({ map: slats, roughness: 0.9 }),
    limber: new THREE.MeshStandardMaterial({ map: limber, roughness: 0.7, metalness: 0.2 }),
    black: M(0x0b0c0c, 0.9),
    iron: M(0x2b2d30, 0.5, { metalness: 0.5 }),
    brass: M(0xc49a3c, 0.35, { metalness: 0.8 }),
    wood: M(0x7a5a3a),
    timber: M(0x5e4a36, 0.95),
    pile: M(0x3e3226, 0.95),
    rope: M(0xb59a68),
    wall: LIT(0xd9d3b9, 0.3),
    wallGreen: LIT(0x9fb3a0, 0.3),
    deckhead: LIT(0xd2cbb0, 0.5),
    plates: new THREE.MeshStandardMaterial({ map: plate, roughness: 0.55, metalness: 0.35, emissive: new THREE.Color(0x3a3024), emissiveIntensity: 0.6 }),
    pipeRed: LIT(0x8c2b22, 0.25, 0.5),
    pipeWhite: LIT(0xd8d6cc, 0.25, 0.5),
    pipeGreen: LIT(0x4e6e52, 0.25, 0.5),
    litWood: LIT(0x8a6844, 0.3),
    litDark: LIT(0x4a3a2a, 0.3),
    canvas: LIT(0xb9ad86, 0.3, 0.95),
    cushion: LIT(0x9c2a24, 0.35),
    machine: LIT(0x3b3f3a, 0.25, 0.5),
    set: LIT(0x5b6157, 0.25, 0.5),
    dial: new THREE.MeshStandardMaterial({ color: 0xf2e6c0, emissive: new THREE.Color(0xffd890), emissiveIntensity: 0.55 }),
    bulb: new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: new THREE.Color(0xffd27a), emissiveIntensity: 2.4 }),
    lantern: new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: new THREE.Color(0xffc260), emissiveIntensity: 3 }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffb860, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }),
    pool: new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending }),
    tea: M(0x6b3d1c, 0.15),
    potato: LIT(0x9a7a4a, 0.25),
    onion: LIT(0xc9a46a, 0.25),
    dog: LIT(0x6a3a1e, 0.3),
    dogDark: LIT(0x3a2010, 0.3),
    red: M(0xa3261b, 0.6),
    galv: M(0x9ea3a6, 0.4, { metalness: 0.7 }),
  };
}
function MAT() {
  return (mats ??= makeMats());
}

// ------------------------------------------------------------------ the hull

/** Half-breadth and half-depth of the hull at `a` (a sharp bow, a long run aft). */
function section(a: number): { w: number; d: number } {
  const t = a / (LENGTH / 2);
  const k = t > 0 ? Math.pow(Math.max(0, 1 - Math.pow(t, 2.2)), 0.55) : Math.pow(Math.max(0, 1 - Math.pow(-t, 3)), 0.5);
  return { w: Math.max(0.15, 3.05 * k), d: Math.max(0.3, 2.2 * k) };
}

function hullGeometry(): THREE.BufferGeometry {
  const rings = 72;
  const seg = 28;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const grey = new THREE.Color(0x5e6865);
  const greyLow = new THREE.Color(0x4a5350);
  const boot = new THREE.Color(0x5a2420);
  const below = new THREE.Color(0x3a2421);
  const cy = -0.2;
  for (let i = 0; i <= rings; i++) {
    const a = -LENGTH / 2 + (LENGTH * i) / rings;
    const s = section(a);
    for (let j = 0; j <= seg; j++) {
      const th = (j / seg) * Math.PI * 2;
      const x = Math.cos(th) * s.w;
      const y = cy + Math.sin(th) * s.d;
      pos.push(x, y, -a);
      const c = y < -0.12 ? below : y < 0.22 ? boot : y < 1.1 ? greyLow : grey;
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < seg; j++) {
      const p = i * (seg + 1) + j;
      const q = p + seg + 1;
      idx.push(p, q, p + 1, q, q + 1, p + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A plan shape (x across, y along with +y towards the bow) as an upright prism from h0 to h1. */
function prism(parent: THREE.Object3D, shape: THREE.Shape, h0: number, h1: number, mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h1 - h0, bevelEnabled: false, curveSegments: 16 });
  // Extruded along +z: stand it up (z → y), with the shape's +y towards the bow (−z).
  geo.rotateX(-Math.PI / 2);
  return put(parent, geo, mat, new THREE.Vector3(0, h0 - M4_WATER, 0));
}

/** The conning tower's plan: a rounded front, straight sides, a square back (y is along her, +y forward). */
function towerShape(inset = 0): THREE.Shape {
  const w = TOWER.half - inset;
  const a0 = TOWER.a0 + inset;
  const a1 = TOWER.a1 - inset;
  const s = new THREE.Shape();
  s.moveTo(-w, a0);
  s.lineTo(w, a0);
  s.lineTo(w, a1 - 1.6);
  s.quadraticCurveTo(w, a1, 0, a1 + 0.4 - inset * 0.5);
  s.quadraticCurveTo(-w, a1, -w, a1 - 1.6);
  s.closePath();
  return s;
}

function buildOutside(g: THREE.Group, p: Prop): void {
  const T = MAT();
  put(g, hullGeometry(), T.hull, new THREE.Vector3());
  // The casing: slatted deck, flat sides with limber holes, tapering to bow and stern.
  const cas = new THREE.Shape();
  cas.moveTo(-1.8, -29);
  cas.lineTo(1.8, -29);
  cas.lineTo(1.8, 27);
  cas.quadraticCurveTo(1.5, 31.5, 0, 33.2);
  cas.quadraticCurveTo(-1.5, 31.5, -1.8, 27);
  cas.lineTo(-1.8, -29);
  const hole = new THREE.Path();
  hole.moveTo(HATCH.c0, HATCH.a0);
  hole.lineTo(HATCH.c0, HATCH.a1);
  hole.lineTo(HATCH.c1, HATCH.a1);
  hole.lineTo(HATCH.c1, HATCH.a0);
  hole.closePath();
  cas.holes.push(hole);
  prism(g, cas, DECK - 0.1, DECK, T.casing);
  for (const side of [-1, 1]) {
    const strip = put(g, new THREE.PlaneGeometry(56, 0.55), T.limber, L(-1, side * 1.81, DECK - 0.38));
    strip.rotation.y = side * (Math.PI / 2);
    block(g, -29, 27, side * 1.8 - 0.02, side * 1.8 + 0.02, DECK - 0.75, DECK - 0.1, T.grey);
  }
  // The open loading hatch: a dark well, the coaming, and the lid stood up on its hinge (shut: lying over it).
  block(g, HATCH.a0 - 0.08, HATCH.a1 + 0.08, HATCH.c0 - 0.08, HATCH.c0, DECK, DECK + 0.25, T.greyDark);
  block(g, HATCH.a0 - 0.08, HATCH.a1 + 0.08, HATCH.c1, HATCH.c1 + 0.08, DECK, DECK + 0.25, T.greyDark);
  block(g, HATCH.a0 - 0.08, HATCH.a0, HATCH.c0, HATCH.c1, DECK, DECK + 0.25, T.greyDark);
  block(g, HATCH.a1, HATCH.a1 + 0.08, HATCH.c0, HATCH.c1, DECK, DECK + 0.25, T.greyDark);
  const hinge = new THREE.Group();
  hinge.name = 'hatchLid';
  hinge.position.copy(L(HATCH.a1 + 0.04, 0, DECK + 0.25));
  put(hinge, new THREE.BoxGeometry(HATCH.c1 - HATCH.c0 + 0.2, 0.08, HATCH.a1 - HATCH.a0 + 0.2), T.grey, new THREE.Vector3(0, 0, (HATCH.a1 - HATCH.a0) / 2 + 0.1));
  g.add(hinge);
  // The conning tower: its body, the bridge's coaming, the hatch to the shaft, the periscope standards, the number.
  prism(g, towerShape(), DECK, BRIDGE, T.grey);
  const coam = towerShape();
  const inner = towerShape(0.1);
  coam.holes.push(new THREE.Path(inner.getPoints(24)));
  prism(g, coam, BRIDGE, BRIDGE + 1.05, T.grey);
  block(g, TOWER.a0 + 0.1, TOWER.a1 - 0.2, -TOWER.half + 0.1, TOWER.half - 0.1, BRIDGE - 0.02, BRIDGE + 0.01, T.casing);
  put(g, new THREE.BoxGeometry(SHAFT.c1 - SHAFT.c0, 0.02, SHAFT.a1 - SHAFT.a0), T.black, L((SHAFT.a0 + SHAFT.a1) / 2, 0, BRIDGE + 0.03), false);
  const bl = new THREE.Group();
  bl.name = 'bridgeLid';
  bl.position.copy(L(SHAFT.a0 - 0.02, 0, BRIDGE + 0.05));
  put(bl, new THREE.CylinderGeometry(0.62, 0.62, 0.07, 18), T.grey, new THREE.Vector3(0, 0, -0.65));
  g.add(bl);
  bl.rotation.x = -1.35;
  for (const [a, r, h] of [
    [-12.4, 0.22, 2.4],
    [-11.9, 0.14, 3.2],
    [-13.1, 0.12, 2.8],
  ] as const) put(g, new THREE.CylinderGeometry(r * 0.8, r, h, 12), T.greyDark, L(a, 0, BRIDGE + h / 2));
  for (const side of [-1, 1]) {
    const num = sign('С-197', 3.2, 0.9, 'transparent', '#e9e4d4', 'bold 150px Georgia, serif');
    num.position.copy(L(-10.5, side * (TOWER.half + 0.02), DECK + 1.6));
    num.rotation.y = side * (Math.PI / 2);
    g.add(num);
  }
  // The deck gun, forward of the tower, trained fore and aft.
  put(g, new THREE.CylinderGeometry(0.4, 0.5, 0.7, 16), T.greyDark, L(-3, 0, DECK + 0.35));
  put(g, new THREE.BoxGeometry(0.9, 0.55, 1.1), T.grey, L(-3, 0, DECK + 0.95));
  const barrel = put(g, new THREE.CylinderGeometry(0.075, 0.09, 3.6, 12), T.greyDark, L(-1.1, 0, DECK + 1.0));
  barrel.rotation.x = Math.PI / 2;
  // The jumping wires, bow to bridge and bridge to stern; stanchions by the tower.
  const wire = (from: THREE.Vector3, to: THREE.Vector3) => {
    const len = from.distanceTo(to);
    const m = put(g, new THREE.CylinderGeometry(0.018, 0.018, len, 5), T.iron, from.clone().lerp(to, 0.5), false);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  };
  wire(L(33, 0, DECK + 0.2), L(TOWER.a1, 0, BRIDGE + 1.6));
  wire(L(TOWER.a0, 0, BRIDGE + 1.2), L(-31, 0, DECK + 0.2));
  put(g, new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), T.iron, L(TOWER.a1 + 0.1, 0, BRIDGE + 1.4));
  for (let a = -24; a <= 22; a += 2.2)
    for (const side of [-1, 1]) if (a < TOWER.a0 - 0.5 || a > TOWER.a1 + 0.5) put(g, new THREE.CylinderGeometry(0.02, 0.02, 0.9, 5), T.iron, L(a, side * 1.72, DECK + 0.45), false);
  // The ensign staff at the stern, and a lamp on the bridge for the evening.
  put(g, new THREE.CylinderGeometry(0.03, 0.04, 2.2, 6), T.wood, L(-28.5, 0, DECK + 1.1));
  const lamp = put(g, new THREE.SphereGeometry(0.12, 10, 8), T.lantern, L(TOWER.a1 - 0.3, 0.9, BRIDGE + 1.25), false);
  lamp.name = 'bridgeLamp';
  void p;
}

// ------------------------------------------------------------------ inside

function buildInside(g: THREE.Group): void {
  const T = MAT();
  const w = INSIDE;
  const hh = CEIL - FLOOR;
  for (const [i, k] of COMPARTMENTS.entries()) {
    const len = k.a1 - k.a0;
    // A room seen from inside: walls, deckhead and plates on the inner faces; the ends are the bulkheads, drawn apart.
    const geo = new THREE.BoxGeometry(2 * w, hh, len);
    const wall = k.id === 'control' || k.id === 'wireless' ? T.wallGreen : T.wall;
    const inv = new THREE.MeshBasicMaterial({ visible: false });
    const mats = [wall, wall, T.deckhead, T.plates, inv, inv].map((mm) => {
      const c = mm.clone();
      c.side = THREE.BackSide;
      return c;
    });
    const room = put(g, geo, mats, L((k.a0 + k.a1) / 2, 0, FLOOR + hh / 2), false);
    room.name = `room:${k.id}`;
    // Plates repeat along the room.
    // Lamps under the deckhead, a metre and a half apart, in wire cages.
    for (let a = k.a0 + 1.2; a < k.a1 - 0.6; a += 2.6) {
      put(g, new THREE.SphereGeometry(0.07, 8, 6), T.bulb, L(a, 0.55, CEIL - 0.1), false);
      put(g, new THREE.CylinderGeometry(0.09, 0.09, 0.1, 8, 1, true), T.iron, L(a, 0.55, CEIL - 0.06), false);
    }
    // The bulkhead at its after end (the first room's is her after end): a round hatch in it, a stencil by some.
    const sh = new THREE.Shape();
    sh.moveTo(-w, FLOOR - M4_WATER);
    sh.lineTo(w, FLOOR - M4_WATER);
    sh.lineTo(w, CEIL - M4_WATER);
    sh.lineTo(-w, CEIL - M4_WATER);
    sh.closePath();
    if (i > 0) {
      const door = new THREE.Path();
      door.absellipse(0, FLOOR + 0.92 - M4_WATER, 0.5, 0.64, 0, Math.PI * 2, false, 0);
      sh.holes.push(door);
      const gap = new THREE.Path();
      gap.moveTo(PIPES.c0 - 0.05, PIPES.bottom - M4_WATER);
      gap.lineTo(PIPES.c0 - 0.05, CEIL - M4_WATER - 0.02);
      gap.lineTo(PIPES.c1 + 0.05, CEIL - M4_WATER - 0.02);
      gap.lineTo(PIPES.c1 + 0.05, PIPES.bottom - M4_WATER);
      gap.closePath();
      sh.holes.push(gap);
    }
    const bh = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), new THREE.MeshStandardMaterial({ color: 0xbfb79c, roughness: 0.8, side: THREE.DoubleSide, emissive: new THREE.Color(0x5a4a30), emissiveIntensity: 0.35 }));
    bh.position.set(0, 0, -k.a0);
    g.add(bh);
    if (i > 0) {
      const ring = put(g, new THREE.TorusGeometry(0.57, 0.06, 6, 24), T.iron, L(k.a0, 0, FLOOR + 0.92), false);
      ring.scale.set(1, 1.25, 1);
    }
  }
  // The forward end: the bulkhead with the four tube doors (tube three open on the potatoes, four on the onions).
  const fwd = put(g, new THREE.PlaneGeometry(2 * w, hh), new THREE.MeshStandardMaterial({ color: 0xbfb79c, roughness: 0.8, side: THREE.DoubleSide, emissive: new THREE.Color(0x5a4a30), emissiveIntensity: 0.35 }), L(24, 0, FLOOR + hh / 2), false);
  void fwd;
  for (const [c, h, open] of [
    [-0.55, FLOOR + 0.55, 'potato'],
    [0.55, FLOOR + 0.55, 'onion'],
    [-0.55, FLOOR + 1.6, ''],
    [0.55, FLOOR + 1.6, ''],
  ] as const) {
    const d = put(g, new THREE.CylinderGeometry(0.36, 0.36, 0.08, 20), T.brass, L(23.96, c, h), false);
    d.rotation.x = Math.PI / 2;
    if (open) {
      put(g, new THREE.CircleGeometry(0.3, 18), T.black, L(23.9, c, h), false);
      const door = put(g, new THREE.CylinderGeometry(0.36, 0.36, 0.06, 20), T.brass, L(23.6, c + (c < 0 ? -0.36 : 0.36), h), false);
      door.rotation.z = Math.PI / 2;
      for (let i = 0; i < 7; i++) put(g, new THREE.SphereGeometry(0.07, 7, 5), open === 'potato' ? T.potato : T.onion, L(23.5 + (i % 3) * 0.12, c - 0.15 + (i % 2) * 0.18, FLOOR + 0.58 + Math.floor(i / 3) * 0.08), false);
    }
  }
  // The pipe run to port: three pipes side by side, the gull's road; more pipes and cables along the deckhead.
  const runLen = PIPES.a1 - PIPES.a0;
  for (const [c, mat] of [
    [PIPES.c0 + 0.11, MAT().pipeRed],
    [(PIPES.c0 + PIPES.c1) / 2, MAT().pipeWhite],
    [PIPES.c1 - 0.11, MAT().pipeGreen],
  ] as const) {
    const p = put(g, new THREE.CylinderGeometry(0.1, 0.1, runLen, 10), mat, L((PIPES.a0 + PIPES.a1) / 2, c, PIPES.top - 0.1), false);
    p.rotation.x = Math.PI / 2;
  }
  for (const c of [0.9, 1.25, -0.2]) {
    const p = put(g, new THREE.CylinderGeometry(0.04, 0.04, runLen, 6), T.iron, L((PIPES.a0 + PIPES.a1) / 2, c, CEIL - 0.12), false);
    p.rotation.x = Math.PI / 2;
  }
  // The ramp of planks and crates up to the hatch.
  for (const r of RAMP) block(g, r.a0, Math.min(r.a0 + 0.3, r.a1), r.c0, r.c1, r.top - 0.36, r.top, (r.a0 * 10) % 2 < 1 ? T.litWood : T.litDark);
  // The fittings.
  const look: Record<string, THREE.Material> = { stowed: T.litWood, tube3: T.litDark, hammock: T.canvas, hammock2: T.canvas, messTable: T.litWood, bench: T.litDark, desk: T.litDark, set: T.set, cipherTable: T.litWood, machine: T.machine, chart: T.litWood, counter: T.litWood, stove: T.machine };
  for (const f of FITTINGS) {
    if (f.id === 'pipes') continue;
    const m = block(g, f.a0, f.a1, f.c0, f.c1, f.h0 ?? FLOOR, f.top, look[f.id] ?? T.litWood);
    m.name = `fit:${f.id}`;
  }
  // A man asleep in the second hammock; a cushion on the bench and Oberst on it.
  const h2 = FITTINGS.find((f) => f.id === 'hammock2')!;
  put(g, new THREE.CapsuleGeometry(0.2, 1.1, 4, 8), T.canvas, L((h2.a0 + h2.a1) / 2, 1.2, h2.top + 0.15), false).rotation.x = Math.PI / 2;
  put(g, new THREE.BoxGeometry(0.55, 0.12, 0.9), T.cushion, L(SPOT.cushion.a, SPOT.cushion.c, FLOOR + 0.51), false);
  const dog = new THREE.Group();
  dog.position.copy(L(SPOT.cushion.a, SPOT.cushion.c, FLOOR + 0.6));
  put(dog, new THREE.CapsuleGeometry(0.1, 0.42, 4, 8), T.dog, new THREE.Vector3(0, 0.02, 0), false).rotation.x = Math.PI / 2;
  put(dog, new THREE.SphereGeometry(0.09, 10, 8), T.dog, new THREE.Vector3(0.02, 0.03, -0.32), false).scale.set(1, 0.85, 1.4);
  for (const s of [-1, 1]) put(dog, new THREE.BoxGeometry(0.03, 0.12, 0.08), T.dogDark, new THREE.Vector3(s * 0.08, 0.0, -0.3), false);
  put(dog, new THREE.CylinderGeometry(0.015, 0.025, 0.22, 5), T.dog, new THREE.Vector3(0.05, 0.0, 0.3), false).rotation.x = 1.2;
  g.add(dog);
  // The wireless office: the set's dials, its loop, the bearing log; the cipher machine's three wheels.
  for (let i = 0; i < 4; i++) {
    const d = put(g, new THREE.CircleGeometry(0.06, 14), T.dial, L(-3.35 + i * 0.28, -1.39, FLOOR + 1.12), false);
    d.rotation.y = Math.PI / 2;
  }
  put(g, new THREE.TorusGeometry(0.28, 0.025, 6, 20), T.brass, L(-2.9, -1.3, CEIL - 0.45), false).rotation.y = Math.PI / 2;
  const log = put(g, new THREE.BoxGeometry(0.26, 0.04, 0.34), M(0x2c3a5a, 0.8), L(SPOT.log.a, SPOT.log.c, SPOT.log.h + 0.02), false);
  log.name = 'log';
  put(g, new THREE.BoxGeometry(0.24, 0.005, 0.32), M(0xe8e1cc), L(SPOT.log.a, SPOT.log.c, SPOT.log.h + 0.045), false);
  const mc = FITTINGS.find((f) => f.id === 'machine')!;
  put(g, new THREE.BoxGeometry(0.3, 0.04, 0.12), M(0x1a1a1a), L((mc.a0 + mc.a1) / 2 + 0.1, (mc.c0 + mc.c1) / 2 + 0.22, FLOOR + 0.77), false);
  for (let i = 0; i < 3; i++) {
    const wh = put(g, new THREE.CylinderGeometry(0.06, 0.06, 0.025, 16), T.brass, L(SPOT.wheel.a + (i - 1) * 0.07, SPOT.wheel.c, mc.top + 0.06), false);
    wh.rotation.z = Math.PI / 2;
    if (i === 1) wh.name = 'machineWheel';
  }
  // The control room: periscope, ladder up the shaft, gauges, and the lever marked ALARM.
  put(g, new THREE.CylinderGeometry(0.15, 0.17, CEIL - FLOOR, 14), T.iron, L(SPOT.periscope.a, SPOT.periscope.c, (FLOOR + CEIL) / 2));
  put(g, new THREE.BoxGeometry(0.28, 0.3, 0.2), T.iron, L(SPOT.periscope.a, SPOT.periscope.c, FLOOR + 1.6));
  for (const c of [-0.25, 0.25]) put(g, new THREE.BoxGeometry(0.04, BRIDGE - FLOOR, 0.04), T.iron, L(SPOT.ladder.a, c, (FLOOR + BRIDGE) / 2), false);
  for (let h = FLOOR + 0.3; h < BRIDGE; h += 0.32) put(g, new THREE.BoxGeometry(0.5, 0.03, 0.03), T.iron, L(SPOT.ladder.a, 0, h), false);
  for (let i = 0; i < 6; i++) {
    const d = put(g, new THREE.CircleGeometry(0.09, 16), T.dial, L(-13.2 + i * 0.55, 1.59, FLOOR + 1.5 + (i % 2) * 0.25), false);
    d.rotation.y = -Math.PI / 2;
  }
  const lv = SPOT.lever;
  put(g, new THREE.BoxGeometry(0.08, 0.3, 0.2), T.red, L(lv.a, lv.c - 0.04, lv.h), false);
  const handle = new THREE.Group();
  handle.name = 'lever';
  handle.position.copy(L(lv.a, lv.c - 0.12, lv.h + 0.05));
  put(handle, new THREE.CylinderGeometry(0.02, 0.02, 0.32, 6), T.iron, new THREE.Vector3(0, 0.16, 0), false);
  put(handle, new THREE.SphereGeometry(0.045, 8, 6), T.red, new THREE.Vector3(0, 0.33, 0), false);
  g.add(handle);
  const alarm = sign('ALARM', 0.42, 0.13, '#c9b23a', '#151515', 'bold 70px Arial, sans-serif', 0.4);
  alarm.position.copy(L(lv.a, 1.59, lv.h + 0.32));
  alarm.rotation.y = -Math.PI / 2;
  g.add(alarm);
  // The galley's samovar (knocked over: on its side, the tea across the plates).
  const sam = new THREE.Group();
  sam.name = 'samovar';
  sam.position.copy(L(SPOT.samovar.a, SPOT.samovar.c, SPOT.samovar.h));
  put(sam, new THREE.CylinderGeometry(0.15, 0.17, 0.42, 16), T.brass, new THREE.Vector3(0, 0.21, 0), false);
  put(sam, new THREE.SphereGeometry(0.11, 12, 8), T.brass, new THREE.Vector3(0, 0.46, 0), false);
  put(sam, new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), T.brass, new THREE.Vector3(0.18, 0.12, 0), false).rotation.z = Math.PI / 2;
  g.add(sam);
  const puddle = put(g, new THREE.CircleGeometry(0.9, 20), T.tea, L(SPOT.samovar.a, -0.4, FLOOR + 0.012), false);
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.set(1.4, 0.8, 1);
  puddle.name = 'tea';
  puddle.visible = false;
  // German stencils (her builders') and a Russian one (her owners').
  for (const [text, at, bg] of [
    ['RAUCHEN VERBOTEN', SPOT.stencilSmoking, '#d9d3b9'],
    ['NOTAUSSTIEG', SPOT.stencilEscape, '#d9d3b9'],
  ] as const) {
    const s = sign(text, 1.2, 0.2, bg, '#1d1d1d', 'bold 48px Arial, sans-serif', 0.25);
    s.position.copy(L(at.a, at.c - 0.01, FLOOR + 1.55));
    s.rotation.y = -Math.PI / 2;
    g.add(s);
  }
  const ru = sign('ГАЛЬЮН', 0.6, 0.16, '#d9d3b9', '#1d1d1d', 'bold 48px Arial, sans-serif', 0.25);
  ru.position.copy(L(-15.2, 1.59, FLOOR + 1.6));
  ru.rotation.y = -Math.PI / 2;
  g.add(ru);
}

// ------------------------------------------------------------------ the jetty and the rest

function buildJetty(g: THREE.Group, p: Prop): void {
  const T = MAT();
  const len = (p.data?.len as number) ?? 60;
  const wid = (p.data?.wid as number) ?? 6;
  // Origin: the deck's middle, at deck height. Same axes as the boat's.
  const deck = put(g, new THREE.BoxGeometry(wid, 0.3, len), T.timber, new THREE.Vector3(0, -0.15, 0));
  deck.name = 'deck';
  for (let z = -len / 2 + 1; z <= len / 2 - 1; z += 4)
    for (const x of [-wid / 2 + 0.3, wid / 2 - 0.3]) put(g, new THREE.CylinderGeometry(0.2, 0.22, 4.5, 8), T.pile, new THREE.Vector3(x, -2.5, z));
  for (let z = -len / 2 + 3; z < len / 2; z += 9) put(g, new THREE.CylinderGeometry(0.16, 0.2, 0.45, 10), T.iron, new THREE.Vector3(-wid / 2 + 0.35, 0.22, z));
  // The fuel line along its outer edge, and a rail.
  const fl = put(g, new THREE.CylinderGeometry(0.09, 0.09, len, 8), M(0x2d2d2d, 0.6), new THREE.Vector3(wid / 2 - 0.4, 0.12, 0));
  fl.rotation.x = Math.PI / 2;
  // The plank to S-197's casing (in her frame; the jetty's middle is at its own along and across).
  const pl = p.data?.plank as { a0: number; a1: number; c0: number; c1: number } | undefined;
  if (pl) {
    const midA = -(len / 2) + (len / 2 - 0.5) + 0.5;
    void midA;
    const ja = -0.5;
    const jc = (5.5 + 11.5) / 2;
    const b = put(g, new THREE.BoxGeometry(pl.c1 - pl.c0, 0.1, pl.a1 - pl.a0), T.wood, new THREE.Vector3((pl.c0 + pl.c1) / 2 - jc, -0.05, -((pl.a0 + pl.a1) / 2 - ja)));
    b.name = 'plank';
    for (const s of [-1, 1]) put(g, new THREE.BoxGeometry(pl.c1 - pl.c0, 0.04, 0.04), T.rope, new THREE.Vector3((pl.c0 + pl.c1) / 2 - jc, 0.85, -((pl.a0 + pl.a1) / 2 - ja) + s * 0.55), false);
  }
}

function buildLamp(g: THREE.Group): void {
  const T = MAT();
  put(g, new THREE.CylinderGeometry(0.1, 0.14, 4.2, 8), T.iron, new THREE.Vector3(0, 2.1, 0));
  put(g, new THREE.BoxGeometry(0.6, 0.05, 0.05), T.iron, new THREE.Vector3(0.25, 4.15, 0));
  put(g, new THREE.BoxGeometry(0.3, 0.38, 0.3), T.lantern, new THREE.Vector3(0.5, 3.92, 0), false);
  put(g, new THREE.ConeGeometry(0.26, 0.2, 4), T.iron, new THREE.Vector3(0.5, 4.2, 0)).rotation.y = Math.PI / 4;
  const halo = put(g, new THREE.SphereGeometry(0.8, 16, 12), T.glow, new THREE.Vector3(0.5, 3.92, 0), false);
  halo.renderOrder = 6;
  const pool = put(g, new THREE.CircleGeometry(3.2, 32), T.pool, new THREE.Vector3(0.5, 0.03, 0), false);
  pool.rotation.x = -Math.PI / 2;
  pool.renderOrder = 5;
}

function crate(T: ReturnType<typeof MAT>): THREE.Group {
  const c = new THREE.Group();
  put(c, new THREE.BoxGeometry(0.7, 0.48, 0.5), T.wood, new THREE.Vector3(0, 0.24, 0));
  for (const y of [0.06, 0.42]) put(c, new THREE.BoxGeometry(0.72, 0.05, 0.52), M(0x5a4228), new THREE.Vector3(0, y, 0), false);
  return c;
}

function buildStores(g: THREE.Group): void {
  const T = MAT();
  for (let i = 0; i < 24; i++) {
    const c = crate(T);
    const layer = Math.floor(i / 6);
    const k = i % 6;
    c.position.set(-0.75 + (k % 3) * 0.75, layer * 0.5, -0.27 + Math.floor(k / 3) * 0.54);
    c.name = `crate${i}`;
    g.add(c);
  }
}

function buildBucket(g: THREE.Group): void {
  const T = MAT();
  put(g, new THREE.CylinderGeometry(0.32, 0.24, 0.5, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x9ea3a6, roughness: 0.4, metalness: 0.7, side: THREE.DoubleSide }), new THREE.Vector3(0, 0.25, 0));
  put(g, new THREE.CircleGeometry(0.24, 16), T.galv, new THREE.Vector3(0, 0.02, 0)).rotation.x = -Math.PI / 2;
  put(g, new THREE.TorusGeometry(0.32, 0.012, 4, 20, Math.PI), T.iron, new THREE.Vector3(0, 0.5, 0));
  for (let i = 0; i < 5; i++) put(g, new THREE.SphereGeometry(0.08, 7, 5), T.potato, new THREE.Vector3(Math.cos(i * 1.3) * 0.12, 0.1, Math.sin(i * 1.3) * 0.12), false);
}

/** The kinds this file draws. */
export const M4_PROPS = new Set(['submarine', 'fuel_jetty', 'quay_lamp', 'stores', 'crate', 'bucket']);

export function buildM4Prop(p: Prop): THREE.Group {
  const g = new THREE.Group();
  switch (p.kind) {
    case 'submarine':
      buildOutside(g, p);
      // handoff: m6. Under way (File 6) nobody goes below: her inside is not drawn.
      if (!p.data?.['under_way']) buildInside(g);
      break;
    case 'fuel_jetty':
      buildJetty(g, p);
      break;
    case 'quay_lamp':
      buildLamp(g);
      break;
    case 'stores':
      buildStores(g);
      break;
    case 'crate':
      g.add(crate(MAT()));
      break;
    case 'bucket':
      buildBucket(g);
      break;
  }
  return g;
}

/** What changes as the file goes on: the hatches, the samovar, the lever, the wheel, the stores. */
export function syncM4Prop(o: THREE.Object3D, p: Prop, dt: number): void {
  const d = p.data ?? {};
  if (p.kind === 'submarine') {
    const lid = o.getObjectByName('hatchLid');
    if (lid) lid.rotation.x += ((d['hatch'] === false ? 0 : -1.9) - lid.rotation.x) * Math.min(1, dt * 3);
    const bl = o.getObjectByName('bridgeLid');
    if (bl) bl.rotation.x += ((d['bridge'] === false ? 0 : -1.35) - bl.rotation.x) * Math.min(1, dt * 3);
    const sam = o.getObjectByName('samovar');
    if (sam) sam.rotation.x += ((d['samovar'] ? 1.45 : 0) - sam.rotation.x) * Math.min(1, dt * 5);
    const tea = o.getObjectByName('tea');
    if (tea) tea.visible = !!d['samovar'];
    const lever = o.getObjectByName('lever');
    if (lever) lever.rotation.x = d['lever'] ? 2.4 : 0.3;
    const wh = o.getObjectByName('machineWheel');
    if (wh) wh.visible = d['wheel'] !== false;
  } else if (p.kind === 'stores') {
    const n = (d['n'] as number) ?? 24;
    for (let i = 0; i < 24; i++) {
      const c = o.getObjectByName(`crate${i}`);
      if (c) c.visible = i < n;
    }
  }
}
