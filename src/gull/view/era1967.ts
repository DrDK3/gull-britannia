/**
 * SailSim's River Dart as it is today, taken back to June 1967 (Gull Britannia's alternative 1967). The land, the
 * town, the quays and the river are the same; what came later is taken out:
 *
 * - Darthaven Marina (about 1975) and Noss on Dart Marina (2023) with their berths, and every floating pontoon of
 *   today. The river's piers are those of 1967 (src/gull/view/river1967.ts): the railway's covered station pontoons
 *   at Dartmouth and Kingswear on their girder bridges; no mid-river stage, no Low Water Landing; Dart Marina at
 *   Sandquay (a marina from 1965) reduced to its front walkway. Fixed jetties, steps and slips stay.
 * - Buildings put up after 1967 that stand out: the supermarkets, filling station, leisure centre and park-and-ride
 *   out at Townstal; the apartment blocks on the North Embankment and at Kingswear; the arts centre; the lifeboat
 *   station (2007); the toilet block and pumping station by Coronation Park; the tourist office (1993) and the
 *   Marks & Spencer block (1995-96, on what was the bus park) off Mayor's Avenue; the harbour authority's depot at
 *   Hoodown (the authority dates from 1975).
 * - The college's moored training ship Hindostan (the former HMS Cromer, commissioned in 1992).
 * - The ferries that serve today's marinas and landings (Noss, the Castle Ferry, Dittisham, Greenway).
 * - Most of the yachts on the trots: fewer boats then, and none lying through a pier, the bank, a vessel lying still
 *   or another boat (clearMoorings). They are drawn as the period's wooden boats (src/render/afloat/fleet1967.ts).
 *
 * The superyacht on the ship buoys, the marina's lettering and the heritage steam train are left out in
 * src/render/dart.ts (`era: '1967'`), and the street's cars get a period palette there. Sources, and what is still
 * wrong for 1967: reports/Dartmouth and the Dart in 1967.md, SOURCES.md and reports/backlog.md.
 */
import type { DartData, DartFeatures } from '../../app/geoLoader';
import type { RoadsData } from '../../render/population';
import { drape1967, grassedDrape } from '../../render/layout67/ground';
import { BUILDINGS_1967, clearedAt, kingswearLater, modernByName, roof1967 } from '../../render/layout67/plan';
import { railwayLines1967 } from '../../render/layout67/kingswearTrack'; // Gull Britannia (kingswear6)
import { SANDQUAY_BUILDINGS } from '../../render/sandquay67/plan';
import { NOSS_BRIDGE, NOSS_RAMP } from '../../render/layout67/nossShore';
import { FIXED_AFLOAT_1967, LANDINGS_CLEAR_1967, STRUCTURES_1967, chooseSwingers, clearMoorings, ferries1967, piers1967, type Footprint } from './river1967';
import { planFleet } from '../game/fleet67'; // Gull Britannia (agent afloat2): the moored fleet's plan
import { ferryStates } from '../../sim/env/ferries';
import { mooringTrot } from '../../sim/env/trots';

/** Buildings by name (OpenStreetMap) that were not there in 1967. */
export const MODERN_BUILDINGS = new Set([
  "Sainsbury's",
  'Lidl',
  'BP',
  'Dartmouth Leisure Centre',
  'Dartmouth Park & Ride Toilets',
  'Dartmouth Health and Wellbeing Centre',
  'Marina View Apartments',
  'Clarence House',
  'Dartside Court',
  'Kings Quay House',
  'Lee Court',
  'Mayflower Court',
  'Sails',
  'Vavasour House',
  'Sewage Pumping Station',
  'Toilet and shower block',
  'Dartmouth Community Greenhouse',
  'Dart Lifeboat Station',
  'The Flavel',
  'Dartmouth Tourist Information Centre',
  'Marks & Spencer',
  // Built about 1990 where The Cinema stood (src/render/layout67/plan.ts BUILDINGS_1967 puts it back).
  'Dartmouth Clinic',
  'Hoodown Depot - Dart Harbour and Navigation Authority',
  // A ship that OpenStreetMap maps as a building (src/render/dart.ts draws her from it).
  'Hindostan',
]);

