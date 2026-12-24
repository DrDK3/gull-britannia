/**
 * (craft3; review 10, B-20) The insides of Kingswear's trains as seen from inside them or from the platform beside: a
 * carriage's sprung seats, racks, lamps, window frames, cord and notices; a driver's cab with its glass out, its desk,
 * its seats and its handles; the inner face of a door's leaf.
 *
 * All of it is drawn near to only (trainsView.ts swaps a kind's geometry within TRAIN_NEAR_M) and is no part of
 * `stockGeometry`, which is what moverShapes.json is measured from. The seats, walls and doorways are the game's plan
 * (src/gull/game/carriage.ts): a cushion's roll or a rack stands on them by a hand and moves nothing solid.
 * Frame as trainModels.ts: x across, y up from the rail's top, distances along from the nose.
 */
import * as THREE from 'three';
import { mergeParts, type Kit, type Part } from '../../render/period/geom';
import { CAR, CARS, carSeats, type CarKind } from '../game/carriage';

/** How near (m, on the plan) a vehicle's middle must be for the trains to be drawn with their insides. */
export const TRAIN_NEAR_M = 45;

const WOOD = 0x6b4226;
const WOOD_PALE = 0x9a6b3e;
const BRASS = 0xb0924f;
const ALLOY = 0xb9bcbd;
const LEATHER = 0x5a3a22;
const CREAM = 0xe9e2cb;
const INK = 0x2a2a2a;
const DARK = 0x1d1b1a;
const RED = 0xa8261c;

export interface Moquette { base: number; stripe: number; roll: number }
export const MOQUETTE: Readonly<Record<'green' | 'red', Moquette>> = {
  green: { base: 0x35503c, stripe: 0x6d8a5c, roll: 0x2a4030 },
  red: { base: 0x6d2b2c, stripe: 0xa9743f, roll: 0x541f22 },
};

const inner = CAR.width / 2 - CAR.wall;

/** A flat sheet facing along the vehicle (`to` 1: towards the tail), up (0) or across (±2: towards ±x). */
function sheet(k: Kit, w: number, h: number, x: number, y: number, zn: number, to: 1 | -1 | 0 | 2 | -2, colour: number): void {
  const g = new THREE.PlaneGeometry(w, h);
  if (to === -1) g.rotateY(Math.PI);
  else if (to === 0) g.rotateX(-Math.PI / 2);
  else if (to === 2) g.rotateY(Math.PI / 2);
  else if (to === -2) g.rotateY(-Math.PI / 2);
  k.add('seat', g.translate(x, y, k.z(zn)), colour);
}

/** A round bar between two places (x, y, distance from the nose). */
function bar(k: Kit, a: readonly [number, number, number], b: readonly [number, number, number], r: number, colour: number, seg = 5): void {
  const p = new THREE.Vector3(a[0], a[1], k.z(a[2]));
  const q = new THREE.Vector3(b[0], b[1], k.z(b[2]));
  const m = new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()), new THREE.Vector3(1, 1, 1));
  k.add('chrome', new THREE.CylinderGeometry(r, r, p.distanceTo(q), seg, 1, true).applyMatrix4(m), colour);
}

