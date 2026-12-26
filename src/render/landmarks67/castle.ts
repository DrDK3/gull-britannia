import * as THREE from 'three';
import { KIT_FACE, type Kit } from '../landmarks';
import { DRESSED } from './surfaces';
import { towerFlag } from './churches';
import { Front, ccw } from './front';
import { Bits } from './close';
import { IRON, frameOf } from './trim';

/**
 * Gull Britannia (landmarks3): Dartmouth Castle's gun tower as it stood in 1967 (docs/1967/castle.md), drawn on the
 * data's footprint at (529, −637) in place of the crenellated block the town's generator made of it.
 *
 *  - The small round tower at the water (the chain tower, begun 1481), its lower part limestone and its upper part
 *    slatestone (the listing: "slate was later used for the round tower's upper portions"), on a battered foot.
 *  - The square gun tower beside it to the south-east, merged with it: slatestone rubble with red sandstone quoins and
 *    dressings, seven large rectangular gunports near the water in its basement, small square-headed windows and
 *    loops above, a flat lead roof inside a crenellated parapet raised on the landward side, a machicolation over the
 *    door, and the stair turret projecting from its south side and rising above the roof as a lookout.
 *  - The open gun platforms either side: a low round bastion on the rock to the east and the walled platform to the
 *    south, entered from the path by the eighteenth-century doorway (brick segmental arch, six-panel door).
 *  - Rock and weed at its foot, the wall along the path, the Ministry's notice, and the garrison's flag on the turret.
 *
 * In the landmarks' kit (`landmarks67`, solid: the bake reads it) except thin things (weed, the flag), which go to
 * `kit.thin` (`landmark-fine`, which the bake leaves out); the flagstaff is a post (./churchPosts.ts). No new draw call.
 * Every size not in a source is an estimate (E). Deterministic: no Math.random.
 */

type P = [number, number];
const DEG = Math.PI / 180;

/** Colours (sRGB). Grey rubble as the castle reads in photographs; red sandstone dressings (the listing). */
export const CASTLE_STONE = {
  lime: 0x8a857b,
  slate: 0x6f6b63,
  square: 0x76716a,
  red: 0x82604f,
  coping: 0x9c968a,
  // (review 9, Z-15) Old lead is a dull, slightly warm grey; the blue-green it was read as two pools from the air.
  lead: 0x5f5d59,
  dark: 0x141618,
  rock: 0x5a554c,
  weed: 0x3e4330,
  oak: 0x4a3324,
  brick: 0x8d4a38,
};

/**
 * The plan and heights (m ODN; e, n). The round tower is the footprint's round lobe to the north-west, a little
 * larger than the data draws it so that it reads as a tower from the river (E); the square tower lies beside it to the
 * south-east (the listing), its long axis on 105°. Heights E: the listing gives none; the turret rises 5.5 m (18 ft)
 * above the roof (Wikipedia).
 */
export const CASTLE = {
  round: { c: [522.5, -632.4] as P, r: 4.7, roof: 14.9 },
  square: { c: [531.0, -635.6] as P, len: 11.0, wid: 9.4, brg: 105, roof: 15.4 },
  /** Projects from the square tower's south side (the listing); `along` from its middle. */
  turret: { along: 2.1, w: 3.2, top: 20.9 },
  /** The east bastion on the rock, and the south platform with the door from the path. */
  east: { c: [538.4, -637.6] as P, r: 3.5, floor: 6.4 },
  south: { ring: [[528.6, -639.6], [535.4, -640.6], [535.9, -645.2], [533.5, -647.0], [528.4, -648.4]] as P[], floor: 9.2 },
  /** The flagstaff on the turret's leads (a post), and its height (m). */
  staff: 4.6,
  /** Mean high water springs, about (m ODN, E): the weed below it, the rock showing above it. */
  mhws: 2.4,
};

/** A small deterministic hash in [0, 1). */
function hash(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** The square tower's corners, counter-clockwise. */
export function squareRing(): P[] {
  const { c, len, wid, brg } = CASTLE.square;
  const t = brg * DEG;
  const u: P = [Math.sin(t), Math.cos(t)];
  const v: P = [Math.cos(t), -Math.sin(t)];
  const pts: P[] = [];
  for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) pts.push([c[0] + (u[0] * su * len) / 2 + (v[0] * sv * wid) / 2, c[1] + (u[1] * su * len) / 2 + (v[1] * sv * wid) / 2]);
  return ccw(pts);
}

