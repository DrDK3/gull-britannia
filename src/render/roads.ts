import * as THREE from 'three';
import { ROAD_WIDTH, TOWNS, type RoadsData } from './population';
import { inBayardsFort } from './bayards'; // Gull Britannia: (the lead) the footpath through the fort's yard
import { openGroundGlsl, stonesGlsl } from './ground67/grain'; // Gull Britannia: (groundeye)
import { CONTACT_AO, CONTACT_GLSL, DETAIL_GLSL, detailNear, DIP_LEAST, readDetail, TILT_BY_GLSL, WET_BRIM, WET_GROUND, WET_LEVELS, wetFringe } from './ground67/detail'; // Gull Britannia: (paving)
import { PARKED_GLSL } from './ground67/parked'; // Gull Britannia: (paving)
import { rubbleGlsl } from './ground67/grain'; // Gull Britannia: (ground11)
import { GROUND_UNIFORMS } from './ground67/uniforms';
import { COURSE_PANEL, SETT, settShape } from './ground67/paint'; // Gull Britannia: (groundwork)
import { openTarGlsl, TILE_HEAD } from './ground67/tar';
import { inKingswear } from './layout67/plan'; // Gull Britannia: (roads) Kingswear's steps are agent contour's
import { WARFLEET_BRIDGE, type BridgeRoad } from './layout67/warfleetBridge'; // Gull Britannia: (warfleet) the bridge of 1863

/**
 * The roads, built as roads rather than ribbons laid on the ground. Each road (OSM via Overture, roads.json) is
 * resampled every 3 m and given a smooth long profile, level across the carriageway. In the towns, where the
 * picture has the 4 m ground, the ground is cut and filled to the road along a corridor either side (so a
 * hillside street has a cut bank above it and a bank below, as Dartmouth's and Kingswear's do), and the main
 * and residential streets get kerbs and raised pavements; elsewhere the road rides on the ground with an earth
 * bank where it stands above it. The surface is drawn by a shader: asphalt with grain, patching and polished
 * wheel tracks, white centre and edge lines, double yellow lines on the town's main streets, granite kerbs,
 * paving flags; markings stop short of junctions. Widths, kerb and pavement sizes, which streets have
 * pavements and markings, and the look of the surfaces are typical of Devon towns, not surveyed (E).
 */

export const ROAD_STYLE = {
  /** Resampling step (m). */
  step: 3,
  /** Long-profile smoothing (Gaussian sigma, m). */
  smooth: 4,
  /** Kerb height (m) and pavement width by class (m) in the towns. */
  kerb: 0.12,
  pavement: { p: 1.8, s: 1.8, t: 1.6, u: 1.3, r: 1.4 } as Record<string, number>,
  /** In the towns the ground is set to the road this far beyond the road's outer edge (m): one grid cell. */
  corridor: 4.5,
  /** The ground left this far below the road surface (m). */
  under: 0.1,
  /** Markings clear of a junction by this much beyond the crossing road's half-width (m). */
  junctionClear: 3,
};

/** Gull Britannia (streets): the width of a granite kerb's top (m; docs/1967/fabric.md, 0.3 m), drawn on the pavement. */
export const KERB_TOP_M = 0.3;
/** Gull Britannia (streets): the length of a kerbstone (m; 0.9 to 1.2 m stones), the shader's mean. */
export const KERB_STONE_M = 1.05;

/** In one of the two towns, where streets have pavements and double yellow lines. */
const inTown = (e: number, n: number) => TOWNS.some((t) => e >= t.eMin && e <= t.eMax && n >= t.nMin && n <= t.nMax);

/** The finer town ground: cell centres at e0 + (i + 0.5)·cell. */
export interface GroundGrid {
  e0: number;
  n0: number;
  cell: number;
  nx: number;
  ny: number;
}

/** Marking flags (bits of aKind.z): centre line, edge lines, double yellows, kerbed (a gutter), granite setts, in a town. */
const MARK = { centre: 1, edge: 2, yellow: 4, kerbed: 8, setts: 16, town: 32 } as const;

// Gull Britannia: the streets as in 1967 (docs/1967/fabric.md, "Streets"). Yellow lines date from 1958 and the 1964
// regulations; in a small town in 1967 they ran on a few busy stretches only, not on every street: the fabric notes
// name the Quay, Duke Street and the bottom of Victoria Road (E: which ones). Single lines, the commoner restriction.
// Granite setts at Bayard's Cove and the old street behind it (E).
const YELLOW_STREETS = new Set(['The Quay', 'Duke Street', 'Victoria Road']);
/** Victoria Road's yellow line runs only at its bottom, east of here (m e). */
const VICTORIA_BOTTOM = -520;
const SETT_STREETS = new Set(["Bayard's Cove", 'Bayards Cove']);
const isSetts = (name: string, c: string) => SETT_STREETS.has(name) || (name === 'Lower Street' && c !== 's');
/**
 * Gull Britannia (roads): a broken white centre line on the through roads only (docs/1967/fabric.md: Victoria Road,
 * the Embankment road, Townstal Road; and Kingswear's road out to Brixham), and on the main roads out of town. None in
 * the old town's streets and lanes, on the ferry approaches or at Bayard's Cove. No edge lines anywhere (E: rare on a
 * Devon A-road in 1967).
 */
const THROUGH_STREETS = new Set(['Victoria Road', 'South Embankment', 'North Embankment', 'Townstal Road', 'Brixham Road']);
/**
 * Gull Britannia (roads): town streets drawn narrower than their class gives them (carriageway, m; the pavements as
 * the class has them). Today's map classes the old town's streets as main roads, at a main road's 6 to 6.5 m. In 1967
 * they were a lane each way at most (E, from their walls: Duke Street, Fairfax Place and Lower Street have about 7 to
 * 9 m between the house fronts). Coombe Road was widened by 7 ft in 1969 to hold the Higher Ferry's queue (DHRG, "Up
 * the Hill to Townstal", in reports/Dartmouth and the Dart in 1967.md), so it was about 2 m narrower in 1967. Not
 * below 4.8 m: the street life drives 1.5 m off the middle of a class-s road (src/render/population.ts) and must keep
 * its wheels off the kerb. Only inside the towns; the South Embankment, the Quay, Hauley Road and the mission ground
 * keep their widths. Kingswear's Fore Street is not narrowed: it runs on a ledge above the station (Files 5 and 6), and
 * the narrower cut left the edge of the ledge up to 5 m lower in the collision grid.
 */
export const STREET_WIDTH: Readonly<Record<string, number>> = {
  'Duke Street': 4.8,
  'Fairfax Place': 4.8,
  'Lower Street': 4.8,
  'Coombe Road': 5.0,
};

/** Gull Britannia (roads): the carriageway's width (m) of a road of class `c` named `name` starting at (e, n). */
export function roadWidth(c: string, name: string | undefined, e: number, n: number): number {
  const w = ROAD_WIDTH[c] ?? 3;
  const narrow = name !== undefined ? STREET_WIDTH[name] : undefined;
  return narrow !== undefined && narrow < w && inTown(e, n) ? narrow : w;
}

/**
 * Gull Britannia (roads): a zebra crossing of 1967 (black and white stripes, studs at its edges, a Belisha beacon each
 * side; zigzags only from 1971: docs/1967/fabric.md, docs/1967/wheels.md). The one the wheels agent placed beacons for,
 * over The Quay by the Boat Float (src/render/period/street.ts; the place is assumed).
 */
export const ZEBRAS: readonly { road: string; e: number; n: number }[] = [{ road: 'The Quay', e: -322.0, n: 355.5 }];
/**
 * Gull Britannia (roads): places where the roads have no kerbs or pavements, whatever their class: the Higher Ferry's
 * approach at Sandquay, where today's map has a tangle of lanes, islands and footways, and 1967 had a plain road down
 * to the slip with the cars queueing on it (reports/Dartmouth and the Dart in 1967.md: the queue on Coombe Road, the
 * road widened for it in 1969). A road lying wholly inside a box is plain.
 */
/**
 * Gull Britannia: (agent contour) a road east of the river (every point at e > CONTOUR_EAST_M) with CONTOUR_IN_GRID of
 * its length in the towns' grid is carved there as a road wholly in it is. Only Lower Contour Road and the lower length
 * of Higher Contour Road are so (Dartmouth's roads out of the grid are left as they were).
 */
export const CONTOUR_EAST_M = 150;
export const CONTOUR_IN_GRID = 0.85;
/**
 * Gull Britannia: (agent contour) and north of Kingswear's south edge (KINGSWEAR_BOX's), for the footpaths' rule in
 * `carve`: by the castle the paths that cross the car park's road are left as they were (File 6 plays there).
 */
export const CONTOUR_SOUTH_M = -260;
/** Gull Britannia: (roads) agent contour's ground: Kingswear, and its hill east of the river north of the castle's. */
function contourGround(e: number, n: number): boolean {
  return inKingswear(e, n) || (e > CONTOUR_EAST_M && n > CONTOUR_SOUTH_M);
}
function mostlyInGrid(l: readonly (readonly [number, number])[], inGrid: (e: number, n: number) => boolean): boolean {
  if (!l.every(([e]) => e > CONTOUR_EAST_M)) return false;
  let all = 0;
  let inside = 0;
  for (let i = 1; i < l.length; i++) {
    const d = Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]);
    all += d;
    if (inGrid((l[i]![0] + l[i - 1]![0]) / 2, (l[i]![1] + l[i - 1]![1]) / 2)) inside += d;
  }
  return all > 0 && inside >= CONTOUR_IN_GRID * all;
}

const PLAIN: readonly { e0: number; n0: number; e1: number; n1: number }[] = [{ e0: -300, n0: 895, e1: -215, n1: 985 }];
/**
 * Gull Britannia: (groundeye; X-8, Y-10, D167) open ground of 1967 that today's map crosses with lanes, islands and
 * footways: the New Ground by the George & Dragon. The sheets of about 1904 and 1960 (docs/1967/groundeye.md) have it
 * open, with Mayor's Avenue along it and narrow strips beside the avenue. A road lying wholly inside a box keeps its
 * course, its level and its kerbs' heights (they are in the baked grids, and people and traffic go by them), and is
 * painted as what lay there: its kerbs and pavements as a worn grass verge, and an unnamed lane as the rolled gravel
 * it crosses. Mayor's Avenue's carriageways stay tar (D97). Drawing only.
 */
export const OPEN_GROUND: readonly { e0: number; n0: number; e1: number; n1: number }[] = [
  { e0: -412, n0: 472, e1: -284, n1: 592 },
  // Gull Britannia: (ground11, C-9) and the loop of lane between King's Quay and the North Embankment, on the same gravel.
  { e0: -310, n0: 560, e1: -276, n1: 600 },
  // The inn's hard and the lanes round it: no kerbs there (PLAIN), but its unnamed lanes were not tarred streets.
  { e0: -300, n0: 895, e1: -215, n1: 985 },
];
/** Gull Britannia: (groundeye) how a road is painted: 0 as a street, 1 its edges as a verge, 2 its carriageway too. */
export function openPaint(name: string, c: string, line: readonly (readonly [number, number])[]): 0 | 1 | 2 {
  if (!OPEN_GROUND.some((b) => line.every(([e, n]) => e >= b.e0 && e <= b.e1 && n >= b.n0 && n <= b.n1))) return 0;
  // The A379's own sweep round the inn has no name in the data and is a main road: tar.
  return name === '' && c !== 'p' ? 2 : 1;
}
/** Surface kinds (aKind.x). */
const KIND = { carriageway: 0, kerb: 1, pavement: 2, bank: 3, path: 4, wall: 5, zebra: 6, apron: 7, open: 8 } as const;

/**
 * Gull Britannia: a parking apron beside a road: tar at the carriageway's level from its edge to this far from the
 * road's middle (m), in place of that side's kerb and pavement. The Embankments' cars stand nose to the river on
 * it (src/render/period/street.ts, `riverBays`: tails 3.5 m out, noses 7.7 m). Before it, their back wheels stood
 * on the pavement and their front wheels on the quay beyond and below it.
 */
export const APRON_REACH = 8.2;

/** Gull Britannia (roads): a road's drawn profile, read by the roads audit (tests/fabric/roadAudit.ts). */
export type RoadProfile = Profile;

interface Profile {
  c: string;
  /** Gull Britannia: (roads) its line's place in `RoadNetwork.lines` (and in the data's roads). */
  src: number;
  /** The road's name ('' for none). */
  name: string;
  /** Samples: position, unit direction, height (m ODN) of the carriageway; marking factor (0 at junctions … 1). */
  e: Float64Array;
  n: Float64Array;
  de: Float64Array;
  dn: Float64Array;
  h: Float64Array;
  mark: Float32Array;
  /** 1 where the road has kerbs and pavements (not across the mouth of a junction). */
  kerb: Uint8Array;
  /** Gull Britannia: the side with a parking apron at this sample: +1 left of travel, -1 right, 0 none. */
  apron: Int8Array;
  s: Float64Array;
  /** Sample spacing (m). */
  ds: number;
  /** Half carriageway width; pavement width (0 for none); carved into the town ground or riding on the ground. */
  w: number;
  pave: number;
  /**
   * Gull Britannia: (roads) each side's carriageway half-width and pavement width at each sample, fitted to the house
   * fronts (`fitToBuildings`): w and pave where nothing stands in the way. Left of travel (+) and right (-).
   */
  wl: Float32Array;
  wr: Float32Array;
  pl: Float32Array;
  pr: Float32Array;
  carved: boolean;
  flags: number;
  /** Gull Britannia: (groundeye) how it is painted (`openPaint`). */
  open?: 0 | 1 | 2;
  /**
   * Gull Britannia: (ways) 1 at a sample beyond the towns' grid, where the strip is draped on the ground as drawn (the 8 m
   * terrain's triangles: `farGround`) with the ground's own cross-fall, in place of a level section with a face down one
   * side. Undefined where the network has no grid (a test's stand-in town).
   */
  drape?: Uint8Array;
  /**
   * Gull Britannia: (warfleet) 1 at a sample carried on walls over the ground (Castle Road's embankment and bridge at
   * Warfleet, src/render/layout67/warfleetBridge.ts): the ground is not cut or filled to it, its strip is drawn in a
   * mesh of its own that the bake leaves out, and another road may pass under it. 2 where its uphill side is made ground.
   */
  raised?: Uint8Array;
  /** Gull Britannia: (warfleet) a road's footway (FOOTWAYS): how far beyond its edge the ground is cut to it, by sample (m). */
  clear?: Float32Array;
}

/**
 * Gull Britannia: (warfleet) which of two roads one over the other is meant (`surfaceAt`): the one whose level is
 * nearest `h`, or, without it, the one that runs most nearly along (de, dn); 'ground' leaves out any road on a bridge
 * or its walls (what a house beside it stands on). With none of them, the upper one, which is what is seen.
 */
export type RoadLevel = { h?: number; de?: number; dn?: number } | 'ground';

/** Gull Britannia: (warfleet) the raised roads' strips, a mesh of their own (`RoadNetwork.mesh`): solid by plan, not by the bake. */
export const RAISED_ROAD = 'raised-road';

/** Gull Britannia: (ways) a road or path beyond the towns' grid is sampled this often (m), draped on the drawn ground. */
const DRAPE_STEP_M = 2;
/** Gull Britannia: (platforms, D136) a draped strip's top falls across by at most this (1 in 12): a lane benched into its hill. */
const DRAPE_CROSS_MAX = 1 / 12;
/** Gull Britannia: (platforms, D136) a draped lane across a fall gentler than this lies on the ground as drawn; at twice it, it is benched whole. */
const DRAPE_LEAN_OK = 1 / 8;
/**
 * Gull Britannia: (platforms, D136) the low side of a benched strip is a fill's battered bank, not an upright face: it
 * runs out this far (m) for every metre it falls, to at most DRAPE_BATTER_MAX m, and meets the drawn ground there. Drawn
 * upright, 9 km of the country's lanes stood on green walls up to 3.4 m high.
 */
const DRAPE_BATTER = 1.5;
const DRAPE_BATTER_MAX = 8;
/** Gull Britannia: (platforms) how far (m) a bench's bank goes into the turf at its foot: between two samples the 8 m ground may lie lower than the line of feet. */
const DRAPE_SINK = 0.3;
/** Gull Britannia: (platforms) a benched lane's bank is drawn wherever its edge stands this far (m) over the ground: between two samples the ground may fall further. Not at low detail (the performance preset), where FACE_DROP_M stands: 3 cm took the roads from 421 k to 563 k triangles and s08 over its cap. */
const DRAPE_FACE_M = 0.03;
/** Gull Britannia: (platforms) a draped road's end lies on the ground for the first of these (m), and takes its bench by the second. */
const DRAPE_EASE_M = [3, 12] as const;
/** Gull Britannia: footpaths lower the town ground this far beyond their edges (m), to this far under them (m). */
export const PATH_CLEAR = 3.6;
export const PATH_UNDER = 0.06;
/** Gull Britannia: (roads) a road's or a path's edge standing this far (m) over the ground beside it has a face drawn down. */
const FACE_DROP_M = 0.12;
/**
 * Gull Britannia: (hollows) earth does not stand upright: a face over this (m) down the edge of a road or path on the
 * towns' grid is a rubble retaining wall, wherever the road began. In the country's colours the wall under Swannaton
 * Road's hairpin, 3.3 m high over Warfleet Road, was a flat sheet of brown.
 */
const EARTH_FACE_M = 0.9;
// Gull Britannia: (the lead) `clearTar` leaves a point that is over a road's level by less than this (m): two roads that
// meet on one level differ by a centimetre or two from sample to sample, and that is not earth on the tar.
const CLEAR_TAR_M = 0.03;
const CLEAR_TAR_REACH_M = 4;
/** Gull Britannia: (platforms) a point this far (m) inside a road's carriageway, and on no lower road's, keeps that road's level. */
const CLEAR_TAR_HOLD_M = 0.3;
/**
 * Gull Britannia: (platforms, D135) where `clearTar` works: the named places where two roads on different levels share
 * a cell and earth lay across the lower one's tar (the lead's trial, lead/tar16). Over the whole town the rule traded
 * buried tar for edges in the air (Kingswear's contour roads 3 to 4 m up with no face drawn), so it is kept to these,
 * each read by the ways audit before and after (tests/fabric/wayAudit.test.ts, "keeps the earth off the tar"). Centre
 * (e, n) and radius (m).
 */
export const TAR_PLACES: readonly { at: readonly [number, number]; r: number; name: string }[] = [
  { at: [140, 130], r: 30, name: "Kingswear's Fore Street above the station" },
  { at: [225, 186], r: 30, name: 'the Brixham Road junction' },
];
/**
 * Gull Britannia: (hollows; `clearStrips`) a road's strip is read against the ground's triangles this often along (m), at
 * this many places each side of its line, and the turf is kept this far under it (m).
 */
const STRIP_READ_M = 0.75;
const STRIP_ACROSS = 3;
const STRIP_UNDER_M = 0.02;
/** Gull Britannia: (hollows) a corner of the ground may be dug to about this far (m) under the tar it is cleared from. */
const STRIP_DIG_M = 0.4;
/** Gull Britannia: (hollows) a point under a road's own strip or this far beyond it (m), and under no lower road's, is that road's: it is lowered by STRIP_HELD_M at most, any other by STRIP_FREE_M. */
const STRIP_HOLD_M = 2;
const STRIP_OWN_M = 0.2; // Gull Britannia: (hollows) and to the very road whose own ground it is, at a hollow in that road
const STRIP_HELD_M = 0.1;
const STRIP_FREE_M = 1.5;
/** Gull Britannia: (roads) a road's corridor yields to another road's own strip: this far (m) is added to its distance. */
const CORRIDOR_TIER = 1000;
/** Gull Britannia: (hollows) a footpath has the ground under its own strip this far (m) beyond a road's. */
const PATH_OFF_ROAD_M = 1.5;
/** Gull Britannia: (hollows) ... and there its own ground is this far (m) beyond its edge, so that a point is never a whole cell from it. */
const PATH_OWN_M = 2.2;
/** Gull Britannia: (roads) the narrowest pavement drawn (m): an old street's footway between the kerb and the house fronts. */
export const MIN_PAVEMENT_M = 0.8;
/** Gull Britannia: (plots12, D389) a run of pavement shorter than this (m) that joins no other is not drawn (`layPavements`). */
export const LOOSE_PAVEMENT_M = 6;
const PAVEMENT_TOUCH_M = 1.2;
const PAVEMENT_CORNER_M = 2.5;
/** Gull Britannia: (roads) a carriageway is narrowed to the house fronts no further than this either side of its line (m). */
export const MIN_HALF_M = 1.75;
/**
 * Gull Britannia: (the lead) where a house front has narrowed a side (fitToBuildings), its outermost strip is drawn this
 * far (m) on, under the wall: the fit keeps 0.05 m off the nearest front of three readings, and beside a front that is
 * not quite parallel, or steps back, that left a sliver of the ground's grass between the tar and the houses (Southtown).
 * Drawing only: the fitted widths, which the walkers and the audit read, are as they were.
 */
export const FRONT_TUCK_M = 0.35;
/**
 * Gull Britannia: (roads) how far beyond its strip (m) the ground is a road's own, before any other road's corridor or a
 * path's strip: three quarters of the town ground's 4 m cell, so that the points either side of the strip's edge are at
 * the road's level and no triangle of a bank beyond rises through its tar.
 */
const OWN_M = 3;

/**
 * Gull Britannia: (roads; the owner, 14 Dec 2026: "connect and correct all roads and paths") a flight of steps, as the
 * map's steps are (Castle Steps, Nelson Steps, Horn Hill, Cox's Steps, School Steps, Brown's Hill, Mount Flagon, St
 * Petrox Steps and the castle's and the hillsides' unnamed flights): treads of granite or slate between risers of about
 * 0.17 m (`rise`), none shorter than `going` m (a steeper bank takes taller steps), `half` m either side of the map's
 * line (1.5 m in the towns, 1.2 m in the country: E, from the lanes' widths), with a stone wall down each side where a
 * tread stands over the ground. Before, the map's steps were not drawn at all, and every path that met one ended at a
 * bank (Castle Steps fell 4.7 m in 2 m behind Bayard's Cove).
 */
export const STEPS = {
  /** Gull Britannia: (warfleet) up the side of a bridge: a taller, narrower stair with a landing at its head (m; E). */
  bridgeRise: 0.19,
  bridgeGoing: 0.2,
  bridgeLanding: 1.1, rise: 0.17, going: 0.2, half: { town: 0.75, country: 0.6 }, sample: 0.5, smooth: 1.2 } as const;

/** Gull Britannia: (roads) a flight of steps: its profile (the smoothed line), where each riser stands and each tread's top. */
export interface Flight {
  p: Profile;
  /** Distance along the flight of each riser (m), in order. */
  risers: number[];
  /** Each tread's top (m ODN): one more than the risers. */
  treads: number[];
  /** Gull Britannia: (warfleet) a square landing where a masonry flight turns: its middle, the way in to it, half its side. */
  pad?: { e: number; n: number; de: number; dn: number; half: number; h: number };
}

const gauss = (x: number, s: number) => Math.exp(-(x * x) / (2 * s * s));

/** Gull Britannia: whether the step of profile `p` between samples k and k2 has a parking apron on the side of `side`. */
const apronOn = (p: Profile, k: number, k2: number, side: number): boolean => k !== k2 && p.apron[k] !== 0 && p.apron[k] === p.apron[k2] && p.apron[k]! > 0 === side > 0;

/**
 * Gull Britannia: (warfleet; O-73, D184) footpaths of the map that are a road's own footway, by one end of the path and
 * the road's name. Warfleet Road's uphill side from Weeke Hill's foot to Above Town: the 25-inch sheet of about 1904
 * has a narrow strip between the road and the house plots there, with no wall or steps to say that it was raised.
 */
const FOOTWAYS: readonly {
  from: readonly [number, number];
  road: string;
  /** Where a house's corner comes to within 4 m of the road's line: the strip there is let that far on to the tar (m). */
  pinch: readonly { at: readonly [number, number]; by: number }[];
}[] = [{ from: [-34.4, -473.1], road: 'Warfleet Road', pinch: [{ at: [-128.7, -425.8], by: 0.2 }, { at: [-140.6, -417.0], by: 0.35 }] }];
/** Gull Britannia: (warfleet) how far a footway's strip stands over the road's edge (m; E). */
const FOOTWAY_KERB = 0.08;
/** Gull Britannia: (warfleet) and how far beyond a footway's edge the bank behind it is cut back to it (m). */
const FOOTWAY_CLEAR = 2.6;

/** Gull Britannia: (roads) the longest gap between a road's or a path's end and the line it stops short of that is closed (m). */
export const JOIN_GAP_M = 8;

/**
 * Gull Britannia: (roads; the owner, 15 Dec 2026: "some roads are incomplete ... Some are broken") the data's lines
 * often stop a few metres short of the road they meet (a service road at Townstal, a close's mouth, the paths at
 * Church Close and up from the Lower Ferry): drawn as they are, each ended in a blunt end on the verge. Each end of a
 * road or path that is not on another line, and has one within JOIN_GAP_M of its edge more or less ahead of it, is
 * carried on to that line's edge (0.3 m into it). The flights of steps keep their own ends, but a path may be carried
 * to one. Copies: the data is not changed, so the traffic, the parking and the walkers, which read the data, are as
 * they were; only what is drawn and carved is joined.
 */
