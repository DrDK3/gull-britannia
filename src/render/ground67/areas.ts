import { SAVIOURS_FLAGS } from '../layout67/savioursApron'; // Gull Britannia: (ground11)
import type { GroundArea, Pt } from './mask';
import { paradeRing } from '../green/grounds';
import { AREAS as LAYOUT_AREAS } from '../layout67/plan'; // Gull Britannia (streets): the yard's and Sandquay's outlines

/**
 * Gull Britannia: the town's ground drawn by hand where the rules of ./mask.ts are not enough (docs/1967/ground.md).
 * Positions in the game's metres (e east, n north of the Royal Dart Yacht Club); a later area wins over an earlier one.
 * Only ground above the tide is painted, except where an area is `wet` (a slip). Surfaces are typical of a Devon
 * harbour town of the period, not surveyed (E), unless a source is given.
 */

/** A ferry slip: a concrete band from `land` m up the shore to `water` m out along the crossing, `w` m wide. */
function slip(id: string, end: Pt, toward: Pt, land: number, water: number, w: number): GroundArea {
  const de = toward[0] - end[0];
  const dn = toward[1] - end[1];
  const l = Math.hypot(de, dn) || 1;
  const ue = de / l;
  const un = dn / l;
  return {
    id,
    surface: 'flags',
    line: [
      [end[0] - ue * land, end[1] - un * land],
      [end[0] + ue * water, end[1] + un * water],
    ],
    width: w,
    wet: true,
    was: 'a concrete ferry slip, ribbed across for grip, weed-dark below high water',
    confidence: 'medium',
  };
}

/** The ferries' ends (public/geo/features.json routes). */
const LOWER_DM: Pt = [-294.8, 103.1];
const LOWER_KW: Pt = [15.5, 40.6];
const HIGHER_DM: Pt = [-223.7, 975.0];
const HIGHER_KW: Pt = [-6.6, 1292.3];

/**
 * Kingswear: the railway wharf's wall, along today's shore at about 1 m ODN (a metre out into the water), its top at the
 * wharf's level. The land is on the left going along it (north-east to south-west), as src/sim/env/quays.ts wants. A
 * solid thing: the quay rule draws it and fills the ground level behind it, and the collision bake reads it.
 */
export const KINGSWEAR_WHARF_WALL = {
  line: [
    [147.4, 210.8],
    [138.4, 200.8],
    [127.4, 190.8],
    [118.4, 180.8],
    [99.4, 170.8],
    [78.4, 160.8],
    [58.4, 150.8],
    [47.4, 140.8],
    [33.4, 130.8],
    [21.4, 120.8],
    [12.4, 110.8],
  ] as [number, number][],
  top: 4.0,
};

/**
 * Dartmouth: the Embankment's front, from the Boat Float to Coronation Park's north end, a few metres inland of the
 * water. In 1967 its river wall ran the whole way; the quay rule (src/sim/env/quays.ts) only finds a wall where houses
 * stand within 18 m of the water, which left the stretch along the Royal Avenue Gardens (n 434 to 602) and the North
 * Embankment and the park (n 738 to 940) as a bare bank under the parked cars. Each piece of this line counts as a
 * town's front for the rule, which then finds the wall where the data's waterline is (E: the wall's line and its top,
 * 2.8 m ODN, are the rule's; that it was stone-faced along the park is an estimate from the Embankment's own wall).
 */
export const EMBANKMENT_FRONT: readonly (readonly [number, number])[] = [
  [-268, 430],
  [-262, 470],
  [-255, 500],
  [-247, 540],
  [-241, 580],
  [-239, 620],
  [-240, 660],
  [-240, 760],
  [-240, 860],
  [-242, 925],
];

/** The wharf's edge: setts along the top of the wall, behind its coping. */
const WHARF_EDGE: Pt[] = KINGSWEAR_WHARF_WALL.line;

/** The wharf road: one line of rails set flush in the quay, to the goods yard's wharf siding (layout67/plan.ts). */
export const WHARF_RAILS: Pt[][] = [
  [
    [30, 107],
    [52, 123],
    [76, 139],
    [100, 153],
  ],
];

/** Gull Britannia (streets): a layout area's outline (src/render/layout67/plan.ts), by its id. */
const layoutRing = (id: string): Pt[] => (LAYOUT_AREAS.find((a) => a.id === id)?.ring ?? []).map((p) => [p[0], p[1]] as Pt);

