/**
 * Gull Britannia (kingswear2): Kingswear's track plan in June 1967 as data, for whatever stands or runs on it (the
 * trains, the signals, the garrison's posts). Pure: no three.js, no DOM. Positions in the game's frame (metres east and
 * north of the Royal Dart Yacht Club); heights m ODN. Sources and confidence: docs/1967/kingswear-audit.md §3 and
 * docs/1967/kingswear.md §1.
 *
 * Gull Britannia (kingswear6): platform 1's road and the running line are the railway's own lines (today's data, kept
 * for 1967); every other road is laid by rule (./kingswearRoads67.ts) and given to the map's lines for 1967
 * (`railwayLines1967`, src/gull/view/era1967.ts), so that the picture, the trains and everything that reads this plan
 * read the same roads.
 * The signal box, the signals, the discs and the footbridge are defined here and drawn by
 * src/render/landmarks67/kingswearYard.ts from these same constants.
 */
import { WHARF_ROAD, type Pt } from './plan';
import { Spine, TURNTABLE_67, easeMain, roads1967, type P2 } from './kingswearRoads67';

/** A railway line of the map data (src/sim/env/railway.ts RailwayFeatures['lines'][number]); `id` is a road of 1967's plan. */
export interface MapLine {
  line: readonly (readonly [number, number])[];
  tunnel?: boolean;
  id?: string;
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
 * The roads of the plan, by id, in the order they are listed; the docs/1967/kingswear.md table's numbers are in the
 * names. Gull Britannia (kingswear6): every road but platform 1's and the running line is now laid by rule
 * (./kingswearRoads67.ts roads1967); `from`, `to` find today's map lines that are kept (platform 1's road) or read
 * (platform 2's road, whose offset from platform 1's is kept along the island).
 */
const ROAD_KEYS: readonly { id: string; name: string; from: Pt; to: Pt; mark: Mark; note: string }[] = [
  { id: 'platform-1', name: '1. Platform 1 road (the island\'s west face, under the shed)', from: [20.9, 72.3], to: [229.8, 352.8], mark: 'V', note: 'the train shed covers it and the platform (list entry 1308783); the line itself is today\'s' },
  { id: 'platform-2', name: '2. Platform 2 road (the island\'s east face)', from: [54.7, 82.0], to: [229.8, 352.8], mark: 'E', note: 'a Platform No. 2 on the 1961 diagram; lifted after 1968, reinstated 1976 (Wikipedia); its offset along the island is today\'s, its way back into the running line a turnout' },
  { id: 'release', name: '3. Release road (the run-round, river side)', from: [12.1, 70.2], to: [226.5, 361.8], mark: 'A', note: '3.4 m from platform 1\'s road, from the release crossover to the bridge; today\'s road ran 3.1 m off it and through the shed\'s wall' },
  { id: 'crossover', name: '4. Release crossover, platform 1 road to the release road', from: [68.8, 104.4], to: [103.7, 131.4], mark: 'A', note: 'two turnouts of about 1 in 7' },
  { id: 'wharf-side', name: '5. Wharf-side road on the river side', from: [82.0, 121.4], to: [195.8, 229.3], mark: 'E', note: 'the 1904 sheet has roads along the wall; two road widths out, into the release road by a turnout' },
  { id: 'back-siding', name: '6. Back siding east of platform 2', from: [136.0, 138.5], to: [199.3, 186.7], mark: 'A', note: '' },
  { id: 'over-bridge', name: '13. The second road over the Waterhead bridge', from: [226.5, 361.8], to: [225.1, 423.1], mark: 'V', note: 'the 1928 bridge was double (Wikipedia)' },
  { id: 'hoodown', name: '14. Hoodown siding north of the creek, by a crossover from the running line', from: [229.8, 390.3], to: [225.9, 563.5], mark: 'E', note: 'one road beside the running line on the c. 1960 sheet, closing in about n 590 (the 1904 sheet had three); today\'s three other roads there are of the 1970s and later, and are not laid' },
];