/**
 * Removed by name and place together, where the name alone also matches older premises: the filling station's shop at
 * Townstal is a Spar, and so are two shops in town (a Spar grocer traded in Dartmouth in the 1960s).
 */
const MODERN_AT: readonly { name: string; e: number; n: number; r: number }[] = [{ name: 'Spar', e: -1928, n: -32, r: 60 }];

/**
 * (the lead; owner, 14 Dec 2026: "houses are in the water") Single buildings of today's data that June 1967 does not
 * draw, by the middle of each (within 4 m). Each keeps its number, as an area marked keepNumbers does, so every other
 * house keeps its front, its shop and its chimneys.
 */
export const LATER_AT: readonly { e: number; n: number; why: string }[] = [
  // Today's data has it on the marina's pontoons (2.5 m high over a base 2.4 m under datum): in 1967's river its roof
  // lay awash under the yard's timber jetty. The yard's plans still call the place by its name.
  { e: -241.9, n: 1070.3, why: 'the Ferry Office on the pontoons of the marina of today, south of Sandquay' },
  // (the lead; owner, 14 Dec 2026: "There is a random building in the road running alongside coronation park") Today's
  // data has a "Fishermen's Store" here as a sliver 16 m long and under a metre wide, and it lies along the middle of
  // the road on the park's south-west side: a wall five metres high down the white line.
  { e: -335.6, n: 735.8, why: 'a sliver of an outline lying along the middle of the road beside Coronation Park' },
  // (the lead, O-21) Noss: the largest of the commercial buildings of the 2023 redevelopment (the landmarks' own note
  // had it as one of them) stands on what the sheet of about 1960 has as the mud of Noss Creek.
  { e: -49.6, n: 2118.2, why: 'a commercial building of 2023 on what was Noss Creek' },
  // (noss2, D517) Noss: what today's data has where the same sheet has open ground, a siding or mud (docs/1967/noss.md).
  // The two outlines of the brick hall and the shed at its foot stand on the sheet's two parallel lines from the point.
  { e: -188.1, n: 2105.8, why: 'the brick hall: open ground on the sheet of about 1960, and nothing dates it before June 1967' },
  { e: -247.4, n: 2125.5, why: "the brick shed at the hall's foot: half of it stands on what was mud" },
  { e: -249.7, n: 2080.2, why: "a small building on the line of the quay's siding" },
  { e: -78.4, n: 1954.4, why: "a building on the siding's curve" },
  { e: -28.9, n: 2093.7, why: "a building on the creek's bank and mud" },
  { e: -62.7, n: 2012.6, why: 'the outline over the bank\'s shop and its open pens, which are drawn as the sheet has them' },
  { e: -34.7, n: 1987.7, why: "one outline over the bank's two sheds, which stood apart" },
  // (roofs12, H-7) Townstal's industrial estate on Collingwood Road: its land was sold for industry in 1972 (the Dartmouth
  // History Research Group's book on Townstal, through the report's table), and the six-inch sheet of about 1960 has
  // "Allot Gdns" and an open field on all seven outlines. That these seven are that estate is inferred from the place.
  { e: -1666.7, n: 403.6, why: 'the largest shed of the Collingwood Road estate (1972 and later): allotment gardens' },
  { e: -1599.8, n: 427, why: 'the L-shaped works east of it: allotment gardens' },
  { e: -1632.1, n: 353.1, why: 'a shed of the estate: the field below the allotments' },
  { e: -1708.1, n: 337.1, why: 'a shed of the estate: field' },
  { e: -1726.4, n: 389.1, why: 'a shed of the estate: field' },
  { e: -1744.1, n: 397.3, why: 'a shed of the estate: field' },
  { e: -1693.6, n: 355.1, why: 'a shed of the estate: field' },
  // (roofs12, H-7) The schools on Milton Lane: the first buildings there opened in 1974 (the same book), and the sheet has
  // "Playing Field" on both sides of the hedge that the largest now lies across.
  { e: -1558.8, n: -183.3, why: 'the secondary school of 1974 and later on Milton Lane: playing field' },
  { e: -1695.1, n: -119.2, why: 'the primary school of 1974 on Milton Lane: playing field' },
  { e: -1566.7, n: -261.9, why: "the school's hall: playing field" },
  { e: -1583.2, n: -230.3, why: 'a block of the school: playing field' },
  { e: -1595.3, n: -137.5, why: 'a block of the school: playing field' },
  { e: -1542.8, n: -132.6, why: "the building at the school's gate: playing field" },
  // (plots12, H-6; R-44) Victoria Road: today's apartments, on ground both sheets (about 1904 and about 1960) leave blank between
  // the terrace and the inn: a walled yard (src/render/ground67/areas.ts victoria-road-yard).
  { e: -575.9, n: 372.3, why: 'the apartments midway along Victoria Road: an open yard on the sheet of about 1960' },
];

