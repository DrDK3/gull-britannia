import * as THREE from 'three';
import { facingDir, type Kit } from '../landmarks';
import { Bits } from './close';
import { Front } from './front';
import type { FrontLevels } from './oldHouses';
import { GLASS, IRON, bargeboards, brackets, closeDoor, cresting, downpipe, flat, frameOf, mullioned, quoins, railing, sheet, tallStack } from './trim';

/**
 * Gull Britannia: (fronts, R-1 to R-4) the show fronts of the 1880s and 1890s on the South Embankment and round its
 * corner to the Quay, each after its own list entry (York House 1197512, No. 1 the Quay 1197585, No. 2 1197574, No. 4
 * 1297054, No. 5, the Raleigh Hotel, 1197575; No. 3 has none and keeps what the photographs of today show). Each entry
 * was read for what the house is, and none of its text is copied. They were one design in three paints, with three equal
 * gables on York House. The bays, gables, roofs, balconies' floors and stacks are solid; what stands a hand proud of a
 * wall, the railings and the bargeboards are drawing only, and their mouldings are the near level's (./close.ts).
 *
 * Guessed, all of it: every size and level, which of the row's timbers were dark and which painted, and the paint
 * (D340: the slate, the brick and the stone are the entries'; the pink and the yellow of today's photographs are kept
 * on the plaster only, and paler).
 */

type Ring = [number, number][];

const TIMBER = 0x2a211a;
const JOINERY = 0xe9e2d0;
const PANELS = 0x6a6670;
const BRICK = 0x8e4a3c;
const BATH = 0xd9cfb4;
const RUBBLE = 0x857c6f;
const PLASTER = 0xe6dcc4;
const SLATE = 0x4a4743;
const LEAD = 0x6b6f73;
const DOOR = 0x23303d;
const BROWN = 0x4a2f22;

/** The solid roof and wall of a gable over a bay, `v` its face, running back `deep` into the roof. */
function gabled(kit: Kit, F: Front, u: number, eaves: number, w: number, rise: number, v: number, deep: number, wall: number): void {
  F.gable(kit, u, eaves, -deep, v, w, rise, wall);
  F.roof(kit, u, eaves, -deep, v + 0.3, w, rise, SLATE, 0.22, 0.12);
}

/** A band of crossed braces under a window: an infill, a rail over and under it, a saltire to each `pitch` metres. */
function braces(K: Kit, F: Front, u: number, y: number, w: number, h: number, v: number, infill = PLASTER, hex = TIMBER, pitch = 0.72): void {
  if (h < 0.15) return;
  flat(K, F, u, y, v, w, h, infill);
  const n = Math.max(1, Math.round(w / pitch));
  const p = w / n;
  const far = new Bits();
  const near = K.close ? new Bits() : undefined;
  for (let i = 0; i < n; i++) {
    const a = u - w / 2 + p * i;
    const x: [number, number][][] = [[[a, y], [a + p, y + h]], [[a, y + h], [a + p, y]]];
    for (const l of x) {
      far.line(l, 0.075, v + 0.015);
      near?.run(l, 0.075, v, v + 0.05);
    }
  }
  for (let i = 0; i <= n; i++) {
    const a = u - w / 2 + p * i;
    far.line([[a, y + h], [a, y]], 0.09, v + 0.02);
    near?.box(a - 0.05, a + 0.05, y, y + h, v, v + 0.07);
  }
  far.add(K, frameOf(F), hex);
  near?.add(K.close, frameOf(F), hex);
}

/** The studs of a stretch of slate panels stood up in the near level, where the shader draws them. */
function panels(K: Kit, F: Front, u: number, y: number, w: number, h: number, v: number): void {
  if (w < 0.12 || h < 0.1) return;
  flat(K, F, u, y, v, w, h, PANELS);
  if (!K.close) return;
  const n = Math.max(1, Math.round(w / 0.54));
  const b = new Bits();
  for (let i = 0; i <= n; i++) {
    const x = u - w / 2 + (w * i) / n;
    b.box(Math.max(u - w / 2, x - 0.055), Math.min(u + w / 2, x + 0.055), y, y + h, v, v + 0.045);
  }
  b.add(K.close, frameOf(F), TIMBER);
}

/** A floor's cornice across a front from u0 to u1, with the joists' ends through it in the near level. */
function floorLine(K: Kit, F: Front, u0: number, u1: number, y: number, v: number, hex = TIMBER, out = 0.15): void {
  F.box(K, (u0 + u1) / 2, y - 0.12, v + out / 2, u1 - u0, 0.2, out, hex);
  F.box(K, (u0 + u1) / 2, y + 0.06, v + out / 2 + 0.02, u1 - u0 + 0.04, 0.06, out + 0.04, hex);
  if (!K.close) return;
  const b = new Bits();
  for (let u = u0 + 0.2; u < u1 - 0.1; u += 0.42) b.box(u - 0.06, u + 0.06, y - 0.27, y - 0.12, v, v + out - 0.02, true);
  b.box(u0, u1, y + 0.12, y + 0.15, v, v + out + 0.09, true).add(K.close, frameOf(F), hex);
}

/**
 * A storey of the show front between u0 and u1 on a face `v` out: a window over crossed braces, slate panels each side.
 * `at` its windows as [u, width, lights].
 */