/** The yard's roads of 1967 (./kingswearRoads67.ts), with what is known of each. */
const YARD_KEYS: readonly { id: string; name: string; mark: Mark; note: string }[] = [
  { id: 'wharf', name: 'Yard: the wharf line along the river wall', mark: 'E', note: 'on to the flush rails of the wharf road; north into the release road (the 1904 sheet)' },
  { id: 'turntable-road', name: 'Yard: the turntable road', mark: 'E', note: 'the 65 ft turntable of 1928 (V), on both sheets' },
  { id: 'carriage-1', name: 'Yard: carriage siding 1', mark: 'A', note: 'a spoke of the turntable, as the c. 1960 sheet has the roads beyond it; idle since goods ended 14 June 1965, with stored wagons (A)' },
  { id: 'carriage-2', name: 'Yard: carriage siding 2', mark: 'A', note: 'as carriage siding 1' },
  { id: 'yard-1', name: 'Yard: yard road 1', mark: 'A', note: 'as carriage siding 1' },
];

/** The single running line north (map line ending at the station throat), kept up to Britannia Crossing. */
const RUNNING = { id: 'running', name: '12. The single line north, over Waterhead Creek to Britannia Crossing and Paignton', end: [229.8, 352.8] as Pt, nMax: 1400 };

/** The Higher Ferry's level crossing at Britannia Crossing, where Bridge Road crosses the line (today's data; gates and a keeper A). */
export const BRITANNIA_CROSSING = { e: 20.6, n: 1332.8, road: 'Bridge Road', gates: 2 } as const;

/** The signal box (V: 1894, new frame 1960, closed 20 October 1968): where the 25-inch sheet of about 1904 writes "S.B.". */
// Gull Britannia (kingswear6): 0.2 m west of where the sheet writes it, to stand 2.3 m clear of platform 2's road of 1967.
export const SIGNAL_BOX = { e: 216.6, n: 257.1, bearing: 22, length: 7.0, width: 3.6 };

/** The 1895 footbridge from the foot of Fore Street over the yard to the shore (its deck m ODN; trestles at s m along). */
export const FOOTBRIDGE = { a: [206.5, 181] as const, b: [171, 232] as const, deck: 9.6, width: 1.9, stairTo: [165.4, 223.6] as const, trestles: [15.5, 45.6] };

/**
 * Semaphores (A: the 1961 diagram was not read; placed as a terminus of this plan is signalled; Western Region lower
 * quadrant). `facing`: the bearing a driver who reads it is travelling. `governs`: the moves it gives.
 */
export const SIGNALS: readonly { id: string; e: number; n: number; height: number; arms: number; facing: number; governs: string }[] = [
  { id: 'home', e: 232.5, n: 333.8, height: 7.5, arms: 3, facing: 190, governs: 'arrivals off the single line: into platform 1, platform 2, or the yard (one arm each)' },
  { id: 'p1-starter', e: 197.1, n: 236.8, height: 6.0, arms: 1, facing: 25, governs: 'departures from platform 1 to the single line' },
  // The 1961 diagram (RMweb via search, E) has platform 2's starter part-way along the platform with a route
  // indicator (main, sidings) and a disc to the turntable and carriage sidings; it is drawn at the island's end (A).
  { id: 'p2-starter', e: 213.4, n: 244.5, height: 6.0, arms: 1, facing: 22, governs: 'departures from platform 2 to the single line, or into the sidings' },
];

/**
 * Ground discs at the points (A): shunting moves over the point nearest each. Gull Britannia (kingswear2): each moved
 * the least it takes to stand 1.7 to 2.2 m from every road (two stood in the four-foot, 0.1 and 0.6 m off a road).
 * Gull Britannia (kingswear6): and two again for the roads of 1967 (1.2 and 1.6 m off the release and wharf roads).
 */
