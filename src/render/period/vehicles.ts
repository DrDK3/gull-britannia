import * as THREE from 'three';
import { bicycle, handcart, pram } from './cycles';
import { Kit, bodyShape, clipAbove, mergeParts, polyShape, type Part, type Role } from './geom';

/**
 * The vehicles of a Devon street in June 1967 (docs/1967/wheels.md): a dozen cars, vans, lorries, a milk float,
 * Western National buses, a coach, two-wheelers, a pram and a hand cart. Each is built from its side profile (the
 * silhouette a car enthusiast names it by: the Anglia's reverse-raked rear window, the Minor's humped wings, the
 * 1100's long glasshouse and stubby tail, the Mini's ten-inch wheels at the corners), with chrome bumpers, round
 * headlamps, upright grilles and black number plates with silver characters. No maker's badge or mark (CLAUDE.md
 * rule 3). Overall sizes are the makers' published figures (H/M in the reference); the profiles' details are
 * judged from the reference's descriptions (E).
 *
 * Frame: x across (centred), y up from the ground, z along with the nose at -z, centred on the vehicle's middle.
 */

export type VehicleId =
  | 'ado16'
  | 'minor'
  | 'traveller'
  | 'anglia'
  | 'mini'
  | 'cortina'
  | 'farina'
  | 'minx'
  | 'imp'
  | 'herald'
  | 'victor'
  | 'rover'
  | 'landrover'
  | 'minorvan'
  | 'bedford'
  | 'thames'
  | 'flatbed'
  | 'coal'
  | 'float'
  | 'decker'
  | 'single'
  | 'coach'
  | 'combo'
  | 'scooter'
  | 'bicycle'
  | 'pram'
  | 'handcart'
  // Gull Britannia: (garrison) the garrison's medium tank (tankParts): never parked or driven by the street's plan.
  | 'tank';

export type VehicleKind = 'car' | 'van' | 'lorry' | 'bus' | 'small';

export interface VehicleInfo {
  id: VehicleId;
  /** What it is, for the studio and the reference (generic: no maker's name where it is a mark). */
  name: string;
  kind: VehicleKind;
  /** Overall length, width, height (m). */
  L: number;
  W: number;
  H: number;
  /** Relative frequency on the street (cars), from the reference's mix (E). */
  weight: number;
  /** Paints it is seen in (sRGB hex). */
  paints: readonly number[];
}

/** 1960s British paint, as read from modern chip reproductions (docs/1967/wheels.md, low confidence on the hex). */
export const PERIOD_PAINT = {
  oldEnglishWhite: 0xebe3cc,
  almondGreen: 0x9db39a,
  tartanRed: 0x8a2320,
  smokeGrey: 0x7a817e,
  trafalgarBlue: 0x2d3c58,
  islandBlue: 0x8aa6bb,
  damaskRed: 0x6a2a2e,
  connaughtGreen: 0x274634,
  ermineWhite: 0xeeebe1,
  goodwoodGreen: 0x3a5340,
  limeGreen: 0xb5c78f,
  ambassadorBlue: 0x41608a,
  primrose: 0xe6d78c,
  beige: 0xc9b98f,
  black: 0x1d1f22,
  pearlGrey: 0xb8bfc2,
  maroon: 0x4f2226,
  pastelGreen: 0x93a38c,
  bronzeGreen: 0x3d4a35,
  postOfficeRed: 0xa8201a,
  telephoneGreen: 0x3e5a3c,
  tillingGreen: 0x1f4a33,
  cream: 0xe6dcbc,
} as const;

const P = PERIOD_PAINT;
/** Gull Britannia: (garrison) the garrison's dull green, and its mark's teal (the lozenge on its paperwork and caps). */
export const GARRISON_GREEN = 0x4b5a3c;
const GARRISON_TEAL = 0x2a8a86;
/** The paints a private car wears. */
export const CAR_PAINTS: readonly number[] = [P.oldEnglishWhite, P.almondGreen, P.tartanRed, P.smokeGrey, P.trafalgarBlue, P.islandBlue, P.damaskRed, P.connaughtGreen, P.ermineWhite, P.goodwoodGreen, P.ambassadorBlue, P.beige, P.black, P.pearlGrey, P.primrose, P.maroon];

const info = (id: VehicleId, name: string, kind: VehicleKind, L: number, W: number, H: number, weight: number, paints: readonly number[] = CAR_PAINTS): VehicleInfo => ({ id, name, kind, L, W, H, weight, paints });

/** The catalogue, in the studio's order. */
export const VEHICLES: readonly VehicleInfo[] = [
  info('ado16', 'BMC 1100 saloon', 'car', 3.73, 1.53, 1.35, 16),
  info('minor', 'Morris Minor 1000', 'car', 3.76, 1.52, 1.52, 13),
  info('traveller', 'Minor Traveller', 'car', 3.78, 1.52, 1.55, 4),
  info('anglia', 'Anglia 105E', 'car', 3.91, 1.42, 1.42, 11),
  info('mini', 'Mini', 'car', 3.05, 1.41, 1.35, 10),
  info('cortina', 'Cortina Mk 1', 'car', 4.27, 1.59, 1.44, 7),
  info('farina', 'Farina saloon (A55/A60)', 'car', 4.44, 1.61, 1.49, 7),
  info('minx', 'Hillman Minx', 'car', 4.12, 1.54, 1.49, 5),
  info('imp', 'Hillman Imp', 'car', 3.53, 1.53, 1.38, 4),
  info('herald', 'Triumph Herald', 'car', 3.86, 1.52, 1.32, 6),
  info('victor', 'Vauxhall Victor FB', 'car', 4.39, 1.63, 1.42, 6),
  info('rover', 'Rover P4', 'car', 4.53, 1.68, 1.6, 3, [P.black, P.smokeGrey, P.maroon, P.connaughtGreen, P.pearlGrey]),
  info('landrover', 'Land Rover Series II', 'car', 3.62, 1.68, 1.97, 4, [P.pastelGreen, P.bronzeGreen, P.smokeGrey]),
  info('minorvan', 'Minor van (Post Office)', 'van', 3.78, 1.52, 1.7, 3, [P.postOfficeRed, P.postOfficeRed, P.telephoneGreen]),
  info('bedford', 'Bedford CA van', 'van', 3.91, 1.78, 1.9, 4, [P.cream, P.goodwoodGreen, P.maroon, P.islandBlue, P.oldEnglishWhite]),
  info('thames', 'Thames 400E van', 'van', 4.27, 1.85, 1.98, 3, [P.islandBlue, P.pearlGrey, P.ermineWhite, P.connaughtGreen]),
  info('flatbed', 'Flatbed lorry', 'lorry', 6.5, 2.29, 2.5, 2, [P.connaughtGreen, P.tartanRed, P.trafalgarBlue]),
  info('coal', 'Coal lorry', 'lorry', 6.0, 2.29, 2.5, 1, [P.black, P.bronzeGreen]),
  info('float', 'Milk float', 'van', 3.4, 1.45, 1.95, 1, [P.cream, P.goodwoodGreen]),
  info('decker', 'Double-decker (Western National)', 'bus', 8.23, 2.44, 4.04, 0, [P.tillingGreen]),
  info('single', 'Single-decker (Western National)', 'bus', 9.14, 2.44, 3.0, 0, [P.tillingGreen]),
  info('coach', 'Touring coach', 'bus', 9.1, 2.44, 3.05, 0, [P.cream]),
  info('combo', 'Motorcycle and sidecar', 'small', 2.2, 1.6, 1.1, 1, [P.black, P.maroon]),
  info('scooter', 'Scooter', 'small', 1.8, 0.7, 1.1, 1, [P.islandBlue, P.cream, P.limeGreen]),
  info('bicycle', 'Bicycle', 'small', 1.8, 0.55, 1.0, 0, [P.black, P.maroon, P.goodwoodGreen]),
  info('pram', 'Pram', 'small', 1.1, 0.55, 1.0, 0, [P.trafalgarBlue, P.maroon, P.cream]),
  info('handcart', 'Hand cart', 'small', 2.3, 0.9, 0.9, 0, [P.goodwoodGreen, P.tartanRed]),
  // Gull Britannia: (garrison) a Soviet medium tank of the 1950s as a 1967 garrison has one, generic to its type (no
  // maker's mark): its hull and tracks are L × W; the gun reaches 2.9 m past the nose. Weight 0: never in the street's mix.
  info('tank', 'Medium tank (the garrison’s)', 'lorry', 6.45, 3.27, 2.33, 0, [GARRISON_GREEN]),
];

export const VEHICLE: Record<VehicleId, VehicleInfo> = Object.fromEntries(VEHICLES.map((v) => [v.id, v])) as Record<VehicleId, VehicleInfo>;

// ------------------------------------------------------------------ cars from their side profile

interface CarSpec {
  L: number;
  W: number;
  /** Tyre radius and the axles (z from the nose). */
  r: number;
  axles: [number, number];
  /** The body's top line, nose to tail (wing line, bonnet, belt, boot). */
  top: [number, number][];
  /** The glasshouse, a closed outline: belt at the screen's foot, screen, roof, rear screen, belt behind. */
  cabin: [number, number][];
  /** Where the roof (body colour) starts over the glass, and the B-pillars (z) between the side windows. */
  roofY: number;
  bPillars: number[];
  /** How far the glass is set in from each side (tumblehome). */
  inset?: number;
  sill?: number;
  noseY?: number;
  tailY?: number;
  bumperY: number;
  lamps: { y: number; x: number; r?: number; z?: number };
  grille: { w: number; h: number; y: number; slats?: number; role?: 'chrome' | 'trim' };
  tails: { y: number; x: number; round?: boolean };
  /** Rear plate height (a square plate under the boot on some). */
  rearPlateY?: number;
  smooth?: boolean;
}

