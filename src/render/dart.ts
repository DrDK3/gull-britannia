import { buildBayardsCoveFort, fortLightAt, layFortYard } from './bayards';
// handoff: (landmarks) the 1967 landmarks and their lettering (docs/1967/landmarks.md).
import { buildPlotWalls } from './landmarks67/plotWalls'; // Gull Britannia: (plots12)
import { MODELLED_67, buildLandmarks67 } from './landmarks67';
import type { TerraceHouse } from './landmarks67/inns'; // Gull Britannia: (the lead, O-84)
import { withKingswearHall } from './landmarks67/kingswearHall'; // Gull Britannia: (hall)
import { buildOldBattery } from './landmarks67/passages'; // Gull Britannia: (passages)
import { OLD_BATTERY_ID } from '../gull/game/passages'; // Gull Britannia: (passages)
import { cutBehindHouses, roadPoints, withoutShelves } from './layout67/hillCut';
import { HILL_LIFT, groupLifts, offTheGrid } from './layout67/hillLift'; // Gull Britannia: (platforms, D134)
import { layForeshore } from './layout67/foreshore'; // Gull Britannia: (waterside)
import { laySavioursApron } from './layout67/savioursApron'; // Gull Britannia: (ground11, C-11)
import { layPetroxYard, withoutPetroxYard } from './layout67/petroxYard'; // Gull Britannia: (castleway) St Petrox's yard
import { housesToCut } from './layout67/hillCutSkips';
import { buildLayout67 } from './layout67'; // handoff: (layout)
import { nearRails, RAIL_TREES_M } from './layout67/kingswearTrack'; // Gull Britannia: (the lead, O-18) no trees on the rails
import { collegeDetails, collegeGlazing } from './landmarks67/college'; // Gull Britannia: (the lead, O-22)
import { buildWalkShops } from './landmarks67/butterwalk'; // Gull Britannia: (houses2)
import { ccw as counterClockwise } from './landmarks67/front'; // Gull Britannia: (houses2)
import { BUILDINGS_1967, COLLEGE, LEADED_GABLES, SLATED_BLOCKS, inKingswear, kingswearParts, onKingswearHill, treelessAt } from './layout67/plan'; // handoff: (layout); Gull Britannia (kingswear4): inKingswear; (kingswear5) kingswearParts
import { SANDQUAY_BUILDINGS } from './sandquay67/plan'; // Gull Britannia: (terraces) never split
import { acrossCut, planTerrace, roofAt, type House, type Terrace } from './fabric/terrace'; // Gull Britannia: (terraces) E-25
import { ROOF_SLOGAN, WALL_ANCHORS } from './dressing/plan'; // Gull Britannia: (terraces) outlines the dressing hangs things on stay whole
import { nossSpanBoxes } from './sandquay67/plan'; // Gull Britannia: (noss2)
import { buildSandquay67 } from './sandquay67'; // Gull Britannia: (sandquay)
import { buildBatteries, practiceLaunchers, updateBatteries, type PracticeDrawn } from './battery'; // Gull Britannia: (battery) the garrison's missile batteries
import { insideBatteryWire } from '../gull/game/battery'; // Gull Britannia: (battery) nobody walks inside the wire
import { NOSS_HALL_AT, buildNossLettering } from './noss';
import { ROYAL_CASTLE_AT, buildRoyalCastleLettering } from './royalCastle';
import { buildFrontSign } from './signs';
import { buildStation } from './station';
import { Boatfloat } from './boatfloat';
import { hasBoatFloat, layBoatFloat, levelBoatFloat, squareBoatFloatCorners } from './boatfloatPlan'; // Gull Britannia: (the lead) the Boat Float's plan of 1967
import * as THREE from 'three';
import type { DartGeo } from '../sim/geo/dart';
import type { NE } from '../sim/boat/forces';
import { mooringSwingDeg } from '../sim/race/anchored';
import { mooringTrot, trotBuoys } from '../sim/env/trots'; // Gull Britannia (agent afloat2): a harbour mooring may swing
import type { DartFeatures, ManifestFull } from '../app/geoLoader';
import { ferryStates } from '../app/ferrySchedule';
import { FIXED_BOATS, berthOccupancy, type Berth } from '../sim/env/marinas';
import { BerthedFleet, type BoatSlot } from './berthed';
import { PONTOON, buildPontoons, type Pontoons } from './pontoons';
import { ClubBurgee, ClubEnsign } from './clubEnsign';
import { flagMotionReduced, trueWindAt, type WindAt } from './flagMotion'; // Gull Britannia: (battery) the radar stands still under reduced motion
import { ShipBuoysView } from './mosaique';
import { buoyLineMatrix, buoyLineMaterial, buoyWithLine, lineFast, STEM_HEAD, STEM_HEADS_67 } from './afloat/mooringLines'; // Gull Britannia: (craft) the moorings' lines
import { MOSAIQUE, SHIP_BUOYS, mooredBerth } from '../sim/env/shipBuoys';
import { buildIslets } from './islets';
import { DAYMARK, buildDaymark } from './daymark';
import { BayardsLightView, KingswearLightView } from './kingswearLight';
import { buildCoastRocks } from './coastRocks';
import { coastRockCover, coastRocks, openCoast } from '../sim/env/coastRocks';
import { BAYARDS_COVE_LIGHT, kingswearLightLocal, kingswearRockTop, lightLocal } from '../sim/env/shoreLights';
import { isletOutlines } from '../sim/env/islets';
import { DART_PROJECTION } from '../sim/geo/projection';
import { RailwayView } from './railway';
import { dartBerths, type RiverTraffic, type VesselState } from '../sim/env/traffic'; // Gull Britannia: (movers) VesselState
import { makeLabel } from './labels';
import { TrafficView, minehunterModel, navyTrainingBoatModel, shipOnFootprint } from './traffic';
// handoff: (afloat) the river's ferries and the vessels lying still in June 1967.
import { FERRIES_1967 } from './afloat/ferries1967';
import { Lying1967 } from './afloat/lying1967';
import { Additions67 } from './additions67'; // Gull Britannia: (enrich, O-98)
import { Woodland } from './trees';
import { waysOf } from './green/hedgebank'; // Gull Britannia: (fields)
import { greenGround } from './green/ground'; // Gull Britannia: what grows on the ground
import { buildDressing, type Dressing } from './dressing/build'; // Gull Britannia: the set-dressing of 1967
import { towerCloths } from './landmarks67/churchPosts'; // Gull Britannia: the towers' flags fly with the dressing's
import type { Piece } from './dressing/plan'; // Gull Britannia: (garrison) the dressing's pieces, for the bake's posts
import { notAShop } from './dressing/civic'; // Gull Britannia: no shopfront on the Guildhall, the inns, cottages
import { BUMP_GLSL, bumpBlock } from './bump';
import { StreetLife, TOWNS, type RoadsData } from './population';
import type { ClearArea } from './period/crowd'; // Gull Britannia (agent townsfolk)
import { MOORED_SHIPS, layEmbankmentAprons, standingHouses } from './period/street'; // Gull Britannia: the Embankments' parking aprons
import { quayMesh } from './quays';
import { NOSS_PATCH, nossMaskCells, nossPatch, nossTideGrey, type NossPatch } from './layout67/nossShore'; // Gull Britannia: (noss2)
import { fillBehindQuays, type QuayWall } from '../sim/env/quays';
import { RoadNetwork } from './roads';
import { layKingswearFormation } from './layout67/kingswearFormation'; // Gull Britannia (kingswear3)
import { railBedMask } from './layout67/railBed'; // Gull Britannia (ways)
import { buildRdycClub, buildRdycPines, buildRdycPontoonGear, rdycForeshore, rdycKeepOut, rdycPlatformAt, rdycTerraceAt, rdycYardKeepOut, type RdycClub } from './rdyc';
import { SHORE_SLIPS, cutShoreSlips, onBoathouseHard, onSlip, slipFall, wallsOpened } from './shoreSlips'; // Gull Britannia: (waterside)
import { buildRoyalDart, passengerPierAsDrawn, type RoyalDart } from './royalDart';
import { MASK_MARGIN_M } from './water';
import { RIVER_WALL_ODN, TIDAL_MIN_M, TIDE_ODN, atRiver, faceGround, faceProfile, fitBuilding, hash01, keepStoreys, lowStorey, onRiverWall, perched, rowsUnder, LOW_STOREY_LEAST, wallFace, wallInTide, type Surfaces } from './fabric/streetFit';
import { baysFor, doorBaysOn, rampDoorBayOn, runsOf, shopDoorBayOn } from './fabric/bays'; // Gull Britannia: (facades) windows on whole bays of each straight front
import { Rows, agreeFloors, type Floors, type RowEdge } from './fabric/rows'; // Gull Britannia: (facades) storey lines along a row
import { Shops, shopCode } from './fabric/shops'; // Gull Britannia: (shopfronts) no two neighbours alike
import { frontOf, tradeOf } from './fabric/trades67'; // Gull Britannia: (trades, O-104) what the record says a house was
import { TradeFronts, walkBoards } from './fabric/tradeFronts';
import { KEEPS_HEIGHT, STREET_HOUSES, StreetIndex, eavesOver, outlineCcw, raiseTo, ringAreaOf, type HouseBuilt, type Raised, type StreetLine } from './fabric/streets67'; // Gull Britannia: (storeys) the ordinary houses to their streets
import { FINISH, FLAG, SLATE_WALL, STONE, facadeFor, facadeMaterial, inShopStreets, paintOf, slateRoof, terraceFacadeFor } from './fabric/facade';
import { NO_PLAN, doorPlan, packPlan, planWall, unpackPlan } from './fabric/wallPlan'; // Gull Britannia: (houses)
import { RoofIndex, packSides, planSides, type BlankWall } from './fabric/sideWalls'; // Gull Britannia: (sides)
import { KIT_DOOR, OWN_WALLS } from './fabric/ownWalls'; // Gull Britannia: (walls12)
import { STREET_STEPS_M, WAY_IN_AREA, WAY_IN_STEPS_M, doorDrawn, doorLevel, wayIn, type WayInWall } from './fabric/wayIn'; // Gull Britannia: (walls12)
import { END, FLAT, ROOF, SHED_CLASSES, flatFrame, flatKind, inOldTown, inwardOf, roofEnds, roofKind, turns, type FlatFrame } from './fabric/roofs'; // Gull Britannia: (houses)
import { facesBearing, hungHouse, listedData, listedFacade, listedHouse, listedRowHouse } from './fabric/listed'; // Gull Britannia: (the lead) the listed houses as their entries describe them
import { hipSkeleton, innerCorner } from './fabric/hipSkeleton'; // Gull Britannia: (roofs12)
import { Roofscape } from './fabric/roofscape';
import { KEEP_ROOF, LISTED_WANT_STACK, LONG_RIDGE_M, beyondPlay, isHouseClass, noHearth, twoStacks } from './fabric/stacks'; // Gull Britannia: (roofs12)
import type { NearWall } from './fabric/nearPlan'; // Gull Britannia: (houses2)
import { ROW_UP_M, TOWNSTAL_E, levelRow } from './fabric/levelRows'; // Gull Britannia: (level12)
import { NearThings } from './fabric/nearThings';
import { CloseLevel } from './landmarks67/close'; // Gull Britannia: (fronts)
import { LAMP_GLASS } from './landmarks67/kingswearYard'; // Gull Britannia: (cinema)
import { KIT_NIGHT } from './landmarks67/surfaces'; // Gull Britannia: (fronts)
import { nearWorld } from './fabric/nearWorld';
import { bedBehindQuays, drawnGround, snapToWalls } from './fabric/groundFit'; // Gull Britannia: (surfaces) the ground drawn up to walls
import { drawGroundLast, tileLargeMeshes } from './tiles'; // Gull Britannia (agent budget)
import { loadStep } from './loadMarks'; // Gull Britannia: (loadtime)
import { castOnlyInto } from './shadowCull'; // Gull Britannia (the lead)
// Gull Britannia: the towns' open ground of 1967 (src/render/ground67/: quays, squares, forecourts, yards, slips).
import { slipMaterial } from './ground67/slips'; // Gull Britannia: (groundeye)
import { flushRails, GROUND_DAMP, GROUND_GRAIN, GROUND_HEAD, GROUND_PAINT, GROUND_UNIFORMS, startTownGround } from './ground67';
import { CONTACT_AO, WET_GROUND, WET_LEVELS } from './ground67/detail'; // Gull Britannia: (paving)
import { setShelves, SHELF_HEAD, SHELF_PAINT, SHELF_UNIFORMS } from './ground67/shelves';
import { QUAY_TAR_M } from './ground67/mask';
import { inRing, LAWNS } from './green/greenMask';
import { AUTO_BOXES, WHARF_RAILS } from './ground67/areas';
import { buildWarfleetBridge } from './landmarks67/warfleetBridge'; // Gull Britannia: (warfleet) the bridge of 1863
import { warfleetBridgePlan, type PlanBox } from './layout67/warfleetBridge';
import { makeChurchGround, setChurchGround } from './landmarks67/churches'; // Gull Britannia: (churches)
import { farGround } from './farGround'; // Gull Britannia: (ways)
import { Kit, NOSS, WIN, battlements, buildExtra, corniceBalustrade, insetRingAdaptive, landmarkFor, longAxisDeg, simplifyRing, type LandmarkSpec, type Look, notABuilding, overThePavement } from './landmarks';

/**
 * The River Dart scene, built from public/geo (see docs/GEODATA.md). Vertical frame: the water surface stays
 * at y = 0 (the boat, wake and waves are unchanged), so everything fixed to the land is drawn at
 * y = elevation(ODN) − water level: the `fixed` group moves down as the tide rises. Floating things
 * (pontoons, moorings, ferries, buoys) are in the `floating` group at the surface.
 */
const CHUNK = 64;
const FAR_LOD_M = 1400;
const SUBMERGED_ODN = -3.6; // chunks entirely below this never show (below the lowest tides)
const FIXED_DECK_ODN = 3.0; // E: deck level of fixed jetties and quays
const LABEL_RANGE_M = 1600;
// Gull Britannia: MOORED_SHIPS (OSM buildings that are moored ships, drawn as ships) now lives in ./period/street,
// with the list of standing houses the Embankments' aprons and the tests' town share.
/** Landmarks drawn by their own modules, not from the plain footprint. */
const MODELLED = new Set(['rdyc', 'bayards-fort', 'royal-dart-hotel', 'royal-dart-wing', 'dartmouth-station']);
// handoff: (landmarks) in 1967, src/render/landmarks67/ draws these (the Butterwalk, the bandstand, Kingswear's booking office).
const MODELLED_1967 = new Set(MODELLED_67);

export interface DartSceneInput {
  manifest: ManifestFull;
  geo: DartGeo;
  features?: DartFeatures;
  drape?: TexImageSource;
  /**
   * Gull Britannia: (the lead) the picture as it is drawn, where that differs from `drape`, which the plans read (the
   * woods, the gardens, the ground's mask): src/render/layout67/ground.ts grassedDrape.
   */
  drapeDrawn?: TexImageSource;
  /** Finer ground over the towns (4 m), drawn in place of the 8 m grid there. */
  town?: { spec: { cell: number; nx: number; ny: number; e0: number; n0: number }; values: Float32Array };
  /** Signed distance to tidal water (watermask.png): the water surface is drawn only near tidal water. */
  waterMask?: { spec: { cell: number; nx: number; ny: number; e0: number; n0: number }; image: TexImageSource };
  /** 'low' (a software renderer): detailed boats nearer the camera, sleepers only at the station. */
  detail?: 'high' | 'low';
  /** Roads and footways: their surfaces, and cars and people on them (illustrative). */
  roads?: RoadsData;
  /** The towns' quay walls (src/sim/env/quays.ts): drawn, and the ground behind them filled to their tops. */
  quays?: readonly QuayWall[];
  // Gull Britannia: '1967' leaves out the superyacht and the marina's lettering, and gives the streets period cars.
  era?: '1967';
  /**
   * Gull Britannia: (loadtime) told of each thing added to `fixed` or `floating` as the town is raised, so that the
   * graphics side can get ready for it meanwhile (src/gull/view/warm.ts). It must not keep it: a town-wide mesh is
   * cut into tiles at the end.
   */
  onPart?: (part: THREE.Object3D) => void;
}

/** Where the water surface may be drawn: a distance texture over a box (e0, n0, width, height in m). */
export interface WaterMask {
  texture: THREE.Texture;
  box: THREE.Vector4;
}

export interface DartUpdate {
  waterLevel: number;
  epochMs: number;
  /**
   * Gull Britannia: the sun's own clock, where a file's sun does not keep the scenery's (File 6 is flown through
   * sunset while its ferries and trains keep a slower time). Colours follow the sun: struck when it is seen to set.
   */
  sunEpochMs?: number;
  time: number;
  camera: THREE.Camera;
  stream: (n: number, e: number) => NE;
  windFromDir: number;
  /** True wind speed at the surface (m/s), for the flags and vanes. */
  windSpeed?: number;
  /**
   * The true wind at a point now, from the simulation's wind field (read only): each flag and vane reads the wind
   * where it is (flagMotion.ts). Without it, they all read `windFromDir` and `windSpeed`.
   */
  windAt?: WindAt;
  showLabels: boolean;
  /** The run's river traffic (ferries crabbing in its stream, Dart Marina boats); else ferries alone. */
  traffic?: RiverTraffic;
  /**
   * Where a moored boat lies now: the simulation's own pose (src/sim/race/anchored.ts), so the drawn boat is
   * the one the physics collides with. Without it (tests), boats lie head to the stream or `windFromDir`.
   */
  mooredPose?: (m: { n: number; e: number; l: number; swingDeg: number; area?: string }) => { n: number; e: number; heading: number } | undefined; // Gull Britannia: (solids) undefined: as without it
  // Gull Britannia: vessels a mission draws itself (by service name, e.g. File 5's Higher Ferry): left out here.
  hideVessels?: readonly string[];
  // Gull Britannia: (movers) the timetabled boats as the game has them now (src/gull/game/riverTraffic.ts), solid
  // where they are drawn; without it, from the timetable at epochMs as before.
  vessels?: VesselState[];
}


/** The towns' 4 m ground (bilinear, m ODN) at (e, n), or undefined outside it. */
function townGround(input: DartSceneInput, e: number, n: number): number | undefined {
  const town = input.town;
  if (!town) return undefined;
  const t = town.spec;
  const x = (e - t.e0) / t.cell - 0.5;
  const y = (n - t.n0) / t.cell - 0.5;
  if (!(x >= 0 && y >= 0 && x < t.nx - 1 && y < t.ny - 1)) return undefined;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const v = town.values;
  const k = j * t.nx + i;
  const h = (v[k]! * (1 - fx) + v[k + 1]! * fx) * (1 - fy) + (v[k + t.nx]! * (1 - fx) + v[k + t.nx + 1]! * fx) * fy;
  // In front of the club's sea wall the bed is drawn below the water (src/render/rdyc.ts).
  return rdycForeshore(e, n, h);
}

export class DartScene {
  readonly fixed = new THREE.Group();
  readonly floating = new THREE.Group();
  private boatfloat?: Boatfloat;
  readonly labels = new THREE.Group();
  /** Boats on the moorings, swinging or on trots (first), and in the marinas and on the pontoons (after). */
  private readonly boats?: BerthedFleet;
  private readonly berths: readonly Berth[] = [];
  private readonly buoys?: THREE.InstancedMesh;
  private readonly traffic = new TrafficView();
  /** handoff: (afloat) the vessels lying still in 1967 (src/render/afloat/lying1967.ts). */
  private lying?: Lying1967;
  private readonly markLights: { mesh: THREE.Mesh; period: number; flashes: number }[] = [];
  private lastMooringUpdate = -Infinity;
  private readonly features?: DartFeatures;
  private readonly buildingUniforms = { uNight: { value: 0 }, uNearEye: { value: new THREE.Vector4() } }; // Gull Britannia: (houses2) uNearEye: nearThings.ts
  /** Gull Britannia: (houses2) the ordinary houses' walls as built, and the small real things drawn about them near the camera. */
  nearWalls: NearWall[] = [];
  nearThings?: NearThings;
  /** Gull Britannia: (sides) the ordinary houses' blank side walls as built (src/render/fabric/sideWalls.ts), for the tests. */
  sideWalls: BlankWall[] = [];
  /** Gull Britannia: // handoff: (trifles) the houses' chimney stacks, to the tops of their pots: the few that smoke (src/gull/view/townAir.ts). */
  stackTops: { at: [number, number]; top: number }[] = [];
  /** Gull Britannia: (fronts) the landmarks' near level: what their builders draw for it, and what draws it (landmarks67/close.ts). */
  private closeKit?: Kit;
  frontsNear?: CloseLevel;
  /** For the tools' comparisons: the near level away. */
  frontsAway(away: boolean): void {
    if (this.frontsNear) this.frontsNear.away = away;
  }
  /** For the water surface (scene.ts): tidal water and its banks, so low ground inland stays dry. */
  readonly waterMask?: WaterMask;
  /** The same mask read back (signed distance to the tidal water, m, > 0 in it), where the browser could read it. */
  // Gull Britannia: public, so that the game's water is the picture's (World's `tidal`, src/gull/game/tideMask.ts).
  readonly maskDistance?: (e: number, n: number) => number;
  // Gull Britannia: public, so the game can make the trees solid.
  readonly woodland?: Woodland;
  // Gull Britannia: the 1967 roofscape, kept so that its aerials can follow the light.
  private roofscape?: Roofscape;
  private readonly railway?: RailwayView;
  private readonly street?: StreetLife;
  /** Gull Britannia: (cinema) where the lit shop windows are. */
  private shopLights?: { e: number; n: number; h: number; power: number }[];
  /**
   * Gull Britannia: (cinema) every light of the town that stands still, for what it lights (src/gull/view/lamplight.ts): the
   * Embankments' columns and the listed posts at their lanterns, the kiosks, Kingswear's platform lamps, the shops' windows.
   */
  lampsLit(): { e: number; n: number; h: number; power: number }[] {
    const out = [...(this.shopLights ?? [])];
    for (const f of this.street?.furnitureStanding() ?? []) {
      const lamp = f.id === 'column' ? [7.35, 95, 1.35] : f.id === 'lampFloat' ? [3.4, 26, 0] : f.id === 'lampBayard' ? [3.4, 24, 0] : f.id === 'k6' ? [2.0, 3, 0.75] : undefined;
      if (lamp) out.push({ e: f.e + Math.sin(f.yaw) * lamp[2]!, n: f.n + Math.cos(f.yaw) * lamp[2]!, h: f.foot + lamp[0]!, power: lamp[1]! });
    }
    // Gull Britannia: (goods) a platform lamp's 18 at 3.2 m; the yard's, twice as high, are as bright on the ground.
    for (const l of LAMP_GLASS) out.push({ e: l.e, n: l.n, h: l.y + 0.2, power: Math.round(18 * Math.max(1, (l.y - l.ground) / 3.2) ** 2) });
    return out;
  }
  /**
   * Gull Britannia: (solids) what lies afloat and does not move, as drawn, for its solid shape (src/gull/view/heightCapture.ts
   * gatherScenery): the moorings (each boat's place is worked out from her mooring), the boats in the berths taken, the
   * Boat Float's boats with the bed each takes the ground on, the vessels lying still and the moored ships.
   */
  get afloat(): {
    moorings: readonly DartFeatures['moorings'][number][];
    berths: readonly BoatSlot[];
    boatfloat: readonly { k: number; obj: THREE.Object3D; e: number; n: number; heading: number; bed: number }[];
    lying: readonly { name: string; obj: THREE.Object3D; e: number; n: number; heading: number; bed?: number }[];
    ships: readonly { obj: THREE.Object3D; e: number; n: number; heading: number }[];
  } {
    const off = this.features?.moorings.length ?? 0;
    return {
      moorings: this.features?.moorings ?? [],
      berths: (this.boats?.slotsNow ?? []).slice(off).filter((b) => b?.visible),
      boatfloat: this.boatfloat?.laid ?? [],
      lying: this.lying?.vessels ?? [],
      ships: this.ships,
    };
  }
  /** Gull Britannia: (solids) The moored ships and the channel marks, for their solids (heightCapture.ts gatherScenery). */
  private readonly ships: { obj: THREE.Object3D; e: number; n: number; heading: number }[] = [];
  /** Gull Britannia: (garrison) the set-dressing's pieces as placed, for the collision bake's posts (gatherPosts). */
  get dressingPieces(): readonly Piece[] {
    return this.dressing?.pieces ?? [];
  }

  /** handoff: (footing) The street's plan, read by the collision bake for its posts (src/gull/view/heightCapture.ts gatherPosts). */
  get streetLife(): StreetLife | undefined {
    return this.street;
  }
  /** Gull Britannia: (crew) what is drawn of one of the river's timetabled vessels now (src/render/traffic.ts). */
  drawnVessel(id: string): ReturnType<TrafficView['drawnVessel']> {
    return this.traffic.drawnVessel(id);
  }
  private pontoons?: Pontoons;
  private readonly ensigns: ClubEnsign[] = [];
  private readonly burgees: ClubBurgee[] = [];
  /** The main-stream ship buoys and the superyacht on them (src/render/mosaique.ts). */
  private shipBuoys?: ShipBuoysView;
  private dressing?: Dressing; // Gull Britannia: the set-dressing of 1967 (its flags fly with the wind)
  additions?: Additions67; // Gull Britannia: (enrich, O-98) (enrich3: the game tells it what has been taken and when it is)
  private batteries?: THREE.Group; // Gull Britannia: (battery) the missile batteries (the early-warning radar turns)

  /** Gull Britannia: (the lead, O-74) each battery's practice launcher as drawn, for the game to lay (src/gull/view/samView.ts). */
  get practiceLaunchers(): PracticeDrawn[] {
    return this.batteries ? practiceLaunchers(this.batteries) : [];
  }
  /** Gull Britannia: (shopfronts) the shops as built: trade, front, street fronts, door (tests/fabric/facadeAudit.ts). */
  shopsBuilt?: { num: number; trade: number; look: number; edges: [[number, number], [number, number]][]; door?: { edge: number; k: number }; /** (trades) what chance dealt it, where the record has said otherwise (./fabric/trades67.ts). */ dealt?: { trade: number; look: number } }[];
  /** Gull Britannia: (trades) the fronts of the record on houses that are no shop by rule, drawn on their walls only. */
  tradeFronts?: TradeFronts;
  /** Gull Britannia: (storeys) every house as built, with its street's line (src/render/fabric/streets67.ts), for the tests. */
  housesBuilt: HouseBuilt[] = [];
  /** Gull Britannia: (the lead, O-16) the numbers of the buildings drawn on a river wall (streetFit.ts, "at the tide"), for the tests. */
  tidalBuilt: number[] = [];
  /** Gull Britannia: (hollows) the houses given a door on a ramp: their number, their middle and the steps up to the door (m). For the tests. */
  rampDoors: { num: number; e: number; n: number; steps: number }[] = [];
  /** Gull Britannia: (walls12, H-8) the houses given a way in after the rest: the wall's edge and the bay (src/render/fabric/wayIn.ts). */
  waysIn: { num: number; edge: number; k: number }[] = [];
  /** Gull Britannia: (passages) the Old Battery's inside, drawn only near (src/render/landmarks67/passages.ts). */
  batteryInside?: THREE.Object3D;
  /** The Kingswear light (src/render/kingswearLight.ts), and the daylight (0 night … 1 day) its light follows. */
  private kingswearLight?: KingswearLightView;
  /** Bayard's Cove light (src/render/kingswearLight.ts). */
  private bayardsLight?: BayardsLightView;
  daylight = 1; // Gull Britannia: (interiors) read for the Old Battery's ports
  // Gull Britannia (agent water): what lies in the stream, read by the water for its wakes and stream marks.
  /** The vessels as drawn this frame (positions, headings, speeds). */
  vesselsNow: readonly ReturnType<typeof ferryStates>[number][] = [];
  /** The moorings (buoy positions and their boats' lengths). */
  get mooringSpots(): readonly { n: number; e: number; l: number }[] {
    return this.features?.moorings ?? [];
  }
  /** Gull Britannia (agent water2): the moored boats as drawn (centre, bow bearing, length), for the water's stream marks. */
  mooredNow: { n: number; e: number; heading: number; l: number }[] = [];
  /** Letters by lights for players who cannot tell red from green. */
  private lightLetters = false;
  /** The terrain's material (the satellite picture with its detail), for the cliff tops to share. */
  private terrainMaterial?: THREE.Material;
  /** Gull Britannia: the picture's pixels, read once (for the ground's mask and the woods). */
  private drapePx?: Uint8ClampedArray;
  /** Where the rocky coast's faces and tops lie, and the open coast: no trees there (src/sim/env/coastRocks.ts). */
  private coastBare?: (e: number, n: number) => boolean;
  /** The yacht club (src/render/rdyc.ts). */
  private club?: RdycClub;
  /** The Royal Dart and its north wing (src/render/royalDart.ts). */
  private royalDart?: RoyalDart;
  /** Gull Britannia (kingswear3): lights Kingswear's platform lamps (0 by day … 1 at night). */
  private stationLights?: (x: number) => void;

  private readonly input: DartSceneInput;
  /** The roads (src/render/roads.ts): their surfaces, and the town ground cut and filled to them. */
  private readonly roadNet?: RoadNetwork;
  /** Gull Britannia: (warfleet) what is solid of the bridge at Warfleet (src/render/layout67/warfleetBridge.ts), for the bake. */
  bridgeSolids: readonly PlanBox[] = [];

