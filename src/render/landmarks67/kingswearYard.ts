import * as THREE from 'three';
import { Bits } from './close'; // Gull Britannia: (fronts)
import { closeSash, frameOf } from './trim'; // Gull Britannia: (fronts)
import { HEAD_F, SILL_F } from '../fabric/streetFit';
import type { Kit } from '../landmarks';
import { hipRoofGeometry } from '../station';
import { Front, prismOf } from './front';
import { STYLE, type Placed } from './signs';
import { DISCS, FOOTBRIDGE, SIGNAL_BOX, SIGNALS } from '../layout67/kingswearTrack';

/**
 * Gull Britannia (kingswear): Kingswear's railway as it was worked in June 1967 (docs/1967/kingswear.md), beside the
 * station's own buildings in ./kingswear.ts:
 *
 * - The footbridge of 1895 from Fore Street's foot over the yard to the shore (Wikipedia: "a long footbridge at the
 *   north end carries a footpath to the waterfront"; its line on the 25-inch sheet of about 1904 and today's footpath
 *   and steps): a lattice span on two trestles, a stair down to the shore. Solid: a perch.
 * - The signal box (1894, a new frame in 1960, closed October 1968) where the 25-inch sheet marks "S.B.": in the vee
 *   between the running lines north of the platform, opposite the turntable. Solid.
 * - Semaphore signals of the Western Region's lower-quadrant kind (A: where a terminus of this plan puts them; the
 *   1961 diagram was not read): the home bracket on the running line, the starters at the platform's end, ground discs
 *   at the points. Thin: drawing only (`kit.thin`); every post is listed in `POSTS` for the collision's plan of posts.
 * - On the platform: lamps, seats and barrows (E), a water crane at the platform's end (E).
 * - Plain boards on the two inns by their names (Ship Inn: A, its place from today's address; Steam Packet Inn: E, in
 *   the Fore Street row facing the station, ./inns.ts STEAM_PACKET).
 */

const C = {
  steel: 0x3f4a44,
  lattice: 0x4b564f,
  deck: 0x5a5148,
  stone: 0x7d766b,
  white: 0xe6e2d6,
  black: 0x1d1d1d,
  red: 0xa8231c,
  post: 0xdcd8cc,
  lamp: 0x2d3a33,
  glass: 0xe8e0b8,
  seat: 0x5b3b26,
  seatIron: 0x2a3a31,
  brick: 0x8e4a38,
  boxBoards: 0xd4c7a4,
  boxRoof: 0x4a4743,
  trim: 0x4a2a1c,
  boxGlass: 0x26313b,
  cabinGlass: 0x26313c, // Gull Britannia: (fronts) the operating floor's: no curtains, a lamp on at night
};

/** A thin post the collision should know (place, ground, height above it, radius): for agent footing's plan of posts. */
export interface Post {
  what: string;
  e: number;
  n: number;
  ground: number;
  height: number;
  radius: number;
}

/** The posts drawn here (filled as they are drawn; read by tests, the report and the collision's plan of posts). */
export const POSTS: Post[] = [];

/**
 * Gull Britannia (kingswear3): the platform lamps' lanterns (their glass's foot, in the scene's height), filled as they
 * are drawn and lit at night by ./index.ts `stationLights`.
 */
export const LAMP_GLASS: { e: number; n: number; y: number; ground: number }[] = [];

/**
 * Gull Britannia: (the lead) uprights that start above the ground: a bracket signal's dolls, standing on its bracket.
 * For the collision's plan of posts only (src/gull/view/heightCapture.ts gatherPosts); `ground` is the doll's foot.
 */
export const ALOFT: Post[] = [];

// Gull Britannia (kingswear2): the footbridge, the box, the signals and the discs are the track plan's
// (src/render/layout67/kingswearTrack.ts), so the trains and the garrison read the same places as are drawn here.
export { DISCS, FOOTBRIDGE, SIGNAL_BOX, SIGNALS };

function boxAt(kit: Kit, e: number, y: number, n: number, w: number, h: number, l: number, brg: number, hex: number): void {
  kit.box(e, y, n, w, h, l, brg, hex);
}

/**
 * Gull Britannia (station67): the footbridge's figures (m). Its deck is at FOOTBRIDGE.deck (m ODN); the lattice girders
 * either side are the parapets, their bottom booms `girder` under the deck's top, so a train passes under it with
 * 4.8 m to spare over the rail. The stair at the river end turns back along the shore from a landing.
 */
export const FOOTBRIDGE_FORM = {
  /** The girders' depth under the deck's top (bottom boom), and their height over it (top boom). */
  girder: 0.55,
  parapet: 1.3,
  /** The deck's solid lengths along the span. */
  piece: 4,
  /** The landing at the river end: its middle `landing` m beyond the span's end, square, `landingW` across. */
  landing: 1.3,
  landingW: 2.6,
  /** The stair: its width, a step's rise at most, a tread's thickness. */
  stairW: 1.5,
  rise: 0.19,
  tread: 0.12,
  /** A trestle's legs (square, m) and their offset outside the deck's edge. */
  leg: 0.32,
  legOut: 0.1,
} as const;

/** A level box of the footbridge (the train shed's kind: src/render/railway.ts ShedBox). */
export interface BridgeBox {
  e: number;
  n: number;
  /** The compass heading of its length (rad). */
  heading: number;
  hx: number;
  hz: number;
  h0: number;
  h1: number;
}

/**
 * Gull Britannia (station67): what is solid of the footbridge, as level boxes and posts, with the air under it. The
 * baked height grids hold one height a cell, so the bridge was a block from its deck to the yard over five roads (the
 * lead read the grid along every rail: +5.5 to +6.9 m). Now the drawn bridge is drawing only (`landmark-fine`) and this
 * plan is given to the world as the scenery's 'station' solids (src/gull/view/heightCapture.ts gatherScenery) and the
 * trestles' legs and the landing's as posts: the deck, the girders as parapets, the landing and the stair's treads.
 * The stone landing in the bank at Fore Street's end and the trestles' footings stay solid by being drawn (they stand
 * on the ground).
 */
