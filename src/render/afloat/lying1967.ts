import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, lifebuoy, place, rail } from '../vessels';
import { ensign, flyEnsign, lettering } from '../traffic';
import { flagSwing, trueWindAt, type FlagWind, type WindAt } from '../flagMotion';
import { flagYaw } from '../vane';
import { buildM5Prop } from '../../gull/view/m5props';
import { FIXED_AFLOAT_1967, type LyingKind } from '../../gull/view/river1967';
import { K67, nameOnHull, rds1967 } from './ferries1967';
import { cruiser1967 } from './cruiser1967';
import { flotillaModel, pennant } from './patrol1967';
import { FLOTILLA } from '../../gull/game/flotilla';
import { fitOut } from './fitOut';
import { buoyStand, anchor, bitts, coil, deckLight, fairlead, horn, ladder, sidelightScreen, stays, windowFrames } from './deckGear';
import { chain, door, draughtMarks, drum, halyard, lifeFloat, ventilator, weep } from './warGear';
import { nearOnly } from './nearDetail';

/**
 * The vessels lying still on the river in June 1967 (src/gull/view/river1967.ts FIXED_AFLOAT_1967, from
 * docs/1967/afloat.md): the Duke of Devonshire off Kingswear (File 5's model), the Totnes Castle with her sailing
 * school's sheds, the Kingswear Castle laid up in Old Mill Creek, a coaster on the buoys, a small tanker at Sandquay,
 * and two of the Steamboat Company's white boats against Town Jetty. Each is one model, built once; a mission that
 * draws one of them itself hides ours by name (Mission.hiddenVessels).
 * Model frame: x starboard, y up (0 the waterline), bow towards -z; placed at (e, n), turned by her heading.
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A paddler's name on her box: between these radii from the axle (m), over this much of the half-circle (rad). */
const BOX_NAME = { r0: 1.3, r1: 1.68, span: 2.25 };

/**
 * A name round the rim of a paddle box: a strip between two radii about the origin, in the plane x = 0, facing
 * `side` (+1 starboard), read left to right over the top of the arc by someone abeam (the bow at -z).
 */
export function nameArc(r0: number, r1: number, span: number, side: number, segs = 18): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const nrm: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    // From the reader's left (f = 0) over the top to the right; the reader's right is the bow on starboard.
    const a = Math.PI / 2 + (0.5 - f) * span;
    for (const v of [0, 1]) {
      const r = v ? r1 : r0;
      pos.push(0, Math.sin(a) * r, -side * Math.cos(a) * r);
      uv.push(f, v);
      nrm.push(side, 0, 0);
    }
    if (i < segs) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setIndex(idx);
  return geo;
}

/**
 * A Dart paddler of 1923–24 (34.7 m, 5.3 m in the hull, 8.5 m over the boxes): black hull with a white band at the
 * deck edge, white paddle-box faces with black slots, black saloon sides, a buff funnel with a black top. Laid up:
 * no people, no smoke, rust down her sides. `sheds`: the Totnes Castle as the sailing school's accommodation ship, a
 * big pale two-storey timber shed over her midships and after deck, a funnel stump, no bridge.
 */