/** The turret's centre (on the square tower's south wall line, half out of it). */
export function turretAt(): P {
  const { c, wid, brg } = CASTLE.square;
  const t = brg * DEG;
  const u: P = [Math.sin(t), Math.cos(t)];
  const v: P = [Math.cos(t), -Math.sin(t)];
  const a = CASTLE.turret.along;
  const across = wid / 2 + 0.2;
  // v points to the south-south-west here (brg 105°): the south wall.
  return [c[0] + u[0] * a + v[0] * across, c[1] + u[1] * a + v[1] * across];
}

/** A front tangent to a circle at outward bearing `az` (deg): u along the tangent (0 at the touching point), v out. */
function tangent(c: P, r: number, az: number): Front {
  const t = az * DEG;
  const p: P = [c[0] + Math.sin(t) * r, c[1] + Math.cos(t) * r];
  const ue = -Math.cos(t);
  const un = Math.sin(t);
  return new Front([p[0] - ue, p[1] - un], [p[0] + ue, p[1] + un]);
}

/** The edge of a counter-clockwise ring whose outward bearing is nearest `deg`. */
function sideFacing(ring: readonly P[], deg: number): Front {
  let best = new Front(ring[0]!, ring[1]!);
  let off = 999;
  for (let i = 0; i < ring.length; i++) {
    const F = new Front(ring[i]!, ring[(i + 1) % ring.length]!);
    const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    const d = Math.abs(((az - deg + 540) % 360) - 180);
    if (d < off) {
      off = d;
      best = F;
    }
  }
  return best;
}

// ------------------------------------------------------------------ openings, in a front's frame (u along, v out)

/** A gunport: a deep dressed surround standing out of the wall round a dark opening, so that it reads as a hole. */
function gunport(kit: Kit, F: Front, u: number, sill: number, w: number, h: number, stone: number): void {
  const s = 0.26;
  // The surround from 0.15 m inside the wall's face to 0.27 m out of it.
  F.box(kit, u, sill - 0.22, 0.06, w + 2 * s, 0.22, 0.42, stone);
  F.box(kit, u, sill + h, 0.06, w + 2 * s, 0.26, 0.42, stone);
  for (const sd of [-1, 1]) F.box(kit, u + sd * (w / 2 + s / 2), sill, 0.06, s, h, 0.42, stone);
  // The opening: black at the back, a splay of shadowed stone either side of it.
  F.box(kit, u, sill, 0.02, w, h, 0.04, CASTLE_STONE.dark);
  for (const sd of [-1, 1]) F.box(kit, u + sd * (w / 2 - 0.06), sill, 0.1, 0.12, h, 0.2, 0x34322e);
  joints(kit, F, u, sill - 0.22, w + 2 * s, h + 0.48, [0.22, 0.22 + h], s, 0.27, stone);
}

/**
 * Gull Britannia: (bays) the joints between a surround's stones, for the near level: two beds up each jamb and the
 * heads' and sills' own uprights, a dark line a hair before the stone. The surrounds were one smooth sheet close to.
 */
function joints(kit: Kit, F: Front, u: number, y: number, w: number, h: number, beds: readonly [number, number], jamb: number, v: number, stone: number): void {
  const K = kit.thin.close;
  if (!K) return;
  const b = new Bits();
  const z = v + 0.004;
  const line = (x0: number, x1: number, y0: number, y1: number) => b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
  const [lo, hi] = beds;
  for (const s of [-1, 1]) {
    const x = u + s * (w / 2 - jamb / 2);
    for (const q of [0, 0.36, 0.7, 1]) line(x - jamb / 2, x + jamb / 2, y + lo + (hi - lo) * q - 0.007, y + lo + (hi - lo) * q + 0.007);
  }
  const stones = Math.max(2, Math.round(w / 0.55));
  for (let k = 1; k < stones; k++) {
    const x = u - w / 2 + (w * k) / stones;
    line(x - 0.007, x + 0.007, y + hi, y + h);
    if (k % 2 || stones < 3) line(x - 0.007, x + 0.007, y, y + lo);
  }
  b.add(K, frameOf(F), shade(stone, 0.5));
}