export function joinNearEnds(roads: RoadsData['roads']): RoadsData['roads'] {
  const out = roads.map((r) => ({ ...r, l: r.l.map((q) => [q[0]!, q[1]!] as [number, number]) }));
  const half = (r: (typeof out)[number]) => roadWidth(r.c, r.n ?? undefined, r.l[0]![0], r.l[0]![1]) / 2;
  const B = 25;
  const cells = new Map<string, number[]>();
  out.forEach((r, i) => {
    if (r.l.length < 2) return;
    const seen = new Set<string>();
    // Every 10 m along each stretch, so that a long straight stretch is found from its middle too.
    const pts: [number, number][] = [];
    for (let a = 0; a < r.l.length; a++) {
      const [ea, na] = r.l[a]!;
      pts.push([ea!, na!]);
      const b = r.l[a + 1];
      if (!b) continue;
      const m = Math.floor(Math.hypot(b[0]! - ea!, b[1]! - na!) / 10);
      for (let q = 1; q <= m; q++) pts.push([ea! + ((b[0]! - ea!) * q) / (m + 1), na! + ((b[1]! - na!) * q) / (m + 1)]);
    }
    for (const [e, n] of pts) {
      for (let de = -1; de <= 1; de++) {
        for (let dn = -1; dn <= 1; dn++) {
          const k = `${Math.floor(e / B) + de},${Math.floor(n / B) + dn}`;
          if (seen.has(k)) continue;
          seen.add(k);
          const l = cells.get(k);
          if (l) l.push(i);
          else cells.set(k, [i]);
        }
      }
    }
  });
  /** The nearest point of line `l` to (e, n), leaving out the stretch within `skip` m of the point itself along it. */
  const nearest = (l: readonly (readonly number[])[], e: number, n: number) => {
    let best = { d: Infinity, e: 0, n: 0 };
    for (let a = 0; a + 1 < l.length; a++) {
      const [ea, na] = l[a]!;
      const [eb, nb] = l[a + 1]!;
      const de = eb! - ea!;
      const dn = nb! - na!;
      const L2 = de * de + dn * dn || 1;
      const t = Math.max(0, Math.min(1, ((e - ea!) * de + (n - na!) * dn) / L2));
      const pe = ea! + de * t;
      const pn = na! + dn * t;
      const d = Math.hypot(e - pe, n - pn);
      if (d < best.d) best = { d, e: pe, n: pn };
    }
    return best;
  };
  out.forEach((r, i) => {
    if (r.c === 'x' || r.l.length < 2) return;
    for (const end of [0, 1]) {
      const l = r.l;
      const [e, n] = end === 0 ? l[0]! : l[l.length - 1]!;
      // Kingswear's ends are agent contour's.
      if (contourGround(e, n)) continue;
      const [pe, pn] = end === 0 ? l[1]! : l[l.length - 2]!;
      const len = Math.hypot(e - pe, n - pn) || 1;
      const ue = (e - pe) / len;
      const un = (n - pn) / len;
      let joined = false;
      let best: { gap: number; e: number; n: number; reach: number } | undefined;
      for (const j of cells.get(`${Math.floor(e / B)},${Math.floor(n / B)}`) ?? []) {
        const o = out[j]!;
        if (o.l.length < 2) continue;
        // Its own line counts only away from this end (a loop back onto itself).
        const line = j === i ? (end === 0 ? o.l.slice(2) : o.l.slice(0, -2)) : o.l;
        if (line.length < 2) continue;
        const q = nearest(line, e, n);
        const h = half(o);
        if (q.d <= Math.max(0.5, h)) {
          joined = true;
          break;
        }
        const gap = q.d - h;
        if (gap > JOIN_GAP_M || j === i) continue;
        // Not behind it: never back along the road's own last stretch.
        if (((q.e - e) * ue + (q.n - n) * un) / q.d < 0) continue;
        if (!best || gap < best.gap) best = { gap, e: q.e, n: q.n, reach: Math.max(0, h - 0.3) };
      }
      if (joined || !best) continue;
      const d = Math.hypot(best.e - e, best.n - n);
      const to: [number, number] = [best.e + ((e - best.e) / d) * best.reach, best.n + ((n - best.n) / d) * best.reach];
      if (end === 0) l.unshift(to);
      else l.push(to);
    }
  });
  return out;
}

/** Height priority by class (m): main roads over side streets over service roads and car parks. */
const CLASS_LIFT: Record<string, number> = { p: 0.035, s: 0.03, t: 0.025, u: 0.02, r: 0.015, l: 0.012, v: 0.008, w: 0.004, f: 0 };
/**
 * Gull Britannia: (the lead; O-73) roads' ends within JOINT_M of each other are one joint, and each end is eased to the
 * joint's level over its last JOINT_EASE_M, or JOINT_EASE_PER_M for each metre it is moved where that is longer (half
 * of a shorter piece). At a joint the most important roads' ends set the level (JOINT_RANK): a side road comes to the
 * main road, not the main road to it.
 */
export const JOINT_M = 1;
export const JOINT_EASE_M = 12;
export const JOINT_EASE_PER_M = 30;
/** Gull Britannia: (hollows) an end carried on to a road by `joinNearEnds` is eased to it by no more than this (m). */
const JOINT_CARRIED_M = 0.6;
const JOINT_RANK: Record<string, number> = { p: 6, s: 5, t: 4, u: 3, r: 2, l: 2, v: 1 };

export class RoadNetwork {
  readonly profiles: Profile[] = [];
  /** Sample index: cell key → [profile, sample] pairs, for surfaceAt. */
  private readonly index = new Map<number, number[]>();
  private static readonly CELL = 12;

  /**
   * `ground(e, n)` is the picture's ground before any carving; `town` the grid that will be carved (roads inside it
   * are carved, the rest ride on the ground).
   */
  /** Gull Britannia: (roads) the lines as drawn: the data's, with the ends that stopped short joined (`joinNearEnds`). */
  readonly lines: RoadsData['roads'];

  /**
   * Gull Britannia: (ways) the ground as drawn beyond the towns' grid (the 8 m terrain's own triangles), where a strip is
   * draped. `ground` where none is given.
   */
  private readonly far: (e: number, n: number) => number;

  /** Gull Britannia: (hollows) whether `joinNearEnds` carried this end of a road (sample k, the first or the last) on from the data's. */
  private readonly carriedEnd: (p: Profile, k: number) => boolean;

  constructor(data: RoadsData, ground: (e: number, n: number) => number, private readonly town?: GroundGrid, far?: (e: number, n: number) => number) {
    const S = ROAD_STYLE;
    this.far = far ?? ground;
    const asData = data.roads;
    data = { ...data, roads: joinNearEnds(data.roads) };
    // Gull Britannia: (hollows) which ends the drawing carried on to a road the data stops short of.
    this.carriedEnd = (p, k) => {
      const q = asData[p.src]!.l[k === 0 ? 0 : asData[p.src]!.l.length - 1]!;
      return Math.hypot(p.e[k]! - q[0], p.n[k]! - q[1]) > 0.01;
    };
    this.lines = data.roads;
    // Junctions of the roads (not the footpaths): where three or more road ends or through-vertices meet. Each
    // keeps the widest reach (half carriageway and a pavement) of the roads that meet there.
    const key = (e: number, n: number) => `${Math.round(e * 2)},${Math.round(n * 2)}`;
    const node = new Map<string, { deg: number; reach: number }>();
    const isPath = (c: string) => c === 'f' || c === 'w' || c === 'x';
    for (const r of data.roads) {
      if (isPath(r.c) || r.l.length < 2) continue;
      const reach = roadWidth(r.c, r.n, r.l[0]![0], r.l[0]![1]) / 2 + (inTown(r.l[0]![0], r.l[0]![1]) ? (S.pavement[r.c] ?? 0) : 0);
      r.l.forEach(([e, n], i) => {
        const k = key(e, n);
        const x = node.get(k) ?? { deg: 0, reach: 0 };
        x.deg += i === 0 || i === r.l.length - 1 ? 1 : 2;
        x.reach = Math.max(x.reach, reach);
        node.set(k, x);
      });
    }
    const jIndex = new Map<string, { e: number; n: number; reach: number }[]>();
    const jk = (e: number, n: number) => `${Math.floor(e / 20)},${Math.floor(n / 20)}`;
    for (const [k, x] of node) {
      if (x.deg < 3) continue;
      const [a, b] = k.split(',').map(Number);
      const j = { e: a! / 2, n: b! / 2, reach: x.reach };
      const list = jIndex.get(jk(j.e, j.n)) ?? [];
      list.push(j);
      jIndex.set(jk(j.e, j.n), list);
    }
    /** Distance to the nearest junction, less that junction's reach (≤ 0 inside the junction's mouth). */
    const clearOfJunction = (e: number, n: number) => {
      let best = Infinity;
      const ci = Math.floor(e / 20);
      const cj = Math.floor(n / 20);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (const j of jIndex.get(`${ci + di},${cj + dj}`) ?? []) best = Math.min(best, Math.hypot(j.e - e, j.n - n) - j.reach);
      return best;
    };
    const inGrid = (e: number, n: number) => !!town && e > town.e0 + 8 && n > town.n0 + 8 && e < town.e0 + town.nx * town.cell - 8 && n < town.n0 + town.ny * town.cell - 8;

    for (const [src, r] of data.roads.entries()) {
      if (r.c === 'x' || r.l.length < 2) continue;
      // Cumulative length, then samples every `step` m (and at every vertex where the road turns sharply).
      const cum = [0];
      for (let i = 1; i < r.l.length; i++) cum.push(cum[i - 1]! + Math.hypot(r.l[i]![0] - r.l[i - 1]![0], r.l[i]![1] - r.l[i - 1]![1]));
      const len = cum[cum.length - 1]!;
      if (len < 2) continue;
      const at = (s: number) => {
        const x = Math.max(0, Math.min(len, s));
        let i = 1;
        while (i < cum.length - 1 && cum[i]! < x) i++;
        const p0 = r.l[i - 1]!;
        const p1 = r.l[i]!;
        const f = (x - cum[i - 1]!) / (cum[i]! - cum[i - 1]! || 1);
        return [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f] as const;
      };
      // Every 3 m in the towns (carved into the finer ground), every 6 m in the country.
      // Gull Britannia: (agent contour) and a road on Kingswear's hill that runs almost all its length in the grid: Lower
      // and Higher Contour Roads end 40 m past its edge, and riding on the ground (no lower than either edge) they stood
      // up to 2 m over the hillside below them for 600 m (tests/gull/contour.test.ts).
      // Gull Britannia: (ways; the owner, 16 Dec 2026: "many seem to be too high above ground, too thick") with a grid, a
      // road with any of its line in it is carved where it is in it and draped on the drawn ground where it is not. Riding
      // on the ground, level across at the higher edge, a lane across a hillside stood up to 6 m over the ground at its
      // lower edge on a face of earth (Fairview Road, Victoria Road's top, Waterpool Road: 17 km of faces over 0.3 m), and
      // the houses' shelves were cut beside it, because a road that is not carved marks no ground as its own.
      const anyIn = !!this.town && r.l.some(([e, n]) => inGrid(e, n));
      const carved = (inGrid(r.l[0]![0], r.l[0]![1]) && inGrid(r.l[r.l.length - 1]![0], r.l[r.l.length - 1]![1])) || (!!this.town && mostlyInGrid(r.l, inGrid)) || anyIn;
      // Draped pieces are sampled every 2 m: the 8 m terrain's triangles bend between samples 6 m apart, and a strip
      // straight across a crease between them lay under the turf.
      const someOut = !!this.town && r.l.some(([e, n]) => !inGrid(e, n));
      const steps = Math.max(1, Math.ceil(len / (someOut ? DRAPE_STEP_M : carved ? S.step : 2 * S.step)));
      const N = steps + 1;
      const p: Profile = {
        c: r.c,
        src,
        name: r.n ?? '',
        e: new Float64Array(N),
        n: new Float64Array(N),
        de: new Float64Array(N),
        dn: new Float64Array(N),
        h: new Float64Array(N),
        mark: new Float32Array(N),
        kerb: new Uint8Array(N),
        apron: new Int8Array(N),
        s: new Float64Array(N),
        ds: len / steps,
        w: roadWidth(r.c, r.n, r.l[0]![0], r.l[0]![1]) / 2,
        pave: 0,
        wl: new Float32Array(N),
        wr: new Float32Array(N),
        pl: new Float32Array(N),
        pr: new Float32Array(N),
        carved: false,
        flags: 0,
      };
      const path = r.c === 'f' || r.c === 'w';
      const [e0, n0] = r.l[0]!;
      const town = inTown(e0, n0);
      p.carved = carved;
      if (town && !path && !PLAIN.some((b) => r.l.every(([e, n]) => e >= b.e0 && e <= b.e1 && n >= b.n0 && n <= b.n1))) p.pave = S.pavement[r.c] ?? 0;
      const name = r.n ?? '';
      const setts = !path && isSetts(name, r.c);
      if (p.pave > 0) p.flags |= MARK.kerbed;
      if (town) p.flags |= MARK.town;
      p.open = openPaint(name, r.c, r.l); // Gull Britannia: (groundeye)
      if (setts) p.flags |= MARK.setts;
      // Gull Britannia (roads): centre lines on the through roads and the main roads out of town only; no edge lines.
      else if (!path && (r.c === 'p' || r.c === 's' || r.c === 't') && (town ? THROUGH_STREETS.has(name) : r.c !== 't')) p.flags |= MARK.centre;
      if (!path && !setts && town && YELLOW_STREETS.has(name) && (name !== 'Victoria Road' || e0 > VICTORIA_BOTTOM)) p.flags |= MARK.yellow;
      if (!path && !town && r.c === 'v') p.w = 1.5;
      if (path && !town) p.w = 0.6;
      p.wl.fill(p.w);
      p.wr.fill(p.w);
      p.pl.fill(p.pave);
      p.pr.fill(p.pave);
      if (this.town) p.drape = new Uint8Array(N);
      const raw = new Float64Array(N);
      for (let k = 0; k < N; k++) {
        const s = (len * k) / steps;
        const [e, n] = at(s);
        const [qe, qn] = at(s + 0.75);
        const [oe, on] = at(s - 0.75);
        const dl = Math.hypot(qe - oe, qn - on) || 1;
        p.e[k] = e;
        p.n[k] = n;
        p.de[k] = (qe - oe) / dl;
        p.dn[k] = (qn - on) / dl;
        p.s[k] = s;
        const c = ground(e, n);
        // Gull Britannia: (ways) beyond the grid, on the ground as drawn there, draped.
        if (p.drape && !inGrid(e, n)) {
          p.drape[k] = 1;
          raw[k] = this.far(e, n);
        } else if (p.carved) raw[k] = c;
        else {
          // Riding on the ground: no lower than the ground at either edge (it must not be buried).
          const le = -p.dn[k]! * p.w;
          const ln = p.de[k]! * p.w;
          raw[k] = Math.max(c, ground(e + le, n + ln), ground(e - le, n - ln));
        }
      }
      // Smooth the long profile (the ground grid's steps would otherwise show), keeping the ends.
      const rad = Math.ceil((2.5 * S.smooth) / S.step);
      for (let k = 0; k < N; k++) {
        let sum = 0;
        let wt = 0;
        for (let q = Math.max(0, k - rad); q <= Math.min(N - 1, k + rad); q++) {
          const g = gauss((q - k) * (len / steps), S.smooth);
          sum += raw[q]! * g;
          wt += g;
        }
        const sm = sum / wt;
        // A road riding on the ground stays above it; a carved one may cut a little into a crest.
        // Where two roads overlap (junctions, a street over a car park), the more important lies a little higher,
        // so the surfaces never fight for the same depth.
        // Gull Britannia: a footpath is never smoothed below the ground at its middle (with carve() lowering the ground
        // beside it, the ground's 4 m triangles no longer rise through it in steps; agent ground).
        // Gull Britannia: (ways) a draped sample is not smoothed: it lies on the drawn ground, which it follows across.
        p.h[k] = (p.drape?.[k] ? raw[k]! : p.carved && !path ? sm : Math.max(sm, raw[k]!)) + (path ? 0.04 : 0.02) + (CLASS_LIFT[r.c] ?? 0);
        const clear = clearOfJunction(p.e[k]!, p.n[k]!);
        p.mark[k] = len < 12 ? 0 : Math.min(1, Math.max(0, (clear - S.junctionClear) / 3));
        p.kerb[k] = p.pave > 0 && clear > 1 ? 1 : 0;
      }
      const pi = this.profiles.length;
      this.profiles.push(p);
      for (let k = 0; k < N; k++) {
        const ck = this.cellKey(p.e[k]!, p.n[k]!);
        const list = this.index.get(ck) ?? [];
        list.push(pi, k);
        this.index.set(ck, list);
      }
    }
    // Gull Britannia: (the lead; O-73) the ends of roads that meet end to end, at one level, before the bridge and the
    // footways read them.
    this.meetRoadEnds();
    // Gull Britannia: (warfleet) Castle Road over Warfleet Creek Road on its bridge, before anything reads a road's level.
    this.holdBridge(ground);
    this.layFootways();
    // Gull Britannia: (roads) each footpath's end at the level of the road it joins, eased over its last 12 m: a path read
    // its level off the ground as it was before the road was cut, and met the road 0.6 m over its tar (Warfleet's).
    for (const p of this.profiles) {
      if (p.c !== 'f' && p.c !== 'w') continue;
      const N = p.h.length;
      const len = p.s[N - 1]!;
      for (const end of [0, N - 1]) {
        if (contourGround(p.e[end]!, p.n[end]!)) continue; // agent contour's
        const m = this.roadSurfaceAt(p.e[end]!, p.n[end]!);
        if (m === undefined) continue;
        const d = m + 0.01 - p.h[end]!;
        if (Math.abs(d) < 0.02) continue;
        const reach = Math.min(12, len * 0.5);
        for (let k = 0; k < N; k++) {
          const x = Math.abs(p.s[k]! - p.s[end]!) / reach;
          if (x >= 1) continue;
          const f = 0.5 + 0.5 * Math.cos(Math.PI * x);
          p.h[k] = p.h[k]! + d * f;
        }
      }
    }
    // Gull Britannia: (castleway; the owner, 14 Dec 2026: "connect and correct all roads and paths") and a footpath's end
    // that meets another footpath, at that path's level, eased the same way. Each read its level off its own line, and on
    // the steep country paths a path's end stood up to 0.9 m over the path it joins (the hairpin on the hill at (-348,
    // -351), the castle's woods): where two paths' strips share the ground, `carve` lays the lower, and the other's end was
    // left in the air. Taken in the data's order; a path whose end meets one already eased meets it level and is left.
    for (const p of this.profiles) {
      if (p.c !== 'f' && p.c !== 'w') continue;
      const N = p.h.length;
      const len = p.s[N - 1]!;
      for (const end of [0, N - 1]) {
        const e = p.e[end]!;
        const n = p.n[end]!;
        if (contourGround(e, n) || inBayardsFort(e, n) || this.roadSurfaceAt(e, n) !== undefined) continue;
        const m = this.pathLevelAt(e, n, p);
        if (m === undefined) continue;
        const d = m - p.h[end]!;
        if (Math.abs(d) < 0.02) continue;
        const reach = Math.min(12, len * 0.5);
        for (let k = 0; k < N; k++) {
          const x = Math.abs(p.s[k]! - p.s[end]!) / reach;
          if (x >= 1) continue;
          const f = 0.5 + 0.5 * Math.cos(Math.PI * x);
          p.h[k] = p.h[k]! + d * f;
        }
      }
    }
    // Gull Britannia: (roads) the flights of steps, once every road and path has its level: each meets what it joins.
    for (const [src, r] of data.roads.entries()) if (r.c === 'x' && r.l.length >= 2) this.addFlight(src, r.l, ground, inGrid);
  }

  /**
   * Gull Britannia: (warfleet; O-73, D184) a footpath of the map that is a road's footway (FOOTWAYS): laid along the
   * road's edge at its level, a kerb up. It read its level off the hillside before the road was cut into it, and the
   * road's own ground is the road's (`carve`), so its strip stood 1 to 3 m in the air for its whole length. Its line in
   * the map runs up to a metre inside the tar in places and a metre off it in others: the strip is set to the road's edge. The map's line,
   * from which the walkers are dealt, is not touched: they keep to the strip as drawn (`pathLane`).
   */
  private layFootways(): void {
    for (const f of FOOTWAYS) {
      for (const p of this.profiles) {
        if (p.c !== 'f' || Math.min(...[0, p.h.length - 1].map((k) => Math.hypot(p.e[k]! - f.from[0], p.n[k]! - f.from[1]))) > 2) continue;
        const roads = this.profiles.filter((q) => q.name === f.road);
        const N = p.h.length;
        // The bank behind it is cut back less than a path's bench, or it takes the garden from under two houses above it
        // (3563 and 3574); at a pinch, where the road leaves it least, the whole bench.
        p.clear = new Float32Array(N).map((_, k) => (f.pinch.some((x) => Math.hypot(x.at[0] - p.e[k]!, x.at[1] - p.n[k]!) < 10) ? PATH_CLEAR : FOOTWAY_CLEAR));
        for (let k = 0; k < N; k++) {
          let d = Infinity;
          let r: Profile | undefined;
          let i = 0;
          for (const q of roads)
            for (let j = 0; j < q.h.length; j++) {
              const x = Math.hypot(q.e[j]! - p.e[k]!, q.n[j]! - p.n[k]!);
              if (x < d) [d, r, i] = [x, q, j];
            }
          if (!r || d > r.w + 3) continue;
          const ve = p.e[k]! - r.e[i]!;
          const vn = p.n[k]! - r.n[i]!;
          const along = ve * r.de[i]! + vn * r.dn[i]!;
          const lat = -ve * r.dn[i]! + vn * r.de[i]!;
          p.h[k] = RoadNetwork.levelAlong(r, i, along) + FOOTWAY_KERB;
          // Along the tar's edge, but at its two ends, where it comes to the road, and where another road leaves it no room.
          const end = Math.min(1, Math.max(0, Math.min(p.s[k]!, p.s[N - 1]! - p.s[k]!) - 3) / 9);
          let room = Infinity;
          for (const q of this.profiles) if (q.c !== 'f' && q.c !== 'w' && q.name !== f.road) for (let j = 0; j < q.h.length; j++) room = Math.min(room, Math.hypot(q.e[j]! - p.e[k]!, q.n[j]! - p.n[k]!) - q.w - p.w);
          const off = Math.min(1, Math.max(0, (room - 1) / 3)) * (r.w + p.w + 0.04 - (f.pinch.find((x) => Math.hypot(x.at[0] - p.e[k]!, x.at[1] - p.n[k]!) < 1)?.by ?? 0) - Math.abs(lat)) * end * (lat < 0 ? -1 : 1);
          p.e[k] = p.e[k]! - r.dn[i]! * off;
          p.n[k] = p.n[k]! + r.de[i]! * off;
          const ck = this.cellKey(p.e[k]!, p.n[k]!);
          const list = this.index.get(ck) ?? [];
          const pi = this.profiles.indexOf(p);
          if (!list.some((v, q) => q % 2 === 0 && v === pi && list[q + 1] === k)) this.index.set(ck, [...list, pi, k]);
        }
      }
    }
  }

  /** Gull Britannia: (warfleet) the bridge of 1863, where this town has its two roads (`holdBridge`). */
  bridge?: BridgeRoad;

  /**
   * Gull Britannia: (the lead; O-73; the owner, 16 Dec 2026: "many seem to have breaks in the road") the ends of roads
   * that meet end to end, at one level. A road's long profile is smoothed along its own line, and at an end the
   * smoothing has only the one side to read: where the data cuts one road into two pieces on a hill, the upper piece
   * ended above the ground there and the lower below it, and the tar broke in a step across the carriageway (0.85 m in
   * Warfleet Road at Ravensbury Drive's end; 48 joints over 0.3 m in the two towns, 8 of them over 0.8 m). A joint's
   * level is the mean of the ends of its most important roads (each less its own class's lift, which it keeps), and
   * every end is eased to it as a footpath's end is to the road it joins. Carved roads only: a draped end lies on the
   * drawn ground, where two ends read the same point. The joint at the head of Warfleet's bridge is the bridge's own
   * (`holdBridge`). The roads' lines are not touched.
   */
  private meetRoadEnds(): void {
    interface End {
      p: Profile;
      k: number;
      group: number;
    }
    const ends: End[] = [];
    const cells = new Map<string, number[]>();
    const key = (i: number, j: number) => `${i},${j}`;
    for (const p of this.profiles) {
      if (!p.carved || JOINT_RANK[p.c] === undefined) continue;
      const N = p.h.length;
      for (const k of N > 1 ? [0, N - 1] : []) {
        if (p.drape?.[k]) continue;
        if (Math.hypot(p.e[k]! - WARFLEET_BRIDGE.head[0], p.n[k]! - WARFLEET_BRIDGE.head[1]) < 3) continue;
        const id = ends.length;
        ends.push({ p, k, group: id });
        const ck = key(Math.floor(p.e[k]! / JOINT_M), Math.floor(p.n[k]! / JOINT_M));
        const list = cells.get(ck);
        if (list) list.push(id);
        else cells.set(ck, [id]);
      }
    }
    // Ends within JOINT_M of each other, and of each other's neighbours, are one joint.
    const root = (i: number): number => {
      while (ends[i]!.group !== i) {
        ends[i]!.group = ends[ends[i]!.group]!.group;
        i = ends[i]!.group;
      }
      return i;
    };
    ends.forEach((a, i) => {
      const ci = Math.floor(a.p.e[a.k]! / JOINT_M);
      const cj = Math.floor(a.p.n[a.k]! / JOINT_M);
      for (let di = -1; di <= 1; di++) {
        for (let dj = -1; dj <= 1; dj++) {
          for (const j of cells.get(key(ci + di, cj + dj)) ?? []) {
            if (j <= i) continue;
            const b = ends[j]!;
            if (Math.hypot(a.p.e[a.k]! - b.p.e[b.k]!, a.p.n[a.k]! - b.p.n[b.k]!) > JOINT_M) continue;
            const ra = root(i);
            const rb = root(j);
            if (ra !== rb) ends[Math.max(ra, rb)]!.group = Math.min(ra, rb);
          }
        }
      }
    });
    const joints = new Map<number, End[]>();
    ends.forEach((a, i) => {
      const r = root(i);
      const list = joints.get(r);
      if (list) list.push(a);
      else joints.set(r, [a]);
    });
    const bare = (a: End) => a.p.h[a.k]! - (CLASS_LIFT[a.p.c] ?? 0);
    // Gull Britannia: (hollows) a joint's ends may lie on the middle of another road's piece, which then sets its level.
    const jointed = new Set<string>();
    const groups = [...joints.values()].map((list) => ({ list, through: this.throughRoad(list[0]!.p.e[list[0]!.k]!, list[0]!.p.n[list[0]!.k]!, list.map((a) => a.p)) }));
    for (const g of groups) {
      // An end carried on to a road by the drawing alone, and well off its level, stops at the foot of the road's wall:
      // Sandquay's yard has four such lanes, 0.9 to 2.6 m under Sandquay Road, and no ramp up to it.
      const a = g.list[0]!;
      if (g.through && this.carriedEnd(a.p, a.k) && Math.abs(g.through.at(a.p.e[a.k]!, a.p.n[a.k]!)! - bare(a)) > JOINT_CARRIED_M) g.through = undefined;
      if (g.through || g.list.length > 1) for (const x of g.list) jointed.add(`${this.profiles.indexOf(x.p)}:${x.k}`);
    }
    // Every joint's level first, from the profiles as they are: a piece with a joint at each end is eased to both. An end
    // eased moves the middle another road ends on, so the joints on a road's middle are gone round again until they lie.
    for (let pass = 0; pass < 6; pass++) {
      const moves: { a: End; d: number }[] = [];
      for (const { list, through } of groups) {
        let level: number;
        if (through) level = through.at(list[0]!.p.e[list[0]!.k]!, list[0]!.p.n[list[0]!.k]!)!;
        else {
          if (new Set(list.map((a) => a.p)).size < 2) continue;
          const top = Math.max(...list.map((a) => JOINT_RANK[a.p.c]!));
          const main = list.filter((a) => JOINT_RANK[a.p.c] === top);
          level = main.reduce((sum, a) => sum + bare(a), 0) / main.length;
        }
        for (const a of list) {
          const d = level - bare(a);
          if (Math.abs(d) >= 0.02) moves.push({ a, d });
        }
      }
      if (!moves.length) break;
      for (const { a, d } of moves) {
        const p = a.p;
        const N = p.h.length;
        const reach = Math.min(Math.max(JOINT_EASE_M, Math.abs(d) * JOINT_EASE_PER_M), p.s[N - 1]! * (jointed.has(`${this.profiles.indexOf(p)}:${a.k === 0 ? N - 1 : 0}`) ? 0.5 : 1));
        for (let k = 0; k < N; k++) {
          if (p.drape?.[k]) continue;
          const x = Math.abs(p.s[k]! - p.s[a.k]!) / reach;
          if (x >= 1) continue;
          p.h[k] = p.h[k]! + d * (0.5 + 0.5 * Math.cos(Math.PI * x));
        }
      }
    }
  }

