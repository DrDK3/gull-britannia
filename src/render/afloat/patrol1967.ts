import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, lifebuoy, place, type Hull } from '../vessels';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ensign, lettering } from '../traffic';
import { nameStrip } from './ferries1967';
import { crabber, crabberFar, farGeometry } from './fleet1967';
import { P122, P183, type FlotillaVessel } from '../../gull/game/flotilla';
import { fitOut, shade } from './fitOut';
import { bitts, coil, deckLight, fairlead, horn, ladder, sidelightScreen, stays, windowFrames } from './deckGear';
import { nearOnly } from './nearDetail';
import { barrels, boatGear, capstan, chain, chargeRack, depthCharge, dodger, door, draughtMarks, drum, faces, gunShield, halyard, hatch, hawseAnchor, houseScuttles, latticeAerial, lifeFloat, locker, mountGear, raisedDeck, shellScuttles, shieldGear, shipsBoat, signalLamp, ventilator, weep, wireRail } from './warGear';
import { fitFont } from '../lettering'; // Gull Britannia: (signs)

/**
 * Gull Britannia: (flotilla) the garrison's patrol vessels and the crabbers alongside them (src/gull/game/flotilla.ts,
 * docs/1967/patrol.md): a large submarine chaser of Project 122bis and a torpedo boat of Project 183, drawn to the
 * types' published length, beam and draught; every other figure is an estimate from the types' profiles, from memory
 * (the doc says which). Soviet naval grey, a black boot, a red bottom, the number in white on the bows, the naval
 * ensign flown in the wind (a pivot named 'ensign': Lying1967 flies it).
 *
 * Solid as drawn: the measured shape (src/gull/view/solidShapes.ts) keeps the hull to its deck, the deckhouses, the
 * bridge, the funnel, the gun shields and tubs, the torpedo tubes and the masts (as posts); rails, aerials, the
 * washing line, the gangway and the board are thinner than the shape's `open` and are drawing only.
 * Beyond FLOTILLA_FAR_M each is a plain shape (a THREE.LOD; the bake draws the near one).
 * (airnavy) Her gear (warGear.ts: rails, lockers, doors, scuttles, the guns' sights and jackets, the aerials) is
 * drawing only and drawn within GEAR_M of her (nearOnly), in the same draws as before.
 * Model frame: x starboard, y up (0 the waterline), bow towards -z. `land`: the side the crabbers lie on (+1 starboard).
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Soviet naval grey of the 1960s (A: a light blue-grey), the boot topping, the bottom, the deck. */
const GREY = 0x7b858b;
const GREY_DARK = 0x636c72;
const BOOT = 0x1d1f21;
const BOTTOM = 0x7a2a20;
const DECK = 0x5f625f;
const CANVAS = 0x5a5e4a;
const WHITE = 0xe8e6dc;
const BLACK = 0x1a1a1a;
const GUNMETAL = 0x33373a;

/** Beyond this (m) each vessel is drawn plain. */
export const FLOTILLA_FAR_M = 350;

/** (airnavy) Within this of a vessel's middle (m) her gear is drawn: her length and a little more. */
const GEAR_M = { p122: 110, p183: 80 } as const;

/** The board at the gangway, in the garrison's voice (every Cyrillic line a key of RUSSIAN in dressing/texts.ts). */
export const GANGWAY_BOARD = {
  w: 1.1,
  h: 0.8,
  lines: [
    { text: 'ТРАП', size: 1.3, ru: true },
    { text: 'GANGWAY', size: 0.9 },
    { text: 'ПОСТОРОННИМ ВХОД ВОСПРЕЩЁН', size: 0.6, ru: true },
    { text: 'SAILORS CROSSING A CRAB BOAT: FORM 7-K', size: 0.5 },
    { text: 'CRAB BOATS’ CREWS CROSSING: FORM 7-L', size: 0.5 },
    { text: 'IN TRIPLICATE. CRABS TO BE DECLARED.', size: 0.5 },
  ],
} as const;

/** The board's face: dark letters on white with a red border (a canvas; nothing where there is none, in tests). */
function boardFace(): THREE.Mesh | undefined {
  if (typeof document === 'undefined') return undefined;
  const B = GANGWAY_BOARD;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * B.h) / B.w);
  const g = c.getContext('2d');
  if (!g) return undefined;
  g.fillStyle = '#f2efe6';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#b3261e';
  g.lineWidth = 14;
  g.strokeRect(7, 7, c.width - 14, c.height - 14);
  const total = B.lines.reduce((s, l) => s + l.size, 0);
  let y = 30;
  const room = c.height - 60;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const l of B.lines) {
    const hh = (room * l.size) / total;
    g.fillStyle = 'ru' in l ? '#b3261e' : '#1a1a1a';
    fitFont(g, l.text, `700 ${Math.round(hh * 0.8)}px Arial, Helvetica, sans-serif`, c.width - 50);
    g.fillText(l.text, c.width / 2, y + hh / 2, c.width - 50);
    y += hh;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(B.w, B.h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }));
  m.name = 'gangway-board';
  return m;
}

/** The naval ensign on a staff at (0, y, z), its flag `k` times the small one (a pivot named 'ensign'). */
function navalEnsign(g: THREE.Group, kit: Kit, y: number, z: number, staff: number, k: number): void {
  kit.rod(V(0, y, z), V(0, y + staff, z), 0.04, VMAT.paint, WHITE, 5);
  const tmp = new THREE.Group();
  ensign(tmp, new Kit(), 0, 0, 0, true);
  const pivot = tmp.children.find((o) => o.name === 'ensign');
  if (!pivot) return;
  pivot.scale.setScalar(k);
  pivot.position.set(0, y + staff - 0.05, z);
  pivot.userData.staff = new THREE.Vector3(0, 1, 0);
  g.add(pivot);
}

/** A twin 25 mm or single 37 mm open mount: a tub, the cradle, the barrels (`twin`), or under its canvas cover. */
function smallGun(kit: Kit, y: number, z: number, o: { twin: boolean; barrel: number; dir: number; covered?: boolean }): void {
  kit.add(new THREE.CylinderGeometry(0.85, 0.9, 0.55, 18), VMAT.paint, GREY, place(0, y + 0.27, z));
  kit.drawing(() => {
    // The tub's rolled lip, its footing ring, a step.
    kit.add(new THREE.TorusGeometry(0.86, 0.03, 4, 20).rotateX(Math.PI / 2), VMAT.paint, GREY_DARK, place(0, y + 0.55, z));
    kit.add(new THREE.TorusGeometry(0.92, 0.03, 4, 20).rotateX(Math.PI / 2), VMAT.paint, GREY_DARK, place(0, y + 0.03, z));
    for (const a of [0.7, 2.44]) kit.box(0.3, 0.03, 0.14, VMAT.paint, GREY_DARK, Math.cos(a) * 0.95, y + 0.26, z - o.dir * Math.sin(a) * 0.95, a);
  });
  if (o.covered) {
    // Under canvas: a lashed hump over the cradle and the barrels, a tail where the barrels are.
    kit.add(new THREE.SphereGeometry(0.75, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 1.2), VMAT.canvas, CANVAS, place(0, y + 0.55, z));
    const [z0, z1] = [z + o.dir * 0.55, z + o.dir * (0.95 + o.barrel * 0.8)];
    kit.add(new THREE.CylinderGeometry(0.16, 0.34, Math.abs(z1 - z0), 10).rotateX((o.dir * Math.PI) / 2).scale(1, 0.72, 1), VMAT.canvas, shade(CANVAS, 0.94), place(0, y + 0.95, (z0 + z1) / 2));
    for (const dz of [-0.4, 0.4]) kit.rod(V(-0.8, y + 0.55, z + dz), V(0.8, y + 0.55, z + dz), 0.02, VMAT.paint, 0x2b2b2b, 4);
    kit.drawing(() => {
      // Its lashings: hoops about the tail, a line round the hump.
      for (const k of [0.3, 0.6, 0.88]) {
        const r = 0.35 - 0.17 * k;
        kit.add(new THREE.TorusGeometry(r, 0.014, 3, 10).scale(1, 0.74, 1), VMAT.paint, 0xcfc8b0, place(0, y + 0.95, z0 + (z1 - z0) * k));
      }
      kit.add(new THREE.TorusGeometry(0.76, 0.016, 3, 18).rotateX(Math.PI / 2).scale(1, 1, 1.2), VMAT.paint, 0xcfc8b0, place(0, y + 0.66, z));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + 0.3;
        kit.rod(V(Math.cos(a) * 0.76, y + 0.66, z + Math.sin(a) * 0.9), V(Math.cos(a) * 0.87, y + 0.42, z + Math.sin(a) * 0.87), 0.01, VMAT.paint, 0xcfc8b0, 3);
      }
    });
    return;
  }
  // The cradle between its trunnion cheeks, the shield plate, the barrels.
  kit.box(0.72, 0.42, 0.9, VMAT.paint, GREY_DARK, 0, y + 0.92, z);
  for (const s of [-1, 1]) kit.box(0.1, 0.55, 0.7, VMAT.paint, GREY, s * 0.45, y + 0.82, z);
  const xs = o.twin ? [-0.22, 0.22] : [0];
  for (const x of xs) kit.rod(V(x, y + 1.0, z), V(x, y + 1.0 + o.barrel * 0.05, z + o.dir * o.barrel), 0.045, VMAT.paint, 0x3a3e40, 8);
  kit.box(0.08, 0.6, 0.6, VMAT.paint, GREY_DARK, 0.65, y + 0.8, z);
  kit.drawing(() => {
    barrels(kit, y + 1.0, z, xs, o.barrel, 0.045, o.dir);
    mountGear(kit, y, z, o.dir);
  });
}

