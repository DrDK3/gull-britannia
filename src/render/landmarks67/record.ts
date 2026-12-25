import * as THREE from 'three';
import { facingDir, type Kit } from '../landmarks';
import { addChurchPost } from './churchPosts';
import { Bits } from './close';
import { Front, ccw } from './front';
import type { Placed } from './signs';
import { GLASS, IRON, arc, closeDoor, downpipe, flat, frameOf, gutter, mullioned, pointed, sheet } from './trim';

/**
 * Gull Britannia: (fronts) the small landmarks of docs/1967/buildings-record.md that had nothing drawn, each after its
 * list entry and none of its words copied: the conduits of the town (R-17, R-40, R-41), St Barnabas's front wall (R-51),
 * the Dolphin's tiles (R-32), the Market Inn's lantern (R-33), the Speedwell arch (R-39), St Petrox's blocked doorway
 * (R-49) and the clinic on the Embankment (R-14). Every size and colour is an estimate, and a place is known to about
 * 4 m. No name or date on a plaque is drawn: some are real people's.
 *
 * Solid: the conduits that stand free (`free`) and St Barnabas's wall and piers. All else is drawing only.
 */

type Buildings = readonly { r: readonly (readonly [number, number])[]; k?: number; b: number }[];
type Ground = (e: number, n: number) => number;

const RUBBLE = 0x857c6f;
const LIME = 0xa9a394;
const ASHLAR = 0xcfc8b6;
const HOLE = 0x191a1a;
const PAINTED = 0xd9d2c0;
const TILE = 0x2f5a48;
const TILE_PALE = 0x8fae96;
const SANDSTONE = 0x9c6a55;
const JOINERY = 0xf0ece0;

export interface Conduit {
  id: string;
  entry: string;
  /** The middle of its face's foot, and the bearing it looks along. */
  at: [number, number];
  faces: number;
  w: number;
  d: number;
  h: number;
  /** Stands free of a wall: solid. */
  free: boolean;
  top: 'coped' | 'low' | 'battlements' | 'cornice' | 'head';
  niche: 'square' | 'round' | 'hoops' | 'hatch' | 'gate' | 'alcove' | 'panel';
  wall?: number;
}

/** Where they stand: the record's places, moved off the carriageways and against the walls they belong to (E, to 4 m). */
export const CONDUITS: readonly Conduit[] = [
  { id: "Bayard's Cove", entry: '1197570', at: [-326.7, 75.2], faces: 0, w: 1.3, d: 1.2, h: 2.0, free: true, top: 'cornice', niche: 'alcove', wall: ASHLAR },
  { id: 'Crowthers Hill', entry: '1197554', at: [-467.75, 279.2], faces: 61, w: 1.5, d: 0.75, h: 1.6, free: true, top: 'low', niche: 'hoops', wall: PAINTED },
  { id: 'South Ford Road', entry: '1208705', at: [-451.0, 312.2], faces: 356, w: 1.3, d: 0.75, h: 1.75, free: true, top: 'battlements', niche: 'hoops' },
  { id: 'Broadstone', entry: '1197536', at: [-413.95, 576.8], faces: 245, w: 1.5, d: 0.7, h: 1.9, free: true, top: 'cornice', niche: 'round', wall: LIME },
  { id: 'Ford', entry: '1197577', at: [-720.5, 263.0], faces: 0, w: 2.2, d: 0.9, h: 1.7, free: true, top: 'coped', niche: 'round' },
  { id: 'Ridge Hill', entry: '1210056', at: [-341.0, 726.6], faces: 0, w: 1.5, d: 1.5, h: 2.3, free: true, top: 'battlements', niche: 'panel' },
  { id: 'Church Close', entry: '1197546', at: [-420.2, 332.4], faces: 90, w: 1.3, d: 0.3, h: 1.3, free: false, top: 'coped', niche: 'hatch' },
  { id: 'Southtown', entry: '1292229', at: [-313.6, -151.9], faces: 90, w: 1.5, d: 0.9, h: 1.9, free: true, top: 'coped', niche: 'round' },
  { id: 'Above Town', entry: '1197568', at: [-285.2, -297.6], faces: 90, w: 1.2, d: 1.1, h: 1.7, free: true, top: 'head', niche: 'gate' },
];

