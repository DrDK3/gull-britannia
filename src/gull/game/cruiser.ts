/**
 * The cruiser off the river's mouth (the owner, 14 December 2026: "an historically accurate russian battleship
 * stationed at the mouth of the river dart towards the bay"; docs/1967/cruiser.md, decision D61).
 *
 * The Soviet Navy had no battleship in commission in June 1967: its big-gun ship of that year was the light cruiser of
 * Project 68bis (fourteen completed 1952 to 1955; 210 m overall, 22 m in the beam, four triple 152 mm turrets, six
 * twin 100 mm mounts, sixteen twin 37 mm mounts, two funnels, 1,250 men). She is one of those, with an invented name
 * and number (no real ship's, and no real person's): «Протокол», the Protokol, 412. She lies to her anchor in the
 * Range, 250 m outside the line between the two castles, her bow towards the harbour.
 *
 * This file is her plan: one set of figures from which her solid shape (the bake's `scenery` list, through
 * src/gull/view/heightCapture.ts) and her drawing (src/render/afloat/cruiser1967.ts) are both made, so that what is
 * drawn is what the gull meets. Her frame is the scenery's (src/gull/game/scenery.ts): x to starboard, y up from her
 * waterline, z aft, the stem at −105.
 *
 * Solid: the hull to its decks, the deckhouse and the bridge's tiers, the tower, the directors, both funnels, the
 * masts' poles and their platforms, the four turrets with their barbettes and barrels, the 100 mm mounts, the 37 mm mounts' tubs and the
 * platforms they stand on, the boats, the breakwater, the capstans. Drawing only: rails, yards, aerials, rigging,
 * ladders, scuttles, the smaller barrels, the anchors.
 *
 * Every dimension below the first line of figures is an estimate from the type's published size and from memory of
 * its profile; docs/1967/cruiser.md says which.
 */
import type { ShapeData } from './scenery';

const deg = (d: number) => (d * Math.PI) / 180;

/** Who and where she is: her middle (local metres), her bow's compass heading, her size (m). */
export const CRUISER = {
  id: 'cruiser',
  /** As the scenery's lists and a file's `hiddenVessels` know her. */
  name: 'the cruiser Protokol',
  latin: 'Protokol',
  cyrillic: 'ПРОТОКОЛ',
  pennant: '412',
  e: 930,
  n: -1000,
  heading: deg(325),
  length: 210,
  waterline: 205,
  beam: 22,
  draught: 6.9,
} as const;

export const HALF_LENGTH = CRUISER.length / 2;
/** The forecastle deck (m over the waterline) abaft its sheer, the quarterdeck, and where the one steps down to the other. */
export const FOCSLE_Y = 6.2;
export const QUARTER_Y = 3.9;
export const BREAK_Z = 47;
/** The sheer forward: the deck rises by this much at the stem, from SHEER_FROM_Z forward (a parabola). */
export const SHEER_BOW = 2.9;
export const SHEER_FROM_Z = -20;
/** The first tier of the superstructure's roof (the shelter deck), and the second's. */
export const SHELTER_Y = 8.7;
export const TIER2_Y = 11.2;

/** The deck edge: [z, half-breadth] from stem to stern (m). */
export const DECK_EDGE: readonly (readonly [number, number])[] = [
  [-105, 0.5],
  [-102, 1.6],
  [-98, 2.9],
  [-93, 4.3],
  [-87, 5.8],
  [-80, 7.2],
  [-72, 8.5],
  [-63, 9.6],
  [-53, 10.4],
  [-42, 10.85],
  [-30, 11],
  [35, 11],
  [50, 10.8],
  [62, 10.3],
  [74, 9.5],
  [85, 8.4],
  [94, 7.2],
  [100, 6.0],
  [103.5, 4.8],
  [105, 3.4],
];