  /**
   * Gull Britannia: (hollows; O-73) the road whose middle (not within JOINT_M of either of its ends) a joint at (e, n)
   * lies on, inside its carriageway: the most important, then the nearest. `at` is its level at a point on its
   * strip less its class's lift, undefined off it. Undefined where the joint is on no road's middle, or on a draped or
   * raised one's.
   */
  private throughRoad(e: number, n: number, not: readonly Profile[]): { p: Profile; at: (e: number, n: number) => number | undefined } | undefined {
    let best: Profile | undefined;
    let bd = Infinity;
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const p = this.profiles[list[q]!]!;
          if (!p.carved || JOINT_RANK[p.c] === undefined || not.includes(p)) continue;
          const k = list[q + 1]!;
          if (p.drape?.[k]) continue;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          const along = ve * p.de[k]! + vn * p.dn[k]!;
          const lat = Math.abs(-ve * p.dn[k]! + vn * p.de[k]!);
          if (Math.abs(along) > p.ds * 0.6 || lat > p.w) continue;
          const s = p.s[k]! + along;
          if (s < JOINT_M || s > p.s[p.s.length - 1]! - JOINT_M) continue;
          const d = Math.hypot(along, lat) - 100 * JOINT_RANK[p.c]!;
          if (d >= bd) continue;
          bd = d;
          best = p;
        }
      }
    }
    return best && { p: best, at: (pe, pn) => RoadNetwork.stripLevel(best, pe, pn) };
  }

  /** Gull Britannia: (hollows) the level of road `p`'s carriageway at (e, n) less its class's lift, undefined off it. */
  private static stripLevel(p: Profile, e: number, n: number): number | undefined {
    let bk = -1;
    let bd = Infinity;
    for (let k = 0; k < p.h.length; k++) {
      const d = Math.hypot(e - p.e[k]!, n - p.n[k]!);
      if (d < bd) [bd, bk] = [d, k];
    }
    const ve = e - p.e[bk]!;
    const vn = n - p.n[bk]!;
    const along = ve * p.de[bk]! + vn * p.dn[bk]!;
    if (Math.abs(along) > p.ds || Math.abs(-ve * p.dn[bk]! + vn * p.de[bk]!) > p.w) return undefined;
    return RoadNetwork.levelAlong(p, bk, along) - (CLASS_LIFT[p.c] ?? 0);
  }

  /**
   * Gull Britannia: (warfleet; D99, D182) Castle Road's level held over Warfleet Creek Road: from Warfleet Road's end at
   * Weeke Hill's foot down a straight ramp to the bench mark by the lime kiln, and on to the survey's ground beyond the
   * bend (src/render/layout67/warfleetBridge.ts). It read its level off the survey's bare earth, with the bridge taken
   * out, and dipped 8 m to the lower road. The road's line is not touched: the traffic, the parking and the walkers,
   * which are picked over the data's lines, are as they were.
   */
  private holdBridge(ground: (e: number, n: number) => number): void {
    const F = WARFLEET_BRIDGE;
    const near = (p: Profile, q: readonly [number, number]): [number, number] => {
      let k = 0;
      let d = Infinity;
      for (let i = 0; i < p.h.length; i++) {
        const x = Math.hypot(p.e[i]! - q[0], p.n[i]! - q[1]);
        if (x < d) [d, k] = [x, i];
      }
      return [k, d];
    };
    const p = this.profiles.find((x) => x.name === F.road && near(x, F.at)[1] < 6);
    const lane = this.profiles.find((x) => x.name === F.lane && near(x, F.at)[1] < 6);
    const other = this.profiles.find((x) => x.name === F.meets && near(x, F.head)[1] < 3);
    if (!p || !lane || !other || !p.carved) return;
    const [kh] = near(p, F.head);
    const [kf] = near(p, F.foot);
    const [kj] = near(p, F.join);
    if (!(kj < kf && kf < kh)) return;
    const [ko] = near(other, F.head);
    const top = other.h[ko]!;
    const joinH = p.h[kj]!;
    const held = p.h.slice();
    for (let k = kj; k <= kh; k++) {
      const s = p.s[k]!;
      held[k] = k <= kf ? joinH + ((F.footLevel - joinH) * (s - p.s[kj]!)) / (p.s[kf]! - p.s[kj]!) : F.footLevel + ((top - F.footLevel) * (s - p.s[kf]!)) / (p.s[kh]! - p.s[kf]!);
    }
    // The knees eased, the far end kept: past it the ramp is carried on (its slope leaves the mean as it is).
    const at = (k: number) => (k <= kh ? held[Math.max(0, k)]! : 2 * held[kh]! - held[2 * kh - k]!);
    const rad = Math.ceil((3 * F.ease) / p.ds);
    for (let k = Math.max(0, kj - 2); k <= kh; k++) {
      let sum = 0;
      let wt = 0;
      for (let q = -rad; q <= rad; q++) {
        const g = gauss(q * p.ds, F.ease);
        sum += at(k + q) * g;
        wt += g;
      }
      p.h[k] = sum / wt;
    }
    // Where the two lines cross.
    let cross: { s: number; h: number } | undefined;
    for (let i = kf; i < kh && !cross; i++) {
      for (let j = 0; j + 1 < lane.h.length; j++) {
        const ax = p.e[i + 1]! - p.e[i]!;
        const ay = p.n[i + 1]! - p.n[i]!;
        const bx = lane.e[j + 1]! - lane.e[j]!;
        const by = lane.n[j + 1]! - lane.n[j]!;
        const den = ax * by - ay * bx;
        if (Math.abs(den) < 1e-9) continue;
        const cx = lane.e[j]! - p.e[i]!;
        const cy = lane.n[j]! - p.n[i]!;
        const u = (cx * by - cy * bx) / den;
        const v = (cx * ay - cy * ax) / den;
        if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        cross = { s: p.s[i]! + u * p.ds, h: lane.h[j]! + (lane.h[j + 1]! - lane.h[j]!) * v };
        break;
      }
    }
    if (!cross) return;
    const over = (k: number) => p.h[k]! - ground(p.e[k]!, p.n[k]!) > F.walled;
    let k0 = kf;
    let k1 = kf;
    while (k0 > kj && over(k0 - 1)) k0--;
    while (k1 < kh - 1 && over(k1 + 1)) k1++;
    p.raised = new Uint8Array(p.h.length);
    for (let k = k0; k <= k1; k++) {
      const up = ground(p.e[k]! - p.dn[k]! * 4, p.n[k]! + p.de[k]! * 4);
      p.raised[k] = p.s[k]! > cross.s + 6 && p.h[k]! - up < F.wedge ? 2 : 1;
    }
    this.bridge = { p, k0, k1, s: cross.s, lane: cross.h };
  }

  /**
   * Gull Britannia: (castleway) the level of another footpath's strip at (e, n) (the nearest sample's, along its line),
   * or undefined where none but `not` is there.
   */
  private pathLevelAt(e: number, n: number, not: Profile): number | undefined {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    let best: number | undefined;
    let bd = Infinity;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const p = this.profiles[list[q]!]!;
          if (p === not || (p.c !== 'f' && p.c !== 'w')) continue;
          const k = list[q + 1]!;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          const along = ve * p.de[k]! + vn * p.dn[k]!;
          const lat = Math.abs(-ve * p.dn[k]! + vn * p.de[k]!);
          if (Math.abs(along) > p.ds * 0.6 || lat > p.w + 0.6) continue;
          const d = Math.hypot(along, lat);
          if (d >= bd) continue;
          bd = d;
          best = RoadNetwork.levelAlong(p, k, along);
        }
      }
    }
    return best;
  }

  /**
   * Gull Britannia: (roads; the owner, 14 Dec 2026: "buildings set in the road in places") fit each road's cross-section
   * to the house fronts beside it. The widths are by class, not by street: an old street 5 m between its fronts was drawn
   * 6 m wide with a pavement each side, and its kerbs and pavements ran into the walls (Southtown, Lake Street,
   * Clarence Hill and Street, Crowther's Hill, Above Town and some forty more), with the street's walkers inside them.
   * At each sample, each side, the clearance is how far out from the line the first drawn outline stands (the least of
   * the sample's and the half-samples' either side). Where it leaves room, the pavement narrows to it (not under
   * MIN_PAVEMENT_M: below that none is drawn); where it does not, the carriageway gives way first to keep a pavement and
   * then to the front itself, never under MIN_HALF_M from the line. Nothing moves where the fronts leave the class's
   * widths room, nor beside a parking apron, and the ground's cut (`carve`) keeps the class's widths. Call it once,
   * before `carve` and `mesh`.
   */
  fitToBuildings(rings: readonly (readonly (readonly [number, number])[])[]): void {
    const B = 20;
    const buckets = new Map<string, number[]>();
    const boxes = rings.map((r) => {
      let e0 = Infinity, e1 = -Infinity, n0 = Infinity, n1 = -Infinity;
      for (const [e, n] of r) {
        e0 = Math.min(e0, e);
        e1 = Math.max(e1, e);
        n0 = Math.min(n0, n);
        n1 = Math.max(n1, n);
      }
      return { e0, e1, n0, n1 };
    });
    boxes.forEach((b, i) => {
      for (let x = Math.floor(b.e0 / B); x <= Math.floor(b.e1 / B); x++) {
        for (let y = Math.floor(b.n0 / B); y <= Math.floor(b.n1 / B); y++) {
          const k = `${x},${y}`;
          const l = buckets.get(k);
          if (l) l.push(i);
          else buckets.set(k, [i]);
        }
      }
    });
    /** How far along the ray from (e, n) towards (ue, un) the first outline is met, up to `max`; Infinity if none. */
    const clearance = (e: number, n: number, ue: number, un: number, max: number): number => {
      const ee = e + ue * max;
      const ne = n + un * max;
      const seen = new Set<number>();
      let best = Infinity;
      for (let x = Math.floor(Math.min(e, ee) / B); x <= Math.floor(Math.max(e, ee) / B); x++) {
        for (let y = Math.floor(Math.min(n, ne) / B); y <= Math.floor(Math.max(n, ne) / B); y++) {
          for (const i of buckets.get(`${x},${y}`) ?? []) {
            if (seen.has(i)) continue;
            seen.add(i);
            const b = boxes[i]!;
            if (Math.max(e, ee) < b.e0 || Math.min(e, ee) > b.e1 || Math.max(n, ne) < b.n0 || Math.min(n, ne) > b.n1) continue;
            const r = rings[i]!;
            let inside = false;
            for (let a = 0, c = r.length - 1; a < r.length; c = a++) {
              const [ea, na] = r[a]!;
              const [ec, nc] = r[c]!;
              if (na > n !== nc > n && e < ((ec - ea) * (n - na)) / (nc - na) + ea) inside = !inside;
              // Where the ray meets this edge.
              const de = ec - ea;
              const dn = nc - na;
              const den = ue * dn - un * de;
              if (Math.abs(den) < 1e-9) continue;
              const t = ((ea - e) * dn - (na - n) * de) / den;
              const u = ((ea - e) * un - (na - n) * ue) / den;
              if (t >= 0 && t <= max && u >= 0 && u <= 1) best = Math.min(best, t);
            }
            if (inside) return 0;
          }
        }
      }
      return best;
    };
    for (const p of this.profiles) {
      if (p.c === 'f' || p.c === 'w' || p.apron.some((a) => a !== 0)) continue;
      const N = p.h.length;
      const max = p.w + p.pave + 0.5;
      for (const side of [-1, 1]) {
        // The clearance at each sample and half way to the next.
        const half = new Float32Array(2 * N - 1);
        for (let q = 0; q < 2 * N - 1; q++) {
          const k = q >> 1;
          const f = (q & 1) * 0.5;
          const k2 = Math.min(N - 1, k + 1);
          const e = p.e[k]! + (p.e[k2]! - p.e[k]!) * f;
          const n = p.n[k]! + (p.n[k2]! - p.n[k]!) * f;
          const le = -(p.dn[k]! + (p.dn[k2]! - p.dn[k]!) * f);
          const ln = p.de[k]! + (p.de[k2]! - p.de[k]!) * f;
          const l = Math.hypot(le, ln) || 1;
          half[q] = clearance(e, n, (side * le) / l, (side * ln) / l, max);
        }
        const ws = side > 0 ? p.wl : p.wr;
        const ps = side > 0 ? p.pl : p.pr;
        for (let k = 0; k < N; k++) {
          const c = Math.min(half[2 * k]!, half[Math.max(0, 2 * k - 1)]!, half[Math.min(2 * N - 2, 2 * k + 1)]!) - 0.05;
          if (c >= p.w + p.pave) continue;
          if (p.pave > 0 && c - p.w >= MIN_PAVEMENT_M) {
            ps[k] = c - p.w;
            continue;
          }
          if (p.pave > 0 && c - MIN_PAVEMENT_M >= Math.min(p.w, MIN_HALF_M)) {
            ws[k] = Math.min(p.w, c - MIN_PAVEMENT_M);
            ps[k] = c - ws[k]!;
            continue;
          }
          ps[k] = 0;
          ws[k] = Math.max(Math.min(p.w, MIN_HALF_M), Math.min(p.w, c));
        }
      }
    }
    this.pavedCache.clear();
    this.unpaved.clear();
    this.looseStrips.length = 0;
  }

  /** Gull Britannia: (roads) the top of a road's carriageway or drawn pavement at (e, n), footpaths aside; undefined off them. */
  private roadSurfaceAt(e: number, n: number): number | undefined {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    let best: number | undefined;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const p = this.profiles[list[q]!]!;
          if (p.c === 'f' || p.c === 'w') continue;
          const k = list[q + 1]!;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          const along = ve * p.de[k]! + vn * p.dn[k]!;
          if (Math.abs(along) > p.ds * 0.6 || Math.abs(-ve * p.dn[k]! + vn * p.de[k]!) > p.w + 0.3) continue;
          const h = RoadNetwork.levelAlong(p, k, along) + this.crossAt(p, k, k, e, n, -ve * p.dn[k]! + vn * p.de[k]!);
          if (best === undefined || h > best) best = h;
        }
      }
    }
    return best;
  }

  /** Gull Britannia: (warfleet) the flight up the bridge's side, once it is laid (`addFlight`). */
  private onStair?: Flight;
  private stairTop(e: number, n: number): number | undefined {
    const { p, treads } = this.onStair!;
    const N = p.h.length - 1;
    if (Math.hypot(e - p.e[0]!, n - p.n[0]!) > p.s[N]! + 1) return undefined;
    // Through the opening in the wall at its head, whose sill is the last tread.
    const ve = e - p.e[N]!;
    const vn = n - p.n[N]!;
    const on = ve * p.de[N]! + vn * p.dn[N]!;
    if (on > 0 && on < 0.6 && Math.abs(-ve * p.dn[N]! + vn * p.de[N]!) <= p.w) return treads[treads.length - 1];
    const top = this.stepsTop(e, n);
    if (top !== undefined || !this.onStair!.pad) return top;
    // Between the flight and the wall it goes up, on the side it turns to, is rubble to the treads' level
    // (src/render/layout67/warfleetBridge.ts `fill`): who cuts the corner stands on that.
    const inner = Math.sign(-p.dn[0]! * p.de[N]! + p.de[0]! * p.dn[N]!);
    for (let k = 0; k <= N; k++) {
      const ue = e - p.e[k]!;
      const un = n - p.n[k]!;
      const lat = (-ue * p.dn[k]! + un * p.de[k]!) * inner;
      if (Math.abs(ue * p.de[k]! + un * p.dn[k]!) <= p.ds * 0.6 && lat > 0 && lat < p.w + 0.5) return RoadNetwork.treadAt(this.onStair!, p.s[k]!);
    }
    return undefined;
  }
  private static onPad(f: Flight, e: number, n: number): boolean {
    const q = f.pad;
    if (!q) return false;
    const ve = e - q.e;
    const vn = n - q.n;
    return Math.abs(ve * q.de + vn * q.dn) <= q.half && Math.abs(-ve * q.dn + vn * q.de) <= q.half;
  }

  /** Gull Britannia: (warfleet) whether (e, n) is on a road's length on walls. */
  private onRaised(e: number, n: number): boolean {
    const any = this.surfaceAt(e, n, true);
    return any !== undefined && any !== this.surfaceAt(e, n, true, 'ground');
  }

  /** Gull Britannia: (roads) the flights of steps (STEPS), and an index of their samples. */
  readonly flights: Flight[] = [];
  private readonly flightIndex = new Map<number, number[]>();

  /**
   * Gull Britannia: (roads) one flight of steps along `line`: the ground along it smoothed a little, each end set to what
   * it meets there (a road, a pavement, a path) and the difference eased along the flight, then risers placed where the
   * smoothed line has climbed or fallen most of a rise since the last tread, none nearer the last than `going`.
   */
  private addFlight(src: number, line: readonly (readonly [number, number])[], ground: (e: number, n: number) => number, inGrid: (e: number, n: number) => boolean, trimmed = false): void {
    const mid = line[line.length >> 1]!;
    if (contourGround(mid[0], mid[1])) return;
    // The map has some flights twice over (Castle Steps is a way and again a line beside it): the first is drawn.
    const onAFlight = (e: number, n: number) => this.stepsTop(e, n) !== undefined;
    let twice = 0;
    for (let i = 0; i < 9; i++) {
      const f = i / 8;
      const k = Math.min(line.length - 2, Math.floor(f * (line.length - 1)));
      const g = f * (line.length - 1) - k;
      if (onAFlight(line[k]![0] + (line[k + 1]![0] - line[k]![0]) * g, line[k]![1] + (line[k + 1]![1] - line[k]![1]) * g)) twice++;
    }
    if (twice >= 7) return;
    const cum = [0];
    for (let i = 1; i < line.length; i++) cum.push(cum[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
    const len = cum[cum.length - 1]!;
    if (len < 1) return;
    const at = (s: number) => {
      const x = Math.max(0, Math.min(len, s));
      let i = 1;
      while (i < cum.length - 1 && cum[i]! < x) i++;
      const f = (x - cum[i - 1]!) / (cum[i]! - cum[i - 1]! || 1);
      return [line[i - 1]![0] + (line[i]![0] - line[i - 1]![0]) * f, line[i - 1]![1] + (line[i]![1] - line[i - 1]![1]) * f] as const;
    };
    // A flight starts where the road it comes off ends: no tread is laid on a carriageway (a car once climbed the foot
    // of one at the Lower Ferry).
    let s0 = 0;
    let s1 = len;
    if (!trimmed) while (s0 < len && this.roadSurfaceAt(...at(s0)) !== undefined) s0 += 0.25;
    if (!trimmed) while (s1 > s0 && this.roadSurfaceAt(...at(s1)) !== undefined) s1 -= 0.25;
    // Gull Britannia: (warfleet) from the lower road's edge to the wall itself, where the road is on one (the bridge).
    const wall = !trimmed && this.onRaised(...at(s1 + 0.6));
    if (wall) {
      while (s1 + 0.02 < len && this.roadSurfaceAt(...at(s1 + 0.02)) === undefined) s1 += 0.02;
      while (s0 > 0.02 && this.surfaceAt(...at(s0 - 0.02), true, 'ground') === undefined) s0 -= 0.02;
      // (Its lowest tread lies askew of the road: a corner of it is let in under the tar.)
      s0 = Math.max(0, s0 - 0.35);
    }
    if (!trimmed && (s0 > 0 || s1 < len)) {
      if (s1 - s0 < 1) return;
      const cut: [number, number][] = [[...at(s0)]];
      for (let i = 1; i < line.length - 1; i++) if (cum[i]! > s0 && cum[i]! < s1) cut.push([line[i]![0], line[i]![1]]);
      cut.push([...at(s1)]);
      this.addFlight(src, cut, ground, inGrid, wall);
      return;
    }
    const steps = Math.max(1, Math.ceil(len / STEPS.sample));
    const N = steps + 1;
    const [e0, n0] = line[0]!;
    const town = inTown(e0, n0);
    const p: Profile = {
      c: 'x',
      src,
      name: '',
      e: new Float64Array(N),
      n: new Float64Array(N),
      de: new Float64Array(N),
      dn: new Float64Array(N),
      h: new Float64Array(N),
      mark: new Float32Array(N),
      kerb: new Uint8Array(N),
      apron: new Int8Array(N),
      s: new Float64Array(N),
      ds: len / steps,
      w: town ? STEPS.half.town : STEPS.half.country,
      pave: 0,
      wl: new Float32Array(N).fill(town ? STEPS.half.town : STEPS.half.country),
      wr: new Float32Array(N).fill(town ? STEPS.half.town : STEPS.half.country),
      pl: new Float32Array(N),
      pr: new Float32Array(N),
      carved: inGrid(e0, n0) && inGrid(line[line.length - 1]![0], line[line.length - 1]![1]),
      flags: town ? MARK.town : 0,
    };
    const raw = new Float64Array(N);
    for (let k = 0; k < N; k++) {
      const s = (len * k) / steps;
      const [e, n] = at(s);
      const [qe, qn] = at(s + 0.4);
      const [oe, on] = at(s - 0.4);
      const dl = Math.hypot(qe - oe, qn - on) || 1;
      p.e[k] = e;
      p.n[k] = n;
      p.de[k] = (qe - oe) / dl;
      p.dn[k] = (qn - on) / dl;
      p.s[k] = s;
      raw[k] = ground(e, n);
    }
    for (let k = 0; k < N; k++) {
      let sum = 0;
      let wt = 0;
      for (let q = 0; q < N; q++) {
        const g = gauss((q - k) * p.ds, STEPS.smooth);
        if (g < 1e-3) continue;
        sum += raw[q]! * g;
        wt += g;
      }
      p.h[k] = sum / wt;
    }
    // Each end meets the road, pavement or path it joins (as drawn), where there is one.
    const meet = (e: number, n: number) => {
      const r = this.surfaceAt(e, n, true);
      const f = this.pathTop(e, n);
      return r === undefined && f === undefined ? undefined : Math.max(r ?? -Infinity, f ?? -Infinity);
    };
    const m0 = meet(p.e[0]!, p.n[0]!);
    const m1 = meet(p.e[N - 1]!, p.n[N - 1]!);
    const d0 = m0 === undefined ? 0 : m0 - p.h[0]!;
    const d1 = m1 === undefined ? 0 : m1 - p.h[N - 1]!;
    for (let k = 0; k < N; k++) p.h[k] = p.h[k]! + d0 * (1 - p.s[k]! / len) + d1 * (p.s[k]! / len);
    // Gull Britannia: (warfleet) a flight up the side of a bridge is masonry, not cut in the bank: an even grade from the
    // road at its foot to a landing at the deck's level.
    const last1 = this.onRaised(p.e[N - 1]! + p.de[N - 1]! * 0.5, p.n[N - 1]! + p.dn[N - 1]! * 0.5);
    let pad: Flight['pad'];
    const stair = last1 ? { rise: STEPS.bridgeRise, going: STEPS.bridgeGoing } : { rise: STEPS.rise, going: STEPS.going };
    if (last1) {
      const top = this.surfaceAt(p.e[N - 1]! + p.de[N - 1]! * 0.5, p.n[N - 1]! + p.dn[N - 1]! * 0.5, true)!;
      const foot = (this.surfaceAt(p.e[0]! - p.de[0]! * 0.6, p.n[0]! - p.dn[0]! * 0.6, true, 'ground') ?? p.h[0]!) - 0.01;
      // The landing is the turn at its head, where it has one.
      const turn = line.findIndex((q, i) => i > 0 && i < line.length - 1 && Math.abs(Math.sin(Math.atan2(line[i + 1]![0] - q[0], line[i + 1]![1] - q[1]) - Math.atan2(q[0] - line[i - 1]![0], q[1] - line[i - 1]![1]))) > 0.7);
      const run = turn > 0 ? cum[turn]! - p.w : len - STEPS.bridgeLanding;
      if (turn > 0) {
        const [ae, an] = line[turn - 1]!;
        const [ce, cn] = line[turn]!;
        const l = Math.hypot(ce - ae, cn - an);
        pad = { e: ce, n: cn, de: (ce - ae) / l, dn: (cn - an) / l, half: p.w, h: top };
      }
      for (let k = 0; k < N; k++) p.h[k] = foot + (top - foot) * Math.min(1, p.s[k]! / run);
    }
    // The risers: walk the line and step whenever it has left the tread by more than 0.6 of a rise.
    const hAt = (s: number) => {
      const x = Math.max(0, Math.min(N - 1 - 1e-9, s / p.ds));
      const k = Math.floor(x);
      return p.h[k]! + (p.h[Math.min(N - 1, k + 1)]! - p.h[k]!) * (x - k);
    };
    const risers: number[] = [];
    const treads = [p.h[0]!];
    let last = 0;
    for (let s = 0.02; s <= len; s += 0.02) {
      const cur = treads[treads.length - 1]!;
      const d = hAt(s) - cur;
      if (Math.abs(d) < 0.6 * stair.rise || s - last < stair.going || len - s < stair.going * 0.5) continue;
      // A steep bank takes a taller step, but never more than two rises.
      const n = Math.min(2, Math.max(1, Math.round(Math.abs(d) / stair.rise)));
      risers.push(s);
      treads.push(cur + Math.sign(d) * n * stair.rise);
      last = s;
    }
    if (last1) treads[treads.length - 1] = p.h[N - 1]!;
    // The last tread meets the far end's level within half a rise.
    const fi = this.flights.length;
    this.flights.push({ p, risers, treads, ...(pad ? { pad } : {}) });
    if (last1) this.onStair = this.flights[fi];
    for (let k = 0; k < N; k++) {
      const ck = this.cellKey(p.e[k]!, p.n[k]!);
      const list = this.flightIndex.get(ck) ?? [];
      list.push(fi, k);
      this.flightIndex.set(ck, list);
    }
  }

  /**
   * Gull Britannia: (roads) a profile's level `along` m from sample k (either way), between it and the next sample: the
   * ground carved to the sample's own level stepped by a sample's rise on a hill (a grid point 1.5 m along a 1 in 3
   * street was set half a metre off it).
   */
  private static levelAlong(p: Profile, k: number, along: number): number {
    const N = p.h.length;
    const k2 = along >= 0 ? Math.min(N - 1, k + 1) : Math.max(0, k - 1);
    if (k2 === k) return p.h[k]!;
    const f = Math.min(1, Math.abs(along) / p.ds);
    return p.h[k]! + (p.h[k2]! - p.h[k]!) * f;
  }

  /**
   * Gull Britannia: (ways) how far the drawn top of a draped strip at lateral offset `off` (m, + left) from sample k
   * stands over its level on the line. 0 where the strip is not draped.
   * (platforms, D136) Not the drawn ground's own cross-fall any more: a lane draped on the hill tilted with it, banked
   * like a track at (-1310, -80) with a parked car leaning 15 degrees on it. A real lane is benched into its hill: its
   * top is a plane across falling at most DRAPE_CROSS_MAX (1 in 12) the way the ground falls, set so that neither edge
   * is under the ground (`tilt`); the low side stands on the bank that `mesh` draws down to the ground (FACE_DROP_M).
   */
  cross(p: Profile, k: number, off: number): number {
    if (!p.drape?.[k]) return 0;
    // (A footpath still lies on the ground as drawn: nothing stands or drives on it that leans.)
    const lie = () => (off === 0 ? 0 : this.far(p.e[k]! - p.dn[k]! * off, p.n[k]! + p.de[k]! * off) - this.far(p.e[k]!, p.n[k]!));
    if (p.c === 'f') return lie();
    const [c, s, steep] = this.tilt(p, k);
    const f = steep > 0 ? this.benched(p, k) * steep : 0;
    return f >= 1 ? c + s * off : f * (c + s * off) + (1 - f) * lie();
  }

  /** Gull Britannia: (ways) the same at a point (e, n) `side` m left of the line near sample k (and k2 along). */
  private crossAt(p: Profile, k: number, k2: number, e: number, n: number, side: number): number {
    if (!p.drape?.[k] || !p.drape[k2]) return 0;
    const lie = () => this.far(e, n) - this.far(e + p.dn[k]! * side, n - p.de[k]! * side);
    if (p.c === 'f') return lie();
    const [c, s, steep] = this.tilt(p, k);
    const f = steep > 0 ? this.benched(p, k) * steep : 0;
    return f >= 1 ? c + s * side : f * (c + s * side) + (1 - f) * lie();
  }

  /**
   * Gull Britannia: (platforms, D136) how far a draped sample takes its bench (1) rather than lying on the ground as
   * drawn (0): a road's end, where it meets another road or the grid, lies on the ground as before, so that two benches
   * set by their own lines' ground do not meet at different levels; the bench comes in over DRAPE_EASE_M beyond it.
   */
  private benched(p: Profile, k: number): number {
    let b = this.benches.get(p);
    if (!b) this.benches.set(p, (b = new Float32Array(p.h.length).fill(Number.NaN)));
    if (Number.isNaN(b[k]!)) b[k] = this.benchedAt(p, k);
    return b[k]!;
  }

  /** Gull Britannia: (platforms) `benched`, worked out once a sample. */
  private readonly benches = new WeakMap<Profile, Float32Array>();

  private benchedAt(p: Profile, k: number): number {
    // Kingswear's two contour roads (contour ground), carved on the grid and draped beyond it, lie on their hill (agent contour,
    // tests/gull/contour.test.ts): benched, Lower Contour Road stood 0.8 m over it where it leaves the grid.
    if (p.carved && contourGround(p.e[0]!, p.n[0]!)) return 0;
    const L = p.s[p.s.length - 1]!;
    let d = Math.min(p.s[k]!, L - p.s[k]!);
    // And where it comes into the grid, where its carved ground is its line's level.
    for (const dir of [-1, 1]) {
      for (let j = k + dir; j >= 0 && j < p.h.length && Math.abs(p.s[j]! - p.s[k]!) < DRAPE_EASE_M[1]; j += dir) {
        if (!p.drape?.[j]) {
          d = Math.min(d, Math.abs(p.s[j]! - p.s[k]!));
          break;
        }
      }
    }
    // And where another road ends at its side (a lane's mouth): that road's end lies on the ground, and so does this
    // road beside it.
    const e = p.e[k]!;
    const n = p.n[k]!;
    for (const q of this.endsNear(e, n)) if (q.p !== p) d = Math.min(d, Math.max(0, Math.hypot(q.e - e, q.n - n) - q.p.w - p.w));
    return Math.max(0, Math.min(1, (d - DRAPE_EASE_M[0]) / (DRAPE_EASE_M[1] - DRAPE_EASE_M[0])));
  }

  /** Gull Britannia: (platforms) the ends of the roads (not paths), by 32 m squares, for `benched`. */
  private ends?: Map<string, { p: Profile; e: number; n: number }[]>;
  private endsNear(e: number, n: number): { p: Profile; e: number; n: number }[] {
    const B = 32;
    if (!this.ends) {
      this.ends = new Map();
      for (const p of this.profiles) {
        if (p.c === 'f' || p.c === 'w') continue;
        for (const k of [0, p.h.length - 1]) {
          const key = `${Math.floor(p.e[k]! / B)},${Math.floor(p.n[k]! / B)}`;
          const l = this.ends.get(key) ?? [];
          l.push({ p, e: p.e[k]!, n: p.n[k]! });
          this.ends.set(key, l);
        }
      }
    }
    const out: { p: Profile; e: number; n: number }[] = [];
    const i = Math.floor(e / B);
    const j = Math.floor(n / B);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) out.push(...(this.ends.get(`${a},${b}`) ?? []));
    return out;
  }

  /** Gull Britannia: (platforms) each draped sample's bench, [rise of its middle over the line's level, fall across]. */
  private readonly tilts = new WeakMap<Profile, Float32Array>();

  /**
   * Gull Britannia: (platforms, D136) a draped sample's bench: its top across is `h + c + s·off` for a lateral offset
   * `off` (m, + left), `s` the ground's fall from edge to edge held to DRAPE_CROSS_MAX, and `c` the least rise that
   * keeps both edges (the pavement's back where there is one) on or over the drawn ground.
   */
  private tilt(p: Profile, k: number): [number, number, number] {
    let t = this.tilts.get(p);
    if (!t) this.tilts.set(p, (t = new Float32Array(p.h.length * 3).fill(Number.NaN)));
    if (Number.isNaN(t[3 * k]!)) {
      const le = -p.dn[k]!;
      const ln = p.de[k]!;
      const w = p.w + Math.max(0, p.pave);
      const e = p.e[k]!;
      const n = p.n[k]!;
      const g0 = this.far(e, n);
      const gl = this.far(e + le * w, n + ln * w);
      const gr = this.far(e - le * w, n - ln * w);
      const fall = (gl - gr) / (2 * w);
      const sl = Math.max(-DRAPE_CROSS_MAX, Math.min(DRAPE_CROSS_MAX, fall));
      const c = Math.max(gl - sl * w, gr + sl * w, g0) - g0;
      t[3 * k] = c;
      t[3 * k + 1] = sl;
      // A lane across a gentle fall lies on its ground as drawn (it leans no more than a road's camber and a half); the
      // bench comes in from DRAPE_LEAN_OK to twice that.
      t[3 * k + 2] = Math.max(0, Math.min(1, (Math.abs(fall) - DRAPE_LEAN_OK) / DRAPE_LEAN_OK));
    }
    return [t[3 * k]!, t[3 * k + 1]!, t[3 * k + 2]!];
  }

  /** Gull Britannia: (roads) a flight's tread top at distance s along it. */
  private static treadAt(f: Flight, s: number): number {
    let i = 0;
    while (i < f.risers.length && f.risers[i]! <= s) i++;
    return f.treads[i]!;
  }

  /**
   * Gull Britannia: (roads) the top of the tread of a flight of steps drawn over (e, n) (m ODN); undefined off them.
   * What a walker on the steps stands on (src/render/dart.ts drawnFootAt).
   */
  stepsTop(e: number, n: number): number | undefined {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    let best: number | undefined;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.flightIndex.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const f = this.flights[list[q]!]!;
          const p = f.p;
          const k = list[q + 1]!;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          const along = ve * p.de[k]! + vn * p.dn[k]!;
          if (RoadNetwork.onPad(f, e, n)) {
            best = Math.max(best ?? -Infinity, f.pad!.h);
            continue;
          }
          if (Math.abs(along) > p.ds * 0.6 || Math.abs(-ve * p.dn[k]! + vn * p.de[k]!) > p.w) continue;
          const s = p.s[k]! + along;
          if (s < 0 || s > p.s[p.s.length - 1]!) continue;
          const h = RoadNetwork.treadAt(f, s);
          if (best === undefined || h > best) best = h;
        }
      }
    }
    return best;
  }

  private cellKey(e: number, n: number): number {
    const C = RoadNetwork.CELL;
    return Math.floor(e / C) * 100003 + Math.floor(n / C);
  }

  /**
   * Gull Britannia (roads): whether (e, n) lies on the carriageway of a road other than profile `skip`, `inset` m in
   * from its edge. A pavement drawn there would be a pale stripe across the other road: where today's map has two
   * lines close together (the Higher Ferry approach's lanes, a one-way pair), their pavements crossed each other's
   * carriageways and read as painted arrows and hatching.
   */
  private onOtherCarriageway(e: number, n: number, skip: number, inset = 0.15): boolean {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          if (list[q] === skip) continue;
          const p = this.profiles[list[q]!]!;
          if (p.c === 'f' || p.c === 'w') continue;
          const k = list[q + 1]!;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          if (Math.abs(ve * p.de[k]! + vn * p.dn[k]!) > p.ds * 0.6) continue;
          const lat = -ve * p.dn[k]! + vn * p.de[k]!;
          if (Math.abs(lat) < (lat >= 0 ? p.wl[k]! : p.wr[k]!) - inset) return true;
        }
      }
    }
    return false;
  }

  /** handoff: (houses2) whether (e, n) lies on any road's carriageway (its pavements aside): no doorstep stands in one. */
  onCarriageway(e: number, n: number): boolean {
    return this.onOtherCarriageway(e, n, -1, 0);
  }

  private readonly pavedCache = new Map<number, [Uint8Array, Uint8Array]>();
  /** Gull Britannia: (plots12) the samples a loose pavement was taken from (`layPavements`): the profile, the sample and the side as one number. */
  private readonly unpaved = new Set<number>();
  /** Gull Britannia: (plots12) and the strips they lay on, a stretch between two samples each: four corners. */
  private readonly looseStrips: [number, number][][] = [];

  /** Gull Britannia: (plots12) whether (e, n) is where a loose pavement was: no kerb is drawn, but it is still the street's side, not a front's yard. */
  wasPavement(e: number, n: number): boolean {
    if (!this.pavedCache.size) this.layPavements();
    return this.looseStrips.some((r) => {
      if (Math.abs(r[0]![0] - e) > 12 || Math.abs(r[0]![1] - n) > 12) return false;
      let inside = false;
      for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
        const [e0, n0] = r[b]!;
        const [e1, n1] = r[a]!;
        if (n0 > n !== n1 > n && e < ((e1 - e0) * (n - n0)) / (n1 - n0) + e0) inside = !inside;
      }
      return inside;
    });
  }

  /**
   * Gull Britannia (roads): whether a pavement is drawn on side `side` (+1 left of travel, -1 right) of profile `pi` at
   * sample k: as `footway` reads it, between two samples that both have one, and not under a parking apron.
   */
  pavementDrawn(pi: number, side: number, k: number): boolean {
    const p = this.profiles[pi]!;
    if (p.pave <= 0) return false;
    const ok = this.pavedSides(pi)[side < 0 ? 0 : 1];
    const N = ok.length;
    const drawn = ok[k] === 1 && (ok[Math.max(0, k - 1)] === 1 || ok[Math.min(N - 1, k + 1)] === 1);
    return drawn && !(apronOn(p, k, Math.min(N - 1, k + 1), side) || apronOn(p, Math.max(0, k - 1), k, side));
  }

  /**
   * Gull Britannia (roads): where each side's pavement is drawn along profile `pi` ([right of travel, left]; 1 at a
   * sample): only where it is kerbed and clear of another road's carriageway (both its inner and its outer half).
   */
  private pavedSides(pi: number): [Uint8Array, Uint8Array] {
    if (!this.pavedCache.size) this.layPavements();
    return this.pavedCache.get(pi)!;
  }

  /**
   * Gull Britannia: (plots12, D389) every profile's pavements, less the loose ones. A pavement is drawn sample by sample,
   * so at a corner of several roads, and between two gateways, a step or two of it stood alone on the ground. A run
   * under LOOSE_PAVEMENT_M goes, unless either end touches another run's pavement (within PAVEMENT_TOUCH_M: the next
   * stretch of the same road, or a pavement it runs into) or comes round a corner to one (within PAVEMENT_CORNER_M,
   * with no carriageway between). Two short runs that touch each other are one, as long as both together.
   */
  private layPavements(): void {
    interface Run { pi: number; side: 0 | 1; k: number; j: number; len: number }
    const runs: Run[] = [];
    for (let pi = 0; pi < this.profiles.length; pi++) {
      const sides = this.pavedWhole(pi);
      this.pavedCache.set(pi, sides);
      const s = this.profiles[pi]!.s;
      sides.forEach((ok, side) => {
        for (let k = 0; k < ok.length; k++) {
          if (!ok[k]) continue;
          let j = k;
          while (j + 1 < ok.length && ok[j + 1]) j++;
          if (j > k) runs.push({ pi, side: side as 0 | 1, k, j, len: s[j]! - s[k]! });
          k = j;
        }
      });
    }
    /** A place on a run at sample k, `f` of the way from the kerb to the pavement's back. */
    const at = (r: Run, k: number, f: number): [number, number] => {
      const p = this.profiles[r.pi]!;
      const o = r.side ? p.wl[k]! + p.pl[k]! * f : -(p.wr[k]! + p.pr[k]! * f);
      return [p.e[k]! - p.dn[k]! * o, p.n[k]! + p.de[k]! * o];
    };
    /** The nearest place of run `o`'s pavement to (e, n), looked for every third of a metre or so. */
    const nearest = (o: Run, e: number, n: number): [number, number, number] => {
      let best: [number, number, number] = [Infinity, e, n];
      for (let q = o.k; q < o.j; q++) {
        for (const f of [0, 0.25, 0.5, 0.75, 1]) {
          const a = at(o, q, f);
          const b = at(o, q + 1, f);
          const [de, dn] = [b[0] - a[0], b[1] - a[1]];
          const u = Math.max(0, Math.min(1, ((e - a[0]) * de + (n - a[1]) * dn) / (de * de + dn * dn || 1)));
          const [x, y] = [a[0] + de * u, a[1] + dn * u];
          const d = Math.hypot(x - e, y - n);
          if (d < best[0]) best = [d, x, y];
        }
      }
      return best;
    };
    const joined = (r: Run, o: Run): boolean => {
      for (const k of [r.k, r.j]) {
        for (const f of [0, 0.5, 1]) {
          const [e, n] = at(r, k, f);
          const [d, x, y] = nearest(o, e, n);
          if (d <= PAVEMENT_TOUCH_M) return true;
          if (d > PAVEMENT_CORNER_M) continue;
          if (![0.2, 0.4, 0.6, 0.8].some((u) => this.onCarriageway(e + (x - e) * u, n + (y - n) * u))) return true;
        }
      }
      return false;
    };
    const short = runs.filter((r) => r.len < LOOSE_PAVEMENT_M);
    /** What a short run is joined to, on and on: its whole length, no further than it takes to know. */
    const whole = (r: Run): number => {
      const seen = new Set<Run>([r]);
      let sum = r.len;
      for (const x of seen) {
        const [e, n] = at(x, x.k, 0.5);
        for (const o of runs) {
          if (sum >= LOOSE_PAVEMENT_M) return sum;
          if (seen.has(o)) continue;
          const q = at(o, o.k, 0.5);
          if (Math.hypot(q[0] - e, q[1] - n) > o.len + x.len + PAVEMENT_CORNER_M + 6 || !(joined(x, o) || (o.len < LOOSE_PAVEMENT_M && joined(o, x)))) continue;
          seen.add(o);
          sum += o.len;
        }
      }
      return sum;
    };
    for (const r of short.filter((x) => whole(x) < LOOSE_PAVEMENT_M)) {
      this.pavedCache.get(r.pi)![r.side].fill(0, r.k, r.j + 1);
      for (let k = r.k; k <= r.j; k++) this.unpaved.add(r.pi * 8192 + k * 2 + r.side);
      for (let k = r.k; k < r.j; k++) this.looseStrips.push([at(r, k, 0), at(r, k + 1, 0), at(r, k + 1, 1), at(r, k, 1)]);
    }
  }

  private pavedWhole(pi: number): [Uint8Array, Uint8Array] {
    const p = this.profiles[pi]!;
    const sides = [-1, 1].map((side) =>
      Uint8Array.from(p.kerb, (kb, k) => {
        if (!kb) return 0;
        // Gull Britannia: (roads) not where a house front leaves no room for one (fitToBuildings).
        const wS = side > 0 ? p.wl[k]! : p.wr[k]!;
        const pS = side > 0 ? p.pl[k]! : p.pr[k]!;
        if (pS < MIN_PAVEMENT_M) return 0;
        // A strip of pavement between two roads less than a metre and a bit apart (an island of today's lane
        // layout) goes too: the ground's tar shows there instead.
        for (const f of [0.35, 0.85, 1 + 1.2 / pS]) {
          const off = side * (wS + pS * f);
          if (this.onOtherCarriageway(p.e[k]! - p.dn[k]! * off, p.n[k]! + p.de[k]! * off, pi)) return 0;
        }
        return 1;
      }),
    ) as [Uint8Array, Uint8Array];
    return sides;
  }

  /**
   * Gull Britannia: (the lead; owner, 10 Dec 2026: "People are walking in mid-air at times") where someone on foot
   * goes along the road whose line passes through (e, n), on the side towards (le, ln) (a unit vector square to the
   * road): metres out from the line. The middle of that side's pavement where one is drawn; where none is (the mouth
   * of a junction, a lane without one, a strip another road or a parking apron takes), the carriageway's edge; on a
   * footpath, near its middle. Walkers were kept a fixed distance from the line, by today's widths: in the narrower
   * streets of 1967 and wherever a pavement is not drawn that was out over whatever lies beside the road. Undefined
   * where no road's line passes within a metre.
   */
  footway(e: number, n: number, le: number, ln: number): number | undefined {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    let at: [number, number] | undefined;
    let bestLat = 1;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const p = this.profiles[list[q]!]!;
          const k = list[q + 1]!;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          if (Math.abs(ve * p.de[k]! + vn * p.dn[k]!) > p.ds * 0.6) continue;
          const lat = Math.abs(-ve * p.dn[k]! + vn * p.de[k]!);
          if (lat >= bestLat) continue;
          bestLat = lat;
          at = [list[q]!, k];
        }
      }
    }
    if (!at) return undefined;
    const [pi, k] = at;
    const p = this.profiles[pi]!;
    if (p.c === 'f' || p.c === 'w') return Math.max(0, Math.min(0.3, p.w - 0.25));
    const side = -le * p.dn[k]! + ln * p.de[k]! >= 0 ? 1 : -1;
    // Gull Britannia: (roads) that side's widths, as fitted to the house fronts.
    const wS = side > 0 ? p.wl[k]! : p.wr[k]!;
    const pS = side > 0 ? p.pl[k]! : p.pr[k]!;
    const edge = Math.max(0.3, wS - 0.45);
    if (p.pave <= 0) return edge;
    const ok = this.pavedSides(pi)[side < 0 ? 0 : 1];
    const N = ok.length;
    // A pavement is drawn between two samples that both have one: not at a lone sample, nor under an apron's bays.
    const drawn = ok[k] === 1 && (ok[Math.max(0, k - 1)] === 1 || ok[Math.min(N - 1, k + 1)] === 1);
    const aproned = apronOn(p, k, Math.min(N - 1, k + 1), side) || apronOn(p, Math.max(0, k - 1), k, side);
    return drawn && !aproned ? wS + Math.min(pS / 2, Math.max(0.3, pS - 0.4)) : edge;
  }

  /**
   * Gull Britannia: (ends, look3's leftover) the nearest place on a footpath's drawn strip to (e, n), within `reach` m:
   * the strip is drawn as straight quads between the profile's samples (every 3 m in the towns, 6 m in the country),
   * so at a bend it cuts the corner of the map's line, and someone walking the line itself goes off its edge. The
   * point is (e, n) itself where that is already inside the walk lane (the strip less a quarter metre each side),
   * else the nearest point of the lane; `h` is the top of what is drawn there (the strip, or a road or another strip
   * over it). Undefined away from footpaths.
   */
  pathLane(e: number, n: number, reach = 2): { e: number; n: number; h: number } | undefined {
    const at = this.pathPlace(e, n, reach, 0.25);
    if (!at) return undefined;
    // What is drawn on top there: another path's strip over this one, or a road's carriageway or pavement it crosses.
    const top = Math.max(at.h, this.pathTop(at.e, at.n) ?? -Infinity, this.surfaceAt(at.e, at.n, true) ?? -Infinity);
    return { e: at.e, n: at.n, h: top };
  }

  /**
   * Gull Britannia: (ends) the top of the highest footpath strip drawn over (e, n) (m ODN), as its quads are drawn
   * (straight between the samples, level across); undefined off them. Where a path's line cuts a bend, `surfaceAt`
   * reads the nearest sample's profile instead and may be a hand or two off what is drawn.
   */
  pathTop(e: number, n: number): number | undefined {
    return this.pathPlace(e, n, 1e-6, 0)?.h;
  }

  private pathPlace(e: number, n: number, reach: number, margin: number): { e: number; n: number; h: number } | undefined {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    let best: { e: number; n: number; h: number } | undefined;
    let bestD = reach;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const p = this.profiles[list[q]!]!;
          if (p.c !== 'f' && p.c !== 'w') continue;
          const k = list[q + 1]!;
          if (k + 1 >= p.h.length) continue;
          // The quad from sample k to k + 1, taken along its chord.
          const ce = p.e[k + 1]! - p.e[k]!;
          const cn = p.n[k + 1]! - p.n[k]!;
          const L = Math.hypot(ce, cn);
          if (L < 1e-6) continue;
          const ue = ce / L;
          const un = cn / L;
          const t = Math.max(0, Math.min(L, (e - p.e[k]!) * ue + (n - p.n[k]!) * un));
          const side = -(e - p.e[k]!) * un + (n - p.n[k]!) * ue;
          const lane = Math.max(0, p.w - margin);
          const off = Math.max(-lane, Math.min(lane, side));
          const pe = p.e[k]! + ue * t - un * off;
          const pn = p.n[k]! + un * t + ue * off;
          const d = Math.hypot(pe - e, pn - n);
          const h = p.h[k]! + ((p.h[k + 1]! - p.h[k]!) * t) / L + this.crossAt(p, k, k + 1, pe, pn, off);
          // Where two strips overlap (a junction of paths), the higher is the one drawn on top.
          if (d > bestD || (best && d === bestD && best.h >= h)) continue;
          bestD = d;
          best = { e: pe, n: pn, h };
        }
      }
    }
    return best;
  }

  /**
   * The road's surface (m ODN) at (e, n): the carriageway, or a pavement's top; undefined off the roads. Cars and
   * walkers stand on it. Gull Britannia: (look3, review 4 U-14) with `drawnOnly`, a pavement counts only where one is
   * drawn (as `walkLane` reads it) or an apron is laid: the network gives a lane without one a pavement's width.
   */
  surfaceAt(e: number, n: number, drawnOnly = false, level?: RoadLevel): number | undefined {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    let best: number | undefined;
    let bestLat = Infinity;
    // Gull Britannia: (warfleet) a road on a bridge here, kept apart: the road under it is another answer.
    let deck: number | undefined;
    let deckLat = Infinity;
    let along0 = 0;
    let along1 = 0;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const p = this.profiles[list[q]!]!;
          const k = list[q + 1]!;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          const along = ve * p.de[k]! + vn * p.dn[k]!;
          if (Math.abs(along) > p.ds * 0.6) continue;
          const side = -ve * p.dn[k]! + vn * p.de[k]!;
          const lat = Math.abs(side);
          // Gull Britannia: (roads) that side's carriageway, as fitted to the house fronts.
          const wS = side >= 0 ? p.wl[k]! : p.wr[k]!;
          const up = !!p.raised?.[k];
          if (up && level === 'ground') continue;
          if (lat > wS + p.pave || lat >= (up ? deckLat : bestLat)) continue;
          // Interpolate the height along to the neighbouring sample.
          const k2 = along >= 0 ? Math.min(k + 1, p.h.length - 1) : Math.max(k - 1, 0);
          if (drawnOnly && lat > wS && !apronOn(p, k, k2, side)) {
            const ok = this.pavedSides(list[q]!)[side < 0 ? 0 : 1];
            const N = ok.length;
            if (!(ok[k] === 1 && (ok[Math.max(0, k - 1)] === 1 || ok[Math.min(N - 1, k + 1)] === 1))) continue;
            if (lat > wS + (side >= 0 ? p.pl[k]! : p.pr[k]!)) continue;
          }
          const span = Math.abs(p.s[k2]! - p.s[k]!) || 1;
          const h = p.h[k]! + ((p.h[k2]! - p.h[k]!) * Math.abs(along)) / span + this.crossAt(p, k, k2, e, n, side);
          const run = typeof level === 'object' ? Math.abs((level.de ?? 0) * p.de[k]! + (level.dn ?? 0) * p.dn[k]!) : 0;
          if (up) {
            deckLat = lat;
            deck = h;
            along1 = run;
            continue;
          }
          bestLat = lat;
          along0 = run;
          // Gull Britannia: no kerb to step up where a parking apron takes the pavement's place.
          best = h + (lat > wS && p.kerb[k] && !apronOn(p, k, k2, side) ? ROAD_STYLE.kerb : 0);
        }
      }
    }
    // Gull Britannia: (warfleet) and the flight up a bridge's side is masonry clear of the ground: its tread is what is
    // stood on there (every other flight lies on its bank, where the ground as drawn says enough).
    if (deck === undefined && best === undefined) return level === 'ground' || !this.onStair ? undefined : this.stairTop(e, n);
    if (deck === undefined || best === undefined) return deck ?? best;
    // Gull Britannia: (warfleet) one road over another. (Where the length on walls ends, its two halves are one level.)
    if (typeof level !== 'object') return Math.abs(deck - best) < 1 && bestLat < deckLat ? best : deck;
    if (level.h !== undefined) return Math.abs(level.h - deck) <= Math.abs(level.h - best) ? deck : best;
    return along1 >= along0 ? deck : best;
  }

  /**
   * Gull Britannia: lay parking aprons under these bays (their middles) beside the roads so named. On each such road
   * the sample nearest a bay beside it, and the one either side of that, take the bay's side: the apron runs at
   * least a car's width past the last bay of a row, and across the joint where one stretch of the road hands over to
   * the next. Call it before `mesh`; `surfaceAt` and `apronAt` follow it.
   */
  setAprons(bays: readonly { e: number; n: number }[], names: ReadonlySet<string>): void {
    for (const p of this.profiles) {
      if (!names.has(p.name)) continue;
      const N = p.h.length;
      for (const b of bays) {
        let k = -1;
        let bd = 7.5;
        for (let q = 0; q < N; q++) {
          const d = Math.hypot(p.e[q]! - b.e, p.n[q]! - b.n);
          if (d < bd) [bd, k] = [d, q];
        }
        if (k < 0) continue;
        const ve = b.e - p.e[k]!;
        const vn = b.n - p.n[k]!;
        const side = -ve * p.dn[k]! + vn * p.de[k]!;
        // Beside the road, not off its end.
        if (Math.abs(ve * p.de[k]! + vn * p.dn[k]!) > 3.2 || Math.abs(side) < 2) continue;
        for (let q = Math.max(0, k - 1); q <= Math.min(N - 1, k + 1); q++) p.apron[q] = side > 0 ? 1 : -1;
      }
    }
  }

  /**
   * Gull Britannia: the top (m ODN) of a parking apron at (e, n), from the carriageway's edge to `APRON_REACH`;
   * undefined off the aprons. Beyond the old pavement's width `surfaceAt` still answers undefined there, as it did
   * before there were aprons (who may stand where is planned from that), so what stands on an apron asks both.
   */
  apronAt(e: number, n: number): number | undefined {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    let best: number | undefined;
    let bestLat = Infinity;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const p = this.profiles[list[q]!]!;
          const k = list[q + 1]!;
          if (!p.apron[k]) continue;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          const along = ve * p.de[k]! + vn * p.dn[k]!;
          if (Math.abs(along) > p.ds * 0.6) continue;
          const side = -ve * p.dn[k]! + vn * p.de[k]!;
          const lat = Math.abs(side);
          const k2 = along >= 0 ? Math.min(k + 1, p.h.length - 1) : Math.max(k - 1, 0);
          if (lat <= p.w || lat > APRON_REACH || lat >= bestLat || !apronOn(p, k, k2, side)) continue;
          bestLat = lat;
          const span = Math.abs(p.s[k2]! - p.s[k]!) || 1;
          best = p.h[k]! + ((p.h[k2]! - p.h[k]!) * Math.abs(along)) / span;
        }
      }
    }
    return best;
  }

  /**
   * Gull Britannia: (the lead; the owner, 16 Dec 2026: "many seem to have breaks in the road") no earth on the tar.
   * `carve` gives each grid point the level of its nearest road, so where two roads on different levels share a cell
   * (a raised walk beside a street, a side road leaving a main road on a hill) a point at the upper road's level stood
   * inside the lower road's strip or a cell from it, and the ground's triangles lay over the lower road's tar as
   * wedges of earth: Kingswear's Fore Street above the station, the Brixham Road junction (566 m in Kingswear alone
   * by the ways audit). Here every grid point within a carved road's strip and one cell beyond it (the reach of a
   * triangle that covers any of the strip) is lowered, never raised, to just under that road: the lower road wins,
   * and the upper one stands on the wall or bank that `mesh` draws down its edge (FACE_DROP_M). Called on the ground
   * after the houses' shelves are cut, in src/render/dart.ts and in the tests' real town, so the street's ground
   * (`streetGroundAt`), which the terrace rule, the storeys and the trees read, is as `carve` left it. `railBed`
   * points are left alone, as in `carve`. Returns how many points it lowered.
   */
  clearTar(values: Float32Array, railBed?: Uint8Array): number {
    const t = this.town;
    if (!t) return 0;
    const S = ROAD_STYLE;
    // A footpath keeps the ground under its own strip, as in `carve`: a path along a bank above a road keeps its bank.
    const paths = new Uint8Array(values.length);
    for (const p of this.profiles) {
      if (!p.carved || p.c !== 'f') continue;
      const R = p.w + 1;
      for (let k = 0; k < p.h.length; k++) {
        const e = p.e[k]!;
        const n = p.n[k]!;
        const i0 = Math.max(0, Math.floor((e - R - t.e0) / t.cell - 0.5));
        const i1 = Math.min(t.nx - 1, Math.ceil((e + R - t.e0) / t.cell - 0.5));
        const j0 = Math.max(0, Math.floor((n - R - t.n0) / t.cell - 0.5));
        const j1 = Math.min(t.ny - 1, Math.ceil((n + R - t.n0) / t.cell - 0.5));
        for (let j = j0; j <= j1; j++) {
          const gn = t.n0 + (j + 0.5) * t.cell;
          for (let i = i0; i <= i1; i++) {
            const ve = t.e0 + (i + 0.5) * t.cell - e;
            const vn = gn - n;
            if (Math.abs(ve * p.de[k]! + vn * p.dn[k]!) <= S.step && Math.abs(-ve * p.dn[k]! + vn * p.de[k]!) <= R) paths[j * t.nx + i] = 1;
          }
        }
      }
    }
    // Each road's level at a point is its nearest sample's, as in `carve` (the lowest of every sample in reach would
    // dig a trench along a road that climbs); the point takes the lowest of the roads in reach.
    const low = new Float32Array(values.length).fill(Infinity);
    const near = new Float32Array(values.length).fill(Infinity);
    const level = new Float32Array(values.length);
    const whose = new Int32Array(values.length).fill(-1);
    // (platforms) The highest road whose carriageway a point is well inside (`hold`), and the lowest whose tar or
    // pavement covers it (`tar`): a point under one road's own strip and on no lower road's is that road's ground,
    // and is not lowered (Lower Contour Road's foot stood 1.8 m over the ground cleared for Brixham Road beside it).
    const hold = new Float32Array(values.length).fill(-Infinity);
    const tar = new Float32Array(values.length).fill(Infinity);
    for (let pi = 0; pi < this.profiles.length; pi++) {
      const p = this.profiles[pi]!;
      if (!p.carved || p.c === 'f') continue;
      const R = p.w + p.pave + CLEAR_TAR_REACH_M;
      const N = p.h.length;
      for (let k = 0; k < N; k++) {
        const e = p.e[k]!;
        const n = p.n[k]!;
        const kw = contourGround(e, n);
        const i0 = Math.max(0, Math.floor((e - R - t.e0) / t.cell - 0.5));
        const i1 = Math.min(t.nx - 1, Math.ceil((e + R - t.e0) / t.cell - 0.5));
        const j0 = Math.max(0, Math.floor((n - R - t.n0) / t.cell - 0.5));
        const j1 = Math.min(t.ny - 1, Math.ceil((n + R - t.n0) / t.cell - 0.5));
        for (let j = j0; j <= j1; j++) {
          const gn = t.n0 + (j + 0.5) * t.cell;
          for (let i = i0; i <= i1; i++) {
            const ge = t.e0 + (i + 0.5) * t.cell;
            const ve = ge - e;
            const vn = gn - n;
            const along = ve * p.de[k]! + vn * p.dn[k]!;
            if (Math.abs(along) > S.step) continue;
            const lat = Math.abs(-ve * p.dn[k]! + vn * p.de[k]!);
            if (lat > R) continue;
            const v = j * t.nx + i;
            if (railBed?.[v]) continue;
            if (paths[v] && lat > p.w + p.pave) continue;
            if (whose[v] !== pi) {
              if (whose[v]! >= 0 && level[v]! < low[v]!) low[v] = level[v]!;
              whose[v] = pi;
              near[v] = Infinity;
            }
            const here = (kw ? p.h[k]! : RoadNetwork.levelAlong(p, k, along)) - S.under;
            if (lat <= p.w - CLEAR_TAR_HOLD_M) hold[v] = Math.max(hold[v]!, here);
            if (lat <= p.w + Math.max(0, p.pave)) tar[v] = Math.min(tar[v]!, here);
            const d = Math.hypot(along, lat);
            if (d >= near[v]!) continue;
            near[v] = d;
            level[v] = here;
          }
        }
      }
    }
    let lowered = 0;
    // (platforms) Only at the named places (TAR_PLACES).
    const placed = (v: number) => {
      const e = t.e0 + ((v % t.nx) + 0.5) * t.cell;
      const n = t.n0 + (Math.floor(v / t.nx) + 0.5) * t.cell;
      return TAR_PLACES.some((q) => Math.hypot(e - q.at[0], n - q.at[1]) <= q.r);
    };
    for (let v = 0; v < values.length; v++) {
      if (whose[v]! < 0 || !placed(v)) continue;
      let l = Math.min(low[v]!, level[v]!);
      if (hold[v]! > l && !(tar[v]! < hold[v]! - CLEAR_TAR_M)) l = hold[v]!;
      if (values[v]! > l + CLEAR_TAR_M) {
        values[v] = l;
        lowered++;
      }
    }
    return lowered;
  }

  /**
   * Gull Britannia: (hollows; O-73) no turf over the tar. The town's ground is drawn as the straight triangles between
   * points 4 m apart, and a road's strip lies closer than that to what is beside it: a triangle with one corner on the
   * next road's level, or either side of a hollow in the road, passes over the tar between its corners though every
   * corner is where `carve` meant it. Here every carved strip is read as it is drawn (every STRIP_READ_M along, seven
   * readings across, and at the grid's own points under it) against those triangles, and where the turf is over the highest strip there, the triangle's corners
   * are lowered, never raised, by the least that clears it: each in proportion to its weight at the reading and to how
   * far it stands over the tar, so a corner already at the lower road's level is hardly dug. A corner that is another
   * road's own ground gives only STRIP_HELD_M (and the road's own, beyond a hollow in it, STRIP_OWN_M): cleared whole, the turf went from the lower roads and 350 m of the
   * upper ones stood over nothing (Kingswear's contour roads), so where two roads lie a storey apart in one cell some turf
   * is left on the lower one's edge. What a strip hides (a lower road under a higher one's tar) asks for nothing. An
   * upper road's edge left over the lowered ground has its face (`mesh`). Called where `clearTar` is and after it, in
   * src/render/dart.ts and in the tests' real town. Returns how many points it lowered.
   */
  clearStrips(values: Float32Array, railBed?: Uint8Array): number {
    const t = this.town;
    if (!t) return 0;
    /** Readings where the turf is over the strip: three corners, their weights, and the level to be under. */
    const at: number[] = [];
    const wt: number[] = [];
    const top: number[] = [];
    const of: number[] = [];
    const corners = (e: number, n: number): [number, number, number, number, number, number] | undefined => {
      const x = (e - t.e0) / t.cell - 0.5;
      const y = (n - t.n0) / t.cell - 0.5;
      const i = Math.floor(x);
      const j = Math.floor(y);
      if (i < 0 || j < 0 || i > t.nx - 2 || j > t.ny - 2) return undefined;
      const fx = x - i;
      const fy = y - j;
      const v = j * t.nx + i;
      // The two triangles of a cell, as the ground's mesh has them (src/render/fabric/groundFit.ts, `drawnGround`).
      return fx + fy <= 1 ? [v, v + 1, v + t.nx, 1 - fx - fy, fx, fy] : [v + 1, v + t.nx + 1, v + t.nx, 1 - fy, fx + fy - 1, 1 - fx];
    };
    for (const [pi, p] of this.profiles.entries()) {
      if (!p.carved || p.c === 'f' || p.c === 'w') continue;
      const N = p.h.length;
      for (let k = 0; k + 1 < N; k++) {
        if (p.drape?.[k] && p.drape[k + 1]) continue;
        if (p.raised?.[k] || p.raised?.[k + 1]) continue;
        const m = Math.max(1, Math.ceil((p.s[k + 1]! - p.s[k]!) / STRIP_READ_M));
        for (let q = 0; q < m; q++) {
          const f = (q + 0.5) / m;
          const e0 = p.e[k]! + (p.e[k + 1]! - p.e[k]!) * f;
          const n0 = p.n[k]! + (p.n[k + 1]! - p.n[k]!) * f;
          const le = -(p.dn[k]! * (1 - f) + p.dn[k + 1]! * f);
          const ln = p.de[k]! * (1 - f) + p.de[k + 1]! * f;
          const h = p.h[k]! + (p.h[k + 1]! - p.h[k]!) * f;
          const kq = f < 0.5 ? k : k + 1;
          for (let x = -STRIP_ACROSS; x <= STRIP_ACROSS; x++) {
            const side = x > 0 ? 1 : -1;
            const ws = side > 0 ? p.wl[kq]! : p.wr[kq]!;
            const paved = Math.abs(x) === STRIP_ACROSS && this.pavementDrawn(pi, side, kq);
            const off = Math.abs(x) === STRIP_ACROSS ? (paved ? ws + (side > 0 ? p.pl[kq]! : p.pr[kq]!) : ws) + 0.1 : (ws * Math.abs(x)) / (STRIP_ACROSS - 1);
            const e = e0 + le * off * side;
            const n = n0 + ln * off * side;
            const c = corners(e, n);
            if (!c) continue;
            const own = h + (paved ? ROAD_STYLE.kerb : 0) - STRIP_UNDER_M;
            if (values[c[0]]! * c[3] + values[c[1]]! * c[4] + values[c[2]]! * c[5] <= own) continue;
            const over = this.highestStrip(e, n);
            at.push(c[0], c[1], c[2]);
            wt.push(c[3], c[4], c[5]);
            top.push(Math.max(own, over - STRIP_UNDER_M));
            of.push(pi);
          }
        }
        // And at the grid's own points under this step: where the turf comes to a peak, which the readings may pass by.
        const [ea, na, eb, nb] = [p.e[k]!, p.n[k]!, p.e[k + 1]!, p.n[k + 1]!];
        const len2 = (eb - ea) ** 2 + (nb - na) ** 2;
        const [wl, wr] = [Math.min(p.wl[k]!, p.wl[k + 1]!), Math.min(p.wr[k]!, p.wr[k + 1]!)];
        const reach = Math.max(wl, wr);
        for (let j = Math.ceil((Math.min(na, nb) - reach - t.n0) / t.cell - 0.5); t.n0 + (j + 0.5) * t.cell <= Math.max(na, nb) + reach; j++) {
          for (let i = Math.ceil((Math.min(ea, eb) - reach - t.e0) / t.cell - 0.5); t.e0 + (i + 0.5) * t.cell <= Math.max(ea, eb) + reach; i++) {
            if (i < 0 || j < 0 || i >= t.nx || j >= t.ny || len2 < 1e-6) continue;
            const e = t.e0 + (i + 0.5) * t.cell;
            const n = t.n0 + (j + 0.5) * t.cell;
            const f = ((e - ea) * (eb - ea) + (n - na) * (nb - na)) / len2;
            const off = ((eb - ea) * (n - na) - (nb - na) * (e - ea)) / Math.sqrt(len2);
            if (f < 0 || f > 1 || off > wl || off < -wr) continue;
            const own = p.h[k]! + (p.h[k + 1]! - p.h[k]!) * f - STRIP_UNDER_M;
            const v = j * t.nx + i;
            if (values[v]! <= own) continue;
            at.push(v, v, v);
            wt.push(1, 0, 0);
            top.push(Math.max(own, this.highestStrip(e, n) - STRIP_UNDER_M));
            of.push(pi);
          }
        }
      }
    }
    const was = Float32Array.from(values);
    const holder = new Int32Array(values.length).fill(-3);
    /** The least a point may be lowered to for road `pi`: hardly at all under another that has it for its own, or that road is left in the air. */
    const least = (v: number, pi: number): number => {
      if (holder[v] === -3) {
        const e = t.e0 + ((v % t.nx) + 0.5) * t.cell;
        const n = t.n0 + (Math.floor(v / t.nx) + 0.5) * t.cell;
        holder[v] = this.heldBy(e, n, was[v]!);
      }
      return was[v]! - (holder[v] === -1 ? STRIP_FREE_M : holder[v] === pi ? STRIP_OWN_M : STRIP_HELD_M);
    };
    for (let sweep = 0; sweep < 40; sweep++) {
      let worst = 0;
      for (let r = 0; r < top.length; r++) {
        let over = -top[r]!;
        for (let c = 0; c < 3; c++) over += values[at[3 * r + c]!]! * wt[3 * r + c]!;
        if (over <= 0.002) continue;
        worst = Math.max(worst, over);
        let sum = 0;
        const g = [0, 0, 0];
        for (let c = 0; c < 3; c++) {
          const v = at[3 * r + c]!;
          if (railBed?.[v] || values[v]! <= least(v, of[r]!)) continue;
          g[c] = wt[3 * r + c]! * Math.max(0, values[v]! - top[r]! + STRIP_DIG_M);
          sum += g[c]! * wt[3 * r + c]!;
        }
        if (sum < 1e-6) continue;
        for (let c = 0; c < 3; c++) if (g[c]! > 0) values[at[3 * r + c]!] = Math.max(least(at[3 * r + c]!, of[r]!), values[at[3 * r + c]!]! - (g[c]! * over) / sum);
      }
      if (worst <= 0.002) break;
    }
    let lowered = 0;
    for (let v = 0; v < values.length; v++) if (values[v]! < was[v]! - 1e-4) lowered++;
    return lowered;
  }

  /** Gull Britannia: (hollows; `clearStrips`) the road whose own strip (STRIP_HOLD_M) lies over a ground point at (e, n), as high as `h`: -1 for none, or where a lower road's does too; -2 for more than one. */
  private heldBy(e: number, n: number, h: number): number {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    let held = -1;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const p = this.profiles[list[q]!]!;
          if (p.c === 'f' || p.c === 'w' || p.raised) continue;
          const k = list[q + 1]!;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          const along = ve * p.de[k]! + vn * p.dn[k]!;
          if (Math.abs(along) > p.ds * 0.5 + 0.05) continue;
          if (Math.abs(-ve * p.dn[k]! + vn * p.de[k]!) > p.w + p.pave + STRIP_HOLD_M) continue;
          const l = RoadNetwork.levelAlong(p, k, along) - ROAD_STYLE.under;
          if (l < h - 0.15) return -1;
          held = held === -1 || held === list[q]! ? list[q]! : -2;
        }
      }
    }
    return held;
  }

  /** Gull Britannia: (hollows) the highest road's top (carriageway or drawn pavement) over (e, n) (m ODN), -Infinity off them all. */
  private highestStrip(e: number, n: number): number {
    const C = RoadNetwork.CELL;
    const ci = Math.floor(e / C);
    const cj = Math.floor(n / C);
    let best = -Infinity;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const list = this.index.get((ci + di) * 100003 + cj + dj);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          const p = this.profiles[list[q]!]!;
          if (p.c === 'f' || p.c === 'w') continue;
          const k = list[q + 1]!;
          const ve = e - p.e[k]!;
          const vn = n - p.n[k]!;
          const along = ve * p.de[k]! + vn * p.dn[k]!;
          if (Math.abs(along) > p.ds * 0.5 + 0.05 || (k === 0 && along < 0) || (k === p.h.length - 1 && along > 0)) continue;
          const side = -ve * p.dn[k]! + vn * p.de[k]!;
          const ws = side >= 0 ? p.wl[k]! : p.wr[k]!;
          const lat = Math.abs(side);
          const paved = lat > ws && this.pavementDrawn(list[q]!, side >= 0 ? 1 : -1, k);
          if (lat > ws && !(paved && lat <= ws + (side >= 0 ? p.pl[k]! : p.pr[k]!))) continue;
          best = Math.max(best, RoadNetwork.levelAlong(p, k, along) + (paved ? ROAD_STYLE.kerb : 0));
        }
      }
    }
    return best;
  }

  /**
   * Cut and fill the town ground (a copy of `values`) to the roads that lie in it: every grid point within the
   * road's width, its pavements and `corridor` m beyond is set just below the road surface there (the nearest road
   * wins where corridors overlap). Returns the new values.
   * Gull Britannia: (the lead, O-44) `reached`, if given, is marked at every grid point within a road's corridor or a
   * footpath's edge, lowered or not: the ground there is the roads' own, and the houses' shelves keep off it.
   */
  // Gull Britannia: (ways) `railBed`, a mask over the town grid of the railway's bed (src/render/layout67/railBed.ts),
  // which no footpath's bench lowers or raises: the trains stand on the ground as drawn.
  carve(values: Float32Array, reached?: Uint8Array, railBed?: Uint8Array): Float32Array {
    const t = this.town;
    if (!t) return values;
    const out = new Float32Array(values);
    const best = new Float32Array(values.length).fill(Infinity);
    // Gull Britannia: (hollows) how far each point is beyond the nearest road's strip (m; 0 under it).
    const clearOf = new Float32Array(values.length).fill(Infinity);
    const S = ROAD_STYLE;
    for (const p of this.profiles) {
      if (!p.carved || p.c === 'f') continue;
      const R = p.w + p.pave + S.corridor;
      const N = p.h.length;
      for (let k = 0; k < N; k++) {
        const e = p.e[k]!;
        const n = p.n[k]!;
        // Kingswear's ground is agent contour's: its roads' corridors are cut as before (nearest wins, at the sample's level).
        const kw = contourGround(e, n);
        const i0 = Math.max(0, Math.floor((e - R - t.e0) / t.cell - 0.5));
        const i1 = Math.min(t.nx - 1, Math.ceil((e + R - t.e0) / t.cell - 0.5));
        const j0 = Math.max(0, Math.floor((n - R - t.n0) / t.cell - 0.5));
        const j1 = Math.min(t.ny - 1, Math.ceil((n + R - t.n0) / t.cell - 0.5));
        for (let j = j0; j <= j1; j++) {
          const gn = t.n0 + (j + 0.5) * t.cell;
          for (let i = i0; i <= i1; i++) {
            const ge = t.e0 + (i + 0.5) * t.cell;
            const ve = ge - e;
            const vn = gn - n;
            const along = ve * p.de[k]! + vn * p.dn[k]!;
            if (Math.abs(along) > S.step) continue;
            const lat = Math.abs(-ve * p.dn[k]! + vn * p.de[k]!);
            if (lat > R) continue;
            // Gull Britannia: (roads) a point under a road's own strip (and OWN_M beyond it) is that road's before it is
            // any other road's corridor: nearest-wins alone let a road's corridor on another level lay its height under
            // the next road's carriageway (Warfleet Road's bank stood 2.8 m through its tar, Fairview Road's edge 1.8 m over
            // the lower road's level beside it).
            const d = Math.hypot(along, lat) + (kw || lat <= p.w + p.pave + OWN_M ? 0 : CORRIDOR_TIER);
            const v = j * t.nx + i;
            clearOf[v] = Math.min(clearOf[v]!, Math.max(0, lat - p.w - p.pave));
            // Gull Britannia: (warfleet) on its walls the road leaves the ground alone (the lower road's under the arch is
            // the lower road's), but for a bank over its tar, which is cut; where the wedge between it and Weeke Hill is
            // shallow, that side is made ground.
            const walled = p.raised?.[k] ?? 0;
            if (walled === 1 || (walled === 2 && -ve * p.dn[k]! + vn * p.de[k]! < 0)) {
              if (lat > p.w + p.pave + OWN_M) continue;
              if (reached) reached[v] = 1;
              out[v] = Math.min(out[v]!, RoadNetwork.levelAlong(p, k, along) - S.under);
              continue;
            }
            // Gull Britannia: (ways; the owner, 16 Dec 2026: "Please check for 'sunken houses'") the road's own ground (its
            // strip and OWN_M beyond) is kept from the houses' shelves, not the whole corridor: the corridor's fill laid at
            // the road's level up to a lower house's back wall buried it to the eaves (Southtown's river side, Fairview
            // Road). The shelf is cut to the road's own ground, and a wall is drawn down the road's edge (FACE_DROP_M).
            if (reached && (kw || lat <= p.w + p.pave + OWN_M)) reached[v] = 1;
            if (d >= best[v]!) continue;
            best[v] = d;
            // Just below the carriageway across the whole corridor (pavements are drawn on top of it): set any
            // higher, the ground between grid points would rise through the carriageway beside the kerb.
            out[v] = (kw ? p.h[k]! : RoadNetwork.levelAlong(p, k, along)) - S.under;
          }
        }
      }
    }
    // Gull Britannia: (agent contour) a footpath east of the river, on Kingswear's side north of the castle's ground,
    // that crosses a carved road's corridor comes down to it.
    // Its profile is read from the ground before the roads are cut, and the corridor is laid level with the road, so
    // where today's map draws a path beside Lower Contour Road its strip stood up to 2.8 m over the cut
    // (tests/gull/contour.test.ts). Dartmouth's paths are left as they were.
    for (const p of this.profiles) {
      if (!p.carved || (p.c !== 'f' && p.c !== 'w')) continue;
      for (let k = 0; k < p.h.length; k++) {
        if (!(p.e[k]! > CONTOUR_EAST_M && p.n[k]! > CONTOUR_SOUTH_M)) continue;
        const i = Math.round((p.e[k]! - t.e0) / t.cell - 0.5);
        const j = Math.round((p.n[k]! - t.n0) / t.cell - 0.5);
        if (i < 0 || j < 0 || i >= t.nx || j >= t.ny) continue;
        const v = j * t.nx + i;
        if (best[v] === Infinity) continue;
        const road = out[v]! + S.under + 0.04;
        if (p.h[k]! > road) p.h[k] = road;
      }
    }
    // Gull Britannia: footpaths (not carved above) lower the ground within a grid cell of their edges to just under
    // their surface, so the 4 m ground's triangles do not cut their edges into steps (agent ground).
    // Gull Britannia: (roads) and, where no road has the point, set it to the nearest footpath's level, below as well as
    // above: a footpath across a hillside lies on a bench cut and filled for it. Lowered only, the ground fell away
    // under a path's downhill edge (the castle's woods' paths floated 2 to 3 m over their slopes for hundreds of metres).
    const pathBest = new Float32Array(values.length).fill(Infinity);
    for (const p of this.profiles) {
      if (!p.carved || p.c !== 'f') continue;
      for (let k = 0; k < p.h.length; k++) {
        const R = p.w + (p.clear?.[k] ?? PATH_CLEAR);
        const e = p.e[k]!;
        const n = p.n[k]!;
        const i0 = Math.max(0, Math.floor((e - R - t.e0) / t.cell - 0.5));
        const i1 = Math.min(t.nx - 1, Math.ceil((e + R - t.e0) / t.cell - 0.5));
        const j0 = Math.max(0, Math.floor((n - R - t.n0) / t.cell - 0.5));
        const j1 = Math.min(t.ny - 1, Math.ceil((n + R - t.n0) / t.cell - 0.5));
        for (let j = j0; j <= j1; j++) {
          const gn = t.n0 + (j + 0.5) * t.cell;
          for (let i = i0; i <= i1; i++) {
            const ge = t.e0 + (i + 0.5) * t.cell;
            const ve = ge - e;
            const vn = gn - n;
            const along = ve * p.de[k]! + vn * p.dn[k]!;
            const lat = Math.abs(-ve * p.dn[k]! + vn * p.de[k]!);
            if (Math.abs(along) > S.step || lat > R) continue;
            const v = j * t.nx + i;
            if (reached) reached[v] = 1;
            if (railBed?.[v]) continue;
            // Under a road's own strip the road has it (a path that crosses a road is drawn on it). Under the path's own
            // strip the path has it, before any road's corridor: a path along a bank above a road (Warfleet's) kept its
            // bank, where the road's corridor had laid the road's level under it 2 m below. Elsewhere in a road's corridor
            // the ground is only lowered under the path; beyond every road's, the path's bench.
            // Gull Britannia: (ways; the owner, 16 Dec 2026: "Please check every path") Kingswear's paths too lie on a bench:
            // lowering the ground under them only, they stood on faces up to a metre over their slopes for 2 km.
            const own = lat <= p.w + (clearOf[v]! > PATH_OFF_ROAD_M ? PATH_OWN_M : 1);
            // Gull Britannia: (hollows) and beyond the road's strip by PATH_OFF_ROAD_M, the path's: up a bank from the road's
            // edge its strip leaned over the 3 m shelf of the road's own ground as a slab 3.2 m in the air (Above Town).
            if ((best[v]! < CORRIDOR_TIER && !(own && clearOf[v]! > PATH_OFF_ROAD_M)) || (!own && best[v]! < Infinity)) {
              out[v] = Math.min(out[v]!, p.h[k]! - PATH_UNDER);
              continue;
            }
            const d = Math.hypot(along, lat) + (own ? 0 : CORRIDOR_TIER);
            const level = RoadNetwork.levelAlong(p, k, along) - PATH_UNDER;
            // Under two paths' own strips (the zigzags up the castle's cliff), the lower of the two: neither is buried.
            if (own && pathBest[v]! < CORRIDOR_TIER) {
              out[v] = Math.min(out[v]!, level);
              pathBest[v] = Math.min(pathBest[v]!, d);
              continue;
            }
            if (d >= pathBest[v]!) continue;
            pathBest[v] = d;
            out[v] = level;
          }
        }
      }
    }
    // Gull Britannia: (roads) the ground under a flight of steps, and a cell beside it, lowered under its treads: the
    // stringer walls stand down to it, and no bank rises through a tread.
    for (const f of this.flights) {
      const p = f.p;
      if (!p.carved) continue;
      const R = p.w + 1;
      for (let k = 0; k < p.h.length; k++) {
        const e = p.e[k]!;
        const n = p.n[k]!;
        const low = Math.min(RoadNetwork.treadAt(f, Math.max(0, p.s[k]! - p.ds)), RoadNetwork.treadAt(f, p.s[k]! + p.ds)) - 0.08;
        const i0 = Math.max(0, Math.floor((e - R - t.e0) / t.cell - 0.5));
        const i1 = Math.min(t.nx - 1, Math.ceil((e + R - t.e0) / t.cell - 0.5));
        const j0 = Math.max(0, Math.floor((n - R - t.n0) / t.cell - 0.5));
        const j1 = Math.min(t.ny - 1, Math.ceil((n + R - t.n0) / t.cell - 0.5));
        for (let j = j0; j <= j1; j++) {
          const gn = t.n0 + (j + 0.5) * t.cell;
          for (let i = i0; i <= i1; i++) {
            const ge = t.e0 + (i + 0.5) * t.cell;
            const ve = ge - e;
            const vn = gn - n;
            if (Math.abs(ve * p.de[k]! + vn * p.dn[k]!) > p.ds || Math.abs(-ve * p.dn[k]! + vn * p.de[k]!) > R) continue;
            const v = j * t.nx + i;
            if (reached) reached[v] = 1;
            out[v] = Math.min(out[v]!, low);
          }
        }
      }
    }
    // Gull Britannia: (roads) a footpath the 4 m ground still rises over at an edge (a crest, a hollow, where two
    // paths or a road share a cell) is lifted to stand on it: a path is never under the turf beside it.
    const sample = (e: number, n: number): number => {
      const x = Math.max(0, Math.min(t.nx - 1.001, (e - t.e0) / t.cell - 0.5));
      const y = Math.max(0, Math.min(t.ny - 1.001, (n - t.n0) / t.cell - 0.5));
      const i = Math.floor(x);
      const j = Math.floor(y);
      const fx = x - i;
      const fy = y - j;
      const v = j * t.nx + i;
      return (out[v]! * (1 - fx) + out[v + 1]! * fx) * (1 - fy) + (out[v + t.nx]! * (1 - fx) + out[v + t.nx + 1]! * fx) * fy;
    };
    // Kingswear's paths are left as they were (agent contour's ground), and so is the way through Bayard's Cove Fort,
    // whose yard is cut for it (`layFortYard`) and walked at its own floor.
    const nearBayardsFort = (e: number, n: number): boolean =>
      inBayardsFort(e, n) || inBayardsFort(e + 4, n) || inBayardsFort(e - 4, n) || inBayardsFort(e, n + 4) || inBayardsFort(e, n - 4);
    for (const p of this.profiles) {
      if (!p.carved || p.c !== 'f') continue;
      for (let k = 0; k < p.h.length; k++) {
        if (nearBayardsFort(p.e[k]!, p.n[k]!)) continue;
        const le = -p.dn[k]!;
        const ln = p.de[k]!;
        const off = Math.max(0, p.w - 0.2);
        let g = -Infinity;
        for (const o of [-off, 0, off]) g = Math.max(g, sample(p.e[k]! + le * o, p.n[k]! + ln * o));
        // Not more than half a metre: more is a wall or a cliff's foot in the 4 m grid (Bayard's Cove Fort's yard), not turf.
        if (g > p.h[k]! && g - p.h[k]! <= 0.5) p.h[k] = g + 0.02;
      }
    }
    return out;
  }

  /**
   * The road surfaces (a group named 'roads' of meshes by 600 m tile, so roads off screen are not drawn). `ground`
   * is the picture's ground after carving; at 'low' detail (a software renderer) the faces at the backs of the pavements
   * are left out. Gull Britannia (streets): the kerb faces are drawn on both (about 13,600 triangles over both towns, in
   * the same draw calls): without them the default preset had no kerb at a walking gull's eye.
   */
  mesh(ground: (e: number, n: number) => number, detail: 'high' | 'low' = 'high'): THREE.Group {
    type Buf = { pos: number[]; col: number[]; road: number[]; kind: number[]; idx: number[] };
    const tiles = new Map<string, Buf>();
    const lin = (hex: number) => {
      const c = new THREE.Color().setHex(hex, THREE.SRGBColorSpace);
      return [c.r, c.g, c.b];
    };
    // Gull Britannia (roads): weathered tar and chippings (about 0.09 linear), not today's black asphalt (0.037): the
    // same family as the ground's painted tar (src/render/ground67/paint.ts, tarC times the terrain's colour), so a
    // quay or yard with a road across it reads as one surface.
    const ASPHALT = lin(0x58564f);
    // Gull Britannia (roads): weathered concrete flags and granite kerbs, a step greyer (about 0.22 and 0.27 linear, were
    // 0.29 and 0.34): from the air the pavements read as white ribbons beside the tar.
    const KERB = lin(0x8e8b84);
    const PAVING = lin(0x847f77);
    const GRAVEL = lin(0x8f8571);
    const PATH_TOWN = lin(0x8a857d);
    // Gull Britannia: (the lead) a path across a floor of earth (Bayard's Cove Fort's yard): the floor itself, trodden a
    // shade paler. The town's flags laid from the doorway to the way out read as a concrete walk across the yard.
    const PATH_WORN = lin(0x676359);
    const BANK = lin(0x5d5a47);
    // (the lead) A benched lane's battered bank is a fill grown over: turf, the colour of the fields about it. Drawn as the
    // pavement's coursed stone it lay beside the country's lanes as a pale stone slope 8 m wide.
    const TURF = lin(0x2b4518);
    const WALL = lin(0x8a8276);
    const S = ROAD_STYLE;
    const TILE = 600;
    const CHUNK = 60;
    let buf: Buf;
    /**
     * One strip along a profile's samples k0..k1 between lateral offsets a and b (m, + is left) at heights ya and
     * yb: flat when a and b differ (facing up), or a vertical face at a = b from ya (foot) to yb (top) facing
     * `outward` (+ left). Only where `use` holds at both ends of a step; vertices are shared along each run. Gull
     * Britannia: `step`, where given, must also hold for the step from k to k + 1 (a parking apron takes whole steps).
     */
    // Gull Britannia: (roads) a and b may vary along the road (a function of the sample): the carriageway's and the
    // pavements' edges follow the house fronts (fitToBuildings).
    const strip = (p: Profile, k0: number, k1: number, a0: number | ((k: number) => number), b0: number | ((k: number) => number), ya: (k: number) => number, yb: (k: number) => number, colour: number[] | ((k: number) => number[]), kd: number | ((k: number) => number), outward?: number, use?: (k: number) => boolean, step?: (k: number) => boolean) => {
      const { pos, col, road, kind, idx } = buf;
      const A = typeof a0 === 'number' ? () => a0 : a0;
      const B = typeof b0 === 'number' ? () => b0 : b0;
      const C = typeof colour === 'function' ? colour : () => colour;
      const K = typeof kd === 'function' ? kd : () => kd;
      let prev = -1;
      for (let k = k0; k <= k1; k++) {
        const ok = !use || use(k);
        const next = k < k1 && (!use || use(k + 1)) && (!step || step(k));
        if (prev >= 0 && step && !step(k - 1)) prev = -1;
        if (!ok || (prev < 0 && !next)) {
          prev = -1;
          continue;
        }
        const le = -p.dn[k]!;
        const ln = p.de[k]!;
        const cur = pos.length / 3;
        const a = A(k);
        const b = B(k);
        for (const [off, y0] of [[a, ya(k)], [b, yb(k)]] as const) {
          // Gull Britannia: (ways) a draped strip follows the drawn ground across.
          const y = y0 + this.cross(p, k, off);
          pos.push(p.e[k]! + le * off, y, -(p.n[k]! + ln * off));
          col.push(...C(k));
          // Gull Britannia: (roads) the half-width of the carriageway on the vertex's own side.
          road.push(p.s[k]!, off, off > 0 ? p.wl[k]! : off < 0 ? p.wr[k]! : p.w);
          // Gull Britannia (streets): a pavement carries its width in place of the marking factor (the shader's kerb top).
          // Gull Britannia: (groundeye) open ground: the verge and the gravel in place of kerb, flags and tar (openPaint).
          const k0k = K(k);
          const turfed = !!p.open && (k0k === KIND.kerb || k0k === KIND.pavement || k0k === KIND.wall || k0k === KIND.path);
          if (turfed || (p.open === 2 && k0k === KIND.carriageway)) {
            // (ground11, C-9) A lane's own kerbs are gravel with a little grass; the avenue's margins are the verge.
            kind.push(KIND.open, turfed && k0k !== KIND.path ? (p.open === 2 ? 0.2 : 0.54) : 0.14, p.flags);
            continue;
          }
          const kk = k0k;
          // Gull Britannia: (ground11, C-17) a wall carries how far under its head it is (the shader's coping).
          kind.push(kk, kk === KIND.pavement ? (off > 0 ? p.pl[k]! : p.pr[k]!) : kk === KIND.wall ? Math.max(0, yb(k) - y0) : p.mark[k]!, p.flags);
        }
        if (prev >= 0) {
          // Wind so the face looks up (or outward for the vertical faces).
          if (outward === undefined ? a < b : outward < 0) idx.push(prev, cur, prev + 1, prev + 1, cur, cur + 1);
          else idx.push(prev, prev + 1, cur, prev + 1, cur + 1, cur);
        }
        prev = cur;
      }
    };
    /**
     * Gull Britannia: (platforms, D136) a face down from a strip's edge at lateral offset `off(k)` (+ left) with its top at
     * `top(k)` (on the line's level, before `cross`), where `use` holds. Where the strip is draped it is a battered bank
     * out to the drawn ground (DRAPE_BATTER); elsewhere an upright face to `foot(k)` as before.
     */
    const face = (p: Profile, k0: number, k1: number, off: (k: number) => number, top: (k: number) => number, foot: (k: number) => number, colour: number[] | ((k: number) => number[]), kd: number | ((k: number) => number), side: number, use?: (k: number) => boolean, step?: (k: number) => boolean) => {
      const outs = new Map<number, number>();
      const out = (k: number) => {
        const o = off(k);
        if (!p.drape?.[k]) return o;
        const known = outs.get(k);
        if (known !== undefined) return known;
        // Out at its slope to where it meets the ground and goes DRAPE_SINK into it, reading the ground again where it
        // reaches: on a hill the ground falls on beyond the edge, and the bank must run further out to meet it.
        let o2 = o;
        for (let it = 0; it < 5; it++) {
          const g = ground(p.e[k]! - p.dn[k]! * o2, p.n[k]! + p.de[k]! * o2);
          const fall = top(k) + this.cross(p, k, o) - g;
          o2 = o + side * Math.min(DRAPE_BATTER_MAX, Math.max(0, fall + DRAPE_SINK) * DRAPE_BATTER);
        }
        outs.set(k, o2);
        return o2;
      };
      const bottom = (k: number) => {
        if (!p.drape?.[k]) return foot(k);
        const o2 = out(k);
        const o = off(k);
        const g = Math.min(ground(p.e[k]! - p.dn[k]! * o2, p.n[k]! + p.de[k]! * o2), top(k) + this.cross(p, k, o));
        return g - DRAPE_SINK - this.cross(p, k, o2);
      };
      const d = p.drape;
      if (d) strip(p, k0, k1, out, off, bottom, top, (k) => (d[k] ? TURF : typeof colour === 'function' ? colour(k) : colour), (k) => (d[k] ? KIND.bank : typeof kd === 'function' ? kd(k) : kd), side, use, step);
      else strip(p, k0, k1, out, off, bottom, top, colour, kd, side, use, step);
    };
    /**
     * Gull Britannia: a face across the road at sample k, from lateral offset a to b and from y0 up to y1, looking
     * along the road (`dir` > 0) or back down it: the end of a pavement where a parking apron begins, and the apron's
     * own end.
     */
    const cap = (p: Profile, k: number, a: number, b: number, y0: number, y1: number, colour: number[], kd: number, dir: number) => {
      const { pos, col, road, kind, idx } = buf;
      const le = -p.dn[k]!;
      const ln = p.de[k]!;
      const cur = pos.length / 3;
      for (const [off, y] of [[a, y0], [a, y1], [b, y0], [b, y1]] as const) {
        pos.push(p.e[k]! + le * off, y, -(p.n[k]! + ln * off));
        col.push(...colour);
        road.push(p.s[k]!, off, p.w);
        kind.push(kd, kd === KIND.wall ? y1 - y : p.mark[k]!, p.flags);
      }
      if (b > a === dir < 0) idx.push(cur, cur + 1, cur + 2, cur + 2, cur + 1, cur + 3);
      else idx.push(cur, cur + 2, cur + 1, cur + 1, cur + 2, cur + 3);
    };
    const low = detail === 'low';
    // Gull Britannia: (warfleet) the length of a road on a bridge and its walls, in a mesh of its own (RAISED_ROAD).
    const raisedBuf: Buf = { pos: [], col: [], road: [], kind: [], idx: [] };
    for (const [pi, p] of this.profiles.entries()) {
      const path = p.c === 'f' || p.c === 'w';
      // Gull Britannia (roads): each side's pavement only where it is kerbed and clear of another road's carriageway
      // (both its inner and its outer half).
      const paved = this.pavedSides(pi);
      const town = inTown(p.e[0]!, p.n[0]!);
      const h = (k: number) => p.h[k]!;
      const up = (k: number) => p.h[k]! + S.kerb;
      const N = p.h.length;
      for (let k0 = 0; k0 < N - 1; k0 += CHUNK) {
        const k1 = Math.min(N - 1, k0 + CHUNK);
        const km = (k0 + k1) >> 1;
        const key = `${Math.floor(p.e[km]! / TILE)},${Math.floor(p.n[km]! / TILE)}`;
        buf = tiles.get(key) ?? { pos: [], col: [], road: [], kind: [], idx: [] };
        tiles.set(key, buf);
        /**
         * Gull Britannia: (hollows) a face down a strip's edge at lateral offset `off` (+ left): the whole steps (k to
         * k + 1) it is drawn on, where the edge stands over the ground by `min` m or more at either end of the step or half
         * way along it, and `may`; and its foot, under the lowest ground of the half steps either side of a sample. Drawn
         * only between two samples that both stood over the ground, a face stopped up to 3 m short of where its edge met it,
         * an edge that stood over it at one sample had none, and one read at the samples alone hung over a dip between them.
         */
        const faced = (off: (k: number) => number, at: (k: number) => number, min: (k: number) => number, may: (k: number) => boolean) => {
          const mids = new Map<number, number>();
          /** The ground beside the edge half way from k to k + 1, and there the edge's own height over it. */
          const mid = (k: number): number => {
            let g = mids.get(k);
            if (g === undefined) {
              const o = ((off(k) + off(k + 1)) / 2) * 1.05;
              g = ground((p.e[k]! + p.e[k + 1]!) / 2 - ((p.dn[k]! + p.dn[k + 1]!) / 2) * o, (p.n[k]! + p.n[k + 1]!) / 2 + ((p.de[k]! + p.de[k + 1]!) / 2) * o);
              mids.set(k, g);
            }
            return g;
          };
          const ends = new Map<number, number>();
          const end = (k: number): number => {
            let g = ends.get(k);
            if (g === undefined) ends.set(k, (g = at(k)));
            return g;
          };
          const top = (k: number) => p.h[k]! + this.cross(p, k, off(k));
          const step = (k: number): boolean => {
            if (k + 1 >= N || !may(k)) return false;
            if (top(k) - end(k) > min(k) || top(k + 1) - end(k + 1) > min(k + 1)) return true;
            return !p.drape?.[k] && !p.drape?.[k + 1] && (top(k) + top(k + 1)) / 2 - mid(k) > min(k);
          };
          const foot = (k: number): number => {
            let g = Math.min(end(k), top(k));
            // Half way along a step the face's foot is the mean of its two samples': each is as low as the ground there.
            if (!p.drape?.[k]) for (const m of [k - 1, k]) if (m >= 0 && m + 1 < N && step(m)) g = Math.min(g, mid(m));
            // Deeper into the ground the higher it stands: a slope is not straight between the readings.
            return p.drape?.[k] ? g : g - 0.25 * Math.max(0, top(k) - g);
          };
          return { step, foot, end, top };
        };
        if (path) {
          // Gull Britannia (roads): not where it crosses a carriageway. Today's map draws a footway across the road at
          // every crossing point; laid as a pale strip over the tar it read as a modern painted crossing.
          const crossing = (k: number) => this.onOtherCarriageway(p.e[k]!, p.n[k]!, pi, -p.w);
          // Gull Britannia: (roads) a piece is left out where both its ends touch the carriageway or either is half a
          // metre into it, not wherever one end does: a path's end joined to a road (0.3 m into it) lost its last
          // whole piece, and the walkers who read the path's top walked half a metre over the turf there.
          const deep = (k: number) => this.onOtherCarriageway(p.e[k]!, p.n[k]!, pi, 0.5);
          // Kingswear's paths are drawn as they were (agent contour's ground): a piece touching a carriageway is left out.
          const kw = contourGround(p.e[km]!, p.n[km]!);
          const piece = (k: number) => (kw ? !crossing(k) && !crossing(k + 1) : !(crossing(k) && crossing(k + 1)) && !deep(k) && !deep(k + 1));
          const pathColour = inBayardsFort(p.e[km]!, p.n[km]!) ? PATH_WORN : town ? PATH_TOWN : GRAVEL;
          strip(p, k0, k1, -p.w, p.w, h, h, pathColour, KIND.path, undefined, undefined, piece);
          // A piece with one end off the carriageway and the other in it is drawn from the carriageway's edge (found by
          // halving), so the path meets the tar with no gap and lays no strip across it.
          for (let k = k0; k < k1 && !kw; k++) {
            if (piece(k)) continue;
            const offA = !crossing(k);
            if (offA === !crossing(k + 1)) continue;
            const [kOff, kIn] = offA ? [k, k + 1] : [k + 1, k];
            let lo = 0;
            let hi = 1;
            for (let it = 0; it < 12; it++) {
              const m = (lo + hi) / 2;
              const me = p.e[kOff]! + (p.e[kIn]! - p.e[kOff]!) * m;
              const mn = p.n[kOff]! + (p.n[kIn]! - p.n[kOff]!) * m;
              if (this.onOtherCarriageway(me, mn, pi, 0)) hi = m;
              else lo = m;
            }
            if (lo < 0.05) continue;
            const pick = (arr: Float64Array | Float32Array, f: (a: number, b: number) => number) => (offA ? [arr[kOff]!, f(arr[kOff]!, arr[kIn]!)] : [f(arr[kOff]!, arr[kIn]!), arr[kOff]!]);
            const mix = (a: number, b: number) => a + (b - a) * lo;
            const keep = (a: number) => a;
            const sub = {
              ...p,
              e: Float64Array.from(pick(p.e, mix)),
              n: Float64Array.from(pick(p.n, mix)),
              h: Float64Array.from(pick(p.h, mix)),
              de: Float64Array.from(pick(p.de, keep)),
              dn: Float64Array.from(pick(p.dn, keep)),
              s: Float64Array.from(pick(p.s, mix)),
              mark: Float32Array.from(pick(p.mark, keep)),
              wl: Float32Array.from(pick(p.wl, keep)),
              wr: Float32Array.from(pick(p.wr, keep)),
              pl: Float32Array.from(pick(p.pl, keep)),
              pr: Float32Array.from(pick(p.pr, keep)),
              drape: p.drape && Uint8Array.from(offA ? [p.drape[kOff]!, p.drape[kIn]!] : [p.drape[kIn]!, p.drape[kOff]!]),
            };
            strip(sub, 0, 1, -p.w, p.w, (q) => sub.h[q]!, (q) => sub.h[q]!, pathColour, KIND.path);
          }
          // Gull Britannia: (roads) a bank down from each edge (a stone wall in the towns) where the path stands over the
          // ground beside it, as a road has: a path along a bank above a road, or across a slope steeper than the town's
          // 4 m ground can follow, floated with nothing under its edge (by up to 3 m in the castle's woods).
          for (const side of [-1, 1]) {
            const edge = side * p.w;
            const c = (k: number) => this.cross(p, k, edge);
            // Gull Britannia: (ways) the face's foot is the ground's, whatever the strip's cross-fall (`cross`, added in strip()).
            const f = faced(() => edge, (k) => ground(p.e[k]! - p.dn[k]! * edge * 1.15, p.n[k]! + p.de[k]! * edge * 1.15), () => FACE_DROP_M, piece);
            const stone = (k: number) => town || f.top(k) - f.end(k) > EARTH_FACE_M;
            strip(p, k0, k1, edge, edge, (k) => f.foot(k) - 0.3 - c(k), h, (k) => (stone(k) ? WALL : BANK), (k) => (stone(k) ? KIND.wall : KIND.bank), side, undefined, f.step);
          }
          continue;
        }
        // The carriageway, level across. Gull Britannia: (roads) between its edges as fitted to the house fronts.
        const wSide = (side: number) => (side > 0 ? p.wl : p.wr);
        const pSide = (side: number) => (side > 0 ? p.pl : p.pr);
        // Gull Britannia: (the lead) a side a house front has narrowed is tucked under the wall (FRONT_TUCK_M): the
        // pavement's back where one is drawn, the carriageway's edge where none is.
        const narrowed = (side: number, k: number) => wSide(side)[k]! + pSide(side)[k]! < p.w + p.pave - 1e-3;
        const pavedAt = (side: number, k: number) => p.pave > 0 && paved[side < 0 ? 0 : 1]![k] === 1;
        const tar = (side: number, k: number) => wSide(side)[k]! + (narrowed(side, k) && !pavedAt(side, k) ? FRONT_TUCK_M : 0);
        // Gull Britannia: (ways) a draped carriageway in two halves, so that it follows the drawn ground at its middle too.
        if (p.drape?.some((d) => d)) {
          strip(p, k0, k1, (k) => -tar(-1, k), 0, h, h, ASPHALT, KIND.carriageway);
          strip(p, k0, k1, 0, (k) => tar(1, k), h, h, ASPHALT, KIND.carriageway);
        } else if (p.raised) {
          const up = (k: number) => k + 1 < N && p.raised![k]! > 0 && p.raised![k + 1]! > 0;
          strip(p, k0, k1, (k) => -tar(-1, k), (k) => tar(1, k), h, h, ASPHALT, KIND.carriageway, undefined, undefined, (k) => !up(k));
          const was = buf;
          buf = raisedBuf;
          strip(p, k0, k1, (k) => -tar(-1, k), (k) => tar(1, k), h, h, ASPHALT, KIND.carriageway, undefined, undefined, up);
          buf = was;
        } else strip(p, k0, k1, (k) => -tar(-1, k), (k) => tar(1, k), h, h, ASPHALT, KIND.carriageway);
        for (const side of [-1, 1]) {
          const ws = wSide(side);
          const ps = pSide(side);
          const edge = (k: number) => side * ws[k]!;
          const back = (k: number) => side * (ws[k]! + ps[k]! + (narrowed(side, k) ? FRONT_TUCK_M : 0));
          // Gull Britannia: the steps (k to k + 1) where a parking apron takes this side's kerb and pavement.
          const aproned = (k: number) => k >= 0 && k + 1 < N && apronOn(p, k, k + 1, side);
          const plain = (k: number) => !aproned(k);
          const ok = paved[side < 0 ? 0 : 1]!;
          const kerbed = (k: number) => ok[k] === 1;
          if (p.pave > 0) {
            // Kerb face, then the pavement at kerb height, then a face down at its back (not across the mouth of
            // a junction).
            strip(p, k0, k1, edge, edge, h, up, KERB, KIND.kerb, -side, kerbed, plain);
            strip(p, k0, k1, edge, back, up, up, PAVING, KIND.pavement, undefined, kerbed, plain);
            if (!low) face(p, k0, k1, back, up, (k) => Math.min(ground(p.e[k]! - p.dn[k]! * back(k), p.n[k]! + p.de[k]! * back(k)), p.h[k]! + this.cross(p, k, back(k))) - 0.4 - this.cross(p, k, back(k)), p.carved ? WALL : BANK, KIND.wall, side, kerbed, plain);
            // Gull Britannia: (hollows) and its two ends, at a junction's mouth or a gap: the kerb was open there, a hand of
            // flags in the air with the ground seen under it.
            const walked = (k: number) => k >= 0 && k + 1 < N && kerbed(k) && kerbed(k + 1) && plain(k);
            for (let k = k0; k <= (k1 === N - 1 ? k1 : k1 - 1); k++) {
              if (p.open || walked(k - 1) === walked(k) || aproned(k - 1) || aproned(k)) continue;
              const m = (edge(k) + back(k)) / 2;
              const g = Math.min(...[edge(k), m, back(k)].map((o) => ground(p.e[k]! - p.dn[k]! * o, p.n[k]! + p.de[k]! * o)), h(k)) - 0.2;
              // Gull Britannia: (ground11, C-17) an end over a drop is the wall's own: as a kerb's granite 3 m high it read as
              // a sheet of corrugated iron let into the wall.
              const tall = up(k) - g > 0.8;
              cap(p, k, edge(k), back(k), g, up(k), tall ? WALL : KERB, tall ? KIND.wall : KIND.kerb, walked(k) ? -1 : 1);
            }
          }
          if (p.apron.some((a) => a !== 0 && a > 0 === side > 0)) {
            // Gull Britannia: the apron, tar at the carriageway's level out past the cars' noses, and a wall down from
            // its far edge to the quay (a few inches on the level; more where the quay falls to the river).
            const out = side * APRON_REACH;
            const foot = (k: number, off: number) => Math.min(ground(p.e[k]! - p.dn[k]! * off, p.n[k]! + p.de[k]! * off), p.h[k]!) - 0.3;
            strip(p, k0, k1, edge, out, h, h, ASPHALT, KIND.apron, undefined, undefined, aproned);
            strip(p, k0, k1, out, out, (k) => foot(k, out * 1.03), h, WALL, KIND.wall, side, undefined, aproned);
            // Its ends: the pavement's cut end facing the apron, and the apron's end facing away from it.
            for (let k = k0; k <= (k1 === N - 1 ? k1 : k1 - 1); k++) {
              const before = aproned(k - 1);
              const after = aproned(k);
              if (before === after) continue;
              const dir = after ? 1 : -1;
              const walk = p.pave > 0 && kerbed(k) && kerbed(after ? k - 1 : k + 1) ? back(k) : edge(k);
              if (walk !== edge(k)) cap(p, k, edge(k), walk, h(k), up(k), KERB, KIND.kerb, dir);
              cap(p, k, walk, out, foot(k, (walk + out) / 2), h(k), WALL, KIND.wall, -dir);
            }
          }
          // A bank from the road's edge down to the ground beside it, where the road stands above it. Gull Britannia:
          // (roads) on a carved road too, wherever no pavement is drawn on that side: the ground beside it is the next
          // road's or a house's shelf where corridors meet, and a road on a higher level stood over it on nothing
          // (Fairview Road's edge 1.8 m over the lower street's level).
          if (p.pave <= 0 || p.carved) {
            // Gull Britannia: (plots12) where a loose pavement went, from the edge of the tar as drawn: a side a house front
            // has narrowed is tucked 0.35 m on, and the bank stood that far in under it, with the tar's edge in the air.
            const rim = (k: number) => (this.unpaved.has(pi * 8192 + k * 2 + (side > 0 ? 1 : 0)) ? side * tar(side, k) : edge(k));
            const foot = (k: number) => {
              const g = ground(p.e[k]! - p.dn[k]! * rim(k) * 1.15, p.n[k]! + p.de[k]! * rim(k) * 1.15);
              // Gull Britannia: (platforms) a benched lane's edge is read against the ground just past it too: on a
              // hill the ground a few tenths out may be higher than at the edge, and the edge was left on nothing.
              if (!p.drape?.[k]) return g;
              const o = rim(k) + side * 0.1;
              return Math.min(g, ground(p.e[k]! - p.dn[k]! * o, p.n[k]! + p.de[k]! * o));
            };
            // Gull Britannia: in the towns such a bank is a battered stone wall (the Boat Float's mouth, the quays), not
            // an earth bank (agent ground).
            const c = (k: number) => this.cross(p, k, rim(k));
            // Gull Britannia: (platforms) on a draped road also the sample either side of a gap in the pavement: the pavement
            // and its bank stop a whole step short of where this bank starts, and a benched lane stood over the gap on nothing.
            const open = (k: number) => !kerbed(k) || (!!p.drape?.[k] && ((k > 0 && !kerbed(k - 1)) || (k + 1 < N && !kerbed(k + 1))));
const f = faced(rim, foot, (k) => (p.drape?.[k] && !low ? DRAPE_FACE_M : FACE_DROP_M), (k) => plain(k) && !(p.raised?.[k] && p.raised[k + 1]) && (p.pave <= 0 || open(k) || open(k + 1)));
            const stone = (k: number) => town || f.top(k) - f.end(k) > EARTH_FACE_M;
            face(p, k0, k1, rim, h, (k) => f.foot(k) - 0.3 - c(k), (k) => (stone(k) ? WALL : BANK), (k) => (stone(k) ? KIND.wall : KIND.bank), side, undefined, f.step);
          }
          // Gull Britannia: (roads) at low detail a pavement's back is still drawn where it stands well over the ground.
          if (p.pave > 0 && low) {
            const foot = (k: number) => ground(p.e[k]! - p.dn[k]! * back(k) * 1.04, p.n[k]! + p.de[k]! * back(k) * 1.04);
            const c = (k: number) => this.cross(p, k, back(k));
            face(p, k0, k1, back, up, (k) => Math.min(foot(k), p.h[k]! + c(k)) - 0.3 - c(k), p.carved ? WALL : BANK, KIND.wall, side, (k) => kerbed(k) && up(k) + c(k) - foot(k) > 0.3, plain);
          }
        }
      }
    }
    // Gull Britannia: (roads) the flights of steps: each tread a level quad across the flight, each riser a face between
    // two treads, and a wall down each side to the ground where a tread stands over it. Granite (the kerb's stone and
    // shader) for treads and risers; the stringer walls are the roads' rubble walls.
    for (const f of this.flights) {
      const p = f.p;
      const N = p.h.length;
      const len = p.s[N - 1]!;
      const key = `${Math.floor(p.e[N >> 1]! / TILE)},${Math.floor(p.n[N >> 1]! / TILE)}`;
      buf = tiles.get(key) ?? { pos: [], col: [], road: [], kind: [], idx: [] };
      tiles.set(key, buf);
      const frame = (s: number) => {
        const x = Math.max(0, Math.min(N - 1 - 1e-9, s / p.ds));
        const k = Math.floor(x);
        const k2 = Math.min(N - 1, k + 1);
        const fx = x - k;
        const le = -(p.dn[k]! * (1 - fx) + p.dn[k2]! * fx);
        const ln = p.de[k]! * (1 - fx) + p.de[k2]! * fx;
        const l = Math.hypot(le, ln) || 1;
        return { e: p.e[k]! + (p.e[k2]! - p.e[k]!) * fx, n: p.n[k]! + (p.n[k2]! - p.n[k]!) * fx, le: le / l, ln: ln / l };
      };
      /** A quad a-b-c-d (e, y, n; s and lateral offset each), wound to face `want` (e, y, n). */
      const quad = (v: readonly (readonly [number, number, number, number, number])[], colour: number[], kd: number, want: readonly [number, number, number]) => {
        const { pos, col, road, kind, idx } = buf;
        const base = pos.length / 3;
        for (const [e, y, n, s, off] of v) {
          pos.push(e, y, -n);
          col.push(...colour);
          road.push(s, off, p.w);
          kind.push(kd, kd === KIND.wall ? Math.max(...v.filter((q) => q[0] === e && q[2] === n).map((q) => q[1])) - y : 0, p.flags);
        }
        const [a, b, c] = v;
        const ux = b![0] - a![0], uy = b![1] - a![1], un = b![2] - a![2];
        const vx = c![0] - a![0], vy = c![1] - a![1], vn = c![2] - a![2];
        // The normal in (e, y, n), compared with the face's wanted outward direction.
        const nx = uy * vn - un * vy;
        const ny = un * vx - ux * vn;
        const nn = ux * vy - uy * vx;
        // three.js's z is -n, which mirrors the frame: a face wound counter-clockwise in (e, y, -n) is clockwise here.
        if (nx * want[0] + ny * want[1] + nn * want[2] < 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      };
      // Gull Britannia: (warfleet) the square landing where a masonry flight turns, its walls down to the ground.
      if (f.pad) {
        const q = f.pad;
        const at = (a: number, l: number, y: number): readonly [number, number, number, number, number] => [q.e + q.de * a - q.dn * l, y, q.n + q.dn * a + q.de * l, a, l];
        const H = q.half;
        quad([at(-H, -H, q.h), at(-H, H, q.h), at(H, H, q.h), at(H, -H, q.h)], KERB, KIND.kerb, [0, 1, 0]);
        for (const [a, l] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const c0: [number, number] = a ? [a * H, -H] : [-H, l * H];
          const c1: [number, number] = a ? [a * H, H] : [H, l * H];
          const foot = (c: [number, number]) => ground(q.e + (q.de * c[0] - q.dn * c[1]) * 1.2, q.n + (q.dn * c[0] + q.de * c[1]) * 1.2) - 0.3;
          quad([at(...c0, foot(c0)), at(...c1, foot(c1)), at(...c1, q.h - 0.005), at(...c0, q.h - 0.005)], WALL, KIND.wall, [q.de * a - q.dn * l, 0, q.dn * a + q.de * l]);
        }
      }
      const cuts = [0, ...f.risers, len];
      for (let i = 0; i + 1 < cuts.length; i++) {
        const sa = cuts[i]!;
        const sb = cuts[i + 1]!;
        const y = f.treads[i]!;
        // The tread, in pieces of at most a metre where it is long (a landing on a bend).
        const pieces = Math.max(1, Math.ceil((sb - sa) / 1));
        for (let q = 0; q < pieces; q++) {
          const s0 = sa + ((sb - sa) * q) / pieces;
          const s1 = sa + ((sb - sa) * (q + 1)) / pieces;
          const A = frame(s0);
          const B = frame(s1);
          quad(
            [
              [A.e - A.le * p.w, y, A.n - A.ln * p.w, s0, -p.w],
              [A.e + A.le * p.w, y, A.n + A.ln * p.w, s0, p.w],
              [B.e + B.le * p.w, y, B.n + B.ln * p.w, s1, p.w],
              [B.e - B.le * p.w, y, B.n - B.ln * p.w, s1, -p.w],
            ],
            KERB,
            KIND.kerb,
            [0, 1, 0],
          );
          // The walls down each side to the ground, where the tread stands over it.
          for (const side of [-1, 1]) {
            const ga = ground(A.e + A.le * side * p.w * 1.2, A.n + A.ln * side * p.w * 1.2);
            const gb = ground(B.e + B.le * side * p.w * 1.2, B.n + B.ln * side * p.w * 1.2);
            if (Math.max(y - ga, y - gb) < 0.06) continue;
            const fa = Math.min(ga, y) - 0.3;
            const fb = Math.min(gb, y) - 0.3;
            const ae = A.e + A.le * side * p.w;
            const an = A.n + A.ln * side * p.w;
            const be = B.e + B.le * side * p.w;
            const bn = B.n + B.ln * side * p.w;
            quad(
              [
                [ae, fa, an, s0, side * p.w],
                [be, fb, bn, s1, side * p.w],
                [be, y, bn, s1, side * p.w],
                [ae, y, an, s0, side * p.w],
              ],
              WALL,
              KIND.wall,
              [A.le * side, 0, A.ln * side],
            );
          }
        }
        // The riser at the tread's far end, facing down the flight (towards the lower tread).
        if (i + 1 < cuts.length - 1) {
          const y2 = f.treads[i + 1]!;
          const R = frame(sb);
          const de = R.ln;
          const dn = -R.le;
          const down = y2 > y ? -1 : 1;
          quad(
            [
              [R.e - R.le * p.w, Math.min(y, y2), R.n - R.ln * p.w, sb, -p.w],
              [R.e + R.le * p.w, Math.min(y, y2), R.n + R.ln * p.w, sb, p.w],
              [R.e + R.le * p.w, Math.max(y, y2), R.n + R.ln * p.w, sb, p.w],
              [R.e - R.le * p.w, Math.max(y, y2), R.n - R.ln * p.w, sb, -p.w],
            ],
            KERB,
            KIND.kerb,
            [de * down, 0, dn * down],
          );
        }
      }
    }
    // Gull Britannia (roads): the zebra crossings, a quad over the carriageway 3 m across, in the same tile's mesh (no
    // draw call of their own). aRoad.x is the distance along the road from the crossing's middle.
    for (const z of ZEBRAS) {
      let best: [Profile, number] | undefined;
      let bd = 12;
      for (const p of this.profiles) {
        if (p.name !== z.road) continue;
        for (let k = 0; k < p.h.length; k++) {
          const d = Math.hypot(p.e[k]! - z.e, p.n[k]! - z.n);
          if (d < bd) [bd, best] = [d, [p, k]];
        }
      }
      if (!best) continue;
      const [p, k] = best;
      // The crossing's middle: the point of the road's line nearest the beacons' midpoint.
      const along = (z.e - p.e[k]!) * p.de[k]! + (z.n - p.n[k]!) * p.dn[k]!;
      const ce = p.e[k]! + p.de[k]! * along;
      const cn = p.n[k]! + p.dn[k]! * along;
      const key = `${Math.floor(ce / TILE)},${Math.floor(cn / TILE)}`;
      buf = tiles.get(key) ?? { pos: [], col: [], road: [], kind: [], idx: [] };
      tiles.set(key, buf);
      const y = p.h[k]! + 0.012;
      const base = buf.pos.length / 3;
      for (const [a, v] of [[-1.5, -p.w], [-1.5, p.w], [1.5, -p.w], [1.5, p.w]] as const) {
        buf.pos.push(ce + p.de[k]! * a - p.dn[k]! * v, y, -(cn + p.dn[k]! * a + p.de[k]! * v));
        buf.col.push(...ASPHALT);
        buf.road.push(a, v, p.w);
        buf.kind.push(KIND.zebra, 1, p.flags);
      }
      // Wound to face up, as strip() winds a carriageway.
      buf.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
    // Little of the sky's reflection (as the terrain): a matt surface; otherwise dark asphalt reads pale blue.
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    mat.onBeforeCompile = (shader) => {
      // Gull Britannia: (groundeye) the courses' field holds how far a house wall is (ground67/mask.ts).
      shader.uniforms.uCourse = GROUND_UNIFORMS.uCourse;
      shader.uniforms.uGround = GROUND_UNIFORMS.uGround; // Gull Britannia: (proof) what a path lies on
      shader.uniforms.uGroundBox = GROUND_UNIFORMS.uGroundBox;
      shader.uniforms.uDetail = GROUND_UNIFORMS.uDetail; // Gull Britannia (paving): the grounds' detail (ground67/detail.ts)
      shader.uniforms.uDetailTile = GROUND_UNIFORMS.uDetailTile; // Gull Britannia (swatch)
      shader.uniforms.uWet = GROUND_UNIFORMS.uWet;
      shader.uniforms.uParked = GROUND_UNIFORMS.uParked;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aRoad;\nattribute vec3 aKind;\nvarying vec3 vRoad;\nvarying vec3 vKind;\nvarying vec3 vRoadWorld;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = aRoad;\nvKind = aKind;\nvRoadWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vRoad;
          varying vec3 vKind;
          varying vec3 vRoadWorld;
          float rHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float rNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(rHash(i), rHash(i + vec2(1.0, 0.0)), f.x), mix(rHash(i + vec2(0.0, 1.0)), rHash(i + vec2(1.0, 1.0)), f.x), f.y);
          }
          ${stonesGlsl('rHash')}
          ${rubbleGlsl('rHash', 'rNoise')}
          ${TILE_HEAD}
          ${openGroundGlsl('rNoise')}
          ${openTarGlsl('rHash')}
          ${DETAIL_GLSL}
          ${CONTACT_GLSL}
          ${PARKED_GLSL}
          ${TILT_BY_GLSL}
          uniform sampler2D uCourse;
          uniform sampler2D uGround;
          uniform vec4 uGroundBox;
          bool hasFlag(float flags, float bit) { return mod(floor(flags / bit), 2.0) > 0.5; }
          // Gull Britannia (roads): granite setts, as the ground's painted setts (paint.ts settsC times the terrain's colour).
          #define SETT_C vec3(0.122, 0.117, 0.11)
          // Gull Britannia (streets): the kerb's granite top, painted on the pavement's first strip (m; KERB_TOP_M).
          #define KERB_TOP ${KERB_TOP_M.toFixed(2)}
          // A line of half-width hw at c across x, anti-aliased: thinner than a pixel, it fades to its coverage
          // rather than breaking into speckles.
          float aaLine(float x, float c, float hw) {
            float fw = max(fwidth(x), 1e-4);
            float w = max(hw, fw);
            return (1.0 - smoothstep(w - fw, w + fw, abs(x - c))) * (hw / w);
          }`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float rPolish = 0.0;
          // Gull Britannia: (paving; O-118) the lie of the road under the eye, as the terrain's shader has it: a slope east and north (the
          // detail's), one along and across the street (rSV: setts, flags, the kerb), how high in its pattern this place stands,
          // standing water, and how much of the sky it sees.
          vec2 gSlope = vec2(0.0);
          vec2 rSV = vec2(0.0);
          float gHigh = 0.5;
          float gPool = 0.0;
          float gContact = 1.0;
          float gPaved = 1.0;
          float gWallD = 4.0;
          float onTarEdge = 0.0;
          vec4 pathOn = vec4(1.0); // Gull Britannia: (proof) how far out of each painted ground a path's fragment lies (m: tar, setts, flags, loose), negative on it
          vec2 gAt = vec2(vRoadWorld.x, -vRoadWorld.z);
          vec2 gDx = dFdx(gAt);
          vec2 gDy = dFdy(gAt);
          float gNear = ${detailNear('length(vViewPosition)')};
          {
            vec2 cuv = (gAt - uGroundBox.xy) / max(uGroundBox.zw, vec2(1.0));
            if (uGroundBox.z > 0.0 && cuv.x > 0.0 && cuv.y > 0.0 && cuv.x < 1.0 && cuv.y < 1.0) {
              gWallD = texture2D(uCourse, cuv).b * (255.0 / 32.0) - 4.0;
              gContact = gSkySeen(gWallD) * gParked(gAt);
              if (abs(vKind.x - 4.5) < 1.0) pathOn = texture2D(uGround, cuv) * (255.0 / 32.0) - 4.0;
            }
          }
          {
            float kind = floor(vKind.x + 0.5);
            float s = vRoad.x;
            float v = vRoad.y;
            float w = vRoad.z;
            vec2 xz = vRoadWorld.xz;
            // Gull Britannia: (groundeye) open ground (KIND.open): the terrain's own gravel and grass, laid to the same
            // place, so that a lane across it has no edge.
            if (kind > 7.5) {
              float openH;
              float openD = length(vViewPosition);
              diffuseColor.rgb = openGround(vec2(xz.x, -xz.y), 1.0 - smoothstep(16.0, 26.0, openD), length(fwidth(xz)), vKind.y, openH);
              if (gNear > 0.0) {
                vec4 dl = ${readDetail('loose', 'gAt', 'gDx', 'gDy')};
                diffuseColor.rgb *= 1.0 + 0.7 * dl.w * gNear;
                gSlope = 0.7 * dl.xy;
                gHigh = dl.z;
              }
            } else if (kind < 0.5 || kind > 5.5) {
              // Rounded: interpolated, a constant 13 can arrive as 12.99999 and flip the bits pixel by pixel.
              float flags = floor(vKind.z + 0.5);
              float fine = 1.0 - smoothstep(0.02, 0.06, length(fwidth(xz)));
              // Gull Britannia (roads): a patch of newer or older tar, laid in rectangles by the council's gang; the
              // paint does not cross it. 0 off a patch.
              float pin = 0.0;
              float grainAt = 0.0;
              if (hasFlag(flags, 16.0)) {
                // Granite setts, about 0.22 by 0.13 m, in courses across the street, worn smooth; dark joints. Gull
                // Britannia (roads): the same stone and tone as the ground's painted setts (src/render/ground67/paint.ts)
                // they meet at the lane's edge.
                // Gull Britannia: (groundwork) hand-laid as the terrain's are: each course its own stone length and break, the joints
                // wavering, corners round, grit in the joints. Laid alike by the ruler they read as block paving.
                vec2 gw = vec2(v, s) + vec2(0.03, 0.02) * (vec2(rNoise(xz * 3.7), rNoise(xz * 3.7 + 5.0)) - 0.5);
                float gLen = 0.22 * (0.82 + 0.4 * rHash(vec2(floor(gw.y / 0.13), 3.0)));
                vec2 g = vec2(v / 0.22, gw.y / 0.13);
                float row = floor(g.y);
                float gx = gw.x / gLen + rHash(vec2(row, 9.0));
                vec2 f = fract(vec2(gx, g.y));
                float mppS = length(abs(gDx) + abs(gDy));
                vec2 gfw = vec2(fwidth(g.x), fwidth(g.y));
                float fineS = 1.0 - smoothstep(0.25, 0.6, max(gfw.x, gfw.y));
                // Gull Britannia: (paving) their lie and the wet in their joints are gone before a course is half a pixel: outlasting
                // that, wet setts under a low sun shone in rings.
                float lieK = 1.0 - smoothstep(0.1, 0.36, max(fwidth(g.y), fwidth(g.x)));
                vec2 se = 2.0 * f - 1.0;
                vec2 sEdge = smoothstep(vec2(0.86, 0.78) - 2.0 * gfw, vec2(0.95, 0.94) + gfw, abs(se));
                float joint = max(sEdge.x, sEdge.y);
                ${settShape('joint', 'se', 'vec2(gLen, 0.13)', 'mppS')}
                float tone = 0.78 + 0.36 * rHash(vec2(floor(gx), row));
                vec3 granite = SETT_C * mix(vec3(1.0), vec3(1.07, 1.0, 0.92), step(0.72, rHash(vec2(row, floor(gx)))));
                granite *= 0.9 + 0.2 * rNoise(xz * 0.6);
                diffuseColor.rgb = mix(granite * 0.93, mix(granite * tone, vec3(0.0665, 0.0617, 0.0528) * (0.86 + 0.28 * rHash(vec2(floor(gx), row) + 13.0)), ${SETT.grit} * joint), fineS);
                if (gNear > 0.0) {
                  // Gull Britannia: (paving) each sett's face, falling away at its edges, a little out of true with the next.
                  vec4 dg = ${readDetail('stone', 'gAt', 'gDx', 'gDy')};
                  vec2 sl = -${SETT.shoulder} * se * se * se / vec2(gLen, 0.13) + 0.075 * (vec2(rHash(vec2(floor(gx), row) + 5.0), rHash(vec2(floor(gx), row) + 6.0)) - 0.5);
                  rSV += sl.yx * lieK;
                  gSlope += 0.9 * dg.xy;
                  gHigh = dg.z * (1.0 - joint * lieK);
                  diffuseColor.rgb *= 1.0 + 1.5 * dg.w * gNear;
                }
              } else {
                // Gull Britannia (roads): tar and chippings of the 1960s, weathered grey (docs/1967/fabric.md: "older and
                // more patched than today, with exposed chippings"). Fine aggregate with a pale chip here and there
                // (faded out where smaller than a pixel), mottling at two scales, patches, a trench reinstated across
                // the road, and in each lane two polished wheel tracks either side of a dark strip of dripped oil.
                // Gull Britannia (streets): the aggregate as noise at three sizes, near to only (rNear: within 26 m), a pale
                // or rust-brown stone here and there; mottling at 1 m and 20 m; the crown, the road's middle paler and
                // the channel side darker with grime; cracks along the wheel tracks; each patch with a darker seam; the
                // trench's scar with its two seams. Every line fades to its mean by its own footprint.
                float rDist = length(vViewPosition);
                float rNear = 1.0 - smoothstep(16.0, 26.0, rDist);
                // Gull Britannia (streets): the tar's mid tier only within 80 m (ground67's MID_TO), fading from 50; beyond,
                // the plain tar as before. Derivatives first, outside the branch.
                float rMid = 1.0 - smoothstep(50.0, 80.0, rDist);
                float fwS = fwidth(s);
                float fwV = fwidth(v);
                float mppR = length(fwidth(xz));
                float grain = 0.0;
                float chip = 0.0;
                vec3 chipC = vec3(1.0);
                // The fine work only within reach (a branch: from the air none of it is paid for).
                if (rNear > 0.0) {
                  // Gull Britannia: (groundeye) a bed of chippings, each its own grey, one in some rust-brown (ground67/grain.ts),
                  // where a noise cut at its peaks left a few pale dashes on a smear.
                  // Gull Britannia: (paving) and now they stand: the detail's chippings, two readings for four hashes and a noise.
                  vec4 dt = ${readDetail('tar', 'gAt', 'gDx', 'gDy')};
                  chip = rNear * smoothstep(0.1, 0.2, dt.w);
                  grain = rNear * (3.4 * dt.w + 0.7 * (rNoise(xz * 4.7 + 1.3) - 0.5) * (1.0 - smoothstep(0.08, 0.22, mppR)));
                  gSlope += dt.xy;
                  gHigh = dt.z;
                  grainAt = grain;
                  chipC = vec3(1.22, 1.0, 0.82);
                }
                if (rMid > 0.0) {
                vec3 tar0 = diffuseColor.rgb;
                // Gull Britannia: (groundwork) two readings of the town's noise (ground67/tar.ts) for four worked by hand.
                vec4 ta = gTile(gAt, 37.0, 0.6 * mppR);
                vec4 tb = gTile(gAt.yx + 3.1, 9.7, 0.6 * mppR);
                float mottle = 0.55 * ta.r + 0.45 * tb.g - 0.5;
                float broad = ta.g - 0.5;
                // (review 9, Z-4) Held at the road's edge: on the Embankments' nose-in bays the tar runs on past it, and
                // the term fell below nothing there (a hard black strip under the parked cars).
                float crown = min(abs(v) / max(w, 0.5), 1.0);
                diffuseColor.rgb *= (1.0 + 0.36 * grain + 0.46 * mottle + 0.1 * broad) * (1.06 - 0.18 * crown * crown);
                diffuseColor.rgb *= mix(vec3(1.0), chipC, chip * 0.6);
                vec2 pq = vec2(s / 5.5, (v + 9.0) / 1.9);
                vec2 pc = floor(pq);
                vec2 pf = fract(pq);
                float ph = rHash(pc + 11.0);
                float px0 = 0.06 + 0.25 * rHash(pc + 1.0);
                float px1 = 0.94 - 0.25 * rHash(pc + 2.0);
                pin = step(0.8, ph) * step(px0, pf.x) * step(pf.x, px1) * step(0.08, pf.y) * step(pf.y, 0.92);
                diffuseColor.rgb *= mix(1.0, ph > 0.93 ? 1.14 : 0.76, pin);
                float pEdge = min(min(pf.x - px0, px1 - pf.x) * 5.5, min(pf.y - 0.08, 0.92 - pf.y) * 1.9);
                diffuseColor.rgb *= 1.0 - 0.45 * pin * (1.0 - smoothstep(0.0, 0.04 + max(fwS, fwV), pEdge)) * rNear;
                // Gull Britannia: (groundwork) the band of bitumen brushed round the cut, old stains, and the worst cracks run in with
                // bitumen on one run of tar in two.
                float cutB = pin * (1.0 - smoothstep(0.03, 0.05 + max(fwS, fwV), abs(pEdge + 0.05 * (tb.g - 0.5) - 0.03))) * 0.035 / (0.035 + 0.5 * max(fwS, fwV));
                float runB = (1.0 - pin) * step(0.5, rHash(vec2(floor(s / 47.0), 37.0))) * (1.0 - smoothstep(0.003, 0.008 + 0.3 * mppR, abs(ta.r - 0.52))) * 0.05 / (0.05 + mppR);
                diffuseColor.rgb *= 1.0 - 0.3 * smoothstep(0.9, 0.99, ta.b);
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.027), 0.75 * max(cutB, runB) * (1.0 - smoothstep(0.05, 0.3, mppR)));
                float tc = floor(s / 23.0);
                float tsd = abs(s - (tc + 0.5) * 23.0);
                float trench = step(0.86, rHash(vec2(tc, 4.0))) * (1.0 - smoothstep(0.4, 0.4 + fwS, tsd));
                diffuseColor.rgb *= 1.0 - 0.2 * trench - 0.3 * aaLine(tsd, 0.4, 0.025) * step(0.86, rHash(vec2(tc, 4.0))) * rNear;
                pin = max(pin, trench);
                float lane = abs(abs(v) - w * 0.5);
                float wide = step(1.6, w);
                float track = smoothstep(0.32, 0.0, abs(lane - 0.75)) * wide;
                float oil = smoothstep(0.32, 0.04, lane) * wide * (0.5 + 0.5 * rNoise(vec2(s * 0.6, v * 3.0)));
                diffuseColor.rgb *= (1.0 + 0.07 * track) * (1.0 - 0.16 * oil);
                if (rNear > 0.0) {
                  float crN = abs(rNoise(vec2(s * 0.45, v * 2.2) + 17.0) - 0.5);
                  float crW = 0.01 + 0.6 * (0.45 * fwS + 2.2 * fwV);
                  float crack = (1.0 - smoothstep(0.0, crW, crN)) * smoothstep(0.5, 0.7, rNoise(xz * 0.17 + 9.0)) * (1.0 - pin);
                  diffuseColor.rgb *= 1.0 - 0.4 * crack * fine * rNear;
                }
                // Polished wheel tracks, and water standing in the channel's low spots: darker, and glossy (rPolish).
                // Gull Britannia: (groundeye; W-15) the pool is damp, dark and dull: at a roughness of 0.2 it was a slab of blue
                // sky in the channel on a dry day.
                float pool = smoothstep(0.8, 0.86, rNoise(xz * 0.4 + 5.0)) * smoothstep(w - 1.0, w - 0.3, abs(v));
                diffuseColor.rgb *= 1.0 - 0.3 * pool;
                // Gull Britannia (ground7, X-15): not one even sheet. The road was surfaced half a width at a time and in
                // runs of some tens of metres, each run's tar its own age: a tone a run, a seam where two runs meet,
                // and a sealed joint a little off the middle where the two halves met (E). Drawing only.
                if (wide > 0.5) {
                  float run = floor((s + 19.0 * step(0.0, v)) / 47.0);
                  float runS = abs(s + 19.0 * step(0.0, v) - (run + 0.5) * 47.0);
                  diffuseColor.rgb *= 0.9 + 0.2 * rHash(vec2(run, 31.0 + step(0.0, v)));
                  diffuseColor.rgb *= 1.0 - 0.35 * aaLine(runS, 23.5, 0.03) * rNear;
                  diffuseColor.rgb *= 1.0 - 0.3 * aaLine(v, 0.32 + 0.04 * (rNoise(vec2(s * 0.3, 2.0)) - 0.5), 0.035) * (0.6 + 0.4 * rNoise(vec2(s * 0.8, 5.0)));
                }
                rPolish = (0.15 * track + 0.3 * pool) * rMid;
                // Gull Britannia: (paving) the tracks are worn smooth and the chippings pressed in, and a pool is level.
                gSlope *= 1.0 - 0.45 * track;
                if (gDrench > 0.0) {
                  // After rain: the terrain's own hollows, the channel, and a lane's two tracks hold water.
                  float dip = rNoise(gAt * 0.23 + 31.0) * 0.7;
                  if (dip > ${DIP_LEAST} - 0.07) {
                    dip += rNoise(gAt * 0.9 + 7.0) * 0.3;
                    ${wetFringe('dip', 'rNoise', 'gAt')}
                  }
                  float brim = ${WET_BRIM};
                  float runs = smoothstep(w - 0.7, w - 0.05, abs(v)) * smoothstep(0.42, 0.6, rNoise(vec2(s * 0.35, 3.0 + step(0.0, v))));
                  gPool = gDrench * rMid * max(max(pool, smoothstep(brim, brim + 0.06, dip + 0.07 * track)), 0.9 * runs);
                  gSlope *= 1.0 - min(1.0, 1.25 * gPool);
                }
                diffuseColor.rgb = mix(tar0, diffuseColor.rgb, rMid);
                pin *= step(0.5, rMid);
                }
              }
              // Gull Britannia: (paving) a road with no kerb frays into its verge: earth and washed grit over the tar's edge, by a hand or two; and
              // down the middle of a lane too narrow for two cars, the dirt and moss that no wheel wears off.
              if (kind < 0.5 && !hasFlag(flags, 8.0) && !hasFlag(flags, 16.0)) {
                float farE = 1.0 - smoothstep(50.0, 80.0, length(vViewPosition));
                float fray = w - abs(v) + (rNoise(gAt * 1.9 + 3.0) - 0.5) * 0.5 + (rNoise(gAt * 7.0) - 0.5) * 0.16;
                float earthK = (1.0 - smoothstep(0.06, 0.3, fray)) * farE;
                float midK = (1.0 - smoothstep(1.7, 2.1, w)) * smoothstep(0.32, 0.08, abs(v) + 0.3 * (rNoise(gAt * 2.3) - 0.5)) * smoothstep(0.35, 0.6, rNoise(gAt * 0.31 + 5.0)) * farE;
                vec3 earthC = mix(vec3(0.1, 0.078, 0.052), vec3(0.052, 0.06, 0.026), smoothstep(0.35, 0.65, rNoise(gAt * 3.1 + 7.0)));
                diffuseColor.rgb = mix(diffuseColor.rgb, earthC * (1.0 + 0.5 * grainAt), max(earthK * 0.9, midK * 0.6));
              }
              // Markings, worn, clear of junctions; none where a patch was laid over them. Gull Britannia (roads): the
              // centre line is 100 mm, about 3 m of line to 6 m of gap (docs/1967/fabric.md), worn patchy.
              float m = vKind.y * (1.0 - pin);
              // (groundwork) How worn, only where there is paint: down the middle, at the kerb's line and on the bays.
              float wear = abs(v) < 0.4 || abs(v) > w - 0.7 || kind > 6.5 ? (0.45 + 0.55 * rNoise(xz * 2.3)) * (0.7 + 0.3 * rNoise(xz * 0.4 + 7.0)) : 0.0;
              vec3 white = vec3(0.7, 0.7, 0.66);
              // Gull Britannia (ground7, X-15): the centre line as a council's paint of 1967 that has seen two winters: a
              // dirty cream, flaking along its length, a dash in three nearly gone, the brush's edge wavering. (It read as
              // today's crisp white from a gull's height.) Drawing only.
              float dashN = floor(s / 9.0);
              vec3 cream = vec3(0.58, 0.56, 0.5);
              vec3 yellow = vec3(0.72, 0.56, 0.14);
              if (hasFlag(flags, 1.0) && kind < 0.5 && abs(v) < 0.4) {
                float cWear = wear * (0.35 + 0.65 * step(0.3, rHash(vec2(dashN, 13.0)))) * (1.0 - 0.7 * smoothstep(0.45, 0.7, rNoise(vec2(s * 2.1, v * 9.0) + 3.0)));
                float dash = aaLine(v + 0.025 * (rNoise(vec2(s * 1.3, 1.0)) - 0.5), 0.0, 0.05) * step(fract(s / 9.0), 0.31 + 0.05 * rHash(vec2(dashN, 3.0)));
                diffuseColor.rgb = mix(diffuseColor.rgb, cream, dash * m * cWear * 0.85);
              }
              // A single yellow line at the kerb.
              if (hasFlag(flags, 4.0) && kind < 0.5) {
                float yl = aaLine(abs(v), w - 0.36, 0.04);
                diffuseColor.rgb = mix(diffuseColor.rgb, yellow, yl * m * wear);
              }
              // A gutter: in the towns a channel of two setts along the kerb (E: "gutters of setts on the older
              // streets", docs/1967/fabric.md), with a cast-iron gully grating every 24 m or so on each side.
              if (hasFlag(flags, 8.0) && kind < 6.5) {
                float outer = step(w - 0.15, abs(v));
                float ch = smoothstep(w - 0.33, w - 0.3, abs(v));
                float cj = max(smoothstep(0.86, 0.96, fract(s / 0.2 + 0.5 * outer)), 1.0 - smoothstep(0.004, 0.02, abs(abs(v) - (w - 0.15))));
                float cFine = 1.0 - smoothstep(0.2, 0.5, fwidth(s / 0.2));
                vec3 chan = SETT_C * 0.9 * (0.85 + 0.3 * rHash(vec2(floor(s / 0.2), outer))) * (1.0 - 0.45 * cj * cFine);
                diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 0.82, chan, cFine * 0.8 + 0.2), ch);
                float gs = mod(s + 12.0 * step(0.0, v), 24.0);
                float inG = step(gs, 0.7) * step(w - 0.45, abs(v)) * step(abs(v), w - 0.06) * step(kind, 0.5);
                float bars = 0.55 + 0.45 * step(0.5, fract((abs(v) - w) / 0.065));
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.034, 0.033) * mix(0.8, bars, fine), inG * vKind.y);
              }
              // Manhole covers in the town streets: round cast iron, 0.6 m, not on every stretch.
              if (hasFlag(flags, 32.0) && w > 1.5 && kind < 0.5) {
                float cell = floor(s / 31.0);
                float cs = cell * 31.0 + 9.0 + 12.0 * rHash(vec2(cell, 5.0));
                float cvv = (rHash(vec2(cell, 7.0)) - 0.5) * (w - 1.0);
                float d = length(vec2(s - cs, v - cvv));
                float there = step(0.45, rHash(vec2(cell, 9.0)));
                float cover = 1.0 - smoothstep(0.3, 0.33, d);
                float rim = smoothstep(0.24, 0.27, d) * cover;
                float tread = 0.8 + 0.2 * step(0.5, fract((s + v) * 9.0)) * fine;
                diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.05, 0.049, 0.047) * tread, vec3(0.09, 0.087, 0.083), rim), cover * there);
              }
              // Gull Britannia (roads): a zebra crossing of 1967: white bars 0.6 m wide across the carriageway, the
              // tar between, worn; a line of metal studs along each side; no zigzags (from 1971).
              if (kind > 5.5 && kind < 6.5) {
                float bar = smoothstep(0.03, 0.0, abs(fract(v / 1.2 + 0.25) - 0.5) - 0.25);
                float edges = 1.0 - smoothstep(1.32, 1.38, abs(s));
                float zw = 0.6 + 0.4 * rNoise(xz * 2.0);
                diffuseColor.rgb = mix(diffuseColor.rgb, white * 1.05, bar * edges * zw * step(abs(v), w - 0.35));
                vec2 sd = vec2(abs(s) - 1.44, (fract(v / 0.75) - 0.5) * 0.75);
                float stud = (1.0 - smoothstep(0.045, 0.06, length(sd))) * step(abs(v), w - 0.3);
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.31, 0.29), stud);
              }
              // Gull Britannia: a parking apron: bays 2.7 m wide in worn white paint, from the cars' tails 3.5 m from
              // the road's middle to their noses at 7.7 m (src/render/period/street.ts, riverBays). An assumption: no
              // dated photograph of the Embankment's bays was found; white bay lines were ordinary by 1967.
              if (kind > 6.5) {
                float bd = abs(fract(s / 2.7) - 0.5) * 2.7;
                float bay = aaLine(bd, 0.0, 0.05) * step(3.5, abs(v)) * step(abs(v), 7.7);
                diffuseColor.rgb = mix(diffuseColor.rgb, white, bay * 0.75 * wear * (1.0 - pin));
              }
            } else if (kind < 1.5) {
              // Granite kerb stones, 0.9 to 1.2 m long. Gull Britannia (streets): speckled grey granite, each stone its
              // own tone, the joints thin and dark.
              float ks = s / ${KERB_STONE_M.toFixed(2)} + 0.3 * rHash(vec2(floor(s / ${KERB_STONE_M.toFixed(2)}), 5.0));
              float kfw = fwidth(ks);
              diffuseColor.rgb *= (0.9 + 0.14 * rHash(vec2(floor(ks), 3.0))) * (0.92 + 0.16 * rNoise(xz * 23.0) * (1.0 - smoothstep(0.02, 0.05, kfw)));
              diffuseColor.rgb *= 1.0 - 0.5 * aaLine(abs(fract(ks + 0.5) - 0.5), 0.0, 0.008);
              // Gull Britannia: (paving) the granite's speckle, laid on the face as it stands; the channel's dirt splashed up its foot is
              // left to the contact's dark.
              vec2 kp = vec2(s, vRoadWorld.y);
              vec2 kpx = dFdx(kp);
              vec2 kpy = dFdy(kp);
              if (gNear > 0.0) {
                diffuseColor.rgb *= 1.0 + 1.3 * gNear * ${readDetail('stone', 'kp', 'kpx', 'kpy')}.w;
              }
              gContact *= 0.8;
            } else if (kind < 2.5) {
              // Concrete paving flags in staggered courses, thin joints; here and there a flag replaced by a patch of
              // tarmac. Gull Britannia (roads): 2 by 3 ft (0.6 by 0.9 m; docs/1967/fabric.md), the long side along the
              // kerb; the joints and each flag's tone fade to their means well before a pixel, so a pavement seen from
              // the air is an even grey, not a shimmer.
              // Gull Britannia (streets): the first 0.3 m from the road is the kerb's granite top (docs/1967/fabric.md:
              // 0.3 m wide granite, 0.9 to 1.2 m stones), speckled and jointed; the flags start behind it. Each joint
              // fades by its own footprint, so the joints along the pavement still show when those across it have gone.
              // Coal-hole plates by the house side and an odd rectangular cover. vKind.y is the pavement's width here.
              float off = abs(v) - w;
              float pw = max(vKind.y, 0.9);
              float rNearP = 1.0 - smoothstep(16.0, 26.0, length(vViewPosition));
              vec2 g = vec2(s / 0.9, (off - KERB_TOP) / 0.6);
              float row = floor(g.y);
              g.x += 0.5 * mod(row, 2.0);
              vec2 gfw = vec2(fwidth(g.x), fwidth(g.y));
              float fineP = 1.0 - smoothstep(0.1, 0.3, min(gfw.x, gfw.y));
              float jx = aaLine(abs(fract(g.x + 0.5) - 0.5), 0.0, 0.012) * (1.0 - smoothstep(0.15, 0.35, gfw.x));
              float jy = aaLine(abs(fract(g.y + 0.5) - 0.5), 0.0, 0.018) * (1.0 - smoothstep(0.15, 0.35, gfw.y));
              float joint = max(jx, jy);
              float h = rHash(floor(g) + vec2(7.0, 3.0));
              diffuseColor.rgb *= (0.9 + 0.16 * mix(0.5, h, fineP)) * (1.0 - 0.4 * joint) * (0.9 + 0.2 * rNoise(xz * 0.5));
              diffuseColor.rgb *= 1.0 + 0.12 * (rNoise(xz * 9.0) - 0.5) * fineP * rNearP;
              // Gull Britannia: the tarmac patch is weathered grey with its aggregate showing, and sits inside the flag's
              // joints. As dark as the carriageway and hard-edged, it read as a hole in the pavement or a stray shadow.
              float tarFlag = step(0.975, h) * fineP * (1.0 - joint);
              vec3 tarGrey = vec3(0.135, 0.132, 0.125) * (0.9 + 0.2 * rNoise(xz * 22.0));
              diffuseColor.rgb = mix(diffuseColor.rgb, tarGrey, tarFlag);
              // A crack across an odd flag.
              float fcr = abs(rNoise(vec2(s * 2.0, off * 3.0) + floor(g) * 3.0) - 0.5);
              diffuseColor.rgb *= 1.0 - 0.35 * step(0.92, rHash(floor(g) + 13.0)) * (1.0 - smoothstep(0.0, 0.012 + fwidth(fcr), fcr)) * fineP * rNearP;
              // Gull Britannia: (groundeye) near to, a flag's own sand and grit, a stain or two and its worn arrises; paler down
              // the walked line, grimed toward the channel and along the house's foot, where weed stands in the joint.
              float faceP = 0.0;
              if (rNearP > 0.0) {
                float pm = length(fwidth(xz));
                float pf1 = rNearP * (1.0 - smoothstep(0.05, 0.2, pm));
                // Gull Britannia: (paving) its grain stands, its arrises are worn round, and no two flags lie quite in one plane.
                vec4 df = ${readDetail('stone', 'gAt', 'gDx', 'gDy')};
                faceP = df.w * rNearP;
                diffuseColor.rgb *= 1.0 + (0.9 * df.w + 0.2 * (rNoise(xz * 5.1 + floor(g) * 0.7) - 0.5)) * pf1;
                vec2 fe = vec2(fract(g.x + 0.5) - 0.5, fract(g.y + 0.5) - 0.5);
                vec2 fs = 0.3 * sign(fe) * (1.0 - smoothstep(vec2(0.01, 0.015), vec2(0.03, 0.045), abs(fe))) * (1.0 - smoothstep(vec2(0.03), vec2(0.09), gfw));
                fs += 0.028 * (vec2(h, rHash(floor(g) + 8.0)) - 0.5) * fineP;
                float onFlag = step(KERB_TOP, off);
                rSV += vec2(fs.x * onFlag, (fs.y * onFlag + 0.55 * smoothstep(0.045, 0.0, off)) * sign(v));
                gSlope += 0.7 * df.xy;
                gHigh = df.z * (1.0 - joint);
                diffuseColor.rgb *= 1.0 - 0.14 * max(aaLine(abs(fract(g.x + 0.5) - 0.5), 0.0, 0.035), aaLine(abs(fract(g.y + 0.5) - 0.5), 0.0, 0.05)) * pf1;
              }
              float walked = off / pw;
              diffuseColor.rgb *= 1.0 + 0.07 * smoothstep(0.3, 0.5, walked) * smoothstep(0.85, 0.65, walked);
              if (gWallD < 3.9) {
                float wallD = gWallD;
                diffuseColor.rgb *= 1.0 - 0.16 * smoothstep(0.7, 0.1, wallD);
                float footW = smoothstep(0.34, 0.02, wallD + 0.16 * (rNoise(xz * 4.3 + 2.0) - 0.5)) * smoothstep(0.42, 0.6, rNoise(xz * 0.7 + 23.0)) * rNearP;
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.043, 0.057, 0.022) * (0.7 + 0.6 * rNoise(xz * 9.0)), footW * 0.75);
              }
              // The kerb's top: granite, a little darker at its arris, a joint where the flags begin.
              float kt = 1.0 - smoothstep(KERB_TOP - fwidth(off), KERB_TOP, off);
              float ks = s / ${KERB_STONE_M.toFixed(2)} + 0.3 * rHash(vec2(floor(s / ${KERB_STONE_M.toFixed(2)}), 5.0));
              vec3 granite = vec3(0.3, 0.295, 0.28) * (0.88 + 0.16 * rHash(vec2(floor(ks), 3.0))) * (1.0 + 0.16 * (rNoise(xz * 23.0) - 0.5) * (1.0 - smoothstep(0.02, 0.05, fwidth(ks))) * rNearP);
              granite *= 1.0 - 0.5 * aaLine(abs(fract(ks + 0.5) - 0.5), 0.0, 0.008);
              granite *= (1.0 - 0.12 * smoothstep(0.08, 0.0, off)) * (1.0 + 1.3 * faceP); // Gull Britannia: (paving) its own speckle
              diffuseColor.rgb = mix(diffuseColor.rgb, granite, kt);
              diffuseColor.rgb *= 1.0 - 0.5 * aaLine(off, KERB_TOP, 0.008) * (1.0 - smoothstep(0.02, 0.06, fwidth(off)));
              // Coal-hole plates, 0.35 m round cast iron, 0.4 m from the house; and now and then a rectangular cover.
              float cs = floor(s / 6.3);
              float cc = (cs + 0.3 + 0.4 * rHash(vec2(cs, 21.0))) * 6.3;
              float cd = length(vec2(s - cc, off - (pw - 0.42)));
              float coal = step(0.62, rHash(vec2(cs, 23.0 + step(0.0, v)))) * step(1.3, pw) * (1.0 - smoothstep(0.17, 0.17 + fwidth(cd), cd));
              float crim = smoothstep(0.13, 0.15, cd);
              vec3 iron = vec3(0.05, 0.048, 0.045) * mix(0.85 + 0.25 * step(0.5, fract((s + off) * 14.0)) * rNearP, 1.5, crim);
              diffuseColor.rgb = mix(diffuseColor.rgb, iron, coal);
              float ms = floor(s / 37.0);
              vec2 md = abs(vec2(s - (ms + 0.5) * 37.0, off - KERB_TOP - 0.6 * (1.0 + floor(rHash(vec2(ms, 2.0)) * max(pw / 0.6 - 2.5, 0.0)))));
              float mc = step(0.6, rHash(vec2(ms, 25.0 + step(0.0, v)))) * step(md.x, 0.3) * step(md.y, 0.225);
              float mframe = max(step(0.26, md.x), step(0.185, md.y));
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.058, 0.055) * mix(0.8 + 0.3 * step(0.5, fract(s * 8.0)) * rNearP, 1.6, mframe), mc);
            } else if (kind < 3.5) {
              // An earth and grass bank.
              diffuseColor.rgb *= 0.85 + 0.3 * rNoise(xz * 1.3);
              gPaved = 0.0;
              if (gNear > 0.0) {
                vec4 db = ${readDetail('turf', 'gAt', 'gDx', 'gDy')};
                diffuseColor.rgb *= 1.0 + 1.7 * db.w * gNear;
                gSlope = 0.9 * db.xy;
              }
            } else if (kind < 4.5) {
              // A path: gravel or paving, worn lighter down the middle.
              // Gull Britannia: grit as smooth noise, not 7 cm squares that show as blocks near to (agent ground).
              diffuseColor.rgb *= (0.9 + 0.2 * (rNoise(xz * 17.0) * 0.6 + rNoise(xz * 5.0) * 0.4 - 0.5)) * (1.0 + 0.1 * smoothstep(w, 0.0, abs(v)));
              if (gNear > 0.0) {
                // Gull Britannia: (paving) its gravel, trodden flat down the middle and loose at its sides.
                vec4 dp = ${readDetail('loose', 'gAt', 'gDx', 'gDy')};
                float trod = smoothstep(w, 0.25 * w, abs(v));
                diffuseColor.rgb *= 1.0 + (1.3 - 0.7 * trod) * dp.w * gNear;
                gSlope = (0.75 - 0.4 * trod) * dp.xy;
                gHigh = dp.z;
              }
              // Gull Britannia: (proof) across open tar it is the tar, trodden: the terrain's own (ground67/paint.ts, to the same place, so
              // there is no edge), a shade paler where feet go. Today's map draws a way across every open quay, and laid in pale paving
              // it lay on the Embankment as a ruled zigzag. Elsewhere it ends ragged in the turf or the earth beside it.
              float pd = length(vViewPosition);
              float farP = 1.0 - smoothstep(50.0, 80.0, pd);
              float onTar = smoothstep(0.1, -0.1, pathOn.r);
              if (onTar < 1.0 && min(pathOn.g, pathOn.b) > 0.3) {
                float frayP = w - abs(v) + ((rNoise(gAt * 1.9 + 3.0) - 0.5) * 0.4 + (rNoise(gAt * 7.0) - 0.5) * 0.2) * farP;
                vec3 vergeC = mix(vec3(0.1, 0.082, 0.056), vec3(0.052, 0.066, 0.026), smoothstep(0.3, 0.6, rNoise(gAt * 3.1 + 7.0)));
                diffuseColor.rgb = mix(diffuseColor.rgb, vergeC, 0.85 * (1.0 - onTar) * (1.0 - smoothstep(0.02, 0.24, frayP)) * farP);
              }
              if (onTar > 0.0) {
                float mppP = length(abs(gDx) + abs(gDy));
                vec3 tarP = 0.254 * vec3(0.355, 0.335, 0.307);
// Gull Britannia: (groundwork) by the terrain's own function, with its own courses (ground67/tar.ts).
                vec4 cfP = texture2D(uCourse, (gAt - uGroundBox.xy) / max(uGroundBox.zw, vec2(1.0)));
                float thP = 0.25 * atan(cfP.g * 2.0 - 1.0, cfP.r * 2.0 - 1.0);
                thP = floor(thP / ${COURSE_PANEL.toFixed(5)} + 0.5) * ${COURSE_PANEL.toFixed(5)} + step(0.5, cfP.a) * 1.5707963;
                vec2 cuP = vec2(cos(thP), sin(thP));
                vec2 cvP = vec2(-cuP.y, cuP.x);
                vec2 qfP = max(vec2(abs(dot(gDx, cuP)) + abs(dot(gDy, cuP)), abs(dot(gDx, cvP)) + abs(dot(gDy, cvP))), vec2(1e-4));
                float nearP = 1.0 - smoothstep(16.0, 26.0, pd);
                vec3 lieP;
                vec3 tar1 = tarP * openTar(gAt, vec2(dot(gAt, cuP), dot(gAt, cvP)), qfP, mppP, nearP, -pathOn.r, lieP);
                if (nearP > 0.0) {
                  vec4 dt = ${readDetail('tar', 'gAt', 'gDx', 'gDy')};
                  tar1 *= 1.0 + 1.5 * dt.w * nearP * (0.4 + 0.6 * lieP.y);
                  gSlope = mix(gSlope, dt.xy * lieP.y, onTar);
                  gHigh = mix(gHigh, dt.z, onTar);
                }
                float feet = smoothstep(0.95, 0.2, abs(v) / w + 0.5 * (rNoise(gAt * 0.7 + 11.0) - 0.5));
                diffuseColor.rgb = mix(diffuseColor.rgb, mix(tarP, tar1, farP) * (1.0 + 0.12 * feet), onTar);
              }
            } else {
              // A stone retaining wall. Gull Britannia: (ground11, C-17) the squared rubble of the wall under Fore Street
              // (KIT_FACE.block, ./landmarks.ts) in place of one grey block 0.7 by 0.28 m over and over. The courses run
              // along the road, and across it on an end, which had one stone's width smeared down it
              // and read as a sheet of corrugated iron. Along the road the distance along it serves, so that a bend's
              // facets do not break the courses.
              float across = step(fwidth(s) * 3.0, length(fwidth(xz)));
              vec2 wp = vec2(mix(s, v, across), vRoadWorld.y);
              vec2 wfw = max(vec2(max(fwidth(s), length(fwidth(xz))), fwidth(vRoadWorld.y)), vec2(1e-4));
              float wh;
              vec3 wbase = diffuseColor.rgb * 0.8;
              diffuseColor.rgb = rubbleWall(wp / 2.2, wfw / 2.2, wbase, wh);
              // The coping along its head (vKind.y: how far under it, m), and damp and moss at the foot of a high one.
              float cw = fwidth(vKind.y);
              float cop = 1.0 - smoothstep(0.2 - cw, 0.2 + cw, vKind.y);
              float cj = aaLine(fract(wp.x / 0.9), 0.5, 0.008);
              vec3 copC = wbase * vec3(1.45, 1.43, 1.38) * (0.9 + 0.2 * rHash(vec2(floor(wp.x / 0.9 + 0.5), 4.0))) * (1.0 - 0.35 * cj);
              copC *= 1.0 - 0.45 * smoothstep(0.15, 0.2, vKind.y);
              diffuseColor.rgb = mix(diffuseColor.rgb, copC, cop);
              gContact = 1.0;
              gPaved = 0.0;
            }
            // Gull Britannia: (proof) the few centimetres of face at a path's edge on open tar are the tar too, and lit as it is.
            if (kind > 4.5 && kind < 5.5 && vKind.y < 0.15 && pathOn.r < -0.3) {
              diffuseColor.rgb = 0.254 * vec3(0.355, 0.335, 0.307);
              onTarEdge = 1.0;
              gPaved = 1.0;
            }
            // Gull Britannia: (paving) under the kerb's face the channel sees less of the sky; wet, all of it is darker.
            if (kind < 0.5 && hasFlag(floor(vKind.z + 0.5), 8.0)) gContact *= 1.0 - 0.4 * exp(min(abs(v) - w, 0.0) * 8.0); // (the mesh runs on past the kerb in places: no more than whole there)
            diffuseColor.rgb *= 1.0 - gDrench * gPaved * (0.36 + 0.16 * (1.0 - gHigh));
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          // Gull Britannia (streets): polished tar and standing water catch the lamps at night.
          roughnessFactor = mix(roughnessFactor, 0.6, rPolish);
          ${WET_GROUND}`,
        )
        // Gull Britannia: (paving) the lie of it on the normal, and the dark by a wall on the sky's light.
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          if (onTarEdge > 0.5) normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          if (gNear > 0.0) {
            normal = gTilt(normal, gSlope * gNear * ${WET_LEVELS});
            normal = gTiltBy(normal, gNear * vec2(dot(rSV, dFdx(vRoad.xy)), dot(rSV, dFdy(vRoad.xy))));
          }`,
        )
        .replace('#include <aomap_fragment>', CONTACT_AO);
    };
    const group = new THREE.Group();
    group.name = 'roads';
    if (raisedBuf.idx.length) tiles.set(RAISED_ROAD, raisedBuf);
    for (const [name, t] of tiles) {
      if (!t.idx.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(t.col, 3));
      geo.setAttribute('aRoad', new THREE.Float32BufferAttribute(t.road, 3));
      geo.setAttribute('aKind', new THREE.Float32BufferAttribute(t.kind, 3));
      geo.setIndex(t.idx);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = name === RAISED_ROAD ? RAISED_ROAD : 'roads-tile';
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}