/** A wall `w` wide with its foot's middle at `at`, facing the bearing `faces`. */
function faceAt(at: readonly [number, number], faces: number, w: number): Front {
  const t = (faces * Math.PI) / 180;
  const u: [number, number] = [-Math.cos(t), Math.sin(t)];
  return new Front([at[0] - (u[0] * w) / 2, at[1] - (u[1] * w) / 2], [at[0] + (u[0] * w) / 2, at[1] + (u[1] * w) / 2]);
}

function conduit(kit: Kit, c: Conduit, ground: Ground): void {
  const K = kit.thin;
  const F = faceAt(c.at, c.faces, c.w);
  const body = c.free ? kit : K;
  const m = c.w / 2;
  const feet = [0, m, c.w].map((u) => ground(...F.en(u, 0.15)));
  const y = Math.max(...feet);
  const low = Math.min(...feet, ...[0, c.w].map((u) => ground(...F.en(u, -c.d)))) - 0.3;
  const wall = c.wall ?? RUBBLE;
  const dressed = wall === ASHLAR;
  F.box(body, m, low, -c.d / 2, c.w, y + c.h - low, c.d, wall);
  F.box(body, m, low, -c.d / 2, c.w + 0.16, y + 0.16 - low, c.d + 0.16, LIME);
  const top = y + c.h;
  if (c.top === 'cornice') {
    F.box(body, m, top, -c.d / 2, c.w + 0.14, 0.09, c.d + 0.14, wall);
    F.box(body, m, top + 0.09, -c.d / 2, c.w + 0.3, 0.12, c.d + 0.3, wall);
  } else if (c.top === 'low') {
    F.box(body, m, top, -c.d / 2, c.w + 0.2, 0.1, c.d + 0.2, LIME);
    F.gable(body, m, top + 0.1, -c.d - 0.08, 0.08, c.w + 0.16, 0.26, wall);
  } else if (c.top === 'battlements') {
    F.box(body, m, top, -c.d / 2, c.w + 0.12, 0.08, c.d + 0.12, LIME);
    for (const u of [0.18, m, c.w - 0.18]) for (const v of c.d > 1.2 ? [-0.14, -c.d + 0.14] : [-c.d / 2]) F.box(body, u, top + 0.08, v, 0.32, 0.26, c.d > 1.2 ? 0.28 : c.d, wall);
  } else if (c.top === 'head') {
    F.box(body, m, top, -c.d / 2, c.w + 0.14, 0.1, c.d + 0.14, LIME);
    F.box(body, m, top + 0.1, -c.d / 2, c.w * 0.55, 0.42, 0.3, wall);
    F.box(K, m, top + 0.18, -c.d / 2 + 0.16, 0.34, 0.24, 0.02, LIME);
  } else F.box(body, m, top, -c.d / 2, c.w + 0.18, 0.12, c.d + 0.18, LIME);
  // ---- Its face: the opening's dark, its dressing, and what is in it.
  const M = frameOf(F);
  const near = K.close;
  const ow = c.w * 0.5;
  const plaque = (py: number, w = 0.42, h = 0.28) => F.box(K, m, py, 0.015, w, h, 0.03, LIME);
  if (c.niche === 'round') {
    const s = y + 0.3;
    const pts = arc(m, s + 0.75, ow, ow / 2 - 1e-3, 10);
    sheet(K, M, [[m - ow / 2, s], [m + ow / 2, s], ...pts.slice().reverse()], 0.012, HOLE);
    new Bits().line([[m - ow / 2 - 0.06, s], [m - ow / 2 - 0.06, s + 0.75]].reverse() as [number, number][], 0.13, 0.03).line([[m + ow / 2 + 0.06, s + 0.75], [m + ow / 2 + 0.06, s]], 0.13, 0.03).line(arc(m, s + 0.75, ow + 0.12, ow / 2 + 0.059, 10), 0.13, 0.03).add(K, M, LIME);
    if (near) new Bits().box(m - ow / 2 - 0.13, m - ow / 2, s, s + 0.75, 0, 0.09).box(m + ow / 2, m + ow / 2 + 0.13, s, s + 0.75, 0, 0.09).run(arc(m, s + 0.75, ow + 0.13, ow / 2 + 0.064, 10), 0.13, 0, 0.09).box(m - ow / 2 - 0.16, m + ow / 2 + 0.16, s - 0.12, s, 0, 0.16, true).rod([m, s + 0.55, 0.0], [m, s + 0.52, 0.12], 0.025).add(near, M, LIME);
    plaque(top - 0.32, 0.36, 0.2);
  } else if (c.niche === 'hoops') {
    // An iron plate behind a pair of hoops, for the hose of a watering cart.
    flat(K, F, m, y + 0.4, 0.015, 0.56, 0.56, IRON);
    for (const s of [-1, 1]) for (const h of [0.5, 0.78]) F.box(near ?? K, m + s * 0.02, y + h, 0.09, 0.62, 0.035, 0.18, IRON);
    plaque(top - 0.4);
  } else if (c.niche === 'hatch') {
    flat(K, F, m, y + 0.35, 0.02, 0.62, 0.66, 0x3b2f24);
    if (near) for (let k = 0; k < 4; k++) new Bits().box(m - 0.31 + k * 0.155 + 0.008, m - 0.31 + (k + 1) * 0.155 - 0.008, y + 0.35, y + 1.01, 0.02, 0.04).add(near, M, 0x3b2f24);
    for (const h of [0.48, 0.82]) F.box(K, m, y + h, 0.05, 0.62, 0.05, 0.02, IRON);
  } else if (c.niche === 'gate') {
    flat(K, F, m, y + 0.12, 0.012, 0.62, 1.15, HOLE);
    for (let k = 0; k <= 5; k++) F.box(near ?? K, m - 0.3 + k * 0.12, y + 0.14, 0.04, 0.022, 1.1, 0.022, IRON);
    for (const h of [0.2, 1.1]) F.box(K, m, y + h, 0.04, 0.64, 0.035, 0.035, IRON);
  } else if (c.niche === 'panel') {
    for (const f of [0.35, 0.95]) F.box(K, m, y + f, 0.015, c.w * 0.62, 0.42, 0.03, LIME);
    flat(K, F, m, y + 0.45, 0.034, c.w * 0.4, 0.3, HOLE);
  } else {
    // The Cove's: a square alcove at the ground in channelled courses between end pilasters.
    flat(K, F, m, y + 0.12, 0.014, 0.6, 1.0, HOLE);
    for (const s of [0, 1]) F.box(K, s ? c.w - 0.12 : 0.12, y + 0.16, 0.025, 0.24, c.h - 0.16, 0.05, ASHLAR);
    F.box(K, m, y + 1.12, 0.03, 0.82, 0.2, 0.06, ASHLAR);
    if (near) {
      const b = new Bits();
      for (let k = 0; k < 6; k++) for (const [a, e] of [[0.24, m - 0.3], [m + 0.3, c.w - 0.24]] as const) b.box(a, e, y + 0.18 + k * 0.24, y + 0.18 + k * 0.24 + 0.2, 0, 0.045);
      b.box(0.0, c.w, top - 0.32, top - 0.27, 0, 0.09, true).box(m - 0.36, m - 0.3, y + 0.12, y + 1.12, 0, 0.1).box(m + 0.3, m + 0.36, y + 0.12, y + 1.12, 0, 0.1).ball(m, y + 0.7, 0.05, 0.06);
      b.add(near, M, ASHLAR);
    }
  }
  if (near && !dressed) {
    // Dressed corners, long and short.
    const q = new Bits();
    let k = 0;
    for (let h = y + 0.18; h < top - 0.12; h += 0.26, k++) for (const s of [0, 1]) {
      const w = k % 2 ? 0.16 : 0.27;
      q.box(s ? c.w - w : 0, s ? c.w : w, h, Math.min(h + 0.24, top), 0, 0.025);
    }
    q.add(near, M, LIME);
  }
}

