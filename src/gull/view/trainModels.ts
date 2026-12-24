/**
 * Round "trains": British Rail's stock on the Kingswear branch in June 1967 (docs/1967/kingswear-trains.md), built as
 * the street's vehicles are (src/render/period/geom.ts Kit), generic to each type: a three-car suburban unit's cars in
 * multiple-unit green with small yellow warning panels, a diesel-hydraulic of the Western Region's kind in maroon,
 * Mark 1 coaches in maroon and in blue and grey, a full brake (the parcels van) in maroon. No maker's plate, no number
 * that names a real engine, no double arrow (CLAUDE.md rule 3): plain lining and a headcode of blank blocks.
 *
 * Frame (as every vehicle): x across, y up from the rail top, z along with the nose (cab, or the end that leads into
 * Kingswear) at −z, centred on the vehicle's middle. Sizes: each class's published figures as generally quoted (E).
 *
 * Every window is a "paint" part (`aPaint` 1): the trains' material (trainsView.ts) shows it as dark glass by day and
 * lit from inside after dark.
 */
import * as THREE from 'three';
import { Kit, mergeParts, polyShape } from '../../render/period/geom';
import type { StockKind } from '../game/trains';
import { STOCK } from '../game/trains';
import { CAR, CARS, carSeats, type CarKind } from '../game/carriage';
import { MOQUETTE, fitCab, fitCarriage, screenFrames } from './trainInside';

/** Liveries (sRGB hex, E: as period colour photographs read). */
export const LIVERY = {
  muGreen: 0x2d5a3b,
  maroon: 0x5e1f24,
  railBlue: 0x24425f,
  pearlGrey: 0xc4c4bc,
  warningYellow: 0xe5c22e,
  roof: 0x5a5c5c,
  under: 0x1e1e1e,
  bogie: 0x262626,
  // (O-46) Inside a carriage: painted panelling, the floor's lino, the seats' moquette, daylight in a window.
  panel: 0xd9cfb4,
  ceiling: 0xe4dfd0,
  lino: 0x6a5a48,
  moquetteGreen: 0x35503c,
  moquetteRed: 0x6d2b2c,
  daylight: 0xcbdbe2,
  lining: 0xc8a650,
  black: 0x161616,
  buffer: 0x8a8d90,
  white: 0xece8de,
  red: 0xb01f1a,
} as const;

const W = 2.82;
/** The body's side outline as a closed shape [z from the nose, y]: square ends, the roof's curve at the sides. */
function bodyOutline(L: number, cabNose: boolean): [number, number][] {
  const z0 = 0.38;
  const z1 = L - 0.38;
  if (cabNose) {
    // A unit's cab end: the front raked back a little at the top, its roof dome curving down to the windscreen.
    return [[z0, 1.0], [z0 - 0.02, 2.2], [z0 + 0.06, 3.2], [z0 + 0.3, 3.62], [z0 + 0.8, 3.8], [z1 - 0.5, 3.8], [z1 - 0.2, 3.68], [z1, 3.45], [z1, 1.0]];
  }
  return [[z0, 1.0], [z0, 3.45], [z0 + 0.2, 3.68], [z0 + 0.5, 3.8], [z1 - 0.5, 3.8], [z1 - 0.2, 3.68], [z1, 3.45], [z1, 1.0]];
}

/** Two bogies with their wheels (black), at ±half from the middle. */
function bogies(k: Kit, half: number, wheelbase = 2.6, r = 0.46): void {
  for (const c of [-half, half]) {
    const zc = k.L / 2 + c;
    k.box('black', 2.3, 0.5, wheelbase + 0.9, 0, 0.62, zc, LIVERY.bogie);
    for (const a of [-wheelbase / 2, wheelbase / 2]) for (const x of [-0.72, 0.72]) k.cyl('tyre', r, r, 0.14, 'x', x, r, zc + a, 12);
  }
}