export function footbridgePlan(ground: (e: number, n: number) => number): { boxes: BridgeBox[]; posts: Post[] } {
  const F = FOOTBRIDGE_FORM;
  const { a, b, deck, width } = FOOTBRIDGE;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ue = (b[0] - a[0]) / L;
  const un = (b[1] - a[1]) / L;
  const heading = Math.atan2(ue, un);
  const at = (s: number, x: number): [number, number] => [a[0] + ue * s + un * x, a[1] + un * s - ue * x];
  const boxes: BridgeBox[] = [];
  const posts: Post[] = [];
  const pieces = Math.ceil(L / F.piece);
  for (let k = 0; k < pieces; k++) {
    const s0 = (L * k) / pieces;
    const s1 = (L * (k + 1)) / pieces;
    const [e, n] = at((s0 + s1) / 2, 0);
    // A centimetre over at each end, so that two lengths meet with no crack between them.
    boxes.push({ e, n, heading, hx: width / 2 + 0.1, hz: (s1 - s0) / 2 + 0.01, h0: deck - F.girder, h1: deck });
    for (const x of [-width / 2, width / 2]) {
      const [pe, pn] = at((s0 + s1) / 2, x);
      boxes.push({ e: pe, n: pn, heading, hx: 0.08, hz: (s1 - s0) / 2 + 0.01, h0: deck, h1: deck + F.parapet });
    }
  }
  // The landing at the river end, with a rail round its far side.
  const [le, ln] = at(L + F.landing, 0);
  boxes.push({ e: le, n: ln, heading, hx: F.landingW / 2, hz: F.landingW / 2, h0: deck - F.girder, h1: deck });
  {
    const [re, rn] = at(L + F.landing + F.landingW / 2 - 0.08, 0);
    boxes.push({ e: re, n: rn, heading, hx: F.landingW / 2, hz: 0.08, h0: deck, h1: deck + 1.1 });
  }
  // The stair: from the landing's edge towards its foot, each tread a level box.
  for (const t of footbridgeStair(ground)) boxes.push({ e: t.e, n: t.n, heading: t.heading, hx: F.stairW / 2, hz: t.len / 2 + 0.01, h0: t.top - F.tread, h1: t.top });
  // The trestles' legs (the landing's are listed as they are drawn).
  for (const s of FOOTBRIDGE.trestles) {
    for (const x of [-width / 2 - F.legOut, width / 2 + F.legOut]) {
      const [pe, pn] = at(s, x);
      const g = ground(pe, pn);
      posts.push({ what: 'footbridge trestle', e: +pe.toFixed(2), n: +pn.toFixed(2), ground: +g.toFixed(2), height: +(deck - F.girder - g).toFixed(2), radius: F.leg / 2 + 0.02 });
    }
  }
  return { boxes, posts };
}

/** The stair's treads, from the landing down to the foot at FOOTBRIDGE.stairTo: each tread's middle, heading, length and top. */
export function footbridgeStair(ground: (e: number, n: number) => number): { e: number; n: number; heading: number; len: number; top: number }[] {
  const F = FOOTBRIDGE_FORM;
  const { a, b, deck } = FOOTBRIDGE;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ue = (b[0] - a[0]) / L;
  const un = (b[1] - a[1]) / L;
  const [le, ln] = [a[0] + ue * (L + F.landing), a[1] + un * (L + F.landing)];
  const [se, sn] = FOOTBRIDGE.stairTo;
  const g = ground(se, sn);
  const dl = Math.hypot(se - le, sn - ln);
  const de = (se - le) / dl;
  const dn = (sn - ln) / dl;
  // From the landing's edge (half its width from its middle, along the stair's line) to the foot.
  const start = F.landingW / 2;
  const run = dl - start;
  const steps = Math.ceil((deck - g) / F.rise);
  const len = run / steps;
  const out: { e: number; n: number; heading: number; len: number; top: number }[] = [];
  for (let k = 0; k < steps - 1; k++) {
    const d = start + (k + 0.5) * len;
    out.push({ e: le + de * d, n: ln + dn * d, heading: Math.atan2(de, dn), len, top: deck - (k + 1) * ((deck - g) / steps) });
  }
  return out;
}

/** Gull Britannia (station67): the footbridge's solids as last built (buildFootbridge), for the bake. */
export const FOOTBRIDGE_SOLIDS: { boxes: BridgeBox[] } = { boxes: [] };

/**
 * The footbridge of 1895 (Wikipedia, Kingswear railway station: "a long footbridge", not joined to the platforms, from
 * the main road to the waterfront: V): two lattice girders on two braced trestles and a stone landing in the bank at
 * Fore Street, a stair down to the shore. Drawn in `landmark-fine` (drawing only) but for the footings and the bank's
 * landing; what is solid of it is `footbridgePlan`, with the air under it, and its posts are listed in POSTS.
 */