/** One place of `carSeats`: two cushions back to back, sprung and piped, with a timber end and a grab handle. */
function seat(k: Kit, q: { zn: number; deep: number; x0: number; x1: number }, m: Moquette): void {
  const x = (q.x0 + q.x1) / 2;
  const w = q.x1 - q.x0;
  const half = q.deep + CAR.backThick / 2;
  const gang = Math.abs(q.x0) < Math.abs(q.x1) ? q.x0 : q.x1;
  const s = Math.sign(gang);
  for (const d of [-1, 1] as const) {
    const front = q.zn + d * half;
    // The cushion: a bellied top in two places with a welt between them, its front edge rolled over.
    for (const e of [-1, 1]) {
      const cx = x + (e * w) / 4;
      const cw = w / 2 - 0.02;
      const g = new THREE.PlaneGeometry(cw, q.deep - 0.03, 2, 2).rotateX(-Math.PI / 2);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.01 && Math.abs(p.getZ(i)) < 0.01) p.setY(i, 0.035);
      g.computeVertexNormals();
      k.add('seat', g.translate(cx, CAR.seat + 0.014, k.z(q.zn + d * (CAR.backThick / 2 + q.deep / 2))), m.base);
      // Two tones: a pair of stripes down the cushion and up the back.
      for (const u of [-0.24, 0.24]) {
        sheet(k, 0.045, q.deep - 0.06, cx + u * cw, CAR.seat + 0.024, q.zn + d * (CAR.backThick / 2 + q.deep / 2), 0, m.stripe);
        sheet(k, 0.045, 0.36, cx + u * cw, CAR.seat + 0.24, q.zn + d * (CAR.backThick / 2 + 0.026), d, m.stripe);
      }
      // The back's pad, standing off its board.
      k.box('seat', cw, 0.4, 0.024, cx, CAR.seat + 0.23, q.zn + d * (CAR.backThick / 2 + 0.012), m.base);
      // A white cloth over the roll at each head.
      k.box('white', cw * 0.62, 0.13, 0.012, cx, CAR.back - 0.035, q.zn + d * (CAR.backThick / 2 + 0.034), 0xe4dfd0);
    }
    k.add('seat', new THREE.CylinderGeometry(0.045, 0.045, w - 0.01, 6).rotateZ(Math.PI / 2).translate(x, CAR.seat - 0.025, k.z(front)), m.roll);
    // Under the cushion the bearer is in shadow, on a kick board.
    sheet(k, w - 0.06, 0.26, x, CAR.floor + 0.17, front + d * 0.004, d, DARK);
    k.box('wood', w - 0.02, 0.05, 0.02, x, CAR.floor + 0.035, front + d * 0.006, WOOD);
  }
  // The headroll over the back, both sides in one.
  k.add('seat', new THREE.CylinderGeometry(0.075, 0.075, w, 8).rotateZ(Math.PI / 2).translate(x, CAR.back - 0.01, k.z(q.zn)), m.roll);
  // The timber end by the gangway, with its arm, and the handle on its corner.
  const ex = gang + s * 0.012;
  k.box('wood', 0.024, CAR.seat - CAR.floor + 0.02, 2 * half + 0.02, ex, (CAR.floor + CAR.seat) / 2 + 0.01, q.zn, WOOD);
  k.box('wood', 0.03, CAR.back - CAR.seat + 0.06, 0.2, ex, (CAR.seat + CAR.back) / 2, q.zn, WOOD);
  for (const d of [-1, 1]) k.box('wood', 0.05, 0.03, q.deep - 0.03, ex, CAR.seat + 0.22, q.zn + d * (0.1 + (q.deep - 0.03) / 2 - 0.02), WOOD_PALE);
  for (const d of [-1, 1]) k.box('wood', 0.03, 0.21, 0.035, ex, CAR.seat + 0.11, q.zn + d * (half - 0.05), WOOD_PALE);
  bar(k, [ex, CAR.back + 0.13, q.zn - 0.07], [ex, CAR.back + 0.13, q.zn + 0.07], 0.016, ALLOY);
  for (const d of [-0.07, 0.07]) bar(k, [ex, CAR.back - 0.02, q.zn + d], [ex, CAR.back + 0.14, q.zn + d], 0.016, ALLOY);
}

