/**
 * The garrison's surface-to-air missile batteries (the owner, 15 December 2026: "Install historically accurate Russian
 * surface to air missile batteries in strategic locations"; backlog O-54; docs/1967/sam.md).
 *
 * Two sites, each what the Soviet air defence forces fielded in June 1967, laid out as they laid it out:
 *
 * - **The hill** (S-75, the Desna and Volkhov generation, in service from 1957 to 1961): six single-rail launchers on
 *   their cruciform bases, each in an earth revetment open towards the middle, all trained the same way (the guidance
 *   radar's field of view was about 20 degrees wide, so the launchers were turned to follow it), one two-stage missile
 *   on each; the fire-control radar's antenna cabin in the middle with its trough aerials, its control cabins and
 *   generators beside it; the early-warning radar's Yagi array on its mast; two transloaders on their trailers; the
 *   looped track to every pad (the "flower" a reconnaissance photograph showed); a wire round it all, and a gate. On
 *   the open field on the top of the hill south-west of the town, 160 m over the sea, where it covers the harbour's
 *   mouth and the approach from the sea. The record puts the launchers 60 to 100 m apart; the field (between the road
 *   to the coast and a ring of trees) holds a ring of 52 m: drawn tighter than life by about a seventh.
 * - **The park** (S-125, the Neva, in service from 1961): four launchers with two missiles each (the four-rail launcher
 *   came with the S-125M of the later sixties; docs/1967/sam.md says why two), in a horseshoe of sandbags, about the
 *   guidance radar's antenna trailer and its control cabin, with the low-level search radar's van and a generator. On
 *   Coronation Park, by the river, where it covers the river's reach to the College, the submarine's berth and the
 *   harbour. Its ring of 22 m is the size of the park, not the record's (which is not known here: docs/1967/sam.md).
 *
 * One set of figures for each thing, from which both its solid parts (the bake's `battery` list, through
 * src/gull/view/heightCapture.ts sceneryLists) and its drawing (src/render/battery/) are made, so that what is drawn is
 * what the gull meets: the plant's way (./plant.ts). Solid: a launcher's base, outriggers and turntable (a missile on
 * its rail is a chain of boxes along it, a gull can land on one, but every one is the practice driver's mover, laid
 * with its launcher, and none is in the bake's list: ./samPractice.ts, agent launchers), a revetment as two courses of boxes, every cabin,
 * van, trailer and generator, a transloader's chassis and its missile, the radar's mast (a post). Drawing only: the
 * launch beams and their rams, fins, aerials and their elements, the radar's troughs and dishes, cables, the track, the
 * wire and its posts.
 *
 * Every piece stands on the ground under it as drawn: its base is the lowest ground under its footprint, so nothing
 * hangs in the air, and its plinth or wheels go down to that. No ground is levelled. DOM-free and three.js-free.
 * Frame: metres east (e) and north (n) of the Yacht Club, heights m ODN; a bearing is a compass bearing in degrees.
 */
import { chain, lerp3, off, type P3, type PlantBox, type PlantPost, type Pt2 } from './plant';
import type { SceneryList, SceneryThing, ShapeData } from './scenery';

const rad = (d: number) => (d * Math.PI) / 180;

// ------------------------------------------------------------------ the missiles (docs/1967/sam.md: A, from memory)

/** The S-75's missile (V-750 family): length, the booster's length and diameter, the sustainer's diameter, fin spans. */
export const V750 = {
  length: 10.6,
  booster: 3.4,
  boosterD: 0.654,
  bodyD: 0.5,
  boosterFins: 2.2,
  midFins: 1.7,
  noseFins: 0.6,
} as const;

/** The S-125's missile (V-600 family). */
export const V600 = {
  length: 5.9,
  booster: 2.3,
  boosterD: 0.55,
  bodyD: 0.375,
  boosterFins: 1.4,
  midFins: 1.2,
  noseFins: 0.4,
} as const;

export type MissileSpec = typeof V750 | typeof V600;

