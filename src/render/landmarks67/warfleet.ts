import * as THREE from 'three';
import type { Kit, LandmarkSpec } from '../landmarks';
import { frameAt } from './monuments';

/**
 * Gull Britannia: (landmarks4, D86) Warfleet's west lime kiln, on the creek's south bank under Castle Road.
 *
 * The list entry (Grade II, 1197542, read on British Listed Buildings) describes a lime kiln of the early or middle
 * 19th century with its quay: rubble, built against the terrace that carries Castle Road, loaded from a platform just
 * below the road, with two large arched openings at the quay's level (each with a timber lintel under a relieving
 * arch, the alcoves deep). The 25-inch sheet of 1904 marks it "Old Limekiln" on the creek's edge. The data's outline
 * there (4.6 m by 3.8 m, its long side up the bank) was drawn as a hipped house with windows by rule.
 *
 * Drawn here: the kiln's rubble mass from the creek's foot to its charging platform, a low parapet round the platform
 * with the pot's mouth in it, and the two arched draw-holes in the face to the creek. Every height is an estimate (E):
 * the platform 1.2 m under the road's level behind it, the arches 1.15 m wide and 1.9 m to the crown.
 *
 * The rubble, the platform and the parapet are solid (`landmark-details`); the draw-holes' dark, the arches' rings and
 * the lintels are drawing only (`landmark-fine`), a hand proud of the face, so a gull meets the face as a wall.
 */

type P = [number, number];

const RUBBLE = 0x7a756b;
const RUBBLE_DARK = 0x67625a;
const HOLE = 0x1c1b19;
const OAK = 0x4b3b2b;
const LIME = 0xb9b3a3;

export const WARFLEET_KILN = {
  id: 'warfleet-kiln',
  /** A point inside the data's outline. */
  at: [-5.9, -629.4] as P,
  /** The bearing the face with the draw-holes looks along: north-east, to the creek. */
  faces: 49,
  /** The platform's level (m ODN, E): 1.2 m under Castle Road at the kiln's back. */
  platform: 9.0,
};

/** Landmark ids drawn by ./warfleet.ts. */
export const WARFLEET_MODELLED: readonly string[] = [WARFLEET_KILN.id];

/** Warfleet's entries for src/render/landmarks.ts LANDMARKS, drawn here. */
export const WARFLEET_LANDMARKS: LandmarkSpec[] = [
  {
    id: WARFLEET_KILN.id,
    at: WARFLEET_KILN.at,
    walls: RUBBLE,
    roof: RUBBLE,
    win: 0,
    source: 'Lime kiln and quay at Warfleet (Grade II, list entry 1197542, read on British Listed Buildings; "Old Limekiln" on the 25-inch sheet of 1904): drawn by src/render/landmarks67/warfleet.ts.',
  },
];

/** The outline's middle, the depth along the face's bearing and the width across it, in the kiln's frame. */
function extent(ring: readonly (readonly [number, number])[], bearingDeg: number): { c: P; z0: number; z1: number; x0: number; x1: number } {
  const b = (bearingDeg * Math.PI) / 180;
  const se = Math.sin(b);
  const cn = Math.cos(b);
  const c: P = [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
  let z0 = Infinity;
  let z1 = -Infinity;
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const [e, n] of ring) {
    const de = e - c[0];
    const dn = n - c[1];
    const z = de * se + dn * cn;
    // frameAt's +x is to the left of the bearing.
    const x = -(de * cn - dn * se);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
  }
  return { c, z0, z1, x0, x1 };
}

function box(kit: Kit, m: THREE.Matrix4, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hex: number): void {
  kit.add(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m, hex);
}

/** A round-headed opening's outline in the face's (x, y): straight jambs to `spring`, a half circle over them. */
function archOutline(xc: number, w: number, sill: number, spring: number, segs = 8): P[] {
  const r = w / 2;
  const pts: P[] = [[xc - r, sill], [xc + r, sill], [xc + r, spring]];
  for (let i = 1; i < segs; i++) {
    const a = (i / segs) * Math.PI;
    pts.push([xc + r * Math.cos(a), spring + r * Math.sin(a)]);
  }
  pts.push([xc - r, spring]);
  return pts;
}