export function buildFootbridge(kit: Kit, ground: (e: number, n: number) => number): void {
  const F = FOOTBRIDGE_FORM;
  const k = kit.thin;
  const { a, b, deck, width } = FOOTBRIDGE;
  const de = b[0] - a[0];
  const dn = b[1] - a[1];
  const L = Math.hypot(de, dn);
  const ue = de / L;
  const un = dn / L;
  const brg = (Math.atan2(ue, un) * 180) / Math.PI;
  const at = (s: number, x: number): [number, number] => [a[0] + ue * s + un * x, a[1] + un * s - ue * x];
  const plan = footbridgePlan(ground);
  FOOTBRIDGE_SOLIDS.boxes = plan.boxes;
  for (const p of plan.posts) POSTS.push(p);
  // The deck: planks on cross girders, its edge a dark plate.
  const [me, mn] = at(L / 2, 0);
  boxAt(k, me, deck - 0.12, mn, width, 0.12, L + 0.4, brg, C.deck);
  boxAt(k, me, deck - 0.32, mn, width - 0.1, 0.2, L + 0.4, brg, C.steel);
  for (let s = 0.4; s < L; s += 1.6) {
    const [ce, cn] = at(s, 0);
    boxAt(k, ce, deck - F.girder + 0.05, cn, width + 0.2, 0.18, 0.12, brg, C.steel);
  }
  for (const x of [-width / 2, width / 2]) {
    const [ge, gn] = at(L / 2, x);
    // Bottom boom (to the girder's depth), top boom, and the lattice between: diagonals each way about every 1.6 m.
    boxAt(k, ge, deck - F.girder, gn, 0.16, 0.22, L + 0.4, brg, C.steel);
    boxAt(k, ge, deck + F.parapet - 0.12, gn, 0.2, 0.12, L + 0.4, brg, C.steel);
    for (let s = 0.8; s < L; s += 1.6) {
      const [pe, pn] = at(s, x);
      for (const sg of [-1, 1]) {
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(pe, deck + 0.4, -pn),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (-brg * Math.PI) / 180, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sg * 0.75)),
          new THREE.Vector3(1, 1, 1),
        );
        // An open square bar (eight triangles; a box's ends are never seen).
        k.add(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 4, 1, true).rotateY(Math.PI / 4), m, C.lattice);
      }
    }
    // Uprights at every fourth panel.
    for (let s = 0.6; s < L; s += 4.8) {
      const [pe, pn] = at(s, x);
      boxAt(k, pe, deck - F.girder, pn, 0.14, F.girder + F.parapet, 0.1, brg, C.steel);
    }
  }
  // Trestles: two legs each, braced across, on stone footings in the gaps between the tracks (tools/kingswear/check.ts:
  // 3.7 m and more from the nearest track's middle). The footings are solid; the steel is drawing (its legs are posts).
  for (const s of FOOTBRIDGE.trestles) {
    let low = Infinity;
    for (const x of [-width / 2 - F.legOut, width / 2 + F.legOut]) {
      const [pe, pn] = at(s, x);
      const g = ground(pe, pn);
      low = Math.min(low, g);
      boxAt(k, pe, g - 0.2, pn, F.leg, deck - F.girder - g + 0.2, F.leg, brg, C.steel);
    }
    const [ce, cn] = at(s, 0);
    const g = ground(ce, cn);
    for (const y of [(g + deck) / 2 - 0.1, deck - F.girder - 0.5]) boxAt(k, ce, y, cn, width + 0.4, 0.18, 0.2, brg, C.steel);
    // Diagonal braces across the trestle.
    for (const sg of [-1, 1]) {
      const h = deck - F.girder - 0.5 - g;
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(ce, g + h / 2, -cn),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (-brg * Math.PI) / 180, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), sg * Math.atan2(width + 0.2, h))),
        new THREE.Vector3(1, 1, 1),
      );
      k.add(new THREE.BoxGeometry(0.08, Math.hypot(width + 0.2, h), 0.08), m, C.lattice);
    }
    boxAt(kit, ce, low - 0.3, cn, width + 1.0, 0.45, 1.0, brg, C.stone);
  }
  // The bank end: a stone landing into the slope below Fore Street (solid: it stands on the bank).
  {
    const [pe, pn] = at(-1.2, 0);
    const g = ground(pe, pn);
    boxAt(kit, pe, Math.min(g, deck) - 2.5, pn, width + 1.2, deck - Math.min(g, deck) + 2.5 - 0.3, 3.0, brg, C.stone);
  }
  // The river end: a landing on two legs, then the stair down to the shore, turned back along it, with stringers and
  // handrails.
  {
    const [be, bn] = at(L + F.landing, 0);
    boxAt(k, be, deck - 0.3, bn, F.landingW, 0.3, F.landingW, brg, C.deck);
    const [re, rn] = at(L + F.landing + F.landingW / 2 - 0.08, 0);
    boxAt(k, re, deck, rn, F.landingW, 1.1, 0.06, brg, C.steel);
    for (const x of [-F.landingW / 2 + 0.15, F.landingW / 2 - 0.15]) {
      const [pe, pn] = at(L + F.landing + F.landingW / 2 - 0.15, x);
      const g = ground(pe, pn);
      boxAt(k, pe, g - 0.2, pn, 0.2, deck - 0.3 - g + 0.2, 0.2, brg, C.steel);
      POSTS.push({ what: 'footbridge landing leg', e: +pe.toFixed(2), n: +pn.toFixed(2), ground: +g.toFixed(2), height: +(deck - 0.3 - g).toFixed(2), radius: 0.12 });
    }
    const treads = footbridgeStair(ground);
    for (const t of treads) boxAt(k, t.e, t.top - F.tread, t.n, F.stairW, F.tread, t.len + 0.02, (t.heading * 180) / Math.PI, C.deck);
    const [se, sn] = FOOTBRIDGE.stairTo;
    const g = ground(se, sn);
    const sde = se - be;
    const sdn = sn - bn;
    const sl = Math.hypot(sde, sdn);
    for (const x of [-(F.stairW / 2 + 0.05), F.stairW / 2 + 0.05]) {
      const ox = (sdn / sl) * x;
      const oy = (-sde / sl) * x;
      const mid = new THREE.Vector3(be + sde / 2 + ox, (deck + g) / 2 - 0.1, -(bn + sdn / 2 + oy));
      const dir = new THREE.Vector3(sde, g - deck, -sdn).normalize();
      k.add(new THREE.BoxGeometry(0.1, 0.3, Math.hypot(sl, deck - g)), new THREE.Matrix4().lookAt(new THREE.Vector3(), dir, new THREE.Vector3(0, 1, 0)).setPosition(mid), C.steel);
      k.add(new THREE.BoxGeometry(0.05, 0.05, Math.hypot(sl, deck - g)), new THREE.Matrix4().lookAt(new THREE.Vector3(), dir, new THREE.Vector3(0, 1, 0)).setPosition(mid.clone().add(new THREE.Vector3(0, 1.0, 0))), C.steel);
    }
    boxAt(k, se, g - 0.2, sn, 0.3, 1.4, 0.3, (Math.atan2(sde, sdn) * 180) / Math.PI, C.steel);
  }
}

