/**
 * Gull Britannia: (hall) Kingswear Hall, Fore Street: the parish's hall of the 1920s, a main hall over a lower hall, at
 * the west end of the row that climbs from the Square to the station (the owner, 24 December 2026: "Kingswear Parish
 * Hall is missing"). Research, sources and the case for the plot: docs/1967/kingswear-hall.md.
 *
 * Where: the row is one outline in the data (number 3494), which bends at (78.3, 81.6) and (84.7, 75.1); the hall is
 * the part west of the bend, where a venue list's map point for it falls. The terrace rule used to draw four houses
 * there. It still plans them, so every other house of the row, the Steam Packet's among them, keeps its place, number,
 * roof and floors; `withKingswearHall` then takes the four out and the town's builder draws the two blocks below in
 * their place, with the outline's own number.
 *
 * Read: the date (stone of 1925), a main hall that seats 200 over a lower hall that was the men's club with its two
 * billiard tables; a storey of fall from Higher Street to Fore Street (the survey's ground); the plan (the outline).
 * Estimates, all of them, with no photograph seen: which plot (three chances in four); the two blocks; the eaves
 * (18.0 m) and ridge; the flat over the entrance; walling (cream roughcast on a rubble plinth), slate, cream sashes and green doors;
 * the number, shape and size of every window and door; the ventilators, the stack, the hood and the lettering.
 *
 * Solid: walls, roofs, parapet, ventilators, stack, doorsteps and the hood. Drawing only: piers, bands, windows, doors,
 * rainwater goods, copings, boards and bills. No thin upright stands free of the walls, so there is no post.
 */
import * as THREE from 'three';
import { closeDoor, closeSash } from './trim'; // Gull Britannia: (fronts)
import { KIT_FACE, WIN, type Kit, type LandmarkSpec } from '../landmarks';
import type { House, Terrace } from '../fabric/terrace';
import { Front } from './front';
import type { Placed, SignSpec } from './signs';

type P2 = [number, number];

/** The outline's number, and a point of the hall's own in it. */
export const HALL_ROW = 3494;
export const HALL_AT: P2 = [72, 73];

/** The corners (the outline's, the cut to the next house, and where the hall stops and the entrance block begins). */
const TIP: P2 = [61, 66];
const TIP_BACK: P2 = [63.2, 64.5];
const BACK: P2 = [72.7, 66.1];
const JOIN: P2 = [67.51, 71.86];

/** Levels (m ODN). The entrance block is flat-roofed behind its parapet; the hall is gabled. */
export const HALL = {
  base: 7,
  /** The lower hall's floor and the main hall's (Fore Street's level and Higher Street's). */
  lower: 8.75,
  main: 12.9,
  eaves: 18.0,
  ridge: 21.1,
  flat: 16.1,
  parapet: 0.65,
} as const;

const CREAM = 0xd9d0b8;
const PLINTH = 0x857c6f;
const DRESSING = 0xe6dfcc;
const SLATE = 0x4a4743;
const LEAD = 0x6b6f73;
const GREEN = 0x2f4a3a;
const GLASS = 0x1d2731;
/** The windows' paint: cream, so that the panes read from across the street (the doors are green). */
const SASH = 0xf0ece0;
const IRON = 0x23302a;
const STEP = 0x9a968b;
const TIMBER = 0xb9b2a0;

/** One block of the hall as the town's builder takes it: its ring, party walls and look (src/render/dart.ts). */
export interface HallBlock {
  ring: P2[];
  w: string;
  spec: LandmarkSpec;
}

type Foot = (e: number, n: number) => number;

const flat = (K: Kit, F: Front, u: number, y: number, v: number, w: number, h: number, hex: number): void => {
  if (w > 0 && h > 0) K.add(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), F.m(u, y, v), hex);
};
const arc = (K: Kit, F: Front, u: number, y: number, v: number, r: number, hex: number): void => {
  K.add(new THREE.CircleGeometry(r, 14, 0, Math.PI), F.m(u, y, v), hex);
};