  constructor(input0: DartSceneInput) {
    // The quays first (the ground behind each wall filled level to its top), then the roads: they cut and fill
    // the town ground the terrain, buildings and everything else stand on.
    let input = input0;
    let petroxCut: ReturnType<typeof layPetroxYard> | undefined;
    if (input0.town && input0.quays?.length) input = { ...input0, town: { ...input0.town, values: fillBehindQuays(input0.town, input0.quays) } };
    // Gull Britannia: (the lead) Bayard's Cove Fort's yard is a platform cut out of the cliff (src/render/bayards.ts), cut
    // before the roads read the ground, so that the footpath through the fort and Castle Steps lie on it as cut.
    if (input.town) {
      const values = Float32Array.from(input.town.values);
      layFortYard(input.town.spec, values);
      // Gull Britannia: (castleway, E-28) St Petrox's yard cut to the church's floor, before the roads read the ground, so
      // that the footpath round the church lies on it (src/render/layout67/petroxYard.ts).
      petroxCut = layPetroxYard(input.town.spec, values);
      input = { ...input, town: { ...input.town, values } };
    }
    // Gull Britannia: (the lead; owner, 14 Dec 2026) the Boat Float's quays made level before the roads read the ground,
    // and the basin cut to its four walls after them (src/render/boatfloatPlan.ts). Only where the plan's walls are
    // among the quays (a test's stand-in town has no Boat Float).
    let floatBed: Float32Array | undefined;
    if (input.town && hasBoatFloat(input.quays)) {
      const values = Float32Array.from(input.town.values);
      floatBed = levelBoatFloat(input.town.spec, values);
      input = { ...input, town: { ...input.town, values } };
    }
    loadStep('ground-quays');
    let shelves: { uncut: Float32Array; cut: Float32Array } | undefined;
    if (input.roads) {
      const base = input;
      const t = base.town;
      const noss = (this.noss = base.era === '1967' ? nossPatch((e, n) => base.geo.bedElevation(n, e)) : undefined); // Gull Britannia: (noss2)
      const raw = (e: number, n: number) => rdycPlatformAt(e, n) ?? townGround(base, e, n) ?? noss?.at(e, n) ?? base.geo.bedElevation(n, e);
      // Gull Britannia: (ways) beyond the grid a road is draped on the terrain's own triangles (src/render/farGround.ts).
      const farTri = farGround(base.geo.elevation);
      const far = (e: number, n: number) => rdycPlatformAt(e, n) ?? townGround(base, e, n) ?? noss?.drawnAt(e, n) ?? farTri(e, n);
      this.roadNet = new RoadNetwork(base.roads!, raw, t?.spec ? { e0: t.spec.e0, n0: t.spec.n0, cell: t.spec.cell, nx: t.spec.nx, ny: t.spec.ny } : undefined, far);
      // handoff: (roads) Gull Britannia: each road's kerbs and pavements kept out of the house fronts beside it, before the cut.
      if (base.features) this.roadNet.fitToBuildings(standingHouses(base.features.buildings.filter((b) => !overThePavement(b.r))));
      if (t) {
        const reached = new Uint8Array(t.values.length);
        // Gull Britannia: (ways) no footpath's bench in the railway's bed (src/render/layout67/railBed.ts).
        const railBed = base.features?.railway ? railBedMask(t.spec, base.features.railway.lines) : undefined;
        const carved = this.roadNet.carve(t.values, reached, railBed);
        // Gull Britannia: (the lead; owner, 14 Dec 2026) a shelf cut for every house on a hillside, after the roads:
        // src/render/layout67/hillCut.ts. (A copy: `carve` gives back its input where there is no town grid.)
        const values = Float32Array.from(carved);
        if (base.features) {
          const street = { ...base, town: { ...t, values: carved } };
          const roadNet = this.roadNet;
          const asLeft = { surfaceAt: (e: number, n: number) => roadNet.surfaceAt(e, n, false, 'ground'), groundAt: (e: number, n: number) => rdycPlatformAt(e, n) ?? townGround(street, e, n) ?? base.geo.bedElevation(n, e) };
          cutBehindHouses(t.spec, values, housesToCut(base.features.buildings, asLeft, base.era === '1967'), roadPoints(reached));
        }
        // Gull Britannia: (the lead; owner, 16 Dec 2026) no earth on the tar where two roads on different levels share a
        // cell: after the shelves, so the street's ground is as the roads left it (RoadNetwork.clearTar).
        this.roadNet.clearTar(values, railBed);
        // Gull Britannia: (hollows) and no turf over the tar between the grid's points (RoadNetwork.clearStrips).
        this.roadNet.clearStrips(values, railBed);
        // Gull Britannia: (noss2) nor on Noss's patch.
        this.noss?.clearLanes(base.roads!.roads, (e, n) => this.roadNet!.surfaceAt(e, n, true));
        shelves = { uncut: carved, cut: values };
        input = { ...base, town: { ...t, values } };
      }
    }
    loadStep('ground-roads');
    // handoff: (kingswear3) Gull Britannia: Kingswear's platform 2 road on its formation, cut after the roads (Fore Street's
    // corridor had laid the street's level over it): src/render/layout67/kingswearFormation.ts.
    if (input.town && input.features?.railway) {
      const values = Float32Array.from(input.town.values);
      // Gull Britannia: (ground11, C-11) the apron at St Saviour's east end, at one level (src/render/layout67/savioursApron.ts).
      laySavioursApron(input.town.spec, values);
      layKingswearFormation({ ...input.town.spec, values }, input.features.railway.lines);
      input = { ...input, town: { ...input.town, values } };
    }
    // Gull Britannia: (the lead) the Boat Float cut to its four walls, after the roads: their corridors stood in it.
    if (input.town && floatBed) {
      const values = Float32Array.from(input.town.values);
      // Gull Britannia: (waterside, X-17) the mud under the Embankment's wall and the berth at the station's pontoon.
      layForeshore(input.town.spec, values);
      layBoatFloat(input.town.spec, values, floatBed);
      // Gull Britannia: (waterside, O-41) the ground under Kingswear's three small slips, last of all (./shoreSlips.ts).
      cutShoreSlips(input.town.spec, values, (e, n) => rdycTerraceAt(e, n) !== undefined || onBoathouseHard(e, n));
      input = { ...input, town: { ...input.town, values } };
    }
    this.input = input;
    if (input.era === '1967') this.noss ??= nossPatch((e, n) => input.geo.bedElevation(n, e)); // Gull Britannia: (noss2)
    // Gull Britannia: (the lead, O-44) the ground without the houses' shelves, for the terrace rule alone.
    // Gull Britannia: (castleway) and without St Petrox's yard, which the roads were given cut: what the trees' plan reads.
    if (shelves && input.town) this.streetInput = { ...input, town: { ...input.town, values: petroxCut ? withoutPetroxYard(withoutShelves(shelves.uncut, shelves.cut, input.town.values), petroxCut) : withoutShelves(shelves.uncut, shelves.cut, input.town.values) } };
    // Gull Britannia (ground7, X-6): the shelves' faces drawn as rubble walls in the terrain's shader (drawing only).
    // (castleway) St Petrox's yard's back is one of them.
    if (shelves && input.town) setShelves(input.town.spec, petroxCut ? withoutPetroxYard(shelves.uncut, petroxCut) : shelves.uncut, shelves.cut, input.town.values, petroxCut?.points);
    // Gull Britannia: a parking apron under every bay of the Embankments, laid before anything is stood on the street
    // (src/render/roads.ts, `setAprons`).
    if (this.roadNet && input.roads) layEmbankmentAprons(this.roadNet, input.roads.roads, (e, n) => this.groundAt(e, n), input.features?.buildings);
    loadStep('ground-rest');
    this.fixed.name = 'dart-fixed';
    this.floating.name = 'dart-floating';
    this.features = input.features;
    const wm = input.waterMask && nossMask(input.waterMask, input.era === '1967'); // Gull Britannia: (noss2)
    if (wm) {
      const texture = new THREE.Texture(wm.image);
      texture.colorSpace = THREE.NoColorSpace;
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      const s = wm.spec;
      this.waterMask = { texture, box: new THREE.Vector4(s.e0, s.n0, s.nx * s.cell, s.ny * s.cell) };
      this.maskDistance = readWaterMask(s, wm.image);
    }
    loadStep('water-mask');
    this.buildTerrain();
    this.step('terrain');
    if (input.quays?.length) {
      this.fixed.add(quayMesh(wallsOpened(input.quays))); // Gull Britannia: (waterside) open where the boat house's slip goes through
      // The Boatfloat's railings, ladders, slip, steps, bridge and small boats (src/render/boatfloat.ts). Its four
      // walls are the plan's, among the town's quay walls (src/app/geoLoader.ts `townQuays`); a town without them (a
      // test's stand-in) has no Boat Float.
      if (hasBoatFloat(input.quays)) {
        this.boatfloat = new Boatfloat(input.quays, (e, n) => this.drawnGroundAt(e, n));
        this.fixed.add(this.boatfloat.fixed);
        this.floating.add(this.boatfloat.floating);
      }
    }
    this.step('quays');
    const f = input.features;
    if (f) {
      this.buildBuildings(f);
      this.step('buildings');
      this.buildShips(f);
      for (const en of this.ensigns) this.fixed.add(en.group);
      for (const b of this.burgees) this.fixed.add(b.group);
      this.buildPiers(f);
      this.step('ships-piers');
      this.berths = dartBerths({ piers: f.piers, marinas: f.marinas ?? [], geo: input.geo });
      const low = input.detail === 'low';
      this.boats = new BerthedFleet(f.moorings.length + this.berths.length, low ? 150 : 420, low ? 1500 : 3000, input.era); // handoff: (afloat) 1967's wooden boats
      this.floating.add(this.boats.group);
      this.buoys = this.buildMoorings(f);
      // Gull Britannia: (solids) in 1967 it is June, whatever today's month: the berths taken are the same for every
      // player and every run (a berthed boat is solid to the gull, src/gull/game/scenery.ts).
      const month = input.era === '1967' ? 5 : new Date().getUTCMonth();
      this.berths.forEach((b, i) =>
        this.boats!.set(f.moorings.length + i, { n: b.n, e: b.e, heading: b.heading, length: b.length, kind: b.kind, seed: b.id * 7 + 3, visible: b.u < berthOccupancy(b.style, month) }),
      );
      this.step('moored-boats');
      this.buildFerries(f);
      this.step('ferries');
      if (f.railway) {
        // Gull Britannia: no heritage steam train in 1967 (British Railways ran green diesel units to Kingswear).
        this.railway = new RailwayView(f.railway, (e, n) => this.groundAt(e, n), input.detail, input.era !== '1967');
        this.fixed.add(this.railway.group);
      }
      this.step('railway');
      this.buildMarks(f);
      this.buildLabels(f);
      this.buildShipBuoys();
      this.buildMouth();
    }
    this.step('marks-mouth');
    if (input.roads && this.roadNet) {
      const net = this.roadNet;
      const deckAt = f ? fixedDeckAt(f) : () => undefined;
      // Gull Britannia: (ways) the faces down a strip's edge reach the ground as it is drawn (snapped to the walls), not
      // the grid's own slope through them: read off the grid, 400 m of edge stood over the drawn ground with no face.
      this.fixed.add(net.mesh((e, n) => this.drawnGroundAt(e, n), input.detail === 'low' ? 'low' : 'high'));
      // Gull Britannia: (warfleet; D99) the bridge of 1863 under Castle Road, with the walls that carry the road to it. Its
      // solids are its plan's, with the air under the arch (src/gull/view/heightCapture.ts, the bake's `bridges` list).
      if (net.bridge && input.era === '1967') {
        const drawn = (e: number, n: number) => this.drawnGroundAt(e, n);
        const plan = warfleetBridgePlan(net.bridge, drawn, (e, n) => net.stepsTop(e, n));
        this.bridgeSolids = [...plan.boxes, ...nossSpanBoxes()]; // (noss2) and the span over the railway at Noss
        this.fixed.add(buildWarfleetBridge(net.bridge, plan, drawn));
      }
      this.step('roads-mesh');
      this.street = new StreetLife({
        roads: input.roads,
        groundAt: (e, n) => this.groundAt(e, n),
        // Gull Britannia: (the lead) feet on the ground as drawn; walkers on the pavement as drawn; nobody outside a
        // quay's wall (owner, 10 Dec 2026: "People are walking in mid-air at times").
        feetAt: (e, n) => this.drawnGroundAt(e, n),
        footwayAt: (e, n, le, ln) => net.footway(e, n, le, ln),
        pathLaneAt: (e, n, reach) => net.pathLane(e, n, reach), // Gull Britannia: (ends) footpath walkers on the strip as drawn
        quays: input.quays,
        tidal: this.maskDistance ? (e, n) => this.maskDistance!(e, n) > -MASK_MARGIN_M : undefined, // Gull Britannia: (edge) nobody stands in the tide
        deckAt,
        // On a fixed jetty people walk on its deck, not on the bed under it.
        // Gull Britannia: (warfleet) `level` says which road, where one crosses over another.
        surfaceAt: (e, n, level) => deckAt(e, n) ?? net.surfaceAt(e, n, false, level),
        apronAt: (e, n) => net.apronAt(e, n), // Gull Britannia: the Embankments' parking aprons
        standing: f ? standingSpots(f) : [],
        queues: f ? ferryQueues(f) : [],
        // Gull Britannia (agent townsfolk): the deckchairs and the rest of the dressing; the floating pontoons' decks.
        dressing: this.dressing?.pieces,
        floatingAt: f ? floatingDeckAt(f) : undefined,
        railway: f?.railway, // Gull Britannia (ends): the people on Kingswear's platform
        detail: input.detail,
        era: input.era,
        // Gull Britannia: (surfaces) no parked vehicle stands in a house (the van in the eaves by St Saviour's).
        buildings: f ? f.buildings.filter((b) => b.r.length >= 3 && !notABuilding(b.r) && !MOORED_SHIPS.has(b.n ?? '')).map((b) => b.r) : undefined,
        // Nobody walks through the clubhouse or off the end of the footway past its sea wall, nor through the river
        // (owner, 6 Nov 2026: people walking through the water to the foot ferry).
        keepOut: walkKeepOut({
          club: f ? rdycKeepOut(f.buildings.find((b) => b.n === 'Royal Dart Yacht Club')?.r ?? []) : () => false,
          standAt: (e, n) => net.surfaceAt(e, n) ?? this.groundAt(e, n),
          deckAt,
          tidal: this.maskDistance ? (e, n) => this.maskDistance!(e, n) > -MASK_MARGIN_M : undefined,
        }),
      });
      this.fixed.add(this.street.fixed);
      this.floating.add(this.street.floating);
    }
    this.step('street');
    const pixels = this.drapePx ?? (input.drape ? drapePixels(input.drape) : undefined); // Gull Britannia: read once
    if (pixels) {
      const roads = this.roadNet;
      // Gull Britannia: (the lead) the level ground behind a quay wall is paved (ground67's rule: tar to QUAY_TAR_M
      // from the face): the tree plan invents no garden shrub on it. The Boat Float's own walls count (the shrub of
      // review T-7 stood 4 m behind its east wall, 20 m from the river's). A laid lawn is not paved (the mask's own rule).
      const walls = (input.quays ?? []).map((q) => {
        let e0 = Infinity, e1 = -Infinity, n0 = Infinity, n1 = -Infinity;
        for (const [e, n] of q.line) {
          e0 = Math.min(e0, e);
          e1 = Math.max(e1, e);
          n0 = Math.min(n0, n);
          n1 = Math.max(n1, n);
        }
        return { q, e0: e0 - QUAY_TAR_M, e1: e1 + QUAY_TAR_M, n0: n0 - QUAY_TAR_M, n1: n1 + QUAY_TAR_M };
      });
      const onQuay = (e: number, n: number): boolean => {
        // Only where the mask paves by rule (the two towns and Sandquay): a waterside garden elsewhere keeps its trees.
        if (!AUTO_BOXES.some((b) => e >= b.eMin && e <= b.eMax && n >= b.nMin && n <= b.nMax)) return false;
        for (const w of walls) {
          if (e < w.e0 || e > w.e1 || n < w.n0 || n > w.n1) continue;
          const l = w.q.line;
          for (let i = 0; i + 1 < l.length; i++) {
            const [ae, an] = l[i]!, [be, bn] = l[i + 1]!;
            const de = be - ae, dn = bn - an;
            const t = Math.min(1, Math.max(0, ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1)));
            if (Math.hypot(e - ae - de * t, n - an - dn * t) < QUAY_TAR_M) return this.groundAt(e, n) <= w.q.top + 1 && !LAWNS.some((l) => inRing(l.ring, e, n));
          }
        }
        return false;
      };
      // Gull Britannia: (the lead, O-18) no tree or shrub on Kingswear's railway of 1967 (the roads its plan laid, each
      // with a name of its own), nor within RAIL_TREES_M of a road's centre line: nearRails.
      const onRails = nearRails(input.era === '1967' ? (f?.railway?.lines ?? []).filter((l) => !l.tunnel && (l as { id?: string }).id !== undefined).map((l) => l.line) : [], RAIL_TREES_M);
      this.woodland = new Woodland({
        pixels,
        drape: input.manifest.drape,
        groundAt: (e, n) => this.groundAt(e, n),
        planGroundAt: (e, n) => this.streetGroundAt(e, n), // Gull Britannia: (the lead, O-44) the plan's slopes, before the shelves
        buildings: f?.buildings.map((b) => b.r),
        // handoff: (layout) in 1967, no garden trees on the yards and fields of src/render/layout67/plan.ts.
        onRoad: roads
          ? (e, n) => roads.surfaceAt(e, n) !== undefined || roads.stepsTop(e, n) !== undefined || rdycPlatformAt(e, n) !== undefined || (input.era === '1967' && treelessAt(e, n)) || onRails(e, n)
          : (e, n) => rdycPlatformAt(e, n) !== undefined || (input.era === '1967' && treelessAt(e, n)) || onRails(e, n),
        onQuay: input.era === '1967' ? onQuay : undefined,
        ways: roads ? waysOf(roads.profiles) : undefined, // Gull Britannia: (fields) a field's gate opens on one
        // Gull Britannia: (agent contour) no wood's tree in a drawn road on Kingswear's hill.
        keepOff: roads ? (e, n) => onKingswearHill(e, n) && roads.surfaceAt(e, n) !== undefined : undefined,
        towns: TOWNS,
        bare: this.coastBare,
        blocks: input.detail !== 'low', // Gull Britannia (agent budget): blocks only with the cascades (src/render/trees.ts)
      });
      this.fixed.add(this.woodland.group);
    }
    this.step('woodland');
    // Gull Britannia (agent budget): the merged whole-town meshes cut into tiles, so that each pass (the view, each
    // shadow cascade, the reflection) draws only the tiles it sees (src/render/tiles.ts). Same triangles.
    this.told.clear();
    this.tiled = tileLargeMeshes(this.fixed);
    drawGroundLast(this.fixed); // Gull Britannia: (proof)
    loadStep('tiles');
    // Gull Britannia (the lead, 16 December 2026): what is drawn fine (`landmark-fine`: a landmark's joinery, framing,
    // glazing bars, railings and headstones, nothing more than a hand proud of its wall) casts only into the two nearer
    // shadow maps. The third is read beyond about 340 m at half a metre a texel, where such a shadow is narrower than a
    // texel and the detail itself a pixel or two: 68,000 triangles at File 6's opening for nothing seen. A single map
    // (the lower preset) is map 0 and keeps them.
    this.fixed.traverse((o) => {
      const fine = o.name === 'landmark-fine' || (o.parent?.userData as { tiledFrom?: string } | undefined)?.tiledFrom === 'landmark-fine';
      if (fine && (o as THREE.Mesh).isMesh && o.castShadow) castOnlyInto(o, 0b011);
    });
    // Gull Britannia: (houses2) the small real things about the camera (src/render/fabric/nearThings.ts), after all they keep clear of.
    if (input.era === '1967' && this.nearWalls.length && this.features) {
      this.nearThings = new NearThings(this.nearWalls, nearWorld({
        foot: (e, n) => this.drawnFootAt(e, n),
        net: this.roadNet,
        rings: this.features.buildings.map((b) => b.r),
        dressing: this.dressing?.pieces,
        furniture: this.street?.furnitureStanding(),
        standing: () => this.street?.peoplePlan().standing ?? [], // Gull Britannia: (edge) once they have settled (setDrawnFoot)
        trees: this.woodland ? (e0, n0, e1, n1) => this.woodland!.treesIn(e0, n0, e1, n1) : undefined,
      }), this.buildingUniforms, input.detail === 'low');
      const walk = this.features.buildings.filter((b) => /^butterwalk-\d$/.test(landmarkFor(b.r)?.id ?? '')).sort((a, b) => landmarkFor(a.r)!.id.localeCompare(landmarkFor(b.r)!.id));
      if (walk.length === 4) this.nearThings.group.add(buildWalkShops(walk.map((b) => counterClockwise(b.r))));
      if (walk.length === 4) this.nearThings.group.add(walkBoards(walk.map((b) => counterClockwise(b.r)))); // Gull Britannia: (trades2) No. 12's word
      // Gull Britannia: (fronts) the landmarks' near level hangs with them: out of the bake and of the water's mirror.
      if (this.closeKit?.pos.length) {
        this.frontsNear = new CloseLevel(this.closeKit, input.detail === 'low');
        this.nearThings.group.add(this.frontsNear.group);
      }
      this.closeKit?.release(); // Gull Britannia: (the lead, C-16) the near level has its own small copy (Kit.release)
      this.closeKit = undefined;
      this.fixed.add(this.nearThings.group);
      this.step('near-things');
    }
  }

  /** Gull Britannia: (loadtime) a step of the raising done: marked, and what it added handed to `onPart`. */
  private step(name: string): void {
    const tell = this.input?.onPart;
    if (tell) {
      for (const g of [this.fixed, this.floating]) for (const c of g.children) if (!this.told.has(c)) tell(c);
      for (const g of [this.fixed, this.floating]) for (const c of g.children) this.told.add(c);
    }
    loadStep(name);
  }
  private readonly told = new Set<THREE.Object3D>();

  /** Gull Britannia (agent budget): the meshes cut into tiles (name → tiles), for the budget tool. */
  readonly tiled: Record<string, number>;

  // ------------------------------------------------------------------ terrain

  /**
   * Gull Britannia: (the lead, O-44) the ground as the roads left it, before a shelf was cut for any house
   * (src/render/layout67/hillCut.ts): what the terrace rule reads, so that a shelf never makes or unmakes a terrace.
   */
  private streetInput?: DartSceneInput;
  streetGroundAt(e: number, n: number): number {
    if (!this.streetInput) return this.groundAt(e, n);
    return rdycPlatformAt(e, n) ?? townGround(this.streetInput, e, n) ?? this.noss?.at(e, n) ?? this.input.geo.bedElevation(n, e);
  }

  /** Gull Britannia: (noss2) Noss's own patch of 4 m ground, with the shore of 1967 (src/render/layout67/nossShore.ts). */
  private noss?: NossPatch;

  /** Ground (m ODN) as the picture draws it: the towns' 4 m grid where there is one, else the 8 m grid. */
  groundAt(e: number, n: number): number {
    // The Royal Dart Yacht Club's terrace, on its sea wall (src/render/rdyc.ts).
    const terrace = rdycPlatformAt(e, n);
    if (terrace !== undefined) return terrace;
    const g = townGround(this.input, e, n);
    if (g !== undefined) return g;
    return this.noss?.at(e, n) ?? this.input.geo.bedElevation(n, e);
  }

  private get townBox(): { eMin: number; eMax: number; nMin: number; nMax: number } | undefined {
    const t = this.input.town?.spec;
    return t ? { eMin: t.e0, eMax: t.e0 + t.nx * t.cell, nMin: t.n0, nMax: t.n0 + t.ny * t.cell } : undefined;
  }

  private townDrawn?: { z: (i: number, j: number) => number; snap: Map<number, [number, number, number?]>; at: (e: number, n: number) => number | undefined };

  /** How the towns' grid is drawn at full detail: each point's height, and where the points by a wall are drawn. */
  private townDrawing(): DartScene['townDrawn'] {
    const town = this.input.town;
    if (!town) return undefined;
    if (this.townDrawn) return this.townDrawn;
    const t = town.spec;
    // The cell's height, with the bed in front of the club's sea wall below the water (src/render/rdyc.ts).
    // Gull Britannia: (loadtime) kept once worked: the ground is finished when this is first asked for (the snap below
    // reads the same heights), and the sills and the kerbs ask for each point many times.
    const kept = new Float64Array(t.nx * t.ny).fill(NaN);
    const z = (i: number, j: number) => {
      const ii = Math.max(0, Math.min(i, t.nx - 1));
      const jj = Math.max(0, Math.min(j, t.ny - 1));
      const k = jj * t.nx + ii;
      const h = kept[k]!;
      return h === h ? h : (kept[k] = rdycForeshore(t.e0 + (ii + 0.5) * t.cell, t.n0 + (jj + 0.5) * t.cell, town.values[k]!));
    };
    // Gull Britannia: (surfaces) where a wall stands between two grid points at different heights (a house above a
    // road cut into the hill, a quay wall), the point on the open side is drawn at the wall's foot, so the ground's
    // slope falls inside the wall and not over the road or the river (src/render/fabric/groundFit.ts). Drawing only:
    // the heights, and groundAt, are unchanged. At full detail only (the far levels are too coarse to show it).
    const walls = this.features ? this.features.buildings.filter((b) => b.r.length >= 3 && !notABuilding(b.r) && !MOORED_SHIPS.has(b.n ?? '')).map((b) => b.r) : [];
    const snap = snapToWalls(t, town.values, walls, this.input.quays ?? []);
    // Gull Britannia: (the lead) the Boat Float's four corners drawn square (src/render/boatfloatPlan.ts).
    if (hasBoatFloat(this.input.quays)) squareBoatFloatCorners(t, town.values, snap);
    return (this.townDrawn = { z, snap, at: drawnGround(t, z, snap) });
  }

  /**
   * Gull Britannia: (the lead; owner, 10 Dec 2026: "People are walking in mid-air at times") the ground as it is drawn
   * (m ODN): the towns' grid with its points drawn up to the walls (src/render/fabric/groundFit.ts drawnGround), else
   * groundAt. By a wall the two differ by metres (the grid's slope runs through the wall; the drawn ground stops at
   * it). People stand on this one.
   */
  drawnGroundAt(e: number, n: number): number {
    const terrace = rdycPlatformAt(e, n);
    if (terrace !== undefined) return terrace;
    return this.townDrawing()?.at(e, n) ?? this.noss?.drawnAt(e, n) ?? this.groundAt(e, n);
  }

  /**
   * Gull Britannia: (look3, review 4 U-14) what a walker's feet are on at (e, n) where the collision bake is too coarse
   * to say: the ground as drawn, or a drawn carriageway's, pavement's or apron's top over it. The same on both presets.
   * (Standing on the network's pavements where none is drawn put walkers up to a metre and more in the air.)
   */
  drawnFootAt(e: number, n: number): number {
    const g = this.drawnGroundAt(e, n);
    const road = this.roadNet?.surfaceAt(e, n, true);
    // (ends) and a footpath's strip as it is drawn, straight between its samples.
    const path = this.roadNet?.pathTop(e, n);
    // handoff: (roads) Gull Britannia: and a flight of steps' tread.
    const steps = this.roadNet?.stepsTop(e, n);
    return Math.max(g, road ?? -Infinity, path ?? -Infinity, steps ?? -Infinity);
  }

  /** The towns' finer ground (4 m LIDAR), in chunks with a far LOD and skirts, sharing the drape material. */
  private buildTownTerrain(material: THREE.Material): void {
    const town = this.input.town;
    if (!town) return;
    const t = town.spec;
    const d = this.input.manifest.drape;
    const width = d.nx * d.cell;
    const height = d.ny * d.cell;
    const { z, snap } = this.townDrawing()!;
    const C = 64;
    for (let j0 = 0; j0 < t.ny - 1; j0 += C) {
      for (let i0 = 0; i0 < t.nx - 1; i0 += C) {
        const i1 = Math.min(i0 + C, t.nx - 1);
        const j1 = Math.min(j0 + C, t.ny - 1);
        const lod = new THREE.LOD();
        // Gull Britannia: (surfaces) the level is chosen by the camera's distance from the chunk's centre: with the LOD
        // at the origin (the geometry is in world coordinates), every chunk took its level from the distance to the
        // yacht club, so north of the Boat Float the ground under the camera was drawn at 8 m (the lumpy ground by
        // the arch). Each level is moved back by as much, so nothing is drawn anywhere else.
        const ce = t.e0 + ((i0 + i1) / 2 + 0.5) * t.cell;
        const cn = t.n0 + ((j0 + j1) / 2 + 0.5) * t.cell;
        lod.position.set(ce, 0, -cn);
        // Full 4 m detail only near the camera; 8 m, then 16 m further off.
        for (const [step, dist] of [[1, 0], [2, 450], [4, FAR_LOD_M]] as const) {
          const is: number[] = [];
          for (let i = i0; i < i1; i += step) is.push(i);
          is.push(i1);
          const js: number[] = [];
          for (let j = j0; j < j1; j += step) js.push(j);
          js.push(j1);
          const cols = is.length;
          const rows = js.length;
          const count = cols * rows + 2 * (cols + rows);
          const pos = new Float32Array(count * 3);
          const nor = new Float32Array(count * 3);
          const uv = new Float32Array(count * 2);
          let k = 0;
          const put = (i: number, j: number, drop: number) => {
            const e = t.e0 + (i + 0.5) * t.cell;
            const n = t.n0 + (j + 0.5) * t.cell;
            const h = z(i, j);
            const moved = step === 1 ? snap.get(Math.max(0, Math.min(j, t.ny - 1)) * t.nx + Math.max(0, Math.min(i, t.nx - 1))) : undefined; // Gull Britannia: (surfaces)
            pos.set(moved ? [moved[0], (moved[2] ?? h) - drop, -moved[1]] : [e, h - drop, -n], k * 3);
            const nv = new THREE.Vector3(-(z(i + 1, j) - z(i - 1, j)) / (2 * t.cell), 1, (z(i, j + 1) - z(i, j - 1)) / (2 * t.cell)).normalize();
            nor.set([nv.x, nv.y, nv.z], k * 3);
            uv.set([((moved?.[0] ?? e) - d.e0) / width, ((moved?.[1] ?? n) - d.n0) / height], k * 2);
            return k++;
          };
          for (const j of js) for (const i of is) put(i, j, 0);
          const idx: number[] = [];
          for (let r = 0; r < rows - 1; r++) {
            for (let c = 0; c < cols - 1; c++) {
              const a = r * cols + c;
              idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
            }
          }
          const skirt = (edge: number[]) => {
            const start = k;
            for (const v of edge) put(is[v % cols]!, js[Math.floor(v / cols)]!, 20);
            for (let q = 0; q < edge.length - 1; q++) {
              const a = edge[q]!;
              const b = edge[q + 1]!;
              idx.push(a, start + q, b, b, start + q, start + q + 1);
              idx.push(a, b, start + q, b, start + q + 1, start + q);
            }
          };
          skirt(Array.from({ length: cols }, (_, c) => c));
          skirt(Array.from({ length: cols }, (_, c) => (rows - 1) * cols + c));
          skirt(Array.from({ length: rows }, (_, r) => r * cols));
          skirt(Array.from({ length: rows }, (_, r) => r * cols + cols - 1));
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, k * 3), 3));
          geo.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, k * 3), 3));
          geo.setAttribute('uv', new THREE.BufferAttribute(uv.subarray(0, k * 2), 2));
          geo.setIndex(idx);
          geo.computeBoundingSphere();
          const level = shadowed(new THREE.Mesh(geo, material));
          level.position.set(-ce, 0, cn); // Gull Britannia: (surfaces) see the LOD's position above
          lod.addLevel(level, dist);
        }
        lod.name = 'terrain-town';
        this.fixed.add(lod);
      }
    }
  }

  private buildTerrain(): void {
    const g = this.input.geo.elevation;
    const d = this.input.manifest.drape;
    let material: THREE.Material;
    if (this.input.drape) {
      const tex = new THREE.Texture(this.input.drapeDrawn ?? this.input.drape); // Gull Britannia: (the lead) drawn; the plans read `drape`
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      // The satellite colours already contain sunlight: scale the albedo down so the scene's lights don't double it.
      material = new THREE.MeshStandardMaterial({ map: tex, color: 0x8a8a8a, roughness: 1, metalness: 0, envMapIntensity: 0.25 });
      // Gull Britannia: the towns' open ground of 1967 in place of the picture's olive and grey smudges: tarred quays,
      // setts, flags, slips, yards and the railway's wharf (src/render/ground67/; it takes over fabric/yards.ts).
      const drape = this.input.manifest.drape;
      const pixels = (this.drapePx = drapePixels(this.input.drape));
      const town = this.input.town;
      if (this.features && this.input.era === '1967') {
        startTownGround({
          buildings: this.features.buildings.map((b) => b.r),
          quays: this.input.quays ?? [],
          roads: this.input.roads,
          // Gull Britannia (the lead): a yard's ground lies along its rails (the courses' field).
          rails: (this.features.railway?.lines ?? []).filter((l) => !l.tunnel).map((l) => l.line),
          town: town && { spec: town.spec, values: town.values },
          drape: pixels ? { pixels, spec: drape } : undefined,
        });
      }
      terrainDetail(material as THREE.MeshStandardMaterial, this.waterMask);
      if (this.features && this.input.era === '1967') this.fixed.add(flushRails(WHARF_RAILS, (e, n) => this.groundAt(e, n)));
      this.terrainMaterial = material;
    } else {
      material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    }
    const z = (i: number, j: number) => g.values[Math.min(j, g.ny - 1) * g.nx + Math.min(i, g.nx - 1)]!;
    const width = d.nx * d.cell;
    const height = d.ny * d.cell;
    for (let j0 = 0; j0 < g.ny - 1; j0 += CHUNK) {
      for (let i0 = 0; i0 < g.nx - 1; i0 += CHUNK) {
        const i1 = Math.min(i0 + CHUNK, g.nx - 1);
        const j1 = Math.min(j0 + CHUNK, g.ny - 1);
        let max = -Infinity;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) max = Math.max(max, z(i, j));
        if (max < SUBMERGED_ODN) continue;
        // Wholly under the town's finer ground: not drawn at all.
        const tb = this.townBox;
        if (tb && this.input.drape) {
          const e0 = g.e0 + (i0 + 0.5) * g.cell;
          const e1 = g.e0 + (i1 + 0.5) * g.cell;
          const n0 = g.n0 + (j0 + 0.5) * g.cell;
          const n1 = g.n0 + (j1 + 0.5) * g.cell;
          if (e0 > tb.eMin + g.cell && e1 < tb.eMax - g.cell && n0 > tb.nMin + g.cell && n1 < tb.nMax - g.cell) continue;
        }
        const lod = new THREE.LOD();
        // handoff: (fauna2) one level, the finest. The level was chosen by the camera's distance from the yacht club (the
        // LOD stands at the origin: see buildTownTerrain), so over the whole town every chunk was drawn fine already, and
        // up the creek and on the far hills, 1,400 m off, the ground underfoot was drawn at 32 m: a metre and more over the
        // heron and the gull. The bake reads the finest level and is as it was.
        for (const [step, dist] of [[1, 0]] as const) {
          lod.addLevel(shadowed(new THREE.Mesh(this.chunkGeometry(i0, j0, i1, j1, step, width, height, !this.input.drape), material)), dist);
        }
        lod.name = 'terrain';
        this.fixed.add(lod);
      }
    }
    if (this.input.drape) this.buildTownTerrain(material);
    if (this.noss) this.buildNossTerrain(material);
  }

  /** Gull Britannia: (noss2) Noss's patch of 4 m ground, its points by the quay drawn at the wall, with a skirt round it. */
  private buildNossTerrain(material: THREE.Material): void {
    const { spec: s, values, snap } = this.noss!;
    const d = this.input.manifest.drape;
    const z = (i: number, j: number) => values[Math.max(0, Math.min(j, s.ny - 1)) * s.nx + Math.max(0, Math.min(i, s.nx - 1))]!;
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const put = (i: number, j: number, drop: number) => {
      const m = snap.get(j * s.nx + i);
      const e = m?.[0] ?? s.e0 + (i + 0.5) * s.cell;
      const n = m?.[1] ?? s.n0 + (j + 0.5) * s.cell;
      pos.push(e, (m?.[2] ?? z(i, j)) - drop, -n);
      const v = new THREE.Vector3(-(z(i + 1, j) - z(i - 1, j)) / (2 * s.cell), 1, (z(i, j + 1) - z(i, j - 1)) / (2 * s.cell)).normalize();
      nor.push(v.x, v.y, v.z);
      uv.push((e - d.e0) / (d.nx * d.cell), (n - d.n0) / (d.ny * d.cell));
      return pos.length / 3 - 1;
    };
    for (let j = 0; j < s.ny; j++) for (let i = 0; i < s.nx; i++) put(i, j, 0);
    const idx: number[] = [];
    for (let j = 0; j < s.ny - 1; j++) {
      for (let i = 0; i < s.nx - 1; i++) {
        const a = j * s.nx + i;
        idx.push(a, a + 1, a + s.nx, a + 1, a + s.nx + 1, a + s.nx);
      }
    }
    const edge: [number, number][] = [];
    for (let i = 0; i < s.nx; i++) edge.push([i, 0]);
    for (let j = 1; j < s.ny; j++) edge.push([s.nx - 1, j]);
    for (let i = s.nx - 2; i >= 0; i--) edge.push([i, s.ny - 1]);
    for (let j = s.ny - 2; j >= 0; j--) edge.push([0, j]);
    for (let q = 1; q < edge.length; q++) {
      const [a, b] = [edge[q - 1]!, edge[q]!];
      const [ka, kb] = [a[1] * s.nx + a[0], b[1] * s.nx + b[0]];
      const [la, lb] = [put(a[0], a[1], 3), put(b[0], b[1], 3)];
      idx.push(ka, la, kb, kb, la, lb, ka, kb, la, kb, lb, la);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    const mesh = shadowed(new THREE.Mesh(geo, material));
    mesh.name = 'terrain-noss';
    this.fixed.add(mesh);
  }

  private chunkGeometry(i0: number, j0: number, i1: number, j1: number, step: number, width: number, height: number, colours: boolean): THREE.BufferGeometry {
    const g = this.input.geo.elevation;
    const d = this.input.manifest.drape;
    const zi = (i: number, j: number) => g.values[Math.max(0, Math.min(j, g.ny - 1)) * g.nx + Math.max(0, Math.min(i, g.nx - 1))]!;
    const is: number[] = [];
    for (let i = i0; i < i1; i += step) is.push(i);
    is.push(i1);
    const js: number[] = [];
    for (let j = j0; j < j1; j += step) js.push(j);
    js.push(j1);
    const cols = is.length;
    const rows = js.length;
    // Grid vertices, then a skirt ring (hangs 20 m down) that hides cracks between LOD levels.
    const count = cols * rows + 2 * (cols + rows);
    const pos = new Float32Array(count * 3);
    const nor = new Float32Array(count * 3);
    const uv = new Float32Array(count * 2);
    const col = colours ? new Float32Array(count * 3) : undefined;
    let k = 0;
    const tb = this.townBox;
    const put = (i: number, j: number, drop: number) => {
      const e = g.e0 + (i + 0.5) * g.cell;
      const n = g.n0 + (j + 0.5) * g.cell;
      // Inside the town the finer ground is drawn instead: sink the coarse surface out of sight there.
      const P = NOSS_PATCH; // Gull Britannia: (noss2) and under Noss's own patch
      const nossUnder = this.noss && e > P.e0 + 12 && n > P.n0 + 12 && e < P.e0 + P.nx * P.cell - 12 && n < P.n0 + P.ny * P.cell - 12;
      const under = nossUnder ? 60 : tb && e > tb.eMin + g.cell && e < tb.eMax - g.cell && n > tb.nMin + g.cell && n < tb.nMax - g.cell ? 60 : 0;
      const h = zi(i, j) - under;
      pos.set([e, h - drop, -n], k * 3);
      const dzde = (zi(i + 1, j) - zi(i - 1, j)) / (2 * g.cell);
      const dzdn = (zi(i, j + 1) - zi(i, j - 1)) / (2 * g.cell);
      const nv = new THREE.Vector3(-dzde, 1, dzdn).normalize();
      nor.set([nv.x, nv.y, nv.z], k * 3);
      uv.set([(e - d.e0) / width, (n - d.n0) / height], k * 2);
      if (col) {
        const c = h < -2 ? [0.25, 0.4, 0.45] : h < 2.5 ? [0.6, 0.55, 0.42] : [0.38 + Math.min(h, 120) / 600, 0.48, 0.3];
        col.set(c, k * 3);
      }
      return k++;
    };
    for (const j of js) for (const i of is) put(i, j, 0);
    const idx: number[] = [];
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
      }
    }
    const skirt = (edge: number[]) => {
      const start = k;
      for (const v of edge) {
        const i = is[v % cols]!;
        const j = js[Math.floor(v / cols)]!;
        put(i, j, 20);
      }
      for (let q = 0; q < edge.length - 1; q++) {
        const a = edge[q]!;
        const b = edge[q + 1]!;
        idx.push(a, start + q, b, b, start + q, start + q + 1);
        idx.push(a, b, start + q, b, start + q + 1, start + q);
      }
    };
    skirt(Array.from({ length: cols }, (_, c) => c));
    skirt(Array.from({ length: cols }, (_, c) => (rows - 1) * cols + c));
    skirt(Array.from({ length: rows }, (_, r) => r * cols));
    skirt(Array.from({ length: rows }, (_, r) => r * cols + cols - 1));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, k * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, k * 3), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv.subarray(0, k * 2), 2));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col.subarray(0, k * 3), 3));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    return geo;
  }

  /** The bed and ground elevation grid (m ODN, 8 m): the water's colour follows its depth. */
  get bed(): DartGeo['elevation'] {
    // Gull Britannia: (surfaces) with the made ground behind the quay walls dropped to the bed in front (the water read
    // it through the 8 m grid's filtering as a shallow bed, pale sand all along each wall: src/render/fabric/groundFit.ts).
    const g = this.input.geo.elevation;
    if (!this.input.quays?.length) return g;
    this.bedCache ??= { ...g, values: bedBehindQuays(g, g.values, this.input.quays) };
    return this.bedCache;
  }
  private bedCache?: DartGeo['elevation'];

  // ---------------------------------------------------------------- moored ships

  /** Ships OSM maps as buildings (the Hindostan off Sandquay), drawn as ships on their outlines, afloat. */
  private buildShips(f: DartFeatures): void {
    for (const b of f.buildings) {
      if (!MOORED_SHIPS.has(b.n ?? '') || b.r.length < 3) continue;
      const p = shipOnFootprint(b.r);
      const ship = minehunterModel(p.length, p.beam);
      ship.position.set(p.e, 0, -p.n);
      ship.rotation.y = -p.heading;
      this.floating.add(ship);
      this.ships.push({ obj: ship, e: p.e, n: p.n, heading: p.heading }); // Gull Britannia: (solids)
    }
  }

  // ---------------------------------------------------------------- buildings

  /**
   * Buildings from the OSM footprints, heights and bases (GEODATA.md), with the roofs the data gives or the
   * pipeline infers: gables along a terrace with party walls (no windows on those), hips, flat roofs. Detail
   * added here is illustrative, not data: windows drawn by the material (some lit after dark), chimney stacks,
   * and painted-render wall colours like those of the Dartmouth and Kingswear waterfronts.
   */
  /**
   * Gull Britannia: (terraces, E-25) the houses a hillside terrace is drawn as, or undefined to draw the outline
   * whole (src/render/fabric/terrace.ts). The parent's eaves are taken as streetFit would raise them.
   */
  private terraceOf(bData: DartFeatures['buildings'][number], num: number, surfaces: Surfaces, given: readonly { r: readonly (readonly [number, number])[] }[], street?: StreetLine): Terrace | undefined {
    // Gull Britannia: (the lead, O-11) a listed house is one building by its entry (Kingswear's almshouses): never cut.
    // A listed row (`row`) is cut as any terrace is, each house as many storeys at its own step of the street as its
    // entry counts.
    const own = listedHouse(num);
    if (own && !own.row) return undefined;
    const ring = bData.r;
    let area = 0;
    for (let i = 0; i < ring.length; i++) area += ring[i]![0] * ring[(i + 1) % ring.length]![1] - ring[(i + 1) % ring.length]![0] * ring[i]![1];
    const ccw = area >= 0;
    const pts = ccw ? ring : [...ring].reverse();
    const flags = bData.w ? (ccw ? [...bData.w] : [...bData.w].reverse().slice(1).concat([...bData.w].reverse()[0]!)) : [];
    const eaves0 = bData.s ? (bData.e ?? bData.t) : bData.t;
    const lift = fitBuilding({ ring: pts, b: bData.b, eaves: eaves0, t: bData.t, party: (i) => flags[i] === '1' }, surfaces).lift;
    const plan = (storeys?: number) => planTerrace({ ...bData, k: num }, surfaces, {
      landmark: (q) => !!landmarkFor(q) || notABuilding(q),
      anchors: WALL_ANCHORS,
      given: (b) => given.some((x) => x.r[0]![0] === b.r[0]![0] && x.r[0]![1] === b.r[0]![1]),
      eaves: eaves0 + lift,
      ...(own?.storeys ?? storeys ? { storeys: own?.storeys ?? storeys } : {}),
      ...(own?.level !== undefined ? { levelAt: own.level } : {}),
      ...(own?.houses ? { storeysOf: (i: number) => own.houses?.[i]?.tall } : {}),
      // (A listed row is houses whatever hangs within 25 m of it: only a piece on its own wall keeps it whole. The
      // regatta's poster on Foss Street is 22 m from Newport Street's south-east side.)
      ...(own?.row ? { anchorMargin: 3 } : {}),
      // Gull Britannia (kingswear4): Kingswear's terraces on its level contour roads are houses too, not slabs (K-3).
      // Kingswear's wall pieces all hang about the station's forecourt, 7 m and more from its terraces (tests/gull/kingswear4.test.ts).
      ...(ring.every(([e, n]) => inKingswear(e, n)) ? { level: true, anchorMargin: 3 } : own ? {} : levelRow(num, ring)), // (level12) and Dartmouth's (./fabric/levelRows.ts)
    });
    const t = plan();
    if (typeof t === 'string') return undefined;
    // Gull Britannia: (storeys) a terrace whose houses show fewer storeys than their street's least is planned again with them.
    const least = own ? undefined : street?.least?.storeys;
    if (!least || t.stand || KEEPS_HEIGHT[num] || t.storeys * STOREY_M - t.shift >= least * 2.4) return t;
    const up = plan(least);
    return typeof up === 'string' || up.houses.length !== t.houses.length ? t : { ...up, houses: up.houses.map((h, i) => ({ ...h, up: Math.max(0, h.e - t.houses[i]!.e) })) };
  }

  private buildBuildings(f: DartFeatures): void {
    const tiles = new Map<string, { pos: number[]; nor: number[]; col: number[]; wall: number[]; gnd: number[]; face: number[] }>();
    // Colours are sRGB (painted render, stone; slate and tile roofs), converted to linear for lighting.
    const lin = (hex: number) => {
      const c = new THREE.Color().setHex(hex, THREE.SRGBColorSpace);
      return [c.r, c.g, c.b];
    };
    // Gull Britannia: the 1967 palette and finishes (src/render/fabric/facade.ts, docs/1967/fabric.md): mostly
    // off-white, cream and grey render, bare rubble, slate-hanging and weathered slate, in place of today's pastels.
    const v = new THREE.Vector3();
    const w = new THREE.Vector3();
    const DEG = Math.PI / 180;
    const kit = new Kit();
    // Gull Britannia (agent landmarks2): drawing-only detail (finials, vanes) in its own mesh, which the bake leaves out.
    kit.fine = new Kit();
    // Gull Britannia (the lead, O-62): a garden's walls and steps follow the ground as drawn (Kit.ground).
    kit.ground = (e, n) => this.groundAt(e, n);
    kit.fine.ground = kit.ground;
    // Gull Britannia: (fronts) the landmarks' colours name their stuffs, and their mouldings go to the near level.
    if (this.input.era === '1967') {
      this.closeKit = new Kit();
      kit.dress(this.closeKit);
    }
    // Gull Britannia: stacks, pots, ridge tiles and aerials for 1967 (src/render/fabric/roofscape.ts), two draw calls.
    const roofscape = new Roofscape(this.input.detail === 'low');
    this.roofscape = roofscape;
    // Where the data's outlines overlap (23 pairs: the College Chapel lies wholly inside BRNC's; arcades and annexes
    // in Dartmouth), the hidden building or wall is left out. Drawn, two surfaces in one place take turns to show as
    // the view moves (owner, 11 Nov 2026: "flickering on BRNC").
    // Gull Britannia: (the lead, O-11) a listed house whose data cannot hold the storeys its entry counts has its own eaves,
    // top and roof (src/render/fabric/listed.ts), for the cover test and the walls alike. Drawing and the bake only: the
    // plans (the dressing's, the people's) read the data as it was.
    const buildings = this.input.era !== '1967' ? f.buildings : f.buildings.map((b, idx) => {
      const h = listedHouse(b.k ?? idx);
      return h && !landmarkFor(b.r) ? listedData(b, h) : b;
    });
    const cover = buildingCover(buildings);
    const roadNet = this.roadNet;
    // Gull Britannia: (platforms, D134) beyond the towns' grid a wall reads the terrain's own triangles, as they are drawn
    // (src/render/farGround.ts), not the 8 m grid's bilinear sample, which stood a few decimetres off them on a hill: a
    // door chosen on the one stood under the turf of the other. Inside the grid this is the scene's groundAt.
    const farTri = farGround(this.input.geo.elevation);
    // Gull Britannia: (warfleet) a house beside a road on a bridge or its walls stands on the ground below it, not on that road.
    const surfaces: Surfaces = { surfaceAt: (e, n) => roadNet?.surfaceAt(e, n, false, 'ground'), groundAt: (e, n) => rdycPlatformAt(e, n) ?? townGround(this.input, e, n) ?? farTri(e, n) };
    // Gull Britannia: (platforms) what a wall's windows and doors keep clear of: the higher of that ground and the ground
    // as it is drawn (`drawnGroundAt`: the grid's points drawn up to the walls), which by a wall stood a metre and more
    // over the grid's bilinear sample: windows were drawn under the turf. Its foot still reaches the lower of the two.
    // It is read about the point (0.8 m out: FACE_OUT_M) and 0.35 m round it, so the ground half a metre from the wall,
    // where the drawn ground's slope by a wall is steepest, is under the sills too.
    // Read once a decimetre: a wall's windows read the same few points many times over (about 170,000 calls a town).
    const at = this.townDrawing()?.at;
    const nearKnown = new Map<number, number>();
    const drawnNear = (e: number, n: number, nearKnown: Map<number, number>) => {
      if (!at) return -Infinity;
      const key = Math.round(e * 10) * 100003 + Math.round(n * 10);
      const known = nearKnown.get(key);
      if (known !== undefined) return known;
      // The highest point of the drawn ground 0.35 m round: on its plane, the middle plus the radius times its slope
      // (three reads where six round it took a second and a half of a town's build).
      const c = at(e, n);
      if (c === undefined) return -Infinity;
      const ge = (at(e + SILL_R, n) ?? c) - c;
      const gn = (at(e, n + SILL_R) ?? c) - c;
      const m = c + Math.hypot(ge, gn);
      nearKnown.set(key, m);
      return m;
    };
    const sillSurfaces: Surfaces = { surfaceAt: surfaces.surfaceAt, groundAt: (e, n) => Math.max(surfaces.groundAt(e, n), drawnNear(e, n, nearKnown)) };
    // Gull Britannia: (houses) the same ground for the walls' plans, which keep their own readings: a decimetre keeps the first
    // one taken in it, so another reader of the walls' own would move their pieces (tests/fabric/housesSame.test.ts).
    const planKnown = new Map<number, number>();
    const planSurfaces: Surfaces = { surfaceAt: surfaces.surfaceAt, groundAt: (e, n) => Math.max(surfaces.groundAt(e, n), drawnNear(e, n, planKnown)) };
    // Gull Britannia: (walls12) and again for what is asked after or beside the walls (heads over windows, a way in), for the same reason.
    const wayKnown = new Map<number, number>();
    const waySurfaces: Surfaces = { surfaceAt: surfaces.surfaceAt, groundAt: (e, n) => Math.max(surfaces.groundAt(e, n), drawnNear(e, n, wayKnown)) };
    const wayHouses: { num: number; datum: number; eaves: number; idx: number; dry: boolean; walls: (WayInWall & { doors: number; at: { t: { gnd: number[]; face: number[] }; from: number; to: number }; near?: NearWall })[] }[] = [];
    const tideSurfaces = onRiverWall(surfaces); // Gull Britannia: (the lead, O-16) the ground a house at the tide believes
    // Gull Britannia: (the lead, O-44) the terrace rule reads the ground as the roads left it, not the houses' shelves.
    const streetSurfaces: Surfaces = { surfaceAt: surfaces.surfaceAt, groundAt: (e, n) => this.streetGroundAt(e, n) };
    // Gull Britannia: (terraces, E-25) a terrace mapped as one long outline on a hill is drawn as houses that step down
    // with the street (src/render/fabric/terrace.ts), each with its own number, base, eaves and gable, the ridge along
    // the terrace. The list of buildings is not changed: the houses are drawn in their parent's place.
    type Job = { bData: (typeof f.buildings)[number]; idx: number; num: number; house?: House; terrace?: Terrace; part?: number; hall?: LandmarkSpec };
    const jobs: Job[] = [];
    const split = new Set<number>();
    const rows = new Rows(); // Gull Britannia: (facades) storey lines along a row
    const shops = new Shops(); // Gull Britannia: (shopfronts) each shop's trade and front, unlike its neighbours'
    // Gull Britannia: (the lead) where each whole building's window rows are, for what is hung on its wall afterwards
    // (an inn's name board, src/render/landmarks67/): storeys of `storey` metres counted from `datum`, under `eaves`.
    const storeyLines = new Map<number, { datum: number; storey: number; eaves: number }>();
    // Gull Britannia: (the lead, O-84) and the houses a terrace is drawn as, each with its own lines: an inn that is one
    // house of a row hangs its boards on that house's front (src/render/landmarks67/inns.ts houseFront).
    const houseLines = new Map<number, TerraceHouse[]>();
    this.shopsBuilt = [];
    const trades = (this.tradeFronts = new TradeFronts()); // Gull Britannia: (trades)
    this.nearWalls = []; // Gull Britannia: (houses2)
    this.tidalBuilt = [];
    this.housesBuilt = []; // Gull Britannia: (storeys)
    const streets = this.input.era === '1967' && this.input.roads ? new StreetIndex(this.input.roads.roads) : undefined;
    const streetOf = new Map<number, ReturnType<StreetIndex['of']>>();
    this.rampDoors = [];
    const given = [...BUILDINGS_1967, ...SANDQUAY_BUILDINGS];
    // Gull Britannia: (churches) where the churchyards' ground is, and what is free of buildings and roads, for the
    // headstones and paths that src/render/landmarks67/churches.ts lays round a church.
    setChurchGround(makeChurchGround(f.buildings.map((x) => x.r), (e, n) => this.groundAt(e, n), (e, n) => roadNet?.surfaceAt(e, n) !== undefined));
    buildings.forEach((bData, idx) => {
      // Gull Britannia: the building's own number seeds its front, shop and chimneys, not its place in the list, so
      // taking a building out for 1967 leaves every other house as it was (src/gull/view/era1967.ts features1967).
      const num = bData.k ?? idx;
      // Gull Britannia (kingswear5): Kingswear's flat-topped houses as the ranges they had under slate (D44): each part is
      // drawn as a building of its own, with its parent's number (one house, one front), base and no party walls.
      const parts = this.input.era === '1967' && !cover.inside(idx) ? kingswearParts(bData) : undefined;
      if (parts) {
        split.add(idx); // Gull Britannia: (the lead, O-11) its ranges stand in part of its outline: it hides no neighbour's wall
        parts.forEach((p, part) => jobs.push({ bData: { ...bData, r: p.r as [number, number][], w: undefined, s: p.s, d: p.d, b: p.b, e: p.e, t: p.t, ...(p.f ? { f: p.f } : {}), ...(p.c ? { c: p.c } : {}) /* handoff: (was67) a shed's range has no windows by rule */ }, idx, num, part }));
        return;
      }
      // Gull Britannia: (storeys) the street an outline stands on, for its walling and its storeys (src/render/fabric/streets67.ts):
      // by the outline, so that the houses of a terrace are of one street.
      if (streets && !cover.inside(idx)) {
        const own = outlineCcw(bData.r, bData.w);
        const st = streets.of(num, own.ring, (i) => wallFace(surfaces, own.ring[i]!, own.ring[(i + 1) % own.ring.length]!, own.party(i)).street);
        if (st) streetOf.set(idx, st);
      }
      const rule = this.input.era === '1967' && bData.r.length >= 4 && !cover.inside(idx) ? this.terraceOf(bData, num, streetSurfaces, given, streetOf.get(idx)?.line) : undefined;
      // Gull Britannia: (hall) the west end of Fore Street's row at Kingswear is the parish's hall, in place of the four
      // houses the rule makes there; the rest of the row is as the rule planned it (src/render/landmarks67/kingswearHall.ts).
      const hall = rule && withKingswearHall(num, rule, (e, n) => Math.max(surfaces.groundAt(e, n), surfaces.surfaceAt(e, n) ?? -Infinity));
      const terrace = hall?.terrace ?? rule;
      if (terrace) split.add(idx); // Gull Britannia: (facades) its houses are lower than its outline: it hides no wall
      if (!terrace) jobs.push({ bData, idx, num });
      else for (const house of hall ? terrace.houses.slice(0, -1) : terrace.houses) jobs.push({ bData: { ...bData, r: house.ring as [number, number][], w: house.w, s: 'g', d: house.d, b: house.b, e: house.e, t: house.t, f: house.f }, idx, num: house.k, house, terrace });
      if (hall) for (const x of hall.blocks) jobs.push({ bData: { ...bData, r: x.ring, w: x.w }, idx, num, hall: x.spec });
    });
    // Gull Britannia: (platforms, D134) beyond the towns' grid no shelf is cut: each house is raised to stand a storey
    // over the highest ground along its walls instead, every house of a group that touch by the most any of them needs
    // (src/render/layout67/hillLift.ts). By outline, before the terrace rule: a terrace's houses rise together.
    const offLift =
      this.input.era === '1967'
        ? groupLifts(
            f.buildings.map((x, i) => {
              // (A listed house keeps the heights its entry gives, and so does every house touching it, a landmark or a perch.)
              if (x.r.length < 3 || notABuilding(x.r)) return undefined;
              let a = 0;
              for (let i = 0; i < x.r.length; i++) a += x.r[i]![0] * x.r[(i + 1) % x.r.length]![1] - x.r[(i + 1) % x.r.length]![0] * x.r[i]![1];
              // Inside the grid, by less: there the shelf has freed what it could (HILL_LIFT.mostInGrid).
              const off = offTheGrid(this.input.town?.spec, x.r);
              const fixed = !!landmarkFor(x.r) || perched(x.r) || !!listedHouse(x.k ?? i);
              return { ring: a >= 0 ? x.r : [...x.r].reverse(), eaves: x.s ? (x.e ?? x.t) : x.t, fixed, ...(off ? {} : { most: HILL_LIFT.mostInGrid }) };
            }),
            (e, n) => faceGround(surfaces, e, n),
          )
        : [];
    // Gull Britannia: (storeys) an ordinary house has at least the storeys of its street (src/render/fabric/streets67.ts,
    // R-5): the data's 6.9 m from base to top is a default, and left one row of windows on streets of three. Its floors are
    // agreed with its neighbours' first (rows.ts agreeFloors). A terrace's houses are raised in its plan (terraceOf), a
    // wall between two of them being cut to the lower.
    const raisedAt = new Map<number, Raised & { floors: Floors }>();
    if (streets) {
      const all: Floors[] = [];
      // Gull Britannia: (level12) a level row (Terrace.stand) stands as the one long house it was: its outline once, by its first house.
      const whole = jobs.flatMap((j) => (!j.terrace?.stand ? [j] : j.house!.i === 0 ? [{ ...j, bData: buildings[j.idx]!, num: buildings[j.idx]!.k ?? j.idx, house: undefined }] : []));
      for (const { bData, idx, num, house, part } of whole) {
        if (house || part !== undefined || bData.r.length < 3 || cover.inside(idx) || landmarkFor(bData.r)) continue;
        const l = listedHouse(num);
        const line = streetOf.get(idx)?.line;
        if (!l && !line) continue;
        const { ring, party } = outlineCcw(bData.r, bData.w);
        const own = { ring, b: bData.b, eaves: bData.s ? (bData.e ?? bData.t) : bData.t, t: bData.t, party };
        const stays = perched(ring);
        const fit = fitBuilding(own, surfaces, stays);
        const eaves = own.eaves + Math.max(fit.lift, offLift[idx] ?? 0);
        const datum = l?.datum ?? STREET_HOUSES[num]?.datum ?? fit.datum;
        const storey = l?.storeys ? Math.max(2.3, (eaves - datum) / l.storeys) : bData.f ? Math.max(2.4, (own.eaves - bData.b) / bData.f) : STOREY_M;
        const raised = l || stays || fit.main < 0 ? undefined : raiseTo(line, { num, kind: bData.c, area: ringAreaOf(ring), level: fit.faces[fit.main]!.level!, datum, eaves, storey });
        const street = fitBuilding(own, streetSurfaces, true);
        const edges = ring.flatMap((p, i) => (party(i) ? [] : [{ a: p, b: ring[(i + 1) % ring.length]!, ground: (street.faces[i]!.g0 + street.faces[i]!.g1) / 2, main: i === fit.main }]));
        // Its ground floor no lower than the pavement at the low end of its front, where its door is (doorBays: 0.05 m under at most).
        const front = fit.main < 0 ? undefined : fit.faces[fit.main]!;
        const frontLen = fit.main < 0 ? 1 : Math.hypot(...[0, 1].map((k) => ring[(fit.main + 1) % ring.length]![k]! - ring[fit.main]![k]!));
        const doorAt = front && Math.min(front.g0, front.g1) + Math.abs(front.g1 - front.g0) * Math.min(1, 1.6 / frontLen);
        const onStreet = raised && doorAt !== undefined && doorAt > datum && doorAt < datum + 0.5 ? doorAt : datum;
        const floors: Floors = { edges, datum: onStreet, storey: raised?.storey ?? storey, weight: l ? 2 : 1, ...(raised ? { raised: raised.storeys } : {}) };
        all.push(floors);
        if (raised) raisedAt.set(idx, { ...raised, floors });
      }
      agreeFloors(all);
      for (const r of raisedAt.values()) r.eaves = Math.max(r.eaves, eavesOver(r.floors.datum, r.floors.storey, r.storeys));
    }
    // Gull Britannia: (sides) the ordinary houses' blank side walls as they are made, with where each one's vertices are, for the
    // openings they are given when every roof of the town is up (src/render/fabric/sideWalls.ts); and the stacks.
    const blanks = new Map<string, BlankWall & { at: { t: { face: number[]; gnd: number[] }; from: number; to: number }[] }>();
    const stackTops: { at: [number, number]; top: number }[] = [];
    const roofed = new Set<number>();
    // Gull Britannia: (walls12; as functions by level12, so that a level row's outline is asked once for all its houses)
    interface FloorsOf { pts: readonly (readonly [number, number])[]; party: (i: number) => boolean; fit: ReturnType<typeof fitBuilding>; runs: ReturnType<typeof runsOf>; rowEdges: RowEdge[]; eaves: number; /** On a street of the table. */ ruled: boolean; /** With a level of its own from its terrace. */ own: boolean }
    // Gull Britannia: (walls12, H-4, D377) a house on no street of the table, with no line of its own and no shop, 4 m or more from floor
    // to eaves and with one row of windows for want of 5 m: its storeys go down to 2.4 m where that makes the second row (or
    // as many as the data counts). Its neighbours in the row are asked after it, so the rows stay in line. Drawing only.
    const letUp = ({ pts, party, fit, runs, rowEdges, eaves, ruled }: FloorsOf, datum: number, storey: number, floors: number | undefined, tidal: boolean): { datum: number; storey: number } => {
      // (H-8) Its ground floor first: on no street, or under its street's pavement, it is let up to the ground at its door.
      const at = tidal ? datum : doorLevel(pts.flatMap((p, i) => {
        const q = pts[(i + 1) % pts.length]!;
        return party(i) || (fit.main >= 0 && !fit.faces[i]!.street) ? [] : [{ profile: faceProfile(waySurfaces, p, q), len: Math.hypot(q[0] - p[0], q[1] - p[1]), runLen: runs.len[i]!, from: runs.start[i]! }];
      }), datum, eaves);
      const own = { datum, storey };
      // (A street of the table has given its houses their storeys: such a house is only let up, and keeps its rows.)
      const tries = [at, datum].map((d) => ({ datum: d, storey: ruled ? storey : (lowStorey(eaves - d, storey, floors) ?? storey) }));
      const most = Math.max(...tries.map((x) => rowsUnder(eaves - x.datum, x.storey)));
      // Of the floors with the most rows, those that end up in line with what is built beside them; its own where none does.
      const met = (x: typeof own) => {
        const to = rows.align(rowEdges, x.datum, x.storey, eaves);
        return rows.outOfLine(rowEdges, to.datum, to.storey, eaves);
      };
      const least = met(own);
      const pick = tries.find((x) => rowsUnder(eaves - x.datum, x.storey) === most && met(x) <= least) ?? own;
      return pick;
    };
    // Gull Britannia: (walls12, H-8) a house whose road runs a floor below the data's base has its ground floor there: the storey
    // lines stay as they are and are counted from one lower, so that the door is on the road (Warfleet's 3595 and 3600).
    const floorOnRoad = ({ pts, fit, runs, rowEdges, eaves, ruled, own }: FloorsOf, datum: number, storey: number): number => {
      const a = pts[fit.main]!;
      const q = pts[(fit.main + 1) % pts.length]!;
      const prof = faceProfile(waySurfaces, a, q);
      const len = Math.hypot(q[0] - a[0], q[1] - a[1]);
      const at = (d: number, steps: number) => doorBaysOn(prof, runs.start[fit.main]!, len, runs.len[fit.main]!, d, eaves).length > 0 || rampDoorBayOn(prof, runs.start[fit.main]!, len, runs.len[fit.main]!, d, eaves, steps) !== undefined;
      if (!at(datum, STREET_STEPS_M)) {
        // A floor down; a floor up, where the street runs over the data's base (the upper end of Kingswear's terrace over the
        // yard); or a floor down and let up to the pavement by less than a metre, every line with it.
        const let_ = doorLevel([{ profile: prof, len, runLen: runs.len[fit.main]!, from: runs.start[fit.main]! }], datum - storey, eaves);
        const d = [datum - storey, datum + storey, let_].find((x) => eaves - x >= LOW_STOREY_LEAST && at(x, WAY_IN_STEPS_M));
        if (d !== undefined && rowsUnder(eaves - d, storey) >= 2 && rows.outOfLine(rowEdges, d, storey, eaves) <= rows.outOfLine(rowEdges, datum, storey, eaves) && (d !== let_ || (!own && !ruled))) return d;
      }
      return datum;
    };
    // Gull Britannia: (level12) how the long house a level row was would have met its street: every house of it has its lift and floors.
    const stands = new Map<number, { lift: number; datum: number; storey: number }>();
    const standOf = (idx: number, houses: Terrace['houses']): { lift: number; datum: number; storey: number } => {
      const known = stands.get(idx);
      if (known) return known;
      const o = buildings[idx]!;
      const { ring, party } = outlineCcw(o.r, o.w);
      const own = { ring, b: o.b, eaves: o.s ? (o.e ?? o.t) : o.t, t: o.t, party };
      const fit = fitBuilding(own, surfaces, perched(ring));
      const up = Math.max(0, (offLift[idx] ?? 0) - fit.lift);
      const raised = raisedAt.get(idx);
      const lift = Math.max(fit.lift + up, (raised?.eaves ?? -Infinity) - own.eaves);
      const eaves = houses[0]!.e + lift; // (a flat top's row has its eaves half a roof under it)
      const street = fitBuilding(own, streetSurfaces, true);
      const edges = ring.flatMap((p, i) => (party(i) ? [] : [{ a: p, b: ring[(i + 1) % ring.length]!, ground: (street.faces[i]!.g0 + street.faces[i]!.g1) / 2, main: i === fit.main }]));
      const c = [0, 1].map((k) => ring.reduce((a, p) => a + p[k]!, 0) / ring.length) as [number, number];
      const shop = inShopStreets(...c) && o.b < 7;
      const levels: FloorsOf = { pts: ring, party, fit, runs: runsOf(ring, (i, j) => party(i) === party(j)), rowEdges: edges, eaves, ruled: !!streetOf.get(idx), own: false };
      const base = { datum: fit.main >= 0 ? fit.datum : fit.datum + up, storey: o.f ? Math.max(2.4, (own.eaves - o.b) / o.f) : STOREY_M };
      let first = raised || shop ? base : letUp(levels, base.datum, base.storey, o.f, false);
      // Its one floor stands where the most of its houses have a way in: at the long house's one door, the houses up the slope from it
      // stood with their floors in the grass. Up by ROW_UP_M at most, no row of windows lost and no neighbour's line left.
      if (!raised && !shop) {
        const walls = houses.map((h) => {
          const rr = runsOf(h.ring, (i, j) => h.w[i] === h.w[j]);
          return h.ring.flatMap((p, i) => {
            const q = h.ring[(i + 1) % h.ring.length]!;
            const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
            return h.w[i] === '1' || len < 1.2 ? [] : [{ prof: faceProfile(waySurfaces, p, q), len, run: rr.len[i]!, from: rr.start[i]! }];
          });
        });
        const doors = (d: number) => walls.filter((ws) => ws.some((w) => doorBaysOn(w.prof, w.from, w.len, w.run, d, eaves).length > 0 || rampDoorBayOn(w.prof, w.from, w.len, w.run, d, eaves, WAY_IN_STEPS_M) !== undefined)).length;
        const has = rowsUnder(eaves - first.datum, first.storey);
        const out = rows.outOfLine(edges, first.datum, first.storey, eaves);
        let most = doors(first.datum);
        const from = first.datum;
        for (let up = 0.15; up <= ROW_UP_M && most < houses.length; up += 0.15) {
          const d = from + up;
          const storey = levels.ruled ? first.storey : (lowStorey(eaves - d, first.storey, o.f) ?? first.storey);
          const n = doors(d);
          if (n <= most || eaves - d < LOW_STOREY_LEAST || rowsUnder(eaves - d, storey) < has || rows.outOfLine(edges, d, storey, eaves) > out) continue;
          most = n;
          first = { datum: d, storey };
        }
      }
      const line = raised?.floors ?? rows.align(edges, first.datum, first.storey, eaves);
      rows.add(edges, line.datum, line.storey);
      const datum = raised || shop || fit.main < 0 ? line.datum : floorOnRoad(levels, line.datum, line.storey);
      const kept = o.f && !raised ? keepStoreys(eaves - datum, line.storey, o.f) : undefined;
      const it = { lift, datum, storey: kept ?? line.storey };
      stands.set(idx, it);
      return it;
    };
    jobs.forEach(({ bData, idx, num, house, terrace, part, hall }, job) => {
      const ring = bData.r;
      if (ring.length < 3) return;
      if (cover.inside(idx)) return;
      // A landmark may correct the data's heights where photographs show them wrong (src/render/landmarks.ts).
      // Gull Britannia: (the lead, O-22) the College is a landmark drawn as its ranges: each range has the landmark's
      // walls, slate and windows, and its own roof (not the slopes round a flat top the whole outline was given).
      const whole = part !== undefined ? landmarkFor(buildings[idx]!.r) : undefined;
      const ranged = whole?.id === 'brnc' ? whole : undefined;
      const spec = hall ?? landmarkFor(ring) ?? ranged; // Gull Britannia: (hall) or the look its job carries
      const hSpec = spec?.heights;
      const b0 = hSpec ? { ...bData, b: hSpec.base, t: hSpec.top, e: hSpec.eaves } : bData;
      // Gull Britannia: (the lead, O-11) a listed house drawn as its entry describes it (src/render/fabric/listed.ts).
      // A house of a listed row takes the row's line (its number is the outline's, which a house's own is not).
      // One of its houses may have its own walling (`houses`; its own storeys are in the terrace's plan).
      const row = this.input.era === '1967' && !spec && house ? listedHouse(bData.k ?? idx) : undefined;
      const listed = this.input.era === '1967' && !spec ? (house ? row && listedRowHouse(row, house.i) : listedHouse(num)) : undefined;
      let b = b0;
      const cx = ring.reduce((a, p) => a + p[0], 0) / ring.length;
      const cn = ring.reduce((a, p) => a + p[1], 0) / ring.length;
      const key = `${Math.floor(cx / 800)},${Math.floor(cn / 800)}`;
      let t = tiles.get(key);
      if (!t) tiles.set(key, (t = { pos: [], nor: [], col: [], wall: [], gnd: [], face: [] }));
      const T = t;
      // Landmarks as themselves (src/render/landmarks.ts); churches and chapels in stone with tall windows; the
      // marina buildings at Noss; shopfronts on the named buildings of the town streets.
      // The yacht club (src/render/rdyc.ts), Bayard's Cove Fort and the Royal Dart with its wing
      // (src/render/royalDart.ts) are modelled as themselves, added after the loop.
      // Gull Britannia: (passages) the Old Battery is drawn hollow, its casemates, passage and magazine open to the gull
      // (src/render/landmarks67/passages.ts, its plan in src/gull/game/passages.ts): not as the builder's block.
      if (this.input.era === '1967' && spec?.id === OLD_BATTERY_ID) {
        this.batteryInside = buildOldBattery(kit, ring, b0.b).inside;
        return;
      }
      if (spec && (MODELLED.has(spec.id) || (this.input.era === '1967' && MODELLED_1967.has(spec.id)))) return; // handoff: (landmarks)
      // The Hindostan is a moored ship that OSM maps as a building: drawn as a ship below (buildShips).
      if (MOORED_SHIPS.has(b.n ?? '')) return;
      // Footprints in the river that are not buildings (src/render/landmarks.ts NOT_BUILDINGS).
      if (notABuilding(ring)) return;
      const church = !spec && (b.c === 'church' || /\bchurch\b|^st\.? |^saint /i.test(b.n ?? ''));
      const chapel = !spec && !church && (b.c === 'chapel' || /chapel/i.test(b.n ?? ''));
      const ce0 = ring.reduce((a, p) => a + p[0], 0) / ring.length;
      const cn0 = ring.reduce((a, p) => a + p[1], 0) / ring.length;
      const noss = !spec && Math.hypot(ce0 - NOSS.centre[0], cn0 - NOSS.centre[1]) < NOSS.radius && b.b < 8;
      const town = TOWNS.some((t) => ce0 >= t.eMin && ce0 <= t.eMax && cn0 >= t.nMin && cn0 <= t.nMax);
      const shop = !spec && !church && !chapel && !!b.n && town && b.b < 8 && (b.c === null || b.c === 'retail' || b.c === 'commercial') && !notAShop(b.n); // Gull Britannia: civic buildings and inns are not shops
      const look: Look | undefined = (ranged ? { ...ranged, shape: undefined, parapet: undefined } : spec) ?? (noss ? NOSS.look : church || chapel ? { walls: 0x8a8378, roof: 0x3d4148, win: WIN.tall, shape: 'g' } : undefined);
      const landmark = !!look;
      // Gull Britannia: (sides) flat-topped, as the roof below is chosen: such a block is not hung with slate (facade.ts).
      const flatTopped = !terrace && (b.s ?? (ring.length <= 8 && ringAreaOf(ring) <= 400 && b.t - b.b >= 3.5 && b.c !== 'garage' ? 'h' : 'f')) === 'f';
      // The facade (src/render/fabric/facade.ts): a landmark's own colours, else the 1967 palette and a finish.
      // Gull Britannia: (terraces) the houses of one terrace share its walling and roof; a painted front's colour is its own.
      const facadeOf = { storeys: (b.t - b.b) / STOREY_M, shop, garage: b.c === 'garage', street: listed ? undefined : streetOf.get(idx)?.line, flat: !listed && flatTopped }; // Gull Britannia: (storeys) its street's walling
      const choice0 = look ? undefined : terrace ? terraceFacadeFor(terrace.houses[0]!.k, num, facadeOf, terrace.houses.map((x) => x.k)) : facadeFor(num, facadeOf);
      const choice = choice0 && listed ? listedFacade(choice0, listed, house?.i) : choice0;
      const wall = look ? (lin(look.walls).map((c) => c * 0.72) as [number, number, number]) : choice!.wall;
      const roof = look ? lin(look.roof) : SLATED_BLOCKS.has(num) ? slateRoof(num) : choice!.roof; // handoff: (blocks)
      // Windows (the integer part is the style, src/render/landmarks.ts WIN; the fraction seeds which are lit).
      const style = look ? look.win : b.c === 'garage' ? WIN.none : WIN.sash;
      const seed = choice?.seed ?? (num * 37) % 97; // Gull Britannia: (storeys) a row of one design has its street's windows and joinery
      const winFlag = style === WIN.none ? 0 : style + seed / 100;
      // Roof overrides: a gable along the long axis (churches, chapels: low walls, steep roof, the data's top
      // kept for a tower), flat (castles, modern buildings), or slopes round a flat top (BRNC's ranges).
      const ccwRing = (() => {
        let a = 0;
        for (let i = 0; i < ring.length; i++) a += ring[i]![0] * ring[(i + 1) % ring.length]![1] - ring[(i + 1) % ring.length]![0] * ring[i]![1];
        return (a >= 0 ? [...ring] : [...ring].reverse()) as [number, number][];
      })();
      if (look?.shape === 'g' && b0.t - b0.b > 3) {
        // Gull Britannia: (the lead, O-11) or on the bearing its look gives, where the outline is nearly square.
        const bearing = look.ridgeDeg ?? longAxisDeg(ring);
        const t = (bearing * Math.PI) / 180;
        const across = ring.map(([e, n]) => e * Math.cos(t) - n * Math.sin(t));
        const width = Math.max(...across) - Math.min(...across);
        const eavesG = hSpec?.eaves ?? b0.b + Math.min(8, Math.max(4, 0.45 * (b0.t - b0.b)));
        b = { ...b0, s: 'g', d: bearing, e: eavesG, t: Math.min(b0.t, eavesG + 0.35 * width) };
        if (church && b0.r.length >= 4) {
          // A tower at the west end, as most parish churches have (E: position and size).
          const along = ring.map(([e, n]) => e * Math.sin(t) + n * Math.cos(t));
          const lo = Math.min(...along);
          const hi = Math.max(...along);
          const westIsLo = Math.sin(t) > 0;
          const endAlong = westIsLo ? lo + 3 : hi - 3;
          const mid = across.reduce((a, x) => a + x, 0) / across.length;
          const at: [number, number] = [endAlong * Math.sin(t) + mid * Math.cos(t), endAlong * Math.cos(t) - mid * Math.sin(t)];
          const top = b0.b + Math.min(30, Math.max(b0.t - b0.b, 2.2 * (eavesG - b0.b)));
          buildExtra(kit, { kind: 'tower', at, w: 5, d: 5, bearingDeg: bearing, fromM: b0.b, toM: top, top: 'battlements', walls: 0x8a8378, dressing: 0x9d978b });
        }
      } else if (look?.shape === 'f') b = { ...b0, s: 'f' };
      // Gull Britannia: (the lead, O-11) a landmark hipped by its entry, from the eaves its heights give.
      else if (look?.shape === 'h' && hSpec) b = { ...b0, s: 'h' };
      // Gull Britannia: (storeys, R-7) Duke Street's three fronts of the 1950s have a flat roof behind a low parapet.
      if (!look && !listed && !house && facadeOf.street?.make === 'plain' && b.s === 'g') {
        const flat = (b.e ?? b.t) + 0.3;
        b = { ...b, s: 'f', e: flat, t: flat };
      }
      if (look) {
        // On a roof sloping up from the parapet ('p'), the parapet stands at the eaves.
        const top = look.shape === 'p' ? b.t - (look.roofDrop ?? 3) : b.t;
        if (look.parapet === 'battlements' || look.parapet === 'corbelled-battlements') battlements(kit, ccwRing, top, look.walls, look.parapet === 'corbelled-battlements', look.parapetCoping, undefined, look.parapetCoping === undefined); // Gull Britannia (agent landmarks2): a coping
        // (A landmark in ranges has its extras once, from the whole building's base, top and outline.)
        if (spec?.extras && !ranged) {
          for (const x of spec.extras(b0.b, b0.t, ccwRing)) buildExtra(kit, x);
        } else if (ranged?.extras && part === 0) {
          const all = buildings[idx]!;
          for (const x of ranged.extras(all.b, all.t, all.r as [number, number][])) buildExtra(kit, x);
          collegeDetails(kit);
        }
      }
      // Counter-clockwise (in e, n) so that wall normals face out; party-wall flags follow the ring.
      let area = 0;
      for (let i = 0; i < ring.length; i++) {
        const [e0, n0] = ring[i]!;
        const [e1, n1] = ring[(i + 1) % ring.length]!;
        area += e0 * n1 - e1 * n0;
      }
      const ccw = area >= 0;
      const pts = ccw ? ring : [...ring].reverse();
      const flags = b.w ? (ccw ? [...b.w] : [...b.w].reverse().slice(1).concat([...b.w].reverse()[0]!)) : [];
      const party = (i: number) => flags[i] === '1';
      // Gull Britannia: (facades) the straight fronts of the outline (src/render/fabric/bays.ts): the window grid runs on
      // along a front with vertices on it, and across a gable end cut at its ridge, and starts again at a real corner.
      const runs = runsOf(pts, (i, j) => party(i) === party(j));
      // Roof: from the data (gable along the ridge bearing, hip, flat), else the older rule (hip on small simple
      // footprints).
      const shape = b.s ?? (!landmark && pts.length <= 8 && Math.abs(area) / 2 <= 400 && b.t - b.b >= 3.5 && b.c !== 'garage' ? 'h' : 'f');
      const eaves0 = b.s ? (b.e ?? b.t) : b.t;
      // Storeys from the data's floor count when there is one: the window grid is scaled to them.
      let storeyScale = b.f ? STOREY_M / Math.max(2.4, (eaves0 - b.b) / b.f) : 1;
      // How the building meets its street (src/render/fabric/streetFit.ts): storeys counted from the pavement at its
      // street front, the house raised where its front would otherwise have its eaves at the pavement, walls down to
      // the lowest ground round them. Landmarks and buildings a mission perches on keep their heights.
      // Gull Britannia: (the lead, O-11) a listed row given its level keeps its houses' heights too: the road along its
      // back is no front of theirs (Roseville Street's row, with a lane four metres up behind it).
      let fit = fitBuilding({ ring: pts, b: b.b, eaves: eaves0, t: b.t, party }, surfaces, landmark || perched(pts) || (!!house && (row?.level !== undefined || !!terrace?.stand)));
      const stand = terrace?.stand ? standOf(idx, terrace.houses) : undefined; // Gull Britannia: (level12)
      if (stand) {
        fit = { ...fit, lift: stand.lift, datum: stand.datum };
        storeyScale = STOREY_M / stand.storey;
      }
      // Gull Britannia: (platforms, D134) beyond the towns' grid, raised by its group's lift (`offLift`, above) where the
      // street fit has not raised it as far. Its ground floor rises with it where it has no street to take it from.
      // (the lead) A house on a street keeps its ground floor at its pavement and is the taller for it, as a house on
      // these hills is (three storeys to the street, one to the hill behind): raised with its roof, the ground floor
      // of 152 houses stood 2 to 4 m over their pavements, with no door and a blank wall under the first windows.
      const want = offLift[idx];
      if (want !== undefined && !landmark && !stand && want > fit.lift) {
        const up = want - fit.lift;
        fit = { ...fit, lift: want, datum: fit.main >= 0 ? fit.datum : fit.datum + up };
      }
      const streetFit = fitBuilding({ ring: pts, b: b.b, eaves: eaves0, t: b.t, party }, streetSurfaces, true);
      const wasEaves = eaves0 + fit.lift;
      const raised = !look && !listed && !house && part === undefined ? raisedAt.get(idx) : undefined; // Gull Britannia: (storeys) to its street's storeys
      if (raised && raised.eaves > wasEaves) fit = { ...fit, lift: raised.eaves - eaves0 };
      // Gull Britannia: (facades) the ground between two fronts is the street's, as the roads left it (below).
      const rowEdges = pts.flatMap((p, i) => (party(i) ? [] : [{ a: p, b: pts[(i + 1) % pts.length]!, ground: (streetFit.faces[i]!.g0 + streetFit.faces[i]!.g1) / 2, main: i === fit.main }]));
      if (fit.lift > 0) b = { ...b, t: b.t + fit.lift, e: b.e !== undefined ? b.e + fit.lift : undefined };
      const eaves = eaves0 + fit.lift;
      // Gull Britannia (kingswear4): a house on a level terrace counts its storeys from the terrace's one level, and the
      // row is already in line (src/render/fabric/terrace.ts House.datum).
      let datum = listed?.datum ?? hSpec?.datum ?? house?.datum ?? fit.datum;
      const foot = fit.foot;
      // Gull Britannia: (the lead, O-16) a house with a wall in the tide stands on a river wall (streetFit.ts, "at the
      // tide"): its walls believe the river wall's top at the river, and without a street to take its ground floor
      // from, that is its ground floor. Drawing only. Landmarks are drawn by their own entries.
      const tidal = this.input.era === '1967' && !look && listed?.datum === undefined && /* (kingswear7) a listed house's own level is its ground's */ wallInTide(pts, surfaces, party) >= TIDAL_MIN_M;
      const believed = tidal ? tideSurfaces : sillSurfaces; // Gull Britannia: (platforms) clear of the ground as drawn
      if (tidal && fit.main < 0 && listed?.datum === undefined && hSpec?.datum === undefined && house?.datum === undefined) datum = Math.max(datum, RIVER_WALL_ODN);
      if (tidal) this.tidalBuilt.push(num);
      // Gull Britannia: (the lead, O-11) a listed house's storeys are its entry's, counted from its street to its eaves
      // (and a landmark's, where its heights give them).
      // (A listed row's houses are as many storeys as its entry counts by the terrace's plan, and line up with their
      // neighbours as any terrace's do.)
      const ownLines = !house && (listed?.storeys !== undefined || listed?.datum !== undefined || hSpec?.datum !== undefined);
      const ownStoreys = house ? undefined : (listed?.storeys ?? hSpec?.storeys);
      if (ownStoreys) storeyScale = STOREY_M / Math.max(2.3, (eaves - datum) / ownStoreys);
      // Gull Britannia: (walls12) whether it is a shop by rule, asked here for the storeys; the rule is told below, at the shops.
      const shopFront = !look && fit.main >= 0 && b.c !== 'garage' && (shop || (inShopStreets(ce0, cn0) && b.b < 7 && hash01(num, 41) < 0.5)) && !notAShop(b.n, num); // Gull Britannia: nor by street
      const levels: FloorsOf = { pts, party, fit, runs, rowEdges, eaves, ruled: !!streetOf.get(idx), own: house?.datum !== undefined };
      const plain = this.input.era === '1967' && !look && !listed && !raised && !stand && !shopFront && winFlag > 0 && !SHED_CLASSES.has(b.c ?? '');
      if (plain && house?.datum === undefined && !tradeOf(bData.k ?? idx, house?.i)) {
        const got = letUp(levels, datum, STOREY_M / storeyScale, house ? undefined : b.f, tidal);
        datum = got.datum;
        storeyScale = STOREY_M / got.storey;
      }
      // Gull Britannia: (facades) a house whose front goes straight on from a neighbour's takes the neighbour's storey
      // lines, stepped by the ground between them (src/render/fabric/rows.ts): drawing only, no height changes.
      if (!look && house?.datum === undefined && !stand) {
        // Gull Britannia: (the lead, O-44) the ground between two fronts is the street's, as the roads left it: behind a
        // row the houses' shelves are level where the hill fell, and read on them 22 more pairs of neighbours came
        // out of line (tests/fabric/facadeAudit.test.ts).
        const aligned = ownLines ? { datum, storey: STOREY_M / storeyScale } : (raised?.floors ?? rows.align(rowEdges, datum, STOREY_M / storeyScale, eaves));
        datum = aligned.datum;
        storeyScale = STOREY_M / aligned.storey;
        rows.add(rowEdges, datum, aligned.storey);
      }
      if (plain && !tidal && fit.main >= 0) datum = floorOnRoad(levels, datum, STOREY_M / storeyScale);
      // Gull Britannia: (the lead, O-73) a house keeps the floors the data counts for it when its street has moved a
      // hand (streetFit.ts keepStoreys): storeys lower by 3 per cent at most. Not a listed house's, whose bays and
      // dormers are solid at its storeys, nor a landmark's.
      if (b.f && !look && !listed && !raised && !stand) {
        const kept = keepStoreys(eaves - datum, STOREY_M / storeyScale, b.f);
        if (kept !== undefined) storeyScale = STOREY_M / kept;
      }
      // Gull Britannia: (storeys) the house as built, for the tests and the record (docs/1967/storeys.md).
      this.housesBuilt.push({
        num, idx, house: house?.i, part, ring: pts, line: streetOf.get(idx)?.line.id, listed: !!listed, landmark: !!look, kept: !!look || perched(pts), kind: b.c, name: b.n,
        shape, main: fit.main, level: fit.main >= 0 ? fit.faces[fit.main]!.level : undefined, datum, storey: STOREY_M / storeyScale, eaves, top: b.t, was: wasEaves - (house?.up ?? 0), finish: choice?.finish, side: choice?.side.finish, ...(stand ? { stand: true } : {}),
      });
      if (!house && !hall) storeyLines.set(idx, { datum, storey: STOREY_M / storeyScale, eaves });
      else if (house && ccw) { // Gull Britannia: (hall) one block of a row gives the row's outline no storey lines
        const hs = houseLines.get(idx) ?? [];
        hs.push({ ring: pts as [number, number][], cut: house.cut, base: b.b, lines: { datum, storey: STOREY_M / storeyScale, eaves } });
        houseLines.set(idx, hs);
      }
      roofed.add(idx); // Gull Britannia: (sides)
      let hung: Float32Array | undefined; // Gull Britannia: (houses2) what the kit hangs on this house, for its gutters to stop at
      // handoff: (bays) Gull Britannia: the bays and gables of a few houses nobody listed, on the house as its street's
      // rule draws it (src/render/fabric/listed.ts HUNG_HOUSES).
      const hangs = this.input.era === '1967' && !spec && !listed && !house && part === undefined ? hungHouse(num) : undefined;
      const extras = listed?.extras ?? hangs?.extras;
      if (extras) {
        const from = kit.pos.length;
        // Its bays and dormers (solid), its balcony and bargeboards (drawing only), at the levels just found. The kit
        // darkens a colour as a wall's paint is darkened; a roof's is not, so the roof's is lifted to match.
        const roofHex = new THREE.Color(...(roof.map((c) => Math.min(1, c / 0.72)) as [number, number, number])).getHex(THREE.SRGBColorSpace);
        const wallHex = listed?.front.wall ?? new THREE.Color(...((choice?.wall ?? [0.6, 0.6, 0.55]).map((c) => Math.min(1, c / 0.72)) as [number, number, number])).getHex(THREE.SRGBColorSpace);
        for (const x of extras({ datum, storey: STOREY_M / storeyScale, eaves, top: b.t, wall: wallHex, roof: roofHex, ground: (p0, p1) => faceProfile(waySurfaces, p0, p1) }, ccwRing, house?.i ?? part)) buildExtra(kit, x); // Gull Britannia: (walls12) and the ground its walls believe
        if (kit.pos.length > from) hung = Float32Array.from(kit.pos.slice(from));
      }

      // Shops on the ground floor of the old towns' street fronts: the named ones, and about half the others in the
      // low streets by the water (E: which buildings; the trades are generic, src/render/fabric/facade.ts TRADES).
      // Gull Britannia: (the lead, 10 Dec) only the low streets by the water. Round "shopfronts" let Kingswear's hillside
      // houses in as well and nine came out as shops (a greengrocer 23 m long, two booksellers) on the residential
      // streets above the Yacht Club; Kingswear's few shops of 1967 stood in the Square, and no source at hand says
      // which houses they were, so its fronts stay houses until one does (the Square's own fronts are landmarks).
      // Gull Britannia: (shopfronts) a landmark drawn with a shop floor of its own (the Butterwalk's) has goods in its
      // windows too, under its own fascia (no lettering); the Royal Castle's navy front is the hotel's bar (veiled).
      const lookShop = !!look && fit.main >= 0 && (style === WIN.shopfront || style === WIN.timberDark || style === WIN.timberLight);
      // Gull Britannia: (the lead, O-11) a listed shop's front that its entry names by the way it faces (the Quay's west
      // side, whose road runs along the Boat Float) is a shop's front too. It makes no shop: only a shop by rule has one.
      // A wall it names as its back is not one, street or no.
      const edgeFaces = (i: number, to: readonly number[] | undefined) => {
        if (!to) return false;
        const q = pts[(i + 1) % pts.length]!;
        const brg = (Math.atan2(q[1] - pts[i]![1], -(q[0] - pts[i]![0])) * 180) / Math.PI;
        return to.some((d) => facesBearing(brg, d));
      };
      // Gull Britannia: (walls12) an opened wall in one piece from end to end, as it was drawn blank (no vertex moves), and what it looks out over.
      const openProfile = (p: [number, number][], over: number | undefined): [number, number][] => [[0, over ?? p[0]![1]], [1, over ?? p[p.length - 1]![1]]];
      const edgeOver = (i: number) => Object.entries(OWN_WALLS[num]?.over ?? {}).find(([d]) => edgeFaces(i, [+d]))?.[1];
      const alsoFront = (i: number) => edgeFaces(i, listed?.also?.map((x) => x.faces));
      const ruleEdges = pts.flatMap((p, i) => (((fit.faces[i]?.street && !edgeFaces(i, listed?.back)) || alsoFront(i)) && !party(i) ? [{ a: p, b: pts[(i + 1) % pts.length]!, i }] : []));
      // Each shop's trade and front, stepped past its neighbours' (src/render/fabric/shops.ts).
      const dealt = (shopFront || lookShop) && ruleEdges.length ? shops.take(num, ruleEdges, { noName: lookShop, trade: listed?.shop }) : undefined;
      // Gull Britannia: (trades, O-104) a house the record names has its own trade over what chance dealt it, and a front on
      // the walls its line gives, shop by rule or not (src/render/fabric/trades67.ts). It is drawing only and changes no
      // other house: the deal above is as it was, and the plans, which have the shop rule too, are not told.
      const record = this.input.era === '1967' && !lookShop ? tradeOf(bData.k ?? idx, house?.i) : undefined;
      const shopOf = record ? frontOf(num, record, dealt) : dealt;
      const recordWall = (i: number) => !!record?.faces && edgeFaces(i, record.faces);
      const shopEdges = record?.faces ? pts.flatMap((p, i) => (recordWall(i) && !party(i) ? [{ a: p, b: pts[(i + 1) % pts.length]!, i }] : [])) : ruleEdges;
      // Every shop has a door (owner's list, 9 Dec): its main street front first, a bay the ground allows; where none
      // does, the bay nearest the shop's floor (src/render/fabric/bays.ts shopDoorBayOn).
      let shopDoor: { edge: number; k: number } | undefined;
      if (shopOf) {
        const order = [...shopEdges].sort((x, y) => Number(alsoFront(y.i)) - Number(alsoFront(x.i)) || Number(y.i === fit.main) - Number(x.i === fit.main));
        for (const strict of [true, false]) {
          for (const { a, b: q, i } of order) {
            const len = Math.hypot(q[0] - a[0], q[1] - a[1]);
            const prof = faceProfile(surfaces, a, q);
            const from = runs.start[i]!;
            const ok = strict ? doorBaysOn(prof, from, len, runs.len[i]!, datum, eaves).filter((k) => k < 23) : [shopDoorBayOn(prof, from, len, runs.len[i]!, datum)].filter((k) => k >= 0 && k < 23);
            if (ok.length) {
              shopDoor = { edge: i, k: ok[Math.floor(hash01(num, 45) * ok.length)]! };
              break;
            }
          }
          if (shopDoor) break;
        }
        if (record?.faces) trades.fronts.push({ num, k: bData.k ?? idx, house: house?.i, ...shopOf, edges: shopEdges.map((x) => [x.a, x.b]), door: shopDoor, datum, scale: storeyScale });
        if (dealt) this.shopsBuilt!.push({ num, trade: shopOf.trade, look: shopOf.look, edges: shopEdges.map((x) => [x.a, x.b] as [[number, number], [number, number]]), door: shopDoor, ...(record && dealt && (dealt.trade !== shopOf.trade || dealt.look !== shopOf.look) ? { dealt } : {}) });
      }
      if (record) trades.add(record, { num, ring: pts, datum, scale: storeyScale, eaves, seed, colour: wall, profile: (a, q) => faceProfile(surfaces, a, q) }, kit);
      // Gull Britannia: (hollows) a house whose street is a ramp, with no bay level enough for a door on any of its street
      // walls, has it where the street comes nearest its floor, with steps up to it (src/render/fabric/bays.ts).
      let rampDoor: { edge: number; k: number } | undefined;
      if (!shopOf && !look && !tidal && fit.main >= 0) {
        let steps = Infinity;
        for (let i = 0; i < pts.length; i++) {
          if (!fit.faces[i]?.street || party(i)) continue;
          const a = pts[i]!;
          const q = pts[(i + 1) % pts.length]!;
          const len = Math.hypot(q[0] - a[0], q[1] - a[1]);
          const prof = faceProfile(believed, a, q);
          if (doorBaysOn(prof, runs.start[i]!, len, runs.len[i]!, datum, eaves).some((k) => k < 23)) {
            rampDoor = undefined;
            break;
          }
          const at = rampDoorBayOn(prof, runs.start[i]!, len, runs.len[i]!, datum, eaves);
          if (at && at.k < 23 && at.steps < steps) [rampDoor, steps] = [{ edge: i, k: at.k }, at.steps];
        }
        if (rampDoor) this.rampDoors.push({ num, e: ce0, n: cn0, steps });
      }
      // Dressings (quoins, string courses, a rusticated ground floor) on the street fronts, or on every wall of a
      // building without one.
      const dressings = FLAG.quoins | FLAG.strings | FLAG.rustic;
      const gableEdges = new Set<number>();
      // Gull Britannia: (houses) the gables with a stack; the plan of each wall's stairs' windows, larder and pipes
      // (src/render/fabric/wallPlan.ts), one a wall; and the back wall that always has a door where the ground lets it.
      const gableStacks = new Set<number>();
      const gableRise = new Map<number, number>();
      const plans = new Map<number, number>();
      const alone = (edge: number) => runs.run.filter((r) => r === runs.run[edge]).length === 1;
      let backEdge = -1;
      if (choice && winFlag > 0 && fit.main >= 0) {
        for (let i = 0; i < pts.length; i++) {
          if (party(i) || fit.faces[i]?.street || !alone(i) || runs.len[i]! < 3) continue;
          if ((backEdge < 0 || runs.len[i]! > runs.len[backEdge]!) && !cover.beside(idx, pts[i]!, pts[(i + 1) % pts.length]!, 1)) backEdge = i;
        }
      }
      // Gull Britannia: (walls12, H-3) the few buildings whose walls are given one by one (src/render/fabric/ownWalls.ts).
      const ownWalls = this.input.era === '1967' && choice && !house && part === undefined ? OWN_WALLS[num] : undefined;
      // Gull Britannia: (walls12, H-8) an ordinary house that may want a way in, when the last house is up.
      const wayHouse = this.input.era === '1967' && choice && Math.floor(winFlag) === WIN.sash && !(shopOf && shopDoor) && Math.abs(area) / 2 >= WAY_IN_AREA && !SHED_CLASSES.has(b.c ?? '') && !doorDrawn(num, house?.i) ? { num, datum, eaves, idx, dry: !tidal, walls: [] as (typeof wayHouses)[number]['walls'] } : undefined;
      if (wayHouse) wayHouses.push(wayHouse);
      const emitWall = (p0: [number, number], p1: [number, number], top0: number, top1: number, windowed: boolean, edge = -1) => {
        const opened = edge >= 0 && !!ownWalls?.open && edgeFaces(edge, ownWalls.open);
        const windows = windowed || opened;
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        if (len < 1e-6) return;
        if (cover.wallHidden(idx, p0, p1, Math.max(top0, top1), split)) return; // Gull Britannia: (facades) whole walls only
        // Gull Britannia: (terraces) a party wall between two houses of a terrace: nothing on the lower side of it, and
        // on the taller side only what shows above the neighbour's roof.
        const next = house && edge >= 0 ? house.next[edge] : undefined;
        // Gull Britannia: (facades) a 'hidden' party wall is built from the neighbour's roof up as well: where the
        // neighbour's roof is lower than this house's anywhere (a shallower house, a lower ridge) the gable showed a hole.
        const below = typeof next === 'number' ? terrace!.houses[next]! : next === 'hidden' ? acrossCut(terrace!.houses, house!, edge) : undefined;
        if (next === 'hidden' && !below) return;
        const bottom = (q: [number, number], top: number) => (below ? Math.min(roofAt(below, q), top) : foot);
        const nx = (p1[1] - p0[1]) / len;
        const nz = (p1[0] - p0[0]) / len;
        // Gull Britannia: (facades) u is the distance along the wall's run, and the run's length goes to the shader: it
        // fits whole bays to the run (src/render/fabric/bays.ts), so no window is cut by a corner.
        const runStart = edge >= 0 ? runs.start[edge]! + Math.hypot(p0[0] - pts[edge]![0], p0[1] - pts[edge]![1]) : 0;
        const runLen = edge >= 0 ? runs.len[edge]! : len;
        const u0 = runStart;
        const street = edge >= 0 && fit.faces[edge]?.street ? 1 : 0;
        // Gull Britannia: (the lead, O-11) a listed house's fronts are its street walls and the walls its entry names by the
        // way they face (`also`); a wall it names as its back takes the side's finish even on a street; every other wall
        // takes the side's (the rule gives it to one wall in three).
        const brg = (Math.atan2(nx, -nz) * 180) / Math.PI;
        const shown = windows ? listed?.also?.find((x) => facesBearing(brg, x.faces)) : undefined;
        const rear = !!listed?.back?.some((d) => facesBearing(brg, d));
        const ownFront = edge >= 0 && !!ownWalls && edgeFaces(edge, ownWalls.fronts);
        // A shop's wall: on a street, or a front the entry names; never a wall it names as its back.
        const shopWall = record?.faces ? recordWall(edge) : (!!street && !rear) || !!shown; // (trades) or the record's walls
        // Each wall's finish: the front's on street faces (and on all walls of a building without one); an exposed
        // party wall or a gable end in the building's side finish (bare rubble, slate-hanging or its render).
        const gable = !street && !shown && !ownFront && (!windows || gableEdges.has(edge));
        let colour = wall;
        let finish: number = FINISH.paint;
        let flags = 0;
        let wallStyle = winFlag;
        if (choice) {
          const side = ownFront || opened ? false : listed ? rear || (!shown && (gable || (!street && fit.main >= 0))) : gable || (!street && fit.main >= 0 && hash01(num, 50 + edge) < 0.35);
          colour = side ? choice.side.wall : choice.wall;
          finish = side ? choice.side.finish : choice.finish;
          if (shown?.finish !== undefined && listed) {
            finish = shown.finish;
            colour = paintOf(listed.front.wall);
          }
          if (gable && choice.gable) ({ wall: colour, finish } = choice.gable); // Gull Britannia: (storeys) slate-hung by its street
          if (ownFront && ownWalls?.finish !== undefined) finish = ownWalls.finish;
          // Gull Britannia: (storeys) the walls its entry hangs with slate.
          if (listed?.slate && !shown && (listed.slate === 'gables' ? gable : listed.slate.faces.some((d) => facesBearing(brg, d)))) {
            if (listed.slate !== 'gables' && listed.slate.above) finish = FINISH.slateAbove;
            else ({ wall: colour, finish } = { wall: SLATE_WALL, finish: FINISH.slate });
          }
          if (!street && !shown && finish === FINISH.stucco) finish = FINISH.paint;
          flags = (choice.flags & ~((street && !rear) || shown || ownFront || opened || fit.main < 0 ? 0 : dressings)) | (street || ownFront || opened ? (ownWalls?.flags ?? 0) : 0);
          if (gable) flags = (flags & ~dressings) | FLAG.gable;
          // Gull Britannia: (sides) a back with rows of windows is hung above its ground floor, and plastered below as such backs were:
          // hung from the eaves to the ground, the tall backs of a terrace on the hill read as a tower of slate.
          // (walls12, H-14, D379) And its gables and blank ends: hung slate starts at the first floor, on any wall nobody's entry speaks of.
          if (finish === FINISH.slate && !listed && !street && winFlag > 0) {
            finish = FINISH.slateAbove;
            colour = choice.finish === FINISH.rubble || choice.finish === FINISH.brick || choice.finish === FINISH.slate ? paintOf(0xd9d3c6) : choice.wall;
          }
          if (side) flags &= ~(FLAG.slateTop | FLAG.limed); // Gull Britannia: (storeys) the front's hung slate, not its sides'
          if (street || ownFront) flags |= FLAG.street;
          if ((shopFront || record?.faces) && shopWall && winFlag > 0) {
            wallStyle = WIN.shopfront + (winFlag % 1);
            // Gull Britannia: (cinema) what a lit shop window throws on the pavement before it (lampsLit).
            for (let k = 0, m = Math.max(1, Math.round(len / 7)); k < m; k++) {
              const t = (k + 0.5) / m;
              const e = p0[0] + (p1[0] - p0[0]) * t + nx * 0.9;
              const n = p0[1] + (p1[1] - p0[1]) * t - nz * 0.9;
              (this.shopLights ??= []).push({ e, n, h: this.groundAt(e, n) + 2.1, power: 7 });
            }
          }
          // Gull Britannia: (the lead, O-11) a listed front with its framing shown: dark timbers over the shop (the
          // style draws a shop's floor, so only a shop by rule takes it).
          if (listed?.front.timber && shopFront && winFlag > 0 && shopWall) wallStyle = WIN.timberDark + (winFlag % 1);
        } else if (!windows && !look) {
          finish = FINISH.rubble;
        }
        if (!windows && LEADED_GABLES.has(num)) [colour, finish, flags] = [[0.135, 0.142, 0.15], FINISH.paint, FLAG.gable | FLAG.noBoard]; // Gull Britannia: (oddments) a gable's head in lead
        if (look?.finish) finish = FINISH[look.finish]; // Gull Britannia: (fronts)
        if (spec?.masonry) finish = FINISH.masonry; // Gull Britannia: (groundeye) St Saviour's stone
        if (spec?.stone || church || chapel) flags |= FLAG.noBoard; // Gull Britannia: (churches) no eaves board on a stone church
        // Gull Britannia: (the lead, O-11) nor across a listed front that stands under its own gable (Holset House, No. 13
        // the Quay): the board was a dark band across the gable's foot.
        if (listed && gableEdges.has(edge)) flags |= FLAG.noBoard;
        // Gull Britannia: (sides) an ordinary house's blank wall: no rows of windows (style 0), and the house's seed, so that its paint
        // is the house's own and its few openings are found below.
        const blank = !!choice && !windows && edge >= 0 && winFlag > 0;
        const flag = windows ? wallStyle : blank ? seed / 200 : 0;
        const tradeHere = shopWall && shopOf ? shopCode(shopOf.trade, shopOf.look) : 0; // Gull Britannia: (shopfronts) trade and front
        // The ground the wall faces along its length (relative to the datum, in storey units): the wall is drawn in
        // pieces between the profile's points, so no window is drawn that the ground would cut and doors stand on it.
        // Gull Britannia: (the lead, O-16) a tidal building's walls believe the river wall's top at the river, windows or
        // none, and are rubble under it; a door stands on the real ground only (none opens over the water).
        const profile: [number, number][] = opened ? openProfile(faceProfile(believed, p0, p1), edgeOver(edge)) : windows || tidal ? faceProfile(believed, p0, p1) : [[0, foot], [1, foot]];
        if (tidal) flags |= FLAG.riverWall;
        // Front doors (src/render/fabric/streetFit.ts doorBays): where the ground lets one stand, about every other
        // bay on a street face and one in seven elsewhere, and always one on the main street front. A bit per bay
        // (bit k for the k-th bay from the wall's start; the shader reads bit bay + 1).
        let doors = 0;
        if (windows) {
          // Gull Britannia: (facades) the run's bays whose middles stand on this piece (bit k for the run's bay k).
          const ok = doorBaysOn(tidal ? faceProfile(surfaces, p0, p1) : profile, runStart, len, runLen, datum, eaves, street ? -0.05 : 0.05); // Gull Britannia: (platforms) a step off a street
          const odds = street ? 0.45 : 0.14;
          let chosen = ok.filter((k) => hash01(num * 131 + edge, k) < odds);
          if (ownWalls?.doors && chosen.length > ownWalls.doors) chosen = ownWalls.doors > 1 ? [chosen[0]!, chosen[chosen.length - 1]!] : [chosen[0]!]; // Gull Britannia: (walls12)
          if (!chosen.length && ownFront && ok.length) chosen = [ok[ok.length >> 1]!];
          if (!chosen.length && edge === fit.main && ok.length) chosen = [ok[Math.floor(hash01(num, edge) * ok.length)]!];
          // Gull Britannia: (hollows) the door on a ramp, on the piece of the wall its middle stands on.
          if (rampDoor && edge === rampDoor.edge) {
            const uc = (rampDoor.k + 0.5) * baysFor(runLen).w - runStart;
            if (uc + 0.62 > 0 && uc - 0.62 < len) chosen = [rampDoor.k];
          }
          // Gull Britannia: (shopfronts) a shop's street front has the shop's one door, in the bay chosen above.
          if (shopOf && shopWall) {
            chosen = [];
            // Every piece of wall the doorway (1.24 m wide) falls on carries its bit: a gable end is cut at its ridge.
            if (shopDoor && edge === shopDoor.edge) {
              const uc = (shopDoor.k + 0.5) * baysFor(runLen).w - runStart;
              if (uc + 0.62 > 0 && uc - 0.62 < len) chosen = [shopDoor.k];
            }
          }
          // Gull Britannia: (houses) and one at the back, where the rule above gave it none.
          if (!chosen.length && edge === backEdge && !gable && ok.length) chosen = [ok[Math.floor(hash01(num, 52) * ok.length)]!];
          if (this.input.era === '1967' && KIT_DOOR[num] !== undefined && edge >= 0 && edgeFaces(edge, [KIT_DOOR[num]!])) chosen = []; // Gull Britannia: (walls12) an inn's front has the inn's door
          for (const k of chosen) if (k < 23) doors += 2 ** k;
        }
        const zTop = Math.max(0.5, eaves - datum) * storeyScale;
        // Gull Britannia: (houses) what else the wall has (wallPlan.ts): never a shop's, a landmark's or a tidal wall's.
        let plan = 0;
        if (choice && windows && edge >= 0 && winFlag > 0 && !tradeHere && !tidal && Math.floor(flag) === WIN.sash) {
          const known = plans.get(edge);
          if (known !== undefined) plan = known;
          else {
            const q0 = pts[edge]!;
            const q1 = pts[(edge + 1) % pts.length]!;
            const own = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
            const whole = alone(edge) ? faceProfile(planSurfaces, q0, q1) : undefined;
            const under = (u: number) => {
              const f = Math.min(1, Math.max(0, u / own));
              const k = Math.max(1, whole!.findIndex((x) => x[0] >= f));
              const [a, c] = [whole![k - 1]!, whole![k]!];
              return ((c[0] > a[0] ? a[1] + ((c[1] - a[1]) * (f - a[0])) / (c[0] - a[0]) : c[1]) - datum) * storeyScale;
            };
            const bits = doors;
            plan = -1 - packPlan(whole ? planWall({
              key: num * 131 + edge,
              runLen,
              zTop,
              street: !!street || !!shown || ownFront,
              gable,
              close: cover.beside(idx, q0, q1, 1),
              rise: (gableRise.get(edge) ?? 0) * storeyScale,
              stack: gableStacks.has(edge),
              ground: under,
              doors: (k) => Math.floor(bits / 2 ** k) % 2 === 1,
            }) : { ...NO_PLAN, gable, breast: gableStacks.has(edge) });
            plans.set(edge, plan);
          }
        }
        const nearFrom = this.nearWalls.length;
        // Gull Britannia: (houses2) told to the small real things: an ordinary house's wall that is not another's roof's.
        if (choice && windows && edge >= 0 && winFlag > 0 && !below) {
          this.nearWalls.push({
            p0: [p0[0], p0[1]], p1: [p1[0], p1[1]], u0, runLen, datum, scale: storeyScale, eaves,
            gable: gableEdges.has(edge) || Math.abs(top0 - eaves) > 0.02 || Math.abs(top1 - eaves) > 0.02,
            end: (flags & FLAG.gable) !== 0, street: (flags & FLAG.street) !== 0, gutter: !gable && (flags & FLAG.noBoard) === 0, shop: !!tradeHere || !!record?.garage || (!!record?.on && edge >= 0 && edgeFaces(edge, [record.on.face])), // (trades) no hood or railing before a front
            num, seed, edge, doors, plan: plan < 0 ? unpackPlan(-plan - 1, gable) : undefined, colour, hung,
          });
        }
        const wallFrom = T.wall.length / 4; // Gull Britannia: (sides)
        for (let k = 1; k < profile.length; k++) {
          const [fa, ga] = profile[k - 1]!;
          const [fb, gb] = profile[k]!;
          const qa: [number, number] = [p0[0] + (p1[0] - p0[0]) * fa, p0[1] + (p1[1] - p0[1]) * fa];
          const qb: [number, number] = [p0[0] + (p1[0] - p0[0]) * fb, p0[1] + (p1[1] - p0[1]) * fb];
          const ta = top0 + (top1 - top0) * fa;
          const tb = top0 + (top1 - top0) * fb;
          const ua = u0 + len * fa;
          const ub = u0 + len * fb;
          const gA = (ga - datum) * storeyScale;
          const gB = (gb - datum) * storeyScale;
          // The ground's slope along the wall (storey units per m along it), so a window's whole width is tested.
          const slope = ub - ua > 1e-6 ? (gB - gA) / (ub - ua) : 0;
          const fa0 = bottom(qa, ta);
          const fb0 = bottom(qb, tb);
          if (below && fa0 >= ta - 0.01 && fb0 >= tb - 0.01) continue;
          const quad: [number, number, number, number, number][] = [
            [qa[0], fa0, qa[1], ua, gA], [qb[0], fb0, qb[1], ub, gB], [qb[0], tb, qb[1], ub, gB],
            [qa[0], fa0, qa[1], ua, gA], [qb[0], tb, qb[1], ub, gB], [qa[0], ta, qa[1], ua, gA],
          ];
          for (const [x, y, z, u, g] of quad) {
            T.pos.push(x, y, -z);
            T.nor.push(nx, 0, nz);
            T.col.push(...colour);
            T.wall.push(u, (y - datum) * storeyScale, zTop, flag);
            T.gnd.push(g, slope, doors);
            T.face.push(finish, flags, runLen, tradeHere || plan); // Gull Britannia: (facades) the run's length
          }
        }
        if (wayHouse && windows && edge >= 0 && !below && T.wall.length / 4 > wallFrom) { // Gull Britannia: (walls12)
          wayHouse.walls.push({ edge, street: (flags & FLAG.street) !== 0, gable, p0: [p0[0], p0[1]], p1: [p1[0], p1[1]], from: runStart, runLen, doors: tradeHere ? 1 : doors, at: { t: T, from: wallFrom, to: T.wall.length / 4 }, near: this.nearWalls[nearFrom], hung });
        }
        if (blank && T.wall.length / 4 > wallFrom) {
          const id = `${job}:${runs.run[edge]}`;
          let w = blanks.get(id);
          if (!w) blanks.set(id, (w = { key: num * 131 + runs.run[edge]! + 60, num, runLen, datum, scale: storeyScale, zTop, gable: (flags & FLAG.gable) !== 0, stack: false, pieces: [], at: [] }));
          if (gableStacks.has(edge)) w.stack = true;
          w.pieces.push({ p0: [p0[0], p0[1]], p1: [p1[0], p1[1]], u0: runStart, u1: runStart + len, top0, top1 });
          w.at.push({ t: T, from: wallFrom, to: T.wall.length / 4 });
        }
      };
      // Gull Britannia: (houses) what the roof is covered with and what each slope ends in (src/render/fabric/roofs.ts):
      // attributes for the facade's shader only, no vertex moves.
      type Slope = { ridge: number; eaves: number; ends: number; a: (e: number, n: number) => number; b: (e: number, n: number) => number };
      const covering = look?.sheeted ? ROOF[look.sheeted] : roofKind(num, { // handoff: (blocks) a landmark shed's roof of sheets
        tile: roof[0]! > 1.5 * roof[2]!,
        flat: false,
        shed: !look && SHED_CLASSES.has(b.c ?? ''),
        oldTown: !look && !SLATED_BLOCKS.has(num) && inOldTown(ce0, cn0),
        listed: landmark || !!listed,
        parent: terrace ? terrace.houses[0]!.k : num,
      });
      const roofSeed = (num * 37) % 97;
      let flatOn: FlatFrame | undefined = undefined; // Gull Britannia: (sides) set for a building's flat roof (below)
      const tri = (a: number[], b2: number[], c: number[], colour = roof, on?: Slope) => {
        // Flat-shaded triangle, wound to face up (roofs) or out (vertical faces keep their winding).
        v.set(b2[0]! - a[0]!, b2[1]! - a[1]!, b2[2]! - a[2]!);
        w.set(c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!);
        const nrm = v.cross(w);
        if (nrm.lengthSq() < 1e-10) return;
        nrm.normalize();
        const flip = nrm.y < -1e-6;
        const verts = flip ? [a, c, b2] : [a, b2, c];
        if (flip) nrm.negate();
        // Gull Britannia: (surfaces) a roof's triangle carries its ridge and eaves heights (its highest and lowest
        // corners: every triangle of a pitched roof has a corner on the ridge) for the slates' weathering (facade.ts).
        const ridgeY = Math.max(a[1]!, b2[1]!, c[1]!);
        const eavesY = Math.min(a[1]!, b2[1]!, c[1]!);
        for (const q of verts) {
          T.pos.push(q[0]!, q[1]!, q[2]!);
          T.nor.push(nrm.x, nrm.y, nrm.z);
          T.col.push(...colour);
          // Gull Britannia: (sides) an ordinary flat roof: its place in the roof's own frame, the frame's size and its covering.
          if (flatOn) {
            T.wall.push(flatOn.u(q[0]!, -q[2]!), flatOn.v(q[0]!, -q[2]!), 0, 0);
            T.gnd.push(flatOn.long, flatOn.wide, 0);
            T.face.push(ROOF.flat, flatOn.kind, roofSeed, 0);
            continue;
          }
          // Gull Britannia: (houses) metres in from the slope's two ends, its ridge and eaves, its covering and its ends.
          T.wall.push(on ? on.a(q[0]!, -q[2]!) : 0, on ? on.b(q[0]!, -q[2]!) : 0, 0, 0);
          T.gnd.push(on?.ridge ?? ridgeY, on?.eaves ?? eavesY, 1);
          T.face.push(covering, on?.ends ?? 0, roofSeed, 0);
        }
      };
      const flatTop = (poly: [number, number][], height: (p: [number, number]) => number, on?: Slope) => {
        const contour = poly.map(([e, n]) => new THREE.Vector2(e, n));
        for (const tr of THREE.ShapeUtils.triangulateShape(contour, [])) {
          const [p0, p1, p2] = [poly[tr[0]!]!, poly[tr[1]!]!, poly[tr[2]!]!];
          tri([p0[0], height(p0), -p0[1]], [p1[0], height(p1), -p1[1]], [p2[0], height(p2), -p2[1]], roof, on);
        }
      };
      /** A chimney stack (render or stone, E), with its cap, flashing, pots and perhaps an aerial. */
      let stacks = 0;
      const stackColour = choice && choice.finish !== FINISH.rubble && hash01(num, 60) < 0.6 ? choice.wall : STONE;
      const estate = !!stand && ce0 < TOWNSTAL_E; // Gull Britannia: (level12) a council house: a small stack, and plain on the low preset
      const chimney = (p: [number, number], along: [number, number], foot: number, top: number, plain = false) => {
        roofscape.stack(p, along, foot, top, 0.3, 0.45 + 0.2 * hash01(num, 61 + stacks), stackColour, num * 7 + stacks, true, (plain || estate) && roofscape.low, beyondPlay(ce0, cn0, roofscape.low), estate); // (roofs12) which are plain
        stackTops.push({ at: p, top: top + 0.5 }); // Gull Britannia: (sides) with its pots
        stacks++;
      };

      if (look?.shape === 'p') {
        // Walls to the eaves, then slopes up and in to a flat top at the data's height.
        const drop = look.roofDrop ?? 3;
        const eavesP = b.t - drop;
        // The roof follows the footprint without its small jogs (the walls keep them; the cornice hides the join).
        const outer = simplifyRing(pts);
        let inner: [number, number][] | undefined;
        for (const d of [6, 4, 2.5]) if ((inner = insetRingAdaptive(outer, d))) break;
        for (let i = 0; i < pts.length; i++) emitWall(pts[i]!, pts[(i + 1) % pts.length]!, eavesP, eavesP, !party(i), i);
        if (look.parapet === 'cornice-balustrade') corniceBalustrade(kit, pts as [number, number][], eavesP, 0xe6e0d0);
        if (inner) {
          flatTop(pts as [number, number][], () => eavesP - 0.05);
          for (let i = 0; i < outer.length; i++) {
            const p0 = outer[i]!;
            const p1 = outer[(i + 1) % outer.length]!;
            const q0 = inner[i]!;
            const q1 = inner[(i + 1) % outer.length]!;
            tri([p0[0], eavesP, -p0[1]], [p1[0], eavesP, -p1[1]], [q1[0], b.t, -q1[1]]);
            tri([p0[0], eavesP, -p0[1]], [q1[0], b.t, -q1[1]], [q0[0], b.t, -q0[1]]);
          }
          // Gull Britannia: (leads) the flat in the middle has a covering too (File 6's nest is on the Royal Castle Hotel's).
          flatOn = flatFrame(inner, flatKind(num, false, ringAreaOf(inner)), num);
          flatTop(inner, () => b.t);
        } else flatTop(pts as [number, number][], () => eavesP);
        return;
      }
      if (look?.parapet === 'cornice-balustrade') corniceBalustrade(kit, pts as [number, number][], b.s ? (b.e ?? b.t) : b.t, 0xe6e0d0);
      if (shape === 'g' && b.d !== undefined && eaves < b.t) {
        // Gable: the ridge runs on the bearing b.d across the middle of the footprint; each side slopes down
        // to the eaves; the gable ends are walls that rise to the ridge.
        const d = b.d * DEG;
        const pv: [number, number] = [Math.cos(d), -Math.sin(d)];
        const vOf = (q: [number, number]) => q[0] * pv[0] + q[1] * pv[1];
        const vs = pts.map(vOf);
        const vMid = (Math.min(...vs) + Math.max(...vs)) / 2;
        const half = (Math.max(...vs) - Math.min(...vs)) / 2;
        const rise = b.t - eaves;
        const slope = (q: [number, number]) => eaves + rise * Math.max(0, 1 - Math.abs(vOf(q) - vMid) / half);
        const h = look?.levelEaves ? (q: [number, number]) => (Math.abs(vOf(q) - vMid) < 1e-6 ? b.t : eaves) : slope; // Gull Britannia: (hall)
        // The ring with the ridge's two ends inserted on the gable edges.
        const aug: { p: [number, number]; edge: number; ridge: boolean }[] = [];
        for (let i = 0; i < pts.length; i++) {
          const p0 = pts[i]!;
          const p1 = pts[(i + 1) % pts.length]!;
          aug.push({ p: p0, edge: i, ridge: Math.abs(vOf(p0) - vMid) < 1e-6 });
          const a = vOf(p0) - vMid;
          const c = vOf(p1) - vMid;
          if (a * c < 0) {
            const f2 = a / (a - c);
            aug.push({ p: [p0[0] + (p1[0] - p0[0]) * f2, p0[1] + (p1[1] - p0[1]) * f2], edge: i, ridge: true });
          }
        }
        const ridgePts = aug.filter((x) => x.ridge);
        if (ridgePts.length === 2) {
          for (const x of ridgePts) gableEdges.add(x.edge);
          // Gull Britannia: (houses) the stacks' ends are chosen before the walls and the slopes: a breast goes up under one,
          // and lead goes round it.
          const span = Math.hypot(ridgePts[1]!.p[0] - ridgePts[0]!.p[0], ridgePts[1]!.p[1] - ridgePts[0]!.p[1]);
          const stackAt = ridgePts.map((x, k) => span > 3 && !landmark && !(part !== undefined && b.c === 'garage') /* handoff: (was67) nor a stack */ && (house ? !!house.stack[x.edge] : party(x.edge) || (!flags.includes('1') && k === num % 2)));
          // Gull Britannia: (roofs12, H-9, H-11) none on a shed, a garage or a works; at both ends of a long ridge; and one where a
          // house between party walls had none, away from its street (src/render/fabric/stacks.ts). An added one is inside
          // its wall: no breast is drawn under it, and no window moves.
          const added = [false, false];
          if (!house && !landmark && noHearth(b.c)) stackAt.fill(false);
          else if (!house && !landmark && !(part !== undefined && b.c === 'garage') && span > 3) {
            if (!listed && twoStacks(num, b.c, span)) added[0] = added[1] = true;
            else if (!stackAt.some(Boolean) && (listed ? LISTED_WANT_STACK.has(num) : isHouseClass(b.c))) added[ridgePts.findIndex((x) => !fit.faces[x.edge]?.street) === 0 ? 0 : 1] = true;
          }
          ridgePts.forEach((x, k) => {
            if (stackAt[k]) gableStacks.add(x.edge);
            const [q0, q1] = [pts[x.edge]!, pts[(x.edge + 1) % pts.length]!];
            const l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1;
            // One whole gable, its peak in the middle of it.
            if (Math.abs(Math.hypot(x.p[0] - q0[0], x.p[1] - q0[1]) / l - 0.5) < 0.06 && h(q0) < eaves + 0.3 && h(q1) < eaves + 0.3) gableRise.set(x.edge, rise);
          });
          for (let i = 0; i < aug.length; i++) {
            const a = aug[i]!;
            const c = aug[(i + 1) % aug.length]!;
            emitWall(a.p, c.p, h(a.p), h(c.p), !party(a.edge), a.edge);
          }
          const endOf = (k: number) => {
            const i = ridgePts[k]!.edge;
            return typeof house?.next[i] === 'number' || !party(i) ? END.verge : END.abutment;
          };
          const inFrom = (k: number) => inwardOf(pts[ridgePts[k]!.edge]!, pts[(ridgePts[k]!.edge + 1) % pts.length]!, ridgePts[1 - k]!.p);
          const onSlope: Slope | undefined = span > 0.5 && !look?.levelEaves ? { ridge: b.t, eaves, ends: roofEnds(endOf(0), endOf(1), stackAt[0] || added[0], stackAt[1] || added[1]), a: inFrom(0), b: inFrom(1) } : undefined;
          for (const side of [-1, 1]) {
            const poly = aug.filter((x) => x.ridge || Math.sign(vOf(x.p) - vMid) === side).map((x) => x.p);
            if (poly.length >= 3) flatTop(poly, h, onSlope);
          }
          // Chimneys at the ridge ends on party walls (terraces), or on one gable of a detached house (E).
          const along: [number, number] = [Math.sin(d), Math.cos(d)];
          const [r0, r1] = [ridgePts[0]!, ridgePts[1]!];
          if (!landmark || look?.shape === 'g') roofscape.ridge(r0.p, r1.p, b.t);
          if (span > 3 && !landmark) {
            // Gull Britannia: (terraces) one stack on each party wall, on the taller house (src/render/fabric/terrace.ts).
            const ends = [r0, r1].map((x, k) => ({ x, k })).filter(({ k }) => stackAt[k] || added[k]).sort((p, q) => Number(!!stackAt[q.k]) - Number(!!stackAt[p.k])); // (roofs12) the first rule's first: each keeps its look
            for (const { x, k } of ends) {
              const other = x === r0 ? r1 : r0;
              const inward: [number, number] = [(other.p[0] - x.p[0]) / span, (other.p[1] - x.p[1]) / span];
              const at: [number, number] = [x.p[0] + inward[0] * 0.35, x.p[1] + inward[1] * 0.35];
              chimney(at, along, b.t - 0.6, b.t + 0.9, !stackAt[k]);
            }
          }
          return;
        }
      }
      const ridge = shape === 'h' ? hipRidge(pts) : undefined;
      if (ridge) {
        // Hipped roof: every eave edge rises to its nearest point on the ridge.
        const rise = b.s ? Math.max(0.8, b.t - eaves) : Math.min(3.5, Math.max(1.0, 0.55 * ridge.halfWidth));
        const top = b.s ? eaves : b.t;
        // Gull Britannia: (roofs12, H-5) over an inner corner, or where a slope of the one ridge would stand steeper than
        // ROOF_STANDS_DEG, each range has its own ridge, with a valley between, no higher than the one ridge was
        // (src/render/fabric/hipSkeleton.ts). A landmark's and a listed line's roof is its own.
        const cut = !landmark && !listed && !KEEP_ROOF.has(num) && (innerCorner(pts) || roofStands(pts, ridge.at, rise)) ? hipSkeleton(pts) : undefined;
        if (cut) {
          const pitch = Math.min(rise / cut.most, Math.tan((ROOF_CUT_MOST_DEG * Math.PI) / 180));
          const heightOf = (k: number) => top + cut.nodes[k]!.in * pitch;
          for (let i = 0; i < pts.length; i++) emitWall(pts[i]!, pts[(i + 1) % pts.length]!, top, top, !party(i), i);
          // (Not two within 5 m of each other, where the ridges of two ranges come together.)
          const placed: [number, number][] = [];
          const stackOn = (p: [number, number], along: [number, number], y: number, extra: boolean) => {
            if (placed.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 5)) return;
            placed.push(p);
            chimney(p, along, y - 0.8, y + 1.0, extra);
          };
          cut.ridges.forEach(([i, j], nth) => {
            const [q0, q1] = [cut.nodes[i]!.at, cut.nodes[j]!.at];
            const span = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
            const both = twoStacks(num, b.c, span);
            const one = nth === 0 && Math.abs(area) / 2 <= 400;
            if (noHearth(b.c) || rise < 1 || span < 0.05 || (!both && !one)) return;
            const along: [number, number] = [(q1[0] - q0[0]) / span, (q1[1] - q0[1]) / span];
            const y = heightOf(i);
            const off = span > 1.5 ? 0.8 : 0;
            stackOn([q0[0] + along[0] * off, q0[1] + along[1] * off], along, y, !one);
            if (both) stackOn([q1[0] - along[0] * off, q1[1] - along[1] * off], along, y, true);
          });
          // (No level ridge at all: the slopes meet in a point, and its stack is there, square to the longest wall.)
          if (!cut.ridges.length && !noHearth(b.c) && rise >= 1 && Math.abs(area) / 2 <= 400) {
            const peak = cut.nodes.reduce((m, q) => (q.in > m.in ? q : m));
            const w = pts.map((p, i) => [pts[(i + 1) % pts.length]![0] - p[0], pts[(i + 1) % pts.length]![1] - p[1]] as const).reduce((m, q) => (Math.hypot(...q) > Math.hypot(...m) ? q : m));
            const l = Math.hypot(...w);
            chimney(peak.at, [w[0] / l, w[1] / l], top + peak.in * pitch - 0.8, top + peak.in * pitch + 1.0);
          }
          if (!b.s) for (const [i, j] of cut.ridges) if (Math.hypot(cut.nodes[i]!.at[0] - cut.nodes[j]!.at[0], cut.nodes[i]!.at[1] - cut.nodes[j]!.at[1]) > 1.2) roofscape.ridge(cut.nodes[i]!.at, cut.nodes[j]!.at, heightOf(i));
          for (const f of cut.faces) {
            const at = f.nodes.map((k) => cut.nodes[k]!.at);
            const [p0, p1] = [at[0]!, at[1]!];
            // What the slope ends in: a hip where the wall turns out, lead where it turns in, nothing along a straight wall; and
            // nothing where the slope comes back over its own hip's line, further up.
            const end = (p: [number, number], next: [number, number], within: [number, number], bend: number): [number, (e: number, n: number) => number] => {
              const inward = inwardOf(p, next, within);
              return [Math.abs(bend) < 0.34 || at.some((q) => inward(q[0], q[1]) < -0.05) ? END.none : bend > 0 ? END.hip : END.abutment, inward];
            };
            const bendAt = (i: number) => {
              const [o, p, q] = [pts[(i + pts.length - 1) % pts.length]!, pts[i % pts.length]!, pts[(i + 1) % pts.length]!];
              return ((p[0] - o[0]) * (q[1] - p[1]) - (p[1] - o[1]) * (q[0] - p[0])) / (Math.hypot(p[0] - o[0], p[1] - o[1]) * Math.hypot(q[0] - p[0], q[1] - p[1]) || 1);
            };
            const [end0, a0] = end(p0, at[at.length - 1]!, p1, bendAt(f.edge));
            const [end1, b1] = end(p1, at[2]!, p0, bendAt(f.edge + 1));
            const on: Slope = { ridge: Math.max(...f.nodes.map(heightOf)), eaves: top, ends: roofEnds(end0, end1), a: a0, b: b1 };
            for (const t of THREE.ShapeUtils.triangulateShape(at.map(([e, n]) => new THREE.Vector2(e, n)), [])) {
              const [x, y, z] = t.map((q) => [at[q]![0], heightOf(f.nodes[q]!), -at[q]![1]]);
              tri(x!, y!, z!, roof, on);
            }
          }
          return;
        }
        // A stack rising through the roof near one end of the ridge, on houses (not garages or big buildings).
        // Gull Britannia: (roofs12) nor on a shed or a works; two listed blocks larger than that have theirs all the same.
        const large = Math.abs(area) / 2 > 400;
        if (!landmark && !noHearth(b.c) && (!large || (listed ? LISTED_WANT_STACK.has(num) : isHouseClass(b.c))) && rise >= 1) {
          const ends = [ridge.at(pts[0]!), ridge.at(pts[Math.floor(pts.length / 2)]!)];
          // Gull Britannia: (the lead, O-11) a listed house may ask for its stack at the ridge's other end.
          if (listed?.stackFar) ends.reverse();
          const [r0, r1] = ends as [[number, number], [number, number]];
          const span = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]);
          const along: [number, number] = span > 0.5 ? [(r1[0] - r0[0]) / span, (r1[1] - r0[1]) / span] : [1, 0];
          const at: [number, number] = span > 1.5 ? [r0[0] + along[0] * 0.8, r0[1] + along[1] * 0.8] : r0;
          if (!large) chimney(at, along, top + rise - 0.8, top + rise + 1.0);
          // Gull Britannia: (roofs12, H-11) and at both ends of a ridge longer than 7 m: the corners' own points on it, end to end.
          const on = pts.map((q) => ridge.at(q));
          const far = (p: readonly number[]) => on.reduce((m, q) => (Math.hypot(q[0] - p[0]!, q[1] - p[1]!) > Math.hypot(m[0] - p[0]!, m[1] - p[1]!) ? q : m));
          const [e0, e1] = [far(on[0]!), far(far(on[0]!))];
          const full = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
          if (listed ? LISTED_WANT_STACK.has(num) && full > LONG_RIDGE_M : twoStacks(num, b.c, full)) {
            for (const [p, q] of [[e0, e1], [e1, e0]] as const) {
              const c: [number, number] = [p[0] + ((q[0] - p[0]) / full) * 0.8, p[1] + ((q[1] - p[1]) / full) * 0.8];
              if (large || Math.hypot(c[0] - at[0], c[1] - at[1]) > full / 2) chimney(c, along, top + rise - 0.8, top + rise + 1.0, true);
            }
          }
        }
        for (let i = 0; i < pts.length; i++) emitWall(pts[i]!, pts[(i + 1) % pts.length]!, top, top, !party(i), i);
        if (!b.s) {
          const ends = pts.map((q) => ridge.at(q));
          let best: [[number, number], [number, number]] = [ends[0]!, ends[0]!];
          for (const a of ends) for (const c of ends) if (Math.hypot(a[0] - c[0], a[1] - c[1]) > Math.hypot(best[0][0] - best[1][0], best[0][1] - best[1][1])) best = [a, c];
          roofscape.ridge(best[0], best[1], top + rise);
        }
        for (let i = 0; i < pts.length; i++) {
          const p0 = pts[i]!;
          const p1 = pts[(i + 1) % pts.length]!;
          const r0 = ridge.at(p0);
          const r1 = ridge.at(p1);
          const a = [p0[0], top, -p0[1]];
          const c = [p1[0], top, -p1[1]];
          const ra = [r0[0], top + rise, -r0[1]];
          const rc = [r1[0], top + rise, -r1[1]];
          // Gull Britannia: (houses) a hip where the wall turns a corner; none at a vertex along a straight wall.
          const on: Slope = {
            ridge: top + rise,
            eaves: top,
            ends: roofEnds(turns(pts[(i + pts.length - 1) % pts.length]!, p0, p1) ? END.hip : END.none, turns(p0, p1, pts[(i + 2) % pts.length]!) ? END.hip : END.none),
            a: inwardOf(p0, r0, p1),
            b: inwardOf(p1, r1, p0),
          };
          tri(a, c, rc, roof, on);
          tri(a, rc, ra, roof, on);
        }
        return;
      }
      for (let i = 0; i < pts.length; i++) emitWall(pts[i]!, pts[(i + 1) % pts.length]!, b.t, b.t, !party(i), i);
      // Gull Britannia: (sides) felt, lead, asphalt or chippings; under the garrison's painted order, asphalt newly tarred: its white letters want a dark roof.
      // Gull Britannia: (leads) a landmark's too (File 4's hotel, File 6's): they had the older rule, a plain grey with ruled lines.
      flatOn = flatFrame(pts, inRing(pts, ROOF_SLOGAN.e, ROOF_SLOGAN.n) ? FLAT.tarred : flatKind(num, SHED_CLASSES.has(b.c ?? ''), ringAreaOf(ring)), num);
      flatTop(pts, () => b.t);
    });
    // Gull Britannia: (walls12, H-8) and a house the rule left with no door, or with none on its street, is given one where the ground
    // allows (src/render/fabric/wayIn.ts). Attributes only: no vertex moves.
    this.waysIn = [];
    const onRails = nearRails((f.railway?.lines ?? []).filter((l) => !l.tunnel).map((l) => l.line), 2.5);
    const isWay = (e: number, n: number) => roadNet?.surfaceAt(e, n) !== undefined;
    for (const h of wayHouses) {
      const got = wayIn(h.num, h.walls, { any: h.walls.some((w) => w.doors > 0), onStreet: h.walls.some((w) => w.street && w.doors > 0) }, h.datum, h.eaves, {
        profile: (a, q) => faceProfile(h.dry ? waySurfaces : surfaces, a, q),
        groundAt: (h.dry ? waySurfaces : surfaces).groundAt,
        beside: (a, q, m) => cover.beside(h.idx, a, q, m),
        barred: (e, n) => onRails(e, n) || (!isWay(e, n) && surfaces.groundAt(e, n) < TIDE_ODN && atRiver(surfaces.groundAt, e, n)),
        way: isWay,
      });
      if (!got) continue;
      for (const w of h.walls) {
        const uc = (got.k + 0.5) * baysFor(w.runLen).w - w.from;
        if (w.edge !== got.edge || uc + 0.62 <= 0 || uc - 0.62 >= Math.hypot(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1])) continue;
        const { t, from, to } = w.at;
        for (let i = from; i < to; i++) {
          t.gnd[i * 3 + 2] = t.gnd[i * 3 + 2]! + 2 ** got.k;
          // The stairs' lights do not stand over it, and off a street it is a front door all the same (wallPlan.ts).
          if (t.face[i * 4 + 3]! < 0) t.face[i * 4 + 3] = -1 - doorPlan(-t.face[i * 4 + 3]! - 1, got.k, w.gable);
        }
        if (w.near) {
          w.near.doors += 2 ** got.k;
          if (w.near.plan?.landing === got.k) w.near.plan = { ...w.near.plan, landing: -1 };
        }
      }
      this.waysIn.push({ num: h.num, edge: got.edge, k: got.k });
    }
    // Gull Britannia: (sides) every house is up: the blank side walls get the few openings an ordinary one has, where they stand
    // clear of the roofs beside them (src/render/fabric/sideWalls.ts). Attributes only: no vertex moves.
    this.sideWalls = [...blanks.values()];
    const roofIndex = new RoofIndex((e, n) => planSurfaces.groundAt(e, n));
    roofIndex.want(this.sideWalls);
    for (const t of tiles.values()) for (let i = 0; i < t.pos.length / 3; i += t.wall[i * 4 + 2]! > 0 ? 6 : 3) {
      if (t.wall[i * 4 + 2]! > 0) continue;
      const q = (k: number) => [t.pos[(i + k) * 3]!, -t.pos[(i + k) * 3 + 2]!, t.pos[(i + k) * 3 + 1]!];
      roofIndex.add(q(0), q(1), q(2));
    }
    // (What a file of its own draws, or stands in the data and is not drawn here, to its top in the data.)
    f.buildings.forEach((x, i) => {
      if (roofed.has(i) || x.r.length < 3 || notABuilding(x.r)) return;
      roofIndex.addBlock(x.r, x.t, THREE.ShapeUtils.triangulateShape(x.r.map(([e, n]) => new THREE.Vector2(e, n)), []));
    });
    for (const x of stackTops) roofIndex.addStack(x.at, x.top);
    this.stackTops = stackTops; // Gull Britannia: // handoff: (trifles)
    for (const w of blanks.values()) {
      w.openings = planSides(w, roofIndex);
      const code = packSides(w.openings, w.stack);
      for (const { t, from, to } of w.at) for (let i = from; i < to; i++) [t.face[i * 4 + 3], t.gnd[i * 3 + 2]] = [code.face, code.gnd];
    }
    const mat = facadeMaterial(this.buildingUniforms, this.input.detail === 'low');
    for (const t of tiles.values()) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(t.nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(t.col, 3));
      geo.setAttribute('aWall', new THREE.Float32BufferAttribute(t.wall, 4));
      geo.setAttribute('aGround', new THREE.Float32BufferAttribute(t.gnd, 3));
      geo.setAttribute('aFace', new THREE.Float32BufferAttribute(t.face, 4));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = 'buildings';
      this.fixed.add(mesh);
      // Gull Britannia: (the lead, C-16) the walls are in the mesh now. This function's closures are kept (the kit's
      // ground, the builders' callbacks below), and with them every list it named: about 80 MB of plain numbers here.
      t.pos.length = t.nor.length = t.col.length = t.wall.length = t.gnd.length = t.face.length = 0;
    }
    for (const m of trades.meshes(mat)) this.fixed.add(m); // Gull Britannia: (trades) sheets on their walls, drawing only
    if (kit.pos.length) this.fixed.add(kit.mesh('landmark-details'));
    if (kit.fine.pos.length) this.fixed.add(kit.fine.mesh('landmark-fine')); // Gull Britannia (agent landmarks2)
    kit.release(); // Gull Britannia: (the lead, C-16) both are meshes now (Kit.release)
    kit.fine.release();
    if (this.batteryInside) this.fixed.add(this.batteryInside); // Gull Britannia: (passages) the battery's inside, near
    this.fixed.add(roofscape.group());
    // The Royal Dart Yacht Club as itself, with its terrace and sea wall; its ensign flies from the flagstaff's gaff
    // and its burgee at the masthead.
    if (f.buildings.some((b) => landmarkFor(b.r)?.id === 'rdyc')) {
      const club = buildRdycClub(this.input.era === '1967'); // Gull Britannia: (the lead, O-41) the terrace of 1967
      this.club = club;
      this.fixed.add(club.group);
      this.fixed.add(buildRdycPines((e, n) => this.groundAt(e, n)));
      this.ensigns.push(new ClubEnsign(club.flagstaff.at, club.flagstaff.fromM, club.flagstaff.height));
      this.burgees.push(new ClubBurgee(club.flagstaff.at, club.flagstaff.fromM, club.flagstaff.height));
    }
    // The Royal Dart and its north wing as themselves, from the owner's photographs (src/render/royalDart.ts).
    if (f.buildings.some((b) => landmarkFor(b.r)?.id === 'royal-dart-hotel')) {
      const wing = f.buildings.find((b) => landmarkFor(b.r)?.id === 'royal-dart-wing');
      this.royalDart = buildRoyalDart(wing?.r, this.input.era === '1967'); // Gull Britannia: (agent contour) the hotel's 1967 paint
      this.fixed.add(this.royalDart.group);
    }
    // Bayard's Cove Fort as itself (src/render/bayards.ts).
    if (f.buildings.some((b) => landmarkFor(b.r)?.id === 'bayards-fort')) {
      this.fixed.add(buildBayardsCoveFort());
    }
    // handoff: (landmarks) Gull Britannia: the 1967 landmarks as themselves, with the unit at Kingswear's platform.
    if (this.input.era === '1967') {
      // handoff: (kingswear3) Gull Britannia: Kingswear's platform lamps light at dusk (setDaylight).
      // handoff: (bays) the College's sash bars, for the near level only, at its ranges' floors as built
      if (this.closeKit) collegeGlazing(this.closeKit, (e, n) => this.groundAt(e, n), (i) => this.housesBuilt.find((h) => h.num === COLLEGE.k && h.part === i));
      const landmarks67 = buildLandmarks67({
          buildings: f.buildings,
          railway: f.railway,
          ferries: f.ferries,
          ground: (e, n) => this.groundAt(e, n),
          close: this.closeKit, // Gull Britannia: (fronts)
          storeys: (b) => storeyLines.get(f.buildings.indexOf(b as (typeof f.buildings)[number])),
          houses: (b) => houseLines.get(f.buildings.indexOf(b as (typeof f.buildings)[number])),
          // Gull Britannia: (trains) the unit no longer stands at the platform for ever: the game's trains come and go
          // (src/gull/game/trains.ts, drawn by src/gull/view/trainsView.ts).
          train: false,
          street: (e, n) => this.roadNet?.surfaceAt(e, n), // handoff: (kingswear3) the wall's fill keeps under Fore Street
        });
      this.fixed.add(landmarks67.group);
      this.stationLights = landmarks67.setNight;
      // Gull Britannia: (plots12, H-2) the rubble walls between Dartmouth's back plots, on the ground as cut. Solid.
      this.fixed.add(buildPlotWalls((e, n) => this.groundAt(e, n), this.input.detail === 'low').group);
      // handoff: (layout) what stood in 1967 where today's map has something else (src/render/layout67/).
      this.fixed.add(
        buildLayout67({
          ground: (e, n) => this.groundAt(e, n),
          detail: this.input.detail,
          free: (e, n) => this.roadNet?.surfaceAt(e, n) === undefined,
          buildings: this.input.features?.buildings.map((b) => b.r),
          railway: f.railway?.lines, // handoff: (kingswear6) the yard's roads, stops and wagons from Kingswear's plan of 1967
        }).group,
      );
      // Gull Britannia: (sandquay) Sandquay's yard and Noss's shipyard as they were in 1967 (src/render/sandquay67/).
      this.fixed.add(buildSandquay67({ ground: (e, n) => this.groundAt(e, n), drawn: (e, n) => this.drawnGroundAt(e, n), detail: this.input.detail, close: this.closeKit }).group);
      // Gull Britannia: (battery) the garrison's missile batteries on the hill and in Coronation Park (src/render/battery/),
      // solid by their plan (src/gull/game/battery.ts, the bake's `battery` list).
      this.batteries = buildBatteries({ ground: (e, n) => this.groundAt(e, n), low: this.input.detail === 'low' }).group;
      this.fixed.add(this.batteries);
      // Gull Britannia: (enrich, O-98) what else would have been here in June 1967 (src/render/additions67/), solid by its plan
      // (src/gull/game/additions67.ts, the bake's `additions` lists).
      this.additions = new Additions67({ ground: (e, n) => this.groundAt(e, n), low: this.input.detail === 'low' });
      this.fixed.add(this.additions.ashore);
      this.floating.add(this.additions.afloat);
      // Gull Britannia: who is in charge, and what year it is: notices, banners, checkpoints, bills (src/render/dressing/).
      this.dressing = buildDressing({ buildings: f.buildings, roads: this.input.roads?.roads ?? [], ground: (e, n) => Math.max(this.groundAt(e, n), this.roadNet?.apronAt(e, n) ?? -Infinity), surfaceAt: (e, n) => this.roadNet?.surfaceAt(e, n), apron: (e, n) => this.roadNet?.apronAt(e, n) !== undefined, low: this.input.detail === 'low', cloths: towerCloths() });
      this.fixed.add(this.dressing.group, this.dressing.solid);
    }
    // Noss: the lettering on the Philip & Son hall's river gable (src/render/noss.ts); named boats at their berths.
    // Gull Britannia: no marina lettering in 1967.
    const hall = this.input.era === '1967' ? undefined : f.buildings.find((b) => insideRing(b.r as [number, number][], NOSS_HALL_AT[0], NOSS_HALL_AT[1]));
    if (hall) this.fixed.add(buildNossLettering(hall.r as [number, number][], (hall.t ?? 10) - 3.2, hall.t ?? 10));
    // The Royal Castle Hotel's name across its front (src/render/royalCastle.ts).
    const castle = f.buildings.find((b) => insideRing(b.r as [number, number][], ROYAL_CASTLE_AT[0], ROYAL_CASTLE_AT[1]));
    const castleSpec = castle && landmarkFor(castle.r);
    if (castle && castleSpec?.heights) {
      let a2 = 0;
      for (let i = 0; i < castle.r.length; i++) a2 += castle.r[i]![0] * castle.r[(i + 1) % castle.r.length]![1] - castle.r[(i + 1) % castle.r.length]![0] * castle.r[i]![1];
      const ring = (a2 >= 0 ? [...castle.r] : [...castle.r].reverse()) as [number, number][];
      this.fixed.add(buildRoyalCastleLettering(ring, castleSpec.heights.base));
    }
    const ccwOf = (r: readonly (readonly [number, number])[]): [number, number][] => {
      let a2 = 0;
      for (let i = 0; i < r.length; i++) a2 += r[i]![0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * r[i]![1];
      return (a2 >= 0 ? [...r] : [...r].reverse()) as [number, number][];
    };
    // Dartmouth Yacht Club's name over its ground floor, gold on navy (the owner's photograph, 12 Nov 2026).
    const dyc = f.buildings.find((b) => landmarkFor(b.r)?.id === 'dartmouth-yacht-club');
    if (dyc) {
      const base = landmarkFor(dyc.r)?.heights?.base ?? dyc.b;
      this.fixed.add(buildFrontSign('dyc-sign', ccwOf(dyc.r), { text: 'DARTMOUTH YACHT CLUB', y: base + 2.55, faceDeg: 90, width: 7.5, height: 0.6, fg: '#d9b45a', bg: '#18233a' }));
    }
    // The former Dartmouth station as itself (src/render/station.ts).
    const station = f.buildings.find((b) => landmarkFor(b.r)?.id === 'dartmouth-station');
    if (station) {
      const r = ccwOf(station.r);
      const ce = r.reduce((a, p) => a + p[0], 0) / r.length;
      const cn = r.reduce((a, p) => a + p[1], 0) / r.length;
      this.fixed.add(buildStation(r, this.groundAt(ce, cn), this.closeKit));
    }
    // handoff: (afloat) the college's grey training boats are of today; in 1967 the river's own vessels are drawn by src/render/afloat/.
    if (this.input.era !== '1967') for (const b of namedBerths()) this.floating.add(b);
  }

  /** 0 by day … 1 at night: lights some windows (src/render/scene.ts passes the sun's daylight). */
  /** Letters by the vessels' sidelights for players who cannot tell red from green (src/render/navLights.ts). */
  setLightLabels(on: boolean): void {
    this.traffic.lightLabels = on;
    this.lightLetters = on;
  }

  /**
   * Gull Britannia (agent townsfolk): keep the town's crowd off an operation's ground (src/render/period/crowd.ts
   * missionGround); an empty list brings everyone back.
   */
  clearCrowd(areas: readonly ClearArea[]): void {
    this.street?.setCleared(areas);
  }

  /**
   * Gull Britannia (agent parade2): turn out an operation's occasion (src/render/period/crowd.ts planOccasion: File 2's
   * crowd behind the rope), or send it home with undefined; `stirred` when it has gone wrong.
   */
  setOccasion(id: string | undefined, stirred = false): void {
    this.street?.setOccasion(id, stirred);
  }

  /** Gull Britannia (agent parade2): where the occasion's people stand now (for tests). */
  get occasionPeople(): [number, number][] {
    return this.street?.occasionNow() ?? [];
  }

  /** Gull Britannia (agent townsfolk): the street's people, vehicles and furniture by number (for tests and tools). */
  get streetCounts(): StreetLife['counts'] | undefined {
    return this.street?.counts;
  }

  setDaylight(day: number): void {
    this.traffic.setDaylight(day);
    this.street?.setDaylight(day);
    this.shipBuoys?.setDaylight(day);
    this.daylight = day;
    const x = Math.min(1, Math.max(0, (0.55 - day) / 0.4));
    this.buildingUniforms.uNight.value = x * x * (3 - 2 * x);
    // Gull Britannia: the aerials' unlit lines go dark with the town.
    this.roofscape?.setNight(x * x * (3 - 2 * x));
    KIT_NIGHT.value = x * x * (3 - 2 * x); // Gull Britannia: (fronts) the landmarks' own windows
    this.club?.setNight(x * x * (3 - 2 * x));
    this.royalDart?.setNight(x * x * (3 - 2 * x));
    this.stationLights?.(x * x * (3 - 2 * x)); // Gull Britannia (kingswear3)
  }

  // ------------------------------------------------------------- piers etc.

  private buildPiers(f: DartFeatures): void {
    // Decks, floats, fenders, cleats and pile hoops float with the water; piles, jetties and gangways are fixed.
    // Kingswear's passenger pier is drawn as a truss gangway and a pontoon (src/render/royalDart.ts).
    this.pontoons = buildPontoons(f.piers.flatMap((p) => passengerPierAsDrawn(p)), (e, n) => this.groundAt(e, n));
    this.floating.add(this.pontoons.floating);
    this.fixed.add(this.pontoons.fixed);
    // The yacht club's dinghy racks, its RIB and the pontoon's guide piles.
    const club = f.piers.find((p) => p.name === 'Royal Dart Yacht Club pontoon');
    if (club && 'poly' in club) {
      const gear = buildRdycPontoonGear(club.poly, PONTOON.floatDeck);
      this.floating.add(gear.floating);
      this.fixed.add(gear.fixed);
    }
  }

  /** Mooring buoys: one per swinging mooring, two per trot mooring (bow and stern, src/sim/env/trots.ts). */
  private buildMoorings(f: DartFeatures): THREE.InstancedMesh {
    const count = f.moorings.reduce((k, m) => k + (m.rf ? 0 : mooringTrot(m) !== undefined ? 2 : 1), 0); // Gull Britannia (agent afloat2): a rafted boat has none of her own
    // Gull Britannia: (craft) each buoy with its line to the boat (src/render/afloat/mooringLines.ts), in the same mesh.
    const buoys = new THREE.InstancedMesh(buoyWithLine(), buoyLineMaterial(new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.6 })), count);
    buoys.name = 'moorings';
    buoys.frustumCulled = false;
    // handoff: (afloat) 1967's mooring buoys, painted black, red or white (docs/1967/afloat.md, an assumption).
    if (this.input.era === '1967') {
      const pick = [0x1c1d1f, 0xeeece4, 0xa3202a, 0x1c1d1f, 0xeeece4];
      const c = new THREE.Color();
      for (let i = 0; i < count; i++) buoys.setColorAt(i, c.setHex(pick[(i * 7 + (i >> 2)) % pick.length]!));
    }
    this.floating.add(buoys);
    return buoys;
  }

  private updateMoorings(u: DartUpdate, buoysToo = true): void {
    const f = this.features;
    if (!f || !this.boats || !this.buoys) return;
    const m = new THREE.Matrix4();
    let k = 0;
    f.moorings.forEach((b, i) => {
      const swingDeg = mooringSwingDeg(b.h);
      const trot = mooringTrot(b); // Gull Britannia (agent afloat2)
      let pose = u.mooredPose?.({ n: b.n, e: b.e, l: b.l, swingDeg, area: trot === undefined ? undefined : b.a });
      if (!pose && trot !== undefined) pose = { n: b.n, e: b.e, heading: trot };
      if (!pose) {
        // No simulation pose: head to the stream, in slack water head to the wind; the buoy is at the bow end
        // of the chain and the boat lies downstream of it.
        const c = u.stream(b.n, b.e);
        const bowTo = Math.hypot(c.n, c.e) > 0.08 ? Math.atan2(-c.e, -c.n) : u.windFromDir + swingDeg * (Math.PI / 180);
        const back = b.l * 0.5 + 2;
        pose = { n: b.n - Math.cos(bowTo) * back, e: b.e - Math.sin(bowTo) * back, heading: bowTo };
      }
      this.boats!.set(i, { n: pose.n, e: pose.e, heading: pose.heading, length: b.l, kind: b.k === 'motor' ? 'motor' : 'yacht', seed: b.h, visible: true, variant: b.v }); // Gull Britannia (agent afloat2): her planned boat
      const mo = (this.mooredNow[i] ??= { n: 0, e: 0, heading: 0, l: 0 }); // Gull Britannia (agent water2)
      mo.n = pose.n;
      mo.e = pose.e;
      mo.heading = pose.heading;
      mo.l = b.l;
      // On a trot, her buoys ahead and astern on the row; on a swinging mooring, the one buoy.
      if (!buoysToo) return;
      // Gull Britannia: (craft) and its line to her stem head (on a trot, the bow buoy's to her bow, the stern's to her stern).
      const ends: (1 | -1)[] = trot !== undefined ? [1, -1] : [1];
      (b.rf ? [] : trot !== undefined ? trotBuoys(b, trot) : [{ n: b.n, e: b.e }]).forEach((p, j) => {
        const head = (b.v !== undefined ? STEM_HEADS_67[b.v] : undefined) ?? STEM_HEAD;
        const to = lineFast(pose.e, pose.n, pose.heading, b.l, ends[j] ?? 1, head);
        // A trot's first buoy is ahead of her on her row: the line from it goes to whichever end of her is nearer.
        const other = lineFast(pose.e, pose.n, pose.heading, b.l, ends[j] === 1 ? -1 : 1, head);
        const near = Math.hypot(to.x - p.e, to.z + p.n) <= Math.hypot(other.x - p.e, other.z + p.n) ? to : other;
        buoyLineMatrix(m, p.e, p.n, near);
        this.buoys!.setMatrixAt(k++, m);
      });
    });
    if (buoysToo) this.buoys.instanceMatrix.needsUpdate = true;
  }

  /** Which marina and pontoon berths have a boat in them now (the run's traffic: boats out, visitors in). */
  private updateBerths(taken: Uint8Array): void {
    const off = this.features?.moorings.length ?? 0;
    for (let i = 0; i < this.berths.length && i < taken.length; i++) this.boats?.setVisible(off + i, taken[i] === 1);
  }

  /** Vessels are drawn by the traffic view; the Higher Ferry's guide cables are fixed, just under the surface. */
  private buildFerries(f: DartFeatures): void {
    this.floating.add(this.traffic.group);
    this.traffic.ground = (e, n) => this.groundAt(e, n);
    // handoff: (afloat) in 1967 the ferries of the day (No. 7, the Hauleys' floats, the Gilberts, the white river boats),
    // and the steamers, the coaster and the tanker lying still (src/render/afloat/).
    if (this.input.era === '1967') {
      this.traffic.models = FERRIES_1967;
      this.lying = new Lying1967();
      this.floating.add(this.lying.group);
    }
    // The Higher Ferry's two cables, slip to slip, drawn with the ferry (src/render/traffic.ts).
    this.traffic.setCables(
      f.ferries.filter((x) => /Higher Ferry/.test(x.name) && x.route.length >= 2).map((fr) => ({ name: fr.name, a: fr.route[0]! as [number, number], b: fr.route[fr.route.length - 1]! as [number, number] })),
      (e, n) => this.groundAt(e, n),
    );
    this.fixed.add(this.buildSlipways(f));
  }

  /**
   * The vehicle ferries' slipways: a concrete ramp down the last 50 m of each end of the Lower and Higher
   * Ferry routes (OSM), on the ground and into the water, kerbed at the sides. Widths E (Lower 9 m, Higher 12 m).
   */
  private buildSlipways(f: DartFeatures): THREE.Mesh {
    const pos: number[] = [];
    const slip: number[] = []; // Gull Britannia: (groundeye) for the paint (ground67/slips.ts)
    const idx: number[] = [];
    for (const fr of f.ferries.filter((x) => /Lower Ferry|Higher Ferry/.test(x.name))) {
      const w = (/Higher/.test(fr.name) ? 12 : 9) / 2;
      for (const fromStart of [true, false]) {
        const r = fromStart ? fr.route : [...fr.route].reverse();
        const a = r[0]!;
        const b = r[Math.min(r.length - 1, 1)]!;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const ue = (b[0] - a[0]) / len;
        const un = (b[1] - a[1]) / len;
        const base = pos.length / 3;
        const steps = 10;
        for (let k = 0; k <= steps; k++) {
          // From 6 m behind the route's end (the top of the slip) to 50 m out, towards the water.
          const d = -6 + (56 * k) / steps;
          const e = a[0] + ue * d;
          const n = a[1] + un * d;
          // Never above the ground there (a ramp laid on it) and on down below low water.
          const y = Math.min(this.groundAt(e, n) + 0.15, 3.2 - 0.12 * Math.max(0, d));
          for (const side of [-1, 1]) {
            pos.push(e - un * w * side, y, -(n + ue * w * side));
            slip.push(d, w * side, w);
          }
          if (k > 0) {
            const i0 = base + (k - 1) * 2;
            idx.push(i0, i0 + 2, i0 + 1, i0 + 1, i0 + 2, i0 + 3);
          }
        }
      }
    }
    // Gull Britannia: (waterside, O-41) Kingswear's three small slips of 1904, in the same stone (./shoreSlips.ts).
    for (const p of SHORE_SLIPS) {
      const base = pos.length / 3;
      p.fall.forEach(([s], k) => {
        for (const side of [-1, 1]) {
          const [e, n] = onSlip(p, s, p.half * side);
          pos.push(e, slipFall(p, s), -n);
          slip.push(s, p.half * side, p.half);
        }
        if (k > 0) {
          const i0 = base + (k - 1) * 2;
          idx.push(i0, i0 + 2, i0 + 1, i0 + 1, i0 + 2, i0 + 3);
        }
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aSlip', new THREE.Float32BufferAttribute(slip, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // Gull Britannia: (groundeye) pitched stone, weedy below high water, in place of one flat cream sheet.
    const mesh = new THREE.Mesh(geo, slipMaterial());
    mesh.name = 'slipways';
    mesh.receiveShadow = true;
    return mesh;
  }

  /**
   * Navigation and club marks: shapes and colours as the documents describe them (red can, green conical,
   * yellow conical; a south cardinal's yellow-over-black pillar with two cones pointing down, as IALA
   * buoyage has it); a plain yellow buoy where the shape is not given. Lights flash only where the harbour
   * guide gives a character (Q = quick, about one flash a second).
   */
  private buildMarks(f: DartFeatures): void {
    const mat = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
    for (const mk of f.marks) {
      const colour = mk.colour ?? (/starboard/i.test(mk.kind) ? 'green' : 'red');
      const shape = mk.shape ?? (/starboard/i.test(mk.kind) ? 'cone' : 'can');
      const g = new THREE.Group();
      let top: number;
      if (colour === 'south-cardinal') {
        const yellow = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.1, 16), mat(0xf2c21b));
        yellow.position.y = 1.25;
        const black = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.0, 16), mat(0x1b1d20));
        black.position.y = 0.45;
        const cone = new THREE.ConeGeometry(0.3, 0.45, 12);
        const c1 = new THREE.Mesh(cone, mat(0x1b1d20));
        c1.rotation.x = Math.PI;
        c1.position.y = 2.15;
        const c2 = new THREE.Mesh(cone, mat(0x1b1d20));
        c2.rotation.x = Math.PI;
        c2.position.y = 2.65;
        g.add(yellow, black, c1, c2);
        top = 2.95;
      } else {
        // handoff: (afloat) before 1977 the UK's starboard-hand buoys were black, not green (docs/1967/afloat.md; an
        // assumption until a 1960s chart 2253 is seen).
        const hex = colour === 'green' ? (this.input.era === '1967' ? 0x1b1d20 : 0x1f8f3a) : colour === 'yellow' ? 0xf2c21b : 0xc0282d;
        const body = shape === 'cone'
          ? new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 16), mat(hex))
          : shape === 'can'
            ? new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.75, 1.8, 16), mat(hex))
            : new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), mat(hex));
        body.position.y = shape === 'unspecified' ? 0.6 : 1.0;
        g.add(body);
        top = shape === 'unspecified' ? 1.55 : 2.35;
      }
      g.position.set(mk.e, 0, -mk.n);
      g.name = 'mark';
      this.floating.add(g);
      this.ships.push({ obj: g, e: mk.e, n: mk.n, heading: 0 }); // Gull Britannia: (solids) a channel mark is met as drawn
      if (mk.light) {
        const glow = colour === 'green' ? 0x33ff66 : colour === 'red' ? 0xff3333 : 0xffffff;
        const light = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: glow, emissiveIntensity: 0 }));
        light.position.y = top;
        g.add(light);
        const fl = /Fl(?:\((\d+)\))?\s*\w*\s*(\d+)s/.exec(mk.light);
        const quick = /^Q\b/.test(mk.light);
        this.markLights.push({ mesh: light, flashes: fl?.[1] ? Number(fl[1]) : 1, period: quick ? 1 : fl?.[2] ? Number(fl[2]) : 5 });
      }
      // The course letter after the name ("Homestone [H]"), unless the name already ends with it ("RDYC 3").
      const showId = mk.id && !new RegExp(`\\b${mk.id}$`).test(mk.name);
      const lab = makeLabel(`${mk.name}${showId ? ` [${mk.id}]` : ''}${mk.light ? ` (${mk.light})` : ''}`, '#bff5c8');
      lab.position.set(mk.e, 5, -mk.n);
      lab.userData.priority = 0;
      this.labels.add(lab);
    }
  }

  /**
   * The mouth of the Dart (owner, 16–17 Nov 2026): the islets and rocks off it (the Mew Stone, Shag Stone, Shooter
   * Rock, Eastern Black Rock, the Western Blackstone, the Dancing Beggars: src/sim/env/islets.ts) and the Daymark on
   * the hill above Froward Point, with labels for the larger ones.
   */
  private buildMouth(): void {
    // The rocky coast south of the towns: cliffs and ledges along the shore, boulders at their foot.
    const geo = this.input.geo;
    const rocks = coastRocks(geo, (n, e) => geo.bedElevation(n, e), this.features);
    const dr = this.input.manifest.drape;
    this.fixed.add(
      buildCoastRocks(rocks, {
        ground: (e, n) => this.groundAt(e, n),
        topMaterial: this.terrainMaterial,
        uvAt: (e, n) => [(e - dr.e0) / (dr.nx * dr.cell), (n - dr.n0) / (dr.ny * dr.cell)],
      }),
    );
    const onRock = coastRockCover(rocks);
    const open = openCoast();
    this.coastBare = (e, n) => onRock(e, n) || open(e, n);
    const outlines = isletOutlines();
    this.fixed.add(buildIslets(outlines));
    const labelled = new Set(['Mew Stone', 'Eastern Black Rock', 'Western Blackstone', 'Shag Stone']);
    const done = new Set<string>();
    for (const o of outlines) {
      if (!labelled.has(o.name) || done.has(o.name)) continue;
      done.add(o.name);
      const ce = o.ring.reduce((a, p) => a + p[0], 0) / o.ring.length;
      const cn = o.ring.reduce((a, p) => a + p[1], 0) / o.ring.length;
      const lab = makeLabel(o.name, '#ffffff');
      lab.position.set(ce, o.height + 8, -cn);
      lab.userData.fixedToLand = true;
      lab.userData.priority = 1;
      this.labels.add(lab);
    }
    const d = DART_PROJECTION.toLocal(DAYMARK.lat, DAYMARK.lon);
    const g = this.groundAt(d.e, d.n);
    this.fixed.add(buildDaymark(d.e, d.n, g));
    // The Kingswear light on its rock at the water's edge inside the entrance.
    this.kingswearLight = new KingswearLightView();
    this.fixed.add(this.kingswearLight.group);
    const kl = kingswearLightLocal();
    const klab = makeLabel('Kingswear light (Iso WRG 3s)', '#bff5c8');
    klab.position.set(kl.e, kingswearRockTop() + 9, -kl.n);
    klab.userData.fixedToLand = true;
    klab.userData.priority = 0;
    this.labels.add(klab);
    // Bayard's Cove light on the Dartmouth shore (its place and sectors estimated: src/sim/env/shoreLights.ts).
    const bc = lightLocal(BAYARDS_COVE_LIGHT);
    // Gull Britannia: (the lead) the light stands on the fort's wall-walk, not in its yard (the fort is its true size now).
    const onFort = this.input.features?.buildings.some((b) => landmarkFor(b.r)?.id === 'bayards-fort') ? fortLightAt() : undefined;
    this.bayardsLight = onFort ? new BayardsLightView(onFort.h, onFort) : new BayardsLightView(this.groundAt(bc.e, bc.n));
    this.fixed.add(this.bayardsLight.group);
    const blab = makeLabel("Bayard's Cove light (Fl WRG 2s)", '#bff5c8');
    blab.position.set(bc.e, this.groundAt(bc.e, bc.n) + 9, -bc.n);
    blab.userData.fixedToLand = true;
    blab.userData.priority = 0;
    this.labels.add(blab);
    const lab = makeLabel('The Daymark', '#ffffff');
    lab.position.set(d.e, g + DAYMARK.height + 8, -d.n);
    lab.userData.fixedToLand = true;
    lab.userData.priority = 1;
    this.labels.add(lab);
  }

  /** MS1–MS5 and Mosaique on MS1–MS2, with their labels (positions: src/sim/env/shipBuoys.ts, estimates). */
  private buildShipBuoys(): void {
    // Gull Britannia: in 1967 the ship buoys are tarred black drums (yellow is today's paint; a coaster lies on two of them).
    // Gull Britannia: no superyacht in 1967 (the buoys stay); she is not built at all (agent budget).
    this.shipBuoys = new ShipBuoysView(this.input.era === '1967' ? 0x232527 : undefined, this.input.era !== '1967');
    this.floating.add(this.shipBuoys.group);
    if (this.input.era === '1967') {
      for (const b of SHIP_BUOYS) {
        const lab = makeLabel(`${b.id} ship buoy`, '#ffe9a8');
        lab.position.set(b.e, 4, -b.n);
        lab.userData.priority = 1;
        this.labels.add(lab);
      }
      return;
    }
    for (const b of SHIP_BUOYS) {
      const lab = makeLabel(`${b.id} ship buoy`, '#ffe9a8');
      lab.position.set(b.e, 4, -b.n);
      lab.userData.priority = 1;
      this.labels.add(lab);
    }
    const berth = mooredBerth();
    const lab = makeLabel(`${MOSAIQUE.name} (superyacht)`, '#ffffff');
    lab.position.set(berth.e, 23, -berth.n);
    lab.userData.priority = 1;
    this.labels.add(lab);
  }

  private buildLabels(f: DartFeatures): void {
    for (const l of f.landmarks) {
      const s = makeLabel(l.name, '#ffffff');
      const h = this.input.geo.bedElevation(l.n, l.e);
      s.position.set(l.e, h + 25, -l.n);
      s.userData.fixedToLand = true;
      s.userData.priority = 1;
      this.labels.add(s);
    }
  }

  // ------------------------------------------------------------------ update

  private readonly nearEye = new THREE.Vector3(); // Gull Britannia: (houses2)
  update(u: DartUpdate): void {
    this.fixed.position.y = -u.waterLevel;
    this.pontoons?.update(u.waterLevel);
    this.boatfloat?.update(u.waterLevel);
    // Flags and vanes ashore and moored: the true wind where each one is.
    const wind = { fromDir: u.windFromDir, speed: u.windSpeed ?? 5 };
    const colours = u.sunEpochMs ?? u.epochMs; // Gull Britannia: colours go by the sun the player sees
    for (const en of this.ensigns) en.update(colours, trueWindAt(u.windAt, en.at.n, en.at.e, wind), u.time);
    for (const b of this.burgees) b.update(colours, trueWindAt(u.windAt, b.at.n, b.at.e, wind), u.time);
    this.dressing?.update(u.time, (e, n) => trueWindAt(u.windAt, n, e, wind)); // Gull Britannia: the garrison's flags
    // Gull Britannia: (houses2) the houses' small things about the camera, and their washing in the wind there.
    this.nearThings?.update(this.nearEye.copy(u.camera.position).setY(u.camera.position.y + u.waterLevel), u.time, trueWindAt(u.windAt, -u.camera.position.z, u.camera.position.x, wind), flagMotionReduced());
    this.frontsNear?.update(this.nearEye); // Gull Britannia: (fronts)
    if (this.batteries) updateBatteries(this.batteries, u.time, flagMotionReduced()); // Gull Britannia: (battery)
    if (this.shipBuoys) {
      const at = this.shipBuoys.flagsAt;
      this.shipBuoys.update(colours, trueWindAt(u.windAt, at.n, at.e, wind), u.time, u.camera);
    }
    this.kingswearLight?.update(u.camera, u.epochMs / 1000, this.daylight < 0.35, this.lightLetters);
    this.bayardsLight?.update(u.camera, u.epochMs / 1000, this.daylight < 0.35, this.lightLetters);
    for (const l of this.labels.children) l.position.y = (l.userData.baseY ??= l.position.y) - (l.userData.fixedToLand ? u.waterLevel : 0);
    // Gull Britannia (agent afloat2): the moored boats every frame, where the game has them (they are movers, and a
    // gull standing on one must not see her feet slide as the boat swings); their buoys and the berths every 2 s.
    const tick = u.time - this.lastMooringUpdate > 2 || u.time < this.lastMooringUpdate;
    if (tick) this.lastMooringUpdate = u.time;
    // Gull Britannia: (craft) the buoys every frame too: each carries its line to a boat that swings and surges.
    this.updateMoorings(u, true);
    if (tick && u.traffic && u.traffic.berths.length === this.berths.length) this.updateBerths(u.traffic.berthsTaken(u.epochMs));
    this.boats?.setWind(u.windFromDir);
    this.boats?.update(u.camera);
    this.boats?.updateVanes(u.windAt, u.windSpeed ?? 5, u.time);
    // Steam trains: smoke drifts downwind (about 3 m/s, E).
    this.railway?.update(u.epochMs, u.time, { e: -Math.sin(u.windFromDir) * 3, n: -Math.cos(u.windFromDir) * 3 });
    if (this.features) {
      let states = u.vessels ?? (u.traffic ? u.traffic.states(u.epochMs) : ferryStates(this.features.ferries, u.epochMs, this.features.piers)); // Gull Britannia: (movers) u.vessels. handoff: (afloat) the river boats lie alongside their landings, not across them
      // Gull Britannia: a mission's own vessels are not drawn twice.
      if (u.hideVessels?.length) states = states.filter((v) => !u.hideVessels!.includes(v.name));
      this.vesselsNow = states; // Gull Britannia (agent water): for the water's wakes
      this.lying?.hide(u.hideVessels); // handoff: (afloat) those a mission draws itself
      this.lying?.update(wind, u.windAt, u.time, u.waterLevel); // Gull Britannia: their ensigns and pennants in the wind where they lie (flotilla: and the tide, for a crabber on the mud)
      this.traffic.update(states, u.time, u.camera, u.showLabels, u.windSpeed !== undefined ? { fromDir: u.windFromDir, speed: u.windSpeed, at: u.windAt } : undefined, u.waterLevel);
    }
    // Lights: flash groups within the period (e.g. Fl G 5s: one 0.5 s flash every 5 s).
    for (const ml of this.markLights) {
      const ph = (u.epochMs / 1000) % ml.period;
      const on = ml.period <= 1 ? ph < 0.4 : ph < ml.flashes * 1.0 && ph % 1.0 < 0.5;
      (ml.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 3 : 0;
    }
    const cam = u.camera.position;
    this.labels.visible = u.showLabels;
    for (const l of this.labels.children) l.visible = u.showLabels && l.position.distanceTo(cam) < LABEL_RANGE_M;

    this.woodland?.update(u.camera, 3, u.time, u.windSpeed, u.windFromDir); // Gull Britannia: time and wind, for the sway
    this.street?.update(u.time, u.camera, u.waterLevel);
    if (u.showLabels) this.declutter(u.camera);
  }

  /**
   * Hide labels that would overlap one already shown on screen: navigation marks first, then landmarks, then
   * ferries; nearer before farther. Sprites are drawn at a fixed screen size (sizeAttenuation off), so their
   * extent in normalised device coordinates is ½·scale·P (P = the projection's x or y scale).
   */
  private declutter(camera: THREE.Camera): void {
    const shown: { x0: number; x1: number; y0: number; y1: number }[] = [];
    const cand: { s: THREE.Object3D; pri: number; d: number; p: THREE.Vector3 }[] = [];
    const sprites = [...this.labels.children, ...this.traffic.labels()];
    for (const s of sprites) {
      if (!s.visible) continue;
      const p = s.getWorldPosition(new THREE.Vector3());
      cand.push({ s, pri: (s.userData.priority as number | undefined) ?? 1, d: p.distanceToSquared(camera.position), p });
    }
    cand.sort((a, b) => a.pri - b.pri || a.d - b.d);
    const P = camera.projectionMatrix.elements;
    for (const c of cand) {
      const ndc = c.p.project(camera);
      if (ndc.z > 1 || ndc.z < -1) continue; // behind the camera or beyond the far plane: not drawn anyway
      const hw = 0.5 * c.s.scale.x * P[0]! + 0.004;
      const hh = 0.5 * c.s.scale.y * P[5]! + 0.004;
      const r = { x0: ndc.x - hw, x1: ndc.x + hw, y0: ndc.y - hh, y1: ndc.y + hh };
      if (shown.some((o) => r.x0 < o.x1 && r.x1 > o.x0 && r.y0 < o.y1 && r.y1 > o.y0)) c.s.visible = false;
      else shown.push(r);
    }
  }
}