function carFromSpec(k: Kit, s: CarSpec): void {
  const { L, W, r } = s;
  const sill = s.sill ?? 0.26;
  const inset = s.inset ?? 0.13;
  k.profile('body', bodyShape(s.top, L, s.axles, r + 0.05, sill, { noseY: s.noseY, tailY: s.tailY, smooth: s.smooth, archY: r }), W, 0.07);
  // The glass, set in; the roof over it in the body's colour (the cabin clipped above the window tops); pillars.
  const gw = W - 2 * inset;
  k.profile('glass', polyShape(s.cabin, 0.025), gw, 0.03);
  const roof = clipAbove(s.cabin, s.roofY);
  if (roof.length >= 3) k.profile('body', polyShape(roof.map(([z, y]) => [z, y + 0.012] as [number, number]), 0.025), gw + 0.03, 0.03);
  const belt = Math.min(s.cabin[0]![1], s.cabin[s.cabin.length - 1]![1]);
  const px = gw / 2 + 0.008;
  if (!k.far) {
    // A-pillar along the screen's edge, C-pillar along the rear screen's, and the B-pillars upright.
    const a0 = s.cabin[0]!;
    const a1 = s.cabin[1]!;
    const c0 = s.cabin[s.cabin.length - 1]!;
    const c1 = s.cabin[s.cabin.length - 2]!;
    for (const x of [-px, px]) {
      k.strut('body', a0[0] + 0.04, a0[1], a1[0] + 0.03, Math.min(a1[1], s.roofY), 0.02, 0.07, x);
      k.strut('body', c0[0] - 0.04, c0[1], c1[0] - 0.03, Math.min(c1[1], s.roofY), 0.02, 0.09, x);
      for (const b of s.bPillars) k.strut('body', b, belt, b, s.roofY, 0.02, 0.08, x);
    }
  }
  // Wheels, bumpers, grille, lamps, plates.
  const track = W - 0.2;
  for (const a of s.axles) k.axle(a, r, track, 0.17);
  k.bumper(-0.03, s.bumperY, W - 0.04, true);
  k.bumper(L + 0.03, s.bumperY, W - 0.04, false);
  const g = s.grille;
  k.box(g.role ?? 'chrome', g.w, g.h, 0.05, 0, g.y, 0.0);
  if (!k.far && g.slats) for (let i = 0; i < g.slats; i++) k.box('black', g.w - 0.04, (g.h / g.slats) * 0.4, 0.02, 0, g.y - g.h / 2 + (g.h / g.slats) * (i + 0.5), -0.022);
  k.headlamps(s.lamps.z ?? -0.01, s.lamps.y, s.lamps.x, s.lamps.r);
  for (const sx of [-1, 1]) {
    if (s.tails.round) k.cyl('tail', 0.06, 0.06, 0.04, 'z', sx * s.tails.x, s.tails.y, L, 10);
    else k.box('tail', 0.12, 0.09, 0.04, sx * s.tails.x, s.tails.y, L);
  }
  k.plate(-0.08, s.bumperY - 0.01, true);
  k.plate(L + 0.02, s.rearPlateY ?? s.bumperY + 0.17, false, 0.36, 0.1, 5);
}

const SPECS: Partial<Record<VehicleId, CarSpec>> = {
  ado16: {
    L: 3.73, W: 1.53, r: 0.265, axles: [0.62, 3.0],
    top: [[0.03, 0.6], [0.25, 0.74], [0.95, 0.8], [3.3, 0.84], [3.71, 0.85]],
    cabin: [[0.98, 0.8], [1.5, 1.27], [1.66, 1.345], [2.95, 1.345], [3.12, 1.27], [3.27, 0.84]],
    roofY: 1.28, bPillars: [2.05],
    bumperY: 0.4, lamps: { y: 0.64, x: 0.56, r: 0.085 }, grille: { w: 0.86, h: 0.2, y: 0.56, slats: 4 },
    tails: { y: 0.72, x: 0.62 }, rearPlateY: 0.6,
  },
  minor: {
    L: 3.76, W: 1.52, r: 0.3, axles: [0.72, 2.9],
    top: [[0.04, 0.5], [0.3, 0.6], [0.9, 0.7], [1.15, 0.84], [3.15, 0.88], [3.5, 0.74], [3.74, 0.56]],
    cabin: [[1.12, 0.84], [1.52, 1.34], [1.82, 1.49], [2.6, 1.51], [3.05, 1.33], [3.38, 0.9]],
    roofY: 1.33, bPillars: [2.15], tailY: 0.52,
    bumperY: 0.38, lamps: { y: 0.77, x: 0.58, r: 0.085, z: 0.09 }, grille: { w: 0.4, h: 0.32, y: 0.56, slats: 5 },
    tails: { y: 0.62, x: 0.6 }, rearPlateY: 0.52,
  },
  anglia: {
    L: 3.91, W: 1.42, r: 0.28, axles: [0.72, 3.02],
    top: [[0.03, 0.6], [0.2, 0.73], [1.3, 0.84], [3.0, 0.86], [3.6, 0.9], [3.89, 0.88]],
    // The rear window raked the other way: its top (2.99) further back than its foot (2.76).
    cabin: [[1.32, 0.84], [1.86, 1.35], [2.0, 1.42], [2.99, 1.42], [2.76, 0.88]],
    roofY: 1.33, bPillars: [2.45],
    bumperY: 0.4, lamps: { y: 0.66, x: 0.5, r: 0.09 }, grille: { w: 0.78, h: 0.18, y: 0.55, slats: 3 },
    tails: { y: 0.78, x: 0.58 }, rearPlateY: 0.6,
  },
  mini: {
    L: 3.05, W: 1.41, r: 0.24, axles: [0.48, 2.52],
    top: [[0.03, 0.58], [0.16, 0.72], [0.65, 0.8], [2.9, 0.86], [3.03, 0.82]],
    cabin: [[0.68, 0.82], [1.05, 1.27], [1.16, 1.35], [2.55, 1.35], [2.74, 1.22], [2.88, 0.86]],
    roofY: 1.27, bPillars: [1.75], sill: 0.24,
    bumperY: 0.36, lamps: { y: 0.66, x: 0.5, r: 0.085 }, grille: { w: 0.56, h: 0.2, y: 0.53, slats: 4 },
    tails: { y: 0.66, x: 0.6 }, rearPlateY: 0.52,
  },
  cortina: {
    L: 4.27, W: 1.59, r: 0.29, axles: [0.78, 3.27],
    top: [[0.03, 0.66], [0.15, 0.78], [1.3, 0.84], [3.6, 0.86], [4.25, 0.86]],
    cabin: [[1.4, 0.86], [1.88, 1.38], [1.98, 1.44], [3.05, 1.44], [3.15, 1.38], [3.55, 0.86]],
    roofY: 1.36, bPillars: [2.48], smooth: true,
    bumperY: 0.42, lamps: { y: 0.64, x: 0.6, r: 0.085 }, grille: { w: 1.36, h: 0.2, y: 0.64, slats: 3 },
    tails: { y: 0.7, x: 0.6, round: true },
  },
  farina: {
    L: 4.44, W: 1.61, r: 0.31, axles: [0.8, 3.35],
    top: [[0.03, 0.66], [0.22, 0.8], [1.4, 0.86], [3.4, 0.88], [4.0, 0.93], [4.42, 0.97]],
    cabin: [[1.46, 0.86], [1.96, 1.4], [2.12, 1.49], [3.15, 1.49], [3.5, 1.3], [3.74, 0.9]],
    roofY: 1.4, bPillars: [2.6],
    bumperY: 0.42, lamps: { y: 0.7, x: 0.6, r: 0.09 }, grille: { w: 0.78, h: 0.3, y: 0.6, slats: 5 },
    tails: { y: 0.86, x: 0.66 },
  },
  minx: {
    L: 4.12, W: 1.54, r: 0.3, axles: [0.76, 3.2],
    top: [[0.03, 0.66], [0.25, 0.8], [1.3, 0.86], [3.5, 0.88], [3.95, 0.9], [4.1, 0.88]],
    cabin: [[1.36, 0.86], [1.86, 1.4], [2.02, 1.49], [2.95, 1.49], [3.34, 1.26], [3.55, 0.88]],
    roofY: 1.4, bPillars: [2.45],
    bumperY: 0.42, lamps: { y: 0.7, x: 0.57, r: 0.09 }, grille: { w: 0.7, h: 0.24, y: 0.58, slats: 5 },
    tails: { y: 0.8, x: 0.62 },
  },
  imp: {
    L: 3.53, W: 1.53, r: 0.265, axles: [0.62, 2.7],
    top: [[0.03, 0.56], [0.2, 0.66], [0.9, 0.74], [3.0, 0.82], [3.51, 0.8]],
    cabin: [[0.95, 0.74], [1.45, 1.3], [1.56, 1.38], [2.6, 1.38], [3.22, 1.18], [3.34, 0.82]],
    roofY: 1.3, bPillars: [2.05],
    bumperY: 0.36, lamps: { y: 0.58, x: 0.55, r: 0.085 }, grille: { w: 1.0, h: 0.04, y: 0.5 },
    tails: { y: 0.66, x: 0.6 }, rearPlateY: 0.56,
  },
  herald: {
    L: 3.86, W: 1.52, r: 0.28, axles: [0.58, 2.9],
    top: [[0.03, 0.62], [0.12, 0.72], [1.3, 0.8], [3.3, 0.82], [3.62, 0.87], [3.84, 0.9]],
    cabin: [[1.36, 0.8], [1.8, 1.26], [1.9, 1.32], [2.9, 1.32], [3.02, 1.26], [3.2, 0.82]],
    roofY: 1.25, bPillars: [2.38], noseY: 0.5,
    bumperY: 0.38, lamps: { y: 0.64, x: 0.58, r: 0.085 }, grille: { w: 0.7, h: 0.14, y: 0.52, slats: 3 },
    tails: { y: 0.8, x: 0.62 }, rearPlateY: 0.56,
  },
  victor: {
    L: 4.39, W: 1.63, r: 0.29, axles: [0.78, 3.32],
    top: [[0.03, 0.66], [0.2, 0.8], [1.45, 0.84], [3.6, 0.86], [4.37, 0.85]],
    cabin: [[1.5, 0.84], [2.0, 1.36], [2.12, 1.42], [3.05, 1.42], [3.44, 1.2], [3.7, 0.86]],
    roofY: 1.34, bPillars: [2.6],
    bumperY: 0.42, lamps: { y: 0.66, x: 0.62, r: 0.09 }, grille: { w: 1.3, h: 0.16, y: 0.6, slats: 3 },
    tails: { y: 0.74, x: 0.66 },
  },
  rover: {
    L: 4.53, W: 1.68, r: 0.33, axles: [0.8, 3.57],
    top: [[0.03, 0.7], [0.3, 0.88], [1.35, 0.96], [3.5, 0.98], [4.2, 0.88], [4.51, 0.7]],
    cabin: [[1.46, 0.96], [1.9, 1.47], [2.1, 1.6], [3.2, 1.6], [3.74, 1.3], [4.0, 0.99]],
    roofY: 1.47, bPillars: [2.75], tailY: 0.6,
    bumperY: 0.46, lamps: { y: 0.82, x: 0.6, r: 0.1 }, grille: { w: 0.44, h: 0.44, y: 0.72, slats: 7 },
    tails: { y: 0.82, x: 0.68 }, rearPlateY: 0.66,
  },
};