/** A many-paned window in a painted frame: `across` by `down` panes, a stone sill; round-headed when asked. */
function pane(K: Kit, F: Front, u: number, sill: number, w: number, h: number, across: number, down: number, round = false): void {
  flat(K, F, u, sill - 0.05, 0.03, w + 0.24, h + (round ? 0.05 : 0.17), DRESSING);
  flat(K, F, u, sill, 0.045, w, h, SASH);
  flat(K, F, u, sill + 0.07, 0.055, w - 0.14, h - 0.14, GLASS);
  if (round) {
    arc(K, F, u, sill + h, 0.03, w / 2 + 0.12, DRESSING);
    arc(K, F, u, sill + h, 0.045, w / 2, SASH);
    arc(K, F, u, sill + h + 0.05, 0.055, w / 2 - 0.09, GLASS);
    flat(K, F, u, sill + h, 0.065, 0.05, w / 2 - 0.05, SASH);
  }
  for (let i = 1; i < across; i++) flat(K, F, u - w / 2 + (w * i) / across, sill, 0.065, 0.055, h, SASH);
  for (let j = 1; j < down; j++) flat(K, F, u, sill + (h * j) / down - 0.02, 0.065, w, j === down - 1 && down > 3 ? 0.09 : 0.04, SASH);
  closeSash(K.close, F, u, sill, w - 0.14, h, across, down, { v: 0.055, frame: SASH, surround: DRESSING, t: 0.16, round }); // Gull Britannia: (fronts) near
  F.box(K, u, sill - 0.14, 0.06, w + 0.34, 0.1, 0.12, DRESSING);
}

/** A pair of boarded doors (or one) with a light over them, on a stone step that is solid; its sill at `y`. */
function door(kit: Kit, F: Front, u: number, y: number, w: number, h: number, leaves: 1 | 2): void {
  const K = kit.thin;
  F.box(kit, u, y - 1.6, 0.2, w + 0.5, 1.62, 0.4, STEP);
  flat(K, F, u, y, 0.03, w + 0.3, h + 0.62, DRESSING);
  flat(K, F, u, y + 0.02, 0.045, w, h, GREEN);
  flat(K, F, u, y + h + 0.06, 0.045, w, 0.42, GLASS);
  flat(K, F, u, y + h + 0.06, 0.055, 0.05, 0.42, GREEN);
  const lw = w / leaves;
  for (let i = 0; i < leaves; i++) {
    const c = u - w / 2 + lw * (i + 0.5);
    flat(K, F, c, y + 0.2, 0.055, lw - 0.26, 0.72, 0x263d30);
    flat(K, F, c, y + 1.15, 0.055, lw - 0.26, h - 1.35, GLASS);
    flat(K, F, c, y + 1.15 + (h - 1.35) / 2, 0.062, lw - 0.26, 0.04, GREEN);
    closeDoor(K.close, F, c, y + 0.02, lw - 0.03, h - 0.02, GREEN, { v: 0.05, cols: 1, rows: [[0.08, 0.42]], hinge: i ? -1 : 1 }); // Gull Britannia: (fronts) near
    F.box(K, c + (i ? -1 : 1) * (lw / 2 - 0.09), y + 0.98, 0.06, 0.04, 0.2, 0.05, 0xb08d3c);
  }
}

/** The four corners of the main hall: its front on Fore Street, the party wall to the row, its back on Higher Street. */
export function hallFronts(eastFront: P2, eastBack: P2) {
  return {
    front: new Front(eastFront, JOIN),
    gable: new Front(JOIN, BACK),
    back: new Front(BACK, eastBack),
    entry: new Front(JOIN, TIP),
    nose: new Front(TIP, TIP_BACK),
    side: new Front(TIP_BACK, BACK),
  };
}
type Fronts = ReturnType<typeof hallFronts>;

/** Where the doors stand along their fronts (m), and each one's width. */
export const HALL_DOORS = { main: { front: 'entry', u: 3.9, w: 1.7 }, lower: { front: 'front', u: 5.35, w: 1.5 }, higher: { front: 'back', u: 1.75, w: 1.5 } } as const;