/** The signal box (solid), its nameboard facing the river. */
export function buildSignalBox(kit: Kit, ground: (e: number, n: number) => number, signs: Placed[]): void {
  const { e, n, bearing, length, width } = SIGNAL_BOX;
  const t = (bearing * Math.PI) / 180;
  const half = length / 2;
  const F = new Front([e - Math.sin(t) * half, n - Math.cos(t) * half], [e + Math.sin(t) * half, n + Math.cos(t) * half]);
  // v > 0 is the east side (towards the turntable and platform 2's road); the nameboard and the steps face west.
  const base = ground(e, n);
  const hw = width / 2;
  F.box(kit, half, base - 0.4, 0, length, 3.1, width, C.brick);
  for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) F.box(kit, 1.4 + k * 2.1, base + 1.0, sg * (hw + 0.01), 0.8, 0.9, 0.04, C.boxGlass);
  const floor = base + 2.7;
  F.box(kit, half, floor, 0, length, 2.4, width, C.boxBoards);
  // Gull Britannia: (fronts) the locking room's windows near to: a frame of six panes under a flat arch of brick, a stone sill;
  // and the operating floor's bars across, its sill and the boards' corner posts.
  for (const W of [new Front(F.en(0, hw + 0.03), F.en(length, hw + 0.03)), new Front(F.en(length, -hw - 0.03), F.en(0, -hw - 0.03))]) {
    for (let k = 0; k < 3; k++) {
      const u = W.a[0] === F.en(0, hw + 0.03)[0] ? 1.4 + k * 2.1 : length - 1.4 - k * 2.1;
      closeSash(kit.thin.close, W, u, base + 1.0, 0.8, 0.9, 2, 2, { v: 0, frame: 0xf0ece0, surround: C.brick, t: 0.12, sillHex: C.stone });
    }
    new Bits().box(0.2, length - 0.2, floor + 1.2, floor + 1.23, 0, 0.04).box(0.2, length - 0.2, floor + 1.85, floor + 1.88, 0, 0.04).box(0.1, length - 0.1, floor + 0.75, floor + 0.85, -0.02, 0.12, true).box(0, 0.12, floor, floor + 2.4, -0.03, 0.03).box(length - 0.12, length, floor, floor + 2.4, -0.03, 0.03).add(kit.thin.close, frameOf(W), 0xf0ece0);
  }
  // The operating floor's windows round all four sides, in small panes (the box sat between the lines).
  for (const sg of [-1, 1]) {
    F.box(kit, half, floor + 0.85, sg * (hw + 0.01), length - 0.4, 1.35, 0.04, C.cabinGlass);
    for (let k = 0; k <= 11; k++) F.box(kit, 0.2 + ((length - 0.4) * k) / 11, floor + 0.85, sg * (hw + 0.03), 0.06, 1.35, 0.03, 0xf0ece0);
    F.box(kit, half, floor + 1.5, sg * (hw + 0.03), length - 0.4, 0.06, 0.03, 0xf0ece0);
  }
  for (const u of [0.01, length - 0.01]) F.box(kit, u, floor + 0.85, 0, 0.04, 1.35, width - 0.6, C.cabinGlass);
  F.box(kit, half, floor + 2.4, 0, length + 0.4, 0.12, width + 0.4, C.trim);
  // The hipped slate roof (a low pyramid on its long axis, E) and a stove pipe.
  kit.add(hipRoofGeometry(length + 0.8, width + 0.7, 1.4).rotateY(Math.PI / 2), F.m(half, floor + 2.52, 0), C.boxRoof);
  F.box(kit, 1.2, floor + 2.6, 0.8, 0.2, 2.0, 0.2, 0x2a2a2a);
  // Steps up the south end to a landing on the west side.
  F.box(kit, -0.6, base, -hw + 0.5, 1.2, 2.7, 1.0, 0x6e675d);
  signs.push({ spec: { ...STYLE.br, lines: [{ text: 'KINGSWEAR', size: 1 }], w: 2.6, h: 0.42 }, m: F.m(half, floor - 0.32, -(hw + 0.02), new THREE.Euler(0, Math.PI, 0)) });
  signs.push({ spec: { ...STYLE.br, lines: [{ text: 'KINGSWEAR', size: 1 }], w: 2.6, h: 0.42 }, m: F.m(half, floor - 0.32, hw + 0.02) });
}

/**
 * Gull Britannia: (trains) the arms the trains work (src/gull/game/trains.ts): platform 1's arm of the home bracket
 * (its main doll) and platform 1's starter. They are drawn by src/gull/view/trainsView.ts, where they move; the rest
 * stay drawn here, at danger.
 */
export const MOVING_ARMS: readonly { id: string; arm: number }[] = [
  { id: 'home', arm: 0 },
  { id: 'p1-starter', arm: 0 },
];

/** Gull Britannia: (trains) each moving arm's pivot (e, n, y m ODN) and the way it points (e, n unit), as drawn here. */
export function semaphoreArms(ground: (e: number, n: number) => number): { id: string; arm: number; e: number; n: number; y: number; le: number; ln: number }[] {
  const out: { id: string; arm: number; e: number; n: number; y: number; le: number; ln: number }[] = [];
  for (const s of SIGNALS) {
    const g = ground(s.e, s.n);
    const t = (s.facing * Math.PI) / 180;
    const fe = -Math.sin(t);
    const fn = -Math.cos(t);
    const le = -Math.cos(t);
    const ln = Math.sin(t);
    const dolls = s.arms === 1 ? [[0, 0, s.height]] : Array.from({ length: s.arms }, (_, i) => [(i - (s.arms - 1) / 2) * 1.3, 4.6, i === 0 ? 3.4 : 2.6]);
    dolls.forEach(([off, y0, h], i) => {
      if (!MOVING_ARMS.some((m) => m.id === s.id && m.arm === i)) return;
      const e = s.e + le * off!;
      const n = s.n + ln * off!;
      out.push({ id: s.id, arm: i, e: e + fe * 0.12, n: n + fn * 0.12, y: g + y0! + h! - 0.85, le, ln });
    });
  }
  return out;
}

