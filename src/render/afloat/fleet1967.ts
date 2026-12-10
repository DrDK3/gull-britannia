import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, place } from '../vessels';

/**
 * The moored fleet of June 1967 for the berthed boats (src/render/berthed.ts): wooden boats of the period
 * (docs/1967/afloat.md, "The moored yachts of the 1960s"). Each model is built 10 m long and scaled to the boat.
 * - yachts: a pre-war cutter with a counter stern and a bowsprit, a 1950s Bermudian sloop with an outboard rudder;
 *   long keels, varnished spars, the mainsail furled on the boom under a buff (or green) cover, the headsail stowed
 *   below, no sprayhood, no guard wires, a burgee at the masthead;
 * - motor boats: a wooden cabin launch with a varnished cabin, a motor-sailer, and crabbers with a wheelhouse aft and
 *   a mizzen.
 * Each has a clinker dinghy astern on her painter or not, by variant. Colours are the reference's, its assumptions
 * marked there. Model frame: x starboard, y up (0 the waterline), bow towards -z.
 */

const REF = 10;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SPAR = 0xb08a55;
const MAHOGANY = 0x7a4a2a;
const COVER_BUFF = 0xc9b98f;
const COVER_GREEN = 0x3b4a3a;
const BUFF_DECK = 0xc8b48c;
const RIGGING = 0x3a3a36;

/** The yachts' masthead (model frame): the burgee flies here, the same on every yacht variant. */
export const MAST_TOP_1967 = { y: 12.2, z: -1.4 };

/** A clinker dinghy (about 2.8 m) lying astern on her painter. */
function dinghy(kit: Kit, z: number, colour: number): void {
  const k = new Kit();
  const h = hull(k, { length: 2.8, beam: 1.3, freeboard: 0.38, draft: 0.15, sheerBow: 0.12, sheerStern: 0.05, stemRake: 0.15, entry: 0.45, transom: 0.7, colours: { bottom: colour, boot: colour, topsides: colour, deck: 0x8a6a48 }, stations: 8, sections: 4 });
  void h;
  // Merge her into the parent kit at her place astern.
  const g = k.build('dinghy');
  for (const c of g.children) {
    const m = c as THREE.Mesh;
    kit.add(m.geometry, m.material as THREE.Material, undefined, place(0, 0, z));
  }
  // The lands of the planking: two dark lines along each side.
  for (const s of [-1, 1]) for (const y of [0.12, 0.24]) kit.box(0.02, 0.02, 2.3, VMAT.paint, 0x3a2a1a, s * 0.6, y, z);
  kit.rod(V(0, 0.4, z - 1.4), V(0, 0.3, z - 3.2), 0.012, VMAT.paint, 0xc9b98f, 3);
}

/**
 * A small red flag on a staff at her stern, hanging aft (render/occupationEnsigns.ts: red, the Union Flag in its
 * canton as a blue corner with its white and red cross at this size, a gold device in the fly; the Red Ensign's
 * place, by order).
 */
function ensignAft(kit: Kit, y: number, z: number): void {
  kit.rod(V(0, y, z), V(0, y + 1.0, z + 0.25), 0.015, VMAT.paint, SPAR, 4);
  kit.box(0.015, 0.32, 0.55, VMAT.canvas, 0xb3261e, 0, y + 0.78, z + 0.55);
  // The canton: the upper hoist quarter (the hoist is at the staff, forward).
  kit.box(0.02, 0.16, 0.27, VMAT.canvas, 0x1c2f70, 0, y + 0.86, z + 0.42);
  kit.box(0.024, 0.052, 0.27, VMAT.canvas, 0xf2efe6, 0, y + 0.86, z + 0.42);
  kit.box(0.024, 0.16, 0.052, VMAT.canvas, 0xf2efe6, 0, y + 0.86, z + 0.42);
  kit.box(0.028, 0.03, 0.27, VMAT.canvas, 0xb3261e, 0, y + 0.86, z + 0.42);
  kit.box(0.028, 0.16, 0.03, VMAT.canvas, 0xb3261e, 0, y + 0.86, z + 0.42);
  // The hammer and sickle, as a gold mark in the fly.
  kit.box(0.02, 0.11, 0.11, VMAT.canvas, 0xf2c14e, 0, y + 0.75, z + 0.69);
}

