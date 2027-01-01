import * as THREE from 'three';
import { arcStrip, bicycle, handcart, pram } from './cycles';
import { Kit, bodyShape, clipAbove, extrudeSide, inSet, mergeParts, polyShape, type Part, type PartSet, type Role, type Taper } from './geom';
import { busInside, glazeBus, seenIntoBus } from './busGlass'; // (windscreen)
import { LIP, cutOpen, flatPane, insideParts, joined, markPane, rubbers, seatsOf, sitterParts, split, windowed, type Cab, type Sitter } from './inside'; // (windscreen)
import { loftProfile, roadDirt, weather, type LoftOptions } from './loft';
// Gull Britannia: (craft3) the four plain vehicles as drawn near; their forms here are measured and drawn far off.
import { LANDROVER_CAB, comboForm, landRoverForm, milkFloatForm, scooterForm } from './utility';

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
  | 'tank'
  // Gull Britannia: (motors) the garrison's motor transport (docs/1967/wheels.md §11): never in the street's mix; parked
  // by a fixed plan of its own (GARRISON_MOTORS, src/render/period/street.ts).
  | 'zil6'
  | 'zilbox'
  | 'gaz66'
  | 'gaz69';

/** Gull Britannia: (motors) 'military': the garrison's motor transport, out of the street's mix and the traffic. */
export type VehicleKind = 'car' | 'van' | 'lorry' | 'bus' | 'small' | 'military';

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
  /** Paints it is seen in (sRGB hex; with TWO_TONE set, the same paint with the model's second tone). */
  paints: readonly number[];
  /** Gull Britannia: (motors) a two-tone model's second colour (its roof, and on some its flash or fins). */
  second?: number;
  /** Gull Britannia: (motors) a military type's first year in service (docs/1967/wheels.md §11): none after 1967. */
  since?: number;
}

/**
 * Gull Britannia: (motors) a paint with this bit set is worn two-tone (the model's `second` on its roof): the fleet
 * draws that model's two-tone shape and the body takes the paint without the bit. Only in a model's own list, never in
 * CAR_PAINTS (the ferries' decks take those as they are).
 */
export const TWO_TONE = 0x1000000;
export const isTwoTone = (paint: number): boolean => paint >= TWO_TONE;
export const bodyPaint = (paint: number): number => paint % TWO_TONE;

/**
 * 1960s British paint, as read from modern chip reproductions (docs/1967/wheels.md, low confidence on the hex).
 * Gull Britannia: (motors) and the reds, blues, greens, the Anglia's primrose and sea-foam turquoise and the Herald's
 * powder blue, so that a street is not all grey and black (§3, "Colours").
 */
export const PERIOD_PAINT = {
  oldEnglishWhite: 0xebe3cc,
  almondGreen: 0x9db39a,
  tartanRed: 0x9a2420,
  smokeGrey: 0x7a817e,
  trafalgarBlue: 0x2d3c58,
  islandBlue: 0x8aa6bb,
  damaskRed: 0x6a2a2e,
  connaughtGreen: 0x274634,
  ermineWhite: 0xeeebe1,
  goodwoodGreen: 0x3a5340,
  limeGreen: 0xb5c78f,
  ambassadorBlue: 0x41608a,
  primrose: 0xe8d77e,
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
  monacoRed: 0xa3221f,
  pompadourBlue: 0x3c5e93,
  seaFoam: 0x7fc0b4,
  spruceGreen: 0x3e6b58,
  signalRed: 0xb3271d,
  powderBlue: 0x9dbad6,
  coniferGreen: 0x2f4f37,
  speedwellBlue: 0x7d9ec8,
  quartzBlue: 0x5a7ea8,
  snowberryWhite: 0xf0eee6,
  tweedGrey: 0x6d6b63,
} as const;

const P = PERIOD_PAINT;
/** Gull Britannia: (garrison) the garrison's dull green, and its mark's teal (the lozenge on its paperwork and caps). */
export const GARRISON_GREEN = 0x4b5a3c;
const GARRISON_TEAL = 0x2a8a86;
/** Gull Britannia: (motors) the garrison's lorries' tarpaulins: a greener, darker olive than the town's canvas. */
const TILT = 0x59603f;
/** The paints a private car wears. */
export const CAR_PAINTS: readonly number[] = [P.oldEnglishWhite, P.almondGreen, P.tartanRed, P.smokeGrey, P.trafalgarBlue, P.islandBlue, P.damaskRed, P.connaughtGreen, P.ermineWhite, P.goodwoodGreen, P.ambassadorBlue, P.beige, P.black, P.pearlGrey, P.primrose, P.maroon, P.monacoRed, P.pompadourBlue, P.seaFoam, P.spruceGreen];
const T = TWO_TONE;
/** Gull Britannia: (motors) each maker's colours of the years (docs/1967/wheels.md §3): BMC, Ford, Rootes, Triumph, Vauxhall. */
const BMC: readonly number[] = [P.oldEnglishWhite, P.almondGreen, P.tartanRed, P.smokeGrey, P.trafalgarBlue, P.islandBlue, P.damaskRed, P.connaughtGreen, P.black, P.snowberryWhite, P.tweedGrey];
const FORD: readonly number[] = [P.ermineWhite, P.monacoRed, P.pompadourBlue, P.limeGreen, P.goodwoodGreen, P.spruceGreen, P.black, P.seaFoam, P.primrose];
const ROOTES: readonly number[] = [P.pearlGrey, P.quartzBlue, P.black, P.maroon, P.beige, P.tartanRed, P.seaFoam];
const TRIUMPH: readonly number[] = [P.signalRed, P.powderBlue, P.coniferGreen, P.snowberryWhite, P.black, P.primrose];
const VAUXHALL: readonly number[] = [P.ambassadorBlue, P.black, P.islandBlue, P.maroon, P.pearlGrey, P.connaughtGreen, P.beige, P.limeGreen];

const info = (id: VehicleId, name: string, kind: VehicleKind, L: number, W: number, H: number, weight: number, paints: readonly number[] = CAR_PAINTS, more: Partial<VehicleInfo> = {}): VehicleInfo => ({ id, name, kind, L, W, H, weight, paints, ...more });

/** The catalogue, in the studio's order. Gull Britannia: (motors) new types only at the end (the street's draws). */
export const VEHICLES: readonly VehicleInfo[] = [
  info('ado16', 'BMC 1100 saloon', 'car', 3.73, 1.53, 1.35, 16, BMC),
  info('minor', 'Morris Minor 1000', 'car', 3.76, 1.52, 1.52, 13, [...BMC, P.maroon, P.almondGreen, P.tartanRed]),
  info('traveller', 'Minor Traveller', 'car', 3.78, 1.52, 1.55, 4, BMC),
  info('anglia', 'Anglia 105E', 'car', 3.91, 1.42, 1.42, 11, [...FORD, P.primrose | T, P.seaFoam | T, P.pompadourBlue | T, P.monacoRed | T], { second: P.ermineWhite }),
  info('mini', 'Mini', 'car', 3.05, 1.41, 1.35, 10, [P.tartanRed, P.speedwellBlue, P.oldEnglishWhite, P.almondGreen, P.smokeGrey, P.islandBlue, P.black, P.connaughtGreen, P.tartanRed | T, P.speedwellBlue | T, P.almondGreen | T], { second: P.oldEnglishWhite }),
  info('cortina', 'Cortina Mk 1', 'car', 4.27, 1.59, 1.44, 7, FORD),
  info('farina', 'Farina saloon (A55/A60)', 'car', 4.44, 1.61, 1.49, 7, [...BMC, P.tartanRed | T, P.islandBlue | T, P.almondGreen | T, P.damaskRed | T, P.smokeGrey | T, P.trafalgarBlue | T], { second: P.oldEnglishWhite }),
  info('minx', 'Hillman Minx', 'car', 4.12, 1.54, 1.49, 5, [...ROOTES, P.quartzBlue | T, P.maroon | T, P.seaFoam | T], { second: P.pearlGrey }),
  info('imp', 'Hillman Imp', 'car', 3.53, 1.53, 1.38, 4, ROOTES),
  info('herald', 'Triumph Herald', 'car', 3.86, 1.52, 1.32, 6, [...TRIUMPH, P.signalRed | T, P.powderBlue | T, P.coniferGreen | T], { second: P.snowberryWhite }),
  info('victor', 'Vauxhall Victor FB', 'car', 4.39, 1.63, 1.42, 6, [...VAUXHALL, P.ambassadorBlue | T, P.maroon | T], { second: P.ermineWhite }),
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
  // Gull Britannia: (motors) the garrison's motor transport of June 1967, generic to type (docs/1967/wheels.md §11):
  // published overall sizes (H: over the tilt). Weight 0 and their own kind: never in the street's mix or the traffic.
  info('zil6', 'General-service lorry, 6×6, with tilt (ZIL-157 kind)', 'military', 6.93, 2.32, 2.9, 0, [GARRISON_GREEN], { since: 1958 }),
  info('zilbox', 'Box-bodied wireless lorry, 6×6 (ZIL-157 kind)', 'military', 6.93, 2.32, 3.15, 0, [GARRISON_GREEN], { since: 1958 }),
  info('gaz66', 'Forward-control lorry, 4×4, with tilt (GAZ-66 kind)', 'military', 5.8, 2.32, 2.52, 0, [GARRISON_GREEN], { since: 1964 }),
  info('gaz69', 'Field car, 4×4, canvas hood (GAZ-69 kind)', 'military', 3.85, 1.75, 1.95, 0, [GARRISON_GREEN], { since: 1953 }),
];

export const VEHICLE: Record<VehicleId, VehicleInfo> = Object.fromEntries(VEHICLES.map((v) => [v.id, v])) as Record<VehicleId, VehicleInfo>;

// ------------------------------------------------------------------ cars from their side profile

/** Gull Britannia: (motors) tail fins: a blade along each rear wing's top from (z0, y0) to (z1, y1), `w` across, `h` deep, `inn` in from the side. */
interface Fin {
  z0: number;
  y0: number;
  z1: number;
  y1: number;
  w?: number;
  h?: number;
  inn?: number;
}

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
  /** How far the glass is set in from each side of the body (tumblehome). */
  inset?: number;
  sill?: number;
  noseY?: number;
  tailY?: number;
  bumperY: number;
  lamps: { y: number; x: number; r?: number; z?: number };
  grille: { w: number; h: number; y: number; slats?: number; role?: 'chrome' | 'trim' };
  tails: { y: number; x: number; round?: boolean; r?: number };
  /** Rear plate height (a square plate under the boot on some). */
  rearPlateY?: number;
  smooth?: boolean;
  /** Gull Britannia: (motors) the body rounded in plan and over the waist (taperGeometry): the jelly mould or the slab. */
  taper?: Taper;
  /** (motors) The body's own width, where the wings are separate and stand out past it (the Minor's). */
  bodyW?: number;
  /** (motors) Tail fins. */
  fins?: Fin;
  /** (motors) Hooded headlamps: the wing's front carried forward over each lamp by this much (m). */
  hoods?: number;
  /** (motors) A flash along each side, from z0 to z1, centred at y, h high: the second tone on a two-tone car, else a chrome strip. */
  flash?: { z0: number; z1: number; y: number; h: number };
}

/** Gull Britannia: (motors) what a two-tone car wears in its second tone (Kit.tone2): fixed, so the paint does not show. */
function tone(k: Kit): { role: Role; colour?: number } {
  return { role: 'body', colour: k.tone2 };
}

/**
 * Gull Britannia: (coachwork) a car's near body and glasshouse, lofted (loft.ts): sections that are curves along the
 * whole body, the flanks drawn in by the body's own taper, the shoulders rolled and the top crowned, with smooth normals
 * across a panel; the underside and the wheel wells dark; road dirt along the sills and behind the wheels. The
 * glasshouse leans in (tumblehome) and is cut by rule into glass, the roof (in the second tone on a two-tone car) and
 * pillars that are the body's own surface: the A and C pillars along the screens' edges, the B pillars upright, the
 * rear quarters behind the rear side windows. Inside the measured shape: the crown is the profile's own top in the
 * middle, and nothing is wider or longer.
 */
function loftCar(k: Kit, s: CarSpec, side: THREE.Shape, W: number, sill: number, gw: number): void {
  const { L, r } = s;
  const c = carCab(s);
  const t2 = tone(k);
  const dense = s.axles.map((a) => [a - r - 0.18, a + r + 0.18] as const);
  const body = loftProfile(side, {
    L, width: W, W: k.W, shoulder: 0.085, crown: 0.028, tuck: 0.03, endRound: 0.13, step: 0.21, dense, fine: 0.095,
    at: s.top.map(([z]) => z), taper: s.taper, under: true, caps: true, tint: roadDirt(sill, s.axles, r),
  });
  // Gull Britannia: (windscreen) its top cut open under the glasshouse: there is an inside (inside.ts).
  k.add('body', cutOpen(body.get('body')!, c.half, k.z(c.z0 + LIP), k.z(c.z1 - LIP), Math.min(c.deck(c.z0), c.deck(c.z1)) - 0.14));
  k.add('black', body.get('under')!);
  k.add('body', body.get('cap')!);
  const house = glasshouse(s, k.W, gw);
  for (const [i, pane] of house.panes.entries()) k.add('glass', markPane(pane, L, s.cabin[0]!, i === 0));
  k.add(t2.role, house.skin, t2.colour);
  // The rubber the glass is let into, and the plated strip in it where the model had one; the quarter-light's bar in each
  // front window, thin and plated.
  for (const pane of house.panes) {
    k.add('black', rubbers(pane), RUBBER);
    if (!PLAIN_RUBBERS.has(s)) k.add('chrome', rubbers(pane, 0.006, 0.0055, 0.006));
  }
  const [az, ay] = s.cabin[1]!;
  const by = c.deck(az);
  const up = (y: number) => gw / 2 - 0.075 * Math.min(1, Math.max(0, (y - by) / (s.roofY - by))) ** 2 + 0.002;
  const qz = Math.max(az, s.cabin[0]![0] + 0.42) + 0.09;
  const top = Math.min(ay, s.roofY) - 0.012;
  const mid = (by + top) / 2;
  for (const sx of [-1, 1]) for (const [y0, y1] of [[by + 0.01, mid], [mid, top]] as const) k.add('chrome', new THREE.BoxGeometry(0.008, Math.hypot(y1 - y0, up(y1) - up(y0)) + 0.004, 0.014).rotateZ(Math.atan2(sx * (up(y0) - up(y1)), y1 - y0)).translate((sx * (up(y0) + up(y1))) / 2, (y0 + y1) / 2, k.z(qz)));
}

/** Gull Britannia: (windscreen) the rubber round a pane, perished a little grey. */
const RUBBER = 0x17181a;

/**
 * Gull Britannia: (windscreen) the glasshouse, lofted, and cut in the side view into its panes (the screen first) and the
 * skin round them. A side window is what is left of the flank under the roof's edge and over the waist, behind the screen's
 * pillar and ahead of the rear quarter, less the pillars between; each cut is a straight line, so a window has an edge and
 * not the loft's steps. The screens are what the loft calls its top, below the roof's edge.
 */
function glasshouse(s: CarSpec, over: number, gw: number): { panes: THREE.BufferGeometry[]; skin: THREE.BufferGeometry } {
  const { L } = s;
  // Its belt let down 4 cm into the body (the body's crown falls away under the glass's foot).
  const belt = Math.min(s.cabin[0]![1], s.cabin[s.cabin.length - 1]![1]);
  const cabin = s.cabin.map(([z, y]) => [z, y <= belt + 0.005 ? y - 0.04 : y] as [number, number]);
  const plan = s.taper ? { nose: s.taper.nose, noseLen: s.taper.noseLen, tail: s.taper.tail, tailLen: s.taper.tailLen } : undefined;
  const last = s.cabin[s.cabin.length - 1]!;
  const undercut = Math.max(...s.cabin.map(([z]) => z)) > last[0] + 0.05;
  const g = loftProfile(polyShape(cabin, 0.025), {
    L, width: gw, W: over, shoulder: 0.055, crown: 0.025, topIn: 0.075, step: 0.24, at: s.cabin.map(([z]) => z), taper: plan, under: undercut,
    classify: (_z, _y, band) => (band === 'shoulder' ? 'skin' : band === 'top' ? 'top' : 'flank'),
  });
  const skin = [g.get('skin')!];
  const keep = (q: THREE.BufferGeometry, inside: (y: number, z: number) => number): THREE.BufferGeometry => {
    const [a, b] = split(q, (_x, y, z) => inside(y, z + L / 2));
    skin.push(b);
    return a;
  };
  const under = (y: number) => s.roofY - y;
  const waist = (y: number, z: number) => y - lineAt(s.top, z) - 0.014;
  const middle = (s.cabin[1]![0] + last[0]) / 2;
  const panes: THREE.BufferGeometry[] = [];
  // The screen and the rear window (the Anglia's is under its roof's overhang).
  const [front, back] = split(keep(keep(g.get('top')!, under), waist), (_x, _y, z) => middle - z - L / 2);
  panes.push(front, back);
  if (undercut) panes.push(keep(keep(split(g.get('under')!, (_x, _y, z) => z + L / 2 - last[0])[0], under), waist));
  // The sides: the outline's own edges, front and back, drawn in by the pillars' widths.
  let side = keep(keep(g.get('flank')!, under), waist);
  const high = s.cabin.map(([, y]) => y >= s.roofY - 0.02);
  const [i0, i1] = [high.indexOf(true), high.lastIndexOf(true)];
  const edges: [number, number, number][] = [];
  for (let i = 0; i + 1 < s.cabin.length; i++) if (i < i0 || i >= i1) edges.push([i, i + 1, i < i0 ? 0.05 : s.bPillars.length ? 0.1 : 0.04]);
  const at = [middle, (belt + s.roofY) / 2] as const;
  for (const [i, j, w] of edges) {
    const [z0, y0] = s.cabin[i]!;
    const [z1, y1] = s.cabin[j]!;
    const l = Math.hypot(z1 - z0, y1 - y0);
    const d = (y: number, z: number) => ((y1 - y0) * (z - z0) - (z1 - z0) * (y - y0)) / l;
    const to = Math.sign(d(at[1], at[0]));
    side = keep(side, (y, z) => d(y, z) * to - w);
  }
  for (const b of [...s.bPillars].sort((p, q) => p - q)) {
    const [ahead, rest] = split(side, (_x, _y, z) => b - 0.032 - z - L / 2);
    panes.push(ahead);
    side = keep(rest, (_y, z) => z - b - 0.032);
  }
  panes.push(side);
  const whole = joined(skin);
  skins.set(s, whole.clone());
  return { panes: panes.filter((q) => q.getAttribute('position').count > 0), skin: whole };
}