/** The sill of a door: the pavement (or the ground, if higher) half a metre before it. */
export const doorSill = (F: Front, u: number, foot: Foot): number => Math.max(foot(...F.en(u, 0.5)), foot(...F.en(u - 0.5, 0.5)), foot(...F.en(u + 0.5, 0.5))) + 0.04;

/** The wall's foot course: rubble from below the ground to `top`, a little proud, broken for the door at `u` (`w` wide). */
function plinth(K: Kit, F: Front, u: number, w: number, top: number): void {
  const half = w / 2 + 0.15;
  for (const [u0, u1] of [[0, u - half], [u + half, F.length]] as const) {
    const was = K.surface;
    K.surface = KIT_FACE.rubble;
    F.box(K, (u0 + u1) / 2, HALL.base, 0.02, u1 - u0, top - HALL.base, 0.06, PLINTH);
    K.surface = was;
    F.box(K, (u0 + u1) / 2, top, 0.04, u1 - u0, 0.1, 0.1, DRESSING);
  }
}

function mainHall(kit: Kit, F: Fronts, foot: Foot): void {
  const K = kit.thin;
  const f = F.front;
  const L = f.length;
  const bays = 4;
  const bay = L / bays;
  // Fore Street: piers between four bays; the lower hall's windows and door; the main hall's four tall windows.
  const lower = HALL_DOORS.lower;
  plinth(K, f, lower.u, lower.w, 9.75);
  f.box(K, L / 2, HALL.main - 0.3, 0.04, L, 0.22, 0.1, DRESSING);
  for (let i = 0; i <= bays; i++) {
    const u = Math.min(L - 0.24, Math.max(0.24, bay * i));
    f.box(K, u, HALL.base, 0.06, 0.48, HALL.eaves - 0.55 - HALL.base, 0.14, CREAM);
    f.box(K, u, HALL.eaves - 0.55, 0.07, 0.6, 0.16, 0.18, DRESSING);
  }
  for (let i = 0; i < bays; i++) {
    const u = bay * (i + 0.5);
    pane(K, f, u, 13.75, 1.75, 3.3, 3, 5);
    if (Math.abs(u - lower.u) > bay / 2) pane(K, f, u, 10.25, 1.75, 1.45, 3, 2);
  }
  const y = doorSill(f, lower.u, foot);
  door(kit, f, lower.u, y, lower.w, 2.1, 2);
  // Higher Street: the level door, and three windows as tall as the street leaves room for.
  const b = F.back;
  const h = HALL_DOORS.higher;
  door(kit, b, h.u, doorSill(b, h.u, foot), h.w, 2.1, 2);
  for (const u of [5.0, 8.3, 11.5]) {
    const sill = Math.max(foot(...b.en(u - 1, 0.5)), foot(...b.en(u + 1, 0.5))) + 1.05;
    pane(K, b, u, sill, 1.75, 17.05 - sill, 3, 3);
  }
  // The west gable over the entrance's flat: a round-headed window, and a coping up each verge.
  const g = F.gable;
  const mid = g.length / 2;
  pane(K, g, mid, HALL.flat + 0.75, 2.2, 1.35, 4, 2, true);
  const rise = HALL.ridge - HALL.eaves;
  const slope = Math.hypot(mid, rise);
  for (const s of [-1, 1]) {
    const geo = new THREE.BoxGeometry(slope + 0.1, 0.14, 0.34).translate((s * slope) / 2, 0.05, -0.1);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationZ((s > 0 ? -1 : 1) * Math.atan2(rise, mid)));
    K.add(geo, g.m(mid, HALL.ridge, 0), DRESSING);
  }
  // Gutters along both eaves, and a downpipe at each end of Fore Street's front and by the door on Higher Street.
  for (const w of [f, b]) w.box(K, w.length / 2, HALL.eaves - 0.12, 0.07, w.length, 0.12, 0.14, IRON);
  for (const u of [0.6, L - 0.6]) f.box(K, u, y - 0.4, 0.09, 0.1, HALL.eaves - y + 0.3, 0.1, IRON);
  b.box(K, 3.2, 12.6, 0.06, 0.1, HALL.eaves - 12.7, 0.1, IRON);
  // Two ventilators astride the ridge, louvred, under lead caps; the boiler's stack through the back slope.
  const p = (a: P2, c: P2, t: number): P2 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
  const west = p(JOIN, BACK, 0.5);
  const east = p(b.b as P2, f.a as P2, 0.5);
  const brg = (Math.atan2(east[0] - west[0], east[1] - west[1]) * 180) / Math.PI;
  for (const t of [0.3, 0.7]) {
    const [e, n] = p(west, east, t);
    kit.box(e, HALL.ridge - 0.35, n, 0.8, 1.05, 0.8, brg, TIMBER);
    for (let j = 0; j < 4; j++) K.box(e, HALL.ridge + 0.12 + j * 0.13, n, 0.86, 0.05, 0.86, brg, 0x6d685c);
    kit.box(e, HALL.ridge + 0.7, n, 1.1, 0.1, 1.1, brg, LEAD);
    kit.box(e, HALL.ridge + 0.8, n, 0.6, 0.14, 0.6, brg, LEAD);
  }
  const [se, sn] = b.en(b.length - 1.6, -1.0);
  kit.box(se, HALL.eaves - 0.3, sn, 0.6, 4.1, 0.9, brg, CREAM);
  kit.box(se, HALL.eaves + 3.8, sn, 0.74, 0.14, 1.04, brg, DRESSING);
  for (const s of [-0.22, 0.22]) kit.box(se + Math.sin((brg * Math.PI) / 180) * s, HALL.eaves + 3.94, sn + Math.cos((brg * Math.PI) / 180) * s, 0.24, 0.4, 0.24, brg, 0xa45a3c);
}