function storey(K: Kit, F: Front, u0: number, u1: number, y0: number, y1: number, v: number, at: readonly (readonly [number, number, number])[], o: { sill?: number; head?: number; transom?: number } = {}): void {
  const sill = y0 + (o.sill ?? 0.78);
  const head = y1 - (o.head ?? 0.32);
  let from = u0;
  for (const [u, w] of at) {
    panels(K, F, (from + u - w / 2) / 2, y0 + 0.14, u - w / 2 - from, y1 - y0 - 0.26, v);
    from = u + w / 2;
  }
  panels(K, F, (from + u1) / 2, y0 + 0.14, u1 - from, y1 - y0 - 0.26, v);
  for (const [u, w, n] of at) {
    if (sill > y0 + 0.4) braces(K, F, u, y0 + 0.14, w, sill - y0 - 0.26, v);
    flat(K, F, u, head, v, w, y1 - 0.12 - head, TIMBER);
    mullioned(K, F, u, sill, w - 0.08, head - sill, { n, transom: o.transom ?? 0.66, hex: JOINERY, v: v + 0.01, surround: [0.09, TIMBER], sill: JOINERY, sash: true });
  }
}

/** A square bay standing `out` from the wall, solid, with its returns in slate; its face is drawn by the caller at `out`. */
function squareBay(kit: Kit, F: Front, u: number, w: number, y0: number, y1: number, out: number): void {
  F.box(kit, u, y0, out / 2, w, y1 - y0, out, TIMBER);
  const K = kit.thin;
  for (const s of [-1, 1]) {
    const a = F.en(u + (s * w) / 2, s < 0 ? 0 : out);
    const b = F.en(u + (s * w) / 2, s < 0 ? out : 0);
    const R = new Front(a, b);
    flat(K, R, out / 2, y0 + 0.1, 0.015, out, y1 - y0 - 0.15, SLATE);
  }
}

/** A canted bay's three faces from y0 to y1, solid, under a lead cap; returns them as fronts (left, middle, right). */
function cantedBay(kit: Kit, F: Front, u: number, w: number, y0: number, y1: number, out: number, wall: number, cap: number): Front[] {
  const s = out * 0.8;
  const p: [number, number][] = [[u - w / 2, 0], [u - w / 2 + s, out], [u + w / 2 - s, out], [u + w / 2, 0]];
  const shape = (d: number) => new THREE.Shape([[p[0]![0] - d, 0], [p[1]![0] - d * 0.6, out + d], [p[2]![0] + d * 0.6, out + d], [p[3]![0] + d, 0]].map(([x, z]) => new THREE.Vector2(x, -z!)));
  const slab = (d: number, y: number, h: number, hex: number) => kit.add(new THREE.ExtrudeGeometry(shape(d), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), F.m(0, y, 0), hex);
  slab(0, y0, y1 - y0, wall);
  slab(0.08, y0 - 0.14, 0.14, cap);
  slab(0.12, y1, 0.16, cap);
  return [0, 1, 2].map((i) => new Front(F.en(...p[i]!), F.en(...p[i + 1]!)));
}

/** A stone doorway: piers and a head, a panelled door, a light over it and, if given, one beside it (`side`: 1 to greater u). */
function stoneDoorway(K: Kit, F: Front, u: number, y: number, side: 0 | 1 | -1, door = DOOR): void {
  const w = 0.95;
  const sw = side ? 0.42 : 0;
  const mid = u + (side * (sw + 0.12)) / 2;
  const all = w + (side ? sw + 0.12 : 0);
  flat(K, F, mid, y - 0.05, 0.035, all + 0.5, 2.85, BATH);
  flat(K, F, u, y + 0.1, 0.05, w, 2.0, door);
  flat(K, F, u, y + 2.16, 0.05, w, 0.38, GLASS);
  if (side) flat(K, F, u + side * (w / 2 + 0.12 + sw / 2), y + 0.95, 0.05, sw, 1.59, GLASS);
  F.box(K, mid, y + 2.68, 0.1, all + 0.62, 0.14, 0.2, BATH);
  F.box(K, u, y - 0.12, 0.2, w + 0.5, 0.2, 0.4, 0xa8a397);
  const c = K.close;
  if (!c) return;
  closeDoor(c, F, u, y + 0.1, w, 2.0, door, { cols: 2, rows: [[0.06, 0.3], [0.36, 0.6], [0.66, 0.94]], hinge: side === -1 ? -1 : 1 });
  const b = new Bits().frame(mid - all / 2, mid + all / 2, y, y + 2.54, 0.24, 0.02, 0.17);
  b.box(u - w / 2, u + w / 2, y + 2.1, y + 2.17, 0.03, 0.15, true);
  if (side) {
    const x = u + side * (w / 2 + 0.06);
    b.box(x - 0.06, x + 0.06, y, y + 2.54, 0.03, 0.16).box(Math.min(x, x + side * (sw + 0.06)), Math.max(x, x + side * (sw + 0.06)), y, y + 0.95, 0.03, 0.12);
  }
  // Plinth blocks and a chamfer stop to each jamb.
  for (const s of [-1, 1]) b.box(mid + s * (all / 2 + 0.13) - 0.15, mid + s * (all / 2 + 0.13) + 0.15, y - 0.05, y + 0.3, 0.02, 0.2);
  b.add(c, frameOf(F), BATH);
}

