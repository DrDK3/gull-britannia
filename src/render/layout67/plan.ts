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

import { YORK_HOUSE } from '../landmarks67/embankmentPlan'; // Gull Britannia: (fronts)
import { NOSS_GROUND, SANDQUAY_AREA, SANDQUAY_BLOCKS, nossShedAt } from '../sandquay67/plan'; // Gull Britannia: (sandquay); (the lead, O-21) Noss
import { HALL, HALL_SIZE, RECAST_1967, at } from './was67'; // Gull Britannia: (was67)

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
  /**
   * An area drawn after the town's looks were settled: the buildings it removes still take their number, so every
   * other house keeps its front, its shop and its chimneys (src/gull/view/era1967.ts features1967). Set it on any
   * area added from now on.
   */
  keepNumbers?: boolean;
  /**
   * Gull Britannia: (roads) a field area's ring is drawn as a hedgebank (default true). False where the ring is only
   * the edge of what was taken out, along back gardens and across closes, and not a field's own hedge.
   */
  hedged?: boolean;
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
  {
    id: 'bus-park',
    // The Marks & Spencer plot off Mayor's Avenue (its building goes by name, src/gull/view/era1967.ts). The buses on it
    // are the wheels agent's (src/render/period/street.ts).
    ring: [
      [-404.3, 567.2],
      [-388.7, 537.9],
      [-384.8, 537.0],
      [-364.2, 547.1],
      [-362.3, 555.8],
      [-374.7, 580.9],
    ],
    ground: 'tarmac',
    was: "the bus park: the depot's building was lost in the 1940s and the ground stayed a bus park until the supermarket of 1995-96",
    source: 'Devon Historic Environment Record (excavation of the former bus depot site, 1995); DHRG via the verified report',
    confidence: 'medium',
    buildings: false,
    roads: false,
  },
  {
    id: 'north-embankment-works',
    // Behind the North Embankment between Coombe Mill's lane and the Ship in Dock: today's flats (Mayflower Court, Lee
    // Court, Vavasour House, Sails, Kings Quay House) go by name; their ground was yards between low works buildings.
    ring: [
      [-296, 620],
      [-262, 616],
      [-254, 640],
      [-253, 718],
      [-292, 718],
    ],
    ground: 'tarmac',
    was: 'yards of the old gasworks site and the paint works (1930-61), with low sheds and the Boatel of the 1960s',
    source: 'OS 1:10,560 National Grid sheet, about 1960 (NLS tiles); DHRG via the verified report',
    confidence: 'medium',
    buildings: false,
    roads: false,
  },
  {
    id: 'mount-boone',
    // Townstal: the estate of Mount Boone Way and Redwalls Meadow between Townstal Road's old houses and College Way.
    // The c. 1960 sheet has fields here (no building between about e -1140 and -770 north of n 528). West of e -1135
    // and south of n 528 the evidence is mixed, so those houses stay.
    ring: [
      [-1135, 536],
      [-1040, 531],
      [-975, 531],
      [-940, 527],
      [-860, 528],
      [-790, 532],
      [-762, 536],
      [-762, 602],
      [-900, 600],
      [-1000, 598],
      [-1135, 592],
    ],
    ground: 'field',
    was: 'fields of Townstal Farm, hedged; the estate followed College Way (1969): Mount Boone Way about 1974, Redwalls Meadow about 1980',
    source: 'OS 1:10,560 National Grid sheet, about 1960 (NLS tiles); EPC construction-age bands for the two roads (search snippets, 1967-75 and 1976-82)',
    confidence: 'medium',
  },
  {
    // handoff: (ground) the wharf between the train shed and the river, south-west of the goods yard: today's
    // landscaped car park (its lanes, beds, garden trees and small buildings go). Painted by src/render/ground67/.
    id: 'kingswear-wharf',
    ring: [
      [4, 100],
      [46, 89],
      [104, 127],
      [128, 147],
      [150, 170],
      [166, 204],
      [148, 214],
      [120, 182],
      [88, 166],
      [58, 150],
      [28, 128],
      [6, 113],
    ],
    ground: 'ballast',
    was: "the railway's wharf, from the station to the goods yard: coal for ships' bunkers and for Torquay gas works was landed here; closed to freight on 4 May 1964",
    source: 'Wikipedia, Kingswear railway station (wharf, goods shed on the river side of the train shed, sidings on reclaimed land); Wikipedia, Dartmouth and Torbay Railway (the coal wharf); docs/1967/ground.md',
    confidence: 'medium',
  },
  {
    // handoff: (sandquay) Sandquay's yard (src/render/sandquay67/): today's terrace of houses (2003-06) and the hotel's
    // later block between it and the road go; the yard's own ground, hotel and sheds are drawn there instead.
    id: 'sandquay',
    ring: SANDQUAY_AREA,
    ground: 'tarmac',
    was: "Dart Marina, Philip & Son's old yard made a yacht marina (1965): the hotel of 1961, sheds, slipways and a hard for laid-up boats",
    source: 'dartmarina.com/history (full page); Devon Historic Coastal and Market Towns Survey; OS 1:10,560 sheet, about 1960 (NLS tiles); docs/1967/sandquay.md',
    confidence: 'medium',
    roads: false,
    keepNumbers: true,
  },
  {
    // (the lead, O-21) Noss: the works' own ground. Today's picture has a marina's hard standing and a building site
    // there; nothing of today's is taken out by this area (the buildings that go are named in LATER_AT).
    id: 'noss-works',
    ring: NOSS_GROUND,
    ground: 'ballast',
    was: "Philip & Son's shipyard at work: cinders and ash between the sheds, sidings from the main line along the quay",
    source: 'OS 1:10,560 sheet, about 1960 (NLS tiles): "Works", "Quay", "Jetty"; docs/1967/creek.md, docs/1967/sandquay.md',
    confidence: 'medium',
    buildings: false,
    roads: false,
    keepNumbers: true,
  },
  // Gull Britannia: (roads; the owner, 14 Dec 2026: "Victoria Road and the upper end of Dartmouth are not historically
  // accurate") Townstal's estates of after about 1960, each on ground the six-inch sheet of about 1960 has as fields,
  // allotments or a school's grounds (docs/1967/roads.md). The sheet's own houses round each are kept; where it is
  // doubtful whether a close was built before June 1967 or after (Carey Road, Crossparks, the infill on Fairview Road),
  // it stays. Every house taken out keeps its number.
  {
    id: 'townstal-archway',
    // Archway Drive, Hermitage Road, Mill Crescent, Creek Road and Badger Close: west of, and over, the old road that
    // climbs from Archway Cottage round to the College's recreation ground (its first 100 m is Archway Drive's line,
    // and stays outside the ring).
    ring: [
      [-1570, 615],
      [-1345, 615],
      [-1345, 750],
      [-1315, 780],
      [-1265, 820],
      [-1215, 860],
      [-1180, 895],
      [-1180, 975],
      [-1380, 975],
      [-1380, 860],
      [-1440, 830],
      [-1570, 740],
    ],
    ground: 'field',
    hedged: false,
    was: "Townstal's fields north of Old Mill Lane, hedged, with the old road to the College's recreation ground across them",
    source: 'OS 1:10,560 National Grid sheet, about 1960 (NLS tiles): fields, "Spring", "Stone"; no house',
    confidence: 'medium',
    keepNumbers: true,
  },
  {
    id: 'townstal-rock-park-east',
    // Inside the old road's curve, east of Rock Park's close (which the sheet has, its houses round a green).
    ring: [
      [-1255, 630],
      [-1175, 630],
      [-1175, 745],
      [-1255, 745],
    ],
    ground: 'field',
    hedged: false,
    was: 'a field inside the curve of the old road, its boundary stones marked',
    source: 'OS 1:10,560 National Grid sheet, about 1960 (NLS tiles): "Stone", "Stones"',
    confidence: 'medium',
    keepNumbers: true,
  },
  {
    id: 'townstal-churchfields',
    // Churchfields and Churchfields West, between Townstal Pathfield's path and Victoria Road below the church.
    ring: [
      [-1375, 270],
      [-1260, 300],
      [-1185, 310],
      [-1110, 318],
      [-1095, 335],
      [-1092, 372],
      [-1105, 420],
      [-1160, 450],
      [-1290, 445],
      [-1375, 335],
    ],
    ground: 'field',
    hedged: false,
    was: "fields below St Clement's church and the allotments beside the Totnes road",
    source: 'OS 1:10,560 National Grid sheet, about 1960 (NLS tiles): fields, "Allot Gdns", the milestone "Dartmouth 1¼, Totnes 12"',
    confidence: 'medium',
    keepNumbers: true,
  },
  {
    id: 'townstal-nelson',
    // Nelson Road, Lord Nelson Drive, Mashford Avenue and Collingwood Close, north of the Britannia Avenue estate the
    // sheet has.
    ring: [
      [-1960, 470],
      [-1880, 440],
      [-1800, 430],
      [-1760, 415],
      [-1700, 395],
      [-1665, 420],
      [-1660, 480],
      [-1700, 560],
      [-1780, 590],
      [-1960, 590],
    ],
    ground: 'field',
    hedged: false,
    was: 'fields and allotments north of the Britannia Avenue estate',
    source: 'OS 1:10,560 National Grid sheet, about 1960 (NLS tiles): fields, "Allot Gdns"',
    confidence: 'medium',
    keepNumbers: true,
  },
  {
    id: 'thurlestone-grounds',
    // Thurlestone Gardens and The Keep Gardens: the grounds of Thurlestone College (a school) and of Woodford.
    ring: [
      [-945, 418],
      [-870, 425],
      [-800, 438],
      [-795, 470],
      [-870, 480],
      [-945, 470],
    ],
    ground: 'grass',
    was: "the grounds of Thurlestone College, a school, and of Woodford, a house in its garden",
    source: 'OS 1:10,560 National Grid sheet, about 1960 (NLS tiles): "Thurlestone College", "Woodford"',
    confidence: 'medium',
    keepNumbers: true,
  },
  {
    id: 'town-close-allotments',
    // Town Close, on the allotments between Fairview Road and Vicarage Hill.
    ring: [
      [-840, 332],
      [-760, 348],
      [-760, 385],
      [-840, 372],
    ],
    ground: 'grass',
    was: 'allotment gardens',
    source: 'OS 1:10,560 National Grid sheet, about 1960 (NLS tiles): "Allot Gdns"',
    confidence: 'medium',
    keepNumbers: true,
  },
];