/** The deck's half-breadth at z (m): 0 beyond her ends. */
export function deckHalfAt(z: number): number {
  const E = DECK_EDGE;
  if (z < E[0]![0] || z > E[E.length - 1]![0]) return 0;
  for (let i = 1; i < E.length; i++) {
    const a = E[i - 1]!;
    const b = E[i]!;
    if (z <= b[0]) return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]);
  }
  return E[E.length - 1]![1];
}

/** The weather deck's height over the waterline at z (m): the forecastle with its sheer, or the quarterdeck. */
export function deckAt(z: number): number {
  if (z > BREAK_Z) return QUARTER_Y;
  if (z >= SHEER_FROM_Z) return FOCSLE_Y;
  const t = Math.min(1, (SHEER_FROM_Z - z) / (HALF_LENGTH + SHEER_FROM_Z));
  return FOCSLE_Y + SHEER_BOW * t * t;
}

/** A solid part: an upright box or an upright cylinder, in her frame (m). `what` is for the drawing and the tests. */
export type CruiserPart =
  | { kind: 'box'; what: string; x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }
  | { kind: 'cyl'; what: string; x: number; z: number; r: number; y0: number; y1: number };

const box = (what: string, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): CruiserPart => ({ kind: 'box', what, x0, x1, z0, z1, y0, y1 });
const cyl = (what: string, x: number, z: number, r: number, y0: number, y1: number): CruiserPart => ({ kind: 'cyl', what, x, z, r, y0, y1 });

// ------------------------------------------------------------------ the main battery

/** A triple 152 mm turret: its barbette's middle (z), the deck its barbette stands on, the gunhouse's floor, and which way it is trained at rest. */
export interface Turret {
  id: 'I' | 'II' | 'III' | 'IV';
  z: number;
  foot: number;
  floor: number;
  /** −1: trained forward (the barrels towards −z); +1: aft. */
  dir: -1 | 1;
}
export const TURRET = {
  /** The barbette's radius; the gunhouse's half-width, how far its face is before the barbette's middle and its back behind, its height. */
  barbette: 4.2,
  halfWidth: 4.3,
  face: 5.5,
  back: 4.0,
  height: 2.7,
  /** The three barrels: their spacing, how high over the gunhouse's floor, their length beyond the face and their thickness as a solid. */
  spacing: 1.5,
  barrelY: 1.3,
  barrel: 8.9,
  barrelThick: 0.36,
} as const;
export const TURRETS: readonly Turret[] = [
  { id: 'I', z: -67, foot: deckAt(-67), floor: deckAt(-67) + 0.8, dir: -1 },
  { id: 'II', z: -54, foot: deckAt(-54), floor: deckAt(-67) + 0.8 + TURRET.height + 0.1, dir: -1 },
  { id: 'III', z: 53, foot: QUARTER_Y, floor: QUARTER_Y + 0.8 + TURRET.height + 0.1, dir: 1 },
  { id: 'IV', z: 66, foot: QUARTER_Y, floor: QUARTER_Y + 0.8, dir: 1 },
];

// ------------------------------------------------------------------ the secondary and the light guns

/** A twin 100 mm mount at the deck's edge: its middle, on the forecastle deck, trained fore or aft at rest. */
export interface Mount100 {
  x: number;
  z: number;
  dir: -1 | 1;
}
export const MOUNT100 = { ring: 2.1, ringH: 0.7, halfWidth: 2.1, halfLength: 2.3, height: 2.2, barrel: 5.0 } as const;
export const MOUNTS_100: readonly Mount100[] = [-1, 1].flatMap((side) => [
  { x: side * 8.4, z: -22, dir: -1 as const },
  { x: side * 8.4, z: 3, dir: -1 as const },
  { x: side * 8.4, z: 28, dir: 1 as const },
]);