/** A car's or a cab's painted skin as last cut, kept for its inside (whose lining it is), which is made straight after. */
const skins = new Map<CarSpec | Shell, THREE.BufferGeometry>();

/** Gull Britannia: (windscreen) a car's top line at a place along it. */
function lineAt(top: readonly (readonly [number, number])[], z: number): number {
  for (let i = 1; i < top.length; i++) {
    const [z0, y0] = top[i - 1]!;
    const [z1, y1] = top[i]!;
    if (z <= z1) return y0 + ((y1 - y0) * Math.max(0, z - z0)) / (z1 - z0);
  }
  return top[top.length - 1]![1];
}

/** Gull Britannia: (windscreen) a car's cab (inside.ts), from its own figures. */
/** Where a car's screen runs under its roof's edge. */
function headOf(s: CarSpec): readonly [number, number] {
  const i = s.cabin.findIndex(([, y]) => y >= s.roofY - 0.02);
  const [z, y] = s.cabin[Math.max(1, i)]!;
  return [z, Math.min(y, s.roofY)];
}

function carCab(s: CarSpec): Cab {
  const gw = (s.bodyW ?? s.W) - 2 * (s.inset ?? 0.13);
  const last = s.cabin[s.cabin.length - 1]!;
  const estate = last[0] - s.bPillars[s.bPillars.length - 1]! > 1.5;
  return {
    L: s.L, z0: s.cabin[0]![0], z1: s.bPillars.length ? last[0] : last[0] - 0.02, half: gw / 2 - 0.045, deck: (z) => lineAt(s.top, z),
    floor: (s.sill ?? 0.26) + 0.03, roof: Math.max(...s.cabin.map(([, y]) => y)) - 0.03, drive: 1,
    head: headOf(s),
    rear: s.bPillars.length > 0, rearZ: estate ? 2.78 : undefined,
  };
}


function carFromSpec(k: Kit, s: CarSpec): void {
  const { L, r } = s;
  const W = s.bodyW ?? s.W;
  const sill = s.sill ?? 0.26;
  const inset = s.inset ?? 0.13;
  const side = bodyShape(s.top, L, s.axles, r + 0.05, sill, { noseY: s.noseY, tailY: s.tailY, smooth: s.smooth, archY: r });
  const gw = W - 2 * inset;
  const t2 = tone(k);
  const belt = Math.min(s.cabin[0]![1], s.cabin[s.cabin.length - 1]![1]);
  // Gull Britannia: (coachwork) the body as it was (an extruded side profile, glass and roof slabs, pillars as bars) is
  // what the solid shape is measured from, and the far model; near, a lofted body and glasshouse are drawn in its place.
  k.fine(
    () => {
      k.profile('body', side, W, 0.07, 0, undefined, s.taper);
      // The glass, set in; the roof over it in the body's colour (the cabin clipped above the window tops); pillars.
      k.profile('glass', polyShape(s.cabin, 0.025), gw, 0.03);
      const roof = clipAbove(s.cabin, s.roofY);
      if (roof.length >= 3) k.profile(t2.role, polyShape(roof.map(([z, y]) => [z, y + 0.012] as [number, number]), 0.025), gw + 0.03, 0.03, 0, t2.colour);
      const px = gw / 2 + 0.008;
      if (!k.far) {
        // A-pillar along the screen's edge, C-pillar along the rear screen's, and the B-pillars upright.
        const a0 = s.cabin[0]!;
        const a1 = s.cabin[1]!;
        const c0 = s.cabin[s.cabin.length - 1]!;
        const c1 = s.cabin[s.cabin.length - 2]!;
        for (const x of [-px, px]) {
          k.strut(t2.role, a0[0] + 0.04, a0[1], a1[0] + 0.03, Math.min(a1[1], s.roofY), 0.02, 0.07, x, t2.colour);
          k.strut(t2.role, c0[0] - 0.04, c0[1], c1[0] - 0.03, Math.min(c1[1], s.roofY), 0.02, 0.09, x, t2.colour);
          for (const b of s.bPillars) k.strut(t2.role, b, belt, b, s.roofY, 0.02, 0.08, x, t2.colour);
        }
      }
    },
    () => loftCar(k, s, side, W, sill, gw),
  );
  if (!k.far) k.as('draw', () => {
    // Gull Britannia: (craft) the doors' shut lines and a chrome handle, wipers parked at the screen's foot, and a
    // round chrome mirror on a stalk on the offside wing (the driver's side).
    const aZ = s.cabin[0]![0] + 0.05;
    const bZ = s.bPillars[0] ?? aZ + 1;
    const y0 = sill + 0.1;
    const y1 = belt - 0.03;
    for (const sx of [-1, 1]) {
      for (const z of [aZ, bZ]) k.box('trim', 0.01, y1 - y0, 0.016, sx * (W / 2 + 0.003), (y0 + y1) / 2, z);
      k.box('chrome', 0.025, 0.022, 0.11, sx * (W / 2 + 0.012), y1 - 0.07, bZ - 0.13);
    }
    const a1 = s.cabin[1]!;
    for (const sx of [-1, 1]) k.strut('black', aZ, belt + 0.03, aZ + (a1[0] - aZ) * 0.35, belt + (a1[1] - belt) * 0.35, 0.012, 0.012, sx * gw * 0.22);
    const mz = Math.max(0.3, aZ - 0.45);
    let my = s.top[0]![1];
    for (let i = 1; i < s.top.length; i++) {
      const [z0, ya] = s.top[i - 1]!;
      const [z1, yb] = s.top[i]!;
      if (mz >= z0 && mz <= z1) my = ya + ((yb - ya) * (mz - z0)) / (z1 - z0);
    }
    const mx = W / 2 - 0.12;
    k.cyl('chrome', 0.008, 0.008, 0.12, 'y', mx, my + 0.05, mz, 5);
    k.sphere('chrome', 0.05, 1, 0.8, 0.45, mx, my + 0.12, mz, 8);
  });
  // Fins, hoods over the lamps, the flash.
  if (s.fins) {
    const f = s.fins;
    // (coachwork) Near, the blade goes down into the rolled shoulder of the lofted body (on the slab it sat on the edge).
    const deep = k.far ? 0 : 0.09;
    k.fine(
      () => {
        for (const sx of [-1, 1]) k.strut('body', f.z0, f.y0, f.z1, f.y1, f.w ?? 0.06, f.h ?? 0.09, sx * (W / 2 - (f.inn ?? 0.05)));
      },
      () => {
        for (const sx of [-1, 1]) k.strut('body', f.z0, f.y0 - deep / 2, f.z1, f.y1 - deep / 2, f.w ?? 0.06, (f.h ?? 0.09) + deep, sx * (W / 2 - (f.inn ?? 0.05) - 0.01));
      },
    );
  }
  const lz = s.lamps.z ?? -0.01;
  const lr = s.lamps.r ?? 0.09;
  if (s.hoods) for (const sx of [-1, 1]) k.box('body', lr * 2.5, lr * 0.75, s.hoods + 0.06, sx * s.lamps.x, s.lamps.y + lr * 0.95, lz - s.hoods / 2 + 0.03);
  if (s.flash) {
    const f = s.flash;
    if (k.tone2 !== undefined) k.pair('body', 0.014, f.h, f.z1 - f.z0, W / 2 + 0.004, f.y, (f.z0 + f.z1) / 2, k.tone2);
    if (!k.far) for (const dy of k.tone2 !== undefined ? [-f.h / 2, f.h / 2] : [0]) k.pair('chrome', 0.012, 0.018, f.z1 - f.z0, W / 2 + 0.008, f.y + dy, (f.z0 + f.z1) / 2);
  }
  // Wheels, bumpers, grille, lamps, plates.
  const track = s.W - 0.2;
  for (const a of s.axles) k.axle(a, r, track, 0.17);
  k.bumper(-0.03, s.bumperY, s.W - 0.04, true);
  k.bumper(L + 0.03, s.bumperY, s.W - 0.04, false);
  const g = s.grille;
  k.box(g.role ?? 'chrome', g.w, g.h, 0.05, 0, g.y, 0.0);
  if (!k.far && g.slats) for (let i = 0; i < g.slats; i++) k.box('black', g.w - 0.04, (g.h / g.slats) * 0.4, 0.02, 0, g.y - g.h / 2 + (g.h / g.slats) * (i + 0.5), -0.022);
  k.headlamps(lz, s.lamps.y, s.lamps.x, lr);
  for (const sx of [-1, 1]) {
    if (s.tails.round) {
      // (motors) round lamps stand out of the tail as a shape (the Cortina's), a chrome ring round each.
      const tr = s.tails.r ?? 0.06;
      k.cyl('tail', tr, tr, 0.06, 'z', sx * s.tails.x, s.tails.y, L + 0.01, 12);
      if (!k.far) k.cyl('chrome', tr * 1.18, tr * 1.18, 0.04, 'z', sx * s.tails.x, s.tails.y, L - 0.005, 12);
    } else k.box('tail', 0.12, 0.09, 0.04, sx * s.tails.x, s.tails.y, L);
  }
  k.plate(-0.08, s.bumperY - 0.01, true);
  k.plate(L + 0.02, s.rearPlateY ?? s.bumperY + 0.17, false, 0.36, 0.1, 5);
}

const SPECS: Partial<Record<VehicleId, CarSpec>> = {
  // The 1100: a tall glasshouse almost the car's length, thin pillars, a short stubby boot with cropped fins.
  ado16: {
    L: 3.73, W: 1.53, r: 0.265, axles: [0.62, 3.0],
    top: [[0.03, 0.6], [0.25, 0.74], [0.95, 0.8], [3.3, 0.84], [3.71, 0.85]],
    cabin: [[0.98, 0.8], [1.5, 1.27], [1.66, 1.345], [2.95, 1.345], [3.12, 1.27], [3.27, 0.84]],
    roofY: 1.28, bPillars: [2.05], inset: 0.11,
    taper: { nose: 0.07, noseLen: 0.7, tail: 0.04, top: 0.05, belt: 0.55, crown: 0.85 },
    fins: { z0: 3.15, y0: 0.83, z1: 3.71, y1: 0.9, w: 0.05, h: 0.06 },
    bumperY: 0.4, lamps: { y: 0.64, x: 0.56, r: 0.085 }, grille: { w: 0.86, h: 0.2, y: 0.56, slats: 4 },
    tails: { y: 0.72, x: 0.62 }, rearPlateY: 0.6,
  },
  // The Minor: a jelly mould. The doors narrower than the humped wings front and back, round in plan, a round roof
  // and a tail that drops in one curve.
  minor: {
    L: 3.76, W: 1.52, r: 0.3, axles: [0.72, 2.9],
    top: [[0.04, 0.5], [0.3, 0.6], [0.9, 0.7], [1.15, 0.84], [3.15, 0.88], [3.5, 0.74], [3.74, 0.56]],
    cabin: [[1.12, 0.84], [1.52, 1.34], [1.82, 1.49], [2.6, 1.51], [3.05, 1.33], [3.38, 0.9]],
    roofY: 1.33, bPillars: [2.15], tailY: 0.52, bodyW: 1.4, inset: 0.08,
    taper: { nose: 0.14, noseLen: 0.9, tail: 0.2, tailLen: 1.0, top: 0.07, belt: 0.5, crown: 0.88 },
    bumperY: 0.38, lamps: { y: 0.77, x: 0.58, r: 0.085, z: 0.09 }, grille: { w: 0.62, h: 0.2, y: 0.58, slats: 5 },
    tails: { y: 0.62, x: 0.6 }, rearPlateY: 0.52,
  },
  // The Anglia: a long nose falling to the grille, the lamps under hoods, the rear window raked the other way (its top,
  // 3.02, further back than its foot) under the roof's peak, and small fins.
  anglia: {
    L: 3.91, W: 1.42, r: 0.28, axles: [0.72, 3.02],
    top: [[0.03, 0.56], [0.2, 0.7], [1.3, 0.84], [3.0, 0.86], [3.6, 0.9], [3.89, 0.88]],
    cabin: [[1.32, 0.84], [1.86, 1.35], [2.0, 1.42], [3.02, 1.42], [2.76, 0.88]],
    roofY: 1.33, bPillars: [2.45], inset: 0.11,
    taper: { nose: 0.08, noseLen: 0.7, tail: 0.03, top: 0.04, belt: 0.55, crown: 0.86 },
    hoods: 0.09, fins: { z0: 3.25, y0: 0.86, z1: 3.89, y1: 0.96, w: 0.06, h: 0.08 },
    bumperY: 0.4, lamps: { y: 0.66, x: 0.5, r: 0.09, z: 0.06 }, grille: { w: 0.78, h: 0.18, y: 0.55, slats: 3 },
    tails: { y: 0.8, x: 0.58 }, rearPlateY: 0.6,
  },
  // The Mini: a box on ten-inch wheels at its corners, strong tumblehome, the seams outside.
  mini: {
    L: 3.05, W: 1.41, r: 0.24, axles: [0.48, 2.52],
    top: [[0.03, 0.58], [0.16, 0.72], [0.65, 0.8], [2.9, 0.86], [3.03, 0.82]],
    cabin: [[0.68, 0.82], [1.05, 1.27], [1.16, 1.35], [2.55, 1.35], [2.74, 1.22], [2.88, 0.86]],
    roofY: 1.27, bPillars: [1.75], sill: 0.24, inset: 0.12,
    taper: { nose: 0.05, noseLen: 0.4, tail: 0.03, tailLen: 0.4, top: 0.09, belt: 0.5, crown: 0.86 },
    bumperY: 0.36, lamps: { y: 0.66, x: 0.5, r: 0.085 }, grille: { w: 0.56, h: 0.2, y: 0.53, slats: 4 },
    tails: { y: 0.66, x: 0.6 }, rearPlateY: 0.52,
  },
  // The Cortina: a slab, flat roof and straight waist, the grille the car's width, round lamps standing out of its tail.
  cortina: {
    L: 4.27, W: 1.59, r: 0.29, axles: [0.78, 3.27],
    top: [[0.03, 0.66], [0.15, 0.78], [1.3, 0.84], [3.6, 0.86], [4.25, 0.86]],
    cabin: [[1.4, 0.86], [1.88, 1.38], [1.98, 1.44], [3.05, 1.44], [3.15, 1.38], [3.55, 0.86]],
    roofY: 1.36, bPillars: [2.48], smooth: true,
    taper: { nose: 0.03, tail: 0.02, top: 0.03, belt: 0.6, crown: 0.86 },
    fins: { z0: 3.45, y0: 0.86, z1: 4.25, y1: 0.9, w: 0.05, h: 0.05, inn: 0.04 },
    bumperY: 0.42, lamps: { y: 0.64, x: 0.6, r: 0.085 }, grille: { w: 1.36, h: 0.2, y: 0.64, slats: 3 },
    tails: { y: 0.72, x: 0.58, round: true, r: 0.075 },
  },
  // The Farina saloon: three boxes, long straight fins to the tail, hooded lamps, a flat boot deck; the flash.
  farina: {
    L: 4.44, W: 1.61, r: 0.31, axles: [0.8, 3.35],
    top: [[0.03, 0.66], [0.22, 0.8], [1.4, 0.86], [3.4, 0.88], [4.0, 0.92], [4.42, 0.95]],
    cabin: [[1.46, 0.86], [1.96, 1.4], [2.12, 1.49], [3.15, 1.49], [3.5, 1.3], [3.74, 0.9]],
    roofY: 1.4, bPillars: [2.6],
    taper: { nose: 0.05, tail: 0.02, top: 0.04, belt: 0.55, crown: 0.9 },
    hoods: 0.08, fins: { z0: 3.2, y0: 0.9, z1: 4.42, y1: 1.07, w: 0.08, h: 0.1, inn: 0.06 },
    flash: { z0: 2.62, z1: 4.32, y: 0.76, h: 0.1 },
    bumperY: 0.42, lamps: { y: 0.7, x: 0.6, r: 0.09 }, grille: { w: 0.78, h: 0.3, y: 0.6, slats: 5 },
    tails: { y: 0.9, x: 0.66 },
  },
  minx: {
    L: 4.12, W: 1.54, r: 0.3, axles: [0.76, 3.2],
    top: [[0.03, 0.66], [0.25, 0.8], [1.3, 0.86], [3.5, 0.88], [3.95, 0.9], [4.1, 0.88]],
    cabin: [[1.36, 0.86], [1.86, 1.4], [2.02, 1.49], [2.95, 1.49], [3.34, 1.26], [3.55, 0.88]],
    roofY: 1.4, bPillars: [2.45],
    taper: { nose: 0.06, tail: 0.04, top: 0.05, belt: 0.55, crown: 0.88 },
    fins: { z0: 3.4, y0: 0.86, z1: 4.1, y1: 0.96, w: 0.05, h: 0.07 },
    flash: { z0: 1.0, z1: 4.0, y: 0.66, h: 0.06 },
    bumperY: 0.42, lamps: { y: 0.7, x: 0.57, r: 0.09 }, grille: { w: 0.7, h: 0.24, y: 0.58, slats: 5 },
    tails: { y: 0.8, x: 0.62 },
  },
  imp: {
    L: 3.53, W: 1.53, r: 0.265, axles: [0.62, 2.7],
    top: [[0.03, 0.56], [0.2, 0.66], [0.9, 0.74], [3.0, 0.82], [3.51, 0.8]],
    cabin: [[0.95, 0.74], [1.45, 1.3], [1.56, 1.38], [2.6, 1.38], [3.22, 1.18], [3.34, 0.82]],
    roofY: 1.3, bPillars: [2.05],
    taper: { nose: 0.06, tail: 0.04, top: 0.06, belt: 0.5, crown: 0.82 },
    bumperY: 0.36, lamps: { y: 0.58, x: 0.55, r: 0.085 }, grille: { w: 1.0, h: 0.04, y: 0.5 },
    tails: { y: 0.66, x: 0.6 }, rearPlateY: 0.56,
  },
  // The Herald: low and narrow, the whole front tipping forward on its hinge (the seam across the scuttle and down the
  // flanks), a slim roof on thin pillars, canted fins at the tail.
  herald: {
    L: 3.86, W: 1.52, r: 0.28, axles: [0.58, 2.9],
    top: [[0.03, 0.62], [0.12, 0.72], [1.3, 0.8], [3.3, 0.82], [3.62, 0.87], [3.84, 0.9]],
    cabin: [[1.36, 0.8], [1.8, 1.26], [1.9, 1.32], [2.9, 1.32], [3.02, 1.26], [3.2, 0.82]],
    roofY: 1.25, bPillars: [2.38], noseY: 0.5, inset: 0.15,
    taper: { nose: 0.06, tail: 0.04, top: 0.04, belt: 0.55, crown: 0.82 },
    fins: { z0: 3.15, y0: 0.84, z1: 3.84, y1: 0.98, w: 0.07, h: 0.07, inn: 0.07 },
    bumperY: 0.38, lamps: { y: 0.64, x: 0.58, r: 0.085 }, grille: { w: 0.7, h: 0.14, y: 0.52, slats: 3 },
    tails: { y: 0.82, x: 0.62 }, rearPlateY: 0.56,
  },
  // The Victor: long and clean, a low roof, the screen wrapped round to an upright pillar, hooded lamps, a long flat boot.
  victor: {
    L: 4.39, W: 1.63, r: 0.29, axles: [0.78, 3.32],
    top: [[0.03, 0.66], [0.2, 0.8], [1.45, 0.84], [3.6, 0.86], [4.37, 0.85]],
    cabin: [[1.5, 0.84], [1.53, 1.14], [2.0, 1.36], [2.12, 1.42], [3.05, 1.42], [3.44, 1.2], [3.7, 0.86]],
    roofY: 1.34, bPillars: [2.6],
    taper: { nose: 0.04, tail: 0.03, top: 0.04, belt: 0.6, crown: 0.86 },
    hoods: 0.06, flash: { z0: 0.3, z1: 4.2, y: 0.7, h: 0.07 },
    bumperY: 0.42, lamps: { y: 0.66, x: 0.62, r: 0.09 }, grille: { w: 1.3, h: 0.16, y: 0.6, slats: 3 },
    tails: { y: 0.74, x: 0.66 },
  },
  // The Rover: big, round and upright, a tall chrome grille, a high roof.
  rover: {
    L: 4.53, W: 1.68, r: 0.33, axles: [0.8, 3.57],
    top: [[0.03, 0.7], [0.3, 0.88], [1.35, 0.96], [3.5, 0.98], [4.2, 0.88], [4.51, 0.7]],
    cabin: [[1.46, 0.96], [1.9, 1.47], [2.1, 1.6], [3.2, 1.6], [3.74, 1.3], [4.0, 0.99]],
    roofY: 1.47, bPillars: [2.75], tailY: 0.6,
    taper: { nose: 0.14, noseLen: 0.9, tail: 0.2, tailLen: 1.1, top: 0.08, belt: 0.55, crown: 0.98 },
    bumperY: 0.46, lamps: { y: 0.82, x: 0.6, r: 0.1 }, grille: { w: 0.42, h: 0.52, y: 0.76, slats: 7 },
    tails: { y: 0.82, x: 0.68 }, rearPlateY: 0.66,
  },
};

