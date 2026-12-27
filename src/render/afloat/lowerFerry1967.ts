import * as THREE from 'three';
import { FERRY_RAMPS, type VesselState } from '../../sim/env/traffic';
import type { DeckLayout } from '../deckLoad';
import { Kit, VMAT, cabin, hull, lifebuoy, navLights, place, rail, type Hull } from '../vessels';
import { addPerson } from '../traffic';
import { K67, nameStrip } from './ferries1967';
import { bitts, bollard, coil, deckLight, fairlead, grabRail, horn, ladder, sidelightScreen } from './deckGear';
import { shade } from './fitOut';
import { capstan, draughtMarks, drum, faces, hawseAnchor, wire } from './warGear';
import { blunt, bowWave, waterline } from './bowWave';
import { nearOnly } from './nearDetail';
import { decking, halfAt, house, painted, plate, shell, spread, strake, wheelhouseInside } from './shipwright';

/**
 * Gull Britannia: (ships2) the Lower Ferry of June 1967: a tug, Hauley IV (1965) or Hauley V (1966), lashed alongside a
 * numbered float of about six cars. Both are redrawn inside the outlines they are measured by (`Kit.solid`: `tugOutline`,
 * `floatOutline`), as the river boats are; no deck has moved, so the cars and people stand where they stood.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = VMAT.paint;
const UPV = new THREE.Vector3(0, 1, 0);
const Q = new THREE.Quaternion();

/** The tug's length and beam (m). */
const L = 9.5;
const B = 3.6;

/** The tug as she was when her shape was measured: never drawn. */
function tugOutline(kit: Kit, seed: number): { h: Hull; wz: number; wy: number } {
  const h = hull(kit, {
    length: L, beam: B, freeboard: 1.0, draft: 1.2, sheerBow: 0.45, sheerStern: 0.12, stemRake: 0.5, entry: 0.42, transom: 0.62,
    flare: 0.12, bulwark: 0.5, colours: { bottom: K67.antifouling, boot: K67.bootRed, topsides: K67.black, deck: 0x55524c, bulwarkInside: K67.buff }, bootTop: 0.16,
  });
  // The buff strake along the gunwale, a rope fender round the bow, tyres down the sides.
  for (const s of [-1, 1]) kit.tube(h.sheerLine(s, -0.06, 0.03, 1).map((p) => p.setY(p.y - 0.12)), 0.09, VMAT.paint, K67.buff);
  kit.tube([...h.sheerLine(-1, -0.15, 0, 0.12).reverse(), ...h.sheerLine(1, -0.15, 0, 0.12)].map((p) => p.setY(p.y - 0.35)), 0.26, VMAT.paint, 0x6b5a40);
  for (const s of [-1, 1]) for (const z of [-1.8, -0.2, 1.4, 3.0]) kit.add(new THREE.TorusGeometry(0.32, 0.12, 6, 12), VMAT.rubber, undefined, place(s * (h.half(z) + 0.12), 0.5, z, Math.PI / 2));
  // The wheelhouse: small, buff, windows all round, a dark roof; a short signal mast with no radar.
  const wz = -0.8;
  const wy = h.deck(wz);
  cabin(kit, { z: wz, y: wy, length: 2.4, width: 2.1, height: 1.9, rFront: 0.3, rBack: 0.2, rake: 0.1, colour: K67.buffHouse, windows: [0.5, 0.88], front: [0.45, 0.9], roof: { overhang: 0.12, thickness: 0.08, colour: 0x3a3631 } });
  kit.rod(V(0, wy + 1.98, wz + 0.4), V(0, wy + 3.6, wz + 0.4), 0.04, VMAT.paint, K67.varnish, 6);
  lifebuoy(kit, -1.06, wy + 0.8, wz + 0.5, -1);
  lifebuoy(kit, 1.06, wy + 0.8, wz + 0.5, 1);
  // Exhaust pipe, towing bitts, a hatch.
  const sz = 1.05;
  kit.rod(V(0.6, h.deck(sz), sz), V(0.6, h.deck(sz) + 2.0, sz), 0.1, VMAT.paint, K67.black, 8);
  for (const x of [-0.7, 0.7]) kit.rod(V(x, h.deck(3), 3), V(x, h.deck(3) + 0.55, 3), 0.11, VMAT.paint, K67.black);
  kit.rod(V(-0.7, h.deck(3) + 0.42, 3), V(0.7, h.deck(3) + 0.42, 3), 0.06, VMAT.paint, K67.black);
  kit.box(1.2, 0.12, 1.2, VMAT.paint, K67.buff, 0, h.deck(2) + 0.06, 2);
  addPerson(kit, 0.4, wy, wz + 0.2, 0, 11);
  for (const s of [-1, 1]) kit.add(nameStrip(h, -2.86, 1.2, 0.22, 0.42, s), P, 0);
  void seed;
  return { h, wz, wy };
}

/**
 * Hauley IV or V (1965, 1966, from Philip & Son): a diesel workboat, black hull, red boot-topping, a buff strake at
 * the gunwale, a small buff wheelhouse, car tyres for fenders. No radar, no hi-vis band (docs/1967/afloat.md).
 */