/**
 * A launcher's figures: the base's half side and its top, the outriggers' reach, the turntable's top, the trunnion's
 * height over the ground and how far behind the base's middle it is, the missile's axis over the beam, how far of the
 * missile is behind the trunnion, the elevation at rest (deg), and the rails (1 or 2) with their spacing.
 */
export interface LauncherSpec {
  half: number;
  baseH: number;
  reach: number;
  turnH: number;
  pivotH: number;
  pivotBack: number;
  overBeam: number;
  tail: number;
  elevation: number;
  rails: 1 | 2;
  spacing: number;
  missile: MissileSpec;
  /**
   * (launchers) The lift's stops (deg): the least and the most the beam is raised. The S-75's long missile rides 3 m
   * aft of its trunnion, and past 48 degrees its tail met the outriggers and the turf (it was laid to 58 before).
   */
  lift: readonly [number, number];
}

/** The S-75's launcher (SM-63 family): one rail on a turntable over a cruciform base. */
export const SM63: LauncherSpec = { half: 1.5, baseH: 0.9, reach: 3.8, turnH: 1.35, pivotH: 2.1, pivotBack: 0.6, overBeam: 0.6, tail: 3.0, elevation: 22, rails: 1, spacing: 0, missile: V750, lift: [8, 48] };
/** The S-125's launcher (5P71 family): two rails side by side on a turntable. */
export const P71: LauncherSpec = { half: 1.3, baseH: 0.8, reach: 2.9, turnH: 1.2, pivotH: 1.9, pivotBack: 0.5, overBeam: 0.45, tail: 1.8, elevation: 20, rails: 2, spacing: 1.5, missile: V600, lift: [8, 58] };

// ------------------------------------------------------------------ the pieces

/** A revetment about a launcher: inner and outer radius at the foot, the crest's radii, height, the gap's width (deg). */
export interface RevetmentSpec {
  inner: number;
  outer: number;
  crestIn: number;
  crestOut: number;
  height: number;
  gap: number;
  /** Earth (a bank) or sandbags (a wall). */
  stuff: 'earth' | 'bags';
}
export const S75_REVETMENT: RevetmentSpec = { inner: 7.5, outer: 12, crestIn: 8.4, crestOut: 10.6, height: 2.4, gap: 80, stuff: 'earth' };
export const S125_REVETMENT: RevetmentSpec = { inner: 4.6, outer: 6.2, crestIn: 4.8, crestOut: 6.0, height: 1.3, gap: 90, stuff: 'bags' };

/** A cabin, van, trailer or generator: across, along and high (m), and what it is (the drawing's choice of detail). */
export type CabinKind = 'snr75' | 'cabin' | 'generator' | 'p12' | 'snr125' | 'p15' | 'transloader';
export interface CabinSpec {
  w: number;
  l: number;
  h: number;
}
export const CABINS: Readonly<Record<CabinKind, CabinSpec>> = {
  // The S-75's antenna cabin under its aerials (the turntable on its roof is solid: a gull perches there).
  snr75: { w: 2.7, l: 6.2, h: 3.3 },
  // A control or equipment cabin on a two-axle trailer.
  cabin: { w: 2.5, l: 7.0, h: 3.3 },
  // A diesel power unit in its van.
  generator: { w: 2.3, l: 5.4, h: 2.7 },
  // The early-warning radar's van, its mast at the back.
  p12: { w: 2.5, l: 6.6, h: 3.2 },
  // The S-125's antenna trailer: a deck, its aerials on a turntable over it.
  snr125: { w: 2.5, l: 6.0, h: 2.0 },
  // The low-level search radar's van, its two dishes on the roof.
  p15: { w: 2.5, l: 6.4, h: 3.0 },
  // A transloader's semi-trailer: its chassis; the missile on it is solid apart.
  transloader: { w: 2.5, l: 11.0, h: 1.5 },
};

export type Piece =
  // `practice`: the launcher that carries the site's practice round (samPractice.ts turns it and fires from it).
  | { kind: 'launcher'; id: string; at: Pt2; bearing: number; spec: LauncherSpec; practice?: boolean }
  | { kind: 'revetment'; id: string; at: Pt2; open: number; spec: RevetmentSpec }
  | { kind: CabinKind; id: string; at: Pt2; bearing: number };

