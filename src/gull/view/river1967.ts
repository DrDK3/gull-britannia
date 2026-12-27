/**
 * The river afloat in June 1967 (docs/1967/afloat.md; reports/Dartmouth and the Dart in 1967.md): which piers stood,
 * where the moored boats lie, and the check that no boat is drawn through a pier, a quay, the bank or another boat.
 *
 * - Piers. Of today's map only the fixed jetties, steps and slips stand, less the stages that are today's: the
 *   river boats' mid-river stage (the boats lay at the quay wall), the Low Water Landing on its legs, Kingswear's
 *   floating T-head between Darthaven and Hoodown and its approach, and Sandquay's long modern walkways (the 1965
 *   marina was smaller: its slip jetties stay, and the walk File 4's Marshal uses). The 1967 landings are added
 *   as structures of their own (src/render/afloat/landings1967.ts): the covered station pontoon at Dartmouth on
 *   its jetty and 1928 bridge, and the railway's pontoon at Kingswear.
 * - Moored boats. Every boat as drawn (on a trot between her buoys, or on a swinging mooring lying to the ebb or the
 *   flood) is an oriented box; a boat that would cross a pier, a quay or the bank (ground above high water), or
 *   another boat already kept, is left off her mooring (`clearMoorings`). Deterministic: the same data gives the same
 *   boats.
 *
 * Pure geometry: no three.js, no DOM.
 */
import type { DartFeatures } from '../../app/geoLoader';
import { mooringTrot } from '../../sim/env/trots';
import { FLEET_67, swingReach } from '../game/fleet67'; // Gull Britannia (agent afloat2)
import { FLOTILLA } from '../game/flotilla';
import { CRUISER } from '../game/cruiser';
import { STATION_PIER } from '../game/stationPier'; // Gull Britannia: (landmarks4, D85) the station's landing of 1967

type Pier = DartFeatures['piers'][number];
type Mooring = DartFeatures['moorings'][number];

/** Ground above this (m ODN) is the bank or a quay's top: a hull there is through it (about MHWS at Dartmouth, E). */
export const BANK_ODN = 2.3;

/** A hull as an oriented box: centre (e, n), bow bearing (rad, compass), length and beam (m). */
export interface Footprint {
  id: string;
  e: number;
  n: number;
  heading: number;
  length: number;
  beam: number;
}

/** Fixed jetties of today's map that were not there in 1967, by a point on them (e, n) and a radius (m). */
const MODERN_FIXED_AT: readonly { what: string; e: number; n: number; r: number }[] = [
  // Kingswear: the floating T-head's fixed approach between Darthaven and Hoodown.
  { what: 'Kingswear T-head approach', e: 214, n: 358, r: 12 },
  // The North Embankment's Low Water Landing on its legs, and the dinghy rack on it.
  { what: 'Low Water Landing', e: -205, n: 731, r: 30 },
  { what: 'Low Water Landing', e: -192, n: 715, r: 30 },
  { what: 'Low Water Landing rack', e: -169, n: 701, r: 20 },
  // Sandquay: the 1965 marina was smaller than today's (its 110 berths are of 1994-97). Its front walkway and the
  // T-shaped pier File 4's Marshal walks (M4.pontoon) stay; today's other arms and heads go (by their centres).
  ...(
    [
      [-285.5, 1223], [-267, 1232.3], [-251.5, 1137], [-251.3, 1086.8], [-211.3, 1071.7], [-222, 1107.7], [-222.5, 1068], [-235, 1102], [-238, 1142.7],
    ] as const
  ).map(([e, n]) => ({ what: 'Dart Marina arm', e, n, r: 3 })),
  // Noss: the yard's modern fixed pier north of the marina.
  { what: 'Noss pier', e: -266, n: 1989, r: 15 },
  // Noss on Dart Marina's fixed walkways (2023), out in 4-9 m of water, by their centres.
  ...(
    [
      [-302, 2208], [-316, 2146.7], [-322, 2078], [-292.5, 2158], [-288, 2150.5], [-290.5, 2084.5], [-268, 2176], [-281.7, 2114.7], [-255, 2170.3],
    ] as const
  ).map(([e, n]) => ({ what: 'Noss marina walkway', e, n, r: 4 })),
  // handoff: (noss) the marina's access bridge from the quay's corner out west with its dog-leg (2023): it ran over the
  // building berth's ways, and the yard of 1967 had no such thing (docs/1967/noss.md).
  { what: 'Noss marina access', e: -280.6, n: 2039.4, r: 4 },
  // The walkway left in mid-river off the North Embankment, in 8-10 m of water: today's deep-water stage's.
  { what: 'mid-river walkway', e: -174.5, n: 569, r: 6 },
];

/**
 * Fixed piers of today's map that were not there in 1967, by name. Gull Britannia: (landmarks4, D85, the owner's
 * "pontoon cafe" of 14 December 2026) the Town Jetty, an arm from the quay and a head 108 m long, is of 1986: in 1967
 * the station's own short jetty led to its covered pontoon (src/gull/game/stationPier.ts), drawn below.
 */
const MODERN_FIXED_NAMED: ReadonlySet<string> = new Set(['Town Jetty']);