/** Hedgebanks inside the field areas, between fields (assumed: fields of a few acres, as on the sheet round Townstal). */
export const FIELD_HEDGES: readonly (readonly Pt[])[] = [
  [[-1030, 531], [-1022, 596]],
  [[-905, 528], [-890, 600]],
  [[-1022, 566], [-905, 562]],
];

/**
 * Roads that were not there in June 1967, by name (and, where the name also covers an older road, by place): College
 * Way's new line across the valley from Townstal (opened 1969; its east end by Coronation Park is older and stays),
 * and the estate roads of the Mount Boone area.
 */
export const MODERN_ROADS: readonly { name: string; eMax?: number; source: string }[] = [
  { name: 'College Way', eMax: -490, source: 'not on the c. 1960 sheet across the valley; opened 1969 (verified report)' },
  { name: 'Mount Boone Way', source: 'not on the c. 1960 sheet; EPC bands from 1967-75' },
  { name: 'Redwalls Meadow', source: 'not on the c. 1960 sheet; EPC bands from 1976-82' },
  // handoff: (roads) Gull Britannia: the estate roads of Townstal's later estates (the areas townstal-* above), whole: a piece
  // left outside an area was a dead end into a field. Archway Drive's first 100 m keeps the old road's line, but the old
  // road beyond it is not in the data, so it goes too (docs/1967/roads.md).
  ...['Archway Drive', 'Hermitage Road', 'Mill Crescent', 'Creek Road', 'Badger Close'].map((name) => ({ name, source: 'not on the c. 1960 sheet: fields (townstal-archway)' })),
  ...['Churchfields', 'Churchfields West'].map((name) => ({ name, source: 'not on the c. 1960 sheet: fields and allotments (townstal-churchfields)' })),
  ...['Nelson Road', 'Lord Nelson Drive', 'Mashford Avenue', 'Collingwood Close'].map((name) => ({ name, source: 'not on the c. 1960 sheet: fields (townstal-nelson)' })),
  ...['Thurlestone Gardens', 'The Keep Gardens'].map((name) => ({ name, source: "not on the c. 1960 sheet: Thurlestone College's grounds (thurlestone-grounds)" })),
  { name: 'Town Close', source: 'not on the c. 1960 sheet: allotments (town-close-allotments)' },
];

/**
 * Gull Britannia (kingswear3): unnamed service roads of today's data that were not there in 1967, each found by a point
 * of its line (within 1.5 m of one of its vertices).
 */
export const MODERN_ROADS_AT: readonly { at: Pt; source: string }[] = [
  { at: [40, 102], source: "a lane of today's car park on Kingswear's wharf, beside the train shed (the wharf of 1967 was the railway's: kingswear-wharf above)" },
  { at: [4, 91], source: "a lane of today's car park at the wharf's south end, by the station pontoon's bridge" },
  // Darthaven Marina's lanes across the goods yard (the marina is of the 1970s: docs/1967/kingswear-audit.md); from the
  // air they read as a car park's markings over the yard.
  { at: [261, 247], source: "the marina's lane round the turntable's site, across the goods yard" },
  { at: [294, 273], source: "the marina's lane across the yard's north sidings" },
  { at: [335, 331], source: "the marina's lane down to its pontoons, at the yard's north end" },
  { at: [266, 315], source: "the marina's lane along the yard's north end to its boatyard" },
  // (the lead, D85) The footway along Town Jetty's arm, of 1986, went out with the jetty (src/gull/view/river1967.ts
  // MODERN_FIXED_NAMED): left in, it lay as a pale strip on a causeway of mud from the quay's top out over the bed, which
  // File 3's low water showed beside the station's own jetty. Nobody walked it, and taking it out moves no walker, no
  // vehicle and no parked car. The 13 m of footway that led to it across the quay stays, as a path to the river wall:
  // a walker is dealt to it, and taking it out re-deals 42 of the 312 all over the town.
  // (noss2) The marina's lanes and walkways at Noss, through the works, over the siding and out on the creek's mud. The lane
  // from the bridge over the railway down to the quay stays: the sheet of about 1960 has both (docs/1967/noss.md).
  { at: [-156, 2086], source: "the marina's lane along the point, through the works' north range" },
  { at: [-229, 2034], source: "the marina's lane along today's shore, out over the mud of 1967" },
  { at: [-132, 1973], source: "the marina's lower lane by the bay, along the line of the siding" },
  { at: [-130, 2122], source: "the marina's lane round the yard north of the works, through its north arm" },
  { at: [-133, 2045], source: "the marina's lane between the works and the offices" },
  { at: [-79, 2130], source: "the marina's lane over what was Noss Creek" },
  { at: [-47.9, 1936.8], source: "the footway across the railway at Noss, on the level: the sheet has the track's bridge there" },
  { at: [-277, 2123], source: "the marina's walkways off the point" },
  { at: [-271, 2122], source: "the marina's walkways off the point" },
  { at: [-244, 2168], source: "the marina's walkway off the north yard's corner" },
  { at: [-243.3, 348.8], source: "the footway along Town Jetty's arm (the jetty is of 1986), south of Dartmouth station's own jetty" },
];

/** Whether a named road (its polyline) is one of MODERN_ROADS, or any road is one of MODERN_ROADS_AT. */
export function modernByName(name: string | undefined | null, line: readonly Pt[]): boolean {
  // handoff: (kingswear3) Gull Britannia: by place (era1967's road filter reads this).
  if (MODERN_ROADS_AT.some((m) => line.some((p) => Math.hypot(p[0] - m.at[0], p[1] - m.at[1]) < 1.5))) return true;
  if (!name) return false;
  return MODERN_ROADS.some((m) => m.name === name && (m.eMax === undefined || line.every((p) => p[0] <= m.eMax!)));
}