/** A row of windows both sides between z0 and z1 (from the nose), `n` of them, each `w` long, from y0 to y1. */
function windows(k: Kit, z0: number, z1: number, n: number, w: number, y0 = 1.95, y1 = 2.8): void {
  const step = (z1 - z0) / n;
  for (let i = 0; i < n; i++) k.pair('body', 0.03, y1 - y0, w, W / 2 + 0.004, (y0 + y1) / 2, z0 + step * (i + 0.5));
}

/** Door edges both sides at each z (thin dark lines), for slam doors. */
function doors(k: Kit, zs: readonly number[], y0 = 1.05, y1 = 3.3): void {
  if (k.far) return;
  for (const z of zs) for (const dz of [-0.36, 0.36]) k.pair('trim', 0.02, y1 - y0, 0.03, W / 2 + 0.006, (y0 + y1) / 2, z + dz);
}

/** Buffers and a coupling at an end (z from the nose). */
function buffers(k: Kit, z: number, out: 1 | -1): void {
  for (const x of [-0.87, 0.87]) k.cyl('chrome', 0.18, 0.18, 0.4, 'z', x, 1.05, z - out * 0.2, 10, LIVERY.buffer);
  k.box('black', 0.3, 0.3, 0.4, 0, 0.95, z - out * 0.2);
}

/** A gangway at an end: the dark bellows. */
function gangway(k: Kit, z: number, out: 1 | -1): void {
  k.box('black', 0.95, 2.1, 0.3, 0, 2.15, z - out * 0.15);
}

/** The roof (a grey crown) and the underframe (black) between the ends. */
function roofAndFrame(k: Kit, z0: number, z1: number): void {
  k.box('body', W - 0.5, 0.06, z1 - z0, 0, 3.81, (z0 + z1) / 2, LIVERY.roof);
  k.box('black', 2.3, 0.45, z1 - z0 - 3, 0, 0.78, (z0 + z1) / 2, LIVERY.under);
}

/** A saloon window's sill and head, and the bar of its sliding ventilator (m above the rail). */
const WINDOW = { y0: 1.95, y1: 2.8, bar: 2.56 };

/** The stretches of a side between its doorways (z from the nose), from the body's end to its end. */
function wallRuns(kind: CarKind, from: number, to: number): [number, number][] {
  const out: [number, number][] = [];
  let a = from;
  for (const d of CARS[kind].doors) {
    if (d - CAR.door / 2 > a) out.push([a, d - CAR.door / 2]);
    a = d + CAR.door / 2;
  }
  if (to > a) out.push([a, to]);
  return out;
}

/** A band along both sides (a lining, a livery's stripe), left out across every doorway. */
function band(k: Kit, kind: CarKind, role: 'body' | 'cream', thick: number, h: number, from: number, to: number, x: number, y: number, colour: number): void {
  for (const [a, b] of wallRuns(kind, from, to)) k.pair(role, thick, h, b - a, x, y, (a + b) / 2, colour);
}

/**
 * (O-46) A passenger vehicle's body with an inside, by the game's plan (src/gull/game/carriage.ts): the two sides as
 * the body's own outline with a doorway cut at every door, and between them the floor, the ends and the roof as one
 * shell round the saloon; panelling, a ceiling, lino, the seats, and each window seen from inside as a pane of
 * daylight. The door leaves are not part of it (leafGeometry: they swing).
 */