/**
 * (roofs12, H-7) The yards, car parks and all-weather pitch about those, which today's picture shows as white and blue:
 * grassed over in the picture as drawn only (src/render/layout67/ground.ts grassOver), in the colour of the green about them. In
 * 1967 the first was allotments and the corner of a field, the others the playing fields.
 */
export const LATER_GROUNDS: readonly (readonly [number, number])[][] = [
  [[-1757, 384], [-1758, 412], [-1700, 394], [-1664, 420], [-1659, 468], [-1628, 440], [-1570, 455], [-1604, 392], [-1638, 337], [-1662, 352], [-1690, 325], [-1728, 330], [-1730, 368]],
  [[-1712, -97], [-1680, -97], [-1612, -104], [-1570, -98], [-1540, -110], [-1530, -160], [-1488, -195], [-1520, -225], [-1540, -262], [-1568, -288], [-1610, -232], [-1640, -200], [-1682, -145], [-1712, -148]],
  [[-1552, -252], [-1476, -250], [-1468, -328], [-1550, -328]],
  // (plots12, H-6) By Coronation Park, the eastern half of today's flats (2892), east of the four cottages, and the bank behind.
  [[-392, 742], [-374, 740], [-376, 733], [-391, 734]],
];

/** Is this outline one of LATER_AT's? */
export function laterAt(ring: readonly (readonly [number, number])[]): boolean {
  const [e, n] = centre(ring);
  return LATER_AT.some((m) => Math.hypot(e - m.e, n - m.n) < 4);
}


/** Share of the moored boats kept (by a fixed hash, so the same boats every time). */
export const MOORINGS_KEPT = 0.42;

function centre(pts: readonly (readonly [number, number])[]): [number, number] {
  let e = 0;
  let n = 0;
  for (const p of pts) {
    e += p[0];
    n += p[1];
  }
  return [e / pts.length, n / pts.length];
}