/**
 * The Minor's humped front wings standing above the low bonnet, with the headlamps in their fronts. Gull Britannia:
 * (motors) and the rear wings over the back wheels, both wider than the doors between them, rounded as the body is.
 */
function minorWings(k: Kit): void {
  const r = 0.3;
  const taper = SPECS.minor!.taper;
  const top: [number, number][] = [[0.06, 0.66], [0.2, 0.85], [0.5, 0.87], [0.95, 0.82], [1.3, 0.84]];
  const shape = bodyShape(top, 1.34, [0.72], r + 0.05, 0.26, { noseY: 0.46, tailY: 0.7, archY: r });
  for (const sx of [-1, 1]) wing(k, shape, 0.36, 0.08, sx * (k.W / 2 - 0.18), taper, [0.72], r, 0.26);
}

function minorRearWings(k: Kit, L: number): void {
  const r = 0.3;
  const top: [number, number][] = [[2.42, 0.66], [2.62, 0.8], [3.15, 0.82], [3.5, 0.68]];
  const shape = bodyShape(top, L - 0.08, [2.9], r + 0.05, 0.3, { start: 2.32, noseY: 0.45, tailY: 0.5, archY: r });
  for (const sx of [-1, 1]) wing(k, shape, 0.3, 0.07, sx * (k.W / 2 - 0.15), SPECS.minor!.taper, [2.9], r, 0.3);
}

/**
 * Gull Britannia: (coachwork) a separate wing (the Minor's): the bevelled extrusion is measured and drawn far; near, it
 * is lofted, its top rolled over on both sides like a real wing's crown.
 */
function wing(k: Kit, shape: THREE.Shape, width: number, bevel: number, x: number, taper: Taper | undefined, axles: number[], r: number, sill: number): void {
  k.fine(
    () => k.profile('body', shape, width, bevel, x, undefined, taper),
    () => {
      const g = loftProfile(shape, { L: k.L, width, x, W: k.W, shoulder: 0.1, crown: 0.02, tuck: 0.02, endRound: 0.12, step: 0.2, lean: true, dense: axles.map((a) => [a - r - 0.15, a + r + 0.15] as const), fine: 0.13, taper, under: true, caps: true, tint: roadDirt(sill, axles, r) });
      k.add('body', g.get('body')!);
      k.add('black', g.get('under')!);
      k.add('body', g.get('cap')!);
    },
  );
}

/** The Minor's front half (saloon, Traveller, van): the wings, and the ridge down the middle of the bonnet. */
function minorFront(k: Kit): void {
  minorWings(k);
  k.strut('body', 0.28, 0.62, 1.12, 0.86, 0.07, 0.04, 0);
  if (!k.far) k.strut('chrome', 0.3, 0.645, 1.1, 0.875, 0.025, 0.02, 0);
}

function mini(k: Kit): void {
  carFromSpec(k, SPECS.mini!);
  // The external seams: a vertical flange at each A-pillar and a lip along each sill (the lip kept at a distance).
  k.pair('body', 0.04, 0.04, 2.0, k.W / 2 - 0.02, 0.27, 1.52);
  if (k.far) return;
  k.pair('body', 0.03, 0.52, 0.03, k.W / 2 - 0.03, 0.56, 0.66);
  // The door hinges outside, and the moustache over the grille.
  for (const y of [0.52, 0.74]) k.pair('chrome', 0.03, 0.05, 0.06, k.W / 2 - 0.02, y, 0.72);
  k.box('chrome', 0.62, 0.03, 0.04, 0, 0.64, -0.01);
}

function anglia(k: Kit): void {
  carFromSpec(k, SPECS.anglia!);
  // The roof's peak, out over the backward-raked rear window.
  const s = SPECS.anglia!;
  const t2 = tone(k);
  k.box(t2.role, s.W - 2 * (s.inset ?? 0.13) + 0.03, 0.04, 0.16, 0, 1.425, 3.0, t2.colour);
  // The crease along the flanks.
  if (!k.far) k.pair('chrome', 0.015, 0.02, 2.6, k.W / 2 + 0.002, 0.72, 2.3);
}

function farina(k: Kit): void {
  carFromSpec(k, SPECS.farina!);
}

function herald(k: Kit): void {
  carFromSpec(k, SPECS.herald!);
  // The bonnet's seam: across the scuttle and down each flank to the nose (the whole front lifts on its hinge).
  const W = k.W;
  k.box('trim', W - 0.2, 0.03, 0.03, 0, 0.815, 1.32);
  k.pair('trim', 0.02, 0.03, 1.28, W / 2 + 0.004, 0.66, 0.68);
}

function minx(k: Kit): void {
  carFromSpec(k, SPECS.minx!);
}

function cortina(k: Kit): void {
  carFromSpec(k, SPECS.cortina!);
  // The round tail lamps' bars (the badge-like cross is a shape of the lamp's lens, not a mark).
  if (!k.far) for (const sx of [-1, 1]) k.box('chrome', 0.012, 0.15, 0.012, sx * 0.58, 0.72, 4.305);
}

function rover(k: Kit): void {
  carFromSpec(k, SPECS.rover!);
  // The tall grille stands proud of the nose in its own chrome surround.
  k.box('chrome', 0.5, 0.6, 0.1, 0, 0.76, 0.04);
}

function minor(k: Kit): void {
  carFromSpec(k, SPECS.minor!);
  minorFront(k);
  minorRearWings(k, SPECS.minor!.L);
}

SPECS.traveller = {
    ...SPECS.minor!,
    L: 3.78,
    top: [[0.04, 0.5], [0.3, 0.6], [0.9, 0.7], [1.15, 0.84], [3.7, 0.88], [3.77, 0.86]],
    cabin: [[1.12, 0.84], [1.52, 1.34], [1.82, 1.49], [3.72, 1.5], [3.76, 0.88]],
    roofY: 1.38,
    bPillars: [2.15],
    tailY: 0.8,
    rearPlateY: 0.54,
    taper: { ...SPECS.minor!.taper, tail: 0.03, tailLen: 0.4 },
};

function traveller(k: Kit): void {
  const s = SPECS.traveller!;
  carFromSpec(k, s);
  minorFront(k);
  minorRearWings(k, s.L);
  // The ash frame outside the rear body: rails along it and uprights between the windows.
  const bw = s.bodyW ?? k.W;
  const x = bw / 2 - (s.inset ?? 0.13) + 0.02;
  for (const sx of [-1, 1]) {
    for (const y of [0.88, 1.2, 1.46]) k.box('wood', 0.04, 0.06, 1.66, sx * (y === 0.88 ? bw / 2 + 0.01 : x), y, 2.93);
    for (const zz of [2.12, 2.7, 3.25, 3.74]) k.box('wood', 0.04, 0.62, 0.06, sx * x, 1.17, zz);
  }
  for (const y of [0.9, 1.46]) k.box('wood', bw - 0.2, 0.06, 0.04, 0, y, 3.78);
  k.box('wood', 0.06, 0.6, 0.04, 0, 1.18, 3.78);
}

SPECS.minorvan = {
    ...SPECS.minor!,
    L: 3.78,
    top: [[0.04, 0.5], [0.3, 0.6], [0.9, 0.7], [1.15, 0.84], [1.95, 0.88]],
    cabin: [[1.12, 0.84], [1.52, 1.34], [1.82, 1.49], [2.0, 1.5], [2.0, 0.86]],
    roofY: 1.38,
    bPillars: [],
    tailY: 0.6,
    rearPlateY: 0.5,
    taper: { nose: 0.14, noseLen: 0.9, top: 0.05, belt: 0.5, crown: 0.88 },
};

/** Gull Britannia: (windscreen) the cars whose glass was let into plain black rubber, without a bright strip. */
const PLAIN_RUBBERS = new Set([SPECS.minor, SPECS.traveller, SPECS.minorvan, SPECS.mini, SPECS.imp]);

function minorVan(k: Kit): void {
  const s = SPECS.minorvan!;
  carFromSpec(k, s);
  minorFront(k);
  // The box body behind the cab: tall, square, rounded at the roof's edge; two doors at the back.
  k.profile('body', polyShape([[1.95, 0.27], [3.77, 0.27], [3.77, 1.58], [3.7, 1.68], [2.05, 1.7], [1.95, 1.6]], 0.02), k.W - 0.06, 0.05);
  if (!k.far) {
    k.box('trim', 0.02, 1.2, 0.02, 0, 0.95, 3.785);
    // Plain gold lettering on the side (no crown or cipher): a strip of letters.
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) k.box('cream', 0.006, 0.08, 0.1, sx * ((k.W - 0.06) / 2 + 0.002), 1.15, 2.2 + i * 0.16);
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

/**
 * Gull Britannia: (windscreen) a van's body or a lorry's cab near to, lofted from its side profile in one skin and cut in the
 * side view for its panes: the screen out of the loft's top between two heights, a window out of each flank. Behind them is
 * its cab (inside.ts): a bulkhead behind the seats, the skin's own inner face.
 */
interface Shell {
  shape: () => THREE.Shape;
  width: number;
  loft: Omit<LoftOptions, 'L' | 'W' | 'width' | 'classify' | 'taper'>;
  /** The screen's foot and head (m up), and the last z it is ever at. */
  screen: readonly [number, number, number];
  /** The side window: its foot and head, its front and back (z), and how far its front edge leans back over its height. */
  side: readonly [y0: number, y1: number, z0: number, z1: number, lean: number];
  /** Two flat panes with a pillar between, this wide. */
  pillar?: number;
  cab: Omit<Cab, 'L' | 'deck'>;
}

const VAN_LOFT = { shoulder: 0.09, crown: 0.02, tuck: 0.03, endRound: 0.16, step: 0.24, fine: 0.1 } as const;
const vanShell = (L: number, W: number, top: [number, number][], screen: [number, number][], axles: [number, number], r: number, roof: number): Shell => {
  const [z0, y0] = screen[0]!;
  const [z1, y1] = screen[1]!;
  const back = screen[2]![0];
  return {
    shape: () => bodyShape(top, L, axles, r + 0.05, 0.3, { noseY: 0.5, smooth: true, archY: r }),
    width: W,
    loft: { ...VAN_LOFT, dense: axles.map((a) => [a - r - 0.15, a + r + 0.15] as const), at: top.map(([z]) => z), under: true, caps: true },
    screen: [y0 + 0.02, y1, z1 + 0.05],
    side: [y0 + 0.03, y1 - 0.02, z0 + 0.13, back, z1 - z0],
    cab: { z0, z1: back + 0.24, half: W / 2 - 0.07, floor: 0.45, roof: roof - 0.04, drive: 1, bulkhead: true, head: [z1, y1] },
  };
};
const lorryCab = (): Shell => ({
  shape: () => bodyShape([[0.0, 1.55], [0.14, 2.42], [0.3, 2.5], [1.75, 2.5]], 1.75, [0.9], 0.53, 0.62, { smooth: false, noseY: 1.55, archY: 0.46 }),
  width: 2.29,
  loft: { shoulder: 0.08, crown: 0.015, endRound: 0.05, step: 0.3, dense: [[0.0, 0.15]], fine: 0.045, at: [0.38, 0.44, 0.56, 0.72, 0.9, 1.08, 1.24, 1.36, 1.42], under: true, caps: true, lean: true },
  screen: [1.64, 2.32, 0.2], side: [1.68, 2.26, 0.22, 1.24, 0.1], pillar: 0.06,
  cab: { z0: -0.02, z1: 1.76, half: 2.29 / 2 - 0.07, floor: 0.95, roof: 2.46, drive: 1, bulkhead: true, bench: true, head: [0.14, 2.34] },
});
const ARMY_LOFT = (dense: readonly [number, number]): Shell['loft'] => ({ shoulder: 0.06, crown: 0.01, endRound: 0.04, step: 0.3, dense: [dense], fine: 0.03, under: true, caps: true, lean: true });
const zilShell = (): Shell => ({
  shape: () => polyShape([[1.88, 0.95], [1.88, 1.72], [1.98, 2.28], [2.08, 2.36], [2.95, 2.36], [2.95, 0.95]], 0.02),
  width: 2.06, loft: ARMY_LOFT([1.88, 1.99]),
  screen: [1.79, 2.24, 2.06], side: [1.79, 2.23, 2.06, 2.66, 0.08], pillar: 0.07,
  cab: { z0: 1.87, z1: 2.95, half: 0.96, floor: 0.98, roof: 2.33, drive: -1, bulkhead: true, head: [1.98, 2.26] },
});
const SHELLS: Partial<Record<VehicleId, Shell>> = {
  // The pug nose: a short snub bonnet under a deep one-piece screen, the box behind.
  bedford: vanShell(3.91, 1.78, [[0.03, 0.62], [0.14, 0.8], [0.42, 0.93], [0.56, 1.0], [1.02, 1.76], [1.3, 1.88], [3.82, 1.9], [3.9, 1.84]], [[0.56, 1.0], [1.0, 1.74], [1.55, 1.74], [1.55, 1.0]], [0.56, 2.85], 0.3, 1.88),
  // A wide, rounded nose with a two-part flat screen and the lamps low in its face.
  thames: { ...vanShell(4.27, 1.85, [[0.03, 0.7], [0.05, 1.02], [0.2, 1.18], [0.28, 1.22], [0.62, 1.8], [0.95, 1.96], [4.2, 1.98], [4.26, 1.9]], [[0.28, 1.22], [0.6, 1.78], [1.3, 1.78], [1.3, 1.22]], [0.62, 3.2], 0.32, 1.96), pillar: 0.04 },
  flatbed: lorryCab(),
  coal: lorryCab(),
  // The garrison's, driven from the left (their figures: ZIL, gaz66).
  zil6: zilShell(),
  zilbox: zilShell(),
  gaz66: {
    shape: () => polyShape([[0.06, 0.9], [0.06, 1.55], [0.12, 2.3], [0.26, 2.44], [1.66, 2.44], [1.66, 0.9]], 0.02),
    width: 2.04, loft: ARMY_LOFT([0.06, 0.13]),
    screen: [1.62, 2.22, 0.2], side: [1.65, 2.15, 0.26, 1.14, 0.05], pillar: 0.07,
    cab: { z0: 0.04, z1: 1.66, half: 0.95, floor: 0.95, roof: 2.4, drive: -1, bulkhead: true, head: [0.13, 2.26] },
  },
};

/** Gull Britannia: (windscreen) the open cars' cabs, under a hood or a tilt: their tubs are cut open and their canvas has windows. */
const OPEN_CABS: Partial<Record<VehicleId, Cab>> = {
  gaz69: { L: 3.85, z0: 1.36, z1: 2.55, half: 0.72, deck: () => 1.04, floor: 0.55, roof: 1.92, drive: -1, bulkhead: true, head: [1.36, 1.53] },
  landrover: LANDROVER_CAB,
};

/** A shell's panes (the screen first) and its other pieces; `skin` is all of its painted surface. */
function shellOf(id: VehicleId): { shell: Shell; panes: THREE.BufferGeometry[]; skin: THREE.BufferGeometry; under?: THREE.BufferGeometry; caps?: THREE.BufferGeometry } | undefined {
  const o = SHELLS[id];
  if (!o) return undefined;
  const { L, W } = VEHICLE[id];
  const g = loftProfile(o.shape(), { ...o.loft, L, W, width: o.width, classify: (_z, _y, band) => (band === 'top' ? 'top' : band === 'shoulder' ? 'skin' : 'flank') });
  const skin = [g.get('skin')!];
  const keep = (q: THREE.BufferGeometry, inside: (x: number, y: number, z: number) => number): THREE.BufferGeometry => {
    const [a, b] = split(q, (x, y, z) => inside(x, y, z + L / 2));
    skin.push(b);
    return a;
  };
  const [ya, yb, zs] = o.screen;
  let screen = keep(keep(keep(g.get('top')!, (_x, _y, z) => zs - z), (_x, y) => yb - y), (_x, y) => y - ya);
  const panes: THREE.BufferGeometry[] = [];
  if (o.pillar) {
    const p = o.pillar / 2;
    const [left, rest] = split(screen, (x) => -p - x);
    panes.push(left);
    screen = keep(rest, (x) => x - p);
  }
  panes.push(screen);
  const [y0, y1, z0, z1, lean] = o.side;
  const side = keep(keep(keep(keep(g.get('flank')!, (_x, y) => y - y0), (_x, y) => y1 - y), (_x, _y, z) => z1 - z), (_x, y, z) => z - z0 - (lean * (y - y0)) / (y1 - y0));
  panes.push(side);
  const whole = joined(skin);
  skins.set(o, whole.clone());
  return { shell: o, panes, skin: whole, under: g.get('under'), caps: g.get('cap') };
}

/** Add a shell to a model: painted, glazed, its rubbers in. */
function addShell(k: Kit, id: VehicleId, tint?: (z: number, y: number) => readonly [number, number, number] | undefined): void {
  const { shell, panes, skin, under, caps } = shellOf(id)!;
  if (tint) {
    const p = skin.getAttribute('position');
    const t = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) t.set(tint(p.getZ(i) + k.L / 2, p.getY(i)) ?? [1, 1, 1], i * 3);
    skin.setAttribute('aTint', new THREE.BufferAttribute(t, 3));
  }
  k.add('body', skin);
  if (under) k.add('black', under);
  if (caps) k.add('body', caps);
  const front = shell.pillar ? 2 : 1;
  for (const [i, pane] of panes.entries()) {
    k.add('black', rubbers(pane, 0.024), RUBBER);
    k.add('glass', markPane(pane, k.L, [shell.cab.z0, shell.screen[0]], i < front));
  }
}