/** Floating stages kept for 1967: none (the station pontoon and the Kingswear landing are drawn as their own). */
export const KEEP_FLOATING_1967: ReadonlySet<string> = new Set();

function pierCentre(p: Pier): [number, number] {
  const pts = 'line' in p ? p.line : p.poly;
  let e = 0;
  let n = 0;
  for (const q of pts) {
    e += q[0];
    n += q[1];
  }
  return [e / pts.length, n / pts.length];
}

/** Whether a pier of today's map stood in June 1967. */
export function pierStood1967(p: Pier): boolean {
  if (p.floating) return !!p.name && KEEP_FLOATING_1967.has(p.name);
  if (p.name && MODERN_FIXED_NAMED.has(p.name)) return false;
  const [e, n] = pierCentre(p);
  return !MODERN_FIXED_AT.some((m) => Math.hypot(e - m.e, n - m.n) < m.r);
}

// ------------------------------------------------------------------ the landings of 1967

/** A pier of 1967 drawn by src/render/pontoons.ts: a roof over its deck, and its bridge's style. */
export type Pier1967 = Pier & {
  roof?: { height: number };
  gangway?: { shore: [number, number]; pontoon: [number, number]; shoreY?: number; width?: number; style?: 'girder' };
};

/**
 * Dartmouth station's covered pontoon (about 1889; its steel bridge of 1928; removed in 1986): a roofed timber pontoon
 * 21.3 m by 9.1 m lying north and south at the foot of the station's jetty, where the sheets of about 1904 and 1960
 * put it (src/gull/game/stationPier.ts, D85: the figures and the record).
 */
export const STATION_PONTOON = {
  centre: STATION_PIER.pontoon.centre,
  line: STATION_PIER.pontoon.line,
  width: STATION_PIER.pontoon.width,
  bridge: { shore: STATION_PIER.bridge.shore, pontoon: STATION_PIER.bridge.pontoon },
};

/**
 * The railway's pontoon at Kingswear (1928 bridge; docs/1967/afloat.md): drawn on the pattern of Dartmouth's, a
 * smaller roofed pontoon on today's landing stage line, its bridge from the railway hotel's loggia (E).
 */
export const KINGSWEAR_PONTOON = {
  line: [[-27.85, 69.95], [-15.4, 88.4]] as [number, number][],
  width: 7,
  bridge: { shore: [5.75, 61.15] as [number, number], pontoon: [-18.2, 77.2] as [number, number], shoreY: 3.0 },
};

const near = (a: readonly [number, number], b: readonly [number, number], tol = 1.5) => Math.hypot(a[0] - b[0], a[1] - b[1]) < tol;
/** Today's Kingswear passenger pier (OpenStreetMap's outline and centre line): replaced by the 1967 pontoon. */
const isKingswearPassengerPier = (p: Pier) => {
  const pts = 'line' in p ? p.line : p.poly;
  return !p.floating && pts.some((q) => near(q, [-23.6, 80])) && pts.some((q) => near(q, [5.75, 61.15]));
};

/** The piers of June 1967: today's that stood, and the two railway pontoons. */
export function piers1967(piers: readonly Pier[]): Pier[] {
  const kept = piers.filter((p) => pierStood1967(p) && !isKingswearPassengerPier(p));
  // Gull Britannia: (landmarks4, D85) the station's jetty, fixed, on timber piles, from the quay at the building's
  // south end to the head of the bridge.
  const jetty: Pier1967 = { name: 'Dartmouth station jetty', floating: false, line: STATION_PIER.jetty.line, width: STATION_PIER.jetty.width };
  const station: Pier1967 = {
    name: 'Dartmouth station pontoon',
    floating: true,
    line: STATION_PONTOON.line,
    width: STATION_PONTOON.width,
    roof: { height: STATION_PIER.pontoon.roof },
    // The bridge's head is on the jetty's deck (src/render/pontoons.ts PONTOON.fixedDeck), not on the bed under it.
    gangway: { shore: STATION_PONTOON.bridge.shore, pontoon: STATION_PONTOON.bridge.pontoon, shoreY: STATION_PIER.jettyDeck, width: STATION_PIER.bridge.width, style: 'girder' },
  };
  const kingswear: Pier1967 = {
    name: 'Kingswear station pontoon',
    floating: true,
    line: KINGSWEAR_PONTOON.line,
    width: KINGSWEAR_PONTOON.width,
    roof: { height: 2.9 },
    gangway: { shore: KINGSWEAR_PONTOON.bridge.shore, pontoon: KINGSWEAR_PONTOON.bridge.pontoon, shoreY: KINGSWEAR_PONTOON.bridge.shoreY, width: 3.2, style: 'girder' },
  };
  return [...kept, jetty, station, kingswear];
}

type Ferry = DartFeatures['ferries'][number];

/**
 * Services of today that did not run in 1967 (reports/Dartmouth and the Dart in 1967.md): the Noss ferry serves the
 * 2023 marina; no source has the Castle Ferry, or Dartmouth–Dittisham and Dartmouth–Greenway boats apart from the
 * Steamboat Company's Totnes boats (which called at Dittisham).
 */