/** Ground-floor brick between a plinth and the first floor, with a stone band at the sills and one at the heads. */
function brickFloor(K: Kit, F: Front, u0: number, u1: number, y0: number, y1: number, hex = BRICK, bands = true): void {
  flat(K, F, (u0 + u1) / 2, y0 - 0.4, 0.02, u1 - u0, y1 - y0 + 0.4, hex);
  flat(K, F, (u0 + u1) / 2, y0 - 0.4, 0.03, u1 - u0, 0.72, BATH);
  if (bands) F.box(K, (u0 + u1) / 2, y1 - 0.32, 0.05, u1 - u0, 0.18, 0.1, BATH);
}

/** Pierced balcony: a solid floor on brackets, and its railing. */
function balcony(kit: Kit, F: Front, u0: number, u1: number, y: number, depth: number, hex: number, bays: number, panel?: 'x'): void {
  F.box(kit, (u0 + u1) / 2, y - 0.1, depth / 2, u1 - u0, 0.16, depth, hex);
  const K = kit.thin;
  railing(K, F, u0 + 0.06, u1 - 0.06, y + 0.06, depth - 0.07, 0.95, hex, { pitch: 0.17, post: (u1 - u0) / bays, cap: true, panel });
  for (const u of [u0 + 0.05, u1 - 0.05]) {
    F.box(K, u, y + 0.94, depth / 2, 0.07, 0.07, depth, hex);
    F.box(K, u, y + 0.14, depth / 2, 0.05, 0.05, depth, hex);
    for (let v = 0.16; v < depth - 0.1; v += 0.17) F.box(K, u, y + 0.1, v, 0.035, 0.85, 0.035, hex);
  }
  brackets(K, F, Array.from({ length: bays + 1 }, (_, i) => u0 + 0.12 + ((u1 - u0 - 0.24) * i) / bays), y - 0.1, depth * 0.85, 0.62, hex);
}

/** A plain rubble wall laid over a side the town's builder painted as a show front, up to a gable's line if given. */
function rubbleSide(K: Kit, F: Front, y0: number, y1: number, apex?: number): void {
  const L = F.length;
  const pts: [number, number][] = [[0, y0], [L, y0], [L, y1], ...(apex ? [[L / 2, apex] as [number, number]] : []), [0, y1]];
  K.surface = 1;
  sheet(K, frameOf(F), pts, 0.03, RUBBLE);
  K.surface = 0;
}