/** A forward-control van's body (Bedford CA, Thames 400E): side profile, glass, sliding-door line. */
function fcVan(k: Kit, id: 'bedford' | 'thames', top: [number, number][], screen: [number, number][], axles: [number, number], r: number, lamps: { y: number; x: number }, grille: { w: number; h: number; y: number; slats: number }): void {
  const W = k.W;
  const side = bodyShape(top, k.L, axles, r + 0.05, 0.3, { noseY: 0.5, smooth: true, archY: r });
  // Gull Britannia: (coachwork) near, the body is lofted (loft.ts): the roof's edges rolled, the nose's corners rounded
  // in plan, road dirt along the sills; two pressed ribs down each flank of the van's box. The plain extrusion is what
  // is measured (Part.use).
  k.fine(
    () => k.profile('body', side, W, 0.08),
    () => {
      // (windscreen) with its panes cut out of it, and a cab behind them.
      addShell(k, id, roadDirt(0.3, axles, r));
      const z0 = screen[2]![0] + 0.2;
      for (const y of [0.95, 1.35]) k.pair('body', 0.02, 0.035, k.L - z0 - 0.25, W / 2 + 0.004, y, (z0 + k.L - 0.25) / 2);
    },
  );
  // The screen, set just proud of the body's face, and the cab's side windows (far, and as measured; near, they are cut
  // out of the shell).
  const sz = screen[2]![0];
  const sy0 = screen[0]![1] + 0.04;
  const sy1 = screen[1]![1] - 0.04;
  k.fine(
    () => {
      k.profile('glass', polyShape(screen.map(([z, y]) => [z - 0.06, y + 0.02] as [number, number])), W - 0.22, 0.01);
      k.pair('glass', 0.02, sy1 - sy0, Math.max(0.2, sz - screen[1]![0] - 0.15), W / 2 + 0.002, (sy0 + sy1) / 2, (screen[1]![0] + sz) / 2 + 0.05);
    },
    () => undefined,
  );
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
  // Gull Britannia: (craft) mirrors, wipers, the cab door's lines and handle.
  cabFurniture(k, { W, screenZ: screen[0]![0], screenY: [screen[0]![1], screen[1]![1]], doorZ: [screen[1]![0] + 0.02, sz + 0.05], doorY: [0.42, screen[1]![1]], mirrorY: screen[1]![1] - 0.1, mirrorZ: screen[1]![0] - 0.05 });
  k.plate(-0.03, 0.42, true);
  k.plate(k.L + 0.03, 0.62, false, 0.36, 0.1, 5);
}

function bedford(k: Kit): void {
  // The pug nose: a short snub bonnet under a deep one-piece screen, the box behind.
  fcVan(k, 'bedford', [[0.03, 0.62], [0.14, 0.8], [0.42, 0.93], [0.56, 1.0], [1.02, 1.76], [1.3, 1.88], [3.82, 1.9], [3.9, 1.84]], [[0.56, 1.0], [1.0, 1.74], [1.55, 1.74], [1.55, 1.0]], [0.56, 2.85], 0.3, { y: 0.78, x: 0.62 }, { w: 0.6, h: 0.26, y: 0.72, slats: 4 });
}

function thames(k: Kit): void {
  // A wide, rounded nose with a two-part flat screen and the lamps low in its face.
  fcVan(k, 'thames', [[0.03, 0.7], [0.05, 1.02], [0.2, 1.18], [0.28, 1.22], [0.62, 1.8], [0.95, 1.96], [4.2, 1.98], [4.26, 1.9]], [[0.28, 1.22], [0.6, 1.78], [1.3, 1.78], [1.3, 1.22]], [0.62, 3.2], 0.32, { y: 0.74, x: 0.64 }, { w: 0.9, h: 0.22, y: 0.98, slats: 3 });
  if (!k.far) k.box('trim', 0.03, 0.56, 0.02, 0, 1.5, 0.42);
}

/**
 * Gull Britannia: (craft) the details a heavy vehicle shares at a gull's distance: a pair of mirrors on arms out from
 * the cab's front corners, wipers on the screen, a door with its handle and the step under it. Drawing only (thin, so
 * the measured shape keeps the body's envelope: solidShapes' opening takes away anything under 0.3 m across).
 */
function cabFurniture(k: Kit, o: { W: number; screenZ: number; screenY: [number, number]; doorZ: [number, number]; doorY: [number, number]; mirrorY: number; mirrorZ: number; step?: number }): void {
  if (k.far) return;
  k.as('loose', () => cabMirrors(k, o));
  k.as('draw', () => cabDetails(k, o));
}

function cabMirrors(k: Kit, o: { W: number; mirrorY: number; mirrorZ: number }): void {
  const { W } = o;
  for (const sx of [-1, 1]) {
    // Mirror on a bent arm, its glass facing aft.
    k.strut('black', o.mirrorZ, o.mirrorY - 0.25, o.mirrorZ + 0.05, o.mirrorY - 0.05, 0.025, 0.025, sx * (W / 2 + 0.02));
    k.box('black', 0.22, 0.025, 0.025, sx * (W / 2 + 0.12), o.mirrorY - 0.26, o.mirrorZ);
    k.box('black', 0.025, 0.36, 0.025, sx * (W / 2 + 0.22), o.mirrorY - 0.1, o.mirrorZ + 0.02);
    k.box('black', 0.14, 0.26, 0.04, sx * (W / 2 + 0.22), o.mirrorY + 0.04, o.mirrorZ + 0.04);
    k.box('glass', 0.11, 0.22, 0.01, sx * (W / 2 + 0.22), o.mirrorY + 0.04, o.mirrorZ + 0.065);
  }
}

function cabDetails(k: Kit, o: { W: number; screenZ: number; screenY: [number, number]; doorZ: [number, number]; doorY: [number, number]; step?: number }): void {
  const { W } = o;
  for (const sx of [-1, 1]) {
    // The door: its shut lines, a chrome handle, and the step under it.
    const [z0, z1] = o.doorZ;
    const [y0, y1] = o.doorY;
    k.box('trim', 0.012, y1 - y0, 0.02, sx * (W / 2 + 0.004), (y0 + y1) / 2, z0);
    k.box('trim', 0.012, y1 - y0, 0.02, sx * (W / 2 + 0.004), (y0 + y1) / 2, z1);
    k.box('trim', 0.012, 0.02, z1 - z0, sx * (W / 2 + 0.004), y0, (z0 + z1) / 2);
    k.box('chrome', 0.03, 0.03, 0.16, sx * (W / 2 + 0.015), y0 + (y1 - y0) * 0.55, z1 - 0.14);
    if (o.step !== undefined) k.box('black', 0.18, 0.04, 0.4, sx * (W / 2 - 0.09), o.step, (z0 + z1) / 2);
  }
  // Two wipers parked along the foot of the screen.
  for (const sx of [-1, 1]) k.strut('black', o.screenZ - 0.01, o.screenY[0] + 0.04, o.screenZ - 0.01, o.screenY[0] + 0.42, 0.015, 0.015, sx * W * 0.18);
}

/** Gull Britannia: (craft) a pressed mudguard over a wheel (both faces), `w` across at x, from angle a0 to a1 (0 at the top, + towards the nose). */
function mudguard(k: Kit, zNose: number, r: number, x: number, w: number, a0 = 1.45, a1 = -1.35, role: Role = 'black', colour?: number): void {
  arcStrip(k, role, zNose, r, x, r + 0.07, w, a0, a1, 0.025, colour);
}

/**
 * A forward-control lorry (a tilted cab, Bedford TK style): the cab, chassis, a wooden bed; coal or a flat load.
 * Gull Britannia: (craft) the cab over its front wheels' arches, a split screen, doors, mirrors, wipers, indicators and
 * a grille of slats; under the bed two chassis rails on cross-members, the fuel tank and battery box, twin rear wheels
 * under mudguards; drop sides of planks on their hinges, rope over the sheeted load. The envelope (length, width, the
 * cab's top, the bed's sides) is as before.
 */
function lorry(k: Kit, coal: boolean): void {
  k.as('measure', () => lorryShape(k, coal));
  k.as('draw', () => lorryForm(k, coal));
}

function lorryForm(k: Kit, coal: boolean): void {
  const W = k.W;
  const r = 0.46;
  const cabL = 1.75;
  const fa = 0.9;
  if (!k.far) addShell(k, coal ? 'coal' : 'flatbed');
  else {
    k.profile('body', bodyShape([[0.0, 1.55], [0.14, 2.42], [0.3, 2.5], [cabL, 2.5]], cabL, [fa], r + 0.07, 0.62, { smooth: false, noseY: 1.55, archY: r }), W, 0.05);
  // The split screen, raked, with its centre pillar; the cab's side windows and the quarter lights.
    k.profile('glass', polyShape([[-0.02, 1.62], [0.12, 2.3], [0.3, 2.34], [0.3, 1.62]]), W - 0.2, 0.01);
    k.pair('glass', 0.02, 0.58, 0.72, W / 2 + 0.002, 1.97, 0.86);
  }
  if (!k.far) k.pair('black', 0.012, 0.58, 0.025, W / 2 - 0.004, 1.97, 0.62, RUBBER);
  // The front: a grille panel of slats, lamps in the corners, indicators over them, the bumper with its plate.
  k.box('trim', 1.1, 0.36, 0.04, 0, 1.02, 0.0);
  if (!k.far) for (let i = 0; i < 5; i++) k.box('chrome', 1.02, 0.03, 0.02, 0, 0.88 + i * 0.07, -0.022);
  k.headlamps(0.0, 0.92, 0.85, 0.1);
  if (!k.far) for (const sx of [-1, 1]) k.box('amber', 0.1, 0.06, 0.03, sx * 0.85, 1.13, -0.01);
  k.box('black', W, 0.2, 0.14, 0, 0.6, 0.02);
  k.plate(-0.06, 0.6, true);
  cabFurniture(k, { W, screenZ: 0.0, screenY: [1.63, 2.3], doorZ: [0.98, 1.68], doorY: [0.95, 2.36], mirrorY: 2.0, mirrorZ: 0.12, step: 0.55 });
  if (!k.far) k.pair('trim', 0.03, 0.03, cabL - 0.3, W / 2 - 0.01, 2.46, cabL / 2 + 0.15);
  // Chassis: two rails on cross-members, the fuel tank and the battery box hung on them, the exhaust.
  const rail = (W - 1.4) / 2 + 0.05;
  const len = k.L - cabL + 0.6;
  k.pair('black', 0.1, 0.24, len, rail, 0.82, k.L - len / 2);
  if (!k.far) {
    for (let i = 0; i < 4; i++) k.box('black', rail * 2, 0.12, 0.08, 0, 0.82, cabL + 0.3 + i * ((k.L - cabL - 0.5) / 3));
    k.cyl('black', 0.22, 0.22, 0.8, 'z', W / 2 - 0.42, 0.76, cabL + 0.75, 12);
    k.box('trim', 0.4, 0.36, 0.5, -(W / 2 - 0.42), 0.76, cabL + 0.75);
    k.cyl('black', 0.04, 0.04, 1.4, 'z', -0.3, 0.5, cabL + 1.4, 6);
    // Gull Britannia: (review 10) the pipe comes down from the engine and hangs from the second cross-member (it lay
    // under the chassis in the air).
    k.as('draw', () => {
      k.strut('black', cabL + 0.72, 0.5, cabL + 0.3, 0.8, 0.06, 0.06, -0.3);
      k.box('black', 0.02, 0.3, 0.03, -0.3, 0.63, cabL + 0.3 + (k.L - cabL - 0.5) / 3);
    });
  }
  // The bed on its bearers, the headboard, drop sides of planks with their hinges and catches.
  const bedL = k.L - cabL - 0.15;
  const bz = cabL + 0.15 + bedL / 2;
  k.box('wood', W, 0.1, bedL, 0, 1.1, bz);
  const side = coal ? 'body' : 'wood';
  k.pair(side, 0.06, 0.4, bedL, W / 2 - 0.03, 1.35, bz);
  k.box(side, W, 0.4, 0.06, 0, 1.35, k.L - 0.03);
  k.box('body', W - 0.1, 0.5, 0.08, 0, 1.4, cabL + 0.1);
  if (!k.far) {
    // Plank lines, the hinges under the sides' feet, and the corner posts.
    for (const y of [1.22, 1.35, 1.48]) {
      k.pair('trim', 0.012, 0.012, bedL - 0.1, W / 2 + 0.002, y, bz);
      k.box('trim', W - 0.1, 0.012, 0.012, 0, y, k.L + 0.002);
    }
    for (let i = 0; i < 4; i++) k.pair('steel', 0.02, 0.06, 0.12, W / 2 + 0.006, 1.12, cabL + 0.5 + i * (bedL - 0.6) / 3);
    for (const zz of [cabL + 0.2, k.L - 0.05]) k.pair('black', 0.07, 0.44, 0.07, W / 2 - 0.02, 1.36, zz);
    for (let i = 0; i < 5; i++) k.pair('black', 0.03, 0.06, 0.03, W / 2 + 0.01, 1.53, cabL + 0.45 + i * (bedL - 0.5) / 4);
    for (const x of [-0.6, 0, 0.6]) k.box('wood', 0.08, 0.12, bedL - 0.2, x, 1.0, bz);
  }
  if (coal) {
    // Hundredweight sacks stood in rows.
    const cols = k.far ? 3 : 5;
    const rows = k.far ? 4 : 7;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) k.sphere('load', 0.22, 1, 1.5, 0.9, -W / 2 + 0.25 + (i * (W - 0.5)) / (cols - 1), 1.45, cabL + 0.45 + (j * (bedL - 0.6)) / (rows - 1), 6);
  } else {
    // Crates, and a load under a tarpaulin with ropes over it to the hooks.
    k.box('wood', 1.0, 0.6, 1.2, -0.4, 1.45, cabL + 1.2);
    k.box('wood', 0.8, 0.5, 0.9, 0.5, 1.4, cabL + 1.4);
    k.box('canvas', 1.9, 0.7, 1.6, 0, 1.5, k.L - 1.2);
    if (!k.far) {
      for (const dz of [-0.55, 0, 0.55]) k.box('cream', 1.94, 0.02, 0.025, 0, 1.86, k.L - 1.2 + dz);
      for (const dz of [-0.55, 0, 0.55]) k.pair('cream', 0.02, 0.36, 0.025, 0.97, 1.68, k.L - 1.2 + dz);
      for (const [x, z] of [[-0.4, cabL + 1.2], [0.5, cabL + 1.4]] as const) {
        k.box('trim', 0.012, 0.58, 1.18, x - 0.25, 1.45, z);
        k.box('trim', 0.012, 0.58, 1.18, x + 0.25, 1.45, z);
      }
    }
  }
  // Wheels: single at the front, twin at the back under its mudguards; the rear lamps on their bracket.
  k.axle(fa, r, W - 0.3, 0.26, false);
  for (const sx of [-1, 1]) {
    k.wheel(4.3, r, sx * ((W - 0.5) / 2 + 0.11), 0.2, false);
    k.innerTwin(4.3, r, sx * ((W - 0.5) / 2 - 0.11), 0.2);
  }
  if (!k.far) for (const sx of [-1, 1]) mudguard(k, 4.3, r, sx * ((W - 0.5) / 2), 0.5);
  if (!k.far) k.box('black', W - 0.2, 0.08, 0.06, 0, 0.84, k.L - 0.02);
  for (const sx of [-1, 1]) k.box('tail', 0.12, 0.1, 0.04, sx * (W / 2 - 0.15), 0.9, k.L);
  if (!k.far) for (const sx of [-1, 1]) k.box('amber', 0.08, 0.08, 0.03, sx * (W / 2 - 0.3), 0.9, k.L + 0.01);
  k.plate(k.L + 0.04, 0.88, false, 0.36, 0.1, 5);
}