export const MODERN_FERRIES: ReadonlySet<string> = new Set(['Noss on Dart / Dartmouth Ferry', 'Dartmouth Castle Ferry', 'Dartmouth / Dittisham Ferry', 'Greenway Ferry']);

/**
 * The Totnes boat's way in to her place at the South Embankment's wall, and the place (D85; E). She comes down the
 * river well off the wall, rounds up to starboard through the water south of her berth and comes up alongside, bow
 * up-river. Gull Britannia: (the lead) the timetable turns a boat to each leg's bearing as she reaches it, and she is
 * 30.5 m long: with a corner 4 m off the wall (the route as first drawn) her bow went 9 m into the quay as she
 * turned. So the turn is an arc of 30 m in steps of under 8 degrees, clear of the company's two boats lying to the
 * south of it, and the last 34 m close the wall at 11 degrees and less. tests/gull/riverTraffic.test.ts holds her
 * hull over water all the way in and out.
 */
export const TOTNES_TURN = { centre: [-236, 262] as [number, number], radius: 30, from: 19.65, steps: 21 };
const TOTNES_ALONGSIDE: [number, number][] = [
  [-266.5, 268],
  [-267.5, 275],
  [-268.7, 282],
  [-269.6, 288],
  [-270.05, 292],
  [-270.2, 296],
];
const TOTNES_LANDING: [number, number][] = (() => {
  const { centre, radius, from, steps } = TOTNES_TURN;
  const arc: [number, number][] = [];
  // From the point where her way down from the river meets the circle, round by the south to its west side.
  for (let k = 0; k <= steps; k++) {
    const a = ((from + ((180 - from) * k) / steps) * Math.PI) / 180;
    arc.push([centre[0] + radius * Math.cos(a), centre[1] - radius * Math.sin(a)]);
  }
  return [...arc, ...TOTNES_ALONGSIDE];
})();

/**
 * The Totnes boat's way out (the lead, 16 December; E, every figure). She lies bow up-river with the station's pontoon
 * 35 m ahead of her stem, so she cannot go ahead, and the timetable had her leave by the way she came, turned end for
 * end in one step where she lay. Now she comes astern the way she came in, down the wall and `back` vertices round the
 * turn until her stern is out in the stream, stops, and goes ahead to starboard on a tighter turn inside the one she
 * came by (`radius`), until her head is on the route's next point up-river. FerryRoute.leave carries it to the
 * timetable (src/sim/env/traffic.ts).
 */
export const TOTNES_LEAVE = { back: 6, radius: 22, stepDeg: 6 };

/** Her way out to the point `to` up-river: the points of it, and how far along it she goes astern (m). */
export function totnesWayOut(to: [number, number]): { way: [number, number][]; astern: number } {
  const inn = [...TOTNES_LANDING].reverse();
  const stop = TOTNES_ALONGSIDE.length + TOTNES_LEAVE.back;
  const way = inn.slice(0, stop + 1);
  let astern = 0;
  for (let i = 1; i < way.length; i++) astern += Math.hypot(way[i]![0] - way[i - 1]![0], way[i]![1] - way[i - 1]![1]);
  // Ahead from where she stopped: her head as it is (back along the last of her way astern), the turn's centre on
  // her starboard beam.
  const at = inn[stop]!;
  const h0 = Math.atan2(inn[stop - 1]![0] - at[0], inn[stop - 1]![1] - at[1]);
  const R = TOTNES_LEAVE.radius;
  const centre: [number, number] = [at[0] + R * Math.sin(h0 + Math.PI / 2), at[1] + R * Math.cos(h0 + Math.PI / 2)];
  const step = (TOTNES_LEAVE.stepDeg * Math.PI) / 180;
  for (let j = 1; j <= 40; j++) {
    const a = h0 - Math.PI / 2 + j * step;
    const p: [number, number] = [centre[0] + R * Math.sin(a), centre[1] + R * Math.cos(a)];
    way.push(p);
    // Round until `to` is no longer on her starboard bow.
    const off = Math.atan2(to[0] - p[0], to[1] - p[1]) - (h0 + j * step);
    if (Math.atan2(Math.sin(off), Math.cos(off)) <= 0) break;
  }
  return { way, astern };
}

/**
 * The ferries of 1967 on today's routes, with their Dartmouth ends where they landed then: the passenger ferry at the
 * station pontoon's river face, the Totnes boat at the quay wall south of it (the river boats lay alongside by the
 * station, bows up-river: kingswearcastle.org, early 1960s). Timetables and vessels: src/sim/env/traffic.ts.
 */
