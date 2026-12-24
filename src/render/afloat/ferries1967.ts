import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FERRY_RAMPS, type VesselKind, type VesselState } from '../../sim/env/traffic';
import type { DeckLayout } from '../deckLoad';
import { Kit, VMAT, cabin, hull, lifebuoy, navLights, place, rail, type Hull } from '../vessels';
import { addPerson, bench, deckHalfOver, ensign, lettering, wake, type VesselModels } from '../traffic';
import { buildM5Prop } from '../../gull/view/m5props';
import { FREEBOARD, HALF_LEN, RAMP_END, RAMP_HALF } from '../../gull/game/m5ferry';
import { fitOut } from './fitOut';
import { anchor, bitts, bollard, coil, deckLight, fairlead, grabRail, horn, ladder, sidelightScreen, tyreFender, windowFrames } from './deckGear';
import { nearOnly } from './nearDetail';

/**
 * The river's ferries and passenger boats as they were in June 1967 (docs/1967/afloat.md), drawn in place of
 * today's by the same traffic (src/render/traffic.ts, through `VesselModels`):
 * - the Higher Ferry is floating bridge No. 7, the one model File 5 draws (src/gull/view/m5props.ts);
 * - the Lower Ferry is a tug of the Hauley IV or V type and a numbered float of about six cars, white posts and
 *   rails, a timber deck, no chevrons, no boards, no radar;
 * - the passenger ferry is one of British Railways' two Gilberts: a long, low, black wooden launch with a saloon,
 *   a small wheelhouse and a buff funnel with a black top;
 * - the Steamboat Company's boats are white, with an open deck, a varnished wheelhouse, no funnel, and the
 *   company's R·D·S pennant.
 * Model frame as traffic.ts: x starboard, y up (0 the waterline), bow towards -z. Colours from the reference;
 * those it marks as assumptions stay assumptions.
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const K67 = {
  black: 0x1c1d1f,
  bootRed: 0x7a2a20,
  antifouling: 0x6b1d1d,
  buff: 0xc9a96e,
  buffHouse: 0xd8b56a,
  white: 0xeeece4,
  hullWhite: 0xf2f1ec,
  varnish: 0x8a5a32,
  timberDeck: 0x7a6a52,
  scrubbed: 0xb59d78,
  awning: 0xefeee8,
  red: 0xc8102e,
  tarred: 0x26241f,
};

/** The point of the shell at station t (0 bow … 1 stern) that stands `y` high, on one side: found by halving. */
function shellAt(h: Pick<Hull, 'along'>, t: number, y: number, side: number): THREE.Vector3 {
  let lo = 0;
  let hi = 1;
  let p = h.along(1, side, 0, t, t, 1)[0]!;
  for (let k = 0; k < 14; k++) {
    const u = (lo + hi) / 2;
    p = h.along(u, side, 0, t, t, 1)[0]!;
    if (p.y < y) lo = u;
    else hi = u;
  }
  return p;
}

/** How far a name stands off the planking it is painted on (m): enough not to flicker, too little to see. */
const NAME_OFF = 0.012;

/**
 * A vessel's name in letters on both sides of her hull at z (her bow, as is usual), `drop` below the sheer there:
 * a strip that lies on the shell, following the bow's curve and the topsides' flare, reading towards the bow on
 * starboard and aft on port as a name does seen from either side. (Until December 2026 it was a flat board set at
 * the sheer's breadth amidships of the name: at the bow, where the hull narrows and flares, its forward end stood off
 * the planking. The owner: "Some boat names don't bond to the hull; they seem to float.") With no canvas (tests)
 * nothing is drawn.
 */
export function nameOnHull(g: THREE.Group, h: Pick<Hull, 'sheer' | 'along' | 'length'>, name: string, z: number, opts: { width: number; height?: number; drop?: number; colour?: string; font?: string }): void {
  const height = opts.height ?? 0.4;
  const m = lettering(name, opts.width, height, opts.colour ?? '#eeece4', opts.font ?? '700 150px Georgia, serif');
  if (!m) return;
  m.geometry.dispose();
  // Gull Britannia: (ships) both sides in one mesh: one draw a name, not two.
  m.geometry = mergeGeometries([-1, 1].map((s) => nameStrip(h, z, opts.width, height, opts.drop ?? 0.4, s)));
  g.add(m);
}

