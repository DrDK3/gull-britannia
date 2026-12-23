import * as THREE from 'three';
import { KIT_FACE, type Kit, type LandmarkSpec } from '../landmarks';
import { BOATHOUSE_HARD, BOATHOUSE_HARD_ODN, onSlip, shoreSlip, slipFall } from '../shoreSlips';
import { frameAt } from './monuments';

/**
 * Gull Britannia: (agent waterside, O-41) the boat house on Kingswear's shore south of the club, under Beacon Road.
 *
 * The record: the 25-inch sheet of about 1904 letters "Boat House" beside this building and "Slip" down the shore from
 * it, two solid lines 2.7 m apart and 17 m long; the six-inch sheet of about 1960 draws the building and the slip both.
 * The data's outline (5.6 by 8.4 m, its gable to the water) is the 1904 sheet's within a metre and a half. It was drawn
 * by rule as a house of two storeys with a front door and sash windows.
 *
 * Estimates (E), nothing read describes it: one storey to the eaves, 3.5 m over its floor at the quay's level, under a
 * slate roof of 42 degrees; local rubble to the eaves and tarred weatherboard in the gable to the water; a pair of
 * ledged doors 3.2 m wide and 2.9 m high, a boat's beam, and a loft hatch over them under a lifting beam; one small
 * fixed light in each side. No chimney. It is dug into the bank behind, as the survey's ground has it.
 *
 * Walls, roof, the paved hard and the slip's stonework are solid (`landmark-details`); the doors, boards, straps, beam
 * and lights are drawing only (`landmark-fine`).
 */

type P = [number, number];

const RUBBLE = 0x837d72;
const SLATE = 0x4a4743;
const TAR = 0x2b2826;
const DOOR = 0x3d4a40;
const OAK = 0x54432f;
const IRON = 0x1d1d1e;
const STONE = 0x8d877a;
const LEAD = 0x5b6061;

export const BOATHOUSE = {
  id: 'kingswear-boathouse',
  /** A point inside the data's outline. */
  at: [115.5, -95.6] as P,
  /** The gable to the water looks along this bearing (deg). */
  faces: 195,
  floor: BOATHOUSE_HARD_ODN,
  eaves: BOATHOUSE_HARD_ODN + 3.5,
  /** The roof's pitch (deg). */
  pitch: 42,
  door: { w: 3.2, h: 2.9 },
};

export const BOATHOUSE_LANDMARK: LandmarkSpec = {
  id: BOATHOUSE.id,
  at: BOATHOUSE.at,
  walls: RUBBLE,
  roof: SLATE,
  win: 0,
  source: 'The boat house on the shore south of the Royal Dart Yacht Club, Kingswear ("Boat House" and "Slip" on the 25-inch sheet of about 1904; both drawn on the six-inch sheet of about 1960): src/render/landmarks67/boathouse.ts.',
};

/** The boat house on the data's outline `ring`, its hard and its slip's stonework; returns its ridge (m ODN). */
export function buildBoathouse(kit: Kit, ring: readonly (readonly [number, number])[]): number {
  const B = BOATHOUSE;
  const b = (B.faces * Math.PI) / 180;
  const c: P = [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
  const z = ring.map(([e, n]) => (e - c[0]) * Math.sin(b) + (n - c[1]) * Math.cos(b));
  const x = ring.map(([e, n]) => -((e - c[0]) * Math.cos(b) - (n - c[1]) * Math.sin(b)));
  const hw = (Math.max(...x) - Math.min(...x)) / 2;
  const hl = (Math.max(...z) - Math.min(...z)) / 2;
  const m = frameAt(c[0], c[1], B.faces);
  const box = (k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hex: number) => k.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m, hex);
  const rise = hw * Math.tan((B.pitch * Math.PI) / 180);
  const ridge = B.eaves + rise;
  const thin = kit.thin;
  const plain = kit.surface;

  // The walls to the eaves, and both gables over them.
  kit.surface = KIT_FACE.rubble;
  box(kit, -hw, hw, B.floor - 1.4, B.eaves, -hl, hl, RUBBLE);
  const gable = new THREE.Shape([new THREE.Vector2(-hw, B.eaves), new THREE.Vector2(hw, B.eaves), new THREE.Vector2(0, ridge)]);
  kit.add(new THREE.ExtrudeGeometry(gable, { depth: hl * 2, bevelEnabled: false }).translate(0, 0, -hl), m, RUBBLE);
  kit.surface = plain;
  // The roof: two slabs of slate past the walls, and its ridge.
  const a = (B.pitch * Math.PI) / 180;
  const over = 0.28;
  const slope = hw / Math.cos(a) + over;
  for (const side of [-1, 1]) {
    const g = new THREE.BoxGeometry(slope, 0.12, hl * 2 + over * 2).translate((side * slope) / 2, 0.06, 0).rotateZ(-side * a).translate(0, ridge, 0);
    kit.add(g, m, SLATE);
  }
  box(kit, -0.13, 0.13, ridge + 0.02, ridge + 0.17, -hl - over, hl + over, LEAD);

  // Drawing only. The gable to the water: weatherboards over the wall's head, laid course on course.
  const zf = hl;
  const boards = 9;
  for (let i = 0; i < boards; i++) {
    const y0 = B.eaves - 0.12 + ((rise - 0.1) * i) / boards;
    const y1 = B.eaves - 0.12 + ((rise - 0.1) * (i + 1)) / boards;
    const half = Math.max(0.12, hw * (1 - Math.max(0, y0 + 0.06 - B.eaves) / rise) - 0.1);
    box(thin, -half, half, y0, y1 - 0.02, zf, zf + 0.05, i % 2 ? TAR : 0x322f2c);
  }
  // The barge boards.
  for (const side of [-1, 1]) {
    const g = new THREE.BoxGeometry(slope, 0.2, 0.05).translate((side * slope) / 2, -0.08, 0).rotateZ(-side * a).translate(0, ridge, zf + over);
    thin.add(g, m, OAK);
  }
  // The doors: a timber lintel, two ledged leaves with their planks' joints, strap hinges, a bar and a kicking board.
  const { w, h } = B.door;
  const f = B.floor;
  box(thin, -w / 2 - 0.25, w / 2 + 0.25, f + h, f + h + 0.24, zf, zf + 0.09, OAK);
  for (const side of [-1, 1]) {
    const [x0, x1] = side < 0 ? [-w / 2, -0.02] : [0.02, w / 2];
    box(thin, x0, x1, f + 0.04, f + h, zf, zf + 0.05, DOOR);
    for (let k = 1; k < 8; k++) box(thin, x0 + ((x1 - x0) * k) / 8 - 0.008, x0 + ((x1 - x0) * k) / 8 + 0.008, f + 0.06, f + h - 0.02, zf + 0.05, zf + 0.056, 0x232b25);
    for (const y of [0.45, h - 0.5]) box(thin, side < 0 ? x0 : x1 - 1.1, side < 0 ? x0 + 1.1 : x1, f + y, f + y + 0.08, zf + 0.05, zf + 0.075, IRON);
  }
  box(thin, -0.7, 0.7, f + 1.25, f + 1.37, zf + 0.056, zf + 0.12, OAK);
  // The loft's hatch, and the beam over it with its block.
  box(thin, -0.5, 0.5, B.eaves + 0.35, B.eaves + 1.35, zf + 0.05, zf + 0.09, DOOR);
  box(thin, -0.07, 0.07, B.eaves + 1.5, B.eaves + 1.66, zf, zf + 0.85, OAK);
  box(thin, -0.06, 0.06, B.eaves + 1.2, B.eaves + 1.5, zf + 0.68, zf + 0.78, IRON);
  // A small fixed light in each side, four panes.
  for (const side of [-1, 1]) {
    const xs = side * hw;
    const pane = (y0: number, y1: number, z0: number, z1: number, out: number, hex: number) => box(thin, Math.min(xs, xs + side * out), Math.max(xs, xs + side * out), y0, y1, z0, z1, hex);
    pane(f + 1.5, f + 2.3, 0.9, 1.9, 0.03, 0x6d6a62);
    for (const [y, zz] of [[1.56, 0.96], [1.56, 1.42], [1.92, 0.96], [1.92, 1.42]] as const) pane(f + y, f + y + 0.32, zz, zz + 0.42, 0.04, 0x161b1f);
  }

  buildHard(kit);
  return ridge;
}