/** Rope fenders along her side towards the crabbers, and her lines to them. */
function fenders(kit: Kit, h: Hull, side: number, zs: number[]): void {
  for (const z of zs) {
    const [x, y] = [side * (h.half(z) + 0.2), h.sheer(z) - 0.7];
    kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.8, 8), VMAT.paint, 0x8a7a5a, place(x, y, z));
    // (airnavy) Coir netting laid up over a cork core, hung by its lanyard.
    kit.drawing(() => {
      for (const k of [-0.36, -0.18, 0, 0.18, 0.36]) kit.add(new THREE.TorusGeometry(0.215, 0.035, 4, 8).rotateX(Math.PI / 2), VMAT.paint, 0x75653f, place(x, y + k, z));
      kit.rod(V(x, y + 0.4, z), V(x - side * 0.25, y + 0.75, z), 0.02, VMAT.paint, 0xb59a68, 4);
    });
  }
}

/** The gangway: a brow from her rail down to the crabber outside (`span` m across, `drop` m down), with a hand rope. */
function brow(kit: Kit, side: number, x0: number, y0: number, z: number, span: number, drop: number): void {
  const a = V(x0, y0, z);
  const b = V(x0 + side * span, y0 - drop, z);
  kit.add(new THREE.BoxGeometry(span + 0.4, 0.06, 0.2), VMAT.paint, 0x8a7a5a, place((a.x + b.x) / 2, (a.y + b.y) / 2, z, 0, 0, side * Math.atan2(-drop, span)));
  // One hand rope, over the plank's after edge (narrow, so that the measured shape leaves the brow out).
  kit.rod(V(a.x, a.y + 0.85, z + 0.05), V(b.x, b.y + 0.85, z + 0.05), 0.012, VMAT.paint, 0xd8d4c6, 3);
  kit.drawing(() => {
    // (airnavy) Its treads and the stanchions of the hand rope.
    for (let k = 1; k < 7; k++) {
      const p = a.clone().lerp(b, k / 7);
      kit.box(0.04, 0.02, 0.2, VMAT.paint, 0x5f5238, p.x, p.y + 0.04, z);
    }
    for (const p of [a, b]) kit.rod(V(p.x, p.y, z + 0.08), V(p.x, p.y + 0.88, z + 0.05), 0.015, VMAT.paint, 0xd8d4c6, 4);
  });
}

/** The board at the gangway on her rail, facing the crabbers (side), and the stovepipe and washing: life aboard. */
function boardAt(g: THREE.Group, kit: Kit, side: number, x: number, y: number, z: number): void {
  const B = GANGWAY_BOARD;
  kit.box(0.04, B.h + 0.06, B.w + 0.06, VMAT.paint, GREY_DARK, x, y + 0.5 + B.h / 2, z);
  kit.drawing(() => {
    for (const e of [-0.35, 0.35]) kit.rod(V(x - side * 0.03, y - 0.2, z + e), V(x - side * 0.03, y + 0.5 + B.h, z + e), 0.022, VMAT.paint, GREY_DARK, 5);
  });
  const face = boardFace();
  if (face) {
    face.position.set(x + side * 0.025, y + 0.5 + B.h / 2, z);
    face.rotation.y = (side * Math.PI) / 2;
    g.add(face);
  }
}

/** Her pennant number on both bows, as `nameOnHull` paints a name, but one mesh and one texture for both sides. */
export function pennant(g: THREE.Group, h: Hull, text: string, z: number, o: { width: number; height: number; drop: number; colour: string; font: string }): void {
  const m = lettering(text, o.width, o.height, o.colour, o.font);
  if (!m) return;
  m.geometry.dispose();
  // Gull Britannia: (signs) in four courses up her flare: as one flat course the middle of the number lay inside the plating.
  const N = 4;
  const strips = [-1, 1].flatMap((side) =>
    Array.from({ length: N }, (_, k) => {
      const s = nameStrip(h, z, o.width, o.height / N, o.drop - ((k + 0.5) / N - 0.5) * o.height, side);
      const uv = s.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setY(i, (k + uv.getY(i)) / N);
      return s;
    }),
  );
  m.geometry = mergeGeometries(strips, false) ?? m.geometry;
  m.name = 'pennant';
  g.add(m);
}

/** A line of washing between two points: shirts, a striped vest (telnyashka), a towel. */
function washing(kit: Kit, a: THREE.Vector3, b: THREE.Vector3): void {
  kit.rod(a, b, 0.01, VMAT.paint, 0xdddddd, 3);
  const cols = [0xf2f0ea, 0x2c3e66, 0xf2f0ea, 0x8a9a7a, 0xe8e4da];
  const n = cols.length;
  for (let k = 0; k < n; k++) {
    const f = (k + 0.6) / (n + 0.4);
    const p = a.clone().lerp(b, f);
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    kit.box(0.02, 0.55, 0.45, VMAT.canvas, cols[k]!, p.x, p.y - 0.3, p.z, yaw + Math.PI / 2);
    // (airnavy) A shirt has sleeves, the vest its stripes, and each its pegs.
    kit.drawing(() => {
      const at = (along: number, up: number) => V(p.x + Math.sin(yaw) * along, p.y + up, p.z + Math.cos(yaw) * along);
      if (k !== 4) for (const s of [-1, 1]) {
        const q = at(s * 0.29, -0.15);
        kit.add(new THREE.BoxGeometry(0.02, 0.36, 0.13), VMAT.canvas, shade(cols[k]!, 0.95), place(q.x, q.y, q.z, yaw, s * 0.35));
      }
      if (k === 1) for (let j = 0; j < 5; j++) {
        const q = at(0, -0.1 - j * 0.1);
        kit.box(0.026, 0.035, 0.45, VMAT.canvas, 0xf2f0ea, q.x, q.y, q.z, yaw);
      }
      for (const s of [-0.18, 0.18]) {
        const q = at(s, 0);
        kit.box(0.02, 0.07, 0.02, VMAT.paint, 0xb59a68, q.x, q.y, q.z);
      }
    });
  }
}

/** A stovepipe with its cowl: the galley's kettle, going. */
function stovepipe(kit: Kit, x: number, y: number, z: number): void {
  kit.rod(V(x, y, z), V(x, y + 1.1, z), 0.07, VMAT.paint, BLACK, 6);
  kit.add(new THREE.ConeGeometry(0.16, 0.18, 8), VMAT.paint, BLACK, place(x, y + 1.2, z));
}

/**
 * Gull Britannia: (craft) a warship's deck fittings, drawing only: her rubbing strake and the seams of her plating
 * (fitOut), pairs of bollards and fairleads along each side at `zs` on the deck whose edge is `half` out at `deckAt`,
 * the draught marks at her ends, and the rust under her scuppers.
 */
function navalFittings(kit: Kit, h: Hull, L: number, deckAt: (z: number) => number, half: (z: number) => number, zs: number[], seams: 'carvel' | 'plating', marks: [number, number]): void {
  fitOut(kit, h, { L, topsides: GREY, strake: shade(GREY, 0.7), seams, cleats: false, points: 34 });
  kit.drawing(() => {
    for (const z of zs) {
      for (const s of [-1, 1]) {
        const x = Math.max(0.3, half(z) - 0.5);
        // (craft3) A seating under them, down through the deck's camber: at the deck's edge they stood clear of it.
        kit.box(0.34, 0.2, 0.78, VMAT.paint, GREY_DARK, s * x, deckAt(z) - 0.08, z);
        bitts(kit, s * x, deckAt(z), z, BLACK, { r: 0.1, h: 0.36, gap: 0.42 });
        fairlead(kit, s * Math.max(0.12, half(z + 0.9) - 0.1), deckAt(z + 0.9), z + 0.9, GREY_DARK, 0, 0.4);
      }
    }
    draughtMarks(kit, h, [-L / 2 + marks[0], L / 2 - marks[1]], -0.1, 1.1);
    // Scuppers along the deck's edge, and what runs from them.
    for (const s of [-1, 1]) for (const [i, f] of [0.24, 0.38, 0.52, 0.66, 0.8].entries()) {
      const z = -L / 2 + f * L;
      weep(kit, h, s, h.sheer(z) - 0.32, z, 0.45 + 0.2 * ((i * 7 + (s > 0 ? 3 : 0)) % 4), i % 2 ? 0x6a5a4c : 0x565d60, 0.045);
    }
  });
}