/** Storey height (m): typical of the terraces (E). Gull Britannia: (facades) the bays are src/render/fabric/bays.ts's. */
// Gull Britannia: (platforms) where a wall's sills read the drawn ground round a point (src/render/dart.ts sillSurfaces).
/** Gull Britannia: (platforms) a sill keeps clear of the drawn ground this far (m) round the point it reads (`drawnNear`). */
const SILL_R = 0.35;
const STOREY_M = 2.8;

/** Gull Britannia: (roofs12) the steepest a slope over one straight ridge may stand, and the steepest a cut roof is pitched. */
const ROOF_STANDS_DEG = 65;
const ROOF_CUT_MOST_DEG = 45;
/** Gull Britannia: (roofs12) does any slope of 0.2 m² or more under the one ridge stand on end, or lean out over the yard? */
function roofStands(pts: readonly [number, number][], at: (p: [number, number]) => [number, number], rise: number): boolean {
  const least = rise / Math.tan((ROOF_STANDS_DEG * Math.PI) / 180);
  /** How far r is in from the line p to q, and the line's length. */
  const from = (p: readonly number[], q: readonly number[], r: readonly number[]): [number, number] => {
    const l = Math.hypot(q[0]! - p[0]!, q[1]! - p[1]!);
    return [((q[0]! - p[0]!) * (r[1]! - p[1]!) - (q[1]! - p[1]!) * (r[0]! - p[0]!)) / (l || 1), l];
  };
  return pts.some((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    const [r0, r1] = [at(p), at(q)];
    // The two triangles of the slope over a wall: the wall and a point of the ridge, and the ridge and a corner of the wall.
    return [from(p, q, r1), from(r1, r0, p)].some(([d, l]) => l > 0.3 && l * Math.hypot(d, rise) > 0.4 && d < least);
  });
}