/** A loop for handguns: a tall slit with a round oillet at its foot, in a dressed surround. */
export function loop(kit: Kit, F: Front, u: number, y: number, h: number, stone: number): void {
  F.box(kit, u, y - 0.12, 0.03, 0.42, h + 0.24, 0.2, stone);
  F.box(kit, u, y, 0.04, 0.13, h, 0.2, CASTLE_STONE.dark);
  F.box(kit, u, y - 0.05, 0.04, 0.3, 0.26, 0.2, CASTLE_STONE.dark);
}

/** A small square-headed window of two lights, deep in a red sandstone surround. */
export function smallWindow(kit: Kit, F: Front, u: number, sill: number, w: number, h: number, stone: number): void {
  F.box(kit, u, sill - 0.14, 0.08, w + 0.4, 0.14, 0.3, stone);
  F.box(kit, u, sill + h, 0.08, w + 0.4, 0.2, 0.3, stone);
  for (const sd of [-1, 1]) F.box(kit, u + sd * (w / 2 + 0.1), sill, 0.08, 0.2, h, 0.3, stone);
  F.box(kit, u, sill, 0.01, w, h, 0.02, 0x1e252b);
  F.box(kit, u, sill, 0.03, 0.08, h, 0.06, stone);
  joints(kit, F, u, sill - 0.14, w + 0.4, h + 0.34, [0.14, 0.14 + h], 0.2, 0.23, stone);
  // Its iron: an upright in each light and two bars across (E).
  const K = kit.thin.close;
  if (K) {
    const b = new Bits();
    for (const s of [-1, 1]) b.box(u + s * (w / 4) - 0.012, u + s * (w / 4) + 0.012, sill, sill + h, 0.03, 0.055);
    for (const q of [0.33, 0.67]) b.box(u - w / 2, u + w / 2, sill + h * q - 0.012, sill + h * q + 0.012, 0.03, 0.055, true);
    b.add(K, frameOf(F), IRON);
  }
}

/** A crenellated parapet along a front from u0 to u1, standing on `y`: a wall `thick`, merlons, a coping. */
function parapet(kit: Kit, F: Front, u0: number, u1: number, y: number, wallH: number, thick: number, hex: number, merlonH = 0.72, pitch = 1.55): void {
  const len = u1 - u0;
  if (len < 0.3) return;
  F.box(kit, (u0 + u1) / 2, y, -thick / 2, len, wallH - 0.1, thick, hex);
  F.box(kit, (u0 + u1) / 2, y + wallH - 0.1, -thick / 2, len + 0.06, 0.1, thick + 0.12, CASTLE_STONE.coping);
  const count = Math.max(1, Math.round(len / pitch));
  const mw = Math.min(0.95, (len / count) * 0.6);
  for (let k = 0; k < count; k++) {
    const u = u0 + (len * (k + 0.5)) / count;
    const tone = hash(u * 3.1, y) > 0.5 ? hex : shade(hex, 1.06);
    F.box(kit, u, y + wallH, -thick / 2, mw, merlonH - 0.08, thick, tone);
    F.box(kit, u, y + wallH + merlonH - 0.08, -thick / 2, mw + 0.08, 0.08, thick + 0.1, CASTLE_STONE.coping);
  }
}

function shade(hex: number, k: number): number {
  const c = (sh: number) => Math.max(0, Math.min(255, Math.round(((hex >> sh) & 255) * k)));
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

/** A crenellated parapet round a circle (centre c, radius r) on `y`, from bearing a0 to a1 (deg, clockwise). */
function roundParapet(kit: Kit, c: P, r: number, y: number, a0: number, a1: number, wallH: number, hex: number, segs: number): void {
  const span = a1 - a0;
  const chord = 2 * r * Math.sin((span / segs / 2) * DEG);
  for (let k = 0; k < segs; k++) {
    const az = a0 + (span * (k + 0.5)) / segs;
    const F = tangent(c, r, az);
    F.box(kit, 1, y, -0.3, chord + 0.08, wallH - 0.1, 0.6, hex);
    F.box(kit, 1, y + wallH - 0.1, -0.3, chord + 0.14, 0.1, 0.72, CASTLE_STONE.coping);
    if (k % 2 === 0) {
      F.box(kit, 1, y + wallH, -0.3, chord * 0.9, 0.64, 0.6, k % 4 === 0 ? hex : shade(hex, 1.07));
      F.box(kit, 1, y + wallH + 0.64, -0.3, chord * 0.9 + 0.08, 0.08, 0.7, CASTLE_STONE.coping);
    }
  }
}

/**
 * A cylinder (or a cone's frustum) round c from y0 to y1, with its own smooth normals. (blocks) Of rubble, it tells the
 * kit's shader its radius (`KIT_FACE.rubble` and the radius in thousandths), so that the courses are measured round it.
 */
function drum(kit: Kit, c: P, r0: number, r1: number, y0: number, y1: number, hex: number, segs = 36, open = false): void {
  const was = kit.surface;
  if (DRESSED.get(hex) === KIT_FACE.rubble) kit.surface = KIT_FACE.rubble + r1 / 1000;
  kit.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, segs, 1, open), new THREE.Matrix4().makeTranslation(c[0], (y0 + y1) / 2, -c[1]), hex, true);
  kit.surface = was;
}

