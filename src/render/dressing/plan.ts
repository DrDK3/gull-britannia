import { inShopStreets } from '../fabric/facade';
import { hash01 } from '../fabric/streetFit';
import { openingSpans, runsOf } from '../fabric/bays'; // handoff: (facades)
import { inPlanting, planAvenueGardens } from '../green/placeGreen';
import { WIN, landmarkFor } from '../landmarks';
import { KEEP_CLEAR, type RoadLine } from '../period/street';
import { BOOKING_OFFICE, officeWall, openings as officeOpenings } from '../landmarks67/bookingOffice'; // Gull Britannia (signs)
import { notAShop } from './civic';
import { faceById } from './texts';
import { BATTERY_SITES, gateBoard } from '../../gull/game/battery'; // Gull Britannia (agent battery)
import { KOMMANDATURA } from './kommandatura'; // Gull Britannia (agent ramparts)

/**
 * Gull Britannia: where the set-dressing stands (docs/1967/dressing.md). Pure: positions from the town's footprints,
 * roads and ground, so the tests can check every piece against the buildings, the carriageways, the water and the
 * six files' set pieces without a browser.
 *
 * Each piece is asked for near an anchor (picked by eye from the data) and placed by a rule: a thing that stands on
 * the ground goes to the nearest dry, open spot off the carriageway and outside every footprint; a thing on a wall
 * goes onto the nearest wall that faces the anchor. Frame: metres east (e) and north (n) of the Royal Dart Yacht Club;
 * `yaw` is the compass bearing (rad, 0 north, clockwise) the piece's front faces; heights are m ODN.
 */

export type PieceKind =
  // On a wall: a notice case, a pasted bill, an enamel plate, a board high on a front, a banner (h is its top), a flag on a bracket.
  | 'case'
  | 'poster'
  | 'enamel'
  | 'wallboard'
  | 'banner'
  | 'wallflag'
  // A banner strung between two poles over a path (h is the ground).
  | 'gateway'
  // On the ground.
  | 'board'
  | 'lowsign'
  | 'aboard'
  | 'flag'
  | 'sentry'
  | 'barrier'
  | 'speaker'
  | 'queue'
  | 'deckchair'
  | 'bottles'
  | 'crabpots'
  | 'nets'
  | 'coal'
  | 'bike'
  // On a flat roof (h is the roof).
  | 'roof'
  // Gull Britannia (agent agitprop): the garrison's news kiosks and poster columns (solid: on the ground).
  | 'kiosk'
  | 'column'
  // Gull Britannia (agent garrison): the guards on the stations and S-197's berth: a sandbagged post under a
  // corrugated roof (solid), knife rests of barbed wire and a tea urn on a trestle (drawing only).
  | 'sandbags'
  | 'knife'
  | 'urn'
  // Gull Britannia (agent garrison, second sitting): a watchtower on four legs with a hut and a searchlight, the
  // garrison's flag on it (solid, its flagstaff a post); a flagstaff on its own (drawing; a post); a line of barbed
  // wire on trestles (drawing only).
  | 'tower'
  | 'staff'
  | 'wire'
  // Gull Britannia (agent ramparts, O-72): the Kommandatura's twin 23 mm gun in a ring of sandbags (ring and mount
  // solid, the barrels drawing), and its signals post, a cabin (solid) with a guyed mast (drawing; a post).
  | 'gunpit'
  | 'aerial';

export const WALL_KINDS: ReadonlySet<PieceKind> = new Set(['case', 'poster', 'enamel', 'wallboard', 'banner', 'wallflag']);

export interface Piece {
  kind: PieceKind;
  e: number;
  n: number;
  /** Compass bearing (rad) of the piece's front: out of the wall for a wall piece. */
  yaw: number;
  /** Height (m ODN): the ground it stands on; the centre of a wall piece; the top of a banner; the roof. */
  h: number;
  /** The face it shows (texts.ts), if any. */
  face?: string;
  /** A variant (a deckchair's stripes, a poster's tilt). */
  v?: number;
  /** Only on the higher preset (small clutter). */
  fine?: boolean;
}

export interface Footprint {
  r: readonly (readonly [number, number])[];
  b: number;
  t: number;
  n?: string | null;
  /** Roof shape, ridge bearing (deg), eaves (m ODN) and class, as the map data gives them (the window bays follow them). */
  s?: string | null;
  d?: number | null;
  e?: number | null;
  c?: string | null;
  /** The number that seeds the building's look (src/render/dart.ts); its place in the list if absent. */
  k?: number | null;
  /** Party walls, a '1' per edge of the ring as given (handoff: (facades) no windows on them). */
  w?: string | null;
}

export interface PlanInput {
  buildings: readonly Footprint[];
  roads: readonly RoadLine[];
  /** Height (m ODN) a thing stands on at (e, n): the ground, or a road's surface where there is one. */
  stand: (e: number, n: number) => number;
  /**
   * Gull Britannia (lead): on a parking apron beside a road (src/render/roads.ts `apronAt`: the Embankments' marked
   * bays). Cars stand there, so nothing of the dressing does: a board in a bay is a board under a bumper.
   */
  apron?: (e: number, n: number) => boolean;
}

/** Carriageway widths by road class (as src/render/population.ts ROAD_WIDTH); footways (f, x) are not carriageways. */
const ROAD_WIDTH: Record<string, number> = { p: 6.5, s: 6, t: 5.5, u: 4.5, r: 4.5, l: 4, v: 3, w: 4 };

/** Below this (m ODN) the town grid is the river's bed or the foreshore. */
export const DRY = 1.2;

// ------------------------------------------------------------------------------------------------ tests of a spot

interface Indexed {
  ring: readonly (readonly [number, number])[];
  e0: number;
  e1: number;
  n0: number;
  n1: number;
  b: number;
  t: number;
  /** The footprint as given, and its index (the facade's hashes use it). */
  src: Footprint;
  idx: number;
}

/** Eight ways from a point, for a margin about a spot on a parking apron. */
const AROUND: readonly (readonly [number, number])[] = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.sin((k * Math.PI) / 4), Math.cos((k * Math.PI) / 4)] as const);