/**
 * The ridge of a hipped roof over a footprint: along the footprint's long axis (principal axis of its
 * corners), through its centre, shortened at each end by half the width so the hips slope like the sides.
 */
function hipRidge(pts: [number, number][]): { halfWidth: number; at: (p: [number, number]) => [number, number] } | undefined {
  const n = pts.length;
  const cx = pts.reduce((a, p) => a + p[0], 0) / n;
  const cy = pts.reduce((a, p) => a + p[1], 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of pts) {
    sxx += (x - cx) ** 2;
    syy += (y - cy) ** 2;
    sxy += (x - cx) * (y - cy);
  }
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const ax = Math.cos(ang);
  const ay = Math.sin(ang);
  let lo = Infinity;
  let hi = -Infinity;
  let wlo = Infinity;
  let whi = -Infinity;
  for (const [x, y] of pts) {
    const u = (x - cx) * ax + (y - cy) * ay;
    const v = -(x - cx) * ay + (y - cy) * ax;
    lo = Math.min(lo, u);
    hi = Math.max(hi, u);
    wlo = Math.min(wlo, v);
    whi = Math.max(whi, v);
  }
  const halfWidth = (whi - wlo) / 2;
  if (!(halfWidth > 0.5)) return undefined;
  const mu = (lo + hi) / 2;
  const mv = (wlo + whi) / 2;
  const halfRidge = Math.max(0, (hi - lo) / 2 - halfWidth);
  const ox = cx + mu * ax - mv * ay;
  const oy = cy + mu * ay + mv * ax;
  return {
    halfWidth,
    at: ([x, y]) => {
      const u = Math.min(halfRidge, Math.max(-halfRidge, (x - ox) * ax + (y - oy) * ay));
      return [ox + u * ax, oy + u * ay];
    },
  };
}