/** A ring of rock along a polyline of (e, n) points, `out` m beyond it to the right (outward), with weed below MHWS. */
function rocks(kit: Kit, line: readonly P[], foot: number, seed: number): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const F = new Front(line[i]!, line[i + 1]!);
    const count = Math.max(1, Math.round(F.length / 1.7));
    for (let k = 0; k < count; k++) {
      const h1 = hash(seed + i * 7.3, k * 3.1);
      const h2 = hash(seed + k * 1.7, i * 5.9);
      const u = ((k + 0.5) / count) * F.length;
      const v = 0.4 + h1 * 1.6;
      const w = 1.3 + h2 * 1.4;
      const d = 1.2 + h1 * 1.1;
      const top = CASTLE.mhws + h2 * 1.0 - v * 0.25;
      const rot = new THREE.Euler(h1 * 0.25 - 0.12, (h2 - 0.5) * 1.2, h2 * 0.2 - 0.1);
      const tone = shade(CASTLE_STONE.rock, 0.88 + 0.24 * h1);
      // A boulder, not a block: a squashed dodecahedron, its top below the box's so the weed still shows.
      const rh = top - foot;
      kit.add(new THREE.DodecahedronGeometry(0.5, 0).scale(w, rh * 1.15, d).translate(0, rh * 0.45, 0), F.m(u, foot, v, rot), tone);
      // Weed on the rock below high water (drawing only: thin, and the rock under it is the solid).
      const wt = Math.min(top - 0.35, CASTLE.mhws - 0.7 + h1 * 0.3);
      F.box(kit.thin, u, foot + 0.2, v, w + 0.08, wt - foot - 0.2, d + 0.08, shade(CASTLE_STONE.weed, 0.9 + 0.2 * h2), rot);
    }
  }
}

/** Long-and-short quoins up a corner where two fronts meet (F1's end is F2's start), from y0 to y1. */
function quoins(kit: Kit, F1: Front, F2: Front, y0: number, y1: number, hex: number): void {
  const step = 0.7;
  let k = 0;
  for (let y = y0; y + step <= y1; y += step, k++) {
    const long = k % 2 === 0;
    F1.box(kit, F1.length - (long ? 0.5 : 0.28), y + 0.03, 0, long ? 1.0 : 0.56, step - 0.07, 0.08, hex);
    F2.box(kit, long ? 0.28 : 0.5, y + 0.03, 0, long ? 0.56 : 1.0, step - 0.07, 0.08, hex);
  }
}

/** A board on two posts (the index's standing board), for the Ministry's notice. */
export type StandBoard = (e: number, n: number, faceDeg: number, ground: number) => void;

export interface CastleStats {
  /** Where the flagstaff stands and its foot (m ODN). */
  staff: { e: number; n: number; foot: number; top: number };
  /** The square tower's and the round tower's parapet walks (m ODN), and the turret's top. */
  roofs: { square: number; round: number; turret: number };
}

/**
 * Build the gun tower into the kit. `ground` is the town's ground (m ODN); `board` puts the Ministry's notice up
 * by the path (the index's standing board, so that its lettering goes to the signs' one mesh).
 */