/** The hard before the doors, open where the slip goes down through it, and the slip's stone sides. */
function buildHard(kit: Kit): void {
  const slip = shoreSlip('boathouse');
  const top = BOATHOUSE_HARD_ODN + 0.02;
  const id = new THREE.Matrix4();
  const V = (p: readonly [number, number], h: number) => new THREE.Vector3(p[0], h, -p[1]);
  /** A quad facing `out` (e, n), or up. */
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, out: THREE.Vector3, hex: number) => {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const v = n.dot(out) < 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap((p) => [p.x, p.y, p.z]), 3));
    kit.add(g, id, hex);
  };
  const plain = kit.surface;
  // The paving: the outline with the cut taken out, its sides out to the quay wall's face.
  const wallA = BOATHOUSE_HARD[2]!;
  const wallB = BOATHOUSE_HARD[3]!;
  const at = (v: number): P => {
    const d = (q: readonly [number, number]) => -(q[0] - slip.e) * slip.un + (q[1] - slip.n) * slip.ue - v;
    const t = d(wallA) / (d(wallA) - d(wallB));
    return [wallA[0] + (wallB[0] - wallA[0]) * t, wallA[1] + (wallB[1] - wallA[1]) * t];
  };
  // Looking down the slip (south) its left side is the east one: the wall runs east, so the right side comes first.
  const outline: P[] = [...BOATHOUSE_HARD.slice(0, 3), at(-slip.half), onSlip(slip, 0, -slip.half), onSlip(slip, 0, slip.half), at(slip.half), ...BOATHOUSE_HARD.slice(3)].map((p) => [p[0], p[1]]);
  const flat = outline.map((p) => new THREE.Vector2(p[0], p[1]));
  kit.surface = KIT_FACE.paving;
  for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
    const [a, b, c] = t.map((i) => V(outline[i]!, top)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute((n.y < 0 ? [a, c, b] : [a, b, c]).flatMap((p) => [p.x, p.y, p.z]), 3));
    kit.add(g, id, STONE);
  }
  kit.surface = KIT_FACE.rubble;
  const stops = [...new Set([...slip.fall.map((f) => f[0]), slip.wall])].sort((p, q) => p - q);
  for (const side of [-1, 1]) {
    const out = new THREE.Vector3(-slip.un * side, 0, -slip.ue * side);
    for (let k = 1; k < stops.length; k++) {
      const [s0, s1] = [stops[k - 1]!, stops[k]!];
      const [p, q] = [onSlip(slip, s0, side * slip.half), onSlip(slip, s1, side * slip.half)];
      if (s1 <= slip.wall) quad(V(p, slipFall(slip, s0) - 0.1), V(q, slipFall(slip, s1) - 0.1), V(q, top), V(p, top), out.clone().negate(), RUBBLE);
      else quad(V(p, -3), V(q, -3), V(q, slipFall(slip, s1)), V(p, slipFall(slip, s0)), out, RUBBLE);
    }
  }
  kit.surface = plain;
}