/** The drape image's RGBA pixels (rows north to south), or undefined outside a browser. */
function drapePixels(img: TexImageSource): Uint8ClampedArray | undefined {
  if (typeof document === 'undefined') return undefined;
  const w = (img as HTMLImageElement).naturalWidth || (img as ImageBitmap).width;
  const h = (img as HTMLImageElement).naturalHeight || (img as ImageBitmap).height;
  if (!w || !h) return undefined;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return undefined;
  g.drawImage(img as CanvasImageSource, 0, 0);
  return g.getImageData(0, 0, w, h).data;
}

/**
 * Detail the 10 m satellite colours cannot show: a fine variation of the ground (two octaves of noise), bare
 * rock where the slope is steep (the cliffs at the entrance), and mud and shingle below high water, which the
 * picture taken at an unknown tide shows as water or weed. Illustrative (E).
 */
function terrainDetail(m: THREE.MeshStandardMaterial, mask?: WaterMask): void {
  // Gull Britannia (streets): the ground's fine pattern on every preset, faded by distance (src/render/ground67/paint.ts).
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uMask = { value: mask?.texture ?? null };
    shader.uniforms.uMaskBox = { value: mask?.box ?? new THREE.Vector4(0, 0, 0, 0) };
    shader.uniforms.uGround = GROUND_UNIFORMS.uGround; // Gull Britannia: set when the mask is built (ground67)
    shader.uniforms.uGroundBox = GROUND_UNIFORMS.uGroundBox;
    shader.uniforms.uCourse = GROUND_UNIFORMS.uCourse; // Gull Britannia (streets): the courses' direction (ground67)
    shader.uniforms.uDetail = GROUND_UNIFORMS.uDetail; // Gull Britannia (paving): the grounds' detail (ground67/detail.ts)
    shader.uniforms.uDetailTile = GROUND_UNIFORMS.uDetailTile; // Gull Britannia (swatch)
    shader.uniforms.uWet = GROUND_UNIFORMS.uWet;
    shader.uniforms.uParked = GROUND_UNIFORMS.uParked;
    shader.uniforms.uShelf = SHELF_UNIFORMS.uShelf; // Gull Britannia (ground7): the shelves' faces (ground67/shelves.ts)
    shader.uniforms.uShelfBox = SHELF_UNIFORMS.uShelfBox;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGround;\nvarying float vUpright;\nvarying float vTide;')
      // Gull Britannia: (surfaces) the tide (m ODN), from the fixed scenery's lift: its group sits at -waterLevel.
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = transformed;\nvUpright = objectNormal.y;\nvTide = transformed.y - (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGround;
        varying float vUpright;
        varying float vTide;
        uniform sampler2D uMask;
        uniform vec4 uMaskBox;
        ${GROUND_HEAD}
        ${SHELF_HEAD}
        float tHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float tNoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), u.x), mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        ${GROUND_GRAIN}
        ${BUMP_GLSL}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        // Grass tussocks and bare rock where it is steep. Gull Britannia: flat where it is paved, setts domed (ground67).
        // Gull Britannia: (surfaces) and nearly flat on wet mud: its glossy tussocks caught the sky as blue speckle.
        // Gull Britannia: (paving) each size of tussock is gone before it is finer than a pixel: left in to 260 m, a field under a low
        // sun broke into black dashes.
        vec3 tussockK = (1.0 - smoothstep(vec3(0.2), vec3(0.6), shorePx * vec3(1.6, 5.5, 0.7))) * (1.0 - gPaved);
        // Gull Britannia: (groundwork) each noise only where it shows: none on paving, nor where it is finer than a pixel.
        float tussock = 0.0;
        if (bumpFade(30.0, 260.0) > 0.0) {
          if (tussockK.x > 0.0) tussock += tNoise(vGround.xz * 1.6) * 0.55 * tussockK.x;
          if (tussockK.y > 0.0) tussock += tNoise(vGround.xz * 5.5) * 0.3 * tussockK.y;
          if (tussockK.z > 0.0 && vUpright < 0.8) tussock += smoothstep(0.8, 0.58, vUpright) * tNoise(vGround.xz * 0.7 + vGround.y) * 1.5 * tussockK.z;
        }
        ${bumpBlock('tussock * (1.0 - 0.85 * fsWet) + gBumpH', 1.2, 30, 260)}
        // Gull Britannia: (paving) the ground's own lie, so that the sun and the lamps light it as a surface (ground67/detail.ts).
        if (gNear > 0.0) normal = gTilt(normal, gSlope * ${WET_LEVELS});`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float tn = tNoise(vGround.xz * 0.21) * 0.55 + tNoise(vGround.xz * 0.9) * 0.3 + tNoise(vGround.xz * 3.1) * 0.15;
        // Every colour added here is on the picture's own scale (the material colour \`diffuse\` times a linear
        // albedo), so it sits with the satellite colours around it. Albedos are the owner's photographs' (photo
        // round): slate rock, weed and mud at the shore, the woods' floor.
        vec3 px = diffuseColor.rgb / max(diffuse, vec3(1e-3));
        float pl = dot(px, vec3(0.2126, 0.7152, 0.0722));
        float psat = max(px.r, max(px.g, px.b)) - min(px.r, min(px.g, px.b));
        float d2w = -1000.0;
        if (uMaskBox.z > 0.0) {
          vec2 muv = (vec2(vGround.x, -vGround.z) - uMaskBox.xy) / uMaskBox.zw;
          d2w = (texture2D(uMask, muv).r * 255.0 - 128.0) * 0.5;
        }
        float tidal = smoothstep(-24.0, -6.0, d2w);
        float steep = smoothstep(0.93, 0.78, vUpright);
        // Pale pixels on a slope are not ground: a 10 m pixel of surf, sunlit rock, a white boat or a roof
        // stretched down a bank. The photographs show woods and gardens there (rock only at the water).
        float pale = smoothstep(0.17, 0.3, pl) * (1.0 - smoothstep(0.05, 0.12, psat)) * steep;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(0.04, 0.062, 0.022) * (0.75 + 0.5 * tn), pale);
        // Summer green: the picture (July 2025, a dry month) shows many fields parched; the photographs show
        // most of them green. Yellow-brown on gentle ground is moved part way towards green (a grade, E).
        float brown = smoothstep(0.0, 0.05, px.r - px.g) * smoothstep(0.03, 0.12, px.r - px.b) * (1.0 - steep);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(px.g * 0.78, (px.r + px.g) * 0.56, px.b * 0.85), brown * 0.5);
        // Satellite colour is hazy and flat: a little more saturation and depth, as the eye sees fields (a grade).
        float tl = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        diffuseColor.rgb = max(mix(vec3(tl), diffuseColor.rgb, 1.4) * 0.9, 0.0);
        diffuseColor.rgb *= 0.84 + 0.32 * tn;
        // Rock: dark slate with ochre lichen, on steep ground at the water and on the steepest faces.
        float rock = 0.0;
        // Gull Britannia: (groundwork) the rock where it is steep and the shore where the tide comes, each worked out only there: they were
        // some twenty noises for every fragment of the ground, on a hill as on the mud.
        float shorePx = length(fwidth(vGround.xz));
        float mud = 0.0;
        float wetBand = 0.0;
        float fsWet = 0.0;
        rock = steep * max(smoothstep(-30.0, -6.0, d2w) * smoothstep(14.0, 6.0, vGround.y), smoothstep(0.62, 0.5, vUpright));
        if (rock > 0.0) {
          float lichen = smoothstep(0.55, 0.8, tNoise(vGround.xz * 0.9 + vGround.y * 0.6));
          vec3 rockCol = mix(vec3(0.075, 0.07, 0.058), vec3(0.2, 0.165, 0.075), lichen * 0.55) * (0.7 + 0.6 * tn);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * rockCol, rock * 0.85);
        }
        if (tidal > 0.0 && vGround.y < max(3.3, vTide + 1.1)) {
          // The foreshore (near tidal water only, not low ground inland): weed-dark rock and mud, wetter and darker
          // towards the water, with a little paler shingle.
          // Gull Britannia: (surfaces) its top edge broken by noise (it followed the 4 m ground's triangles as a sawtooth).
          mud = smoothstep(3.0, 2.1, vGround.y + 0.5 * (tNoise(vGround.xz * 0.45) - 0.5)) * smoothstep(-4.0, -2.5, vGround.y) * tidal;
          vec3 shore = mix(vec3(0.058, 0.05, 0.036), vec3(0.05, 0.052, 0.024), smoothstep(0.4, 0.7, tn));
          shore = mix(shore, vec3(0.15, 0.135, 0.1), step(0.78, tn) * 0.6) * (0.65 + 0.35 * smoothstep(-2.5, 1.5, vGround.y));
          // Gull Britannia: (the lead) under the weed it is mud flat, not weed-dark rock: grey-brown and paler, as the Boat
          // Float's own bed is. At springs low water (File 3) the foreshore under the Embankment was black slabs.
          shore = mix(shore, vec3(0.19, 0.165, 0.125) * (0.9 + 0.25 * tn), smoothstep(0.7, -0.5, vGround.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * shore * (0.8 + 0.4 * tn), mud * 0.85);
          // Gull Britannia: (surfaces) the foreshore's detail: a weed line of wrack along the top of the mud, broken; rills
          // meandering down it, dark and wet; scattered stones, paler. Each pattern fades to its mean near the pixel's size.
          float wrack = smoothstep(0.3, 0.1, abs(vGround.y - 2.1 - 0.35 * (tNoise(vGround.xz * 0.3 + 4.0) - 0.5))) * smoothstep(0.35, 0.6, tNoise(vGround.xz * 1.2 + 8.0)) * mud;
          // Gull Britannia: (limewash) and the last tide's own line, narrower and lower, in tangles.
          wrack = max(wrack, 1.4 * smoothstep(0.13, 0.03, abs(vGround.y - 1.62 - 0.3 * (tNoise(vGround.xz * 0.21 + 14.0) - 0.5))) * smoothstep(0.42, 0.62, tNoise(vGround.xz * 1.9 + 5.0)) * mud);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(0.05, 0.045, 0.022) * (0.8 + 0.4 * tn), wrack * 0.45);
          float rillN = 1.0 - abs(2.0 * tNoise(vGround.xz * vec2(0.35, 0.5) + 2.0) - 1.0);
          float rillW = max(0.6 * shorePx, 1e-3); // (groundwork: what a pixel changes it by; its derivative cannot be taken in a branch)
          float rill = mix(0.05, smoothstep(0.93 - rillW, 0.97 + rillW, rillN), 1.0 - smoothstep(0.05, 0.2, rillW)) * smoothstep(1.2, 0.0, vGround.y) * mud;
          diffuseColor.rgb *= 1.0 - 0.35 * rill;
          vec2 stC = floor(vGround.xz / 0.45);
          vec2 stF = fract(vGround.xz / 0.45) - 0.5;
          float stK = 1.0 - smoothstep(0.08, 0.2, shorePx / 0.45);
          float stone = mix(0.07, step(0.88, tHash(stC + 31.0)) * (1.0 - smoothstep(0.16, 0.24, length(stF))), stK) * mud * (1.0 - wrack);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(0.16, 0.15, 0.13) * (0.7 + 0.6 * tHash(stC)), stone * 0.7);
          // Gull Britannia: (surfaces) the water's edge on the ground: a wet band, darker and greener towards the water, its
          // top edge irregular, so the line where the water cuts the 4 m ground's triangles is not drawn against dry mud.
          float aboveTide = vGround.y - vTide;
          float edgeN = tNoise(vGround.xz * 0.8 + 13.0) * 0.6 + tNoise(vGround.xz * 2.6 + 3.0) * 0.4;
          wetBand = (1.0 - smoothstep(0.0, 0.7, aboveTide - 0.5 * (edgeN - 0.5))) * tidal;
          diffuseColor.rgb *= 1.0 - 0.3 * wetBand;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(0.04, 0.055, 0.04), wetBand * (1.0 - smoothstep(-0.1, 0.25, aboveTide)) * 0.7);
          // Gull Britannia: (limewash) by its height above the water there now, whatever the tide: where the water has just left, mud is dark,
          // smooth and shining; it dries paler up the bank, last of all in its rills and hollows. (It was one wetness from the water to the wall.)
          float justLeft = (1.0 - smoothstep(0.1, 1.9, aboveTide + 1.1 * (edgeN - 0.5) - 0.5 * rill)) * mud;
          float driedOut = smoothstep(0.9, 2.6, aboveTide + 1.4 * (edgeN - 0.5)) * mud * (1.0 - rill);
          diffuseColor.rgb *= 1.0 - 0.24 * justLeft;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.24, 1.21, 1.14), driedOut);
          fsWet = max(mud * mix(0.25 + 0.4 * rill, 1.0, justLeft) * (1.0 - stone), wetBand);
        }
        // Gull Britannia: the towns' open ground of 1967 (src/render/ground67/paint.ts).
        ${GROUND_PAINT}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        // Gull Britannia: (surfaces) wet mud has a sheen (gPaved: none where it is paved).
        // (the lead, O-110) Without the cascades (Smooth) a mirror takes the whole sky and all its blue (finish.ts:
        // PAINT_MIRROR is the cascades' alone, D227), and mud at 0.35 was a sheet of bright blue at a gull's glancing
        // angle. There the sheen is duller, so that most of the mirror is faded out (MATT) and the mud stays mud.
        #ifdef USE_CSM
        roughnessFactor = mix(roughnessFactor, 0.35, fsWet * (1.0 - gPaved) * 0.8);
        #else
        roughnessFactor = mix(roughnessFactor, ${MUD_SHEEN_LOW.toFixed(2)}, fsWet * (1.0 - gPaved) * 0.8);
        #endif
        // Gull Britannia: (groundeye) a puddle on the tar is damp, not a mirror: at 0.22 it was the blue of a dry day's sky.
        roughnessFactor = mix(roughnessFactor, ${GROUND_DAMP.toFixed(2)}, gWet * gPaved * (1.0 - gDrench));
        // Gull Britannia: (groundwork) tar polished by wheels: a sheen under a low sun, and still too matt for the sky's blue.
        roughnessFactor = mix(roughnessFactor, ${TAR_POLISH.toFixed(2)}, gPolish);
        ${WET_GROUND}`,
      );
    shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', CONTACT_AO); // Gull Britannia: (paving)
    greenGround(shader); // Gull Britannia: lawns, vegetable plots, fields and hedgebanks (src/render/green/ground.ts)
    // Gull Britannia (ground7, X-6): the shelves' faces as rubble walls, over the green paint (ground67/shelves.ts).
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>', `${SHELF_PAINT}\n#include <alphamap_fragment>`);
  };
}