/** York House: four storeys and four windows to the Quay, the outer two in bays under gables; its gable end to the river. */
export function yorkHouseFront(kit: Kit, ring: Ring, lv: FrontLevels): void {
  const K = kit.thin;
  const N = new Front(...facingDir(ring, 0));
  const L = N.length;
  const f = [0, 1, 2, 3].map((i) => lv.datum + lv.storey * i);
  const out = 0.4;
  const bw = 4.0;
  const us = [bw / 2 + 0.05, L - bw / 2 - 0.05];
  // ---- The shop floor is the wall's own, under a row of small panes from end to end and the first floor's cornice.
  flat(K, N, L / 2, f[1]! - 0.86, 0.05, L, 0.86, TIMBER);
  const cl = Math.round(L / 0.44);
  flat(K, N, L / 2, f[1]! - 0.8, 0.06, L - 0.3, 0.5, GLASS);
  const lead = new Bits();
  for (let i = 0; i <= cl; i++) lead.box(0.15 + ((L - 0.3) * i) / cl - 0.02, 0.15 + ((L - 0.3) * i) / cl + 0.02, f[1]! - 0.8, f[1]! - 0.3, 0.06, 0.1);
  lead.add(K.close ?? K, frameOf(N), JOINERY);
  for (const u of us) {
    // The bay from the first floor to its eaves, solid, and its gable over it.
    squareBay(kit, N, u, bw, f[1]!, lv.eaves, out);
    gabled(kit, N, u, lv.eaves, bw, 3.1, out, 3.5, PLASTER);
    for (const i of [1, 2, 3]) {
      storey(K, N, u - bw / 2, u + bw / 2, f[i]!, i === 3 ? lv.eaves : f[i + 1]!, out + 0.02, [[u, 2.55, 3]]);
      floorLine(K, N, u - bw / 2 - 0.05, u + bw / 2 + 0.05, f[i]!, out);
    }
    floorLine(K, N, u - bw / 2 - 0.05, u + bw / 2 + 0.05, lv.eaves, out, TIMBER, 0.2);
    // The gable's face: diagonal braces from a king post, and its boards.
    gableFrame(K, N, u, lv.eaves, bw, 3.1, out + 0.02);
    bargeboards(K, N, u, lv.eaves + 0.02, bw / 2 + 0.2, 3.3, out + 0.34, JOINERY, { deep: 0.24 });
    brackets(K, N, [u - bw / 2 + 0.12, u - 0.8, u + 0.8, u + bw / 2 - 0.12], f[1]! - 0.1, out, 0.5, TIMBER, 0.14);
  }
  // ---- Between them, two windows a floor, and a balcony on each of the lower two.
  const a = us[0]! + bw / 2;
  const b = us[1]! - bw / 2;
  for (const i of [1, 2, 3]) {
    storey(K, N, a, b, f[i]!, i === 3 ? lv.eaves : f[i + 1]!, 0.03, [[a + (b - a) * 0.27, 1.5, 2], [a + (b - a) * 0.73, 1.5, 2]], i < 3 ? { sill: 0.22 } : {});
    floorLine(K, N, a, b, f[i]!, 0.02);
    if (i < 3) balcony(kit, N, a + 0.02, b - 0.02, f[i]!, 0.95, JOINERY, 4);
  }
  floorLine(K, N, a, b, lv.eaves, 0.02, TIMBER, 0.24);
  // ---- The end to the Embankment: brick and stone at the house's own door, a canted bay over it, the gable.
  const E = new Front(...facingDir(ring, 90));
  const M = E.length;
  brickFloor(K, E, 0, 2.3, f[0]!, f[1]! - 0.86, BRICK, false);
  stoneDoorway(K, E, 1.1, f[0]!, 1);
  flat(K, E, 0.3, f[0]! + 1.2, 0.045, 0.34, 0.42, BATH); // the date's stone, too worn to read
  flat(K, E, M / 2, f[1]! - 0.86, 0.042, M, 0.86, TIMBER); // behind the door's side light, which it crosses
  flat(K, E, (2.3 + M) / 2, f[1]! - 0.8, 0.06, M - 2.6, 0.5, GLASS);
  const lead2 = new Bits();
  for (let i = 0, n = Math.round((M - 2.6) / 0.44); i <= n; i++) lead2.box(2.45 + ((M - 2.6) * i) / n - 0.02, 2.45 + ((M - 2.6) * i) / n + 0.02, f[1]! - 0.8, f[1]! - 0.3, 0.06, 0.1);
  lead2.add(K.close ?? K, frameOf(E), JOINERY);
  for (const i of [1, 2, 3]) {
    storey(K, E, 0, M, f[i]!, i === 3 ? lv.eaves : f[i + 1]!, 0.03, i === 1 ? [[M / 2, 3.4, 1]] : [[M * 0.27, 1.9, 2], [M * 0.73, 1.9, 2]]);
    floorLine(K, E, 0, M, f[i]!, 0.02);
  }
  const bay = cantedBay(kit, E, M / 2, 3.6, f[1]! + 0.05, f[2]! - 0.2, 0.7, TIMBER, TIMBER);
  bay.forEach((B, i) => {
    braces(K, B, B.length / 2, f[1]! + 0.1, B.length - 0.06, 0.6, 0.015);
    mullioned(K, B, B.length / 2, f[1]! + 0.84, B.length - 0.14, f[2]! - f[1]! - 1.14, { n: i === 1 ? 3 : 1, transom: 0.66, hex: JOINERY, v: 0.02, sill: JOINERY, sash: true });
  });
  floorLine(K, E, 0, M, lv.eaves, 0.02, TIMBER, 0.2);
  gableFrame(K, E, M / 2, lv.eaves, M, lv.top - lv.eaves, 0.03, 3);
  mullioned(K, E, M / 2, lv.eaves + 0.5, 1.5, 1.05, { n: 3, hex: JOINERY, v: 0.05, surround: [0.08, TIMBER], sill: JOINERY });
  E.box(K, M / 2, lv.eaves + 0.2, 0.2, M + 0.2, 0.08, 0.34, TIMBER);
  bargeboards(K, E, M / 2, lv.eaves + 0.05, M / 2 + 0.25, lv.top - lv.eaves + 0.18, 0.36, JOINERY, { deep: 0.3 });
  // ---- The other walls: grey limestone over the roofs beside them.
  const S = new Front(...facingDir(ring, 180));
  rubbleSide(K, S, 10.6, lv.eaves);
  const W = new Front(...facingDir(ring, 270));
  rubbleSide(K, W, 11.0, lv.eaves, lv.top);
  // ---- The stacks: on the ridge, at the west end, and two at the back.
  const [re, rn] = [(E.a[0] + E.b[0]) / 2, (E.a[1] + E.b[1]) / 2];
  tallStack(kit, re - 5.6, rn - 0.1, 90, lv.top - 1.2, lv.top + 0.7, lv.top + 2.3, 3, BRICK);
  tallStack(kit, re - 13.35, rn - 0.3, 0, lv.top - 2.6, lv.top + 0.7, lv.top + 2.3, 2, BRICK);
  for (const d of [3.4, 9.6]) tallStack(kit, re - d, rn - 3.2, 90, lv.eaves - 0.5, lv.top + 0.1, lv.top + 1.6, 2, BRICK);
  cresting(K, [re + 0.2, rn], [re - 13.0, rn - 0.25], lv.top + 0.04, 0x7a4636);
  downpipe(K, N, 0.12, f[0]!, f[1]!, IRON);
}