/** A plain far shape: the hull as a prism to her deck, her houses, funnel and mast as boxes (one geometry). */
function farShape(L: number, B: number, deckY: number, parts: [number, number, number, number, number, number][]): THREE.Mesh {
  const kit = new Kit();
  kit.paint = VMAT.matt;
  const s = new THREE.Shape([[0, -L / 2], [B * 0.4, -L / 4], [B * 0.5, 0], [B * 0.44, L / 2], [-B * 0.44, L / 2], [-B * 0.5, 0], [-B * 0.4, -L / 4]].map(([x, y]) => new THREE.Vector2(x, y)));
  const gh = new THREE.ExtrudeGeometry(s, { depth: deckY + 0.4, bevelEnabled: false });
  gh.rotateX(Math.PI / 2);
  gh.translate(0, deckY, 0);
  kit.add(gh, VMAT.paint, GREY);
  for (const [z, l, y0, y1, w, c] of parts) kit.add(new THREE.BoxGeometry(w, y1 - y0, l), VMAT.paint, c, place(0, (y0 + y1) / 2, z));
  const g = kit.build('far');
  return g.children[0] as THREE.Mesh;
}

function lod(near: THREE.Object3D, far: THREE.Object3D, name: string): THREE.LOD {
  const l = new THREE.LOD();
  l.name = name;
  l.addLevel(near, 0);
  l.addLevel(far, FLOTILLA_FAR_M, 0.05);
  return l;
}

/**
 * A torpedo boat of Project 183 (P 6), 25.5 m by 6.18 m, 1.24 m draught: a wooden planing hull with a hard chine, a
 * low flush deck rising to the bow; the forward twin 25 mm mount (here under its canvas), the low bridge with its
 * open conning position on top, the radar mast abaft it, the two 533 mm tubes on the side decks abaft the bridge,
 * the after twin 25 mm, the depth charges at the stern. No funnel: her diesels exhaust at the transom.
 */