/** A site: its middle, what it is, which way its launchers are trained, its wire's radius and the gate's bearing. */
export interface BatterySite {
  id: 's75' | 's125';
  name: string;
  centre: Pt2;
  /** The ring the launchers stand on (m from the middle), and their bearings from it. */
  ring: number;
  at: readonly number[];
  /** Where every launcher is trained (bearing): to the sea. */
  aim: number;
  /**
   * (O-74) Which launcher (an index of `at`) carries the practice round, and how high over its cabin's base the
   * guidance radar's eye is (m): the driver of the practice firings (samPractice.ts) turns that launcher, and its
   * missiles are that driver's solids, not the bake's.
   */
  practice: number;
  eyeH: number;
  launcher: LauncherSpec;
  revetment: RevetmentSpec;
  /** The wire: a ring this far out, with a gate this wide on this bearing. */
  wire: number;
  gate: number;
  gateWidth: number;
  /** How far beyond the wire the way in runs on the gate's bearing: to the edge of the road or path it leaves (m). */
  way: number;
  /** The rest, in the site's own frame (x east, y north of the middle; bearing). */
  cabins: readonly { kind: CabinKind; id: string; x: number; y: number; bearing: number }[];
}

export const S75_SITE: BatterySite = {
  id: 's75',
  name: 'the missile battery on the hill',
  centre: [-1215, -350],
  ring: 52,
  at: [30, 90, 150, 210, 270, 330],
  aim: 150,
  practice: 1,
  eyeH: 6.5,
  launcher: SM63,
  revetment: S75_REVETMENT,
  wire: 74,
  gate: 230,
  gateWidth: 5,
  way: 13,
  cabins: [
    { kind: 'snr75', id: 'antenna', x: 0, y: 0, bearing: 150 },
    { kind: 'cabin', id: 'control', x: -14, y: 7, bearing: 0 },
    { kind: 'cabin', id: 'equipment', x: -14, y: -2, bearing: 0 },
    { kind: 'cabin', id: 'power-switch', x: -14, y: -11, bearing: 0 },
    { kind: 'generator', id: 'generator-1', x: 13, y: 8, bearing: 0 },
    { kind: 'generator', id: 'generator-2', x: 13, y: -2, bearing: 0 },
    { kind: 'p12', id: 'early-warning', x: 0, y: 36, bearing: 0 },
    { kind: 'transloader', id: 'transloader-1', x: 4, y: -19, bearing: 90 },
    { kind: 'transloader', id: 'transloader-2', x: -6, y: -24, bearing: 90 },
  ],
};

export const S125_SITE: BatterySite = {
  id: 's125',
  name: 'the missile battery in Coronation Park',
  centre: [-292, 812],
  ring: 22,
  at: [45, 135, 225, 315],
  aim: 165,
  practice: 0,
  eyeH: 4.4,
  launcher: P71,
  revetment: S125_REVETMENT,
  wire: 34,
  gate: 270,
  gateWidth: 4,
  way: 13.5,
  cabins: [
    { kind: 'snr125', id: 'antenna', x: 0, y: 0, bearing: 165 },
    { kind: 'cabin', id: 'control', x: -11, y: -1, bearing: 0 },
    { kind: 'p15', id: 'search', x: 11, y: -1, bearing: 0 },
    { kind: 'generator', id: 'generator', x: -1, y: -12, bearing: 90 },
  ],
};

export const BATTERY_SITES: readonly BatterySite[] = [S75_SITE, S125_SITE];

/** A point of a site's frame in (e, n). */
export const siteAt = (s: BatterySite, x: number, y: number): [number, number] => [s.centre[0] + x, s.centre[1] + y];
/** A point `r` from a site's middle on `bearing`. */
export const siteRing = (s: BatterySite, bearing: number, r: number): [number, number] => [s.centre[0] + Math.sin(rad(bearing)) * r, s.centre[1] + Math.cos(rad(bearing)) * r];