/** A gable's framing: a tie, a king post, a collar, and braces leaning in from the foot. */
function gableFrame(K: Kit, F: Front, u: number, eaves: number, w: number, rise: number, v: number, pairs = 2): void {
  const M = frameOf(F);
  sheet(K, M, [[u - w / 2 + 0.05, eaves + 0.02], [u + w / 2 - 0.05, eaves + 0.02], [u, eaves + rise - 0.05]], v, PLASTER);
  const lines: [number, number][][] = [[[u, eaves + rise - 0.1], [u, eaves]]];
  const at = (x: number) => eaves + rise * (1 - Math.abs(x) / (w / 2));
  for (const s of [-1, 1]) {
    for (let i = 1; i <= pairs; i++) {
      const x = (s * w * i) / (2 * (pairs + 1));
      lines.push([[u + x, at(x) - 0.05], [u + x, eaves]]);
      // Each brace from the foot of one post up to the head of the next out.
      const x1 = (s * w * (i - 1)) / (2 * (pairs + 1));
      lines.push(s < 0 ? [[u + x, eaves + 0.1], [u + x1, Math.min(at(x1), eaves + rise * 0.5)]] : [[u + x1, Math.min(at(x1), eaves + rise * 0.5)], [u + x, eaves + 0.1]]);
    }
  }
  const c = rise * 0.42;
  lines.push([[u - (w / 2) * (1 - 0.42), eaves + c], [u + (w / 2) * (1 - 0.42), eaves + c]]);
  const far = new Bits();
  const near = K.close ? new Bits() : undefined;
  for (const l of lines) {
    far.line(l, 0.11, v + 0.015);
    near?.run(l, 0.11, v, v + 0.05);
  }
  far.add(K, M, TIMBER);
  near?.add(K.close, M, TIMBER);
}

/** No. 1 the Quay, in York House's west end: a brick shop floor, two jettied storeys of one bay, a slated parapet. */
export function oneTheQuayFront(kit: Kit, ring: Ring, lv: FrontLevels): void {
  const K = kit.thin;
  const N = new Front(...facingDir(ring, 0));
  const L = N.length;
  const f = [0, 1, 2].map((i) => lv.datum + lv.storey * i);
  brickFloor(K, N, 0, L, f[0]!, f[1]! - 0.1, BRICK, false);
  stoneDoorway(K, N, L - 1.35, f[0]!, 1);
  mullioned(K, N, 1.05, f[0]! + 0.85, 1.3, 1.45, { n: 2, transom: 0.66, hex: JOINERY, surround: [0.16, BATH], sill: BATH });
  squareBay(kit, N, L / 2, L - 0.12, f[1]!, lv.eaves + 0.75, 0.4);
  for (const i of [1, 2]) {
    storey(K, N, 0.06, L - 0.06, f[i]!, i === 2 ? lv.eaves : f[2]!, 0.42, [[L / 2, 2.0, 2]]);
    floorLine(K, N, 0.02, L - 0.02, f[i]!, 0.4);
  }
  brackets(K, N, [0.2, L / 2, L - 0.2], f[1]! - 0.1, 0.4, 0.5, TIMBER, 0.14);
  // The parapet: framed, slated, a coping.
  floorLine(K, N, 0.02, L - 0.02, lv.eaves, 0.4, TIMBER, 0.18);
  panels(K, N, L / 2, lv.eaves + 0.14, L - 0.12, 0.6, 0.42);
  N.box(kit, L / 2, lv.eaves + 0.75, 0.2, L, 0.1, 0.56, TIMBER);
  N.box(kit, L / 2, lv.eaves + 0.01, -3.6, L - 0.2, 0.06, 7.0, LEAD);
}

/** No. 2 South Embankment: a shop, bays through a balcony, a balcony of four bays, slate panels, and a flat roof. */
export function twoEmbankmentFront(kit: Kit, ring: Ring, lv: FrontLevels, plaster: number): void {
  const K = kit.thin;
  const E = new Front(...facingDir(ring, 90));
  const L = E.length;
  const f = [0, 1, 2].map((i) => lv.datum + lv.storey * i);
  // The house's door at the left end, beside the shop (the wall's own).
  flat(K, E, 0.85, f[0]! - 0.4, 0.03, 1.7, f[1]! - f[0]! + 0.3, plaster);
  stoneDoorway(K, E, 0.85, f[0]!, 0, 0x2f3d2c);
  E.box(K, L / 2, f[1]! - 0.38, 0.1, L, 0.26, 0.2, TIMBER);
  // First floor: two square bays, pargetting between and beside them.
  const bays = [L * 0.27, L * 0.73];
  const bw = 2.3;
  const out = 0.62;
  flat(K, E, L / 2, f[1]!, 0.03, L, f[2]! - f[1]!, plaster);
  for (const u of bays) {
    squareBay(kit, E, u, bw, f[1]!, f[2]! - 0.12, out);
    storey(K, E, u - bw / 2, u + bw / 2, f[1]!, f[2]!, out + 0.02, [[u, bw - 0.3, 2]], { sill: 0.7 });
    brackets(K, E, [u - bw / 2 + 0.15, u + bw / 2 - 0.15], f[1]! - 0.1, out, 0.5, TIMBER, 0.14);
  }
  const parget = (u: number, w: number) => {
    // A raised panel with a wreath on it: near only, plaster on plaster.
    const y = f[1]! + 1.25;
    if (w < 0.7 || !K.close) return;
    const b = new Bits().frame(u - w / 2 + 0.14, u + w / 2 - 0.14, y, y + 0.95, 0.05, 0.03, 0.06, true);
    const ringOf = Array.from({ length: 13 }, (_, i) => [u + 0.24 * Math.cos((i / 12) * Math.PI * 2), y + 0.47 - 0.24 * Math.sin((i / 12) * Math.PI * 2)] as [number, number]);
    b.run(ringOf, 0.07, 0.03, 0.065).ball(u, y + 0.47, 0.04, 0.08).add(K.close, frameOf(E), plaster);
  };
  const gaps: [number, number][] = [[0, bays[0]! - bw / 2], [bays[0]! + bw / 2, bays[1]! - bw / 2], [bays[1]! + bw / 2, L]];
  for (const [a, b] of gaps) {
    parget((a + b) / 2, b - a);
    if (b - a > 0.8) balcony(kit, E, a + 0.03, b - 0.03, f[1]!, 0.85, JOINERY, Math.max(1, Math.round((b - a) / 1.2)), 'x');
  }
  // Second floor: windows with a glazed door beside each, behind the long balcony.
  storey(K, E, 0, L, f[2]!, lv.top - 0.1, 0.03, [[bays[0]! - 0.55, 1.5, 2], [bays[0]! + 0.72, 0.85, 1], [bays[1]! - 0.72, 0.85, 1], [bays[1]! + 0.55, 1.5, 2]], { sill: 0.24, transom: 0.72 });
  floorLine(K, E, 0, L, f[2]!, 0.02);
  balcony(kit, E, 0.05, L - 0.05, f[2]! + 0.04, 0.9, JOINERY, 4);
  // The cornice of three members, and the flat roof behind it in lead.
  for (const [y, h, d] of [[-0.42, 0.16, 0.2], [-0.26, 0.14, 0.34], [-0.12, 0.2, 0.46]] as const) E.box(kit, L / 2, lv.top + y, d / 2, L, h, d, JOINERY);
  if (K.close) {
    const b = new Bits();
    for (let u = 0.2; u < L; u += 0.36) b.box(u - 0.06, u + 0.06, lv.top - 0.42, lv.top - 0.27, 0.18, 0.32, true);
    b.add(K.close, frameOf(E), JOINERY);
  }
  E.box(kit, L / 2, lv.top, -7.2, L - 0.3, 0.05, 14, LEAD);
  for (const [u, d] of [[0.5, 4.2], [L - 0.5, 9.5]] as const) {
    const [e, n] = E.en(u, -d);
    kit.box(e, lv.top - 0.2, n, 1.5, 1.5, 0.6, 0, BRICK);
    kit.box(e, lv.top + 1.3, n, 1.66, 0.14, 0.76, 0, BATH);
    for (const s of [-0.45, 0, 0.45]) kit.add(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 6, 1, true), new THREE.Matrix4().makeTranslation(e + s, lv.top + 1.66, -n), 0xa45a3c);
  }
}

