import * as THREE from 'three';
import type { Kit } from '../landmarks';
import { Bits } from './close';
import { Front, ccw } from './front';
import { IRON, closeDoor, downpipe, flat, frameOf, gutter, mullioned, pointed, quoins, railing, sheet } from './trim';

/**
 * Gull Britannia (landmarks3): what the Guildhall of 1849 has on its roof line that its neighbours have not (BLB
 * 1218299: "the front and end gables have shaped kneelers and coping"; "restrained Tudor style"): a gable over the
 * middle of its front, in Bath stone, with a coping, kneelers and a finial; the coped gables at its ends standing
 * above the slates; the date in the front gable. Added to the look the town's generator draws (the footprint, its
 * gabled slate roof, the windows, the door and the steps: src/render/landmarks.ts guildhallDetails). The ridge, its
 * ventilators and the east stack with the survey's station are not touched. Sizes E.
 */

const BATH = 0xd9ccab;
const COPING = 0xcfc2a0;
const SLATE = 0x4a4743;

/** The front gable: its width and its apex over the eaves (m). */
export const GUILDHALL_GABLE = { w: 7.0, rise: 3.3 };

export function guildhallGables(kit: Kit, ring0: readonly (readonly [number, number])[], eaves: number, ridge: number): { gable: { e: number; n: number; y: number; faceDeg: number } } {
  const ring = ccw(ring0);
  const fronts = ring.map((p, i) => new Front(p, ring[(i + 1) % ring.length]!));
  const byFacing = (deg: number) =>
    fronts.reduce((best, F) => {
      const off = (G: Front) => Math.abs((((Math.atan2(G.oe, G.on) * 180) / Math.PI - deg + 540) % 360) - 180);
      return off(F) < off(best) ? F : best;
    });
  const front = byFacing(340);
  const depth = Math.abs(front.uv(...byFacing(160).a)[1]) || 15;
  const slope = (ridge - eaves) / (depth / 2);
  // ---- The front gable, over the door: a stone gable wall flush with the front, its roof running back into the main
  // roof's slope, coped, with kneelers and a finial.
  const { w, rise } = GUILDHALL_GABLE;
  const u = front.length / 2;
  const back = -(rise / slope) - 0.2;
  front.gable(kit, u, eaves, back, 0.03, w, rise, BATH);
  front.roof(kit, u, eaves, back, 0.05, w, rise, SLATE, 0.05, 0.16);
  coping(kit, front, u, eaves, w, rise, 0.03);
  // A string of stone under it, at the eaves, and a quatrefoil-less plain panel for the date (the lettering: ./index.ts).
  front.box(kit, u, eaves - 0.3, 0.0, w + 0.4, 0.3, 0.16, BATH);
  front.box(kit, u, eaves + 0.45, 0.02, 1.5, 0.75, 0.05, 0xc9bb97);
  // ---- The end gables: copings standing above the slates, with kneelers at the eaves.
  for (const deg of [70, 250]) {
    const E = byFacing(deg);
    coping(kit, E, E.length / 2, eaves, E.length, ridge - eaves, 0.0);
  }
  const [ge, gn] = front.en(u, 0.06);
  return { gable: { e: ge, n: gn, y: eaves + 0.82, faceDeg: (Math.atan2(front.oe, front.on) * 180) / Math.PI } };
}

const LEADED = 0x1f262c;
const RUBBLE = 0x858075;
const TREAD = 0xbdb6a4;

/** Gull Britannia: (fronts, R-48) the taller bay at the front's left end: its width, and how far its roof steps up (m). */
export const GUILDHALL_BAY = { w: 4.3, up: 0.6 } as const;

