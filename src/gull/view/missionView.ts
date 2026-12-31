/**
 * Draws a mission (src/gull/game/mission.ts) in the 3D scene: its props, items, guards and other people, the guards'
 * vision cones once tagged, falling poop, thrown caps, splats, and rings on highlighted perches (the objective's marker
 * is the HUD's).
 * Rebuilt for each mission; `sync` runs every frame.
 */
import * as THREE from 'three';
import type { Creature } from '../game/wildlife';
import { GULL_SIZE } from './fauna/flockPlumage';
import { FaunaView } from './fauna/faunaView';
import { GuardState, type Guard } from '../game/guard';
import { ItemState, type Item, type ItemKind } from '../game/items';
import { buildCoveProp, COVE_PROPS, syncCoveProp } from './coveProps'; // handoff: (cove)
import type { Mission, MissionEvent, Npc, Prop } from '../game/mission';
import type { Staged } from '../game/photographs';
import type { V3 } from '../game/world';
import { disposeObject, shared, sharedAll } from '../../render/dispose';
import { Cast, capTop, lookFor, type Figure, type FigureLook, type FigurePose } from './figures';
import { GullFlock, PLAYER_BILL, type GullAnim } from './gullModel';
import { AllyState, type Marcher } from '../game/parade';
import { M2, paradeE, type WingMark } from '../game/m2';
import { STAND } from '../game/ambient';
import { Mesher, PropShop, buildArtProp, buildCrate, lampGlassMaterial, propTexts } from './props';
import { MudFlat } from './mud';
import { Effects, LampGlows } from './effects';
import { placeLamps, type Lamp } from './lamplight';
import { Mode, type Gull, type GullEvents } from '../game/gull';
import { M4_PROPS, buildM4Prop, m4CrateGeometry, m4PropsMaterial, syncM4Prop } from './m4props';
import { RIG_LAMP } from './rig';
import { drawnAnim, taskOf } from './tasks';
import { MistLayer } from './mistLayer';
import { PAL } from './palette';
import { BASE_POSTS, ParadeDressing } from './paradeDressing'; // handoff: (parade2)
import { M5_PROPS, buildM5Prop, syncM5Prop } from './m5props';
import { M6_PROPS, buildM6Prop, syncM6Prop } from './m6props';
import { examRaft } from './examRaft';
import { M7_PROPS, buildM7Prop, syncM7Prop } from './m7props';
import { M9Effects } from './m9effects';
import { M9_PROPS, buildM9Prop, levelLighter, syncM9Prop } from './m9props';
import { TROUBLE_PROPS, buildTroubleProp, syncTroubleProp } from './troubleProps';
import { M9_CONDITIONS, Mission9 } from '../game/m9';
import { GRIP_AHEAD, SEEN, buildItem, buildOpenTin, holdItem, seenScale, showOpenTin, type ThrownKind } from './items';
import { buildPayoffProp, syncPayoffProp } from './payoffProps';
import { Umbrellas, buildM2Prop, syncM2Prop } from './m2props'; // (sitting2)
import type { UmbrellaPlan } from '../game/m2second';
import { fitFont } from '../../render/lettering'; // Gull Britannia: (signs)

type ToScene = (e: number, n: number, h: number, out?: THREE.Vector3) => THREE.Vector3;

const M = (color: number, rough = 0.75, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
const MAT = sharedAll({
  wood: M(0x7a5a3a),
  darkWood: M(0x4a3626),
  iron: M(0x2b2d30, 0.5, { metalness: 0.4 }),
  enamel: M(0xe9e7df, 0.35),
  tea: M(0x6b3d1c, 0.2),
  paper: M(0xe8e1cc),
  red: M(0xa3261b),
  slate: M(0x56606a),
  canvas: M(0x8c8a6c),
  olive: M(0x5d6040),
  rope: M(0xb59a68),
  white: M(0xf2f1ea),
  poop: M(0xf4f3ea, 0.35),
  straw: M(0xb79b5c, 0.9),
  glass: M(0xfff2b8, 0.2, { emissive: 0x403010 }),
  hullWhite: M(0xe9e6dc, 0.6),
  bottom: M(0x6b2a22, 0.7),
  // File 3.
  stone: M(0x8a8478, 0.95),
  leather: M(0x5a3a24, 0.7),
});

/** A net over a roof: a mesh of tarred twine, repeated `rx` by `ry` times (a texture of its own for each). */
/**
 * Netting of tarred twine (ground7; File 3's nets read as slabs of dark glass): a diamond mesh about 10 cm across, the
 * twine a weathered tarred brown, open between, with a knot at each crossing, and only the faintest veil: seen from
 * across the harbour it is a brown haze over the slates, the roof showing through it.
 */
function netTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  // The faintest veil (a net's twines blur together at range), then the twine: tarred, weathered brown, paler than
  // the slates under it so that the net reads on a roof.
  x.fillStyle = 'rgba(96, 82, 62, 0.08)';
  x.fillRect(0, 0, 64, 64);
  x.strokeStyle = 'rgba(104, 88, 64, 0.95)';
  x.lineWidth = 4.5;
  x.lineCap = 'round';
  // Two meshes a tile each way, on the diagonal: the lines wrap across the tile's edges.
  for (const k of [-64, -32, 0, 32, 64]) {
    x.beginPath();
    x.moveTo(k, 0);
    x.lineTo(k + 64, 64);
    x.moveTo(k + 64, 0);
    x.lineTo(k, 64);
    x.stroke();
  }
  x.fillStyle = 'rgba(88, 72, 52, 1)';
  // A knot where the twines cross (every 16 px on the diagonal lattice).
  for (let kx = 0; kx <= 64; kx += 16) {
    for (let ky = 0; ky <= 64; ky += 16) {
      if ((kx + ky) % 32 !== 0) continue;
      x.beginPath();
      x.arc(kx, ky, 3.4, 0, Math.PI * 2);
      x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The net's mesh: one tile of the texture is this many metres (two diamonds of about 10 cm). */
const NET_TILE_M = 0.2;

/**
 * A net laid over a roof (ground7): a sheet staked at its corners that lies on the slates and ridge under it and sags
 * between them, hanging down over the eaves where the roof ends. `roof(e, n)` is what is under it (the bake's top);
 * the sheet settles on it by relaxation, each point drawn to its neighbours and pulled down a little, never through
 * what is under it. Drawing only: the net's place and size are the game's (m3.ts).
 */
function drapedNet(p: Prop, w: number, l: number, roof: (e: number, n: number) => number): THREE.BufferGeometry {
  const step = 0.5;
  const nx = Math.max(2, Math.round(w / step) + 1);
  const nz = Math.max(2, Math.round(l / step) + 1);
  const h0 = p.pos.h;
  // What holds the sheet up at each point (local metres over the prop's foot): the roof where the roof is near the net's
  // height, else nothing for 4.5 m (over a yard or a lower roof it hangs as a skirt).
  const support = new Float32Array(nx * nz);
  const y = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const lx = -w / 2 + (w * i) / (nx - 1);
      const lz = -l / 2 + (l * j) / (nz - 1);
      const r = roof(p.pos.e + lx, p.pos.n - lz) + 0.15 - h0;
      const s = r > -4 ? r : -4.5;
      support[j * nx + i] = s;
      y[j * nx + i] = Math.max(s, 0);
    }
  }
  // Relax: each point the mean of its neighbours, less a little for its weight, never under what holds it.
  const sag = 0.012;
  for (let it = 0; it < 160; it++) {
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const v = j * nx + i;
        let sum = 0;
        let k = 0;
        if (i > 0) {
          sum += y[v - 1]!;
          k++;
        }
        if (i < nx - 1) {
          sum += y[v + 1]!;
          k++;
        }
        if (j > 0) {
          sum += y[v - nx]!;
          k++;
        }
        if (j < nz - 1) {
          sum += y[v + nx]!;
          k++;
        }
        y[v] = Math.max(support[v]!, sum / k - sag);
      }
    }
  }
  const pos = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const v = j * nx + i;
      pos.set([-w / 2 + (w * i) / (nx - 1), y[v]!, -l / 2 + (l * j) / (nz - 1)], v * 3);
    }
  }
  // The mesh's own length along the sheet, so the diamonds keep their size where it hangs.
  const mid = (a: number) => Math.floor(a / 2);
  const dist = (a: number, b: number) => Math.hypot(pos[a * 3]! - pos[b * 3]!, pos[a * 3 + 1]! - pos[b * 3 + 1]!, pos[a * 3 + 2]! - pos[b * 3 + 2]!);
  for (let j = 0; j < nz; j++) {
    let u = 0;
    uv[(j * nx + mid(nx)) * 2] = 0;
    for (let i = mid(nx) + 1; i < nx; i++) uv[(j * nx + i) * 2] = u += dist(j * nx + i, j * nx + i - 1) / NET_TILE_M;
    u = 0;
    for (let i = mid(nx) - 1; i >= 0; i--) uv[(j * nx + i) * 2] = u -= dist(j * nx + i, j * nx + i + 1) / NET_TILE_M;
  }
  for (let i = 0; i < nx; i++) {
    let v = 0;
    uv[(mid(nz) * nx + i) * 2 + 1] = 0;
    for (let j = mid(nz) + 1; j < nz; j++) uv[(j * nx + i) * 2 + 1] = v += dist(j * nx + i, (j - 1) * nx + i) / NET_TILE_M;
    v = 0;
    for (let j = mid(nz) - 1; j >= 0; j--) uv[(j * nx + i) * 2 + 1] = v -= dist(j * nx + i, (j + 1) * nx + i) / NET_TILE_M;
  }
  const idx: number[] = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
};

/** A wooden boat hull along −z (bow), beam `b`, length `l`, freeboard `f` above the waterline. */
function hull(l: number, b: number, f: number, colour: number): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, -l / 2);
  shape.quadraticCurveTo(b / 2, -l / 2 + l * 0.18, b / 2, -l / 2 + l * 0.42);
  shape.lineTo(b / 2 * 0.92, l / 2);
  shape.lineTo(-b / 2 * 0.92, l / 2);
  shape.lineTo(-b / 2, -l / 2 + l * 0.42);
  shape.quadraticCurveTo(-b / 2, -l / 2 + l * 0.18, 0, -l / 2);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: f + 0.6, bevelEnabled: false });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, f, 0);
  add(g, geo, M(colour, 0.6));
  const deck = new THREE.ShapeGeometry(shape);
  deck.rotateX(Math.PI / 2);
  add(g, deck, MAT.wood, 0, f - 0.12);
  // Rubbing strake and boot-top.
  const strake = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
  strake.rotateX(Math.PI / 2);
  add(g, strake, MAT.hullWhite, 0, f + 0.04).scale.set(1.02, 1, 1.01);
  const boot = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
  boot.rotateX(Math.PI / 2);
  add(g, boot, MAT.bottom, 0, 0.06).scale.set(1.01, 1, 1.005);
  return g;
}

/** The town's other gulls (Mission.ambient) drawn at once; more than this are not drawn. */
const AMBIENT_MAX = 16;
/** Beyond this (m from the camera) another gull is a speck: not posed, not drawn. */
const FLOCK_RANGE = 450;
/** Scratch for posing the flock: one object, rewritten for each gull. */
const FLOCK_ANIM: GullAnim = { time: 0, airborne: false, flapPhase: 0, flapping: false, braking: false, diving: false, tumbling: false, walk: 0, walkPhase: 0, floating: false, yawRate: 0, speed: 0 };
const STEP_HZ = 60;
/** What steams or smokes, and from where on the prop (x, y, z in its frame), how big a puff, smoke or steam. */
const STEAM: Partial<Record<string, readonly [number, number, number, number, boolean]>> = {
  mug: [0, 0.14, 0, 0.05, false],
  refreshments: [0.1, 1.47, -0.45, 0.06, false],
  field_kitchen: [0.85, 2.55, 0.35, 0.14, true],
};
/** The crabber two gulls follow in File 1 (the mission moves it; it is not one of its props). */
const WAKE_BOAT = { id: 'wake-boat', kind: 'crabber', pos: { e: 0, n: 0, h: 0 }, yaw: 0, data: { name: 'KINGFISHER', colour: 0x2f5d4a } };
/** A stride on the mud (m): a footprint is pressed each time someone has gone this far. */
const STRIDE = 0.36;
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Beyond this (m from the camera) a person is not posed or drawn. */
const PEOPLE_RANGE = 320;
/** (O-105) Tossed food's glint goes out when the gull is this near it on the plan (m): found. */
const TOSSED_FOUND_M = 1.5;
/**
 * (O-105) The shade under tossed food: a soft dark round on the ground, darkest in the middle and nothing at its rim,
 * so that pale food on pale paving has an edge and nobody takes it for a manhole. `r` is its radius at life size (the
 * scatter is 0.2 to 0.42 m across); it grows with the food.
 */
const TOSSED_SHADE = { r: 0.36, lift: 0.008, opacity: 0.5 } as const;
/** The shade's round: black, whole at its middle and clear at its rim (a vertex colour with an alpha). */
function shadeRound(): THREE.BufferGeometry {
  const g = new THREE.CircleGeometry(TOSSED_SHADE.r, 20).rotateX(-Math.PI / 2);
  const n = g.attributes['position']!.count;
  const c = new Float32Array(n * 4);
  // The first vertex of a circle is its centre.
  c[3] = 1;
  g.setAttribute('color', new THREE.BufferAttribute(c, 4));
  return g;
}
/** Splats that people are wearing at once (three blobs each); the oldest goes when another lands. */
const WORN_SPLATS = 24;
/** Scratch for posing people: one object, rewritten for each. */
const POSE: FigurePose = { anim: 'idle', phase: 0, moving: false, running: false, time: 0, headYaw: 0, headPitch: 0, mug: false, capOff: false };

interface WornSplat {
  fig: Figure;
  /** Three blobs: offset on the cap (x, z) and radius. */
  blobs: number[];
}