/** The rig at rest: a varnished mast, boom with the furled main under its cover, forestay and shrouds, a bowsprit. */
function rig(kit: Kit, deckY: number, mz: number, cover: number, opts: { bowsprit?: boolean; stemZ: number; stemY: number; sternZ: number; sternY: number; half: number }): void {
  const top = MAST_TOP_1967.y;
  kit.add(new THREE.CylinderGeometry(0.06, 0.1, top - deckY, 6), VMAT.paint, SPAR, place(0, (top + deckY) / 2, mz));
  const tack = opts.bowsprit ? V(0, opts.stemY + 0.1, opts.stemZ - 2.2) : V(0, opts.stemY + 0.05, opts.stemZ + 0.15);
  if (opts.bowsprit) kit.rod(V(0, opts.stemY + 0.12, opts.stemZ + 0.6), tack, 0.05, VMAT.paint, SPAR, 5);
  kit.rod(tack, V(0, top - 0.6, mz), 0.012, VMAT.paint, RIGGING, 3);
  kit.rod(V(0, opts.sternY + 0.05, opts.sternZ - 0.2), V(0, top, mz + 0.05), 0.012, VMAT.paint, RIGGING, 3);
  for (const s of [-1, 1]) kit.rod(V(s * (opts.half - 0.05), deckY + 0.05, mz + 0.25), V(0, top - 0.9, mz), 0.012, VMAT.paint, RIGGING, 3);
  // Boom (varnished) along the mainsail's foot, the sail furled on it under the cover, a crutch at its end.
  const boomY = deckY + 1.15;
  const bl = 4.4;
  kit.add(new THREE.CylinderGeometry(0.06, 0.06, bl, 5), VMAT.paint, SPAR, place(0, boomY, mz + bl / 2, 0, Math.PI / 2));
  kit.add(new THREE.CapsuleGeometry(0.2, bl - 0.6, 2, 6).scale(0.85, 1, 1.25), VMAT.canvas, cover, place(0, boomY + 0.22, mz + bl / 2 - 0.1, 0, Math.PI / 2));
  kit.rod(V(0, deckY, mz + bl - 0.2), V(0, boomY, mz + bl - 0.2), 0.03, VMAT.paint, SPAR, 4);
}

/** A pre-war gaff or Bermudian cutter: long keel, spoon bow, counter stern, low sheer rising forward, bowsprit. */
function cutter(topsides: number, bottom: number, cover: number, tender?: number): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 2.9;
  const h = hull(kit, {
    length: L, beam, freeboard: 0.75, draft: 1.6, sheerBow: 0.35, sheerStern: 0.12, stemRake: 1.2, entry: 0.42, transom: 0.32, transomRake: -1.3, sternRise: 0.55,
    deadrise: 0.55, flare: 0.04, bulwark: 0.08, colours: { bottom, boot: 0xeeece4, topsides, deck: BUFF_DECK }, bootTop: 0.06, stations: 16, sections: 6,
  });
  const cz = -0.02 * L;
  const cl = 0.32 * L;
  const cy = h.deck(cz) - 0.02;
  cabin(kit, { z: cz, y: cy, length: cl, width: beam - 1.0, height: 0.45, rFront: 0.4, rBack: 0.1, rake: 0.05, colour: MAHOGANY, windows: [0.3, 0.7], noBackWindows: true, roof: { overhang: 0.05, thickness: 0.05, colour: 0xd9cfb4 } });
  kit.box(0.9, 0.4, 0.8, VMAT.paint, MAHOGANY, 0, cy + 0.65, cz + cl / 2 - 0.4);
  // Cockpit coaming and tiller aft.
  kit.box(1.2, 0.18, 1.4, VMAT.paint, MAHOGANY, 0, h.deck(L * 0.28) + 0.09, L * 0.28);
  kit.rod(V(0, h.deck(L * 0.36) + 0.3, L * 0.36), V(0, h.deck(L * 0.36) + 0.4, L * 0.22), 0.03, VMAT.paint, SPAR, 4);
  rig(kit, h.deck(-0.17 * L), -0.14 * L, cover, { bowsprit: true, stemZ: -L / 2, stemY: h.sheer(-L / 2 + 0.2), sternZ: L / 2, sternY: h.sheer(L / 2 - 0.2), half: h.half(-0.12 * L) });
  ensignAft(kit, h.sheer(L / 2 - 0.3), L / 2 - 0.3);
  if (tender !== undefined) dinghy(kit, L / 2 + 3.2, tender);
  return kit.build('cutter-1967');
}