/** A twin 37 mm mount in its tub: where it stands (x, z), on what level (y), and whether that is a platform built out from the shelter deck. */
export interface Mount37 {
  x: number;
  z: number;
  y: number;
  platform: boolean;
}
export const MOUNT37 = { tub: 1.3, tubH: 1.15, platformHalf: 2.0, platformIn: 4.5, platformOut: 7.7, platformThick: 0.25 } as const;
export const MOUNTS_37: readonly Mount37[] = [-1, 1].flatMap((side) => [
  { x: side * 6.0, z: -40, y: SHELTER_Y, platform: true },
  { x: side * 3.6, z: -29, y: TIER2_Y, platform: false },
  { x: side * 6.0, z: -13, y: SHELTER_Y, platform: true },
  { x: side * 6.0, z: 11, y: SHELTER_Y, platform: true },
  { x: side * 6.0, z: 19, y: SHELTER_Y, platform: true },
  { x: side * 3.3, z: 31, y: TIER2_Y, platform: false },
  { x: side * 6.0, z: 35.5, y: SHELTER_Y, platform: true },
  { x: side * 6.0, z: 41, y: SHELTER_Y, platform: true },
]);

/** The stabilised directors for the 100 mm guns, one a side on a tall pedestal: its place, the pedestal's radius and top, the head's radius and top. */
export const SIDE_DIRECTORS: readonly { x: number; z: number }[] = [
  { x: -6.4, z: -5.5 },
  { x: 6.4, z: -5.5 },
];
export const SIDE_DIRECTOR = { r: 1.1, top: 13.0, head: 1.6, headTop: 15.6 } as const;

// ------------------------------------------------------------------ the superstructure

/** The long deckhouse on the forecastle deck, from abaft the second turret to the break. */
export const DECKHOUSE = { x: 4.5, z0: -46, z1: 45 } as const;
/** The bridge: the second tier with its wings, the pilot house, the conning tower, the tower mast and the main director on it. */
export const BRIDGE = {
  tier2: { x: 5.6, z0: -45, z1: -27 },
  tier3: { x: 4.2, z0: -44, z1: -31, top: 13.9 },
  conning: { z: -38.5, r: 2.7, top: 16.8 },
  tower: { z: -37, r: 1.5, top: 25.5 },
  director: { z: -37, r: 2.1, top: 28.2, arms: 4.2 },
  mast: { z: -34.4, r: 0.28, top: 41 },
} as const;
/**
 * The round platforms: the open bridge on the conning tower, the tower mast's two, the director's, the foremast's
 * radar platform and the mainmast's. Each a thin disc (PLATFORM_THICK), solid: a gull may stand on any of them.
 */