/** Gull Britannia: (groundwork) the roughness of tar polished by wheels (finish.ts MATT: at 0.76 a fifth of the sky's mirror is left). */
const TAR_POLISH = 0.76;

/** The roughness wet mud is taken towards on the preset without cascades (O-110): see the terrain's shader. */
export const MUD_SHEEN_LOW = 0.72;

/** Ground casts and receives the sun's shadows (hills shade the river at a low sun; houses and trees shade it). */
function shadowed(m: THREE.Mesh): THREE.Mesh {
  m.castShadow = m.receiveShadow = true;
  return m;
}

/**
 * Where people stand (E): on the quays and jetties and on the pontoons in the two towns, about one person per
 * 60 m² of deck (fewer on long pontoons), never more than 40 on one. Seeded, so the same each time.
 */
/**
 * Where foot passengers queue: at each end of the ferry routes that carry them (every route but the vehicle-only
 * floats), a few metres back from the landing, facing the way the boat leaves (each end once).
 */
export function ferryQueues(f: DartFeatures): { e: number; n: number; de: number; dn: number }[] {
  const out: { e: number; n: number; de: number; dn: number }[] = [];
  const seen: [number, number][] = [];
  for (const r of f.ferries) {
    if (r.route.length < 2) continue;
    for (const [end, next] of [[r.route[0]!, r.route[1]!], [r.route[r.route.length - 1]!, r.route[r.route.length - 2]!]] as const) {
      if (seen.some(([e, n]) => Math.hypot(e - end[0], n - end[1]) < 15)) continue;
      seen.push([end[0], end[1]]);
      const L = Math.hypot(next[0] - end[0], next[1] - end[1]) || 1;
      const de = (next[0] - end[0]) / L;
      const dn = (next[1] - end[1]) / L;
      out.push({ e: end[0] - de * 4, n: end[1] - dn * 4, de, dn });
    }
  }
  return out;
}