/** Gull Britannia: (craft) the lorry as it was before the finer one (lorry below): what its solid shape is measured from. */
function lorryShape(k: Kit, coal: boolean): void {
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
  // Gull Britannia: (review 10) as drawn the rear plate is on the deck's end (it stood 7 cm behind and above it).
  if (k.far) k.plate(k.L - 0.04, 0.52, false, 0.36, 0.1, 5);
  else k.plate(k.L + 0.03, 0.62, false, 0.36, 0.1, 5);
}

/**
 * Gull Britannia: (groundeye; E-19) the letters of a destination blind as strokes in a unit square (x to the reader's
 * right, y up), sans, as a blind's were. Only the letters the blinds below need.
 */
const BLIND: Record<string, readonly (readonly [number, number, number, number])[]> = {
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.36, 0.8, 0.36]],
  D: [[0, 0, 0, 1], [0, 1, 0.65, 1], [0.65, 1, 1, 0.72], [1, 0.72, 1, 0.28], [1, 0.28, 0.65, 0], [0.65, 0, 0, 0]],
  E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.52, 0.8, 0.52], [0, 0, 1, 0]],
  H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.52, 1, 0.52]],
  M: [[0, 0, 0, 1], [0, 1, 0.5, 0.3], [0.5, 0.3, 1, 1], [1, 1, 1, 0]],
  N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]],
  O: [[0, 0.2, 0, 0.8], [0, 0.8, 0.25, 1], [0.25, 1, 0.75, 1], [0.75, 1, 1, 0.8], [1, 0.8, 1, 0.2], [1, 0.2, 0.75, 0], [0.75, 0, 0.25, 0], [0.25, 0, 0, 0.2]],
  R: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0.8, 1, 1, 0.8], [1, 0.8, 0.8, 0.48], [0.8, 0.48, 0, 0.48], [0.5, 0.48, 1, 0]],
  S: [[1, 0.9, 0.7, 1], [0.7, 1, 0.2, 1], [0.2, 1, 0, 0.78], [0, 0.78, 0.2, 0.55], [0.2, 0.55, 0.8, 0.45], [0.8, 0.45, 1, 0.22], [1, 0.22, 0.8, 0], [0.8, 0, 0.3, 0], [0.3, 0, 0, 0.1]],
  T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]],
  V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]],
  U: [[0, 1, 0, 0.2], [0, 0.2, 0.25, 0], [0.25, 0, 0.75, 0], [0.75, 0, 1, 0.2], [1, 0.2, 1, 1]],
};

/**
 * Destination box at the front: a black blind with a cream line of words. Gull Britannia: (groundeye; E-19) with a word
 * on it, 0.17 m high, for a gull that passes at 10 or 15 m, where a cream dash was. The place only: no service, operator
 * or number. The dash stays in the measured shape (src/gull/game/moverShapes.json), so nothing solid changes.
 */
function destination(k: Kit, y: number, zNose: number, w = 1.1, place = 'DARTMOUTH'): void {
  k.box('black', w, 0.26, 0.05, 0, y, zNose);
  // The word is on the plain model too (some 80 triangles, on three or four buses in the town): the plain one is what the
  // default preset shows from 14 m (fleet.ts PLAIN_NEAR), which is where the word is read.
  if (!k.far) k.as('measure', () => k.box('cream', w * 0.8, 0.07, 0.02, 0, y, zNose - 0.03));
  k.as('draw', () => {
    const H = 0.17;
    const T = 0.024;
    const pitch = Math.min(0.15, (w - 0.1) / place.length);
    const W = pitch * 0.68;
    [...place].forEach((ch, i) => {
      const x0 = (i - (place.length - 1) / 2) * pitch - W / 2;
      for (const [ax, ay, bx, by] of BLIND[ch] ?? []) {
        const dx = (bx - ax) * W;
        const dy = (by - ay) * (H - T);
        const g = new THREE.PlaneGeometry(Math.hypot(dx, dy) + T * 0.7, T).rotateZ(Math.atan2(dy, dx));
        // Laid out for a reader looking at it, then turned to face the way the bus goes.
        g.translate(x0 + ((ax + bx) / 2) * W, ((ay + by) / 2 - 0.5) * (H - T), 0).rotateY(Math.PI);
        k.add('cream', g.translate(0, y, k.z(zNose - 0.029)));
      }
    });
  });
}

/** A word of BLIND's letters as strokes, `H` high and `D` thick (or flat), about the plane z = 0 and read from +z, its middle at the origin. */
function strokes(word: string, H: number, T: number, pitch: number, each: (g: THREE.BufferGeometry) => void, D = 0): void {
  const W = pitch * 0.68;
  [...word].forEach((ch, i) => {
    const x0 = (i - (word.length - 1) / 2) * pitch - W / 2;
    for (const [ax, ay, bx, by] of BLIND[ch] ?? []) {
      const dx = (bx - ax) * W;
      const dy = (by - ay) * (H - T);
      const long = Math.hypot(dx, dy) + T * 0.7;
      const edge = D > 0 && Math.abs(dy) < 1e-6 && ay > 0.4;
      const g = edge ? new THREE.BoxGeometry(long, T, D) : new THREE.PlaneGeometry(long, T).translate(0, 0, D / 2);
      // (Of a raised letter's upper level strokes, the face and the upper edge, which the light takes: BoxGeometry's fifth and third sides.)
      if (edge) g.setIndex([...g.index!.array].filter((_, q) => (q >= 12 && q < 18) || (q >= 24 && q < 30)));
      each(g.rotateZ(Math.atan2(dy, dx)).translate(x0 + ((ax + bx) / 2) * W, ((ay + by) / 2 - 0.5) * (H - T), 0));
    }
  });
}

/**
 * The fleetname along a side. Gull Britannia: (oddments, item 16) in letters, where sixteen cream squares were: the
 * county, and no operator. The squares stay in the measured shape.
 */
function fleetname(k: Kit, y: number, z0: number): void {
  if (k.far) return;
  k.as('measure', () => {
    for (const sx of [-1, 1]) for (let i = 0; i < 16; i++) if (i !== 7) k.box('cream', 0.006, 0.12, 0.11, sx * (k.W / 2 + 0.006), y, z0 + i * 0.16);
  });
  k.as('draw', () => {
    for (const sx of [-1, 1]) strokes('DEVON', 0.19, 0.028, 0.27, (g) => k.add('cream', g.rotateY(sx * Math.PI / 2).translate(sx * (k.W / 2 + 0.006), y, k.z(z0 + 1.2))), 0.006);
  });
}

/**
 * Gull Britannia: (oddments, item 16) the black rail along a bus's foot, from z0 to z1. It stops at the wheels: it was one
 * piece and ran across their hubs. The one piece is still what is measured, and no cell of the bake sees it (the cream
 * band over it stands further out).
 */
function busRail(k: Kit, w: number, y: number, h: number, z0: number, z1: number, axles: readonly number[], r: number): void {
  k.as('measure', () => k.box('black', w, h, z1 - z0, 0, y, (z0 + z1) / 2));
  k.as('draw', () => {
    const cut = [z0, ...axles.flatMap((a) => [a - r - 0.085, a + r + 0.085]), z1];
    for (let i = 0; i + 1 < cut.length; i += 2) {
      const l = cut[i + 1]! - cut[i]!;
      // (Its two faces: what is behind them is the body.)
      if (l > 0.05) for (const sx of [-1, 1]) k.add('black', new THREE.PlaneGeometry(l, h).rotateY((sx * Math.PI) / 2).translate((sx * w) / 2, y, k.z(cut[i]! + l / 2)));
    }
  });
}

/**
 * Gull Britannia: (oddments, item 16) a bus's flanks under the windows, near to: the panels they are made of, a bead along
 * them that takes the light, road dirt thrown up behind each wheel and washed down between the joints. One skin 3 mm
 * proud of the body (the glass, the bands and the name stand further out), cut round the arches, its marks a tint at each
 * corner. Drawing only, parked or on the move. `bead` is the bead's height, where it stops; `ends` by side (−1, 1).
 */