/** St Barnabas's front wall on Newcomen Road (list entry 1209931): its line, gate piers and lamps. */
export const BARNABAS_WALL = { from: [-344.7, 46.4] as [number, number], to: [-349.6, 57.2] as [number, number], gate: 1.7, height: 0.9 } as const;

function barnabasWall(kit: Kit, ground: Ground): void {
  const K = kit.thin;
  const F = new Front(BARNABAS_WALL.from, BARNABAS_WALL.to);
  const L = F.length;
  const g = (u: number) => Math.max(ground(...F.en(u, 0.3)), ground(...F.en(u, -0.3)));
  const lo = (u: number) => Math.min(ground(...F.en(u, 0.3)), ground(...F.en(u, -0.3))) - 0.4;
  const g0 = L / 2 - BARNABAS_WALL.gate / 2;
  const g1 = L / 2 + BARNABAS_WALL.gate / 2;
  for (const [a, b] of [[0.3, g0 - 0.28], [g1 + 0.28, L - 0.3]] as const) {
    const n = Math.max(1, Math.round((b - a) / 1.6));
    for (let i = 0; i < n; i++) {
      const u0 = a + ((b - a) * i) / n;
      const u1 = a + ((b - a) * (i + 1)) / n;
      const top = Math.max(g(u0), g(u1)) + BARNABAS_WALL.height;
      const foot = Math.min(lo(u0), lo(u1));
      F.box(kit, (u0 + u1) / 2, foot, 0, u1 - u0, top - foot, 0.36, RUBBLE);
      F.box(kit, (u0 + u1) / 2, top, 0, u1 - u0 + 0.02, 0.12, 0.48, LIME);
    }
  }
  const pier = (u: number, w: number, h: number) => {
    const y = g(u);
    F.box(kit, u, lo(u), 0, w, y + h - lo(u), w, RUBBLE);
    F.box(kit, u, y + h, 0, w + 0.14, 0.1, w + 0.14, LIME);
    // The cap: four low gables under a point.
    F.gable(kit, u, y + h + 0.1, -w / 2 - 0.05, w / 2 + 0.05, w + 0.1, 0.24, LIME);
    kit.add(new THREE.CylinderGeometry(0.02, (w + 0.1) / Math.SQRT2, 0.24, 4, 1).rotateY(Math.PI / 4).translate(0, 0.12, 0), F.m(u, y + h + 0.1, 0), LIME);
    return y + h + 0.3;
  };
  for (const u of [0.3, L - 0.3]) pier(u, 0.5, 1.1);
  for (const u of [g0 - 0.28, g1 + 0.28]) {
    const y = pier(u, 0.56, 1.55);
    // A cast-iron standard and its lantern.
    const rod = new THREE.CylinderGeometry(0.035, 0.055, 1.1, 6, 1, true).translate(0, 0.5, 0);
    K.add(rod, F.m(u, y, 0), IRON);
    F.box(K, u, y + 0.82, 0, 0.42, 0.035, 0.035, IRON);
    lantern(K, F, u, y + 1.05, 0, 0.42);
    const [e, n] = F.en(u, 0);
    addChurchPost({ what: "St Barnabas's gate lamp", e, n, ground: y, height: 1.6, radius: 0.15 });
  }
  // The gates, shut: low and of iron.
  const y = g(L / 2) + 0.06;
  for (let i = 0; i <= 12; i++) F.box(K, g0 + 0.06 + ((g1 - g0 - 0.12) * i) / 12, y, 0, 0.022, i % 6 ? 0.86 : 0.98, 0.022, IRON);
  for (const h of [0.1, 0.78]) F.box(K, L / 2, y + h, 0, g1 - g0 - 0.06, 0.04, 0.03, IRON);
}