export function p183(v: FlotillaVessel, land: number): THREE.Group {
  const g = new THREE.Group();
  const near = new THREE.Group();
  const kit = new Kit();
  kit.flat = true;
  kit.paint = VMAT.matt;
  const L = P183.length;
  const h = hull(kit, {
    length: L, beam: P183.beam, freeboard: 1.45, draft: P183.draught, sheerBow: 0.75, sheerStern: 0.05, stemRake: 1.6, entry: 0.42, transom: 0.86, transomRake: -0.15,
    deadrise: 0.28, chine: true, flare: 0.06, bulwark: 0.12, colours: { bottom: BOTTOM, boot: BOOT, topsides: GREY, deck: DECK, bulwarkInside: GREY }, bootTop: 0.18, stations: 30, sections: 10,
  });
  const dk = (z: number) => h.deck(z);
  // The forward twin 25 mm under its canvas.
  smallGun(kit, dk(-7.6), -7.6, { twin: true, barrel: 2.1, dir: -1, covered: true });
  // The bridge: a low house with its windows, the open position on its roof behind a screen.
  const bz = -2.2;
  cabin(kit, { z: bz, y: dk(bz), length: 4.2, width: 2.8, height: 1.7, rFront: 0.6, rBack: 0.2, rake: 0.25, colour: GREY, windows: [0.5, 0.85], front: [0.45, 0.88], roof: { overhang: 0.08, thickness: 0.08, colour: GREY_DARK } });
  const top = dk(bz) + 1.78;
  kit.box(2.6, 0.75, 0.06, VMAT.paint, GREY, 0, top + 0.37, bz - 1.5);
  for (const s of [-1, 1]) kit.box(0.06, 0.75, 2.2, VMAT.paint, GREY, s * 1.28, top + 0.37, bz - 0.45);
  kit.drawing(() => {
    // Frames to the windows, a visor over them; the door at the back; the ladder up to the open position.
    for (const s of [-1, 1]) windowFrames(kit, s * 1.4, s, dk(bz) + 0.85, dk(bz) + 1.44, bz - 1.4, bz + 1.85, 0.8, GREY, 0.012);
    for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) kit.box(0.07, 0.72, 0.04, VMAT.paint, GREY, x, dk(bz) + 1.12, bz - 1.93);
    kit.box(2.2, 0.03, 0.22, VMAT.paint, GREY_DARK, 0, dk(bz) + 1.62, bz - 1.98);
    door(kit, -0.7, dk(bz) - 0.08, bz + 2.1, 0, GREY, 1.32);
    ladder(kit, V(0.75, dk(bz + 2.2), bz + 2.2), V(0.75, top + 0.5, bz + 2.2), 0.42, GREY_DARK);
    // The open position: a glass deflector along the screen's top, its stiffeners, the wheel, the instruments' boxes
    // with their brass, the attack sight on its pillar, two seats, a signal lamp each side.
    faces(kit, [[V(-1.25, top + 0.75, bz - 1.5), V(1.25, top + 0.75, bz - 1.5), V(1.2, top + 0.98, bz - 1.66), V(-1.2, top + 0.98, bz - 1.66)]], 0x6f8791, true);
    for (const x of [-1.25, -0.42, 0.42, 1.25]) kit.rod(V(x, top + 0.72, bz - 1.5), V(x * 0.97, top + 0.99, bz - 1.67), 0.018, VMAT.paint, GREY_DARK, 4);
    for (const s of [-1, 1]) {
      kit.rod(V(s * 1.28, top + 0.76, bz - 1.5), V(s * 1.28, top + 0.76, bz + 0.65), 0.03, VMAT.paint, GREY_DARK, 5);
      for (const dz of [-1.0, -0.4, 0.2]) kit.box(0.05, 0.72, 0.04, VMAT.paint, GREY_DARK, s * 1.24, top + 0.36, bz + dz);
      sidelightScreen(kit, s * 1.4, top + 0.18, bz - 0.7, s);
      kit.box(0.42, 0.06, 0.4, VMAT.paint, 0x3b2f26, s * 0.55, top + 0.5, bz - 0.2);
      kit.box(0.42, 0.42, 0.05, VMAT.paint, 0x3b2f26, s * 0.55, top + 0.74, bz + 0.02);
      drum(kit, 0.06, 0.05, 0.48, 6, GREY_DARK, s * 0.55, top + 0.24, bz - 0.2);
    }
    kit.box(1.9, 0.5, 0.32, VMAT.paint, 0x4c5458, 0, top + 0.4, bz - 1.28);
    for (const x of [-0.72, -0.4, 0.05, 0.4, 0.72]) drum(kit, 0.09, 0.09, 0.03, 10, x === 0.05 ? 0xe4e0d0 : 0xb79a55, x, top + 0.66, bz - 1.26);
    kit.add(new THREE.TorusGeometry(0.2, 0.02, 4, 14).rotateX(-0.5), VMAT.paint, 0x2a2420, place(-0.55, top + 0.62, bz - 1.02));
    drum(kit, 0.05, 0.05, 0.5, 6, GREY_DARK, 0.1, top + 0.95, bz - 1.2);
    kit.rod(V(-0.12, top + 1.22, bz - 1.2), V(0.32, top + 1.22, bz - 1.2), 0.05, VMAT.paint, BLACK, 8);
    signalLamp(kit, -1.02, top, bz + 0.45, -Math.PI / 2 - 0.4, 0.14, 0.75);
    wireRail(kit, [V(-1.26, top, bz + 0.7), V(-1.26, top, bz + 1.95), V(0.4, top, bz + 1.95)], 0.8, GREY, { spacing: 0.8, mid: 1 });
    horn(kit, 0.5, top + 1.1, bz - 1.62);
  });
  // The mast abaft the bridge: a short tripod, the radar's dome on its platform, a yard, a lamp.
  const mz = 0.6;
  const my = dk(mz);
  kit.rod(V(0, my, mz), V(0, P183.mastTop, mz), 0.1, VMAT.paint, GREY, 8);
  for (const s of [-1, 1]) kit.rod(V(s * 0.9, my, mz + 0.8), V(0, my + 3.6, mz), 0.05, VMAT.paint, GREY, 4);
  kit.box(0.9, 0.08, 0.9, VMAT.paint, GREY_DARK, 0, my + 3.7, mz);
  kit.add(new THREE.CylinderGeometry(0.35, 0.4, 0.45, 18), VMAT.paint, 0xb8bcbc, place(0, my + 4.0, mz));
  kit.box(1.8, 0.07, 0.07, VMAT.paint, GREY, 0, my + 5.4, mz);
  kit.add(new THREE.SphereGeometry(0.1, 8, 6), VMAT.paint, 0xeeeee0, place(0, P183.mastTop, mz));
  kit.drawing(() => {
    // The dome's cap and its seam, the platform's rail and brackets, rungs up the mast, steaming lights, the whips.
    kit.add(new THREE.SphereGeometry(0.35, 14, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1), VMAT.paint, 0xc3c7c6, place(0, my + 4.22, mz));
    kit.add(new THREE.TorusGeometry(0.39, 0.015, 3, 18).rotateX(Math.PI / 2), VMAT.paint, GREY_DARK, place(0, my + 3.86, mz));
    wireRail(kit, [V(-0.43, my + 3.74, mz - 0.43), V(0.43, my + 3.74, mz - 0.43), V(0.43, my + 3.74, mz + 0.43), V(-0.43, my + 3.74, mz + 0.43), V(-0.43, my + 3.74, mz - 0.43)], 0.4, GREY_DARK, { spacing: 0.86, mid: 0 });
    for (const s of [-1, 1]) kit.rod(V(0, my + 3.2, mz), V(s * 0.42, my + 3.68, mz), 0.022, VMAT.paint, GREY_DARK, 4);
    for (let y = 0.5; y < 3.5; y += 0.34) kit.rod(V(-0.17, my + y, mz - 0.08), V(0.17, my + y, mz - 0.08), 0.013, VMAT.paint, GREY_DARK, 4);
    deckLight(kit, 0, my + 4.75, mz - 0.16);
    kit.box(0.26, 0.03, 0.2, VMAT.paint, GREY_DARK, 0, my + 4.6, mz - 0.14);
    for (const s of [-1, 1]) {
      halyard(kit, V(s * 0.72, my + 5.4, mz), V(s * 1.2, top + 0.1, bz + 1.6));
      kit.rod(V(s * 0.88, my + 5.4, mz), V(s * 0.88, my + 6.6, mz), 0.01, VMAT.paint, 0xd8d8d0, 4);
      kit.box(0.1, 0.14, 0.1, VMAT.paint, s < 0 ? 0x8a1e18 : 0x1e6b34, s * 0.35, my + 5.5, mz);
    }
    stays(kit, V(0, my + 5.35, mz), [V(-2.2, dk(3.6), 3.6), V(2.2, dk(3.6), 3.6), V(0, top + 0.02, bz - 1.4)]);
    // The aerial wire to the ensign staff, its insulators.
    kit.rod(V(0, my + 6.3, mz), V(0, dk(12.4) + 2.55, 12.3), 0.007, VMAT.paint, BLACK, 3);
    for (const k of [0.05, 0.94]) drum(kit, 0.03, 0.03, 0.14, 6, 0xe4e0d4, 0, my + 6.3 + (dk(12.4) + 2.55 - my - 6.3) * k, mz + 11.7 * k, V(0, -0.25, 1));
  });
  for (const s of [-1, 1]) kit.rod(V(s * 0.9, my + 5.4, mz), V(s * 2.2, dk(mz + 3), mz + 3), 0.008, VMAT.paint, BLACK, 3);
  // The two tubes on the side decks, their mouths forward and splayed out a little.
  for (const s of [-1, 1]) {
    const z0 = 1.8;
    const z1 = 9.6;
    const [a, b] = [V(s * 1.9, dk(z0) + 0.55, z0), V(s * 2.1, dk(z1) + 0.55, z1)];
    kit.rod(a, b, 0.34, VMAT.paint, GREY, 16);
    kit.add(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 16).rotateX(Math.PI / 2), VMAT.paint, GREY_DARK, place(s * 1.9, dk(z0) + 0.55, z0));
    for (const z of [3.2, 8.2]) kit.box(0.6, 0.35, 0.3, VMAT.paint, GREY_DARK, s * 2.0, dk(z) + 0.17, z);
    kit.drawing(() => {
      const d = b.clone().sub(a);
      const at = (k: number, up = 0) => a.clone().addScaledVector(d, k).add(V(0, up, 0));
      // Stiffening bands, the mouth's door with its hinge and strongback, the breech's dome, the charge chamber on top.
      for (const k of [0.09, 0.24, 0.41, 0.58, 0.75, 0.9]) kit.rod(at(k - 0.004), at(k + 0.004), 0.362, VMAT.paint, shade(GREY, 0.86), 16);
      drum(kit, 0.34, 0.3, 0.05, 16, GREY, s * 1.9, dk(z0) + 0.55, z0 - 0.17, V(0, 0, -1));
      kit.box(0.6, 0.07, 0.05, VMAT.paint, GREY_DARK, s * 1.9, dk(z0) + 0.55, z0 - 0.21);
      drum(kit, 0.06, 0.06, 0.06, 8, BLACK, s * 1.9, dk(z0) + 0.55, z0 - 0.24, V(0, 0, 1));
      kit.add(new THREE.SphereGeometry(0.34, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55), VMAT.paint, GREY, place(b.x, b.y, b.z));
      kit.rod(at(0.72, 0.4), at(0.9, 0.4), 0.1, VMAT.paint, GREY_DARK, 10);
      kit.rod(at(0.88, 0.36), at(0.98, 0.1), 0.035, VMAT.paint, GREY_DARK, 6);
      // Its cradles' straps, bolts and the training stops.
      for (const z of [3.2, 8.2]) for (const e of [-1, 1]) {
        kit.rod(V(s * 2.0 + e * 0.36, dk(z) + 0.05, z), V(s * 2.0 + e * 0.36, dk(z) + 0.6, z), 0.03, VMAT.paint, GREY_DARK, 5);
        drum(kit, 0.04, 0.04, 0.05, 6, BLACK, s * 2.0 + e * 0.36, dk(z) + 0.62, z);
      }
      // Two charges to a side in their chocks forward of the after gun, a smoke float beside them.
      drum(kit, 0.2, 0.2, 0.7, 12, 0x3f4a3a, s * 1.25, dk(9.4) + 0.38, 9.4);
      drum(kit, 0.1, 0.06, 0.12, 8, BLACK, s * 1.25, dk(9.4) + 0.78, 9.4);
    });
  }
  // The engine room's hatch and skylights between the tubes, the after twin 25 mm, the depth charges at the stern.
  kit.box(1.6, 0.4, 5.5, VMAT.paint, GREY_DARK, 0, dk(5.5) + 0.2, 5.5);
  stovepipe(kit, 0.5, dk(3.2) + 0.4, 3.2);
  smallGun(kit, dk(10.6), 10.6, { twin: true, barrel: 2.1, dir: 1 });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) kit.add(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 12).rotateZ(Math.PI / 2), VMAT.paint, BLACK, place(s * 2.2, dk(12) + 0.3, 11.6 - k * 0.6));
  kit.drawing(() => {
    const ey = dk(5.5) + 0.4;
    // The engine casing's lids and their hinges, two skylights with bars, the engine room's two ventilators.
    for (const z of [3.9, 5.6, 7.3]) {
      kit.box(1.4, 0.05, 1.3, VMAT.paint, GREY, 0, ey + 0.025, z);
      for (const x of [-0.45, 0.45]) kit.box(0.12, 0.05, 0.1, VMAT.paint, BLACK, x, ey + 0.06, z + 0.62);
    }
    for (const x of [-0.35, 0.35]) {
      kit.box(0.5, 0.04, 0.8, VMAT.paint, 0x26313a, x, ey + 0.07, 5.6);
      for (const dx of [-0.15, 0, 0.15]) kit.box(0.02, 0.03, 0.8, VMAT.paint, 0xb79a55, x + dx, ey + 0.1, 5.6);
    }
    ventilator(kit, -0.55, ey, 3.0, 0.55, 0.11, GREY, Math.PI);
    ventilator(kit, -0.55, ey, 8.0, 0.4, 0.1, GREY);
    ventilator(kit, 0.55, ey, 8.0, 0.4, 0.1, GREY);
    // The forepeak's hatch, the wardroom's scuttle deck lights, the capstan and the anchor stowed flat in its chocks.
    hatch(kit, 0, dk(-9.6), -9.6, 0.7, 0.7, GREY, 0.18);
    hatch(kit, 0.75, dk(-4.95), -4.95, 0.6, 0.6, GREY, 0.18);
    capstan(kit, 0, dk(-10.6), -10.6, 0.16);
    const ay = dk(-10.2) + 0.08;
    kit.box(0.09, 0.09, 1.2, VMAT.paint, BLACK, 0.6, ay, -9.9);
    kit.box(0.7, 0.07, 0.09, VMAT.paint, BLACK, 0.6, ay, -9.4);
    for (const e of [-1, 1]) kit.box(0.14, 0.05, 0.42, VMAT.paint, BLACK, 0.6 + e * 0.3, ay + 0.02, -9.62);
    kit.rod(V(0.2, ay, -10.4), V(1.0, ay, -10.4), 0.03, VMAT.paint, BLACK, 5);
    chain(kit, V(0.6, ay, -10.5), V(0.12, ay, -10.7), 0.04);
    coil(kit, -0.8, dk(-9.9), -9.9, 0.26);
    coil(kit, 0.3, dk(11.9), 11.9, 0.26);
    // Ready-use lockers by each gun; the charges' cradles; the smoke apparatus on the transom.
    locker(kit, -1.15, dk(-6.2), -6.2, 0.45, 0.4, 0.8, GREY_DARK);
    locker(kit, 1.15, dk(-6.2), -6.2, 0.45, 0.4, 0.8, GREY_DARK);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) depthCharge(kit, s * 2.2, dk(12) + 0.3, 11.6 - k * 0.6, s);
      for (const dx of [-0.27, 0.27]) kit.box(0.05, 0.16, 1.9, VMAT.paint, GREY_DARK, s * 2.2 + dx, dk(12) + 0.1, 11.0);
      drum(kit, 0.09, 0.09, 0.1, 10, 0x14110f, s * 1.5, 0.45, L / 2 + 0.02, V(0, 0, 1));
      weep(kit, h, s, 0.6, L / 2 - 1.4, 0.5, 0x2b2623, 0.3);
      // Her rails: low, of wire, forward of the bridge and right aft.
      const line = (z0: number, z1: number) => Array.from({ length: 9 }, (_, i) => z0 + ((z1 - z0) * i) / 8).map((z) => V(s * (h.deckHalf(z) - 0.08), dk(z) - 0.08, z));
      wireRail(kit, line(-11, -0.6), 0.75, GREY, { spacing: 1.5, mid: 1 });
      if (s !== land) wireRail(kit, line(0.2, 12.2), 0.75, GREY, { spacing: 1.5, mid: 1 });
    }
    lifeFloat(kit, 0, top + 0.12, bz + 1.35, 1.0, 0.95);
  });
  // Her jack forward is not flown in harbour by day here; the ensign aft.
  navalEnsign(g, kit, dk(12.4), 12.4, 2.6, 1.8);
  // Life: the washing from the mast's yard to the ensign staff, rope fenders towards the crabbers, the brow onto the
  // crabber's deck and the board at its head.
  washing(kit, V(-0.3, my + 5.3, mz), V(-0.2, dk(12.4) + 2.3, 12.2));
  fenders(kit, h, land, [-6, -1, 4, 8]);
  brow(kit, land, land * (h.deckHalf(5) - 0.1), dk(5) + 0.1, 5, 1.8, 0.3);
  boardAt(near, kit, land, land * (h.deckHalf(3.6) - 0.15), dk(3.6), 3.6);
  // (airnavy) The lifebuoy hangs on the bridge's side: it hung in the air at the deck's edge, where there was no rail.
  lifebuoy(kit, land * 1.45, dk(bz) + 0.45, bz + 0.6, land);
  navalFittings(kit, h, L, dk, h.deckHalf, [-9, 1.0, 11.4], 'carvel', [2.6, 0.7]);
  const body = nearOnly(kit.build('patrol-183'), GEAR_M.p183);
  near.add(body);
  pennant(near, h, v.pennant ?? '', -L * 0.34, { width: 2, height: 1, drop: 0.75, colour: '#eceae2', font: '700 460px Arial, Helvetica, sans-serif' });
  const far = farShape(L, P183.beam, 1.3, [[-2.2, 4.2, 1.3, 3.8, 2.8, GREY], [0.6, 0.4, 1.3, P183.mastTop, 0.3, GREY], [5.5, 7.8, 1.3, 2.4, 4.6, GREY_DARK]]);
  g.add(lod(near, far, 'patrol-183-lod'));
  g.name = 'patrol-183';
  return g;
}