/** The Minor's humped front wings standing above the low bonnet, with the headlamps in their fronts. */
function minorWings(k: Kit): void {
  const r = 0.3;
  const top: [number, number][] = [[0.06, 0.66], [0.2, 0.85], [0.5, 0.87], [0.95, 0.82], [1.3, 0.84]];
  for (const sx of [-1, 1]) k.profile('body', bodyShape(top, 1.34, [0.72], r + 0.05, 0.26, { noseY: 0.46, tailY: 0.7, archY: r }), 0.36, 0.08, sx * (k.W / 2 - 0.18));
}

/** The Minor's front half (saloon, Traveller, van). */
function minorFront(k: Kit): void {
  minorWings(k);
}

function mini(k: Kit): void {
  carFromSpec(k, SPECS.mini!);
  if (k.far) return;
  // The external seams: a vertical flange at each A-pillar and a lip along each sill; sliding side windows' runner.
  k.pair('body', 0.03, 0.52, 0.03, k.W / 2 + 0.005, 0.56, 0.66);
  k.pair('body', 0.03, 0.03, 2.0, k.W / 2 + 0.005, 0.27, 1.52);
}

function anglia(k: Kit): void {
  carFromSpec(k, SPECS.anglia!);
  // The crease along the flanks.
  if (!k.far) k.pair('chrome', 0.015, 0.02, 2.6, k.W / 2 + 0.002, 0.72, 2.3);
}

function farina(k: Kit): void {
  carFromSpec(k, SPECS.farina!);
  // Long straight fins from the rear doors to the tail.
  for (const sx of [-1, 1]) k.strut('body', 3.3, 0.9, 4.42, 1.03, 0.05, 0.08, sx * (k.W / 2 - 0.05));
}

function herald(k: Kit): void {
  carFromSpec(k, SPECS.herald!);
  for (const sx of [-1, 1]) k.strut('body', 3.2, 0.84, 3.84, 0.96, 0.05, 0.06, sx * (k.W / 2 - 0.06));
}

function minx(k: Kit): void {
  carFromSpec(k, SPECS.minx!);
  for (const sx of [-1, 1]) k.strut('body', 3.4, 0.86, 4.1, 0.95, 0.04, 0.06, sx * (k.W / 2 - 0.05));
  if (!k.far) k.pair('chrome', 0.015, 0.02, 3.0, k.W / 2 + 0.002, 0.66, 2.1);
}

function minor(k: Kit): void {
  carFromSpec(k, SPECS.minor!);
  minorFront(k);
}

function traveller(k: Kit): void {
  const s: CarSpec = {
    ...SPECS.minor!,
    L: 3.78,
    top: [[0.04, 0.5], [0.3, 0.6], [0.9, 0.7], [1.15, 0.84], [3.7, 0.88], [3.77, 0.86]],
    cabin: [[1.12, 0.84], [1.52, 1.34], [1.82, 1.49], [3.72, 1.5], [3.76, 0.88]],
    roofY: 1.38,
    bPillars: [2.15],
    tailY: 0.8,
    rearPlateY: 0.54,
  };
  carFromSpec(k, s);
  minorFront(k);
  // The ash frame outside the rear body: rails along it and uprights between the windows.
  const x = k.W / 2 - 0.13 + 0.02;
  for (const sx of [-1, 1]) {
    for (const y of [0.88, 1.2, 1.46]) k.box('wood', 0.04, 0.06, 1.66, sx * (y === 0.88 ? k.W / 2 + 0.01 : x), y, 2.93);
    for (const zz of [2.12, 2.7, 3.25, 3.74]) k.box('wood', 0.04, 0.62, 0.06, sx * x, 1.17, zz);
  }
  for (const y of [0.9, 1.46]) k.box('wood', k.W - 0.2, 0.06, 0.04, 0, y, 3.78);
  k.box('wood', 0.06, 0.6, 0.04, 0, 1.18, 3.78);
}

function minorVan(k: Kit): void {
  const s: CarSpec = {
    ...SPECS.minor!,
    L: 3.78,
    top: [[0.04, 0.5], [0.3, 0.6], [0.9, 0.7], [1.15, 0.84], [1.95, 0.88]],
    cabin: [[1.12, 0.84], [1.52, 1.34], [1.82, 1.49], [2.0, 1.5], [2.0, 0.86]],
    roofY: 1.38,
    bPillars: [],
    tailY: 0.6,
    rearPlateY: 0.5,
  };
  carFromSpec(k, s);
  minorFront(k);
  // The box body behind the cab: tall, square, rounded at the roof's edge; two doors at the back.
  k.profile('body', polyShape([[1.95, 0.27], [3.77, 0.27], [3.77, 1.58], [3.7, 1.68], [2.05, 1.7], [1.95, 1.6]], 0.02), k.W, 0.05);
  if (!k.far) {
    k.box('trim', 0.02, 1.2, 0.02, 0, 0.95, 3.785);
    // Plain gold lettering on the side (no crown or cipher): a strip of letters.
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) k.box('cream', 0.006, 0.08, 0.1, sx * (k.W / 2 + 0.002), 1.15, 2.2 + i * 0.16);
  }
}

function landRover(k: Kit): void {
  const W = k.W;
  const r = 0.38;
  // Chassis and the flat-sided body: wings and bonnet to the bulkhead, the tub behind.
  k.box('black', W - 0.4, 0.18, 3.5, 0, 0.5, 1.81);
  k.profile('body', polyShape([[0.08, 0.52], [0.08, 1.0], [1.22, 1.04], [1.22, 0.52]]), W, 0.02);
  // The grille panel set back between the wings, a mesh in the middle and the lamps either side.
  k.box('trim', 0.6, 0.38, 0.04, 0, 0.78, 0.07);
  k.headlamps(0.06, 0.82, 0.5, 0.09);
  // Spare wheel on the bonnet.
  k.cyl('tyre', 0.34, 0.34, 0.18, 'y', 0, 1.11, 0.68, 12);
  if (!k.far) k.cyl('body', 0.18, 0.18, 0.2, 'y', 0, 1.12, 0.68, 8);
  // Flat windscreen in a frame, the cab with door tops, and a canvas tilt over the back.
  k.box('glass', W - 0.22, 0.46, 0.05, 0, 1.3, 1.24);
  k.box('body', W - 0.1, 0.06, 0.07, 0, 1.55, 1.24);
  k.pair('body', 0.06, 0.52, 0.07, W / 2 - 0.08, 1.3, 1.24);
  k.profile('body', polyShape([[1.24, 0.52], [1.24, 1.12], [3.6, 1.12], [3.6, 0.52]]), W - 0.02, 0.02);
  k.profile('canvas', polyShape([[1.28, 1.1], [1.28, 1.9], [1.36, 1.97], [3.55, 1.97], [3.62, 1.9], [3.62, 1.1]]), W - 0.06, 0.03);
  k.pair('glass', 0.02, 0.32, 0.5, W / 2 - 0.02, 1.48, 1.62);
  k.axle(0.65, r, W - 0.26, 0.2, false);
  k.axle(2.89, r, W - 0.26, 0.2, false);
  k.box('black', W - 0.1, 0.1, 0.1, 0, 0.5, 0.04);
  k.plate(-0.03, 0.62, true);
  k.plate(3.65, 0.7, false, 0.36, 0.1, 5);
}