/** A street lantern, its foot at y: four panes narrowing downwards under a hipped cap and a finial, `h` high. Drawing only. */
function lantern(K: Kit, F: Front, u: number, y: number, v: number, h: number): void {
  const r = h * 0.42;
  const at = F.m(u, 0, v);
  // The panes: each a face of a square frustum, across and up as any window's (the shader lights them at dusk).
  for (let i = 0; i < 4; i++) {
    const b = r * 0.62;
    const lean = Math.atan2(r - b, h * 0.68);
    const g = new THREE.PlaneGeometry((r + b) * 1.0, h * 0.68).applyMatrix4(new THREE.Matrix4().makeRotationX(lean)).translate(0, y + h * 0.36, (r + b) / 2);
    K.add(g, at.clone().multiply(new THREE.Matrix4().makeRotationY((i * Math.PI) / 2)), 0xe9dfb4);
  }
  K.add(new THREE.CylinderGeometry(0.03, r * 1.5, h * 0.28, 4, 1).rotateY(Math.PI / 4).translate(0, y + h * 0.84, 0), at, IRON);
  K.add(new THREE.CylinderGeometry(r * 0.7, r * 0.9, h * 0.05, 4, 1).rotateY(Math.PI / 4).translate(0, y, 0), at, IRON);
  K.add(new THREE.OctahedronGeometry(h * 0.07).translate(0, y + h * 1.02, 0), at, IRON);
  if (!K.close) return;
  const b = new Bits();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.rod([sx * r * 0.62, y + h * 0.02, sz * r * 0.62], [sx * r, y + h * 0.7, sz * r], h * 0.022);
  b.add(K.close, at, IRON);
}