export function buildDartmouthCastle(kit: Kit, ground: (e: number, n: number) => number, board?: StandBoard): CastleStats {
  const S = CASTLE_STONE;
  const R = CASTLE.round;
  const Q = CASTLE.square;
  // The rock the castle stands on runs down under the water: every wall goes down below low water.
  const foot = -1.6;

  // ---- the square tower
  const sq = squareRing();
  const fronts = sq.map((p, i) => new Front(p, sq[(i + 1) % 4]!));
  // A plinth on the rock, a little wider than the walls, with a weathered (sloping) top, just above high water.
  const plinthTop = 2.6;
  for (const F of fronts) {
    F.box(kit, F.length / 2, foot, -0.1, F.length + 0.9, plinthTop - foot, 1.1, shade(S.square, 0.9));
    F.box(kit, F.length / 2, plinthTop - 0.05, 0.12, F.length + 0.8, 0.22, 0.6, S.coping, new THREE.Euler(-0.35, 0, 0));
  }
  kit.add(new THREE.ExtrudeGeometry(new THREE.Shape(sq.map(([e, n]) => new THREE.Vector2(e, n))), { depth: Q.roof - foot, bevelEnabled: false }).applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, foot, 0, -1, 0, 0, 0, 0, 0, 1)), new THREE.Matrix4(), S.square);
  // The leads.
  kit.add(new THREE.ShapeGeometry(new THREE.Shape(sq.map(([e, n]) => new THREE.Vector2(e, n)))).applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, Q.roof + 0.02, 0, -1, 0, 0, 0, 0, 0, 1)), new THREE.Matrix4(), S.lead);
  // String courses at the floors.
  for (const y of [8.3, 11.9]) for (const F of fronts) F.box(kit, F.length / 2, y, 0, F.length + 0.2, 0.22, 0.14, S.red);
  for (let i = 0; i < 4; i++) quoins(kit, fronts[i]!, fronts[(i + 1) % 4]!, plinthTop + 0.25, Q.roof, S.red);
  // Which front is which: north (to the harbour), east (to the channel), south (the platform), west (the round tower).
  const north = sideFacing(sq, 15);
  const east = sideFacing(sq, 105);
  const south = sideFacing(sq, 195);
  const west = sideFacing(sq, 285);
  // The seven large rectangular gunports of the basement, near the water (four to the harbour, three to the mouth).
  // (Five to the harbour; two to the mouth either side of the east bastion, which covers the middle of that front.)
  for (const [F, us] of [[north, [0.12, 0.31, 0.5, 0.69, 0.88]], [east, [0.1, 0.9]]] as const) {
    for (const f of us) gunport(kit, F, F.length * f, 3.2, 1.25, 0.85, S.red);
  }
  // The upper floors: small square-headed windows and loops (the listing), two floors.
  for (const [F, wins] of [[north, [[0.35, 12.6], [0.62, 9.2], [0.75, 12.6]]], [east, [[0.5, 12.6]]], [south, [[0.45, 12.4]]]] as const) {
    for (const [f, sill] of wins) smallWindow(kit, F, F.length * f, sill, 0.7, 0.85, S.red);
  }
  for (const F of [north, east]) for (const f of [0.12, 0.88]) loop(kit, F, F.length * f, 6.2, 1.3, S.red);
  // The door from the south platform, and the machicolation over it at the parapet (the listing: 20th-century, but
  // in its original position).
  const du = south.length * 0.24;
  const fl = CASTLE.south.floor;
  for (const sd of [-1, 1]) south.box(kit, du + sd * 0.7, fl, 0.1, 0.3, 2.2, 0.3, S.red);
  south.box(kit, du, fl + 2.2, 0.1, 1.7, 0.4, 0.3, S.red);
  south.box(kit, du, fl, 0.02, 1.1, 2.2, 0.06, S.oak);
  for (const y of [0.5, 1.6]) south.box(kit, du - 0.15, fl + y, 0.06, 0.7, 0.06, 0.03, 0x17181a);
  const mt = Q.roof - 0.8;
  for (const k of [-1, -0.33, 0.33, 1]) south.box(kit, du + k * 1.1, mt - 0.7, 0.3, 0.3, 0.7, 0.6, S.square);
  south.box(kit, du, mt, 0.4, 2.8, 0.25, 0.8, S.red);
  south.box(kit, du, mt + 0.25, 0.5, 2.8, 2.55, 0.6, S.square);
  for (const k of [-1, 0, 1]) south.box(kit, du + k * 1.0, mt + 2.8, 0.5, 0.55, 0.62, 0.6, S.square);
  // The parapet, raised on the landward side (the listing): 1.0 m higher on the south and west fronts.
  for (const F of fronts) {
    const landward = F === south || F === west;
    parapet(kit, F, 0, F.length, Q.roof, landward ? 2.0 : 1.0, 0.7, S.square);
  }

  // ---- the stair turret, out of the south wall and up above the roof as a lookout
  const T = CASTLE.turret;
  const tc = turretAt();
  const th = Q.brg * DEG;
  const tu: P = [Math.sin(th), Math.cos(th)];
  const tv: P = [Math.cos(th), -Math.sin(th)];
  const tr: P[] = ccw(
    ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => [tc[0] + (tu[0] * a * T.w) / 2 + (tv[0] * b * T.w) / 2, tc[1] + (tu[1] * a * T.w) / 2 + (tv[1] * b * T.w) / 2] as P),
  );
  const tFronts = tr.map((p, i) => new Front(p, tr[(i + 1) % 4]!));
  const tFoot = CASTLE.south.floor - 0.2;
  kit.box(tc[0], tFoot, tc[1], T.w, T.top - tFoot, T.w, Q.brg, S.square);
  for (const F of tFronts) F.box(kit, F.length / 2, Q.roof + 2.1, 0, F.length + 0.2, 0.2, 0.14, S.red);
  const tSouth = sideFacing(tr, 195);
  const tEast = sideFacing(tr, 105);
  for (const y of [11.0, 14.0, 17.6]) loop(kit, tSouth, tSouth.length / 2, y, 1.0, S.red);
  loop(kit, tEast, tEast.length / 2, 18.2, 1.0, S.red);
  for (const F of tFronts) parapet(kit, F, 0, F.length, T.top, 0.9, 0.45, S.square, 0.62, 1.1);
  kit.add(new THREE.ShapeGeometry(new THREE.Shape(tr.map(([e, n]) => new THREE.Vector2(e, n)))).applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, T.top + 0.02, 0, -1, 0, 0, 0, 0, 0, 1)), new THREE.Matrix4(), S.lead);
  // The garrison's flag on a staff on the turret's leads (a post: ./churchPosts.ts), flown in the wind by the dressing.
  towerFlag(kit, tc[0], tc[1], T.top, CASTLE.staff, "Dartmouth Castle's flagstaff");

  // ---- the round tower: battered foot, limestone below and slatestone above, crenellated
  const rc = R.c;
  drum(kit, rc, R.r + 0.75, R.r, foot, plinthTop, S.lime);
  drum(kit, rc, R.r, R.r, plinthTop, 9.6, S.lime);
  drum(kit, rc, R.r, R.r, 9.6, R.roof, S.slate);
  drum(kit, rc, R.r + 0.12, R.r + 0.12, 9.5, 9.75, S.coping, 36, true);
  drum(kit, rc, R.r + 0.14, R.r + 0.14, R.roof - 0.55, R.roof - 0.3, S.coping, 36, true);
  drum(kit, rc, R.r - 0.5, R.r - 0.5, R.roof, R.roof + 0.03, S.lead, 28);
  // Its parapet only on the side clear of the square tower, which it merges with up there (the listing).
  roundParapet(kit, rc, R.r, R.roof, 165, 415, 1.0, S.slate, 18);
  // Three gunports and four musket loops, put through the round tower afterwards (the scheduling): to the harbour.
  for (const az of [300, 345, 30]) gunport(kit, tangent(rc, R.r, az), 1, 3.2, 0.95, 0.72, S.lime);
  for (const az of [280, 322, 8, 52]) {
    const F = tangent(rc, R.r, az);
    F.box(kit, 1, 6.9, 0.04, 0.6, 0.6, 0.26, S.lime);
    F.box(kit, 1, 7.05, 0.06, 0.3, 0.3, 0.26, S.dark);
  }
  for (const az of [320, 20]) smallWindow(kit, tangent(rc, R.r, az), 1, 11.4, 0.7, 0.95, S.red);
  for (const az of [250, 350, 60]) loop(kit, tangent(rc, R.r, az), 1, 10.2, 1.1, S.lime);

  // ---- the east bastion: a low round gun platform on the rock, crenellated
  const E = CASTLE.east;
  drum(kit, E.c, E.r + 0.5, E.r, foot, 3.6, S.lime, 28);
  drum(kit, E.c, E.r, E.r, 3.6, E.floor, S.square, 28);
  drum(kit, E.c, E.r + 0.1, E.r + 0.1, E.floor - 0.35, E.floor - 0.15, S.coping, 28, true);
  roundParapet(kit, E.c, E.r, E.floor, -10, 200, 1.1, S.square, 12);
  for (const az of [70, 135]) gunport(kit, tangent(E.c, E.r + 0.1, az), 1, E.floor + 1.1, 0.7, 0.4, S.lime);

  // ---- the south platform: a walled gun platform, thick crenellated parapets (the listing), the door from the path
  const sp = ccw(CASTLE.south.ring);
  const spFoot = Math.min(...sp.map(([e, n]) => ground(e, n))) - 1.5;
  kit.add(new THREE.ExtrudeGeometry(new THREE.Shape(sp.map(([e, n]) => new THREE.Vector2(e, n))), { depth: CASTLE.south.floor - spFoot, bevelEnabled: false }).applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, spFoot, 0, -1, 0, 0, 0, 0, 0, 1)), new THREE.Matrix4(), S.square);
  const spFronts = sp.map((p, i) => new Front(p, sp[(i + 1) % sp.length]!));
  for (const F of spFronts) {
    // The side against the tower has no parapet.
    const [mid] = [F.en(F.length / 2, -1)];
    const az = (Math.atan2(F.oe, F.on) * 180) / Math.PI;
    if (Math.abs(((az - 15 + 540) % 360) - 180) < 40 || insideSquare(mid)) continue;
    parapet(kit, F, 0.3, F.length - 0.3, CASTLE.south.floor, 1.15, 1.1, S.square, 0.68, 1.7);
  }
  // The doorway through the curtain wall from the path, on the platform's west side: a brick segmental arch and a
  // fielded six-panel door (the listing; 18th century).
  const pw = sideFacing(sp, 275);
  const pu = pw.length * 0.45;
  const pg = ground(...pw.en(pu, 0.8));
  pw.box(kit, pu, pg - 0.2, -0.1, 1.9, 2.75 + 0.2, 0.3, S.square);
  for (let k = 0; k < 9; k++) {
    const a = (Math.PI * (0.18 + (0.64 * k) / 8));
    pw.box(kit, pu - Math.cos(a) * 0.82, pg + 2.05 + Math.sin(a) * 0.32, 0.0, 0.26, 0.34, 0.26, S.brick);
  }
  pw.box(kit, pu, pg, 0.02, 1.25, 2.15, 0.22, 0x3d4a3f);
  for (const y of [0.25, 0.95, 1.6]) for (const s of [-0.3, 0.3]) pw.box(kit, pu + s, pg + y, 0.1, 0.42, 0.5, 0.16, shade(0x3d4a3f, 0.82));
  pw.box(kit, pu, pg - 0.05, 0.5, 2.2, 0.12, 1.0, S.coping);

  // ---- rock and weed at the foot, round the water side
  // (Counter-clockwise, so that the rocks lie outward: from a1 back to a0.)
  const ringPts = (c: P, r: number, a0: number, a1: number, n: number): P[] =>
    Array.from({ length: n + 1 }, (_, k) => {
      const a = (a1 - ((a1 - a0) * k) / n) * DEG;
      return [c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r] as P;
    });
  rocks(kit, ringPts(rc, R.r + 0.7, 230, 395, 8), -1.2, 1);
  rocks(kit, [north.a as P, north.b as P], -1.2, 2);
  rocks(kit, ringPts(E.c, E.r + 0.5, -20, 200, 7), -1.2, 3);

  // ---- the wall along the path up to the doorway, on its seaward side (E: height, line)
  const wall: P[] = [[530.6, -648.9], [531.0, -653.5], [530.0, -657.5], [529.4, -661.6]];
  for (let i = 0; i + 1 < wall.length; i++) {
    const F = new Front(wall[i]!, wall[i + 1]!);
    const steps = Math.max(1, Math.round(F.length / 1.5));
    for (let k = 0; k < steps; k++) {
      const u = ((k + 0.5) / steps) * F.length;
      const g = ground(...F.en(u, 0));
      F.box(kit, u, g - 0.6, 0, F.length / steps + 0.05, 1.7, 0.5, shade(S.square, 0.95 + 0.1 * hash(i, k)));
      F.box(kit, u, g + 1.1, 0, F.length / steps + 0.08, 0.12, 0.62, S.coping);
    }
  }
  // ---- the Ministry's notice by the path (wording E; it is a public body's notice, 1967: see the doc)
  if (board) board(528.4, -663.6, 300, ground(528.4, -663.6));

  return {
    staff: { e: tc[0], n: tc[1], foot: T.top, top: T.top + CASTLE.staff },
    roofs: { square: Q.roof, round: R.roof, turret: T.top },
  };
}