function entranceBlock(kit: Kit, F: Fronts, foot: Foot): void {
  const K = kit.thin;
  const f = F.entry;
  // The parapet on its three free sides, solid, under a coping.
  for (const w of [f, F.nose, F.side]) {
    w.box(kit, w.length / 2, HALL.flat - 0.02, -0.14, w.length, HALL.parapet, 0.28, CREAM);
    w.box(K, w.length / 2, HALL.flat + HALL.parapet - 0.02, -0.12, w.length + 0.06, 0.1, 0.42, DRESSING);
    w.box(K, w.length / 2, HALL.flat - 0.3, 0.05, w.length, 0.2, 0.12, DRESSING);
  }
  // The way in from Fore Street, under a flat hood on two brackets (solid: a gull can stand on it).
  const m = HALL_DOORS.main;
  plinth(K, f, m.u, m.w, 9.95);
  const y = doorSill(f, m.u, foot);
  door(kit, f, m.u, y, m.w, 2.15, 2);
  f.box(kit, m.u, y + 2.85, 0.4, 2.7, 0.16, 0.8, LEAD);
  for (const s of [-1, 1]) {
    f.box(K, m.u + s * 1.15, y + 2.4, 0.08, 0.14, 0.45, 0.16, DRESSING);
    f.box(K, m.u + s * 1.15, y + 2.66, 0.3, 0.12, 0.2, 0.5, DRESSING);
  }
  // Beside it a small window to the stairs; three over the name; one in the nose and two to Higher Street.
  pane(K, f, 7.1, 10.55, 0.9, 1.3, 2, 2);
  for (const u of [1.5, 3.9, 6.3]) pane(K, f, u, 13.85, 1.1, 1.5, 2, 3);
  pane(K, F.nose, F.nose.length / 2, 13.85, 0.9, 1.5, 2, 3);
  for (const u of [3.0, 6.4]) pane(K, F.side, u, 14.2, 0.9, 1.2, 2, 2);
  f.box(K, 8.45, y - 0.3, 0.06, 0.1, HALL.flat - y + 0.1, 0.1, IRON);
  // The backing boards of the name and of the notices.
  f.box(K, HALL_NAME.u, HALL_NAME.y, 0.02, HALL_NAME.spec.w + 0.1, HALL_NAME.spec.h + 0.1, 0.04, GREEN);
  const n = NOTICES;
  const ny = noticeFoot(f, foot);
  f.box(K, n.u, ny, 0.025, n.w, n.h, 0.05, GREEN);
  f.box(K, n.u, ny + n.h, 0.09, n.w + 0.16, 0.06, 0.2, GREEN);
}