export function paddler1967(length: number, beamOver: number, sheds: boolean, name = ''): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  const hb = Math.min(5.3, beamOver * 0.62);
  const h = hull(kit, {
    length, beam: hb, freeboard: 1.2, draft: 1.2, sheerBow: 0.75, sheerStern: 0.35, stemRake: 0.35, entry: 0.42, transom: 0.6, transomRake: 0.3, flare: 0.04, bulwark: 0.8,
    colours: { bottom: K67.antifouling, boot: 0x3a2a22, topsides: K67.black, deck: 0x6e6252, bulwarkInside: 0xd9d4c6, stripe: 0xd9d4c6 },
    bootTop: 0.15, stripe: [0.1, 0.0],
  });
  const L = length;
  const deck = h.deck(0);
  // Rust down her sides from the scuppers.
  for (const s of [-1, 1]) for (let z = -L * 0.38; z < L * 0.4; z += 2.9) kit.box(0.02, 0.7, 0.18, VMAT.paint, 0x6a3a22, s * (h.half(z) + 0.01), h.sheer(z) - 0.75, z);
  // The paddle boxes: half-discs outboard either side, white faces with black slots, sponsons fore and aft.
  const R = 1.9;
  const axle = 0.75;
  const outer = beamOver / 2;
  const boxW = outer - hb / 2 + 0.1;
  for (const side of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(-R, 0);
    shape.absarc(0, 0, R, Math.PI, 0, true);
    shape.lineTo(-R, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: boxW, bevelEnabled: false, curveSegments: 14 });
    geo.rotateY(Math.PI / 2);
    kit.add(geo, VMAT.paint, 0xd9d4c6, place(side > 0 ? hb / 2 - 0.1 : -outer, axle, 0));
    const xo = side * (outer + 0.01);
    // The slots stop short of the rim, which carries her name (BOX_NAME).
    for (let k = 1; k <= 7; k++) {
      const a = (k / 8) * Math.PI;
      kit.rod(V(xo, axle + Math.sin(a) * 0.4, Math.cos(a) * 0.4), V(xo, axle + Math.sin(a) * (BOX_NAME.r0 - 0.14), Math.cos(a) * (BOX_NAME.r0 - 0.14)), 0.07, VMAT.paint, 0x1a1a1a, 4);
    }
    for (const z of [-R - 1.2, R + 1.2]) kit.box(boxW, 0.12, 2.4, VMAT.paint, 0x6e6252, side * (hb / 2 + boxW / 2 - 0.1), deck, z);
  }
  if (sheds) {
    // The school's shed: two storeys of pale boarding over midships and aft, small windows, a felt roof.
    cabin(kit, { z: L * 0.08, y: deck, length: L * 0.55, width: hb - 0.5, height: 2.4, rFront: 0.05, rBack: 0.05, colour: 0xddd6c2, windows: [0.45, 0.75], roof: { overhang: 0.2, thickness: 0.1, colour: 0x3b3a36 } });
    cabin(kit, { z: L * 0.12, y: deck + 2.5, length: L * 0.4, width: hb - 0.7, height: 2.1, rFront: 0.05, rBack: 0.05, colour: 0xddd6c2, windows: [0.4, 0.75], roof: { overhang: 0.25, thickness: 0.1, colour: 0x3b3a36 } });
    kit.add(new THREE.CylinderGeometry(0.55, 0.6, 1.4, 14), VMAT.paint, 0xd2ae62, place(0, deck + 0.7, -L * 0.17));
    // A gangway ladder over her side and washing on a line: lived in.
    kit.rod(V(hb / 2, deck + 0.9, -L * 0.3), V(hb / 2 + 1.2, 0.2, -L * 0.3 + 0.8), 0.05, VMAT.paint, 0x6e6252, 4);
    kit.rod(V(-0.8, deck + 1.9, -L * 0.42), V(-0.8, deck + 1.9, -L * 0.25), 0.01, VMAT.paint, 0xdddddd, 3);
    for (let k = 0; k < 4; k++) kit.box(0.02, 0.5, 0.5, VMAT.canvas, [0xe8e4da, 0x6b7f99, 0xe8e4da, 0xa33a2a][k]!, -0.8, deck + 1.62, -L * 0.4 + k * 0.6);
  } else {
    // Black saloons fore and aft, the bridge across the boxes, the tall raked buff funnel with a black top, a mast.
    for (const [z, l] of [[-L * 0.2, L * 0.26], [L * 0.19, L * 0.24]] as const) cabin(kit, { z, y: deck, length: l, width: hb - 0.9, height: 2.0, rFront: 0.4, rBack: 0.4, colour: 0x2a2624, windows: [0.4, 0.85], roof: { overhang: 0.2, thickness: 0.1, colour: 0xb9b2a2 } });
    const by = axle + R + 0.08;
    kit.box(beamOver, 0.12, 1.4, VMAT.paint, 0x6e6252, 0, by, 0.1);
    rail(kit, [V(-outer, by, -0.6), V(outer, by, -0.6)], 1.0, { spacing: 1.0, colour: 0xd9d4c6 });
    const rake = (6 * Math.PI) / 180;
    kit.add(new THREE.CylinderGeometry(0.58, 0.62, 6.4, 16), VMAT.paint, 0xd2ae62, place(0, deck + 3.4, -2.0, 0, -rake));
    kit.add(new THREE.CylinderGeometry(0.58, 0.58, 0.9, 16), VMAT.paint, 0x1a1a1a, place(0, deck + 6.9, -2.4, 0, -rake));
    kit.rod(V(0, deck + 2.1, -L * 0.27), V(0, deck + 8.2, -L * 0.27), 0.08, VMAT.paint, 0x8a6a48, 6);
    // A tarpaulin over the forward hatch, green with weather.
    kit.box(2.2, 0.3, 2.6, VMAT.canvas, 0x4a5640, 0, h.deck(-L * 0.38) + 0.15, -L * 0.38);
  }
  for (const s of [-1, 1]) lifebuoy(kit, s * (hb / 2 - 0.4), deck + 1.2, -L * 0.05, s);
  // Gull Britannia: (vessels) her gear, drawing only and drawn close to (deckGear.ts, nearDetail.ts): her plating's
  // seams, bitts and fairleads at the bow and the quarters, an anchor in each hawse, the mooring lines' bights on deck.
  kit.drawing(() => {
    fitOut(kit, h, { L, topsides: K67.black, strake: 0xd9d4c6, seams: 'plating', weed: true, cleats: false });
    for (const z of [-L / 2 + 2.2, L / 2 - 1.8]) {
      bitts(kit, 0, h.deck(z), z, 0x1a1a1a, { yaw: Math.PI / 2, r: 0.11, h: 0.42 });
      for (const s of [-1, 1]) fairlead(kit, s * Math.max(0.3, h.deckHalf(z + (z < 0 ? -0.9 : 0.6)) - 0.05), h.sheer(z + (z < 0 ? -0.9 : 0.6)), z + (z < 0 ? -0.9 : 0.6), 0x1a1a1a);
    }
    for (const s of [-1, 1]) anchor(kit, s * h.half(-L / 2 + 1.9), h.sheer(-L / 2 + 1.9) - 1.0, -L / 2 + 1.9, s, 0.6);
    coil(kit, -0.9, h.deck(L / 2 - 2.6), L / 2 - 2.6, 0.32);
    // (craft3) Stands for the lifebuoys amidships, where there is neither rail nor wall.
    for (const s of [-1, 1]) buoyStand(kit, s * (hb / 2 - 0.4), deck + 1.2, -L * 0.05, s, deck);
  });
  g.add(nearOnly(kit.build(sheds ? 'totnes-castle' : 'kingswear-castle'), 70));
  // Her name in an arc of letters round each paddle box's rim, over the slots, black on white. (It was drawn
  // straight across the box and across the slots, where it could not be read.)
  for (const s of [-1, 1]) {
    const m = lettering(name, BOX_NAME.span * (BOX_NAME.r0 + BOX_NAME.r1) * 0.5, BOX_NAME.r1 - BOX_NAME.r0, '#1a1a1a', '700 108px Georgia, serif');
    if (!m) break;
    m.geometry.dispose();
    m.geometry = nameArc(BOX_NAME.r0, BOX_NAME.r1, BOX_NAME.span, s);
    m.position.set(s * (outer + 0.015), axle, 0);
    g.add(m);
  }
  // And on her bows.
  nameOnHull(g, h, name, -L * 0.36, { width: 3.4, height: 0.36, drop: 0.45 });
  return g;
}