/** A net luggage rack along a side between two places, over the windows. */
function rack(k: Kit, s: number, z0: number, z1: number): void {
  const y = 2.98;
  const out = inner - 0.34;
  const l = z1 - z0;
  const n = Math.max(1, Math.round(l / 0.75));
  bar(k, [s * out, y + 0.03, z0], [s * out, y + 0.03, z1], 0.018, ALLOY);
  bar(k, [s * (out + 0.02), y + 0.11, z0], [s * (out + 0.02), y + 0.11, z1], 0.012, ALLOY, 4);
  for (const u of [0.1, 0.18, 0.26]) bar(k, [s * (out + u), y + 0.01, z0], [s * (out + u), y + 0.01, z1], 0.007, 0xc9b98f, 3);
  for (let i = 0; i <= n; i++) {
    const z = z0 + (l * i) / n;
    bar(k, [s * (inner - 0.005), y - 0.14, z], [s * out, y + 0.03, z], 0.014, ALLOY, 4);
    bar(k, [s * out, y + 0.02, z], [s * (out + 0.02), y + 0.12, z], 0.012, ALLOY, 4);
    bar(k, [s * out, y + 0.01, z], [s * (inner - 0.005), y + 0.01, z], 0.012, ALLOY, 4);
  }
}

/** A lamp under a shade on the ceiling: a brass rose, an opal bowl, a rim. */
function lamp(k: Kit, zn: number): void {
  const y = CAR.ceiling;
  k.cyl('chrome', 0.055, 0.055, 0.04, 'y', 0, y - 0.03, zn, 7, BRASS);
  k.add('white', new THREE.CylinderGeometry(0.05, 0.17, 0.09, 10, 1, true).translate(0, y - 0.09, k.z(zn)), 0xf3ead0);
  k.add('light', new THREE.SphereGeometry(0.15, 10, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.45, 1).translate(0, y - 0.135, k.z(zn)), 0xfff3cf);
  k.add('chrome', new THREE.TorusGeometry(0.16, 0.012, 4, 12).rotateX(Math.PI / 2).translate(0, y - 0.135, k.z(zn)), BRASS);
}

/** A window's frame inside: sill, head, sides, the top light's bar with its catch and strap. */
function windowFrame(k: Kit, zn: number, w: number, y0: number, y1: number, barY: number): void {
  const x = inner - 0.025;
  const t = 0.045;
  k.pair('wood', 0.05, 0.05, w + 2 * t, x, y0 - 0.02, zn, WOOD);
  k.pair('wood', 0.09, 0.022, w + 2 * t, x - 0.02, y0 + 0.012, zn, WOOD_PALE);
  k.pair('wood', 0.04, t, w + 2 * t, x + 0.005, y1 + t / 2, zn, WOOD);
  for (const d of [-1, 1]) k.pair('wood', 0.04, y1 - y0, t, x + 0.005, (y0 + y1) / 2, zn + d * (w / 2 + t / 2 - 0.003), WOOD);
  k.pair('chrome', 0.045, 0.03, w, x + 0.02, barY, zn, ALLOY);
  for (const s of [-1, 1]) {
    k.box('chrome', 0.03, 0.05, 0.09, s * (x - 0.01), barY + 0.03, zn, BRASS);
    bar(k, [s * (x - 0.02), barY + 0.02, zn], [s * (x - 0.02), barY - 0.13, zn], 0.01, LEATHER, 4);
    // Outside, an alloy surround (flat on the body, inside its measured face by the glass's own 4 mm).
    for (const y of [y0 - 0.015, y1 + 0.015]) k.box('chrome', 0.012, 0.03, w + 0.06, s * (CAR.width / 2 + 0.002), y, zn, ALLOY);
    for (const d of [-1, 1]) k.box('chrome', 0.012, y1 - y0, 0.03, s * (CAR.width / 2 + 0.002), (y0 + y1) / 2, zn + d * (w / 2 + 0.015), ALLOY);
  }
}