function hollowBody(k: Kit, kind: CarKind, colour: number, cabNose: boolean, moquette: number, inside = false): void {
  const p = CARS[kind];
  const L = k.L;
  const outline = bodyOutline(L, cabNose);
  const rect = (z0: number, z1: number, y0: number, y1: number) => {
    const h = new THREE.Path();
    h.moveTo(z0, y0);
    h.lineTo(z0, y1);
    h.lineTo(z1, y1);
    h.lineTo(z1, y0);
    h.closePath();
    return h;
  };
  for (const sx of [-1, 1]) {
    const side = polyShape(outline);
    for (const d of p.doors) side.holes.push(rect(d - CAR.door / 2, d + CAR.door / 2, CAR.floor, CAR.doorHead));
    // Near to, a window is an opening: the river from inside, the seats from the platform. (Solid all the same: the
    // game's wall has no window in it, which is the glass.)
    if (!k.far) for (const [z, w] of p.windows) side.holes.push(rect(z - w / 2, z + w / 2, WINDOW.y0, WINDOW.y1));
    if (inside && cabNose) side.holes.push(rect(MU_CAB.side[0] - MU_CAB.side[1] / 2, MU_CAB.side[0] + MU_CAB.side[1] / 2, MU_CAB.side[2], MU_CAB.side[3]));
    k.profile('body', side, CAR.wall, 0, sx * (W / 2 - CAR.wall / 2), colour);
  }
  // (craft3) A cab seen into: the shell is cut away from the windscreen back to the saloon's bulkhead.
  const shell = polyShape(inside && cabNose ? [[0.38, 1.0], [0.366, MU_SCREEN.a[1]], [0.366 + 0.2, MU_SCREEN.a[1] - 0.04], [0.566, MU_CAB.floor], [MU_CAB.back, MU_CAB.floor], [MU_CAB.back, MU_CAB.top], [0.6, MU_CAB.top], [MU_SCREEN.b[0], MU_SCREEN.b[1]], ...outline.slice(2)] : outline);
  shell.holes.push(rect(p.from, p.to, CAR.floor, CAR.ceiling));
  k.profile('body', shell, W - 2 * CAR.wall, 0, 0, colour);
  const inner = W / 2 - CAR.wall;
  const mid = (p.from + p.to) / 2;
  const len = p.to - p.from;
  // The floor's lino, the ceiling, the two ends' panelling.
  k.box('body', 2 * inner, 0.012, len, 0, CAR.floor + 0.006, mid, LIVERY.lino);
  k.box('body', 2 * inner, 0.012, len, 0, CAR.ceiling - 0.006, mid, LIVERY.ceiling);
  for (const z of [p.from + 0.006, p.to - 0.006]) k.box('body', 2 * inner, CAR.ceiling - CAR.floor, 0.012, 0, (CAR.floor + CAR.ceiling) / 2, z, LIVERY.panel);
  // The sides' panelling between the doorways and over them.
  for (const d of p.doors) k.pair('body', 0.012, CAR.ceiling - CAR.doorHead, CAR.door, inner - 0.006, (CAR.doorHead + CAR.ceiling) / 2, d, LIVERY.panel);
  if (k.far) {
    // From far off: dark glass outside (a "paint" part), a pane of daylight inside.
    band(k, kind, 'body', 0.012, CAR.ceiling - CAR.floor, p.from, p.to, inner - 0.006, (CAR.floor + CAR.ceiling) / 2, LIVERY.panel);
    for (const [z, w] of p.windows) {
      k.pair('body', 0.03, WINDOW.y1 - WINDOW.y0, w, W / 2 + 0.004, (WINDOW.y0 + WINDOW.y1) / 2, z);
      k.pair('body', 0.012, WINDOW.y1 - WINDOW.y0, w, inner - 0.014, (WINDOW.y0 + WINDOW.y1) / 2, z, LIVERY.daylight);
    }
  } else {
    // Near to: panelling under the windows, over them and between them, and each window's ventilator bar.
    band(k, kind, 'body', 0.012, WINDOW.y0 - CAR.floor, p.from, p.to, inner - 0.006, (CAR.floor + WINDOW.y0) / 2, LIVERY.panel);
    band(k, kind, 'body', 0.012, CAR.ceiling - WINDOW.y1, p.from, p.to, inner - 0.006, (WINDOW.y1 + CAR.ceiling) / 2, LIVERY.panel);
    for (const [a, b] of wallRuns(kind, p.from, p.to)) {
      let z = a;
      const piece = (to: number) => {
        if (to - z > 0.01) k.pair('body', 0.012, WINDOW.y1 - WINDOW.y0, to - z, inner - 0.006, (WINDOW.y0 + WINDOW.y1) / 2, (z + to) / 2, LIVERY.panel);
      };
      for (const [wz, ww] of [...p.windows].sort((m, n) => m[0] - n[0])) {
        if (wz + ww / 2 <= a || wz - ww / 2 >= b) continue;
        piece(wz - ww / 2);
        z = wz + ww / 2;
      }
      piece(b);
    }
    for (const [z, w] of p.windows) k.pair('chrome', 0.03, 0.035, w, W / 2 - CAR.wall / 2, WINDOW.bar, z, LIVERY.buffer);
  }
  if (inside) fitCarriage(k, kind, moquette === LIVERY.moquetteRed ? MOQUETTE.red : MOQUETTE.green, WINDOW);
  // The seats: a pair of cushions under a back, each side of the gangway.
  for (const q of carSeats(kind)) {
    const x = (q.x0 + q.x1) / 2;
    const w = q.x1 - q.x0;
    k.box('body', w, CAR.seat - CAR.floor, 2 * q.deep + CAR.backThick, x, (CAR.floor + CAR.seat) / 2, q.zn, moquette);
    k.box('body', w, CAR.back - CAR.seat, CAR.backThick, x, (CAR.seat + CAR.back) / 2, q.zn, moquette);
  }
}

