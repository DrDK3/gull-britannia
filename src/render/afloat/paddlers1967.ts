import * as THREE from 'three';
import { Kit, VMAT, cabin, hull, lifebuoy, place, rail, type Hull } from '../vessels';
import { STEAMER_FUNNEL, STEAMER_MAST, STEAMER_PADDLE } from '../../gull/game/steamer';
import { K67, nameStrip } from './ferries1967';
import { bitts, buoyStand, coil, fairlead, ladder } from './deckGear';
import { capstan, dodger, draughtMarks, drum, faces, halyard, hawseAnchor, onShell, shellScuttles, ventilator, weep, wire } from './warGear';
import { shade } from './fitOut';
import { nearOnly } from './nearDetail';
import { cargoHatch, davitBoat, decking, funnel, guardRail, halfAt, house, paddleBox, paddleWheels, painted, shell, shrouds, sideLamp, skylight, slab, spread, windlass, type Opening, drawnIn } from './shipwright';

/**
 * Gull Britannia: (ships) the river's paddle steamers, redrawn as ships: the Kingswear Castle laid up, the Totnes Castle with
 * her school's sheds, and the Duke of Devonshire (File 5's and free flight's: src/gull/view/m5props.ts builds her from here). As in
 * coasters1967.ts each keeps the outline she had when the grids were baked, for the measured shape alone (`Kit.solid`), and the
 * ship is drawn to it. The wheels stand in their boxes and are seen through the slots and under the casing; the Duke's turn.
 */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const IRON = 0x2b2d30;
const CREAM = 0xd9d4c6;
const RAIL = 0xe9e6dc;
const TEAK = 0x7d4a22;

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

/** The Dart paddlers' outline as it was when the grids were baked: measured, never drawn. */
function paddlerOutline(kit: Kit, length: number, beamOver: number, sheds: boolean): Hull {
  const L = length;
  const hb = Math.min(5.3, beamOver * 0.62);
  const h = hull(kit, {
    length, beam: hb, freeboard: 1.2, draft: 1.2, sheerBow: 0.75, sheerStern: 0.35, stemRake: 0.35, entry: 0.42, transom: 0.6, transomRake: 0.3, flare: 0.04, bulwark: 0.8,
    colours: { bottom: K67.antifouling, boot: 0x3a2a22, topsides: K67.black, deck: 0x6e6252, bulwarkInside: 0xd9d4c6, stripe: 0xd9d4c6 },
    bootTop: 0.15, stripe: [0.1, 0.0],
  });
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
  // Their names, which were strips of their own (a browser's: the bake measured them).
  for (const s of [-1, 1]) {
    kit.add(nameArc(BOX_NAME.r0, BOX_NAME.r1, BOX_NAME.span, s), VMAT.paint, 0, place(s * (outer + 0.015), axle, 0));
    kit.add(nameStrip(h, -L * 0.36, 3.4, 0.36, 0.45, s), VMAT.paint, 0);
  }
  return h;
}

/** Her name painted on the shell each side: `wide` m about z, `drop` under the rail. */
function nameOnShell(kit: Kit, h: Hull, text: string, z: number, wide: number, tall: number, drop: number, colour: number): void {
  for (const side of [-1, 1]) painted(kit, text, wide, tall, colour, (u, v) => {
    const zz = z - side * (u - wide / 2);
    const y = h.sheer(zz) - drop + v;
    return V(side * (halfAt(h, y, zz) + 0.02), y, zz);
  });
}

/** Her name round a paddle box, over the slots: read from left to right by someone abeam. */
function nameOnBox(kit: Kit, text: string, side: number, x: number, hub: number, r0: number, r1: number, span: number, colour: number): void {
  const r = (r0 + r1) / 2;
  painted(kit, text, span * r, r1 - r0, colour, (u, v) => {
    const a = Math.PI / 2 + (0.5 - u / (span * r)) * span;
    return V(side * x, hub + Math.sin(a) * (r0 + v), -side * Math.cos(a) * (r0 + v));
  });
}