/**
 * A North Sea coaster of the 1950s–60s, about 49 m by 8 m, loaded with timber for Totnes: raised forecastle, a long
 * well deck with two hatches, a mast with derricks between them, the bridge and engine room aft with a short funnel.
 * Black hull, red bottom, white bridge, buff funnel with a black top (the reference's look; her flag not drawn).
 */
export function coaster1967(length: number, beam: number): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  const h = hull(kit, {
    length, beam, freeboard: 1.3, draft: 3.0, sheerBow: 1.6, sheerStern: 0.9, stemRake: 1.6, entry: 0.32, transom: 0.7, transomRake: -0.8, sternRise: 0.15,
    flare: 0.06, bulwark: 0.9, colours: { bottom: 0x7a2420, boot: 0x7a2420, topsides: K67.black, deck: 0x6b5a48, bulwarkInside: 0x3a3836, stripe: 0xeeece4 },
    bootTop: 0.4, stripe: [0.1, 0.0], stations: 30, sections: 12,
  });
  const L = length;
  // The forecastle: a raised deck forward with a windlass.
  kit.box(beam * 0.78, 1.1, L * 0.12, VMAT.paint, K67.black, 0, h.deck(-L * 0.42) + 0.55, -L * 0.42);
  kit.box(1.4, 0.5, 0.8, VMAT.paint, 0x3a3836, 0, h.deck(-L * 0.42) + 1.35, -L * 0.42);
  // Two hatches with tarpaulins, deck timber stacked on them, the mast and derricks between.
  for (const z of [-L * 0.22, L * 0.04]) {
    kit.box(beam - 2.4, 0.9, L * 0.17, VMAT.paint, 0x3e4a3a, 0, h.deck(z) + 0.45, z);
    kit.box(beam - 2.8, 0.8, L * 0.15, VMAT.paint, 0xb89a6a, 0, h.deck(z) + 1.3, z);
  }
  const mz = -L * 0.09;
  kit.rod(V(0, h.deck(mz), mz), V(0, h.deck(mz) + 11, mz), 0.18, VMAT.paint, 0xd8c9a0, 8);
  for (const d of [-1, 1]) kit.rod(V(0, h.deck(mz) + 1.5, mz), V(0, h.deck(mz) + 7.5, mz + d * 5.5), 0.1, VMAT.paint, 0xd8c9a0, 6);
  // The bridge and engine room aft: white, two decks, a short funnel, a mast on the bridge.
  const bz = L * 0.33;
  const by = h.deck(bz);
  cabin(kit, { z: bz, y: by, length: L * 0.22, width: beam - 1.0, height: 2.3, rFront: 0.2, rBack: 0.2, colour: 0xeeece4, windows: [0.45, 0.8], roof: { overhang: 0.2, thickness: 0.12, colour: 0xd8d4c8 } });
  cabin(kit, { z: bz - L * 0.04, y: by + 2.42, length: L * 0.09, width: beam - 1.8, height: 2.0, rFront: 0.15, rBack: 0.15, colour: 0xeeece4, windows: [0.4, 0.85], front: [0.35, 0.88], roof: { overhang: 0.3, thickness: 0.1, colour: 0xd8d4c8 } });
  kit.add(new THREE.CylinderGeometry(0.75, 0.85, 2.6, 14), VMAT.paint, K67.buff, place(0, by + 3.7, bz + L * 0.06));
  kit.add(new THREE.CylinderGeometry(0.76, 0.76, 0.6, 14), VMAT.paint, 0x1a1a1a, place(0, by + 5.3, bz + L * 0.06));
  kit.rod(V(0, by + 4.5, bz - L * 0.04), V(0, by + 8.5, bz - L * 0.04), 0.07, VMAT.paint, 0xeeece4, 6);
  for (const s of [-1, 1]) lifebuoy(kit, s * (beam / 2 - 0.6), by + 3.2, bz - L * 0.02, s);
  ensign(g, kit, 0, h.sheer(L / 2 - 0.4), L / 2 - 0.5);
  // Gull Britannia: (vessels) her gear, drawing only and drawn close to: her plating, the mast's stays and the
  // derricks' topping lifts, a ladder up the forecastle's break and the bridge front, bitts and fairleads, an anchor in
  // each hawse.
  kit.drawing(() => {
    fitOut(kit, h, { L, topsides: K67.black, strake: 0x3a3836, seams: 'plating', weed: true, cleats: false });
    // (craft3) The bridge deck's lifebuoys on stands: they hung a foot off the wheelhouse.
    for (const s of [-1, 1]) buoyStand(kit, s * (beam / 2 - 0.6), by + 3.2, bz - L * 0.02, s, by + 2.42);
    const top = V(0, h.deck(mz) + 10.6, mz);
    stays(kit, top, [-1, 1].flatMap((s) => [V(s * (beam / 2 - 0.4), h.sheer(mz - 1.5), mz - 1.5), V(s * (beam / 2 - 0.4), h.sheer(mz + 2.5), mz + 2.5)]), 0x2b2d30, 0.018);
    for (const d of [-1, 1]) kit.rod(V(0, h.deck(mz) + 9.8, mz), V(0, h.deck(mz) + 7.5, mz + d * 5.5), 0.014, VMAT.paint, 0x2b2d30, 3);
    for (const s of [-1, 1]) {
      ladder(kit, V(s * 1.6, h.deck(-L * 0.36), -L * 0.36 + 0.1), V(s * 1.6, h.deck(-L * 0.36) + 1.1, -L * 0.36 + 0.1), 0.4, 0xd8c9a0);
      anchor(kit, s * h.half(-L / 2 + 2.6), h.sheer(-L / 2 + 2.6) - 1.3, -L / 2 + 2.6, s, 0.8);
      for (const z of [-L * 0.32, L * 0.44]) fairlead(kit, s * Math.max(0.3, h.deckHalf(z) - 0.08), h.sheer(z), z, 0x2b2b2b, 0, 0.36);
    }
    for (const z of [-L * 0.3, L * 0.43]) bitts(kit, 0, h.deck(z), z, 0x2b2b2b, { yaw: Math.PI / 2, r: 0.13, h: 0.45 });
    ladder(kit, V(0.9, by + 2.42, bz - L * 0.04 - L * 0.045 - 0.1), V(0.9, by + 4.4, bz - L * 0.04 - L * 0.045 - 0.1), 0.4, 0xeeece4);
  });
  g.add(nearOnly(kit.build('coaster'), 80));
  return g;
}