export const PLATFORM_THICK = 0.15;
export const PLATFORMS: readonly { what: string; z: number; r: number; top: number }[] = [
  { what: 'open bridge', z: BRIDGE.conning.z, r: 3.7, top: BRIDGE.conning.top },
  { what: 'tower platform', z: BRIDGE.tower.z, r: 2.8, top: 20.2 },
  { what: 'tower platform', z: BRIDGE.tower.z, r: 2.8, top: 23.0 },
  { what: 'director platform', z: BRIDGE.tower.z, r: 2.9, top: BRIDGE.tower.top },
  { what: 'radar platform', z: BRIDGE.mast.z, r: 0.9, top: 30.35 },
  { what: 'mainmast platform', z: 25, r: 1.6, top: 27 },
];
/** A funnel: its middle at the shelter deck, its casing, the uptake in two lifts (the upper raked aft), its top. */
export interface Funnel {
  z: number;
  top: number;
}
export const FUNNEL = { casingX: 2.7, casingHalf: 5, casingTop: 11.5, x: 2.0, half: 3.5, mid: 17, rake: 1.0, cap: 1.4 } as const;
export const FUNNELS: readonly Funnel[] = [
  { z: -17, top: 22.3 },
  { z: 13, top: 21.3 },
];
/** The boats on the shelter deck between the funnels, one a side, and the two cranes that lift them. */
export const BOATS: readonly { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }[] = [
  { x0: 1.0, x1: 3.9, z0: -8.5, z1: 3.5, y0: SHELTER_Y + 0.5, y1: SHELTER_Y + 2.3 },
  { x0: -3.9, x1: -1.0, z0: -8.5, z1: 3.5, y0: SHELTER_Y + 0.5, y1: SHELTER_Y + 2.3 },
];
export const CRANES: readonly { x: number; z: number; r: number; top: number }[] = [
  { x: 3.6, z: 6.6, r: 0.3, top: 15 },
  { x: -3.6, z: 6.6, r: 0.3, top: 15 },
];
/** The mainmast's pole (its tripod legs and its radar are drawing only). */
export const MAINMAST = { z: 25, r: 0.45, top: 35 } as const;
/** The after superstructure: its second tier, and the after director on its pedestal. */
export const AFTER = {
  tier2: { x: 4.3, z0: 28, z1: 44 },
  pedestal: { z: 37, r: 1.9, top: 15.2 },
  director: { z: 37, r: 2.1, top: 17.9, arms: 4.2 },
} as const;
/** The galley's ventilator on the shelter deck, at the foot of the after funnel on the port side: an open trunk, its lid up. */
export const GALLEY_VENT = { x: -3.3, z: 20.2, r: 0.55, top: SHELTER_Y + 1.5 } as const;
/** The breakwater across the forecastle, the anchor capstans before it, and the two capstans on the quarterdeck. */
export const BREAKWATER = { z: -82, half: 6.6, height: 0.9, thick: 0.7, sweep: 0.1 } as const;
export const CAPSTANS: readonly { x: number; z: number; r: number; h: number }[] = [
  { x: -2.2, z: -89, r: 0.7, h: 1.0 },
  { x: 2.2, z: -89, r: 0.7, h: 1.0 },
  { x: -2.6, z: 93, r: 0.6, h: 0.9 },
  { x: 2.6, z: 93, r: 0.6, h: 0.9 },
];
/** The jackstaff at the stem and the ensign staff at the stern: posts. */
export const STAFFS: readonly { what: string; z: number; r: number; h: number }[] = [
  { what: 'jackstaff', z: -103.6, r: 0.05, h: 4.2 },
  { what: 'ensign staff', z: 104.0, r: 0.05, h: 5.6 },
];

// ------------------------------------------------------------------ her solid

/** How far below the waterline the hull's boxes start (m): no gap opens at the water in any swell. */
const BELOW = 3;

/** The hull as slices to the deck: short ones forward, where the deck narrows and rises fastest. */
function hullParts(): CruiserPart[] {
  const out: CruiserPart[] = [];
  let z = -HALF_LENGTH;
  while (z < HALF_LENGTH - 1e-6) {
    const step = z < -40 || z >= 85 ? 2.5 : 5;
    let z1 = Math.min(HALF_LENGTH, z + step);
    // A slice ends at the break, so that neither deck's box reaches over the other.
    if (z < BREAK_Z && z1 > BREAK_Z) z1 = BREAK_Z;
    const zm = (z + z1) / 2;
    const half = (deckHalfAt(z) + deckHalfAt(z1) + 2 * deckHalfAt(zm)) / 4;
    out.push(box('hull', -half, half, z, z1, -BELOW, deckAt(zm)));
    z = z1;
  }
  return out;
}

function turretParts(t: Turret): CruiserPart[] {
  const T = TURRET;
  const out: CruiserPart[] = [cyl(`turret ${t.id} barbette`, 0, t.z, T.barbette, t.foot, t.floor)];
  const zFace = t.z + t.dir * T.face;
  const zBack = t.z - t.dir * T.back;
  out.push(box(`turret ${t.id}`, -T.halfWidth, T.halfWidth, Math.min(zFace, zBack), Math.max(zFace, zBack), t.floor, t.floor + T.height));
  const zTip = zFace + t.dir * T.barrel;
  for (const k of [-1, 0, 1]) {
    out.push(box(`turret ${t.id} barrel`, k * T.spacing - T.barrelThick / 2, k * T.spacing + T.barrelThick / 2, Math.min(zFace, zTip), Math.max(zFace, zTip), t.floor + T.barrelY - T.barrelThick / 2, t.floor + T.barrelY + T.barrelThick / 2));
  }
  return out;
}