/** Slatted seats facing `face` (±1 across the ship) from z0 to z1, their feet at y. */
function seat(kit: Kit, x: number, y: number, z0: number, z1: number, face: number): void {
  const [m, l] = [(z0 + z1) / 2, z1 - z0];
  for (const k of [0, 1, 2]) kit.box(0.1, 0.03, l, VMAT.paint, 0x8f6236, x + face * (0.08 + k * 0.13), y + 0.44, m);
  for (const k of [0, 1]) kit.box(0.025, 0.1, l, VMAT.paint, 0x8f6236, x - face * 0.02, y + 0.62 + k * 0.17, m);
  for (let z = z0 + 0.2; z < z1; z += 1.3) {
    kit.box(0.04, 0.44, 0.04, VMAT.paint, IRON, x + face * 0.32, y + 0.22, z);
    kit.box(0.04, 0.86, 0.04, VMAT.paint, IRON, x - face * 0.02, y + 0.43, z);
  }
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
  kit.ship = true;
  const L = length;
  const hb = Math.min(5.3, beamOver * 0.62);
  const outer = beamOver / 2;
  let was!: Hull;
  kit.solid(() => (was = paddlerOutline(kit, length, beamOver, sheds)));
  const deck = (z: number) => was.deck(z);
  const d0 = deck(0);
  const box = { hub: 0.75, r: 1.9, foot: 0.45, xi: hb / 2 - 0.1, xo: outer, slots: 9, s0: 0.5, s1: 1.2, face: 0xe2ddd0, rim: 0x1d1d1d, roof: 0x8d8778, boss: 0x1f2a26 };
  let h!: Hull;
  kit.always(() => {
    h = shell(kit, { length, beam: hb, top: was.sheer, deep: 0.9, entry: 0.42, full: 0.62, fine: 1.0, run: 0.3, square: 2.7, rake: 0.55, counter: 2.6, flare: 0.05, bottom: K67.antifouling, boot: [0.15, 0x3a2a22], side: K67.black, line: [0xd9d4c6, 0.12], wear: 1, stations: 24, strakes: 3 });
    decking(kit, h, { z0: -L / 2 + 0.3, z1: L / 2 - 0.25, y: deck, camber: 0.106, colour: 0x7d6e58, planks: true, inside: 0xc9c4b4, cap: 0x6b4a2c, n: 24 });
    for (const s of [-1, 1]) {
      paddleBox(kit, s, box);
      // The sponsons fore and aft of the boxes, tapering into her side, and the bearers under them.
      for (const e of [-1, 1]) {
        const [zi, zo] = [e * 1.9, e * 4.3];
        const y = d0 + 0.06;
        const q = [V(s * (hb / 2 - 0.05), y, zi), V(s * outer, y, zi), V(s * (hb / 2 + 1.1), y, zo), V(s * (hb / 2 - 0.05), y, zo)];
        faces(kit, [q, q.map((p) => p.clone().setY(y - 0.14))], 0x7d6e58, true);
        faces(kit, [[q[1]!, q[2]!, q[2]!.clone().setY(y - 0.2), q[1]!.clone().setY(y - 0.2)], [q[2]!, q[3]!, q[3]!.clone().setY(y - 0.2), q[2]!.clone().setY(y - 0.2)]], CREAM, true);
      }
      kit.box(outer - hb / 2, 0.14, 0.2, VMAT.paint, IRON, (s * (outer + hb / 2)) / 2, 0.45, 0);
    }
    paddleWheels(kit, 1.62, hb / 2 + 0.12, outer - 0.14, 8, box.hub);
    if (sheds) schoolSheds(kit, h, L, hb, d0);
    else laidUp(kit, h, L, hb, outer, d0, deck);
    // Rust from her scuppers, all down her.
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
      const z = -L * 0.42 + k * L * 0.105;
      if (Math.abs(z) > 4.6) weep(kit, h, s, was.sheer(z) - 0.75, z + 0.2 * s, 0.4 + 0.25 * ((k * 3) % 4), k % 2 ? 0x6a3a22 : 0x87532f, 0.07 + 0.03 * (k % 3));
    }
  });
  kit.drawing(() => {
    draughtMarks(kit, h, [-L * 0.45, L * 0.43], 0.3, 1.1);
    shellScuttles(kit, h, () => 0.72, [-L * 0.3, -L * 0.25, -L * 0.2, L * 0.2, L * 0.25, L * 0.3], 0.12);
    nameOnShell(kit, h, name, -L * 0.392, 3.0, 0.25, 0.55, 0xe0d9c4);
    for (const s of [-1, 1]) {
      nameOnBox(kit, name, s, outer + 0.03, box.hub, BOX_NAME.r0 + 0.06, BOX_NAME.r1 - 0.02, BOX_NAME.span, 0x1a1a1a);
      hawseAnchor(kit, h, s, was.sheer(-L / 2 + 1.9) - 0.95, -L / 2 + 1.9, 0.6);
      // The rails of the sponsons and the brackets under them.
      for (const e of [-1, 1]) {
        guardRail(kit, [V(s * (outer - 0.08), d0 + 0.08, e * 2.0), V(s * (hb / 2 + 1.05), d0 + 0.08, e * 4.2), V(s * (hb / 2 + 0.05), d0 + 0.08, e * 4.25)], 0.95, CREAM, { every: 0.9 });
        for (const k of [0.15, 0.55, 0.95]) {
          const z = e * (1.9 + 2.4 * k);
          const out = outer - (outer - hb / 2 - 1.1) * k - 0.06;
          faces(kit, [[V(s * out, d0 - 0.1, z), V(s * (hb / 2 - 0.02), d0 - 0.1, z), V(s * (hb / 2 - 0.1), 0.05, z)]], IRON, true);
        }
      }
      for (const z of [-L / 2 + 1.3, L / 2 - 1.2]) fairlead(kit, s * Math.max(0.3, halfAt(h, was.sheer(z) - 0.02, z) - 0.05), was.sheer(z), z, IRON);
    }
    for (const z of [-L / 2 + 2.2, L / 2 - 1.8]) bitts(kit, 0, deck(z), z, IRON, { yaw: Math.PI / 2, r: 0.11, h: 0.42 });
    capstan(kit, 0, deck(-L / 2 + 3.4), -L / 2 + 3.4, 0.2);
    coil(kit, -0.9, deck(L / 2 - 2.6), L / 2 - 2.6, 0.32);
    for (const s of [-1, 1]) {
      lifebuoy(kit, s * (hb / 2 - 0.4), d0 + 1.2, -L * 0.05, s);
      buoyStand(kit, s * (hb / 2 - 0.4), d0 + 1.2, -L * 0.05, s, d0);
    }
  });
  g.add(nearOnly(kit.build(sheds ? 'totnes-castle' : 'kingswear-castle'), 70));
  return g;
}