/** Is this the row's outline, in 1967 (the terrace rule must have drawn it as houses)? */
const isRow = (num: number, t: Terrace) => num === HALL_ROW && t.houses.length > 10;

/**
 * The row without the houses on the hall's plot, and the hall's two blocks in their place (undefined for any other
 * outline). The hall stands in the terrace's list as the neighbour of the last house left, whose party wall is then
 * drawn from the hall's roof up.
 */
export function withKingswearHall(num: number, t: Terrace, foot: Foot): { terrace: Terrace; blocks: HallBlock[] } | undefined {
  if (!isRow(num, t)) return undefined;
  const centre = (h: House) => h.ring.reduce((a, p) => a + p[0], 0) / h.ring.length;
  const kept = t.houses.filter((h) => centre(h) > 80);
  const last = kept.reduce((a, h) => (centre(h) < centre(a) ? h : a));
  const cut = last.ring.findIndex((p, i) => last.cut[i] && p[0] + last.ring[(i + 1) % last.ring.length]![0] < 2 * centre(last));
  if (cut < 0) return undefined;
  // The last house's own two points on the cut, so that the two walls are one line.
  const east: P2 = [...last.ring[cut]!] as P2;
  const eastBack: P2 = [...last.ring[(cut + 1) % last.ring.length]!] as P2;
  const F = hallFronts(east, eastBack);
  const body: P2[] = [JOIN, BACK, eastBack, east];
  const mid = (a: P2, c: P2): P2 => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  const [w0, e0] = [mid(JOIN, BACK), mid(east, eastBack)];
  const ridgeDeg = (Math.atan2(e0[0] - w0[0], e0[1] - w0[1]) * 180) / Math.PI;
  const look = { walls: CREAM, roof: SLATE, win: WIN.none, stone: true, source: 'docs/1967/kingswear-hall.md' };
  const blocks: HallBlock[] = [
    {
      ring: body,
      w: '0010',
      spec: { ...look, id: 'kingswear-hall', at: HALL_AT, shape: 'g', ridgeDeg, levelEaves: true, heights: { base: HALL.base, eaves: HALL.eaves, top: HALL.ridge }, extras: () => [{ kind: 'kit', build: (kit) => mainHall(kit, F, foot) }] },
    },
    {
      ring: [TIP, TIP_BACK, BACK, JOIN],
      w: '0010',
      spec: { ...look, id: 'kingswear-hall-entrance', at: [66, 67.5], roof: LEAD, shape: 'f', heights: { base: HALL.base, eaves: HALL.flat, top: HALL.flat }, extras: () => [{ kind: 'kit', build: (kit) => entranceBlock(kit, F, foot) }] },
    },
  ];
  const stand: House = { i: kept.length, k: num, ring: body, w: '0010', cut: [false, false, true, false], b: HALL.base, e: HALL.eaves, t: Math.min(HALL.ridge, HALL.eaves + 0.35 * 9), d: ridgeDeg, f: 2, stack: [false, false, false, false], next: [undefined, undefined, 'hidden', undefined] };
  const houses = kept.map((h) => (h === last ? { ...h, next: h.next.map((x, i) => (i === cut ? 'hidden' : x)), stack: h.stack.map((x, i) => (i === cut ? true : x)) } : h));
  return { terrace: { ...t, houses: [...houses, stand] }, blocks };
}

// ------------------------------------------------------------------------------------------------ lettering and bills

// (No edge line on a bill: sized by the board's height, it runs through the ends of the lines on a tall narrow one.)
const paper = { fg: '#1b1b1b', bg: '#efe9d8' } as const;

/** The name over the door: a place's name, painted cream on green (E). */
export const HALL_NAME: { u: number; y: number; spec: SignSpec } = {
  u: 3.9,
  y: 12.48,
  spec: { lines: [{ text: 'KINGSWEAR HALL', size: 1, font: 'serif' }], fg: '#efe6cc', bg: '#2f4a3a', w: 5.6, h: 0.72 },
};
/** Over the lower hall's door. */
export const LOWER_NAME: SignSpec = { lines: [{ text: 'LOWER HALL', size: 1, font: 'serif' }], fg: '#efe6cc', bg: '#2f4a3a', w: 1.9, h: 0.32 };