/** A framed notice or picture on a face: `to` as `sheet`'s. Lines of type are bars: nothing to read, no name. */
function notice(k: Kit, x: number, y: number, zn: number, to: 1 | -1 | 2 | -2, kind: 'rules' | 'view' | 'cord'): void {
  const [w, h] = kind === 'view' ? [0.46, 0.26] : kind === 'cord' ? [0.3, 0.08] : [0.24, 0.32];
  const across = Math.abs(to) === 2;
  const n = Math.sign(to);
  const at = (d: number): [number, number] => (across ? [x + n * d, zn] : [x, zn + n * d]);
  const [fx, fz] = at(0.012);
  k.box('wood', across ? 0.022 : w + 0.04, h + 0.04, across ? w + 0.04 : 0.022, fx, y, fz, WOOD);
  const [px, pz] = at(0.025);
  sheet(k, w, h, px, y, pz, to, kind === 'cord' ? 0xeae4d0 : CREAM);
  const strip = (sw: number, sh: number, off: number, dy: number, c: number) => {
    const [qx, qz] = at(0.028);
    // `off` runs to the reader's right.
    if (across) sheet(k, sw, sh, qx, y + dy, qz - n * off, to, c);
    else sheet(k, sw, sh, qx + n * off, y + dy, qz, to, c);
  };
  if (kind === 'view') {
    strip(0.42, 0.1, 0, 0.06, 0xa9c4cf);
    strip(0.42, 0.06, 0, -0.02, 0x5f7f52);
    strip(0.2, 0.04, -0.11, 0.025, 0x7f9a6a);
    strip(0.42, 0.055, 0, -0.077, 0x4a6f86);
  } else if (kind === 'cord') strip(0.24, 0.025, 0, 0, RED);
  else {
    strip(0.16, 0.03, 0, 0.115, RED);
    for (let i = 0; i < 6; i++) strip(i === 5 ? 0.1 : 0.19, 0.012, i === 5 ? -0.045 : 0, 0.065 - i * 0.034, INK);
  }
}