/** A 1950s Bermudian sloop: long keel, spoon bow, short transom with an outboard rudder, low coachroof. */
function sloop(topsides: number, bottom: number, cover: number, roof: number, tender?: number): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.1;
  const h = hull(kit, {
    length: L, beam, freeboard: 0.8, draft: 1.4, sheerBow: 0.3, sheerStern: 0.08, stemRake: 1.0, entry: 0.42, transom: 0.5, transomRake: 0.35, sternRise: 0.3,
    deadrise: 0.5, flare: 0.05, bulwark: 0.06, colours: { bottom, boot: 0x1c1d1f, topsides, deck: BUFF_DECK }, bootTop: 0.06, stations: 16, sections: 6,
  });
  const cz = -0.04 * L;
  const cl = 0.36 * L;
  const cy = h.deck(cz) - 0.02;
  cabin(kit, { z: cz, y: cy, length: cl, width: beam - 1.0, height: 0.5, rFront: 0.6, rBack: 0.1, rake: 0.1, tumble: 0.08, colour: roof === 0 ? MAHOGANY : 0xeeece4, windows: [0.3, 0.7], noBackWindows: true, roof: { overhang: 0.05, thickness: 0.05, colour: 0xd9cfb4 } });
  // The rudder hung on the transom, the tiller over it.
  kit.box(0.08, 1.2, 0.5, VMAT.paint, bottom, 0, -0.1, L / 2 + 0.35);
  kit.rod(V(0, h.sheer(L / 2) + 0.1, L / 2 + 0.3), V(0, h.deck(L * 0.3) + 0.45, L * 0.3), 0.03, VMAT.paint, SPAR, 4);
  rig(kit, h.deck(-0.17 * L), -0.14 * L, cover, { stemZ: -L / 2, stemY: h.sheer(-L / 2 + 0.2), sternZ: L / 2, sternY: h.sheer(L / 2 - 0.2), half: h.half(-0.12 * L) });
  ensignAft(kit, h.sheer(L / 2 - 0.3), L / 2 - 0.5);
  if (tender !== undefined) dinghy(kit, L / 2 + 3.0, tender);
  return kit.build('sloop-1967');
}

/** A wooden cabin launch: round bilge, near-vertical stem, a varnished forward cabin with round-cornered windows, open cockpit. */
function launch(topsides: number, tender?: number): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.0;
  const h = hull(kit, {
    length: L, beam, freeboard: 0.95, draft: 0.8, sheerBow: 0.3, sheerStern: 0.05, stemRake: 0.3, entry: 0.4, transom: 0.7, transomRake: 0.2,
    deadrise: 0.3, flare: 0.06, bulwark: 0.06, colours: { bottom: 0x6b1d1d, boot: 0x1c1d1f, topsides, deck: BUFF_DECK, stripe: MAHOGANY }, bootTop: 0.08, stripe: [0.12, 0.0], stations: 14, sections: 6,
  });
  const cz = -0.14 * L;
  const cl = 0.38 * L;
  const cy = h.deck(cz);
  cabin(kit, { z: cz, y: cy, length: cl, width: beam - 0.7, height: 1.1, rFront: 0.5, rBack: 0.1, rake: 0.25, colour: MAHOGANY, windows: [0.35, 0.78], front: [0.3, 0.85], roof: { overhang: 0.06, thickness: 0.06, colour: 0xe9e4d6 }, corner: 2 });
  // Cockpit seats and a short mast for her lights.
  kit.box(beam - 0.9, 0.35, 0.5, VMAT.paint, MAHOGANY, 0, h.deck(L * 0.36) + 0.18, L * 0.36);
  kit.rod(V(0, cy + 1.16, cz - cl * 0.2), V(0, cy + 2.4, cz - cl * 0.2), 0.03, VMAT.paint, SPAR, 4);
  ensignAft(kit, h.sheer(L / 2 - 0.2), L / 2 - 0.2);
  if (tender !== undefined) dinghy(kit, L / 2 + 3.0, tender);
  return kit.build('launch-1967');
}