export function standingSpots(f: DartFeatures): { e: number; n: number; floating: boolean; deck: number }[] {
  const out: { e: number; n: number; floating: boolean; deck: number }[] = [];
  let seed = 991;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const town = (e: number, n: number) => TOWNS.some((t) => e >= t.eMin && e <= t.eMax && n >= t.nMin && n <= t.nMax);
  const deck = (floating: boolean) => (floating ? 0.4 : FIXED_DECK_ODN);
  // The piers as drawn: Kingswear's passenger pier is a gangway (nobody stands on it) and a pontoon.
  for (const p of f.piers.flatMap((x) => passengerPierAsDrawn(x))) {
    if (p.line) {
      const width = p.width ?? 2.4;
      const [a, b] = [p.line[0]!, p.line[p.line.length - 1]!];
      if (!town(a[0], a[1])) continue;
      let len = 0;
      for (let i = 1; i < p.line.length; i++) len += Math.hypot(p.line[i]![0] - p.line[i - 1]![0], p.line[i]![1] - p.line[i - 1]![1]);
      const count = Math.min(40, Math.floor((len * width) / 60 * (p.floating ? 0.5 : 1)));
      for (let k = 0; k < count; k++) {
        const t = rnd();
        // Along the line at a random point, within its width.
        let s = t * len;
        for (let i = 1; i < p.line.length; i++) {
          const q0 = p.line[i - 1]!;
          const q1 = p.line[i]!;
          const l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
          if (s <= l || i === p.line.length - 1) {
            const f2 = l > 0 ? Math.min(1, s / l) : 0;
            const w = (rnd() - 0.5) * width * 0.6;
            const ue = l > 0 ? (q1[0] - q0[0]) / l : 0;
            const un = l > 0 ? (q1[1] - q0[1]) / l : 0;
            out.push({ e: q0[0] + (q1[0] - q0[0]) * f2 - un * w, n: q0[1] + (q1[1] - q0[1]) * f2 + ue * w, floating: p.floating, deck: deck(p.floating) });
            break;
          }
          s -= l;
        }
      }
      void b;
    } else if (p.poly) {
      const poly = p.poly;
      const xs = poly.map((q) => q[0]);
      const ys = poly.map((q) => q[1]);
      const [e0, e1, n0, n1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      if (!town((e0 + e1) / 2, (n0 + n1) / 2)) continue;
      let area = 0;
      for (let i = 0; i < poly.length; i++) {
        const [x0, y0] = poly[i]!;
        const [x1, y1] = poly[(i + 1) % poly.length]!;
        area += x0 * y1 - x1 * y0;
      }
      const count = Math.min(40, Math.floor(Math.abs(area / 2) / 60 * (p.floating ? 0.5 : 1)));
      for (let k = 0, tries = 0; k < count && tries < count * 20; tries++) {
        const e = e0 + (e1 - e0) * rnd();
        const n = n0 + (n1 - n0) * rnd();
        if (!insideRing(poly, e, n)) continue;
        out.push({ e, n, floating: p.floating, deck: deck(p.floating) });
        k++;
      }
    }
  }
  return out;
}

/**
 * The highest ground (m ODN) the tide covers: high water springs, about +2.3 m ODN (E; the same level counts as
 * land for marks, docs/COURSES.md). Walkers stay above it wherever the picture can draw the river.
 */
export const WALK_DRY_ODN = 2.3;

/** Gull Britannia (agent townsfolk): whether (e, n) is on a floating pontoon's deck as drawn (the queues for the boats). */
export function floatingDeckAt(f: DartFeatures): (e: number, n: number) => boolean {
  const decks = f.piers.flatMap((p) => passengerPierAsDrawn(p)).filter((p) => p.floating);
  return (e, n) =>
    decks.some((p) => {
      if (p.poly) return insideRing(p.poly as [number, number][], e, n);
      const line = p.line ?? [];
      const half = (p.width ?? 2.4) / 2 - 0.3;
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1]!;
        const b = line[i]!;
        const de = b[0] - a[0];
        const dn = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((e - a[0]) * de + (n - a[1]) * dn) / (de * de + dn * dn || 1)));
        if (Math.hypot(e - (a[0] + de * t), n - (a[1] + dn * t)) <= half) return true;
      }
      return false;
    });
}