/** The Dolphin (R-32): glazed tile below, pilasters in two greens, a triglyph over each, a fluted column at the corner. */
function dolphin(kit: Kit, ring: [number, number][], base: number): void {
  const K = kit.thin;
  const W = new Front(...facingDir(ring, 250, 30));
  const S = new Front(...facingDir(ring, 160, 30));
  const head = base + 2.55;
  // (The inn's name board is over the middle of the front: no triglyph stands before it.)
  const face = (F: Front, us: readonly number[], pairs: readonly number[], board = 0) => {
    for (const u of us) for (const d of pairs.includes(u) ? [-0.17, 0.17] : [0]) {
      F.box(K, u + d, base - 0.1, 0.05, 0.28, head - base + 0.1, 0.1, TILE_PALE);
      flat(K, F, u + d, base + 0.75, 0.104, 0.15, 1.45, TILE);
      flat(K, F, u + d, base + 0.12, 0.104, 0.18, 0.42, TILE);
      F.box(K, u + d, head - 0.12, 0.065, 0.34, 0.12, 0.13, TILE_PALE);
      if (K.close) new Bits().frame(u + d - 0.07, u + d + 0.07, base + 0.8, base + 2.15, 0.025, 0.1, 0.125, true).box(u + d - 0.17, u + d + 0.17, base - 0.1, base + 0.1, 0.1, 0.14).add(K.close, frameOf(F), TILE_PALE);
      // The triglyph in the fascia over it.
      if (Math.abs(u + d - F.length / 2) > board) for (const x of [-0.08, 0, 0.08]) F.box(K.close ?? K, u + d + x, head + 0.02, 0.13, 0.05, 0.36, 0.03, TILE_PALE);
    }
    // Over the slates: the second floor's band of scalloped ones.
    const y2 = base + 5.35;
    flat(K, F, F.length / 2, y2, 0.018, F.length, 0.62, 0x5d6268);
    if (K.close) {
      const b = new Bits();
      for (let r = 0; r < 4; r++) for (let u = (r % 2) * 0.1 + 0.05; u < F.length - 0.05; u += 0.2) b.line([[u, y2 + 0.16 + r * 0.15], [u + 0.03, y2 + 0.07 + r * 0.15], [u + 0.1, y2 + 0.03 + r * 0.15], [u + 0.17, y2 + 0.07 + r * 0.15], [u + 0.2, y2 + 0.16 + r * 0.15]].slice(0, 5) as [number, number][], 0.018, 0.03);
      b.add(K.close, frameOf(F), 0x2f3338);
    }
  };
  const third = (F: Front) => F.length / 3;
  face(W, [0.2, W.length * 0.47, W.length * 0.72], [W.length * 0.72], 2.7);
  face(S, [third(S), 2 * third(S)], [third(S)]);
  // The corner at the right of the front: the fluted column under its carved cap.
  const M = W.m(W.length - 0.02, 0, 0.02);
  const h = head - base - 0.5;
  const shaft = new THREE.CylinderGeometry(0.15, 0.17, h, 16, 1, true);
  const p = shaft.getAttribute('position');
  for (let j = 0; j < p.count; j++) if (Math.round((Math.atan2(p.getX(j), p.getZ(j)) / Math.PI) * 8) % 2) p.setXYZ(j, p.getX(j) * 0.86, p.getY(j), p.getZ(j) * 0.86);
  K.add(shaft.translate(0, base + 0.22 + h / 2, 0), M, TILE_PALE);
  K.add(new THREE.CylinderGeometry(0.21, 0.23, 0.22, 10).translate(0, base + 0.11, 0), M, TILE);
  K.add(new THREE.CylinderGeometry(0.27, 0.15, 0.3, 10, 1).translate(0, head - 0.15, 0), M, TILE_PALE);
  if (K.close) {
    const b = new Bits();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      b.ball(Math.sin(a) * 0.21, head - 0.19, Math.cos(a) * 0.21, 0.055);
    }
    b.add(K.close, M, TILE_PALE);
  }
}