export function tug1967(seed = 0): THREE.Group {
  const g = new THREE.Group();
  g.name = 'tug';
  const kit = new Kit();
  kit.ship = true;
  let o!: { h: Hull; wz: number; wy: number };
  kit.solid(() => {
    o = tugOutline(kit, seed);
  });
  const { h: was, wz, wy } = o;
  const deck = (z: number) => was.deck(z);
  const [z0, z1, hw, top] = [wz - 1.2, wz + 1.2, 1.05, wy + 1.98];
  let h!: Hull;
  kit.always(() => {
    h = shell(kit, {
      length: L, beam: B, top: was.sheer, deep: 0.8, entry: 0.42, full: 0.56, fine: 0.62, run: 0.26, square: 3, rake: 0.45, counter: 0.7, flare: 0.14,
      bottom: K67.antifouling, boot: [0.16, K67.bootRed], side: K67.black, wear: 0.3, stations: 14, strakes: 2, seam: 0.6,
    });
    decking(kit, h, { z0: -L / 2 + 0.25, z1: L / 2 - 0.2, y: deck, camber: 0.05, colour: 0x5a5750, inside: K67.buff, cap: shade(K67.buff, 0.8), n: 9 });
    // The buff belting along her gunwale, and under it the black iron-shod one the tyres hang on.
    for (const s of [-1, 1]) {
      const [lo, hi, back] = [strake(h, s, 0.2, 14, 0.07), strake(h, s, 0.04, 14, 0.07), strake(h, s, 0.02, 14, -0.01)];
      const run = Array.from({ length: 14 }, (_, i) => i);
      faces(kit, run.map((i) => [lo[i]!, lo[i + 1]!, hi[i + 1]!, hi[i]!]), K67.buff, true);
      faces(kit, run.map((i) => [hi[i]!, hi[i + 1]!, back[i + 1]!, back[i]!]), shade(K67.buff, 1.1), true);
      for (const z of [-1.8, -0.2, 1.4, 3.0]) kit.add(new THREE.TorusGeometry(0.32, 0.11, 3, 8), VMAT.rubber, undefined, place(s * (halfAt(h, 0.55, z) + 0.13), 0.5, z, Math.PI / 2));
    }
    // The bow fender: old hawser, stitched, round her stem.
    const nose = [...strake(h, -1, 0.34, 20, 0.06).slice(0, 5).reverse(), ...strake(h, 1, 0.34, 20, 0.06).slice(1, 5)];
    kit.tube(nose, 0.17, P, 0x6b5a40);
    // The wheelhouse: buff below, white about the lights, seen into; a dark roof.
    const w = { colour: K67.buffHouse, inside: 0xd9cba2, frame: 0x7a4a26, deep: 0.06 };
    house(kit, {
      z0, z1, hw, y0: wy - 0.05, y1: wy + 1.9, ...w,
      // (edge) Her lights run up to the plate under the roof and down to the wheel's height, and the door is glazed above
      // its panel: from a gull's height her skipper was behind 0.3 m of wall over the lights, and from a quay behind the door.
      side: [0.45, 1.09, 1.78].map((s, i) => ({ s, sill: 0.84, w: i < 2 ? 0.56 : 0.62, h: 1.02, kind: 'open' as const })),
      front: spread(hw * 2, 3, 0.6, 1.02, 0.84, 'open', 0.08),
      back: spread(hw * 2, 2, 0.8, 1.02, 0.84, 'open', 0.14),
    });
    const [x, c] = [hw + 0.12, 0.16];
    plate(kit, [[x - c, z0 - 0.18], [x, z0 - 0.18 + c], [x, z1 + 0.12 - c], [x - c, z1 + 0.12], [-(x - c), z1 + 0.12], [-x, z1 + 0.12 - c], [-x, z0 - 0.18 + c], [-(x - c), z0 - 0.18]], top, 0.08, 0x3a3631, K67.buff);
    // Her mast, exhaust, towing bitts and the engine's hatch.
    drum(kit, 0.045, 0.03, 1.64, 6, K67.varnish, 0, top + 0.8, wz + 0.4);
    drum(kit, 0.1, 0.1, 2.0, 8, K67.black, 0.6, deck(1.05) + 1.0, 1.05);
    for (const s of [-1, 1]) drum(kit, 0.11, 0.11, 0.57, 8, K67.black, s * 0.7, deck(3) + 0.27, 3);
    kit.box(1.9, 0.11, 0.11, P, K67.black, 0, deck(3) + 0.42, 3);
    kit.box(1.2, 0.14, 1.2, P, K67.buff, 0, deck(2) + 0.05, 2);
  });
  // (crew) Her skipper is the game's now, alive (src/gull/game/crew.ts); the outline above keeps him as he was measured.
  kit.drawing(() => {
    wheelhouseInside(kit, z0, z1, hw, wy - 0.02, wy + 1.87);
    // The doors' panels, under their glass.
    for (const s of [-1, 1]) {
      kit.box(0.03, 0.68, 0.68, P, 0x7a4a26, s * (hw + 0.012), wy + 0.42, z0 + 1.78);
      kit.box(0.02, 0.44, 0.46, P, shade(0x7a4a26, 0.82), s * (hw + 0.026), wy + 0.42, z0 + 1.78);
    }
    // The bow fender's stitching, and the lanyards it hangs by.
    const nose = [...strake(h, -1, 0.34, 20, 0.06).slice(0, 5).reverse(), ...strake(h, 1, 0.34, 20, 0.06).slice(1, 5)];
    for (let i = 1; i + 1 < nose.length; i++) {
      const along = nose[i + 1]!.clone().sub(nose[i - 1]!).normalize();
      kit.add(new THREE.TorusGeometry(0.175, 0.02, 4, 10), P, 0x9c8a62, new THREE.Matrix4().compose(nose[i]!, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), along), V(1, 1, 1)));
      if (i % 3 === 0) wire(kit, nose[i]!.clone().add(V(0, 0.15, 0)), nose[i]!.clone().add(V(0, 0.36, 0)), 0.02, 0x9c8a62, 4);
    }
    for (const s of [-1, 1]) {
      for (const z of [-1.8, -0.2, 1.4, 3.0]) {
        const tx = s * (halfAt(h, 0.55, z) + 0.13);
        kit.add(new THREE.TorusGeometry(0.32, 0.12, 7, 16), VMAT.rubber, undefined, place(tx, 0.5, z, Math.PI / 2));
        for (const d of [-0.12, 0.12]) wire(kit, V(tx, 0.76, z + d * 0.5), V(s * (h.half(z) + 0.03), h.sheer(z) + 0.02, z + d), 0.016, 0x2b2d30, 4);
      }
      lifebuoy(kit, s * (hw + 0.07), wy + 0.52, wz - 0.1, s);
      sidelightScreen(kit, s * (hw + 0.03), wy + 1.42, z0 + 0.1, s);
      const fz = -L / 2 + 0.85;
      fairlead(kit, s * (halfAt(h, h.sheer(fz) - 0.02, fz) - 0.05), h.sheer(fz), fz, K67.black, 0, 0.26);
      hawseAnchor(kit, h, s, h.sheer(-L / 2 + 1.1) - 0.74, -L / 2 + 1.1, 0.34);
      const qz = L / 2 - 0.85;
      bollard(kit, s * (halfAt(h, deck(qz), qz) - 0.35), deck(qz) - 0.02, qz, K67.black, 0.09, 0.32);
      // Freeing ports in the bulwark.
      for (const z of [0.6, 2.2]) faces(kit, [[[0.0, z - 0.3], [0.0, z + 0.3], [0.13, z + 0.3], [0.13, z - 0.3]].map(([y, q]) => V(s * (halfAt(h, deck(q!) + y!, q!) + 0.012), deck(q!) + y!, q!))], 0x08090a, true);
    }
    // The deck's plates, and what stands on it: bitts, a capstan, the hatch's dogs, the towing line on its hook.
    for (let z = -3.4; z < 4.2; z += 0.95) if (z < z0 - 0.1 || z > z1 + 0.1) kit.box(halfAt(h, deck(z) - 0.05, z) * 2 - 0.3, 0.008, 0.025, P, 0x3d3b36, 0, deck(z) - 0.012, z);
    const bz = -L / 2 + 1.35;
    bitts(kit, 0, deck(bz) - 0.02, bz, K67.black, { yaw: Math.PI / 2, r: 0.1, h: 0.42 });
    capstan(kit, 0, deck(-2.55) - 0.02, -2.55, 0.17);
    for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] as const) kit.box(0.09, 0.03, 0.05, P, 0x2b2d30, dx, deck(2) + 0.128, 2 + dz);
    kit.box(0.02, 0.012, 1.16, P, shade(K67.buff, 0.6), 0, deck(2) + 0.122, 2);
    coil(kit, -0.75, deck(3.9) - 0.03, 3.9, 0.3);
    drum(kit, 0.13, 0.13, 0.5, 8, 0x55524c, 0.6, deck(1.05) + 0.7, 1.05);
    drum(kit, 0.02, 0.15, 0.06, 8, K67.black, 0.6, deck(1.05) + 2.1, 1.05);
    wire(kit, V(0.6, deck(1.05) + 1.99, 1.05), V(0.6, deck(1.05) + 2.1, 1.05), 0.02, K67.black, 4);
    wire(kit, V(0.6, deck(1.05) + 1.4, 1.05), V(0.6, wy + 1.4, z1), 0.016, K67.black, 4);
    // On the roof: rails, the horn, a searchlight; the ladder; the mast's yard and stays.
    grabRail(kit, [V(-0.95, top, wz + 1.0), V(-0.95, top, wz - 1.0), V(0.95, top, wz - 1.0), V(0.95, top, wz + 1.0)], K67.buff, 0.14);
    horn(kit, 0.5, top + 0.18, wz - 0.8);
    kit.box(0.07, 0.16, 0.07, P, 0x2b2d30, -0.45, top + 0.08, wz - 0.8);
    kit.add(new THREE.CylinderGeometry(0.12, 0.1, 0.18, 10).rotateX(-Math.PI / 2), VMAT.gloss, 0xb08d3e, place(-0.45, top + 0.27, wz - 0.8));
    kit.add(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 10).rotateX(-Math.PI / 2), VMAT.glass, 0xaebcc2, place(-0.45, top + 0.27, wz - 0.895));
    ladder(kit, V(-0.72, wy - 0.02, z1 + 0.13), V(-0.72, top + 0.1, z1 + 0.13), 0.3, K67.buff);
    deckLight(kit, 0.6, wy + 1.75, z1 + 0.07);
    wire(kit, V(-0.45, wy + 3.2, wz + 0.4), V(0.45, wy + 3.2, wz + 0.4), 0.02, K67.varnish, 4);
    for (const s of [-1, 1]) wire(kit, V(0, wy + 3.5, wz + 0.4), V(s * 1.05, top - 0.02, wz + 0.9), 0.01, 0x2b2d30);
    draughtMarks(kit, h, [-L * 0.43], 0.3, 0.75);
    // Her name on her bows, between the rope fender and the first tyre.
    for (const s of [-1, 1]) painted(kit, seed % 2 ? 'HAULEY V' : 'HAULEY IV', 1.1, 0.17, K67.white, (u, v) => {
      const z = -2.9 - s * (u - 0.55);
      const y = h.sheer(z) - 0.52 + v;
      return V(s * (halfAt(h, y, z) + 0.014), y, z);
    });
  });
  g.add(nearOnly(kit.build('tug-hull')));
  navLights(g, { length: L, beam: B, mastY: wy + 3.6, mastZ: wz + 0.4, sideY: wy + 1.5, ram: true, role: 'towing-alongside' });
  g.add(bowWave(waterline(h, 10), B, { heap: 1.4 }));
  return g;
}