function busFlanks(k: Kit, o: { axles: readonly number[]; r: number; bead: number; foot?: number; ends: readonly [readonly [number, number], readonly [number, number]] }): void {
  if (k.far) return;
  const foot = o.foot ?? 0.35;
  const arch = o.r + 0.086;
  const dirt = roadDirt(foot, o.axles, o.r, 0.55, 0.9);
  for (const [n, sx] of [-1, 1].entries()) {
    const [z0, z1] = o.ends[n]!;
    const joints: number[] = [];
    const bays = Math.round((z1 - z0) / 1.6);
    for (let i = 1; i < bays; i++) joints.push(z0 + ((z1 - z0) * i) / bays);
    const cols: { z: number; k: number }[] = [{ z: z0, k: 1 }, { z: z1, k: 1 }];
    for (const j of joints) cols.push({ z: j - 0.014, k: 1 }, { z: j, k: 0.34 }, { z: j + 0.014, k: 1.14 });
    for (const a of o.axles) for (const t of [-1, -0.8, 0, 0.8, 1]) cols.push({ z: a + t * arch, k: 1 });
    const at = cols.filter((c) => c.z >= z0 && c.z <= z1).sort((p, q) => p.z - q.z).filter((c, i, l) => i === 0 || c.z - l[i - 1]!.z > 0.004);
    const pos: number[] = [];
    const tint: number[] = [];
    const idx: number[] = [];
    const rows = 4;
    for (const c of at) {
      let y0 = foot;
      for (const a of o.axles) if (Math.abs(c.z - a) < arch) y0 = Math.max(y0, o.r + Math.sqrt(arch * arch - (c.z - a) ** 2));
      y0 = Math.min(y0, o.bead - 0.02);
      const ys = [y0, y0 + (o.bead - 0.014 - y0) * 0.45, o.bead - 0.014, o.bead];
      ys.forEach((y, i) => {
        const d = dirt(c.z, y) ?? [1, 1, 1];
        // Washed down from the bead in streaks; a little dull everywhere.
        const wash = 0.93 - 0.13 * (0.5 + 0.5 * Math.sin(c.z * 9.1 + n * 2) * Math.sin(c.z * 3.7)) * (i < 3 ? 1 : 0.3);
        const line = i === 2 ? 0.5 : i === 3 ? 1.7 : 1;
        pos.push(sx * (k.W / 2 + 0.003), y, k.z(c.z));
        // (Dust is lighter than this green, not darker: towards a dry grey brown.)
        const dust = 1 - d[0];
        tint.push((d[0] + dust * 3.1) * wash * c.k * line, (d[1] + dust * 1.3) * wash * c.k * line, (d[2] + dust * 1.4) * wash * c.k * line);
      });
    }
    for (let c = 0; c + 1 < at.length; c++)
      for (let i = 0; i + 1 < rows; i++) {
        const a = c * rows + i;
        const b = a + rows;
        // Seen from outside: z runs aft, and +x is the reader's near side.
        if (sx > 0) idx.push(a, a + 1, b, a + 1, b + 1, b);
        else idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    k.as('draw', () => k.add('body', g));
  }
}

/**
 * Gull Britannia: (craft) a bus's or a coach's running gear and furniture: twin rear wheels, mirrors on their arms,
 * wipers on the screen, a rain strip over the side windows and the top-light vents along them, and the rear lamps'
 * reflectors. Drawing only, inside the envelope but for the mirrors (thin: not part of the measured shape).
 */
function busGear(k: Kit, o: { front: number; rear: number; r: number; screenZ: number; screenY: number; rain?: number; vents?: { y: number; z0: number; z1: number; n: number } }): void {
  const W = k.W;
  k.axle(o.front, o.r, W - 0.3, 0.28, false);
  k.as('measure', () => k.axle(o.rear, o.r, W - 0.5, 0.45, false));
  k.as('draw', () => {
    for (const sx of [-1, 1]) {
      k.wheel(o.rear, o.r, sx * ((W - 0.5) / 2 + 0.12), 0.21, false);
      k.innerTwin(o.rear, o.r, sx * ((W - 0.5) / 2 - 0.12), 0.21);
    }
  });
  if (k.far) return;
  k.as('loose', () => busLoose(k, o));
  // The wipers stand proud of the screen: 'loose', so that a parked bus (baked) leaves them out (population.ts).
  k.as('loose', () => {
    for (const sx of [-1, 1]) k.strut('black', o.screenZ - 0.015, o.screenY + 0.05, o.screenZ - 0.015, o.screenY + 0.5, 0.015, 0.015, sx * W * 0.2);
  });
}

/**
 * Gull Britannia: (review 10) how far it is from a point of the model (z from the nose) to what is drawn so far, across,
 * up or towards the tail, or null if nothing is within `max`: for an arm or a hanger that must reach the body, wherever the skin is.
 * Only the first `upTo` parts are looked at (the body, not the fitting that asks).
 */
function reachOf(k: Kit, upTo: number, x: number, y: number, zNose: number, dir: 'x+' | 'x-' | 'y+' | 'z+', max: number): number | null {
  const probe = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const d = dir === 'x+' ? [1, 0, 0] : dir === 'x-' ? [-1, 0, 0] : dir === 'y+' ? [0, 1, 0] : [0, 0, 1];
  const ray = new THREE.Raycaster(new THREE.Vector3(x, y, zNose - k.L / 2), new THREE.Vector3(d[0], d[1], d[2]), 0, max);
  const hit = ray.intersectObjects(k.parts.slice(0, upTo).filter((q) => q.use !== 'measure').map((q) => new THREE.Mesh(q.geo, probe)))[0];
  probe.dispose();
  return hit ? hit.distance : null;
}

function busLoose(k: Kit, o: { screenZ: number; screenY: number; rain?: number; vents?: { y: number; z0: number; z1: number; n: number } }): void {
  const W = k.W;
  const body = k.parts.length;
  for (const sx of [-1, 1]) {
    k.strut('black', o.screenZ + 0.05, o.screenY + 0.55, o.screenZ - 0.25, o.screenY + 0.75, 0.025, 0.025, sx * (W / 2 + 0.05));
    // Gull Britannia: (review 10) the arm's foot is on the body (it stood off it, in the air): in to the side where the
    // side is beside it; else to the front corner behind it (a raked screen); else up to the canopy over it (a
    // half-cab's near side, over the bonnet).
    const x = sx * (W / 2 + 0.05);
    const y = o.screenY + 0.55;
    const z = o.screenZ + 0.05;
    const side = reachOf(k, body, x, y, z, sx > 0 ? 'x-' : 'x+', 0.3);
    if (side !== null) k.box('black', side + 0.03, 0.025, 0.025, x - (sx * (side + 0.03)) / 2, y, z);
    else {
      const xi = sx * (W / 2 - 0.06);
      k.box('black', 0.135, 0.025, 0.025, (x + xi) / 2, y, z);
      const back = reachOf(k, body, xi, y, z, 'z+', 0.6);
      const up = back === null ? reachOf(k, body, xi, y, z + 0.15, 'y+', 1.6) : null;
      if (back !== null) k.box('black', 0.025, 0.025, back + 0.03, xi, y, z + (back + 0.03) / 2);
      else if (up !== null) {
        k.box('black', 0.025, 0.025, 0.175, xi, y, z + 0.075);
        k.box('black', 0.025, up + 0.03, 0.025, xi, y + (up + 0.03) / 2, z + 0.15);
      }
    }
    k.box('black', 0.025, 0.4, 0.025, sx * (W / 2 + 0.06), o.screenY + 0.55, o.screenZ - 0.25);
    k.box('black', 0.13, 0.3, 0.04, sx * (W / 2 + 0.08), o.screenY + 0.5, o.screenZ - 0.27);
    k.box('glass', 0.1, 0.25, 0.01, sx * (W / 2 + 0.08), o.screenY + 0.5, o.screenZ - 0.245);
  }
  if (o.rain !== undefined) k.pair('chrome', 0.02, 0.025, k.L - 0.8, W / 2 + 0.006, o.rain, k.L / 2 + 0.2);
  if (o.vents) {
    const v = o.vents;
    for (let i = 0; i < v.n; i++) k.pair('chrome', 0.02, 0.1, 0.42, W / 2 + 0.008, v.y, v.z0 + ((v.z1 - v.z0) * (i + 0.5)) / v.n);
  }
}

/**
 * Gull Britannia: (coachwork) a bus's body (or its upper deck) lofted near (loft.ts): the roof's edges rolled into a dome,
 * the ends rounded in plan, road dirt along the skirt. The plain extrusion is measured (Part.use); the lofted one is
 * drawn, and a parked bus is baked as drawn (its roof's outer edge a few centimetres lower: a bake of the cells).
 */
function busLoft(k: Kit, shape: THREE.Shape, width: number, bevel: number, o: { shoulder: number; axles?: readonly number[]; r?: number; sill?: number; at?: readonly number[] }): void {
  k.fine(
    () => k.profile('body', shape, width, bevel),
    () => {
      const g = loftProfile(shape, {
        L: k.L, width, W: k.W, shoulder: o.shoulder, crown: 0.03, tuck: o.sill !== undefined ? 0.03 : 0, endRound: 0.2, step: 0.5, lean: true,
        dense: o.axles?.map((a) => [a - (o.r ?? 0.5) - 0.15, a + (o.r ?? 0.5) + 0.15] as const), fine: 0.2, at: o.at,
        under: o.sill !== undefined, caps: true, tint: o.sill !== undefined && o.axles ? roadDirt(o.sill, o.axles, o.r ?? 0.5, 0.3, 0.2) : undefined,
      });
      k.add('body', g.get('body')!);
      if (g.get('under')) k.add('black', g.get('under')!);
      k.add('body', g.get('cap')!);
    },
  );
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
  busLoft(k, polyShape([[0.25, 2.2], [0.25, 3.62], [0.42, 3.92], [0.75, 4.04], [L - 0.5, 4.04], [L - 0.12, 3.86], [L - 0.04, 3.5], [L - 0.04, 2.2]], 0.03), W, 0.06, { shoulder: 0.16, at: [0.25, 0.42, 0.75, L - 0.5, L - 0.12, L - 0.04] });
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
  busRail(k, W + 0.02, 0.45, 0.18, 1.45, L - 0.05, [1.6, 6.1], r);
  busFlanks(k, { axles: [1.6, 6.1], r, bead: 1.16, ends: [[0.24, L - 0.98], [0.24, L - 0.1]] });
  busGear(k, { front: 1.6, rear: 6.1, r, screenZ: 0.14, screenY: 1.27, rain: 3.52, vents: { y: 3.42, z0: 0.45, z1: 7.75, n: 6 } });
  // (craft) The nearside's wing over the front wheel beside the bonnet; the cab's door on the offside.
  if (!k.far) {
    k.as('loose', () => mudguard(k, 1.6, r, -W / 2 + 0.24, 0.48, 1.5, -1.5, 'body'));
    k.as('loose', () => {
      k.box('trim', 0.012, 1.4, 0.02, W / 2 + 0.004, 1.3, 0.42);
      k.box('trim', 0.012, 1.4, 0.02, W / 2 + 0.004, 1.3, 1.27);
      k.box('chrome', 0.03, 0.03, 0.14, W / 2 + 0.015, 1.2, 1.15);
    });
  }
  for (const sx of [-1, 1]) k.box('tail', 0.12, 0.12, 0.04, sx * (W / 2 - 0.12), 0.7, L);
  k.plate(-0.04, 0.5, true);
  k.plate(L + 0.04, 0.7, false);
}

function singleDecker(k: Kit): void {
  const W = k.W;
  const L = k.L;
  const r = 0.5;
  busLoft(k, bodyShape([[0.06, 2.6], [0.4, 2.95], [0.8, 3.0], [L - 0.8, 3.0], [L - 0.2, 2.85], [L - 0.04, 2.5]], L, [1.75, 6.6], r + 0.08, 0.34, { noseY: 1.9, tailY: 1.8, archY: r }), W, 0.08, { shoulder: 0.14, axles: [1.75, 6.6], r, sill: 0.34, at: [0.06, 0.4, 0.8, L - 0.8, L - 0.2, L - 0.04] });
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
  destination(k, 2.72, -0.01, 1.3, 'TOTNES');
  fleetname(k, 1.05, 2.6);
  busRail(k, W + 0.02, 0.44, 0.16, 0.2, L - 0.2, [1.75, 6.6], r);
  busFlanks(k, { axles: [1.75, 6.6], r, bead: 1.19, foot: 0.4, ends: [[1.32, L - 0.25], [0.25, L - 0.25]] });
  busGear(k, { front: 1.75, rear: 6.6, r, screenZ: 0.0, screenY: 1.45, rain: 2.54, vents: { y: 2.42, z0: 1.4, z1: L - 0.6, n: 7 } });
  // (craft) The entrance's two leaves.
  if (!k.far) k.as('loose', () => k.box('body', 0.035, 1.9, 0.04, -W / 2 - 0.004, 1.35, 0.85));
  for (const sx of [-1, 1]) k.box('tail', 0.12, 0.12, 0.04, sx * (W / 2 - 0.12), 0.7, L);
  k.plate(-0.04, 0.5, true);
  k.plate(L + 0.04, 0.7, false);
}

function coach(k: Kit): void {
  const W = k.W;
  const L = k.L;
  const r = 0.48;
  busLoft(k, bodyShape([[0.08, 2.4], [0.5, 2.95], [1.2, 3.05], [L - 1.0, 3.05], [L - 0.3, 2.85], [L - 0.04, 2.4]], L, [1.8, 6.6], r + 0.08, 0.34, { noseY: 1.6, tailY: 1.6, archY: r }), W, 0.12, { shoulder: 0.2, axles: [1.8, 6.6], r, sill: 0.34, at: [0.08, 0.5, 1.2, L - 1.0, L - 0.3, L - 0.04] });
  // The raked, curved screen; side windows; curved glass lights along the roof's edges.
  k.profile('glass', polyShape([[-0.01, 1.45], [0.2, 2.5], [0.5, 2.9], [0.6, 2.9], [0.6, 1.45]]), W - 0.2, 0.02);
  k.pair('glass', 0.02, 0.85, L - 1.6, W / 2 + 0.002, 2.1, L / 2 + 0.3);
  if (!k.far) k.pair('glass', 0.05, 0.12, L - 2.4, W / 2 - 0.18, 3.0, L / 2 + 0.3);
  if (!k.far) for (let i = 1; i < 6; i++) k.pair('body', 0.025, 0.8, 0.08, W / 2 + 0.006, 2.1, 1.0 + i * 1.25);
  // A chrome waistband and a coloured flash along the side.
  k.pair('chrome', 0.02, 0.04, L - 0.2, W / 2 + 0.004, 1.6, L / 2);
  k.pair('flash', 0.02, 0.3, L - 2.0, W / 2 + 0.004, 1.2, L / 2 + 0.6);
  busFlanks(k, { axles: [1.8, 6.6], r, bead: 1.0, foot: 0.4, ends: [[0.4, L - 0.35], [0.4, L - 0.35]] });
  k.box('chrome', 1.4, 0.4, 0.05, 0, 0.9, 0.04);
  k.headlamps(0.04, 0.95, 0.95, 0.1);
  k.bumper(0.02, 0.5, W - 0.1, true);
  k.bumper(L - 0.02, 0.5, W - 0.1, false);
  busGear(k, { front: 1.8, rear: 6.6, r, screenZ: 0.02, screenY: 1.45, rain: 2.58 });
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

/**
 * Gull Britannia: (coachwork) the track's return run on side x at a phase: from the idler's top over each road wheel's
 * top to the sprocket's, sagging between, as struts; and the grousers on it, moving forward a third of a link a phase.
 */
function tankReturnRun(k: Kit, x: number, phase: number): void {
  const L = k.L;
  const top: [number, number][] = [[0.45, 0.875]];
  for (let i = 0; i < 5; i++) top.push([1.12 + i * 1.06, 0.86]);
  top.push([L - 0.45, 0.875]);
  const pts: [number, number][] = [top[0]!];
  for (let i = 1; i < top.length; i++) {
    const [z0, y0] = top[i - 1]!;
    const [z1, y1] = top[i]!;
    const sag = 0.045 * Math.min(1, (z1 - z0) / 1.06);
    pts.push([(z0 + z1) / 2, (y0 + y1) / 2 - sag], [z1, y1]);
  }
  for (let i = 1; i < pts.length; i++) k.strut('tyre', pts[i - 1]![0], pts[i - 1]![1], pts[i]![0], pts[i]![1], 0.56, 0.05, x);
  const yAt = (z: number): number => {
    for (let i = 1; i < pts.length; i++) {
      const [z0, y0] = pts[i - 1]!;
      const [z1, y1] = pts[i]!;
      if (z <= z1) return y0 + ((y1 - y0) * (z - z0)) / (z1 - z0);
    }
    return pts[pts.length - 1]![1];
  };
  const pitch = 3 * TRACK_PHASE_M;
  for (let z = 0.6 + (((-phase / 3) % 1) + 1) % 1 * pitch; z < L - 0.6; z += pitch) {
    k.add('black', new THREE.PlaneGeometry(0.5, 0.05).rotateX(-Math.PI / 2).translate(x, yAt(z) + 0.027, k.z(z)));
  }
}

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
    // Gull Britannia: (coachwork) near, the return run is drawn lying on the road wheels' tops and sagging between
    // them (there are no return rollers), with its links' grousers running forward as the bottom's lie still; the
    // plain run is what is measured (Part.use), and the drawn one is under it.
    k.fine(
      () => k.box('tyre', 0.56, 0.06, L - 0.5, x, 0.88, L / 2),
      () => tankReturnRun(k, x, phase),
    );
    k.cyl('tyre', 0.42, 0.42, 0.56, 'x', x, 0.48, 0.45, 12);
    k.cyl('tyre', 0.42, 0.42, 0.56, 'x', x, 0.48, L - 0.45, 12);
    if (!k.far) {
      // Gull Britannia: (coachwork) the idler's hub and the sprocket's ring of teeth (drawing only), turning with the phase.
      k.as('draw', () => {
        k.cyl('trim', 0.2, 0.2, 0.6, 'x', x, 0.48, 0.45, 8);
        k.cyl('trim', 0.3, 0.3, 0.6, 'x', x, 0.48, L - 0.45, 10);
        for (let j = 0; j < 7; j++) {
          const a = (2 * Math.PI * (j - phase / 3)) / 7;
          k.add('trim', new THREE.BoxGeometry(0.6, 0.09, 0.1).rotateX(-a).translate(x, 0.48 + Math.cos(a) * 0.39, k.z(L - 0.45 + Math.sin(a) * 0.39)));
        }
      });
    }
    // Five big road wheels, no return rollers; on the near model their holes and the track's links mark the turn.
    for (let i = 0; i < 5; i++) {
      const z = 1.12 + i * 1.06;
      k.cyl('trim', 0.41, 0.41, 0.5, 'x', x, 0.42, z, k.far ? 8 : 16);
      if (k.far) continue;
      // Gull Britannia: (coachwork) near, each hole is drawn as one dark face on the wheel's disc (the boxes are measured).
      const holes = (quad: boolean) => {
        for (let j = 0; j < 5; j++) {
          // Rolling forward (−z) the wheel's top goes forward: the holes turn back a third of a hole a phase.
          const a = (2 * Math.PI * (j - phase / 3)) / 5;
          if (!quad) k.box('black', 0.02, 0.09, 0.09, x + sx * 0.26, 0.42 + Math.cos(a) * 0.24, z + Math.sin(a) * 0.24);
          else k.add('black', new THREE.CircleGeometry(0.055, 6).rotateY(sx * Math.PI / 2).translate(x + sx * 0.252, 0.42 + Math.cos(a) * 0.24, k.z(z + Math.sin(a) * 0.24)));
        }
        // The rubber tyre's edge on the wheel's face.
        if (quad) k.add('black', new THREE.RingGeometry(0.36, 0.41, 12, 1).rotateY(sx * Math.PI / 2).translate(x + sx * 0.251, 0.42, k.z(z)));
      };
      k.fine(() => holes(false), () => holes(true));
    }
    if (!k.far) {
      // Gull Britannia: (coachwork) the tow cable along the track guard, its eyes on the hooks at each end (drawing only).
      k.as('draw', () => {
        const cx = sx * (tx + 0.22);
        tube(k, 'black', [cx, 0.99, 1.0], [cx, 0.99, 3.3], 0.025, 0.025, 5, 0x2e2c27);
        tube(k, 'black', [cx, 0.99, 3.3], [cx, 0.99, L - 1.1], 0.025, 0.025, 5, 0x2e2c27);
        k.box('black', 0.05, 0.1, 0.1, cx, 0.99, 0.95);
      });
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
  // Gull Britannia: (coachwork) the hull's dust (weather): its foot is the road's, so the dirt is the same in every part.
  weather(k.parts, ['body'], { rise: 1.4, depth: 0.45, wear: 0.07, foot: 0.42 });
  return k.parts;
}

// ------------------------------------------------------------------ the garrison's motor transport (Gull Britannia: motors)

/**
 * A white figure painted flat on a door (seven segments as thin plates, a hair proud of the panel at ±x), centred at
 * (y, zNose), `h` high, read from outside on side `sx` (±1): from the right (+x) the reader's right is the nose.
 */
function doorNumber(k: Kit, text: string, sx: number, x: number, y: number, zNose: number, h: number): void {
  const w = h * 0.55;
  const t = h * 0.15;
  const side = -sx;
  [...text].forEach((ch, i) => {
    const zc = zNose + side * (i - (text.length - 1) / 2) * (w + t * 2.2);
    const on = SEGMENTS[ch] ?? '';
    const seg = (c: string, dy: number, dz: number, vertical: boolean) => {
      if (!on.includes(c)) return;
      const hy = vertical ? h / 2 - t * 0.4 : t;
      const hz = vertical ? t : w;
      k.box('white', 0.006, hy, hz, sx * x, y + dy, zc + (vertical ? dz * side : 0), 0xf2f0ea);
    };
    seg('a', h / 2, 0, false);
    seg('g', 0, 0, false);
    seg('d', -h / 2, 0, false);
    seg('b', h / 4, w / 2, true);
    seg('c', -h / 4, w / 2, true);
    seg('f', h / 4, -w / 2, true);
    seg('e', -h / 4, -w / 2, true);
  });
}

/** The garrison's teal lozenge painted flat on a panel at ±x, centred at (y, zNose), `r` from its middle to a corner. */
function doorLozenge(k: Kit, sx: number, x: number, y: number, zNose: number, r: number): void {
  k.add('white', new THREE.BoxGeometry(0.006, r * Math.SQRT2, r * Math.SQRT2).rotateX(Math.PI / 4).translate(sx * x, y, k.z(zNose)), GARRISON_TEAL);
}

/** A military wheel: a big single tyre with a plain disc in the body's green and its hub (no chrome). */
function armyAxle(k: Kit, zNose: number, r: number, track: number, width: number): void {
  // Gull Britannia: (craft) the heavy wheel of the kit (Kit.wheel): a turned tyre, the disc in the body's green, the
  // hub's boss and its nuts.
  k.as('measure', () => {
    for (const sx of [-1, 1]) {
      const x = (sx * track) / 2;
      k.cyl('tyre', r, r, width, 'x', x, r, zNose, 16);
      k.cyl('body', r * 0.55, r * 0.55, 0.02, 'x', x + sx * (width / 2 + 0.006), r, zNose, 10);
      if (!k.far) k.cyl('trim', r * 0.2, r * 0.22, 0.08, 'x', x + sx * (width / 2 + 0.03), r, zNose, 8);
    }
  });
  k.as('draw', () => {
    for (const sx of [-1, 1]) k.wheel(zNose, r, (sx * track) / 2, width, false, 'body');
  });
}

/** The ZIL-157's kind (docs/1967/wheels.md §11): its axles (z from the nose), tyre and where the cab and the body are. */
const ZIL = { r: 0.54, axles: [1.05, 4.715, 5.835], track: 1.78, tyreW: 0.32, cab0: 1.88, cab1: 2.95, cabW: 2.06, cabTop: 2.36, frame: 1.0 } as const;

/**
 * The bonneted 6×6's front: chassis, bumper, the long bonnet between two big flared wings with the lamps in pods on
 * them, a tall grille of upright bars, the cab with its two flat panes, the number on the doors.
 */
function zilFront(k: Kit, num: string): void {
  const W = k.W;
  const Z = ZIL;
  k.box('black', 0.9, 0.24, k.L - 0.4, 0, Z.frame - 0.06, k.L / 2 + 0.05);
  k.box('body', W - 0.16, 0.2, 0.16, 0, 0.78, 0.1);
  // The wings: a skirt down in front of and behind each front wheel, flared over it.
  const wing = polyShape([[0.22, 0.86], [0.28, 1.14], [0.55, 1.3], [1.45, 1.33], [1.9, 1.16], [1.9, 0.92], [1.68, 0.92], [1.6, 1.16], [0.52, 1.16], [0.45, 0.86]], 0.03);
  for (const sx of [-1, 1]) k.profile('body', wing, 0.46, 0.04, sx * (W / 2 - 0.23));
  // The bonnet, a little crowned, and the grille's face in the body's green with dark slots between its bars.
  k.profile('body', polyShape([[0.14, 0.92], [0.14, 1.58], [0.24, 1.66], [1.9, 1.72], [1.9, 0.92]], 0.03), 1.08, 0.05);
  k.box('body', 0.98, 0.74, 0.05, 0, 1.22, 0.13);
  for (let i = 0; i < (k.far ? 4 : 9); i++) k.box('black', k.far ? 0.12 : 0.05, 0.6, 0.02, -0.4 + (i * 0.8) / (k.far ? 3 : 8), 1.22, 0.1);
  // Lamps in pods on the wings beside the bonnet.
  for (const sx of [-1, 1]) k.cyl('body', 0.12, 0.13, 0.26, 'z', sx * 0.72, 1.44, 0.5, 12);
  k.headlamps(0.37, 1.44, 0.72, 0.1);
  // The cab: upright, square, a flat roof; two flat panes in front, the door's window, a step under it.
  k.fine(() => {
    k.profile('body', polyShape([[Z.cab0, 0.95], [Z.cab0, 1.72], [Z.cab0 + 0.1, 2.28], [Z.cab0 + 0.2, Z.cabTop], [Z.cab1, Z.cabTop], [Z.cab1, 0.95]], 0.02), Z.cabW, 0.04);
    k.profile('glass', polyShape([[Z.cab0 - 0.005, 1.78], [Z.cab0 + 0.09, 2.24], [Z.cab0 + 0.14, 2.24], [Z.cab0 + 0.14, 1.78]]), Z.cabW - 0.22, 0.01);
    k.strut('body', Z.cab0 + 0.005, 1.76, Z.cab0 + 0.1, 2.26, 0.07, 0.05, 0);
    k.pair('glass', 0.02, 0.44, 0.5, Z.cabW / 2 + 0.002, 2.0, Z.cab0 + 0.55);
  }, () => addShell(k, 'zil6'));
  k.pair('black', 0.26, 0.05, 0.42, W / 2 - 0.2, 0.86, Z.cab0 + 0.5);
  // Gull Britannia: (review 10) each step on two straps from the cab's floor (it hung under the door in the air).
  if (!k.far) k.as('draw', () => { for (const dz of [-0.17, 0.17]) k.pair('black', 0.03, 0.12, 0.03, W / 2 - 0.3, 0.91, Z.cab0 + 0.5 + dz); });
  for (const sx of [-1, 1]) {
    doorNumber(k, num, sx, Z.cabW / 2 + 0.003, 1.42, Z.cab0 + 0.52, 0.24);
    doorLozenge(k, sx, Z.cabW / 2 + 0.003, 1.42, Z.cab0 + 0.9, 0.09);
  }
  if (!k.far) {
    // The jerrican on the step behind the cab, the wing mirrors on their arms.
    k.box('body', 0.16, 0.34, 0.24, W / 2 - 0.15, 1.2, Z.cab1 + 0.05);
    for (const sx of [-1, 1]) {
      k.strut('black', Z.cab0 + 0.1, 1.9, Z.cab0 - 0.05, 2.05, 0.02, 0.02, sx * (Z.cabW / 2 + 0.12));
      k.box('black', 0.03, 0.18, 0.12, sx * (Z.cabW / 2 + 0.16), 2.08, Z.cab0 - 0.06);
      // Gull Britannia: (review 10) the arm's foot is on the cab's pillar (the arm stood 12 cm off it, in the air).
      k.as('draw', () => k.box('black', 0.17, 0.02, 0.02, sx * (Z.cabW / 2 + 0.055), 1.9, Z.cab0 + 0.1));
    }
    k.plate(0.0, 0.78, true, 0.5, 0.11, 6);
    // Gull Britannia: (coachwork) the two towing hooks on the bumper, the convoy's blackout lamp on the left wing (a
    // hood with a slit), and the starting handle's hole in the grille (drawing only).
    k.as('draw', () => {
      for (const sx of [-1, 1]) {
        k.box('black', 0.06, 0.14, 0.12, sx * 0.62, 0.76, 0.0);
        k.box('black', 0.06, 0.04, 0.08, sx * 0.62, 0.7, -0.06);
      }
      k.box('body', 0.16, 0.08, 0.1, -0.72, 1.62, 0.45);
      k.box('black', 0.1, 0.012, 0.005, -0.72, 1.6, 0.397, 0x101010);
      k.cyl('black', 0.03, 0.03, 0.02, 'z', 0, 0.98, 0.095, 6);
    });
  }
  for (const a of Z.axles) armyAxle(k, a, Z.r, Z.track, Z.tyreW);
  // Rear wings over the tandem.
  k.box('black', W - 0.05, 0.05, 1.9, 0, 1.16, 5.27);
  for (const sx of [-1, 1]) k.box('tail', 0.1, 0.08, 0.04, sx * (W / 2 - 0.2), 1.05, k.L);
  if (!k.far) k.plate(k.L + 0.02, 1.05, false, 0.36, 0.11, 5);
}

/** A cargo bed of timber boards in the green from z0 to the tail, its floor at `floor`, sides `side` high. */
function cargoBed(k: Kit, z0: number, floor: number, side: number): void {
  const W = k.W;
  const L = k.L;
  const len = L - z0;
  const zc = z0 + len / 2;
  k.box('body', W - 0.04, 0.1, len, 0, floor, zc);
  k.pair('body', 0.05, side, len, W / 2 - 0.045, floor + side / 2, zc);
  k.box('body', W - 0.04, side, 0.05, 0, floor + side / 2, L - 0.025);
  k.box('body', W - 0.04, side + 0.12, 0.05, 0, floor + side / 2 + 0.06, z0 + 0.025);
  // The boards' joints.
  if (!k.far) for (const y of [floor + side * 0.35, floor + side * 0.7]) k.pair('black', 0.012, 0.02, len - 0.1, W / 2 - 0.016, y, zc);
  // Gull Britannia: (coachwork) the drop sides' hinges along their foot and the stakes' pockets, the tailgate's two
  // chains and its towing hook under it (drawing only).
  if (!k.far) {
    k.as('draw', () => {
      const n = Math.max(3, Math.round(len / 1.1));
      for (let i = 0; i < n; i++) {
        const z = z0 + 0.3 + ((len - 0.6) * i) / (n - 1);
        k.pair('black', 0.025, 0.07, 0.12, W / 2 - 0.008, floor - 0.02, z);
        k.pair('body', 0.03, side * 0.9, 0.05, W / 2 - 0.006, floor + side * 0.5, z);
      }
      for (const sx of [-1, 1]) k.strut('black', L - 0.02, floor + side - 0.04, L - 0.06, floor + side + 0.18, 0.015, 0.015, sx * (W / 2 - 0.05));
      // Gull Britannia: (review 10) the hook is on a bar from the chassis' end, under the number plate (it hung in the
      // air behind the frame, through the plate's middle).
      k.box('black', 0.1, 0.12, 0.36, 0, floor - 0.45, L - 0.06);
    });
  }
}

/** A canvas tilt over a bed's bows, from z0 to z1 (z from the nose), from `foot` up to `top`. */
function tilt(k: Kit, z0: number, z1: number, foot: number, top: number): void {
  const n = Math.max(2, Math.round((z1 - z0) / 0.9));
  const side = polyShape([[z0, foot], [z0, top - 0.08], [z0 + 0.08, top], [z1 - 0.08, top], [z1, top - 0.08], [z1, foot]], 0.025);
  // Gull Britannia: (coachwork) near, the canvas is lofted over its bows: the shoulders rolled, the cloth sagging a few
  // centimetres between each pair of bows and drawn in a little at the sides, sun-faded on top and darker at the foot,
  // and laced down the back. All inside the tilt's measured box (the plain one is what is measured: Part.use).
  k.fine(
    () => {
      k.profile('canvas', side, k.W - 0.02, 0.05, 0, TILT);
      // The bows under the canvas show as ribs; the lashing along the foot.
      if (!k.far) {
        for (let i = 1; i < n; i++) k.box('canvas', k.W + 0.008, 0.03, 0.05, 0, top + 0.002, z0 + ((z1 - z0) * i) / n, 0x4d5337);
        k.pair('canvas', 0.02, 0.03, z1 - z0 - 0.1, k.W / 2, foot + 0.05, (z0 + z1) / 2, 0x3f4430);
      }
    },
    () => tiltCloth(k, side, z0, z1, foot, top, n),
  );
}

/** Gull Britannia: (coachwork) the near tilt: canvas lofted over `n` bays, sagging between the bows, laced at the back. */
function tiltCloth(k: Kit, side: THREE.Shape, z0: number, z1: number, foot: number, top: number, n: number): void {
  const bay = (z1 - z0) / n;
  const bows = Array.from({ length: n + 1 }, (_, i) => z0 + bay * i);
  const h = top - foot;
  const cloth = loftProfile(side, {
    L: k.L, width: k.W - 0.02, W: k.W, shoulder: 0.16, crown: 0.012, endRound: 0.03, step: bay / 4, at: bows, caps: true,
    warp: (v) => {
      // Between two bows the cloth hangs: 0 at a bow, deepest half way; more on top than down the sides.
      const u = (v.z - z0) / bay;
      const f = Math.sin(Math.PI * (u - Math.floor(u))) ** 2;
      if (v.z <= z0 + 0.01 || v.z >= z1 - 0.01) return;
      const up = Math.max(0, Math.min(1, (v.y - foot) / h));
      v.y -= 0.035 * f * up ** 3;
      v.x -= Math.sign(v.x) * 0.018 * f * Math.sin(Math.PI * Math.min(1, up * 1.15));
    },
    tint: (z, y) => {
      const up = Math.max(0, Math.min(1, (y - foot) / h));
      // Faded where the sun takes it, darker at the foot; a stain down from each bow.
      const u = (z - z0) / bay;
      const stain = 1 - 0.05 * Math.max(0, 1 - Math.abs(u - Math.round(u)) * 6) * (1 - up);
      const l = (0.84 + 0.22 * up ** 2) * stain;
      return [l, l * 1.01, l * 0.97];
    },
  });
  k.add('canvas', cloth.get('body')!, TILT);
  k.add('canvas', cloth.get('cap')!, TILT);
  const W = k.W - 0.02;
  // The bows' ends show at the foot as their sockets on the bed's side; the rope along the foot through its hooks.
  for (const z of bows) for (const sx of [-1, 1]) k.box('black', 0.03, 0.12, 0.06, sx * (W / 2 + 0.006), foot + 0.04, Math.min(z1 - 0.04, Math.max(z0 + 0.04, z)));
  k.pair('canvas', 0.02, 0.025, z1 - z0 - 0.1, W / 2 + 0.004, foot + 0.07, (z0 + z1) / 2, 0x3f4430);
  // The back curtain's lacing: a slit up the middle closed by a zigzag of cord, and the curtain rolled at the top.
  const back = z1 + 0.004;
  k.box('black', 0.02, h - 0.2, 0.006, 0, foot + (h - 0.2) / 2 + 0.02, back);
  for (let i = 0; i < 6; i++) {
    const y = foot + 0.12 + i * ((h - 0.35) / 6);
    const sx = i % 2 ? 1 : -1;
    k.strut('black', back, y, back, y + (h - 0.35) / 6, 0.012, 0.008, sx * 0.04, 0x2b2a22);
    k.box('black', 0.1, 0.012, 0.008, 0, y, back, 0x2b2a22);
  }
}

/** The ZIL-157's kind: a 6×6 general-service lorry, a wooden bed under a canvas tilt. */
function zil6(k: Kit): void {
  zilFront(k, '142');
  cargoBed(k, 3.0, 1.38, 0.58);
  tilt(k, 3.03, k.L - 0.02, 1.9, 2.9);
}

/** The same chassis with a box body (a wireless lorry): small windows, a door at the back, the mast lying along the roof. */
function zilBox(k: Kit): void {
  zilFront(k, '308');
  const W = k.W;
  const L = k.L;
  k.profile('body', polyShape([[3.0, 1.32], [3.0, 3.05], [3.08, 3.15], [L - 0.08, 3.15], [L, 3.05], [L, 1.32]], 0.02), W, 0.04);
  for (const z of [3.6, 5.8]) k.pair('glass', 0.02, 0.36, 0.5, W / 2 + 0.002, 2.45, z);
  // The door at the back and its ladder; the mast and its feet along the roof; a cable drum.
  k.box('trim', 0.8, 1.6, 0.02, -0.4, 2.15, L + 0.01);
  k.cyl('body', 0.05, 0.05, 3.2, 'z', 0.7, 3.24, 4.9, 8);
  for (const z of [3.4, 6.4]) k.box('black', 0.12, 0.1, 0.08, 0.7, 3.2, z);
  if (!k.far) {
    // Gull Britannia: (review 10) the ladder as measured stays (the solid's tail); as drawn it has both rails beside its
    // rungs and two hooks on the door's sill (one rail stood alone, and all of it 8 cm behind the door in the air).
    k.as('measure', () => {
      for (let i = 0; i < 5; i++) k.box('black', 0.45, 0.03, 0.04, -0.4, 0.95 + i * 0.12, L + 0.12);
      k.pair('black', 0.03, 0.62, 0.04, 0.2, 1.17, L + 0.12);
    });
    k.as('draw', () => {
      for (let i = 0; i < 5; i++) k.box('black', 0.42, 0.03, 0.04, -0.4, 0.95 + i * 0.12, L + 0.1);
      for (const x of [-0.61, -0.19]) {
        k.box('black', 0.03, 0.72, 0.04, x, 1.22, L + 0.1);
        k.box('black', 0.03, 0.03, 0.14, x, 1.56, L + 0.05);
      }
    });
    for (const sx of [-1, 1]) doorLozenge(k, sx, W / 2 + 0.003, 2.45, 4.7, 0.16);
    k.cyl('black', 0.03, 0.03, 0.25, 'y', -0.8, 3.27, 3.5, 6);
    // Gull Britannia: (coachwork) the back door's three hinges, its handle and lock, the aerial's insulated base, the
    // roof's rain strips and the box's corner posts (drawing only).
    k.as('draw', () => {
      for (const y of [1.55, 2.2, 2.85]) k.box('black', 0.06, 0.1, 0.03, -0.79, y, L + 0.02);
      k.box('trim', 0.03, 0.14, 0.03, -0.08, 2.1, L + 0.03);
      k.cyl('white', 0.05, 0.06, 0.12, 'y', -0.8, 3.2, 3.5, 6, 0xd8d2c0);
      k.pair('black', 0.03, 0.025, L - 3.2, W / 2 - 0.04, 3.16, (3.0 + L) / 2);
      for (const z of [3.02, L - 0.02]) k.pair('body', 0.05, 1.7, 0.05, W / 2 - 0.005, 2.2, z);
    });
  }
}

/**
 * The GAZ-66's kind: a 4×4 with the cab over its engine, a short snub front with the lamps in the separate wings at its
 * lower corners, two big single tyres a side, a high bed under a tilt.
 */
function gaz66(k: Kit): void {
  const W = k.W;
  const L = k.L;
  const r = 0.54;
  const cabW = 2.04;
  const cab1 = 1.66;
  k.box('black', 0.9, 0.24, L - 0.4, 0, 0.92, L / 2);
  // The cab: a flat face leaning back a little, rounded into the roof.
  k.fine(() => {
    k.profile('body', polyShape([[0.06, 0.9], [0.06, 1.55], [0.12, 2.3], [0.26, 2.44], [cab1, 2.44], [cab1, 0.9]], 0.02), cabW, 0.05);
    k.profile('glass', polyShape([[0.05, 1.62], [0.11, 2.22], [0.2, 2.22], [0.2, 1.62]]), cabW - 0.24, 0.01);
    k.strut('body', 0.06, 1.6, 0.12, 2.24, 0.08, 0.05, 0);
    k.pair('glass', 0.02, 0.5, 0.55, cabW / 2 + 0.002, 1.9, 0.75);
  }, () => addShell(k, 'gaz66'));
  // Below the screen the grille's slots; the wings at the lower corners, the lamps in their faces; the bumper.
  k.box('body', 1.3, 0.5, 0.05, 0, 1.18, 0.04);
  for (let i = 0; i < (k.far ? 3 : 8); i++) k.box('black', k.far ? 0.16 : 0.06, 0.36, 0.02, -0.5 + (i * 1.0) / (k.far ? 2 : 7), 1.18, 0.01);
  const wing = polyShape([[-0.08, 0.84], [-0.08, 1.28], [0.05, 1.36], [1.55, 1.36], [1.68, 1.2], [1.68, 0.92], [1.62, 0.92], [1.55, 1.2], [0.6, 1.2], [0.55, 0.84]], 0.02);
  for (const sx of [-1, 1]) k.profile('body', wing, 0.42, 0.04, sx * (W / 2 - 0.21));
  k.headlamps(-0.09, 1.08, W / 2 - 0.21, 0.09);
  k.box('body', W - 0.2, 0.16, 0.14, 0, 0.74, -0.05);
  k.pair('black', 0.24, 0.05, 0.36, cabW / 2 - 0.1, 0.82, 0.9);
  for (const sx of [-1, 1]) {
    doorNumber(k, '251', sx, cabW / 2 + 0.003, 1.32, 0.78, 0.22);
    doorLozenge(k, sx, cabW / 2 + 0.003, 1.32, 1.3, 0.08);
  }
  if (!k.far) {
    for (const sx of [-1, 1]) {
      k.strut('black', 0.3, 2.0, 0.12, 2.1, 0.02, 0.02, sx * (cabW / 2 + 0.1));
      k.box('black', 0.03, 0.2, 0.12, sx * (cabW / 2 + 0.14), 2.12, 0.1);
      k.as('draw', () => k.box('black', 0.15, 0.02, 0.02, sx * (cabW / 2 + 0.045), 2.0, 0.3));
    }
    k.plate(-0.13, 0.74, true, 0.5, 0.11, 6);
    k.plate(L + 0.02, 1.1, false, 0.36, 0.11, 5);
  }
  armyAxle(k, 1.1, r, 1.8, 0.34);
  armyAxle(k, 4.4, r, 1.8, 0.34);
  // The bed sits high over the wheels (its floor at 1.4 m), under its tilt.
  cargoBed(k, 1.75, 1.4, 0.55);
  tilt(k, 1.78, L - 0.02, 1.9, 2.52);
  for (const sx of [-1, 1]) k.box('tail', 0.1, 0.08, 0.04, sx * (W / 2 - 0.2), 1.12, L);
}

/** The GAZ-69's kind: a field car, flat-sided tub, flared front wings with the lamps in them, a canvas hood. */
const gazHood = (L: number): THREE.Shape => polyShape([[1.36, 1.02], [1.36, 1.86], [1.46, 1.95], [L - 0.18, 1.95], [L - 0.1, 1.86], [L - 0.1, 1.02]], 0.02);
/** (windscreen) The hood near to: open behind the screen, a window in each side. */
const gazHoodNear = (L: number, tub: number): THREE.BufferGeometry =>
  windowed(extrudeSide(gazHood(L), tub + 0.02, L, 0.04, 5, 2), [
    [(_x, _y, z) => 1.44 - z - L / 2, (x) => tub / 2 - 0.08 - x, (x) => tub / 2 - 0.08 + x, (_x, y) => 1.53 - y],
    ...[-1, 1].map((sx) => [(x: number) => x * sx - tub / 2 + 0.05, (_x: number, y: number) => y - 1.42, (_x: number, y: number) => 1.68 - y, (_x: number, _y: number, z: number) => z + L / 2 - 1.75, (_x: number, _y: number, z: number) => 2.25 - z - L / 2]),
  ]);
function gaz69(k: Kit): void {
  const W = k.W;
  const L = k.L;
  const r = 0.38;
  const tub = W - 0.12;
  k.box('black', 0.8, 0.16, L - 0.3, 0, 0.5, L / 2);
  // The tub, the bonnet between the wings, and the wings flared out over the front wheels with the lamps in their fronts.
  const tubShape = polyShape([[0.1, 0.48], [0.1, 0.96], [1.3, 1.04], [L - 0.04, 1.04], [L - 0.04, 0.48]], 0.02);
  // (windscreen) Near, its cab is open under the hood (OPEN_CABS): the tub's top, and windows in the canvas.
  const cab = OPEN_CABS.gaz69!;
  k.fine(() => k.profile('body', tubShape, tub, 0.04), () => k.add('body', cutOpen(extrudeSide(tubShape, tub, L, 0.04, 5, 2), cab.half, k.z(cab.z0), k.z(cab.z1), 1.0)));
  const wing = polyShape([[0.0, 0.62], [0.03, 0.9], [0.2, 0.98], [1.0, 1.0], [1.3, 0.8], [1.3, 0.6], [1.12, 0.6], [1.06, 0.74], [0.42, 0.74], [0.36, 0.62]], 0.02);
  for (const sx of [-1, 1]) k.profile('body', wing, 0.3, 0.04, sx * (W / 2 - 0.15));
  k.headlamps(-0.02, 0.86, W / 2 - 0.15, 0.085);
  k.box('body', 0.62, 0.36, 0.04, 0, 0.82, 0.08);
  for (let i = 0; i < (k.far ? 3 : 7); i++) k.box('black', k.far ? 0.1 : 0.04, 0.28, 0.02, -0.24 + (i * 0.48) / (k.far ? 2 : 6), 0.82, 0.055);
  k.box('body', W - 0.1, 0.12, 0.1, 0, 0.52, 0.0);
  // The flat screen in its frame, and the canvas hood over all of the back.
  k.fine(() => k.box('glass', tub - 0.16, 0.42, 0.04, 0, 1.3, 1.32), () => {
    k.add('glass', markPane(flatPane(tub - 0.16, 0.42, 0, 1.3, k.z(1.31), 0), L, [1.31, 1.09], true));
    k.box('body', 0.04, 0.44, 0.03, 0, 1.3, 1.315);
  });
  k.box('body', tub, 0.05, 0.06, 0, 1.53, 1.32);
  k.pair('body', 0.05, 0.5, 0.06, tub / 2 - 0.03, 1.3, 1.32);
  k.fine(() => {
    k.profile('canvas', gazHood(L), tub + 0.02, 0.04, 0, TILT);
    if (!k.far) k.pair('glass', 0.02, 0.26, 0.5, tub / 2 + 0.012, 1.55, 2.0);
  }, () => {
    k.add('canvas', gazHoodNear(L, tub), TILT);
    for (const sx of [-1, 1] as const) k.add('glass', markPane(flatPane(0.5, 0.26, sx * (tub / 2 + 0.004), 1.55, k.z(2.0), sx), L, [1.31, 1.09], false));
  });
  for (const sx of [-1, 1]) {
    doorNumber(k, '057', sx, tub / 2 + 0.003, 0.78, 1.85, 0.2);
    doorLozenge(k, sx, tub / 2 + 0.003, 0.78, 2.4, 0.07);
  }
  // The spare on the back, the jerrican beside it.
  k.cyl('tyre', 0.36, 0.36, 0.2, 'z', 0, 0.98, L + 0.06, 14);
  k.cyl('body', 0.2, 0.2, 0.22, 'z', 0, 0.98, L + 0.06, 8);
  if (!k.far) k.box('body', 0.18, 0.34, 0.14, -0.6, 0.72, L + 0.04);
  armyAxle(k, 0.75, r, W - 0.3, 0.2);
  armyAxle(k, 3.05, r, W - 0.3, 0.2);
  for (const sx of [-1, 1]) k.box('tail', 0.08, 0.07, 0.04, sx * (tub / 2 - 0.08), 0.7, L - 0.03);
  if (!k.far) {
    k.plate(-0.04, 0.52, true, 0.5, 0.11, 6);
    k.plate(L - 0.02, 0.56, false, 0.36, 0.11, 5);
  }
}

const BUILD: Record<VehicleId, (k: Kit) => void> = {
  ado16: (k) => carFromSpec(k, SPECS.ado16!),
  minor,
  traveller,
  anglia,
  mini,
  cortina,
  farina,
  minx,
  imp: (k) => carFromSpec(k, SPECS.imp!),
  herald,
  victor: (k) => carFromSpec(k, SPECS.victor!),
  rover,
  landrover: (k) => k.fine(() => landRover(k), () => landRoverForm(k)),
  minorvan: minorVan,
  bedford,
  thames,
  flatbed: (k) => lorry(k, false),
  coal: (k) => lorry(k, true),
  float: (k) => k.fine(() => milkFloat(k), () => milkFloatForm(k)),
  decker,
  single: singleDecker,
  coach,
  combo: (k) => k.fine(() => combo(k), () => comboForm(k)),
  scooter: (k) => k.fine(() => scooter(k), () => scooterForm(k)),
  bicycle: (k) => bicycle(k, 'roadster'),
  pram,
  handcart,
  tank: (k) => tank(k, 0),
  zil6,
  zilbox: zilBox,
  gaz66,
  gaz69,
};

/** How far ahead of a rear lamp the skin may be for the lamp to be seated on it (m): further, it wants a bracket. */
const TAIL_SEAT_M = 0.4;
/** How far over a rear lamp a bed or a body may be for the lamp to hang from it (m). */
const TAIL_HANG_M = 0.7;
/** A number plate this far from everything behind it is in the air (m): the review's own measure. */
const PLATE_LOOSE_M = 0.05;

/**
 * Gull Britannia: (review 10, B-7) a rear lamp is on something. The builders put each at the vehicle's overall tail,
 * where a lofted body's skin is 3 to 29 cm further forward (a rounded wing, a tail that tapers in plan) and a lorry
 * has only air under its bed: near to, the lamps hung behind the cars. As drawn, each lamp is seated on the skin ahead
 * of it, with any chrome ring it wears; where nothing is ahead within TAIL_SEAT_M (a lorry's, under its bed) it gets
 * a back plate on a hanger from what is over it. A number plate more than PLATE_LOOSE_M from what is behind it is
 * seated the same way, with its characters, or hung on two straps (a lorry's, under its tailboard). The measured shape
 * keeps every lamp and plate where it was (Part.use), so no measured solid moves.
 */
function seatTails(k: Kit): void {
  const drawn = (q: Part) => q.use !== 'measure';
  const probe = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const skin = k.parts.filter((q) => drawn(q) && q.role !== 'tail' && q.role !== 'light' && q.role !== 'chrome' && q.role !== 'plate').map((q) => new THREE.Mesh(q.geo, probe));
  const ray = new THREE.Raycaster();
  const boxOf = (q: Part) => new THREE.Box3().setFromBufferAttribute(q.geo.getAttribute('position') as THREE.BufferAttribute);
  const c = new THREE.Vector3();
  const size = new THREE.Vector3();
  /** The part as drawn, moved along z; as measured it stays (a part that was both becomes two). */
  const move = (i: number, dz: number): void => {
    const q = k.parts[i]!;
    const geo = q.geo.clone().translate(0, 0, dz);
    if (q.use) k.parts[i] = { ...q, geo };
    else {
      k.parts[i] = { ...q, use: 'measure' };
      k.parts.push({ ...q, geo, use: 'draw' });
    }
  };
  const n = k.parts.length;
  for (let i = 0; i < n; i++) {
    const lamp = k.parts[i]!;
    if (lamp.role !== 'tail' || !drawn(lamp)) continue;
    const b = boxOf(lamp);
    b.getCenter(c);
    b.getSize(size);
    ray.set(new THREE.Vector3(c.x, c.y, b.max.z + 3), new THREE.Vector3(0, 0, -1));
    const ahead = ray.intersectObjects(skin)[0];
    const gap = ahead ? b.min.z - ahead.point.z : Infinity;
    if (gap <= 0.004) continue;
    if (gap <= TAIL_SEAT_M) {
      // Sunk a little way in, so that the lamp's whole face is on a skin that curves away under it.
      const dz = -(gap + Math.min(0.015, size.z * 0.4));
      const reach = b.clone().expandByScalar(0.03);
      for (let j = 0; j < n; j++) {
        const ring = k.parts[j]!;
        if (j !== i && ring.role === 'chrome' && drawn(ring) && reach.intersectsBox(boxOf(ring))) move(j, dz);
      }
      move(i, dz);
      continue;
    }
    ray.set(new THREE.Vector3(c.x, b.max.y - 0.005, c.z), new THREE.Vector3(0, 1, 0));
    const over = ray.intersectObjects(skin)[0];
    if (!over || over.distance > TAIL_HANG_M) continue;
    k.as('draw', () => {
      const z0 = b.min.z + k.L / 2;
      k.box('black', size.x + 0.04, size.y + 0.04, 0.014, c.x, c.y, z0 - 0.005);
      k.box('black', 0.03, over.point.y - c.y + 0.01, 0.014, c.x, (over.point.y + c.y) / 2, z0 - 0.005);
    });
  }
  // The number plates. What is behind one may be chrome (a bumper), but not its own characters.
  const m = k.parts.length;
  const solid = k.parts.map((q, j) => ({ q, j })).filter(({ q }) => drawn(q) && q.role !== 'tail' && q.role !== 'light' && q.role !== 'plate');
  for (let i = 0; i < m; i++) {
    const plate = k.parts[i]!;
    if (plate.role !== 'plate' || !drawn(plate)) continue;
    const b = boxOf(plate); b.getCenter(c); b.getSize(size);
    const front = c.z < 0;
    const reach = b.clone().expandByScalar(0.03);
    const marks: number[] = [];
    for (let j = 0; j < m; j++) { const ch = k.parts[j]!; if (j !== i && ch.role === 'chrome' && drawn(ch) && reach.intersectsBox(boxOf(ch))) marks.push(j); }
    const behind = solid.filter(({ j }) => !marks.includes(j)).map(({ q }) => new THREE.Mesh(q.geo, probe));
    ray.set(new THREE.Vector3(c.x, c.y, front ? b.min.z - 3 : b.max.z + 3), new THREE.Vector3(0, 0, front ? 1 : -1));
    const hit = ray.intersectObjects(behind)[0];
    const gap = hit ? (front ? hit.point.z - b.max.z : b.min.z - hit.point.z) : Infinity;
    if (gap <= PLATE_LOOSE_M) continue;
    if (gap <= TAIL_SEAT_M) {
      const dz = (front ? 1 : -1) * (gap + 0.005);
      for (const j of marks) move(j, dz);
      move(i, dz);
      continue;
    }
    if (front) continue;
    ray.set(new THREE.Vector3(c.x, b.max.y - 0.005, c.z), new THREE.Vector3(0, 1, 0));
    const over = ray.intersectObjects(behind)[0];
    if (!over || over.distance > TAIL_HANG_M) continue;
    const top = b.max.y;
    const cx = c.x;
    const wide = size.x;
    const z0 = b.min.z + k.L / 2;
    k.as('draw', () => { for (const sx of [-1, 1]) k.box('black', 0.03, over.point.y - top + 0.03, 0.014, cx + sx * wide * 0.3, (over.point.y + top) / 2, z0 - 0.005); });
  }
  probe.dispose();
}

/**
 * The parts of a vehicle, in its frame. `far`: the plain version for distance (no plates' letters, few segments).
 * Gull Britannia: (motors) `two`: a two-tone model in its two tones (its `second` on the roof).
 */
export function vehicleParts(id: VehicleId, far = false, two = false, set: PartSet = 'draw'): Part[] {
  const v = VEHICLE[id];
  const k = new Kit(v.L, v.W, far);
  if (two && v.second !== undefined) k.tone2 = v.second;
  BUILD[id](k);
  if (!far) seatTails(k);
  // Gull Britannia: (coachwork) road dirt low down on the paint, and a service vehicle's dull, streaked paint and canvas.
  const v2 = VEHICLE[id];
  if (v2.kind === 'military') weather(k.parts, ['body', 'canvas'], { rise: 0.7, depth: 0.42, wear: 0.06 });
  else if (v2.kind !== 'small') weather(k.parts, ['body'], { rise: v2.kind === 'car' ? 0.25 : 0.35, depth: 0.22 });
  // Gull Britannia: (craft) the parts of the set asked for (Part.use): drawn on the move, measured, or baked as fixed.
  return k.parts.filter((p) => inSet(p, set));
}

/**
 * Gull Britannia: (windscreen) a vehicle's cab, for those that have an inside (inside.ts); undefined for the rest, whose
 * panes are drawn solid.
 */
export function cabOf(id: VehicleId, drive?: 1 | -1): Cab | undefined {
  const c = cabBuilt(id);
  return c && drive ? { ...c, drive } : c;
}
function cabBuilt(id: VehicleId): Cab | undefined {
  const s = SPECS[id];
  const o = SHELLS[id];
  return s ? carCab(s) : o ? { ...o.cab, L: VEHICLE[id].L, deck: () => o.side[0] - 0.02 } : OPEN_CABS[id];
}

/** Gull Britannia: (windscreen) the parts of a vehicle's inside, near to: drawing only, and none of vehicleParts' sets. */
export function vehicleInside(id: VehicleId, drive?: 1 | -1): Part[] {
  if (seenIntoBus(id)) return busInside(id, glazed(id), VEHICLE[id].L, VEHICLE[id].W);
  const c = cabOf(id, drive);
  if (!c) return [];
  const s = SPECS[id];
  const o = SHELLS[id];
  if (id === 'gaz69') return insideParts(c, split(gazHoodNear(c.L, VEHICLE.gaz69.W - 0.12), (_x, _y, z) => c.z1 - z - c.L / 2)[0]);
  if (!s && !o) return insideParts(c);
  if (o) {
    // The skin's inner face, as far as the bulkhead and over the waist.
    const near = split(skins.get(o) ?? shellOf(id)!.skin, (_x, _y, z) => c.z1 - z - c.L / 2)[0];
    return insideParts(c, split(near, (_x, y) => y - c.deck(0) + 0.06)[0]);
  }
  return insideParts(c, s && (skins.get(s) ?? glasshouse(s, s.W, (s.bodyW ?? s.W) - 2 * (s.inset ?? 0.13)).skin));
}

/** A bus with its windows cut, made once for the bus and for its inside. */
const glazedBuses = new Map<VehicleId, Part[]>();
function glazed(id: VehicleId): Part[] {
  let g = glazedBuses.get(id);
  if (!g) glazedBuses.set(id, (g = glazeBus(id, vehicleParts(id), VEHICLE[id].L, VEHICLE[id].W)));
  return g;
}

const cache = new Map<string, THREE.BufferGeometry>();

/** Gull Britannia: (windscreen) that inside as one geometry (the instance's colour its trim), and a sitter's (their coat): cached. */
export function insideGeometry(id: VehicleId): THREE.BufferGeometry {
  return cached(`${id}:inside`, () => vehicleInside(id));
}
export function sitterGeometry(who: Sitter): THREE.BufferGeometry {
  return cached(`sitter:${who}`, () => sitterParts(who));
}

/** Whatever is seen into: a cab, or a bus. */
export const seenInto = (id: VehicleId): boolean => seenIntoBus(id) || cabOf(id) !== undefined;

/**
 * Gull Britannia: (windscreen) a near vehicle all in one geometry, for whoever draws one by itself (a deck's cars, File 5's
 * staff car, the studio) under coachMaterial: its inside with a trim of its own, whoever is in it, then its coachwork and,
 * last, its panes.
 */
export function furnishedParts(id: VehicleId, o: { trim: number; drive?: 1 | -1; aboard?: readonly { who: Sitter; seat: 'driver' | 'front'; coat: number }[]; twoTone?: boolean }): Part[] {
  const c = cabOf(id, o.drive);
  const painted = (parts: Part[], colour: number) => parts.map((p) => (p.role === 'body' && p.colour === undefined ? { ...p, colour } : p));
  const out = painted(vehicleInside(id, o.drive), o.trim);
  for (const a of c ? (o.aboard ?? []) : []) {
    const s = seatsOf(c!)[a.seat];
    for (const p of painted(sitterParts(a.who), a.coat)) out.push({ ...p, geo: p.geo.translate(s.x, s.y, s.z - c!.L / 2) });
  }
  return [...out, ...panesLast(vehicleParts(id, false, o.twoTone))];
}

function cached(key: string, parts: () => Part[]): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = mergeParts(parts(), true, true)));
  return g;
}