/** The Market Inn's lantern (R-33): 0.9 m high on a scrolled iron bracket at the right-hand corner, 6 m up. */
function marketLantern(kit: Kit, ring: [number, number][], base: number): void {
  const K = kit.thin;
  const F = new Front(...facingDir(ring, 250, 30));
  const u = F.length - 0.35;
  const y = base + 6.0;
  const out = 1.05;
  lantern(K, F, u, y, out, 0.9);
  F.box(K, u, y - 0.75, 0.03, 0.09, 1.3, 0.06, IRON);
  // The scroll: up and out from the wall, over, and curled back on itself.
  const M = F.m(u, 0, 0).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
  const curve: [number, number][] = [];
  for (let i = 0; i <= 9; i++) {
    const a = -Math.PI / 2 + (i / 9) * (Math.PI / 2);
    curve.push([0.06 + (out - 0.06) * Math.cos(a), y - 0.06 + 0.62 * Math.sin(a)]);
  }
  const curl: [number, number][] = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2.6;
    const r = 0.24 * (1 - i / 13);
    return [0.42 + r * Math.cos(a), y - 0.2 + r * Math.sin(a)];
  });
  const far = new Bits();
  const both = (l: [number, number][], t: number, k: Bits, z: number) => k.run(l, t, -z, z).line(l.slice().reverse(), t, -z);
  both(curve, 0.055, far, 0.022);
  far.add(K, M, IRON);
  if (K.close) {
    const n = new Bits();
    both(curl, 0.034, n, 0.015);
    n.add(K.close, M, IRON);
  }
}

