import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, lifebuoy, place, rail, type Hull } from '../vessels';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ensign, lettering } from '../traffic';
import { nameStrip } from './ferries1967';
import { crabber, crabberFar, farGeometry } from './fleet1967';
import { P122, P183, type FlotillaVessel } from '../../gull/game/flotilla';
import { fitOut, shade } from './fitOut';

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

/** Beyond this (m) each vessel is drawn plain. */
export const FLOTILLA_FAR_M = 350;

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
    g.font = `700 ${Math.round(hh * 0.8)}px Arial, Helvetica, sans-serif`;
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
  kit.add(new THREE.CylinderGeometry(0.85, 0.9, 0.55, 14), VMAT.paint, GREY, place(0, y + 0.27, z));
  if (o.covered) {
    // Under canvas: a lashed hump over the cradle and the barrels, a tail where the barrels are.
    kit.add(new THREE.SphereGeometry(0.75, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 1.2), VMAT.canvas, CANVAS, place(0, y + 0.55, z));
    kit.box(0.5, 0.35, o.barrel * 0.8, VMAT.canvas, CANVAS, 0, y + 0.95, z + o.dir * (0.9 + o.barrel * 0.4));
    for (const dz of [-0.4, 0.4]) kit.rod(V(-0.8, y + 0.55, z + dz), V(0.8, y + 0.55, z + dz), 0.02, VMAT.paint, 0x2b2b2b, 4);
    return;
  }
  kit.box(1.0, 0.55, 0.9, VMAT.paint, GREY_DARK, 0, y + 0.85, z);
  for (const x of o.twin ? [-0.22, 0.22] : [0]) kit.rod(V(x, y + 1.0, z), V(x, y + 1.0 + o.barrel * 0.05, z + o.dir * o.barrel), 0.045, VMAT.paint, 0x3a3e40, 6);
  kit.box(0.08, 0.6, 0.6, VMAT.paint, GREY_DARK, 0.65, y + 0.8, z);
}

/** Rope fenders along her side towards the crabbers, and her lines to them. */
function fenders(kit: Kit, h: Hull, side: number, zs: number[]): void {
  for (const z of zs) kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.8, 8), VMAT.paint, 0x8a7a5a, place(side * (h.half(z) + 0.2), h.sheer(z) - 0.7, z));
}

/** The gangway: a brow from her rail down to the crabber outside (`span` m across, `drop` m down), with a hand rope. */
function brow(kit: Kit, side: number, x0: number, y0: number, z: number, span: number, drop: number): void {
  const a = V(x0, y0, z);
  const b = V(x0 + side * span, y0 - drop, z);
  kit.add(new THREE.BoxGeometry(span + 0.4, 0.06, 0.2), VMAT.paint, 0x8a7a5a, place((a.x + b.x) / 2, (a.y + b.y) / 2, z, 0, 0, side * Math.atan2(-drop, span)));
  // One hand rope, over the plank's after edge (narrow, so that the measured shape leaves the brow out).
  kit.rod(V(a.x, a.y + 0.85, z + 0.05), V(b.x, b.y + 0.85, z + 0.05), 0.012, VMAT.paint, 0xd8d4c6, 3);
}

/** The board at the gangway on her rail, facing the crabbers (side), and the stovepipe and washing: life aboard. */
function boardAt(g: THREE.Group, kit: Kit, side: number, x: number, y: number, z: number): void {
  const B = GANGWAY_BOARD;
  kit.box(0.04, B.h + 0.06, B.w + 0.06, VMAT.paint, GREY_DARK, x, y + 0.5 + B.h / 2, z);
  const face = boardFace();
  if (face) {
    face.position.set(x + side * 0.025, y + 0.5 + B.h / 2, z);
    face.rotation.y = (side * Math.PI) / 2;
    g.add(face);
  }
}

/** Her pennant number on both bows, as `nameOnHull` paints a name, but one mesh and one texture for both sides. */
function pennant(g: THREE.Group, h: Hull, text: string, z: number, o: { width: number; height: number; drop: number; colour: string; font: string }): void {
  const m = lettering(text, o.width, o.height, o.colour, o.font);
  if (!m) return;
  m.geometry.dispose();
  m.geometry = mergeGeometries([nameStrip(h, z, o.width, o.height, o.drop, -1), nameStrip(h, z, o.width, o.height, o.drop, 1)], false) ?? m.geometry;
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
  }
}