/**
 * A small coastal tanker with fuel for the College, about 40 m by 7.5 m: a low hull, the deck trunk and its pipework
 * and catwalk forward, the bridge and funnel aft. Black hull, white bridge, a buff funnel (her company's band not drawn).
 */
export function tanker1967(length: number, beam: number): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  const h = hull(kit, {
    length, beam, freeboard: 0.9, draft: 2.6, sheerBow: 1.1, sheerStern: 0.5, stemRake: 1.3, entry: 0.32, transom: 0.7, transomRake: -0.7, sternRise: 0.15,
    flare: 0.05, bulwark: 0.3, colours: { bottom: 0x7a2420, boot: 0x7a2420, topsides: K67.black, deck: 0x5a3a2a, bulwarkInside: 0x3a3836 },
    bootTop: 0.3, stations: 30, sections: 12,
  });
  const L = length;
  // The trunk along her middle, the pipes along it, the catwalk above, the valves.
  const t0 = -L * 0.36;
  const t1 = L * 0.18;
  kit.box(beam * 0.55, 0.7, t1 - t0, VMAT.paint, 0x5a3a2a, 0, h.deck(0) + 0.35, (t0 + t1) / 2);
  for (const x of [-1.6, -1.3, 1.3]) kit.rod(V(x, h.deck(0) + 0.25, t0), V(x, h.deck(0) + 0.25, t1), 0.08, VMAT.paint, 0x2b2b2b, 5);
  kit.box(0.9, 0.06, t1 - t0, VMAT.paint, 0x6b6560, 0, h.deck(0) + 2.0, (t0 + t1) / 2);
  for (let z = t0; z <= t1; z += 3) kit.rod(V(0, h.deck(0) + 0.7, z), V(0, h.deck(0) + 2.0, z), 0.05, VMAT.paint, 0x6b6560, 4);
  for (let z = t0 + 2; z < t1; z += 4.5) kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 8), VMAT.paint, 0xb0402a, place(-1.3, h.deck(0) + 0.9, z));
  // Bridge and funnel aft, a short mast forward.
  const bz = L * 0.34;
  const by = h.deck(bz);
  cabin(kit, { z: bz, y: by, length: L * 0.2, width: beam - 1.0, height: 2.2, rFront: 0.2, rBack: 0.2, colour: 0xeeece4, windows: [0.45, 0.8], roof: { overhang: 0.2, thickness: 0.1, colour: 0xd8d4c8 } });
  cabin(kit, { z: bz - L * 0.04, y: by + 2.3, length: L * 0.08, width: beam - 1.8, height: 1.9, rFront: 0.15, rBack: 0.15, colour: 0xeeece4, windows: [0.4, 0.85], front: [0.35, 0.88], roof: { overhang: 0.25, thickness: 0.1, colour: 0xd8d4c8 } });
  kit.add(new THREE.CylinderGeometry(0.6, 0.7, 2.2, 14), VMAT.paint, K67.buff, place(0, by + 3.4, bz + L * 0.06));
  kit.add(new THREE.CylinderGeometry(0.61, 0.61, 0.5, 14), VMAT.paint, 0x1a1a1a, place(0, by + 4.75, bz + L * 0.06));
  kit.rod(V(0, h.deck(-L * 0.4), -L * 0.4), V(0, h.deck(-L * 0.4) + 6, -L * 0.4), 0.08, VMAT.paint, 0xeeece4, 6);
  ensign(g, kit, 0, h.sheer(L / 2 - 0.4), L / 2 - 0.5);
  // Gull Britannia: (vessels) her gear, drawing only and drawn close to: her plating, the catwalk's handrails, bitts and
  // fairleads, an anchor in each hawse, a ladder up the bridge front.
  kit.drawing(() => {
    fitOut(kit, h, { L, topsides: K67.black, strake: 0x3a3836, seams: 'plating', weed: true, cleats: false });
    for (const s of [-1, 1]) {
      rail(kit, [V(s * 0.42, h.deck(0) + 2.03, t0), V(s * 0.42, h.deck(0) + 2.03, t1)], 0.9, { spacing: 1.5, colour: 0x6b6560, material: VMAT.paint, r: 0.022 });
      anchor(kit, s * h.half(-L / 2 + 2.2), h.sheer(-L / 2 + 2.2) - 1.0, -L / 2 + 2.2, s, 0.7);
      for (const z of [-L * 0.42, L * 0.45]) fairlead(kit, s * Math.max(0.3, h.deckHalf(z) - 0.08), h.sheer(z), z, 0x2b2b2b, 0, 0.34);
    }
    for (const z of [-L * 0.4 + 1.2, L * 0.44]) bitts(kit, 0, h.deck(z), z, 0x2b2b2b, { yaw: Math.PI / 2, r: 0.12, h: 0.42 });
    ladder(kit, V(-1.0, by, bz - L * 0.1 - 0.12), V(-1.0, by + 2.3, bz - L * 0.1 - 0.12), 0.4, 0xeeece4);
  });
  g.add(nearOnly(kit.build('tanker'), 80));
  return g;
}