/** (craft3) The unit's cab as seen into, and its windscreen's foot and head [from the nose, height]. */
const MU_CAB = { zn: 0, dir: 1, floor: 1.4, desk: 2.18, top: 3.3, near: 0.57, back: 2.75, roof: 0.62, half: W / 2 - CAR.wall, side: [1.45, 0.8, 2.05, 2.8] } as const;
const MU_SCREEN = { a: [0.36, 2.3], b: [0.42, 2.92] } as const;

/** A unit's driving motor car: its cab at the nose, a gangwayless inner end, compartment doors down each side. */
function dmuMotor(k: Kit, inside = false): void {
  const L = k.L;
  hollowBody(k, 'dmu-motor', LIVERY.muGreen, true, LIVERY.moquetteGreen, inside);
  roofAndFrame(k, 0.6, L - 0.4);
  // The cab front: two windscreens, a headcode box between them over a small yellow panel, marker lamps.
  const zf = 0.36;
  if (inside) {
    fitCab(k, MU_CAB);
    screenFrames(k, 0, 1, MU_SCREEN.a, MU_SCREEN.b, [[-1.215, 0.24], [0, 0.29], [1.215, 0.24]], [[-0.62, 0.95], [0.62, 0.95]], LIVERY.muGreen);
  } else for (const x of [-0.62, 0.62]) k.box('body', 0.95, 0.6, 0.04, x, 2.6, zf);
  k.box('amber', 1.7, 0.75, 0.03, 0, 1.55, zf - 0.01, LIVERY.warningYellow);
  k.box('black', 0.5, 0.28, 0.04, 0, 3.15, zf - 0.01, LIVERY.black);
  if (!k.far) for (const x of [-0.1, 0.1]) k.box('white', 0.12, 0.16, 0.02, x, 3.15, zf - 0.035, LIVERY.white);
  for (const x of [-0.95, 0.95]) k.cyl('light', 0.08, 0.08, 0.04, 'z', x, 1.35, zf - 0.02, 8);
  // The destination blind above the driver's window (black, its words a cream bar).
  k.box('black', 0.7, 0.18, 0.04, -0.62, 3.1, zf - 0.01, LIVERY.black);
  if (!k.far) k.box('cream', 0.5, 0.06, 0.02, -0.62, 3.1, zf - 0.035);
  // The cab's side windows and doors; the saloon's windows and doors to each bay.
  // (O-46: the saloon's doorways and windows are the plan's, drawn with the body; the cab's are here.)
  if (!inside) windows(k, 0.7, 2.2, 1, 0.8, 2.05, 2.8);
  doors(k, [2.4]);
  // A lining band at the waist (cream), as the period's units had.
  band(k, 'dmu-motor', 'cream', 0.01, 0.04, 0.8, L - 0.4, W / 2 + 0.005, 1.75, LIVERY.lining);
  bogies(k, STOCK['dmu-motor'].half);
  // Under the floor: the engine and its radiator (black boxes).
  k.box('black', 1.8, 0.55, 3.2, 0, 0.75, L / 2 - 1.5, LIVERY.under);
  buffers(k, 0.38, 1);
  buffers(k, L - 0.38, -1);
}