/** The wheels, a mesh of their own about the axle, so that they can turn: drawn at every distance and never measured. */
function wheels(r: number, x0: number, x1: number, n: number, hub: number): THREE.Object3D {
  const kit = new Kit();
  kit.ship = true;
  kit.always(() => paddleWheels(kit, r, x0, x1, n));
  const m = nearOnly(kit.build('paddle-wheels'));
  m.name = 'paddle-wheels';
  m.position.y = hub;
  return m;
}

/** The sailing school's sheds on the Totnes Castle: two storeys of pale boarding with sash windows, felt roofs with rolls, a stovepipe. */
function schoolSheds(kit: Kit, h: Hull, L: number, hb: number, d0: number): void {
  const PALE = 0xddd6c2;
  const [z0, z1] = [L * 0.08 - L * 0.275, L * 0.08 + L * 0.275];
  const [u0, u1] = [L * 0.12 - L * 0.2, L * 0.12 + L * 0.2];
  const w = (hb - 0.5) / 2;
  const v = (hb - 0.7) / 2;
  const ends = drawnIn(h, w, d0 - 0.15, z0, z1);
  const door = (s: number): Opening => ({ s, sill: 0.32, w: 0.75, h: 1.9, kind: 'door', colour: 0x3f5a4c });
  const lights = (a: number, b: number, n: number, sill: number) => spread(b - a, n, 0.75, 0.95, sill, 'glass', 0).map((o) => ({ ...o, s: o.s + a }));
  house(kit, { z0, z1, hw: w, y0: d0 - 0.2, y1: d0 + 2.4, colour: PALE, frame: 0xf0ece0, side: [door(1.1), ...lights(2.1, z1 - z0 - 0.6, 9, 1.25)], front: [...lights(0.6, w * 2 - 0.6, 3, 1.25)], back: [door(w), ...lights(0.4, 1.3, 1, 1.25), ...lights(w * 2 - 1.3, w * 2 - 0.4, 1, 1.25)], ends });
  slab(kit, z0 - 0.2, z1 + 0.2, w + 0.2, d0 + 2.5, 0.1, 0x43423d, 0xc7c0ac);
  house(kit, { z0: u0, z1: u1, hw: v, y0: d0 + 2.5, y1: d0 + 4.6, colour: shade(PALE, 0.97), frame: 0xf0ece0, side: lights(0.6, u1 - u0 - 0.6, 7, 0.8), front: [{ s: v, sill: 0.1, w: 0.75, h: 1.85, kind: 'door', colour: 0x3f5a4c }], back: lights(0.7, v * 2 - 0.7, 2, 0.8) });
  slab(kit, u0 - 0.25, u1 + 0.25, v + 0.25, d0 + 4.7, 0.1, 0x43423d, 0xc7c0ac);
  // The funnel cut down to a stump, with a tarpaulin lashed over it.
  kit.add(new THREE.CylinderGeometry(0.56, 0.6, 1.3, 16), VMAT.paint, 0xc9a45c, place(0, d0 + 0.65, -L * 0.17));
  kit.add(new THREE.CylinderGeometry(0.59, 0.61, 0.24, 16), VMAT.paint, 0x4a5640, place(0, d0 + 1.28, -L * 0.17));
  kit.drawing(() => {
    // The boarding: the laps along every wall; the battens on the felt.
    for (const [f, k1, a, b, y0, n] of [[ends[0], ends[1], z0, z1, d0, 12], [v, v, u0, u1, d0 + 2.55, 10]] as const) {
      const hw = Math.min(f, k1);
      for (let k = 1; k < n; k++) for (const s of [-1, 1]) if (k < 5 || k > n - 3) kit.rod(V(s * (f + 0.004), y0 + k * 0.195, a), V(s * (k1 + 0.004), y0 + k * 0.195, b), 0.012, VMAT.paint, 0xb3ab95, 4);
      for (let z = a + 0.6; z < b; z += 1.2) kit.box(hw * 2 + 0.36, 0.025, 0.05, VMAT.paint, 0x33322e, 0, y0 + (n === 12 ? 2.51 : 2.16), z);
    }
    // The stovepipe and its cowl, the galley's coal bunker, a water tank, the ladder up to the dormitory's door.
    const top = d0 + 4.7;
    drum(kit, 0.09, 0.09, 1.1, 8, IRON, 1.2, top + 0.5, u1 - 2.2);
    drum(kit, 0.2, 0.06, 0.16, 10, IRON, 1.2, top + 1.15, u1 - 2.2);
    ladder(kit, V(0.7, d0 + 0.05, z0 - 0.16), V(0.7, d0 + 2.5, z0 - 0.16), 0.45, 0x8a7a5c);
    guardRail(kit, [V(-w - 0.05, d0 + 2.5, u0 - 0.3), V(-w - 0.05, d0 + 2.5, z0 - 0.1), V(0.4, d0 + 2.5, z0 - 0.1)], 0.95, 0xe6e0cc, { every: 1.1 });
    guardRail(kit, [V(1.0, d0 + 2.5, z0 - 0.1), V(w + 0.05, d0 + 2.5, z0 - 0.1), V(w + 0.05, d0 + 2.5, u0 - 0.3)], 0.95, 0xe6e0cc, { every: 1.1 });
    // Curtains in the dormitory, every pair drawn a little differently.
    for (const s of [-1, 1]) lights(0.6, u1 - u0 - 0.6, 7, 0.8).forEach((o, k) => {
      for (const e of [-1, 1]) kit.box(0.02, 0.9, 0.14 + 0.05 * ((k * 2 + e + 3) % 3), VMAT.paint, 0xa8503c, s * (v - 0.075), d0 + 2.5 + 0.8 + 0.47, u0 + o.s + e * 0.28);
      kit.box(0.03, 0.03, 0.75, VMAT.paint, 0xf0ece0, s * (v - 0.07), d0 + 2.5 + 1.28, u0 + o.s);
    });
    // The gangway ladder over her side; washing on a line forward; oars and masts of the school's dinghies on deck.
    const y = d0 + 0.9;
    for (const e of [-0.22, 0.22]) wire(kit, V(hb / 2 - 0.45, y + 0.1, -L * 0.3 - 0.25 + e), V(hb / 2 + 1.2, 0.2, -L * 0.3 + 0.8 + e), 0.04, 0x8a7a5c, 5);
    for (let k = 1; k < 7; k++) {
      const p = V(hb / 2 - 0.45, y + 0.1, -L * 0.3 - 0.25).lerp(V(hb / 2 + 1.2, 0.2, -L * 0.3 + 0.8), k / 7);
      kit.box(0.2, 0.03, 0.44, VMAT.paint, 0x8a7a5c, p.x, p.y, p.z);
    }
    for (const z of [-L * 0.42, -L * 0.25]) wire(kit, V(-0.8, d0 - 0.05, z), V(-0.8, d0 + 2.1, z), 0.04, 0x8a7a5c, 5);
    wire(kit, V(-0.8, d0 + 1.95, -L * 0.42), V(-0.8, d0 + 1.95, -L * 0.25), 0.01, 0xcfcabb);
    [0xe8e4da, 0x6b7f99, 0xe8e4da, 0xa33a2a, 0x46536b, 0xe8e4da].forEach((c, k) => faces(kit, [[V(-0.8, d0 + 1.95, -L * 0.405 + k * 0.85), V(-0.8, d0 + 1.95, -L * 0.405 + k * 0.85 + 0.55), V(-0.72, d0 + 1.4, -L * 0.405 + k * 0.85 + 0.52), V(-0.74, d0 + 1.38, -L * 0.405 + k * 0.85 + 0.04)]], c, true));
    for (let k = 0; k < 6; k++) wire(kit, V(0.35 + k * 0.09, d0 + 0.12, -L * 0.375), V(0.5 + k * 0.09, d0 + 0.14, -L * 0.375 + 3.2), 0.03, 0xb08a55, 5);
  });
}