/** A lower-quadrant semaphore: a white post, its arms at danger (horizontal), lamps, a finial (all drawing only). */
function semaphore(kit: Kit, s: (typeof SIGNALS)[number], ground: number): void {
  const k = kit.thin;
  const t = (s.facing * Math.PI) / 180;
  // The driver looks along `facing`; the signal's face looks back at him; the arm points to his left.
  const fe = -Math.sin(t);
  const fn = -Math.cos(t);
  const le = -Math.cos(t);
  const ln = Math.sin(t);
  const brg = s.facing;
  const dolls: [number, number, number][] = [];
  if (s.arms === 1) dolls.push([0, 0, s.height]);
  else {
    // A bracket: a platform at 5 m with dolls; the main route's doll the tallest.
    const by = ground + 4.6;
    k.box(s.e, by, s.n, 3.2, 0.12, 0.7, brg + 90, C.black);
    for (let i = 0; i < s.arms; i++) {
      const off = (i - (s.arms - 1) / 2) * 1.3;
      dolls.push([off, by - ground, i === 0 ? 3.4 : 2.6]);
    }
  }
  k.box(s.e, ground - 0.2, s.n, 0.24, (s.arms === 1 ? s.height : 4.6) + 0.2, 0.24, brg, C.post);
  // Gull Britannia: (the lead) the post at its drawn thickness (0.24 m square), to the bracket where it has one; the
  // dolls above a bracket are posts of their own (ALOFT), so that a gull passes between them and not through them.
  POSTS.push({ what: `signal ${s.id}`, e: s.e, n: s.n, ground: +ground.toFixed(2), height: s.arms === 1 ? s.height : 4.6, radius: 0.13 });
  for (const [i, [off, y0, h]] of dolls.entries()) {
    const e = s.e + le * off;
    const n = s.n + ln * off;
    if (s.arms > 1) {
      k.box(e, ground + y0, n, 0.16, h, 0.16, brg, C.post);
      ALOFT.push({ what: `doll ${s.id}`, e: +e.toFixed(2), n: +n.toFixed(2), ground: +(ground + y0).toFixed(2), height: h, radius: 0.09 });
    }
    const top = ground + y0 + h;
    k.add(new THREE.ConeGeometry(0.14, 0.45, 4), new THREE.Matrix4().makeTranslation(e, top + 0.22, -n), C.black);
    // The arm: 1.3 m, red with a white stripe, its pivot at the post, 0.7 m below the top.
    const ae = e + le * 0.75 + fe * 0.12;
    const an = n + ln * 0.75 + fn * 0.12;
    // Gull Britannia: (trains) an arm the trains work is drawn where it moves (MOVING_ARMS).
    if (!MOVING_ARMS.some((m) => m.id === s.id && m.arm === i)) {
      k.box(ae, top - 0.85, an, 1.3, 0.26, 0.04, brg + 90, C.red);
      k.box(e + le * 1.15 + fe * 0.14, top - 0.85, n + ln * 1.15 + fn * 0.14, 0.18, 0.26, 0.03, brg + 90, C.white);
    }
    // The spectacle and the lamp behind it.
    k.box(e - le * 0.25 + fe * 0.1, top - 1.2, n - ln * 0.25 + fn * 0.1, 0.5, 0.5, 0.04, brg + 90, C.black);
    k.box(e - le * 0.25 - fe * 0.12, top - 1.2, n - ln * 0.25 - fn * 0.12, 0.3, 0.4, 0.3, brg, C.black);
  }
  // A ladder up the post's back.
  k.box(s.e - fe * 0.3, ground, s.n - fn * 0.3, 0.4, Math.min(s.height, 4.5), 0.04, brg + 90, C.black);
}

/** The signals and the ground discs. */
export function buildSignals(kit: Kit, ground: (e: number, n: number) => number): void {
  for (const s of SIGNALS) semaphore(kit, s, ground(s.e, s.n));
  for (const d of DISCS) {
    const g = ground(d.e, d.n);
    const t = (d.facing * Math.PI) / 180;
    kit.thin.box(d.e, g, d.n, 0.3, 0.45, 0.3, d.facing, C.black);
    kit.thin.add(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 12).rotateX(Math.PI / 2), new THREE.Matrix4().makeRotationY(-t).setPosition(d.e, g + 0.75, -d.n), C.white);
    kit.thin.add(new THREE.BoxGeometry(0.5, 0.1, 0.05), new THREE.Matrix4().makeRotationY(-t).setPosition(d.e - Math.sin(t) * 0.03, g + 0.75, -(d.n - Math.cos(t) * 0.03)), C.red);
  }
}

/** A platform lamp (Western Region pattern, E): a post with a lantern. Drawing only; the post listed. */
export function platformLamp(kit: Kit, e: number, n: number, y: number): void {
  const k = kit.thin;
  k.box(e, y, n, 0.12, 3.2, 0.12, 0, C.lamp);
  k.box(e, y + 3.2, n, 0.34, 0.5, 0.34, 45, C.glass);
  LAMP_GLASS.push({ e, n, y: y + 3.2, ground: y }); // Gull Britannia (kingswear3): lit at night (./index.ts)
  k.add(new THREE.ConeGeometry(0.3, 0.3, 4), new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(e, y + 3.85, -n), C.lamp);
  POSTS.push({ what: 'platform lamp', e: +e.toFixed(2), n: +n.toFixed(2), ground: +y.toFixed(2), height: 4.0, radius: 0.1 });
}

