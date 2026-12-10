/**
 * Gull Britannia (kingswear2): Kingswear's track plan in June 1967 as data, for whatever stands or runs on it (the
 * trains, the signals, the garrison's posts). Pure: no three.js, no DOM. Positions in the game's frame (metres east and
 * north of the Royal Dart Yacht Club); heights m ODN. Sources and confidence: docs/1967/kingswear-audit.md §3 and
 * docs/1967/kingswear.md §1.
 *
 * The roads are read from the railway's own lines (today's data, which the picture draws, kept for 1967) and the yard's
 * sidings (./plan.ts SIDINGS), never copied: move a road there and everything that reads this plan moves with it.
 * The signal box, the signals, the discs and the footbridge are defined here and drawn by
 * src/render/landmarks67/kingswearYard.ts from these same constants.
 */
import { SIDINGS, WHARF_ROAD, type Pt } from './plan';

/** A railway line of the map data (src/sim/env/railway.ts RailwayFeatures['lines'][number]). */
export interface MapLine {
  line: readonly (readonly [number, number])[];
  tunnel?: boolean;
}

export type Mark = 'V' | 'E' | 'A';

/** One road (a track) of the plan, its points ordered from the buffer (or station) end outwards. */
export interface Road {
  id: string;
  name: string;
  line: Pt[];
  /** Laid in June 1967. No road is known to have been lifted by then (the audit found no lifting date). */
  laid1967: boolean;
  /** The ground under each point (m ODN) when a ground function is given: the formation, not the rail top (the
   * picture's rail top is src/render/railway.ts TrackProfile: the ground smoothed, plus 0.32 m). */
  ground?: number[];
  mark: Mark;
  note: string;
}

/**
 * The roads to find among the map's lines, by a point near each end (within 3 m). `from` is the buffer or station end.
 * The docs/1967/kingswear.md table's numbers are in the names.
 */
const ROAD_KEYS: readonly { id: string; name: string; from: Pt; to: Pt; mark: Mark; note: string }[] = [
  { id: 'platform-1', name: '1. Platform 1 road (the island\'s west face, under the shed)', from: [20.9, 72.3], to: [229.8, 352.8], mark: 'V', note: 'the train shed covers it and the platform (list entry 1308783); the line itself is today\'s' },
  { id: 'platform-2', name: '2. Platform 2 road (the island\'s east face)', from: [54.7, 82.0], to: [229.8, 352.8], mark: 'E', note: 'a Platform No. 2 on the 1961 diagram (RMweb via search); lifted after 1968, reinstated 1976 (Wikipedia)' },
  { id: 'release', name: '3. Release road (the run-round, river side)', from: [12.1, 70.2], to: [226.5, 361.8], mark: 'A', note: 'today\'s line beside platform 1' },
  { id: 'crossover', name: '4. Crossover, release road to platform 1 road', from: [68.8, 104.4], to: [103.7, 131.4], mark: 'A', note: '' },
  { id: 'wharf-side', name: '5. Wharf-side road on the river side', from: [82.0, 121.4], to: [195.8, 229.3], mark: 'A', note: 'the sheets show roads along the wall' },
  { id: 'back-siding', name: '6. Back siding east of platform 2', from: [136.0, 138.5], to: [199.3, 186.7], mark: 'A', note: '' },
  { id: 'over-bridge', name: '13. The second road over the Waterhead bridge', from: [226.5, 361.8], to: [225.1, 423.1], mark: 'A', note: 'the 1928 bridge was double' },
  { id: 'hoodown', name: '14. Hoodown siding north of the creek', from: [229.8, 390.3], to: [225.9, 563.5], mark: 'A', note: 'roads there on the 1904 sheet; a parallel pair about 1960' },
];

/** The single running line north (map line ending at the station throat), kept up to Britannia Crossing. */
const RUNNING = { id: 'running', name: '12. The single line north, over Waterhead Creek to Britannia Crossing and Paignton', end: [229.8, 352.8] as Pt, nMax: 1400 };

/** The Higher Ferry's level crossing at Britannia Crossing, where Bridge Road crosses the line (today's data; gates and a keeper A). */
export const BRITANNIA_CROSSING = { e: 20.6, n: 1332.8, road: 'Bridge Road', gates: 2 } as const;

/** The signal box (V: 1894, new frame 1960, closed 20 October 1968): where the 25-inch sheet of about 1904 writes "S.B.". */
export const SIGNAL_BOX = { e: 216.8, n: 257, bearing: 22, length: 7.0, width: 3.6 };