/** A stone window of three lights with a transom, under a label with its returns, sashless and leaded. */
function tudorWindow(kit: Kit, F: Front, u: number, sill: number, w: number, h: number, n = 3): void {
  mullioned(kit, F, u, sill, w, h, { n, transom: 0.62, hex: BATH, surround: [0.2, BATH], glass: LEADED });
  F.box(kit, u, sill + h + 0.2, 0.09, w + 0.86, 0.13, 0.18, BATH);
  for (const s of [-1, 1]) F.box(kit, u + s * (w / 2 + 0.36), sill + h - 0.12, 0.08, 0.13, 0.34, 0.16, BATH);
  if (!kit.close) return;
  const b = new Bits();
  // The lights' own four-centred heads, in the spandrels under the transom and the head.
  for (const top of [sill + h * 0.62 - 0.04, sill + h - 0.075]) for (let i = 0; i < n; i++) {
    const c = u - w / 2 + (w * (i + 0.5)) / n;
    b.run(pointed(c, top - 0.2, w / n - 0.08, 0.17, 4), 0.06, 0.03, 0.11);
  }
  b.add(kit.close, frameOf(F), BATH);
}

/**
 * Gull Britannia: (fronts, R-48) the Guildhall's walls after its list entry (1218299): two pairs of three-light windows
 * on each floor and the middle between them, a taller bay with one more at the left end; two weathered buttresses each
 * side of the middle breaking the string at the first floor; the large Tudor doorway up its steps, a plaque over it, and
 * over that two doorways to a balcony; a four-light window in the right-hand end; the wall that runs on west with its
 * own Tudor doorway. The buttresses stop under the garrison's banner and the balcony stands over it. Every size,
 * the spacing and the wall's length are estimates. Solid: the bay's roof, the buttresses, the steps, the balcony's floor.
 */