export function ferries1967(ferries: readonly Ferry[]): Ferry[] {
  const pontoonFace = STATION_PIER.at(0, STATION_PONTOON.width / 2 + 3);
  return ferries
    .filter((x) => !MODERN_FERRIES.has(x.name))
    .map((x) => {
      const end = x.route[x.route.length - 1]!;
      if (!near(end, [-243.3, 348.8])) return x;
      if (x.name === 'Dartmouth Pedestrian Ferry') return { ...x, route: [...x.route.slice(0, -1), pontoonFace] };
      // Gull Britannia: (landmarks4, D85) the Totnes boat comes down past the pontoon, rounds up off the quay and
      // comes alongside its wall south of the station, bow up-river, ahead of the company's two boats lying further
      // down (TOTNES_LANDING).
      // (the lead) She leaves by her own way out, astern off the wall and round (totnesWayOut), to the route's last
      // point before the landing.
      if (x.name === 'Totnes to Dartmouth Ferry') {
        const upRiver = x.route[x.route.length - 2]!;
        return { ...x, route: [...x.route.slice(0, -1), ...TOTNES_LANDING], leave: { ...totnesWayOut(upRiver), replaces: TOTNES_LANDING.length } };
      }
      return x;
    });
}

// ------------------------------------------------------------------ geometry

const corners = (f: Footprint): [number, number][] => {
  const ae = Math.sin(f.heading);
  const an = Math.cos(f.heading);
  const ce = an;
  const cn = -ae;
  const l = f.length / 2;
  const b = f.beam / 2;
  return [
    [f.e + ae * l + ce * b, f.n + an * l + cn * b],
    [f.e + ae * l - ce * b, f.n + an * l - cn * b],
    [f.e - ae * l - ce * b, f.n - an * l - cn * b],
    [f.e - ae * l + ce * b, f.n - an * l + cn * b],
  ];
};

/** Two convex polygons ([e, n] rings) overlap (separating axes). */
function polysOverlap(a: readonly [number, number][], b: readonly [number, number][]): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i]!;
      const q = poly[(i + 1) % poly.length]!;
      const ax = -(q[1] - p[1]);
      const ay = q[0] - p[0];
      let a0 = Infinity;
      let a1 = -Infinity;
      for (const v of a) {
        const d = v[0] * ax + v[1] * ay;
        a0 = Math.min(a0, d);
        a1 = Math.max(a1, d);
      }
      let b0 = Infinity;
      let b1 = -Infinity;
      for (const v of b) {
        const d = v[0] * ax + v[1] * ay;
        b0 = Math.min(b0, d);
        b1 = Math.max(b1, d);
      }
      if (a1 <= b0 || b1 <= a0) return false;
    }
  }
  return true;
}

/** Two hulls overlap. */
export function hullsOverlap(a: Footprint, b: Footprint): boolean {
  if (Math.hypot(a.e - b.e, a.n - b.n) > (a.length + b.length) / 2 + 1) return false;
  return polysOverlap(corners(a), corners(b));
}