function insideSquare(p: P): boolean {
  const r = squareRing();
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[j]!;
    if (ay > p[1] !== by > p[1] && p[0] < ((bx - ax) * (p[1] - ay)) / (by - ay) + ax) c = !c;
  }
  return c;
}

/**
 * The Old Battery of 1861 (BLB 1297087), on its own footprint south of the castle (the town draws its walls and its
 * coped battlements from the landmark's look): its three casemates for 64-pounders facing south-east to the sea, in
 * granite surrounds, and on its roof the octagonal emplacement of 1940, painted brick with a castellated parapet to
 * look like an antiquity. The emplacement stands in the battery's south lobe, more than 6 m from (546.1, −691.2), so
 * that File 6's perch on the battery (src/gull/game/m6.ts, `highestNear` with a radius of 6 m) is where it was.
 */
export const BATTERY_TURRET = { at: [542.4, -700.3] as P, r: 2.0, up: 2.6 };

export function batteryDetails(kit: Kit, ring: readonly P[], base: number, top: number): void {
  const granite = 0xb1aca2;
  const sea = sideFacing(ccw([...ring]), 142);
  // Just below the upper tier (the listing), where the ground falls away to the sea (E: 6.6 m under the top).
  const sill = Math.max(base + 1.0, top - 6.6);
  for (const f of [0.2, 0.5, 0.8]) {
    const u = sea.length * f;
    const w = 2.5;
    const h = 2.0;
    // A segmental arch over a square-sided opening, the voussoirs in granite, the opening dark with the gun's muzzle.
    for (const sd of [-1, 1]) sea.box(kit, u + sd * (w / 2 + 0.2), sill - 0.1, 0.12, 0.4, h + 0.1, 0.36, granite);
    sea.box(kit, u, sill - 0.3, 0.14, w + 1.0, 0.3, 0.4, granite);
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI * (0.15 + (0.7 * k) / 8);
      sea.box(kit, u - Math.cos(a) * (w / 2 + 0.2), sill + h + Math.sin(a) * 0.55 - 0.2, 0.12, 0.42, 0.55, 0.36, granite);
    }
    sea.box(kit, u, sill, 0.02, w, h + 0.35, 0.04, CASTLE_STONE.dark);
    sea.box(kit, u, sill + 0.75, 0.04, 0.36, 0.36, 0.5, 0x1d1f21);
  }
  // Granite quoins at the seaward front's ends.
  for (let y = base + 0.3, k = 0; y < top - 0.4; y += 0.55, k++) for (const u of [0.35, sea.length - 0.35]) sea.box(kit, u + (k % 2 ? 0.2 : -0.2) * (u < 1 ? 1 : -1), y, 0.0, k % 2 ? 0.9 : 0.5, 0.5, 0.1, granite);
  batteryEmplacement(kit, top);
}

/**
 * The emplacement of 1940 on the battery's roof: eight-sided, white-painted brick, castellated (the listing). Gull
 * Britannia: (passages) its own function, so that the battery drawn hollow (./passages.ts) draws it the same.
 */
export function batteryEmplacement(kit: Kit, top: number): void {
  const B = BATTERY_TURRET;
  kit.add(new THREE.CylinderGeometry(B.r, B.r * 1.03, B.up + 0.2, 8), new THREE.Matrix4().makeTranslation(B.at[0], top - 0.2 + (B.up + 0.2) / 2, -B.at[1]), 0xe4e0d6);
  for (let k = 0; k < 8; k++) {
    const az = k * 45 + 22.5;
    const F = tangent(B.at, B.r * Math.cos(22.5 * DEG), az);
    const side = 2 * B.r * Math.sin(22.5 * DEG);
    F.box(kit, 1, top + B.up, -0.2, side * 0.55, 0.6, 0.4, 0xe4e0d6);
    F.box(kit, 1, top + B.up - 0.25, 0.02, side + 0.1, 0.18, 0.12, 0xc9c4b8);
    if (k % 2 === 0) smallWindow(kit, F, 1, top + 1.0, 0.5, 0.5, 0xc9c4b8);
  }
}