/** The unit's trailer: doors to every bay, a gangwayless end each side. */
function dmuTrailer(k: Kit, inside = false): void {
  const L = k.L;
  hollowBody(k, 'dmu-trailer', LIVERY.muGreen, false, LIVERY.moquetteGreen, inside);
  roofAndFrame(k, 0.6, L - 0.6);
  band(k, 'dmu-trailer', 'cream', 0.01, 0.04, 0.6, L - 0.6, W / 2 + 0.005, 1.75, LIVERY.lining);
  bogies(k, STOCK['dmu-trailer'].half);
  buffers(k, 0.38, 1);
  buffers(k, L - 0.38, -1);
}

/** (craft3) An engine's cab as seen into (from either nose). */
const LOCO_CAB = { floor: 1.55, desk: 2.3, top: 3.4, near: 0.32, back: 2.25, roof: 0.78, half: 2.78 / 2 - CAR.wall, side: [1.5, 0.7, 2.475, 3.025] } as const;

/** A diesel-hydraulic of the Western Region's kind (generic): a cab at each end with a four-figure headcode panel, louvres along the side. */
function loco(k: Kit, inside = false): void {
  const L = k.L;
  const z0 = 0.4;
  const z1 = L - 0.4;
  // The body with its noses raked at the cab windows (the profile both ends).
  const outline: [number, number][] = [[z0, 1.1], [z0, 2.2], [z0 + 0.5, 3.15], [z0 + 1.0, 3.75], [z0 + 1.6, 3.9], [z1 - 1.6, 3.9], [z1 - 1.0, 3.75], [z1 - 0.5, 3.15], [z1, 2.2], [z1, 1.1]];
  if (inside) {
    // (craft3) The cabs seen into: the body as two sides with the cab windows cut in them, and between them the rest
    // with each cab cut away from its windscreen (on the rake, from 2.42 to 3.05 m up) back to its bulkhead.
    const notch = (zn: number, dir: 1 | -1): [number, number][] => [[zn + dir * 0.116, 2.42], [zn + dir * 0.3, 2.38], [zn + dir * 0.3, LOCO_CAB.floor], [zn + dir * LOCO_CAB.back, LOCO_CAB.floor], [zn + dir * LOCO_CAB.back, LOCO_CAB.top], [zn + dir * 0.75, LOCO_CAB.top], [zn + dir * 0.447, 3.05]];
    const shell: [number, number][] = [[z0, 1.1], [z0, 2.2], ...notch(z0, 1), ...outline.slice(2, 8), ...notch(z1, -1).reverse(), [z1, 2.2], [z1, 1.1]];
    k.profile('body', polyShape(shell), 2.78 - 2 * CAR.wall, 0, 0, LIVERY.maroon);
    for (const sx of [-1, 1]) {
      const side = polyShape(outline);
      for (const [zn, dir] of [[z0, 1], [z1, -1]] as const) {
        const [c, l, y0, y1] = LOCO_CAB.side;
        const h = new THREE.Path();
        const [p, q] = [zn + dir * (c - l / 2), zn + dir * (c + l / 2)];
        h.moveTo(p, y0);
        h.lineTo(p, y1);
        h.lineTo(q, y1);
        h.lineTo(q, y0);
        h.closePath();
        side.holes.push(h);
      }
      k.profile('body', side, CAR.wall, 0, sx * (2.78 / 2 - CAR.wall / 2), LIVERY.maroon);
    }
  } else k.profile('body', polyShape(outline), 2.78, 0.06, 0, LIVERY.maroon);
  k.box('body', 2.2, 0.06, L - 3.6, 0, 3.91, L / 2, LIVERY.roof);
  for (const [zn, dir] of [[z0, 1], [z1, -1]] as const) {
    // Windscreens on the rake, the headcode panel below them, the small yellow panel under that.
    if (inside) {
      fitCab(k, { ...LOCO_CAB, zn, dir });
      screenFrames(k, zn, dir, [0.116, 2.42], [0.447, 3.05], [[-1.19, 0.24], [0, 0.25], [1.19, 0.24]], [[-0.6, 0.95], [0.6, 0.95]], LIVERY.maroon);
    } else for (const x of [-0.6, 0.6]) {
      const g = new THREE.BoxGeometry(0.95, 0.62, 0.04).rotateX(dir * 0.65).translate(x, 2.75, k.z(zn + dir * 0.32));
      k.add('body', g);
    }
    k.box('black', 0.9, 0.24, 0.04, 0, 2.05, zn - dir * 0.01, LIVERY.black);
    if (!k.far) for (const x of [-0.3, -0.1, 0.1, 0.3]) k.box('white', 0.13, 0.15, 0.02, x, 2.05, zn - dir * 0.035, LIVERY.white);
    k.box('amber', 1.6, 0.55, 0.03, 0, 1.5, zn - dir * 0.01, LIVERY.warningYellow);
    for (const x of [-0.95, 0.95]) k.cyl('light', 0.08, 0.08, 0.04, 'z', x, 1.35, zn - dir * 0.02, 8);
    buffers(k, zn, dir);
    // The cab's side window and door.
    if (!inside) k.pair('body', 0.03, 0.55, 0.7, 2.78 / 2 + 0.004, 2.75, zn + dir * 1.5);
  }
  // Louvres and grilles down the engine room's sides, and a lining band.
  if (!k.far) for (let i = 0; i < 6; i++) k.pair('black', 0.02, 0.5, 1.4, 2.78 / 2 + 0.006, 2.95, 3.6 + i * 2.0, LIVERY.black);
  k.pair('cream', 0.01, 0.05, L - 3, 2.78 / 2 + 0.006, 1.6, L / 2, LIVERY.lining);
  k.box('black', 2.3, 0.5, L - 3, 0, 0.85, L / 2, LIVERY.under);
  bogies(k, STOCK.loco.half, 2.9, 0.5);
}