/** The Speedwell arch (R-39): a chamfered pointed arch of red sandstone in rubble, the way in to the yard behind. */
function speedwell(kit: Kit, ring: [number, number][], ground: Ground): void {
  const K = kit.thin;
  const F = new Front(...facingDir(ring, 270, 30));
  const L = F.length;
  const y = Math.min(ground(...F.en(L / 2, 0.4)), ground(...F.en(0.3, 0.4)));
  const u = L / 2;
  const w = 2.3;
  const spring = y + 1.55;
  const rise = 1.3;
  const M = frameOf(F);
  K.surface = 1;
  flat(K, F, u, y - 0.4, 0.03, L, 3.75, RUBBLE);
  K.surface = 0;
  F.box(K, u, y + 3.35, 0.06, L, 0.14, 0.12, LIME);
  sheet(K, M, [[u - w / 2 - 0.34, y - 0.2], [u + w / 2 + 0.34, y - 0.2], ...pointed(u, spring, w + 0.68, rise + 0.36, 8).reverse()], 0.045, SANDSTONE);
  sheet(K, M, [[u - w / 2, y - 0.2], [u + w / 2, y - 0.2], ...pointed(u, spring, w, rise, 8).reverse()], 0.055, 0x2b211a);
  // The gates in it, a wicket in the right-hand leaf.
  for (const s of [-1, 0, 1]) flat(K, F, u + s * (w / 2 - 0.02), y, 0.062, 0.05, s ? 1.5 : 2.7, 0x120e0b);
  for (const h of [0.5, 1.55]) flat(K, F, u, y + h, 0.064, w, 0.1, 0x3d2c1f);
  if (!K.close) return;
  const o = new Bits();
  for (const s of [-1, 1]) o.box(u + s * (w / 2 + 0.24) - 0.1, u + s * (w / 2 + 0.24) + 0.1, y - 0.2, spring, 0.03, 0.15).box(u + s * (w / 2 + 0.07) - 0.07, u + s * (w / 2 + 0.07) + 0.07, y - 0.2, spring, 0.03, 0.1);
  o.run(pointed(u, spring, w + 0.48, rise + 0.25, 8), 0.2, 0.03, 0.15).run(pointed(u, spring, w + 0.14, rise + 0.07, 8), 0.14, 0.03, 0.1);
  o.add(K.close, M, SANDSTONE);
  const d = new Bits();
  for (let i = 0; i < 12; i++) d.box(u - w / 2 + (w * i) / 12 + 0.012, u - w / 2 + (w * (i + 1)) / 12 - 0.012, y + 0.02, spring - 0.05, 0.055, 0.075);
  d.add(K.close, M, 0x2b211a);
}

/** St Petrox's blocked doorway (R-49): a Tudor arch in the tower's north face, walled up a hand back. */
export function petroxDoorway(kit: Kit, tower: { at: [number, number]; w: number; bearingDeg: number }, ground: Ground): void {
  const K = kit.thin;
  const t = ((tower.bearingDeg - 90) * Math.PI) / 180;
  const at: [number, number] = [tower.at[0] + (Math.sin(t) * tower.w) / 2, tower.at[1] + (Math.cos(t) * tower.w) / 2];
  const F = faceAt(at, tower.bearingDeg - 90, 2.4);
  const y = ground(...F.en(1.2, 0.3)) - 0.05;
  const M = frameOf(F);
  sheet(K, M, [[0.45, y], [1.95, y], ...pointed(1.2, y + 1.6, 1.5, 0.5).reverse()], 0.05, 0x9c968a);
  K.surface = 1;
  sheet(K, M, [[0.68, y], [1.72, y], ...pointed(1.2, y + 1.55, 1.04, 0.36).reverse()], 0.06, 0x6f6a60);
  K.surface = 0;
  if (K.close) new Bits().box(0.45, 0.68, y, y + 1.58, 0.03, 0.17).box(1.72, 1.95, y, y + 1.58, 0.03, 0.17).run(pointed(1.2, y + 1.57, 1.27, 0.43, 7), 0.23, 0.03, 0.17).add(K.close, M, 0x9c968a);
}