/** The float's plate hull as drawn: plumb sides, raked ends, the paint in bands and the plates not all of one black. */
function pontoon(kit: Kit, l: number, b: number, deckY: number): void {
  const ts = [0, 0.03, 0.1, 0.24, 0.38, 0.5, 0.62, 0.76, 0.9, 0.97, 1];
  const rows: [number, number][] = [[-0.6, 0x3a1414], [0.02, 0x2c2a24], [0.14, 0x3b2a20], [0.3, K67.black], [deckY - 0.01, K67.black]];
  // Her ends are raked from the deck down, and drawn in a little at the corners.
  const at = (i: number, j: number, s: number) => {
    const [t, y] = [ts[i]!, rows[j]![0]];
    const cut = 2 * ((deckY - y) / (deckY + 0.85)) ** 1.4 * Math.max(0, 1 - Math.min(t, 1 - t) / 0.12);
    return V(s * (b / 2) * (Math.min(t, 1 - t) < 0.02 ? 0.94 : 1), y, -l / 2 + t * l + (t < 0.5 ? cut : -cut));
  };
  const n = ts.length - 1;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j + 1 < rows.length; j++) {
    const q = [at(i, j, s), at(i, j + 1, s), at(i + 1, j + 1, s), at(i + 1, j, s)];
    faces(kit, [s > 0 ? q : q.reverse()], shade(rows[j]![1], 0.9 + (((i * 5 + j * 3 + s + 1) % 7) / 7) * 0.35));
  }
  for (const i of [0, n]) for (let j = 0; j + 1 < rows.length; j++) {
    const q = [at(i, j, -1), at(i, j + 1, -1), at(i, j + 1, 1), at(i, j, 1)];
    faces(kit, [i ? q.reverse() : q], shade(rows[j]![1], 1.15));
  }
  // The deck's steel at the ends and under the planks.
  faces(kit, [[V(-b / 2, deckY - 0.01, -l / 2 + 0.6), V(-b / 2, deckY - 0.01, l / 2 - 0.6), V(b / 2, deckY - 0.01, l / 2 - 0.6), V(b / 2, deckY - 0.01, -l / 2 + 0.6)], ...[-1, 1].map((e) => { const q = [V(-b * 0.47, deckY - 0.01, (e * l) / 2), V(-b / 2, deckY - 0.01, e * (l / 2 - 0.6)), V(b / 2, deckY - 0.01, e * (l / 2 - 0.6)), V(b * 0.47, deckY - 0.01, (e * l) / 2)]; return e < 0 ? q : q.reverse(); })], 0x5a5148);
}