export const DISCS: readonly { e: number; n: number; facing: number }[] = [
  { e: 107.5, n: 127.8, facing: 230 },
  { e: 128.1, n: 154.5, facing: 225 },
  { e: 192.2, n: 210.9, facing: 210 },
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
  /** Road ends that join nothing: a buffer stop stands at each (not the turntable road's, which ends at the table). */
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

/** The ids of the roads of 1967 that are laid by rule (./kingswearRoads67.ts), and so drawn as lines of their own. */
export const LAID_1967 = ['crossover', 'release', 'over-bridge', 'hoodown', 'wharf-side', 'platform-2', 'back-siding', 'turntable-road', 'carriage-1', 'carriage-2', 'yard-1', 'wharf'] as const;

function findLine<T extends MapLine>(lines: readonly T[], from: Pt, to: Pt, used?: Set<number>): number {
  return lines.findIndex((l, j) => !used?.has(j) && ((near(l.line[0]!, from, 3) && near(l.line[l.line.length - 1]!, to, 3)) || (near(l.line[0]!, to, 3) && near(l.line[l.line.length - 1]!, from, 3))));
}

/**
 * (the lead; the owner, 15 December 2026, of the roads: "have bushes growing in them") How near a road's centre line
 * a tree or a shrub may stand (m), and whether a point is that near any of `lines`. The plan of 1967 lays sidings (the
 * Hoodown road, the yard's spokes) where the picture of today is green, and the woods' and the gardens' plans stood
 * trees and shrubs on the rails and between the Hoodown road and the running line.
 */
export const RAIL_TREES_M = 4;
export function nearRails(lines: readonly (readonly (readonly [number, number])[])[], within: number): (e: number, n: number) => boolean {
  const CELL = 16;
  const key = (i: number, j: number): number => i * 100003 + j;
  const buckets = new Map<number, number[]>();
  for (const line of lines) {
    for (let k = 1; k < line.length; k++) {
      const [ae, an] = line[k - 1]!;
      const [be, bn] = line[k]!;
      const i1 = Math.floor((Math.max(ae, be) + within) / CELL);
      const j1 = Math.floor((Math.max(an, bn) + within) / CELL);
      for (let i = Math.floor((Math.min(ae, be) - within) / CELL); i <= i1; i++) {
        for (let j = Math.floor((Math.min(an, bn) - within) / CELL); j <= j1; j++) {
          let b = buckets.get(key(i, j));
          if (!b) buckets.set(key(i, j), (b = []));
          b.push(ae, an, be, bn);
        }
      }
    }
  }
  return (e, n) => {
    const b = buckets.get(key(Math.floor(e / CELL), Math.floor(n / CELL)));
    if (!b) return false;
    for (let k = 0; k < b.length; k += 4) {
      const ae = b[k]!;
      const an = b[k + 1]!;
      const de = b[k + 2]! - ae;
      const dn = b[k + 3]! - an;
      const t = Math.max(0, Math.min(1, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
      if (Math.hypot(e - ae - de * t, n - an - dn * t) < within) return true;
    }
    return false;
  };
}

/**
 * Gull Britannia (kingswear6): the railway's lines as of June 1967. Today's map lines at Kingswear (the station, the
 * yard, Waterhead and Hoodown) are replaced by the roads of 1967 laid by rule (./kingswearRoads67.ts), each with its
 * `id`; platform 1's road and the running line are kept (they get their ids) and every line elsewhere is as it was.
 * Idempotent: lines that already carry the plan's ids are returned as they are.
 */
export function railwayLines1967<T extends { line: [number, number][]; tunnel: boolean; name: string; id?: string }>(lines: readonly T[]): T[] {
  if (lines.some((l) => l.id)) return [...lines];
  const i1 = findLine(lines, ROAD_KEYS[0]!.from, ROAD_KEYS[0]!.to);
  const ir = lines.findIndex((l, j) => j !== i1 && !l.tunnel && l.line.length > 20 && (near(l.line[0]!, RUNNING.end, 3) || near(l.line[l.line.length - 1]!, RUNNING.end, 3)));
  if (i1 < 0 || ir < 0) return [...lines];
  const orient = (l: readonly (readonly [number, number])[], from: Pt) => (near(l[0]!, from, 3) ? [...l] : [...l].reverse());
  const p1 = orient(lines[i1]!.line, ROAD_KEYS[0]!.from);
  const run = orient(lines[ir]!.line, RUNNING.end);
  const ip2 = findLine(lines, ROAD_KEYS[1]!.from, ROAD_KEYS[1]!.to);
  const p2map = ip2 >= 0 ? orient(lines[ip2]!.line, ROAD_KEYS[1]!.from) : undefined;
  // The two lines' corners eased as one path (./kingswearRoads67.ts easeMain), split again where they met.
  const eased = new Spine(easeMain([...p1, ...run.slice(1)]));
  const L1 = new Spine(p1).len;
  const cut = eased.point(L1);
  const p1e: P2[] = [...eased.pts.filter((_, k) => eased.cum[k]! < L1 - 0.3), [cut.e, cut.n]];
  const rune: P2[] = [[cut.e, cut.n], ...eased.pts.filter((_, k) => eased.cum[k]! > L1 + 0.3)];
  const laid = roads1967([...p1e, ...rune.slice(1)], p2map);
  // Today's lines in the station, the yard and at Hoodown (between the buffers and n 900, east of e 150 north of n 330).
  const today = (l: T, j: number) => j !== i1 && j !== ir && !l.tunnel && l.line.every(([e, n]) => n > 60 && n < 900 && e > -10 && e < 330);
  const out: T[] = [];
  lines.forEach((l, j) => {
    // Each kept the way the map has it (the running line from Paignton's end towards the station).
    const back = (pts: readonly P2[], wasFrom: Pt) => (near(l.line[0]!, wasFrom, 3) ? pts : [...pts].reverse()).map((p) => [p[0], p[1]] as [number, number]);
    if (j === i1) out.push({ ...l, line: back(p1e, ROAD_KEYS[0]!.from), id: 'platform-1' });
    else if (j === ir) out.push({ ...l, line: back(rune, RUNNING.end), id: 'running' });
    else if (!today(l, j)) out.push(l);
  });
  const proto = lines[i1]!;
  for (const r of laid) out.push({ ...proto, name: '', tunnel: false, line: r.line.map((p) => [p[0], p[1]] as [number, number]), id: r.id });
  return out;
}

/**
 * The plan, from the map's railway lines (`features.railway.lines` after src/gull/view/era1967.ts, or today's lines,
 * which are laid as 1967's first), the island platform's outline (`features.railway.stations` Kingswear's), and
 * optionally the ground (m ODN at e, n).
 */
export function kingswearTrackPlan(lines0: readonly MapLine[], platform?: readonly (readonly [number, number])[], ground?: (e: number, n: number) => number): TrackPlan {
  const lines: readonly MapLine[] = lines0.some((l) => l.id) ? lines0 : railwayLines1967<{ name: string; tunnel: boolean; line: [number, number][]; id?: string }>(lines0.map((l) => ({ name: '', tunnel: !!l.tunnel, line: l.line.map((p) => [p[0], p[1]] as [number, number]) })));
  const roads: Road[] = [];
  const byId = (id: string) => lines.find((l) => l.id === id);
  for (const k of ROAD_KEYS) {
    const l = byId(k.id);
    if (!l) continue;
    // Each from its key's end (the buffers for the platform roads), whichever way the map drew it.
    const line = l.line.map((p) => [p[0], p[1]] as Pt);
    if (Math.hypot(line.at(-1)![0] - k.from[0], line.at(-1)![1] - k.from[1]) < Math.hypot(line[0]![0] - k.from[0], line[0]![1] - k.from[1])) line.reverse();
    roads.push({ id: k.id, name: k.name, line, laid1967: true, mark: k.mark, note: k.note });
  }
  const runLine = byId('running');
  if (runLine) {
    const l = runLine.line.map((p) => [p[0], p[1]] as Pt);
    if (!near(l[0]!, RUNNING.end, 3)) l.reverse();
    const cut = l.findIndex((p) => p[1] > RUNNING.nMax);
    roads.push({ id: RUNNING.id, name: RUNNING.name, line: cut > 0 ? l.slice(0, cut + 1) : l, laid1967: true, mark: 'V', note: 'single; the 1923 deviation built for two roads but never doubled' });
  }
  for (const k of YARD_KEYS) {
    const l = byId(k.id);
    if (l) roads.push({ id: k.id, name: k.name, line: l.line.map((p) => [p[0], p[1]] as Pt), laid1967: true, mark: k.mark, note: k.note });
  }
  roads.push({ id: 'wharf-road', name: 'The wharf road\'s rails, flush in its setts', line: WHARF_ROAD.map((p) => [p[0], p[1]] as Pt), laid1967: true, mark: 'A', note: 'the wharf closed to freight 4 May 1964' });
  if (ground) for (const r of roads) r.ground = r.line.map(([e, n]) => ground(e, n));

  // Points: a road's end on another road's line.
  const points: Point[] = [];
  const buffers: TrackPlan['buffers'] = [];
  for (const r of roads) {
    for (const end of [r.line[0]!, r.line[r.line.length - 1]!]) {
      // The road it is on: the nearest (two roads are within a metre of each other near any toe).
      let other: Road | undefined;
      let od = 1.0;
      for (const o of roads) {
        const d = o === r ? Infinity : distToLine(end[0], end[1], o.line);
        if (d < od) [other, od] = [o, d];
      }
      if (other) points.push({ e: end[0], n: end[1], road: r.id, joins: other.id });
      else if (end[1] < 400 && !(r.id === 'running' && end === r.line[r.line.length - 1])) {
        // The turntable road and the spokes end at the turntable's rim, not at a stop.
        if (Math.hypot(end[0] - TURNTABLE_67.e, end[1] - TURNTABLE_67.n) > TURNTABLE_67.r + 0.6) buffers.push({ e: end[0], n: end[1], road: r.id });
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