/** Everything of a saloon by its plan. */
export function fitCarriage(k: Kit, kind: CarKind, m: Moquette, win: { y0: number; y1: number; bar: number }): void {
  const p = CARS[kind];
  for (const q of carSeats(kind)) seat(k, q, m);
  for (const [z, w] of p.windows) windowFrame(k, z, w, win.y0, win.y1, win.bar);
  // Racks between the doorways, the cord's tube along each side over them, a red pull at each door.
  let a = p.from;
  const runs: [number, number][] = [];
  for (const d of [...p.doors, NaN]) {
    const b = Number.isNaN(d) ? p.to : d - CAR.door / 2;
    if (b - a > 0.7) runs.push([a + 0.06, b - 0.06]);
    a = d + CAR.door / 2;
  }
  for (const s of [-1, 1]) {
    for (const [z0, z1] of runs) rack(k, s, z0, z1);
    k.box('chrome', 0.03, 0.03, p.to - p.from - 0.02, s * (inner - 0.03), 3.33, (p.from + p.to) / 2, 0xc9c2ac);
    for (const d of p.doors) {
      k.box('chrome', 0.05, 0.07, 0.34, s * (inner - 0.04), 3.33, d, BRASS);
      for (let i = -2; i <= 2; i++) k.box('chrome', 0.014, i % 2 ? 0.02 : 0.034, 0.045, s * (inner - 0.07), 3.33, d + i * 0.055, RED);
      // The doorway's timber, a grab handle each side of it, an alloy tread.
      for (const e of [-1, 1]) {
        k.box('wood', 0.03, CAR.doorHead - CAR.floor, 0.05, s * (inner - 0.015), (CAR.floor + CAR.doorHead) / 2, d + e * (CAR.door / 2 + 0.021), WOOD);
        const hz = d + e * (CAR.door / 2 + 0.03);
        bar(k, [s * (inner - 0.075), 1.95, hz], [s * (inner - 0.075), 2.45, hz], 0.014, ALLOY);
        for (const y of [1.96, 2.44]) bar(k, [s * (inner - 0.08), y, hz], [s * (inner - 0.02), y, hz], 0.012, ALLOY, 4);
      }
      k.box('wood', 0.03, 0.05, CAR.door + 0.1, s * (inner - 0.015), CAR.doorHead + 0.025, d, WOOD);
      k.box('chrome', 0.1, 0.02, CAR.door - 0.04, s * (inner + 0.01), CAR.floor + 0.014, d, ALLOY);
      for (const u of [-0.03, 0, 0.03]) k.box('black', 0.008, 0.006, CAR.door - 0.08, s * (inner + 0.01) + u, CAR.floor + 0.026, d, DARK);
    }
  }
  // Lamps down the middle; the floor's paler border strips and a strip of linoleum down the gangway.
  const len = p.to - p.from;
  const n = Math.max(3, Math.round(len / 2.4));
  for (let i = 0; i < n; i++) lamp(k, p.from + (len * (i + 0.5)) / n);
  sheet(k, CAR.aisle - 0.1, len - 0.1, 0, CAR.floor + 0.016, (p.from + p.to) / 2, 0, 0x55483a);
  for (const x of [-1, 1]) sheet(k, 0.03, len - 0.1, x * (CAR.aisle / 2 - 0.08), CAR.floor + 0.018, (p.from + p.to) / 2, 0, 0x9a8a6a);
  for (const x of [-0.28, 0.28]) k.box('white', 0.04, 0.02, len - 0.02, x, CAR.ceiling - 0.02, (p.from + p.to) / 2, 0xcfc8b2);
  // The ends: a dado and its rail, two notices, a view, a shut door through to the next.
  for (const [z, to] of [[p.from + 0.012, 1], [p.to - 0.012, -1]] as const) {
    k.box('wood', 2 * inner, 0.7, 0.014, 0, CAR.floor + 0.35, z, 0x8a6a48);
    k.box('wood', 2 * inner, 0.05, 0.035, 0, CAR.floor + 0.72, z + to * 0.01, WOOD);
    k.box('wood', 0.8, 2.0, 0.03, 0, CAR.floor + 1.0, z + to * 0.012, WOOD_PALE);
    k.box('wood', 0.66, 0.62, 0.012, 0, CAR.floor + 0.42, z + to * 0.032, 0x86592f);
    k.box('glass', 0.52, 0.66, 0.012, 0, CAR.floor + 1.42, z + to * 0.03, 0x2d3a42);
    for (const x of [-0.29, 0.29]) k.box('wood', 0.05, 0.76, 0.02, x, CAR.floor + 1.42, z + to * 0.036, WOOD);
    k.box('chrome', 0.03, 0.16, 0.05, 0.33, CAR.floor + 0.98, z + to * 0.05, BRASS);
    notice(k, -0.86, 2.55, z, to, 'rules');
    notice(k, 0.86, 2.55, z, to, 'view');
  }
  // Between windows, over the seats' backs: a view one side, the cord's warning by each doorway's head.
  for (const d of p.doors) for (const s of [-1, 1] as const) notice(k, s * (inner - 0.002), 3.275 - 0.1, d + s * (CAR.door / 2 + 0.24), (-s * 2) as 2 | -2, 'cord');
}

export interface CabFit {
  /** The cab end's nose and which way the vehicle runs from it (1: towards the tail). */
  zn: number;
  dir: 1 | -1;
  /** The floor, the desk's top, the ceiling. */
  floor: number;
  desk: number;
  top: number;
  /** From the nose: the desk's front edge, the bulkhead behind the crew. */
  near: number;
  back: number;
  /** Where the ceiling begins, clear of the rake. */
  roof: number;
  /** Half the inside's breadth. */
  half: number;
  /** Its side windows: middle from the nose, length, bottom and top. */
  side: readonly [number, number, number, number];
}