/** A building of June 1967 that today's data does not have, in the data's own form (src/app/geoLoader.ts). */
export interface Building67 {
  id: string;
  r: [number, number][];
  /** Base, eaves and top (m ODN); roof 'g' gabled along `d` (compass degrees) or 'f' flat. */
  b: number;
  e?: number;
  t: number;
  s: 'g' | 'f';
  d?: number;
  n: string | null;
  c: string | null;
  /** (was67) Added after the town's numbers were settled: numbered after Sandquay's, so that none of theirs moves. */
  late?: true;
  source: string;
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Buildings that stood in June 1967 on ground today's buildings took later (their footprints from the c. 1960 six-inch
 * sheet, fitted inside the space today's removed buildings leave, so nothing kept is overlapped). Heights assumed.
 */
export const BUILDINGS_1967: readonly Building67[] = [
  {
    id: 'cinema',
    // Zion Place, where the clinic of about 1990 stands (its footprint: the sheet shows a building of the same extent).
    r: [[-436.2, 511.9], [-430.9, 517.4], [-439.9, 526.0], [-438.8, 527.2], [-444.7, 532.8], [-448.4, 528.9], [-448.9, 529.4], [-453.5, 524.7], [-442.1, 513.9], [-440.3, 515.8]],
    b: 2.6,
    e: 9.5,
    t: 13,
    s: 'g',
    d: 315,
    n: 'The Cinema',
    c: 'cinema',
    source: 'OS six-inch sheet about 1960; the cinema at Zion Place, demolished 1987 (DHRG via the verified report)',
    confidence: 'medium',
  },
  {
    id: 'paint-works',
    // The block on the sheet at about (-289 to -259, 679-717), less the corner where a building today's data keeps stands.
    r: [[-273, 678.5], [-258.5, 678.5], [-258.5, 705.5], [-273, 705.5]],
    b: 2.9,
    e: 7.5,
    t: 10.5,
    s: 'g',
    d: 0,
    n: null,
    c: 'garage', // (roofs12, H-9) no sashes, no house door and no stack by rule: ./works67Kit.ts hangs its doors and lights
    source: 'OS six-inch sheet about 1960; the paint works of 1930-61, empty or let by 1967 (assumed)',
    confidence: 'medium',
  },
  {
    id: 'paint-works-north',
    r: [[-288.5, 706.5], [-258.5, 707], [-257.5, 714.5], [-288.5, 713.8]],
    b: 2.9,
    e: 6.5,
    t: 9,
    s: 'g',
    d: 90,
    n: null,
    c: 'garage', // (roofs12, H-9) no sashes, no house door and no stack by rule: ./works67Kit.ts hangs its doors and lights
    source: 'OS six-inch sheet about 1960',
    confidence: 'medium',
  },
  {
    id: 'boatel',
    // Lee Court's footprint (its west wall drawn in off its neighbour's): on the sheet, a building of about that extent on the old gasworks site.
    r: [[-272.8, 653.2], [-270.4, 651.5], [-259.9, 647.0], [-257.1, 652.6], [-256.3, 668.9], [-272.6, 670.6]],
    b: 3.0,
    t: 9.2,
    s: 'f',
    n: null,
    c: null,
    source: 'OS six-inch sheet about 1960; the Boatel on the gasworks site in the 1960s (DHRG via the verified report); its form assumed',
    confidence: 'low',
  },
  {
    id: 'works-shed',
    // Mayflower Court's footprint, lower: sheds along the Embankment on the sheet.
    r: [[-269.9, 627.4], [-259.9, 647.0], [-270.4, 651.5], [-280.0, 633.0], [-283.7, 628.4], [-275.0, 620.7]],
    b: 2.8,
    t: 7.6,
    s: 'f',
    n: null,
    c: 'garage', // (roofs12, H-9) no sashes, no house door and no stack by rule: ./works67Kit.ts hangs its doors and lights
    source: 'OS six-inch sheet about 1960',
    confidence: 'medium',
  },
  {
    id: 'embankment-store',
    // The long, narrow building against the Embankment on the sheet (today's community greenhouse).
    r: [[-266.4, 596.1], [-269.3, 596.6], [-275.6, 569.8], [-272.4, 569.1]],
    b: 2.9,
    e: 5.8,
    t: 7.4,
    s: 'g',
    d: 13,
    n: null,
    c: 'garage', // (roofs12, H-9) no sashes, no house door and no stack by rule: ./works67Kit.ts hangs its doors and lights
    source: 'OS six-inch sheet about 1960',
    confidence: 'medium',
  },
  {
    // Gull Britannia (kingswear2): the end of the Fore Street terrace above the yard, where Marina View Apartments
    // stand today (taken out by an earlier round, which left a gap in the row): between the terrace's last house and
    // the next row's first, at the terrace's own heights (docs/1967/kingswear-audit.md §1).
    id: 'kingswear-terrace-end',
    // Drawn in 0.25 m off its neighbours' shared corners.
    r: [[191.5, 155.8], [195.3, 149.9], [218.2, 163.3], [215.6, 168.6]],
    b: 16.5,
    e: 25,
    t: 28,
    s: 'g',
    d: 60,
    n: null,
    c: null,
    source: 'OS six-inch sheet about 1960 (hatched solid from (200, 150) to (216, 168), continuing the terrace); the 25-inch sheet about 1904 (houses there)',
    confidence: 'medium',
  },
  {
    // Gull Britannia: (was67, R-15) the church hall on the plot of the arts centre of the 2000s, its gable to Flavel
    // Place opposite the church. Flat here, drawn as one pitched range (./was67.ts RECAST_1967), which has no windows
    // by rule: its metal ones are hung on it.
    id: 'flavel-hall',
    r: [[0, 0], [HALL_SIZE.l, 0], [HALL_SIZE.l, HALL_SIZE.w], [0, HALL_SIZE.w]].map(([x, y]) => at(HALL, x!, y!)),
    b: 2.4,
    t: 9.5,
    s: 'f',
    n: null,
    c: 'garage',
    late: true,
    source: 'DHRG on the Flavel church: a hall of the 1950s on the site of its bombed Sunday school; where on the plot, and how large, is a guess',
    confidence: 'low',
  },
];

/**
 * Gull Britannia (kingswear2): Kingswear's houses of today's data that stood on neither the six-inch sheet of about 1960
 * nor the 25-inch of about 1904 (docs/1967/kingswear-audit.md §1, "Drawn but not there about 1960"): bungalows, detached
 * houses, garages and a block of flats on the hill's old gardens and allotments. A point inside each footprint, and its
 * index in today's data when this was written (`was`, for the test). They go as an area marked keepNumbers does: each
 * keeps its number, so every other house keeps its front (src/gull/view/era1967.ts). Confidence medium: the sheet's
 * revision date is not printed, and a house built between it and June 1967 would wrongly be among these.
 */
export const KINGSWEAR_LATER: readonly { at: Pt; was: number }[] = [
  { at: [202.5, -122.3], was: 3874 },
  { at: [234.1, -87.5], was: 3857 },
  { at: [190.6, -86.5], was: 3879 },
  { at: [291.6, -80.5], was: 3840 },
  { at: [133.4, -70.8], was: 3557 },
  { at: [302.5, -63.2], was: 3835 },
  { at: [239.4, -59.8], was: 3858 },
  { at: [398.6, -50.7], was: 3810 },
  { at: [220.0, -45.2], was: 3869 },
  { at: [317.5, -43.9], was: 3832 },
  { at: [402.3, -35.5], was: 3811 },
  { at: [73.7, -23.8], was: 3576 },
  { at: [335.6, -22.6], was: 3828 },
  { at: [305.0, -11.1], was: 3836 },
  { at: [288.1, -0.9], was: 3844 },
  { at: [207.3, 11.2], was: 3872 },
  { at: [319.0, 22.4], was: 3833 },
  { at: [147.2, 40.3], was: 3551 },
  { at: [230.2, 42.7], was: 3866 },
  { at: [167.4, 57.8], was: 3542 },
  { at: [117.5, 60.4], was: 3562 },
  { at: [189.9, 61.3], was: 3877 },
  { at: [221.6, 72.6], was: 3868 },
  { at: [384.6, 78.3], was: 3815 },
  { at: [142.5, 85.5], was: 3554 },
  { at: [139.2, 98.2], was: 3555 },
  { at: [157.9, 97.7], was: 3548 },
  { at: [238.7, 109.0], was: 3856 },
  { at: [299.9, 111.0], was: 3837 },
  { at: [410.2, 111.9], was: 3804 },
  { at: [255.7, 125.1], was: 3854 },
  { at: [274.1, 127.7], was: 3847 },
  { at: [289.1, 133.6], was: 3845 },
  { at: [218.0, 139.8], was: 3721 },
  { at: [390.7, 171.1], was: 3769 },
  { at: [342.6, 176.1], was: 3755 },
  { at: [379.9, 290.2], was: 3766 },
  // Gull Britannia: (agent contour; owner, 15 Dec 2026: "Spittis Park and Orchard Park on lower contour road are not
  // historically accurate") the houses along Lower and Higher Contour Roads, Wood Lane and Upper Wood Lane on neither
  // sheet, at two registrations of the sheet of about 1960 (docs/1967/kingswear-sixth.md §4): one between Wood Lane and
  // Lower Contour Road, and fifteen on the slope north-east of the village, where both sheets have strip gardens and
  // plots. Confidence as above (medium; low for which of them carry the two names, which no source reached gives).
  { at: [422.2, 236.8], was: 3779 },
  { at: [517.4, 265.6], was: 3906 },
  { at: [547.5, 294.9], was: 3911 },
  { at: [564.0, 383.0], was: 3915 },
  { at: [596.7, 303.1], was: 3923 },
  { at: [611.1, 312.2], was: 3933 },
  { at: [622.6, 351.1], was: 3934 },
  { at: [631.0, 446.7], was: 3940 },
  { at: [648.2, 434.1], was: 3942 },
  { at: [656.3, 470.5], was: 3949 },
  { at: [685.3, 430.1], was: 3958 },
  { at: [691.2, 415.0], was: 3960 },
  { at: [647.8, 281.3], was: 3946 },
  { at: [666.7, 277.8], was: 3951 },
  { at: [686.5, 310.7], was: 3959 },
  { at: [745.0, 295.5], was: 3973 },
  // (was67) Blank or garden on the same sheet (docs/1967/buildings-record.md): R-61, by the river and on the way up;
  { at: [262.0, 28.9], was: 3850 }, // k 3761
  { at: [260.4, -10.6], was: 3852 }, // k 3763
  { at: [283.0, 107.1], was: 3846 }, // k 3757
  { at: [215.8, -105.2], was: 3870 }, // k 3781
  { at: [226.2, -144.7], was: 3863 }, // k 3774
  { at: [134.8, -116.4], was: 3556 }, // k 3480
  // R-62, up the hill;
  { at: [339.1, -63.0], was: 3829 }, // k 3740
  { at: [409.4, -46.5], was: 3805 }, // k 3716
  { at: [367.5, -36.8], was: 3818 }, // k 3729
  { at: [389.3, 146.6], was: 3768 }, // k 3679
  { at: [429.1, 125.0], was: 3802 }, // k 3713
  { at: [424.0, 67.4], was: 3803 }, // k 3714
  { at: [479.8, 26.4], was: 3797 }, // k 3708
  { at: [375.0, 217.8], was: 3763 }, // k 3674
  { at: [464.0, 298.6], was: 3792 }, // k 3703
  { at: [186.9, -42.8], was: 3880 }, // k 3791
  // R-63, a garage by the running line. (The other, k 3471 at (155, -33), stays: a private garage of the 1960s the
  // sheet would not have; out, the street's pavement runs on through the old wall beside it.)
  { at: [65.5, -23.9], was: 3579 }, // k 3503
];

/** Whether a footprint is one of KINGSWEAR_LATER (built after about 1960). */
export function kingswearLater(ring: Ring): boolean {
  let e0 = Infinity;
  let e1 = -Infinity;
  let n0 = Infinity;
  let n1 = -Infinity;
  for (const [e, n] of ring) {
    e0 = Math.min(e0, e);
    e1 = Math.max(e1, e);
    n0 = Math.min(n0, n);
    n1 = Math.max(n1, n);
  }
  if (e1 < 60 || e0 > 760 || n1 < -150 || n0 > 480) return false; // (contour) out to the contour roads' north-east end
  return KINGSWEAR_LATER.some((x) => x.at[0] > e0 && x.at[0] < e1 && x.at[1] > n0 && x.at[1] < n1 && inside(ring, x.at[0], x.at[1]));
}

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

/**
 * Gull Britannia (kingswear3): Kingswear station's island platform and its roads, from the buffers to the yard (3.5 m
 * west of the release road to 3 m east of platform 2's road): no garden tree or shrub. The tree plan took the platform
 * for a garden and stood a conifer on it beside the running-in board, at about (108, 124).
 */
export const STATION_TREELESS: Ring = [
  [20, 63],
  [10, 73],
  [102, 134],
  [128, 152],
  [153, 174],
  [170, 195],
  [187, 220],
  [209, 221],
  [190, 189],
  [162, 157],
  [138, 136],
  [109, 116],
  [81, 97],
  [56, 80],
];

/** Whether (e, n) lies on 1967 ground with no garden trees: a yard, a field (its hedges are drawn), a tarred plot. */
export function treelessAt(e: number, n: number): boolean {
  // (loadtime) Asked some hundred thousand times as the woods are planted: each ring behind its box, and only near one.
  treeless ??= [...AREAS.filter((a) => a.ground !== 'grass').map((a) => a.ring), STATION_TREELESS].map((ring) => ({ ring, box: boxOf(ring) }));
  return treeless.some(({ ring, box }) => inBox(box, e, n) && inside(ring, e, n)) || nossShedAt(e, n);
}
let treeless: { ring: Ring; box: RingBox }[] | undefined;
let areaBoxes: RingBox[] | undefined;

/** (loadtime) A ring's box, a centimetre larger all round: outside it `inside` is never true. */
type RingBox = readonly [e0: number, e1: number, n0: number, n1: number];
function boxOf(ring: Ring): RingBox {
  const es = ring.map((p) => p[0]);
  const ns = ring.map((p) => p[1]);
  return [Math.min(...es) - 0.01, Math.max(...es) + 0.01, Math.min(...ns) - 0.01, Math.max(...ns) + 0.01];
}
const inBox = (b: RingBox, e: number, n: number): boolean => e >= b[0] && e <= b[1] && n >= b[2] && n <= b[3];

/** The area (if any) whose ring holds (e, n) and that clears buildings / roads. */
export function clearedAt(e: number, n: number, what: 'buildings' | 'roads'): Area | undefined {
  const boxes = (areaBoxes ??= AREAS.map((a) => boxOf(a.ring)));
  return AREAS.find((a, i) => a[what] !== false && inBox(boxes[i]!, e, n) && inside(a.ring, e, n));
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
  // Gull Britannia (kingswear6): what is laid is ./kingswearRoads67.ts roads1967 (smooth, each out of its parent by a
  // turnout); these are its points, kept for a test that builds the yard without the railway's lines.
  { id: 'wharf', line: [[100, 153], [135, 177], [172, 221], [200, 270], [224, 320]], buffer: false },
  { id: 'turntable-road', line: [[192, 198], [225.4, 236.6]], buffer: false },
  { id: 'carriage-1', line: [[235.5, 253.2], [254.2, 301.9]], buffer: true },
  { id: 'carriage-2', line: [[238.0, 251.9], [260.9, 282.3]], buffer: true },
  { id: 'yard-1', line: [[239.8, 250.1], [266.7, 271.1]], buffer: true },
];

/**
 * Gull Britannia (kingswear3): the wharf's timber jetty, out from the wall into deep water (about 5 to 8 m below datum),
 * an approach and a T-head along the stream, decked at the wharf's level, on timber piles. Its form is that of the
 * jetty Aerofilms photographed off the station's wharf in 1928, colliers alongside (Britain from Above EPW024180 and
 * EPW024212: E, read for form only); the 25-inch sheet of about 1904 has a jetty and two cranes off the yard
 * (docs/1967/kingswear-audit.md §3: E). That it still stood in June 1967, three years after the wharf closed to
 * freight, is assumed (A): no source of the 1960s was reached. No crane is drawn (A: none is known after 1964).
 * `root` is on the wharf wall (src/render/ground67/areas.ts KINGSWEAR_WHARF_WALL); bearings are compass degrees.
 */
export const WHARF_JETTY = { root: [53, 146] as Pt, bearing: 318, length: 30, width: 4.2, head: { length: 32, width: 7 }, deck: 4.35 } as const;

/** The jetty as two rectangles (approach, head), for the river's checks and the drawing: centre, bearing, length, width. */
export function jettyParts(): { e: number; n: number; bearing: number; length: number; width: number; ring: Pt[] }[] {
  const J = WHARF_JETTY;
  const t = (J.bearing * Math.PI) / 180;
  const ue = Math.sin(t);
  const un = Math.cos(t);
  const rect = (e: number, n: number, bearing: number, length: number, width: number) => {
    const b = (bearing * Math.PI) / 180;
    const ae = Math.sin(b);
    const an = Math.cos(b);
    const ring: Pt[] = [
      [e - ae * (length / 2) + an * (width / 2), n - an * (length / 2) - ae * (width / 2)],
      [e + ae * (length / 2) + an * (width / 2), n + an * (length / 2) - ae * (width / 2)],
      [e + ae * (length / 2) - an * (width / 2), n + an * (length / 2) + ae * (width / 2)],
      [e - ae * (length / 2) - an * (width / 2), n - an * (length / 2) + ae * (width / 2)],
    ];
    return { e, n, bearing, length, width, ring };
  };
  const [re, rn] = J.root;
  const approach = rect(re + (ue * J.length) / 2, rn + (un * J.length) / 2, J.bearing, J.length + 0.5, J.width);
  const he = re + ue * (J.length + J.head.width / 2);
  const hn = rn + un * (J.length + J.head.width / 2);
  const head = rect(he, hn, (J.bearing + 90) % 360, J.head.length, J.head.width);
  return [approach, head];
}

/** The turntable's pit: about 20 m across on the sheet; 65 ft (19.8 m) assumed (the yard turned the express engines). */
export const TURNTABLE = { e: 232, n: 244, r: 9.9 };

/** A wagon's kind: an empty open, an open loaded with coal, an open under a tarpaulin, a van, a brake van. */
export type WagonKind = 'open' | 'coal' | 'sheeted' | 'van' | 'brake';

/**
 * Wagons standing on the sidings in June 1967 (assumed: the yard closed to goods in 1965, but the research expects
 * "stored wagons" on the idle sidings; Gull Britannia (agent grounds): rakes rather than four on their own, so the yard
 * reads from the air as a yard). Stored and empty, as the yard was two years after its last goods train: wooden-bodied
 * opens, some sheeted against the rain; a rake of vans; a brake van at the end of each rake. (The `coal` kind is kept
 * for a loaded open but none is placed: no coal came by rail after the wharf closed to freight in 1964.) `wharf-road` is the line of rails flush in the wharf
 * road's setts (src/render/ground67/areas.ts WHARF_RAILS). Distance along the line (m), about 6.4 m a wagon.
 */
export const WAGONS: readonly { siding: string; s: number; kind: WagonKind }[] = [
  // Gull Britannia (kingswear6): the yard's roads are spokes of the turntable now (./kingswearRoads67.ts), measured
  // from its rim; no wagon stands within 5 m of the rim, where the spokes are closer than 3.3 m.
  { siding: 'yard-1', s: 10.5, kind: 'open' },
  { siding: 'yard-1', s: 16.9, kind: 'open' },
  { siding: 'yard-1', s: 23.3, kind: 'van' },
  { siding: 'yard-1', s: 29.6, kind: 'brake' },
  { siding: 'wharf', s: 49, kind: 'open' },
  { siding: 'wharf', s: 55.4, kind: 'sheeted' },
  { siding: 'wharf', s: 61.8, kind: 'open' },
  { siding: 'wharf', s: 68.2, kind: 'sheeted' },
  { siding: 'wharf', s: 79, kind: 'open' },
  { siding: 'wharf', s: 85.4, kind: 'sheeted' },
  { siding: 'wharf', s: 125, kind: 'brake' },
  { siding: 'carriage-1', s: 14, kind: 'van' },
  { siding: 'carriage-1', s: 20.4, kind: 'van' },
  { siding: 'carriage-1', s: 26.8, kind: 'van' },
  { siding: 'carriage-1', s: 33.6, kind: 'brake' },
  { siding: 'carriage-2', s: 12, kind: 'sheeted' },
  { siding: 'carriage-2', s: 18.4, kind: 'open' },
  { siding: 'carriage-2', s: 24.8, kind: 'open' },
  { siding: 'wharf-road', s: 55, kind: 'sheeted' },
  { siding: 'wharf-road', s: 61.4, kind: 'open' },
  { siding: 'wharf-road', s: 67.8, kind: 'open' },
];

/** The wharf road's flush rails (as src/render/ground67/areas.ts WHARF_RAILS): wagons stand on them, no track is drawn. */
export const WHARF_ROAD: readonly Pt[] = [
  [30, 107],
  [52, 123],
  [76, 139],
  [100, 153],
];

/**
 * What lies about the wharf and the yard (assumed; typical of a country goods yard and a coal wharf; no source places
 * them): a coal merchant's bays beside the wharf siding (E: that a merchant stayed on, supplied by road), a stack of old sleepers, oil drums, fish boxes, crates and a
 * four-wheeled platform barrow. `s` along the named line, `c` metres to its left (positive) or right.
 */
export const YARD_THINGS: readonly { line: 'wharf' | 'wharf-road' | 'yard-1' | 'carriage-2'; s: number; c: number; kind: 'coal-bay' | 'sleepers' | 'drums' | 'fish-boxes' | 'crates' | 'barrow' }[] = [
  { line: 'wharf', s: 95, c: 6.5, kind: 'coal-bay' },
  { line: 'wharf', s: 102, c: 6.5, kind: 'coal-bay' },
  { line: 'wharf', s: 109, c: 6.5, kind: 'coal-bay' },
  { line: 'wharf', s: 41, c: 5.5, kind: 'drums' },
  { line: 'wharf', s: 71, c: -4.5, kind: 'crates' },
  { line: 'wharf-road', s: 40, c: 4.5, kind: 'fish-boxes' },
  { line: 'wharf-road', s: 46, c: 4.8, kind: 'fish-boxes' },
  { line: 'wharf-road', s: 78, c: 4.2, kind: 'barrow' },
  { line: 'wharf-road', s: 80, c: -4.5, kind: 'crates' },
  { line: 'yard-1', s: 10, c: 4.5, kind: 'sleepers' },
  { line: 'yard-1', s: 31, c: -4.5, kind: 'drums' },
];

/** Yard lamps: tall posts with a lantern (Western Region pattern, assumed). */
export const LAMPS: readonly Pt[] = [
  // Gull Britannia (kingswear6): each moved the least it takes to stand 2.8 m from every road of 1967 (one stood in
  // platform 2's four-foot, one beside the wharf's road).
  [197.2, 211.2],
  [226, 230],
  [262.7, 279.8],
  [252, 304],
  [142.2, 184.7],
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

// ------------------------------------------------------------------ Kingswear's terraces (agent kingswear)

/**
 * Kingswear's Victorian terraces that today's data gives flat tops (no roof tagged): they stood under pitched slate
 * roofs (no flat-roofed terrace is known in the village in 1967). Each keeps its top; its eaves come down by `rise`
 * and the ridge runs on the footprint's long axis (docs/1967/kingswear.md §3). A point inside each footprint (e, n).
 * Confidence medium (A).
 */
export const KINGSWEAR_ROOFS: readonly { at: Pt; rise: number; what: string }[] = [
  { at: [158, 129], rise: 3.0, what: 'the terrace above the station on Fore Street' },
  { at: [91, 84], rise: 3.0, what: 'the block on Fore Street by the station' },
  { at: [268, 183], rise: 3.0, what: 'the terrace on Lower Contour Road at Brixham Road' },
  { at: [273, 217], rise: 3.0, what: 'the terrace below Lower Contour Road over the yard' },
  { at: [346, 210], rise: 3.0, what: 'the block on Lower Contour Road' },
];

/**
 * Gull Britannia (kingswear5): one range of a house drawn as its parts (KINGSWEAR_HOUSES): a rectangle `w` m wide about
 * the line from `a` to `b`, its eaves `eaves` m above the building's base, under a hipped (`h`) or a gabled (`g`) slate
 * roof pitched at `pitch` degrees, the ridge along a→b.
 */
export interface HousePart {
  a: Pt;
  b: Pt;
  w: number;
  eaves: number;
  roof: 'h' | 'g';
  pitch: number;
  /** (the lead, O-22) Its own ground above the building's base (m), where the building climbs a hill: `eaves` is from there. */
  base?: number;
  /** (the lead, O-22) Its storeys from its ground to its eaves, where they are not the town's 2.8 m. */
  floors?: number;
  /** (was67) A shed or a store: no windows by rule (what it has is hung on it) and no chimney. */
  shed?: true;
}

/**
 * Gull Britannia (kingswear5): Kingswear's flat-topped houses of today's data (D44), each drawn as the ranges a house of
 * its width had under slate: a hipped roof, a double pile with a valley, a main range with a lower wing. A point
 * inside each footprint (`at`) and its number (`k`, for the test). Every one stands on both the six-inch sheet of about
 * 1960 and the 25-inch of about 1904 (NLS, read for positions only: docs/1967/kingswear-fifth.md); the parts follow the
 * sheets' outlines, so where today's footprint is larger than what the sheet of about 1960 hatches (3738, 3762's gap)
 * only what it hatches is drawn. Drawing only: the list of buildings is unchanged and no house is renumbered; the
 * heights change, so the bake follows. Forms and heights are A, but for Kittery Court (V: list entry 1308826, "three
 * storeys", "gabled and hipped ends", "wing to north ... at right angles to main range, lower").
 */
export const KINGSWEAR_HOUSES: readonly { at: Pt; k: number; what: string; parts: readonly HousePart[] }[] = [
  // Gull Britannia (kingswear6, O-62): Spittis Park, the terrace of the 1930s on the bank above Lower Contour Road
  // (src/render/fabric/listed.ts thirtiesTerraces): twelve houses in three blocks of four, each a step higher up the
  // bank, two storeys under hipped red tile (A). It was a gabled block of three storeys (KINGSWEAR_ROOFS took it for a
  // Victorian terrace).
  {
    at: [405.4, 262.7],
    k: 3684,
    what: 'Spittis Park: a terrace of the 1930s above Lower Contour Road, in three blocks of four stepping up the bank',
    parts: [
      { a: [372.7, 246.05], b: [394.52, 257.13], w: 7.2, base: 2.0, eaves: 5.6, roof: 'h', pitch: 30, floors: 2 },
      { a: [394.52, 257.13], b: [416.33, 268.22], w: 7.2, base: 3.6, eaves: 5.6, roof: 'h', pitch: 30, floors: 2 },
      { a: [416.33, 268.22], b: [438.15, 279.3], w: 7.2, base: 3.8, eaves: 5.6, roof: 'h', pitch: 30, floors: 2 },
    ],
  },
  {
    at: [33, -45],
    k: 3510,
    what: 'Kittery Court: the main range along the river, three storeys, hipped; the older wing to the north, lower and gabled',
    parts: [
      { a: [29.5, -36.5], b: [43.1, -61.6], w: 12.5, eaves: 9.0, roof: 'h', pitch: 30 },
      { a: [31.23, -41.47], b: [41.92, -37.24], w: 9, eaves: 6.2, roof: 'g', pitch: 40 },
    ],
  },
  {
    at: [0, 25],
    k: 3531,
    what: 'the house above the Yacht Club: a hipped main range along the slope and a lower hipped wing to the south',
    parts: [
      { a: [-15.5, 25.0], b: [10.9, 25.7], w: 10.6, eaves: 6.2, roof: 'h', pitch: 30 },
      { a: [-9.5, 9.9], b: [-9.6, 20.5], w: 11, eaves: 5.0, roof: 'h', pitch: 30 },
    ],
  },
  {
    at: [155, -109],
    k: 3470,
    what: 'a pair of villas under one hipped roof on Priory Street (two houses on the sheet of 1904)',
    parts: [{ a: [145.4, -105.2], b: [165.7, -112.8], w: 14, eaves: 6.6, roof: 'h', pitch: 30 }],
  },
  {
    at: [230, -120],
    k: 3762,
    what: 'Riversea and its neighbour: two houses on both sheets, a gap between, the larger with a gabled back wing',
    parts: [
      { a: [220.0, -120.45], b: [258, -121.0], w: 8.1, eaves: 9.5, roof: 'h', pitch: 35 },
      { a: [219.8, -127.7], b: [243.3, -128.0], w: 7, eaves: 8.0, roof: 'g', pitch: 35 },
      { a: [265, -121.1], b: [286.25, -121.5], w: 7.2, eaves: 9.5, roof: 'h', pitch: 35 },
    ],
  },
  {
    at: [228, -8],
    k: 3776,
    what: 'a house above Beacon Road: a gabled main range and a narrow lower wing behind',
    parts: [
      { a: [216.05, -5.9], b: [241.25, -12.8], w: 11, eaves: 5.6, roof: 'g', pitch: 35 },
      { a: [219.4, -1.8], b: [222.1, 10.4], w: 5.2, eaves: 4.8, roof: 'g', pitch: 40 },
    ],
  },
  {
    at: [190, 12],
    k: 3789,
    what: 'a detached house as a double pile: two gabled ranges side by side with a valley between, the east one a little forward',
    parts: [
      { a: [182.51, 9.35], b: [187.06, 21.73], w: 8.75, eaves: 5.6, roof: 'g', pitch: 35 },
      { a: [190.58, 5.75], b: [198.07, 26.1], w: 8.95, eaves: 5.6, roof: 'g', pitch: 35 },
    ],
  },
  {
    at: [342, 58],
    k: 3738,
    what: 'the house on Higher Contour Road: its south-east half, which the sheet of about 1960 hatches, hipped',
    parts: [{ a: [335.16, 64.23], b: [345.59, 53.05], w: 13.5, eaves: 6.2, roof: 'h', pitch: 30 }],
  },
];

/**
 * Gull Britannia: (the lead, O-11) Dartmouth's flat-topped blocks that are listed buildings round a yard, each drawn as
 * the ranges its list entry describes, as KINGSWEAR_HOUSES are (src/render/fabric/listed.ts gives each its walling).
 * What an entry calls a later extension is left out, so part of each outline is open yard. Where each range stands in
 * its outline, its depth and its heights are E (docs/1967/landmarks-audit.md §12). The roofs are in the grids: a change
 * is a bake.
 */
export const TOWN_BLOCKS: readonly { at: Pt; k: number; what: string; parts: readonly HousePart[] }[] = [
  {
    at: [-450, 503],
    k: 2747,
    what: 'the Sail Loft on Foss Street and Broadstone House: the old warehouse east and west, two storeys since the war; the brick house of three storeys facing its garden; the lower crosswing between them',
    parts: [
      { a: [-459.96, 495.13], b: [-439.77, 503.35], w: 7.2, eaves: 5.9, roof: 'g', pitch: 35 },
      { a: [-459.85, 503.4], b: [-454.94, 512.68], w: 9.1, eaves: 8.7, roof: 'h', pitch: 30 },
      { a: [-451.78, 502.52], b: [-448.97, 507.82], w: 6, eaves: 5.9, roof: 'h', pitch: 35 },
    ],
  },
  {
    at: [-286, 945],
    k: 3177,
    what: 'the Floating Bridge Inn and the two houses beside it on Coombe Road: one long range of two storeys along the road (the extensions behind are later)',
    parts: [{ a: [-302.2, 932.54], b: [-269.8, 946.64], w: 7.5, eaves: 5.9, roof: 'g', pitch: 38 }],
  },
  // Gull Britannia (ground7, X-9): the South Embankment between Oxford Slip and the cottage hospital's north range. Today's data has four
  // flat-topped outlines there that read as offices of today from File 1's first minutes (the seventh review's "flat
  // white block with plain blue windows"). The 25-inch sheet of about 1904 hatches each as old buildings, several to an
  // outline, and letters the cottage hospital; the six-inch sheet of about 1960 has the blocks built up as before (NLS,
  // read for positions only: docs/1967/ground7.md). Drawn as the ranges such buildings had under slate. Forms and
  // heights are A; the outlines, their numbers and the list of buildings are unchanged; the heights change, so the bake
  // follows. (The review's "long grey windowless block" on Swaffin's Slip, 3083, is left as it is: File 1's nest is on
  // its flat roof. D96.)
  {
    at: [-304, 211],
    k: 3120,
    what: 'the Embankment front south of the cottage hospital (today Dartmouth Court, of four storeys): a double pile of three storeys to the Embankment and two behind, gabled north and south',
    parts: [
      { a: [-299.05, 199.0], b: [-300.1, 222.8], w: 9.0, eaves: 8.6, roof: 'g', pitch: 35 },
      { a: [-308.45, 198.9], b: [-309.4, 222.8], w: 9.2, eaves: 6.0, roof: 'g', pitch: 35 },
    ],
  },
  {
    at: [-309, 232],
    k: 3107,
    what: 'the cottage hospital of 1894, its front block on the Embankment: three storeys to the river under a hipped roof, a two-storey wing behind',
    parts: [
      { a: [-305.0, 223.6], b: [-305.7, 238.6], w: 8.0, eaves: 8.6, roof: 'h', pitch: 35 },
      { a: [-309.2, 233.9], b: [-317.5, 233.9], w: 9.4, eaves: 6.0, roof: 'h', pitch: 35 },
    ],
  },
  {
    at: [-310, 247],
    k: 3103,
    what: "the cottage hospital's ward range, two storeys under a hipped roof, its end to the Embankment",
    parts: [{ a: [-323.4, 247.2], b: [-296.8, 247.0], w: 7.8, eaves: 6.0, roof: 'h', pitch: 35 }],
  },
  {
    at: [-306.5, 254.3],
    k: 3106,
    what: "the cottage hospital's north range, two storeys under a hipped roof",
    parts: [{ a: [-316.4, 254.8], b: [-296.6, 253.85], w: 6.0, eaves: 6.0, roof: 'h', pitch: 38 }],
  },
  // Gull Britannia (blocks): four more flat-topped outlines in old streets, each read on the 25-inch sheet of about
  // 1904 and the six-inch of about 1960 (NLS, for positions only: docs/1967/blocks.md). That each stood, and which
  // part of it, is E from the sheets; what it was, its storeys, eaves and pitch are A (guesses). No record names one.
  {
    at: [-326, 224],
    k: 3077,
    what: 'behind Lower Street and Oxford Slip: on the sheet of about 1904 buildings of several ages back to back, on that of about 1960 the same round a yard. A range of two storeys along the yard and another across its foot',
    parts: [
      { a: [-332.7, 220.6], b: [-333.2, 232.6], w: 7.0, eaves: 6.0, roof: 'g', pitch: 35 },
      { a: [-329.0, 223.9], b: [-314.3, 225.75], w: 6.0, eaves: 5.8, roof: 'g', pitch: 36 },
    ],
  },
  {
    at: [-497, 517],
    k: 2646,
    what: 'on the bank between Browns Hill and Clarence Hill: two rows of houses along the slope with a passage between, on both sheets (today a block of flats of five storeys, of no known date). Each row steps once down the hill',
    parts: [
      { a: [-505.23, 507.56], b: [-496.44, 512.33], w: 7.4, base: 3.6, eaves: 6.5, roof: 'g', pitch: 35 },
      { a: [-496.44, 512.33], b: [-487.56, 517.15], w: 7.4, eaves: 7.5, roof: 'g', pitch: 35 },
      { a: [-507.54, 516.21], b: [-499.98, 520.31], w: 7.0, base: 7.3, eaves: 6.4, roof: 'g', pitch: 35 },
      { a: [-499.98, 520.31], b: [-492.33, 524.46], w: 7.0, base: 4.8, eaves: 6.4, roof: 'g', pitch: 35 },
    ],
  },
  {
    at: [-490, 501],
    k: 2644,
    what: 'the wedge between Newport Street and Browns Hill, built up in old houses on both sheets: a range of three storeys up to the corner, a lower hipped end towards Foss Street, and two lower ranges up the hill behind',
    parts: [
      { a: [-496.17, 498.96], b: [-480.93, 505.03], w: 8.2, eaves: 8.2, roof: 'g', pitch: 35 },
      { a: [-484.5, 501.1], b: [-475.6, 500.2], w: 4.7, eaves: 5.9, roof: 'h', pitch: 41 },
      { a: [-498.9, 489.0], b: [-502.0, 500.4], w: 5.0, base: 1.0, eaves: 6.6, roof: 'g', pitch: 41 },
      { a: [-512.0, 494.7], b: [-503.5, 497.4], w: 6.0, base: 3.7, eaves: 5.2, roof: 'g', pitch: 36 },
    ],
  },
  {
    at: [-603, 386],
    k: 2478,
    what: 'on Roseville Street: the western half of the outline, which the sheet of about 1960 hatches as one block (the eastern half is open yard on both sheets, and is left so). A double pile of two storeys with a valley, gables to the street',
    parts: [
      { a: [-602.43, 376.93], b: [-608.65, 394.47], w: 8.2, eaves: 6.6, roof: 'g', pitch: 35 },
      { a: [-594.65, 379.69], b: [-601.4, 398.74], w: 8.2, eaves: 6.6, roof: 'g', pitch: 35 },
    ],
  },
  // Gull Britannia (plots12, H-6): the last five flat boxes of the old town that something else, or a part, stood for
  // (R-44, R-45), from the same two sheets read for positions only (docs/1967/plots12.md). Where a building stood is E from
  // the sheets; every storey, eaves and pitch is A. What the sheets leave blank of an outline is a yard, or grass.
  {
    at: [-405, 740.7],
    k: 2892,
    what: 'by Coronation Park: a row of four cottages at the west end, which the sheet of about 1904 letters "Cottages" and that of about 1960 still hatches; the rest of the outline (a block of flats of today) is open ground on both',
    parts: [
      { a: [-394.46, 739.76], b: [-399.83, 740.36], w: 8.2, base: 0.3, eaves: 5.4, roof: 'g', pitch: 35, floors: 2 },
      { a: [-399.83, 740.36], b: [-405.19, 740.96], w: 8.2, base: 0.3, eaves: 5.4, roof: 'g', pitch: 35, floors: 2 },
      { a: [-405.19, 740.96], b: [-410.56, 741.56], w: 8.2, base: 0.3, eaves: 5.4, roof: 'g', pitch: 35, floors: 2 },
      { a: [-410.56, 741.56], b: [-415.93, 742.16], w: 8.2, base: 0.3, eaves: 5.4, roof: 'g', pitch: 35, floors: 2 },
    ],
  },
  {
    at: [-392.2, 684.5],
    k: 2888,
    what: 'on Ridge Hill: a long row on both sheets, on nearly the same outline: three houses of two storeys, each a step up the hill, and the wing behind the highest',
    parts: [
      { a: [-374.01, 693.13], b: [-386.3, 687.78], w: 6.2, base: 0.3, eaves: 5.6, roof: 'g', pitch: 35, floors: 2 },
      { a: [-386.04, 687.18], b: [-398.42, 681.79], w: 7.5, base: 2.5, eaves: 5.4, roof: 'g', pitch: 35, floors: 2 },
      { a: [-398.48, 681.93], b: [-410.76, 676.58], w: 7.2, base: 4.6, eaves: 5.3, roof: 'g', pitch: 35, floors: 2 },
      { a: [-406.8, 674.37], b: [-403.17, 666.03], w: 5.5, base: 4.9, eaves: 4.6, roof: 'g', pitch: 38, floors: 2 },
    ],
  },
  {
    at: [-403, 176],
    k: 2907,
    what: 'under School Lane: the building on the south half of the outline (a school on the sheet of about 1904): a double pile, its back range higher up the bank; the northern half is its yard on both sheets',
    parts: [
      { a: [-398.31, 167.87], b: [-402.68, 183.78], w: 8.1, base: 0.9, eaves: 6.7, roof: 'g', pitch: 35, floors: 2 },
      { a: [-404.72, 166.11], b: [-409.1, 182.02], w: 5.2, base: 3.4, eaves: 5.1, roof: 'g', pitch: 39, floors: 2 },
    ],
  },
  {
    at: [-621, 322],
    k: 2418,
    what: "between Victoria Road and Lake Street, against the Guildhall's end: the end of the long block the sheet of about 1960 hatches. A house of three storeys to Victoria Road with the terrace's eaves over the way, and a lower range behind it on Lake Street",
    parts: [
      { a: [-612.72, 328.25], b: [-631.69, 321.6], w: 8.1, eaves: 7.8, roof: 'g', pitch: 35, floors: 3 },
      // Its end 0.6 m in from the front range's: flush, the two gables read as one wall with two sets of floors.
      { a: [-610.84, 321.07], b: [-629.24, 314.61], w: 6.7, base: 1.3, eaves: 5.6, roof: 'g', pitch: 35, floors: 2 },
    ],
  },
  {
    at: [-616, 352],
    k: 2436,
    what: 'at the corner of Victoria Road and Albert Place: two smaller buildings on both sheets, one on the road and one behind it along Albert Place, with a yard between',
    parts: [
      { a: [-623.21, 349.34], b: [-609.37, 354.87], w: 9.5, eaves: 6.2, roof: 'g', pitch: 33, floors: 2 },
      { a: [-627.8, 361.08], b: [-614.98, 366.2], w: 6.1, eaves: 4.9, roof: 'g', pitch: 35, floors: 2 },
    ],
  },
];

/**
 * Gull Britannia (kingswear5): Kingswear's terraced gardens on the slope (review five, K-6): where the 25-inch sheet of
 * about 1904 letters allotment gardens or draws long garden plots, the photographs of 1928 (EPW024214, EPW024180) show
 * strips of beds, walls and glasshouses, and the six-inch sheet of about 1960 shows no building (E). By June 1967 fewer
 * were worked (A). Painted in the ground's shader (src/render/green/ground.ts, the green mask's alpha): drawing only,
 * nothing stands, no tree moves. Houses and roads inside are left as they are (the mask keeps off them).
 */
export const KINGSWEAR_GARDENS: readonly { ring: Ring; what: string }[] = [
  {
    what: 'inside the hairpin of Church Hill: open garden on the sheet of about 1960',
    ring: [[205, 40], [250, 45], [262, 70], [255, 98], [225, 102], [200, 90], [195, 60]],
  },
  {
    what: 'the long plots between Beacon Road and the road above the shore, south of the village',
    ring: [[205, -45], [330, -40], [332, -95], [260, -100], [205, -90]],
  },
  // (ground10, B-12) The hill behind the Yacht Club, which was one brown bank of turf: the plots both sheets (about 1904
  // and about 1960) draw by their walls' lines (V); that they were beds and rough grass is E.
  {
    what: 'the three plots behind the Priory, from the yard up to the houses on Higher Street',
    ring: [[23, -22], [45, -14], [57, -26], [47, -31], [27, -37]],
  },
  {
    what: "the plots above them, between the Priory's walled yard and the houses on Higher Street",
    ring: [[31, 6], [48, 6], [47.5, -12], [36, -16], [32, -8]],
  },
  {
    what: "the kitchen garden between Kittery Court and the road, with a glasshouse on the sheet of about 1904",
    ring: [[44, -33], [58, -34.5], [63, -42], [68, -52], [60, -56], [54, -50], [54, -44], [49, -39]],
  },
  {
    what: 'the plot between Beacon Road and the road below it, east of the stone house',
    ring: [[61, -17], [72, -20], [97, -21], [95, -34], [105, -47], [101, -65], [83, -58], [68, -40]],
  },
  {
    what: "the strip below that road, down to the old line across Kittery Court's ground",
    ring: [[50, -46], [60, -44], [72, -60], [106, -73], [103, -86], [90, -79], [75, -72], [61, -57]],
  },
];

/**
 * Gull Britannia: (the lead, review twelve, H-2) Dartmouth's back gardens. Behind its rows the hill was one green cloth,
 * where Kingswear's slope has plots. Inside this ring (the town below Townstal, from south of the College to Warfleet:
 * the College, Townstal and the castle are outside it) the green mask marks a back plot wherever the ground is within
 * about 30 m of a building, slopes by BACK_PLOT.slope or more, is green in the picture, and is off every road and
 * outside every outline (src/render/green/greenMask.ts). The note of 1967 has the gardens on the steep slopes
 * "terraced with retaining walls, vegetable plots" (docs/1967/fabric.md, R); that every such spot was a garden, and
 * where each plot's wall ran, is E: no sheet's plots were traced. Painted at part strength (BACK_PLOT.alpha is the
 * mask's alpha there: 0 is Kingswear's full paint, 255 none), so the picture's own green comes through. Paint only:
 * nothing stands, nothing is solid, no tree moves.
 */
export const DARTMOUTH_GARDENS: readonly { ring: Ring; what: string }[] = [
  {
    what: "the town below Townstal, from south of the College to Warfleet",
    ring: [[-900, 800], [-300, 800], [-250, 400], [-260, 0], [-180, -350], [-520, -350], [-560, 0], [-900, 150]],
  },
];

export const BACK_PLOT = { slope: 0.08, alpha: 64 } as const;

/**
 * Gull Britannia: (ground10, B-12) the ways and the boundary on the hill behind the Yacht Club, painted over its gardens
 * by the ground's shader (src/render/green/ground.ts): nothing stands and nothing is solid. The two ways and the line
 * are on the sheet of about 1904, the line and the second way on that of about 1960 too (V, to 2 or 3 m); that the line
 * is a hedge and not a wall is E.
 */
export const HILL_LINES: readonly { kind: 'path' | 'hedge'; width: number; line: readonly Pt[]; what: string }[] = [
  { kind: 'path', width: 1.3, line: [[29, -36.5], [44, -32], [51, -35.4], [61, -34]], what: 'the steps along the north of Kittery Court, from its yard to the road above' },
  { kind: 'path', width: 1.2, line: [[76, -21], [79, -27], [80, -34], [78, -37.8]], what: "the way from Beacon Road down to the stone house's back door" },
  { kind: 'hedge', width: 1.4, line: [[61, -57], [75, -72], [90, -79], [103, -85.5]], what: "the boundary across the hill below the road, the garden's lower edge" },
];

/** A house part's outline, counter-clockwise (e, n). */
export function housePartRing(p: HousePart): Pt[] {
  const de = p.b[0] - p.a[0];
  const dn = p.b[1] - p.a[1];
  const L = Math.hypot(de, dn) || 1;
  // To the left of a→b.
  const ne = (-dn / L) * (p.w / 2);
  const nn = (de / L) * (p.w / 2);
  return [
    [p.a[0] - ne, p.a[1] - nn],
    [p.b[0] - ne, p.b[1] - nn],
    [p.b[0] + ne, p.b[1] + nn],
    [p.a[0] + ne, p.a[1] + nn],
  ];
}

/**
 * Gull Britannia: (kingswear7, O-83; the owner, 23 December: "the houses behind and to the right of RDYC as you look at
 * it are incorrect ... the house behind RDYC is the priory") the two old houses beside the Yacht Club's slip, each drawn
 * as the ranges both sheets (about 1904 and about 1960) hatch and not as the outline today's data gives it, which has
 * the Priory without its north-east wing and one block 28 m long on the sea wall. Nothing is renumbered; the heights
 * change, so the bake follows. Forms: V from the sheets and the air photograph of 1928 (EPW024180: the Priory's hipped
 * roof with several stacks; on the sea wall a gabled house of two storeys and a lower one behind it, end to end);
 * heights and pitches E (docs/1967/kingswear-seventh.md).
 */
export const KINGSWEAR_OLD_HOUSES: readonly { at: Pt; k: number; what: string; parts: readonly HousePart[] }[] = [
  {
    at: [27, -16],
    k: 3516,
    what: 'The Priory: the main range behind the Yacht Club, hipped, and the wing at its north-east corner, higher up the bank',
    parts: [
      { a: [20.8, -16.7], b: [33.8, -14.15], w: 8.6, eaves: 5.8, roof: 'h', pitch: 40, floors: 2 },
      { a: [36.4, -15.6], b: [34.9, -6.2], w: 5.4, base: 2.2, eaves: 4.6, roof: 'h', pitch: 40, floors: 2 },
    ],
  },
  {
    at: [15, -39],
    k: 3518,
    what: 'the old house on the sea wall south of the slip: a gabled range of two storeys to the north and a lower one to the south',
    parts: [
      { a: [9.5, -25.9], b: [12.75, -37.2], w: 4.9, base: 2.1, eaves: 5.2, roof: 'g', pitch: 44, floors: 2 },
      { a: [12.75, -37.2], b: [16.8, -49.4], w: 4.5, base: 2.1, eaves: 3.7, roof: 'g', pitch: 40 },
    ],
  },
];

/**
 * Gull Britannia: (blocks) those of them nobody listed, whose ranges are all under plain slate: by its number 2478 drew two
 * roofs of bright tile and 2646 four slurried white, which the rule means for one house among many. Drawing only.
 */
export const SLATED_BLOCKS: ReadonlySet<number> = new Set([3077, 2646, 2644, 2478, /* (plots12) */ 2892, 2888, 2907, 2418, 2436]);

/**
 * The parts a flat-topped Kingswear house is drawn as (KINGSWEAR_HOUSES), and a listed block of Dartmouth's
 * (TOWN_BLOCKS), each as a building of its own outline, base, eaves, ridge and roof; undefined for any other building.
 */
export function kingswearParts(b: { r: readonly Pt[]; b: number; s?: string }): { r: Pt[]; b: number; s: 'h' | 'g'; d: number; e: number; t: number; f?: number; c?: string }[] | undefined {
  // handoff: (fronts, R-1) York House's outline is two houses in the list, each a landmark with heights of its own.
  if (inside(b.r, YORK_HOUSE.at[0], YORK_HOUSE.at[1])) return YORK_HOUSE.parts.map((r) => ({ r: r.map((p): Pt => [p[0], p[1]]), b: b.b, s: 'g' as const, d: 90, e: b.b + 9, t: b.b + 12 }));
  const old = b.s === 'g' ? KINGSWEAR_OLD_HOUSES.find((x) => inside(b.r, x.at[0], x.at[1])) : undefined; // (kingswear7)
  if (b.s !== 'f' && !old) return undefined;
  // handoff: (sandquay-o49) and two flat-topped outlines on the bank west of Sandquay Road (src/render/sandquay67/plan.ts
  // SANDQUAY_BLOCKS), drawn as the pitched ranges the sheet of about 1960 has there.
  const fix = old ?? KINGSWEAR_HOUSES.find((x) => inside(b.r, x.at[0], x.at[1])) ?? TOWN_BLOCKS.find((x) => inside(b.r, x.at[0], x.at[1])) ?? /* (was67) */ RECAST_1967.find((x) => inside(b.r, x.at[0], x.at[1])) ?? SANDQUAY_BLOCKS.find((x) => inside(b.r, x.at[0], x.at[1])) ?? (inside(b.r, COLLEGE.at[0], COLLEGE.at[1]) ? COLLEGE : undefined);
  if (!fix) return undefined;
  return fix.parts.map((p) => {
    const base = b.b + (p.base ?? 0);
    const e = base + p.eaves;
    const rise = Math.tan((p.pitch * Math.PI) / 180) * (p.w / 2);
    const d = ((Math.atan2(p.b[0] - p.a[0], p.b[1] - p.a[1]) * 180) / Math.PI + 360) % 360;
    return { r: housePartRing(p), b: base, s: p.roof, d, e, t: e + rise, ...(p.floors ? { f: p.floors } : {}), ...(p.shed ? { c: 'garage' } : {}) };
  });
}

/**
 * Gull Britannia: (the lead, O-22) the Britannia Royal Naval College's frame: `u` metres along its river front from its
 * south-west end (the data's corner at (-693.0, 949.1)) to its north-east (150 m, bearing 50.7°), `v` metres back
 * from the front, up the hill.
 */
export const COLLEGE_FRAME = { o: [-693.0, 949.1] as Pt, u: [0.7733, 0.634] as Pt, v: [-0.634, 0.7733] as Pt, length: 150 } as const;
export function collegeAt(u: number, v: number): Pt {
  const F = COLLEGE_FRAME;
  return [F.o[0] + F.u[0] * u + F.v[0] * v, F.o[1] + F.u[1] * u + F.v[1] * v];
}

/** A range of the College: `u0`…`u1` by `v0`…`v1` in its frame, its ridge along `along`; `ground` and `eaves` in m ODN. */
function collegeRange(u0: number, u1: number, v0: number, v1: number, along: 'u' | 'v', ground: number, eaves: number, roof: 'h' | 'g', pitch: number, floors: number): HousePart {
  const mu = (u0 + u1) / 2;
  const mv = (v0 + v1) / 2;
  const [a, b, w] = along === 'u' ? [collegeAt(u0, mv), collegeAt(u1, mv), v1 - v0] : [collegeAt(mu, v0), collegeAt(mu, v1), u1 - u0];
  return { a, b, w, base: ground - COLLEGE_BASE, eaves: eaves - ground, roof, pitch, floors };
}
const COLLEGE_BASE = 55;

/**
 * Gull Britannia: (the lead, O-22) the College as its ranges. Today's data has it as one outline of 118 corners with
 * a flat top 18 m up, which was drawn as slopes round a flat roof; Sir Aston Webb's building of 1899 to 1905 (list
 * entry 1208626, read for what it is: a central entrance block between long wings that end in pavilions, each with a
 * tower; brick with Portland stone, slate roofs) is ranges under pitched slate. The ranges follow the data's outline
 * in the College's own frame: the front range of 150 m, the pavilions at
 * its ends (the larger to the south-west, with its gabled bay to the front; the Captain's house to the north-east,
 * with the chapel behind it, which the data also has as an outline of its own inside this one and which was not
 * drawn at all), the hall running back from the middle between two lower flanks, the blocks behind the front range
 * with their courts open, the long range across the back and the blocks behind it, each from the ground it stands on
 * (the hill rises 15 m from the parade ground to the back). Every height, which range is gabled and which hipped, and the
 * storeys are estimates (docs/1967/landmarks-audit.md). The roofs are in the grids: a change is a bake.
 */
export const COLLEGE: { at: Pt; k: number; what: string; parts: readonly HousePart[] } = {
  at: [-640, 1000],
  k: 2381,
  what: 'the Britannia Royal Naval College: the front range, the entrance block, the two pavilions, the hall and its flanks, the range across the back and the blocks behind',
  parts: [
    // 0: the front range's south-west wing (25 and 26 are its middle, where the entrance is stone on its wall, and
    // its north-east wing: three ranges under one roof, so that the middle has a bay at the front's centre).
    collegeRange(0, 64, 0, 12.5, 'u', 55.5, 69.5, 'g', 38, 3),
    // 1 to 3: the south-west pavilion: its front range, its bay with a gable to the river, the hall behind.
    collegeRange(-48.7, 0, -8.5, 12.5, 'u', 56.5, 70.5, 'h', 36, 3),
    collegeRange(-17, -0.3, -15.6, 2, 'v', 56, 70.5, 'g', 40, 3),
    collegeRange(-48.7, -12, 12.5, 31.7, 'u', 59, 70.5, 'h', 36, 2),
    // 4: the north-east pavilion (the Captain's house), before the chapel.
    collegeRange(150.5, 170, -15, 6, 'v', 55, 69.5, 'h', 36, 3),
    // 5 and 6: the chapel behind it (the data's College Chapel, an outline of its own inside the College's): the nave
    // along the front's line under a steep roof, and its transept.
    collegeRange(150, 182, 6, 17.4, 'u', 54.5, 68.5, 'g', 50, 1),
    collegeRange(171.2, 177.3, 1.4, 21.4, 'v', 54.5, 66.5, 'g', 50, 1),
    // 7 and 8: the long range behind the chapel and its crosswing.
    collegeRange(163.4, 172.3, 21.4, 79, 'v', 57, 67.5, 'g', 40, 2),
    collegeRange(141.7, 163.4, 42, 55, 'u', 59.5, 68, 'h', 36, 2),
    // 9 to 11: the hall behind the entrance (the Quarterdeck), between two lower flanks.
    collegeRange(68, 84, 12.5, 82, 'v', 57.5, 71, 'g', 40, 2),
    collegeRange(59, 68, 12.5, 82, 'v', 57.5, 66.5, 'h', 36, 2),
    collegeRange(84, 93.5, 12.5, 82, 'v', 57.5, 66.5, 'h', 36, 2),
    // 12 to 18: the blocks behind the front range, either side of the hall, with the courts between them left open.
    collegeRange(139.2, 151.9, 12.5, 21.9, 'u', 57, 66, 'h', 36, 2),
    collegeRange(115, 128.8, 12.5, 22.4, 'v', 57, 66, 'h', 36, 2),
    collegeRange(112.2, 131.9, 22.4, 30.8, 'u', 58.5, 66, 'h', 36, 2),
    collegeRange(95.2, 105.4, 12.5, 18.6, 'u', 57.2, 63.6, 'h', 34, 2),
    collegeRange(44.6, 59, 11.7, 26.4, 'u', 57.5, 66.5, 'h', 36, 2),
    collegeRange(20.9, 39.3, 12.5, 29.5, 'v', 58, 67, 'h', 36, 2),
    collegeRange(1.5, 12.3, 12.5, 26.5, 'v', 57.5, 66, 'h', 36, 2),
    // 19: the block behind the south-west pavilion's hall.
    collegeRange(-12, 1.5, 26.6, 37.8, 'u', 59, 66.5, 'h', 36, 2),
    // 20 to 24: the range across the back, higher up the hill at its south-west end, and the blocks behind it.
    collegeRange(59, 145.2, 82, 94.7, 'u', 62.5, 73.5, 'g', 38, 2),
    collegeRange(24.7, 59, 81.5, 96.8, 'u', 66, 75.5, 'g', 38, 2),
    collegeRange(103, 129.5, 104.9, 117.7, 'u', 65.5, 73, 'h', 34, 2),
    collegeRange(79.2, 102.1, 105.2, 117, 'u', 67, 74, 'h', 34, 2),
    collegeRange(52.2, 62, 96.8, 113.1, 'v', 69, 76, 'h', 34, 2),
    // 25 and 26: the front range's middle, which breaks forward of the wings by 0.6 m (so its bays are its own and
    // the wings' grids end at its corners), and its north-east wing.
    collegeRange(64, 86, -0.6, 13.4, 'u', 55.5, 69.5, 'g', 38, 3),
    collegeRange(86, 150, 0, 12.5, 'u', 55.5, 69.5, 'g', 38, 3),
    // 27: the link from the range across the back to the block behind its north-east end (22), east of their court.
    collegeRange(116.8, 124.6, 94.7, 104.9, 'v', 64.5, 72.5, 'h', 36, 2),
    // 28: and the link to the middle block (23), west of the court.
    collegeRange(81.1, 96.8, 94.7, 105.2, 'v', 66, 73.5, 'h', 34, 2),
    // 29: the south-west block's second range (24 is its first).
    collegeRange(32.7, 42.2, 96.8, 109.7, 'v', 70, 76.5, 'h', 34, 2),
  ],
};

/**
 * Gull Britannia (kingswear4): Kingswear's ground, from the castle's woods to Waterhead Creek (the river between it and
 * Dartmouth is 200 m and more wide): where a terrace on a level street is split into houses (src/render/fabric/
 * terrace.ts `level`) and where a flat-topped house is given a hipped slate roof (kingswearHip).
 */
export const KINGSWEAR_BOX = { eMin: -60, eMax: 480, nMin: -260, nMax: 460 } as const;

/**
 * Gull Britannia: (agent contour) Kingswear and its hill out past the contour roads' north-east end (Lower and Higher
 * Contour Roads meet at (835, 515)): where no tree is planted in a drawn road (src/render/trees.ts `keepOff`).
 */
export const KINGSWEAR_HILL = { eMin: -60, eMax: 900, nMin: -260, nMax: 600 } as const;

/** Whether (e, n) is in KINGSWEAR_HILL. */
export function onKingswearHill(e: number, n: number): boolean {
  const B = KINGSWEAR_HILL;
  return e >= B.eMin && e <= B.eMax && n >= B.nMin && n <= B.nMax;
}

/** Whether (e, n) is on Kingswear's side of the river (KINGSWEAR_BOX). */
export function inKingswear(e: number, n: number): boolean {
  const B = KINGSWEAR_BOX;
  return e >= B.eMin && e <= B.eMax && n >= B.nMin && n <= B.nMax;
}

/** The bearing (deg, in [0, 180)) of a ring's long axis (principal axis of its vertices). */
export function axisDeg(ring: readonly Pt[]): number {
  const n = ring.length;
  const ce = ring.reduce((a, p) => a + p[0], 0) / n;
  const cn = ring.reduce((a, p) => a + p[1], 0) / n;
  let see = 0;
  let snn = 0;
  let sen = 0;
  for (const [e, nn] of ring) {
    see += (e - ce) ** 2;
    snn += (nn - cn) ** 2;
    sen += (e - ce) * (nn - cn);
  }
  // The principal axis's angle from east, as a compass bearing.
  const th = 0.5 * Math.atan2(2 * sen, see - snn);
  return (((90 - (th * 180) / Math.PI) % 180) + 180) % 180;
}

/** A Kingswear terrace's roof as of 1967 (KINGSWEAR_ROOFS): pitched where the data has it flat; else nothing. */
export function roof1967(b: { r: readonly Pt[]; s?: string; b: number; t: number }): { s: 'g'; e: number; d: number } | undefined {
  if (b.s !== 'f') return undefined;
  const fix = KINGSWEAR_ROOFS.find((x) => inside(b.r, x.at[0], x.at[1]));
  if (!fix || b.t - fix.rise <= b.b + 3) return undefined;
  return { s: 'g', e: b.t - fix.rise, d: axisDeg(b.r) };
}