/** One flattened blob of a splat; four make a splat. Shared by every mission view. */
const SPLAT_GEO = shared(new THREE.SphereGeometry(1, 8, 4));
const SPLAT_BLOBS = 480;
/** Blobs in a splat on a surface: a middle, three spatters, two that run. */
const SPLAT_PARTS = 6;
const UP = new THREE.Vector3(0, 1, 0);

interface FreshSplat {
  base: number;
  t: number;
  r0: number;
  steep: number;
  centre: THREE.Vector3;
  n: THREE.Vector3;
  q: THREE.Quaternion;
  run: THREE.Vector3;
  off: Float32Array;
  r: Float32Array;
}
const freshSplat = (): FreshSplat => ({ base: 0, t: 9, r0: 0, steep: 0, centre: new THREE.Vector3(), n: new THREE.Vector3(), q: new THREE.Quaternion(), run: new THREE.Vector3(), off: new Float32Array(SPLAT_PARTS * 2), r: new Float32Array(SPLAT_PARTS) });

/** `roof(e, n)`, where given, is what lies under a prop that is draped over something (a net). */
function buildProp(p: Prop, roof?: (e: number, n: number) => number): THREE.Object3D {
  // File 4's boat, jetty and stores (m4props.ts).
  if (M4_PROPS.has(p.kind)) return buildM4Prop(p);
  // File 5's ferry, dog, steamer, train and the rest (m5props.ts).
  if (M5_PROPS.has(p.kind)) return buildM5Prop(p);
  // File 6's College wing, ferry, boom, beam and moon (m6props.ts).
  if (M6_PROPS.has(p.kind)) return buildM6Prop(p);
  // File 7's lighters, booms, ladder and steam (m7props.ts).
  if (M7_PROPS.has(p.kind)) return buildM7Prop(p);
  // handoff: (qualify) The Examiner's chair on its raft, in the exercise after File 2 (examRaft.ts).
  if (p.kind === 'exam_raft') return examRaft(p);
  // File 9's periscope, records lighter, dinghy, guard boats and searchlights (m9props.ts).
  if (M9_PROPS.has(p.kind)) return buildM9Prop(p);
  // (O-129) File 1's wet kerb, bucket, board, notice and colander (troubleProps.ts).
  if (TROUBLE_PROPS.has(p.kind)) return buildTroubleProp(p);
  const g = new THREE.Group();
  switch (p.kind) {
    case 'nest': {
      const ring = new THREE.TorusGeometry(0.42, 0.13, 6, 14);
      ring.rotateX(Math.PI / 2);
      add(g, ring, MAT.straw, 0, 0.1);
      add(g, new THREE.CylinderGeometry(0.4, 0.35, 0.06, 12), MAT.straw, 0, 0.04);
      // A couple of tins and a crust: the Resistance pantry.
      add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), MAT.iron, 0.18, 0.1, 0.05);
      break;
    }
    case 'lamp': {
      add(g, new THREE.CylinderGeometry(0.14, 0.2, 0.5, 8), MAT.iron, 0, 0.25);
      add(g, new THREE.CylinderGeometry(0.06, 0.08, 3.4, 8), MAT.iron, 0, 2.2);
      add(g, new THREE.BoxGeometry(0.34, 0.42, 0.34), MAT.glass, 0, 4.05);
      add(g, new THREE.ConeGeometry(0.3, 0.22, 4), MAT.iron, 0, 4.37).rotation.y = Math.PI / 4;
      add(g, new THREE.BoxGeometry(0.5, 0.04, 0.04), MAT.iron, 0, 3.6);
      break;
    }
    case 'trawler':
    case 'crabber': {
      const big = p.kind === 'trawler';
      const l = big ? 9.4 : 10;
      const colour = (p.data?.colour as number) ?? 0x2f4a6b;
      g.add(hull(l, big ? 3.3 : 3.4, big ? 1.0 : 0.95, colour));
      // Wheelhouse forward of midships, mast ahead of it.
      const wh = add(g, new THREE.BoxGeometry(1.8, 1.9, 2.0), MAT.hullWhite, 0, (big ? 1.0 : 0.95) + 0.95, -1.5);
      wh.material = MAT.hullWhite;
      add(g, new THREE.BoxGeometry(1.95, 0.08, 2.15), MAT.slate, 0, (big ? 1.0 : 0.95) + 1.94, -1.5);
      for (const x of [-0.91, 0.91]) add(g, new THREE.BoxGeometry(0.02, 0.5, 1.2), MAT.glass, x, (big ? 1.0 : 0.95) + 1.4, -1.5, false);
      const mastZ = big ? -1.2 : -3.2;
      add(g, new THREE.CylinderGeometry(0.06, 0.09, big ? 6.6 : 4.5, 8), MAT.wood, 0, (big ? 1.0 : 0.95) + (big ? 3.3 : 2.25), mastZ);
      if (big) {
        // A furled mizzen and a gallows: a Brixham boat.
        add(g, new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), MAT.wood, 0, 1.0 + 1.6, 3.4);
        add(g, new THREE.CylinderGeometry(0.12, 0.12, 2.4, 8), MAT.canvas, 0, 1.0 + 1.9, 3.4).rotation.x = Math.PI / 2;
      }
      // Her name across the transom.
      const name = String(p.data?.name ?? '');
      if (name) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 48;
        const x = c.getContext('2d')!;
        x.fillStyle = '#' + colour.toString(16).padStart(6, '0');
        x.fillRect(0, 0, 256, 48);
        x.fillStyle = '#f2efe4';
        fitFont(x, name, 'bold 30px Georgia, serif', 230); // (signs)
        x.textAlign = 'center';
        x.fillText(name, 128, 34, 230);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.42), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
        plate.position.set(0, (big ? 1.0 : 0.95) - 0.25, l / 2 + 0.02);
        g.add(plate);
      }
      break;
    }
    case 'lobster_pot': {
      const base = add(g, new THREE.BoxGeometry(0.75, 0.06, 0.55), MAT.darkWood, 0, 0.03);
      void base;
      const arch = new THREE.CylinderGeometry(0.28, 0.28, 0.75, 10, 1, true, 0, Math.PI);
      arch.rotateZ(Math.PI / 2);
      const a = add(g, arch, new THREE.MeshStandardMaterial({ color: 0x3d5a4a, roughness: 0.8, wireframe: true }), 0, 0.06);
      a.rotation.x = 0;
      add(g, new THREE.TorusGeometry(0.1, 0.02, 4, 10), MAT.rope, 0, 0.32, 0).rotation.y = Math.PI / 2;
      // The lid of the parlour, hinged along one side: the skipper lifts it (data.open).
      const hinge = new THREE.Group();
      hinge.name = 'lid';
      hinge.position.set(0, 0.34, -0.16);
      add(hinge, new THREE.BoxGeometry(0.3, 0.025, 0.3), MAT.darkWood, 0, 0, 0.15);
      g.add(hinge);
      break;
    }
    case 'net': {
      // Netting over a roof, staked at the corners: draped on the slates and hanging over the eaves (drapedNet).
      const w = (p.data?.w as number) ?? 10;
      const l = (p.data?.l as number) ?? 10;
      const mat = new THREE.MeshStandardMaterial({ map: netTexture(), transparent: true, side: THREE.DoubleSide, roughness: 1, depthWrite: false });
      const geo = roof ? drapedNet(p, w, l, roof) : new THREE.PlaneGeometry(w, l, 1, 1).rotateX(-Math.PI / 2);
      if (!roof) {
        const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (w / NET_TILE_M), uv.getY(k) * (l / NET_TILE_M));
      }
      add(g, geo, mat, 0, 0, 0, false);
      // A stake at each corner, where the sheet comes down to it.
      const ys = geo.getAttribute('position') as THREE.BufferAttribute;
      const corners: [number, number][] = [[-w / 2, -l / 2], [w / 2, -l / 2], [-w / 2, l / 2], [w / 2, l / 2]];
      for (const [x, z] of corners) {
        let best = 0;
        let bd = Infinity;
        for (let k = 0; k < ys.count; k++) {
          const d = Math.hypot(ys.getX(k) - x, ys.getZ(k) - z);
          if (d < bd) {
            bd = d;
            best = k;
          }
        }
        add(g, new THREE.CylinderGeometry(0.04, 0.05, 0.6, 6), MAT.darkWood, x, ys.getY(best) - 0.25, z);
      }
      break;
    }
    case 'peg': {
      // A tent peg as big as a forearm, a rope from it to the net's corner.
      const peg = add(g, new THREE.CylinderGeometry(0.05, 0.025, 0.5, 6), MAT.darkWood, 0, 0.2);
      peg.name = 'peg';
      add(g, new THREE.CylinderGeometry(0.012, 0.012, 1.2, 4), MAT.rope, -0.55, 0.35, 0).rotation.z = Math.PI / 2.3;
      break;
    }
    case 'bollard': {
      add(g, new THREE.CylinderGeometry(0.17, 0.2, 0.52, 12), MAT.iron, 0, 0.26);
      add(g, new THREE.CylinderGeometry(0.23, 0.2, 0.08, 12), MAT.iron, 0, 0.56);
      break;
    }
    case 'ledge': {
      // A stone step let into the river face of the Embankment wall, a mooring ring above it.
      const top = (p.data?.top as number) ?? 1.4;
      const h = Math.max(0.5, top - p.pos.h);
      add(g, new THREE.BoxGeometry(2.3, h, 2.2), MAT.stone, 0, h / 2);
      add(g, new THREE.TorusGeometry(0.12, 0.02, 4, 10), MAT.iron, -1.1, h + 0.55, 0).rotation.y = Math.PI / 2;
      break;
    }
    case 'case': {
      add(g, new THREE.BoxGeometry(0.5, 0.36, 0.36), MAT.leather, 0, 0.18);
      add(g, new THREE.BoxGeometry(0.2, 0.03, 0.04), MAT.iron, 0, 0.375);
      break;
    }
    case 'bench': {
      add(g, new THREE.BoxGeometry(0.45, 0.05, 1.8), MAT.wood, 0, 0.46);
      add(g, new THREE.BoxGeometry(0.05, 0.45, 1.8), MAT.wood, -0.24, 0.72);
      for (const z of [-0.8, 0.8]) add(g, new THREE.BoxGeometry(0.5, 0.46, 0.06), MAT.iron, 0, 0.23, z);
      break;
    }
    case 'newspaper':
      add(g, new THREE.BoxGeometry(0.42, 0.01, 0.38), MAT.paper, 0, 0.005, 0, false);
      break;
    case 'sill':
      add(g, new THREE.BoxGeometry(0.42, 0.08, 1.1), MAT.white, 0, -0.04);
      break;
    case 'table': {
      add(g, new THREE.BoxGeometry(0.95, 0.05, 1.35), MAT.wood, 0, 0.755);
      for (const x of [-0.4, 0.4]) for (const z of [-0.6, 0.6]) add(g, new THREE.BoxGeometry(0.05, 0.73, 0.05), MAT.darkWood, x, 0.365, z);
      // A tin of pens and an ashtray: an office out of doors.
      add(g, new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8), MAT.iron, 0.3, 0.83, -0.45);
      break;
    }
    case 'chair': {
      add(g, new THREE.BoxGeometry(0.42, 0.04, 0.42), MAT.wood, 0, 0.45);
      add(g, new THREE.BoxGeometry(0.04, 0.5, 0.42), MAT.wood, -0.2, 0.72);
      for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) add(g, new THREE.BoxGeometry(0.035, 0.45, 0.035), MAT.darkWood, x, 0.225, z);
      break;
    }
    case 'pump': {
      add(g, new THREE.CylinderGeometry(0.16, 0.2, 1.2, 10), M(0x2e4a3b, 0.5), 0, 0.6);
      add(g, new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(0x2e4a3b, 0.5), 0, 1.2);
      add(g, new THREE.CylinderGeometry(0.04, 0.05, 0.4, 6), M(0x2e4a3b, 0.5), 0, 0.85, -0.25).rotation.x = Math.PI / 2.4;
      add(g, new THREE.BoxGeometry(0.04, 0.04, 0.7), MAT.iron, 0, 1.25, 0.3).rotation.x = -0.4;
      add(g, new THREE.BoxGeometry(0.5, 0.15, 0.35), M(0x7d7a72), 0, 0.075, -0.4);
      break;
    }
    case 'field_kitchen': {
      add(g, new THREE.BoxGeometry(1.5, 0.9, 2.1), MAT.olive, 0, 0.75);
      add(g, new THREE.CylinderGeometry(0.42, 0.42, 1.1, 12), MAT.olive, 0, 1.3, -0.3).rotation.x = Math.PI / 2;
      add(g, new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8), MAT.iron, 0.4, 2.0, 0.6);
      for (const z of [-0.8, 0.8]) for (const x of [-0.78, 0.78]) add(g, new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), MAT.iron, x, 0.32, z).rotation.z = Math.PI / 2;
      add(g, new THREE.CylinderGeometry(0.12, 0.12, 0.25, 10), MAT.enamel, -0.4, 1.33, 0.7);
      break;
    }
    case 'barrel': {
      add(g, new THREE.CylinderGeometry(0.29, 0.29, 0.9, 12), M(0x6e4b2c), 0, 0.45);
      for (const y of [0.15, 0.75]) add(g, new THREE.TorusGeometry(0.3, 0.015, 4, 16), MAT.iron, 0, y).rotation.x = Math.PI / 2;
      break;
    }
    case 'mug': {
      const mug = add(g, new THREE.CylinderGeometry(0.06, 0.055, 0.12, 12), MAT.enamel, 0, 0.06);
      add(mug, new THREE.CylinderGeometry(0.052, 0.052, 0.01, 12), MAT.tea, 0, 0.05, 0, false);
      add(mug, new THREE.TorusGeometry(0.03, 0.008, 4, 8), MAT.enamel, 0.065, 0).rotation.y = Math.PI / 2;
      mug.name = 'mug';
      break;
    }
    case 'stand': {
      const w = (p.data?.w as number) ?? 4;
      const l = (p.data?.l as number) ?? 12;
      const deck = (p.data?.deck as number) ?? 1.6;
      // Deck on trestles, skirted in red, a canopy on four posts, steps at the north end.
      add(g, new THREE.BoxGeometry(w, 0.12, l), MAT.wood, 0, deck - 0.06);
      const skirt = add(g, new THREE.BoxGeometry(0.04, deck - 0.12, l), MAT.red, -w / 2 - 0.02, (deck - 0.12) / 2);
      void skirt;
      add(g, new THREE.BoxGeometry(w, deck - 0.12, 0.04), MAT.red, 0, (deck - 0.12) / 2, -l / 2 - 0.02);
      add(g, new THREE.BoxGeometry(w, deck - 0.12, 0.04), MAT.red, 0, (deck - 0.12) / 2, l / 2 + 0.02);
      for (let i = 0; i < 4; i++) add(g, new THREE.BoxGeometry(1.4, (deck / 4) * (i + 1), 0.4), MAT.darkWood, w / 2 - 0.9, ((deck / 4) * (i + 1)) / 2, -l / 2 - 0.2 - (3 - i) * 0.4);
      for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) for (const z of [-l / 2 + 0.2, l / 2 - 0.2]) add(g, new THREE.CylinderGeometry(0.08, 0.08, 3, 8), MAT.darkWood, x, deck + 1.5, z);
      add(g, new THREE.BoxGeometry(w + 0.6, 0.16, l + 0.6), MAT.canvas, 0, deck + 3.08);
      const banner = (text: string, width: number, height: number, bg: string, fg: string) => {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = 96;
        const x = c.getContext('2d')!;
        x.fillStyle = bg;
        x.fillRect(0, 0, 1024, 96);
        x.fillStyle = fg;
        fitFont(x, text, 'bold 54px Georgia, serif', 950); // (signs) a hand clear of the cloth's ends
        x.textAlign = 'center';
        x.fillText(text, 512, 66, 950);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
      };
      // Facing the road (west, −x here: the prop is not turned).
      const b1 = banner('INSPECTION OF THE DARTMOUTH GARRISON', l, 0.5, '#9c1f17', '#f4e6a1');
      b1.rotation.y = -Math.PI / 2;
      b1.position.set(-w / 2 - 0.32, deck + 2.75, 0);
      g.add(b1);
      const b2 = banner('СЛАВА СОВЕТСКОЙ АРМИИ!', l * 0.8, 0.45, '#9c1f17', '#f4e6a1');
      b2.rotation.y = -Math.PI / 2;
      b2.position.set(-w / 2 - 0.05, deck * 0.55, 0);
      g.add(b2);
      // Lectern and refreshments are placed by the mission (game coordinates): see the 'lectern' and 'urn' parts below.
      break;
    }
    case 'lectern': {
      add(g, new THREE.BoxGeometry(0.5, 1.05, 0.6), MAT.darkWood, 0, 0.525);
      add(g, new THREE.BoxGeometry(0.62, 0.05, 0.8), M(0x9a7550), 0, 1.11).rotation.x = -0.12;
      add(g, new THREE.BoxGeometry(0.3, 0.3, 0.02), MAT.red, 0, 0.7, -0.31);
      break;
    }
    case 'pile': {
      // From the bed to its top (absolute height in data.top; the prop stands on the bed).
      const top = (p.data?.top as number) ?? 4.6;
      const len = Math.max(1, top - p.pos.h);
      add(g, new THREE.CylinderGeometry(0.2, 0.24, len, 10), M(0x4b3a2a, 0.9), 0, len / 2);
      add(g, new THREE.CylinderGeometry(0.21, 0.21, 0.06, 10), MAT.iron, 0, len - 0.25);
      break;
    }
    case 'refreshments': {
      add(g, new THREE.BoxGeometry(1.0, 0.84, 1.4), MAT.white, 0, 0.42);
      add(g, new THREE.CylinderGeometry(0.16, 0.18, 0.42, 12), M(0xb8b8b0, 0.3, { metalness: 0.6 }), 0.1, 1.05, -0.45);
      add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), MAT.enamel, -0.1, 0.85, 0.2);
      break;
    }
    default:
      add(g, new THREE.BoxGeometry(0.5, 0.5, 0.5), MAT.red, 0, 0.25);
  }
  return g;
}