/** The strip a name is painted on: `width` along the hull about z, `height` tall, its middle `drop` below the sheer. */
export function nameStrip(h: Pick<Hull, 'sheer' | 'along' | 'length'>, z: number, width: number, height: number, drop: number, side: number, segs = 14): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const zz = z - width / 2 + width * f;
    const t = Math.min(0.995, Math.max(0.005, (zz + h.length / 2) / h.length));
    const mid = h.sheer(zz) - drop;
    for (const v of [0, 1]) {
      const p = shellAt(h, t, mid + (v - 0.5) * height, side);
      pos.push(p.x + side * NAME_OFF, p.y, p.z);
      // Left to right as read: towards the bow (-z) on starboard, aft on port.
      uv.push(side > 0 ? 1 - f : f, v);
    }
    if (i < segs) {
      const a = i * 2;
      // Facing outboard.
      if (side > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// ------------------------------------------------------------------ the Lower Ferry

/**
 * Hauley IV or V (1965, 1966, from Philip & Son): a diesel workboat, black hull, red boot-topping, a buff strake at
 * the gunwale, a small buff wheelhouse, car tyres for fenders. No radar, no hi-vis band (docs/1967/afloat.md).
 */
export function tug1967(seed = 0): THREE.Group {
  const g = new THREE.Group();
  g.name = 'tug';
  const kit = new Kit();
  const L = 9.5;
  const B = 3.6;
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
  // Gull Britannia: (vessels) her gear, drawing only and drawn close to (deckGear.ts, nearDetail.ts): the plating's
  // seams, bitts on the foredeck and on her quarters, fairleads, an anchor in each hawse, the sidelights' screens on the
  // wheelhouse, a horn, a grab rail round its top and a ladder up its back, a deck light, the towing line coiled aft.
  kit.drawing(() => {
    fitOut(kit, h, { L, topsides: K67.black, strake: K67.buff, seams: 'plating', cleats: false });
    const bz = -L / 2 + 1.35;
    bitts(kit, 0, h.deck(bz), bz, K67.black, { yaw: Math.PI / 2, r: 0.1, h: 0.42 });
    for (const s of [-1, 1]) {
      const fz = -L / 2 + 0.85;
      fairlead(kit, s * Math.max(0.2, h.deckHalf(fz) - 0.05), h.sheer(fz), fz, K67.black, 0, 0.26);
      const az = -L / 2 + 1.15;
      anchor(kit, s * h.half(az), h.sheer(az) - 0.78, az, s, 0.5);
      const qz = L / 2 - 0.75;
      bollard(kit, s * (h.deckHalf(qz) - 0.35), h.deck(qz), qz, K67.black, 0.09, 0.32);
      sidelightScreen(kit, s * 1.08, wy + 1.42, wz - 0.25, s);
    }
    horn(kit, 0.55, wy + 2.12, wz - 0.85);
    const ry = wy + 1.98;
    grabRail(kit, [V(-0.95, ry, wz + 1.0), V(-0.95, ry, wz - 1.0), V(0.95, ry, wz - 1.0), V(0.95, ry, wz + 1.0)], K67.buff, 0.14);
    ladder(kit, V(-0.55, wy, wz + 1.23), V(-0.55, ry + 0.1, wz + 1.23), 0.36, K67.buff);
    deckLight(kit, 0.6, wy + 1.75, wz + 1.27);
    coil(kit, -0.75, h.deck(3.9), 3.9, 0.3);
  });
  addPerson(kit, 0.4, wy, wz + 0.2, 0, 11);
  g.add(nearOnly(kit.build('tug-hull')));
  // Her name on her bows: Hauley IV (1965) or Hauley V (1966), the two that ran the floats in 1967.
  nameOnHull(g, h, seed % 2 ? 'HAULEY V' : 'HAULEY IV', -L * 0.325, { width: 1.9, height: 0.28, drop: 0.42 });
  navLights(g, { length: L, beam: B, mastY: wy + 3.6, mastZ: wz + 0.4, sideY: wy + 1.5, ram: true, role: 'towing-alongside' });
  g.add(wake(B));
  return g;
}

/**
 * A Lower Ferry float of the 1960s: a low steel pontoon with black sides and a timber deck, cars two abreast in
 * three rows (about six aboard), white tubular rails along narrow walkways, and at each end a ramp hung on chains
 * from four white posts, with lattice gates. Lettered DARTMOUTH FERRY FLOAT II along her sides.
 */
export function float1967(length: number, beam: number): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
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
  // Gull Britannia: (vessels) her gear, drawing only and drawn close to: the plating's seams, timber wheel guards along
  // the car deck, a bollard at each corner of her walkways, a hand winch at the foot of each gallows for the ramp's
  // chains, and the posts' raking braces.
  kit.drawing(() => {
    fitOut(kit, h, { L: length, topsides: K67.black, strake: 0x4a3c2c, seams: 'plating', cleats: false });
    for (const s of [-1, 1]) {
      kit.box(0.16, 0.12, deckL - 3.2, VMAT.paint, 0x5e5040, s * (beam / 2 - walk - 0.26), deckY + 0.06, 0);
      for (const e of [-1, 1]) {
        const z = e * (deckL / 2 - 0.4);
        bollard(kit, s * (beam / 2 - 0.42), deckY + 0.06, e * (deckL / 2 - 1.1), 0x2b2e33, 0.1, 0.32);
        // The winch: a frame on the walkway beside the posts, a drum across it and a crank.
        const wx = s * (half + 0.48);
        const wz = z - e * 1.05;
        kit.box(0.34, 0.5, 0.42, VMAT.paint, 0x2b2e33, wx, deckY + 0.31, wz);
        kit.add(new THREE.CylinderGeometry(0.13, 0.13, 0.4, 8).rotateZ(Math.PI / 2), VMAT.paint, 0x55524c, place(wx, deckY + 0.62, wz));
        kit.rod(V(wx + s * 0.22, deckY + 0.62, wz), V(wx + s * 0.22, deckY + 0.42, wz + 0.22), 0.02, VMAT.paint, 0x2b2e33, 4);
        // The chain led from the winch's drum up to the beam's sheave.
        kit.rod(V(wx, deckY + 0.7, wz), V(s * (half - 0.4), deckY + 2.95, z), 0.018, VMAT.paint, 0x2b2e33, 4);
        // Each pair of posts braced inboard down to the deck.
        kit.rod(V(s * half, deckY + 2.2, z - e * 0.35), V(s * half, deckY + 0.05, z - e * 1.55), 0.06, VMAT.paint, K67.white, 6);
      }
    }
  });
  g.add(nearOnly(kit.build('float')));
  // Her name along both sides, white on black, on the plating between the deck's edge and the timber strake (which ran through
  // the middle of its letters until (ships) they were made to fit over it).
  nameOnHull(g, h, 'DARTMOUTH FERRY FLOAT II', 0, { width: 6.4, height: 0.21, drop: 0.13 });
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
    pivot.add(rk.build('ramp'));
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
  navLights(g, { length: deckL, beam, mastY: deckY + 3.4, mastZ: deckL / 2 - 0.4, sideY: deckY + 2.4, role: 'towed-alongside' });
  return g;
}

// ------------------------------------------------------------------ the Higher Ferry

/** No. 7's model is File 5's, with y = 0 her deck: here lifted so that y = 0 is her waterline. */
export function bridge1967(): THREE.Group {
  const g = new THREE.Group();
  const no7 = buildM5Prop({ kind: 'floating_bridge', data: {} } as Parameters<typeof buildM5Prop>[0]);
  no7.name = 'no7';
  no7.position.y = FREEBOARD;
  // Names the traffic view would read as its own ramps and lights: kept apart (the sync below moves them).
  no7.traverse((o) => {
    if (o.name === 'ramp-k' || o.name === 'ramp-d' || o.name === 'ramp-body' || o.name === 'lights') o.name = `no7:${o.name}`;
    // The chalk circle is File 5's alone.
    if (o instanceof THREE.Mesh && o.geometry instanceof THREE.RingGeometry) o.visible = false;
  });
  g.add(no7);
  g.add(wake(12));
  // Cars in three lanes between the paddle boxes and the tower (her deck is clear of both there), passengers by
  // the kerbs: 18 cars when full, as she carried (Simplon).
  const deckL = 2 * HALF_LEN - 1;
  const slots = [-17.5, -12.5, -7.5, 7.5, 12.5, 17.5];
  const layout: DeckLayout = {
    deckY: FREEBOARD + 0.02,
    deckL,
    lanes: [-2.0, 0.4, 2.8].map((x) => ({ x, z: slots })),
    walks: [{ x: 4.3, y: 0 }, { x: -3.5, y: 0 }],
  };
  g.userData.deckLayout = layout;
  g.userData.no7 = true;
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
function syncFloat(body: THREE.Object3D, s: VesselState): void {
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

const UPV = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3();
const B2 = new THREE.Vector3();
const Q = new THREE.Quaternion();

/** No. 7 under way and at her slips: paddles turning with her way, the prow towards the slip lowered on its chains. */
function syncBridge(body: THREE.Object3D, s: VesselState, slipAhead: boolean, dt: number): void {
  const no7 = body.getObjectByName('no7');
  if (!no7) return;
  const ud = no7.userData as { turn?: number };
  // Her paddles turn with her way through the water (wheel radius 1.7 m), forwards or astern.
  ud.turn = (ud.turn ?? 0) + (slipAhead ? 1 : -1) * (s.sog * dt) / 1.7;
  for (const c of no7.children) if (c.name === 'wheel') c.rotation.x = -ud.turn;
  const down = (s.ramp ?? 1) < 0.5;
  for (const [n, end] of [
    ['no7:ramp-k', 1],
    ['no7:ramp-d', -1],
  ] as const) {
    const r = no7.getObjectByName(n);
    if (!r) continue;
    // ramp-k is at her model's bow (-z): lowered when the slip is ahead; ramp-d when it is astern.
    const lower = down && (end > 0) === slipAhead;
    const target = (lower ? -0.22 : 0.18) * end;
    r.rotation.x = dt > 0 ? r.rotation.x + (target - r.rotation.x) * Math.min(1, dt * 1.5) : target;
    const id = n.slice(4);
    const len = RAMP_END - HALF_LEN;
    for (const sd of [-1, 1]) {
      const ch = no7.getObjectByName(`chain:${id}:${sd}`);
      if (!ch) continue;
      B2.set(sd * (RAMP_HALF - 0.2), 0.15, -end * (len - 0.3)).applyEuler(r.rotation).add(r.position);
      A.set(sd * (RAMP_HALF - 0.2), 5.95, -end * (HALF_LEN - 0.6));
      ch.position.copy(B2);
      const dist = A.distanceTo(B2);
      Q.setFromUnitVectors(UPV, A.sub(B2).normalize());
      ch.quaternion.copy(Q);
      ch.scale.set(1, dist, 1);
    }
  }
}

// ------------------------------------------------------------------ passenger boats

/**
 * Adrian Gilbert or Humphrey Gilbert (1957, Blackmore of Bideford; 17.6 m by 4.1 m, 128 passengers): a long, low
 * wooden launch, black, an open well at the bow, a low saloon over two-thirds of her length with square windows,
 * a small wheelhouse at its fore end, a short broad buff funnel with a black top, an open cockpit aft. Colours are
 * the reference's assumption (BR's ship livery before 1965).
 */
export function gilbert1967(length: number, beam: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  const h = hull(kit, {
    length, beam, freeboard: 1.1, draft: 1.3, sheerBow: 0.45, sheerStern: 0.15, stemRake: 0.6, entry: 0.4, transom: 0.55, transomRake: -0.4, sternRise: 0.3,
    flare: 0.06, bulwark: 0.35, colours: { bottom: K67.antifouling, boot: K67.bootRed, topsides: K67.black, deck: K67.scrubbed, bulwarkInside: K67.white, stripe: K67.buff },
    bootTop: 0.12, stripe: [0.08, 0.0],
  });
  const L = length;
  // The saloon: low, cream, ten square windows a side, from the bow well to the cockpit.
  const sz = 0.02 * L;
  const sl = 0.62 * L;
  const sy = h.deck(sz);
  cabin(kit, { z: sz, y: sy, length: sl, width: beam - 0.9, height: 1.75, rFront: 0.6, rBack: 0.3, rake: 0.1, colour: 0xe9e4d6, windows: [0.42, 0.82], roof: { overhang: 0.12, thickness: 0.09, colour: 0x8f8a80 } });
  // The wheelhouse at the saloon's fore end, a little higher, varnished, a lifebuoy either side.
  const wz = sz - sl / 2 + 1.1;
  cabin(kit, { z: wz, y: sy + 1.84, length: 1.6, width: 1.9, height: 1.25, rFront: 0.3, rBack: 0.15, rake: 0.1, colour: K67.varnish, windows: [0.35, 0.9], front: [0.3, 0.92], roof: { overhang: 0.1, thickness: 0.07, colour: K67.white } });
  for (const s of [-1, 1]) lifebuoy(kit, s * 0.98, sy + 2.4, wz + 0.2, s);
  // The funnel behind the wheelhouse: short and broad, buff, a black top.
  const fz = wz + 1.8;
  kit.add(new THREE.CylinderGeometry(0.42, 0.46, 1.0, 14), VMAT.paint, K67.buff, place(0, sy + 1.84 + 0.5, fz));
  kit.add(new THREE.CylinderGeometry(0.43, 0.43, 0.35, 14), VMAT.paint, K67.black, place(0, sy + 1.84 + 1.17, fz));
  kit.rod(V(0, sy + 3.1, wz), V(0, sy + 4.4, wz), 0.035, VMAT.paint, K67.varnish, 6);
  // Passengers in the open well forward and the cockpit aft, benches along the cockpit's sides.
  const az = sz + sl / 2 + (L / 2 - (sz + sl / 2)) / 2;
  const al = L / 2 - (sz + sl / 2) - 0.8;
  for (const s of [-1, 1]) bench(kit, s * (deckHalfOver(h, az - al / 2, az + al / 2) - 0.3), h.deck(az), az, al, -s, 2, seed + 10 + s);
  for (let i = 0; i < 3; i++) addPerson(kit, (i - 1) * 0.7, h.deck(-L * 0.38), -L * 0.36 + (i % 2) * 0.5, Math.PI, seed + 30 + i);
  ensign(g, kit, 0, h.sheer(L / 2 - 0.3), L / 2 - 0.4);
  // Gull Britannia: (vessels) her gear, drawing only and drawn close to: her planking, the saloon's window frames, a grab
  // rail along its roof, bitts and fairleads forward, an anchor at each bow, the sidelights' screens on the wheelhouse,
  // a horn on the funnel, bollards on her quarters and tyres over her side for the pontoons.
  kit.drawing(() => {
    fitOut(kit, h, { L, topsides: K67.black, strake: K67.varnish, seams: 'carvel', cleats: false });
    const sw = (beam - 0.9) / 2;
    const roofY = sy + 1.75 + 0.09;
    for (const s of [-1, 1]) {
      windowFrames(kit, s * sw, s, sy + 1.75 * 0.42, sy + 1.75 * 0.82, sz - sl / 2 + 0.9, sz + sl / 2 - 0.5, 1.05, K67.varnish);
      grabRail(kit, [V(s * (sw - 0.15), roofY, wz + 1.1), V(s * (sw - 0.15), roofY, sz + sl / 2 - 0.4)], K67.varnish, 0.1);
      const lz = -L / 2 + 0.95;
      fairlead(kit, s * Math.max(0.2, h.deckHalf(lz) - 0.05), h.sheer(lz), lz, 0x9a9a92, 0, 0.24);
      anchor(kit, s * h.half(-L / 2 + 1.3), h.sheer(-L / 2 + 1.3) - 0.8, -L / 2 + 1.3, s, 0.45);
      const qz = L / 2 - 0.8;
      bollard(kit, s * (h.deckHalf(qz) - 0.3), h.deck(qz), qz, 0x9a9a92, 0.07, 0.26);
      sidelightScreen(kit, s * 0.98, sy + 1.84 + 0.75, wz - 0.25, s);
      // (The first hangs clear of her name's last letter: at -0.18 L it hung over it.)
      for (const z of [-L * 0.13, L * 0.05, L * 0.28]) tyreFender(kit, s * (h.half(z) + 0.14), h.sheer(z) - 0.55, z, s, h.sheer(z) + 0.02);
    }
    bitts(kit, 0, h.deck(-L / 2 + 1.6), -L / 2 + 1.6, 0x9a9a92, { yaw: Math.PI / 2, r: 0.075, h: 0.34 });
    horn(kit, 0, sy + 1.84 + 1.15, fz - 0.47);
  });
  g.add(nearOnly(kit.build('passenger-ferry')));
  // Her name on her bows: one of British Railways' two Gilberts.
  nameOnHull(g, h, seed % 2 ? 'HUMPHREY GILBERT' : 'ADRIAN GILBERT', -L * 0.3, { width: 4.2, height: 0.42, drop: 0.42 });
  navLights(g, { length: L, beam, mastY: sy + 4.4, mastZ: wz, sideY: sy + 2.6 });
  g.add(wake(beam));
  return g;
}

let pennantMat: THREE.MeshStandardMaterial | undefined;
/** The Steamboat Company's pennant: red, swallow-tailed, R·D·S in white. */
function pennantMaterial(): THREE.Material {
  if (pennantMat) return pennantMat;
  pennantMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4 });
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 48;
    const x = c.getContext('2d');
    if (x) {
      x.fillStyle = '#c8102e';
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(192, 4);
      x.lineTo(150, 24);
      x.lineTo(192, 44);
      x.lineTo(0, 48);
      x.closePath();
      x.fill();
      x.fillStyle = '#ffffff';
      x.font = '700 30px Georgia, serif';
      x.textBaseline = 'middle';
      x.fillText('R·D·S', 12, 25);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      pennantMat.map = t;
    }
  }
  return pennantMat;
}