function pointInRing(ring: readonly (readonly [number, number])[], e: number, n: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > n !== yj > n && e < ((xj - xi) * (n - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function segDist(e: number, n: number, a: readonly [number, number], b: readonly [number, number]): number {
  const de = b[0] - a[0];
  const dn = b[1] - a[1];
  const l2 = de * de + dn * dn;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((e - a[0]) * de + (n - a[1]) * dn) / l2)) : 0;
  return Math.hypot(e - (a[0] + de * t), n - (a[1] + dn * t));
}

/** Sample points over a hull: every metre or so along and across, edges included. */
export function hullSamples(f: Footprint): [number, number][] {
  const out: [number, number][] = [];
  const nl = Math.max(2, Math.ceil(f.length));
  const nb = Math.max(2, Math.ceil(f.beam));
  const ae = Math.sin(f.heading);
  const an = Math.cos(f.heading);
  for (let i = 0; i <= nl; i++) {
    const a = (i / nl - 0.5) * f.length;
    // Taper the ends, as a hull does (the box's corners are water).
    const half = (f.beam / 2) * (Math.abs(a) > f.length * 0.35 ? 0.55 : 1);
    for (let j = 0; j <= nb; j++) {
      const c = (j / nb - 0.5) * 2 * half;
      out.push([f.e + ae * a + an * c, f.n + an * a - ae * c]);
    }
  }
  return out;
}

/** Whether a point lies on a pier's deck (its outline, or within half its width of its centre line). */
export function onPier(p: Pier, e: number, n: number, pad = 0): boolean {
  if ('line' in p) {
    for (let k = 1; k < p.line.length; k++) if (segDist(e, n, p.line[k - 1]!, p.line[k]!) < p.width / 2 + pad) return true;
    return false;
  }
  if (pointInRing(p.poly, e, n)) return true;
  if (pad > 0) for (let k = 0; k < p.poly.length; k++) if (segDist(e, n, p.poly[k]!, p.poly[(k + 1) % p.poly.length]!) < pad) return true;
  return false;
}

/** An obstacle afloat or ashore that a hull must not cross. */
export interface Obstacles {
  piers: readonly Pier[];
  /** Ground (m ODN) as drawn: above BANK_ODN is the bank or a quay. */
  ground?: (e: number, n: number) => number;
  /** Other solid outlines ([e, n] rings): a submarine, a structure. */
  rings?: readonly (readonly [number, number][])[];
}

/** What a hull goes through, or undefined. */
export function hullClash(f: Footprint, o: Obstacles): string | undefined {
  const pts = hullSamples(f);
  const near = o.piers.filter((p) => {
    const [ce, cn] = pierCentre(p);
    const pts2 = 'line' in p ? p.line : p.poly;
    let r = 0;
    for (const q of pts2) r = Math.max(r, Math.hypot(q[0] - ce, q[1] - cn));
    return Math.hypot(ce - f.e, cn - f.n) < r + f.length;
  });
  for (const p of near) if (pts.some(([e, n]) => onPier(p, e, n, 0.2))) return `pier ${p.name ?? `at ${pierCentre(p).map(Math.round).join(', ')}`}`;
  for (const r of o.rings ?? []) if (pts.some(([e, n]) => pointInRing(r, e, n))) return 'structure';
  if (o.ground && pts.some(([e, n]) => o.ground!(e, n) > BANK_ODN)) return 'bank or quay';
  return undefined;
}

// ------------------------------------------------------------------ the moored boats

/** Beam of a moored boat of length l (m), as drawn (E): about a third of her length. */
export function mooredBeam(l: number): number {
  return 0.3 * l + 0.5;
}

/**
 * Where a moored boat lies (src/render/dart.ts updateMoorings without the simulation's pose): on a trot, centred on
 * her mooring along the row; on a swinging mooring, head to the stream with her bow a chain's length (2 m) from her
 * buoy. `ebb`: the ebb's direction there (unit, n and e); both the ebb and the flood pose are returned.
 */
export function mooredPoses(m: Mooring, ebb: { n: number; e: number } | undefined): Footprint[] {
  const beam = mooredBeam(m.l);
  const trot = mooringTrot(m); // Gull Britannia (agent afloat2): a harbour mooring may swing among the trots
  const id = `mooring ${m.e.toFixed(1)},${m.n.toFixed(1)}`;
  if (trot !== undefined) return [{ id, e: m.e, n: m.n, heading: trot, length: m.l, beam }];
  const dirs = ebb && Math.hypot(ebb.n, ebb.e) > 1e-6 ? [Math.atan2(-ebb.e, -ebb.n), Math.atan2(ebb.e, ebb.n)] : [0, Math.PI];
  return dirs.map((bowTo) => {
    const back = m.l * 0.5 + 2;
    return { id, e: m.e - Math.sin(bowTo) * back, n: m.n - Math.cos(bowTo) * back, heading: bowTo, length: m.l, beam };
  });
}

/** A boat lying still somewhere other than a mooring, as drawn (for the check). */
export interface LyingBoat extends Footprint {
  what: string;
}

/** Every clash between the boats and the obstacles and between the boats: `[what, with]`. */
export function afloatClashes(boats: readonly (readonly Footprint[])[], o: Obstacles): [string, string][] {
  const out: [string, string][] = [];
  boats.forEach((poses, i) => {
    for (const f of poses) {
      const c = hullClash(f, o);
      if (c) {
        out.push([f.id, c]);
        break;
      }
    }
    for (let j = 0; j < i; j++) if (posesClash(poses, boats[j]!)) out.push([poses[0]!.id, boats[j]![0]!.id]);
  });
  return out;
}

/**
 * Two boats' poses overlap. Two boats swinging to the same stream lie the same way at once (ebb pose with ebb pose,
 * flood with flood); a boat with one pose (on a trot, or fixed) is checked against every pose of the other.
 */
export function posesClash(a: readonly Footprint[], b: readonly Footprint[]): boolean {
  if (a.length === b.length && a.length > 1) return a.some((f, k) => hullsOverlap(f, b[k]!));
  return a.some((f) => b.some((g) => hullsOverlap(f, g)));
}

// ------------------------------------------------------------------ what lies still on the river in 1967

/** What a vessel lying still is, for the picture (src/render/afloat/lying1967.ts). */
// Gull Britannia: (garrison) the boom and the picket boat off S-197's berth at Sandquay.
// Gull Britannia: (flotilla) the garrison's patrol vessels and the crabbers alongside them (src/gull/game/flotilla.ts).
export type LyingKind = 'duke' | 'paddler-laid-up' | 'paddler-sheds' | 'coaster' | 'tanker' | 'river-boat' | 'boom' | 'picket' | 'cruiser' | 'flotilla';

const deg = (d: number) => (d * Math.PI) / 180;

/**
 * A point along the South Embankment's wall below the Totnes boat's berth (south to north, the wall as baked between
 * n 205 and 240), `off` m out from it. Gull Britannia: (landmarks4, D85) the river boats lay against the Embankment's
 * wall once Town Jetty's head (of 1986) was taken away; they had lain along its river face. They lie this far south,
 * behind File 1's opening view: against the wall by the station they cost that view 25 draw calls (the budget's cap).
 */
function alongQuay(t: number, off: number): { e: number; n: number; heading: number } {
  const a = [-273.2, 205];
  const b = [-272.5, 240];
  const L = Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!);
  const ue = (b[0]! - a[0]!) / L;
  const un = (b[1]! - a[1]!) / L;
  return { e: a[0]! + ue * t + un * off, n: a[1]! + un * t - ue * off, heading: Math.atan2(ue, un) };
}