function coneMesh(range: number, fovDeg: number): THREE.Mesh {
  const segs = 20;
  const half = ((fovDeg / 2) * Math.PI) / 180;
  const pos: number[] = [];
  const col: number[] = [];
  for (let i = 0; i < segs; i++) {
    const a0 = -half + (2 * half * i) / segs;
    const a1 = -half + (2 * half * (i + 1)) / segs;
    pos.push(0, 0, 0, Math.sin(a0) * range, 0, -Math.cos(a0) * range, Math.sin(a1) * range, 0, -Math.cos(a1) * range);
    col.push(1, 1, 1, 0.5, 1, 1, 1, 0.04, 1, 1, 1, 0.04);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // (review 9, Z-6) Laid over the ground, not added to it: its strength is each corner's alpha. Added, a calm man's
  // white cone took sunlit setts to flat white, which read as a hole in the quay.
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = 4;
  return m;
}

const CONE_COLOURS: Record<number, number> = {
  [GuardState.Routine]: 0xffffff,
  [GuardState.Return]: 0xffffff,
  [GuardState.Suspicious]: 0xffd633,
  [GuardState.Investigate]: 0xffd633,
  [GuardState.Alert]: 0xff3326,
  [GuardState.Search]: 0xff8c26,
  [GuardState.Distracted]: 0x8cb3ff,
  [GuardState.Recover]: 0xffd633,
};

export class MissionView {
  readonly group = new THREE.Group();
  private readonly props = new Map<Prop, THREE.Object3D>();
  private readonly items = new Map<Item, { obj: THREE.Object3D; glint?: THREE.Mesh; shade?: THREE.Mesh }>();
  /** Everybody (guards, the others, the parade) is one mesh: one draw call a pass. */
  private readonly cast: Cast;
  private readonly figures = new Map<Guard | Npc, Figure>();
  private readonly marchFigs = new Map<Marcher, Figure>();
  /** A boat the mission moves but does not list as a prop (the crabber two gulls follow in Mission 1). */
  private wakeBoat?: { obj: THREE.Object3D; track: { pos: V3; vel?: V3 }; yaw: number };
  /** A spotter's man and his glass (File 3's Sorokin), if the mission has one: for the glint and the tilted cone. */
  private readonly spotter?: { guard: Guard; spotter: { sinceGlint: number } };
  private readonly glint?: THREE.Mesh;
  /** The Bomber Wing (the first slots) and the town's other gulls, one draw call for all of them. */
  private readonly flock: GullFlock;
  private readonly ambientSlot = new Map<string, number>();
  private readonly ambientSeen = new Set<string>();
  private readonly ambientFree: number[] = [];
  private readonly walkPhase: Float32Array;
  /** Where each standing ambient gull was when its footing was last worked out (e, n, h), and the answer. */
  private readonly footing: Float64Array;
  private readonly afloat: Uint8Array;
  private readonly sv = new THREE.Vector3();
  private readonly sv2 = new THREE.Vector3();
  /** The ferries' wash and wake, the boom's drips: a clock, a count, where each ferry was, how far up the boom was. */
  private washT = 0;
  private washN = 0;
  private boomUp = 0;
  private readonly lastAt = new Map<Prop, THREE.Vector3>();
  /** File 5's mist on the water (mistLayer.ts), drawn while the mission has mist. */
  private mistLayer?: MistLayer;
  private mistOf?: { thickness(): number };
  /** File 4's stores chain, drawn passing crates: the men, Borovsky, where each holds a crate, the crates in hand. */
  private stores?: { chain: Guard[]; borovsky?: Guard; watch: { crates: number; hatchShut: boolean }; carried?: Prop; hold: Map<Guard, THREE.Vector3>; mesh: THREE.InstancedMesh };
  private readonly cones = new Map<Guard, THREE.Mesh>();
  private readonly poops: THREE.Mesh[] = [];
  private readonly caps: THREE.Object3D[] = [];
  /** Crates under people sitting where the mission put nothing to sit on, and where each stands (e, n, h). */
  private readonly seats: { crate: THREE.Object3D; e: number; n: number; h: number }[] = [];
  /** Splats on people's caps: one instanced mesh, placed on each cap every frame. */
  private readonly worn: WornSplat[] = [];
  private readonly nine?: M9Effects;
  /** What its effects were last drawn with (`stage` draws them again for a photograph, and puts them back). */
  private nineAir?: [camera: THREE.Camera, still: boolean, air: { speed: number; fromDeg: number }];
  private readonly wornMesh: THREE.InstancedMesh;
  private readonly wm = new THREE.Matrix4();
  private readonly wm2 = new THREE.Matrix4();
  /** Splats on the ground and roofs: one instanced mesh, four blobs a splat, in metres above datum. */
  private readonly splatMesh: THREE.InstancedMesh;
  private readonly splatHolder = new THREE.Group();
  /** The props' one material and texture. */
  private readonly shop: PropShop;
  /** The Boat Float's mud at low water (File 3), in metres above datum like the splats. */
  private readonly mudHolder = new THREE.Group();
  private readonly mud?: MudFlat;
  /** Where each person last pressed a footprint into the mud, and with which foot. */
  private readonly strides = new Map<object, { e: number; n: number; side: number }>();
  /** Dust, feathers, spray, steam, rings, the drops' trails, wind streaks. */
  readonly fx = new Effects();
  /** Splats still spreading (a few at once). */
  private readonly fresh: FreshSplat[] = [freshSplat(), freshSplat(), freshSplat(), freshSplat(), freshSplat(), freshSplat()];
  private freshNext = 0;
  private readonly fxv = new THREE.Vector3();
  private readonly fxw = new THREE.Vector3();
  private readonly wv = new THREE.Vector3();
  private readonly ws = new THREE.Vector3();
  /** Clocks for the steady emitters (steam, smoke, the wake, the gull's prints). */
  private steamT = 0;
  private wakeT = 0;
  private readonly gullStride = { e: NaN, n: NaN, side: 1 };
  /**
   * How dark it is, for the lamps: 0 by day, 1 at night. Their lanterns glow and throw a pool of light (LampGlows).
   * Whoever sets a mission at dusk sets this (File 4).
   */
  lampLight = 0;
  readonly lamps = new LampGlows(16);
  /** Reduced motion: the effects go quiet (the controller sets this). */
  set reducedMotion(v: boolean) {
    this.fx.quiet = v || this.systemQuiet;
    this.still = v || this.systemQuiet;
  }

  /** Reduced motion: what swings or falls in the payoffs (payoffProps.ts) is simply open, out or down. */
  private still = false;

  private readonly systemQuiet = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private splatNext = 0;
  private readonly perchRings: THREE.Mesh[] = [];
  private readonly poopGeo = new THREE.SphereGeometry(0.07, 8, 4);
  private readonly capGeo: THREE.Object3D;

  /** (people) The model of a thrown thing: a guard's cap, or what a townsperson threw (each made once, then cloned). */
  private thrownModel(what: string): THREE.Object3D {
    if (what === 'cap') return this.capGeo.clone();
    let t = this.thrownModels.get(what);
    if (!t) {
      // (O-105) Food on its way is the handful that will lie there.
      t = buildItem(what as ItemKind | ThrownKind, this.shop, true);
      this.thrownModels.set(what, t);
    }
    return t.clone();
  }
  private readonly thrownModels = new Map<string, THREE.Object3D>();
  private t = 0;
  /**
   * File 2: the Wing's box on the ground (M2-1), drawn while the controller allows the drop marker. Each of the Wing's
   * drops is a square mark where it would land if the leader released now: a hollow white square on a dark edge, or,
   * where it would hit a man, a filled red one (shape as well as colour). Drawn between steps like everything else
   * here, and never animated.
   */
  showWingBox = true;
  private wingBox?: WingBoxView;
  /** (O-100) File 3's tin, open on the ledge with what has come out of it. */
  private openTin?: THREE.Object3D;
  /** File 2's white lines, kerb stones and saluting-base markers (metres above datum, placed by the water level). */
  private paradeLines?: THREE.Mesh;
  /** handoff: (parade2) File 2's flags, bunting, rope, carpet and chairs (paradeDressing.ts). */
  private paradeDressing?: ParadeDressing;
  /** (sitting2) File 2 sat again: what the garrison is about, and the section's umbrellas (m2props.ts). */
  private plan2?: UmbrellaPlan;
  private brollies?: Umbrellas;
  /** Where each moving thing was before the last game step, to draw between steps. */
  /** (fauna) The wildlife, and the gulls of a file with no flock. */
  private readonly fauna: FaunaView;
  private freeGulls: readonly Creature[] = [];
  private readonly freeView = new THREE.Frustum();
  private readonly freeM = new THREE.Matrix4();
  private readonly freeBall = new THREE.Sphere();
  /** (fauna) The foot as drawn, for the wildlife's feet beyond the fine grids (the controller sets it). */
  /** (fauna2) One of the wildlife calls, for so long (the controller, as the call is heard): it is seen to. */
  say(id: string, secs: number): void {
    this.fauna.say(id, secs);
  }
  set drawnFoot(f: (e: number, n: number) => number) {
    this.fauna.drawnFoot = f;
  }

  /** File 9: her periscope's way through the water, for the water's own wake; nothing in the other files. */
  underWay(): ReturnType<M9Effects['underWay']> {
    return this.nine?.underWay();
  }

  private readonly prev = new WeakMap<object, { e: number; n: number; h: number; yaw: number }>();

  /** // handoff: (firstweek) A small prop whose own list has changed in play (the nest's lid, with one thing more on it): drawn afresh. */
  redraw(p: Prop): void {
    const was = this.props.get(p);
    const o = was && buildArtProp(p, this.shop);
    if (!was || !o) return;
    this.group.remove(was);
    this.props.set(p, o);
    this.group.add(o);
  }

  constructor(readonly mission: Mission, private readonly toScene: ToScene) {
    this.group.name = 'mission';
    // One material and one small texture (names, planking) for every prop that props.ts builds.
    const track0 = (mission as unknown as { watch?: { wake?: { pos?: V3 } } }).watch?.wake;
    this.shop = new PropShop(propTexts(track0?.pos ? [...mission.props, WAKE_BOAT] : mission.props));
    this.group.add(this.mudHolder);
    this.group.add(this.fx.group);
    this.group.add(this.lamps.group);
    this.fx.quiet = this.systemQuiet;
    this.still = this.systemQuiet;
    // At low water the Boat Float is mud (File 3): drawn as such, over the town's own ground.
    if (mission.props.some((p) => p.data?.aground === true)) {
      this.mud = new MudFlat((e, n) => mission.world.cellTop(e, n));
      this.mudHolder.add(this.mud.mesh);
    }
    for (const p of mission.props) {
      const o = buildPayoffProp(p, this.shop) ?? buildM2Prop(p, this.shop) ?? buildCoveProp(p, this.shop) ?? (M4_PROPS.has(p.kind) ? undefined : buildArtProp(p, this.shop)) ?? buildProp(p, (e, n) => mission.world.cellTop(e, n));
      this.props.set(p, o);
      this.group.add(o);
    }
    for (const it of mission.items) this.addItem(it);
    // The people: one cast, in the order guards, others, parade.
    const looks: FigureLook[] = [];
    for (const g of mission.guards) looks.push(lookFor(g.id, g.style));
    for (const n of mission.npcs) looks.push(lookFor(n.id, n.style));
    for (const mm of mission.marchers) looks.push(lookFor(mm.id, 'marcher'));
    this.cast = new Cast(looks);
    // (A mission with nobody in it, free flight, draws no people at all.)
    if (looks.length) this.group.add(this.cast.mesh);
    let k = 0;
    for (const g of mission.guards) {
      this.figures.set(g, this.cast.figures[k++]!);
      const cone = coneMesh(g.viewRange, g.fovDeg);
      cone.visible = false;
      this.cones.set(g, cone);
      this.group.add(cone);
    }
    for (const n of mission.npcs) {
      this.figures.set(n, this.cast.figures[k++]!);
      // Somebody sitting where the mission has put nothing to sit on gets a crate.
      if (n.anim === 'sit' && !mission.props.some((p) => p.kind === 'bench' && Math.hypot(p.pos.e - n.pos.e, p.pos.n - n.pos.n) < 1.2)) {
        const cm = new Mesher();
        buildCrate(cm);
        const crate = add(this.group, cm.build(), this.shop.material);
        // handoff: qa (F-9). Placed each frame in sync(), as every prop is: placed here, it took the scene's water
        // level from the last frame drawn, which after a file at another tide put it metres up in the air.
        this.seats.push({ crate, e: n.pos.e - Math.sin(n.yaw) * 0.06, n: n.pos.n - Math.cos(n.yaw) * 0.06, h: n.pos.h });
        crate.rotation.y = -n.yaw;
      }
    }
    for (const mm of mission.marchers) this.marchFigs.set(mm, this.cast.figures[k++]!);
    const mist = (mission as unknown as { mist?: { thickness?: () => number } }).mist;
    if (mist && typeof mist.thickness === 'function') {
      this.mistOf = mist as { thickness(): number };
      this.mistLayer = new MistLayer();
      this.group.add(this.mistLayer.mesh);
    }
    // The people below decks are lit by S-197's lamps only while File 4 says so (m4props.ts sets it each frame).
    RIG_LAMP.colour.value.set(0, 0, 0);
    const w4 = (mission as unknown as { watch?: { chain?: Guard[]; borovsky?: Guard; crates?: number; hatchShut?: boolean; carried?: Prop } }).watch;
    if (w4 && Array.isArray(w4.chain) && w4.chain.length && typeof w4.crates === 'number') {
      const mesh = new THREE.InstancedMesh(m4CrateGeometry(), m4PropsMaterial(), w4.chain.length + 1);
      mesh.name = 'chain-crates';
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      const hold = new Map<Guard, THREE.Vector3>();
      for (const g of [...w4.chain, ...(w4.borovsky ? [w4.borovsky] : [])]) hold.set(g, new THREE.Vector3());
      this.stores = { chain: w4.chain, borovsky: w4.borovsky, watch: w4 as { crates: number; hatchShut: boolean }, carried: w4.carried, hold, mesh };
    }
    const sp = (mission as unknown as { spotter?: { sinceGlint: number } }).spotter;
    const spMan = (mission as unknown as { sorokin?: Guard }).sorokin;
    if (sp && spMan) {
      this.spotter = { guard: spMan, spotter: sp };
      this.glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.glint.renderOrder = 8;
      this.glint.visible = false;
      this.group.add(this.glint);
    }
    this.wornMesh = new THREE.InstancedMesh(SPLAT_GEO, MAT.poop, WORN_SPLATS * 3);
    this.wornMesh.count = 0;
    this.wornMesh.frustumCulled = false;
    this.wornMesh.name = 'worn-splats';
    this.group.add(this.wornMesh);
    const track = (mission as unknown as { watch?: { wake?: { pos?: V3; vel?: V3 } } }).watch?.wake;
    if (track?.pos) {
      const obj = buildArtProp({ ...WAKE_BOAT, pos: track.pos }, this.shop)!;
      this.group.add(obj);
      this.wakeBoat = { obj, track: track as { pos: V3; vel?: V3 }, yaw: 0 };
    }
    const wing = mission.allies.length;
    this.flock = new GullFlock(wing + AMBIENT_MAX);
    // File 9's wake, burst, paper and forty gulls (m9effects.ts).
    if (this.mission instanceof Mission9) {
      this.nine = new M9Effects(this.mission, (e, n, h, out) => this.toScene(e, n, h, out));
      this.group.add(this.nine.group);
    }
    this.group.add(this.flock.mesh);
    // (fauna) Everything else alive that the game has about (src/gull/game/wildlife.ts).
    this.fauna = new FaunaView(mission.wildlife, mission.world);
    this.group.add(this.fauna.mesh);
    if (!mission.ambient.length) this.freeGulls = mission.wildlife.wild.filter((c) => c.species in GULL_SIZE);
    // File 7's gull of the Baltic Fleet (Larus fuscus fuscus): the same bird with a back nearly black.
    const baltic = mission.allies.findIndex((a) => a.callsign === 'Baklanov');
    if (baltic >= 0) {
      const mantle = new THREE.Color(PAL.mantle);
      const dark = new THREE.Color(0x24272c);
      this.flock.tint(baltic, (c) => {
        const d = Math.hypot(c.r - mantle.r, c.g - mantle.g, c.b - mantle.b);
        if (d < 0.14) c.lerp(dark, 1 - d / 0.14);
      });
    }
    for (let i = AMBIENT_MAX - 1; i >= 0; i--) this.ambientFree.push(wing + i);
    this.walkPhase = new Float32Array(wing + AMBIENT_MAX);
    this.footing = new Float64Array((wing + AMBIENT_MAX) * 4).fill(NaN);
    this.afloat = new Uint8Array(wing + AMBIENT_MAX);
    this.splatMesh = new THREE.InstancedMesh(SPLAT_GEO, MAT.poop, SPLAT_BLOBS);
    this.splatMesh.count = 0;
    this.splatMesh.frustumCulled = false;
    this.splatMesh.name = 'splats';
    this.splatHolder.add(this.splatMesh);
    this.group.add(this.splatHolder);
    const cap = new THREE.Group();
    add(cap, new THREE.CylinderGeometry(0.17, 0.13, 0.07, 12), M(0x6f6b45));
    add(cap, new THREE.CylinderGeometry(0.135, 0.135, 0.04, 12), MAT.red, 0, -0.045);
    this.capGeo = cap;
    // (The objective's marker is the HUD's now: a pin with its distance, on screen or at the edge. Hud.tsx, game.ts.)
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 24), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
      r.rotation.x = -Math.PI / 2;
      r.visible = false;
      this.perchRings.push(r);
      this.group.add(r);
    }
    // File 2: the stretch of road in front of the stand where a strike counts, and the Wing's box.
    if (mission.id === 'm2') {
      const lines = new Mesher();
      buildParadeLines(lines, (e, n) => mission.world.groundAt(e, n));
      this.paradeLines = add(this.group, lines.build(), this.shop.material, 0, 0, 0, false);
      this.paradeLines.name = 'parade-lines';
      this.paradeDressing = new ParadeDressing((e, n) => mission.world.groundAt(e, n), this.shop.material);
      this.group.add(this.paradeDressing.group);
      // (sitting2) The second sitting: the section has umbrellas.
      this.plan2 = (mission as unknown as { again?: UmbrellaPlan }).again;
      if (this.plan2) {
        this.brollies = new Umbrellas(mission.marchers, this.shop, MAT.poop);
        this.group.add(this.brollies.group);
      }
    }
    if (typeof (mission as unknown as Partial<WingPredictor>).wingPrediction === 'function') {
      this.wingBox = new WingBoxView(mission as unknown as WingPredictor);
      this.group.add(this.wingBox.group);
    }
    if (typeof (mission as unknown as Partial<TinOpener>).tinOpen === 'function') {
      this.openTin = buildOpenTin(this.shop);
      this.group.add(this.openTin);
    }
  }

  /** Splats arrive as mission events. */
  onEvent(e: MissionEvent): void {
    if (e.type !== 'splat') return;
    const r0 = e.size;
    if (this.brollies && !e.guard && this.brollies.catches(e.at.e, e.at.n, r0)) return;
    const guard = e.guard ? this.mission.guards.find((g) => g.id === e.guard) : undefined;
    const fig = (guard ? this.figures.get(guard) : undefined) ?? this.hitFigure(e.at);
    if (fig) {
      // On his cap, and it stays there: three blobs that go where he goes.
      const blobs: number[] = [(Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06, r0 * 0.35];
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = r0 * (0.3 + Math.random() * 0.25);
        blobs.push(blobs[0]! + Math.cos(a) * d, blobs[1]! + Math.sin(a) * d, r0 * (0.12 + Math.random() * 0.1));
      }
      this.worn.push({ fig, blobs });
      if (this.worn.length > WORN_SPLATS) this.worn.shift();
      return;
    }
    // On the surface hit: a white burst, then six flattened blobs that spread for a moment and, on a wall or a slope,
    // run a little downhill. Written into the instanced mesh (the oldest are overwritten).
    const f = this.fresh[this.freshNext % this.fresh.length]!;
    this.freshNext++;
    f.n.set(e.normal.e, e.normal.h, -e.normal.n).normalize();
    f.q.setFromUnitVectors(UP, f.n);
    f.centre.set(e.at.e + e.normal.e * 0.03, e.at.h + e.normal.h * 0.03, -(e.at.n + e.normal.n * 0.03));
    // Downhill along the surface (none on the flat).
    f.run.set(0, -1, 0).addScaledVector(f.n, f.n.y);
    f.steep = f.run.length();
    if (f.steep > 1e-3) f.run.divideScalar(f.steep);
    f.r0 = r0;
    f.base = this.splatNext;
    f.t = 0;
    for (let i = 0; i < SPLAT_PARTS; i++) {
      f.r[i] = r0 * (i === 0 ? 0.35 : i < 4 ? 0.12 + Math.random() * 0.1 : 0.1);
      const a = Math.random() * Math.PI * 2;
      const d = i === 0 ? 0 : r0 * (0.3 + Math.random() * 0.25);
      f.off[i * 2] = Math.cos(a) * d;
      f.off[i * 2 + 1] = Math.sin(a) * d;
    }
    this.splatNext += SPLAT_PARTS;
    this.splatMesh.count = Math.min(this.splatNext, SPLAT_BLOBS);
    this.layFresh(f);
    this.fx.burst(this.toScene(e.at.e, e.at.n, e.at.h, this.fxv), f.n, r0);
  }

  /** Write a fresh splat's blobs for its age: spreading to full size in a fifth of a second, the runs creeping down. */
  private layFresh(f: FreshSplat): void {
    const grow = Math.min(1, f.t / 0.18);
    const g = 0.35 + 0.65 * (1 - (1 - grow) * (1 - grow));
    const run = Math.min(1, f.t / 1.3);
    const o = this.wv;
    for (let i = 0; i < SPLAT_PARTS; i++) {
      let r = f.r[i]! * g;
      o.set(f.off[i * 2]!, 0, f.off[i * 2 + 1]!).applyQuaternion(f.q);
      if (i >= 4) {
        // The runs: down a wall, or a short spread on the flat.
        const k = i === 4 ? 0.55 : 1;
        if (f.steep > 0.25) {
          o.set(0, 0, 0).addScaledVector(f.run, f.r0 * (0.25 + 0.75 * run * k) * Math.min(1, f.steep * 1.4));
          r = f.r[i]! * (i === 4 ? 1 : 0.8) * (0.5 + 0.5 * run);
        } else r *= 0.8;
      }
      o.add(f.centre);
      this.ws.set(r, r * 0.18, r);
      this.wm.compose(o, f.q, this.ws);
      this.splatMesh.setMatrixAt((f.base + i) % SPLAT_BLOBS, this.wm);
    }
    this.splatMesh.instanceMatrix.needsUpdate = true;
  }

  /** The marcher or bystander whose head a drop landed on, if it landed on one (guards are named by the event). */
  private hitFigure(at: V3): Figure | undefined {
    const m = this.mission;
    for (const mm of m.marchers) if (Math.hypot(mm.pos.e - at.e, mm.pos.n - at.n) < 0.75 && at.h > mm.pos.h + 0.9 && at.h < mm.pos.h + 2.2) return this.marchFigs.get(mm);
    for (const n of m.npcs) if (Math.hypot(n.pos.e - at.e, n.pos.n - at.n) < 0.6 && at.h > n.pos.h + 0.9 && at.h < n.pos.h + 2.2) return this.figures.get(n);
    return undefined;
  }

  /**
   * Show everything this view can ever draw (vision cones, markers, glints) so the renderer can compile their
   * shaders ahead of time; call the function it returns to put things back.
   */
  /**
   * handoff: (photographs) What a photograph leaves out: the marks drawn for the player (vision cones, the rings on
   * highlighted perches, the Wing's box), which are not in the town. gullScene.ts takePrint hides them for its frame.
   */
  printHidden(): THREE.Object3D[] {
    const out: THREE.Object3D[] = [...this.cones.values(), ...this.perchRings];
    if (this.wingBox) out.push(this.wingBox.group);
    return out;
  }

  /**
   * (farewell, W-4) Put people and props where a posed photograph wants them (photographs.ts `Staged`), for the one frame
   * it is taken in: drawing only, the mission is not told. Call the function it returns once the frame is drawn.
   */
  stage(list: readonly Staged[], eye?: { e: number; n: number; h: number }): () => void {
    const back: (() => void)[] = [this.cast.keep()];
    const at = new THREE.Vector3();
    for (const s of list) {
      const who = s.who;
      if ('prop' in who) {
        for (const [p, o] of this.props) {
          if (p.id !== who.prop) continue;
          const was = { pos: o.position.clone(), yaw: o.rotation.y, visible: o.visible };
          back.push(() => {
            o.position.copy(was.pos);
            o.rotation.y = was.yaw;
            o.visible = was.visible;
          });
          this.toScene(s.pos.e, s.pos.n, s.pos.h, o.position);
          o.rotation.y = -s.yaw;
          o.visible = true;
        }
        continue;
      }
      for (const [p, f] of this.figures) {
        if (p.id !== who.person) continue;
        this.toScene(s.pos.e, s.pos.n, s.pos.h, at);
        f.poseStill(at, s.yaw, { anim: s.anim ?? 'idle', phase: 0, moving: false, running: false, time: 0, headYaw: s.headYaw ?? 0, headPitch: 0, mug: s.mug ?? false, capOff: false });
      }
    }
    // (encore, F-14) A prop's own state for this frame (File 9's burst, a second old), and what is drawn from it. Drawn in
    // full under reduced motion too: a photograph does not move.
    if (this.nine && this.nineAir && list.some((x) => x.data)) {
      const [cam, still, air] = this.nineAir;
      const posed = [...this.props].filter(([p]) => list.some((x) => x.data && 'prop' in x.who && x.who.prop === p.id)).map(([p, o]) => ({ p, o, was: p.data }));
      for (const x of posed) x.p.data = { ...x.was, ...list.find((q) => 'prop' in q.who && q.who.prop === x.p.id)!.data };
      const age = Math.max(0, ...posed.map((x) => (x.p.kind === 'paper_burst' ? (x.p.data!['since'] as number) : 0)));
      const draw = (from: Pick<THREE.Camera, 'position'>, frozen: boolean, t: number) => {
        for (const x of posed) if (M9_PROPS.has(x.p.kind)) syncM9Prop(x.o, x.p, 0, frozen, cam, t);
        this.nine!.sync(0, from, frozen, air);
      };
      draw({ position: eye ? this.toScene(eye.e, eye.n, eye.h, new THREE.Vector3()) : cam.position }, false, age);
      back.push(() => {
        for (const x of posed) {
          x.p.data = x.was;
          if (x.p.kind === 'records_lighter') levelLighter(x.o);
        }
        const m = this.mission;
        draw(cam, still, m instanceof Mission9 && m.times.burst >= 0 ? m.elapsed - m.times.burst : 0);
      });
    }
    this.cast.commit();
    return () => {
      for (const f of back) f();
    };
  }

  revealForWarmUp(): () => void {
    const hidden: THREE.Object3D[] = [];
    this.group.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
    });
    const count = this.splatMesh.count;
    const worn = this.wornMesh.count;
    this.splatMesh.count = Math.max(1, count);
    this.wornMesh.count = Math.max(1, worn);
    return () => {
      for (const o of hidden) o.visible = false;
      this.splatMesh.count = count;
      this.wornMesh.count = worn;
    };
  }

  /** Remember where everything is, just before a game step (the controller calls this). */
  snapshot(): void {
    const m = this.mission;
    const keep = (o: { pos: V3 }, yaw = 0) => {
      const p = this.prev.get(o);
      if (p) {
        p.e = o.pos.e;
        p.n = o.pos.n;
        p.h = o.pos.h;
        p.yaw = yaw;
      } else this.prev.set(o, { e: o.pos.e, n: o.pos.n, h: o.pos.h, yaw });
    };
    for (const g of m.guards) keep(g, g.bodyYaw);
    for (const n of m.npcs) keep(n, n.yaw);
    for (const mm of m.marchers) keep(mm, mm.yaw);
    for (const a of m.allies) keep(a, a.yaw);
    for (const a of m.ambient) keep(a, a.yaw);
    for (const x of this.fauna.drawn) keep(x.c, x.c.yaw);
    for (const x of this.freeGulls) keep(x, x.yaw);
    if (this.wakeBoat) keep(this.wakeBoat.track);
    for (const p of m.poops) keep(p);
    for (const t of m.thrown) keep(t);
    for (const it of m.items) if (it.state === ItemState.Loose) keep(it, it.yaw);
    for (const p of m.props) if (p.data?.['moving']) keep(p, p.yaw);
    this.wingBox?.snapshot();
  }

  /** Draw an item of the mission's. */
  private addItem(it: Item): void {
    const obj = buildItem(it.kind, this.shop, it.tossed);
    let glint: THREE.Mesh | undefined;
    // The operation's own things glint; so does the friend's mackerel, which an order points at (m1.ts).
    // (O-105) And food a townsperson tossed, smaller and white: it is for the gull, and was not seen.
    if (it.isMission || it.kind === 'mackerel' || it.tossed) {
      glint = new THREE.Mesh(new THREE.OctahedronGeometry(it.tossed ? 0.042 : 0.07), new THREE.MeshBasicMaterial({ color: it.tossed ? 0xffffff : 0xfff0a0, transparent: true, opacity: it.tossed ? 0.92 : 0.85 }));
      this.group.add(glint);
    }
    let shade: THREE.Mesh | undefined;
    if (it.tossed) {
      shade = new THREE.Mesh(
        shadeRound(),
        new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: TOSSED_SHADE.opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      );
      shade.name = 'shade:' + it.kind;
      this.group.add(shade);
    }
    this.items.set(it, { obj, glint, shade });
    this.group.add(obj);
  }

  /** A thing's position `alpha` of the way from before the last step to now (scene coordinates). */
  private at(o: { pos: V3 }, alpha: number, out = new THREE.Vector3(), lift = 0): THREE.Vector3 {
    const p = this.prev.get(o);
    if (!p || alpha >= 1) return this.toScene(o.pos.e, o.pos.n, o.pos.h + lift, out);
    return this.toScene(p.e + (o.pos.e - p.e) * alpha, p.n + (o.pos.n - p.n) * alpha, p.h + (o.pos.h - p.h) * alpha + lift, out);
  }

  private yawAt(o: object, yaw: number, alpha: number): number {
    const p = this.prev.get(o);
    if (!p || alpha >= 1) return yaw;
    return p.yaw + Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) * alpha;
  }

  /** File 4: whether a man of the stores chain (or Borovsky) has a crate in his hands now. */
  private holdsCrate(g: Guard): boolean {
    const s = this.stores!;
    if (g === s.borovsky) return s.carried?.visible === true;
    return s.watch.crates > 0 && !s.watch.hatchShut && g.state === GuardState.Routine && g.routineStep === 1;
  }

  /**
   * File 4's stores go down the chain: each man facing the boat holds a crate, and in the last second of his turn it
   * passes into the hands of the next (who is facing him), and from the last man to Borovsky. Drawn from the guards'
   * routines alone; Borovsky's crate (the game's prop) is put in his two hands.
   */
  private passCrates(): void {
    const s = this.stores!;
    let k = 0;
    const m4 = this.wm2;
    s.chain.forEach((g, i) => {
      if (!this.holdsCrate(g) || !this.figures.get(g)) return;
      const from = s.hold.get(g)!;
      const next = s.chain[i + 1] ?? s.borovsky;
      const to = next ? s.hold.get(next) : undefined;
      const left = g.stepTimeLeft;
      const t = to && left < 0.9 ? 1 - left / 0.9 : 0;
      const tt = t * t * (3 - 2 * t);
      this.sv2.copy(from);
      if (to && tt > 0) this.sv2.lerp(to, tt).y += Math.sin(tt * Math.PI) * 0.12;
      m4.makeRotationY(-g.bodyYaw).setPosition(this.sv2);
      s.mesh.setMatrixAt(k++, m4);
    });
    s.mesh.count = k;
    if (k) s.mesh.instanceMatrix.needsUpdate = true;
    if (s.carried && s.borovsky) {
      const o = this.props.get(s.carried);
      if (o && s.carried.visible) o.position.copy(s.hold.get(s.borovsky)!);
    }
  }

  /** Where a guard's or a person's head is drawn now, in game coordinates (for the HUD's labels). */
  headOf(o: { pos: V3 }, alpha: number, lift: number): V3 {
    const p = this.prev.get(o);
    const a = !p || alpha >= 1 ? 1 : alpha;
    const q = p ?? { e: o.pos.e, n: o.pos.n, h: o.pos.h };
    return { e: q.e + (o.pos.e - q.e) * a, n: q.n + (o.pos.n - q.n) * a, h: q.h + (o.pos.h - q.h) * a + lift };
  }

  /**
   * Bring the scene up to date with the mission, `alpha` of the way from the previous game step to the latest one.
   * `bill` is where the gull's bill is drawn (what it carries hangs there); `camera` is for the glints' fade.
   */
  sync(dt: number, camera: THREE.Camera, alpha = 1, bill?: { pos: THREE.Vector3; yaw: number }): void {
    this.t += dt;
    const m = this.mission;
    const v = new THREE.Vector3();
    PLAYER_BILL.holding = !!m.beak;
    for (const s of this.seats) this.toScene(s.e, s.n, s.h, s.crate.position);
    for (const [p, o] of this.props) {
      // handoff: m5. A prop that moves (File 5's ferry, dog and train) is drawn between steps, as people are.
      if (p.data?.['moving']) {
        this.at(p, alpha, o.position);
        o.rotation.y = -this.yawAt(p, p.yaw, alpha);
      } else this.toScene(p.pos.e, p.pos.n, p.pos.h, o.position);
      if (!p.data?.['moving']) o.rotation.y = -p.yaw;
      o.visible = p.visible !== false;
      if (p.kind === 'mug') {
        const mug = o.getObjectByName('mug');
        if (mug) mug.rotation.z = p.data?.spilled ? Math.PI / 2 : 0;
      } else if (p.kind === 'lobster_pot') {
        const lid = o.getObjectByName('lid');
        if (lid) lid.rotation.x += ((p.data?.open ? -1.9 : 0) - lid.rotation.x) * Math.min(1, dt * 6);
      } else if (COVE_PROPS.has(p.kind)) syncCoveProp(o, p, this.t, m.world.windSpec?.speed ?? 0, this.still, camera.position.distanceTo(o.position)); // handoff: (cove)
      else if (syncPayoffProp(o, p, dt, this.still)) {
        // (payoffProps.ts)
      } else if (syncM2Prop(o, p)) {
        // (m2props.ts)
      } else if (M4_PROPS.has(p.kind)) syncM4Prop(o, p, dt);
      else if (M5_PROPS.has(p.kind)) syncM5Prop(o, p, dt, p.kind === 'floating_bridge' ? m.world.wind(p.pos.e, p.pos.n, p.pos.h + 8) : undefined);
      else if (M6_PROPS.has(p.kind)) syncM6Prop(o, p, dt, Math.max(0, Math.min(1, this.lampLight)), camera);
      else if (M7_PROPS.has(p.kind)) syncM7Prop(o, p, dt);
      else if (M9_PROPS.has(p.kind)) syncM9Prop(o, p, dt, this.still, camera, m instanceof Mission9 && m.times.burst >= 0 ? m.elapsed - m.times.burst : 0);
      else if (TROUBLE_PROPS.has(p.kind)) syncTroubleProp(o, p);
      else if (p.kind === 'peg') {
        const peg = o.getObjectByName('peg');
        const pulls = (p.data?.pulls as number) ?? 0;
        if (peg) peg.rotation.z = pulls >= 2 ? 1.4 : pulls === 1 ? 0.35 : 0;
      }
    }
    if (this.nine) {
      this.nineAir = [camera, this.still, { speed: M9_CONDITIONS.windKn * 0.514, fromDeg: M9_CONDITIONS.windFromDeg }];
      this.nine.sync(dt, ...this.nineAir);
    }
    // (O-100) File 3's tin, open on the ledge: it and what has come out of it lie there, and the bill is empty the while.
    const open = this.openTin ? (m as unknown as TinOpener).tinOpen() : undefined;
    if (this.openTin) {
      showOpenTin(this.openTin, open?.layers ?? 0);
      if (open) {
        this.toScene(open.pos.e, open.pos.n, open.pos.h, this.openTin.position);
        this.openTin.rotation.set(0, -open.yaw, 0);
      }
    }
    // (enrich3) What came into the world since: a crust the town threw, a thing of the additions'.
    if (m.items.length !== this.items.size) {
      for (const it of m.items) {
        if (this.items.has(it)) continue;
        this.addItem(it);
        // (O-105) Tossed food lands with a puff of the street's dust: the eye is drawn to where it fell.
        if (it.tossed) this.fx.dust(this.toScene(it.pos.e, it.pos.n, it.pos.h, v), 0.3);
      }
    }
    for (const [it, { obj, glint, shade }] of this.items) {
      // Eaten, or gone into the courier's satchel; or open on the ledge.
      // (enrich3) One in the scenery's own keeping is drawn there until it is taken (src/render/additions67/alive.ts).
      const shown = !(it.inScenery && it.state === ItemState.Placed) && it.state !== ItemState.Consumed && it.state !== ItemState.Taken && !(open && it.kind === 'tin' && it.state === ItemState.Held);
      obj.visible = shown;
      if (!shown) {
        if (glint) glint.visible = false;
        if (shade) shade.visible = false;
        continue;
      }
      if (it.state === ItemState.Held && bill) {
        // In the bill, exactly where the gull's bill is drawn this frame: gripped by its near edge, so its middle is a
        // little ahead along the bill.
        // The bill points where the head does, which leads the view's heading in a turn.
        const ahead = (GRIP_AHEAD[it.kind] ?? 0) * it.heldScale;
        const by = PLAYER_BILL.yaw;
        const bp = PLAYER_BILL.pitch;
        const flat = Math.cos(bp) * ahead;
        obj.position.set(bill.pos.x + Math.sin(by) * flat, bill.pos.y + Math.sin(bp) * ahead, bill.pos.z - Math.cos(by) * flat);
        obj.rotation.set(0, -by + Math.PI / 2, bp, 'YZX');
      } else if (it.state === ItemState.CarriedByGuard) {
        const g = m.guards.find((x) => x.carrying === it);
        const f = g && this.figures.get(g);
        if (f) obj.position.copy(f.hand);
        // (sitting2) Field glasses to his eyes are in both hands; otherwise they hang from the right.
        if (f && it.kind === 'binoculars' && g?.anim === 'glass') {
          obj.position.lerp(f.handL, 0.5);
          obj.rotation.set(0, Math.PI / 2 - this.yawAt(g, g.bodyYaw, alpha), 0.04, 'YZX');
          obj.scale.setScalar(1);
          continue;
        }
        else this.toScene(it.pos.e, it.pos.n, it.pos.h, obj.position);
        obj.rotation.set(0, -it.yaw, 0);
      } else {
        this.at(it, it.state === ItemState.Loose ? alpha : 1, obj.position);
        // The game leaves a thing that has fallen 2 cm over what it fell on (items.ts `step`): drawn, it lies on it.
        if (it.state === ItemState.Loose && !it.onWater && it.kind !== 'film' && it.vel.e === 0 && it.vel.n === 0 && it.vel.h === 0) obj.position.y -= 0.016;
        obj.rotation.set(0, -it.yaw, 0);
      }
      const lying = it.state === ItemState.Placed || it.state === ItemState.Loose;
      const far = camera.position.distanceTo(obj.position);
      // (O-105) Tossed food is no smaller to the eye for being further off (items.ts `seenScale`).
      const seen = (it.tossed || it.kind === 'draughtsman' || it.kind === 'ticket') && lying ? seenScale(far) : 1; // handoff: (cove) the last two
      obj.scale.setScalar(it.state === ItemState.Held ? it.heldScale : seen);
      holdItem(obj, it.state === ItemState.Held);
      if (shade) {
        shade.visible = lying && far < 60;
        shade.position.copy(obj.position).add(v.set(0, TOSSED_SHADE.lift, 0));
        shade.scale.setScalar(seen);
      }
      if (glint) {
        // (O-105) Food's glint is put out when the gull stands over it: it has been found.
        const found = it.tossed && Math.hypot(m.gull.pos.e - it.pos.e, m.gull.pos.n - it.pos.n) < TOSSED_FOUND_M;
        glint.visible = far < 60 && lying && !found;
        // Under reduced motion a glint neither bobs nor turns.
        // (O-105) Food's glint keeps its place over the food as the food grows, and its own size to the eye for longer.
        const big = it.tossed ? seenScale(far, SEEN.glint) : 1;
        glint.scale.setScalar(big);
        glint.position.copy(obj.position).add(v.set(0, (it.tossed ? 0.24 * seen : 0.3) + (this.still ? 0 : Math.sin(this.t * 3) * 0.05 * big), 0));
        glint.rotation.y = this.still ? 0.6 : this.t * 2;
      }
    }
    const P = POSE;
    const pos = this.sv;
    const far2 = PEOPLE_RANGE * PEOPLE_RANGE;
    let anyNear = false;
    for (const [who, f] of this.figures) {
      const isGuard = 'routine' in who;
      this.at(who, alpha, pos);
      const near = camera.position.distanceToSquared(pos) < far2;
      if (near) anyNear = true;
      if (!near) f.hide();
      if (isGuard) {
        const g = who as Guard;
        const yaw = this.yawAt(g, g.bodyYaw, alpha);
        if (near) {
          P.anim = drawnAnim(m.id, g);
          P.task = taskOf(m.id, g);
          P.phase = g.phase;
          P.moving = g.moving;
          P.running = g.runningNow;
          P.time = g.time;
          P.headYaw = g.headYaw;
          P.headPitch = g.headPitch;
          P.mug = g.mugInHand;
          P.held = false;
          P.capOff = false;
          // File 4's stores chain: a man with a crate holds it in both hands (the game has him point it on).
          const hold = this.stores?.hold.get(g);
          if (hold && this.holdsCrate(g)) {
            P.anim = 'carry';
            P.mug = false;
          }
          f.pose(pos, yaw, P, dt);
          if (hold) hold.set(pos.x + Math.sin(yaw) * 0.4, pos.y + 0.8, pos.z - Math.cos(yaw) * 0.4);
        }
        const cone = this.cones.get(g)!;
        const glass = this.spotter?.guard === g;
        cone.visible = g.tagged && (glass || camera.position.distanceToSquared(pos) < 140 * 140);
        if (glass && this.glint) {
          // His tell: the glass catches the sun every couple of seconds. Big enough to see from the Boat Float.
          const since = this.spotter!.spotter.sinceGlint;
          this.glint.visible = since < 0.22;
          if (this.glint.visible) {
            this.glint.position.copy(pos).add(v.set(Math.sin(yaw) * 0.35, 1.68, -Math.cos(yaw) * 0.35));
            const k = Math.max(0.3, camera.position.distanceTo(this.glint.position) / 45) * (1 - since / 0.3);
            this.glint.scale.setScalar(k);
          }
        }
        if (cone.visible) {
          cone.position.copy(pos).add(v.set(0, glass ? 1.7 : 0.08, 0));
          cone.rotation.order = 'YXZ';
          cone.rotation.y = -(yaw + g.headYaw);
          // The glass looks down from its tower: its cone tilts with it.
          cone.rotation.x = glass ? g.headPitch : 0;
          (cone.material as THREE.MeshBasicMaterial).color.set(CONE_COLOURS[g.state] ?? 0xffffff);
          // handoff: m5. The cone is as long as he sees now (mist shortens it).
          const r = g.viewRangeNow;
          cone.scale.setScalar(r / g.viewRange);
        }
      } else if (near) {
        const n = who as Npc;
        P.task = undefined;
        P.anim = n.anim;
        P.phase = n.phase;
        P.moving = n.moving;
        // Sent for in a hurry, he runs.
        P.running = n.moving && this.motion(n, n.yaw).flat > 2.6;
        P.time = n.phase;
        P.headYaw = n.headYaw;
        P.headPitch = n.headPitch;
        P.mug = n.mug ?? false;
        P.held = n.held ?? false;
        P.capOff = n.capOff ?? false; // handoff: (cove)
        f.pose(pos, this.yawAt(n, n.yaw, alpha), P, dt);
      }
    }
    let nth = -1;
    for (const [mm, f] of this.marchFigs) {
      nth++;
      this.at(mm, alpha, pos);
      if (camera.position.distanceToSquared(pos) > far2) {
        f.hide();
        this.brollies?.hide(nth);
        continue;
      }
      anyNear = true;
      P.task = undefined;
      P.anim = mm.anim;
      P.phase = mm.phase;
      P.moving = mm.moving;
      P.running = mm.running;
      P.time = this.t + mm.slot.x;
      P.headYaw = 0;
      P.headPitch = 0;
      P.mug = false;
      P.capOff = mm.capOff;
      const up = this.brollies && this.plan2 ? this.brollies.openOf(nth, this.plan2.open) : undefined;
      P.brolly = up;
      f.pose(pos, this.yawAt(mm, mm.yaw, alpha), P, dt);
      if (up !== undefined) this.brollies!.place(nth, f, pos, this.yawAt(mm, mm.yaw, alpha), up, dt);
    }
    P.brolly = undefined;
    this.brollies?.commit();
    // (castlefolk) Nobody of the cast in range: the mesh, which no frustum culls, is not sent at all.
    this.cast.mesh.visible = anyNear;
    this.cast.commit();
    if (this.stores) this.passCrates();
    if (this.mud) this.tread();
    // What they are wearing of ours: on each cap, wherever it now is.
    let w = 0;
    for (const splat of this.worn) {
      const top = capTop(splat.fig.look);
      for (let i = 0; i < 9; i += 3) {
        const r = splat.blobs[i + 2]! * 0.5;
        this.wm2.makeScale(r, r * 0.2, r).setPosition(splat.blobs[i]!, top, splat.blobs[i + 1]!);
        this.wornMesh.setMatrixAt(w++, this.wm.multiplyMatrices(splat.fig.hatMatrix, this.wm2));
      }
    }
    if (w || this.wornMesh.count) {
      this.wornMesh.count = w;
      this.wornMesh.instanceMatrix.needsUpdate = true;
    }
    if (this.wakeBoat) {
      const b = this.wakeBoat;
      const tv = b.track.vel;
      if (tv && Math.hypot(tv.e, tv.n) > 0.2) b.yaw = Math.atan2(tv.e, tv.n);
      this.at(b.track, alpha, b.obj.position);
      b.obj.rotation.y = -b.yaw;
    }
    this.syncFlock(dt, camera, alpha);
    this.fauna.sync(dt, this.t, this.still, camera, this.faunaAt(alpha), (c) => this.yawAt(c, c.yaw, alpha));
    // Falling poop.
    while (this.poops.length < m.poops.length) {
      const p = new THREE.Mesh(this.poopGeo, MAT.poop);
      this.poops.push(p);
      this.group.add(p);
    }
    this.poops.forEach((mesh, i) => {
      const p = m.poops[i];
      mesh.visible = !!p;
      if (p) {
        this.at(p, alpha, mesh.position);
        mesh.scale.set(1, 1 + Math.min(Math.hypot(p.vel.e, p.vel.n, p.vel.h) * 0.05, 0.8), 1);
        this.fx.trail(mesh.position);
      }
    });
    // Thrown caps, and what the town's people throw (round "people": a rolled newspaper, a sandal, a crust...).
    for (let i = 0; i < m.thrown.length; i++) {
      const what = m.thrown[i]!.what ?? 'cap';
      const had = this.caps[i];
      if (had && had.userData.what === what) continue;
      const c = this.thrownModel(what);
      c.userData.what = what;
      if (had) this.group.remove(had);
      this.caps[i] = c;
      this.group.add(c);
    }
    this.caps.forEach((c, i) => {
      const t = m.thrown[i];
      c.visible = !!t;
      if (t) {
        this.at(t, t.landed ? 1 : alpha, c.position);
        c.rotation.set(t.landed ? 0 : Math.sin(t.life * 9) * 0.4, t.spin, 0);
        // (O-105) What the town throws is seen on its way: no smaller to the eye for being further off.
        c.scale.setScalar(t.what ? seenScale(camera.position.distanceTo(c.position)) : 1);
      }
    });
    this.syncEffects(dt, camera);
    // The splat mesh is in metres above datum; the scene's zero is the water.
    this.splatHolder.position.y = this.toScene(0, 0, 0, v).y;
    this.mudHolder.position.y = this.splatHolder.position.y;
    // Highlighted perches. (The objective's marker is drawn by the HUD.)
    if (this.paradeLines) this.paradeLines.position.y = this.splatHolder.position.y;
    if (this.paradeDressing) {
      this.paradeDressing.group.position.y = this.splatHolder.position.y;
      if (this.plan2) this.paradeDressing.lower(this.plan2.flag, this.plan2.flagOver);
      this.paradeDressing.sync(dt, (e, n, h) => m.world.wind(e, n, h));
    }
    this.wingBox?.sync(alpha, this.showWingBox && m.running, this.toScene);
    const hl = m.perches.filter((p) => p.highlight);
    this.perchRings.forEach((r, i) => {
      const p = hl[i];
      r.visible = !!p;
      if (p) {
        this.toScene(p.pos.e, p.pos.n, p.pos.h + 0.05, r.position);
        const s = 1 + 0.15 * Math.sin(this.t * 4);
        r.scale.setScalar(s);
      }
    });
  }

  /**
   * What the player's gull did this step, for the pictures (the controller hands these over before it clears them):
   * dust and a few feathers on a hard landing or a hop, feathers on a bump, spray and rings on the water.
   */
  gullEvents(ev: GullEvents, g: Gull): void {
    const at = this.toScene(g.pos.e, g.pos.n, g.pos.h - 0.17, this.fxv);
    const water = this.toScene(0, 0, this.mission.world.waterLevel, this.fxw).y;
    const hard = Math.min(1.5, Math.max(0, (g.lastImpact - 2) / 4));
    if (ev.splash) this.fx.splash(at, water, 0.6 + hard * 0.4);
    else if (ev.land && g.mode === Mode.Water) this.fx.ring(at, water, 0.3, 3);
    else if (ev.land && hard > 0.15) this.fx.dust(at, hard, this.onMud(g.pos.e, g.pos.n, g.pos.h) ? 0x6b5d49 : undefined);
    if (ev.hop) {
      this.fx.dust(at, 0.6);
      this.fx.feathers(at, 0.4, true);
    }
    if (ev.bonk) this.fx.feathers(this.toScene(g.pos.e, g.pos.n, g.pos.h, this.fxv), 1, true);
    if (ev.flap && g.mode === Mode.Water) this.fx.ring(at, water, 0.25, 2.2, 0.9, 0.4);
  }

  /** Is (e, n, h) on the Boat Float's mud? */
  private onMud(e: number, n: number, h: number): boolean {
    const mh = this.mud?.heightAt(e, n);
    return mh !== undefined && Math.abs(h - 0.17 - mh) < 0.3;
  }

  /** The steady effects: fresh splats spreading, steam and smoke, the gull's wake and prints, wind streaks. */
  private syncEffects(dt: number, camera: THREE.Camera): void {
    const m = this.mission;
    const fx = this.fx;
    for (const f of this.fresh) {
      if (f.t > 1.4) continue;
      f.t += dt;
      this.layFresh(f);
    }
    // Steam off the tea and the samovar, smoke from the field kitchen: a puff every quarter second, near enough to see.
    this.steamT += dt;
    if (this.steamT > 0.25) {
      this.steamT = Math.min(this.steamT - 0.25, 0.25);
      for (const [p, o] of this.props) {
        if (!o.visible) continue;
        const src = STEAM[p.kind];
        if (!src || (p.kind === 'mug' && p.data?.spilled)) continue;
        const [x, y, z, size, smoke] = src;
        this.fxv.set(x, y, z).applyEuler(o.rotation).add(o.position);
        if (camera.position.distanceToSquared(this.fxv) > 70 * 70) continue;
        const w = m.world.wind(p.pos.e, p.pos.n, p.pos.h + y);
        fx.steam(this.fxv, size, smoke, { x: w.e, z: -w.n });
      }
    }
    // The gull: a wake and rings afloat, prints on the mud, streaks in a dive or a gale.
    const g = m.gull;
    if (g) {
      const flat = Math.hypot(g.vel.e, g.vel.n);
      const water = this.toScene(0, 0, m.world.waterLevel, this.fxw).y;
      this.wakeT += dt;
      if (g.mode === Mode.Water) {
        const every = flat > 0.3 ? 0.22 : 2.4;
        if (this.wakeT > every) {
          this.wakeT = 0;
          const at = this.toScene(g.pos.e - (g.vel.e / Math.max(flat, 0.01)) * 0.25 * Math.min(1, flat), g.pos.n - (g.vel.n / Math.max(flat, 0.01)) * 0.25 * Math.min(1, flat), g.pos.h, this.fxv);
          fx.ring(at, water, flat > 0.3 ? 0.18 : 0.22, flat > 0.3 ? 2.2 : 2.8, flat > 0.3 ? 1.4 : 1.8, flat > 0.3 ? 0.4 : 0.3);
        }
      } else if (g.mode === Mode.Ground && this.mud && flat > 0.2) {
        const st = this.gullStride;
        if (!(Math.hypot(g.pos.e - st.e, g.pos.n - st.n) < 0.11)) {
          st.e = g.pos.e;
          st.n = g.pos.n;
          st.side = -st.side;
          const mh = this.mud.heightAt(g.pos.e, g.pos.n);
          if (mh !== undefined && Math.abs(g.pos.h - 0.17 - mh) < 0.3) this.mud.print(g.pos.e, g.pos.n, mh, g.yaw, st.side * 0.35, 0.42);
        }
      }
      if (g.mode === Mode.Air) {
        const speed = Math.hypot(g.vel.e, g.vel.n, g.vel.h);
        const dive = g.airState === 'dive' ? Math.max(0, Math.min(1, (speed - 11) / 12)) : 0;
        const ws = m.world.windSpec?.speed ?? 0;
        const gale = Math.max(0, Math.min(1, (ws - 9) / 8)) * 0.7;
        const amount = Math.max(dive, gale);
        if (amount > 0.02) {
          // The air past the gull: the wind less its own motion (scene axes).
          const w = g.wind;
          this.fxw.set(w.e - g.vel.e, w.h - g.vel.h, -(w.n - g.vel.n));
          fx.wind(camera, amount, this.fxw, dt);
        }
      }
    }
    this.washAndDrips(dt);
    fx.update(dt, camera);
    this.mistLayer?.update(camera, this.mistOf?.thickness() ?? 0, dt, fx.quiet);
    // Lamplight: each lamp prop's lantern (4.0 m up its post), the ground under it.
    const lit = Math.max(0, Math.min(1, this.lampLight));
    this.lamps.level = lit;
    lampGlassMaterial().emissiveIntensity = 0.15 + 2.6 * lit;
    if (lit > 0.02) {
      let k = 0;
      const own: Lamp[] = [];
      for (const [p, o] of this.props) {
        if (p.kind !== 'lamp' || !o.visible) continue;
        this.lamps.set(k++, o.position.x, o.position.y + 3.97, o.position.z, o.position.y, 4.5);
        own.push({ e: p.pos.e, n: p.pos.n, h: p.pos.h + 3.9, power: 26 });
      }
      placeLamps('file', own); // (cinema) and what they light: the walls, the men and the ground about them
    }
    this.lamps.update(camera);
  }

  /**
   * The ferries' paddle wash and wake (File 5's floating bridge, File 6's launch) while they move, and the water
   * running off File 6's boom as it comes up.
   */
  private washAndDrips(dt: number): void {
    this.washT += dt;
    if (this.washT < 0.15) return;
    const step = this.washT;
    this.washT = 0;
    const fx = this.fx;
    const water = this.toScene(0, 0, this.mission.world.waterLevel, this.fxw).y;
    for (const [p, o] of this.props) {
      if (!o.visible) continue;
      if (p.kind === 'floating_bridge' || p.kind === 'launch') {
        let last = this.lastAt.get(p);
        if (!last) this.lastAt.set(p, (last = o.position.clone()));
        const dx = o.position.x - last.x;
        const dz = o.position.z - last.z;
        last.copy(o.position);
        const speed = Math.hypot(dx, dz) / step;
        if (speed < 0.15 || speed > 30) continue;
        const ux = dx / (speed * step);
        const uz = dz / (speed * step);
        this.washN++;
        if (p.kind === 'floating_bridge') {
          // At each wheel the floats beat the water: white water spreading aft of the boxes.
          for (const side of [-1, 1]) {
            const cx = side * 6.1;
            const ax = Math.cos(o.rotation.y) * cx;
            const az = -Math.sin(o.rotation.y) * cx;
            this.fxv.set(o.position.x + ax - ux * 2.6, water, o.position.z + az - uz * 2.6);
            fx.dust(this.fxv, 0.55, PAL.foam);
            if (this.washN % 3 === 0) fx.ring(this.fxv, water, 0.8, 4.5, 2.6, 0.35);
          }
        }
        // A wake astern: rings spreading behind her as she goes.
        if (this.washN % (p.kind === 'launch' ? 2 : 3) === 0) {
          const back = p.kind === 'launch' ? 8.6 : 21.5;
          this.fxv.set(o.position.x - ux * back, water, o.position.z - uz * back);
          fx.ring(this.fxv, water, p.kind === 'launch' ? 0.9 : 1.6, p.kind === 'launch' ? 4 : 6, 3, 0.4);
        }
      } else if (p.kind === 'boom') {
        const up = (p.data?.['up'] as number) ?? 0;
        const was = this.boomUp;
        this.boomUp = up;
        if (up <= was + 1e-4 || up < 0.05 || up > 0.98) continue;
        // Water running off the chain and the floats as the boom comes up out of the river.
        const len = (p.data?.['len'] as number) ?? 200;
        for (let k = 0; k < 3; k++) {
          this.washN++;
          const z = ((((this.washN * 0.618034) % 1) + 1) % 1 - 0.5) * len;
          this.fxv.set(0, 0, z).applyEuler(o.rotation).add(o.position);
          this.fxv.y = water;
          fx.splash(this.fxv, water, 0.28);
        }
      }
    }
  }

  /** Footprints behind anyone walking on the mud: one each stride, left and right in turn. */
  private tread(): void {
    const mud = this.mud!;
    const walk = (o: { pos: V3 }, yaw: number) => {
      const h = mud.heightAt(o.pos.e, o.pos.n);
      // On the mud (not on a boat's deck, the steps or the pontoon).
      if (h === undefined || Math.abs(o.pos.h - h) > 0.35) return;
      const s = this.strides.get(o);
      if (!s) {
        this.strides.set(o, { e: o.pos.e, n: o.pos.n, side: 1 });
        return;
      }
      if (Math.hypot(o.pos.e - s.e, o.pos.n - s.n) < STRIDE) return;
      s.e = o.pos.e;
      s.n = o.pos.n;
      s.side = -s.side;
      mud.print(o.pos.e, o.pos.n, h, yaw, s.side);
    };
    for (const g of this.mission.guards) walk(g, g.bodyYaw);
    for (const n of this.mission.npcs) walk(n, n.yaw);
  }

  /** Turn rate (rad/s) and speed (m/s) of something from its last two steps; zero when it has no history. */
  private motion(o: { pos: V3 }, yaw: number): { yawRate: number; speed: number; flat: number; climb: number } {
    const p = this.prev.get(o);
    const out = this.motionOut;
    if (!p) {
      out.yawRate = out.speed = out.flat = out.climb = 0;
      return out;
    }
    out.yawRate = wrapAngle(yaw - p.yaw) * STEP_HZ;
    out.flat = Math.hypot(o.pos.e - p.e, o.pos.n - p.n) * STEP_HZ;
    out.climb = (o.pos.h - p.h) * STEP_HZ;
    out.speed = Math.hypot(out.flat, out.climb);
    return out;
  }

  /** (fauna) A creature's place in the scene, between steps. */
  private faunaAt(alpha: number): (o: { pos: V3 }, lift: number, out: THREE.Vector3) => void {
    return (o, lift, out) => void this.at(o, alpha, out, lift);
  }

  /**
   * (fauna) A file with no flock (free flight, File 8) has the wildlife's own gulls, drawn by the flock's slots: the
   * nearest of them, each keeping its slot while it is among them.
   */
  private syncFreeGulls(dt: number, camera: THREE.Camera, alpha: number): void {
    const { flock, ambientSlot: slots, ambientSeen: seen } = this;
    const a = FLOCK_ANIM;
    const pos = this.sv;
    // One behind the camera and no nearer than 30 m costs its triangles for nothing: it is not drawn.
    camera.updateMatrixWorld();
    this.freeView.setFromProjectionMatrix(this.freeM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const far = (g: Creature) => {
      const d = camera.position.distanceToSquared(this.toScene(g.pos.e, g.pos.n, g.pos.h, pos));
      return d > 900 && !this.freeView.intersectsSphere(this.freeBall.set(pos, 3)) ? Infinity : d;
    };
    const near = this.freeGulls.filter((g) => g.seen !== false).map((g) => ({ g, d: far(g) * (slots.has(g.id) ? 0.85 : 1) })).filter((x) => x.d < FLOCK_RANGE * FLOCK_RANGE).sort((x, y) => x.d - y.d);
    // (fauna2) And whatever gull the mission lists of its own beside them, first: the gunport's (gunportGull.ts) was not
    // drawn at all from the day the wildlife's gulls took these slots.
    const own = this.mission.ambient;
    near.length = Math.min(near.length, AMBIENT_MAX - own.length);
    seen.clear();
    for (const g of own) seen.add(g.id);
    for (const { g } of near) seen.add(g.id);
    for (const [id, slot] of slots) {
      if (seen.has(id)) continue;
      flock.hide(slot);
      this.ambientFree.push(slot);
      slots.delete(id);
    }
    for (const { g } of near) {
      let slot = slots.get(g.id);
      if (slot === undefined) {
        slot = this.ambientFree.pop()!;
        slots.set(g.id, slot);
        flock.reset(slot);
      }
      const size = GULL_SIZE[g.species]! * (0.96 + 0.08 * (g.look ?? 0));
      flock.wear(slot, { species: g.species, age: g.age ?? 'adult' });
      const air = g.state === 'flying' || g.state === 'hovering';
      a.time = this.still ? 0 : this.t;
      a.airborne = air;
      a.flapping = !this.still && (g.beat ?? 0) > 0.3;
      a.flapPhase = g.phase * Math.PI * 2;
      a.calling = !this.still && this.fauna.calling(g.id) > 0;
      a.floating = g.state === 'swimming';
      a.walk = g.state === 'walking' ? 1 : 0;
      a.walkPhase = g.phase % 1;
      a.roll = air ? g.bank : undefined;
      a.yawRate = 0;
      a.speed = air ? 11 : 0;
      this.at(g, alpha, pos, air ? 0 : (a.floating ? 0.06 : 0.17) * size);
      flock.place(slot, pos, this.yawAt(g, g.yaw, alpha), air ? (g.pitch ?? 0) * 0.6 : 0, a, dt, size);
    }
    for (const g of own) {
      let slot = slots.get(g.id);
      if (slot === undefined) {
        slot = this.ambientFree.pop()!;
        slots.set(g.id, slot);
        flock.reset(slot);
      }
      flock.wear(slot, { species: 'herring-gull', age: 'adult' });
      a.time = this.still ? 0 : this.t;
      a.airborne = g.airborne;
      a.flapping = !this.still && g.flapping;
      a.flapPhase = g.flapPhase * Math.PI * 2;
      a.calling = !this.still && g.calling;
      a.floating = false;
      a.walk = 0;
      a.roll = g.airborne ? (g.bank ?? 0) : undefined;
      a.yawRate = 0;
      a.speed = g.airborne ? 11 : 0;
      // Its place is its middle, 0.25 m over its feet (ambient.ts STAND); standing, the model's is 0.17.
      this.at(g, alpha, pos, g.airborne ? 0 : -0.08);
      flock.place(slot, pos, this.yawAt(g, g.yaw, alpha), g.airborne ? (g.pitch ?? 0) * 0.6 : 0, a, dt, 1);
    }
    flock.commit();
  }

  private readonly motionOut = { yawRate: 0, speed: 0, flat: 0, climb: 0 };

  /** The Bomber Wing and the town's other gulls: one mesh, posed here. */
  private syncFlock(dt: number, camera: THREE.Camera, alpha: number): void {
    const m = this.mission;
    const flock = this.flock;
    const a = FLOCK_ANIM;
    const pos = this.sv;
    a.braking = a.diving = a.tumbling = a.floating = false;
    a.calling = false;
    a.roll = undefined;
    a.walk = 0;
    a.walkPhase = 0;
    for (let i = 0; i < m.allies.length; i++) {
      const ally = m.allies[i]!;
      const airborne = ally.state !== AllyState.Roost;
      // Its place is the middle of the gull; on the roost that was set a little high for the old model.
      this.at(ally, alpha, pos, airborne ? 0 : -0.08);
      const mo = this.motion(ally, ally.yaw);
      a.time = this.t;
      a.airborne = airborne;
      a.flapPhase = ally.flapPhase;
      a.flapping = ally.flapping;
      a.yawRate = airborne ? mo.yawRate : 0;
      a.speed = Math.hypot(ally.vel.e, ally.vel.n, ally.vel.h);
      a.diving = airborne && ally.vel.h < -6;
      // (homeward) File 7's galley gulls, Kasha and Pelmen, are fat on its scraps: a size larger than the Wing.
      const size = ally.callsign === 'Kasha' || ally.callsign === 'Pelmen' ? 1.26 : 1.08;
      flock.place(i, pos, this.yawAt(ally, ally.yaw, alpha), Math.atan2(ally.vel.h, Math.max(1, Math.hypot(ally.vel.e, ally.vel.n))) * 0.6, a, dt, size);
    }
    a.diving = false;
    if (this.freeGulls.length) {
      this.syncFreeGulls(dt, camera, alpha);
      return;
    }
    // The town's gulls: whatever the mission lists, each kept in its own slot for as long as it is listed.
    const world = m.world;
    const seen = this.ambientSeen;
    seen.clear();
    const n = Math.min(m.ambient.length, AMBIENT_MAX);
    for (let k = 0; k < n; k++) {
      const g = m.ambient[k]!;
      seen.add(g.id);
      let slot = this.ambientSlot.get(g.id);
      if (slot === undefined) {
        slot = this.ambientFree.pop();
        if (slot === undefined) continue;
        this.ambientSlot.set(g.id, slot);
        flock.reset(slot);
        this.walkPhase[slot] = 0;
        this.footing[slot * 4] = NaN;
      }
      // (fauna) What it is by its own number: its size and its plumage. Where it is and what it does are the flock's.
      const kind = m.wildlife.gull(g.id);
      const size = kind ? GULL_SIZE[kind.species]! * (0.96 + 0.08 * (kind.look ?? 0)) : 1;
      if (kind) flock.wear(slot, { species: kind.species, age: kind.age ?? 'adult' });
      this.at(g, alpha, pos);
      if (camera.position.distanceToSquared(pos) > FLOCK_RANGE * FLOCK_RANGE) {
        flock.hide(slot);
        continue;
      }
      const mo = this.motion(g, g.yaw);
      a.time = this.t;
      a.airborne = g.airborne;
      a.flapping = g.flapping;
      a.flapPhase = g.flapPhase;
      a.calling = g.calling || (!this.still && this.fauna.calling(g.id) > 0);
      a.floating = false;
      a.walk = 0;
      let pitch = 0;
      a.roll = undefined;
      if (g.airborne) {
        a.yawRate = mo.yawRate;
        a.roll = g.bank;
        a.speed = mo.speed || 11;
        pitch = (g.pitch ?? Math.atan2(mo.climb, Math.max(1, mo.flat))) * 0.6;
      } else {
        // Standing or afloat.
        // (Worked out when it moves, not every frame.)
        const f = slot * 4;
        if (!(Math.abs(this.footing[f]! - g.pos.e) + Math.abs(this.footing[f + 1]! - g.pos.n) + Math.abs(this.footing[f + 2]! - g.pos.h) < 0.01)) {
          const under = world.supportUnder(g.pos, 0.3);
          this.footing[f] = g.pos.e;
          this.footing[f + 1] = g.pos.n;
          this.footing[f + 2] = g.pos.h;
          // Its place is its middle, STAND above its feet; within reach of something under it, the feet go on that.
          const feetAt = g.pos.h - STAND;
          this.footing[f + 3] = Math.abs(feetAt - under.h) < 0.3 ? under.h : feetAt;
          this.afloat[slot] = under.water && this.footing[f + 3]! < world.waterLevel + 0.2 ? 1 : 0;
        }
        const feet = this.footing[f + 3]!;
        a.floating = this.afloat[slot] === 1;
        this.at(g, alpha, pos, feet - g.pos.h + (a.floating ? 0.06 : 0.17) * size);
        a.yawRate = 0;
        a.speed = mo.flat;
        a.walk = a.floating ? 0 : g.walking === undefined ? Math.min(1, mo.flat / 1.2) : g.walking ? 1 : 0;
        this.walkPhase[slot] = g.walkPhase === undefined ? (this.walkPhase[slot]! + dt * mo.flat * 1.6) % 1 : g.walkPhase / (Math.PI * 2);
      }
      a.walkPhase = this.walkPhase[slot]!;
      flock.place(slot, pos, this.yawAt(g, g.yaw, alpha), pitch, a, dt, size);
    }
    if (this.ambientSlot.size > seen.size) {
      for (const [id, slot] of this.ambientSlot) {
        if (seen.has(id)) continue;
        flock.hide(slot);
        this.ambientFree.push(slot);
        this.ambientSlot.delete(id);
      }
    }
    flock.commit();
  }

  dispose(): void {
    RIG_LAMP.colour.value.set(0, 0, 0);
    this.mistLayer?.dispose();
    this.cast.dispose();
    this.flock.dispose();
    this.nine?.dispose();
    this.fauna.dispose();
    this.group.removeFromParent();
    // Geometries, this mission's own materials and its canvas textures (name plates, banners); shared ones stay.
    this.mud?.dispose();
    this.fx.dispose();
    this.lamps.dispose();
    disposeObject(this.group);
    this.poopGeo.dispose();
  }
}