/** A driver's cab with its glass out: bulkhead, desk with its dials, handles, two seats, and the windows' frames. */
export function fitCab(k: Kit, c: CabFit): void {
  const z = (d: number) => c.zn + c.dir * d;
  const aft = c.dir;
  const fore = -c.dir as 1 | -1;
  const w = 2 * c.half - 0.01;
  const mid = (c.near + c.back) / 2;
  const l = c.back - c.near;
  k.box('cream', w, 0.02, l, 0, c.floor + 0.01, z(mid), 0x3a3430);
  k.box('cream', w, 0.02, c.back - c.roof, 0, c.top - 0.01, z((c.back + c.roof) / 2), CREAM);
  k.box('cream', w, c.top - c.floor, 0.02, 0, (c.top + c.floor) / 2, z(c.back - 0.01), 0x8fa58c);
  k.box('cream', w, 0.05, 0.03, 0, c.floor + 0.95, z(c.back - 0.025), 0x4f6652);
  k.box('wood', 0.62, 1.55, 0.03, 0, c.floor + 0.78, z(c.back - 0.03), 0x7d957b);
  k.box('chrome', 0.04, 0.04, 0.07, 0.24, c.floor + 0.8, z(c.back - 0.06), BRASS);
  for (const s of [-1, 1]) {
    // The cab's side: its window's frame and the grab rail of the droplight.
    const [sz, sl, y0, y1] = c.side;
    for (const y of [y0 - 0.02, y1 + 0.02]) k.box('chrome', CAR.wall + 0.02, 0.035, sl + 0.07, s * (c.half + CAR.wall / 2), y, z(sz), ALLOY);
    for (const d of [-1, 1]) k.box('chrome', CAR.wall + 0.02, y1 - y0, 0.035, s * (c.half + CAR.wall / 2), (y0 + y1) / 2, z(sz + d * (sl / 2 + 0.018)), ALLOY);
    k.box('chrome', 0.03, y1 - y0, 0.025, s * (c.half + CAR.wall / 2), (y0 + y1) / 2, z(sz), ALLOY);
  }
  // The desk across the front: a sloped top, a coaming, a panel of dials before the driver (the left side).
  k.box('black', w, c.desk - c.floor, 0.3, 0, (c.desk + c.floor) / 2, z(c.near + 0.15), 0x4f6652);
  k.box('black', w, 0.03, 0.38, 0, c.desk + 0.01, z(c.near + 0.17), 0x2a2d2c);
  k.box('black', w, 0.09, 0.05, 0, c.desk + 0.04, z(c.near + 0.03), 0x1f2120);
  // The driver's side: his left as he looks out, whichever end.
  const drv = c.dir > 0 ? -0.66 : 0.66;
  k.box('black', 0.7, 0.17, 0.1, drv, c.desk + 0.09, z(c.near + 0.1), 0x232625);
  for (let i = 0; i < 4; i++) {
    const x = drv + (i - 1.5) * 0.16;
    k.add('white', new THREE.CircleGeometry(0.055, 10).rotateY(aft > 0 ? 0 : Math.PI).translate(x, c.desk + 0.095, k.z(z(c.near + 0.154))), 0xf0ead6);
    k.add('chrome', new THREE.TorusGeometry(0.058, 0.009, 4, 10).translate(x, c.desk + 0.095, k.z(z(c.near + 0.154))), BRASS);
    k.box('black', 0.009, 0.05, 0.004, x + 0.012, c.desk + 0.11, z(c.near + 0.159), i === 2 ? RED : INK);
  }
  // The regulator: a quadrant with a long handle and a black ball; the brake's brass handle on its pillar; the hooter's.
  const rx = drv - Math.sign(drv) * -0.24;
  k.cyl('chrome', 0.075, 0.09, 0.05, 'y', rx, c.desk + 0.045, z(c.near + 0.27), 9, ALLOY);
  bar(k, [rx, c.desk + 0.06, z(c.near + 0.27)], [rx + 0.04, c.desk + 0.2, z(c.near + 0.4)], 0.016, ALLOY);
  k.sphere('black', 0.036, 1, 1, 1, rx + 0.042, c.desk + 0.21, z(c.near + 0.41), 7, DARK);
  const bx = drv + Math.sign(drv) * -0.24;
  k.cyl('chrome', 0.035, 0.05, 0.16, 'y', bx, c.desk + 0.09, z(c.near + 0.28), 7, BRASS);
  bar(k, [bx, c.desk + 0.17, z(c.near + 0.28)], [bx - 0.03, c.desk + 0.18, z(c.near + 0.45)], 0.015, BRASS);
  k.sphere('wood', 0.03, 1, 1, 1.4, bx - 0.03, c.desk + 0.18, z(c.near + 0.45), 6, WOOD);
  k.box('chrome', 0.05, 0.03, 0.09, 0, c.desk + 0.04, z(c.near + 0.26), RED);
  // The second man's side: a flask, a folded paper, a tea mug.
  k.cyl('black', 0.045, 0.045, 0.2, 'y', -drv - 0.15, c.desk + 0.125, z(c.near + 0.2), 8, 0x7a2424);
  k.cyl('white', 0.04, 0.036, 0.085, 'y', -drv + 0.05, c.desk + 0.068, z(c.near + 0.24), 8, 0xece8de);
  k.box('white', 0.26, 0.016, 0.18, -drv + 0.24, c.desk + 0.034, z(c.near + 0.2), 0xd8d2bf);
  // Two seats on pillars, padded, with backs.
  for (const x of [drv, -drv]) {
    const sz = c.near + 0.92;
    const top = c.floor + 0.62;
    k.cyl('black', 0.05, 0.11, top - c.floor - 0.05, 'y', x, (top + c.floor) / 2 - 0.03, z(sz), 7, DARK);
    k.box('seat', 0.46, 0.09, 0.42, x, top, z(sz), 0x3a2a22);
    k.box('seat', 0.4, 0.03, 0.36, x, top + 0.055, z(sz), 0x4b382c);
    k.box('seat', 0.44, 0.46, 0.07, x, top + 0.34, z(sz + 0.21), 0x3a2a22);
    for (const e of [-1, 1]) k.box('seat', 0.04, 0.04, 0.34, x + e * 0.24, top + 0.2, z(sz + 0.02), DARK);
    for (const e of [-1, 1]) k.box('chrome', 0.025, 0.2, 0.025, x + e * 0.24, top + 0.1, z(sz - 0.12), ALLOY);
  }
  // A lamp on the ceiling, a handbrake's wheel on the bulkhead, a coat on its hook.
  k.add('light', new THREE.SphereGeometry(0.1, 8, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.5, 1).translate(0, c.top - 0.02, k.z(z(mid))), 0xfff3cf);
  k.add('chrome', new THREE.TorusGeometry(0.17, 0.016, 4, 12).translate(-drv, c.floor + 1.05, k.z(z(c.back - 0.12))), 0x9a2a20);
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) k.add('chrome', new THREE.BoxGeometry(0.33, 0.018, 0.018).rotateZ(a).translate(-drv, c.floor + 1.05, k.z(z(c.back - 0.12))), 0x9a2a20);
  k.cyl('chrome', 0.025, 0.025, 0.12, 'z', -drv, c.floor + 1.05, z(c.back - 0.07), 6, ALLOY);
  k.box('canvas', 0.3, 0.75, 0.09, drv, c.floor + 1.1, z(c.back - 0.07), 0x2b3346);
  sheet(k, 0.3, 0.75, drv, c.floor + 1.1, z(c.back - 0.116), fore, 0x343d52);
}