/**
 * Vessels lying still in June 1967 that are not on the yacht moorings (docs/1967/afloat.md). Positions are estimates
 * (E) where the sources give a reach and not a berth:
 * - PS Duke of Devonshire, the sailing-school ship, on the Kingswear side just below the Higher Ferry, where File 5
 *   lays her (src/gull/game/m5.ts M5.steamer; File 5 draws her itself and hides this one).
 * - PS Totnes Castle, the accommodation ship with sheds on her deck, mid-river off the North Embankment (E).
 * - PS Kingswear Castle, laid up in Old Mill Creek and waiting for her tow (E: in the creek's channel).
 * - A Dutch or German coaster of about 160 ft on the ship buoys MS3 and MS4, for Totnes with timber (E).
 * - A small coastal tanker alongside at Sandquay with the College's fuel (E: on the marina's front, clear of S-197).
 * - Two of the Steamboat Company's white motor vessels against the South Embankment's wall below the Totnes boat's
 *   berth, bows up-river, the smaller lying outside the larger (D85).
 */
export const FIXED_AFLOAT_1967: readonly (LyingBoat & { kind: LyingKind; name: string; bed?: number })[] = [
  { id: 'Duke of Devonshire', what: 'paddle steamer', kind: 'duke', name: 'PS Duke of Devonshire', e: 22, n: 1236, heading: deg(18), length: 52, beam: 14 },
  { id: 'Totnes Castle', what: 'paddle steamer', kind: 'paddler-sheds', name: 'PS Totnes Castle', e: -150, n: 820, heading: deg(350), length: 34.7, beam: 8.5 },
  { id: 'Kingswear Castle', what: 'paddle steamer', kind: 'paddler-laid-up', name: 'PS Kingswear Castle', e: -760, n: 1405, heading: deg(100), length: 34.7, beam: 8.5 },
  { id: 'coaster', what: 'coaster', kind: 'coaster', name: 'a coaster on the buoys', e: -96, n: 530, heading: deg(10.7), length: 49, beam: 8 },
  // (noss2, D524) A coaster at the river face of the yard's jetty at Noss, landing timber. That ships lay there is the
  // yard's trade; which, and that one did in June 1967, is a guess (docs/1967/noss.md). She has no name.
  { id: 'coaster-noss', what: 'coaster', kind: 'coaster', name: 'a coaster at the jetty at Noss', e: -280.4, n: 2080.5, heading: deg(359.6), length: 49, beam: 8 },
  { id: 'tanker', what: 'tanker', kind: 'tanker', name: 'a coastal tanker at Sandquay', e: -234.7, n: 1082.1, heading: deg(155.6), length: 40, beam: 7.5 },
  { id: 'Dartmouth Castle', what: 'river boat', kind: 'river-boat', name: 'MV Dartmouth Castle', ...alongQuay(17, 0.6 + 6.1 / 2), length: 26.5, beam: 6.1 },
  { id: 'Berry Castle', what: 'river boat', kind: 'river-boat', name: 'MV Berry Castle', ...alongQuay(17, 0.6 + 6.1 + 0.6 + 5 / 2), length: 20, beam: 5 },
  // Gull Britannia: (garrison, owner O-6: "the submarine to be well defended") the garrison's boom of floats off
  // S-197's berth at Sandquay, 30 m out from her and clear of her way down the river in File 6, and its picket boat
  // lying to its northern end. Not in 1967's sources: the occupation's.
  { id: 'boom', what: 'boom', kind: 'boom', name: 'the garrison’s boom at Sandquay', e: -192, n: 1176, heading: deg(170), length: 64, beam: 1.4 },
  { id: 'picket', what: 'picket boat', kind: 'picket', name: 'the garrison’s picket boat', e: -186.5, n: 1213, heading: deg(200), length: 11, beam: 3.2 },
  // Gull Britannia: (the owner, 14 December 2026) the cruiser at anchor in the Range, 250 m outside the castles, her
  // bow to the harbour: a light cruiser of Project 68bis under an invented name (src/gull/game/cruiser.ts, D61). Her
  // solid shape is her plan's own, not measured from the drawing (src/gull/view/heightCapture.ts).
  { id: CRUISER.id, what: 'cruiser', kind: 'cruiser', name: CRUISER.name, e: CRUISER.e, n: CRUISER.n, heading: CRUISER.heading, length: CRUISER.length, beam: CRUISER.beam },
  // Gull Britannia: (flotilla, the owner, 15 December 2026: O-57) the garrison's patrol vessels with the town's crabbers
  // alongside, one group on each side of the river (src/gull/game/flotilla.ts). A crabber that takes the mud at the
  // wall's foot has her `bed`: the waterline at which she sits on it.
  ...FLOTILLA.map((v) => ({ id: v.id, what: v.kind === 'crabber' ? 'crabber' : 'patrol vessel', kind: 'flotilla' as const, name: v.name, e: v.e, n: v.n, heading: v.heading, length: v.length, beam: v.beam, bed: v.bed })),
];

/** Structures of 1967 on the water (the station pontoon, the Kingswear landing): solid outlines. */
export const STRUCTURES_1967: readonly { name: string; ring: [number, number][] }[] = [];