// ------------------------------------------------------------------ File 2: the parade ground and the Wing's box

/**
 * The saluting base on the Embankment road (File 2): whitewashed kerb stones along both sides of the road between the
 * white lines (M2.zoneSouth to zoneNorth, where the middle of the column must be for a strike to count), a white line
 * across the road at each end, and a white post at each corner (its red pennant is cloth, flown in the wind by
 * paradeDressing.ts). In metres above datum (the caller lifts it to the scene's water level), one mesh, about 1,300
 * triangles.
 */
function buildParadeLines(m: Mesher, ground: (e: number, n: number) => number): void {
  const WHITE = 0xf2efe6;
  const RED = 0xb3261e;
  // The carriageway is 3 m each side of the column's line (the road's crown: paradeE), and bears with it.
  const half = 3.1;
  const at = (x: number, n: number) => [paradeE(n) + x, ground(paradeE(n) + x, n), -n] as const;
  // Kerb stones, a little apart, along each side.
  // handoff: (streets) at a kerb's true size (0.3 m wide, 0.12 m up, 1 m stones with a joint; docs/1967/fabric.md) and
  // whitewashed every other stone, the garrison's way, the rest granite: as 0.9 m white blocks 0.35 m apart they read
  // as oversized white bricks at the gull's eye (third review, T-3, t27).
  const GRANITE = 0x8e8b84;
  for (const side of [-1, 1]) {
    let k = 0;
    for (let n = M2.zoneSouth + 0.5; n < M2.zoneNorth; n += 1.03, k++) {
      const [x, y, z] = at(side * half, n);
      m.box(k % 2 ? GRANITE : WHITE, 0.3, 0.12, 1.0, x, y + 0.06, z);
    }
  }
  // The lines across the road (raised a touch so that they do not flicker on it), and at each a pair of tall posts
  // with a string of red and white pennants between them over the road: from flying height the kerb stones are lost
  // among the road's own white paint, and the two strings read as the gates of the stretch (lead, 4 Dec 2026).
  const POST_M = BASE_POSTS.height;
  const PENNANTS = 13;
  for (const n of [M2.zoneSouth, M2.zoneNorth]) {
    for (let k = -3; k <= 3; k++) {
      const [x, y, z] = at(k * 0.87, n);
      m.box(WHITE, 0.87, 0.04, 0.6, x, y + 0.02, z);
    }
    const tops: [number, number][] = [];
    for (const side of [-1, 1]) {
      const [x, y, z] = at(side * BASE_POSTS.out, n);
      m.post(WHITE, 0.07, 0.07, y, y + POST_M, x, z);
      tops.push([x, y + POST_M - 0.7]);
    }
    const [[xa, ya], [xb, yb]] = tops as [[number, number], [number, number]];
    for (let k = 0; k < PENNANTS; k++) {
      const t = (k + 0.5) / PENNANTS;
      const sag = 0.8 * (1 - (2 * t - 1) * (2 * t - 1));
      m.box(k % 2 ? WHITE : RED, 0.36, 0.44, 0.03, xa + (xb - xa) * t, ya + (yb - ya) * t - sag - 0.22, -n);
    }
  }
}