export const GROUND_AREAS: readonly GroundArea[] = [
  {
    // Gull Britannia: (ground11, C-11) one paving before St Saviour's, not the yards' rule cut by its slope.
    id: 'saviours-apron',
    ring: SAVIOURS_FLAGS,
    surface: 'flags',
    was: "the pavement along St Saviour's south side and the apron at its east end: flags (A)",
    confidence: 'low',
  },
  {
    id: 'new-ground',
    // Mayor's Avenue car park, north-west of the Royal Avenue Gardens.
    ring: [
      [-400, 488],
      [-374, 474],
      [-289, 531],
      // Gull Britannia: (ground11, C-9) out to the North Embankment along the Gardens' lawn, and up to King's Quay: the
      // ring stopped short of the road by 8 to 27 m, and the kvass stood on the bare brown of today's picture.
      [-286, 528],
      [-262, 514],
      [-254, 545],
      [-252, 600],
      [-282, 600],
      [-303, 578],
      [-318, 566],
      [-340, 566],
      [-398, 548],
    ],
    // Gull Britannia: (groundeye; X-8, D167) rolled gravel gone to grass at its edges, not a tarred car park: the sheets of
    // about 1904 and 1960 have it open ground with nothing drawn on it; what it was laid with is assumed.
    surface: 'loose',
    was: 'the New Ground: open ground, unfenced and with nothing on it on the sheets of about 1904 and 1960; rolled gravel (A)',
    confidence: 'low',
  },
  {
    // Gull Britannia: (groundeye; Y-10, D167) between the inn's river end, the road and the shore: open and unfenced on
    // both sheets, the foreshore coming right up to it, with the floating bridge's slip at its side.
    id: 'floating-bridge-hard',
    ring: [
      [-272, 927.5],
      [-256, 921],
      [-250.5, 914],
      [-243, 914],
      [-240, 932],
      [-226, 946],
      [-214, 972],
      [-228, 990],
      [-246, 992],
      [-262, 986],
      [-262, 962],
      [-258, 943],
    ],
    surface: 'loose',
    was: "the Floating Bridge Inn's hard: open ground from the inn to the foreshore; rolled gravel (A)",
    confidence: 'low',
  },
  {
    // Gull Britannia: (groundeye; W-15) the south end of the yard, up to the road and the ferry's hard: the rule for ground
    // near a house tarred it, with a hole of bare mud colour in the middle.
    id: 'sandquay-yard-south',
    ring: [
      [-274, 992],
      [-240, 992],
      [-226, 1004],
      [-226, 1040],
      [-262, 1040],
      [-274, 1014],
    ],
    surface: 'loose',
    was: "Philip & Son's old yard, its south end: gravel and grit, as the rest of the hard (A)",
    confidence: 'low',
  },
  {
    id: 'boat-float-quays',
    // All round the basin to the streets about it, short of the Royal Avenue Gardens' lawn. Gull Britannia: (surfaces)
    // on the west to the house fronts of the Butterwalk and Duke Street: the ground there lies at about 1.3 m ODN, below
    // the rule's tide line, and showed the picture with the shore's mud tint and its wavy edge across the road.
    ring: [
      [-354, 352],
      [-298, 349],
      [-289, 432.5],
      [-299, 434],
      [-307, 443.5],
      [-356, 446.5],
      [-376, 446.5],
      // Gull Britannia: (ground11, C-11) round St Saviour's churchyard, not across its corner.
      [-376, 372.5],
      [-369.5, 364],
      [-367.3, 352],
    ],
    surface: 'tar',
    was: 'the Boat Float: tarred quay and roadway right up to the coping on every side, with parked cars and the bus stops',
    confidence: 'medium',
  },
  {
    id: 'boat-float-east',
    // The basin's east side under the Embankment, where the ground falls to its bed: pitched granite down to the mud
    // (fabric.md has a ramp on the east side; the rest of the side is drawn as this revetment, E).
    line: [
      [-296.5, 362],
      [-295, 395],
      [-293.5, 426],
    ],
    width: 7,
    wet: true,
    surface: 'setts',
    was: "the Boat Float's east side: pitched granite falling to the basin's bed, with the ramp",
    confidence: 'low',
  },
  {
    id: 'bayards-cove-quay',
    // Between the street and the quay wall, and (the lead) on past the last house to the fort's wall and the foot of
    // the steps: the ring stopped at n 24, and the quay's end before the fort's doorway was a wedge of bare green.
    ring: [
      [-318, 96],
      [-299, 101],
      [-291, 76],
      [-292, 40],
      [-297, 24],
      [-284.5, -6.5],
      [-288.7, -8.2],
      [-300.2, -11],
      [-300.6, -1.5],
      [-311, 28],
    ],
    surface: 'setts',
    was: "Bayard's Cove: the old cobbled quayside (granite setts; fabric.md)",
    confidence: 'high',
  },
  {
    id: 'market-court',
    // The Pannier Market's court and the square about the market house (buildings stand on their own footprints).
    ring: [
      [-501, 391],
      [-460, 389],
      [-459, 423],
      [-500, 425],
    ],
    surface: 'setts',
    was: 'the Market Square and the Pannier Market court, set with granite setts (E; the court is a listed cobbled court)',
    confidence: 'low',
  },
  {
    // Gull Britannia (streets; review T-11): Kingswear's goods yard and carriage sidings (the layout's outline), painted
    // only as the 10 m picture's repaint before: cinders and ash, the ghosts of lifted roads, coal dust, puddles. The
    // tracks that were there are drawn over it (src/render/layout67/). The wharf and its setts, after it, win.
    id: 'kingswear-goods-yard',
    ring: layoutRing('kingswear-yard'),
    surface: 'loose',
    was: "British Railways' goods yard and carriage sidings, idle since 14 June 1965: cinders, ash and old ballast",
    confidence: 'medium',
  },
  {
    // Gull Britannia: (ground11, C-17) between the lower road's edge and the wall that holds up the upper one: the yards'
    // rule had painted it in scraps of tar and flags with bare earth between.
    id: 'fore-street-wall-foot',
    ring: [[118.2, 109.6], [122.4, 105.6], [130.5, 112.5], [138.5, 120.5], [136.6, 123], [127, 117]],
    surface: 'flags',
    was: 'the foot of the retaining wall in Fore Street, Kingswear: a pavement of flags (A)',
    confidence: 'low',
  },
  {
    // (ground10, B-13) Between Fore Street's pavement, the house at the top of the Square and the wall under Church Hill.
    id: 'fore-street-corner',
    // And the strip along the foot of that house, which was black earth.
    // Gull Britannia: (ground11, C-20) a metre and a half under the road all round, and up to the house's wall: the ring kept
    // to the pavement's back, and between it and the road the bare ground showed as a black hole behind the crossing's post.
    ring: [[31.5, 46], [37.4, 46], [37.6, 49.8], [42.3, 54.9], [45.6, 54.3], [47, 53.5], [51, 54], [53, 65.5], [48, 64.6], [42.6, 62], [36.6, 56.6], [31.8, 52]],
    surface: 'flags',
    was: "the corner at the foot of Fore Street: the pavement's flags carried to the wall under Church Hill",
    confidence: 'low',
  },
  {
    id: 'kingswear-wharf',
    // From the train shed's river side to the goods yard: today's landscaped car park.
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
    surface: 'loose',
    was: "the railway's wharf: cinders and ash between the rails, idle since freight ended on 4 May 1964",
    confidence: 'medium',
  },
  { id: 'kingswear-wharf-edge', line: WHARF_EDGE, width: 6, surface: 'setts', was: 'the wharf edge: granite setts along the river', confidence: 'low' },
  { id: 'kingswear-wharf-road', line: WHARF_RAILS[0], width: 3.4, surface: 'setts', was: 'the wharf road: rails set flush in setts, so carts could cross', confidence: 'low' },
  {
    // Gull Britannia (the lead): the two platform roads' beds, from the buffers to where the yard's own ground takes
    // over. The rule for a yard beside a house took the island platform's outline for one and laid flags or tar for
    // 4 m round it: platform 1's rails ran over paving slabs under the train shed and half its bed was paved beyond,
    // and platform 2's road lay on a pale paved strip for 70 m, plain from the air. Platform 1's band is from the
    // shed's outer wall (2.6 m on the river side of the road's centre line) to the platform's face.
    id: 'kingswear-platform-1-road',
    line: [
      [22.3, 74.0],
      [32.2, 80.7],
      [42.2, 87.4],
      [52.2, 94.0],
      [62.1, 100.7],
      [72.1, 107.4],
      [82.1, 114.0],
      [92.1, 120.6],
      [102.2, 127.1],
      [112.1, 133.8],
      [122.1, 140.5],
      [131.9, 147.4],
      [141.2, 154.8],
    ],
    width: 4.2,
    surface: 'loose',
    was: "platform 1 road's bed: ash and old ballast, as the yard beyond",
    confidence: 'medium',
  },
  {
    // Platform 2's: from the island's east face to the retaining wall under Fore Street (its face 3.3 m east of the
    // road's centre line: src/render/layout67/kingswearFormation.ts WALL) and on under it, so that the bank the 4 m
    // ground grid leaves at the wall's foot is ash as well: pale beside a dark bed, its foot was a row of teeth.
    id: 'kingswear-platform-2-road',
    line: [
      [59.1, 82.3],
      [68.9, 89.1],
      [78.7, 95.9],
      [88.5, 102.7],
      [98.3, 109.5],
      [108.1, 116.3],
      [117.9, 123.0],
      [127.7, 129.8],
      [137.5, 136.7],
      [147.0, 144.1],
      [156.1, 152.1],
    ],
    width: 7.5,
    surface: 'loose',
    was: "platform 2 road's bed at the foot of the retaining wall: ash and old ballast",
    confidence: 'medium',
  },
  {
    // Gull Britannia (agent grounds): the College's parade ground, in front of and below the main range (src/render/green/grounds.ts).
    id: 'college-parade-ground',
    ring: paradeRing(),
    surface: 'tar',
    was: "the College's parade ground: tar, inside the drive's loop in front of the main range (the listing; its edge E)",
    confidence: 'medium',
  },
  {
    // Gull Britannia (streets; the brief: "Sandquay's hard as a boatyard's ground, not a car park's"): the old yard's
    // level ground (the layout's outline, src/render/sandquay67/plan.ts SANDQUAY_AREA) in gravel and grit, as a yard's
    // hard for laid-up boats was (E), not tar.
    id: 'sandquay-hard',
    ring: layoutRing('sandquay'),
    surface: 'loose',
    was: "Philip & Son's old yard, a yacht marina since 1965: a hard of gravel and grit for laid-up boats (E)",
    confidence: 'low',
  },
  // (plots12, H-6) Three yards where today's data has a building and the sheet of about 1960 a blank (docs/1967/plots12.md).
  {
    id: 'victoria-road-yard',
    ring: [[-587.5, 374.5], [-581.6, 358.8], [-576.4, 360.8], [-577.9, 364.9], [-560.8, 371.3], [-564.6, 381.3]],
    surface: 'tar',
    was: 'open ground midway along Victoria Road on both sheets: a yard, tarred by 1967 (a guess)',
    confidence: 'low',
  },
  {
    id: 'albert-place-yard',
    ring: [[-625.1, 354.2], [-611, 359.8], [-608.2, 353], [-603.9, 354.8], [-610.5, 371], [-615, 369.2], [-613.9, 363.3], [-627, 358.4]],
    surface: 'tar',
    was: 'the yard between the two buildings at the corner of Victoria Road and Albert Place (tar a guess)',
    confidence: 'low',
  },
  {
    id: 'school-lane-yard',
    ring: [[-398.9, 184.9], [-403.3, 200.6], [-416, 197.1], [-411.6, 181.3]],
    surface: 'tar',
    was: 'the yard of the old school under School Lane (tar a guess)',
    confidence: 'low',
  },
  slip('lower-ferry-dartmouth-slip', LOWER_DM, LOWER_KW, 16, 14, 8),
  slip('lower-ferry-kingswear-slip', LOWER_KW, LOWER_DM, 16, 14, 8),
  slip('higher-ferry-dartmouth-slip', HIGHER_DM, HIGHER_KW, 18, 16, 9),
  slip('higher-ferry-kingswear-slip', HIGHER_KW, HIGHER_DM, 18, 16, 9),
];

/** Boxes where the automatic rules apply: the two towns (src/render/population.ts TOWNS) and Sandquay. */
export const AUTO_BOXES = [
  { eMin: -720, eMax: -180, nMin: -40, nMax: 1000 },
  { eMin: -60, eMax: 420, nMin: -220, nMax: 420 },
  { eMin: -360, eMax: -180, nMin: 1000, nMax: 1200 },
] as const;

/** The mask's extent and cell (m): both towns, Sandquay and the Higher Ferry's Kingswear slip. */
export const GROUND_GRID = { e0: -720, n0: -220, cell: 2, nx: 570, ny: 770 } as const;