/** A Mark 1 coach: maroon with lining, or blue with a grey window band; slam doors at the ends and down the side. */
function coach(k: Kit, blueGrey: boolean, inside = false): void {
  const L = k.L;
  const body = blueGrey ? LIVERY.railBlue : LIVERY.maroon;
  const kind: CarKind = blueGrey ? 'coach-bg' : 'coach-maroon';
  hollowBody(k, kind, body, false, LIVERY.moquetteRed, inside);
  roofAndFrame(k, 0.6, L - 0.6);
  if (blueGrey) band(k, kind, 'body', 0.01, 1.05, 0.45, L - 0.45, W / 2 + 0.003, 2.37, LIVERY.pearlGrey);
  else {
    band(k, kind, 'cream', 0.01, 0.03, 0.5, L - 0.5, W / 2 + 0.004, 1.85, LIVERY.lining);
    band(k, kind, 'cream', 0.01, 0.03, 0.5, L - 0.5, W / 2 + 0.004, 2.95, LIVERY.lining);
  }
  gangway(k, 0.38, 1);
  gangway(k, L - 0.38, -1);
  bogies(k, STOCK['coach-maroon'].half);
  buffers(k, 0.38, 1);
  buffers(k, L - 0.38, -1);
}

/** A full brake (the parcels van): maroon, the guard's windows, three pairs of luggage doors each side, a tail lamp at its far end. */
function van(k: Kit): void {
  const L = k.L;
  k.profile('body', polyShape(bodyOutline(L, false)), W, 0.04, 0, LIVERY.maroon);
  roofAndFrame(k, 0.6, L - 0.6);
  k.pair('cream', 0.01, 0.03, L - 1.0, W / 2 + 0.004, 1.85, L / 2, LIVERY.lining);
  for (const z of [4.2, L / 2, L - 4.2]) {
    k.pair('trim', 0.02, 2.2, 0.03, W / 2 + 0.006, 2.15, z - 0.85);
    k.pair('trim', 0.02, 2.2, 0.03, W / 2 + 0.006, 2.15, z + 0.85);
    k.pair('trim', 0.02, 2.2, 0.02, W / 2 + 0.006, 2.15, z);
  }
  windows(k, 1.0, 2.6, 2, 0.6);
  windows(k, L - 2.6, L - 1.0, 2, 0.6);
  gangway(k, 0.38, 1);
  gangway(k, L - 0.38, -1);
  bogies(k, STOCK.van.half);
  buffers(k, 0.38, 1);
  buffers(k, L - 0.38, -1);
  // The tail lamp on the far end's buffer beam.
  k.cyl('tail', 0.13, 0.13, 0.25, 'z', 0, 1.25, L - 0.2, 10, LIVERY.red);
}