/** A stovepipe with its cowl: the galley's kettle, going. */
function stovepipe(kit: Kit, x: number, y: number, z: number): void {
  kit.rod(V(x, y, z), V(x, y + 1.1, z), 0.07, VMAT.paint, BLACK, 6);
  kit.add(new THREE.ConeGeometry(0.16, 0.18, 8), VMAT.paint, BLACK, place(x, y + 1.2, z));
}

/**
 * Gull Britannia: (craft) a warship's deck fittings, drawing only: her rubbing strake and the seams of her plating
 * (fitOut), pairs of bollards and fairleads along each side at `zs`, an anchor in each hawse, the cable to its pipe.
 */
function navalFittings(kit: Kit, h: Hull, L: number, deckAt: (z: number) => number, zs: number[], seams: 'carvel' | 'plating'): void {
  fitOut(kit, h, { L, topsides: GREY, strake: shade(GREY, 0.7), seams, cleats: false });
  kit.drawing(() => {
    for (const z of zs) {
      for (const s of [-1, 1]) {
        const x = s * Math.max(0.3, h.deckHalf(z) - 0.45);
        const y = deckAt(z);
        kit.box(0.34, 0.06, 0.75, VMAT.paint, GREY_DARK, x, y + 0.03, z);
        for (const dz of [-0.2, 0.2]) {
          kit.add(new THREE.CylinderGeometry(0.1, 0.11, 0.32, 8), VMAT.paint, BLACK, place(x, y + 0.19, z + dz));
          kit.add(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 8), VMAT.paint, BLACK, place(x, y + 0.36, z + dz));
        }
      }
    }
    // The anchors in their hawses on the bows, the cable over the deck to the navel pipe.
    const az = -L / 2 + L * 0.07;
    for (const s of [-1, 1]) {
      const x = s * (h.half(az) + 0.04);
      const y = h.sheer(az) - 0.55;
      kit.add(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10).rotateZ(Math.PI / 2), VMAT.paint, BLACK, place(x, y, az));
      kit.box(0.08, 0.5, 0.12, VMAT.paint, BLACK, x + s * 0.02, y - 0.3, az + 0.05);
      kit.box(0.09, 0.12, 0.55, VMAT.paint, BLACK, x + s * 0.02, y - 0.55, az + 0.05);
      const dz = az + 2.2;
      kit.rod(V(s * 0.7 * h.deckHalf(az + 0.5), deckAt(az + 0.5) + 0.04, az + 0.5), V(s * 0.35, deckAt(dz) + 0.04, dz), 0.05, VMAT.paint, 0x2b2b2b, 5);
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
    deadrise: 0.28, chine: true, flare: 0.06, bulwark: 0.12, colours: { bottom: BOTTOM, boot: BOOT, topsides: GREY, deck: DECK, bulwarkInside: GREY }, bootTop: 0.18, stations: 26, sections: 10,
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
  rail(kit, [V(-1.2, top, bz + 0.7), V(1.2, top, bz + 0.7)], 0.8, { spacing: 0.8, colour: GREY });
  // The mast abaft the bridge: a short tripod, the radar's dome on its platform, a yard, a lamp.
  const mz = 0.6;
  const my = dk(mz);
  kit.rod(V(0, my, mz), V(0, P183.mastTop, mz), 0.1, VMAT.paint, GREY, 6);
  for (const s of [-1, 1]) kit.rod(V(s * 0.9, my, mz + 0.8), V(0, my + 3.6, mz), 0.05, VMAT.paint, GREY, 4);
  kit.box(0.9, 0.08, 0.9, VMAT.paint, GREY_DARK, 0, my + 3.7, mz);
  kit.add(new THREE.CylinderGeometry(0.35, 0.4, 0.45, 12), VMAT.paint, 0xb8bcbc, place(0, my + 4.0, mz));
  kit.box(1.8, 0.07, 0.07, VMAT.paint, GREY, 0, my + 5.4, mz);
  kit.add(new THREE.SphereGeometry(0.1, 6, 4), VMAT.paint, 0xeeeee0, place(0, P183.mastTop, mz));
  for (const s of [-1, 1]) kit.rod(V(s * 0.9, my + 5.4, mz), V(s * 2.2, dk(mz + 3), mz + 3), 0.008, VMAT.paint, BLACK, 3);
  // The two tubes on the side decks, their mouths forward and splayed out a little.
  for (const s of [-1, 1]) {
    const z0 = 1.8;
    const z1 = 9.6;
    kit.rod(V(s * 1.9, dk(z0) + 0.55, z0), V(s * 2.1, dk(z1) + 0.55, z1), 0.34, VMAT.paint, GREY, 12);
    kit.add(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 12).rotateX(Math.PI / 2), VMAT.paint, GREY_DARK, place(s * 1.9, dk(z0) + 0.55, z0));
    for (const z of [3.2, 8.2]) kit.box(0.6, 0.35, 0.3, VMAT.paint, GREY_DARK, s * 2.0, dk(z) + 0.17, z);
  }
  // The engine room's hatch and skylights between the tubes, the after twin 25 mm, the depth charges at the stern.
  kit.box(1.6, 0.4, 5.5, VMAT.paint, GREY_DARK, 0, dk(5.5) + 0.2, 5.5);
  stovepipe(kit, 0.5, dk(3.2) + 0.4, 3.2);
  smallGun(kit, dk(10.6), 10.6, { twin: true, barrel: 2.1, dir: 1 });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) kit.add(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 10).rotateZ(Math.PI / 2), VMAT.paint, BLACK, place(s * 2.2, dk(12) + 0.3, 11.6 - k * 0.6));
  // Her jack forward is not flown in harbour by day here; the ensign aft.
  navalEnsign(g, kit, dk(12.4), 12.4, 2.6, 1.8);
  // Life: the washing from the mast's yard to the ensign staff, rope fenders towards the crabbers, the brow onto the
  // crabber's deck and the board at its head.
  washing(kit, V(-0.3, my + 5.3, mz), V(-0.2, dk(12.4) + 2.3, 12.2));
  fenders(kit, h, land, [-6, -1, 4, 8]);
  brow(kit, land, land * (h.deckHalf(5) - 0.1), dk(5) + 0.1, 5, 1.8, 0.3);
  boardAt(near, kit, land, land * (h.deckHalf(3.6) - 0.15), dk(3.6), 3.6);
  lifebuoy(kit, land * (h.deckHalf(-4.5) - 0.05), dk(-4.5) + 0.7, -4.5, land);
  navalFittings(kit, h, L, dk, [-10.2, 1.4, 11.4], 'carvel');
  const body = kit.build('patrol-183');
  near.add(body);
  pennant(near, h, v.pennant ?? '', -L * 0.34, { width: 1.6, height: 0.8, drop: 0.55, colour: '#eceae2', font: '700 220px Arial, Helvetica, sans-serif' });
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
    flare: 0.08, bulwark: 0.25, colours: { bottom: BOTTOM, boot: BOOT, topsides: GREY, deck: DECK, bulwarkInside: GREY }, bootTop: 0.3, stations: 34, sections: 12,
  });
  const dk = (z: number) => h.deck(z);
  // The forecastle deck over the main deck from the stem to abaft the funnel: slices following the deck's edge.
  const FO = 1.05;
  const fz0 = -L / 2 + 3;
  const fz1 = 9;
  for (let z = fz0; z < fz1; z += 2) {
    const zm = z + 1;
    const w = Math.max(0.4, 2 * Math.min(h.deckHalf(z), h.deckHalf(z + 2)) - 0.1);
    kit.box(w, FO, 2.02, VMAT.paint, GREY, 0, dk(zm) + FO / 2, zm);
  }
  const fy = (z: number) => dk(z) + FO;
  rail(kit, h.sheerLine(1, 0.1, 0.06, 0.5).map((p) => V(p.x, fy(p.z), p.z)), 0.9, { spacing: 1.6, colour: GREY });
  rail(kit, h.sheerLine(-1, 0.1, 0.06, 0.5).map((p) => V(p.x, fy(p.z), p.z)), 0.9, { spacing: 1.6, colour: GREY });
  // The 85 mm gun in its open-backed shield, the rocket launchers abaft it.
  const gz = -15;
  kit.add(new THREE.CylinderGeometry(1.2, 1.3, 0.4, 16), VMAT.paint, GREY_DARK, place(0, fy(gz) + 0.2, gz));
  kit.box(2.2, 1.6, 2.2, VMAT.paint, GREY, 0, fy(gz) + 1.2, gz + 0.1);
  kit.box(1.8, 0.9, 0.9, VMAT.paint, GREY, 0, fy(gz) + 1.55, gz - 1.3);
  kit.rod(V(0, fy(gz) + 1.5, gz - 1.6), V(0, fy(gz) + 1.75, gz - 6.2), 0.08, VMAT.paint, GREY_DARK, 8);
  for (const s of [-1, 1]) {
    const rz = -11;
    kit.box(0.9, 0.5, 1.0, VMAT.paint, GREY_DARK, s * 1.3, fy(rz) + 0.35, rz);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) kit.rod(V(s * 1.3 + (c - 0.5) * 0.3, fy(rz) + 0.7 + r * 0.2, rz + 0.4), V(s * 1.3 + (c - 0.5) * 0.3, fy(rz) + 0.95 + r * 0.2, rz - 0.6), 0.07, VMAT.paint, GREY, 5);
  }
  // The bridge: the lower tier on the forecastle, the wheelhouse over it, the open bridge on top with its screen.
  const bz = -6;
  cabin(kit, { z: bz, y: fy(bz), length: 6.5, width: 4.6, height: 2.2, rFront: 0.6, rBack: 0.3, colour: GREY, windows: [0.55, 0.75], roof: { overhang: 0.15, thickness: 0.1, colour: GREY_DARK }, fit: (z) => h.deckHalf(z) - 0.2 });
  const t2 = fy(bz) + 2.3;
  cabin(kit, { z: bz - 0.8, y: t2, length: 3.6, width: 3.4, height: 1.9, rFront: 0.9, rBack: 0.2, rake: 0.2, colour: GREY, windows: [0.45, 0.85], front: [0.4, 0.88], roof: { overhang: 0.2, thickness: 0.1, colour: GREY_DARK } });
  const t3 = t2 + 2.0;
  kit.box(3.6, 0.9, 0.08, VMAT.paint, GREY, 0, t3 + 0.45, bz - 2.6);
  for (const s of [-1, 1]) kit.box(0.08, 0.9, 3.2, VMAT.paint, GREY, s * 1.8, t3 + 0.45, bz - 1.0);
  kit.box(3.6, 0.9, 0.08, VMAT.canvas, CANVAS, 0, t3 + 0.45, bz + 0.6);
  // The bridge wings' heavy machine guns, covered.
  for (const s of [-1, 1]) kit.box(0.5, 0.45, 1.1, VMAT.canvas, CANVAS, s * 2.0, t2 + 0.25, bz - 1.5);
  // The tripod mast abaft the bridge, its radar on a platform, a yard, a lamp.
  const mz = -1.5;
  const my = fy(mz);
  kit.rod(V(0, my, mz), V(0, P122.mastTop, mz), 0.15, VMAT.paint, GREY, 8);
  for (const s of [-1, 1]) kit.rod(V(s * 1.6, my, mz + 1.6), V(0, my + 8, mz), 0.08, VMAT.paint, GREY, 6);
  kit.box(1.4, 0.08, 1.4, VMAT.paint, GREY_DARK, 0, my + 8.1, mz);
  kit.box(2.2, 0.35, 0.15, VMAT.paint, 0xb8bcbc, 0, my + 8.6, mz - 0.2);
  kit.box(3.2, 0.08, 0.08, VMAT.paint, GREY, 0, my + 10.3, mz);
  kit.add(new THREE.SphereGeometry(0.12, 6, 4), VMAT.paint, 0xeeeee0, place(0, P122.mastTop, mz));
  for (const s of [-1, 1]) kit.rod(V(s * 1.5, my + 10.3, mz), V(s * 1.6, fy(7), 7), 0.008, VMAT.paint, BLACK, 3);
  // The funnel: raked, oval, a black top.
  const fnz = 3.5;
  const rake = (8 * Math.PI) / 180;
  kit.add(new THREE.CylinderGeometry(0.85, 0.95, 4.2, 16).scale(1, 1, 1.5), VMAT.paint, GREY, place(0, fy(fnz) + 2.1, fnz + 0.3, 0, -rake));
  kit.add(new THREE.CylinderGeometry(0.86, 0.86, 0.6, 16).scale(1, 1, 1.5), VMAT.paint, BLACK, place(0, fy(fnz) + 4.15, fnz + 0.6, 0, -rake));
  // The ship's boat on chocks beside the funnel, under its cover.
  kit.box(1.5, 0.7, 4.6, VMAT.paint, WHITE, -land * 1.9, fy(3) + 0.45, 3);
  kit.box(1.55, 0.12, 4.4, VMAT.canvas, CANVAS, -land * 1.9, fy(3) + 0.85, 3);
  // The after deckhouse on the main deck, a 37 mm on it and one on the quarterdeck, the stovepipe.
  const az = 14.5;
  cabin(kit, { z: az, y: dk(az), length: 7, width: 3.8, height: 2.1, rFront: 0.3, rBack: 0.3, colour: GREY, windows: [0.5, 0.7], noBackWindows: true, roof: { overhang: 0.1, thickness: 0.1, colour: GREY_DARK } });
  smallGun(kit, dk(az) + 2.2, az + 1.2, { twin: false, barrel: 2.6, dir: 1 });
  smallGun(kit, dk(20.5), 20.5, { twin: false, barrel: 2.6, dir: 1 });
  stovepipe(kit, land * 1.2, dk(az) + 2.2, az - 2.5);
  // The depth-charge rails at the stern and the throwers on the quarterdeck.
  for (const s of [-1, 1]) {
    kit.box(0.6, 0.5, 3.6, VMAT.paint, GREY_DARK, s * 2.1, dk(23.6) + 0.25, 23.6);
    for (let k = 0; k < 5; k++) kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 10).rotateZ(Math.PI / 2), VMAT.paint, BLACK, place(s * 2.1, dk(23.6) + 0.72, 22.2 + k * 0.7));
    kit.rod(V(s * 2.4, dk(19) + 0.1, 19), V(s * 2.6, dk(19) + 0.9, 19.3), 0.14, VMAT.paint, GREY_DARK, 6);
  }
  rail(kit, h.sheerLine(1, 0.1, 0.5, 0.99), 0.9, { spacing: 1.6, colour: GREY });
  rail(kit, h.sheerLine(-1, 0.1, 0.5, 0.99), 0.9, { spacing: 1.6, colour: GREY });
  navalEnsign(g, kit, dk(25.4), 25.4, 3.2, 2.6);
  // The jackstaff at the stem.
  kit.rod(V(0, fy(-L / 2 + 3.2), -L / 2 + 3.2), V(0, fy(-L / 2 + 3.2) + 2.0, -L / 2 + 3.2), 0.035, VMAT.paint, WHITE, 5);
  // Life: washing from the after deckhouse to the ensign staff, fenders, the brow and the board.
  washing(kit, V(-land * 1.4, dk(az) + 3.2, az + 3), V(-land * 0.3, dk(25.4) + 2.6, 25.2));
  fenders(kit, h, land, [-14, -6, 2, 10, 18]);
  // (No brow: her deck is under the jetty's at low water and over it at high; her ladder is the jetty's.)
  boardAt(near, kit, land, land * (h.deckHalf(9.6) - 0.15), dk(9.6), 9.6);
  for (const s of [-1, 1]) lifebuoy(kit, s * (h.deckHalf(12) - 0.05), dk(12) + 0.9, 12, s);
  navalFittings(kit, h, L, (z) => (z > fz0 && z < fz1 ? fy(z) : dk(z)), [-20, 10.5, 22.6], 'plating');
  const body = kit.build('patrol-122');
  near.add(body);
  pennant(near, h, v.pennant ?? '', -L * 0.36, { width: 3.2, height: 1.3, drop: 1.1, colour: '#eceae2', font: '700 220px Arial, Helvetica, sans-serif' });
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