/** Gull Britannia: (windscreen) its panes last, so that what is behind them in the same draw is there first. */
const panesLast = (parts: Part[]): Part[] => [...parts.filter((p) => !p.geo.getAttribute('aPane')), ...parts.filter((p) => p.geo.getAttribute('aPane'))];


/**
 * A vehicle merged into one geometry (colour + aPaint + aFinish), cached: share it, do not dispose it. Gull Britannia:
 * (motors) `two`: the two-tone model (vehicleParts); its shape is the one-tone model's.
 */
export function vehicleGeometry(id: VehicleId, far = false, two = false): THREE.BufferGeometry {
  const key = `${id}:${far ? 1 : 0}${two ? ':2' : ''}`;
  let g = cache.get(key);
  if (!g) {
    // (the lead) the garrison's transport and its tank are in matt service paint (geom.ts MATT_PAINT).
    // (windscreen) A bus of the street's, near to, has its windows cut (busGlass.ts).
    g = mergeParts(!far && seenIntoBus(id) ? glazed(id) : panesLast(vehicleParts(id, far, two)), true, id === 'tank' || VEHICLE[id].kind === 'military' ? 'matt' : true);
    cache.set(key, g);
  }
  return g;
}

/**
 * Gull Britannia: (craft) a vehicle as its solid shape is measured (src/gull/view/moverShapes.ts, the bake's parked
 * cars): the near model without its drawing-only details, with the plain forms they replace (Part.use). Cached.
 */
export function vehicleShapeGeometry(id: VehicleId): THREE.BufferGeometry {
  const key = `${id}:shape`;
  let g = cache.get(key);
  if (!g) {
    g = mergeParts(vehicleParts(id, false, false, 'measure'), true, id === 'tank' || VEHICLE[id].kind === 'military' ? 'matt' : true);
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
    g = mergeParts(tankParts(phase), true, 'matt');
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
    g = mergeParts(tankParts(part === 'hull' ? phase : 0, far, part), true, 'matt');
    cache.set(key, g);
  }
  return g;
}