function funnelParts(f: Funnel): CruiserPart[] {
  const F = FUNNEL;
  return [
    box('funnel casing', -F.casingX, F.casingX, f.z - F.casingHalf, f.z + F.casingHalf, SHELTER_Y, F.casingTop),
    box('funnel', -F.x, F.x, f.z - F.half, f.z + F.half, F.casingTop, F.mid),
    box('funnel', -F.x + 0.1, F.x - 0.1, f.z - F.half + F.rake, f.z + F.half + F.rake, F.mid, f.top),
  ];
}

/** Every solid part of her, in her frame. */
export function cruiserParts(): CruiserPart[] {
  const out: CruiserPart[] = hullParts();
  const D = FOCSLE_Y;
  // The deckhouse and the bridge.
  out.push(box('deckhouse', -DECKHOUSE.x, DECKHOUSE.x, DECKHOUSE.z0, DECKHOUSE.z1, D, SHELTER_Y));
  const B = BRIDGE;
  out.push(box('bridge wings', -B.tier2.x, B.tier2.x, B.tier2.z0, B.tier2.z1, SHELTER_Y, TIER2_Y));
  out.push(box('pilot house', -B.tier3.x, B.tier3.x, B.tier3.z0, B.tier3.z1, TIER2_Y, B.tier3.top));
  out.push(cyl('conning tower', 0, B.conning.z, B.conning.r, B.tier3.top, B.conning.top));
  out.push(cyl('tower mast', 0, B.tower.z, B.tower.r, B.conning.top, B.tower.top));
  out.push(cyl('main director', 0, B.director.z, B.director.r, B.tower.top, B.director.top));
  out.push(box('rangefinder', -B.director.arms, B.director.arms, B.director.z - 0.4, B.director.z + 0.4, B.director.top - 1.7, B.director.top - 0.9));
  // The foremast is stepped on the pilot house's roof, abaft the tower.
  out.push(cyl('foremast', 0, B.mast.z, B.mast.r, B.tier3.top, B.mast.top));
  for (const q of PLATFORMS) out.push(cyl(q.what, 0, q.z, q.r, q.top - PLATFORM_THICK, q.top));
  // The funnels, the boats between them and their cranes.
  for (const f of FUNNELS) out.push(...funnelParts(f));
  // (A boat is solid down to the deck: nothing gets in under her between her cradles.)
  for (const b of BOATS) out.push(box('boat', b.x0, b.x1, b.z0, b.z1, SHELTER_Y, b.y1));
  for (const c of CRANES) out.push(cyl('boat crane', c.x, c.z, c.r, SHELTER_Y, c.top));
  out.push(cyl('galley ventilator', GALLEY_VENT.x, GALLEY_VENT.z, GALLEY_VENT.r, SHELTER_Y, GALLEY_VENT.top));
  // The mainmast and the after superstructure.
  out.push(cyl('mainmast', 0, MAINMAST.z, MAINMAST.r, SHELTER_Y, MAINMAST.top));
  const A = AFTER;
  out.push(box('after superstructure', -A.tier2.x, A.tier2.x, A.tier2.z0, A.tier2.z1, SHELTER_Y, TIER2_Y));
  out.push(cyl('after director pedestal', 0, A.pedestal.z, A.pedestal.r, TIER2_Y, A.pedestal.top));
  out.push(cyl('after director', 0, A.director.z, A.director.r, A.pedestal.top, A.director.top));
  out.push(box('rangefinder', -A.director.arms, A.director.arms, A.director.z - 0.4, A.director.z + 0.4, A.director.top - 1.7, A.director.top - 0.9));
  // The guns.
  for (const t of TURRETS) out.push(...turretParts(t));
  for (const m of MOUNTS_100) {
    out.push(cyl('100 mm ring', m.x, m.z, MOUNT100.ring, D, D + MOUNT100.ringH));
    out.push(box('100 mm mount', m.x - MOUNT100.halfWidth, m.x + MOUNT100.halfWidth, m.z - MOUNT100.halfLength, m.z + MOUNT100.halfLength, D + MOUNT100.ringH, D + MOUNT100.ringH + MOUNT100.height));
  }
  for (const m of MOUNTS_37) {
    const M = MOUNT37;
    if (m.platform) {
      const s = Math.sign(m.x);
      const x0 = s * M.platformIn;
      const x1 = s * M.platformOut;
      out.push(box('37 mm platform', Math.min(x0, x1), Math.max(x0, x1), m.z - M.platformHalf, m.z + M.platformHalf, m.y - M.platformThick, m.y));
    }
    out.push(cyl('37 mm tub', m.x, m.z, M.tub, m.y, m.y + M.tubH));
  }
  for (const d of SIDE_DIRECTORS) {
    out.push(cyl('side director pedestal', d.x, d.z, SIDE_DIRECTOR.r, D, SIDE_DIRECTOR.top));
    out.push(cyl('side director', d.x, d.z, SIDE_DIRECTOR.head, SIDE_DIRECTOR.top, SIDE_DIRECTOR.headTop));
  }
  // The forecastle's and the quarterdeck's fittings, and the two staffs.
  const bw = BREAKWATER;
  out.push(box('breakwater', -bw.half, bw.half, bw.z - bw.thick / 2, bw.z + bw.thick / 2, deckAt(bw.z), deckAt(bw.z) + bw.height));
  for (const c of CAPSTANS) out.push(cyl('capstan', c.x, c.z, c.r, deckAt(c.z), deckAt(c.z) + c.h));
  for (const s of STAFFS) out.push(cyl(s.what, 0, s.z, s.r, deckAt(s.z), deckAt(s.z) + s.h));
  return out;
}