/** The panes' frames of a raked windscreen: from (d0, y0) to (d1, y1) from the nose, posts at each x, `colour` the body's. */
export function screenFrames(k: Kit, zn: number, dir: 1 | -1, a: readonly [number, number], b: readonly [number, number], posts: readonly (readonly [number, number])[], panes: readonly (readonly [number, number])[], colour: number): void {
  const z = (d: number) => zn + dir * d;
  const tilt = Math.atan2(dir * (b[0] - a[0]), b[1] - a[1]);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const at = (f: number, off = 0): [number, number] => [a[0] + (b[0] - a[0]) * f + off, a[1] + (b[1] - a[1]) * f];
  const lay = (role: 'body' | 'chrome' | 'black', w: number, h: number, t: number, x: number, f: number, off: number, c: number, turn = 0) => {
    const [d, y] = at(f, off);
    k.add(role, new THREE.BoxGeometry(w, h, t).rotateZ(turn).rotateX(tilt).translate(x, y, k.z(z(d))), c);
  };
  for (const [x, w] of posts) lay('body', w, len + 0.02, 0.07, x, 0.5, 0.035, colour);
  for (const [x, w] of panes) {
    for (const s of [-1, 1]) lay('chrome', 0.026, len, 0.05, x + s * (w / 2 - 0.013), 0.5, 0.02, ALLOY);
    lay('chrome', w, 0.03, 0.05, x, 0.02, 0.02, ALLOY);
    lay('chrome', w, 0.03, 0.05, x, 0.98, 0.02, ALLOY);
    // The wiper, parked across the pane, its arm from the head.
    lay('black', 0.016, len * 0.72, 0.014, x + 0.06, 0.6, -0.014, DARK, 0.35);
  }
}