/** A forward-control van's body (Bedford CA, Thames 400E): side profile, glass, sliding-door line. */
function fcVan(k: Kit, top: [number, number][], screen: [number, number][], axles: [number, number], r: number, lamps: { y: number; x: number }, grille: { w: number; h: number; y: number; slats: number }): void {
  const W = k.W;
  k.profile('body', bodyShape(top, k.L, axles, r + 0.05, 0.3, { noseY: 0.5, smooth: true, archY: r }), W, 0.08);
  // The screen, set just proud of the body's face, and the cab's side windows.
  k.profile('glass', polyShape(screen.map(([z, y]) => [z - 0.06, y + 0.02] as [number, number])), W - 0.22, 0.01);
  const sz = screen[2]![0];
  const sy0 = screen[0]![1] + 0.04;
  const sy1 = screen[1]![1] - 0.04;
  k.pair('glass', 0.02, sy1 - sy0, Math.max(0.2, sz - screen[1]![0] - 0.15), W / 2 + 0.002, (sy0 + sy1) / 2, (screen[1]![0] + sz) / 2 + 0.05);
  for (const a of axles) k.axle(a, r, W - 0.22, 0.2);
  k.bumper(0.02, 0.4, W - 0.04, true);
  k.bumper(k.L - 0.02, 0.4, W - 0.04, false);
  k.headlamps(0.06, lamps.y, lamps.x, 0.09);
  k.box('chrome', grille.w, grille.h, 0.04, 0, grille.y, 0.03);
  if (!k.far) for (let i = 0; i < grille.slats; i++) k.box('black', grille.w - 0.04, (grille.h / grille.slats) * 0.45, 0.02, 0, grille.y - grille.h / 2 + (grille.h / grille.slats) * (i + 0.5), 0.0);
  if (!k.far) {
    // The sliding door's lines, the rear doors' split.
    k.pair('trim', 0.01, 1.0, 0.02, W / 2 + 0.003, 1.0, sz + 0.05);
    k.box('trim', 0.02, 1.3, 0.02, 0, 1.0, k.L + 0.005);
  }
  for (const sx of [-1, 1]) k.box('tail', 0.1, 0.12, 0.04, sx * (W / 2 - 0.12), 0.72, k.L);
  k.plate(-0.03, 0.42, true);
  k.plate(k.L + 0.03, 0.62, false, 0.36, 0.1, 5);
}

function bedford(k: Kit): void {
  // The pug nose: a short snub bonnet under a deep one-piece screen, the box behind.
  fcVan(k, [[0.03, 0.62], [0.14, 0.8], [0.42, 0.93], [0.56, 1.0], [1.02, 1.76], [1.3, 1.88], [3.82, 1.9], [3.9, 1.84]], [[0.56, 1.0], [1.0, 1.74], [1.55, 1.74], [1.55, 1.0]], [0.56, 2.85], 0.3, { y: 0.78, x: 0.62 }, { w: 0.6, h: 0.26, y: 0.72, slats: 4 });
}

function thames(k: Kit): void {
  // A wide, rounded nose with a two-part flat screen and the lamps low in its face.
  fcVan(k, [[0.03, 0.7], [0.05, 1.02], [0.2, 1.18], [0.28, 1.22], [0.62, 1.8], [0.95, 1.96], [4.2, 1.98], [4.26, 1.9]], [[0.28, 1.22], [0.6, 1.78], [1.3, 1.78], [1.3, 1.22]], [0.62, 3.2], 0.32, { y: 0.74, x: 0.64 }, { w: 0.9, h: 0.22, y: 0.98, slats: 3 });
  if (!k.far) k.box('trim', 0.03, 0.56, 0.02, 0, 1.5, 0.42);
}

/** A forward-control lorry (a tilted cab, Bedford TK style): the cab, chassis, a wooden bed; coal or a flat load. */
function lorry(k: Kit, coal: boolean): void {
  const W = k.W;
  const r = 0.46;
  const cabL = 1.75;
  k.profile('body', polyShape([[0.0, 0.62], [0.0, 1.55], [0.14, 2.42], [0.3, 2.5], [cabL, 2.5], [cabL, 0.62]], 0.02), W, 0.06);
  k.profile('glass', polyShape([[-0.02, 1.62], [0.12, 2.3], [0.3, 2.34], [0.3, 1.62]]), W - 0.2, 0.01);
  k.pair('glass', 0.02, 0.6, 0.6, W / 2 + 0.002, 1.95, 0.75);
  k.box('chrome', 1.0, 0.3, 0.04, 0, 1.0, 0.0);
  k.headlamps(0.0, 0.86, 0.85, 0.1);
  k.box('black', W, 0.18, 0.12, 0, 0.62, 0.02);
  k.plate(-0.04, 0.62, true);
  // Chassis rails and the bed; drop sides.
  k.box('black', 0.9, 0.24, k.L - cabL, 0, 0.82, cabL + (k.L - cabL) / 2);
  const bedL = k.L - cabL - 0.15;
  const bz = cabL + 0.15 + bedL / 2;
  k.box('wood', W, 0.1, bedL, 0, 1.1, bz);
  k.pair(coal ? 'body' : 'wood', 0.06, 0.4, bedL, W / 2 - 0.03, 1.35, bz);
  k.box(coal ? 'body' : 'wood', W, 0.4, 0.06, 0, 1.35, k.L - 0.03);
  k.box('body', W - 0.1, 0.5, 0.08, 0, 1.4, cabL + 0.1);
  if (coal) {
    // Hundredweight sacks stood in rows.
    const cols = k.far ? 3 : 5;
    const rows = k.far ? 4 : 7;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) k.sphere('load', 0.22, 1, 1.5, 0.9, -W / 2 + 0.25 + (i * (W - 0.5)) / (cols - 1), 1.45, cabL + 0.45 + (j * (bedL - 0.6)) / (rows - 1), 6);
  } else {
    // Crates and a tarpaulin-covered load.
    k.box('wood', 1.0, 0.6, 1.2, -0.4, 1.45, cabL + 1.2);
    k.box('wood', 0.8, 0.5, 0.9, 0.5, 1.4, cabL + 1.4);
    k.box('canvas', 1.9, 0.7, 1.6, 0, 1.5, k.L - 1.2);
  }
  k.axle(0.9, r, W - 0.3, 0.26, false);
  k.axle(4.3, r, W - 0.5, 0.42, false);
  for (const sx of [-1, 1]) k.box('tail', 0.12, 0.1, 0.04, sx * (W / 2 - 0.15), 0.9, k.L);
  k.plate(k.L + 0.04, 0.88, false, 0.36, 0.1, 5);
}

function milkFloat(k: Kit): void {
  const W = k.W;
  const r = 0.22;
  k.box('black', W - 0.2, 0.2, k.L - 0.2, 0, 0.36, k.L / 2);
  k.box('body', W, 0.12, k.L - 0.1, 0, 0.52, k.L / 2);
  // The cab's front: a low panel and a screen under the roof; the roof over all on four posts.
  k.profile('body', polyShape([[0.04, 0.46], [0.04, 1.05], [0.12, 1.12], [0.75, 1.12], [0.75, 0.46]]), W, 0.04);
  k.box('glass', W - 0.2, 0.55, 0.03, 0, 1.42, 0.1);
  k.box('cream', W + 0.06, 0.08, k.L - 0.1, 0, 1.93, k.L / 2);
  for (const zz of [0.08, k.L - 0.12]) k.pair('body', 0.06, 0.82, 0.06, W / 2 - 0.03, 1.5, zz);
  // Crates of bottles on the deck.
  for (let i = 0; i < (k.far ? 2 : 4); i++) {
    for (const sx of [-1, 1]) {
      k.box('cream', 0.5, 0.3, 0.42, sx * 0.34, 0.74, 1.0 + i * (k.far ? 1.0 : 0.55));
      if (!k.far) k.box('white', 0.44, 0.12, 0.36, sx * 0.34, 0.95, 1.0 + i * 0.55);
    }
  }
  k.headlamps(0.02, 0.9, 0.5, 0.07);
  k.axle(0.55, r, W - 0.16, 0.14, false);
  k.axle(2.65, r, W - 0.16, 0.14, false);
  k.plate(-0.03, 0.62, true, 0.4, 0.1, 5);
  k.plate(k.L + 0.03, 0.62, false, 0.36, 0.1, 5);
}

/** Destination box at the front: a black blind with a cream line of words. */
function destination(k: Kit, y: number, zNose: number, w = 1.1): void {
  k.box('black', w, 0.26, 0.05, 0, y, zNose);
  if (!k.far) k.box('cream', w * 0.8, 0.07, 0.02, 0, y, zNose - 0.03);
}

/** Gold-on-green fleetname, as a strip of letters along a side (WESTERN NATIONAL: 15 letters and a space). */
function fleetname(k: Kit, y: number, z0: number): void {
  if (k.far) return;
  for (const sx of [-1, 1]) for (let i = 0; i < 16; i++) if (i !== 7) k.box('cream', 0.006, 0.12, 0.11, sx * (k.W / 2 + 0.006), y, z0 + i * 0.16);
}