/**
 * A large submarine chaser of Project 122bis (the Kronshtadt class), 52.24 m by 6.55 m, 2.2 m draught: a long raised
 * forecastle to abaft the funnel, the 85 mm gun in its shield forward with the rocket launchers behind it, the bridge
 * in two tiers with the open bridge on top, a tripod mast with the radar, one raked funnel, the after deckhouse with
 * the two single 37 mm, the quarterdeck with the depth-charge rails and throwers.
 */
export function p122(v: FlotillaVessel, land: number): THREE.Group {
  const g = new THREE.Group();
  const near = new THREE.Group();
  const kit = new Kit();
  kit.flat = true;
  kit.paint = VMAT.matt;
  const L = P122.length;
  const h = hull(kit, {
    length: L, beam: P122.beam, freeboard: 1.75, draft: P122.draught, sheerBow: 1.7, sheerStern: 0.25, stemRake: 2.2, entry: 0.4, transom: 0.7, transomRake: -0.6, sternRise: 0.1,
    flare: 0.08, bulwark: 0.25, colours: { bottom: BOTTOM, boot: BOOT, topsides: GREY, deck: DECK, bulwarkInside: GREY }, bootTop: 0.3, stations: 44, sections: 12,
  });
  const dk = (z: number) => h.deck(z);
  // (airnavy) The forecastle deck over the main deck from the stem to abaft the funnel, one deck to her side: it was a
  // stair of boxes that began three metres abaft the stem.
  const FO = 1.05;
  const fz1 = 10.9;
  const fo = raisedDeck(kit, h, fz1, FO, GREY, DECK);
  const fy = (z: number) => dk(z) + FO;
  // The 85 mm gun in its open-backed shield, the rocket launchers abaft it.
  const gz = -15;
  kit.add(new THREE.CylinderGeometry(1.2, 1.3, 0.4, 20), VMAT.paint, GREY_DARK, place(0, fy(gz) + 0.2, gz));
  gunShield(kit, fy(gz), gz, GREY);
  const muzzle = V(0, fy(gz) + 1.75, gz - 6.2);
  kit.rod(V(0, fy(gz) + 1.5, gz - 1.6), muzzle, 0.08, VMAT.paint, GREY_DARK, 10);
  kit.drawing(() => shieldGear(kit, fy(gz), gz, GREY, muzzle));
  for (const s of [-1, 1]) {
    const rz = -11;
    kit.box(0.9, 0.5, 1.0, VMAT.paint, GREY_DARK, s * 1.3, fy(rz) + 0.35, rz);
    const tube = (r: number, c: number, k: number) => V(s * 1.3 + (c - 0.5) * 0.3, fy(rz) + 0.7 + r * 0.2 + 0.25 * k, rz + 0.4 - k);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) kit.rod(tube(r, c, 0), tube(r, c, 1), 0.07, VMAT.paint, GREY, 8);
    kit.drawing(() => {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
        kit.rod(tube(r, c, 1), tube(r, c, 1.004), 0.055, VMAT.paint, 0x070707, 8);
        kit.rod(tube(r, c, 0.93), tube(r, c, 1), 0.082, VMAT.paint, GREY_DARK, 8);
      }
      // The cheeks that carry the tubes, the frames between them, the elevating arc, the cable to the bridge.
      for (const e of [-1, 1]) {
        kit.box(0.05, 0.85, 0.6, VMAT.paint, GREY, s * 1.3 + e * 0.28, fy(rz) + 0.95, rz);
        kit.add(new THREE.TorusGeometry(0.3, 0.02, 4, 8, Math.PI).rotateY(Math.PI / 2), VMAT.paint, GREY_DARK, place(s * 1.3 + e * 0.31, fy(rz) + 0.75, rz));
      }
      for (const k of [0.25, 0.7]) kit.rod(tube(-0.5, 0.5, k), tube(2.6, 0.5, k), 0.03, VMAT.paint, GREY_DARK, 5);
      kit.rod(V(s * 1.3, fy(rz) + 0.12, rz + 0.5), V(s * 1.0, fy(-9.4) + 0.05, -9.4), 0.025, VMAT.paint, BLACK, 5);
      locker(kit, s * 2.05, fy(-9.9), -9.9, 0.45, 0.5, 1.1, GREY_DARK);
    });
  }
  // The bridge: the lower tier on the forecastle, the wheelhouse over it, the open bridge on top with its screen.
  const bz = -6;
  // (airnavy) The lower tier is cabins behind scuttles: a band of glass ran round it, as round a pleasure boat.
  const by = fy(bz);
  cabin(kit, { z: bz, y: by, length: 6.5, width: 4.6, height: 2.2, rFront: 0.6, rBack: 0.3, colour: GREY, windows: [1, 1], roof: { overhang: 0.15, thickness: 0.1, colour: GREY_DARK }, fit: (z) => h.deckHalf(z) - 0.2 });
  const t2 = by + 2.3;
  cabin(kit, { z: bz - 0.8, y: t2, length: 3.6, width: 3.4, height: 1.9, rFront: 0.9, rBack: 0.2, rake: 0.2, colour: GREY, windows: [0.45, 0.85], front: [0.4, 0.88], noBackWindows: true, roof: { overhang: 0.2, thickness: 0.1, colour: GREY_DARK } });
  const t3 = t2 + 2.0;
  kit.box(3.6, 0.9, 0.08, VMAT.paint, GREY, 0, t3 + 0.45, bz - 2.6);
  for (const s of [-1, 1]) kit.box(0.08, 0.9, 3.2, VMAT.paint, GREY, s * 1.8, t3 + 0.45, bz - 1.0);
  kit.box(3.6, 0.9, 0.08, VMAT.canvas, CANVAS, 0, t3 + 0.45, bz + 0.6);
  // The bridge wings' heavy machine guns, covered.
  for (const s of [-1, 1]) kit.box(0.5, 0.45, 1.1, VMAT.canvas, CANVAS, s * 2.0, t2 + 0.25, bz - 1.5);
  kit.drawing(() => {
    const wall = (z: number) => Math.min(2.3, h.deckHalf(z) - 0.2);
    houseScuttles(kit, wall(bz) + 0.005, by + 1.4, [bz - 1.7, bz - 0.7, bz + 1.9], 0.15);
    for (const s of [-1, 1]) {
      door(kit, s * (wall(bz + 0.7) - 0.01), by - 0.1, bz + 0.7, (s * Math.PI) / 2, GREY);
      deckLight(kit, s * (wall(bz) + 0.08), by + 2.05, bz + 0.15);
      // Handrail along the house, a ladder up to the wheelhouse's deck, the wings' rails with their canvas.
      kit.rod(V(s * (wall(bz) + 0.08), by + 1.0, bz - 2.3), V(s * (wall(bz) + 0.08), by + 1.0, bz + 0.2), 0.018, VMAT.paint, 0xb9bdbd, 5);
      ladder(kit, V(s * 1.5, by - 0.05, bz + 3.42), V(s * 1.5, t2 + 0.7, bz + 3.42), 0.46, GREY_DARK);
      const wing = [V(s * 2.3, t2, bz - 2.4), V(s * 2.32, t2, bz + 2.0), V(s * 2.2, t2, bz + 3.2), V(s * 1.8, t2, bz + 3.28)];
      wireRail(kit, wing, 0.95, GREY, { spacing: 1.2 });
      dodger(kit, V(s * 2.33, t2 + 0.12, bz - 2.4), V(s * 2.35, t2 + 0.12, bz + 0.4), 0.78, CANVAS);
      // The machine gun's pedestal under its cover, the cover's lashings.
      drum(kit, 0.13, 0.1, 0.4, 8, GREY_DARK, s * 2.0, t2 + 0.1, bz - 1.5);
      for (const dz of [-0.35, 0, 0.35]) kit.box(0.52, 0.47, 0.03, VMAT.paint, 0xb8ae8c, s * 2.0, t2 + 0.25, bz - 1.5 + dz);
      sidelightScreen(kit, s * 1.78, t2 + 1.2, bz - 1.1, s);
      signalLamp(kit, s * 1.5, t3, bz - 0.2, (s * Math.PI) / 2, 0.2, 0.95);
      // The wheelhouse's side windows framed, its sliding door.
      windowFrames(kit, s * 1.7, s, t2 + 0.86, t2 + 1.61, bz - 1.6, bz + 0.8, 0.62, GREY, 0.012);
      door(kit, s * 1.69, t2 - 0.18, bz + 0.35, (s * Math.PI) / 2, GREY, 1.62);
      kit.rod(V(s * 1.8, t3 + 0.92, bz - 2.6), V(s * 1.8, t3 + 0.92, bz + 0.6), 0.035, VMAT.paint, GREY_DARK, 5);
      for (const dz of [-1.9, -1.1, -0.3]) kit.box(0.06, 0.88, 0.05, VMAT.paint, GREY_DARK, s * 1.75, t3 + 0.44, bz + dz);
      // Repeater and pelorus on the bridge's wing.
      drum(kit, 0.09, 0.07, 0.95, 8, GREY_DARK, s * 1.25, t3 + 0.47, bz - 1.9);
      drum(kit, 0.15, 0.13, 0.12, 12, 0xb79a55, s * 1.25, t3 + 1.0, bz - 1.9);
    }
    // The wheelhouse's front: posts between its windows, a visor, two spinning clear-view screens.
    for (const x of [-0.8, -0.27, 0.27, 0.8]) kit.add(new THREE.BoxGeometry(0.08, 0.94, 0.06), VMAT.paint, GREY, place(x, t2 + 1.22, bz - 2.5, 0, 0.105));
    kit.box(2.4, 0.03, 0.3, VMAT.paint, GREY_DARK, 0, t2 + 1.74, bz - 2.62);
    for (const x of [-0.53, 0.53]) kit.add(new THREE.TorusGeometry(0.18, 0.02, 4, 14), VMAT.paint, 0xb9bdbd, place(x, t2 + 1.25, bz - 2.52, 0, 0.105));
    for (const x of [-1.5, -0.75, 0, 0.75, 1.5]) kit.box(0.05, 0.88, 0.06, VMAT.paint, GREY_DARK, x, t3 + 0.44, bz - 2.55);
    // The open bridge: the glass deflector, the chart table under its hood, the telegraph, voice pipes, the sight on
    // its pillar, the captain's stool, the rail abaft with its canvas (the solid's), the steps down.
    faces(kit, [[V(-1.8, t3 + 0.9, bz - 2.62), V(1.8, t3 + 0.9, bz - 2.62), V(1.74, t3 + 1.18, bz - 2.82), V(-1.74, t3 + 1.18, bz - 2.82)]], 0x6f8791, true);
    for (const x of [-1.78, -0.9, 0, 0.9, 1.78]) kit.rod(V(x, t3 + 0.86, bz - 2.6), V(x * 0.97, t3 + 1.19, bz - 2.83), 0.02, VMAT.paint, GREY_DARK, 4);
    kit.box(1.0, 0.9, 0.55, VMAT.paint, 0x4c5458, 0.55, t3 + 0.45, bz - 2.2);
    kit.box(1.06, 0.05, 0.62, VMAT.paint, CANVAS, 0.55, t3 + 0.93, bz - 2.2);
    drum(kit, 0.11, 0.09, 0.9, 8, 0xb79a55, -0.35, t3 + 0.45, bz - 2.1);
    drum(kit, 0.17, 0.17, 0.14, 14, 0xb79a55, -0.35, t3 + 0.98, bz - 2.1, V(1, 0, 0));
    for (const x of [-0.8, -0.95]) {
      kit.rod(V(x, t3, bz - 2.4), V(x, t3 + 0.95, bz - 2.4), 0.03, VMAT.paint, 0xb79a55, 6);
      drum(kit, 0.03, 0.08, 0.1, 8, 0xb79a55, x, t3 + 1.0, bz - 2.36, V(0, 1, 0.8));
    }
    drum(kit, 0.12, 0.1, 1.05, 8, GREY_DARK, 0, t3 + 0.52, bz - 0.9);
    kit.rod(V(-0.55, t3 + 1.16, bz - 0.9), V(0.55, t3 + 1.16, bz - 0.9), 0.07, VMAT.paint, GREY, 10);
    for (const x of [-0.55, 0.55]) drum(kit, 0.1, 0.1, 0.12, 10, BLACK, x, t3 + 1.16, bz - 0.96, V(0, 0, 1));
    drum(kit, 0.18, 0.18, 0.05, 10, 0x3b2f26, -1.2, t3 + 0.72, bz - 1.4);
    drum(kit, 0.03, 0.03, 0.7, 6, GREY_DARK, -1.2, t3 + 0.35, bz - 1.4);
    door(kit, 0.6, by - 0.1, bz + 3.24, 0, GREY);
    door(kit, -0.7, t2 - 0.18, bz + 1.0, 0, GREY, 1.6);
    houseScuttles(kit, 1.705, t2 + 0.45, [bz - 2.1], 0.1);
  });
  // The tripod mast abaft the bridge, its radar on a platform, a yard, a lamp.
  const mz = -1.5;
  const my = fy(mz);
  kit.rod(V(0, my, mz), V(0, P122.mastTop, mz), 0.15, VMAT.paint, GREY, 10);
  for (const s of [-1, 1]) kit.rod(V(s * 1.6, my, mz + 1.6), V(0, my + 8, mz), 0.08, VMAT.paint, GREY, 7);
  kit.box(1.4, 0.08, 1.4, VMAT.paint, GREY_DARK, 0, my + 8.1, mz);
  kit.box(2.2, 0.12, 0.15, VMAT.paint, 0xb8bcbc, 0, my + 8.5, mz - 0.2);
  kit.box(3.2, 0.08, 0.08, VMAT.paint, GREY, 0, my + 10.3, mz);
  kit.add(new THREE.SphereGeometry(0.12, 8, 6), VMAT.paint, 0xeeeee0, place(0, P122.mastTop, mz));
  for (const s of [-1, 1]) kit.rod(V(s * 1.5, my + 10.3, mz), V(s * 1.6, fy(7), 7), 0.008, VMAT.paint, BLACK, 3);
  kit.drawing(() => {
    // The radar: a bowed lattice before its horn, on a turning pedestal; the platform's rail; the small dish above it.
    drum(kit, 0.24, 0.2, 0.36, 10, GREY_DARK, 0, my + 8.3, mz - 0.2);
    latticeAerial(kit, 0, my + 8.56, mz - 0.18, 2.2, 0.62);
    const q = 0.68;
    wireRail(kit, [V(-q, my + 8.14, mz + q), V(-q, my + 8.14, mz - q), V(q, my + 8.14, mz - q), V(q, my + 8.14, mz + q)], 0.32, GREY_DARK, { spacing: 1.36, mid: 0 });
    for (const s of [-1, 1]) for (const e of [-1, 1]) kit.rod(V(0, my + 7.3, mz), V(s * 0.6, my + 8.05, mz + e * 0.6), 0.03, VMAT.paint, GREY_DARK, 4);
    for (let y = 0.4; y < 7.9; y += 0.36) kit.rod(V(-0.24, my + y, mz + 0.12), V(0.24, my + y, mz + 0.12), 0.014, VMAT.paint, GREY_DARK, 4);
    // Braces between the tripod's legs, the yard's footropes and its lifts, lights on their brackets, the whips.
    for (const k of [0.35, 0.65]) kit.rod(V(-1.6 * (1 - k), my + 8 * k, mz + 1.6 * (1 - k)), V(1.6 * (1 - k), my + 8 * k, mz + 1.6 * (1 - k)), 0.035, VMAT.paint, GREY, 5);
    for (const s of [-1, 1]) {
      kit.rod(V(s * 1.5, my + 10.3, mz), V(0, my + 11.4, mz), 0.01, VMAT.paint, BLACK, 3);
      for (const x of [0.6, 1.05, 1.45]) halyard(kit, V(s * x, my + 10.26, mz), V(s * (1.5 + 0.3 * x), t2 + 0.95, bz + 3.1));
      kit.rod(V(s * 1.58, my + 10.3, mz), V(s * 1.58, my + 12.1, mz), 0.012, VMAT.paint, 0xd8d8d0, 4);
      kit.box(0.16, 0.2, 0.16, VMAT.paint, 0x2b2d30, s * 0.42, my + 10.5, mz);
      stays(kit, V(0, my + 9.8, mz), [V(s * 2.6, fy(4.2) + 0.02, 4.2)], 0x2b2d30, 0.014);
    }
    for (const y of [my + 6.2, my + 9.4]) {
      kit.box(0.34, 0.03, 0.26, VMAT.paint, GREY_DARK, 0, y, mz - 0.26);
      deckLight(kit, 0, y + 0.14, mz - 0.3);
    }
    kit.box(0.5, 0.05, 0.05, VMAT.paint, GREY, 0, my + 11.4, mz);
    for (const x of [-0.24, 0.24]) kit.rod(V(x, my + 11.2, mz), V(x, my + 11.75, mz), 0.02, VMAT.paint, 0xd8d8d0, 5);
    // The main aerial: two wires from the mast to the after deckhouse's stub, on their spreaders and insulators.
    for (const x of [-0.5, 0.5]) {
      kit.rod(V(x, my + 11.0, mz), V(x, dk(14.5) + 4.7, 17.4), 0.008, VMAT.paint, BLACK, 3);
      for (const k of [0.04, 0.95]) drum(kit, 0.035, 0.035, 0.16, 6, 0xe4e0d4, x, my + 11.0 + (dk(14.5) + 4.7 - my - 11.0) * k, mz + 18.9 * k, V(0, -0.35, 1));
    }
    kit.rod(V(-0.55, my + 11.0, mz), V(0.55, my + 11.0, mz), 0.02, VMAT.paint, GREY, 4);
    kit.rod(V(0, dk(14.5) + 2.2, 17.4), V(0, dk(14.5) + 4.75, 17.4), 0.045, VMAT.paint, GREY, 6);
    kit.rod(V(-0.55, dk(14.5) + 4.7, 17.4), V(0.55, dk(14.5) + 4.7, 17.4), 0.02, VMAT.paint, GREY, 4);
  });
  // The funnel: raked, oval, a black top.
  const fnz = 3.5;
  const rake = (8 * Math.PI) / 180;
  const fun = (y: number, dz = 0) => V(0, fy(fnz) + y, fnz + 0.3 + (y - 2.1) * Math.tan(rake) + dz);
  const funnel = (r0: number, r1: number, l: number, y: number, c: number, open = false) => kit.add(new THREE.CylinderGeometry(r1, r0, l, 24, 1, open).scale(1, 1, 1.5), VMAT.paint, c, place(0, fun(y).y, fun(y).z, 0, rake));
  funnel(0.95, 0.85, 4.2, 2.1, GREY);
  funnel(0.86, 0.86, 0.6, 4.15, BLACK);
  kit.drawing(() => {
    // Its cowl's lip and the dark of the uptake, the hoops, the casing at its foot, rungs, the steam pipe and whistle.
    funnel(0.9, 0.9, 0.07, 4.42, 0x101112);
    funnel(0.76, 0.76, 0.02, 4.46, 0x050505);
    for (const y of [0.9, 1.9, 2.9, 3.8]) funnel(0.965 - y * 0.0238, 0.965 - y * 0.0238, 0.05, y, GREY_DARK, true);
    kit.box(2.3, 0.28, 3.2, VMAT.paint, GREY_DARK, 0, fy(fnz) + 0.14, fnz);
    for (let y = 0.5; y < 4.0; y += 0.36) kit.rod(fun(y, 1.44 - y * 0.036).setX(-0.18), fun(y, 1.44 - y * 0.036).setX(0.18), 0.014, VMAT.paint, GUNMETAL, 4);
    for (const s of [-1, 1]) {
      kit.rod(fun(0.2, -1.42).setX(s * 0.24), fun(4.5, -1.32).setX(s * 0.24), 0.05, VMAT.paint, GREY_DARK, 6);
      stays(kit, fun(3.8).setX(s * 0.84), [V(s * 2.7, fy(1.2), 1.2), V(s * 2.7, fy(6.6), 6.6)], 0x2b2d30, 0.012);
      ventilator(kit, s * 1.45, fy(1.3), 1.3, 1.1, 0.17, GREY, Math.PI);
      ventilator(kit, s * 1.2, fy(6.2), 6.2, 0.7, 0.14, GREY);
    }
    kit.rod(fun(3.1, -1.5), fun(3.1, -1.9), 0.03, VMAT.paint, 0xb79a55, 5);
    drum(kit, 0.07, 0.07, 0.3, 8, 0xb79a55, 0, fun(3.25).y, fun(3.1, -1.9).z);
    horn(kit, 0, fun(3.62).y, fun(3.1, -1.75).z, 0xb79a55);
  });
  // The ship's boat on chocks beside the funnel, under its cover.
  const bx = -land * 1.95;
  shipsBoat(kit, bx, fy(3) + 0.1, 3, 4.6, 1.5, 0.75, WHITE, CANVAS);
  kit.drawing(() => {
    boatGear(kit, bx, fy(3) + 0.1, 3, 4.6, 1.5, 0.75);
    // Her two davits, their heads swung in over her, the falls.
    for (const z of [1.4, 4.6]) {
      const x = -land * 2.85;
      kit.rod(V(x, fy(z) - 0.05, z), V(x, fy(z) + 1.9, z), 0.055, VMAT.paint, GREY, 7);
      kit.rod(V(x, fy(z) + 1.88, z), V(x + land * 0.35, fy(z) + 2.25, z), 0.05, VMAT.paint, GREY, 7);
      kit.rod(V(x + land * 0.35, fy(z) + 2.25, z), V(x + land * 0.85, fy(z) + 2.28, z), 0.045, VMAT.paint, GREY, 7);
      for (const d of [-0.04, 0.04]) kit.rod(V(x + land * 0.85, fy(z) + 2.25, z + d), V(x + land * 0.88, fy(z) + 1.1, z + d), 0.01, VMAT.paint, 0xb59a68, 3);
      kit.box(0.08, 0.16, 0.1, VMAT.paint, 0x5a4632, x + land * 0.86, fy(z) + 1.12, z);
    }
    // Two Carley floats on their racks the other side, the engine room's skylight and hatch between.
    for (const z of [2.2, 4.4]) lifeFloat(kit, land * 2.15, fy(z) + 0.5, z, 1.1, 1.9, 0, land * 0.35);
    for (const z of [2.2, 4.4]) for (const e of [-0.6, 0.6]) kit.rod(V(land * 2.55, fy(z) - 0.05, z + e), V(land * 1.75, fy(z) + 0.65, z + e), 0.03, VMAT.paint, GREY_DARK, 5);
    hatch(kit, 0, fy(7.7), 7.7, 1.2, 1.0, GREY, 0.45);
    for (const s of [-1, 1]) locker(kit, s * 2.1, fy(7.8), 7.8, 0.6, 0.6, 1.2, GREY_DARK);
  });
  // The after deckhouse on the main deck, a 37 mm on it and one on the quarterdeck, the stovepipe.
  const az = 14.5;
  const ay = dk(az);
  cabin(kit, { z: az, y: ay, length: 7, width: 3.8, height: 2.1, rFront: 0.3, rBack: 0.3, colour: GREY, windows: [1, 1], noBackWindows: true, roof: { overhang: 0.1, thickness: 0.1, colour: GREY_DARK } });
  smallGun(kit, ay + 2.2, az + 1.2, { twin: false, barrel: 2.6, dir: 1 });
  smallGun(kit, dk(20.5), 20.5, { twin: false, barrel: 2.6, dir: 1 });
  stovepipe(kit, land * 1.2, ay + 2.2, az - 2.5);
  kit.drawing(() => {
    houseScuttles(kit, 1.905, ay + 1.35, [az - 2.4, az - 1.4, az + 1.0, az + 2.3], 0.15);
    const ry = ay + 2.2;
    for (const s of [-1, 1]) {
      door(kit, s * 1.89, ay - 0.15, az - 0.2, (s * Math.PI) / 2, GREY);
      deckLight(kit, s * 1.98, ay + 1.95, az - 0.2);
      wireRail(kit, [V(s * 1.9, ry, az - 3.4), V(s * 1.9, ry, az + 3.4), V(s * 0.6, ry, az + 3.45)], 0.9, GREY, { spacing: 1.35 });
      lifeFloat(kit, s * 1.35, ry + 0.16, az - 1.4, 0.95, 1.6);
      // The forecastle's break: a ladder up each side.
      ladder(kit, V(s * 2.4, dk(fz1), fz1 + 0.12), V(s * 2.4, fy(fz1) + 0.55, fz1 + 0.12), 0.42, GREY_DARK);
    }
    ladder(kit, V(-0.9, ay - 0.05, az + 3.6), V(-0.9, ry + 0.6, az + 3.6), 0.44, GREY_DARK);
    locker(kit, 0.95, ry, az - 0.7, 0.5, 0.45, 0.9, GREY_DARK);
    locker(kit, 1.4, dk(19.2), 19.2, 0.5, 0.45, 0.9, GREY_DARK);
    ventilator(kit, -0.7, ry, az - 2.6, 0.6, 0.13, GREY);
    // The searchlight on the deckhouse's fore end.
    signalLamp(kit, 0.1, ry, az - 2.7, 0, 0.26, 0.8);
  });
  // The depth-charge rails at the stern and the throwers on the quarterdeck.
  for (const s of [-1, 1]) {
    kit.box(0.6, 0.5, 3.6, VMAT.paint, GREY_DARK, s * 2.1, dk(23.6) + 0.25, 23.6);
    for (let k = 0; k < 5; k++) kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 12).rotateZ(Math.PI / 2), VMAT.paint, BLACK, place(s * 2.1, dk(23.6) + 0.72, 22.2 + k * 0.7));
    kit.rod(V(s * 2.4, dk(19) + 0.1, 19), V(s * 2.6, dk(19) + 0.9, 19.3), 0.14, VMAT.paint, GREY_DARK, 8);
    kit.drawing(() => {
      for (let k = 0; k < 5; k++) depthCharge(kit, s * 2.1, dk(23.6) + 0.72, 22.2 + k * 0.7, s);
      chargeRack(kit, s * 2.1, dk(23.6) + 0.5, 21.85, 25.4, GREY_DARK);
      // The thrower's bed and chamber, its stalk with a charge on the tray, two more in the rack beside it.
      kit.box(0.6, 0.12, 0.8, VMAT.paint, GREY_DARK, s * 2.35, dk(19) + 0.02, 19.05);
      drum(kit, 0.2, 0.2, 0.12, 10, GREY, s * 2.42, dk(19) + 0.18, 19.03, V(s * 0.2, 0.8, 0.3));
      kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.46, 12).rotateX(Math.PI / 2), VMAT.paint, BLACK, place(s * 2.64, dk(19) + 1.08, 19.36));
      for (const k of [0, 1]) kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.46, 12), VMAT.paint, BLACK, place(s * 2.45, dk(18) + 0.2, 17.9 - k * 0.5));
      // Mines' rails run out over the stern between the racks.
      kit.box(0.07, 0.06, 6.4, VMAT.paint, 0x3c3f41, s * 0.6, dk(22.4) + 0.0, 22.4);
    });
  }
  kit.drawing(() => {
    // Her rails: along the forecastle to the stem, and round the quarterdeck.
    const line = (z0: number, z1: number, n: number, s: number, half: (z: number) => number, y: (z: number) => number) => Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * i) / n).map((z) => V(s * Math.max(0.05, half(z) - 0.09), y(z), z));
    for (const s of [-1, 1]) {
      wireRail(kit, line(-L / 2 + 0.35, fz1 - 0.1, 19, s, fo.half, fo.y), 0.95, GREY);
      wireRail(kit, line(fz1 + 0.6, L / 2 - 0.5, 9, s, h.deckHalf, (z) => dk(z) - 0.1), 0.95, GREY);
      hawseAnchor(kit, h, s, h.sheer(-22.6) - 0.55, -22.6, 0.75);
      chain(kit, V(s * 0.95, fo.y(-22) + 0.09, -22), V(s * 0.42, fo.y(-20) + 0.1, -20));
      drum(kit, 0.16, 0.16, 0.06, 10, BLACK, s * 0.42, fo.y(-19.7) + 0.06, -19.7);
      drum(kit, 0.17, 0.17, 0.05, 10, BLACK, s * 0.98, fo.y(-22.1) + 0.06, -22.1);
      ventilator(kit, s * 1.35, fy(-18.4) - 0.04, -18.4, 0.55, 0.12, GREY);
      coil(kit, s * 1.0, fo.y(-19), -19, 0.3);
      // The breakwater before the gun: two plates set to a point, their brackets.
      faces(kit, [[V(0, fo.y(-18.2), -18.2), V(s * 2.0, fo.y(-17.4), -17.4), V(s * 2.0, fo.y(-17.4) + 0.45, -17.55), V(0, fo.y(-18.2) + 0.5, -18.35)]], GREY, true);
      for (const k of [0.3, 0.65, 0.95]) kit.rod(V(s * 2.0 * k, fo.y(-17.8) + 0.42, -18.3 + 0.8 * k), V(s * 2.0 * k, fo.y(-17.6), -17.7 + 0.8 * k), 0.025, VMAT.paint, GREY_DARK, 4);
      // The cable's own rust down her bow, and a fairlead at the stem.
      weep(kit, h, s, h.sheer(-24.4) - 0.15, -24.4, 0.9, 0x6d4a34, 0.05);
      fairlead(kit, s * 0.35, fo.y(-25.2), -25.2, GREY_DARK, s * 0.25, 0.4);
    }
    capstan(kit, 0, fo.y(-20.6) + 0.04, -20.6, 0.3);
    hatch(kit, 0, fo.y(-23.4) + 0.03, -23.4, 0.7, 0.7, GREY, 0.25);
    hatch(kit, 0, dk(21.9) - 0.03, 21.9, 0.8, 0.8, GREY, 0.3);
    // The lower deck's scuttles along her side, forward and aft.
    shellScuttles(kit, h, (z) => h.sheer(z) - 0.62, [-15.6, -13.4, -11.2, -9, -4.4, 11, 13.2, 15.4, 17.6], 0.12);
  });
  navalEnsign(g, kit, dk(25.4), 25.4, 3.2, 2.6);
  // The jackstaff at the stem.
  const jz = -L / 2 + 0.9;
  kit.rod(V(0, fo.y(jz), jz), V(0, fo.y(jz) + 2.0, jz), 0.035, VMAT.paint, WHITE, 6);
  // Life: washing from the after deckhouse to the ensign staff, fenders, the brow and the board.
  washing(kit, V(-land * 1.4, dk(az) + 3.2, az + 3), V(-land * 0.3, dk(25.4) + 2.6, 25.2));
  fenders(kit, h, land, [-14, -6, 2, 10, 18]);
  // (No brow: her deck is under the jetty's at low water and over it at high; her ladder is the jetty's.)
  // (airnavy) The board stands on the forecastle's edge: its foot was inside the deck.
  boardAt(near, kit, land, land * (fo.half(9.6) - 0.15), fo.y(9.6), 9.6);
  for (const s of [-1, 1]) lifebuoy(kit, s * (h.deckHalf(12) - 0.05), dk(12) + 0.9, 12, s);
  navalFittings(kit, h, L, (z) => (z < fz1 ? fo.y(z) + 0.02 : dk(z) - 0.03), (z) => (z < fz1 ? fo.half(z) : h.deckHalf(z)), [-21.4, 9, 24], 'plating', [3.4, 1.2]);
  const body = nearOnly(kit.build('patrol-122'), GEAR_M.p122);
  near.add(body);
  pennant(near, h, v.pennant ?? '', -L * 0.36, { width: 3.2, height: 1.3, drop: 1.1, colour: '#eceae2', font: '700 380px Arial, Helvetica, sans-serif' });
  const far = farShape(L, P122.beam, 1.75, [
    [-14, 34, 1.75, 2.8, 5.2, GREY], [-6, 6.5, 2.8, 7.1, 4.4, GREY], [-1.5, 0.5, 2.8, P122.mastTop, 0.4, GREY], [3.8, 2.4, 2.8, 7.4, 1.7, GREY], [14.5, 7, 1.75, 3.9, 3.8, GREY],
  ]);
  g.add(lod(near, far, 'patrol-122-lod'));
  g.name = 'patrol-122';
  return g;
}