export function guildhallWalls(kit: Kit, ring0: readonly (readonly [number, number])[], base: number, eaves: number, ridge: number): void {
  const K = kit.thin;
  const ring = ccw(ring0);
  const fronts = ring.map((p, i) => new Front(p, ring[(i + 1) % ring.length]!));
  const byFacing = (deg: number) => {
    const off = (G: Front) => Math.abs((((Math.atan2(G.oe, G.on) * 180) / Math.PI - deg + 540) % 360) - 180);
    return fronts.reduce((best, F) => (off(F) < off(best) ? F : best));
  };
  const street = base + 0.6;
  const first = 7.55;
  // ---- The front.
  const F = byFacing(340);
  const L = F.length;
  const u = L / 2;
  F.box(K, u, base + 0.3, 0.04, L, 1.0, 0.08, BATH);
  F.box(K, u, 5.2, 0.05, L, 0.18, 0.1, BATH);
  // (The inner pair stand where the garrison's notices leave them the wall: at u - 6.1, u + 3.6 and u + 6.5.)
  for (const [x, w] of [[2.15, 1.8], [u - 9.1, 2.1], [u - 4.35, 1.8], [u + 5.07, 1.8], [u + 9.1, 2.1]] as const) {
    tudorWindow(K, F, x, street + 0.75, w, 2.25);
    tudorWindow(K, F, x, first, w, 2.05);
  }
  for (const [x, up] of [[u - 11.0, 4.72], [u - 7.3, 3.35], [u + 7.3, 3.35], [u + 11.4, 4.72]] as const) {
    // Two stages, each with its weathering; the inner two stop under the banner.
    const step = up - 1.75;
    F.box(kit, x, base, 0.42, 0.72, step, 0.84, RUBBLE);
    F.box(kit, x, base + step, 0.19, 0.66, 1.75, 0.38, RUBBLE);
    for (const [y, v0, v1, h] of [[base + step, 0.38, 0.88, 0.5], [base + up, 0.0, 0.42, 0.36]] as const) {
      const g = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(v1 - v0, 0), new THREE.Vector2(0, h)]);
      kit.add(new THREE.ExtrudeGeometry(g, { depth: 0.8, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.4, 0, 0), F.m(x, y, v0), BATH);
    }
    quoins(K, new Front(F.en(x - 0.36, 0.845), F.en(x + 0.36, 0.845)), 0, 1, base + 0.2, base + step - 0.05, BATH, 0.34, 0.2);
  }
  // The taller bay: its wall and its slope standing over the main roof's, coped at the step.
  const b = GUILDHALL_BAY;
  const back = byFacing(160);
  const deep = Math.abs(F.uv(...back.a)[1]);
  const slope = Math.atan2(ridge - eaves, deep / 2);
  F.box(kit, b.w / 2, eaves - 0.25, -0.3, b.w, b.up + 0.25, 0.66, RUBBLE);
  back.box(kit, back.length - b.w / 2, eaves - 0.25, -0.3, b.w, b.up + 0.25, 0.66, RUBBLE);
  for (const s of [0, 1]) {
    const len = deep / 2 / Math.cos(slope) + 0.25;
    const g = new THREE.BoxGeometry(b.w, b.up, len).translate(0, b.up / 2, -len / 2 + 0.25).rotateX(slope);
    kit.add(g, s ? back.m(back.length - b.w / 2, eaves, 0) : F.m(b.w / 2, eaves, 0), SLATE);
    const c = new THREE.BoxGeometry(0.34, b.up + 0.2, len).translate(0, (b.up + 0.2) / 2, -len / 2 + 0.25).rotateX(slope);
    kit.add(c, s ? back.m(back.length - b.w, eaves, 0) : F.m(b.w, eaves, 0), COPING);
  }
  // The doorway: a large four-centred arch in two orders at the head of its landing (kept behind the garrison's banner, 0.12 m out, which hangs over its head).
  const landing = street + 1.0;
  const dw = 2.4;
  const spring = landing + 1.7;
  const M = frameOf(F);
  sheet(K, M, [[u - dw / 2 - 0.5, landing], [u + dw / 2 + 0.5, landing], ...pointed(u, spring + 0.1, dw + 1.0, 1.0).reverse()], 0.03, BATH);
  sheet(K, M, [[u - dw / 2, landing], [u + dw / 2, landing], ...pointed(u, spring, dw, 0.72).reverse()], 0.06, 0x2b1d14);
  flat(K, F, u, landing, 0.07, 0.05, spring + 0.6 - landing, 0x120c08);
  F.box(K, u, 4.98, 0.05, dw + 1.3, 0.14, 0.1, BATH);
  if (K.close) {
    const o = new Bits();
    for (const s of [-1, 1]) o.box(u + s * (dw / 2 + 0.36) - 0.14, u + s * (dw / 2 + 0.36) + 0.14, landing, spring + 0.05, 0.02, 0.1).box(u + s * (dw / 2 + 0.1) - 0.1, u + s * (dw / 2 + 0.1) + 0.1, landing, spring, 0.02, 0.08);
    o.run(pointed(u, spring + 0.05, dw + 0.72, 0.92, 7), 0.28, 0.02, 0.1).run(pointed(u, spring, dw + 0.2, 0.78, 7), 0.2, 0.02, 0.08);
    o.add(K.close, M, BATH);
    for (const s of [-1, 1]) closeDoor(K.close, F, u + (s * dw) / 4, landing, dw / 2 - 0.04, 1.75, 0x2b1d14, { v: 0.06, cols: 2, rows: [[0.05, 0.3], [0.36, 0.62], [0.68, 0.97]], hinge: s === -1 ? 1 : -1 });
  }
  // Over it two doorways to the balcony, and the balcony's floor, brackets and railing.
  const by = first - 0.12;
  for (const s of [-1, 1]) mullioned(K, F, u + s * 0.95, by + 0.06, 1.25, 2.1, { n: 2, transom: 0.74, hex: BATH, surround: [0.2, BATH], glass: LEADED });
  F.box(K, u, by + 2.42, 0.09, 4.0, 0.13, 0.18, BATH);
  F.box(kit, u, by - 0.12, 0.45, 4.4, 0.16, 0.9, BATH);
  railing(K, F, u - 2.1, u + 2.1, by + 0.04, 0.82, 0.92, IRON, { pitch: 0.16, post: 1.05, cap: true });
  for (const s of [-1, 1]) {
    F.box(K, u + s * 2.1, by + 0.9, 0.42, 0.06, 0.06, 0.84, IRON);
    for (let v = 0.16; v < 0.8; v += 0.16) F.box(K, u + s * 2.1, by + 0.04, v, 0.03, 0.88, 0.03, IRON);
  }
  // The landing, its steps down both sides along the wall, and their railings.
  const lw = 3.4;
  const ld = 1.8;
  F.box(kit, u, base, ld / 2, lw, landing - base, ld, TREAD);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    const top = landing - (k + 1) * 0.2;
    F.box(kit, u + s * (lw / 2 + 0.2 + k * 0.4), base, 0.65, 0.4, top - base, 1.3, TREAD);
    F.box(K, u + s * (lw / 2 + 0.2 + k * 0.4), top - 0.2, 1.27, 0.04, 1.15, 0.04, IRON);
  }
  railing(K, F, u - lw / 2, u + lw / 2, landing, ld - 0.05, 0.95, IRON, { pitch: 0.17, post: 0.85, cap: true });
  for (const s of [-1, 1]) K.add(new THREE.BoxGeometry(2.24, 0.06, 0.06).rotateZ(-s * Math.atan2(1.0, 2.0)).translate(s * (lw / 2 + 1.0), landing + 0.45, 1.27), F.m(u, 0, 0), IRON);
  for (const x of [b.w + 0.16, L - 0.3]) downpipe(K, F, x, base + 0.7, eaves - 0.05, IRON);
  gutter(K, F, b.w + 0.2, u - 3.6, eaves - 0.05, 0.05, IRON);
  gutter(K, F, u + 3.6, L - 0.2, eaves - 0.05, 0.05, IRON);
  // ---- The back, plainer; and the four-light window in the right-hand end.
  back.box(K, L / 2, base + 0.3, 0.04, L, 1.0, 0.08, BATH);
  for (let k = 0; k < 5; k++) for (const [sill, h] of [[street + 0.75, 2.25], [first, 2.05]] as const) tudorWindow(K, back, ((k + 0.5) / 5) * L, sill, 1.9, h);
  const W = byFacing(250);
  tudorWindow(K, W, W.length / 2, first - 0.2, 3.0, 2.6, 4);
  // ---- The wall that runs on west from the right-hand corner: a skin over the front of the building that stands there.
  const wall = new Front(F.en(L, 0), F.en(L + 8.2, 0));
  K.surface = 1;
  flat(K, wall, 4.1, base - 0.6, 0.07, 8.2, 3.9, RUBBLE);
  K.surface = 0;
  wall.box(K, 4.1, base + 3.3, 0.06, 8.3, 0.14, 0.24, COPING);
  const wm = frameOf(wall);
  sheet(K, wm, [[2.0, base + 0.1], [3.9, base + 0.1], ...pointed(2.95, base + 2.1, 1.9, 0.62).reverse()], 0.085, BATH);
  sheet(K, wm, [[2.3, base + 0.1], [3.6, base + 0.1], ...pointed(2.95, base + 2.05, 1.3, 0.42).reverse()], 0.1, 0x2b1d14);
  if (K.close) {
    const o = new Bits().box(2.0, 2.3, base + 0.1, base + 2.05, 0.05, 0.2).box(3.6, 3.9, base + 0.1, base + 2.05, 0.05, 0.2).run(pointed(2.95, base + 2.07, 1.6, 0.52, 6), 0.3, 0.05, 0.2);
    o.add(K.close, wm, BATH);
    closeDoor(K.close, wall, 2.95, base + 0.1, 1.24, 2.0, 0x2b1d14, { v: 0.1, cols: 4, rows: [[0.03, 0.97]] });
  }
}

/** A coped gable on a front: stones up both rakes from the eaves to the apex, kneelers at the feet, a finial. */
function coping(kit: Kit, F: Front, u: number, eaves: number, w: number, rise: number, v: number): void {
  const ang = Math.atan2(rise, w / 2);
  const len = Math.hypot(w / 2, rise) + 0.25;
  for (const s of [-1, 1]) {
    const cu = u + (s * w) / 4;
    const cy = eaves + rise / 2 + 0.08;
    F.box(kit, cu, cy - 0.17, v - 0.25, len, 0.34, 0.62, COPING, new THREE.Euler(0, 0, -s * ang));
    // The shaped kneeler at the foot.
    F.box(kit, u + s * (w / 2 - 0.15), eaves - 0.35, v - 0.25, 0.8, 0.55, 0.66, BATH);
    F.box(kit, u + s * (w / 2 - 0.05), eaves + 0.2, v - 0.25, 0.55, 0.3, 0.6, BATH);
  }
  F.box(kit, u, eaves + rise + 0.05, v - 0.25, 0.42, 0.45, 0.42, BATH);
  F.box(kit.thin, u, eaves + rise + 0.5, v - 0.25, 0.18, 0.55, 0.18, BATH);
}