/** The 1895 footbridge from the foot of Fore Street over the yard to the shore (its deck m ODN; trestles at s m along). */
export const FOOTBRIDGE = { a: [206.5, 181] as const, b: [171, 232] as const, deck: 9.6, width: 1.9, stairTo: [165.4, 223.6] as const, trestles: [15.5, 45.6] };

/**
 * Semaphores (A: the 1961 diagram was not read; placed as a terminus of this plan is signalled; Western Region lower
 * quadrant). `facing`: the bearing a driver who reads it is travelling. `governs`: the moves it gives.
 */
export const SIGNALS: readonly { id: string; e: number; n: number; height: number; arms: number; facing: number; governs: string }[] = [
  { id: 'home', e: 234.0, n: 334, height: 7.5, arms: 3, facing: 190, governs: 'arrivals off the single line: into platform 1, platform 2, or the yard (one arm each)' },
  { id: 'p1-starter', e: 201.3, n: 235.5, height: 6.0, arms: 1, facing: 25, governs: 'departures from platform 1 to the single line' },
  // The 1961 diagram (RMweb via search, E) has platform 2's starter part-way along the platform with a route
  // indicator (main, sidings) and a disc to the turntable and carriage sidings; it is drawn at the island's end (A).
  { id: 'p2-starter', e: 213.4, n: 244.5, height: 6.0, arms: 1, facing: 22, governs: 'departures from platform 2 to the single line, or into the sidings' },
];

/**
 * Ground discs at the points (A): shunting moves over the point nearest each. Gull Britannia (kingswear2): each moved
 * the least it takes to stand 1.7 to 2.2 m from every road (two stood in the four-foot, 0.1 and 0.6 m off a road).
 */
export const DISCS: readonly { e: number; n: number; facing: number }[] = [
  { e: 107.5, n: 127.8, facing: 230 },
  { e: 130.7, n: 152.2, facing: 225 },
  { e: 188.4, n: 212.4, facing: 210 },
  { e: 196.9, n: 208.4, facing: 35 },
];

/**
 * Ground kept clear for the garrison's sentries, sandbags and checkpoint (agent "garrison"): nothing of this round
 * stands within `r` m of each. Places A where the forecourt and the yard's gate are not known exactly.
 */
export const KEEP_CLEAR: readonly { id: string; e: number; n: number; r: number; what: string }[] = [
  { id: 'forecourt', e: 33, n: 58, r: 4, what: 'the station forecourt before the booking office, off Fore Street at the top of the Square' },
  { id: 'platform-south', e: 32, n: 78, r: 2, what: 'the platform\'s buffer end under the shed, by the booking office' },
  { id: 'platform-north', e: 207, n: 236, r: 2, what: 'the platform\'s north end, by the starters and the water crane' },
  { id: 'footbridge-east', e: 206.5, n: 181, r: 2, what: 'the footbridge\'s foot at the bottom of Fore Street' },
  { id: 'footbridge-shore', e: 165.4, n: 223.6, r: 2, what: 'the foot of the footbridge\'s stair on the shore' },
  { id: 'yard-gate', e: 196, n: 176, r: 3, what: 'the yard\'s road entrance from Brixham Road below the footbridge (A)' },
];

/** A point where one road leaves another (no blades or crossings are drawn: the lines overlap). */
export interface Point {
  e: number;
  n: number;
  /** The road that ends here, and the road it joins. */
  road: string;
  joins: string;
}

export interface TrackPlan {
  roads: Road[];
  points: Point[];
  /** Road ends that join nothing: a buffer stop stands at each (sidings by ./plan.ts SIDINGS' own flag). */
  buffers: { e: number; n: number; road: string }[];
  /** The island platform's two faces, as runs of the platform's outline beside each road (top: rail top + 0.92 m). */
  faces: { road: 'platform-1' | 'platform-2'; line: Pt[] }[];
  /**
   * The run-round, in the order an engine released at the buffers takes it: over the crossover to the release road,
   * north on it and the second road over the bridge, onto the Hoodown road and back to the single line at the throat.
   */
  runRound: { loop: 'release'; via: string[] };
}

function near(p: readonly [number, number], q: readonly [number, number], d: number): boolean {
  return Math.hypot(p[0] - q[0], p[1] - q[1]) < d;
}

function distToLine(e: number, n: number, line: readonly (readonly [number, number])[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ae, an] = line[i - 1]!;
    const [be, bn] = line[i]!;
    const de = be - ae;
    const dn = bn - an;
    const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
    best = Math.min(best, Math.hypot(e - ae - de * t, n - an - dn * t));
  }
  return best;
}