/** A platform seat, its back to `brg` + 180 (drawing only). */
export function platformSeat(kit: Kit, e: number, n: number, y: number, brg: number): void {
  const k = kit.thin;
  const t = (brg * Math.PI) / 180;
  const be = -Math.sin(t) * 0.22;
  const bn = -Math.cos(t) * 0.22;
  k.box(e, y + 0.42, n, 2.0, 0.06, 0.42, brg + 90, C.seat);
  k.box(e + be, y + 0.5, n + bn, 2.0, 0.42, 0.05, brg + 90, C.seat);
  for (const s of [-0.85, 0.85]) k.box(e + Math.cos(t) * s, y, n - Math.sin(t) * s, 0.06, 0.9, 0.5, brg, C.seatIron);
}

/** A four-wheeled platform barrow (drawing only). */
export function platformBarrow(kit: Kit, e: number, n: number, y: number, brg: number): void {
  const k = kit.thin;
  k.box(e, y + 0.38, n, 0.9, 0.08, 1.8, brg, 0x6a5440);
  for (const s of [-0.65, 0.65]) for (const c of [-0.35, 0.35]) k.box(e + Math.sin((brg * Math.PI) / 180) * s + Math.cos((brg * Math.PI) / 180) * c, y, n + Math.cos((brg * Math.PI) / 180) * s - Math.sin((brg * Math.PI) / 180) * c, 0.07, 0.36, 0.36, brg, 0x222222);
  k.box(e - Math.sin((brg * Math.PI) / 180) * 0.95, y + 0.38, n - Math.cos((brg * Math.PI) / 180) * 0.95, 0.85, 0.6, 0.05, brg, 0x4a3a2c);
}

/** A water crane (E): a column, its arm swung along the platform, the leather bag hanging, a brazier (drawing only). */
export function waterCrane(kit: Kit, e: number, n: number, y: number, brg: number): void {
  const k = kit.thin;
  const t = (brg * Math.PI) / 180;
  k.add(new THREE.CylinderGeometry(0.22, 0.3, 3.4, 10), new THREE.Matrix4().makeTranslation(e, y + 1.7, -n), 0x2b2f2c);
  const ae = e + Math.sin(t) * 1.4;
  const an = n + Math.cos(t) * 1.4;
  k.box(ae, y + 3.2, an, 0.2, 0.2, 2.8, brg, 0x2b2f2c);
  const te = e + Math.sin(t) * 2.7;
  const tn = n + Math.cos(t) * 2.7;
  k.add(new THREE.CylinderGeometry(0.11, 0.13, 1.6, 8), new THREE.Matrix4().makeTranslation(te, y + 2.4, -tn), 0x2a2420);
  k.add(new THREE.CylinderGeometry(0.2, 0.18, 0.5, 8), new THREE.Matrix4().makeTranslation(e - Math.sin(t) * 0.8, y + 0.25, -(n - Math.cos(t) * 0.8)), 0x1a1a1a);
  POSTS.push({ what: 'water crane', e: +e.toFixed(2), n: +n.toFixed(2), ground: +y.toFixed(2), height: 3.4, radius: 0.3 });
}

/**
 * Gull Britannia (kingswear4): the goods shed "on the river side of the main station train shed" (Wikipedia, Kingswear
 * railway station: V that it stood there; it housed the gauge-conversion gang in 1892). Its form is that of the long
 * pitched roof beside the train shed in Aerofilms' photographs of 1928 (Britain from Above EPW024180, EPW024212: E,
 * read for form only): a long, narrow shed parallel to the platform road, its roof the second of the two ridges the
 * station shows the river. That it still stood in June 1967, two years after the goods traffic ended, is assumed (A:
 * no source of the 1960s was reached). Rubble of the local grey stone with dressed quoins, a slate roof with a
 * ridge of clay tiles and coped gables, two sliding doors under a timber awning on the yard side, small windows high
 * on the track side (A: a goods shed of the Great Western's country pattern).
 *
 * Where: `from` to `to` m along the platform road from the buffers (before them is the same straight line carried
 * on), `inner` to `outer` m out from its centre line on the river side. Beyond the train shed's boarded side runs the
 * release road, 3.2 m out: the inner wall keeps the trains' 2.5 m from it and the eaves' 0.4 m besides
 * (reports/agents/trains.md); the far end keeps 1.4 m short of the nearest of the people who stand about the wharf by
 * the street's plan, and the near end is on the wharf's level (tests/gull/kingswear4.test.ts). Solid: the bake takes it.
 */
export const GOODS_SHED = { from: -4, to: 18, inner: 6.2, outer: 12.4, wall: 4.4, rise: 2.5 } as const;

/** The frame of the platform road at s m from the buffers: the point and the unit vector out to the river side. */
export type RoadFrame = (s: number) => { p: { e: number; n: number }; re: number; rn: number };

/** The platform road's frame as a straight line through its first 20 m, carried on before the buffers. */
function straight(at: RoadFrame): RoadFrame {
  const a = at(0);
  const b = at(20);
  const ue = (b.p.e - a.p.e) / 20;
  const un = (b.p.n - a.p.n) / 20;
  return (s) => ({ p: { e: a.p.e + ue * s, n: a.p.n + un * s }, re: a.re, rn: a.rn });
}

/** The goods shed's outline (e, n), counter-clockwise, from the platform road's frame. */
export function goodsShedRing(road: RoadFrame): [number, number][] {
  const G = GOODS_SHED;
  const at = straight(road);
  const pt = (s: number, w: number): [number, number] => {
    const q = at(s);
    // `re, rn` point to the platform (south-east): the river side is the other way.
    return [q.p.e - q.re * w, q.p.n - q.rn * w];
  };
  const r: [number, number][] = [pt(G.from, G.inner), pt(G.to, G.inner), pt(G.to, G.outer), pt(G.from, G.outer)];
  let a = 0;
  for (let i = 0; i < 4; i++) a += r[i]![0] * r[(i + 1) % 4]![1] - r[(i + 1) % 4]![0] * r[i]![1];
  return a >= 0 ? r : r.reverse();
}