/** The float as she was when her shape was measured: never drawn. */
function floatOutline(kit: Kit, length: number, beam: number): Hull {
  const h = hull(kit, {
    length, beam, freeboard: 0.8, draft: 0.85, pontoon: true, camber: 0.03,
    colours: { bottom: 0x3a1414, boot: K67.black, topsides: K67.black, deck: K67.timberDeck },
  });
  const deckY = h.deck(0);
  const deckL = length - 2.5;
  const walk = 1.0;
  // Planking across the car deck (a darker seam every 0.9 m), the walkways, white rails, a timber rubbing strake.
  for (let z = -deckL / 2 + 0.45; z < deckL / 2; z += 0.9) kit.box(beam - 2 * walk - 0.2, 0.012, 0.05, VMAT.paint, 0x564a3a, 0, deckY + 0.006, z);
  for (const s of [-1, 1]) {
    kit.box(walk, 0.06, deckL, VMAT.paint, 0x8a7a60, s * (beam / 2 - walk / 2 - 0.05), deckY + 0.03, 0);
    rail(kit, [V(s * (beam / 2 - walk - 0.05), deckY, -deckL / 2 + 1.6), V(s * (beam / 2 - walk - 0.05), deckY, deckL / 2 - 1.6)], 0.95, { spacing: 1.8, colour: K67.white, material: VMAT.paint, r: 0.04 });
    rail(kit, [V(s * (beam / 2 - 0.1), deckY, -deckL / 2 + 0.5), V(s * (beam / 2 - 0.1), deckY, deckL / 2 - 0.5)], 1.0, { spacing: 1.8, colour: K67.white, material: VMAT.paint, r: 0.04 });
    kit.box(0.14, 0.2, length - 1.5, VMAT.paint, 0x4a3c2c, s * (beam / 2 + 0.05), deckY - 0.35, 0);
    // Tyres along her sides.
    for (let z = -deckL / 2 + 2; z < deckL / 2 - 1; z += 3.2) kit.add(new THREE.TorusGeometry(0.3, 0.11, 6, 12), VMAT.rubber, undefined, place(s * (beam / 2 + 0.14), deckY - 0.45, z, Math.PI / 2));
    lifebuoy(kit, s * (beam / 2 - 0.08), deckY + 0.72, 0, s);
  }
  // At each end: four white posts (two each side of the ramp), a beam across their heads, a lattice gate across the
  // car deck (open while she loads: TrafficView shows it only while the ramp is up).
  const half = beam / 2 - walk - 0.12;
  for (const e of [-1, 1]) {
    const z = e * (deckL / 2 - 0.4);
    for (const s of [-1, 1]) for (const dz of [-0.35, 0.35]) kit.box(0.18, 3.2, 0.18, VMAT.paint, K67.white, s * half, deckY + 1.6, z + dz);
    kit.box(2 * half + 0.3, 0.2, 0.9, VMAT.paint, K67.white, 0, deckY + 3.2, z);
    for (const s of [-1, 1]) kit.add(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), VMAT.paint, 0x2b2e33, place(s * (half - 0.4), deckY + 3.0, z).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
  }
  // Her name's strips, which were a mesh of their own, on the face of the timber strake.
  const on = { sheer: h.sheer, length: h.length, along: (...q: Parameters<Hull['along']>) => h.along(...q).map((p) => p.setX(p.x + q[1] * 0.12)) };
  for (const s of [-1, 1]) kit.add(nameStrip(on, -1.25, 2.35, 0.17, 0.35, s), VMAT.paint, 0);
  return h;
}