/** A motor-sailer: deeper hull, a wheelhouse amidships, a short mast with its sail furled. */
function motorSailer(topsides: number): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.2;
  const h = hull(kit, {
    length: L, beam, freeboard: 1.0, draft: 1.3, sheerBow: 0.4, sheerStern: 0.1, stemRake: 0.7, entry: 0.4, transom: 0.45, transomRake: -0.6, sternRise: 0.4,
    deadrise: 0.45, flare: 0.06, bulwark: 0.2, colours: { bottom: 0x6b1d1d, boot: 0x1c1d1f, topsides, deck: BUFF_DECK }, bootTop: 0.08, stations: 14, sections: 6,
  });
  const wz = 0.02 * L;
  const wy = h.deck(wz);
  cabin(kit, { z: wz, y: wy, length: 2.6, width: beam - 0.9, height: 1.5, rFront: 0.25, rBack: 0.15, rake: 0.1, colour: MAHOGANY, windows: [0.4, 0.85], front: [0.35, 0.88], roof: { overhang: 0.1, thickness: 0.07, colour: 0xe9e4d6 } });
  const mz = -0.22 * L;
  const md = h.deck(mz);
  kit.add(new THREE.CylinderGeometry(0.06, 0.09, 7, 6), VMAT.paint, SPAR, place(0, md + 3.5, mz));
  kit.add(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), VMAT.paint, SPAR, place(0, md + 1.2, mz + 1.6, 0, Math.PI / 2));
  kit.add(new THREE.CapsuleGeometry(0.17, 2.6, 2, 6).scale(0.85, 1, 1.2), VMAT.canvas, 0xa0522d, place(0, md + 1.4, mz + 1.55, 0, Math.PI / 2));
  kit.rod(V(0, h.sheer(-L / 2 + 0.2), -L / 2 + 0.3), V(0, md + 6.6, mz), 0.012, VMAT.paint, RIGGING, 3);
  ensignAft(kit, h.sheer(L / 2 - 0.3), L / 2 - 0.3);
  return kit.build('motor-sailer-1967');
}