/** The goods shed (see GOODS_SHED), standing on the lowest ground under it. Solid, but for the drawing-only trim. */
export function buildGoodsShed(kit: Kit, road: RoadFrame, ground: (e: number, n: number) => number): void {
  const G = GOODS_SHED;
  const at = straight(road);
  const q0 = at(G.from);
  const q1 = at(G.to);
  // The long walls as fronts: `yard` faces the river (outward), `track` faces the platform road.
  const o = (q: typeof q0, w: number): [number, number] => [q.p.e - q.re * w, q.p.n - q.rn * w];
  const yard = new Front(o(q1, G.outer), o(q0, G.outer));
  const track = new Front(o(q0, G.inner), o(q1, G.inner));
  const L = yard.length;
  const W = G.outer - G.inner;
  const ring = [o(q0, G.inner), o(q1, G.inner), o(q1, G.outer), o(q0, G.outer)];
  const g = Math.min(...ring.map(([e, n]) => ground(e, n)), ...[0.25, 0.5, 0.75].map((f) => ground((ring[0]![0] + ring[2]![0]) / 2 + (f - 0.5) * (ring[1]![0] - ring[0]![0]), (ring[0]![1] + ring[2]![1]) / 2 + (f - 0.5) * (ring[1]![1] - ring[0]![1]))));
  const eaves = g + G.wall;
  const S = { stone: 0x77726a, quoin: 0x9a958b, plinth: 0x5f5a53, slate: 0x434447, ridge: 0x6a5446, door: 0x3e2a1e, doorLine: 0x2c1f16, awning: 0x4f4236, glass: 0x23292e, sill: 0x9a958b };
  // Walls: the body in the stone's grey, a plinth course, quoins up each corner.
  const body = (y0: number, y1: number, hex: number, grow = 0) => {
    const ce = ring.reduce((a, p) => a + p[0], 0) / 4;
    const cn = ring.reduce((a, p) => a + p[1], 0) / 4;
    const grown = ring.map(([e, n]) => {
      const d = Math.hypot(e - ce, n - cn) || 1;
      return [e + ((e - ce) / d) * grow, n + ((n - cn) / d) * grow] as [number, number];
    });
    kit.add(prismOf(grown, y0, y1), new THREE.Matrix4(), hex);
  };
  body(g - 0.4, eaves, S.stone);
  body(g - 0.4, g + 0.45, S.plinth, 0.06);
  for (const F of [yard, track]) {
    for (const u of [0.25, F.length - 0.25]) {
      for (let y = g + 0.45, k = 0; y < eaves - 0.2; y += 0.42, k++) F.box(kit.thin, u + (k % 2 ? 0.1 : -0.1) * (u < 1 ? 1 : -1), y, 0.02, 0.62, 0.36, 0.05, S.quoin);
    }
  }
  // The yard side: two sliding doors on their rails under a timber awning on brackets (the awning is solid: a perch).
  for (const f of [0.3, 0.7]) {
    const u = L * f;
    yard.box(kit, u, g, 0.04, 3.0, 3.3, 0.1, S.door);
    for (const x of [-0.75, 0, 0.75]) yard.box(kit.thin, u + x, g + 0.1, 0.1, 0.05, 3.1, 0.03, S.doorLine);
    yard.box(kit.thin, u, g + 3.35, 0.12, 3.6, 0.1, 0.08, 0x2a2a2a);
  }
  yard.box(kit, L / 2, g + 3.75, 0.85, L * 0.72, 0.12, 1.7, S.awning, new THREE.Euler(0.12, 0, 0));
  for (const f of [0.14, 0.5, 0.86]) yard.box(kit.thin, L * 0.5 + (f - 0.5) * L * 0.72, g + 3.2, 0.55, 0.1, 0.5, 1.0, S.awning, new THREE.Euler(-0.75, 0, 0));
  // Small windows high on both long walls, between the doors and towards the ends.
  for (const F of [yard, track]) {
    const us = F === yard ? [0.1, 0.5, 0.9] : [0.12, 0.31, 0.5, 0.69, 0.88];
    for (const f of us) {
      const u = F.length * f;
      F.box(kit.thin, u, g + 2.55, 0.02, 0.95, 1.1, 0.05, S.glass);
      F.box(kit.thin, u, g + 2.45, 0.05, 1.15, 0.12, 0.1, S.sill);
      F.box(kit.thin, u, g + 3.62, 0.03, 1.1, 0.14, 0.06, S.sill);
    }
  }
  // The gables, the roof and its ridge. The ridge runs the length on the middle line, the slopes oversail the walls.
  const mid = (G.inner + G.outer) / 2;
  const P = (s: number, w: number, y: number) => {
    const q = at(s);
    return new THREE.Vector3(q.p.e - q.re * w, y, -(q.p.n - q.rn * w));
  };
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, hex: number, k: Kit = kit) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => v.toArray()), 3));
    k.add(geo, new THREE.Matrix4(), hex);
    const back = new THREE.BufferGeometry();
    back.setAttribute('position', new THREE.Float32BufferAttribute([a, c, b, a, d, c].flatMap((v) => v.toArray()), 3));
    k.add(back, new THREE.Matrix4(), hex);
  };
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, hex: number) => {
    for (const [x, y, z] of [[a, b, c], [a, c, b]] as const) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([x, y, z].flatMap((v) => v.toArray()), 3));
      kit.add(geo, new THREE.Matrix4(), hex);
    }
  };
  const ridgeY = eaves + G.rise;
  for (const s of [G.from, G.to]) tri(P(s, G.inner, eaves), P(s, G.outer, eaves), P(s, mid, ridgeY), S.stone);
  const over = 0.4;
  // The eaves' height where the slope oversails the wall by `over`.
  const eavesOut = eaves - (G.rise * over) / (W / 2);
  for (const [w0, sign] of [[G.inner, -1], [G.outer, 1]] as const) {
    const we = w0 + sign * over;
    quad(P(G.from - 0.3, we, eavesOut), P(G.to + 0.3, we, eavesOut), P(G.to + 0.3, mid, ridgeY), P(G.from - 0.3, mid, ridgeY), S.slate);
    // A darker line of slates along the eaves (the gutter's shadow) and a fascia.
    quad(P(G.from - 0.3, we, eavesOut - 0.22), P(G.to + 0.3, we, eavesOut - 0.22), P(G.to + 0.3, we, eavesOut), P(G.from - 0.3, we, eavesOut), S.door, kit.thin);
  }
  // Ridge tiles and the gables' coping, drawing only.
  for (const sgn of [-1, 1]) quad(P(G.from - 0.3, mid + sgn * 0.18, ridgeY - 0.06), P(G.to + 0.3, mid + sgn * 0.18, ridgeY - 0.06), P(G.to + 0.3, mid, ridgeY + 0.12), P(G.from - 0.3, mid, ridgeY + 0.12), S.ridge, kit.thin);
  for (const s of [G.from - 0.15, G.to + 0.15]) {
    for (const [w0, w1] of [[G.inner - 0.15, mid], [G.outer + 0.15, mid]] as const) {
      quad(P(s, w0, eaves + 0.05), P(s, w1, ridgeY + 0.2), P(s + (s < G.to ? 0.3 : -0.3), w1, ridgeY + 0.2), P(s + (s < G.to ? 0.3 : -0.3), w0, eaves + 0.05), S.quoin, kit.thin);
    }
  }
  // The gable ends: a loading door to the north-east (the yard), a small window to the south-west.
  const ne = new Front(o(q1, G.inner), o(q1, G.outer));
  ne.box(kit, W / 2, g, 0.04, 2.4, 3.0, 0.1, S.door);
  const sw = new Front(o(q0, G.outer), o(q0, G.inner));
  sw.box(kit.thin, W / 2, g + 2.6, 0.02, 0.9, 1.0, 0.05, S.glass);
}