function decker(k: Kit): void {
  // A Lodekka-like half-cab: low height (4.04 m), the driver's cab on the offside beside the bonnet and radiator,
  // the upper deck over both, an open rear platform on the nearside; Tilling green with two cream bands.
  const W = k.W;
  const L = k.L;
  const r = 0.5;
  // Lower deck, behind the front axle; in front of it the bonnet (nearside, low) and the driver's cab (offside).
  k.profile('body', bodyShape([[2.15, 2.2], [L - 0.05, 2.2]], L, [6.1], r + 0.08, 0.34, { smooth: false, noseY: 2.2, archY: r, start: 2.15 }), W, 0.05);
  k.profile('body', bodyShape([[0.15, 1.38], [1.3, 1.38], [1.3, 2.2], [2.2, 2.2]], 2.2, [1.6], r + 0.08, 0.34, { smooth: false, noseY: 1.38, archY: r, start: 0.15 }), W / 2, 0.03, -W / 4);
  k.profile('body', bodyShape([[0.15, 2.2], [2.2, 2.2]], 2.2, [1.6], r + 0.08, 0.34, { smooth: false, noseY: 2.2, archY: r, start: 0.15 }), W / 2, 0.03, W / 4);
  // Upper deck, over the cab too, with a rounded roof.
  k.profile('body', polyShape([[0.25, 2.2], [0.25, 3.62], [0.42, 3.92], [0.75, 4.04], [L - 0.5, 4.04], [L - 0.12, 3.86], [L - 0.04, 3.5], [L - 0.04, 2.2]], 0.03), W, 0.06);
  // The front: the bonnet and radiator on the nearside, the cab on the offside.
  k.box('chrome', 0.8, 0.7, 0.05, -W / 4, 0.9, 0.14);
  if (!k.far) for (let i = 0; i < 6; i++) k.box('black', 0.72, 0.04, 0.02, -W / 4, 0.62 + i * 0.11, 0.11);
  k.box('glass', W / 2 - 0.12, 0.7, 0.04, W / 4, 1.62, 0.14);
  k.headlamps(0.14, 0.95, 1.0, 0.1);
  // Windows: lower deck, upper deck (wrapping round the front), the cab's side window.
  const gl = (y0: number, y1: number, z0: number, z1: number) => k.pair('glass', 0.02, y1 - y0, z1 - z0, W / 2 + 0.002, (y0 + y1) / 2, (z0 + z1) / 2);
  gl(1.32, 1.98, 1.55, 7.2);
  gl(2.66, 3.48, 0.45, 7.75);
  gl(1.3, 1.9, 0.45, 1.25);
  k.box('glass', W - 0.2, 0.78, 0.04, 0, 3.08, 0.23);
  k.box('glass', W - 0.3, 0.7, 0.04, 0, 3.08, L - 0.02);
  if (!k.far) for (let i = 1; i < 6; i++) k.pair('body', 0.025, 0.82, 0.1, W / 2 + 0.006, 3.07, 0.45 + i * 1.22);
  if (!k.far) for (let i = 1; i < 5; i++) k.pair('body', 0.025, 0.68, 0.1, W / 2 + 0.006, 1.65, 1.55 + i * 1.13);
  // The open platform at the back on the nearside, its pole, and the cream bands.
  k.box('black', 0.85, 1.85, 0.95, -W / 2 + 0.4, 1.3, L - 0.48);
  k.cyl('chrome', 0.025, 0.025, 1.8, 'y', -W / 2 + 0.08, 1.3, L - 0.95, 6);
  k.box('cream', W + 0.03, 0.2, L - 0.3, 0, 2.28, L / 2 + 0.12);
  k.box('cream', W + 0.03, 0.1, L - 0.3, 0, 3.58, L / 2 + 0.12);
  k.box('cream', W - 0.3, 0.2, 0.03, 0, 2.28, 0.235);
  destination(k, 3.7, 0.24);
  fleetname(k, 0.95, 2.3);
  k.box('black', W + 0.02, 0.18, L - 1.5, 0, 0.45, L / 2 + 0.7);
  k.axle(1.6, r, W - 0.3, 0.28, false);
  k.axle(6.1, r, W - 0.5, 0.45, false);
  for (const sx of [-1, 1]) k.box('tail', 0.12, 0.12, 0.04, sx * (W / 2 - 0.12), 0.7, L);
  k.plate(-0.04, 0.5, true);
  k.plate(L + 0.04, 0.7, false);
}

function singleDecker(k: Kit): void {
  const W = k.W;
  const L = k.L;
  const r = 0.5;
  k.profile('body', bodyShape([[0.06, 2.6], [0.4, 2.95], [0.8, 3.0], [L - 0.8, 3.0], [L - 0.2, 2.85], [L - 0.04, 2.5]], L, [1.75, 6.6], r + 0.08, 0.34, { noseY: 1.9, tailY: 1.8, archY: r }), W, 0.08);
  k.box('glass', W - 0.25, 1.0, 0.05, 0, 1.95, 0.0);
  const gl = (y0: number, y1: number, z0: number, z1: number) => k.pair('glass', 0.02, y1 - y0, z1 - z0, W / 2 + 0.002, (y0 + y1) / 2, (z0 + z1) / 2);
  gl(1.55, 2.5, 1.4, L - 0.6);
  if (!k.far) for (let i = 1; i < 7; i++) k.pair('body', 0.025, 0.96, 0.1, W / 2 + 0.006, 2.02, 1.4 + i * 1.1);
  // The entrance at the front on the nearside: a glazed door.
  k.box('glass', 0.03, 1.9, 0.85, -W / 2 - 0.003, 1.35, 0.85);
  k.box('glass', W - 0.4, 0.6, 0.04, 0, 2.1, L + 0.01);
  k.box('cream', W + 0.03, 0.14, L - 0.3, 0, 1.38, L / 2);
  k.box('chrome', 1.0, 0.36, 0.04, 0, 0.82, 0.0);
  k.headlamps(0.0, 0.85, 0.9, 0.1);
  destination(k, 2.72, -0.01, 1.3);
  fleetname(k, 1.05, 2.6);
  k.box('black', W + 0.02, 0.16, L - 0.4, 0, 0.44, L / 2);
  k.axle(1.75, r, W - 0.3, 0.28, false);
  k.axle(6.6, r, W - 0.5, 0.45, false);
  for (const sx of [-1, 1]) k.box('tail', 0.12, 0.12, 0.04, sx * (W / 2 - 0.12), 0.7, L);
  k.plate(-0.04, 0.5, true);
  k.plate(L + 0.04, 0.7, false);
}

function coach(k: Kit): void {
  const W = k.W;
  const L = k.L;
  const r = 0.48;
  k.profile('body', bodyShape([[0.08, 2.4], [0.5, 2.95], [1.2, 3.05], [L - 1.0, 3.05], [L - 0.3, 2.85], [L - 0.04, 2.4]], L, [1.8, 6.6], r + 0.08, 0.34, { noseY: 1.6, tailY: 1.6, archY: r }), W, 0.12);
  // The raked, curved screen; side windows; curved glass lights along the roof's edges.
  k.profile('glass', polyShape([[-0.01, 1.45], [0.2, 2.5], [0.5, 2.9], [0.6, 2.9], [0.6, 1.45]]), W - 0.2, 0.02);
  k.pair('glass', 0.02, 0.85, L - 1.6, W / 2 + 0.002, 2.1, L / 2 + 0.3);
  if (!k.far) k.pair('glass', 0.05, 0.12, L - 2.4, W / 2 - 0.18, 3.0, L / 2 + 0.3);
  if (!k.far) for (let i = 1; i < 6; i++) k.pair('body', 0.025, 0.8, 0.08, W / 2 + 0.006, 2.1, 1.0 + i * 1.25);
  // A chrome waistband and a coloured flash along the side.
  k.pair('chrome', 0.02, 0.04, L - 0.2, W / 2 + 0.004, 1.6, L / 2);
  k.pair('flash', 0.02, 0.3, L - 2.0, W / 2 + 0.004, 1.2, L / 2 + 0.6);
  k.box('chrome', 1.4, 0.4, 0.05, 0, 0.9, 0.04);
  k.headlamps(0.04, 0.95, 0.95, 0.1);
  k.bumper(0.02, 0.5, W - 0.1, true);
  k.bumper(L - 0.02, 0.5, W - 0.1, false);
  k.axle(1.8, r, W - 0.3, 0.28, false);
  k.axle(6.6, r, W - 0.5, 0.45, false);
  for (const sx of [-1, 1]) k.box('tail', 0.12, 0.14, 0.04, sx * (W / 2 - 0.12), 0.8, L);
  k.plate(-0.04, 0.5, true);
  k.plate(L + 0.04, 0.8, false);
}