/** The deck height (m ODN) at (e, n) on a fixed jetty as drawn (src/render/pontoons.ts), else undefined. */
export function fixedDeckAt(f: DartFeatures): (e: number, n: number) => number | undefined {
  // Each deck with its bounding box (plus its half-width), so a point far from every jetty is answered at once: the
  // walkers ask this every frame (juniors round profile: it was the largest allocator in the frame loop).
  const decks = f.piers.flatMap((p) => passengerPierAsDrawn(p)).filter((p) => !p.floating).map((p) => {
    const pts = (p.poly ?? p.line ?? []) as readonly (readonly [number, number])[];
    const pad = p.line ? (p.width ?? 2.4) / 2 : 0;
    let e0 = Infinity, e1 = -Infinity, n0 = Infinity, n1 = -Infinity;
    for (const q of pts) {
      e0 = Math.min(e0, q[0]); e1 = Math.max(e1, q[0]); n0 = Math.min(n0, q[1]); n1 = Math.max(n1, q[1]);
    }
    return { p, e0: e0 - pad, e1: e1 + pad, n0: n0 - pad, n1: n1 + pad };
  });
  return (e, n) => {
    for (const d of decks) {
      if (e < d.e0 || e > d.e1 || n < d.n0 || n > d.n1) continue;
      const p = d.p;
      if (p.poly && insideRing(p.poly as [number, number][], e, n)) return PONTOON.fixedDeck;
      if (p.line) {
        const half = (p.width ?? 2.4) / 2;
        for (let i = 1; i < p.line.length; i++) {
          const a = p.line[i - 1]!;
          const b = p.line[i]!;
          const ae = a[0], an = a[1];
          const de = b[0] - ae;
          const dn = b[1] - an;
          const raw = ((e - ae) * de + (n - an) * dn) / (de * de + dn * dn || 1);
          // Gull Britannia: (landmarks4) a jetty's two ends are square, as drawn: a round end half its width beyond
          // its root stood people on the deck's level over the quay behind Dartmouth station's jetty.
          if ((i === 1 && raw < 0) || (i === p.line.length - 1 && raw > 1)) continue;
          const t = Math.max(0, Math.min(1, raw));
          const x = e - (ae + de * t);
          const y = n - (an + dn * t);
          if (x * x + y * y <= half * half) return PONTOON.fixedDeck;
        }
      }
    }
    return undefined;
  };
}

/**
 * Where nobody walks: the club's keep-out (`club`), and the river: where the picture can draw the water (`tidal`,
 * from the water mask; without one, anywhere) and the walker would stand (`standAt`, m ODN) below high water
 * springs, unless on a fixed jetty's deck (`deckAt`). An OSM footway can run over water where the drawing differs
 * from the data: along the Kingswear passenger pier's old fixed jetty, now drawn as a gangway to a pontoon
 * (src/render/royalDart.ts), people walked across the river. People on floating pontoons are the standing and
 * queueing spots, which ride with the tide. Low ground inland that the tide does not reach (Dartmouth's town centre,
 * +1.3 to +1.9 m ODN) is walked as before.
 */
export function walkKeepOut(o: {
  club: (e: number, n: number) => boolean;
  standAt: (e: number, n: number) => number;
  deckAt: (e: number, n: number) => number | undefined;
  tidal?: (e: number, n: number) => boolean;
}): (e: number, n: number) => boolean {
  // Gull Britannia: (battery) nor inside a missile battery's wire (src/gull/game/battery.ts).
  return (e, n) => o.club(e, n) || rdycYardKeepOut(e, n) || insideBatteryWire(e, n) || (o.deckAt(e, n) === undefined && (o.tidal?.(e, n) ?? true) && o.standAt(e, n) < WALK_DRY_ODN);
}

/**
 * Gull Britannia: (noss2) the water's mask with the tidal water of 1967 at Noss in it (src/render/layout67/nossShore.ts):
 * today's outline keeps the river off the marina's made ground, which was mud then. The same image back without a canvas.
 */
function nossMask<T extends { spec: { cell: number; nx: number; ny: number; e0: number; n0: number }; image: TexImageSource }>(wm: T, then: boolean): T {
  if (!then || typeof document === 'undefined') return wm;
  const canvas = document.createElement('canvas');
  canvas.width = wm.spec.nx;
  canvas.height = wm.spec.ny;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return wm;
  ctx.drawImage(wm.image as CanvasImageSource, 0, 0, wm.spec.nx, wm.spec.ny);
  const px = ctx.getImageData(0, 0, wm.spec.nx, wm.spec.ny);
  for (const c of nossMaskCells(wm.spec)) {
    const v = nossTideGrey(c.e, c.n, px.data[c.k * 4]!);
    px.data[c.k * 4] = px.data[c.k * 4 + 1] = px.data[c.k * 4 + 2] = v;
  }
  ctx.putImageData(px, 0, 0);
  return { ...wm, image: canvas };
}

/**
 * The water mask read back from its image: signed distance (m) to the tidal water at (e, n), > 0 in the water, as
 * the water shader reads it (src/render/water.ts). Undefined where there is no 2D canvas to read it with (tests).
 */
export function readWaterMask(spec: { cell: number; nx: number; ny: number; e0: number; n0: number }, image: TexImageSource): ((e: number, n: number) => number) | undefined {
  if (typeof document === 'undefined') return undefined;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = spec.nx;
    canvas.height = spec.ny;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return undefined;
    ctx.drawImage(image as CanvasImageSource, 0, 0, spec.nx, spec.ny);
    const rgba = ctx.getImageData(0, 0, spec.nx, spec.ny).data;
    return maskSampler(spec, (i) => rgba[i * 4]!);
  } catch {
    return undefined;
  }
}

/** Signed distance (m) from the mask's grey levels (`grey(index)`, rows north to south), nearest cell; outside it, far inland. */
export function maskSampler(spec: { cell: number; nx: number; ny: number; e0: number; n0: number }, grey: (index: number) => number): (e: number, n: number) => number {
  return (e, n) => {
    const i = Math.floor((e - spec.e0) / spec.cell);
    const j = spec.ny - 1 - Math.floor((n - spec.n0) / spec.cell);
    if (i < 0 || j < 0 || i >= spec.nx || j >= spec.ny) return -1000;
    return (grey(j * spec.nx + i) - 128) / 2;
  };
}

function insideRing(ring: [number, number][], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Named boats lying at their berths (visual only; the owner's photographs of 5 Nov 2026): three grey Royal Navy
 * training boats along the river side of the college's pontoon at Sandquay. The pontoon is the data's (OSM via
 * Overture); where along it the boats lie is an estimate (E). (The Noss ferry runs in the river traffic,
 * src/sim/env/traffic.ts, drawn as herself by src/render/traffic.ts.)
 */
export function namedBerths(): THREE.Object3D[] {
  return [
    // Sandquay: the east arm of the college's pontoon, from its south end to its north end; the river to its east.
    ...FIXED_BOATS.map((b, i) => {
      const m = navyTrainingBoatModel(b.length, b.beam, i + 1);
      m.position.set(b.e, 0, -b.n);
      // The models' bows point along -z (north): turn them to the boat's heading.
      m.rotation.y = -b.heading;
      m.name = b.name;
      return m;
    }),
  ];
}


/**
 * Overlapping outlines in the building data (src/render/dart.ts buildBuildings): which buildings lie wholly inside a
 * taller one, and which walls have a building at least as tall pressed against their outside face. Both would be
 * hidden, and drawn they fight the surface in front of them for the same pixels. A 40 m grid keeps the search local.
 */
export function buildingCover(buildings: readonly { r: readonly (readonly [number, number])[]; t: number; b: number; s?: string; e?: number }[]): {
  inside(i: number): boolean;
  wallHidden(i: number, p0: readonly [number, number], p1: readonly [number, number], top: number, split?: ReadonlySet<number>): boolean;
  /** Gull Britannia: (houses) does another building stand within `m` metres before this wall? */
  beside(i: number, p0: readonly [number, number], p1: readonly [number, number], m: number): boolean;
} {
  const CELL = 40;
  const grid = new Map<string, number[]>();
  const boxes = buildings.map((b) => {
    const es = b.r.map((p) => p[0]);
    const ns = b.r.map((p) => p[1]);
    return [Math.min(...es), Math.max(...es), Math.min(...ns), Math.max(...ns)] as const;
  });
  boxes.forEach(([e0, e1, n0, n1], i) => {
    for (let x = Math.floor(e0 / CELL); x <= Math.floor(e1 / CELL); x++) {
      for (let y = Math.floor(n0 / CELL); y <= Math.floor(n1 / CELL); y++) {
        const k = `${x},${y}`;
        const list = grid.get(k);
        if (list) list.push(i);
        else grid.set(k, [i]);
      }
    }
  });
  const near = (e: number, n: number) => grid.get(`${Math.floor(e / CELL)},${Math.floor(n / CELL)}`) ?? [];
  const within = (j: number, e: number, n: number) => {
    const [e0, e1, n0, n1] = boxes[j]!;
    return e >= e0 && e <= e1 && n >= n0 && n <= n1 && insideRing(buildings[j]!.r as [number, number][], e, n);
  };
  const insideCache = new Map<number, boolean>();
  return {
    inside(i) {
      const hit = insideCache.get(i);
      if (hit !== undefined) return hit;
      const b = buildings[i]!;
      const ce = b.r.reduce((a, p) => a + p[0], 0) / b.r.length;
      const cn = b.r.reduce((a, p) => a + p[1], 0) / b.r.length;
      // Every corner, drawn 0.3 m in towards the middle, inside one other building that is at least as tall.
      const pts = b.r.map(([e, n]) => {
        const d = Math.hypot(ce - e, cn - n) || 1;
        return [e + ((ce - e) / d) * 0.3, n + ((cn - n) / d) * 0.3] as const;
      });
      let res = false;
      for (const j of near(ce, cn)) {
        if (j === i || buildings[j]!.t < b.t - 0.2) continue;
        if (pts.every(([e, n]) => within(j, e, n))) {
          res = true;
          break;
        }
      }
      insideCache.set(i, res);
      return res;
    },
    beside(i, p0, p1, m) {
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      const out = [(p1[1] - p0[1]) / len, -(p1[0] - p0[0]) / len] as const;
      const steps = Math.max(3, Math.ceil(len / 1.5));
      for (let k = 0; k <= steps; k++) {
        // (Its ends drawn 0.1 m in, so that the house next in the row is not before it.)
        const f = 0.1 / len + (k / steps) * Math.max(0, 1 - 0.2 / len);
        for (const d of [0.15 * m, 0.55 * m, m]) {
          const e = p0[0] + (p1[0] - p0[0]) * f + out[0] * d;
          const n = p0[1] + (p1[1] - p0[1]) * f + out[1] * d;
          if (near(e, n).some((j) => j !== i && within(j, e, n))) return true;
        }
      }
      return false;
    },
    wallHidden(i, p0, p1, top, split) {
      const de = p1[0] - p0[0];
      const dn = p1[1] - p0[1];
      const len = Math.hypot(de, dn);
      if (len < 0.5) return false;
      // Gull Britannia: (facades) hidden only where one neighbour covers the whole wall, every metre of it, to the wall's
      // top at its eaves (not its ridge: a gabled or hipped neighbour is lower at its eaves). Tested at its middle
      // against the neighbour's top, a wall was left out where the neighbour covered only part of it or stood lower,
      // and the eye saw into the house through the hole (owner, 9 Dec 2026: "gaps in walls"). A neighbour drawn as a
      // terrace's houses (`split`) is lower than its outline's data: it never hides a wall. Drawn, a wall inside its
      // neighbour faces into it and is never seen.
      // Just outside the wall (the ring is counter-clockwise, so outside is to the right).
      const k = Math.max(2, Math.ceil(len));
      const pts: [number, number][] = [];
      for (let q = 0; q <= k; q++) {
        const f = Math.min(Math.max(q / k, 0.15 / len), 1 - 0.15 / len);
        pts.push([p0[0] + de * f + (dn / len) * 0.15, p0[1] + dn * f - (de / len) * 0.15]);
      }
      const [me, mn] = [(p0[0] + p1[0]) / 2 + (dn / len) * 0.15, (p0[1] + p1[1]) / 2 - (de / len) * 0.15];
      for (const j of near(me, mn)) {
        const bj = buildings[j]!;
        const eavesJ = bj.s ? (bj.e ?? bj.t) : bj.t;
        if (j === i || split?.has(j) || eavesJ < top - 0.2 || bj.b > buildings[i]!.b + 0.5) continue;
        if (pts.every(([e, n]) => within(j, e, n))) return true;
      }
      return false;
    },
  };
}