/** A crabber: deep forefoot, high sheer forward, a small wheelhouse aft, a short mizzen with a steadying sail, a pot-hauler. */
function crabber(topsides: number, house: number): THREE.Group {
  const kit = new Kit();
  const L = REF;
  const beam = 3.4;
  const h = hull(kit, {
    length: L, beam, freeboard: 1.0, draft: 1.3, sheerBow: 0.6, sheerStern: 0.1, stemRake: 0.3, entry: 0.4, transom: 0.6, transomRake: 0.25,
    flare: 0.1, bulwark: 0.3, colours: { bottom: 0x6b1d1d, boot: 0xeeece4, topsides, deck: 0x6b5a48, bulwarkInside: house }, bootTop: 0.08, stations: 14, sections: 6,
  });
  const wz = 0.22 * L;
  const wy = h.deck(wz);
  cabin(kit, { z: wz, y: wy, length: 1.6, width: 1.7, height: 1.7, rFront: 0.15, rBack: 0.1, colour: house, windows: [0.5, 0.85], front: [0.45, 0.88], roof: { overhang: 0.1, thickness: 0.06, colour: 0x3a3631 } });
  // The mizzen aft with its steadying sail, a short mast forward, the pot-hauler, pots stacked, a dan buoy flag.
  kit.rod(V(0, h.deck(L * 0.42), L * 0.42), V(0, h.deck(L * 0.42) + 4.2, L * 0.42), 0.05, VMAT.paint, SPAR, 5);
  kit.add(new THREE.PlaneGeometry(1.4, 2.4).translate(0.7, 0, 0).rotateY(-Math.PI / 2), VMAT.canvas, 0xa0522d, place(0, h.deck(L * 0.42) + 2.6, L * 0.42 + 0.02));
  kit.rod(V(0, h.deck(-L * 0.3), -L * 0.3), V(0, h.deck(-L * 0.3) + 3.6, -L * 0.3), 0.06, VMAT.paint, SPAR, 5);
  kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 10), VMAT.paint, 0x2b2b2b, place(0.9, h.deck(-0.05 * L) + 0.7, -0.05 * L).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
  for (let k = 0; k < 4; k++) kit.box(0.7, 0.5, 0.7, VMAT.paint, 0x5a4a35, (k % 2 ? 0.45 : -0.45), h.deck(-0.08 * L) + 0.25 + (k > 1 ? 0.5 : 0), -0.12 * L - (k % 2) * 0.1);
  return kit.build('crabber-1967');
}

/**
 * The variants, picked by each mooring's seed: the yachts in white, black or dark blue with red or green bottoms
 * and buff covers (a green one now and then); the motor boats varnished, white, or crabbers in dark blue, green or red.
 */
// Gull Britannia (agent water2): `tone`, how pale her topsides are (0 black … 1 white), for her reflection (skirt.ts).
export const VARIANTS_1967: { kind: 'yacht' | 'motor'; make: () => THREE.Group; tone?: number }[] = [
  { kind: 'yacht', make: () => cutter(0xeeece4, 0x7a2a20, COVER_BUFF, 0x8a5a32), tone: 1 },
  { kind: 'yacht', make: () => cutter(0x1c1d1f, 0x7a2a20, COVER_BUFF), tone: 0 },
  { kind: 'yacht', make: () => cutter(0x1f3550, 0x3b5d3a, COVER_GREEN, 0xeeece4), tone: 0.1 },
  { kind: 'yacht', make: () => sloop(0xeeece4, 0x7a2a20, COVER_BUFF, 0), tone: 1 },
  { kind: 'yacht', make: () => sloop(0xd9dcd8, 0x7a2a20, COVER_BUFF, 1, 0x8a5a32), tone: 0.85 },
  { kind: 'yacht', make: () => sloop(0xeeece4, 0x3b5d3a, COVER_GREEN, 0), tone: 1 },
  { kind: 'motor', make: () => launch(0xeeece4, 0x8a5a32), tone: 1 },
  { kind: 'motor', make: () => launch(0x8a5a32), tone: 0.45 },
  { kind: 'motor', make: () => motorSailer(0xeeece4), tone: 1 },
  { kind: 'motor', make: () => crabber(0x2f4a6b, 0xeeece4), tone: 0.15 },
  { kind: 'motor', make: () => crabber(0x3b5d3a, 0xd8c9a0), tone: 0.2 },
  { kind: 'motor', make: () => crabber(0x7a2424, 0xeeece4), tone: 0.2 },
];

/** A burgee on its stick at the masthead: a small triangular pennant flying downwind (a windex is of today). */
export function burgeeGeometry(): THREE.BufferGeometry {
  const stick = new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4).translate(0, 0.25, 0).toNonIndexed();
  const flag = new THREE.BufferGeometry();
  // Hoist on the stick, the fly downwind (+z of the vane's frame, as the windex's tail).
  flag.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, 0, 0.3, 0, 0, 0.42, 0.45], 3));
  flag.computeVertexNormals();
  const pos = [...(stick.getAttribute('position').array as Float32Array), ...(flag.getAttribute('position').array as Float32Array)];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