/** No. 3, which no entry describes: the gable, the pale timbers and the balconies today's photographs show, on its plaster. */
export function threeEmbankmentFront(kit: Kit, ring: Ring, lv: FrontLevels, plaster: number): void {
  const K = kit.thin;
  const E = new Front(...facingDir(ring, 90));
  const L = E.length;
  const f = [0, 1, 2].map((i) => lv.datum + lv.storey * i);
  gabled(kit, E, L / 2, lv.eaves, L - 0.3, 3.3, 0.12, 6, plaster);
  flat(K, E, L / 2, f[1]! - 0.1, 0.03, L, lv.eaves - f[1]! + 0.1, plaster);
  const studs = new Bits();
  const near = K.close ? new Bits() : undefined;
  const us = [L * 0.2, L * 0.5, L * 0.8];
  for (const i of [1, 2]) {
    const y1 = i === 2 ? lv.eaves : f[2]!;
    for (const u of us) mullioned(K, E, u, f[i]! + 0.22, 1.3, y1 - f[i]! - 0.7, { n: 2, transom: 0.72, hex: JOINERY, v: 0.05, surround: [0.1, JOINERY], sash: true });
    for (const u of [0.08, L * 0.35, L * 0.65, L - 0.08]) {
      studs.line([[u, y1], [u, f[i]!]], 0.13, 0.045);
      near?.box(u - 0.07, u + 0.07, f[i]!, y1, 0.03, 0.09);
    }
    floorLine(K, E, 0, L, f[i]!, 0.02, JOINERY);
    balcony(kit, E, 0.1, L - 0.1, f[i]!, 0.9, JOINERY, 3);
  }
  floorLine(K, E, 0, L, lv.eaves, 0.02, JOINERY, 0.2);
  for (const l of [[[L * 0.5, lv.eaves + 3.2], [L * 0.5, lv.eaves + 1.7]], [[L * 0.2, lv.eaves + 0.1], [L * 0.36, lv.eaves + 1.85]], [[L * 0.64, lv.eaves + 1.85], [L * 0.8, lv.eaves + 0.1]], [[L * 0.27, lv.eaves + 1.7], [L * 0.73, lv.eaves + 1.7]]] as [number, number][][]) {
    studs.line(l, 0.12, 0.145);
    near?.run(l, 0.12, 0.13, 0.18);
  }
  studs.add(K, frameOf(E), JOINERY);
  near?.add(K.close, frameOf(E), JOINERY);
  mullioned(K, E, L / 2, lv.eaves + 0.35, 1.5, 1.2, { n: 3, hex: JOINERY, v: 0.14, surround: [0.1, JOINERY] });
  bargeboards(K, E, L / 2, lv.eaves + 0.02, L / 2 - 0.02, 3.42, 0.46, JOINERY, { deep: 0.28 });
}