/** What File 3's mission offers the view (Mission3.tinOpen): the tin open on the ledge, its layers out, and where. */
interface TinOpener {
  tinOpen(): { layers: number; pos: V3; yaw: number } | undefined;
}

/** What File 2's mission offers the view (Mission2.wingPrediction). */
interface WingPredictor {
  readonly elapsed: number;
  readonly gull: { pos: V3; vel: V3 };
  wingPrediction(): WingMark[];
}

const WING_MARKS = 8;

/**
 * The Wing's box: three instanced meshes of eight square marks (a dark edge under every mark, a hollow white square for
 * a drop that will land on the road, a filled red one for a drop that will hit a man). The mission's prediction is
 * taken before each game step and after it, and the marks drawn between the two.
 */
class WingBoxView {
  readonly group = new THREE.Group();
  private readonly edge: THREE.InstancedMesh;
  private readonly hollow: THREE.InstancedMesh;
  private readonly filled: THREE.InstancedMesh;
  private prev: WingMark[] = [];
  private cur: WingMark[] = [];
  private curAt = NaN;
  private readonly m4 = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly s = new THREE.Vector3();
  private readonly p = new THREE.Vector3();
  private readonly e = new THREE.Euler();

  constructor(private readonly mission: WingPredictor) {
    this.group.name = 'wing-box';
    const mat = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
    // RingGeometry with four segments is a square on its corner; the marks are turned a quarter more to sit square.
    const flat = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2).rotateY(Math.PI / 4);
    this.edge = new THREE.InstancedMesh(flat(new THREE.RingGeometry(0.44, 0.8, 4)), mat(0x14110d, 0.55), WING_MARKS);
    this.hollow = new THREE.InstancedMesh(flat(new THREE.RingGeometry(0.52, 0.72, 4)), mat(0xffffff, 0.9), WING_MARKS);
    this.filled = new THREE.InstancedMesh(flat(new THREE.CircleGeometry(0.72, 4)), mat(0xff5040, 0.9), WING_MARKS);
    for (const [k, im] of [this.edge, this.hollow, this.filled].entries()) {
      im.count = 0;
      im.frustumCulled = false;
      im.renderOrder = 5 + k;
      this.group.add(im);
    }
  }

  /** Just before a game step: what the prediction is now becomes "before". */
  snapshot(): void {
    this.refresh();
    this.prev = this.cur;
  }

  private refresh(): void {
    const t = this.mission.elapsed;
    if (t === this.curAt) return;
    this.curAt = t;
    this.cur = this.mission.wingPrediction();
  }

  sync(alpha: number, show: boolean, toScene: ToScene): void {
    this.refresh();
    const marks = show ? this.cur : [];
    const prev = this.prev.length === marks.length && alpha < 1 ? this.prev : undefined;
    const g = this.mission.gull.pos;
    // Square with the leader's track, as the box is laid.
    const v = this.mission.gull.vel;
    this.e.set(0, -Math.atan2(v.e, v.n), 0);
    let ne = 0;
    let nh = 0;
    let nf = 0;
    marks.forEach((k, i) => {
      const was = prev?.[i];
      const a = was && was.ally === k.ally && was.along === k.along ? alpha : 1;
      const from = a < 1 ? was!.point : k.point;
      const e = from.e + (k.point.e - from.e) * a;
      const n = from.n + (k.point.n - from.n) * a;
      const h = from.h + (k.point.h - from.h) * a;
      toScene(e, n, h + 0.06, this.p);
      // As the leader's ring: larger with distance, so that it reads from the chase camera at flying height.
      const d = Math.hypot(e - g.e, n - g.n, h - g.h);
      this.s.setScalar(Math.max(1, d / 12));
      this.q.setFromEuler(this.e);
      this.m4.compose(this.p, this.q, this.s);
      this.edge.setMatrixAt(ne++, this.m4);
      if (k.onTarget) this.filled.setMatrixAt(nf++, this.m4);
      else this.hollow.setMatrixAt(nh++, this.m4);
    });
    this.edge.count = ne;
    this.hollow.count = nh;
    this.filled.count = nf;
    for (const im of [this.edge, this.hollow, this.filled]) {
      im.instanceMatrix.needsUpdate = true;
      im.visible = im.count > 0;
    }
  }
}