/**
 * A Lower Ferry float of the 1960s: a low steel pontoon with black sides and a timber deck, cars two abreast in
 * three rows (about six aboard), white tubular rails along narrow walkways, and at each end a ramp hung on chains
 * from four white posts, with lattice gates. Lettered DARTMOUTH FERRY FLOAT II along her sides.
 */
export function float1967(length: number, beam: number): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  kit.ship = true;
  let h!: Hull;
  kit.solid(() => {
    h = floatOutline(kit, length, beam);
  });
  const deckY = h.deck(0);
  const deckL = length - 2.5;
  const walk = 1.0;
  const half = beam / 2 - walk - 0.12;
  // The lattice gate across the car deck at each end (open while she loads: TrafficView shows it only while the ramp is up).
  for (const e of [-1, 1]) {
    const bar = new THREE.Group();
    bar.name = e < 0 ? 'barrier-bow' : 'barrier-stern';
    const bk = new Kit();
    const gz = e * (deckL / 2 - 0.9);
    bk.tube([V(-half + 0.1, deckY + 1.1, gz), V(half - 0.1, deckY + 1.1, gz)], 0.035, VMAT.paint, K67.white);
    bk.tube([V(-half + 0.1, deckY + 0.1, gz), V(half - 0.1, deckY + 0.1, gz)], 0.03, VMAT.paint, K67.white);
    // The lattice: diagonals one way and the other.
    for (let x = -half + 0.1; x < half - 0.6; x += 0.6) {
      bk.rod(V(x, deckY + 0.1, gz), V(x + 0.6, deckY + 1.1, gz), 0.015, VMAT.paint, K67.white, 4);
      bk.rod(V(x + 0.6, deckY + 0.1, gz), V(x, deckY + 1.1, gz), 0.015, VMAT.paint, K67.white, 4);
    }
    bar.add(bk.build('gate'));
    g.add(bar);
  }
  const [end, WHITE, STEEL] = [deckL / 2 - 0.4, K67.white, 0x2b2e33];
  kit.always(() => {
    // The plate pontoon; her car deck laid across in planks, no two of one colour; the walkways laid along.
    pontoon(kit, length, beam, deckY);
    const w = beam - 2 * walk - 0.1;
    const m = Math.round(deckL / 0.45);
    for (let i = 0; i < m; i++) {
      const [a, b] = [-deckL / 2 + (deckL * i) / m, -deckL / 2 + (deckL * (i + 1)) / m];
      const tone = 0.86 + 0.24 * (((i * 7919) % 101) / 101);
      faces(kit, [[V(-w / 2, deckY + 0.008, a), V(-w / 2, deckY + 0.008, b), V(w / 2, deckY + 0.008, b), V(w / 2, deckY + 0.008, a)]], shade(K67.timberDeck, tone));
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) kit.box(walk / 3, 0.06, deckL, P, shade(0x8a7a60, [0.95, 1.06, 0.9][k]!), s * (beam / 2 - walk - 0.05 + ((k + 0.5) * walk) / 3), deckY + 0.03, 0);
      kit.box(0.14, 0.2, length - 1.5, P, 0x4a3c2c, s * (beam / 2 + 0.05), deckY - 0.35, 0);
      // Rails as far off as they show: the top rail and the posts.
      for (const [x, y, l] of [[beam / 2 - walk - 0.05, 0.95, deckL - 3.2], [beam / 2 - 0.1, 1.0, deckL - 1]] as const) {
        for (const f of [0.52, 1]) wire(kit, V(s * x, deckY + y * f, -l / 2), V(s * x, deckY + y * f, l / 2), f < 1 ? 0.024 : 0.036, WHITE, 4);
        for (let z = -l / 2; z <= l / 2 + 0.01; z += l / Math.round(l / 1.8)) wire(kit, V(s * x, deckY, z), V(s * x, deckY + y, z), 0.032, WHITE, 3);
      }
      for (let z = -deckL / 2 + 2; z < deckL / 2 - 1; z += 3.2) kit.add(new THREE.TorusGeometry(0.3, 0.1, 3, 8), VMAT.rubber, undefined, place(s * (beam / 2 + 0.14), deckY - 0.45, z, Math.PI / 2));
    }
    // The gallows at each end: two pairs of posts and a beam across their heads.
    for (const e of [-1, 1]) {
      for (const s of [-1, 1]) for (const d of [-0.35, 0.35]) kit.box(0.16, 3.2, 0.16, P, WHITE, s * half, deckY + 1.6, e * end + d);
      for (const d of [-0.35, 0.35]) kit.box(2 * half + 0.3, 0.2, 0.2, P, WHITE, 0, deckY + 3.2, e * end + d);
      kit.box(2 * half + 0.28, 0.03, 0.88, P, shade(WHITE, 0.92), 0, deckY + 3.285, e * end);
      for (const s of [-1, 1]) wire(kit, V(s * half, deckY + 2.2, e * (end - 0.35)), V(s * half, deckY + 0.05, e * (end - 1.55)), 0.055, WHITE, 4);
    }
  });
  kit.drawing(() => {
    // The planks' bolts in two rows, the seams along the walkways, the wheel guards with their joints.
    const m = Math.round(deckL / 0.45);
    for (let i = 1; i < m; i += 1) kit.box(beam - 2 * walk - 0.1, 0.004, 0.022, P, 0x3f3528, 0, deckY + 0.009, -deckL / 2 + (deckL * i) / m);
    for (const s of [-1, 1]) {
      kit.box(0.16, 0.12, deckL - 3.2, P, 0x5e5040, s * (beam / 2 - walk - 0.26), deckY + 0.06, 0);
      for (let z = -deckL / 2 + 3; z < deckL / 2 - 2; z += 2.4) kit.box(0.175, 0.125, 0.05, P, STEEL, s * (beam / 2 - walk - 0.26), deckY + 0.061, z);
      // Her side: the plates' butts, a steel angle at the deck's edge, bolts through the timber strake, the tyres and their chains.
      const y0 = 0.1;
      for (let z = -length / 2 + 2.6; z < length / 2 - 2; z += 2.4) kit.box(0.012, deckY - 0.5 - y0, 0.04, P, 0x3a3c3f, s * (beam / 2 + 0.003), (deckY - 0.5 + y0) / 2, z);
      kit.box(0.05, 0.09, length - 1.8, P, 0x3a3c3f, s * (beam / 2 + 0.012), deckY - 0.045, 0);
      for (let z = -length / 2 + 1.4; z < length / 2 - 1; z += 0.8) if (Math.abs(z + 1.25) > 1.3) kit.box(0.03, 0.05, 0.05, P, 0x24201a, s * (beam / 2 + 0.125), deckY - 0.35, z);
      for (let z = -deckL / 2 + 2; z < deckL / 2 - 1; z += 3.2) {
        kit.add(new THREE.TorusGeometry(0.3, 0.11, 7, 16), VMAT.rubber, undefined, place(s * (beam / 2 + 0.14), deckY - 0.45, z, Math.PI / 2));
        for (const d of [-0.1, 0.1]) wire(kit, V(s * (beam / 2 + 0.14), deckY - 0.2, z + d * 0.5), V(s * (beam / 2 - 0.02), deckY + 0.05, z + d), 0.014, STEEL, 4);
      }
      lifebuoy(kit, s * (beam / 2 - 0.06), deckY + 0.72, 0, s);
      for (const e of [-1, 1]) {
        const z = e * end;
        bollard(kit, s * (beam / 2 - 0.42), deckY + 0.05, e * (deckL / 2 - 1.1), STEEL, 0.1, 0.32);
        // Feet and knees of the posts, and the lamp on the outer one.
        for (const d of [-0.35, 0.35]) {
          kit.box(0.34, 0.03, 0.3, P, STEEL, s * half, deckY + 0.03, z + d);
          faces(kit, [[V(s * (half - 0.08), deckY + 2.75, z + d), V(s * (half - 0.08), deckY + 3.12, z + d), V(s * (half - 0.45), deckY + 3.12, z + d)]], shade(WHITE, 0.85), true);
        }
        for (let k = 0; k < 6; k++) wire(kit, V(s * (half + 0.01), deckY + 0.5 + k * 0.42, z - 0.28), V(s * (half + 0.01), deckY + 0.5 + k * 0.42, z + 0.28), 0.018, WHITE, 4);
        deckLight(kit, s * (half - 0.25), deckY + 3.02, z - e * 0.48);
        // The sheave for the ramp's chain, in its cheeks.
        kit.add(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 12).rotateZ(Math.PI / 2), P, STEEL, place(s * (half - 0.4), deckY + 3.0, z));
        for (const d of [-0.06, 0.06]) kit.box(0.03, 0.34, 0.26, P, shade(WHITE, 0.85), s * (half - 0.4) + d, deckY + 3.06, z);
        kit.box(0.12, 0.05, 0.62, P, shade(WHITE, 0.85), s * (half - 0.4), deckY + 3.15, z);
        // The hand winch: a frame on the walkway beside the posts, its drum, gear wheel and crank, the chain led to the sheave.
        const [wx, wn] = [s * (half + 0.48), z - e * 1.05];
        for (const d of [-0.17, 0.17]) faces(kit, [[V(wx + d, deckY + 0.05, wn - 0.24), V(wx + d, deckY + 0.05, wn + 0.24), V(wx + d, deckY + 0.76, wn + 0.07), V(wx + d, deckY + 0.76, wn - 0.07)]], STEEL, true);
        kit.box(0.4, 0.04, 0.52, P, STEEL, wx, deckY + 0.07, wn);
        kit.add(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 10).rotateZ(Math.PI / 2), P, 0x55524c, place(wx, deckY + 0.62, wn));
        kit.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14).rotateZ(Math.PI / 2), P, 0x3f5145, place(wx - s * 0.2, deckY + 0.62, wn));
        wire(kit, V(wx + s * 0.16, deckY + 0.62, wn), V(wx + s * 0.27, deckY + 0.62, wn), 0.02, STEEL, 4);
        wire(kit, V(wx + s * 0.26, deckY + 0.62, wn), V(wx + s * 0.26, deckY + 0.4, wn + 0.2), 0.02, STEEL, 4);
        wire(kit, V(wx, deckY + 0.7, wn), V(s * (half - 0.4), deckY + 2.95, z), 0.018, STEEL, 4);
      }
      // Her name, white on the face of the timber strake, between two tyres.
      painted(kit, 'DARTMOUTH FERRY FLOAT II', 2.3, 0.12, K67.white, (u, v) => V(s * (beam / 2 + 0.125), deckY - 0.41 + v, -1.25 - s * (u - 1.15)));
    }
  });
  g.add(nearOnly(kit.build('float')));
  // Cars two abreast in three rows, foot passengers on the walkways (src/render/deckLoad.ts).
  const layout: DeckLayout = {
    deckY: deckY + 0.02,
    deckL,
    lanes: [-1, 1].map((s) => ({ x: s * 1.45, z: [-1, 0, 1].map((k) => k * 5.6) })),
    walks: [-1, 1].map((s) => ({ x: s * (beam / 2 - walk / 2 - 0.05), y: 0.06 })),
  };
  g.userData.deckLayout = layout;
  // The ramps, hinged at her ends: timber-planked steel, no hazard paint, and the chains up to the posts' beam.
  const R = FERRY_RAMPS['tug-float']!;
  const plate = R.reach - 0.05;
  for (const end of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.name = end < 0 ? 'ramp-bow' : 'ramp-stern';
    pivot.position.set(0, deckY, end * (length / 2 - R.hinge));
    const rk = new Kit();
    const w = 2 * half - 0.3;
    rk.box(w, 0.16, plate, VMAT.paint, 0x5e5446, 0, 0, (end * plate) / 2);
    for (let k = 0; k < 5; k++) rk.box(w, 0.04, 0.08, VMAT.paint, 0x3a3631, 0, 0.09, end * (0.4 + k * 0.7));
    for (const s of [-1, 1]) rk.box(0.12, 0.3, plate, VMAT.paint, K67.black, s * (w / 2 + 0.06), 0.1, (end * plate) / 2);
    // (ships2) Near to: her planks' seams, the hinge's knuckles, a lip of steel, rust where the cars' wheels run.
    rk.drawing(() => {
      for (let k = 1; k < 9; k++) rk.box(w - 0.02, 0.012, 0.03, VMAT.paint, 0x322c22, 0, 0.079, (end * plate * k) / 9);
      for (let x = -w / 2 + 0.3; x < w / 2; x += 0.55) rk.box(0.2, 0.18, 0.16, VMAT.paint, 0x2b2e33, x, 0, end * 0.02);
      rk.box(w, 0.05, 0.14, VMAT.paint, 0x55524c, 0, 0.07, end * (plate - 0.08));
      for (const s of [-1, 1]) rk.box(0.5, 0.008, plate - 0.3, VMAT.paint, 0x4d4030, s * 1.45, 0.112, (end * plate) / 2);
    });
    pivot.add(nearOnly(rk.build('ramp')));
    g.add(pivot);
    // Gull Britannia: (the lead, O-68) the ramp's two chains, from its lip to the sheaves on the gallows beam, laid
    // between the two wherever the ramp is (layChains, each frame through `sync`). As rods fixed to the ramp they
    // never met the beam, and with the ramp down on a slip they leaned out over the water with nothing at their heads.
    const ck = new Kit();
    for (const s of [-1, 1]) ck.rod(V(s * (half - 0.4), 0, 0), V(s * (half - 0.4), 1, 0), 0.03, VMAT.paint, 0x2b2e33, 4);
    const chains = ck.build('ramp-chains');
    chains.name = end < 0 ? 'chains-bow' : 'chains-stern';
    chains.userData.chain = { lip: [0.15, end * (plate - 0.2)], top: [deckY + 2.9, end * (deckL / 2 - 0.4)] } satisfies ChainRun;
    g.add(chains);
    layChains(chains, pivot);
  }
  // Gull Britannia: (ships) the tug's lashings: her head rope, made fast amidships, and a line from her quarter to the
  // float's corner bollard, laid each frame to where the tug is (syncFloat). Drawing only: never measured.
  const ropes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x9c8a62, roughness: 0.95 }), 2);
  ropes.name = 'lashings';
  ropes.userData = { solidCount: 0, deckY, beam, end: deckL / 2 - 1.1 } satisfies Lashings;
  ropes.count = 0;
  // Culled about the float's middle: the tug is never further than this.
  ropes.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 18);
  g.add(ropes);
  g.add(bowWave(blunt(beam / 2, length / 2 - 0.9), beam * 0.6, { double: true, heap: 1.6 }));
  navLights(g, { length: deckL, beam, mastY: deckY + 3.4, mastZ: deckL / 2 - 0.4, sideY: deckY + 2.4, role: 'towed-alongside' });
  return g;
}