/** No. 4: a room wide and four storeys, painted brick and Bath stone below, two full balconies, one crested gable. */
export function fourEmbankmentFront(kit: Kit, ring: Ring, lv: FrontLevels): void {
  const K = kit.thin;
  const E = new Front(...facingDir(ring, 90));
  const L = E.length;
  const f = [0, 1, 2].map((i) => lv.datum + lv.storey * i);
  const paint = 0x9a4d3c;
  brickFloor(K, E, 0, L, f[0]!, f[1]!, paint);
  stoneDoorway(K, E, 0.95, f[0]!, 0, BROWN);
  mullioned(K, E, L * 0.52, f[0]! + 0.8, 2.1, 1.6, { n: 3, transom: 0.64, hex: BATH, surround: [0.2, BATH], sash: true });
  mullioned(K, E, L - 0.85, f[0]! + 0.9, 0.85, 1.25, { n: 1, transom: 0.6, hex: JOINERY, surround: [0.15, BATH] });
  arched(K, E, L - 0.85, f[0]! + 2.15, 0.85, 0.16, BATH, 0.16);
  // First floor: one wide opening under a low arch. Second: two pairs of French windows. Third: casements in the gable.
  panels(K, E, L / 2, f[1]! + 0.14, L, f[2]! - f[1]! - 0.26, 0.03);
  mullioned(K, E, L / 2, f[1]! + 0.12, 3.0, 1.75, { n: 4, transom: 0.72, hex: JOINERY, v: 0.05, surround: [0.12, TIMBER] });
  arched(K, E, L / 2, f[1]! + 1.87, 3.0, 0.34, TIMBER, 0.14, GLASS);
  storey(K, E, 0, L, f[2]!, lv.eaves, 0.03, [[L * 0.3, 1.35, 2], [L * 0.7, 1.35, 2]], { sill: 0.14, transom: 0.76, head: 0.8 });
  const rise = 3.3;
  gabled(kit, E, L / 2, lv.eaves, L - 0.2, rise, 0.14, 6, PLASTER);
  gableFrame(K, E, L / 2, lv.eaves, L - 0.2, rise, 0.16, 3);
  mullioned(K, E, L / 2, lv.eaves + 0.32, 2.5, 1.15, { n: 3, hex: JOINERY, v: 0.18, surround: [0.09, TIMBER] });
  // The tie across the gable, brattished along its top.
  E.box(K, L / 2, lv.eaves + 1.62, 0.2, L * 0.5, 0.14, 0.12, TIMBER);
  if (K.close) {
    const b = new Bits();
    for (let u = L * 0.27; u < L * 0.73; u += 0.2) b.box(u - 0.06, u + 0.06, lv.eaves + 1.76, lv.eaves + 1.86, 0.16, 0.25);
    b.add(K.close, frameOf(E), TIMBER);
  }
  for (const i of [1, 2]) {
    floorLine(K, E, 0, L, f[i]!, 0.02);
    balcony(kit, E, 0.08, L - 0.08, f[i]!, 0.92, JOINERY, 4, i === 1 ? undefined : 'x');
  }
  floorLine(K, E, 0, L, lv.eaves, 0.1, TIMBER, 0.2);
  bargeboards(K, E, L / 2, lv.eaves + 0.02, L / 2 + 0.05, rise + 0.12, 0.48, JOINERY, { deep: 0.26, zig: true });
  cresting(K, E.en(L / 2, 0.4), E.en(L / 2, -6), lv.eaves + rise + 0.16, 0x7a4636);
  // The stack at the right, rendered.
  const [e, n] = E.en(L - 0.5, -5.2);
  kit.box(e, lv.eaves - 0.5, n, 1.7, 5.2, 0.62, 0, 0xd9d2c0);
  kit.box(e, lv.eaves + 4.7, n, 1.86, 0.14, 0.78, 0, BATH);
  for (const s of [-0.5, 0, 0.5]) kit.add(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 6, 1, true), new THREE.Matrix4().makeTranslation(e + s, lv.eaves + 5.06, -n), 0xa45a3c);
}

/** A segmental head over an opening whose springing is at `y`: its filling (glass or none) and its moulding. */
function arched(K: Kit, F: Front, u: number, y: number, w: number, rise: number, hex: number, t: number, fill?: number): void {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const x = -1 + (2 * i) / 8;
    pts.push([u + (x * w) / 2, y + rise * (1 - x * x)]);
  }
  if (fill) sheet(K, frameOf(F), [[u - w / 2, y - 0.01], [u + w / 2, y - 0.01], ...pts.slice(1, -1).reverse()], 0.055, fill);
  new Bits().line(pts, t, 0.07).add(K, frameOf(F), hex);
  if (K.close) new Bits().run(pts, t, 0.03, 0.15).add(K.close, frameOf(F), hex);
}