/** The hull of a River Dart Steamboat Company motor vessel (rds1967), by her length and beam. */
export function rdsHull(kit: Kit, length: number, beam: number): Hull {
  const big = length >= 24;
  return hull(kit, {
    length, beam, freeboard: big ? 1.3 : 1.1, draft: big ? 1.4 : 1.1, sheerBow: big ? 0.6 : 0.45, sheerStern: 0.2, stemRake: big ? 1.0 : 0.7, entry: 0.4, transom: 0.6, transomRake: -0.5, sternRise: 0.25,
    flare: 0.08, bulwark: 0.95, colours: { bottom: K67.antifouling, boot: 0x8a2a1f, topsides: K67.hullWhite, deck: K67.scrubbed, bulwarkInside: K67.hullWhite, stripe: 0x1a1a1a },
    bootTop: 0.2, stripe: [0.28, 0.16],
  });
}

/** How far inside the deck's edge a saloon's sides stand where they follow it (m): clear of the bulwark's inner face. */
const SALOON_IN = 0.04;

/**
 * A River Dart Steamboat Company motor vessel of the 1960s (Cardiff Castle 1964, Dartmouth Castle 1948 and the
 * rest): white hull and cabin sides, a black rubbing band, red boot-topping; an open main deck of benches under a
 * white awning on a pipe frame; a varnished wheelhouse forward on a raised platform; tall ventilators; no funnel;
 * the R·D·S pennant at the masthead and the harbour ensign aft (occupationEnsigns.ts); tyres along her side for the quays.
 */