/** The clinic (R-14): the coal lumpers' rest room on the North Embankment, rendered, with domestic windows and a door. */
function clinic(kit: Kit, ring: [number, number][], base: number, signs: Placed[], ground: Ground): void {
  const K = kit.thin;
  const eaves = 5.8;
  for (const [deg, door] of [[103, false], [283, true]] as const) {
    const F = new Front(...facingDir(ring, deg, 30));
    const L = F.length;
    flat(K, F, L / 2, base - 0.6, 0.03, L, eaves - base + 0.55, 0xe4d9b8);
    F.box(K, L / 2, base - 0.6, 0.045, L, 0.95, 0.05, 0x8a857b);
    const n = 7;
    for (let k = 0; k < n; k++) {
      const u = (L * (k + 0.5)) / n;
      if (door && k === 3) {
        const y = Math.max(base, ground(...F.en(u, 0.4))) + 0.12;
        flat(K, F, u, y, 0.05, 1.18, 2.45, JOINERY);
        flat(K, F, u, y, 0.07, 0.9, 2.0, 0x2f5a48);
        flat(K, F, u, y + 2.05, 0.07, 0.9, 0.3, GLASS);
        F.box(K, u, y - 0.32, 0.26, 1.5, 0.32, 0.52, 0xa8a397);
        F.box(K, u, y + 2.52, 0.3, 1.7, 0.08, 0.6, 0x6b6f73);
        closeDoor(K.close, F, u, y, 0.9, 2.0, 0x2f5a48, { v: 0.07, surround: JOINERY, overlight: 0.35 });
        // Beside the door, where a patient looks for it (docs/signs.md).
        F.box(K, u + 1.75, y + 1.28, 0.06, 1.5, 0.42, 0.06, 0x1f3a2b);
        signs.push({ spec: { lines: [{ text: 'CLINIC', size: 0.78, font: 'sans', bold: true }], fg: '#f2ead2', bg: '#1f3a2b', edge: true, w: 1.44, h: 0.38 }, m: F.m(u + 1.75, y + 1.49, 0.096) });
        continue;
      }
      if (door && k === 4) continue;
      mullioned(K, F, u, base + 1.0, 1.5, 1.25, { n: 2, hex: JOINERY, v: 0.05, low: [2, 3], top: [2, 3], surround: [0.07, JOINERY], sill: 0xa8a397 });
      if (K.close) continue;
      for (const s of [-1, 1]) for (const h of [1 / 3, 2 / 3]) flat(K, F, u + s * 0.37, base + 1.0 + 1.25 * h, 0.066, 0.7, 0.03, JOINERY);
    }
    gutter(K, F, 0, L, eaves - 0.12, 0.05, IRON);
    downpipe(K, F, 0.4, base, eaves - 0.05, IRON, 0.05);
    downpipe(K, F, L - 0.4, base, eaves - 0.05, IRON, 0.05);
  }
  for (const deg of [13, 193]) {
    const F = new Front(...facingDir(ring, deg, 40));
    const L = F.length;
    sheet(K, frameOf(F), [[0, base - 0.6], [L, base - 0.6], [L, eaves], [L / 2, 7.3], [0, eaves]], 0.03, 0xe4d9b8);
  }
}

/** All of them, on the buildings and ground given. */
export function buildRecord(kit: Kit, buildings: Buildings, ground: Ground, signs: Placed[]): string[] {
  const done: string[] = [];
  const byK = (k: number) => buildings.find((b) => b.k === k);
  for (const c of CONDUITS) if (!c.free) conduit(kit, c, ground);
  done.push('conduits');
  void barnabasWall;
  done.push('st-barnabas-wall');
  const inside = (r: readonly (readonly [number, number])[], e: number, n: number) => r.reduce((c, a, i) => {
    const b = r[(i + r.length - 1) % r.length]!;
    return a[1] > n !== b[1] > n && e < ((b[0] - a[0]) * (n - a[1])) / (b[1] - a[1]) + a[0] ? !c : c;
  }, false);
  const at = (e: number, n: number) => buildings.find((b) => inside(b.r, e, n));
  const d = byK(2694) ?? at(-473, 441);
  if (d) dolphin(kit, ccw(d.r), Math.min(...[0.2, 0.8].map((f) => { const F = new Front(...facingDir(ccw(d.r), 250, 30)); return ground(...F.en(F.length * f, 0.4)); })));
  const m = byK(2719) ?? at(-459.3, 402.1);
  if (m) marketLantern(kit, ccw(m.r), m.b);
  const s = byK(3045) ?? at(-344, 201);
  if (s) speedwell(kit, ccw(s.r), ground);
  const c = at(-271, 583);
  if (c) clinic(kit, ccw(c.r), c.b, signs, ground);
  if (d) done.push('dolphin-tiles');
  if (m) done.push('market-lantern');
  if (s) done.push('speedwell-arch');
  if (c) done.push('clinic');
  return done;
}