/** The Raleigh Hotel: brick and Bath stone below, canted bays, square bays over them into two gables, the star stack. */
export function raleighFront(kit: Kit, ring: Ring, lv: FrontLevels, plaster: number): void {
  const K = kit.thin;
  const E = new Front(...facingDir(ring, 90));
  const L = E.length;
  const f = [0, 1, 2].map((i) => lv.datum + lv.storey * i);
  brickFloor(K, E, 0, L, f[0]!, f[1]!, 0xa4604e);
  stoneDoorway(K, E, 0.8, f[0]!, 0, 0x2f3d2c);
  stoneDoorway(K, E, L - 0.8, f[0]!, -1, 0x2f3d2c);
  const wu = [L * 0.36, L * 0.57];
  for (const u of wu) mullioned(K, E, u, f[0]! + 0.8, 1.0, 1.55, { n: 1, transom: 0.64, hex: JOINERY, surround: [0.17, BATH], sash: true });
  if (K.close) quoins(K, E, 0, 1, f[0]! + 0.35, f[1]! - 0.4, BATH, 0.2, 0.14);
  const bw = 2.2;
  const us = [bw / 2 + 0.12, L - bw / 2 - 0.12];
  const out = 0.62;
  flat(K, E, L / 2, f[1]!, 0.03, L, lv.eaves - f[1]!, plaster);
  for (const u of us) {
    const faces = cantedBay(kit, E, u, bw, f[1]! + 0.02, f[2]! - 0.14, out, plaster, JOINERY);
    faces.forEach((B, i) => {
      // A pargetted panel under each light.
      flat(K, B, B.length / 2, f[1]! + 0.1, 0.015, B.length - 0.08, 0.6, PLASTER);
      if (K.close) new Bits().frame(0.12, B.length - 0.12, f[1]! + 0.18, f[1]! + 0.6, 0.04, 0.015, 0.045, true).ball(B.length / 2, f[1]! + 0.39, 0.02, 0.09).add(K.close, frameOf(B), PLASTER);
      mullioned(K, B, B.length / 2, f[1]! + 0.82, B.length - 0.12, f[2]! - f[1]! - 1.1, { n: i === 1 ? 2 : 1, transom: 0.66, hex: JOINERY, v: 0.02, sash: true });
    });
    // The square bay over it and the attic's window, jettied, under the gable.
    const so = 0.5;
    squareBay(kit, E, u, bw, f[2]!, lv.eaves, so);
    storey(K, E, u - bw / 2, u + bw / 2, f[2]!, lv.eaves - 0.5, so + 0.02, [[u, bw - 0.4, 3]], { sill: 0.72, head: 0.2 });
    floorLine(K, E, u - bw / 2 - 0.04, u + bw / 2 + 0.04, f[2]!, so);
    gabled(kit, E, u, lv.eaves, bw + 0.1, 2.1, so + 0.12, 4, PLASTER);
    floorLine(K, E, u - bw / 2 - 0.06, u + bw / 2 + 0.06, lv.eaves - 0.42, so, TIMBER, 0.18);
    braces(K, E, u, lv.eaves - 0.36, bw, 0.4, so + 0.02);
    gableFrame(K, E, u, lv.eaves, bw + 0.1, 2.1, so + 0.14, 1);
    mullioned(K, E, u, lv.eaves + 0.12, 1.0, 0.95, { n: 2, hex: JOINERY, v: so + 0.16, surround: [0.07, TIMBER] });
    bargeboards(K, E, u, lv.eaves + 0.02, bw / 2 + 0.24, 2.36, so + 0.46, JOINERY, { deep: 0.22, zig: true, iron: true, finial: 0.7 });
    const [ce, cn] = E.en(u, so + 0.1);
    cresting(K, [ce, cn], E.en(u, -3.6), lv.eaves + 2.26, 0x7a4636);
  }
  // Between them: French windows behind a balcony, a window over it, and the recess's small gabled dormer.
  const g0 = us[0]! + bw / 2;
  const g1 = us[1]! - bw / 2;
  if (g1 - g0 > 0.9) {
    const m = (g0 + g1) / 2;
    mullioned(K, E, m, f[1]! + 0.12, g1 - g0 - 0.35, 2.1, { n: 2, transom: 0.76, hex: JOINERY, v: 0.05, surround: [0.08, JOINERY] });
    balcony(kit, E, g0 + 0.02, g1 - 0.02, f[1]!, 0.8, JOINERY, 1, 'x');
    mullioned(K, E, m, f[2]! + 0.7, g1 - g0 - 0.4, 1.4, { n: 2, transom: 0.66, hex: JOINERY, v: 0.05, surround: [0.08, TIMBER], sash: true });
    floorLine(K, E, g0, g1, f[2]!, 0.02);
    gabled(kit, E, m, lv.eaves - 0.1, g1 - g0 - 0.1, 0.9, 0.05, 2.4, PLASTER);
    mullioned(K, E, m, lv.eaves - 0.85, Math.min(0.9, g1 - g0 - 0.4), 1.0, { n: 2, hex: JOINERY, v: 0.07, surround: [0.06, TIMBER] });
  }
  // ---- The left side: brick, still slate-hung above, with its bay to a gable, and the star-shaped stack.
  const S = new Front(...facingDir(ring, 180));
  const SL = S.length;
  flat(K, S, SL / 2, 6.2, 0.03, SL, lv.eaves - 6.2, SLATE);
  const su = SL * 0.72;
  squareBay(kit, S, su, 2.2, 10.4, lv.eaves, 0.35);
  flat(K, S, su, 10.4, 0.37, 2.2, lv.eaves - 10.4, SLATE);
  gabled(kit, S, su, lv.eaves, 2.2, 1.6, 0.4, 3, PLASTER);
  mullioned(K, S, su, lv.eaves - 1.3, 1.3, 1.1, { n: 2, hex: JOINERY, v: 0.38, surround: [0.08, JOINERY] });
  const [te, tn] = S.en(SL * 0.35, 0.05);
  tallStack(kit, te, tn, 90, 10.2, lv.top - 0.4, lv.top + 1.3, 2, BRICK, true);
}