/** A building's window rows as the town draws them: storeys of `storey` metres counted from `datum`, under `eaves`. */
export interface StoreyLines {
  datum: number;
  storey: number;
  eaves: number;
}

/** A name board's height (m) and its clearance over the ground below it (m). */
const BOARD = { h: 0.62, clear: 2.2 } as const;

/**
 * Gull Britannia: (the lead) where a name board goes up a wall whose window rows are `lines`: the foot (m ODN) of a
 * board `BOARD.h` high in the lowest blank band between two rows of windows (from one row's heads to the next row's
 * sills, src/render/fabric/facade.ts) that clears the highest ground along the wall by a door's height and lies under
 * the eaves. Undefined when the wall has no such band. A board at a fixed height lay across the windows of the corner
 * house at the foot of Fore Street. Rows run below the datum as well as above it: a house on a slope counts its
 * storeys from the street at its front and has floors under that on its downhill walls (that corner house's datum
 * is Fore Street behind it, 4 m above the pavement on its other side).
 */
export function boardFoot(lines: StoreyLines, groundMax: number): number | undefined {
  for (let k = -4; k < 8; k++) {
    const lo = lines.datum + (k + HEAD_F) * lines.storey;
    const hi = Math.min(lines.datum + (k + 1 + SILL_F) * lines.storey, lines.eaves - 0.1);
    if (hi - lo < BOARD.h + 0.1) continue;
    if (lo < groundMax + BOARD.clear) continue;
    return (lo + hi - BOARD.h) / 2;
  }
  return undefined;
}

/**
 * A plain board across a wall of a footprint facing about `faceDeg`: the inn's name, painted (no brewery's mark).
 * Drawing only (`kit.thin`). The wall is the longest that faces within 60° of `faceDeg` and is not `hidden` (a point
 * 1.5 m out from its middle inside another building: a party wall). Returns a point 1.5 m in front of the board and the
 * board's foot, or undefined when no wall will take it.
 */
export function innBoard(
  kit: Kit,
  signs: Placed[],
  ring: readonly (readonly [number, number])[],
  base: number,
  faceDeg: number,
  text: string,
  at: {
    lines?: StoreyLines;
    ground?: (e: number, n: number) => number;
    hidden?: (e: number, n: number) => boolean;
    /** The board's greatest width (m) and its paint; Kingswear's dark green and cream if left out. */
    look?: { w?: number; fg?: string; bg?: string };
  } = {},
): { e: number; n: number; y: number } | undefined {
  let best: Front | undefined;
  for (let i = 0; i < ring.length; i++) {
    const F = new Front(ring[i]!, ring[(i + 1) % ring.length]!);
    if (F.length < 3) continue;
    const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    const off = Math.abs(((az - faceDeg + 540) % 360) - 180);
    if (off >= 60 || (best && F.length <= best.length)) continue;
    if (at.hidden?.(...F.en(F.length / 2, 1.5))) continue;
    best = F;
  }
  if (!best) return undefined;
  const w = Math.min(best.length - 1.2, at.look?.w ?? 5.5);
  const fg = at.look?.fg ?? '#efe6cc';
  const bg = at.look?.bg ?? '#1f2a22';
  let groundMax = -Infinity;
  if (at.ground) for (let u = 0; u <= best.length; u += 0.5) groundMax = Math.max(groundMax, at.ground(...best.en(u, 0.6)));
  const y = (at.lines && at.ground ? boardFoot(at.lines, groundMax) : undefined) ?? base + 2.95;
  best.box(kit.thin, best.length / 2, y, 0.02, w + 0.12, BOARD.h, 0.06, parseInt(bg.slice(1), 16));
  signs.push({ spec: { lines: [{ text, size: 1, font: 'serif' }], fg, bg, edge: true, w, h: BOARD.h - 0.12 }, m: best.m(best.length / 2, y + BOARD.h / 2, 0.06) });
  const [e, n] = best.en(best.length / 2, 1.5);
  return { e, n, y };
}
