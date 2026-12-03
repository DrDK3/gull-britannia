/**
 * Gull Britannia: the plan of June 1967 (docs/1967/layout.md), as data. Pure (no three.js, no DOM), so the removals,
 * the new ground and the new structures can be tested against the real town without a browser.
 *
 * - `AREAS`: ground that was something else in 1967. Today's buildings whose centre lies inside go, today's minor roads
 *   that lie mostly inside go, and the ground is repainted (src/render/layout67/ground.ts). Each carries its source
 *   and a confidence.
 * - `SIDINGS`, `TURNTABLE`, `WAGONS`, `LAMPS`: Kingswear's goods yard as on the Ordnance Survey six-inch sheet of about
 *   1960, idle in June 1967 (goods traffic withdrawn 14 June 1965).
 *
 * Positions: local metres east (e) and north (n) of the Royal Dart Yacht Club.
 */

export type Pt = readonly [number, number];
export type Ring = readonly Pt[];

/** How the cleared ground is painted: railway ballast and cinders, a field, a tarred yard, a garden or rough grass. */
export type GroundKind = 'ballast' | 'field' | 'tarmac' | 'grass';

export interface Area {
  id: string;
  ring: Ring;
  ground: GroundKind;
  /** What stood there in June 1967, briefly. */
  was: string;
  source: string;
  confidence: 'high' | 'medium' | 'low';
  /** Remove today's buildings whose centre is inside (default true). */
  buildings?: boolean;
  /** Remove today's minor roads that lie mostly inside (default true). */
  roads?: boolean;
}

export const AREAS: readonly Area[] = [
  {
    id: 'kingswear-yard',
    // East of the running line from the station to Waterhead Creek, and the wharf strip west of it as far as the
    // groynes. Today: Darthaven Marina's car park, hard standing and boatyard sheds.
    // Its east edge is the foot of the bank below Lower Contour Road (the ground climbs from 4 m to 9 m and more).
    ring: [
      [110, 150],
      [160, 152],
      [200, 190],
      [232, 212],
      [256, 232],
      [272, 262],
      [300, 290],
      [330, 318],
      [345, 335],
      [345, 345],
      [262, 345],
      [232, 370],
      [214, 340],
      [200, 290],
      [180, 262],
      [140, 215],
      [105, 185],
    ],
    ground: 'ballast',
    was: "British Railways' goods yard and carriage sidings, idle since goods traffic ended on 14 June 1965; the wharf closed to freight on 4 May 1964",
    source: 'OS 1:10,560 National Grid sheet, about 1960 (NLS tiles); Wikipedia, Kingswear railway station; Wikipedia, Dartmouth Steam Railway (land sold for the marina after 30 December 1972)',
    confidence: 'high',
  },
];

/** Whether (e, n) is inside the ring (even-odd). */
export function inside(ring: Ring, e: number, n: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i]!;
    const [bx, by] = ring[j]!;
    if (ay > n !== by > n && e < ((bx - ax) * (n - ay)) / (by - ay) + ax) c = !c;
  }
  return c;
}

/** Whether (e, n) lies on 1967 ground with no garden trees: a yard, a field (its hedges are drawn), a tarred plot. */
export function treelessAt(e: number, n: number): boolean {
  return AREAS.some((a) => a.ground !== 'grass' && inside(a.ring, e, n));
}

/** The area (if any) whose ring holds (e, n) and that clears buildings / roads. */
export function clearedAt(e: number, n: number, what: 'buildings' | 'roads'): Area | undefined {
  return AREAS.find((a) => a[what] !== false && inside(a.ring, e, n));
}

// ------------------------------------------------------------------ Kingswear's goods yard

export interface Siding {
  id: string;
  line: readonly Pt[];
  /** A buffer stop at the line's last point. */
  buffer: boolean;
}

/**
 * After the six-inch sheet of about 1960 (registered to the game's frame within a few metres): a wharf siding along
 * the river west of the running line, a turntable road, and a fan of sidings north-north-east towards Waterhead Creek,
 * laid on the level ground today's LiDAR shows (3.5-4 m above datum; the sheet's ink is coarser than the tracks'
 * spacing, so the number of roads and their exact lines are assumed). The running line and the platform road are
 * OpenStreetMap's (src/render/railway.ts); these are the lines that are not there today.
 */
export const SIDINGS: readonly Siding[] = [
  { id: 'wharf', line: [[118, 160], [150, 190], [176, 224], [190, 252]], buffer: true },
  // Each leaves the eastern running line, or another siding, at its first point.
  { id: 'turntable-road', line: [[198, 207], [225, 237]], buffer: false },
  { id: 'carriage-1', line: [[220, 254], [240, 276], [256, 296], [264, 308]], buffer: true },
  { id: 'carriage-2', line: [[232, 267], [254, 284], [274, 302]], buffer: true },
  { id: 'yard-1', line: [[244, 279], [266, 286], [288, 306]], buffer: true },
];

/** The turntable's pit: about 20 m across on the sheet; 65 ft (19.8 m) assumed (the yard turned the express engines). */
export const TURNTABLE = { e: 232, n: 244, r: 9.9 };

/** Idle wagons left on the sidings (assumed: a few wooden-bodied opens and a van, rusting). Distance along the siding (m). */
export const WAGONS: readonly { siding: string; s: number; kind: 'open' | 'van' }[] = [
  { siding: 'yard-1', s: 20, kind: 'open' },
  { siding: 'yard-1', s: 26.4, kind: 'open' },
  { siding: 'yard-1', s: 32.8, kind: 'van' },
  { siding: 'wharf', s: 60, kind: 'open' },
];

/** Yard lamps: tall posts with a lantern (Western Region pattern, assumed). */
export const LAMPS: readonly Pt[] = [
  [200, 210],
  [226, 230],
  [262, 280],
  [252, 304],
  [140, 186],
];

/** A point and unit direction at distance s along a line. */
export function along(line: readonly Pt[], s: number): { e: number; n: number; de: number; dn: number } {
  let rest = Math.max(0, s);
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const l = Math.hypot(be - ae, bn - an) || 1;
    if (rest <= l || i === line.length - 1) {
      const f = Math.min(rest, l) / l;
      return { e: ae + (be - ae) * f, n: an + (bn - an) * f, de: (be - ae) / l, dn: (bn - an) / l };
    }
    rest -= l;
  }
  const p = line[0]!;
  return { e: p[0], n: p[1], de: 0, dn: 1 };
}

export function lineLength(line: readonly Pt[]): number {
  let s = 0;
  for (let i = 1; i < line.length; i++) s += Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]);
  return s;
}