/** Every piece of a site: each launcher and its revetment (open towards the middle), then the cabins. */
export function sitePieces(s: BatterySite): Piece[] {
  const out: Piece[] = [];
  s.at.forEach((b, i) => {
    const at = siteRing(s, b, s.ring);
    out.push({ kind: 'launcher', id: `${s.id}-launcher-${i + 1}`, at, bearing: s.aim, spec: s.launcher, ...(i === s.practice ? { practice: true } : {}) });
    out.push({ kind: 'revetment', id: `${s.id}-revetment-${i + 1}`, at, open: (b + 180) % 360, spec: s.revetment });
  });
  for (const c of s.cabins) out.push({ kind: c.kind, id: `${s.id}-${c.id}`, at: siteAt(s, c.x, c.y), bearing: c.bearing });
  return out;
}

export const allPieces = (): Piece[] => BATTERY_SITES.flatMap(sitePieces);

// ------------------------------------------------------------------ frames the drawing and the solids share

/** How far a piece reaches from its middle (m): what its base is read under. */
export function pieceReach(p: Piece): number {
  if (p.kind === 'launcher') return p.spec.reach;
  if (p.kind === 'revetment') return 0;
  const c = CABINS[p.kind];
  return Math.hypot(c.w, c.l) / 2;
}

/** A piece's base: the lowest ground under its footprint (m ODN), so that nothing of it stands in the air. */
export function pieceBase(p: Piece, ground: (e: number, n: number) => number): number {
  const r = pieceReach(p);
  let low = ground(p.at[0], p.at[1]);
  if (r > 0) for (let a = 0; a < 360; a += 45) for (const f of [0.5, 1]) low = Math.min(low, ground(p.at[0] + Math.sin(rad(a)) * r * f, p.at[1] + Math.cos(rad(a)) * r * f));
  return low;
}

/**
 * A missile's axis on one rail (0 is the left) of a launcher at `at` on `base`, turned to `bearing` (deg) and lifted to
 * `elevation` (rad): the trunnion, the axis's point over it (`over`), its tail and its nose. One set of figures for the
 * launchers at rest (launcherMissiles) and for the one that is turned (samPractice.ts).
 */
export function railAxis(at: Pt2, base: number, L: LauncherSpec, bearing: number, elevation: number, rail: number): { tail: P3; nose: P3; pivot: P3; over: P3 } {
  const c = L.rails === 1 ? 0 : (rail === 0 ? -1 : 1) * (L.spacing / 2);
  const pivot = off(at, bearing, -L.pivotBack, c, base + L.pivotH);
  // The missile rides over the beam: its axis is `overBeam` above the beam's line through the trunnion, square to it.
  const over = off([pivot.e, pivot.n], bearing, -L.overBeam * Math.sin(elevation), 0, pivot.h + L.overBeam * Math.cos(elevation));
  const tail = off([over.e, over.n], bearing, -L.tail * Math.cos(elevation), 0, over.h - L.tail * Math.sin(elevation));
  const ahead = L.missile.length - L.tail;
  const nose = off([over.e, over.n], bearing, ahead * Math.cos(elevation), 0, over.h + ahead * Math.sin(elevation));
  return { tail, nose, pivot, over };
}

/** A missile's axis on a launcher: tail and nose, for each rail (left first), and the unit vector along it. */
export function launcherMissiles(p: Extract<Piece, { kind: 'launcher' }>, base: number): { tail: P3; nose: P3; pivot: P3 }[] {
  const L = p.spec;
  const out: { tail: P3; nose: P3; pivot: P3 }[] = [];
  for (let rail = 0; rail < L.rails; rail++) {
    const a = railAxis(p.at, base, L, p.bearing, rad(L.elevation), rail);
    out.push({ tail: a.tail, nose: a.nose, pivot: a.pivot });
  }
  return out;
}

/** (O-74) A missile on its rail as a mover's solid: this long a piece (m), each a box about the missile's axis. */
export const RAIL_PIECE_M = 0.4;

/**
 * (O-74) A missile on a rail as a mover's shape, in the frame of its axis's point over the trunnion (`railAxis().over`):
 * z aft along the axis, the axis at y = 0. The mover is tipped by the launcher's elevation (Mover's `tilt`), so the
 * pieces follow the rail at any lift.
 */