/** A flat convex outline in the face's (x, y) at depth z, wound to face +z. */
function flat(kit: Kit, m: THREE.Matrix4, pts: readonly P[], z: number, hex: number): void {
  const pos: number[] = [];
  for (let i = 1; i + 1 < pts.length; i++) {
    for (const p of [pts[0]!, pts[i]!, pts[i + 1]!]) pos.push(p[0], p[1], z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // Counter-clockwise in (x, y) faces +z.
  kit.add(g, m, hex);
}

/** A ring of voussoirs round an arch's head, standing proud of the face by `proud`. */
function archRing(kit: Kit, m: THREE.Matrix4, xc: number, r: number, spring: number, z: number, proud: number, hex: number, segs = 8): void {
  const band = 0.22;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI;
    const a1 = ((i + 1) / segs) * Math.PI;
    const p = (rr: number, a: number): P => [xc + rr * Math.cos(a), spring + rr * Math.sin(a)];
    // Counter-clockwise: outer a0 → outer a1 → inner a1 → inner a0.
    const quad = [p(r + band, a0), p(r + band, a1), p(r, a1), p(r, a0)];
    flat(kit, m, quad, z + proud, hex);
  }
}

/**
 * Warfleet's west lime kiln on the data's outline `ring`, its foot on the ground as drawn.
 */
export function buildWarfleetKiln(kit: Kit, ring: readonly (readonly [number, number])[], ground: (e: number, n: number) => number): void {
  const { c, z0, z1, x0, x1 } = extent(ring, WARFLEET_KILN.faces);
  const m = frameAt(c[0], c[1], WARFLEET_KILN.faces);
  const b = (WARFLEET_KILN.faces * Math.PI) / 180;
  const at = (x: number, z: number): P => [c[0] - Math.cos(b) * x + Math.sin(b) * z, c[1] + Math.sin(b) * x + Math.cos(b) * z];
  // The foot: the lowest ground along the face to the creek, a little under it so no gap shows on the bank.
  let foot = Infinity;
  for (let x = x0; x <= x1 + 1e-6; x += (x1 - x0) / 6) foot = Math.min(foot, ground(...at(x, z1)));
  foot -= 0.4;
  const top = Math.max(WARFLEET_KILN.platform, foot + 3.2);
  // The mass, battered a little: a plinth a hand wider than the rest.
  box(kit, m, x0 - 0.1, x1 + 0.1, foot, foot + 0.9, z0, z1 + 0.1, RUBBLE_DARK);
  box(kit, m, x0, x1, foot + 0.9, top, z0, z1, RUBBLE);
  // The platform's parapet on the three sides away from the road, 0.8 m high and 0.45 m thick.
  const ph = 0.8;
  const pt = 0.45;
  box(kit, m, x0, x1, top, top + ph, z1 - pt, z1, RUBBLE_DARK);
  box(kit, m, x0, x0 + pt, top, top + ph, z0, z1 - pt, RUBBLE_DARK);
  box(kit, m, x1 - pt, x1, top, top + ph, z0, z1 - pt, RUBBLE_DARK);

  // Drawing only: the draw-holes, their rings and lintels, and the pot's mouth on the platform.
  const thin = kit.thin;
  const w = Math.min(1.15, (x1 - x0 - 0.9) / 2);
  const sill = foot + 0.4;
  const spring = sill + 1.9 - w / 2;
  const gap = (x1 - x0) / 4;
  const xm = (x0 + x1) / 2;
  for (const xc of [xm - gap, xm + gap]) {
    flat(thin, m, archOutline(xc, w, sill, spring), z1 + 0.02, HOLE);
    archRing(thin, m, xc, w / 2, spring, z1, 0.06, RUBBLE_DARK);
    // The timber lintel across the springing, under the relieving arch.
    box(thin, m, xc - w / 2 - 0.1, xc + w / 2 + 0.1, spring - 0.18, spring, z1, z1 + 0.08, OAK);
    // The lime's stain down the face under each hole.
    flat(thin, m, [[xc - w / 2 - 0.15, foot + 0.05], [xc + w / 2 + 0.15, foot + 0.05], [xc + w / 2, sill], [xc - w / 2, sill]], z1 + 0.015, LIME);
  }
  // The pot's mouth: a dark round in the platform, its rim of lime-stained stone.
  const mouth = new THREE.CircleGeometry(0.85, 14).rotateX(-Math.PI / 2).translate(xm, top + 0.02, (z0 + z1) / 2);
  thin.add(mouth, m, HOLE);
  const rim = new THREE.RingGeometry(0.85, 1.1, 14).rotateX(-Math.PI / 2).translate(xm, top + 0.015, (z0 + z1) / 2);
  thin.add(rim, m, LIME);
}