let leaf: THREE.BufferGeometry | undefined;
/**
 * The inner face of a door's leaf, centred on the leaf's middle and facing −x: a moulded panel, the droplight's frame
 * and its leather strap with holes, the handle and its plate. One for every livery: inside, all are painted panelling.
 */
export function leafInnerGeometry(leafThick: number): THREE.BufferGeometry {
  if (leaf) return leaf;
  const parts: Part[] = [];
  const w = CAR.door / 2 - 0.03;
  const box = (role: Part['role'], t: number, h: number, l: number, out: number, y: number, z: number, colour: number) =>
    parts.push({ role, colour, geo: new THREE.BoxGeometry(t, h, l).translate(-(leafThick / 2 + out), y, z) });
  // Panelling round the droplight, not over it.
  box('cream', 0.012, 0.8, w, 0.006, CAR.floor + 0.42, 0, 0xd9cfb4);
  box('cream', 0.012, CAR.doorHead - 2.84, w, 0.006, (CAR.doorHead + 2.84) / 2, 0, 0xd9cfb4);
  for (const s of [-1, 1]) {
    box('wood', 0.03, 0.8, 0.045, 0.016, 2.45, s * (w / 2 - 0.045), WOOD);
    box('wood', 0.018, 0.56, 0.02, 0.018, CAR.floor + 0.42, s * 0.2, 0xb8ac8c);
  }
  for (const y of [2.075, 2.83]) box('wood', 0.034, 0.05, w, 0.018, y, 0, WOOD);
  for (const y of [CAR.floor + 0.15, CAR.floor + 0.69]) box('wood', 0.018, 0.02, 0.42, 0.018, y, 0, 0xb8ac8c);
  box('chrome', 0.014, 0.12, w - 0.02, 0.012, CAR.floor + 0.07, 0, ALLOY);
  // The strap from the droplight over its stud, five holes punched in it.
  box('canvas', 0.014, 0.42, 0.055, 0.04, 1.9, 0, LEATHER);
  for (let i = 0; i < 5; i++) box('black', 0.004, 0.014, 0.014, 0.049, 1.75 + i * 0.065, 0, DARK);
  box('chrome', 0.03, 0.022, 0.022, 0.055, 1.945, 0, BRASS);
  // The handle and its plate (at both edges, so that one geometry serves either leaf of a pair).
  for (const s of [-1, 1]) {
    box('chrome', 0.012, 0.15, 0.055, 0.016, 1.93, s * (w / 2 - 0.05), BRASS);
    box('chrome', 0.03, 0.028, 0.12, 0.045, 1.95, s * (w / 2 - 0.085), BRASS);
  }
  leaf = mergeParts(parts, true);
  return leaf;
}