export function railShape(L: LauncherSpec): ShapeData {
  const M = L.missile;
  const ahead = M.length - L.tail;
  const b: number[][] = [];
  for (let z0 = -ahead; z0 < L.tail - 1e-6; z0 += RAIL_PIECE_M) {
    const z1 = Math.min(L.tail, z0 + RAIL_PIECE_M);
    // The booster is the aft `booster` metres of it.
    const d = (z0 + z1) / 2 > L.tail - M.booster ? M.boosterD : M.bodyD;
    b.push([-d / 2, d / 2, z0, z1, -d / 2, d / 2]);
  }
  return { b, p: [] };
}

/** (launchers) A site's launchers, in the order of its ring (`at`). */
export function siteLaunchers(s: BatterySite): Extract<Piece, { kind: 'launcher' }>[] {
  return sitePieces(s).filter((p): p is Extract<Piece, { kind: 'launcher' }> => p.kind === 'launcher');
}

/** (O-74) A site's practice launcher. */
export function practiceLauncher(s: BatterySite): Extract<Piece, { kind: 'launcher' }> {
  return sitePieces(s).find((p): p is Extract<Piece, { kind: 'launcher' }> => p.kind === 'launcher' && p.practice === true)!;
}

/** A revetment's segments: for each, its middle bearing from the launcher and its arc (deg). */
export function revetmentArcs(p: Extract<Piece, { kind: 'revetment' }>): { bearing: number; arc: number }[] {
  const R = p.spec;
  const span = 360 - R.gap;
  const k = Math.max(6, Math.round((span * Math.PI * ((R.inner + R.outer) / 2)) / 180 / 3.2));
  const out: { bearing: number; arc: number }[] = [];
  for (let i = 0; i < k; i++) out.push({ bearing: p.open + R.gap / 2 + ((i + 0.5) * span) / k, arc: span / k });
  return out;
}

/** How far a revetment's foot is let into the ground under it (m): the bank or the bags sit in the turf. */
export const REVET_SINK = 0.2;

/** A revetment segment's foot: the lowest ground under it, inner to outer edge, let in by REVET_SINK. */
export function revetmentFoot(p: Extract<Piece, { kind: 'revetment' }>, bearing: number, arc: number, ground?: (e: number, n: number) => number): number | undefined {
  if (!ground) return undefined;
  let low = Infinity;
  for (const r of [p.spec.inner, (p.spec.inner + p.spec.outer) / 2, p.spec.outer]) for (const d of [-0.5, 0, 0.5]) {
    const q = off(p.at, bearing + d * arc, r, 0, 0);
    low = Math.min(low, ground(q.e, q.n));
  }
  return low - REVET_SINK;
}

/** The transloader's missile, level on its trailer: tail and nose. */
export function transloaderMissile(p: Piece, base: number): { tail: P3; nose: P3 } {
  const c = CABINS.transloader;
  const h = base + c.h + V750.boosterD / 2 + 0.15;
  return { tail: off(p.at, (p as { bearing: number }).bearing, -V750.length / 2 + 0.3, 0, h), nose: off(p.at, (p as { bearing: number }).bearing, V750.length / 2 + 0.3, 0, h) };
}

/** The early-warning radar's mast: its foot, top, and where on the van it stands. */
export const P12_MAST = { back: 2.4, top: 9.5, r: 0.22 } as const;

// ------------------------------------------------------------------ the solids

export interface BatterySolid extends PlantBox {
  what: string;
}