function hash01(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Railway stations that were not there in 1967: Greenway Halt opened in 2012 (backlog E-13). */
export const MODERN_STATIONS = new Set(['Greenway Halt']);

/**
 * Whether a building of today's data was not there in June 1967: by name, by name and place, or by area (ground that
 * was something else then: src/render/layout67/plan.ts AREAS, docs/1967/layout.md).
 */
export function modernBuilding(b: DartFeatures['buildings'][number], numbering = false): boolean {
  const [e, n] = centre(b.r as [number, number][]);
  const area = clearedAt(e, n, 'buildings');
  // For the numbering, an area marked keepNumbers removes nothing (features1967).
  if (area && !(numbering && area.keepNumbers)) return true;
  // Gull Britannia (kingswear2): Kingswear's later houses go, keeping their numbers (as an area marked keepNumbers).
  if (!numbering && kingswearLater(b.r)) return true;
  // (the lead, O-16) and the single buildings named in LATER_AT.
  if (!numbering && laterAt(b.r)) return true;
  if (!b.n) return false;
  if (MODERN_BUILDINGS.has(b.n)) return true;
  return MODERN_AT.some((m) => m.name === b.n && Math.hypot(e - m.e, n - m.n) < m.r);
}

/** Classes of road a cleared area may take away: never the through roads (primary, secondary, tertiary). */
const MINOR = new Set(['u', 'r', 'l', 'v', 'w', 'f', 'x']);

/**
 * Whether a road of today's data was not there in June 1967: one named in src/render/layout67/plan.ts MODERN_ROADS, or a
 * minor road lying mostly (three quarters of its length) inside a cleared area (AREAS there).
 */
export function modernRoad(r: RoadsData['roads'][number]): boolean {
  if (r.l.length >= 2 && modernByName(r.n, r.l)) return true;
  if (!MINOR.has(r.c) || r.l.length < 2) return false;
  let total = 0;
  let cleared = 0;
  for (let i = 1; i < r.l.length; i++) {
    const [ae, an] = r.l[i - 1]!;
    const [be, bn] = r.l[i]!;
    const len = Math.hypot(be - ae, bn - an);
    total += len;
    if (clearedAt((ae + be) / 2, (an + bn) / 2, 'roads')) cleared += len;
  }
  return total > 0 && cleared >= 0.75 * total;
}

/** (noss2) The way in to Noss crosses the railway on its bridge (src/render/layout67/nossShore.ts), and its road begins west of it, the track above ends at it. */
function nossWayIn<T extends { l: readonly (readonly number[])[] }>(r: T): T {
  const [a, b] = [r.l[0]!, r.l[1]!];
  if (r.l.length === 2 && Math.hypot(b[0]! + 16.4, b[1]! - 1921) < 0.5) return { ...r, l: [...r.l, [...NOSS_BRIDGE.east]] };
  if (Math.hypot(a[0]! + 16.4, a[1]! - 1921) > 0.5 || Math.hypot(b[0]! + 46.7, b[1]! - 1940.8) > 0.5) return r;
  return { ...r, l: [...NOSS_RAMP.slice(1).map(([e, n]) => [e, n]), ...r.l.slice(3)] };
}

/** The roads of 1967. */
export function roads1967(d: RoadsData): RoadsData {
  return { ...d, roads: d.roads.filter((r) => !modernRoad(r)).map(nossWayIn) };
}

export function features1967(f: DartFeatures): DartFeatures {
  // The piers, landings and ferries of 1967: src/gull/view/river1967.ts.
  const piers = piers1967(f.piers);
  // Each building carries a number (k) that seeds its front, shop and chimneys (src/render/dart.ts). It is the place
  // the building had in the list when the town's looks were settled, so a building taken out since (an area marked
  // keepNumbers) leaves a gap in the numbers and every other house as it was.
  const kept: DartFeatures['buildings'] = [];
  let numbered = 0;
  for (const b of f.buildings) {
    if (modernBuilding(b, true)) continue;
    const k = numbered++;
    // Gull Britannia (kingswear): Kingswear's terraces under pitched slate, where today's data has them flat.
    if (!modernBuilding(b)) kept.push({ ...b, ...roof1967(b), k });
  }
  const moorings = f.moorings.filter((m, i) => {
    const keep = m.k === 'motor' ? MOORINGS_KEPT * 0.4 : MOORINGS_KEPT;
    return hash01(i) < keep;
  });
  return {
    ...f,
    // Today's buildings that stood in 1967, then those of 1967 that today's data lacks (appended, so indices hold).
    // Sandquay's hotel, sheds and engine house of 1967 after them (src/render/sandquay67/plan.ts).
    buildings: [
      ...kept,
      // (was67) and what was added after those, last, so that no number of theirs moves.
      ...[...BUILDINGS_1967.filter((x) => !x.late), ...SANDQUAY_BUILDINGS, ...BUILDINGS_1967.filter((x) => x.late)].map(({ r, b, e, t, s, d, n, c }, i) => ({ r: r.map((p) => [p[0], p[1]] as [number, number]), b, e, t, s, d, n, c, k: numbered + i })),
    ],
    piers,
    marinas: [],
    moorings,
    ferries: ferries1967(f.ferries),
    // Gull Britannia (kingswear6): Kingswear's roads of 1967, laid by rule in place of today's (kingswearTrack.ts).
    railway: f.railway && { ...f.railway, lines: railwayLines1967(f.railway.lines), stations: f.railway.stations.filter((s) => !MODERN_STATIONS.has(s.name)) },
  };
}

/** The footprints of Kingswear's houses built after about 1960 (KINGSWEAR_LATER), which 1967 does not draw. */
export function laterFootprints(f: DartFeatures): [number, number][][] {
  return f.buildings.filter((b) => kingswearLater(b.r)).map((b) => b.r as [number, number][]);
}

/**
 * The data set as of 1967 (a shallow copy: grids and images are shared). With the ground, the moored boats that
 * would lie through a pier, a quay, the bank or another boat are left off their moorings (river1967.ts).
 */
export function data1967(d0: DartData): DartData {
  // The roads, and the ground's colour, of 1967 (src/render/layout67/).
  const drape = d0.drape && d0.manifest ? drape1967(d0.drape, d0.manifest.drape) : d0.drape;
  const d: DartData = {
    ...d0,
    roads: d0.roads && roads1967(d0.roads),
    drape,
    // The lead (K-10): today's picture shows the roofs of Kingswear's later houses, which are not drawn: grassed over
    // in the picture as drawn. The plans read `drape`, so no tree moves and nothing is baked.
    drapeDrawn: drape && d0.manifest && d0.features ? grassedDrape(drape, d0.manifest.drape, [...laterFootprints(d0.features), ...(LATER_GROUNDS as [number, number][][])]) : undefined, // (roofs12) and Townstal's estate and schools
  };
  if (!d.features) return d;
  const f = features1967(d.features);
  const geo = d.geo;
  if (!geo) return { ...d, features: f };
  return { ...d, features: { ...f, moorings: moorings1967(f, geo) } };
}

/** How many of the harbour's moorings among the trots swing to a single buoy (agent afloat2; the owner's D4). */
export const HARBOUR_SWINGERS = 40;

/**
 * The moored fleet of 1967 on the 1967 features (`f`, from features1967) over the river's bed and stream (agent
 * afloat2): each mooring given her boat (src/gull/game/fleet67.ts planFleet: the mix by place, no two neighbours alike,
 * gaps, rafted pairs, the garrison's two), a share of the harbour's put on swinging moorings where each has room to come
 * right round (river1967.ts chooseSwingers), then every boat that would lie through a pier, a quay, the bank, a vessel
 * lying still or another boat left off her mooring (clearMoorings). The game, the bake and the tests all take this.
 */
export function moorings1967(f: DartFeatures, geo: { bedElevation(n: number, e: number): number; streamPattern(n: number, e: number): { tidal: { n: number; e: number } } }): DartFeatures['moorings'] {
  const o = { piers: f.piers, ground: (e: number, n: number) => geo.bedElevation(n, e), rings: STRUCTURES_1967.map((s) => s.ring) };
  const planned = planFleet(f.moorings, (e, n) => geo.bedElevation(n, e), (m) => mooringTrot(m));
  const swung = chooseSwingers(planned, o, FIXED_AFLOAT_1967, ferryTracks(f), HARBOUR_SWINGERS);
  // The lead (the owner's list of 14 December): no boat is moored beside the station pontoons or under their bridges
  // (a guard: none is today; the boats that lay there were visitors' berths, src/sim/env/marinas.ts NO_BERTHS). Asked
  // after the swinging moorings are chosen, so that the choice, and every other boat's place, is as it was.
  const clear = { ...o, rings: [...o.rings, ...LANDINGS_CLEAR_1967.map((s) => s.ring)] };
  return clearMoorings(swung, clear, (n, e) => geo.streamPattern(n, e).tidal, FIXED_AFLOAT_1967);
}

/** Every place a ferry or a river boat lies or passes on a summer's day (every 30 s, 06.00 to 20.00), as footprints. */
export function ferryTracks(f: DartFeatures): Footprint[] {
  const seen = new Set<string>();
  const out: Footprint[] = [];
  for (let t = Date.parse('1967-06-03T06:00:00Z'); t < Date.parse('1967-06-03T20:00:00Z'); t += 30_000) {
    for (const s of ferryStates(f.ferries, t, f.piers)) {
      for (const p of s.parts) {
        const key = `${s.id}:${Math.round(p.e)},${Math.round(p.n)},${Math.round(p.heading * 10)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ id: s.label, e: p.e, n: p.n, heading: p.heading, length: p.length, beam: p.beam });
      }
    }
  }
  return out;
}