/** What the Kingswear Castle has over her deck, laid up in the creek: saloons, the bridge across the boxes, funnel, mast. */
function laidUp(kit: Kit, h: Hull, L: number, hb: number, outer: number, d0: number, deck: (z: number) => number): void {
  const hw = (hb - 0.9) / 2;
  const DARK = 0x302a26;
  for (const [z, l, k] of [[-L * 0.2, L * 0.26, -1], [L * 0.19, L * 0.24, 1]] as const) {
    const [a, b] = [z - l / 2, z + l / 2];
    const n = 7;
    const lights = spread(l, n, 0.82, 0.8, 1.0, 'glass', 0.35);
    // Two of the lights are gone and boarded over (her second winter in the creek).
    const side = lights.map((o, i) => (i === (k < 0 ? 4 : 1) ? { ...o, kind: 'door' as const, colour: 0x8f7c5c } : o));
    const end: Opening[] = [{ s: hw, sill: 0.3, w: 0.8, h: 1.65, kind: 'door', colour: 0x6b4022 }];
    const ends = drawnIn(h, hw, d0 - 0.15, a, b);
    house(kit, { ends, z0: a, z1: b, hw, y0: d0 - 0.2, y1: d0 + 2.0, colour: DARK, frame: 0x8a5a32, side, front: k < 0 ? spread(hw * 2, 4, 0.7, 0.8, 1.0, 'glass', 0.35) : end, back: k < 0 ? end : spread(hw * 2, 4, 0.7, 0.8, 1.0, 'glass', 0.35) });
    slab(kit, a - 0.2, b + 0.2, hw + 0.2, d0 + 2.1, 0.1, 0xb9b2a2, 0xd9d4c6);
  }
  const by = 0.75 + 1.9 + 0.14;
  // The bridge from box to box, a small house under it with the engine's skylight.
  kit.box(outer * 2, 0.1, 1.4, VMAT.paint, 0x86765e, 0, by - 0.05, 0.1);
  for (const e of [-0.62, 0.82]) kit.box(outer * 2, 0.16, 0.06, VMAT.paint, CREAM, 0, by - 0.1, e);
  // The funnel: as tall as it was, within its old solid, raked a little aft (it leaned forward).
  funnel(kit, 0, -2.42, d0, d0 + 7.35, 0.62, 0.58, 0xc9a45c, { top: 0.13, rake: 0.3 });
  const mz = -L * 0.27;
  drum(kit, 0.1, 0.06, 6.1, 8, 0x9a7448, 0, d0 + 5.15, mz);
  // A tarpaulin over the forward hatch, green with weather.
  const fz = -L * 0.38;
  kit.box(1.5, 0.3, 2.2, VMAT.canvas, 0x4a5640, 0, deck(fz) + 0.15, fz);
  kit.drawing(() => {
    guardRail(kit, [V(-outer + 0.05, by, 0.75), V(-outer + 0.05, by, -0.55), V(outer - 0.05, by, -0.55), V(outer - 0.05, by, 0.75)], 1.0, CREAM, { every: 1.05, cap: TEAK });
    guardRail(kit, [V(-outer + 0.05, by, 0.76), V(-0.9, by, 0.76)], 1.0, CREAM, { every: 1.05, cap: TEAK });
    guardRail(kit, [V(0.9, by, 0.76), V(outer - 0.05, by, 0.76)], 1.0, CREAM, { every: 1.05, cap: TEAK });
    // The wheel, lashed; the telegraph in its canvas; planks across the bridge.
    kit.add(new THREE.TorusGeometry(0.42, 0.03, 5, 16), VMAT.gloss, 0x7a4a22, place(0, by + 1.0, -0.22));
    for (let k = 0; k < 8; k++) kit.rod(V(0, by + 1.0, -0.22), V(Math.cos(k * 0.785) * 0.55, by + 1.0 + Math.sin(k * 0.785) * 0.55, -0.22), 0.016, VMAT.gloss, 0x7a4a22, 4);
    kit.box(0.2, 0.95, 0.2, VMAT.paint, TEAK, 0, by + 0.48, -0.36);
    drum(kit, 0.14, 0.17, 1.1, 8, 0x6d7257, 1.2, by + 0.55, 0);
    for (const e of [-0.35, 0, 0.35]) kit.box(outer * 2 - 0.1, 0.008, 0.02, VMAT.paint, 0x4b4030, 0, by + 0.004, 0.1 + e);
    shrouds(kit, d0 + 7.6, mz, hb / 2 - 0.15, deck(mz) + 0.8, [-0.8, 0.9], IRON, false);
    wire(kit, V(0, d0 + 8, mz), V(0, deck(-L / 2 + 1) + 0.9, -L / 2 + 0.7), 0.012, IRON);
    kit.box(0.18, 0.24, 0.18, VMAT.paint, IRON, 0, d0 + 6.6, mz - 0.14);
    for (const s of [-1, 1]) {
      wire(kit, V(s * 0.5, d0 + 6.4, -2.2), V(s * (hb / 2 - 0.15), d0 + 0.75, -4.6), 0.011, IRON);
      wire(kit, V(s * 0.5, d0 + 6.4, -2.2), V(s * (hb / 2 - 0.15), d0 + 0.75, 1.4), 0.011, IRON);
      ventilator(kit, s * 0.95, d0 + 0.05, -L * 0.345, 1.1, 0.14, CREAM, Math.PI);
      ventilator(kit, s * 1.4, d0 + 2.1, L * 0.24, 0.35, 0.12, CREAM);
      sideLamp(kit, s * (outer - 0.1), by + 0.62, -0.1, s);
    }
    // The tarpaulin's lashings, and the seats along her after deck, stacked for the winter.
    for (const e of [-0.8, 0, 0.8]) wire(kit, V(-0.77, deck(fz) + 0.31, fz + e), V(0.77, deck(fz) + 0.31, fz + e), 0.014, 0xa8905f);
    for (const s of [-1, 1]) seat(kit, s * 1.55, deck(L * 0.36), L * 0.33, L * 0.42, -s);
    skylight(kit, 0, d0 + 2.1, L * 0.16, 1.2, 1.6, 0.3, 0xb9b2a2);
  });
}