/** What is solid of one piece, on its base (a revetment's every segment on the ground under it, a little sunk). */
export function pieceSolids(p: Piece, base: number, ground?: (e: number, n: number) => number): { boxes: BatterySolid[]; posts: (PlantPost & { what: string })[] } {
  const boxes: BatterySolid[] = [];
  const posts: (PlantPost & { what: string })[] = [];
  const box = (what: string, q: P3, bearing: number, w: number, l: number, h: number) => boxes.push({ what, e: q.e, n: q.n, heading: rad(bearing), hx: w / 2, hz: l / 2, h0: q.h, h1: q.h + h });
  if (p.kind === 'launcher') {
    const L = p.spec;
    box('base', { e: p.at[0], n: p.at[1], h: base }, p.bearing, L.half * 2, L.half * 2, L.baseH);
    box('outriggers', { e: p.at[0], n: p.at[1], h: base }, p.bearing, 0.5, L.reach * 2, 0.45);
    box('outriggers', { e: p.at[0], n: p.at[1], h: base }, p.bearing + 90, 0.5, L.reach * 2, 0.45);
    box('turntable', { e: p.at[0], n: p.at[1], h: base + L.baseH }, p.bearing, L.half * 1.5, L.half * 1.5, L.turnH - L.baseH);
    // (launchers; O-74 for the practice launcher) Every launcher turns to follow a gull when its site wakes, and the
    // practice round leaves its rail: every missile on a launcher is the practice driver's solid (samPractice.ts: a
    // mover a rail, where the launcher is laid), so that what is solid is where it is drawn, and an empty rail keeps
    // no solid nobody can see. The bake lists only what stands still.
  } else if (p.kind === 'revetment') {
    const R = p.spec;
    for (const a of revetmentArcs(p)) {
      const foot = revetmentFoot(p, a.bearing, a.arc, ground) ?? base;
      const rm = (r0: number, r1: number) => (r0 + r1) / 2;
      const chord = (r: number) => 2 * r * Math.sin(rad(a.arc / 2)) + 0.3;
      if (R.stuff === 'earth') {
        const lo = off(p.at, a.bearing, rm(R.inner + 0.1, R.outer - 0.4), 0, foot);
        box('revetment', lo, a.bearing, chord(R.outer - 0.4), R.outer - R.inner - 0.5, R.height / 2 + REVET_SINK);
        const hi = off(p.at, a.bearing, rm(R.crestIn, R.crestOut), 0, foot + REVET_SINK + R.height / 2);
        box('revetment', hi, a.bearing, chord(R.crestOut), R.crestOut - R.crestIn, R.height / 2);
      } else {
        const q = off(p.at, a.bearing, rm(R.inner, R.outer), 0, foot);
        box('sandbags', q, a.bearing, chord(R.outer), R.outer - R.inner - 0.2, R.height + REVET_SINK);
      }
    }
  } else {
    const c = CABINS[p.kind];
    const at = { e: p.at[0], n: p.at[1], h: base };
    box(p.kind, at, p.bearing, c.w, c.l, c.h);
    if (p.kind === 'snr75') box('antenna turntable', { ...at, h: base + c.h }, p.bearing, 2.2, 2.2, 0.6);
    if (p.kind === 'snr125') box('antenna turntable', { ...at, h: base + c.h }, p.bearing, 1.8, 1.8, 0.7);
    if (p.kind === 'p12') {
      const m = off(p.at, p.bearing, -c.l / 2 + P12_MAST.back, 0, base + c.h);
      posts.push({ what: 'mast', e: m.e, n: m.n, h0: base + c.h, h1: base + P12_MAST.top, r: P12_MAST.r });
    }
    if (p.kind === 'transloader') {
      const m = transloaderMissile(p, base);
      const split = lerp3(m.tail, m.nose, V750.booster / V750.length);
      for (const b of chain(m.tail, split, V750.boosterD, V750.boosterD, 1.6)) boxes.push({ ...b, what: 'missile' });
      for (const b of chain(split, m.nose, V750.bodyD, V750.bodyD, 1.6)) boxes.push({ ...b, what: 'missile' });
    }
  }
  return { boxes, posts };
}

/** Every solid of both sites, each with its piece, on the ground as given. */
export function batterySolids(ground: (e: number, n: number) => number): { piece: Piece; base: number; boxes: BatterySolid[]; posts: (PlantPost & { what: string })[] }[] {
  return allPieces().map((piece) => {
    const base = pieceBase(piece, ground);
    return { piece, base, ...pieceSolids(piece, base, ground) };
  });
}

const cm = (v: number) => Math.round(v * 100) / 100;
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/**
 * The bake's list of the batteries (collision.json `scenery`, kind `battery`): each box a level box (tagged 'roof' as
 * the plant's are: a missile has air under it), each post a post, a shape for each size, each thing by its piece.
 */