/** A big single with a boat-shaped sidecar on the left (nearside); the rider's seat, tank and handlebars. */
function combo(k: Kit): void {
  const r = 0.33;
  const mx = 0.35;
  k.wheel(0.35, r, mx, 0.1, false);
  k.wheel(1.75, r, mx, 0.12, false);
  k.box('body', 0.22, 0.28, 0.6, mx, 0.95, 0.95);
  k.box('black', 0.2, 0.36, 0.45, mx, 0.55, 1.05);
  k.box('seat', 0.22, 0.1, 0.5, mx, 1.0, 1.45);
  k.box('body', 0.26, 0.06, 0.6, mx, 0.72, 1.75);
  k.strut('chrome', 0.6, 0.98, 0.3, 0.35, 0.04, 0.04, mx);
  k.box('chrome', 0.7, 0.03, 0.03, mx, 1.1, 0.55);
  k.cyl('light', 0.08, 0.08, 0.1, 'z', mx, 0.95, 0.42, 8);
  k.cyl('chrome', 0.04, 0.04, 0.7, 'z', mx + 0.15, 0.4, 1.6, 6);
  // The sidecar: a boat body on its own wheel, a little screen.
  k.sphere('body', 0.5, 0.48, 0.42, 1.1, -0.42, 0.62, 1.2, 10);
  k.box('black', 0.5, 0.1, 0.6, -0.42, 0.98, 1.35);
  k.box('glass', 0.46, 0.2, 0.02, -0.42, 1.08, 0.95);
  k.wheel(1.35, 0.25, -0.75, 0.1, false);
  k.plate(1.98, 0.75, false, 0.3, 0.1, 5);
}

/** An Italian-style scooter: legshield, floor, enclosed rear, small wheels. */
function scooter(k: Kit): void {
  const r = 0.2;
  k.wheel(0.3, r, 0, 0.1, false);
  k.wheel(1.5, r, 0, 0.11, false);
  k.profile('body', polyShape([[0.36, 0.3], [0.36, 0.95], [0.48, 0.98], [0.5, 0.36], [1.05, 0.3], [1.1, 0.62], [1.3, 0.82], [1.72, 0.7], [1.78, 0.36], [1.05, 0.22]]), 0.42, 0.06);
  k.box('seat', 0.26, 0.08, 0.5, 0, 0.86, 1.3);
  k.strut('chrome', 0.36, 1.05, 0.3, 0.3, 0.04, 0.04, 0);
  k.box('chrome', 0.62, 0.03, 0.04, 0, 1.08, 0.36);
  k.cyl('light', 0.07, 0.07, 0.05, 'z', 0, 1.02, 0.32, 8);
  k.box('body', 0.16, 0.14, 0.42, 0, 0.42, 0.3);
}

// ------------------------------------------------------------------ the garrison's tank (Gull Britannia: garrison)

/** Lit segments of a seven-segment figure (a b c d e f g), for the white number on the turret. */
const SEGMENTS: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' };

/** Gull Britannia: (the lead, O-30) the tank's length, and how far back from its nose the turret ring's centre is (m). */
const TANK_L = 6.45;
const TANK_RING = 2.55;

/**
 * Gull Britannia: (the lead; owner, 14 Dec 2026: "the tank livery is floating, where it needs to be set on the tank
 * itself") The turret is a dome (tankTurret): its middle and half-axes (m; z from the nose). What is painted on it is
 * laid on its surface in small pieces, not held flat beside it: flat, the number stood 0.17 m off the dome at its top
 * and sank into it at its foot.
 */
const DOME = { y: 1.42, z: TANK_RING, rx: 1.12, ry: 0.88, rz: 1.18 };

/** How far out the dome's surface is (m from the centre line) at height y, zNose from the nose. */
function domeX(y: number, zNose: number): number {
  return DOME.rx * Math.sqrt(Math.max(0, 1 - ((y - DOME.y) / DOME.ry) ** 2 - ((zNose - DOME.z) / DOME.rz) ** 2));
}

/** The dome's top (m from the road) over (x, zNose); undefined beyond its edge. */
function domeTop(x: number, zNose: number): number | undefined {
  const a = 1 - (x / DOME.rx) ** 2 - ((zNose - DOME.z) / DOME.rz) ** 2;
  return a > 0 ? DOME.y + DOME.ry * Math.sqrt(a) : undefined;
}

/**
 * Paint on the turret's side `sx` (±1): triangles given as (y, zNose) corners, cut small and each corner put on the
 * dome's surface, a hair proud of it (the dome is drawn in flat facets up to 2 cm inside the true curve).
 */
function domePaint(k: Kit, sx: number, tris: readonly (readonly [number, number])[][], colour: number): void {
  const pos: number[] = [];
  const put = (p: readonly [number, number]) => pos.push(sx * (domeX(p[0], p[1]) + 0.008), p[0], k.z(p[1]));
  const cut = (t: readonly (readonly [number, number])[], depth: number): void => {
    const [a, b, c] = t as [readonly [number, number], readonly [number, number], readonly [number, number]];
    const long = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]));
    if (long <= 0.07 || depth >= 4) {
      // Facing out: seen from +x a turn from +y towards +z is anticlockwise.
      const out = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      const order = out === sx > 0 ? [a, b, c] : [a, c, b];
      for (const v of order) put(v);
      return;
    }
    const m = (u: readonly [number, number], v: readonly [number, number]): [number, number] => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
    const ab = m(a, b);
    const bc = m(b, c);
    const ca = m(c, a);
    cut([a, ab, ca], depth + 1);
    cut([ab, b, bc], depth + 1);
    cut([ca, bc, c], depth + 1);
    cut([ab, bc, ca], depth + 1);
  };
  for (const t of tris) cut(t, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  k.add('white', g, colour);
}

/** A rectangle (y0 to y1, z0 to z1 from the nose) as two triangles for domePaint. */
function rect(y0: number, y1: number, z0: number, z1: number): (readonly [number, number])[][] {
  return [
    [[y0, z0], [y1, z0], [y1, z1]],
    [[y0, z0], [y1, z1], [y0, z1]],
  ];
}

/** The turret's number, in white, painted on the side `sx` (±1) of the dome, centred at (y, zNose), figures `h` high. */
function turretNumber(k: Kit, text: string, sx: number, y: number, zNose: number, h: number): void {
  const w = h * 0.55;
  const t = h * 0.14;
  // Read from outside: seen from the right (+x) the reader's right is the nose (−z), so the digits run back to front
  // there and front to back on the left; a digit's right-hand strokes are on the reader's right.
  const side = -sx;
  const tris: (readonly [number, number])[][] = [];
  [...text].forEach((ch, i) => {
    const zc = zNose + side * (i - (text.length - 1) / 2) * (w + t * 2.2);
    const on = SEGMENTS[ch] ?? '';
    const seg = (c: string, dy: number, dz: number, vertical: boolean) => {
      if (!on.includes(c)) return;
      const hy = vertical ? (h / 2 - t * 0.4) / 2 : t / 2;
      const hz = vertical ? t / 2 : w / 2;
      const z = zc + (vertical ? dz * side : 0);
      tris.push(...rect(y + dy - hy, y + dy + hy, z - hz, z + hz));
    };
    seg('a', h / 2, 0, false);
    seg('g', 0, 0, false);
    seg('d', -h / 2, 0, false);
    seg('b', h / 4, w / 2, true);
    seg('c', -h / 4, w / 2, true);
    seg('f', h / 4, -w / 2, true);
    seg('e', -h / 4, -w / 2, true);
  });
  domePaint(k, sx, tris, 0xf2f0ea);
}

/** A round bar from a to b, each (x, y, zNose): r0 thick at a, r1 at b. */
function tube(k: Kit, role: Role, a: readonly [number, number, number], b: readonly [number, number, number], r0: number, r1 = r0, seg = 6, colour?: number): void {
  const va = new THREE.Vector3(a[0], a[1], k.z(a[2]));
  const vb = new THREE.Vector3(b[0], b[1], k.z(b[2]));
  const d = vb.clone().sub(va);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), k.far ? 4 : seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  k.add(role, g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2), colour);
}

/** A learner's plate: white, a red L, facing forward (front) or back, centred at (x, y, zNose). */
function learnerPlate(k: Kit, x: number, y: number, zNose: number, front: boolean): void {
  const RED = 0xb3201b;
  k.box('white', 0.3, 0.3, 0.02, x, y, zNose);
  const out = front ? -0.012 : 0.012;
  // Seen from in front the viewer's left is +x; from behind it is −x: the L reads right either way.
  const left = front ? 1 : -1;
  k.box('white', 0.04, 0.2, 0.01, x + left * 0.06, y + 0.01, zNose + out, RED);
  k.box('white', 0.13, 0.045, 0.01, x + left * 0.0, y - 0.07, zNose + out, RED);
}

/**
 * The garrison's medium tank, of the 1950s pattern a 1967 garrison would have: a low hull with a steep glacis, a domed
 * turret set forward, a long gun with a fume extractor a third of the way back from the muzzle, five large road wheels
 * a side with no return rollers, a drive sprocket at the rear, mudguards with stowage bins, a searchlight beside the
 * gun, an unditching log across the back and two fuel drums on the rear plate. Generic to its type (CLAUDE.md rule 3).
 * The commander stands in his cupola with his mug on the turret roof beside him; a learner's plate front and back; the
 * turret's number in white and the garrison's teal lozenge; a parking ticket under the log.
 *
 * `phase` (0, 1, 2): the road wheels' holes and the track's links a third of a step on, so that the tracks seem to run
 * as the fleet swaps the three (src/render/period/fleet.ts).
 */
/** Gull Britannia: (garrison) how far the tank goes for its tracks to move on a phase (m): 24° of a road wheel. */
export const TRACK_PHASE_M = (0.41 * 2 * Math.PI) / 15;