/**
 * PS Duke of Devonshire (docs/1967/afloat.md: about 50 m, dark hull with a pale upper strake and paddle boxes, a tall buff
 * funnel with a black top, a raised bridge over a deckhouse, one tall mast, boats in davits), to the figures File 5, free flight and her
 * solids are made from (src/gull/game/steamer.ts). `outline` is the model as it was: measured as she lies, never drawn.
 * Her deck is flat at 1.6 m, as her solids are; her sheer is in her bulwarks, which rise to the bow and a little to the stern.
 */
export function steamer1967(outline: THREE.BufferGeometry, name: string, turning = false): THREE.Group {
  const g = new THREE.Group();
  const kit = new Kit();
  kit.ship = true;
  const L = 52;
  const D = 1.6;
  const PB = STEAMER_PADDLE;
  const F = STEAMER_FUNNEL;
  const M = STEAMER_MAST;
  const by = PB.hub + PB.r;
  kit.solid(() => kit.add(outline, VMAT.paint));
  const ease = (v: number) => v * v * (3 - 2 * v);
  // Bulwarks forward of the mast and round the stern; between them her side ends at the deck and rails stand on it.
  const top = (z: number) => D + (z < -13 ? 0.85 * ease(Math.min(1, (-13 - z) / 1.6)) + 0.95 * Math.max(0, (-13 - z) / 13) ** 2 : z > 20 ? 0.7 * ease(Math.min(1, (z - 20) / 1.4)) + 0.25 * Math.max(0, (z - 20) / 6) ** 2 : 0);
  let h!: Hull;
  const sx = 2.6;
  const [s0, s1] = [4, 14];
  const roof = 3.925;
  const lights = spread(s1 - s0, 7, 0.92, 0.78, 1.0, 'glass', 0.45);
  kit.always(() => {
    // Her wheels are part of her as she lies; under way they are a mesh of their own, to be turned (steamerView.ts).
    if (!turning) paddleWheels(kit, PB.r - 0.5, 3.75, 6.85, 10, PB.hub);
    h = shell(kit, { length: L, beam: 7.2, top, deep: 1.4, entry: 0.34, full: 0.52, fine: 0.95, run: 0.26, square: 2.6, rake: 0.7, counter: 3.4, flare: 0.08, bottom: 0x6e2a22, boot: [0.22, 0x6e2a22], side: 0x1c1e20, line: [0xe9e5d8, 0.3], wear: 0.35, stations: 30, strakes: 3 });
    decking(kit, h, { z0: -L / 2 + 0.35, z1: L / 2 - 0.3, y: () => D + 0.02, camber: 0.05, colour: 0x94795a, planks: true, inside: 0xddd8ca, cap: TEAK, n: 30 });
    for (const s of [-1, 1]) {
      paddleBox(kit, s, { hub: PB.hub, r: PB.r, foot: 0.5, xi: 3.5, xo: 7.0, slots: 11, s0: 1.05, s1: 2.55, face: 0xeeeae0, rim: 0x1d1d1d, roof: 0xa39c8c, boss: 0x2c4c35 });
      // The sponsons: her deck carried out to the boxes, with a white edge over a black belting.
      for (const e of [-1, 1]) {
        const [zi, zo] = [e * 3.3, e * 7.4];
        const y = D + 0.03;
        const q = [V(s * 3.4, y, zi), V(s * 7.0, y, zi), V(s * 3.5, y, zo), V(s * 3.4, y, zo)];
        faces(kit, [q, q.map((p) => p.clone().setY(D - 0.2))], 0x94795a, true);
        const edge = (a: number, b: number, c: number) => faces(kit, [[V(q[1]!.x, a, q[1]!.z), V(q[2]!.x, a, q[2]!.z), V(q[2]!.x, b, q[2]!.z), V(q[1]!.x, b, q[1]!.z)]], c, true);
        edge(y + 0.02, D - 0.2, 0xe9e5d8);
        edge(D - 0.2, D - 0.42, 0x1c1e20);
      }
    }
    // The bridge from box to box; the deckhouse under it with its doors and lights.
    kit.box(14.2, 0.1, 1.5, VMAT.paint, 0x94795a, 0, by + 0.02, 0.2);
    for (const e of [-0.56, 0.96]) kit.box(14.3, 0.2, 0.07, VMAT.paint, 0xe9e5d8, 0, by - 0.04, e);
    house(kit, { z0: -0.5, z1: 0.9, hw: 1.6, y0: D, y1: by - 0.03, colour: 0xe6dcc0, frame: 0x7d4a22, side: [{ s: 0.7, sill: 1.0, w: 0.75, h: 0.65, kind: 'glass' }], front: spread(3.2, 3, 0.65, 0.65, 1.0, 'glass', 0.3), back: [{ s: 0.9, sill: 0.1, w: 0.8, h: 1.85, kind: 'door' }, { s: 2.3, sill: 1.0, w: 0.75, h: 0.65, kind: 'glass' }] });
    funnel(kit, 0, -F.base, F.y0, F.y1, F.r + 0.02, F.r, 0xc49a55, { rake: F.rake, top: 0.13, seg: 20 });
    // The saloon aft: cream over a brown dado, seven lights a side in white frames, its deck with a teak rail.
    house(kit, { z0: s0, z1: s1, hw: sx, y0: D + 0.45, y1: roof - 0.14, colour: 0xe6dcc0, frame: 0xf2efe6, deep: 0.1, side: lights.map((o) => ({ ...o, sill: 0.62 })), front: [{ s: sx, sill: -0.35, w: 1.1, h: 1.85, kind: 'door', colour: TEAK }], back: spread(sx * 2, 4, 0.85, 0.78, 0.62, 'glass', 0.4) });
    house(kit, { z0: s0 - 0.03, z1: s1 + 0.03, hw: sx + 0.03, y0: D - 0.05, y1: D + 0.46, colour: 0x5a3a26 });
    slab(kit, s0 - 0.2, s1 + 0.2, sx + 0.2, roof, 0.14, 0xcfc9b8, 0xf2efe6);
    for (const s of [-1, 1]) davitBoat(kit, s * 4.35, 2.45, 7.6, s, 4.9, D, { swung: 0.02, hull: 0xeeeae0, cover: 0x7a7a66 });
    drum(kit, M.r + 0.02, 0.07, M.y1 - M.y0, 10, 0x9a6b3a, 0, (M.y0 + M.y1) / 2, -M.at);
    cargoHatch(kit, 0, -8, 3, 4, D - 0.02, 2.0, 0x5a4632, 0x4a5640);
  });
  kit.drawing(() => {
    // The saloon roof's canvas, laid in widths across her and painted: its laps, and the battens at its edges.
    for (let z = s0 + 1.1; z < s1; z += 1.1) kit.box(sx * 2 - 0.1, 0.008, 0.035, VMAT.paint, 0xa9a290, 0, roof + 0.004, z);
    for (const s of [-1, 1]) kit.box(0.05, 0.012, s1 - s0, VMAT.paint, 0x9a927e, s * (sx - 0.1), roof + 0.006, (s0 + s1) / 2);
    draughtMarks(kit, h, [-L * 0.46, L * 0.42], 0.4, 1.3);
    shellScuttles(kit, h, () => 0.85, [-20, -18.4, -16.8, -15.2, -12, -10.4, -8.8, 9, 10.6, 12.2, 13.8, 15.4, 17], 0.15);
    nameOnShell(kit, h, name, -20.3, 5.4, 0.3, 0.72, 0xe9d9a6);
    // Her deck's seams, each as long as the deck is wide enough there.
    for (let x = 0.3; x < 3.3; x += 0.6) for (const s of [-1, 1]) {
      let zz: [number, number] | undefined;
      for (let z = -L / 2 + 1; z < L / 2 - 1; z += 0.5) if (halfAt(h, D, z) - 0.25 > x) zz = [zz ? zz[0] : z, z];
      if (zz) kit.box(0.02, 0.008, zz[1] - zz[0], VMAT.paint, 0x5e4a34, s * x, D + 0.035 - 0.05 * (x / 3.6) ** 2, (zz[0] + zz[1]) / 2);
    }
    for (const s of [-1, 1]) {
      nameOnBox(kit, name, s, 7.06, PB.hub, 2.72, 3.4, 2.5, 0x1c1e20);
      // Her rails: along the open deck, round the sponsons, on the saloon's roof (which is a deck).
      const side = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const z = a + ((b - a) * i) / n; return V(s * (halfAt(h, D - 0.05, z) - 0.09), D, z); });
      guardRail(kit, side(-13.2, -7.6, 4), 1.0, RAIL, { cap: TEAK });
      guardRail(kit, side(14.6, 20.4, 5), 1.0, RAIL, { cap: TEAK });
      for (const e of [-1, 1]) {
        guardRail(kit, [V(s * 6.94, D, e * 3.75), V(s * 3.6, D, e * 7.3)], 1.0, RAIL, { every: 1.0, cap: TEAK });
        for (const k of [0.1, 0.4, 0.7]) {
          const z = e * (3.3 + 4.1 * k);
          faces(kit, [[V(s * (7 - 3.5 * k - 0.05), D - 0.3, z), V(s * 3.4, D - 0.3, z), V(s * 3.3, 0.35, z)]], IRON, true);
        }
      }
      guardRail(kit, [V(s * (sx + 0.1), roof, s0), V(s * (sx + 0.1), roof, s1)], 0.8, RAIL, { every: 1.25, cap: TEAK });
      for (const [a, b] of [[-12.6, -10.2], [15.2, 19.8]] as const) seat(kit, s * (Math.min(halfAt(h, D, a), halfAt(h, D, b)) - 0.4), D, a, b, -s);
      hawseAnchor(kit, h, s, 1.75, -L / 2 + 2.6, 0.8);
      for (const z of [-L / 2 + 3.4, L / 2 - 3.6]) {
        bitts(kit, s * (halfAt(h, D, z) - 0.6), D, z, IRON, { r: 0.11, h: 0.45 });
        fairlead(kit, s * (halfAt(h, top(z + Math.sign(z) * 0.8) - 0.02, z + Math.sign(z) * 0.8) - 0.05), top(z + Math.sign(z) * 0.8), z + Math.sign(z) * 0.8, IRON);
      }
      ventilator(kit, s * 1.7, D, -3.4, 1.6, 0.21, 0xe9e5d8, Math.PI);
      ventilator(kit, s * 1.1, D, -11.4, 1.0, 0.15, 0xe9e5d8, Math.PI);
      sideLamp(kit, s * 7.0, by + 0.65, 0.0, s);
      // Funnel guys, and the awning's stanchions over the after deck with a ridge wire (no awning: it is fine).
      for (const [dz, x] of [[-4.6, 2.7], [1.6, 2.9]] as const) wire(kit, V(s * F.r * 0.9, F.y1 - 1.6, -F.base + F.rake * 0.8), V(s * x, D, -F.base + dz), 0.013, IRON);
      const posts = [15.2, 17.4, 19.6].map((z) => V(s * (halfAt(h, D, z) - 0.12), D, z));
      for (const p of posts) wire(kit, p, V(p.x, 3.9, p.z), 0.028, RAIL, 5);
      for (let i = 0; i < 2; i++) wire(kit, V(posts[i]!.x, 3.9, posts[i]!.z), V(posts[i + 1]!.x, 3.9, posts[i + 1]!.z), 0.012, RAIL);
      // Curtains drawn back in the saloon.
      lights.forEach((o) => { for (const e of [-1, 1]) kit.box(0.02, 0.76, 0.12, VMAT.paint, 0x8a2f2a, s * (sx - 0.085), D + 0.45 + 0.62 + 0.39, s0 + o.s + e * 0.38); });
    }
    guardRail(kit, [V(-sx - 0.1, roof, s1), V(sx + 0.1, roof, s1)], 0.8, RAIL, { every: 1.25, cap: TEAK });
    // The bridge: rails and dodger, the wheel, a telegraph each side, the binnacle, the bell, ladders down to the deck.
    const y = by + 0.07;
    guardRail(kit, [V(-7.0, y, 0.9), V(-7.0, y, -0.5), V(7.0, y, -0.5), V(7.0, y, 0.9)], 1.0, RAIL, { every: 1.4, cap: TEAK });
    for (const s of [-1, 1]) guardRail(kit, [V(s * 7.0, y, 0.92), V(s * 1.9, y, 0.92)], 1.0, RAIL, { every: 1.4, cap: TEAK });
    dodger(kit, V(-3.3, y + 0.1, -0.52), V(3.3, y + 0.1, -0.52), 0.85, 0xe4dcc6);
    kit.add(new THREE.TorusGeometry(0.5, 0.035, 5, 18), VMAT.gloss, 0x7a4a22, place(0, y + 1.1, 0.05));
    for (let k = 0; k < 8; k++) kit.rod(V(0, y + 1.1, 0.05), V(Math.cos(k * 0.785) * 0.64, y + 1.1 + Math.sin(k * 0.785) * 0.64, 0.05), 0.018, VMAT.gloss, 0x7a4a22, 4);
    kit.box(0.22, 1.0, 0.18, VMAT.paint, TEAK, 0, y + 0.5, -0.1);
    for (const s of [-1, 1]) {
      kit.add(new THREE.CylinderGeometry(0.06, 0.1, 1.0, 8), VMAT.gloss, 0xb08d3e, place(s * 1.5, y + 0.5, 0.1));
      kit.add(new THREE.CylinderGeometry(0.19, 0.19, 0.13, 14).rotateX(Math.PI / 2), VMAT.gloss, 0xb08d3e, place(s * 1.5, y + 1.1, 0.1));
      ladder(kit, V(s * 2.4, D, 1.75), V(s * 2.4, y, 1.02), 0.5, TEAK);
    }
    drum(kit, 0.15, 0.13, 0.9, 8, TEAK, 0.7, y + 0.45, -0.2);
    kit.add(new THREE.SphereGeometry(0.17, 8, 5), VMAT.gloss, 0xb08d3e, place(0.7, y + 1.0, -0.2));
    wire(kit, V(-2.0, y + 1.0, -0.5), V(-2.0, y + 1.42, -0.5), 0.02, IRON, 4);
    wire(kit, V(-2.0, y + 1.4, -0.5), V(-1.76, y + 1.4, -0.5), 0.02, IRON, 4);
    kit.add(new THREE.CylinderGeometry(0.05, 0.13, 0.2, 10), VMAT.gloss, 0xc9a24a, place(-1.78, y + 1.29, -0.5));
    // The steam pipe up the funnel's after side is the whistle's; the mast's yard, lamp, stays and shrouds.
    wire(kit, V(-2.4, 10.8, -M.at), V(2.4, 10.8, -M.at), 0.045, 0x9a6b3a, 6);
    shrouds(kit, 11.6, -M.at, 3.1, top(-M.at), [-0.9, 0.2, 1.3]);
    wire(kit, V(0, 13.2, -M.at), V(0, top(-25.2), -25.4), 0.014, IRON);
    wire(kit, V(0, 12.9, -M.at), V(0, y + 1.0, -0.5), 0.011, IRON);
    kit.box(0.2, 0.28, 0.2, VMAT.paint, IRON, 0, 9.6, -M.at - 0.18);
    for (const s of [-1, 1]) halyard(kit, V(s * 2.2, 10.78, -M.at), V(s * 2.9, D + 1.0, -12.4));
    windlass(kit, D, -21.4, 1.3, 1.3);
    capstan(kit, 0, D, 23, 0.24);
    coil(kit, 1.1, D + 0.02, 22.2, 0.34);
    coil(kit, -0.9, D + 0.02, -18.9, 0.34);
    // The companion to the fore cabin, the skylight over the engine, a jackstaff and an ensign staff, bare.
    kit.box(1.3, 1.1, 1.5, VMAT.paint, 0x7d4a22, 0, D + 0.55, -17);
    kit.box(1.5, 0.08, 1.7, VMAT.paint, 0xcfc9b8, 0, D + 1.14, -17);
    kit.box(0.7, 0.95, 0.03, VMAT.paint, 0x3a2416, 0, D + 0.5, -16.24);
    skylight(kit, 0, D, 2.4, 1.9, 1.9, 0.75, TEAK);
    kit.rod(V(0, D, -24.6), V(0, top(-25.3) + 1.9, -25.3), 0.03, VMAT.paint, 0x9a6b3a, 6);
    kit.rod(V(0, D - 0.02, 24.7), V(0, top(25.3) + 1.7, 25.5), 0.03, VMAT.paint, 0x9a6b3a, 6);
    // Lifebuoys along the saloon's roof rail.
    for (const s of [-1, 1]) for (const z of [6, 12]) lifebuoy(kit, s * (sx + 0.17), roof + 0.42, z, s);
    for (const s of [-1, 1]) {
      const p = onShell(h, s, 0.9, 6);
      if (p) weep(kit, h, s, 1.1, 11.4, 0.6, 0x5c3524, 0.06);
    }
  });
  g.add(kit.build('steamer'));
  if (turning) g.add(wheels(PB.r - 0.5, 3.75, 6.85, 10, PB.hub));
  return g;
}