/**
 * Gull Britannia: (garrison) the boom off S-197's berth: a harbour boom of the time, not a lane line (review 4, U-9;
 * decision D24). A row of steel drums, tarred black and rusting at the waterline, two of them with a white band and a
 * stencilled number (a band and a block, which read as one from the shore), lashed between two timber baulks along
 * their sides, a wire hawser over their tops with its droppers, the net's head rope and its corks along the berth side,
 * and at each end a dan buoy: a black drum with a cage topmark and a red lamp in the cage.
 * (look3) The solid shape is measured from this model (src/gull/view/solidShapes.ts): every part added here is thinner
 * than the shape's `open` or inside the old drums' outline, so the measured shape is the same as the red and white
 * boom's (checked by agent look3; no bake). Keep it so, or bake.
 */
export function boom1967(length: number): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  const n = Math.round(length / 2.4);
  const TAR = [0x1f1e1d, 0x262321, 0x1b1c1d, 0x2b2622];
  const RUST = 0x5b2f1d;
  const step = (length - 2.4) / (n - 1);
  for (let i = 0; i < n; i++) {
    const z = -length / 2 + 1.2 + i * step;
    // The drum (the old float's size: the boom's solid), tar black, a rust boot at the water.
    kit.add(new THREE.CylinderGeometry(0.55, 0.55, 1.9, 10).rotateX(Math.PI / 2), VMAT.paint, TAR[(i * 7) % TAR.length]!, place(0, 0.18, z));
    for (const sx of [-1, 1]) kit.box(0.02, 0.16, 1.84, VMAT.paint, RUST, sx * 0.535, 0.06, z);
    // Two drums marked: a white band round the middle and a number block on the side towards the river.
    if (i === 6 || i === n - 8) {
      kit.add(new THREE.CylinderGeometry(0.556, 0.556, 0.3, 10, 1, true).rotateX(Math.PI / 2), VMAT.paint, 0xd8d4c6, place(0, 0.18, z - 0.45));
      kit.box(0.02, 0.3, 0.5, VMAT.paint, 0xd8d4c6, 0.553, 0.32, z + 0.35);
      kit.box(0.02, 0.3, 0.5, VMAT.paint, 0xd8d4c6, -0.553, 0.32, z + 0.35);
    }
  }
  // The timber baulks along both sides, lashed to the drums (weathered, almost black where the water reaches).
  for (const s of [-1, 1]) {
    kit.box(0.16, 0.18, length - 1.4, VMAT.paint, 0x4a3b2c, s * 0.5, 0.27, 0);
    for (let i = 0; i < n; i++) kit.box(0.04, 0.3, 0.06, VMAT.paint, 0x2b2b2b, s * 0.56, 0.22, -length / 2 + 1.2 + i * step + 0.5);
  }
  // The wire hawser over the tops and its droppers, as before.
  kit.rod(V(0, 0.78, -length / 2 + 0.6), V(0, 0.78, length / 2 - 0.6), 0.04, VMAT.paint, 0x2b2b2b, 5);
  for (let z = -length / 2 + 1.2; z < length / 2 - 1; z += 2.4) kit.rod(V(0, 0.2, z), V(0, 0.78, z), 0.03, VMAT.paint, 0x2b2b2b, 4);
  // The anti-submarine net's head rope on the berth side (-x), corks along it, its first mesh showing at the water.
  kit.rod(V(-0.7, 0.06, -length / 2 + 0.8), V(-0.7, 0.06, length / 2 - 0.8), 0.025, VMAT.paint, 0x3a3a34, 4);
  for (let z = -length / 2 + 2.4; z < length / 2 - 1.5; z += 1.2) kit.add(new THREE.SphereGeometry(0.07, 6, 4), VMAT.paint, 0x8a6a42, place(-0.7, 0.08, z));
  for (let z = -length / 2 + 1.6; z < length / 2 - 1.2; z += 0.6) kit.rod(V(-0.7, 0.06, z), V(-0.7, -0.5, z + 0.3), 0.015, VMAT.paint, 0x33382f, 3);
  // The dan buoys at the ends: a black drum, a cage topmark (the solid's post, as before), a red lamp inside it.
  for (const s of [-1, 1]) {
    const z = s * (length / 2 + 0.6);
    kit.add(new THREE.CylinderGeometry(0.7, 0.8, 1.2, 12), VMAT.paint, 0x1f1e1d, place(0, 0.3, z));
    kit.add(new THREE.CylinderGeometry(0.72, 0.74, 0.22, 12, 1, true), VMAT.paint, RUST, place(0, 0.12, z));
    kit.add(new THREE.CylinderGeometry(0.71, 0.71, 0.18, 12, 1, true), VMAT.paint, 0xd8d4c6, place(0, 0.66, z));
    for (const a of [0, Math.PI / 2]) kit.box(0.06, 1.3, 1.1, VMAT.paint, 0x1b1b1b, 0, 1.5, z, a);
    kit.add(new THREE.SphereGeometry(0.14, 8, 6), VMAT.paint, 0xe0402a, place(0, 1.95, z));
  }
  g.add(kit.build('boom'));
  return g;
}