function tankHull(k: Kit, phase: number): void {
  const L = k.L;
  const W = k.W;
  const DECK = 1.42;
  const tx = W / 2 - 0.29;
  // The hull between the tracks: its side profile (lower plate, the glacis, the deck, the sloped rear).
  const hull = polyShape([[0.15, 0.42], [0.0, 0.78], [1.35, DECK], [L - 0.38, DECK], [L - 0.05, 1.15], [L - 0.05, 0.6], [L - 0.4, 0.42]]);
  k.profile('body', hull, 2.1, 0.02);
  // Over the tracks: the hull's full width from the fenders up, and the mudguards the length of it.
  k.profile('body', polyShape([[0.9, 0.96], [1.35, DECK], [L - 0.38, DECK], [L - 0.05, 1.15], [L - 0.05, 0.96]]), W - 0.1, 0.02);
  k.pair('body', 0.6, 0.04, L + 0.08, tx, 0.95, L / 2);
  // Stowage bins on the mudguards; external fuel tanks on the right one, aft.
  for (const z of [3.9, 4.75]) k.box('body', 0.5, 0.34, 0.75, -tx, 1.14, z);
  k.box('body', 0.5, 0.34, 0.75, tx, 1.14, 3.6);
  if (!k.far) for (const z of [4.55, 5.4]) k.cyl('body', 0.2, 0.2, 0.75, 'z', tx, 1.18, z, 10);
  // The tracks: bottom and top runs, round the idler in front and the sprocket behind.
  for (const sx of [-1, 1]) {
    const x = sx * tx;
    k.box('tyre', 0.56, 0.08, L - 1.5, x, 0.04, L / 2);
    k.box('tyre', 0.56, 0.06, L - 0.5, x, 0.88, L / 2);
    k.cyl('tyre', 0.42, 0.42, 0.56, 'x', x, 0.48, 0.45, 12);
    k.cyl('tyre', 0.42, 0.42, 0.56, 'x', x, 0.48, L - 0.45, 12);
    // Five big road wheels, no return rollers; on the near model their holes and the track's links mark the turn.
    for (let i = 0; i < 5; i++) {
      const z = 1.12 + i * 1.06;
      k.cyl('trim', 0.41, 0.41, 0.5, 'x', x, 0.42, z, k.far ? 8 : 16);
      if (k.far) continue;
      for (let j = 0; j < 5; j++) {
        // Rolling forward (−z) the wheel's top goes forward: the holes turn back a third of a hole a phase.
        const a = (2 * Math.PI * (j - phase / 3)) / 5;
        k.box('black', 0.02, 0.09, 0.09, x + sx * 0.26, 0.42 + Math.cos(a) * 0.24, z + Math.sin(a) * 0.24);
      }
    }
    // The links under the wheels lie still on the road as the hull goes over them: aft a third of a link a phase
    // (TRACK_PHASE_M, the wheel's own turn of a phase at its rim).
    if (!k.far) for (let i = 0; i < 9; i++) k.box('black', 0.04, 0.05, 0.1, x + sx * 0.285, 0.05, 0.85 + (i + phase / 3) * 3 * TRACK_PHASE_M);
  }
  // The unditching log across the back, on its two brackets from the rear deck; the two fuel drums on the rear plate.
  k.cyl('wood', 0.13, 0.13, W - 0.2, 'x', 0, 1.62, L - 0.12, 10);
  for (const sx of [-1, 1]) k.box('trim', 0.06, 0.36, 0.1, sx * 0.95, 1.36, L - 0.12);
  for (const sx of [-1, 1]) k.cyl('body', 0.29, 0.29, 0.86, 'x', sx * 0.62, 1.05, L + 0.22, 12);
  // (O-36: nothing of its livery hangs in the air.) On the rear plate between the drums, a parking ticket. Learner's
  // plates: the front one stands on the left mudguard's lip with a stay behind it, the back one is bolted to the
  // right of the rear plate, its foot on the mudguard.
  if (!k.far) k.box('white', 0.1, 0.13, 0.01, 0, 1.0, L - 0.022, 0xf2e9a0);
  learnerPlate(k, -tx, 1.12, 0, true);
  if (!k.far) k.strut('trim', 0.012, 1.2, 0.15, 0.98, 0.03, 0.02, -tx);
  learnerPlate(k, tx, 1.14, L - 0.015, false);
}

/**
 * Gull Britannia: (the lead, O-30: "Please have tanks attempt to fire at gulls if they are seen.") The turret turns and
 * the gun lifts, so the model is three parts: the hull, the turret (it turns about the ring's centre) and the gun with
 * its mantlet (it tips about its trunnions). These are the ring's centre, the trunnions (x, y, z) and the muzzle in the
 * merged model's frame (m: z from the hull's middle with the bow at −z, y from the road). The driver's figures are
 * these (src/gull/game/tankPatrol.ts TURRET_Z, TRUNNION, BARREL_M; tests/gull/tankGun.test.ts holds the two together),
 * and the street turns the parts about them (src/render/population.ts). Whole and at rest ('all') it is the tank as it
 * was, which is what its solid shape is measured from (src/gull/view/moverShapes.ts).
 */
export const TANK_GUN = { ringZ: TANK_RING - TANK_L / 2, trunnion: [0, 1.88, 1.58 - TANK_L / 2] as const, muzzleZ: -2.93 - TANK_L / 2 };
export type TankPart = 'all' | 'hull' | 'turret' | 'gun';

/** The commander's place: the middle of his cupola (x, zNose). */
const CUPOLA = { x: 0.42, z: 2.95, rim: 2.39 };
const SKIN = 0xd6a585;
/** A tank crew's dark overall, and the black of the padded helmet. */
const OVERALL = 0x3a4046;
const HELMET = 0x17181a;

/**
 * Gull Britannia: (the lead; owner, 14 Dec 2026: "The gunner in the tank needs improvement, currently it is a block,
 * and should have a 1960 style headset for communications") The man in the cupola, from the waist up: a tank crew's
 * dark overall, his forearms on the rim, and the padded helmet the armoured troops wore through the 1960s, which is
 * its own headset: three padded ribs over the crown and a pad across the brow, flaps over the ears with the
 * earphones in them, goggles pushed up, the throat microphone on its band, and the lead from the right ear to the
 * switch box on his chest and down into the turret. He faces the bow. The plain model keeps the figure and the helmet.
 */
function tankCommander(k: Kit): void {
  const X = CUPOLA.x;
  const Z = CUPOLA.z;
  const at = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(X + x, y, k.z(Z + z));
  const seg = k.far ? 6 : 12;
  // The trunk, wider at the shoulders than the waist and flat front to back; the shoulders; the collar.
  k.add('canvas', at(new THREE.CylinderGeometry(0.2, 0.165, 0.5, seg).scale(1, 1, 0.62), 0, 2.6, 0), OVERALL);
  k.add('canvas', at(new THREE.SphereGeometry(1, seg, 6).scale(0.235, 0.075, 0.125), 0, 2.82, 0), OVERALL);
  k.add('canvas', at(new THREE.CylinderGeometry(0.068, 0.08, 0.05, seg), 0, 2.865, 0));
  // Arms: down and out to the elbows, forward to the hands on the cupola's rim.
  for (const sx of [-1, 1]) {
    const shoulder: [number, number, number] = [X + sx * 0.215, 2.8, Z];
    const elbow: [number, number, number] = [X + sx * 0.3, 2.53, Z - 0.09];
    const hand: [number, number, number] = [X + sx * 0.17, CUPOLA.rim + 0.045, Z - 0.3];
    tube(k, 'canvas', shoulder, elbow, 0.058, 0.05, 8, OVERALL);
    tube(k, 'canvas', elbow, hand, 0.05, 0.04, 8, OVERALL);
    k.add('canvas', new THREE.SphereGeometry(0.052, 8, 6).translate(elbow[0], elbow[1], k.z(elbow[2])), OVERALL);
    k.add('white', new THREE.SphereGeometry(0.045, 8, 6).scale(1, 0.8, 1.2).translate(hand[0], hand[1], k.z(hand[2])), SKIN);
  }
  // The neck and the head.
  k.add('white', at(new THREE.CylinderGeometry(0.05, 0.054, 0.1, seg), 0, 2.9, 0), SKIN);
  k.add('white', at(new THREE.SphereGeometry(0.105, seg, k.far ? 5 : 8).scale(0.94, 1.12, 1.02), 0, 3.0, -0.01), SKIN);
  // The helmet: a padded cap tipped back, low over the nape and clear of the face, and the flaps over the ears.
  const cap = new THREE.SphereGeometry(0.128, seg, k.far ? 4 : 7, 0, Math.PI * 2, 0, Math.PI / 2 + 0.1).scale(1, 1.05, 1.08).rotateX(0.38);
  k.add('black', at(cap, 0, 3.015, 0.012), HELMET);
  for (const sx of [-1, 1]) k.add('black', at(new THREE.SphereGeometry(0.06, 8, 6).scale(0.45, 1.3, 1.05), sx * 0.103, 2.972, 0.008), HELMET);
  k.add('black', at(new THREE.BoxGeometry(0.15, 0.1, 0.03), 0, 2.93, 0.108), HELMET);
  if (k.far) return;
  k.add('white', at(new THREE.SphereGeometry(0.02, 6, 4).scale(0.8, 1.2, 1), 0, 2.985, -0.118), 0xc8946f);
  // The three padded ribs over the crown, bow to nape, and the pad across the brow.
  for (const x of [-0.058, 0, 0.058]) {
    const low = x === 0 ? 0 : 0.014;
    tube(k, 'black', [X + x, 3.07 - low, Z - 0.11], [X + x, 3.156 - low, Z + 0.005], 0.021, 0.021, 6, HELMET);
    tube(k, 'black', [X + x, 3.156 - low, Z + 0.005], [X + x, 3.06 - low, Z + 0.13], 0.021, 0.021, 6, HELMET);
  }
  tube(k, 'black', [X - 0.088, 3.056, Z - 0.112], [X + 0.088, 3.056, Z - 0.112], 0.023, 0.023, 6, HELMET);
  // The earphones in the flaps; the goggles pushed up on the brow pad; the chin strap.
  for (const sx of [-1, 1]) {
    k.add('trim', at(new THREE.CylinderGeometry(0.04, 0.04, 0.026, 10).rotateZ(Math.PI / 2), sx * 0.122, 2.985, 0.008), 0x34373b);
    k.add('trim', at(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 10).rotateX(Math.PI / 2), sx * 0.042, 3.1, -0.118), 0x8a8f94);
    k.add('glass', at(new THREE.CylinderGeometry(0.027, 0.027, 0.034, 10).rotateX(Math.PI / 2), sx * 0.042, 3.1, -0.119));
    tube(k, 'black', [X + sx * 0.1, 2.94, Z - 0.02], [X, 2.893, Z - 0.088], 0.009, 0.009, 4, HELMET);
  }
  // The throat microphone: a band round the neck with its two buttons against the throat.
  k.add('seat', at(new THREE.CylinderGeometry(0.056, 0.056, 0.022, 10), 0, 2.912, 0), 0x3b2a20);
  for (const sx of [-1, 1]) k.add('black', at(new THREE.CylinderGeometry(0.017, 0.017, 0.03, 6).rotateX(Math.PI / 2), sx * 0.03, 2.912, -0.05));
  // The lead: from the right earphone down to the switch box on his chest, and from the box into the turret.
  tube(k, 'black', [X + 0.125, 2.955, Z + 0.01], [X + 0.14, 2.84, Z - 0.07], 0.009, 0.009, 4);
  tube(k, 'black', [X + 0.14, 2.84, Z - 0.07], [X + 0.075, 2.7, Z - 0.135], 0.009, 0.009, 4);
  k.add('black', at(new THREE.BoxGeometry(0.075, 0.095, 0.04), 0.075, 2.66, -0.132));
  tube(k, 'black', [X + 0.085, 2.62, Z - 0.135], [X + 0.1, CUPOLA.rim, Z - 0.12], 0.009, 0.009, 4);
}