const BUILD: Record<StockKind, (k: Kit, inside?: boolean) => void> = {
  'dmu-motor': dmuMotor,
  'dmu-trailer': dmuTrailer,
  loco,
  'coach-maroon': (k, inside) => coach(k, false, inside),
  'coach-bg': (k, inside) => coach(k, true, inside),
  van,
};

const cache = new Map<StockKind, THREE.BufferGeometry>();

/** A kind's model, merged into one geometry (vertex colours, each part its own: `paintWhite`, or every coloured body part comes out grey; `aPaint` 1 on the windows). */
export function stockGeometry(kind: StockKind): THREE.BufferGeometry {
  let g = cache.get(kind);
  if (!g) {
    const k = new Kit(STOCK[kind].len, W);
    BUILD[kind](k);
    g = mergeParts(k.parts, true);
    cache.set(kind, g);
  }
  return g;
}

const near = new Map<StockKind, THREE.BufferGeometry>();

/**
 * (craft3) A kind's model as seen from beside it or from inside (trainInside.ts): the same body with its fittings, its
 * cabs' windows open on what is in them. Drawing only: moverShapes.json is measured from `stockGeometry`, and the van,
 * which has neither cab nor saloon, is the same in both.
 */
export function stockNearGeometry(kind: StockKind): THREE.BufferGeometry {
  if (kind === 'van') return stockGeometry(kind);
  let g = near.get(kind);
  if (!g) {
    const k = new Kit(STOCK[kind].len, W);
    BUILD[kind](k, true);
    g = mergeParts(k.parts, true);
    near.set(kind, g);
  }
  return g;
}

/** A door leaf's liveries: the unit's green, a coach's maroon, a coach's blue and grey. */
export type LeafLivery = 'green' | 'maroon' | 'bg';
export const LEAF_OF: Readonly<Record<CarKind, LeafLivery>> = { 'dmu-motor': 'green', 'dmu-trailer': 'green', 'coach-maroon': 'maroon', 'coach-bg': 'bg' };

const leaves = new Map<LeafLivery, THREE.BufferGeometry>();