/** The footprints and roads with their boxes, for fast look-ups near a point. */
export class Town {
  readonly fp: Indexed[];
  readonly segs: { a: readonly [number, number]; b: readonly [number, number]; half: number; name: string; e0: number; e1: number; n0: number; n1: number }[];
  /** Footways and steps (classes f and x), about 1.5 m wide. */
  readonly paths: { a: readonly [number, number]; b: readonly [number, number] }[] = [];
  constructor(readonly input: PlanInput) {
    this.fp = input.buildings.map((b, i) => {
      const es = b.r.map((p) => p[0]);
      const ns = b.r.map((p) => p[1]);
      return { ring: b.r, e0: Math.min(...es), e1: Math.max(...es), n0: Math.min(...ns), n1: Math.max(...ns), b: b.b, t: b.t, src: b, idx: b.k ?? i };
    });
    this.segs = [];
    for (const r of input.roads) {
      const w = ROAD_WIDTH[r.c];
      if (w === undefined) {
        if (r.c === 'f' || r.c === 'x') for (let i = 1; i < r.l.length; i++) this.paths.push({ a: r.l[i - 1]!, b: r.l[i]! });
        continue;
      }
      for (let i = 1; i < r.l.length; i++) {
        const a = r.l[i - 1]!;
        const b = r.l[i]!;
        this.segs.push({ a, b, half: w / 2, name: r.n ?? '', e0: Math.min(a[0], b[0]), e1: Math.max(a[0], b[0]), n0: Math.min(a[1], b[1]), n1: Math.max(a[1], b[1]) });
      }
    }
  }

  /** Inside a footprint, or within `margin` of one. */
  inBuilding(e: number, n: number, margin = 0): boolean {
    for (const f of this.fp) {
      if (e < f.e0 - margin || e > f.e1 + margin || n < f.n0 - margin || n > f.n1 + margin) continue;
      if (inRing(f.ring, e, n) || (margin > 0 && ringDistance(f.ring, e, n) < margin)) return true;
    }
    return false;
  }

  /** On a carriageway or a parking apron, or within `margin` of its edge. */
  onCarriageway(e: number, n: number, margin = 0): boolean {
    const apron = this.input.apron;
    if (apron && (apron(e, n) || (margin > 0 && AROUND.some(([a, b]) => apron(e + a * margin, n + b * margin))))) return true;
    for (const s of this.segs) {
      // (loadtime) Outside the segment's box by more than its reach: not on it.
      const r = s.half + margin + 1e-6;
      if (e < s.e0 - r || e > s.e1 + r || n < s.n0 - r || n > s.n1 + r) continue;
      if (segDistance(s.a, s.b, e, n) < s.half + margin) return true;
    }
    return false;
  }

  /** On a footway, or within `margin` of its edge (0.75 m from its line). */
  onPath(e: number, n: number, margin = 0): boolean {
    return this.paths.some((p) => segDistance(p.a, p.b, e, n) < 0.75 + margin);
  }

  dry(e: number, n: number): boolean {
    return this.input.stand(e, n) >= DRY;
  }
}

export function inRing(r: readonly (readonly [number, number])[], e: number, n: number): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[i]!;
    const [bx, by] = r[j]!;
    if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) c = !c;
  }
  return c;
}

export function segDistance(a: readonly [number, number], b: readonly [number, number], e: number, n: number): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const u = Math.max(0, Math.min(1, ((e - a[0]) * dx + (n - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a[0] + dx * u - e, a[1] + dy * u - n);
}

export function ringDistance(r: readonly (readonly [number, number])[], e: number, n: number): number {
  let d = Infinity;
  for (let i = 0; i < r.length; i++) d = Math.min(d, segDistance(r[i]!, r[(i + 1) % r.length]!, e, n));
  return d;
}

/** Clear of the files' set pieces (the street plan's mission areas), by `margin` metres. */
export const clearOfFiles = (e: number, n: number, margin = 2): boolean => KEEP_CLEAR.every((k) => Math.hypot(e - k.e, n - k.n) > k.r + margin);

// ----------------------------------------------------------------------------------------------- finding a spot

/** The nearest spot (a spiral of 0.5 m steps out to `reach`) that is dry, open, off the carriageway and clear of the files. */
export function groundSpot(town: Town, e: number, n: number, room = 0.6, reach = 8): { e: number; n: number } | undefined {
  // On the anchor's own level: not down a quay wall or up a bank.
  const level = town.input.stand(e, n);
  const ok = (x: number, y: number) =>
    town.dry(x, y) && Math.abs(town.input.stand(x, y) - level) < 1.2 && !town.inBuilding(x, y, room) && !town.onCarriageway(x, y, room * 0.5 + 0.2) && clearOfFiles(x, y, 2 + room);
  if (ok(e, n)) return { e, n };
  for (let r = 0.5; r <= reach; r += 0.5) {
    const steps = Math.max(8, Math.round((2 * Math.PI * r) / 0.5));
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * Math.PI * 2;
      const x = e + Math.sin(a) * r;
      const y = n + Math.cos(a) * r;
      if (ok(x, y)) return { e: x, n: y };
    }
  }
  return undefined;
}

export interface Wall {
  /** The wall's ends, counter-clockwise round its footprint (so outward is the right of a→b). */
  a: readonly [number, number];
  b: readonly [number, number];
  /** Distance along the wall of the spot. */
  u: number;
  len: number;
  /** Outward unit normal. */
  oe: number;
  on: number;
  /** The footprint's base and top (m ODN). */
  base: number;
  top: number;
  /** The footprint and the edge of its counter-clockwise ring the wall is. */
  fp: Indexed;
  edge: number;
}

/**
 * The wall nearest the anchor that faces it (the anchor is on its outer side), at least `width` + 0.6 m long, within
 * `reach`. The spot along it is the anchor's foot, kept `width`/2 + 0.3 m from the corners. `facing` (deg) keeps only
 * walls whose outward bearing is within 60° of it.
 */
export function wallSpot(town: Town, e: number, n: number, width: number, reach = 10, facing?: number, on?: string): Wall | undefined {
  let best: Wall | undefined;
  let bestD = reach;
  for (const f of town.fp) {
    if (e < f.e0 - reach || e > f.e1 + reach || n < f.n0 - reach || n > f.n1 + reach) continue;
    if (on !== undefined && f.src.n !== on) continue;
    const ring = ccwRing(f.ring);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]!;
      const b = ring[(i + 1) % ring.length]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < width + 0.6) continue;
      const ue = (b[0] - a[0]) / len;
      const un = (b[1] - a[1]) / len;
      const oe = un;
      const on = -ue;
      if (facing !== undefined) {
        const az = (Math.atan2(oe, on) * 180) / Math.PI;
        if (Math.abs(((az - facing + 540) % 360) - 180) > 60) continue;
      }
      const v = (e - a[0]) * oe + (n - a[1]) * on;
      if (v < -0.2) continue;
      const u = Math.max(width / 2 + 0.3, Math.min(len - width / 2 - 0.3, (e - a[0]) * ue + (n - a[1]) * un));
      const d = Math.hypot(a[0] + ue * u - e, a[1] + un * u - n);
      if (d < bestD) {
        bestD = d;
        best = { a, b, u, len, oe, on, base: f.b, top: f.t, fp: f, edge: i };
      }
    }
  }
  return best;
}