/** The turret: a low dome, set forward, and what is on it. */
function tankTurret(k: Kit): void {
  const tz = TANK_RING;
  k.sphere('body', 1, DOME.rx, DOME.ry, DOME.rz, 0, DOME.y, tz, 16);
  // The searchlight on the right of the gun, on its bracket from the turret's front.
  k.cyl('body', 0.14, 0.14, 0.32, 'z', 0.48, 2.06, 1.45, 12);
  if (!k.far) k.cyl('light', 0.11, 0.11, 0.02, 'z', 0.48, 2.06, 1.28, 12);
  tube(k, 'body', [0.48, 2.04, 1.58], [0.48, 1.95, 2.0], 0.05, 0.05, 6);
  // The commander's cupola on the right and the loader's hatch, shut, on the left: each a drum sunk into the dome all
  // round (as rings they stood clear of it at their outer edges). The commander's lid stands open behind him.
  k.cyl('body', 0.36, 0.38, 0.5, 'y', CUPOLA.x, CUPOLA.rim - 0.25, CUPOLA.z, 14);
  k.cyl('body', 0.3, 0.3, 0.42, 'y', -0.45, 2.09, 2.85, 12);
  k.add('body', new THREE.CylinderGeometry(0.31, 0.31, 0.05, k.far ? 8 : 14).rotateX(Math.PI / 2 + 0.35).translate(CUPOLA.x, CUPOLA.rim + 0.29, k.z(CUPOLA.z + 0.475)));
  tankCommander(k);
  // His mug on the turret's crown by the cupola (it never spills), and the wireless aerial on its base at the back.
  k.cyl('white', 0.05, 0.045, 0.1, 'y', -0.04, (domeTop(-0.04, 2.6) ?? 2.3) + 0.045, 2.6, 10);
  if (!k.far) {
    const foot = domeTop(-0.55, 3.4) ?? 1.85;
    k.cyl('black', 0.03, 0.045, 0.14, 'y', -0.55, foot + 0.05, 3.4, 6);
    k.cyl('black', 0.008, 0.012, 4.65 - foot, 'y', -0.55, (4.65 + foot) / 2, 3.4, 4);
  }
  // The number in white on each side of the turret and the garrison's teal lozenge behind it, painted on the dome.
  if (!k.far) {
    for (const sx of [-1, 1]) {
      turretNumber(k, '217', sx, 1.82, tz - 0.05, 0.3);
      const [y, z, r] = [1.84, tz + 0.72, 0.15];
      domePaint(k, sx, [
        [[y, z], [y + r, z], [y, z + r]],
        [[y, z], [y, z + r], [y - r, z]],
        [[y, z], [y - r, z], [y, z - r]],
        [[y, z], [y, z - r], [y + r, z]],
      ], GARRISON_TEAL);
    }
  }
}

/** The mantlet and the long gun, its fume extractor a third of the way back from the muzzle, and the muzzle's ring. */
function tankGun(k: Kit): void {
  k.box('body', 0.72, 0.5, 0.32, 0, 1.86, 1.42);
  k.cyl('body', 0.075, 0.08, 4.25, 'z', 0, 1.88, -0.8, 10);
  k.cyl('body', 0.13, 0.13, 0.6, 'z', 0, 1.88, -1.65, 12);
  k.cyl('body', 0.095, 0.095, 0.12, 'z', 0, 1.88, -2.87, 10);
}

function tank(k: Kit, phase = 0, part: TankPart = 'all'): void {
  if (part === 'all' || part === 'hull') tankHull(k, phase);
  if (part === 'all' || part === 'turret') tankTurret(k);
  if (part === 'all' || part === 'gun') tankGun(k);
}

/** Gull Britannia: (garrison) the tank's parts at a phase of its tracks (0, 1, 2); (O-30) all of it, or one part. */
export function tankParts(phase: number, far = false, part: TankPart = 'all'): Part[] {
  const v = VEHICLE.tank;
  const k = new Kit(v.L, v.W, far);
  tank(k, phase, part);
  return k.parts;
}

const BUILD: Record<VehicleId, (k: Kit) => void> = {
  ado16: (k) => carFromSpec(k, SPECS.ado16!),
  minor,
  traveller,
  anglia,
  mini,
  cortina: (k) => carFromSpec(k, SPECS.cortina!),
  farina,
  minx,
  imp: (k) => carFromSpec(k, SPECS.imp!),
  herald,
  victor: (k) => carFromSpec(k, SPECS.victor!),
  rover: (k) => carFromSpec(k, SPECS.rover!),
  landrover: landRover,
  minorvan: minorVan,
  bedford,
  thames,
  flatbed: (k) => lorry(k, false),
  coal: (k) => lorry(k, true),
  float: milkFloat,
  decker,
  single: singleDecker,
  coach,
  combo,
  scooter,
  bicycle: (k) => bicycle(k, 'roadster'),
  pram,
  handcart,
  tank: (k) => tank(k, 0),
};

/** The parts of a vehicle, in its frame. `far`: the plain version for distance (no plates' letters, few segments). */
export function vehicleParts(id: VehicleId, far = false): Part[] {
  const v = VEHICLE[id];
  const k = new Kit(v.L, v.W, far);
  BUILD[id](k);
  return k.parts;
}

const cache = new Map<string, THREE.BufferGeometry>();

/** A vehicle merged into one geometry (colour + aPaint), cached: share it, do not dispose it. */
export function vehicleGeometry(id: VehicleId, far = false): THREE.BufferGeometry {
  const key = `${id}:${far ? 1 : 0}`;
  let g = cache.get(key);
  if (!g) {
    g = mergeParts(vehicleParts(id, far));
    cache.set(key, g);
  }
  return g;
}

/** Gull Britannia: (garrison) the tank, near, at a phase of its tracks (0, 1, 2): cached as vehicleGeometry. */
export function tankGeometry(phase: number): THREE.BufferGeometry {
  if (phase === 0) return vehicleGeometry('tank', false);
  const key = `tank:0:${phase}`;
  let g = cache.get(key);
  if (!g) {
    g = mergeParts(tankParts(phase));
    cache.set(key, g);
  }
  return g;
}

/**
 * Gull Britannia: (the lead, O-30) one part of the tank in the whole model's frame (the hull at a phase of its tracks;
 * the turret; the gun), near or plain: cached as vehicleGeometry.
 */
export function tankPartGeometry(part: Exclude<TankPart, 'all'>, phase = 0, far = false): THREE.BufferGeometry {
  const key = `tank:${part}:${far ? 1 : 0}:${part === 'hull' ? phase : 0}`;
  let g = cache.get(key);
  if (!g) {
    g = mergeParts(tankParts(part === 'hull' ? phase : 0, far, part));
    cache.set(key, g);
  }
  return g;
}