/**
 * Gull Britannia: (garrison) the picket boat: an 11 m grey harbour launch of the garrison's, a wheelhouse aft of
 * amidships with a searchlight on its roof, a canvas dodger forward, a lifebuoy, fenders out, the occupation's ensign.
 * Lying to the boom, her crew below at their tea.
 */
export function picket1967(length: number, beam: number): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  // (airnavy) Her glass drawn in the paint, as the patrol vessels' is: one draw fewer.
  kit.flat = true;
  // Gull Britannia: (craft) her grey is flat paint (VMAT.matt), not the sky's mirror.
  kit.paint = VMAT.matt;
  const grey = 0x7d8488;
  const h = hull(kit, {
    length, beam, freeboard: 0.9, draft: 1.1, sheerBow: 0.5, sheerStern: 0.15, stemRake: 0.6, entry: 0.4, transom: 0.8, transomRake: -0.2, sternRise: 0.1,
    flare: 0.08, bulwark: 0.25, colours: { bottom: 0x7a2420, boot: 0x2b2b2b, topsides: grey, deck: 0x6b6a64, bulwarkInside: grey },
    bootTop: 0.15, stations: 30, sections: 10,
  });
  const L = length;
  const wz = L * 0.08;
  const wy = h.deck(wz);
  cabin(kit, { z: wz, y: wy, length: L * 0.28, width: beam - 0.9, height: 1.7, rFront: 0.12, rBack: 0.12, colour: 0x9aa1a4, windows: [0.5, 0.85], front: [0.45, 0.9], roof: { overhang: 0.15, thickness: 0.08, colour: 0x5d6366 } });
  // The searchlight on the wheelhouse roof, and a short mast with a lamp.
  kit.add(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 12), VMAT.paint, 0x3d4640, place(0, wy + 1.9, wz - L * 0.08));
  kit.add(new THREE.CylinderGeometry(0.22, 0.22, 0.38, 16).rotateX(Math.PI / 2), VMAT.paint, 0x3d4640, place(0, wy + 2.2, wz - L * 0.1));
  kit.rod(V(0, wy + 1.8, wz + L * 0.06), V(0, wy + 4.0, wz + L * 0.06), 0.04, VMAT.paint, 0xeeece4, 5);
  // A dodger forward and a number on her bow.
  kit.box(beam - 1.0, 0.5, 0.06, VMAT.paint, 0x5a5e4a, 0, h.deck(-L * 0.2) + 0.25, -L * 0.2);
  const house = (beam - 0.9) / 2;
  // (airnavy) Against the wheelhouse's side: it hung a hand's breadth off it.
  lifebuoy(kit, house + 0.06, wy + 0.5, wz + L * 0.07, 1);
  for (const z of [-L * 0.15, L * 0.2]) for (const s of [-1, 1]) kit.add(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8), VMAT.paint, 0x2b2b2b, place(s * (beam / 2 + 0.1), h.sheer(z) - 0.4, z));
  ensign(g, kit, 0, h.sheer(L / 2 - 0.3), L / 2 - 0.4);
  // (airnavy) What a gull on her wheelhouse sees of a launch that works: her windows framed, her door, lamps, horn and
  // aerial, the engine's casing aft with its ventilators and exhaust, bollards, an anchor in its chocks, ropes, her
  // number, her marks. Drawing only, and near to.
  kit.drawing(() => {
    const RIM = 0x565e63;
    const DARK = 0x33373a;
    const roof = wy + 1.78;
    const [z0, z1] = [wz - L * 0.14, wz + L * 0.14];
    fitOut(kit, h, { L, topsides: grey, strake: 0x2e2f2e, seams: 'carvel', cleats: false, weed: true, points: 26, hatch: { z: -L * 0.33, w: 0.6, l: 0.6, colour: 0x7d8488 } });
    draughtMarks(kit, h, [-L / 2 + 1.0, L / 2 - 0.35], 0.05, 0.75);
    for (const s of [-1, 1]) {
      windowFrames(kit, s * house, s, wy + 0.85, wy + 1.44, z0 + 0.12, z1 - 0.12, 0.7, 0x9aa1a4, 0.012);
      sidelightScreen(kit, s * (house + 0.05), wy + 1.56, z0 + 0.5, s);
      kit.rod(V(s * (house - 0.05), roof + 0.1, z0 + 0.3), V(s * (house - 0.05), roof + 0.1, z1 - 0.3), 0.018, VMAT.paint, RIM, 5);
      for (const z of [z0 + 0.3, (z0 + z1) / 2, z1 - 0.3]) kit.rod(V(s * (house - 0.05), roof, z), V(s * (house - 0.05), roof + 0.1, z), 0.016, VMAT.paint, RIM, 4);
      for (const z of [-L * 0.4, L * 0.42]) bitts(kit, s * Math.max(0.22, h.deckHalf(z) - 0.28), h.deck(z) - 0.02, z, 0x1a1b1c, { r: 0.055, h: 0.24, gap: 0.22 });
      fairlead(kit, s * Math.max(0.12, h.half(-L * 0.44) - 0.05), h.sheer(-L * 0.44), -L * 0.44, RIM, 0, 0.26);
      // The bulwark's capping, scuppers and their streaks, the fenders' lanyards.
      const cap = h.sheerLine(s, 0.02, 0.02, 0.99);
      for (let i = 0; i + 2 < cap.length; i += 2) kit.rod(V(cap[i]!.x, cap[i]!.y + 0.015, cap[i]!.z), V(cap[i + 2]!.x, cap[i + 2]!.y + 0.015, cap[i + 2]!.z), 0.035, VMAT.paint, 0x5d6366, 5);
      for (const z of [-L * 0.24, L * 0.02, L * 0.3]) weep(kit, h, s, h.sheer(z) - 0.3, z, 0.35, 0x6a5a4c, 0.04);
      for (const z of [-L * 0.15, L * 0.2]) kit.rod(V(s * (beam / 2 + 0.1), h.sheer(z) - 0.15, z), V(s * (h.half(z) - 0.05), h.sheer(z) + 0.02, z), 0.014, VMAT.paint, 0xb59a68, 4);
    }
    // The front's posts and its wiper, the visor; the door at the back.
    for (const x of [-0.9, -0.32, 0.32, 0.9]) kit.box(0.06, 0.78, 0.04, VMAT.paint, 0x9aa1a4, x, wy + 1.14, z0 - 0.012);
    kit.rod(V(0.05, wy + 1.5, z0 - 0.03), V(-0.14, wy + 0.95, z0 - 0.03), 0.01, VMAT.paint, DARK, 4);
    kit.box(house * 2, 0.03, 0.2, VMAT.paint, 0x5d6366, 0, wy + 1.62, z0 - 0.1);
    door(kit, 0.35, wy - 0.14, z1, 0, 0x9aa1a4, 1.42);
    // The searchlight's glass, yoke and wheel; the horn; the mast's lamp, yard, aerial and stays; a float on the roof.
    const [ly, lz] = [wy + 2.2, wz - L * 0.1];
    drum(kit, 0.2, 0.2, 0.02, 16, 0xcfd6d2, 0, ly, lz - 0.2, V(0, 0, -1));
    kit.add(new THREE.TorusGeometry(0.215, 0.02, 4, 16), VMAT.paint, DARK, place(0, ly, lz - 0.19));
    for (const s of [-1, 1]) kit.rod(V(s * 0.25, wy + 2.0, lz + 0.05), V(s * 0.25, ly + 0.03, lz), 0.02, VMAT.paint, DARK, 5);
    kit.rod(V(-0.26, wy + 2.0, lz + 0.05), V(0.26, wy + 2.0, lz + 0.05), 0.025, VMAT.paint, DARK, 5);
    for (const dz of [0.06, 0.12, 0.18]) kit.add(new THREE.TorusGeometry(0.222, 0.008, 3, 14), VMAT.paint, DARK, place(0, ly, lz + dz));
    horn(kit, 0.55, roof + 0.18, z0 + 0.35);
    const mz = wz + L * 0.06;
    kit.rod(V(-0.5, wy + 3.5, mz), V(0.5, wy + 3.5, mz), 0.022, VMAT.paint, 0xeeece4, 5);
    deckLight(kit, 0, wy + 3.25, mz - 0.1);
    kit.add(new THREE.SphereGeometry(0.06, 8, 6), VMAT.paint, 0xf1ead2, place(0, wy + 4.03, mz));
    stays(kit, V(0, wy + 3.8, mz), [V(-house + 0.1, roof, z1 - 0.1), V(house - 0.1, roof, z1 - 0.1), V(0, roof, z0 + 0.7)]);
    for (const s of [-1, 1]) halyard(kit, V(s * 0.46, wy + 3.48, mz), V(s * 0.8, roof + 0.05, z1 - 0.2));
    kit.rod(V(-0.85, roof, z0 + 0.6), V(-0.85, roof + 2.1, z0 + 0.75), 0.009, VMAT.paint, 0xd8d8d0, 4);
    lifeFloat(kit, 0.25, roof + 0.12, wz + L * 0.105, 0.85, 0.7);
    // The engine's casing aft: lids, two cowls turned from the wind, a skylight; the exhaust at the waterline aft.
    const ez = L * 0.31;
    const ey = h.deck(ez) - 0.03;
    kit.box(1.1, 0.42, 1.5, VMAT.paint, 0x8a9296, 0, ey + 0.21, ez);
    for (const dz of [-0.38, 0.38]) kit.box(1.16, 0.05, 0.7, VMAT.paint, grey, 0, ey + 0.45, ez + dz);
    for (const s of [-1, 1]) ventilator(kit, s * 0.78, ey, ez - 0.55, 0.5, 0.085, 0x8a9296, Math.PI + s * 0.5);
    drum(kit, 0.07, 0.07, 0.08, 10, 0x14110f, 0.7, 0.3, L / 2 - 0.02, V(0, 0, 1));
    // The dodger's hoop and lacing; the anchor in its chocks, its cable; coils; a boat hook; a bucket.
    const dz = -L * 0.2;
    const dy = h.deck(dz);
    kit.rod(V(-beam / 2 + 0.5, dy + 0.52, dz), V(beam / 2 - 0.5, dy + 0.52, dz), 0.025, VMAT.paint, RIM, 6);
    for (const x of [-beam / 2 + 0.5, 0, beam / 2 - 0.5]) kit.rod(V(x, dy - 0.04, dz + 0.06), V(x, dy + 0.52, dz), 0.022, VMAT.paint, RIM, 5);
    const ay = h.deck(-L * 0.36) + 0.03;
    kit.box(0.06, 0.06, 0.8, VMAT.paint, 0x1a1b1c, 0.42, ay, -L * 0.35);
    kit.box(0.44, 0.05, 0.06, VMAT.paint, 0x1a1b1c, 0.42, ay, -L * 0.35 + 0.36);
    for (const e of [-1, 1]) kit.box(0.1, 0.04, 0.26, VMAT.paint, 0x1a1b1c, 0.42 + e * 0.19, ay + 0.02, -L * 0.35 + 0.22);
    chain(kit, V(0.42, ay, -L * 0.35 - 0.42), V(0.08, h.deck(-L * 0.44) + 0.02, -L * 0.44), 0.03);
    coil(kit, -0.45, h.deck(-L * 0.35) - 0.01, -L * 0.35, 0.2);
    coil(kit, -0.5, h.deck(L * 0.44) - 0.02, L * 0.44, 0.2);
    kit.rod(V(-house - 0.08, wy + 0.32, z0 + 0.1), V(-house - 0.08, wy + 0.32, z1 + 0.6), 0.02, VMAT.paint, 0xb59a68, 5);
    // (craft3) The boat hook's two crutches on the house's side.
    for (const f of [0.2, 0.75]) kit.box(0.16, 0.05, 0.05, VMAT.paint, RIM, -house - 0.05, wy + 0.29, z0 + 0.1 + (z1 + 0.5 - z0) * f);
    drum(kit, 0.1, 0.14, 0.24, 10, 0x8a1e18, 0.95, h.deck(L * 0.2) + 0.09, L * 0.2);
  });
  pennant(g, h, '14', -L * 0.3, { width: 1.2, height: 0.6, drop: 0.52, colour: '#eceae2', font: '700 460px Arial, Helvetica, sans-serif' });
  g.add(nearOnly(kit.build('picket'), 60));
  return g;
}