export function rds1967(length: number, beam: number, seed: number, people = true, name = length >= 29 ? 'CARDIFF CASTLE' : ''): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  const big = length >= 24;
  const h = rdsHull(kit, length, beam);
  const L = length;
  // A low forward saloon (the bar and the shelter in rain), white sides, varnished windows' frames read as dark.
  const fz = -0.25 * L;
  const fl = 0.22 * L;
  const fy = h.deck(fz);
  // Its sides rise from the deck's edge, so they draw in with the hull at its fore shoulders (a plain box stood out
  // through her topsides there, over her name).
  cabin(kit, { z: fz, y: fy, length: fl, width: beam - 1.2, height: 1.9, rFront: 0.9, rBack: 0.2, rake: 0.15, colour: K67.hullWhite, windows: [0.4, 0.85], front: [0.38, 0.88], roof: { overhang: 0.1, thickness: 0.1, colour: 0xd8d4c8 }, fit: (z) => h.deckHalf(z) - SALOON_IN });
  // The varnished wheelhouse on the saloon's roof (her flying bridge), windows all round.
  const wz = fz - fl * 0.18;
  const wy = fy + 2.0;
  cabin(kit, { z: wz, y: wy, length: big ? 2.4 : 1.9, width: big ? 2.4 : 2.0, height: 1.7, rFront: 0.4, rBack: 0.2, rake: 0.1, colour: K67.varnish, windows: [0.35, 0.9], front: [0.32, 0.92], roof: { overhang: 0.12, thickness: 0.08, colour: K67.white } });
  rail(kit, [V(-(beam - 1.4) / 2, wy, fz + fl / 2 - 0.2), V((beam - 1.4) / 2, wy, fz + fl / 2 - 0.2)], 0.9, { spacing: 1.0, colour: K67.white, material: VMAT.paint, r: 0.03 });
  // The mast on the wheelhouse with the pennant.
  const mastTop = wy + 1.8 + 3.2;
  kit.rod(V(0, wy + 1.8, wz + 0.3), V(0, mastTop, wz + 0.3), 0.05, VMAT.paint, K67.varnish, 6);
  // Ventilators: tall cowls either side abaft the saloon.
  for (const s of [-1, 1]) {
    const vz = fz + fl / 2 + 0.9;
    kit.rod(V(s * 0.9, h.deck(vz), vz), V(s * 0.9, h.deck(vz) + 2.0, vz), 0.14, VMAT.paint, K67.white, 10);
    kit.add(new THREE.TorusGeometry(0.22, 0.12, 6, 10, Math.PI), VMAT.paint, K67.white, place(s * 0.9, h.deck(vz) + 2.05, vz - 0.12, 0, 0, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
  }
  // The open deck aft: benches across her, an awning on a pipe frame over most of it.
  const a0 = fz + fl / 2 + 2.0;
  const a1 = L / 2 - 1.5;
  const ay = h.deck((a0 + a1) / 2);
  const aw = deckHalfOver(h, a0, a1) - 0.3;
  for (let z = a0 + 0.6, k = 0; z < a1 - 0.4; z += 1.3, k++) {
    kit.box(2 * aw - 0.8, 0.06, 0.4, VMAT.paint, K67.varnish, 0, ay + 0.45, z);
    kit.box(2 * aw - 0.8, 0.4, 0.06, VMAT.paint, K67.varnish, 0, ay + 0.7, z + 0.2);
    if (people) for (let i = 0; i < 3; i++) if ((seed + k * 3 + i) % 3 === 0) addPerson(kit, -aw + 0.9 + i * ((2 * aw - 1.8) / 2), ay, z, 0, seed + k * 7 + i, true);
  }
  const top = ay + 2.3;
  for (const s of [-1, 1]) for (let z = a0; z <= a1 + 0.01; z += (a1 - a0) / 3) kit.rod(V(s * aw, h.sheer(z), z), V(s * aw, top, z), 0.03, VMAT.paint, K67.white, 5);
  kit.box(2 * aw + 0.2, 0.04, a1 - a0 + 0.3, VMAT.canvas, K67.awning, 0, top + 0.02, (a0 + a1) / 2);
  // Tyres along her sides for the quay wall, lifebuoys.
  for (const s of [-1, 1]) {
    for (let z = -L * 0.12; z < L * 0.4; z += 2.6) kit.add(new THREE.TorusGeometry(0.3, 0.11, 6, 12), VMAT.rubber, undefined, place(s * (h.half(z) + 0.12), h.sheer(z) - 0.6, z, Math.PI / 2));
    lifebuoy(kit, s * (h.deckHalf(fz) - 0.05), fy + 1.0, fz + fl / 2 + 0.2, s);
  }
  ensign(g, kit, 0, h.sheer(L / 2 - 0.3), L / 2 - 0.4);
  // Gull Britannia: (vessels) her gear, drawing only and drawn close to: a
  // rail along the saloon's roof each side to the flying bridge's, bitts and fairleads forward and aft, an anchor at
  // each bow (the big boats), the sidelights' screens on the wheelhouse, a horn, the awning's scalloped valance.
  kit.drawing(() => {
    // (ships) The saloon's lights in varnished frames that follow her side, a sill and a head from end to end
    // (the bars between them are the cabin's own).
    for (const s of [-1, 1]) {
      const half = (z: number) => Math.min((beam - 1.2) / 2, h.deckHalf(z) - SALOON_IN) + 0.02;
      const [za, zb] = [fz - fl / 2 + 1.0, fz + fl / 2 - 0.35];
      const n = Math.max(3, Math.round((zb - za) / 0.85));
      const at = (k: number, y: number) => V(s * half(za + ((zb - za) * k) / n), y, za + ((zb - za) * k) / n);
      for (let k = 0; k <= n; k++) {
        if (k === 0 || k === n) kit.rod(at(k, fy + 0.74), at(k, fy + 1.64), 0.035, VMAT.paint, K67.varnish, 4);
        if (k < n) for (const y of [0.74, 1.64]) kit.rod(at(k, fy + y), at(k + 1, fy + y), 0.03, VMAT.paint, K67.varnish, 4);
      }
    }
    // No plating lines on her: drawn proud of the shell they stood through the saloon's side (tests/gull/fittings.test.ts).
    const rw = (beam - 1.4) / 2;
    for (const s of [-1, 1]) {
      rail(kit, [V(s * rw, wy, fz - fl / 2 + 0.7), V(s * rw, wy, fz + fl / 2 - 0.2)], 0.9, { spacing: 1.0, colour: K67.white, material: VMAT.paint, r: 0.03 });
      for (const z of [-L / 2 + 1.0, L / 2 - 0.9]) fairlead(kit, s * Math.max(0.25, h.half(z) - 0.05), h.sheer(z), z, 0x9a9a92, 0, 0.3); // (craft3) on the bulwark's rail: aft it was inside it, in the air
      if (big) anchor(kit, s * h.half(-L / 2 + 1.6), h.sheer(-L / 2 + 1.6) - 0.95, -L / 2 + 1.6, s, 0.55);
      sidelightScreen(kit, s * ((big ? 2.4 : 2.0) / 2 + 0.03), wy + 1.0, wz - 0.2, s);
    }
    for (const z of [-L / 2 + 1.7, L / 2 - 1.1]) bitts(kit, 0, h.deck(z), z, 0x2b2b2b, { yaw: Math.PI / 2, r: big ? 0.1 : 0.08, h: 0.38 });
    horn(kit, 0.45, wy + 1.95, wz - (big ? 0.9 : 0.7));
    // (craft3) The benches' cast ends, one a foot in from each end of every bench: a leg under the seat from the deck and
    // an upright behind it up the back (they stood on nothing).
    for (let z = a0 + 0.6; z < a1 - 0.4; z += 1.3) for (const s of [-1, 1]) {
      const x = s * (aw - 0.7);
      const foot = h.deck(z) - 0.06;
      kit.box(0.06, ay + 0.43 - foot, 0.3, VMAT.paint, 0x2f4438, x, (ay + 0.43 + foot) / 2, z);
      kit.box(0.06, 0.46, 0.05, VMAT.paint, 0x2f4438, x, ay + 0.62, z + 0.165);
    }
    // (craft3) The awning's posts go down to the deck: they ended at the sheer's height, a foot inside the bulwark, in the air.
    for (const s of [-1, 1]) for (let z = a0; z <= a1 + 0.01; z += (a1 - a0) / 3) kit.rod(V(s * aw, h.deck(z) - 0.12, z), V(s * aw, h.sheer(z) + 0.02, z), 0.03, VMAT.paint, K67.white, 5);
    // The valance: a strip of the awning's canvas along each side and across each end, hanging a hand under its edge.
    const vy = top - 0.1;
    for (const s of [-1, 1]) kit.box(0.02, 0.2, a1 - a0 + 0.3, VMAT.canvas, K67.awning, s * (aw + 0.1), vy, (a0 + a1) / 2);
    for (const z of [a0 - 0.15, a1 + 0.15]) kit.box(2 * aw + 0.2, 0.2, 0.02, VMAT.canvas, K67.awning, 0, vy, z);
  });
  g.add(nearOnly(kit.build(big ? 'river-cruiser' : 'river-boat')));
  // Her name on her bows, black on white (the Steamboat Company's boats were all Castles).
  if (name) nameOnHull(g, h, name, -L * 0.3, { width: Math.min(5, L * 0.2), height: 0.4, drop: 0.56, colour: '#1a1a1a' }); // (ships) under her black band, which ran through it
  // The pennant at the masthead: a flag like her ensign (a pivot named 'ensign', turned by the wind she feels and
  // hung from its hoist: traffic.ts flyEnsign), built flying aft.
  const pen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4).translate(0.8, -0.2, 0), pennantMaterial());
  pen.name = 'rds-pennant';
  const truck = new THREE.Group();
  truck.position.set(0, mastTop, wz + 0.3);
  truck.rotation.y = -Math.PI / 2;
  truck.name = 'ensign';
  truck.add(pen);
  g.add(truck);
  navLights(g, { length: L, beam, mastY: mastTop - 0.3, mastZ: wz + 0.3, sideY: wy + 1.0 });
  g.add(wake(beam));
  return g;
}

// ------------------------------------------------------------------ the set

/** The river's boats of June 1967 for TrafficView.models. */
export const FERRIES_1967: VesselModels = {
  key: '1967',
  model(kind: VesselKind, length: number, beam: number, seed: number) {
    switch (kind) {
      case 'tug-float':
        return float1967(length, beam);
      case 'floating-bridge':
        return bridge1967();
      case 'passenger-ferry':
        return gilbert1967(length, beam, seed);
      case 'river-cruiser':
        return rds1967(length, beam, seed);
      default:
        return undefined;
    }
  },
  tug: (seed?: number) => tug1967(seed),
  sync(body, s, slipAhead, dt) {
    if (s.kind === 'floating-bridge') syncBridge(body, s, slipAhead, dt);
    else if (s.kind === 'tug-float') syncFloat(body, s);
  },
  ownCables: ['floating-bridge'],
};