/** The fleet's three crabbers' paints (fleet1967.ts MAKERS): topsides, wheelhouse. */
const CRABBER_PAINTS: readonly [number, number][] = [
  [0x2f4a6b, 0xeeece4],
  [0x7a2424, 0xeeece4],
  [0x3b5d3a, 0xd8c9a0],
];

/**
 * A crabber lying alongside: the moored fleet's own model (built 10 m long, scaled to her), with more pots or a heap
 * of net, fenders between her and her neighbour, and her far shape.
 */
export function crabberAlongside(v: FlotillaVessel): THREE.Group {
  const g = new THREE.Group();
  const [top, house] = CRABBER_PAINTS[v.paint ?? 0]!;
  const near = new THREE.Group();
  const k = v.length / 10;
  // Her deck's load, in the fleet's crabber's own frame (built 10 m long, scaled to hers) and in her own kit.
  const m = crabber(top, house, (kit) => {
    // Her deck (the fleet's crabber: 1.0 m of freeboard less a 0.3 m bulwark).
    const dy = 0.72;
    if (v.deck === 'pots') {
      // Pots stacked forward of the wheelhouse, three high: willow and tarred netting, a dark heap.
      for (let i = 0; i < 6; i++) kit.box(0.65, 0.5, 0.65, VMAT.paint, i % 2 ? 0x5a4a35 : 0x4a3d2c, ((i % 3) - 1) * 0.7, dy + 0.6 + Math.floor(i / 3) * 0.5, -0.5);
    } else if (v.deck === 'nets') {
      kit.add(new THREE.SphereGeometry(0.9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1.3), VMAT.canvas, 0x5d6b52, place(0, dy + 0.1, -0.6));
    }
    for (const s of [-1, 1]) for (const z of [-2.5, 1.5]) kit.add(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 6), VMAT.paint, 0x2b2b2b, place(s * 1.85, dy - 0.35, z));
  }, true);
  m.scale.setScalar(k);
  near.add(m);
  const farMesh = new THREE.Mesh(farGeometry(crabberFar(top, house)), VMAT.paint);
  farMesh.scale.setScalar(k);
  g.add(lod(near, farMesh, 'crabber-lod'));
  g.name = 'crabber-alongside';
  return g;
}

/** The model of a vessel of the groups (Lying1967 places it). `land`: the side the wall or the crabbers are on. */
export function flotillaModel(v: FlotillaVessel, land: number): THREE.Group {
  if (v.kind === 'patrol-122') return p122(v, land);
  if (v.kind === 'patrol-183') return p183(v, land);
  return crabberAlongside(v);
}