function modelOf(kind: LyingKind, length: number, beam: number, seed: number, name: string, id: string): THREE.Group {
  switch (kind) {
    case 'duke': {
      // File 5's model of her, with her name; its y = 0 is her waterline.
      return buildM5Prop({ id: 'duke', kind: 'paddle_steamer', pos: { e: 0, n: 0, h: 0 }, yaw: 0, data: { name: 'DUKE OF DEVONSHIRE' } });
    }
    case 'paddler-laid-up':
      return paddler1967(length, beam, false, 'KINGSWEAR CASTLE');
    case 'paddler-sheds':
      return paddler1967(length, beam, true, 'TOTNES CASTLE');
    case 'coaster':
      return coaster1967(length, beam);
    case 'tanker':
      return tanker1967(length, beam);
    case 'river-boat':
      return rds1967(length, beam, seed, false, name);
    case 'boom':
      return boom1967(length);
    case 'picket':
      return picket1967(length, beam);
    case 'cruiser':
      return cruiser1967();
    case 'flotilla': {
      // Gull Britannia: (flotilla) the patrol vessels and their crabbers (src/render/afloat/patrol1967.ts).
      const v = FLOTILLA.find((f) => f.id === id)!;
      return flotillaModel(v, v.land);
    }
  }
}

/** The vessels lying still, each by her name (FIXED_AFLOAT_1967), for the scene's floating group. */
export class Lying1967 {
  readonly group = new THREE.Group();
  private readonly byName = new Map<string, THREE.Object3D>();
  /** Their ensigns and pennants (traffic.ts `ensign`), each with where its vessel lies and how she heads. */
  private readonly flags: { pivot: THREE.Object3D; e: number; n: number; heading: number; of: THREE.Object3D }[] = [];