/** A ramp's chains: the lip's place in the ramp's own frame (y, z) and the sheaves' in the vessel's (y, z). */
interface ChainRun {
  lip: [number, number];
  top: [number, number];
}

/** Lay a ramp's pair of chains (unit rods along y) from its lip, wherever the ramp has turned to, up to the sheaves. */
function layChains(chains: THREE.Object3D, ramp: THREE.Object3D): void {
  const c = chains.userData.chain as ChainRun;
  const a = ramp.rotation.x;
  // The lip in the vessel's frame: the ramp's own point turned about its hinge.
  const y = ramp.position.y + c.lip[0] * Math.cos(a) - c.lip[1] * Math.sin(a);
  const z = ramp.position.z + c.lip[0] * Math.sin(a) + c.lip[1] * Math.cos(a);
  const dy = c.top[0] - y;
  const dz = c.top[1] - z;
  chains.position.set(0, y, z);
  chains.rotation.set(Math.atan2(dz, dy), 0, 0);
  chains.scale.set(1, Math.hypot(dy, dz), 1);
}

/** What the lashings' mesh carries: nothing of it is solid, and where the float's bollards are. */
interface Lashings {
  solidCount: number;
  deckY: number;
  beam: number;
  end: number;
}

/** Lay the tug's two lines from her bitts to the float's bollards, wherever the tug is in the float's frame. */
function layLashings(ropes: THREE.InstancedMesh, s: VesselState): void {
  const l = ropes.userData as unknown as Lashings;
  const [c, sn] = [Math.cos(s.heading), Math.sin(s.heading)];
  ropes.count = 0;
  if (!s.tug) return;
  const [de, dn] = [s.tug.e - s.e, s.tug.n - s.n];
  const at = V(de * c - dn * sn, 0, -(de * sn + dn * c));
  const turn = -(s.tug.heading - s.heading);
  const side = Math.sign(at.x) || 1;
  // Which of the float's ends the tug's stern lies towards, and her quarter next the float.
  const aft = Math.sign(Math.cos(turn)) || 1;
  const on = (x: number, y: number, z: number) => V(x, y, z).applyAxisAngle(UPV, turn).add(at);
  const runs: [THREE.Vector3, THREE.Vector3][] = [[on(0, 1.15, -3.4), V(side * (l.beam / 2 - 0.1), l.deckY + 0.1, aft * 1.2)]];
  // The stern line only while she lies alongside: it is let go for the swing.
  if (Math.abs(Math.sin(turn)) < 0.1) runs.push([on(-side * aft * 1.1, 0.95, 4), V(side * (l.beam / 2 - 0.42), l.deckY + 0.32, aft * l.end)]);
  for (const [a, b] of runs) {
    const d = b.clone().sub(a);
    const len = d.length();
    if (len > 12) continue;
    ropes.setMatrixAt(ropes.count++, new THREE.Matrix4().compose(a, Q.setFromUnitVectors(UPV, d.normalize()), V(1, len, 1)));
  }
  ropes.instanceMatrix.needsUpdate = true;
  // Thin as they are, they cast nothing worth a draw in each shadow map (the traffic's view turns every mesh's shadow on).
  ropes.castShadow = false;
}

/** The Lower Ferry's float: her ramps' chains follow the ramps (the traffic's view turns those just after this), her lashings the tug. */
export function syncFloat(body: THREE.Object3D, s: VesselState): void {
  const ud = body.userData as { chains?: [THREE.Object3D, THREE.Object3D][]; ropes?: THREE.InstancedMesh };
  ud.ropes ??= body.getObjectByName('lashings') as THREE.InstancedMesh | undefined;
  if (ud.ropes) layLashings(ud.ropes, s);
  if (!ud.chains) {
    ud.chains = [];
    for (const [c, r] of [['chains-bow', 'ramp-bow'], ['chains-stern', 'ramp-stern']] as const) {
      const chains = body.getObjectByName(c);
      const ramp = body.getObjectByName(r);
      if (chains && ramp) ud.chains.push([chains, ramp]);
    }
  }
  for (const [chains, ramp] of ud.chains) layChains(chains, ramp);
}