const cm = (v: number) => Math.round(v * 100) / 100;

/**
 * A round part this thick or thicker (m) is listed as three boxes, an octagon: the world meets a listed post as a
 * post (a glancing knock, never a tumble: World.collidePost), which is right for a mast and wrong for a barbette.
 */
export const ROUND_AS_BOXES_M = 1;
const OCT = Math.tan(Math.PI / 8);

/** Her solid shape as the bake lists it (boxes [x0, x1, z0, z1, y0, y1], posts [x, z, y0, y1, r]). */
export function cruiserShape(): ShapeData {
  const b: number[][] = [];
  const p: number[][] = [];
  for (const q of cruiserParts()) {
    if (q.kind === 'box') b.push([q.x0, q.x1, q.z0, q.z1, q.y0, q.y1].map(cm));
    else if (q.r < ROUND_AS_BOXES_M) p.push([q.x, q.z, q.y0, q.y1, q.r].map(cm));
    else {
      const d = q.r * Math.SQRT1_2;
      b.push([q.x - q.r, q.x + q.r, q.z - q.r * OCT, q.z + q.r * OCT, q.y0, q.y1].map(cm));
      b.push([q.x - q.r * OCT, q.x + q.r * OCT, q.z - q.r, q.z + q.r, q.y0, q.y1].map(cm));
      b.push([q.x - d, q.x + d, q.z - d, q.z + d, q.y0, q.y1].map(cm));
    }
  }
  return { b, p };
}

/** A point of her frame in the world's (e, n): x to starboard, z aft (scenery.ts placeShape's own turn). */
export function cruiserAt(x: number, z: number): { e: number; n: number } {
  const c = Math.cos(CRUISER.heading);
  const s = Math.sin(CRUISER.heading);
  return { e: CRUISER.e + x * c - z * s, n: CRUISER.n - (x * s + z * c) };
}

/** A point of the world in her frame: [x, z]. */
export function inCruiser(e: number, n: number): { x: number; z: number } {
  const c = Math.cos(CRUISER.heading);
  const s = Math.sin(CRUISER.heading);
  const de = e - CRUISER.e;
  const dn = n - CRUISER.n;
  return { x: de * c - dn * s, z: -(de * s + dn * c) };
}