/**
 * (O-46) One leaf of a doorway's pair, hung at its edge: the hinge is the model's y axis, the leaf runs from it along +z, its
 * foot at the carriage's floor and its head at the doorway's (heights above the rail, as the vehicle's own model), so
 * that the vehicle's matrix, a move to the hinge and a turn about y put it in its doorway, shut or swung out. A
 * droplight in its upper half (a "paint" part: dark glass by day, lit after dark), a handle, its livery's bands.
 */
export function leafGeometry(livery: LeafLivery): THREE.BufferGeometry {
  let g = leaves.get(livery);
  if (g) return g;
  const parts: { geo: THREE.BufferGeometry; role: 'body' | 'cream' | 'chrome'; colour?: number }[] = [];
  const T = 0.05;
  const w = CAR.door / 2 - 0.015;
  const put = (role: 'body' | 'cream' | 'chrome', thick: number, y0: number, y1: number, z0: number, z1: number, colour?: number) =>
    parts.push({ geo: new THREE.BoxGeometry(thick, y1 - y0, z1 - z0).translate(0, (y0 + y1) / 2, (z0 + z1) / 2), role, colour });
  const body = livery === 'green' ? LIVERY.muGreen : livery === 'maroon' ? LIVERY.maroon : LIVERY.railBlue;
  put('body', T, CAR.floor, CAR.doorHead, 0.015, 0.015 + w, body);
  if (livery === 'bg') put('body', T + 0.008, 1.845, 2.895, 0.015, 0.015 + w, LIVERY.pearlGrey);
  else if (livery === 'green') put('cream', T + 0.008, 1.73, 1.77, 0.015, 0.015 + w, LIVERY.lining);
  else for (const y of [1.85, 2.95]) put('cream', T + 0.008, y - 0.015, y + 0.015, 0.015, 0.015 + w, LIVERY.lining);
  // The droplight (no colour: the trains' glass) and the handle by the leaf's free edge.
  put('body', T + 0.016, 2.1, 2.8, 0.1, 0.015 + w - 0.08);
  put('chrome', T + 0.05, 1.9, 1.96, w - 0.1, w - 0.02, LIVERY.buffer);
  g = mergeParts(parts, true);
  leaves.set(livery, g);
  return g;
}

/** The crossing gate (white, a red disc on its middle), hinged at its post, along −z from it: as the game's gate shape. */
export function gateGeometry(len: number): THREE.BufferGeometry {
  const k = new Kit(len, 0.2);
  // Kit's frame runs nose (tip, −z) to tail (hinge, +z) about its middle: shift so the hinge is at z = 0.
  k.box('white', 0.12, 0.12, len, 0, 1.25, len / 2, LIVERY.white);
  k.box('white', 0.12, 0.12, len, 0, 0.25, len / 2, LIVERY.white);
  for (let i = 0; i <= 6; i++) k.box('white', 0.1, 1.0, 0.08, 0, 0.75, (len / 6) * i, LIVERY.white);
  k.strut('white', 0.1, 0.3, len - 0.1, 1.2, 0.08, 0.06, 0, LIVERY.white);
  k.cyl('body', 0.38, 0.38, 0.03, 'x', 0.07, 0.8, len / 2, 16, LIVERY.red);
  k.cyl('body', 0.38, 0.38, 0.03, 'x', -0.07, 0.8, len / 2, 16, LIVERY.red);
  k.cyl('black', 0.13, 0.13, 1.6, 'y', 0, 0.8, len, 10, LIVERY.black);
  const g = mergeParts(k.parts, true);
  g.translate(0, 0, -len / 2);
  return g;
}

/** A signal arm (lower quadrant): red with a white stripe near its end, pivoted at x = 0, pointing +x, 1.3 m long. */
export function armGeometry(): THREE.BufferGeometry {
  const k = new Kit(0.1, 1.4);
  k.box('body', 1.3, 0.26, 0.04, 0.75, 0, 0.05, LIVERY.red);
  k.box('body', 0.18, 0.27, 0.045, 1.15, 0, 0.05, LIVERY.white);
  const g = mergeParts(k.parts, true);
  return g;
}