/** A rectangle about a line (its ends drawn out by `ends` m), `left` and `right` m either side of it going a to b. */
function about(a: readonly [number, number], b: readonly [number, number], ends: number, left: number, right: number): [number, number][] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ue = (b[0] - a[0]) / l;
  const un = (b[1] - a[1]) / l;
  // Left of the way from a to b is (-un, ue).
  const at = (along: number, side: number): [number, number] => [a[0] + ue * along - un * side, a[1] + un * along + ue * side];
  return [at(-ends, left), at(l + ends, left), at(l + ends, -right), at(-ends, -right)];
}

/**
 * Water kept clear of moored boats at the railway's two station pontoons (the owner, 14 December 2026: "there is a
 * boat stuck in the jetty on the Dartmouth side"). The boats that lay there were visitors' berths, which a floating
 * stage is given on both sides (src/sim/env/marinas.ts NO_BERTHS now leaves a station's pontoon out): one under the
 * bridge from the quay, her mast through its deck, and one on the river face, under the roof's eaves and where the
 * passenger ferry comes alongside. These rings are the guard on the moorings' side (no mooring lies in them today):
 * each pontoon keeps LANDING_CLEAR m of water off its shore face and its ends and FERRY_ROOM m off its river face (the
 * ferry lies 3 m off it, 4.1 m in the beam: ferries1967), and its bridge keeps BRIDGE_CLEAR m either side of its
 * middle line.
 */
export const LANDING_CLEAR = 4;
export const FERRY_ROOM = 9;
export const BRIDGE_CLEAR = 4.5;
export const LANDINGS_CLEAR_1967: readonly { name: string; ring: [number, number][] }[] = [STATION_PONTOON, KINGSWEAR_PONTOON].flatMap((p, k) => {
  const who = k === 0 ? 'Dartmouth station pontoon' : 'Kingswear station pontoon';
  const [a, b] = [p.line[0]!, p.line[1]!];
  // The shore is on the side the bridge comes from.
  const side = (b[0] - a[0]) * (p.bridge.shore[1] - a[1]) - (b[1] - a[1]) * (p.bridge.shore[0] - a[0]) > 0 ? 'left' : 'right';
  const shore = p.width / 2 + LANDING_CLEAR;
  const river = p.width / 2 + FERRY_ROOM;
  return [
    { name: `the water about the ${who}`, ring: about(a, b, LANDING_CLEAR, side === 'left' ? shore : river, side === 'left' ? river : shore) },
    { name: `the water under the bridge to the ${who}`, ring: about(p.bridge.shore, p.bridge.pontoon, 0, BRIDGE_CLEAR, BRIDGE_CLEAR) },
  ];
});

/**
 * The moorings whose boats lie clear: of the piers, the quays and the bank, the fixed boats and structures, and the
 * moorings kept before them (on trots, the rows were laid 16 m apart: every other boat on a crowded row goes).
 */
export function clearMoorings(moorings: readonly Mooring[], o: Obstacles, ebbAt: (n: number, e: number) => { n: number; e: number } | undefined, fixed: readonly Footprint[] = []): Mooring[] {
  const kept: Mooring[] = [];
  const keptPoses: Footprint[][] = [];
  for (const m of moorings) {
    const poses = mooredPoses(m, mooringTrot(m) !== undefined ? undefined : ebbAt(m.n, m.e));
    if (poses.some((f) => hullClash(f, o))) continue;
    if (poses.some((f) => fixed.some((g) => hullsOverlap(f, g)))) continue;
    // Gull Britannia (agent afloat2): a boat on a swinging mooring comes round at her own pace, so her whole circle
    // (her dinghy astern within it) is kept clear of every other boat's, and of everything else, all round.
    if (mooringTrot(m) === undefined) {
      const round = swingPoses(m);
      if (round.some((f) => hullClash(f, o) || fixed.some((g) => hullsOverlap(f, g)))) continue;
      if (kept.some((k, i) => swingsInto(m, round, k, keptPoses[i]!))) continue;
    } else if (kept.some((k, i) => (mooringTrot(k) === undefined ? swingsInto(k, swingPoses(k), m, poses) : posesClash(poses, keptPoses[i]!)))) continue;
    kept.push(m);
    keptPoses.push(poses);
  }
  return kept;
}

// ------------------------------------------------------------------ swinging moorings among the trots (agent afloat2)

/** How many headings a swing is checked at, all round (every 15°). */
export const SWING_STEPS = 24;
/** How far a boat on a trot surges along her row and sheers (src/gull/game/moorings.ts SURGE_M, SHEER): her sweep. */
const TROT_SURGE = 0.7;
const TROT_SHEER = (4 * Math.PI) / 180;

/**
 * A boat on a swinging mooring at every heading round her buoy (every 15°), as a footprint that runs from her bow (a
 * chain's length from the buoy) to her dinghy's transom when she tows one.
 */
export function swingPoses(m: Mooring, steps = SWING_STEPS): Footprint[] {
  const t = m.v === undefined ? undefined : FLEET_67[m.v];
  const extra = t ? ((t.aft - 5) * m.l) / 10 : 0;
  const beam = mooredBeam(m.l);
  const back = m.l * 0.5 + 2 + extra / 2;
  const id = `mooring ${m.e.toFixed(1)},${m.n.toFixed(1)}`;
  const out: Footprint[] = [];
  for (let k = 0; k < steps; k++) {
    const bowTo = (k / steps) * 2 * Math.PI;
    out.push({ id, e: m.e - Math.sin(bowTo) * back, n: m.n - Math.cos(bowTo) * back, heading: bowTo, length: m.l + extra, beam });
  }
  return out;
}