export function batteryList(ground: (e: number, n: number) => number): SceneryList {
  const shapes: ShapeData[] = [];
  const byKey = new Map<string, number>();
  const things: SceneryThing[] = [];
  const shapeFor = (key: string, d: ShapeData) => {
    let k = byKey.get(key);
    if (k === undefined) {
      k = shapes.length;
      byKey.set(key, k);
      shapes.push(d);
    }
    return k;
  };
  for (const s of batterySolids(ground)) {
    for (const b of s.boxes) {
      const dims = [cm(b.hx), cm(b.hz), cm(b.h1 - b.h0)] as const;
      const k = shapeFor(`b${dims.join(':')}`, { b: [[-dims[0], dims[0], -dims[1], dims[1], 0, dims[2]]], p: [] });
      things.push({ shape: k, at: [cm(b.e), cm(b.n), r4(b.heading), cm(b.h0)], group: s.piece.id });
    }
    for (const p of s.posts) {
      const dims = [cm(p.h1 - p.h0), cm(p.r)] as const;
      const k = shapeFor(`p${dims.join(':')}`, { b: [], p: [[0, 0, 0, dims[0], dims[1]]] });
      things.push({ shape: k, at: [cm(p.e), cm(p.n), 0, cm(p.h0)], group: s.piece.id });
    }
  }
  return { kind: 'battery', tag: 'roof', sight: true, afloat: false, shapes, things };
}

// ------------------------------------------------------------------ the wire, for the people's plans

/** Whether (e, n) is inside a site's wire (with `room` to spare): nobody of the town stands or walks there. */
export function insideBatteryWire(e: number, n: number, room = 0): boolean {
  for (const s of BATTERY_SITES) if (Math.hypot(e - s.centre[0], n - s.centre[1]) < s.wire + room) return true;
  return false;
}

/** Where the site's board stands: just outside the gate, to its right as one comes up, facing out. */
export function gateBoard(s: BatterySite): { e: number; n: number; facing: number } {
  const [e, n] = siteRing(s, s.gate - 6 * (34 / s.wire), s.wire + 1.6);
  return { e, n, facing: s.gate };
}

// ------------------------------------------------------------------ the crew

/** The crew by a fixed plan (src/render/population.ts, after the checkpoints): where, facing, holding what. */
export interface CrewMan {
  site: BatterySite['id'];
  x: number;
  y: number;
  facing: number;
  prop: 'glasses' | 'clipboard';
}
export const BATTERY_CREW: readonly CrewMan[] = [
  // The hill: a man with glasses at the early-warning van, watching the sea; the duty officer with his clipboard by the
  // control cabins; a man with glasses at the gate.
  { site: 's75', x: 3.2, y: 31.5, facing: 150, prop: 'glasses' },
  { site: 's75', x: -10.5, y: 12.5, facing: 120, prop: 'clipboard' },
  { site: 's75', x: -51, y: -45, facing: 230, prop: 'glasses' },
  // The park: the clipboard at the gate, glasses by the search radar.
  { site: 's125', x: -28.5, y: 3, facing: 270, prop: 'clipboard' },
  { site: 's125', x: 6.5, y: 7.5, facing: 165, prop: 'glasses' },
];

/** The crews' group numbers in the street's list of standing people (7,000,000 and on). */
export const BATTERY_CREW_GROUP = 7_000_000;

export const crewAt = (c: CrewMan): [number, number] => siteAt(c.site === 's75' ? S75_SITE : S125_SITE, c.x, c.y);

// ------------------------------------------------------------------ Mother

/** Within this far of a site's middle (m), in free flight, Mother says what it is: once a flight each. */
export const BATTERY_LINES: readonly { id: string; at: Pt2; r: number; line: string }[] = [
  { id: 's75', at: S75_SITE.centre, r: 180, line: 'A missile battery. Six missiles for bombers. You are not a bomber, Scrumpy, and there is a form to prove it.' },
  { id: 's125', at: S125_SITE.centre, r: 80, line: 'Missiles in Coronation Park, for low-flying aircraft. A gull is not an aircraft until a form says so.' },
];