export function ccwRing(r: readonly (readonly [number, number])[]): (readonly [number, number])[] {
  let a2 = 0;
  for (let i = 0; i < r.length; i++) a2 += r[i]![0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * r[i]![1];
  return a2 >= 0 ? [...r] : [...r].reverse();
}

/** A point on a wall: `u` along, `out` metres outward. */
export function onWall(w: Wall, u: number, out: number): { e: number; n: number; yaw: number } {
  const ue = (w.b[0] - w.a[0]) / w.len;
  const un = (w.b[1] - w.a[1]) / w.len;
  return { e: w.a[0] + ue * u + w.oe * out, n: w.a[1] + un * u + w.on * out, yaw: Math.atan2(w.oe, w.on) };
}

// ------------------------------------------------------------------------------------------- windows and doors

/** The facade's window bay (src/render/dart.ts WINDOW_BAY_M): windows and doors sit in the middle of each bay. */
export const BAY_M = 3.0;
/** The two towns (src/render/population.ts TOWNS), where named buildings get shopfronts. */
const TOWN_BOXES = [
  { eMin: -720, eMax: -180, nMin: -40, nMax: 1000 },
  { eMin: -60, eMax: 420, nMin: -220, nMax: 420 },
] as const;

/**
 * Whether src/render/dart.ts may give the building a plate-glass shopfront on a street face (its `shop` and
 * `shopFront` rules, without the street test: a wall piece keeps off every face of such a building).
 */
export function mayHaveShopfront(f: Footprint, idx: number): boolean {
  if (notAShop(f.n, idx) || f.c === 'garage' || landmarkFor(f.r)) return false;
  const ce = f.r.reduce((a, p) => a + p[0], 0) / f.r.length;
  const cn = f.r.reduce((a, p) => a + p[1], 0) / f.r.length;
  const town = TOWN_BOXES.some((t) => ce >= t.eMin && ce <= t.eMax && cn >= t.nMin && cn <= t.nMax);
  const named = !!f.n && town && f.b < 8 && (f.c == null || f.c === 'retail' || f.c === 'commercial');
  return named || (inShopStreets(ce, cn) && f.b < 7 && hash01(idx, 41) < 0.5);
}

/** The left edge of a window within its bay (fraction), by the facade's window style; 0 for glass across the bay. */
function windowEdge(style: number): number {
  if (style === WIN.tall) return 0.4;
  if (style === WIN.slit) return 0.47;
  if (style === WIN.glazed || style === WIN.shopfront || style >= WIN.navySash) return 0;
  // Sashes (0.5 less at most 0.2 of the bay), brick and stone, slate-hung.
  return 0.3;
}

/**
 * Where the facade shader draws windows and doors along edge `edge` of the footprint's counter-clockwise ring:
 * spans in metres from the edge's start, every storey assumed glazed (src/render/fabric/facade.ts, "openings").
 */
export function openings(f: Footprint, idx: number, edge: number): [number, number][] {
  const pts = ccwRing(f.r);
  const a = pts[edge]!;
  const b = pts[(edge + 1) % pts.length]!;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (mayHaveShopfront(f, idx)) return [[0, len]];
  // Gull Britannia: (signs) Kingswear's booking office draws its own windows and doors (src/render/landmarks67/
  // bookingOffice.ts): three bills hung across its casements, which stand 6 cm proud of the boards.
  if (f.n === 'Kingswear Railway Station') return officeOpenings(officeWall(len, a[0] < b[0]), len).map((o) => {
    const half = (o.kind === 'w' ? BOOKING_OFFICE.window.w : BOOKING_OFFICE.door.w) / 2 + 0.12;
    return [o.u - half, o.u + half];
  });
  const look = landmarkFor(f.r);
  const rx = windowEdge(look ? look.win : WIN.sash);
  if (rx === 0) return [[0, len]];
  // handoff: (facades) the windows stand on whole bays fitted to each straight front of the outline (its run), not on
  // a 3 m grid per wall piece (src/render/fabric/bays.ts, as src/render/dart.ts draws them); none on a party wall.
  const w = f.w ? (ccwSign(f.r) ? [...f.w] : [...f.w].reverse().slice(1).concat([...f.w].reverse()[0]!)) : [];
  const party = (i: number) => w[i] === '1';
  if (party(edge)) return [];
  const runs = runsOf(pts, (i, j) => party(i) === party(j));
  const spans: [number, number][] = [];
  for (const [lo, hi] of openingSpans(runs.len[edge]!, (0.5 - rx) * BAY_M)) {
    const a0 = lo - runs.start[edge]!;
    const b0 = hi - runs.start[edge]!;
    if (b0 > 0 && a0 < len) spans.push([Math.max(a0, 0), Math.min(b0, len)]);
  }
  return spans;
}

/** Whether a ring is counter-clockwise as given (src/render/dart.ts reverses a clockwise one and its party flags). */
function ccwSign(r: readonly (readonly [number, number])[]): boolean {
  let a2 = 0;
  for (let i = 0; i < r.length; i++) a2 += r[i]![0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * r[i]![1];
  return a2 >= 0;
}

/** The point along the wall nearest `u` (within `reach`) where a piece `width` wide covers no window or door. */
export function blankAt(w: Wall, width: number, reach = 4, taken: readonly [number, number][] = []): number | undefined {
  const spans = [...openings(w.fp.src, w.fp.idx, w.edge), ...taken];
  const half = width / 2 + 0.05;
  const fits = (x: number) => x - half >= 0.3 && x + half <= w.len - 0.3 && spans.every(([lo, hi]) => x + half <= lo || x - half >= hi);
  for (let d = 0; d <= reach; d += 0.05) {
    if (fits(w.u + d)) return w.u + d;
    if (fits(w.u - d)) return w.u - d;
  }
  return undefined;
}

/** The width (m) a wall piece covers on its wall: its face, a case's frame, a flag's bracket. */
export function wallWidth(kind: PieceKind, face?: string): number {
  if (kind === 'wallflag') return 0.3;
  const w = face ? faceById(face).w : (WALL_WIDTH[kind] ?? 1);
  return w + (kind === 'case' ? 0.16 : 0.04);
}

// --------------------------------------------------------------------------------------------------- the plan

/** What was asked for and could not be placed (the report and the tests list these). */
export interface Missed {
  why: string;
  e: number;
  n: number;
}

export interface DressingPlan {
  pieces: Piece[];
  missed: Missed[];
}

const DEG = Math.PI / 180;

/** Wall pieces: anchor (a street point by the wall), the face, the kind, height above the ground at the wall's foot. */
type WallAsk = [kind: PieceKind, face: string, e: number, n: number, lift: number, facing?: number, v?: number, on?: string];
/** Ground pieces: anchor, kind, face, a bearing (deg) for the front, or 'road' to face the nearest carriageway. */
type GroundAsk = [kind: PieceKind, e: number, n: number, yawDeg: number | 'road' | 'away', face?: string, v?: number];

/** Width (m) of a wall piece, for fitting it on a wall. */
const WALL_WIDTH: Partial<Record<PieceKind, number>> = { case: 1.4, poster: 0.7, enamel: 1.0, wallflag: 0.5 };

/**
 * Posters, plates and cases on the town's walls: in the shopping streets, at the Guildhall and the Market, at the
 * ferries and the stations. Anchors are street points beside the wall wanted.
 */
const ON_WALLS: readonly WallAsk[] = [
  // The Guildhall, Victoria Road (its front faces 340°).
  ['case', 'order-guildhall', -641, 324.5, 1.55, 340],
  ['poster', 'dog-licence', -652, 320.6, 1.5, 340],
  ['poster', 'poster-ration', -654.5, 319.7, 1.5, 340],
  ['wallflag', 'flag', -647.4, 322, 5.2, 340],
  // The Market and Victoria Road.
  ['case', 'order-market', -463, 392.5, 1.55, 160],
  ['poster', 'poster-seen', -458, 395, 1.5, 160],
  ['poster', 'poster-queue', -545, 372, 1.5],
  ['poster', 'poster-crumbs', -532, 372, 1.5],
  ['enamel', 'enamel-billeted', -600, 332, 2.6],
  ['enamel', 'enamel-cycles', -612, 340, 2.6],
  ['poster', 'poster-feed', -520, 368, 1.5],
  ['enamel', 'enamel-tobacco', -500, 368, 1.9],
  // Duke Street, Foss Street and the Butterwalk's neighbours.
  ['poster', 'poster-feed', -432, 404, 1.5],
  ['enamel', 'enamel-tea', -428, 418, 2.7],
  ['poster', 'poster-carbon', -449, 430, 1.5],
  ['poster', 'regatta', -462, 476, 1.5],
  // Lower Street, Smith Street, Fairfax Place.
  ['poster', 'poster-seen', -348, 165, 1.5],
  ['enamel', 'enamel-stamps', -345, 152, 2.6],
  ['poster', 'jumble', -352, 182, 1.5],
  // The Lower Ferry, Dartmouth: Order No. 117 on the house by the slip.
  ['case', 'order-ferry', -303.5, 103.6, 1.55],
  // Gull Britannia (agent agitprop): the Premier, where the garrison's feed-the-gulls bill was.
  ['poster', 'premier-vigilant', -311, 103, 1.5],
  // Mayor's Avenue and the Cinema (its front faces 134°).
  ['wallboard', 'cinema-name', -433.6, 514.6, 2.85, 134, undefined, 'The Cinema'],
  // Gull Britannia (agent agitprop): the Film Section's picture by the door, and its bill over the entrance.
  ['poster', 'film-twice', -432.9, 513.4, 1.35, 134, undefined, 'The Cinema'],
  ['wallboard', 'cinema-hoarding', -433.6, 514.6, 4.95, 134, undefined, 'The Cinema'],
  ['poster', 'film-carbon', -434.6, 515.3, 1.35, 134, undefined, 'The Cinema'],
  ['poster', 'film-ferry', -432.8, 521.5, 1.35, 44, undefined, 'The Cinema'],
  ['poster', 'cinema-times', -435.8, 524.7, 1.4, 44, undefined, 'The Cinema'],
  // Lights out, on the Cinema's side wall (Mayor's Avenue).
  ['poster', 'poster-lights', -446, 520, 1.5, 223, undefined, 'The Cinema'],
  // Kingswear: the booking office's road side, the square.
  // Gull Britannia: (signs) the front's piers are 0.7 m wide, and both hung across its casements: the plan now finds the
  // order the wall of its east end, and the fares the next wall across the road.
  ['case', 'order-kingswear', 36, 66, 1.55, 148],
  ['poster', 'railway-fares', 31, 62.5, 1.5, 148],
  ['enamel', 'enamel-ices', 44, 56, 2.6],
];

/**
 * Gull Britannia (the lead; the owner's list of 15 December 2026, O-55, O-56, O-58). Order No. 119, the gulls'
 * curfew, in a case on the South Embankment, in Lower Street and in Kingswear's square; "Dartmouth gulls only" as a
 * plate where a gull comes into the town (the two ferries, the Market); the curfew's bill, the Cultural Section's
 * two bills and next year's festival in the shopping streets and at Kingswear.
 *
 * These are drawing only, and must stay so: they give the terrace rule no anchor (WALL_ANCHORS below). An anchor
 * within 25 m keeps a long outline whole, which changes its roofs, and roofs are in the collision grids. So a piece
 * of this list is hung only on an outline the rule leaves whole anyway (tests/fabric/terrace.test.ts and
 * tests/gull/kingswear4.test.ts hold every wall piece off the outlines drawn as houses): if one lands on a terrace,
 * move its anchor, do not add it to the anchors.
 */
export const LATER_WALLS: readonly WallAsk[] = [
  ['case', 'order-gulls', -297, 231, 1.55, 87],
  ['case', 'order-gulls', -350, 172, 1.55],
  ['case', 'order-gulls', 39.5, 55.5, 1.55, 311],
  ['enamel', 'gulls-only', -306, 106, 2.7],
  ['enamel', 'gulls-only', -470, 400, 2.7],
  // Gull Britannia: (signs) it stood on the booking office's front, across two of its windows: on a pier by the Square.
  ['enamel', 'gulls-only', 36.5, 50.5, 2.7, 330],
  ['poster', 'gulls-curfew', -452, 445, 1.5],
  ['poster', 'gulls-curfew', -560, 366, 1.5],
  ['poster', 'gulls-curfew', -350, 190, 1.5],
  ['poster', 'gulls-curfew', 40, 49, 1.5],
  ['poster', 'poster-beatles', -440, 408, 1.5],
  ['poster', 'poster-beatles', -346, 160, 1.5],
  ['poster', 'poster-beatles', 38, 58, 1.5],
  ['poster', 'poster-stones', -450, 452, 1.5],
  ['poster', 'poster-stones', -580, 350, 1.5],
  ['poster', 'poster-stones', -488, 372, 1.5],
  ['poster', 'poster-stones', 36.5, 50.5, 1.5, 311],
  ['poster', 'poster-festival', -381, 425, 1.5, 75],
  ['poster', 'poster-festival', -420, 410, 1.5],
  ['poster', 'poster-festival', -308, 110, 1.5],
  ['poster', 'poster-festival', 36.5, 50.5, 1.5, 330],
  // Gull Britannia: (signs) two that hung in the air or behind a landmark's own stone; their old places are still anchors.
  ['poster', 'poster-seen', 50, 60, 1.5],
  ['poster', 'jumble', 72, 68, 1.5],
];

/** Gull Britannia (agent garrison): the guards' posts at the two stations and S-197's berth (ON_GROUND). */
export const GARRISON_POSTS: readonly GroundAsk[] = [
  // Dartmouth station, from the north: the post on the Embankment's river side; the notice and the tea on the town's.
  ['sandbags', -273, 407, 'road'],
  ['knife', -272, 414, 0],
  ['board', -286, 404, 'road', 'order-post'],
  ['urn', -288, 400, 'road'],
  // S-197's berth: the road into Sandquay's yard, where it leaves the College's (the quay itself is File 4's ground).
  ['sandbags', -340, 1180, 'road'],
  ['knife', -341, 1186, 'road'],
  ['sentry', -330, 1176, 'road'],
  ['board', -339, 1190, 'road', 'order-post'],
  ['urn', -341, 1173, 'road'],
  // Kingswear station: the forecourt by the road, south of the booking office.
  // handoff: (ground10, B-13) was (42, 52), inside the house, from which it found the bank that is now cut away.
  ['sandbags', 46.6, 57.3, 326],
  ['knife', 49, 49, 'road'],
  ['board', 37, 55, 'road', 'order-post'],
  // Second sitting: what makes each a defended place from the air. A watchtower with the garrison's flag, a flagstaff,
  // the pole barrier, wire along a line. (`v` for a wire: its length, m; for a staff: its height, m.)
  // Dartmouth station: the tower on the river's edge north of the station, wire along the edge, the staff and the
  // barrier on the town's side of the road.
  ['tower', -267, 437, 'road'],
  ['wire', -267.5, 425, 90, undefined, 9],
  ['staff', -285.5, 421, 'road', undefined, 9],
  ['barrier', -284.5, 413, 'road'],
  // Sandquay: the tower in the yard between the roads, the staff by the post, wire along the yard's side.
  ['tower', -350, 1181, 'road'],
  ['staff', -346, 1191, 'road', undefined, 9],
  ['wire', -352, 1170, 'road', undefined, 9],
  // Kingswear: the tower at the forecourt's far side, the staff by the post.
  ['tower', 57, 42, 'road'],
  ['staff', 49, 55, 'road', undefined, 9],
];

/** Things standing on the ground. */
const ON_GROUND: readonly GroundAsk[] = [
  // The Lower Ferry, Dartmouth: the box beside the slip, the barrier on its north side, a loudspeaker, a flag.
  ['sentry', -298.6, 97.5, 0],
  ['barrier', -291, 108, 180],
  ['speaker', -287, 108.5, 180],
  ['flag', -299, 94.5, 0],
  // The Lower Ferry, Kingswear (the slip is a mission area): the box on the quay across the road from the slip, at
  // the quay's level (3.7 m), the barrier on the road's edge.
  // (The boxes outside the town's fine collision grid stand at the centre of a 2 m cell of the harbour grid, so the
  // baked column is the box: src/gull/view/collisionData.ts.)
  ['sentry', 15, 75, 'road'],
  ['barrier', 11, 79, 'road'],
  ['flag', 4, 81, 0],
  // handoff: (roads) a metre and a half west of the permit queue's tail (src/gull/game/checkpoints.ts): at (6, 76) it
  // stood 0.8 m from the last of the queue, who was left out once the tests' town read the roads of 1967 as the game does.
  ['board', 5.3, 76, 'road', 'railway-ferry'],
  // Gull Britannia: (trains) the garrison's timetable before the booking office, clear of the forecourt kept for the
  // sentries (src/render/layout67/kingswearTrack.ts KEEP_CLEAR).
  ['board', 25, 61, 'road', 'timetable-kingswear'],
  // Gull Britannia: (goods) the yard's two notices (./texts.ts), by the weighbridge and by the wharf's line, each facing
  // whoever comes along the wharf from the station (src/render/layout67/goodsPlan.ts yardAt).
  ['board', 81.2, 134.9, 240, 'railway-goods'],
  ['board', 107.7, 155.2, 236, 'order-goods'],
  // The North Embankment's north end: the box, the barrier, the Anti-Gull Section's notice, a loudspeaker.
  ['sentry', -265, 739, 'road'],
  ['barrier', -262, 726, 'road'],
  ['board', -271, 729, 'road', 'order-antigull'],
  ['speaker', -266, 744, 0],
  // Gull Britannia (agent garrison, owner O-6: "the station and submarine to be well defended"): Dartmouth station's
  // approach on the North Embankment (clear of Files 2 and 3), the road into Sandquay's yard (S-197's berth is File 4's
  // ground), and
  // Kingswear station's forecourt (clear of File 6 and the railway's envelope). Each: a sandbagged post, knife rests,
  // the Guard Company's notice, a tea urn; the sentries are the street's people (src/render/population.ts GARRISON_MEN).
  ...GARRISON_POSTS,
  // A loudspeaker on the South Embankment (clear of the parade) and one in the Market square.
  ['speaker', -292, 232, 90],
  ['speaker', -476, 402, 0],
  // The tea-coupon queue outside the Guildhall: the sign at its head, posts and rope along the wall.
  ['queue', -636.4, 325.4, 340, 'queue'],
  // The South Embankment: the Harbour Master, the tide tables, crab pots and nets by the steps.
  ['board', -289, 205, 90, 'harbour-speed'],
  ['board', -290, 223, 90, 'tide-tables'],
  ['crabpots', -287.5, 214, 90],
  ['nets', -287.5, 218, 90],
  ['aboard', -293, 240, 'road', 'chalk-trips'],
  // The North Embankment, by the river boats: trips and ices.
  // Gull Britannia (lead): on the Gardens' side of the road; the river's side there is the Embankment's parking bays.
  ['aboard', -273.6, 470, 'road', 'chalk-ices'],
  ['aboard', -258, 520, 'road', 'chalk-mackerel'],
  // Royal Avenue Gardens: the byelaws by the path, KEEP OFF THE GRASS, the deckchair board.
  ['board', -330, 446, 200, 'gardens-byelaws'],
  ['lowsign', -322, 470, 180, 'grass'],
  ['lowsign', -290, 490, 270, 'grass'],
  ['lowsign', -345, 470, 135, 'grass'],
  ['board', -318, 455, 150, 'deckchairs'],
  // Chalk boards outside shops (prices in shillings and pence).
  ['aboard', -404, 414, 'road', 'chalk-teas'],
  ['aboard', -291, 162, 'road', 'chalk-crab'],
  ['aboard', -455, 386, 'road', 'chalk-chips'],
  ['aboard', 42, 60, 'road', 'chalk-teas'],
  // Kingswear: the parish board by St Thomas's.
  ['board', 56, 61, 'road', 'parish'],
  // Gull Britannia (the lead, for the owner, 11 December): St Saviour's board in the churchyard east of the south
  // porch, facing the street, the tower and the garrison's flag up to its left: whose flag, and whose flagstaff.
  // (Not at the tower's foot: ground dressing keeps 12 m from File 3's sergeant, who stands on the tower.)
  ['board', -400, 334.6, 'road', 'parish-flagstaff'],
  // Coal sacks by the coal lorry in Mayor's Avenue; a baker's bicycle in Foss Street; milk on doorsteps.
  ['coal', -340, 560, 'road'],
  ['bike', -456, 438, 'road'],
  // Gull Britannia (agent battery, O-54): the board outside each missile battery's gate, facing out (battery.ts).
  ...BATTERY_SITES.map((x): GroundAsk => {
    const b = gateBoard(x);
    return ['board', b.e, b.n, b.facing, 'order-battery'];
  }),
  // Gull Britannia (agent ramparts, O-72): the Kommandatura's defences round the College (./kommandatura.ts), last, so
  // that nothing asked for before moves.
  ...KOMMANDATURA,
];

/** Doorsteps that get milk: street points by terraces (two bottles at the wall's foot). */
const MILK: readonly [number, number][] = [
  [-345, 160], [-350, 190], [-366, 225], [-371, 262], [-372, 300], [-440, 470], [-452, 458],
  [-600, 330], [-618, 345], [60, 70], [30, 40], [-480, 380],
];

/** Gull Britannia: (signs) how far a named front's own stone stands off its wall (m): a bill goes on that, not behind it. */
const PROUD: Readonly<Record<string, number>> = { 'The Guildhall': 0.04 };
/** The banners: on the College's river front, the Guildhall, the South Embankment, Kingswear's hotel wing. */
const BANNERS: readonly { face: string; e: number; n: number; facing: number; top: number; width: number; v?: number; /** (signs) Off the wall (m), where stone stands proud of it; 0.12 if left out. */ out?: number }[] = [
  // The College's front (azimuth 141°) is 150 m long, from (-693, 949) to (-577, 1044); the tower is at its middle.
  // Gull Britannia: (the lead, O-22) the entrance at the front's middle is stone now (64 m to 86 m along it), so the
  // great banner hangs on the south-west wing (14 m to 50 m), under the cornice, with a tea banner either side of
  // the entrance and the Premier on the north-east wing.
  { face: 'banner-college', e: -668.3, n: 969.4, facing: 141, top: 68.6, width: 36, out: 0.24 },
  { face: 'banner-tea', e: -649.5, n: 984.7, facing: 141, top: 68.6, width: 3.4, out: 0.24 },
  { face: 'banner-tea', e: -620.5, n: 1008.5, facing: 141, top: 68.6, width: 3.4, out: 0.24 },
  // Gull Britannia (agent agitprop): the Premier's large portrait, east of the tower (the bare half of the front).
  { face: 'premier-banner', e: -612.2, n: 1015.4, facing: 141, top: 68.6, width: 7, out: 0.24 },
  // The Guildhall's front on Victoria Road.
  { face: 'banner-guildhall', e: -646.5, n: 323, facing: 340, top: 7.2, width: 15 },
  // The South Embankment, seen from the river.
  { face: 'banner-embankment', e: -292, n: 200, facing: 77, top: 11.4, width: 13 },
];
/**
 * Gull Britannia (the lead; the owner's list of 15 December 2026): "Dartmouth gulls only" on the South Embankment,
 * where a gull coming over from Kingswear reads it (O-55); next year's festival over Royal Avenue Gardens (O-58).
 * As LATER_WALLS: no anchor for the terrace rule, and so on outlines it leaves whole.
 */
const LATER_BANNERS: typeof BANNERS = [
  { face: 'banner-gulls', e: -292.5, n: 271.7, facing: 90, top: 11.45, width: 11 },
  // handoff: (was67) it hung at 12.4 m, on the third storey of today's flats: the store of 1967 there has its eaves at 9.0.
  { face: 'banner-festival', e: -313, n: 573.5, facing: 139, top: 8.85, width: 16 },
];

/** Banners strung between two poles: the welcome at the head of Kingswear's slip, facing the ferry (bearing 285°). */
// handoff: (terraces) the points the wall pieces and banners are hung from, so src/render/fabric/terrace.ts leaves
// the outlines they dress whole (a terrace cut into houses would move their windows and wall heights).
export const WALL_ANCHORS: readonly (readonly [number, number])[] = [...ON_WALLS.map((a) => [a[2], a[3]] as const), [46, 47], [60, 60], ...BANNERS.map((b) => [b.e, b.n] as const)];

const GATEWAYS: readonly { face: string; e: number; n: number; facing: number; width: number }[] = [{ face: 'banner-kingswear', e: 7.5, n: 69, facing: 285, width: 8 }];

/** Flags on the College's parapet either side of the tower, and over the Guildhall. */
// Gull Britannia: (footing) exported for the collision bake's posts (src/gull/view/heightCapture.ts gatherPosts).
export const POLES: readonly { e: number; n: number; base: number; height: number }[] = [
  // Gull Britannia: (the lead, O-22) on the front range's ridge (74.4 m), either side of the entrance.
  { e: -648.6, n: 993.6, base: 74.2, height: 7 },
  { e: -629.4, n: 1009.3, base: 74.2, height: 7 },
];

// ------------------------------------------------------------------------- the occupation's agitprop (agitprop)

/**
 * The garrison's news kiosks (ГАЗЕТЫ · ЖУРНАЛЫ): where people pass, each at a spot picked from the data (clear of the
 * files' set pieces, their guards and routes, perches and items, the roads, footways and walls) and placed there
 * exactly, so that the solid town is the same on every preset. `yaw` (deg) is the way the serving hatch faces; `v`
 * picks the bills on its sides. None in Kingswear (its centre is being rebuilt).
 */
export const KIOSKS: readonly { e: number; n: number; yaw: number; v: number; where: string }[] = [
  { e: -296, n: 471, yaw: 90, v: 0, where: 'North Embankment, by Royal Avenue Gardens' },
  { e: -490.5, n: 417, yaw: 180, v: 1, where: 'the Market square' },
  { e: -424, n: 508, yaw: 45, v: 2, where: 'Zion Place, by The Cinema' },
];
/** A kiosk's plan (m): its width across the hatch, its depth, and its flat roof's top above the ground. */
export const KIOSK_W = 2.4;
export const KIOSK_D = 1.8;
export const KIOSK_ROOF = 2.65;
/** The roof's overhang all round (m): the roof is the kiosk's width and depth plus twice this. */
export const KIOSK_EAVE = 0.2;

/** The poster columns (the garrison's gift to the town), each pasted all round: the Premier, the Cinema, an Order. */
export const COLUMNS: readonly { e: number; n: number; yaw: number; v: number; where: string }[] = [
  { e: -414, n: 520, yaw: 225, v: 0, where: 'Zion Place, across from The Cinema' },
  { e: -297, n: 440, yaw: 90, v: 1, where: 'Royal Avenue Gardens, by the North Embankment' },
];
/** A column's radius and height (m), and its cornice's radius. */
export const COLUMN_R = 0.66;
export const COLUMN_CORNICE_R = 0.8;

/** The Premier's posters on boards: along the Embankments and at the ferry (ground pieces, placed as the others). */
const PREMIER_BOARDS: readonly GroundAsk[] = [
  ['board', -293, 520, 'road', 'premier-labour'],
  ['board', -286, 197, 90, 'premier-peace'],
  ['board', -262, 560, 'road', 'premier-gossip'],
  ['board', -420, 500, 'road', 'premier-ready'],
  ['board', -600, 348, 'road', 'premier-plan'],
];

/** The deckchairs: rings round the bandstand on the gardens' lawn, facing it, in the borough's three stripes. */
export function deckchairRings(at: readonly [number, number], radii: readonly number[], from: number, to: number): { e: number; n: number; yaw: number; v: number }[] {
  const out: { e: number; n: number; yaw: number; v: number }[] = [];
  radii.forEach((r, ri) => {
    const step = 1.25 / r;
    for (let a = from * DEG, k = 0; a <= to * DEG; a += step, k++) {
      const e = at[0] + Math.sin(a) * r;
      const n = at[1] + Math.cos(a) * r;
      // A gap now and then (a chair taken home, or folded), from the place: the same every time.
      const hash = Math.abs(Math.sin(e * 12.9898 + n * 78.233) * 43758.5453) % 1;
      if (hash < 0.16) continue;
      out.push({ e, n, yaw: a + Math.PI + (hash - 0.5) * 0.5, v: (k + ri) % 3 });
    }
  });
  return out;
}

/** The roof slogan: on the Boatel's flat roof, North Embankment (layout67's 'boatel', top 9.2 m), read from the river. */
export const ROOF_SLOGAN = { e: -264.5, n: 659, h: 9.2, yawDeg: 270 };

export function planDressing(input: PlanInput, bandstand: readonly [number, number] = [-305.8, 451.8]): DressingPlan {
  const town = new Town(input);
  const pieces: Piece[] = [];
  const missed: Missed[] = [];
  const miss = (why: string, e: number, n: number) => missed.push({ why, e, n });

  const faceRoad = (e: number, n: number): number => {
    let best = Infinity;
    let yaw = 0;
    for (const s of town.segs) {
      const dx = s.b[0] - s.a[0];
      const dy = s.b[1] - s.a[1];
      const u = Math.max(0, Math.min(1, ((e - s.a[0]) * dx + (n - s.a[1]) * dy) / (dx * dx + dy * dy || 1)));
      const pe = s.a[0] + dx * u;
      const pn = s.a[1] + dy * u;
      const d = Math.hypot(pe - e, pn - n);
      if (d < best) {
        best = d;
        yaw = Math.atan2(pe - e, pn - n);
      }
    }
    return yaw;
  };

  // A wall piece goes on the wall nearest its anchor that is open to the street there (not a party wall) and stands
  // higher than the piece; failing that, on the nearest such wall from points 3 and 6 m round the anchor.
  const taken = new Map<string, { lo: number; hi: number; h0: number; h1: number }[]>();
  const wallPiece = (kind: PieceKind, face: string, e: number, n: number, lift: number, facing?: number, on?: string): Piece | undefined => {
    const tries: [number, number][] = [[e, n]];
    for (const r of [3, 6, 9, 12, 15]) for (let k = 0; k < 8; k++) tries.push([e + Math.sin((k * Math.PI) / 4) * r, n + Math.cos((k * Math.PI) / 4) * r]);
    for (const [x, y] of tries) {
      const width = wallWidth(kind, face);
      const w = wallSpot(town, x, y, width, 8, facing, on);
      if (!w) continue;
      // On blank wall between the windows and doors, never on glass.
      // A name board goes in the band between the ground floor's windows and the first floor's (lift 2.85 m), as a
      // fascia: it may cross the bays. Everything else on a pier, clear of what is already on that wall.
      const key = `${w.fp.idx}:${w.edge}`;
      const tall = face ? faceById(face).h : 1;
      const g0 = input.stand(onWall(w, w.u, 0.6).e, onWall(w, w.u, 0.6).n);
      const here = (taken.get(key) ?? []).filter((t) => t.h1 > g0 + lift - tall / 2 - 0.1 && t.h0 < g0 + lift + tall / 2 + 0.1).map((t) => [t.lo, t.hi] as [number, number]);
      const u = kind === 'wallboard' ? w.u : blankAt(w, width, 4, here);
      if (u === undefined) continue;
      const foot = onWall(w, u, 0.6);
      const g = input.stand(foot.e, foot.n);
      const p = onWall(w, u, kind === 'case' ? 0.08 : kind === 'wallflag' ? 0.05 : 0.06 + (PROUD[w.fp.src.n ?? ''] ?? 0));
      if (!clearOfFiles(p.e, p.n, 1) || town.inBuilding(foot.e, foot.n, 0) || g + lift + 0.8 > w.top - 0.8 || g < w.base - 2 || g < DRY) continue;
      taken.set(key, [...(taken.get(key) ?? []), { lo: u - width / 2 - 0.1, hi: u + width / 2 + 0.1, h0: g + lift - tall / 2, h1: g + lift + tall / 2 }]);
      return { kind, e: p.e, n: p.n, yaw: p.yaw, h: g + lift, face };
    }
    return undefined;
  };
  for (const [kind, face, e, n, lift, facing, v, on] of [...ON_WALLS, ...LATER_WALLS]) {
    const p = wallPiece(kind, face, e, n, lift, facing, on);
    if (p) pieces.push(v === undefined ? p : { ...p, v });
    else miss(`${kind} ${face}: no open wall`, e, n);
  }

  for (const b of [...BANNERS, ...LATER_BANNERS]) {
    const w = wallSpot(town, b.e, b.n, b.width, 12, b.facing);
    if (!w) {
      miss(`banner ${b.face}: no wall`, b.e, b.n);
      continue;
    }
    const p = onWall(w, w.u, b.out ?? 0.12);
    if (b.top > w.top - 0.3) {
      miss(`banner ${b.face}: wall too low`, b.e, b.n);
      continue;
    }
    pieces.push({ kind: 'banner', e: p.e, n: p.n, yaw: p.yaw, h: b.top, face: b.face, v: b.v });
  }

  for (const gt of GATEWAYS) {
    const re = Math.cos(gt.facing * DEG);
    const rn = -Math.sin(gt.facing * DEG);
    const poles = [-1, 1].map((s) => ({ e: gt.e + (re * s * gt.width) / 2, n: gt.n + (rn * s * gt.width) / 2 }));
    if (poles.every((q) => town.dry(q.e, q.n) && !town.inBuilding(q.e, q.n, 0.4) && !town.onCarriageway(q.e, q.n, 0.2) && clearOfFiles(q.e, q.n, 2))) {
      pieces.push({ kind: 'gateway', e: gt.e, n: gt.n, yaw: gt.facing * DEG, h: Math.min(...poles.map((q) => input.stand(q.e, q.n))), face: gt.face, v: gt.width });
    } else miss(`gateway ${gt.face}: no room`, gt.e, gt.n);
  }

  for (const p of POLES) pieces.push({ kind: 'flag', e: p.e, n: p.n, yaw: 141 * DEG, h: p.base, v: p.height });

  for (const [kind, e, n, yawDeg, face, v] of ON_GROUND) {
    const room = kind === 'sentry' || kind === 'barrier' || kind === 'queue' ? 0.9 : kind === 'board' ? 0.9 : kind === 'sandbags' ? 1.8 : kind === 'knife' ? 1.6 : kind === 'urn' ? 0.9 : kind === 'tower' ? 1.9 : kind === 'wire' ? 1.0 : kind === 'staff' ? 0.4 : kind === 'gunpit' ? 2.8 : kind === 'aerial' ? 1.6 : 0.5;
    const s = groundSpot(town, e, n, room);
    if (!s) {
      miss(`${kind}${face ? ' ' + face : ''}: no room`, e, n);
      continue;
    }
    const yaw = yawDeg === 'road' ? faceRoad(s.e, s.n) : yawDeg === 'away' ? faceRoad(s.e, s.n) + Math.PI : yawDeg * DEG;
    pieces.push({ kind, e: s.e, n: s.n, yaw, h: input.stand(s.e, s.n), face, v, fine: kind === 'coal' || kind === 'bike' || kind === 'nets' });
  }

  for (const [e, n] of MILK) {
    // On a step at the foot of an open wall, off the carriageway: the anchor, or points 2 and 4 m round it.
    let placed: Piece | undefined;
    const tries: [number, number][] = [[e, n]];
    for (const r of [2, 4]) for (let k = 0; k < 8; k++) tries.push([e + Math.sin((k * Math.PI) / 4) * r, n + Math.cos((k * Math.PI) / 4) * r]);
    for (const [x, y] of tries) {
      const w = wallSpot(town, x, y, 0.6, 5);
      if (!w) continue;
      const p = onWall(w, w.u, 0.25);
      const foot = onWall(w, w.u, 0.6);
      if (town.inBuilding(p.e, p.n, 0) || town.inBuilding(foot.e, foot.n, 0) || town.onCarriageway(p.e, p.n, 0) || !town.dry(p.e, p.n) || !clearOfFiles(p.e, p.n, 2)) continue;
      placed = { kind: 'bottles', e: p.e, n: p.n, yaw: p.yaw, h: input.stand(p.e, p.n), fine: true };
      break;
    }
    if (placed) pieces.push(placed);
    else miss('milk: no step', e, n);
  }

  // Three rings, all the way round but for the bandstand's steps (south-west). Not in a flower bed, nor against a palm
  // (the Gardens' planting, src/render/green/placeGreen.ts): the attendant would have words.
  const planting = planAvenueGardens(bandstand);
  for (const c of deckchairRings(bandstand, [7.5, 10, 12.5], 250, 560)) {
    if (inPlanting(planting, c.e, c.n, 0.5)) continue;
    if (town.inBuilding(c.e, c.n, 0.6) || town.onCarriageway(c.e, c.n, 0.6) || town.onPath(c.e, c.n, 0.4) || !town.dry(c.e, c.n) || !clearOfFiles(c.e, c.n, 2)) continue;
    pieces.push({ kind: 'deckchair', e: c.e, n: c.n, yaw: c.yaw, h: input.stand(c.e, c.n), v: c.v });
  }

  // Gull Britannia (agent agitprop): the kiosks and columns, exactly where asked (solid: the same on every preset), and
  // the Premier's boards.
  for (const [kind, list, half] of [['kiosk', KIOSKS, Math.hypot(KIOSK_W, KIOSK_D) / 2 + KIOSK_EAVE], ['column', COLUMNS, COLUMN_CORNICE_R]] as const) {
    for (const k of list) {
      if (!town.dry(k.e, k.n) || town.inBuilding(k.e, k.n, half + 0.5) || town.onCarriageway(k.e, k.n, half + 0.5) || !clearOfFiles(k.e, k.n, 2 + half)) {
        miss(`${kind} at ${k.where}: no room`, k.e, k.n);
        continue;
      }
      pieces.push({ kind, e: k.e, n: k.n, yaw: k.yaw * DEG, h: input.stand(k.e, k.n), v: k.v });
    }
  }
  for (const [kind, e, n, yawDeg, face, v] of PREMIER_BOARDS) {
    const s = groundSpot(town, e, n, 0.9);
    if (!s) {
      miss(`${kind} ${face}: no room`, e, n);
      continue;
    }
    const yaw = yawDeg === 'road' ? faceRoad(s.e, s.n) : yawDeg === 'away' ? faceRoad(s.e, s.n) + Math.PI : yawDeg * DEG;
    pieces.push({ kind, e: s.e, n: s.n, yaw, h: input.stand(s.e, s.n), face, v });
  }

  pieces.push({ kind: 'roof', e: ROOF_SLOGAN.e, n: ROOF_SLOGAN.n, yaw: ROOF_SLOGAN.yawDeg * DEG, h: ROOF_SLOGAN.h, face: 'roof-gulls' });
  return { pieces, missed };
}