/** Where a boat on a trot can be as her lines let her surge and sheer: her pose, longer and wider. */
export function trotSweep(m: Mooring): Footprint | undefined {
  const h = mooringTrot(m);
  if (h === undefined) return undefined;
  return { id: `mooring ${m.e.toFixed(1)},${m.n.toFixed(1)}`, e: m.e, n: m.n, heading: h, length: m.l + 2 * TROT_SURGE, beam: mooredBeam(m.l) + Math.sin(TROT_SHEER) * m.l };
}

/** A swinging boat (`m`, all round: `round`) and another boat (`k`, her poses) could touch. */
function swingsInto(m: Mooring, round: readonly Footprint[], k: Mooring, kPoses: readonly Footprint[]): boolean {
  if (mooringTrot(k) === undefined) return Math.hypot(m.e - k.e, m.n - k.n) < swingReach(m.l, m.v) + swingReach(k.l, k.v);
  const sweep = trotSweep(k) ?? kPoses[0]!;
  if (Math.hypot(m.e - sweep.e, m.n - sweep.n) > swingReach(m.l, m.v) + sweep.length) return false;
  return round.some((f) => hullsOverlap(f, sweep));
}

/** How many boats on a trot one new swinging mooring may put off theirs (to give her room). */
const MAX_PUT_OFF = 2;

/**
 * The harbour's swinging moorings (the owner's decision of 11 Dec 2026, D4): among the trots, small craft, launches
 * and the smaller yachts are put on single buoys where there is room for them to come right round: each one's circle
 * clear of every other swinging boat's circle, of the piers, the bank and the structures (`o`), of the vessels lying
 * still and the files' own boats (`fixed`) and of the ferries' and river boats' tracks (`tracks`); a boat on a trot
 * whose lines reach into the circle is put off her mooring (at most two for each, never a rafted pair or the
 * garrison's). Up to `most` swing. Deterministic: the order is the boats' own (small first, then by place).
 */
export function chooseSwingers(moorings: readonly Mooring[], o: Obstacles, fixed: readonly Footprint[], tracks: readonly Footprint[], most: number): Mooring[] {
  const list = moorings.map((m) => ({ ...m }));
  const gone = new Set<number>();
  const rafted = (m: Mooring) => m.rf || list.some((x) => x.rf && Math.hypot(x.e - m.e, x.n - m.n) < 8);
  const prio = (m: Mooring) => {
    const fam = m.v === undefined ? 'yacht' : FLEET_67[m.v]!.family;
    const base = fam === 'small' ? 0 : fam === 'launch' || fam === 'naval' ? 0.25 : fam === 'garrison' ? 0.1 : fam === 'work' ? 0.9 : m.l < 9 ? 0.45 : 0.8;
    const x = Math.sin(m.e * 12.9898 + m.n * 78.233) * 43758.5453;
    return base + 0.6 * (x - Math.floor(x));
  };
  const order = list
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => mooringTrot(m) !== undefined && !rafted(m) && !(m.v !== undefined && FLEET_67[m.v]!.id === 'requisitioned'))
    .sort((a, b) => prio(a.m) - prio(b.m));
  const swingers: Mooring[] = [];
  for (const { m, i } of order) {
    if (swingers.length >= most) break;
    if (gone.has(i)) continue;
    const reach = swingReach(m.l, m.v);
    const c: Mooring = { ...m, sw: true };
    if (swingers.some((s) => Math.hypot(s.e - m.e, s.n - m.n) < reach + swingReach(s.l, s.v) + 0.5)) continue;
    const round = swingPoses(c);
    if (round.some((f) => hullClash(f, o))) continue;
    const nearBy = (g: Footprint) => Math.hypot(g.e - m.e, g.n - m.n) < reach + g.length;
    if (fixed.some((g) => nearBy(g) && round.some((f) => hullsOverlap(f, g)))) continue;
    if (tracks.some((g) => nearBy(g) && round.some((f) => hullsOverlap(f, g)))) continue;
    const off: number[] = [];
    let blocked = false;
    list.forEach((k, j) => {
      if (j === i || gone.has(j) || blocked) return;
      if (mooringTrot(k) === undefined) {
        if (Math.hypot(k.e - m.e, k.n - m.n) < reach + swingReach(k.l, k.v) + 0.5) blocked = true;
        return;
      }
      const sw = trotSweep(k)!;
      if (!nearBy(sw) || !round.some((f) => hullsOverlap(f, sw))) return;
      if (rafted(k) || (k.v !== undefined && FLEET_67[k.v]!.family === 'garrison')) blocked = true;
      else off.push(j);
    });
    if (blocked || off.length > MAX_PUT_OFF) continue;
    for (const j of off) gone.add(j);
    list[i] = c;
    swingers.push(c);
  }
  return list.filter((_, j) => !gone.has(j));
}
