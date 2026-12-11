import * as THREE from 'three';
import { HEAD_F, SILL_F } from '../fabric/streetFit';
import type { Kit } from '../landmarks';
import { hipRoofGeometry } from '../station';
import { Front } from './front';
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
 * - Plain boards on the two inns by their names (Ship Inn, Steam Packet Inn: A, their places from today's addresses).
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

/** The footbridge (solid). */
export function buildFootbridge(kit: Kit, ground: (e: number, n: number) => number): void {
  const { a, b, deck, width } = FOOTBRIDGE;
  const de = b[0] - a[0];
  const dn = b[1] - a[1];
  const L = Math.hypot(de, dn);
  const ue = de / L;
  const un = dn / L;
  const brg = (Math.atan2(ue, un) * 180) / Math.PI;
  const at = (s: number, x: number): [number, number] => [a[0] + ue * s + un * x, a[1] + un * s - ue * x];
  // Deck and the two lattice girders as parapets (1.3 m), with their top and bottom booms.
  const [me, mn] = at(L / 2, 0);
  boxAt(kit, me, deck - 0.3, mn, width, 0.3, L + 0.4, brg, C.deck);
  for (const x of [-width / 2, width / 2]) {
    const [ge, gn] = at(L / 2, x);
    boxAt(kit, ge, deck - 0.45, gn, 0.14, 0.2, L + 0.4, brg, C.steel);
    boxAt(kit, ge, deck + 1.25, gn, 0.18, 0.12, L + 0.4, brg, C.steel);
    // The lattice: diagonals each way, about every 1.2 m (thin flat bars in the girder's plane).
    for (let s = 0.6; s < L; s += 1.2) {
      const [pe, pn] = at(s, x);
      for (const sg of [-1, 1]) {
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(pe, deck + 0.4, -pn),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (-brg * Math.PI) / 180, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sg * 0.75)),
          new THREE.Vector3(1, 1, 1),
        );
        kit.add(new THREE.BoxGeometry(0.06, 1.95, 0.06), m, C.lattice);
      }
    }
  }
  // Trestles: two legs each, braced, on the yard in the gaps between the tracks (tools/kingswear/check.ts: 3.7 m and
  // more from the nearest track's middle).
  for (const s of FOOTBRIDGE.trestles) {
    for (const x of [-width / 2 - 0.1, width / 2 + 0.1]) {
      const [pe, pn] = at(s, x);
      const g = ground(pe, pn);
      boxAt(kit, pe, g - 0.2, pn, 0.32, deck - g - 0.25, 0.32, brg, C.steel);
    }
    const [ce, cn] = at(s, 0);
    const g = ground(ce, cn);
    boxAt(kit, ce, (g + deck) / 2 - 0.1, cn, width + 0.4, 0.18, 0.2, brg, C.steel);
    boxAt(kit, ce, g - 0.3, cn, width + 1.0, 0.45, 1.0, brg, C.stone);
  }
  // The bank end: a stone landing into the slope below Fore Street.
  {
    const [pe, pn] = at(-1.2, 0);
    const g = ground(pe, pn);
    boxAt(kit, pe, Math.min(g, deck) - 2.5, pn, width + 1.2, deck - Math.min(g, deck) + 2.5 - 0.3, 3.0, brg, C.stone);
  }
  // The river end: a stair down to the shore, turned back along the shore (south-west), with its own handrails.
  {
    const [se, sn] = FOOTBRIDGE.stairTo;
    const g = ground(se, sn);
    const [be, bn] = at(L + 0.9, 0);
    const sde = se - be;
    const sdn = sn - bn;
    const sl = Math.hypot(sde, sdn);
    const sb = (Math.atan2(sde, sdn) * 180) / Math.PI;
    boxAt(kit, be, deck - 0.3, bn, 2.6, 0.3, 2.6, brg, C.deck);
    const steps = Math.ceil((deck - g) / 0.19);
    for (let k = 0; k < steps; k++) {
      const f = (k + 0.5) / steps;
      const y = deck - (k + 1) * ((deck - g) / steps);
      boxAt(kit, be + sde * f, y, bn + sdn * f, 1.5, 0.12, sl / steps + 0.02, sb, C.deck);
    }
    // Stringers and a post at the foot.
    for (const x of [-0.8, 0.8]) {
      const ox = (sdn / sl) * x;
      const oy = (-sde / sl) * x;
      const mid = new THREE.Vector3(be + sde / 2 + ox, (deck + g) / 2 - 0.1, -(bn + sdn / 2 + oy));
      const dir = new THREE.Vector3(sde, g - deck, -sdn).normalize();
      kit.add(new THREE.BoxGeometry(0.12, 0.35, Math.hypot(sl, deck - g)), new THREE.Matrix4().lookAt(new THREE.Vector3(), dir, new THREE.Vector3(0, 1, 0)).setPosition(mid), C.steel);
      kit.thin.add(new THREE.BoxGeometry(0.05, 0.05, Math.hypot(sl, deck - g)), new THREE.Matrix4().lookAt(new THREE.Vector3(), dir, new THREE.Vector3(0, 1, 0)).setPosition(mid.clone().add(new THREE.Vector3(0, 1.0, 0))), C.steel);
    }
    boxAt(kit, se, g - 0.2, sn, 0.3, deck - g + 1.4, 0.3, sb, C.steel);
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
  // The operating floor's windows round all four sides, in small panes (the box sat between the lines).
  for (const sg of [-1, 1]) {
    F.box(kit, half, floor + 0.85, sg * (hw + 0.01), length - 0.4, 1.35, 0.04, C.boxGlass);
    for (let k = 0; k <= 11; k++) F.box(kit, 0.2 + ((length - 0.4) * k) / 11, floor + 0.85, sg * (hw + 0.03), 0.06, 1.35, 0.03, 0xf0ece0);
    F.box(kit, half, floor + 1.5, sg * (hw + 0.03), length - 0.4, 0.06, 0.03, 0xf0ece0);
  }
  for (const u of [0.01, length - 0.01]) F.box(kit, u, floor + 0.85, 0, 0.04, 1.35, width - 0.6, C.boxGlass);
  F.box(kit, half, floor + 2.4, 0, length + 0.4, 0.12, width + 0.4, C.trim);
  // The hipped slate roof (a low pyramid on its long axis, E) and a stove pipe.
  kit.add(hipRoofGeometry(length + 0.8, width + 0.7, 1.4).rotateY(Math.PI / 2), F.m(half, floor + 2.52, 0), C.boxRoof);
  F.box(kit, 1.2, floor + 2.6, 0.8, 0.2, 2.0, 0.2, 0x2a2a2a);
  // Steps up the south end to a landing on the west side.
  F.box(kit, -0.6, base, -hw + 0.5, 1.2, 2.7, 1.0, 0x6e675d);
  signs.push({ spec: { ...STYLE.br, lines: [{ text: 'KINGSWEAR', size: 1 }], w: 2.6, h: 0.42 }, m: F.m(half, floor - 0.32, -(hw + 0.06), new THREE.Euler(0, Math.PI, 0)) });
  signs.push({ spec: { ...STYLE.br, lines: [{ text: 'KINGSWEAR', size: 1 }], w: 2.6, h: 0.42 }, m: F.m(half, floor - 0.32, hw + 0.06) });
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
 * the eaves. Undefined when the wall has no such band. A board at a fixed height lay across the Steam Packet's windows.
 * Rows run below the datum as well as above it: a house on a slope counts its storeys from the street at its front
 * and has floors under that on its downhill walls (the Steam Packet's datum is Fore Street behind it, 4 m above the
 * pavement its board looks over).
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