/** The board by the door (m along the entrance's front, and its size), and its three bills. */
export const NOTICES = { u: 1.4, w: 2.24, h: 1.14, lift: 1.15 } as const;
export const HALL_BILLS: readonly SignSpec[] = [
  {
    ...paper,
    ppm: 300,
    w: 0.66,
    h: 1.0,
    lines: [
      { text: 'KINGSWEAR HALL', size: 1.0, font: 'serif' },
      { text: 'FROM THE COMMITTEE', size: 0.7, font: 'serif' },
      { text: 'The Hall has £4 11s 2d', size: 0.72, font: 'serif', bold: false },
      { text: 'and a roof.', size: 0.72, font: 'serif', bold: false },
      { text: 'It cannot keep both.', size: 0.72, font: 'serif', bold: false },
      { text: 'JUMBLE SALE, SAT. 2.30', size: 0.76, font: 'serif' },
      { text: 'Please do not donate back', size: 0.72, font: 'serif', bold: false },
      { text: 'what you bought in May.', size: 0.72, font: 'serif', bold: false },
    ],
  },
  {
    fg: '#7d1a12',
    bg: '#efe6cc',
    ppm: 300,
    w: 0.66,
    h: 1.0,
    lines: [
      { text: 'ОБЪЯВЛЕНИЕ', size: 1.05, font: 'sans' },
      { text: 'NOTICE', size: 0.95, font: 'sans' },
      { text: 'LOWER HALL: BILLIARDS', size: 0.72, font: 'sans' },
      { text: 'Table 1 is a map table.', size: 0.72, font: 'sans', bold: false },
      { text: 'Table 2 is for billiards,', size: 0.72, font: 'sans', bold: false },
      { text: 'on Form 9, in triplicate.', size: 0.72, font: 'sans', bold: false },
      { text: 'The pink ball is under review.', size: 0.72, font: 'sans', bold: false },
      { text: 'KOMMANDATURA', size: 0.72, font: 'sans' },
    ],
  },
  {
    ...paper,
    bg: '#e4d9a8',
    ppm: 300,
    w: 0.66,
    h: 1.0,
    lines: [
      { text: 'WHIST DRIVE', size: 1.2, font: 'serif' },
      { text: 'TUESDAYS, 7.30', size: 0.9, font: 'serif' },
      { text: 'The whist drive will be held.', size: 0.72, font: 'serif', bold: false },
      { text: 'It was held in 1940.', size: 0.72, font: 'serif', bold: false },
      { text: 'First prize, a tin of salmon.', size: 0.72, font: 'serif', bold: false },
      { text: 'Second prize, a look at it.', size: 0.72, font: 'serif', bold: false },
      { text: 'Tea 3d. Bring a cup.', size: 0.72, font: 'serif' },
    ],
  },
];

const noticeFoot = (f: Front, foot: Foot) => foot(...f.en(NOTICES.u, 0.5)) + NOTICES.lift;

/** The hall's lettering, placed on its walls. The row's cut gives the main hall's east corners; without it (the studio), the outline's bend. */
export function hallSigns(foot: Foot, east: readonly [P2, P2] = [[78, 81.3], [83.4, 74.1]]): Placed[] {
  const F = hallFronts(east[0], east[1]);
  const f = F.entry;
  const out: Placed[] = [{ spec: HALL_NAME.spec, m: f.m(HALL_NAME.u, HALL_NAME.y + 0.05 + HALL_NAME.spec.h / 2, 0.045) }];
  const l = HALL_DOORS.lower;
  out.push({ spec: LOWER_NAME, m: F.front.m(l.u, doorSill(F.front, l.u, foot) + 2.1 + 0.62 + 0.02 + LOWER_NAME.h / 2, 0.05) });
  const y = noticeFoot(f, foot) + NOTICES.h / 2;
  HALL_BILLS.forEach((spec, i) => out.push({ spec, m: f.m(NOTICES.u + (i - 1) * 0.72, y, 0.055) }));
  return out;
}