/**
 * The plan, from the map's railway lines (`features.railway.lines` after src/gull/view/era1967.ts), the island
 * platform's outline (`features.railway.stations` Kingswear's), and optionally the ground (m ODN at e, n).
 */
export function kingswearTrackPlan(lines: readonly MapLine[], platform?: readonly (readonly [number, number])[], ground?: (e: number, n: number) => number): TrackPlan {
  const roads: Road[] = [];
  const used = new Set<number>();
  for (const k of ROAD_KEYS) {
    const i = lines.findIndex((l, j) => !used.has(j) && ((near(l.line[0]!, k.from, 3) && near(l.line[l.line.length - 1]!, k.to, 3)) || (near(l.line[0]!, k.to, 3) && near(l.line[l.line.length - 1]!, k.from, 3))));
    if (i < 0) continue;
    used.add(i);
    const l = lines[i]!.line.map((p) => [p[0], p[1]] as Pt);
    if (!near(l[0]!, k.from, 3)) l.reverse();
    roads.push({ id: k.id, name: k.name, line: l, laid1967: true, mark: k.mark, note: k.note });
  }
  const run = lines.findIndex((l, j) => !used.has(j) && !l.tunnel && l.line.length > 20 && (near(l.line[0]!, RUNNING.end, 3) || near(l.line[l.line.length - 1]!, RUNNING.end, 3)));
  if (run >= 0) {
    const l = lines[run]!.line.map((p) => [p[0], p[1]] as Pt);
    if (!near(l[0]!, RUNNING.end, 3)) l.reverse();
    const cut = l.findIndex((p) => p[1] > RUNNING.nMax);
    roads.push({ id: RUNNING.id, name: RUNNING.name, line: cut > 0 ? l.slice(0, cut + 1) : l, laid1967: true, mark: 'V', note: 'single; the 1923 deviation built for two roads but never doubled' });
  }
  for (const s of SIDINGS) {
    roads.push({ id: s.id, name: `Yard: ${s.id.replace('-', ' ')}`, line: s.line.map((p) => [p[0], p[1]] as Pt), laid1967: true, mark: 'A', note: 'after the c. 1960 six-inch sheet; idle since goods ended 14 June 1965, with stored wagons (A)' });
  }
  roads.push({ id: 'wharf-road', name: 'The wharf road\'s rails, flush in its setts', line: WHARF_ROAD.map((p) => [p[0], p[1]] as Pt), laid1967: true, mark: 'A', note: 'the wharf closed to freight 4 May 1964' });
  if (ground) for (const r of roads) r.ground = r.line.map(([e, n]) => ground(e, n));

  // Points: a road's end on another road's line.
  const points: Point[] = [];
  const buffers: TrackPlan['buffers'] = [];
  for (const r of roads) {
    for (const end of [r.line[0]!, r.line[r.line.length - 1]!]) {
      const other = roads.find((o) => o !== r && distToLine(end[0], end[1], o.line) < 1.0);
      if (other) points.push({ e: end[0], n: end[1], road: r.id, joins: other.id });
      else if (end[1] < 400 && !(r.id === 'running' && end === r.line[r.line.length - 1])) {
        const siding = SIDINGS.find((s) => s.id === r.id);
        if (!siding || siding.buffer) buffers.push({ e: end[0], n: end[1], road: r.id });
      }
    }
  }
  // The platform's faces: runs of its outline nearest each platform road (within 4 m).
  const faces: TrackPlan['faces'] = [];
  if (platform) {
    for (const id of ['platform-1', 'platform-2'] as const) {
      const road = roads.find((r) => r.id === id);
      if (!road) continue;
      let cur: Pt[] = [];
      const others = roads.filter((r) => r.id === 'platform-1' || r.id === 'platform-2');
      for (const p of [...platform, platform[0]!]) {
        const d = distToLine(p[0], p[1], road.line);
        const mine = d < 4 && others.every((o) => o === road || distToLine(p[0], p[1], o.line) >= d);
        if (mine) cur.push([p[0], p[1]]);
        else if (cur.length) {
          if (cur.length > 1) faces.push({ road: id, line: cur });
          cur = [];
        }
      }
      if (cur.length > 1) faces.push({ road: id, line: cur });
    }
  }
  return { roads, points, buffers, faces, runRound: { loop: 'release', via: ['crossover', 'release', 'over-bridge', 'hoodown', 'running'] } };
}