  constructor() {
    this.group.name = 'lying-1967';
    FIXED_AFLOAT_1967.forEach((b, i) => {
      const m = modelOf(b.kind, b.length, b.beam, 17 + i * 5, b.id.toUpperCase(), b.id);
      m.name = `lying:${b.id}`;
      m.position.set(b.e, 0, -b.n);
      m.rotation.y = -b.heading;
      m.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
        if (o.name === 'ensign') this.flags.push({ pivot: o, e: b.e, n: b.n, heading: b.heading, of: m });
      });
      this.group.add(m);
      this.byName.set(b.name, m);
      if (b.bed !== undefined) this.grounding.push({ obj: m, bed: b.bed });
    });
  }

  /** Gull Britannia: (flotilla) the vessels that take the mud at low water, with the waterline at which each does. */
  private readonly grounding: { obj: THREE.Object3D; bed: number }[] = [];

  /** Gull Britannia: (solids) each vessel by her name, where she lies, for her solid shape. */
  get vessels(): readonly { name: string; obj: THREE.Object3D; e: number; n: number; heading: number; bed?: number }[] {
    return FIXED_AFLOAT_1967.map((b) => ({ name: b.name, obj: this.byName.get(b.name)!, e: b.e, n: b.n, heading: b.heading, bed: b.bed }));
  }

  /**
   * Their flags in the true wind where each lies (a vessel lying still feels no other): downwind, hung from the hoist,
   * limp in a calm (flagMotion.ts). Until December 2026 they flew aft whatever the wind did.
   */
  update(wind: FlagWind, windAt: WindAt | undefined, time: number, waterLevel?: number): void {
    // Gull Britannia: (flotilla) a crabber at the wall's foot sits on the mud when the tide has gone (the group is at the
    // water's level; she stays at her bed's).
    if (waterLevel !== undefined) for (const g of this.grounding) g.obj.position.y = Math.max(0, g.bed - waterLevel);
    for (const f of this.flags) {
      if (!f.of.visible) continue;
      const w = trueWindAt(windAt, f.n, f.e, wind);
      const { yaw, aws } = flagYaw(w.fromDir, w.speed, f.heading, 0);
      flyEnsign(f.pivot, yaw + flagSwing(aws, time, f.e * 0.7 + f.n * 0.3), aws);
    }
  }

  /** Hide those a mission draws itself (or does not want), by name: the Duke in File 5, the river boats at night. */
  hide(names: readonly string[] | undefined): void {
    for (const [n, m] of this.byName) m.visible = !names?.includes(n);
  }
}
